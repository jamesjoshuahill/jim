import Phaser from 'phaser';
import { ITEMS, drawGate, drawKeyOnHook } from '../art/items.ts';
import { FACINGS, PERSON, drawPerson } from '../art/people.ts';
import { DETAIL, TILE } from '../art/shapes.ts';
import { draw, paintLevel, paintPerson } from './pictures.ts';

/** Draws what every level needs, and the first level, then hands over to the title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    for (const facing of FACINGS) paintPerson(this, 'child', facing);
    paintPerson(this, 'child', 'side', 'scrub');
    paintPerson(this, 'child', 'up', 'wash');
    paintPerson(this, 'child', 'side', 'mend');
    paintPerson(this, 'child', 'up', 'beat');
    draw(this, 'key-on-hook', 96, 128, 2, (c) => drawKeyOnHook(c, 96, 128));
    draw(this, 'child-big', PERSON.width * 3.6, PERSON.height * 3.6, DETAIL, (c) => {
      c.scale(3.6, 3.6);
      drawPerson(c, 'child', 'down', 0);
    });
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
