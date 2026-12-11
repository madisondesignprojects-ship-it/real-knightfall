import Phaser from 'phaser';
import { paint, shade, stampGrid, type Px } from './pixel';

export const FW = 16;
export const FH = 28;

export const HAIR_STYLES = ['Short', 'Long', 'Ponytail', 'Bun', 'Shaggy'];
export const HAIR_COLORS = ['#2a1a12', '#5a3420', '#8a5a2a', '#d8b060', '#a8381e', '#e8e4dc', '#1c1c2c', '#6a6a72'];
export const EYE_STYLES = ['Round', 'Narrow', 'Wide'];
export const EYE_COLORS = ['#3a2a1a', '#2a5aa8', '#3a8a4a', '#7a5a2a', '#6a6a7a', '#8a3a8a'];

export interface Look {
  kind: 'kid' | 'adult';
  body: 'boy' | 'girl';
  skin: string;
  hair: number;
  hairColor: string;
  eyes: number;
  eyeColor: string;
  top: string;
  trim: string;
  bottom: string;
  shoes: string;
  apron?: boolean;
  emblem?: string;
  shadow?: boolean;
}

type Dir = 'down' | 'up' | 'side';

function frame(l: Look, dir: Dir, step: number, closed = false): Px[][] {
  const g: Px[][] = Array.from({ length: FH }, () => Array<Px>(FW).fill(null));
  const set = (x: number, y: number, c: string | null) => {
    if (x >= 0 && x < FW && y >= 0 && y < FH) g[y][x] = c;
  };
  const fill = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c);
  };
  const S = l.shadow;
  const skin = S ? '#4a4458' : l.skin;
  const skinD = shade(skin, -0.18);
  const hair = S ? '#3a3648' : l.hairColor;
  const hairL = shade(hair, 0.22);
  const hairD = shade(hair, -0.25);
  const top = S ? '#423e52' : l.top;
  const topD = shade(top, -0.25);
  const trim = S ? '#423e52' : l.trim;
  const bottom = S ? '#36324a' : l.bottom;
  const shoes = S ? '#2a2638' : l.shoes;

  const adult = l.kind === 'adult';
  const T = adult ? 2 : 5; // head top
  const bob = step === 0 ? 0 : 1; // walking bob
  const hT = T + bob;
  const torso0 = hT + 9;
  const torso1 = adult ? torso0 + 8 : torso0 + 6;
  const legs0 = torso1 + 1;
  const feet = FH - 1;

  // legs
  const lLift = step === 1 ? 1 : 0;
  const rLift = step === 2 ? 1 : 0;
  if (dir === 'side') {
    if (step === 0) {
      fill(6, legs0, 9, feet - 1, bottom);
      fill(6, feet, 10, feet, shoes);
    } else {
      const a = step === 1 ? 1 : -1;
      fill(7 + a, legs0, 9 + a, feet - 1, bottom);
      fill(7 + a, feet, 10 + a, feet, shoes);
      fill(7 - a, legs0, 9 - a, feet - 2, shade(bottom, -0.2));
      fill(7 - a, feet - 1, 10 - a, feet - 1, shoes);
    }
  } else {
    fill(5, legs0, 7, feet - 1 - lLift, bottom);
    fill(5, feet - lLift, 7, feet - lLift, shoes);
    fill(8, legs0, 10, feet - 1 - rLift, bottom);
    fill(8, feet - rLift, 10, feet - rLift, shoes);
  }

  // torso
  fill(4, torso0, 11, torso1, top);
  fill(4, torso0, 4, torso1, topD);
  if (l.body === 'girl') {
    // Round 10 (XVII): a flat front; the skirt only flares a little at the hem, never in profile
    fill(4, torso1 - 1, 11, torso1 + 2, top);
    if (dir === 'side') fill(4, torso1 + 2, 11, torso1 + 2, topD); else fill(3, torso1 + 2, 12, torso1 + 2, topD);
  }
  fill(4, torso1 - (l.body === 'girl' ? 3 : 1), 11, torso1 - (l.body === 'girl' ? 3 : 1), trim);
  if (l.apron && dir !== 'up') fill(5, torso0 + 2, 10, torso1 + 2, '#ece6da');
  if (l.emblem && dir === 'down') {
    fill(7, torso0 + 2, 8, torso0 + 3, l.emblem);
  }
  // arms
  const swing = step === 0 ? 0 : step === 1 ? 1 : -1;
  if (dir === 'side') {
    fill(7 - swing, torso0 + 1, 8 - swing, torso0 + 4, topD);
    fill(7 - swing, torso0 + 5, 8 - swing, torso0 + 5, skin);
  } else {
    fill(3, torso0 + 1 + Math.max(0, swing), 3, torso0 + 4 + Math.max(0, swing), topD);
    set(3, torso0 + 5 + Math.max(0, swing), skin);
    fill(12, torso0 + 1 + Math.max(0, -swing), 12, torso0 + 4 + Math.max(0, -swing), topD);
    set(12, torso0 + 5 + Math.max(0, -swing), skin);
  }
  // neck
  fill(7, hT + 8, 8, hT + 9, skinD);

  // head
  const hx0 = dir === 'side' ? 5 : 4;
  const hx1 = dir === 'side' ? 12 : 11;
  fill(hx0, hT, hx1, hT + 8, skin);
  fill(hx0, hT + 8, hx1, hT + 8, skinD);
  set(hx0, hT, null); set(hx1, hT, null); set(hx0, hT + 8, null); set(hx1, hT + 8, null);

  // face
  const er = hT + 4;
  const eye = S ? null : l.eyeColor;
  if (eye && dir === 'down') {
    for (const ex of [5, 9]) {
      if (closed) { fill(ex, er + 1, ex + 1, er + 1, shade(skin, -0.4)); continue; }
      if (l.eyes === 0) { fill(ex + 1, er, ex + 1, er + 1, eye); set(ex, er + 1, '#f4f0ea'); }
      else if (l.eyes === 1) { fill(ex, er + 1, ex + 1, er + 1, eye); fill(ex, er, ex + 1, er, shade(skin, -0.35)); }
      else { fill(ex, er, ex + 1, er + 1, eye); set(ex, er, '#f4f0ea'); }
    }
    set(7, hT + 6, skinD); set(8, hT + 6, skinD);
    if (l.body === 'girl') { set(5, hT + 6, shade('#e08080', 0.3)); set(10, hT + 6, shade('#e08080', 0.3)); }
  } else if (eye && dir === 'side') {
    if (l.eyes === 1) set(11, er + 1, eye);
    else { fill(11, er, 11, er + 1, eye); if (l.eyes === 2) set(10, er, '#f4f0ea'); }
    set(13, er + 2, skin);
  }

  // hair
  const st = l.hair;
  if (dir === 'down') {
    fill(4, hT, 11, hT + 2, hair);
    fill(4, hT + 3, 4, hT + 4, hair); fill(11, hT + 3, 11, hT + 4, hair);
    set(5, hT + 3, hair); set(7, hT + 3, hair); set(10, hT + 3, hair);
    fill(5, hT, 8, hT, hairL);
    if (st === 1) { fill(3, hT + 1, 3, hT + 12, hair); fill(12, hT + 1, 12, hT + 12, hair); fill(4, hT + 5, 4, hT + 11, hairD); fill(11, hT + 5, 11, hT + 11, hairD); }
    if (st === 2) { fill(12, hT + 3, 13, hT + 8, hair); set(13, hT + 9, hairD); }
    if (st === 3) { fill(6, hT - 2, 9, hT - 1, hair); fill(6, hT - 2, 7, hT - 2, hairL); }
    if (st === 4) { set(4, hT - 1, hair); set(6, hT - 1, hair); set(9, hT - 1, hair); set(11, hT - 1, hair); fill(4, hT + 3, 11, hT + 3, hair); set(6, hT + 4, hair); set(9, hT + 4, hair); }
  } else if (dir === 'up') {
    fill(4, hT, 11, hT + 7, hair);
    fill(5, hT, 8, hT, hairL);
    fill(4, hT + 6, 11, hT + 7, hairD);
    if (st === 1) fill(3, hT + 2, 12, hT + 12, hair);
    if (st === 2) { fill(7, hT + 7, 8, hT + 12, hair); set(7, hT + 13, hairD); }
    if (st === 3) { fill(6, hT - 2, 9, hT - 1, hair); fill(7, hT + 6, 8, hT + 7, hairD); }
    if (st === 4) { set(4, hT - 1, hair); set(7, hT - 1, hair); set(10, hT - 1, hair); }
  } else {
    fill(5, hT, 12, hT + 1, hair);
    fill(5, hT + 2, 9, hT + 6, hair);
    fill(6, hT, 10, hT, hairL);
    set(12, hT + 2, hair);
    if (st === 1) fill(4, hT + 2, 8, hT + 12, hair);
    if (st === 2) { fill(3, hT + 2, 5, hT + 4, hair); fill(2, hT + 4, 3, hT + 10, hair); }
    if (st === 3) fill(4, hT - 2, 7, hT + 1, hair);
    if (st === 4) { set(6, hT - 1, hair); set(9, hT - 1, hair); set(4, hT + 3, hair); set(4, hT + 5, hair); }
  }
  return g;
}

const DIRS: Dir[] = ['down', 'up', 'side'];

/**
 * Builds a 9-frame strip (down/up/side x idle,stepA,stepB) for a look and
 * registers walk animations: `${key}_down`, `${key}_up`, `${key}_side`.
 */
export function makeCharacter(scene: Phaser.Scene, key: string, look: Look) {
  const outline = look.shadow ? '#a89cc8' : '#1a1220';
  paint(scene, key, FW * 10, FH, (p) => {
    DIRS.forEach((d, di) => {
      for (let s = 0; s < 3; s++) stampGrid(p, frame(look, d, s), (di * 3 + s) * FW, 0, outline);
    });
    stampGrid(p, frame(look, 'down', 0, true), 9 * FW, 0, outline);
  });
  const tex = scene.textures.get(key);
  for (let i = 0; i < 10; i++) tex.add(i, 0, i * FW, 0, FW, FH);
  DIRS.forEach((d, di) => {
    const k = `${key}_${d}`;
    if (scene.anims.exists(k)) scene.anims.remove(k);
    scene.anims.create({
      key: k,
      frames: [1, 0, 2, 0].map((s) => ({ key, frame: di * 3 + s })),
      frameRate: 8,
      repeat: -1,
    });
  });
}

export const FRAME = { down: 0, up: 3, side: 6, sleep: 9 };

export const SKIN = '#f0c8a0';

export function boyLook(): Look {
  return { kind: 'kid', body: 'boy', skin: SKIN, hair: 4, hairColor: '#5a3420', eyes: 0, eyeColor: '#3a2a1a', top: '#3a6aa8', trim: '#e8e0d0', bottom: '#3a3a52', shoes: '#5a3020' };
}

export function momLook(): Look {
  return { kind: 'adult', body: 'girl', skin: SKIN, hair: 3, hairColor: '#6a3a1e', eyes: 0, eyeColor: '#3a2a1a', top: '#b05a5a', trim: '#7a3a3a', bottom: '#4a3a4a', shoes: '#3a2a22', apron: true };
}

export function shadowLook(): Look {
  return { ...boyLook(), kind: 'adult', hair: 0, shadow: true };
}
