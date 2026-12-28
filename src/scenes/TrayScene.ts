import Phaser from 'phaser';
import { LURKER, paintLurker, trifle } from '../art/finale.ts';
import { teaThings } from '../art/furniture.ts';
import { FRAMES, sleeveOf } from '../art/people.ts';
import { DETAIL } from '../art/shapes.ts';
import { ABOVE, BELOW, PACE, RISE, SUDS, WAITER, WAITER_SIZE, paintCat, paintRug, paintSoap, paintStretch, paintWaiter } from '../art/tray.ts';
import { setMood } from '../music.ts';
import type { JimLook } from '../sim/level.ts';
import { clockTime } from '../sim/story.ts';
import { TRAY, Tray, type TrayDef, type TrayEvent } from '../sim/tray.ts';
import { sound, toggleMute } from '../sound.ts';
import { draw } from './pictures.ts';
import { CREAM, DARK, GOLD, VIEW, type DayTime, dayClock, fitCamera, label, panel, pausedSign } from './ui.ts';

const STEP = 1 / 60;
const FEET = { x: 430, y: 600 } as const;
const KEYS = { left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D', space: 'SPACE', p: 'P', esc: 'ESC', m: 'M' } as const;
const WORDS: Record<TrayEvent['type'], readonly string[]> = {
  rug: ['Whoops! Rug!', 'Who rucked that up?'],
  cat: ['Not now, puss!', 'Shoo! Lovely cat. Shoo!'],
  soap: ['Whoa! Soap!', 'Wheeee! I mean, oh no!'],
  foot: ['Mind my foot, do.', 'Oh! Were you walking there?', 'So sorry. I am not.'],
  spilt: ['Oh, crumbs. And tea.', 'It was too full anyway.', 'The carpet was thirsty.', 'Mop, mop, mop.'],
  served: ['Your tea is served!'],
};
const TRIFLE_WORDS: Partial<typeof WORDS> = {
  spilt: ['Splop. Scoop, scoop. Nobody saw.', 'Back in the bowl. Pat, pat.', 'It has ten layers now. One is fluff.'],
  served: ['Make way for the trifle!'],
};

export interface TrayStart {
  def: TrayDef;
  /** What Jim has on. */
  look: JimLook;
  pace: number;
  /** Seconds until the tea is late, out of how many. Null if it already is. */
  bell: { left: number; limit: number } | null;
  /** The time until bedtime when it began, if there is one. */
  day: DayTime | null;
  done: (seconds: number) => void;
}

/** Carrying the tea up the back stairs, seen from the side. The rules live in src/sim/tray.ts. */
export class TrayScene extends Phaser.Scene {
  tray!: Tray;
  private start!: TrayStart;
  private keys!: Record<keyof typeof KEYS, Phaser.Input.Keyboard.Key>;
  private spare = 0;
  private way!: Phaser.GameObjects.Container;
  private waiter!: Phaser.GameObjects.Image;
  private pot!: Phaser.GameObjects.Image;
  private sleeve = 0;
  private arms!: Phaser.GameObjects.Graphics;
  private level!: Phaser.GameObjects.Graphics;
  private tea!: Phaser.GameObjects.Text;
  private words!: Phaser.GameObjects.Text;
  private cats: { pic: Phaser.GameObjects.Image; at: number }[] = [];
  private paused: Phaser.GameObjects.Container | null = null;
  /** He waits for the first key, so that nobody is caught out. */
  private ready = false;
  private leaving = false;
  private clock: ReturnType<typeof dayClock> | null = null;
  private readied!: Phaser.GameObjects.Text;

  constructor() {
    super('tray');
  }

  init(data: TrayStart): void {
    this.start = data;
  }

  create(): void {
    const { def, look, pace } = this.start;
    this.tray = new Tray(def, pace);
    this.spare = 0;
    this.paused = null;
    this.ready = false;
    this.leaving = false;
    this.cats = [];
    this.cameras.main.setBackgroundColor('#1d1615');
    fitCamera(this);
    this.way = this.add.container(0, 0);
    const painted: string[] = [];
    // A little more passage at each end than he walks, to fill the screen.
    const stretches = [{ kind: 'passage', length: 6 } as const, ...def.way, { kind: 'passage', length: 12 } as const];
    let along = -6;
    stretches.forEach((s, i) => {
      const rise = s.kind === 'stairs' ? s.length * PACE * RISE : 0;
      const key = `stretch-${s.kind}-${s.length}-${i % 2}`;
      if (!this.textures.exists(key)) {
        draw(this, key, s.length * PACE, ABOVE + rise + BELOW, 1, (c) => paintStretch(c, s, i));
        painted.push(key);
      }
      this.way.add(this.add.image(along * PACE, this.floorAt(along) - ABOVE - rise, key).setOrigin(0));
      along += s.length;
    });
    // They are big, so they are not kept.
    this.events.once('shutdown', () => painted.forEach((key) => this.textures.remove(key)));

    if (!this.textures.exists('tea-things')) {
      draw(this, 'tea-things', 160, 90, 2, (c) => {
        c.translate(80, 66);
        teaThings(c);
      });
      draw(this, 'cat', 130, 104, 2, paintCat);
      draw(this, 'rucked-rug', 156, 50, 2, paintRug);
      draw(this, 'suds', SUDS.width, SUDS.height, 2, (c) => paintSoap(c, TRAY.soapLength * PACE));
    }
    if (def.load === 'trifle' && !this.textures.exists('trifle-things')) {
      draw(this, 'trifle-things', 160, 90, 2, (c) => {
        c.translate(80, 74);
        trifle(c);
      });
      draw(this, 'lurker', LURKER.width, LURKER.height, 2, paintLurker);
    }
    if (!this.textures.exists(`waiter-${look}-0`)) {
      for (let f = 0; f < FRAMES; f++) draw(this, `waiter-${look}-${f}`, WAITER_SIZE.width, WAITER_SIZE.height, DETAIL, (c) => paintWaiter(c, look, f));
    }
    this.sleeve = Phaser.Display.Color.HexStringToColor(sleeveOf(look)).darken(25).color;
    for (const h of def.hazards) {
      if (h.kind === 'foot') {
        // Sneed himself. The toe of his shoe is at the hazard.
        this.way.add(this.add.image(h.at * PACE - 48, this.floorAt(h.at) + 5, 'lurker').setOrigin(0, 317 / LURKER.height).setScale(1 / 2));
        continue;
      }
      if (h.kind === 'soap') {
        this.way.add(this.add.image(h.at * PACE, this.floorAt(h.at) + 5, 'suds').setOrigin(0, SUDS.floor / SUDS.height).setScale(1 / 2));
        continue;
      }
      const pic = this.add.image(h.at * PACE, this.floorAt(h.at) + 5, h.kind === 'cat' ? 'cat' : 'rucked-rug').setOrigin(0.5, 0.92).setScale(1 / 2);
      if (h.kind === 'cat') this.cats.push({ pic, at: h.at });
      this.way.add(pic);
    }
    this.waiter = this.add.image(FEET.x, FEET.y, `waiter-${look}-0`).setOrigin(0.5, 138 / 150).setScale(1 / DETAIL);
    this.arms = this.add.graphics();
    this.pot = this.add.image(0, 0, def.load === 'trifle' ? 'trifle-things' : 'tea-things').setOrigin(0.5, (def.load === 'trifle' ? 74 : 66) / 90).setScale(1 / 2);

    panel(this, 16, 14, 560, 48);
    label(this, 34, 26, def.load === 'trifle' ? 'Carry up the Great Trifle. Mind your feet, and his!' : 'Carry up the tea, and keep the tray level', 21);
    this.clock = this.start.day ? dayClock(this, 588, 14) : null;
    panel(this, VIEW.width - 396, 14, 380, 48);
    this.tea = label(this, VIEW.width - 378, 26, '', 21);
    this.level = this.add.graphics();
    this.words = label(this, 0, 0, '', 22, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 10, y: 6 } }).setOrigin(0.5, 1).setAlpha(0);
    label(this, VIEW.width / 2, VIEW.height - 16, 'Lean: left and right / A and D    Stand still: hold Space    Pause: P', 18, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1);
    this.readied = label(this, VIEW.width / 2, 700, 'When the tray tips one way, lean the other. Press left or right to set off.', 25, { color: GOLD, stroke: DARK, strokeThickness: 6 }).setOrigin(0.5);

    this.keys = this.input.keyboard!.addKeys(KEYS) as typeof this.keys;
    const { keys } = this;
    for (const key of [keys.left, keys.right, keys.a, keys.d]) key.on('down', () => this.setOff());
    keys.m.on('down', () => toggleMute());
    for (const key of [keys.p, keys.esc]) key.on('down', () => {
      this.paused?.destroy();
      this.paused = this.paused ? null : pausedSign(this);
    });
    this.cameras.main.fadeIn(350);
    this.drawAll();
  }

  private setOff(): void {
    if (this.paused) return;
    this.ready = true;
    this.readied.setVisible(false);
  }

  /** Where the floor is this far along, before the way slides past. */
  private floorAt(at: number): number {
    return -this.tray.footing(at).height * PACE * RISE;
  }

  override update(_time: number, deltaMs: number): void {
    setMood(this.paused ? 'silent' : 'grand');
    if (this.paused) return;
    if (this.ready && !this.leaving) {
      const { keys } = this;
      this.spare += Math.min(deltaMs / 1000, 0.1);
      while (this.spare >= STEP) {
        this.spare -= STEP;
        const lean = Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown);
        for (const event of this.tray.step({ lean, steady: keys.space.isDown }, STEP)) this.react(event);
      }
    }
    this.drawAll();
  }

  private react({ type }: TrayEvent): void {
    const { load } = this.start.def;
    this.say(Phaser.Utils.Array.GetRandom([...((load && TRIFLE_WORDS[type]) ?? WORDS[type])]));
    if (type === 'spilt') {
      sound.clatter();
      this.splash();
    } else if (type === 'rug' || type === 'foot') sound.thump();
    else if (type === 'cat') sound.miaow();
    else if (type === 'soap') sound.whistle();
    else {
      sound.done();
      this.leaving = true;
      this.time.delayedCall(1300, () => {
        this.scene.stop();
        this.start.done(this.tray.time);
      });
    }
  }

  private splash(): void {
    for (let i = 0; i < 14; i++) {
      const drop = this.add.circle(this.pot.x + (i - 7) * 6, this.pot.y - 10, 4 + (i % 3) * 2, this.start.def.load === 'trifle' ? 0xf0cf7a : 0x9a6534);
      this.tweens.add({ targets: drop, x: drop.x + (i - 7) * 9, y: FEET.y + 8, duration: 380 + (i % 4) * 60, ease: 'Quad.in', onComplete: () => drop.destroy() });
    }
  }

  private say(text: string): void {
    this.tweens.killTweensOf(this.words);
    this.words.setText(text).setPosition(FEET.x, FEET.y - 250).setAlpha(1);
    this.tweens.add({ targets: this.words, alpha: 0, delay: 1200, duration: 300 });
  }

  private drawAll(): void {
    const { day } = this.start;
    if (day) this.clock?.({ ...day, left: day.left - this.tray.time });
    const { tray, pot, arms, keys, level } = this;
    const clock = this.time.now / 1000;
    this.way.setPosition(FEET.x - tray.at * PACE, FEET.y - this.floorAt(tray.at));
    const still = !this.ready || this.leaving || tray.mopping > 0 || keys.space.isDown;
    this.waiter.setTexture(`waiter-${this.start.look}-${still ? 0 : tray.skidding ? 1 : 1 + (Math.floor(clock * 7) % 4)}`);
    const leaning = still ? 0 : Number(keys.right.isDown || keys.d.isDown) - Number(keys.left.isDown || keys.a.isDown);
    this.waiter.setAngle(leaning * 5);
    // The cat keeps him company for as long as it is a nuisance.
    for (const { pic, at } of this.cats) {
      const with_ = Phaser.Math.Clamp(tray.at, at, at + TRAY.catLength);
      pic.setPosition((with_ + Math.sin(clock * 5) * (tray.at > at && tray.at < at + TRAY.catLength ? 0.18 : 0)) * PACE, this.floorAt(with_) + 5);
    }

    const [x, y] = [FEET.x + 66 + leaning * 5, FEET.y - 100 + (still ? 0 : Math.sin(clock * 14) * 1.5)];
    pot.setPosition(x, y).setAngle(tray.tilt * 32);
    const shoulder = { x: FEET.x + 4 + leaning * 7, y: FEET.y - 49 * WAITER };
    arms.clear().lineStyle(13, this.sleeve, 1).beginPath().moveTo(shoulder.x, shoulder.y).lineTo(shoulder.x + 12, y + 16).lineTo(x - 22, y + 9 - tray.tilt * 12).strokePath();
    arms.fillStyle(0xdcb193, 1).fillCircle(x - 18, y + 8 - tray.tilt * 11, 8);

    // A spirit level, for anyone who would rather watch that.
    const [cx, cy] = [VIEW.width / 2, 104];
    const danger = Math.abs(tray.tilt) > 0.6;
    level.clear().fillStyle(0x15110f, 0.8).fillRoundedRect(cx - 170, cy - 17, 340, 34, 17);
    level.fillStyle(0x7f9a4c, 0.55).fillRoundedRect(cx - 45, cy - 11, 90, 22, 11);
    level.fillStyle(danger ? 0xd9542a : 0xf0e6c4, 1).fillCircle(cx + tray.tilt * 150, cy, 11);

    const { bell, def } = this.start;
    if (def.load === 'trifle') {
      this.tea.setText(tray.mopping > 0 ? 'Trifle: on the carpet' : danger ? 'Trifle: leaning!' : 'Trifle: standing tall').setColor(danger || tray.mopping > 0 ? '#f0a08a' : CREAM);
      return;
    }
    const left = bell ? bell.left - tray.time : 0;
    const heat = bell ? left / bell.limit : 0;
    this.tea.setText(left <= 0 ? 'Tea: stone cold. Keep going!' : `Tea: ${heat > 0.55 ? 'piping hot' : heat > 0.25 ? 'nice and warm' : 'going cold!'}   ${clockTime(left)}`)
      .setColor(heat > 0.25 ? CREAM : '#f0a08a');
  }
}
