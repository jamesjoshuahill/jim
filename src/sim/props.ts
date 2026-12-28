import type { Shape } from './geometry.ts';

export type PropKind =
  | 'bed' | 'sleeper' | 'cupboard' | 'basket' | 'barrel' | 'bush'
  | 'table' | 'bench' | 'desk' | 'armchair' | 'shelf' | 'dresser' | 'clock' | 'range' | 'sacks' | 'cauldron'
  | 'loom' | 'sink' | 'wheel' | 'stain' | 'signpost' | 'sheet' | 'crate' | 'woodpile' | 'well' | 'cart' | 'tree' | 'lamp'
  | 'bell' | 'keyhook' | 'rug' | 'bucket'
  | 'stall' | 'carpet' | 'bootbox' | 'doorstep' | 'den' | 'organ'
  | 'cot' | 'churn' | 'crock' | 'coalheap' | 'fireplace' | 'brass' | 'banquet' | 'curtain' | 'sofa' | 'piano' | 'plant' | 'fourposter'
  | 'teatray' | 'doormat' | 'mirror' | 'spectacles' | 'partition';

/** One object, standing anywhere. `x, y` is the middle of its footprint. */
export interface PropDef {
  kind: PropKind;
  x: number;
  y: number;
  /** Size of the footprint, for things that come in different lengths. */
  w?: number;
  h?: number;
  /** Turned by this many radians. */
  angle?: number;
  /** Names one particular prop, such as a stall, or whose bed it is. */
  id?: string;
  /** Painted on a partition: whose door it is. */
  name?: string;
  /** The food set out on a stall. */
  goods?: string;
}

interface PropInfo {
  /** Radius of a round footprint, or default size of a box. */
  size: { r: number } | { w: number; h: number };
  /** Can't be walked through. */
  solid: boolean;
  /** Can't be seen over. */
  opaque: boolean;
  /** The player can get in, under or behind it. */
  hide?: string;
}

const round = (r: number, opaque = false, hide?: string): PropInfo => ({ size: { r }, solid: true, opaque, ...(hide && { hide }) });
const box = (w: number, h: number, opaque = false, hide?: string): PropInfo => ({ size: { w, h }, solid: true, opaque, ...(hide && { hide }) });
const flat = (w: number, h: number): PropInfo => ({ size: { w, h }, solid: false, opaque: false });

export const PROPS: Readonly<Record<PropKind, PropInfo>> = {
  bed: box(0.95, 1.95, false, 'Hide under the bed'),
  sleeper: box(0.95, 1.95),
  cupboard: box(1.05, 0.55, true, 'Hide in the cupboard'),
  basket: round(0.4, false, 'Hide in the basket'),
  barrel: round(0.38, false, 'Hide in the barrel'),
  bush: round(0.55, false, 'Hide in the bush'),
  table: box(2, 0.85),
  bench: box(2, 0.26),
  desk: box(2.6, 1),
  armchair: flat(1.1, 0.8),
  shelf: box(1.6, 0.45, true),
  dresser: box(1.6, 0.45, true),
  clock: box(0.6, 0.4, true),
  range: box(3, 0.75),
  sacks: round(0.5),
  cauldron: round(0.5),
  loom: box(2.3, 1.2, true),
  sink: box(1.5, 0.65),
  wheel: round(0.45),
  stain: flat(1.1, 0.7),
  signpost: round(0.1),
  sheet: box(4, 0.12, true),
  crate: box(0.85, 0.7, true),
  woodpile: box(2, 0.6, true),
  well: round(1),
  cart: box(2.3, 0.95, true),
  tree: round(0.28, true),
  lamp: round(0.1),
  bell: round(0.35),
  keyhook: flat(0.6, 0.1),
  rug: flat(3.6, 2.2),
  bucket: flat(0.4, 0.3),
  stall: box(2.4, 0.85),
  carpet: box(1.7, 0.12, true),
  bootbox: box(0.6, 0.45),
  doorstep: flat(1.2, 0.4),
  den: box(1.9, 0.9, true, 'Slip into the den'),
  organ: box(0.95, 0.5),
  cot: box(0.95, 1.95),
  churn: round(0.35),
  crock: round(0.3),
  coalheap: round(0.7),
  fireplace: box(1.7, 0.5),
  brass: round(0.24),
  banquet: box(7, 1.4),
  curtain: box(1.2, 0.3, false, 'Hide behind the curtain'),
  sofa: box(2.3, 0.75, false, 'Hide behind the sofa'),
  piano: box(1.9, 1.1, true),
  plant: round(0.3),
  fourposter: box(2, 2.3, false, 'Hide under the bed'),
  teatray: box(0.95, 0.6),
  doormat: flat(1.4, 0.5),
  mirror: box(0.9, 0.3),
  spectacles: flat(0.4, 0.2),
  partition: box(2, 0.5, true),
};

export function shapeOf(prop: PropDef): Shape {
  const { size } = PROPS[prop.kind];
  if ('r' in size) return { kind: 'circle', x: prop.x, y: prop.y, r: size.r };
  return { kind: 'box', x: prop.x, y: prop.y, w: prop.w ?? size.w, h: prop.h ?? size.h, angle: prop.angle ?? 0 };
}
