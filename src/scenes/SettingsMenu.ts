import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { Settings, type SettingsData } from '../core/settings';
import { toggleFullscreen } from '../core/display';
import { shakeLabel } from '../fx/shake';

type Row = { label: string; key?: keyof SettingsData; act?: () => void; value?: () => string };

/** Round 6: Settings (title screen and pause menu): master / music / sound-effect volume and fullscreen. */
export class SettingsScene extends Phaser.Scene {
  private from = '';
  private idx = 0;
  private rows: Row[] = [];
  private texts: Phaser.GameObjects.Text[] = [];
  private bars!: Phaser.GameObjects.Graphics;

  constructor() { super('Settings'); }
  init(data: { from?: string }) { this.from = data.from ?? ''; this.idx = 0; }

  create() {
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.7).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    const X = GAME_W / 2 - 250, Y = 70, W = 500, H = 420;
    g.fillGradientStyle(0x231c30, 0x231c30, 0x15111d, 0x15111d, 0.98).fillRoundedRect(X, Y, W, H, 14);
    g.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(X, Y, W, H, 14);
    g.lineStyle(1, COLORS.gold, 0.35).strokeRoundedRect(X + 6, Y + 6, W - 12, H - 12, 10);
    this.add.text(GAME_W / 2, Y + 42, 'Settings', { fontFamily: FONT_TITLE, fontSize: '34px', color: COLORS.goldText }).setOrigin(0.5);
    this.rows = [
      { label: 'Master volume', key: 'master' },
      { label: 'Music', key: 'music' },
      { label: 'Sound effects', key: 'sfx' },
      { label: 'Fullscreen', act: () => { toggleFullscreen(this.game); this.time.delayedCall(250, () => this.refresh()); }, value: () => (this.scale.isFullscreen ? 'On' : 'Off') },
      { label: 'Screen shake', act: () => { const v = Settings.get().shake ?? 1; Settings.set('shake', v >= 1 ? 0 : v > 0 ? 1 : 0.5); }, value: () => shakeLabel() },
      { label: 'Back', act: () => this.close() },
    ];
    this.bars = this.add.graphics();
    this.texts = this.rows.map((r, i) => this.add.text(X + 40, Y + 92 + i * 48, '', { fontFamily: FONT_UI, fontSize: '24px', color: COLORS.paper })
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => { this.idx = i; if (r.act) r.act(); this.refresh(); }));
    // click on a bar to set it
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.rows.forEach((r, i) => {
        const y = Y + 92 + i * 48 + 14;
        if (r.key && p.worldX >= X + 260 && p.worldX <= X + 460 && Math.abs(p.worldY - y) < 16) { this.idx = i; Settings.set(r.key, (p.worldX - (X + 260)) / 200); Sfx.select(); this.refresh(); }
      });
    });
    this.add.text(GAME_W / 2, Y + H - 26, '←/→ adjust · Enter select · Esc back', { fontFamily: FONT_UI, fontSize: '15px', color: '#8a8098' }).setOrigin(0.5);
    this.refresh();
    Controls.clear(); Controls.navQueue.length = 0;
  }

  private refresh() {
    const X = GAME_W / 2 - 250, Y = 70;
    this.bars.clear();
    this.rows.forEach((r, i) => {
      const sel = i === this.idx;
      const val = r.key ? `` : r.value ? `   ${r.value()}` : '';
      this.texts[i].setText(`${sel ? '▶ ' : '  '}${r.label}${val}`).setColor(sel ? COLORS.goldText : COLORS.paper);
      if (r.key) {
        const v = Settings.get()[r.key], y = Y + 92 + i * 48 + 14;
        this.bars.fillStyle(0x0e0b14, 1).fillRoundedRect(X + 260, y - 6, 200, 12, 6);
        this.bars.fillStyle(sel ? 0xe8c060 : 0xa89070, 1).fillRoundedRect(X + 260, y - 6, Math.max(12, 200 * v), 12, 6);
        this.bars.fillStyle(0xfff4d8, 1).fillCircle(X + 260 + 200 * v, y, sel ? 9 : 7);
      }
    });
  }

  private close() {
    Sfx.select();
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }

  update() {
    if (Controls.cancel()) return this.close();
    const n = Controls.nav();
    const r = this.rows[this.idx];
    if (n === 'up' || n === 'down') { this.idx = (this.idx + (n === 'up' ? -1 : 1) + this.rows.length) % this.rows.length; Sfx.select(); this.refresh(); }
    if ((n === 'left' || n === 'right') && r.key) { Settings.set(r.key, Settings.get()[r.key] + (n === 'left' ? -0.1 : 0.1)); Sfx.select(); this.refresh(); }
    if (Controls.action() && r.act) { r.act(); this.refresh(); }
  }
}
