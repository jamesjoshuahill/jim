import assert from 'node:assert/strict';
import { test } from 'node:test';
import { NEW_SERVANT } from '../src/sim/house.ts';
import { house } from '../src/sim/levels/house.ts';
import { DELAYS, dutiful, report } from './servants.ts';

const { days } = house.house;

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
