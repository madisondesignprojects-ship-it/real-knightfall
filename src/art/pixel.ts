import Phaser from 'phaser';

export type Px = string | null;

export function hex(n: number) {
  return '#' + n.toString(16).padStart(6, '0');
}

/** Lighten (amt>0) or darken (amt<0) a #rrggbb colour. */
export function shade(c: string, amt: number): string {
  const n = parseInt(c.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))));
  r = f(r); g = f(g); b = f(b);
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

/** Seeded random so generated art is identical every load. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface Painter {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  px(x: number, y: number, c: string): void;
  rect(x: number, y: number, w: number, h: number, c: string): void;
  line(x0: number, y0: number, x1: number, y1: number, c: string): void;
  circle(cx: number, cy: number, r: number, c: string): void;
  grad(x: number, y: number, w: number, h: number, stops: [number, string][], vertical?: boolean): void;
}

/** Draw a texture with nearest-pixel helpers and register it with Phaser. */
export function paint(scene: Phaser.Scene, key: string, w: number, h: number, fn: (p: Painter) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h)!;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  const p: Painter = {
    ctx, w, h,
    px(x, y, c) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    },
    rect(x, y, ww, hh, c) {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh));
    },
    line(x0, y0, x1, y1, c) {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++) p.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    },
    circle(cx, cy, r, c) {
      for (let y = -r; y <= r; y++)
        for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) p.px(cx + x, cy + y, c);
    },
    grad(x, y, ww, hh, stops, vertical = true) {
      const g = vertical ? ctx.createLinearGradient(0, y, 0, y + hh) : ctx.createLinearGradient(x, 0, x + ww, 0);
      stops.forEach(([o, c]) => g.addColorStop(o, c));
      ctx.fillStyle = g;
      ctx.fillRect(x, y, ww, hh);
    },
  };
  fn(p);
  tex.refresh();
  return tex;
}

/** Soft radial light used with ADD blending for glows, lamps and shafts. */
export function radial(scene: Phaser.Scene, key: string, size: number, inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, size, size)!;
  const ctx = tex.getContext();
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, inner.replace(/[\d.]+\)$/, '0.45)'));
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  tex.refresh();
}

/** Paint a grid of colours and wrap it in a dark 1px outline. */
export function stampGrid(p: Painter, grid: Px[][], ox: number, oy: number, outline: string | null = '#1a1220') {
  const h = grid.length, w = grid[0].length;
  if (outline) {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (grid[y][x]) continue;
        const n = (grid[y - 1]?.[x]) || (grid[y + 1]?.[x]) || grid[y][x - 1] || grid[y][x + 1];
        if (n) p.px(ox + x, oy + y, outline);
      }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (grid[y][x]) p.px(ox + x, oy + y, grid[y][x]!);
}
