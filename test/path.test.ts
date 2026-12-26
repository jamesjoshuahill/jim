import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Grid } from '../src/sim/grid.ts';
import { findPath } from '../src/sim/path.ts';
import { castRay } from '../src/sim/vision.ts';

const grid = new Grid(['#######', '#..#..#', '#..#..#', '#.....#', '#...O.#', '#######']);
const path = (from: [number, number], to: [number, number]) =>
  findPath((x, y) => grid.solid(x, y), grid.width, grid.height, { x: from[0], y: from[1] }, { x: to[0], y: to[1] });

test('paths go round walls and end on the exact spot', () => {
  const p = path([1.5, 1.5], [5.4, 1.6]);
  assert.ok(p.length > 1);
  assert.deepEqual(p.at(-1), { x: 5.4, y: 1.6 });
});

test('a path to something solid ends in the middle of a neighbouring tile', () => {
  // Starting on the very edge of that tile must not count as having arrived.
  assert.deepEqual(path([3.02, 4.5], [4.5, 4.5]), [{ x: 3.5, y: 4.5 }]);
});

test('rays stop at walls but pass over barrels', () => {
  assert.equal(castRay(grid, { x: 1.5, y: 1.5 }, 0, 9), 1.5);
  assert.equal(castRay(grid, { x: 1.5, y: 4.5 }, 0, 9), 4.5);
});
