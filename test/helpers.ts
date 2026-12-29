import { type Chimney, type ChimneyInput, FLUE } from '../src/sim/chimney.ts';
import { dist } from '../src/sim/geometry.ts';
import type { GuardDef, KidDef, LevelDef } from '../src/sim/level.ts';
import { DISHES, type Spot, Table } from '../src/sim/table.ts';
import { type SmallGame } from '../src/sim/level.ts';
import { pace } from '../src/sim/hunger.ts';
import { Tray } from '../src/sim/tray.ts';
import { Wardrobe, suits } from '../src/sim/wardrobe.ts';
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

/** Sets a table straight from the menu. Returns how long it took. */
export function setTable(t: Table, limit = 300): number {
  while (!t.done && t.time < limit) {
    const { hand } = t;
    const spots = (Object.keys(t.setting) as Spot[]).filter((s) => t.setting[s] === t.holding);
    const at = t.plates.flatMap((p) => spots.map((s) => t.spotAt(p, s))).filter((s) => !t.laid.some((l) => dist(l.at, s) < 0.01))
      .reduce((a, b) => (dist(a, hand) <= dist(b, hand) ? a : b));
    const there = dist(at, hand) < 0.12;
    t.step(there ? { dx: 0, dy: 0, drop: true } : { dx: at.x - hand.x, dy: at.y - hand.y, drop: false }, DT);
  }
  return t.time;
}

/** Carries the tea as a person might: a fifth of a second behind what the tray is doing, and not leaning until it matters. */
export function carryTea(t: Tray, limit = 300): number {
  const seen: number[] = [];
  let lean = 0;
  while (!t.done && t.time < limit) {
    seen.push(t.tilt);
    const now = seen.at(-13) ?? 0;
    const going = now - (seen.at(-19) ?? 0);
    const ahead = now + going * 4;
    if (Math.abs(ahead) > 0.16) lean = -Math.sign(ahead);
    else lean = 0;
    t.step({ lean, steady: false }, DT);
  }
  return t.time;
}

/** Dresses the gentleman from his hint, with a moment to think before every key. */
export function dress(w: Wardrobe, think = 0.8): number {
  const press = (along: 0 | 1, offer: boolean): void => {
    for (let t = 0; t < think; t += DT) w.step({ along: 0, rack: 0, offer: false }, DT);
    w.step({ along, rack: 0, offer }, DT);
  };
  for (let i = 0; i < 100 && !w.done; i++) {
    if (suits(w.holding, w.wish)) press(0, true);
    else press(1, false);
  }
  return w.time;
}

/** Plays whichever small game it is, and returns the seconds it took. */
export function playGame(game: SmallGame, energy: number): number {
  if (game.kind === 'table') return setTable(new Table(game.table, { ...(game.table.courses === 2 ? {} : { starter: DISHES.starter[1]! }), main: DISHES.main[0]!, pudding: DISHES.pudding[0]! }, pace(energy), () => 0.5));
  if (game.kind === 'tray') return carryTea(new Tray(game.tray, pace(energy)));
  return dress(new Wardrobe(game.wishes[0]!));
}

/** Somebody who can sweep a chimney: brushes the lowest patch left, going round the ledges. */
export function climber(c: Chimney, dodges = true): () => ChimneyInput {
  return () => {
    const { pos } = c;
    const danger = dodges ? c.soot.filter((s) => s.y > pos.y && Math.abs(s.x - pos.x) < FLUE.half + FLUE.sootRadius + 0.15) : [];
    if (danger.length > 0) {
      // To the nearest place with nothing coming down it.
      const safe = Array.from({ length: 22 }, (_, i) => FLUE.half + (i * (FLUE.width - 2 * FLUE.half)) / 21)
        .filter((x) => c.soot.every((s) => s.y < pos.y || Math.abs(s.x - x) > FLUE.half + FLUE.sootRadius + 0.15));
      const to = safe.sort((a, b) => Math.abs(a - pos.x) - Math.abs(b - pos.x))[0] ?? pos.x;
      return { dx: Math.sign(to - pos.x), up: 0, hold: false };
    }
    if (c.inReach()) return { dx: 0, up: 0, hold: true };
    const patch = c.patches.filter((p) => !p.done).sort((a, b) => a.y - b.y)[0];
    const goal = patch ? patch.y - FLUE.tall / 2 : FLUE.height;
    const up = Math.sign(goal - pos.y) || 1;
    // The next ledge in the way, if there is one before the goal.
    const ledge = c.ledges.find((l) => (up > 0 ? l.y > pos.y - 0.4 && l.y < goal + FLUE.tall : l.y < pos.y && l.y > goal));
    const x = ledge ? (ledge.side === 'left' ? (ledge.out + FLUE.width) / 2 : (FLUE.width - ledge.out) / 2) : (patch?.x ?? pos.x);
    const dx = Math.abs(x - pos.x) > 0.1 ? Math.sign(x - pos.x) : 0;
    return { dx, up, hold: false };
  };
}
