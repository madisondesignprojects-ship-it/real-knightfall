import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { RoomScene } from '../../systems/room';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { FONT_TITLE, GAME_H, GAME_W, ZOOM } from '../../core/constants';
import { ambient, dust, grade, light } from '../../fx/hd2d';

/** Chapter 2, beats 1-2: wake in the dark hole, then the title prompt. */
export class HoleScene extends RoomScene {
  private pool!: Phaser.GameObjects.Image;
  private told = false;

  constructor() {
    super('Hole');
  }

  create() {
    Music.area('book');
    this.told = false;
    this.ui.clearObjective();
    this.world = { w: 320, h: 180 };
    this.bounds = new Phaser.Geom.Rectangle(40, 90, 240, 80);
    this.floor = { cx: 160, cy: 128, rx: 98, ry: 28 };
    this.add.image(0, 0, 'hole_bg').setOrigin(0).setDepth(-100);
    ambient(this, 320, 180, 0x3a2e3a, 1);
    const shaft = this.add.image(160, 0, 'shaft').setOrigin(0.5, 0).setScale(0.9, 0.74).setAlpha(0.55).setDepth(9001).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: shaft, alpha: 0.42, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.pool = light(this, 160, 128, 0.9, 0xfff0c8, 0.55, 0.15);
    this.pool.setScale(0.9, 0.32);
    light(this, 160, 4, 0.6, 0xffffff, 0.6);
    dust(this, 138, 0, 44, 140, 0xfff0d0, 1.6);
    grade(this, 'hole', { tilt: 0.4, vignette: 0.6, bloom: 0.45 });

    this.setupPlayer(160, 134, 'shadow', 'down');
    this.player.setAngle(-90).setOrigin(0.5, 0.75);
    this.busy = true;
    this.cameras.main.fadeIn(2500, 0, 0, 0);
    Sfx.droneStart(55);
    this.events.once('shutdown', () => Sfx.droneStop());

    // the light is the only thing to approach
    this.things.push({ x: 160, y: 128, r: 12, hintY: 98, use: () => this.lookUp() });

    this.time.delayedCall(2400, () => {
      Controls.clear();
      const cam = this.cameras.main;
      this.ui.showMoveHint((160 - cam.worldView.x) * ZOOM + 130, (110 - cam.worldView.y) * ZOOM);
      const ev = this.time.addEvent({
        delay: 30, loop: true,
        callback: async () => {
          if (Math.abs(Controls.x) + Math.abs(Controls.y) < 0.1 && !Controls.action()) return;
          ev.remove();
          // the figure gets up
          Sfx.step();
          await this.tween({ targets: this.player, angle: 0, duration: 700, ease: 'Back.out' });
          this.player.setOrigin(0.5, 1);
          this.face('down');
          this.busy = false;
          this.movedDistance = 0;
          this.time.delayedCall(14000, () => {
            if (this.scene.isActive() && !this.busy) {
              this.tweens.add({ targets: this.pool, alpha: 0.9, duration: 700, yoyo: true, repeat: 3 });
            }
          });
        },
      });
    });
  }

  onMove() {
    if (this.movedDistance > 24) this.ui.hideMoveHint();
    const f = this.floor!;
    const edge = ((this.player.x - f.cx) / f.rx) ** 2 + ((this.player.y - f.cy) / f.ry) ** 2;
    if (edge > 0.85 && !this.told) {
      this.told = true;
      void this.run(() => this.say('Cold earth on every side. Nowhere to go.'));
    }
  }

  private async lookUp() {
    this.face('up');
    this.ui.hideMoveHint();
    await this.wait(600);
    const cam = this.cameras.main;
    cam.pan(160, 40, 2600, 'Sine.easeInOut');
    Sfx.whoosh();
    await this.wait(2200);
    cam.fadeOut(1400, 0, 0, 0);
    await this.wait(1500);
    await this.prompt();
  }

  /** "How will they write your story?" — held as the title moment of the game. */
  private async prompt() {
    const ui = this.ui;
    const bg = ui.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 1).setOrigin(0).setDepth(30);
    const glow = ui.add.image(GAME_W / 2, GAME_H / 2, 'glow').setScale(6, 1.6).setTint(0xffd890).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(31);
    const line = ui.add.text(GAME_W / 2, GAME_H / 2, 'How will they write your story?', { fontFamily: FONT_TITLE, fontSize: '38px', color: '#f3e4bc' }).setOrigin(0.5).setAlpha(0).setDepth(32);
    line.setLetterSpacing(10);
    Sfx.chime();
    await this.tween({ targets: glow, alpha: 0.18, duration: 2000 });
    // letter-spacing isn't animatable through a tween, so step it by hand while the line fades in
    ui.tweens.add({ targets: line, alpha: 1, duration: 2600, ease: 'Sine.out' });
    const track = { v: 10 };
    ui.tweens.add({ targets: track, v: 2, duration: 3600, ease: 'Sine.out', onUpdate: () => line.setLetterSpacing(track.v) });
    await this.wait(5200);
    const more = ui.add.text(GAME_W / 2, GAME_H - 80, Controls.isTouch ? 'tap' : 'press any key', { fontFamily: FONT_TITLE, fontSize: '18px', color: '#8a7e68' }).setOrigin(0.5).setAlpha(0).setDepth(32);
    ui.tweens.add({ targets: more, alpha: 1, duration: 900, yoyo: true, repeat: -1 });
    Controls.clear();
    ui.touchEnabled = false;
    await new Promise<void>((r) => {
      const ev = this.time.addEvent({ delay: 40, loop: true, callback: () => { if (Controls.any()) { ev.remove(); r(); } } });
    });
    ui.touchEnabled = true;
    Sfx.confirm();
    Save.checkpoint('ch2_creation');
    this.scene.start('Creation');
    ui.tweens.add({ targets: [line, more, glow], alpha: 0, duration: 1200, onComplete: () => { line.destroy(); more.destroy(); glow.destroy(); } });
    ui.tweens.add({ targets: bg, alpha: 0, duration: 1600, delay: 400, onComplete: () => bg.destroy() });
  }
}
