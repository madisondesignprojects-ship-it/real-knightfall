import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { RoomScene } from '../../systems/room';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { ZOOM } from '../../core/constants';
import { makeHollowTextures } from '../../art/hollow';
import { Guide } from '../../systems/guide';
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
    this.crackOpen = false;
    this.guide = undefined;
    makeHollowTextures(this);
    this.ui.clearObjective();
    this.world = { w: 320, h: 180 };
    this.bounds = new Phaser.Geom.Rectangle(40, 90, 240, 80);
    this.floor = { cx: 160, cy: 128, rx: 98, ry: 28 };
    this.add.image(0, 0, 'hole_bg').setOrigin(0).setDepth(-100);
    ambient(this, 320, 180, 0x4a3c4a, 1);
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
      void this.run(() => this.say('Cold earth on every side. Only the light above.'));
    }
  }

  private crackOpen = false;
  private guide?: Guide;

  /** Round 7: the light is too high to reach, so a draft leads east into the Hollow. */
  private async lookUp() {
    this.face('up');
    this.ui.hideMoveHint();
    await this.wait(500);
    const cam = this.cameras.main;
    cam.pan(160, 40, 2200, 'Sine.easeInOut');
    Sfx.whoosh();
    await this.wait(2400);
    await this.say(['The light is a long way up. Far too high to climb.', 'But somewhere to the east, cold air is moving.']);
    cam.pan(160, 90, 1200, 'Sine.easeInOut');
    await this.wait(1200);
    this.openCrack();
  }

  private openCrack() {
    if (this.crackOpen) return;
    this.crackOpen = true;
    Sfx.whoosh();
    const g = this.add.graphics().setDepth(5);
    g.fillStyle(0x070505, 1);
    g.fillPoints([{ x: 262, y: 96 }, { x: 268, y: 104 }, { x: 266, y: 118 }, { x: 272, y: 134 }, { x: 258, y: 140 }, { x: 254, y: 120 }, { x: 258, y: 106 }], true);
    g.lineStyle(1, 0xffc878, 0.8);
    g.strokePoints([{ x: 262, y: 96 }, { x: 268, y: 104 }, { x: 266, y: 118 }, { x: 272, y: 134 }], false);
    const glow = light(this, 264, 120, 0.5, 0xffc070, 0.5, 0.3);
    glow.setScale(0.3, 0.55);
    dust(this, 250, 96, 20, 40, 0xffd8a0, 0.8);
    this.guide = new Guide(this);
    this.guide.set(258, 112, 'Follow the draft through the crack in the east wall.');
    this.exits.push({ rect: new Phaser.Geom.Rectangle(246, 108, 20, 40), enter: () => this.goto('Hollow', undefined, 900) });
    this.things = [];
  }

  update(t: number, dt: number) {
    super.update(t, dt);
    this.guide?.update(t);
  }


}
