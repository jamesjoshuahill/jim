import { type Shape, type Vec, clamp, dist, edge, rayHit } from './geometry.ts';
import { PROPS, type PropDef, shapeOf } from './props.ts';

export type Ground = 'wall' | 'floor' | 'flags' | 'yard' | 'pavement' | 'road' | 'gate' | 'exit' | 'square' | 'alley' | 'green' | 'fog' | 'carpet' | 'marble' | 'stairs';

const LEGEND: Readonly<Record<string, Ground>> = {
  '#': 'wall', '.': 'floor', ':': 'flags', ',': 'yard', '-': 'pavement', '=': 'road', G: 'gate', E: 'exit',
  // Fog is a street that carries on, but not for the likes of you.
  o: 'square', ';': 'alley', g: 'green', f: 'fog',
  c: 'carpet', m: 'marble', s: 'stairs',
};

/** Path-finding squares per tile, and the room a body needs around it. */
const FINE = 4;
const BODY = 0.31;

export interface Prop extends PropDef {
  shape: Shape;
}

/**
 * Somewhere to sneak about in. Walls and ground come from a text map; everything
 * else is a prop with a real shape, standing wherever the level puts it.
 */
export class Place {
  readonly width: number;
  readonly height: number;
  readonly props: readonly Prop[];
  gateOpen = false;
  private readonly ground: Ground[];
  private readonly solids: Shape[];
  private readonly opaques: Shape[];
  private readonly partitions: Shape[];
  private readonly nav: { guards: Uint8Array; player: Uint8Array };

  constructor(rows: readonly string[], props: readonly PropDef[]) {
    this.height = rows.length;
    this.width = rows[0]?.length ?? 0;
    this.ground = rows.flatMap((row, y) => {
      if (row.length !== this.width) throw new Error(`Map row ${y} is ${row.length} wide, expected ${this.width}`);
      return [...row].map((ch) => {
        const ground = LEGEND[ch];
        if (!ground) throw new Error(`Unknown map character "${ch}" in row ${y}`);
        return ground;
      });
    });
    this.props = props.map((p) => ({ ...p, shape: shapeOf(p) }));
    this.solids = this.props.filter((p) => PROPS[p.kind].solid).map((p) => p.shape);
    this.opaques = this.props.filter((p) => PROPS[p.kind].opaque).map((p) => p.shape);
    this.partitions = this.props.filter((p) => p.kind === 'partition').map((p) => p.shape);
    this.nav = { guards: this.buildNav(false), player: this.buildNav(true) };
  }

  at(tx: number, ty: number): Ground {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return 'wall';
    return this.ground[ty * this.width + tx]!;
  }

  under(p: Vec): Ground {
    return this.at(Math.floor(p.x), Math.floor(p.y));
  }

  has(ground: Ground): boolean {
    return this.ground.includes(ground);
  }

  /** The middle of all the tiles of one kind of ground. */
  middleOf(ground: Ground): Vec {
    let n = 0;
    const sum = { x: 0, y: 0 };
    this.ground.forEach((g, i) => {
      if (g !== ground) return;
      n++;
      sum.x += (i % this.width) + 0.5;
      sum.y += Math.floor(i / this.width) + 0.5;
    });
    if (n === 0) throw new Error(`No ${ground} on this map`);
    return { x: sum.x / n, y: sum.y / n };
  }

  private wallAt(tx: number, ty: number, gateOpen: boolean): boolean {
    const g = this.at(tx, ty);
    return g === 'wall' || g === 'fog' || (g === 'gate' && !gateOpen);
  }

  /** Moves a round body, sliding along whatever it bumps into. */
  slide(from: Vec, dx: number, dy: number, radius: number): Vec {
    const p = { x: from.x + dx, y: from.y + dy };
    for (let pass = 0; pass < 4; pass++) {
      let touched = false;
      for (const shape of this.near(p, radius)) {
        const { d, nx, ny } = edge(shape, p);
        if (d >= radius) continue;
        p.x += nx * (radius - d + 1e-4);
        p.y += ny * (radius - d + 1e-4);
        touched = true;
      }
      if (!touched) return p;
    }
    // Wedged into a corner too tight for it: stay put.
    return this.fits(p, radius - 0.01, this.gateOpen) ? p : { ...from };
  }

  fits(p: Vec, radius: number, gateOpen: boolean): boolean {
    for (const shape of this.near(p, radius, gateOpen)) if (edge(shape, p).d < radius) return false;
    return true;
  }

  private *near(p: Vec, radius: number, gateOpen = this.gateOpen): Generator<Shape> {
    for (let ty = Math.floor(p.y - radius); ty <= Math.floor(p.y + radius); ty++) {
      for (let tx = Math.floor(p.x - radius); tx <= Math.floor(p.x + radius); tx++) {
        if (this.wallAt(tx, ty, gateOpen)) yield { kind: 'box', x: tx + 0.5, y: ty + 0.5, w: 1, h: 1, angle: 0 };
      }
    }
    yield* this.solids;
  }

  // --- seeing -----------------------------------------------------------

  /** How far a ray gets before something stops it, up to `range`. */
  castRay(from: Vec, angle: number, range: number): number {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    let limit = range;
    for (const shape of this.opaques) limit = Math.min(limit, rayHit(shape, from, dx, dy));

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
      if (t >= limit) return limit;
      if (nextX < nextY) {
        tx += stepX;
        nextX += deltaX;
      } else {
        ty += stepY;
        nextY += deltaY;
      }
      if (this.wallAt(tx, ty, this.gateOpen)) return t;
    }
  }

  clearView(a: Vec, b: Vec): boolean {
    const d = dist(a, b);
    return d === 0 || this.castRay(a, Math.atan2(b.y - a.y, b.x - a.x), d) >= d;
  }

  /** Whether a thin wall stands between them. Thick ones keep things out of reach by themselves. */
  walledOff(a: Vec, b: Vec): boolean {
    const d = dist(a, b);
    return d > 0 && this.partitions.some((shape) => rayHit(shape, a, (b.x - a.x) / d, (b.y - a.y) / d) < d);
  }

  // --- finding the way ----------------------------------------------------

  private buildNav(gateOpen: boolean): Uint8Array {
    const nav = new Uint8Array(this.width * this.height * FINE * FINE);
    for (let i = 0; i < nav.length; i++) nav[i] = this.fits(this.cellCentre(i), BODY, gateOpen) ? 0 : 1;
    return nav;
  }

  private cellCentre(i: number): Vec {
    const w = this.width * FINE;
    return { x: ((i % w) + 0.5) / FINE, y: (Math.floor(i / w) + 0.5) / FINE };
  }

  private cellAt(p: Vec): number {
    return Math.floor(p.y * FINE) * this.width * FINE + Math.floor(p.x * FINE);
  }

  private clearWalk(nav: Uint8Array, a: Vec, b: Vec): boolean {
    const steps = Math.ceil(dist(a, b) * FINE * 2);
    for (let i = 1; i <= steps; i++) {
      if (nav[this.cellAt({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps })]) return false;
    }
    return true;
  }

  /**
   * Waypoints from `from` to `to`. If `to` can't be reached (it is inside a
   * barrel, or past the gate), the path ends at the nearest spot that can.
   * Grown-ups keep to their own patch: for them the gate is always shut.
   */
  findPath(from: Vec, to: Vec, who: 'guards' | 'player' = 'guards'): Vec[] {
    const nav = this.nav[who === 'player' && this.gateOpen ? 'player' : 'guards'];
    const w = this.width * FINE;
    const start = this.cellAt(from);
    const goal = this.cellAt(to);
    const cameFrom = new Int32Array(nav.length).fill(-1);
    cameFrom[start] = start;
    const queue = [start];
    let best = start;
    let bestDist = Infinity;
    for (let head = 0; head < queue.length; head++) {
      const cur = queue[head]!;
      const d = dist(this.cellCentre(cur), to);
      if (d < bestDist && !nav[cur]) {
        best = cur;
        bestDist = d;
      }
      if (cur === goal) {
        if (!nav[cur]) best = cur;
        break;
      }
      for (const next of [cur + 1, cur - 1, cur + w, cur - w]) {
        if (cameFrom[next] !== -1) continue;
        // Someone squeezed against a wall may start in a "blocked" square: let them out.
        if (nav[next] && !(nav[cur] && dist(this.cellCentre(next), from) < 0.6)) continue;
        cameFrom[next] = cur;
        queue.push(next);
      }
    }

    const cells: Vec[] = [];
    for (let cur = best; cur !== start; cur = cameFrom[cur]!) cells.push(this.cellCentre(cur));
    cells.reverse();
    if (best === goal || cells.length === 0) cells.push(best === goal ? { ...to } : this.cellCentre(best));

    // Pull the string tight so people walk naturally instead of in staircases.
    const path: Vec[] = [];
    let anchor = from;
    for (let i = 0; i < cells.length; i++) {
      while (i + 1 < cells.length && this.clearWalk(nav, anchor, cells[i + 1]!)) i++;
      anchor = cells[i]!;
      path.push(anchor);
    }
    return path;
  }
}

/** Something that can turn and walk along a path. */
export interface Walker {
  pos: Vec;
  facing: number;
  moving: boolean;
  path: Vec[];
}

const TURN_SPEED = 7;

export function turnTo(who: Walker, angle: number, dt: number): void {
  const d = (((angle - who.facing + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  who.facing += clamp(d, TURN_SPEED * dt);
}

export function turnTowards(who: Walker, at: Vec, dt: number): void {
  turnTo(who, Math.atan2(at.y - who.pos.y, at.x - who.pos.x), dt);
}

/** Walks along the current path. Returns true once there is nowhere left to go. */
export function followPath(who: Walker, speed: number, dt: number): boolean {
  let left = speed * dt;
  while (left > 0) {
    const next = who.path[0];
    if (!next) return true;
    const d = dist(who.pos, next);
    if (d > 0.01) {
      turnTowards(who, next, dt);
      who.moving = true;
    }
    if (d <= left) {
      who.pos = { ...next };
      who.path.shift();
      left -= d;
    } else {
      who.pos = { x: who.pos.x + ((next.x - who.pos.x) / d) * left, y: who.pos.y + ((next.y - who.pos.y) / d) * left };
      left = 0;
    }
  }
  return false;
}
