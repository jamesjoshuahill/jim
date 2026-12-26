import type { Vec } from './geometry.ts';
import type { Street } from './street.ts';
import type { World } from './world.ts';

export interface Objective {
  text: string;
  /** Where the hint arrow points, or null when Oliver has to find it himself. */
  at: Vec | null;
}

/** What the player should do next. */
export function objective(world: World): Objective {
  const { place, player, street } = world;
  if (street) return streetObjective(street, world);
  if (!player.hasKey) {
    const hook = place.props.find((p) => p.kind === 'keyhook');
    if (!hook) throw new Error('No key on this map');
    return { text: "Pinch the gate key from the Master's office", at: hook };
  }
  if (!place.gateOpen) return { text: 'Cross the yard and unlock the gate', at: place.middleOf('gate') };
  if (!world.outside) return { text: 'Out of the gate, quick!', at: world.level.outsideStart ?? null };
  return { text: 'Slip past the constable to the end of the street', at: place.middleOf('exit') };
}

/** The arrow helps only when Oliver knows where to go: the rest is asking about. */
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
