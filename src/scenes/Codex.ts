import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { houseById } from '../core/houses';
import { CodexState } from '../core/codex';
import { ENTRIES, SECTIONS, entriesOf, type Entry } from '../core/lore';
import { SIGIL_H, SIGIL_W } from '../art/sigils';

const ROWS = 12;
const STATUS: Record<Entry['status'], [string, string]> = {
  defined: ['Defined in the design scripts', '#8ac08a'],
  partial: ['Partly defined: see TBD', '#e8c070'],
  tbd: ['TBD: not defined in the scripts', '#f08a5a'],
};

/** World codex: houses, lands, bestiary, weapons, stats, constellations, seasons, people. */
export class CodexScene extends Phaser.Scene {
  private sec = 0;
  private sel = 0;
  private top = 0;
  private from = '';
  private layer!: Phaser.GameObjects.Container;

  constructor() {
    super('Codex');
  }

  init(data: { from?: string; section?: number; entry?: number }) {
    this.from = data.from ?? '';
    this.sec = data.section ?? 0;
    this.sel = data.entry ?? 0;
    this.top = 0;
  }

  create() {
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x09070d, 1).setOrigin(0).setInteractive();
    const r = new Phaser.Math.RandomDataGenerator(['codex']);
    for (let i = 0; i < 90; i++) this.add.circle(r.between(0, GAME_W), r.between(0, GAME_H), r.realInRange(0.5, 1.3), 0xffffff, r.realInRange(0.06, 0.28));
    this.layer = this.add.container(0, 0);
    this.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => this.move(dy > 0 ? 1 : -1));
    Controls.clear();
    Controls.navQueue.length = 0;
    this.render();
  }

  private close() {
    Sfx.select();
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }

  private t(x: number, y: number, s: string, size = 18, color: string = COLORS.paper, font = FONT_UI, wrap = 0) {
    const tx = this.add.text(x, y, s, { fontFamily: font, fontSize: `${size}px`, color, wordWrap: wrap ? { width: wrap } : undefined, lineSpacing: 3 });
    this.layer.add(tx);
    return tx;
  }

  private list() {
    return entriesOf(SECTIONS[this.sec].id);
  }

  private move(d: number) {
    const n = this.list().length;
    this.sel = (this.sel + d + n) % n;
    Sfx.select();
    this.render();
  }

  private setSection(i: number) {
    this.sec = (i + SECTIONS.length) % SECTIONS.length;
    this.sel = 0;
    this.top = 0;
    Sfx.select();
    this.render();
  }

  private render() {
    this.layer.removeAll(true);
    this.t(20, 12, 'WORLD CODEX', 26, COLORS.goldText, FONT_TITLE);
    const read = ENTRIES.filter((e) => CodexState.readable(e)).length;
    this.t(238, 20, `${ENTRIES.filter((e) => CodexState.isUnlocked(e)).length} / ${ENTRIES.length} discovered`, 16, COLORS.dim);
    const sa = this.t(GAME_W - 56, 14, `${Controls.isTouch ? '' : '[V] '}Show all: ${CodexState.showAll ? 'ON' : 'OFF'}`, 18, CodexState.showAll ? '#8ac08a' : COLORS.dim).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    sa.on('pointerdown', () => { CodexState.toggle(); Sfx.select(); this.render(); });
    const x = this.t(GAME_W - 18, 10, '✕', 28, COLORS.dim).setOrigin(1, 0).setInteractive({ useHandCursor: true });
    x.on('pointerdown', () => this.close());
    void read;

    SECTIONS.forEach((s, i) => {
      const on = i === this.sec;
      const w = 116;
      const cx = 20 + i * (w + 2) + w / 2;
      const bg = this.add.rectangle(cx, 66, w, 30, COLORS.gold, on ? 0.18 : 0.04).setStrokeStyle(on ? 2 : 1, COLORS.gold, on ? 0.9 : 0.3).setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => this.setSection(i));
      this.layer.add(bg);
      this.t(cx, 66, s.name, 16, on ? COLORS.goldText : COLORS.dim).setOrigin(0.5);
    });

    const items = this.list();
    if (this.sel < this.top) this.top = this.sel;
    if (this.sel >= this.top + ROWS) this.top = this.sel - ROWS + 1;
    const lp = this.add.rectangle(20, 96, 262, 392, 0x15121f, 0.9).setOrigin(0).setStrokeStyle(1, COLORS.gold, 0.35);
    this.layer.add(lp);
    items.slice(this.top, this.top + ROWS).forEach((e, k) => {
      const i = this.top + k;
      const y = 102 + k * 32;
      const on = i === this.sel;
      const open = CodexState.readable(e);
      const bg = this.add.rectangle(24, y, 254, 30, COLORS.gold, on ? 0.2 : 0).setOrigin(0).setStrokeStyle(on ? 2 : 0, COLORS.gold, 0.8).setInteractive({ useHandCursor: true });
      bg.on('pointerdown', () => { this.sel = i; Sfx.select(); this.render(); });
      this.layer.add(bg);
      const img = this.add.image(40, y + 15, e.icon).setOrigin(0.5);
      if (e.icon.startsWith('sigil_')) img.setDisplaySize(24, 29);
      else img.setScale(e.icon.startsWith('land_') ? 0.25 : 1);
      if (e.icon.startsWith('land_')) img.setDisplaySize(30, 17);
      if (!open) img.setTintFill(0x2a2438);
      this.layer.add(img);
      this.t(62, y + 4, open ? e.name : '???', 16, open ? (on ? COLORS.goldText : COLORS.paper) : '#6a6070');
      if (open && e.status === 'tbd') this.t(274, y + 8, 'TBD', 12, '#f08a5a').setOrigin(1, 0);
      else if (!CodexState.isUnlocked(e) && open) this.t(274, y + 8, 'show-all', 11, '#6a6a8a').setOrigin(1, 0);
    });
    if (items.length > ROWS) {
      this.t(20, 492, `${this.top > 0 ? '▲ ' : ''}${this.sel + 1}/${items.length}${this.top + ROWS < items.length ? ' ▼' : ''}`, 13, '#6a6070');
    }

    this.renderDetail(items[this.sel]);
    this.t(GAME_W / 2 + 130, GAME_H - 12, Controls.isTouch ? 'tap to browse · ✕ to close' : '← → section   ↑ ↓ entry   V show all   Esc close', 15, '#7a7088').setOrigin(0.5, 1);
  }

  private renderDetail(e: Entry) {
    const X = 296, Y = 96, W = GAME_W - X - 20;
    this.layer.add(this.add.rectangle(X, Y, W, 392, 0x15121f, 0.9).setOrigin(0).setStrokeStyle(1, COLORS.gold, 0.35));
    const open = CodexState.readable(e);
    const LX = X + 14, ART = 178;
    // --- illustration (left column) ---
    const art = this.add.rectangle(LX, Y + 14, ART, 190, 0x0c0a12, 1).setOrigin(0).setStrokeStyle(1, COLORS.gold, 0.4);
    this.layer.add(art);
    const ax = LX + ART / 2, ay = Y + 14 + 95;
    if (e.house) {
      const h = houseById(e.house);
      const glow = this.add.image(ax, ay, 'glow').setScale(2.2).setTint(h.glow).setAlpha(open ? 0.35 : 0).setBlendMode(Phaser.BlendModes.ADD);
      this.layer.add(glow);
      const b = this.add.image(LX + 40, ay, `banner_${e.house}`).setDisplaySize(64, 168);
      const s = this.add.image(LX + 40 + 42 + 40, ay, `sigil_${e.house}`).setDisplaySize(SIGIL_W * 1.9, SIGIL_H * 1.9);
      if (!open) { b.setTintFill(0x1a1624); s.setTintFill(0x1a1624); }
      this.layer.add([b, s]);
    } else if (e.icon.startsWith('land_')) {
      const im = this.add.image(ax, ay, e.icon).setDisplaySize(ART - 8, ((ART - 8) * 56) / 96);
      if (!open) im.setTintFill(0x1a1624);
      this.layer.add(im);
    } else {
      const im = this.add.image(ax, ay, e.icon).setScale(5.5);
      if (!open) im.setTintFill(0x241e30);
      this.layer.add(im);
    }
    const [label, col] = STATUS[e.status];
    let ly = Y + 214;
    if (open) {
      const st = this.t(LX, ly, label, 14, col, FONT_UI, ART);
      ly += st.height + 8;
      if (!CodexState.isUnlocked(e)) {
        const sh = this.t(LX, ly, 'Shown by Show All. Not yet discovered in play.', 13, '#7a7aa8', FONT_UI, ART);
        ly += sh.height + 6;
      }
      if (e.placeholderNote) this.t(LX, ly, e.placeholderNote, 13, '#c8a0e8', FONT_UI, ART);
    } else {
      this.t(LX, ly, 'Undiscovered', 15, '#8a8aa8', FONT_UI, ART);
    }

    // --- text (right column), auto-fitted ---
    const TX = LX + ART + 20, TW = X + W - TX - 14, maxH = 392 - 20;
    const lines = () => (open ? this.buildText(e) : [{ k: 'body' as const, s: e.hint ?? 'Not yet discovered.' }]);
    let size = 17;
    let objs: Phaser.GameObjects.Text[] = [];
    for (;;) {
      objs.forEach((o) => { o.destroy(); this.layer.remove(o); });
      objs = [];
      let y = Y + 12;
      const title = this.t(TX, y, open ? e.name : '???', size + 9, open ? COLORS.goldText : '#6a6070', FONT_TITLE, TW);
      objs.push(title);
      y += title.height + 2;
      if (open && e.sub) { const sub = this.t(TX, y, e.sub, size - 2, '#b8a888', FONT_UI, TW); objs.push(sub); y += sub.height + 10; }
      else y += 8;
      for (const l of lines()) {
        const color = l.k === 'tbdh' ? '#f08a5a' : l.k === 'tbd' ? '#d8a080' : COLORS.paper;
        const sz = l.k === 'tbdh' ? size - 2 : l.k === 'tbd' ? size - 2 : size;
        const o = this.t(TX, y, l.s, sz, color, FONT_UI, TW);
        objs.push(o);
        y += o.height + (l.k === 'body' ? 6 : 2);
      }
      if (y - Y <= maxH || size <= 12) break;
      size--;
    }
  }

  private buildText(e: Entry) {
    const out: { k: 'body' | 'tbdh' | 'tbd'; s: string }[] = e.body.map((s) => ({ k: 'body', s }));
    if (e.tbd && e.tbd.length) {
      out.push({ k: 'tbdh', s: 'TBD in the design scripts:' });
      e.tbd.forEach((s) => out.push({ k: 'tbd', s: `• ${s}` }));
    }
    return out;
  }

  update() {
    if (Controls.cancel() || Controls.key('Tab')) { this.close(); return; }
    if (Controls.key('KeyV')) { CodexState.toggle(); Sfx.select(); this.render(); return; }
    const n = Controls.nav();
    if (n === 'left') this.setSection(this.sec - 1);
    else if (n === 'right') this.setSection(this.sec + 1);
    else if (n === 'up') this.move(-1);
    else if (n === 'down') this.move(1);
  }
}
