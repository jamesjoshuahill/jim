import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type Vec, dist } from '../src/sim/geometry.ts';
import { Place } from '../src/sim/place.ts';

const rooms = ['#######', '#..#..#', '#..#..#', '#.....#', '#.....#', '#######'];
const near = (a: number, b: number, slack = 0.01): void => assert.ok(Math.abs(a - b) < slack, `${a} is not ${b}`);

test('paths go round walls and end on the exact spot', () => {
  const p = new Place(rooms, []).findPath({ x: 1.5, y: 1.5 }, { x: 5.4, y: 1.6 });
  assert.ok(p.length > 1);
  assert.deepEqual(p.at(-1), { x: 5.4, y: 1.6 });
});

test('a path to something solid ends right beside it', () => {
  const place = new Place(rooms, [{ kind: 'barrel', x: 4.5, y: 4.2 }]);
  const end = place.findPath({ x: 1.5, y: 4.5 }, { x: 4.5, y: 4.2 }).at(-1)!;
  assert.ok(dist(end, { x: 4.5, y: 4.2 }) < 1);
  assert.ok(place.fits(end, 0.3, false));
});

test('sight stops at walls and tall things, at their true edges, but passes over low ones', () => {
  const from = { x: 1.5, y: 3.5 };
  near(new Place(rooms, []).castRay({ x: 1.5, y: 1.5 }, 0, 9), 1.5);
  near(new Place(rooms, [{ kind: 'barrel', x: 4, y: 3.5 }]).castRay(from, 0, 9), 4.5);
  near(new Place(rooms, [{ kind: 'tree', x: 4, y: 3.5 }]).castRay(from, 0, 9), 2.5 - 0.28);
  near(new Place(rooms, [{ kind: 'sheet', x: 4, y: 3.5, w: 2, angle: Math.PI / 2 }]).castRay(from, 0, 9), 2.5 - 0.06);
});

test('bodies slide round a round thing instead of sticking to it', () => {
  const place = new Place(['########', '#......#', '#......#', '#......#', '#......#', '########'], [{ kind: 'well', x: 4, y: 3.1 }]);
  let p: Vec = { x: 1.5, y: 2.8 };
  for (let i = 0; i < 300; i++) {
    p = place.slide(p, 0.04, 0, 0.3);
    assert.ok(dist(p, { x: 4, y: 3.1 }) >= 1.29);
  }
  assert.ok(p.x > 6, `stopped at ${p.x}`);
});
