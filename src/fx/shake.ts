import Phaser from 'phaser';
import { Settings } from '../core/settings';

/**
 * Round 13: every camera shake goes through here. Jacob found battle shake far too heavy (Heavy Blow
 * nearly broke the game), so "Normal" is now about 30% of the old strength, "Low" about 15%, and
 * "Off" is off. Shakes are short, and the camera is always put back where it was afterwards.
 */
export const SHAKE_LEVELS = ['Off', 'Low', 'Normal'] as const;
export function shakeLabel() { return SHAKE_LEVELS[Math.round((Settings.get().shake ?? 1) * 2)] ?? 'Normal'; }

export function shake(scene: Phaser.Scene, ms: number, intensity: number) {
  const lvl = Settings.get().shake ?? 1;
  const k = lvl >= 1 ? 0.3 : lvl > 0 ? 0.15 : 0;
  const cam = scene.cameras?.main;
  if (!cam || k === 0) return;
  const dur = Math.min(ms, 180) * 0.75;
  cam.shake(dur, intensity * k, true);
  scene.time.delayedCall(dur + 40, () => { try { cam.shakeEffect.reset(); } catch { /* scene gone */ } });
}
