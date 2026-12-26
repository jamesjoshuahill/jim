import Phaser from 'phaser';
import { DETAIL } from '../art/shapes.ts';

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
