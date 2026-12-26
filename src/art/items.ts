import { type Ctx, TILE, box, line, oval } from './shapes.ts';

const INK = '#2a2230';

/** Small pictures, each drawn on a 48 by 48 square. */
export const ITEMS: Record<string, (c: Ctx) => void> = {
  key(c) {
    oval(c, 14, 24, 9, 9, '#f2c14e', INK);
    oval(c, 14, 24, 4, 4, INK);
    line(c, [23, 24, 42, 24], INK, 8);
    line(c, [23, 24, 42, 24], '#f2c14e', 4);
    line(c, [36, 25, 36, 32], '#f2c14e', 4);
    line(c, [41, 25, 41, 30], '#f2c14e', 4);
  },
  'currant bun'(c) {
    oval(c, 24, 28, 17, 12, '#c98a45', INK);
    oval(c, 24, 23, 15, 9, '#e0a75c');
    for (const [x, y] of [[17, 22], [25, 19], [31, 25], [23, 28]] as const) oval(c, x, y, 2, 2, INK);
  },
  'pork pie'(c) {
    box(c, 8, 20, 32, 18, 4, '#b8763a', INK);
    oval(c, 24, 20, 18, 9, '#dba055', INK);
    line(c, [20, 17, 24, 22], '#8d5426', 2);
    line(c, [28, 17, 24, 22], '#8d5426', 2);
  },
  'string of sausages'(c) {
    for (const [x, y] of [[13, 18], [24, 27], [35, 20]] as const) {
      oval(c, x, y, 8, 6, '#c4604a', INK);
      oval(c, x - 2, y - 2, 3, 1.5, '#e79a83');
    }
  },
  'bowl of cold gruel'(c) {
    oval(c, 24, 30, 17, 11, '#7b8a94', INK);
    oval(c, 24, 24, 17, 8, '#a5b3bb', INK);
    oval(c, 24, 24, 13, 5, '#cfc7a2');
    line(c, [30, 23, 41, 9], '#d9d9df', 3);
  },
  'jam tart'(c) {
    oval(c, 24, 26, 17, 12, '#dba055', INK);
    oval(c, 24, 24, 11, 7, '#b3283c', INK);
    oval(c, 21, 22, 3, 1.5, '#f0899a');
  },
  eyes(c) {
    for (const x of [16, 32]) {
      oval(c, x, 24, 7, 8, '#fff', INK);
      oval(c, x + 1, 25, 3.5, 4.5, INK);
    }
  },
};

/** The street gate, two tiles wide. */
export function drawGate(c: Ctx, open: boolean): void {
  const w = TILE * 2;
  for (const x of [5, w - 5]) box(c, x - 6, 2, 12, 62, 2, '#6d6470', INK);
  if (open) {
    for (const x of [14, w - 14]) line(c, [x, 8, x, 60], '#1d1a24', 6);
    return;
  }
  line(c, [10, 14, w - 10, 14], '#1d1a24', 5);
  line(c, [10, 50, w - 10, 50], '#1d1a24', 5);
  for (let x = 18; x < w - 12; x += 13) {
    line(c, [x, 6, x, 60], '#1d1a24', 5);
    oval(c, x, 5, 3.5, 5, '#e2b13f');
  }
  box(c, w / 2 - 9, 26, 18, 16, 3, '#e2b13f', INK);
  oval(c, w / 2, 33, 2.5, 3.5, INK);
}
