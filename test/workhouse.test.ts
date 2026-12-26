import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Vec, dist, edge } from '../src/sim/geometry.ts';
import { workhouse } from '../src/sim/levels/workhouse.ts';
import { FOOD_FILLS } from '../src/sim/hunger.ts';
import { PROPS } from '../src/sim/props.ts';
import { objective, rankFor } from '../src/sim/story.ts';
import { NO_INPUT, World } from '../src/sim/world.ts';
import { DT, run } from './helpers.ts';

test('nobody has to stand or walk inside the furniture', () => {
  const { place } = new World(workhouse);
  for (const g of workhouse.guards) {
    for (const p of [...g.route, ...(g.worriedRoute ?? [])]) assert.ok(place.fits(p, 0.3, false), `${g.id} stops inside something at ${p.x},${p.y}`);
  }
  for (const k of workhouse.kids.filter((k) => k.route.length > 1)) {
    for (const p of k.route) assert.ok(place.fits(p, 0.3, false), `${k.id} stops inside something at ${p.x},${p.y}`);
  }
  for (const s of [workhouse.start, workhouse.outsideStart]) assert.ok(place.fits(s, 0.3, false));
});

test('the player can get to every hiding place, supper, friend and door', () => {
  const w = new World(workhouse);
  w.place.gateOpen = true;
  const reach = (what: string, at: Vec, ok: (end: Vec) => boolean): void => {
    const end = w.place.findPath(workhouse.start, at, 'player').at(-1)!;
    assert.ok(ok(end), `${what} at ${at.x},${at.y}: got to ${end.x},${end.y}`);
  };
  for (const p of w.place.props) if (PROPS[p.kind].hide) reach(p.kind, p, (end) => edge(p.shape, end).d < 0.6);
  for (const f of workhouse.food) reach(f.name, f, (end) => dist(end, f) < 1.2);
  for (const k of workhouse.kids) for (const p of k.route) reach(k.name, p, (end) => dist(end, p) < 1.2);
  for (const s of workhouse.signs.slice(0, -1)) reach(s.text, { x: s.x, y: s.y + 0.5 }, (end) => dist(end, { x: s.x, y: s.y + 0.5 }) < 0.3);
  for (const s of w.spots) reach(s.job.title, s.prop, (end) => edge(s.prop.shape, end).d < 0.6);
  reach('exit', w.place.middleOf('exit'), (end) => dist(end, w.place.middleOf('exit')) < 0.3);
});

test('guards on patrol always reach every stop on their route', () => {
  const w = new World(workhouse);
  w.player.hiddenIn = w.place.props.find((p) => p.kind === 'bed')!;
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
    w.player.pos = { ...s };
    run(w, 120);
    assert.equal(w.timesCaught, 0);
  }
});

/**
 * Plays the whole level with the same inputs a person has. A careful player
 * ducks into the nearest hiding place when a grown-up comes close, and waits.
 */
function play(careful: boolean, delay: number, limit = 420): World {
  const w = new World(workhouse);
  run(w, delay);
  const hides = w.place.props.filter((p) => PROPS[p.kind].hide);
  let path: Vec[] = [];
  let think = 0;
  let heading: Vec | null = null;
  while (w.phase !== 'won' && w.time < limit) {
    const { pos, hiddenIn } = w.player;
    const threat = Math.min(...w.guards.filter((g) => g.mode !== 'asleep').map((g) =>
      dist(g.pos, pos) + (Math.cos(Math.atan2(pos.y - g.pos.y, pos.x - g.pos.x) - g.facing) > 0.6 && w.place.clearView(g.pos, pos) ? 0 : 3.5)));
    const chased = w.guards.some((g) => g.mode === 'chase');
    const near = w.interaction();
    if (hiddenIn) {
      w.step({ ...NO_INPUT, interact: threat > 8 }, DT);
      continue;
    }
    const nook = hides.reduce((a, b) => (dist(a, pos) < dist(b, pos) ? a : b));
    const duck = careful && (threat < 6.5 || chased) && dist(nook, pos) < 5;
    const goal = duck ? nook : objective(w).at!;
    think -= DT;
    if (think <= 0 || heading !== goal && duck) {
      think = 0.25;
      heading = goal;
      path = w.place.findPath(pos, goal, 'player');
    }
    while (path.length > 1 && dist(path[0]!, pos) < 0.08) path.shift();
    const to = path[0] ?? pos;
    const wanted = duck ? near?.kind === 'hide' : near?.kind === 'key' || near?.kind === 'gate';
    w.step({ ...NO_INPUT, dx: to.x - pos.x, dy: to.y - pos.y, run: chased, interact: wanted }, DT);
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
  assert.ok(runs.filter((w) => w.timesCaught > 0).length > DELAYS.length / 2, report(runs));
});

test('everything edible fills you up by a known amount', () => {
  const bread = workhouse.kids.flatMap((k) => (k.role.friend && k.role.favour.kind === 'food' ? [k.role.favour.food] : []));
  for (const name of [...workhouse.food.map((f) => f.name), ...workhouse.jobs.map((j) => j.pay), workhouse.allJobsPay, ...bread]) assert.ok(FOOD_FILLS[name], name);
});

test('every ending has a title', () => {
  for (let caught = 0; caught < 10; caught++) for (let food = 0; food < 6; food++) assert.ok(rankFor(caught, food));
});
