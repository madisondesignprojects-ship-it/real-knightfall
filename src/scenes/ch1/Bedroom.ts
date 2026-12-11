import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { RoomScene } from '../../systems/room';
import { FRAME } from '../../art/characters';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { ZOOM } from '../../core/constants';
import { ambient, dust, grade, light } from '../../fx/hd2d';

type Phase = 'morning' | 'after';

export class BedroomScene extends RoomScene {
  phase: Phase = 'morning';
  private alarm!: Phaser.GameObjects.Image;
  private alarmShake?: Phaser.Tweens.Tween;
  private notes?: Phaser.GameObjects.Particles.ParticleEmitter;
  private inBed = false;

  constructor() {
    super('Bedroom');
  }

  private from = '';

  init(data: { phase?: Phase; from?: string }) {
    this.phase = data.phase ?? 'morning';
    this.from = data.from ?? '';
  }

  create() {
    Music.area('home');
    const morning = this.phase === 'morning';
    this.world = { w: 208, h: 144 };
    this.bounds = new Phaser.Geom.Rectangle(8, 50, 192, 86);
    this.add.image(0, 0, 'bedroom_bg').setOrigin(0).setDepth(-100);
    this.add.image(40, 10, morning ? 'window_morning' : 'window_afternoon').setOrigin(0).setDepth(-99);
    this.add.image(170, 14, 'door').setOrigin(0).setDepth(-99);
    this.add.image(98, 8, 'bookshelf').setOrigin(0).setDepth(54);
    const book = this.add.image(98 + 16, 8 + 17, 'kf_book').setOrigin(0).setDepth(55);
    this.add.image(12, 48, 'bed').setOrigin(0).setDepth(49);
    this.add.image(46, 54, 'nightstand').setOrigin(0).setDepth(69);
    this.alarm = this.add.image(53, 56, 'alarm').setOrigin(0.5, 1).setDepth(70);
    this.add.image(150, 64, 'desk').setOrigin(0).setDepth(94);
    this.add.image(178, 66, 'lamp').setOrigin(0.5, 1).setDepth(95);
    this.add.image(160, 88, 'chair').setOrigin(0).setDepth(104);
    this.add.image(188, 70, 'backpack').setOrigin(0).setDepth(82);

    const waking = morning && this.from !== 'stairs';
    this.setupPlayer(waking ? 27 : 181, waking ? 81 : 62, 'boy', 'down');
    this.wall(12, 50, 32, 46); // bed
    this.wall(46, 54, 16, 14); // nightstand
    this.wall(98, 50, 30, 6); // shelf foot
    this.wall(150, 66, 40, 22); // desk
    this.wall(188, 72, 11, 10); // backpack

    // sunbeam through the window with dust drifting in it
    const beamTint = morning ? 0xfff0c8 : 0xffb070;
    const beam = this.add.image(44, 36, 'beam').setOrigin(0).setDepth(9001).setAlpha(morning ? 0.35 : 0.42).setTint(beamTint).setBlendMode(Phaser.BlendModes.ADD);
    beam.setScale(morning ? 1.1 : 1.5, 1.1);
    dust(this, 48, 40, 50, 60, beamTint, 1.2);
    light(this, 58, 26, 0.6, beamTint, 0.45, 0.1);
    if (!morning) {
      ambient(this, 208, 144, 0xd8b8a8, 1);
      light(this, 178, 56, 0.5, 0xffd890, 0.5, 0.08);
      const bg = light(this, 116, 30, 0.35, 0x8ab8ff, 0.7, 0.4);
      bg.setDepth(9001);
      this.add.particles(0, 0, 'spark', {
        x: { min: 112, max: 120 }, y: { min: 22, max: 34 }, lifespan: 1200, speedY: { min: -10, max: -4 },
        scale: { start: 0.8, end: 0 }, tint: [0xffe08a, 0x9ac8ff], frequency: 260, blendMode: 'ADD',
      }).setDepth(9003);
    }
    grade(this, morning ? 'morning' : 'afternoon');
    this.cameras.main.fadeIn(900, 0, 0, 0);

    const toKitchen = async () => {
      Sfx.door();
      Save.checkpoint('ch1_kitchen_morning');
      await this.goto('Kitchen', { phase: 'morning' });
    };

    this.things.push({
      x: 53, y: 68, r: 18, hintY: 46,
      enabled: () => morning && !Save.flag('alarmOff'),
      use: async () => {
        this.face('up');
        Sfx.alarmStop();
        this.alarmShake?.stop();
        this.alarm.setAngle(0);
        this.notes?.stop();
        Save.setFlag('alarmOff');
        Sfx.thud();
        await this.say('*click* Silence. Finally.');
      },
    });
    this.things.push({
      x: 113, y: 58, r: 16, hintY: 22,
      use: async () => {
        this.face('up');
        if (morning) await this.say(['Knightfall. Your favourite book.', "It'll have to wait until after school."]);
        else await this.openBook(book);
      },
    });
    this.things.push({ x: 58, y: 54, r: 14, hintY: 12, enabled: () => !morning, use: () => this.say("The sun's still up. Not tired yet.") });
    this.things.push({ x: 160, y: 90, r: 14, hintY: 62, use: () => this.say(morning ? 'Homework. Mostly done. Mostly.' : 'Homework can wait. Everything can wait.') });
    this.things.push({ x: 150, y: 54, r: 12, hintY: 14, use: () => this.say('A knight with a sword. You drew the sword yourself.') });

    if (morning) {
      this.exits.push({ rect: new Phaser.Geom.Rectangle(172, 48, 18, 9), enabled: () => this.player.y < 57 && this.movedDistance > 4, enter: toKitchen });
      if (waking) this.wakeUp();
      else this.add.image(13, 78, 'blanket_off').setOrigin(0).setDepth(82);
    } else {
      this.things.push({ x: 181, y: 56, r: 10, hintY: 16, use: () => this.say("Mom said dinner's in a bit. Plenty of time.") });
      this.time.delayedCall(1200, () => this.ui.objective('Read Knightfall.'));
      Save.checkpoint('ch1_bedroom_after');
    }
  }

  private wakeUp() {
    this.inBed = true;
    this.busy = true;
    this.player.setFrame(FRAME.sleep).setPosition(27, 81);
    const blanket = this.add.image(13, 66, 'blanket').setOrigin(0).setDepth(82);
    if (!Save.flag('alarmOff')) {
      Sfx.alarmStart();
      this.alarmShake = this.tweens.add({ targets: this.alarm, angle: { from: -12, to: 12 }, duration: 70, yoyo: true, repeat: -1 });
      this.notes = this.add.particles(0, 0, 'note', {
        x: 53, y: 48, lifespan: 1100, speedY: { min: -26, max: -14 }, speedX: { min: -14, max: 14 }, alpha: { start: 1, end: 0 },
        tint: [0xffe08a, 0xffffff, 0xff9a7a], frequency: 350,
      }).setDepth(9004);
    }
    this.events.once('shutdown', () => Sfx.alarmStop());
    this.time.delayedCall(1400, () => {
      const cam = this.cameras.main;
      this.ui.showMoveHint((this.player.x - cam.worldView.x) * ZOOM + 130, (this.player.y - 24 - cam.worldView.y) * ZOOM);
      Controls.clear();
      const ev = this.time.addEvent({
        delay: 30, loop: true,
        callback: async () => {
          if (Math.abs(Controls.x) + Math.abs(Controls.y) < 0.1 && !Controls.action()) return;
          ev.remove();
          blanket.setTexture('blanket_off').setPosition(13, 78);
          this.player.setFrame(FRAME.side);
          await this.tween({ targets: this.player, x: 34, y: 104, duration: 380, ease: 'Quad.out' });
          this.face('down');
          this.inBed = false;
          this.busy = false;
          this.movedDistance = 0;
          this.time.delayedCall(7000, () => {
            if (this.scene.isActive() && !this.busy) this.ui.objective('Get ready for school.');
          });
        },
      });
    });
  }

  onMove() {
    if (!this.inBed && this.movedDistance > 28) this.ui.hideMoveHint();
  }

  private async openBook(book: Phaser.GameObjects.Image) {
    this.ui.clearObjective();
    await this.say('Knightfall.');
    await this.tween({ targets: book, y: book.y + 6, alpha: 0, duration: 400 });
    Sfx.shimmer();
    Save.checkpoint('ch1_book');
    await this.goto('BookOpen', {}, 900);
  }
}
