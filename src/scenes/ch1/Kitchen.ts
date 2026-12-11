import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { RoomScene } from '../../systems/room';
import { FRAME } from '../../art/characters';
import { Sfx } from '../../core/audio';
import { Save } from '../../core/save';
import { dust, grade, light } from '../../fx/hd2d';

type Phase = 'morning' | 'after';

export class KitchenScene extends RoomScene {
  phase: Phase = 'morning';
  private mom!: Phaser.GameObjects.Sprite;

  constructor() {
    super('Kitchen');
  }

  init(data: { phase?: Phase }) {
    this.phase = data.phase ?? 'morning';
  }

  create() {
    Music.area('home');
    const morning = this.phase === 'morning';
    this.world = { w: 240, h: 150 };
    this.bounds = new Phaser.Geom.Rectangle(8, 56, 224, 86);
    this.add.image(0, 0, 'kitchen_bg').setOrigin(0).setDepth(-100);
    this.add.image(200, 20, 'door').setOrigin(0).setDepth(-99);
    this.add.image(60, 28, 'counter').setOrigin(0).setDepth(62);
    this.add.image(118, 31, 'pan').setOrigin(0).setDepth(63);
    this.add.image(162, 18, 'fridge').setOrigin(0).setDepth(64);
    this.add.image(96, 92, 'table').setOrigin(0).setDepth(112);
    this.add.image(82, 100, 'chair').setOrigin(0).setDepth(115).setFlipX(true);
    this.add.image(148, 100, 'chair').setOrigin(0).setDepth(115);
    const ate = Save.flag('ate');
    const plate = this.add.image(114, 97, ate || !morning ? 'plate_empty' : 'plate').setOrigin(0).setDepth(113);
    this.add.image(132, 98, 'mug').setOrigin(0).setDepth(113);
    const steam = morning && !ate ? this.add.particles(0, 0, 'dot', {
      x: { min: 116, max: 126 }, y: 98, lifespan: 1400, speedY: { min: -12, max: -6 }, speedX: { min: -2, max: 2 },
      alpha: { start: 0.7, end: 0 }, scale: { start: 1, end: 2 }, frequency: 160,
    }).setDepth(9002) : null;

    this.mom = this.add.sprite(110, 72, 'mom', FRAME.down).setOrigin(0.5, 1).setDepth(72);
    this.add.image(110, 71, 'foot_shadow').setDepth(71);
    if (morning) this.mom.setFrame(FRAME.up);

    const fromStairs = morning;
    this.setupPlayer(fromStairs ? 31 : 211, 70, 'boy', 'down');
    this.wall(60, 56, 96, 8); // counter
    this.wall(162, 56, 22, 8); // fridge
    this.wall(97, 100, 48, 14); // table
    this.wall(84, 108, 10, 6);
    this.wall(150, 108, 10, 6);
    this.wall(103, 66, 14, 7); // mom

    // morning sun spills through the front door glass, a lamp over the table
    light(this, 120, 70, 1.3, 0xffe2b0, 0.22, 0.05);
    light(this, 211, 40, 0.5, morning ? 0xfff2d0 : 0xffb070, 0.4, 0.1);
    dust(this, 90, 60, 70, 50, 0xfff0d0, 0.6);
    grade(this, morning ? 'morning' : 'afternoon', { tilt: 0.45 });
    this.cameras.main.fadeIn(700, 0, 0, 0);

    // Mom
    this.things.push({
      x: 110, y: 76, r: 18, hintY: 44,
      use: async () => {
        this.mom.setFrame(FRAME.down);
        if (!morning) await this.say("Go on up and relax, sweetie. I'll call you for dinner.", 'Mom');
        else if (!Save.flag('ate')) await this.say("Breakfast. Table. Now. You'll thank me at lunch.", 'Mom');
        else await this.say('Have a good day! Bus comes at eight.', 'Mom');
        if (morning) this.mom.setFrame(FRAME.up);
      },
    });
    // breakfast: the soft gate
    this.things.push({
      x: 121, y: 112, r: 24, hintY: 92,
      enabled: () => morning && !Save.flag('ate'),
      use: async () => {
        this.face(this.player.y < 100 ? 'down' : 'up');
        Sfx.chew();
        await this.wait(500);
        plate.setTexture('plate_empty');
        steam?.stop();
        Sfx.chew();
        Save.setFlag('ate');
        await this.say(['Toast, eggs, bacon.', 'Exactly how you like it.']);
        this.mom.setFrame(FRAME.down);
        await this.say("That's my kid. Now scoot. The bus won't wait!", 'Mom');
        this.mom.setFrame(FRAME.up);
        this.ui.objective('Walk to the bus stop.');
      },
    });
    this.things.push({ x: 173, y: 66, r: 14, hintY: 20, use: () => this.say(morning ? 'Leftover pizza. Tempting. Not for breakfast.' : 'Still leftover pizza. Dinner is in an hour. Resist.') });

    // stairs and front door
    this.exits.push({
      rect: new Phaser.Geom.Rectangle(16, 52, 30, 10),
      enabled: () => this.movedDistance > 4 && (morning || Save.flag('talked')),
      enter: async () => {
        Sfx.door();
        if (!morning) Save.checkpoint('ch1_bedroom_after');
        await this.goto('Bedroom', { phase: morning ? 'morning' : 'after', from: 'stairs' });
      },
    });
    this.exits.push({
      rect: new Phaser.Geom.Rectangle(200, 52, 22, 10),
      enabled: () => this.movedDistance > 4,
      enter: async () => {
        if (!morning) {
          await this.say("Done with outside for today.");
          await this.walkTo(this.player.x, 74);
          return;
        }
        if (!Save.flag('ate')) {
          this.mom.setFrame(FRAME.down);
          await this.say('Hey! Not so fast, mister. Breakfast first.', 'Mom');
          this.mom.setFrame(FRAME.up);
          await this.walkTo(this.player.x - 6, 76);
          this.ui.objective('Eat breakfast.');
          return;
        }
        Sfx.door();
        Save.checkpoint('ch1_street_morning');
        await this.goto('Street', { phase: 'morning' });
      },
    });

    this.time.delayedCall(800, () => this.run(() => (morning ? this.morningHello() : this.afterSchool())));
  }

  private async morningHello() {
    if (Save.flag('saidMorning')) return;
    await this.walkTo(31, 76);
    this.mom.setFrame(FRAME.down);
    await this.say(['Morning, sleepyhead!', 'Get ready for school. Breakfast is on the table.'], 'Mom');
    if (!Save.flag('alarmOff')) await this.say("And turn off that alarm next time. I can hear it from down here!", 'Mom');
    this.mom.setFrame(FRAME.up);
    Save.setFlag('saidMorning');
    this.ui.objective('Eat breakfast.');
  }

  private async afterSchool() {
    await this.walkTo(200, 78);
    this.mom.setFrame(FRAME.down);
    const pick = await this.ui.choose("You're home! How was school today?", ['Fine. Same as always.', 'Long. Really long.', 'I learned stuff. I think.'], 'Mom');
    const replies = [
      ['Same as always, huh? Well, that counts as a good day.'],
      ['Well, it is over now. You survived.'],
      ['"I think." Ha! That is the spirit.'],
    ];
    await this.say([...replies[pick], "Go on up and relax. I'll call you for dinner."], 'Mom');
    this.mom.setFrame(FRAME.down);
    Save.setFlag('talked');
    this.ui.objective('Go up to your room.');
  }
}
