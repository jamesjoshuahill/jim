import assert from 'node:assert/strict';
import { test } from 'node:test';
import { World } from '../src/sim/world.ts';
import { DT, guardDef, kidDef, level, run, types } from './helpers.ts';

const open = ['##########', '#........#', '#........#', '#........#', '##########'];

test('walls stop the player', () => {
  const w = new World(level(open));
  run(w, 10, { dx: 1 });
  assert.ok(w.player.pos.x < 9 && w.player.pos.x > 8.5);
});

test('the player is nudged through a doorway when clipping its corner', () => {
  const w = new World(level(['#####', '#...#', '##.##', '#...#', '#####']));
  w.player.pos = { x: 2.25, y: 1.5 };
  run(w, 3, { dy: 1 });
  assert.ok(w.player.pos.y > 3);
});

test('a guard who sees the player chases, catches and sends them back with their loot', () => {
  const w = new World(level(open, { start: { x: 6.5, y: 1.5 }, guards: [guardDef()] }));
  w.player.food.push('pie');
  w.player.hasKey = true;
  const events = types(run(w, 6));
  assert.ok(events.indexOf('noticed') < events.indexOf('spotted'));
  assert.ok(events.indexOf('spotted') < events.indexOf('caught'));
  assert.equal(w.timesCaught, 1);
  run(w, 4);
  assert.deepEqual(w.player.food, ['pie']);
  assert.equal(w.player.hasKey, true);
});

test('the player is not seen from behind or through walls', () => {
  const behind = new World(level(open, { start: { x: 1.5, y: 3.5 }, guards: [guardDef({ route: [{ x: 5.5, y: 1.5, wait: 1e9, face: 0 }] })] }));
  assert.deepEqual(run(behind, 5), []);
  const walled = new World(level(['#######', '#..#..#', '#######'], { start: { x: 5.5, y: 1.5 }, guards: [guardDef()] }));
  assert.deepEqual(run(walled, 5), []);
});

test('hiding unseen is safe, hiding in plain view is not', () => {
  const map = ['##########', '#........#', '##########'];
  const props = [{ kind: 'barrel' as const, x: 7.5, y: 1.5 }];
  const make = () => new World(level(map, { props, start: { x: 6.5, y: 1.5 }, guards: [guardDef()] }));
  const safe = make();
  run(safe, 0.1, { interact: true });
  assert.ok(safe.player.hiddenIn);
  assert.ok(!types(run(safe, 8)).includes('caught'));

  const silly = make();
  while (silly.guards[0]!.mode !== 'chase') run(silly, DT);
  run(silly, DT, { interact: true });
  assert.ok(silly.player.hiddenIn);
  assert.ok(types(run(silly, 5)).includes('caught'));
});

test('running is heard, walking is not', () => {
  const guards = [guardDef({ sleeper: true, route: [{ x: 4.5, y: 3.5 }] })];
  const quiet = new World(level(open, { guards }));
  assert.deepEqual(run(quiet, 1, { dx: 1 }), []);
  const loud = new World(level(open, { guards }));
  assert.ok(types(run(loud, 0.5, { dx: 1, run: true })).includes('wokeUp'));
});

test('a sleeper goes back to bed after a disturbance', () => {
  const w = new World(level(['#########', '#...#...#', '#.......#', '#########'], {
    guards: [guardDef({ sleeper: true, route: [{ x: 7.5, y: 1.5 }] })],
  }));
  w.player.pos = { x: 5.5, y: 1.5 };
  run(w, DT, { raspberry: true });
  assert.equal(w.guards[0]!.mode, 'investigate');
  w.player.pos = { x: 1.5, y: 1.5 };
  assert.ok(types(run(w, 15)).includes('dozedOff'));
});

test('thrown food lures a guard, who stops to eat it', () => {
  const w = new World(level(open, { start: { x: 4.5, y: 3.5 }, guards: [guardDef({ route: [{ x: 1.5, y: 1.5, wait: 1e9, face: -Math.PI / 2 }] })] }));
  w.player.food.push('pie');
  w.player.facing = 0;
  assert.ok(types(run(w, DT, { throwFood: true })).includes('threw'));
  assert.deepEqual(w.player.food, []);
  // The thrower steps out of the way of the hungry grown-up.
  w.player.pos = { x: 1.5, y: 3.5 };
  assert.ok(types(run(w, 5)).includes('munching'));
  assert.equal(w.dropped.length, 0);
  // Too busy eating to notice someone strolling past in plain view.
  const guard = w.guards[0]!;
  w.player.pos = { x: guard.pos.x - 2, y: guard.pos.y };
  guard.facing = Math.PI;
  assert.equal(w.sees(guard), false);
});

test('throwing against a wall drops the food somewhere it can be picked up', () => {
  const w = new World(level(open));
  w.player.food.push('pie');
  w.player.facing = Math.PI;
  run(w, DT, { throwFood: true });
  assert.equal(w.interaction()?.kind, 'dropped');
  run(w, DT, { interact: true });
  assert.deepEqual(w.player.food, ['pie']);
});

test('the bell calls everyone who listens for it, and needs a rest afterwards', () => {
  const w = new World(level(['##########', '#........#', '#........#', '##########'], {
    start: { x: 2.5, y: 1.5 },
    props: [{ kind: 'bell', x: 1.6, y: 1.5 }],
    guards: [
      guardDef({ id: 'a', route: [{ x: 8.5, y: 2.5, wait: 1e9, face: 0 }] }),
      guardDef({ id: 'b', route: [{ x: 8.5, y: 1.5, wait: 1e9, face: 0 }], staff: false }),
    ],
  }));
  run(w, DT, { interact: true });
  assert.deepEqual(w.guards.map((g) => g.mode), ['investigate', 'patrol']);
  assert.equal(w.interaction(), null);
});

test('the gate needs the key, and guards never go through it', () => {
  const w = new World(level(['#######', '#..G..#', '#######'], { start: { x: 2.5, y: 1.5 }, guards: [] }));
  assert.deepEqual(types(run(w, DT, { interact: true })), ['gateLocked']);
  w.player.hasKey = true;
  assert.deepEqual(types(run(w, DT, { interact: true })), ['gateOpened']);
  const far = { x: 5.5, y: 1.5 };
  assert.deepEqual(w.place.findPath(w.player.pos, far, 'player').at(-1), far);
  assert.ok(w.place.findPath(w.player.pos, far, 'guards').at(-1)!.x < 3);
});

const bully = kidDef({
  id: 'bully',
  look: 'bully',
  route: [{ x: 5.5, y: 1.5, face: Math.PI }],
  role: { friend: false, cone: { range: 5, halfAngle: 0.5 } },
});
const long = ['################', '#..............#', '#..............#', '################'];
const away = guardDef({ route: [{ x: 13.5, y: 1.5, wait: 1e9, face: 0 }] });

test('the bully runs to the staff, who come to where he saw you', () => {
  const w = new World(level(long, { start: { x: 2, y: 1.5 }, guards: [away], kids: [bully] }));
  const events = types(run(w, 9));
  assert.ok(events.includes('bullySaw'));
  assert.ok(events.indexOf('bullySaw') < events.indexOf('bullyTold'));
  assert.ok(w.guards[0]!.pos.x < 13);
});

test('a bribe stops the bully, even on his way to tell', () => {
  const w = new World(level(long, { start: { x: 2, y: 1.5 }, guards: [away], kids: [bully] }));
  w.player.food.push('pie');
  while (w.kids[0]!.mode !== 'telling') run(w, DT);
  w.player.pos = { ...w.kids[0]!.pos };
  assert.equal(w.interaction()?.kind, 'bribe');
  assert.ok(types(run(w, DT, { interact: true })).includes('bribed'));
  assert.deepEqual(w.player.food, []);
  w.player.pos = { x: 2, y: 1.5 };
  assert.ok(!types(run(w, 20)).includes('bullyTold'));
});

test('friends never tell, and do their favours', () => {
  const talk = (favour: Parameters<typeof kidDef>[0] & object) => {
    const w = new World(level(long, { start: { x: 2, y: 1.5 }, guards: [guardDef({ route: [{ x: 8, y: 1.5, wait: 1e9, face: 0 }] })], kids: [kidDef(favour)] }));
    return { w, events: types(run(w, 3, { interact: true })) };
  };
  const giver = talk({ role: { friend: true, favour: { kind: 'food', food: 'bread' } } });
  assert.deepEqual(giver.w.player.food, ['bread']);
  run(giver.w, DT, { interact: true });
  assert.deepEqual(giver.w.player.food, ['bread'], 'only once');
  const noisy = talk({ role: { friend: true, favour: { kind: 'racket', shout: 'Oops!' } } });
  assert.ok(noisy.events.includes('racket') && noisy.events.includes('heard'));
});

test('a lookout warns the player when their guard comes near', () => {
  const w = new World(level(long, {
    guards: [guardDef({ id: 'matron', route: [{ x: 5, y: 1.5, wait: 1e9, face: 0 }] })],
    kids: [kidDef({ warnsAbout: 'matron' })],
  }));
  assert.ok(types(run(w, 1)).includes('warned'));
});
