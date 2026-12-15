import Phaser from 'phaser';
import { Save } from './save';
import { type Entry } from './lore';

const KEY = 'knightfall.codex.showall';
let showAll = false;
try {
  showAll = new URLSearchParams(location.search).get('codex') === 'all' || localStorage.getItem(KEY) === '1';
} catch { /* private mode */ }

/** Codex unlock state. Unlocks are derived from save data, so there is nothing extra to save. */
export const CodexState = {
  /** "Show all" review mode: every entry readable, for design review. Persisted, or forced with ?codex=all. */
  get showAll() { return showAll; },
  toggle() {
    showAll = !showAll;
    try { localStorage.setItem(KEY, showAll ? '1' : '0'); } catch { /* ignore */ }
    return showAll;
  },
  isUnlocked(e: Entry): boolean {
    if (e.unlock === 'always') return true;
    const hero = Save.data.hero;
    if (e.unlock === 'ch1') return Save.exists() || !!hero;
    if (e.unlock === 'hero') return !!hero;
    if (e.unlock.startsWith('flag:')) return Save.flag(e.unlock.slice(5));
    if (e.unlock.startsWith('own:')) return hero?.house === e.unlock.slice(4);
    return false; // 'story': needs a beat that is not built / defined yet
  },
  /** Readable right now (unlocked or in show-all mode). */
  readable(e: Entry): boolean { return showAll || this.isUnlocked(e); },
};

/** Pause `from`, open an overlay scene on top, and resume `from` when it closes. */
export function openOverlay(from: Phaser.Scene, key: 'Sheet' | 'Codex' | 'Pause' | 'Bag' | 'Settings' | 'Shop', data: Record<string, unknown> = {}) {
  from.scene.pause();
  from.scene.launch(key, { from: from.scene.key, ...data });
  from.scene.bringToTop(key);
}
