import assert from 'node:assert/strict';
import { test } from 'node:test';
import { house } from '../src/sim/levels/house.ts';
import { onDay, reckless, report } from './servants.ts';

const { days } = house.house;
/** Whether he is caught turns on a second here or there, so it takes a good many tries to tell. */
const DELAYS = Array.from({ length: 16 }, (_, i) => i * 3);

test('a reckless servant is usually sent to bed in disgrace', (t) => {
  for (const rank of days.keys()) {
    const runs = DELAYS.map((d) => reckless(onDay(rank), d));
    t.diagnostic(report(runs));
    assert.ok(runs.filter((p) => p.verdict && !p.verdict.good).length > DELAYS.length / 2, report(runs));
    assert.ok(runs.filter((p) => p.w.timesCaught > 0).length > DELAYS.length / 2, 'and not only for idling');
  }
});
