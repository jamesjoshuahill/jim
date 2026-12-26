import type { GuardDef, LevelDef } from '../src/sim/level.ts';
import { type GameEvent, type Input, NO_INPUT, World } from '../src/sim/world.ts';

export const DT = 1 / 60;

export const guardDef = (over: Partial<GuardDef> = {}): GuardDef => ({
  id: 'g',
  name: 'Test Guard',
  look: 'matron',
  cone: { range: 6, halfAngle: 0.5 },
  hearsBell: true,
  route: [{ tx: 1, ty: 1, wait: 1e9, face: 0 }],
  caughtLines: ['Gotcha!'],
  ...over,
});

export const level = (map: string[], over: Partial<LevelDef> = {}): LevelDef => ({
  id: 'test',
  map,
  start: { tx: 1, ty: 1 },
  outsideStart: { tx: 1, ty: 1 },
  guards: [],
  food: [],
  signs: [],
  ...over,
});

/** Hold an input for a while. One-shot keys are pressed on the first step only. */
export function run(world: World, seconds: number, input: Partial<Input> = {}): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const oneShot = i === 0 ? {} : { interact: false, throwFood: false, raspberry: false };
    events.push(...world.step({ ...NO_INPUT, ...input, ...oneShot }, DT));
  }
  return events;
}

export const types = (events: GameEvent[]): string[] => events.map((e) => e.type);
