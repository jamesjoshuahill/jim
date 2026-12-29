import Phaser from 'phaser';
import { ITEMS } from '../art/items.ts';
import { TEACHER, THING, THINGS, TRACK, paintCheese, paintLessonFloor, paintTeacher } from '../art/mouse.ts';
import { DETAIL } from '../art/shapes.ts';
import { setMood } from '../music.ts';
import { TRICKS, Training, type TrainingEvent, type Trick, planLesson } from '../sim/mouse.ts';
import { sound, toggleMute } from '../sound.ts';
import { draw } from './pictures.ts';
import { CREAM, DARK, GOLD, VIEW, fitCamera, label, panel, pausedSign } from './ui.ts';

const STEP = 1 / 60;
/** Screen units for one of her paces, and where she starts. */
const PACE = 53;
const START = 120;
const MOUSE_SIZE = 2.5;
const JIM = { x: 1190, y: 756 } as const;
const SIGNALS: Readonly<Record<Trick, { key: string; does: string }>> = {
  hop: { key: '↑', does: 'Up: hop' },
  tunnel: { key: '↓', does: 'Down: tunnel' },
  twirl: { key: 'Space', does: 'Space: twirl' },
};
const LEARNT: Readonly<Record<Trick, string>> = {
  hop: 'Duchess has learnt to hop!',
  tunnel: 'Duchess has learnt to go through a boot!',
  twirl: 'Duchess has learnt to twirl!',
};
const PRAISE = ['Clever Duchess!', 'Oh, very grand!', 'Did you see that? I saw that!', 'Good mouse!'];
const PUZZLED = ['Not yet, Duchess.', 'Wait for it...'];
const MUDDLED = {
  wrong: ['That was a different trick.', 'Wrong signal. My fault, Duchess.'],
  missed: ['Too late! Have another go.', 'Never mind. Wash your whiskers.'],
} as const;

export interface MouseStart {
  /** Nights she has been trained before. */
  lessons: number;
  candle: boolean;
  blanket: boolean;
  /** Whether the lesson was finished, or he went straight to sleep. */
  done: (taught: boolean) => void;
}

/** Training Duchess before bed. The rules live in src/sim/mouse.ts. */
export class MouseScene extends Phaser.Scene {
  training!: Training;
  private start!: MouseStart;
  private signal: Trick | null = null;
  private spare = 0;
  private duchess!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Ellipse;
  /** Where she is drawn, which lags when she backs off for another go. */
  private seenAt = 0;
  private hints: Phaser.GameObjects.Text[] = [];
  private words!: Phaser.GameObjects.Text;
  private readied!: Phaser.GameObjects.Text;
  private paused: Phaser.GameObjects.Container | null = null;
  /** She waits for the first key, so that nobody is caught out. */
  private ready = false;
  private over = false;
  private canLeave = false;
  /** When the scene opened. */
  private began = 0;

  constructor() {
    super('mouse');
  }

  init(data: MouseStart): void {
    this.start = data;
  }

  create(): void {
    const { width, height } = VIEW;
    const { lessons, candle, blanket } = this.start;
    this.training = new Training(planLesson(lessons, Math.random));
    Object.assign(this, { signal: null, spare: 0, seenAt: 0, hints: [], paused: null, ready: false, over: false, canLeave: false });
    this.paint();
    // He may buy the blanket between one lesson and the next.
    const floor = blanket ? 'lesson-floor-blanket' : 'lesson-floor';
    if (!this.textures.exists(floor)) draw(this, floor, width, height, DETAIL, (c) => paintLessonFloor(c, width, height, blanket));
    fitCamera(this);
    this.add.image(0, 0, floor).setOrigin(0).setScale(1 / DETAIL);
    if (candle) {
      this.add.image(1180, 322, 'lesson-candle').setScale(1 / DETAIL);
      const glow = this.add.image(1180, 290, 'glow').setScale(4.2).setAlpha(0.6).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({ targets: glow, alpha: 0.45, scale: 4, duration: 310, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    this.add.image(JIM.x, JIM.y, 'teacher').setOrigin(0.5, TEACHER.feet / TEACHER.height).setScale(1 / DETAIL);
    this.add.image(this.xAt(this.training.length) + 62, TRACK + 6, 'lesson-cheese').setOrigin(0.5, 50 / 60).setScale(1 / DETAIL);

    this.shadow = this.add.ellipse(START, TRACK + 2, 76, 12, 0x0c080e, 0.45).setDepth(1);
    this.duchess = this.add.image(START, TRACK, 'duchess-mouse').setOrigin(0.5, 30 / 40).setScale(1 / DETAIL).setDepth(3);
    for (const { trick, at } of this.training.things) {
      // She goes through the boot, and in front of everything else.
      this.add.image(this.xAt(at), TRACK + 4, `lesson-${trick}`).setOrigin(0.5, THING.floor / THING.height).setScale(1 / DETAIL).setDepth(trick === 'tunnel' ? 4 : 2);
      this.hints.push(label(this, this.xAt(at), TRACK - 124, SIGNALS[trick].key, 26, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 11, y: 5 }, fontStyle: 'bold' }).setOrigin(0.5, 1).setDepth(6));
    }

    const fresh = TRICKS[lessons];
    label(this, width / 2, 50, 'Bedtime for Jim. Lessons for Duchess.', 38, { color: GOLD, fontStyle: 'bold italic', stroke: DARK, strokeThickness: 8 }).setOrigin(0.5);
    panel(this, width / 2 - 330, 88, 660, 48);
    const known = TRICKS.slice(0, lessons + 1).map((trick) => SIGNALS[trick].does).join('      ');
    label(this, width / 2, 112, known, 23, { color: CREAM }).setOrigin(0.5);
    this.readied = label(this, width / 2, 186, `${fresh ? `Tonight’s new trick: ${fresh}.` : 'She knows every trick, so tonight she does the whole show.'}\nGive the signal just before she gets there. Press Space to begin.`, 24, { color: GOLD, stroke: DARK, strokeThickness: 6, align: 'center', lineSpacing: 6 }).setOrigin(0.5);
    this.words = label(this, JIM.x - 60, JIM.y - 268, '', 21, { color: DARK, backgroundColor: '#e9dfc6', padding: { x: 10, y: 6 }, align: 'center', wordWrap: { width: 260 } }).setOrigin(0.5, 1).setAlpha(0).setDepth(7);
    label(this, width / 2, height - 14, 'Go straight to sleep: Enter    Pause: P    Sound: M', 18, { stroke: DARK, strokeThickness: 5 }).setOrigin(0.5, 1);

    this.listen();
    this.cameras.main.fadeIn(400);
    this.drawAll(0);
  }

  private paint(): void {
    if (this.textures.exists('teacher')) return;
    draw(this, 'teacher', TEACHER.width, TEACHER.height, DETAIL, paintTeacher);
    draw(this, 'lesson-cheese', 80, 60, DETAIL, paintCheese);
    for (const trick of TRICKS) draw(this, `lesson-${trick}`, THING.width, THING.height, DETAIL, THINGS[trick]);
    for (const [key, item, size] of [['duchess-mouse', 'mouse', MOUSE_SIZE], ['lesson-candle', 'candle', 2.1]] as const) {
      draw(this, key, 40 * size, 40 * size, DETAIL, (c) => {
        c.scale(size, size);
        ITEMS[item]!(c);
      });
    }
  }

  private listen(): void {
    const keyboard = this.input.keyboard!;
    const on = (keys: readonly string[], act: () => void): void => {
      for (const key of keys) keyboard.on(`keydown-${key}`, (event: KeyboardEvent) => {
        if (!event.repeat) act();
      });
    };
    const give = (trick: Trick) => (): void => {
      if (this.paused || !this.ready || this.over) return;
      // A trick she has not been taught means nothing to her.
      if (TRICKS.indexOf(trick) <= this.start.lessons) this.signal = trick;
    };
    on(['UP', 'W'], give('hop'));
    on(['DOWN', 'S'], give('tunnel'));
    on(['SPACE'], () => {
      if (this.paused) return;
      if (this.over) this.leave(true);
      else if (this.ready) give('twirl')();
      // Not the key press that sent him to bed.
      else if (this.time.now - this.began > 400) {
        this.ready = true;
        this.readied.setVisible(false);
        sound.squeak();
      }
    });
    on(['ENTER'], () => {
      if (!this.paused) this.leave(this.over);
    });
    on(['M'], () => toggleMute());
    on(['P', 'ESC'], () => {
      this.paused?.destroy();
      this.paused = this.paused ? null : pausedSign(this);
    });
    this.began = this.time.now;
  }

  private leave(taught: boolean): void {
    if (taught && !this.canLeave) return;
    this.scene.stop();
    this.start.done(taught);
  }

  private xAt(at: number): number {
    return START + at * PACE;
  }

  override update(_time: number, deltaMs: number): void {
    setMood(this.paused ? 'silent' : 'jaunty');
    if (this.paused) return;
    const delta = Math.min(deltaMs / 1000, 0.1);
    if (this.ready && !this.over) {
      this.spare += delta;
      while (this.spare >= STEP) {
        this.spare -= STEP;
        const { signal } = this;
        this.signal = null;
        for (const event of this.training.step(signal, STEP)) this.react(event);
      }
    }
    this.drawAll(delta);
  }

  private react(event: TrainingEvent): void {
    const any = (lines: readonly string[]): string => Phaser.Utils.Array.GetRandom([...lines]);
    if (event.type === 'did') {
      sound.squeak();
      this.say(any(PRAISE));
      this.hints[this.training.next - 1]!.setVisible(false);
    } else if (event.type === 'puzzled') {
      sound.huh();
      this.say(any(PUZZLED));
    } else if (event.type === 'muddled') {
      sound.wobble();
      this.say(any(MUDDLED[event.why]));
    } else this.finish();
  }

  private finish(): void {
    const { training, start } = this;
    this.over = true;
    sound.done();
    const fresh = TRICKS[start.lessons];
    const perfect = training.neat === training.things.length;
    this.say(perfect ? 'Not one muddle! Take a bow, Duchess.' : 'Cheese! Well earned, Duchess.', true);
    this.readied.setText(`${fresh ? LEARNT[fresh] : perfect ? 'A perfect show! The crowd goes wild. The crowd is Jim.' : 'What a show!'}\nRight first time: ${training.neat} of ${training.things.length}.     Space: blow her a kiss and go to sleep`).setVisible(true);
    // Nobody should miss it by leaning on the key for a twirl.
    this.time.delayedCall(700, () => (this.canLeave = true));
  }

  private say(text: string, stays = false): void {
    this.tweens.killTweensOf(this.words);
    this.words.setText(text).setAlpha(1);
    if (!stays) this.tweens.add({ targets: this.words, alpha: 0, delay: 1300, duration: 300 });
  }

  private drawAll(delta: number): void {
    const { training, duchess, start } = this;
    const { doing, stopped } = training;
    const clock = this.time.now / 1000;
    // She backs off for another go, rather than jumping there.
    const back = training.at < this.seenAt;
    this.seenAt = back ? Math.max(training.at, this.seenAt - delta * 6) : training.at;
    const x = this.xAt(this.seenAt);
    const trots = this.ready && !this.over && !stopped && !doing;
    let lift = trots ? Math.abs(Math.sin(clock * 13)) * 5 : 0;
    let turn = 0;
    let wide = back ? -1 : 1;
    if (doing?.trick === 'hop') {
      lift = Math.sin(doing.through * Math.PI) * 92;
      turn = (doing.through - 0.5) * 50;
    } else if (doing?.trick === 'twirl') {
      wide = Math.cos(doing.through * Math.PI * 4);
      lift = 9 + Math.sin(doing.through * Math.PI) * 16;
    } else if (stopped?.why === 'washing' && !back) turn = -24 + Math.sin(clock * 22) * 5;
    else if (stopped && !back) turn = -14;
    else if (this.over) lift = Math.abs(Math.sin(clock * 6)) * 12;
    duchess.setPosition(x, TRACK - lift).setAngle(turn).setScale(wide / DETAIL, 1 / DETAIL);
    this.shadow.setPosition(x, TRACK + 2).setScale(1 - lift / 220);

    // Once she knows every trick, Jim has to remember the signals, until there is a muddle.
    const shown = start.lessons < TRICKS.length;
    this.hints.forEach((hint, i) => {
      const next = i === training.next;
      hint.setAlpha(i < training.next ? 0 : shown || (next && training.muddled) ? (next ? 1 : 0.55) : 0)
        .setScale(next && training.heeding ? 1.25 : 1)
        .setBackgroundColor(next && training.heeding ? '#f3c95c' : '#e9dfc6');
    });
  }
}
