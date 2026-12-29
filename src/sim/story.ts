import { type Vec, dist } from './geometry.ts';
import { type BlackMark, type House, TOO_MANY_MARKS, type Verdict } from './house.ts';
import type { Street } from './street.ts';
import type { World } from './world.ts';

export interface Objective {
  text: string;
  /** Where the hint arrow points, or null when Jim has to find it himself. */
  at: Vec | null;
}

/** What the player should do next. */
export function objective(world: World): Objective {
  const { place, player, street } = world;
  if (street) return streetObjective(street, world);
  if (world.house) return houseObjective(world.house, world);
  if (!player.hasKey) {
    const hook = place.props.find((p) => p.kind === 'keyhook');
    if (!hook) throw new Error('No key on this map');
    return { text: "Pinch the gate key from the Master's office", at: hook };
  }
  if (!place.gateOpen) return { text: 'Cross the yard and unlock the gate', at: place.middleOf('gate') };
  if (!world.outside) return { text: 'Out of the gate, quick!', at: world.level.outsideStart ?? null };
  return { text: 'Slip past the constable to the end of the street', at: place.middleOf('exit') };
}

/** The arrow helps only when Jim knows where to go: the rest is asking about. */
function streetObjective(street: Street, world: World): Objective {
  const { active, done, def } = street;
  const next = street.expecting();
  if (!active) {
    if (street.finished) return { text: 'All done! Back to the den for supper', at: world.place.props.find((p) => p.kind === 'den') ?? null };
    return { text: `Ask people for work   (${done.size} of ${def.jobs.length} jobs done)`, at: null };
  }
  if (active.kind === 'find' && next) return { text: active.back, at: next.pos };
  if (active.kind === 'sell') return next ? { text: active.back, at: next.pos } : { text: `${active.goal}   (${street.sold} of ${active.count} sold)`, at: null };
  if (active.kind === 'work') return { text: active.goal, at: world.spots.find((s) => s.job.id === active.id && !s.done)?.prop ?? null };
  return { text: active.goal, at: street.chimneyDoor() };
}

/** A servant is told what to do and where, so the arrow always helps. */
function houseObjective(house: House, { spots, place, player }: World): Objective {
  const nearest = <T extends Vec>(places: readonly T[]): T | null =>
    places.reduce<T | null>((a, b) => (a && dist(a, player.pos) <= dist(b, player.pos) ? a : b), null);
  // Whatever is in his hands comes first.
  const undone = house.undone();
  const { bell } = house;
  const job = undone.find((j) => j.fetch && j.fetch.what === player.carrying) ?? undone.find((j) => j.id === bell?.def.job) ?? undone.find((j) => house.ready(j));
  if (undone.length === 0) return { text: `All done! ${house.def.pedlar ? 'See the pedlar in the yard, or go' : 'Up the back stairs'} to bed`, at: house.bed() };
  if (!job) return { text: 'Listen out for the bell', at: null };
  if (job.fetch?.lost && !player.carrying) return { text: job.fetch.lost[house.lostAt(job)!]!, at: null };
  if (job.fetch && player.carrying !== job.fetch.what) return { text: `${job.title}: fetch a ${job.fetch.what}`, at: nearest(place.props.filter((p) => p.kind === job.fetch!.from)) };
  return { text: job.title, at: nearest(spots.filter((s) => s.job === job && !s.done).map((s) => s.prop)) };
}

/** One black mark, as it stands in the butler's book. */
export function markLine({ why, where, by }: BlackMark): string {
  if (why === 'late') return `Late: ${where?.toLowerCase()}.`;
  if (why === 'running') return `Seen running, by ${by}.`;
  if (why === 'raspberry') return `Blew a raspberry in front of ${by}.`;
  if (why === 'eating') return `Seen eating, by ${by}.`;
  return why === 'pinching' ? `Caught with sticky fingers, by ${by}.` : `Found in ${where}, by ${by}.`;
}

/** The butler's verdict, read out at bedtime. */
export function verdictWords({ good, marks, move, jobs, to, outOfTime }: Verdict): string {
  if (good) {
    if (move !== 'up') return 'Satisfactory. I do not say that lightly. I do not say anything lightly.';
    return `${marks.length === 0 ? 'Not one black mark. I checked twice.' : 'I have seen worse. I have seen Sneed.'} From tomorrow you are ${to}.`;
  }
  const undone = jobs.filter((j) => !j.done).length;
  const why = marks.length >= TOO_MANY_MARKS ? 'Three black marks. I nearly ran out of ink.'
    : `${undone === 1 ? 'One job' : 'Jobs'} not done${outOfTime ? ' when the clock struck. I heard it. So did you.' : '. The house noticed.'}`;
  if (undone > 0) return `${why} No wages, and tomorrow you will try the same work again.`;
  return `${why} ${move === 'down' ? `Tomorrow you are ${to} again.` : 'You cannot go any lower, so you may try again.'}`;
}

/** Something overheard on the way up to bed. The gentleman of the house is a mystery. */
export const WHISPERS: readonly string[] = [
  'The master asked your name today. He has not asked anybody’s name in years.',
  'There was a light under the study door again, long after midnight.',
  'Dilly says the master keeps one drawer locked, and will not say why.',
  'Somebody left an extra blanket on your bed. Nobody will say who.',
];

/** The same for a day on the streets. */
export function streetRankFor(timesCaught: number, stolen: number): string {
  if (stolen === 0) return timesCaught === 0 ? 'Honest as the Day is Foggy' : 'Honest, but Unlucky';
  if (timesCaught === 0) return 'Fingers Like Feathers';
  return timesCaught <= 2 ? 'Hard Worker, Light Fingers' : 'The Constables’ Favourite';
}

/** A cheeky title for the end screen. */
export function rankFor(timesCaught: number, foodPinched: number): string {
  if (timesCaught === 0) return foodPinched >= 4 ? 'Cheekiest Child in England' : 'The Invisible Imp';
  if (timesCaught <= 2) return foodPinched >= 3 ? 'Pie-Pocketing Rascal' : 'Slippery Little Eel';
  if (timesCaught <= 5) return 'Promising Scallywag';
  return 'Loudest Sneak in London';
}

/** The letter that ends the streets. The postscript shows that word gets about. */
export function offer(timesPinched: number): { greeting: string; body: readonly string[]; signed: readonly string[]; postscript: string } {
  return {
    greeting: 'To the small sooty person in the den,',
    body: [
      'You have swept a chimney, sold the news, found a dog, and polished the boots of Sir Percy Puddleby. He has talked about nothing else for hours.',
      'We need a servant at Larkspur House. The work is hard, the stairs are many, and the soup is excellent. You will have your own bed, and a hat.',
      'Come on Monday, to the back door. Kindly wash first. Then wash again.',
    ],
    signed: ['Yours faithfully,', 'Mr Starch, Butler'],
    postscript: timesPinched === 0 ? 'P.S. They tell me you are honest. How very unusual.' : 'P.S. I hear you have quick fingers. We count the spoons.',
  };
}

/** Seconds as minutes and seconds, rounded up so that nothing ends at 0:01. */
export function clockTime(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
