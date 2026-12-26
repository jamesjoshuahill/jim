import { type Vec, angleDiff, dist, edge } from './geometry.ts';
import type { FolkDef, StallDef, StreetDef, StreetJobDef } from './level.ts';
import { type Prop, type Walker, followPath, turnTowards } from './place.ts';
import { type Input, type Kid, TUNING, type World } from './world.ts';

/** One of the townsfolk. */
export interface Folk extends Walker {
  readonly def: FolkDef;
  readonly stall: StallDef | null;
  routeIndex: number;
  timer: number;
  /** Seconds they will go on standing and talking to you. */
  chatting: number;
  /** Seconds they will go on watching their pocket. */
  alert: number;
  /** Coins left to pinch, or things left to pinch from their stall. */
  pocket: number;
  offeredPaper: boolean;
  linesSaid: number;
}

export interface Dog extends Walker {
  mode: 'lost' | 'following' | 'home';
  rethink: number;
}

export type StreetAction =
  | { kind: 'ask' | 'sell' | 'handOver' | 'pinch'; folk: Folk; at: Vec }
  | { kind: 'buy'; folk: Folk; stall: StallDef; at: Vec }
  | { kind: 'dog' | 'climb'; at: Vec };

export type StreetEvent =
  | { type: 'folkSays' | 'shouts'; folk: Folk; line: string }
  | { type: 'jobTaken' | 'jobPaid'; streetJob: StreetJobDef }
  | { type: 'soldPaper'; left: number }
  | { type: 'pinched'; coins: number; food: string | null }
  | { type: 'bought'; name: string; price: number }
  | { type: 'tooPoor'; price: number }
  | { type: 'dogFound' | 'dogWaits' }
  /** Up the chimney he goes, or not while someone is chasing him. */
  | { type: 'upChimney' | 'notNow' }
  | { type: 'forgotYou'; guard: World['guards'][number] };

const SHOUTS = ['Stop, thief!', 'Oi! My pocket!', 'Help! Police! A tiny robber!'];

/**
 * The rules of the streets: people to ask, jobs, coins, stalls and pockets.
 * Where you stand decides what Space does: in front of someone you ask, behind
 * them you pinch. Walking, seeing and chasing stay in World, which owns this.
 */
export class Street {
  readonly def: StreetDef;
  readonly folk: Folk[];
  readonly dog: Dog | null;
  readonly done = new Set<string>();
  /** Jobs Oliver has heard about. The rest show as "?". */
  readonly known = new Set<string>();
  active: StreetJobDef | null = null;
  earned = 0;
  stolen = 0;
  /** Everything ever pinched, for the end screen. */
  timesPinched = 0;
  sold = 0;
  /** Back in the den with every job done: the end of the level. */
  home = false;
  /** Whose pocket a hand is in, and how far along that is. */
  pinching: { folk: Folk; progress: number } | null = null;
  /** The chimney has been swept, and he is back in the street to be paid. */
  private swept = false;
  private crustShared = false;
  private readonly world: World;

  constructor(world: World, def: StreetDef) {
    this.world = world;
    this.def = def;
    this.folk = def.folk.map((f) => {
      const first = f.route[0]!;
      const stall = def.stalls.find((s) => s.id === f.stall) ?? null;
      return {
        def: f, stall, pos: { x: first.x, y: first.y }, facing: first.face ?? 0, moving: false, path: [],
        routeIndex: 0, timer: 0, chatting: 0, alert: 0, pocket: stall ? stall.spare : f.pocket, offeredPaper: false, linesSaid: 0,
      };
    });
    const lost = def.jobs.find((j) => j.kind === 'find');
    this.dog = lost ? { pos: { ...lost.at }, facing: Math.PI, moving: false, path: [], mode: 'lost', rethink: 0 } : null;
  }

  get finished(): boolean {
    return this.def.jobs.every((j) => this.done.has(j.id));
  }

  get coins(): number {
    return this.earned + this.stolen;
  }

  /** Whoever is waiting for Oliver to bring them something he has got. */
  expecting(): Folk | null {
    const job = this.active;
    const ready = job && (job.kind === 'deliver' || (job.kind === 'find' && this.dog?.mode === 'following') || (job.kind === 'sell' && this.sold >= job.count));
    if (!ready) return null;
    const who = job.kind === 'deliver' ? job.to : job.giver;
    return this.folk.find((f) => f.def.id === who) ?? null;
  }

  // --- what Space does ----------------------------------------------------

  offers(offer: (score: number, option: StreetAction) => void): void {
    const { player, place } = this.world;
    const { pos } = player;
    const reach = TUNING.reach + 0.1;
    if (this.dog?.mode === 'lost') offer(dist(pos, this.dog.pos) / reach, { kind: 'dog', at: this.dog.pos });
    const door = this.chimneyDoor();
    if (door) offer(dist(pos, door) / reach, { kind: 'climb', at: door });
    const next = this.expecting();
    for (const folk of this.folk) {
      const { stall } = folk;
      if (stall) {
        const counter = this.propCalled(stall.id);
        if (pos.y > counter.y) offer(edge(counter.shape, pos).d / TUNING.touch, { kind: 'buy', folk, stall, at: counter });
      }
      const d = dist(pos, folk.pos);
      if (d > reach || !place.clearView(pos, folk.pos)) continue;
      const kind = folk === next ? 'handOver' : this.canPinch(folk) ? 'pinch' : this.wantsPaper(folk) ? 'sell' : 'ask';
      // Whoever is waiting for you comes first, even in a crowd.
      offer((folk === next ? 0.3 : 1) * d / reach, { kind, folk, at: folk.pos });
    }
  }

  /** The way to the chimney, while that is the job in hand. */
  chimneyDoor(): Prop | null {
    return this.active?.kind === 'climb' && !this.swept ? this.propCalled(this.active.door) : null;
  }

  private propCalled(id: string): Prop {
    const prop = this.world.place.props.find((p) => p.id === id);
    if (!prop) throw new Error(`Nothing here is called ${id}`);
    return prop;
  }

  /** Behind someone who still has something worth having, and isn't watching for you. */
  private canPinch(folk: Folk): boolean {
    if (folk.pocket <= 0 || folk.alert > 0 || folk.chatting > 0) return false;
    const { pos } = this.world.player;
    return Math.abs(angleDiff(folk.facing, Math.atan2(pos.y - folk.pos.y, pos.x - folk.pos.x))) > Math.PI / 2;
  }

  private wantsPaper(folk: Folk): boolean {
    const job = this.active;
    return job?.kind === 'sell' && this.sold < job.count && !folk.offeredPaper && !folk.stall && folk.def.id !== job.giver;
  }

  act(action: StreetAction): void {
    const { player } = this.world;
    switch (action.kind) {
      case 'pinch':
        this.pinching = { folk: action.folk, progress: 0 };
        break;
      case 'ask':
        this.ask(action.folk);
        break;
      case 'sell': {
        const { folk } = action;
        folk.offeredPaper = true;
        this.says(folk, folk.def.paper.line);
        if (!folk.def.paper.buys || this.active?.kind !== 'sell') break;
        this.sold++;
        const left = this.active.count - this.sold;
        if (left === 0) player.carrying = null;
        this.world.emit({ type: 'soldPaper', left });
        break;
      }
      case 'handOver': {
        const job = this.active!;
        if (this.dog?.mode === 'following' && job.kind === 'find') {
          this.dog.mode = 'home';
          this.dog.path = [];
        }
        this.says(action.folk, job.thanks);
        this.finish(job);
        break;
      }
      case 'buy': {
        const { stall } = action;
        this.greet(action.folk);
        if (this.coins < stall.price) {
          this.world.emit({ type: 'tooPoor', price: stall.price });
          break;
        }
        // Stolen coins go first, so that fewer can be taken away.
        const hot = Math.min(this.stolen, stall.price);
        this.stolen -= hot;
        this.earned -= stall.price - hot;
        player.food.push(stall.sells);
        this.world.emit({ type: 'bought', name: stall.sells, price: stall.price });
        break;
      }
      case 'dog': {
        const looking = this.active?.kind === 'find';
        if (looking) this.dog!.mode = 'following';
        this.world.emit({ type: looking ? 'dogFound' : 'dogWaits' });
        break;
      }
      case 'climb':
        this.world.emit({ type: this.world.guards.some((g) => g.mode === 'chase') ? 'notNow' : 'upChimney' });
        break;
    }
  }

  private greet(folk: Folk): void {
    folk.chatting = TUNING.chatTime;
    turnTowards(folk, this.world.player.pos, 1);
  }

  private says(folk: Folk, line: string): void {
    this.greet(folk);
    this.world.emit({ type: 'folkSays', folk, line });
  }

  // --- jobs ---------------------------------------------------------------

  private ask(folk: Folk): void {
    if (folk.alert > 0) {
      this.says(folk, 'You again? Hands where I can see them!');
      return;
    }
    const job = this.def.jobs.find((j) => j.giver === folk.def.id);
    if (!job) {
      const { lines } = folk.def;
      this.says(folk, lines[folk.linesSaid++ % lines.length]!);
      return;
    }
    this.known.add(job.id);
    if (this.done.has(job.id)) this.says(folk, job.thanks);
    else if (job === this.active) this.says(folk, job.reminder);
    else if (this.active) this.says(folk, 'I do have a job. Finish the one you have first!');
    else {
      this.active = job;
      if (job.kind === 'sell' || job.kind === 'deliver') this.world.player.carrying = job.what;
      this.says(folk, job.offer);
      this.world.emit({ type: 'jobTaken', streetJob: job });
    }
  }

  /** Back from the chimney, which ran on its own clock. The street carries on, and pays, at its next step. */
  chimneySwept(seconds: number): void {
    this.swept = true;
    this.world.time += seconds;
  }

  /** The active job is finished on the spot: every place worked at, or the chimney swept. */
  workDone(): void {
    const job = this.active;
    if (!job) return;
    const giver = this.folk.find((f) => f.def.id === job.giver);
    if (giver) this.says(giver, job.thanks);
    this.finish(job);
  }

  private finish(job: StreetJobDef): void {
    this.active = null;
    this.done.add(job.id);
    this.earned += job.pay;
    this.world.player.carrying = null;
    this.world.emit({ type: 'jobPaid', streetJob: job });
  }

  /** A tip from a street kid, or their crust. Null if they have nothing special to say. */
  wordFrom(kid: Kid): string | null {
    const { role } = kid.def;
    const { player } = this.world;
    if (player.energy < TUNING.peckish && !this.crustShared) {
      this.crustShared = true;
      player.food.push(this.def.crust);
      this.world.emit({ type: 'gotFood', name: this.def.crust, from: { ...kid.pos } });
      return 'You look famished! Here, have my crust. Eat it with E.';
    }
    if (!role.friend || role.favour.kind !== 'tips') return null;
    const { find, help, otherwise } = role.favour;
    const { active } = this;
    const about = active ? [help[active.id]] : this.def.jobs.filter((j) => !this.done.has(j.id)).map((j) => find[j.id]);
    const lines = about.filter((line) => line !== undefined);
    const say = lines.length ? lines : otherwise;
    return say[kid.linesSaid++ % say.length]!;
  }

  // --- pockets ------------------------------------------------------------

  private updatePinch(input: Input, dt: number): void {
    if (!this.pinching) return;
    const { player, place } = this.world;
    const { folk } = this.pinching;
    const d = dist(player.pos, folk.pos);
    if (!input.hold) {
      // Only a tap: they turn round to see who wants them.
      if (this.pinching.progress < TUNING.pinchTap) this.says(folk, 'Hm? Yes, child?');
      this.pinching = null;
      return;
    }
    const { range, halfAngle } = TUNING.folkCone;
    const seen = d < range && Math.abs(angleDiff(folk.facing, Math.atan2(player.pos.y - folk.pos.y, player.pos.x - folk.pos.x))) < halfAngle;
    if (d < TUNING.pinchBump || player.running || seen) {
      this.pinching = null;
      folk.alert = TUNING.alertTime;
      turnTowards(folk, player.pos, 1);
      this.world.emit({ type: 'shouts', folk, line: SHOUTS[folk.linesSaid++ % SHOUTS.length]! });
      this.world.raiseAlarm(player.pos);
      return;
    }
    if (d > TUNING.reach + 0.1 || !place.clearView(player.pos, folk.pos)) {
      this.pinching = null;
      return;
    }
    this.pinching.progress += dt / TUNING.pinchTime;
    if (this.pinching.progress < 1) return;
    this.pinching = null;
    this.timesPinched++;
    if (folk.stall) {
      folk.pocket--;
      player.food.push(folk.stall.sells);
      this.world.emit({ type: 'pinched', coins: 0, food: folk.stall.sells });
    } else {
      this.stolen += folk.pocket;
      this.world.emit({ type: 'pinched', coins: folk.pocket, food: null });
      folk.pocket = 0;
    }
    this.world.cryThief();
  }

  // --- time passing ---------------------------------------------------------

  update(input: Input, dt: number): void {
    const { guards, player } = this.world;
    for (const folk of this.folk) {
      folk.moving = false;
      folk.alert = Math.max(0, folk.alert - dt);
      folk.chatting = Math.max(0, folk.chatting - dt);
      if (folk.chatting > 0) turnTowards(folk, player.pos, dt);
      else this.world.stroll(folk, dt);
    }
    if (this.swept && this.active?.kind === 'climb') this.workDone();
    this.updatePinch(input, dt);
    this.updateDog(dt);
    const inDen = player.hiddenIn?.kind === 'den';
    for (const guard of guards) {
      if (guard.wary === 0 || guard.mode === 'chase') continue;
      guard.wary = Math.max(0, guard.wary - dt * (inDen ? TUNING.denCalm : 1));
      if (guard.wary > 0) continue;
      guard.suspicion = 0;
      this.world.emit({ type: 'forgotYou', guard });
    }
    this.home = this.finished && inDen && !guards.some((g) => g.mode === 'chase');
  }

  private updateDog(dt: number): void {
    const { dog } = this;
    if (!dog) return;
    dog.moving = false;
    const owner = this.folk.find((f) => f.def.id === this.def.jobs.find((j) => j.kind === 'find')?.giver);
    const master = dog.mode === 'following' ? this.world.player : dog.mode === 'home' ? owner : null;
    if (!master) return;
    dog.rethink -= dt;
    if (dist(dog.pos, master.pos) < 1) {
      dog.path = [];
      turnTowards(dog, master.pos, dt);
      return;
    }
    if (dog.rethink <= 0) {
      dog.rethink = 0.3;
      this.world.walkTo(dog, master.pos);
    }
    followPath(dog, TUNING.dogSpeed, dt);
  }

  // --- being caught ---------------------------------------------------------

  loseStolen(): number {
    const { stolen } = this;
    this.stolen = 0;
    this.pinching = null;
    return stolen;
  }

  /** Back at the start of the street. A dog that was following still is. */
  startAgain(): void {
    if (this.dog?.mode !== 'following') return;
    this.dog.pos = { ...this.world.player.pos };
    this.dog.path = [];
  }
}
