import Phaser from 'phaser';
import { paint, rng, shade, type Painter } from './pixel';
import type { HouseId } from '../core/houses';

/**
 * Biome palettes for the first homeland. The biome of each house comes from the design
 * script (desert, long grass, paradise city, frozen north, gothic stone, tropical island);
 * the exact look of each land is TBD, so these are build placeholders.
 */
export interface Biome {
  id: HouseId;
  label: string;
  sky: [string, string, string];
  far: string;
  mid: string;
  ground: string;
  road: string;
  wall: string;
  roof: string;
  trim: string;
  leaf: string;
  trunk: string;
  tree: 'scrub' | 'willow' | 'cypress' | 'pine' | 'dead' | 'palm';
  roofStyle: 'flat' | 'curved' | 'tile' | 'snow' | 'spire' | 'thatch';
  tuft: string;
  snow?: boolean;
  sea?: string;
  mood: 'morning' | 'afternoon' | 'evening';
  ambient: number;
  sun: number;
}

export const BIOMES: Record<HouseId, Biome> = {
  baylor: { id: 'baylor', label: 'temperate desert', sky: ['#7fb2dc', '#c8dce4', '#f2d8a8'], far: '#c08a5a', mid: '#b07848', ground: '#d6b276', road: '#c29a62', wall: '#d8a878', roof: '#a8643a', trim: '#7a4a2a', leaf: '#7a8a3a', trunk: '#6a4a2a', tree: 'scrub', roofStyle: 'flat', tuft: '#a8a050', mood: 'afternoon', ambient: 0xfff0dc, sun: 0xfff0c0 },
  sisaliss: { id: 'sisaliss', label: 'long-grass lands', sky: ['#8ab8d8', '#c8e0d8', '#e8f0d0'], far: '#7a9a8c', mid: '#5a8a5a', ground: '#6e9a44', road: '#a89260', wall: '#c8b08a', roof: '#8a3a2a', trim: '#4a2a1a', leaf: '#5a8a3a', trunk: '#5a4a2a', tree: 'willow', roofStyle: 'curved', tuft: '#8ab84a', mood: 'morning', ambient: 0xf0fff0, sun: 0xfff8d0 },
  walton: { id: 'walton', label: 'paradise city', sky: ['#4a98e0', '#9ad0f0', '#e8f4f8'], far: '#a8b8c8', mid: '#88a878', ground: '#d8d0b4', road: '#e8e0c8', wall: '#f0ece0', roof: '#3a6aa8', trim: '#c8a040', leaf: '#4a8a4a', trunk: '#6a5a3a', tree: 'cypress', roofStyle: 'tile', tuft: '#7ab05a', mood: 'morning', ambient: 0xffffff, sun: 0xfffce0 },
  embera: { id: 'embera', label: 'frozen top of the world', sky: ['#6a7a98', '#a8b8cc', '#dce4ec'], far: '#e8eef6', mid: '#a8b8c8', ground: '#e6ecf2', road: '#b8c0c8', wall: '#5a4034', roof: '#f4f8fc', trim: '#3a2a22', leaf: '#3a5a4a', trunk: '#4a3a2a', tree: 'pine', roofStyle: 'snow', tuft: '#c8d4dc', snow: true, mood: 'evening', ambient: 0xdce8ff, sun: 0xffb070 },
  mithius: { id: 'mithius', label: 'gothic stone and underground', sky: ['#2a2240', '#5a4868', '#a87a88'], far: '#3a3448', mid: '#4a4458', ground: '#5a5662', road: '#6e6a74', wall: '#7a7480', roof: '#3a3446', trim: '#2a2632', leaf: '#4a4a3a', trunk: '#3a3238', tree: 'dead', roofStyle: 'spire', tuft: '#5a6048', mood: 'evening', ambient: 0xc8b8e0, sun: 0xd8a0ff },
  chosen: { id: 'chosen', label: 'tropical island', sky: ['#38a8d8', '#8ad8e8', '#f0f8e8'], far: '#5ab8a8', mid: '#3a9a6a', ground: '#e6d8a0', road: '#d8c890', wall: '#f4f0e4', roof: '#c8a050', trim: '#8a6a3a', leaf: '#3aa84a', trunk: '#8a6a3a', tree: 'palm', roofStyle: 'thatch', tuft: '#5ac04a', sea: '#2a9ac8', mood: 'morning', ambient: 0xfffff0, sun: 0xffffe0 },
};

export const HW = 1240; // homeland world width

const OUT = '#1a1220';

function ridge(p: Painter, w: number, h: number, base: number, amp: number, freq: number, c: string, seed: number, cap?: string) {
  const r = rng(seed);
  const ph = r() * 10, ph2 = r() * 10;
  for (let x = 0; x < w; x++) {
    const y = Math.round(base - amp * (0.6 * Math.sin(x * freq + ph) + 0.4 * Math.sin(x * freq * 2.7 + ph2)));
    p.rect(x, y, 1, h - y, c);
    if (cap && y < base - amp * 0.35) p.rect(x, y, 1, 3, cap);
  }
}

/** Paint every homeland texture for this biome (keys `hl_*`, rebuilt each visit). */
export function makeHomeland(scene: Phaser.Scene, b: Biome) {
  paint(scene, 'hl_sky', 320, 180, (p) => p.grad(0, 0, 320, 180, [[0, b.sky[0]], [0.55, b.sky[1]], [1, b.sky[2]]]));
  paint(scene, 'hl_far', 640, 110, (p) => {
    ridge(p, 640, 110, 70, 26, 0.018, b.far, 11, b.snow || b.id === 'baylor' ? shade(b.far, 0.35) : undefined);
    if (b.id === 'mithius') for (let i = 0; i < 9; i++) { const x = 30 + i * 70; p.rect(x, 50, 6, 60, shade(b.far, -0.2)); p.line(x, 50, x + 3, 38, shade(b.far, -0.2)); p.line(x + 5, 50, x + 3, 38, shade(b.far, -0.2)); }
  });
  paint(scene, 'hl_mid', 900, 90, (p) => {
    if (b.sea) p.rect(0, 40, 900, 50, b.sea), p.rect(0, 40, 900, 1, shade(b.sea, 0.5));
    ridge(p, 900, 90, 58, 14, 0.03, b.mid, 23);
    const r = rng(5);
    for (let i = 0; i < 70; i++) { const x = Math.floor(r() * 900), y = 46 + Math.floor(r() * 30); p.circle(x, y, 2 + Math.floor(r() * 3), shade(b.mid, -0.12 + r() * 0.2)); }
  });
  paint(scene, 'hl_ground', HW, 90, (p) => {
    p.grad(0, 0, HW, 90, [[0, shade(b.ground, -0.08)], [1, shade(b.ground, 0.06)]]);
    const r = rng(9);
    for (let i = 0; i < 1600; i++) p.px(Math.floor(r() * HW), Math.floor(r() * 90), shade(b.ground, r() * 0.24 - 0.12));
    // the road: runs from the village gate out into the wilderness, then fades to a track
    for (let x = 0; x < HW; x++) {
      const yc = 34 + Math.round(4 * Math.sin(x / 60));
      const hw = x < 900 ? 9 : Math.max(3, 9 - (x - 900) / 40);
      p.rect(x, yc - hw, 1, hw * 2, b.road);
      if (r() < 0.3) p.px(x, yc - hw, shade(b.road, -0.15));
      if (r() < 0.3) p.px(x, yc + hw - 1, shade(b.road, -0.15));
      if (r() < 0.08) p.px(x, yc - hw + Math.floor(r() * hw * 2), shade(b.road, -0.2));
    }
  });
  // cottage
  for (let v = 0; v < 2; v++) paint(scene, `hl_cottage${v}`, 60, 60, (p) => {
    const wall = v ? shade(b.wall, -0.08) : b.wall;
    const top = b.roofStyle === 'flat' ? 22 : 26;
    p.rect(6, top, 48, 60 - top, OUT);
    p.rect(7, top + 1, 46, 58 - top, wall);
    p.rect(7, 58, 46, 1, shade(wall, -0.3));
    for (let y = top + 4; y < 58; y += 6) p.rect(7, y, 46, 1, shade(wall, -0.06));
    // door and windows with warm light
    p.rect(26, 42, 10, 17, OUT); p.rect(27, 43, 8, 16, shade(b.trim, 0.1)); p.px(33, 51, '#e8c860');
    for (const wx of [12, 42]) { p.rect(wx, 36, 8, 8, OUT); p.rect(wx + 1, 37, 6, 6, '#f8d070'); p.rect(wx + 1, 37, 6, 1, '#fff0b0'); p.rect(wx + 3, 37, 1, 6, OUT); }
    const R = b.roof, RD = shade(R, -0.25);
    if (b.roofStyle === 'flat') { p.rect(3, 16, 54, 7, OUT); p.rect(4, 17, 52, 5, R); p.rect(4, 17, 52, 1, shade(R, 0.2)); for (let x = 8; x < 54; x += 9) p.rect(x, 22, 2, 3, b.trim); }
    else if (b.roofStyle === 'spire') { for (let y = 0; y < 28; y++) { const hw = 4 + y * 0.95; p.rect(30 - hw - 1, y, hw * 2 + 2, 1, OUT); p.rect(30 - hw, y, hw * 2, 1, y % 5 === 0 ? RD : R); } p.rect(29, 0, 2, 4, '#c8c0d0'); }
    else {
      for (let y = 0; y < 16; y++) {
        const hw = 10 + y * 1.4 + (b.roofStyle === 'curved' && y > 12 ? (y - 12) * 2 : 0);
        p.rect(30 - hw - 1, 10 + y, hw * 2 + 2, 1, OUT);
        p.rect(30 - hw, 10 + y, hw * 2, 1, b.roofStyle === 'tile' && y % 3 === 0 ? RD : b.roofStyle === 'thatch' && (y + (y % 2)) % 4 === 0 ? shade(R, -0.15) : R);
      }
      if (b.roofStyle === 'snow') for (let x = 9; x < 52; x++) p.rect(x, 25, 1, 1 + ((x * 7) % 3), '#ffffff');
      if (b.roofStyle === 'curved') { p.rect(2, 24, 4, 2, RD); p.rect(54, 24, 4, 2, RD); }
      p.rect(40, 6, 5, 10, OUT); p.rect(41, 7, 3, 9, shade(wall, -0.2));
    }
  });
  // tree
  paint(scene, 'hl_tree', 32, 50, (p) => {
    const L = b.leaf, LD = shade(L, -0.25), LL = shade(L, 0.2), T = b.trunk;
    if (b.tree === 'pine') { p.rect(15, 36, 3, 14, T); for (let i = 0; i < 5; i++) { const y = 4 + i * 8, hw = 4 + i * 2.5; for (let k = 0; k < 9; k++) p.rect(16 - hw * (k / 8), y + k, hw * 2 * (k / 8) + 1, 1, k < 2 ? '#ffffff' : k % 3 ? L : LD); } }
    else if (b.tree === 'palm') { for (let y = 12; y < 50; y++) p.rect(15 + Math.round(Math.sin(y / 12) * 2), y, 3, 1, y % 4 ? T : shade(T, -0.3)); for (const [dx, dy] of [[-12, 4], [12, 4], [-10, -3], [10, -3], [0, -6]]) p.line(16, 12, 16 + dx, 12 + dy, L), p.line(16, 13, 16 + dx, 13 + dy, LD); p.circle(16, 12, 3, shade(T, -0.2)); p.px(15, 14, '#6a4a2a'); p.px(17, 14, '#6a4a2a'); }
    else if (b.tree === 'cypress') { p.rect(15, 36, 3, 14, T); for (let y = 2; y < 44; y++) { const hw = Math.sin((y / 44) * Math.PI) * 6; p.rect(16 - hw, y, hw * 2 + 1, 1, y % 5 ? L : LD); } }
    else if (b.tree === 'dead') { p.rect(15, 18, 3, 32, T); p.line(16, 26, 6, 14, T); p.line(17, 22, 27, 10, T); p.line(8, 16, 4, 8, T); p.line(25, 12, 29, 6, T); }
    else {
      // Round 6: trunk and canopy are one tree: a tapering trunk with root flare and branches
      // that reach up into a dense, shaded crown (no gap between wood and leaves).
      const scrub = b.tree === 'scrub';
      const cy = scrub ? 22 : 17, ry = scrub ? 9 : 12, TD = shade(T, -0.35), TL = shade(T, 0.18);
      for (let y = cy; y < 50; y++) { const w = 2 + (y - cy) / (50 - cy) * 2 + (y > 46 ? (y - 46) : 0); p.rect(16.5 - w / 2, y, w, 1, T); p.px(16.5 - w / 2, y, TD); p.px(16 + w / 2 - 1, y, TL); }
      p.line(16, cy + 8, 9, cy + 2, T); p.line(17, cy + 6, 24, cy, T); p.line(16, cy + 4, 13, cy - 4, T);
      const r = rng(b.tree === 'willow' ? 3 : 4);
      for (let y = -ry; y <= ry; y++) { const hw = Math.sqrt(1 - (y * y) / (ry * ry)) * 13; p.rect(16 - hw, cy + y, hw * 2, 1, LD); }
      for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()); const x = 16 + Math.cos(a) * d * 11, y = cy + Math.sin(a) * d * (ry - 2) - 1; p.circle(x, y, 3, y > cy + 3 ? LD : (x < 15 && y < cy) ? LL : L); }
      for (let i = 0; i < 10; i++) { const x = 8 + r() * 12, y = cy - ry + 2 + r() * 5; p.px(x, y, shade(LL, 0.15)); }
      p.line(14, cy + ry - 3, 16, cy + 3, T);
      if (b.tree === 'willow') for (let x = 5; x < 28; x += 3) p.line(x, cy + 2, x, cy + 16 + ((x * 7) % 5), LD);
    }
  });
  paint(scene, 'hl_tuft', 12, 10, (p) => { for (let i = 0; i < 6; i++) p.line(2 + i * 1.6, 10, 1 + i * 2, b.id === 'sisaliss' ? 0 : 5, i % 2 ? b.tuft : shade(b.tuft, -0.2)); });
  paint(scene, 'hl_rock', 20, 12, (p) => { p.circle(10, 8, 6, OUT); p.circle(10, 8, 5, shade(b.ground, -0.35)); p.rect(6, 4, 6, 2, shade(b.ground, -0.15)); if (b.snow) p.rect(6, 3, 8, 2, '#ffffff'); });
  paint(scene, 'hl_stall', 44, 40, (p) => {
    p.rect(3, 6, 2, 34, OUT); p.rect(39, 6, 2, 34, OUT);
    for (let x = 0; x < 44; x++) p.rect(x, 2, 1, 9, Math.floor(x / 5) % 2 ? '#e8e0d0' : b.trim);
    p.rect(0, 10, 44, 1, OUT);
    p.rect(2, 26, 40, 14, OUT); p.rect(3, 27, 38, 12, '#7a5a38'); p.rect(3, 27, 38, 2, '#9a7a50');
    const goods = ['#c84a3a', '#e8c860', '#6aa84a', '#8a6a4a', '#5a7ac8'];
    for (let i = 0; i < 7; i++) p.rect(5 + i * 5, 23, 4, 4, goods[i % 5]);
  });
  paint(scene, 'hl_well', 22, 26, (p) => { p.rect(2, 4, 2, 14, OUT); p.rect(18, 4, 2, 14, OUT); p.rect(0, 2, 22, 3, b.trim); p.rect(1, 14, 20, 12, OUT); p.rect(2, 15, 18, 10, shade(b.wall, -0.25)); for (let x = 2; x < 20; x += 4) p.rect(x, 15, 1, 10, shade(b.wall, -0.4)); });
  paint(scene, 'hl_lantern', 8, 34, (p) => { p.rect(3, 6, 2, 28, OUT); p.rect(1, 0, 6, 7, OUT); p.rect(2, 1, 4, 5, '#ffd870'); });
  paint(scene, 'hl_cart', 40, 22, (p) => { p.rect(2, 4, 34, 10, OUT); p.rect(3, 5, 32, 8, '#8a6a42'); p.rect(3, 5, 32, 1, '#a8885a'); p.circle(10, 16, 5, OUT); p.circle(10, 16, 3, '#6a4a2a'); p.circle(30, 16, 5, OUT); p.circle(30, 16, 3, '#6a4a2a'); p.rect(36, 8, 4, 2, OUT); p.rect(6, 1, 10, 4, '#c8a060'); p.rect(18, 2, 8, 3, '#7a9a4a'); });
  paint(scene, 'hl_tent', 46, 30, (p) => { for (let y = 0; y < 28; y++) { const hw = 2 + y * 0.8; p.rect(23 - hw - 1, y, hw * 2 + 2, 1, OUT); p.rect(23 - hw, y, hw * 2, 1, y % 6 < 3 ? '#7a6a52' : '#6a5a46'); } p.rect(20, 14, 6, 14, '#2a2018'); p.rect(0, 28, 46, 2, OUT); });
  paint(scene, 'hl_fire', 14, 12, (p) => { p.rect(1, 9, 12, 3, '#4a3020'); p.rect(4, 3, 6, 7, '#e86a20'); p.rect(5, 1, 4, 6, '#ffb040'); p.rect(6, 3, 2, 3, '#fff0a0'); });
  paint(scene, 'hl_sign', 22, 22, (p) => { p.rect(10, 8, 2, 14, OUT); p.rect(0, 2, 22, 9, OUT); p.rect(1, 3, 20, 7, '#9a7a50'); p.rect(3, 5, 16, 1, '#5a4228'); p.rect(3, 7, 11, 1, '#5a4228'); });
}
