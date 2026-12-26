import { Grid, type Vec, centre, dist } from './grid.ts';
import type { GuardDef, LevelDef, TileSpot } from './level.ts';
import { findPath } from './path.ts';
import { isHidingPlace } from './tiles.ts';
import { angleDiff, canSee, castRay, hasLineOfSight } from './vision.ts';

/** Every number worth tuning. Distances are in tiles, times in seconds. */
export const TUNING = {
  walkSpeed: 2.5,
  runSpeed: 4.1,
  patrolSpeed: 1.5,
  investigateSpeed: 2.3,
  chaseSpeed: 3.3,
  turnSpeed: 7,
  playerRadius: 0.3,
  reach: 1.35,
  catchDistance: 0.7,
  /** Someone awake notices you this close, whichever way they face. */
  bumpDistance: 0.9,
  noticeNear: 0.3,
  noticeFar: 1.2,
  calmPerSecond: 0.5,
  runNoise: 3.6,
  runNoiseEvery: 0.35,
  raspberryNoise: 7,
  raspberryCooldown: 1.5,
  throwDistance: 5,
  throwNoise: 8,
  bellCooldown: 12,
  /** Noises carry this fraction as far when there is a wall in the way. */
  muffled: 0.6,
  searchTime: 3,
  munchTime: 5,
  caughtTime: 3,
  graceTime: 1.5,
} as const;

export interface Input {
  dx: number;
  dy: number;
  run: boolean;
  /** These three are true only on the step the key went down. */
  interact: boolean;
  throwFood: boolean;
  raspberry: boolean;
}

export const NO_INPUT: Input = {
  dx: 0, dy: 0, run: false, interact: false, throwFood: false, raspberry: false,
};

export type GuardMode = 'patrol' | 'asleep' | 'investigate' | 'search' | 'munch' | 'chase';

export interface Guard {
  readonly def: GuardDef;
  pos: Vec;
  facing: number;
  mode: GuardMode;
  /** 0 is oblivious, 1 is "Oi!". */
  suspicion: number;
  moving: boolean;
  path: Vec[];
  routeIndex: number;
  timer: number;
  /** Where they last saw or heard something. */
  target: Vec | null;
}

export interface Player {
  pos: Vec;
  facing: number;
  moving: boolean;
  running: boolean;
  hiddenIn: TileSpot | null;
  hasKey: boolean;
  food: string[];
}

export interface DroppedFood {
  id: number;
  name: string;
  pos: Vec;
}

export type GameEvent =
  | { type: 'noticed' | 'spotted' | 'lostYou' | 'heard' | 'wokeUp' | 'dozedOff' | 'munching'; guard: Guard }
  | { type: 'hid' | 'unhid' | 'gotKey' | 'gateLocked' | 'gateOpened' | 'emptyPockets' | 'raspberry' | 'respawned' | 'won' }
  | { type: 'gotFood'; name: string; spot: TileSpot | null }
  | { type: 'threw'; food: DroppedFood; from: Vec }
  | { type: 'bell'; spot: TileSpot }
  | { type: 'caught'; guard: Guard; line: string };

export type Interaction =
  | { kind: 'hide' | 'bell' | 'key' | 'gate'; spot: TileSpot }
  | { kind: 'food'; spot: TileSpot; name: string }
  | { kind: 'dropped'; food: DroppedFood }
  | { kind: 'leave' };

export type Phase = 'playing' | 'caught' | 'won';

const spotKey = (s: TileSpot): string => `${s.tx},${s.ty}`;

export class World {
  readonly level: LevelDef;
  readonly grid: Grid;
  readonly player: Player;
  readonly guards: Guard[];
  readonly dropped: DroppedFood[] = [];
  phase: Phase = 'playing';
  time = 0;
  timesCaught = 0;
  /** True once the player has set foot in the street. */
  outside = false;
  bellCooldown = 0;

  private readonly foodLeft: Map<string, string>;
  private events: GameEvent[] = [];
  private caughtTimer = 0;
  private grace: number = TUNING.graceTime;
  private stepNoise = 0;
  private raspberryCooldown = 0;
  /** Someone was watching when the player climbed into the hiding place. */
  private seenHiding = false;
  private nextFoodId = 1;

  constructor(level: LevelDef) {
    this.level = level;
    this.grid = new Grid(level.map);
    this.foodLeft = new Map(level.food.map((f) => [spotKey(f), f.name]));
    this.player = {
      pos: centre(level.start.tx, level.start.ty),
      facing: Math.PI / 2,
      moving: false,
      running: false,
      hiddenIn: null,
      hasKey: false,
      food: [],
    };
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
      target: null,
    }));
    this.resetGuards();
  }

  /** Advance the game and report what happened, for sounds and speech bubbles. */
  step(input: Input, dt: number): GameEvent[] {
    this.events = [];
    if (this.phase === 'won') return this.events;
    if (this.phase === 'caught') {
      this.caughtTimer -= dt;
      if (this.caughtTimer <= 0) this.respawn();
      return this.events;
    }

    this.time += dt;
    this.grace = Math.max(0, this.grace - dt);
    this.bellCooldown = Math.max(0, this.bellCooldown - dt);
    this.raspberryCooldown = Math.max(0, this.raspberryCooldown - dt);

    if (input.interact) this.interact();
    if (input.throwFood) this.throwFood();
    if (input.raspberry) this.blowRaspberry();
    this.movePlayer(input, dt);

    for (const guard of this.guards) {
      this.updateGuard(guard, dt);
      if (this.isCaughtBy(guard)) {
        this.catchPlayer(guard);
        return this.events;
      }
    }

    const { x, y } = this.player.pos;
    const under = this.grid.at(Math.floor(x), Math.floor(y)).kind;
    if (under === 'pavement' || under === 'road') this.outside = true;
    if (under === 'exit') {
      this.phase = 'won';
      this.events.push({ type: 'won' });
    }
    return this.events;
  }

  foodAt(spot: TileSpot): string | undefined {
    return this.foodLeft.get(spotKey(spot));
  }

  /** What the interact key would do right now, if anything. */
  interaction(): Interaction | null {
    const { pos, hiddenIn, hasKey } = this.player;
    if (hiddenIn) return { kind: 'leave' };

    let best: Interaction | null = null;
    let bestDist: number = TUNING.reach;
    const offer = (at: Vec, option: Interaction): void => {
      const d = dist(pos, at);
      if (d < bestDist) {
        best = option;
        bestDist = d;
      }
    };

    for (let ty = Math.floor(pos.y) - 1; ty <= Math.floor(pos.y) + 1; ty++) {
      for (let tx = Math.floor(pos.x) - 1; tx <= Math.floor(pos.x) + 1; tx++) {
        const spot = { tx, ty };
        const at = centre(tx, ty);
        const { kind } = this.grid.at(tx, ty);
        const name = this.foodAt(spot);
        if (isHidingPlace(kind)) offer(at, { kind: 'hide', spot });
        else if (kind === 'bell' && this.bellCooldown === 0) offer(at, { kind: 'bell', spot });
        else if (kind === 'keyhook' && !hasKey) offer(at, { kind: 'key', spot });
        else if (kind === 'gate' && !this.grid.gateOpen) offer(at, { kind: 'gate', spot });
        else if (name) offer(at, { kind: 'food', spot, name });
      }
    }
    for (const food of this.dropped) offer(food.pos, { kind: 'dropped', food });
    return best;
  }

  /** Whether this person can see the player this instant. */
  sees(guard: Guard): boolean {
    if (this.player.hiddenIn || guard.mode === 'asleep' || this.grace > 0) return false;
    const { pos } = this.player;
    if (dist(guard.pos, pos) < TUNING.bumpDistance && hasLineOfSight(this.grid, guard.pos, pos)) return true;
    // Nobody keeps a lookout with a mouthful of pie.
    if (guard.mode === 'munch') return false;
    const { range, halfAngle } = guard.def.cone;
    // Once they are after you they look about more, and further.
    const cone = guard.mode === 'chase' ? { range: range * 1.25, halfAngle: 1.2 } : { range, halfAngle };
    return canSee(this.grid, guard.pos, guard.facing, cone, pos);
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
        player.hiddenIn = action.spot;
        this.events.push({ type: 'hid' });
        break;
      case 'key':
        player.hasKey = true;
        this.events.push({ type: 'gotKey' });
        break;
      case 'gate':
        if (player.hasKey) this.grid.gateOpen = true;
        this.events.push({ type: player.hasKey ? 'gateOpened' : 'gateLocked' });
        break;
      case 'food':
        this.foodLeft.delete(spotKey(action.spot));
        player.food.push(action.name);
        this.events.push({ type: 'gotFood', name: action.name, spot: action.spot });
        break;
      case 'dropped':
        this.dropped.splice(this.dropped.indexOf(action.food), 1);
        player.food.push(action.food.name);
        this.events.push({ type: 'gotFood', name: action.food.name, spot: null });
        break;
      case 'bell':
        this.bellCooldown = TUNING.bellCooldown;
        this.events.push({ type: 'bell', spot: action.spot });
        this.guards.forEach((guard, i) => {
          if (!guard.def.hearsBell) return;
          // Fan out a little so they don't all stand on the same flagstone.
          const at = centre(action.spot.tx + 1 + (i % 2), action.spot.ty + (i >> 1));
          this.lure(guard, at);
        });
        break;
    }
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
    // Stop short of the first thing in the way, so it always lands on the floor.
    let landing = pos;
    for (let d = 0.25; d <= TUNING.throwDistance; d += 0.25) {
      const at = { x: pos.x + Math.cos(facing) * d, y: pos.y + Math.sin(facing) * d };
      if (this.grid.opaque(Math.floor(at.x), Math.floor(at.y))) break;
      if (!this.grid.solid(Math.floor(at.x), Math.floor(at.y))) landing = at;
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
    this.makeNoise(this.player.pos, TUNING.raspberryNoise);
  }

  private movePlayer(input: Input, dt: number): void {
    const { player } = this;
    const length = Math.hypot(input.dx, input.dy);
    player.moving = length > 0 && !player.hiddenIn;
    player.running = player.moving && input.run;
    if (!player.moving) return;

    player.facing = Math.atan2(input.dy, input.dx);
    const stride = (player.running ? TUNING.runSpeed : TUNING.walkSpeed) * dt;
    const { pos } = player;
    const x = pos.x + (input.dx / length) * stride;
    const y = pos.y + (input.dy / length) * stride;
    const movedX = input.dx !== 0 && this.fits(x, pos.y);
    if (movedX) pos.x = x;
    const movedY = input.dy !== 0 && this.fits(pos.x, y);
    if (movedY) pos.y = y;

    // Clipping the corner of a doorway: shuffle sideways into the opening.
    if (!movedX && !movedY) {
      const tx = Math.floor(pos.x);
      const ty = Math.floor(pos.y);
      if (input.dy === 0 && !this.grid.solid(tx + Math.sign(input.dx), ty)) {
        const y2 = pos.y + clamp(ty + 0.5 - pos.y, stride);
        if (this.fits(pos.x, y2)) pos.y = y2;
      } else if (input.dx === 0 && !this.grid.solid(tx, ty + Math.sign(input.dy))) {
        const x2 = pos.x + clamp(tx + 0.5 - pos.x, stride);
        if (this.fits(x2, pos.y)) pos.x = x2;
      }
    }

    if (player.running) {
      this.stepNoise -= dt;
      if (this.stepNoise <= 0) {
        this.stepNoise = TUNING.runNoiseEvery;
        this.makeNoise(pos, TUNING.runNoise);
      }
    }
  }

  private fits(x: number, y: number): boolean {
    const r = TUNING.playerRadius;
    return [x - r, x + r].every((cx) =>
      [y - r, y + r].every((cy) => !this.grid.solid(Math.floor(cx), Math.floor(cy))));
  }

  // --- the grown-ups ----------------------------------------------------

  private makeNoise(at: Vec, radius: number): void {
    for (const guard of this.guards) {
      const reach = hasLineOfSight(this.grid, guard.pos, at) ? radius : radius * TUNING.muffled;
      if (dist(guard.pos, at) <= reach) this.lure(guard, at);
    }
  }

  private lure(guard: Guard, at: Vec): void {
    if (guard.mode === 'chase' || guard.mode === 'munch') return;
    if (guard.mode === 'asleep') this.events.push({ type: 'wokeUp', guard });
    else if (guard.mode !== 'investigate') this.events.push({ type: 'heard', guard });
    guard.mode = 'investigate';
    guard.target = { ...at };
    this.walkTo(guard, at);
  }

  private walkTo(guard: Guard, to: Vec): void {
    const solid = (tx: number, ty: number): boolean => this.grid.solidForGuards(tx, ty);
    guard.path = findPath(solid, this.grid.width, this.grid.height, guard.pos, to);
  }

  private updateGuard(guard: Guard, dt: number): void {
    guard.moving = false;
    if (guard.mode === 'asleep') return;
    const sees = this.sees(guard);

    if (guard.mode === 'chase') {
      this.chase(guard, sees, dt);
      return;
    }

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
        this.turnTowards(guard, this.player.pos, dt);
      }
      return;
    }
    guard.suspicion = Math.max(0, before - TUNING.calmPerSecond * dt);

    switch (guard.mode) {
      case 'patrol':
        this.patrol(guard, dt);
        break;
      case 'investigate':
        if (this.followPath(guard, TUNING.investigateSpeed, dt)) this.arriveAtNoise(guard);
        break;
      case 'search':
        guard.timer -= dt;
        guard.facing += Math.cos(guard.timer * 2.6) * 2.4 * dt;
        if (guard.timer <= 0) this.goBackToWork(guard);
        break;
      case 'munch':
        guard.timer -= dt;
        if (guard.timer <= 0) this.goBackToWork(guard);
        break;
    }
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
      guard.target = player.hiddenIn ? centre(player.hiddenIn.tx, player.hiddenIn.ty) : { ...player.pos };
      if (guard.timer <= 0) {
        guard.timer = 0.2;
        this.walkTo(guard, guard.target);
      }
      this.followPath(guard, TUNING.chaseSpeed, dt);
      if (!guard.moving) this.turnTowards(guard, guard.target, dt);
      return;
    }
    if (this.followPath(guard, TUNING.chaseSpeed, dt)) {
      guard.mode = 'search';
      guard.timer = TUNING.searchTime;
      guard.suspicion = 0.5;
      this.events.push({ type: 'lostYou', guard });
    }
  }

  private goBackToWork(guard: Guard): void {
    guard.mode = 'patrol';
    guard.target = null;
    guard.timer = 0;
    const stop = guard.def.route[guard.routeIndex]!;
    this.walkTo(guard, centre(stop.tx, stop.ty));
  }

  private patrol(guard: Guard, dt: number): void {
    if (!this.followPath(guard, TUNING.patrolSpeed, dt)) return;
    const { route, sleeper } = guard.def;
    const stop = route[guard.routeIndex]!;
    if (stop.face !== undefined) this.turnTo(guard, stop.face, dt);
    if (sleeper) {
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
    this.walkTo(guard, centre(next.tx, next.ty));
  }

  /** Walks along the current path. Returns true once there is nowhere left to go. */
  private followPath(guard: Guard, speed: number, dt: number): boolean {
    let left = speed * dt;
    while (left > 0) {
      const next = guard.path[0];
      if (!next) return true;
      const d = dist(guard.pos, next);
      if (d > 0.01) {
        this.turnTowards(guard, next, dt);
        guard.moving = true;
      }
      if (d <= left) {
        guard.pos = { ...next };
        guard.path.shift();
        left -= d;
      } else {
        guard.pos.x += ((next.x - guard.pos.x) / d) * left;
        guard.pos.y += ((next.y - guard.pos.y) / d) * left;
        left = 0;
      }
    }
    return false;
  }

  private turnTowards(guard: Guard, at: Vec, dt: number): void {
    this.turnTo(guard, Math.atan2(at.y - guard.pos.y, at.x - guard.pos.x), dt);
  }

  private turnTo(guard: Guard, angle: number, dt: number): void {
    guard.facing += clamp(angleDiff(guard.facing, angle), TUNING.turnSpeed * dt);
  }

  // --- being caught -----------------------------------------------------

  private isCaughtBy(guard: Guard): boolean {
    if (guard.mode !== 'chase') return false;
    const { hiddenIn, pos } = this.player;
    if (hiddenIn) return this.seenHiding && dist(guard.pos, centre(hiddenIn.tx, hiddenIn.ty)) < 1.3;
    return dist(guard.pos, pos) < TUNING.catchDistance && hasLineOfSight(this.grid, guard.pos, pos);
  }

  private catchPlayer(guard: Guard): void {
    const lines = guard.def.caughtLines;
    const line = lines[this.timesCaught % lines.length]!;
    this.timesCaught++;
    this.phase = 'caught';
    this.caughtTimer = TUNING.caughtTime;
    this.player.moving = false;
    this.events.push({ type: 'caught', guard, line });
  }

  /** Back to bed (or back to the gate). Pockets and progress are kept. */
  private respawn(): void {
    const spot = this.outside ? this.level.outsideStart : this.level.start;
    this.player.pos = centre(spot.tx, spot.ty);
    this.player.facing = Math.PI / 2;
    this.player.hiddenIn = null;
    this.seenHiding = false;
    this.grace = TUNING.graceTime;
    this.phase = 'playing';
    this.resetGuards();
    this.events.push({ type: 'respawned' });
  }

  private resetGuards(): void {
    for (const guard of this.guards) {
      const first = guard.def.route[0]!;
      guard.pos = centre(first.tx, first.ty);
      guard.facing = first.face ?? 0;
      guard.mode = guard.def.sleeper ? 'asleep' : 'patrol';
      guard.suspicion = 0;
      guard.path = [];
      guard.routeIndex = 0;
      guard.timer = 0;
      guard.target = null;
    }
  }

  /** The edge of what someone can see, for drawing their vision cone. */
  viewEdge(guard: Guard, rays = 22): Vec[] {
    const { range, halfAngle } = guard.def.cone;
    return Array.from({ length: rays + 1 }, (_, i) => {
      const angle = guard.facing - halfAngle + (2 * halfAngle * i) / rays;
      const d = castRay(this.grid, guard.pos, angle, range);
      return { x: guard.pos.x + Math.cos(angle) * d, y: guard.pos.y + Math.sin(angle) * d };
    });
  }
}

const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));
