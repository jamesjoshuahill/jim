import Phaser from 'phaser';
import { ITEMS, drawGate } from '../art/items.ts';
import { paintMap } from '../art/map.ts';
import { FACINGS, FRAMES, LOOKS, PERSON, drawPerson } from '../art/people.ts';
import { type Ctx, TILE } from '../art/shapes.ts';
import { Grid } from '../sim/grid.ts';
import { workhouse } from '../sim/levels/workhouse.ts';

export const personKey = (look: string, facing: string, frame: number): string => `${look}-${facing}-${frame}`;
export const mapKey = (levelId: string): string => `map-${levelId}`;

/** Draws every picture in the game once, then hands over to the title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    for (const look of LOOKS) {
      for (const facing of FACINGS) {
        for (let frame = 0; frame < FRAMES; frame++) {
          this.draw(personKey(look, facing, frame), PERSON.width, PERSON.height, (c) => drawPerson(c, look, facing, frame));
        }
      }
    }
    this.draw('child-big', PERSON.width * 4, PERSON.height * 4, (c) => {
      c.scale(4, 4);
      drawPerson(c, 'child', 'down', 0);
    });
    for (const [name, paint] of Object.entries(ITEMS)) {
      this.draw(name, 48, 48, (c) => {
        c.lineWidth = 2.5;
        paint(c);
      });
    }
    this.draw('gate-shut', TILE * 2, TILE, (c) => drawGate(c, false));
    this.draw('gate-open', TILE * 2, TILE, (c) => drawGate(c, true));
    const grid = new Grid(workhouse.map);
    this.draw(mapKey(workhouse.id), grid.width * TILE, grid.height * TILE, (c) => paintMap(c, workhouse, grid));
    this.scene.start('title');
  }

  private draw(key: string, width: number, height: number, paint: (c: Ctx) => void): void {
    const texture = this.textures.createCanvas(key, width, height);
    if (!texture) throw new Error(`Texture "${key}" already exists`);
    paint(texture.context);
    texture.refresh();
  }
}
