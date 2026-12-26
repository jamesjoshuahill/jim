import { type Grid, type Vec, dist } from './grid.ts';

/** How far a ray gets before something opaque stops it, up to `range` (grid walk). */
export function castRay(grid: Grid, from: Vec, angle: number, range: number): number {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let tx = Math.floor(from.x);
  let ty = Math.floor(from.y);
  const stepX = dx > 0 ? 1 : -1;
  const stepY = dy > 0 ? 1 : -1;
  const deltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
  const deltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
  let nextX = dx === 0 ? Infinity : (dx > 0 ? tx + 1 - from.x : from.x - tx) * deltaX;
  let nextY = dy === 0 ? Infinity : (dy > 0 ? ty + 1 - from.y : from.y - ty) * deltaY;

  for (;;) {
    const t = Math.min(nextX, nextY);
    if (t >= range) return range;
    if (nextX < nextY) {
      tx += stepX;
      nextX += deltaX;
    } else {
      ty += stepY;
      nextY += deltaY;
    }
    if (grid.opaque(tx, ty)) return t;
  }
}

export function hasLineOfSight(grid: Grid, a: Vec, b: Vec): boolean {
  const d = dist(a, b);
  return d === 0 || castRay(grid, a, Math.atan2(b.y - a.y, b.x - a.x), d) >= d;
}

/** Signed shortest turn from `from` to `to`, in -PI..PI. */
export function angleDiff(from: number, to: number): number {
  const d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) return d - Math.PI * 2;
  if (d < -Math.PI) return d + Math.PI * 2;
  return d;
}

export interface Cone {
  range: number;
  halfAngle: number;
}

export function canSee(grid: Grid, eye: Vec, facing: number, cone: Cone, target: Vec): boolean {
  if (dist(eye, target) > cone.range) return false;
  const angle = Math.atan2(target.y - eye.y, target.x - eye.x);
  return Math.abs(angleDiff(facing, angle)) <= cone.halfAngle && hasLineOfSight(grid, eye, target);
}
