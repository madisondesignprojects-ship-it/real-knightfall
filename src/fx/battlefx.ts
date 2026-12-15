import { shake } from './shake';
import Phaser from 'phaser';
import type { HouseId } from '../core/houses';
import { Sfx } from '../core/audio';

/**
 * Round 11 (G3): cinematic effects for house skills, consumables and bow shots.
 * Screen-space only (no camera zoom: the battle camera is fixed). Each returns when the
 * main beat lands, so the damage numbers pop at the right moment.
 */
type P = { x: number; y: number };
const wait = (s: Phaser.Scene, ms: number) => new Promise<void>((r) => s.time.delayedCall(ms, r));
function burst(s: Phaser.Scene, x: number, y: number, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, n: number, life = 1400) {
  // Round 11: bigger motes read better at full-screen sizes
  const sc = cfg.scale as { start?: number; end?: number } | undefined;
  const scale = sc && typeof sc === 'object' && 'start' in sc ? { start: (sc.start ?? 1) * 1.6, end: (sc.end ?? 0) * 1.6 } : cfg.scale;
  const e = s.add.particles(x, y, 'mote', { emitting: false, blendMode: 'ADD', ...cfg, scale }).setDepth(600);
  e.explode(n);
  s.time.delayedCall(life, () => e.destroy());
}
function flash(s: Phaser.Scene, color: number, a = 0.35, ms = 260) {
  const r = s.add.rectangle(0, 0, s.scale.gameSize.width * 2, s.scale.gameSize.height * 2, color, a).setOrigin(0).setDepth(590).setBlendMode(Phaser.BlendModes.ADD);
  s.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() });
}
function ring(s: Phaser.Scene, x: number, y: number, color: number, r0 = 10, r1 = 140, ms = 450, w = 6, flat = 0.35) {
  const g = s.add.circle(x, y, r0).setStrokeStyle(w, color, 0.9).setDepth(595).setScale(1, flat).setBlendMode(Phaser.BlendModes.ADD);
  s.tweens.add({ targets: g, radius: r1, alpha: 0, duration: ms, ease: 'Cubic.out', onComplete: () => g.destroy() });
}
function streak(s: Phaser.Scene, a: P, b: P, color: number, width = 6, ms = 180) {
  const g = s.add.graphics().setDepth(596).setBlendMode(Phaser.BlendModes.ADD);
  const o = { t: 0 };
  s.tweens.add({ targets: o, t: 1, duration: ms, ease: 'Quad.in', onUpdate: () => {
    g.clear();
    const x = a.x + (b.x - a.x) * o.t, y = a.y + (b.y - a.y) * o.t;
    const tx = a.x + (b.x - a.x) * Math.max(0, o.t - 0.35), ty = a.y + (b.y - a.y) * Math.max(0, o.t - 0.35);
    g.lineStyle(width, color, 0.35).lineBetween(tx, ty, x, y);
    g.lineStyle(width / 3, 0xffffff, 0.95).lineBetween(tx + (x - tx) * 0.5, ty + (y - ty) * 0.5, x, y);
  }, onComplete: () => s.tweens.add({ targets: g, alpha: 0, duration: 200, onComplete: () => g.destroy() }) });
  return wait(s, ms);
}

/** A bow shot: a glowing arrow with a trail, then a spray of splinters. */
export async function arrowFx(s: Phaser.Scene, from: P, to: P, color = 0xfff0c8) {
  Sfx.whoosh();
  await streak(s, from, to, color, 5, 220);
  burst(s, to.x, to.y, { speed: { min: 60, max: 180 }, scale: { start: 1.6, end: 0 }, lifespan: 380, tint: [color, 0xc8a070] }, 14);
}

/** One signature effect per house skill, in that house's colours. */
export async function skillFx(s: Phaser.Scene, house: HouseId, from: P, to: P) {
  switch (house) {
    case 'baylor': { // Mighty Blow: the ground cracks under a red shockwave
      Sfx.thud();
      flash(s, 0xff3020, 0.25);
      ring(s, to.x, to.y + 60, 0xff5030, 10, 170, 500, 8);
      ring(s, to.x, to.y + 60, 0xffc080, 6, 110, 380, 4);
      burst(s, to.x, to.y + 50, { speed: { min: 80, max: 260 }, angle: { min: 200, max: 340 }, gravityY: 500, scale: { start: 3, end: 0 }, lifespan: 700, tint: [0xc08a5a, 0xff5030], blendMode: 'NORMAL' }, 40);
      shake(s, 260, 0.016);
      await wait(s, 120); break;
    }
    case 'sisaliss': { // Quick Cuts: two crossing green fangs
      Sfx.hiss();
      void streak(s, { x: to.x - 70, y: to.y - 70 }, { x: to.x + 70, y: to.y + 50 }, 0x5ad07a, 7, 140);
      await wait(s, 110);
      await streak(s, { x: to.x + 70, y: to.y - 70 }, { x: to.x - 70, y: to.y + 50 }, 0x9af08a, 7, 140);
      burst(s, to.x, to.y, { speed: { min: 40, max: 160 }, gravityY: 300, scale: { start: 1.8, end: 0 }, lifespan: 600, tint: [0x3aa85a, 0xc8ffb0] }, 26);
      break;
    }
    case 'walton': { // Aimed Shot: a gold line of sight, a held breath, then a coin-bright strike
      const g = s.add.graphics().setDepth(594).lineStyle(1, 0xf0c95a, 0.8).lineBetween(from.x, from.y, to.x, to.y);
      s.tweens.add({ targets: g, alpha: 0.2, duration: 120, yoyo: true, repeat: 1 });
      Sfx.tick();
      await wait(s, 320); g.destroy();
      await arrowFx(s, from, to, 0xf0c95a);
      burst(s, to.x, to.y, { speed: { min: 60, max: 220 }, scale: { start: 2, end: 0 }, lifespan: 600, tint: [0xf0c95a, 0xffffff] }, 30);
      flash(s, 0xf0c95a, 0.18);
      break;
    }
    case 'embera': { // Brazen Rush: a trail of fire behind the charge, an eruption of embers
      Sfx.whoosh();
      const trail = s.add.particles(from.x, from.y, 'mote', { speedY: { min: -60, max: -20 }, scale: { start: 2.6, end: 0 }, lifespan: 500, tint: [0xff7020, 0xffd060, 0xff3010], blendMode: 'ADD', frequency: 12 }).setDepth(597);
      s.tweens.add({ targets: trail, x: to.x - 40, y: to.y + 20, duration: 220 });
      await wait(s, 230); trail.stop(); s.time.delayedCall(600, () => trail.destroy());
      flash(s, 0xff6020, 0.3);
      burst(s, to.x, to.y, { speed: { min: 100, max: 340 }, gravityY: -120, scale: { start: 3, end: 0 }, lifespan: 900, tint: [0xff7020, 0xffd060, 0xff3010] }, 50);
      ring(s, to.x, to.y, 0xff9040, 10, 120, 400, 6, 1);
      break;
    }
    case 'mithius': { // Curse: a ring of violet runes closes in and smoke rises
      Sfx.shimmer();
      const runes: Phaser.GameObjects.Text[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        runes.push(s.add.text(to.x + Math.cos(a) * 90, to.y + Math.sin(a) * 50, 'ᛟᚦᛉᛞᚱᛗ'[i], { fontSize: '26px', color: '#d8a0ff' }).setOrigin(0.5).setDepth(598).setAlpha(0));
      }
      s.tweens.add({ targets: runes, alpha: 1, duration: 200 });
      s.tweens.add({ targets: runes, x: to.x, y: to.y, alpha: 0, delay: 260, duration: 300, ease: 'Quad.in', onComplete: () => runes.forEach((r) => r.destroy()) });
      await wait(s, 540);
      flash(s, 0x2a1040, 0.45, 500);
      burst(s, to.x, to.y, { speedY: { min: -80, max: -20 }, speedX: { min: -30, max: 30 }, scale: { start: 3.5, end: 0.5 }, lifespan: 1100, tint: [0x6a3a9a, 0x2a1a3a], blendMode: 'NORMAL', alpha: { start: 0.7, end: 0 } }, 30);
      break;
    }
    case 'chosen': { // Blessing: a pillar of light from above, stars rising
      Sfx.bell();
      const pillar = s.add.rectangle(from.x, 0, 70, from.y + 40, 0xfff6c8, 0.0).setOrigin(0.5, 0).setDepth(593).setBlendMode(Phaser.BlendModes.ADD);
      s.tweens.add({ targets: pillar, alpha: 0.5, duration: 250, yoyo: true, hold: 300, onComplete: () => pillar.destroy() });
      burst(s, from.x, from.y + 20, { x: { min: -40, max: 40 }, speedY: { min: -140, max: -60 }, scale: { start: 2.4, end: 0 }, lifespan: 1200, tint: [0xffffff, 0x9ac8ff, 0xfff0a0] }, 40);
      ring(s, from.x, from.y + 60, 0x9ac8ff, 10, 110, 600, 5);
      await wait(s, 300);
      break;
    }
  }
}

/** Consumables: healing, rally draughts, a fire flask over every foe, a poison vial. */
/** A thrown flask or vial arcs from the thrower to the target. */
function lob(s: Phaser.Scene, from: P, to: P, color: number, ms = 420) {
  const f = s.add.rectangle(from.x, from.y, 8, 12, color).setStrokeStyle(2, 0x1a1220).setDepth(597);
  const o = { t: 0 };
  s.tweens.add({ targets: o, t: 1, duration: ms, onUpdate: () => { f.setPosition(from.x + (to.x - from.x) * o.t, from.y + (to.y - from.y) * o.t - Math.sin(o.t * Math.PI) * 90).setAngle(o.t * 540); }, onComplete: () => f.destroy() });
  return wait(s, ms);
}

export async function itemFx(s: Phaser.Scene, id: string, at: P[], from?: P) {
  const p = at[0];
  if (from && (id === 'fireflask' || id === 'poison')) { Sfx.whoosh(); await lob(s, from, p, id === 'fireflask' ? 0xff7020 : 0x6ad04a); }
  if (id === 'fireflask') {
    Sfx.whoosh(); flash(s, 0xff5010, 0.3);
    for (const q of at) { ring(s, q.x, q.y + 50, 0xff7020, 10, 120, 500, 8); burst(s, q.x, q.y, { speed: { min: 80, max: 260 }, gravityY: -150, scale: { start: 3, end: 0 }, lifespan: 900, tint: [0xff7020, 0xffd060, 0xff3010] }, 40); }
    Sfx.thud(); shake(s, 260, 0.012); await wait(s, 420); return;
  }
  if (id === 'poison') {
    Sfx.hiss();
    burst(s, p.x, p.y, { speedY: { min: -70, max: -20 }, speedX: { min: -40, max: 40 }, scale: { start: 2.6, end: 0.4 }, lifespan: 1000, tint: [0x7ad04a, 0x3a8a2a, 0xc8ff80] }, 34);
    ring(s, p.x, p.y + 50, 0x7ad04a, 8, 90, 600, 5);
    await wait(s, 380); return;
  }
  // drinks and dressings: a coloured swirl rising around the drinker
  const col = id === 'ox' ? 0xff9040 : id === 'draught' ? 0x6ab0ff : id === 'bandage' ? 0xffffff : 0x8af08a;
  Sfx.chime();
  for (let i = 0; i < 3; i++) s.time.delayedCall(i * 90, () => ring(s, p.x, p.y + 60 - i * 40, col, 8, 70, 500, 4));
  burst(s, p.x, p.y, { x: { min: -30, max: 30 }, speedY: { min: -110, max: -50 }, scale: { start: 2.2, end: 0 }, lifespan: 1000, tint: [col, 0xffffff] }, 28);
  await wait(s, 450);
}
