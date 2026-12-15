import { shake } from '../../fx/shake';
import Phaser from 'phaser';
import { RoomScene, type Interactable } from '../../systems/room';
import { SPECIAL_SIGN, type ShopKind } from '../../systems/shops';
import { hangSign, type BuildingType } from '../../art/signs';
import { Sfx } from '../../core/audio';
import { Music } from '../../core/audiofiles';
import { Save } from '../../core/save';
import { FONT_UI, ZOOM } from '../../core/constants';
import { HOUSES, houseById, type HouseId } from '../../core/houses';
import { FOLK, GIRL, BANDITS } from '../../core/names';
import { FRAME } from '../../art/characters';
import { heroTexture } from '../../art/hero';
import { BIOMES, makeHomeland } from '../../art/homeland';
import { makeCapital } from '../../art/buildings';
import { makeNpcs } from '../../art/npcs';
import { sigilKey } from '../../art/sigils';
import { ambient, dust, grade, light, parallax, soften } from '../../fx/hd2d';
import { Coin, deed, recall, remember, standingLabel, world } from '../../systems/world';
import { notifyStanding } from '../../systems/notify';
import { markDeed, sky } from '../../systems/sky';
import { changeTrust, trust, trustLabel } from '../../systems/crime';
import { ownHouse, setCapital } from '../../systems/travel';
import { CAPITALS, type LandCtx } from '../ch3/lands';
import { addFace } from '../../art/portraits';
import { addItem } from '../../systems/world';
import { passHours } from '../../systems/time';
import { Controls } from '../../core/controls';
import { openOverlay } from '../../core/codex';

const CW = 900; // capital world width
/** What each capital is like, in a line or two (placeholders built from the script's biomes). */
const CITY: Record<HouseId, { gate: string; crier: string; fountain: string; throne: string }> = {
  baylor: { gate: 'Red sandstone walls, hot to the touch. Bear banners snap in the dry wind.', crier: '“Hear ye! The High Warlord forbids all trade with Sisaliss silk-sellers until the next moon!”', fountain: 'A deep cistern, rare as gold in the desert. Coins glitter on the bottom.', throne: 'a throne of red stone carved like a sleeping bear' },
  sisaliss: { gate: 'Long earthen walls, overgrown with grass that whispers when no wind blows.', crier: '“The Council reminds all citizens: a Baylor bear is not a pet, it is a warning.”', fountain: 'A pool ringed with serpents of green bronze.', throne: 'a ring of seven seats, coiled like a sleeping snake' },
  walton: { gate: 'White walls and a gilded gate. Ships’ bells ring from the harbour.', crier: '“Tariffs on grain are lowered by the Merchant Prince’s grace! Buy, buy, buy!”', fountain: 'A marble fountain shaped like a coin standing on its edge.', throne: 'a chair of gold leaf that is really a counting-desk' },
  embera: { gate: 'Black stone walls under snow. Braziers burn on every tower.', crier: '“The Flame-Warden asks every household to keep one fire lit tonight. Every household.”', fountain: 'A well that never freezes. Steam curls off the water.', throne: 'a seat of black iron before a fire that has never gone out' },
  mithius: { gate: 'Gothic arches, and stairs that go down further than they go up.', crier: '“Curfew at the ninth bell. Those who walk after it… will be noted.”', fountain: 'A dark pool. Your reflection takes a moment too long to follow you.', throne: 'five hooded seats around a table of black glass' },
  chosen: { gate: 'Sun-white walls and a gate of carved driftwood. Gulls wheel over temple domes.', crier: '“The High Hierophant has seen a sign in the stars! Pilgrims, gather at dawn!”', fountain: 'A fountain of seawater, warm, with tiny silver fish.', throne: 'a high seat of white coral under an eight-pointed star' },
};

/** Round 9, Chapter 4: a walkable capital and an audience with its ruler. */
export class CapitalScene extends RoomScene {
  private house!: HouseId;
  private own = false;
  private girl?: Phaser.GameObjects.Sprite;
  private trail: { x: number; y: number }[] = [];
  private gIdle = 0;
  private thief?: Phaser.GameObjects.Sprite;
  private doors: Interactable[] = [];

  constructor() { super('Capital'); }

  init(data: { house?: HouseId }) { if (data.house) setCapital(data.house); this.house = data.house ?? ownHouse(); this.trail = []; }

  create() {
    const hero = Save.data.hero!;
    this.own = this.house === hero.house;
    const b = BIOMES[this.house], h = houseById(this.house), F = FOLK[this.house];
    const col = Phaser.Display.Color.HexStringToColor(h.main).color;
    this.ui.clearObjective();
    makeHomeland(this, b);
    makeNpcs(this, this.house);
    heroTexture(this, hero, 'hero');
    this.world = { w: CW, h: 180 };
    this.bounds = new Phaser.Geom.Rectangle(4, 104, CW - 8, 46);
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    parallax(this.add.image(0, 0, 'hl_sky').setOrigin(0).setDepth(-300), 0, 0, 0, cam);
    parallax(light(this, 0, 0, 1.6, b.sun, 0.7).setDepth(-290), 0.04, 230, 34, cam);
    soften(parallax(this.add.image(0, 0, 'hl_far').setOrigin(0).setDepth(-280), 0.12, -20, 0, cam), 1.6);
    this.add.image(0, 90, 'hl_ground').setOrigin(0).setDepth(-200);
    this.add.image(640, 90, 'hl_ground').setOrigin(0).setDepth(-200);

    // city wall along the back, with towers and banners
    const g = this.add.graphics().setDepth(-120);
    const wall = Phaser.Display.Color.HexStringToColor(b.wall).color, trim = Phaser.Display.Color.HexStringToColor(b.trim).color;
    // Round 12: HD-2D stonework baked per biome (src/art/buildings.ts); same outlines as before
    makeCapital(this, b, CW);
    this.add.image(0, 48, 'cap_wall').setOrigin(0).setDepth(-124);
    // Round 13 (banners): towers stand in the gaps between the houses and stalls, so their banners never hide behind a roof
    const TOWERS = [-3, 268, 455, 600];
    for (const x of TOWERS) this.add.image(x, 28, 'cap_tower').setOrigin(0).setDepth(-123);
    this.add.image(634, -10, 'cap_keep').setOrigin(0).setDepth(-122);
    void wall;
    // paving
    for (let i = 0; i < 160; i++) this.add.rectangle((i * 47) % CW, 104 + ((i * 29) % 46), 6, 1, trim, 0.18).setDepth(-150);
    // the keep at the east end
    // Round 10 (XXI): banners hang from the towers, flank the gate and the keep door
    const hc = Phaser.Display.Color.HexStringToColor(h.trim).color;
    const banner = (x: number, y: number, w: number, h: number) => {
      // Round 13: an iron rod with gold finials, bolted to the stone; the cloth hangs from it with a house-trim border so dark colours still read
      g.fillStyle(0x1a120c, 1).fillRect(x - w / 2 - 3, y - 2, w + 6, 3);
      g.fillStyle(0x4a3a2a, 1).fillRect(x - w / 2 - 2, y - 2, w + 4, 1);
      g.fillStyle(0xe8c860, 1).fillRect(x - w / 2 - 4, y - 3, 2, 4).fillRect(x + w / 2 + 2, y - 3, 2, 4);
      g.fillStyle(0x1a120c, 1).fillRect(x - w / 2, y - 4, 1, 2).fillRect(x + w / 2 - 1, y - 4, 1, 2);
      this.add.rectangle(x, y + 1, w + 2, h, hc).setOrigin(0.5, 0).setDepth(-111);
      this.add.triangle(x, y + h + 1, 0, 0, w + 2, 0, w / 2 + 1, 5, hc).setOrigin(0.5, 0).setDepth(-111);
      this.add.rectangle(x, y + 1, w, h - 1, col).setOrigin(0.5, 0).setDepth(-110);
      this.add.rectangle(x - w / 2, y + 1, 1, h - 1, 0xffffff, 0.18).setOrigin(0, 0).setDepth(-110);
      this.add.rectangle(x + w / 2 - 2, y + 1, 2, h - 1, 0x000000, 0.25).setOrigin(0, 0).setDepth(-110);
      this.add.rectangle(x, y + 1, w, 2, 0x000000, 0.3).setOrigin(0.5, 0).setDepth(-110);
      this.add.rectangle(x, y + h - 2, w, 1, hc, 0.9).setOrigin(0.5, 0).setDepth(-110);
      this.add.triangle(x, y + h, 0, 0, w, 0, w / 2, 4, col).setOrigin(0.5, 0).setDepth(-110);
      this.add.image(x, y + h * 0.45, sigilKey(this.house)).setDisplaySize(w * 0.7, w * 0.85).setDepth(-109);
    };
    // one banner centred on every tower, clear of the roofs in front (bottom tip at y 64, roofs and awnings start lower)
    for (const x of TOWERS) banner(x + 16, 36, 14, 23);
    // the gate pair, high on the wall above the guards' heads
    banner(60, 60, 10, 19); banner(110, 60, 10, 19);
    // the keep door pair, on the plain stone between the windows and the door arch
    banner(725, 52, 12, 28); banner(805, 52, 12, 28);
    // the gate (west)
    // market: houses, stalls, fountain, lanterns
    for (const [x, v] of [[150, 0], [230, 1], [420, 0], [560, 1]] as const) { this.add.image(x, 102, `hl_cottage${v}`).setOrigin(0.5, 1).setDepth(102); this.wall(x - 24, 92, 48, 10); light(this, x - 14, 82, 0.18, 0xffc060, 0.5, 0.1); }
    // Round 13: four shops you can walk into, plus three market stalls that trade
    const kinds: ShopKind[] = ['blacksmith', 'tailor', 'bowyer', 'special'];
    kinds.forEach((k, i) => { const x = [150, 230, 420, 560][i]; hangSign(this, x - 4, 70, (k === 'special' ? SPECIAL_SIGN[this.house] : k) as BuildingType); this.doors.push({ x: x + 1, y: 106, r: 10, hintY: 82, priority: 1, use: () => this.enterShop(k) }); });
    this.doors.push({ x: 300, y: 114, r: 12, hintY: 82, use: () => this.enterShop('alchemist') }, { x: 480, y: 114, r: 12, hintY: 82, use: () => this.enterShop('inn') });
    hangSign(this, 372, 80, 'store', 109);
    for (const x of [300, 360, 480]) { this.add.image(x, 108, 'hl_stall').setOrigin(0.5, 1).setDepth(108).setTint(x === 360 ? 0xffe0c0 : 0xffffff); this.wall(x - 22, 100, 44, 8); }
    this.add.image(268, 136, 'hl_well').setOrigin(0.5, 1).setDepth(136).setScale(1.3).setTint(0xd8e8ff); this.wall(254, 128, 28, 7);
    this.add.particles(268, 112, 'dot', { speedY: { min: -14, max: -8 }, speedX: { min: -5, max: 5 }, gravityY: 30, lifespan: 900, frequency: 70, tint: 0xbfe0ff, alpha: { start: 0.8, end: 0 } }).setDepth(137);
    for (const x of [120, 330, 450, 600, 706, 824]) { this.add.image(x, 106, 'hl_lantern').setOrigin(0.5, 1).setDepth(106); light(this, x, 74, 0.35, 0xffb050, 0.55, 0.15); }
    // throne dais and braziers
    g.fillStyle(trim, 1).fillRect(790, 96, 90, 8);
    // Round 13: the house sigil carved into the dais front (it used to be a square floating on the keep wall, over a window)
    this.add.image(835, 100, sigilKey(this.house)).setDisplaySize(6, 7).setDepth(-100).setAlpha(0.85);
    for (const x of [796, 874]) { this.add.image(x, 120, 'hl_fire').setOrigin(0.5, 1).setDepth(120).setScale(0.7); light(this, x, 110, 0.7, 0xff8030, 0.6, 0.3); this.wall(x - 4, 116, 8, 4); }

    // ---- people ----
    const npc = (key: string, x: number, y: number, side = false, flip = false) => {
      this.add.image(x, y - 0.5, 'foot_shadow').setDepth(y - 0.5);
      return this.add.sprite(x, y, key, side ? FRAME.side : FRAME.down).setOrigin(0.5, 1).setDepth(y);
    };
    npc('npc_guard', 64, 112); npc('npc_guard', 106, 112);
    npc('npc_traveller', 236, 126, true).setTint(0xffe0f0);
    npc('npc_villager', 330, 142).setScale(0.75).setTint(0xb8a898);
    npc('npc_elder', 410, 118, true, true);
    npc('npc_merchant', 360, 116);
    npc('npc_guard', 800, 136); npc('npc_guard', 870, 136);
    const ruler = npc('npc_elder', 835, 108).setScale(1.25).setTint(0xfff0c0);
    light(this, 835, 92, 0.5, 0xffe0a0, 0.4, 0.2);
    void ruler;
    // Round 11 (G5): a foreign capital has its own resident and event
    if (!this.own) {
      const X = CAPITALS[this.house];
      addFace(X.who, this.house, 'local'); addFace(X.singer.who, this.house, 'local');
      npc('npc_villager', 660, 128).setTint(X.tint);
    }
    this.thief = npc('npc_villager', 520, 130, true);
    this.thief.setVisible(!recall(`thief_${this.house}`));

    this.setupPlayer(30, 128, 'hero', 'right');
    if (world().companion) this.girl = this.add.sprite(16, 126, 'npc_girl', FRAME.side).setOrigin(0.5, 1).setScale(0.85);

    // Round 13: the map opens with M or from the pause menu; no posts
    this.things.push(...this.doors); this.doors = [];
    this.things.push({ x: 85, y: 116, r: 18, hintY: 86, use: () => this.captain() });
    this.things.push({ x: 236, y: 130, r: 14, hintY: 98, use: () => this.performer() });
    this.things.push({ x: 268, y: 140, r: 14, hintY: 108, use: () => this.fountain() });
    this.things.push({ x: 330, y: 146, r: 12, hintY: 122, use: () => this.child() });
    this.things.push({ x: 360, y: 120, r: 14, hintY: 88, use: () => this.merchant() });
    this.things.push({ x: 410, y: 122, r: 14, hintY: 90, use: () => this.say(CITY[this.house].crier, 'Town Crier') });
    this.things.push({ x: 520, y: 134, r: 16, hintY: 104, enabled: () => !!this.thief?.visible, use: () => this.pickpocket() });
    this.things.push({ x: 835, y: 120, r: 22, hintY: 84, use: () => this.audience() });
    if (!this.own) this.things.push({ x: 660, y: 132, r: 14, hintY: 98, use: () => CAPITALS[this.house].event(this.capCtx()) });

    if (b.mood === 'evening') ambient(this, CW, 180, b.ambient, 1);
    dust(this, 0, 40, CW, 110, b.snow ? 0xffffff : 0xfff2d0, b.snow ? 3 : 1.2);
    grade(this, b.mood, { tilt: 0.35 });
    cam.fadeIn(800, 0, 0, 0);
    Music.area('capital');
    Save.checkpoint('ch4_capital');
    this.time.delayedCall(900, () => this.run(async () => {
      if (this.own && !recall('ch4_arrived')) {
        remember('ch4_arrived');
        await this.ui.card('Chapter 4', `The Court of ${F.capital}`, 2200);
      }
      await this.say(CITY[this.house].gate);
      this.ui.objective(this.own ? (recall('ch4_audience') ? `${F.capital}. Press M (or open the pause menu) for the map.` : `Cross the city to the keep and seek an audience with ${F.ruler}.`) : `${F.capital}, seat of ${F.ruler}.${recall('envoyTo') && HOUSES[recall('envoyTo') - 1].id === this.house && !recall('envoyDone') ? ' Deliver your letter to the gate captain.' : ''}`);
    }));
  }

  update(t: number, dt: number) {
    super.update(t, dt);
    if (this.girl) {
      this.trail.push({ x: this.player.x, y: this.player.y });
      if (this.trail.length > 14) { const p = this.trail.shift()!; const mv = Math.hypot(p.x - 6 - this.girl.x, p.y - 1 - this.girl.y) > 0.05; if (Math.abs(p.x - 6 - this.girl.x) > 0.3) this.girl.setFlipX(p.x - 6 < this.girl.x); this.girl.setPosition(p.x - 6, p.y - 1).setDepth(p.y - 1); if (mv) { if (!this.girl.anims.isPlaying) this.girl.play('npc_girl_side'); this.gIdle = 0; } else if (++this.gIdle > 8 && this.girl.anims.isPlaying) { this.girl.anims.stop(); this.girl.setFrame(FRAME.side); } }
    }
    if (!this.busy && !this.ui.talking && Controls.key('KeyI')) { Sfx.select(); openOverlay(this, 'Bag'); }
  }

  private changes(h: HouseId, d: number, flag?: string, reason?: string) {
    const c = deed(h, d, flag);
    if (c.some((x) => x.delta > 0)) Sfx.chime(); else Sfx.deny();
    notifyStanding(this, c, reason);
  }

  /** Round 13: the world map (M key or the pause menu). */
  async openMap() { Save.write(); await this.goto('WorldMap', { from: 'capital' }); }

  private async captain() {
    const s = world().standing[this.house];
    const envoy = recall('envoyTo') && HOUSES[recall('envoyTo') - 1].id === this.house && !recall('envoyDone');
    if (envoy) {
      remember('envoyDone');
      await this.say(['You hand over the sealed letter. The captain breaks the seal, reads, and looks at you differently.', `“${FOLK[this.house].ruler} will hear of this. You have done your house a service.”`], 'Gate Captain');
      this.changes(this.house, 5, undefined, 'Letter delivered');
      this.changes(ownHouse(), 5);
      return;
    }
    const line = s >= 70 ? '“The city knows your name. The keep’s doors are open to you.”' : s >= 40 ? '“Keep the peace and you are welcome. The keep is for those with business there.”' : '“I have my eye on you. One wrong step and it is the cells.”';
    await this.say(line, 'Gate Captain');
  }

  private capCtx(): LandCtx {
    return {
      house: this.house,
      say: (t, who) => this.say(t, who),
      choose: (q, o, who) => this.ui.choose(q, o, who),
      change: (d, why) => this.changes(this.house, d, undefined, why),
      kindle: (k) => { const lit = markDeed(k); if (lit.length) Sfx.chime(); },
      coin: (n) => { Coin.add(n); },
      spend: (n) => { const ok = Coin.spend(n); if (!ok) Sfx.deny(); return ok; },
      item: (id, n = 1) => addItem(id, n),
      hours: (n) => passHours(n),
      shake: () => { Sfx.thud(); shake(this, 250, 0.004); },
      companion: !!world().companion,
    };
  }

  private async performer() {
    if (!this.own) {
      const X = CAPITALS[this.house].singer;
      const c = await this.ui.choose(X.ask, [`Drop in 2 ${Coin.name}`, 'Ask about it', 'Walk on'], X.who);
      if (c === 0 && Coin.spend(2)) { await this.say('“Bless you, stranger.”', X.who); markDeed('kind'); }
      else if (c === 0) await this.say('Your purse is empty. They nod anyway.');
      if (c === 1) await this.say(X.song, X.who);
      return;
    }
    const c = await this.ui.choose('A street singer finishes a ballad about a knight who walked out of a book. The hat at her feet is nearly empty.', [`Drop in 2 ${Coin.name}`, 'Ask about the song', 'Walk on'], 'Street Singer');
    if (c === 0 && Coin.spend(2)) { await this.say('“Bless you! I’ll sing one for you tonight.”', 'Street Singer'); const lit = markDeed('kind'); if (lit.length) await this.say(`A star kindles in the night sky: ${lit.join(', ')}.`); }
    else if (c === 0) await this.say('Your purse is empty. She smiles anyway.');
    if (c === 1) await this.say(['“Old song. Older than the city. They say the knight came when the grey came down, and that there was… another. The last verse is lost.”'], 'Street Singer');
  }

  private async fountain() {
    const c = await this.ui.choose(CITY[this.house].fountain, [`Toss a coin and make a wish (1 ${Coin.name})`, 'Leave it']);
    if (c === 0 && Coin.spend(1)) {
      Sfx.chime();
      const r = Math.random();
      await this.say(r < 0.2 ? 'The coin sinks… and for a moment you smell woodsmoke from a home you have never seen.' : r < 0.5 ? 'Ripples. Somewhere, a bell rings once.' : 'The coin sinks without a sound.');
    }
  }

  private async child() {
    const c = await this.ui.choose('A thin child in a doorway holds out a hand.', [`Give 3 ${Coin.name}`, 'Give a kind word', 'Ignore them']);
    if (c === 0 && Coin.spend(3)) { this.changes(this.house, 1); await this.say('The child runs off to buy bread. Someone in a window nods at you.'); markDeed('kind'); if (this.girl) { changeTrust(2); await this.say('“Good. Now do it again tomorrow. That’s how it works, I think.”', GIRL.name); } }
    else if (c === 1) await this.say('“You’re a knight?” The child looks you up and down. “You’re short for a knight. And your boots are muddy. Do knights not have mums?”', 'Street Child');
  }

  private async merchant() {
    const c = await this.ui.choose(`“The best prices in ${FOLK[this.house].capital}, for you! For everyone else too, but mostly you.”`, ['Step up to the stall', 'Ask for news', 'Walk on'], 'Stall-keeper');
    if (c === 0) await this.enterShop('store');
    else if (c === 1) await this.say(`“${BANDITS} grow bold on the roads. And folk say the north is going grey, the way an ember does before it goes out. Nobody goes to look. Nobody sensible.”`, 'Stall-keeper');
  }

  /** Round 13: step into a shop. */
  private async enterShop(kind: ShopKind) {
    Sfx.page();
    this.cameras.main.fadeOut(250, 0, 0, 0);
    await this.wait(260);
    openOverlay(this, 'Shop', { kind, house: this.house });
    this.events.once('resume', () => this.cameras.main.fadeIn(300, 0, 0, 0));
  }

  private async pickpocket() {
    this.thief?.setVisible(false);
    remember(`thief_${this.house}`);
    const c = await this.ui.choose('A boy bumps into a merchant and slips a purse into his sleeve. He sees you see him.', ['Grab him and call the watch', 'Let him go', 'Make him give it back quietly']);
    if (c === 0) { this.changes(this.house, 3, undefined, 'Thief caught'); await this.say('The watch drags him off. The merchant thanks you; the boy does not look back.'); }
    else if (c === 1) { await this.say('He vanishes into the crowd. You hope he eats tonight.'); markDeed('dark'); }
    else { this.changes(this.house, 2); markDeed('kind'); await this.say('He hands it back, red-faced, and runs. The merchant never knew it was gone.'); if (this.girl) changeTrust(3); }
  }

  /** The audience. The ruler reacts to standing, deeds, Elowen, then asks for a choice. */
  private async audience() {
    const F = FOLK[this.house], own = ownHouse();
    const s = world().standing[this.house];
    if (recall(`aud_${this.house}`)) { await this.say(`${F.ruler[0].toUpperCase()}${F.ruler.slice(1)} is in council. The guards let you look, but not approach.`); return; }
    if (!this.own && s < 70) { await this.say(`“${F.ruler[0].toUpperCase()}${F.ruler.slice(1)} does not receive strangers.” (Standing ${s}/100: an audience needs 70.)`, 'Herald'); return; }
    remember(`aud_${this.house}`);
    this.busy = true;
    await this.walkTo(835, 134);
    this.face('up');
    this.ui.letterbox?.(true);
    const R = F.ruler.replace(/^the /, 'The ');
    const d = sky().deeds;
    await this.say(`You kneel before ${CITY[this.house].throne}. ${R} regards you for a long moment.`);
    // standing
    await this.say(s >= 70 ? '“So. The one the villages sing about. Rise; you have earned that much.”' : s >= 40 ? '“We have heard of you. Some of it good.”' : '“Your name came here before you did, and it was not a kind messenger.”', R);
    // deeds
    if (recall('chainTrade')) await this.say('“People vanish where you walk, and men in chains are sold in the hills. Do not think we are blind.”', R);
    else if (d.kind > d.dark + 2) await this.say('“The poor speak well of you. That is rarer than gold, and more useful.”', R);
    else if (d.dark > d.kind + 2) await this.say('“You are not afraid to get your hands dirty. Good. Neither am I.”', R);
    if (recall('justice')) await this.say('“You brought bandits to justice instead of selling them. The magistrates noticed.”', R);
    // Elowen
    if (world().companion) {
      const t = trust();
      await this.say(t >= 60 ? `“And the girl at your side trusts you. ${trustLabel(t)}. That tells me more than any herald.”` : t < 20 ? '“The girl stands as far from you as she can. Why?”' : '“And you bring a child to court. Curious.”', R);
      if (this.own) await this.say('Elowen whispers: “This is my house too. I remember the banners.”', GIRL.name);
    }
    await this.say(['“Hear me. The roads are failing. The north goes grey. And the houses would rather sharpen knives for each other than look up.”', '“I need someone who walked out of nowhere, owes no one, and can go where my envoys cannot.”'], R);
    const rivals: Record<HouseId, HouseId> = { baylor: 'sisaliss', sisaliss: 'baylor', walton: 'mithius', embera: 'chosen', mithius: 'walton', chosen: 'embera' };
    const to = rivals[this.house];
    const opts = this.own ? ['Swear fealty and carry the sealed letter', ...(world().companion ? ['Ask leave to take Elowen home first'] : []), 'Refuse: you serve no throne'] : ['Pledge friendship to this house', 'Bow and take your leave'];
    const c = await this.ui.choose(this.own ? `${R} holds out a letter under the seal of ${houseById(this.house).name}, addressed to ${FOLK[to].capital}.` : `${R} waits for your answer.`, opts, R);
    const pick = opts[c];
    if (pick.startsWith('Swear')) {
      remember('ch4_oath'); remember('envoyTo', HOUSES.findIndex((x) => x.id === to) + 1);
      this.changes(this.house, 10, undefined, 'Sworn to the throne');
      await this.say([`You swear. ${R} presses the letter into your hands. It is heavier than paper should be.`, `“Take it to ${FOLK[to].capital}. Do not open it. And do not let ${BANDITS} take it from you.”`], R);
    } else if (pick.startsWith('Ask leave')) {
      remember('ch4_elowen'); changeTrust(10);
      await this.say([`${R} looks at the girl, then at you, and something in the hard face softens.`, '“Go. Find her people. A knight who keeps small promises might keep large ones. Come back when it is done.”', 'Elowen marches out of the hall beside you, chin up, as if she won the audience herself.'], R);
    } else if (pick.startsWith('Refuse')) {
      remember('ch4_free');
      this.changes(this.house, -10, undefined, 'Refused the throne');
      await this.say(['A murmur runs through the hall.', '“Free, then. Free men die on the road like anyone else. Do not expect my banners when you need them.”'], R);
    } else if (pick.startsWith('Pledge')) {
      this.changes(this.house, 6, undefined, 'Friend of the house');
      await this.say(`“Then ${houseById(this.house).name} will remember you. Whatever ${houseById(ownHouse()).name} thinks of that.”`, R);
    } else await this.say('“Go in peace. The roads are long.”', R);
    if (this.own) remember('ch4_audience');
    this.ui.letterbox?.(false);
    this.busy = false;
    this.ui.objective(recall('ch4_oath') && this.own ? `Carry the sealed letter to ${FOLK[to].capital}. (M: map)` : recall('ch4_elowen') && this.own ? 'Take Elowen home. Where is home for her? (To be continued.)' : 'The world map (M) leads anywhere you like.');
    void own;
  }
}
