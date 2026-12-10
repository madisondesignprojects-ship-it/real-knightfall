import Phaser from 'phaser';

export type Mood = 'morning' | 'afternoon' | 'evening' | 'hole' | 'book' | 'neutral';

const GRADES: Record<Mood, number[]> = {
  morning: [1.05, 0.02, 0, 0, 6, 0, 1.0, 0, 0, 4, 0, 0, 0.92, 0, 2, 0, 0, 0, 1, 0],
  afternoon: [1.12, 0.04, 0, 0, 10, 0, 1.0, 0, 0, 2, 0, 0, 0.8, 0, -4, 0, 0, 0, 1, 0],
  evening: [1.0, 0, 0, 0, 2, 0, 0.94, 0.02, 0, 0, 0, 0.04, 1.02, 0, 6, 0, 0, 0, 1, 0],
  hole: [1.08, 0.02, 0, 0, 2, 0, 1.0, 0, 0, 0, 0, 0, 0.86, 0, 0, 0, 0, 0, 1, 0],
  book: [1.1, 0.02, 0, 0, 6, 0, 1.0, 0, 0, 2, 0, 0, 0.84, 0, 0, 0, 0, 0, 1, 0],
  neutral: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
};

/**
 * Quality: 'high' runs the full HD-2D stack. 'low' keeps the colour grade and
 * vignette but drops blur/bloom. Low is picked automatically on slow devices,
 * or forced with ?fx=low in the URL.
 */
export const Quality = {
  low: typeof location !== 'undefined' && /[?&]fx=low/.test(location.search),
};

export function isWebGL(scene: Phaser.Scene) {
  return scene.game.renderer.type === Phaser.WEBGL;
}

/**
 * HD-2D camera stack: warm colour grade, soft bloom on bright pixels,
 * tilt-shift depth of field at the top and bottom of frame, vignette.
 */
export function grade(scene: Phaser.Scene, mood: Mood, opts: { tilt?: number; bloom?: number; vignette?: number } = {}) {
  const cam = scene.cameras.main;
  if (!isWebGL(scene) || !cam.postFX) return;
  cam.postFX.clear();
  const cm = cam.postFX.addColorMatrix();
  cm.set(GRADES[mood]);
  if (Quality.low) {
    cam.postFX.addVignette(0.5, 0.5, 0.82, opts.vignette ?? 0.34);
    return;
  }
  if (opts.tilt !== 0) cam.postFX.addTiltShift(0.5, 1.6, 0.12, 0.6, 0.6, opts.tilt ?? 0.55);
  cam.postFX.addBloom(0xffffff, 1, 1, 1, opts.bloom ?? 0.32, 4);
  cam.postFX.addVignette(0.5, 0.5, 0.82, opts.vignette ?? 0.34);
}

/** Depth-of-field blur for a parallax layer. */
export function soften(obj: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite | Phaser.GameObjects.Sprite, strength = 1) {
  if (!obj.preFX || Quality.low) return;
  obj.preFX.addBlur(0, 1, 1, strength, 0xffffff, 4);
}

/** Multiply-blended tint over the whole world: sets the room's ambient light. */
export function ambient(scene: Phaser.Scene, w: number, h: number, color: number, alpha = 1) {
  const r = scene.add.rectangle(-40, -40, w + 80, h + 80, color, alpha).setOrigin(0).setDepth(9000);
  r.setBlendMode(Phaser.BlendModes.MULTIPLY);
  return r;
}

/** Additive glow sprite. Pass flicker for lamps / embers. */
export function light(scene: Phaser.Scene, x: number, y: number, scale: number, color: number, alpha = 0.6, flicker = 0) {
  const g = scene.add.image(x, y, 'glow').setScale(scale).setTint(color).setAlpha(alpha).setDepth(9001);
  g.setBlendMode(Phaser.BlendModes.ADD);
  if (flicker > 0) {
    scene.tweens.add({ targets: g, alpha: alpha * (1 - flicker), scale: scale * 0.97, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  }
  return g;
}

/** Floating dust motes inside an area (sunbeams, the hole's shaft). */
export function dust(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color = 0xfff2d0, qty = 1, depth = 9002) {
  const e = scene.add.particles(0, 0, 'dot', {
    x: { min: x, max: x + w },
    y: { min: y, max: y + h },
    lifespan: { min: 3000, max: 6000 },
    speedX: { min: -3, max: 3 },
    speedY: { min: -2, max: 4 },
    scale: { min: 1, max: 1.6 },
    alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) * 0.8 },
    tint: color,
    frequency: 220 / qty,
    blendMode: 'ADD',
  });
  e.setDepth(depth);
  return e;
}

export function embers(scene: Phaser.Scene, x: number, y: number, w: number, color = 0xffb050) {
  const e = scene.add.particles(0, 0, 'mote', {
    x: { min: x, max: x + w },
    y,
    lifespan: { min: 1500, max: 3200 },
    speedY: { min: -30, max: -12 },
    speedX: { min: -6, max: 6 },
    scale: { start: 1, end: 0.2 },
    alpha: { start: 0.9, end: 0 },
    tint: color,
    frequency: 90,
    blendMode: 'ADD',
  });
  e.setDepth(9003);
  return e;
}

/** Drop to low quality if the frame rate stays poor, then re-grade live cameras. */
export function watchPerformance(game: Phaser.Game) {
  let slow = 0;
  window.setInterval(() => {
    if (Quality.low || document.hidden || /[?&]fx=high/.test(location.search)) return;
    slow = game.loop.actualFps < 26 ? slow + 1 : 0;
    if (slow >= 4) {
      Quality.low = true;
      for (const s of game.scene.getScenes(true)) {
        const cam = s.cameras?.main;
        if (!cam?.postFX) continue;
        const fx = cam.postFX.list.slice();
        cam.postFX.clear();
        for (const f of fx) if (f instanceof Phaser.FX.ColorMatrix || f instanceof Phaser.FX.Vignette) cam.postFX.add(f);
        s.children.list.forEach((o) => (o as Phaser.GameObjects.Image).preFX?.clear());
      }
    }
  }, 1000);
}

/**
 * Place a parallax layer so it appears at world (wx, wy) when the camera's
 * view starts at the world origin (cameras are zoomed around their centre).
 */
export function parallax<T extends Phaser.GameObjects.Components.Transform & Phaser.GameObjects.Components.ScrollFactor>(obj: T, f: number, wx: number, wy: number, cam: Phaser.Cameras.Scene2D.Camera) {
  const sx = -(cam.width - cam.width / cam.zoom) / 2;
  const sy = -(cam.height - cam.height / cam.zoom) / 2;
  obj.setScrollFactor(f);
  obj.setPosition(wx - sx * (1 - f), wy - sy * (1 - f));
  return obj;
}
