/** Something in the way. `push` is which way it tips the tray: -1 is left, 1 is right. */
export interface Hazard {
  /** The foot is Sneed's, and trips Jim just as a rug does. Soap makes him skid. One cat, one Sneed and one bucket at most: there is only one of each in the house. */
  kind: 'rug' | 'cat' | 'foot' | 'soap';
  /** How far along the way it is. */
  at: number;
  push: -1 | 1;
}

/** The way from the kitchen to wherever the tea is wanted. */
export interface TrayDef {
  /** What is on the tray, if it is not tea. */
  load?: 'trifle';
  way: readonly { kind: 'passage' | 'stairs'; length: number }[];
  hazards: readonly Hazard[];
}

/** Every number worth tuning. Distances are in paces, and a tilt of 1 is a spill. */
export const TRAY = {
  speed: 1.7,
  /** How fast a tray that is tipping goes on tipping. */
  tip: 2,
  lean: 3.4,
  damping: 1.4,
  /** How much every step rocks it. */
  sway: { passage: 0.45, stairs: 0.95 },
  /** A rucked-up rug is one sudden trip. */
  trip: 0.75,
  /** The cat winds round his ankles for this far, leaning on him all the while. */
  catLength: 2,
  catPush: 1.3,
  /** A soapy puddle this long, which he shoots across this many times faster, with a jolt as his feet go. */
  soapLength: 2.2,
  skid: 1.9,
  slip: 0.6,
  /** Standing still to mop up a spill. */
  mopping: 1.8,
} as const;

export interface TrayInput {
  /** -1 leans left, 1 leans right. */
  lean: number;
  /** Stand still and let it settle. The tea goes on cooling. */
  steady: boolean;
}

export type TrayEvent = { type: Hazard['kind'] | 'spilt' | 'served' };

/**
 * Carrying the tea. Jim walks on by himself, and leans to keep the tray level.
 * A spill only costs time, so he always gets there in the end.
 */
export class Tray {
  readonly def: TrayDef;
  readonly length: number;
  /** How far along the way he is. */
  at = 0;
  /** -1 to 1. Beyond either, the tea is on the floor. */
  tilt = 0;
  private spin = 0;
  spills = 0;
  /** Seconds of mopping still to do. */
  mopping = 0;
  time = 0;
  private readonly pace: number;
  private readonly met = new Set<Hazard>();

  /** `pace` is how quick Jim is on his feet. */
  constructor(def: TrayDef, pace = 1) {
    this.def = def;
    this.pace = pace;
    this.length = def.way.reduce((sum, w) => sum + w.length, 0);
  }

  get done(): boolean {
    return this.at >= this.length;
  }

  /** What is under his feet, and how high up the stairs he has got, in paces. */
  footing(at = this.at): { kind: 'passage' | 'stairs'; height: number } {
    let start = 0;
    let height = 0;
    for (const { kind, length } of this.def.way) {
      const along = Math.min(length, Math.max(0, at - start));
      if (kind === 'stairs') height += along;
      if (at < start + length) return { kind, height };
      start += length;
    }
    return { kind: 'passage', height };
  }

  /** The cat, while it is leaning on him. */
  cat(): Hazard | null {
    return this.def.hazards.find((h) => h.kind === 'cat' && this.at >= h.at && this.at < h.at + TRAY.catLength) ?? null;
  }

  /** Sliding across a soapy puddle. */
  get skidding(): boolean {
    return this.def.hazards.some((h) => h.kind === 'soap' && this.at >= h.at && this.at < h.at + TRAY.soapLength);
  }

  step(input: TrayInput, dt: number): TrayEvent[] {
    if (this.done) return [];
    const events: TrayEvent[] = [];
    this.time += dt;
    if (this.mopping > 0) {
      this.mopping = Math.max(0, this.mopping - dt);
      return events;
    }
    if (input.steady) {
      this.spin -= (6 * this.tilt + 5 * this.spin) * dt;
      this.tilt += this.spin * dt;
      return events;
    }

    this.at += TRAY.speed * this.pace * (this.skidding ? TRAY.skid : 1) * dt;
    let push = TRAY.tip * this.tilt + TRAY.lean * Math.sign(input.lean);
    push += TRAY.sway[this.footing().kind] * Math.sin(this.at * 2.3 + 0.6);
    push += TRAY.catPush * (this.cat()?.push ?? 0);
    for (const h of this.def.hazards) {
      if (this.at < h.at || this.met.has(h)) continue;
      this.met.add(h);
      events.push({ type: h.kind });
      if (h.kind !== 'cat') this.spin += (h.kind === 'soap' ? TRAY.slip : TRAY.trip) * h.push;
    }
    this.spin += (push - TRAY.damping * this.spin) * dt;
    this.tilt += this.spin * dt;
    if (Math.abs(this.tilt) >= 1) {
      this.spills++;
      this.tilt = 0;
      this.spin = 0;
      this.mopping = TRAY.mopping;
      events.push({ type: 'spilt' });
    }
    if (this.done) events.push({ type: 'served' });
    return events;
  }
}
