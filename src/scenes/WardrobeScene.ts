import Phaser from 'phaser';
import { drawPerson } from '../art/people.ts';
import { DETAIL } from '../art/shapes.ts';
import { COVERS, FIGURE, paintDressingRoom, paintGarment } from '../art/wardrobe.ts';
import { setMood } from '../music.ts';
import { GARMENTS, RACKS, type Rack, Wardrobe, type WardrobeEvent, type Wish } from '../sim/wardrobe.ts';
import { sound, toggleMute } from '../sound.ts';
import { draw } from './pictures.ts';
import { CREAM, DARK, GOLD, VIEW, type DayTime, dayClock, fitCamera, label, panel, pausedSign } from './ui.ts';

const HIM = { x: 330, y: 740 } as const;
const SHELF = { x: 560, w: 660, y: { hat: 262, coat: 468, boots: 674 } } as const;
const GAP = SHELF.w / GARMENTS.hat.length;
/** How big things look on the shelf, against how big they look on him. */
const SHRINK: Readonly<Record<Rack, number>> = { hat: 2.5, coat: 1.6, boots: 2.8 };
const WORN = ['Ah. Quite so.', 'Yes. I feel taller.', 'That is the very one.'];

export interface WardrobeStart {
  wish: Wish;
  /** The time until bedtime when it began, if there is one. */
  day: DayTime | null;
  done: (seconds: number) => void;
}

/** Dressing the gentleman, who hints. The rules live in src/sim/wardrobe.ts. */
export class WardrobeScene extends Phaser.Scene {
  wardrobe!: Wardrobe;
  private start!: WardrobeStart;
  private pics!: Record<Rack, Phaser.GameObjects.Image[]>;
  private frames!: Phaser.GameObjects.Graphics;
  private names!: Record<Rack, Phaser.GameObjects.Text>;
  private reply!: Phaser.GameObjects.Text;
  private paused: Phaser.GameObjects.Container | null = null;
  private leaving = false;
  private clock: ReturnType<typeof dayClock> | null = null;

  constructor() {
    super('wardrobe');
  }

  init(data: WardrobeStart): void {
    this.start = data;
  }

  create(): void {
    this.wardrobe = new Wardrobe(this.start.wish);
    this.paused = null;
    this.leaving = false;
    this.paint();
    fitCamera(this);
    this.add.image(0, 0, 'dressing-room').setOrigin(0).setScale(1 / DETAIL);
    this.add.image(HIM.x, HIM.y, 'undressed-big').setOrigin(0.5, 138 / 150).setScale(1 / DETAIL);
    this.frames = this.add.graphics();
    const each = <T>(make: (rack: Rack) => T): Record<Rack, T> => ({ hat: make('hat'), coat: make('coat'), boots: make('boots') });
    this.pics = each((rack) => GARMENTS[rack].map((g, i) => {
      const { h } = COVERS[rack];
      return this.add.image(SHELF.x + (i + 0.5) * GAP, SHELF.y[rack] - 6 - (h * SHRINK[rack]) / 2, g.id).setScale(SHRINK[rack] / FIGURE.scale / DETAIL);
    }));
    this.names = each((rack) => label(this, SHELF.x + SHELF.w / 2, SHELF.y[rack] + 20, '', 19, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 0));

    panel(this, 16, 14, 330, 48);
    label(this, 34, 26, 'Dress the gentleman', 21);
    this.clock = this.start.day ? dayClock(this, 16, 68) : null;
    label(this, 375, 16, `“${this.start.wish.hint}”`, 22, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 14, y: 9 }, fontStyle: 'italic', wordWrap: { width: 840 } });
    this.reply = label(this, HIM.x, 172, '', 21, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 11, y: 7 }, wordWrap: { width: 380 }, align: 'center' }).setOrigin(0.5, 1).setAlpha(0).setDepth(5);
    label(this, VIEW.width / 2, VIEW.height - 16, 'Choose: arrows / WASD    Offer it to him: Space    Pause: P', 18, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1);
    this.listen();
    this.drawAll();
    this.cameras.main.fadeIn(350);
  }

  private paint(): void {
    if (this.textures.exists('dressing-room')) return;
    const { scale, width, height } = FIGURE;
    draw(this, 'dressing-room', VIEW.width, VIEW.height, DETAIL, (c) => paintDressingRoom(c, VIEW.width, VIEW.height, RACKS.map((r) => ({ x: SHELF.x, y: SHELF.y[r], w: SHELF.w }))));
    draw(this, 'undressed-big', width * scale, height * scale, DETAIL, (c) => {
      c.scale(scale, scale);
      drawPerson(c, 'undressed', 'down', 0);
    });
    for (const rack of RACKS) for (const g of GARMENTS[rack]) {
      const { x, y, w, h } = COVERS[rack];
      draw(this, g.id, w * scale, h * scale, DETAIL, (c) => {
        c.scale(scale, scale);
        c.translate(-x, -y);
        paintGarment(c, rack, g);
      });
    }
  }

  private listen(): void {
    const keyboard = this.input.keyboard!;
    const press = (names: readonly string[], input: Parameters<Wardrobe['step']>[0]): void => {
      for (const name of names) keyboard.on(`keydown-${name}`, (event: KeyboardEvent) => {
        // The key that started this may still be held down.
        if (event.repeat || this.paused || this.leaving) return;
        for (const e of this.wardrobe.step(input, 0)) this.react(e);
        this.drawAll();
      });
    };
    const still = { along: 0, rack: 0, offer: false } as const;
    press(['LEFT', 'A'], { ...still, along: -1 });
    press(['RIGHT', 'D'], { ...still, along: 1 });
    press(['UP', 'W'], { ...still, rack: -1 });
    press(['DOWN', 'S'], { ...still, rack: 1 });
    press(['SPACE', 'ENTER'], { ...still, offer: true });
    keyboard.on('keydown-M', () => toggleMute());
    for (const key of ['P', 'ESC']) keyboard.on(`keydown-${key}`, () => {
      this.paused?.destroy();
      this.paused = this.paused ? null : pausedSign(this);
    });
  }

  override update(_time: number, deltaMs: number): void {
    setMood(this.paused ? 'silent' : 'grand');
    if (!this.paused && !this.leaving) this.wardrobe.step({ along: 0, rack: 0, offer: false }, Math.min(deltaMs / 1000, 0.1));
    const { day } = this.start;
    if (day) this.clock?.({ ...day, left: day.left - this.wardrobe.time });
  }

  private react(event: WardrobeEvent): void {
    if (event.type === 'moved') {
      sound.rustle();
    } else if (event.type === 'refused') {
      sound.huh();
      this.say(event.why, 3200);
      const pic = this.pics[this.wardrobe.rack][this.wardrobe.hand[this.wardrobe.rack]]!;
      this.tweens.add({ targets: pic, angle: { from: -9, to: 9 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => pic.setAngle(0) });
    } else if (event.type === 'worn') {
      sound.pickUp();
      const { rack, garment } = event;
      const { x, y, w, h } = COVERS[rack];
      const pic = this.pics[rack][GARMENTS[rack].indexOf(garment)]!;
      // On to him, over whatever is already there. A hat goes on last, whenever it goes on.
      pic.setDepth({ boots: 1, coat: 2, hat: 3 }[rack]);
      this.tweens.add({ targets: pic, x: HIM.x + (x + w / 2) * FIGURE.scale, y: HIM.y + (y + h / 2) * FIGURE.scale, scale: 1 / DETAIL, duration: 320, ease: 'Quad.out' });
      this.say(Phaser.Utils.Array.GetRandom(WORN), 1600);
    } else {
      sound.done();
      this.leaving = true;
      this.say('Do you know, I look like somebody.', 2400);
      this.time.delayedCall(2300, () => {
        this.scene.stop();
        this.start.done(this.wardrobe.time);
      });
    }
  }

  private say(text: string, ms: number): void {
    this.tweens.killTweensOf(this.reply);
    this.reply.setText(text).setAlpha(1);
    this.tweens.add({ targets: this.reply, alpha: 0, delay: ms, duration: 300 });
  }

  private drawAll(): void {
    const { wardrobe, frames } = this;
    frames.clear();
    for (const rack of RACKS) {
      const mine = rack === wardrobe.rack && !wardrobe.done;
      const worn = wardrobe.worn[rack];
      const chosen = wardrobe.hand[rack];
      GARMENTS[rack].forEach((g, i) => {
        if (g !== worn) this.pics[rack][i]!.setAlpha(wardrobe.refused.has(g.id) || worn ? 0.35 : 1);
      });
      this.names[rack].setText(worn ? `✓  ${worn.name}` : GARMENTS[rack][chosen]!.name).setColor(mine ? GOLD : CREAM).setAlpha(mine || worn ? 1 : 0.55);
      if (worn) continue;
      frames.lineStyle(mine ? 4 : 2, 0xdcb765, mine ? 1 : 0.3).strokeRoundedRect(SHELF.x + chosen * GAP + 3, SHELF.y[rack] - 142, GAP - 6, 140, 6);
      if (mine) frames.fillStyle(0xdcb765, 0.14).fillRoundedRect(SHELF.x + chosen * GAP + 3, SHELF.y[rack] - 142, GAP - 6, 140, 6);
    }
  }
}
