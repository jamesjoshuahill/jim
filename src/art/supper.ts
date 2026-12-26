import { ITEMS } from './items.ts';
import { type Look, PERSON, drawDog, drawPerson } from './people.ts';
import { type Ctx, blob, box, chance, curve, drum, fade, grain, line, oval, poly, softShadow } from './shapes.ts';

/** Who sits where at supper: the middle of each, across the picture. */
export const SEATS = { jem: 330, child: 545, mags: 755, sprat: 950 } as const;
/** How far down the picture the faces are. */
export const FACES = 330;
const TABLE = 520;

/** Everybody round the table in the den. */
export function paintSupper(c: Ctx, w: number, h: number): void {
  c.fillStyle = '#33251e';
  c.fillRect(0, 0, w, h);
  // Walls of old doors and crates.
  for (let i = 0; i < 17; i++) {
    const x = i * 78 - 10;
    box(c, x, 60 + chance(i) * 30, 75, h, 2, fade(c, x, 0, x + 75, 0, '#6b4f39', '#543c2c', '#432f24'));
    grain(c, x, 90, 75, 540, i, 0.7);
    for (const y of [150, 470]) oval(c, x + 12, y + chance(i, y) * 20, 2.4, 2.4, '#241914');
  }
  box(c, 0, 640, w, h - 640, 0, fade(c, 0, 640, 0, h, '#4b3a2e', '#251a17'));
  grain(c, 0, 640, w, h - 640, 77);
  // The old sail that keeps most of the rain out.
  blob(c, [[-60, -60], [w / 2, -90], [w + 60, -60], [w + 60, 110], [w * 0.83, 66], [w * 0.66, 120], [w / 2, 72], [w * 0.34, 122], [w * 0.17, 64], [-60, 112]], fade(c, 0, 0, 0, 120, '#6e6552', '#a79c80'));
  for (const x of [0.2, 0.36, 0.52, 0.68, 0.84]) curve(c, [w * x, 0], [w * x + 14, 40], [w * x - 4, 84], 'rgba(40,30,24,0.35)', 3);
  bunting(c, w);
  brazier(c, 130, 640);

  for (const [look, x] of Object.entries(SEATS)) {
    c.save();
    const scale = look === 'sprat' ? 3.5 : 3.7;
    c.translate(x, TABLE + 74);
    c.scale(scale, scale);
    c.translate(-PERSON.width / 2, -PERSON.feetY);
    drawPerson(c, look as Look, 'down', 0, 'sit');
    c.restore();
  }
  // He did not wash.
  for (const [dx, dy, r] of [[-25, 6, 9], [23, 22, 7], [2, 4, 5]] as const) oval(c, SEATS.child + dx, FACES + 82 + dy, r, r * 0.7, 'rgba(25,18,22,0.5)');

  table(c, w);
  c.save();
  c.translate(1080, 760);
  c.scale(2.6, 2.6);
  c.translate(-PERSON.width / 2, -PERSON.feetY);
  drawDog(c, 'side', 0);
  c.restore();
}

function bunting(c: Ctx, w: number): void {
  curve(c, [-10, 120], [w / 2, 260], [w + 10, 120], '#2a1f1a', 3);
  const colours = ['#a03a32', '#d8bd74', '#5f7a68', '#7a5f86', '#cfc8b8'];
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const y = 120 + 280 * t * (1 - t);
    const x = -10 + (w + 20) * t;
    poly(c, [[x - 20, y], [x + 20, y], [x + 1, y + 38]], colours[i % colours.length]!);
  }
}

/** An iron bucket of hot coals. */
function brazier(c: Ctx, x: number, y: number): void {
  softShadow(c, x, y + 74, 120, 24, 0.7);
  c.save();
  c.translate(x, y + 70);
  drum(c, 62, 0.34, 96, '#3b3638', -4);
  for (let i = 0; i < 7; i++) oval(c, -42 + i * 14, -46, 4.5, 12, '#f0a63c');
  oval(c, 0, -96, 62, 20, '#1d1517');
  for (let i = 0; i < 14; i++) oval(c, (chance(i, 4) - 0.5) * 96, -98 + (chance(i, 5) - 0.5) * 18, 13, 9, ['#d9542a', '#f08a2c', '#7a2a1c'][i % 3]!);
  for (const [dx, tall, colour] of [[-24, 74, '#d9542a'], [22, 88, '#d9542a'], [0, 112, '#f08a2c'], [-6, 66, '#ffd97a']] as const) {
    blob(c, [[dx - 20, -98], [dx - 14, -98 - tall * 0.5], [dx + 4, -98 - tall], [dx + 16, -98 - tall * 0.45], [dx + 20, -98], [dx, -90]], colour);
  }
  c.restore();
}

function table(c: Ctx, w: number): void {
  const [left, right] = [220, w - 210];
  for (const x of [left + 90, right - 90]) {
    softShadow(c, x, 742, 80, 18, 0.7);
    c.save();
    c.translate(x, 736);
    drum(c, 52, 0.3, 150, '#6b4a33', 5);
    c.restore();
  }
  poly(c, [[left + 30, TABLE], [right - 30, TABLE], [right, TABLE + 72], [left, TABLE + 72]], fade(c, 0, TABLE, 0, TABLE + 72, '#a17a52', '#83603f'));
  box(c, left, TABLE + 72, right - left, 20, 2, fade(c, 0, TABLE + 72, 0, TABLE + 92, '#6b4c34', '#45301f'));
  for (let i = 1; i < 4; i++) line(c, [left + 30 - i * 7, TABLE + i * 18, right - 30 + i * 7, TABLE + i * 18], 'rgba(50,32,20,0.4)', 1.6);
  const feast = [
    ['pork pie', 300, 2.2], ['hot potato', 392, 1.9], ['jam tart', 462, 1.7], ['plum pudding', 640, 3], ['currant bun', 545, 1.7],
    ['string of sausages', 752, 2.3], ['lump of cheese', 846, 2], ['rosy apple', 918, 1.7], ['pork pie', 990, 2.1],
  ] as const;
  for (const [name, x, size] of feast) {
    c.save();
    c.translate(x - 20 * size, TABLE + 46 - 30 * size);
    c.scale(size, size);
    ITEMS[name]!(c);
    c.restore();
  }
  // Candles stuck in old bottles.
  for (const x of [348, 700, 1034]) {
    box(c, x - 8, TABLE - 8, 16, 30, 4, '#3f5a4c');
    box(c, x - 4, TABLE - 34, 8, 30, 1, '#e4dfd0');
    oval(c, x, TABLE - 42, 4, 8, '#ffd97a');
  }
}

/** A sheet of good paper with a wax seal. The words go on top. */
export function paintLetter(c: Ctx, w: number, h: number): void {
  softShadow(c, w / 2 + 6, h / 2 + 10, w * 0.62, h * 0.6, 0.6);
  box(c, 20, 20, w - 40, h - 40, 3, fade(c, 20, 20, w - 20, h - 20, '#f1e8d0', '#e6d9b8', '#d9c99f'));
  for (const y of [h / 3, (h * 2) / 3]) {
    line(c, [22, y, w - 22, y], 'rgba(110,84,50,0.28)', 1.4);
    line(c, [22, y + 1.6, w - 22, y + 1.6], 'rgba(255,255,255,0.4)', 1);
  }
  box(c, 34, 34, w - 68, h - 68, 1, 'rgba(0,0,0,0)');
  c.strokeStyle = 'rgba(122,90,50,0.45)';
  c.lineWidth = 1.4;
  c.strokeRect(36, 36, w - 72, h - 72);
  const [x, y] = [w - 104, h - 104];
  blob(c, Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * (33 + chance(i, 2) * 9), y + Math.sin(i * 0.628) * (33 + chance(i, 3) * 9)] as const), fade(c, x - 34, y - 34, x + 34, y + 34, '#c4473a', '#7a1f1c'));
  oval(c, x, y, 24, 24, '#96302a');
  c.fillStyle = '#d98074';
  c.font = 'italic bold 28px Georgia, serif';
  c.textAlign = 'center';
  c.fillText('L', x, y + 10);
}
