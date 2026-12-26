import type { GuardLook } from '../sim/level.ts';
import { type Ctx, box, line, oval } from './shapes.ts';

export type Look = GuardLook | 'child';
export type Facing = 'down' | 'up' | 'side' | 'asleep';

export const PERSON = { width: 96, height: 124, feetY: 114 } as const;
export const LOOKS: readonly Look[] = ['child', 'matron', 'cook', 'master', 'porter', 'constable'];
export const FACINGS: readonly Facing[] = ['down', 'up', 'side', 'asleep'];
/** Standing, then the two halves of a step. */
export const FRAMES = 3;

const INK = '#2a2230';

interface Style {
  scale: number;
  /** Body half-width. */
  girth: number;
  coat: string;
  legs: string;
  skirt?: boolean;
  apron?: string;
  skin: string;
  hair: string;
  buttons?: string;
}

const STYLES: Record<Look, Style> = {
  child: { scale: 0.8, girth: 15, coat: '#b5533c', legs: '#4c5a78', skin: '#f0bd94', hair: '#8a4a22' },
  matron: { scale: 1, girth: 18, coat: '#3f4566', legs: '#3f4566', skirt: true, apron: '#efe9da', skin: '#eebd9b', hair: '#8d8a92' },
  cook: { scale: 1, girth: 23, coat: '#8d5a72', legs: '#8d5a72', skirt: true, apron: '#f5efe0', skin: '#c98a5e', hair: '#3d2a24' },
  master: { scale: 1.02, girth: 24, coat: '#5a3450', legs: '#3a3340', skin: '#f3b59c', hair: '#d9d3c7', buttons: '#e2b13f' },
  porter: { scale: 1, girth: 18, coat: '#6b6a3e', legs: '#4a3d35', skin: '#dca883', hair: '#b9b3a8', buttons: '#3a3320' },
  constable: { scale: 1.06, girth: 19, coat: '#25375c', legs: '#1d2740', skin: '#8f5d3f', hair: '#1f1a1c', buttons: '#dfe5ee' },
};

/** Draws one person with their feet at (48, 114). `side` faces right. */
export function drawPerson(c: Ctx, look: Look, facing: Facing, frame: number): void {
  const s = STYLES[look];
  c.save();
  c.translate(PERSON.width / 2, PERSON.feetY);
  c.scale(s.scale, s.scale);
  c.lineWidth = 2.5;
  oval(c, 0, 0, s.girth + 6, 7, 'rgba(15,10,25,0.35)');

  const swing = frame === 0 ? 0 : frame === 1 ? 1 : -1;
  const side = facing === 'side';
  const bob = frame === 0 ? 0 : -2;

  // Legs and boots.
  for (const leg of [-1, 1]) {
    const x = side ? leg * swing * 8 : leg * 8;
    const lift = side ? 0 : Math.max(0, leg * swing) * 5;
    line(c, [x, -16, x, -6 - lift], s.skirt ? '#2f2b3a' : s.legs, 9);
    oval(c, x + (side ? 4 : 0), -3 - lift, 7, 4.5, INK);
  }

  c.translate(0, bob);
  const g = side ? s.girth * 0.82 : s.girth;

  // Body: a rounded bell for skirts, a barrel for coats.
  c.beginPath();
  if (s.skirt) {
    c.moveTo(-g * 0.7, -46);
    c.quadraticCurveTo(-g * 1.2, -20, -g * 1.15, -9);
    c.lineTo(g * 1.15, -9);
    c.quadraticCurveTo(g * 1.2, -20, g * 0.7, -46);
  } else {
    c.moveTo(-g * 0.75, -46);
    c.quadraticCurveTo(-g * 1.25, -28, -g, -13);
    c.lineTo(g, -13);
    c.quadraticCurveTo(g * 1.25, -28, g * 0.75, -46);
  }
  c.closePath();
  c.fillStyle = s.coat;
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2.5;
  c.stroke();

  if (s.apron && facing !== 'up') box(c, side ? 1 : -g * 0.62, -36, side ? g * 0.8 : g * 1.24, 25, 6, s.apron, 'rgba(42,34,48,0.5)');
  if (s.apron && facing === 'up') line(c, [-g * 0.8, -34, g * 0.8, -34], s.apron, 5);
  if (s.buttons && facing !== 'up') for (let i = 0; i < 3; i++) oval(c, side ? g * 0.6 : 0, -38 + i * 8, 2, 2, s.buttons);
  if (look === 'child' && facing !== 'up') {
    // A patch, and a scarf that has seen better days.
    box(c, side ? -4 : 3, -28, 9, 9, 1, '#d8a24a', INK);
  }

  // Arms.
  for (const arm of side ? [1] : [-1, 1]) {
    const x = side ? -1 : arm * (g + 1);
    const hand = side ? x + swing * 9 : x + arm * 2;
    const handY = -22 + (side ? 0 : arm * swing * 4);
    line(c, [x, -40, hand, handY], INK, 12);
    line(c, [x, -40, hand, handY], s.coat, 8);
    oval(c, hand, handY + 3, 4.5, 4.5, s.skin, INK);
  }

  drawHead(c, look, s, facing);
  drawExtras(c, look, facing, g);
  c.restore();
}

function drawHead(c: Ctx, look: Look, s: Style, facing: Facing): void {
  const side = facing === 'side';
  const y = -62;
  const r = look === 'child' ? 21 : 18;
  c.lineWidth = 2.5;
  if (facing !== 'up') oval(c, side ? -5 : 0, y - 2, r + 1, r + 1, s.hair, INK);
  oval(c, 0, y, r, r - 1, facing === 'up' ? s.hair : s.skin, INK);
  if (facing === 'up') return;

  if (!side) {
    for (const e of [-1, 1]) oval(c, e * r, y + 2, 3.5, 4.5, s.skin, INK);
  }
  const eyes = side ? [9] : [-7, 7];
  for (const x of eyes) {
    if (facing === 'asleep') {
      line(c, [x - 4, y, x, y + 3, x + 4, y], INK, 2.5);
      continue;
    }
    oval(c, x, y, 3.6, 4.6, '#fff');
    oval(c, x + (side ? 1.2 : 0), y + 0.8, 2.2, 3, INK);
  }
  // Eyebrows: raised and innocent for the child, stern for everyone else.
  for (const x of eyes) {
    const inward = side ? 1 : -Math.sign(x);
    line(c, look === 'child' ? [x - 3, y - 9, x + 3, y - 9] : [x - inward * 4, y - 9, x + inward * 4, y - 6], look === 'child' ? s.hair : INK, 2.5);
  }
  oval(c, side ? r : 0, y + 5, side ? 4 : 3, 3, s.skin, side ? INK : 'rgba(120,50,40,0.5)');

  if (look === 'child') {
    line(c, side ? [8, y + 11, 13, y + 9] : [-6, y + 10, 0, y + 13, 8, y + 9], INK, 2.2);
    for (const x of side ? [4] : [-12, 12]) oval(c, x, y + 7, 3, 2, 'rgba(210,80,60,0.45)');
  } else if (look === 'master' || look === 'constable') {
    const m = look === 'master' ? '#cfc8ba' : s.hair;
    if (side) line(c, [6, y + 11, 15, y + 9, 19, y + 12], m, 5);
    else line(c, [-14, y + 13, -6, y + 9, 0, y + 11, 6, y + 9, 14, y + 13], m, 5.5);
  } else if (look === 'porter') {
    oval(c, side ? 5 : 0, y + 14, side ? 10 : 13, 9, s.hair, INK);
  } else {
    line(c, side ? [8, y + 11, 14, y + 11] : [-5, y + 11, 5, y + 11], '#8d3f3a', 2.5);
  }
}

function drawExtras(c: Ctx, look: Look, facing: Facing, g: number): void {
  const side = facing === 'side';
  const y = -62;
  c.lineWidth = 2.5;
  switch (look) {
    case 'child':
      // A cap three sizes too big, with hair escaping from it.
      oval(c, side ? -2 : 0, y - 13, 24, 12, '#5d6b52', INK);
      if (facing !== 'up') oval(c, side ? 14 : 0, y - 8, side ? 13 : 17, 4.5, '#465140', INK);
      line(c, [-3, y - 25, 2, y - 27], '#465140', 5);
      if (facing === 'down') line(c, [-12, y - 5, -9, y - 1, -6, y - 6], '#8a4a22', 4);
      if (facing === 'down') box(c, -13, -47, 26, 7, 3, '#e2b13f', INK);
      else box(c, -11, -47, 22, 7, 3, '#e2b13f', INK);
      break;
    case 'matron':
      if (facing === 'up') oval(c, 0, y - 2, 21, 20, '#efe9da', INK);
      else {
        c.beginPath();
        c.ellipse(side ? -4 : 0, y - 5, 21, 18, 0, Math.PI, Math.PI * 2);
        c.closePath();
        c.fillStyle = '#efe9da';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2.5;
        c.stroke();
        line(c, side ? [-20, y - 5, 14, y - 6] : [-20, y - 6, 20, y - 6], '#fffaf0', 6);
      }
      break;
    case 'cook':
      box(c, -15, y - 26, 30, 14, 3, '#f5efe0', INK);
      oval(c, -9, y - 30, 11, 9, '#f5efe0', INK);
      oval(c, 9, y - 30, 11, 9, '#f5efe0', INK);
      oval(c, 0, y - 34, 12, 10, '#f5efe0');
      if (side) line(c, [10, -20, 26, -34], '#b98d4f', 5);
      break;
    case 'master':
      oval(c, 0, y - 13, 24, 5, '#2b2530', INK);
      box(c, -15, y - 40, 30, 27, 3, '#2b2530', INK);
      c.fillStyle = '#a8493f';
      c.fillRect(-14, y - 21, 28, 6);
      break;
    case 'porter':
      oval(c, 0, y - 13, 20, 9, '#4a3d35', INK);
      if (facing !== 'up') oval(c, side ? 13 : 0, y - 8, side ? 11 : 15, 4, '#382d27', INK);
      box(c, g + 1, -20, 13, 16, 3, '#ffd968', INK);
      line(c, [g + 3, -21, g + 7, -27, g + 11, -21], INK, 2.5);
      break;
    case 'constable':
      c.beginPath();
      c.ellipse(0, y - 9, 20, 27, 0, Math.PI, Math.PI * 2);
      c.closePath();
      c.fillStyle = '#1d2740';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 2.5;
      c.stroke();
      oval(c, 0, y - 9, 23, 4.5, '#141b2e', INK);
      oval(c, 0, y - 37, 3.5, 3.5, '#dfe5ee', INK);
      if (facing !== 'up') oval(c, side ? 10 : 0, y - 20, 5, 6, '#dfe5ee', INK);
      line(c, [-g * 0.9, -20, g * 0.9, -20], '#11182a', 5);
      break;
  }
}
