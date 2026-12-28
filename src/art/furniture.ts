import type { PropKind } from '../sim/props.ts';
import { ITEMS } from './items.ts';
import { type Look, drawSleepingHead } from './people.ts';
import { type Block, type Ctx, TILE as T, blob, block, box, chance, curve, drum, fade, grain, line, oval, poly, rounded, tone } from './shapes.ts';

/** The furniture of Larkspur House. Everything else is in props.ts. */
export type HouseProp = Extract<PropKind, 'cot' | 'churn' | 'crock' | 'coalheap' | 'fireplace' | 'brass' | 'banquet' | 'curtain' | 'sofa' | 'piano' | 'plant' | 'fourposter' | 'teatray' | 'doormat' | 'mirror' | 'spectacles' | 'partition'>;

export const HOUSE_TALL: Record<HouseProp, number> = {
  cot: 80, churn: 80, crock: 60, coalheap: 60, fireplace: 125, brass: 80, banquet: 90, curtain: 130, sofa: 90, piano: 90, plant: 110, fourposter: 150, teatray: 90, doormat: 20, mirror: 135, spectacles: 20, partition: 60,
};

const MAHOGANY = '#5a2f22';
const GOLD = '#c9a557';

function hearth(c: Ctx, b: Block, lit: boolean): void {
  const { w } = b;
  block(c, { ...b, tall: 74 }, '#b9b2a6', '#d5cfc4', (_, fw, h) => {
    for (const x of [4, fw - 18]) {
      box(c, x, 8, 14, h - 8, 1, fade(c, x, 0, x + 14, 0, '#dcd6ca', '#a69f93'));
      line(c, [x + 5, 14, x + 5, h - 4], 'rgba(60,50,50,0.25)', 1.4);
    }
    box(c, 21, 16, fw - 42, h - 16, 3, '#17120f');
    box(c, 27, 24, fw - 54, h - 24, 2, lit ? fade(c, 0, 24, 0, h, '#5a2114', '#d9662a') : '#0b090a');
    // Coal, and flames once somebody has lit it.
    if (lit) {
      for (const [dx, tall, colour] of [[-15, 24, '#d9542a'], [13, 27, '#d9542a'], [0, 36, '#f08a2c'], [-3, 21, '#ffd97a']] as const) {
        const x = fw / 2 + dx;
        blob(c, [[x - 10, h - 6], [x - 7, h - 6 - tall * 0.5], [x + 2, h - 6 - tall], [x + 8, h - 6 - tall * 0.45], [x + 10, h - 6], [x, h - 2]], colour);
      }
    }
    for (let i = 0; i < 9; i++) oval(c, fw / 2 - 24 + i * 6, h - 7 - (i % 2) * 4, 5.5, 4.4, lit ? (i % 3 ? '#8a2f1c' : '#e07a34') : '#28252a');
    for (let i = 0; i < 7; i++) line(c, [fw / 2 - 26 + i * 8.7, h - 17, fw / 2 - 26 + i * 8.7, h - 2], '#3b3a40', 2.2);
    line(c, [fw / 2 - 29, h - 16, fw / 2 + 29, h - 16], '#4b4a50', 2.6);
  });
  // On the mantelpiece: a clock and two dogs that nobody likes.
  const top = -74 - b.h / 2;
  box(c, -9, top - 16, 18, 20, 3, MAHOGANY);
  oval(c, 0, top - 7, 6, 6, '#e6dec6');
  line(c, [0, top - 7, 0, top - 11], '#2a2023', 1.2);
  line(c, [0, top - 7, 3, top - 6], '#2a2023', 1.2);
  for (const k of [-1, 1]) {
    blob(c, [[k * w * 0.33 - 7, top + 4], [k * w * 0.33 - 5, top - 9], [k * w * 0.33, top - 16], [k * w * 0.33 + 6, top - 8], [k * w * 0.33 + 7, top + 4]], '#e8e2d4');
    oval(c, k * w * 0.33 + k * -1, top - 11, 1, 1, '#2a2023');
  }
}

function urn(c: Ctx, shiny: boolean): void {
  const metal = shiny ? '#d8a83c' : '#75663f';
  drum(c, 13, 0.5, 30, MAHOGANY, -2);
  oval(c, 0, -30, 14, 7, tone(MAHOGANY, 0.2));
  blob(c, [[-6, -32], [-5, -38], [-15, -48], [-13, -62], [0, -66], [13, -62], [15, -48], [5, -38], [6, -32], [0, -30]], rounded(c, 0, 15, metal));
  oval(c, 0, -63, 11, 4.4, tone(metal, 0.2));
  oval(c, 0, -63, 8, 3, tone(metal, -0.6));
  for (const k of [-1, 1]) curve(c, [k * 13, -58], [k * 23, -54], [k * 12, -45], tone(metal, -0.15), 2.6);
  if (!shiny) {
    for (let i = 0; i < 9; i++) oval(c, (chance(i, 1) - 0.5) * 20, -40 - chance(i, 2) * 20, 3, 2, 'rgba(52,60,46,0.4)');
    return;
  }
  curve(c, [-9, -59], [-11, -50], [-6, -42], 'rgba(255,250,220,0.85)', 2.6);
  for (const [x, y, r] of [[9, -68, 6], [-15, -45, 4]] as const) {
    line(c, [x - r, y, x + r, y], '#fff8dc', 1.4);
    line(c, [x, y - r, x, y + r], '#fff8dc', 1.4);
  }
}

function banquet(c: Ctx, b: Block, seed: number, set: boolean): void {
  block(c, { ...b, w: b.w - 16, h: b.h - 14, tall: 34 }, '#1f1310', '#1f1310', (_, w) => {
    for (const x of [6, w / 2 - 6, w - 18]) box(c, x, 0, 12, 36, 2, fade(c, x, 0, x + 12, 0, '#6d3b2c', '#35190f'));
  });
  block(c, { ...b, tall: 11, lift: 32 }, '#d9d3c4', '#efeae0', (_, w, h) => {
    // The hem of a cloth nobody under four feet tall may touch.
    const scallops = Math.round(w / 26);
    for (let i = 0; i < scallops; i++) curve(c, [(i * w) / scallops, h - 2], [((i + 0.5) * w) / scallops, h + 3], [((i + 1) * w) / scallops, h - 2], '#c2bba9', 2);
  }, (_, w, h) => {
    grain(c, -w / 2, -h / 2, w, h, seed, 0.5);
    box(c, -w / 2, -11, w, 22, 0, 'rgba(142,40,48,0.75)');
    for (const x of [-w * 0.27, 0, w * 0.27]) {
      oval(c, x, 0, 9, 5, GOLD);
      for (const k of [-6, 0, 6]) {
        box(c, x + k - 1.5, -20, 3, 18, 1, '#f1ead6');
        if (set) oval(c, x + k, -23, 1.7, 3.6, '#ffc864');
      }
    }
    if (!set) return;
    for (const y of [-h * 0.33, h * 0.33]) {
      for (let i = 0; i < 6; i++) {
        const x = -w / 2 + 38 + (i * (w - 76)) / 5;
        oval(c, x, y, 13, 8, '#fbf8f0');
        oval(c, x, y, 9, 5.4, '#e2dccd');
        line(c, [x - 18, y - 5, x - 18, y + 6], '#a9a9b2', 1.8);
        line(c, [x + 17, y - 3, x + 17, y + 6], '#a9a9b2', 1.4);
        oval(c, x + 17, y - 4, 1.8, 2.6, '#a9a9b2');
        line(c, [x + 22, y - 5, x + 22, y + 6], '#a9a9b2', 1.8);
        oval(c, x + 22, y - 10, 3, 3, 'rgba(170,200,215,0.9)');
      }
    }
  });
}

function teaTable(c: Ctx, b: Block, seed: number, tray: boolean): void {
  block(c, { ...b, w: b.w - 10, h: b.h - 8, tall: 30 }, '#4a2c20', '#4a2c20');
  block(c, { ...b, tall: 5, lift: 29 }, '#6d3b2c', '#80503a', undefined, (_, w, h) => grain(c, -w / 2, -h / 2, w, h, seed, 1));
  if (!tray) return;
  c.save();
  c.translate(0, -34);
  c.scale(0.44, 0.44);
  teaThings(c);
  c.restore();
}

/** A silver tray with everything on it, its middle at the origin. */
export function teaThings(c: Ctx): void {
  oval(c, 0, 2, 62, 11, '#7d7e88');
  oval(c, 0, -1, 62, 10, fade(c, -60, 0, 60, 0, '#eeeef2', '#a9aab4', '#dcdce2'));
  for (const k of [-1, 1]) curve(c, [k * 58, -3], [k * 74, -9], [k * 62, 3], '#b4b5bd', 4);
  // The pot.
  curve(c, [16, -20], [34, -22], [36, -42], '#e9e4f0', 7);
  curve(c, [-14, -38], [-34, -34], [-15, -14], '#d5cfe0', 5);
  oval(c, 0, -23, 21, 20, fade(c, -20, -40, 20, 0, '#ffffff', '#cfc8da'));
  oval(c, 0, -42, 10, 3.6, '#d5cfe0');
  oval(c, 0, -47, 3.4, 3.4, '#a8434c');
  for (const [x, y] of [[-8, -24], [5, -18], [6, -30]] as const) {
    oval(c, x, y, 3.6, 3.6, '#a8434c');
    oval(c, x + 5, y + 3, 3, 1.6, '#6d7f45', 0.5);
  }
  for (const x of [-42, 45]) {
    oval(c, x, -4, 12, 3.6, '#e4dfec');
    c.beginPath();
    c.moveTo(x - 8, -16);
    c.quadraticCurveTo(x - 7, -4, x, -4);
    c.quadraticCurveTo(x + 7, -4, x + 8, -16);
    c.closePath();
    c.fillStyle = '#fbf9ff';
    c.fill();
    oval(c, x, -16, 8, 2.4, '#8a5a34');
  }
}

/** How these look once Oliver has seen to them. */
export const SEEN_TO: Partial<Record<PropKind, (c: Ctx, b: Block, seed: number) => void>> = {
  fireplace: (c, b) => hearth(c, b, true),
  brass: (c) => urn(c, true),
  banquet: (c, b, seed) => banquet(c, b, seed, true),
  teatray: (c, b, seed) => teaTable(c, b, seed, false),
};

export const HOUSE_PAINT: Record<HouseProp, (c: Ctx, b: Block, seed: number, r: number) => void> = {
  fireplace: (c, b) => hearth(c, b, false),
  brass: (c) => urn(c, false),
  banquet: (c, b, seed) => banquet(c, b, seed, false),
  teatray: (c, b, seed) => teaTable(c, b, seed, true),

  doormat(c, b, seed) {
    c.rotate(b.angle);
    box(c, -b.w / 2, -b.h / 2, b.w, b.h, 2, '#7a6038');
    grain(c, -b.w / 2, -b.h / 2, b.w, b.h, seed, 6);
    c.strokeStyle = '#4a3a22';
    c.lineWidth = 2;
    c.strokeRect(-b.w / 2 + 4, -b.h / 2 + 4, b.w - 8, b.h - 8);
    c.fillStyle = '#3a2c1a';
    c.font = 'bold 13px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('Wipe them', 0, 4.5);
  },

  mirror(c, b) {
    for (const x of [-b.w / 2 + 6, b.w / 2 - 6]) box(c, x - 3, -100, 6, 106, 2, fade(c, x - 3, 0, x + 3, 0, tone(MAHOGANY, 0.3), tone(MAHOGANY, -0.3)));
    oval(c, 0, -64, 22, 50, GOLD);
    oval(c, 0, -64, 18, 45, fade(c, -16, -105, 16, -20, '#dfe8ee', '#8fa3b2', '#c5d2da'));
    line(c, [-8, -84, 4, -100], 'rgba(255,255,255,0.8)', 3);
    line(c, [-9, -72, 8, -94], 'rgba(255,255,255,0.5)', 2);
    line(c, [-b.w / 2 + 2, 2, b.w / 2 - 2, 2], tone(MAHOGANY, 0.1), 6);
  },

  spectacles(c, b) {
    c.rotate(b.angle);
    c.translate(-20, -20);
    ITEMS.spectacles!(c);
  },

  /** A thin wall with its top cut away, to match the thick ones. */
  partition(c, b) {
    block(c, { ...b, tall: 42 }, '#8a8c76', '#3a333b', (_, w, h) => {
      if (w < 20) return;
      box(c, 0, h * 0.62, w, h * 0.38, 0, fade(c, 0, h * 0.62, 0, h, '#594536', '#3d2e26'));
      box(c, 0, h * 0.6, w, 2.4, 0, '#735a45');
    });
  },

  cot(c, b, seed) {
    block(c, { ...b, tall: 15 }, '#2a1d17', '#2a1d17');
    block(c, { ...b, tall: 9, lift: 14 }, '#6f5038', '#b9b09a', undefined, (_, w, h) => {
      blob(c, [[-w * 0.38, -h * 0.46], [0, -h * 0.48], [w * 0.38, -h * 0.46], [w * 0.38, -h * 0.3], [0, -h * 0.28], [-w * 0.38, -h * 0.3]], '#ece6d8');
      box(c, -w / 2, -h * 0.2, w, h * 0.7, 3, '#4c6a6b');
      // A patchwork quilt, his very own.
      const patches = ['#8a4038', '#c9a45c', '#4c6a6b', '#7a5f86', '#6d7f45', '#b9b09a'];
      for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) box(c, -w / 2 + 2 + (x * (w - 4)) / 4, -h * 0.19 + (y * h * 0.67) / 6, (w - 4) / 4 - 1, (h * 0.67) / 6 - 1, 1, patches[Math.floor(chance(seed, x, y) * 6)]!);
      box(c, -w / 2, -h * 0.24, w, 10, 3, '#ece6d8');
    });
    for (const x of [-b.w / 2 + 3, b.w / 2 - 3]) line(c, [x, -b.h / 2, x, -b.h / 2 - 34], '#6f5038', 5);
    line(c, [-b.w / 2 + 3, -b.h / 2 - 30, b.w / 2 - 3, -b.h / 2 - 30], '#80603f', 6);
  },

  churn(c, _b, _seed, r) {
    drum(c, r * 0.85, 0.55, 42, '#9a9aa2', -1);
    drum(c, r * 0.85, 0.55, 8, '#77757c');
    c.save();
    c.translate(0, -40);
    drum(c, r * 0.5, 0.5, 12, '#a9a9b0');
    oval(c, 0, -12, r * 0.66, r * 0.32, '#c4c4ca');
    oval(c, 0, -14, 4, 2.6, '#77757c');
    c.restore();
    for (const k of [-1, 1]) curve(c, [k * r * 0.8, -36], [k * r * 1.25, -31], [k * r * 0.82, -24], '#77757c', 3);
  },

  crock(c, _b, _seed, r) {
    drum(c, r * 0.9, 0.55, 30, '#b99a6b', 4);
    c.beginPath();
    c.ellipse(0, -19, r * 1.04, r * 0.56, 0, 0.1, Math.PI - 0.1);
    c.strokeStyle = '#5b7186';
    c.lineWidth = 3;
    c.stroke();
    oval(c, 0, -30, r * 0.95, r * 0.52, '#d5bb8d');
    oval(c, 0, -29.5, r * 0.76, r * 0.38, '#3b2a1e');
    oval(c, 0, -28, r * 0.6, r * 0.26, '#e9e4d6');
  },

  coalheap(c, _b, seed, r) {
    for (let i = 0; i < 90; i++) {
      const a = chance(seed, i) * Math.PI * 2;
      const d = Math.sqrt(chance(seed, i, 1)) * (1 - i / 130);
      const x = Math.cos(a) * d * r * 1.1;
      const y = Math.sin(a) * d * r * 0.6 - (i / 90) * 32;
      const s = 5 + chance(seed, i, 2) * 5;
      poly(c, [[x - s, y], [x - s * 0.4, y - s * 0.8], [x + s * 0.7, y - s * 0.6], [x + s, y + s * 0.2], [x, y + s * 0.7]], `hsl(250 6% ${10 + chance(seed, i, 3) * 13}%)`);
      line(c, [x - s * 0.4, y - s * 0.7, x + s * 0.5, y - s * 0.5], 'rgba(210,215,235,0.25)', 1.2);
    }
    line(c, [r * 0.5, -10, r * 1.05, -50], '#8a6b4a', 3.4);
  },

  curtain(c, b) {
    const { w } = b;
    line(c, [-w / 2 - 8, -104, w / 2 + 8, -104], GOLD, 4);
    for (const x of [-w / 2 - 9, w / 2 + 9]) oval(c, x, -104, 5, 5, GOLD);
    for (let i = 0; i < 8; i++) {
      const x = -w / 2 + (i * w) / 8;
      box(c, x, -102, w / 8 + 1, 108 - (i % 2) * 3, 3, fade(c, x, 0, x + w / 8, 0, '#8e2f3a', '#a8434c', '#54151f'));
    }
    line(c, [-w / 2 + 1, 0, w / 2 - 1, 0], GOLD, 2.4);
  },

  sofa(c, b) {
    const [plush, side, top] = ['#3f6156', '#324e45', '#4f7167'];
    const { w, h, angle } = b;
    block(c, { ...b, tall: 24 }, side, top);
    // Its back is to the wall, and there is just room behind for somebody small.
    block(c, { w, h: h * 0.3, angle, tall: 52 }, plush, top, (_, fw) => {
      for (let i = 0; i < 9; i++) oval(c, 14 + (i * (fw - 28)) / 8, 16 + (i % 2) * 10, 1.8, 1.8, '#223a33');
      line(c, [0, 1, fw, 1], GOLD, 2);
    });
    for (const k of [-1, 1]) {
      const x = k * (w / 2 - 9) * Math.cos(angle);
      box(c, x - 10, -38 + k * Math.sin(angle) * w / 2, 20, 48, 9, rounded(c, x, 12, plush));
    }
    for (const [x, colour] of [[-w * 0.25, '#a8434c'], [w * 0.24, GOLD]] as const) blob(c, [[x - 13, -14], [x - 11, -36], [x, -33], [x + 12, -37], [x + 13, -14], [x, -17]], colour);
  },

  piano(c, b, seed) {
    block(c, { ...b, tall: 48 }, '#1e1719', '#2c2224', (_, w) => {
      box(c, 8, 26, w - 16, 10, 1, '#efe9da');
      for (let x = 12; x < w - 12; x += 6) line(c, [x, 26, x, 36], 'rgba(40,30,30,0.6)', 0.9);
      for (let x = 14; x < w - 14; x += 6) if (chance(seed, x) > 0.35) box(c, x, 26, 3, 6, 0, '#17120f');
    }, (_, w, h) => {
      box(c, -w * 0.2, -h * 0.3, 34, 24, 1, '#efe9da');
      for (let i = 0; i < 4; i++) line(c, [-w * 0.2 + 4, -h * 0.3 + 5 + i * 5, -w * 0.2 + 30, -h * 0.3 + 5 + i * 5], '#5a5050', 0.9);
      curve(c, [-w / 2 + 8, -h / 2 + 6], [0, -h / 2 + 2], [w / 2 - 8, -h / 2 + 6], 'rgba(255,255,255,0.18)', 3);
    });
  },

  plant(c, _b, seed, r) {
    drum(c, r * 0.7, 0.55, 24, '#5b7186', 3);
    oval(c, 0, -24, r * 0.72, r * 0.38, '#2a1e16');
    for (let i = 0; i < 17; i++) {
      const lean = (i / 16 - 0.5) * 2;
      const tall = 58 + chance(seed, i) * 24 - Math.abs(lean) * 18;
      curve(c, [lean * 4, -24], [lean * 14, -26 - tall * 0.8], [lean * 40, -24 - tall * (0.92 - Math.abs(lean) * 0.4)], `hsl(${112 + chance(seed, i, 1) * 26} 28% ${22 + chance(seed, i, 2) * 15}%)`, 6);
    }
  },

  fourposter(c, b) {
    const { w, h } = b;
    const post = (x: number, y: number): void => box(c, x - 4, y - 118, 8, 120, 2, fade(c, x - 4, 0, x + 4, 0, tone(MAHOGANY, 0.3), tone(MAHOGANY, -0.3)));
    for (const x of [-w / 2 + 5, w / 2 - 5]) post(x, -h / 2 + 5);
    box(c, -w / 2 + 6, -h / 2 - 74, w - 12, 76, 3, fade(c, 0, -h / 2 - 74, 0, -h / 2, '#33445f', '#4a5f80'));
    block(c, { ...b, tall: 18 }, '#0f0c11', '#0f0c11');
    block(c, { ...b, w: w - 6, tall: 14, lift: 16 }, '#3c4f6e', '#4a5f80', undefined, () => {
      for (const x of [-w * 0.23, w * 0.23]) box(c, x - w * 0.18, -h * 0.46, w * 0.36, h * 0.18, 8, '#efeae0');
      box(c, -w / 2 + 3, -h * 0.25, w - 6, 16, 3, '#efeae0');
      for (let i = 0; i < 12; i++) oval(c, -w * 0.38 + (i % 4) * w * 0.25, -h * 0.05 + Math.floor(i / 4) * h * 0.17, 5, 5, GOLD);
    });
    for (const x of [-w / 2 + 5, w / 2 - 5]) post(x, h / 2 - 3);
    box(c, -w / 2 - 2, -h / 2 - 122, w + 4, 16, 2, fade(c, 0, -h / 2 - 122, 0, -h / 2 - 106, '#4a5f80', '#2c3b54'));
    for (let x = -w / 2; x < w / 2; x += T / 5) oval(c, x + 6, -h / 2 - 105, 6, 5, '#3c4f6e');
  },
};

/** Somebody tucked up, to go over the top end of a bed `w` by `h` that is `up` off the floor. */
export function tuckIn(c: Ctx, look: Look, w: number, h: number, up: number, blanket: string): void {
  c.save();
  c.translate(0, -up);
  // The hump of them, then the head, then a sheet folded over under the chin.
  oval(c, 2, h * 0.14, w * 0.33, h * 0.3, fade(c, -w * 0.3, 0, w * 0.36, 0, tone(blanket, 0.24), tone(blanket, 0.02), tone(blanket, -0.35)), 0.05);
  c.save();
  c.translate(-1, -h * 0.31);
  c.rotate(-0.12);
  c.scale(1.12, 1.12);
  drawSleepingHead(c, look);
  c.restore();
  blob(c, [[-w * 0.5, -h * 0.2], [-w * 0.2, -h * 0.225], [w * 0.2, -h * 0.215], [w * 0.5, -h * 0.2], [w * 0.5, -h * 0.09], [0, -h * 0.07], [-w * 0.5, -h * 0.09]], fade(c, 0, -h * 0.22, 0, -h * 0.07, '#efeae0', '#b9b2a4'));
  c.restore();
}
