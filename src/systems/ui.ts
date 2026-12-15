import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { toggleFullscreen } from '../core/display';
import { portraitFor, exprFor } from '../art/portraits';

type Pending = { kind: 'say'; lines: string[]; idx: number; resolve: () => void } | { kind: 'choose'; options: string[]; idx: number; resolve: (i: number) => void };

/**
 * Overlay scene that always runs above the world: dialogue, choices,
 * objective note, chapter cards, letterbox bars and touch controls.
 * Rendered at full resolution with no post-processing, so text stays crisp.
 */
export class UIScene extends Phaser.Scene {
  private box!: Phaser.GameObjects.Container;
  private boxText!: Phaser.GameObjects.Text;
  private nameTag!: Phaser.GameObjects.Container;
  private nameText!: Phaser.GameObjects.Text;
  private tagG!: Phaser.GameObjects.Graphics;
  private arrow!: Phaser.GameObjects.Text;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private pending: Pending | null = null;
  private typed = 0;
  private full = '';
  private objText!: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Rectangle[] = [];
  private keysHint?: Phaser.GameObjects.Container;
  private stick?: { base: Phaser.GameObjects.Arc; knob: Phaser.GameObjects.Arc; btn: Phaser.GameObjects.Container; id: number | null; ox: number; oy: number };
  touchEnabled = true;
  private blipT = 0;
  // Round 11 (G4): animated speaker portrait
  private face!: Phaser.GameObjects.Image;
  private faceFrame!: Phaser.GameObjects.Graphics;
  private faceExpr = 0;
  private blinkT = 2500;
  private mouthT = 0;

  constructor() {
    super({ key: 'UI', active: false });
  }

  static get(scene: Phaser.Scene) {
    return scene.scene.get('UI') as UIScene;
  }

  create() {
    // letterbox
    this.bars = [
      this.add.rectangle(0, -60, GAME_W, 60, 0x000000).setOrigin(0).setDepth(5),
      this.add.rectangle(0, GAME_H, GAME_W, 60, 0x000000).setOrigin(0).setDepth(5),
    ];

    // dialogue box
    const g = this.add.graphics();
    // Round 6: richer panel: soft drop shadow, vertical gradient, double gold frame, corner studs
    g.fillStyle(0x000000, 0.35).fillRoundedRect(4, 6, 800, 118, 12);
    g.fillGradientStyle(0x2a2238, 0x2a2238, 0x14101c, 0x14101c, 0.96).fillRoundedRect(0, 0, 800, 118, 10);
    g.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(0, 0, 800, 118, 10);
    g.lineStyle(1, COLORS.gold, 0.35).strokeRoundedRect(6, 6, 788, 106, 7);
    g.fillStyle(0xffffff, 0.05).fillRect(10, 8, 780, 2);
    for (const [cx, cy] of [[10, 10], [790, 10], [10, 108], [790, 108]]) g.fillStyle(COLORS.gold, 1).fillCircle(cx, cy, 3);
    this.boxText = this.add.text(30, 16, '', { fontFamily: FONT_UI, fontSize: '24px', color: COLORS.paper, wordWrap: { width: 730 }, lineSpacing: 2 });
    this.arrow = this.add.text(770, 88, '▼', { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.goldText });
    this.tweens.add({ targets: this.arrow, y: 92, duration: 400, yoyo: true, repeat: -1 });
    this.faceFrame = this.add.graphics().fillStyle(0x000000, 0.35).fillRect(10, 12, 100, 100).lineStyle(2, COLORS.gold, 0.9).strokeRect(11, 13, 98, 98).setVisible(false);
    this.face = this.add.image(61, 63, '__DEFAULT').setDisplaySize(96, 96).setVisible(false);
    this.box = this.add.container(80, 404, [g, this.faceFrame, this.face, this.boxText, this.arrow]).setDepth(10).setVisible(false);
    const tg = this.add.graphics();
    this.tagG = tg;
    tg.fillStyle(COLORS.gold, 1).fillRoundedRect(0, 0, 160, 34, 6);
    this.nameText = this.add.text(80, 17, '', { fontFamily: FONT_UI, fontSize: '22px', color: '#1a1220', fontStyle: 'bold' }).setOrigin(0.5);
    this.nameTag = this.add.container(100, 384, [tg, this.nameText]).setDepth(11).setVisible(false);

    // objective note (a line in the boy's head, not a tutorial)
    this.objText = this.add.text(28, 24, '', { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.paper, stroke: '#120d18', strokeThickness: 5, wordWrap: { width: 760 }, lineSpacing: 2 }).setAlpha(0).setDepth(4);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.pending) {
        if (this.pending.kind === 'choose') {
          const hit = this.choiceTexts.findIndex((t) => t.getBounds().contains(p.worldX, p.worldY));
          if (hit >= 0) { this.pending.idx = hit; this.refreshChoices(); }
          else return;
        }
        Controls.pressAction();
        return;
      }
      if (!this.touchEnabled) {
        Controls.pressAny();
        return;
      }
      if (Controls.isTouch && this.stick) {
        if (p.worldX < GAME_W * 0.5) {
          this.stick.id = p.id; this.stick.ox = p.worldX; this.stick.oy = p.worldY;
          this.stick.base.setPosition(p.worldX, p.worldY).setAlpha(0.5); this.stick.knob.setPosition(p.worldX, p.worldY).setAlpha(0.8);
        } else {
          Controls.pressAction();
          this.tweens.add({ targets: this.stick.btn, scale: 0.85, duration: 60, yoyo: true });
        }
      } else {
        Controls.pressAction();
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const s = this.stick;
      if (!s || s.id !== p.id) return;
      const dx = p.worldX - s.ox, dy = p.worldY - s.oy;
      const d = Math.min(1, Math.hypot(dx, dy) / 50);
      const a = Math.atan2(dy, dx);
      s.knob.setPosition(s.ox + Math.cos(a) * d * 50, s.oy + Math.sin(a) * d * 50);
      Controls.touchX = d > 0.25 ? Math.cos(a) * d : 0;
      Controls.touchY = d > 0.25 ? Math.sin(a) * d : 0;
    });
    const release = (p: Phaser.Input.Pointer) => {
      const s = this.stick;
      if (!s || s.id !== p.id) return;
      s.id = null; Controls.touchX = 0; Controls.touchY = 0;
      s.base.setPosition(130, 420).setAlpha(0.25); s.knob.setPosition(130, 420).setAlpha(0.35);
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);

    // pause button (touch + mouse); shown only while a walkable scene is free to pause
    this.menuBtn = this.add.text(GAME_W - 22, 20, '☰', { fontFamily: FONT_UI, fontSize: '34px', color: COLORS.paper, stroke: '#120d18', strokeThickness: 5 })
      .setOrigin(1, 0).setDepth(6).setAlpha(0.7).setVisible(false).setInteractive({ useHandCursor: true });
    this.menuBtn.on('pointerdown', () => { const r = this.pausable(); if (r) r.openPause(); });
    // Round 6: fullscreen button (also in Settings)
    this.fsBtn = this.add.text(GAME_W - 70, 24, '⛶', { fontFamily: FONT_UI, fontSize: '26px', color: COLORS.paper, stroke: '#120d18', strokeThickness: 5 })
      .setOrigin(1, 0).setDepth(6).setAlpha(0.55).setInteractive({ useHandCursor: true })
      .on('pointerover', function (this: Phaser.GameObjects.Text) { this.setAlpha(1); })
      .on('pointerout', function (this: Phaser.GameObjects.Text) { this.setAlpha(0.55); })
      .on('pointerdown', () => toggleFullscreen(this.game));

    if (Controls.isTouch) {
      const base = this.add.circle(130, 420, 56, 0xffffff, 0.12).setStrokeStyle(3, 0xffffff, 0.4).setAlpha(0.25).setDepth(3);
      const knob = this.add.circle(130, 420, 24, 0xffffff, 0.5).setAlpha(0.35).setDepth(3);
      const bc = this.add.circle(0, 0, 40, COLORS.gold, 0.35).setStrokeStyle(3, 0xffffff, 0.5);
      const bt = this.add.text(0, 0, '✋', { fontSize: '30px' }).setOrigin(0.5);
      const btn = this.add.container(840, 430, [bc, bt]).setDepth(3).setAlpha(0.8);
      this.stick = { base, knob, btn, id: null, ox: 130, oy: 420 };
    }
  }

  private menuBtn!: Phaser.GameObjects.Text;
  private fsBtn!: Phaser.GameObjects.Text;

  /** The walkable scene that can be paused right now, if any. */
  private pausable(): (Phaser.Scene & { openPause(): void; busy: boolean }) | null {
    for (const sc of this.scene.manager.getScenes(true)) {
      const r = sc as unknown as { openPause?: () => void; busy?: boolean };
      if (typeof r.openPause === 'function' && !r.busy && !this.talking) return sc as never;
    }
    return null;
  }

  setTouchVisible(v: boolean) {
    if (!this.stick) return;
    [this.stick.base, this.stick.knob, this.stick.btn].forEach((o) => o.setVisible(v));
  }

  update(_t: number, dt: number) {
    // Round 13: the battle log owns the top of the screen; no objective may sit over it
    if (this.objText.alpha > 0 && this.scene.isActive('Battle')) { this.tweens.killTweensOf(this.objText); this.objText.setAlpha(0); }
    this.menuBtn?.setVisible(!!this.pausable());
    // Round 11: full-screen menus own the top-right corner (their tabs sat under the button)
    const overlay = ['Sheet', 'Codex', 'Bag', 'Settings', 'Shop'].some((k) => this.scene.isActive(k));
    this.fsBtn?.setVisible(!overlay);
    const p = this.pending;
    if (this.face?.visible && this.box.visible) {
      // blink every few seconds; flap the mouth while the line types
      this.blinkT -= dt;
      const blink = this.blinkT < 0;
      if (this.blinkT < -130) this.blinkT = 2200 + Math.random() * 2600;
      const talking = p?.kind === 'say' && this.typed < this.full.length;
      this.mouthT += dt;
      const st = blink ? 1 : talking ? [2, 3, 0, 3][Math.floor(this.mouthT / 95) % 4] : 0;
      const fr = this.faceExpr * 4 + st;
      if (this.face.frame.name !== String(fr)) this.face.setFrame(fr);
    }
    if (!p) return;
    if (p.kind === 'say') {
      if (this.typed < this.full.length) {
        this.typed = Math.min(this.full.length, this.typed + dt * 0.05);
        this.boxText.setText(this.full.slice(0, Math.floor(this.typed)));
        this.blipT -= dt;
        if (this.blipT <= 0) { Sfx.blip(); this.blipT = 70; }
        this.arrow.setVisible(false);
        if (Controls.action()) { this.typed = this.full.length; this.boxText.setText(this.full); }
        return;
      }
      this.arrow.setVisible(true);
      if (Controls.action()) {
        p.idx++;
        if (p.idx >= p.lines.length) {
          this.closeBox();
          this.pending = null;
          p.resolve();
        } else this.showLine(p.lines[p.idx]);
      }
    } else {
      const n = Controls.nav();
      if (n === 'up' || n === 'down') {
        p.idx = (p.idx + (n === 'up' ? -1 : 1) + p.options.length) % p.options.length;
        Sfx.select();
        this.refreshChoices();
      }
      const back = Controls.cancel();
      if (back) { // Esc picks the Leave/Back option; never a risky one (theft choices stay un-chosen)
        const safe = p.options.findIndex((o) => /^(leave|back)\b/i.test(o.trim()));
        p.idx = safe >= 0 ? safe : p.options.length - 1;
      }
      if (back || Controls.action()) {
        Sfx.confirm();
        this.choiceTexts.forEach((t) => t.destroy());
        this.choiceTexts = [];
        this.closeBox();
        this.pending = null;
        p.resolve(p.idx);
      }
    }
  }

  private openBox(speaker?: string) {
    this.box.setVisible(true).setAlpha(1);
    this.nameTag.setVisible(!!speaker);
    const key = portraitFor(this, speaker);
    this.face.setVisible(!!key); this.faceFrame.setVisible(!!key);
    if (key) { this.face.setTexture(key, 0).setDisplaySize(96, 96); this.boxText.setX(126).setWordWrapWidth(640); }
    else this.boxText.setX(30).setWordWrapWidth(730);
    if (speaker) {
      this.nameText.setText(speaker);
      const w = Math.max(160, Math.ceil(this.nameText.width) + 36);
      this.tagG.clear().fillStyle(0x000000, 0.3).fillRoundedRect(3, 4, w, 34, 6).fillStyle(COLORS.gold, 1).fillRoundedRect(0, 0, w, 34, 6).lineStyle(1, 0xfff0c0, 0.6).strokeRoundedRect(2, 2, w - 4, 30, 5);
      this.nameText.setX(Math.round(w / 2));
    }
    this.setTouchVisible(false);
  }

  private closeBox() {
    this.box.setVisible(false);
    this.nameTag.setVisible(false);
    this.setTouchVisible(true);
  }

  private showLine(s: string) {
    // Round 10: shrink long lines so three (or four) lines always fit the box
    this.boxText.setFontSize(24).setText(s);
    if (this.boxText.height > 96) this.boxText.setFontSize(20);
    if (this.boxText.height > 96) this.boxText.setFontSize(17);
    this.full = s;
    this.faceExpr = exprFor(s);
    this.typed = 0;
    this.boxText.setText('');
  }

  say(lines: string | string[], speaker?: string): Promise<void> {
    const arr = Array.isArray(lines) ? lines : [lines];
    Controls.clear();
    this.openBox(speaker);
    this.showLine(arr[0]);
    return new Promise((resolve) => {
      this.pending = { kind: 'say', lines: arr, idx: 0, resolve };
    });
  }

  /** Round 10 (A11): drop any open dialogue or menu (scene changes, map opening). A dropped choice answers -1. */
  reset() {
    const p = this.pending as { kind: string; resolve: (v?: number) => void } | null;
    this.pending = null;
    this.choiceTexts.forEach((t) => t.destroy());
    this.choiceTexts = [];
    this.closeBox();
    if (p) p.resolve(p.kind === 'choose' ? -1 : undefined);
  }

  choose(prompt: string, options: string[], speaker?: string): Promise<number> {
    if (this.pending) this.reset(); // never stack two menus
    Controls.clear();
    Controls.navQueue.length = 0;
    this.openBox(speaker);
    this.full = prompt;
    this.faceExpr = exprFor(prompt);
    this.typed = prompt.length;
    this.boxText.setFontSize(24).setText(prompt);
    if (this.boxText.height > 96) this.boxText.setFontSize(20);
    this.arrow.setVisible(false);
    this.choiceTexts?.forEach((t) => t.destroy()); // never leave an older menu on screen
    // Round 11: long menus pack tighter so they never climb into the coin/clock HUD (top 120px)
    const gap = Math.min(44, Math.floor(262 / options.length));
    this.choiceTexts = options.map((o, i) =>
      this.add.text(GAME_W - 110, 382 - (options.length - i) * gap, o, {
        fontFamily: FONT_UI, fontSize: options.length > 5 ? '21px' : '24px', color: COLORS.paper, backgroundColor: '#15121fee', padding: { x: 16, y: gap < 40 ? 3 : 6 },
      }).setOrigin(1, 0).setDepth(12),
    );
    return new Promise((resolve) => {
      this.pending = { kind: 'choose', options, idx: 0, resolve };
      this.refreshChoices();
    });
  }

  private refreshChoices() {
    const p = this.pending;
    if (!p || p.kind !== 'choose') return;
    this.choiceTexts.forEach((t, i) => {
      const on = i === p.idx;
      t.setText((on ? '▶ ' : '   ') + p.options[i]);
      t.setColor(on ? COLORS.goldText : COLORS.paper);
    });
  }

  get talking() {
    return !!this.pending;
  }

  objective(text: string) {
    // Round 13: never let a late objective from the scene behind land on top of the battle log
    if (this.scene.isActive('Battle')) { this.objText.setAlpha(0); return; }
    this.objText.setText('✎ ' + text);
    this.tweens.killTweensOf(this.objText);
    this.objText.setAlpha(0).setX(10);
    this.tweens.add({ targets: this.objText, alpha: 1, x: 28, duration: 600, ease: 'Sine.out' });
    this.tweens.add({ targets: this.objText, alpha: 0.85, delay: 5000, duration: 1200 });
  }

  clearObjective() {
    this.tweens.killTweensOf(this.objText);
    this.tweens.add({ targets: this.objText, alpha: 0, duration: 400 });
  }

  letterbox(on: boolean, ms = 700) {
    this.tweens.add({ targets: this.bars[0], y: on ? 0 : -60, duration: ms, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.bars[1], y: on ? GAME_H - 60 : GAME_H, duration: ms, ease: 'Sine.inOut' });
    this.setTouchVisible(!on);
  }

  /** Big centred title card. Resolves after it fades out. */
  card(title: string, sub = '', hold = 2200, waitForPress = false): Promise<void> {
    const bg = this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 1).setOrigin(0).setDepth(20).setAlpha(0);
    const t = this.add.text(GAME_W / 2, GAME_H / 2 - 18, title, { fontFamily: FONT_TITLE, fontSize: '44px', color: '#f0e2b8', align: 'center' }).setOrigin(0.5).setDepth(21).setAlpha(0);
    const s = this.add.text(GAME_W / 2, GAME_H / 2 + 36, sub, { fontFamily: FONT_TITLE, fontSize: '22px', color: '#b8a888', align: 'center' }).setOrigin(0.5).setDepth(21).setAlpha(0);
    return new Promise((resolve) => {
      this.tweens.add({ targets: bg, alpha: 1, duration: 600 });
      this.tweens.add({
        targets: [t, s], alpha: 1, duration: 1200, delay: 400,
        onComplete: () => {
          const out = () => this.tweens.add({ targets: [t, s, bg], alpha: 0, duration: 900, onComplete: () => { bg.destroy(); t.destroy(); s.destroy(); resolve(); } });
          if (waitForPress) {
            Controls.clear();
            const ev = this.time.addEvent({ delay: 50, loop: true, callback: () => { if (Controls.any()) { ev.remove(); out(); } } });
          } else this.time.delayedCall(hold, out);
        },
      });
    });
  }

  /** Arrow-key glyphs (or a drag hint on touch) that teach movement without words. */
  showMoveHint(x: number, y: number) {
    this.hideMoveHint();
    const c = this.add.container(x, y).setDepth(6);
    if (Controls.isTouch) {
      const ring = this.add.circle(0, 0, 34, 0xffffff, 0.1).setStrokeStyle(3, 0xffffff, 0.7);
      const dot = this.add.circle(0, 0, 12, 0xffffff, 0.85);
      c.add([ring, dot]);
      this.tweens.add({ targets: dot, x: 22, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    } else {
      const keys: [number, number, string][] = [[0, -40, '↑'], [-40, 0, '←'], [0, 0, '↓'], [40, 0, '→']];
      const caps = keys.map(([kx, ky, s]) => {
        const g = this.add.graphics();
        g.fillStyle(0x15121f, 0.85).fillRoundedRect(-17, -17, 34, 34, 6);
        g.lineStyle(2, COLORS.gold, 0.9).strokeRoundedRect(-17, -17, 34, 34, 6);
        const t = this.add.text(0, 0, s, { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.paper }).setOrigin(0.5);
        const cap = this.add.container(kx, ky, [g, t]);
        c.add(cap);
        return cap;
      });
      let i = 0;
      this.time.addEvent({ delay: 450, loop: true, callback: () => {
        if (!c.active) return;
        caps.forEach((k, j) => k.setScale(j === i ? 0.86 : 1).setAlpha(j === i ? 1 : 0.65));
        i = (i + 1) % caps.length;
      } });
    }
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 500 });
    this.keysHint = c;
  }

  hideMoveHint() {
    const k = this.keysHint;
    if (!k) return;
    this.keysHint = undefined;
    this.tweens.add({ targets: k, alpha: 0, duration: 400, onComplete: () => k.destroy() });
  }

  flash(color = 0xffffff, ms = 600) {
    const r = this.add.rectangle(0, 0, GAME_W, GAME_H, color, 1).setOrigin(0).setDepth(19);
    this.tweens.add({ targets: r, alpha: 0, duration: ms, onComplete: () => r.destroy() });
  }

  caption(text: string, y = GAME_H - 110, size = 30) {
    return this.add.text(GAME_W / 2, y, text, { fontFamily: FONT_UI, fontSize: `${size}px`, color: COLORS.paper, stroke: '#120d18', strokeThickness: 6, align: 'center' }).setOrigin(0.5).setDepth(8);
  }
}
