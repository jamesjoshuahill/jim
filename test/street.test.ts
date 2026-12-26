import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FolkDef, LevelDef, StreetDef, StreetJobDef } from '../src/sim/level.ts';
import { objective } from '../src/sim/story.ts';
import { type GameEvent, type Input, TUNING, World } from '../src/sim/world.ts';
import { DT, guardDef, kidDef, level, run, types } from './helpers.ts';

const RIGHT = 0;
const LEFT = Math.PI;
const road = ['################', '#==============#', '#==============#', '#==============#', '#==============#', '################'];

const folkDef = (over: Partial<FolkDef> = {}): FolkDef => ({
  id: 'f', name: 'Test Folk', look: 'quill', route: [{ x: 5, y: 2.5, face: RIGHT }], lines: ['No.', 'Still no.'], pocket: 2, paper: { buys: true, line: 'Ta.' }, ...over,
});
const words = { title: '', offer: 'offer', reminder: 'reminder', thanks: 'thanks', goal: 'goal' };
const papers: StreetJobDef = { ...words, kind: 'sell', id: 'papers', giver: 'g', pay: 3, what: 'newspapers', count: 2, back: 'back' };

const street = (def: Partial<StreetDef>, over: Partial<LevelDef> = {}): World =>
  new World(level(road, { start: { x: 4, y: 2.5 }, street: { folk: [], stalls: [], jobs: [], crust: 'heel of bread', ...def }, ...over }));

const constable = (face: number, x = 12, y = 2.5) => guardDef({ staff: false, look: 'constable', route: [{ x, y, wait: 1e9, face }] });
const pinch: Partial<Input> = { interact: true, hold: true };
const after = (w: World, input: Partial<Input>, seconds: number): string[] => types(run(w, seconds, input));

test('an honest child is never chased, even running about under a constable’s nose', () => {
  const w = street({ folk: [folkDef()] }, { guards: [constable(LEFT)], start: { x: 9, y: 2.5 } });
  const events = [...run(w, 2, { dx: 1, run: true }), ...run(w, 2, { dx: -1, run: true }), ...run(w, 6)];
  assert.deepEqual(events, []);
  assert.equal(w.guards[0]!.suspicion, 0);
});

test('the front asks and the back pinches, and the prompt says which', () => {
  const w = street({ folk: [folkDef()] });
  assert.equal(w.interaction()?.kind, 'pinch');
  w.player.pos = { x: 6, y: 2.5 };
  assert.equal(w.interaction()?.kind, 'ask');
  const said = run(w, 3, pinch);
  assert.deepEqual(types(said), ['folkSays']);
  assert.equal(w.street!.stolen, 0, 'holding Space in front of someone never steals');
});

test('holding Space behind someone empties their pocket, once', () => {
  const w = street({ folk: [folkDef()] });
  assert.ok(!after(w, pinch, TUNING.pinchTime * 0.8).includes('pinched'));
  assert.ok(after(w, { hold: true }, TUNING.pinchTime * 0.4).includes('pinched'));
  assert.equal(w.street!.stolen, 2);
  assert.notEqual(w.interaction()?.kind, 'pinch');
});

test('a mere tap from behind makes them turn round, so nobody steals by accident', () => {
  const w = street({ folk: [folkDef()] });
  assert.deepEqual(after(w, { interact: true }, 0.5), ['folkSays']);
  assert.equal(w.street!.stolen, 0);
  assert.equal(w.interaction()?.kind, 'ask');
});

test('victims shout when bumped, rushed at, or turning round', () => {
  const bumped = street({ folk: [folkDef()] }, { start: { x: 4.7, y: 2.5 } });
  assert.ok(after(bumped, pinch, 0.1).includes('shouts'));
  const rushed = street({ folk: [folkDef()] });
  assert.ok(after(rushed, { ...pinch, run: true, dx: 0.01 }, 0.1).includes('shouts'));
  const turned = street({ folk: [folkDef({ route: [{ x: 5, y: 2.5, wait: 0.8, face: RIGHT }, { x: 5.1, y: 2.5, wait: 9, face: LEFT }] })] });
  const events = after(turned, pinch, 2);
  assert.ok(events.includes('shouts') && !events.includes('pinched'));
  assert.equal(turned.street!.stolen, 0);
});

test('a theft in front of a constable means a chase; behind his back it does not', () => {
  const steal = (face: number) => {
    const w = street({ folk: [folkDef()] }, { guards: [constable(face, 9.5)] });
    return after(w, pinch, TUNING.pinchTime + 0.1);
  };
  assert.ok(steal(LEFT).includes('thief'));
  assert.ok(!steal(RIGHT).includes('thief'));
});

test('other passers-by do nothing about a theft', () => {
  const nosy = folkDef({ id: 'n', route: [{ x: 7.5, y: 2.5, face: LEFT }] });
  const w = street({ folk: [folkDef(), nosy] });
  assert.deepEqual(after(w, pinch, 4), ['pinched']);
});

test('a shout brings constables in earshot, who know whom to look for', () => {
  const w = street({ folk: [folkDef()] }, { guards: [constable(RIGHT)], start: { x: 4.7, y: 2.5 } });
  const events = after(w, pinch, 0.1);
  assert.ok(events.includes('shouts') && events.includes('heard'));
  assert.ok(w.guards[0]!.wary > 0);
  assert.ok(after(w, {}, 6).includes('spotted'));
});

test('police memory fades, and four times faster in the den', () => {
  const forget = (hide: boolean): number => {
    const w = street({ jobs: [papers] }, { guards: [constable(RIGHT)], props: [{ kind: 'den', x: 4, y: 1.5 }], start: { x: 4, y: 2.5 } });
    w.guards[0]!.wary = TUNING.policeMemory;
    if (hide) run(w, DT, { interact: true });
    assert.equal(!!w.player.hiddenIn, hide);
    let seconds = 0;
    while (seconds < 100 && !types(run(w, 0.5)).includes('forgotYou')) seconds += 0.5;
    return seconds;
  };
  const [street1, den] = [forget(false), forget(true)];
  assert.ok(Math.abs(street1 - TUNING.policeMemory) < 1, `${street1}`);
  assert.ok(Math.abs(den - TUNING.policeMemory / TUNING.denCalm) < 1, `${den}`);
});

test('a suspicious constable leaves a child who is hard at work alone', () => {
  const work: StreetJobDef = { ...words, kind: 'work', id: 'boots', giver: 'g', pay: 2 };
  const w = street({ jobs: [work], folk: [folkDef({ id: 'g', route: [{ x: 1.5, y: 1.5 }] })] }, {
    guards: [constable(LEFT, 9)], props: [{ kind: 'bootbox', x: 4, y: 1.8 }],
    jobs: [{ id: 'boots', title: '', verb: '', at: 'bootbox', seconds: 5, pose: 'scrub' }],
  });
  assert.equal(w.interaction(), null, 'nothing to polish until someone asks');
  w.street!.active = work;
  w.guards[0]!.wary = TUNING.policeMemory;
  const events = after(w, { hold: true }, 7);
  assert.ok(events.includes('jobPaid') && !events.includes('spotted'));
  assert.equal(w.street!.earned, 2);
});

test('being caught costs stolen coins, some food and strength, but never earned coins or the job', () => {
  const w = street({ folk: [folkDef({ id: 'g' })], jobs: [papers] }, { guards: [constable(LEFT, 9)], start: { x: 6, y: 2.5 } });
  run(w, DT, { interact: true });
  assert.equal(w.player.carrying, 'newspapers');
  Object.assign(w.street!, { earned: 3, stolen: 2 });
  w.player.food.push('jam tart', 'pork pie');
  w.guards[0]!.wary = TUNING.policeMemory;
  const events: GameEvent[] = [];
  while (w.phase === 'playing') events.push(...run(w, DT));
  const caught = events.find((e) => e.type === 'caught');
  assert.ok(caught?.type === 'caught');
  assert.deepEqual(caught.smack, { stolenCoins: 2, food: 'pork pie' });
  assert.equal(caught.punishment, null);
  assert.deepEqual([w.street!.earned, w.street!.stolen, w.player.food], [3, 0, ['jam tart']]);
  assert.ok(w.player.energy >= TUNING.energyAfterCane && w.player.energy < TUNING.energyAtStart - 20);
  run(w, TUNING.caughtTime + DT);
  assert.equal(w.guards[0]!.wary, 0, 'the police forget you');
  assert.equal(w.street!.active, papers);
  assert.equal(w.player.carrying, 'newspapers');
});

test('nobody is asked twice to buy a paper', () => {
  const buyer = folkDef();
  const w = street({ folk: [buyer, folkDef({ id: 'g', route: [{ x: 13, y: 4 }] })], jobs: [papers] }, { start: { x: 6, y: 2.5 } });
  w.street!.active = papers;
  assert.equal(w.interaction()?.kind, 'sell');
  assert.ok(after(w, { interact: true }, 1).includes('soldPaper'));
  assert.equal(w.interaction()?.kind, 'ask');
  assert.ok(!after(w, { interact: true }, 1).includes('soldPaper'));
  assert.equal(w.street!.sold, 1);
});

test('one job at a time, paid when it is handed in, and the arrow waits until you know the way', () => {
  const giver = folkDef({ id: 'g', pocket: 0 });
  const other: StreetJobDef = { ...words, kind: 'deliver', id: 'parcel', giver: 'o', pay: 2, what: 'parcel', to: 'g' };
  const w = street({ folk: [giver, folkDef({ id: 'o', pocket: 0, route: [{ x: 10, y: 2.5, face: RIGHT }] }), folkDef({ id: 'b', route: [{ x: 5, y: 4, face: RIGHT }] })], jobs: [papers, other] }, { start: { x: 6, y: 2.5 } });
  run(w, DT, { interact: true });
  assert.equal(w.street!.active, papers);
  assert.equal(objective(w).at, null);
  w.player.pos = { x: 11, y: 2.5 };
  run(w, DT, { interact: true });
  w.street!.sold = 0;
  assert.equal(w.street!.active, papers, 'the other job has to wait');
  w.street!.sold = 1;
  w.player.pos = { x: 6, y: 4 };
  run(w, DT, { interact: true });
  assert.deepEqual(objective(w).at, w.street!.folk[0]!.pos);
  w.player.pos = { x: 6, y: 2.5 };
  assert.equal(w.interaction()?.kind, 'handOver');
  assert.ok(after(w, { interact: true }, 1).includes('jobPaid'));
  assert.equal(w.street!.earned, 3);
});

test('a lost dog follows you once somebody has asked for it, and is handed back', () => {
  const find: StreetJobDef = { ...words, kind: 'find', id: 'dog', giver: 'g', pay: 3, at: { x: 13, y: 3.5 }, back: 'back' };
  const w = street({ folk: [folkDef({ id: 'g' })], jobs: [find] }, { start: { x: 12.5, y: 3.5 } });
  assert.deepEqual(after(w, { interact: true }, 1), ['dogWaits']);
  w.street!.active = find;
  assert.deepEqual(after(w, { interact: true }, 1), ['dogFound']);
  run(w, 2.6, { dx: -1 });
  run(w, 1);
  assert.ok(Math.hypot(w.street!.dog!.pos.x - w.player.pos.x, w.street!.dog!.pos.y - w.player.pos.y) < 2);
  w.player.pos = { x: 6, y: 2.5 };
  assert.ok(after(w, { interact: true }, 1).includes('jobPaid'));
});

test('stalls sell from the front for coins, stolen ones first, and can be pinched from behind', () => {
  const w = street({
    stalls: [{ id: 's', sells: 'pork pie', price: 3, spare: 1 }],
    folk: [folkDef({ stall: 's', pocket: 0, route: [{ x: 6, y: 2.2, face: Math.PI / 2 }] })],
  }, { props: [{ kind: 'stall', x: 6, y: 3.1, id: 's', goods: 'pork pie' }], start: { x: 6, y: 4 } });
  assert.equal(w.interaction()?.kind, 'buy');
  assert.ok(after(w, { interact: true }, 1).includes('tooPoor'));
  Object.assign(w.street!, { earned: 3, stolen: 2 });
  assert.ok(after(w, { interact: true }, 1).includes('bought'));
  assert.deepEqual([w.street!.earned, w.street!.stolen, w.player.food], [2, 0, ['pork pie']]);
  run(w, 5);
  w.player.pos = { x: 6, y: 1.4 };
  assert.ok(after(w, pinch, 2).includes('pinched'));
  assert.equal(w.player.food.length, 2);
  assert.notEqual(w.interaction()?.kind, 'pinch', 'the keeper has started counting');
});

test('a street kid shares a crust, once, with someone very hungry', () => {
  const w = street({}, { kids: [kidDef({ route: [{ x: 4.5, y: 2.5 }] })] });
  run(w, DT, { interact: true });
  assert.deepEqual(w.player.food, []);
  w.player.energy = 10;
  run(w, DT, { interact: true });
  run(w, DT, { interact: true });
  assert.deepEqual(w.player.food, ['heel of bread']);
});

test('the den ends the level only when every job is done', () => {
  const w = street({ jobs: [papers] }, { props: [{ kind: 'den', x: 4, y: 1.5 }], start: { x: 4, y: 2.5 } });
  run(w, 1, { interact: true });
  assert.equal(w.phase, 'playing');
  w.street!.done.add('papers');
  assert.ok(after(w, {}, 0.1).includes('won'));
});

test('the chimney job is done by climbing, never mid-chase, and is paid once back in the street', () => {
  const climb: StreetJobDef = { ...words, kind: 'climb', id: 'chimney', giver: 'g', pay: 3, door: 'red' };
  const w = street({ folk: [folkDef({ id: 'g', route: [{ x: 13, y: 4 }] })], jobs: [climb] },
    { props: [{ kind: 'doorstep', x: 4, y: 1.5, id: 'red' }], guards: [constable(RIGHT)], start: { x: 4, y: 2 } });
  assert.equal(w.interaction(), null, 'nothing to climb until somebody asks');
  w.street!.active = climb;
  assert.equal(w.interaction()?.kind, 'climb');
  assert.equal(objective(w).at?.x, 4);
  w.guards[0]!.mode = 'chase';
  assert.ok(after(w, { interact: true }, DT).includes('notNow'));
  w.guards[0]!.mode = 'patrol';
  assert.deepEqual(after(w, { interact: true }, DT), ['upChimney']);
  assert.equal(w.street!.earned, 0);
  const { time } = w;
  w.street!.chimneySwept(60);
  assert.ok(after(w, {}, DT).includes('jobPaid'));
  assert.equal(w.street!.earned, 3);
  assert.ok(w.time > time + 60, 'the climb counts towards the time taken');
  assert.equal(w.interaction(), null);
});
