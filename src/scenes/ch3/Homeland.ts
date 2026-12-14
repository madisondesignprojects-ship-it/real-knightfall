import Phaser from 'phaser';
import { ghostFree, markDeed, perk, train } from '../../systems/sky';
import { HIRELINGS, roll, accuser, chainCaptives, chainUnlocked, changeTrust, elowenReact, hirePrice, inspireChance, trust, trustLabel, volunteer, type Crime, type Fighter } from '../../systems/crime';
import { currentLand, ownHouse, setLand } from '../../systems/travel';
import { hangSign, type BuildingType } from '../../art/signs';
import { RoomScene, type Interactable } from '../../systems/room';
import { Sfx } from '../../core/audio';
import { Music, Recorded } from '../../core/audiofiles';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { HOUSES, houseById, type HouseId } from '../../core/houses';
import { FRAME } from '../../art/characters';
import { heroTexture } from '../../art/hero';
import { BIOMES, HW, makeHomeland } from '../../art/homeland';
import { makeNpcs, travellerHouse } from '../../art/npcs';
import { ambient, dust, grade, light, parallax, soften } from '../../fx/hd2d';
import { openOverlay } from '../../core/codex';
import { FONT_UI, ZOOM } from '../../core/constants';
import { HORSE_COATS } from '../../art/horse';
import { progress } from '../../systems/progress';
import {
  Coin, DISTRUSTED, ITEMS, addItem, bump, catchChance, deed, deeds, equip, has, itemById, recall, remember, sellPrice, standingLabel, world,
} from '../../systems/world';
import { weaponBlock, WEAPONS } from '../../systems/progress';
import { Sky, advance, clock, passHours } from '../../systems/time';
import { notifyStanding } from '../../systems/notify';
import { HOME_LAYOUT, LANDS, landFaces, npcLine, type LandCtx } from './lands';
import { FOLK, GIRL, HERALD, KNIGHT, ROAD, TRADER, BANDITS, type Folk } from '../../core/names';

type At = 'road' | 'village' | 'wild' | 'tourney';

/**
 * The first homeland (build order Step 5, "one homeland in depth"): a village, the road and
 * the wilderness, themed by the player's own house biome. The scripts name the biomes but no
 * towns or people, so the village, its people and their lines are build placeholders.
 */
export class HomelandScene extends RoomScene {
  private at: At = 'road';
  private house!: HouseId;
  private girl?: Phaser.GameObjects.Sprite;
  private trail: { x: number; y: number }[] = [];
  private coinTxt?: Phaser.GameObjects.Text;
  private villager?: Phaser.GameObjects.Sprite;
  private horse?: Phaser.GameObjects.Sprite;
  private horsePhase = 0;
  private sky!: Sky;
  private slow = 1;
  private girlSh?: Phaser.GameObjects.Image;
  private fireflies?: Phaser.GameObjects.Particles.ParticleEmitter;
  private shafts?: Phaser.GameObjects.Graphics;
  private horseSh?: Phaser.GameObjects.Image;
  private sunGlow?: Phaser.GameObjects.Image;
  private clockTxt?: Phaser.GameObjects.Text;
  private visiting = false;
  private gTarget?: { x: number; y: number };
  private gIdle = 0;
  private barricade?: { g: Phaser.GameObjects.Graphics; wall: Phaser.Geom.Rectangle };
  private campKnown() { return !!recall('metElder') || recall('villagerTalks') > 0 || !!recall('roadWins'); }
  private girlThing?: Interactable;

  constructor() {
    super('Homeland');
  }

  init(data: { at?: At; land?: HouseId }) {
    this.at = data.at ?? 'village';
    if (data.land) setLand(data.land);
    this.trail = [];
  }

  create() {
    const hero = Save.data.hero!;
    // Round 9: the same machinery serves every land; you may be a visitor here
    this.house = currentLand();
    this.visiting = this.house !== hero.house;
    const b = BIOMES[this.house];
    const h = houseById(this.house);
    // Round 11 (G5): a foreign land has its own layout; the homeland keeps the original one
    const LD = this.visiting ? LANDS[this.house] : undefined;
    const P = LD ?? HOME_LAYOUT;
    makeHomeland(this, b);
    makeNpcs(this, this.house);
    heroTexture(this, hero, 'hero');
    this.world = { w: HW, h: 180 };
    this.bounds = new Phaser.Geom.Rectangle(4, 100, HW - 8, 50);
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);

    // parallax backdrop, blurred by distance
    parallax(this.add.image(0, 0, 'hl_sky').setOrigin(0).setDepth(-300), 0, 0, 0, cam);
    const sun = light(this, 0, 0, 1.6, b.sun, 0.7);
    this.sunGlow = sun;
    parallax(sun.setDepth(-290), 0.04, 230, 34, cam);
    soften(parallax(this.add.image(0, 0, 'hl_far').setOrigin(0).setDepth(-280), 0.12, -20, 0, cam), 1.6);
    soften(parallax(this.add.image(0, 0, 'hl_mid').setOrigin(0).setDepth(-270), 0.35, -40, 30, cam), 0.8);
    this.add.image(0, 90, 'hl_ground').setOrigin(0).setDepth(-200);

    // ---- village (x 0-470) ----
    this.sky = new Sky(this, HW, 180, !!b.snow);
    const L = (g: Phaser.GameObjects.Image) => this.sky.addLight(g);
    const cottage = (x: number, v: number) => { this.add.image(x, 102, `hl_cottage${v}`).setOrigin(0.5, 1).setDepth(102); this.wall(x - 24, 92, 48, 10); L(light(this, x - 14, 82, 0.18, 0xffc060, 0.5, 0.1)); L(light(this, x + 16, 82, 0.18, 0xffc060, 0.5, 0.1)); };
    P.cottages.forEach(([x, v]) => cottage(x, v));
    // Round 10: every building has a type and a picture sign
    const types: BuildingType[][] = [['home', 'alchemist', 'inn', 'blacksmith'], ['stable', 'temple', 'inn', 'guard']];
    P.cottages.forEach(([x], i) => hangSign(this, x + 13, 70, types[this.visiting ? 1 : 0][i % 4]));
    hangSign(this, P.stall + 16, 76, 'store', 105);
    // Round 6: chimney smoke drifting with the wind
    for (const [x] of P.cottages) this.add.particles(x + 12, 58, 'mote', { speedY: { min: -9, max: -5 }, speedX: { min: 2, max: 6 }, scale: { start: 1.2, end: 3.5 }, alpha: { start: 0.35, end: 0 }, lifespan: 4200, frequency: 420, tint: 0xd8d4d0 }).setDepth(101);
    this.add.image(P.stall, 104, 'hl_stall').setOrigin(0.5, 1).setDepth(104); this.wall(P.stall - 22, 96, 44, 8);
    this.add.image(P.well[0], P.well[1] - 4, 'hl_well').setOrigin(0.5, 1).setDepth(P.well[1] - 4); this.wall(P.well[0] - 10, P.well[1] - 10, 20, 6);
    for (const x of P.lanterns) { this.add.image(x, 106, 'hl_lantern').setOrigin(0.5, 1).setDepth(106); L(light(this, x, 74, 0.35, 0xffb050, 0.55, 0.15)); L(light(this, x, 104, 0.6, 0xffa040, 0.3)); }
    this.add.image(486, 110, 'hl_sign').setOrigin(0.5, 1).setDepth(110);
    // ---- road (470-860) and wilderness (860+) ----
    const trees = [520, 590, 760, 880, 930, 975, 1010, 1060, 1100, 1190, 1225];
    trees.forEach((x, i) => { this.add.image(x, 99 + (i % 3), 'hl_tree').setOrigin(0.5, 1).setDepth(99); });
    [[960, 146], [1040, 148], [1130, 147], [560, 148]].forEach(([x, y]) => { this.add.image(x, y, 'hl_tree').setOrigin(0.5, 1).setDepth(y); this.wall(x - 2, y - 3, 4, 3); });
    [[700, 146], [900, 112], [1080, 142], [620, 104]].forEach(([x, y]) => { this.add.image(x, y, 'hl_rock').setOrigin(0.5, 1).setDepth(y); this.wall(x - 6, y - 4, 12, 4); });
    for (let i = 0; i < 40; i++) { const x = 480 + ((i * 97) % 760), y = 104 + ((i * 37) % 44); this.add.image(x, y, 'hl_tuft').setOrigin(0.5, 1).setDepth(y - 1); }
    // Round 6 detail: wildflowers and pebbles along the verges
    const fl = [0xe8d060, 0xe07a9a, 0xb0a0f0, 0xffffff];
    for (let i = 0; i < 90; i++) { const x = (i * 131) % HW, y = 102 + ((i * 53) % 48); if (x > 190 && x < 300 && y < 125) continue; this.add.rectangle(x, y, 1, 1, i % 3 ? fl[i % 4] : 0x8a7a68).setDepth(-150); }
    if (!this.visiting) { this.add.image(668, 118, 'hl_cart').setOrigin(0.5, 1).setDepth(118).setAngle(this.helpedCart() ? 0 : 8); this.wall(650, 112, 36, 6); }
    LD?.draw(this);
    this.add.image(1168, 104, 'hl_tent').setOrigin(0.5, 1).setDepth(104); this.wall(1146, 96, 46, 8);
    this.add.image(1140, 116, 'hl_fire').setOrigin(0.5, 1).setDepth(116);
    L(light(this, 1140, 108, 0.5, 0xff8030, 0.7, 0.3)); L(light(this, 1140, 118, 1.1, 0xff7020, 0.35));

    // foreground, out of focus
    [40, 620, 1000, 1500].forEach((x) => soften(parallax(this.add.image(0, 0, 'hl_tree').setOrigin(0.5, 1).setScale(2.2).setDepth(9500).setTint(0x4a5060).setAlpha(0.85), 1.3, x, 196, cam), 2.5));

    if (b.mood === 'evening') ambient(this, HW, 180, b.ambient, 1);
    dust(this, 0, 40, HW, 110, b.snow ? 0xffffff : 0xfff2d0, b.snow ? 3 : 1.2);
    // fireflies come out after dark (not in winter or the frozen north)
    // sun shafts through the trees by day
    this.shafts = this.add.graphics().setDepth(9003).setBlendMode(Phaser.BlendModes.ADD);
    for (const x of [140, 520, 760, 1010, 1180]) { this.shafts.fillStyle(b.sun, 0.07).fillPoints([new Phaser.Geom.Point(x, 0), new Phaser.Geom.Point(x + 22, 0), new Phaser.Geom.Point(x - 18, 150), new Phaser.Geom.Point(x - 52, 150)], true); }
    this.fireflies = this.add.particles(0, 0, 'dot', { x: { min: 0, max: HW }, y: { min: 96, max: 150 }, lifespan: { min: 2500, max: 4500 }, speedX: { min: -6, max: 6 }, speedY: { min: -5, max: 3 }, scale: { min: 1, max: 1.6 }, alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.max(0, Math.sin(t * Math.PI * 3)) }, tint: 0xd8ff80, frequency: 90, blendMode: 'ADD' }).setDepth(9005);
    grade(this, b.mood, { tilt: 0.35 });
    cam.fadeIn(800, 0, 0, 0);
    Music.area(this.visiting ? `land_${this.house}` : 'homeland');

    // ---- people ----
    const npc = (key: string, x: number, y: number, face: 'down' | 'side' = 'down', flip = false) => {
      this.add.image(x, y - 0.5, 'foot_shadow').setDepth(y - 0.5);
      return this.add.sprite(x, y, key, face === 'down' ? FRAME.down : FRAME.side).setOrigin(0.5, 1).setDepth(y).setFlipX(flip);
    };
    npc('npc_merchant', P.stall, 108);
    npc('npc_elder', P.elder[0], P.elder[1] - 4);
    npc('npc_guard', 470, 116, 'side', false);
    this.villager = npc('npc_villager', P.walk[0], 128);
    this.tweens.add({ targets: this.villager, x: P.walk[1], duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onYoyo: () => this.villager!.setFlipX(true), onRepeat: () => this.villager!.setFlipX(false) });
    this.villager.play('npc_villager_side');
    if (recall('villagerGone') === clock().day + 1) this.time.delayedCall(0, () => this.hideVillager());
    npc('npc_traveller', 694, 122, 'side', true);
    // Round 5: the summer tourney. A herald and a banner on the road, in summer only.
    if (clock().season === 'Summer') {
      this.add.rectangle(584, 92, 2, 26, 0x3a2a1c).setOrigin(0.5, 1).setDepth(92);
      this.add.rectangle(585, 68, 14, 10, Phaser.Display.Color.HexStringToColor(h.main).color).setOrigin(0, 0).setDepth(92);
      npc('npc_guard', 596, 118, 'down');
    }

    const start = this.at === 'tourney' ? { x: 600, y: 132 } : this.at === 'road' ? { x: 1215, y: 126 } : this.at === 'wild' ? { x: 1110, y: 130 } : { x: 340, y: 138 };
    this.setupPlayer(start.x, start.y, 'hero', this.at === 'village' ? 'down' : 'left');
    if (world().companion) {
      this.girl = this.add.sprite(start.x + 14, start.y - 2, 'npc_girl', FRAME.side).setOrigin(0.5, 1).setFlipX(true).setScale(0.85);
      this.add.existing(this.girl);
    }

    // ---- the horse (step 6, started; placeholder) ----
    const hs = this.horseState();
    this.horse = this.add.sprite(hs.owned ? start.x - 16 : 388, hs.owned ? start.y : 112, 'horse', hs.coat * 2).setOrigin(0.5, 1).setScale(1.15).setDepth(hs.owned ? start.y : 112).setFlipX(false);
    this.horseSh = this.add.image(0, 0, 'foot_shadow').setScale(2.2, 1.4);
    if (this.girl) this.girlSh = this.add.image(0, 0, 'foot_shadow').setScale(0.85);
    this.horseThing = { x: 388, y: 118, r: 20, hintY: 84, use: () => this.horseTalk(),
      // while riding, anything else in reach (the camp, people) takes priority over dismounting
      enabled: () => !this.horseState().riding || !this.things.some((t) => t !== this.horseThing && (t.enabled?.() ?? true) && Phaser.Math.Distance.Between(t.x, t.y, this.player.x, this.player.y) < t.r) };
    this.things.push(this.horseThing);

    // ---- interactions ----
    this.things.push({ x: P.stall, y: 116, r: 16, hintY: 80, use: () => this.merchant() });
    this.things.push({ x: P.stall + 24, y: 108, r: 9, hintY: 86, use: () => this.stealStall() });
    this.things.push({ x: P.elder[0], y: P.elder[1], r: 14, hintY: P.elder[1] - 34, use: () => this.elder() });
    if (LD) {
      landFaces(this.house);
      LD.npcs.forEach((n, i) => {
        const sp = npc(n.sprite, n.at[0], n.at[1] - 4, n.flip ? 'side' : 'down', !!n.flip);
        if (n.tint) sp.setTint(n.tint);
        this.things.push(Object.assign({ x: n.at[0], y: n.at[1], r: 13, hintY: n.at[1] - 34, use: () => this.say(npcLine(this.house, i), n.name) }, { land: 'npc' }));
      });
      for (const e of LD.events) this.things.push(Object.assign({ x: e.at[0], y: e.at[1], r: 13, hintY: e.at[1] - 30, use: () => e.run(this.landCtx()) }, { land: 'event' }));
    }
    this.things.push({ x: 470, y: 120, r: 14, hintY: 86, use: () => this.guard() });
    this.villagerThing = { x: 0, y: 0, r: 14, hintY: 0, use: () => this.villagerTalk() };
    this.things.push(this.villagerThing);
    this.things.push({ x: 694, y: 126, r: 16, hintY: 92, use: () => (this.visiting ? this.localEvent() : this.traveller()) });
    this.things.push({ x: 1140, y: 122, r: 18, hintY: 96, use: () => this.camp() });
    // Round 8: herb patches (one gather a day each) and two places to brew
    const patches: [number, number, string, string[]][] = [[P.patch[0], P.patch[1], 'village', ['redcap']], [700, 146, 'road', ['sunleaf', 'redcap']], [1000, 146, 'wild', ['nightshade', 'emberroot']]];
    for (const [x, y, id, herbs] of patches) {
      const g = this.add.graphics().setDepth(y - 1);
      const cols = herbs.map((h) => ({ redcap: 0xc83a2a, sunleaf: 0xe8d040, nightshade: 0x6a3a9a, emberroot: 0xe8702a } as Record<string, number>)[h]);
      for (let i = 0; i < 9; i++) { g.fillStyle(0x3a6a2a, 1).fillRect(x - 8 + (i % 3) * 6, y - 3 - Math.floor(i / 3) * 2, 2, 3); g.fillStyle(cols[i % cols.length], 1).fillRect(x - 8 + (i % 3) * 6, y - 4 - Math.floor(i / 3) * 2, 2, 1); }
      light(this, x, y - 3, 0.15, cols[0], 0.5, 0.5);
      this.things.push({ x, y, r: 13, hintY: y - 22, use: () => this.gather(id, herbs) });
    }
    const still = this.add.graphics().setDepth(146);
    const [sx, sy] = [P.still[0] - 147, P.still[1] - 146];
    still.fillStyle(0x3a2a22, 1).fillRect(140 + sx, 134 + sy, 14, 12).fillStyle(0x8a6a3a, 1).fillRect(141 + sx, 128 + sy, 12, 7).fillStyle(0x6a8a9a, 1).fillRect(144 + sx, 122 + sy, 6, 6).fillStyle(0xe8a040, 1).fillRect(143 + sx, 144 + sy, 8, 2);
    light(this, P.still[0], P.still[1] - 6, 0.25, 0xffa040, 0.45, 0.3);
    this.things.push({ x: P.still[0], y: P.still[1], r: 14, hintY: 112, use: () => this.brew('the herbalist’s still') });
    this.add.image(1040, 148, 'hl_fire').setOrigin(0.5, 1).setDepth(148).setScale(0.8);
    this.things.push({ x: 1040, y: 148, r: 13, hintY: 124, use: () => this.brew('your campfire') });
    // Round 10 (X): the bandit camp sits in its own clearing past a barricade, closed until the village tells you about it
    if (!this.campKnown()) {
      const bg = this.add.graphics().setDepth(150);
      for (let i = 0; i < 6; i++) { bg.fillStyle(0x5a3a22, 1).fillRect(1072 + (i % 2) * 3, 100 + i * 8, 10, 4); bg.fillStyle(0x3a2414, 1).fillRect(1072 + (i % 2) * 3, 104 + i * 8, 10, 1); }
      const wr = new Phaser.Geom.Rectangle(1070, 96, 16, 60);
      this.walls.push(wr);
      const tg: Interactable = { x: 1062, y: 126, r: 16, hintY: 96, enabled: () => !this.campKnown(), use: () => this.say('A barricade of felled trees blocks the path east. Smoke rises beyond it. Someone in the village might know who is out there.') };
      this.things.push(tg);
      this.barricade = { g: bg, wall: wr };
    }
    // Round 7: the hidden Chain Camp, tucked behind the rocks at the far end of the wilds
    this.add.image(1216, 146, 'hl_tent').setOrigin(0.5, 1).setDepth(146).setScale(0.8).setTint(0x7a6a6a);
    this.add.image(1196, 148, 'hl_fire').setOrigin(0.5, 1).setDepth(148).setScale(0.7).setAlpha(0.8);
    this.things.push({ x: 1200, y: 146, r: 16, hintY: 118, use: () => this.chainCamp() });
    this.things.push({ x: P.well[0], y: P.well[1], r: 12, hintY: P.well[1] - 32, use: () => this.well() });
    this.things.push({ x: 596, y: 122, r: 14, hintY: 88, enabled: () => clock().season === 'Summer', use: () => this.herald() });
    this.things.push({ x: 486, y: 114, r: 12, hintY: 86, use: () => this.say([`A carved sign: "${this.F.village}." Below it, the sigil of ${h.name}.`, `West lies the village; east runs ${ROAD} into ${this.F.wild}. Somewhere beyond is ${this.F.capital}, seat of ${this.F.ruler}.`]) });
    // Round 10: keep a direct handle (the update loop used to move whatever was last in `things`, which after Round 9 was the road post)
    if (this.girl) { this.girlThing = { x: 0, y: 0, r: 12, hintY: 0, priority: 2, use: () => this.girlTalk() }; this.things.push(this.girlThing); }
    // Round 9: the road post at the west end of the village opens the world map
    // Round 10 (A8): a map post at both ends of the land, big trigger, wins over Elowen when you stand at it
    for (const [px, py] of [[20, 134], [HW - 26, 114]]) {
      this.add.image(px, py, 'hl_sign').setOrigin(0.5, 1).setDepth(py).setTint(0xffe0a0);
      L(light(this, px, py - 16, 0.3, 0xffd070, 0.5, 0.2));
      this.add.text(px, py - 36, 'E: Map', { fontFamily: FONT_UI, fontSize: '8px', color: '#ffe8a8', stroke: '#1a1220', strokeThickness: 2, resolution: 4 }).setOrigin(0.5, 1).setDepth(py + 1);
      this.things.push({ x: px, y: py - 2, r: 24, hintY: py - 30, priority: 20, use: () => this.roadPost() });
    }

    // HUD
    this.coinTxt = this.ui.add.text(940, 62, '', { fontFamily: FONT_UI, fontSize: '18px', color: '#e9cc7a', stroke: '#120d18', strokeThickness: 4 }).setOrigin(1, 0).setDepth(7);
    this.clockTxt = this.ui.add.text(940, 86, '', { fontFamily: FONT_UI, fontSize: '14px', color: '#c8d4e8', stroke: '#120d18', strokeThickness: 4 }).setOrigin(1, 0).setDepth(7);
    this.events.once('shutdown', () => { this.coinTxt?.destroy(); this.clockTxt?.destroy(); });
    this.events.on('pause', () => { this.coinTxt?.setVisible(false); this.clockTxt?.setVisible(false); });
    this.events.on('resume', () => { this.coinTxt?.setVisible(true); this.clockTxt?.setVisible(true); this.refreshHud(); });
    this.refreshHud();

    this.time.delayedCall(900, () => {
      if (this.at === 'road' && !recall('arrived')) {
        remember('arrived');
        this.run(async () => {
          await this.say('The road runs west, into the lands of your own house.', undefined);
          if (this.girl) await this.say('“Is it far?” the girl asks. “I think my home is that way.”', GIRL.name);
          this.ui.objective('Follow the road west to the village.');
        });
      } else {
        this.updateObjective();
        if (this.visiting && !recall(`visit_${this.house}`)) { remember(`visit_${this.house}`); this.run(() => this.visitGreeting()); }
      }
    });
  }

  private helpedCart() { return !!recall('cartHelped'); }

  /** Round 9: the road post. Opens the world map once your own road is safe. */
  private async roadPost() {
    if (!this.visiting && !recall('roadWins')) { await this.say(`A road post with six painted arms, one for each great house. "The roads are not safe," someone has chalked under it. Clear ${BANDITS} from ${this.F.wild} first.`); return; }
    const c = await this.ui.choose(`A road post with six painted arms. The longest points toward ${FOLK[ownHouse()].capital}.`, ['Open the map and travel', 'Stay'], undefined);
    if (c === 0) { Save.write(); this.goto('WorldMap', { from: 'land' }); }
  }

  private async visitGreeting() {
    const own = ownHouse();
    const s = world().standing[this.house];
    const rival = (own === 'baylor' && this.house === 'sisaliss') || (own === 'sisaliss' && this.house === 'baylor');
    const line = rival ? `“A ${houseById(own).name} sigil, here? Keep your hand off your blade and your eyes down, and maybe you leave the way you came.”`
      : s >= 70 ? `“We know your name even here. Welcome to ${this.F.village}, friend of ${houseById(this.house).name}.”`
      : s < 30 ? '“Another stranger with a sword. Stay where the watch can see you.”'
      : `“Travellers are welcome in ${this.F.village}, as long as they pay for what they take.”`;
    await this.say(line, this.F.guard);
  }

  private updateObjective() {
    if (this.visiting) { this.ui.objective(`${this.F.village}, ${houseById(this.house).name}. Road post: west end.`); return; }
    if (recall('elderReward') && !recall('ch4_audience')) { this.ui.objective(`Chapter 4: ride to ${this.F.capital} to meet ${this.F.ruler}. (Road post, west end)`); return; }
    if (recall('ch4_audience') && recall('envoyTo') && !recall('envoyDone')) { this.ui.objective(`Carry the sealed letter to ${FOLK[HOUSES[recall('envoyTo') - 1].id].capital}. (Road post, west end)`); return; }
    if (!recall('metElder')) this.ui.objective('Find someone in charge in the village.');
    else if (!recall('roadWins')) this.ui.objective('Drive off the bandits camped in the wilderness to the east.');
    else if (!recall('elderReward')) this.ui.objective('Tell the elder the road is clear.');
    else this.ui.objective('Explore. (I: bag & standing)');
  }

  private refreshHud() {
    const w = world();
    this.coinTxt?.setText(`${w.coin} ${Coin.name}${w.fine ? `  ·  fine owed ${w.fine}` : ''}`);
  }

  private toast(text: string) {
    const t = this.ui.caption(text, 92, 18);
    t.setAlpha(0);
    this.ui.tweens.add({ targets: t, alpha: 1, duration: 300, hold: 2400, yoyo: true, onComplete: () => t.destroy() });
  }

  private change(house: HouseId, delta: number, flag?: string, reason?: string) {
    this.showChanges(deed(house, delta, flag), reason);
  }

  private showChanges(c: ReturnType<typeof deed>, reason?: string) {
    if (c.some((x) => x.delta > 0)) Sfx.chime(); else Sfx.deny();
    notifyStanding(this, c, reason);
    this.refreshHud();
  }

  private get F(): Folk { return FOLK[this.house]; }

  /** Round 11 (G5): what a land event may do. Standing always goes to the land's own house. */
  private landCtx(): LandCtx {
    return {
      house: this.house,
      say: (t, who) => this.say(t, who),
      choose: (q, o, who) => this.ui.choose(q, o, who),
      change: (d, why) => this.change(this.house, d, undefined, why),
      kindle: (k) => this.kindle(k),
      coin: (n) => { Coin.add(n); this.refreshHud(); },
      spend: (n) => { const ok = Coin.spend(n); if (!ok) Sfx.deny(); this.refreshHud(); return ok; },
      item: (id, n = 1) => addItem(id, n),
      hours: (n) => passHours(n),
      shake: () => { Sfx.thud(); this.cameras.main.shake(250, 0.004); },
      companion: !!world().companion,
    };
  }

  // ---------- NPCs ----------
  /** Round 10 (A9): each foreign land's well, elder and villager are its own, with their own outcomes. */
  private async foreignWell() {
    const H = this.house, key = `fwell_${H}`;
    const W: Record<HouseId, [string, string[], string[]]> = {
      baylor: ['The cistern is guarded by a man with a ledger: one cup per traveller, by order of the High Warlord.', ['Pay 2 marks for a second cup for Elowen', 'Drink your one cup and move on'], ['He waives the fee when he sees the girl. “Bears look after cubs.”', 'The water is warm and tastes of iron.']],
      sisaliss: ['Seven stones ring the well, each carved with a serpent. One has fallen into the grass.', ['Set the fallen stone back in its place', 'Leave it'], ['The grass goes quiet the moment the stone is back. A watching woman nods, satisfied.', 'Somewhere in the grass, something hisses.']],
      walton: ['A wishing fountain, but a sign says wishes cost 1 mark and are taxed.', ['Pay the tax and wish', 'Fish out a coin for yourself (dark)'], ['A clerk stamps a receipt for your wish. Very Walton.', 'Nobody saw. Probably.']],
      embera: ['A firepit beside a frozen well. Locals take turns keeping both alive through the night.', ['Take a turn: break the ice and feed the fire', 'Warm your hands and go'], ['By morning your arms ache and the whole village knows your name.', 'The fire is warm. The ice is someone else’s problem.']],
      mithius: ['A well that whispers. Locals drop folded notes in it, unread.', ['Write a note to someone you lost', 'Fish a note out and read it (dark)'], ['You write it. You feel lighter, and a little watched.', '“I know what you did,” it says. It is not addressed to you. You hope.']],
      chosen: ['A tide-pool shrine. Pilgrims leave a shell and take a different one.', ['Leave something of yours, take a shell', 'Take a shell and leave nothing'], ['The shell you take is warm, as if it was waiting for you.', 'A gull screams at you all the way back to the road.']],
    };
    const [q, o, a] = W[H];
    if (recall(key)) { await this.say(q); return; }
    const c = await this.ui.choose(q, o);
    if (c < 0) return;
    remember(key);
    if (H === 'baylor' && c === 0) { Coin.add(0); if (world().companion) changeTrust(2); }
    if (H === 'walton' && c === 0 && !Coin.spend(1)) { Sfx.deny(); await this.say('You have no mark to spare.'); return; }
    if (H === 'walton' && c === 1) Coin.add(3);
    this.refreshHud();
    await this.say(a[c]);
    const dark = (H === 'walton' || H === 'mithius') && c === 1;
    if (c === 0) this.change(H, 3, undefined, `${houseById(H).name} remembers small kindnesses`);
    else if (dark || H === 'chosen') this.change(H, -2);
    await this.kindle(c === 0 ? 'kind' : dark ? 'dark' : 'kind');
  }

  private async foreignElder() {
    const H = this.house, F = this.F, key = `felder_${H}`;
    const L: Record<HouseId, string[]> = {
      baylor: ['“A stranger who walks in the noon sun is either brave or lost. Sit. Have dates.”', `“In ${F.village} we judge a guest by how they treat the water-sellers.”`],
      sisaliss: ['“You came through the tallgrass without the grass taking you. Interesting.”', '“We remember every insult for a hundred years. Every kindness too. Choose which.”'],
      walton: ['“Welcome, welcome! Everything here has a price, friend, but the advice is free. Once.”', '“Pay your debts and the harbour will love you.”'],
      embera: ['“Cold out there. Colder north. Nobody goes further north.”', '“If you see the fires go out on the Burning Peak, run.”'],
      mithius: ['“The dead keep better secrets than the living. Mostly.”', '“Do not go down the stairs that only go down.”'],
      chosen: ['“The stars told the Hierophant a stranger would come. They tell her a lot of things.”', '“Leave a shell at the tide-pool. It is polite.”'],
    };
    if (!recall(key)) { remember(key); await this.say(L[H], F.elder); this.change(H, 1, undefined, `${F.elder} welcomed you`); return; }
    await this.say(L[H][1], F.elder);
  }

  private async elder() {
    if (this.visiting) return this.foreignElder();
    const own = this.house;
    const w = world();
    if (!recall('metElder')) {
      remember('metElder');
      await this.say(['A stranger in our colours, with a child beside them. And bloodied.', 'Who are you?'], this.F.elder);
      const c = await this.ui.choose('Answer the elder.', ['“A knight. Bandits held us on the road.”', '“Nobody yet.”', '“That is my business.”'], this.F.elder);
      if (c === 0) { remember('elderHonest'); await this.say('Bandits. They camp in the wild to the east and rob our carts. Drive them off and this village will owe you.', this.F.elder); }
      else if (c === 1) { await this.say('Then you are a hedge knight. Nobody gives honour; you earn it. Start with the bandits camped to the east.', this.F.elder); }
      else { remember('elderRude'); await this.say('Hm. Then earn your welcome. Bandits camp to the east. Deal with them.', this.F.elder); }
      if (this.girl) await this.say(`The child is not from here. ${GIRL.name}, you say? Her people are further on, past ${this.F.wild}.`, this.F.elder);
      this.updateObjective();
      return;
    }
    if (recall('roadWins') && !recall('elderReward')) {
      remember('elderReward');
      await this.say([recall('elderRude') ? 'I misjudged you. The road is clear.' : 'The road is clear! You kept your word.', 'Take this, and know that this house remembers.'], this.F.elder);
      Coin.add(10);
      this.change(own, 8, 'deedRoad', 'Cleared the road of bandits');
      await this.say(`(+10 ${Coin.name}. Your standing with ${houseById(own).name} rose. The guard at the gate will hear of it.)`);
      this.updateObjective();
      return;
    }
    const lines: string[] = [];
    if (recall('caught')) lines.push('I hear you have quick fingers. This village forgives slowly.');
    else if (recall('elderReward')) lines.push('Our carts move again, thanks to you.');
    else lines.push('The bandits are still out there, east of the road.');
    if (recall('cartHelped')) lines.push(`And a ${houseById(travellerHouse(own)).name} trader sang your praises on the way through.`);
    const c = await this.ui.choose(lines.join(' '), ['Ask about the houses', 'Ask about the girl', 'Leave'], this.F.elder);
    if (c === 0) await this.say(['Six great houses, each in its own land. Deeds raise or lower your standing with each one.', 'Help one house and another may hear about it.', `To us, you are ${standingLabel(w.standing[own]).toLowerCase()}.`], this.F.elder);
    if (c === 1) await this.say(`Keep ${GIRL.name} safe. That whistle she wears is old work; someone made it for her with love.`, this.F.elder);
  }

  private async guard() {
    const w = world();
    const own = this.house;
    if (recall('captives') > 0) {
      const c = await this.ui.choose(`You bring a bound bandit to the gate. (Captives: ${recall('captives')})`, ['Hand over for justice (+3 standing, 5 bounty)', 'Sell to the labour camp (20, but the house frowns: −3)', 'Not now'], this.F.guard);
      if (c === 0) { remember('captives', recall('captives') - 1); Coin.add(5); this.change(own, 3, 'justice'); await this.say('“The magistrate will see them hanged or freed. Not your worry now.”', this.F.guard); await this.kindle('kind'); }
      if (c === 1) { remember('captives', recall('captives') - 1); Coin.add(20); this.change(own, -3, 'soldCaptive'); await this.say('The guard counts out the coin without meeting your eye. ', this.F.guard); await this.kindle('dark'); }
      if (c !== 2) return;
    }
    if (w.fine > 0) {
      const talk = Math.max(5, Math.min(85, Math.round(15 + (progress().side.speech - 5) * 4 + (w.standing[own] - 50) * 0.6)));
      const c = await this.ui.choose(recall('escaped') ? `“You! The one who broke out of the cells.” The fine is now ${w.fine} ${Coin.name}.` : `You owe a fine of ${w.fine} ${Coin.name} for theft.`, [`Pay ${w.fine}`, 'Refuse', ...(perk('tongue_talk') ? [`Talk your way out of it (${talk}%)`] : [])], this.F.guard);
      if (c === 2) {
        const note = train('tongue', 0.5);
        if (roll() * 100 < talk) { w.fine = 0; remember('banned', 0); Sfx.confirm(); await this.say(['You talk of misunderstandings, of the road, of honest mistakes. The guard sighs.', '“Fine. Forget the fine. Don’t make me regret it.”'], this.F.guard); }
        else { Sfx.deny(); await this.say('“Nice try. The fine stands.”', this.F.guard); }
        if (note) await this.say(note);
        return;
      }
      if (c === 0) {
        if (Coin.spend(w.fine)) { w.fine = 0; remember('banned', 0); remember('escaped', 0); Sfx.confirm(); this.refreshHud(); await this.say('Paid in full. Keep your hands to yourself.', this.F.guard); }
        else { Sfx.deny(); await this.say('You haven\'t got it. Come back when you do.', this.F.guard); }
      } else { this.change(own, -4); await this.say('Then you are no friend of this house. Guards! Take them to the cells.', this.F.guard); return this.arrest(); }
      return;
    }
    const s = w.standing[own];
    const label = standingLabel(s);
    // the standing reaction: what the guard says changes with your standing
    const line = ({
      Honoured: 'The guard drops to one knee. “An honour to have you back, ser.”',
      Trusted: 'The guard salutes. “The elder speaks well of you. The road is safer for it.”',
      Friendly: '“Good day. Mind the road east.”',
      Neutral: '“Keep moving, stranger.”',
      Distrusted: '“I have my eye on you, thief.”',
      Hated: '“You\'re not welcome here. One more step out of line and it\'s the cells.”',
    } as Record<string, string>)[label] ?? '';
    if (bump('guardTalks') > 1 || label !== 'Neutral') this.player.anims.stop();
    await this.say([line, `(Standing with ${houseById(own).name}: ${label}, ${s}/100)`], this.F.guard);
    const c = await this.ui.choose('…', ['Leave', `Pickpocket (${catchChance(55, progress().side.pickpocket, true, 'pick')}% to be caught)`], this.F.guard);
    if (c === 1) await this.pickpocket('the guard', 55, true, 8);
  }

  private async villagerTalk() {
    if (this.visiting) {
      const R: Record<HouseId, string> = { baylor: '“The Warlord’s riders went east last night. Toward Sisaliss. Again.”', sisaliss: '“A Baylor bear was seen at the river ford. Bad omen. Very bad.”', walton: '“Three ships came in light this week. Somebody is hoarding grain.”', embera: '“The north wind smells of ash lately. Don’t tell the children.”', mithius: '“Someone opened a door in the Under-Vaults. Nobody will say who.”', chosen: '“The tide came in twice yesterday. The priests won’t talk about it.”' };
      const R2: Record<HouseId, string> = { baylor: '“If the sun gets you, drink from the cistern, not the oasis. The oasis belongs to the camels.”', sisaliss: '“Don’t step on the snakes. Don’t talk about the snakes. Don’t look at the snakes too long.”', walton: '“My cousin’s on the Merchant Prince’s payroll. Says the Prince counts his coins twice a day. Out loud.”', embera: '“Little Asa went out on the pond again. Somebody should tell her mother. Not me.”', mithius: '“Bram’s crows were on my roof all night. Somebody in this street is going to die. Or get a letter.”', chosen: '“Ilima says a new star moved. My husband says it was a gull. My husband is an idiot.”' };
      await this.say(clock().day % 2 ? R2[this.house] : R[this.house], this.F.villager); return;
    }
    const n = bump('villagerTalks');
    const rumours = [
      'They say the seasons hit hardest at the top of the world.',
      'A merchant told me prices are mostly fixed, but some lands pay more.',
      'Watch the east road. The Red Hand camp out there, bold as crows.',
      'Never seat a Baylor beside a Sisaliss at a feast. Never. Ask me how I know.',
      'They say in Aurelion even the beggars wear silk. Walton folk, eh?',
      'Winter here bites. Keep a cloak and keep moving.',
      'My cousin swears she saw a grey, burning thing at the edge of the Greyfall. I told her to drink less.',
    ];
    const greet = n === 1 ? '“Oh! A new face.”' : n < 4 ? '“You again.”' : n < 7 ? '“You do like to talk, don\'t you?”' : '“Have you no knightly business? Fine, fine. What is it?”';
    const favour = this.favourFree('carry');
    const c = await this.ui.choose(greet, ['Talk', favour ? 'Offer to carry her baskets' : 'Ask about her day', `Pickpocket (${catchChance(35, progress().side.pickpocket, false, 'pick')}% to be caught)`, ...(chainUnlocked() ? ['Knock her out (the Chain Trade)'] : []), 'Leave'], this.F.villager);
    if (c === 3 && chainUnlocked()) return this.chainTrade();
    if (c === 0) await this.say(recall('caught') ? 'I\'d rather not talk to a thief.' : rumours[(n - 1) % rumours.length], this.F.villager);
    if (c === 1) {
      if (!favour) { await this.say(['“Oh, the same as ever. Bread, washing, gossip.”', '“Come back tomorrow, I\'ll have more baskets than arms.”'], this.F.villager); return; }
      this.useFavour('carry');
      await this.say('You haul two heavy baskets of turnips up to her door. She presses a warm bun into your hand.');
      this.change(this.house, 2, undefined, 'Carried baskets for a villager');
      await this.kindle('kind');
    }
    if (c === 2) await this.pickpocket('the villager', 35, false, 5);
  }

  /** Small favours: once per in-game day each. */
  private favourFree(k: string) { return recall(`fav_${k}`) !== clock().day; }
  private useFavour(k: string) { remember(`fav_${k}`, clock().day); }

  /** The well: small favours and a dispute between two rival houses (Baylor and Sisaliss hate each other). */
  private async well() {
    if (this.visiting) return this.foreignWell();
    if (this.favourFree('dispute')) {
      const c = await this.ui.choose('At the well, a Baylor caravan guard and a Sisaliss silk-seller are nose to nose over a bolt of silk soaked in the trough.', ['Side with the Baylor guard (“Your silk, your fault.”)', 'Side with the Sisaliss seller (“He knocked it in.”)', 'Split the cost (pay 4 marks)', 'Stay out of it'], 'The Well');
      if (c === 3 || c < 0) { await this.say('They are still shouting when you walk away.'); return; }
      this.useFavour('dispute');
      if (c === 0) { await this.say('“Ha! A knight with sense.” The silk-seller hisses something about Baylor brutes.', 'Baylor Guard'); return this.showChanges(deeds([['baylor', 5]]), 'Sided with House Baylor at the well'); }
      if (c === 1) { await this.say('“You have keen eyes,” the silk-seller purrs. The guard spits in the dust.', 'Sisaliss Seller'); return this.showChanges(deeds([['sisaliss', 5]]), 'Sided with House Sisaliss at the well'); }
      if (!Coin.spend(4)) { Sfx.deny(); await this.say('You haven\'t 4 marks to spare.'); return; }
      this.refreshHud();
      await this.say('You press 4 marks into each grudging palm. Neither is happy; neither is angry.');
      return this.showChanges(deeds([['baylor', 1], ['sisaliss', 1], [this.house, 1]]), 'Settled a dispute fairly');
    }
    if (this.favourFree('water')) {
      const c = await this.ui.choose('The elder’s old goat bleats at an empty trough.', ['Draw water for it', 'Leave']);
      if (c !== 0) return;
      this.useFavour('water');
      Sfx.blip();
      await this.say('You crank up three buckets. The goat drinks, then tries to eat your sleeve.');
      this.change(this.house, 1, undefined, 'Watered the elder’s goat');
      return this.kindle('kind');
    }
    await this.say(['The well is deep and cold. A copper glints far below.', 'Somebody has scratched a heart and two initials into the stone.'][clock().day % 2]);
  }

  private async pickpocket(who: string, base: number, watched: boolean, loot: number) {
    const p = progress();
    const chance = catchChance(base, p.side.pickpocket, watched, 'pick');
    await this.wait(300);
    if (Math.random() * 100 < chance) return this.caught(`You reach for ${who}'s purse… and a hand closes on your wrist.`);
    const got = Math.round((2 + Math.floor(Math.random() * loot)) * (perk('shadow_fence') ? 1.5 : 1));
    Coin.add(got);
    void this.kindle('dark');
    p.side.pickpocket = Math.round((p.side.pickpocket + 0.3) * 10) / 10;
    Save.write();
    Sfx.blip();
    this.refreshHud();
    await this.say(`You lift ${got} ${Coin.name} from ${who}. Nobody noticed. (Pickpocketing grows with use.)`);
  }

  private async caught(text: string) {
    if (ghostFree(clock().day)) { Sfx.blip(); await this.say('A hand almost closes on you, but you are already gone, like smoke. (Ghost: your first crime today goes unseen.)'); return; }
    if (perk('br_alibi') && roll() < 0.4) { Sfx.blip(); await this.say([text, '“Me? I was reaching for the dropped coin, to give it back.” They frown, but let you go. (Smooth Alibi)']); return; }
    const w = world();
    bump('caught');
    w.fine += 10;
    remember('banned');
    Sfx.deny();
    this.cameras.main.shake(200, 0.006);
    await this.say([text, `Caught! A fine of 10 ${Coin.name} is owed at the gate.`]);
    this.change(this.house, -6, 'thief', 'Caught stealing');
    this.refreshHud();
    // caught again while already distrusted, or a third time: straight to the cells
    if (w.standing[this.house] <= DISTRUSTED || (recall('caught') ?? 0) >= 3) {
      await this.say('“That\'s the last time.” Guards seize you by both arms.', this.F.guard);
      return this.arrest();
    }
  }

  /** Prison (round 5): getting caught can end in a cell, with ways out. Round 7: or the Ordeal of Steel. */
  private async arrest(crime: Crime = 'petty') {
    const opp = accuser(this.house, crime);
    const c = await this.ui.choose(`You are accused of ${crime === 'serious' ? 'the Chain Trade, a serious crime' : 'theft, a petty crime'}. Your accuser will face you as ${opp.name} (Lv ${opp.lvl}).`, ['Go quietly to the cells', 'Demand the Ordeal of Steel (trial by combat)'], this.F.guard);
    if (c === 1 && await this.ordeal(crime, opp)) return;
    Sfx.deny();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    await this.wait(650);
    Save.data.checkpoint = 'ch3_homeland';
    Save.write();
    this.scene.start('Prison', { mode: 'cell' });
  }

  /** The Ordeal of Steel: fight yourself, hire a champion, or inspire one with a speech. Losing is death. */
  private async ordeal(crime: Crime, opp: Fighter): Promise<boolean> {
    await this.say(['“The Ordeal of Steel, then. Steel decides, and the gods watch.”', 'Lose, and your story ends here. There is no appeal.'], this.F.guard);
    const w = world();
    let poisoned = false;
    if (perk('br_cup') && has('poison')) {
      const k = await this.ui.choose(`During the parley, ${opp.name}'s cup sits by your hand.`, ['Tip a Poison Vial into it (25% to be seen)', 'Leave it']);
      if (k === 0) {
        addItem('poison', -1);
        await this.kindle('dark');
        if (roll() < 0.25) { Sfx.deny(); this.change(this.house, -5, undefined, 'Seen poisoning a cup'); await this.say('A squire knocks the cup away. “Poisoner!” The crowd hisses.'); }
        else { poisoned = true; await this.say(`${opp.name} drains the cup and wipes his mouth. (The Poisoned Cup: he starts the fight poisoned.)`); }
      }
    }
    const pct = inspireChance(this.house);
    const opts = [
      'Fight yourself',
      ...HIRELINGS.map((h) => `Hire ${h.name} (Lv ${h.lvl}): ${hirePrice(h)} ${Coin.name}${w.coin < hirePrice(h) ? ' (not enough)' : ''}`),
      `Inspire a champion with a speech (${pct}% chance)`,
      'Back out: go to the cells',
    ];
    for (;;) {
      const k = await this.ui.choose(`Name your champion. You have ${w.coin} ${Coin.name}. Speech ${progress().side.speech}, standing ${w.standing[this.house]}/100.`, opts);
      let champ: Fighter | null = null;
      if (k === opts.length - 1) return false;
      if (k >= 1 && k <= HIRELINGS.length) {
        const h = HIRELINGS[k - 1];
        if (!Coin.spend(hirePrice(h))) { Sfx.deny(); await this.say('You cannot afford that champion.'); continue; }
        champ = h;
        await this.say(`${h.name} pockets the coin and draws steel. “For pay, I fight for anyone.”`);
      } else if (k === HIRELINGS.length + 1) {
        const note = train('tongue', 0.5);
        if (note) await this.say(note);
        if (roll() * 100 < pct) {
          champ = volunteer(this.house);
          Sfx.chime();
          await this.say(['You speak of the road, of the bandits, of the girl you carried home. The crowd falls quiet.', `${champ.name} steps out of the crowd. “I will stand for this one.” (Lv ${champ.lvl})`]);
        } else {
          Sfx.deny();
          await this.say('Your words fall flat. Nobody steps forward. (Speech grows with use.)');
          opts.splice(HIRELINGS.length + 1, 1);
          continue;
        }
      }
      this.cameras.main.fadeOut(700, 0, 0, 0);
      await this.wait(750);
      this.scene.start('Battle', { kind: 'ordeal', ordeal: { opp, champ, crime, poisoned } });
      return true;
    }
  }

  /** Round 8 fix: a villager taken in the Chain Trade is gone from the lane for the rest of the day. */
  private hideVillager() {
    if (this.villager) { this.tweens.killTweensOf(this.villager); this.villager.setVisible(false); }
    if (this.villagerThing) this.villagerThing.enabled = () => false;
  }

  /** Round 8: gather herbs (once a day per patch; Herbalist doubles). */
  private async gather(id: string, herbs: string[]) {
    if (!this.favourFree(`herb_${id}`)) { await this.say('You have picked this patch clean today. It will grow back by tomorrow.'); return; }
    this.useFavour(`herb_${id}`);
    const n = perk('caul_herb') ? 2 : 1;
    for (const h of herbs) addItem(h, n);
    Sfx.blip();
    const note = train('cauldron', 0.2);
    await this.say([`You gather ${herbs.map((h) => `${n} ${itemById(h).name}`).join(' and ')}.${perk('caul_herb') ? ' (Herbalist)' : ''}`, ...(note ? [note] : [])]);
  }

  /** Round 8: brewing. Recipes open as you light Cauldron stars. */
  private async brew(where: string) {
    const recipes: { out: string; needs: [string, number][]; star?: string }[] = [
      { out: 'draught', needs: [['redcap', 2]] },
      { out: 'ox', needs: [['sunleaf', 2]], star: 'caul_ox' },
      { out: 'poison', needs: [['nightshade', 2]], star: 'caul_poison' },
      { out: 'fireflask', needs: [['emberroot', 1], ['sunleaf', 1]], star: 'caul_fire' },
    ];
    const known = recipes.filter((r) => !r.star || perk(r.star));
    const w = world();
    const can = (r: typeof recipes[number]) => r.needs.every(([h, k]) => (w.inv[h] ?? 0) >= k);
    const c = await this.ui.choose(`You set up at ${where}. (Alchemy ${Math.floor(progress().side.alchemy)})`, [...known.map((r) => `${itemById(r.out).name}: ${r.needs.map(([h, k]) => `${k} ${itemById(h).name}`).join(' + ')}${can(r) ? '' : ' (missing herbs)'}`), 'Leave']);
    const r = known[c];
    if (!r) return;
    if (!can(r)) { Sfx.deny(); await this.say('You don’t have the herbs. Patches grow in the village, along the road and in the wilds.'); return; }
    for (const [h, k] of r.needs) addItem(h, -k);
    const two = perk('caul_batch') && Math.random() < 0.3;
    addItem(r.out, two ? 2 : 1);
    Sfx.chime();
    const note = train('cauldron', 0.6);
    await this.say([`The mixture hisses and settles: ${two ? 'two' : 'a'} ${itemById(r.out).name}${two ? 's (Double Batch!)' : ''}. ${itemById(r.out).desc}`, ...(note ? [note] : [])]);
  }

  /** Round 8: deeds kindle story stars in the Night Sky. */
  private async kindle(k: 'dark' | 'kind') {
    for (const n of markDeed(k)) {
      Sfx.shimmer();
      if (n === 'The Cruel Star') changeTrust(-5);
      await this.say(`High above, a star kindles in your sky: ${n}. (Journal → Night Sky)`);
    }
  }

  /** The Chain Trade (unlocked by the Shackle Star): knock out a villager and carry them off. */
  private async chainTrade() {
    const chance = catchChance(50, progress().side.sneak, false);
    const c = await this.ui.choose(`This is the Chain Trade, a dark path. Knock her out and bind her? (${chance}% to be caught)`, ['Do it', 'No. Not this.']);
    if (c !== 0) { if (this.girl) await this.say(`${GIRL.name} lets out a breath she was holding.`); return; }
    if (roll() * 100 < chance) {
      Sfx.deny();
      this.cameras.main.shake(200, 0.006);
      await this.say('She screams before you reach her. Doors bang open all down the lane.');
      this.change(this.house, -12, 'chainCaught', 'Caught at the Chain Trade');
      changeTrust(-15);
      if (this.girl) await this.say(elowenReact(-15), GIRL.name);
      await this.say('“Slaver!” Guards seize you by both arms.', this.F.guard);
      return this.arrest('serious');
    }
    this.cameras.main.fadeOut(400, 0, 0, 0);
    await this.wait(450);
    bump('chained');
    remember('villagerGone', clock().day + 1);
    this.hideVillager();
    this.cameras.main.fadeIn(600, 0, 0, 0);
    await this.say(`When you look again, ${this.F.villager} is gone, bound and hidden in your cart. The lane is very quiet.`);
    this.change(this.house, -18, 'chainTrade', 'A villager vanished; whispers name you');
    changeTrust(-20);
    if (this.girl) await this.say(elowenReact(-20), GIRL.name);
    await this.kindle('dark');
  }

  /** The hidden camp of the Chain Trade, deep in the wilds: sell captives, or set them free. */
  private async chainCamp() {
    remember('foundChainCamp');
    const n = chainCaptives();
    const freeChance = catchChance(40, progress().side.sneak, true);
    const opts = [...(n > 0 ? [`Sell a captive (45 ${Coin.name})`] : []), `Free the captives (${freeChance}% to be caught)`, 'Leave'];
    const c = await this.ui.choose(`Hidden behind the rocks: a slavers’ camp of ${BANDITS}. Chained figures sit by a low fire.${n > 0 ? ` (Your captives: ${n})` : ''}`, opts, 'The Chain Camp');
    const pick = opts[c];
    if (pick.startsWith('Sell')) {
      remember('chained', n - 1);
      Coin.add(45);
      this.refreshHud();
      this.change(this.house, -6, undefined, 'Sold a captive at the Chain Camp');
      changeTrust(-10);
      await this.say('The slaver counts the coin into your palm and does not ask a single question.');
      await this.kindle('dark');
      if (this.girl) await this.say(elowenReact(-10), GIRL.name);
    } else if (pick.startsWith('Free')) {
      if (!this.favourFree('freeCaptives')) { await this.say('The camp is on guard since your last raid. Come back another day.'); return; }
      this.useFavour('freeCaptives');
      if (roll() * 100 < freeChance) {
        await this.say('A slaver spots you at the chains. “Red Hand! To arms!”');
        this.goto('Battle', { kind: 'road' });
        return;
      }
      Sfx.chime();
      const houses = HOUSES.map((h) => h.id).filter((id) => id !== this.house).sort(() => Math.random() - 0.5).slice(0, 2);
      await this.say('You slip the pins from the chains one by one. The captives vanish into the dark, toward home.');
      this.showChanges([...deed(this.house, 4, 'freedCaptives'), ...deed(houses[0], 5), ...deed(houses[1], 5)], 'Freed captives from the Chain Camp');
      changeTrust(12);
      if (this.girl) await this.say(elowenReact(12), GIRL.name);
      await this.kindle('kind');
    }
  }

  private async stealStall() {
    const p = progress();
    const chance = catchChance(45, p.side.sneak, true);
    const c = await this.ui.choose('Goods sit unattended at the end of the stall.', [`Steal something (${chance}% to be caught)`, 'Leave it']);
    if (c !== 0) return;
    if (Math.random() * 100 < chance) return this.caught('The merchant turns just as your hand closes on a tonic.');
    addItem('tonic');
    p.side.sneak = Math.round((p.side.sneak + 0.3) * 10) / 10;
    Save.write();
    Sfx.blip();
    await this.say('You pocket a Healing Tonic. (Sneak grows with use.)');
    await this.kindle('dark');
  }

  private async merchant() {
    const w = world();
    if (recall('banned') && w.fine > 0) { await this.say('I don\'t trade with thieves. Settle your fine with the guard first.', this.F.merchant); return; }
    const disc = (w.standing[this.house] >= 70 ? 0.9 : 1) * (perk('tongue_haggle') ? 0.9 : 1);
    for (;;) {
      const shop = this.visiting ? LANDS[this.house]?.shop : undefined;
      const c = await this.ui.choose(`${shop?.hello ?? '“Fixed prices, fair goods.”'}${disc < 1 ? ` (${perk('tongue_haggle') ? 'Haggler' : 'Trusted'}: discount)` : ''}  You have ${w.coin} ${Coin.name}.`, ['Buy', 'Sell', 'Equip', 'Leave'], this.F.merchant);
      if (c === 3 || c < 0) return;
      if (c === 0) {
        const stock = shop ? shop.stock.map((id) => itemById(id)) : ITEMS.filter((i) => i.price > 0 && i.id !== 'shortsword');
        const shown = stock.slice(0, 6);
        const k = await this.ui.choose('What will you buy?', [...shown.map((i) => `${i.name}  ${Math.ceil(i.price * disc * (shop?.mult ?? 1))}`), 'Back'], this.F.merchant);
        if (k < 0 || k >= shown.length) continue;
        const it = shown[k];
        const cost = Math.ceil(it.price * disc * (shop?.mult ?? 1));
        if (!Coin.spend(cost)) { Sfx.deny(); await this.say(`You need ${cost} ${Coin.name}.`, this.F.merchant); continue; }
        if (it.id === 'quiver') addItem('arrow', 10); else addItem(it.id);
        if (!Recorded.pick(['coin', 'coin2'], 0.5)) Sfx.confirm(); this.refreshHud();
        await this.say(`Bought: ${it.name}. ${it.desc}`);
        if (it.kind === 'weapon' || it.kind === 'armor') await this.tryEquip(it.id);
      } else if (c === 1) {
        const inv = Object.entries(w.inv).filter(([id, n]) => n > 0 && !(id === w.weapon && n === 1) && !(id === w.armor && n === 1)).slice(0, 6);
        if (!inv.length) { await this.say('You have nothing I want.', this.F.merchant); continue; }
        const k = await this.ui.choose('What will you sell?', [...inv.map(([id, n]) => `${itemById(id).name} ×${n}  +${sellPrice(itemById(id))}`), 'Back'], this.F.merchant);
        if (k < 0 || k >= inv.length) continue;
        const it = itemById(inv[k][0]);
        addItem(it.id, -1); Coin.add(sellPrice(it)); if (!Recorded.pick(['coin', 'coin2'], 0.5)) Sfx.confirm(); this.refreshHud();
      } else if (c === 2) {
        const gear = Object.keys(w.inv).filter((id) => ['weapon', 'armor'].includes(itemById(id).kind)).slice(0, 6);
        if (!gear.length) continue;
        const k = await this.ui.choose('Equip what?', [...gear.map((id) => `${itemById(id).name}${id === w.weapon || id === w.armor ? ' (worn)' : ''}`), 'Back']);
        if (k >= 0 && k < gear.length) await this.tryEquip(gear[k]);
      }
    }
  }

  private async tryEquip(id: string) {
    const err = equip(id, (wid) => { const wp = WEAPONS.find((x) => x.id === wid); return wp ? weaponBlock(wp) : null; });
    if (err) { Sfx.deny(); await this.say(err); }
    else { if (!Recorded.play('draw', 0.5)) Sfx.select(); await this.say(`Equipped: ${itemById(id).name}.`); }
  }

  /** Round 10 (A9): one small local event per foreign land instead of Oswin's cart. Standing goes to the land's own house. */
  private async localEvent() {
    const H = this.house, hn = houseById(H).name, key = `local_${H}`;
    const E: Record<HouseId, { who: string; ask: string; opts: string[]; out: (c: number) => Promise<void> }> = {
      baylor: { who: 'Saffa the Water-Seller', ask: 'A water-seller kneels over three burst skins, the sand drinking every drop. “The noon market is an hour away…”', opts: ['Give her your own water', 'Offer to carry her last good skin to market', 'Walk on'],
        out: async (c) => { if (c === 0) { this.change(H, 5, undefined, `Gave water to ${hn}`); await this.kindle('kind'); await this.say('“Water given in the desert is never forgotten. Never.”', 'Saffa'); } else if (c === 1) { Coin.add(4); this.refreshHud(); this.change(H, 2); await this.say('You haul it to the market. She presses 4 marks on you and will not take them back.', 'Saffa'); } } },
      sisaliss: { who: 'Old Venn the Herdsman', ask: 'An old herdsman leans on his crook. “My best ewe wandered into the tallgrass. The grass whispers, and I don’t like what it says.”', opts: ['Wade in and find her', 'Tell him the wolves have had her by now', 'Walk on'],
        out: async (c) => { if (c === 0) { passHours(1); this.change(H, 5, undefined, `Found a ${hn} herdsman's ewe`); await this.kindle('kind'); await this.say(['An hour later you lead the ewe back, burrs in your cloak.', '“The grass told me a stranger would help. I didn’t believe it.”'], 'Old Venn'); } else if (c === 1) { this.change(H, -2); await this.say('He looks at the grass a long while, then walks into it alone.'); } } },
      walton: { who: 'Pip the Harbour Runner', ask: 'A runner boy flashes a merchant’s ledger. “Found it on the quay. Prices, debts, who owes who. Worth a lot to the right person…”', opts: ['Return it to the merchant guild', 'Buy it and sell the secrets (dark)', 'Walk on'],
        out: async (c) => { if (c === 0) { this.change(H, 5, undefined, `Returned a ${hn} guild ledger`); Coin.add(3); this.refreshHud(); await this.say('The guild clerk pays a small finder’s fee and writes your name in a much nicer book.', 'Pip'); } else if (c === 1) { Coin.add(12); this.refreshHud(); this.change(H, -5, undefined, 'Sold guild secrets'); await this.kindle('dark'); await this.say('The secrets sell fast. Somewhere a merchant is ruined by morning.'); } } },
      embera: { who: 'Hild the Ice-Fisher', ask: 'Out on the frozen pond, the ice cracks with a sound like a whip. A fisher is waist-deep in black water, clawing at the edge.', opts: ['Crawl out flat and pull her free', 'Throw her your cloak as a rope', 'Walk on'],
        out: async (c) => { if (c === 0) { this.cameras.main.shake(250, 0.004); this.change(H, 6, undefined, `Pulled a ${hn} fisher from the ice`); await this.kindle('kind'); await this.say('You drag her out, both of you shaking. “Ember-blessed,” she chatters. “You’re ember-blessed.”', 'Hild'); } else if (c === 1) { this.change(H, 3); await this.say('She hauls herself out on your cloak. It will dry. Probably.', 'Hild'); } } },
      mithius: { who: 'Brother Quiet', ask: 'A gravedigger who does not speak points at a stranger’s body by the barrow and then at his one shovel.', opts: ['Help him dig', 'Search the body first (dark)', 'Walk on'],
        out: async (c) => { if (c === 0) { passHours(1); this.change(H, 5, undefined, `Buried a stranger with ${hn}`); await this.kindle('kind'); await this.say('You dig until dusk. He bows once, very low. The Shade Conclave hears about everything.'); } else if (c === 1) { Coin.add(9); this.refreshHud(); this.change(H, -4); await this.kindle('dark'); await this.say('9 marks and a ring. Brother Quiet watches you the whole time, and says nothing, loudly.'); } } },
      chosen: { who: 'Nalu the Pearl-Diver', ask: 'A diver holds up a pearl as big as a thumbnail. “The Hierophant says a pearl must be prayed over before it is sold. Pray with me?”', opts: ['Kneel and pray with her', 'Buy the pearl as it is (10)', 'Walk on'],
        out: async (c) => { if (c === 0) { this.change(H, 5, undefined, `Prayed with a ${hn} diver`); await this.kindle('kind'); await this.say('The surf hushes while you pray. When you open your eyes she has tucked a shell into your pocket.', 'Nalu'); } else if (c === 1) { if (Coin.spend(10)) { this.refreshHud(); this.change(H, -2); await this.say('She takes the coin, but not happily. Unblessed pearls are bad luck here.', 'Nalu'); } else { Sfx.deny(); await this.say('You can’t afford it.'); } } } },
    };
    const e = E[H];
    if (recall(key)) { await this.say(`${e.who} nods to you as you pass.`); return; }
    const c = await this.ui.choose(e.ask, e.opts, e.who);
    if (c < 0 || c === e.opts.length - 1) return;
    remember(key);
    await e.out(c);
  }

  private async traveller() {
    const th = travellerHouse(this.house);
    const hn = houseById(th).name;
    if (recall('cartHelped') && this.favourFree('toll')) {
      const c = await this.ui.choose(`${TRADER} grumbles: the gate in ${this.F.village} wants a toll of 6 marks before he may pass into the village.`, [`Speak for the trader (${hn} pleased, ${houseById(this.house).name} annoyed)`, `Back the toll (${houseById(this.house).name} pleased, ${hn} annoyed)`, 'Stay out of it'], TRADER);
      if (c === 2 || c < 0) return;
      this.useFavour('toll');
      if (c === 0) { await this.say('The guard grumbles and waves the cart through.'); return this.showChanges(deeds([[th, 4], [this.house, -3]]), `Waived the toll for ${hn}`); }
      await this.say('The trader pays, counting each mark slowly and loudly.');
      return this.showChanges(deeds([[this.house, 3], [th, -4]]), 'Upheld the village toll');
    }
    if (recall('cartHelped')) { await this.say(`“${hn} won't forget you, friend.”`, TRADER); return; }
    if (recall('robbedTrader')) { await this.say('The trader eyes you warily and keeps a hand on the purse.', TRADER); return; }
    const c = await this.ui.choose(`A trader of ${hn} strains at a cart stuck in the mud. “Help a traveller?”`, ['Help push the cart', `Rob the trader (${catchChance(40, progress().side.pickpocket, false, 'pick')}% to be caught)`, 'Walk on'], TRADER);
    if (c === 0) {
      Sfx.thud(); this.cameras.main.shake(300, 0.004);
      remember('cartHelped');
      await this.say('Together you heave the cart free.');
      this.change(th, 6, undefined, `Helped ${TRADER} free the cart`);
      await this.kindle('kind');
      await this.say([`“Thank you! ${hn} will hear of this.” `, '(Help one house and word travels.)'], TRADER);
    } else if (c === 1) {
      remember('robbedTrader');
      const chance = catchChance(40, progress().side.pickpocket, false, 'pick');
      if (Math.random() * 100 < chance) { await this.say('“Thief!” the trader shouts.'); this.change(th, -8); bump('caught'); }
      else { const got = Math.round((6 + Math.floor(Math.random() * 6)) * (perk('shadow_fence') ? 1.5 : 1)); Coin.add(got); await this.kindle('dark'); this.refreshHud(); await this.say(`You slip ${got} ${Coin.name} from the trader's purse while they push.`); }
    }
  }

  private async camp() {
    const c = await this.ui.choose(recall('roadWins') ? 'More bandits have drifted back to the camp.' : `A camp of ${BANDITS}. Two of them sit by the fire.`, [this.horseState().riding ? 'Charge in on horseback' : `Fight ${BANDITS}`, 'Leave'], undefined);
    if (c !== 0) return;
    this.goto('Battle', { kind: 'road' });
  }

  private async herald() {
    const hs = this.horseState();
    const c = await this.ui.choose('“Hear ye! The Midsummer Tilt rides today. Knights of every house may enter!”', [`Enter the joust (10 ${Coin.name}${hs.owned ? '' : ', needs a horse'})`, 'Leave'], HERALD);
    if (c !== 0) return;
    if (!hs.owned) { Sfx.deny(); return this.say('“No horse, no joust. There is one for sale in the village.”', HERALD); }
    if (!Coin.spend(10)) { Sfx.deny(); return this.say(`“The entry fee is 10 ${Coin.name}.”`, HERALD); }
    this.refreshHud();
    this.goto('Joust');
  }

  private async girlTalk() {
    const n = bump('girlTalks');
    const t = trust();
    const lines = t >= 60 ? ['“Thank you for cutting the ropes.”', '“I can patch you up in a fight. I watched the healers do it.”', '“Are we nearly home?”']
      : t >= 40 ? ['“…Are we still going home?”', '“I liked you better on the road.”', '“Knights are supposed to help people.”']
        : t >= 20 ? ['She keeps her distance and doesn’t answer.', '“Please don’t sell me too.”', '“I’ll find my own way home if I have to.”']
          : ['She won’t speak to you at all.', 'She stares at the ground. She has stopped asking about home.'];
    await this.say(lines[(n - 1) % lines.length], GIRL.name);
    if (t < 20) { await this.say(`(${GIRL.name}'s trust: ${trustLabel(t)}, ${t}/100)`); return; }
    // Round 10 (XVI): real conversations
    const opts = ['How are you holding up?', 'Tell me about your home.', 'What happened before I found you?', 'Stay close to me.', 'Never mind.'];
    const c = await this.ui.choose(`${GIRL.name} looks up at you. (Trust: ${trustLabel(t)}, ${t}/100)`, opts, GIRL.name);
    if (c === 0) {
      await this.say(t >= 60 ? ['“My feet hurt. But I’m not scared anymore. Mostly.”', 'She bumps her shoulder against your arm.'] : ['“I’m fine.” She is not fine. She is holding her whistle so tightly her knuckles are white.'], GIRL.name);
      if (!recall('elowenAsked')) { remember('elowenAsked'); changeTrust(2); }
    } else if (c === 1) {
      await this.say([`“There were banners. Like the ones on your cloak.”`, '“Mum sang when she baked. I don’t remember the words anymore… that’s the worst part.”'], GIRL.name);
    } else if (c === 2) {
      await this.say(['She is quiet for a long time.', `“The men with the red hands came at night. I ran. I don’t know who else ran.”`, '“Please don’t ask me about it again. Not yet.”'], GIRL.name);
    } else if (c === 3) {
      await this.say(t >= 40 ? '“I will. You’re the only one who came.”' : '“…Okay.” She stays a careful two steps behind.', GIRL.name);
    }
  }

  private horseState() {
    const w = world();
    if (!w.horse) w.horse = { owned: false, coat: 0, riding: false };
    return w.horse;
  }

  private async horseTalk() {
    const hs = this.horseState();
    if (!hs.owned) {
      const c = await this.ui.choose(`A Desert Courser is tied by the last cottage: lean, quick and sure-footed.`, [`Buy the horse (40 ${Coin.name})`, 'Leave it']);
      if (c !== 0) return;
      if (!Coin.spend(40)) { Sfx.deny(); await this.say(`You need 40 ${Coin.name}.`); return; }
      hs.owned = true; Save.write(); this.refreshHud();
      Sfx.confirm();
      await this.say('The horse is yours. Walk up to it and press the action button to ride.');
      return;
    }
    if (hs.riding) { hs.riding = false; Save.write(); Sfx.select(); this.speed = 62; this.player.setVisible(true); await this.say('You dismount.'); return; }
    const c = await this.ui.choose('Your horse.', ['Ride', `Change coat (${HORSE_COATS[hs.coat].name})`, 'Leave']);
    if (c === 0) { hs.riding = true; Save.write(); Sfx.select(); this.horse!.setPosition(this.player.x, this.player.y); }
    if (c === 1) { hs.coat = (hs.coat + 1) % HORSE_COATS.length; Save.write(); this.horse!.setFrame(hs.coat * 2); await this.say(`Coat: ${HORSE_COATS[hs.coat].name}.`); }
  }

  private updateHorse(dtMs: number, moving: boolean) {
    if (!this.horse) return;
    const hs = this.horseState();
    if (!hs.riding && this.player.originY !== 1) this.player.setOrigin(0.5, 1);
    if (this.horseThing && hs.owned) { this.horseThing.x = hs.riding ? this.player.x : this.horse.x; this.horseThing.y = this.horse.y + 2; this.horseThing.hintY = this.horse.y - 30; }
    if (!hs.owned) { this.horse.setFrame(hs.coat * 2); return; }
    if (hs.riding) {
      this.speed = 104 * this.slow;
      const fx = this.facing === 'left' ? 1 : -1;
      const hop = moving && Math.floor(this.horsePhase * 7) % 2 ? 0.6 : 0;
      this.horse.setPosition(this.player.x, this.player.y + 1).setDepth(this.player.y - 0.4).setFlipX(this.facing === 'left');
      // seat the rider visually on the saddle without moving the collision position
      this.player.setOrigin(0.5 - fx / this.player.width, 1 + (7 + hop) / this.player.height).setDepth(this.player.y - 0.2);
      if (moving) this.horsePhase += dtMs / 1000;
      this.horse.setFrame(hs.coat * 2 + (moving ? Math.floor(this.horsePhase * 7) % 2 : 0));
    } else {
      this.speed = 62 * this.slow;
      if (Phaser.Math.Distance.Between(this.horse.x, this.horse.y, this.player.x, this.player.y) > 26) {
        const a = Math.atan2(this.player.y - this.horse.y, this.player.x - this.horse.x);
        const d = 40 * (dtMs / 1000);
        this.horse.x += Math.cos(a) * d; this.horse.y += Math.sin(a) * d;
        this.horse.setFlipX(Math.cos(a) < 0);
        this.horsePhase += dtMs / 1000;
        this.horse.setFrame(hs.coat * 2 + (Math.floor(this.horsePhase * 6) % 2));
      } else this.horse.setFrame(hs.coat * 2);
      this.horse.setDepth(this.horse.y);
    }
  }

  private horseThing?: Interactable;
  private villagerThing?: Interactable;

  update(t: number, dt: number) {
    const ox = this.player.x, oy = this.player.y;
    super.update(t, dt);
    if (!this.busy && !this.ui.talking) advance(dt);
    this.sky.update();
    const ck = clock();
    // seasons change travel: spring mud and winter snow slow walking (the north is used to snow)
    const slow = ck.season === 'Spring' ? 0.92 : ck.season === 'Winter' && this.house !== 'embera' ? 0.88 : 1;
    this.slow = slow;
    this.clockTxt?.setText(ck.label);
    this.sunGlow?.setAlpha(0.7 * ck.daylight);
    this.shafts?.setAlpha(Math.max(0, ck.daylight - 0.2) * (ck.season === 'Spring' ? 0.4 : 1));
    if (this.fireflies) this.fireflies.emitting = ck.daylight < 0.35 && ck.season !== 'Winter' && this.house !== 'embera';
    this.updateHorse(dt, Math.hypot(this.player.x - ox, this.player.y - oy) > 0.05);
    if (this.horse && this.horseSh) { this.horseSh.setPosition(this.horse.x, this.horse.y - 0.5).setDepth(this.horse.y - 0.6); this.playerShadow.setVisible(!this.horseState().riding); }
    if (this.girl && this.girlSh) this.girlSh.setPosition(this.girl.x, this.girl.y - 0.5).setDepth(this.girl.y - 0.6);
    if (this.villager && this.villagerThing) { const v = this.villagerThing; v.x = this.villager.x; v.y = this.villager.y + 4; v.hintY = this.villager.y - 30; }
    if (this.girl) {
      const g = this.girlThing!;
      g.x = this.girl.x; g.y = this.girl.y + 3; g.hintY = this.girl.y - 26;
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - this.player.x, last.y - this.player.y) > 1.5) this.trail.push({ x: this.player.x, y: this.player.y });
      // Round 10 (XIX): she walks smoothly toward the trail point with a proper walk cycle, and only stops after a moment of stillness
      if (this.trail.length > 12) this.gTarget = this.trail.shift()!;
      if (this.gTarget) {
        const dx = this.gTarget.x - this.girl.x, dy = this.gTarget.y - this.girl.y, d = Math.hypot(dx, dy);
        if (d > 0.1) {
          const step = Math.min(d, 90 * Math.min(dt, 50) / 1000);
          this.girl.setPosition(this.girl.x + (dx / d) * step, this.girl.y + (dy / d) * step);
          if (Math.abs(dx) > 0.4) this.girl.setFlipX(dx < 0);
          const k = Math.abs(dx) >= Math.abs(dy) ? 'npc_girl_side' : dy > 0 ? 'npc_girl_down' : 'npc_girl_up';
          if (this.girl.anims.currentAnim?.key !== k || !this.girl.anims.isPlaying) this.girl.play(k, true);
          this.gIdle = 0;
        } else if (++this.gIdle > 10 && this.girl.anims.isPlaying) { this.girl.anims.stop(); this.girl.setFrame(FRAME.side); }
      }
      this.girl.setDepth(this.girl.y);
    }
    if (this.barricade && this.campKnown()) { const b = this.barricade; this.barricade = undefined; this.walls = this.walls.filter((w) => w !== b.wall); this.tweens.add({ targets: b.g, alpha: 0, duration: 800 }); }
    if (!this.busy && !this.ui.talking && Controls.key('KeyI')) { Sfx.select(); openOverlay(this, 'Bag'); }
    if (this.player.x > HW - 10 || this.player.x < 8) {
      if (!this.busy && !recall('edgeNote')) { remember('edgeNote'); this.run(() => this.say('The land goes on, but the rest of this homeland is not built yet.')); }
    }
    void has;
  }
}
