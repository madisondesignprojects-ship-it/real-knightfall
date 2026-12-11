import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { RoomScene } from '../../systems/room';
import { Sfx } from '../../core/audio';
import { Save } from '../../core/save';
import { dust, grade, light, parallax, soften } from '../../fx/hd2d';
import { ZOOM } from '../../core/constants';

type Phase = 'morning' | 'afternoon';

const STOP_X = 648;
const BUS_STOP_BUS_X = STOP_X - 110; // bus door sits beside the sign

export class StreetScene extends RoomScene {
  phase: Phase = 'morning';
  private bus!: Phaser.GameObjects.Image;
  private waited = 0;
  private busState: 'none' | 'coming' | 'here' = 'none';
  private thought?: Phaser.GameObjects.Text;

  constructor() {
    super('Street');
  }

  init(data: { phase?: Phase }) {
    this.phase = data.phase ?? 'morning';
    this.waited = 0;
    this.busState = 'none';
  }

  create() {
    Music.area('home');
    const morning = this.phase === 'morning';
    const W = 760;
    this.world = { w: 760, h: 180 };
    this.bounds = new Phaser.Geom.Rectangle(0, 92, W, 44);

    // parallax layers, blurred by distance (depth of field)
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    parallax(this.add.image(0, 0, morning ? 'sky_morning' : 'sky_afternoon').setOrigin(0).setDepth(-200), 0, 0, 0, cam);
    const sun = light(this, 0, 0, morning ? 1.2 : 1.8, morning ? 0xfff4d0 : 0xffa050, 0.8);
    parallax(sun.setDepth(-190), 0.05, morning ? 70 : 250, morning ? 30 : 60, cam);
    const hills = parallax(this.add.image(0, 0, 'hills').setOrigin(0).setDepth(-180), 0.15, -10, 26, cam);
    soften(hills, 1.5);
    const town = parallax(this.add.image(0, 0, 'townrow').setOrigin(0).setDepth(-170), 0.45, -20, 24, cam);
    soften(town, 0.8);
    this.add.image(0, 90, 'street_ground').setOrigin(0).setDepth(-150);

    // main plane
    this.add.image(8, 94, 'house_angled').setOrigin(0, 1).setDepth(94);
    this.depthScale = { y0: 92, y1: 136, s0: 0.92, s1: 1.06 };
    this.add.image(132, 96, 'fence').setOrigin(0, 1).setDepth(95);
    this.add.image(180, 96, 'fence').setOrigin(0, 1).setDepth(95);
    this.add.image(118, 112, 'mailbox').setOrigin(0.5, 1).setDepth(112);
    const trees = [244, 360, 470, 560, 720];
    trees.forEach((x) => this.add.image(x, 98, 'tree').setOrigin(0.5, 1).setDepth(98));
    [300, 410, 520].forEach((x) => this.add.image(x, 100, 'bush').setOrigin(0.5, 1).setDepth(100));
    [230, 500].forEach((x) => {
      this.add.image(x, 112, 'lamppost').setOrigin(0.5, 1).setDepth(112);
      this.wall(x - 2, 109, 4, 3);
    });
    this.add.image(STOP_X + 10, 114, 'busstop').setOrigin(0.5, 1).setDepth(114);
    this.add.image(STOP_X - 26, 112, 'bench').setOrigin(0.5, 1).setDepth(112);
    this.wall(STOP_X - 40, 104, 28, 6);
    this.wall(118 - 3, 109, 6, 3);
    // only the front walk leads up to the door
    this.wall(0, 92, 88, 18);
    this.wall(106, 92, W - 106, 18);

    // foreground, out of focus and moving faster than the street
    [60, 330, 620, 880].forEach((x) => {
      const fg = parallax(this.add.image(0, 0, 'bush').setOrigin(0.5, 1).setScale(2.6).setDepth(9500).setTint(0x2a4a2e), 1.3, x, 192, cam);
      soften(fg, 2.5);
    });

    this.bus = this.add.image(-200, 174, 'bus').setOrigin(0, 1).setDepth(174);
    dust(this, 0, 60, W, 70, morning ? 0xfff2d0 : 0xffd090, 1.5);
    grade(this, morning ? 'morning' : 'afternoon', { tilt: 0.35 });
    this.cameras.main.fadeIn(800, 0, 0, 0);

    if (morning) {
      this.setupPlayer(97, 104, 'boy', 'down');
      this.things.push({ x: 97, y: 98, r: 10, hintY: 70, use: () => this.say("Mom's right. The bus won't wait.") });
      this.things.push({
        x: STOP_X + 2, y: 140, r: 16, hintY: 112,
        enabled: () => this.busState === 'here',
        use: () => this.board(),
      });
      this.time.delayedCall(900, () => this.ui.objective('Walk to the bus stop.'));
    } else {
      this.setupPlayer(STOP_X + 2, 134, 'boy', 'up');
      this.player.setVisible(false);
      this.playerShadow.setVisible(false);
      this.bus.setX(BUS_STOP_BUS_X);
      this.exits.push({ rect: new Phaser.Geom.Rectangle(88, 90, 18, 10), enter: () => this.goHome() });
      this.run(() => this.dropOff());
    }
  }

  update(t: number, dt: number) {
    super.update(t, dt);
    if (this.phase !== 'morning' || this.busState !== 'none') return;
    const atStop = Math.abs(this.player.x - STOP_X) < 44 && this.player.y > 110;
    if (atStop && !this.busy) {
      if (this.waited === 0) {
        this.ui.clearObjective();
        this.thought = this.add.text(0, 0, '...', { fontFamily: 'monospace', fontSize: '8px', color: '#ffffff', resolution: 3 }).setOrigin(0.5, 1).setDepth(9600);
      }
      this.waited += dt;
      this.thought?.setPosition(this.player.x, this.player.y - 30).setText('.'.repeat(1 + (Math.floor(this.waited / 500) % 3)));
      // Waiting is brief and real-time.
      if (this.waited > 5000) this.run(() => this.busArrives());
    } else {
      this.thought?.setText('');
    }
  }

  private async busArrives() {
    this.busState = 'coming';
    this.thought?.destroy();
    this.face('left');
    Sfx.bus();
    this.bus.setX(this.cameras.main.worldView.x - 150);
    await this.tween({ targets: this.bus, x: BUS_STOP_BUS_X, duration: 2600, ease: 'Cubic.out' });
    Sfx.hiss();
    this.busState = 'here';
  }

  private async board() {
    await this.walkTo(STOP_X + 2, 136);
    this.face('down');
    await this.tween({ targets: [this.player, this.playerShadow], alpha: 0, duration: 300 });
    Sfx.hiss();
    await this.wait(300);
    Sfx.bus();
    this.tweens.add({ targets: this.bus, x: this.bus.x + 500, duration: 2400, ease: 'Cubic.in' });
    this.cameras.main.stopFollow();
    await this.wait(1200);
    Save.checkpoint('ch1_clock');
    await this.goto('Clock', {}, 900);
  }

  private async dropOff() {
    await this.wait(900);
    Sfx.hiss();
    this.player.setAlpha(0).setVisible(true);
    this.playerShadow.setVisible(true);
    await this.tween({ targets: this.player, alpha: 1, duration: 300 });
    await this.walkTo(STOP_X + 2, 126);
    Sfx.bus();
    this.tweens.add({ targets: this.bus, x: this.bus.x + 500, duration: 2600, ease: 'Cubic.in' });
    this.face('left');
    this.ui.objective('Walk home.');
  }

  private async goHome() {
    Sfx.door();
    Save.checkpoint('ch1_kitchen_after');
    await this.goto('Kitchen', { phase: 'after' });
  }
}
