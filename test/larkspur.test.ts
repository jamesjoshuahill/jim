import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Vec, dist, edge } from '../src/sim/geometry.ts';
import { type HouseState, NEW_SERVANT, type Verdict } from '../src/sim/house.ts';
import { FOOD_FILLS, pace } from '../src/sim/hunger.ts';
import { house } from '../src/sim/levels/house.ts';
import { PROPS } from '../src/sim/props.ts';
import { objective } from '../src/sim/story.ts';
import { Table } from '../src/sim/table.ts';
import { type Input, NO_INPUT, World } from '../src/sim/world.ts';
import { DT, run, setTable } from './helpers.ts';

const { days, rooms } = house.house;
const onDay = (rank: number): HouseState => ({ ...NEW_SERVANT, rank, day: rank + 1 });

test('the ground is small enough for every graphics card', () => {
  assert.ok(house.map[0]!.length <= 40 && house.map.length <= 36);
});

test('nobody has to stand or walk inside the furniture', () => {
  const { place } = new World(house);
  for (const who of [...house.guards, ...house.kids]) {
    for (const p of who.route) assert.ok(place.fits(p, 0.3, false), `${who.id} stops inside something at ${p.x},${p.y}`);
  }
  for (const p of [house.start, house.house.wakeAt, house.house.sentTo]) assert.ok(place.fits(p, 0.3, false), `${p.x},${p.y}`);
});

test('every job, room, hiding place, supper and person can be reached each day', () => {
  days.forEach((day, rank) => {
    const w = new World(house, onDay(rank));
    const reach = (what: string, at: Vec, ok: (end: Vec) => boolean): void => {
      const end = w.place.findPath(w.player.pos, at, 'player').at(-1)!;
      assert.ok(ok(end), `${what} at ${at.x},${at.y}: got to ${end.x},${end.y}`);
    };
    for (const p of w.place.props) if (PROPS[p.kind].hide || p.kind === 'cot') reach(p.kind, p, (end) => edge(p.shape, end).d < 0.6);
    for (const f of house.food) reach(f.name, f, (end) => dist(end, f) < 1.2);
    for (const who of [...house.kids, ...house.guards]) for (const p of who.route) reach(who.name, p, (end) => dist(end, p) < 0.3);
    for (const s of w.spots) reach(s.job.title, s.prop, (end) => edge(s.prop.shape, end).d < 0.6);
    for (const r of rooms) reach(r.name, { x: r.x + r.w / 2, y: r.y + r.h - 0.6 }, (end) => w.house!.roomAt(end) === r);
    for (const id of day.jobs) {
      const job = w.jobs.find((j) => j.id === id);
      assert.ok(job && w.spots.some((s) => s.job === job), `${id} has somewhere to be done`);
      if (job.fetch) assert.ok(w.place.props.some((p) => p.kind === job.fetch!.from && w.house!.mayEnter(p)), `${id} has something to fetch`);
    }
    for (const id of day.rooms) assert.ok(rooms.some((r) => r.id === id), id);
  });
});

test('everything edible fills you up by a known amount', () => {
  const given = house.kids.flatMap((k) => (k.role.friend && k.role.favour.kind === 'food' ? [k.role.favour.food] : []));
  for (const name of [...house.food.map((f) => f.name), ...given]) assert.ok(FOOD_FILLS[name], name);
});

test('everyone on a route gets all the way round it', () => {
  const w = new World(house);
  const people = [...w.guards, ...w.kids];
  const seen = new Map(people.map((p) => [p, new Set<number>()]));
  for (let i = 0; i < 500; i++) {
    run(w, 0.5);
    for (const p of people) seen.get(p)!.add(p.routeIndex);
  }
  for (const p of people) assert.equal(seen.get(p)!.size, p.def.route.length, p.def.id);
});

test('waiting where the day begins is safe', () => {
  for (const rank of days.keys()) {
    const w = new World(house, onDay(rank));
    run(w, 120);
    assert.equal(w.timesCaught, 0);
  }
});

/** Walks a world about with the same keys a person has. */
class Player {
  readonly w: World;
  verdict: Verdict | null = null;
  private path: Vec[] = [];
  private think = 0;
  private heading: Vec | null = null;

  constructor(state: HouseState) {
    this.w = new World(house, state);
  }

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
    for (const e of this.w.step({ ...NO_INPUT, ...move, ...input }, DT)) {
      if (e.type === 'bedtime') this.verdict = e.verdict;
      if (e.type === 'playGame') this.w.wonGame(e.spot, setTable(new Table(e.spot.job.game!, pace(this.w.player.energy))));
    }
  }
}

/** Does as he is told, following the arrow, and goes to bed. */
function dutiful(state: HouseState, delay: number, famished = false, limit = 600): Player {
  const p = new Player(state);
  const { w } = p;
  run(w, delay);
  while (!p.verdict && w.time < limit) {
    if (famished) w.player.energy = 0;
    const now = w.interaction();
    const { at } = objective(w);
    const here = now && 'at' in now && now.at === at;
    if (here && now.kind === 'work') p.step(null, { hold: true });
    else p.step(here ? null : at, { interact: !!here });
  }
  return p;
}

const DELAYS = [0, 7, 14, 21, 28, 35];
const report = (runs: Player[]): string => runs.map(({ w, verdict }) => `${verdict ? (verdict.good ? 'good' : 'bad') : 'unfinished'} ${w.time.toFixed(0)}s, ${w.house!.marks.length} marks`).join('; ');

test('someone who does as he is told is promoted every day', (t) => {
  for (const delay of DELAYS) {
    let state = NEW_SERVANT;
    for (const rank of days.keys()) {
      assert.equal(state.rank, rank);
      const p = dutiful(state, delay);
      t.diagnostic(`day ${rank + 1}: ${report([p])}`);
      assert.ok(p.verdict?.good, report([p]));
      assert.equal(p.w.timesCaught, 0);
      state = p.verdict.next;
    }
    assert.equal(state.coins, days.reduce((sum, d) => sum + d.pay, 0));
  }
});

test('even a famished servant who never eats can finish every day', (t) => {
  for (const rank of days.keys()) {
    const p = dutiful(onDay(rank), 0, true);
    t.diagnostic(report([p]));
    assert.ok(p.verdict?.good);
  }
});

/** After every cake in the house, whoever is watching, and never mind the jobs until they are gone. */
function reckless(state: HouseState, delay: number, limit = 400): Player {
  const p = new Player(state);
  const { w } = p;
  run(w, delay);
  while (!p.verdict && w.time < limit) {
    const { pos } = w.player;
    const next = w.foodLeft.reduce<Vec | null>((a, b) => (a && dist(a, pos) < dist(b, pos) ? a : b), null);
    // With nothing left to pinch he goes for a poke about upstairs.
    const goal = next ?? { x: 10, y: 11.4 };
    p.step(goal, { interact: w.interaction()?.kind === 'food' });
  }
  return p;
}

test('a reckless servant is usually sent to bed in disgrace', (t) => {
  for (const rank of days.keys()) {
    const runs = DELAYS.map((d) => reckless(onDay(rank), d));
    t.diagnostic(report(runs));
    assert.ok(runs.filter((p) => p.verdict && !p.verdict.good).length > DELAYS.length / 2, report(runs));
  }
});
