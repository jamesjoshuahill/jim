import Phaser from 'phaser';
import { DETAIL } from '../art/shapes.ts';
import { NEARLY_BEDTIME } from '../sim/house.ts';
import { clockTime } from '../sim/story.ts';

/** The view in game units. The real canvas is DETAIL times bigger, so it stays sharp. */
export const VIEW = { width: 1280, height: 800 } as const;
export const CREAM = '#e9dcc0';
export const GOLD = '#dcb765';
export const DARK = '#241c1c';

/** Makes a scene's camera show game units from the top left corner. */
export function fitCamera(scene: Phaser.Scene): void {
  scene.cameras.main.setOrigin(0, 0).setZoom(DETAIL);
}

export function label(
  scene: Phaser.Scene, x: number, y: number, text: string, size: number,
  style: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: `${size}px`, color: CREAM, resolution: DETAIL, ...style });
}

/** A plain dark slate with a thin worn edge. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, alpha = 0.8): Phaser.GameObjects.Graphics {
  return scene.add.graphics()
    .fillStyle(0x15110f, alpha).fillRoundedRect(x, y, w, h, 5)
    .lineStyle(1.5, 0x8d7443, 0.8).strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, 3);
}

/** What a clock needs to know about the day. */
export interface DayTime {
  left: number;
  length: number;
}

/** The time until bedtime, on a clock whose hand reaches the top as the day ends. Returns a way to set it, with what to say if it has stopped. */
export function dayClock(scene: Phaser.Scene, x: number, y: number): (day: DayTime, stopped?: string) => void {
  panel(scene, x, y, 284, 48);
  const face = scene.add.graphics({ x: x + 32, y: y + 24 });
  const words = label(scene, x + 58, y + 12, '', 21);
  return ({ left, length }, stopped) => {
    const late = !stopped && left <= NEARLY_BEDTIME;
    const colour = late ? 0xf0a08a : 0xdcb765;
    const hand = -Math.PI / 2 - (left / length) * Math.PI * 2;
    face.clear().fillStyle(0xe9dcc0, 1).fillCircle(0, 0, 17);
    // What is left of the day.
    if (left > 0) face.fillStyle(colour, 1).slice(0, 0, 15, hand, -Math.PI / 2).fillPath();
    face.lineStyle(2.5, 0x241c1c, 1).lineBetween(0, 0, Math.cos(hand) * 13, Math.sin(hand) * 13).strokeCircle(0, 0, 17);
    words.setText(stopped ?? (left <= 0 ? 'Bedtime!' : `Bedtime in ${clockTime(left)}`)).setColor(late ? '#f0a08a' : CREAM);
  };
}

/** Laid over a small game while it is paused. */
export function pausedSign(scene: Phaser.Scene): Phaser.GameObjects.Container {
  const { width, height } = VIEW;
  return scene.add.container(0, 0, [
    scene.add.rectangle(0, 0, width, height, 0x0d0a14, 0.6).setOrigin(0),
    label(scene, width / 2, height / 2 - 20, 'Paused', 62, { color: GOLD, fontStyle: 'bold italic' }).setOrigin(0.5),
    label(scene, width / 2, height / 2 + 40, 'Press P to carry on', 23).setOrigin(0.5),
  ]).setDepth(20);
}
