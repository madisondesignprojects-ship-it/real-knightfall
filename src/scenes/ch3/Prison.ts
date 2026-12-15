import { shake } from '../../fx/shake';
import { FONT_UI } from '../../core/constants';
import { perk } from '../../systems/sky';
import Phaser from 'phaser';
import { RoomScene } from '../../systems/room';
import { Sfx } from '../../core/audio';
import { Music } from '../../core/audiofiles';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { houseById } from '../../core/houses';
import { FRAME } from '../../art/characters';
import { heroTexture } from '../../art/hero';
import { BIOMES, makeHomeland } from '../../art/homeland';
import { makeNpcs } from '../../art/npcs';
import { makePrison } from '../../art/prison';
import { ambient, dust, grade, light } from '../../fx/hd2d';
import { openOverlay } from '../../core/codex';
import { progress } from '../../systems/progress';
import { Coin, bump, deed, recall, remember, world } from '../../systems/world';
import { clock, passHours } from '../../systems/time';
import { notifyStanding } from '../../systems/notify';
import { CAPTOR, GIRL, JAILER } from '../../core/names';

type Mode = 'cell' | 'captive';

/**
 * Round 5, from the crime list in the script: get imprisoned, escape prison, become enslaved.
 * 'cell'    = the village gaol (after an arrest). Ways out: serve the sentence, bribe the jailer,
 *             pay double the fine, or pick the lock with a nail found in the wall.
 * 'captive' = taken by bandits after losing on the road and forced to work in chains.
 *             Ways out: work and wait, saw the chain with a flint (easier at night), or buy freedom.
 */
export class PrisonScene extends RoomScene {
  private mode: Mode = 'cell';
  private house = Save.data.hero?.house ?? 'embera';
  private timeTxt?: Phaser.GameObjects.Text;

  constructor() { super('Prison'); }

  init(data: { mode?: Mode }) { this.mode = data.mode ?? 'cell'; }

  create() {
    Music.area('prison');
    const hero = Save.data.hero!;
    this.house = hero.house;
    makePrison(this);
    makeNpcs(this, hero.house);
    heroTexture(this, hero, 'hero');
    this.world = { w: 320, h: 180 };
    if (this.mode === 'cell') this.buildCell(); else this.buildCamp();
    this.timeTxt = this.ui.add.text(940, 62, '', { fontFamily: FONT_UI, fontSize: '14px', color: '#c8d4e8', stroke: '#120d18', strokeThickness: 4 }).setOrigin(1, 0).setDepth(7);
    this.events.once('shutdown', () => this.timeTxt?.destroy());
    this.events.on('pause', () => this.timeTxt?.setVisible(false));
    this.events.on('resume', () => this.timeTxt?.setVisible(true));
    this.cameras.main.fadeIn(700, 0, 0, 0);
    this.time.delayedCall(800, () => this.run(() => this.intro()));
  }

  private get sentence() { return Math.max(0, recall('sentence')); }

  private buildCell() {
    this.add.image(0, 0, 'pr_cell').setOrigin(0).setDepth(-100);
    // the bars run back into the room at an angle (3/4 view of the cell front)
    for (let i = 0; i < 9; i++) { const y = 108 + i * 8; this.add.image(204 - i * 1.5, y, 'pr_bars').setOrigin(0.5, 1).setDepth(y); }
    this.add.image(60, 150, 'pr_cot').setOrigin(0.5, 1).setDepth(150);
    this.add.image(170, 136, 'pr_bucket').setOrigin(0.5, 1).setDepth(136);
    const jailer = this.add.sprite(262, 120, 'npc_guard', FRAME.side).setOrigin(0.5, 1).setDepth(120).setFlipX(true);
    this.add.image(262, 119, 'foot_shadow').setDepth(119);
    this.tweens.add({ targets: jailer, x: 276, duration: 4200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // moonlight from the window, and the jailer's torch
    // moonbeam: a soft shaft from the window to a pool on the floor (no longer washing out the hero)
    const beam = this.add.graphics().setDepth(9000).setBlendMode(Phaser.BlendModes.ADD);
    beam.fillStyle(0x7a90d0, 0.10).fillPoints([new Phaser.Geom.Point(120, 40), new Phaser.Geom.Point(144, 40), new Phaser.Geom.Point(118, 150), new Phaser.Geom.Point(70, 150)], true);
    light(this, 96, 146, 0.5, 0x8aa8ff, 0.22).setScale(0.6, 0.18);
    dust(this, 80, 40, 60, 100, 0xc8d8ff, 1);
    light(this, 251, 46, 0.55, 0xff9a40, 0.8, 0.25);
    light(this, 251, 120, 1.2, 0xff8a30, 0.32);
    light(this, 200, 110, 0.9, 0xff9a40, 0.18);
    ambient(this, 320, 180, 0xc2bcd8, 1);
    // warm candle by the cot
    light(this, 92, 132, 0.35, 0xffb060, 0.5, 0.2);
    grade(this, 'evening', { tilt: 0.3, vignette: 0.45 });
    this.bounds = new Phaser.Geom.Rectangle(16, 112, 172, 52);
    this.setupPlayer(110, 146, 'hero', 'down');
    this.walls.push(new Phaser.Geom.Rectangle(30, 140, 60, 10));
    this.things.push({ x: 60, y: 146, r: 18, hintY: 118, use: () => this.cot() });
    this.things.push({ x: 59, y: 112, r: 12, hintY: 80, use: () => this.stone() });
    this.things.push({ x: 184, y: 134, r: 14, hintY: 98, use: () => this.door() });
    this.things.push({ x: 132, y: 114, r: 12, hintY: 50, use: () => this.windowLook() });
  }

  private buildCamp() {
    const b = BIOMES[this.house];
    makeHomeland(this, b);
    this.add.image(-20, -10, 'hl_sky').setOrigin(0).setDepth(-300).setScale(1.2);
    this.add.image(-200, -20, 'hl_far').setOrigin(0).setDepth(-280);
    this.add.image(-400, 10, 'hl_mid').setOrigin(0).setDepth(-270);
    this.add.image(-300, 90, 'hl_ground').setOrigin(0).setDepth(-200);
    this.add.image(250, 108, 'hl_tent').setOrigin(0.5, 1).setDepth(108);
    this.add.image(200, 132, 'hl_fire').setOrigin(0.5, 1).setDepth(132);
    this.add.image(100, 140, 'pr_post').setOrigin(0.5, 1).setDepth(140);
    this.add.image(60, 118, 'pr_logs').setOrigin(0.5, 1).setDepth(118);
    [[20, 104], [300, 102], [150, 100]].forEach(([x, y]) => this.add.image(x, y, 'hl_tree').setOrigin(0.5, 1).setDepth(y));
    this.add.image(226, 133, 'foot_shadow').setDepth(133);
    this.add.sprite(226, 134, 'bandit_brute', FRAME.side).setOrigin(0.5, 1).setDepth(134).setFlipX(true);
    const night = 1 - clock().daylight;
    light(this, 200, 124, 0.55, 0xff8030, 0.8, 0.3);
    light(this, 200, 132, 1.3, 0xff7020, 0.3 + night * 0.2);
    ambient(this, 320, 180, night > 0.5 ? 0x5a6aa0 : 0xc8b8a8, 1);
    grade(this, 'evening', { tilt: 0.3, vignette: 0.5 });
    // chained to the post: a short tether
    this.bounds = new Phaser.Geom.Rectangle(70, 118, 60, 36);
    this.setupPlayer(100, 146, 'hero', 'down');
    this.chain = this.add.graphics().setDepth(139);
    this.things.push({ x: 72, y: 124, r: 16, hintY: 94, use: () => this.work() });
    this.things.push({ x: 100, y: 142, r: 10, hintY: 104, use: () => this.chainTry() });
    this.things.push({ x: 128, y: 136, r: 14, hintY: 100, use: () => this.captor() });
  }
  private chain?: Phaser.GameObjects.Graphics;

  private async intro() {
    if (this.mode === 'cell') {
      if (!recall('sentence')) remember('sentence', 1);
      bump('jailed');
      await this.say(['The cell door slams. Straw, a bucket, a barred window.', `Sentence: ${this.sentence} day${this.sentence > 1 ? 's' : ''}. ${JAILER} keeps the key. Or find another way out.`]);
      if (world().companion) await this.say(`Through the window you glimpse ${GIRL.name} outside, waiting by the gate. She is safe. She will wait.`);
      this.ui.objective('Serve your time (cot), bribe the jailer, or escape.');
    } else {
      remember('work', 0);
      await this.say(['You wake in chains at a bandit camp. They mean to work you until you drop, or sell you on.', 'Their chain-master, ' + CAPTOR + ', sets you to splitting logs.']);
      if (world().companion) await this.say(`${GIRL.name} slipped away in the fight and hid. She will find you once you are free.`);
      this.ui.objective('Work (logs), saw the chain (post), or deal with the captor.');
    }
  }

  // ---- the cell ----
  private async cot() {
    const c = await this.ui.choose(`Sleep and serve the sentence? (${this.sentence} day${this.sentence > 1 ? 's' : ''})`, ['Serve the sentence', 'Not yet']);
    if (c !== 0) return;
    this.cameras.main.fadeOut(800, 0, 0, 0);
    await this.wait(850);
    passHours(24 * this.sentence);
    const w = world();
    w.fine = 0;
    remember('sentence', 0); remember('escaped', 0); remember('banned', 0);
    notifyStanding(this, deed(this.house, 2, 'servedTime'));
    await this.ui.card(`${this.sentence || 1} day${this.sentence > 1 ? 's' : ''} later`, 'Your debt to the village is paid.', 1600);
    this.release('village', 'The jailer unlocks the door. “Your fine is cleared. Behave.” (+2 standing for serving your time)');
  }

  private async stone() {
    if (recall('nail')) return this.say('The loose stone. Nothing else behind it.');
    remember('nail');
    Sfx.blip();
    await this.say('A stone in the wall is loose. Behind it, someone left a bent iron nail.');
  }

  private lockChance() {
    const p = progress();
    return Math.min(95, 30 + Math.round(p.side.sneak * 6) + Math.floor((p.core.dex - 10) * 2) + (clock().daylight < 0.3 ? 10 : 0) + (perk('shadow_lock') ? 25 : 0));
  }

  private async door() {
    const opts = [recall('nail') ? `Pick the lock (${this.lockChance()}%)` : 'Rattle the door', 'Call the jailer', 'Leave it'];
    const c = await this.ui.choose('The cell door. A heavy lock.', opts);
    if (c === 1) return this.jailer();
    if (c !== 0) return;
    if (!recall('nail')) { Sfx.thud(); return this.say('It does not budge. You need something to work the lock with.'); }
    await this.wait(400);
    if (Math.random() * 100 < this.lockChance()) {
      Sfx.confirm();
      const p = progress(); p.side.sneak = Math.round((p.side.sneak + 0.5) * 10) / 10; Save.write();
      await this.say('Click. The door swings open. You slip past the dozing jailer and out through the yard.');
      return this.escape();
    }
    Sfx.deny();
    shake(this, 150, 0.005);
    remember('sentence', this.sentence + 1);
    if (Math.random() < 0.5) remember('nail', 0);
    notifyStanding(this, deed(this.house, -2));
    await this.say(['The nail scrapes loudly. The jailer bangs on the bars.', `“Another day for that.” Sentence: ${this.sentence} days.${recall('nail') ? '' : ' (The nail snapped.)'}`], JAILER);
  }

  private async windowLook() {
    const c = clock();
    await this.say(c.daylight < 0.3 ? 'Moonlight. The guards are fewer at night. (Lockpicking is easier after dark.)' : 'Daylight, and the sound of the village going about its day.');
  }

  private async jailer() {
    const w = world();
    const bribe = perk('tongue_palm') ? 10 : 20;
    const c = await this.ui.choose(`“What?” (You have ${w.coin} ${Coin.name}.)`, [`Pay double the fine (${w.fine * 2})`, `Bribe the jailer (${bribe})`, 'Leave'], JAILER);
    if (c === 0) {
      if (!Coin.spend(w.fine * 2)) { Sfx.deny(); return this.say('“You haven\'t got it.”', JAILER); }
      w.fine = 0; remember('sentence', 0); remember('escaped', 0); remember('banned', 0); Save.write();
      return this.release('village', '“Paid, twice over. Out you go.”');
    }
    if (c === 1) {
      if (w.coin < bribe) { Sfx.deny(); return this.say('“That\'s not enough to make me look away.”', JAILER); }
      const odds = Math.max(20, Math.min(80, w.standing[this.house]));
      Coin.spend(bribe);
      if (Math.random() * 100 < odds) { Sfx.confirm(); await this.say('The jailer pockets the coin and leaves the door unlocked. “I saw nothing.”', JAILER); return this.escape(); }
      remember('sentence', this.sentence + 1);
      return this.say(`“Trying to bribe me? That's another day.” (He kept the coin.) Sentence: ${this.sentence} days.`, JAILER);
    }
  }

  private async escape() {
    remember('escaped');
    remember('sentence', 0);
    const w = world();
    w.fine = Math.max(10, w.fine * 2);
    notifyStanding(this, deed(this.house, -4, 'escaped'));
    this.release('wild', `You are free, but wanted: the fine is now ${w.fine} ${Coin.name}, and the gate guard will know your face.`);
  }

  // ---- captivity ----
  private async work() {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    await this.wait(320);
    passHours(4);
    const n = bump('work');
    this.cameras.main.fadeIn(300, 0, 0, 0);
    if (!recall('flint') && (n >= 2 || Math.random() < 0.35)) { remember('flint'); Sfx.blip(); return this.say('Hours of splitting logs. Among the chips you palm a sharp flint.'); }
    if (n >= 4) return this.release('wild', 'After days of work the bandits grow careless and leave you unchained. You walk away into the trees.');
    await this.say(`Four hours of hauling logs. (${clock().label})`);
  }

  private chainChance() {
    const p = progress();
    return Math.min(85, 25 + Math.floor((p.core.brawn - 10) * 3) + Math.round(p.side.sneak * 4) + (clock().daylight < 0.3 ? 20 : 0));
  }

  private async chainTry() {
    if (!recall('flint')) return this.say('The chain is fixed to the post with an iron ring. You need something sharp.');
    const c = await this.ui.choose('Saw at the chain with the flint?', [`Try now (${this.chainChance()}%${clock().daylight < 0.3 ? ', night' : ', better at night'})`, 'Wait']);
    if (c !== 0) return;
    await this.wait(500);
    if (Math.random() * 100 < this.chainChance()) { Sfx.confirm(); await this.say('The worn link gives. You slip into the dark.'); return this.release('wild', 'Free. Far from the fire, Elowen runs out of the reeds to meet you.'); }
    Sfx.deny(); shake(this, 150, 0.006); remember('flint', 0);
    await this.say('“Oi!” The captor takes the flint and cuffs you. You will need to find another.', CAPTOR);
  }

  private async captor() {
    const w = world();
    const price = Math.max(10, w.coin);
    const c = await this.ui.choose('“Back to work.”', [`Buy your freedom (all your ${Coin.name}: ${w.coin})`, 'Leave'], CAPTOR);
    if (c !== 0) return;
    if (w.coin < 10) { Sfx.deny(); return this.say('“That\'s nothing. Work.”', CAPTOR); }
    Coin.spend(price);
    await this.say('The captor weighs the purse, grunts, and unlocks the ring.', CAPTOR);
    this.release('wild', 'You are free, and poorer.');
  }

  private async release(at: 'village' | 'wild', text: string) {
    await this.say(text);
    Save.data.checkpoint = 'ch3_homeland';
    Save.write();
    this.goto('Homeland', { at });
  }

  update(t: number, dt: number) {
    super.update(t, dt);
    this.timeTxt?.setText(`${clock().label}${this.mode === 'cell' ? ` · sentence ${this.sentence}d` : ''}`);
    if (this.chain) this.chain.clear().lineStyle(1, 0x8a8a98, 1).lineBetween(100, 132, this.player.x, this.player.y - 8);
    if (!this.busy && !this.ui.talking && Controls.key('KeyI')) openOverlay(this, 'Bag');
    void houseById;
  }
}
