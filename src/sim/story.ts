import type { World } from './world.ts';
import type { Vec } from './grid.ts';
import { centre } from './grid.ts';

export interface Objective {
  text: string;
  /** Where the hint arrow points. */
  at: Vec;
}

/** What the player should do next. */
export function objective(world: World): Objective {
  const find = (kind: string): Vec => {
    for (const { tx, ty, tile } of world.grid.each()) if (tile.kind === kind) return centre(tx, ty);
    throw new Error(`No ${kind} on this map`);
  };
  if (!world.player.hasKey) return { text: "Pinch the gate key from the Master's office", at: find('keyhook') };
  if (!world.grid.gateOpen) return { text: 'Cross the yard and unlock the gate', at: find('gate') };
  if (!world.outside) {
    const { tx, ty } = world.level.outsideStart;
    return { text: 'Out of the gate, quick!', at: centre(tx, ty) };
  }
  return { text: 'Slip past the constable to the alley', at: find('exit') };
}

/** A cheeky title for the end screen. */
export function rankFor(timesCaught: number, foodPinched: number): string {
  if (timesCaught === 0) return foodPinched >= 4 ? 'Cheekiest Child in England' : 'The Invisible Imp';
  if (timesCaught <= 2) return foodPinched >= 3 ? 'Pie-Pocketing Rascal' : 'Slippery Little Eel';
  if (timesCaught <= 5) return 'Promising Scallywag';
  return 'Loudest Sneak in London';
}
