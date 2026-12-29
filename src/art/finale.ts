import { GARMENTS } from '../sim/wardrobe.ts';
import { type Look, PERSON, drawPerson } from './people.ts';
import { type Ctx, blob, box, chance, curve, fade, grain, line, oval, poly, softShadow, tone } from './shapes.ts';
import { paintGarment } from './wardrobe.ts';

/** The middle of the hearth, in the study and in the dining room. */
export const HEARTH = { x: 640, y: 560 } as const;
/** Who sits where by the study fire. */
export const CHAIRS = { jim: 385, larkspur: 895 } as const;
/** Who sits where at the party. */
export const SEATS = { duchess: 480, larkspur: 680, bombazine: 885, puddleby: 1085 } as const;
const CLOTH = 540;

/** Draws somebody `scale` times life size, with their feet at x, y. */
function stand(c: Ctx, look: Look, x: number, y: number, scale: number, pose: 'stand' | 'sit' = 'stand'): void {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.translate(-PERSON.width / 2, -PERSON.feetY);
  drawPerson(c, look, 'down', 0, pose);
  c.restore();
}

/** Mr Larkspur in what Jim chose for him. He takes his hat off indoors. */
export function paintDressed(c: Ctx): void {
  drawPerson(c, 'undressed', 'down', 0);
  c.translate(PERSON.width / 2, PERSON.feetY);
  for (const [rack, id] of [['boots', 'boots-dance'], ['coat', 'coat-tails']] as const) paintGarment(c, rack, GARMENTS[rack].find((g) => g.id === id)!);
}

function wall(c: Ctx, w: number, h: number, paper: string, floor: string): void {
  box(c, 0, 0, w, h, 0, fade(c, 0, 0, w, 0, tone(paper, -0.25), paper, tone(paper, -0.3)));
  for (let y = 24; y < 480; y += 56) for (let x = (y / 56) % 2 > 1 ? 24 : 60; x < w; x += 72) {
    oval(c, x, y, 4, 8, 'rgba(216,189,116,0.14)');
    for (const k of [-1, 1]) oval(c, x + k * 8, y + 6, 3, 6, 'rgba(216,189,116,0.09)', k);
  }
  box(c, 0, 470, w, 96, 0, '#4a3024');
  for (let x = 20; x < w; x += 118) box(c, x, 486, 98, 62, 2, fade(c, 0, 486, 0, 548, '#3b2519', '#5c3d2c'));
  line(c, [0, 470, w, 470], '#8a6641', 8);
  box(c, 0, 566, w, h - 566, 0, fade(c, 0, 566, 0, h, floor, tone(floor, -0.45)));
  for (let y = 590; y < h; y += 34) line(c, [0, y, w, y], 'rgba(15,6,8,0.3)', 2);
  grain(c, 0, 0, w, h, 21, 0.3);
}

/** A marble fireplace with coal in it. The flames are added by the scene. */
function hearth(c: Ctx): void {
  const { x, y } = HEARTH;
  softShadow(c, x, y + 26, 220, 26, 0.6);
  box(c, x - 160, y - 235, 320, 250, 4, fade(c, x - 160, 0, x + 160, 0, '#cfc8bb', '#eee9df', '#a9a297'));
  box(c, x - 184, y - 256, 368, 28, 4, fade(c, 0, y - 256, 0, y - 228, '#f4f0e8', '#b3ac9f'));
  for (const k of [-1, 1]) box(c, x + k * 132 - 14, y - 216, 28, 226, 3, k < 0 ? '#ddd6c9' : '#b9b2a5');
  c.beginPath();
  c.moveTo(x - 100, y + 12);
  c.lineTo(x - 100, y - 110);
  c.quadraticCurveTo(x, y - 215, x + 100, y - 110);
  c.lineTo(x + 100, y + 12);
  c.closePath();
  c.fillStyle = fade(c, 0, y - 180, 0, y + 12, '#17110f', '#2a1c18');
  c.fill();
  for (let i = 0; i < 16; i++) oval(c, x + (chance(i, 1) - 0.5) * 130, y - 14 - chance(i, 2) * 20, 15, 11, ['#2b272c', '#1c191d', '#3a353b'][i % 3]!);
  for (let i = 0; i < 8; i++) line(c, [x - 77 + i * 22, y - 42, x - 77 + i * 22, y + 6], '#0f0d10', 4);
  line(c, [x - 90, y - 32, x + 90, y - 32], '#0f0d10', 5);
  box(c, x - 180, y + 8, 360, 16, 2, '#8f887c');
  // A clock, and two china dogs who disapprove of everything.
  box(c, x - 26, y - 312, 52, 56, 10, '#5a3422');
  oval(c, x, y - 286, 18, 18, '#efe7d2');
  line(c, [x, y - 286, x, y - 299], '#241c1c', 2.5);
  line(c, [x, y - 286, x + 8, y - 280], '#241c1c', 2.5);
  for (const k of [-1, 1]) {
    blob(c, [[x + k * 120 - 15, y - 256], [x + k * 120 - 13, y - 282], [x + k * 120, y - 290], [x + k * 120 + 13, y - 282], [x + k * 120 + 15, y - 256]], '#efeae0');
    oval(c, x + k * 118, y - 296, 12, 11, '#f7f3ea');
    for (const e of [-1, 1]) {
      oval(c, x + k * 118 + e * 11, y - 294, 5, 9, '#a4552a');
      oval(c, x + k * 118 + e * 4, y - 298, 1.5, 1.8, '#17120f');
    }
  }
}

/** Flames for the hearth, the bottom of them at the middle of the picture's foot. */
export const FLAMES = { width: 200, height: 160 } as const;
export function paintFlames(c: Ctx): void {
  c.translate(FLAMES.width / 2, FLAMES.height - 6);
  for (const [dx, tall, colour] of [[-46, 74, '#d9542a'], [44, 86, '#d9542a'], [-18, 122, '#e8702a'], [18, 136, '#f08a2c'], [0, 88, '#ffb84e'], [-30, 50, '#ffd97a'], [30, 56, '#ffd97a'], [2, 52, '#fff0b8']] as const) {
    blob(c, [[dx - 26, 0], [dx - 20, -tall * 0.5], [dx + 5, -tall], [dx + 21, -tall * 0.45], [dx + 26, 0], [dx, 6]], colour);
  }
}

function armchair(c: Ctx, x: number, colour: string, front: boolean): void {
  if (!front) {
    softShadow(c, x, 722, 170, 26, 0.6);
    blob(c, [[x - 128, 690], [x - 124, 400], [x - 70, 336], [x, 324], [x + 70, 336], [x + 124, 400], [x + 128, 690]], fade(c, x - 120, 0, x + 120, 0, tone(colour, 0.12), colour, tone(colour, -0.35)));
    for (let r = 0; r < 3; r++) for (let i = -2 + (r % 2) * 0.5; i <= 2; i++) oval(c, x + i * 38, 400 + r * 46, 3.5, 3.5, tone(colour, -0.4));
    box(c, x - 100, 616, 200, 70, 14, tone(colour, -0.08));
    return;
  }
  for (const k of [-1, 1]) {
    box(c, x + k * 118 - 27, 566, 54, 140, 20, fade(c, x + k * 118 - 27, 0, x + k * 118 + 27, 0, tone(colour, 0.2), tone(colour, -0.25)));
    oval(c, x + k * 118, 580, 27, 20, tone(colour, 0.16));
  }
}

/** The study, long after midnight, with the two of them by the fire. */
export function paintStudy(c: Ctx, w: number, h: number): void {
  wall(c, w, h, '#3c4a40', '#4b3328');
  // More books than anybody could read, and one that has been.
  for (const [x, seed] of [[20, 1], [1050, 2]] as const) {
    box(c, x, 60, 210, 510, 4, '#3a2418');
    for (let row = 0; row < 5; row++) {
      box(c, x + 12, 74 + row * 98, 186, 86, 1, '#1f130e');
      for (let b = 0, at = x + 14; at < x + 180; b++) {
        const thick = 12 + chance(seed, row, b) * 14;
        const tall = 56 + chance(seed, b, row) * 24;
        box(c, at, 160 + row * 98 - tall, thick - 1.5, tall, 1, ['#7a3a34', '#3f5a4c', '#8a6b3c', '#3c4a6b', '#5b3f5c'][Math.floor(chance(b, row, seed) * 5)]!);
        line(c, [at + 3, 160 + row * 98 - tall * 0.8, at + thick - 5, 160 + row * 98 - tall * 0.8], 'rgba(226,207,159,0.6)', 1.6);
        at += thick;
      }
    }
  }
  oval(c, 640, 690, 520, 74, '#6d322e');
  oval(c, 640, 690, 490, 64, '#8a4038');
  oval(c, 640, 690, 440, 52, '#5a2724');
  hearth(c);
  for (const [who, look, colour, scale] of [['jim', 'suit', '#6b4a2e', 3.7], ['larkspur', 'gentleman', '#4a2f45', 3.6]] as const) {
    const x = CHAIRS[who];
    armchair(c, x, colour, false);
    stand(c, look, x, 712, scale, 'sit');
    armchair(c, x, colour, true);
  }
}

/** The dining room before the party, looking at the fireplace. */
export function paintDining(c: Ctx, w: number, h: number): void {
  wall(c, w, h, '#6b3038', '#53362a');
  for (const [x, coat, skin] of [[200, '#2f4a52', '#b98562'], [1080, '#4b3a5c', '#e0b796']] as const) ancestor(c, x, 270, coat, skin);
  oval(c, 640, 716, 560, 70, '#2f4452');
  oval(c, 640, 716, 530, 60, '#3f5a6b');
  hearth(c);
}

function ancestor(c: Ctx, x: number, y: number, coat: string, skin: string): void {
  box(c, x - 88, y - 112, 176, 224, 4, fade(c, x - 88, y - 112, x + 88, y + 112, '#d8bd74', '#7d6330', '#b8944a'));
  box(c, x - 70, y - 94, 140, 188, 1, '#33291f');
  blob(c, [[x - 62, y + 94], [x - 50, y + 36], [x, y + 18], [x + 50, y + 36], [x + 62, y + 94]], coat);
  oval(c, x, y - 14, 30, 38, skin);
  blob(c, [[x - 36, y - 8], [x - 38, y - 54], [x, y - 70], [x + 38, y - 54], [x + 36, y - 8], [x + 22, y - 40], [x - 22, y - 40]], '#d5d0c6');
  for (const k of [-1, 1]) {
    oval(c, x + k * 12, y - 14, 3.2, 3.8, '#17120f');
    line(c, [x + k * 20, y - 32, x + k * 6, y - 25], '#8f887c', 4);
  }
  curve(c, [x - 11, y + 10], [x, y + 2], [x + 11, y + 10], '#7a3a34', 3);
}

/** The party: forty candles, one long table, and the company. */
export function paintParty(c: Ctx, w: number, h: number): void {
  wall(c, w, h, '#6b3038', '#53362a');
  for (const x of [250, 780, 1190]) {
    box(c, x - 72, 90, 144, 330, 4, '#c9b98c');
    box(c, x - 62, 100, 124, 310, 2, fade(c, 0, 100, 0, 410, '#1f2c4c', '#46567a'));
    line(c, [x, 100, x, 410], '#c9b98c', 6);
    for (const y of [200, 305]) line(c, [x - 62, y, x + 62, y], '#c9b98c', 5);
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) box(c, x + k * 84 - 16 + i * 11, 76, 12, 380 - i * 5, 3, fade(c, x + k * 84 - 16 + i * 11, 0, x + k * 84 - 4 + i * 11, 0, '#3f5a4c', '#22352c'));
  }
  // A chandelier, with all the candles that would not fit on the table.
  line(c, [680, 0, 680, 120], '#b18a3f', 5);
  for (const k of [-1, 1]) for (const r of [60, 130, 190]) {
    curve(c, [680, 124], [680 + k * r * 0.6, 206], [680 + k * r, 170 - r * 0.1], '#b18a3f', 5);
    candle(c, 680 + k * r, 170 - r * 0.1, 26);
  }
  for (const [look, x] of [['duchess', SEATS.duchess], ['bombazine', SEATS.bombazine], ['puddleby', SEATS.puddleby]] as const) stand(c, look, x, CLOTH + 74, 3.4, 'sit');
  c.save();
  c.translate(SEATS.larkspur, CLOTH + 176);
  c.scale(3.4, 3.4);
  c.translate(-PERSON.width / 2, -PERSON.feetY);
  paintDressed(c);
  c.restore();
  longTable(c, 372, 1196);
}

function candle(c: Ctx, x: number, y: number, tall: number): void {
  const g = c.createRadialGradient(x, y - tall - 8, 2, x, y - tall - 8, 46);
  g.addColorStop(0, 'rgba(255,214,130,0.5)');
  g.addColorStop(1, 'rgba(255,190,90,0)');
  c.fillStyle = g;
  c.fillRect(x - 46, y - tall - 54, 92, 92);
  box(c, x - 4, y - tall, 8, tall, 1, '#f1ecdf');
  oval(c, x, y - tall - 8, 4, 9, '#ffd97a');
}

function longTable(c: Ctx, left: number, right: number): void {
  softShadow(c, (left + right) / 2, 762, (right - left) * 0.56, 30, 0.6);
  poly(c, [[left + 26, CLOTH], [right - 26, CLOTH], [right, CLOTH + 66], [left, CLOTH + 66]], fade(c, 0, CLOTH, 0, CLOTH + 66, '#efe9dc', '#fbf8f0'));
  box(c, left, CLOTH + 66, right - left, 146, 2, fade(c, 0, CLOTH + 66, 0, CLOTH + 212, '#e6dfd0', '#b5ad9d'));
  for (let x = left + 30; x < right; x += 46) curve(c, [x, CLOTH + 72], [x + 7, CLOTH + 140], [x - 3, CLOTH + 208], 'rgba(90,80,70,0.22)', 4);
  line(c, [left, CLOTH + 196, right, CLOTH + 196], 'rgba(142,47,58,0.5)', 4);
  for (const x of Object.values(SEATS)) {
    oval(c, x, CLOTH + 38, 46, 15, '#cfc8bb');
    oval(c, x, CLOTH + 35, 46, 15, '#ffffff');
    oval(c, x, CLOTH + 35, 30, 9, '#e4dfd4');
    for (const [dx, colour] of [[-66, '#a4a5ae'], [-58, '#a4a5ae'], [58, '#a4a5ae'], [66, '#a4a5ae']] as const) line(c, [x + dx, CLOTH + 24, x + dx * 1.04, CLOTH + 48], colour, 3);
    oval(c, x + 74, CLOTH + 12, 9, 3, 'rgba(120,155,178,0.9)');
    poly(c, [[x + 65, CLOTH - 12], [x + 83, CLOTH - 12], [x + 76, CLOTH + 4], [x + 72, CLOTH + 4]], '#7d1f33');
    line(c, [x + 74, CLOTH + 3, x + 74, CLOTH + 12], '#a5c3d4', 3);
  }
  for (const x of [580, 782, 985]) {
    line(c, [x, CLOTH + 24, x, CLOTH - 14], '#b18a3f', 7);
    oval(c, x, CLOTH + 25, 18, 6, '#8b7440');
    candle(c, x, CLOTH - 14, 34);
  }
}

/** The front of the house in the fog, with its door shut or open. The carriage is drawn apart, since it leaves. */
export function paintNight(c: Ctx, w: number, h: number, open = false): void {
  box(c, 0, 0, w, h, 0, fade(c, 0, 0, 0, 620, '#1c2338', '#4a5068'));
  oval(c, 1020, 120, 42, 42, 'rgba(243,236,208,0.8)');
  for (let i = 0; i < 9; i++) {
    const x = 420 + i * 104;
    const tall = 180 + chance(i, 3) * 130;
    box(c, x, 600 - tall, 106, tall, 0, i % 2 ? '#2b3147' : '#262c41');
    box(c, x + 20, 600 - tall - 30, 18, 34, 0, '#232940');
    for (let k = 0; k < 4; k++) if (chance(i, k, 7) > 0.55) box(c, x + 18 + (k % 2) * 42, 620 - tall + Math.floor(k / 2) * 62, 20, 30, 1, 'rgba(240,190,100,0.5)');
  }
  box(c, 0, 600, w, h - 600, 0, fade(c, 0, 600, 0, h, '#474556', '#25232f'));
  for (let r = 0; r < 7; r++) for (let i = 0; i < 24; i++) oval(c, i * 56 + (r % 2) * 28, 624 + r * 28, 25, 11, chance(i, r) > 0.5 ? 'rgba(20,18,28,0.35)' : 'rgba(140,138,155,0.14)');
  // Larkspur House, every window lit.
  box(c, 0, 0, 372, 604, 0, fade(c, 0, 0, 372, 0, '#8a7c6c', '#6b5f56'));
  for (let y = 0; y < 600; y += 40) line(c, [0, y, 372, y], 'rgba(30,24,28,0.25)', 2);
  box(c, 364, 0, 14, 604, 0, '#54493f');
  for (const x of [50, 262]) {
    box(c, x - 8, 60, 76, 150, 2, '#d5cbb8');
    box(c, x, 68, 60, 134, 1, fade(c, 0, 68, 0, 202, '#ffe2a0', '#f0b45c'));
    line(c, [x + 30, 68, x + 30, 202], '#d5cbb8', 5);
    line(c, [x, 135, x + 60, 135], '#d5cbb8', 5);
  }
  box(c, 96, 268, 180, 336, 3, '#d5cbb8');
  if (open) {
    box(c, 116, 292, 140, 312, 2, fade(c, 0, 292, 0, 604, '#ffe9b4', '#f0ac58'));
    // The door itself, swung back into the hall.
    poly(c, [[116, 292], [140, 306], [140, 592], [116, 604]], '#2f4a3e');
  } else frontDoor(c);
  poly(c, [[80, 268], [186, 218], [292, 268]], '#e2d9c6');
  for (let i = 0; i < 3; i++) box(c, 84 - i * 16, 600 + i * 18, 204 + i * 32, 20, 2, fade(c, 0, 600 + i * 18, 0, 620 + i * 18, '#cfc6b5', '#8f8678'));
  if (open) {
    // It lights the steps, and the street as far as the carriage.
    poly(c, [[116, 604], [256, 604], [620, h], [-60, h]], fade(c, 0, 604, 0, h, 'rgba(255,214,130,0.42)', 'rgba(255,200,110,0.14)'));
    const g = c.createRadialGradient(186, 470, 60, 186, 470, 1000);
    g.addColorStop(0, 'rgba(255,206,120,0.5)');
    g.addColorStop(0.45, 'rgba(255,190,100,0.2)');
    g.addColorStop(1, 'rgba(255,180,90,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 6; i++) {
    const y = 380 + i * 62;
    c.save();
    c.filter = 'blur(18px)';
    oval(c, 500 + chance(i, 5) * 700, y, 330, 26, 'rgba(190,195,215,0.13)');
    c.restore();
  }
}

/** Larkspur House's front door, shut. */
function frontDoor(c: Ctx): void {
  const green = '#2f4a3e';
  box(c, 116, 292, 140, 312, 2, '#1d2a25');
  box(c, 122, 298, 128, 34, 2, 'rgba(255,214,130,0.4)');
  for (const x of [154, 186, 218]) line(c, [x, 298, x, 332], '#d5cbb8', 3);
  box(c, 122, 338, 128, 264, 2, fade(c, 122, 0, 250, 0, tone(green, 0.08), tone(green, -0.25)));
  for (const x of [134, 192]) for (const [y, tall] of [[352, 104], [482, 104]] as const) {
    box(c, x, y, 46, tall, 2, tone(green, -0.4));
    box(c, x + 4, y + 4, 40, tall - 6, 2, tone(green, -0.05));
  }
  oval(c, 186, 402, 8, 9, '#b18a3f');
  oval(c, 186, 404, 4, 5, tone(green, -0.4));
  oval(c, 240, 470, 5, 5, '#d8bd74');
}

export const CARRIAGE = { width: 860, height: 440, ground: 428, middle: 430 } as const;
/** The middle of the door's window, and of the driver's seat, on that picture. */
export const DOOR = { x: 296, y: 200 } as const;
export const DRIVER = { x: 510, y: 250 } as const;
export const WHEELS = [{ x: 178, y: 352, r: 76 }, { x: 424, y: 370, r: 58 }] as const;
export const WHEEL = 160;

export function paintWheel(c: Ctx): void {
  c.translate(WHEEL / 2, WHEEL / 2);
  c.lineWidth = 9;
  c.strokeStyle = '#c9a557';
  c.beginPath();
  c.arc(0, 0, 72, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 10; i++) line(c, [0, 0, Math.cos(i * 0.6283) * 70, Math.sin(i * 0.6283) * 70], '#b18a3f', 5);
  oval(c, 0, 0, 12, 12, '#e2cf9f');
}

function carriageBody(c: Ctx): void {
  c.beginPath();
  c.moveTo(128, 122);
  c.lineTo(466, 122);
  c.quadraticCurveTo(476, 250, 420, 332);
  c.lineTo(170, 332);
  c.quadraticCurveTo(110, 250, 128, 122);
  c.closePath();
}

/** Plain dark grey, which is all that anybody can see of it in the dark. */
export function paintCarriage(c: Ctx, open: boolean): void {
  softShadow(c, 330, 428, 330, 18, 0.6);
  softShadow(c, 700, 428, 130, 14, 0.6);
  line(c, [440, 330, 640, 300], '#5c4431', 9);
  line(c, [150, 340, 470, 340], '#2a2024', 12);
  carriageBody(c);
  c.fillStyle = fade(c, 0, 122, 0, 332, '#35333d', '#17161c');
  c.fill();
  c.strokeStyle = '#4d4a57';
  c.lineWidth = 5;
  c.stroke();
  box(c, 114, 108, 366, 18, 8, '#1d1c23');
  // The door, with a window in it.
  const { x, y } = DOOR;
  if (open) {
    box(c, x - 50, 142, 100, 184, 4, '#050407');
    poly(c, [[x + 50, 142], [x + 96, 156], [x + 96, 344], [x + 50, 326]], '#3b3944');
    poly(c, [[x + 58, 164], [x + 88, 174], [x + 88, 240], [x + 58, 232]], '#8a93a8');
  } else {
    box(c, x - 50, 142, 100, 184, 4, '#26242c');
    c.strokeStyle = '#4d4a57';
    c.lineWidth = 4;
    c.strokeRect(x - 50, 142, 100, 184);
    box(c, x - 34, y - 42, 68, 84, 3, '#0d0a10');
    oval(c, x + 41, 240, 3.5, 3.5, '#d8bd74');
  }
  // The driver's seat and a lamp.
  box(c, 462, 268, 88, 16, 4, '#2a282f');
  poly(c, [[470, 284], [546, 284], [560, 336], [452, 336]], '#1d1c23');
  carriageLamp(c);
  horse(c);
}

function carriageLamp(c: Ctx): void {
  box(c, 446, 172, 18, 32, 4, '#b18a3f');
  box(c, 449, 177, 12, 22, 2, '#ffd97a');
}

const GILT = '#d8b45c';

/** A painted rose with two leaves. */
function rose(c: Ctx, x: number, y: number, r: number): void {
  for (const k of [-1, 1]) oval(c, x + k * r * 1.25, y + r * 0.35, r * 0.75, r * 0.36, '#6f8a5a', k * 0.5);
  oval(c, x, y, r, r * 0.94, '#93323c');
  oval(c, x - r * 0.1, y - r * 0.12, r * 0.68, r * 0.62, '#b9505a');
  curve(c, [x - r * 0.45, y], [x, y + r * 0.6], [x + r * 0.45, y - r * 0.1], '#7d2630', r * 0.18);
  oval(c, x, y - r * 0.15, r * 0.26, r * 0.24, '#e0989a');
}

/** A gilt scroll: a stem that curls up at the end, with a leaf or two on it. */
function scroll(c: Ctx, x: number, y: number, size: number, turn: number): void {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.scale(size, size);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(14, -16, 34, -16, 38, -2);
  c.bezierCurveTo(40, 10, 24, 13, 23, 3);
  c.bezierCurveTo(23, -3, 30, -4, 31, 1);
  c.strokeStyle = GILT;
  c.lineWidth = 2.8;
  c.lineCap = 'round';
  c.stroke();
  oval(c, 12, -15, 7, 2.6, GILT, -0.9);
  oval(c, 27, -18, 6, 2.4, GILT, -0.2);
  c.restore();
}

/**
 * What the light from the house shows on the carriage: gilt lining, scrolls and
 * roses, and whose it is. It goes over the plain one, which stays dark grey.
 */
export function paintPaintwork(c: Ctx): void {
  const { x, y } = DOOR;
  // Lamplight from the house, on the side nearest to it.
  carriageBody(c);
  c.fillStyle = fade(c, 118, 0, 470, 0, 'rgba(255,200,120,0.2)', 'rgba(255,200,120,0.05)');
  c.fill();
  c.strokeStyle = GILT;
  c.lineWidth = 3;
  c.stroke();
  line(c, [122, 117, 472, 117], GILT, 2.5);
  for (let i = 0; i < 22; i++) oval(c, 129 + i * 16, 111.5, 2, 2, '#e9dfc6');
  // The same on both sides of the door.
  for (const k of [-1, 1]) {
    c.save();
    c.translate(297, 0);
    c.scale(k, 1);
    c.beginPath();
    c.moveTo(64, 138);
    c.lineTo(154, 138);
    c.quadraticCurveTo(158, 238, 116, 316);
    c.lineTo(64, 316);
    c.closePath();
    c.fillStyle = 'rgba(96,30,42,0.42)';
    c.fill();
    c.strokeStyle = GILT;
    c.lineWidth = 2;
    c.stroke();
    scroll(c, 106, 176, 0.92, -0.35);
    scroll(c, 106, 232, 0.92, 0.55);
    c.translate(212, 0);
    c.scale(-1, 1);
    scroll(c, 106, 176, 0.92, -0.35);
    scroll(c, 106, 232, 0.92, 0.55);
    c.restore();
    rose(c, 297 + k * 106, 202, 15);
    rose(c, 297 + k * 106, 262, 8);
    rose(c, 297 + k * 106, 154, 7);
  }
  // The door.
  c.strokeStyle = GILT;
  c.lineWidth = 3;
  c.strokeRect(x - 50, 142, 100, 184);
  c.lineWidth = 2;
  c.strokeRect(x - 37, y - 45, 74, 90);
  c.font = 'italic bold 33px Georgia, "Times New Roman", serif';
  c.textAlign = 'center';
  c.fillStyle = '#7d2630';
  c.fillText('Circus', x + 1.5, 288, 92);
  c.fillStyle = '#f3d98c';
  c.fillText('Circus', x - 0.5, 286, 92);
  for (const k of [-1, 1]) {
    curve(c, [x + k * 9, 308], [x + k * 24, 298], [x + k * 40, 309], GILT, 2.4);
    oval(c, x + k * 40, 311, 3, 3, GILT);
  }
  rose(c, x, 308, 6);
  // The driver's seat.
  line(c, [466, 270, 546, 270], GILT, 2.5);
  c.strokeStyle = GILT;
  c.lineWidth = 2;
  c.strokeRect(478, 292, 64, 34);
  carriageLamp(c);
}

function horse(c: Ctx): void {
  const coat = '#8a6b52';
  const dark = tone(coat, -0.4);
  for (const [x, k, colour] of [[640, -10, dark], [762, 12, dark], [622, 6, coat], [746, -8, coat]] as const) {
    line(c, [x, 318, x + k, 372, x + k * 0.4, 414], colour, 16);
    box(c, x + k * 0.4 - 11, 410, 24, 16, 4, '#241c1c');
  }
  curve(c, [604, 252], [566, 290], [582, 356], '#33241d', 18);
  blob(c, [[598, 316], [596, 250], [640, 228], [704, 236], [770, 226], [788, 270], [770, 322], [700, 338], [640, 334]], fade(c, 0, 228, 0, 338, tone(coat, 0.16), tone(coat, -0.3)));
  blob(c, [[738, 250], [768, 180], [796, 150], [822, 170], [806, 214], [786, 288], [748, 296]], fade(c, 740, 0, 820, 0, coat, tone(coat, 0.1)));
  blob(c, [[784, 156], [806, 138], [832, 158], [856, 198], [846, 216], [822, 208], [792, 188]], tone(coat, 0.06));
  poly(c, [[792, 146], [794, 120], [808, 142]], coat);
  oval(c, 816, 164, 4, 4.6, '#17120f');
  oval(c, 847, 200, 2.6, 3.4, '#3a2520');
  curve(c, [826, 208], [836, 212], [846, 206], '#3a2520', 2.4);
  for (let i = 0; i < 8; i++) curve(c, [794 - i * 6, 144 + i * 14], [770 - i * 6, 150 + i * 14], [768 - i * 5, 176 + i * 14], '#33241d', 9);
  line(c, [640, 234, 652, 330], '#2a2024', 7);
  line(c, [640, 300, 780, 286], '#2a2024', 5);
  curve(c, [838, 196], [700, 230], [530, 236], '#2a2024', 3);
}

/** The Great Trifle on its tray, the middle of the tray at the origin. */
export function trifle(c: Ctx): void {
  oval(c, 0, 2, 62, 11, '#7d7e88');
  oval(c, 0, -1, 62, 10, fade(c, -60, 0, 60, 0, '#eeeef2', '#a9aab4', '#dcdce2'));
  const layers = ['#8e2f3a', '#e8b04a', '#f0dfa8', '#c4473a', '#f3d27a'];
  layers.forEach((colour, i) => {
    const [low, high] = [26 + i * 2.6, 28.6 + i * 2.6];
    poly(c, [[-low, -5 - i * 7], [low, -5 - i * 7], [high, -12.5 - i * 7], [-high, -12.5 - i * 7]], colour);
  });
  blob(c, [[-42, -38], [-34, -48], [-18, -46], [-8, -56], [8, -57], [20, -47], [35, -48], [42, -38], [0, -33]], fade(c, 0, -57, 0, -34, '#fffdf6', '#e6dcc4'));
  for (let i = 0; i < 9; i++) line(c, [-30 + i * 7.5, -42 - (i % 3) * 3, -27 + i * 7.5, -44 - (i % 3) * 3], ['#c4473a', '#6d7f45', '#3c5a86'][i % 3]!, 2);
  oval(c, 0, -60, 5, 5, '#b5202c');
  curve(c, [0, -63], [3, -66], [8, -65], '#4d6a34', 1.4);
  poly(c, [[-26, -5], [26, -5], [41, -40], [36, -40], [22, -9], [-30, -9]], 'rgba(255,255,255,0.22)');
}

/** What a trifle looks like once it is worn. The middle of the head is at the origin. */
export const SPLAT = { width: 200, height: 230 } as const;
export function paintSplat(c: Ctx): void {
  c.translate(SPLAT.width / 2, 78);
  blob(c, [[-46, -4], [-52, -34], [-26, -52], [0, -60], [28, -52], [52, -30], [46, -2], [30, -16], [10, -10], [-12, -16], [-30, -8]], fade(c, 0, -60, 0, 0, '#fffdf6', '#efd9a0'));
  for (const [x, long] of [[-40, 60], [-22, 24], [20, 20], [40, 74]] as const) {
    line(c, [x, -14, x, long], '#f0cf7a', 13);
    oval(c, x, long + 3, 8, 9, '#f0cf7a');
  }
  for (const [x, y, r, colour] of [[-34, 88, 15, '#f7f0dc'], [18, 104, 19, '#e8b04a'], [-10, 122, 11, '#8e2f3a'], [40, 96, 9, '#f7f0dc'], [-46, 40, 9, '#8e2f3a'], [6, -34, 10, '#c4473a']] as const) oval(c, x, y, r, r * 0.8, colour);
  oval(c, 4, -64, 9, 9, '#b5202c');
  curve(c, [4, -72], [9, -80], [18, -79], '#4d6a34', 2.4);
}

/** Sneed, minding his own business, with one foot somewhere it should not be. Faces left. */
export const LURKER = { width: 300, height: 345 } as const;
export function paintLurker(c: Ctx): void {
  c.translate(LURKER.width - 110, 317);
  c.scale(-2.3, 2.3);
  line(c, [2, -50, 24, -22, 48, -5], tone('#efe9da', -0.08), 9);
  blob(c, [[43, -10], [51, -10], [62, -5], [62, 1], [46, 1]], '#241c1c');
  line(c, [50, -8, 56, -6], '#d8bd74', 2);
  c.translate(-PERSON.width / 2, -PERSON.feetY);
  drawPerson(c, 'sneed', 'side', 0);
}
