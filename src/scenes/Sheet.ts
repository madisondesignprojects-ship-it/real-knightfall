import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { Save } from '../core/save';
import { houseById } from '../core/houses';
import { openOverlay } from '../core/codex';
import { SIGIL_H, SIGIL_W } from '../art/sigils';
import {
  CORE_STATS, FIRST_CONSTELLATION, SIDE_STATS, WEAPONS, allocate, lightStar, progress, starState, weaponBlock, xpToNext,
} from '../systems/progress';

type Tab = 'character' | 'arms' | 'stars' | 'codex';
const TABS: { id: Tab; label: string }[] = [
  { id: 'character', label: 'Character' },
  { id: 'arms', label: 'Arms' },
  { id: 'stars', label: 'Constellation' },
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

    if (this.msg) this.text(GAME_W / 2, 470, this.msg, 20, this.msgColor).setOrigin(0.5, 0).setAlign('center');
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
      if (w.star) req.push(`★ ${FIRST_CONSTELLATION.stars.find((s) => s.id === w.star)!.name}`);
      this.text(560, y + 4, req.join(' · '), 17, COLORS.dim);
      this.text(890, y + 2, eq ? 'Equipped' : block ? 'Locked' : 'Ready', 18, eq ? COLORS.goldText : block ? '#a86a5a' : '#8ac08a').setOrigin(1, 0);
    });
  }

  private renderStars(p: ReturnType<typeof progress>) {
    const cx = GAME_W / 2, cy = 380;
    this.text(60, 90, FIRST_CONSTELLATION.name, 24, COLORS.goldText, FONT_TITLE);
    this.text(60, 122, `Perk points: ${p.perkPoints}`, 19, p.perkPoints ? COLORS.goldText : COLORS.dim);
    const stars = FIRST_CONSTELLATION.stars;
    const g = this.add.graphics();
    this.layer.add(g);
    for (const s of stars) {
      for (const n of s.needs) {
        const o = stars.find((x) => x.id === n)!;
        const lit = p.stars.includes(s.id) && p.stars.includes(o.id);
        g.lineStyle(lit ? 3 : 1.5, lit ? 0xffe08a : 0x6a6088, lit ? 0.9 : 0.5);
        g.lineBetween(cx + o.x, cy + o.y, cx + s.x, cy + s.y);
      }
    }
    stars.forEach((s, i) => {
      const st = starState(s);
      const x = cx + s.x, y = cy + s.y;
      if (st === 'lit') {
        const glow = this.add.image(x, y, 'glow').setScale(0.9).setTint(0xffd070).setAlpha(0.7).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: glow, scale: 1.1, alpha: 0.9, duration: 1200, yoyo: true, repeat: -1 });
        this.layer.add(glow);
      }
      const dot = this.add.star(x, y, 4, 4, 11, st === 'lit' ? 0xfff2c0 : st === 'open' ? 0x9a90c0 : 0x3a3450);
      dot.setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.sel = i; this.act(); });
      if (st === 'open') this.tweens.add({ targets: dot, alpha: 0.5, duration: 700, yoyo: true, repeat: -1 });
      this.layer.add(dot);
      if (i === this.sel) this.layer.add(this.add.circle(x, y, 20).setStrokeStyle(2, COLORS.gold, 0.9));
    });
    const s = stars[this.sel];
    const st = starState(s);
    this.text(620, 160, s.name, 24, COLORS.paper, FONT_TITLE);
    this.text(620, 196, s.effect, 18, '#b8a888').setWordWrapWidth(300);
    this.text(620, 250, st === 'lit' ? 'Lit' : st === 'open' ? (p.perkPoints ? 'Enter to light this star' : 'Needs a perk point') : 'Locked: light a connected star first', 17, st === 'lit' ? COLORS.goldText : COLORS.dim).setWordWrapWidth(300);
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
    return id === 'character' ? CORE_STATS.length : id === 'arms' ? WEAPONS.length : FIRST_CONSTELLATION.stars.length;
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
      const s = FIRST_CONSTELLATION.stars[this.sel];
      const err = lightStar(s);
      if (err) { Sfx.deny(); this.msg = err; this.msgColor = COLORS.dim; }
      else {
        Sfx.chime();
        Sfx.shimmer();
        this.msg = `${s.name} is lit. ${s.effect}`;
        this.msgColor = COLORS.goldText;
        const burst = this.add.particles(GAME_W / 2 + s.x, 380 + s.y, 'spark', {
          speed: { min: 40, max: 160 }, lifespan: 900, scale: { start: 2, end: 0 }, tint: [0xffe08a, 0xffffff], blendMode: 'ADD', emitting: false,
        });
        burst.explode(40);
        this.time.delayedCall(1000, () => burst.destroy());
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
