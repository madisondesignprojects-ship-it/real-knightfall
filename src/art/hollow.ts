import Phaser from 'phaser';
import { paint, rng, shade, type Painter } from './pixel';

/** Round 7: art for the Hollow Beneath the Page (Chapter 2's walkable cavern). */
export const HW = 1360, HH = 240;
/** Walkable floor band. */
export const FLOOR_TOP = 104, FLOOR_BOT = 226;
/** The ink river crosses here; the page bridge spans the gap. */
export const RIVER = { x: 900, w: 36, gapTop: 150, gapBot: 176 };

const OUT = '#140e12';

function rock(p: Painter, x: number, y: number, w: number, h: number, base: string, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < w; i++) {
    const t = i / w;
    const top = Math.round(h * (1 - Math.sin(t * Math.PI) * (0.75 + r() * 0.25)));
    p.rect(x + i, y + top, 1, h - top, base);
    p.px(x + i, y + top, shade(base, 0.25));
    if (i < w * 0.35) p.rect(x + i, y + top + 1, 1, Math.max(0, (h - top) * 0.4), shade(base, 0.12));
  }
}

export function makeHollowTextures(scene: Phaser.Scene) {
  if (scene.textures.exists('hollow_bg')) return;
  paint(scene, 'hollow_bg', HW, HH, (p) => {
    const r = rng(907);
    // back wall: warm near the hole, deep violet in the middle, gold toward the Well of Light
    p.grad(0, 0, HW, HH, [[0, '#1e1614'], [0.45, '#1c1622'], [0.8, '#231c20'], [1, '#3a2e22']], false);
    for (let i = 0; i < 9000; i++) {
      const x = r() * HW, y = r() * 110;
      p.rect(x, y, 2, 2, ['#2a201c', '#241c22', '#1a1418', '#30261e'][Math.floor(r() * 4)]);
    }
    // strata lines in the wall
    for (let k = 0; k < 7; k++) {
      let y = 30 + k * 11 + r() * 4;
      for (let x = 0; x < HW; x++) { y += (r() - 0.5) * 0.6; if (r() > 0.2) p.px(x, y, '#2e2420'); }
    }
    // ceiling roots and paper strips hanging from above (the book's binding threads)
    for (let i = 0; i < 70; i++) {
      let x = r() * HW, y = 0;
      const len = 14 + r() * 50;
      const c = r() > 0.75 ? '#8a7e62' : '#3a2a1e';
      for (let j = 0; j < len; j++) { p.px(x, y, c); if (c !== '#8a7e62') p.px(x + 1, y, '#2a1e16'); y++; x += (r() - 0.5) * 1.2; }
    }
    // floor
    p.grad(0, FLOOR_TOP - 12, HW, HH - FLOOR_TOP + 12, [[0, '#2a201a'], [0.15, '#34281e'], [1, '#221a14']]);
    for (let i = 0; i < 14000; i++) {
      const x = r() * HW, y = FLOOR_TOP - 8 + r() * (HH - FLOOR_TOP + 8);
      p.px(x, y, ['#3a2c22', '#2a2018', '#443428', '#30261c'][Math.floor(r() * 4)]);
    }
    // wall foot: a ragged shadow line where wall meets floor
    for (let x = 0; x < HW; x++) {
      const h = 6 + Math.sin(x * 0.05) * 3 + r() * 3;
      p.rect(x, FLOOR_TOP - 14, 1, h, '#1a1210');
    }
    // the path: pale worn stones leading east, with loose paper scraps
    for (let x = 20; x < HW - 40; x += 7 + r() * 5) {
      const y = 166 + Math.sin(x * 0.012) * 14 + (r() - 0.5) * 8;
      if (x > RIVER.x - 6 && x < RIVER.x + RIVER.w + 6) continue;
      p.rect(x, y, 5, 3, '#5a4a3a'); p.rect(x + 1, y, 3, 1, '#6e5c48'); p.px(x, y + 2, '#3a2c22');
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * HW, y = FLOOR_TOP + r() * (HH - FLOOR_TOP);
      if (x > RIVER.x - 4 && x < RIVER.x + RIVER.w + 4) continue;
      p.rect(x, y, 3, 2, '#b8ab8a'); p.px(x + 1, y, '#d8ccaa');
    }
    // ink river, running from a crack in the wall down off the bottom
    for (let y = FLOOR_TOP - 30; y < HH; y++) {
      const wob = Math.sin(y * 0.15) * 2;
      p.rect(RIVER.x + wob - 2, y, RIVER.w + 4, 1, '#120e1a');
      p.rect(RIVER.x + wob, y, RIVER.w, 1, '#1c1830');
      if (r() > 0.6) p.rect(RIVER.x + wob + r() * RIVER.w, y, 2 + r() * 4, 1, '#3a3a6a');
      if (r() > 0.93) p.px(RIVER.x + wob + r() * RIVER.w, y, '#8a8ad0');
    }
    // the bridge of pages
    for (let x = RIVER.x - 6; x < RIVER.x + RIVER.w + 6; x += 6) {
      p.rect(x, RIVER.gapTop + 1, 7, RIVER.gapBot - RIVER.gapTop - 2, OUT);
      p.rect(x + 1, RIVER.gapTop + 2, 5, RIVER.gapBot - RIVER.gapTop - 4, '#e8dcbc');
      for (let yy = RIVER.gapTop + 5; yy < RIVER.gapBot - 4; yy += 3) p.rect(x + 2, yy, 3, 1, '#b0a484');
    }
    p.rect(RIVER.x - 8, RIVER.gapTop - 1, RIVER.w + 16, 1, '#6a5030');
    p.rect(RIVER.x - 8, RIVER.gapBot - 1, RIVER.w + 16, 1, '#6a5030');
    // the Well of Light: a round pale floor under the shaft
    p.ctx.fillStyle = '#4a3c2c';
    p.ctx.beginPath(); p.ctx.ellipse(1250, 168, 62, 22, 0, 0, Math.PI * 2); p.ctx.fill();
    p.ctx.fillStyle = '#5c4a36';
    p.ctx.beginPath(); p.ctx.ellipse(1250, 168, 44, 15, 0, 0, Math.PI * 2); p.ctx.fill();
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; p.rect(1250 + Math.cos(a) * 60, 168 + Math.sin(a) * 21, 3, 2, '#7a6650'); }
    // the hole's crack (where you came in), at the far west
    p.rect(0, 70, 18, FLOOR_TOP + 20 - 70, '#0e0a0a');
  });

  paint(scene, 'hollow_rock', 30, 22, (p) => rock(p, 0, 0, 30, 22, '#3a2e26', 3));
  paint(scene, 'hollow_rock2', 18, 30, (p) => { rock(p, 0, 0, 18, 30, '#40322a', 8); p.rect(8, 0, 2, 6, '#40322a'); });

  // a paper version of the kitchen fridge (Chapter 1 bleeding through)
  paint(scene, 'paper_fridge', 22, 38, (p) => {
    p.rect(0, 0, 22, 38, OUT); p.rect(1, 1, 20, 36, '#e8dcbc'); p.rect(1, 13, 20, 1, '#8a7e62');
    p.rect(17, 5, 2, 6, '#8a7e62'); p.rect(17, 17, 2, 10, '#8a7e62');
    for (let y = 3; y < 36; y += 4) p.rect(3, y, 10, 1, '#cfc2a0');
    p.rect(4, 18, 6, 5, '#d0a040'); p.px(6, 20, '#a03020'); p.px(8, 21, '#a03020'); // a pizza magnet
  });
  paint(scene, 'paper_clock', 14, 14, (p) => {
    p.circle(7, 7, 6, OUT); p.circle(7, 7, 5, '#c84a3a'); p.circle(7, 7, 4, '#efe4c8');
    p.rect(7, 4, 1, 4, '#222'); p.rect(7, 7, 3, 1, '#222'); p.rect(2, 0, 3, 2, '#c84a3a'); p.rect(9, 0, 3, 2, '#c84a3a');
  });
  paint(scene, 'paper_bag', 16, 16, (p) => {
    p.rect(1, 3, 14, 13, OUT); p.rect(2, 4, 12, 11, '#3a5aa0'); p.rect(4, 0, 8, 4, OUT); p.rect(5, 1, 6, 2, '#2a3a70');
    p.rect(4, 9, 8, 5, '#2a4280'); p.rect(7, 9, 2, 1, '#e0c060');
  });
  paint(scene, 'paper_tv', 22, 18, (p) => {
    p.rect(0, 0, 22, 16, OUT); p.rect(1, 1, 20, 14, '#3a3a40'); p.rect(3, 3, 16, 10, '#8a9aa8');
    p.rect(5, 16, 2, 2, OUT); p.rect(15, 16, 2, 2, OUT);
  });
  paint(scene, 'paper_note', 10, 12, (p) => {
    p.rect(0, 0, 10, 12, '#d8c890'); p.rect(1, 1, 8, 10, '#f4e8b0');
    for (let y = 3; y < 10; y += 2) p.rect(2, y, 6, 1, '#7a6a90'); p.rect(4, 0, 2, 1, '#c03030');
  });
  // a banner alcove for each house's sigil
  paint(scene, 'alcove', 34, 46, (p) => {
    p.rect(0, 6, 34, 40, '#1a1214');
    p.ctx.fillStyle = '#1a1214'; p.ctx.beginPath(); p.ctx.ellipse(17, 8, 17, 8, 0, Math.PI, 0); p.ctx.fill();
    p.rect(2, 8, 30, 38, '#120c10');
    p.rect(0, 42, 34, 4, '#4a3c30'); p.rect(0, 42, 34, 1, '#6a5844');
  });
  // a lantern on an iron post (the lit path)
  paint(scene, 'hollow_lantern', 9, 30, (p) => {
    p.rect(3, 8, 3, 22, OUT); p.rect(4, 8, 1, 21, '#8a7a6a'); p.rect(2, 27, 5, 3, OUT); p.rect(3, 27, 3, 2, '#6a5a4a');
    p.rect(1, 1, 7, 8, OUT); p.rect(2, 2, 5, 6, '#ffd890'); p.rect(3, 3, 3, 4, '#fff4d0'); p.rect(2, 0, 5, 1, '#2a2226');
  });
  paint(scene, 'hollow_sign', 22, 22, (p) => {
    p.rect(10, 8, 2, 14, '#4a3422'); p.rect(0, 2, 22, 8, OUT); p.rect(1, 3, 20, 6, '#8a6a42'); p.rect(1, 3, 20, 1, '#a8885a');
    p.rect(3, 5, 12, 1, '#3a2a1a'); p.rect(15, 4, 4, 3, '#3a2a1a');
  });
  // the Margin-Keeper: a pale hooded scribe holding a lantern
  paint(scene, 'keeper', 16, 26, (p) => {
    p.rect(4, 2, 8, 24, OUT); p.rect(3, 8, 10, 18, OUT);
    p.rect(5, 3, 6, 22, '#cfc6b0'); p.rect(4, 9, 8, 16, '#bdb49c'); p.rect(4, 22, 8, 3, '#a89e86');
    p.rect(6, 5, 4, 4, '#1a1418'); p.px(7, 7, '#9ad0ff'); p.px(8, 7, '#9ad0ff');
    p.rect(7, 12, 2, 8, '#8a806a'); p.rect(12, 14, 3, 5, OUT); p.rect(13, 15, 1, 3, '#ffd890');
  });
  // a torn page pickup (glints on the floor)
  paint(scene, 'torn_page', 8, 7, (p) => {
    p.rect(0, 1, 7, 6, '#b8ab8a'); p.rect(1, 0, 7, 6, '#f0e6c8'); p.px(7, 5, '#b8ab8a');
    p.rect(2, 2, 4, 1, '#8a7e62'); p.rect(2, 4, 3, 1, '#8a7e62');
  });
  // the goal marker: a small gold chevron
  paint(scene, 'goal_mark', 9, 7, (p) => {
    p.rect(0, 0, 9, 2, OUT); p.rect(1, 2, 7, 2, OUT); p.rect(3, 4, 3, 2, OUT); p.px(4, 6, OUT);
    p.rect(1, 1, 7, 1, '#f0c95a'); p.rect(2, 2, 5, 1, '#f0c95a'); p.rect(3, 3, 3, 1, '#e0a83a'); p.px(4, 4, '#e0a83a');
  });
  paint(scene, 'guide_arrow', 7, 7, (p) => {
    p.rect(0, 2, 4, 3, '#f0c95a'); p.rect(4, 1, 1, 5, '#f0c95a'); p.rect(5, 2, 1, 3, '#f0c95a'); p.px(6, 3, '#f0c95a');
  });
}
