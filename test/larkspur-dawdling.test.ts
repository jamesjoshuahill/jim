import assert from 'node:assert/strict';
import { test } from 'node:test';
import { house } from '../src/sim/levels/house.ts';
import { dutiful, onDay, report } from './servants.ts';

const { days } = house.house;

test('somebody who wastes most of the day is caught out by bedtime', (t) => {
  for (const [rank, day] of days.entries()) {
    const p = dutiful(onDay(rank), day.length! * 0.75);
    t.diagnostic(report([p]));
    assert.ok(p.verdict && !p.verdict.good && p.verdict.outOfTime, report([p]));
  }
});

test('but there is time to look about for a while first', (t) => {
  for (const [rank, day] of days.entries()) {
    const p = dutiful(onDay(rank), day.length! / 4);
    t.diagnostic(report([p]));
    assert.ok(p.verdict?.good, report([p]));
  }
});
