/** Round 6: player settings (volumes 0-1), saved in localStorage and shared by the title and pause menus. */
export interface SettingsData { master: number; music: number; sfx: number; /** Round 13: screen shake 0 off, 0.5 low, 1 normal */ shake: number }
const KEY = 'knightfall.settings';
const listeners: (() => void)[] = [];
let data: SettingsData = { master: 0.8, music: 0.7, sfx: 0.8, shake: 1 };
try {
  const raw = localStorage.getItem(KEY);
  if (raw) data = { ...data, ...JSON.parse(raw) };
  else if (localStorage.getItem('knightfall.music') === 'off') data.music = 0;
} catch { /* private mode */ }

export const Settings = {
  get: () => data,
  set(k: keyof SettingsData, v: number) {
    data[k] = Math.round(Math.max(0, Math.min(1, v)) * 10) / 10;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* ignore */ }
    listeners.forEach((f) => f());
  },
  onChange(f: () => void) { listeners.push(f); },
  musicVol: () => data.master * data.music,
  sfxVol: () => data.master * data.sfx,
};
