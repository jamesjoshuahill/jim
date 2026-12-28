import type { JimLook } from '../sim/level.ts';
import type { TrayDef } from '../sim/tray.ts';
import { PERSON, drawPerson } from './people.ts';
import { type Ctx, blob, box, chance, curve, fade, grain, line, oval, poly, softShadow } from './shapes.ts';

/** Screen units for one pace of the way, and how far up each pace of stairs goes. */
export const PACE = 78;
export const RISE = 0.5;
/** How much wall is painted above the floor, and how much dark below it, so that every slope fits the screen. */
export const ABOVE = 1000;
export const BELOW = 900;
export const WAITER = 2.3;

type Stretch = TrayDef['way'][number];

/** One stretch of the back passage, seen from the side. The floor starts at `ABOVE + rise`, on the left. */
export function paintStretch(c: Ctx, { kind, length }: Stretch, seed: number): void {
  const w = length * PACE;
  const rise = kind === 'stairs' ? w * RISE : 0;
  const h = ABOVE + rise + BELOW;
  const floor = (x: number): number => ABOVE + rise - (x / w) * rise;
  box(c, 0, 0, w + 1, h, 0, seed % 2 ? '#5d6a5c' : '#646f5e');
  // Striped paper, then the wooden half of the wall, which follows the floor.
  for (let x = 0; x < w; x += 39) box(c, x, 0, 13, h, 0, 'rgba(235,225,190,0.07)');
  poly(c, [[0, floor(0) - 150], [w + 1, floor(w) - 150], [w + 1, h], [0, h]], '#5a4030');
  line(c, [0, floor(0) - 150, w, floor(w) - 150], '#8a6641', 9);
  for (let x = 26; x < w; x += 78) line(c, [x, floor(x) - 138, x, floor(x) - 16], 'rgba(20,10,6,0.35)', 3);
  line(c, [0, floor(0) - 12, w, floor(w) - 12], '#3b281d', 12);
  grain(c, 0, ABOVE - 260, w, rise + 260, seed, 0.4);
  if (kind === 'passage') {
    // Pictures of people who disapprove, and a lamp.
    for (let x = 120; x < w - 60; x += 230) portrait(c, x, floor(x) - 300, seed + x);
    lamp(c, Math.min(w - 30, 236), floor(0) - 285);
    box(c, 0, ABOVE, w + 1, 26, 0, fade(c, 0, ABOVE, 0, ABOVE + 26, '#9a7450', '#5c4431'));
    for (let x = 0; x < w; x += 60) line(c, [x, ABOVE + 2, x - 8, ABOVE + 24], 'rgba(20,10,6,0.4)', 2);
    box(c, 0, ABOVE + 26, w + 1, BELOW, 0, '#1d1615');
    return;
  }
  const steps = Math.round(length * 2);
  const tread = w / steps;
  for (let i = 0; i < steps; i++) {
    const y = floor((i + 1) * tread);
    box(c, i * tread, y, tread + 1, h - y, 0, '#1d1615');
    box(c, i * tread, y, tread + 1, tread * RISE + 3, 0, fade(c, 0, y, 0, y + tread * RISE, '#7a5a3e', '#4a3427'));
    box(c, i * tread - 4, y - 3, tread + 5, 7, 2, '#a07a50');
  }
}

function lamp(c: Ctx, x: number, y: number): void {
  const g = c.createRadialGradient(x, y, 4, x, y, 150);
  g.addColorStop(0, 'rgba(255,214,130,0.55)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = g;
  c.fillRect(x - 150, y - 150, 300, 300);
  line(c, [x, y + 40, x, y + 16], '#b18a3f', 5);
  blob(c, [[x - 13, y + 16], [x - 17, y - 8], [x - 8, y - 26], [x + 8, y - 26], [x + 17, y - 8], [x + 13, y + 16]], 'rgba(255,240,190,0.92)');
  oval(c, x, y, 5, 12, '#ffb84e');
}

function portrait(c: Ctx, x: number, y: number, seed: number): void {
  box(c, x - 44, y - 54, 92, 118, 3, 'rgba(10,6,8,0.35)');
  box(c, x - 46, y - 58, 92, 116, 3, fade(c, x - 46, y - 58, x + 46, y + 58, '#c9a557', '#7d6330', '#b8944a'));
  box(c, x - 36, y - 48, 72, 96, 1, '#33291f');
  const coat = ['#4b3a5c', '#5c3a35', '#2f4a52'][Math.floor(chance(seed) * 3)]!;
  blob(c, [[x - 32, y + 48], [x - 26, y + 18], [x, y + 8], [x + 26, y + 18], [x + 32, y + 48]], coat);
  oval(c, x, y - 8, 15, 19, ['#e0b796', '#b98562', '#8a5c42'][Math.floor(chance(seed, 2) * 3)]!);
  blob(c, [[x - 18, y - 4], [x - 19, y - 28], [x, y - 36], [x + 19, y - 28], [x + 18, y - 4], [x + 11, y - 20], [x - 11, y - 20]], ['#d5d0c6', '#3a2a22', '#8a5a34'][Math.floor(chance(seed, 3) * 3)]!);
  for (const k of [-1, 1]) {
    oval(c, x + k * 6, y - 8, 1.7, 2, '#17120f');
    line(c, [x + k * 10, y - 17, x + k * 3, y - 13], '#3a2a22', 2.2);
  }
  curve(c, [x - 6, y + 5], [x, y], [x + 6, y + 5], '#7a3a34', 2);
}

/** Jim from the side, without his arms, which are busy. */
export function paintWaiter(c: Ctx, look: JimLook, frame: number): void {
  c.scale(WAITER, WAITER);
  drawPerson(c, look, 'side', frame);
}
export const WAITER_SIZE = { width: PERSON.width * WAITER, height: PERSON.height * WAITER } as const;

/** Asleep on the carpet, until there are ankles about. */
export function paintCat(c: Ctx): void {
  softShadow(c, 60, 92, 52, 10, 0.5);
  curve(c, [22, 70], [-6, 50], [14, 18], '#7d6a5c', 10);
  for (const x of [34, 46, 74, 86]) line(c, [x, 68, x, 90], '#6b594d', 9);
  blob(c, [[20, 74], [24, 48], [58, 34], [92, 46], [96, 72], [60, 78]], fade(c, 0, 36, 0, 78, '#a08a78', '#7a675a'));
  for (const x of [40, 54, 68]) curve(c, [x, 41], [x + 5, 54], [x + 1, 66], 'rgba(60,44,36,0.55)', 5);
  oval(c, 98, 40, 19, 17, '#96806f');
  for (const x of [86, 107]) poly(c, [[x - 6, 30], [x, 11], [x + 9, 27]], '#7d6a5c');
  oval(c, 106, 48, 8, 6, '#d8cbb8');
  oval(c, 111, 45, 2.4, 1.9, '#c9606a');
  for (const x of [95, 106]) curve(c, [x - 4, 38], [x, 34], [x + 4, 38], '#2a2023', 2);
  line(c, [84, 56, 98, 60], '#a8434c', 5);
}

/** Somebody has washed the floor, and left the soap. The puddle starts at the left edge of the picture, `SUDS.floor` down. */
export const SUDS = { width: 230, height: 190, floor: 176 } as const;
export function paintSoap(c: Ctx, puddle: number): void {
  const y = SUDS.floor;
  // The mop leans on the wall, in its bucket.
  const x = puddle + 14;
  line(c, [x + 4, y - 40, x + 30, y - 168], '#a07a50', 6);
  softShadow(c, x, y, 36, 8, 0.6);
  poly(c, [[x - 27, y - 46], [x + 27, y - 46], [x + 21, y], [x - 21, y]], fade(c, x - 27, 0, x + 27, 0, '#a4a5ae', '#dcdce2', '#6d6e78'));
  for (const d of [-36, -12]) line(c, [x - 24, y + d, x + 24, y + d], 'rgba(40,40,52,0.45)', 2.5);
  oval(c, x, y - 46, 27, 7, '#5d6a78');
  for (let i = 0; i < 7; i++) oval(c, x - 20 + i * 6.5, y - 49 - (i % 3) * 4, 7, 6, i % 2 ? '#f4f8fb' : '#d8e6ee');
  // Water, suds and the soap itself.
  oval(c, puddle / 2, y + 2, puddle / 2, 8, 'rgba(150,195,215,0.85)');
  oval(c, puddle / 2 - 12, y, puddle * 0.33, 3.5, 'rgba(235,248,255,0.8)');
  for (let i = 0; i < 11; i++) oval(c, 14 + i * ((puddle - 28) / 10), y - chance(i, 8) * 6, 4 + chance(i, 9) * 5, 4 + chance(i, 9) * 4, i % 2 ? 'rgba(255,255,255,0.9)' : 'rgba(214,232,242,0.9)');
  box(c, 26, y - 14, 34, 14, 5, fade(c, 0, y - 14, 0, y, '#f3a9b8', '#c9748a'));
}

/** A rug that somebody meant to straighten. */
export function paintRug(c: Ctx): void {
  blob(c, [[2, 42], [10, 32], [40, 34], [54, 8], [72, 6], [82, 32], [112, 24], [128, 40], [150, 42], [110, 46], [40, 46]], '#8d3a35');
  curve(c, [12, 38], [48, 40], [62, 14], '#d8bd74', 4);
  curve(c, [66, 14], [84, 42], [140, 41], '#d8bd74', 4);
  for (let i = 0; i < 6; i++) line(c, [4 + i * 2, 41 - i, -2 + i * 2, 46], '#d8bd74', 1.6);
}
