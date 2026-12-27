import { type Vec, edge } from './geometry.ts';
import type { DayDef, HouseDef, JobDef, RoomDef } from './level.ts';
import type { Prop } from './place.ts';
import { TUNING, type Guard, type JobSpot, type World } from './world.ts';

/** This many black marks make a bad day, and send you straight to bed. */
export const TOO_MANY_MARKS = 3;

/** What lasts from one day in service to the next. */
export interface HouseState {
  /** 0 is the bottom. */
  rank: number;
  /** Days worked, good and bad, including today. */
  day: number;
  coins: number;
  /** Things bought, which are never taken away. */
  belongings: readonly string[];
  /** Clues found to the gentleman's secret. */
  clues: readonly string[];
  /** Everything ever pinched here. */
  timesPinched: number;
}

export const NEW_SERVANT: HouseState = { rank: 0, day: 1, coins: 0, belongings: [], clues: [], timesPinched: 0 };

const count = (v: unknown, least: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= least;
const words = (v: unknown): v is string[] => Array.isArray(v) && v.every((w) => typeof w === 'string');

/** Saved progress, or null if it is not something this game could have saved. */
export function readState(saved: unknown, def: HouseDef): HouseState | null {
  if (typeof saved !== 'object' || saved === null) return null;
  const { rank, day, coins, belongings, clues, timesPinched } = saved as Record<string, unknown>;
  if (!count(rank, 0) || rank >= def.ranks.length || !count(day, 1) || !count(coins, 0) || !count(timesPinched, 0)) return null;
  if (!words(belongings) || !words(clues)) return null;
  return { rank, day, coins, belongings: [...belongings], clues: [...clues], timesPinched };
}

/** A line in the butler's book. */
export interface BlackMark {
  why: 'pinching' | 'trespassing';
  /** The room, for trespassing. */
  where: string | null;
  by: string;
}

/** What being caught in the house cost. */
export interface Scolding {
  mark: BlackMark;
  /** Black marks so far today, counting this one. */
  marks: number;
  /** What was taken back. */
  lost: readonly string[];
  toBed: boolean;
}

/** The butler's opinion, at bedtime. */
export interface Verdict {
  good: boolean;
  jobs: readonly { title: string; done: boolean }[];
  marks: readonly BlackMark[];
  pay: number;
  from: string;
  to: string;
  move: 'up' | 'down' | 'same';
  /** He has been promoted past the last day there is. */
  finished: boolean;
  /** For tomorrow, and for saving. */
  next: HouseState;
}

export type HouseAction = { kind: 'sleep'; at: Vec };

export type HouseEvent =
  /** Stepped into a room he may not be in. */
  | { type: 'trespass'; room: RoomDef }
  | { type: 'houseJobDone'; job: JobDef; left: number }
  /** The butler's warning, before going to bed with work undone. */
  | { type: 'notDone'; undone: readonly JobDef[] }
  | { type: 'bedtime'; verdict: Verdict };

/** How long the butler's warning lasts: Space again within it means bed. */
const WARNING = 8;

/**
 * The rules of service at Larkspur House: ranks, rooms, black marks and bed.
 * Walking, seeing and chasing stay in World, which owns this.
 */
export class House {
  readonly def: HouseDef;
  readonly state: HouseState;
  readonly today: DayDef;
  readonly marks: BlackMark[] = [];
  /** Pinched since he was last caught. Some of it may be eaten by now. */
  private readonly loot: string[] = [];
  private pinchedToday = 0;
  private warned = 0;
  private lastIn: RoomDef | null = null;
  /** The last room he had no business in, for the butler's book. */
  private lastTrespass: RoomDef | null = null;
  private readonly world: World;

  constructor(world: World, def: HouseDef, state: HouseState) {
    this.world = world;
    this.def = def;
    this.state = state;
    // Someone promoted further than the house goes yet does the best work there is.
    this.today = def.days[Math.min(state.rank, def.days.length - 1)]!;
  }

  get rank(): string {
    return this.def.ranks[this.state.rank]!;
  }

  get startsAt(): Vec {
    return this.state.day === 1 ? this.world.level.start : this.def.wakeAt;
  }

  get timesPinched(): number {
    return this.state.timesPinched + this.pinchedToday;
  }

  roomAt({ x, y }: Vec): RoomDef | null {
    return this.def.rooms.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) ?? null;
  }

  mayEnter(at: Vec): boolean {
    const room = this.roomAt(at);
    return !room || this.today.rooms.includes(room.id);
  }

  /** Whether Oliver is somewhere his rank allows, so that nobody minds him. */
  get allowed(): boolean {
    return this.mayEnter(this.world.player.pos);
  }

  /** Today's jobs, and only where today's rank may go. */
  hasWorkAt(job: JobDef, prop: Prop): boolean {
    return this.today.jobs.includes(job.id) && this.mayEnter(prop);
  }

  undone(): JobDef[] {
    return this.world.jobs.filter((job) => this.world.spots.some((s) => s.job === job && !s.done));
  }

  bed(): Prop {
    const bed = this.world.place.props.find((p) => p.kind === 'cot');
    if (!bed) throw new Error('No bed for Oliver');
    return bed;
  }

  // --- what Space does ------------------------------------------------------

  offers(offer: (score: number, option: HouseAction) => void): void {
    const bed = this.bed();
    offer(edge(bed.shape, this.world.player.pos).d / TUNING.touch, { kind: 'sleep', at: bed });
  }

  act(_action: HouseAction): void {
    if (this.world.guards.some((g) => g.mode === 'chase')) {
      this.world.emit({ type: 'notNow' });
      return;
    }
    const undone = this.undone();
    if (undone.length > 0 && this.warned === 0) {
      this.warned = WARNING;
      this.world.emit({ type: 'notDone', undone });
      return;
    }
    this.goToBed();
  }

  took(name: string): void {
    this.loot.push(name);
    this.pinchedToday++;
    this.lastTrespass = null; // pinching is the worse of the two, until he is seen lingering
  }

  workDone({ job }: JobSpot): void {
    if (this.world.spots.some((s) => s.job === job && !s.done)) return;
    this.world.emit({ type: 'houseJobDone', job, left: this.undone().length });
  }

  // --- time passing ---------------------------------------------------------

  update(dt: number): void {
    this.warned = Math.max(0, this.warned - dt);
    const room = this.roomAt(this.world.player.pos);
    if (room && !this.allowed) {
      if (room !== this.lastIn) this.world.emit({ type: 'trespass', room });
      this.lastTrespass = room;
    }
    if (room) this.lastIn = room;
  }

  // --- being caught, and bed ------------------------------------------------

  scold(guard: Guard): Scolding {
    const { food } = this.world.player;
    const lost: string[] = [];
    for (const name of this.loot) {
      const i = food.lastIndexOf(name);
      if (i >= 0) lost.push(...food.splice(i, 1));
    }
    // Somebody caught running from a room he should not have been in is caught for that.
    const pinching = lost.length > 0 || !this.lastTrespass;
    this.loot.length = 0;
    const mark: BlackMark = { why: pinching ? 'pinching' : 'trespassing', where: pinching ? null : this.lastTrespass!.name, by: guard.def.name };
    this.marks.push(mark);
    this.lastTrespass = null;
    this.lastIn = null;
    return { mark, marks: this.marks.length, lost, toBed: this.sentToBed };
  }

  get sentToBed(): boolean {
    return this.marks.length >= TOO_MANY_MARKS;
  }

  goToBed(): void {
    this.world.phase = 'bed';
    this.world.emit({ type: 'bedtime', verdict: this.verdict() });
  }

  verdict(): Verdict {
    const { def, state, today } = this;
    const undone = this.undone();
    const good = undone.length === 0 && !this.sentToBed;
    // Nobody rises more than one rank past the last day there is.
    const top = Math.min(def.days.length, def.ranks.length - 1);
    const rank = good ? Math.min(Math.max(top, state.rank), state.rank + 1) : Math.max(0, state.rank - 1);
    const pay = good ? today.pay : 0;
    return {
      good,
      jobs: this.world.jobs.map((job) => ({ title: job.title, done: !undone.includes(job) })),
      marks: this.marks,
      pay,
      from: this.rank,
      to: def.ranks[rank]!,
      move: rank > state.rank ? 'up' : rank < state.rank ? 'down' : 'same',
      finished: good && rank >= def.days.length,
      next: { ...state, rank, day: state.day + 1, coins: state.coins + pay, timesPinched: this.timesPinched },
    };
  }
}
