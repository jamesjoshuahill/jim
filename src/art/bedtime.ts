import { type Drape, patchwork, warmBlanket } from './bedding.ts';
import { drawSleepingHead } from './people.ts';
import { type Ctx, blob, box, chance, fade, grain, line, oval, poly, softShadow } from './shapes.ts';

/** Jim's little room at night: bed, moon and rafters. The butler's book goes on the right. */
export function paintAttic(c: Ctx, w: number, h: number, blanket: boolean): void {
  box(c, 0, 0, w, h, 0, fade(c, 0, 0, 0, h, '#2b2a3c', '#3c3444'));
  // Sloping boards.
  for (let i = 0; i < 18; i++) {
    const x = i * 80 - 20;
    poly(c, [[x, 0], [x + 76, 0], [x + 60, 560], [x - 16, 560]], fade(c, x, 0, x + 76, 0, '#453a42', '#383140'));
    grain(c, x, 0, 60, 560, i, 0.5);
  }
  for (const x of [60, 640]) poly(c, [[x, 0], [x + 46, 0], [x - 30, 560], [x - 76, 560]], '#2a2230');
  // A round window, a moon, and the chimneys of London.
  oval(c, 380, 190, 104, 104, '#231c28');
  c.save();
  c.beginPath();
  c.arc(380, 190, 90, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = fade(c, 0, 100, 0, 280, '#1f2c4c', '#4a5f88');
  c.fillRect(280, 90, 200, 200);
  oval(c, 415, 155, 27, 27, '#f3ecd0');
  oval(c, 406, 149, 5, 4, 'rgba(180,170,140,0.5)');
  for (let i = 0; i < 16; i++) oval(c, 290 + chance(i, 1) * 180, 100 + chance(i, 2) * 90, 1.4, 1.4, '#e9e6d4');
  for (let i = 0; i < 7; i++) box(c, 286 + i * 29, 244 - chance(i, 6) * 26, 31, 90, 0, '#141a2c');
  c.restore();
  line(c, [380, 100, 380, 280], '#231c28', 7);
  line(c, [290, 190, 470, 190], '#231c28', 7);
  poly(c, [[330, 296], [440, 296], [660, 700], [330, 700]], 'rgba(150,175,225,0.09)');
  // Floor.
  box(c, 0, 556, w, h - 556, 0, fade(c, 0, 556, 0, h, '#4b3a34', '#291e1f'));
  for (let i = 0; i < 6; i++) line(c, [0, 580 + i * 42, w, 580 + i * 42], 'rgba(15,8,10,0.5)', 2);
  grain(c, 0, 556, w, h - 556, 9, 1);
  // It is a very small room: the wall is right beside his table.
  box(c, 640, 0, w - 640, h, 0, fade(c, 640, 0, w, 0, '#2c2530', '#231d28'));
  box(c, 630, 0, 13, h, 0, fade(c, 630, 0, 643, 0, '#6b4f3a', '#3c2a20'));
  bed(c, blanket);
  // A box for a table, with nothing on it until he buys a candle.
  softShadow(c, 562, 690, 74, 16, 0.6);
  box(c, 508, 588, 108, 98, 2, fade(c, 508, 0, 616, 0, '#74553c', '#4a3427'));
  for (const y of [620, 652]) line(c, [510, y, 614, y], 'rgba(20,10,8,0.5)', 2);
}

/** The top of the quilt from his shoulder to the foot of the bed, over his hip, his knees and his toes. */
const HUMP = [566, 550, 545, 547, 557, 566, 570, 567, 572, 592] as const;

/** How the quilt lies over Jim and down the side of the bed. */
const OVER_JIM: Drape = {
  at: (u, v) => {
    const i = Math.min(Math.floor(u * (HUMP.length - 1)), HUMP.length - 2);
    const t = u * (HUMP.length - 1) - i;
    const top = HUMP[i]! + (HUMP[i + 1]! - HUMP[i]!) * t * t * (3 - 2 * t);
    const hem = 662 + Math.sin(u * 27) * 3.5 + Math.sin(u * 11 + 1) * 2.5;
    const start = 172 - v * 48;
    return [start + (478 + v * 3 - start) * u + Math.sin(u * 27 + 1.4) * 3 * v, top + (hem - top) * v];
  },
  folds: [0.2, 0.36, 0.52, 0.66, 0.8, 0.93],
  size: 1,
};

function bed(c: Ctx, blanket: boolean): void {
  softShadow(c, 270, 712, 270, 26, 0.7);
  for (const x of [50, 470]) box(c, x, x === 50 ? 470 : 560, 18, x === 50 ? 236 : 146, 4, '#6f5038');
  box(c, 60, 626, 418, 44, 4, '#5a4030');
  box(c, 62, 588, 414, 46, 12, '#cfc8b8');
  blob(c, [[70, 590], [76, 552], [120, 540], [180, 552], [186, 588], [130, 600]], '#ece6d8');
  // Somebody small and tired, on his side with his face to us.
  c.save();
  c.translate(140, 552);
  c.rotate(-1.05);
  c.scale(3.7, 3.7);
  drawSleepingHead(c, 'child');
  c.restore();
  patchwork(c, OVER_JIM);
  if (blanket) warmBlanket(c, OVER_JIM);
  // The sheet turned down under his chin, and a hand on top of it.
  blob(c, [[158, 566], [182, 552], [206, 556], [196, 600], [184, 652], [150, 662], [138, 640], [150, 604]], fade(c, 140, 0, 206, 0, '#efeae0', '#bdb5a6'));
  blob(c, [[186, 588], [216, 580], [240, 586], [240, 604], [214, 610], [186, 606]], '#e2dccd');
  blob(c, [[236, 585], [252, 584], [261, 593], [254, 605], [238, 605]], '#e2b99c');
}

/** The butler's book, open at today. */
export function paintBook(c: Ctx, w: number, h: number): void {
  softShadow(c, w / 2 + 6, h / 2 + 14, w * 0.62, h * 0.6, 0.6);
  box(c, 14, 14, w - 28, h - 28, 8, '#4d1f24');
  box(c, 24, 22, w - 48, h - 44, 3, '#cbbd95');
  box(c, 22, 20, w - 50, h - 44, 3, fade(c, 22, 0, w - 28, 0, '#d2c39b', '#f1e8d0', '#ece1c3'));
  for (let y = 104; y < h - 60; y += 34) line(c, [44, y, w - 50, y], 'rgba(90,110,150,0.18)', 1.2);
  line(c, [74, 24, 74, h - 28], 'rgba(170,60,60,0.35)', 1.6);
}
