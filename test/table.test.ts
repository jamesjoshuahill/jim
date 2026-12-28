import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pace } from '../src/sim/hunger.ts';
import { house } from '../src/sim/levels/house.ts';
import { PIECES, SPOTS, TABLE, Table, type TableDef } from '../src/sim/table.ts';
import { DT, setTable } from './helpers.ts';

const def: TableDef = { places: 2, drawing: { fork: 'left', knife: 'farRight', spoon: 'right', glass: 'corner' } };
const still = { dx: 0, dy: 0, drop: false };

test('the right thing in the right place stays there', () => {
  const t = new Table(def);
  const piece = t.holding!;
  Object.assign(t.hand, t.spotAt(t.plates[0]!, def.drawing[piece]));
  assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['placed']);
  assert.equal(t.laid.length, 1);
  assert.equal(t.tray.length, 7);
});

test('the wrong place wobbles, and the thing comes back', () => {
  const t = new Table(def);
  const piece = t.holding!;
  Object.assign(t.hand, t.spotAt(t.plates[0]!, 'farLeft'));
  assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['wobbled']);
  assert.deepEqual([t.laid.length, t.tray.length, t.mistakes], [0, 8, 1]);
  assert.equal(t.tray.at(-1), piece);
});

test('nothing happens to something put down in the middle of nowhere', () => {
  const t = new Table(def);
  Object.assign(t.hand, { x: 0, y: 0 });
  assert.deepEqual(t.step({ ...still, drop: true }, DT).map((e) => e.type), ['missed']);
  assert.equal(t.tray.length, 8);
});

test('every table has one of everything for each place, and room for it', () => {
  for (let places = 1; places <= 6; places++) {
    const t = new Table({ ...def, places });
    for (const p of PIECES) assert.equal(t.tray.filter((q) => q === p).length, places);
    for (const plate of t.plates) {
      for (const spot of Object.keys(SPOTS) as (keyof typeof SPOTS)[]) {
        const at = t.spotAt(plate, spot);
        assert.ok(at.x >= 0 && at.x <= TABLE.width && at.y >= 0 && at.y <= TABLE.height, `${places} places: ${spot}`);
      }
    }
  }
});

test('every table in the house can be set without hurrying, even while famished', (t) => {
  for (const job of house.jobs) {
    if (job.game?.kind !== 'table') continue;
    assert.equal(new Set(Object.values(job.game.table.drawing)).size, PIECES.length, 'nothing goes on top of anything else');
    const table = new Table(job.game.table, pace(0));
    const seconds = setTable(table);
    t.diagnostic(`${job.id}: ${seconds.toFixed(0)}s`);
    assert.ok(table.done && table.mistakes === 0 && seconds < 60);
  }
});

test('even somebody who only guesses gets there in the end', () => {
  const table = new Table(def);
  const spots = Object.keys(SPOTS) as (keyof typeof SPOTS)[];
  let seed = 7;
  const random = (n: number): number => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  for (let guesses = 0; guesses < 2000 && !table.done; guesses++) {
    Object.assign(table.hand, table.spotAt(table.plates[random(2)]!, spots[random(6)]!));
    table.step({ ...still, drop: true }, DT);
    for (let t = 0; t < TABLE.wobble + 0.1; t += DT) table.step(still, DT);
  }
  assert.ok(table.done && table.mistakes > 0, `${table.tray.length} left`);
});
