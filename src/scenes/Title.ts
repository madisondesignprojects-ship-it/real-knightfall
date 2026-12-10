import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { FONT_TITLE, FONT_UI, GAME_H, GAME_W, COLORS } from '../core/constants';
import { HOUSES } from '../core/houses';
import { Save } from '../core/save';
import { resume } from '../core/flow';
import { grade } from '../fx/hd2d';
import { UIScene } from '../systems/ui';
import { openOverlay } from '../core/codex';

import { Music } from '../core/audiofiles';

export class TitleScene extends Phaser.Scene {
  private options: Phaser.GameObjects.Text[] = [];
  private labels: string[] = [];
  private idx = 0;
  private ready = false;

  constructor() {
    super('Title');
  }

  create() {
    Music.stop();
    this.ready = false;
    this.idx = 0;
    const ui = UIScene.get(this);
    ui.touchEnabled = false;
    ui.setTouchVisible(false);
    this.cameras.main.setBackgroundColor('#0b0a10');
    HOUSES.forEach((h, i) => {
      const x = GAME_W / 2 + (i - 2.5) * 150;
      const b = this.add.image(x, 250, `banner_${h.id}`).setDisplaySize(120, 240).setAlpha(0);
      this.tweens.add({ targets: b, alpha: 0.32, duration: 1600, delay: 200 + i * 120 });
      this.tweens.add({ targets: b, angle: { from: -0.8, to: 0.8 }, duration: 3000 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    });
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x0b0a10, 0.35).setOrigin(0);
    const glow = this.add.image(GAME_W / 2, 200, 'glow').setScale(5, 2.2).setTint(0xffb050).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.5, duration: 2200, yoyo: true, repeat: -1 });
    this.add.particles(0, 0, 'mote', {
      x: { min: 0, max: GAME_W }, y: GAME_H + 10, lifespan: 6000, speedY: { min: -70, max: -30 }, speedX: { min: -10, max: 10 },
      scale: { start: 2, end: 0.4 }, alpha: { start: 0.8, end: 0 }, tint: [0xffb050, 0xff7a30, 0xffe0a0], frequency: 80, blendMode: 'ADD',
    });
    const title = this.add.text(GAME_W / 2, 196, 'KNIGHTFALL', { fontFamily: FONT_TITLE, fontSize: '96px', color: '#f0dca8', fontStyle: 'bold' }).setOrigin(0.5).setAlpha(0);
    title.setShadow(0, 4, '#000000', 12, true, true);
    title.setLetterSpacing(10);
    const tag = this.add.text(GAME_W / 2, 270, 'A boy opens a book. The book opens a world.', { fontFamily: FONT_TITLE, fontSize: '22px', color: '#c8b898' }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, duration: 1800 });
    this.tweens.add({ targets: tag, alpha: 1, duration: 1800, delay: 700 });

    const hasSave = Save.load() !== null && Save.data.checkpoint !== 'ch1_bedroom_morning';
    this.hasSave = hasSave;
    this.labels = hasSave ? ['Continue', 'New story', 'World Codex'] : ['Begin', 'World Codex'];
    this.options = this.labels.map((l, i) =>
      this.add.text(GAME_W / 2, 366 + i * 44, l, { fontFamily: FONT_UI, fontSize: '28px', color: COLORS.paper }).setOrigin(0.5).setAlpha(0).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { this.idx = i; this.refresh(); this.choose(hasSave); }),
    );
    this.tweens.add({ targets: this.options, alpha: 1, duration: 900, delay: 1400, onComplete: () => { this.ready = true; Controls.clear(); } });
    this.add.text(GAME_W - 16, GAME_H - 14, 'Autosaves as you play', { fontFamily: FONT_UI, fontSize: '16px', color: '#6a6070' }).setOrigin(1, 1);
    this.refresh();
    grade(this, 'book', { tilt: 0, bloom: 0.5, vignette: 0.5 });
    this.events.once('shutdown', () => { ui.touchEnabled = true; ui.setTouchVisible(true); });
  }

  private hasSave = false;

  private refresh() {
    this.options.forEach((o, i) => o.setColor(i === this.idx ? COLORS.goldText : COLORS.paper).setText((i === this.idx ? '▶ ' : '') + this.labels[i]));
  }

  private choose(hasSave: boolean) {
    if (!this.ready) return;
    if (this.idx === this.labels.length - 1) {
      Sfx.select();
      this.events.once('resume', () => { Controls.clear(); Controls.navQueue.length = 0; });
      openOverlay(this, 'Codex');
      return;
    }
    this.ready = false;
    Sfx.confirm();
    if (!hasSave || this.idx === 1) Save.newGame();
    const cp = Save.data.checkpoint;
    Controls.clear();
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.time.delayedCall(950, () => resume(this, cp));
  }

  update() {
    if (!this.ready) return;
    const hasSave = this.hasSave;
    const n = Controls.nav();
    if (n === 'up' || n === 'down') {
      this.idx = (this.idx + (n === 'up' ? -1 : 1) + this.labels.length) % this.labels.length;
      Sfx.select();
      this.refresh();
      return;
    }
    if (Controls.key('KeyB')) { this.idx = this.labels.length - 1; this.refresh(); this.choose(hasSave); return; }
    if (Controls.action()) this.choose(hasSave);
  }
}
