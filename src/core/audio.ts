/** Tiny synthesized sound kit (no audio files, no licences to worry about). */
import { Settings } from './settings';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

export function unlockAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.5 * Settings.sfxVol() / 0.64;
    Settings.onChange(() => { if (master) master.gain.value = 0.5 * Settings.sfxVol() / 0.64; });
    master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.15, when = 0, slideTo?: number) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur: number, vol = 0.2, filterFreq = 1200, when = 0, type: BiquadFilterType = 'lowpass') {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + when;
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

let alarmTimer: number | null = null;
let drone: { o: OscillatorNode[]; g: GainNode } | null = null;

export const Sfx = {
  blip: () => tone(660 + Math.random() * 60, 0.03, 'square', 0.03),
  select: () => tone(520, 0.06, 'square', 0.06),
  confirm: () => {
    tone(523, 0.08, 'triangle', 0.12);
    tone(784, 0.14, 'triangle', 0.12, 0.07);
  },
  deny: () => tone(180, 0.15, 'square', 0.08, 0, 120),
  step: () => noise(0.05, 0.05, 700),
  thud: () => {
    tone(90, 0.25, 'sine', 0.35, 0, 40);
    noise(0.2, 0.15, 400);
  },
  page: () => noise(0.12, 0.12, 3000, 0, 'highpass'),
  whoosh: () => noise(0.6, 0.18, 900, 0, 'bandpass'),
  chew: () => {
    noise(0.06, 0.1, 1500);
    noise(0.06, 0.1, 1500, 0.15);
    noise(0.06, 0.1, 1500, 0.3);
  },
  door: () => {
    noise(0.15, 0.15, 500);
    tone(140, 0.12, 'triangle', 0.1);
  },
  bell: () => {
    for (let i = 0; i < 6; i++) tone(1320, 0.08, 'square', 0.06, i * 0.1);
  },
  chime: () => {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.9, 'sine', 0.08, i * 0.12));
  },
  shimmer: () => {
    for (let i = 0; i < 8; i++) tone(1200 + Math.random() * 1400, 0.4, 'sine', 0.03, i * 0.06);
  },
  bus: () => {
    tone(70, 1.6, 'sawtooth', 0.06, 0, 55);
    noise(1.6, 0.06, 300);
  },
  hiss: () => noise(0.5, 0.12, 4000, 0, 'highpass'),
  tick: () => tone(1800, 0.015, 'square', 0.03),
  alarmStart() {
    if (alarmTimer !== null) return;
    const beep = () => {
      tone(1046, 0.08, 'square', 0.07);
      tone(1046, 0.08, 'square', 0.07, 0.14);
    };
    beep();
    alarmTimer = window.setInterval(beep, 700);
  },
  alarmStop() {
    if (alarmTimer !== null) window.clearInterval(alarmTimer);
    alarmTimer = null;
  },
  droneStart(base = 55) {
    if (!ctx || !master || drone) return;
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 3);
    g.connect(master);
    const o = [base, base * 1.5, base * 2.01].map((f) => {
      const osc = ctx!.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      osc.connect(g);
      osc.start();
      return osc;
    });
    drone = { o, g };
  },
  droneStop() {
    if (!ctx || !drone) return;
    const d = drone;
    drone = null;
    d.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    window.setTimeout(() => d.o.forEach((o) => o.stop()), 1600);
  },
};
