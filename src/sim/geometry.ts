/** Positions are measured in paces of one doorway's width ("tiles"), as fractions. */
export interface Vec {
  x: number;
  y: number;
}

/** A round thing, or a box turned by `angle` radians. */
export type Shape =
  | { kind: 'circle'; x: number; y: number; r: number }
  | { kind: 'box'; x: number; y: number; w: number; h: number; angle: number };

export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));

/** Signed shortest turn from `from` to `to`, in -PI..PI. */
export function angleDiff(from: number, to: number): number {
  const d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) return d - Math.PI * 2;
  if (d < -Math.PI) return d + Math.PI * 2;
  return d;
}

/** How far a point is from the edge of a shape (negative inside), and which way is out. */
export function edge(shape: Shape, p: Vec): { d: number; nx: number; ny: number } {
  const dx = p.x - shape.x;
  const dy = p.y - shape.y;
  if (shape.kind === 'circle') {
    const d = Math.hypot(dx, dy);
    return d === 0 ? { d: -shape.r, nx: 0, ny: 1 } : { d: d - shape.r, nx: dx / d, ny: dy / d };
  }
  const cos = Math.cos(shape.angle);
  const sin = Math.sin(shape.angle);
  const lx = dx * cos + dy * sin;
  const ly = dy * cos - dx * sin;
  const ox = Math.abs(lx) - shape.w / 2;
  const oy = Math.abs(ly) - shape.h / 2;
  const sx = lx < 0 ? -1 : 1;
  const sy = ly < 0 ? -1 : 1;
  let d: number;
  let nx: number;
  let ny: number;
  if (ox > 0 && oy > 0) {
    d = Math.hypot(ox, oy);
    nx = (ox / d) * sx;
    ny = (oy / d) * sy;
  } else if (ox > oy) {
    [d, nx, ny] = [ox, sx, 0];
  } else {
    [d, nx, ny] = [oy, 0, sy];
  }
  return { d, nx: nx * cos - ny * sin, ny: nx * sin + ny * cos };
}

/** How far along a ray it hits a shape, or Infinity. `dx, dy` is a unit vector. */
export function rayHit(shape: Shape, from: Vec, dx: number, dy: number): number {
  const ox = from.x - shape.x;
  const oy = from.y - shape.y;
  if (shape.kind === 'circle') {
    const b = ox * dx + oy * dy;
    const disc = b * b - (ox * ox + oy * oy - shape.r * shape.r);
    if (disc < 0) return Infinity;
    const t = -b - Math.sqrt(disc);
    return t >= 0 ? t : Infinity;
  }
  const cos = Math.cos(shape.angle);
  const sin = Math.sin(shape.angle);
  let near = -Infinity;
  let far = Infinity;
  for (const [o, v, half] of [
    [ox * cos + oy * sin, dx * cos + dy * sin, shape.w / 2],
    [oy * cos - ox * sin, dy * cos - dx * sin, shape.h / 2],
  ] as const) {
    if (Math.abs(v) < 1e-9) {
      if (Math.abs(o) > half) return Infinity;
      continue;
    }
    const a = (-half - o) / v;
    const b = (half - o) / v;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far && near >= 0 ? near : Infinity;
}
