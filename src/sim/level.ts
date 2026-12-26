import type { Vec } from './geometry.ts';
import type { PropDef, PropKind } from './props.ts';

export type GuardLook = 'matron' | 'cook' | 'master' | 'porter' | 'constable' | 'overseer';
export type KidLook = 'pip' | 'dot' | 'tuck' | 'florrie' | 'nell' | 'wick' | 'bully';

export interface Cone {
  range: number;
  halfAngle: number;
}

export interface Waypoint extends Vec {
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
  /** Where they pace once the key has been taken, too worried to doze off again. */
  worriedRoute?: readonly Waypoint[];
  /** Workhouse staff: they answer the dinner bell, and the bully tells tales to them. */
  staff: boolean;
  /** Lines said when this person catches the player. */
  caughtLines: readonly string[];
}

/** What a friend does when you ask. */
export type Favour =
  /** Just a word of advice. */
  | { kind: 'tip' }
  /** Hands over something to eat, once. */
  | { kind: 'food'; food: string }
  /** Makes a racket, so grown-ups come to them instead of you. */
  | { kind: 'racket'; shout: string };

export interface KidDef {
  id: string;
  name: string;
  look: KidLook;
  route: readonly Waypoint[];
  pose?: 'sit' | 'scrub' | 'sweep' | 'wash';
  /** Friends have a favour; the bully has a cone, and tells the staff what he sees. */
  role: { friend: true; favour: Favour } | { friend: false; cone: Cone };
  /** What they say, in turn. */
  lines: readonly string[];
  /** Said to anyone passing by with their arms full. */
  sneers?: readonly string[];
  /** Whispers a warning when this guard comes near. */
  warnsAbout?: string;
}

/**
 * A chore. There is one spot to work at for every prop of kind `at`, and the
 * whole chore pays in food. Grown-ups leave a child who is hard at work alone.
 */
export interface JobDef {
  id: string;
  title: string;
  /** What Space does: "Scrub the floor". */
  verb: string;
  at: PropKind;
  /** Seconds each spot takes with a comfortably full stomach. */
  seconds: number;
  /** Something that has to be brought here first. */
  fetch?: { from: PropKind; what: string; hint: string };
  pose: 'scrub' | 'wash' | 'mend';
  pay: string;
  /** Someone with something to say when it is done, if they are about. */
  afterwards?: { guard: string; lines: readonly string[] };
}

export interface FoodDef extends Vec {
  name: string;
}

export interface RoomSign extends Vec {
  text: string;
}

/** Everything that makes one place playable. Later phases add more of these. */
export interface LevelDef {
  id: string;
  /** Walls and ground. See the legend in place.ts. */
  map: readonly string[];
  /** Everything standing on it. */
  props: readonly PropDef[];
  start: Vec;
  /** Where the player is put after being caught once they are through the gate. */
  outsideStart: Vec;
  guards: readonly GuardDef[];
  kids: readonly KidDef[];
  jobs: readonly JobDef[];
  /** Extra pay for finishing every job. */
  allJobsPay: string;
  /** Where carrying something for a job is no excuse for being there. */
  offLimits: readonly { x: number; y: number; w: number; h: number }[];
  food: readonly FoodDef[];
  signs: readonly RoomSign[];
}
