import Phaser from 'phaser';
import { paint, rng, shade, type Painter } from './pixel';
import type { Biome } from './homeland';

/**
 * Round 12: HD-2D buildings (Octopath-style). Timber frames, stone footings with visible blocks,
 * individually shaded shingles with eaves and overhang, ambient occlusion under the eaves, warm
 * lit windows with frames, shutters and flower boxes. Same canvas sizes, doors and footprints as
 * before, so collision and talk spots are unchanged. Textures are baked once per biome.
 */
const OUT = '#1a1220';
const WOOD = '#4a3020';

function baked(scene: Phaser.Scene, key: string, id: string) {
  if (!scene.textures.exists(key)) return false;
  return (scene.textures.get(key).customData as { biome?: string }).biome === id;
}
function bake(scene: Phaser.Scene, key: string, id: string, w: number, h: number, fn: (p: Painter) => void) {
  if (baked(scene, key, id)) return;
  const t = paint(scene, key, w, h, fn);
  (t.customData as { biome?: string }).biome = id;
}

/** A per-pixel noisy fill. */
function noisy(p: Painter, r: () => number, x: number, y: number, w: number, h: number, c: string, amt = 0.06) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) p.px(x + i, y + j, shade(c, (r() - 0.5) * 2 * amt));
}
/** Stone blocks with mortar, staggered rows, a lit top edge and a shaded bottom edge. */
function stones(p: Painter, r: () => number, x: number, y: number, w: number, h: number, c: string, bw = 6, bh = 4) {
  p.rect(x, y, w, h, shade(c, -0.38));
  for (let row = 0; row * bh < h; row++) {
    const off = row % 2 ? Math.floor(bw / 2) : 0;
    for (let bx = -off; bx < w; bx += bw) {
      const x0 = Math.max(x, x + bx), x1 = Math.min(x + w, x + bx + bw - 1);
      const y0 = y + row * bh, hh = Math.min(bh - 1, y + h - y0);
      if (x1 <= x0 || hh <= 0) continue;
      const col = shade(c, (r() - 0.5) * 0.18);
      p.rect(x0, y0, x1 - x0, hh, col);
      p.rect(x0, y0, x1 - x0, 1, shade(col, 0.16));
      if (hh > 2) p.rect(x0, y0 + hh - 1, x1 - x0, 1, shade(col, -0.14));
      if (r() < 0.25) p.px(x0 + Math.floor(r() * (x1 - x0)), y0 + 1, shade(col, -0.2));
    }
  }
}
/** Soft darkening band (ambient occlusion) as translucent rows. */
function ao(p: Painter, x: number, y: number, w: number, rows: number, a = 0.4) {
  for (let i = 0; i < rows; i++) { p.ctx.fillStyle = `rgba(20,12,24,${(a * (1 - i / rows)).toFixed(3)})`; p.ctx.fillRect(x, y + i, w, 1); }
}
/** A warm lit window with frame, mullions, shutters and a flower box. */
function windowLit(p: Painter, x: number, y: number, frame: string, shutter: string | null, flowers: string[] | null, gothic = false) {
  const w = 8, h = 8;
  p.rect(x - 1, y - 1, w + 2, h + 2, OUT);
  p.rect(x, y, w, h, frame);
  p.grad(x + 1, y + 1, w - 2, h - 2, [[0, '#fff4c0'], [0.6, '#ffc860'], [1, '#e88a30']]);
  p.rect(x + 1, y + 1, 2, 1, '#fffbe8');
  p.rect(x + 3, y + 1, 2, h - 2, frame); p.rect(x + 1, y + 4, w - 2, 1, frame);
  if (gothic) { p.px(x, y, OUT); p.px(x + w - 1, y, OUT); p.px(x + 1, y, frame); p.px(x + w - 2, y, frame); p.rect(x + 2, y - 2, w - 4, 1, OUT); p.rect(x + 3, y - 3, 2, 1, OUT); }
  p.rect(x - 1, y + h, w + 2, 1, shade(frame, 0.25));
  if (shutter) for (const sx of [x - 3, x + w + 1]) { p.rect(sx, y - 1, 2, h + 1, OUT); p.rect(sx, y, 2, h - 1, shutter); p.rect(sx, y + 3, 2, 1, shade(shutter, -0.3)); p.px(sx, y, shade(shutter, 0.2)); }
  if (flowers) {
    p.rect(x - 1, y + h + 1, w + 2, 2, '#5a3a22'); p.rect(x - 1, y + h + 1, w + 2, 1, '#7a5232');
    for (let i = 0; i < w + 2; i++) { p.px(x - 1 + i, y + h, i % 2 ? '#3a7a3a' : flowers[i % flowers.length]); if (i % 3 === 1) p.px(x - 1 + i, y + h - 1, flowers[(i + 1) % flowers.length]); }
  }
}
/** A plank door with an arched head, iron bands and a stone step. */
function door(p: Painter, x: number, y: number, w: number, h: number, wood: string, surround: string) {
  p.rect(x - 2, y - 2, w + 4, 2, surround); p.rect(x - 2, y - 2, w + 4, 1, shade(surround, 0.2));
  p.rect(x - 1, y - 1, w + 2, h + 1, OUT);
  p.rect(x, y, w, h, wood);
  for (let i = 2; i < w; i += 3) p.rect(x + i, y + 1, 1, h - 1, shade(wood, -0.25));
  p.rect(x, y, w, 1, shade(wood, 0.2));
  for (const by of [y + 4, y + h - 5]) { p.rect(x, by, w, 1, '#2a2a32'); p.px(x + 1, by, '#6a6a72'); }
  p.px(x + w - 3, y + Math.floor(h / 2), '#e8c860');
  p.px(x, y, OUT); p.px(x + w - 1, y, OUT);
  p.rect(x - 3, y + h, w + 6, 1, shade(surround, -0.1));
}

/** Pitched-roof rows: callback with row y and half-width. */
function pitched(apex: number, eave: number, half: number, fn: (y: number, x0: number, x1: number, t: number) => void) {
  for (let y = apex; y <= eave; y++) { const t = (y - apex) / Math.max(1, eave - apex); const hw = Math.round(2 + (half - 2) * t); fn(y, 30 - hw, 30 + hw, t); }
}

type Style = 'adobe' | 'timber' | 'logs' | 'stone' | 'bamboo';
const STYLE: Record<string, Style> = { baylor: 'adobe', sisaliss: 'timber', walton: 'timber', embera: 'logs', mithius: 'stone', chosen: 'bamboo' };

export function makeBuildings(scene: Phaser.Scene, b: Biome) {
  for (let v = 0; v < 2; v++) bake(scene, `hl_cottage${v}`, b.id, 60, 60, (p) => cottage(p, b, v));
  bake(scene, 'hl_stall', b.id, 44, 40, (p) => stall(p, b));
}

function cottage(p: Painter, b: Biome, v: number) {
  const r = rng(77 + v * 13 + b.id.length);
  const style = STYLE[b.id];
  const wall = v ? shade(b.wall, -0.08) : b.wall;
  const top = b.roofStyle === 'flat' ? 22 : 26;
  const stoneC = b.id === 'mithius' ? '#7a7484' : b.id === 'embera' ? '#8a8a92' : b.id === 'baylor' ? '#b08a62' : '#9a9088';
  const flowers = b.id === 'embera' || b.id === 'mithius' ? null : v ? ['#e86a8a', '#f8d060', '#ffffff'] : ['#e84a3a', '#f8e070', '#b08af0'];
  const shutter = b.id === 'walton' ? (v ? '#3a6aa8' : '#2a5a8a') : b.id === 'sisaliss' ? '#3a6a3a' : b.id === 'chosen' ? '#3a9aa8' : b.id === 'embera' ? '#6a2a22' : null;
  // ---- walls ----
  p.rect(6, top, 48, 60 - top, OUT);
  const W0 = 7, W1 = 53, wy = top + 1;
  if (style === 'adobe') {
    noisy(p, r, W0, wy, W1 - W0, 59 - wy, wall, 0.05);
    for (let i = 0; i < 4; i++) { let cx = 9 + Math.floor(r() * 40), cy = wy + 4 + Math.floor(r() * 20); for (let k = 0; k < 4; k++) { p.px(cx, cy, shade(wall, -0.22)); cx += r() < 0.5 ? 1 : 0; cy++; } }
    p.grad(W0, 52, W1 - W0, 7, [[0, 'rgba(120,70,30,0)'], [1, 'rgba(120,70,30,0.35)']]);
    stones(p, r, W0, 55, W1 - W0, 4, stoneC, 5, 2);
  } else if (style === 'timber') {
    noisy(p, r, W0, wy, W1 - W0, 50 - wy, b.id === 'sisaliss' ? '#e0cca0' : wall, 0.04);
    const beam = b.id === 'walton' ? '#5a3a24' : WOOD;
    for (const bx of [7, 23, 37, 52]) { p.rect(bx, wy, 2, 50 - wy, beam); p.rect(bx, wy, 1, 50 - wy, shade(beam, 0.18)); }
    for (const by of [wy, 33, 49]) { p.rect(W0, by, W1 - W0, 2, beam); p.rect(W0, by, W1 - W0, 1, shade(beam, 0.18)); }
    for (const [x0, x1] of [[9, 22], [39, 51]]) { p.line(x0, 32, x1, wy + 2, beam); p.line(x0 + 1, 32, x1, wy + 3, shade(beam, -0.2)); }
    p.line(25, 32, 36, wy + 2, beam);
    stones(p, r, W0, 51, W1 - W0, 8, stoneC, 6, 4);
  } else if (style === 'logs') {
    for (let y = wy; y < 51; y += 3) { p.rect(W0, y, W1 - W0, 3, wall); p.rect(W0, y, W1 - W0, 1, shade(wall, 0.22)); p.rect(W0, y + 2, W1 - W0, 1, shade(wall, -0.35)); for (let i = 0; i < 6; i++) p.px(W0 + Math.floor(r() * 46), y + 1, shade(wall, -0.15)); }
    for (let y = wy; y < 51; y += 3) for (const ex of [6, 53]) { p.rect(ex - 1, y, 3, 3, OUT); p.px(ex, y + 1, '#c8a078'); p.px(ex, y, shade(wall, 0.1)); }
    stones(p, r, W0, 51, W1 - W0, 8, stoneC, 7, 4);
  } else if (style === 'stone') {
    stones(p, r, W0, wy, W1 - W0, 59 - wy, wall, 7, 4);
    for (let y = wy; y < 59; y += 4) for (const qx of [W0, W1 - 3]) { p.rect(qx, y, 3, 3, shade(wall, 0.18)); p.rect(qx, y + 3, 3, 1, shade(wall, -0.3)); }
  } else {
    noisy(p, r, W0, wy, W1 - W0, 50 - wy, wall, 0.035);
    for (const bx of [7, 23, 37, 52]) { p.rect(bx, wy, 2, 50 - wy, '#c8b060'); p.rect(bx + 1, wy, 1, 50 - wy, '#a89040'); for (let y = wy + 3; y < 50; y += 6) p.rect(bx, y, 2, 1, '#8a7030'); }
    for (let y = 46; y < 50; y++) for (let x = 9; x < 51; x++) if (x < 23 || x > 38) p.px(x, y, (x + y) % 3 ? '#c8a868' : '#9a7a48');
    p.rect(W0, 50, W1 - W0, 1, '#8a7030');
    stones(p, r, W0, 51, W1 - W0, 8, '#c8bca0', 6, 4);
  }
  // light from the left, shade on the right
  p.grad(W0, wy, W1 - W0, 59 - wy, [[0, 'rgba(255,240,200,0.10)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(20,12,30,0.22)']], false);
  // ---- windows and door (same spots as before: windows at x 12 and 42, door 26-36) ----
  const frame = b.id === 'mithius' ? '#3a3440' : b.id === 'walton' ? '#f4f0e8' : shade(b.trim, 0.1);
  for (const wx of [12, 42]) windowLit(p, wx, 36, frame, shutter, flowers, b.id === 'mithius');
  door(p, 26, 43, 10, 16, shade(b.trim, 0.15), b.id === 'mithius' ? '#9a94a4' : shade(stoneC, 0.15));
  // a small lantern beside the door
  p.rect(39, 41, 2, 1, '#2a2a32'); p.rect(39, 42, 3, 4, OUT); p.rect(40, 43, 1, 2, '#ffe080');
  // ---- roof ----
  if (b.roofStyle === 'flat') flatRoof(p, r, b, wall);
  else {
    ao(p, W0, wy, W1 - W0, 4, 0.55);
    if (b.roofStyle !== 'spire') chimney(p, r, v ? 14 : 40, stoneC);
    if (b.roofStyle === 'spire') spireRoof(p, r, b);
    else if (b.roofStyle === 'thatch') thatchRoof(p, r, b);
    else tileRoof(p, r, b);
  }
}

function chimney(p: Painter, r: () => number, x: number, c: string) {
  p.rect(x - 1, 3, 8, 16, OUT); stones(p, r, x, 4, 6, 15, c, 3, 2); p.rect(x - 2, 2, 10, 3, OUT); p.rect(x - 1, 3, 8, 1, shade(c, 0.1)); p.rect(x + 1, 3, 4, 1, '#1a1214');
}

function tileRoof(p: Painter, r: () => number, b: Biome) {
  const snow = b.roofStyle === 'snow', curved = b.roofStyle === 'curved';
  const base = snow ? '#5a4640' : b.roof;
  const apex = 6, eave = 26;
  const seeds: number[] = []; for (let i = 0; i < 400; i++) seeds.push(r());
  pitched(apex, eave, 30, (y, x0, x1) => {
    p.rect(x0 - 1, y, x1 - x0 + 2, 1, OUT);
    const rel = y - apex, course = Math.floor(rel / 3), k = rel % 3, off = course % 2 ? 2 : 0;
    for (let x = x0; x < x1; x++) {
      const idx = Math.floor((x + off) / 4);
      let c = shade(base, (seeds[(idx * 7 + course * 13) % 400] - 0.5) * 0.18);
      if (curved) { const m = (x + off) % 4; c = m === 1 ? shade(c, 0.2) : m === 3 ? shade(c, -0.25) : c; }
      else if ((x + off) % 4 === 0) c = shade(c, -0.18);
      if (k === 2) c = shade(c, -0.28);
      c = shade(c, x < 30 ? 0.06 : -0.08);
      p.px(x, y, c);
    }
  });
  p.rect(0, eave + 1, 60, 1, OUT); p.rect(1, eave, 58, 1, shade(base, -0.4));
  if (curved) { p.rect(0, eave - 2, 3, 2, shade(base, -0.2)); p.rect(57, eave - 2, 3, 2, shade(base, -0.2)); }
  p.rect(28, apex - 1, 4, 2, shade(base, -0.3));
  if (snow) {
    pitched(apex, eave, 30, (y, x0, x1) => { const depth = 9 + Math.round(3 * Math.sin(y)); for (let x = x0; x < x1; x++) { const d = (y - apex) + Math.round(2 * Math.sin(x * 0.7)); if (d < depth || y >= eave - 1) p.px(x, y, d < 2 ? '#ffffff' : x < 30 ? '#f4f8fc' : '#dce6f0'); } });
    for (let x = 4; x < 56; x += 3 + Math.floor(r() * 3)) { const l = 1 + Math.floor(r() * 3); p.rect(x, eave + 2, 1, l, '#dff2ff'); }
  }
}

function thatchRoof(p: Painter, r: () => number, b: Biome) {
  const base = b.roof, apex = 5, eave = 26;
  pitched(apex, eave, 31, (y, x0, x1) => {
    p.rect(x0 - 1, y, x1 - x0 + 2, 1, OUT);
    const band = (y - apex) % 5;
    for (let x = x0; x < x1; x++) {
      let c = shade(base, (r() - 0.5) * 0.25);
      if ((x * 3 + y) % 4 === 0) c = shade(base, 0.22);
      if (band === 4) c = shade(c, -0.3);
      p.px(x, y, shade(c, x < 30 ? 0.05 : -0.1));
    }
  });
  p.rect(-1, 25, 62, 3, shade(base, -0.15)); for (let x = 0; x < 60; x += 2) p.px(x, 27 + (x % 4 ? 0 : 1), shade(base, -0.35));
  p.rect(0, 28, 60, 1, OUT);
  p.rect(25, apex - 2, 10, 3, shade(base, -0.25)); p.rect(25, apex - 2, 10, 1, shade(base, 0.1));
}

function spireRoof(p: Painter, r: () => number, b: Biome) {
  const base = b.roof, apex = 2, eave = 27;
  pitched(apex, eave, 30, (y, x0, x1) => {
    p.rect(x0 - 1, y, x1 - x0 + 2, 1, OUT);
    const row = Math.floor((y - apex) / 3), k = (y - apex) % 3;
    for (let x = x0; x < x1; x++) {
      const m = (x + (row % 2) * 2) % 4;
      let c = shade(base, (r() - 0.5) * 0.12);
      if (k === 2 && (m === 0 || m === 3)) c = shade(c, -0.35);
      if (k === 0 && (m === 1 || m === 2)) c = shade(c, 0.18);
      p.px(x, y, shade(c, x < 30 ? 0.08 : -0.1));
    }
  });
  p.rect(0, eave + 1, 60, 1, OUT);
  // iron finial
  p.rect(29, 0, 2, 3, '#4a4a58'); p.px(29, 0, '#9a9aa8');
  // a lit dormer
  p.rect(26, 13, 8, 8, OUT); p.rect(27, 14, 6, 6, '#2a2632'); p.grad(28, 16, 4, 4, [[0, '#ffe8a0'], [1, '#e88a30']]); p.rect(27, 13, 6, 1, shade(base, 0.2)); p.px(29, 15, OUT); p.px(30, 15, OUT);
}

function flatRoof(p: Painter, r: () => number, b: Biome, wall: string) {
  // parapet with stepped corners and protruding vigas (beam ends)
  p.rect(3, 15, 54, 8, OUT);
  noisy(p, r, 4, 16, 52, 6, shade(wall, 0.06), 0.04);
  p.rect(4, 16, 52, 1, shade(wall, 0.25));
  p.rect(3, 12, 8, 4, OUT); p.rect(4, 13, 6, 3, shade(wall, 0.06)); p.rect(49, 12, 8, 4, OUT); p.rect(50, 13, 6, 3, shade(wall, 0.06));
  ao(p, 7, 23, 46, 3, 0.45);
  for (let x = 9; x < 52; x += 8) { p.rect(x, 22, 3, 3, OUT); p.rect(x, 22, 2, 2, '#7a5232'); p.px(x, 22, '#a87a4a'); p.rect(x, 25, 3, 1, 'rgba(30,15,10,0.35)'); }
  // a striped canvas awning over the door, and clay pots on the parapet
  for (let x = 23; x < 40; x++) { const c = Math.floor((x - 23) / 3) % 2 ? '#e8dcc0' : b.trim; p.rect(x, 37, 1, 3, c); p.px(x, 40, (x % 2) ? shade(c, -0.3) : c); }
  p.rect(22, 36, 19, 1, OUT);
  for (const [px, c] of [[14, '#b05a32'], [46, '#9a6a3a']] as [number, string][]) { p.rect(px, 9, 5, 4, OUT); p.rect(px + 1, 9, 3, 3, c); p.px(px + 1, 9, shade(c, 0.3)); p.rect(px + 2, 6, 1, 3, '#5a8a3a'); p.px(px + 1, 6, '#7aaa4a'); p.px(px + 3, 7, '#7aaa4a'); }
}

function stall(p: Painter, b: Biome) {
  const r = rng(41 + b.id.length);
  // posts
  for (const x of [3, 39]) { p.rect(x, 6, 3, 34, OUT); p.rect(x + 1, 6, 1, 34, '#8a6a42'); p.px(x + 1, 6, '#a8885a'); }
  // awning: sloping striped cloth with folds and a scalloped edge
  const stripe = b.trim === '#1a1220' ? '#8a3a2a' : b.trim;
  for (let y = 1; y < 11; y++) for (let x = 0; x < 44; x++) {
    let c = Math.floor((x + Math.floor(y / 3)) / 5) % 2 ? '#efe6d4' : stripe;
    if ((x + Math.floor(y / 3)) % 5 === 0) c = shade(c, -0.15);
    c = shade(c, y < 3 ? 0.12 : y > 8 ? -0.12 : 0);
    p.px(x, y, c);
  }
  p.rect(0, 0, 44, 1, OUT);
  for (let x = 0; x < 44; x++) { const s = x % 5; const d = s === 0 || s === 4 ? 0 : s === 2 ? 2 : 1; const c = Math.floor((x + 3) / 5) % 2 ? '#efe6d4' : stripe; p.rect(x, 11, 1, d, shade(c, -0.18)); p.px(x, 11 + d, OUT); }
  // shadow under the awning
  ao(p, 6, 13, 33, 6, 0.35);
  // counter: planks with a lit top board
  p.rect(2, 25, 40, 15, OUT);
  for (let x = 3; x < 41; x++) for (let y = 26; y < 39; y++) p.px(x, y, (x - 3) % 6 === 0 ? '#4a3020' : shade('#7a5a38', (r() - 0.5) * 0.12 - (y - 26) * 0.01));
  p.rect(2, 25, 40, 2, '#a8885a'); p.rect(2, 25, 40, 1, '#c8a878'); p.rect(3, 27, 38, 1, '#3a2418');
  // goods: baskets of fruit, bottles, cloth bolts
  const fruit = ['#d84a3a', '#f0c040', '#7ab84a', '#e88a30'];
  for (const [bx, fi] of [[6, 0], [16, 1], [30, 2]] as [number, number][]) { p.rect(bx, 21, 8, 4, '#8a6a3a'); for (let i = 0; i < 8; i += 2) p.px(bx + i, 22, '#6a4a2a'); for (let i = 0; i < 4; i++) { p.circle(bx + 1 + i * 2, 20, 1, fruit[(fi + i) % 4]); } p.px(bx + 2, 19, '#ffffff'); }
  for (const [x, c] of [[25, '#5a8ac8'], [27, '#8ac85a']] as [number, string][]) { p.rect(x, 18, 2, 7, OUT); p.rect(x, 19, 1, 5, c); p.px(x, 19, '#ffffff'); }
  // a barrel beside the stall
  p.rect(38, 31, 6, 9, OUT); p.rect(39, 32, 4, 7, '#8a5a32'); p.rect(39, 33, 4, 1, '#3a3a42'); p.rect(39, 37, 4, 1, '#3a3a42'); p.px(39, 32, '#a87a4a');
}

// ---------------- capitals ----------------
/** City wall (with the gate), a tower and the keep, baked per biome. */
export function makeCapital(scene: Phaser.Scene, b: Biome, CW: number) {
  const wall = b.wall;
  const dark = shade(wall, -0.18), mid = shade(wall, -0.08);
  bake(scene, 'cap_wall', b.id, CW, 54, (p) => {
    const r = rng(301);
    for (let x = 0; x < CW; x += 8) { p.rect(x, 0, 5, 5, OUT); stones(p, r, x, 1, 4, 4, dark, 4, 2); }
    p.rect(0, 4, CW, 50, OUT);
    stones(p, r, 0, 5, CW, 49, dark, 9, 5);
    p.rect(0, 5, CW, 2, shade(dark, 0.2));
    ao(p, 0, 7, CW, 3, 0.35);
    p.grad(0, 40, CW, 14, [[0, 'rgba(20,12,24,0)'], [1, 'rgba(20,12,24,0.45)']]);
    for (let i = 0; i < 30; i++) { const x = Math.floor(r() * CW), y = 10 + Math.floor(r() * 36); p.rect(x, y, 1, 2 + Math.floor(r() * 4), 'rgba(30,40,20,0.25)'); }
    // the west gate: voussoir arch, a raised portcullis and a warm-lit passage
    const gx = 70, gw = 30, top = 52 - 50 + 10; // world y 62 → local 10
    for (let a = 0; a <= 16; a++) { const t = Math.PI * (1 - a / 16); const x = 85 + Math.cos(t) * 18, y = top + 4 - Math.sin(t) * 18 + 2; p.rect(Math.round(x) - 2, Math.round(y) - 2, 4, 4, a % 2 ? shade(dark, 0.25) : shade(dark, 0.1)); }
    p.rect(gx, top + 4, gw, 54 - top - 4, '#1a1214'); p.circle(85, top + 4, 15, '#1a1214');
    p.grad(gx + 3, top + 10, gw - 6, 54 - top - 10, [[0, 'rgba(255,190,110,0.05)'], [1, 'rgba(255,190,110,0.35)']]);
    for (let x = gx + 2; x < gx + gw; x += 4) p.rect(x, top - 8, 1, 10, '#4a4a52');
    p.rect(gx, top + 1, gw, 1, '#4a4a52');
  });
  bake(scene, 'cap_tower', b.id, 32, 74, (p) => {
    const r = rng(311);
    p.rect(0, 0, 32, 6, OUT); stones(p, r, 1, 1, 30, 4, shade(b.trim, 0.1), 5, 2);
    for (let i = 0; i < 5; i++) { p.rect(3 + i * 6, 6, 3, 2, OUT); p.px(4 + i * 6, 6, shade(b.trim, 0.2)); }
    p.rect(2, 6, 28, 68, OUT);
    stones(p, r, 3, 8, 26, 66, mid, 6, 4);
    p.grad(3, 8, 26, 66, [[0, 'rgba(255,240,210,0.16)'], [0.45, 'rgba(0,0,0,0)'], [1, 'rgba(20,12,30,0.35)']], false);
    ao(p, 3, 8, 26, 3, 0.5);
    for (const y of [16, 46]) { p.rect(14, y, 4, 9, OUT); p.grad(15, y + 1, 2, 7, [[0, '#ffe8a0'], [1, '#e88a30']]); }
  });
  bake(scene, 'cap_keep', b.id, 262, 112, (p) => {
    const r = rng(321);
    // crenels and a corbelled parapet
    for (let x = 4; x < 258; x += 12) { p.rect(x, 0, 8, 8, OUT); stones(p, r, x + 1, 1, 6, 7, shade(b.trim, 0.05), 3, 3); }
    p.rect(0, 8, 262, 8, OUT); stones(p, r, 1, 9, 260, 6, shade(b.trim, 0.08), 6, 3);
    for (let x = 6; x < 256; x += 10) { p.rect(x, 16, 4, 3, OUT); p.rect(x + 1, 16, 2, 2, shade(b.trim, 0.15)); }
    p.rect(4, 16, 254, 96, OUT);
    stones(p, r, 5, 18, 252, 94, shade(wall, -0.04), 10, 5);
    ao(p, 5, 18, 252, 4, 0.5);
    // buttresses
    for (const bx of [5, 58, 196, 248]) { p.rect(bx, 30, 9, 82, OUT); stones(p, r, bx + 1, 31, 7, 81, shade(wall, 0.08), 7, 4); p.rect(bx + 1, 31, 7, 1, shade(wall, 0.3)); p.rect(bx + 7, 31, 1, 81, 'rgba(20,12,30,0.3)'); }
    p.grad(5, 18, 252, 94, [[0, 'rgba(255,240,210,0.10)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(20,12,30,0.28)']], false);
    // door: stone arch, double oak doors standing open on a warm hall
    const dx = 111, dy = 62; // local (keep starts at world x 634, y -6)
    for (let a = 0; a <= 18; a++) { const t = Math.PI * (1 - a / 18); const x = 131 + Math.cos(t) * 23, y = dy - Math.sin(t) * 23; p.rect(Math.round(x) - 2, Math.round(y) - 2, 5, 5, a % 2 ? shade(wall, 0.25) : shade(wall, 0.12)); }
    p.circle(131, dy, 20, '#1a1214'); p.rect(dx, dy, 40, 50, '#1a1214');
    p.grad(dx + 8, dy - 12, 24, 62, [[0, 'rgba(255,200,120,0.25)'], [1, 'rgba(255,170,80,0.65)']]);
    for (const ox of [dx + 1, dx + 33]) { p.rect(ox, dy - 6, 6, 56, '#5a3a22'); for (let y = dy - 4; y < dy + 50; y += 3) p.rect(ox, y, 6, 1, '#3a2418'); p.rect(ox, dy + 6, 6, 1, '#2a2a32'); p.rect(ox, dy + 30, 6, 1, '#2a2a32'); }
    // tall lit windows with stone frames
    for (const wx of [33, 223]) { p.rect(wx - 2, 30, 14, 24, shade(wall, 0.2)); p.rect(wx, 32, 10, 20, OUT); p.grad(wx + 1, 33, 8, 18, [[0, '#fff0b0'], [1, '#e8862a']]); p.rect(wx + 4, 33, 2, 18, OUT); p.rect(wx + 1, 41, 8, 1, OUT); p.px(wx, 32, shade(wall, 0.2)); p.px(wx + 9, 32, shade(wall, 0.2)); }
    // rose window above the door
    p.circle(131, 28, 7, OUT); p.circle(131, 28, 6, '#e8a040'); p.circle(131, 28, 3, '#fff0b0'); p.line(125, 28, 137, 28, OUT); p.line(131, 22, 131, 34, OUT);
    p.grad(0, 96, 262, 16, [[0, 'rgba(20,12,24,0)'], [1, 'rgba(20,12,24,0.4)']]);
  });
}
