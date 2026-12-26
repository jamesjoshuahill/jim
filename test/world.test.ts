import assert from 'node:assert/strict';
import { test } from 'node:test';
import { World } from '../src/sim/world.ts';
import { DT, guardDef, level, run, types } from './helpers.ts';

const open = ['##########', '#........#', '#........#', '#........#', '##########'];

test('walls stop the player', () => {
  const w = new World(level(open));
  run(w, 10, { dx: 1 });
  assert.ok(w.player.pos.x < 9 && w.player.pos.x > 8.5);
});

test('the player is nudged through a doorway when clipping its corner', () => {
  const w = new World(level(['#####', '#...#', '##.##', '#...#', '#####']));
  w.player.pos = { x: 2.2, y: 1.5 };
  run(w, 2, { dy: 1 });
  assert.ok(w.player.pos.y > 3);
});

test('a guard who sees the player chases, catches and sends them back with their loot', () => {
  const w = new World(level(open, { start: { tx: 6, ty: 1 }, guards: [guardDef()] }));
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
  const behind = new World(level(open, { start: { tx: 1, ty: 3 }, guards: [guardDef({ route: [{ tx: 5, ty: 1, wait: 1e9, face: 0 }] })] }));
  assert.deepEqual(run(behind, 5), []);
  const walled = new World(level(['#######', '#..#..#', '#######'], { start: { tx: 5, ty: 1 }, guards: [guardDef()] }));
  assert.deepEqual(run(walled, 5), []);
});

test('hiding unseen is safe, hiding in plain view is not', () => {
  const map = ['##########', '#......O.#', '##########'];
  const make = () => new World(level(map, { start: { tx: 6, ty: 1 }, guards: [guardDef()] }));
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
  const guards = [guardDef({ sleeper: true, route: [{ tx: 4, ty: 3 }] })];
  const quiet = new World(level(open, { guards }));
  assert.deepEqual(run(quiet, 1, { dx: 1 }), []);
  const loud = new World(level(open, { guards }));
  assert.ok(types(run(loud, 0.5, { dx: 1, run: true })).includes('wokeUp'));
});

test('a sleeper goes back to bed after a disturbance', () => {
  const w = new World(level(['#########', '#...#...#', '#.......#', '#########'], {
    guards: [guardDef({ sleeper: true, route: [{ tx: 7, ty: 1 }] })],
  }));
  w.player.pos = { x: 5.5, y: 1.5 };
  run(w, DT, { raspberry: true });
  assert.equal(w.guards[0]!.mode, 'investigate');
  w.player.pos = { x: 1.5, y: 1.5 };
  assert.ok(types(run(w, 15)).includes('dozedOff'));
});

test('thrown food lures a guard, who stops to eat it', () => {
  const w = new World(level(open, { start: { tx: 4, ty: 3 }, guards: [guardDef({ route: [{ tx: 1, ty: 1, wait: 1e9, face: -Math.PI / 2 }] })] }));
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
  const w = new World(level(['##########', '#R.......#', '#........#', '##########'], {
    start: { tx: 2, ty: 1 },
    guards: [
      guardDef({ id: 'a', route: [{ tx: 8, ty: 2, wait: 1e9, face: 0 }] }),
      guardDef({ id: 'b', route: [{ tx: 8, ty: 1, wait: 1e9, face: 0 }], hearsBell: false }),
    ],
  }));
  run(w, DT, { interact: true });
  assert.deepEqual(w.guards.map((g) => g.mode), ['investigate', 'patrol']);
  assert.equal(w.interaction(), null);
});

test('the gate needs the key, and guards never go through it', () => {
  const w = new World(level(['#######', '#..G..#', '#######'], { start: { tx: 2, ty: 1 }, guards: [] }));
  assert.deepEqual(types(run(w, DT, { interact: true })), ['gateLocked']);
  w.player.hasKey = true;
  assert.deepEqual(types(run(w, DT, { interact: true })), ['gateOpened']);
  assert.equal(w.grid.solid(3, 1), false);
  assert.equal(w.grid.solidForGuards(3, 1), true);
});
