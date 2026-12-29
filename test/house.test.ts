import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type HouseState, NEW_SERVANT, SLIPPERS, TOO_MANY_MARKS, type Verdict, readState } from '../src/sim/house.ts';
import type { HouseDef, LevelDef } from '../src/sim/level.ts';
import { objective, verdictWords } from '../src/sim/story.ts';
import { type GameEvent, World } from '../src/sim/world.ts';
import { guardDef, kidDef, level, run, types } from './helpers.ts';

// Jim's room on the left, and one he may not enter on the right, with an open doorway between.
const map = [
  '################',
  '#......#.......#',
  '#..............#',
  '#......#.......#',
  '################',
];

const def: HouseDef = {
  ranks: ['Bottom', 'Middle', 'Top'],
  days: [
    { jobs: ['scrub'], rooms: ['mine'], pay: 2, hello: 'Hello' },
    { jobs: ['scrub', 'stir'], rooms: ['mine', 'theirs'], pay: 3, hello: 'Hello' },
  ],
  rooms: [
    { id: 'mine', name: 'my room', x: 1, y: 1, w: 6, h: 3 },
    { id: 'theirs', name: 'their room', x: 8, y: 1, w: 7, h: 3 },
  ],
  wakeAt: { x: 3, y: 2.5 },
  sentTo: { x: 5, y: 2.5 },
};

const larder = (over: Partial<LevelDef> = {}): LevelDef => level(map, {
  start: { x: 4, y: 2.5 },
  props: [
    { kind: 'cot', x: 1.6, y: 2 },
    { kind: 'stain', x: 5, y: 3.4 },
    { kind: 'cauldron', x: 14, y: 1.6 },
  ],
  jobs: [
    { id: 'scrub', title: 'Scrub', verb: 'scrub', at: 'stain', seconds: 1, pose: 'scrub' },
    { id: 'stir', title: 'Stir', verb: 'stir', at: 'cauldron', seconds: 1, pose: 'wash' },
  ],
  house: def,
  ...over,
});

const watcher = guardDef({ route: [{ x: 13.5, y: 2.5, wait: 1e9, face: Math.PI }], cone: { range: 12, halfAngle: 0.6 } });
const verdictIn = (events: GameEvent[]): Verdict => {
  const bed = events.find((e) => e.type === 'bedtime');
  assert.ok(bed?.type === 'bedtime');
  return bed.verdict;
};

/** Lets the watcher catch Jim in the room he may not enter. */
function getCaught(w: World): GameEvent[] {
  w.player.pos = { x: 10, y: 2.5 };
  const events: GameEvent[] = [];
  for (let i = 0; i < 30 && !events.some((e) => e.type === 'caught'); i++) events.push(...run(w, 0.5));
  events.push(...run(w, 5.5));
  return events;
}

function doJobs(w: World): void {
  for (const s of w.spots) {
    w.player.pos = s.prop.kind === 'stain' ? { x: 5, y: 2.9 } : { x: 13.2, y: 2 };
    run(w, 1.5, { hold: true });
    assert.ok(s.done, s.job.id);
  }
}

const sleep = (w: World): GameEvent[] => {
  w.player.pos = { x: 2.5, y: 2 };
  return run(w, 0.1, { interact: true });
};

test('nobody minds Jim where he is allowed', () => {
  const w = new World(larder({ guards: [watcher] }));
  const events = run(w, 20);
  assert.ok(!types(events).includes('noticed'));
  assert.equal(w.timesCaught, 0);
});

test('a room above his rank is another matter', () => {
  const w = new World(larder({ guards: [watcher] }));
  const events = getCaught(w);
  assert.ok(types(events).includes('trespass'));
  const caught = events.find((e) => e.type === 'caught');
  assert.ok(caught?.type === 'caught');
  assert.deepEqual(caught.scolding, { mark: { why: 'trespassing', where: 'their room', by: 'Test Guard' }, marks: 1, lost: [], kept: null, toBed: false });
  assert.deepEqual(w.player.pos, def.sentTo);
});

test('the same room is safe once he has been promoted', () => {
  const w = new World(larder({ guards: [watcher] }), { ...NEW_SERVANT, rank: 1, day: 2 });
  w.player.pos = { x: 10, y: 2.5 };
  assert.ok(!types(run(w, 10)).includes('noticed'));
});

test('carrying something is no excuse for being in the wrong room', () => {
  const w = new World(larder({ guards: [watcher] }));
  w.player.carrying = 'jug of milk';
  assert.equal(getCaught(w).filter((e) => e.type === 'caught').length, 1);
});

test('someone who sees him pinch gives chase even where he is allowed, and takes it back', () => {
  const w = new World(larder({
    guards: [guardDef({ route: [{ x: 6.4, y: 2.5, wait: 1e9, face: Math.PI }] })],
    food: [{ x: 3.4, y: 2.5, name: 'jam tart' }],
  }));
  w.player.food.push('bowl of porridge');
  run(w, 2);
  const events = [...run(w, 0.1, { interact: true }), ...run(w, 3)];
  assert.ok(types(events).includes('thief'));
  const caught = events.find((e) => e.type === 'caught');
  assert.ok(caught?.type === 'caught' && caught.scolding);
  assert.equal(caught.scolding.mark.why, 'pinching');
  assert.deepEqual(caught.scolding.lost, ['jam tart']);
  assert.deepEqual(w.player.food, ['bowl of porridge'], 'but not what he was given');
});

/** Runs up and down his own room. */
function runAbout(w: World, seconds: number, go = true): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += 0.5) events.push(...run(w, 0.5, { dx: Math.round(t * 2) % 2 ? -1 : 1, run: go }));
  return events;
}
const marksIn = (events: GameEvent[]): number => events.filter((e) => e.type === 'sawRude' && e.why === 'running').length;

test('being seen running is a black mark, but not a chase', () => {
  const w = new World(larder({ guards: [watcher] }));
  assert.equal(marksIn(runAbout(w, 4, false)), 0, 'walking is fine');
  const events = runAbout(w, 3);
  assert.equal(marksIn(events), 1, 'one mark, not one for every step');
  assert.deepEqual(w.house!.marks, [{ why: 'running', where: null, by: 'Test Guard' }]);
  assert.ok(!types(events).includes('spotted'));
  assert.equal(marksIn(runAbout(w, 6)), 1, 'but another if he keeps on');
});

const away = guardDef({ route: [{ x: 6.4, y: 1.5, wait: 1e9, face: 0 }] });

test('a few steps that are only heard get him told off, and looked round at', () => {
  const w = new World(larder({ guards: [away], kids: [kidDef({ route: [{ x: 6.4, y: 3.4, face: Math.PI }] })] }));
  run(w, 2);
  w.player.pos = { x: 3, y: 2.5 };
  assert.ok(types(run(w, 0.2, { dx: 1, run: true })).includes('nags'));
  run(w, 0.8);
  assert.ok(Math.abs(w.guards[0]!.facing) > 2, 'he has turned round');
  assert.equal(w.house!.marks.length, 0, 'but Jim has stopped');
  run(w, 3);
  assert.ok(Math.abs(w.guards[0]!.facing) < 0.1, 'and he goes back to what he was doing');
});

test('running on behind somebody’s back is a mark once he looks round', () => {
  const w = new World(larder({ guards: [away] }));
  run(w, 2);
  w.player.pos = { x: 3, y: 2.5 };
  assert.equal(marksIn(runAbout(w, 2)), 1);
});

test('running is heard right across a room, but not in slippers', () => {
  const hall = level(['####################', '#..................#', '####################'], {
    start: { x: 2, y: 1.5 },
    props: [{ kind: 'cot', x: 9, y: 1.4 }],
    guards: [guardDef({ route: [{ x: 18, y: 1.5, wait: 1e9, face: 0 }] })],
    house: { ...def, rooms: [{ id: 'mine', name: 'hall', x: 1, y: 1, w: 18, h: 1 }] },
  });
  const heard = (belongings: string[]): boolean => {
    const w = new World(hall, { ...NEW_SERVANT, belongings });
    w.player.pos = { x: 2, y: 1.5 };
    return types(run(w, 0.3, { dx: 1, run: true })).includes('nags');
  };
  assert.ok(heard([]));
  assert.ok(!heard([SLIPPERS]));
});

test('being seen eating or blowing a raspberry is a black mark', () => {
  const w = new World(larder({ guards: [watcher] }));
  w.player.food.push('jam tart');
  run(w, 2);
  const events = [...run(w, 0.1, { eat: true }), ...run(w, 0.1, { raspberry: true })];
  assert.deepEqual(w.house!.marks.map((m) => m.why), ['eating', 'raspberry']);
  assert.ok(!types(events).includes('heard'), 'he need not ask what it was');
  assert.ok(!types(events).includes('spotted'));
});

test('nobody sees what he does behind their back, unless he is right beside them', () => {
  const w = new World(larder({ guards: [away] }));
  w.player.food.push('jam tart', 'jam tart');
  run(w, 2);
  w.player.pos = { x: 3, y: 2.5 };
  run(w, 0.1, { eat: true });
  assert.equal(w.house!.marks.length, 0);
  w.player.pos = { x: 5.2, y: 1.5 };
  run(w, 0.1, { eat: true });
  assert.equal(w.house!.marks.length, 1);
});

test('in front of the gentleman it is two marks, and he says so', () => {
  const line = ['Outrageous!'];
  const gentleman = kidDef({
    route: [{ x: 6.4, y: 2.5, face: Math.PI }],
    minds: { cone: { range: 6, halfAngle: 0.6 }, marks: 2, heard: { running: 'A horse?', raspberry: 'Plumbing?' }, saw: { running: line, raspberry: line, eating: line } },
  });
  for (const rude of [{ raspberry: true }, { eat: true }, { dx: 1, run: true }]) {
    const w = new World(larder({ kids: [gentleman] }));
    w.player.food.push('jam tart');
    run(w, 2);
    const events = run(w, 0.5, rude);
    assert.equal(events.filter((e) => e.type === 'displeased').length, 1);
    assert.equal(w.house!.marks.length, 2);
    assert.equal(w.phase, 'playing');
    run(w, 6);
    run(w, 0.1, { raspberry: true });
    assert.equal(w.house!.marks.length, TOO_MANY_MARKS, 'the book has room for three');
    assert.equal(w.phase, 'bed');
  }
  const w = new World(larder({ kids: [{ ...gentleman, route: [{ x: 6.4, y: 2.5, face: 0 }] }] }));
  run(w, 2);
  w.player.pos = { x: 3, y: 2.5 };
  const events = run(w, 0.5, { raspberry: true });
  assert.ok(events.some((e) => e.type === 'kidSays' && e.line === 'Plumbing?'));
  assert.equal(w.house!.marks.length, 0, 'he only heard it');
});

test('running from a chase is not a second offence', () => {
  const w = new World(larder({ guards: [watcher] }));
  w.guards[0]!.mode = 'chase';
  w.guards[0]!.target = { x: 4, y: 2.5 };
  assert.equal(marksIn(runAbout(w, 1)), 0);
});

test('the third mark for running means straight to bed', () => {
  const w = new World(larder({ guards: [watcher] }));
  const events = runAbout(w, 25);
  assert.equal(marksIn(events), TOO_MANY_MARKS);
  assert.equal(verdictIn(events).good, false);
});

test('three black marks with work undone cost his wages, but not his rank', () => {
  const w = new World(larder({ guards: [watcher] }), rich);
  const v = verdictIn(runAbout(w, 25));
  assert.equal(v.marks.length, TOO_MANY_MARKS);
  assert.deepEqual([v.good, v.move, v.pay], [false, 'same', 0]);
  assert.deepEqual(v.next, { ...rich, day: 6 });
  assert.match(verdictWords(v), /Three black marks.*No wages.*same work again/);
});

test('three black marks with every job done move him down, but never below the bottom', () => {
  const day = (state: HouseState): Verdict => {
    const w = new World(larder({ guards: [watcher] }), state);
    doJobs(w);
    return verdictIn(runAbout(w, 25));
  };
  const v = day(rich);
  assert.deepEqual([v.good, v.move, v.to, v.pay], [false, 'down', 'Bottom', 0]);
  assert.deepEqual(v.next, { ...rich, rank: 0, day: 6 });
  assert.match(verdictWords(v), /Tomorrow you are Bottom again/);
  const lowest = day(NEW_SERVANT);
  assert.deepEqual([lowest.good, lowest.move, lowest.next.rank], [false, 'same', 0]);
});

test('three black marks end the day, and it is a bad one', () => {
  const w = new World(larder({ guards: [watcher] }));
  doJobs(w);
  const events: GameEvent[] = [];
  for (let i = 0; i < TOO_MANY_MARKS; i++) {
    assert.equal(w.phase, 'playing');
    events.push(...getCaught(w));
  }
  assert.equal(w.phase, 'bed');
  const v = verdictIn(events);
  assert.equal(v.good, false);
  assert.equal(v.marks.length, TOO_MANY_MARKS);
  assert.equal(v.pay, 0);
  assert.deepEqual(run(w, 1), [], 'and nothing more happens');
});

test('a good day pays, and moves him up a rank', () => {
  const w = new World(larder());
  doJobs(w);
  const v = verdictIn(sleep(w));
  assert.ok(v.good);
  assert.deepEqual([v.move, v.to, v.pay, v.finished], ['up', 'Middle', 2, false]);
  assert.deepEqual(v.next, { ...NEW_SERVANT, rank: 1, day: 2, coins: 2 });
});

test('two black marks do not spoil a day', () => {
  const w = new World(larder({ guards: [watcher] }));
  doJobs(w);
  getCaught(w);
  getCaught(w);
  assert.ok(verdictIn(sleep(w)).good);
});

test('the butler warns him once before he goes to bed with work undone', () => {
  const w = new World(larder());
  assert.deepEqual(types(sleep(w)), ['notDone']);
  assert.equal(w.phase, 'playing');
  const v = verdictIn(sleep(w));
  assert.equal(v.good, false);
  assert.deepEqual(v.jobs, [{ title: 'Scrub', done: false }]);
});

test('the warning wears off', () => {
  const w = new World(larder());
  sleep(w);
  run(w, 10);
  assert.deepEqual(types(sleep(w)), ['notDone']);
});

test('nobody can go to bed to get out of a chase', () => {
  const w = new World(larder({ guards: [guardDef({ route: [{ x: 13.5, y: 1.5, wait: 1e9, face: 0 }] })] }));
  w.guards[0]!.mode = 'chase';
  w.guards[0]!.target = { x: 2, y: 2 };
  assert.ok(types(sleep(w)).includes('notNow'));
  assert.equal(w.phase, 'playing');
});

const rich: HouseState = { rank: 1, day: 5, coins: 9, belongings: ['mouse'], clues: ['spoon'], timesPinched: 4 };

test('work left undone costs his wages, and he tries the same work again', () => {
  for (const state of [NEW_SERVANT, rich]) {
    const w = new World(larder(), state);
    sleep(w);
    const v = verdictIn(sleep(w));
    assert.deepEqual([v.good, v.move, v.pay], [false, 'same', 0]);
    assert.deepEqual(v.next, { ...state, day: state.day + 1 }, 'he keeps his rank, his coins and his belongings');
    assert.match(verdictWords(v), /No wages.*same work again/);
    const again = new World(larder(), v.next);
    assert.deepEqual(again.jobs.map((j) => j.id), w.jobs.map((j) => j.id));
    assert.ok(again.spots.every((s) => !s.done));
  }
});

test('being promoted past the last day there is ends the story so far', () => {
  const w = new World(larder(), rich);
  doJobs(w);
  const v = verdictIn(sleep(w));
  assert.deepEqual([v.finished, v.next.rank], [true, 2]);
  // Coming back, he goes on doing the best work there is.
  const again = new World(larder(), v.next);
  assert.equal(again.house!.rank, 'Top');
  assert.equal(again.jobs.length, 2);
  doJobs(again);
  assert.deepEqual([verdictIn(sleep(again)).next.rank], [2]);
});

test('the first good day at the top gets him invited to the study, and only the first', () => {
  const day = (state: HouseState, work: boolean): HouseState => {
    const w = new World(larder(), state);
    if (work) doJobs(w);
    else sleep(w);
    return verdictIn(sleep(w)).next;
  };
  assert.equal(day({ ...rich, rank: 0 }, true).party, undefined, 'not from lower down');
  assert.equal(day(rich, false).party, undefined, 'not after a bad day');
  assert.equal(day(rich, true).party, 'invited');
  assert.equal(day({ ...rich, party: 'over' }, true).party, 'over');
});

test('each day has its own jobs, only where he may go', () => {
  assert.deepEqual(new World(larder()).spots.map((s) => s.job.id), ['scrub']);
  assert.deepEqual(new World(larder(), rich).spots.map((s) => s.job.id), ['scrub', 'stir']);
  const barred = larder({ house: { ...def, days: [{ ...def.days[0]!, jobs: ['scrub', 'stir'] }] } });
  assert.deepEqual(new World(barred).spots.map((s) => s.job.id), ['scrub']);
});

test('the first day starts at the back door, and the rest in the attic', () => {
  assert.deepEqual(new World(larder()).player.pos, { x: 4, y: 2.5 });
  assert.deepEqual(new World(larder(), rich).player.pos, def.wakeAt);
});

test('the rival tells only the butler, and only about rooms that are not allowed', () => {
  const butler = guardDef({ id: 'butler', route: [{ x: 14.4, y: 3.4, wait: 1e9, face: 0 }] });
  const nearer = guardDef({ id: 'other', route: [{ x: 8.5, y: 3.4, wait: 1e9, face: Math.PI }] });
  const rival = kidDef({ tells: 'butler', route: [{ x: 9.5, y: 1.4, face: 0.3 }], role: { friend: false, cone: { range: 5, halfAngle: 0.6 } } });
  const w = new World(larder({ guards: [butler, nearer], kids: [rival] }));
  w.player.pos = { x: 12, y: 2.2 };
  const events = run(w, 6);
  assert.ok(types(events).includes('bullyTold'));
  assert.ok(events.some((e) => e.type === 'heard' && e.guard.def.id === 'butler'));
  assert.ok(!events.some((e) => e.type === 'heard' && e.guard.def.id === 'other'));

  const promoted = new World(larder({ guards: [butler, nearer], kids: [rival] }), rich);
  promoted.player.pos = { x: 12, y: 2.2 };
  assert.ok(!types(run(promoted, 6)).includes('bullySaw'));
});

test('a small game is played instead of holding Space, and finishes the job when it is won', () => {
  const l = larder();
  const [scrub] = l.jobs;
  const w = new World({ ...l, jobs: [{ ...scrub!, game: { kind: 'table', table: { places: 1 } } }] });
  w.player.pos = { x: 5, y: 2.9 };
  const events = run(w, 2, { interact: true, hold: true });
  assert.deepEqual(types(events), ['playGame']);
  assert.equal(w.spots[0]!.done, false);
  w.wonGame(w.spots[0]!, 30);
  assert.ok(types(run(w, 0.1)).includes('houseJobDone'));
  assert.ok(w.spots[0]!.done && w.time > 30);
});

/** The same house, with a day that ends. */
const shortDay = (length: number): LevelDef => larder({ house: { ...def, days: def.days.map((d) => ({ ...d, length })) } });

test('bedtime strikes whether the work is done or not, and unfinished work makes a bad day', () => {
  const w = new World(shortDay(40), rich);
  const events = run(w, 39);
  assert.deepEqual(types(events), ['nearlyBedtime'], 'one warning');
  assert.equal(w.phase, 'playing');
  const last = run(w, 2);
  assert.deepEqual(types(last), ['bedtimeStruck', 'bedtime']);
  const v = verdictIn(last);
  assert.deepEqual([v.good, v.outOfTime, v.move, v.pay], [false, true, 'same', 0]);
  assert.match(verdictWords(v), /clock struck/);
});

test('once the work is done the clock stops, and the evening is his own', () => {
  const w = new World(shortDay(40));
  doJobs(w);
  const left = w.house!.timeLeft;
  assert.deepEqual(types(run(w, 60)), []);
  assert.equal(w.house!.timeLeft, left);
  const v = verdictIn(sleep(w));
  assert.deepEqual([v.good, v.outOfTime], [true, false]);
});

test('a small game uses up the day, but the job in hand still counts', () => {
  const l = shortDay(40);
  const jobs = l.jobs.map((j) => (j.id === 'scrub' ? { ...j, game: { kind: 'table', table: { places: 1 } } as const } : j));
  const play = (state: HouseState, seconds: number): World => {
    const w = new World({ ...l, jobs }, state);
    w.wonGame(w.spots[0]!, seconds);
    run(w, 0.1);
    return w;
  };
  assert.ok(Math.abs(play(rich, 25).house!.timeLeft! - 15) < 0.2);
  assert.equal(play(rich, 50).phase, 'bed', 'there was another job to do');
  assert.equal(play(NEW_SERVANT, 50).phase, 'playing', 'that was the last job');
});

test('the goal is the next job, then bed', () => {
  const w = new World(larder());
  assert.equal(objective(w).at, w.spots[0]!.prop);
  doJobs(w);
  assert.equal(objective(w).at, w.house!.bed());
});

test('the butler has something to say about every kind of day', () => {
  for (const move of ['up', 'down', 'same'] as const) for (const good of [true, false]) for (const marks of [0, 3]) {
    const mark = { why: 'pinching', where: null, by: 'Someone' } as const;
    assert.ok(verdictWords({ good, move, marks: Array.from({ length: marks }, () => mark), jobs: [], pay: 0, from: 'A', to: 'B', finished: false, musing: null, outOfTime: false, next: NEW_SERVANT }));
  }
});

test('saved progress loads, and nonsense is ignored', () => {
  assert.deepEqual(readState(JSON.parse(JSON.stringify(rich)), def), rich);
  for (const bad of [null, 7, 'hello', [], {}, { ...rich, rank: 3 }, { ...rich, rank: -1 }, { ...rich, rank: 0.5 }, { ...rich, coins: '9' }, { ...rich, coins: null }, { ...rich, day: 0 }, { ...rich, belongings: 'mouse' }, { ...rich, clues: [1] }]) {
    assert.equal(readState(bad, def), null, JSON.stringify(bad));
  }
});
