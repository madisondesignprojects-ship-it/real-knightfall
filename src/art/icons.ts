import Phaser from 'phaser';
import { paint, rng, shade, type Painter } from './pixel';

/**
 * Codex illustrations, all drawn in code (original art, no external assets).
 *  - `ic_<name>`   24x24 emblem icons (weapons, stats, seasons, people, creatures)
 *  - `land_<id>`   96x56 landscape vignettes for the six homelands + the hidden Ashed land
 */
export const ICON = 24;
export const LAND_W = 96;
export const LAND_H = 56;
const OUT = '#16101c';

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
function poly(p: Painter, pts: [number, number][], c: string) {
  const ys = pts.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y + 0.5 && y1 > y + 0.5) || (y1 <= y + 0.5 && y0 > y + 0.5)) xs.push(x0 + ((y + 0.5 - y0) * (x1 - x0)) / (y1 - y0));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) p.px(x, y, c);
  }
}
function star4(p: Painter, cx: number, cy: number, R: number, r: number, c: string) {
  poly(p, [[cx, cy - R], [cx + r, cy - r], [cx + R, cy], [cx + r, cy + r], [cx, cy + R], [cx - r, cy + r], [cx - R, cy], [cx - r, cy - r]], c);
}
/** 1px dark outline around every opaque pixel. */
function outline(p: Painter) {
  const { ctx, w, h } = p;
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 20;
  const add: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push(x, y);
  for (let i = 0; i < add.length; i += 2) p.px(add[i], add[i + 1], OUT);
}

const bust = (p: Painter, skin: string, hair: string, cloth: string, hs = 1, bun = false) => {
  ell(p, 12, 21, 8, 6, cloth); ell(p, 12, 20, 6.6, 4.6, shade(cloth, 0.15));
  disc(p, 12, 11, 5 * hs, skin);
  ell(p, 12, 8 + (1 - hs) * 2, 5.6 * hs, 3.4 * hs, hair);
  if (bun) disc(p, 12, 3.5, 2.4, hair);
  p.px(10, 12, '#2a1a1a'); p.px(14, 12, '#2a1a1a');
};

const DRAW: Record<string, (p: Painter) => void> = {
  // ---- weapons ----
  greatsword: (p) => {
    thick(p, 7, 17, 19, 5, 1.9, '#9aa4b0'); thick(p, 7, 17, 19, 5, 1.1, '#e8ecf0'); p.line(7, 17, 19, 5, '#ffffff');
    thick(p, 4.5, 13, 11, 19.5, 1.1, '#c8902a'); thick(p, 6, 18, 3, 21, 1.1, '#6a3c20'); disc(p, 2.4, 21.6, 1.4, '#f0c850');
  },
  battleaxe: (p) => {
    thick(p, 5, 20, 17, 7, 1.2, '#6a3c20'); thick(p, 5, 20, 17, 7, 0.5, '#9a6a3a');
    poly(p, [[13, 3], [21, 2], [22, 10], [16, 11], [18, 7]], '#9aa4b0'); poly(p, [[14, 4], [20, 3.5], [21, 9], [18, 7.5]], '#e8ecf0');
    p.line(13, 3, 18, 7, '#5a6270');
  },
  mace: (p) => {
    thick(p, 5, 20, 15, 11, 1.2, '#6a3c20');
    disc(p, 17, 8, 4.6, '#5a6270'); disc(p, 16, 7, 3, '#9aa4b0'); disc(p, 15.5, 6.5, 1.2, '#e8ecf0');
    for (const [x, y] of [[17, 2], [22, 8], [17, 14], [12, 8], [21, 4], [21, 12], [13, 4], [13, 12]]) disc(p, x, y, 1, '#c8d0d8');
  },
  maul: (p) => {
    thick(p, 4, 21, 16, 9, 1.3, '#6a3c20');
    poly(p, [[12, 3], [21, 11], [18, 15], [9, 7]], '#5a6270'); poly(p, [[12, 4], [19.5, 11], [18, 12.5], [11, 6]], '#9aa4b0');
    thick(p, 14, 7, 17, 10, 0.9, '#c8902a');
  },
  quickblade: (p) => {
    thick(p, 7, 17, 20, 4, 1.1, '#e8ecf0'); p.line(7, 17, 20, 4, '#ffffff');
    thick(p, 6, 14, 10, 18, 0.9, '#c8902a'); thick(p, 6, 18, 3.5, 20.5, 1, '#3a2a4a'); disc(p, 2.8, 21.2, 1, '#c8902a');
  },
  whip: (p) => {
    thick(p, 4, 20, 8, 16, 1.5, '#4a2c18'); p.line(4, 20, 8, 16, '#8a5a34');
    let px = 8, py = 16;
    for (let t = 0; t <= 1; t += 0.03) {
      const x = 8 + t * 12, y = 16 - t * 12 + Math.sin(t * 9) * 3.6;
      thick(p, px, py, x, y, 0.7, t > 0.85 ? '#e8d4a0' : '#a8602a'); px = x; py = y;
    }
  },
  bow: (p) => {
    const pts: [number, number][] = [];
    for (let a = -1.25; a <= 1.25; a += 0.05) pts.push([16 - 9 * Math.cos(a), 12 + 10 * Math.sin(a)]);
    pts.forEach(([x, y]) => disc(p, x, y, 1.2, '#6a3c20'));
    pts.forEach(([x, y]) => p.px(x - 1, y, '#a8703a'));
    p.line(pts[0][0], pts[0][1], 10, 12, '#e8dcc0'); p.line(pts[pts.length - 1][0], pts[pts.length - 1][1], 10, 12, '#e8dcc0');
    p.line(10, 12, 22, 12, '#8a7456'); poly(p, [[22.5, 12], [20, 10], [20, 14]], '#e8ecf0');
    p.line(10, 12, 8, 10, '#c8342a'); p.line(10, 12, 8, 14, '#c8342a');
  },
  talisman: (p) => {
    p.line(6, 2, 12, 9, '#c8902a'); p.line(18, 2, 12, 9, '#c8902a');
    poly(p, [[12, 8], [18, 14], [12, 22], [6, 14]], '#c8902a'); poly(p, [[12, 10], [16, 14], [12, 20], [8, 14]], '#f0c850');
    disc(p, 12, 15, 2.6, '#3a6ac8'); disc(p, 11.3, 14.2, 1, '#8ac8f0');
  },
  holy: (p) => {
    disc(p, 12, 12, 10, '#5a4a20'); disc(p, 12, 12, 8, '#8a7430');
    star4(p, 12, 12, 11, 2.4, '#f0c850'); star4(p, 12, 12, 7, 1.8, '#fff2c0'); disc(p, 12, 12, 2, '#ffffff');
  },
  curse: (p) => {
    for (let y = 2; y < 22; y++) for (let x = 2; x < 22; x++) {
      const a = (x - 11) ** 2 + (y - 12) ** 2 <= 81, b = (x - 15) ** 2 + (y - 9) ** 2 <= 56;
      if (a && !b) p.px(x, y, ((x - 11) ** 2 + (y - 12) ** 2) > 49 ? '#4a2a7a' : '#8a4ac8');
    }
    for (const [x, y] of [[17, 17], [20, 11], [14, 20]]) { p.px(x, y, '#e8c8ff'); p.px(x + 1, y, '#8a4ac8'); p.px(x, y + 1, '#8a4ac8'); }
    p.px(16, 6, '#ffffff');
  },
  // ---- stats ----
  dex: (p) => { poly(p, [[14, 1], [5, 13], [11, 13], [8, 23], [19, 9], [13, 9], [17, 1]], '#f0c850'); poly(p, [[14, 3], [8, 12], [12, 12], [10, 19], [16, 10], [12, 10], [15, 3]], '#fff2c0'); },
  faith: (p) => { disc(p, 12, 12, 10, '#4a4220'); rectc(p, 10.5, 3, 3, 18, '#f0c850'); rectc(p, 5, 9, 14, 3, '#f0c850'); rectc(p, 11.3, 5, 1.4, 14, '#fff6d0'); },
  occult: (p) => {
    ell(p, 12, 12, 10, 6, '#f4f0ea'); ell(p, 12, 12, 10, 6, '#f4f0ea');
    disc(p, 12, 12, 4.6, '#7a2a8a'); disc(p, 12, 12, 2.4, '#0c0810'); p.px(10, 10, '#ffffff');
    p.line(2, 12, 6, 8, '#4a2a7a'); p.line(22, 12, 18, 8, '#4a2a7a');
  },
  brawn: (p) => {
    ell(p, 12, 11, 8, 7, '#e0a878'); ell(p, 12, 10, 7, 5.4, '#f0c8a0');
    for (const x of [7.5, 10.5, 13.5, 16.5]) p.line(x, 6, x, 12, '#b07a4a');
    thick(p, 5, 13, 8, 16, 1.7, '#e0a878'); rectc(p, 7, 17, 11, 5, '#c8342a'); rectc(p, 7, 17, 11, 1, '#e8645a');
  },
  luck: (p) => {
    for (const [x, y] of [[9, 8.5], [15, 8.5], [9, 14.5], [15, 14.5]]) { disc(p, x, y, 3.7, '#2a7a3a'); disc(p, x - 0.6, y - 0.6, 2.4, '#4ac05a'); }
    disc(p, 12, 11.5, 1.6, '#2a7a3a'); thick(p, 12, 13, 16, 22, 0.8, '#6a3c20');
  },
  vigor: (p) => {
    disc(p, 8, 8, 5, '#c8342a'); disc(p, 16, 8, 5, '#c8342a'); poly(p, [[3, 10], [21, 10], [12, 21]], '#c8342a');
    disc(p, 7, 6.5, 2, '#f0645a'); p.px(6, 5, '#ffffff'); p.px(7, 5, '#ffe0dc');
  },
  intel: (p) => {
    disc(p, 12, 12, 9, '#1c3a8a'); disc(p, 11, 11, 7, '#3a6ac8'); disc(p, 9.5, 9, 3.2, '#8ac8f0');
    star4(p, 16, 8, 4, 1, '#ffffff'); p.px(8, 8, '#ffffff'); star4(p, 8, 16, 2.4, 0.7, '#cfe8ff');
  },
  poise: (p) => {
    poly(p, [[4, 3], [20, 3], [20, 13], [12, 22], [4, 13]], '#c8902a'); poly(p, [[6, 5], [18, 5], [18, 12.5], [12, 19.5], [6, 12.5]], '#5a6a9a');
    poly(p, [[6, 5], [12, 5], [12, 19.5], [6, 12.5]], '#7a8ac0'); rectc(p, 11.2, 6, 1.6, 12, '#f0c850'); rectc(p, 7, 9, 10, 1.6, '#f0c850');
  },
  speech: (p) => { ell(p, 12, 10, 10, 7, '#e8ecf0'); poly(p, [[6, 15], [12, 15], [5, 21]], '#e8ecf0'); for (const x of [8, 12, 16]) disc(p, x, 10, 1.2, '#5a6270'); },
  pickpocket: (p) => {
    ell(p, 12, 16, 7.5, 6, '#7a4a2a'); ell(p, 11, 15, 5.5, 4, '#a8703a'); rectc(p, 8, 8, 8, 3, '#7a4a2a'); rectc(p, 8, 10, 8, 1.5, '#f0c850');
    disc(p, 19, 5, 3, '#c8902a'); disc(p, 19, 5, 2, '#f0c850'); p.px(18, 4, '#fff2c0');
  },
  sneak: (p) => {
    for (const [cx, cy, c, hl] of [[8, 15, '#6a6070', '#8a809a'], [16, 8, '#9a90a8', '#c0b8d0']] as [number, number, string, string][]) {
      ell(p, cx, cy, 2.8, 4.4, c); ell(p, cx - 0.6, cy - 0.6, 1.6, 3, hl); ell(p, cx, cy + 6.2, 2, 1.8, c);
      for (const t of [-2, -0.7, 0.7, 2]) disc(p, cx + t, cy - 5.6 + Math.abs(t) * 0.3, 0.8, c);
    }
  },
  ranged: (p) => {
    disc(p, 11, 13, 9, '#e8ecf0'); disc(p, 11, 13, 7, '#c8342a'); disc(p, 11, 13, 5, '#e8ecf0'); disc(p, 11, 13, 3, '#c8342a'); disc(p, 11, 13, 1, '#f0c850');
    thick(p, 11, 13, 21, 3, 0.7, '#8a7456'); poly(p, [[22, 2], [18, 3], [21, 6]], '#d0d6dc');
  },
  alchemy: (p) => {
    poly(p, [[9, 3], [15, 3], [15, 9], [20, 20], [4, 20], [9, 9]], '#c8e0f0'); poly(p, [[7.5, 14], [16.5, 14], [19, 19.5], [5, 19.5]], '#3ac05a');
    rectc(p, 8, 1, 8, 2.4, '#7a4a2a'); disc(p, 10, 16.5, 1, '#a8f0b0'); disc(p, 14, 17.5, 0.8, '#a8f0b0'); p.px(10, 11, '#ffffff');
  },
  enchant: (p) => {
    thick(p, 4, 20, 14, 10, 1.1, '#6a3c20'); thick(p, 12, 12, 14, 10, 1.1, '#c8902a');
    star4(p, 17, 7, 5.5, 1.4, '#8ac8f0'); star4(p, 17, 7, 3.2, 1, '#ffffff'); star4(p, 6, 6, 2.6, 0.7, '#c8a8ff'); star4(p, 20, 17, 2.4, 0.7, '#fff2c0');
  },
  boot: (p) => {
    rectc(p, 10, 3, 7, 13, '#7a4a2a'); rectc(p, 10, 3, 2, 13, '#a8703a'); poly(p, [[10, 14], [17, 14], [22, 18], [22, 21], [8, 21], [8, 17]], '#5a3418');
    rectc(p, 8, 20, 14, 2, '#2a1a10'); for (let i = 0; i < 3; i++) p.line(1, 8 + i * 4, 6 + i, 8 + i * 4, '#9ac0e0');
  },
  // ---- seasons ----
  spring: (p) => {
    ell(p, 12, 20, 10, 3, '#6a4a2a'); ell(p, 12, 19.5, 8, 2, '#8a6a3a'); thick(p, 12, 19, 12, 9, 0.9, '#2a7a3a');
    ell(p, 8, 9, 4.4, 2.4, '#4ac05a'); ell(p, 16, 7, 4.4, 2.4, '#4ac05a'); p.px(6, 8, '#a8f0b0'); p.px(14, 6, '#a8f0b0');
    for (const [x, y] of [[4, 4], [20, 4], [18, 12]]) { p.px(x, y, '#8ac8f0'); p.px(x, y + 1, '#5a98d0'); }
  },
  summer: (p) => {
    disc(p, 12, 12, 6.4, '#f0a820'); disc(p, 12, 12, 5, '#ffd84a'); disc(p, 10.5, 10.5, 2, '#fff6c0');
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; thick(p, 12 + Math.cos(a) * 8.4, 12 + Math.sin(a) * 8.4, 12 + Math.cos(a) * 11, 12 + Math.sin(a) * 11, 0.7, '#ffd84a'); }
  },
  autumn: (p) => {
    poly(p, [[12, 2], [16, 7], [21, 7], [17, 12], [20, 17], [14, 16], [12, 21], [10, 16], [4, 17], [7, 12], [3, 7], [8, 7]], '#d8601a');
    poly(p, [[12, 4], [15, 8], [18, 8.5], [15, 12], [12, 16], [9, 12], [6, 8.5], [9, 8]], '#f08a2a'); p.line(12, 5, 12, 21, '#8a3a10'); p.line(12, 12, 16, 9, '#8a3a10'); p.line(12, 12, 8, 9, '#8a3a10');
  },
  winter: (p) => {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; thick(p, 12 - Math.cos(a) * 10, 12 - Math.sin(a) * 10, 12 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, 0.8, '#cfe8ff'); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const ex = 12 + Math.cos(a) * 7, ey = 12 + Math.sin(a) * 7;
      thick(p, ex, ey, ex + Math.cos(a + 0.8) * 3, ey + Math.sin(a + 0.8) * 3, 0.6, '#ffffff'); thick(p, ex, ey, ex + Math.cos(a - 0.8) * 3, ey + Math.sin(a - 0.8) * 3, 0.6, '#ffffff'); }
    disc(p, 12, 12, 1.8, '#ffffff');
  },
  // ---- people ----
  mom: (p) => bust(p, '#f0c8a0', '#6a3c20', '#4a7aa8', 1, true),
  boy: (p) => bust(p, '#f0c8a0', '#4a3020', '#3a8a5a'),
  hero: (p) => { bust(p, '#f0c8a0', '#3a2a20', '#5a5a6a'); p.line(7, 17, 17, 17, '#c8902a'); },
  girl: (p) => { ell(p, 12, 22, 6, 5, '#2a2634'); disc(p, 12, 14, 3.8, '#2a2634'); ell(p, 12, 12, 4.4, 2.6, '#1c1824'); rng(1); p.px(12, 15, '#6a6070'); },
  another: (p) => {
    disc(p, 12, 12, 10, '#1c1228'); disc(p, 12, 12, 8, '#2a1a40');
    ell(p, 12, 12, 7, 4, '#4a2a7a'); disc(p, 12, 12, 2.6, '#c8a8ff'); disc(p, 12, 12, 1, '#0c0810');
  },
  clergy: (p) => { bust(p, '#f0c8a0', '#c8c8d0', '#e8e4d8'); rectc(p, 11.3, 16, 1.5, 6, '#c8902a'); rectc(p, 9.5, 18, 5, 1.5, '#c8902a'); },
  // ---- creatures ----
  ashed: (p) => {
    ell(p, 12, 17, 6, 6.4, '#3a3234'); disc(p, 12, 8.5, 4.2, '#3a3234'); ell(p, 12, 17, 4, 4.4, '#4a4244');
    thick(p, 8, 13, 5, 19, 1.3, '#3a3234'); thick(p, 16, 13, 19, 19, 1.3, '#3a3234');
    for (const [a, b, c, d] of [[10, 12, 12, 16], [12, 16, 14, 14], [12, 16, 11, 20], [11, 7, 13, 9]]) p.line(a, b, c, d, '#ff8a2a');
    p.px(10, 8, '#ffd84a'); p.px(14, 8, '#ffd84a');
    for (const [x, y] of [[8, 4], [16, 3], [12, 1], [5, 10], [19, 11]]) { p.px(x, y, '#ff8a2a'); p.px(x, y - 1, '#ffd84a'); }
  },
  bandit: (p) => {
    poly(p, [[12, 2], [20, 10], [21, 22], [3, 22], [4, 10]], '#3a3430'); poly(p, [[12, 4], [17, 10], [12, 14], [7, 10]], '#14101a');
    p.px(10, 10, '#e8d44a'); p.px(14, 10, '#e8d44a'); p.line(18, 15, 21, 21, '#9aa4b0'); thick(p, 17, 14, 18, 16, 0.9, '#6a3c20');
  },
  wildlife: (p) => {
    ell(p, 12, 16, 6, 5, '#6a4a30'); ell(p, 12, 15, 4.6, 3.6, '#8a6a46');
    for (const [x, y] of [[5, 9], [9.5, 5.5], [14.5, 5.5], [19, 9]]) { ell(p, x, y, 2.2, 3, '#6a4a30'); ell(p, x, y - 0.4, 1.3, 2, '#8a6a46'); }
  },
  captors: (p) => {
    ell(p, 12, 11, 8, 8, '#8a929e'); rectc(p, 4, 11, 16, 9, '#8a929e'); rectc(p, 11, 4, 2, 17, '#5a6270'); rectc(p, 6, 11, 12, 2.2, '#1c1824');
    ell(p, 9, 7, 2.4, 3, '#c8d0d8'); for (const y of [15, 17, 19]) { p.px(7, y, '#1c1824'); p.px(17, y, '#1c1824'); }
  },
  unknown: (p) => {
    disc(p, 12, 12, 10, '#241e30'); disc(p, 12, 12, 8.4, '#2e2640');
    const Q = ['.####.', '##..##', '...##.', '..##..', '..##..', '......', '..##..'];
    Q.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') { rectc(p, 7 + x * 1.7, 5.5 + y * 1.9, 2, 2, '#7a6a98'); } }));
  },
  constellation: (p) => {
    const pts: [number, number][] = [[5, 18], [9, 12], [14, 15], [18, 7], [20, 14]];
    for (let i = 0; i < pts.length - 1; i++) p.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], '#6a6aa8');
    p.line(9, 12, 12, 5, '#6a6aa8');
    [...pts, [12, 5] as [number, number]].forEach(([x, y], i) => star4(p, x, y, i === 3 ? 3.4 : 2.6, 0.8, i % 2 ? '#fff2c0' : '#ffd070'));
  },
};
function rectc(p: Painter, x: number, y: number, w: number, h: number, c: string) {
  for (let yy = Math.round(y); yy < Math.round(y + h); yy++) for (let xx = Math.round(x); xx < Math.round(x + w); xx++) p.px(xx, yy, c);
}

export type IconName = keyof typeof DRAW;
export const iconKey = (n: string) => `ic_${n}`;

// ---- landscapes (96x56) ----
const sky = (p: Painter, a: string, b: string, h = LAND_H) => p.grad(0, 0, LAND_W, h, [[0, a], [1, b]]);
const LANDS: Record<string, (p: Painter) => void> = {
  baylor: (p) => { // temperate desert: low sun, dunes, a lone rock
    sky(p, '#e8a860', '#f8d890'); disc(p, 66, 30, 9, '#fff0c0'); disc(p, 66, 30, 7, '#ffffe0');
    for (let x = 0; x < LAND_W; x++) {
      const y1 = 36 + Math.sin(x / 9) * 4, y2 = 44 + Math.sin(x / 6 + 2) * 3;
      p.rect(x, y1, 1, LAND_H - y1, '#d8a860'); p.rect(x, y2, 1, LAND_H - y2, '#c08a48'); p.px(x, y1, '#f0c880'); p.px(x, y2, '#e0aa68');
    }
    poly(p, [[14, 40], [19, 31], [26, 31], [30, 40]], '#8a5a3a'); poly(p, [[19, 31], [26, 31], [24, 36], [20, 36]], '#a8744a');
  },
  sisaliss: (p) => { // long grass with a mountain haze
    sky(p, '#a8c8a0', '#e8f0c8'); poly(p, [[0, 30], [22, 14], [40, 28], [60, 12], [96, 30], [96, 34], [0, 34]], '#7a9a8a');
    p.rect(0, 33, LAND_W, 23, '#4a8a3a'); const r = rng(5);
    for (let i = 0; i < 150; i++) { const x = r() * LAND_W, y = 34 + r() * 22, l = 4 + (y - 34) / 3; p.line(x, y, x + 2 - r() * 1.5 + (y - 34) / 12, y - l, r() > 0.5 ? '#8ac05a' : '#3a7a2e'); }
  },
  walton: (p) => { // paradise city on a bay
    sky(p, '#78c8f0', '#d8f0f8'); p.rect(0, 38, LAND_W, 18, '#3a9ad0'); for (let x = 0; x < LAND_W; x += 6) p.rect(x, 42 + (x % 4), 3, 1, '#8ad0f0');
    p.rect(0, 34, LAND_W, 6, '#e8dcc0');
    for (const [x, h, c] of [[10, 16, '#f4ece0'], [24, 22, '#f8f0e4'], [38, 14, '#ecdcc0'], [52, 26, '#f4ece0'], [68, 18, '#f8f0e4'], [80, 12, '#ecdcc0']] as [number, number, string][]) {
      p.rect(x, 34 - h, 11, h, c); p.rect(x + 8, 34 - h, 3, h, shade(c, -0.12)); poly(p, [[x - 1, 34 - h], [x + 5.5, 34 - h - 5], [x + 12, 34 - h]], '#d8602a');
      for (let wy = 34 - h + 4; wy < 32; wy += 5) p.px(x + 3, wy, '#4a6a8a');
    }
    thick(p, 4, 38, 6, 24, 0.8, '#6a4a2a'); for (const a of [-2.4, -1.6, -0.7, 0.4]) thick(p, 6, 24, 6 + Math.cos(a) * 6, 24 + Math.sin(a) * 4 + 2, 0.7, '#2a8a3a');
  },
  embera: (p) => { // the frozen top of the world
    sky(p, '#101a3a', '#3a5a8a'); const r = rng(9);
    for (let i = 0; i < 40; i++) p.px(r() * LAND_W, r() * 26, '#ffffff');
    for (let x = 0; x < LAND_W; x++) { const a = 14 + Math.sin(x / 8 + 1) * 6; p.rect(x, a, 1, 7, x % 3 ? '#3ad898' : '#78f0b8'); p.px(x, a - 1, '#2a9a78'); }
    poly(p, [[0, 44], [18, 22], [30, 38], [50, 18], [70, 40], [84, 26], [96, 42], [96, 56], [0, 56]], '#c8d8f0');
    poly(p, [[18, 22], [23, 30], [16, 30]], '#ffffff'); poly(p, [[50, 18], [57, 28], [44, 28]], '#ffffff'); poly(p, [[84, 26], [89, 33], [79, 33]], '#ffffff');
    p.rect(0, 46, LAND_W, 10, '#e8f0ff'); disc(p, 48, 47, 2, '#ff8a2a'); disc(p, 48, 47, 1, '#ffe08a');
  },
  mithius: (p) => { // gothic stone and the dark below
    sky(p, '#1e1830', '#4a3a68'); disc(p, 74, 14, 6, '#d8d8e8'); disc(p, 77, 12, 5.4, '#2e2648');
    poly(p, [[20, 38], [20, 14], [24, 6], [28, 14], [28, 38]], '#2a2438'); poly(p, [[44, 38], [44, 20], [50, 4], [56, 20], [56, 38]], '#342c46');
    rectc(p, 60, 24, 24, 14, '#2a2438'); for (const x of [62, 68, 74, 80]) poly(p, [[x, 24], [x + 1.5, 20], [x + 3, 24]], '#2a2438');
    for (const [x, y] of [[50, 22], [24, 18], [66, 30], [76, 30]]) { rectc(p, x - 1, y, 2, 4, '#e8c860'); }
    p.rect(0, 38, LAND_W, 18, '#14101c'); for (let x = 8; x < LAND_W; x += 22) { poly(p, [[x, 56], [x, 46], [x + 5, 42], [x + 10, 46], [x + 10, 56]], '#0a0810'); p.rect(x + 3, 46, 4, 1, '#ff8a2a'); }
  },
  chosen: (p) => { // tropical island of light
    sky(p, '#78c8f0', '#fff0c8'); p.rect(0, 36, LAND_W, 20, '#2a8ac0');
    for (let x = 0; x < LAND_W; x += 5) p.rect(x, 40 + (x % 3) * 2, 3, 1, '#8ad8f0');
    ell(p, 48, 38, 26, 7, '#f0dca0'); ell(p, 48, 36, 22, 6, '#3a9a4a'); ell(p, 48, 35, 14, 4, '#5ac05a');
    thick(p, 42, 36, 44, 20, 0.9, '#6a4a2a'); thick(p, 54, 36, 52, 22, 0.9, '#6a4a2a');
    for (const [cx, cy] of [[44, 20], [52, 22]]) for (const a of [-2.6, -1.9, -1.2, -0.5, 0.2, 0.9]) thick(p, cx, cy, cx + Math.cos(a) * 7, cy + Math.sin(a) * 4 + 2, 0.8, '#2a8a3a');
    for (let i = -3; i <= 3; i++) p.line(48, -4, 48 + i * 14, 40, i % 2 ? 'rgba(255,248,200,0.25)' : 'rgba(255,248,200,0.12)');
    disc(p, 48, 3, 5, '#fffbe0');
  },
  ashed: (p) => { // hidden: smoke, ash, and a dull glow behind a veil
    sky(p, '#241c1c', '#4a3430'); const r = rng(3);
    poly(p, [[0, 40], [16, 30], [36, 38], [58, 28], [80, 38], [96, 34], [96, 56], [0, 56]], '#1a1416');
    for (let i = 0; i < 70; i++) { const x = r() * LAND_W, y = 20 + r() * 34; p.px(x, y, r() > 0.6 ? '#ff8a2a' : '#8a6a5a'); if (r() > 0.8) p.px(x, y - 1, '#ffd84a'); }
    for (let x = 6; x < LAND_W; x += 16) { p.line(x, 44, x + 3, 36 + (x % 5), '#3a2a28'); }
    for (let y = 0; y < LAND_H; y += 2) for (let x = (y / 2) % 2; x < LAND_W; x += 2) if (r() > 0.45) p.px(x, y, 'rgba(28,24,28,0.55)');
  },
};

export function makeIcons(scene: Phaser.Scene) {
  for (const [name, fn] of Object.entries(DRAW)) {
    paint(scene, iconKey(name), ICON, ICON, (p) => { fn(p); outline(p); });
  }
  for (const [id, fn] of Object.entries(LANDS)) {
    paint(scene, `land_${id}`, LAND_W, LAND_H, (p) => { fn(p); });
  }
}
