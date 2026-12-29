import { type Vec, dist, edge } from './geometry.ts';
import type { BellDef, ClueDef, DayDef, GoodDef, HouseDef, JimLook, JobDef, Rudeness, RoomDef, ShopDef } from './level.ts';
import { type Prop, followPath, turnTowards } from './place.ts';
import { TUNING, type Guard, type JobSpot, type Kid, type World } from './world.ts';

/** This many black marks make a bad day, and send you straight to bed. */
export const TOO_MANY_MARKS = 3;

/** What lasts from one day in service to the next. */
export interface HouseState {
  /** 0 is the bottom. */
  rank: number;
  /** Days worked, good and bad, including today. A day done again is a new one: he has slept, and what changes daily changes. */
  day: number;
  coins: number;
  /** Things bought, which are never taken away. */
  belongings: readonly string[];
  /** Clues found to the gentleman's secret. */
  clues: readonly string[];
  /** Everything ever pinched here. */
  timesPinched: number;
  /** Asked to the study after his first good day at the top, until the party is over. Not there before that. */
  party?: 'invited' | 'over';
  /** Nights the mouse has been trained. Not there before the first. */
  lessons?: number;
}

export const NEW_SERVANT: HouseState = { rank: 0, day: 1, coins: 0, belongings: [], clues: [], timesPinched: 0 };

const count = (v: unknown, least: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= least;
const words = (v: unknown): v is string[] => Array.isArray(v) && v.every((w) => typeof w === 'string');

/** Saved progress, or null if it is not something this game could have saved. */
export function readState(saved: unknown, def: HouseDef): HouseState | null {
  if (typeof saved !== 'object' || saved === null) return null;
  const { rank, day, coins, belongings, clues, timesPinched, party, lessons } = saved as Record<string, unknown>;
  if (!count(rank, 0) || rank >= def.ranks.length || !count(day, 1) || !count(coins, 0) || !count(timesPinched, 0)) return null;
  if (!words(belongings) || !words(clues)) return null;
  return { rank, day, coins, belongings: [...belongings], clues: [...clues], timesPinched, ...((party === 'invited' || party === 'over') && { party }), ...(count(lessons, 0) && { lessons }) };
}

/** A line in the butler's book. */
export interface BlackMark {
  why: 'pinching' | 'trespassing' | 'late' | Rudeness;
  /** The room, for trespassing, or the job he was late with. */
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
  /** What stayed hidden in a deep apron pocket. */
  kept: string | null;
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
  /** Bedtime struck before the work was done. */
  outOfTime: boolean;
  /** That was a good day at the best job there is. */
  finished: boolean;
  /** What he lies awake thinking about, if he found a clue today. */
  musing: string | null;
  /** For tomorrow, and for saving. */
  next: HouseState;
}

export type HouseAction =
  | { kind: 'sleep'; at: Vec }
  | { kind: 'spoon'; index: number; at: Vec }
  | { kind: 'clue'; clue: ClueDef; at: Vec }
  | { kind: 'shop'; shop: ShopDef; at: Vec };

export type HouseEvent =
  /** Stepped into a room he may not be in. */
  | { type: 'trespass'; room: RoomDef }
  | { type: 'houseJobDone'; job: JobDef; left: number }
  /** The butler's warning, before going to bed with work undone. */
  | { type: 'notDone'; undone: readonly JobDef[] }
  | { type: 'rings'; bell: BellDef }
  | { type: 'late'; job: JobDef; marks: number }
  /** Not long until bedtime, with work still to do. */
  | { type: 'nearlyBedtime' }
  /** The clock has struck, and the work is not done. */
  | { type: 'bedtimeStruck' }
  /** One of the staff saw him run, eat or blow a raspberry, and it has gone in the book. */
  | { type: 'sawRude'; guard: Guard; why: Rudeness }
  /** The gentleman himself saw it, which is worse. */
  | { type: 'displeased'; kid: Kid; why: Rudeness; line: string }
  /** The rival sets out to undo something, is caught at it, or gets away with it. */
  | { type: 'sneaksOff' | 'foiled'; kid: Kid; line: string }
  | { type: 'spoilt'; spot: JobSpot; words: string }
  | { type: 'gotSpoon'; index: number }
  | { type: 'spoonMissed'; guard: Guard }
  | { type: 'foundClue'; clue: ClueDef }
  | { type: 'pedlarCame'; cry: string }
  | { type: 'pedlarMet'; line: string }
  | { type: 'openShop'; shop: ShopDef }
  | { type: 'bedtime'; verdict: Verdict };

/** The belongings that change how he gets about. */
export const SLIPPERS = 'slippers';
export const POCKET = 'pocket';
/** The one that has to be trained at bedtime. */
export const MOUSE = 'mouse';
/** The one that lights his room. */
export const CANDLE = 'candle';
export const SPOON = 'silver spoon';

/** How long the butler's warning lasts: Space again within it means bed. */
const WARNING = 8;
/** Seconds before bedtime that Jim starts to worry. */
export const NEARLY_BEDTIME = 30;
/** With nothing else left to do, a bell rings after this long. */
const LULL = 3;
/** The rival's sneaking speed, how long he takes to spoil something, and how near Jim has to be to catch him. */
const SNEAK = { speed: 1.9, spoils: 5, near: 3.5 } as const;
/** On the first morning the pedlar lets Jim speak first, talks to him when he is near, and goes once he is indoors and too far off to see it. */
const MEETING = { after: 3.6, near: 8, gone: 13 } as const;
/** How near the butler has to pass to see that a spoon has gone. */
const COUNTS = 4.5;
/** Seconds of running in somebody's sight that earn a mark, and how long before it can earn another. */
export const RUNNING = { seen: 0.35, again: 6 } as const;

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
  /** What is in his sock this minute. Today's wages are not, until bedtime. */
  coins: number;
  readonly belongings: string[];
  readonly clues: string[];
  /** The bell that has rung and not been answered, and the seconds left. Null once he is late. */
  bell: { def: BellDef; left: number } | null = null;
  private readonly bellsToCome: BellDef[];
  private clock = 0;
  /** Seconds until bedtime, or null if today has no end. It stops once the work is done. */
  timeLeft: number | null;
  private worried = false;
  private lull = 0;
  private readonly run = { seen: 0, again: 0 };
  /** Seconds until the gentleman has more to say about a noise, and how often he has told Jim off. */
  private readonly grand = { quiet: 0, said: 0 };
  /** Silver spoons up his sleeve. */
  silver = 0;
  readonly spoonsGone = new Set<number>();
  private readonly spoonsCounted = new Set<number>();
  /** The butler knows that a spoon is missing, and has a good idea where it is. */
  private spoonHunt = false;
  pedlarHere = false;
  /** The first morning, until the pedlar has said who she is and gone on her way. */
  private meeting: 'waiting' | 'met' | 'over' = 'over';
  private musing: string | null = null;
  private readonly mischief: { over: boolean; wait: number; spot: JobSpot | null; progress: number } = { over: false, wait: 0, spot: null, progress: 0 };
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
    this.timeLeft = this.today.length ?? null;
    this.coins = state.coins;
    this.belongings = [...state.belongings];
    this.clues = [...state.clues];
    this.bellsToCome = [...this.today.bells ?? []];
    if (def.pedlar && state.day === 1) {
      this.pedlarHere = true;
      this.meeting = 'waiting';
    }
  }

  get rank(): string {
    return this.def.ranks[this.state.rank]!;
  }

  /** His clothes go with the job, so a demotion takes them away again. */
  get wears(): JimLook {
    return this.today.wears ?? 'child';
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

  /** Whether Jim is somewhere his rank allows, so that nobody minds him. */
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

  /** Whether a job can be started yet. Some wait for a bell. */
  ready(job: JobDef): boolean {
    return !this.bellsToCome.some((b) => b.job === job.id);
  }

  /** Something lost is in only one of the places it might be, and only on the day it is looked for. */
  isHere(prop: Prop): boolean {
    const job = this.world.level.jobs.find((j) => j.fetch?.lost && j.fetch.from === prop.kind);
    return !job || (this.today.jobs.includes(job.id) && prop.id === this.lostAt(job));
  }

  /** Where today's lost thing is, by the `id` of the prop. */
  lostAt({ fetch }: JobDef): string | null {
    const places = Object.keys(fetch?.lost ?? {});
    return places[this.state.day % places.length] ?? null;
  }

  /** The butler, or whoever counts the spoons, looking for the one up Jim's sleeve. */
  isHunting(guard: Guard): boolean {
    return this.spoonHunt && this.silver > 0 && guard.def.id === this.def.spoons?.counter;
  }

  bed(): Prop {
    const bed = this.world.place.props.find((p) => p.kind === 'cot');
    if (!bed) throw new Error('No bed for Jim');
    return bed;
  }

  // --- what Space does ------------------------------------------------------

  offers(offer: (score: number, option: HouseAction) => void): void {
    const bed = this.bed();
    offer(edge(bed.shape, this.world.player.pos).d / TUNING.touch, { kind: 'sleep', at: bed });
    const { pos } = this.world.player;
    const { spoons, clues, pedlar, cook } = this.def;
    spoons?.at.forEach((at, index) => {
      if (!this.spoonsGone.has(index)) offer(dist(pos, at) / TUNING.reach, { kind: 'spoon', index, at });
    });
    for (const clue of clues ?? []) if (this.canFind(clue)) offer(dist(pos, clue) / TUNING.reach, { kind: 'clue', clue, at: clue });
    if (pedlar && this.pedlarHere) offer(dist(pos, pedlar) / (TUNING.reach + 0.3), { kind: 'shop', shop: pedlar.shop, at: pedlar });
    const seller = this.world.guards.find((g) => g.def.id === cook?.guard);
    // She walks about, so anything else in reach comes first.
    if (cook && seller?.mode === 'patrol') offer(0.4 + (dist(pos, seller.pos) / (TUNING.reach + 0.2)) * 0.6, { kind: 'shop', shop: cook.shop, at: seller.pos });
  }

  canFind(clue: ClueDef): boolean {
    return !this.clues.includes(clue.id) && this.mayEnter(clue);
  }

  act(action: HouseAction): void {
    if (action.kind === 'spoon') {
      this.takeSpoon(action.index);
      return;
    }
    if (action.kind === 'clue') {
      this.clues.push(action.clue.id);
      this.musing = action.clue.musing;
      this.world.emit({ type: 'foundClue', clue: action.clue });
      return;
    }
    if (this.world.guards.some((g) => g.mode === 'chase')) {
      this.world.emit({ type: 'notNow' });
      return;
    }
    if (action.kind === 'shop') {
      this.world.emit({ type: 'openShop', shop: action.shop });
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

  private takeSpoon(index: number): void {
    this.spoonsGone.add(index);
    this.silver++;
    this.pinchedToday++;
    this.lastTrespass = null;
    this.world.emit({ type: 'gotSpoon', index });
    this.world.cryThief();
  }

  /** What would happen if he asked for it: belongings are bought once, and food as often as he likes. */
  canBuy({ id, food, price }: GoodDef): 'yes' | 'poor' | 'have' {
    if (!food && this.belongings.includes(id)) return 'have';
    return this.coins < price ? 'poor' : 'yes';
  }

  buy(good: GoodDef): boolean {
    if (this.canBuy(good) !== 'yes') return false;
    this.coins -= good.price;
    if (good.food) this.world.player.food.push(good.id);
    else this.belongings.push(good.id);
    return true;
  }

  sellSpoon({ spoons }: ShopDef): boolean {
    if (!spoons || this.silver === 0) return false;
    this.silver--;
    this.coins += spoons.price;
    return true;
  }

  took(name: string): void {
    this.loot.push(name);
    this.pinchedToday++;
    this.lastTrespass = null; // pinching is the worse of the two, until he is seen lingering
  }

  workDone({ job }: JobSpot): void {
    if (this.world.spots.some((s) => s.job === job && !s.done)) return;
    if (this.bell?.def.job === job.id) this.bell = null;
    this.world.emit({ type: 'houseJobDone', job, left: this.undone().length });
  }

  // --- time passing ---------------------------------------------------------

  update(dt: number): void {
    this.warned = Math.max(0, this.warned - dt);
    this.clock += dt;
    this.updateBells(dt);
    this.countSpoons();
    this.grand.quiet = Math.max(0, this.grand.quiet - dt);
    this.watchForRunning(dt);
    this.meetPedlar();
    if (this.def.pedlar && !this.pedlarHere && this.undone().length === 0) {
      this.pedlarHere = true;
      this.world.emit({ type: 'pedlarCame', cry: this.def.pedlar.cry });
    }
    const room = this.roomAt(this.world.player.pos);
    if (room && !this.allowed) {
      if (room !== this.lastIn) this.world.emit({ type: 'trespass', room });
      this.lastTrespass = room;
    }
    if (room) this.lastIn = room;
    this.watchTheClock(dt);
    if (this.sentToBed || this.outOfTime) this.goToBed();
  }

  /** Bedtime comes to everybody, but the evening is Jim's own once the work is done. */
  private watchTheClock(dt: number): void {
    if (this.timeLeft === null || this.undone().length === 0) return;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft === 0) this.world.emit({ type: 'bedtimeStruck' });
    else if (!this.worried && this.timeLeft <= NEARLY_BEDTIME) {
      this.worried = true;
      this.world.emit({ type: 'nearlyBedtime' });
    }
  }

  /** How far through the day it is, for a clock. */
  get dayTime(): { left: number; length: number } | null {
    return this.timeLeft === null ? null : { left: this.timeLeft, length: this.today.length! };
  }

  private get outOfTime(): boolean {
    return this.timeLeft === 0 && this.undone().length > 0;
  }

  /** Otherwise he might never know that she comes, as nothing else brings him to the yard after work. */
  private meetPedlar(): void {
    const { pedlar } = this.def;
    if (!pedlar || this.meeting === 'over') return;
    const { pos } = this.world.player;
    const away = dist(pos, pedlar);
    if (this.meeting === 'met') {
      if (away < MEETING.gone || this.roomAt(pos) === this.roomAt(pedlar)) return;
      this.meeting = 'over';
      this.pedlarHere = false;
    } else if (this.clock >= MEETING.after && away < MEETING.near && this.world.place.clearView(pedlar, pos)) {
      this.meeting = 'met';
      this.world.emit({ type: 'pedlarMet', line: pedlar.meets });
    }
  }

  private updateBells(dt: number): void {
    if (this.bell) {
      this.runDown(dt);
      return;
    }
    const [next] = this.bellsToCome;
    if (!next) return;
    this.lull = this.undone().some((j) => this.ready(j)) ? 0 : this.lull + dt;
    if (this.clock < next.at && this.lull < LULL) return;
    this.bellsToCome.shift();
    this.bell = { def: next, left: next.limit };
    this.world.emit({ type: 'rings', bell: next });
  }

  private runDown(seconds: number): void {
    if (!this.bell) return;
    this.bell.left -= seconds;
    if (this.bell.left > 0) return;
    // One mark, and no more: the job still has to be done, but there is no hurry now.
    const job = this.world.jobs.find((j) => j.id === this.bell!.def.job)!;
    this.bell = null;
    this.addMark({ why: 'late', where: job.title, by: 'Mr Starch' });
    this.world.emit({ type: 'late', job, marks: this.marks.length });
  }

  /** A small game runs on its own clock, but bedtime gets nearer and the tea cools all the same. Other bells wait. */
  spent(job: JobDef, seconds: number): void {
    // If bedtime passes meanwhile, the job in hand still counts. It strikes at the next step.
    if (this.timeLeft !== null) this.timeLeft = Math.max(0, this.timeLeft - seconds);
    if (this.bell?.def.job === job.id) this.runDown(seconds);
  }

  /** The book has room for three, and the third means bed anyway. */
  private addMark(mark: BlackMark, times = 1): void {
    for (let i = 0; i < times && !this.sentToBed; i++) this.marks.push(mark);
  }

  private get chased(): boolean {
    return this.world.guards.some((g) => g.mode === 'chase');
  }

  /**
   * Whoever would see bad manners this instant. Not in a chase, and the staff only where he is allowed:
   * there, being caught is what costs a mark. The gentleman never chases, so he minds it anywhere.
   */
  private witness(): Guard | Kid | null {
    const { world } = this;
    if (this.chased) return null;
    return world.kids.find((k) => k.def.minds && world.notices(k, k.def.minds.cone))
      ?? (this.allowed ? world.guards.find((g) => g.def.staff && world.notices(g, g.def.cone)) : undefined) ?? null;
  }

  /** Something no servant should be seen doing. Returns whoever saw it. */
  misbehave(why: Rudeness): Guard | Kid | null {
    const who = this.witness();
    if (!who) return null;
    if ('nagIn' in who) {
      who.nagIn = TUNING.nagEvery;
      this.addMark({ why, where: null, by: who.def.name });
      this.world.emit({ type: 'sawRude', guard: who, why });
    } else {
      const { marks, saw } = who.def.minds!;
      this.grand.quiet = TUNING.nagEvery;
      this.addMark({ why, where: null, by: who.def.name }, marks);
      this.world.emit({ type: 'displeased', kid: who, why, line: saw[why][this.grand.said++ % saw[why].length]! });
    }
    this.world.glanceAt(who, this.world.player.pos);
    return who;
  }

  /** The gentleman looks round at a noise from Jim, and says so. The staff do it in World. */
  overheard(why: 'running' | 'raspberry', radius: number): void {
    const { world, grand } = this;
    const { pos } = world.player;
    if (this.chased) return;
    for (const kid of world.kids) {
      if (!kid.def.minds || !(world.hears(kid, pos, radius) || (why === 'running' && this.echoes(kid.pos)))) continue;
      world.glanceAt(kid, pos);
      if (grand.quiet > 0) continue;
      grand.quiet = TUNING.nagEvery;
      world.emit({ type: 'kidSays', kid, line: kid.def.minds.heard[why] });
    }
  }

  /** Running fills the room it is in, however big, unless he wears slippers. */
  echoes(ear: Vec): boolean {
    const room = this.roomAt(ear);
    return room !== null && room === this.roomAt(this.world.player.pos) && !this.belongings.includes(SLIPPERS);
  }

  private watchForRunning(dt: number): void {
    const { run, world } = this;
    run.again = Math.max(0, run.again - dt);
    run.seen = world.player.running && run.again === 0 && this.witness() ? run.seen + dt : 0;
    if (run.seen < RUNNING.seen) return;
    Object.assign(run, { seen: 0, again: RUNNING.again });
    this.misbehave('running');
  }

  private countSpoons(): void {
    const { spoons } = this.def;
    const counter = this.world.guards.find((g) => g.def.id === spoons?.counter);
    if (!spoons || counter?.mode !== 'patrol') return;
    for (const i of this.spoonsGone) {
      const at = spoons.at[i]!;
      if (this.spoonsCounted.has(i) || dist(counter.pos, at) > COUNTS || this.roomAt(counter.pos) !== this.roomAt(at)) continue;
      this.spoonsCounted.add(i);
      this.spoonHunt = this.silver > 0;
      this.world.emit({ type: 'spoonMissed', guard: counter });
    }
  }

  // --- the rival ------------------------------------------------------------

  /** Returns true while he is up to something, and not minding anybody else's business. */
  updateRival(kid: Kid, dt: number): boolean {
    const { mischief } = this;
    const { rival } = this.def;
    if (kid.def.id !== rival?.kid) return false;
    if (kid.mode === 'sneaking') {
      this.sneak(kid, rival.foiled, dt);
      return true;
    }
    if (mischief.over || kid.mode !== 'idle' || kid.suspicion > 0) return false;
    const spot = this.spoilable();
    mischief.wait = spot ? mischief.wait + dt : 0;
    if (!spot || mischief.wait < rival.after) return false;
    Object.assign(mischief, { wait: 0, spot, progress: 0 });
    kid.mode = 'sneaking';
    this.world.walkTo(kid, spot.prop);
    this.world.emit({ type: 'sneaksOff', kid, line: rival.sets });
    return true;
  }

  /** A finished job, as far from Jim as possible. Nothing is spoilt once all the work is done. */
  private spoilable(): JobSpot | null {
    const undone = this.undone();
    if (undone.length === 0) return null;
    const { pos } = this.world.player;
    return this.world.spots.filter((s) => s.job.spoilt && !undone.includes(s.job))
      .reduce<JobSpot | null>((a, b) => (a && dist(a.prop, pos) >= dist(b.prop, pos) ? a : b), null);
  }

  private sneak(kid: Kid, foiled: string, dt: number): void {
    const { mischief, world } = this;
    const { spot } = mischief;
    if (!spot || this.undone().length === 0) {
      world.goBackToLoafing(kid);
      return;
    }
    const { player } = world;
    const arrived = followPath(kid, SNEAK.speed, dt);
    const redHanded = (arrived || dist(kid.pos, spot.prop) < 3) && !player.hiddenIn
      && dist(kid.pos, player.pos) < SNEAK.near && world.place.clearView(kid.pos, player.pos);
    if (redHanded) {
      mischief.over = true;
      world.emit({ type: 'foiled', kid, line: foiled });
      world.goBackToLoafing(kid);
      return;
    }
    if (!arrived) return;
    turnTowards(kid, spot.prop, dt);
    mischief.progress += dt;
    if (mischief.progress < SNEAK.spoils) return;
    mischief.over = true;
    spot.done = false;
    spot.progress = 0;
    spot.again = true;
    world.emit({ type: 'spoilt', spot, words: spot.job.spoilt! });
    world.goBackToLoafing(kid);
  }

  // --- being caught, and bed ------------------------------------------------

  scold(guard: Guard): Scolding {
    const { food } = this.world.player;
    const lost: string[] = Array.from({ length: this.silver }, () => SPOON);
    for (const name of this.loot) {
      const i = food.lastIndexOf(name);
      if (i >= 0) lost.push(...food.splice(i, 1));
    }
    this.silver = 0;
    this.spoonHunt = false;
    const kept = this.belongings.includes(POCKET) ? lost.shift() ?? null : null;
    // Somebody caught running from a room he should not have been in is caught for that.
    const pinching = lost.length > 0 || !this.lastTrespass;
    this.loot.length = 0;
    if (kept === SPOON) this.silver = 1;
    else if (kept) {
      food.push(kept);
      this.loot.push(kept);
    }
    const mark: BlackMark = { why: pinching ? 'pinching' : 'trespassing', where: pinching ? null : this.lastTrespass!.name, by: guard.def.name };
    this.addMark(mark);
    this.lastTrespass = null;
    this.lastIn = null;
    return { mark, marks: this.marks.length, lost, kept, toBed: this.sentToBed };
  }

  get sentToBed(): boolean {
    return this.marks.length >= TOO_MANY_MARKS;
  }

  goToBed(): void {
    this.world.phase = 'bed';
    this.world.emit({ type: 'bedtime', verdict: this.verdict() });
  }

  verdict(): Verdict {
    const { def, state, today, coins, belongings, clues, musing } = this;
    const undone = this.undone();
    const good = undone.length === 0 && !this.sentToBed;
    // Nobody rises more than one rank past the last day there is.
    const top = Math.min(def.days.length, def.ranks.length - 1);
    // The jobs go with the rank, so with work left undone he keeps it and tries the same work again, however the day ended.
    const rank = good ? Math.min(Math.max(top, state.rank), state.rank + 1)
      : undone.length > 0 ? state.rank : Math.max(0, state.rank - 1);
    const pay = good ? today.pay : 0;
    const finished = good && state.rank >= def.days.length - 1;
    return {
      good,
      jobs: this.world.jobs.map((job) => ({ title: job.title, done: !undone.includes(job) })),
      marks: this.marks,
      pay,
      from: this.rank,
      to: def.ranks[rank]!,
      move: rank > state.rank ? 'up' : rank < state.rank ? 'down' : 'same',
      outOfTime: this.outOfTime,
      finished,
      musing,
      next: { ...state, rank, day: state.day + 1, coins: coins + pay, belongings: [...belongings], clues: [...clues], timesPinched: this.timesPinched, ...(finished && !state.party && { party: 'invited' }) },
    };
  }
}
