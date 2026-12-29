import { type Ctx, type Point, chance, fade, poly, tone } from './shapes.ts';

/**
 * How a cloth lies: `u` runs from the pillow (0) to the foot of the bed (1), and `v` from the far edge (0) to
 * the hem that hangs down in front (1). Everything on the cloth is drawn through this, so it all bends with it.
 */
export interface Drape {
  at: (u: number, v: number) => Point;
  /** Where the hanging part gathers into folds, by `u`. */
  folds: readonly number[];
  /** How big its folds and stitches are. */
  size: number;
}

const PATCHES = ['#8a4038', '#c9a45c', '#4c6a6b', '#7a5f86', '#6d7f45', '#b9b09a'] as const;
const BINDING = '#4c6a6b';
const ACROSS = 9;
const DOWN = 3;
/** The binding along the edges, as a share of the quilt. */
const EDGE = { u: 0.018, v: 0.055 } as const;

const WOOL = '#8d5a6c';
const CREAM = '#e2cf9f';

/** How many faint layers make something soft. */
const LAYERS = 14;

/** The points along a straight line on the cloth, which is seldom straight in the picture. */
function along({ at }: Drape, u0: number, v0: number, u1: number, v1: number): Point[] {
  const steps = Math.max(2, Math.ceil(Math.hypot((u1 - u0) * 60, (v1 - v0) * 16)));
  return Array.from({ length: steps + 1 }, (_, i) => at(u0 + ((u1 - u0) * i) / steps, v0 + ((v1 - v0) * i) / steps));
}

const piece = (d: Drape, u0: number, v0: number, u1: number, v1: number): Point[] =>
  [...along(d, u0, v0, u1, v0), ...along(d, u1, v0, u1, v1), ...along(d, u1, v1, u0, v1), ...along(d, u0, v1, u0, v0)];

function seam(c: Ctx, points: readonly Point[], colour: string, width: number, dash: number[] = []): void {
  c.save();
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.setLineDash(dash);
  c.stroke();
  c.restore();
}

/** Keeps whatever `paint` does on the cloth. */
function within(c: Ctx, d: Drape, paint: () => void): void {
  c.save();
  c.beginPath();
  piece(d, 0, 0, 1, 1).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.clip();
  paint();
  c.restore();
}

/** Light on the top, less of it on the part that hangs, and folds that widen towards the hem. */
function fallOfLight(c: Ctx, d: Drape, strength: number): void {
  const ys = piece(d, 0, 0, 1, 1).map(([, y]) => y);
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  within(c, d, () => {
    c.fillStyle = fade(c, 0, top, 0, bottom, `rgba(235,235,255,${0.2 * strength})`, 'rgba(120,110,140,0)', `rgba(18,10,24,${0.2 * strength})`, `rgba(18,10,24,${0.5 * strength})`);
    c.fillRect(-4000, top, 8000, bottom - top);
    d.folds.forEach((u, i) => {
      const from = 0.12 + chance(i, 7) * 0.24;
      const wide = d.size * (9 + chance(i, 8) * 6);
      const groove = (shift: number, width: number, colour: string): void => {
        // Many faint layers, each starting lower than the last, so that it has no edge and no point.
        for (let layer = 1; layer <= LAYERS; layer++) {
          const start = from + ((LAYERS - layer) / LAYERS) * 0.45;
          const spine = Array.from({ length: 13 }, (_, k) => k / 12).map((t) => ({ p: d.at(u, start + (1 - start) * t), half: (width * layer * t ** 0.45) / LAYERS }));
          poly(c, [
            ...spine.map(({ p: [x, y], half }): Point => [x + shift - half, y]),
            ...spine.reverse().map(({ p: [x, y], half }): Point => [x + shift + half, y + 2]),
          ], colour);
        }
      };
      groove(-wide * 0.95, wide * 0.8, `rgba(255,244,225,${0.014 * strength})`);
      groove(0, wide, `rgba(18,8,22,${0.034 * strength})`);
    });
  });
}

/** The shadow a cloth casts on what is under it. */
function hangingShadow(c: Ctx, d: Drape, drop: number): void {
  for (let i = 1; i <= LAYERS; i++) poly(c, piece(d, 0, 0.3, 1, 1).map(([x, y]): Point => [x, y + (drop * i) / LAYERS]), 'rgba(12,8,14,0.05)');
}

/** Jim's patchwork quilt. */
export function patchwork(c: Ctx, d: Drape): void {
  const { size } = d;
  hangingShadow(c, d, 7 * size);
  poly(c, piece(d, 0, 0, 1, 1), BINDING);
  const [w, h] = [(1 - EDGE.u * 2) / ACROSS, (1 - EDGE.v * 2) / DOWN];
  const chosen: number[][] = [];
  for (let x = 0; x < ACROSS; x++) {
    chosen.push([]);
    for (let y = 0; y < DOWN; y++) {
      // Two patches alike, side by side, would look like one big one.
      let pick = Math.floor(chance(x, y, 3) * PATCHES.length);
      while (pick === chosen[x - 1]?.[y] || pick === chosen[x]![y - 1]) pick = (pick + 1) % PATCHES.length;
      chosen[x]!.push(pick);
      const colour = PATCHES[pick]!;
      const [u, v] = [EDGE.u + x * w, EDGE.v + y * h];
      const shape = piece(d, u, v, u + w, v + h);
      const [a, b] = [d.at(u, v), d.at(u + w, v + h)];
      poly(c, shape, fade(c, a[0], a[1], b[0], b[1], tone(colour, 0.1), colour, tone(colour, -0.14)));
      // Padded: it sinks into the seams, and catches the light in the middle.
      for (let layer = 1; layer <= LAYERS; layer++) {
        const inset = 0.06 + (layer / LAYERS) * 0.36;
        poly(c, piece(d, u + w * inset, v + h * (inset - 0.04), u + w * (1 - inset), v + h * (0.96 - inset)), 'rgba(255,244,225,0.012)');
      }
      seam(c, piece(d, u + w * 0.1, v + h * 0.1, u + w * 0.9, v + h * 0.9), 'rgba(245,232,205,0.42)', 0.9 * size, [3 * size, 2.6 * size]);
    }
  }
  // Sewn by hand, so no two seams pull quite alike.
  const seams = [
    ...Array.from({ length: ACROSS + 1 }, (_, x) => along(d, EDGE.u + x * w, EDGE.v, EDGE.u + x * w, 1 - EDGE.v)),
    ...Array.from({ length: DOWN + 1 }, (_, y) => along(d, EDGE.u, EDGE.v + y * h, 1 - EDGE.u, EDGE.v + y * h)),
  ];
  for (const points of seams) {
    seam(c, points, 'rgba(20,10,22,0.16)', 4.5 * size);
    seam(c, points, 'rgba(20,10,22,0.4)', 1.3 * size);
  }
  fallOfLight(c, d, 1);
  seam(c, along(d, 0, 1, 1, 1), 'rgba(15,8,18,0.45)', 1.6 * size);
}

/** The pedlar's warm blanket, thick and woolly, over the top of the quilt and short enough to show it. */
export function warmBlanket(c: Ctx, quilt: Drape): void {
  const { size } = quilt;
  const d: Drape = {
    ...quilt,
    at: (u, v) => {
      const [x, y] = quilt.at(0.1 + u * 0.905, v * 0.8);
      return [x, y - size * (7 - v * 4)];
    },
    folds: quilt.folds.map((u) => (u - 0.1) / 0.905).filter((u) => u > 0.05),
  };
  hangingShadow(c, d, 9 * size);
  // Its thickness, seen at the hem and at the end by his chin.
  poly(c, piece(d, 0, 0, 1, 1).map(([x, y]): Point => [x, y + 4 * size]), tone(WOOL, -0.45));
  poly(c, piece(d, 0, 0, 1, 1), WOOL);
  for (const [from, to] of [[0.05, 0.085], [0.105, 0.12], [0.86, 0.875], [0.895, 0.93]] as const) poly(c, piece(d, from, 0, to, 1), CREAM);
  within(c, d, () => {
    // Woolly, with every hair lying along the cloth.
    for (let i = 0; i < 1500; i++) {
      const [x, y] = d.at(chance(i, 1, 9), chance(i, 2, 9));
      const [long, lean] = [size * (1.5 + chance(i, 3, 9) * 3), size * (chance(i, 4, 9) - 0.5) * 3];
      seam(c, [[x, y], [x + lean, y + long]], i % 2 ? 'rgba(255,235,225,0.13)' : 'rgba(40,12,30,0.15)', 0.8 * size);
    }
  });
  // Hardly any holes, and somebody has mended this one.
  const darn = [0.6, 0.52, 0.69, 0.8] as const;
  poly(c, piece(d, ...darn), BINDING);
  seam(c, piece(d, ...darn), CREAM, 1.5 * size, [3.4 * size, 2.6 * size]);
  fallOfLight(c, d, 0.85);
  // Big stitches along the hem.
  for (let i = 0; i < 46; i++) {
    const u = (i + 0.5) / 46;
    seam(c, along(d, u, 0.94, u, 1), 'rgba(226,207,159,0.75)', 1.3 * size);
  }
  seam(c, along(d, 0, 0.94, 1, 0.94), 'rgba(226,207,159,0.6)', 1.1 * size);
  seam(c, along(d, 0, 0, 1, 0), 'rgba(255,230,225,0.28)', 1.6 * size);
}
