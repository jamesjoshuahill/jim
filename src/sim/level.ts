import type { Vec } from './geometry.ts';
import type { PropDef, PropKind } from './props.ts';
import type { TableDef } from './table.ts';
import type { TrayDef } from './tray.ts';
import type { Wish } from './wardrobe.ts';

export type GuardLook = 'matron' | 'cook' | 'master' | 'porter' | 'constable' | 'overseer' | 'beanpole' | 'butler' | 'housekeeper' | 'housecook';
export type KidLook = 'pip' | 'dot' | 'tuck' | 'florrie' | 'nell' | 'wick' | 'bully' | 'mags' | 'jem' | 'sprat' | 'dilly' | 'bert' | 'sneed' | 'gentleman';
export type FolkLook =
  | 'loveday' | 'inkpen' | 'buttons' | 'brisket' | 'puddleby' | 'flue' | 'barnacle'
  | 'quill' | 'tansy' | 'fipps' | 'plume' | 'posy' | 'wheeze' | 'crumb' | 'spud' | 'pippin' | 'pedlar';

/** Oliver in his own old clothes, and in what each better job gives him to wear. */
export type OliverLook = 'child' | 'hallboy' | 'livery' | 'suit';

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

/** Bad manners in a posh house. */
export type Rudeness = 'running' | 'raspberry' | 'eating';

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
  /** Stays at the start of their route until this job is done. */
  waitsFor?: string;
  /** Whispers a warning when this guard comes near. */
  warnsAbout?: string;
  /** The guard a teller of tales always runs to. Otherwise it is whichever of the staff is nearest. */
  tells?: string;
  /** What a teller of tales shouts when he sees you, when he has told, and when he is bought off. */
  tales?: { saw: readonly string[]; told: readonly string[]; bribed: readonly string[] };
  /** Somebody too grand to put up with bad manners, though not one of the staff. */
  minds?: {
    cone: Cone;
    /** How many black marks it costs in front of them. */
    marks: number;
    /** Said on hearing it without seeing who it was. */
    heard: { running: string; raspberry: string };
    /** Said on seeing it. */
    saw: Readonly<Record<Rudeness, readonly string[]>>;
  };
}

export type SmallGame =
  /** A different menu every time. */
  | { kind: 'table'; table: TableDef }
  /** `to` is where Oliver has got to by the end of it. */
  | { kind: 'tray'; tray: TrayDef; to: Vec }
  /** A different wish each day. */
  | { kind: 'wardrobe'; wishes: readonly Wish[] };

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
  fetch?: {
    from: PropKind;
    what: string;
    hint: string;
    /** It is lost. Each prop it might be is named by `id`, with a hint, and it is a different one each day. */
    lost?: Readonly<Record<string, string>>;
  };
  pose: 'scrub' | 'wash' | 'mend' | 'beat';
  /** Food. Left out on the streets, where jobs pay in coins. */
  pay?: string;
  /** A small game, played in its own scene, instead of holding Space. */
  game?: SmallGame;
  /** What Oliver says on finding that his rival has undone it. Left out if that cannot happen. */
  spoilt?: string;
  /** What Oliver says when it is done, if it is worth saying. */
  done?: string;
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

// --- Larkspur House -----------------------------------------------------------

export interface Rect extends Vec {
  w: number;
  h: number;
}

export interface RoomDef extends Rect {
  id: string;
  /** As the butler writes it in his book: "the library". */
  name: string;
}

/** A job that cannot be started until its bell rings, and then has to be done in time. */
export interface BellDef {
  job: string;
  /** Seconds into the day, though it rings sooner if there is nothing else left to do. */
  at: number;
  /** Seconds allowed. */
  limit: number;
  /** Whoever rang it, and for what. */
  ring: string;
}

/** Something to be found out about the gentleman, once a rank may go into its room. */
export interface ClueDef extends Vec {
  id: string;
  /** What Space does. */
  look: string;
  /** What Oliver makes of it, there and then and again at bedtime. */
  words: string;
  musing: string;
}

export interface GoodDef {
  /** A belonging, or a kind of food. */
  id: string;
  name: string;
  price: number;
  /** What it is for. */
  note: string;
  food?: true;
  /** Where it goes in the attic. */
  place?: Vec;
}

export interface ShopDef {
  id: 'pedlar' | 'cook';
  name: string;
  /** Said when Oliver comes to buy, buys, cannot, and sells a spoon. */
  hello: string;
  sold: string;
  poor: string;
  /** Coins for a silver spoon, no questions asked. */
  spoons?: { price: number; thanks: string };
  goods: readonly GoodDef[];
}

/** What a servant of one rank does all day. */
export interface DayDef {
  /** Ids of the chores in `jobs`. They are done wherever the rank is allowed. */
  jobs: readonly string[];
  /** Ids of the rooms this rank may be in. Stairs and doorways are always allowed. */
  rooms: readonly string[];
  /** Coins for a good day. */
  pay: number;
  /** Seconds from morning to bedtime, small games and all. The day has no end if left out. */
  length?: number;
  /** In the order they ring. One at a time. */
  bells?: readonly BellDef[];
  /** What Oliver wears for this job. His own old clothes if it comes with none. */
  wears?: OliverLook;
  /** Oliver's first words of the day. */
  hello: string;
}

export interface HouseDef {
  /** From the bottom up. There may be ranks that have no day built yet. */
  ranks: readonly string[];
  /** One for each rank, from the bottom up. */
  days: readonly DayDef[];
  rooms: readonly RoomDef[];
  /** Beside Oliver's bed, where every day but the first begins. */
  wakeAt: Vec;
  /** Where he is marched to when he is caught. */
  sentTo: Vec;
  /** Silver spoons to be pinched. This guard counts them on his rounds. */
  spoons?: { at: readonly Vec[]; counter: string };
  clues?: readonly ClueDef[];
  /** The kid who sneaks off once a day to undo a finished job, this long after it is done. */
  rival?: { kid: string; after: number; sets: string; foiled: string };
  /** She comes to the yard when the day's work is done. On the very first morning she is there already, and `meets` him. */
  pedlar?: Vec & { shop: ShopDef; cry: string; meets: string };
  /** A guard who sells food all day. */
  cook?: { guard: string; shop: ShopDef };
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
  offLimits: readonly Rect[];
  food: readonly FoodDef[];
  signs: readonly RoomSign[];
  /** Townsfolk, stalls and paid jobs, for a level out in the streets. */
  street?: StreetDef;
  /** Ranks, rooms and working days, for a level in service. */
  house?: HouseDef;
}
