import { type Vec, dist } from './geometry.ts';

export type Fork = 'fork' | 'fishFork' | 'dessertFork';
export type Glass = 'wineGlass' | 'waterGlass';
export type Piece = Fork | Glass | 'knife' | 'fishKnife' | 'soupSpoon' | 'dessertSpoon';

export const NAMES: Readonly<Record<Piece, string>> = {
  soupSpoon: 'soup spoon', fishKnife: 'fish knife', fishFork: 'fish fork', knife: 'knife', fork: 'fork',
  dessertFork: 'dessert fork', dessertSpoon: 'dessert spoon', wineGlass: 'wine glass', waterGlass: 'water glass',
};
export const PIECES = Object.keys(NAMES) as Piece[];

export interface Dish {
  name: string;
  /** What it is eaten with: never more than one thing for each hand. */
  cutlery: readonly Exclude<Piece, Glass>[];
}

export const COURSES = ['starter', 'main', 'pudding'] as const;
export type Course = (typeof COURSES)[number];
/** What is for dinner. A plain dinner has no starter. There is always wine and water too. */
export type Menu = Readonly<Record<Exclude<Course, 'starter'>, Dish> & { starter?: Dish }>;

// In the order they lie on the table, as the menu shows them.
const KNIFE_AND_FORK = ['fork', 'knife'] as const;
const FISH = ['fishFork', 'fishKnife'] as const;
const FORK_AND_SPOON = ['dessertFork', 'dessertSpoon'] as const;

/** Every main course needs a knife, because the wine glass goes above it. */
export const DISHES: Readonly<Record<Course, readonly Dish[]>> = {
  starter: [
    { name: 'Carrot soup', cutlery: ['soupSpoon'] },
    { name: 'Smoked trout', cutlery: FISH },
    { name: 'Pea soup', cutlery: ['soupSpoon'] },
    { name: 'Ham and pickles', cutlery: KNIFE_AND_FORK },
    { name: 'Oxtail soup', cutlery: ['soupSpoon'] },
  ],
  main: [
    { name: 'Roast chicken', cutlery: KNIFE_AND_FORK },
    { name: 'Baked salmon', cutlery: FISH },
    { name: 'Steak and kidney pie', cutlery: KNIFE_AND_FORK },
    { name: 'Roast beef', cutlery: KNIFE_AND_FORK },
    { name: 'Cod in parsley sauce', cutlery: FISH },
  ],
  pudding: [
    { name: 'Sticky toffee pudding', cutlery: FORK_AND_SPOON },
    { name: 'Raspberry jelly', cutlery: ['dessertSpoon'] },
    { name: 'Apple pie', cutlery: FORK_AND_SPOON },
    { name: 'Chocolate cake', cutlery: ['dessertFork'] },
    { name: 'Lemon ice', cutlery: ['dessertSpoon'] },
    { name: 'Treacle sponge', cutlery: FORK_AND_SPOON },
  ],
};

/** A new menu, with nothing on it from the `last` one. `random` is like Math.random. */
export function planMenu(random: () => number, last: Menu | null = null, courses: TableDef['courses'] = 3): Menu {
  const choose = (course: Course): Dish => {
    const dishes = DISHES[course].filter((d) => d !== last?.[course]);
    return dishes[Math.floor(random() * dishes.length)]!;
  };
  const menu = { main: choose('main'), pudding: choose('pudding') };
  return courses === 2 ? menu : { starter: choose('starter'), ...menu };
}

/** Where each spot is, from the middle of its plate. The sides count outwards from the plate. */
export const SPOTS = {
  left3: { x: -2.3, y: 0.1 },
  left2: { x: -1.7, y: 0.1 },
  left1: { x: -1.1, y: 0.1 },
  right1: { x: 1.1, y: 0.1 },
  right2: { x: 1.7, y: 0.1 },
  right3: { x: 2.3, y: 0.1 },
  above0: { x: 0, y: -1.05 },
  above1: { x: 1.1, y: -1.05 },
  above2: { x: 1.7, y: -1.05 },
  above3: { x: 2.3, y: -1.05 },
} as const satisfies Record<string, Vec>;
export type Spot = keyof typeof SPOTS;
export type Setting = Readonly<Partial<Record<Spot, Piece>>>;

const isFork = (p: Piece): p is Fork => p === 'fork' || p === 'fishFork' || p === 'dessertFork';

/**
 * How one place is laid for a menu. You eat from the outside in, so the pudding's
 * things are nearest the plate. Forks go on the left and the rest on the right,
 * with the wine above the main course's knife and the water to the right of it.
 */
export function settingFor(menu: Menu): Setting {
  const setting: Partial<Record<Spot, Piece>> = {};
  let [left, right, knife] = [0, 0, 0];
  for (const course of ['pudding', 'main', 'starter'] as const) {
    for (const piece of menu[course]?.cutlery ?? []) {
      if (isFork(piece)) setting[`left${++left}` as Spot] = piece;
      else setting[`right${++right}` as Spot] = piece;
    }
    if (course === 'main') knife = right;
  }
  setting[`above${knife}` as Spot] = 'wineGlass';
  setting[`above${knife + 1}` as Spot] = 'waterGlass';
  return setting;
}

/** Which table to set. What goes on it depends on the menu. */
export interface TableDef {
  places: number;
  /** Two leaves out the starter, for a beginner. Three if not given. */
  courses?: 2 | 3;
  /** It was laid once, and the rival has since had some of the things from one place. */
  robbed?: boolean;
}

/** How much of a place the rival takes: enough to notice, but always less than half. */
const TAKEN = 0.4;

/**
 * Which spots of one place he empties: a glass, and the rest cutlery. They come in the
 * order they are put back, from the outside in like the courses, with the glass last.
 */
export function pilfer(setting: Setting, random: () => number): Spot[] {
  const spots = Object.keys(setting) as Spot[];
  const isGlass = (s: Spot): boolean => s.startsWith('above');
  const pick = (from: Spot[]): Spot => from.splice(Math.floor(random() * from.length), 1)[0]!;
  const glass = pick(spots.filter(isGlass));
  const cutlery = spots.filter((s) => !isGlass(s));
  const taken = Array.from({ length: Math.round(spots.length * TAKEN) - 1 }, () => pick(cutlery));
  return [...taken.sort((a, b) => Math.abs(SPOTS[b].x) - Math.abs(SPOTS[a].x)), glass];
}

/** Every number worth tuning. The table has its own units: a plate is about 1.4 across. */
export const TABLE = {
  width: 12,
  height: 5.4,
  /** Plates in one row, before a second row is needed. */
  across: 2,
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
 * Setting the table. Jim holds one thing at a time and puts it down where the
 * menu says it should go. Anything in the wrong place comes back to the tray, so
 * it can always be finished.
 */
export class Table {
  readonly menu: Menu;
  /** What belongs where, at every place alike. */
  readonly setting: Setting;
  /** Where things can be put. The sides have only as many spots as they need, so there is never a gap. */
  readonly spots: readonly Spot[];
  /** The middle of each plate. */
  readonly plates: readonly Vec[];
  readonly hand: Vec = { x: TABLE.width / 2, y: TABLE.height / 2 };
  /** What is still to be put out. The first is in Jim's hand. */
  readonly tray: Piece[];
  readonly laid: { piece: Piece; plate: number; at: Vec }[] = [];
  /** Where the rival took something from. Empty when the table is being set for the first time. */
  readonly taken: readonly Vec[];
  wobbling: { piece: Piece; at: Vec; left: number } | null = null;
  time = 0;
  mistakes = 0;
  private readonly pace: number;

  /** `pace` is how quick Jim is on his feet: hunger slows his hands too. `random` is like Math.random, and decides what has been taken. */
  constructor(def: TableDef, menu: Menu, pace = 1, random: () => number = Math.random) {
    this.menu = menu;
    this.setting = settingFor(menu);
    this.spots = (Object.keys(SPOTS) as Spot[]).filter((s) => s.startsWith('above') || this.setting[s]);
    this.pace = pace;
    const rows = Math.ceil(def.places / TABLE.across);
    const inRow = Math.ceil(def.places / rows);
    this.plates = Array.from({ length: def.places }, (_, i) => ({
      x: (TABLE.width * ((i % inRow) + 0.5)) / inRow,
      y: (TABLE.height * (Math.floor(i / inRow) + 0.5)) / rows + 0.3,
    }));
    if (def.robbed) {
      const plate = Math.floor(random() * def.places);
      const taken = pilfer(this.setting, random);
      this.taken = taken.map((spot) => this.spotAt(this.plates[plate]!, spot));
      this.tray = taken.map((spot) => this.setting[spot]!);
      for (const [i, middle] of this.plates.entries()) {
        for (const [spot, piece] of Object.entries(this.setting) as [Spot, Piece][]) {
          if (i !== plate || !taken.includes(spot)) this.laid.push({ piece, plate: i, at: this.spotAt(middle, spot) });
        }
      }
      return;
    }
    this.taken = [];
    // Muddled up, so that each thing sends him somewhere new.
    // There are 5 to 8 things in a place, and the stride must share no factor with that to reach all of them.
    const pieces = Object.values(this.setting);
    const stride = pieces.length % 5 ? 5 : 3;
    this.tray = Array.from({ length: def.places }, (_, i) => pieces.map((_, k) => pieces[(k * stride + i * 2 + 1) % pieces.length]!)).flat();
  }

  get holding(): Piece | null {
    return this.tray[0] ?? null;
  }

  get done(): boolean {
    return this.tray.length === 0;
  }

  /** What was taken and is not back yet. */
  get gaps(): readonly Vec[] {
    return this.taken.filter((at) => !this.isLaid(at));
  }

  private isLaid(at: Vec): boolean {
    return this.laid.some((l) => dist(l.at, at) < 0.01);
  }

  /** The nearest spot that is still bare and close enough to the hand. */
  under(): { plate: number; spot: Spot; at: Vec } | null {
    let best: { plate: number; spot: Spot; at: Vec } | null = null;
    let nearest: number = TABLE.reach;
    this.plates.forEach((plate, i) => {
      for (const spot of this.spots) {
        const at = this.spotAt(plate, spot);
        const d = dist(at, this.hand);
        if (d >= nearest || this.isLaid(at)) continue;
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
    if (this.setting[place.spot] !== piece) {
      this.mistakes++;
      this.wobbling = { piece, at, left: TABLE.wobble };
      this.tray.push(piece);
      return [{ type: 'wobbled', piece, at }];
    }
    this.laid.push({ piece, plate: place.plate, at });
    return [{ type: 'placed', piece, at }, ...(this.done ? [{ type: 'finished' } as const] : [])];
  }
}
