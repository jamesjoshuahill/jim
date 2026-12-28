import { type Ctx, TILE, blob, box, curve, drum, fade, line, oval, poly, tone } from './shapes.ts';

/** Small pictures, each drawn on a 40 by 40 square. */
export const ITEMS: Record<string, (c: Ctx) => void> = {
  key(c) {
    const brass = fade(c, 0, 10, 0, 32, '#f3d88f', '#a87f33');
    c.beginPath();
    c.arc(11, 20, 6, 0, Math.PI * 2);
    c.strokeStyle = brass;
    c.lineWidth = 3.6;
    c.stroke();
    line(c, [17, 20, 34, 20], brass, 3.4);
    line(c, [29, 21, 29, 27], brass, 3);
    line(c, [33.5, 21, 33.5, 26], brass, 3);
  },
  'currant bun'(c) {
    oval(c, 21, 26, 12, 6.5, 'rgba(15,8,8,0.4)');
    oval(c, 20, 22, 11.5, 8.6, fade(c, 12, 14, 28, 30, '#d29a58', '#a8672f', '#6e3f1d'));
    for (const [x, y] of [[15, 20], [21, 17], [26, 21], [19, 24]] as const) oval(c, x, y, 1.3, 1.1, '#2c1a18');
    curve(c, [13, 18], [17, 14], [22, 14.6], 'rgba(255,235,200,0.5)', 1.6);
  },
  'pork pie'(c) {
    c.save();
    c.translate(20, 27);
    drum(c, 12.5, 0.55, 9, '#a8703a', 0.6);
    oval(c, 0, -9, 13, 7.2, fade(c, -10, -15, 10, -3, '#dba663', '#a56c36'));
    for (let i = 0; i < 12; i++) oval(c, Math.cos(i * 0.524) * 12, -9 + Math.sin(i * 0.524) * 6.5, 1.9, 1.4, '#c48a4a');
    oval(c, 0, -9.5, 1.8, 1.2, '#4a2a18');
    c.restore();
  },
  'string of sausages'(c) {
    curve(c, [6, 16], [16, 34], [34, 19], 'rgba(15,8,8,0.35)', 8);
    for (const [x, y, turn] of [[10, 18, 0.9], [19, 25, 0.1], [29, 21, -0.7]] as const) {
      oval(c, x, y, 6.6, 4, fade(c, x, y - 4, x, y + 4, '#b86a52', '#74342a'), turn);
      oval(c, x - 1, y - 1.5, 3, 0.9, 'rgba(255,220,200,0.4)', turn);
    }
  },
  'bowl of cold gruel'(c) {
    c.save();
    c.translate(20, 25);
    drum(c, 11.5, 0.5, 5, '#6d665b', -2);
    oval(c, 0, -5, 12, 6.6, '#8e8779');
    oval(c, 0, -5, 9.8, 5, '#a59c7c');
    line(c, [5, -5, 15, -15], '#9b978e', 1.8);
    c.restore();
  },
  'jam tart'(c) {
    oval(c, 21, 25, 12, 7, 'rgba(15,8,8,0.4)');
    oval(c, 20, 22, 11.6, 7.8, fade(c, 10, 14, 30, 30, '#d9a665', '#94602f'));
    oval(c, 20, 21, 7.8, 4.8, fade(c, 14, 17, 26, 26, '#a5283a', '#5e1222'));
    curve(c, [15, 20], [18, 17.6], [22, 18], 'rgba(255,220,225,0.6)', 1.3);
  },
  'heel of bread'(c) {
    oval(c, 21, 26, 12, 6, 'rgba(15,8,8,0.4)');
    poly(c, [[9, 26], [11, 15], [21, 11], [30, 17], [30, 27], [18, 30]], fade(c, 9, 12, 30, 30, '#a8723c', '#6e4523'));
    poly(c, [[11, 25], [13, 17], [21, 14], [24, 19], [22, 27], [17, 28]], '#c9b083');
  },
  'lump of cheese'(c) {
    oval(c, 21, 27, 12, 5, 'rgba(15,8,8,0.4)');
    poly(c, [[8, 21], [28, 13], [33, 20], [33, 28], [9, 29]], fade(c, 0, 13, 0, 29, '#e3bd62', '#a87c30'));
    poly(c, [[8, 21], [28, 13], [33, 20]], '#efd48b');
    for (const [x, y] of [[15, 25], [23, 24], [29, 26]] as const) oval(c, x, y, 1.8, 1.5, '#8d6526');
  },
  'baked potato'(c) {
    oval(c, 21, 27, 13, 5, 'rgba(15,8,8,0.4)');
    oval(c, 20, 21, 12.5, 8.4, fade(c, 10, 13, 28, 30, '#a5763f', '#59381d'), -0.15);
    poly(c, [[12, 20], [20, 15.5], [28, 18], [21, 21.5]], '#ead79a');
    box(c, 18, 15.5, 5, 4, 1, '#f4cf5e');
  },
  'plum pudding'(c) {
    oval(c, 21, 29, 14, 5, 'rgba(15,8,8,0.4)');
    oval(c, 20, 21, 12, 10.6, fade(c, 10, 12, 30, 31, '#7a4a30', '#2f1a14'));
    for (const [x, y] of [[13, 23], [18, 27], [25, 25], [28, 20]] as const) oval(c, x, y, 1.6, 1.4, '#170c0c');
    poly(c, [[10, 16], [14, 11], [20, 9.5], [27, 12], [30, 17], [26, 16], [24, 20], [20, 16], [15, 19]], '#ece3cf');
    oval(c, 20, 9, 2.4, 2.2, '#a5283a');
  },
  'rosy apple'(c) {
    oval(c, 21, 28, 10, 4, 'rgba(15,8,8,0.4)');
    oval(c, 20, 21, 9.6, 9, fade(c, 11, 13, 28, 30, '#c9543f', '#a12d2c', '#5e1a1c'));
    oval(c, 16, 17, 3, 2, 'rgba(255,230,210,0.45)', -0.5);
    curve(c, [20, 14], [20, 9], [23, 7], '#4a3428', 1.8);
    oval(c, 26, 9, 4, 1.9, '#6d7f45', -0.4);
  },
  'pail of water'(c) {
    c.save();
    c.translate(20, 32);
    drum(c, 9.5, 0.45, 16, '#77757a', -1);
    oval(c, 0, -16, 10.5, 4.8, '#a3a1a7');
    oval(c, 0, -15.6, 8.8, 3.7, fade(c, -8, -18, 8, -12, '#8fb0c0', '#4c6a7c'));
    c.restore();
    curve(c, [10, 16], [20, -6], [30, 16], '#4b4a50', 1.8);
  },
  'bowl of porridge'(c) {
    c.save();
    c.translate(20, 25);
    drum(c, 11.5, 0.5, 6, '#5b7186', -2);
    oval(c, 0, -6, 12, 6.6, '#8fa5b8');
    oval(c, 0, -6, 9.8, 5, '#e4d6b4');
    oval(c, 1, -6.4, 3.6, 1.8, '#b5743a');
    c.restore();
    for (const x of [16, 24]) curve(c, [x, 12], [x - 4, 7], [x + 1, 2], 'rgba(255,255,255,0.4)', 1.6);
  },
  'iced cake'(c) {
    oval(c, 21, 29, 15, 5, 'rgba(15,8,8,0.4)');
    c.save();
    c.translate(20, 29);
    drum(c, 12.5, 0.45, 13, '#e6c0c4');
    oval(c, 0, -13, 12.5, 5.8, '#f8eeee');
    for (let i = 0; i < 7; i++) oval(c, -11 + i * 3.7, -10 + Math.sin((i / 6) * Math.PI) * 4.6, 2.3, 3, '#f8eeee');
    oval(c, 0, -16, 3.2, 3, '#b5282f');
    c.restore();
  },
  'jug of milk'(c) {
    c.save();
    c.translate(19, 33);
    drum(c, 9, 0.45, 19, '#dcd8cf', 3);
    oval(c, 0, -19, 9, 4.2, '#c4bfb4');
    oval(c, 0, -18.6, 7.4, 3.2, '#fffdf6');
    line(c, [-5, -9, 5, -8], '#5b7186', 2);
    c.restore();
    curve(c, [28, 17], [38, 20], [28, 29], '#c4bfb4', 3);
  },
  'scuttle of coal'(c) {
    curve(c, [9, 17], [20, -4], [31, 17], '#8d6b2d', 2.4);
    poly(c, [[6, 15], [34, 17], [29, 34], [11, 34]], fade(c, 6, 0, 34, 0, '#c99a45', '#7a5a26'));
    for (const [x, y] of [[11, 15], [18, 13], [25, 14], [30, 17], [15, 17], [22, 18]] as const) oval(c, x, y, 5, 4, '#26232a');
    line(c, [15, 12, 18, 11], 'rgba(220,225,240,0.5)', 1.2);
  },
  spectacles(c) {
    for (const x of [12, 28]) {
      oval(c, x + 1, 22, 7.4, 7.4, 'rgba(15,8,8,0.3)');
      oval(c, x, 20, 7, 7, 'rgba(215,232,242,0.75)');
      c.beginPath();
      c.arc(x, 20, 7, 0, Math.PI * 2);
      c.strokeStyle = '#d8b04c';
      c.lineWidth = 2.2;
      c.stroke();
      line(c, [x - 3, 19, x, 16], 'rgba(255,255,255,0.9)', 1.4);
    }
    curve(c, [19, 19], [20, 16.5], [21, 19], '#d8b04c', 2.2);
    line(c, [5, 19, 2, 14], '#d8b04c', 2);
    line(c, [35, 19, 38, 14], '#d8b04c', 2);
  },
  'silver spoon'(c) {
    line(c, [13, 30, 27, 14], 'rgba(15,8,8,0.35)', 4);
    line(c, [11, 30, 25, 13], fade(c, 10, 30, 27, 12, '#8d8f9a', '#f0f0f4'), 3);
    oval(c, 28, 10, 6.6, 4.6, fade(c, 23, 6, 33, 15, '#ffffff', '#9a9ca8'), -0.85);
    oval(c, 28.4, 10.4, 4.4, 2.8, '#b9bbc6', -0.85);
  },
  /** Something worth a closer look. */
  glint(c) {
    for (const [r, colour] of [[14, 'rgba(255,240,190,0.35)'], [9, '#fff3c4']] as const) {
      poly(c, [[20, 20 - r], [22, 18], [20 + r, 20], [22, 22], [20, 20 + r], [18, 22], [20 - r, 20], [18, 18]], colour);
    }
  },
  mouse(c) {
    curve(c, [9, 27], [0, 27], [3, 17], '#d9a8a0', 1.8);
    oval(c, 20, 30, 13, 3, 'rgba(15,8,8,0.35)');
    blob(c, [[7, 28], [9, 19], [18, 16], [27, 19], [35, 26], [31, 30], [12, 30]], fade(c, 0, 16, 0, 30, '#b9b3b0', '#837c7c'));
    for (const x of [23, 28]) {
      oval(c, x, 17, 4.4, 4.8, '#9a9392');
      oval(c, x, 17.4, 2.8, 3.2, '#e2b4ac');
    }
    oval(c, 30, 23, 1.2, 1.4, '#17120f');
    oval(c, 35.4, 26, 1.5, 1.2, '#c9606a');
    // A ribbon, since she is a Duchess.
    for (const k of [-1, 1]) poly(c, [[20, 19], [20 + k * 5, 16], [20 + k * 5, 22]], '#a8434c');
  },
  slippers(c) {
    for (const [x, y] of [[13, 17], [22, 25]] as const) {
      oval(c, x + 2, y + 3, 12, 5, 'rgba(15,8,8,0.35)');
      oval(c, x, y, 12, 5.4, '#54303c');
      oval(c, x - 5, y - 1, 5.6, 3.2, '#d8c9b4');
      blob(c, [[x - 1, y - 6], [x + 9, y - 5], [x + 13, y + 1], [x + 8, y + 5], [x - 1, y + 4]], '#7a5f86');
      oval(c, x + 6, y - 5, 2.6, 2.6, '#e2dccd');
    }
  },
  pocket(c) {
    blob(c, [[8, 8], [20, 7], [32, 8], [33, 25], [27, 34], [13, 34], [7, 25]], '#d8d0bd');
    line(c, [9, 12, 31, 12], '#a49a84', 2.4);
    for (let i = 0; i < 9; i++) oval(c, 10 + i * 2.5, 30 - Math.abs(i - 4) * 1.2 + 2, 0.8, 0.8, '#7a7060');
    line(c, [24, 13, 28, 3], '#b9bbc6', 2.6);
    oval(c, 28.6, 3.6, 3, 2.4, '#e6e6ec');
  },
  blanket(c) {
    for (let i = 0; i < 3; i++) box(c, 5, 25 - i * 6.5, 30, 8, 3.4, ['#7a4a5c', '#8d5a6c', '#a06a7c'][i]!);
    for (let i = 0; i < 3; i++) line(c, [11, 26 - i * 6.5, 11, 31 - i * 6.5], '#e2cf9f', 2.6);
    box(c, 23, 14, 7, 6, 1, '#4c6a6b');
  },
  candle(c) {
    oval(c, 20, 33, 12, 4, '#8b7440');
    box(c, 15, 16, 10, 17, 2, fade(c, 15, 0, 25, 0, '#f4efe0', '#c4bca4'));
    oval(c, 20, 16, 5, 1.8, '#fffbe8');
    blob(c, [[17, 11], [20, 2], [23, 11], [20, 15]], '#ffb84e');
    oval(c, 20, 11.5, 1.7, 3, '#fff6d8');
  },
  picture(c) {
    box(c, 3, 6, 34, 28, 1.5, '#a8803c');
    box(c, 6, 9, 28, 22, 0, fade(c, 0, 9, 0, 31, '#b9cdd8', '#e6dec6'));
    box(c, 6, 24, 28, 7, 0, '#4c6a7c');
    blob(c, [[10, 23], [30, 22], [27, 28], [13, 28]], '#6b4a30');
    line(c, [20, 23, 20, 11], '#4a3428', 1.4);
    poly(c, [[21, 12], [29, 21], [21, 21]], '#efe9da');
    poly(c, [[19, 13], [12, 21], [19, 21]], '#d8d0bd');
  },
  /** With its face to the wall. */
  'turned portrait'(c) {
    poly(c, [[6, 34], [10, 5], [32, 5], [34, 34]], '#5a3a26');
    poly(c, [[10, 31], [13, 9], [29, 9], [30, 31]], '#8a6b4a');
    curve(c, [12, 14], [20, 20], [30, 14], '#c2b389', 1.4);
    line(c, [20, 9, 20, 31], '#5a3a26', 2);
  },
  'hot potato'(c) {
    ITEMS['baked potato']!(c);
    for (const x of [15, 21, 27]) curve(c, [x, 12], [x - 4, 7], [x + 1, 2], 'rgba(255,255,255,0.4)', 1.6);
  },
  coin(c) {
    oval(c, 21, 23, 11, 10.5, 'rgba(15,8,8,0.4)');
    oval(c, 20, 21, 11, 10.5, fade(c, 10, 11, 30, 31, '#e6b877', '#b5743a', '#7c4a22'));
    oval(c, 20, 21, 8.4, 8, fade(c, 12, 13, 28, 29, '#b5743a', '#d9a05c'));
    c.fillStyle = '#6b3e1c';
    c.font = 'bold 12px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('1', 20, 25.4);
  },
  newspapers(c) {
    for (let i = 0; i < 4; i++) box(c, 6 + i * 0.7, 23 - i * 3.4, 27, 11, 1, i % 2 ? '#c4bdab' : '#e0dac9');
    c.fillStyle = '#33291f';
    c.font = 'bold 6px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('FOG', 21, 19);
    line(c, [12, 21.5, 30, 21.5], 'rgba(50,46,46,0.6)', 0.9);
  },
  parcel(c) {
    box(c, 7, 13, 26, 18, 2, fade(c, 7, 13, 33, 31, '#c49b66', '#83603a'));
    line(c, [20, 13, 20, 31], '#ece6d6', 1.8);
    line(c, [7, 22, 33, 22], '#ece6d6', 1.8);
    for (const k of [-1, 1]) curve(c, [20, 13], [20 + k * 9, 5], [20 + k * 6, 13], '#ece6d6', 1.6);
  },
  firewood(c) {
    for (const [x, y] of [[12, 26], [20, 27], [28, 26], [16, 20], [24, 20]] as const) {
      line(c, [x, y, x + 6, y - 5], '#5a4231', 8);
      oval(c, x, y, 4, 4, '#b08a5c');
      oval(c, x, y, 2, 2, '#87633d');
    }
  },
  eyes(c) {
    for (const x of [15, 25]) {
      oval(c, x, 20, 3, 2.6, '#e9e2d2');
      oval(c, x + 0.4, 20.2, 1.6, 2, '#1a1416');
    }
  },
};

/** The key back where it belongs, for the caught dialogue. */
export function drawKeyOnHook(c: Ctx, w: number, h: number): void {
  box(c, 0, 0, w, h, 4, fade(c, 0, 0, w, h, '#7a5940', '#4b3527'));
  for (let i = 1; i < 4; i++) line(c, [6, (h * i) / 4, w - 6, (h * i) / 4 + 1], 'rgba(20,10,6,0.35)', 1.2);
  oval(c, w / 2, 19, 7, 7, '#a98d4a');
  oval(c, w / 2 + 2, 78, 14, 34, 'rgba(12,6,6,0.3)');
  c.save();
  c.translate(w / 2, 18);
  c.rotate(Math.PI / 2 + 0.06);
  c.scale(2.5, 2.5);
  c.translate(-7, -20);
  ITEMS.key!(c);
  c.restore();
  curve(c, [w / 2, 17], [w / 2 + 1, 31], [w / 2 + 9, 24], '#d8bd74', 4);
}

/** The street gate, two tiles wide: wrought iron between brick piers. */
export function drawGate(c: Ctx, open: boolean): void {
  const w = TILE * 2;
  const iron = '#1f1e23';
  const leaf = (x0: number, x1: number, skew: number): void => {
    const bars = 7;
    const y = (t: number): number => t * skew;
    line(c, [x0, 26, x1, 26 + y(1)], iron, 3.4);
    line(c, [x0, 78, x1, 78 + y(1)], iron, 3.4);
    for (let i = 0; i <= bars; i++) {
      const x = x0 + ((x1 - x0) * i) / bars;
      const t = y(i / bars);
      line(c, [x, 15 + t, x, 84 + t], iron, 2.6);
      poly(c, [[x - 3, 16 + t], [x, 7 + t], [x + 3, 16 + t]], '#33323a');
      if (i < bars) curve(c, [x + 1, 38 + t], [x + (x1 - x0) / bars / 2, 28 + t], [x + (x1 - x0) / bars - 1, 38 + t], iron, 1.6);
    }
  };
  if (open) {
    leaf(13, 27, 22);
    leaf(w - 13, w - 27, 22);
  } else {
    leaf(13, w / 2 - 1, 0);
    leaf(w - 13, w / 2 + 1, 0);
    box(c, w / 2 - 7, 47, 14, 13, 2, fade(c, 0, 47, 0, 60, '#b2924e', '#6b5227'));
    oval(c, w / 2, 52, 1.8, 2.2, '#1a1416');
  }
  for (const x of [0, w - 13]) {
    box(c, x, 8, 13, 80, 1, fade(c, x, 0, x + 13, 0, '#6b514a', '#33262a'));
    for (let i = 0; i < 9; i++) line(c, [x + 1, 16 + i * 8, x + 12, 16 + i * 8], 'rgba(10,6,10,0.4)', 1);
    box(c, x - 2, 3, 17, 7, 1.5, tone('#7d7776', -0.1));
  }
}
