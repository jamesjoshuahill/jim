import Phaser from 'phaser';
import { PERSON, type Pose } from '../art/people.ts';
import { FLAT, propBounds } from '../art/props.ts';
import { SCENERY } from '../art/scenery.ts';
import { DETAIL, TILE } from '../art/shapes.ts';
import { type Vec, dist } from '../sim/geometry.ts';
import { LEVELS, type LevelId } from '../sim/levels/index.ts';
import { pace } from '../sim/hunger.ts';
import type { House } from '../sim/house.ts';
import type { Walker } from '../sim/place.ts';
import type { Folk } from '../sim/street.ts';
import type { Menu } from '../sim/table.ts';
import { type GameEvent, type Guard, type Input, type JobSpot, type Kid, TUNING, World } from '../sim/world.ts';
import { currentMood, setMood } from '../music.ts';
import { houseState, openLevel, saveHouse } from '../save.ts';
import { sound, toggleMute } from '../sound.ts';
import type { JimLook, ShopDef } from '../sim/level.ts';
import type { ChimneyStart } from './ChimneyScene.ts';
import type { ShopStart } from './ShopScene.ts';
import type { TableStart } from './TableScene.ts';
import type { TrayStart } from './TrayScene.ts';
import type { WardrobeStart } from './WardrobeScene.ts';
import { LIGHT_DETAIL, fogKey, lightKey, mapKey, paintLevel, paintJim, personKey, propKey, sleeperIn } from './pictures.ts';
import { DARK, label } from './ui.ts';

const STEP = 1 / 60;
const NOTHING_PRESSED = { interact: false, throwFood: false, raspberry: false, eat: false };
/** Colours Jim in after the chimney. */
const SOOTY = 0x968c8c;
const FEET = PERSON.feetY / PERSON.height;

const SAYINGS: Partial<Record<GameEvent['type'], readonly string[]>> = {
  noticed: ['Hm?', 'Eh?', 'What the...?'],
  spotted: ['Oi! You!', 'Stop right there!', 'Come back here!'],
  thief: ['Stop, thief!', 'Oi! Put that back!', 'I saw that!'],
  missesKey: ["Where's my key?!", 'My key! Who took my key?'],
  lostYou: ["Where'd they go?", 'Vanished! Bah!', 'I need a sit down...'],
  heard: ['What was that?', "Who's there?", 'Did I hear...?'],
  wokeUp: ['Wuh?! Pudding?!', 'Snrk! Who? What?'],
  munching: ['Ooh! Free supper!', "Don't mind if I do!", 'Mmm! Finders keepers!'],
  warned: ["Psst! Matron's coming!", 'Hide! Quick!', 'Bonnet alert!'],
  bullySaw: ["I'm telling on you!", 'Matron! Maaatron!', "Ooh, you're for it now!"],
  bullyTold: ['They went that way!', 'It was them! I saw!'],
  forgotYou: ['Now, what was I after?', 'Must have been a pigeon.', 'My feet hurt. Never mind.'],
  spoonMissed: ['One, two... TWO? Where is the other spoon?', 'A spoon is missing! Nobody leave the house!'],
  bribed: ['Mmf. I saw nuffink.', 'Pleasure doing business.'],
};

const KEYS = {
  up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
  run: 'SHIFT', e: 'E', space: 'SPACE', q: 'Q', f: 'F', p: 'P', esc: 'ESC', m: 'M',
} as const;

type Keys = Record<keyof typeof KEYS, Phaser.Input.Keyboard.Key>;

const NAGS = {
  work: ['Hurry up!', 'Faster, child!', 'Put your back into it!', 'My granny works quicker!', 'Work harder!', 'Chop chop!', 'Is that all you have done?'],
  idle: ['That will not do itself!', 'Did I say you could stop?', 'Get on with it!', 'No dawdling!'],
  running: ['No running!', 'Walk, child, walk!', 'This is not a racecourse!'],
} as const;

const RUDE = {
  running: ['No running! That is a black mark!', 'Running! In THIS house! Black mark!', 'I saw that! Black mark!'],
  raspberry: ['How RUDE! Black mark!', 'Put that tongue away! Black mark!', 'Well, I never! Black mark!'],
  eating: ['Eating on duty! Black mark!', 'Is that a crumb? Black mark!', 'Chewing! I saw chewing! Black mark!'],
} as const;

interface Bubble {
  text: Phaser.GameObjects.Text;
  at: () => Vec;
  left: number;
}

/** Draws the world, and passes the keyboard to it. The rules live in src/sim. */
export class PlayScene extends Phaser.Scene {
  world!: World;
  private keys!: Keys;
  private spare = 0;
  private readonly pressed = { ...NOTHING_PRESSED };
  /** What Jim has on. */
  private look: JimLook = 'child';
  private child!: Phaser.GameObjects.Image;
  private eyes!: Phaser.GameObjects.Image;
  private people!: Map<Guard | Kid | Folk, Phaser.GameObjects.Image>;
  private dog: Phaser.GameObjects.Image | null = null;
  private levelId: LevelId = 'workhouse';
  private lanterns!: Map<Guard, Phaser.GameObjects.Image>;
  private cones!: Phaser.GameObjects.Graphics;
  private marks!: Phaser.GameObjects.Graphics;
  private gate: Phaser.GameObjects.Image | null = null;
  private keyPic: Phaser.GameObjects.Image | null = null;
  private foodPics!: Map<string, Phaser.GameObjects.Image>;
  private droppedPics!: Map<number, Phaser.GameObjects.Image>;
  private bubbles: Bubble[] = [];
  private busy!: Phaser.GameObjects.Text;
  private propPics!: Phaser.GameObjects.Image[];
  private bundle!: Phaser.GameObjects.Image;
  /** Things in the house that come and go, each with when to show it. */
  private extras: { pic: Phaser.GameObjects.Image; shown: () => boolean }[] = [];
  private mouse: Phaser.GameObjects.Image | null = null;
  /** The last menu he set a table for, so that the next day's is different. Kept from one day to the next. */
  private menu: Menu | null = null;
  private glows!: Map<Vec, Phaser.GameObjects.Image>;
  private calm = 0;
  private workSound = 0;
  private footstep = 0;
  private snore = 0;
  /** The beds with somebody asleep in them, once it is bedtime. */
  private sleepers: Vec[] | null = null;

  constructor() {
    super('play');
  }

  init(data: { level?: LevelId }): void {
    this.levelId = data.level ?? 'workhouse';
  }

  create(): void {
    paintLevel(this, this.levelId);
    this.world = new World(LEVELS[this.levelId], houseState());
    this.spare = 0;
    Object.assign(this.pressed, NOTHING_PRESSED);
    this.bubbles = [];
    this.sleepers = null;
    const { place, level, street, house } = this.world;
    const { day } = SCENERY[this.levelId];

    this.add.image(0, 0, mapKey(level.id)).setOrigin(0).setScale(1 / DETAIL).setDepth(-10);
    // Night goes over everything; the cones and glows go over the night.
    this.add.image(0, 0, lightKey(level.id)).setOrigin(0).setScale(1 / LIGHT_DETAIL).setDepth(50_000).setBlendMode(Phaser.BlendModes.MULTIPLY);
    if (day) {
      const fog = this.add.image(-TILE, 0, fogKey(level.id)).setOrigin(0).setScale(1.06 / LIGHT_DETAIL).setDepth(50_003);
      this.tweens.add({ targets: fog, x: -TILE * 2.3, duration: 26_000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.cones = this.add.graphics().setDepth(50_001);
    this.marks = this.add.graphics().setDepth(90_000);

    this.propPics = place.props.map((prop, i) => {
      const { left, up, width, height } = propBounds(prop);
      return this.add.image(prop.x * TILE, prop.y * TILE, propKey(level.id, i))
        .setOrigin(left / width, up / height).setScale(1 / DETAIL).setDepth(FLAT.has(prop.kind) ? -6 : prop.y * TILE);
    });
    // Yesterday's scrubbing has lasted, where there is none to do today.
    if (house) place.props.forEach((prop, i) => prop.kind === 'stain' && !this.world.spots.some((s) => s.prop === prop) && this.propPics[i]!.setVisible(false));
    this.gate = null;
    if (place.has('gate')) {
      const gate = place.middleOf('gate');
      this.gate = this.add.image(gate.x * TILE, (gate.y + 0.5) * TILE, 'gate-shut').setOrigin(0.5, 1).setScale(1 / DETAIL).setDepth(gate.y * TILE);
    }
    this.keyPic = null;
    const keyhook = place.props.find((p) => p.kind === 'keyhook');
    if (keyhook) {
      const hook = px(keyhook);
      this.keyPic = this.add.image(hook.x, hook.y - 30, 'key').setScale(0.75 / 3).setAngle(90).setDepth(-3);
      this.tweens.add({ targets: this.keyPic, angle: 82, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }

    this.foodPics = new Map(level.food.map((f) =>
      [`${f.x},${f.y}`, this.add.image(f.x * TILE, f.y * TILE - 42, f.name).setScale(0.85 / 3).setDepth((f.y + 0.6) * TILE)]));
    this.droppedPics = new Map();
    this.glows = new Map();
    this.extras = [];
    this.mouse = null;
    if (house) this.furnish(house);

    this.look = house?.wears ?? 'child';
    paintJim(this, this.look);
    this.child = this.personPic(this.look);
    this.bundle = this.add.image(0, 0, 'firewood').setScale(1 / 3).setVisible(false);
    this.eyes = this.add.image(0, 0, 'eyes').setScale(0.9 / 3).setVisible(false).setDepth(80_000);
    this.people = new Map([...this.world.guards, ...this.world.kids, ...(street?.folk ?? [])].map((p) => [p, this.personPic(p.def.look)]));
    this.dog = street?.dog ? this.personPic('dog') : null;
    this.busy = label(this, 0, 0, 'Hard at work', 14, { color: '#e4ecc9', backgroundColor: '#3f5230', padding: { x: 7, y: 3 } })
      .setOrigin(0.5, 0).setDepth(90_001);
    this.lanterns = new Map(this.world.guards.filter((g) => !day && (g.def.look === 'porter' || g.def.look === 'constable'))
      .map((g) => [g, this.add.image(0, 0, 'glow').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6).setDepth(50_002)]));

    this.listenToKeys();
    this.cameras.main.setZoom(DETAIL).setBounds(0, -70, place.width * TILE, place.height * TILE + 110);
    this.drawPeople();
    this.cameras.main.startFollow(this.child, false, 0.12, 0.12, 0, 30);
    this.cameras.main.fadeIn(400);
    this.scene.launch('hud', { play: this });
    this.game.events.on('hidden', this.hush, this);
    this.events.once('shutdown', () => this.game.events.off('hidden', this.hush, this));
    this.say(house ? house.today.hello : street ? 'London! Now, who needs a hand?' : 'Right. Time to go.', () => this.world.player.pos, house || street ? 3.4 : 2.4);
  }

  /** Spoons, clues, what the pedlar sold him, and the pedlar. */
  private furnish(house: House): void {
    const { world } = this;
    const { spoons, clues, pedlar } = house.def;
    const add = (at: Vec, name: string, size: number, depth: number, shown: () => boolean): Phaser.GameObjects.Image => {
      const pic = this.add.image(at.x * TILE, at.y * TILE, name).setScale(size / 3).setDepth(depth);
      this.extras.push({ pic, shown });
      return pic;
    };
    spoons?.at.forEach((at, i) => {
      // On top of the dresser, which is tall, or on a table.
      const lift = world.place.props.some((p) => p.kind === 'dresser' && Math.abs(p.x - at.x) < 1.2 && Math.abs(p.y - at.y) < 0.5) ? 52 : 42;
      add(at, 'silver spoon', 0.7, (at.y + 0.6) * TILE, () => !house.spoonsGone.has(i)).y -= lift;
    });
    for (const clue of clues ?? []) {
      if (clue.id === 'portrait') add(clue, 'turned portrait', 1.3, (clue.y - 0.4) * TILE, () => true);
      const glint = add(clue, 'glint', 0.6, 80_000, () => house.canFind(clue));
      glint.y -= 34;
      this.tweens.add({ targets: glint, scale: 0.36, angle: 45, alpha: 0.5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    for (const { id, place } of pedlar?.shop.goods ?? []) {
      if (!place) continue;
      const pic = add(place, id, id === 'blanket' ? 1.35 : id === 'picture' ? 1.1 : 0.8, (place.y + (id === 'blanket' ? 0.45 : 0)) * TILE, () => house.belongings.includes(id));
      if (id === 'mouse') this.mouse = pic;
      if (id === 'candle') this.extras.push({ pic: this.add.image(pic.x, pic.y, 'glow').setScale(0.9).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD).setDepth(50_002), shown: () => house.belongings.includes(id) });
    }
    if (pedlar) {
      const pic = this.personPic('pedlar').setPosition(pedlar.x * TILE, pedlar.y * TILE + 10).setDepth(pedlar.y * TILE);
      this.extras.push({ pic, shown: () => house.pedlarHere });
    }
    // Whatever is lost, until it is found.
    world.place.props.forEach((prop, i) => {
      const job = world.level.jobs.find((j) => j.fetch?.lost && j.fetch.from === prop.kind);
      if (job) this.extras.push({ pic: this.propPics[i]!, shown: () => house.isHere(prop) && world.player.carrying !== job.fetch!.what && world.spots.some((s) => s.job === job && !s.done) });
    });
  }

  override update(_time: number, deltaMs: number): void {
    if (this.sleepers) {
      setMood('silent');
      this.makeSnores(deltaMs / 1000);
      return;
    }
    const { keys } = this;
    // Fixed steps keep the rules the same on fast and slow screens.
    const delta = Math.min(deltaMs / 1000, 0.1);
    this.spare += delta;
    while (this.spare >= STEP) {
      this.spare -= STEP;
      const input: Input = {
        dx: Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown),
        dy: Number(keys.down.isDown || keys.s.isDown) - Number(keys.up.isDown || keys.w.isDown),
        run: keys.run.isDown,
        hold: keys.space.isDown,
        ...this.pressed,
      };
      Object.assign(this.pressed, NOTHING_PRESSED);
      for (const event of this.world.step(input, STEP)) this.react(event);
    }
    // Gone to bed: nobody is up to be drawn.
    if (this.world.phase === 'bed') return;

    this.drawPeople();
    this.drawCones();
    this.updateBubbles(delta);
    this.makeFootsteps(delta);
    this.makeSnores(delta);
    this.makeWorkSounds(delta);
    this.chooseMusic(delta);
  }

  /** Peril the moment anyone gives chase, and a little while after they give up. */
  private chooseMusic(delta: number): void {
    const { world } = this;
    if (world.phase !== 'playing') {
      setMood('silent');
      this.calm = 0;
      return;
    }
    this.calm = world.guards.some((g) => g.mode === 'chase') ? 2.5 : this.calm - delta;
    setMood(this.calm > 0 ? 'peril' : world.house ? 'grand' : world.street ? 'jaunty' : 'creepy');
  }

  private makeWorkSounds(delta: number): void {
    this.workSound -= delta;
    if (!this.world.working || this.workSound > 0) return;
    const beating = this.world.working.job.pose === 'beat';
    this.workSound = beating ? 0.45 : 0.35;
    if (beating) sound.thump();
    else sound.work();
  }

  private personPic(look: string): Phaser.GameObjects.Image {
    return this.add.image(0, 0, personKey(look, 'down', 0)).setOrigin(0.5, FEET).setScale(1 / DETAIL);
  }

  /** No music from a tab nobody is looking at. */
  private hush(): void {
    if (currentMood() !== 'silent') setMood('silent');
  }

  private listenToKeys(): void {
    this.keys = this.input.keyboard!.addKeys(KEYS) as Keys;
    const { keys, pressed } = this;
    // Key-down events, because polling misses a tap shorter than one frame.
    keys.space.on('down', () => (pressed.interact = true));
    keys.e.on('down', () => (pressed.eat = true));
    keys.q.on('down', () => (pressed.throwFood = true));
    keys.f.on('down', () => (pressed.raspberry = true));
    keys.m.on('down', () => this.game.events.emit('muted', toggleMute()));
    for (const key of [keys.p, keys.esc]) {
      key.on('down', () => {
        // The end screen has its own keys.
        if (this.world.phase === 'won' || this.world.phase === 'bed') return;
        this.game.events.emit('paused');
        this.hush();
        this.scene.pause();
      });
    }
  }

  // --- reacting to what happened ------------------------------------------

  private react(event: GameEvent): void {
    this.game.events.emit('sim', event);
    const child = (): Vec => this.world.player.pos;
    if ('guard' in event && event.type !== 'caught') {
      const lines = event.type === 'nags' ? NAGS[event.about] : event.type === 'sawRude' ? RUDE[event.why] : event.type === 'remarks' ? [event.line] : SAYINGS[event.type];
      if (lines) this.say(Phaser.Utils.Array.GetRandom([...lines]), () => event.guard.pos, event.type === 'remarks' ? 3.2 : event.type === 'sawRude' ? 2.4 : 1.7);
    }
    if ('folk' in event) this.say(event.line, () => event.folk.pos, 1.8 + event.line.length * 0.05);
    if ('kid' in event) {
      const { kid } = event;
      const { role } = kid.def;
      const shout = role.friend && role.favour.kind === 'racket' ? role.favour.shout : '';
      const { tales } = kid.def;
      const own = tales && { bullySaw: tales.saw, bullyTold: tales.told, bribed: tales.bribed, racket: null, warned: null, kidSays: null, sneers: null, sneaksOff: null, foiled: null, displeased: null }[event.type];
      const line = 'line' in event ? event.line : event.type === 'racket' ? shout : Phaser.Utils.Array.GetRandom([...own ?? SAYINGS[event.type] ?? ['...']]);
      this.say(line, () => kid.pos, 'line' in event ? 1.6 + line.length * 0.045 : 2);
    }
    switch (event.type) {
      case 'kidSays':
      case 'bribed':
        sound.rustle();
        break;
      case 'warned':
        sound.whistle();
        break;
      case 'racket':
        sound.clatter();
        this.ring(event.kid.pos, TUNING.racketNoise);
        break;
      case 'sneers':
      case 'bullySaw':
        sound.taunt();
        break;
      case 'bullyTold':
        sound.oi();
        break;
      case 'noticed':
      case 'heard':
      case 'nags':
      case 'remarks':
      case 'missesKey':
        sound.huh();
        break;
      case 'spotted':
      case 'thief':
        sound.oi();
        this.cameras.main.shake(120, 0.004);
        break;
      case 'hid':
      case 'unhid':
        sound.rustle();
        break;
      case 'gotKey':
        sound.key();
        this.keyPic?.setVisible(false);
        this.say('Finders keepers!', child, 1.8);
        break;
      case 'gotFood':
        sound.pickUp();
        this.foodPics.get(`${event.from.x},${event.from.y}`)?.setVisible(false);
        this.say(`Yoink! One ${event.name}.`, child, 1.8);
        break;
      case 'ate':
        sound.munch();
        this.say(`Mmm. ${event.name[0]!.toUpperCase()}${event.name.slice(1)}!`, child, 1.4);
        break;
      case 'full':
        this.say("I couldn't eat another crumb.", child, 1.6);
        break;
      case 'hungry':
        this.say('My tummy is rumbling. I need to eat!', child, 2.6);
        break;
      case 'fetched':
        sound.pickUp();
        this.say(event.job.fetch!.hint, child, 2.4);
        break;
      case 'spotDone': {
        sound.done();
        const i = this.world.place.props.indexOf(event.spot.prop);
        const after = `${propKey(this.world.level.id, i)}-done`;
        if (this.textures.exists(after)) this.propPics[i]!.setTexture(after);
        if (event.spot.prop.kind === 'fireplace') this.warm(event.spot.prop);
        if (event.spot.prop.kind === 'stain') this.propPics[i]!.setVisible(false);
        if (event.spot.prop.kind === 'carpet') this.dust(event.spot.prop);
        // The tea has taken him upstairs, so there is no need to pan all that way.
        if (event.spot.job.game?.kind === 'tray') this.cameras.main.centerOn(child().x * TILE, child().y * TILE);
        this.say('That one is done!', child, 1.5);
        break;
      }
      case 'jobDone':
        this.say(`All done! I earned a ${event.pay}.`, child, 2.6);
        break;
      case 'allJobsDone':
        this.say(`Every chore finished! A whole ${event.pay}!`, child, 3.5);
        break;
      case 'emptyPockets':
        this.say('Nothing in my pockets but fluff.', child, 1.6);
        break;
      case 'gateLocked':
        sound.locked();
        this.say('Locked! The Master keeps the key.', child, 2.2);
        break;
      case 'gateOpened':
        sound.gate();
        this.gate?.setTexture('gate-open');
        this.say('Ta-ta, Grimstone!', child, 1.8);
        break;
      case 'threw': {
        sound.throw();
        const from = px(event.from);
        const to = px(event.food.pos);
        const pic = this.add.image(from.x, from.y - 40, event.food.name).setScale(0.85 / 3).setDepth(to.y);
        this.droppedPics.set(event.food.id, pic);
        this.tweens.add({ targets: pic, x: to.x, duration: 300 });
        this.tweens.add({ targets: pic, y: to.y, angle: 360, duration: 300, ease: 'Back.in' });
        this.ring(event.food.pos, TUNING.throwNoise);
        break;
      }
      case 'raspberry':
        sound.raspberry();
        this.say('Thbbbpt!', child, 1);
        this.ring(child(), TUNING.raspberryNoise);
        break;
      case 'bell':
        sound.bell();
        this.say('Ding! Ding! Ding!', () => event.at, 2.2);
        this.ring(event.at, 14);
        break;
      case 'caught':
        sound.caught();
        if (event.punishment) {
          this.keyPic?.setVisible(true);
          this.gate?.setTexture('gate-shut');
          const { lockedAway } = event.punishment;
          if (lockedAway) this.foodPics.get(`${lockedAway.at.x},${lockedAway.at.y}`)?.setVisible(false);
        }
        break;
      case 'respawned':
        this.cameras.main.fadeIn(350);
        break;
      case 'won':
        sound.win();
        openLevel(this.levelId === 'workhouse' ? 'streets' : 'house');
        break;
      case 'folkSays':
        sound.rustle();
        break;
      case 'shouts':
        sound.oi();
        this.ring(event.folk.pos, TUNING.shoutNoise);
        break;
      case 'jobTaken':
        sound.pickUp();
        break;
      case 'jobPaid':
        sound.done();
        this.popCoins(event.streetJob.pay);
        // It does not come off, either.
        if (event.streetJob.kind === 'climb') this.child.setTint(SOOTY);
        break;
      case 'soldPaper':
        sound.coin();
        break;
      case 'pinched':
        sound.pickUp();
        if (event.coins) this.popCoins(event.coins);
        this.say(event.food ? `Yoink! One ${event.food}.` : 'Light as a feather. That was me.', child, 2);
        break;
      case 'bought':
        sound.coin();
        this.say(`One ${event.name}, paid for and everything!`, child, 2);
        break;
      case 'tooPoor':
        sound.locked();
        this.say(`I need ${event.price} coin${event.price === 1 ? '' : 's'} for that.`, child, 2);
        break;
      case 'dogFound':
        sound.woof();
        this.say('Here, Biscuit! Good boy!', child, 2);
        break;
      case 'dogWaits':
        sound.woof();
        this.say('Hello, dog! Somebody must be missing you.', child, 2.6);
        break;
      case 'upChimney':
        this.goUpChimney();
        break;
      case 'notNow':
        this.say(this.world.house ? 'Not while I am being chased!' : 'Not with a constable on my heels!', child, 2);
        break;
      case 'playGame':
        this.playGame(event.spot);
        break;
      case 'trespass':
        sound.huh();
        this.say(`Ooh. I am not allowed in ${event.room.name}.`, child, 2.4);
        break;
      case 'houseJobDone':
        this.say([event.job.done, event.left ? (event.job.done ? null : 'Job done! What is next?') : 'Every job done!'].filter(Boolean).join(' '), child, event.job.done ? 4.2 : 2.6);
        break;
      case 'rings':
        sound.bell();
        this.say(event.bell.ring, child, 5);
        break;
      case 'sawRude':
        sound.caught();
        break;
      case 'displeased':
        sound.caught();
        this.cameras.main.shake(120, 0.004);
        break;
      case 'late':
        sound.caught();
        this.say('Too late! That is a black mark. But it still needs doing.', child, 3.4);
        break;
      case 'nearlyBedtime':
        sound.chime(1);
        this.say('It is nearly bedtime, and I have not finished!', child, 3.4);
        break;
      case 'bedtimeStruck':
        sound.chime(4);
        break;
      case 'sneaksOff':
        sound.taunt();
        break;
      case 'foiled':
        sound.done();
        this.say('Caught you, Sneed!', child, 2);
        break;
      case 'spoilt': {
        sound.clatter();
        const i = this.world.place.props.indexOf(event.spot.prop);
        // A table keeps its laid look, as most of it is still there.
        if (event.spot.job.game?.kind !== 'table') this.propPics[i]!.setTexture(propKey(this.world.level.id, i)).setVisible(true);
        this.glows.get(event.spot.prop)?.destroy();
        this.glows.delete(event.spot.prop);
        this.say(event.words, child, 4);
        break;
      }
      case 'gotSpoon':
        sound.clink();
        this.say('Yoink! One silver spoon. The pedlar buys these.', child, 2.6);
        break;
      case 'spoonMissed':
        sound.oi();
        break;
      case 'foundClue':
        sound.key();
        this.say(event.clue.words, child, 6);
        break;
      case 'pedlarCame':
        sound.whistle();
        this.say(event.cry, () => this.world.house!.def.pedlar!, 4);
        break;
      case 'pedlarMet':
        this.say(event.line, () => this.world.house!.def.pedlar!, 9);
        break;
      case 'openShop':
        this.goShopping(event.shop);
        break;
      case 'notDone': {
        sound.huh();
        const bed = this.world.house!.bed();
        const butler = this.world.guards.find((g) => g.def.id === 'butler');
        const words = `To bed? You have not finished: ${event.undone.map((j) => j.title.toLowerCase()).join(', ')}.\nNo wages for that, and the same work again tomorrow. Press Space again if you do not care.`;
        // He has a way of being heard all over the house.
        this.say(`${butler?.def.name ?? 'The butler'}: ${words}`, () => bed, 7);
        break;
      }
      case 'bedtime':
        saveHouse(event.verdict.next);
        break;
    }
  }

  /** Bedtime: a look along the attic, with everybody asleep in their own rooms. */
  lightsOut(): void {
    const { place, level } = this.world;
    this.sleepers = [];
    place.props.forEach((prop, i) => {
      if (!sleeperIn(level, prop)) return;
      this.propPics[i]!.setTexture(`${propKey(level.id, i)}-asleep`);
      this.sleepers!.push(prop);
    });
    for (const pic of [this.child, this.eyes, this.bundle, this.busy, ...this.people.values(), ...this.bubbles.map((b) => b.text)]) pic.setVisible(false);
    this.cones.clear();
    this.marks.clear();
    this.snore = 0.5;
    const { width, height } = place;
    this.add.rectangle(0, -2 * TILE, width * TILE, (height + 4) * TILE, 0x141a38, 0.5).setOrigin(0).setDepth(50_001);
    const house = this.world.house!;
    const attic = house.roomAt(house.bed());
    const middle = (attic ? attic.x + attic.w / 2 : house.bed().x) * TILE;
    this.cameras.main.stopFollow().setZoom(DETAIL * 1.22).centerOn(middle, 3 * TILE).fadeIn(500);
  }

  private goUpChimney(): void {
    this.playSmallGame('chimney', { pace: pace(this.world.player.energy), done: (seconds) => this.world.street!.chimneySwept(seconds) } satisfies ChimneyStart);
  }

  private playGame(spot: JobSpot): void {
    const { world } = this;
    const game = world.gameAt(spot);
    if (!game) return;
    const quick = pace(world.player.energy);
    const day = world.house?.dayTime ?? null;
    const done = (seconds: number): void => world.wonGame(spot, seconds);
    if (game.kind === 'table') {
      this.menu = world.menuFor(spot, game.table, this.menu, Math.random);
      this.playSmallGame('table', { def: game.table, menu: this.menu, pace: quick, day, done } satisfies TableStart);
    } else if (game.kind === 'wardrobe') {
      this.playSmallGame('wardrobe', { wish: game.wishes[(world.house?.state.day ?? 0) % game.wishes.length]!, day, done } satisfies WardrobeStart);
    } else {
      const bell = world.house?.bell;
      this.playSmallGame('tray', { def: game.tray, look: this.look, pace: quick, bell: bell?.def.job === spot.job.id ? { left: bell.left, limit: bell.def.limit } : null, day, done } satisfies TrayStart);
    }
  }

  private goShopping(shop: ShopDef): void {
    const house = this.world.house!;
    this.playSmallGame('shop', { shop, house, look: shop.id === 'cook' ? 'housecook' : 'pedlar', done: () => {} } satisfies ShopStart);
  }

  /** Everything here stands still while a small game is played in a scene of its own. */
  private playSmallGame<Start extends ChimneyStart | TableStart | TrayStart | WardrobeStart | ShopStart>(scene: string, start: Start): void {
    this.scene.sleep('hud');
    this.scene.launch(scene, {
      ...start,
      done: (seconds: number) => {
        start.done(seconds);
        this.input.keyboard!.resetKeys();
        Object.assign(this.pressed, NOTHING_PRESSED);
        this.scene.wake('hud');
        this.scene.resume();
        if (scene !== 'shop') this.cameras.main.fadeIn(350);
      },
    });
    this.scene.pause();
  }

  /** Coins jump out over Jim's head. */
  private popCoins(count: number): void {
    const { x, y } = px(this.world.player.pos);
    for (let i = 0; i < count; i++) {
      const pic = this.add.image(x + (i - (count - 1) / 2) * 24, y - 70, 'coin').setScale(0.7 / 3).setDepth(95_000);
      this.tweens.add({ targets: pic, y: y - 135, duration: 420, delay: i * 90, ease: 'Quad.out', onStart: () => sound.coin() });
      this.tweens.add({ targets: pic, alpha: 0, duration: 350, delay: 750 + i * 90, onComplete: () => pic.destroy() });
    }
  }

  /** A fire that has just been lit. */
  private warm(at: Vec): void {
    const { x, y } = px(at);
    const glow = this.add.image(x, y + 6, 'glow').setScale(1.5).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(50_002);
    this.glows.set(at, glow);
    this.tweens.add({ targets: glow, alpha: 0.7, duration: 900, onComplete: () => this.tweens.add({ targets: glow, alpha: 0.55, scale: 1.4, duration: 280, yoyo: true, repeat: -1, ease: 'Sine.inOut' }) });
  }

  /** The last of what was in a carpet. */
  private dust(at: Vec): void {
    const { x, y } = px(at);
    for (let i = 0; i < 9; i++) {
      const puff = this.add.circle(x + (i - 4) * 11, y - 45 + (i % 3) * 14, 12, 0xcfc3a4, 0.5).setDepth(95_000);
      this.tweens.add({ targets: puff, x: puff.x + (i - 4) * 9, y: puff.y - 26, scale: 2.2, alpha: 0, duration: 900, onComplete: () => puff.destroy() });
    }
  }

  /** A ripple showing how far a noise carries. */
  private ring(at: Vec, radius: number): void {
    const { x, y } = px(at);
    const circle = this.add.circle(x, y, radius * TILE).setStrokeStyle(2, 0xf3e6c4, 0.4).setDepth(-2).setScale(0.05);
    this.tweens.add({ targets: circle, scale: 1, alpha: 0, duration: 650, ease: 'Quad.out', onComplete: () => circle.destroy() });
  }

  private say(words: string, at: () => Vec, seconds: number): void {
    // Only one bubble per speaker: a new line replaces the old one.
    const here = at();
    this.bubbles = this.bubbles.filter((b) => {
      if (b.at() !== here) return true;
      b.text.destroy();
      return false;
    });
    const text = label(this, 0, 0, words, 17, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 9, y: 5 }, wordWrap: { width: 580 } })
      .setOrigin(0.5, 1).setDepth(100_000);
    this.bubbles.push({ text, at, left: seconds });
  }

  private updateBubbles(delta: number): void {
    const view = this.cameras.main.worldView;
    const placed: Phaser.GameObjects.Text[] = [];
    this.bubbles = this.bubbles.filter((b) => {
      b.left -= delta;
      if (b.left <= 0) {
        b.text.destroy();
        return false;
      }
      const { x, y } = px(b.at());
      const half = b.text.width / 2 + 8;
      const onScreen = view.contains(x, y);
      // The house's attic is at the top of the map, where the job list and the black marks would cover the words.
      const [left, right] = this.world.house && y - 122 - b.text.height < view.top + 200 ? [304, 356] : [0, 0];
      b.text.setPosition(onScreen ? Phaser.Math.Clamp(x, view.left + left + half, view.right - right - half) : x, y - 122);
      this.makeRoom(b.text, placed, view.top + 70);
      placed.push(b.text);
      return true;
    });
  }

  /** Moves a bubble clear of the others: above them, or below if that would run under the HUD. */
  private makeRoom(text: Phaser.GameObjects.Text, others: readonly Phaser.GameObjects.Text[], top: number): void {
    for (const other of others) {
      const apart = Math.abs(text.x - other.x) >= (text.width + other.width) / 2 || Math.abs(text.y - other.y) >= text.height;
      if (apart) continue;
      const above = other.y - other.height - 3;
      text.y = above - text.height > top ? above : other.y + text.height + 3;
    }
  }

  // --- drawing ------------------------------------------------------------

  private drawPeople(): void {
    const { player, guards, kids, dropped, street } = this.world;
    const clock = this.time.now / 1000;
    const step = (who: { moving: boolean }, pace: number): number | null => (who.moving ? clock * pace : null);
    const chore = this.world.working?.job.pose ?? 'stand';
    pose(this.child, this.look, player.pos, player.facing, chore !== 'stand' ? clock * (chore === 'mend' ? 5 : 7) : step(player, player.running ? 13 : 8), chore);
    if (player.carrying && this.bundle.texture.key !== player.carrying) this.bundle.setTexture(player.carrying);
    this.bundle.setVisible(!!player.carrying && !player.hiddenIn).setPosition(player.pos.x * TILE, player.pos.y * TILE - 26).setDepth(player.pos.y * TILE + 1);
    this.child.setVisible(!player.hiddenIn);
    this.eyes.setVisible(!!player.hiddenIn);
    if (player.hiddenIn) {
      const { kind, shape } = player.hiddenIn;
      const at = px(player.hiddenIn);
      // Peeping out of the lid, the door or the dark under the bed.
      const lift = kind === 'cupboard' ? 58 : kind === 'bed' && shape.kind === 'box' ? 9 - (shape.h / 2) * TILE : kind === 'barrel' ? 45 : kind === 'den' ? 6 : kind === 'curtain' ? 62 : kind === 'sofa' ? 58 : kind === 'fourposter' && shape.kind === 'box' ? 9 - (shape.h / 2) * TILE : 24;
      this.eyes.setPosition(at.x + (kind === 'cupboard' ? 14 : kind === 'den' ? 2 : 0) + Math.sin(clock * 1.5) * 2, at.y - lift);
    }

    for (const guard of guards) {
      pose(this.people.get(guard)!, guard.def.look, guard.pos, guard.facing, step(guard, guard.mode === 'chase' ? 13 : 6), guard.mode === 'asleep' ? 'asleep' : 'stand');
      const { x, y } = px(guard.pos);
      this.lanterns.get(guard)?.setPosition(x, y - 30).setAlpha(0.5 + Math.sin(clock * 9 + x) * 0.03);
    }
    for (const kid of kids) {
      // Someone scrubbing or sitting keeps at it, whatever is going on.
      const busy = kid.def.pose && !kid.moving;
      pose(this.people.get(kid)!, kid.def.look, kid.pos, kid.facing, busy && kid.def.pose !== 'sit' ? clock * 5 : step(kid, kid.mode === 'telling' ? 12 : 6), busy ? kid.def.pose : 'stand');
    }

    for (const folk of street?.folk ?? []) pose(this.people.get(folk)!, folk.def.look, folk.pos, folk.facing, step(folk, 5));
    if (this.dog && street?.dog) pose(this.dog, 'dog', street.dog.pos, street.dog.facing, step(street.dog, 12));

    for (const { pic, shown } of this.extras) pic.setVisible(shown());
    // It is not much of a room, but she sees to all of it.
    const at = this.world.house?.def.pedlar?.shop.goods.find((g) => g.id === 'mouse')?.place;
    if (this.mouse && at) this.mouse.setPosition((at.x + Math.sin(clock * 0.5) * 0.35) * TILE, at.y * TILE - Math.abs(Math.sin(clock * 9)) * 2).setFlipX(Math.cos(clock * 0.5) < 0);

    const lying = new Set(dropped.map((f) => f.id));
    for (const [id, pic] of this.droppedPics) {
      if (lying.has(id)) continue;
      this.tweens.killTweensOf(pic);
      pic.destroy();
      this.droppedPics.delete(id);
    }
  }

  private drawCones(): void {
    const { cones, marks, world } = this;
    cones.clear();
    marks.clear();
    const cone = (who: Walker, shape: { range: number; halfAngle: number }, colour: number, alpha: number): void => {
      // Many faint fans, one inside the other, so the light fades with distance.
      const edge = world.viewEdge(who, shape);
      cones.fillStyle(colour, alpha / 4);
      for (let k = 1; k > 0.1; k -= 0.075) {
        const fan = edge.map((p) => {
          const pull = Math.min(1, (shape.range * k) / dist(p, who.pos));
          return px({ x: who.pos.x + (p.x - who.pos.x) * pull, y: who.pos.y + (p.y - who.pos.y) * pull });
        });
        cones.fillPoints([px(who.pos), ...fan].map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
      }
    };
    /** A clock that fills up as they make up their mind about you. */
    const doubt = (who: Walker, amount: number): void => {
      const { x, y } = px(who.pos);
      marks.fillStyle(0x15110f, 0.8).fillCircle(x + 26, y - 92, 10);
      marks.fillStyle(0xe8a13c, 1).slice(x + 26, y - 92, 7.5, -Math.PI / 2, -Math.PI / 2 + amount * Math.PI * 2).fillPath();
    };
    for (const guard of world.guards) {
      if (guard.mode !== 'asleep' && guard.mode !== 'munch') {
        const colour = guard.mode === 'chase' ? 0xe0483a : guard.suspicion > 0 || guard.wary > 0 || guard.mode !== 'patrol' ? 0xf0963a : 0xf5dfa0;
        // By day a cone has to be bolder to show, but a constable who doesn't want you is nothing to worry about.
        const calm = world.street !== null && guard.mode === 'patrol' && guard.wary === 0;
        cone(guard, guard.def.cone, colour, (guard.mode === 'chase' ? 0.17 : 0.12) * (calm ? 0.7 : world.street ? 1.7 : 1));
      }
      if (guard.suspicion > 0 && guard.mode !== 'chase') doubt(guard, guard.suspicion);
    }
    for (const kid of world.kids) {
      const { role, minds } = kid.def;
      if (minds) cone(kid, minds.cone, 0xf5dfa0, 0.12);
      if (role.friend || kid.mode !== 'idle') continue;
      if (kid.rest === 0) cone(kid, role.cone, 0x9fd08a, 0.13);
      if (kid.suspicion > 0) doubt(kid, kid.suspicion);
    }
    for (const folk of world.street?.folk ?? []) {
      // What someone close by can see, for anybody thinking of creeping up behind them.
      if (folk.pocket > 0 && dist(folk.pos, world.player.pos) < 2.6) cone(folk, TUNING.folkCone, 0xbfd4e6, 0.13);
    }
    this.drawProgress();
    this.showSafety();
    this.markInteraction();
  }

  /** A tag at the player's feet while nobody minds them, fading as that wears off. */
  private showSafety(): void {
    const { world } = this;
    const { x, y } = px(world.player.pos);
    if (world.house && !world.house.allowed && world.phase === 'playing') {
      this.tag('Not allowed in here', '#f3d9c9', '#8a2f26').setPosition(x, y + 20).setAlpha(1).setVisible(!world.player.hiddenIn);
      return;
    }
    this.tag('Hard at work', '#e4ecc9', '#3f5230').setPosition(x, y + 20).setAlpha(Math.min(1, world.safeness))
      .setVisible(world.safe && !world.outside && world.phase === 'playing' && !world.guards.some((g) => g.mode === 'chase'));
  }

  private tag(words: string, colour: string, back: string): Phaser.GameObjects.Text {
    if (this.busy.text !== words) this.busy.setText(words).setColor(colour).setBackgroundColor(back);
    return this.busy;
  }

  /** How far along the chore is, just over the player's head. */
  private drawProgress(): void {
    const { world, marks } = this;
    const action = world.phase === 'playing' ? world.interaction() : null;
    const pinching = world.street?.pinching ?? null;
    if (action?.kind !== 'work' && !pinching) return;
    const progress = pinching ? pinching.progress : action?.kind === 'work' ? action.spot.progress : 0;
    const { x, y } = px(world.player.pos);
    const top = y - (world.working ? 88 : 100);
    marks.fillStyle(0x15110f, 0.85).fillRoundedRect(x - 34, top, 68, 11, 4);
    marks.fillStyle(pinching ? 0xd9683a : 0xdcb765, 1).fillRoundedRect(x - 32, top + 2, Math.max(4, progress * 64), 7, 3);
  }

  private markInteraction(): void {
    const action = this.world.phase === 'playing' ? this.world.interaction() : null;
    if (!action || action.kind === 'leave' || this.world.working || this.world.street?.pinching) return;
    // A small bobbing pointer over whatever Space would use.
    const { x, y } = px(action.at);
    const tall = { hide: 62, bell: 96, key: 62, gate: 84, food: 66, dropped: 26, work: 60, game: 84, sleep: 60, fetch: 74, talk: 92, bribe: 104, spoon: 72, clue: 62, shop: 118, ask: 122, sell: 122, handOver: 122, pinch: 122, buy: 82, dog: 50, climb: 96 }[action.kind];
    const top = y - tall - (action.kind === 'hide' && action.prop.kind === 'cupboard' ? 52 : 0) - Math.sin(this.time.now / 180) * 3;
    this.marks.fillStyle(0x15110f, 0.7).fillTriangle(x - 10, top - 14, x + 10, top - 14, x, top + 2);
    this.marks.fillStyle(0xe8c878, 1).fillTriangle(x - 7, top - 12, x + 7, top - 12, x, top - 1);
  }

  private makeFootsteps(delta: number): void {
    const { player } = this.world;
    this.footstep -= delta;
    if (!player.moving || this.footstep > 0 || this.world.phase !== 'playing') return;
    this.footstep = player.running ? 0.22 : 0.42;
    if (!player.running) return;
    sound.step();
    this.ring(player.pos, this.world.footfall);
  }

  private makeSnores(delta: number): void {
    this.snore -= delta;
    if (this.snore > 0) return;
    if (this.sleepers) {
      // One after another, along the passage and back again.
      this.snore = 0.22;
      const bed = this.sleepers.shift()!;
      this.sleepers.push(bed);
      const { x, y } = px(bed);
      this.snoreAt(x + 8, y - 70);
      return;
    }
    this.snore = 0.9;
    for (const guard of this.world.guards) {
      if (guard.mode !== 'asleep' || dist(guard.pos, this.world.player.pos) > 14) continue;
      const { x, y } = px(guard.pos);
      this.snoreAt(x + 20, y - 80);
    }
  }

  private snoreAt(x: number, y: number): void {
    const z = label(this, x, y, 'Z', 26, { fontStyle: 'bold italic', stroke: DARK, strokeThickness: 4 }).setDepth(95_000);
    this.tweens.add({ targets: z, x: x + 30, y: y - 60, alpha: 0, scale: 1.4, duration: 1800, onComplete: () => z.destroy() });
  }
}

const px = (at: Vec): Vec => ({ x: at.x * TILE, y: at.y * TILE });

/** Point someone the right way and pick their walking frame. */
function pose(pic: Phaser.GameObjects.Image, look: string, at: Vec, angle: number, stride: number | null, doing: Pose = 'stand'): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const facing = Math.abs(cos) > Math.abs(sin) * 0.95 ? 'side' : sin > 0 ? 'down' : 'up';
  const frame = stride === null ? 0 : 1 + (Math.floor(stride) % 4);
  const { x, y } = px(at);
  // Chores are drawn facing right, and only scrubbing looks different the other way.
  const flip = doing === 'scrub' || doing === 'mend' ? cos < 0 : doing === 'stand' && facing === 'side' && cos < 0;
  pic.setTexture(personKey(look, facing, frame, doing)).setFlipX(flip).setPosition(x, y + 10).setDepth(y);
}
