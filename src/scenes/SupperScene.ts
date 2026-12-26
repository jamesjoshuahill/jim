import Phaser from 'phaser';
import { FACES, SEATS, paintLetter, paintSupper } from '../art/supper.ts';
import { DETAIL } from '../art/shapes.ts';
import { setMood } from '../music.ts';
import { offer } from '../sim/story.ts';
import { sound } from '../sound.ts';
import { draw } from './pictures.ts';
import { DARK, GOLD, VIEW, fitCamera, label } from './ui.ts';

const TALK: readonly (readonly [keyof typeof SEATS, string])[] = [
  ['sprat', 'You did every job in London!'],
  ['jem', 'I saved you the biggest potato. Well, the second biggest.'],
  ['mags', 'Budge up, he is one of us now. Mind, he is getting soot in the gravy.'],
  ['child', 'Mmf mmf mmf. Mmf!'],
  ['mags', 'Oh! A footman left this for you. It has a wax seal and everything.'],
];

const LETTER = { width: 720, height: 700 } as const;

export interface SupperStart {
  /** How many times Oliver pinched something on the streets. */
  timesPinched: number;
  done: () => void;
}

/** The end of the streets: a feast in the den, then a letter. */
export class SupperScene extends Phaser.Scene {
  private start!: SupperStart;
  private said = 0;
  private bubble: Phaser.GameObjects.Text | null = null;
  private footer!: Phaser.GameObjects.Text;

  constructor() {
    super('supper');
  }

  init(data: SupperStart): void {
    this.start = data;
  }

  create(): void {
    const { width, height } = VIEW;
    if (!this.textures.exists('supper')) {
      draw(this, 'supper', width, height, DETAIL, (c) => paintSupper(c, width, height));
      draw(this, 'letter', LETTER.width, LETTER.height, DETAIL, (c) => paintLetter(c, LETTER.width, LETTER.height));
    }
    fitCamera(this);
    this.said = 0;
    this.bubble = null;
    this.add.image(0, 0, 'supper').setOrigin(0).setScale(1 / DETAIL);
    this.add.rectangle(0, 0, width, height, 0x1a0c14, 0.22).setOrigin(0);
    // Firelight, never quite still.
    for (const [x, y, size, alpha] of [[130, 560, 5, 0.75], [348, 478, 1.8, 0.5], [700, 478, 1.8, 0.5], [1034, 478, 1.8, 0.5]] as const) {
      const glow = this.add.image(x, y, 'glow').setScale(size).setAlpha(alpha).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: alpha * 0.72, scale: size * 0.94, duration: 260 + x / 4, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    label(this, width / 2, 46, 'Supper in the den', 44, { color: GOLD, fontStyle: 'bold italic', stroke: DARK, strokeThickness: 8 }).setOrigin(0.5);
    this.footer = label(this, width / 2, height - 14, 'Press Space', 23, { color: GOLD, stroke: DARK, strokeThickness: 6 }).setOrigin(0.5, 1).setDepth(1);
    this.cameras.main.fadeIn(500);
    this.talk();
    for (const key of ['SPACE', 'ENTER']) this.input.keyboard!.on(`keydown-${key}`, (event: KeyboardEvent) => {
      // Holding the key down should not race through it all.
      if (!event.repeat) this.next();
    });
  }

  override update(): void {
    setMood('jaunty');
  }

  private next(): void {
    this.said++;
    if (this.said < TALK.length) this.talk();
    else if (this.said === TALK.length) this.read();
    else {
      setMood('silent');
      this.scene.stop();
      this.start.done();
    }
  }

  private talk(): void {
    const [who, words] = TALK[this.said]!;
    this.bubble?.destroy();
    this.bubble = label(this, SEATS[who], FACES - 74, words, 23, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 13, y: 8 }, wordWrap: { width: 420 }, align: 'center' }).setOrigin(0.5, 1);
    if (who === 'child') sound.munch();
    else sound.rustle();
  }

  private read(): void {
    this.bubble?.destroy();
    sound.pickUp();
    const x = (VIEW.width - LETTER.width) / 2;
    const y = (VIEW.height - LETTER.height) / 2 - 14;
    const { greeting, body, signed, postscript } = offer(this.start.timesPinched);
    const ink = { color: '#3a2a22', wordWrap: { width: LETTER.width - 130 }, lineSpacing: 7 };
    const letter = this.add.container(0, 0, [
      this.add.rectangle(0, 0, VIEW.width, VIEW.height, 0x0d0a14, 0.55).setOrigin(0),
      this.add.image(x, y, 'letter').setOrigin(0).setScale(1 / DETAIL),
      label(this, x + 65, y + 62, greeting, 28, { ...ink, fontStyle: 'italic' }),
      label(this, x + 65, y + 112, body.join('\n\n'), 22, ink),
      label(this, x + 65, y + 496, signed.join('\n'), 23, { ...ink, fontStyle: 'italic' }),
      label(this, x + 65, y + 588, postscript, 20, { ...ink, wordWrap: { width: LETTER.width - 240 } }),
    ]).setAlpha(0);
    this.tweens.add({ targets: letter, alpha: 1, duration: 350 });
    this.footer.setText('Press Space to finish');
  }
}
