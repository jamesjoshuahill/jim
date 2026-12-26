import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chimney } from '../src/sim/chimney.ts';
import { type Vec, dist, edge } from '../src/sim/geometry.ts';
import { FOOD_FILLS, pace } from '../src/sim/hunger.ts';
import { streets } from '../src/sim/levels/streets.ts';
import { PROPS } from '../src/sim/props.ts';
import { objective, streetRankFor } from '../src/sim/story.ts';
import type { Folk } from '../src/sim/street.ts';
import { type Input, NO_INPUT, World } from '../src/sim/world.ts';
import { DT, climber, run } from './helpers.ts';

const { street } = streets;
assert.ok(street);

test('the ground is small enough for every graphics card', () => {
  assert.ok(streets.map[0]!.length <= 40 && streets.map.length <= 36);
});

test('nobody has to stand or walk inside the furniture', () => {
  const { place } = new World(streets);
  for (const who of [...streets.guards, ...street.folk, ...streets.kids]) {
    for (const p of who.route) assert.ok(place.fits(p, 0.3, false), `${who.id} stops inside something at ${p.x},${p.y}`);
  }
  assert.ok(place.fits(streets.start, 0.3, false));
});

test('the player can get to every person, stall, hiding place and job', () => {
  const w = new World(streets);
  const reach = (what: string, at: Vec, ok: (end: Vec) => boolean): void => {
    const end = w.place.findPath(streets.start, at, 'player').at(-1)!;
    assert.ok(ok(end), `${what} at ${at.x},${at.y}: got to ${end.x},${end.y}`);
  };
  for (const p of w.place.props) if (PROPS[p.kind].hide || p.kind === 'stall') reach(p.kind, p, (end) => edge(p.shape, end).d < 0.6);
  for (const who of [...street.folk, ...streets.kids, ...streets.guards]) for (const p of who.route) reach(who.name, p, (end) => dist(end, p) < 0.3);
  for (const s of w.spots) reach(s.job.title, s.prop, (end) => edge(s.prop.shape, end).d < 0.6);
  for (const s of street.stalls) {
    const counter = w.place.props.find((p) => p.id === s.id)!;
    reach(`the front of ${s.id}`, { x: counter.x, y: counter.y + 0.9 }, (end) => dist(end, { x: counter.x, y: counter.y + 0.9 }) < 0.3);
  }
  const door = w.place.props.find((p) => p.id === 'red-door')!;
  reach('the red door', door, (end) => dist(end, door) < 0.6);
  for (const j of street.jobs) if (j.kind === 'find') reach(j.title, j.at, (end) => dist(end, j.at) < 0.3);
});

test('everyone on a route gets all the way round it', () => {
  const w = new World(streets);
  const people = [...w.guards, ...w.street!.folk, ...w.kids];
  const seen = new Map(people.map((p) => [p, new Set<number>()]));
  for (let i = 0; i < 400; i++) {
    run(w, 0.5);
    for (const p of people) seen.get(p)!.add(p.routeIndex);
  }
  for (const p of people) assert.equal(seen.get(p)!.size, p.def.route.length, p.def.id);
});

test('every job, tip, stall and food is properly joined up', () => {
  const folk = new Set(street.folk.map((f) => f.id));
  for (const j of street.jobs) {
    assert.ok(folk.has(j.giver), j.id);
    if (j.kind === 'deliver') assert.ok(folk.has(j.to), j.to);
    if (j.kind === 'climb') assert.ok(streets.props.some((p) => p.id === j.door), j.door);
    if (j.kind === 'work') assert.ok(new World(streets).spots.some((s) => s.job.id === j.id), j.id);
  }
  const tips = streets.kids.flatMap((k) => (k.role.friend && k.role.favour.kind === 'tips' ? [k.role.favour] : []));
  for (const j of street.jobs) assert.ok(tips.some((t) => t.find[j.id] && t.help[j.id]), `a tip about ${j.id}`);
  for (const f of street.folk) {
    assert.ok(f.lines.length > 0 || street.jobs.some((j) => j.giver === f.id), `${f.id} has something to say`);
    if (f.stall) assert.ok(street.stalls.some((s) => s.id === f.stall));
  }
  for (const food of [street.crust, ...street.stalls.map((s) => s.sells)]) assert.ok(FOOD_FILLS[food], food);
});

test('there are more than enough people who will buy a newspaper', () => {
  const buyers = street.folk.filter((f) => !f.stall && f.paper.buys && f.id !== 'inkpen').length;
  const job = street.jobs.find((j) => j.kind === 'sell');
  assert.ok(job?.kind === 'sell' && buyers >= job.count + 1, `${buyers} buyers`);
});

test('the job in hand comes before chatting to whoever is standing beside it', () => {
  const w = new World(streets);
  w.street!.active = street.jobs.find((j) => j.id === 'boots')!;
  // Between Sir Percy and his boot box, and a little nearer to him.
  w.player.pos = { x: 22.6, y: 30.2 };
  assert.equal(w.interaction()?.kind, 'work');
});

test('every ending has a title', () => {
  for (let caught = 0; caught < 6; caught++) for (let stolen = 0; stolen < 3; stolen++) assert.ok(streetRankFor(caught, stolen));
});

/** Walks a world about with the same keys a person has. */
class Player {
  readonly w = new World(streets);
  private path: Vec[] = [];
  private think = 0;
  private heading: Vec | null = null;

  step(goal: Vec | null, input: Partial<Input> = {}): void {
    const { pos } = this.w.player;
    let move = { dx: 0, dy: 0 };
    if (goal) {
      this.think -= DT;
      if (this.think <= 0 || !this.heading || dist(this.heading, goal) > 0.5) {
        this.think = 0.3;
        this.heading = { ...goal };
        this.path = this.w.place.findPath(pos, goal, 'player');
      }
      while (this.path.length > 1 && dist(this.path[0]!, pos) < 0.08) this.path.shift();
      const to = this.path[0] ?? pos;
      if (dist(to, pos) > 0.05) move = { dx: to.x - pos.x, dy: to.y - pos.y };
    }
    this.w.step({ ...NO_INPUT, ...move, ...input }, DT);
  }
}

const inFront = (f: Folk, d: number): Vec => ({ x: f.pos.x + Math.cos(f.facing) * d, y: f.pos.y + Math.sin(f.facing) * d });

/** Sweeps the chimney, as ChimneyScene does while the street waits. Returns how long it took. */
function sweep(energy: number): number {
  const c = new Chimney(pace(energy));
  const next = climber(c);
  while (!c.out && c.time < 400) c.step(next(), DT);
  assert.ok(c.out);
  return c.time;
}

/** Does every job honestly, asking each person from the front. \`famished\` never eats. */
function honest(delay: number, famished = false, limit = 900): World {
  const p = new Player();
  const { w } = p;
  const s = w.street!;
  run(w, delay);
  const visit = (f: Folk): void => {
    const now = w.interaction();
    const talks = !!now && 'folk' in now && now.folk === f && ['ask', 'sell', 'handOver'].includes(now.kind);
    // Tapping someone on the elbow makes them turn round, so a tap will always do.
    const tap = !!now && 'folk' in now && now.folk === f;
    const close = dist(f.pos, w.player.pos) < 1.2;
    p.step(close ? (talks ? null : inFront(f, 0.9)) : f.pos, { interact: talks || (tap && close) });
  };
  while (w.phase !== 'won' && w.time < limit) {
    if (famished) w.player.energy = 0;
    const { active } = s;
    const goal = objective(w).at;
    const next = s.expecting();
    if (next) visit(next);
    else if (!active) {
      const job = s.def.jobs.find((j) => !s.done.has(j.id));
      if (job) visit(s.folk.find((f) => f.def.id === job.giver)!);
      else {
        const now = w.interaction();
        p.step(goal, { interact: now?.kind === 'hide' && now.prop.kind === 'den' });
      }
    } else if (active.kind === 'sell') {
      const { pos } = w.player;
      visit(s.folk.filter((f) => !f.offeredPaper && !f.stall && f.def.id !== active.giver).reduce((a, b) => (dist(a.pos, pos) < dist(b.pos, pos) ? a : b)));
    } else if (active.kind === 'find') p.step(s.dog!.pos, { interact: w.interaction()?.kind === 'dog' });
    else if (active.kind === 'climb') {
      const ready = w.interaction()?.kind === 'climb';
      p.step(goal, { interact: ready });
      if (ready) s.chimneySwept(sweep(w.player.energy));
    } else {
      const working = w.interaction()?.kind === 'work';
      p.step(working ? null : goal, { hold: working });
    }
  }
  return w;
}

const DELAYS = [0, 7, 14, 21, 28, 35];
const report = (runs: World[]): string => runs.map((w) => `${w.phase} ${w.time.toFixed(0)}s caught ${w.timesCaught}, ${w.street!.done.size} jobs, ${w.street!.timesPinched} pinched`).join('; ');

test('an honest player always finishes, and is never chased', (t) => {
  const runs = DELAYS.map((d) => honest(d));
  t.diagnostic(report(runs));
  assert.ok(runs.every((w) => w.phase === 'won' && w.timesCaught === 0 && w.street!.timesPinched === 0), report(runs));
  assert.ok(runs.every((w) => w.street!.earned === 16), 'and is paid for all of it');
});

test('even a famished player who never eats can finish every job', (t) => {
  const w = honest(0, true);
  t.diagnostic(report([w]));
  assert.equal(w.phase, 'won');
});

/** Goes from pocket to pocket without a thought for who is watching. */
function reckless(delay: number, limit = 180): World {
  const p = new Player();
  const { w } = p;
  const s = w.street!;
  run(w, delay);
  while (w.time < limit) {
    const { pos } = w.player;
    const marks = s.folk.filter((f) => f.pocket > 0 && f.alert === 0);
    if (marks.length === 0) break;
    const mark = marks.reduce((a, b) => (dist(a.pos, pos) < dist(b.pos, pos) ? a : b));
    const now = w.interaction();
    const ready = now?.kind === 'pinch';
    if (s.pinching) p.step(null, { hold: true });
    else p.step(ready && dist(now.folk.pos, pos) < 1.1 ? null : inFront(mark, -0.8), { interact: ready, hold: ready });
  }
  return w;
}

test('a reckless thief is usually caught', (t) => {
  const runs = DELAYS.map((d) => reckless(d));
  t.diagnostic(report(runs));
  assert.ok(runs.filter((w) => w.timesCaught > 0).length > DELAYS.length / 2, report(runs));
  assert.ok(runs.every((w) => w.street!.timesPinched > 0), 'though not before getting something');
});
