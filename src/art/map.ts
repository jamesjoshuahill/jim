import type { Grid } from '../sim/grid.ts';
import type { LevelDef } from '../sim/level.ts';
import type { TileKind } from '../sim/tiles.ts';
import { type Ctx, TILE as T, box, glow, line, oval, speckle } from './shapes.ts';

const INK = '#2a2230';
const GROUND: readonly TileKind[] = ['floor', 'cobble', 'pavement', 'road', 'exit'];

/** Paints the whole level, except things that change (food, key, gate). */
export function paintMap(c: Ctx, level: LevelDef, grid: Grid): void {
  c.lineWidth = 2.5;
  for (const { tx, ty, tile } of grid.each()) {
    if (tile.kind !== 'wall') paintGround(c, groundUnder(grid, tx, ty), tx, ty);
  }
  for (const { tx, ty, tile } of grid.each()) {
    if (tile.kind === 'wall') paintWall(c, grid, tx, ty);
  }
  for (const { tx, ty, tile } of grid.each()) {
    // Soft shadow where the floor meets a wall above it.
    if (tile.kind !== 'wall' && grid.at(tx, ty - 1).kind === 'wall') {
      c.fillStyle = 'rgba(20,12,30,0.28)';
      c.fillRect(tx * T, ty * T, T, 10);
    }
    c.save();
    c.translate(tx * T, ty * T);
    c.lineWidth = 2.5;
    paintProp(c, tile.kind, tx, ty);
    c.restore();
  }
  for (const sign of level.signs) paintSign(c, sign.text, (sign.tx + 0.5) * T, sign.ty * T + 12);
  paintLights(c, grid);
}

/** Furniture stands on whatever ground is beside it. */
function groundUnder(grid: Grid, tx: number, ty: number): TileKind {
  const own = grid.at(tx, ty).kind;
  if (GROUND.includes(own)) return own;
  if (own === 'gate') return 'cobble';
  for (let r = 1; r < 6; r++) {
    for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]] as const) {
      const kind = grid.at(tx + dx, ty + dy).kind;
      if (GROUND.includes(kind)) return kind;
    }
  }
  return 'floor';
}

function paintGround(c: Ctx, kind: TileKind, tx: number, ty: number): void {
  const x = tx * T;
  const y = ty * T;
  const s = speckle(tx, ty);
  if (kind === 'floor') {
    for (let i = 0; i < 4; i++) {
      c.fillStyle = `hsl(28 ${28 + speckle(tx >> 1, ty, i) * 8}% ${34 + speckle(tx >> 1, ty, i + 9) * 6}%)`;
      c.fillRect(x, y + i * 16, T, 16);
      c.fillStyle = 'rgba(30,15,15,0.35)';
      c.fillRect(x, y + i * 16, T, 1.5);
      if ((tx * 3 + i * 5 + ty) % 4 === 0) c.fillRect(x + 20 + s * 24, y + i * 16, 1.5, 16);
    }
  } else if (kind === 'cobble') {
    c.fillStyle = '#3a4152';
    c.fillRect(x, y, T, T);
    for (let i = 0; i < 9; i++) {
      const cx = x + 11 + (i % 3) * 21 + (Math.floor(i / 3) % 2) * 5;
      const cy = y + 11 + Math.floor(i / 3) * 21;
      oval(c, cx, cy, 9.5, 8.5, `hsl(222 15% ${34 + speckle(tx, ty, i) * 8}%)`);
    }
    if (s > 0.9) line(c, [x + 20, y + 50, x + 17, y + 40, x + 20, y + 50, x + 24, y + 39], '#5f8a55', 3);
  } else if (kind === 'pavement' || kind === 'exit') {
    c.fillStyle = `hsl(230 9% ${41 + s * 4}%)`;
    c.fillRect(x, y, T, T);
    c.strokeStyle = 'rgba(20,20,40,0.35)';
    c.lineWidth = 2;
    c.strokeRect(x + 1, y + 1, T - 2, T - 2);
    if (kind === 'exit') {
      c.fillStyle = 'rgba(255,214,110,0.35)';
      c.fillRect(x, y, T, T);
    }
  } else {
    c.fillStyle = '#2f2f3d';
    c.fillRect(x, y, T, T);
    for (let i = 0; i < 8; i++) {
      box(c, x + (i % 2) * 32 + (Math.floor(i / 2) % 2) * 8 - 4, y + Math.floor(i / 2) * 16 + 2, 28, 12, 4,
        `hsl(240 10% ${23 + speckle(tx, ty, i) * 5}%)`);
    }
  }
}

function paintWall(c: Ctx, grid: Grid, tx: number, ty: number): void {
  const x = tx * T;
  const y = ty * T;
  c.fillStyle = '#29222f';
  c.fillRect(x, y, T, T);
  const below = grid.at(tx, ty + 1).kind;
  if (below === 'wall' || ty === grid.height - 1) return;

  // The front of the wall, seen at a slant.
  const outdoors = !['floor'].includes(groundUnder(grid, tx, ty + 1));
  const top = 20;
  c.fillStyle = outdoors ? '#7a4a3f' : '#6f7a68';
  c.fillRect(x, y + top, T, T - top);
  if (outdoors) {
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 3; i++) {
        box(c, x + i * 22 + (row % 2) * 8 - 4, y + top + row * 11 + 1, 19, 9, 1.5, `hsl(12 34% ${33 + speckle(tx, ty, row * 3 + i) * 9}%)`);
      }
    }
  } else {
    c.fillStyle = '#54402f';
    c.fillRect(x, y + 46, T, 18);
    c.fillStyle = 'rgba(0,0,0,0.2)';
    c.fillRect(x, y + 46, T, 2);
    c.fillRect(x + 31, y + 48, 2, 16);
  }
  c.fillStyle = '#463a4d';
  c.fillRect(x, y + top - 5, T, 5);

  // A lit window here and there, looking on to the yard and the street.
  if (outdoors && tx % 5 === 2 && grid.at(tx - 1, ty).kind === 'wall' && grid.at(tx + 1, ty).kind === 'wall') {
    box(c, x + 16, y + 24, 32, 28, 3, '#f4c867', INK);
    line(c, [x + 32, y + 25, x + 32, y + 51], INK, 2.5);
    line(c, [x + 17, y + 38, x + 47, y + 38], INK, 2.5);
  }
}

function paintProp(c: Ctx, kind: TileKind, tx: number, ty: number): void {
  const wood = '#8a5a34';
  const darkWood = '#5e3b26';
  switch (kind) {
    case 'bed':
    case 'hideBed': {
      const hide = kind === 'hideBed';
      box(c, 6, 2, 52, 60, 6, darkWood, INK);
      box(c, 11, 8, 42, 16, 6, '#e9e2d0', INK);
      box(c, 9, 22, 46, hide ? 24 : 36, 5, hide ? '#7d5a86' : '#7f8794', INK);
      line(c, [14, 32, 50, 32], 'rgba(255,255,255,0.25)', 3);
      if (hide) {
        // The dark gap under a rumpled blanket says "get in here".
        box(c, 11, 46, 42, 13, 4, '#17121c');
        line(c, [10, 46, 18, 50, 26, 46, 36, 51, 46, 46, 54, 49], '#7d5a86', 5);
      }
      break;
    }
    case 'table':
    case 'foodtable':
      box(c, 0, 6, 64, 50, 3, darkWood);
      box(c, 0, 4, 64, 42, 3, wood);
      line(c, [4, 18, 60, 18], 'rgba(50,25,10,0.35)', 2);
      line(c, [4, 32, 60, 32], 'rgba(50,25,10,0.35)', 2);
      if (kind === 'table' && speckle(tx, ty) > 0.45) {
        oval(c, 32, 24, 11, 8, '#c9c2b2', INK);
        oval(c, 32, 23, 7, 4.5, '#9c937f');
      }
      break;
    case 'shelf':
      box(c, 3, -14, 58, 74, 3, darkWood, INK);
      for (let row = 0; row < 3; row++) {
        c.fillStyle = '#2f1f1a';
        c.fillRect(8, -8 + row * 22, 48, 17);
        for (let i = 0; i < 6; i++) {
          const h = 9 + speckle(tx + i, ty, row) * 6;
          c.fillStyle = ['#a8493f', '#3f6d75', '#c49a45', '#6a5a86'][Math.floor(speckle(tx, ty + i, row) * 4)]!;
          c.fillRect(10 + i * 7.6, 9 + row * 22 - h, 6, h);
        }
      }
      break;
    case 'stove':
      box(c, 1, 0, 62, 58, 3, '#3b3d47', INK);
      box(c, 4, 2, 56, 24, 3, '#565966');
      if (tx % 2) {
        oval(c, 32, 12, 17, 9, '#b0704a', INK);
        oval(c, 32, 9, 13, 5.5, '#c9b27a');
      } else {
        box(c, 16, 32, 32, 18, 4, '#f0843c', INK);
        line(c, [22, 46, 26, 37, 31, 45, 36, 36, 42, 46], '#ffd25e', 3);
      }
      break;
    case 'tub':
      oval(c, 32, 38, 29, 22, darkWood, INK);
      oval(c, 32, 30, 29, 19, wood, INK);
      oval(c, 32, 30, 23, 13, '#8fc0cf');
      for (const [x, y] of [[22, 27], [31, 24], [40, 29], [28, 33]] as const) oval(c, x, y, 6, 5, '#eef6f7');
      break;
    case 'sheet':
      line(c, [0, 2, 64, 2], '#d8c9a4', 3);
      box(c, 1, 2, 62, 56, 3, speckle(tx, ty) > 0.5 ? '#e6e1d3' : '#d3dbe0', 'rgba(60,50,80,0.5)');
      line(c, [18, 10, 16, 52], 'rgba(90,90,120,0.25)', 4);
      line(c, [42, 8, 45, 50], 'rgba(90,90,120,0.25)', 4);
      box(c, 10, -3, 5, 11, 2, wood);
      box(c, 48, -3, 5, 11, 2, wood);
      break;
    case 'crate':
      box(c, 3, -8, 58, 68, 3, darkWood, INK);
      box(c, 3, -8, 58, 34, 3, '#a87443', INK);
      line(c, [10, 34, 54, 54], wood, 6);
      line(c, [10, 54, 54, 34], wood, 6);
      line(c, [8, 9, 56, 9], 'rgba(50,25,10,0.4)', 2);
      break;
    case 'well': {
      // Four tiles make one well.
      const left = tx % 2 === 1;
      const top = ty % 2 === 1;
      c.save();
      c.beginPath();
      c.rect(0, 0, T, T);
      c.clip();
      c.translate(left ? 0 : -T, top ? 0 : -T);
      oval(c, 64, 70, 58, 52, '#59606f', INK);
      oval(c, 64, 60, 58, 48, '#8a91a0', INK);
      oval(c, 64, 60, 40, 32, '#1b2433', INK);
      oval(c, 64, 68, 30, 18, '#35546d');
      line(c, [10, 40, 118, 40], darkWood, 9);
      line(c, [64, 42, 64, 66], '#d8c9a4', 3);
      box(c, 54, 62, 20, 16, 3, wood, INK);
      c.restore();
      break;
    }
    case 'cart':
      box(c, 0, -10, 64, 54, 2, '#4d6b57', INK);
      line(c, [2, 8, 62, 8], '#a9bd8e', 3);
      oval(c, 32, 44, 17, 17, darkWood, INK);
      oval(c, 32, 44, 11, 11, '#2f2f3d');
      line(c, [20, 44, 44, 44], wood, 3);
      line(c, [32, 32, 32, 56], wood, 3);
      break;
    case 'bell':
      box(c, 10, 40, 44, 18, 3, darkWood, INK);
      line(c, [14, 42, 14, 2, 50, 2, 50, 42], wood, 6);
      c.beginPath();
      c.moveTo(18, 34);
      c.quadraticCurveTo(24, 28, 24, 18);
      c.quadraticCurveTo(32, 2, 40, 18);
      c.quadraticCurveTo(40, 28, 46, 34);
      c.closePath();
      c.fillStyle = '#e2b13f';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.stroke();
      oval(c, 32, 37, 4, 4, INK);
      break;
    case 'keyhook':
      box(c, 6, 4, 52, 52, 4, darkWood, INK);
      box(c, 10, 6, 44, 32, 3, '#a87443');
      break;
    case 'hideCupboard':
      box(c, 4, -16, 56, 76, 4, '#6b4a6e', INK);
      box(c, 9, -10, 21, 64, 3, '#86608a', INK);
      box(c, 34, -10, 21, 64, 3, '#17121c', INK);
      oval(c, 26, 22, 3, 3, '#e2b13f');
      break;
    case 'hideBasket':
      box(c, 6, 14, 52, 44, 12, '#b98d4f', INK);
      for (let i = 0; i < 3; i++) line(c, [10, 28 + i * 10, 54, 28 + i * 10], '#8d6533', 3);
      oval(c, 32, 16, 27, 11, '#8d6533', INK);
      oval(c, 24, 12, 13, 8, '#f0ebdd');
      oval(c, 41, 13, 13, 8, '#a89bc0');
      break;
    case 'hideBarrel':
      box(c, 9, 0, 46, 58, 14, '#9a6a3c', INK);
      line(c, [10, 22, 54, 22], '#565966', 5);
      line(c, [10, 44, 54, 44], '#565966', 5);
      oval(c, 32, 6, 22, 10, '#6e4726', INK);
      oval(c, 32, 7, 16, 6, '#17121c');
      break;
    case 'exit':
      line(c, [16, 32, 46, 32], '#ffe08a', 7);
      line(c, [34, 19, 48, 32, 34, 45], '#ffe08a', 7);
      break;
  }
}

function paintSign(c: Ctx, text: string, x: number, y: number): void {
  c.font = 'bold 15px Georgia, serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const w = c.measureText(text).width + 20;
  c.lineWidth = 2;
  box(c, x - w / 2, y - 11, w, 22, 4, '#e9d9b0', INK);
  c.fillStyle = INK;
  c.fillText(text, x, y + 1);
}

function paintLights(c: Ctx, grid: Grid): void {
  for (const { tx, ty, tile } of grid.each()) {
    const x = (tx + 0.5) * T;
    const y = (ty + 0.5) * T;
    if (tile.kind === 'stove' && tx % 2 === 0) glow(c, x, y + 20, 130, 'rgba(255,130,40,0.22)');
    if (tile.kind === 'exit') glow(c, x, y, 190, 'rgba(255,200,90,0.4)');
    if (tile.kind !== 'wall' || grid.at(tx, ty + 1).kind === 'wall') continue;
    const under = grid.at(tx, ty + 1).kind;
    if (under === 'pavement' && tx % 8 === 0) {
      line(c, [x, y - 4, x, y + 6], '#1d1a24', 6);
      box(c, x - 9, y - 22, 18, 20, 4, '#ffe08a', '#1d1a24');
      glow(c, x, y + 20, 210, 'rgba(255,190,90,0.34)');
    } else if (under === 'floor' && tx % 6 === 3) {
      box(c, x - 3, y, 6, 12, 2, '#f3ead2');
      oval(c, x, y - 5, 4, 7, '#ffd25e');
      glow(c, x, y + 20, 170, 'rgba(255,170,80,0.26)');
    }
  }
}
