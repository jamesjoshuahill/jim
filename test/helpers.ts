import type { GuardDef, KidDef, LevelDef } from '../src/sim/level.ts';
import { type GameEvent, type Input, NO_INPUT, World } from '../src/sim/world.ts';

export const DT = 1 / 60;

export const guardDef = (over: Partial<GuardDef> = {}): GuardDef => ({
  id: 'g',
  name: 'Test Guard',
  look: 'matron',
  cone: { range: 6, halfAngle: 0.5 },
  staff: true,
  route: [{ x: 1.5, y: 1.5, wait: 1e9, face: 0 }],
  caughtLines: ['Gotcha!'],
  ...over,
});

export const kidDef = (over: Partial<KidDef> = {}): KidDef => ({
  id: 'k',
  name: 'Test Kid',
  look: 'pip',
  route: [{ x: 1.5, y: 1.5, face: 0 }],
  role: { friend: true, favour: { kind: 'tip' } },
  lines: ['Hello!'],
  ...over,
});

export const level = (map: string[], over: Partial<LevelDef> = {}): LevelDef => ({
  id: 'test',
  map,
  start: { x: 1.5, y: 1.5 },
  outsideStart: { x: 1.5, y: 1.5 },
  props: [],
  guards: [],
  kids: [],
  jobs: [],
  allJobsPay: 'pudding',
  offLimits: [],
  food: [],
  signs: [],
  ...over,
});

/** Hold an input for a while. One-shot keys are pressed on the first step only. */
export function run(world: World, seconds: number, input: Partial<Input> = {}): GameEvent[] {
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    const oneShot = i === 0 ? {} : { interact: false, throwFood: false, raspberry: false, eat: false };
    events.push(...world.step({ ...NO_INPUT, ...input, ...oneShot }, DT));
  }
  return events;
}

export const types = (events: GameEvent[]): string[] => events.map((e) => e.type);
