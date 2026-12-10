import { rng, type Painter } from './pixel';

/**
 * Round-3 redraws of the Baylor bear and the Embera flame, modelled on Jacob's banner art
 * (design doc pages 1 and 5). They are drawn at double resolution (S = 2 texels per design
 * pixel of the 48x58 shield), so the detail survives when the sigil is shown large.
 * Coordinates below are in the 48x58 design space and are multiplied by S.
 */
export const S = 2;
type Pt = [number, number];

const K = 5; // curve samples per control segment

function smoothOpen(pts: Pt[]): Pt[] {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const out: Pt[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    for (let j = 0; j < K; j++) {
      const t = j / K, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function smoothClosed(pts: Pt[]): Pt[] {
  const n = pts.length, out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < K; j++) {
      const t = j / K, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

const rgb = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export function mix(a: string, b: string, t: number) {
  const A = rgb(a), B = rgb(b);
  return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}
function ramp(cols: string[], t: number) {
  t = Math.max(0, Math.min(1, t));
  const f = t * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f));
  return mix(cols[i], cols[i + 1], f - i);
}

/** A texel-level buffer in design units: one cell = 1/S design pixel. */
export class Buf {
  w: number; h: number;
  col: (string | null)[];
  constructor(wDesign: number, hDesign: number) {
    this.w = Math.round(wDesign * S); this.h = Math.round(hDesign * S);
    this.col = new Array(this.w * this.h).fill(null);
  }
  set(tx: number, ty: number, c: string | null) {
    if (tx >= 0 && ty >= 0 && tx < this.w && ty < this.h) this.col[ty * this.w + tx] = c;
  }
  get(tx: number, ty: number) {
    return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h ? this.col[ty * this.w + tx] : null;
  }
  /** design-space point -> texel index */
  static t(v: number) { return Math.floor(v * S + 0.5); }
}

export function poly(b: Buf, pts: Pt[], c: string | ((x: number, y: number) => string), smooth = true) {
  const P = smooth ? smoothClosed(pts) : pts;
  const ys = P.map((q) => q[1]);
  const y0 = Math.max(0, Math.floor(Math.min(...ys) * S)), y1 = Math.min(b.h - 1, Math.ceil(Math.max(...ys) * S));
  for (let ty = y0; ty <= y1; ty++) {
    const y = (ty + 0.5) / S;
    const xs: number[] = [];
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
      if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
    }
    xs.sort((a, z) => a - z);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.round(xs[i] * S), xb = Math.round(xs[i + 1] * S);
      for (let tx = xa; tx < xb; tx++) {
        const x = (tx + 0.5) / S;
        b.set(tx, ty, typeof c === 'string' ? c : c(x, y));
      }
    }
  }
}

export function stroke(b: Buf, pts: Pt[], r: number, c: string, smooth = true) {
  const P = smooth && pts.length > 2 ? smoothOpen(pts) : pts;
  for (let i = 0; i + 1 < P.length; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[i + 1];
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * S * 2) || 1;
    for (let k = 0; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      const cx = x * S, cy = y * S, R = r * S;
      for (let ty = Math.floor(cy - R); ty <= Math.ceil(cy + R); ty++)
        for (let tx = Math.floor(cx - R); tx <= Math.ceil(cx + R); tx++)
          if ((tx + 0.5 - cx) ** 2 + (ty + 0.5 - cy) ** 2 <= R * R + R * 0.3) b.set(tx, ty, c);
    }
  }
}
export const dot = (b: Buf, x: number, y: number, r: number, c: string) => stroke(b, [[x, y], [x, y]], r, c, false);

/** 1-texel dark outline around the filled area of the buffer. */
export function outline(b: Buf, c: string) {
  const add: number[] = [];
  const solid = (x: number, y: number) => b.get(x, y) !== null;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++)
    if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push(x, y);
  for (let i = 0; i < add.length; i += 2) b.set(add[i], add[i + 1], c);
}

export function blit(p: Painter, b: Buf) {
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
    const c = b.col[y * b.w + x];
    if (c) p.px(x, y, c);
  }
}

// ------------------------------------------------------------------ BAYLOR
// Palette taken from the banner: cream/parchment bear, engraved sepia shading, on deep crimson.
const FUR = ['#fbf3d8', '#f1e4c2', '#e2d2ac', '#c9b78f', '#a8946e', '#806e50', '#5a4a36'];
const INK = '#2a2014';
const SEPIA = '#6e5a3c', DARK = '#4a3a26', HI = '#fffbe6';
const furTone = (x: number, y: number) => ramp(FUR, 0.02 + (x - 8) * 0.008 + (y - 8) * 0.012);

/**
 * Baylor: the rearing, roaring bear of the banner. Left profile, head thrown up, mouth open,
 * one front paw raised beside the jaw, the other reaching forward, standing on its hind legs.
 * Traced from the banner (design doc page 1 / banner art).
 */
export function baylorBearHD(b: Buf) {
  const body: Pt[] = [
    [8.6, 11.6], [8.4, 10.4], [9.6, 9.4], [11.6, 9.3], [13.6, 9.9],
    [15.0, 9.0], [16.2, 8.2], [17.2, 8.6],
    [18.0, 7.4], [19.2, 7.6], [19.8, 9.0], [20.8, 8.6], [21.8, 9.6], [21.4, 11.2],
    [23.2, 12.6], [25.4, 14.8], [27.4, 17.6], [29.0, 21.0], [30.2, 25.0], [31.0, 29.5], [31.4, 34.0], [31.4, 38.0], [30.8, 41.5],
    [31.6, 44.5], [33.0, 47.6], [34.4, 49.6], [34.0, 51.0], [32.2, 51.6], [30.0, 51.2], [28.6, 50.4],
    [27.4, 51.6], [25.6, 51.6], [25.0, 50.6], [25.8, 49.4], [27.2, 48.8], [28.0, 47.0], [27.6, 44.4],
    [26.8, 41.6], [25.6, 42.6], [24.0, 43.6], [22.6, 44.6],
    [22.8, 46.4], [22.2, 48.0], [22.4, 49.6], [21.2, 50.6], [18.8, 51.0], [16.8, 50.8], [16.0, 49.8], [16.8, 48.8], [18.4, 48.4], [18.2, 46.0], [17.6, 43.4], [18.2, 40.6], [19.6, 38.0],
    [18.6, 35.0], [17.6, 32.4], [17.2, 30.0],
    [14.6, 30.0], [11.8, 30.4], [9.2, 30.4], [7.4, 29.8], [6.8, 28.6], [7.6, 27.6], [9.6, 27.2], [12.4, 27.2], [15.2, 27.6], [17.6, 28.0],
    [18.4, 26.0], [19.4, 24.0], [20.2, 22.0], [21.0, 20.4], [21.4, 18.6], [20.4, 17.2], [18.8, 16.4], [17.2, 15.8], [15.4, 14.9], [13.6, 13.7], [11.6, 12.7], [9.8, 12.3],
  ];
  poly(b, body, furTone, false);
  // the raised front paw, drawn separately so it stays clear of the open jaw
  const upper: Pt[] = [[21.0, 24.2], [18.8, 23.8], [16.4, 23.2], [14.0, 22.4], [11.6, 21.4], [9.6, 20.2], [8.0, 18.8], [7.0, 17.4], [6.8, 16.4], [7.8, 16.0], [8.8, 16.8], [9.4, 15.8], [10.4, 16.6], [11.2, 16.2], [12.6, 17.4], [14.4, 18.6], [16.4, 19.8], [18.6, 20.8], [20.8, 21.6], [22.0, 22.0]];
  poly(b, upper, furTone, false);
  outline(b, INK);

  // open roaring mouth
  poly(b, [[10.2, 13.6], [12.0, 14.6], [14.0, 15.6], [16.0, 16.6], [17.8, 17.6], [19.4, 18.6], [19.2, 19.8], [17.4, 19.6], [15.4, 18.8], [13.4, 17.8], [11.4, 16.6], [9.6, 15.2]], '#4a1212', false);
  poly(b, [[12.4, 16.4], [14.2, 17.6], [16.2, 18.6], [18.4, 19.2], [17.6, 19.6], [15.6, 19.0], [13.6, 18.0], [12.0, 17.0]], '#8e2c2c', false);
  poly(b, [[11.0, 13.9], [12.2, 14.6], [11.6, 16.2]], '#fff8e4', false);
  poly(b, [[15.6, 16.3], [16.8, 16.9], [16.2, 18.4]], '#fff8e4', false);
  poly(b, [[12.8, 17.4], [13.6, 17.8], [13.4, 16.4]], '#f4ecd4', false);
  poly(b, [[14.6, 18.4], [15.4, 18.7], [15.2, 17.4]], '#f4ecd4', false);
  // nose, eye, ear
  poly(b, [[8.5, 10.4], [9.6, 9.5], [11.0, 9.5], [11.2, 10.6], [10.2, 11.2], [9.0, 11.1]], '#1c1610', false);
  dot(b, 9.4, 10.1, 0.22, '#6a6058');
  stroke(b, [[14.6, 10.8], [16.2, 10.4], [17.4, 10.8]], 0.26, DARK);
  dot(b, 16.0, 11.6, 0.5, INK); dot(b, 15.85, 11.45, 0.18, '#e8d8b0');
  dot(b, 20.4, 9.6, 0.6, '#8a7456');

  // engraved fur strokes
  const fur = (pts: Pt[], c = SEPIA, r = 0.2) => stroke(b, pts, r, c);
  for (const s of [[[21.6, 12.2], [23.4, 13.8], [24.6, 16.0]], [[22.4, 14.6], [24.6, 16.4], [25.8, 19.0]], [[23.4, 17.4], [25.8, 19.4], [27.0, 22.2]],
    [[20.0, 13.4], [21.4, 15.6], [22.0, 18.2]], [[18.6, 13.0], [19.6, 15.4], [19.8, 18.0]]] as Pt[][]) fur(s, DARK, 0.22);
  for (const s of [[[22.4, 12.6], [23.8, 14.0]], [[23.6, 15.4], [25.2, 17.0]], [[24.6, 18.6], [26.2, 20.4]], [[19.4, 13.8], [20.2, 15.6]]] as Pt[][]) fur(s, HI, 0.18);
  for (const s of [[[25.6, 21.0], [28.0, 22.6], [29.2, 25.0]], [[26.4, 24.6], [28.8, 26.4], [30.0, 29.0]], [[27.0, 28.4], [29.4, 30.2], [30.4, 33.0]], [[27.2, 32.4], [29.6, 34.2], [30.4, 37.0]], [[27.0, 36.4], [29.2, 38.2], [29.8, 40.6]]] as Pt[][]) fur(s);
  for (const s of [[[18.6, 30.8], [19.6, 32.6], [19.6, 34.6]], [[19.4, 33.8], [20.2, 35.8], [19.8, 38.0]], [[18.8, 36.6], [19.4, 38.8], [18.6, 41.0]]] as Pt[][]) fur(s);
  for (const s of [[[25.4, 36.0], [27.8, 37.4], [29.0, 39.6]], [[25.0, 39.0], [27.2, 40.8], [28.2, 43.2]], [[24.6, 42.6], [26.4, 44.6], [26.8, 47.0]]] as Pt[][]) fur(s);
  for (const s of [[[17.0, 22.4], [14.6, 21.6], [12.2, 20.6]], [[17.6, 23.2], [15.2, 22.6], [12.8, 21.8]]] as Pt[][]) fur(s);
  for (const s of [[[15.6, 28.4], [13.0, 28.8], [10.2, 28.8]], [[16.0, 29.2], [13.2, 29.6], [10.4, 29.6]]] as Pt[][]) fur(s);
  for (const s of [[[20.2, 22.6], [21.0, 24.8], [21.0, 27.2]], [[10.0, 10.0], [11.6, 9.8], [13.0, 10.2]]] as Pt[][]) fur(s, HI, 0.22);

  // claws
  const CL = '#f2ead2', CD = '#3a2e20';
  for (const [x, y, dx, dy] of [[6.9, 16.2, -1.2, -0.6], [7.6, 15.8, -0.8, -1.2], [8.8, 16.0, -0.3, -1.4]]) {
    stroke(b, [[x, y], [x + dx * 0.6, y + dy * 0.6], [x + dx, y + dy]], 0.28, CD, false);
    stroke(b, [[x, y], [x + dx * 0.5, y + dy * 0.5]], 0.18, CL, false);
  }
  for (const [x, y, dy] of [[7.2, 28.0, -0.5], [6.9, 29.0, 0.1], [7.2, 29.8, 0.6]]) {
    stroke(b, [[x + 1.4, y], [x + 0.4, y + dy * 0.5], [x - 0.6, y + dy]], 0.26, CD, false);
    stroke(b, [[x + 1.2, y], [x + 0.4, y + dy * 0.4]], 0.16, CL, false);
  }
  for (const [x, y] of [[16.4, 49.2], [16.2, 50.2], [17.0, 50.8]]) stroke(b, [[x + 1.3, y - 0.3], [x, y]], 0.24, CD, false);
  for (const [x, y] of [[25.4, 50.4], [25.2, 51.2], [26.2, 51.8]]) stroke(b, [[x + 1.3, y - 0.4], [x, y]], 0.24, CD, false);
  outline(b, INK);
}

// ------------------------------------------------------------------ EMBERA
function bezD(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return [
    3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]),
    3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]),
  ];
}

/** Teardrop outline: pointed at the top, rounded at the bottom. */
function teardrop(cx: number, cy: number, rxMax: number, topH: number, botH: number, narrow: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < 60; i++) {
    const a = -Math.PI / 2 + (i / 60) * Math.PI * 2;
    const s = Math.sin(a);
    const rx = rxMax * (narrow + (1 - narrow) * ((s + 1) / 2) ** 0.7);
    out.push([cx + Math.cos(a) * rx, cy + s * (s > 0 ? botH : topH)]);
  }
  return out;
}

type TongueSpec = [Pt, Pt, Pt, Pt, number];

function tongue(b: Buf, [base, c1, c2, tip, w]: TongueSpec) {
  const N = 30;
  const path: { x: number; y: number; nx: number; ny: number; t: number }[] = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = 1 - t;
    const x = u ** 3 * base[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t ** 3 * tip[0];
    const y = u ** 3 * base[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t ** 3 * tip[1];
    const [dx, dy] = bezD(base, c1, c2, tip, t);
    const l = Math.hypot(dx, dy) || 1;
    path.push({ x, y, nx: -dy / l, ny: dx / l, t });
  }
  const L: Pt[] = [], R: Pt[] = [];
  for (const q of path) {
    const ww = w * (1 - q.t) ** 1.25 + 0.08;
    L.push([q.x + q.nx * ww, q.y + q.ny * ww]);
    R.push([q.x - q.nx * ww, q.y - q.ny * ww]);
  }
  poly(b, [...L, ...R.reverse()], (x, y) => {
    let best = 0, bd = 1e9;
    path.forEach((q, i) => { const d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < bd) { bd = d; best = i; } });
    const q = path[best];
    const lat = Math.abs((x - q.x) * q.nx + (y - q.y) * q.ny) / (w + 0.1);
    return ramp(['#ffe28a', '#ffc04a', '#f8961e', '#e06a12', '#b8420a', '#7e2a06'], 0.05 + q.t * 0.7 + lat * 0.35);
  }, false);
}

/**
 * Embera: the banner's teardrop flame. Licking tongues climb the rim around a dark core
 * veined with glowing cracks, with a bright pool along the rounded bottom.
 */
export function emberaFlameHD(b: Buf) {
  const cx = 24;
  poly(b, teardrop(cx, 38.0, 12.4, 22.0, 12.0, 0.3), (x, y) => ramp(['#f9b23a', '#ee8420', '#d85a12', '#b03a0a'], ((y - 10) / 42) * 0.6 + (Math.abs(x - cx) / 14) * 0.5), false);
  // round 4: a cracked molten orb sits in the flames, as on the banner
  const OX = cx, OY = 38.6, OR = 10.8;
  const orb: Pt[] = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; orb.push([OX + Math.cos(a) * OR, OY + Math.sin(a) * OR]); }
  poly(b, orb, (x, y) => {
    const v = (y - (OY - OR)) / (2 * OR);
    return ramp(['#140705', '#1e0a06', '#2e0f07', '#4a1608'], Math.max(0, v * v));
  }, false);
  // crack network: seeded branching walks from the glowing underside up across the orb
  const rc = rng(17);
  const inOrb = (x: number, y: number) => Math.hypot(x - OX, y - OY) < OR - 0.7;
  const cracks: Pt[][] = [];
  const walk = (x: number, y: number, ang: number, len: number, depth: number) => {
    const pts: Pt[] = [[x, y]];
    for (let i = 0; i < len; i++) {
      ang += (rc() - 0.5) * 0.8;
      x += Math.cos(ang) * 1.3; y += Math.sin(ang) * 1.3;
      if (!inOrb(x, y)) break;
      pts.push([x, y]);
      if (depth < 1 && rc() < 0.16) walk(x, y, ang + (rc() < 0.5 ? -1 : 1) * (0.7 + rc() * 0.6), Math.floor(len * 0.6), depth + 1);
    }
    if (pts.length > 1) cracks.push(pts);
  };
  for (let i = 0; i < 4; i++) { const a = Math.PI * (0.28 + (i / 3) * 0.44); walk(OX + Math.cos(a) * (OR - 1.2), OY + Math.sin(a) * (OR - 1.2), a + Math.PI + (rc() - 0.5) * 0.3, 15, 0); }
  for (let i = 0; i < 3; i++) { const a = Math.PI * (1.25 + i * 0.25); walk(OX + Math.cos(a) * (OR - 1.4), OY + Math.sin(a) * (OR - 1.4), a + Math.PI + (rc() - 0.5) * 0.4, 6, 1); }
  for (const v of cracks) stroke(b, v, 0.34, '#8a300a', false);
  for (const v of cracks) stroke(b, v, 0.2, '#ff8a20', false);
  for (const v of cracks) stroke(b, v, 0.06, '#ffe08a', false);
  // molten glow pooling along the bottom of the orb
  for (let ty = 0; ty < b.h; ty++) for (let tx = 0; tx < b.w; tx++) {
    const x = (tx + 0.5) / S, y = (ty + 0.5) / S;
    const r = Math.hypot(x - OX, y - OY);
    if (r > OR) continue;
    const d = Math.hypot((x - OX) / 6.4, (y - (OY + OR - 0.8)) / 2.6);
    if (d < 1) b.set(tx, ty, ramp(['#fff2b8', '#ffc84e', '#f7921e', '#c04a0c'], d));
    else if (r > OR - 0.8 && y > OY) b.set(tx, ty, '#e0661a');
  }

  const tongues: TongueSpec[] = [
    [[24.2, 17.0], [23.4, 12.6], [26.2, 9.6], [24.6, 5.2], 1.7],
    [[22.0, 19.6], [20.6, 16.4], [18.4, 14.6], [17.6, 10.8], 1.6],
    [[26.6, 20.0], [28.0, 16.8], [30.2, 15.0], [29.8, 11.2], 1.6],
    [[19.4, 25.0], [18.4, 21.8], [16.4, 19.6], [15.2, 15.6], 1.8],
    [[28.8, 25.4], [29.8, 22.2], [31.8, 20.0], [32.8, 16.0], 1.8],
    [[17.0, 30.6], [16.2, 27.0], [14.2, 24.8], [13.0, 20.8], 1.8],
    [[31.2, 31.0], [32.0, 27.4], [34.0, 25.2], [35.2, 21.2], 1.8],
    [[15.2, 36.4], [14.4, 32.8], [12.6, 30.8], [11.2, 27.2], 1.7],
    [[33.0, 36.8], [33.8, 33.2], [35.6, 31.2], [37.0, 27.6], 1.7],
    [[14.0, 41.6], [13.0, 38.6], [11.4, 37.4], [9.8, 34.4], 1.5],
    [[34.2, 42.0], [35.2, 39.0], [36.8, 37.8], [38.4, 34.8], 1.5],
  ];
  for (const t of tongues) tongue(b, t);

  const rim: Pt[] = [];
  for (let i = 0; i <= 30; i++) {
    const a = Math.PI * (0.10 + (i / 30) * 0.80);
    rim.push([cx + Math.cos(a) * 11.6, 38.6 + Math.sin(a) * 11.6]);
  }
  stroke(b, rim, 0.8, '#e0661a', false); stroke(b, rim, 0.42, '#ffb43a', false); stroke(b, rim.slice(6, 25), 0.18, '#fff0b0', false);

  const rnd = rng(5);
  for (let i = 0; i < 30; i++) {
    const a = rnd() * 2 * Math.PI, r = 13 + rnd() * 6;
    const x = cx + Math.cos(a) * r * 0.9, y = 28 + Math.sin(a) * r * 1.3 - 3;
    if (y < 4 || y > 52 || x < 5 || x > 43) continue;
    const tx = Buf.t(x), ty = Buf.t(y);
    if (b.get(tx, ty)) continue;
    b.set(tx, ty, rnd() > 0.5 ? '#ffb040' : '#ff8a2a');
  }
}
