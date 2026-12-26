import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pace } from '../src/sim/hunger.ts';
import type { JobDef } from '../src/sim/level.ts';
import { type GameEvent, TUNING, World } from '../src/sim/world.ts';
import { DT, guardDef, kidDef, level, run, types } from './helpers.ts';

const hall = ['############', '#..........#', '#..........#', '#..........#', '#####GG#####', '#----------#', '############'];
const watcher = (staff: boolean) => guardDef({ staff, route: [{ x: 1.5, y: 1.5, wait: 1e9, face: 0 }] });
const caught = (events: GameEvent[]) => events.find((e) => e.type === 'caught');

test('being caught by the staff costs the key, a supper and some energy', () => {
  const w = new World(level(hall, {
    start: { x: 5, y: 1.5 },
    guards: [watcher(true)],
    food: [{ x: 9, y: 3, name: 'pork pie' }, { x: 10, y: 3, name: 'jam tart' }],
  }));
  w.player.hasKey = true;
  w.place.gateOpen = true;
  const events: GameEvent[] = [];
  while (w.phase === 'playing') events.push(...run(w, DT));
  const e = caught(events);
  assert.ok(e?.type === 'caught' && e.punishment?.lostKey && e.punishment.lockedAway?.name === 'pork pie');
  assert.equal(w.player.hasKey, false);
  assert.equal(w.place.gateOpen, false);
  assert.deepEqual(w.foodLeft.map((f) => f.name), ['jam tart']);
  assert.ok(w.player.energy <= TUNING.energyAtStart - TUNING.caneCosts);
});

test('the constable only marches you back to the gate', () => {
  const w = new World(level(hall, { start: { x: 5, y: 1.5 }, outsideStart: { x: 9, y: 5.5 }, guards: [watcher(false)] }));
  w.player.hasKey = true;
  w.outside = true;
  w.player.energy = 5;
  while (w.phase === 'playing') run(w, DT);
  run(w, TUNING.caughtTime + 0.1);
  assert.equal(w.player.hasKey, true);
  assert.ok(w.player.energy > 40, 'he shares his sandwich');
  assert.deepEqual(w.player.pos, { x: 9, y: 5.5 });
});

test('hunger slows you down and eating puts it right', () => {
  assert.ok(pace(0) < pace(30) && pace(30) < pace(60) && pace(60) < pace(100));
  const far = (energy: number): number => {
    const w = new World(level(hall));
    w.player.energy = energy;
    run(w, 1, { dx: 1 });
    return w.player.pos.x;
  };
  assert.ok(far(5) < far(90) - 0.5);
  const w = new World(level(hall));
  w.player.energy = 20;
  w.player.food.push('pork pie');
  assert.deepEqual(types(run(w, DT, { eat: true })), ['ate']);
  assert.ok(w.player.energy > 60);
  assert.deepEqual(types(run(w, DT, { eat: true })), ['emptyPockets']);
  w.player.energy = 99;
  w.player.food.push('jam tart');
  assert.deepEqual(types(run(w, DT, { eat: true })), ['full']);
  assert.equal(w.player.food.length, 1);
});

const scrub: JobDef = { id: 'scrub', title: 'Scrub', verb: 'scrub', at: 'stain', seconds: 2, pose: 'scrub', pay: 'heel of bread' };

test('work takes holding the key, pays in food, and the staff approve of it', () => {
  const w = new World(level(hall, { start: { x: 5, y: 1.5 }, props: [{ kind: 'stain', x: 5.5, y: 1.5 }], jobs: [scrub], guards: [watcher(true)] }));
  run(w, 4, { interact: true });
  assert.equal(w.spots[0]!.progress, 0);
  assert.equal(w.guards[0]!.suspicion, 0, 'safe beside a chore, even without holding the key');
  const seen = types(run(w, 2 + TUNING.safeAfterChore - 0.5, { hold: true }));
  assert.ok(!seen.includes('noticed'), 'time to walk away afterwards');
  const later = types(run(w, 3));
  assert.ok(seen.includes('nags') && seen.includes('jobDone') && seen.includes('allJobsDone'));
  assert.deepEqual(w.player.food, ['heel of bread', 'pudding']);
  assert.ok(later.includes('spotted'), 'but not for ever');
});

test('a loom is mended from beside it, in the open', () => {
  const mend: JobDef = { ...scrub, id: 'mend', at: 'loom', pose: 'mend' };
  const w = new World(level(hall, { start: { x: 5, y: 3.2 }, props: [{ kind: 'loom', x: 5, y: 2 }], jobs: [mend] }));
  assert.equal(w.interaction()?.kind, 'work');
  assert.ok(types(run(w, 3, { interact: true, hold: true })).includes('jobDone'));
  assert.equal(w.player.hiddenIn, null);
});

test('stealing in plain view means a chase, whatever you are carrying', () => {
  const steal = (face: number) => {
    const cook = guardDef({ route: [{ x: 2, y: 1.5, wait: 1e9, face }] });
    const w = new World(level(hall, { start: { x: 6, y: 1.5 }, guards: [cook], food: [{ x: 6, y: 2.2, name: 'pork pie' }] }));
    w.player.carrying = 'firewood';
    assert.ok(!types(run(w, 2)).includes('noticed'));
    return types(run(w, DT, { interact: true }));
  };
  assert.deepEqual(steal(0), ['gotFood', 'thief']);
  assert.deepEqual(steal(Math.PI), ['gotFood'], 'nobody saw');
});

test('taking the key wakes its keeper, who then paces about until it is back', () => {
  const keeper = guardDef({ sleeper: true, route: [{ x: 10, y: 3.5 }], worriedRoute: [{ x: 8, y: 3.5, face: Math.PI }, { x: 10.5, y: 1.5, face: 0 }] });
  const w = new World(level(hall, { start: { x: 2, y: 2 }, props: [{ kind: 'keyhook', x: 2, y: 1.2 }], guards: [keeper] }));
  run(w, 2);
  assert.equal(w.guards[0]!.mode, 'asleep');
  assert.deepEqual(types(run(w, DT, { interact: true })), ['gotKey', 'wokeUp']);
  assert.equal(w.sees(w.guards[0]!), false, 'a moment to slip away');
  w.player.pos = { x: 5, y: 5.5 };
  const seen = types(run(w, 12));
  assert.ok(seen.includes('missesKey') && !seen.includes('dozedOff'));
});

test('grown-ups tell a working child to hurry up, again and again', () => {
  const w = new World(level(hall, { start: { x: 5, y: 1.5 }, props: [{ kind: 'stain', x: 5.5, y: 1.5 }], jobs: [{ ...scrub, seconds: 60 }], guards: [watcher(true)] }));
  const nags = run(w, 12, { hold: true }).filter((e) => e.type === 'nags');
  assert.ok(nags.length >= 2 && nags.every((e) => e.about === 'work'));
  assert.ok(run(w, 6).some((e) => e.type === 'nags' && e.about === 'idle'), 'and louder when they stop');
});

test('firewood has to be fetched before the fire can be stoked', () => {
  const stoke: JobDef = { ...scrub, id: 'wood', at: 'range', fetch: { from: 'woodpile', what: 'firewood', hint: '' } };
  const w = new World(level(hall, { start: { x: 3, y: 2.2 }, props: [{ kind: 'range', x: 3, y: 1.4 }, { kind: 'woodpile', x: 8.5, y: 1.4 }], jobs: [stoke] }));
  assert.equal(w.interaction(), null);
  w.player.pos = { x: 8.5, y: 2.2 };
  assert.deepEqual(types(run(w, DT, { interact: true })), ['fetched']);
  w.player.pos = { x: 3, y: 2.2 };
  assert.ok(types(run(w, 3, { hold: true })).includes('jobDone'));
  assert.equal(w.player.carrying, null);
});

test('fetching something is a good excuse, except where it has no business being', () => {
  const stroll = (offLimits: { x: number; y: number; w: number; h: number }[]) => {
    const w = new World(level(hall, { start: { x: 5, y: 1.5 }, guards: [watcher(true)], offLimits }));
    w.player.carrying = 'firewood';
    return types(run(w, 6));
  };
  assert.ok(!stroll([]).includes('noticed'));
  assert.ok(stroll([{ x: 4, y: 1, w: 3, h: 3 }]).includes('spotted'));
});

test('a chore does not save anyone who is already being chased', () => {
  const w = new World(level(hall, { start: { x: 7, y: 1.5 }, props: [{ kind: 'stain', x: 7, y: 3 }], jobs: [scrub], guards: [watcher(true)] }));
  while (w.guards[0]!.mode !== 'chase') run(w, DT);
  w.player.pos = { x: 7, y: 2.6 };
  assert.ok(types(run(w, 5, { hold: true })).includes('caught'));
});

test('running with firewood gets you told off, not followed about', () => {
  const w = new World(level(hall, { start: { x: 6, y: 2.5 }, guards: [guardDef({ route: [{ x: 3, y: 1.5, wait: 1e9, face: 0 }] })] }));
  w.player.carrying = 'firewood';
  const events = [...run(w, 1, { dx: 1, run: true }), ...run(w, 0.8, { dx: -1, run: true })];
  assert.ok(!types(events).includes('heard'), 'nobody comes after a child who is hard at work');
  assert.ok(events.some((e) => e.type === 'nags' && e.about === 'running'));
});

test('noises made on purpose still bring people, chores or not', () => {
  const w = new World(level(hall, { start: { x: 6, y: 2.5 }, guards: [guardDef({ route: [{ x: 3, y: 1.5, wait: 1e9, face: Math.PI }] })] }));
  w.player.carrying = 'firewood';
  assert.ok(types(run(w, DT, { raspberry: true })).includes('heard'));
});

test('safety fades over the few seconds after a chore', () => {
  const w = new World(level(hall, { start: { x: 5, y: 1.5 }, props: [{ kind: 'stain', x: 5.5, y: 1.5 }], jobs: [scrub] }));
  while (!w.spots[0]!.done) run(w, DT, { hold: true });
  const early = w.safeness;
  run(w, TUNING.safeAfterChore / 2);
  assert.ok(early > 0.9 && w.safeness > 0.4 && w.safeness < 0.6);
  run(w, TUNING.safeAfterChore / 2 + 0.1);
  assert.equal(w.safe, false);
});

test('the bully sneers at anyone carrying something, but does not tell', () => {
  const bully = kidDef({ look: 'bully', route: [{ x: 7, y: 1.5, face: Math.PI }], role: { friend: false, cone: { range: 4, halfAngle: 0.5 } }, sneers: ['Ha!'] });
  const w = new World(level(hall, { start: { x: 5, y: 1.5 }, kids: [bully] }));
  assert.ok(!types(run(w, 0.2)).includes('sneers'));
  w.player.carrying = 'pail of water';
  const seen = types(run(w, 4));
  assert.equal(seen.filter((t) => t === 'sneers').length, 1);
  assert.ok(!seen.includes('bullySaw'));
});

test('the cook has something to say when a chore for her kitchen is done', () => {
  const stoke: JobDef = { ...scrub, at: 'range', fetch: { from: 'woodpile', what: 'firewood', hint: '' }, afterwards: { guard: 'cook', lines: ['Hands off!'] } };
  const cook = guardDef({ id: 'cook', route: [{ x: 9, y: 1.5, wait: 1e9, face: 0 }] });
  const w = new World(level(hall, { start: { x: 3, y: 2.2 }, props: [{ kind: 'range', x: 3, y: 1.4 }], jobs: [stoke], guards: [cook] }));
  w.player.carrying = 'firewood';
  assert.ok(run(w, 3, { hold: true }).some((e) => e.type === 'remarks' && e.line === 'Hands off!'));
});
