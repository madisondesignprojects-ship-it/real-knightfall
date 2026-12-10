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

/** Where the current build ends: the created hero, saved, waiting for the field battle (Step 5). */
export class EndScene extends Phaser.Scene {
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
      this.add.image(GAME_W / 2, 210, `banner_${house.id}`).setDisplaySize(140, 280).setAlpha(0.5);
      this.add.image(GAME_W / 2, 360, 'glow').setScale(3, 0.8).setTint(house.glow).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
      this.add.sprite(GAME_W / 2, 370, 'hero', FRAME.down).setOrigin(0.5, 1).setScale(6).play('hero_down').anims.pause();
      this.add.text(GAME_W / 2, 400, `${hero.name} of ${house.name.replace('House of the ', 'the ').replace('House ', '')}`, { fontFamily: FONT_TITLE, fontSize: '32px', color: '#f0dca8' }).setOrigin(0.5);
    }
    this.add.text(GAME_W / 2, 446, 'To be continued…', { fontFamily: FONT_TITLE, fontSize: '22px', color: '#b8a888' }).setOrigin(0.5);
    const back = this.add.text(GAME_W / 2, GAME_H - 40, Controls.isTouch ? 'Tap to return to the title' : 'Press Enter to return to the title', { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.dim }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: back, alpha: 1, delay: 2500, duration: 800 });
    grade(this, 'book', { tilt: 0, bloom: 0.4, vignette: 0.5 });
    this.cameras.main.fadeIn(1200, 0, 0, 0);
    this.time.delayedCall(2500, () => {
      Controls.clear();
      this.time.addEvent({ delay: 50, loop: true, callback: () => {
        if (Controls.action() || (Controls.isTouch && Controls.any())) { Sfx.confirm(); this.scene.start('Title'); }
      } });
    });
  }
}
