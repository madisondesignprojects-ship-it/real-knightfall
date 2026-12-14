import Phaser from 'phaser';
import { GAME_H, GAME_W } from './constants';

/**
 * Round 6 crisp rendering: the game is laid out at 960x540 but drawn at RS x that size
 * (RS = 1-2, picked from the screen and pixel ratio). Every camera is zoomed by RS and every
 * text is rendered at RS resolution, so large lettering is sharp instead of upscaled.
 */
const fit = Math.min(window.innerWidth / GAME_W, window.innerHeight / GAME_H) * (window.devicePixelRatio || 1);
export const RS = new URLSearchParams(location.search).get('fx') === 'low' ? 1 : Math.max(1, Math.min(2, Math.ceil(fit - 0.15)));

type Cam = Phaser.Cameras.Scene2D.Camera & { _lz?: number };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = Phaser.Cameras.Scene2D.Camera.prototype as any;
if (RS > 1) {
  const setZoom = proto.setZoom;
  proto.setZoom = function (this: Cam, x = 1, y?: number) { this._lz = x; return setZoom.call(this, x * RS, (y ?? x) * RS) as Cam; };
  const zoomTo = proto.zoomTo;
  proto.zoomTo = function (this: Cam, z: number, ...rest: unknown[]) { this._lz = z; return zoomTo.call(this, z * RS, ...rest) as Cam; };
  const textFactory = Phaser.GameObjects.GameObjectFactory.prototype.text;
  Phaser.GameObjects.GameObjectFactory.prototype.text = function (this: Phaser.GameObjects.GameObjectFactory, ...a: Parameters<typeof textFactory>) {
    return textFactory.apply(this, a).setResolution(RS);
  };
}

/** After a scene's create(): screen-space scenes (zoom 1) get top-left zoom so layouts stay put. */
export function fixCamera(scene: Phaser.Scene) {
  if (RS === 1) return;
  const cam = scene.cameras.main as Cam;
  if (!cam._lz || cam._lz === 1) { cam.setOrigin(0, 0); cam.setZoom(1); cam._lz = 1; }
}

export function installDisplay(game: Phaser.Game) {
  // every frame, give any running screen-space scene its top-left zoom (cheap: a flag per camera)
  game.events.on(Phaser.Core.Events.PRE_STEP, () => {
    if (RS === 1) return;
    for (const s of game.scene.getScenes(true)) {
      const cam = s.cameras?.main as (Cam & { _fx?: boolean }) | undefined;
      if (!cam || cam._fx) continue;
      cam._fx = true;
      fixCamera(s);
    }
  });
  const smooth = () => {
    const c = game.canvas; if (!c) return;
    const shown = c.getBoundingClientRect().width * (window.devicePixelRatio || 1);
    c.style.imageRendering = shown < c.width - 1 ? 'auto' : 'pixelated';
  };
  game.scale.on(Phaser.Scale.Events.RESIZE, smooth);
  window.addEventListener('resize', () => setTimeout(smooth, 50));
  setTimeout(smooth, 500);
  // Round 10 (Jacob): F is not bound to fullscreen; in fullscreen, Esc goes to the game (Chromium/Edge keyboard lock)
  game.scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, () => { const kb = (navigator as unknown as { keyboard?: { lock?: (k: string[]) => Promise<void> } }).keyboard;
    const w = window as unknown as { __kfLock?: string };
    if (!kb?.lock) w.__kfLock = 'unsupported'; else kb.lock(['Escape']).then(() => { w.__kfLock = 'locked'; }, (e) => { w.__kfLock = `error: ${e}`; }); });
  game.scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, () => { (navigator as unknown as { keyboard?: { unlock?: () => void } }).keyboard?.unlock?.(); });
}

export function toggleFullscreen(game: Phaser.Game) {
  if (game.scale.isFullscreen) game.scale.stopFullscreen(); else game.scale.startFullscreen();
}
