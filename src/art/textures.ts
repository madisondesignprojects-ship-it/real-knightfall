import Phaser from 'phaser';
import { paint, radial, rng, shade, type Painter } from './pixel';

const OUT = '#1a1220';

function box(p: Painter, x: number, y: number, w: number, h: number, c: string, outline = true) {
  if (outline) p.rect(x - 1, y - 1, w + 2, h + 2, OUT);
  p.rect(x, y, w, h, c);
  p.rect(x, y, w, 1, shade(c, 0.18));
  p.rect(x, y + h - 1, w, 1, shade(c, -0.25));
}

function planks(p: Painter, x0: number, y0: number, w: number, h: number, a: string, b: string, seed: number) {
  const r = rng(seed);
  for (let y = y0, row = 0; y < y0 + h; y += 6, row++) {
    const c = row % 2 ? a : b;
    p.rect(x0, y, w, Math.min(6, y0 + h - y), c);
    p.rect(x0, y + 5, w, 1, shade(c, -0.22));
    let x = x0 + ((row * 13) % 29);
    while (x < x0 + w) {
      p.rect(x, y, 1, 5, shade(c, -0.18));
      x += 26 + Math.floor(r() * 14);
    }
    for (let i = 0; i < w / 10; i++) p.px(x0 + r() * w, y + 1 + r() * 3, shade(c, -0.08));
  }
}

function windowTex(scene: Phaser.Scene, key: string, sky: [number, string][], extras?: (p: Painter) => void) {
  paint(scene, key, 36, 30, (p) => {
    p.rect(0, 0, 36, 30, OUT);
    p.rect(1, 1, 34, 28, '#f2ece0');
    p.grad(3, 3, 30, 22, sky);
    extras?.(p);
    p.rect(17, 3, 2, 22, '#f2ece0');
    p.rect(3, 13, 30, 2, '#f2ece0');
    p.rect(1, 26, 34, 3, '#d8d0c0');
    p.rect(0, 29, 36, 1, OUT);
  });
}

export function makeTextures(scene: Phaser.Scene) {
  // ---------- generic light + particles ----------
  radial(scene, 'glow', 128);
  radial(scene, 'glow_small', 32);
  paint(scene, 'mote', 2, 2, (p) => p.rect(0, 0, 2, 2, '#ffffff'));
  paint(scene, 'dot', 1, 1, (p) => p.px(0, 0, '#ffffff'));
  paint(scene, 'spark', 5, 5, (p) => {
    p.rect(2, 0, 1, 5, '#ffffff');
    p.rect(0, 2, 5, 1, '#ffffff');
  });
  paint(scene, 'note', 5, 7, (p) => {
    p.rect(3, 0, 1, 5, '#ffffff');
    p.rect(1, 4, 3, 3, '#ffffff');
    p.rect(4, 0, 1, 1, '#ffffff');
  });
  paint(scene, 'shaft', 64, 180, (p) => {
    const g = p.ctx.createLinearGradient(0, 0, 0, 180);
    g.addColorStop(0, 'rgba(255,240,200,0.9)');
    g.addColorStop(1, 'rgba(255,240,200,0.05)');
    p.ctx.fillStyle = g;
    p.ctx.beginPath();
    p.ctx.moveTo(24, 0); p.ctx.lineTo(40, 0); p.ctx.lineTo(64, 180); p.ctx.lineTo(0, 180);
    p.ctx.fill();
  });
  paint(scene, 'beam', 60, 80, (p) => {
    const g = p.ctx.createLinearGradient(0, 0, 0, 80);
    g.addColorStop(0, 'rgba(255,236,190,0.75)');
    g.addColorStop(1, 'rgba(255,236,190,0)');
    p.ctx.fillStyle = g;
    p.ctx.beginPath();
    p.ctx.moveTo(4, 0); p.ctx.lineTo(36, 0); p.ctx.lineTo(60, 80); p.ctx.lineTo(24, 80);
    p.ctx.fill();
  });
  // Round 6: soft contact shadow under feet (was named 'shadow' and got overwritten by the
  // shadow-figure character texture, which drew ghostly figures at everyone's feet).
  paint(scene, 'foot_shadow', 16, 6, (p) => {
    const g = p.ctx.createRadialGradient(8, 3, 0, 8, 3, 8);
    g.addColorStop(0, 'rgba(14,8,24,0.55)'); g.addColorStop(0.6, 'rgba(14,8,24,0.32)'); g.addColorStop(1, 'rgba(14,8,24,0)');
    p.ctx.save(); p.ctx.scale(1, 6 / 16); p.ctx.fillStyle = g; p.ctx.fillRect(0, 0, 16, 16); p.ctx.restore();
  });
  // interaction bubble
  paint(scene, 'hint', 13, 15, (p) => {
    p.rect(1, 0, 11, 12, OUT);
    p.rect(0, 1, 13, 10, OUT);
    p.rect(1, 1, 11, 10, '#f7efd8');
    p.rect(5, 12, 3, 1, OUT); p.rect(6, 13, 1, 1, OUT); p.rect(5, 11, 3, 1, '#f7efd8');
    // "E" glyph
    p.rect(4, 3, 1, 6, '#3a2a40'); p.rect(4, 3, 5, 1, '#3a2a40'); p.rect(4, 5, 4, 1, '#3a2a40'); p.rect(4, 8, 5, 1, '#3a2a40');
  });
  paint(scene, 'hint_tap', 13, 15, (p) => {
    p.rect(1, 0, 11, 12, OUT);
    p.rect(0, 1, 13, 10, OUT);
    p.rect(1, 1, 11, 10, '#f7efd8');
    p.rect(5, 12, 3, 1, OUT); p.rect(6, 13, 1, 1, OUT); p.rect(5, 11, 3, 1, '#f7efd8');
    p.circle(6, 6, 2, '#3a2a40');
  });

  // ---------- bedroom ----------
  paint(scene, 'bedroom_bg', 208, 144, (p) => {
    p.rect(0, 0, 208, 144, '#2c3446');
    // back wall
    p.rect(8, 0, 192, 52, '#7d97b4');
    for (let x = 8; x < 200; x += 8) p.rect(x, 4, 2, 44, '#8aa4c0');
    p.rect(8, 0, 192, 4, '#5a6e88');
    p.rect(8, 46, 192, 6, '#ece2cc');
    p.rect(8, 51, 192, 1, '#b8ab90');
    // poster
    box(p, 140, 12, 18, 24, '#2a2a40');
    p.rect(148, 16, 2, 14, '#c8c8d8'); p.rect(145, 26, 8, 2, '#d9b45a'); p.circle(149, 31, 1, '#d9b45a');
    // floor
    planks(p, 8, 52, 192, 84, '#b07a42', '#a6703c', 11);
    // rug
    p.rect(70, 92, 66, 30, OUT);
    p.rect(71, 93, 64, 28, '#8a3a3a');
    p.rect(74, 96, 58, 22, '#a8504a');
    for (let x = 78; x < 130; x += 8) p.rect(x, 106, 4, 2, '#e8c87a');
    // side walls + front wall top (3/4 view)
    p.rect(0, 0, 8, 144, '#3e4a62'); p.rect(7, 0, 1, 144, '#56647e');
    p.rect(200, 0, 8, 144, '#3e4a62'); p.rect(200, 0, 1, 144, '#56647e');
    p.rect(0, 136, 208, 8, '#3e4a62'); p.rect(0, 136, 208, 1, '#56647e');
    // shadow under back wall
    p.ctx.fillStyle = 'rgba(20,10,30,0.18)';
    p.ctx.fillRect(8, 52, 192, 4);
  });
  windowTex(scene, 'window_morning', [[0, '#bfe2ff'], [1, '#ffe2c0']], (p) => { p.circle(10, 20, 3, '#fff6d8'); });
  windowTex(scene, 'window_afternoon', [[0, '#ffd08a'], [1, '#ff9a5a']]);
  windowTex(scene, 'window_evening', [[0, '#2a2a5a'], [1, '#c8607a']], (p) => { p.px(8, 6, '#ffffff'); p.px(26, 9, '#ffffff'); p.px(20, 5, '#ffffff'); });
  paint(scene, 'door', 22, 38, (p) => {
    p.rect(0, 0, 22, 38, OUT);
    p.rect(1, 1, 20, 37, '#efe6d2');
    p.rect(3, 3, 16, 35, '#8a5a32');
    p.rect(5, 6, 12, 12, '#7a4e2a'); p.rect(5, 21, 12, 13, '#7a4e2a');
    p.rect(5, 6, 12, 1, '#9a6a40'); p.rect(5, 21, 12, 1, '#9a6a40');
    p.rect(16, 21, 2, 2, '#e8c87a');
  });
  paint(scene, 'bed', 32, 48, (p) => {
    box(p, 1, 1, 30, 10, '#7a4e2a');
    p.rect(3, 3, 26, 2, '#8a5a32');
    box(p, 2, 10, 28, 36, '#ece6da');
    box(p, 5, 12, 22, 8, '#ffffff');
    p.rect(6, 18, 20, 2, '#dcd6ca');
  });
  paint(scene, 'blanket', 30, 28, (p) => {
    box(p, 1, 1, 28, 26, '#3a5a8a');
    for (let x = 1; x < 29; x += 6) p.rect(x, 1, 2, 26, '#4a6a9a');
    for (let y = 4; y < 27; y += 6) p.rect(1, y, 28, 1, '#2e4a76');
    p.rect(1, 1, 28, 3, '#e8e2d6');
  });
  paint(scene, 'blanket_off', 30, 18, (p) => {
    box(p, 1, 1, 28, 16, '#3a5a8a');
    for (let x = 1; x < 29; x += 6) p.rect(x, 1, 2, 16, '#4a6a9a');
    p.rect(1, 1, 28, 3, '#e8e2d6');
    p.rect(1, 8, 28, 1, '#2e4a76');
  });
  paint(scene, 'nightstand', 16, 16, (p) => {
    box(p, 1, 1, 14, 14, '#8a5a32');
    p.rect(1, 1, 14, 3, '#a06a3c');
    p.rect(3, 7, 10, 1, '#6a4224'); p.rect(7, 9, 2, 1, '#e8c87a');
  });
  paint(scene, 'alarm', 10, 9, (p) => {
    p.rect(1, 0, 2, 2, OUT); p.rect(7, 0, 2, 2, OUT);
    p.rect(1, 1, 2, 1, '#e8c87a'); p.rect(7, 1, 2, 1, '#e8c87a');
    p.rect(0, 2, 10, 7, OUT);
    p.rect(1, 3, 8, 5, '#d84a3a');
    p.rect(2, 4, 6, 3, '#1c1c24');
    p.rect(3, 5, 1, 1, '#ff6a5a'); p.rect(5, 5, 2, 1, '#ff6a5a');
  });
  paint(scene, 'bookshelf', 30, 46, (p) => {
    box(p, 1, 1, 28, 44, '#7a4e2a');
    const r = rng(7);
    const spines = ['#a8383a', '#3a7a4a', '#d8b860', '#5a4a8a', '#e8e0d0', '#2a6aa8', '#b8683a'];
    [4, 16, 28].forEach((sy, i) => {
      p.rect(3, sy, 24, 10, '#4a2e1a');
      let x = 4;
      while (x < 26) {
        const w = 2 + Math.floor(r() * 2);
        const h = 6 + Math.floor(r() * 4);
        if (!(i === 1 && x >= 15 && x <= 19)) p.rect(x, sy + 10 - h, w, h, spines[Math.floor(r() * spines.length)]);
        x += w + (r() > 0.8 ? 1 : 0);
      }
      p.rect(3, sy + 10, 24, 2, '#8a5a32');
    });
    p.rect(3, 40, 24, 3, '#4a2e1a');
  });
  paint(scene, 'kf_book', 5, 10, (p) => {
    p.rect(0, 0, 5, 10, '#1a2a5a');
    p.rect(1, 0, 3, 10, '#2a4aa0');
    p.rect(1, 2, 3, 1, '#f0c95a'); p.rect(1, 7, 3, 1, '#f0c95a'); p.rect(2, 4, 1, 2, '#f0c95a');
  });
  paint(scene, 'desk', 40, 30, (p) => {
    box(p, 1, 1, 38, 10, '#9a6a3c');
    p.rect(2, 10, 3, 19, '#6a4224'); p.rect(35, 10, 3, 19, '#6a4224');
    box(p, 24, 11, 12, 12, '#8a5a32');
    p.rect(28, 16, 4, 1, '#e8c87a');
    box(p, 6, 3, 10, 6, '#f2ece0'); p.rect(7, 5, 8, 1, '#a8a090'); p.rect(7, 7, 6, 1, '#a8a090');
  });
  paint(scene, 'lamp', 9, 14, (p) => {
    p.rect(0, 0, 9, 6, OUT); p.rect(1, 1, 7, 4, '#f0d890'); p.rect(1, 1, 7, 1, '#fff2c0');
    p.rect(4, 6, 1, 6, '#4a3a2a'); p.rect(2, 12, 5, 2, '#4a3a2a');
  });
  paint(scene, 'chair', 12, 16, (p) => {
    box(p, 1, 1, 10, 6, '#7a4e2a');
    box(p, 1, 7, 10, 4, '#8a5a32');
    p.rect(2, 11, 2, 5, '#5a3a1e'); p.rect(8, 11, 2, 5, '#5a3a1e');
  });
  paint(scene, 'backpack', 11, 12, (p) => {
    box(p, 1, 1, 9, 10, '#c85a3a');
    p.rect(2, 6, 7, 4, '#a8442a'); p.rect(5, 7, 1, 1, '#e8c87a');
  });

  // ---------- kitchen ----------
  paint(scene, 'kitchen_bg', 240, 150, (p) => {
    p.rect(0, 0, 240, 150, '#3e3a34');
    p.rect(8, 0, 224, 58, '#ead9a8');
    for (let y = 6; y < 52; y += 5) p.rect(8, y, 224, 1, '#d8c690');
    for (let y = 6, r = 0; y < 52; y += 5, r++) for (let x = 8 + (r % 2) * 5; x < 232; x += 10) p.rect(x, y, 1, 5, '#d8c690');
    p.rect(8, 0, 224, 5, '#8a6a4a');
    // upper cabinets
    for (let x = 64; x < 156; x += 23) { box(p, x, 6, 21, 16, '#a87a4a'); p.rect(x + 9, 16, 3, 1, '#e8c87a'); }
    p.rect(8, 52, 224, 6, '#c8b488');
    // floor checker
    for (let y = 58; y < 142; y += 12) for (let x = 8; x < 232; x += 12) p.rect(x, y, 12, 12, ((x + y) / 12) % 2 ? '#e2dacb' : '#c4b8a2');
    p.ctx.fillStyle = 'rgba(20,10,30,0.16)';
    p.ctx.fillRect(8, 58, 224, 4);
    // stairwell
    p.rect(14, 4, 34, 54, OUT);
    p.rect(15, 5, 32, 53, '#2a2420');
    for (let i = 0; i < 6; i++) { p.rect(15, 50 - i * 8, 32, 8, shade('#8a6a4a', -i * 0.1)); p.rect(15, 50 - i * 8, 32, 1, shade('#a8825a', -i * 0.1)); }
    // side + front wall
    p.rect(0, 0, 8, 150, '#5a4e40'); p.rect(7, 0, 1, 150, '#76684e');
    p.rect(232, 0, 8, 150, '#5a4e40'); p.rect(232, 0, 1, 150, '#76684e');
    p.rect(0, 142, 240, 8, '#5a4e40'); p.rect(0, 142, 240, 1, '#76684e');
    // door mat
    p.rect(196, 60, 26, 8, '#6a4a3a'); p.rect(198, 62, 22, 4, '#8a6a4a');
  });
  paint(scene, 'counter', 96, 34, (p) => {
    box(p, 1, 1, 94, 6, '#d8d2c4');
    box(p, 1, 8, 94, 24, '#a87a4a');
    for (let x = 4; x < 92; x += 23) { p.rect(x, 11, 19, 18, '#9a6c3e'); p.rect(x + 8, 18, 3, 1, '#e8c87a'); }
    // stove top
    p.rect(52, 1, 26, 6, '#2a2a30'); p.circle(58, 4, 2, '#4a4a52'); p.circle(71, 4, 2, '#4a4a52');
    // sink
    p.rect(12, 2, 20, 4, '#9aa8b4'); p.rect(21, 0, 2, 2, '#c8d0d8');
  });
  paint(scene, 'pan', 12, 6, (p) => { p.rect(0, 1, 9, 4, OUT); p.rect(1, 2, 7, 2, '#3a3a42'); p.rect(9, 2, 3, 1, OUT); p.rect(3, 2, 3, 1, '#f8e8a0'); });
  paint(scene, 'fridge', 24, 46, (p) => {
    box(p, 1, 1, 22, 44, '#e8ecf0');
    p.rect(1, 16, 22, 1, '#a8b0b8');
    p.rect(18, 6, 2, 7, '#a8b0b8'); p.rect(18, 20, 2, 10, '#a8b0b8');
    p.rect(5, 22, 5, 6, '#f2d070'); p.rect(11, 24, 4, 5, '#7ac0e0');
  });
  paint(scene, 'table', 50, 30, (p) => {
    p.rect(4, 18, 3, 12, '#5a3a1e'); p.rect(43, 18, 3, 12, '#5a3a1e');
    box(p, 1, 1, 48, 18, '#b07a42');
    p.rect(1, 18, 48, 3, '#7a5028');
    p.rect(6, 4, 38, 10, '#f2ece0'); p.rect(6, 4, 38, 1, '#ffffff');
  });
  paint(scene, 'plate', 14, 8, (p) => {
    p.rect(0, 1, 14, 6, OUT); p.rect(1, 0, 12, 8, OUT);
    p.rect(1, 1, 12, 6, '#ffffff');
    p.rect(2, 2, 4, 3, '#d8a050'); p.rect(2, 2, 4, 1, '#e8c070');
    p.circle(9, 3, 1, '#ffffff'); p.px(9, 3, '#f8c830'); p.rect(7, 5, 5, 1, '#a8442a');
  });
  paint(scene, 'plate_empty', 14, 8, (p) => {
    p.rect(0, 1, 14, 6, OUT); p.rect(1, 0, 12, 8, OUT);
    p.rect(1, 1, 12, 6, '#ffffff'); p.px(4, 3, '#d8a050'); p.px(9, 4, '#e8c070');
  });
  paint(scene, 'mug', 5, 5, (p) => { p.rect(0, 0, 4, 5, OUT); p.rect(1, 1, 2, 3, '#e86a4a'); p.rect(4, 1, 1, 2, OUT); });

  // ---------- street ----------
  const skyStops = {
    morning: [[0, '#8ec8f0'], [0.6, '#d8ecf4'], [1, '#ffe0b8']] as [number, string][],
    afternoon: [[0, '#6a8ad0'], [0.5, '#f0b080'], [1, '#ffd08a']] as [number, string][],
  };
  for (const [k, stops] of Object.entries(skyStops)) {
    paint(scene, `sky_${k}`, 320, 180, (p) => {
      p.grad(0, 0, 320, 180, stops);
      const r = rng(k.length * 31);
      for (let i = 0; i < 5; i++) {
        const cx = r() * 320, cy = 15 + r() * 40;
        for (let j = 0; j < 5; j++) p.circle(cx + j * 7, cy + (j % 2) * 2, 5 + (j % 3), 'rgba(255,255,255,0.55)');
      }
    });
  }
  paint(scene, 'hills', 640, 80, (p) => {
    const layer = (base: number, amp: number, f: number, c: string, seed: number) => {
      const r = rng(seed);
      const ph = r() * 10;
      for (let x = 0; x < 640; x++) {
        const y = base + Math.sin(x * f + ph) * amp + Math.sin(x * f * 2.7 + ph) * amp * 0.4;
        p.rect(x, y, 1, 80 - y, c);
      }
    };
    layer(30, 10, 0.012, '#8aa8b8', 1);
    layer(45, 8, 0.02, '#6a9070', 2);
  });
  paint(scene, 'townrow', 1000, 70, (p) => {
    const r = rng(42);
    let x = 0;
    while (x < 1000) {
      if (r() > 0.45) {
        const w = 30 + Math.floor(r() * 20), h = 22 + Math.floor(r() * 14);
        const c = ['#c8a888', '#a8b0c0', '#d0c0a0', '#b89888'][Math.floor(r() * 4)];
        p.rect(x, 70 - h, w, h, c);
        p.ctx.fillStyle = shade(c, -0.22);
        p.ctx.beginPath(); p.ctx.moveTo(x + w, 70 - h); p.ctx.lineTo(x + w + 6, 70 - h - 3); p.ctx.lineTo(x + w + 6, 67); p.ctx.lineTo(x + w, 70); p.ctx.fill();
        p.ctx.fillStyle = shade(c, -0.35);
        p.ctx.beginPath(); p.ctx.moveTo(x - 3, 70 - h); p.ctx.lineTo(x + w / 2, 70 - h - 12); p.ctx.lineTo(x + w + 3, 70 - h); p.ctx.fill();
        for (let wx = x + 5; wx < x + w - 6; wx += 10) p.rect(wx, 70 - h + 6, 4, 5, '#5a6a80');
        x += w + 4;
      } else {
        const tw = 18 + Math.floor(r() * 10);
        p.circle(x + tw / 2, 44, Math.floor(tw / 2), '#4a7a4a');
        p.circle(x + tw / 2 - 3, 38, Math.floor(tw / 3), '#5a8a52');
        p.rect(x + tw / 2 - 1, 50, 3, 20, '#5a4030');
        x += tw + 2;
      }
    }
  });
  paint(scene, 'street_ground', 760, 90, (p) => {
    // Round 5: angled (oblique 3/4) street. Lines that run "into" the screen lean right,
    // so the street reads as a plane seen from above at an angle, HD-2D style.
    // grass y 0..20, sidewalk 20..46, curb 46..50, road 50..90
    const r = rng(9);
    p.grad(0, 0, 760, 20, [[0, '#5e8e44'], [1, '#6e9e4e']]);
    for (let i = 0; i < 700; i++) p.px(r() * 760, r() * 20, r() > 0.5 ? '#7aaa52' : '#5a8a40');
    p.grad(0, 20, 760, 26, [[0, '#c0b8a8'], [1, '#d0c8b8']]);
    const slant = (x: number, y0: number, y1: number, c: string) => { for (let y = y0; y < y1; y++) p.px(x + (y1 - y) * 0.5, y, c); };
    for (let x = -20; x < 770; x += 18) slant(x, 20, 46, '#a8a090');
    p.rect(0, 33, 760, 1, '#b0a898');
    // curb: lit top face, then a shaded front face
    p.rect(0, 46, 760, 2, '#ece6da'); p.rect(0, 48, 760, 2, '#9a9488'); p.rect(0, 50, 760, 1, '#5a5650');
    p.grad(0, 51, 760, 39, [[0, '#55555e'], [1, '#3e3e46']]);
    for (let i = 0; i < 400; i++) p.px(r() * 760, 51 + r() * 39, '#5e5e68');
    // lane dashes as parallelograms
    for (let x = 6; x < 760; x += 32) for (let k = 0; k < 3; k++) p.rect(x - k * 1.5, 69 + k, 16, 1, '#e8d070');
    // far edge of the road: a gutter shadow under the curb
    p.rect(0, 51, 760, 2, 'rgba(0,0,0,0.25)');
    // front walk to the house door (house door at world x≈96), angled like the paving
    for (let y = 0; y < 20; y++) p.rect(86 + (20 - y) * 0.5, y, 18, 1, (y % 5) ? '#c8c0b0' : '#a8a090');
  });
  paint(scene, 'house', 124, 104, (p) => {
    // roof
    p.ctx.fillStyle = OUT;
    p.ctx.beginPath(); p.ctx.moveTo(-2, 44); p.ctx.lineTo(62, 2); p.ctx.lineTo(126, 44); p.ctx.fill();
    p.ctx.fillStyle = '#8a3a32';
    p.ctx.beginPath(); p.ctx.moveTo(2, 43); p.ctx.lineTo(62, 5); p.ctx.lineTo(122, 43); p.ctx.fill();
    for (let y = 12; y < 43; y += 5) p.rect(62 - (y - 5) * 1.6, y, (y - 5) * 3.2, 1, '#74302a');
    p.rect(84, 8, 10, 20, OUT); p.rect(85, 9, 8, 19, '#9a8070');
    // walls
    p.rect(7, 43, 110, 61, OUT);
    p.rect(8, 44, 108, 60, '#e8dcc0');
    for (let y = 47; y < 104; y += 4) p.rect(8, y, 108, 1, '#d4c6a6');
    // windows
    for (const wx of [18, 46]) {
      p.rect(wx - 1, 55, 22, 20, OUT); p.rect(wx, 56, 20, 18, '#f2ece0'); p.rect(wx + 2, 58, 16, 14, '#7aa8c8');
      p.rect(wx + 9, 58, 2, 14, '#f2ece0'); p.rect(wx + 2, 64, 16, 2, '#f2ece0');
      p.rect(wx - 3, 55, 2, 20, '#3a5a7a'); p.rect(wx + 21, 55, 2, 20, '#3a5a7a');
    }
    // door
    p.rect(79, 63, 20, 41, OUT); p.rect(80, 64, 18, 40, '#3a5a7a');
    p.rect(82, 67, 14, 14, '#4a6a8a'); p.rect(82, 85, 14, 16, '#4a6a8a'); p.rect(94, 86, 2, 2, '#e8c87a');
    p.rect(76, 60, 26, 3, '#f2ece0');
    p.circle(89, 56, 2, '#fff0b0');
  });
  // Round 5: the house seen at an angle: its right side wall and the roof plane recede up-right.
  paint(scene, 'house_angled', 150, 116, (p) => {
    const c = p.ctx;
    const poly = (pts: number[][], col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const q of pts.slice(1)) c.lineTo(q[0], q[1]); c.closePath(); c.fill(); };
    const oy = 12;
    poly([[62, 2 + oy], [126, 44 + oy], [150, 32 + oy], [86, -10 + oy]], OUT);
    poly([[62, 5 + oy], [122, 43 + oy], [146, 31 + oy], [86, -7 + oy]], '#74302a');
    for (let k = 1; k < 7; k++) { c.fillStyle = '#5e2620'; c.fillRect(62 + k * 8.6, 5 + oy + k * 5.4, 24, 1); }
    poly([[116, 43 + oy], [140, 31 + oy], [140, 92 + oy], [116, 104 + oy]], OUT);
    poly([[117, 44 + oy], [139, 33 + oy], [139, 91 + oy], [117, 103 + oy]], '#c2b496');
    for (let y = 50; y < 100; y += 4) { c.fillStyle = '#b0a284'; c.beginPath(); c.moveTo(117, y + oy); c.lineTo(139, y - 11 + oy); c.lineTo(139, y - 10 + oy); c.lineTo(117, y + 1 + oy); c.fill(); }
    poly([[124, 62 + oy], [134, 57 + oy], [134, 71 + oy], [124, 76 + oy]], '#5a7a98');
    c.drawImage(scene.textures.get('house').getSourceImage() as CanvasImageSource, 0, oy);
  });
  paint(scene, 'tree', 44, 70, (p) => {
    p.rect(19, 30, 6, 40, OUT); p.rect(20, 30, 4, 40, '#6a4a30'); p.rect(20, 30, 1, 40, '#7a5a3a'); p.rect(17, 67, 10, 3, OUT); p.rect(18, 67, 8, 2, '#6a4a30');
    const blobs: [number, number, number, string][] = [[22, 26, 18, OUT], [22, 26, 17, '#3e7a42'], [14, 30, 10, '#3e7a42'], [30, 30, 10, '#3e7a42'], [20, 20, 11, '#4e8e4e'], [16, 16, 6, '#62a25a'], [28, 24, 6, '#5a9a52']];
    for (const [x, y, rr, c] of blobs) p.circle(x, y, rr, c);
  });
  paint(scene, 'bush', 30, 18, (p) => {
    p.circle(8, 10, 7, OUT); p.circle(20, 10, 8, OUT);
    p.circle(8, 10, 6, '#3e7a42'); p.circle(20, 10, 7, '#4a8a4a'); p.circle(17, 7, 3, '#62a25a');
  });
  paint(scene, 'fence', 48, 18, (p) => {
    for (let x = 1; x < 48; x += 6) { p.rect(x, 2, 4, 16, OUT); p.rect(x + 1, 3, 2, 15, '#f2ece0'); p.px(x + 1, 2, '#f2ece0'); }
    p.rect(0, 7, 48, 2, '#d8d0c0'); p.rect(0, 13, 48, 2, '#d8d0c0');
  });
  paint(scene, 'mailbox', 10, 18, (p) => {
    p.rect(4, 7, 2, 11, '#5a4030');
    p.rect(0, 0, 10, 8, OUT); p.rect(1, 1, 8, 6, '#3a5a8a'); p.rect(8, 1, 1, 3, '#d84a3a');
  });
  paint(scene, 'busstop', 14, 48, (p) => {
    p.rect(6, 12, 2, 36, '#6a6a72'); p.rect(6, 12, 1, 36, '#8a8a92');
    p.rect(0, 0, 14, 13, OUT); p.rect(1, 1, 12, 11, '#2a6ac0'); p.rect(2, 2, 10, 9, '#3a7ad0');
    p.rect(4, 4, 6, 4, '#f2ece0'); p.rect(5, 5, 4, 2, '#2a6ac0');
  });
  paint(scene, 'bench', 28, 14, (p) => {
    box(p, 1, 1, 26, 4, '#8a5a32');
    box(p, 1, 6, 26, 3, '#9a6a3c');
    p.rect(3, 9, 2, 5, '#4a4a52'); p.rect(23, 9, 2, 5, '#4a4a52');
  });
  paint(scene, 'lamppost', 10, 64, (p) => {
    p.rect(4, 8, 2, 56, '#3a3a44');
    p.rect(1, 2, 8, 7, OUT); p.rect(2, 3, 6, 5, '#f8e8b0');
    p.rect(3, 0, 4, 2, '#3a3a44');
  });
  paint(scene, 'bus', 132, 58, (p) => {
    p.rect(2, 4, 128, 46, OUT);
    p.rect(3, 5, 126, 44, '#f2b630');
    p.rect(3, 5, 126, 2, '#ffd25a');
    p.rect(3, 34, 126, 3, '#1c1c24'); p.rect(3, 41, 126, 2, '#1c1c24');
    // windows
    for (let x = 8; x < 100; x += 15) { p.rect(x, 11, 12, 14, OUT); p.rect(x + 1, 12, 10, 12, '#7aa8c8'); p.rect(x + 1, 12, 10, 3, '#a8d0e8'); }
    // door (front, right side)
    p.rect(104, 10, 13, 32, OUT); p.rect(105, 11, 11, 30, '#7aa8c8'); p.rect(110, 11, 1, 30, OUT);
    // windshield
    p.rect(119, 10, 9, 18, OUT); p.rect(120, 11, 7, 16, '#a8d0e8');
    p.rect(124, 36, 6, 4, '#fff6c0');
    p.rect(0, 46, 6, 4, '#3a3a44');
    // wheels
    for (const wx of [24, 100]) { p.circle(wx, 50, 7, OUT); p.circle(wx, 50, 5, '#2a2a30'); p.circle(wx, 50, 2, '#9a9aa4'); }
    p.rect(10, 28, 60, 4, '#1c1c24');
  });
  paint(scene, 'hedge_fg', 240, 36, (p) => {
    for (let x = 0; x < 240; x += 14) {
      p.circle(x + 7, 22, 12, '#2e5a32');
      p.circle(x + 4, 18, 6, '#3e6e3e');
    }
    p.rect(0, 24, 240, 12, '#2e5a32');
  });

  // ---------- school clock ----------
  paint(scene, 'classwall', 320, 180, (p) => {
    p.rect(0, 0, 320, 180, '#c8d4b8');
    for (let y = 0; y < 180; y += 6) p.rect(0, y, 320, 1, '#bcc8ac');
    p.rect(0, 150, 320, 30, '#8a6a4a'); p.rect(0, 150, 320, 3, '#a8825a');
    // chalkboard
    p.rect(12, 92, 120, 56, OUT); p.rect(13, 93, 118, 54, '#7a5a3a'); p.rect(16, 96, 112, 48, '#2e4a3a');
    p.rect(22, 104, 40, 1, '#c8d0c8'); p.rect(22, 110, 60, 1, '#c8d0c8'); p.rect(22, 116, 30, 1, '#c8d0c8');
    p.rect(70, 124, 20, 1, '#c8d0c8'); p.rect(72, 126, 3, 1, '#c8d0c8');
    // window
    p.rect(228, 30, 70, 100, OUT); p.rect(229, 31, 68, 98, '#f2ece0'); p.grad(232, 34, 62, 92, [[0, '#a8d8ff'], [1, '#e8f4ff']]);
    p.rect(262, 34, 2, 92, '#f2ece0'); p.rect(232, 78, 62, 2, '#f2ece0');
    // desks silhouettes
    for (let x = 150; x < 320; x += 48) { p.rect(x, 156, 36, 6, '#6a4a30'); p.rect(x + 2, 162, 3, 18, '#4a3020'); p.rect(x + 31, 162, 3, 18, '#4a3020'); }
  });
  paint(scene, 'clockface', 74, 74, (p) => {
    p.circle(37, 37, 36, OUT);
    p.circle(37, 37, 35, '#3a3a44');
    p.circle(37, 37, 32, '#fbf8ee');
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const big = i % 5 === 0;
      const r0 = big ? 25 : 28;
      for (let r = r0; r <= 30; r++) p.px(37 + Math.sin(a) * r, 37 - Math.cos(a) * r, big ? '#2a2a34' : '#9a9aa4');
    }
  });
  paint(scene, 'hand_hour', 4, 22, (p) => { p.rect(0, 0, 4, 22, '#1c1c24'); p.rect(1, 0, 2, 2, '#1c1c24'); });
  paint(scene, 'hand_min', 3, 30, (p) => { p.rect(0, 0, 3, 30, '#1c1c24'); });
  paint(scene, 'hand_sec', 1, 30, (p) => { p.rect(0, 0, 1, 30, '#d83a3a'); });

  // ---------- the book ----------
  paint(scene, 'desk_top', 320, 180, (p) => {
    planks(p, 0, 0, 320, 180, '#6a4426', '#62401f', 3);
    p.ctx.fillStyle = 'rgba(0,0,0,0.25)';
    p.ctx.fillRect(0, 0, 320, 180);
  });
  paint(scene, 'book_cover', 80, 104, (p) => {
    p.rect(0, 0, 80, 104, OUT);
    p.rect(1, 1, 78, 102, '#1e2e66');
    p.rect(3, 3, 74, 98, '#2a4aa0');
    p.rect(1, 1, 6, 102, '#1a2858');
    // gold frame
    p.rect(11, 8, 62, 1, '#f0c95a'); p.rect(11, 95, 62, 1, '#f0c95a');
    p.rect(11, 8, 1, 88, '#f0c95a'); p.rect(72, 8, 1, 88, '#f0c95a');
    p.rect(14, 11, 56, 1, '#c8a040'); p.rect(14, 92, 56, 1, '#c8a040');
    // sword emblem
    p.rect(41, 34, 2, 40, '#e8e8f0'); p.rect(41, 34, 1, 40, '#ffffff');
    p.rect(35, 64, 14, 3, '#f0c95a'); p.rect(40, 67, 4, 8, '#7a4a2a'); p.circle(42, 77, 2, '#f0c95a');
    p.px(42, 32, '#e8e8f0'); p.px(42, 33, '#e8e8f0');
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.px(42 + Math.cos(a) * 14, 54 + Math.sin(a) * 14, '#f0c95a'); }
  });
  paint(scene, 'book_open', 150, 100, (p) => {
    p.rect(0, 4, 150, 96, OUT);
    p.rect(1, 5, 148, 94, '#1e2e66');
    p.rect(4, 2, 70, 92, OUT); p.rect(76, 2, 70, 92, OUT);
    p.rect(5, 3, 69, 90, '#f3ead2'); p.rect(76, 3, 69, 90, '#f3ead2');
    p.rect(70, 3, 4, 90, '#d8cca8'); p.rect(76, 3, 4, 90, '#d8cca8');
    for (let y = 14; y < 86; y += 5) { p.rect(12, y, 52 - ((y * 7) % 12), 1, '#b8ac90'); p.rect(86, y, 50 - ((y * 5) % 14), 1, '#b8ac90'); }
  });
  paint(scene, 'page', 69, 90, (p) => {
    p.rect(0, 0, 69, 90, '#efe4c8');
    p.rect(0, 0, 1, 90, '#c8bc98');
    for (let y = 10; y < 84; y += 5) p.rect(8, y, 50 - ((y * 3) % 10), 1, '#c0b498');
  });

  // ---------- chapter 2: the hole ----------
  paint(scene, 'hole_bg', 320, 180, (p) => {
    const r = rng(77);
    p.rect(0, 0, 320, 180, '#120c0c');
    for (let i = 0; i < 2600; i++) {
      const x = r() * 320, y = r() * 180;
      p.rect(x, y, 2, 2, ['#1c1412', '#241a16', '#161010', '#2a1e18'][Math.floor(r() * 4)]);
    }
    // floor ellipse
    p.ctx.fillStyle = '#2e221a';
    p.ctx.beginPath(); p.ctx.ellipse(160, 128, 110, 36, 0, 0, Math.PI * 2); p.ctx.fill();
    for (let i = 0; i < 900; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      p.px(160 + Math.cos(a) * 108 * d, 128 + Math.sin(a) * 34 * d, ['#3a2c22', '#261c16', '#44342a'][Math.floor(r() * 3)]);
    }
    // stones
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2;
      const x = 160 + Math.cos(a) * 100, y = 128 + Math.sin(a) * 30;
      p.circle(x, y, 2 + Math.floor(r() * 3), '#3a3430'); p.px(x - 1, y - 1, '#5a5048');
    }
    // roots
    for (let i = 0; i < 9; i++) {
      let x = 30 + r() * 260, y = 0;
      const len = 30 + r() * 60;
      for (let j = 0; j < len; j++) { p.px(x, y, '#3a2a1e'); p.px(x + 1, y, '#2a1e16'); y++; x += (r() - 0.5) * 1.6; }
    }
  });
  paint(scene, 'shelf_old', 44, 62, (p) => {
    box(p, 1, 1, 42, 60, '#5a3a22');
    p.rect(1, 1, 42, 4, '#6a4a2a');
    const r = rng(5);
    const spines = ['#6a2a2a', '#2a4a3a', '#8a7040', '#3a3060', '#5a2a4a', '#2a3a6a'];
    [6, 24, 42].forEach((sy, i) => {
      p.rect(4, sy, 36, 14, '#2a1a10');
      let x = 5;
      while (x < 38) {
        const w = 3 + Math.floor(r() * 2), h = 9 + Math.floor(r() * 5);
        if (!(i === 1 && x >= 18 && x <= 24)) { p.rect(x, sy + 14 - h, w, h, spines[Math.floor(r() * spines.length)]); p.px(x + 1, sy + 16 - h, '#c8a050'); }
        x += w;
      }
      p.rect(4, sy + 14, 36, 2, '#6a4a2a');
    });
  });
  paint(scene, 'book_small', 12, 16, (p) => {
    p.rect(0, 0, 12, 16, OUT); p.rect(1, 1, 10, 14, '#2a4aa0'); p.rect(1, 1, 2, 14, '#1a2858');
    p.rect(4, 3, 6, 1, '#f0c95a'); p.rect(6, 5, 2, 7, '#e8e8f0'); p.rect(5, 9, 4, 1, '#f0c95a');
  });
  paint(scene, 'book_small_open', 28, 12, (p) => {
    p.rect(0, 2, 28, 10, OUT); p.rect(1, 3, 26, 8, '#2a4aa0');
    p.rect(2, 1, 12, 9, OUT); p.rect(14, 1, 12, 9, OUT);
    p.rect(3, 2, 11, 7, '#f3ead2'); p.rect(14, 2, 11, 7, '#f3ead2'); p.rect(13, 2, 2, 7, '#d8cca8');
  });
}
