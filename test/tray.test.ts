import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pace } from '../src/sim/hunger.ts';
import { TRIFLE_WAY } from '../src/sim/finale.ts';
import { house } from '../src/sim/levels/house.ts';
import { TRAY, Tray, type TrayDef } from '../src/sim/tray.ts';
import { DT, carryTea } from './helpers.ts';

const flat: TrayDef = { way: [{ kind: 'passage', length: 20 }], hazards: [] };
const limits = new Map(house.house.days.flatMap((d) => (d.bells ?? []).map((b) => [b.job, b.limit] as const)));
const teas = house.jobs.flatMap((j) => (j.game?.kind === 'tray' ? [{ id: j.id, tray: j.game.tray, limit: limits.get(j.id)! }] : []));

const steps = (t: Tray, seconds: number, input = { lean: 0, steady: false }): string[] =>
  Array.from({ length: Math.round(seconds / DT) }, () => t.step(input, DT)).flat().map((e) => e.type);

test('leaning tips the tray that way, and too far is a spill', () => {
  const t = new Tray(flat);
  steps(t, 0.3, { lean: 1, steady: false });
  assert.ok(t.tilt > 0);
  assert.ok(steps(t, 2, { lean: 1, steady: false }).includes('spilt'));
});

test('a spill stops him while he mops, and leaves the tray level', () => {
  const t = new Tray(flat);
  while (t.spills === 0) t.step({ lean: 1, steady: false }, DT);
  const { at } = t;
  steps(t, TRAY.mopping - 0.1);
  assert.deepEqual([t.at, t.tilt], [at, 0]);
  steps(t, 0.5);
  assert.ok(t.at > at);
});

test('standing still steadies the tray, but takes time', () => {
  const t = new Tray(flat);
  while (Math.abs(t.tilt) < 0.6) t.step({ lean: 1, steady: false }, DT);
  const { at, time } = t;
  steps(t, 2, { lean: 0, steady: true });
  assert.ok(Math.abs(t.tilt) < 0.1);
  assert.equal(t.at, at);
  assert.ok(t.time > time + 1.9 && t.spills === 0);
});

test('the rug, the cat and the soap each push the way they say', () => {
  for (const kind of ['rug', 'cat', 'soap'] as const) for (const push of [-1, 1] as const) {
    const [plain, pushed] = [new Tray(flat), new Tray({ ...flat, hazards: [{ kind, at: 0.2, push }] })];
    steps(plain, 0.6);
    assert.ok(steps(pushed, 0.6).includes(kind));
    assert.equal(Math.sign(pushed.tilt - plain.tilt), push);
  }
});

test('someone sensible beats every bell with time to spare, even while famished', (t) => {
  for (const { id, tray, limit } of teas) {
    for (const energy of [0, 60]) {
      const carried = new Tray(tray, pace(energy));
      const seconds = carryTea(carried);
      t.diagnostic(`${id}, energy ${energy}: ${seconds.toFixed(0)}s of ${limit}, ${carried.spills} spills`);
      // Half a minute is plenty to reach the kitchen from anywhere.
      assert.ok(carried.done && seconds < limit - 40);
    }
  }
});

test('even someone who never leans gets there in the end, wearing most of it', (t) => {
  for (const { id, tray } of teas) {
    const carried = new Tray(tray, pace(0));
    while (!carried.done && carried.time < 300) carried.step({ lean: 0, steady: false }, DT);
    t.diagnostic(`${id}: ${carried.time.toFixed(0)}s, ${carried.spills} spills`);
    assert.ok(carried.done && carried.spills > 2);
  }
});

test('every hazard is on the way, and the stairs only go up', () => {
  for (const { tray } of teas) {
    const t = new Tray(tray);
    for (const h of tray.hazards) assert.ok(h.at > 0 && h.at + TRAY.catLength < t.length);
    for (let at = 0; at < t.length; at++) assert.ok(t.footing(at + 1).height >= t.footing(at).height);
  }
});

test('soap sends him skidding along, but only as far as the puddle goes', () => {
  const t = new Tray({ ...flat, hazards: [{ kind: 'soap', at: 1, push: 1 }] });
  const pace = (): number => {
    const from = t.at;
    t.step({ lean: 0, steady: false }, DT);
    t.tilt = 0;
    return (t.at - from) / DT;
  };
  while (t.at < 1) assert.ok(Math.abs(pace() - TRAY.speed) < 1e-6);
  while (t.skidding) assert.ok(Math.abs(pace() - TRAY.speed * TRAY.skid) < 1e-6);
  assert.ok(t.at >= 1 + TRAY.soapLength && t.at < 1.2 + TRAY.soapLength);
  assert.ok(Math.abs(pace() - TRAY.speed) < 1e-6);
});

test('nobody meets two cats, two Sneeds or two buckets on one trip', () => {
  const ways = [...teas.map((tea) => tea.tray), TRIFLE_WAY];
  for (const { hazards } of ways) for (const kind of ['cat', 'foot', 'soap'] as const) {
    assert.ok(hazards.filter((h) => h.kind === kind).length <= 1, kind);
  }
  assert.ok(ways.some((w) => w.hazards.some((h) => h.kind === 'soap')));
});
