import type { HouseState } from './house.ts';
import type { Menu, TableDef } from './table.ts';
import type { TrayDef } from './tray.ts';
import type { Wish } from './wardrobe.ts';

/** Where a part of the finale happens. `dining` is before the guests come, and `party` is after. */
export type Stage = 'study' | 'dining' | 'party' | 'street';
export type Speaker = 'jim' | 'larkspur' | 'starch' | 'suet' | 'sneed' | 'duchess' | 'puddleby' | 'bombazine';

/** Something that happens while a line is said. */
export type Happening = 'trip' | 'splat' | 'climbIn' | 'shut' | 'mount' | 'reveal' | 'away';

export type FinaleGame =
  | { kind: 'wardrobe'; wish: Wish }
  | { kind: 'table'; table: TableDef; menu: Menu }
  | { kind: 'tray'; tray: TrayDef };

export type Beat =
  | { kind: 'say'; in: Stage; who: Speaker; words: string; happens?: Happening }
  /** Hold Space to light the fire. */
  | { kind: 'fire'; in: 'dining' }
  | { kind: 'game'; game: FinaleGame };

/** Seconds of holding Space to light the fire. */
export const KINDLING = 2.6;

export const PARTY_MENU: Menu = {
  starter: { name: 'Smoked trout', cutlery: ['fishFork', 'fishKnife'] },
  main: { name: 'Roast goose', cutlery: ['fork', 'knife'] },
  pudding: { name: 'The Great Trifle', cutlery: ['dessertFork', 'dessertSpoon'] },
};
export const PARTY_WISH: Wish = {
  hint: 'A duchess is coming. I must look smart. But there will be forty candles, so nothing too warm.',
  wants: ['smart'],
  not: ['warm'],
};
/** Up from the kitchen to the dining room, with Sneed waiting by the door. */
export const TRIFLE_WAY: TrayDef = {
  load: 'trifle',
  way: [{ kind: 'passage', length: 7 }, { kind: 'stairs', length: 8 }, { kind: 'passage', length: 12 }],
  hazards: [{ kind: 'rug', at: 4, push: 1 }, { kind: 'cat', at: 10, push: -1 }, { kind: 'soap', at: 17, push: -1 }, { kind: 'foot', at: 23, push: 1 }],
};

/** What is said by the fire about each clue: what Jim found, and what it was. */
const FOUND: Readonly<Record<string, readonly [string, string]>> = {
  spoon: ['I found a bent tin spoon in the kitchen. It is from Grimstone.', 'I pinched it on the day I left. It was the only silver they had. It is not silver.'],
  blanket: ['And there is a scratchy blanket in the hall. Number 27.', 'I was number 27. It itches dreadfully. I cannot sleep without it in the house.'],
  drawing: ['Somebody drew Grimstone’s gate. From the inside.', 'I drew it every night, so that I would know it again from the outside.'],
  portrait: ['And the boy in that picture has your eyebrows.', 'He grew into them, in the end.'],
};
export const CLUES = Object.keys(FOUND);

const say = (at: Stage) => (who: Speaker, words: string, happens?: Happening): Beat => ({ kind: 'say', in: at, who, words, ...(happens && { happens }) });

/** The clues found, in the order they are talked about. */
const cluesIn = (state: HouseState): string[] => CLUES.filter((id) => state.clues.includes(id));

function fireside(state: HouseState): Beat[] {
  const clues = cluesIn(state);
  const study = say('study');
  return [
    study('larkspur', 'Come in, Jim. Sit down. No, in the chair. Servants may sit after midnight. I have just decided it.'),
    ...clues.flatMap((id) => [study('jim', FOUND[id]![0]), study('larkspur', FOUND[id]![1])]),
    clues.length === CLUES.length ? study('jim', 'You were a workhouse boy. Like me!')
      : clues.length > 0 ? study('jim', 'It is almost as if... No. You are much too posh.')
        : study('larkspur', 'You have not guessed? I left clues all over the house. I thought I was being obvious.'),
    study('larkspur', 'I was a workhouse boy, Jim. At Grimstone, like you. The same gate. The same gruel. Possibly the same spoonful.'),
    study('larkspur', 'They found me under the larkspur by the wall, so that is my name. Barnaby Larkspur. When I got a house, I gave it the name too.'),
    study('jim', 'How did you get out?'),
    study('larkspur', 'In a basket of washing. But YOU walked out of the front gate! I laughed for a week. Then I had Starch write to you.'),
    ...(state.timesPinched > 0 ? [study('larkspur', 'And you pinch things. I know. I pretended to be shocked.')] : []),
    study('larkspur', 'I have kept it secret for thirty years. Tomorrow I shall tell everybody, at a grand dinner party. With a trifle.'),
    study('jim', 'How big a trifle?'),
    study('larkspur', 'Jim, it will need its own chair.'),
  ];
}

function party(state: HouseState): Beat[] {
  const [dining, guests, street] = [say('dining'), say('party'), say('street')];
  const mouse = state.belongings.includes('mouse');
  return [
    dining('starch', 'The guests come at seven. There is no fire, the table is bare, and the master is in his socks. Jim!'),
    { kind: 'fire', in: 'dining' },
    dining('starch', 'A fire. Good. Now go up and put some clothes on the master.'),
    { kind: 'game', game: { kind: 'wardrobe', wish: PARTY_WISH } },
    dining('larkspur', 'How do I look? Be honest. No. Be kind.'),
    dining('jim', 'You look like somebody, sir.'),
    dining('starch', 'Now the grand table. Set the top end, for the master and the guest of honour. I have done the rest. With a ruler.'),
    { kind: 'game', game: { kind: 'table', table: { places: 2 }, menu: PARTY_MENU } },
    dining('suet', 'Here is the Great Trifle. Nine layers, forty eggs, and one cherry. Do not drop it. Do not even think about dropping it.'),
    dining('sneed', 'What a big trifle. What a small person. What a lot of stairs.'),
    { kind: 'game', game: { kind: 'tray', tray: TRIFLE_WAY } },
    guests('sneed', 'Made it, have you? Oh dear. Is that my foot again?', 'trip'),
    guests('jim', 'I always look out for your feet, Sneed. You should look out for the cat.'),
    guests('sneed', 'What cat? Whoa! Waaah!', 'splat'),
    guests('sneed', 'I am not sorry. I am sticky, but I am not sorry.'),
    guests('suet', 'I made two. I have met Sneed.'),
    guests('larkspur', 'Friends! I have a secret. I was born with nothing. I was number 27 at Grimstone Workhouse, and so I shall always be.'),
    guests('duchess', 'A number! How smart. I have only ever had names.'),
    guests('puddleby', 'And that is the boy who did my boots! Three cheers for the boots!'),
    guests('bombazine', 'Bravo! Signor Bombazine weeps! Look, real tears! But you have not lived until you have seen my CIRCUS!'),
    guests('bombazine', 'The elephant plays the trombone! The strongman knits! All we need is somebody small, who climbs, and is never, ever caught...'),
    guests('bombazine', 'You, boy! I have left our host’s present in my carriage. Would you fetch it? It is right at the back. In the dark.'),
    guests('larkspur', 'A present? For me? I have never had one with a ribbon on.'),
    street('jim', 'It is very dark in there.', 'climbIn'),
    street('bombazine', 'Further in! Behind the trombone!'),
    street('jim', 'There is no present. There is only a silly hat with bells on. It is just my size.'),
    street('bombazine', 'EXACTLY your size! The present is for ME! Ha ha!', 'shut'),
    street('bombazine', 'Up I hop! What a lovely dark street. Nobody can see whose carriage this is!', 'mount'),
    street('jim', 'Oi! I have not had my trifle!'),
    ...(mouse ? [street('jim', 'Never mind, Duchess. You are safe in my pocket. What? Yes. You may bite him.')] : []),
    street('larkspur', 'Who is shouting in my street? Stop! Let that boy out!', 'reveal'),
    street('bombazine', 'Ah. A light. And I had it painted so nicely, too. Giddy up!'),
    street('larkspur', 'Jim! I got out in a basket! You can get out of ANYTHING!', 'away'),
  ];
}

/**
 * The end of Larkspur House, one beat at a time: the secret by the fire, the
 * party, and the kidnap. It only ever goes forwards, so nothing in it can be
 * failed, and nothing in it changes his rank or his wages.
 */
export class Finale {
  readonly beats: readonly Beat[];
  private at = 0;
  /** Seconds spent on the fire. */
  private kindled = 0;
  fireLit = false;

  constructor(state: HouseState) {
    this.beats = [...fireside(state), ...party(state)];
  }

  /** What is happening now, or null once it is all over. */
  get beat(): Beat | null {
    return this.beats[this.at] ?? null;
  }

  /** How well the fire is catching, from 0 to 1. */
  get flame(): number {
    return Math.min(1, this.kindled / KINDLING);
  }

  /** On to the next beat. Lighting the fire has to be done, not skipped. */
  next(): Beat | null {
    if (this.beat && (this.beat.kind !== 'fire' || this.fireLit)) this.at++;
    return this.beat;
  }

  /** Holds Space at the fire for `dt` seconds. True on the step that it lights. */
  kindle(dt: number): boolean {
    if (this.beat?.kind !== 'fire' || this.fireLit) return false;
    this.kindled += dt;
    this.fireLit = this.kindled >= KINDLING;
    return this.fireLit;
  }
}

/** A cheeky title for the end of the house. `spills` is how often the trifle left its bowl. */
export function servantRank(state: HouseState, spills: number): string {
  const all = cluesIn(state).length === CLUES.length;
  if (all && spills === 0) return 'The Cleverest Servant Ever Stolen';
  if (all) return 'The Nosiest Nose in London';
  if (state.timesPinched >= 3) return 'The Pincher, Pinched';
  if (spills === 0) return 'Steadiest Hands in Captivity';
  return 'Best Servant Ever Mislaid';
}

/** What the end screen says about it all. */
export function partySummary(state: HouseState, spills: number): string {
  const { coins } = state;
  return [
    'One secret told, one trifle worn, and one servant missing. Mr Starch has written it in his book, and underlined it.',
    `Clues found: ${cluesIn(state).length} of ${CLUES.length}   •   Trifle spilt: ${spills === 0 ? 'never' : spills === 1 ? 'once' : `${spills} times`}   •   In your sock: ${coins} coin${coins === 1 ? '' : 's'}`,
    `They'll call you: ${servantRank(state, spills)}`,
  ].join('\n\n');
}
