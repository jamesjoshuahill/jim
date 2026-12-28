import assert from 'node:assert/strict';
import { test } from 'node:test';
import { house } from '../src/sim/levels/house.ts';
import { dutiful, onDay, report } from './servants.ts';

const { days } = house.house;

test('even a famished servant who never eats can finish every day', (t) => {
  for (const rank of days.keys()) {
    const p = dutiful(onDay(rank), 0, true);
    t.diagnostic(report([p]));
    assert.ok(p.verdict?.good);
  }
});
