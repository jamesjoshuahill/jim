import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chimney, type ChimneyInput, FLUE } from '../src/sim/chimney.ts';
import { pace } from '../src/sim/hunger.ts';
import { DT, climber } from './helpers.ts';

const STILL: ChimneyInput = { dx: 0, up: 0, hold: false };

/** Runs a chimney with somebody at the controls, checking the walls hold. */
function sweep(speed: number, dodges: boolean, limit = 400): Chimney {
  const c = new Chimney(speed);
  const next = climber(c, dodges);
  while (!c.out && c.time < limit) {
    c.step(next(), DT);
    assert.ok(c.pos.y >= 0 && c.pos.y <= FLUE.height, `height ${c.pos.y}`);
    assert.ok(c.pos.x >= FLUE.half - 1e-9 && c.pos.x <= FLUE.width - FLUE.half + 1e-9, `across ${c.pos.x}`);
  }
  return c;
}
const report = (c: Chimney): string => `${c.out ? 'out' : 'stuck'} in ${c.time.toFixed(0)}s with ${c.slips} slips`;

test('a careful sweep takes about a minute and hardly slips', (t) => {
  const c = sweep(1, true);
  t.diagnostic(report(c));
  assert.ok(c.out && c.time > 40 && c.time < 80, report(c));
  assert.ok(c.slips <= 2, report(c));
});

test('it can always be finished, even famished and never dodging', (t) => {
  for (const [speed, dodges] of [[1, false], [pace(0), true], [pace(0), false], [pace(100), false]] as const) {
    const c = sweep(speed, dodges);
    t.diagnostic(`pace ${speed.toFixed(2)}, ${dodges ? 'dodging' : 'not dodging'}: ${report(c)}`);
    assert.ok(c.out && c.left === 0, report(c));
    if (!dodges) assert.ok(c.slips > 0, 'soot is worth dodging');
  }
});

test('a slip never drops you below the bottom, and costs only a little height', () => {
  const low = new Chimney();
  while (low.time < 30) low.step(STILL, DT);
  assert.ok(low.slips > 0);
  assert.equal(low.pos.y, 0);
  const high = new Chimney();
  high.pos.y = 9;
  while (high.slips === 0) high.step(STILL, DT);
  while (high.sliding > 0) high.step(STILL, DT);
  assert.ok(Math.abs(high.pos.y - (9 - FLUE.slide)) < 0.01, `${high.pos.y}`);
});

test('dust always comes before the soot, long enough to get out of the way', () => {
  const c = new Chimney();
  let warned = 0;
  while (!warned) if (c.step(STILL, DT).some((e) => e.type === 'dust')) warned = c.time;
  while (c.slips === 0) c.step(STILL, DT);
  assert.ok(c.time - warned > FLUE.warning);
  assert.ok((c.time - warned) * FLUE.sideSpeed * pace(0) > (FLUE.half + FLUE.sootRadius) * 2);
});

test('a ledge blocks the way up, and keeps the soot off anyone under it', () => {
  const c = new Chimney();
  const ledge = c.ledges[0]!;
  c.pos.x = 1;
  while (c.time < 12) c.step({ ...STILL, up: 1 }, DT);
  assert.ok(c.pos.y + FLUE.tall <= ledge.y);
  assert.ok(c.pos.y + FLUE.tall > ledge.y - 0.1);
  assert.equal(c.slips, 0);
});

test('brushing takes a moment, keeps its progress, and only works within reach', () => {
  const c = new Chimney();
  c.step({ ...STILL, hold: true }, DT);
  assert.equal(c.brushing, null);
  const patch = c.patches[0]!;
  Object.assign(c.pos, { x: patch.x, y: patch.y - 0.5 });
  for (let i = 0; i < 30; i++) c.step({ ...STILL, hold: true }, DT);
  const { progress } = patch;
  assert.ok(progress > 0 && !patch.done);
  c.step(STILL, DT);
  assert.equal(patch.progress, progress);
  let brushed = false;
  while (!patch.done) brushed = c.step({ ...STILL, hold: true }, DT).some((e) => e.type === 'brushed');
  assert.ok(brushed);
});

test('you cannot climb out until every patch is brushed, and are told so once', () => {
  const c = new Chimney();
  c.pos.y = FLUE.height - 0.1;
  const events = [];
  while (c.time < 1) events.push(...c.step({ ...STILL, up: 1 }, DT));
  assert.equal(events.filter((e) => e.type === 'missedSome').length, 1);
  assert.ok(!c.out);
  for (const p of c.patches) p.done = true;
  assert.ok(c.step(STILL, DT).some((e) => e.type === 'out'));
});
