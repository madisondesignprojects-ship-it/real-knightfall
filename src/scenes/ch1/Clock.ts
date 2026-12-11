import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { Sfx } from '../../core/audio';
import { Save } from '../../core/save';
import { ZOOM } from '../../core/constants';
import { dust, grade, light } from '../../fx/hd2d';
import { UIScene } from '../../systems/ui';

/** Beat 5 (animation): the school day vanishes, 8:05 a.m. to 3:05 p.m. */
export class ClockScene extends Phaser.Scene {
  constructor() {
    super('Clock');
  }

  create() {
    Music.area('book');
    const ui = UIScene.get(this);
    const cam = this.cameras.main;
    cam.setZoom(ZOOM).centerOn(160, 90).setRoundPixels(true);
    this.add.image(0, 0, 'classwall').setOrigin(0);
    const sky = this.add.rectangle(232, 34, 62, 92, 0xfff2c0, 0).setOrigin(0);
    const beam = this.add.image(230, 40, 'beam').setOrigin(0).setScale(-1.6, 1.4).setAlpha(0.35).setTint(0xfff0c8).setBlendMode(Phaser.BlendModes.ADD);
    beam.setX(232);
    const sunGlow = light(this, 262, 70, 0.9, 0xfff0c8, 0.4);
    dust(this, 150, 40, 120, 100, 0xffffff, 1);
    const cx = 160, cy = 56;
    this.add.image(cx, cy, 'glow').setScale(1.1).setTint(0xffffff).setAlpha(0.15).setBlendMode(Phaser.BlendModes.ADD);
    this.add.image(cx, cy, 'clockface');
    const hour = this.add.image(cx, cy, 'hand_hour').setOrigin(0.5, 0.9);
    const min = this.add.image(cx, cy, 'hand_min').setOrigin(0.5, 0.92);
    const sec = this.add.image(cx, cy, 'hand_sec').setOrigin(0.5, 0.85);
    this.add.circle(cx, cy, 2, 0x1c1c24);
    grade(this, 'morning', { tilt: 0.5 });
    cam.fadeIn(900, 0, 0, 0);
    ui.letterbox(true);

    const caption = ui.caption('8:05 AM', 470, 40).setAlpha(0);
    this.tweens.add({ targets: caption, alpha: 1, duration: 600, delay: 600 });

    const H0 = 242.5, M0 = 30;
    hour.setAngle(H0);
    min.setAngle(M0);
    let lastTick = 0;
    const state = { p: 0 };
    this.tweens.add({
      targets: state, p: 1, delay: 1800, duration: 7000, ease: 'Cubic.inOut',
      onUpdate: () => {
        const p = state.p;
        min.setAngle(M0 + 2520 * p);
        hour.setAngle(H0 + 210 * p);
        sec.setAngle(p * 360 * 60);
        const mins = 8 * 60 + 5 + Math.round(420 * p);
        const h24 = Math.floor(mins / 60), m = mins % 60;
        const h12 = ((h24 + 11) % 12) + 1;
        caption.setText(`${h12}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`);
        if (Math.floor(p * 70) !== lastTick) { lastTick = Math.floor(p * 70); Sfx.tick(); }
        // the light swings across the room as the day goes by
        beam.setAngle(-p * 25).setTint(Phaser.Display.Color.GetColor(255, 240 - p * 70, 200 - p * 120));
        sunGlow.setTint(Phaser.Display.Color.GetColor(255, 240 - p * 70, 200 - p * 120));
        sky.setFillStyle(0xffa050, p * 0.45);
      },
      onComplete: async () => {
        Sfx.bell();
        this.tweens.add({ targets: caption, scale: 1.2, duration: 200, yoyo: true });
        this.time.delayedCall(1800, () => {
          this.tweens.add({ targets: caption, alpha: 0, duration: 600, onComplete: () => caption.destroy() });
          ui.letterbox(false);
          cam.fadeOut(900, 0, 0, 0);
          this.time.delayedCall(950, () => {
            Save.checkpoint('ch1_street_afternoon');
            this.scene.start('Street', { phase: 'afternoon' });
          });
        });
      },
    });
  }
}
