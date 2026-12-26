import Phaser from 'phaser';
import { PIECE, PIECES, RIM, TOP, UNIT, paintGloom, paintHearth, paintLedge, paintLip, paintPatch, paintPiece, paintSoot, paintTop } from '../art/chimney.ts';
import { FRAMES, PERSON, type Pose, drawPerson } from '../art/people.ts';
import { DETAIL, TILE } from '../art/shapes.ts';
import { setMood } from '../music.ts';
import { Chimney, type ChimneyEvent, FLUE } from '../sim/chimney.ts';
import { sound, toggleMute } from '../sound.ts';
import { draw } from './pictures.ts';
import { DARK, GOLD, VIEW, fitCamera, label, panel } from './ui.ts';

const STEP = 1 / 60;
/** Room round a picture for its shadow or loose edges. */
const EDGE = 80;
const LEFT = (VIEW.width - FLUE.width * UNIT) / 2;
const BIG = UNIT / TILE;

const KEYS = { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D', space: 'SPACE', p: 'P', esc: 'ESC', m: 'M' } as const;

const OUCH = ['Bleurgh!', 'Not in my ear!', 'Whoops!', 'I meant to do that.', 'Pfff! Tastes of kipper.'];
const BRUSHED = ['Clean as a whistle!', 'That one is done!', 'Take that, soot!', 'Lovely.'];

export interface ChimneyStart {
  /** From hunger: how fast Oliver climbs. */
  pace: number;
  /** Told how many seconds it took. */
  done: (seconds: number) => void;
}

/** Up the flue, while the street waits. The rules live in src/sim/chimney.ts. */
export class ChimneyScene extends Phaser.Scene {
  chimney!: Chimney;
  private start!: ChimneyStart;
  private keys!: Record<keyof typeof KEYS, Phaser.Input.Keyboard.Key>;
  private spare = 0;
  private child!: Phaser.GameObjects.Image;
  private patches: Phaser.GameObjects.Image[] = [];
  private soot: Phaser.GameObjects.Image[] = [];
  private gloom!: Phaser.GameObjects.Image;
  private lip!: Phaser.GameObjects.Image;
  private marks!: Phaser.GameObjects.Graphics;
  private gauge!: Phaser.GameObjects.Graphics;
  private goal!: Phaser.GameObjects.Text;
  private prompt!: Phaser.GameObjects.Text;
  private words!: Phaser.GameObjects.Text;
  private wordsLeft = 0;
  private paused: Phaser.GameObjects.Container | null = null;
  private scrape = 0;

  constructor() {
    super('chimney');
  }

  init(data: ChimneyStart): void {
    this.start = data;
  }

  create(): void {
    this.chimney = new Chimney(this.start.pace);
    this.spare = 0;
    this.wordsLeft = 0;
    this.paused = null;
    this.soot = [];
    this.paint();
    fitCamera(this);

    for (let i = 0; i < PIECES; i++) this.add.image(0, up((i + 1) * PIECE), `flue-${i}`).setOrigin(0).setScale(1 / DETAIL);
    this.add.image(0, -EDGE, 'flue-hearth').setOrigin(0).setScale(1 / DETAIL);
    this.add.image(0, up(TOP.from + TOP.height), 'flue-top').setOrigin(0).setScale(1 / DETAIL);
    this.patches = this.chimney.patches.map((p, i) => this.add.image(across(p.x), up(p.y), `flue-patch-${i}`).setScale(1 / DETAIL));
    this.chimney.ledges.forEach((l, i) => {
      const right = l.side === 'right';
      this.add.image(right ? across(FLUE.width) : across(0), up(l.y + FLUE.ledgeThick) - EDGE, `flue-ledge-${i}`).setOrigin(right ? 1 : 0, 0).setFlipX(right).setScale(1 / DETAIL).setDepth(3);
    });
    this.child = this.add.image(0, 0, frameKey('climb', 0)).setOrigin(0.5, PERSON.feetY / PERSON.height).setScale(1 / DETAIL).setDepth(4);
    this.lip = this.add.image(VIEW.width / 2, up(RIM) - 14, 'flue-lip').setOrigin(0.5, 0).setScale(1 / DETAIL).setDepth(5).setVisible(false);
    this.marks = this.add.graphics().setDepth(6);
    this.gloom = this.add.image(0, 0, 'flue-gloom').setOrigin(0).setScale(4).setScrollFactor(0).setDepth(7);
    this.words = label(this, 0, 0, '', 19, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 9, y: 5 } }).setOrigin(0.5, 1).setDepth(8).setVisible(false);
    this.makeHud();

    this.keys = this.input.keyboard!.addKeys(KEYS) as typeof this.keys;
    this.keys.m.on('down', () => this.note(toggleMute() ? 'Sound off' : 'Sound on'));
    for (const key of [this.keys.p, this.keys.esc]) key.on('down', () => this.togglePause());
    this.follow(1);
    this.cameras.main.fadeIn(400);
    this.say('It is very dark. And very sooty. Up we go!', 3);
  }

  /** Paints everything, the first time only. */
  private paint(): void {
    if (this.textures.exists('flue-gloom')) return;
    const { width, height } = VIEW;
    for (let i = 0; i < PIECES; i++) draw(this, `flue-${i}`, width, PIECE * UNIT, DETAIL, (c) => paintPiece(c, width, i));
    draw(this, 'flue-hearth', width, 240, DETAIL, (c) => {
      c.translate(0, EDGE);
      paintHearth(c, width, 240 - EDGE);
    });
    draw(this, 'flue-top', width, TOP.height * UNIT, DETAIL, (c) => paintTop(c, width));
    draw(this, 'flue-lip', FLUE.width * UNIT + 148, 340, DETAIL, (c) => paintLip(c, FLUE.width * UNIT + 148, 340));
    this.chimney.patches.forEach((_, i) => draw(this, `flue-patch-${i}`, EDGE * 2, EDGE * 2, DETAIL, (c) => {
      c.translate(EDGE, EDGE);
      paintPatch(c, i);
    }));
    this.chimney.ledges.forEach((l, i) => draw(this, `flue-ledge-${i}`, l.out * UNIT, EDGE * 2, DETAIL, (c) => {
      c.translate(0, EDGE);
      paintLedge(c, l);
    }));
    draw(this, 'flue-soot', EDGE * 2, EDGE * 2, DETAIL, (c) => {
      c.translate(EDGE, EDGE);
      paintSoot(c);
    });
    for (const pose of ['climb', 'brush', 'stand'] as const) {
      for (let f = 0; f < FRAMES; f++) {
        draw(this, frameKey(pose, f), PERSON.width * BIG, PERSON.height * BIG, DETAIL, (c) => {
          c.scale(BIG, BIG);
          drawPerson(c, 'child', 'down', f, pose);
        });
      }
    }
    draw(this, 'flue-gloom', width, height, 0.25, (c) => paintGloom(c, width, height));
  }

  private makeHud(): void {
    const still = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T): T => o.setScrollFactor(0).setDepth(20) as T;
    still(panel(this, 16, 14, 560, 48));
    this.goal = still(label(this, 34, 26, '', 21));
    this.gauge = still(this.add.graphics());
    this.prompt = still(label(this, VIEW.width / 2, VIEW.height - 74, 'Hold Space:  Brush off the soot', 25,
      { color: DARK, backgroundColor: GOLD, padding: { x: 16, y: 8 }, fontStyle: 'bold' }).setOrigin(0.5));
    still(label(this, VIEW.width / 2, VIEW.height - 16, 'Climb: arrows / WASD    Brush: hold Space    When dust trickles down, get out of the way!    Pause: P', 17,
      { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1).setAlpha(0.85));
  }

  override update(_time: number, deltaMs: number): void {
    if (this.paused) return;
    setMood('jaunty');
    const { keys, chimney } = this;
    const delta = Math.min(deltaMs / 1000, 0.1);
    this.spare += delta;
    while (this.spare >= STEP) {
      this.spare -= STEP;
      const events = chimney.step({
        dx: Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown),
        up: Number(keys.up.isDown || keys.w.isDown) - Number(keys.down.isDown || keys.s.isDown),
        hold: keys.space.isDown,
      }, STEP);
      for (const event of events) this.react(event);
    }
    this.show(delta);
    this.follow(1 - Math.exp(-delta * 7));
  }

  private react(event: ChimneyEvent): void {
    switch (event.type) {
      case 'dust':
        sound.trickle();
        break;
      case 'burst':
        this.puff(across(event.x), up(event.y));
        break;
      case 'hit':
        sound.thump();
        this.cameras.main.shake(140, 0.006);
        this.say(Phaser.Utils.Array.GetRandom(OUCH), 1.6);
        break;
      case 'brushed':
        sound.done();
        this.say(event.left ? Phaser.Utils.Array.GetRandom(BRUSHED) : 'Spotless! Now, out at the top.', event.left ? 1.4 : 2.4);
        break;
      case 'missedSome':
        sound.locked();
        this.say('I have missed a bit. Down again!', 2.4);
        break;
      case 'out':
        this.popOut();
        break;
    }
  }

  /** Out into the daylight, a good look round, and back to the street. */
  private popOut(): void {
    sound.win();
    this.lip.setVisible(true);
    this.say('Cooee! I can see all of London! It is mostly fog.', 3);
    this.time.delayedCall(2900, () => {
      this.cameras.main.fadeOut(300);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.start.done(this.chimney.time);
        this.scene.stop();
      });
    });
  }

  private puff(x: number, y: number): void {
    for (let i = 0; i < 10; i++) {
      const cloud = this.add.circle(x + (i - 4.5) * 7, y - (i % 3) * 8, 11, 0x1a1418, 0.6).setDepth(5);
      this.tweens.add({ targets: cloud, x: cloud.x + (i - 4.5) * 9, y: cloud.y - 22, scale: 2, alpha: 0, duration: 700, onComplete: () => cloud.destroy() });
    }
  }

  private show(delta: number): void {
    const { chimney, child, marks } = this;
    const { pos } = chimney;
    const clock = this.time.now / 1000;
    const pose: Pose = chimney.out ? 'stand' : chimney.brushing ? 'brush' : 'climb';
    const frame = chimney.brushing ? 1 + (Math.floor(clock * 9) % 4) : chimney.moving ? 1 + (Math.floor(clock * 7) % 4) : 0;
    child.setTexture(frameKey(pose, frame)).setPosition(across(pos.x), up(pos.y + (chimney.out ? 0.35 : 0)))
      .setAngle(chimney.sliding > 0 ? Math.sin(clock * 40) * 9 : 0).setAlpha(chimney.grace > 0 && Math.floor(clock * 12) % 2 ? 0.6 : 1);

    this.scrape -= delta;
    if (chimney.brushing && this.scrape <= 0) {
      this.scrape = 0.24;
      sound.work();
    }

    chimney.patches.forEach((p, i) => this.patches[i]!.setAlpha(p.done ? 0 : 1 - p.progress * 0.75));
    while (this.soot.length < chimney.soot.length) this.soot.push(this.add.image(0, 0, 'flue-soot').setScale(1 / DETAIL).setDepth(4.5));
    this.soot.forEach((pic, i) => {
      const s = chimney.soot[i];
      pic.setVisible(!!s && s.warning <= 0);
      if (s) pic.setPosition(across(s.x), up(s.y));
    });

    marks.clear();
    for (const s of chimney.soot) if (s.warning > 0) this.trickle(s.x, s.y, clock);
    const patch = chimney.brushing ?? chimney.inReach();
    this.prompt.setVisible(!!patch && !chimney.brushing && !chimney.out);
    if (patch) {
      const top = up(pos.y) - 152;
      marks.fillStyle(0x15110f, 0.85).fillRoundedRect(across(pos.x) - 38, top, 76, 12, 4);
      marks.fillStyle(0xdcb765, 1).fillRoundedRect(across(pos.x) - 36, top + 2, Math.max(4, patch.progress * 72), 8, 3);
    }

    this.wordsLeft -= delta;
    this.words.setVisible(this.wordsLeft > 0).setPosition(across(pos.x), up(pos.y) - 164);
    const total = chimney.patches.length;
    this.goal.setText(chimney.left ? `Brush every sooty patch   (${total - chimney.left} of ${total} done)` : 'All clean! Climb out at the top');
    this.showGauge();
  }

  /** Dust, pale enough to see, all the way down until something is in its way. */
  private trickle(x: number, from: number, clock: number): void {
    const { ledges } = this.chimney;
    const shelf = ledges.filter((l) => l.y < from && (l.side === 'left' ? x < l.out : x > FLUE.width - l.out)).at(-1);
    const bottom = Math.max(shelf ? shelf.y + FLUE.ledgeThick : 0, this.chimney.pos.y - 3);
    const long = (from - bottom) * UNIT;
    this.marks.fillStyle(0xe6d8bd, 0.1).fillRect(across(x) - 17, up(from), 34, long);
    for (let i = 0; i < 34; i++) {
      const fall = ((clock * 0.75 + i * 0.381) % 1) * long;
      this.marks.fillStyle(0xe6d8bd, 0.75).fillCircle(across(x) + Math.sin(i * 7.3) * 13, up(from) + fall, 1.8 + (i % 3) * 0.7);
    }
  }

  /** How high he is, and where the patches are that he has not done. */
  private showGauge(): void {
    const { gauge, chimney } = this;
    const [x, top, tall] = [VIEW.width - 62, 130, 480];
    const at = (y: number): number => top + tall * (1 - y / FLUE.height);
    gauge.clear().fillStyle(0x15110f, 0.8).fillRoundedRect(x - 22, top - 26, 44, tall + 52, 5);
    gauge.lineStyle(1.5, 0x8d7443, 0.8).strokeRoundedRect(x - 19, top - 23, 38, tall + 46, 3);
    gauge.fillStyle(0x3a302a, 1).fillRoundedRect(x - 4, top, 8, tall, 3);
    for (const p of chimney.patches) {
      if (p.done) gauge.fillStyle(0xdcb765, 1).fillCircle(x, at(p.y), 5);
      else gauge.fillStyle(0x000000, 1).fillCircle(x, at(p.y), 7).lineStyle(1.5, 0xe9dcc0, 0.8).strokeCircle(x, at(p.y), 7);
    }
    const y = at(chimney.pos.y);
    gauge.fillStyle(0xe9dcc0, 1).fillTriangle(x - 18, y - 7, x - 18, y + 7, x - 7, y);
  }

  private follow(ease: number): void {
    const camera = this.cameras.main;
    const { pos } = this.chimney;
    const goal = Math.min(up(pos.y) - 540, 110 - VIEW.height);
    camera.scrollY += (goal - camera.scrollY) * ease;
    // Daylight creeps down from the top.
    this.gloom.setAlpha(1 - 0.85 * (pos.y / FLUE.height) ** 1.5);
  }

  private say(words: string, seconds: number): void {
    this.words.setText(words);
    this.wordsLeft = seconds;
  }

  private note(words: string): void {
    const note = label(this, VIEW.width / 2, 90, words, 24, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5).setScrollFactor(0).setDepth(30);
    this.tweens.add({ targets: note, alpha: 0, delay: 600, duration: 400, onComplete: () => note.destroy() });
  }

  private togglePause(): void {
    if (this.chimney.out) return;
    if (this.paused) {
      this.paused.destroy();
      this.paused = null;
      return;
    }
    setMood('silent');
    const [x, y] = [VIEW.width / 2, VIEW.height / 2];
    this.paused = this.add.container(0, 0, [
      this.add.rectangle(x, y, VIEW.width, VIEW.height, 0x0d0a14, 0.6),
      panel(this, x - 300, y - 130, 600, 240, 0.96),
      label(this, x, y - 70, 'Paused', 62, { color: GOLD, fontStyle: 'bold italic' }).setOrigin(0.5),
      label(this, x, y + 10, 'You wedge your elbows in and have a rest.', 24).setOrigin(0.5),
      label(this, x, y + 74, 'Press P to carry on', 23, { color: GOLD }).setOrigin(0.5),
    ]).setScrollFactor(0, 0, true).setDepth(40);
  }
}

const across = (x: number): number => LEFT + x * UNIT;
const up = (y: number): number => -y * UNIT;
const frameKey = (pose: Pose, frame: number): string => `flue-child-${pose}-${frame}`;
