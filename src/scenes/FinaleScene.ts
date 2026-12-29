import Phaser from 'phaser';
import { CARRIAGE, CHAIRS, DOOR, DRIVER, FLAMES, HEARTH, SEATS, SPLAT, WHEEL, WHEELS, paintCarriage, paintDining, paintDressed, paintFlames, paintNight, paintPaintwork, paintParty, paintSplat, paintStudy, paintWheel, trifle } from '../art/finale.ts';
import { type Look, PERSON, type Pose, drawPerson } from '../art/people.ts';
import { DETAIL } from '../art/shapes.ts';
import { paintCat } from '../art/tray.ts';
import { type Mood, setMood } from '../music.ts';
import { houseState, saveHouse } from '../save.ts';
import { type Beat, Finale, type FinaleGame, type Happening, type Speaker, type Stage, partySummary } from '../sim/finale.ts';
import type { HouseState } from '../sim/house.ts';
import { sound, toggleMute } from '../sound.ts';
import { enterLevel } from './enter.ts';
import type { TableStart } from './TableScene.ts';
import type { TrayScene, TrayStart } from './TrayScene.ts';
import type { WardrobeStart } from './WardrobeScene.ts';
import { draw } from './pictures.ts';
import { DARK, GOLD, VIEW, fitCamera, label, panel } from './ui.ts';

const STAGES: Readonly<Record<Stage, { title: string; mood: Mood; paint: (c: CanvasRenderingContext2D, w: number, h: number) => void }>> = {
  study: { title: 'By the study fire', mood: 'grand', paint: paintStudy },
  dining: { title: 'The day of the party', mood: 'grand', paint: paintDining },
  party: { title: 'The grand dinner party', mood: 'jaunty', paint: paintParty },
  street: { title: 'Outside, in the fog', mood: 'creepy', paint: (c, w, h) => paintNight(c, w, h) },
};
const NAMES: Readonly<Record<Speaker, string>> = {
  jim: 'Jim', larkspur: 'Mr Larkspur', starch: 'Mr Starch', suet: 'Mrs Suet', sneed: 'Sneed',
  duchess: 'The Duchess of Dithering', puddleby: 'Sir Percy Puddleby', bombazine: 'Signor Bombazine',
};
const LOOKS: Readonly<Record<Exclude<Speaker, 'larkspur'>, Look>> = {
  jim: 'suit', starch: 'butler', suet: 'housecook', sneed: 'sneed', duchess: 'duchess', puddleby: 'puddleby', bombazine: 'bombazine',
};
const SCALE = 3.1;
const HEADROOM = 26;
/** Where people stand, by their feet, when they are not part of the picture. */
const SPOTS = {
  dining: { jim: { x: 440, y: 730 }, visitor: { x: 850, y: 730 } },
  party: { jim: { x: 100, y: 745 }, sneed: { x: 270, y: 745 }, suet: { x: 1190, y: 770 } },
  street: { jim: { x: 590, y: 735 }, bombazine: { x: 432, y: 740 }, larkspur: { x: 186, y: 640 } },
} as const;
const PARKED = { x: 836, y: 716 } as const;

/** The end of Larkspur House. What happens, and in what order, is in src/sim/finale.ts. */
export class FinaleScene extends Phaser.Scene {
  finale!: Finale;
  private state!: HouseState;
  private stage: Stage | null = null;
  private people = new Map<Speaker, Phaser.GameObjects.Image>();
  private carriage: Phaser.GameObjects.Container | null = null;
  private coach!: Phaser.GameObjects.Image;
  /** What only shows by the light from the front door, and the dark that hides it. */
  private lit: Phaser.GameObjects.Image[] = [];
  private gloom: Phaser.GameObjects.Rectangle | null = null;
  private wheels: Phaser.GameObjects.Image[] = [];
  private dish: Phaser.GameObjects.Image | null = null;
  private flames: Phaser.GameObjects.Image | null = null;
  private glow: Phaser.GameObjects.Image | null = null;
  private bar: Phaser.GameObjects.Graphics | null = null;
  private bubble: Phaser.GameObjects.Text[] = [];
  private footer!: Phaser.GameObjects.Text;
  private space!: Phaser.Input.Keyboard.Key;
  private inside = false;
  /** Signor Bombazine is up on the driver's seat. */
  private driving = false;
  private circus = false;
  private spills = 0;
  private scratching = 0;
  /** The last beat has been said, and the end screen is up. */
  private ended = false;

  constructor() {
    super('finale');
  }

  create(): void {
    this.state = houseState();
    this.finale = new Finale(this.state);
    this.stage = null;
    this.ended = false;
    this.inside = false;
    this.driving = false;
    this.circus = false;
    this.spills = 0;
    fitCamera(this);
    this.space = this.input.keyboard!.addKey('SPACE');
    for (const key of ['SPACE', 'ENTER']) this.input.keyboard!.on(`keydown-${key}`, (event: KeyboardEvent) => {
      // Holding the key down should not race through it all.
      if (!event.repeat && !this.ended && this.finale.beat?.kind === 'say') this.show(this.finale.next());
    });
    this.input.keyboard!.on('keydown-M', () => toggleMute());
    this.show(this.finale.beat);
  }

  override update(time: number, deltaMs: number): void {
    setMood(this.ended ? 'silent' : this.circus ? 'circus' : this.stage ? STAGES[this.stage].mood : 'silent');
    const { finale } = this;
    if (finale.beat?.kind === 'fire') this.kindle(time, Math.min(deltaMs / 1000, 0.1));
    if (this.flames) {
      const size = this.stage === 'study' || finale.fireLit ? 1 : finale.flame * 0.6;
      this.flames.setVisible(size > 0).setScale(((1 + Math.sin(time / 90) * 0.03) * size) / DETAIL, ((1 + Math.sin(time / 130) * 0.07) * size) / DETAIL);
      this.glow!.setAlpha(size * (0.62 + Math.sin(time / 170) * 0.06));
    }
  }

  // --- one beat after another ---------------------------------------------

  private show(beat: Beat | null): void {
    if (!beat) {
      this.end();
      return;
    }
    this.hushAll();
    if (beat.kind === 'game') {
      this.play(beat.game);
      return;
    }
    if (beat.in !== this.stage) this.setStage(beat.in);
    if (beat.kind === 'fire') {
      this.people.get('starch')?.setVisible(false);
      this.people.get('jim')!.setTexture(this.person('jim', 'mend')).setPosition(HEARTH.x - 120, HEARTH.y + 84);
      this.footer.setText('Hold Space:  light the fire');
      return;
    }
    if (beat.in === 'dining') this.visit(beat.who);
    // The cook only looks in for a moment.
    if (beat.in === 'party') this.people.get('suet')!.setVisible(beat.who === 'suet');
    if (beat.happens) this.happen(beat.happens);
    this.say(beat.who, beat.words);
  }

  private kindle(time: number, dt: number): void {
    const { finale, bar } = this;
    const holding = this.space.isDown;
    if (holding && time > this.scratching) {
      sound.work();
      this.scratching = time + 380;
    }
    this.people.get('jim')!.setTexture(this.person('jim', 'mend', holding ? 1 + (Math.floor(time / 160) % 4) : 0));
    const lit = holding && finale.kindle(dt);
    bar!.clear();
    if (lit) {
      sound.done();
      this.people.get('jim')!.setTexture(this.person('jim')).setPosition(SPOTS.dining.jim.x, SPOTS.dining.jim.y);
      this.show(finale.next());
      return;
    }
    bar!.fillStyle(0x15110f, 0.8).fillRoundedRect(VIEW.width / 2 - 130, 690, 260, 18, 6).fillStyle(0xf08a2c, 1).fillRoundedRect(VIEW.width / 2 - 126, 694, Math.max(8, 252 * finale.flame), 10, 4);
  }

  /** The small games of the house, with no clock and nobody counting. */
  private play(game: FinaleGame): void {
    const done = (): void => {
      if (game.kind === 'tray') this.spills = (this.scene.get('tray') as TrayScene).tray.spills;
      this.input.keyboard!.resetKeys();
      this.scene.resume();
      this.show(this.finale.next());
      this.cameras.main.fadeIn(350);
    };
    if (game.kind === 'wardrobe') this.scene.launch('wardrobe', { wish: game.wish, day: null, done } satisfies WardrobeStart);
    else if (game.kind === 'table') this.scene.launch('table', { def: game.table, menu: game.menu, pace: 1, day: null, done } satisfies TableStart);
    else this.scene.launch('tray', { def: game.tray, look: 'suit', pace: 1, bell: null, day: null, done } satisfies TrayStart);
    this.scene.pause();
  }

  // --- the pictures -------------------------------------------------------

  private setStage(stage: Stage): void {
    this.tweens.killAll();
    this.children.removeAll(true);
    this.bubble = [];
    this.people.clear();
    this.wheels = [];
    this.lit = [];
    this.gloom = this.flames = this.glow = this.dish = this.bar = this.carriage = null;
    this.stage = stage;
    const { width, height } = VIEW;
    const { title, paint } = STAGES[stage];
    this.picture(`stage-${stage}`, width, height, (c) => paint(c, width, height));
    this.add.image(0, 0, `stage-${stage}`).setOrigin(0).setScale(1 / DETAIL);
    if (stage === 'study' || stage === 'dining') this.lay();
    if (stage === 'dining') {
      this.bar = this.add.graphics();
      this.place('jim', SPOTS.dining.jim);
      for (const who of ['starch', 'larkspur', 'suet', 'sneed'] as const) this.place(who, SPOTS.dining.visitor).setVisible(false);
    } else if (stage === 'party') {
      this.place('sneed', SPOTS.party.sneed);
      this.place('jim', SPOTS.party.jim);
      this.place('suet', SPOTS.party.suet).setVisible(false);
      this.picture('trifle', 160, 90, (c) => {
        c.translate(80, 74);
        trifle(c);
      });
      this.dish = this.add.image(SPOTS.party.jim.x, SPOTS.party.jim.y - 96, 'trifle').setOrigin(0.5, 74 / 90).setScale(1 / DETAIL);
    } else if (stage === 'street') this.park();
    label(this, width / 2, 42, title, 42, { color: GOLD, fontStyle: 'bold italic', stroke: DARK, strokeThickness: 8 }).setOrigin(0.5).setDepth(5);
    this.footer = label(this, width / 2, height - 12, '', 23, { color: GOLD, stroke: DARK, strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(5);
    this.cameras.main.fadeIn(500);
  }

  private picture(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): void {
    if (!this.textures.exists(key)) draw(this, key, w, h, DETAIL, paint);
  }

  /** Somebody big. Mr Larkspur has nobody's clothes but his own. */
  private person(who: Speaker, pose: Pose = 'stand', frame = 0): string {
    const key = `stage-${who}-${pose}-${frame}`;
    this.picture(key, PERSON.width * SCALE, (PERSON.height + HEADROOM) * SCALE, (c) => {
      c.scale(SCALE, SCALE);
      c.translate(0, HEADROOM);
      if (who === 'larkspur') paintDressed(c);
      else drawPerson(c, LOOKS[who], pose === 'mend' ? 'side' : 'down', frame, pose);
    });
    return key;
  }

  private place(who: Speaker, { x, y }: { x: number; y: number }): Phaser.GameObjects.Image {
    const pic = this.add.image(x, y, this.person(who)).setOrigin(0.5, (PERSON.feetY + HEADROOM) / (PERSON.height + HEADROOM)).setScale(1 / DETAIL);
    this.people.set(who, pic);
    return pic;
  }

  /** A fire in the hearth, lit or not. */
  private lay(): void {
    this.picture('stage-flames', FLAMES.width, FLAMES.height, paintFlames);
    this.flames = this.add.image(HEARTH.x, HEARTH.y - 14, 'stage-flames').setOrigin(0.5, 1).setScale(1 / DETAIL).setVisible(false);
    this.glow = this.add.image(HEARTH.x, HEARTH.y - 50, 'glow').setScale(6).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
  }

  private park(): void {
    const { width, height, middle, ground } = CARRIAGE;
    for (const key of ['open', 'shut'] as const) this.picture(`carriage-${key}`, width, height, (c) => paintCarriage(c, key === 'open'));
    this.picture('carriage-paintwork', width, height, paintPaintwork);
    this.picture('street-lit', VIEW.width, VIEW.height, (c) => paintNight(c, VIEW.width, VIEW.height, true));
    this.picture('carriage-wheel', WHEEL, WHEEL, paintWheel);
    this.coach = this.add.image(0, 0, 'carriage-open').setOrigin(0.5, ground / height).setScale(1 / DETAIL);
    const street = this.add.image(0, 0, 'street-lit').setOrigin(0).setScale(1 / DETAIL).setAlpha(0);
    const paintwork = this.add.image(0, 0, 'carriage-paintwork').setOrigin(0.5, ground / height).setScale(1 / DETAIL).setAlpha(0);
    this.lit = [street, paintwork];
    this.gloom = this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x080a18, 0.45).setOrigin(0).setDepth(4);
    this.wheels = WHEELS.map(({ x, y, r }) => this.add.image(x - middle, y - ground, 'carriage-wheel').setScale(r / 76 / DETAIL));
    this.carriage = this.add.container(PARKED.x, PARKED.y, [this.coach, paintwork, ...this.wheels]);
    this.place('bombazine', SPOTS.street.bombazine).setScale(0.9 / DETAIL);
    this.place('jim', SPOTS.street.jim).setScale(0.9 / DETAIL);
    this.place('larkspur', SPOTS.street.larkspur).setScale(0.9 / DETAIL).setVisible(false);
  }

  /** In the dining room Jim stays, and the others come and go. */
  private visit(who: Speaker): void {
    if (who === 'jim') return;
    for (const other of ['starch', 'larkspur', 'suet', 'sneed'] as const) this.people.get(other)!.setVisible(other === who);
  }

  // --- things that happen -------------------------------------------------

  private happen(what: Happening): void {
    const jim = this.people.get('jim')!;
    switch (what) {
      case 'trip':
        // Out goes the foot, and Jim hops over it.
        this.tweens.add({ targets: this.people.get('sneed')!, angle: -7, duration: 220, yoyo: true });
        this.tweens.add({ targets: [jim, this.dish!], y: '-=46', duration: 230, yoyo: true, ease: 'Quad.out', onComplete: () => sound.step() });
        break;
      case 'splat':
        this.splat();
        break;
      case 'climbIn':
        this.tweens.add({ targets: jim, x: PARKED.x + DOOR.x - CARRIAGE.middle, y: PARKED.y - 100, scale: 0.55 / DETAIL, duration: 900, delay: 300, onStart: () => sound.step(), onComplete: () => jim.setVisible(false) });
        this.inside = true;
        break;
      case 'shut':
        this.settle();
        this.coach.setTexture('carriage-shut');
        sound.thump();
        this.cameras.main.shake(160, 0.004);
        break;
      case 'mount': {
        // One leap to the driver's seat. He goes with the carriage from here on, even if it leaves before he lands.
        const driver = this.people.get('bombazine')!;
        this.driving = true;
        this.carriage!.add(driver);
        driver.setPosition(driver.x - PARKED.x, driver.y - PARKED.y);
        const seat = { x: DRIVER.x - CARRIAGE.middle, y: DRIVER.y - CARRIAGE.ground + 58 };
        this.tweens.add({ targets: driver, x: seat.x, scale: 0.62 / DETAIL, duration: 600 });
        this.tweens.add({
          targets: driver, y: seat.y - 90, duration: 380, ease: 'Quad.out',
          onComplete: () => this.tweens.add({
            targets: driver, y: seat.y, duration: 220, ease: 'Quad.in',
            onComplete: () => {
              driver.setTexture(this.person('bombazine', 'sit'));
              sound.thump();
            },
          }),
        });
        sound.taunt();
        break;
      }
      case 'reveal':
        // The front door opens, and shows what was on the carriage all along.
        this.circus = true;
        this.people.get('larkspur')!.setVisible(true);
        this.tweens.add({ targets: this.lit, alpha: 1, duration: 450 });
        this.tweens.add({ targets: this.gloom!, alpha: 0, duration: 450 });
        sound.thump();
        break;
      case 'away':
        this.trot();
        break;
    }
  }

  /** Whoever presses on quickly must not leave Jim halfway through the door. */
  private settle(): void {
    const jim = this.people.get('jim')!;
    this.tweens.killTweensOf(jim);
    jim.setVisible(false);
  }

  private splat(): void {
    const sneed = this.people.get('sneed')!;
    const dish = this.dish!;
    this.tweens.killTweensOf([this.people.get('jim')!, dish, sneed]);
    this.people.get('jim')!.setY(SPOTS.party.jim.y);
    this.picture('trifle-worn', SPLAT.width, SPLAT.height, paintSplat);
    this.picture('stage-cat', 130, 104, paintCat);
    this.add.image(SPOTS.party.sneed.x + 70, 760, 'stage-cat').setOrigin(0.5, 0.92).setScale(-1 / DETAIL, 1 / DETAIL);
    sound.miaow();
    sneed.setAngle(0);
    this.tweens.add({ targets: sneed, angle: { from: -9, to: 9 }, duration: 110, yoyo: true, repeat: 2, onComplete: () => sneed.setAngle(0) });
    const head = { x: SPOTS.party.sneed.x, y: SPOTS.party.sneed.y - 104 * SCALE };
    this.tweens.add({ targets: dish, x: head.x, duration: 620, ease: 'Linear' });
    this.tweens.add({ targets: dish, angle: 190, duration: 620 });
    this.tweens.add({
      targets: dish, y: head.y - 130, duration: 330, ease: 'Quad.out',
      onComplete: () => this.tweens.add({
        targets: dish, y: head.y - 30, duration: 290, ease: 'Quad.in',
        onComplete: () => {
          dish.setVisible(false);
          this.add.image(head.x, head.y, 'trifle-worn').setOrigin(0.5, 78 / SPLAT.height).setScale(1 / DETAIL);
          sound.clatter();
          this.cameras.main.shake(200, 0.005);
        },
      }),
    });
  }

  private trot(): void {
    this.tweens.add({ targets: this.carriage!, x: PARKED.x + 1300, duration: 6500, ease: 'Quad.in' });
    this.tweens.add({ targets: this.carriage!, y: PARKED.y - 7, duration: 150, yoyo: true, repeat: -1 });
    this.tweens.add({ targets: this.wheels, angle: 1500, duration: 6500, ease: 'Quad.in' });
    this.time.addEvent({ delay: 260, repeat: 22, callback: () => sound.step() });
  }

  // --- words --------------------------------------------------------------

  private hushAll(): void {
    for (const part of this.bubble) part.destroy();
    this.bubble = [];
  }

  /** The top of somebody's head, more or less. */
  private headOf(who: Speaker): { x: number; y: number } {
    const { stage } = this;
    if (stage === 'study') return who === 'jim' ? { x: CHAIRS.jim, y: 462 } : { x: CHAIRS.larkspur, y: 410 };
    if (stage === 'party' && who in SEATS) return { x: SEATS[who as keyof typeof SEATS], y: who === 'larkspur' ? 330 : who === 'puddleby' || who === 'bombazine' ? 262 : 270 };
    if (stage === 'street' && who === 'jim' && this.inside) return { x: this.carriage!.x + DOOR.x - CARRIAGE.middle, y: PARKED.y - 330 };
    if (stage === 'street' && who === 'bombazine' && this.driving) return { x: this.carriage!.x + DRIVER.x - CARRIAGE.middle + 40, y: PARKED.y - 400 };
    const pic = this.people.get(who)!;
    // Beside Sneed, his words go over both their heads.
    const tall = who === 'jim' ? (stage === 'party' ? 122 : 78) : who === 'suet' ? 122 : who === 'bombazine' ? 134 : who === 'sneed' ? 122 : 114;
    return { x: pic.x, y: pic.y - tall * SCALE * pic.scaleY * DETAIL };
  }

  private say(who: Speaker, words: string): void {
    const { x, y } = this.headOf(who);
    const text = label(this, x, Math.max(y - 14, 190), words, 23, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 14, y: 9 }, wordWrap: { width: 430 }, align: 'center' }).setOrigin(0.5, 1).setDepth(6);
    const half = text.width / 2 + 16;
    text.setX(Phaser.Math.Clamp(x, half, VIEW.width - half));
    const name = label(this, text.x, text.y - text.height - 3, NAMES[who], 19, { color: GOLD, fontStyle: 'bold italic', stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1).setDepth(6);
    this.bubble = [text, name];
    this.footer.setText('Press Space');
    sound.rustle();
  }

  // --- the end ------------------------------------------------------------

  private end(): void {
    this.hushAll();
    this.ended = true;
    this.footer.setVisible(false);
    this.state = { ...this.state, party: 'over' };
    saveHouse(this.state);
    sound.win();
    const [cx, top] = [VIEW.width / 2, 200];
    const body = label(this, cx, top + 112, partySummary(this.state, this.spills), 22, { align: 'center', wordWrap: { width: 740 }, lineSpacing: 6 }).setOrigin(0.5, 0);
    const height = body.height + 200;
    this.add.container(0, 0, [
      this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0d0a14, 0.6).setOrigin(0),
      panel(this, cx - 420, top, 840, height, 0.96),
      label(this, cx, top + 62, 'To be continued!', 60, { color: GOLD, fontStyle: 'bold italic' }).setOrigin(0.5),
      body,
      label(this, cx, top + height - 38, 'Enter: work another day     R: the party again     T: title', 22, { color: GOLD }).setOrigin(0.5),
    ]).setDepth(10);
    // Wait for the key press that ended it to pass.
    this.time.delayedCall(400, () => {
      const keyboard = this.input.keyboard!;
      keyboard.once('keydown-ENTER', () => enterLevel(this, 'house'));
      keyboard.once('keydown-R', () => this.scene.restart());
      keyboard.once('keydown-T', () => this.scene.start('title'));
    });
  }
}
