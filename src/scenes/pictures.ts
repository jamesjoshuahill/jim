import type Phaser from 'phaser';
import { paintFog, paintGround, paintLight } from '../art/ground.ts';
import { FACINGS, FRAMES, type Facing, type Look, PERSON, type Pose, drawBust, drawDog, drawPerson } from '../art/people.ts';
import { CHANGES, paintAsleep, paintDone, paintProp, propBounds } from '../art/props.ts';
import { SCENERY } from '../art/scenery.ts';
import { type Ctx, DETAIL, TILE } from '../art/shapes.ts';
import type { LevelDef, OliverLook } from '../sim/level.ts';
import { LEVELS, type LevelId } from '../sim/levels/index.ts';
import { Place, type Prop } from '../sim/place.ts';

export const personKey = (look: string, facing: string, frame: number, pose: Pose = 'stand'): string =>
  `${look}-${pose === 'stand' ? facing : pose}-${frame}`;
export const bustKey = (look: string): string => `bust-${look}`;
export const BUST = { width: 160, height: 190 } as const;
export const mapKey = (levelId: string): string => `map-${levelId}`;
export const lightKey = (levelId: string): string => `light-${levelId}`;
export const fogKey = (levelId: string): string => `fog-${levelId}`;
export const propKey = (levelId: string, index: number): string => `prop-${levelId}-${index}`;

/** Who sleeps in a bed, if it is somebody's own. */
export const sleeperIn = (level: LevelDef, prop: Prop): Look | null =>
  prop.kind === 'cot' ? 'child' : prop.kind === 'bed' && prop.id ? [...level.guards, ...level.kids].find((who) => who.id === prop.id)?.look ?? null : null;

/** The darkness is soft, so it can be painted small and stretched. */
export const LIGHT_DETAIL = 0.25;

/** Paints a picture `detail` times finer than its size on screen. */
export function draw(scene: Phaser.Scene, key: string, width: number, height: number, detail: number, paint: (c: Ctx) => void): void {
  const texture = scene.textures.createCanvas(key, Math.ceil(width * detail), Math.ceil(height * detail));
  if (!texture) throw new Error(`Texture "${key}" already exists`);
  texture.context.scale(detail, detail);
  paint(texture.context);
  texture.refresh();
}

/** Some people turn up in more than one level, so this skips anyone already drawn. */
export function paintPerson(scene: Phaser.Scene, look: Look, facing: Facing, pose: Pose = 'stand'): void {
  for (let frame = 0; frame < FRAMES; frame++) {
    const key = personKey(look, facing, frame, pose);
    if (!scene.textures.exists(key)) draw(scene, key, PERSON.width, PERSON.height, DETAIL, (c) => drawPerson(c, look, facing, frame, pose));
  }
}

/** Oliver walking about and doing every kind of chore, in one set of clothes. */
export function paintOliver(scene: Phaser.Scene, look: OliverLook): void {
  for (const facing of FACINGS) paintPerson(scene, look, facing);
  paintPerson(scene, look, 'side', 'scrub');
  paintPerson(scene, look, 'up', 'wash');
  paintPerson(scene, look, 'side', 'mend');
  paintPerson(scene, look, 'up', 'beat');
}

/** Draws everybody and everything in one level, the first time it is needed. */
export function paintLevel(scene: Phaser.Scene, id: LevelId): void {
  if (scene.textures.exists(mapKey(id))) return;
  const level: LevelDef = LEVELS[id];
  const scenery = SCENERY[id];

  const looks: Look[] = [...level.guards, ...level.kids, ...(level.street?.folk ?? [])].map((who) => who.look);
  if (level.house?.pedlar) {
    looks.push('pedlar');
    draw(scene, bustKey('pedlar'), BUST.width, BUST.height, 2, (c) => drawBust(c, 'pedlar', BUST.width, BUST.height));
  }
  for (const look of looks) for (const facing of FACINGS) paintPerson(scene, look, facing);
  for (const { look, sleeper } of level.guards) {
    if (sleeper) paintPerson(scene, look, 'down', 'asleep');
    if (!scene.textures.exists(bustKey(look))) draw(scene, bustKey(look), BUST.width, BUST.height, 2, (c) => drawBust(c, look, BUST.width, BUST.height));
  }
  for (const { look, pose } of level.kids) if (pose) paintPerson(scene, look, pose === 'wash' ? 'up' : 'down', pose);
  if (level.street) {
    for (const facing of FACINGS) {
      for (let frame = 0; frame < FRAMES; frame++) draw(scene, personKey('dog', facing, frame), PERSON.width, PERSON.height, DETAIL, (c) => drawDog(c, facing, frame));
    }
  }

  const place = new Place(level.map, level.props);
  const [w, h] = [place.width * TILE, place.height * TILE];
  draw(scene, mapKey(id), w, h, DETAIL, (c) => paintGround(c, level, place, scenery));
  draw(scene, lightKey(id), w, h, LIGHT_DETAIL, (c) => paintLight(c, place, scenery));
  if (scenery.day) draw(scene, fogKey(id), w, h, LIGHT_DETAIL, (c) => paintFog(c, place));
  place.props.forEach((prop, i) => {
    const { left, up, width, height } = propBounds(prop);
    const paint = (key: string, painter: typeof paintDone): void => draw(scene, key, width, height, DETAIL, (c) => {
      c.translate(left, up);
      painter(c, prop);
    });
    paint(propKey(id, i), (c, p) => paintProp(c, p));
    const sleeper = sleeperIn(level, prop);
    if (sleeper) paint(`${propKey(id, i)}-asleep`, (c, p) => paintAsleep(c, p, sleeper));
    if (CHANGES.has(prop.kind)) paint(`${propKey(id, i)}-done`, paintDone);
  });
}
