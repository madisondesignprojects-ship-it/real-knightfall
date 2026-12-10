/**
 * Recorded audio (round 4). All files are CC0; sources and licences are listed in
 * audio-licenses/LICENSES.md. Each recorded effect falls back to the synthesized kit
 * in audio.ts while it is still loading or if it fails to load.
 */
let ctx: AudioContext | null = null;
const buffers = new Map<string, AudioBuffer>();
const FILES: Record<string, string> = {
  swing: 'swing', swing2: 'swing2', swing3: 'swing3',
  hit: 'metal-small1', hit2: 'metal-small2',
  coin: 'coin', coin2: 'coin2',
  draw: 'sword-unsheathe', cloth: 'cloth',
  music: 'medieval_theme',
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
    g.gain.value = vol;
    s.connect(g).connect(c.destination);
    s.start();
    return true;
  },
  pick(keys: string[], vol = 0.6) {
    return this.play(keys[Math.floor(Math.random() * keys.length)], vol, 0.95 + Math.random() * 0.1);
  },
};

// ---------- background music ----------
let music: AudioBufferSourceNode | null = null;
let musicGain: GainNode | null = null;
let wanted = false;
let retry: number | null = null;

export const Music = {
  get muted() {
    try { return localStorage.getItem('knightfall.music') === 'off'; } catch { return false; }
  },
  toggle() {
    const off = !this.muted;
    try { localStorage.setItem('knightfall.music', off ? 'off' : 'on'); } catch { /* ignore */ }
    if (off) this.stop(); else if (wanted) this.start();
    return !off;
  },
  start() {
    wanted = true;
    const c = ensure();
    if (!c || music || this.muted) return;
    const b = buffers.get('music');
    if (!b) { if (retry === null) retry = window.setTimeout(() => { retry = null; if (wanted) this.start(); }, 1500); return; }
    music = c.createBufferSource();
    music.buffer = b;
    music.loop = true;
    musicGain = c.createGain();
    musicGain.gain.setValueAtTime(0.0001, c.currentTime);
    musicGain.gain.exponentialRampToValueAtTime(0.32, c.currentTime + 3);
    music.connect(musicGain).connect(c.destination);
    music.start();
  },
  stop() {
    wanted = false;
    const c = ctx, m = music, g = musicGain;
    music = null; musicGain = null;
    if (!c || !m || !g) return;
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.2);
    window.setTimeout(() => { try { m.stop(); } catch { /* already stopped */ } }, 1300);
  },
};
