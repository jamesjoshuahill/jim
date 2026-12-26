import type { Vec } from './geometry.ts';

/** Every number worth tuning in the flue. Distances are in feet or so, times in seconds. */
export const FLUE = {
  width: 5,
  height: 36,
  climbSpeed: 1.5,
  downSpeed: 2.2,
  sideSpeed: 3,
  /** Half as wide as Oliver, and how tall he is with his arms up. */
  half: 0.38,
  tall: 1.35,
  /** How near a patch he has to be to brush it, and how long one takes. */
  reach: 0.95,
  brushTime: 1.4,
  ledgeThick: 0.35,
  /** Dust trickles for this long before the soot comes down. */
  warning: 1.1,
  fallSpeed: 9,
  sootRadius: 0.4,
  /** Soot starts this far above him, and comes this often at the bottom and at the top. */
  dropFrom: 8,
  everyAtBottom: 5,
  everyAtTop: 3.4,
  slide: 1.9,
  slideSpeed: 5,
  /** Nothing can hit him again for this long after a slide. */
  graceTime: 1.2,
} as const;

/** A brick shelf sticking out of one wall. Climb round it, or shelter under it. */
export interface Ledge {
  readonly side: 'left' | 'right';
  readonly y: number;
  readonly out: number;
}

export interface Patch extends Vec {
  progress: number;
  done: boolean;
}

export interface Soot extends Vec {
  /** Seconds of dust left before it falls. */
  warning: number;
}

export interface ChimneyInput {
  dx: number;
  /** Positive is up, towards the daylight. */
  up: number;
  /** The use key: brushes a patch within reach. */
  hold: boolean;
}

export type ChimneyEvent =
  | { type: 'dust' | 'burst'; x: number; y: number }
  | { type: 'hit' | 'missedSome' | 'out' }
  | { type: 'brushed'; left: number };

const LEDGES: readonly Ledge[] = [
  { side: 'left', y: 6.4, out: 2.2 },
  { side: 'right', y: 12.2, out: 2.5 },
  { side: 'left', y: 18, out: 2.6 },
  { side: 'right', y: 23.4, out: 2.2 },
  { side: 'left', y: 29, out: 2.5 },
];

const PATCHES: readonly Vec[] = [
  { x: 3.7, y: 3.6 }, { x: 1.1, y: 9.2 }, { x: 3.8, y: 10.6 }, { x: 1.3, y: 15.4 },
  { x: 3.6, y: 20.4 }, { x: 1.2, y: 22.4 }, { x: 3.8, y: 27 }, { x: 1.4, y: 32.6 },
];

/**
 * The inside of one chimney, seen from the side. `y` is how high Oliver's feet
 * are: 0 is the hearth. A slip only costs height, so it can always be finished.
 */
export class Chimney {
  readonly ledges = LEDGES;
  readonly patches: Patch[] = PATCHES.map((p) => ({ ...p, progress: 0, done: false }));
  soot: Soot[] = [];
  readonly pos: Vec = { x: FLUE.width / 2, y: 0 };
  moving = false;
  brushing: Patch | null = null;
  /** How much further he will slide. */
  sliding = 0;
  grace = 0;
  slips = 0;
  time = 0;
  out = false;
  private nextSoot: number = FLUE.everyAtBottom;
  private drops = 0;
  private atTop = false;
  private events: ChimneyEvent[] = [];
  /** From hunger: how fast he climbs and brushes. */
  private readonly pace: number;

  constructor(pace = 1) {
    this.pace = pace;
  }

  get left(): number {
    return this.patches.filter((p) => !p.done).length;
  }

  /** The patch that holding Space would brush. */
  inReach(): Patch | null {
    let best: Patch | null = null;
    let nearest: number = FLUE.reach;
    for (const patch of this.patches) {
      const d = Math.hypot(patch.x - this.pos.x, patch.y - this.pos.y - FLUE.tall / 2);
      if (patch.done || d >= nearest) continue;
      best = patch;
      nearest = d;
    }
    return best;
  }

  step(input: ChimneyInput, dt: number): ChimneyEvent[] {
    this.events = [];
    if (this.out) return this.events;
    this.time += dt;
    this.moving = false;
    this.brushing = null;
    this.grace = Math.max(0, this.grace - dt);
    if (this.sliding > 0) this.slide(dt);
    else if (input.hold && this.inReach()) this.brush(dt);
    else this.climb(input, dt);
    this.updateSoot(dt);
    this.lookOut();
    return this.events;
  }

  private brush(dt: number): void {
    const patch = this.inReach()!;
    this.brushing = patch;
    patch.progress = Math.min(1, patch.progress + (dt * this.pace) / FLUE.brushTime);
    if (patch.progress < 1) return;
    patch.done = true;
    this.events.push({ type: 'brushed', left: this.left });
  }

  private climb({ dx, up }: ChimneyInput, dt: number): void {
    const { pos } = this;
    const length = Math.max(1, Math.hypot(dx, up));
    const x = Math.min(FLUE.width - FLUE.half, Math.max(FLUE.half, pos.x + (dx / length) * FLUE.sideSpeed * this.pace * dt));
    const y = Math.min(FLUE.height, Math.max(0, pos.y + (up / length) * (up > 0 ? FLUE.climbSpeed : FLUE.downSpeed) * this.pace * dt));
    const before = { ...pos };
    if (!this.blocked(x, pos.y)) pos.x = x;
    if (!this.blocked(pos.x, y)) pos.y = y;
    this.moving = pos.x !== before.x || pos.y !== before.y;
  }

  /** Down he goes, until he has slid far enough or lands on something. */
  private slide(dt: number): void {
    const by = Math.min(this.sliding, FLUE.slideSpeed * dt);
    const y = this.pos.y - by;
    this.sliding -= by;
    if (y <= 0 || this.blocked(this.pos.x, y)) this.sliding = 0;
    else this.pos.y = y;
    if (y <= 0) this.pos.y = 0;
    if (this.sliding === 0) this.grace = FLUE.graceTime;
  }

  private blocked(x: number, y: number): boolean {
    return this.ledges.some((l) => y < l.y + FLUE.ledgeThick && y + FLUE.tall > l.y && this.under(l, x, FLUE.half));
  }

  /** Whether something this wide is in line with a ledge, above or below it. */
  private under(ledge: Ledge, x: number, half: number): boolean {
    return ledge.side === 'left' ? x - half < ledge.out : x + half > FLUE.width - ledge.out;
  }

  private updateSoot(dt: number): void {
    const { pos } = this;
    this.nextSoot -= dt;
    if (this.nextSoot <= 0) {
      const climbed = pos.y / FLUE.height;
      this.nextSoot = FLUE.everyAtBottom + (FLUE.everyAtTop - FLUE.everyAtBottom) * climbed;
      this.drops++;
      this.shakeLoose(pos.x);
      // Higher up it comes two at a time, so there is a wrong way to dodge.
      if (climbed > 0.45) {
        const beside = this.drops % 2 ? 1.15 : -1.15;
        const x = pos.x + beside;
        this.shakeLoose(x < FLUE.sootRadius || x > FLUE.width - FLUE.sootRadius ? pos.x - beside : x);
      }
    }
    this.soot = this.soot.filter((s) => {
      if (s.warning > 0) {
        s.warning -= dt;
        return true;
      }
      const from = s.y;
      s.y -= FLUE.fallSpeed * dt;
      const shelf = this.ledges.find((l) => from >= l.y && s.y <= l.y + FLUE.ledgeThick && this.under(l, s.x, 0));
      if (shelf || s.y <= 0) {
        this.events.push({ type: 'burst', x: s.x, y: shelf ? shelf.y + FLUE.ledgeThick : 0 });
        return false;
      }
      const hits = Math.abs(s.x - pos.x) < FLUE.half + FLUE.sootRadius && s.y < pos.y + FLUE.tall && s.y > pos.y;
      if (!hits || this.sliding > 0 || this.grace > 0) return true;
      this.sliding = FLUE.slide;
      this.slips++;
      this.events.push({ type: 'burst', x: s.x, y: s.y }, { type: 'hit' });
      return false;
    });
  }

  private shakeLoose(x: number): void {
    const y = Math.min(FLUE.height + FLUE.tall + 1, this.pos.y + FLUE.dropFrom);
    this.soot.push({ x, y, warning: FLUE.warning });
    this.events.push({ type: 'dust', x, y });
  }

  private lookOut(): void {
    const top = this.pos.y >= FLUE.height;
    if (top && this.left === 0) {
      this.out = true;
      this.soot = [];
      this.events.push({ type: 'out' });
    } else if (top && !this.atTop) this.events.push({ type: 'missedSome' });
    this.atTop = top;
  }
}
