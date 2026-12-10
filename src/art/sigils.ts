import Phaser from 'phaser';
import { paint, rng, shade, type Painter } from './pixel';
import { HOUSES, type HouseId } from '../core/houses';
import { Buf, S, baylorBearHD, blit, emberaFlameHD } from './sigils_hd';

/** Heater-shield canvas for every sigil texture: `sigil_<house>`. */
export const SIGIL_W = 48;
export const SIGIL_H = 58;
const OUT = '#14101a';
const CX = 24;
const CY = 29;

function hw(y: number): number {
  if (y < 3 || y > 56) return -1;
  if (y < 32) return 21 - (y < 6 ? (6 - y) * 0.9 : 0);
  const t = (y - 32) / 24;
  return 21 * Math.sqrt(Math.max(0, 1 - t * t));
}
const inside = (x: number, y: number, inset = 0) => {
  const w = hw(y);
  return w >= 0 && Math.abs(x - CX + 0.5) <= w - inset && y >= 3 + inset && y <= 56 - inset;
};

function disc(p: Painter, cx: number, cy: number, r: number, c: string) {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) p.px(x, y, c);
}
function ell(p: Painter, cx: number, cy: number, rx: number, ry: number, c: string) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) p.px(x, y, c);
}
function thick(p: Painter, x0: number, y0: number, x1: number, y1: number, r: number, c: string) {
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2) || 1;
  for (let i = 0; i <= n; i++) disc(p, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, c);
}

function frame(p: Painter, main: string, trim: string, seed: number) {
  // outline, trim border, field with gradient + stipple
  for (let y = 0; y < SIGIL_H; y++) for (let x = 0; x < SIGIL_W; x++) {
    if (inside(x, y, -1.3)) p.px(x, y, OUT);
  }
  const r = rng(seed);
  for (let y = 0; y < SIGIL_H; y++) for (let x = 0; x < SIGIL_W; x++) {
    if (!inside(x, y)) continue;
    if (!inside(x, y, 2)) p.px(x, y, (x + y) % 11 === 0 ? shade(trim, -0.3) : trim);
    else if (!inside(x, y, 3)) p.px(x, y, OUT);
    else {
      const g = (y - 6) / 50;
      let c = shade(main, 0.14 - g * 0.34);
      if (r() < 0.07) c = shade(c, r() > 0.5 ? 0.08 : -0.1);
      p.px(x, y, c);
    }
  }
  // top-left gloss on the border
  for (let x = 6; x < 20; x++) if (inside(x, 4)) p.px(x, 4, shade(trim, 0.4));
}

function bear(p: Painter) {
  const W = '#f4efe2', S = '#cfc7b2', D = '#8a8274', K = '#2a2020';
  // back leg + body
  thick(p, 29, 41, 30, 48, 3, S);
  ell(p, 26, 33, 9, 12, S);
  ell(p, 25, 32, 8, 11, W);
  ell(p, 22, 28, 4, 6, '#ffffff');
  // front leg
  thick(p, 21, 42, 20, 48, 3, W);
  thick(p, 21, 42, 21, 48, 1.5, S);
  for (const x of [19, 21, 23]) p.px(x, 50, K);
  for (const x of [28, 30, 32]) p.px(x, 50, K);
  // raised arms (towards the left, clawing)
  thick(p, 19, 25, 11, 19, 3, W);
  thick(p, 22, 30, 12, 27, 2.6, W);
  for (const [x, y] of [[8, 17], [9, 15], [11, 15]]) p.px(x, y, K);
  for (const [x, y] of [[9, 26], [9, 28], [10, 29]]) p.px(x, y, K);
  // head + ears + snout
  disc(p, 22, 15, 7, S); disc(p, 21.5, 14.5, 6.4, W);
  disc(p, 18, 9, 2.2, W); disc(p, 18, 9, 1, D);
  disc(p, 27, 10, 2.2, W); disc(p, 27, 10, 1, D);
  ell(p, 16, 18, 5, 3.6, S);
  ell(p, 16, 17, 4.4, 3, W);
  p.px(12, 17, K); p.px(13, 17, K); p.px(12, 16, K);
  p.px(19, 13, K); p.px(24, 13, K);
  p.px(17, 19, '#a03a3a'); p.px(16, 19, '#a03a3a');
  // fur flecks
  for (const [x, y] of [[24, 24], [28, 30], [26, 38], [22, 36], [30, 27]]) p.px(x, y, S);
}

function chosenStar(p: Painter) {
  // pale radiance behind a gold eight-pointed star
  for (let y = 4; y < 56; y++) for (let x = 4; x < 44; x++) {
    if (!inside(x, y, 4)) continue;
    const dx = x - CX + 0.5, dy = y - CY;
    const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    const ray = Math.abs(Math.sin(a * 8 + 0.4));
    if (d < 21 && d > 6 && ray > 0.8 + d / 90) p.px(x, y, d < 12 ? '#b8d0ff' : d < 17 ? '#7f9ee0' : '#4a6cc0');
    else if (d <= 14) p.px(x, y, d < 9 ? '#6f90d8' : '#3f66b8');
  }
  const star = (R: number, r2: number, c: string, rot: number) => {
    for (let y = 0; y < 58; y++) for (let x = 0; x < 48; x++) {
      const dx = x - CX + 0.5, dy = y - CY;
      const d = Math.hypot(dx, dy);
      const a = Math.atan2(dy, dx) - rot;
      const k = Math.abs(((a * 4) / Math.PI) % 2); // 0..2 per point
      const f = k > 1 ? 2 - k : k;
      const lim = r2 + (R - r2) * (1 - f) ** 1.6;
      if (d <= lim) p.px(x, y, c);
    }
  };
  star(17, 4, '#8a5a14', 0); star(16, 3.6, '#d8a02a', 0);
  star(12.5, 3.2, '#8a5a14', Math.PI / 4); star(11.8, 3, '#f0c850', Math.PI / 4);
  star(8, 2.8, '#fff0b0', 0);
  disc(p, CX - 0.5, CY, 2.6, '#ffffff');
}

function flame(p: Painter, cx: number, top: number, bot: number, maxw: number, c: string, sway: number) {
  for (let y = top; y <= bot; y++) {
    const t = (y - top) / (bot - top);
    const w = maxw * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 1.05);
    const off = sway * Math.pow(1 - t, 2.2) * 6;
    for (let x = Math.floor(cx + off - w); x <= Math.ceil(cx + off + w); x++) if (Math.abs(x - cx - off) <= w) p.px(x, y, c);
  }
}
function emberFlame(p: Painter) {
  // ember glow on the black field
  for (let y = 4; y < 56; y++) for (let x = 4; x < 44; x++) {
    if (!inside(x, y, 4)) continue;
    const d = Math.hypot((x - CX) / 1.0, (y - 36) / 1.2);
    if (d < 16) p.px(x, y, d < 9 ? '#4a1a10' : d < 13 ? '#2e1410' : '#221012');
  }
  // cracked, glowing orb
  disc(p, CX, 41, 8.5, '#14100f'); disc(p, CX, 41, 7.5, '#3a2a28'); disc(p, CX - 2, 39, 5, '#4a3a36');
  for (const [a, b, c, d] of [[CX - 6, 40, CX - 1, 43], [CX - 1, 43, CX + 2, 38], [CX + 2, 38, CX + 6, 41], [CX - 1, 43, CX, 48], [CX - 3, 36, CX - 1, 39]])
    p.line(a, b, c, d, '#ff8a2a');
  // flames
  flame(p, CX - 5, 17, 38, 4, '#c8341a', -0.8);
  flame(p, CX + 5, 19, 38, 4, '#c8341a', 0.9);
  flame(p, CX, 8, 40, 9.5, '#e8541a', 0.4);
  flame(p, CX, 14, 39, 6.5, '#ff8a2a', 0.3);
  flame(p, CX, 21, 38, 3.8, '#ffc84a', 0.2);
  flame(p, CX, 27, 37, 2, '#fff0b0', 0.1);
  for (const [x, y] of [[15, 22], [33, 20], [12, 30], [36, 33], [19, 12], [30, 9]]) p.px(x, y, '#ffb04a');
}

function crescent(p: Painter) {
  const L = '#e4e4ee', M = '#b4b4c6', D = '#7a7a92';
  for (let y = 8; y < 52; y++) for (let x = 6; x < 42; x++) {
    const a = (x - 22) ** 2 + (y - 29) ** 2 <= 15 * 15;
    const b = (x - 29) ** 2 + (y - 26) ** 2 <= 12.5 * 12.5;
    if (a && !b) {
      const e = (x - 22) ** 2 + (y - 29) ** 2;
      p.px(x, y, e > 12.5 * 12.5 ? D : e > 9 * 9 ? M : L);
    }
  }
  // the weeping eye in the hollow
  ell(p, 30, 26, 6.4, 3.8, '#14101a');
  ell(p, 30, 26, 5.6, 3.1, '#f4f0ea');
  disc(p, 30, 26, 2.4, '#7a2a8a'); disc(p, 30, 26, 1.2, '#0c0810'); p.px(29, 25, '#ffffff');
  p.line(24, 24, 30, 21, '#14101a'); p.line(30, 21, 36, 24, '#14101a');
  // tear of blood
  ell(p, 30, 33, 1.2, 1.8, '#c8283a'); p.px(30, 31, '#c8283a'); p.px(30, 30, '#c8283a');
  for (const [x, y] of [[36, 12], [12, 12], [38, 40], [10, 44], [34, 46]]) { p.px(x, y, '#ffffff'); p.px(x + 1, y, '#a89ccc'); }
}

function serpentSword(p: Painter) {
  const B = '#2a2a30', G = '#4a4a54', H = '#8a9a8a';
  const sx = (y: number) => CX + 7.2 * Math.sin((y - 10) / 4.4);
  const snake = (front: boolean) => {
    for (let y = 12; y <= 50; y++) {
      const front_ = Math.cos((y - 10) / 4.4) > 0;
      if (front_ !== front) continue;
      const x = sx(y);
      disc(p, x, y, 2.3, B);
      disc(p, x, y, 1.6, ((y >> 1) % 2) ? G : '#3a3a44');
      p.px(Math.round(x) - 1, y - 1, H);
    }
  };
  snake(false);
  // sword
  p.rect(CX - 1, 7, 3, 33, '#d4dae0');
  p.rect(CX - 1, 7, 1, 33, '#ffffff'); p.rect(CX + 1, 7, 1, 33, '#8a96a4');
  p.rect(CX, 12, 1, 24, '#aab4c0');
  p.px(CX, 6, '#d4dae0'); p.px(CX, 5, '#aab4c0');
  p.rect(CX - 6, 40, 13, 3, '#c8a040'); p.rect(CX - 6, 40, 13, 1, '#f0d070'); p.rect(CX - 7, 41, 1, 2, '#c8a040'); p.rect(CX + 7, 41, 1, 2, '#c8a040');
  p.rect(CX - 1, 43, 3, 7, '#5a3a22'); for (let y = 44; y < 50; y += 2) p.rect(CX - 1, y, 3, 1, '#3a2414');
  disc(p, CX, 52, 2.2, '#c8a040');
  snake(true);
  // head at the top
  const hx = sx(12);
  ell(p, hx, 11, 3.4, 2.6, B); ell(p, hx, 11, 2.6, 1.8, G);
  p.px(Math.round(hx) - 1, 10, '#e8d44a'); p.px(Math.round(hx) + 1, 10, '#e8d44a');
  p.px(Math.round(hx), 7, '#c8283a'); p.px(Math.round(hx) - 1, 6, '#c8283a'); p.px(Math.round(hx) + 1, 6, '#c8283a');
}

function bowWheel(p: Painter) {
  const BR = '#5a3a22', BRL = '#8a5a34', IR = '#3a2a1c';
  // wheel / compass ring
  for (let y = 8; y < 52; y++) for (let x = 6; x < 42; x++) {
    const d = Math.hypot(x - CX + 0.5, y - CY);
    if (d <= 17 && d >= 14.5) p.px(x, y, d > 16.3 ? IR : BR);
    else if (d < 14.5 && d > 13.6) p.px(x, y, '#c8b488');
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    thick(p, CX + Math.cos(a) * 14.6, CY + Math.sin(a) * 14.6, CX + Math.cos(a) * 12, CY + Math.sin(a) * 12, 0.5, i % 4 === 0 ? IR : BR);
  }
  // bow
  const pts: [number, number][] = [];
  for (let a = -1.25; a <= 1.25; a += 0.03) pts.push([29 - 11 * Math.cos(a), CY + 13 * Math.sin(a)]);
  pts.forEach(([x, y]) => disc(p, x, y, 1.15, BR));
  pts.forEach(([x, y]) => p.px(Math.round(x) - 1, Math.round(y), BRL));
  const [tx, ty] = pts[0], [bx, by] = pts[pts.length - 1];
  p.line(tx, ty, 22, CY, '#e8dcc0'); p.line(bx, by, 22, CY, '#e8dcc0');
  // arrow, nocked and drawn
  p.line(22, CY, 40, CY, '#5a4a38'); p.line(22, CY - 1, 40, CY - 1, '#8a7456');
  for (let i = 0; i < 3; i++) { p.line(21 + i * 2, CY, 19 + i * 2, CY - 3, '#b83a3a'); p.line(21 + i * 2, CY, 19 + i * 2, CY + 3, '#b83a3a'); }
  p.px(41, CY, '#d4dae0'); p.px(40, CY - 2, '#d4dae0'); p.px(40, CY + 1, '#aab4c0'); p.px(42, CY, '#ffffff');
  p.rect(38, CY - 1, 3, 2, '#d4dae0');
  disc(p, 43, CY, 0.8, '#d4dae0');
}

const CHARGE: Record<HouseId, (p: Painter) => void> = {
  baylor: bear, chosen: chosenStar, embera: emberFlame, mithius: crescent, sisaliss: serpentSword, walton: bowWheel,
};

/** Paint all six house sigils into textures `sigil_<id>` (48x58, scale up with nearest filtering). */
export function makeSigils(scene: Phaser.Scene) {
  HOUSES.forEach((h, i) => {
    const hd = h.id === 'baylor' || h.id === 'embera';
    const k = hd ? S : 1; // the round-3 Baylor / Embera redraws use double-resolution textures
    paint(scene, `sigil_${h.id}`, SIGIL_W * k, SIGIL_H * k, (p) => {
      p.ctx.save();
      p.ctx.scale(k, k);
      const trim = h.id === 'embera' ? '#8a6a4a' : h.id === 'walton' ? '#7a5a38' : h.id === 'baylor' ? '#d8cca8' : h.id === 'chosen' ? '#e8c860' : h.id === 'mithius' ? '#b8b8c8' : '#a8b4a0';
      const field = h.id === 'embera' ? '#1c1618' : h.id === 'walton' ? '#d8c49a' : h.main;
      frame(p, field, trim, 100 + i);
      p.ctx.restore();
      if (hd) {
        const b = new Buf(SIGIL_W, SIGIL_H);
        if (h.id === 'baylor') baylorBearHD(b); else emberaFlameHD(b);
        blit(p, b);
      } else CHARGE[h.id](p);
    });
  });
}

export const sigilKey = (id: HouseId) => `sigil_${id}`;
