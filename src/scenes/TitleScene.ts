import Phaser from 'phaser';
import { workhouse } from '../sim/levels/workhouse.ts';
import { DETAIL } from '../art/shapes.ts';
import { LIGHT_DETAIL, lightKey, mapKey } from './BootScene.ts';
import { CREAM, GOLD, VIEW, fitCamera, label, panel } from './ui.ts';

const CONTROLS: readonly (readonly [string, string])[] = [
  ['Arrows / WASD', 'tiptoe about'],
  ['Shift', 'run (fast, but noisy)'],
  ['Space', 'hide, pinch, talk, open'],
  ['Hold Space', 'do a chore, once you are beside it'],
  ['E', 'eat, because hunger makes you slow'],
  ['Q', 'throw food to lure a grown-up'],
  ['F', 'blow a raspberry'],
  ['P', 'pause      M   mute'],
];

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  create(): void {
    const { width, height } = VIEW;
    fitCamera(this);
    this.add.image(-560, -1420, mapKey(workhouse.id)).setOrigin(0).setScale(1 / DETAIL);
    this.add.image(-560, -1420, lightKey(workhouse.id)).setOrigin(0).setScale(1 / LIGHT_DETAIL).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.add.rectangle(0, 0, width, height, 0x0d0a14, 0.35).setOrigin(0);
    const child = this.add.image(290, 690, 'child-big').setOrigin(0.5, 1).setScale(1 / DETAIL);
    this.tweens.add({ targets: child, scaleY: 1.012 / DETAIL, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    label(this, width / 2, 96, 'Oliver', 110, { color: GOLD, stroke: '#2a1a24', strokeThickness: 12, fontStyle: 'bold italic' }).setOrigin(0.5);
    label(this, width / 2, 178, 'The Great Workhouse Escape', 30, { stroke: '#2a1a24', strokeThickness: 6 }).setOrigin(0.5);

    panel(this, 520, 230, 640, 440);
    label(this, 550, 252,
      'You are ten years old, and the cheekiest child in Grimstone Workhouse. Tonight you are leaving. Find the gate key, cross the yard, and don\'t get caught. Your friends will help. Snitchley will not.',
      21, { wordWrap: { width: 580 }, lineSpacing: 5 });
    CONTROLS.forEach(([key, what], i) => {
      label(this, 550, 384 + i * 34, key, 21, { color: GOLD, fontStyle: 'bold' });
      label(this, 745, 384 + i * 34, what, 21);
    });

    const go = label(this, width / 2, height - 90, 'Press Enter or Space to sneak out of bed', 30, { color: CREAM, stroke: '#2a1a24', strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: go, alpha: 0.4, duration: 800, yoyo: true, repeat: -1 });

    const start = (): void => {
      this.scene.start('play');
    };
    this.input.keyboard!.once('keydown-ENTER', start);
    this.input.keyboard!.once('keydown-SPACE', start);
    this.input.once('pointerdown', start);
  }
}
