import assert from 'node:assert/strict';
import { test } from 'node:test';

let visits = 0;

/** A fresh visit to the page, with the given storage. */
async function visit(storage: Partial<Storage>): Promise<typeof import('../src/save.ts')> {
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
  return import(`../src/save.ts?visit=${++visits}`) as Promise<typeof import('../src/save.ts')>;
}

function shelf(kept: Record<string, string> = {}): Partial<Storage> {
  return { getItem: (key) => kept[key] ?? null, setItem: (key, value) => void (kept[key] = value) };
}

const refuse = (): never => {
  throw new Error('blocked');
};

const DAY_TWO = { rank: 1, day: 2, coins: 2, belongings: [], clues: [], timesPinched: 0 };

test('progress is there on the next visit', async () => {
  const storage = shelf();
  const first = await visit(storage);
  assert.equal(first.houseState().rank, 0);
  first.openLevel('house');
  first.saveHouse(DAY_TWO);
  const second = await visit(storage);
  assert.deepEqual(second.openLevels(), ['workhouse', 'house']);
  assert.deepEqual(second.houseState(), DAY_TWO);
});

test('blocked storage still lasts for the visit', async () => {
  const save = await visit({ getItem: refuse, setItem: refuse });
  save.openLevel('streets');
  save.saveHouse(DAY_TWO);
  assert.deepEqual(save.openLevels(), ['workhouse', 'streets']);
  assert.deepEqual(save.houseState(), DAY_TWO);
});

test('storage that can be read but not written does not bring an old day back', async () => {
  const save = await visit({ ...shelf({ 'jim.house': JSON.stringify(DAY_TWO) }), setItem: refuse });
  assert.equal(save.houseState().day, 2);
  save.saveHouse({ ...DAY_TWO, day: 3, coins: 5 });
  assert.equal(save.houseState().coins, 5);
});

test('nonsense in storage is ignored', async () => {
  const save = await visit(shelf({ 'jim.open': '{"a":', 'jim.house': '{"rank":"king"}' }));
  assert.deepEqual(save.openLevels(), ['workhouse']);
  assert.equal(save.houseState().rank, 0);
});

test('progress from when the game was called Oliver is not lost', async () => {
  const storage = shelf({ 'oliver.open': '["workhouse","streets"]', 'oliver.house': JSON.stringify(DAY_TWO) });
  const first = await visit(storage);
  assert.deepEqual(first.openLevels(), ['workhouse', 'streets']);
  assert.deepEqual(first.houseState(), DAY_TWO);
  first.openLevel('house');
  first.saveHouse({ ...DAY_TWO, day: 3 });
  // From now on the new names count, though the old ones are still there.
  const second = await visit(storage);
  assert.deepEqual(second.openLevels(), ['workhouse', 'streets', 'house']);
  assert.equal(second.houseState().day, 3);
  assert.equal(storage.getItem!('oliver.house'), JSON.stringify(DAY_TWO));
});
