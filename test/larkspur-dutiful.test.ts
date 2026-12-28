import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_SERVANT } from '../src/sim/house.ts';
import { house } from '../src/sim/levels/house.ts';
import { objective } from '../src/sim/story.ts';
import { run } from './helpers.ts';
import { DELAYS, Player, dutiful, report } from './servants.ts';

const { days } = house.house;

test('a new milk boy meets the pedlar, and does not see her go', () => {
  const p = new Player(NEW_SERVANT);
  const { w } = p;
  run(w, 1);
  let met = false;
  w.emit = ((emit) => (event) => { met ||= event.type === 'pedlarMet'; emit.call(w, event); })(w.emit);
  while (w.spots.filter((s) => s.done).length === 0 && w.time < 200) {
    const now = w.interaction();
    const { at } = objective(w);
    const here = now && 'at' in now && now.at === at;
    p.step(here ? null : at, here && now.kind === 'work' ? { hold: true } : { interact: !!here });
  }
  assert.ok(met);
  assert.ok(!w.house!.pedlarHere, 'she has gone by the time the first milk is in');
});

test('someone who does as he is told is promoted every day', (t) => {
  for (const delay of DELAYS) {
    let state = NEW_SERVANT;
    for (const rank of days.keys()) {
      assert.equal(state.rank, rank);
      const p = dutiful(state, delay);
      t.diagnostic(`day ${rank + 1}: ${report([p])}`);
      assert.ok(p.verdict?.good, report([p]));
      assert.equal(p.w.timesCaught, 0);
      state = p.verdict.next;
    }
    assert.equal(state.coins, days.reduce((sum, d) => sum + d.pay, 0));
  }
});
