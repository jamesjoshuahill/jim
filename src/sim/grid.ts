import { LEGEND, type TileInfo } from './tiles.ts';

/** Positions are measured in tiles; the centre of tile (3, 4) is (3.5, 4.5). */
export interface Vec {
  x: number;
  y: number;
}

export const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);
export const centre = (tx: number, ty: number): Vec => ({ x: tx + 0.5, y: ty + 0.5 });

const OUTSIDE: TileInfo = LEGEND['#']!;

export class Grid {
  readonly width: number;
  readonly height: number;
  gateOpen = false;
  private readonly tiles: TileInfo[];

  constructor(rows: readonly string[]) {
    this.height = rows.length;
    this.width = rows[0]?.length ?? 0;
    this.tiles = rows.flatMap((row, y) => {
      if (row.length !== this.width) {
        throw new Error(`Map row ${y} is ${row.length} wide, expected ${this.width}`);
      }
      return [...row].map((ch) => {
        const info = LEGEND[ch];
        if (!info) throw new Error(`Unknown map character "${ch}" in row ${y}`);
        return info;
      });
    });
  }

  at(tx: number, ty: number): TileInfo {
    if (tx < 0 || ty < 0 || tx >= this.width || ty >= this.height) return OUTSIDE;
    return this.tiles[ty * this.width + tx]!;
  }

  solid(tx: number, ty: number): boolean {
    const t = this.at(tx, ty);
    return t.kind === 'gate' ? !this.gateOpen : t.solid;
  }

  opaque(tx: number, ty: number): boolean {
    const t = this.at(tx, ty);
    return t.kind === 'gate' ? !this.gateOpen : t.opaque;
  }

  /** Adults keep to their own patch: they never step through the gate, even open. */
  solidForGuards(tx: number, ty: number): boolean {
    return this.at(tx, ty).solid;
  }

  *each(): Generator<{ tx: number; ty: number; tile: TileInfo }> {
    for (let ty = 0; ty < this.height; ty++) {
      for (let tx = 0; tx < this.width; tx++) yield { tx, ty, tile: this.at(tx, ty) };
    }
  }
}
