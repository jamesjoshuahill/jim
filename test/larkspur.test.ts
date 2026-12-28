import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Vec, dist, edge } from '../src/sim/geometry.ts';
import { type HouseState, NEW_SERVANT } from '../src/sim/house.ts';
import { FOOD_FILLS } from '../src/sim/hunger.ts';
import { house } from '../src/sim/levels/house.ts';
import { PROPS } from '../src/sim/props.ts';
import { World } from '../src/sim/world.ts';
import { run } from './helpers.ts';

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
    const { spoons, clues, pedlar, wakeAt } = house.house;
    for (const at of spoons!.at) reach('spoon', at, (end) => dist(end, at) < 1.2);
    for (const c of clues!) reach(c.id, c, (end) => dist(end, c) < 1.2);
    reach('pedlar', pedlar!, (end) => dist(end, pedlar!) < 1.2);
    reach('bed', wakeAt, (end) => dist(end, wakeAt) < 0.3);
    for (const p of w.place.props) if (p.kind === 'spectacles') reach(p.id!, p, (end) => edge(p.shape, end).d < 0.6);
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

test('his clothes go with his rank, up and down', () => {
  const wears = (rank: number): string => new World(house, onDay(rank)).house!.wears;
  assert.deepEqual(days.map((_, rank) => wears(rank)), ['child', 'hallboy', 'livery', 'suit']);
  // Demoted on a later day, he is back in the lower rank's clothes.
  assert.equal(new World(house, { ...onDay(1), day: 9 }).house!.wears, 'hallboy');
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

test('every rank has a clue to find, in a room it has just been allowed into', () => {
  days.forEach((_, rank) => {
    const w = new World(house, { ...onDay(rank), clues: house.house.clues!.slice(0, rank).map((c) => c.id) });
    assert.deepEqual(house.house.clues!.filter((c) => w.house!.canFind(c)).map((c) => c.id), [house.house.clues![rank]!.id]);
  });
});

test('the spectacles are somewhere different each day, and never in two places', () => {
  const found = new Set<string>();
  for (let day = 4; day < 7; day++) {
    const w = new World(house, { ...NEW_SERVANT, rank: 3, day });
    const here = w.place.props.filter((p) => p.kind === 'spectacles' && w.house!.isHere(p));
    assert.equal(here.length, 1);
    found.add(here[0]!.id!);
  }
  assert.equal(found.size, 3);
  assert.ok(!new World(house).place.props.some((p) => p.kind === 'spectacles' && new World(house).house!.isHere(p)));
});

test('the pet mouse can be bought by the end of the third day on wages alone', () => {
  const mouse = house.house.pedlar!.shop.goods.find((g) => g.id === 'mouse')!;
  assert.ok(mouse.price <= days[0]!.pay + days[1]!.pay);
});

test('every servant has a bed in a room of their own, and nobody can get into one through the wall', () => {
  const { place } = new World(house);
  const beds = place.props.filter((p) => p.kind === 'cot' || (p.kind === 'bed' && p.id));
  assert.deepEqual(beds.map((p) => p.id ?? 'oliver').sort(), ['bert', 'butler', 'cook', 'dilly', 'housekeeper', 'oliver', 'sneed']);
  for (const a of beds) for (const b of beds) if (a !== b) assert.ok(place.walledOff(a, b), `${a.id} can reach ${b.id}`);
  for (const bed of beds) {
    const w = new World(house);
    const end = w.place.findPath(w.player.pos, bed, 'player').at(-1)!;
    w.player.pos = end;
    assert.ok(!w.place.walledOff(end, bed), `${bed.id ?? 'oliver'}: got to ${end.x},${end.y}`);
    if (bed.kind === 'cot') assert.equal(w.interaction()?.kind, 'sleep');
  }
  // In the cook's room, right up against the wall Oliver sleeps behind.
  const w = new World(house);
  w.player.pos = { x: 8.4, y: 2.9 };
  assert.equal(w.interaction(), null);
});

test('Oliver has the smallest room of all', () => {
  // Every room is as wide as the gap between the long walls on either side of it.
  const walls = [1, ...house.props.filter((p) => p.kind === 'partition' && p.h! > 1).map((p) => p.x), 17];
  const widths = walls.slice(1).map((x, i) => x - walls[i]!);
  const mine = walls.findIndex((x) => x > house.house.wakeAt.x) - 1;
  assert.ok(widths.every((w, i) => i === mine || w > widths[mine]!), widths.join(', '));
});
