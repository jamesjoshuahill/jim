import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Vec, centre, dist } from '../src/sim/grid.ts';
import { workhouse } from '../src/sim/levels/workhouse.ts';
import { findPath } from '../src/sim/path.ts';
import { objective, rankFor } from '../src/sim/story.ts';
import { NO_INPUT, World } from '../src/sim/world.ts';
import { isHidingPlace } from '../src/sim/tiles.ts';
import { canSee } from '../src/sim/vision.ts';
import { DT, run } from './helpers.ts';

test('everything in the level data sits on the right kind of tile', () => {
  const { grid } = new World(workhouse);
  for (const g of workhouse.guards) {
    for (const p of g.route) assert.equal(grid.solid(p.tx, p.ty), false, `${g.id} walks into ${p.tx},${p.ty}`);
  }
  for (const f of workhouse.food) assert.equal(grid.at(f.tx, f.ty).kind, 'foodtable', f.name);
  const tables = [...grid.each()].filter((t) => t.tile.kind === 'foodtable');
  assert.equal(tables.length, workhouse.food.length);
  for (const s of [workhouse.start, workhouse.outsideStart]) assert.equal(grid.solid(s.tx, s.ty), false);
});

test('guards on patrol always reach every stop on their route', () => {
  const w = new World(workhouse);
  w.player.hiddenIn = { tx: 11, ty: 1 };
  const seen = new Map(w.guards.map((g) => [g.def.id, new Set<number>()]));
  for (let i = 0; i < 180; i++) {
    run(w, 1);
    for (const g of w.guards) seen.get(g.def.id)!.add(g.routeIndex);
  }
  for (const g of w.guards) assert.equal(seen.get(g.def.id)!.size, g.def.route.length, g.def.id);
});

test('waiting at either starting place is safe', () => {
  for (const outside of [false, true]) {
    const w = new World(workhouse);
    const s = outside ? workhouse.outsideStart : workhouse.start;
    w.player.pos = centre(s.tx, s.ty);
    run(w, 120);
    assert.equal(w.timesCaught, 0);
  }
});

/** Walks towards a spot by the shortest way, taking no care at all. */
function headFor(w: World, to: Vec): { dx: number; dy: number } {
  const path = findPath((x, y) => w.grid.solid(x, y), w.grid.width, w.grid.height, w.player.pos, to);
  const next = path[0];
  return next ? { dx: next.x - w.player.pos.x, dy: next.y - w.player.pos.y } : { dx: 0, dy: 0 };
}

/**
 * Plays the whole level with the same inputs a person has. A careful player
 * ducks into the nearest hiding place when a grown-up comes close, and waits.
 */
function play(careful: boolean, delay: number, limit = 420): World {
  const w = new World(workhouse);
  run(w, delay);
  const hides = [...w.grid.each()].filter((t) => isHidingPlace(t.tile.kind)).map((t) => centre(t.tx, t.ty));
  while (w.phase !== 'won' && w.time < limit) {
    const { pos, hiddenIn } = w.player;
    const threat = Math.min(...w.guards
      .filter((g) => g.mode !== 'asleep')
      .map((g) => dist(g.pos, pos) + (canSee(w.grid, g.pos, g.facing, { range: 9, halfAngle: 0.9 }, pos) ? 0 : 3.5)));
    const chased = w.guards.some((g) => g.mode === 'chase');
    const near = w.interaction();
    if (hiddenIn) {
      w.step({ ...NO_INPUT, interact: threat > 8 }, DT);
      continue;
    }
    const nook = hides.reduce((a, b) => (dist(a, pos) < dist(b, pos) ? a : b));
    const duck = careful && (threat < 6.5 || chased) && dist(nook, pos) < 5;
    const wanted = duck ? near?.kind === 'hide' : near?.kind === 'key' || near?.kind === 'gate';
    w.step({ ...NO_INPUT, ...headFor(w, duck ? nook : objective(w).at), run: chased, interact: wanted }, DT);
  }
  return w;
}

// Setting off at different moments meets the patrols in different places.
const DELAYS = [0, 5, 10, 15, 20, 25, 30, 35];
const report = (runs: World[]): string => runs.map((w) => `${w.phase} ${w.time.toFixed(0)}s caught ${w.timesCaught}`).join('; ');

test('a careful player can always escape, rarely caught', (t) => {
  const runs = DELAYS.map((d) => play(true, d));
  t.diagnostic(report(runs));
  assert.ok(runs.every((w) => w.phase === 'won'), report(runs));
  assert.ok(runs.reduce((sum, w) => sum + w.timesCaught, 0) <= DELAYS.length * 2, report(runs));
});

test('marching straight for the exit usually gets you caught', (t) => {
  const runs = DELAYS.map((d) => play(false, d, 120));
  t.diagnostic(report(runs));
  assert.ok(runs.filter((w) => w.timesCaught > 0).length >= DELAYS.length * 0.75, report(runs));
});

test('every ending has a title', () => {
  for (let caught = 0; caught < 10; caught++) for (let food = 0; food < 6; food++) assert.ok(rankFor(caught, food));
});
