import { type Vec, centre, dist } from './grid.ts';

export type SolidAt = (tx: number, ty: number) => boolean;

/** Whether a body `radius` wide can walk straight from a to b. */
export function clearWalk(solid: SolidAt, a: Vec, b: Vec, radius = 0.3): boolean {
  const steps = Math.max(1, Math.ceil(dist(a, b) / 0.15));
  for (let i = 0; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps;
    const y = a.y + ((b.y - a.y) * i) / steps;
    for (const ox of [-radius, radius]) {
      for (const oy of [-radius, radius]) {
        if (solid(Math.floor(x + ox), Math.floor(y + oy))) return false;
      }
    }
  }
  return true;
}

/**
 * Waypoints from `from` towards `to`. If `to` can't be reached (it is inside a
 * barrel, or behind the gate), the path ends at the reachable tile nearest it.
 */
export function findPath(solid: SolidAt, width: number, height: number, from: Vec, to: Vec): Vec[] {
  const start = Math.floor(from.y) * width + Math.floor(from.x);
  const goal = Math.floor(to.y) * width + Math.floor(to.x);
  const cameFrom = new Int32Array(width * height).fill(-1);
  cameFrom[start] = start;
  const queue = [start];
  let best = start;
  let bestDist = Infinity;

  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head]!;
    const cx = cur % width;
    const cy = Math.floor(cur / width);
    const d = dist(centre(cx, cy), to);
    if (d < bestDist) {
      best = cur;
      bestDist = d;
    }
    if (cur === goal) {
      best = cur;
      break;
    }
    for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = ny * width + nx;
      if (cameFrom[next] !== -1 || solid(nx, ny)) continue;
      cameFrom[next] = cur;
      queue.push(next);
    }
  }

  const tiles: Vec[] = [];
  for (let cur = best; cur !== start; cur = cameFrom[cur]!) {
    tiles.push(centre(cur % width, Math.floor(cur / width)));
  }
  tiles.reverse();

  // Pull the string tight so people walk diagonally instead of in staircases.
  const path: Vec[] = [];
  let anchor = from;
  let i = 0;
  while (i < tiles.length) {
    let far = i;
    while (far + 1 < tiles.length && clearWalk(solid, anchor, tiles[far + 1]!)) far++;
    anchor = tiles[far]!;
    path.push(anchor);
    i = far + 1;
  }

  // Finish on the exact spot if it's reachable, otherwise in the middle of the
  // nearest tile, so nobody stops short on a tile's edge.
  const before = path.at(-2) ?? from;
  const last = best === goal && clearWalk(solid, before, to) ? { ...to } : centre(best % width, Math.floor(best / width));
  if (path.length > 0) path[path.length - 1] = last;
  else path.push(last);
  return path;
}
