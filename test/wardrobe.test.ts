import assert from 'node:assert/strict';
import { test } from 'node:test';
import { house } from '../src/sim/levels/house.ts';
import { GARMENTS, RACKS, Wardrobe, refusal, suits } from '../src/sim/wardrobe.ts';
import { DT, dress } from './helpers.ts';

const wishes = house.jobs.flatMap((j) => (j.game?.kind === 'wardrobe' ? j.game.wishes : []));
const still = { along: 0, rack: 0, offer: false } as const;

test('every wish has exactly one answer on each rack, and a reason for each refusal', () => {
  assert.ok(wishes.length >= 3);
  for (const wish of wishes) for (const rack of RACKS) {
    assert.equal(GARMENTS[rack].filter((g) => suits(g, wish)).length, 1, `${wish.hint} ${rack}`);
    for (const g of GARMENTS[rack]) if (!suits(g, wish)) assert.ok(refusal(g, wish));
  }
});

test('the wrong thing is refused, and nothing is lost by it', () => {
  const w = new Wardrobe(wishes[0]!);
  assert.ok(!suits(w.holding, w.wish));
  assert.deepEqual(w.step({ ...still, offer: true }, DT).map((e) => e.type), ['refused']);
  assert.deepEqual(w.worn, {});
  assert.ok(w.refused.has(w.holding.id));
});

test('the right thing is worn, and that rack is finished with', () => {
  const w = new Wardrobe(wishes[0]!);
  while (!suits(w.holding, w.wish)) w.step({ ...still, along: 1 }, DT);
  assert.deepEqual(w.step({ ...still, offer: true }, DT).map((e) => e.type), ['worn']);
  assert.equal(w.rack, 'coat');
  w.step({ ...still, rack: -1 }, DT);
  assert.equal(w.rack, 'coat');
});

test('the racks can be done in any order', () => {
  const w = new Wardrobe(wishes[1]!);
  w.step({ ...still, rack: 1 }, DT);
  w.step({ ...still, rack: 1 }, DT);
  assert.equal(w.rack, 'boots');
  dress(w);
  dress(w);
  assert.ok(w.done);
});

test('someone who understands the hint is quick, and someone who only guesses still finishes', (t) => {
  for (const wish of wishes) {
    const seconds = dress(new Wardrobe(wish));
    t.diagnostic(`${seconds.toFixed(0)}s`);
    assert.ok(seconds < 30);
    const guesser = new Wardrobe(wish);
    for (let i = 0; i < 40 && !guesser.done; i++) {
      guesser.step({ ...still, offer: true }, DT);
      guesser.step({ ...still, along: 1 }, DT);
    }
    assert.ok(guesser.done);
  }
});
