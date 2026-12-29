import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type HouseState, NEW_SERVANT, POCKET, SLIPPERS, SPOON } from '../src/sim/house.ts';
import type { GuardDef, HouseDef, JobDef, LevelDef, ShopDef } from '../src/sim/level.ts';
import { objective } from '../src/sim/story.ts';
import { COURSES } from '../src/sim/table.ts';
import { type GameEvent, TUNING, World } from '../src/sim/world.ts';
import { guardDef, kidDef, level, run, types } from './helpers.ts';

// One long room where Jim may be, and one at the far end where he may not.
const map = [
  '########################',
  '#...............#......#',
  '#......................#',
  '#...............#......#',
  '########################',
];

const pedlar: ShopDef = {
  id: 'pedlar', name: 'Peg', hello: '', sold: '', poor: '', spoons: { price: 3, thanks: '' },
  goods: [{ id: 'mouse', name: 'Mouse', price: 5, note: '' }, { id: 'jam tart', name: 'Tart', price: 1, note: '', food: true }],
};

const chore = (id: string, at: JobDef['at'], over: Partial<JobDef> = {}): JobDef => ({ id, title: id, verb: id, at, seconds: 1, pose: 'wash', ...over });

const def: HouseDef = {
  ranks: ['Only'],
  days: [{ jobs: ['scrub', 'stir'], rooms: ['mine'], pay: 2, hello: '' }],
  rooms: [{ id: 'mine', name: 'mine', x: 1, y: 1, w: 15, h: 3 }, { id: 'theirs', name: 'theirs', x: 17, y: 1, w: 6, h: 3 }],
  wakeAt: { x: 3, y: 2.5 },
  sentTo: { x: 5, y: 2.5 },
};

const place = (over: Partial<HouseDef> = {}, more: Partial<LevelDef> = {}): LevelDef => level(map, {
  start: { x: 4, y: 2.5 },
  props: [{ kind: 'cot', x: 1.6, y: 2 }, { kind: 'stain', x: 6, y: 3.4 }, { kind: 'cauldron', x: 14, y: 1.6 }],
  jobs: [chore('scrub', 'stain', { spoilt: 'Sneed!' }), chore('stir', 'cauldron')],
  allJobsPay: undefined,
  house: { ...def, ...over },
  ...more,
});
const belled = (limit = 10): Partial<HouseDef> => ({ days: [{ ...def.days[0]!, bells: [{ job: 'stir', at: 5, limit, ring: 'Ding' }] }] });

const at = { scrub: { x: 6, y: 2.9 }, stir: { x: 13.2, y: 2 }, bed: { x: 2.5, y: 2 } };
const work = (w: World, id: 'scrub' | 'stir'): GameEvent[] => {
  w.player.pos = { ...at[id] };
  return run(w, 1.2, { hold: true });
};
const rich = (over: Partial<HouseState> = {}): HouseState => ({ ...NEW_SERVANT, ...over });
const butler = (over: Partial<GuardDef> = {}): GuardDef => guardDef({ id: 'butler', route: [{ x: 9, y: 1.6, wait: 1e9, face: -Math.PI / 2 }], ...over });

// --- bells ---

test('a job with a bell cannot be started before it rings', () => {
  const w = new World(place(belled()));
  work(w, 'stir');
  assert.equal(w.spots[1]!.done, false);
  assert.ok(types(run(w, 5)).includes('rings'));
  work(w, 'stir');
  assert.ok(w.spots[1]!.done);
  assert.equal(w.house!.bell, null);
});

test('with nothing else to do the bell rings early', () => {
  const w = new World(place({ days: [{ ...def.days[0]!, bells: [{ job: 'stir', at: 500, limit: 10, ring: '' }] }] }));
  work(w, 'scrub');
  assert.equal(objective(w).at, null);
  assert.ok(types(run(w, 4)).includes('rings'));
});

test('a late job costs one mark, once, and still has to be done', () => {
  const w = new World(place(belled()));
  const events = run(w, 60);
  assert.equal(events.filter((e) => e.type === 'late').length, 1);
  assert.deepEqual(w.house!.marks.map((m) => m.why), ['late']);
  assert.equal(w.house!.undone().length, 2);
  work(w, 'stir');
  assert.ok(w.spots[1]!.done);
  run(w, 30);
  assert.equal(w.house!.marks.length, 1);
});

test('the bell cannot run out while a small game for another job is played, but it can during its own', () => {
  const table = { kind: 'table', table: { places: 1 } } as const;
  const l = place(belled(20), { jobs: [chore('scrub', 'stain', { game: table }), chore('stir', 'cauldron', { game: table })] });
  const w = new World(l);
  run(w, 6);
  w.wonGame(w.spots[0]!, 100);
  assert.ok(!types(run(w, 0.1)).includes('late'));
  w.wonGame(w.spots[1]!, 100);
  assert.deepEqual(types(run(w, 0.1)).filter((t) => t === 'late' || t === 'houseJobDone'), ['late', 'houseJobDone']);
});

test('being late for the third time means straight to bed', () => {
  const w = new World(place(belled()));
  w.house!.marks.push({ why: 'pinching', where: null, by: 'A' }, { why: 'pinching', where: null, by: 'B' });
  const events = types(run(w, 30));
  assert.equal(w.phase, 'bed');
  assert.deepEqual(events.slice(-2), ['late', 'bedtime']);
});

// --- the rival ---

const sneaky = (): World => new World(place(
  { rival: { kid: 'k', after: 3, sets: 'La la', foiled: 'Oops' } },
  { kids: [kidDef({ route: [{ x: 12, y: 1.6, face: 0 }], role: { friend: false, cone: { range: 3, halfAngle: 0.4 } } })] },
));

test('the rival undoes a finished job, once, and it never costs a mark', () => {
  const w = sneaky();
  work(w, 'scrub');
  w.player.pos = { x: 21, y: 1.6 };
  const events = run(w, 30);
  assert.ok(types(events).includes('spoilt'));
  assert.equal(w.spots[0]!.done, false);
  assert.ok(w.spots[0]!.again);
  assert.equal(w.house!.marks.length, 0);
  work(w, 'scrub');
  w.player.pos = { x: 21, y: 1.6 };
  assert.ok(!types(run(w, 30)).includes('spoilt'));
});

test('caught in the act he stops, and gives up for the day', () => {
  const w = sneaky();
  work(w, 'scrub');
  const events = types(run(w, 40));
  assert.ok(events.includes('foiled'));
  assert.ok(!events.includes('spoilt'));
  assert.ok(w.spots[0]!.done);
  assert.equal(events.filter((e) => e === 'sneaksOff').length, 1);
});

test('nothing is spoilt once all the work is done', () => {
  const w = sneaky();
  work(w, 'scrub');
  work(w, 'stir');
  w.player.pos = { x: 21, y: 1.6 };
  assert.ok(!types(run(w, 40)).includes('sneaksOff'));
});

test('a table he has been at keeps its menu and its places, and a new one gets another menu', () => {
  const game = { kind: 'table', table: { places: 4 } } as const;
  const w = new World(place({}, { jobs: [chore('scrub', 'stain', { game }), chore('stir', 'cauldron')] }));
  const [spot] = w.spots;
  assert.deepEqual(w.gameAt(spot!), game);
  const menu = w.menuFor(spot!, game.table, null, () => 0);
  spot!.again = true;
  assert.deepEqual(w.gameAt(spot!), { kind: 'table', table: { places: 4, robbed: true } });
  assert.equal(w.menuFor(spot!, game.table, menu, () => 0), menu);
  const tomorrow = new World(place({}, { jobs: [chore('scrub', 'stain', { game })] }));
  const next = tomorrow.menuFor(tomorrow.spots[0]!, game.table, menu, () => 0);
  for (const course of COURSES) assert.notEqual(next[course], menu[course]);
});

// --- spoons, and shopping ---

const spoons = { counter: 'butler', at: [{ x: 4.6, y: 2.5 }] };

test('a missing spoon is noticed, and then the butler wants it back wherever Jim is', () => {
  const w = new World(place({ spoons }, { guards: [butler({ route: [{ x: 8, y: 1.6, wait: 1e9, face: -Math.PI / 2 }] })] }));
  run(w, 2);
  const events = [...run(w, 0.1, { interact: true }), ...run(w, 1)];
  assert.ok(types(events).includes('gotSpoon') && types(events).includes('spoonMissed'));
  assert.ok(!types(events).includes('thief'), 'nobody was looking');
  assert.ok(w.house!.isHunting(w.guards[0]!));
  w.player.pos = { x: 8, y: 2.2 };
  const caught = run(w, 4).find((e) => e.type === 'caught');
  assert.ok(caught?.type === 'caught' && caught.scolding);
  assert.deepEqual([caught.scolding.mark.why, caught.scolding.lost, w.house!.silver], ['pinching', [SPOON], 0]);
  assert.ok(!w.house!.isHunting(w.guards[0]!));
});

test('a deep pocket hides one thing, best things first', () => {
  const w = new World(place({ spoons }, { guards: [butler()] }), rich({ belongings: [POCKET] }));
  w.house!.took('jam tart');
  w.player.food.push('jam tart');
  w.house!.silver = 1;
  const scolding = w.house!.scold(w.guards[0]!);
  assert.deepEqual([scolding.kept, scolding.lost, w.house!.silver, w.player.food], [SPOON, ['jam tart'], 1, []]);
});

test('the pedlar comes only when the work is done, and buys spoons', () => {
  const w = new World(place({ pedlar: { x: 10, y: 2.5, shop: pedlar, cry: '', meets: '' } }), rich({ coins: 2, day: 2 }));
  w.player.pos = { x: 10, y: 3 };
  assert.notEqual(w.interaction()?.kind, 'shop');
  work(w, 'scrub');
  assert.ok(types(work(w, 'stir')).includes('pedlarCame'));
  w.player.pos = { x: 10, y: 3.2 };
  assert.ok(types(run(w, 0.1, { interact: true })).includes('openShop'));
  const h = w.house!;
  const [mouse, tart] = pedlar.goods;
  assert.ok(!h.sellSpoon(pedlar), 'he has none');
  assert.ok(!h.buy(mouse!));
  h.silver = 1;
  assert.ok(h.sellSpoon(pedlar));
  assert.equal(h.coins, 5);
  assert.ok(h.buy(mouse!));
  assert.deepEqual([h.coins, h.silver], [0, 0]);
  h.coins = 9;
  assert.equal(h.canBuy(mouse!), 'have');
  assert.ok(h.buy(tart!) && h.buy(tart!));
  assert.deepEqual(w.player.food, ['jam tart', 'jam tart']);
  const { next } = h.verdict();
  assert.deepEqual([next.coins, next.belongings], [9, ['mouse']]);
});

test('the pedlar says who she is on the first morning, then goes until the work is done', () => {
  const level = place({ pedlar: { x: 5, y: 2.5, shop: pedlar, cry: '', meets: 'Peg!' } });
  const w = new World(level);
  const h = w.house!;
  assert.ok(h.pedlarHere);
  w.player.pos = { x: 15, y: 2.5 };
  assert.ok(!types(run(w, 5)).includes('pedlarMet'), 'he is too far off to hear');
  w.player.pos = { x: 4, y: 2.5 };
  assert.equal(types(run(w, 5)).filter((t) => t === 'pedlarMet').length, 1);
  assert.ok(h.pedlarHere, 'she does not vanish before his eyes');
  w.player.pos = { x: 22, y: 2.5 };
  run(w, 0.1);
  assert.ok(!h.pedlarHere);
  work(w, 'scrub');
  assert.ok(types(work(w, 'stir')).includes('pedlarCame'));
  assert.ok(!new World(level, rich({ day: 2 })).house!.pedlarHere);
});

test('belongings and clues survive a bad day', () => {
  const clue = { id: 'gate', x: 4.6, y: 2.5, look: '', words: '', musing: 'Hm.' };
  const w = new World(place({ clues: [clue] }), rich({ belongings: ['mouse'], coins: 4 }));
  assert.ok(types(run(w, 0.1, { interact: true })).includes('foundClue'));
  assert.notEqual(w.interaction()?.kind, 'clue');
  const v = w.house!.verdict();
  assert.deepEqual([v.good, v.next.belongings, v.next.clues, v.next.coins, v.musing], [false, ['mouse'], ['gate'], 4, 'Hm.']);
});

test('a clue in a room he may not enter waits until he may', () => {
  const clue = { id: 'gate', x: 20, y: 2.5, look: '', words: '', musing: '' };
  const w = new World(place({ clues: [clue] }));
  w.player.pos = { x: 20, y: 2.5 };
  assert.equal(w.interaction(), null);
});

test('slippers make running quieter', () => {
  assert.equal(new World(place()).footfall, TUNING.runNoiseIndoors);
  assert.equal(new World(place(), rich({ belongings: [SLIPPERS] })).footfall, TUNING.runNoiseIndoors * TUNING.slippers);
});
