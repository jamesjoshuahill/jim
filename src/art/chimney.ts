import { FLUE, type Ledge } from '../sim/chimney.ts';
import { type Ctx, blob, box, chance, curve, fade, grain, line, oval, poly, softShadow, tone } from './shapes.ts';

/** Screen units to one of the flue's own. */
export const UNIT = 80;
/** The background is painted in pieces this many units tall, because one picture would be too big for some graphics cards. */
export const PIECE = 10;
export const PIECES = Math.ceil((FLUE.height + 2) / PIECE);
/** Where the brickwork stops and the sky starts, and what the picture of the top covers. */
export const RIM = FLUE.height + 0.45;
export const TOP = { from: RIM - 5, height: 14 } as const;

const ROW = 20;
const BRICK = 50;

function bricks(c: Ctx, x: number, y: number, w: number, h: number, colour: string, seed: number): void {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = tone(colour, -0.45);
  c.fillRect(x, y, w, h);
  for (let row = 0; row * ROW < h; row++) {
    for (let i = -1; i * BRICK < w; i++) {
      const shade = chance(i, row, seed) * 0.22 - 0.12;
      box(c, x + i * BRICK + (row % 2) * (BRICK / 2) + 1, y + row * ROW + 1, BRICK - 2.4, ROW - 2.4, 2, tone(colour, shade));
    }
  }
  grain(c, x, y, w, h, seed, 0.5);
  c.restore();
}

/** One piece of the flue: the back wall, and the house cut away on either side. */
export function paintPiece(c: Ctx, width: number, index: number): void {
  const h = PIECE * UNIT;
  const flue = FLUE.width * UNIT;
  const left = (width - flue) / 2;
  bricks(c, 0, 0, width, h, '#4a3835', index);
  c.fillStyle = 'rgba(14,9,14,0.55)';
  c.fillRect(0, 0, width, h);
  bricks(c, left, 0, flue, h, '#8a6a5c', index + 20);
  // Years of smoke, thickest in the corners.
  for (let i = 0; i < 26; i++) {
    const x = left + chance(i, index, 5) * flue;
    const y = chance(i, index, 6) * h;
    c.globalAlpha = 0.16;
    softShadow(c, x, y, 40 + chance(i, index, 7) * 70, 60 + chance(i, index, 8) * 90, 0.9);
    c.globalAlpha = 1;
  }
  c.fillStyle = fade(c, left, 0, left + flue, 0, 'rgba(10,6,10,0.75)', 'rgba(10,6,10,0.1)', 'rgba(10,6,10,0)', 'rgba(10,6,10,0.15)', 'rgba(10,6,10,0.8)');
  c.fillRect(left, 0, flue, h);
  for (const x of [left, left + flue]) line(c, [x, 0, x, h], '#120c10', 5);
}

/** The hearth, with the ashes of last night's fire. Its floor is at the origin. */
export function paintHearth(c: Ctx, width: number, height: number): void {
  c.fillStyle = '#1b1417';
  c.fillRect(0, 0, width, height);
  box(c, 0, 0, width, 20, 0, fade(c, 0, 0, 0, 20, '#8b827c', '#5a5350'));
  for (let i = 0; i < 9; i++) line(c, [i * 160 + 30, 2, i * 160 + 26, 19], 'rgba(20,14,16,0.5)', 1.5);
  blob(c, [[width / 2 - 150, 4], [width / 2 - 80, -14], [width / 2, -20], [width / 2 + 90, -12], [width / 2 + 150, 4], [width / 2, 10]], fade(c, 0, -20, 0, 8, '#5b5658', '#2c282b'));
}

/** The chimney stack from outside, with the foggy sky round it. Everything inside the flue is left clear. */
export function paintTop(c: Ctx, width: number): void {
  const h = TOP.height * UNIT;
  const rim = h - (RIM - TOP.from) * UNIT;
  const flue = FLUE.width * UNIT;
  const left = (width - flue) / 2;
  const right = left + flue;
  const wall = 60;
  const sky = fade(c, 0, 0, 0, h, '#aeb9c0', '#cfd0c8', '#d9d3c2');
  c.fillStyle = sky;
  c.fillRect(0, 0, width, rim);
  c.fillRect(0, rim, left - wall, h - rim);
  c.fillRect(right + wall, rim, width - right - wall, h - rim);
  // A pale sun, then roof after roof fading into the fog.
  softGlow(c, width * 0.76, 210, 190, '255,246,214');
  oval(c, width * 0.76, 210, 38, 38, 'rgba(255,250,230,0.75)');
  c.save();
  c.beginPath();
  c.rect(0, 0, width, rim);
  c.rect(0, rim, left - wall, h - rim);
  c.rect(right + wall, rim, width - right - wall, h - rim);
  c.clip();
  dome(c, width * 0.18, rim - 90);
  for (const [layer, colour] of ['#b3b4b0', '#98999a', '#77777c'].entries()) {
    const base = rim - 60 + layer * 90;
    for (let i = -1; i < 9; i++) {
      const x = i * 170 + layer * 60;
      const up = base - 40 - chance(i, layer) * 60;
      poly(c, [[x, base + 30], [x + 85, up], [x + 175, base + 30], [x + 175, h], [x, h]], colour);
      if (chance(i, layer, 2) > 0.4) box(c, x + 104, up - 16, 20, 60, 1, tone(colour, -0.1));
    }
    c.fillStyle = 'rgba(214,211,198,0.25)';
    c.fillRect(0, 0, width, h);
  }
  c.restore();
  for (const x of [left - wall, right]) {
    bricks(c, x, rim, wall, h - rim, '#7a5648', 40);
    c.fillStyle = 'rgba(14,9,14,0.25)';
    c.fillRect(x, rim, wall, h - rim);
  }
  for (const x of [left - wall - 14, right - 6]) box(c, x, rim - 14, wall + 20, 28, 3, fade(c, 0, rim - 14, 0, rim + 14, '#9b9290', '#5f5757'));
}

/** The great cathedral, all but lost in the fog. */
function dome(c: Ctx, x: number, y: number): void {
  const grey = '#bcbdb8';
  box(c, x - 75, y - 60, 150, 200, 1, grey);
  c.beginPath();
  c.ellipse(x, y - 60, 62, 74, 0, Math.PI, 0);
  c.fillStyle = grey;
  c.fill();
  box(c, x - 10, y - 160, 20, 40, 2, grey);
  line(c, [x, y - 158, x, y - 188], grey, 4);
  line(c, [x - 8, y - 178, x + 8, y - 178], grey, 3);
}

function softGlow(c: Ctx, x: number, y: number, r: number, rgb: string): void {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},0.8)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** The near side of the stack, to hide Oliver's legs when he pops out. */
export function paintLip(c: Ctx, w: number, h: number): void {
  bricks(c, 14, 10, w - 28, h - 10, '#7a5648', 44);
  box(c, 0, 0, w, 28, 3, fade(c, 0, 0, 0, 28, '#a89e9b', '#5f5757'));
}

/** Drawn with its top edge at the origin, against the left wall. */
export function paintLedge(c: Ctx, ledge: Ledge): void {
  const w = ledge.out * UNIT;
  const h = FLUE.ledgeThick * UNIT;
  c.fillStyle = fade(c, 0, h, 0, h + 34, 'rgba(8,4,8,0.55)', 'rgba(8,4,8,0)');
  c.fillRect(0, h, w, 34);
  bricks(c, 0, 0, w, h, '#a07a66', ledge.y);
  line(c, [0, 1.5, w - 2, 1.5], '#c9a58c', 3);
  for (let i = 0; i < 5; i++) oval(c, (i + 0.5) * (w / 5), 0, 20, 4 + chance(i, ledge.y) * 3, '#1d1619');
}

/** A sooty patch, about 120 wide with the middle at the origin. */
export function paintPatch(c: Ctx, seed: number): void {
  for (const [size, colour] of [[58, 'rgba(12,8,12,0.55)'], [46, '#171115'], [30, '#0d090c']] as const) {
    blob(c, Array.from({ length: 11 }, (_, i) => {
      const r = size * (0.78 + chance(i, seed, size) * 0.42);
      return [Math.cos(i * 0.571) * r, Math.sin(i * 0.571) * r * 0.86] as const;
    }), colour);
  }
  for (let i = 0; i < 16; i++) oval(c, (chance(i, seed) - 0.5) * 80, (chance(i, seed, 1) - 0.5) * 66, 2.4, 1.8, 'rgba(150,135,140,0.4)');
}

/** A lump of falling soot, middle at the origin. */
export function paintSoot(c: Ctx): void {
  const r = FLUE.sootRadius * UNIT;
  for (let i = 0; i < 5; i++) oval(c, (chance(i, 3) - 0.5) * 22, -r * 0.7 - i * 11, 13 - i * 2, 11 - i, `rgba(20,14,18,${0.5 - i * 0.09})`);
  blob(c, Array.from({ length: 9 }, (_, i) => [Math.cos(i * 0.698) * r * (0.85 + chance(i, 9) * 0.35), Math.sin(i * 0.698) * r * (0.85 + chance(i, 8) * 0.35)] as const), '#141013');
  curve(c, [-r * 0.6, -r * 0.3], [-r * 0.2, -r * 0.9], [r * 0.4, -r * 0.6], 'rgba(200,185,185,0.5)', 3);
  for (let i = 0; i < 6; i++) oval(c, (chance(i, 5) - 0.5) * r * 1.3, (chance(i, 6) - 0.5) * r * 1.3, 2.6, 2.2, 'rgba(130,116,120,0.6)');
}

/** Gloom round the edges of the screen. */
export function paintGloom(c: Ctx, w: number, h: number): void {
  const g = c.createRadialGradient(w / 2, h * 0.62, h * 0.16, w / 2, h * 0.62, h * 0.85);
  g.addColorStop(0, 'rgba(8,5,12,0)');
  g.addColorStop(0.55, 'rgba(8,5,12,0.45)');
  g.addColorStop(1, 'rgba(8,5,12,0.92)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}
