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
  topper: '#2c2832', gloom: '#26252b', bells: '#d8b95c', fur: '#5b2a42', rain: '#e2b92e', straw: '#d8b95c',
  linen: '#ded2b4', tails: '#2c2f3f', canvas: '#d8cfb8', squeak: '#a06a3c', dance: '#1f1c22',
};
const kindOf = (g: Garment): string => g.id.split('-')[1]!;

/** Paints a garment as it is worn, with the origin between the wearer's feet. */
export function paintGarment(c: Ctx, rack: Rack, g: Garment): void {
  const kind = kindOf(g);
  const colour = rack === 'boots' && kind === 'rain' ? '#b5382f' : TINT[kind]!;
  if (rack === 'hat') hat(c, kind, colour);
  else if (rack === 'coat') coat(c, kind, colour);
  else for (const k of [-1, 1]) boot(c, k, kind, colour);
}

const bell = (c: Ctx, x: number, y: number, r = 2.2): void => {
  oval(c, x, y, r, r, fade(c, x - r, y - r, x + r, y + r, '#fff0b0', '#b58a2c'));
  line(c, [x - r * 0.5, y + r * 0.4, x + r * 0.5, y + r * 0.4], '#5c4419', 0.6);
};

function hat(c: Ctx, kind: string, colour: string): void {
  const shine = fade(c, -11, 0, 12, 0, tone(colour, 0.08), tone(colour, 0.25), tone(colour, -0.35));
  const brim = (y: number, rx: number, ry: number): void => oval(c, 0, y, rx, ry, tone(colour, -0.25));
  switch (kind) {
    case 'topper':
      brim(-104, 15.5, 3.4);
      poly(c, [[-9.6, -104], [-10.6, -128], [10.6, -128], [9.6, -104]], shine);
      oval(c, 0, -128, 10.6, 2.4, tone(colour, 0.12));
      line(c, [-9.6, -107, 9.6, -107], '#8e2f3a', 3);
      break;
    case 'fur':
      blob(c, [[-12, -104], [-11, -120], [0, -126], [11, -120], [12, -104]], shine);
      for (let i = 0; i < 46; i++) {
        const [x, y] = [(chance(i) - 0.5) * 25, -103 - chance(i, 1) * 6];
        line(c, [x, y, x + (chance(i, 2) - 0.5) * 4, y - 3], i % 2 ? '#e2d5c2' : '#bda88e', 1.7);
      }
      oval(c, 6, -118, 2, 2, '#d8bd74');
      break;
    case 'gloom':
    case 'rain':
      // A sou'wester, longer at the back.
      blob(c, [[-19, -98], [-12, -107], [0, -109], [12, -107], [19, -98], [8, -102], [-8, -102]], tone(colour, -0.2));
      blob(c, [[-10.5, -105], [-9.5, -117], [0, -122], [9.5, -117], [10.5, -105], [0, -103]], shine);
      for (const x of [-5, 5]) line(c, [x, -105, x * 0.5, -119], 'rgba(0,0,0,0.25)', 0.9);
      if (kind === 'rain') curve(c, [-6, -108], [-6, -115], [-2, -118], 'rgba(255,255,255,0.7)', 1.6);
      break;
    default:
      brim(-103.5, 18, 4);
      blob(c, [[-9.6, -104], [-9, -114], [0, -117], [9, -114], [9.6, -104], [0, -102.5]], shine);
      for (let i = 0; i < 5; i++) line(c, [-9, -106 - i * 2, 9, -106 - i * 2], 'rgba(120,85,30,0.28)', 0.6);
      line(c, [-9.4, -106, 9.4, -106], kind === 'bells' ? '#a8434c' : '#4c6a7c', 2.6);
      if (kind === 'bells') for (const x of [-15, -8, 0, 8, 15]) bell(c, x, -100 + Math.abs(x) * -0.12, 2.3);
  }
}

function coat(c: Ctx, kind: string, colour: string): void {
  const hem = { tails: -40, linen: -42, bells: -42, fur: -20, rain: -24, gloom: -12 }[kind] ?? -30;
  const wide = kind === 'gloom' ? 19 : kind === 'rain' ? 16 : 13;
  const cloth = fade(c, -16, 0, 17, 0, tone(colour, 0.05), tone(colour, 0.2), colour, tone(colour, -0.32));
  const sleeve = (k: number): void => curve(c, [k * 12, -80], [k * 18, -64], [k * 15.5, -50], tone(colour, k > 0 ? -0.24 : 0.04), 6.4);
  if (kind === 'tails') for (const k of [-1, 1]) blob(c, [[k * 2, -46], [k * 12, -48], [k * 13, -22], [k * 7, -15], [k * 4, -26]], tone(colour, -0.2));
  if (kind !== 'gloom') for (const k of [-1, 1]) sleeve(k);
  blob(c, [[-6, -88], [-14, -84], [-12.5, -62], [-wide, hem], [0, hem + 2], [wide, hem], [12.5, -62], [14, -84], [6, -88]], cloth);
  const opening = (low: number, inside: string): void => poly(c, [[-4.5, -87], [4.5, -87], [0, low]], inside);
  switch (kind) {
    case 'tails':
      opening(-58, '#f2eee4');
      for (const k of [-1, 1]) poly(c, [[k * 4.5, -87], [k * 8.5, -78], [0, -57]], tone(colour, 0.14));
      for (const k of [-1, 1]) poly(c, [[0, -84], [k * 4, -86.5], [k * 4, -81.5]], '#f2eee4');
      for (const y of [-56, -50]) for (const x of [-4, 4]) oval(c, x, y, 1, 1, '#d8bd74');
      break;
    case 'fur':
      line(c, [0, -80, 0, hem], 'rgba(0,0,0,0.35)', 1);
      for (let i = 0; i < 90; i++) {
        const t = chance(i, 4) * Math.PI;
        const [x, y] = [Math.cos(t) * 10 + (chance(i) - 0.5) * 5, -85 + Math.sin(t) * 8 + (chance(i, 1) - 0.5) * 4];
        line(c, [x, y, x + (chance(i, 2) - 0.5) * 4, y + 3], i % 2 ? '#e2d5c2' : '#bda88e', 1.7);
      }
      for (const y of [-68, -58, -48]) oval(c, 2.4, y, 1.3, 1.3, '#d8bd74');
      break;
    case 'gloom':
      line(c, [0, -84, 0, hem], 'rgba(150,150,170,0.28)', 1);
      for (const x of [-10, 9]) curve(c, [x * 0.7, -78], [x, -50], [x * 1.4, hem - 2], 'rgba(150,150,170,0.2)', 1.4);
      oval(c, 0, -84, 2.2, 1.8, '#77757c');
      break;
    case 'rain':
      line(c, [0, -84, 0, hem], 'rgba(90,60,0,0.45)', 1);
      for (const y of [-74, -62, -50, -38]) line(c, [-3, y, 3, y], '#5c4a1a', 1.7);
      for (const k of [-1, 1]) box(c, k * 8 - 3, -46, 6, 6, 1, tone(colour, -0.16));
      curve(c, [-9, -78], [-10, -60], [-12, -34], 'rgba(255,255,255,0.45)', 1.6);
      break;
    default:
      opening(-66, '#f2eee4');
      line(c, [0, -66, 0, hem], 'rgba(90,75,50,0.45)', 1);
      for (const k of [-1, 1]) line(c, [k * 4.5, -87, k * 1, -66], tone(colour, -0.16), 2);
      if (kind === 'linen') for (const y of [-62, -54]) oval(c, 1.8, y, 1, 1, '#8a7a5a');
      else {
        for (const y of [-64, -56, -48]) for (const x of [-6, 6]) bell(c, x, y, 2.4);
        for (const k of [-1, 1]) bell(c, k * 15.5, -53, 2);
      }
  }
}

function boot(c: Ctx, k: number, kind: string, colour: string): void {
  const x = k * 6.4;
  const tall = { gloom: 20, rain: 20, fur: 15, dance: 3, canvas: 5, squeak: 2 }[kind] ?? 8;
  const toe: Point[] = [[x - 5, -tall], [x + 5, -tall], [x + 5.4, -2], [x + 4.6, 4], [x - 4.6, 4], [x - 5.4, -2]];
  if (kind === 'squeak') {
    oval(c, x, 3, 5.6, 2.8, '#7a4e2a');
    oval(c, x, 0, 3.8, 3.6, '#e8d9c6');
    for (const y of [-2.4, 1]) line(c, [x - 5, y, x + 5, y], colour, 2.2);
    for (const [dx, dy] of [[k * 8, -3], [k * 9.5, 1]] as const) curve(c, [x + dx - k * 2, dy - 1.5], [x + dx, dy], [x + dx - k * 2, dy + 1.5], '#e8c878', 1);
    return;
  }
  blob(c, toe, fade(c, x - 5, 0, x + 6, 0, tone(colour, 0.22), colour, tone(colour, -0.35)));
  if (tall > 10) oval(c, x + k * 0.8, 0.6, 6.4, 4.2, fade(c, x - 6, -4, x + 6, 4, tone(colour, 0.28), tone(colour, -0.35)));
  line(c, [x - 4.6, 3.6, x + 4.6, 3.6], kind === 'canvas' ? '#a8434c' : tone(colour, -0.5), 1.8);
  if (kind === 'fur') for (let i = 0; i < 16; i++) line(c, [x - 6 + chance(i, k + 2) * 12, -tall + chance(i, 1) * 3, x - 6 + chance(i, 5) * 12, -tall - 2], i % 2 ? '#e2d5c2' : '#bda88e', 1.6);
  if (kind === 'canvas') for (const y of [-4, -1.4]) line(c, [x - 2.6, y, x + 2.6, y], '#7a6a4a', 0.9);
  if (kind === 'dance') poly(c, [[x, -1.4], [x - 3, -3.4], [x - 3, 0.6], [x, -1.4], [x + 3, -3.4], [x + 3, 0.6]], '#a8434c');
  if (kind !== 'canvas') curve(c, [x - 2.6, -tall * 0.7], [x - 3, -tall * 0.35], [x - 2.4, 0], 'rgba(255,255,255,0.4)', 1.3);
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
