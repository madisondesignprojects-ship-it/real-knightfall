import { shake } from '../../fx/shake';
import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { Sfx } from '../../core/audio';
import { Save } from '../../core/save';
import { Controls } from '../../core/controls';
import { ZOOM } from '../../core/constants';
import { houseById } from '../../core/houses';
import { FRAME } from '../../art/characters';
import { heroTexture } from '../../art/hero';
import { ambient, dust, grade, light } from '../../fx/hd2d';
import { UIScene } from '../../systems/ui';
import { SIGIL_H, SIGIL_W } from '../../art/sigils';

/** Chapter 2, beat 4 (animation): a bookshelf appears, a book falls and opens, the hero emerges. */
export class BookFallScene extends Phaser.Scene {
  constructor() {
    super('BookFall');
  }

  private wait(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  private tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((r) => this.tweens.add({ ...cfg, onComplete: () => r() }));
  }

  create() {
    Music.stop();
    const hero = Save.data.hero;
    if (!hero) {
      this.scene.start('Creation');
      return;
    }
    if (!this.textures.exists('hero')) heroTexture(this, hero, 'hero');
    const cam = this.cameras.main;
    cam.setZoom(ZOOM).centerOn(160, 96).setRoundPixels(true);
    this.add.image(0, 0, 'hole_bg').setOrigin(0).setDepth(-100);
    ambient(this, 320, 180, 0x3a2e3a, 1);
    const shaft = this.add.image(160, 0, 'shaft').setOrigin(0.5, 0).setScale(0.9, 0.74).setAlpha(0.5).setDepth(9001).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: shaft, alpha: 0.4, duration: 2600, yoyo: true, repeat: -1 });
    const pool = light(this, 160, 128, 0.9, 0xfff0c8, 0.5, 0.1);
    pool.setScale(0.9, 0.32);
    dust(this, 138, 0, 44, 140, 0xfff0d0, 1.6);
    grade(this, 'hole', { tilt: 0.4, vignette: 0.55, bloom: 0.5 });
    cam.fadeIn(1200, 0, 0, 0);
    Sfx.droneStart(65);
    this.events.once('shutdown', () => Sfx.droneStop());
    void this.play(hero.name, hero.house);
  }

  private async play(name: string, houseId: Parameters<typeof houseById>[0]) {
    const ui = UIScene.get(this);
    const house = houseById(houseId);
    ui.letterbox(true);
    await this.wait(1400);

    // 1. a bookshelf appears out of the dark
    const shelf = this.add.image(160, 116, 'shelf_old').setOrigin(0.5, 1).setAlpha(0).setDepth(116);
    const shelfGlow = light(this, 160, 90, 0.8, 0xffe0a0, 0, 0);
    const gather = this.add.particles(0, 0, 'spark', {
      emitZone: { type: 'random', source: new Phaser.Geom.Circle(160, 86, 46) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
      lifespan: 900, scale: { start: 0.2, end: 1 }, alpha: { start: 0, end: 1 }, tint: [0xffe08a, 0xffffff],
      moveToX: 160, moveToY: 86, frequency: 40, blendMode: 'ADD',
    }).setDepth(9003);
    Sfx.shimmer();
    this.tweens.add({ targets: shelfGlow, alpha: 0.5, duration: 1600 });
    await this.tween({ targets: shelf, alpha: 1, duration: 2200, ease: 'Sine.in' });
    gather.stop();
    await this.wait(700);

    // 2. one book knocks itself loose
    const book = this.add.image(160 + 0, 116 - 62 + 24 + 8, 'book_small').setDepth(117).setScale(0.75);
    for (let i = 0; i < 3; i++) {
      Sfx.tick();
      await this.tween({ targets: book, angle: i % 2 ? -12 : 12, duration: 90, yoyo: true });
      await this.wait(260);
    }
    await this.tween({ targets: book, y: book.y + 2, scale: 1, duration: 200 });
    Sfx.whoosh();
    this.tweens.add({ targets: book, angle: 400, duration: 700, ease: 'Quad.in' });
    await this.tween({ targets: book, y: 138, x: 162, duration: 700, ease: 'Quad.in' });
    book.setDepth(138).setAngle(0);
    Sfx.thud();
    shake(this, 200, 0.004);
    const puff = this.add.particles(162, 138, 'mote', {
      speed: { min: 10, max: 40 }, angle: { min: 180, max: 360 }, lifespan: 700, scale: { start: 1.2, end: 0 }, alpha: { start: 0.6, end: 0 }, tint: 0x8a7060, emitting: false,
    }).setDepth(139);
    puff.explode(16);
    await this.tween({ targets: book, y: 134, duration: 120, yoyo: true, ease: 'Quad.out' });
    await this.wait(900);

    // 3. it opens by itself
    Sfx.page();
    book.setTexture('book_small_open');
    const pageLight = light(this, 162, 132, 0.2, 0xfff0c0, 0.6, 0.2);
    pageLight.setDepth(101);
    const column = this.add.image(162, 140, 'shaft').setOrigin(0.5, 1).setScale(0.35, 0).setAlpha(0.45).setDepth(100).setBlendMode(Phaser.BlendModes.ADD).setFlipY(true);
    const flutter = this.add.particles(0, 0, 'mote', {
      x: { min: 152, max: 172 }, y: 132, lifespan: 1600, speedY: { min: -50, max: -20 }, speedX: { min: -10, max: 10 },
      scale: { start: 1.2, end: 0 }, tint: [0xffffff, 0xffe08a, house.glow], frequency: 50, blendMode: 'ADD',
    }).setDepth(9003);
    this.tweens.add({ targets: pageLight, scale: 1.2, duration: 1800, ease: 'Sine.in' });
    for (let i = 0; i < 6; i++) { Sfx.page(); await this.wait(220); }
    await this.tween({ targets: column, scaleY: 0.5, duration: 900, ease: 'Sine.out' });

    // 4. the hero rises out of the pages; the camera leans in
    this.cameras.main.pan(162, 114, 1600, 'Sine.easeInOut');
    this.cameras.main.zoomTo(5, 1600, 'Sine.easeInOut');
    const heroSpr = this.add.sprite(162, 134, 'hero', FRAME.up).setOrigin(0.5, 1).setDepth(142).setScale(1.6, 0).setTintFill(0xffffff); // round 4: a bigger hero
    const shadow = this.add.image(162, 133, 'foot_shadow').setDepth(139).setAlpha(0);
    Sfx.chime();
    await this.tween({ targets: heroSpr, scaleY: 1.6, y: 126, duration: 1400, ease: 'Sine.out' });
    ui.flash(0xfff4dc, 650);
    heroSpr.clearTint();
    flutter.stop();
    this.tweens.add({ targets: column, alpha: 0, duration: 1200 });
    this.tweens.add({ targets: pageLight, alpha: 0.2, scale: 0.4, duration: 1200 });
    await this.tween({ targets: heroSpr, y: 142, duration: 380, ease: 'Bounce.out' });
    shadow.setPosition(162, 141).setScale(1.6).setAlpha(1);
    heroSpr.setDepth(142);
    book.setDepth(130);
    Sfx.thud();
    await this.wait(700);
    // looks around
    heroSpr.setFrame(FRAME.side).setFlipX(true);
    await this.wait(700);
    heroSpr.setFrame(FRAME.side).setFlipX(false);
    await this.wait(700);
    heroSpr.setFrame(FRAME.down);
    light(this, 162, 128, 0.4, house.glow, 0.45, 0.3);
    await this.wait(600);

    const nameCap = ui.caption(name, 150, 44);
    const houseCap = ui.caption(`${house.name}  ·  “${house.motto}”`, 196, 22);
    nameCap.setAlpha(0); houseCap.setAlpha(0);
    ui.tweens.add({ targets: [nameCap, houseCap], alpha: 1, duration: 1200 });
    // house heraldry: Jacob's banner art on one side, the illustrated sigil on the other
    const bGlow = ui.add.image(112, 270, 'glow').setScale(2.2, 3.4).setTint(house.glow).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(7);
    const sGlow = ui.add.image(848, 280, 'glow').setScale(2.6, 3).setTint(house.glow).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(7);
    const bnr = ui.add.image(112, 270, `banner_${house.id}`).setDisplaySize(104, 208).setAlpha(0).setDepth(8);
    const sig = ui.add.image(848, 280, `sigil_${house.id}`).setDisplaySize(SIGIL_W * 3.4, SIGIL_H * 3.4).setAlpha(0).setDepth(8);
    ui.tweens.add({ targets: [bnr, sig], alpha: 1, duration: 1600, delay: 300 });
    ui.tweens.add({ targets: [bGlow, sGlow], alpha: 0.32, duration: 1600, delay: 300 });
    const heraldry = [bnr, sig, bGlow, sGlow];
    // hold on the named hero until the player continues
    await this.wait(2600);
    const more = ui.caption(Controls.isTouch ? 'tap' : 'press any key', 420, 16);
    more.setAlpha(0);
    ui.tweens.add({ targets: more, alpha: 0.7, duration: 800 });
    Controls.clear();
    await new Promise<void>((r) => {
      const ev = this.time.addEvent({ delay: 40, loop: true, callback: () => { if (Controls.any()) { ev.remove(); r(); } } });
    });
    ui.tweens.add({ targets: [nameCap, houseCap, more, ...heraldry], alpha: 0, duration: 800, onComplete: () => { nameCap.destroy(); houseCap.destroy(); more.destroy(); heraldry.forEach((h) => h.destroy()); } });
    ui.letterbox(false);
    Save.checkpoint('ch2_done');
    await ui.card('Chapter 2', 'How Will They Write Your Story? — complete', 2200);
    this.scene.start('Battle', { kind: 'field' });
  }
}
