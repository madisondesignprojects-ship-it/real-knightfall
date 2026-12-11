import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { FONT_TITLE, ZOOM } from '../../core/constants';
import { grade, light } from '../../fx/hd2d';
import { UIScene } from '../../systems/ui';

/** Beat 7: he opens Knightfall (playable), then the pages turn by themselves (animation). */
export class BookOpenScene extends Phaser.Scene {
  constructor() {
    super('BookOpen');
  }

  create() {
    Music.area('book');
    const ui = UIScene.get(this);
    const cam = this.cameras.main;
    cam.setZoom(ZOOM).centerOn(160, 90).setRoundPixels(true);
    this.add.image(0, 0, 'desk_top').setOrigin(0);
    const lamp = light(this, 70, 30, 1.6, 0xffd090, 0.45, 0.06);
    lamp.setDepth(1);
    const cover = this.add.image(160, 92, 'book_cover').setOrigin(0.5);
    const title = this.add.text(160, 64, 'KNIGHTFALL', { fontFamily: FONT_TITLE, fontSize: '7px', color: '#f0c95a', resolution: 4 }).setOrigin(0.5);
    title.setLetterSpacing(0);
    if (title.width > 66) title.setScale(66 / title.width);
    grade(this, 'book', { tilt: 0.5 });
    cam.fadeIn(900, 0, 0, 0);
    ui.letterbox(true);
    const hint = this.add.image(212, 60, 'hint').setOrigin(0.5, 1).setAlpha(0);
    this.tweens.add({ targets: hint, alpha: 1, delay: 1000, duration: 400 });
    this.tweens.add({ targets: hint, y: 57, duration: 500, yoyo: true, repeat: -1 });
    // gentle breathing glow from inside the book
    const inner = light(this, 160, 92, 0.9, 0x9ac8ff, 0.18, 0.5);

    Controls.clear();
    let opened = false;
    const tryOpen = () => {
      if (opened) return;
      opened = true;
      hint.destroy();
      void this.open(cover, title, inner);
    };
    this.time.delayedCall(1000, () => {
      Controls.clear();
      const ev = this.time.addEvent({ delay: 30, loop: true, callback: () => { if (Controls.action()) { ev.remove(); tryOpen(); } } });
    });
  }

  private wait(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  private async open(cover: Phaser.GameObjects.Image, title: Phaser.GameObjects.Text, inner: Phaser.GameObjects.Image) {
    const ui = UIScene.get(this);
    Sfx.page();
    // the cover swings open on its spine
    cover.setOrigin(0, 0.5).setX(120);
    title.destroy();
    await new Promise<void>((r) => this.tweens.add({ targets: cover, scaleX: 0, duration: 450, ease: 'Sine.in', onComplete: () => r() }));
    cover.destroy();
    const book = this.add.image(160, 92, 'book_open');
    inner.setScale(1.4).setAlpha(0.3);
    Sfx.whoosh();
    await this.wait(700);

    const motes = this.add.particles(0, 0, 'mote', {
      x: { min: 100, max: 220 }, y: { min: 70, max: 110 }, lifespan: 1800, speedY: { min: -40, max: -12 }, speedX: { min: -18, max: 18 },
      scale: { start: 1, end: 0 }, tint: [0xffe08a, 0xffffff, 0x9ac8ff], frequency: 120, blendMode: 'ADD',
    }).setDepth(10);

    // pages flip by themselves, faster and faster
    const flips = 16;
    for (let i = 0; i < flips; i++) {
      const dur = Math.max(110, 520 - i * 34);
      const page = this.add.image(161, 92 - 45, 'page').setOrigin(0, 0).setDepth(5);
      Sfx.page();
      this.tweens.add({ targets: page, scaleX: -1, duration: dur, ease: 'Sine.inOut', onComplete: () => this.time.delayedCall(80, () => page.destroy()) });
      this.tweens.add({ targets: page, y: page.y - 3, duration: dur / 2, yoyo: true });
      inner.setAlpha(Math.min(0.95, 0.3 + i * 0.05)).setScale(1.4 + i * 0.12);
      motes.frequency = Math.max(20, 120 - i * 7);
      this.cameras.main.shake(dur, 0.0006 + i * 0.0002);
      await this.wait(dur * 0.7);
    }
    Sfx.chime();
    this.tweens.add({ targets: inner, scale: 8, alpha: 1, duration: 900, ease: 'Expo.in' });
    await this.wait(800);
    ui.flash(0xffffff, 1600);
    book.setVisible(false);
    motes.stop();
    this.cameras.main.fadeOut(400, 255, 255, 255);
    await this.wait(500);
    ui.letterbox(false);
    Save.checkpoint('ch2_hole');
    await ui.card('Chapter 1', 'Humble Beginnings — complete', 2200);
    this.scene.start('Hole');
  }
}
