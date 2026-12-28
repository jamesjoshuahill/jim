import Phaser from 'phaser';
import { ITEMS, drawGate, drawKeyOnHook } from '../art/items.ts';
import { DETAIL, TILE } from '../art/shapes.ts';
import { draw, paintLevel, paintJim } from './pictures.ts';

/** Draws what every level needs, and the first level, then hands over to the title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    // Without WebGL, Phaser decides whether the browser can multiply before its own test has finished, and always
    // decides that it cannot. The light would then hide the level instead of tinting it.
    const { renderer } = this.game;
    if (renderer instanceof Phaser.Renderer.Canvas.CanvasRenderer) renderer.blendModes[Phaser.BlendModes.MULTIPLY] = 'multiply';

    paintJim(this, 'child');
    draw(this, 'key-on-hook', 96, 128, 2, (c) => drawKeyOnHook(c, 96, 128));
    for (const [name, paint] of Object.entries(ITEMS)) draw(this, name, 40, 40, 3, paint);
    draw(this, 'gate-shut', TILE * 2, 92, DETAIL, (c) => drawGate(c, false));
    draw(this, 'gate-open', TILE * 2, 92, DETAIL, (c) => drawGate(c, true));
    draw(this, 'glow', 256, 256, 1, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,196,110,0.75)');
      g.addColorStop(0.35, 'rgba(255,170,80,0.28)');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    });
    paintLevel(this, 'workhouse');
    this.scene.start('title');
  }
}
