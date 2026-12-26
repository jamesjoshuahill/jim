import type { Cone } from './vision.ts';

export type GuardLook = 'matron' | 'cook' | 'master' | 'porter' | 'constable';

export interface Waypoint {
  tx: number;
  ty: number;
  /** Seconds to stand here. */
  wait?: number;
  /** Which way to look while waiting, in radians (0 is right, PI/2 is down). */
  face?: number;
}

export interface GuardDef {
  id: string;
  name: string;
  look: GuardLook;
  route: readonly Waypoint[];
  cone: Cone;
  /** Dozes at the first waypoint until a noise wakes them. */
  sleeper?: boolean;
  /** Comes running when the dinner bell rings. */
  hearsBell: boolean;
  /** Lines said when this person catches the player. */
  caughtLines: readonly string[];
}

export interface TileSpot {
  tx: number;
  ty: number;
}

export interface FoodDef extends TileSpot {
  name: string;
}

export interface RoomSign extends TileSpot {
  text: string;
}

/** Everything that makes one place playable. Later phases add more of these. */
export interface LevelDef {
  id: string;
  map: readonly string[];
  start: TileSpot;
  /** Where the player is put after being caught once they are through the gate. */
  outsideStart: TileSpot;
  guards: readonly GuardDef[];
  food: readonly FoodDef[];
  signs: readonly RoomSign[];
}
