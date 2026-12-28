import type { LevelDef } from '../sim/level.ts';
import type { Ground, Place } from '../sim/place.ts';
import type { Scenery } from './scenery.ts';
import { type Ctx, TILE as T, blob, box, chance, curve, fade, grain, line, oval, poly, tone } from './shapes.ts';

const INDOORS: readonly Ground[] = ['floor', 'flags', 'carpet', 'marble', 'stairs'];
/** What the front of a wall is finished with. */
type Finish = 'brick' | 'distemper' | 'paper';
const finishOver = (ground: Ground): Finish => (ground === 'carpet' || ground === 'marble' ? 'paper' : INDOORS.includes(ground) ? 'distemper' : 'brick');

/** Paints everything that lies flat, and the walls. */
export function paintGround(c: Ctx, level: LevelDef, place: Place, scenery: Scenery): void {
  const W = place.width * T;
  const H = place.height * T;
  c.fillStyle = '#17141a';
  c.fillRect(0, 0, W, H);

  within(c, place, ['floor'], () => paintBoards(c, W, H));
  within(c, place, ['flags'], () => paintSlabs(c, W, H, '#78736c', 46, 9));
  if (place.has('carpet')) within(c, place, ['carpet'], () => paintCarpets(c, scenery));
  if (place.has('marble')) within(c, place, ['marble'], () => paintMarble(c, W, H));
  if (place.has('stairs')) within(c, place, ['stairs'], () => paintStairs(c, place));
  const { yard } = scenery;
  if (yard) within(c, place, ['yard', 'gate'], () => {
    paintYard(c, place, yard);
    if (!scenery.bright) return;
    c.fillStyle = 'rgba(222,214,186,0.2)';
    c.fillRect(0, yard.top * T, W, yard.rows * T);
  });
  if (place.has('square')) within(c, place, ['square'], () => paintSetts(c, W, H));
  if (place.has('alley')) within(c, place, ['alley'], () => paintAlleys(c, W, H));
  if (place.has('green')) within(c, place, ['green'], () => paintGrass(c, W, H));
  // A street runs straight on through the exit or into the fog, so paint it by rows there.
  const road = (y: number): boolean => scenery.roads.some((r) => y >= r.top && y < r.top + r.rows);
  within(c, place, ['pavement', 'exit', 'fog'], () => paintSlabs(c, W, H, scenery.day ? '#a19d94' : '#6f7078', 74, 2), (y) => !road(y));
  within(c, place, ['road', 'exit', 'fog'], () => {
    for (const r of scenery.roads) paintRoad(c, place, r.top, scenery.day);
  }, road);
  for (const r of scenery.roads) paintKerbs(c, place, r.top);
  if (place.has('exit')) paintWayOut(c, place);
  paintWalls(c, place);
  if (scenery.day) paintRoofs(c, place, scenery);
  paintEdges(c, place);
  paintDecorations(c, scenery);
  if (place.has('fog')) paintFogBanks(c, place);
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

/** One colour of carpet for each grand room, with a border. */
function paintCarpets(c: Ctx, scenery: Scenery): void {
  for (const room of scenery.carpets ?? []) {
    const [x, y, w, h] = [room.x * T, room.y * T, room.w * T, room.h * T];
    c.fillStyle = room.colour;
    c.fillRect(x - T, y, w + 2 * T, h);
    const dark = tone(room.colour, -0.22);
    const light = tone(room.colour, 0.13);
    for (let row = 0; row * 32 < h; row++) {
      for (let i = 0; i * 44 < w + 2 * T; i++) {
        const px = x - T + i * 44 + (row % 2) * 22;
        const py = y + 16 + row * 32;
        poly(c, [[px, py - 9], [px + 9, py], [px, py + 9], [px - 9, py]], dark);
        oval(c, px, py, 3, 3, light);
      }
    }
    grain(c, x, y, w, h, room.x + room.y * 3, 1.6);
    for (const [inset, colour, width] of [[17, '#c9a557', 5], [25, dark, 4]] as const) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
    }
  }
}

/** Black and white squares, laid cornerwise, and polished by someone else. */
function paintMarble(c: Ctx, W: number, H: number): void {
  c.fillStyle = '#d9d5cc';
  c.fillRect(0, 0, W, H);
  const s = 46;
  for (let row = 0; row * s < H + s; row++) {
    for (let i = 0; i * s * 2 < W + s * 2; i++) {
      const x = i * s * 2 + (row % 2) * s;
      const y = row * s;
      poly(c, [[x, y - s], [x + s, y], [x, y + s], [x - s, y]], row % 2 ? '#4b4a52' : `hsl(40 12% ${80 + chance(row, i) * 6}%)`);
    }
  }
  for (let i = 0; i < 500; i++) {
    const [x, y] = [chance(i, 71) * W, chance(i, 72) * H];
    curve(c, [x, y], [x + 14, y + (chance(i, 73) - 0.5) * 26], [x + 34, y + (chance(i, 74) - 0.5) * 30], i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(60,56,66,0.13)', 1.2);
  }
}

/** Plain wooden treads with a strip of old carpet down the middle. */
function paintStairs(c: Ctx, place: Place): void {
  for (let y = 0; y < place.height; y++) {
    for (let x = 0; x < place.width; x++) {
      if (place.at(x, y) !== 'stairs') continue;
      const middle = place.at(x - 1, y) === 'stairs' && place.at(x + 1, y) === 'stairs';
      for (let i = 0; i < 4; i++) {
        const top = y * T + i * 16;
        c.fillStyle = fade(c, 0, top, 0, top + 16, '#8a674a', '#6b4d37', '#3a281d');
        c.fillRect(x * T, top, T + 0.5, 16);
        if (middle) {
          c.fillStyle = fade(c, 0, top, 0, top + 16, '#6f8570', '#566a58', '#2c382f');
          c.fillRect(x * T - 8, top, T + 16, 16);
          for (const e of [x * T - 5, x * T + T + 3]) line(c, [e, top + 1, e, top + 14], '#c9a557', 2);
        }
        c.fillStyle = 'rgba(255,240,210,0.16)';
        c.fillRect(x * T, top, T + 0.5, 1.6);
      }
    }
  }
}

/** Striped wallpaper over white panelling. */
function paintPaper(c: Ctx, x: number, top: number, w: number, h: number): void {
  c.fillStyle = fade(c, 0, top, 0, top + h, '#4d6f72', '#6c8f8d');
  c.fillRect(x, top, w, h);
  for (let p = 0; p < w; p += 22) {
    c.fillStyle = 'rgba(255,250,230,0.1)';
    c.fillRect(x + p, top, 11, 32);
    oval(c, x + p + 5.5, top + 9, 2.4, 3.4, 'rgba(226,207,159,0.75)');
    oval(c, x + p + 16.5, top + 21, 2.4, 3.4, 'rgba(226,207,159,0.55)');
  }
  c.fillStyle = fade(c, 0, top + 31, 0, top + h, '#e4dfd2', '#b5aea0');
  c.fillRect(x, top + 31, w, h - 31);
  for (let p = 4; p < w - 20; p += 48) {
    c.strokeStyle = 'rgba(96,86,78,0.45)';
    c.lineWidth = 1.2;
    c.strokeRect(x + p, top + 36, 40, h - 44);
  }
  c.fillStyle = '#f1ede3';
  c.fillRect(x, top + 29, w, 3);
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

function paintYard(c: Ctx, place: Place, yard: NonNullable<Scenery['yard']>): void {
  const top = yard.top * T;
  const W = place.width * T;
  const H = yard.rows * T;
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
  for (const [a, b, d] of yard.paths) {
    for (let w = 0; w < 3; w++) {
      curve(c, [a[0] * T, a[1] * T], [b[0] * T, b[1] * T], [d[0] * T, d[1] * T], 'rgba(150,132,108,0.07)', 60 - w * 18);
    }
  }
  // Puddles with a bit of moon in them.
  for (const [x, y, r] of yard.puddles) {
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
    const y = wall === 2 ? (yard.top + yard.rows - 1) * T - 4 - chance(i, 12) ** 2 * 80 : top + 20 + chance(i, 12) * (H - T - 30);
    for (let b = 0; b < 6; b++) {
      const lean = (chance(i, b, 13) - 0.5) * 16;
      curve(c, [x + b * 2 - 6, y], [x + b * 2 - 6, y - 7], [x + b * 2 - 6 + lean, y - 8 - chance(i, b, 14) * 9],
        `hsl(${72 + chance(i, 15) * 30} 22% ${25 + chance(i, b, 16) * 16}%)`, 1.6);
    }
  }
}

function paintRoad(c: Ctx, place: Place, firstRow: number, day: boolean): void {
  const top = firstRow * T;
  const H = 3 * T;
  const W = place.width * T;
  c.fillStyle = day ? '#45423f' : '#25242a';
  c.fillRect(0, top, W, H);
  for (let row = 0; row * 13 < H + 13; row++) {
    for (let i = 0; i * 21 < W + 21; i++) {
      // The road is higher in the middle, so the rows bow gently.
      const x = i * 21 + (row % 2) * 10 + chance(row, i) * 4;
      const y = top + row * 13 + Math.sin(x / 300) * 5 + chance(row, i, 1) * 2;
      const light = 27 + chance(row, i, 2) * 10 + Math.sin((row / 15) * Math.PI) * 6;
      box(c, x, y, 18.5, 11, 4.5, day ? `hsl(38 5% ${light + 17}%)` : `hsl(235 7% ${light}%)`);
      if (chance(row, i, 3) > 0.45) box(c, x + 3, y + 1.6, 10, 2, 1, 'rgba(215,222,240,0.13)');
    }
  }
  for (const y of [top + 58, top + 136]) line(c, [0, y, W * 0.3, y + 4, W * 0.7, y - 3, W, y], 'rgba(12,10,16,0.24)', 9);
}

function paintKerbs(c: Ctx, place: Place, top: number): void {
  for (const [y, down] of [[top, 1], [top + 3, -1]] as const) {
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
      const finish = finishOver(place.at(x, y + 1));
      while (faces(x + 1) && finishOver(place.at(x + 1, y + 1)) === finish) x++;
      paintFace(c, start * T, y * T, (x + 1 - start) * T, finish);
    }
  }
}

const CAP = 10;

function paintFace(c: Ctx, x: number, y: number, w: number, finish: Finish): void {
  const h = T - CAP;
  const top = y + CAP;
  c.save();
  c.beginPath();
  c.rect(x, y, w, T);
  c.clip();
  if (finish === 'paper') {
    paintPaper(c, x, top, w, h);
  } else if (finish === 'distemper') {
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

/** Also where the light map puts its lights. */
const wallCandles = (scenery: Scenery): { x: number; y: number }[] => scenery.candles.map(([x, y]) => ({ x, y: y + 0.55 }));

function paintDecorations(c: Ctx, scenery: Scenery): void {
  for (const { x, y } of wallCandles(scenery)) {
    const px = x * T;
    const py = y * T;
    curve(c, [px, py + 10], [px + 1, py + 15], [px, py + 6], '#1c181b', 3);
    oval(c, px, py + 5, 6, 2.4, '#2d272b');
    box(c, px - 2.2, py - 5, 4.4, 10, 1.5, '#d8cfb4');
    oval(c, px, py - 9, 2.2, 4.6, '#ffc864');
    oval(c, px, py - 8, 1.1, 2.6, '#fff3cd');
  }
  for (const [x, y] of scenery.windows) paintWindow(c, x * T, y * T, chance(x, y) > (scenery.day ? 0.75 : 0.35));
  for (const x of scenery.moonlit) paintWindow(c, x * T - 15, 0, false);
  for (const { x, y, w, colour, name } of scenery.shops ?? []) paintShop(c, x * T, y * T, w * T, colour, name);
  for (const { x, y, colour } of scenery.doors ?? []) paintDoor(c, x * T, y * T, colour);
  for (const { x, y, colour } of scenery.sideDoors ?? []) paintSideDoor(c, x * T, y * T, colour);
  for (const n of scenery.notices) notice(c, n.x * T, n.y * T + n.down, n.lines);
}

function paintDoor(c: Ctx, x: number, y: number, colour: string): void {
  box(c, x - 21, y + 8, 42, 56, 2, '#8d8781');
  box(c, x - 16, y + 13, 32, 51, 1, fade(c, x - 16, 0, x + 16, 0, tone(colour, 0.12), tone(colour, -0.25)));
  for (const [dx, dy] of [[-12, 18], [2, 18], [-12, 41], [2, 41]] as const) box(c, x + dx, y + dy, 10, 18, 1, 'rgba(0,0,0,0.22)');
  oval(c, x + 11, y + 39, 1.8, 1.8, '#d8bd74');
}

/** Set into the thickness of the wall, with its stone surround and the doorstep outside. */
function paintSideDoor(c: Ctx, x: number, y: number, colour: string): void {
  box(c, x - 4, y - 54, 68, 108, 2, '#8d8781');
  box(c, x + 18, y - 44, 46, 88, 1, fade(c, x + 18, 0, x + 64, 0, '#a9a294', '#d5cdb8'));
  box(c, x, y - 44, 20, 88, 1, fade(c, x, 0, x + 20, 0, tone(colour, 0.16), tone(colour, -0.2)));
  for (const dy of [-38, 3]) box(c, x + 5, y + dy, 10, 35, 1, 'rgba(0,0,0,0.22)');
  oval(c, x + 2, y + 34, 2.6, 2.6, '#d8bd74');
}

function paintShop(c: Ctx, x: number, y: number, w: number, colour: string, name: string): void {
  box(c, x, y + 6, w, 58, 2, fade(c, 0, y + 6, 0, y + 64, tone(colour, 0.1), tone(colour, -0.35)));
  const panes = Math.max(1, Math.round(w / 70));
  const pane = (w - 8) / panes;
  for (let i = 0; i < panes; i++) {
    const px = x + 6 + i * pane;
    box(c, px, y + 25, pane - 4, 30, 1, fade(c, px, y + 25, px + pane, y + 55, '#e6c98c', '#9c7a4c'));
    // Odds and ends on show.
    for (let k = 0; k * 9 < pane - 14; k++) {
      const hue = ['#8a4038', '#3b4a55', '#d8d0bd', '#6d7f45'][Math.floor(chance(i, k, x) * 4)]!;
      box(c, px + 5 + k * 9, y + 54 - 5 - chance(i, k) * 11, 6, 5 + chance(i, k) * 11, 1.5, hue);
    }
    line(c, [px + (pane - 4) / 2, y + 25, px + (pane - 4) / 2, y + 55], tone(colour, -0.3), 1.6);
  }
  c.font = 'italic bold 13px Georgia, serif';
  c.textAlign = 'center';
  c.fillStyle = '#efdcae';
  c.fillText(name, x + w / 2, y + 20);
}

// --- a foggy day ---------------------------------------------------------------

/** Neat square stones, for the market. */
function paintSetts(c: Ctx, W: number, H: number): void {
  c.fillStyle = '#3f3a38';
  c.fillRect(0, 0, W, H);
  for (let row = 0; row * 17 < H; row++) {
    for (let i = 0; i * 20 < W + 20; i++) {
      const x = i * 20 - (row % 2) * 10 + chance(row, i) * 2;
      const y = row * 17 + chance(row, i, 1) * 2;
      box(c, x, y, 18, 15, 3.5, `hsl(${28 + chance(row, i, 4) * 14} ${8 + chance(row, i, 5) * 5}% ${45 + chance(row, i, 2) * 11}%)`);
      if (chance(row, i, 3) > 0.5) box(c, x + 3, y + 2, 10, 2, 1, 'rgba(255,248,230,0.12)');
    }
  }
  // Straw and cabbage leaves, as after any market.
  for (let i = 0; i < 900; i++) {
    const [x, y] = [chance(i, 21) * W, chance(i, 22) * H];
    if (i % 9) line(c, [x, y, x + (chance(i, 23) - 0.5) * 16, y + (chance(i, 24) - 0.5) * 10], 'rgba(196,170,104,0.55)', 1.3);
    else oval(c, x, y, 5, 3, 'rgba(110,132,78,0.7)', chance(i, 25) * 3);
  }
}

function paintAlleys(c: Ctx, W: number, H: number): void {
  paintSlabs(c, W, H, '#77716a', 44, 5);
  // A gutter's worth of mud, and moss in the corners.
  for (let i = 0; i < 1300; i++) {
    c.globalAlpha = 0.12;
    oval(c, chance(i, 31) * W, chance(i, 32) * H, 14 + chance(i, 33) * 34, 7 + chance(i, 34) * 13, i % 3 ? '#2f2a24' : '#4e5a3c', chance(i, 35));
  }
  c.globalAlpha = 1;
}

function paintGrass(c: Ctx, W: number, H: number): void {
  c.fillStyle = '#56643f';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 1200; i++) {
    c.globalAlpha = 0.14;
    oval(c, chance(i, 41) * W, chance(i, 42) * H, 26 + chance(i, 43) * 60, 12 + chance(i, 44) * 26, ['#3f4d31', '#6d7a4c', '#75694a', '#4c5a38'][i % 4]!, chance(i, 45));
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 9000; i++) {
    const [x, y] = [chance(i, 46) * W, chance(i, 47) * H];
    line(c, [x, y, x + (chance(i, 48) - 0.5) * 6, y - 4 - chance(i, 49) * 6], `hsl(${74 + chance(i, 50) * 26} 26% ${25 + chance(i, 51) * 20}%)`, 1.3);
  }
}

/** Slates over every bit of building that isn't a front wall. */
function paintRoofs(c: Ctx, place: Place, scenery: Scenery): void {
  c.save();
  c.beginPath();
  for (let y = 0; y < place.height; y++) {
    for (let x = 0; x < place.width; x++) {
      if (place.at(x, y) !== 'wall' || (y + 1 < place.height && place.at(x, y + 1) !== 'wall')) continue;
      c.rect(x * T, y * T, T + 0.5, T + 3);
    }
  }
  c.clip();
  const W = place.width * T;
  const H = place.height * T;
  c.fillStyle = '#2c2c33';
  c.fillRect(0, 0, W, H);
  for (let row = 0; row * 14 < H; row++) {
    for (let i = 0; i * 22 < W + 22; i++) {
      const x = i * 22 - (row % 2) * 11;
      box(c, x, row * 14, 20.8, 13, 2, `hsl(${226 + chance(row, i) * 24} ${5 + chance(row, i, 1) * 5}% ${35 + chance(row, i, 2) * 8}%)`);
    }
  }
  for (const { x, to, y } of scenery.ridges ?? []) {
    c.fillStyle = fade(c, 0, (y - 1.2) * T, 0, y * T, 'rgba(230,232,240,0)', 'rgba(230,232,240,0.16)');
    c.fillRect(x * T, (y - 1.2) * T, (to - x) * T, 1.2 * T);
    c.fillStyle = fade(c, 0, y * T, 0, (y + 1.2) * T, 'rgba(8,8,14,0.34)', 'rgba(8,8,14,0)');
    c.fillRect(x * T, y * T, (to - x) * T, 1.2 * T);
    line(c, [x * T, y * T, to * T, y * T], '#565058', 6);
  }
  c.restore();
  for (const [x, y] of scenery.chimneys ?? []) paintChimney(c, x * T, y * T, chance(x, y));
}

function paintChimney(c: Ctx, x: number, y: number, seed: number): void {
  c.fillStyle = 'rgba(8,6,12,0.35)';
  c.fillRect(x - 14, y, 52, 16);
  box(c, x - 18, y - 26, 38, 40, 1, fade(c, x - 18, 0, x + 20, 0, '#7a5648', '#4a332d'));
  for (let i = 1; i < 5; i++) line(c, [x - 17, y - 26 + i * 8, x + 19, y - 26 + i * 8], 'rgba(20,10,8,0.4)', 1);
  box(c, x - 21, y - 30, 44, 7, 1, '#6d6566');
  for (const dx of [-11, 9]) {
    box(c, x + dx - 5, y - 44, 11, 15, 2, fade(c, x + dx - 5, 0, x + dx + 6, 0, '#a06a4c', '#6b4232'));
    oval(c, x + dx + 0.5, y - 44, 5.5, 2.4, '#1c1618');
    for (let i = 0; i < 6; i++) {
      c.globalAlpha = 0.1;
      oval(c, x + dx + i * 5 * seed, y - 52 - i * 7, 7 + i * 2.6, 6 + i * 2, '#e4e2dd');
    }
    c.globalAlpha = 1;
  }
}

/** Where a street runs out of the level, the fog is too thick to go on. */
function paintFogBanks(c: Ctx, place: Place): void {
  for (let y = 0; y < place.height; y++) {
    for (const [x, inwards] of [[0, 1], [place.width - 1, -1]] as const) {
      if (place.at(x, y) !== 'fog') continue;
      const edge = (inwards > 0 ? 0 : place.width) * T;
      const reach = edge + inwards * 2.6 * T;
      c.fillStyle = fade(c, edge, 0, reach, 0, 'rgba(206,206,200,1)', 'rgba(206,206,200,0.72)', 'rgba(206,206,200,0)');
      c.fillRect(Math.min(edge, reach), y * T, 2.6 * T, T + 0.5);
    }
  }
}

/** Drifts of fog, laid over everything and everybody. */
export function paintFog(c: Ctx, place: Place): void {
  const W = place.width * T;
  const H = place.height * T;
  c.fillStyle = 'rgba(208,210,206,0.1)';
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) {
    const r = 150 + chance(i, 61) * 260;
    const [x, y] = [chance(i, 62) * W, chance(i, 63) * H];
    c.save();
    c.translate(x, y);
    c.scale(1, 0.42);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(222,223,218,0.2)');
    g.addColorStop(1, 'rgba(222,223,218,0)');
    c.fillStyle = g;
    c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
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
export function paintLight(c: Ctx, place: Place, scenery: Scenery): void {
  if (scenery.day) {
    paintDaylight(c, place);
    return;
  }
  // Indoors in the daytime there is less darkness for the lamps to make holes in.
  const rooms: [readonly Ground[], string][] = scenery.bright ? [
    [INDOORS, 'rgb(214,204,196)'], [['yard', 'gate'], 'rgb(236,236,230)'],
  ] : [
    [INDOORS, 'rgb(186,170,164)'], [['yard', 'gate'], 'rgb(158,168,200)'], [['pavement', 'road', 'exit'], 'rgb(146,152,186)'],
  ];
  c.fillStyle = scenery.bright ? 'rgb(198,190,190)' : 'rgb(120,116,134)';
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
  for (const { x, y } of wallCandles(scenery)) lamp(x, y + 0.7, 3.4, 'rgba(83,47,16,0.95)');
  for (const p of place.props) {
    if (p.kind === 'lamp') lamp(p.x, p.y - 0.6, 5, 'rgba(105,61,20,1)');
    if (p.kind === 'range') lamp(p.x, p.y + 0.8, 4.2, 'rgba(94,39,10,0.95)');
    if (p.kind === 'desk') lamp(p.x + 0.8, p.y - 0.2, 3, 'rgba(88,50,16,0.95)');
    if (p.kind === 'table' && (p.w ?? 0) > 5) lamp(p.x, p.y, 3.6, 'rgba(77,44,15,0.9)');
  }
  if (place.has('exit')) {
    const exit = place.middleOf('exit');
    for (const dy of [-2.2, 0, 2.2]) lamp(exit.x + 0.6, exit.y + dy, 3, 'rgba(110,67,20,1)');
  }
  // Moonlight through the dormitory windows.
  for (const x of scenery.moonlit) {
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

/** Grey daylight, a little gloomier down the alleys. */
function paintDaylight(c: Ctx, place: Place): void {
  c.fillStyle = 'rgb(242,241,236)';
  c.fillRect(0, 0, place.width * T, place.height * T);
  within(c, place, ['alley'], () => {
    c.fillStyle = 'rgb(210,210,214)';
    c.fillRect(0, 0, place.width * T, place.height * T);
  });
  c.globalCompositeOperation = 'lighter';
  for (const p of place.props) {
    if (p.kind !== 'lamp') continue;
    const [x, y, r] = [p.x * T, (p.y - 1.8) * T, 2.6 * T];
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(41,34,14,0.9)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'source-over';
}
