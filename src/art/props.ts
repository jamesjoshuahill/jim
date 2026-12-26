import type { Prop } from '../sim/place.ts';
import type { PropKind } from '../sim/props.ts';
import {
  type Block, type Ctx, type Point, TILE as T, blob, block, box, chance, curve, drum, fade, grain, line, oval, poly, rounded, softShadow, tone,
} from './shapes.ts';

const WOOD = '#6f5038';
const DARK_WOOD = '#4a3428';
const IRON = '#3b3a40';

/** How far each thing sticks up above its footprint, for sizing its picture. */
const TALL: Partial<Record<PropKind, number>> = {
  tree: 270, lamp: 190, clock: 130, shelf: 120, dresser: 120, cupboard: 125, sheet: 100, bell: 100, well: 100, cart: 90, range: 100, armchair: 80, keyhook: 60,
};

export function propBounds(p: Prop): { left: number; up: number; width: number; height: number } {
  const reach = p.shape.kind === 'circle' ? p.shape.r : Math.hypot(p.shape.w, p.shape.h) / 2;
  const half = Math.max(reach * T + 26, p.kind === 'tree' ? 150 : 0);
  const up = (p.shape.kind === 'circle' ? reach : Math.min(reach, Math.abs(Math.sin(p.shape.angle)) * reach + p.shape.h / 2)) * T + (TALL[p.kind] ?? 70);
  const down = (p.shape.kind === 'circle' ? reach : Math.min(reach, Math.abs(Math.sin(p.shape.angle)) * reach + p.shape.h / 2)) * T + 26;
  return { left: half, up, width: half * 2, height: up + down };
}

/** Paints one prop with the middle of its footprint at the origin. */
export function paintProp(c: Ctx, p: Prop): void {
  const seed = p.x * 13 + p.y * 7;
  const s = p.shape;
  const r = s.kind === 'circle' ? s.r * T : 0;
  const b: Block = s.kind === 'box' ? { w: s.w * T, h: s.h * T, angle: s.angle, tall: 0 } : { w: r * 2, h: r * 2, angle: 0, tall: 0 };
  if (!['rug', 'keyhook'].includes(p.kind)) softShadow(c, 5, 5, (s.kind === 'circle' ? r : b.w / 2) + 20, (s.kind === 'circle' ? r * 0.8 : b.h / 2) + 14);
  PAINT[p.kind](c, b, seed, r);
}

type Painter = (c: Ctx, b: Block, seed: number, r: number) => void;

function planks(c: Ctx, x: number, y: number, w: number, h: number, count: number, seed: number): void {
  for (let i = 0; i < count; i++) {
    c.fillStyle = chance(seed, i) > 0.5 ? 'rgba(255,225,180,0.07)' : 'rgba(20,8,5,0.12)';
    c.fillRect(x, y + (i * h) / count, w, h / count - 1);
    c.fillStyle = 'rgba(18,8,6,0.55)';
    if (i) c.fillRect(x, y + (i * h) / count - 1, w, 1.3);
  }
  grain(c, x, y, w, h, seed, 1.8);
}

function bed(c: Ctx, b: Block, seed: number, sleeper: boolean): void {
  // The dark underneath, the iron frame, then the mattress.
  block(c, { ...b, tall: 17 }, '#0f0c11', '#0f0c11');
  const { w, h } = b;
  c.save();
  c.rotate(b.angle);
  for (const x of [-w / 2 + 3, w / 2 - 3]) line(c, [x, h / 2 - 2, x, h / 2 - 30], '#2a282d', 3.4);
  // Head rail, behind the pillow.
  for (let i = 0; i <= 5; i++) line(c, [-w / 2 + 3 + (i * (w - 6)) / 5, -h / 2 + 4, -w / 2 + 3 + (i * (w - 6)) / 5, -h / 2 - 36], '#35333a', 2.2);
  curve(c, [-w / 2 + 3, -h / 2 - 34], [0, -h / 2 - 46], [w / 2 - 3, -h / 2 - 34], '#4a4850', 3.6);
  c.restore();
  block(c, { ...b, w: w - 4, tall: 8, lift: 15 }, '#8d8571', '#b9b09a', undefined, () => {
    const wool = ['#5d6470', '#69665f', '#5f5a52', '#566057'][Math.floor(chance(seed) * 4)]!;
    // Pillow, dented by a head.
    blob(c, [[-w * 0.38, -h * 0.47], [0, -h * 0.49], [w * 0.38, -h * 0.47], [w * 0.4, -h * 0.36], [w * 0.33, -h * 0.28], [0, -h * 0.27], [-w * 0.34, -h * 0.28], [-w * 0.41, -h * 0.37]],
      fade(c, 0, -h / 2, 0, -h * 0.25, '#d9d2bf', '#a29b89'));
    if (sleeper) {
      const hair = ['#3a2a22', '#7a5230', '#a5713a', '#241e1f'][Math.floor(chance(seed, 2) * 4)]!;
      const skin = ['#d9ab8c', '#b98562', '#8a5c42', '#e2b99c'][Math.floor(chance(seed, 3) * 4)]!;
      const x = (chance(seed, 4) - 0.5) * 12;
      oval(c, x, -h * 0.37, 10.5, 11, hair);
      oval(c, x, -h * 0.345, 8.8, 9.6, rounded(c, x, 10, skin));
      blob(c, [[x - 10, -h * 0.4], [x, -h * 0.45], [x + 10, -h * 0.4], [x + 7, -h * 0.375], [x, -h * 0.385], [x - 7, -h * 0.37]], hair);
      for (const e of [-3.6, 3.6]) curve(c, [x + e - 1.8, -h * 0.345], [x + e, -h * 0.33], [x + e + 1.8, -h * 0.345], '#4b3027', 1);
      oval(c, x, -h * 0.302, 1.4, 1, '#8c4f45');
    }
    const top = sleeper ? -h * 0.28 : -h * 0.17;
    const edgeOfBlanket: Point[] = [[-w / 2 + 1, top + 5], [-w * 0.2, top - 2], [w * 0.15, top + 5], [w / 2 - 1, top], [w / 2 + 1, h * 0.1], [w / 2, h / 2], [0, h / 2 + 3], [-w / 2, h / 2], [-w / 2 - 1, h * 0.1]];
    blob(c, edgeOfBlanket, fade(c, -w / 2, 0, w / 2, 0, tone(wool, 0.1), wool, tone(wool, -0.3)));
    if (sleeper) {
      // Somebody small, curled up.
      oval(c, 3, h * 0.04, 17, h * 0.27, fade(c, -17, 0, 20, 0, tone(wool, 0.26), tone(wool, 0.05), tone(wool, -0.35)), 0.08);
    }
    for (let i = 0; i < 5; i++) {
      const y = top + 14 + i * h * 0.13;
      curve(c, [-w * 0.42, y + chance(seed, i) * 9], [chance(seed, i, 1) * 20 - 10, y + 9], [w * 0.42, y + chance(seed, i, 2) * 10 - 4], i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(10,8,14,0.2)', 2.4);
    }
    line(c, [-w * 0.45, h * 0.41, w * 0.45, h * 0.42], 'rgba(180,70,60,0.35)', 2.5);
  });
}

function pot(c: Ctx, x: number, y: number, r: number, inside: string): void {
  c.save();
  c.translate(x, y);
  drum(c, r, 0.45, r * 0.9, '#5b5a60', 1);
  oval(c, 0, -r * 0.9, r, r * 0.45, '#77757c');
  oval(c, 0, -r * 0.88, r * 0.84, r * 0.35, inside);
  c.restore();
}

function candle(c: Ctx, x: number, y: number): void {
  oval(c, x, y, 7, 3.2, '#8b7440');
  box(c, x - 2.4, y - 13, 4.8, 13, 1.5, '#ddd4b8');
  oval(c, x, y - 18, 2.3, 5, '#ffc864');
  oval(c, x, y - 17, 1.1, 2.8, '#fff6d8');
}

const PAINT: Record<PropKind, Painter> = {
  bed: (c, b, seed) => bed(c, b, seed, false),
  sleeper: (c, b, seed) => bed(c, b, seed, true),

  cupboard(c, b, seed) {
    block(c, { ...b, tall: 98 }, '#4d392c', '#5d4636', (_, w, h) => {
      planks(c, 0, 0, w, h, 1, seed);
      box(c, 4, 7, w / 2 - 6, h - 15, 1, fade(c, 0, 0, w / 2, 0, '#63493780', '#3f2e24'));
      box(c, 8, 13, w / 2 - 14, h * 0.36, 1, 'rgba(20,10,8,0.3)');
      box(c, 8, h * 0.55, w / 2 - 14, h * 0.33, 1, 'rgba(20,10,8,0.3)');
      // One door stands ajar on to the dark.
      box(c, w / 2, 7, w / 2 - 4, h - 15, 1, '#0c090d');
      poly(c, [[w - 4, 7], [w - 15, 11], [w - 15, h - 3], [w - 4, h - 8]], '#5a4333');
      oval(c, w / 2 - 6, h * 0.5, 2, 2, '#b2924e');
      c.fillStyle = 'rgba(150,140,130,0.35)';
      c.fillRect(w / 2 + 6, 13, 9, 30);
    });
  },

  basket(c, _b, _seed, r) {
    drum(c, r * 0.95, 0.62, 27, '#8a6a42', 4);
    for (let row = 0; row < 5; row++) {
      for (let i = -5; i <= 5; i++) {
        const x = (i + (row % 2) / 2) * 5;
        if (Math.abs(x) > r * 0.93) continue;
        const y = -23 + row * 6 + Math.sqrt(Math.max(0, 1 - (x / r) ** 2)) * r * 0.6;
        curve(c, [x - 2.4, y], [x, y + 2.6], [x + 2.4, y], row % 2 ? '#5e452b' : '#b08d5c', 2);
      }
    }
    oval(c, 0, -27, r * 1.02, r * 0.66, '#5b4329');
    oval(c, 0, -28, r * 0.9, r * 0.54, '#2a1e16');
    blob(c, [[-20, -30], [-12, -43], [0, -38], [9, -46], [21, -34], [16, -24], [0, -22], [-15, -23]], fade(c, 0, -46, 0, -22, '#cfc9ba', '#8a867c'));
    curve(c, [-12, -36], [-4, -28], [4, -34], 'rgba(60,55,60,0.4)', 1.6);
    curve(c, [5, -38], [12, -30], [16, -33], 'rgba(60,55,60,0.4)', 1.6);
    blob(c, [[8, -28], [20, -30], [27, -18], [21, -10], [13, -20]], '#7d8794');
  },

  barrel(c, _b, seed, r) {
    drum(c, r * 0.88, 0.6, 46, '#74512f', 4);
    for (let i = -3; i <= 3; i++) curve(c, [i * 6, -44 + 13 * Math.sqrt(1 - (i / 4) ** 2)], [i * 7.4, -20], [i * 6, 13 * Math.sqrt(1 - (i / 4) ** 2)], 'rgba(20,10,6,0.45)', 1.2);
    for (const y of [-36, -9]) {
      c.beginPath();
      c.ellipse(0, y, r * 0.88 + 2.5, r * 0.58, 0, 0.06, Math.PI - 0.06);
      c.strokeStyle = fade(c, -r, 0, r, 0, '#4b4a50', '#83828a', '#34333a');
      c.lineWidth = 4.4;
      c.stroke();
    }
    oval(c, 0, -46, r * 0.9, r * 0.55, '#8a6641');
    oval(c, 0, -45.5, r * 0.75, r * 0.44, '#120d10');
    // The lid, half off.
    if (chance(seed) > 0.4) {
      oval(c, 9, -46, r * 0.72, r * 0.42, '#3b281b', 0.15);
      oval(c, 9, -49, r * 0.72, r * 0.42, '#80603f', 0.15);
      line(c, [-4, -52, 24, -48], 'rgba(20,10,6,0.4)', 1);
    }
  },

  bush(c, _b, seed, r) {
    for (let i = 0; i < 230; i++) {
      const a = chance(seed, i) * Math.PI * 2;
      const d = Math.sqrt(chance(seed, i, 1));
      const up = 1 - d * 0.5;
      const x = Math.cos(a) * d * r * 1.15;
      const y = Math.sin(a) * d * r * 0.62 - up * 26 * (0.4 + (i / 230) * 0.9);
      const light = 13 + (i / 230) * 17 + (x < 0 ? 4 : 0);
      oval(c, x, y, 6.5, 3.6, `hsl(${82 + chance(seed, i, 2) * 28} 24% ${light}%)`, chance(seed, i, 3) * 3);
    }
  },

  table(c, b, seed) {
    const legs = (x: number): void => box(c, x, 0, 8, 38, 1, fade(c, x, 0, x + 8, 0, '#5b4230', '#33241c'));
    block(c, { ...b, w: b.w - 8, h: b.h - 8, tall: 33 }, '#2b1d17', '#2b1d17', (_, w) => {
      legs(2);
      legs(w - 10);
      if (w > 300) legs(w / 2 - 4);
    });
    block(c, { ...b, tall: 7, lift: 32 }, WOOD, '#83624a', undefined, (_, w, h) => {
      planks(c, -w / 2, -h / 2, w, h, 4, seed);
      const long = w > 300;
      for (let i = 0; i < (long ? 7 : 2); i++) {
        const x = -w / 2 + 40 + (i * (w - 80)) / (long ? 6 : 1) + chance(seed, i) * 14;
        const y = (chance(seed, i, 1) - 0.5) * h * 0.45;
        if (long && i === 3) candle(c, x, y + 4);
        else if (long) {
          if (i === 5) continue; // room for the gruel
          oval(c, x + 2, y + 3, 11, 7, 'rgba(15,8,8,0.4)');
          oval(c, x, y, 11, 7, '#8e8779');
          oval(c, x, y - 1, 8.5, 4.8, '#4f4a43');
          line(c, [x + 15, y + 6, x + 21, y - 6], '#9b978e', 1.8);
        } else if (w > 120 && i === 0) {
          for (const [vx, vy, colour] of [[-8, 4, '#a5642f'], [2, 8, '#b06c33'], [-2, -3, '#8e9a5a']] as const) oval(c, x + vx, y + vy, 9, 4, colour, 0.5);
          poly(c, [[x + 16, y - 10], [x + 38, y - 14], [x + 38, y - 9], [x + 17, y - 6]], '#9ea0a6');
        }
      }
    });
  },

  bench(c, b, seed) {
    block(c, { ...b, tall: 17 }, '#2b1d17', '#2b1d17', (_, w) => {
      for (const x of [6, w - 14]) box(c, x, 0, 8, 17, 1, '#4b3527');
    });
    block(c, { ...b, tall: 5, lift: 16 }, DARK_WOOD, '#6d5140', undefined, (_, w, h) => planks(c, -w / 2, -h / 2, w, h, 1, seed));
  },

  desk(c, b, seed) {
    block(c, { ...b, tall: 36 }, '#4b2e24', '#5f3b2c', (_, w, h) => {
      for (const x of [6, w - 48]) {
        for (let i = 0; i < 3; i++) {
          box(c, x, 6 + i * 10, 42, 8.4, 1, 'rgba(12,5,5,0.4)');
          oval(c, x + 21, 10 + i * 10, 2, 1.6, '#b2924e');
        }
      }
      box(c, 56, 8, w - 112, h - 8, 1, '#120b0d');
    }, (_, w, h) => {
      grain(c, -w / 2, -h / 2, w, h, seed, 2);
      box(c, -w * 0.3, -h * 0.36, w * 0.5, h * 0.72, 2, '#39493c');
      c.save();
      c.rotate(-0.1);
      box(c, -34, -16, 26, 33, 1, '#d8ceb2');
      for (let i = 0; i < 6; i++) line(c, [-30, -10 + i * 4.4, -13 - chance(i) * 7, -10 + i * 4.4], 'rgba(50,40,50,0.6)', 0.9);
      c.rotate(0.24);
      box(c, 2, -18, 26, 33, 1, '#cabf9f');
      c.restore();
      oval(c, 36, -14, 5, 4, '#1c1d29');
      curve(c, [36, -15], [43, -30], [40, -38], '#e4e1d8', 2.4);
      candle(c, w * 0.36, 2);
      for (let i = 0; i < 3; i++) box(c, -w * 0.46, 6 - i * 6, 34, 9, 1, ['#6b2f2a', '#3b4a55', '#7a6236'][i]!);
    });
  },

  armchair(c) {
    const leather = '#6a3a2c';
    blob(c, [[-36, 6], [-40, -30], [-30, -66], [0, -76], [30, -66], [40, -30], [36, 6], [0, 14]], fade(c, -36, 0, 38, 0, tone(leather, 0.1), leather, tone(leather, -0.45)));
    blob(c, [[-24, -8], [-26, -36], [-18, -58], [0, -64], [18, -58], [26, -36], [24, -8], [0, -4]], tone(leather, -0.2));
    for (const [x, y] of [[-10, -46], [10, -46], [0, -34], [-14, -26], [14, -26]] as const) oval(c, x, y, 1.8, 1.8, '#3a1d17');
    for (const x of [-34, 34]) blob(c, [[x - 9, -28], [x, -34], [x + 9, -28], [x + 9, 8], [x, 13], [x - 9, 8]], rounded(c, x, 10, leather));
  },

  shelf(c, b, seed) {
    block(c, { ...b, tall: 96 }, '#463225', '#5a4434', (_, w, h) => {
      for (let row = 0; row < 3; row++) {
        const y = 6 + row * 29;
        c.fillStyle = '#150f10';
        c.fillRect(5, y, w - 10, 25);
        for (let x = 7, i = 0; x < w - 12; i++) {
          const bw = 4 + chance(seed, i, row) * 6;
          const bh = 14 + chance(seed, i, row + 4) * 9;
          const kind = chance(seed, i, row + 9);
          if (kind > 0.93) {
            x += 9;
            continue;
          }
          const colour = ['#6b2f2a', '#3b4a55', '#75603a', '#454a36', '#5a4452', '#8a7a5c'][Math.floor(kind * 6.4) % 6]!;
          box(c, x, y + 25 - bh, bw, bh, 0.8, fade(c, x, 0, x + bw, 0, tone(colour, 0.15), tone(colour, -0.25)));
          if (bw > 7) c.fillStyle = 'rgba(205,170,95,0.5)', c.fillRect(x + 1.5, y + 29 - bh, bw - 3, 1.4);
          x += bw + 0.8;
        }
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.fillRect(5, y, w - 10, 5);
      }
      c.fillStyle = 'rgba(10,5,5,0.3)';
      c.fillRect(0, h - 6, w, 6);
    });
  },

  dresser(c, b, seed) {
    block(c, { ...b, tall: 96 }, '#4d392a', '#5f4937', (_, w) => {
      for (let row = 0; row < 3; row++) {
        const y = 6 + row * 29;
        c.fillStyle = '#1b1413';
        c.fillRect(5, y, w - 10, 25);
        for (let x = 15, i = 0; x < w - 12; i++, x += 19) {
          const kind = chance(seed, i, row);
          const glaze = ['#a9a294', '#7f8b93', '#94704c', '#8a8f72'][Math.floor(chance(seed, i, row + 5) * 4)]!;
          if (kind < 0.35) {
            oval(c, x, y + 14, 8.5, 9.5, fade(c, x - 8, 0, x + 8, 0, tone(glaze, 0.2), tone(glaze, -0.25)));
            oval(c, x, y + 14, 5.4, 6.2, tone(glaze, -0.12));
          } else if (kind < 0.88) {
            box(c, x - 6, y + 9, 12, 16, 3, rounded(c, x, 7, glaze));
            box(c, x - 4.5, y + 6, 9, 4, 1.5, '#6b4f39');
          }
        }
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.fillRect(5, y, w - 10, 5);
      }
    });
  },

  clock(c, b) {
    block(c, { ...b, tall: 108 }, '#51301f', '#5f3b28', (_, w, h) => {
      box(c, 7, 46, w - 14, h - 60, 1, '#1b1213');
      line(c, [w / 2, 48, w / 2 + 3, 78], '#a98d4a', 1.6);
      oval(c, w / 2 + 3, 81, 5, 5, '#c9a957');
      oval(c, w / 2, 23, 15, 15, '#a98d4a');
      oval(c, w / 2, 23, 12.5, 12.5, '#ddd4b8');
      for (let i = 0; i < 12; i++) oval(c, w / 2 + Math.sin(i * 0.5236) * 10, 23 - Math.cos(i * 0.5236) * 10, 0.8, 0.8, '#2a2023');
      line(c, [w / 2, 23, w / 2 - 4, 16], '#2a2023', 1.6);
      line(c, [w / 2, 23, w / 2 + 1, 13], '#2a2023', 1.1);
    });
  },

  range(c, b, seed) {
    block(c, { ...b, tall: 42 }, IRON, '#4a494f', (_, w, h) => {
      for (let i = 0; i * 62 < w - 50; i++) {
        const x = 8 + i * 62;
        box(c, x, 5, 52, h - 9, 2, '#29282d');
        if (i % 2 === 0) {
          box(c, x + 8, 11, 36, 16, 2, fade(c, 0, 11, 0, 27, '#ffb24d', '#d65a22'));
          for (let g = 0; g < 5; g++) line(c, [x + 12 + g * 7, 11, x + 12 + g * 7, 27], '#1d1b1f', 2.4);
        } else {
          line(c, [x + 14, 13, x + 38, 13], '#8b8a90', 2.4);
        }
      }
    }, (_, w, h) => grain(c, -w / 2, -h / 2, w, h, seed, 1));
    pot(c, -b.w * 0.33, -44, 17, '#8a7b52');
    pot(c, -b.w * 0.08, -42, 13, '#6f3b2c');
    pot(c, b.w * 0.3, -45, 19, '#7d8a5b');
    // Steam.
    for (let i = 0; i < 9; i++) {
      c.globalAlpha = 0.06;
      oval(c, -b.w * 0.33 + (chance(i) - 0.5) * 24, -62 - i * 4, 9 + i, 7 + i * 0.6, '#ffffff');
      oval(c, b.w * 0.3 + (chance(i, 1) - 0.5) * 24, -66 - i * 4, 9 + i, 7 + i * 0.6, '#ffffff');
    }
    c.globalAlpha = 1;
  },

  sacks(c, _b, seed) {
    for (const [x, y, k] of [[-14, -4, 0.95], [17, -8, 0.85], [2, 10, 1]] as const) {
      const colour = chance(seed, x) > 0.5 ? '#9b8359' : '#8a7550';
      blob(c, [[x - 19 * k, y + 5], [x - 21 * k, y - 18], [x - 9 * k, y - 36 * k], [x + 8 * k, y - 37 * k], [x + 21 * k, y - 18], [x + 19 * k, y + 6], [x, y + 10]],
        rounded(c, x, 21 * k, colour));
      blob(c, [[x - 7, y - 32 * k], [x - 12, y - 44 * k], [x, y - 41 * k], [x + 11, y - 45 * k], [x + 6, y - 31 * k]], tone(colour, 0.08));
      line(c, [x - 7, y - 32 * k, x + 7, y - 32 * k], '#4c3a24', 2.2);
      curve(c, [x - 9, y - 23], [x - 6, y - 10], [x - 10, y], 'rgba(40,26,14,0.3)', 2);
    }
  },

  cauldron(c, _b, _seed, r) {
    for (const x of [-r * 0.6, r * 0.6]) line(c, [x, -8, x * 1.2, 10], '#1f1d21', 5);
    c.save();
    c.translate(0, -4);
    drum(c, r * 0.95, 0.62, 34, '#38363b', 7);
    oval(c, 0, -34, r * 1.02, r * 0.64, '#56545b');
    oval(c, 0, -33, r * 0.86, r * 0.51, '#8f8767');
    for (const [x, y] of [[-9, -36], [7, -31], [13, -37]] as const) oval(c, x, y, 3.4, 2.2, '#b0a883');
    line(c, [9, -34, 25, -64], '#8f8d92', 3.4);
    c.restore();
  },

  tub(c, _b, _seed, r) {
    drum(c, r * 0.98, 0.66, 25, '#7b5d40', 2);
    for (let i = -5; i <= 5; i++) line(c, [i * 6.3, -20 + 23 * Math.sqrt(1 - (i / 5.7) ** 2), i * 6.1, 21 * Math.sqrt(1 - (i / 5.7) ** 2)], 'rgba(20,10,6,0.4)', 1.1);
    oval(c, 0, -25, r, r * 0.68, '#96765a');
    oval(c, 0, -24, r * 0.88, r * 0.57, fade(c, -r, -40, r, -10, '#7e9aa4', '#4c636f'));
    for (let i = 0; i < 26; i++) oval(c, (chance(i) - 0.5) * r * 1.35, -24 + (chance(i, 1) - 0.5) * r * 0.75, 3 + chance(i, 2) * 5, 2.4 + chance(i, 3) * 3.4, `rgba(236,242,244,${0.35 + chance(i, 4) * 0.45})`);
    c.save();
    c.translate(11, -30);
    c.rotate(0.3);
    box(c, -10, -23, 20, 32, 2, '#8a6b4a');
    for (let i = 0; i < 6; i++) line(c, [-7, -17 + i * 4, 7, -17 + i * 4], '#a9b2b6', 1.8);
    c.restore();
  },

  sheet(c, b, seed) {
    const { w } = b;
    c.save();
    c.transform(Math.cos(b.angle), Math.sin(b.angle), 0, 1, 0, 0);
    for (const x of [-w / 2, w / 2]) line(c, [x, 2, x, -84], '#57402f', 5);
    curve(c, [-w / 2, -82], [0, -74], [w / 2, -82], '#a79a7c', 2);
    let x = -w / 2 + 8;
    for (let i = 0; x < w / 2 - 30; i++) {
      const cw = Math.min(56 + chance(seed, i) * 48, w / 2 - 8 - x);
      const colour = ['#c9c3b3', '#b4b8b9', '#c2b8a0', '#a9adb5'][Math.floor(chance(seed, i, 1) * 4)]!;
      const long = 64 + chance(seed, i, 2) * 12;
      c.beginPath();
      c.moveTo(x, -79);
      c.lineTo(x + cw, -78);
      c.lineTo(x + cw + 1, -79 + long);
      for (let k = 4; k >= 0; k--) c.quadraticCurveTo(x + (cw * (k + 0.5)) / 5 + 5, -79 + long + (k % 2 ? 6 : -3), x + (cw * k) / 5, -79 + long);
      c.closePath();
      c.fillStyle = fade(c, x, 0, x + cw, 0, tone(colour, 0.12), tone(colour, -0.1), tone(colour, 0.06), tone(colour, -0.22));
      c.fill();
      for (let f = 1; f < 5; f++) curve(c, [x + (cw * f) / 5, -74], [x + (cw * f) / 5 + 4, -45], [x + (cw * f) / 5, -84 + long], 'rgba(50,46,62,0.16)', 4);
      for (const p of [x + 5, x + cw - 6]) box(c, p, -86, 3, 10, 1, '#8a6b4a');
      x += cw + 3;
    }
    c.restore();
  },

  crate(c, b, seed) {
    block(c, { ...b, tall: 42 }, '#6a4c33', '#8a6848', (_, w, h) => {
      planks(c, 0, 0, w, h, 4, seed);
      for (const x of [0, w - 7]) box(c, x, 0, 7, h, 0.5, 'rgba(45,28,18,0.55)');
      line(c, [9, h - 5, w - 9, 5], 'rgba(50,31,20,0.6)', 5);
    }, (_, w, h) => {
      planks(c, -w / 2, -h / 2, w, h, 4, seed + 1);
      if (chance(seed) > 0.5) {
        c.fillStyle = 'rgba(30,18,14,0.6)';
        c.font = 'bold 10px Georgia, serif';
        c.textAlign = 'center';
        c.fillText('TURNIPS', 0, 4);
      }
    });
  },

  woodpile(c, b, seed) {
    block(c, { ...b, tall: 40 }, '#2b1f19', '#4a372a', (_, w, h) => {
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < w / 12.5 - 0.6; i++) {
          const x = 7 + i * 12.5 + (row % 2) * 5;
          const y = h - 6 - row * 11;
          const r = 5.4 + chance(seed, i, row) * 1.4;
          oval(c, x, y, r + 0.9, r + 0.9, '#35261d');
          oval(c, x, y, r, r, `hsl(30 ${26 + chance(seed, i, row + 3) * 12}% ${42 + chance(seed, i, row + 5) * 14}%)`);
          c.beginPath();
          c.arc(x, y, r * 0.5, 0, 7);
          c.strokeStyle = 'rgba(70,42,24,0.6)';
          c.lineWidth = 0.9;
          c.stroke();
        }
      }
    }, (_, w, h) => {
      for (let i = 0; i < w / 12; i++) box(c, -w / 2 + i * 12, -h / 2, 11, h, 5, fade(c, -w / 2 + i * 12, 0, -w / 2 + i * 12 + 11, 0, '#6b5341', '#3f2f25'));
    });
  },

  well(c, _b, seed, r) {
    const squash = 0.86;
    const tall = 30;
    drum(c, r, squash, tall, '#7d7a78');
    // Courses of stone, following the curve.
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 13; i++) {
        const a0 = ((i + (row % 2) / 2) / 13) * Math.PI;
        const a1 = a0 + Math.PI / 13 - 0.03;
        if (a1 > Math.PI) continue;
        const y0 = -tall + row * 10 + 1;
        const at = (a: number, y: number): Point => [Math.cos(a) * r, Math.sin(a) * r * squash + y];
        poly(c, [at(a0, y0), at((a0 + a1) / 2, y0), at(a1, y0), at(a1, y0 + 8.6), at((a0 + a1) / 2, y0 + 8.6), at(a0, y0 + 8.6)],
          `hsl(30 5% ${33 + chance(seed, i, row) * 14 - (a0 < 1 ? 11 : 0) + (a0 > 2 ? 3 : 0)}%)`);
      }
    }
    // The rim: a true ring of stones around a deep dark hole.
    oval(c, 0, -tall, r, r * squash, '#4c4a4b');
    for (let i = 0; i < 18; i++) {
      const a0 = (i / 18) * Math.PI * 2;
      const a1 = a0 + (Math.PI * 2) / 18 - 0.035;
      c.beginPath();
      c.ellipse(0, -tall, r, r * squash, 0, a0, a1);
      c.ellipse(0, -tall, r * 0.72, r * 0.72 * squash, 0, a1, a0, true);
      c.closePath();
      c.fillStyle = `hsl(32 6% ${46 + chance(seed, i, 7) * 14}%)`;
      c.fill();
    }
    const hole = c.createRadialGradient(0, -tall + 14, 4, 0, -tall, r * 0.72);
    hole.addColorStop(0, '#26354a');
    hole.addColorStop(0.55, '#0d0f16');
    hole.addColorStop(1, '#1f1c1f');
    oval(c, 0, -tall, r * 0.71, r * 0.71 * squash, '#0d0f16');
    c.save();
    c.translate(0, -tall);
    c.scale(1, squash);
    c.translate(0, tall);
    c.beginPath();
    c.arc(0, -tall, r * 0.7, 0, Math.PI * 2);
    c.fillStyle = hole;
    c.fill();
    c.restore();
    // Windlass across the top.
    for (const x of [-r * 0.86, r * 0.86]) box(c, x - 4, -tall - 48, 8, 52, 1, fade(c, x - 4, 0, x + 4, 0, '#6b4f39', '#3a2a20'));
    box(c, -r * 0.92, -tall - 46, r * 1.84, 9, 4, fade(c, 0, -tall - 46, 0, -tall - 37, '#80614a', '#443126'));
    for (let i = 0; i < 6; i++) line(c, [-8 + i * 3.2, -tall - 46, -9 + i * 3.2, -tall - 37], '#b3a27c', 2.2);
    line(c, [0, -tall - 37, 0, -tall - 6], '#b3a27c', 2);
    line(c, [r * 0.92, -tall - 41, r * 1.08, -tall - 41, r * 1.08, -tall - 28], '#4a494f', 3.4);
    c.save();
    c.translate(0, -tall + 10);
    drum(c, 10, 0.5, 14, '#6f5038', 1);
    oval(c, 0, -14, 10.5, 5, '#231913');
    c.restore();
  },

  cart(c, b, seed) {
    const { w, h, angle } = b;
    const wheel = (x: number, y: number): void => {
      c.save();
      c.transform(Math.cos(angle), Math.sin(angle), 0, 1, 0, 0);
      c.translate(x, y);
      c.beginPath();
      c.arc(0, 0, 23, 0, 7);
      c.strokeStyle = '#2b2528';
      c.lineWidth = 5.5;
      c.stroke();
      c.strokeStyle = '#6b4f39';
      c.lineWidth = 2.6;
      c.stroke();
      for (let i = 0; i < 5; i++) line(c, [Math.cos(i * 0.628) * 21, Math.sin(i * 0.628) * 21, -Math.cos(i * 0.628) * 21, -Math.sin(i * 0.628) * 21], '#5c4431', 2.6);
      oval(c, 0, 0, 5, 5, '#3a2c24');
      c.restore();
    };
    wheel(-w * 0.27, -h / 2 - 12);
    c.save();
    c.rotate(angle);
    for (const y of [-h * 0.3, h * 0.3]) line(c, [w / 2 - 10, y - 26, w / 2 + 22, y - 10], '#5c4431', 5);
    c.restore();
    block(c, { ...b, tall: 32, lift: 20 }, '#4a5148', '#2a211c', (_, fw, fh) => planks(c, 0, 0, fw, fh, 3, seed), (_, tw, th) => {
      box(c, -tw / 2 + 5, -th / 2 + 5, tw - 10, th - 10, 2, '#1b1517');
      // Straw and a few cabbages.
      for (let i = 0; i < 150; i++) {
        const x = (chance(seed, i) - 0.5) * (tw - 26);
        const y = (chance(seed, i, 1) - 0.5) * (th - 20);
        line(c, [x, y, x + (chance(seed, i, 2) - 0.5) * 20, y + (chance(seed, i, 3) - 0.5) * 10], `hsl(42 32% ${32 + chance(seed, i, 4) * 22}%)`, 1.5);
      }
      for (let i = 0; i < 5; i++) {
        const x = (chance(seed, i, 6) - 0.5) * (tw - 50);
        const y = (chance(seed, i, 7) - 0.5) * (th - 34);
        oval(c, x, y, 10, 9, fade(c, x - 9, y - 9, x + 9, y + 9, '#8fa06a', '#4a5b3a'));
        curve(c, [x - 6, y + 3], [x, y - 8], [x + 6, y + 2], 'rgba(220,230,180,0.35)', 1.4);
      }
    });
    wheel(-w * 0.27, h / 2 - 18);
    wheel(w * 0.27, h / 2 - 18);
  },

  tree(c, _b, seed) {
    const branch = (x: number, y: number, angle: number, length: number, width: number, depth: number, n: number): void => {
      const ex = x + Math.cos(angle) * length;
      const ey = y + Math.sin(angle) * length;
      const bend = (chance(seed, n, 5) - 0.5) * length * 0.35;
      curve(c, [x, y], [(x + ex) / 2 + bend, (y + ey) / 2], [ex, ey], ['#3a302b', '#362d29', '#322a27', '#2e2725', '#2b2523'][depth]!, width);
      if (width > 2.5) curve(c, [x - width * 0.22, y], [(x + ex) / 2 + bend - width * 0.22, (y + ey) / 2], [ex, ey], 'rgba(200,185,165,0.22)', width * 0.3);
      if (depth === 4) {
        for (let i = 0; i < 2; i++) if (chance(seed, n, i + 20) > 0.45) oval(c, ex + i * 5 - 2, ey + i * 4, 4, 2.4, ['#8a5a2c', '#7a6a34', '#94692f'][n % 3]!, chance(seed, n, i) * 3);
        return;
      }
      const forks = depth === 0 ? 4 : 3;
      for (let i = 0; i < forks; i++) {
        branch(ex, ey, angle + (i - (forks - 1) / 2) * 0.55 + (chance(seed, n, i) - 0.5) * 0.45, length * (0.58 + chance(seed, n, i + 9) * 0.24), width * 0.58, depth + 1, n * 4 + i + 1);
      }
    };
    blob(c, [[-22, 6], [-11, -10], [-9, -40], [9, -40], [11, -10], [24, 7], [8, 4], [0, 10], [-9, 4]], rounded(c, 0, 13, '#40352f'));
    branch(0, -30, -Math.PI / 2 + (chance(seed) - 0.5) * 0.2, 56, 18, 0, 1);
    for (let i = 0; i < 4; i++) curve(c, [-6 + i * 4, 0], [-8 + i * 5, -30], [-5 + i * 3, -60], 'rgba(20,14,14,0.35)', 1.4);
  },

  lamp(c) {
    drum(c, 9, 0.5, 9, '#29282d');
    box(c, -3, -132, 6, 126, 2, fade(c, -3, 0, 3, 0, '#4c4b52', '#1d1c20'));
    oval(c, 0, -46, 5.5, 3.6, '#36353b');
    line(c, [-12, -128, 12, -128], '#2d2c32', 3.4);
    poly(c, [[-8, -134], [8, -134], [13, -160], [-13, -160]], fade(c, 0, -160, 0, -134, '#ffe6a3', '#ffc35a'));
    oval(c, 0, -146, 4, 8, '#fffbe6');
    for (const k of [-1, 0, 1]) line(c, [k * 8, -134, k * 13, -160], '#232227', 2);
    poly(c, [[-16, -159], [16, -159], [6, -172], [-6, -172]], '#2b2a30');
    oval(c, 0, -174, 3, 4, '#2b2a30');
  },

  bell(c) {
    drum(c, 17, 0.6, 6, DARK_WOOD);
    box(c, -4, -84, 8, 82, 1, fade(c, -4, 0, 4, 0, '#72543e', '#38281f'));
    line(c, [0, -80, 27, -80], '#4a4850', 5);
    curve(c, [2, -62], [12, -66], [18, -79], '#4a4850', 3);
    c.beginPath();
    c.moveTo(11, -46);
    c.quadraticCurveTo(17, -51, 17, -62);
    c.quadraticCurveTo(18, -74, 25, -74);
    c.quadraticCurveTo(32, -74, 33, -62);
    c.quadraticCurveTo(33, -51, 39, -46);
    c.closePath();
    c.fillStyle = fade(c, 12, 0, 39, 0, '#8d6b2d', '#e8c878', '#b18a3f', '#5e4419');
    c.fill();
    oval(c, 25, -46, 14, 3.6, '#5e4419');
    oval(c, 25, -43, 3.4, 3.4, '#33261a');
    curve(c, [25, -42], [28, -30], [24, -20], '#c2b389', 2);
  },

  keyhook(c) {
    box(c, -19, -46, 38, 30, 2, 'rgba(8,5,10,0.4)');
    box(c, -20, -48, 38, 30, 2, fade(c, 0, -48, 0, -18, '#6b4c36', '#453023'));
    oval(c, -1, -42, 2, 2, '#a98d4a');
  },

  rug(c, b, seed) {
    const { w, h } = b;
    c.save();
    c.rotate(0.03);
    for (let i = 0; i < h / 4; i++) for (const x of [-w / 2, w / 2]) line(c, [x, -h / 2 + i * 4 + 2, x + Math.sign(x) * 7, -h / 2 + i * 4 + 1 + chance(seed, i) * 3], '#a3936c', 1.2);
    box(c, -w / 2, -h / 2, w, h, 3, '#5d2a2a');
    box(c, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 2, '#8d6f45');
    box(c, -w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 2, '#4b2428');
    for (let i = 0; i < 6; i++) {
      const x = -w / 2 + 34 + (i * (w - 68)) / 5;
      poly(c, [[x, -24], [x + 14, 0], [x, 24], [x - 14, 0]], i % 2 ? '#79603c' : '#33434a');
      poly(c, [[x, -11], [x + 6, 0], [x, 11], [x - 6, 0]], '#5d2a2a');
    }
    grain(c, -w / 2, -h / 2, w, h, seed, 4);
    c.restore();
  },

  bucket(c) {
    drum(c, 11, 0.55, 19, '#77757a', -1);
    oval(c, 0, -19, 12, 6.4, '#98969c');
    oval(c, 0, -18.5, 10, 5, '#2f3a44');
    curve(c, [-12, -19], [-2, -2], [12, -18], '#4b4a50', 1.8);
  },
};
