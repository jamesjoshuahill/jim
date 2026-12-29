import Phaser from 'phaser';
import { paintAttic, paintBook } from '../art/bedtime.ts';
import { ITEMS } from '../art/items.ts';
import { DETAIL } from '../art/shapes.ts';
import { setMood } from '../music.ts';
import { BLANKET, CANDLE, type Verdict } from '../sim/house.ts';
import { WHISPERS, markLine, verdictWords } from '../sim/story.ts';
import { sound } from '../sound.ts';
import { draw } from './pictures.ts';
import { GOLD, DARK, VIEW, fitCamera, label } from './ui.ts';

const BOOK = { x: 660, y: 84, width: 580, height: 640 } as const;
/** Where each thing goes in the picture, and how big. The blanket is part of the picture, as it lies over Jim. */
const IN_THE_ATTIC: Readonly<Record<string, { x: number; y: number; size: number }>> = {
  picture: { x: 556, y: 330, size: 3 },
  candle: { x: 562, y: 561, size: 1.7 },
  mouse: { x: 296, y: 556, size: 1.7 },
};
const INK = '#3a2a22';
const RED = '#96302a';

export interface BedtimeStart {
  verdict: Verdict;
  /** On to the next day, or down to the study if he has been sent for. */
  morning: () => void;
  title: () => void;
}

/** The end of a day in service: the attic, and the butler's verdict in his book. */
export class BedtimeScene extends Phaser.Scene {
  private start!: BedtimeStart;
  private ready = false;

  constructor() {
    super('bedtime');
  }

  init(data: BedtimeStart): void {
    this.start = data;
  }

  create(): void {
    const { width, height } = VIEW;
    const { verdict } = this.start;
    const { next, marks, jobs, good, pay, from, to, move, musing } = verdict;
    // He may buy the blanket between one bedtime and the next.
    const blanket = next.belongings.includes(BLANKET);
    const attic = blanket ? 'attic-blanket' : 'attic';
    if (!this.textures.exists(attic)) draw(this, attic, width, height, DETAIL, (c) => paintAttic(c, width, height, blanket));
    if (!this.textures.exists('book')) draw(this, 'book', BOOK.width, BOOK.height, DETAIL, (c) => paintBook(c, BOOK.width, BOOK.height));
    fitCamera(this);
    this.ready = false;
    this.add.image(0, 0, attic).setOrigin(0).setScale(1 / DETAIL);
    this.showBelongings(next.belongings);
    label(this, 330, 46, 'Bedtime', 50, { color: GOLD, fontStyle: 'bold italic', stroke: DARK, strokeThickness: 8 }).setOrigin(0.5);
    label(this, 570, 742, musing ?? WHISPERS[(next.day - 2) % WHISPERS.length]!, 18, { fontStyle: 'italic', wordWrap: { width: 480 }, align: 'center', stroke: DARK, strokeThickness: 5 }).setOrigin(1, 1);

    // The book is written in a line at a time.
    const { x, y } = BOOK;
    this.add.image(x, y, 'book').setOrigin(0).setScale(1 / DETAIL);
    const lines: Phaser.GameObjects.Text[] = [];
    let down = y + 40;
    const write = (text: string, size: number, gap: number, style: Phaser.Types.GameObjects.Text.TextStyle = {}): void => {
      const line = label(this, x + 90, down, text, size, { color: INK, wordWrap: { width: BOOK.width - 150 }, lineSpacing: 3, ...style }).setAlpha(0);
      lines.push(line);
      down += line.height + gap;
    };
    write(`Jim, ${from}. Day ${next.day - 1}.`, 26, 12, { fontStyle: 'italic bold' });
    for (const job of jobs) write(`${job.done ? '✓' : '✗'}  ${job.title}`, 20, 4, { color: job.done ? INK : RED });
    down += 8;
    write(marks.length === 0 ? 'No black marks.' : `Black marks: ${'●'.repeat(marks.length)}`, 20, 4);
    for (const mark of marks) write(markLine(mark), 17, 2, { color: RED });
    down += 14;
    write(good ? 'A good day.' : 'A bad day.', 30, 4, { fontStyle: 'bold', color: good ? '#3f5a34' : RED });
    write(`“${verdictWords(verdict)}”`, 20, 2, { fontStyle: 'italic' });
    write('Mr Starch, Butler', 17, 14);
    write(`Wages: ${pay === 0 ? 'none today' : `${pay} coins`}.   In your sock: ${next.coins} coin${next.coins === 1 ? '' : 's'}.`, 20, 8);
    if (!good) write(`Still ${from}. Try the day again.`, 24, 0, { fontStyle: 'bold' });
    if (move === 'up') write(`▲  Promoted to ${to}!`, 24, 0, { fontStyle: 'bold', color: '#3f5a34' });

    lines.forEach((line, i) => this.tweens.add({ targets: line, alpha: 1, duration: 200, delay: 350 + i * 210, onStart: () => sound.scratch() }));
    const after = 350 + lines.length * 210;
    this.time.delayedCall(after, () => (good ? sound.win() : sound.caught()));
    const foot = label(this, VIEW.width / 2, height - 16, next.party === 'invited'
      ? 'A knock at the door! The master wants you, by the study fire.     Space: go down     T: title'
      : `Space: ${good ? 'get up for another day' : 'get up and try the day again'}     T: title`, 22, { color: GOLD, stroke: DARK, strokeThickness: 6 }).setOrigin(0.5, 1).setAlpha(0);
    // Nobody should skip the verdict by leaning on the key that sent him to bed.
    this.time.delayedCall(700, () => {
      this.ready = true;
      foot.setAlpha(1);
    });
    this.cameras.main.fadeIn(500);
    const leave = (go: () => void) => (event: KeyboardEvent): void => {
      if (!this.ready || event.repeat) return;
      this.ready = false;
      this.scene.stop();
      go();
    };
    const keyboard = this.input.keyboard!;
    for (const key of ['SPACE', 'ENTER']) keyboard.on(`keydown-${key}`, leave(this.start.morning));
    keyboard.on('keydown-T', leave(this.start.title));
  }

  /** Everything else he has bought for the attic, down to the mouse. */
  private showBelongings(belongings: readonly string[]): void {
    for (const [id, { x, y, size }] of Object.entries(IN_THE_ATTIC)) {
      if (!belongings.includes(id)) continue;
      const key = `${id}-big`;
      if (!this.textures.exists(key)) draw(this, key, 40 * size, 40 * size, DETAIL, (c) => {
        c.scale(size, size);
        ITEMS[id]!(c);
      });
      const pic = this.add.image(x, y, key).setScale(1 / DETAIL);
      if (id === 'mouse') this.tweens.add({ targets: pic, y: y - 4, duration: 420, yoyo: true, repeat: -1, repeatDelay: 900 });
      if (id !== CANDLE) continue;
      const glow = this.add.image(x, y - 18, 'glow').setScale(2.6).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: 0.45, scale: 2.45, duration: 310, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
  }

  override update(): void {
    setMood('silent');
  }
}
