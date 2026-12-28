import type { Piece } from '../sim/table.ts';
import { type Ctx, box, chance, curve, fade, grain, line, oval, poly, softShadow } from './shapes.ts';

/** Screen units for one unit of the table. */
export const SCALE = 88;
/** Pieces are drawn upright on a square this big, with the middle at its centre. */
export const PIECE_SIZE = 150;

const SILVER = ['#f4f4f6', '#a4a5ae'] as const;

/** The table from above: cloth, plates, and the edge of the carpet. */
export function paintTable(c: Ctx, w: number, h: number, cloth: { x: number; y: number; w: number; h: number }, plates: readonly { x: number; y: number }[]): void {
  box(c, 0, 0, w, h, 0, '#6d322e');
  for (let y = 0; y < h; y += 44) for (let x = (y / 44) % 2 ? 30 : 0; x < w; x += 60) poly(c, [[x, y - 11], [x + 11, y], [x, y + 11], [x - 11, y]], '#5a2724');
  grain(c, 0, 0, w, h, 5, 1.2);
  softShadow(c, cloth.x + cloth.w / 2 + 6, cloth.y + cloth.h / 2 + 16, cloth.w * 0.62, cloth.h * 0.72, 0.65);
  box(c, cloth.x - 12, cloth.y - 12, cloth.w + 24, cloth.h + 30, 14, '#5a2f22');
  box(c, cloth.x - 6, cloth.y - 6, cloth.w + 12, cloth.h + 12, 8, fade(c, cloth.x, cloth.y, cloth.x + cloth.w, cloth.y + cloth.h, '#f7f3ea', '#ece6d9', '#d9d2c2'));
  c.strokeStyle = 'rgba(142,47,58,0.5)';
  c.lineWidth = 3;
  c.strokeRect(cloth.x + 8, cloth.y + 8, cloth.w - 16, cloth.h - 16);
  // Creases from the linen cupboard.
  for (const t of [0.25, 0.5, 0.75]) line(c, [cloth.x + cloth.w * t, cloth.y, cloth.x + cloth.w * t, cloth.y + cloth.h], 'rgba(120,110,95,0.14)', 2);
  for (const { x, y } of plates) paintPlate(c, x, y);
}

function paintPlate(c: Ctx, x: number, y: number): void {
  oval(c, x + 4, y + 7, 62, 62, 'rgba(60,45,35,0.28)');
  oval(c, x, y, 62, 62, fade(c, x - 60, y - 60, x + 60, y + 60, '#ffffff', '#e4dfd4'));
  c.strokeStyle = '#3c5a86';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, 55, 0, Math.PI * 2);
  c.stroke();
  oval(c, x, y, 40, 40, '#efebe1');
  oval(c, x, y, 38, 38, '#fdfbf6');
  for (let i = 0; i < 12; i++) oval(c, x + Math.cos(i * 0.5236) * 48, y + Math.sin(i * 0.5236) * 48, 2.6, 2.6, '#3c5a86');
}

/** A corner of the same cloth with one plate on it, for showing how a place is laid. */
export function paintExample(c: Ctx, w: number, h: number, plate: { x: number; y: number }): void {
  box(c, 6, 8, w - 8, h - 8, 8, 'rgba(10,5,5,0.4)');
  box(c, 0, 0, w - 8, h - 8, 8, fade(c, 0, 0, w, h, '#f7f3ea', '#ece6d9', '#d9d2c2'));
  c.strokeStyle = 'rgba(142,47,58,0.5)';
  c.lineWidth = 3;
  c.strokeRect(12, 12, w - 32, h - 32);
  paintPlate(c, plate.x, plate.y);
}

export function paintPiece(c: Ctx, piece: Piece): void {
  const silver = fade(c, -8, 0, 8, 0, ...SILVER);
  c.translate(PIECE_SIZE / 2, PIECE_SIZE / 2);
  if (piece === 'wineGlass' || piece === 'waterGlass') {
    paintGlass(c, piece === 'wineGlass');
    return;
  }
  // Pudding things are smaller.
  if (piece === 'dessertFork' || piece === 'dessertSpoon') c.scale(0.8, 0.8);
  oval(c, 3, 5, 9, 56, 'rgba(60,45,35,0.22)');
  line(c, [0, 4, 0, 50], silver, 6);
  oval(c, 0, 48, 6, 9, silver);
  switch (piece) {
    case 'knife':
      c.beginPath();
      c.moveTo(-5, 8);
      c.lineTo(-5, -44);
      c.quadraticCurveTo(-3, -58, 5, -60);
      c.quadraticCurveTo(8, -30, 5, 8);
      c.closePath();
      c.fillStyle = silver;
      c.fill();
      line(c, [-3, -42, -3, 4], 'rgba(90,92,105,0.4)', 1.2);
      break;
    case 'fishKnife':
      // Broad and blunt, with a notch near the point and a fish scratched on it.
      c.beginPath();
      c.moveTo(-4, 8);
      c.quadraticCurveTo(-15, -14, -11, -36);
      c.lineTo(-6, -40);
      c.quadraticCurveTo(-5, -52, 5, -58);
      c.quadraticCurveTo(13, -26, 4, 8);
      c.closePath();
      c.fillStyle = silver;
      c.fill();
      oval(c, -1, -22, 3.6, 8, 'rgba(70,85,115,0.55)');
      poly(c, [[-1, -16], [-5, -8], [3, -8]], 'rgba(70,85,115,0.55)');
      break;
    case 'fork':
      box(c, -10, -30, 20, 26, 8, silver);
      for (const x of [-8, -2.7, 2.7, 8]) line(c, [x, -26, x, -56], '#b4b5bd', 3.4);
      break;
    case 'fishFork':
      // Three fat prongs, and the same fish.
      box(c, -13, -34, 26, 34, 11, silver);
      for (const x of [-9.5, 0, 9.5]) line(c, [x, -30, x, -50], '#b4b5bd', 5.5);
      oval(c, 0, -19, 3.6, 7, 'rgba(70,85,115,0.55)');
      poly(c, [[0, -14], [-4, -7], [4, -7]], 'rgba(70,85,115,0.55)');
      break;
    case 'dessertFork':
      box(c, -9, -30, 18, 26, 8, silver);
      for (const x of [-7, 0, 7]) line(c, [x, -26, x, -56], '#b4b5bd', 3.6);
      break;
    case 'soupSpoon':
      // Round, where a pudding spoon is long.
      oval(c, 0, -34, 20, 21, silver);
      oval(c, 0, -35, 15.5, 16, '#b4b5bd');
      curve(c, [-9, -44], [-13, -34], [-6, -25], 'rgba(255,255,255,0.8)', 2.6);
      break;
    case 'dessertSpoon':
      oval(c, 0, -34, 13, 22, silver);
      oval(c, 0, -35, 9, 16.5, '#b4b5bd');
      curve(c, [-5, -44], [-7, -34], [-3, -25], 'rgba(255,255,255,0.8)', 2.4);
      break;
  }
}

/** From above, but tipped a little so that it looks like one. Wine is tall and red, water wide and clear. */
function paintGlass(c: Ctx, wine: boolean): void {
  const r = wine ? 16 : 21;
  const top = wine ? -40 : -32;
  oval(c, 5, 34, r + 4, 9, 'rgba(60,45,35,0.24)');
  oval(c, 0, 31, r - 1, 7.5, 'rgba(165,195,212,0.9)');
  line(c, [0, 30, 0, 4], 'rgba(150,182,200,0.95)', 5);
  const bowl = (y: number, half: number, fill: string): void => {
    c.beginPath();
    c.moveTo(-half, y);
    c.quadraticCurveTo(-half - 1, 5, 0, 7);
    c.quadraticCurveTo(half + 1, 5, half, y);
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  };
  bowl(top, r, 'rgba(176,206,222,0.85)');
  oval(c, 0, top, r, 7, 'rgba(120,155,178,0.95)');
  oval(c, 0, top + 1, r - 4, 4.6, 'rgba(210,230,240,0.95)');
  bowl(-20, r - 1.5, wine ? '#7d1f33' : '#8fc3de');
  oval(c, 0, -20, r - 1.5, 5, wine ? '#a53a4e' : '#c3e4f2');
  curve(c, [-r + 6, -14], [-r + 6, -5], [-6, 0], 'rgba(255,255,255,0.75)', 2.6);
}

/** The card the menu is written on, with a curly gold edge. */
export function paintMenu(c: Ctx, w: number, h: number): void {
  box(c, 6, 8, w - 8, h - 8, 3, 'rgba(10,5,5,0.4)');
  box(c, 0, 0, w - 8, h - 8, 3, fade(c, 0, 0, w, h, '#f6efdc', '#e2d6b2'));
  for (let i = 0; i < 60; i++) oval(c, 10 + chance(i, 1) * (w - 28), 10 + chance(i, 2) * (h - 28), 2 + chance(i, 3) * 8, 2 + chance(i, 4) * 5, 'rgba(150,120,70,0.05)');
  const gold = '#a98237';
  c.strokeStyle = gold;
  c.lineWidth = 2.5;
  c.strokeRect(14, 14, w - 36, h - 36);
  c.lineWidth = 1;
  c.strokeRect(20, 20, w - 48, h - 48);
  for (const [x, y, sx, sy] of [[14, 14, 1, 1], [w - 22, 14, -1, 1], [14, h - 22, 1, -1], [w - 22, h - 22, -1, -1]] as const) {
    c.save();
    c.translate(x, y);
    c.scale(sx, sy);
    curve(c, [8, 44], [12, 12], [44, 8], gold, 2.5);
    curve(c, [14, 30], [30, 30], [30, 14], gold, 2);
    oval(c, 19, 19, 3.5, 3.5, gold);
    c.restore();
  }
}
