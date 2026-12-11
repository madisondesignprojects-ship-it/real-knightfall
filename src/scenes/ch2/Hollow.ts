import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { Sfx } from '../../core/audio';
import { Save } from '../../core/save';
import { FONT_TITLE, GAME_W } from '../../core/constants';
import { HOUSES } from '../../core/houses';
import { ASHED_LAND, BANDITS, REALM, ROAD } from '../../core/names';
import { sigilKey } from '../../art/sigils';
import { FLOOR_BOT, FLOOR_TOP, HH, HW, RIVER, makeHollowTextures } from '../../art/hollow';
import { ambient, dust, grade, light } from '../../fx/hd2d';
import { RoomScene } from '../../systems/room';
import { Guide } from '../../systems/guide';
import { titlePrompt } from './prompt';

/** The Margin-Keeper's name. */
export const KEEPER = 'Quill';

const PAGES: { x: number; y: number; secret?: boolean; text: string[] }[] = [
  { x: 150, y: 206, text: [`“…and the realm of ${REALM} had six great houses, and not one of them trusted the other five…”`] },
  { x: 281, y: 114, secret: true, text: ['(Found behind the paper fridge.)', `“…${BANDITS} rode the ${ROAD.replace(/^the /, '')} by night, and by day they wore honest faces…”`] },
  { x: 846, y: 220, secret: true, text: ['(Tucked in the darkest corner of the hall.)', '“…House Baylor and House Sisaliss had hated one another for so long that neither remembered why. Both would swear they did.”'] },
  { x: 1016, y: 218, text: ['“…a small girl with a pale-gold braid and a bone whistle, waiting in the dark for someone to come…”'] },
  { x: 1336, y: 116, secret: true, text: ['(Caught on a root at the edge of the light.)', `“…and beyond the hills the grey came down, and they named that land ${ASHED_LAND}. For an ember burns brightest in the dark.”`] },
];

const HALL_LINES: Record<string, string> = {
  baylor: 'A rearing bear on red. The stone is warm, like desert sand at noon.',
  sisaliss: 'A serpent and a sword on green. Somewhere, grass whispers. Below it, someone has scratched a bear and crossed it out.',
  walton: 'A bow and wheel on wheat-gold. It smells faintly of coin and harbour salt.',
  embera: 'A flame over a cracked orb. This alcove is the only warm one.',
  mithius: 'A weeping-eye crescent. Your shadow leans toward it, all on its own.',
  chosen: 'An eight-pointed star on blue. It glows a little brighter whenever you look away.',
};

/** Round 7: Chapter 2's walkable cavern between the hole and the title prompt. */
export class HollowScene extends RoomScene {
  private guide!: Guide;
  private stage = 0;
  private seen = new Set<string>();
  private areaShown = new Set<string>();

  constructor() {
    super('Hollow');
  }

  create() {
    Music.area('book');
    Save.checkpoint('ch2_hollow');
    makeHollowTextures(this);
    this.stage = 0;
    this.seen = new Set();
    this.areaShown = new Set();
    this.world = { w: HW, h: HH };
    this.bounds = new Phaser.Geom.Rectangle(14, FLOOR_TOP, HW - 28, FLOOR_BOT - FLOOR_TOP);
    this.floor = undefined;
    this.add.image(0, 0, 'hollow_bg').setOrigin(0).setDepth(-100);
    ambient(this, HW, HH, 0x8a7c92, 1);
    grade(this, 'hole', { tilt: 0.3, vignette: 0.45, bloom: 0.5 });

    this.setupPlayer(34, 168, 'shadow', 'right');
    this.cameras.main.fadeIn(900, 0, 0, 0);
    this.guide = new Guide(this);
    this.dressing();
    this.lostRoom();
    this.hall();
    this.keeper();
    this.well();
    this.pages();
    this.signs();
    this.time.delayedCall(700, () => { this.area('The Hollow Beneath the Page', 'roots'); this.advance(0); });
    this.events.once('shutdown', () => Sfx.droneStop());
    Sfx.droneStart(49);
  }

  update(t: number, dt: number) {
    super.update(t, dt);
    this.guide?.update(t);
  }

  onMove() {
    const x = this.player.x;
    if (x > 250) this.area('The Lost Room', 'lost');
    if (x > 570) this.area('Hall of Six Banners', 'hall');
    if (x > RIVER.x + RIVER.w + 4) this.area('The Far Bank', 'bank');
    if (x > 1170) this.area('The Well of Light', 'well');
    if (this.stage === 0 && x > 250) this.advance(1);
    if (this.stage === 1 && x > 570) this.advance(2);
    if (this.stage <= 2 && x > RIVER.x + RIVER.w) this.advance(3);
  }

  /** Where the gold chevron points next, with the HUD objective line. */
  private advance(stage: number) {
    this.stage = stage;
    const goals: [number, number, string][] = [
      [262, 150, 'Follow the lanterns east.'],
      [588, 150, 'Keep east, past the room that looks like home.'],
      [868, 126, `Speak to the pale figure by the ink river.`],
      [1250, 146, 'Stand in the Well of Light and look up.'],
    ];
    const [gx, gy, text] = goals[stage];
    this.guide.set(gx, gy, text);
  }

  private area(name: string, id: string) {
    if (this.areaShown.has(id)) return;
    this.areaShown.add(id);
    const ui = this.ui;
    const t = ui.add.text(GAME_W / 2, 92, name, { fontFamily: FONT_TITLE, fontSize: '30px', color: '#f0e2b8', stroke: '#120d18', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0).setDepth(6);
    const rule = ui.add.rectangle(GAME_W / 2, 116, 10, 2, 0xd9b45a).setAlpha(0).setDepth(6);
    ui.tweens.add({ targets: [t, rule], alpha: 1, duration: 700 });
    ui.tweens.add({ targets: rule, width: 260, duration: 900, ease: 'Sine.out' });
    ui.tweens.add({ targets: [t, rule], alpha: 0, delay: 2600, duration: 900, onComplete: () => { t.destroy(); rule.destroy(); } });
  }

  private prop(x: number, y: number, key: string, solid?: [number, number]) {
    const img = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(y);
    if (solid) this.wall(x - solid[0] / 2, y - solid[1], solid[0], solid[1]);
    this.add.image(x, y, 'foot_shadow').setScale(img.width / 14, 1).setAlpha(0.6).setDepth(y - 1);
    return img;
  }

  private dressing() {
    // lanterns light the path east; both banks of the river are lit to mark the bridge
    const posts: [number, number][] = [[96, 146], [210, 198], [330, 146], [470, 198], [600, 146], [740, 198], [880, 146], [956, 182], [1080, 146], [1170, 198]];
    for (const [x, y] of posts) {
      this.prop(x, y, 'hollow_lantern', [4, 3]);
      light(this, x, y - 26, 0.32, 0xffc070, 0.65, 0.18);
      light(this, x, y - 2, 0.55, 0xffb060, 0.28).setScale(0.6, 0.22);
      light(this, x, y - 14, 0.2, 0xffc070, 0.22).setScale(0.12, 0.5);
    }
    // rocks and stalagmites (never closing the way)
    const rocks: [number, number, string][] = [[60, 214], [180, 122], [400, 222], [520, 120], [700, 226], [990, 124], [1040, 224], [1120, 212], [1320, 222]].map(([x, y], i) => [x, y, i % 2 ? 'hollow_rock2' : 'hollow_rock']);
    for (const [x, y, k] of rocks) this.prop(x, y, k, k === 'hollow_rock' ? [24, 5] : [12, 4]);
    // river walls, with the page bridge left open
    this.wall(RIVER.x - 4, FLOOR_TOP - 10, RIVER.w + 8, RIVER.gapTop - FLOOR_TOP + 10);
    this.wall(RIVER.x - 4, RIVER.gapBot, RIVER.w + 8, HH - RIVER.gapBot);
    // the river glows faintly; ink motes drift down it
    light(this, RIVER.x + RIVER.w / 2, 170, 1.2, 0x5a5ad0, 0.22).setScale(0.4, 1.6);
    const ink = this.add.particles(0, 0, 'dot', { x: { min: RIVER.x + 4, max: RIVER.x + RIVER.w - 4 }, y: FLOOR_TOP - 20, speedY: { min: 14, max: 26 }, lifespan: 9000, tint: 0x9a9aff, alpha: { start: 0.7, end: 0 }, frequency: 160, blendMode: 'ADD' });
    ink.setDepth(9002);
    // paper moths and dust drifting through
    dust(this, 0, 60, HW, 160, 0xe8dcbc, 1.4);
    // a crack of daylight where the player came in
    light(this, 8, 140, 0.8, 0xffc070, 0.35).setScale(0.3, 0.9);
  }

  /** Chapter 1 bleeding through, drawn in pencil and paper. */
  private lostRoom() {
    this.prop(300, 116, 'paper_fridge', [22, 6]);
    this.things.push({ x: 300, y: 124, r: 16, hintY: 74, use: async () => {
      const i = await this.ui.choose('A fridge made of paper. Behind the pencil door: leftover pizza, drawn in loving detail.', ['Take a slice', 'Leave it']);
      await this.say(i === 0 ? ['It tastes like paper and pepperoni. Somehow, both are good.', 'Dinner is in an hour. Probably. Wherever dinner is now.'] : ['You resist. Even down here, pizza is not breakfast.']);
    } });
    this.prop(360, 194, 'paper_clock');
    this.things.push({ x: 360, y: 196, r: 14, hintY: 172, use: async () => {
      const i = await this.ui.choose('Your alarm clock, half-buried, ticking backwards. 7:15… 7:14…', ['Hit snooze', 'Wind it forward']);
      await this.say(i === 0 ? ['Five more minutes. The cave waits politely.'] : ['The hands spin and stick at midnight. Somewhere far above, a page turns.']);
    } });
    this.prop(424, 152, 'paper_bag');
    this.things.push({ x: 424, y: 156, r: 14, hintY: 130, use: () => this.say(['Your school bag. Inside: a maths worksheet with every answer erased, and half a granola bar.', 'You eat the granola bar. You leave the worksheet. Some things stay in Chapter 1.']) });
    const tv = this.prop(486, 118, 'paper_tv', [22, 5]);
    light(this, 486, 108, 0.3, 0x9ac0ff, 0.4, 0.5);
    this.tweens.add({ targets: tv, alpha: 0.85, duration: 120, yoyo: true, repeat: -1, repeatDelay: 1400 });
    this.things.push({ x: 486, y: 126, r: 16, hintY: 86, use: async () => {
      const i = await this.ui.choose('A paper television, flickering.', ['Change the channel', 'Turn it off']);
      await this.say(i === 0 ? ['Static… then, for a moment, knights on horseback charging through a field of wheat.', 'Then static again.'] : ['The screen goes dark. Your reflection in it is wearing a cloak.']);
    } });
    const note = this.prop(540, 206, 'paper_note').setVisible(!Save.flag('ch2_momNote'));
    this.things.push({ x: 540, y: 208, r: 13, hintY: 186, enabled: () => !Save.flag('ch2_momNote'), use: async () => {
      await this.say(['A note pinned to a rock, in your mother’s handwriting:', '“Dinner at six. Don’t stay up reading. Love, Mom.”']);
      const i = await this.ui.choose('', ['Fold it into your pocket', 'Leave it where it is']);
      if (i === 0) { Save.setFlag('ch2_momNote'); note.setVisible(false); }
      await this.say(i === 0 ? ['You fold it small and keep it. It feels warmer than paper should.'] : ['You leave it pinned. Someone should be able to find their way home by it.']);
    } });
  }

  /** Six empty alcoves, one sigil each: a first look at the houses before you choose. */
  private hall() {
    HOUSES.forEach((h, i) => {
      const x = 606 + i * 44;
      this.add.image(x, 104, 'alcove').setOrigin(0.5, 1).setDepth(10);
      this.add.image(x, 96, sigilKey(h.id)).setOrigin(0.5, 1).setDisplaySize(24, 29).setDepth(11);
      light(this, x, 80, 0.34, h.glow, 0.32, 0.2);
      this.things.push({ x, y: 112, r: 14, hintY: 52, use: async () => {
        this.seen.add(h.id);
        await this.say([HALL_LINES[h.id], `Carved beneath: “${h.motto}”`], h.name);
        if (this.seen.size === 6 && !Save.flag('ch2_sixSeen')) {
          Save.setFlag('ch2_sixSeen');
          await this.say('Six houses. All six alcoves are empty. The book seems to be waiting for someone to choose.');
        }
      } });
    });
  }

  private keeper() {
    const k = this.prop(868, 134, 'keeper');
    light(this, 874, 116, 0.3, 0xffd890, 0.6, 0.25);
    this.tweens.add({ targets: k, y: 133, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.things.push({ x: 868, y: 140, r: 18, hintY: 98, use: () => this.talkKeeper() });
  }

  private async talkKeeper() {
    const pages = PAGES.filter((_, i) => Save.flag(`ch2_page_${i}`)).length;
    if (!Save.flag('ch2_metKeeper')) {
      await this.say(['Another reader, fallen through the page.', `I am ${KEEPER}. I keep the margins: the places the story hasn’t written yet.`], KEEPER);
      const a = await this.ui.choose('What brings you down here?', ['I fell out of my own bedroom.', 'I’m looking for a way out.', 'Who are you, really?'], KEEPER);
      await this.say([
        'Everyone falls out of somewhere. The lucky ones land in a story.',
        'Out is up. It is always up. But you have to be asked first.',
        'A scribe who wrote one word too many, long ago. The book kept me. I don’t mind. The light is good for reading.',
      ][a], KEEPER);
      const w = await this.ui.choose('When they write you, what should they write first?', ['That I was brave.', 'That I was kind.', 'That I was clever.', 'That I came home.'], KEEPER);
      Save.setFlag(`ch2_wish_${['brave', 'kind', 'clever', 'home'][w]}`);
      await this.say([
        'Brave. Then the story will test it, early and often.',
        'Kind. That is the hardest one to keep. Keep it anyway.',
        'Clever. Good. The houses are full of clever people. Be the one who listens.',
        'Home. Then hold on to it. Stories have a way of making you forget.',
      ][w], KEEPER);
      await this.say(['Cross my bridge. Beyond it is the Well of Light. Stand in it and look up, and the story will ask you a question.', 'And if you find torn pages, read them. They are scraps of what is coming.'], KEEPER);
      Save.setFlag('ch2_metKeeper');
      this.advance(3);
      return;
    }
    if (pages >= PAGES.length && !Save.flag('ch2_quillRibbon')) {
      Save.setFlag('ch2_quillRibbon');
      await this.say(['All of them. You read closely.', 'Here: a ribbon from my own book. The story remembers readers like you.'], KEEPER);
      await this.say('(Quill ties a faded blue ribbon round your wrist.)');
      return;
    }
    const lines = [
      `You have found ${pages} of ${PAGES.length} torn pages. Some hide where nobody looks: behind things, in dark corners, at the very edge of the light.`,
      'The Well is past the bridge. Look up when you are ready. Not before.',
    ];
    await this.say(pages >= PAGES.length ? ['Go on. The light is waiting.'] : lines, KEEPER);
  }

  private well() {
    const shaft = this.add.image(1250, 0, 'shaft').setOrigin(0.5, 0).setScale(1.3, 0.96).setAlpha(0.55).setDepth(9001).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: shaft, alpha: 0.4, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    light(this, 1250, 168, 1.1, 0xfff0c8, 0.5, 0.12).setScale(1.1, 0.36);
    light(this, 1290, 110, 2.2, 0xffd890, 0.18);
    dust(this, 1210, 0, 80, 180, 0xfff0d0, 1.6);
    this.things.push({ x: 1250, y: 168, r: 22, hintY: 136, use: () => this.lookUp() });
  }

  private async lookUp() {
    this.guide.clear();
    this.ui.clearObjective();
    await this.walkTo(1250, 170, 50);
    this.face('up');
    await this.wait(500);
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(1250, 30, 2600, 'Sine.easeInOut');
    Sfx.whoosh();
    await this.wait(2200);
    cam.fadeOut(1400, 0, 0, 0);
    await this.wait(1500);
    await titlePrompt(this);
  }

  private pages() {
    PAGES.forEach((pg, i) => {
      if (Save.flag(`ch2_page_${i}`)) return;
      const img = this.add.image(pg.x, pg.y, 'torn_page').setOrigin(0.5, 1).setDepth(pg.y);
      const glint = light(this, pg.x, pg.y - 3, pg.secret ? 0.1 : 0.16, 0xfff0c8, pg.secret ? 0.35 : 0.6, 0.6);
      const t = { x: pg.x, y: pg.y, r: 12, hintY: pg.y - 14, enabled: () => !Save.flag(`ch2_page_${i}`), use: async () => {
        Save.setFlag(`ch2_page_${i}`);
        Sfx.chime();
        img.destroy(); glint.destroy();
        const n = PAGES.filter((_, j) => Save.flag(`ch2_page_${j}`)).length;
        await this.say([`Torn page (${n} of ${PAGES.length})`, ...pg.text]);
      } };
      this.things.push(t);
    });
  }

  private signs() {
    const signs: [number, number, string][] = [
      [62, 140, '← The hole you woke in.   The margins →'],
      [244, 140, 'THE LOST ROOM →  (it looks like home, but it isn’t)'],
      [574, 140, 'HALL OF SIX BANNERS →'],
      [960, 140, 'THE WELL OF LIGHT →  Follow the lanterns.'],
    ];
    for (const [x, y, text] of signs) {
      this.prop(x, y, 'hollow_sign', [6, 3]);
      this.things.push({ x, y: y + 4, r: 13, hintY: y - 26, use: () => this.say(`The sign reads: ${text}`) });
    }
  }
}
