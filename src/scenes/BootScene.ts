import Phaser from 'phaser';
import { paintGround, paintLight } from '../art/ground.ts';
import { ITEMS, drawGate, drawKeyOnHook } from '../art/items.ts';
import { FACINGS, FRAMES, LOOKS, PERSON, type Pose, drawBust, drawPerson } from '../art/people.ts';
import { paintMended, paintProp, propBounds } from '../art/props.ts';
import { type Ctx, DETAIL, TILE } from '../art/shapes.ts';
import { workhouse } from '../sim/levels/workhouse.ts';
import { Place } from '../sim/place.ts';

export const personKey = (look: string, facing: string, frame: number, pose: Pose = 'stand'): string =>
  `${look}-${pose === 'stand' ? facing : pose}-${frame}`;
export const bustKey = (look: string): string => `bust-${look}`;
export const BUST = { width: 160, height: 190 } as const;
export const mapKey = (levelId: string): string => `map-${levelId}`;
export const lightKey = (levelId: string): string => `light-${levelId}`;
export const propKey = (levelId: string, index: number): string => `prop-${levelId}-${index}`;

/** The darkness is soft, so it can be painted small and stretched. */
export const LIGHT_DETAIL = 0.25;

/** Draws every picture in the game once, then hands over to the title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  create(): void {
    for (const look of LOOKS) {
      for (const facing of FACINGS) this.drawFrames(look, facing);
    }
    this.drawFrames('master', 'down', 'asleep');
    this.drawFrames('child', 'side', 'scrub');
    this.drawFrames('child', 'up', 'wash');
    this.drawFrames('child', 'side', 'mend');
    for (const kid of workhouse.kids) {
      if (kid.pose) this.drawFrames(kid.look, kid.pose === 'wash' ? 'up' : 'down', kid.pose);
    }
    for (const { look } of workhouse.guards) this.draw(bustKey(look), BUST.width, BUST.height, 2, (c) => drawBust(c, look, BUST.width, BUST.height));
    this.draw('key-on-hook', 96, 128, 2, (c) => drawKeyOnHook(c, 96, 128));
    this.draw('child-big', PERSON.width * 3.6, PERSON.height * 3.6, DETAIL, (c) => {
      c.scale(3.6, 3.6);
      drawPerson(c, 'child', 'down', 0);
    });
    for (const [name, paint] of Object.entries(ITEMS)) this.draw(name, 40, 40, 3, paint);
    this.draw('gate-shut', TILE * 2, 92, DETAIL, (c) => drawGate(c, false));
    this.draw('gate-open', TILE * 2, 92, DETAIL, (c) => drawGate(c, true));
    this.draw('glow', 256, 256, 1, (c) => {
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, 'rgba(255,196,110,0.75)');
      g.addColorStop(0.35, 'rgba(255,170,80,0.28)');
      g.addColorStop(1, 'rgba(255,150,60,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    });

    const place = new Place(workhouse.map, workhouse.props);
    const [w, h] = [place.width * TILE, place.height * TILE];
    this.draw(mapKey(workhouse.id), w, h, DETAIL, (c) => paintGround(c, workhouse, place));
    this.draw(lightKey(workhouse.id), w, h, LIGHT_DETAIL, (c) => paintLight(c, place));
    place.props.forEach((prop, i) => {
      const { left, up, width, height } = propBounds(prop);
      this.draw(propKey(workhouse.id, i), width, height, DETAIL, (c) => {
        c.translate(left, up);
        paintProp(c, prop);
      });
    });
    place.props.forEach((prop, i) => {
      if (prop.kind !== 'loom') return;
      const { left, up, width, height } = propBounds(prop);
      this.draw(`${propKey(workhouse.id, i)}-mended`, width, height, DETAIL, (c) => {
        c.translate(left, up);
        paintMended(c, prop);
      });
    });
    this.scene.start('title');
  }

  private drawFrames(look: (typeof LOOKS)[number], facing: (typeof FACINGS)[number], pose: Pose = 'stand'): void {
    for (let frame = 0; frame < FRAMES; frame++) {
      this.draw(personKey(look, facing, frame, pose), PERSON.width, PERSON.height, DETAIL, (c) => drawPerson(c, look, facing, frame, pose));
    }
  }

  /** Paints a picture `detail` times finer than its size on screen. */
  private draw(key: string, width: number, height: number, detail: number, paint: (c: Ctx) => void): void {
    const texture = this.textures.createCanvas(key, Math.ceil(width * detail), Math.ceil(height * detail));
    if (!texture) throw new Error(`Texture "${key}" already exists`);
    texture.context.scale(detail, detail);
    paint(texture.context);
    texture.refresh();
  }
}
