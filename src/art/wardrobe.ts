import type { Garment, Rack } from '../sim/wardrobe.ts';
import { PERSON } from './people.ts';
import { type Ctx, type Point, blob, box, chance, curve, fade, grain, line, oval, poly, softShadow, tone } from './shapes.ts';

/** The part of a person each rack's things cover, measured from between their feet. */
export const COVERS: Readonly<Record<Rack, { x: number; y: number; w: number; h: number }>> = {
  hat: { x: -23, y: -136, w: 46, h: 42 },
  coat: { x: -25, y: -92, w: 50, h: 82 },
  boots: { x: -19, y: -26, w: 38, h: 33 },
};

const TINT: Readonly<Record<string, string>> = {
  topper: '#2c2832', gloom: '#26252b', bells: '#d8b95c', winter: '#4a3a30', rain: '#7d6a4a', straw: '#d8b95c',
  linen: '#d9ccab', tails: '#2a2a32', summer: '#b08a5a', squeak: '#a06a3c', dance: '#1f1c22',
};
/** Where a colour differs from the rest of its set. */
const OWN: Readonly<Record<string, string>> = { 'coat-winter': '#39414f', 'boots-winter': '#1f1c22', 'boots-rain': '#6a4428', 'coat-bells': '#c9ad74' };
const kindOf = (g: Garment): string => g.id.split('-')[1]!;

/** Paints a garment as it is worn, with the origin between the wearer's feet. */
export function paintGarment(c: Ctx, rack: Rack, g: Garment): void {
  const kind = kindOf(g);
  const colour = OWN[g.id] ?? TINT[kind]!;
  if (rack === 'hat') hat(c, kind, colour);
  else if (rack === 'coat') coat(c, kind, colour);
  else for (const k of [-1, 1]) boot(c, k, kind, colour);
}

const bell = (c: Ctx, x: number, y: number, r = 2.2): void => {
  oval(c, x, y, r, r, fade(c, x - r, y - r, x + r, y + r, '#fff0b0', '#b58a2c'));
  line(c, [x - r * 0.5, y + r * 0.4, x + r * 0.5, y + r * 0.4], '#5c4419', 0.6);
};

/** A gentleman's collar and necktie, in the opening of a coat. */
function necktie(c: Ctx, low: number, colour: string): void {
  poly(c, [[-4.5, -87], [4.5, -87], [0, low]], '#f2eee4');
  poly(c, [[-1.8, -82], [1.8, -82], [1.4, low - 6], [0, low], [-1.4, low - 6]], colour);
  box(c, -2.2, -84.5, 4.4, 3.6, 1, tone(colour, 0.16));
  for (const k of [-1, 1]) poly(c, [[k * 0.8, -84], [k * 4.6, -88], [k * 4.4, -82]], '#fbf8f0');
}

function hat(c: Ctx, kind: string, colour: string): void {
  const shine = fade(c, -11, 0, 12, 0, tone(colour, 0.08), tone(colour, 0.25), tone(colour, -0.35));
  const brim = (y: number, rx: number, ry: number): void => oval(c, 0, y, rx, ry, tone(colour, -0.25));
  switch (kind) {
    case 'topper':
      brim(-104, 15.5, 3.4);
      poly(c, [[-9.6, -104], [-10.6, -128], [10.6, -128], [9.6, -104]], shine);
      oval(c, 0, -128, 10.6, 2.4, tone(colour, 0.12));
      line(c, [-9.6, -107, 9.6, -107], '#15131a', 3);
      line(c, [-6, -111, -6.6, -125], 'rgba(255,255,255,0.4)', 1.4);
      break;
    case 'winter':
      // Beaver: a top hat with a nap to it, lower and stouter than the silk one.
      brim(-104, 17, 4);
      poly(c, [[-10.6, -104], [-11.6, -123], [11.6, -123], [10.6, -104]], shine);
      oval(c, 0, -123, 11.6, 2.6, tone(colour, 0.14));
      for (let i = 0; i < 90; i++) {
        const [x, y] = [(chance(i) - 0.5) * 20, -109 - chance(i, 1) * 12];
        line(c, [x, y, x + 0.6, y + 2], i % 2 ? 'rgba(235,215,185,0.24)' : 'rgba(0,0,0,0.24)', 0.7);
      }
      line(c, [-10.6, -107, 10.6, -107], '#1c1613', 3.4);
      break;
    case 'gloom':
      // A sou'wester, longer at the back.
      blob(c, [[-19, -98], [-12, -107], [0, -109], [12, -107], [19, -98], [8, -102], [-8, -102]], tone(colour, -0.2));
      blob(c, [[-10.5, -105], [-9.5, -117], [0, -122], [9.5, -117], [10.5, -105], [0, -103]], shine);
      for (const x of [-5, 5]) line(c, [x, -105, x * 0.5, -119], 'rgba(0,0,0,0.25)', 0.9);
      break;
    case 'rain':
      // A deerstalker: tweed, with the ear flaps tied up on top.
      blob(c, [[-11.5, -103], [-11, -114], [0, -121], [11, -114], [11.5, -103], [0, -105]], shine);
      for (const x of [-7, -2.4, 2.4, 7]) line(c, [x, -106, x * 0.75, -116.5], 'rgba(50,32,16,0.4)', 0.8);
      for (const y of [-108, -112]) line(c, [-10, y, 10, y], 'rgba(235,215,170,0.3)', 0.8);
      for (const k of [-1, 1]) blob(c, [[k * 11.6, -105], [k * 12, -113], [k * 6, -119], [k * 1, -121], [k * 5, -114]], tone(colour, k > 0 ? -0.28 : -0.1));
      oval(c, 0, -121, 2, 1.4, tone(colour, -0.45));
      blob(c, [[-12, -105], [0, -108], [12, -105], [8, -100.5], [0, -99.5], [-8, -100.5]], tone(colour, -0.22));
      break;
    default:
      // A boater: flat on top, with a stiff brim.
      brim(-103.5, 18, 4);
      poly(c, [[-9.8, -104], [-9.8, -114], [9.8, -114], [9.8, -104]], shine);
      oval(c, 0, -114, 9.8, 2.2, tone(colour, 0.22));
      for (let i = 0; i < 4; i++) line(c, [-9.4, -106 - i * 2, 9.4, -106 - i * 2], 'rgba(120,85,30,0.28)', 0.6);
      line(c, [-9.8, -106.5, 9.8, -106.5], kind === 'bells' ? '#8e2f3a' : '#2f3f55', 3.6);
      if (kind === 'bells') for (const x of [-15, -8, 0, 8, 15]) bell(c, x, -100 + Math.abs(x) * -0.12, 2.3);
  }
}

function coat(c: Ctx, kind: string, colour: string): void {
  const hem = { tails: -46, linen: -42, bells: -42, winter: -24, rain: -24, gloom: -12 }[kind] ?? -30;
  const wide = kind === 'gloom' ? 19 : kind === 'rain' ? 16 : 13;
  const cloth = fade(c, -16, 0, 17, 0, tone(colour, 0.05), tone(colour, 0.2), colour, tone(colour, -0.32));
  const sleeve = (k: number): void => curve(c, [k * 12, -80], [k * 18, -64], [k * 15.5, -50], tone(colour, k > 0 ? -0.24 : 0.04), 6.4);
  if (kind === 'tails') for (const k of [-1, 1]) blob(c, [[k * 2, -50], [k * 12, -52], [k * 13, -22], [k * 7, -15], [k * 4, -26]], tone(colour, -0.2));
  if (kind !== 'gloom') for (const k of [-1, 1]) sleeve(k);
  blob(c, [[-6, -88], [-14, -84], [-12.5, -62], [-wide, hem], [0, hem + 2], [wide, hem], [12.5, -62], [14, -84], [6, -88]], cloth);
  const lapels = (low: number, shade: string, out = 9): void => {
    for (const k of [-1, 1]) poly(c, [[k * 4.2, -88], [k * out, -80], [k * (out - 1.4), -76], [0, low]], shade);
  };
  switch (kind) {
    case 'tails':
      necktie(c, -58, '#f2eee4');
      // The waistcoat shows beneath, and the tie is white, as for the evening.
      poly(c, [[-4, -68], [0, -60], [4, -68], [5.4, -47], [0, -43], [-5.4, -47]], '#e9e3d2');
      for (const y of [-57, -52]) oval(c, 0, y, 0.9, 0.9, '#8a7a5a');
      for (const k of [-1, 1]) poly(c, [[k * 4.2, -88], [k * 9, -79], [k * 7, -75], [k * 5.4, -52], [k * 2.6, -64]], tone(colour, 0.14));
      box(c, -2.6, -84.6, 5.2, 2.6, 1, '#cfc8b6');
      break;
    case 'winter':
      necktie(c, -66, '#6e2430');
      lapels(-63, '#17181f', 10.5);
      line(c, [0, -63, 0, hem], 'rgba(0,0,0,0.4)', 1);
      for (const y of [-60, -51, -42]) for (const x of [-4.6, 4.6]) oval(c, x, y, 1.3, 1.3, '#15151b');
      for (const k of [-1, 1]) {
        box(c, k * 8 - 3.2, -45, 6.4, 2.4, 0.6, tone(colour, -0.3));
        line(c, [k * 15.5 - 3, -52, k * 15.5 + 3, -52], '#17181f', 3);
      }
      break;
    case 'gloom':
      line(c, [0, -84, 0, hem], 'rgba(150,150,170,0.28)', 1);
      for (const x of [-10, 9]) curve(c, [x * 0.7, -78], [x, -50], [x * 1.4, hem - 2], 'rgba(150,150,170,0.2)', 1.4);
      oval(c, 0, -84, 2.2, 1.8, '#77757c');
      break;
    case 'rain':
      line(c, [0, -62, 0, hem], 'rgba(40,28,10,0.5)', 1);
      for (const y of [-52, -42, -32]) oval(c, 2.4, y, 1.2, 1.2, '#3a2c1a');
      // The short cape over the shoulders, and a turned-down collar.
      blob(c, [[-6, -88], [-14.5, -84], [-20, -62], [-10, -58], [0, -57], [10, -58], [20, -62], [14.5, -84], [6, -88]], fade(c, -20, 0, 20, 0, tone(colour, 0.08), tone(colour, 0.24), tone(colour, -0.3)));
      curve(c, [-19, -62], [0, -53], [19, -62], 'rgba(40,28,10,0.35)', 1);
      line(c, [0, -84, 0, -58], 'rgba(40,28,10,0.5)', 1);
      for (const k of [-1, 1]) poly(c, [[0, -84], [k * 5, -89], [k * 9, -82], [k * 4, -78]], tone(colour, -0.28));
      break;
    default:
      necktie(c, -68, kind === 'linen' ? '#2f3f55' : '#8e2f3a');
      if (kind === 'bells') for (const x of [-9.5, -5, 5, 9.5]) line(c, [x, -70, x, hem + 1], 'rgba(142,47,58,0.45)', 1.2);
      lapels(-66, tone(colour, -0.14));
      line(c, [0, -66, 0, hem], 'rgba(90,75,50,0.45)', 1);
      if (kind === 'linen') for (const y of [-62, -55, -48]) oval(c, 1.8, y, 1, 1, '#8a7a5a');
      else {
        for (const y of [-64, -56, -48]) for (const x of [-6, 6]) bell(c, x, y, 2.4);
        for (const k of [-1, 1]) bell(c, k * 15.5, -53, 2);
      }
  }
}

function boot(c: Ctx, k: number, kind: string, colour: string): void {
  const x = k * 6.4;
  const tall = { gloom: 20, rain: 13, winter: 12, dance: 3, summer: 4, squeak: 4 }[kind] ?? 8;
  const toe: Point[] = [[x - 5, -tall], [x + 5, -tall], [x + 5.4, -2], [x + 4.6, 4], [x - 4.6, 4], [x - 5.4, -2]];
  blob(c, toe, fade(c, x - 5, 0, x + 6, 0, tone(colour, 0.22), colour, tone(colour, -0.35)));
  if (tall > 10) oval(c, x + k * 0.8, 0.6, 6.4, 4.2, fade(c, x - 6, -4, x + 6, 4, tone(colour, 0.28), tone(colour, -0.35)));
  line(c, [x - 4.6, 3.6, x + 4.6, 3.6], tone(colour, -0.5), 1.8);
  const laces = (ys: readonly number[], shade: string): void => ys.forEach((y) => line(c, [x - 2, y, x + 2, y], shade, 0.8));
  switch (kind) {
    case 'winter':
      // Grey wool spats, buttoned up the outside, over the polish.
      poly(c, [[x - 5, -tall], [x + 5, -tall], [x + 5.8, -2.6], [x, 0.4], [x - 5.8, -2.6]], fade(c, x - 5, 0, x + 6, 0, '#c9c4b8', '#aaa599', '#77736a'));
      for (const y of [-9.4, -6.6, -3.8]) oval(c, x + k * 3.2, y, 0.8, 0.8, '#35323a');
      curve(c, [x - 3.4, 1], [x - 2, 2.4], [x + 0.6, 2.4], 'rgba(255,255,255,0.55)', 1.1);
      return;
    case 'rain':
      laces([-10, -7.4, -4.8], '#d2b98a');
      line(c, [x - 4.8, -tall + 1, x + 4.8, -tall + 1], tone(colour, -0.4), 1.6);
      return;
    case 'summer':
    case 'squeak':
      laces([-2.6, -0.6], '#5a3a20');
      curve(c, [x - 4.4, 1.4], [x, -0.4], [x + 4.4, 1.4], tone(colour, -0.4), 0.9);
      if (kind === 'squeak') for (const [dx, dy] of [[k * 8, -3], [k * 9.5, 1]] as const) curve(c, [x + dx - k * 2, dy - 1.5], [x + dx, dy], [x + dx - k * 2, dy + 1.5], '#e8c878', 1);
      return;
    default:
      curve(c, [x - 2.6, -tall * 0.7], [x - 3, -tall * 0.35], [x - 2.4, 0], 'rgba(255,255,255,0.4)', 1.3);
      if (kind === 'dance') laces([-1.6, 0], '#55505c');
  }
}

/** The gentleman's bedroom, with three shelves for his things. */
export function paintDressingRoom(c: Ctx, w: number, h: number, shelves: readonly { x: number; y: number; w: number }[]): void {
  box(c, 0, 0, w, h, 0, fade(c, 0, 0, w, 0, '#3e4d6c', '#4c5d80', '#3a4866'));
  for (let y = 20; y < h; y += 58) for (let x = (y / 58) % 2 > 1 ? 24 : 62; x < w; x += 76) {
    oval(c, x, y, 4, 7, 'rgba(216,189,116,0.16)');
    for (const k of [-1, 1]) oval(c, x + k * 7, y + 6, 3, 5, 'rgba(216,189,116,0.1)', k);
  }
  box(c, 0, 700, w, h - 700, 0, '#5a3a35');
  for (let y = 710; y < h; y += 30) line(c, [0, y, w, y], 'rgba(20,8,10,0.3)', 2);
  line(c, [0, 698, w, 698], '#c9b98c', 10);
  grain(c, 0, 0, w, h, 4, 0.3);
  // A tall window behind him, and rain, sun or duchesses beyond it.
  box(c, 60, 180, 150, 300, 4, '#c9b98c');
  box(c, 70, 190, 130, 280, 2, fade(c, 0, 190, 0, 470, '#aebccb', '#dfe3dc'));
  line(c, [135, 190, 135, 470], '#c9b98c', 7);
  for (const y of [283, 376]) line(c, [70, y, 200, y], '#c9b98c', 6);
  for (const x of [40, 192]) for (let i = 0; i < 4; i++) box(c, x + i * 10, 164, 11, 380 - (i % 2) * 6, 3, fade(c, x + i * 10, 0, x + i * 10 + 11, 0, '#8e2f3a', '#54151f'));
  line(c, [26, 164, 246, 164], '#c9a557', 8);
  softShadow(c, 330, 738, 130, 26, 0.5);
  for (const s of shelves) {
    box(c, s.x - 16, s.y - 152, s.w + 32, 176, 4, '#3a2018');
    box(c, s.x - 8, s.y - 144, s.w + 16, 146, 2, fade(c, 0, s.y - 144, 0, s.y, '#24140f', '#4a2c20'));
    box(c, s.x - 16, s.y, s.w + 32, 16, 2, fade(c, 0, s.y, 0, s.y + 16, '#8a5a42', '#5a2f22'));
  }
}

export const FIGURE = { scale: 4.1, width: PERSON.width, height: PERSON.height } as const;
