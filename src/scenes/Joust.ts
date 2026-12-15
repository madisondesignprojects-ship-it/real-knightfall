import { shake } from '../fx/shake';
import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { Music, Recorded } from '../core/audiofiles';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { Save } from '../core/save';
import { HOUSES, houseById, type HouseId } from '../core/houses';
import { FRAME } from '../art/characters';
import { heroTexture } from '../art/hero';
import { BIOMES, makeHomeland } from '../art/homeland';
import { makeNpcs, travellerHouse } from '../art/npcs';
import { grade } from '../fx/hd2d';
import { UIScene } from '../systems/ui';
import { progress } from '../systems/progress';
import { Coin, bump, deed, world } from '../systems/world';
import { notifyStanding } from '../systems/notify';
import { KNIGHT, TOURNEY } from '../core/names';

/**
 * Round 5: jousting at the summer tourney (script: "Jousting and tourneys", summer is tourney season).
 * Three passes down the tilt. A marker swings across your lance aim; strike as it crosses the
 * centre of the rival's shield. Centre = 3 points (and maybe an unhorsing), edge = 1, miss = 0.
 */
export class JoustScene extends Phaser.Scene {
  private rival!: HouseId;
  private aim = 0;
  private aimDir = 1;
  private aiming = false;
  private marker!: Phaser.GameObjects.Rectangle;
  private log!: Phaser.GameObjects.Text;
  private scoreTxt!: Phaser.GameObjects.Text;
  private me = 0;
  private them = 0;

  constructor() { super('Joust'); }

  create() {
    Music.area('tourney');
    const hero = Save.data.hero!;
    const b = BIOMES[hero.house];
    const ui = UIScene.get(this);
    ui.touchEnabled = false; ui.setTouchVisible(false); ui.clearObjective();
    this.events.once('shutdown', () => { ui.touchEnabled = true; ui.setTouchVisible(true); });
    makeHomeland(this, b); makeNpcs(this, hero.house); heroTexture(this, hero, 'hero');
    this.rival = travellerHouse(hero.house);
    this.me = 0; this.them = 0;

    this.add.image(0, 0, 'hl_sky').setOrigin(0).setScale(3);
    this.add.image(-200, 330, 'hl_far').setOrigin(0, 1).setScale(3);
    this.add.image(-1500, 300, 'hl_ground').setOrigin(0).setScale(3);
    // the stands, hung with every house's colours
    const g = this.add.graphics();
    g.fillStyle(0x5a3e28, 1).fillRect(80, 220, 800, 70);
    g.fillStyle(0x3e2a1c, 1).fillRect(80, 284, 800, 8);
    HOUSES.forEach((h, i) => {
      const x = 120 + i * 130, c = Phaser.Display.Color.HexStringToColor(h.main).color, t = Phaser.Display.Color.HexStringToColor(h.trim).color;
      g.fillStyle(c, 1).fillRect(x, 150, 36, 70).fillTriangle(x, 220, x + 36, 220, x + 18, 236);
      g.fillStyle(t, 1).fillRect(x, 150, 36, 6);
      g.fillStyle(0x2a1e14, 1).fillRect(x + 16, 120, 4, 30);
    });
    for (let i = 0; i < 40; i++) this.add.circle(100 + i * 19, 238 + (i % 3) * 12, 6, [0xc8a888, 0x8a6a5a, 0xe0c0a0][i % 3]);
    // the tilt barrier
    g.fillStyle(0x7a5a38, 1).fillRect(40, 372, 880, 10);
    for (let x = 40; x < 920; x += 60) g.fillRect(x, 372, 6, 40);

    this.heroS = this.add.sprite(140, 380, 'hero', FRAME.side).setOrigin(0.5, 1).setScale(4);
    this.heroH = this.add.sprite(140, 440, 'horse', world().horse!.coat * 2).setOrigin(0.5, 1).setScale(4);
    this.heroS.setDepth(3); this.heroH.setDepth(2.9);
    this.foeS = this.add.sprite(820, 360, 'npc_traveller', FRAME.side).setOrigin(0.5, 1).setScale(4).setFlipX(true).setDepth(1.5);
    this.foeH = this.add.sprite(820, 420, 'horse', 2).setOrigin(0.5, 1).setScale(4).setFlipX(true).setDepth(1.4);
    this.lanceA = this.add.rectangle(0, 0, 90, 4, 0xe8dcc0).setOrigin(0, 0.5).setDepth(3.1);
    this.lanceB = this.add.rectangle(0, 0, 90, 4, Phaser.Display.Color.HexStringToColor(houseById(this.rival).main).color).setOrigin(1, 0.5).setDepth(1.6);

    // HUD: the aim bar
    const pg = this.add.graphics().setDepth(10);
    pg.fillStyle(COLORS.panel, 0.94).fillRoundedRect(16, 452, GAME_W - 32, 74, 10);
    pg.lineStyle(2, COLORS.gold, 0.9).strokeRoundedRect(16, 452, GAME_W - 32, 74, 10);
    pg.fillStyle(0x3a2a2a, 1).fillRect(280, 494, 400, 14);
    pg.fillStyle(0x8a7a3a, 1).fillRect(420, 494, 120, 14);
    pg.fillStyle(0xe8c060, 1).fillRect(460, 494, 40, 14);
    this.marker = this.add.rectangle(280, 501, 4, 24, 0xffffff).setDepth(11);
    this.log = this.add.text(GAME_W / 2, 30, '', { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.paper, backgroundColor: '#15121fcc', padding: { x: 12, y: 6 }, align: 'center', wordWrap: { width: 760 } }).setOrigin(0.5, 0).setDepth(10);
    this.scoreTxt = this.add.text(40, 466, '', { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.paper }).setDepth(11);
    grade(this, 'afternoon', { tilt: 0.25, bloom: 0.3 });
    this.cameras.main.fadeIn(600, 0, 0, 0);
    this.run();
  }
  private heroS!: Phaser.GameObjects.Sprite; private heroH!: Phaser.GameObjects.Sprite;
  private foeS!: Phaser.GameObjects.Sprite; private foeH!: Phaser.GameObjects.Sprite;
  private lanceA!: Phaser.GameObjects.Rectangle; private lanceB!: Phaser.GameObjects.Rectangle;

  private wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(ms, r)); }
  private say(t: string, ms = 1200) { this.log.setText(t); return this.wait(ms); }
  private score() { this.scoreTxt.setText(`You ${this.me}  ·  ${KNIGHT[this.rival]} ${this.them}`); }

  private async run() {
    this.score();
    await this.say(`${TOURNEY[0].toUpperCase() + TOURNEY.slice(1)}. Your rival: ${KNIGHT[this.rival]} of ${houseById(this.rival).name}. Three passes: strike as the marker crosses the gold.`, 2400);
    for (let pass = 1; pass <= 3; pass++) {
      const r = await this.pass(pass);
      if (r === 'unhorsed') { this.me += 10; break; }
      if (r === 'fell') { this.them += 10; break; }
    }
    await this.finish();
  }

  private place() {
    this.lanceA.setPosition(this.heroS.x + 10, this.heroS.y - 70);
    this.lanceB.setPosition(this.foeS.x - 10, this.foeS.y - 70);
  }

  private pass(n: number): Promise<'unhorsed' | 'fell' | 'ok'> {
    return new Promise((resolve) => {
      this.heroS.x = this.heroH.x = 140; this.foeS.x = this.foeH.x = 820;
      this.place();
      this.say(`Pass ${n} of 3: ready… (Enter / tap to strike)`, 0);
      const coat = world().horse!.coat;
      this.aim = 0; this.aimDir = 1; this.aiming = true;
      Controls.clear();
      let struck: number | null = null;
      const p = progress();
      const speed = 1.4 - Math.min(0.5, (p.core.dex - 10) * 0.05); // dexterity slows the marker a little
      const tick = this.time.addEvent({ delay: 16, loop: true, callback: () => {
        this.aim += this.aimDir * 0.022 * speed * 1.2;
        if (this.aim > 1 || this.aim < 0) { this.aimDir *= -1; this.aim = Phaser.Math.Clamp(this.aim, 0, 1); }
        this.marker.x = 280 + this.aim * 400;
        this.heroS.x += 3.2; this.heroH.x = this.heroS.x; this.foeS.x -= 3.2; this.foeH.x = this.foeS.x;
        const f = Math.floor(this.time.now / 120) % 2;
        this.heroH.setFrame(coat * 2 + f); this.foeH.setFrame(2 + f);
        this.place();
        if (struck === null && (Controls.action() || this.input.activePointer.isDown)) { struck = this.aim; this.aiming = false; Sfx.select(); }
        if (this.heroS.x >= 470) {
          tick.remove();
          const off = struck === null ? 1 : Math.abs(struck - 0.5);
          const mine = off < 0.05 ? 3 : off < 0.15 ? 1 : 0;
          const skill = 0.35 + Math.min(4, p.level - 1) * 0.03;
          const roll = Math.random();
          const theirs = roll < 0.25 - skill * 0.2 ? 3 : roll < 0.75 ? 1 : 0;
          this.me += mine; this.them += theirs; this.score();
          if (!Recorded.pick(['hit', 'hit2'], 0.6)) Sfx.thud();
          shake(this, 180, mine === 3 ? 0.012 : 0.006);
          const tx = mine === 3 ? 'Your lance shatters on the centre of their shield!' : mine === 1 ? 'A glancing hit.' : struck === null ? 'You never lowered your lance.' : 'You miss.';
          const ty = theirs === 3 ? ' Their lance breaks square on yours.' : theirs === 1 ? ' They catch your shield edge.' : ' They miss.';
          if (mine === 3 && Math.random() < 0.3) {
            this.tweens.add({ targets: this.foeS, angle: -80, y: this.foeS.y + 60, duration: 500 });
            this.say(`${tx} The rival is unhorsed!`, 1800).then(() => resolve('unhorsed'));
            return;
          }
          if (theirs === 3 && mine === 0 && Math.random() < 0.3) {
            this.tweens.add({ targets: this.heroS, angle: 80, y: this.heroS.y + 60, duration: 500 });
            this.say(`${tx}${ty} You are thrown from the saddle!`, 1800).then(() => { this.heroS.setAngle(0).setY(380); resolve('fell'); });
            return;
          }
          this.say(tx + ty, 1600).then(() => resolve('ok'));
        }
      } });
    });
  }

  private async finish() {
    const won = this.me > this.them, tie = this.me === this.them;
    const own = Save.data.hero!.house;
    const t = this.add.text(GAME_W / 2, 200, won ? 'Champion' : tie ? 'A Draw' : 'Defeated', { fontFamily: FONT_TITLE, fontSize: '56px', color: won ? '#ffe8a8' : '#d8c8c8', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setDepth(20);
    if (won) {
      Coin.add(40); bump('tourneyWins'); notifyStanding(this, deed(own, 5, 'tourney'), 'Champion of the Midsummer Tilt'); Sfx.chime();
      await this.say(`The crowd roars. Prize: 40 ${Coin.name}, and +5 standing with ${houseById(own).name}.`, 2400);
    } else if (tie) await this.say('Honours even. The heralds call it a draw. (Entry fee kept.)', 2000);
    else await this.say('The crowd cheers your rival. There is always next summer.', 2000);
    t.destroy();
    Save.write();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    await this.wait(650);
    this.scene.start('Homeland', { at: 'tourney' });
  }

  update() { void this.aiming; void GAME_H; void world; }
}
