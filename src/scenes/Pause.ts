import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { openOverlay } from '../core/codex';
import { Save } from '../core/save';
import { Music } from '../core/audiofiles';

type Item = { label: string | (() => string); act: () => void };

/** Pause menu: Resume, Journal, World Codex, Title screen. Autosave is automatic, so nothing to save here. */
export class PauseScene extends Phaser.Scene {
  private from = '';
  private idx = 0;
  private rows: Phaser.GameObjects.Text[] = [];
  private items: Item[] = [];

  constructor() {
    super('Pause');
  }

  init(data: { from?: string }) {
    this.from = data.from ?? '';
    this.idx = 0;
  }

  create() {
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.66).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.96).fillRoundedRect(GAME_W / 2 - 190, 60, 380, 460, 12);
    g.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(GAME_W / 2 - 190, 60, 380, 460, 12);
    g.lineStyle(1, COLORS.gold, 0.35).strokeRoundedRect(GAME_W / 2 - 184, 66, 368, 448, 9);
    this.add.text(GAME_W / 2, 100, 'Paused', { fontFamily: FONT_TITLE, fontSize: '34px', color: COLORS.goldText }).setOrigin(0.5);
    this.items = [
      { label: 'Resume', act: () => this.resume() },
      ...(this.mapScene() ? [{ label: 'Map (M)', act: () => this.map() }] : []),
      { label: 'Journal', act: () => this.open('Sheet') },
      ...(Save.data.hero && Save.flag('fieldWon') ? [{ label: 'Bag & Standing', act: () => this.open('Bag') }] : []),
      { label: 'World Codex', act: () => this.open('Codex') },
      { label: 'Title screen', act: () => this.toTitle() },
      { label: 'Settings', act: () => this.open('Settings') },
      { label: () => `Music: ${Music.muted ? 'Off' : 'On'} (N)`, act: () => { Music.toggle(); this.refresh(); } },
    ];
    this.rows = this.items.map((it, i) =>
      this.add.text(GAME_W / 2, 148 + i * 44, '', { fontFamily: FONT_UI, fontSize: '28px', color: COLORS.paper }).setOrigin(0.5)
        .setInteractive({ useHandCursor: true })
        .on('pointerover', () => { this.idx = i; this.refresh(); })
        .on('pointerdown', () => { this.idx = i; this.refresh(); it.act(); }),
    );
    this.add.text(GAME_W / 2, 498, 'Your progress saves automatically.', { fontFamily: FONT_UI, fontSize: '15px', color: '#7a7088' }).setOrigin(0.5);
    this.refresh();
    Controls.clear();
    Controls.navQueue.length = 0;
    this.events.on('resume', () => { Controls.clear(); Controls.navQueue.length = 0; });
  }

  private refresh() {
    this.rows.forEach((r, i) => r.setColor(i === this.idx ? COLORS.goldText : COLORS.paper).setText((i === this.idx ? '▶ ' : '') + (typeof this.items[i].label === 'function' ? (this.items[i].label as () => string)() : this.items[i].label as string)));
  }

  /** Round 13: the walkable scene underneath, if it can open the world map. */
  private mapScene() {
    if (!this.from) return null;
    const r = this.scene.get(this.from) as unknown as { openMap?: () => Promise<void> | void; run?: (f: () => Promise<void> | void) => Promise<void> };
    return r && typeof r.openMap === 'function' && typeof r.run === 'function' ? r : null;
  }

  private map() {
    const r = this.mapScene();
    this.resume();
    if (r) { const m = r.openMap!.bind(r); void r.run!(() => m()); }
  }

  private resume() {
    Sfx.select();
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }

  private open(key: 'Sheet' | 'Codex' | 'Bag' | 'Settings') {
    Sfx.select();
    openOverlay(this, key);
  }

  private toTitle() {
    Sfx.confirm();
    Controls.clear();
    if (this.from) this.scene.stop(this.from);
    this.scene.stop();
    this.scene.start('Title');
  }

  update() {
    if (Controls.key('KeyN')) { Music.toggle(); this.refresh(); }
    if (Controls.key('KeyM') && this.mapScene()) { this.map(); return; }
    if (Controls.cancel() || Controls.key('KeyP')) { this.resume(); return; }
    const n = Controls.nav();
    if (n === 'up' || n === 'down') {
      this.idx = (this.idx + (n === 'up' ? -1 : 1) + this.items.length) % this.items.length;
      Sfx.select();
      this.refresh();
    }
    if (Controls.action()) this.items[this.idx].act();
  }
}
