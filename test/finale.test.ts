import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUES, Finale, type FinaleGame, KINDLING, PARTY_MENU, PARTY_WISH, TRIFLE_WAY, partySummary, servantRank } from '../src/sim/finale.ts';
import { type HouseState, NEW_SERVANT, readState } from '../src/sim/house.ts';
import { pace } from '../src/sim/hunger.ts';
import { house } from '../src/sim/levels/house.ts';
import { Table, settingFor } from '../src/sim/table.ts';
import { TRAY, Tray } from '../src/sim/tray.ts';
import { GARMENTS, RACKS, Wardrobe, suits } from '../src/sim/wardrobe.ts';
import { DT, carryTea, dress, setTable } from './helpers.ts';

const servant = (over: Partial<HouseState> = {}): HouseState => ({ ...NEW_SERVANT, rank: 3, day: 5, coins: 18, ...over });

/** Goes right through to the end, lighting the fire on the way. */
function watch(state: HouseState): { words: string[]; games: FinaleGame['kind'][]; finale: Finale } {
  const finale = new Finale(state);
  const words: string[] = [];
  const games: FinaleGame['kind'][] = [];
  for (let i = 0; finale.beat; i++) {
    assert.ok(i < 200, 'it never ends');
    const { beat } = finale;
    if (beat.kind === 'say') words.push(`${beat.who}: ${beat.words}`);
    else if (beat.kind === 'game') games.push(beat.game.kind);
    else while (!finale.kindle(DT));
    finale.next();
  }
  return { words, games, finale };
}

test('the finale always ends, whatever was found, and uses every small game', () => {
  for (let n = 0; n < 2 ** CLUES.length; n++) {
    const clues = CLUES.filter((_, i) => n & (1 << i));
    const { words, games } = watch(servant({ clues }));
    assert.deepEqual(games, ['wardrobe', 'table', 'tray']);
    assert.ok(words.some((w) => w.includes('I was a workhouse boy, Jim')), 'the secret is told');
  }
});

test('every clue in the house has something said about it by the fire', () => {
  assert.deepEqual([...CLUES].sort(), house.house.clues!.map((c) => c.id).sort());
  const none = watch(servant()).words;
  for (const id of CLUES) assert.notDeepEqual(watch(servant({ clues: [id] })).words, none, id);
  assert.deepEqual(watch(servant({ clues: ['a clue from some other house'] })).words, none);
});

test('the mouse comes too, if he has her', () => {
  const about = (belongings: string[]): boolean => watch(servant({ belongings })).words.some((w) => w.includes('Duchess. You are safe in my pocket'));
  assert.deepEqual([about([]), about(['mouse'])], [false, true]);
});

test('the carriage is shown for what it is when Mr Larkspur comes out, and not before', () => {
  for (const belongings of [[], ['mouse']]) {
    const street = watch(servant({ belongings })).finale.beats.flatMap((b) => (b.kind === 'say' && b.in === 'street' ? [b] : []));
    assert.deepEqual(street.flatMap((b) => b.happens ?? []), ['climbIn', 'shut', 'mount', 'reveal', 'away']);
    const reveal = street.findIndex((b) => b.happens === 'reveal');
    assert.equal(street.findIndex((b) => b.who === 'larkspur'), reveal, 'the door opens as he comes out');
    assert.ok(street.findIndex((b) => b.happens === 'away') > reveal + 1, 'there is time to look at the paintwork');
  }
});

test('the fire has to be lit before anything else happens', () => {
  const finale = new Finale(servant());
  assert.equal(finale.kindle(KINDLING), false, 'there is no fire to light in the study');
  while (finale.beat?.kind !== 'fire') finale.next();
  assert.equal(finale.next()?.kind, 'fire');
  assert.equal(finale.kindle(KINDLING / 2), false);
  assert.ok(finale.flame > 0.4 && finale.flame < 0.6);
  assert.equal(finale.kindle(KINDLING), true);
  assert.equal(finale.kindle(KINDLING), false, 'it lights once');
  assert.equal(finale.next()?.kind, 'say');
});

test('the small games of the party can all be finished', (t) => {
  for (const rack of RACKS) assert.equal(GARMENTS[rack].filter((g) => suits(g, PARTY_WISH)).length, 1, rack);
  const wardrobe = new Wardrobe(PARTY_WISH);
  const dressed = dress(wardrobe);
  const table = new Table({ places: 2 }, PARTY_MENU);
  const set = setTable(table);
  assert.equal(Object.values(settingFor(PARTY_MENU)).length, 8);
  const tray = new Tray(TRIFLE_WAY, pace(0));
  const carried = carryTea(tray);
  t.diagnostic(`dressing ${dressed.toFixed(0)}s, table ${set.toFixed(0)}s, trifle ${carried.toFixed(0)}s with ${tray.spills} spills`);
  assert.ok(wardrobe.done && table.done && tray.done);
  // The party should be quick.
  assert.ok(dressed + set + carried < 120);
  for (const h of TRIFLE_WAY.hazards) assert.ok(h.at + TRAY.catLength < tray.length);
});

test('even somebody who never leans gets the trifle there', () => {
  const tray = new Tray(TRIFLE_WAY);
  while (!tray.done && tray.time < 300) tray.step({ lean: 0, steady: false }, DT);
  assert.ok(tray.done && tray.spills > 0);
});

test('Sneed’s foot trips him the way it says', () => {
  for (const push of [-1, 1] as const) {
    const way: typeof TRIFLE_WAY.way = [{ kind: 'passage', length: 20 }];
    const [plain, tripped] = [new Tray({ way, hazards: [] }), new Tray({ way, hazards: [{ kind: 'foot', at: 0.2, push }] })];
    const seen: string[] = [];
    for (let i = 0; i < 0.6 / DT; i++) {
      plain.step({ lean: 0, steady: false }, DT);
      seen.push(...tripped.step({ lean: 0, steady: false }, DT).map((e) => e.type));
    }
    assert.deepEqual(seen, ['foot']);
    assert.equal(Math.sign(tripped.tilt - plain.tilt), push);
  }
});

test('an invitation is remembered, and nonsense in its place is not', () => {
  for (const party of ['invited', 'over'] as const) assert.equal(readState(servant({ party }), house.house)?.party, party);
  const odd = readState({ ...servant(), party: 'tomorrow' }, house.house);
  assert.ok(odd && !('party' in odd));
});

test('there is a title for every kind of servant', () => {
  const kinds = [servant({ clues: CLUES }), servant({ timesPinched: 5 }), servant()].flatMap((s) => [servantRank(s, 0), servantRank(s, 2)]);
  assert.equal(new Set(kinds).size, 5);
  assert.match(partySummary(servant({ clues: ['spoon'], coins: 1 }), 1), /1 of 4.*once.*1 coin\n/);
});
