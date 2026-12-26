import Phaser from 'phaser';

export const VIEW = { width: 1280, height: 800 } as const;
export const CREAM = '#f6e9c8';
export const GOLD = '#ffd45e';
export const DARK = '#2a2230';

export function label(
  scene: Phaser.Scene, x: number, y: number, text: string, size: number,
  style: Phaser.Types.GameObjects.Text.TextStyle = {},
): Phaser.GameObjects.Text {
  return scene.add.text(x, y, text, { fontFamily: 'Georgia, serif', fontSize: `${size}px`, color: CREAM, ...style });
}

/** A dark rounded panel with a gold edge. */
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, alpha = 0.85): Phaser.GameObjects.Graphics {
  return scene.add.graphics()
    .fillStyle(0x1b1624, alpha).fillRoundedRect(x, y, w, h, 14)
    .lineStyle(3, 0xc79a45, 1).strokeRoundedRect(x, y, w, h, 14);
}
