import { SPOTS, type Piece, type TableDef } from '../sim/table.ts';
import { type Ctx, box, chance, curve, fade, grain, line, oval, poly, softShadow, tone } from './shapes.ts';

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
  for (const { x, y } of plates) {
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
}

export function paintPiece(c: Ctx, piece: Piece): void {
  const silver = fade(c, -8, 0, 8, 0, ...SILVER);
  c.translate(PIECE_SIZE / 2, PIECE_SIZE / 2);
  if (piece !== 'glass') {
    oval(c, 3, 5, 9, 56, 'rgba(60,45,35,0.22)');
    line(c, [0, 4, 0, 50], silver, 6);
    oval(c, 0, 48, 6, 9, silver);
  }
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
    case 'fork':
      box(c, -10, -30, 20, 26, 8, silver);
      for (const x of [-8, -2.7, 2.7, 8]) line(c, [x, -26, x, -56], '#b4b5bd', 3.4);
      break;
    case 'spoon':
      oval(c, 0, -34, 13, 22, silver);
      oval(c, 0, -35, 9, 16.5, '#b4b5bd');
      curve(c, [-5, -44], [-7, -34], [-3, -25], 'rgba(255,255,255,0.8)', 2.4);
      break;
    case 'glass':
      // From above, but tipped a little so that it looks like one.
      oval(c, 5, 34, 25, 10, 'rgba(60,45,35,0.24)');
      oval(c, 0, 31, 20, 8, 'rgba(165,195,212,0.9)');
      line(c, [0, 30, 0, 4], 'rgba(150,182,200,0.95)', 5);
      c.beginPath();
      c.moveTo(-21, -36);
      c.quadraticCurveTo(-22, 5, 0, 7);
      c.quadraticCurveTo(22, 5, 21, -36);
      c.closePath();
      c.fillStyle = 'rgba(176,206,222,0.85)';
      c.fill();
      oval(c, 0, -36, 21, 8, 'rgba(120,155,178,0.95)');
      oval(c, 0, -35, 17, 5.6, 'rgba(210,230,240,0.95)');
      curve(c, [-14, -24], [-14, -6], [-6, 0], 'rgba(255,255,255,0.9)', 3);
      break;
  }
}

/** Mr Starch's own drawing of how it should be, in ink. */
export function paintDrawing(c: Ctx, w: number, h: number, drawing: TableDef['drawing']): void {
  box(c, 6, 8, w - 8, h - 8, 3, 'rgba(10,5,5,0.4)');
  box(c, 0, 0, w - 8, h - 8, 3, fade(c, 0, 0, w, h, '#f1e8d0', '#dccfa8'));
  for (let i = 0; i < 40; i++) oval(c, chance(i, 1) * w, chance(i, 2) * h, 2 + chance(i, 3) * 8, 2 + chance(i, 4) * 5, 'rgba(150,120,70,0.05)');
  const ink = '#3a3040';
  c.save();
  c.translate((w - 8) / 2, h * 0.6);
  const k = w / 5.2;
  c.strokeStyle = ink;
  c.lineWidth = 2.6;
  for (const r of [0.68, 0.46]) {
    c.beginPath();
    c.arc(0, 0, r * k, 0, Math.PI * 2);
    c.stroke();
  }
  for (const [piece, spot] of Object.entries(drawing) as [Piece, keyof typeof SPOTS][]) {
    const at = SPOTS[spot];
    c.save();
    c.translate(at.x * k, at.y * k);
    c.scale(k / 100, k / 100);
    if (piece !== 'glass') line(c, [0, 0, 0, 50], ink, 5);
    if (piece === 'knife') poly(c, [[-5, 6], [-5, -44], [4, -58], [7, -30], [5, 6]], ink);
    if (piece === 'fork') {
      line(c, [-9, -50, -9, -20, 0, -8, 9, -20, 9, -50], ink, 4);
      line(c, [0, -50, 0, 4], ink, 4);
    }
    if (piece === 'spoon') oval(c, 0, -32, 12, 21, ink);
    if (piece === 'glass') {
      line(c, [-20, -34, -14, -4, 0, 4, 14, -4, 20, -34, -20, -34], ink, 4);
      line(c, [0, 4, 0, 30], ink, 4);
      line(c, [-16, 31, 16, 31], ink, 4);
    }
    c.restore();
  }
  c.restore();
  c.fillStyle = ink;
  c.textAlign = 'center';
  c.font = 'italic bold 21px Georgia, serif';
  c.fillText('Like THIS.', (w - 8) / 2, 36);
  line(c, [w / 2 - 52, 43, w / 2 + 42, 41], tone('#8e2f3a', 0), 2);
}
