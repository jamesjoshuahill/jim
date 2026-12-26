import type { LevelDef } from '../sim/level.ts';
import type { Ground, Place } from '../sim/place.ts';
import { type Ctx, TILE as T, blob, box, chance, curve, fade, grain, line, oval, tone } from './shapes.ts';

const INDOORS: readonly Ground[] = ['floor', 'flags'];

/** Paints everything that lies flat, and the walls. */
export function paintGround(c: Ctx, level: LevelDef, place: Place): void {
  const W = place.width * T;
  const H = place.height * T;
  c.fillStyle = '#17141a';
  c.fillRect(0, 0, W, H);

  within(c, place, ['floor'], () => paintBoards(c, W, H));
  within(c, place, ['flags'], () => paintSlabs(c, W, H, '#78736c', 46, 9));
  within(c, place, ['yard', 'gate'], () => paintYard(c, place));
  // The street runs straight on through the exit, so paint it by rows there.
  const road = (y: number): boolean => y >= 31 && y <= 33;
  within(c, place, ['pavement', 'exit'], () => paintSlabs(c, W, H, '#6f7078', 74, 2), (y) => !road(y));
  within(c, place, ['road', 'exit'], () => paintRoad(c, place), road);
  paintKerbs(c, place);
  paintWayOut(c, place);
  paintWalls(c, place);
  paintDecorations(c, place);
  for (const sign of level.signs) paintSign(c, sign.text, sign.x * T, sign.y * T + 5);
}

function within(c: Ctx, place: Place, kinds: readonly Ground[], paint: () => void, rows: (y: number) => boolean = () => true): void {
  c.save();
  c.beginPath();
  for (let y = 0; y < place.height; y++) {
    for (let x = 0; x < place.width; x++) if (rows(y) && kinds.includes(place.at(x, y))) c.rect(x * T, y * T, T + 0.5, T + 0.5);
  }
  c.clip();
  paint();
  c.restore();
}

function paintBoards(c: Ctx, W: number, H: number): void {
  c.fillStyle = '#2a1d17';
  c.fillRect(0, 0, W, H);
  for (let row = 0, y = 0; y < H; row++) {
    const h = 15 + chance(row, 1) * 5;
    for (let i = 0, x = -chance(row, 2) * 200; x < W; i++) {
      const w = 150 + chance(row, i, 4) * 230;
      const base = `hsl(${24 + chance(row, i) * 7} ${22 + chance(row, i, 1) * 9}% ${29 + chance(row, i, 2) * 8}%)`;
      box(c, x, y, w - 1.6, h - 1.4, 1, base);
      // Grain, a knot, and the nails.
      for (let g = 0; g < 3; g++) {
        const gy = y + 3 + chance(row, i, g + 5) * (h - 6);
        curve(c, [x + 4, gy], [x + w / 2, gy + chance(row, i, g + 8) * 5 - 2.5], [x + w - 5, gy], 'rgba(28,14,10,0.2)', 0.8);
      }
      if (chance(row, i, 11) > 0.72) oval(c, x + w * chance(row, i, 12), y + h / 2, 5, 2.4, 'rgba(26,12,8,0.45)');
      oval(c, x + 4, y + h / 2, 1, 1, 'rgba(10,8,10,0.7)');
      oval(c, x + w - 6, y + h / 2, 1, 1, 'rgba(10,8,10,0.7)');
      x += w;
    }
    y += h;
  }
  // Worn paler where a thousand boots have gone.
  for (let i = 0; i < 60; i++) {
    oval(c, chance(i, 1) * W, (9 + chance(i, 2) * 3) * T, 70 + chance(i, 3) * 90, 16, 'rgba(205,175,135,0.035)');
  }
}

function paintSlabs(c: Ctx, W: number, H: number, colour: string, size: number, seed: number): void {
  c.fillStyle = tone(colour, -0.62);
  c.fillRect(0, 0, W, H);
  for (let row = 0, y = -10; y < H; row++) {
    const h = size * (0.75 + chance(row, seed) * 0.5);
    for (let i = 0, x = -chance(row, seed, 1) * size; x < W; i++) {
      const w = size * (0.8 + chance(row, i, seed) * 0.95);
      const j = (n: number): number => (chance(row * 7 + i, n, seed) - 0.5) * 5;
      const shade = tone(colour, chance(row, i, seed + 1) * 0.24 - 0.2);
      c.beginPath();
      c.moveTo(x + 5 + j(1), y + 2 + j(2) / 2);
      c.lineTo(x + w - 5 + j(3), y + 2 + j(4) / 2);
      c.quadraticCurveTo(x + w - 1, y + 2, x + w - 2 + j(5) / 3, y + 7);
      c.lineTo(x + w - 2 + j(6) / 2, y + h - 6);
      c.quadraticCurveTo(x + w - 2, y + h - 1, x + w - 8, y + h - 2);
      c.lineTo(x + 6 + j(7), y + h - 2 + j(8) / 3);
      c.quadraticCurveTo(x + 1, y + h - 2, x + 2, y + h - 8);
      c.lineTo(x + 2 + j(9) / 3, y + 7);
      c.closePath();
      c.fillStyle = shade;
      c.fill();
      grain(c, x + 4, y + 4, w - 9, h - 9, row * 31 + i + seed, 1.3);
      line(c, [x + 7, y + 3.5, x + w - 9, y + 3.5], 'rgba(255,250,235,0.1)', 1);
      if (chance(row, i, seed + 5) > 0.88) line(c, [x + w * 0.3, y + 4, x + w * 0.45, y + h * 0.5, x + w * 0.38, y + h - 4], 'rgba(10,8,14,0.4)', 1);
      x += w;
    }
    y += h;
  }
}

function paintYard(c: Ctx, place: Place): void {
  const top = 20 * T;
  const W = place.width * T;
  const H = 9 * T;
  c.fillStyle = '#5a5145';
  c.fillRect(0, top, W, H);
  const at = (i: number, n: number): [number, number] => [chance(i, n) * W, top + chance(i, n, 9) * H];
  // Trodden earth, in patches with no edges to speak of.
  for (let i = 0; i < 420; i++) {
    const [x, y] = at(i, 1);
    c.globalAlpha = 0.1;
    oval(c, x, y, 30 + chance(i, 3) * 95, 14 + chance(i, 4) * 34, ['#3b342e', '#75695a', '#4a4238', '#665c50'][i % 4]!, chance(i, 5));
  }
  c.globalAlpha = 1;
  // Old cobbles showing through, thickest near the building.
  for (let i = 0; i < 1500; i++) {
    const x = chance(i, 6) * W;
    const y = top + 14 + chance(i, 7) ** 2.6 * H * 0.75;
    const r = 5 + chance(i, 8) * 5;
    oval(c, x, y + 2, r + 1, r * 0.75, 'rgba(20,16,16,0.5)');
    oval(c, x, y, r, r * 0.72, `hsl(${25 + chance(i, 9) * 20} 6% ${35 + chance(i, 10) * 13}%)`);
    oval(c, x - r * 0.25, y - r * 0.25, r * 0.45, r * 0.25, 'rgba(255,250,240,0.09)');
  }
  // The way people walk: doors to gate.
  for (const [a, b, d] of [[[17.5, 20], [15, 25.5], [5, 28.6]], [[34.5, 20], [24, 23.5], [5, 28.6]]] as const) {
    for (let w = 0; w < 3; w++) {
      curve(c, [a[0] * T, a[1] * T], [b[0] * T, b[1] * T], [d[0] * T, d[1] * T], 'rgba(150,132,108,0.07)', 60 - w * 18);
    }
  }
  // Puddles with a bit of moon in them.
  for (const [x, y, r] of [[20, 22.6, 46], [30.2, 26.2, 60], [7.8, 24.2, 38], [36, 20.8, 30]] as const) {
    const px = x * T;
    const py = y * T;
    const ring = (k: number): [number, number][] => Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2;
      const q = r * k * (0.75 + chance(i, r) * 0.45);
      return [px + Math.cos(a) * q, py + Math.sin(a) * q * 0.5];
    });
    blob(c, ring(1.18), 'rgba(35,29,26,0.55)');
    blob(c, ring(1), fade(c, px - r, py - r / 2, px + r, py + r / 2, '#66758c', '#39434f', '#4f5c70'));
    curve(c, [px - r * 0.5, py - 4], [px - r * 0.2, py - 10], [px + r * 0.2, py - 7], 'rgba(220,230,245,0.35)', 2);
  }
  // Weeds and tufts along the walls and corners.
  for (let i = 0; i < 330; i++) {
    const wall = i % 3;
    const x = wall === 0 ? T + chance(i, 11) ** 2 * 130 : wall === 1 ? W - T - chance(i, 11) ** 2 * 130 : chance(i, 11) * W;
    const y = wall === 2 ? 28 * T - 4 - chance(i, 12) ** 2 * 80 : top + 20 + chance(i, 12) * (H - T - 30);
    for (let b = 0; b < 6; b++) {
      const lean = (chance(i, b, 13) - 0.5) * 16;
      curve(c, [x + b * 2 - 6, y], [x + b * 2 - 6, y - 7], [x + b * 2 - 6 + lean, y - 8 - chance(i, b, 14) * 9],
        `hsl(${72 + chance(i, 15) * 30} 22% ${25 + chance(i, b, 16) * 16}%)`, 1.6);
    }
  }
}

function paintRoad(c: Ctx, place: Place): void {
  const top = 31 * T;
  const H = 3 * T;
  const W = place.width * T;
  c.fillStyle = '#25242a';
  c.fillRect(0, top, W, H);
  for (let row = 0; row * 13 < H + 13; row++) {
    for (let i = 0; i * 21 < W + 21; i++) {
      // The road is higher in the middle, so the rows bow gently.
      const x = i * 21 + (row % 2) * 10 + chance(row, i) * 4;
      const y = top + row * 13 + Math.sin(x / 300) * 5 + chance(row, i, 1) * 2;
      const light = 27 + chance(row, i, 2) * 10 + Math.sin((row / 15) * Math.PI) * 6;
      box(c, x, y, 18.5, 11, 4.5, `hsl(235 7% ${light}%)`);
      if (chance(row, i, 3) > 0.45) box(c, x + 3, y + 1.6, 10, 2, 1, 'rgba(215,222,240,0.13)');
    }
  }
  for (const y of [top + 58, top + 136]) line(c, [0, y, W * 0.3, y + 4, W * 0.7, y - 3, W, y], 'rgba(12,10,16,0.24)', 9);
}

function paintKerbs(c: Ctx, place: Place): void {
  for (const [y, down] of [[31, 1], [34, -1]] as const) {
    for (let x = T, i = 0; x < place.width * T; i++) {
      const w = 60 + chance(i, y) * 50;
      const right = Math.min(x + w - 2, place.width * T);
      box(c, x, y * T - 5, right - x, 10, 2, tone('#8b8a8d', chance(i, y, 1) * 0.2 - 0.14));
      x += w;
    }
    c.fillStyle = 'rgba(10,8,14,0.5)';
    c.fillRect(T, y * T + (down > 0 ? 5 : -8), (place.width - 1) * T, 4);
  }
}

/** The whole end of the street glows with lamplit fog: London, that way. */
function paintWayOut(c: Ctx, place: Place): void {
  const { x, y } = place.middleOf('exit');
  const top = (y - 3) * T;
  const left = (x - 3.4) * T;
  const right = place.width * T;
  c.fillStyle = fade(c, left, 0, right, 0, 'rgba(255,205,120,0)', 'rgba(255,205,120,0.22)', 'rgba(255,222,160,0.8)');
  c.fillRect(left, top, right - left, 6 * T);
  for (let i = 0; i < 26; i++) {
    c.globalAlpha = 0.07;
    oval(c, right - chance(i, 1) * 150, top + chance(i, 2) * 6 * T, 50 + chance(i, 3) * 50, 16 + chance(i, 4) * 16, '#fff0cc');
  }
  c.globalAlpha = 1;
}

// --- walls -------------------------------------------------------------------

function paintWalls(c: Ctx, place: Place): void {
  for (let y = 0; y < place.height; y++) {
    for (let x = 0; x < place.width; x++) {
      if (place.at(x, y) !== 'wall') continue;
      c.fillStyle = '#1b171c';
      c.fillRect(x * T, y * T, T + 0.5, T + 0.5);
    }
  }
  // Each front face is one long surface, from wherever it starts to wherever it ends.
  for (let y = 0; y < place.height - 1; y++) {
    for (let x = 0; x < place.width; x++) {
      const faces = (tx: number): boolean => place.at(tx, y) === 'wall' && place.at(tx, y + 1) !== 'wall' && tx < place.width;
      if (!faces(x)) continue;
      const start = x;
      const inside = INDOORS.includes(place.at(x, y + 1));
      while (faces(x + 1) && INDOORS.includes(place.at(x + 1, y + 1)) === inside) x++;
      paintFace(c, start * T, y * T, (x + 1 - start) * T, inside);
    }
  }
  paintEdges(c, place);
}

const CAP = 10;

function paintFace(c: Ctx, x: number, y: number, w: number, inside: boolean): void {
  const h = T - CAP;
  const top = y + CAP;
  c.save();
  c.beginPath();
  c.rect(x, y, w, T);
  c.clip();
  if (inside) {
    // Institutional distemper: sad green above, sadder brown below.
    c.fillStyle = fade(c, 0, top, 0, top + h, '#5f6455', '#8a8c76', '#777a66');
    c.fillRect(x, top, w, h);
    for (let i = 0; i < w / 26; i++) {
      c.globalAlpha = 0.1;
      const sx = x + chance(i, y) * w;
      oval(c, sx, top + chance(i, y, 1) * 30, 8 + chance(i, y, 2) * 26, 5 + chance(i, y, 3) * 13, chance(i, y, 4) > 0.5 ? '#3a3b31' : '#c1bfa4');
      c.globalAlpha = 1;
      if (chance(i, y, 5) > 0.86) line(c, [sx, top + 2, sx + 5, top + 11, sx + 1, top + 19, sx + 7, top + 27], 'rgba(40,36,30,0.5)', 0.9);
    }
    c.fillStyle = fade(c, 0, top + 31, 0, y + T, '#594536', '#3d2e26');
    c.fillRect(x, top + 31, w, h - 31);
    for (let p = 0; p < w; p += 17) {
      c.fillStyle = 'rgba(15,8,8,0.35)';
      c.fillRect(x + p + chance(p, y) * 2, top + 34, 1.3, h - 40);
    }
    c.fillStyle = '#735a45';
    c.fillRect(x, top + 30, w, 2.6);
    c.fillStyle = '#33261f';
    c.fillRect(x, y + T - 6, w, 6);
  } else {
    c.fillStyle = '#3b2b2a';
    c.fillRect(x, top, w, h);
    for (let row = 0; row * 8 < h; row++) {
      for (let i = -1; i * 23 < w; i++) {
        const bx = x + i * 23 + (row % 2) * 11;
        const sooty = chance(i, row, y);
        box(c, bx, top + row * 8, 21.4, 6.8, 1, `hsl(${8 + sooty * 12} ${16 + sooty * 14}% ${25 + chance(i, row, y + 1) * 12}%)`);
      }
    }
    c.fillStyle = fade(c, 0, top, 0, y + T, 'rgba(10,8,14,0.4)', 'rgba(10,8,14,0)', 'rgba(16,20,14,0.35)');
    c.fillRect(x, top, w, h);
  }
  // Coping along the top.
  c.fillStyle = fade(c, 0, y, 0, y + CAP + 2, '#4a434a', '#2b252c');
  c.fillRect(x, y + 3, w, CAP - 1);
  c.restore();
  // The wall's shadow on the ground.
  c.fillStyle = fade(c, 0, y + T, 0, y + T + 20, 'rgba(8,5,12,0.5)', 'rgba(8,5,12,0)');
  c.fillRect(x, y + T, w, 20);
}

/** Thin lit rims on the cut walls, and shadows beside them, so rooms look dug in. */
function paintEdges(c: Ctx, place: Place): void {
  for (let y = 0; y < place.height; y++) {
    for (let x = 0; x < place.width; x++) {
      if (place.at(x, y) === 'wall') continue;
      const px = x * T;
      const py = y * T;
      if (place.at(x - 1, y) === 'wall') {
        c.fillStyle = fade(c, px, 0, px + 16, 0, 'rgba(8,5,12,0.5)', 'rgba(8,5,12,0)');
        c.fillRect(px, py, 16, T);
        c.fillStyle = '#3f383f';
        c.fillRect(px - 5, py, 5, T);
      }
      if (place.at(x + 1, y) === 'wall') {
        c.fillStyle = fade(c, px + T, 0, px + T - 10, 0, 'rgba(8,5,12,0.35)', 'rgba(8,5,12,0)');
        c.fillRect(px + T - 10, py, 10, T);
        c.fillStyle = '#3f383f';
        c.fillRect(px + T, py, 5, T);
      }
      if (place.at(x, y + 1) === 'wall') {
        c.fillStyle = '#3f383f';
        c.fillRect(px - 5, py + T, T + 10, 4);
      }
      // Doorways get a frame and a worn step.
      const door = place.at(x - 1, y) === 'wall' && place.at(x + 1, y) === 'wall' && place.at(x, y) !== 'gate';
      if (door) {
        box(c, px + 2, py + T - 9, T - 4, 9, 2, 'rgba(190,175,150,0.25)');
        for (const jx of [px - 5, px + T - 3]) box(c, jx, py + 2, 8, T - 2, 1, fade(c, jx, 0, jx + 8, 0, '#6b4f3a', '#3c2a20'));
      }
    }
  }
}

/** Candle brackets, windows and notices. Also where the light map puts its lights. */
export function wallCandles(place: Place): { x: number; y: number }[] {
  const spots: { x: number; y: number }[] = [];
  for (const [x, y] of [[2.6, 0], [6.3, 0], [10.1, 0], [15.2, 0], [19.6, 0], [30.4, 0], [36.6, 0],
    [3.4, 8], [14.4, 8], [20.8, 8], [30.9, 8], [37.2, 8], [3, 12], [11.6, 12], [17.6, 12], [23.2, 12], [29.2, 12], [37.4, 12]] as const) {
    if (place.at(Math.floor(x), y) === 'wall') spots.push({ x, y: y + 0.55 });
  }
  return spots;
}

function paintDecorations(c: Ctx, place: Place): void {
  for (const { x, y } of wallCandles(place)) {
    const px = x * T;
    const py = y * T;
    curve(c, [px, py + 10], [px + 1, py + 15], [px, py + 6], '#1c181b', 3);
    oval(c, px, py + 5, 6, 2.4, '#2d272b');
    box(c, px - 2.2, py - 5, 4.4, 10, 1.5, '#d8cfb4');
    oval(c, px, py - 9, 2.2, 4.6, '#ffc864');
    oval(c, px, py - 8, 1.1, 2.6, '#fff3cd');
  }
  for (const [x, y] of [[1, 28], [9.3, 28], [13.6, 28], [18.4, 28], [23, 28], [27.4, 28], [32, 28], [36.6, 28], [3.6, 19], [8.4, 19], [13.4, 19], [22.6, 19], [27, 19], [31, 19], [37.4, 19]] as const) {
    paintWindow(c, x * T, y * T, chance(x, y) > 0.35);
  }
  // Tall dormitory windows, with the moon outside.
  for (const x of [4.35, 8.15]) paintWindow(c, x * T - 15, 0, false);
  notice(c, 8 * T, 12 * T + 15, ['BE GRATEFUL', 'BE QUIET']);
  notice(c, 18.9 * T, 8 * T + 15, ['NO SECONDS', 'NO THIRDS']);
  notice(c, 23.8 * T, 8 * T + 15, ['NO FUN', 'on Sundays']);
  notice(c, 15 * T, 28 * T + 16, ['MISSING', 'one teaspoon']);
}

function paintWindow(c: Ctx, x: number, y: number, lit: boolean): void {
  box(c, x - 2, y + 12, 34, 45, 2, '#2b2122');
  box(c, x + 1, y + 15, 28, 37, 1, lit ? fade(c, 0, y + 15, 0, y + 52, '#f7cf7a', '#c98a3c') : fade(c, x, y + 15, x + 28, y + 52, '#9fb2cf', '#4a5a78'));
  if (lit) {
    c.fillStyle = 'rgba(110,50,30,0.55)';
    c.fillRect(x + 1, y + 15, 6, 37);
    c.fillRect(x + 23, y + 15, 6, 37);
  }
  line(c, [x + 15, y + 15, x + 15, y + 52], '#3a2d2a', 2);
  for (const dy of [27, 39]) line(c, [x + 1, y + dy, x + 29, y + dy], '#3a2d2a', 1.6);
  box(c, x - 5, y + 53, 40, 5, 1, '#6d6566');
}

function notice(c: Ctx, x: number, y: number, lines: readonly string[]): void {
  c.save();
  c.translate(x, y);
  c.rotate((chance(x, y) - 0.5) * 0.06);
  box(c, 0, 0, 62, 27, 1, '#cfc09a');
  c.fillStyle = '#33291f';
  c.font = 'bold 8px Georgia, serif';
  c.textAlign = 'center';
  lines.forEach((text, i) => c.fillText(text, 31, 11 + i * 10));
  c.restore();
}

function paintSign(c: Ctx, text: string, x: number, y: number): void {
  c.font = 'italic bold 13px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width + 18;
  box(c, x - w / 2 + 1, y - 7, w, 19, 2, 'rgba(5,3,8,0.6)');
  box(c, x - w / 2, y - 9, w, 19, 2, fade(c, 0, y - 9, 0, y + 10, '#5a4331', '#3c2b21'));
  c.fillStyle = '#e2cf9f';
  c.fillText(text, x, y + 1);
  c.textBaseline = 'alphabetic';
}

/** Darkness, with holes in it where the lamps are. Multiplied over everything. */
export function paintLight(c: Ctx, place: Place): void {
  const rooms: [readonly Ground[], string][] = [
    [INDOORS, 'rgb(186,170,164)'], [['yard', 'gate'], 'rgb(158,168,200)'], [['pavement', 'road', 'exit'], 'rgb(146,152,186)'],
  ];
  c.fillStyle = 'rgb(120,116,134)';
  c.fillRect(0, 0, place.width * T, place.height * T);
  for (const [kinds, colour] of rooms) {
    within(c, place, kinds, () => {
      c.fillStyle = colour;
      c.fillRect(0, 0, place.width * T, place.height * T);
    });
  }
  c.globalCompositeOperation = 'lighter';
  const lamp = (x: number, y: number, r: number, colour: string): void => {
    const g = c.createRadialGradient(x * T, y * T, 0, x * T, y * T, r * T);
    g.addColorStop(0, colour);
    g.addColorStop(0.35, colour.replace(/[\d.]+\)$/, '0.5)'));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect((x - r) * T, (y - r) * T, r * 2 * T, r * 2 * T);
  };
  for (const { x, y } of wallCandles(place)) lamp(x, y + 0.7, 3.4, 'rgba(83,47,16,0.95)');
  for (const p of place.props) {
    if (p.kind === 'lamp') lamp(p.x, p.y - 0.6, 5, 'rgba(105,61,20,1)');
    if (p.kind === 'range') lamp(p.x, p.y + 0.8, 4.2, 'rgba(94,39,10,0.95)');
    if (p.kind === 'desk') lamp(p.x + 0.8, p.y - 0.2, 3, 'rgba(88,50,16,0.95)');
    if (p.kind === 'table' && (p.w ?? 0) > 5) lamp(p.x, p.y, 3.6, 'rgba(77,44,15,0.9)');
  }
  const exit = place.middleOf('exit');
  for (const dy of [-2.2, 0, 2.2]) lamp(exit.x + 0.6, exit.y + dy, 3, 'rgba(110,67,20,1)');
  // Moonlight through the dormitory windows.
  for (const x of [4.35, 8.15]) {
    c.beginPath();
    c.moveTo((x - 0.2) * T, 1 * T);
    c.lineTo((x + 0.3) * T, 1 * T);
    c.lineTo((x + 1.7) * T, 5.6 * T);
    c.lineTo((x + 0.5) * T, 5.6 * T);
    c.closePath();
    c.fillStyle = fade(c, 0, T, 0, 5.6 * T, 'rgba(90,110,150,0.55)', 'rgba(70,90,130,0)');
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}
