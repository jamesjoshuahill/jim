import type { Vec } from './geometry.ts';
import type { World } from './world.ts';

export interface Objective {
  text: string;
  /** Where the hint arrow points. */
  at: Vec;
}

/** What the player should do next. */
export function objective(world: World): Objective {
  const { place, player } = world;
  if (!player.hasKey) {
    const hook = place.props.find((p) => p.kind === 'keyhook');
    if (!hook) throw new Error('No key on this map');
    return { text: "Pinch the gate key from the Master's office", at: hook };
  }
  if (!place.gateOpen) return { text: 'Cross the yard and unlock the gate', at: place.middleOf('gate') };
  if (!world.outside) return { text: 'Out of the gate, quick!', at: world.level.outsideStart };
  return { text: 'Slip past the constable to the end of the street', at: place.middleOf('exit') };
}

/** A cheeky title for the end screen. */
export function rankFor(timesCaught: number, foodPinched: number): string {
  if (timesCaught === 0) return foodPinched >= 4 ? 'Cheekiest Child in England' : 'The Invisible Imp';
  if (timesCaught <= 2) return foodPinched >= 3 ? 'Pie-Pocketing Rascal' : 'Slippery Little Eel';
  if (timesCaught <= 5) return 'Promising Scallywag';
  return 'Loudest Sneak in London';
}
