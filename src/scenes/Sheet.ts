import { CONS, SKY_C, STARS, conCenter, houseCon, lightStar, sky, skill, starById, starCost, starState, whyLocked, type SkyStar } from '../systems/sky';
import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { Save } from '../core/save';
import { houseById } from '../core/houses';
import { openOverlay } from '../core/codex';
import { SIGIL_H, SIGIL_W } from '../art/sigils';
import {
  CORE_STATS, SIDE_STATS, WEAPONS, allocate, progress, weaponBlock, xpToNext,
} from '../systems/progress';

type Tab = 'character' | 'arms' | 'stars' | 'codex';
const TABS: { id: Tab; label: string }[] = [
  { id: 'character', label: 'Character' },
  { id: 'arms', label: 'Arms' },
  { id: 'stars', label: 'Night Sky' },
  { id: 'codex', label: 'World Codex' },
];

/** Journal overlay: stats + leveling (Step 3), weapons (Step 3), first constellation (Step 4). */
export class SheetScene extends Phaser.Scene {
  private tab = 0;
  private sel = 0;
  private layer!: Phaser.GameObjects.Container;
  private msg = '';
  private msgColor = COLORS.paper;
  private from = '';

  constructor() {
    super('Sheet');
  }

  init(data: { from?: string; tab?: number }) {
    this.from = data.from ?? '';
    this.tab = data.tab ?? 0;
    this.sel = 0;
    this.msg = '';
  }

  create() {
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x07050a, 1).setOrigin(0).setInteractive();
    // faint starfield behind everything
    const r = new Phaser.Math.RandomDataGenerator(['kf']);
    for (let i = 0; i < 140; i++) {
      const s = this.add.circle(r.between(0, GAME_W), r.between(0, GAME_H), r.realInRange(0.5, 1.6), 0xffffff, r.realInRange(0.1, 0.5));
      this.tweens.add({ targets: s, alpha: 0.05, duration: r.between(900, 3000), yoyo: true, repeat: -1, delay: r.between(0, 2000) });
    }
    this.layer = this.add.container(0, 0);
    this.events.on('resume', () => { Controls.clear(); Controls.navQueue.length = 0; this.render(); });
    Controls.clear();
    Controls.navQueue.length = 0;
    this.render();
  }

  private close() {
    Sfx.select();
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }

  private text(x: number, y: number, s: string, size = 22, color: string = COLORS.paper, font = FONT_UI) {
    const t = this.add.text(x, y, s, { fontFamily: font, fontSize: `${size}px`, color, wordWrap: { width: 860 } });
    this.layer.add(t);
    return t;
  }

  private render() {
    this.layer.removeAll(true);
    const p = progress();
    // tabs
    TABS.forEach((t, i) => {
      const on = i === this.tab;
      const tx = this.text(150 + i * 230, 28, t.label, 26, on ? COLORS.goldText : COLORS.dim, FONT_TITLE).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
      tx.on('pointerdown', () => { this.tab = i; this.sel = 0; this.msg = ''; Sfx.select(); this.render(); });
      if (on) this.layer.add(this.add.rectangle(tx.x, 68, tx.width + 20, 2, COLORS.gold));
    });
    const close = this.text(GAME_W - 30, 24, '✕', 30, COLORS.dim).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => this.close());

    const id = TABS[this.tab].id;
    if (id === 'character') this.renderCharacter(p);
    else if (id === 'arms') this.renderArms(p);
    else if (id === 'stars') this.renderStars(p);
    else this.renderCodex();

    if (this.msg) this.text(TABS[this.tab].id === 'stars' ? 765 : GAME_W / 2, TABS[this.tab].id === 'stars' ? 476 : 470, this.msg, 20, this.msgColor).setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(TABS[this.tab].id === 'stars' ? 330 : 860);
    this.text(GAME_W / 2, GAME_H - 14, Controls.isTouch ? 'tap to choose · ✕ to close' : '← → pages   ↑ ↓ choose   Enter use   Esc close', 16, '#7a7088').setOrigin(0.5, 1);
  }

  private row(i: number, y: number, x = 60, w = 420) {
    const on = i === this.sel;
    const bg = this.add.rectangle(x - 10, y - 4, w, 34, COLORS.gold, on ? 0.16 : 0).setOrigin(0).setStrokeStyle(on ? 2 : 0, COLORS.gold, 0.8);
    bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.sel = i; this.act(); });
    this.layer.add(bg);
  }

  private renderCharacter(p: ReturnType<typeof progress>) {
    const hero = Save.data.hero;
    const house = hero ? houseById(hero.house) : null;
    if (house) {
      const glow = this.add.image(GAME_W - 118, 410, 'glow').setScale(2.4).setTint(house.glow).setAlpha(0.4).setBlendMode(Phaser.BlendModes.ADD);
      const sg = this.add.image(GAME_W - 118, 410, `sigil_${house.id}`).setDisplaySize(SIGIL_W * 2.8, SIGIL_H * 2.8);
      this.layer.add([glow, sg]);
      this.text(GAME_W - 118, 508, house.motto, 13, '#b8a888').setOrigin(0.5, 1).setWordWrapWidth(200).setAlign('center');
    }
    this.text(60, 90, hero ? `${hero.name}${house ? ' · ' + house.name : ''}` : 'Unnamed', 24, COLORS.goldText, FONT_TITLE);
    this.text(60, 128, 'Core stats', 18, COLORS.dim);
    CORE_STATS.forEach((s, i) => {
      const y = 156 + i * 36;
      this.row(i, y);
      this.text(60, y, s.name, 21);
      this.text(400, y, String(Math.floor(p.core[s.id])), 21, COLORS.paper).setOrigin(1, 0);
      if (p.statPoints > 0) this.text(440, y, '+', 24, COLORS.goldText).setOrigin(0.5, 0);
    });
    const s = CORE_STATS[this.sel];
    const desc = this.text(60, 156 + CORE_STATS.length * 36 + 2, s.desc, 17, '#b8a888').setWordWrapWidth(420);

    // right column
    const x = 540;
    this.text(x, 90, `Level ${p.level}`, 30, COLORS.paper, FONT_TITLE);
    const need = xpToNext(p.level);
    this.layer.add(this.add.rectangle(x, 140, 360, 14, 0x2a2434).setOrigin(0));
    this.layer.add(this.add.rectangle(x, 140, (360 * p.xp) / need, 14, COLORS.gold).setOrigin(0));
    this.text(x, 160, `XP ${p.xp} / ${need}`, 16, COLORS.dim);
    this.text(x, 190, `Stat points: ${p.statPoints}    Perk points: ${p.perkPoints}`, 19, p.statPoints || p.perkPoints ? COLORS.goldText : COLORS.dim);
    this.text(x, 230, 'Side stats', 18, COLORS.dim);
    SIDE_STATS.forEach((st, i) => {
      const y = 258 + i * 28;
      this.text(x, y, st.name, 18);
      this.text(x + 260, y, String(p.side[st.id]), 18).setOrigin(1, 0);
      this.text(x + 280, y + 2, st.group, 13, '#6a6070');
    });
  }

  private renderArms(p: ReturnType<typeof progress>) {
    this.text(60, 90, 'Weapons', 24, COLORS.goldText, FONT_TITLE);
    this.text(60, 122, 'Expensive steel is not automatically yours to swing.', 17, '#b8a888');
    WEAPONS.forEach((w, i) => {
      const y = 160 + i * 52;
      this.row(i, y, 60, 840);
      const block = weaponBlock(w);
      const eq = p.equipped === w.id;
      this.text(60, y, `${block ? '🔒 ' : ''}${w.name}`, 22, block ? COLORS.dim : COLORS.paper);
      this.text(60, y + 24, w.type, 14, '#7a7088');
      const req = [`Lv ${w.level}`];
      if (w.stat) req.push(`${CORE_STATS.find((c) => c.id === w.stat!.id)!.name} ${w.stat.min}`);
      if (w.star) req.push(`★ ${starById(w.star)?.name ?? w.star}`);
      this.text(560, y + 4, req.join(' · '), 17, COLORS.dim);
      this.text(890, y + 2, eq ? 'Equipped' : block ? 'Locked' : 'Ready', 18, eq ? COLORS.goldText : block ? '#a86a5a' : '#8ac08a').setOrigin(1, 0);
    });
  }

  /** Round 8: the Night Sky. Six constellations, bridge stars and stars of deeds. */
  private renderStars(p: ReturnType<typeof progress>) {
    sky();
    const own = houseCon();
    const g = this.add.graphics();
    // nebulae behind each constellation; the house's own glows brighter
    for (const c of CONS) {
      const cc = conCenter(c.id);
      const neb = this.add.image(cc.x, cc.y, 'glow').setScale(c.id === own ? 2.6 : 2.0).setTint(c.color).setAlpha(c.id === own ? 0.3 : 0.12).setBlendMode(Phaser.BlendModes.ADD);
      if (c.id === own) this.tweens.add({ targets: neb, alpha: 0.18, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      this.layer.add(neb);
      const lx = SKY_C.x + Math.cos(cc.a) * (SKY_C.r + 92), ly = SKY_C.y + Math.sin(cc.a) * (SKY_C.r + 70) * SKY_C.k;
      const lvl = Math.floor(skill(c.id));
      this.text(lx, ly - 10, c.name, 17, c.id === own ? '#ffe8a8' : '#cfc6e0', FONT_TITLE).setOrigin(0.5);
      this.text(lx, ly + 10, `skill ${lvl}${c.id === own ? ' · your house' : ''}`, 12, '#8a80a0').setOrigin(0.5);
    }
    const heart = this.add.image(SKY_C.x, SKY_C.y, 'glow').setScale(1.2).setTint(0xfff0c8).setAlpha(0.1).setBlendMode(Phaser.BlendModes.ADD);
    this.layer.add(heart);
    this.layer.add(g);
    const col = (s: SkyStar) => s.kind === 'dark' ? 0xd06a9a : s.kind === 'virtue' ? 0xfff0c0 : s.kind === 'bridge' ? 0xffffff : CONS.find((c) => c.id === s.con)!.color;
    for (const s of STARS) for (const n of s.needs) {
      const o = starById(n)!;
      const lit = p.stars.includes(s.id) && p.stars.includes(o.id);
      g.lineStyle(lit ? 2.5 : 1, lit ? col(s) : 0x5a5478, lit ? 0.9 : 0.45);
      g.lineBetween(o.x, o.y, s.x, s.y);
    }
    const tip = this.add.text(0, 0, '', { fontFamily: FONT_UI, fontSize: '15px', color: COLORS.paper, backgroundColor: '#15121fee', padding: { x: 8, y: 6 }, wordWrap: { width: 240 } }).setDepth(50).setVisible(false);
    STARS.forEach((s, i) => {
      const st = starState(s);
      const c = col(s);
      const r = s.kind === 'master' ? 9 : s.kind === 'bridge' ? 7 : s.kind === 'perk' ? 6 : 7;
      if (st === 'lit') {
        const glow = this.add.image(s.x, s.y, 'glow').setScale(r / 14).setTint(c).setAlpha(0.8).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: glow, scale: (r / 14) * 1.25, alpha: 1, duration: 1100 + i * 13, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        this.layer.add(glow);
      }
      const shape = s.kind === 'bridge' ? this.add.star(s.x, s.y, 4, r * 0.35, r, st === 'lit' ? 0xffffff : st === 'open' ? c : 0x3a3450)
        : this.add.star(s.x, s.y, s.kind === 'master' ? 6 : 5, r * 0.45, r, st === 'lit' ? 0xfff6dc : st === 'open' ? c : 0x3a3450);
      if (st !== 'lit') shape.setStrokeStyle(1, c, st === 'open' ? 0.9 : 0.35);
      if (st === 'open') this.tweens.add({ targets: shape, alpha: 0.55, duration: 800, yoyo: true, repeat: -1 });
      shape.setInteractive({ useHandCursor: true, hitArea: new Phaser.Geom.Circle(r, r, r + 6), hitAreaCallback: Phaser.Geom.Circle.Contains });
      shape.on('pointerover', () => {
        tip.setText(`${s.name}  ·  ${st === 'lit' ? 'lit' : `${starCost(s)} pt`}\n${s.effect}`).setVisible(true);
        tip.setPosition(Math.min(s.x + 14, 590 - tip.width), Math.max(80, s.y - tip.height - 10));
      });
      shape.on('pointerout', () => tip.setVisible(false));
      shape.on('pointerdown', () => { this.sel = i; this.act(); });
      this.layer.add(shape);
      if (i === this.sel) {
        const ring = this.add.circle(s.x, s.y, r + 7).setStrokeStyle(2, COLORS.gold, 0.95);
        this.tweens.add({ targets: ring, scale: 1.15, duration: 600, yoyo: true, repeat: -1 });
        this.layer.add(ring);
      }
    });
    this.layer.add(tip);
    // the detail panel
    const s = STARS[this.sel];
    const st = starState(s);
    const pg = this.add.graphics();
    pg.fillStyle(0x15121f, 0.88).fillRoundedRect(600, 84, 330, 380, 10).lineStyle(2, COLORS.gold, 0.7).strokeRoundedRect(600, 84, 330, 380, 10);
    this.layer.add(pg);
    this.text(616, 96, `Perk points: ${p.perkPoints}`, 18, p.perkPoints ? COLORS.goldText : COLORS.dim);
    const con = s.con ? CONS.find((c) => c.id === s.con)!.name : s.kind === 'bridge' ? 'Bridge star' : s.kind === 'dark' ? 'Star of dark deeds' : 'Star of kind deeds';
    this.text(616, 128, s.name, 24, COLORS.paper, FONT_TITLE).setWordWrapWidth(300);
    this.text(616, 162, `${con}${s.kind === 'master' ? ' · master' : ''}${s.kind === 'dark' ? ' · dark' : ''}`, 15, '#a99fc0');
    this.text(616, 188, s.effect, 17, '#d8ccaa').setWordWrapWidth(300);
    const status = st === 'lit' ? 'Lit.' : s.deeds ? whyLocked(s) : st === 'open'
      ? `Cost ${starCost(s)} point${starCost(s) > 1 ? 's' : ''}${s.skill && s.con ? ` · needs skill ${s.skill} (yours ${Math.floor(skill(s.con))})` : ''}. Enter or tap to light.`
      : whyLocked(s);
    this.text(616, 290, status, 16, st === 'lit' ? COLORS.goldText : st === 'open' ? '#bfe0a0' : COLORS.dim).setWordWrapWidth(300);
    CONS.forEach((c, i) => {
      const y = 352 + i * 18, v = skill(c.id);
      this.text(616, y - 7, c.name.replace('The ', ''), 13, '#a99fc0');
      this.layer.add(this.add.rectangle(700, y, 150, 6, 0x2a2440).setOrigin(0, 0.5));
      this.layer.add(this.add.rectangle(700, y, 150 * Math.min(1, v / 25), 6, c.color, 0.9).setOrigin(0, 0.5));
      this.text(858, y - 7, `${Math.floor(v)}`, 13, '#cfc6e0');
    });
  }

  /** The unlock animation: a burst, a ring and a flash along the new lines. */
  private kindle(s: SkyStar) {
    const burst = this.add.particles(s.x, s.y, 'spark', { speed: { min: 40, max: 170 }, lifespan: 1000, scale: { start: 2, end: 0 }, tint: [0xffe08a, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(60);
    burst.explode(48);
    const ring = this.add.circle(s.x, s.y, 8).setStrokeStyle(3, 0xffe8a8, 1).setDepth(60);
    this.tweens.add({ targets: ring, scale: 6, alpha: 0, duration: 900, ease: 'Cubic.out', onComplete: () => ring.destroy() });
    const flash = this.add.image(s.x, s.y, 'glow').setScale(0.2).setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD).setDepth(59);
    this.tweens.add({ targets: flash, scale: 3, alpha: 0, duration: 800, onComplete: () => flash.destroy() });
    const g = this.add.graphics().setDepth(58);
    g.lineStyle(4, 0xfff0c8, 1);
    for (const n of s.needs) { const o = starById(n)!; g.lineBetween(o.x, o.y, s.x, s.y); }
    this.tweens.add({ targets: g, alpha: 0, duration: 1000, onComplete: () => g.destroy() });
    this.time.delayedCall(1100, () => burst.destroy());
  }

  private renderCodex() {
    this.text(GAME_W / 2, 150, 'The World Codex', 34, COLORS.goldText, FONT_TITLE).setOrigin(0.5, 0);
    this.text(GAME_W / 2, 206, 'Houses, lands, a bestiary, weapons, stats, constellations, seasons and the people of the book.', 18, '#b8a888').setOrigin(0.5, 0).setAlign('center').setWordWrapWidth(700);
    const b = this.text(GAME_W / 2, 300, Controls.isTouch ? 'Open the Codex' : 'Press Enter to open the Codex', 26, COLORS.paper).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });
    b.setBackgroundColor('#1d1828').setPadding(16, 10, 16, 10);
    b.on('pointerdown', () => this.act());
  }

  private count() {
    const id = TABS[this.tab].id;
    if (id === 'codex') return 1;
    return id === 'character' ? CORE_STATS.length : id === 'arms' ? WEAPONS.length : STARS.length;
  }

  private act() {
    const id = TABS[this.tab].id;
    const p = progress();
    if (id === 'codex') { Sfx.select(); openOverlay(this, 'Codex'); return; }
    if (id === 'character') {
      const s = CORE_STATS[this.sel];
      if (allocate(s.id)) { Sfx.confirm(); this.msg = `${s.name} rises to ${Math.floor(p.core[s.id])}.`; this.msgColor = COLORS.goldText; }
      else { Sfx.deny(); this.msg = 'No stat points. Level up to earn one.'; this.msgColor = COLORS.dim; }
    } else if (id === 'arms') {
      const w = WEAPONS[this.sel];
      const block = weaponBlock(w);
      if (block) { Sfx.deny(); this.msg = block; this.msgColor = '#e8a08a'; this.cameras.main.shake(120, 0.003); }
      else { Sfx.confirm(); p.equipped = w.id; Save.write(); this.msg = `You take up the ${w.name}.`; this.msgColor = COLORS.goldText; }
    } else {
      const s = STARS[this.sel];
      const err = lightStar(s);
      if (err) { Sfx.deny(); this.msg = err; this.msgColor = COLORS.dim; }
      else {
        Sfx.chime();
        Sfx.shimmer();
        this.msg = `${s.name} is lit. ${s.effect}`;
        this.msgColor = COLORS.goldText;
        this.render();
        this.kindle(s);
        return;
      }
    }
    this.render();
  }

  update() {
    if (Controls.cancel() || Controls.key('KeyC') || Controls.key('Tab')) { this.close(); return; }
    const n = Controls.nav();
    if (n === 'left' || n === 'right') {
      this.tab = (this.tab + (n === 'left' ? -1 : 1) + TABS.length) % TABS.length;
      this.sel = 0; this.msg = ''; Sfx.select(); this.render();
    } else if (n === 'up' || n === 'down') {
      this.sel = (this.sel + (n === 'up' ? -1 : 1) + this.count()) % this.count();
      Sfx.select(); this.render();
    }
    if (Controls.action()) this.act();
  }
}
