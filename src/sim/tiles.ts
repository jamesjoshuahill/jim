// What each character in a level map means. The sim only cares about `solid`
// and `opaque`; the art layer decides how each kind looks.

export type TileKind =
  | 'wall' | 'floor' | 'cobble' | 'pavement' | 'road' | 'gate' | 'exit'
  | 'bed' | 'table' | 'shelf' | 'stove' | 'tub' | 'sheet' | 'crate' | 'well' | 'cart'
  | 'bell' | 'keyhook' | 'foodtable'
  | 'hideBed' | 'hideCupboard' | 'hideBasket' | 'hideBarrel';

export interface TileInfo {
  kind: TileKind;
  /** Nobody can walk through it. */
  solid: boolean;
  /** Nobody can see through it. */
  opaque: boolean;
}

const tile = (kind: TileKind, solid = false, opaque = false): TileInfo => ({ kind, solid, opaque });

export const LEGEND: Readonly<Record<string, TileInfo>> = {
  '#': tile('wall', true, true),
  '.': tile('floor'),
  ',': tile('cobble'),
  '-': tile('pavement'),
  '=': tile('road'),
  G: tile('gate', true, true),
  E: tile('exit'),
  b: tile('bed', true),
  T: tile('table', true),
  S: tile('shelf', true, true),
  K: tile('stove', true),
  W: tile('tub', true),
  H: tile('sheet', true, true),
  X: tile('crate', true, true),
  Y: tile('well', true),
  V: tile('cart', true, true),
  R: tile('bell', true),
  k: tile('keyhook', true),
  f: tile('foodtable', true),
  U: tile('hideBed', true),
  C: tile('hideCupboard', true, true),
  L: tile('hideBasket', true),
  O: tile('hideBarrel', true),
};

export const isHidingPlace = (kind: TileKind): boolean => kind.startsWith('hide');
