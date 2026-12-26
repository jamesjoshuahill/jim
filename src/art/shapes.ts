/** Screen units per tile. The sim knows nothing about this. */
export const TILE = 64;
/** Pictures are painted this much finer than they are shown, so they stay crisp. */
export const DETAIL = 1.5;

export type Ctx = CanvasRenderingContext2D;
export type Point = readonly [number, number];

/** Lighter (positive) or darker (negative) version of a #rrggbb colour. */
export function tone(hex: string, by: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const mix = (v: number): number => Math.round(by > 0 ? v + (255 - v) * by : v * (1 + by));
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

/** The same "random" number every time, so nothing changes between visits. */
export function chance(x: number, y = 0, n = 0): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

export function fade(c: Ctx, x0: number, y0: number, x1: number, y1: number, ...colours: string[]): CanvasGradient {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
  return g;
}

/** Light from the upper left, falling across something `r` wide. */
export const rounded = (c: Ctx, x: number, r: number, colour: string): CanvasGradient =>
  fade(c, x - r, 0, x + r, 0, tone(colour, -0.12), tone(colour, 0.16), colour, tone(colour, -0.42));

export function poly(c: Ctx, points: readonly Point[], fill: string | CanvasGradient): void {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** A closed smooth blob through the given points. */
export function blob(c: Ctx, points: readonly Point[], fill: string | CanvasGradient): void {
  const n = points.length;
  const mid = (i: number): Point => {
    const a = points[i % n]!;
    const b = points[(i + 1) % n]!;
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  c.beginPath();
  c.moveTo(...mid(0));
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(...points[i % n]!, ...mid(i));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

export function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
}

export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, turn = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

export function line(c: Ctx, points: readonly number[], colour: string | CanvasGradient, width: number): void {
  c.beginPath();
  c.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i]!, points[i + 1]!);
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

export function curve(c: Ctx, from: Point, bend: Point, to: Point, colour: string, width: number): void {
  c.beginPath();
  c.moveTo(...from);
  c.quadraticCurveTo(...bend, ...to);
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.stroke();
}

export function softShadow(c: Ctx, x: number, y: number, rx: number, ry: number, strength = 0.5): void {
  c.save();
  c.translate(x, y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
  g.addColorStop(0, `rgba(12,8,14,${strength})`);
  g.addColorStop(1, 'rgba(12,8,14,0)');
  c.fillStyle = g;
  c.fillRect(-rx, -rx, rx * 2, rx * 2);
  c.restore();
}

/** Scratches and grain, so that no surface is perfectly flat. */
export function grain(c: Ctx, x: number, y: number, w: number, h: number, seed: number, amount = 1): void {
  const count = Math.round((w * h * amount) / 130);
  for (let i = 0; i < count; i++) {
    c.fillStyle = chance(seed, i, 3) > 0.5 ? 'rgba(255,240,215,0.05)' : 'rgba(10,5,12,0.09)';
    c.fillRect(x + chance(seed, i) * w, y + chance(seed, i, 1) * h, 2 + chance(seed, i, 2) * 12, 1);
  }
}

/** A solid block seen from above and in front, standing at any angle. */
export interface Block {
  w: number;
  h: number;
  angle: number;
  tall: number;
  /** How far off the ground its underside is. */
  lift?: number;
}

/** Paints a block's sides and top. Pass a painter to decorate the top or front face. */
export function block(
  c: Ctx, b: Block, side: string, top: string,
  onFront?: (c: Ctx, w: number, tall: number) => void, onTop?: (c: Ctx, w: number, h: number) => void,
): void {
  const { w, h, angle, tall, lift = 0 } = b;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const at = (x: number, y: number): Point => [x * cos - y * sin, x * sin + y * cos - lift];
  const corners = [at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)] as const;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = corners[i]!;
    const [bx, by] = corners[(i + 1) % 4]!;
    if (ax <= bx) continue; // faces away from us
    const slant = (by - ay) / Math.hypot(bx - ax, by - ay);
    poly(c, [[ax, ay], [bx, by], [bx, by - tall], [ax, ay - tall]],
      fade(c, 0, Math.min(ay, by) - tall, 0, Math.max(ay, by), tone(side, -0.12 - Math.abs(slant) * 0.25), tone(side, -0.4 - Math.abs(slant) * 0.2)));
  }
  if (onFront) {
    const [x, y] = corners[3];
    c.save();
    c.transform(cos, sin, 0, 1, x, y - tall);
    onFront(c, w, tall);
    c.restore();
  }
  c.save();
  c.translate(0, -tall - lift);
  c.rotate(angle);
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, 2);
  c.fillStyle = fade(c, -w / 2, -h / 2, w / 2, h / 2, tone(top, 0.1), tone(top, -0.12));
  c.fill();
  onTop?.(c, w, h);
  c.restore();
}

/** An upright drum: barrels, tubs, the well. */
export function drum(c: Ctx, r: number, squash: number, tall: number, side: string, bulge = 0): void {
  c.beginPath();
  c.moveTo(-r, -tall);
  c.quadraticCurveTo(-r - bulge * 2, -tall / 2, -r, 0);
  c.ellipse(0, 0, r, r * squash, 0, Math.PI, 0, true);
  c.quadraticCurveTo(r + bulge * 2, -tall / 2, r, -tall);
  c.ellipse(0, -tall, r, r * squash, 0, 0, Math.PI, true);
  c.closePath();
  c.fillStyle = rounded(c, 0, r + bulge, side);
  c.fill();
}
