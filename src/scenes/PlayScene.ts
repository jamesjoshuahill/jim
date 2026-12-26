import Phaser from 'phaser';
import { PERSON } from '../art/people.ts';
import { TILE } from '../art/shapes.ts';
import { type Vec, centre, dist } from '../sim/grid.ts';
import type { TileSpot } from '../sim/level.ts';
import { workhouse } from '../sim/levels/workhouse.ts';
import { type GameEvent, type Guard, type Input, TUNING, World } from '../sim/world.ts';
import { sound, toggleMute } from '../sound.ts';
import { mapKey, personKey } from './BootScene.ts';
import { DARK, label } from './ui.ts';

const STEP = 1 / 60;
const NOTHING_PRESSED = { interact: false, throwFood: false, raspberry: false };
const FEET = PERSON.feetY / PERSON.height;

const SAYINGS: Partial<Record<GameEvent['type'], readonly string[]>> = {
  noticed: ['Hm?', 'Eh?', 'What the...?'],
  spotted: ['OI! YOU!', 'STOP RIGHT THERE!', 'COME BACK HERE!'],
  lostYou: ["Where'd they go?", 'Vanished! Bah!', 'I need a sit down...'],
  heard: ['What was that?', "Who's there?", 'Did I hear...?'],
  wokeUp: ['Wuh?! Pudding?!', 'Snrk! Who? What?'],
  munching: ['Ooh! Free supper!', "Don't mind if I do!", 'Mmm! Finders keepers!'],
};

const KEYS = {
  up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D',
  run: 'SHIFT', e: 'E', space: 'SPACE', q: 'Q', f: 'F', p: 'P', esc: 'ESC', m: 'M',
} as const;

type Keys = Record<keyof typeof KEYS, Phaser.Input.Keyboard.Key>;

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
  private child!: Phaser.GameObjects.Image;
  private eyes!: Phaser.GameObjects.Image;
  private people!: Map<Guard, Phaser.GameObjects.Image>;
  private cones!: Phaser.GameObjects.Graphics;
  private marks!: Phaser.GameObjects.Graphics;
  private gate!: Phaser.GameObjects.Image;
  private keyPic!: Phaser.GameObjects.Image;
  private foodPics!: Map<string, Phaser.GameObjects.Image>;
  private droppedPics!: Map<number, Phaser.GameObjects.Image>;
  private bubbles: Bubble[] = [];
  private footstep = 0;
  private snore = 0;

  constructor() {
    super('play');
  }

  create(): void {
    this.world = new World(workhouse);
    this.spare = 0;
    Object.assign(this.pressed, NOTHING_PRESSED);
    this.bubbles = [];
    const { grid, level } = this.world;

    this.add.image(0, 0, mapKey(level.id)).setOrigin(0).setDepth(-10);
    this.cones = this.add.graphics().setDepth(-5);
    this.marks = this.add.graphics().setDepth(90_000);

    const spotOf = (kind: string): TileSpot => [...grid.each()].find((t) => t.tile.kind === kind)!;
    const gate = spotOf('gate');
    this.gate = this.add.image(gate.tx * TILE, gate.ty * TILE, 'gate-shut').setOrigin(0).setDepth(-4);
    const hook = px(centre(spotOf('keyhook').tx, spotOf('keyhook').ty));
    this.keyPic = this.add.image(hook.x, hook.y - 8, 'key').setDepth(-3);
    this.tweens.add({ targets: this.keyPic, angle: 10, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.foodPics = new Map(level.food.map((f) => {
      const at = px(centre(f.tx, f.ty));
      return [`${f.tx},${f.ty}`, this.add.image(at.x, at.y - 10, f.name).setDepth(-3)];
    }));
    this.droppedPics = new Map();

    this.child = this.add.image(0, 0, personKey('child', 'down', 0)).setOrigin(0.5, FEET);
    this.eyes = this.add.image(0, 0, 'eyes').setScale(0.7).setVisible(false).setDepth(80_000);
    this.people = new Map(this.world.guards.map((g) => [g, this.add.image(0, 0, personKey(g.def.look, 'down', 0)).setOrigin(0.5, FEET)]));

    this.listenToKeys();
    this.cameras.main.setBounds(0, -76, grid.width * TILE, grid.height * TILE + 116);
    this.drawPeople();
    this.cameras.main.startFollow(this.child, false, 0.12, 0.12, 0, 30);
    this.cameras.main.fadeIn(400);
    this.scene.launch('hud', { play: this });
    this.say('Right. Time to go.', () => this.world.player.pos, 2.4);
  }

  override update(_time: number, deltaMs: number): void {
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
        ...this.pressed,
      };
      Object.assign(this.pressed, NOTHING_PRESSED);
      for (const event of this.world.step(input, STEP)) this.react(event);
    }

    this.drawPeople();
    this.drawCones();
    this.updateBubbles(delta);
    this.makeFootsteps(delta);
    this.makeSnores(delta);
  }

  private listenToKeys(): void {
    this.keys = this.input.keyboard!.addKeys(KEYS) as Keys;
    const { keys, pressed } = this;
    // Key-down events, because polling misses a tap shorter than one frame.
    for (const key of [keys.e, keys.space]) key.on('down', () => (pressed.interact = true));
    keys.q.on('down', () => (pressed.throwFood = true));
    keys.f.on('down', () => (pressed.raspberry = true));
    keys.m.on('down', () => this.game.events.emit('muted', toggleMute()));
    for (const key of [keys.p, keys.esc]) {
      key.on('down', () => {
        // The end screen has its own keys.
        if (this.world.phase === 'won') return;
        this.game.events.emit('paused');
        this.scene.pause();
      });
    }
  }

  // --- reacting to what happened ------------------------------------------

  private react(event: GameEvent): void {
    this.game.events.emit('sim', event);
    const child = (): Vec => this.world.player.pos;
    if ('guard' in event && event.type !== 'caught') {
      const lines = SAYINGS[event.type];
      if (lines) this.say(Phaser.Utils.Array.GetRandom([...lines]), () => event.guard.pos, 1.7);
    }
    switch (event.type) {
      case 'noticed':
      case 'heard':
        sound.huh();
        break;
      case 'spotted':
        sound.oi();
        this.cameras.main.shake(120, 0.004);
        break;
      case 'hid':
      case 'unhid':
        sound.rustle();
        break;
      case 'gotKey':
        sound.key();
        this.keyPic.setVisible(false);
        this.say('Finders keepers!', child, 1.8);
        break;
      case 'gotFood':
        sound.pickUp();
        if (event.spot) this.foodPics.get(`${event.spot.tx},${event.spot.ty}`)?.setVisible(false);
        this.say(`Yoink! One ${event.name}.`, child, 1.8);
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
        this.gate.setTexture('gate-open');
        this.say('Ta-ta, Grimstone!', child, 1.8);
        break;
      case 'threw': {
        sound.throw();
        const from = px(event.from);
        const to = px(event.food.pos);
        const pic = this.add.image(from.x, from.y - 40, event.food.name).setDepth(to.y);
        this.droppedPics.set(event.food.id, pic);
        this.tweens.add({ targets: pic, x: to.x, duration: 300 });
        this.tweens.add({ targets: pic, y: to.y, angle: 360, duration: 300, ease: 'Back.in' });
        this.ring(event.food.pos, TUNING.throwNoise);
        break;
      }
      case 'raspberry':
        sound.raspberry();
        this.say('THBBBPT!', child, 1);
        this.ring(child(), TUNING.raspberryNoise);
        break;
      case 'bell':
        sound.bell();
        this.say('DING! DING! DING!', () => centre(event.spot.tx, event.spot.ty), 2.2);
        this.ring(centre(event.spot.tx, event.spot.ty), 14);
        break;
      case 'caught':
        sound.caught();
        break;
      case 'respawned':
        this.cameras.main.fadeIn(350);
        break;
      case 'won':
        sound.win();
        break;
    }
  }

  /** A ripple showing how far a noise carries. */
  private ring(at: Vec, radius: number): void {
    const { x, y } = px(at);
    const circle = this.add.circle(x, y, radius * TILE).setStrokeStyle(4, 0xffffff, 0.6).setDepth(-2).setScale(0.05);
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
    const text = label(this, 0, 0, words, 19, { color: DARK, backgroundColor: '#fff8e4', padding: { x: 10, y: 6 }, fontStyle: 'bold' })
      .setOrigin(0.5, 1).setDepth(100_000);
    this.bubbles.push({ text, at, left: seconds });
  }

  private updateBubbles(delta: number): void {
    const view = this.cameras.main.worldView;
    this.bubbles = this.bubbles.filter((b) => {
      b.left -= delta;
      if (b.left <= 0) {
        b.text.destroy();
        return false;
      }
      const { x, y } = px(b.at());
      const half = b.text.width / 2 + 8;
      const onScreen = view.contains(x, y);
      b.text.setPosition(onScreen ? Phaser.Math.Clamp(x, view.left + half, view.right - half) : x, y - 98);
      return true;
    });
  }

  // --- drawing ------------------------------------------------------------

  private drawPeople(): void {
    const { player, guards, dropped } = this.world;
    const clock = this.time.now / 1000;
    pose(this.child, 'child', player.pos, player.facing, player.moving ? clock * (player.running ? 11 : 7) : null);
    this.child.setVisible(!player.hiddenIn);
    this.eyes.setVisible(!!player.hiddenIn);
    if (player.hiddenIn) {
      const at = px(centre(player.hiddenIn.tx, player.hiddenIn.ty));
      this.eyes.setPosition(at.x + Math.sin(clock * 1.5) * 4, at.y - 4);
    }

    for (const guard of guards) {
      const pace = guard.mode === 'chase' ? 11 : 5.5;
      pose(this.people.get(guard)!, guard.def.look, guard.pos, guard.facing, guard.moving ? clock * pace : null, guard.mode === 'asleep');
    }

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
    for (const guard of world.guards) {
      const { x, y } = px(guard.pos);
      if (guard.mode !== 'asleep' && guard.mode !== 'munch') {
        const colour = guard.mode === 'chase' ? 0xff4a3a : guard.suspicion > 0 || guard.mode !== 'patrol' ? 0xffa336 : 0xfff0a0;
        const edge = world.viewEdge(guard).map(px);
        cones.fillStyle(colour, guard.mode === 'chase' ? 0.3 : 0.22);
        cones.fillPoints([{ x, y }, ...edge].map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
      }
      // A clock that fills up as they make up their mind about you.
      if (guard.suspicion > 0 && guard.mode !== 'chase') {
        marks.fillStyle(0x2a2230, 0.8).fillCircle(x + 34, y - 82, 13);
        marks.fillStyle(0xffa336, 1).slice(x + 34, y - 82, 10, -Math.PI / 2, -Math.PI / 2 + guard.suspicion * Math.PI * 2).fillPath();
      }
    }
    this.markInteraction();
  }

  private markInteraction(): void {
    const action = this.world.phase === 'playing' ? this.world.interaction() : null;
    if (!action || !('spot' in action)) return;
    const { x, y } = px(centre(action.spot.tx, action.spot.ty));
    const grow = Math.sin(this.time.now / 160) * 2;
    this.marks.lineStyle(3, 0xffe08a, 0.9).strokeRoundedRect(x - 31 - grow, y - 31 - grow, 62 + grow * 2, 62 + grow * 2, 10);
  }

  private makeFootsteps(delta: number): void {
    const { player } = this.world;
    this.footstep -= delta;
    if (!player.moving || this.footstep > 0 || this.world.phase !== 'playing') return;
    this.footstep = player.running ? 0.22 : 0.42;
    if (!player.running) return;
    sound.step();
    this.ring(player.pos, TUNING.runNoise);
  }

  private makeSnores(delta: number): void {
    this.snore -= delta;
    if (this.snore > 0) return;
    this.snore = 0.9;
    for (const guard of this.world.guards) {
      if (guard.mode !== 'asleep' || dist(guard.pos, this.world.player.pos) > 14) continue;
      const { x, y } = px(guard.pos);
      const z = label(this, x + 20, y - 80, 'Z', 26, { fontStyle: 'bold italic', stroke: DARK, strokeThickness: 4 }).setDepth(95_000);
      this.tweens.add({ targets: z, x: x + 50, y: y - 140, alpha: 0, scale: 1.4, duration: 1800, onComplete: () => z.destroy() });
    }
  }
}

const px = (at: Vec): Vec => ({ x: at.x * TILE, y: at.y * TILE });

/** Point someone the right way and pick their walking frame. */
function pose(pic: Phaser.GameObjects.Image, look: string, at: Vec, angle: number, stride: number | null, asleep = false): void {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const facing = asleep ? 'asleep' : Math.abs(cos) > Math.abs(sin) * 0.95 ? 'side' : sin > 0 ? 'down' : 'up';
  const frame = stride === null ? 0 : 1 + (Math.floor(stride) % 2);
  const { x, y } = px(at);
  pic.setTexture(personKey(look, facing, frame)).setFlipX(facing === 'side' && cos < 0).setPosition(x, y + 14).setDepth(y);
}
