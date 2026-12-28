import type { LevelId } from '../sim/levels/index.ts';

type Spot = readonly [x: number, y: number];

/** Where the painted-on things go in one level: roads, windows, candles and so on. */
export interface Scenery {
  /** Daylight with fog, and roofs on the buildings. Otherwise it is night, with candles. */
  day: boolean;
  /** Indoors, but in the daytime. */
  bright?: boolean;
  /** The carpet in each grand room, in tiles. */
  carpets?: readonly { x: number; y: number; w: number; h: number; colour: string }[];
  /** First row and number of rows of each road. */
  roads: readonly { top: number; rows: number }[];
  yard?: {
    top: number;
    rows: number;
    /** Trodden from, by way of, and to. */
    paths: readonly (readonly [Spot, Spot, Spot])[];
    /** With a radius in screen units. */
    puddles: readonly (readonly [x: number, y: number, r: number])[];
  };
  /** Candle brackets on the walls, which also light the rooms. */
  candles: readonly Spot[];
  windows: readonly Spot[];
  /** Windows with the moon outside, along the top wall. */
  moonlit: readonly number[];
  /** Placed by row of wall, `down` screen units below its top. */
  notices: readonly { x: number; y: number; down: number; lines: readonly string[] }[];
  doors?: readonly { x: number; y: number; colour: string }[];
  /** Doors in a wall on the right of a room, seen from the side. `x` is the inside of the wall, `y` the middle of the door. */
  sideDoors?: readonly { x: number; y: number; colour: string }[];
  /** Shop windows, `w` tiles wide. */
  shops?: readonly { x: number; y: number; w: number; colour: string; name: string }[];
  /** Chimney stacks on the roofs, and the lines where two slopes meet. */
  chimneys?: readonly Spot[];
  ridges?: readonly { x: number; to: number; y: number }[];
}

export const SCENERY: Record<LevelId, Scenery> = {
  house: {
    day: false,
    bright: true,
    roads: [],
    yard: {
      top: 28,
      rows: 7,
      paths: [[[22.5, 28.6], [19, 30.5], [16, 32]], [[33.5, 28.6], [27, 31], [16, 32]]],
      puddles: [[24, 33.4, 40], [33, 31.4, 46], [5.4, 33.6, 34]],
    },
    carpets: [
      { x: 22, y: 1, w: 8, h: 6, colour: '#46587a' }, { x: 31, y: 1, w: 8, h: 6, colour: '#5a3a3a' },
      { x: 1, y: 8, w: 16, h: 6, colour: '#3f5f4c' }, { x: 22, y: 8, w: 17, h: 6, colour: '#7a4a5c' },
      { x: 1, y: 15, w: 16, h: 6, colour: '#7d3a35' },
    ],
    candles: [[3.45, 0], [7.4, 0], [12.9, 0], [19.5, 0], [24.8, 0], [7.4, 7], [14.4, 7], [27.4, 7], [33.4, 7], [5.6, 14], [12.8, 14], [24, 14], [36, 14], [7, 21], [14.6, 21], [22, 21], [33.4, 21]],
    windows: [
      [2, 0], [4.7, 0], [8.1, 0], [9.9, 0], [11.5, 0], [14, 0], [16.1, 0], [27.6, 0], [36.6, 0], [9.9, 7], [25.8, 7], [37, 7], [9.8, 14], [16, 14],
      [3, 28], [8, 28], [13, 28], [18, 28], [26, 28], [30, 28], [36.6, 28],
    ],
    moonlit: [],
    notices: [
      { x: 25.8, y: 21, down: 15, lines: ['NO WHISTLING', 'NO HUMMING'] },
      { x: 10, y: 21, down: 15, lines: ['CAKES ARE', 'COUNTED'] },
      { x: 35.8, y: 21, down: 15, lines: ['WASH HANDS', 'then feet'] },
    ],
    sideDoors: [{ x: 39, y: 17.9, colour: '#2f4f45' }],
  },
  workhouse: {
    day: false,
    roads: [{ top: 31, rows: 3 }],
    yard: {
      top: 20,
      rows: 9,
      // The way people walk: doors to gate.
      paths: [[[17.5, 20], [15, 25.5], [5, 28.6]], [[34.5, 20], [24, 23.5], [5, 28.6]]],
      puddles: [[20, 22.6, 46], [30.2, 26.2, 60], [7.8, 24.2, 38], [36, 20.8, 30]],
    },
    candles: [
      [2.6, 0], [6.3, 0], [10.1, 0], [15.2, 0], [19.6, 0], [30.4, 0], [36.6, 0],
      [3.4, 8], [14.4, 8], [20.8, 8], [30.9, 8], [37.2, 8], [3, 12], [11.6, 12], [17.6, 12], [23.2, 12], [29.2, 12], [37.4, 12],
    ],
    windows: [
      [1, 28], [9.3, 28], [13.6, 28], [18.4, 28], [23, 28], [27.4, 28], [32, 28], [36.6, 28],
      [3.6, 19], [8.4, 19], [13.4, 19], [22.6, 19], [27, 19], [31, 19], [37.4, 19],
    ],
    moonlit: [4.35, 8.15],
    notices: [
      { x: 8, y: 12, down: 15, lines: ['BE GRATEFUL', 'BE QUIET'] },
      { x: 18.9, y: 8, down: 15, lines: ['NO SECONDS', 'NO THIRDS'] },
      { x: 23.8, y: 8, down: 15, lines: ['NO FUN', 'on Sundays'] },
      { x: 15, y: 28, down: 16, lines: ['MISSING', 'one teaspoon'] },
    ],
  },
  streets: {
    day: true,
    roads: [{ top: 5, rows: 3 }, { top: 23, rows: 3 }],
    candles: [],
    windows: [
      [1.6, 3], [5.4, 3], [8.3, 3], [15.2, 3], [24.6, 3], [29.1, 3], [34.6, 3], [38, 3],
      [1.4, 21], [6.4, 21], [11.4, 21], [33.6, 21],
      [2.4, 11], [5, 11], [2.4, 17], [5.2, 17],
    ],
    moonlit: [],
    notices: [
      { x: 10.4, y: 21, down: 16, lines: ['LOST DOG', 'answers to cake'] },
      { x: 22.6, y: 3, down: 16, lines: ['NO LOITERING', 'or skipping'] },
      { x: 33.1, y: 21, down: 16, lines: ['WANTED', 'more fog'] },
    ],
    doors: [
      { x: 3.5, y: 3, colour: '#4c6350' }, { x: 27.5, y: 3, colour: '#3c4760' }, { x: 36.5, y: 3, colour: '#6d3b36' },
      { x: 3.7, y: 17, colour: '#5c4a35' },
    ],
    shops: [
      { x: 17.2, y: 3, w: 5, colour: '#5b3a52', name: 'Buttons & Bows' },
      { x: 12.6, y: 3, w: 2.2, colour: '#3f5a4c', name: 'Teas' },
      { x: 25.6, y: 3, w: 1.6, colour: '#3c4760', name: 'Bank' },
    ],
    chimneys: [
      [3, 1.4], [8, 1.3], [14, 1.4], [18.5, 1.2], [23.5, 1.4], [28.6, 1.2], [35.4, 1.3],
      [2.4, 10], [5.8, 10], [3.6, 16.6], [11.4, 11], [11.5, 18], [34.4, 12], [34.5, 19],
      [2.6, 29], [2.4, 33], [10, 29.4], [13.6, 32], [32.4, 29], [38, 31],
    ],
    ridges: [
      { x: 0, to: 10, y: 1.5 }, { x: 12, to: 30, y: 1.5 }, { x: 33, to: 40, y: 1.5 },
      { x: 0, to: 8, y: 9.9 }, { x: 0, to: 5, y: 29.6 }, { x: 7, to: 16, y: 29.6 }, { x: 7, to: 16, y: 32.6 }, { x: 36, to: 40, y: 29.6 }, { x: 30, to: 34, y: 29.6 },
    ],
  },
};
