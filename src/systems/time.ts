import Phaser from 'phaser';
import { Save } from '../core/save';

/**
 * Round 5: day and night, and the four seasons from the script (spring mud, summer tourneys,
 * autumn harvests, winter cold). Time only passes in the open world. Day length and season
 * length are PLACEHOLDERS (TBD): one in-game day = 8 real minutes, a season = 2 days.
 */
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'] as const;
export type Season = (typeof SEASONS)[number];
const MIN_PER_REAL_SEC = 3;
const DAYS_PER_SEASON = 2;

function store(): { min: number } {
  const d = Save.data as unknown as { t?: { min: number } };
  if (!d.t) d.t = { min: 8 * 60 }; // day 1, 08:00, spring
  return d.t;
}

export function clock() {
  const m = store().min;
  const day = Math.floor(m / 1440) + 1;
  const mod = m % 1440;
  const hour = Math.floor(mod / 60), minute = Math.floor(mod % 60);
  const season = SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % 4];
  // daylight: 0 at night, 1 at midday; dawn 5-8, dusk 17-20
  const h = mod / 60;
  const daylight = h < 5 || h >= 20 ? 0 : h < 8 ? (h - 5) / 3 : h < 17 ? 1 : 1 - (h - 17) / 3;
  return { day, hour, minute, season, daylight, label: `Day ${day} · ${season} · ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

let saveAcc = 0;
export function advance(realMs: number) {
  store().min += (realMs / 1000) * MIN_PER_REAL_SEC;
  saveAcc += realMs;
  if (saveAcc > 10000) { saveAcc = 0; Save.write(); }
}
/** Skip forward (sleeping in a cell, waiting). */
export function passHours(h: number) { store().min += h * 60; Save.write(); }
/** Debug / tests: set the time of day or the season. */
export function setClock(day: number, hour: number) { store().min = (day - 1) * 1440 + hour * 60; Save.write(); }

const lerp = (a: number, b: number, t: number) => {
  const ca = Phaser.Display.Color.IntegerToColor(a), cb = Phaser.Display.Color.IntegerToColor(b);
  const c = Phaser.Display.Color.Interpolate.ColorWithColor(ca, cb, 100, Math.round(t * 100));
  return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
};

/** Colour of the multiply overlay for this hour (white = full daylight). */
export function skyTint(daylight: number, hour: number) {
  const NIGHT = 0x4a5a9a, DUSK = 0xffb48a;
  if (daylight >= 1) return 0xffffff;
  const dusky = hour >= 15 ? 1 : 0.6;
  if (daylight > 0.5) return lerp(DUSK, 0xffffff, (daylight - 0.5) * 2 * dusky + (1 - dusky) * 0.5);
  return lerp(NIGHT, DUSK, daylight * 2);
}

/** Season colour wash for the ground and foliage (multiply). */
export const SEASON_TINT: Record<Season, number> = { Spring: 0xe8f0d8, Summer: 0xffffff, Autumn: 0xffd8a8, Winter: 0xdce6f4 };

/**
 * Attach the day/night + season layer to a world scene: a screen-space multiply wash,
 * lights that brighten at night, and season weather (spring rain, autumn leaves, winter snow).
 */
export class Sky {
  private wash: Phaser.GameObjects.Rectangle;
  private season: Phaser.GameObjects.Rectangle;
  private lights: { g: Phaser.GameObjects.Image; base: number }[] = [];
  private weather?: Phaser.GameObjects.Particles.ParticleEmitter;
  private frost?: Phaser.GameObjects.Rectangle;
  private shown = '';
  constructor(private scene: Phaser.Scene, private w: number, private h: number, private alwaysSnow = false) {
    this.season = scene.add.rectangle(-40, 60, w + 80, h, 0xffffff, 1).setOrigin(0).setDepth(8980).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.wash = scene.add.rectangle(0, 0, 960, 540, 0xffffff, 1).setOrigin(0).setScrollFactor(0).setDepth(8990).setBlendMode(Phaser.BlendModes.MULTIPLY);
    // the camera is zoomed, so size the screen-space wash generously
    this.wash.setPosition(-960, -540).setSize(960 * 3, 540 * 3);
  }
  addLight(g: Phaser.GameObjects.Image) { this.scene.tweens.killTweensOf(g); this.lights.push({ g, base: g.alpha }); return g; }
  update() {
    const c = clock();
    this.wash.fillColor = skyTint(c.daylight, c.hour);
    const night = 1 - c.daylight;
    for (const l of this.lights) {
      l.g.setAlpha(Math.min(1, l.base * (0.25 + night * 1.2)));
    }
    if (this.shown !== c.season) { this.shown = c.season; this.setSeason(c.season); }
  }
  private setSeason(s: Season) {
    this.season.fillColor = SEASON_TINT[s];
    this.weather?.destroy();
    this.frost?.destroy();
    const sc = this.scene;
    const snow = s === 'Winter' || this.alwaysSnow;
    if (snow) {
      this.weather = sc.add.particles(0, 0, 'dot', { x: { min: -40, max: this.w + 40 }, y: -10, lifespan: 9000, speedY: { min: 10, max: 22 }, speedX: { min: -6, max: 4 }, scale: { min: 1, max: 2 }, alpha: { min: 0.6, max: 1 }, frequency: 25, tint: 0xffffff });
      if (s === 'Winter' && !this.alwaysSnow) this.frost = sc.add.rectangle(-40, 96, this.w + 80, 84, 0x9ab0d0, 0.14).setOrigin(0).setDepth(8981).setBlendMode(Phaser.BlendModes.ADD);
    } else if (s === 'Autumn') {
      this.weather = sc.add.particles(0, 0, 'mote', { x: { min: -40, max: this.w + 40 }, y: -10, lifespan: 10000, speedY: { min: 8, max: 16 }, speedX: { min: -10, max: 10 }, rotate: { min: 0, max: 360 }, scale: { min: 0.8, max: 1.4 }, frequency: 120, tint: [0xd86a2a, 0xe8a03a, 0xb8442a] });
    } else if (s === 'Spring') {
      this.weather = sc.add.particles(0, 0, 'dot', { x: { min: -40, max: this.w + 40 }, y: -10, lifespan: 1800, speedY: { min: 120, max: 160 }, speedX: -20, scaleY: 3, alpha: 0.5, frequency: 30, tint: 0xb8c8e0 });
    }
    this.weather?.setDepth(9004);
  }
}
