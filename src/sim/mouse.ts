/** Jim's mouse, Duchess, learns these in this order, one a night. */
export const TRICKS = ['hop', 'tunnel', 'twirl'] as const;
export type Trick = (typeof TRICKS)[number];

/** Every number worth tuning. Distances are in mouse-sized paces. */
export const TRAINING = {
  speed: 1.7,
  /** Things to do tricks at in one lesson, the first of them this far along, and the rest this far apart. */
  things: 5,
  first: 3,
  apart: 3,
  /** From the last thing to the cheese. */
  home: 2,
  /** She heeds a signal this close to the thing. */
  near: 1.9,
  /** How far past the thing a trick takes her, and for how long. */
  past: 0.8,
  trick: 0.7,
  /** A signal much too soon makes her stop and look at him. */
  puzzled: 0.6,
  /** After a muddle she backs off this far, washes her whiskers and has another go. */
  washing: 1.3,
  back: 2.3,
} as const;

/** What to practise tonight: the new trick first and most, or a mixture once she knows them all. */
export function planLesson(lessons: number, random: () => number): Trick[] {
  const pick = (from: readonly Trick[]): Trick => from[Math.min(from.length - 1, Math.floor(random() * from.length))]!;
  const fresh = TRICKS[lessons];
  if (fresh) {
    const known = TRICKS.slice(0, lessons + 1);
    return Array.from({ length: TRAINING.things }, (_, i) => (i % 2 === 0 ? fresh : pick(known)));
  }
  // Every trick at least once, in any order.
  const show: Trick[] = [...TRICKS];
  while (show.length < TRAINING.things) show.push(pick(TRICKS));
  for (let i = show.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [show[i], show[j]] = [show[j]!, show[i]!];
  }
  return show;
}

export type TrainingEvent =
  | { type: 'did'; trick: Trick; firstTime: boolean }
  /** The signal came much too soon. */
  | { type: 'puzzled' }
  | { type: 'muddled'; why: 'wrong' | 'missed' }
  | { type: 'finished' };

/**
 * Teaching Duchess. She trots towards the cheese by herself, and does a trick at each thing
 * on the way if Jim gives the right signal in time. A muddle only means another go.
 */
export class Training {
  readonly things: readonly { trick: Trick; at: number }[];
  readonly length: number;
  at = 0;
  /** The next thing she comes to. */
  next = 0;
  /** The trick she is in the middle of: how far through it, from 0 to 1. */
  doing: { trick: Trick; through: number } | null = null;
  /** Why she has stopped, and for how many more seconds. */
  stopped: { why: 'puzzled' | 'washing'; left: number } | null = null;
  /** Tricks done without a muddle. */
  neat = 0;
  /** She has muddled the next one already. */
  muddled = false;
  private from = 0;

  constructor(tricks: readonly Trick[]) {
    this.things = tricks.map((trick, i) => ({ trick, at: TRAINING.first + i * TRAINING.apart }));
    this.length = TRAINING.first + (tricks.length - 1) * TRAINING.apart + TRAINING.home;
  }

  get done(): boolean {
    return this.at >= this.length;
  }

  /** Whether she would heed a signal now. */
  get heeding(): boolean {
    const thing = this.things[this.next];
    return !!thing && !this.doing && !this.stopped && thing.at - this.at <= TRAINING.near;
  }

  step(signal: Trick | null, dt: number): TrainingEvent[] {
    if (this.done) return [];
    const thing = this.things[this.next];
    if (this.doing) {
      const { doing } = this;
      doing.through = Math.min(1, doing.through + dt / TRAINING.trick);
      this.at = this.from + (thing!.at + TRAINING.past - this.from) * doing.through;
      if (doing.through < 1) return [];
      const firstTime = !this.muddled;
      if (firstTime) this.neat++;
      this.doing = null;
      this.muddled = false;
      this.next++;
      return [{ type: 'did', trick: doing.trick, firstTime }];
    }
    if (this.stopped) {
      this.stopped.left -= dt;
      if (this.stopped.left <= 0) this.stopped = null;
      return [];
    }
    if (signal && thing) {
      if (!this.heeding) {
        this.stopped = { why: 'puzzled', left: TRAINING.puzzled };
        return [{ type: 'puzzled' }];
      }
      if (signal !== thing.trick) return this.muddle(thing, 'wrong');
      this.from = this.at;
      this.doing = { trick: signal, through: 0 };
      return [];
    }
    this.at += TRAINING.speed * dt;
    // Her nose is a little in front of the rest of her.
    if (thing && this.at >= thing.at - 0.5) return this.muddle(thing, 'missed');
    return this.done ? [{ type: 'finished' }] : [];
  }

  private muddle({ at }: { at: number }, why: 'wrong' | 'missed'): TrainingEvent[] {
    this.muddled = true;
    this.at = at - TRAINING.back;
    this.stopped = { why: 'washing', left: TRAINING.washing };
    return [{ type: 'muddled', why }];
  }
}
