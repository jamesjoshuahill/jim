import { type Vec, angleDiff, dist, edge } from './geometry.ts';
import { FOOD_FILLS, pace } from './hunger.ts';
import type { Cone, GuardDef, JobDef, KidDef, LevelDef, SmallGame, Waypoint } from './level.ts';
import { Place, type Prop, type Walker, followPath, turnTo, turnTowards } from './place.ts';
import { PROPS } from './props.ts';
import { House, type HouseAction, type HouseEvent, NEW_SERVANT, type HouseState, SLIPPERS, type Scolding } from './house.ts';
import { type Menu, type TableDef, planMenu } from './table.ts';
import { type Folk, Street, type StreetAction, type StreetEvent } from './street.ts';

/** Every number worth tuning. Distances are in tiles, times in seconds. */
export const TUNING = {
  walkSpeed: 2.5,
  runSpeed: 4.1,
  patrolSpeed: 1.5,
  investigateSpeed: 2.3,
  chaseSpeed: 3.3,
  playerRadius: 0.3,
  /** Arm's length to small things, and to the edge of furniture. */
  reach: 1.3,
  touch: 0.7,
  catchDistance: 0.7,
  /** Someone awake notices you this close, whichever way they face. */
  bumpDistance: 0.9,
  /** Bad manners this close are noticed even behind somebody's back. */
  besideDistance: 2,
  /** How long someone looks round for whoever is running. */
  glanceTime: 1.2,
  noticeNear: 0.3,
  noticeFar: 1.2,
  calmPerSecond: 0.5,
  runNoise: 3.6,
  /** Bare boards and high ceilings: at the house running carries further, and fills any room it is in. */
  runNoiseIndoors: 7,
  runNoiseEvery: 0.35,
  /** In soft slippers noise carries this fraction as far. */
  slippers: 0.5,
  raspberryNoise: 7,
  raspberryCooldown: 1.5,
  throwDistance: 5,
  throwNoise: 8,
  bellCooldown: 12,
  /** Noises carry this fraction as far when there is a wall in the way. */
  muffled: 0.6,
  searchTime: 3,
  munchTime: 5,
  caughtTime: 5,
  /** How full the player is, out of 100, and how fast it goes. */
  energyAtStart: 60,
  hungerPerSecond: 0.2,
  hungerRunning: 0.9,
  peckish: 25,
  /** Time to walk away from a finished chore before anyone minds. */
  safeAfterChore: 4,
  /** How long Mr Grubbins yawns and blinks after the key goes, seeing nothing. */
  wakingTime: 3,
  nagEvery: 5,
  sneerEvery: 9,
  sneerDistance: 3.2,
  caneCosts: 30,
  /** Nobody is ever sent to bed more worn out than this. */
  energyAfterCane: 20,
  /** The constable shares his sandwich with a hungry child: there is no food in the street. */
  energyAfterSandwich: 50,
  graceTime: 1.5,
  kidSpeed: 1.2,
  /** The bully outpaces a tiptoeing child, but not a running one. */
  tellSpeed: 3.1,
  tellAgainAfter: 10,
  bribeTime: 45,
  racketNoise: 11,
  racketEvery: 15,
  warnDistance: 7,

  // The streets.
  folkSpeed: 1.1,
  /** How long someone stands and talks to you. */
  chatTime: 4,
  /** Holding Space this long behind someone empties their pocket. */
  pinchTime: 1.5,
  /** Letting go before this much of it is only a tap on the elbow, and they turn round. */
  pinchTap: 0.25,
  /** Any closer than this and they feel you. */
  pinchBump: 0.45,
  /** They notice a hand in their pocket if you are in this view. */
  folkCone: { range: 3, halfAngle: 1.15 },
  /** A keeper or passer-by who has shouted watches their pocket this long. */
  alertTime: 20,
  shoutNoise: 14,
  /** How long a constable who lost you goes on looking for you, and how much faster it passes in the den. */
  policeMemory: 45,
  denCalm: 4,
  dogSpeed: 3.4,
} as const;

export interface Input {
  dx: number;
  dy: number;
  run: boolean;
  /** These are true only on the step the key went down. */
  interact: boolean;
  throwFood: boolean;
  raspberry: boolean;
  eat: boolean;
  /** True for as long as the use key is held down: this is how work gets done. */
  hold: boolean;
}

export const NO_INPUT: Input = {
  dx: 0, dy: 0, run: false, interact: false, throwFood: false, raspberry: false, eat: false, hold: false,
};

export type GuardMode = 'patrol' | 'asleep' | 'investigate' | 'search' | 'munch' | 'chase' | 'waking';

/** Looking round at a noise, without going to see. */
export interface Glance {
  at: Vec;
  left: number;
}

export interface Guard extends Walker {
  readonly def: GuardDef;
  mode: GuardMode;
  /** 0 is oblivious, 1 is "Oi!". */
  suspicion: number;
  routeIndex: number;
  timer: number;
  /** Knows that the key has gone. */
  worried: boolean;
  /** Seconds a constable on the streets will go on suspecting you. */
  wary: number;
  /** Seconds until they next have something to say about your work. */
  nagIn: number;
  /** Where they last saw or heard something. */
  target: Vec | null;
  glance: Glance | null;
}

/** `telling` means running to fetch a grown-up; `bribed` means busy eating; `sneaking` means off to spoil something. */
export type KidMode = 'idle' | 'telling' | 'bribed' | 'sneaking';

export interface Kid extends Walker {
  readonly def: KidDef;
  mode: KidMode;
  suspicion: number;
  routeIndex: number;
  timer: number;
  /** Seconds until they will do their trick again. */
  rest: number;
  linesSaid: number;
  sneerIn: number;
  favourDone: boolean;
  /** Where the bully saw you. */
  sawAt: Vec | null;
  glance: Glance | null;
}

export interface Player {
  pos: Vec;
  facing: number;
  moving: boolean;
  running: boolean;
  hiddenIn: Prop | null;
  hasKey: boolean;
  food: string[];
  /** 0 is famished and slow, 100 is full and quick. */
  energy: number;
  /** Something being fetched for a job. */
  carrying: string | null;
}

/** One place to work, and how far along the work is. */
export interface JobSpot {
  readonly job: JobDef;
  readonly prop: Prop;
  progress: number;
  done: boolean;
  /** It was finished once, until the rival got at it. */
  again: boolean;
  /** What a table was set for, so that putting it right is for the same dinner. */
  menu?: Menu;
}

/** What being caught thieving in the streets cost. Earned coins are never touched. */
export interface Smack {
  stolenCoins: number;
  food: string | null;
}

/** What being caught by the staff cost. */
export interface Punishment {
  lostKey: boolean;
  /** A supper that has been locked away. */
  lockedAway: { name: string; at: Vec } | null;
}

export interface DroppedFood {
  id: number;
  name: string;
  pos: Vec;
}

export type GameEvent =
  | { type: 'noticed' | 'spotted' | 'lostYou' | 'heard' | 'wokeUp' | 'dozedOff' | 'munching' | 'thief' | 'missesKey'; guard: Guard }
  | { type: 'nags'; guard: Guard; about: 'work' | 'idle' | 'running' }
  | { type: 'remarks'; guard: Guard; line: string }
  | { type: 'hid' | 'unhid' | 'gotKey' | 'gateLocked' | 'gateOpened' | 'emptyPockets' | 'raspberry' | 'respawned' | 'won' | 'full' | 'hungry' }
  | { type: 'ate'; name: string }
  | { type: 'fetched'; job: JobDef }
  | { type: 'spotDone'; spot: JobSpot }
  | { type: 'jobDone'; job: JobDef; pay: string }
  | { type: 'allJobsDone'; pay: string }
  | { type: 'gotFood'; name: string; from: Vec }
  | { type: 'threw'; food: DroppedFood; from: Vec }
  | { type: 'bell'; at: Vec }
  | { type: 'kidSays'; kid: Kid; line: string }
  | { type: 'sneers'; kid: Kid; line: string }
  | { type: 'racket' | 'warned' | 'bullySaw' | 'bullyTold' | 'bribed'; kid: Kid }
  | { type: 'caught'; guard: Guard; line: string; punishment: Punishment | null; smack: Smack | null; scolding: Scolding | null }
  /** A job with a small game of its own, which runs while everyone here stands still. */
  | { type: 'playGame'; spot: JobSpot }
  | StreetEvent
  | HouseEvent;

export type Interaction =
  | { kind: 'hide'; prop: Prop; text: string; at: Vec }
  | { kind: 'bell' | 'key' | 'gate'; at: Vec }
  | { kind: 'food'; name: string; at: Vec }
  | { kind: 'dropped'; food: DroppedFood; at: Vec }
  | { kind: 'talk' | 'bribe'; kid: Kid; at: Vec }
  | { kind: 'work' | 'game'; spot: JobSpot; at: Vec }
  | { kind: 'fetch'; job: JobDef; at: Vec }
  | { kind: 'leave'; at: Vec }
  | StreetAction
  | HouseAction;

/** `bed` is the end of a day in service. */
export type Phase = 'playing' | 'caught' | 'won' | 'bed';

export class World {
  readonly level: LevelDef;
  readonly place: Place;
  readonly player: Player;
  readonly guards: Guard[];
  readonly kids: Kid[];
  readonly dropped: DroppedFood[] = [];
  readonly spots: JobSpot[];
  /** Townsfolk, coins and jobs, on a level that has them. */
  readonly street: Street | null;
  /** Rank, rooms and black marks, on a level that has them. */
  readonly house: House | null;
  /** The chores to be done here, which in service depend on the day. */
  readonly jobs: readonly JobDef[];
  /** The spot being worked at this instant. */
  working: JobSpot | null = null;
  /** Hard at work, as far as the staff and the bully can tell. No help once a chase is on. */
  safe = false;
  /** 1 while hard at work, fading to 0 in the moments after a chore is done. */
  safeness = 0;
  private safeFor = 0;
  phase: Phase = 'playing';
  time = 0;
  timesCaught = 0;
  /** True once the player is out in the street, until the staff drag them back. */
  outside = false;
  bellCooldown = 0;

  readonly foodLeft: { name: string; x: number; y: number }[];
  private events: GameEvent[] = [];
  private caughtTimer = 0;
  private grace: number = TUNING.graceTime;
  private stepNoise = 0;
  private raspberryCooldown = 0;
  /** Someone was watching when the player climbed into the hiding place. */
  private seenHiding = false;
  private nextFoodId = 1;
  private punishedInside = false;
  /** A small game that has just been won. */
  private gameWon: { spot: JobSpot; seconds: number } | null = null;

  /** `service` is how far Jim has got at the house, for a level in service. */
  constructor(level: LevelDef, service: HouseState = NEW_SERVANT) {
    this.level = level;
    this.place = new Place(level.map, level.props);
    this.foodLeft = level.food.map((f) => ({ ...f }));
    this.player = {
      pos: { ...level.start },
      facing: Math.PI / 2,
      moving: false,
      running: false,
      hiddenIn: null,
      hasKey: false,
      food: [],
      energy: TUNING.energyAtStart,
      carrying: null,
    };
    this.house = level.house ? new House(this, level.house, service) : null;
    if (this.house) this.player.pos = { ...this.house.startsAt };
    this.jobs = level.jobs.filter((job) => !this.house || this.house.today.jobs.includes(job.id));
    this.spots = this.jobs.flatMap((job) =>
      this.place.props.filter((p) => p.kind === job.at && (!this.house || this.house.hasWorkAt(job, p))).map((prop) => ({ job, prop, progress: 0, done: false, again: false })));
    this.guards = level.guards.map((def) => ({
      def,
      pos: { x: 0, y: 0 },
      facing: 0,
      mode: 'patrol',
      suspicion: 0,
      moving: false,
      path: [],
      routeIndex: 0,
      timer: 0,
      worried: false,
      wary: 0,
      nagIn: 0,
      target: null,
      glance: null,
    }));
    this.kids = level.kids.map((def) => ({
      def,
      pos: { x: 0, y: 0 },
      facing: 0,
      mode: 'idle',
      suspicion: 0,
      moving: false,
      path: [],
      routeIndex: 0,
      timer: 0,
      rest: 0,
      linesSaid: 0,
      sneerIn: 0,
      favourDone: false,
      sawAt: null,
      glance: null,
    }));
    this.resetPeople();
    this.street = level.street ? new Street(this, level.street) : null;
  }

  /** Advance the game and report what happened, for sounds and speech bubbles. */
  step(input: Input, dt: number): GameEvent[] {
    this.events = [];
    if (this.phase === 'won' || this.phase === 'bed') return this.events;
    if (this.phase === 'caught') {
      this.caughtTimer -= dt;
      if (this.caughtTimer <= 0) this.respawn();
      return this.events;
    }

    this.time += dt;
    this.grace = Math.max(0, this.grace - dt);
    this.bellCooldown = Math.max(0, this.bellCooldown - dt);
    this.raspberryCooldown = Math.max(0, this.raspberryCooldown - dt);

    if (this.gameWon) {
      const { spot, seconds } = this.gameWon;
      const { game } = spot.job;
      this.gameWon = null;
      if (game?.kind === 'tray') this.player.pos = { ...game.to };
      this.house?.spent(spot.job, seconds);
      this.finishSpot(spot);
    }
    if (input.interact) this.interact();
    if (this.wentToBed()) return this.events;
    if (input.throwFood) this.throwFood();
    if (input.raspberry) this.blowRaspberry();
    if (input.eat) this.eat();
    this.safeFor = Math.max(0, this.safeFor - dt);
    this.work(input, dt);
    this.safeness = this.looksBusy() ? 1 : this.safeFor / TUNING.safeAfterChore;
    this.safe = this.safeness > 0;
    this.getHungrier(dt);
    this.movePlayer(input, dt);

    for (const kid of this.kids) this.updateKid(kid, dt);
    this.street?.update(input, dt);
    this.house?.update(dt);
    if (this.wentToBed()) return this.events;
    for (const guard of this.guards) {
      this.updateGuard(guard, dt);
      if (this.isCaughtBy(guard)) {
        this.catchPlayer(guard);
        return this.events;
      }
    }

    const under = this.place.under(this.player.pos);
    if (!this.street && (under === 'pavement' || under === 'road')) this.outside = true;
    if (under === 'exit' || this.street?.home) {
      this.phase = 'won';
      this.events.push({ type: 'won' });
    }
    return this.events;
  }

  /** Asked this way because `interact` can change the phase, which TypeScript does not expect. */
  private wentToBed(): boolean {
    return this.phase === 'bed';
  }

  /** Back from a small game, which ran on its own clock. The house carries on at its next step. */
  wonGame(spot: JobSpot, seconds: number): void {
    this.gameWon = { spot, seconds };
    this.time += seconds;
  }

  /** What has to be played to do this job. A table the rival has been at only wants a few things put back. */
  gameAt({ job: { game }, again }: JobSpot): SmallGame | null {
    if (game?.kind === 'table' && again) return { ...game, table: { ...game.table, robbed: true } };
    return game ?? null;
  }

  /** The menu for a table: a new one, unlike the `last`, unless this table has been set already today. */
  menuFor(spot: JobSpot, { courses }: TableDef, last: Menu | null, random: () => number): Menu {
    spot.menu ??= planMenu(random, last, courses);
    return spot.menu;
  }

  /** How far running can be heard. */
  get footfall(): number {
    if (!this.house) return TUNING.runNoise;
    return TUNING.runNoiseIndoors * (this.house.belongings.includes(SLIPPERS) ? TUNING.slippers : 1);
  }

  /** Whether the staff would object to Jim as he is. In service that depends on the room, elsewhere on looking busy. */
  private get minded(): boolean {
    return this.house ? !this.house.allowed : !this.safe;
  }

  /** For rules that live elsewhere to report what happened. */
  emit(event: GameEvent): void {
    this.events.push(event);
  }

  /** What the use key would do right now, if anything. */
  interaction(): Interaction | null {
    const { pos, hiddenIn, hasKey, food } = this.player;
    if (hiddenIn) return { kind: 'leave', at: hiddenIn };

    let best: Interaction | null = null;
    let bestScore = 1;
    // Scores compare small things and furniture fairly: 1 is just out of reach.
    const offer = (score: number, option: Interaction): void => {
      if (score >= bestScore || this.place.walledOff(pos, option.at)) return;
      best = option;
      bestScore = score;
    };
    const { reach, touch } = TUNING;
    for (const prop of this.place.props) {
      const { hide } = PROPS[prop.kind];
      if (hide) offer(edge(prop.shape, pos).d / touch, { kind: 'hide', prop, text: hide, at: prop });
      else if (prop.kind === 'bell' && this.bellCooldown === 0) offer(dist(pos, prop) / reach, { kind: 'bell', at: prop });
      else if (prop.kind === 'keyhook' && !hasKey) offer(dist(pos, prop) / reach, { kind: 'key', at: prop });
    }
    for (const spot of this.spots) {
      const { job, prop } = spot;
      if (spot.done || (this.street && this.street.active?.id !== job.id) || this.house?.ready(job) === false) continue;
      const { fetch } = job;
      if (!fetch || this.player.carrying === fetch.what) {
        const score = PROPS[prop.kind].solid ? edge(prop.shape, pos).d / touch : dist(pos, prop) / 1.1;
        // In the street and in service somebody is often standing beside it, but the job is what you came for.
        if (score < 1) offer(this.street || this.house ? score / 3 : score, { kind: job.game ? 'game' : 'work', spot, at: prop });
      }
      if (fetch && !this.player.carrying) {
        for (const p of this.place.props) if (p.kind === fetch.from && this.house?.isHere(p) !== false) offer(edge(p.shape, pos).d / touch, { kind: 'fetch', job, at: p });
      }
    }
    for (const kid of this.kids) {
      // The bully can be bought while he is awake to offers.
      const bribe = !kid.def.role.friend && food.length > 0;
      if (kid.mode === 'bribed') continue;
      offer(dist(pos, kid.pos) / (reach + 0.1), { kind: bribe ? 'bribe' : 'talk', kid, at: kid.pos });
    }
    for (const f of this.foodLeft) offer(dist(pos, f) / reach, { kind: 'food', name: f.name, at: f });
    for (const f of this.dropped) offer(dist(pos, f.pos) / reach, { kind: 'dropped', food: f, at: f.pos });
    this.street?.offers(offer);
    this.house?.offers(offer);
    if (!this.place.gateOpen && this.place.has('gate')) {
      const at = this.place.middleOf('gate');
      offer(dist(pos, at) / 1.7, { kind: 'gate', at });
    }
    return best;
  }

  /** Whether this person can see the player this instant. */
  sees(guard: Guard): boolean {
    // On the streets nobody minds a child, except a constable who is after a thief.
    if (this.street && guard.wary <= 0 && guard.mode !== 'chase') return false;
    // A servant is minded only where he should not be, and there no chore is an excuse.
    if (this.house?.allowed && guard.mode !== 'chase' && !this.house.isHunting(guard)) return false;
    // A child hard at work is just what grown-ups like to see.
    if (this.safe && !this.house && (guard.def.staff || this.street) && guard.mode !== 'chase') return false;
    return this.inSight(guard);
  }

  /** Whether the player is in front of their eyes, minded or not. */
  inSight(guard: Guard): boolean {
    if (this.player.hiddenIn || guard.mode === 'asleep' || guard.mode === 'waking' || this.grace > 0) return false;
    const { pos } = this.player;
    if (dist(guard.pos, pos) < TUNING.bumpDistance && this.place.clearView(guard.pos, pos)) return true;
    // Nobody keeps a lookout with a mouthful of pie.
    if (guard.mode === 'munch') return false;
    const { range, halfAngle } = guard.def.cone;
    // Once they are after you they look about more, and further.
    return this.inView(guard, guard.mode === 'chase' ? { range: range * 1.25, halfAngle: 1.2 } : { range, halfAngle });
  }

  /** Whether bad manners would be noticed: in front of their eyes, or right beside them. */
  notices(who: Guard | Kid, cone: Cone): boolean {
    if (this.player.hiddenIn || this.grace > 0) return false;
    if ('nagIn' in who) {
      if (this.inSight(who)) return true;
      if (['asleep', 'waking', 'munch'].includes(who.mode)) return false;
    }
    const { pos } = this.player;
    return this.inView(who, cone) || (dist(who.pos, pos) < TUNING.besideDistance && this.place.clearView(who.pos, pos));
  }

  private inView(who: Walker, cone: Cone): boolean {
    const { pos } = this.player;
    if (dist(who.pos, pos) > cone.range) return false;
    const angle = Math.atan2(pos.y - who.pos.y, pos.x - who.pos.x);
    return Math.abs(angleDiff(who.facing, angle)) <= cone.halfAngle && this.place.clearView(who.pos, pos);
  }

  // --- the player -------------------------------------------------------

  private interact(): void {
    const { player } = this;
    const action = this.interaction();
    if (!action) return;
    switch (action.kind) {
      case 'leave':
        player.hiddenIn = null;
        this.seenHiding = false;
        this.events.push({ type: 'unhid' });
        break;
      case 'hide':
        this.seenHiding = this.guards.some((g) => g.mode === 'chase' && this.sees(g));
        player.hiddenIn = action.prop;
        this.events.push({ type: 'hid' });
        break;
      case 'key':
        player.hasKey = true;
        this.events.push({ type: 'gotKey' });
        this.missKey();
        this.cryThief();
        break;
      case 'gate':
        if (player.hasKey) this.place.gateOpen = true;
        this.events.push({ type: player.hasKey ? 'gateOpened' : 'gateLocked' });
        break;
      case 'food':
        this.foodLeft.splice(this.foodLeft.findIndex((f) => f === action.at), 1);
        player.food.push(action.name);
        this.house?.took(action.name);
        this.events.push({ type: 'gotFood', name: action.name, from: action.at });
        this.cryThief();
        break;
      case 'dropped':
        this.dropped.splice(this.dropped.indexOf(action.food), 1);
        player.food.push(action.food.name);
        this.events.push({ type: 'gotFood', name: action.food.name, from: action.at });
        break;
      case 'bell':
        this.bellCooldown = TUNING.bellCooldown;
        this.events.push({ type: 'bell', at: action.at });
        this.guards.forEach((guard, i) => {
          if (!guard.def.staff) return;
          // Fan out a little so they don't all stand on the same flagstone.
          this.lure(guard, { x: action.at.x + 1 + (i % 2) * 0.9, y: action.at.y + (i >> 1) * 0.9 });
        });
        break;
      case 'fetch':
        player.carrying = action.job.fetch!.what;
        this.events.push({ type: 'fetched', job: action.job });
        break;
      case 'work':
        break; // done by holding the key: see work()
      case 'talk':
        this.talkTo(action.kid);
        break;
      case 'bribe':
        player.food.pop();
        this.bribe(action.kid);
        break;
      case 'game':
        // The house would stand still with him in it, and drop him straight back into the chase.
        this.events.push(this.guards.some((g) => g.mode === 'chase') ? { type: 'notNow' } : { type: 'playGame', spot: action.spot });
        break;
      case 'sleep':
      case 'spoon':
      case 'clue':
      case 'shop':
        this.house?.act(action);
        break;
      default:
        this.street?.act(action);
    }
  }

  /** Eats whatever is on top of the pocket, the same thing Q would throw. */
  private eat(): void {
    const { player } = this;
    const name = player.food.at(-1);
    if (!name) {
      this.events.push({ type: 'emptyPockets' });
    } else if (player.energy > 95) {
      this.events.push({ type: 'full' });
    } else {
      player.food.pop();
      player.energy = Math.min(100, player.energy + (FOOD_FILLS[name] ?? 20));
      this.events.push({ type: 'ate', name });
      this.house?.misbehave('eating');
    }
  }

  private getHungrier(dt: number): void {
    const { player } = this;
    const before = player.energy;
    player.energy = Math.max(0, before - (player.running ? TUNING.hungerRunning : TUNING.hungerPerSecond) * dt);
    if (before >= TUNING.peckish && player.energy < TUNING.peckish) this.events.push({ type: 'hungry' });
  }

  /** At a chore, just finished one, or fetching something for one. */
  private looksBusy(): boolean {
    const { pos, carrying } = this.player;
    if (this.house && !this.house.allowed) return false;
    if (['work', 'game'].includes(this.interaction()?.kind ?? '')) return true;
    // A parcel is no excuse for a thief.
    if (this.street) return false;
    return carrying !== null
      && !this.level.offLimits.some((r) => pos.x >= r.x && pos.x < r.x + r.w && pos.y >= r.y && pos.y < r.y + r.h);
  }

  private work(input: Input, dt: number): void {
    const { player } = this;
    this.working = null;
    const action = this.interaction();
    if (action?.kind !== 'work') return;
    const still = input.dx === 0 && input.dy === 0;
    if (!input.hold || !still) return;

    const { spot } = action;
    this.working = spot;
    player.facing = Math.atan2(spot.prop.y - player.pos.y, spot.prop.x - player.pos.x);
    spot.progress += (dt * pace(player.energy)) / spot.job.seconds;
    if (spot.progress >= 1) this.finishSpot(spot);
  }

  private finishSpot(spot: JobSpot): void {
    const { player } = this;
    spot.progress = 1;
    spot.done = true;
    this.safeFor = TUNING.safeAfterChore;
    if (spot.job.fetch) player.carrying = null;
    this.events.push({ type: 'spotDone', spot });
    this.hearAbout(spot.job);
    this.house?.workDone(spot);
    if (this.spots.some((s) => s.job === spot.job && !s.done)) return;
    if (this.street) {
      this.street.workDone();
      return;
    }
    if (spot.job.pay) {
      player.food.push(spot.job.pay);
      this.events.push({ type: 'jobDone', job: spot.job, pay: spot.job.pay });
    }
    if (this.spots.some((s) => !s.done) || !this.level.allJobsPay) return;
    player.food.push(this.level.allJobsPay);
    this.events.push({ type: 'allJobsDone', pay: this.level.allJobsPay });
  }

  private hearAbout({ afterwards }: JobDef): void {
    const guard = this.guards.find((g) => g.def.id === afterwards?.guard);
    if (!guard || !afterwards || dist(guard.pos, this.player.pos) > 14 || ['asleep', 'chase', 'munch'].includes(guard.mode)) return;
    guard.nagIn = TUNING.nagEvery;
    const done = this.spots.filter((s) => s.done && s.job.afterwards).length;
    this.events.push({ type: 'remarks', guard, line: afterwards.lines[(done - 1) % afterwards.lines.length]! });
  }

  private throwFood(): void {
    const { player } = this;
    if (player.hiddenIn) return;
    const name = player.food.pop();
    if (!name) {
      this.events.push({ type: 'emptyPockets' });
      return;
    }
    const { pos, facing } = player;
    // Stop short of anything tall in the way, so it always lands on the floor.
    let landing = pos;
    const room = Math.min(TUNING.throwDistance, this.place.castRay(pos, facing, TUNING.throwDistance + 0.3) - 0.3);
    for (let d = 0.25; d <= room; d += 0.25) {
      const at = { x: pos.x + Math.cos(facing) * d, y: pos.y + Math.sin(facing) * d };
      if (this.place.fits(at, 0.15, this.place.gateOpen)) landing = at;
    }
    const food = { id: this.nextFoodId++, name, pos: { ...landing } };
    this.dropped.push(food);
    this.events.push({ type: 'threw', food, from: { ...pos } });
    this.makeNoise(food.pos, TUNING.throwNoise);
  }

  private blowRaspberry(): void {
    if (this.raspberryCooldown > 0) return;
    this.raspberryCooldown = TUNING.raspberryCooldown;
    this.events.push({ type: 'raspberry' });
    // Whoever saw it has no need to come and find out what it was.
    const witness = this.house?.misbehave('raspberry');
    this.makeNoise(this.player.pos, TUNING.raspberryNoise, false, witness);
    this.house?.overheard('raspberry', TUNING.raspberryNoise);
  }

  private movePlayer(input: Input, dt: number): void {
    const { player } = this;
    const length = Math.hypot(input.dx, input.dy);
    player.moving = length > 0 && !player.hiddenIn && !this.working;
    player.running = player.moving && input.run;
    if (!player.moving) return;

    player.facing = Math.atan2(input.dy, input.dx);
    const stride = (player.running ? TUNING.runSpeed : TUNING.walkSpeed) * pace(player.energy) * dt;
    player.pos = this.place.slide(player.pos, (input.dx / length) * stride, (input.dy / length) * stride, TUNING.playerRadius);

    if (player.running) {
      this.stepNoise -= dt;
      if (this.stepNoise <= 0) {
        this.stepNoise = TUNING.runNoiseEvery;
        this.makeNoise(player.pos, this.footfall, true);
        this.house?.overheard('running', this.footfall);
      }
    }
  }

  // --- the grown-ups ----------------------------------------------------

  hears(who: Walker, at: Vec, radius: number): boolean {
    return dist(who.pos, at) <= (this.place.clearView(who.pos, at) ? radius : radius * TUNING.muffled);
  }

  /** "Stop, thief!" Constables in earshot come, and know whom to look for. */
  raiseAlarm(at: Vec): void {
    for (const guard of this.guards) {
      if (!this.hears(guard, at, TUNING.shoutNoise)) continue;
      guard.wary = TUNING.policeMemory;
      this.lure(guard, at);
    }
  }

  private makeNoise(at: Vec, radius: number, footsteps = false, ignoredBy: Guard | Kid | null = null): void {
    for (const guard of this.guards) {
      if (guard === ignoredBy) continue;
      if (!this.hears(guard, at, radius) && !(footsteps && this.house?.echoes(guard.pos))) continue;
      // Children run about the streets all day.
      if (footsteps && this.street && guard.wary <= 0) continue;
      // Someone hurrying about their chores gets told off, not followed.
      if (footsteps && !this.minded && guard.def.staff && guard.mode !== 'asleep') this.tellOff(guard);
      else this.lure(guard, at);
    }
  }

  private tellOff(guard: Guard): void {
    if (guard.mode === 'chase' || guard.mode === 'munch' || guard.mode === 'waking') return;
    // At the house they look round to see who it is, and then it is a black mark.
    if (this.house) this.glanceAt(guard, this.player.pos);
    if (guard.nagIn > 0) return;
    guard.nagIn = TUNING.nagEvery;
    this.events.push({ type: 'nags', guard, about: 'running' });
  }

  glanceAt(who: Guard | Kid, at: Vec): void {
    who.glance = { at: { ...at }, left: TUNING.glanceTime };
  }

  /** Returns true while they are looking round, and not going anywhere. */
  private looksRound(who: Guard | Kid, dt: number): boolean {
    if (!who.glance) return false;
    turnTowards(who, who.glance.at, dt);
    who.glance.left -= dt;
    if (who.glance.left <= 0) who.glance = null;
    return true;
  }

  private lure(guard: Guard, at: Vec): void {
    if (guard.mode === 'chase' || guard.mode === 'munch' || guard.mode === 'waking') return;
    if (guard.mode === 'asleep') this.events.push({ type: 'wokeUp', guard });
    else if (guard.mode !== 'investigate') this.events.push({ type: 'heard', guard });
    guard.mode = 'investigate';
    guard.target = { ...at };
    this.walkTo(guard, at);
  }

  walkTo(who: Walker, to: Vec): void {
    who.path = this.place.findPath(who.pos, to);
  }

  private updateGuard(guard: Guard, dt: number): void {
    guard.moving = false;
    if (guard.mode === 'asleep') return;
    const sees = this.sees(guard);

    if (guard.mode === 'chase') {
      this.chase(guard, sees, dt);
      return;
    }

    this.nag(guard, dt);
    const before = guard.suspicion;
    if (sees) {
      const near = Math.min(1, dist(guard.pos, this.player.pos) / guard.def.cone.range);
      guard.suspicion += dt / (TUNING.noticeNear + (TUNING.noticeFar - TUNING.noticeNear) * near);
      if (before === 0) this.events.push({ type: 'noticed', guard });
      if (guard.suspicion >= 1) {
        guard.suspicion = 1;
        guard.mode = 'chase';
        guard.timer = 0;
        guard.target = { ...this.player.pos };
        this.events.push({ type: 'spotted', guard });
      } else {
        // "Hm?" Stop and stare, which gives the player a moment to duck away.
        turnTowards(guard, this.player.pos, dt);
      }
      return;
    }
    guard.suspicion = Math.max(0, before - TUNING.calmPerSecond * dt);
    if ((guard.mode === 'patrol' || guard.mode === 'search') && this.looksRound(guard, dt)) return;

    switch (guard.mode) {
      case 'patrol':
        this.patrol(guard, dt);
        break;
      case 'investigate':
        if (followPath(guard, TUNING.investigateSpeed, dt)) this.arriveAtNoise(guard);
        break;
      case 'search':
        guard.timer -= dt;
        guard.facing += Math.cos(guard.timer * 2.6) * 2.4 * dt;
        if (guard.timer <= 0) this.goBackToWork(guard);
        break;
      case 'waking':
        guard.timer -= dt;
        if (guard.timer > 0) break;
        this.events.push({ type: 'missesKey', guard });
        this.goBackToWork(guard);
        break;
      case 'munch':
        guard.timer -= dt;
        if (guard.timer <= 0) this.goBackToWork(guard);
        break;
    }
  }

  /** Grown-ups can't watch a child work without telling them to do it faster. */
  private nag(guard: Guard, dt: number): void {
    guard.nagIn = Math.max(0, guard.nagIn - dt);
    const busy = this.working !== null || this.player.carrying !== null;
    if (guard.nagIn > 0 || !guard.def.staff || guard.mode === 'munch' || guard.mode === 'waking') return;
    if (!this.safe || (!busy && this.interaction()?.kind !== 'work') || !this.inView(guard, guard.def.cone)) return;
    guard.nagIn = TUNING.nagEvery;
    this.events.push({ type: 'nags', guard, about: busy ? 'work' : 'idle' });
  }

  /** Any of the staff, or the police in the streets, who sees something being pinched gives chase, chores or no chores. */
  cryThief(): void {
    if (this.grace > 0) return;
    for (const guard of this.guards) {
      if ((!guard.def.staff && !this.street) || ['asleep', 'waking', 'munch', 'chase'].includes(guard.mode)) continue;
      const close = dist(guard.pos, this.player.pos) < TUNING.bumpDistance && this.place.clearView(guard.pos, this.player.pos);
      if (!close && !this.inView(guard, guard.def.cone)) continue;
      guard.suspicion = 1;
      guard.mode = 'chase';
      guard.timer = 0;
      guard.target = { ...this.player.pos };
      this.events.push({ type: 'thief', guard });
    }
  }

  /** Taking the key wakes whoever was dozing beside it. */
  private missKey(): void {
    for (const guard of this.guards) {
      if (!guard.def.worriedRoute) continue;
      guard.worried = true;
      guard.routeIndex = 0;
      if (guard.mode !== 'asleep') continue;
      guard.mode = 'waking';
      guard.timer = TUNING.wakingTime;
      this.events.push({ type: 'wokeUp', guard });
    }
  }

  private routeOf(guard: Guard): readonly Waypoint[] {
    return (guard.worried && guard.def.worriedRoute) || guard.def.route;
  }

  private arriveAtNoise(guard: Guard): void {
    const snack = this.dropped.findIndex((f) => dist(f.pos, guard.pos) < 1.2);
    if (snack >= 0) {
      this.dropped.splice(snack, 1);
      guard.mode = 'munch';
      guard.timer = TUNING.munchTime;
      this.events.push({ type: 'munching', guard });
    } else {
      guard.mode = 'search';
      guard.timer = TUNING.searchTime;
    }
  }

  private chase(guard: Guard, sees: boolean, dt: number): void {
    guard.timer -= dt;
    const { player } = this;
    if (sees || (player.hiddenIn && this.seenHiding)) {
      guard.target = player.hiddenIn ? { x: player.hiddenIn.x, y: player.hiddenIn.y } : { ...player.pos };
      if (guard.timer <= 0) {
        guard.timer = 0.2;
        this.walkTo(guard, guard.target);
      }
      followPath(guard, TUNING.chaseSpeed, dt);
      if (!guard.moving) turnTowards(guard, guard.target, dt);
      return;
    }
    if (followPath(guard, TUNING.chaseSpeed, dt)) {
      guard.mode = 'search';
      guard.timer = TUNING.searchTime;
      guard.suspicion = 0.5;
      guard.wary = TUNING.policeMemory;
      this.events.push({ type: 'lostYou', guard });
    }
  }

  private goBackToWork(guard: Guard): void {
    guard.mode = 'patrol';
    guard.target = null;
    guard.timer = 0;
    const stop = this.routeOf(guard)[guard.routeIndex]!;
    this.walkTo(guard, stop);
  }

  private patrol(guard: Guard, dt: number): void {
    if (!followPath(guard, TUNING.patrolSpeed, dt)) return;
    const route = this.routeOf(guard);
    const stop = route[guard.routeIndex]!;
    if (stop.face !== undefined) turnTo(guard, stop.face, dt);
    if (guard.def.sleeper && !guard.worried) {
      guard.mode = 'asleep';
      guard.suspicion = 0;
      this.events.push({ type: 'dozedOff', guard });
      return;
    }
    guard.timer += dt;
    if (guard.timer < (stop.wait ?? 0)) return;
    guard.timer = 0;
    guard.routeIndex = (guard.routeIndex + 1) % route.length;
    const next = route[guard.routeIndex]!;
    this.walkTo(guard, next);
  }

  // --- the other children -------------------------------------------------

  private talkTo(kid: Kid): void {
    const { lines, role } = kid.def;
    turnTowards(kid, this.player.pos, 1);
    const news = this.street?.wordFrom(kid);
    if (news) {
      this.events.push({ type: 'kidSays', kid, line: news });
      return;
    }
    const line = lines[kid.linesSaid % lines.length]!;
    kid.linesSaid++;
    if (!role.friend) {
      this.events.push({ type: 'kidSays', kid, line });
      return;
    }
    const { favour } = role;
    if (favour.kind === 'racket') {
      if (kid.rest > 0) {
        this.events.push({ type: 'kidSays', kid, line: 'Give it a minute, or they will twig!' });
        return;
      }
      kid.rest = TUNING.racketEvery;
      // Say it first, so the player has a moment to scarper.
      kid.timer = 1.6;
      kid.favourDone = true;
    } else if (favour.kind === 'food' && !kid.favourDone) {
      kid.favourDone = true;
      this.player.food.push(favour.food);
      this.events.push({ type: 'gotFood', name: favour.food, from: kid.pos });
    }
    this.events.push({ type: 'kidSays', kid, line });
  }

  private bribe(kid: Kid): void {
    kid.mode = 'bribed';
    kid.timer = TUNING.bribeTime;
    kid.suspicion = 0;
    kid.path = [];
    this.events.push({ type: 'bribed', kid });
  }

  private updateKid(kid: Kid, dt: number): void {
    kid.moving = false;
    kid.rest = Math.max(0, kid.rest - dt);
    if (this.looksRound(kid, dt)) return;
    const { role } = kid.def;
    if (role.friend) this.updateFriend(kid, dt);
    else this.updateBully(kid, role.cone, dt);
  }

  private updateFriend(kid: Kid, dt: number): void {
    const { role, warnsAbout } = kid.def;
    if (role.friend && role.favour.kind === 'racket' && kid.favourDone) {
      kid.timer -= dt;
      if (kid.timer <= 0) {
        kid.favourDone = false;
        kid.timer = 0;
        this.events.push({ type: 'racket', kid });
        this.makeNoise(kid.pos, TUNING.racketNoise);
      }
      return;
    }
    const foe = this.guards.find((g) => g.def.id === warnsAbout);
    if (foe && kid.rest === 0 && dist(foe.pos, kid.pos) < TUNING.warnDistance && dist(this.player.pos, kid.pos) < 8) {
      kid.rest = 9;
      this.events.push({ type: 'warned', kid });
    }
    this.stroll(kid, dt);
  }

  private updateBully(kid: Kid, cone: Cone, dt: number): void {
    if (this.house?.updateRival(kid, dt)) return;
    if (kid.mode === 'bribed') {
      kid.timer -= dt;
      if (kid.timer <= 0) this.goBackToLoafing(kid);
      return;
    }
    if (kid.mode === 'telling') {
      const staff = this.guards.filter((g) => (kid.def.tells ? g.def.id === kid.def.tells : g.def.staff) && g.mode !== 'asleep');
      const nearest = staff.reduce<Guard | null>((a, b) => (a && dist(a.pos, kid.pos) <= dist(b.pos, kid.pos) ? a : b), null);
      if (!nearest || !kid.sawAt) {
        this.goBackToLoafing(kid);
        return;
      }
      kid.timer -= dt;
      if (kid.timer <= 0) {
        kid.timer = 0.4;
        this.walkTo(kid, nearest.pos);
      }
      followPath(kid, TUNING.tellSpeed, dt);
      if (dist(kid.pos, nearest.pos) < 1.3) {
        this.events.push({ type: 'bullyTold', kid });
        this.lure(nearest, kid.sawAt);
        kid.rest = TUNING.tellAgainAfter;
        this.goBackToLoafing(kid);
      }
      return;
    }
    this.sneer(kid, dt);
    // He knows you're about, but he hasn't anything new to tell yet.
    if (kid.rest === 0 && !this.player.hiddenIn && this.minded && this.grace === 0 && this.inView(kid, cone)) {
      kid.suspicion += dt / TUNING.noticeFar;
      turnTowards(kid, this.player.pos, dt);
      if (kid.suspicion >= 1) {
        kid.suspicion = 0;
        kid.mode = 'telling';
        kid.timer = 0;
        kid.sawAt = { ...this.player.pos };
        this.events.push({ type: 'bullySaw', kid });
      }
      return;
    }
    kid.suspicion = Math.max(0, kid.suspicion - TUNING.calmPerSecond * dt);
    this.stroll(kid, dt);
  }

  private sneer(kid: Kid, dt: number): void {
    kid.sneerIn = Math.max(0, kid.sneerIn - dt);
    const { sneers } = kid.def;
    const { pos, carrying } = this.player;
    if (!sneers || !carrying || kid.sneerIn > 0 || dist(kid.pos, pos) > TUNING.sneerDistance || !this.place.clearView(kid.pos, pos)) return;
    kid.sneerIn = TUNING.sneerEvery;
    this.events.push({ type: 'sneers', kid, line: sneers[kid.linesSaid++ % sneers.length]! });
  }

  goBackToLoafing(kid: Kid): void {
    kid.mode = 'idle';
    kid.timer = 0;
    kid.sawAt = null;
    this.walkTo(kid, kid.def.route[kid.routeIndex]!);
  }

  /** Round and round their route. Children and townsfolk do it the same way. */
  stroll(kid: Kid | Folk, dt: number): void {
    if (!followPath(kid, 'pocket' in kid ? TUNING.folkSpeed : TUNING.kidSpeed, dt)) return;
    const { route } = kid.def;
    const stop = route[kid.routeIndex]!;
    if (stop.face !== undefined && (route.length > 1 || !('rest' in kid) || kid.rest === 0)) turnTo(kid, stop.face, dt);
    if (route.length < 2) return;
    if ('waitsFor' in kid.def && kid.routeIndex === 0 && this.spots.some((s) => s.job.id === (kid as Kid).def.waitsFor && !s.done)) return;
    kid.timer += dt;
    if (kid.timer < (stop.wait ?? 0)) return;
    kid.timer = 0;
    kid.routeIndex = (kid.routeIndex + 1) % route.length;
    this.walkTo(kid, route[kid.routeIndex]!);
  }

  // --- being caught -----------------------------------------------------

  private isCaughtBy(guard: Guard): boolean {
    if (guard.mode !== 'chase') return false;
    const { hiddenIn, pos } = this.player;
    // Close enough to lift the lid, or as close as the furniture lets them get.
    if (hiddenIn) return this.seenHiding && (edge(hiddenIn.shape, guard.pos).d < 0.6 || (guard.path.length === 0 && !guard.moving && dist(guard.pos, hiddenIn) < 3));
    return dist(guard.pos, pos) < TUNING.catchDistance && this.place.clearView(guard.pos, pos);
  }

  private catchPlayer(guard: Guard): void {
    const lines = guard.def.caughtLines;
    const line = lines[this.timesCaught % lines.length]!;
    this.timesCaught++;
    this.phase = 'caught';
    this.caughtTimer = TUNING.caughtTime;
    this.player.moving = false;
    this.working = null;
    this.safe = false;
    this.safeness = 0;
    this.safeFor = 0;
    if (this.street) {
      this.events.push({ type: 'caught', guard, line, punishment: null, smack: this.smack(this.street), scolding: null });
      return;
    }
    this.player.carrying = null;
    if (this.house) {
      this.events.push({ type: 'caught', guard, line, punishment: null, smack: null, scolding: this.house.scold(guard) });
      return;
    }
    this.punishedInside = guard.def.staff;
    if (!guard.def.staff) this.player.energy = Math.max(this.player.energy, TUNING.energyAfterSandwich);
    this.events.push({ type: 'caught', guard, line, punishment: guard.def.staff ? this.punish() : null, smack: null, scolding: null });
  }

  /** The police take back what was stolen and some supper, and leave you weaker. The job in hand is kept. */
  private smack(street: Street): Smack {
    this.tireOut();
    return { stolenCoins: street.loseStolen(), food: this.player.food.pop() ?? null };
  }

  private tireOut(): void {
    const { player } = this;
    player.energy = Math.max(Math.min(player.energy, TUNING.energyAfterCane), player.energy - TUNING.caneCosts);
  }

  /** The staff take the key back, tire you out with the cane and lock up a supper. */
  private punish(): Punishment {
    const { player } = this;
    const lostKey = player.hasKey;
    player.hasKey = false;
    this.place.gateOpen = false;
    this.outside = false;
    this.tireOut();
    const gone = this.foodLeft.shift();
    return { lostKey, lockedAway: gone ? { name: gone.name, at: gone } : null };
  }

  /** The staff send you to bed; the constable only as far as the gate. Pockets and chores are kept. */
  private respawn(): void {
    if (this.house?.sentToBed) {
      this.house.goToBed();
      return;
    }
    const spot = this.house?.def.sentTo ?? ((this.outside && !this.punishedInside && this.level.outsideStart) || this.level.start);
    this.player.pos = { ...spot };
    this.player.facing = Math.PI / 2;
    this.player.hiddenIn = null;
    this.seenHiding = false;
    this.grace = TUNING.graceTime;
    this.phase = 'playing';
    this.resetPeople();
    this.street?.startAgain();
    this.events.push({ type: 'respawned' });
  }

  private resetPeople(): void {
    for (const guard of this.guards) {
      const first = guard.def.route[0]!;
      guard.pos = { x: first.x, y: first.y };
      guard.facing = first.face ?? 0;
      guard.worried = this.player.hasKey && guard.def.worriedRoute !== undefined;
      guard.mode = guard.def.sleeper && !guard.worried ? 'asleep' : 'patrol';
      guard.nagIn = 0;
      guard.wary = 0;
      guard.suspicion = 0;
      guard.path = [];
      guard.routeIndex = 0;
      guard.timer = 0;
      guard.target = null;
      guard.glance = null;
    }
    for (const kid of this.kids) {
      const first = kid.def.route[0]!;
      kid.pos = { x: first.x, y: first.y };
      kid.facing = first.face ?? 0;
      // A bribe outlasts being caught: he's still chewing.
      if (kid.mode !== 'bribed') {
        kid.mode = 'idle';
        kid.timer = 0;
      }
      kid.suspicion = 0;
      kid.path = [];
      kid.routeIndex = 0;
      kid.rest = 0;
      kid.sawAt = null;
      kid.glance = null;
      if (kid.def.role.friend && kid.def.role.favour.kind === 'racket') kid.favourDone = false;
    }
  }

  /** The edge of what someone can see, for drawing their vision cone. */
  viewEdge(who: Walker, { range, halfAngle }: Cone, rays = 32): Vec[] {
    return Array.from({ length: rays + 1 }, (_, i) => {
      const angle = who.facing - halfAngle + (2 * halfAngle * i) / rays;
      const d = this.place.castRay(who.pos, angle, range);
      return { x: who.pos.x + Math.cos(angle) * d, y: who.pos.y + Math.sin(angle) * d };
    });
  }
}
