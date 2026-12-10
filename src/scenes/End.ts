import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { Save } from '../core/save';
import { houseById } from '../core/houses';
import { heroTexture } from '../art/hero';
import { FRAME } from '../art/characters';
import { grade } from '../fx/hd2d';
import { UIScene } from '../systems/ui';
import { gainXp, progress } from '../systems/progress';
import { openOverlay } from '../core/codex';
import { SIGIL_H, SIGIL_W } from '../art/sigils';

const DEBUG = typeof location !== 'undefined' && /[?&]debug\b/.test(location.search);

/**
 * Where the story currently stops (next: the field battle, build Step 5).
 * Also hosts the Step 3-4 preview: character sheet, weapon gates, first constellation.
 */
export class EndScene extends Phaser.Scene {
  private lvl!: Phaser.GameObjects.Text;
  private heroSpr?: Phaser.GameObjects.Sprite;

  constructor() {
    super('End');
  }

  create() {
    const hero = Save.data.hero;
    const ui = UIScene.get(this);
    ui.touchEnabled = false;
    ui.setTouchVisible(false);
    this.events.once('shutdown', () => { ui.touchEnabled = true; ui.setTouchVisible(true); });
    this.cameras.main.setBackgroundColor('#07050a');
    if (hero) {
      const house = houseById(hero.house);
      if (!this.textures.exists('hero')) heroTexture(this, hero, 'hero');
      this.add.image(GAME_W / 2, 190, `banner_${house.id}`).setDisplaySize(130, 260).setAlpha(0.5);
      // the illustrated sigil, held up on either side of the hero
      for (const sx of [GAME_W / 2 - 250, GAME_W / 2 + 250]) {
        this.add.image(sx, 230, 'glow').setScale(2.4).setTint(house.glow).setAlpha(0.3).setBlendMode(Phaser.BlendModes.ADD);
        const sg = this.add.image(sx, 230, `sigil_${house.id}`).setDisplaySize(SIGIL_W * 3, SIGIL_H * 3).setAlpha(0);
        this.tweens.add({ targets: sg, alpha: 1, duration: 1400, delay: 600 });
      }
      this.add.image(GAME_W / 2, 340, 'glow').setScale(3, 0.8).setTint(house.glow).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
      this.heroSpr = this.add.sprite(GAME_W / 2, 350, 'hero', FRAME.down).setOrigin(0.5, 1).setScale(6);
      this.add.text(GAME_W / 2, 378, `${hero.name} of ${house.name.replace('House of the ', 'the ').replace('House ', '')}`, { fontFamily: FONT_TITLE, fontSize: '30px', color: '#f0dca8' }).setOrigin(0.5);
    }
    this.add.text(GAME_W / 2, 418, 'To be continued…', { fontFamily: FONT_TITLE, fontSize: '20px', color: '#b8a888' }).setOrigin(0.5);
    this.lvl = this.add.text(30, 24, '', { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.paper });
    this.refresh();

    const btns: [string, string, () => void][] = [
      ['C', 'Journal', () => this.openSheet()],
      ['B', 'World Codex', () => this.openCodex()],
      ['Enter', 'Title screen', () => { Sfx.confirm(); this.scene.start('Title'); }],
    ];
    if (DEBUG) btns.splice(2, 0, ['T', 'Train (+60 XP, debug)', () => this.train()]);
    btns.forEach(([k, label, fn], i) => {
      const t = this.add.text(GAME_W / 2 + (i - (btns.length - 1) / 2) * 224, GAME_H - 56, `${Controls.isTouch ? '' : `[${k}] `}${label}`, {
        fontFamily: FONT_UI, fontSize: '18px', color: COLORS.paper, backgroundColor: '#1d1828', padding: { x: 10, y: 8 },
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setAlpha(0);
      t.on('pointerdown', fn);
      this.tweens.add({ targets: t, alpha: 1, delay: 1500 + i * 150, duration: 600 });
    });
    this.add.text(GAME_W / 2, GAME_H - 18, 'XP now comes from battle. The test-XP button is only shown with ?debug.', { fontFamily: FONT_UI, fontSize: '14px', color: '#6a6070' }).setOrigin(0.5);
    grade(this, 'book', { tilt: 0, bloom: 0.4, vignette: 0.5 });
    this.cameras.main.fadeIn(1200, 0, 0, 0);
    this.events.on('resume', () => { Controls.clear(); this.refresh(); });
    this.armed = false;
    Controls.clear();
    this.time.delayedCall(1500, () => { Controls.clear(); this.armed = true; });
  }

  private armed = false;

  private refresh() {
    const p = progress();
    this.lvl.setText(`Level ${p.level}   XP ${p.xp}/${100 * p.level}${p.statPoints || p.perkPoints ? `   ✦ ${p.statPoints} stat · ${p.perkPoints} perk point(s) to spend` : ''}`);
  }

  private openSheet() {
    Sfx.select();
    this.scene.pause();
    this.scene.launch('Sheet', { from: 'End' });
    this.scene.bringToTop('Sheet');
  }

  private openCodex() {
    Sfx.select();
    openOverlay(this, 'Codex');
  }

  private train() {
    const gained = gainXp(60);
    Sfx.select();
    const f = this.add.text(GAME_W / 2 + 70, 250, '+60 XP', { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.goldText, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5);
    this.tweens.add({ targets: f, y: 200, alpha: 0, duration: 1100, onComplete: () => f.destroy() });
    if (gained) {
      Sfx.chime();
      const t = this.add.text(GAME_W / 2, 120, `Level ${progress().level}!  +1 stat point  +1 perk point`, { fontFamily: FONT_TITLE, fontSize: '28px', color: '#ffe8a8', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5);
      this.tweens.add({ targets: t, alpha: 0, delay: 1800, duration: 800, onComplete: () => t.destroy() });
      if (this.heroSpr) {
        const b = this.add.particles(this.heroSpr.x, this.heroSpr.y - 80, 'spark', { speed: { min: 60, max: 220 }, lifespan: 900, scale: { start: 3, end: 0 }, tint: [0xffe08a, 0xffffff], blendMode: 'ADD', emitting: false });
        b.explode(50);
      }
    }
    this.refresh();
  }

  update() {
    if (!this.armed) return;
    if (Controls.key('KeyC') || Controls.key('Tab')) this.openSheet();
    else if (Controls.key('KeyB')) this.openCodex();
    else if (DEBUG && Controls.key('KeyT')) this.train();
    else if (Controls.key('Enter') || Controls.key('NumpadEnter')) { Sfx.confirm(); this.scene.start('Title'); }
  }
}
