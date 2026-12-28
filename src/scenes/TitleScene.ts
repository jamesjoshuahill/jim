import Phaser from 'phaser';
import { PERSON, drawPerson } from '../art/people.ts';
import { DETAIL } from '../art/shapes.ts';
import { houseState, openLevels } from '../save.ts';
import type { JimLook } from '../sim/level.ts';
import { LEVELS, type LevelId } from '../sim/levels/index.ts';
import { enterLevel } from './enter.ts';
import { LIGHT_DETAIL, draw, lightKey, mapKey } from './pictures.ts';
import { CREAM, GOLD, VIEW, fitCamera, label, panel } from './ui.ts';

const CONTROLS: readonly (readonly [string, string])[] = [
  ['Arrows / WASD', 'tiptoe about'],
  ['Shift', 'run (fast, but noisy)'],
  ['Space', 'hide, pinch, talk, open'],
  ['Hold Space', 'do a chore, or pick a pocket'],
  ['E', 'eat, because hunger makes you slow'],
  ['Q', 'throw food to lure a grown-up'],
  ['F', 'blow a raspberry'],
  ['P', 'pause      M   mute'],
];

const TITLES: Record<LevelId, { name: string; story: string; start: string }> = {
  workhouse: {
    name: 'The Great Workhouse Escape',
    story: 'You are ten years old, and the cheekiest child in Grimstone Workhouse. Tonight you are leaving. Find the gate key, cross the yard, and don\'t get caught. Your friends will help. Snitchley will not.',
    start: 'Press Enter or Space to sneak out of bed',
  },
  streets: {
    name: 'The Streets of London',
    story: 'You are out, and you have nothing in your pockets but fluff. Ask people for work: anyone might have some. Or creep up behind them and hold Space, if you do not mind the police.',
    start: 'Press Enter or Space to try your luck in London',
  },
  house: {
    name: 'Larkspur House',
    story: 'You are the new milk boy in a very posh house. Finish your jobs, keep out of the rooms you may not enter, and go up to bed. A good day gets you promoted. Three black marks do not.',
    start: 'Press Enter or Space to go to work',
  },
};

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  /** Jim, large, in whatever he would be wearing. Drawn the first time it is wanted. */
  private portrait(look: JimLook): string {
    const key = `${look}-big`;
    if (!this.textures.exists(key)) draw(this, key, PERSON.width * 3.6, PERSON.height * 3.6, DETAIL, (c) => {
      c.scale(3.6, 3.6);
      drawPerson(c, look, 'down', 0);
    });
    return key;
  }

  create(): void {
    const { width, height } = VIEW;
    fitCamera(this);
    this.add.image(-560, -1420, mapKey('workhouse')).setOrigin(0).setScale(1 / DETAIL);
    this.add.image(-560, -1420, lightKey('workhouse')).setOrigin(0).setScale(1 / LIGHT_DETAIL).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.add.rectangle(0, 0, width, height, 0x0d0a14, 0.35).setOrigin(0);
    const child = this.add.image(290, 690, this.portrait('child')).setOrigin(0.5, 1).setScale(1 / DETAIL);
    this.tweens.add({ targets: child, scaleY: 1.012 / DETAIL, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // The J leans out past its own width, so without the padding its tail is cut off.
    label(this, width / 2, 96, 'Jim', 110, { color: GOLD, stroke: '#2a1a24', strokeThickness: 12, fontStyle: 'bold italic', padding: { x: 14 } }).setOrigin(0.5);
    const name = label(this, width / 2, 178, '', 30, { stroke: '#2a1a24', strokeThickness: 6 }).setOrigin(0.5);

    panel(this, 520, 230, 640, 440);
    const story = label(this, 550, 252, '', 21, { wordWrap: { width: 580 }, lineSpacing: 5 });
    CONTROLS.forEach(([key, what], i) => {
      label(this, 550, 384 + i * 34, key, 21, { color: GOLD, fontStyle: 'bold' });
      label(this, 745, 384 + i * 34, what, 21);
    });

    const levels = openLevels();
    // Whoever has got as far as another level most likely wants to go back there.
    let chosen = levels.length - 1;
    const choosing = levels.length > 1;
    const go = label(this, width / 2, height - (choosing ? 44 : 90), '', 30, { color: CREAM, stroke: '#2a1a24', strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: go, alpha: 0.4, duration: 800, yoyo: true, repeat: -1 });
    const options = choosing ? levels.map((id, i) => label(this, width / 2 + (i - (levels.length - 1) / 2) * 390, height - 96, `${i + 1}.  ${TITLES[id].name}`, 23,
      { padding: { x: 14, y: 7 }, backgroundColor: '#15110f' }).setOrigin(0.5).setInteractive({ useHandCursor: true })) : [];

    const choose = (i: number): void => {
      chosen = Phaser.Math.Clamp(i, 0, levels.length - 1);
      const id = levels[chosen]!;
      const { name: title, story: words, start: prompt } = TITLES[id];
      const { rank, day, coins, party } = houseState();
      name.setText(id === 'house' && day > 1 ? `${title}:  ${LEVELS.house.house.ranks[rank]}, day ${day}, ${coins} coin${coins === 1 ? '' : 's'}` : title);
      story.setText(words);
      child.setTexture(this.portrait((id === 'house' && LEVELS.house.house.days[rank]?.wears) || 'child'));
      go.setText(id === 'house' && party === 'invited' ? 'Press Enter or Space: the master is waiting by the study fire' : prompt);
      options.forEach((o, k) => o.setColor(k === chosen ? '#241c1c' : CREAM).setBackgroundColor(k === chosen ? GOLD : '#15110f'));
    };
    choose(chosen);
    const start = (): void => {
      enterLevel(this, levels[chosen]!);
    };
    const keyboard = this.input.keyboard!;
    keyboard.once('keydown-ENTER', start);
    keyboard.once('keydown-SPACE', start);
    if (!choosing) {
      this.input.once('pointerdown', start);
      return;
    }
    keyboard.on('keydown-LEFT', () => choose(chosen - 1));
    keyboard.on('keydown-RIGHT', () => choose(chosen + 1));
    keyboard.on('keydown-A', () => choose(chosen - 1));
    keyboard.on('keydown-D', () => choose(chosen + 1));
    ['ONE', 'TWO', 'THREE'].slice(0, levels.length).forEach((key, i) => keyboard.on(`keydown-${key}`, () => choose(i)));
    options.forEach((o, i) => o.on('pointerdown', () => {
      choose(i);
      start();
    }));
  }
}
