import type { Vec } from './geometry.ts';
import type { PropDef, PropKind } from './props.ts';

export type GuardLook = 'matron' | 'cook' | 'master' | 'porter' | 'constable' | 'overseer' | 'beanpole';
export type KidLook = 'pip' | 'dot' | 'tuck' | 'florrie' | 'nell' | 'wick' | 'bully' | 'mags' | 'jem' | 'sprat';
export type FolkLook =
  | 'loveday' | 'inkpen' | 'buttons' | 'brisket' | 'puddleby' | 'flue' | 'barnacle'
  | 'quill' | 'tansy' | 'fipps' | 'plume' | 'posy' | 'wheeze' | 'crumb' | 'spud' | 'pippin';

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
  | { kind: 'racket'; shout: string }
  /**
   * Knows about the street jobs. `find` is who to ask for each one, `help` is
   * for while you are doing it, and `otherwise` is said when neither applies.
   */
  | { kind: 'tips'; find: Readonly<Record<string, string>>; help: Readonly<Record<string, string>>; otherwise: readonly string[] };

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
  pose: 'scrub' | 'wash' | 'mend' | 'beat';
  /** Food. Left out on the streets, where jobs pay in coins. */
  pay?: string;
  /** Someone with something to say when it is done, if they are about. */
  afterwards?: { guard: string; lines: readonly string[] };
}

export interface FoodDef extends Vec {
  name: string;
}

export interface RoomSign extends Vec {
  text: string;
}

// --- the streets ------------------------------------------------------------

/** Someone in the street. Anyone can be asked for work, and most have a pocket. */
export interface FolkDef {
  id: string;
  name: string;
  look: FolkLook;
  route: readonly Waypoint[];
  /** What they say, in turn, when asked for work they don't have. */
  lines: readonly string[];
  /** Coins in their pocket. */
  pocket: number;
  /** What they say to a child selling newspapers, and whether they buy one. */
  paper: { buys: boolean; line: string };
  /** The stall they keep, if they keep one. They sell from the front of it. */
  stall?: string;
}

/** A market stall. The prop with the same `id` is its counter. */
export interface StallDef {
  id: string;
  sells: string;
  price: number;
  /** How many can be pinched before the keeper counts them. */
  spare: number;
}

interface StreetJob {
  id: string;
  title: string;
  /** Who to ask. */
  giver: string;
  pay: number;
  /** Said when they take you on, when you ask again, and when it is done. */
  offer: string;
  reminder: string;
  thanks: string;
  /** The goal shown while it is being done. */
  goal: string;
}

export type StreetJobDef = StreetJob & (
  /** Something lost, to be found and led back. */
  | { kind: 'find'; at: Vec; back: string }
  | { kind: 'sell'; what: string; count: number; back: string }
  | { kind: 'deliver'; what: string; to: string }
  /** Done by holding Space, at the spots of the chore with the same id in `jobs`. */
  | { kind: 'work' }
  /** Up the chimney of the house behind the prop with this id. See chimney.ts. */
  | { kind: 'climb'; door: string }
);

export interface StreetDef {
  folk: readonly FolkDef[];
  stalls: readonly StallDef[];
  jobs: readonly StreetJobDef[];
  /** The food the street kids share, once, with someone who is very hungry. */
  crust: string;
}

/** Everything that makes one place playable. Later phases add more of these. */
export interface LevelDef {
  id: string;
  /** Walls and ground. See the legend in place.ts. */
  map: readonly string[];
  /** Everything standing on it. */
  props: readonly PropDef[];
  start: Vec;
  /** Where the player is put after being caught once they are through the gate, if there is one. */
  outsideStart?: Vec;
  guards: readonly GuardDef[];
  kids: readonly KidDef[];
  jobs: readonly JobDef[];
  /** Extra pay for finishing every job. */
  allJobsPay?: string;
  /** Where carrying something for a job is no excuse for being there. */
  offLimits: readonly { x: number; y: number; w: number; h: number }[];
  food: readonly FoodDef[];
  signs: readonly RoomSign[];
  /** Townsfolk, stalls and paid jobs, for a level out in the streets. */
  street?: StreetDef;
}
