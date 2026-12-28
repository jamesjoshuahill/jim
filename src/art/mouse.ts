import type { Trick } from '../sim/mouse.ts';
import { PERSON, drawPerson } from './people.ts';
import { type Ctx, blob, box, chance, curve, fade, grain, line, oval, poly, softShadow, tone } from './shapes.ts';

/** Where the floor begins, and the line that Duchess runs along. */
export const SKIRTING = 470;
export const TRACK = 640;

/** The attic floor by the bed, from low down, with moonlight on it. Jim's end is on the right. */
export function paintLessonFloor(c: Ctx, w: number, h: number): void {
  box(c, 0, 0, w, h, 0, fade(c, 0, 0, 0, SKIRTING, '#2b2a3c', '#3c3444'));
  for (let i = 0; i < 12; i++) {
    const x = i * 112 - 10;
    box(c, x, 0, 108, SKIRTING, 0, fade(c, x, 0, x + 108, 0, '#4b3f48', '#3a323e'));
    grain(c, x, 0, 108, SKIRTING, i, 0.5);
  }
  box(c, 0, SKIRTING - 34, w, 36, 0, fade(c, 0, SKIRTING - 34, 0, SKIRTING, '#5a4a48', '#2f2529'));
  // Somebody else's front door.
  oval(c, 60, SKIRTING, 34, 46, '#120d12');
  // The floorboards run away from us.
  box(c, 0, SKIRTING, w, h - SKIRTING, 0, fade(c, 0, SKIRTING, 0, h, '#54413a', '#33262a'));
  for (let i = -8; i < 9; i++) line(c, [w / 2 + i * 92, SKIRTING, w / 2 + i * 190, h], 'rgba(15,8,10,0.5)', 2.5);
  grain(c, 0, SKIRTING, w, h - SKIRTING, 9, 1);
  // The window is behind us, so its light falls across the floor.
  poly(c, [[330, SKIRTING], [450, SKIRTING], [620, h], [240, h]], 'rgba(150,175,225,0.09)');
  quilt(c);
  // The box he has for a table.
  softShadow(c, 1180, 520, 110, 18, 0.6);
  box(c, 1100, 356, 160, 160, 3, fade(c, 1100, 0, 1260, 0, '#74553c', '#4a3427'));
  for (const y of [408, 462]) line(c, [1103, y, 1257, y], 'rgba(20,10,8,0.5)', 2.5);
}

/** The side of the bed, with the quilt hanging down. */
function quilt(c: Ctx): void {
  softShadow(c, 760, 506, 330, 26, 0.7);
  box(c, 460, 240, 26, 262, 4, '#6f5038');
  box(c, 1018, 170, 28, 332, 4, '#6f5038');
  box(c, 480, 400, 545, 46, 4, '#4a3427');
  blob(c, [[476, 262], [600, 232], [900, 240], [1026, 258], [1026, 420], [900, 432], [760, 420], [600, 434], [476, 424]], '#4c6a6b');
  const patches = ['#8a4038', '#c9a45c', '#4c6a6b', '#7a5f86', '#6d7f45', '#b9b09a'];
  for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) {
    box(c, 490 + x * 66, 264 + y * 74, 62, 70, 4, tone(patches[Math.floor(chance(x, y, 5) * 6)]!, -0.15));
  }
}

/** Jim in his nightshirt, sitting on the floor with something that smells of cheese. */
export const TEACHER = { width: 330, height: 420, scale: 3, feet: 396 } as const;
export function paintTeacher(c: Ctx): void {
  c.save();
  c.translate(TEACHER.width / 2 - (PERSON.width / 2) * TEACHER.scale, TEACHER.feet - PERSON.feetY * TEACHER.scale);
  c.scale(TEACHER.scale, TEACHER.scale);
  drawPerson(c, 'nightshirt', 'down', 0, 'sit');
  c.restore();
}

/** Things to do tricks at. Each stands on the middle of its bottom edge. */
export const THING = { width: 120, height: 110, floor: 98 } as const;
export const THINGS: Readonly<Record<Trick, (c: Ctx) => void>> = {
  /** A cotton reel on its side, to hop over. */
  hop(c) {
    c.translate(THING.width / 2, THING.floor);
    softShadow(c, 0, 0, 40, 8, 0.6);
    box(c, -20, -36, 40, 32, 3, fade(c, 0, -36, 0, -4, '#c9606a', '#7a2f3a'));
    for (let i = 0; i < 8; i++) line(c, [-17 + i * 5, -35, -19 + i * 5, -5], 'rgba(60,15,25,0.35)', 1.2);
    for (const x of [-26, 26]) box(c, x - 6, -42, 12, 43, 5, fade(c, 0, -42, 0, 0, '#d2a56c', '#7d5a36'));
  },
  /** An old boot with no toe, to run through. It is drawn in front of her. */
  tunnel(c) {
    c.translate(THING.width / 2, THING.floor);
    softShadow(c, 0, 2, 56, 9, 0.6);
    blob(c, [[-50, -2], [-54, -50], [-50, -96], [-14, -98], [-10, -62], [22, -56], [50, -44], [52, -2], [0, 2]], fade(c, 0, -98, 0, 0, '#6d5140', '#33251f'));
    oval(c, 47, -23, 8, 22, '#140d0c');
    oval(c, -32, -95, 18, 5, '#1d1412');
    for (let i = 0; i < 3; i++) line(c, [-22, -84 + i * 11, -9 + i * 3, -80 + i * 10], '#c2b389', 2.4);
    line(c, [-50, 0, 50, 0], '#1d1412', 5);
  },
  /** A big brass button, to twirl on. */
  twirl(c) {
    c.translate(THING.width / 2, THING.floor);
    softShadow(c, 0, 2, 54, 12, 0.6);
    oval(c, 0, 1, 46, 13, '#7d5f26');
    oval(c, 0, -4, 46, 13, fade(c, -46, -10, 46, 6, '#f3d88f', '#b18a3f', '#8a6828'));
    oval(c, 0, -4, 36, 9, 'rgba(110,78,25,0.35)');
    for (const [x, y] of [[-9, -6], [9, -6], [-9, -2], [9, -2]] as const) oval(c, x, y, 3.4, 1.6, '#3a2a14');
  },
};

/** A wedge of cheese, for the end. */
export function paintCheese(c: Ctx): void {
  softShadow(c, 40, 50, 34, 7, 0.6);
  poly(c, [[8, 32], [58, 12], [72, 28], [72, 50], [10, 52]], fade(c, 0, 12, 0, 52, '#f0cf7a', '#b8862f'));
  poly(c, [[8, 32], [58, 12], [72, 28]], '#f7e2a0');
  for (const [x, y, r] of [[26, 43, 4], [46, 38, 5], [62, 45, 3]] as const) oval(c, x, y, r, r * 0.85, '#a87525');
  curve(c, [12, 34], [40, 31], [70, 30], 'rgba(255,250,220,0.5)', 1.4);
}
