import { type Vec, dist } from '../src/sim/geometry.ts';
import { type HouseState, NEW_SERVANT, type Verdict } from '../src/sim/house.ts';
import { house } from '../src/sim/levels/house.ts';
import { objective } from '../src/sim/story.ts';
import { type Input, NO_INPUT, World } from '../src/sim/world.ts';
import { DT, playGame, run } from './helpers.ts';

export const onDay = (rank: number): HouseState => ({ ...NEW_SERVANT, rank, day: rank + 1 });

/** Walks a world about with the same keys a person has. */
export class Player {
  readonly w: World;
  verdict: Verdict | null = null;
  private path: Vec[] = [];
  private think = 0;
  private heading: Vec | null = null;

  constructor(state: HouseState) {
    this.w = new World(house, state);
  }

  step(goal: Vec | null, input: Partial<Input> = {}): void {
    const { pos } = this.w.player;
    let move = { dx: 0, dy: 0 };
    if (goal) {
      this.think -= DT;
      if (this.think <= 0 || !this.heading || dist(this.heading, goal) > 0.5) {
        this.think = 0.3;
        this.heading = { ...goal };
        this.path = this.w.place.findPath(pos, goal, 'player');
      }
      while (this.path.length > 1 && dist(this.path[0]!, pos) < 0.08) this.path.shift();
      const to = this.path[0] ?? pos;
      if (dist(to, pos) > 0.05) move = { dx: to.x - pos.x, dy: to.y - pos.y };
    }
    for (const e of this.w.step({ ...NO_INPUT, ...move, ...input }, DT)) {
      if (e.type === 'bedtime') this.verdict = e.verdict;
      if (e.type === 'playGame') this.w.wonGame(e.spot, playGame(this.w.gameAt(e.spot)!, this.w.player.energy));
    }
  }
}

/** The arrow does not help with something lost. He follows the hint instead. */
const lostThing = (w: World): Vec | null => {
  const job = w.house!.undone().find((j) => j.fetch?.lost && !w.player.carrying);
  return (job && w.place.props.find((p) => p.kind === job.fetch!.from && w.house!.isHere(p))) ?? null;
};

/** Does as he is told, following the arrow, and goes to bed. */
export function dutiful(state: HouseState, delay: number, famished = false, limit = 600): Player {
  const p = new Player(state);
  const { w } = p;
  run(w, delay);
  while (!p.verdict && w.time < limit) {
    if (famished) w.player.energy = 0;
    const now = w.interaction();
    const at = objective(w).at ?? lostThing(w);
    const here = now && 'at' in now && now.at === at;
    if (here && now.kind === 'work') p.step(null, { hold: true });
    else p.step(here ? null : at, { interact: !!here });
  }
  return p;
}

export const DELAYS = [0, 7, 14, 21, 28, 35];
export const report = (runs: Player[]): string => runs.map(({ w, verdict }) => `${verdict ? (verdict.good ? 'good' : 'bad') : 'unfinished'} ${w.time.toFixed(0)}s, ${w.house!.marks.length} marks`).join('; ');

/** After every cake and spoon in the house, whoever is watching, and never mind the jobs until they are gone. */
export function reckless(state: HouseState, delay: number, limit = 400): Player {
  const p = new Player(state);
  const { w } = p;
  run(w, delay);
  while (!p.verdict && w.time < limit) {
    const { pos } = w.player;
    const next = [...w.foodLeft, ...house.house.spoons!.at.filter((_, i) => !w.house!.spoonsGone.has(i))].reduce<Vec | null>((a, b) => (a && dist(a, pos) < dist(b, pos) ? a : b), null);
    // With nothing left to pinch he goes for a poke about upstairs, or if nobody would mind that, to bed with the work undone.
    const library = { x: 10, y: 11.4 };
    const goal = next ?? (w.house!.mayEnter(library) ? w.house!.bed() : library);
    p.step(goal, { interact: ['food', 'spoon', ...(next ? [] : ['sleep'])].includes(w.interaction()?.kind ?? '') });
  }
  return p;
}
