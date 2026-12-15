/**
 * Recorded audio (round 4). All files are CC0; sources and licences are listed in
 * audio-licenses/LICENSES.md. Each recorded effect falls back to the synthesized kit
 * in audio.ts while it is still loading or if it fails to load.
 */
import { Settings } from './settings';
let ctx: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();
const FILES: Record<string, string> = {
  swing: 'swing', swing2: 'swing2', swing3: 'swing3',
  hit: 'metal-small1', hit2: 'metal-small2',
  coin: 'coin', coin2: 'coin2',
  draw: 'sword-unsheathe', cloth: 'cloth',
};
let started = false;

function ensure(): AudioContext | null {
  if (!ctx) {
    try { ctx = new AudioContext(); } catch { return null; }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  if (!started) {
    started = true;
    for (const [k, f] of Object.entries(FILES)) {
      fetch(`audio/${f}.ogg`).then((r) => r.arrayBuffer()).then((a) => ctx!.decodeAudioData(a)).then((b) => buffers.set(k, b)).catch(() => undefined);
    }
  }
  return ctx;
}

export const Recorded = {
  /** Play a recorded effect; returns false if it isn't loaded (caller plays the synth fallback). */
  play(key: string, vol = 0.6, rate = 1): boolean {
    const c = ensure();
    const b = buffers.get(key);
    if (!c || !b) return false;
    const s = c.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = vol * Settings.sfxVol() / 0.64;
    s.connect(g).connect(c.destination);
    s.start();
    return true;
  },
  pick(keys: string[], vol = 0.6) {
    return this.play(keys[Math.floor(Math.random() * keys.length)], vol, 0.95 + Math.random() * 0.1);
  },
};

// ---------- background music (Round 6) ----------
/**
 * Per-area playlists of CC0 tracks (credits in audio-licenses/LICENSES.md). Each track plays
 * once, then there is a stretch of silence (20-45 s) before a different track, so no single
 * loop wears thin. Changing area crossfades. Volume comes from Settings.
 */
export type Area = 'title' | 'home' | 'book' | 'homeland' | 'battle' | 'prison' | 'tourney' | 'capital' | 'map' | `land_${'baylor' | 'sisaliss' | 'walton' | 'embera' | 'mithius' | 'chosen'}`;
const AREAS: Record<Area, { tracks: string[]; loop?: boolean; gap?: [number, number] }> = {
  title: { tracks: ['m_egypt'] },
  home: { tracks: ['m_town'], gap: [25, 50] },
  book: { tracks: ['m_egypt', 'm_dungeon'] },
  homeland: { tracks: ['m_caravan', 'm_hyoshi', 'm_undesert', 'm_negev_desert', 'medieval_theme'] },
  battle: { tracks: ['m_negev_fight'], loop: true },
  prison: { tracks: ['m_dungeon'], gap: [10, 20] },
  tourney: { tracks: ['m_inn'], loop: true },
  // Round 9: each land has its own playlist, plus the capitals and the world map
  capital: { tracks: ['m_town', 'm_inn', 'medieval_theme'], gap: [15, 30] },
  map: { tracks: ['medieval_theme', 'm_egypt'], gap: [10, 20] },
  // Round 13: Baylor is a folk tavern now (fiddle, flute, hand drum), no desert percussion or oud
  land_baylor: { tracks: ['m_minstrel', 'm_feast', 'm_inn'], gap: [12, 25] },
  land_sisaliss: { tracks: ['m_hyoshi', 'm_undesert', 'm_caravan'] },
  land_walton: { tracks: ['m_town', 'medieval_theme', 'm_inn'] },
  land_embera: { tracks: ['medieval_theme', 'm_dungeon', 'm_hyoshi'] },
  land_mithius: { tracks: ['m_dungeon', 'm_egypt'] },
  land_chosen: { tracks: ['m_egypt', 'm_undesert', 'm_hyoshi'] },
};
const BASE_VOL = 0.42;
let cur: { src: AudioBufferSourceNode; gain: GainNode; key: string } | null = null;
let area: Area | null = null;
let last = '';
let timer: number | null = null;
const loading = new Map<string, Promise<AudioBuffer | null>>();

function load(key: string): Promise<AudioBuffer | null> {
  const c = ensure();
  if (!c) return Promise.resolve(null);
  if (buffers.has(key)) return Promise.resolve(buffers.get(key)!);
  if (!loading.has(key)) loading.set(key, fetch(`audio/${key}.ogg`).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).then((b) => { buffers.set(key, b); return b; }).catch(() => null));
  return loading.get(key)!;
}
function fadeOut(secs = 1.5) {
  const c = ctx, m = cur;
  cur = null;
  if (!c || !m) return;
  m.gain.gain.cancelScheduledValues(c.currentTime);
  m.gain.gain.setValueAtTime(Math.max(0.0001, m.gain.gain.value), c.currentTime);
  m.gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + secs);
  window.setTimeout(() => { try { m.src.stop(); } catch { /* stopped */ } }, secs * 1000 + 100);
}
function clearTimer() { if (timer !== null) { clearTimeout(timer); timer = null; } }

async function playNext(a: Area) {
  clearTimer();
  const def = AREAS[a];
  const pool = def.tracks.length > 1 ? def.tracks.filter((t) => t !== last) : def.tracks;
  const key = pool[Math.floor(Math.random() * pool.length)];
  const b = await load(key);
  const c = ctx;
  if (!b || !c || area !== a) return;
  fadeOut(2.5);
  const src = c.createBufferSource();
  src.buffer = b; src.loop = !!def.loop;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, BASE_VOL * Settings.musicVol()), c.currentTime + 3);
  src.connect(gain).connect(c.destination);
  src.start();
  cur = { src, gain, key }; last = key;
  if (!def.loop) {
    const [g0, g1] = def.gap ?? [20, 45];
    src.onended = () => { if (cur?.src !== src) return; cur = null; timer = window.setTimeout(() => { if (area === a) void playNext(a); }, (g0 + Math.random() * (g1 - g0)) * 1000); };
  }
}

Settings.onChange(() => { if (cur && ctx) cur.gain.gain.setTargetAtTime(Math.max(0.0001, BASE_VOL * Settings.musicVol()), ctx.currentTime, 0.1); });

export const Music = {
  get muted() { return Settings.get().music === 0; },
  toggle() { Settings.set('music', this.muted ? 0.7 : 0); if (this.muted) fadeOut(0.6); else if (area) { const a = area; area = null; this.area(a); } return !this.muted; },
  /** Switch to an area's playlist (no-op if already playing it). */
  area(a: Area) {
    if (area === a && (cur || timer !== null)) return;
    area = a;
    if (!ensure()) return;
    void playNext(a);
  },
  /** Back-compat: the homeland playlist. */
  start() { this.area('homeland'); },
  stop() { area = null; clearTimer(); fadeOut(1.2); },
};
