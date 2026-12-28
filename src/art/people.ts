import type { FolkLook, GuardLook, KidLook, JimLook } from '../sim/level.ts';
import { type Ctx, type Point, blob, box, curve, fade, line, oval, poly, rounded, softShadow, tone } from './shapes.ts';

/** `undressed` is the gentleman before Jim has helped him: shirt, trousers and stockinged feet. `nightshirt` is Jim, ready for bed. */
export type Look = GuardLook | KidLook | FolkLook | JimLook | 'undressed' | 'nightshirt' | PartyLook;
/** Guests who come only to the dinner party. */
type PartyLook = 'duchess' | 'bombazine';
export type Facing = 'down' | 'up' | 'side';
export type Pose = 'stand' | 'asleep' | 'sit' | 'scrub' | 'sweep' | 'wash' | 'mend' | 'beat' | 'climb' | 'brush';

export const PERSON = { width: 104, height: 150, feetY: 138 } as const;
export const FACINGS: readonly Facing[] = ['down', 'up', 'side'];
/** Standing still, then four steps of a walk (or of a chore). */
export const FRAMES = 5;

type Hat = 'cap' | 'bigcap' | 'bonnet' | 'mob' | 'cook' | 'topper' | 'helmet' | 'bowler' | 'plumed' | 'straw' | 'nightcap' | 'none';
/** What someone carries about, which is often a clue to the job they have for you. */
type Holding = 'lead' | 'papers' | 'beater' | 'brush' | 'parcel' | 'book' | 'flowers' | 'cane' | 'apple';

interface Style {
  /** Height without a hat. */
  tall: number;
  /** Half the width at the shoulders and at the waist. */
  shoulders: number;
  waist: number;
  head: number;
  coat: string;
  /** Where the coat or skirt ends, from 0 (feet) to 1 (hips). */
  hem: number;
  skirt?: boolean;
  legs: string;
  apron?: string;
  scarf?: string;
  waistcoat?: string;
  buttons?: string;
  /** A bow tie. */
  bow?: string;
  skin: string;
  hair: string;
  long?: boolean;
  beard?: 'moustache' | 'whiskers' | 'beard';
  freckles?: boolean;
  hat: Hat;
  hatColour?: string;
  holds?: Holding;
  glasses?: boolean;
  /** Boots and trousers caked with it. */
  muddy?: boolean;
  /** A wooden leg. */
  peg?: boolean;
  /** A powdered wig over his own hair: rows of curls over the ears, tied at the back. */
  wig?: boolean;
}

const kid = (over: Partial<Style>): Style => ({
  tall: 72, shoulders: 10.5, waist: 9.5, head: 9.6, coat: '#5b5f66', hem: 0.74, legs: '#3f3c3e', skin: '#dcb193', hair: '#4a3224', hat: 'none', ...over,
});

/** Jim himself, whatever he has on. */
const jim = (clothes: Partial<Style>): Style => kid({ hair: '#6f4122', freckles: true, tall: 74, ...clothes });

const STYLES: Record<Look, Style> = {
  child: jim({ coat: '#7d4a35', scarf: '#b08a3e', legs: '#434853', hat: 'bigcap', hatColour: '#59604a' }),
  hallboy: jim({ coat: '#4a6076', waistcoat: '#b3a688', buttons: '#5a4632', legs: '#3b3f49', hat: 'cap', hatColour: '#3f5264' }),
  // The same livery as Sneed's, wig and all.
  livery: jim({ coat: '#8e2f3a', hem: 0.62, waistcoat: '#c9a557', buttons: '#ffe9a8', legs: '#efe9da', wig: true }),
  nightshirt: jim({ coat: '#cfc9ba', skirt: true, hem: 0.3, legs: '#dcb193', hat: 'nightcap' }),
  suit: jim({ coat: '#2a2c3a', hem: 0.6, waistcoat: '#b9bcc4', buttons: '#4a4c58', bow: '#7a2f4a', legs: '#565863' }),
  pip: kid({ skin: '#8a5c42', hair: '#1f1a1b', hat: 'cap', hatColour: '#4b4440' }),
  dot: kid({ tall: 60, shoulders: 9, waist: 9, head: 9.4, skirt: true, hem: 0.3, coat: '#69727c', apron: '#b9b2a2', hair: '#a5713a', long: true, hat: 'none' }),
  tuck: kid({ tall: 70, shoulders: 12.5, waist: 13.5, head: 10.4, coat: '#66604f', skin: '#e2b99c', hair: '#8d4c26', freckles: true }),
  florrie: kid({ tall: 70, skirt: true, hem: 0.28, coat: '#5d6470', apron: '#b5ac9a', skin: '#b98562', hair: '#2a2022', long: true, hat: 'mob' }),
  nell: kid({ tall: 78, skirt: true, hem: 0.26, coat: '#6b5a55', apron: '#bdb4a3', skin: '#dba98a', hair: '#8c5a2b', long: true, hat: 'mob' }),
  wick: kid({ tall: 76, shoulders: 10, waist: 8.5, coat: '#4f5a56', skin: '#d6a786', hair: '#c09a58', hat: 'cap', hatColour: '#5a5046' }),
  bully: kid({ tall: 86, shoulders: 14.5, waist: 14, head: 10.6, coat: '#3f4a3c', waistcoat: '#7a6236', legs: '#33302f', skin: '#e0b096', hair: '#2f2623', hat: 'cap', hatColour: '#33383a' }),
  matron: { tall: 106, shoulders: 12.5, waist: 10.5, head: 9.8, skirt: true, hem: 0.03, coat: '#343847', legs: '#25232a', apron: '#cfc8b8', skin: '#dcae92', hair: '#77747a', hat: 'bonnet' },
  cook: { tall: 98, shoulders: 16.5, waist: 18, head: 10.6, skirt: true, hem: 0.05, coat: '#714b52', legs: '#2c2527', apron: '#d8d0bd', skin: '#a8714e', hair: '#2b201e', hat: 'cook' },
  master: { tall: 104, shoulders: 17, waist: 20.5, head: 11, coat: '#432e38', hem: 0.62, legs: '#37343a', waistcoat: '#7d6a3c', buttons: '#cdb068', skin: '#dea189', hair: '#b7b1a6', beard: 'whiskers', hat: 'topper' },
  overseer: { tall: 107, shoulders: 13, waist: 11.5, head: 9.8, coat: '#5a5a4e', hem: 0.72, legs: '#2f2c30', waistcoat: '#6d3b36', buttons: '#cdb068', skin: '#e0b79c', hair: '#6b3f22', beard: 'moustache', hat: 'bowler' },
  porter: { tall: 100, shoulders: 14, waist: 13, head: 10, coat: '#4f4c36', hem: 0.5, legs: '#39312d', scarf: '#6b3a30', skin: '#c99a7b', hair: '#98938a', beard: 'beard', hat: 'cap', hatColour: '#3b352f' },
  constable: { tall: 110, shoulders: 15.5, waist: 13.5, head: 10, coat: '#24304a', hem: 0.56, legs: '#1c2233', buttons: '#c5ccd8', skin: '#7b5038', hair: '#1c1718', beard: 'moustache', hat: 'helmet' },

  // Larkspur House.
  butler: { tall: 112, shoulders: 13.5, waist: 12, head: 10, coat: '#22212a', hem: 0.5, legs: '#3b3a44', waistcoat: '#c9c2b2', buttons: '#8d8779', skin: '#e2b99c', hair: '#8f8b86', beard: 'whiskers', hat: 'none' },
  housekeeper: { tall: 101, shoulders: 13, waist: 12.5, head: 10, skirt: true, hem: 0.03, coat: '#3c2f4a', legs: '#25232a', apron: '#efeae0', skin: '#8a5c42', hair: '#5a5455', hat: 'mob', glasses: true },
  housecook: { tall: 94, shoulders: 17, waist: 19.5, head: 11, skirt: true, hem: 0.05, coat: '#4c6a6b', legs: '#2c2527', apron: '#efeae0', skin: '#e6b79c', hair: '#a4552a', hat: 'cook' },
  sneed: { tall: 114, shoulders: 13, waist: 10.5, head: 9.6, coat: '#8e2f3a', hem: 0.62, legs: '#efe9da', waistcoat: '#c9a557', buttons: '#ffe9a8', skin: '#ecc9b2', hair: '#eeebe4', hat: 'none', wig: true },
  dilly: kid({ tall: 74, skirt: true, hem: 0.26, coat: '#5d7690', apron: '#e2dccd', skin: '#7b5038', hair: '#1c1718', long: true, hat: 'mob' }),
  bert: kid({ tall: 80, shoulders: 11.5, coat: '#7a6236', scarf: '#8a4038', legs: '#4a4038', skin: '#e2b99c', hair: '#a4552a', freckles: true, hat: 'cap', hatColour: '#6b5a44' }),

  gentleman: { tall: 108, shoulders: 12.5, waist: 11, head: 10, coat: '#3d3a5c', hem: 0.14, legs: '#2f2c38', scarf: '#8d7443', skin: '#d9ab8c', hair: '#6b6a72', beard: 'whiskers', hat: 'none' },
  undressed: { tall: 108, shoulders: 12, waist: 10.5, head: 10, coat: '#e6e0d2', hem: 0.86, legs: '#4a4756', skin: '#d9ab8c', hair: '#6b6a72', beard: 'whiskers', hat: 'none' },
  pedlar: { tall: 94, shoulders: 13, waist: 14, head: 10, skirt: true, hem: 0.08, coat: '#8a5a2c', legs: '#2c2527', apron: '#4c6a6b', scarf: '#a03a32', skin: '#a8714e', hair: '#2b201e', long: true, hat: 'straw', holds: 'flowers' },

  duchess: { tall: 103, shoulders: 13, waist: 12, head: 10, skirt: true, hem: 0.02, coat: '#5d4a86', legs: '#25232a', scarf: '#e6dfd0', skin: '#8a5c42', hair: '#d8d4ca', hat: 'plumed', hatColour: '#8e6aa8' },
  bombazine: { tall: 106, shoulders: 16.5, waist: 18, head: 10.8, coat: '#b5382f', hem: 0.6, legs: '#efe9da', waistcoat: '#e2b33c', buttons: '#fff0b0', bow: '#3c5a86', skin: '#dea189', hair: '#1c1718', beard: 'moustache', hat: 'topper' },

  // The streets.
  beanpole: { tall: 117, shoulders: 11.5, waist: 9.5, head: 9.2, coat: '#24304a', hem: 0.6, legs: '#1c2233', buttons: '#c5ccd8', skin: '#e6bfa4', hair: '#a4552a', beard: 'whiskers', hat: 'helmet' },
  mags: kid({ tall: 76, skirt: true, hem: 0.36, coat: '#7a4a4a', scarf: '#5f7a68', skin: '#e2b99c', hair: '#a4552a', long: true, freckles: true, hat: 'cap', hatColour: '#4b4440' }),
  jem: kid({ tall: 70, shoulders: 11, coat: '#4a5d6b', scarf: '#a8553a', skin: '#7b5038', hair: '#1c1718', hat: 'bigcap', hatColour: '#6b5a44' }),
  sprat: kid({ tall: 58, shoulders: 9, waist: 8.6, head: 9.4, coat: '#6b6048', legs: '#4a4038', skin: '#d6a786', hair: '#c09a58', hat: 'none' }),
  loveday: { tall: 98, shoulders: 11.5, waist: 10.5, head: 9.8, skirt: true, hem: 0.03, coat: '#7a5f86', legs: '#25232a', skin: '#e6c0a6', hair: '#b9b3aa', hat: 'bonnet', holds: 'lead' },
  inkpen: { tall: 100, shoulders: 13, waist: 14, head: 10, coat: '#5f5846', hem: 0.6, legs: '#3b3633', apron: '#a49a84', skin: '#dba98a', hair: '#8b857c', beard: 'whiskers', hat: 'cap', hatColour: '#4b4440', holds: 'papers', glasses: true },
  buttons: { tall: 96, shoulders: 11, waist: 9.6, head: 9.8, skirt: true, hem: 0.05, coat: '#4c6a6b', legs: '#25232a', apron: '#d8d0bd', skin: '#8a5c42', hair: '#1f1a1b', long: false, hat: 'mob', holds: 'parcel' },
  brisket: { tall: 95, shoulders: 15, waist: 16.5, head: 10.4, skirt: true, hem: 0.06, coat: '#6f5a48', legs: '#2c2527', apron: '#cfc8b8', skin: '#dea189', hair: '#6b3f22', hat: 'mob', holds: 'beater' },
  puddleby: { tall: 106, shoulders: 16, waist: 18, head: 10.8, coat: '#4a5a4c', hem: 0.62, legs: '#b9ae96', waistcoat: '#a8803c', buttons: '#e2cf9f', skin: '#e0b096', hair: '#a9a49a', beard: 'moustache', hat: 'topper', holds: 'cane', muddy: true },
  flue: { tall: 103, shoulders: 12, waist: 10.5, head: 9.6, coat: '#2c2a2e', hem: 0.68, legs: '#242226', scarf: '#6b3a30', skin: '#8d7466', hair: '#1c1718', hat: 'topper', holds: 'brush' },
  barnacle: { tall: 102, shoulders: 16, waist: 15.5, head: 10.6, coat: '#2f4460', hem: 0.6, legs: '#4b4a50', buttons: '#cdb068', scarf: '#a03a32', skin: '#c98a6b', hair: '#d8d4ca', beard: 'beard', hat: 'cap', hatColour: '#26364c', peg: true },
  quill: { tall: 108, shoulders: 11.5, waist: 10.5, head: 10, coat: '#5b4a3a', hem: 0.5, legs: '#3b3633', waistcoat: '#7d7a5c', skin: '#e2b99c', hair: '#d2cec4', beard: 'whiskers', hat: 'none', holds: 'book', glasses: true },
  tansy: { tall: 97, shoulders: 11.5, waist: 10.2, head: 9.8, skirt: true, hem: 0.04, coat: '#5d7690', legs: '#25232a', apron: '#e2dccd', skin: '#a8714e', hair: '#2b201e', hat: 'bonnet' },
  fipps: { tall: 101, shoulders: 11, waist: 10, head: 9.6, coat: '#3a3a44', hem: 0.6, legs: '#2f2c30', waistcoat: '#6b6a5c', buttons: '#cdb068', skin: '#dcb193', hair: '#4a3224', hat: 'bowler', glasses: true },
  plume: { tall: 105, shoulders: 11.5, waist: 9.8, head: 9.8, skirt: true, hem: 0.02, coat: '#8a3f58', legs: '#25232a', skin: '#ecc9b2', hair: '#6b3f22', hat: 'plumed', hatColour: '#5b2a42' },
  posy: { tall: 92, shoulders: 11, waist: 10.4, head: 9.8, skirt: true, hem: 0.1, coat: '#6a7a4c', legs: '#2c2527', apron: '#c9b89a', skin: '#d6a786', hair: '#8c5a2b', long: true, hat: 'straw', holds: 'flowers' },
  wheeze: { tall: 97, shoulders: 14, waist: 14.5, head: 10.2, coat: '#7a5a2f', hem: 0.62, legs: '#39312d', scarf: '#4c6350', skin: '#c99a7b', hair: '#5a4a3c', beard: 'beard', hat: 'bowler' },
  pippin: { tall: 88, shoulders: 13, waist: 14.5, head: 10.2, skirt: true, hem: 0.06, coat: '#6b3f38', legs: '#2c2527', apron: '#c2b8a0', skin: '#dba98a', hair: '#c9c4ba', hat: 'mob', holds: 'apple' },
  spud: { tall: 102, shoulders: 17, waist: 17.5, head: 10.8, coat: '#55606b', hem: 0.6, legs: '#39312d', apron: '#a49a84', skin: '#7b5038', hair: '#1c1718', beard: 'beard', hat: 'cap', hatColour: '#5a5046' },
  crumb: { tall: 97, shoulders: 15.5, waist: 17, head: 10.6, skirt: true, hem: 0.05, coat: '#5a6a5a', legs: '#2c2527', apron: '#e2dccd', skin: '#e6bfa4', hair: '#a4552a', hat: 'cook' },
};

export const LOOKS = Object.keys(STYLES) as Look[];

/** The colour of someone's sleeves, for arms drawn separately. */
export const sleeveOf = (look: Look): string => STYLES[look].coat;

/** How each step of the walk swings the legs: -1 back, 1 forward. */
const SWING = [0, 0.95, 0.1, -0.95, -0.1] as const;

/** Draws one person with their feet at (52, 138). `side` faces right. */
export function drawPerson(c: Ctx, look: Look, facing: Facing, frame: number, pose: Pose = 'stand'): void {
  const s = STYLES[look];
  c.save();
  c.translate(PERSON.width / 2, PERSON.feetY);
  const climbs = pose === 'climb' || pose === 'brush';
  if (pose !== 'asleep' && !climbs) softShadow(c, 3, 0, s.waist + 14, 9, 0.6);
  const chore = pose === 'stand' ? 0 : (SWING[frame] ?? 0);
  const swing = pose === 'stand' ? (SWING[frame] ?? 0) : 0;
  if (pose === 'scrub') scrubbing(c, s, chore);
  else if (pose === 'mend') mending(c, s, chore);
  else if (climbs) climbing(c, s, chore, pose === 'brush');
  else figure(c, s, facing, swing, pose, chore);
  if (look === 'porter' && pose === 'stand') lantern(c, s, facing, swing);
  if (s.holds && pose === 'stand') holding(c, s, s.holds, facing, swing);
  if (pose === 'beat') {
    const tip: Point = [18 + chore * 9, -s.tall * 0.95 + Math.abs(chore) * 6];
    line(c, [11, -s.tall * 0.5, ...tip], '#8a6b4a', 2.6);
    wicker(c, tip[0], tip[1] - 6);
  }
  c.restore();
}

function figure(c: Ctx, s: Style, facing: Facing, swing: number, pose: Pose, chore: number): void {
  const side = facing === 'side';
  const seated = pose === 'sit' || pose === 'asleep';
  const hip = s.tall * 0.47;
  const shoulder = s.tall - s.head * 2.3;
  const bob = Math.abs(swing) * -1.2;

  if (seated) sittingLegs(c, s);
  else legs(c, s, side, swing, hip);
  if (s.muddy) for (let i = 0; i < 9; i++) oval(c, (i % 2 ? 1 : -1) * s.waist * (side ? 0.15 : 0.48) + (i % 3) * 2 - 2, 2 - i * 3, 4.6 - i * 0.3, 3, '#5a4028');

  c.save();
  c.translate(0, seated ? hip - 20 : bob);
  // The far arm goes behind the body.
  if (side) arm(c, s, 1, shoulder, -swing, 0, true);
  torso(c, s, facing, shoulder, hip, swing, seated);
  if (side) arm(c, s, 1, shoulder, swing, pose === 'wash' ? 0.9 : 0, false);
  else {
    const reach = pose === 'wash' || pose === 'beat' ? 0.75 : pose === 'sweep' ? 0.55 : pose === 'asleep' ? 0.5 : 0;
    if (pose === 'sweep') broom(c, shoulder, chore);
    arm(c, s, -1, shoulder, swing || chore * 0.6, reach, false);
    arm(c, s, 1, shoulder, -swing || chore * 0.6, reach, false);
  }
  c.translate(pose === 'asleep' ? 2 : side ? 1.5 : 0, -shoulder - s.head * 1.12 + (pose === 'asleep' ? 4 : 0));
  if (pose === 'asleep') c.rotate(0.16);
  head(c, s, facing, pose === 'asleep');
  c.restore();
}

function boot(c: Ctx, x: number, y: number, side: boolean): void {
  if (side) blob(c, [[x - 5, y - 6], [x + 1, y - 7], [x + 9, y - 2], [x + 9, y + 1], [x, y + 2], [x - 6, y + 1]], fade(c, 0, y - 7, 0, y + 2, '#3a2e29', '#171214'));
  else blob(c, [[x - 4, y - 7], [x + 4, y - 7], [x + 4.8, y - 1], [x + 3.4, y + 3.4], [x - 3.4, y + 3.4], [x - 4.8, y - 1]], fade(c, 0, y - 6, 0, y + 3, '#3f322c', '#171214'));
}

function legs(c: Ctx, s: Style, side: boolean, swing: number, hip: number): void {
  const thick = Math.max(6, s.waist * 0.74);
  if (side) {
    for (const [k, shade] of [[-1, -0.4], [1, -0.05]] as const) {
      const foot = k * swing * s.tall * 0.17;
      const lift = Math.max(0, -k * swing) * 5;
      const knee: Point = [foot * 0.45 + 3 * Math.abs(swing), -hip * 0.5 - lift * 0.4];
      const colour = tone(s.legs, shade);
      if (s.peg && k === 1) {
        line(c, [0, -hip, foot * 0.5, -hip * 0.55 - lift], colour, thick);
        line(c, [foot * 0.5, -hip * 0.5 - lift, foot, 1 - lift], '#8a6641', 4.4);
        continue;
      }
      c.beginPath();
      c.moveTo(0, -hip);
      c.quadraticCurveTo(knee[0] + 2, knee[1], foot, -5 - lift);
      c.strokeStyle = colour;
      c.lineWidth = thick;
      c.lineCap = 'round';
      c.stroke();
      boot(c, foot, -lift, true);
    }
    return;
  }
  for (const k of [-1, 1]) {
    const x = k * s.waist * 0.46;
    const lift = Math.max(0, k * swing) * 5;
    if (s.peg && k === 1) {
      line(c, [x, -hip, x, -hip * 0.55 - lift], tone(s.legs, -0.1), thick);
      line(c, [x, -hip * 0.5 - lift, x + 1, 1 - lift], fade(c, x - 3, 0, x + 3, 0, '#a07a50', '#5c4431'), 4.4);
      continue;
    }
    line(c, [x, -hip, x + k * 0.6, -6 - lift], fade(c, x - 5, 0, x + 5, 0, tone(s.legs, 0.12), tone(s.legs, -0.35)), thick);
    boot(c, x + k * 0.8, 1 - lift + Math.max(0, -k * swing) * 1.5, false);
  }
}

function sittingLegs(c: Ctx, s: Style): void {
  for (const k of [-1, 1]) {
    const x = k * s.waist * 0.55;
    line(c, [x, -20, x + k * 1.5, -5], fade(c, x - 5, 0, x + 5, 0, tone(s.legs, 0.1), tone(s.legs, -0.35)), 7.5);
    oval(c, x, -20, 6, 6.5, tone(s.legs, 0.1));
    boot(c, x + k * 2, 0, false);
  }
}

function torso(c: Ctx, s: Style, facing: Facing, shoulder: number, hip: number, swing: number, seated: boolean): void {
  const side = facing === 'side';
  const k = side ? 0.72 : 1;
  const sh = s.shoulders * k;
  const wa = s.waist * k;
  const hem = seated ? hip - 5 : hip * s.hem;
  const flare = s.skirt ? 1.5 : 1.12;
  const sway = side ? swing * -2.5 : swing * 1.2;
  const middle = hip + (shoulder - hip) * 0.35;
  const cloth = fade(c, -sh * 1.2, 0, sh * 1.25, 0, tone(s.coat, -0.05), tone(s.coat, 0.16), s.coat, tone(s.coat, -0.42));
  c.beginPath();
  c.moveTo(-sh * 0.45, -shoulder - 2);
  c.quadraticCurveTo(-sh * 1.02, -shoulder, -sh, -shoulder + 9);
  c.quadraticCurveTo(-wa * 1.02, -middle, -wa, -hip);
  c.quadraticCurveTo(-wa * (flare + 0.05), -(hip + hem) / 2, -wa * flare + sway, -hem);
  c.quadraticCurveTo(sway, -hem + (s.skirt ? 5 : 2.5), wa * flare + sway, -hem);
  c.quadraticCurveTo(wa * (flare + 0.05), -(hip + hem) / 2, wa, -hip);
  c.quadraticCurveTo(wa * 1.02, -middle, sh, -shoulder + 9);
  c.quadraticCurveTo(sh * 1.02, -shoulder, sh * 0.45, -shoulder - 2);
  c.closePath();
  c.fillStyle = cloth;
  c.fill();

  // Folds, deeper in a skirt.
  for (const f of s.skirt ? [-0.75, -0.3, 0.2, 0.65] : [-0.5, 0.55]) {
    curve(c, [wa * f * 0.8, -hip + 2], [wa * f, -(hip + hem) / 2], [wa * f * flare + sway, -hem - 1], 'rgba(8,6,12,0.22)', 2);
  }

  const front = side ? wa * 0.42 : 0;
  if (facing !== 'up') {
    if (s.waistcoat) {
      poly(c, [[front - wa * 0.42, -shoulder], [front + wa * 0.42, -shoulder], [front + wa * 0.5, -hip + 1], [front, -hip + 5], [front - wa * 0.5, -hip + 1]], fade(c, 0, -shoulder, 0, -hip, tone(s.waistcoat, 0.05), tone(s.waistcoat, -0.3)));
    }
    if (s.apron) {
      const low = seated ? hem + 1 : hem + (hip - hem) * 0.2;
      blob(c, [[front - wa * 0.55, -middle - 6], [front, -middle - 8], [front + wa * 0.55, -middle - 6], [front + wa * 0.72, -hip], [front + wa * (side ? 0.6 : 1), -low], [front, -low + 3], [front - wa * (side ? 0.7 : 1), -low], [front - wa * 0.72, -hip]],
        fade(c, -wa, 0, wa, 0, s.apron, tone(s.apron, 0.1), tone(s.apron, -0.3)));
    }
    if (s.buttons) for (let i = 0; i < 4; i++) oval(c, front, -shoulder + 9 + i * 7.5, 1.2, 1.2, s.buttons);
    else if (!s.apron) line(c, [front, -shoulder + 3, front, -hem - 2], 'rgba(8,6,12,0.35)', 1);
    // Lapels.
    if (!s.skirt) for (const d of [-1, 1]) line(c, [front + d * 5, -shoulder, front + d * 1.2, -shoulder + 10], tone(s.coat, 0.2), 2);
  } else if (s.apron) {
    line(c, [-wa * 0.95, -hip - 3, wa * 0.95, -hip - 3], tone(s.apron, -0.1), 2.6);
    for (const d of [-1, 1]) curve(c, [0, -hip - 3], [d * 8, -hip + 2], [d * 4, -hip + 12], tone(s.apron, -0.05), 2.6);
  }
  if (s.hat === 'helmet') line(c, [-wa * 0.98, -hip - 2, wa * 0.98, -hip - 2], '#0f1320', 3.6);
  // Neck, then collar or scarf.
  box(c, -3.6 + (side ? 0.8 : 0), -shoulder - 6, 7.2, 8, 2, tone(s.skin, -0.28));
  if (s.scarf) {
    blob(c, [[-8, -shoulder - 3], [0, -shoulder - 6], [8, -shoulder - 3], [8, -shoulder + 3], [0, -shoulder + 5], [-8, -shoulder + 3]], fade(c, -8, 0, 8, 0, tone(s.scarf, 0.1), tone(s.scarf, -0.35)));
    if (facing !== 'up') blob(c, [[2, -shoulder + 2], [7, -shoulder + 3], [8, -shoulder + 16], [3, -shoulder + 17]], tone(s.scarf, -0.12));
  } else if (facing !== 'up') {
    poly(c, [[-5 + front * 0.3, -shoulder - 2], [5 + front * 0.3, -shoulder - 2], [front * 0.5, -shoulder + 4]], s.skirt ? '#c9c2b2' : '#b7b0a2');
  }
  if (s.bow && facing !== 'up') {
    const x = front * 0.6;
    for (const d of [-1, 1]) poly(c, [[x, -shoulder + 1], [x + d * 6, -shoulder - 2.5], [x + d * 6, -shoulder + 4.5]], tone(s.bow, d * -0.12));
    oval(c, x, -shoulder + 1, 1.8, 2, tone(s.bow, 0.15));
  }
}

/** `reach` raises the hands towards whatever they are working at. */
function arm(c: Ctx, s: Style, k: number, shoulder: number, swing: number, reach: number, far: boolean): void {
  const side = far || k === 1;
  const x = far ? -1 : k * (s.shoulders - 1.5);
  const length = (s.tall - s.head * 2) * 0.43;
  const thick = Math.max(5, s.shoulders * 0.42);
  const isSide = far;
  const hand: Point = isSide
    ? [x + swing * 11, -shoulder + length]
    : [x + k * (2.4 - reach * 8), -shoulder + length * (1 - reach * 0.38) - swing * 3];
  const elbow: Point = [(x + hand[0]) / 2 + k * (isSide ? -3 : 3), -shoulder + 4 + length * 0.45];
  curve(c, [x, -shoulder + 5], elbow, hand, tone(s.coat, far ? -0.5 : side ? -0.24 : 0.08), thick);
  if (!far) curve(c, [x - 1, -shoulder + 6], [elbow[0] - 1, elbow[1]], [hand[0] - 1, hand[1] - 3], tone(s.coat, side ? -0.08 : 0.2), thick * 0.35);
  oval(c, hand[0], hand[1] + 1.6, 2.9, 3.4, tone(s.skin, far ? -0.35 : -0.06));
}

const POWDER = '#eeebe4';

function head(c: Ctx, s: Style, facing: Facing, asleep: boolean): void {
  const r = s.head;
  const side = facing === 'side';
  const face = rounded(c, 0, r * 1.05, s.skin);
  // His eyebrows stay his own.
  const hair = s.wig ? POWDER : s.hair;

  if (s.long) {
    // Hair down the back.
    blob(c, side ? [[-r, -r * 0.6], [-r * 0.2, -r], [r * 0.2, 0], [-r * 0.2, r * 1.5], [-r * 1.1, r * 1.4]] : [[-r * 1.08, -r * 0.5], [0, -r * 1.15], [r * 1.08, -r * 0.5], [r * 1.1, r * 1.1], [r * 0.4, r * 1.45], [-r * 0.4, r * 1.45], [-r * 1.1, r * 1.1]], tone(hair, -0.2));
    // The neck in front of it, or it looks like a beard.
    if (facing === 'down') box(c, -r * 0.5, r * 0.6, r, r * 0.95, 2, tone(s.skin, -0.28));
  }
  if (facing === 'up') {
    oval(c, 0, 0, r * 0.95, r * 1.1, s.skin);
    blob(c, [[-r, -r * 0.4], [-r * 0.6, -r * 1.2], [r * 0.6, -r * 1.2], [r, -r * 0.4], [r * 0.9, r * 0.6], [0, r * (s.long ? 1.4 : 0.95)], [-r * 0.9, r * 0.6]], fade(c, -r, -r, r, r, tone(hair, 0.18), tone(hair, -0.3)));
  } else if (side) {
    blob(c, [[-r * 0.85, -r * 0.6], [0, -r * 1.2], [r * 0.8, -r * 0.8], [r * 0.92, -r * 0.05], [r * 0.8, r * 0.75], [r * 0.3, r * 1.18], [-r * 0.45, r * 0.75], [-r * 0.9, r * 0.2]], face);
    blob(c, [[r * 0.8, -r * 0.18], [r * 1.24, r * 0.22], [r * 1.12, r * 0.42], [r * 0.75, r * 0.4]], tone(s.skin, 0.02));
    blob(c, [[-r * 1.02, -r * 0.5], [-r * 0.5, -r * 1.25], [r * 0.5, -r * 1.2], [r * 0.75, -r * 0.72], [r * 0.1, -r * 0.55], [-r * 0.12, r * 0.15], [-r * 0.5, r * 0.75], [-r * 1, r * 0.4]], fade(c, -r, -r, r, r, tone(hair, 0.15), tone(hair, -0.25)));
    oval(c, -r * 0.16, r * 0.12, r * 0.18, r * 0.26, tone(s.skin, -0.16));
    eye(c, r * 0.52, -r * 0.04, r, asleep);
    line(c, [r * 0.3, -r * 0.34, r * 0.78, -r * 0.32], tone(s.hair, -0.15), r * 0.13);
    curve(c, [r * 0.5, r * 0.62], [r * 0.7, r * 0.68], [r * 0.86, r * 0.58], 'rgba(95,38,34,0.8)', 1.1);
  } else {
    for (const k of [-1, 1]) oval(c, k * r * 0.93, r * 0.08, r * 0.17, r * 0.27, tone(s.skin, -0.18));
    blob(c, [[-r * 0.92, -r * 0.7], [0, -r * 1.2], [r * 0.92, -r * 0.7], [r * 0.92, r * 0.35], [r * 0.55, r * 1], [0, r * 1.22], [-r * 0.55, r * 1], [-r * 0.92, r * 0.35]], face);
    // Cheeks and the shadow under the nose are enough to model a face this size.
    for (const k of [-1, 1]) oval(c, k * r * 0.52, r * 0.36, r * 0.24, r * 0.17, 'rgba(180,70,55,0.22)');
    for (const k of [-1, 1]) {
      eye(c, k * r * 0.36, r * 0.02, r, asleep);
      line(c, [k * r * 0.18, -r * 0.27, k * r * 0.58, -r * 0.3], tone(s.hair, -0.15), r * 0.12);
    }
    curve(c, [0, -r * 0.05], [r * 0.13, r * 0.25], [r * 0.02, r * 0.36], 'rgba(90,40,30,0.42)', 1.2);
    oval(c, 0, r * 0.34, r * 0.16, r * 0.1, tone(s.skin, 0.12));
    curve(c, [-r * 0.24, r * 0.65], [r * 0.05, r * 0.76], [r * 0.3, r * 0.6], 'rgba(95,38,34,0.85)', 1.2);
    // A fringe, or a side parting.
    blob(c, [[-r * 0.98, -r * 0.1], [-r * 0.85, -r * 0.95], [0, -r * 1.32], [r * 0.85, -r * 0.95], [r * 0.98, -r * 0.1], [r * 0.72, -r * 0.5], [r * 0.1, -r * 0.68], [-r * 0.5, -r * 0.46]], fade(c, -r, -r, r, 0, tone(hair, 0.2), tone(hair, -0.25)));
  }
  if (s.freckles && facing !== 'up') {
    for (const [x, y] of side ? [[0.5, 0.3], [0.66, 0.36], [0.38, 0.38]] as const : [[-0.5, 0.26], [-0.36, 0.34], [0.38, 0.28], [0.54, 0.34], [-0.62, 0.36]] as const) oval(c, x * r, y * r, 0.5, 0.5, 'rgba(120,60,30,0.42)');
  }
  if (s.wig) wigCurls(c, r, facing);
  if (s.beard && facing !== 'up') beard(c, s, side);
  if (s.glasses && facing !== 'up') {
    c.strokeStyle = '#2a2424';
    c.lineWidth = 1.1;
    for (const x of side ? [0.55] : [-0.37, 0.37]) {
      c.beginPath();
      c.arc(x * r, 0, r * 0.29, 0, Math.PI * 2);
      c.fillStyle = 'rgba(215,230,240,0.35)';
      c.fill();
      c.stroke();
    }
    if (!side) line(c, [-r * 0.08, 0, r * 0.08, 0], '#2a2424', 1.1);
  }
  hat(c, s, facing);
}

/** Sausage curls in rows over each ear, a roll along the forehead, and a pigtail in a black ribbon. */
function wigCurls(c: Ctx, r: number, facing: Facing): void {
  const side = facing === 'side';
  const curl = (x: number, y: number, rx: number, ry: number): void => {
    oval(c, x * r, y * r + 0.7, rx * r, ry * r, '#948d82');
    oval(c, x * r, y * r, rx * r, ry * r, fade(c, 0, (y - ry) * r, 0, (y + ry) * r, '#fffdf8', '#c4bdb1'));
    // The end of the roll, wound up like a bun.
    c.beginPath();
    c.arc(x * r, y * r, ry * r * 0.5, 0.4, Math.PI * 1.7);
    c.strokeStyle = 'rgba(110,100,90,0.75)';
    c.lineWidth = 0.7;
    c.stroke();
  };
  if (facing !== 'down') {
    blob(c, side ? [[-r, r * 0.3], [-r * 0.7, r * 0.5], [-r * 0.9, r * 1.9], [-r * 1.4, r * 1.8]] : [[-r * 0.3, r * 0.6], [r * 0.3, r * 0.6], [r * 0.25, r * 2], [-r * 0.25, r * 2]], '#dcd7cc');
    const x = side ? -r * 0.95 : 0;
    for (const k of [-1, 1]) poly(c, [[x, r * 0.8], [x + k * r * 0.55, r * 0.5], [x + k * r * 0.55, r * 1.1]], '#22212a');
    oval(c, x, r * 0.8, r * 0.17, r * 0.17, '#3a3845');
  }
  if (side) for (const y of [-0.25, 0.17, 0.59]) curl(-0.36, y, 0.44, 0.24);
  else for (const k of [-1, 1]) for (const [x, y] of [[0.98, -0.3], [1.1, 0.13], [1.04, 0.56]] as const) curl(k * x, y, 0.36, 0.24);
  // Rolled back off the forehead.
  if (facing === 'down') for (const [x, y] of [[-0.62, -0.86], [0.62, -0.86], [0, -1.04]] as const) curl(x, y, 0.38, 0.25);
  if (side) curl(0.42, -0.94, 0.36, 0.25);
}

/** A sleeping face in a nightcap, the middle of it at the origin. For the top end of a bed. */
export function drawSleepingHead(c: Ctx, look: Look): void {
  const s = STYLES[look];
  const r = s.head;
  // Hats, wigs and spectacles come off at night.
  head(c, { ...s, hat: 'none', wig: false, glasses: false }, 'down', true);
  const [wool, stripe] = s.skirt ? ['#e2dccd', '#b98a94'] : ['#d8d0bd', '#6f86a3'];
  nightcap(c, r, wool!, stripe!);
}

function nightcap(c: Ctx, r: number, wool: string, stripe: string): void {
  blob(c, [[-r * 1.08, -r * 0.45], [-r * 0.8, -r * 1.35], [r * 0.1, -r * 1.9], [r * 1.25, -r * 1.75], [r * 1.75, -r * 0.7], [r * 1.35, -r * 0.75], [r * 1.05, -r * 0.45]], fade(c, -r, -r * 1.8, r, 0, tone(wool, 0.2), tone(wool, -0.2)));
  for (const k of [0.95, 1.28]) curve(c, [-r * 0.85, -r * k], [0, -r * (k + 0.38)], [r * 0.98, -r * k], stripe, r * 0.13);
  curve(c, [-r * 1.02, -r * 0.55], [0, -r * 0.92], [r * 1.02, -r * 0.55], '#efeae0', r * 0.34);
  oval(c, r * 1.68, -r * 0.55, r * 0.3, r * 0.3, stripe);
}

function eye(c: Ctx, x: number, y: number, r: number, asleep: boolean): void {
  if (asleep) {
    curve(c, [x - r * 0.18, y], [x, y + r * 0.14], [x + r * 0.18, y], '#3a2520', 1.1);
    return;
  }
  oval(c, x, y, r * 0.19, r * 0.14, 'rgba(238,230,215,0.92)');
  oval(c, x + r * 0.02, y, r * 0.11, r * 0.13, '#231a1a');
  curve(c, [x - r * 0.22, y - r * 0.08], [x, y - r * 0.22], [x + r * 0.22, y - r * 0.06], 'rgba(50,28,24,0.75)', 1);
}

function beard(c: Ctx, s: Style, side: boolean): void {
  const r = s.head;
  const colour = fade(c, -r, 0, r, r, tone(s.hair, 0.15), tone(s.hair, -0.2));
  if (s.beard === 'beard') {
    blob(c, side ? [[0, r * 0.3], [r * 0.8, r * 0.5], [r * 0.85, r * 0.95], [r * 0.4, r * 1.75], [-r * 0.2, r * 1.1]] : [[-r * 0.95, r * 0.1], [-r * 0.4, r * 0.55], [0, r * 0.45], [r * 0.4, r * 0.55], [r * 0.95, r * 0.1], [r * 0.7, r * 1.25], [0, r * 1.85], [-r * 0.7, r * 1.25]], colour);
    return;
  }
  if (s.beard === 'whiskers') {
    for (const k of side ? [0] : [-1, 1]) blob(c, [[k * r * 0.95 - 2, -r * 0.2], [k * r * 0.95 + 2, -r * 0.2], [k * r * 0.95 + 3, r * 0.8], [k * r * 0.7, r * 1.15], [k * r * 0.8 - 3, r * 0.7]], colour);
  }
  blob(c, side ? [[r * 0.5, r * 0.45], [r * 1.05, r * 0.5], [r * 1, r * 0.72], [r * 0.35, r * 0.8]] : [[0, r * 0.45], [r * 0.6, r * 0.62], [r * 0.72, r * 0.84], [0, r * 0.68], [-r * 0.72, r * 0.84], [-r * 0.6, r * 0.62]], colour);
}

function hat(c: Ctx, s: Style, facing: Facing): void {
  const r = s.head;
  const side = facing === 'side';
  const front = side ? r * 0.7 : 0;
  switch (s.hat) {
    case 'cap':
    case 'bigcap': {
      const k = s.hat === 'bigcap' ? 1.28 : 1.12;
      const colour = s.hatColour!;
      blob(c, [[-r * k, -r * 0.72], [-r * k * 0.8, -r * 1.42], [0, -r * 1.68], [r * k * 0.85, -r * 1.42], [r * k, -r * 0.75], [r * 0.4, -r * 0.55], [-r * 0.5, -r * 0.55]], fade(c, -r, -r * 1.6, r, -r * 0.5, tone(colour, 0.2), tone(colour, -0.35)));
      if (facing !== 'up') blob(c, side ? [[r * 0.2, -r * 0.85], [r * 1.1, -r * 0.82], [r * 1.65, -r * 0.5], [r * 0.9, -r * 0.52], [r * 0.2, -r * 0.58]] : [[-r * 0.85, -r * 0.76], [0, -r * 0.92], [r * 0.85, -r * 0.76], [r * 0.6, -r * 0.44], [0, -r * 0.36], [-r * 0.6, -r * 0.44]], tone(colour, -0.4));
      oval(c, 0, -r * 1.56, 1.8, 1.1, tone(colour, -0.2));
      break;
    }
    case 'bonnet':
    case 'mob': {
      const linen = '#d5cfc0';
      const puff: Point[] = facing === 'up'
        ? [[-r * 1.1, -r * 0.4], [-r * 0.8, -r * 1.4], [0, -r * 1.65], [r * 0.8, -r * 1.4], [r * 1.1, -r * 0.4], [r * 0.7, r * 0.4], [0, r * 0.55], [-r * 0.7, r * 0.4]]
        : side ? [[-r * 1.2, -r * 0.2], [-r * 1.05, -r * 1.2], [-r * 0.1, -r * 1.6], [r * 0.6, -r * 1.2], [r * 0.45, -r * 0.65], [-r * 0.3, -r * 0.4], [-r * 0.6, r * 0.35]]
          : [[-r * 1.12, -r * 0.35], [-r * 0.9, -r * 1.3], [0, -r * 1.65], [r * 0.9, -r * 1.3], [r * 1.12, -r * 0.35], [r * 0.7, -r * 0.6], [0, -r * 0.78], [-r * 0.7, -r * 0.6]];
      blob(c, puff, fade(c, -r, -r, r, 0, tone(linen, 0.12), tone(linen, -0.28)));
      if (facing !== 'up' && s.hat === 'bonnet') for (const k of side ? [-0.2] : [-0.95, 0.95]) line(c, [k * r, -r * 0.2, k * r * 0.6, r * 1.15], tone(linen, -0.12), 1.8);
      break;
    }
    case 'cook':
      box(c, -r * 0.95, -r * 1.35, r * 1.9, r * 0.75, 2, fade(c, -r, 0, r, 0, '#d8d2c4', '#a39d90'));
      blob(c, [[-r * 1.05, -r * 1.3], [-r * 1.45, -r * 1.9], [-r * 0.7, -r * 2.5], [r * 0.2, -r * 2.55], [r * 1.2, -r * 2.2], [r * 1.35, -r * 1.65], [r * 0.95, -r * 1.25]], fade(c, -r, -r * 2, r * 1.2, -r, '#e2dccd', '#cbc4b4', '#918b7e'));
      for (const x of [-0.5, 0.1, 0.6]) curve(c, [x * r, -r * 1.35], [x * r * 1.2, -r * 1.8], [x * r * 1.1, -r * 2.2], 'rgba(60,54,54,0.25)', 1.4);
      break;
    case 'topper':
      oval(c, side ? r * 0.1 : 0, -r * 0.82, r * 1.5, r * 0.34, '#17141a');
      c.beginPath();
      c.moveTo(-r * 0.92, -r * 0.88);
      c.quadraticCurveTo(-r * 0.82, -r * 1.7, -r, -r * 2.5);
      c.ellipse(0, -r * 2.5, r, r * 0.22, 0, Math.PI, 0);
      c.quadraticCurveTo(r * 0.82, -r * 1.7, r * 0.92, -r * 0.88);
      c.closePath();
      c.fillStyle = fade(c, -r, 0, r, 0, '#2a262e', '#4b4651', '#242028', '#121014');
      c.fill();
      c.fillStyle = '#4d2a2a';
      c.fillRect(-r * 0.9, -r * 1.2, r * 1.8, r * 0.3);
      break;
    case 'bowler':
      c.beginPath();
      c.ellipse(0, -r * 0.78, r * 0.98, r * 1.05, 0, Math.PI, 0);
      c.closePath();
      c.fillStyle = fade(c, -r, 0, r, 0, '#2b2522', '#544a44', '#241f1d', '#141110');
      c.fill();
      oval(c, side ? r * 0.08 : 0, -r * 0.76, r * 1.42, r * 0.28, '#1d1917');
      line(c, [-r * 0.94, -r * 0.94, r * 0.94, -r * 0.94], '#6d3b36', 2.4);
      break;
    case 'helmet':
      c.beginPath();
      c.moveTo(-r * 1.08, -r * 0.62);
      c.bezierCurveTo(-r * 1.1, -r * 2, -r * 0.5, -r * 2.4, 0, -r * 2.45);
      c.bezierCurveTo(r * 0.5, -r * 2.4, r * 1.1, -r * 2, r * 1.08, -r * 0.62);
      c.closePath();
      c.fillStyle = fade(c, -r, 0, r, 0, '#1d2740', '#35435f', '#1b2438', '#0e1322');
      c.fill();
      blob(c, [[-r * 1.2, -r * 0.7], [0, -r * 0.88], [r * 1.2 + front * 0.5, -r * 0.7], [r * 1.05 + front * 0.6, -r * 0.42], [0, -r * 0.42], [-r * 1.05, -r * 0.48]], '#0e1322');
      oval(c, 0, -r * 2.46, 1.8, 2, '#b9c0cc');
      if (facing !== 'up') oval(c, front, -r * 1.38, r * 0.3, r * 0.38, '#b9c0cc');
      if (facing !== 'up') oval(c, front, -r * 1.38, r * 0.17, r * 0.22, '#5f6a7d');
      break;
    case 'plumed':
    case 'straw': {
      const colour = s.hatColour ?? '#c9a45c';
      oval(c, side ? r * 0.12 : 0, -r * 0.72, r * 1.65, r * 0.42, tone(colour, -0.25));
      blob(c, [[-r * 0.95, -r * 0.75], [-r * 0.85, -r * 1.5], [0, -r * 1.7], [r * 0.85, -r * 1.5], [r * 0.95, -r * 0.75], [0, -r * 0.62]], fade(c, -r, 0, r, 0, tone(colour, 0.2), tone(colour, -0.3)));
      line(c, [-r * 0.88, -r * 0.92, r * 0.88, -r * 0.92], s.hat === 'straw' ? '#8a4038' : '#d8bd74', 2.6);
      if (s.hat === 'plumed') {
        for (let i = 0; i < 7; i++) curve(c, [r * 0.5, -r * 1.1], [r * (0.9 + i * 0.06), -r * (2.5 - i * 0.12)], [r * (-0.4 + i * 0.32), -r * (2.55 - i * 0.16)], i % 2 ? '#e8dfe2' : '#c9b8c2', 2.4);
      }
      break;
    }
    case 'nightcap':
      nightcap(c, r, '#d8d0bd', '#6f86a3');
      break;
    case 'none':
      break;
  }
}

/** The wicker end of a carpet beater. */
function wicker(c: Ctx, x: number, y: number): void {
  c.strokeStyle = '#b08d5c';
  c.lineWidth = 2;
  for (const [dx, dy, rx, ry] of [[-3.5, 0, 4, 6], [3.5, 0, 4, 6], [0, -5, 4.5, 5]] as const) {
    c.beginPath();
    c.ellipse(x + dx, y + dy, rx, ry, 0, 0, Math.PI * 2);
    c.stroke();
  }
}

function holding(c: Ctx, s: Style, what: Holding, facing: Facing, swing: number): void {
  // Big things are carried in front, so from behind there is nothing to see.
  const side = facing === 'side';
  if (facing === 'up' && !['brush', 'beater', 'cane', 'lead'].includes(what)) return;
  const x = side ? swing * 6 + 7 : (facing === 'up' ? -1 : 1) * (s.shoulders + 2);
  const y = -s.tall * 0.4;
  const front = side ? 9 : 0;
  switch (what) {
    case 'lead':
      curve(c, [x, y], [x + 10, y + 14], [x + 9, -9], '#8a3a30', 2);
      c.beginPath();
      c.ellipse(x + 9, -5, 5.5, 3.4, 0.3, 0, Math.PI * 2);
      c.strokeStyle = '#8a3a30';
      c.lineWidth = 2.2;
      c.stroke();
      oval(c, x + 12, -3, 1.6, 1.6, '#e2cf9f');
      break;
    case 'papers':
      for (let i = 0; i < 4; i++) box(c, front - 13 + i * 0.6, y - 9 - i * 2.4, 25, 13, 1, i % 2 ? '#cfc9b8' : '#e4dfd0');
      for (let i = 0; i < 3; i++) line(c, [front - 8, y - 12 + i * 3.4, front + 7, y - 12 + i * 3.4], 'rgba(50,46,46,0.65)', 1);
      break;
    case 'parcel':
      box(c, front - 11, y - 11, 22, 16, 1.5, fade(c, front - 11, 0, front + 11, 0, '#b58d5a', '#83603a'));
      line(c, [front, y - 11, front, y + 5], '#e4dfd0', 1.4);
      line(c, [front - 11, y - 3, front + 11, y - 3], '#e4dfd0', 1.4);
      break;
    case 'beater':
      line(c, [x, y + 2, x + 4, y - 26], '#8a6b4a', 2.6);
      wicker(c, x + 5, y - 32);
      break;
    case 'brush':
      line(c, [x + 1, 0, x + 1, -s.tall * 1.05], '#6f5038', 2.8);
      for (let i = 0; i < 18; i++) line(c, [x + 1, -s.tall * 1.05, x + 1 + Math.cos(i * 0.35) * 13, -s.tall * 1.05 + Math.sin(i * 0.35) * 11], '#1a181b', 1.6);
      break;
    case 'book':
      poly(c, [[front - 11, y - 9], [front, y - 6], [front + 11, y - 9], [front + 11, y + 4], [front, y + 7], [front - 11, y + 4]], '#6b2f2a');
      poly(c, [[front - 9, y - 10], [front, y - 7], [front + 9, y - 10], [front + 9, y + 2], [front, y + 5], [front - 9, y + 2]], '#e4dfd0');
      line(c, [front, y - 7, front, y + 5], 'rgba(60,40,40,0.5)', 1);
      break;
    case 'flowers':
      blob(c, [[front - 14, y - 2], [front, y - 5], [front + 14, y - 2], [front + 10, y + 9], [front - 10, y + 9]], '#8a6a42');
      for (let i = 0; i < 9; i++) oval(c, front - 11 + i * 2.8, y - 5 - (i % 3) * 3, 3, 2.8, ['#d8c14c', '#c9543f', '#e8e2d4', '#8a5a9c'][i % 4]!);
      break;
    case 'cane':
      line(c, [x + 1, y, x + 3, 1], '#3a2a20', 2.6);
      oval(c, x + 1, y - 1, 2.6, 2.6, '#d8bd74');
      break;
    case 'apple':
      oval(c, x, y, 4.6, 4.4, '#b5382f');
      break;
  }
}

/** Biscuit: small, brown and pleased with himself. Fits the same frame as a person. */
export function drawDog(c: Ctx, facing: Facing, frame: number): void {
  const swing = SWING[frame] ?? 0;
  const fur = '#a06a3c';
  const dark = tone(fur, -0.35);
  c.save();
  c.translate(PERSON.width / 2, PERSON.feetY);
  softShadow(c, 0, 0, 24, 8, 0.5);
  if (facing === 'side') {
    for (const [x, k] of [[-11, -1], [9, 1]] as const) line(c, [x, -12, x + swing * 5 * k, -1], dark, 5);
    curve(c, [-15, -20], [-24, -26], [-21 + swing * 3, -34], fur, 5);
    blob(c, [[-17, -12], [-16, -24], [0, -26], [13, -26], [15, -14], [8, -9], [-10, -9]], fade(c, 0, -26, 0, -8, tone(fur, 0.18), tone(fur, -0.25)));
    for (const [x, k] of [[-13, 1], [7, -1]] as const) line(c, [x, -12, x + swing * 5 * k, -1], fur, 5.5);
    oval(c, 17, -30, 8.5, 8, fur);
    oval(c, 25, -27, 5.5, 4, tone(fur, 0.25));
    oval(c, 29.5, -28.5, 2, 1.8, '#1c1416');
    oval(c, 19, -32, 1.5, 1.8, '#1c1416');
    blob(c, [[11, -36], [15, -36], [15, -24], [10, -22], [8, -28]], dark);
    line(c, [10, -23, 18, -21], '#8a3a30', 3);
  } else {
    const back = facing === 'up';
    for (const x of [-6, 6]) line(c, [x, -12, x, -1 - Math.max(0, swing * x) * 0.6], dark, 5.5);
    blob(c, [[-11, -8], [-11, -22], [0, -28], [11, -22], [11, -8], [0, -5]], rounded(c, 0, 12, fur));
    if (back) curve(c, [0, -18], [swing * 8, -30], [swing * 10 + 3, -38], tone(fur, 0.1), 5);
    line(c, [-7, -24, 7, -24], '#8a3a30', 3);
    oval(c, 0, -32, 10, 9, fur);
    for (const k of [-1, 1]) blob(c, [[k * 7, -40], [k * 11, -38], [k * 13, -27], [k * 9, -25], [k * 7, -33]], dark);
    if (!back) {
      oval(c, 0, -28, 5.5, 4.5, tone(fur, 0.28));
      oval(c, 0, -30, 2.2, 1.7, '#1c1416');
      for (const x of [-4.2, 4.2]) oval(c, x, -34, 1.5, 1.8, '#1c1416');
      oval(c, 1, -24.5, 1.8, 2.4, '#c9606a');
    }
  }
  c.restore();
}

function lantern(c: Ctx, s: Style, facing: Facing, swing: number): void {
  const x = facing === 'side' ? swing * -9 + 5 : (facing === 'up' ? -1 : 1) * (s.shoulders + 5);
  const y = -s.tall * 0.42;
  curve(c, [x - 4, y + 5], [x, y - 5], [x + 4, y + 5], '#2a282d', 1.4);
  box(c, x - 5, y + 5, 10, 14, 1.5, '#2a282d');
  box(c, x - 3.4, y + 7, 6.8, 9.6, 1, fade(c, 0, y + 7, 0, y + 17, '#fff0b8', '#f0a63c'));
}

function broom(c: Ctx, shoulder: number, chore: number): void {
  const x = chore * 9;
  line(c, [-3, -shoulder + 2, 9 + x, -7], '#7b5d42', 2.8);
  poly(c, [[5 + x, -11], [13 + x, -11], [18 + x * 1.2, 4], [2 + x * 1.2, 4]], fade(c, 0, -11, 0, 4, '#8a7340', '#5a4826'));
}

/** On hands and knees with a brush, facing right. */
function scrubbing(c: Ctx, s: Style, chore: number): void {
  const reach = 20 + chore * 7;
  oval(c, 15, 3, 25, 7, 'rgba(150,170,185,0.25)');
  boot(c, -23, 0, true);
  line(c, [-19, -3, -4, -4], s.legs, 8);
  line(c, [8, -24, reach - 2, -4], tone(s.coat, -0.35), 5.5);
  blob(c, [[-20, -4], [-23, -18], [-12, -30], [4, -34], [13, -27], [9, -15], [2, -7], [0, 0], [-14, 1]], fade(c, 0, -34, 0, 0, tone(s.coat, 0.14), s.coat, tone(s.coat, -0.4)));
  if (s.apron) curve(c, [-13, -29], [-9, -17], [-12, -3], tone(s.apron, -0.1), 3);
  line(c, [10, -25, reach, -5], tone(s.coat, 0.04), 5.5);
  oval(c, reach + 1, -3, 3.4, 3, s.skin);
  box(c, reach - 5, -1, 13, 5, 1.5, '#7b5d42');
  c.save();
  c.translate(15, -36);
  c.rotate(0.35);
  head(c, s, 'side', false);
  c.restore();
}

/** Wedged in a chimney, seen from behind, with a sweep's brush in one hand when there is soot to shift. */
function climbing(c: Ctx, s: Style, chore: number, brush: boolean): void {
  const shoulder = s.tall - s.head * 2.3;
  const hip = s.tall * 0.47;
  const step = brush ? 0 : chore;
  for (const k of [-1, 1]) {
    const lift = Math.max(0, k * step) * 9;
    line(c, [k * 4, -hip, k * 17, -hip * 0.72 - lift, k * 12, -7 - lift], tone(s.legs, k > 0 ? -0.25 : 0.05), 8);
    boot(c, k * 13, -2 - lift, false);
  }
  for (const k of [-1, 1]) {
    const lift = Math.max(0, -k * step) * 9;
    const hand: Point = brush && k > 0 ? [13 + chore * 5, -shoulder - 17] : [k * 12, -shoulder - 21 - lift];
    curve(c, [k * (s.shoulders - 2), -shoulder + 6], [k * 19, -shoulder - 2], hand, tone(s.coat, k > 0 ? -0.2 : 0.06), 5.5);
    oval(c, hand[0], hand[1] - 1.5, 3, 3.4, tone(s.skin, -0.06));
    if (!brush || k < 0) continue;
    const tip: Point = [hand[0] + chore * 9, hand[1] - 13];
    line(c, [hand[0], hand[1] + 6, ...tip], '#8a6b4a', 2.6);
    for (let i = 0; i < 16; i++) line(c, [...tip, tip[0] + Math.cos(i * 0.4) * 9, tip[1] + Math.sin(i * 0.4) * 8], i % 2 ? '#2a2428' : '#4d4448', 1.6);
  }
  torso(c, s, 'up', shoulder, hip, step * 0.6, false);
  c.save();
  c.translate(0, -shoulder - s.head * 1.12);
  head(c, s, 'up', false);
  c.restore();
  // Pulled up round the neck against the soot.
  if (s.scarf) blob(c, [[-9, -shoulder - 7], [0, -shoulder - 9], [9, -shoulder - 7], [9, -shoulder + 3], [0, -shoulder + 5], [-9, -shoulder + 3]], fade(c, -9, 0, 9, 0, tone(s.scarf, 0.1), tone(s.scarf, -0.35)));
}

/** Crouched on one knee, reaching into the works, facing right. */
function mending(c: Ctx, s: Style, chore: number): void {
  // The far leg kneels and the near one is bent, foot flat.
  line(c, [-3, -17, 3, -4, -13, -2], tone(s.legs, -0.35), 8);
  boot(c, -16, 0, true);
  line(c, [-3, -17, 11, -19, 10, -5], s.legs, 8.5);
  boot(c, 10, 0, true);
  const hand: Point = [25 + chore * 2.5, -31 - chore * 5];
  line(c, [5, -39, 15, -31, hand[0] - 3, hand[1] + 6], tone(s.coat, -0.4), 5.5);
  blob(c, [[-11, -13], [-13, -28], [-6, -43], [5, -46], [12, -39], [11, -25], [6, -12], [-3, -10]],
    fade(c, -13, 0, 13, 0, s.coat, tone(s.coat, 0.15), tone(s.coat, -0.35)));
  if (s.scarf) blob(c, [[-4, -45], [4, -49], [12, -44], [10, -39], [2, -38], [-4, -40]], s.scarf);
  line(c, [3, -39, 12, -29, ...hand], tone(s.coat, 0.05), 5.5);
  oval(c, hand[0] + 1, hand[1], 3, 3, s.skin);
  // A small spanner, borrowed without asking.
  line(c, [hand[0] + 2, hand[1], hand[0] + 9, hand[1] - 5], '#9a9ba1', 2.4);
  c.save();
  c.translate(6, -57);
  c.rotate(0.12);
  head(c, s, 'side', false);
  c.restore();
}

/** A framed portrait, head and shoulders, for the moment of doom. */
export function drawBust(c: Ctx, look: Look, w: number, h: number): void {
  const s = STYLES[look];
  box(c, 0, 0, w, h, 4, fade(c, 0, 0, w, h, '#8a6a3c', '#5c4424', '#9c7a46'));
  box(c, 7, 7, w - 14, h - 14, 2, '#241a15');
  c.save();
  c.beginPath();
  c.rect(10, 10, w - 20, h - 20);
  c.clip();
  const g = c.createRadialGradient(w / 2, h * 0.42, 8, w / 2, h * 0.42, h * 0.75);
  g.addColorStop(0, '#8b7a58');
  g.addColorStop(1, '#2c231d');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Tall hats need more headroom.
  const zoom = 3.3;
  const crown = s.tall + s.head * (s.hat === 'topper' || s.hat === 'cook' || s.hat === 'helmet' ? 1.25 : 0.5);
  c.scale(zoom, zoom);
  c.translate(w / 2 / zoom - PERSON.width / 2, 17 / zoom - PERSON.feetY + crown);
  drawPerson(c, look, 'down', 0);
  c.restore();
}
