import { type Vec, dist } from './geometry.ts';

export type Piece = 'knife' | 'fork' | 'spoon' | 'glass';
export const PIECES: readonly Piece[] = ['knife', 'fork', 'spoon', 'glass'];

/** The spots round a plate. The butler only ever wants something on four of them. */
export type Spot = 'farLeft' | 'left' | 'above' | 'corner' | 'right' | 'farRight';

/** Where each spot is, from the middle of its plate. */
export const SPOTS: Readonly<Record<Spot, Vec>> = {
  farLeft: { x: -1.6, y: 0 },
  left: { x: -1.05, y: 0 },
  above: { x: 0, y: -1.05 },
  corner: { x: 1.6, y: -1.05 },
  right: { x: 1.05, y: 0.1 },
  farRight: { x: 1.6, y: 0.1 },
};

/** Which table to set, and the butler's drawing of how he likes it. */
export interface TableDef {
  places: number;
  drawing: Readonly<Record<Piece, Spot>>;
}

/** Every number worth tuning. The table has its own units: a plate is about 1.4 across. */
export const TABLE = {
  width: 12,
  height: 5.4,
  /** Plates in one row, before a second row is needed. */
  across: 3,
  handSpeed: 5,
  /** How near a spot a thing has to be put down. */
  reach: 0.5,
  /** How long something in the wrong place wobbles before it comes back. */
  wobble: 0.9,
} as const;

export interface TableInput {
  dx: number;
  dy: number;
  /** True only on the step the key went down. */
  drop: boolean;
}

export type TableEvent =
  | { type: 'placed'; piece: Piece; at: Vec }
  | { type: 'wobbled'; piece: Piece; at: Vec }
  | { type: 'missed' | 'finished' };

/**
 * Setting the table. Oliver holds one thing at a time and puts it down where the
 * butler's drawing says. Anything in the wrong place comes back to the tray, so
 * it can always be finished.
 */
export class Table {
  readonly def: TableDef;
  /** The middle of each plate. */
  readonly plates: readonly Vec[];
  readonly hand: Vec = { x: TABLE.width / 2, y: TABLE.height / 2 };
  /** What is still to be put out. The first is in Oliver's hand. */
  readonly tray: Piece[];
  readonly laid: { piece: Piece; plate: number; at: Vec }[] = [];
  wobbling: { piece: Piece; at: Vec; left: number } | null = null;
  time = 0;
  mistakes = 0;
  private readonly pace: number;

  /** `pace` is how quick Oliver is on his feet: hunger slows his hands too. */
  constructor(def: TableDef, pace = 1) {
    this.def = def;
    this.pace = pace;
    const rows = Math.ceil(def.places / TABLE.across);
    const inRow = Math.ceil(def.places / rows);
    this.plates = Array.from({ length: def.places }, (_, i) => ({
      x: (TABLE.width * ((i % inRow) + 0.5)) / inRow,
      y: (TABLE.height * (Math.floor(i / inRow) + 0.5)) / rows + 0.3,
    }));
    // Muddled up, so that each thing sends him somewhere new.
    this.tray = Array.from({ length: def.places }, (_, i) => PIECES.map((_, k) => PIECES[(k * 3 + i * 2 + 1) % PIECES.length]!)).flat();
  }

  get holding(): Piece | null {
    return this.tray[0] ?? null;
  }

  get done(): boolean {
    return this.tray.length === 0;
  }

  /** The nearest spot that is still bare and close enough to the hand. */
  under(): { plate: number; spot: Spot; at: Vec } | null {
    let best: { plate: number; spot: Spot; at: Vec } | null = null;
    let nearest: number = TABLE.reach;
    this.plates.forEach((plate, i) => {
      for (const spot of Object.keys(SPOTS) as Spot[]) {
        const at = this.spotAt(plate, spot);
        const d = dist(at, this.hand);
        if (d >= nearest || this.laid.some((l) => dist(l.at, at) < 0.01)) continue;
        best = { plate: i, spot, at };
        nearest = d;
      }
    });
    return best;
  }

  spotAt(plate: Vec, spot: Spot): Vec {
    return { x: plate.x + SPOTS[spot].x, y: plate.y + SPOTS[spot].y };
  }

  step(input: TableInput, dt: number): TableEvent[] {
    if (this.done) return [];
    this.time += dt;
    const length = Math.hypot(input.dx, input.dy);
    if (length > 0) {
      const stride = (TABLE.handSpeed * this.pace * dt) / length;
      this.hand.x = Math.max(0, Math.min(TABLE.width, this.hand.x + input.dx * stride));
      this.hand.y = Math.max(0, Math.min(TABLE.height, this.hand.y + input.dy * stride));
    }
    if (this.wobbling) {
      this.wobbling.left -= dt;
      if (this.wobbling.left <= 0) this.wobbling = null;
    }
    return input.drop ? this.putDown() : [];
  }

  private putDown(): TableEvent[] {
    const place = this.under();
    if (!place || this.wobbling) return [{ type: 'missed' }];
    const piece = this.tray.shift()!;
    const { at } = place;
    if (this.def.drawing[piece] !== place.spot) {
      this.mistakes++;
      this.wobbling = { piece, at, left: TABLE.wobble };
      this.tray.push(piece);
      return [{ type: 'wobbled', piece, at }];
    }
    this.laid.push({ piece, plate: place.plate, at });
    return [{ type: 'placed', piece, at }, ...(this.done ? [{ type: 'finished' } as const] : [])];
  }
}
