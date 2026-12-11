import Phaser from 'phaser';
import { RoomScene, type Interactable } from '../../systems/room';
import { Sfx } from '../../core/audio';
import { Music, Recorded } from '../../core/audiofiles';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { houseById, type HouseId } from '../../core/houses';
import { FRAME } from '../../art/characters';
import { heroTexture } from '../../art/hero';
import { BIOMES, HW, makeHomeland } from '../../art/homeland';
import { makeNpcs, travellerHouse } from '../../art/npcs';
import { ambient, dust, grade, light, parallax, soften } from '../../fx/hd2d';
import { openOverlay } from '../../core/codex';
import { ZOOM } from '../../core/constants';
import { HORSE_COATS } from '../../art/horse';
import { progress } from '../../systems/progress';
import {
  Coin, ITEMS, addItem, bump, catchChance, deed, describeChange, equip, has, itemById, recall, remember, sellPrice, standingLabel, world,
} from '../../systems/world';
import { weaponBlock, WEAPONS } from '../../systems/progress';
import { Sky, advance, clock } from '../../systems/time';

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
  private sunGlow?: Phaser.GameObjects.Image;
  private clockTxt?: Phaser.GameObjects.Text;

  constructor() {
    super('Homeland');
  }

  init(data: { at?: At }) {
    this.at = data.at ?? 'village';
    this.trail = [];
  }

  create() {
    const hero = Save.data.hero!;
    this.house = hero.house;
    const b = BIOMES[this.house];
    const h = houseById(this.house);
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
    cottage(50, 0); cottage(130, 1); cottage(320, 0); cottage(410, 1);
    this.add.image(220, 104, 'hl_stall').setOrigin(0.5, 1).setDepth(104); this.wall(198, 96, 44, 8);
    this.add.image(268, 120, 'hl_well').setOrigin(0.5, 1).setDepth(120); this.wall(258, 114, 20, 6);
    for (const x of [90, 180, 365, 455]) { this.add.image(x, 106, 'hl_lantern').setOrigin(0.5, 1).setDepth(106); L(light(this, x, 74, 0.35, 0xffb050, 0.55, 0.15)); L(light(this, x, 104, 0.6, 0xffa040, 0.3)); }
    this.add.image(486, 110, 'hl_sign').setOrigin(0.5, 1).setDepth(110);
    // ---- road (470-860) and wilderness (860+) ----
    const trees = [520, 590, 760, 880, 930, 975, 1010, 1060, 1100, 1190, 1225];
    trees.forEach((x, i) => { this.add.image(x, 99 + (i % 3), 'hl_tree').setOrigin(0.5, 1).setDepth(99); });
    [[960, 146], [1040, 148], [1130, 147], [560, 148]].forEach(([x, y]) => { this.add.image(x, y, 'hl_tree').setOrigin(0.5, 1).setDepth(y); this.wall(x - 2, y - 3, 4, 3); });
    [[700, 146], [900, 112], [1080, 142], [620, 104]].forEach(([x, y]) => { this.add.image(x, y, 'hl_rock').setOrigin(0.5, 1).setDepth(y); this.wall(x - 6, y - 4, 12, 4); });
    for (let i = 0; i < 40; i++) { const x = 480 + ((i * 97) % 760), y = 104 + ((i * 37) % 44); this.add.image(x, y, 'hl_tuft').setOrigin(0.5, 1).setDepth(y - 1); }
    this.add.image(668, 118, 'hl_cart').setOrigin(0.5, 1).setDepth(118).setAngle(this.helpedCart() ? 0 : 8); this.wall(650, 112, 36, 6);
    this.add.image(1168, 104, 'hl_tent').setOrigin(0.5, 1).setDepth(104); this.wall(1146, 96, 46, 8);
    this.add.image(1140, 116, 'hl_fire').setOrigin(0.5, 1).setDepth(116);
    L(light(this, 1140, 108, 0.5, 0xff8030, 0.7, 0.3)); L(light(this, 1140, 118, 1.1, 0xff7020, 0.35));

    // foreground, out of focus
    [40, 620, 1000, 1500].forEach((x) => soften(parallax(this.add.image(0, 0, 'hl_tree').setOrigin(0.5, 1).setScale(2.2).setDepth(9500).setTint(0x4a5060).setAlpha(0.85), 1.3, x, 196, cam), 2.5));

    if (b.mood === 'evening') ambient(this, HW, 180, b.ambient, 1);
    dust(this, 0, 40, HW, 110, b.snow ? 0xffffff : 0xfff2d0, b.snow ? 3 : 1.2);
    grade(this, b.mood, { tilt: 0.35 });
    cam.fadeIn(800, 0, 0, 0);
    Music.start();

    // ---- people ----
    const npc = (key: string, x: number, y: number, face: 'down' | 'side' = 'down', flip = false) => {
      this.add.image(x, y - 1, 'shadow').setDepth(y - 0.5);
      return this.add.sprite(x, y, key, face === 'down' ? FRAME.down : FRAME.side).setOrigin(0.5, 1).setDepth(y).setFlipX(flip);
    };
    npc('npc_merchant', 220, 108);
    npc('npc_elder', 290, 122);
    npc('npc_guard', 470, 116, 'side', false);
    this.villager = npc('npc_villager', 160, 128);
    this.tweens.add({ targets: this.villager, x: 250, duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', onYoyo: () => this.villager!.setFlipX(true), onRepeat: () => this.villager!.setFlipX(false) });
    this.villager.play('npc_villager_side');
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
      this.girl = this.add.sprite(start.x + 14, start.y - 2, 'npc_girl', FRAME.side).setOrigin(0.5, 1).setFlipX(true);
      this.add.existing(this.girl);
    }

    // ---- the horse (step 6, started; placeholder) ----
    const hs = this.horseState();
    this.horse = this.add.sprite(hs.owned ? start.x - 16 : 388, hs.owned ? start.y : 112, 'horse', hs.coat * 2).setOrigin(0.5, 1).setScale(1.15).setDepth(hs.owned ? start.y : 112).setFlipX(false);
    this.horseThing = { x: 388, y: 118, r: 20, hintY: 84, use: () => this.horseTalk(),
      // while riding, anything else in reach (the camp, people) takes priority over dismounting
      enabled: () => !this.horseState().riding || !this.things.some((t) => t !== this.horseThing && (t.enabled?.() ?? true) && Phaser.Math.Distance.Between(t.x, t.y, this.player.x, this.player.y) < t.r) };
    this.things.push(this.horseThing);

    // ---- interactions ----
    this.things.push({ x: 220, y: 116, r: 16, hintY: 80, use: () => this.merchant() });
    this.things.push({ x: 244, y: 108, r: 9, hintY: 86, use: () => this.stealStall() });
    this.things.push({ x: 290, y: 126, r: 14, hintY: 92, use: () => this.elder() });
    this.things.push({ x: 470, y: 120, r: 14, hintY: 86, use: () => this.guard() });
    this.villagerThing = { x: 0, y: 0, r: 14, hintY: 0, use: () => this.villagerTalk() };
    this.things.push(this.villagerThing);
    this.things.push({ x: 694, y: 126, r: 16, hintY: 92, use: () => this.traveller() });
    this.things.push({ x: 1140, y: 122, r: 18, hintY: 96, use: () => this.camp() });
    this.things.push({ x: 596, y: 122, r: 14, hintY: 88, enabled: () => clock().season === 'Summer', use: () => this.herald() });
    this.things.push({ x: 486, y: 114, r: 12, hintY: 86, use: () => this.say([`A sign: "Village (name TBD)." Below it, the sigil of ${h.name}.`, `This is a placeholder village in the ${b.label}, the homeland biome of your house.`]) });
    if (this.girl) this.things.push({ x: 0, y: 0, r: 12, hintY: 0, use: () => this.girlTalk() });

    // HUD
    this.coinTxt = this.ui.add.text(940, 14, '', { fontFamily: 'Pixelify Sans, monospace', fontSize: '18px', color: '#e9cc7a', stroke: '#120d18', strokeThickness: 4 }).setOrigin(1, 0).setDepth(7);
    this.clockTxt = this.ui.add.text(940, 38, '', { fontFamily: 'Pixelify Sans, monospace', fontSize: '14px', color: '#c8d4e8', stroke: '#120d18', strokeThickness: 4 }).setOrigin(1, 0).setDepth(7);
    this.events.once('shutdown', () => { this.coinTxt?.destroy(); this.clockTxt?.destroy(); });
    this.events.on('pause', () => { this.coinTxt?.setVisible(false); this.clockTxt?.setVisible(false); });
    this.events.on('resume', () => { this.coinTxt?.setVisible(true); this.clockTxt?.setVisible(true); this.refreshHud(); });
    this.refreshHud();

    this.time.delayedCall(900, () => {
      if (this.at === 'road' && !recall('arrived')) {
        remember('arrived');
        this.run(async () => {
          await this.say('The road runs west, into the lands of your own house.', undefined);
          if (this.girl) await this.say('“Is it far?” the girl asks. “I think my home is that way.”', 'The Girl');
          this.ui.objective('Follow the road west to the village.');
        });
      } else this.updateObjective();
    });
  }

  private helpedCart() { return !!recall('cartHelped'); }

  private updateObjective() {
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

  private change(house: HouseId, delta: number, flag?: string) {
    const c = deed(house, delta, flag);
    Sfx.chime();
    this.toast(`Standing: ${describeChange(c)}`);
    this.refreshHud();
  }

  // ---------- NPCs ----------
  private async elder() {
    const own = this.house;
    const w = world();
    if (!recall('metElder')) {
      remember('metElder');
      await this.say(['A stranger in our colours, with a child beside them. And bloodied.', 'Who are you?'], 'Village Elder');
      const c = await this.ui.choose('Answer the elder.', ['“A knight. Bandits held us on the road.”', '“Nobody yet.”', '“That is my business.”'], 'Village Elder');
      if (c === 0) { remember('elderHonest'); await this.say('Bandits. They camp in the wild to the east and rob our carts. Drive them off and this village will owe you.', 'Village Elder'); }
      else if (c === 1) { await this.say('Then you are a hedge knight. Nobody gives honour; you earn it. Start with the bandits camped to the east.', 'Village Elder'); }
      else { remember('elderRude'); await this.say('Hm. Then earn your welcome. Bandits camp to the east. Deal with them.', 'Village Elder'); }
      if (this.girl) await this.say('The child is not from here. Her home lies further on, I think. (Her home is TBD in the scripts.)', 'Village Elder');
      this.updateObjective();
      return;
    }
    if (recall('roadWins') && !recall('elderReward')) {
      remember('elderReward');
      await this.say([recall('elderRude') ? 'I misjudged you. The road is clear.' : 'The road is clear! You kept your word.', 'Take this, and know that this house remembers.'], 'Village Elder');
      Coin.add(10);
      this.change(own, 8, 'deedRoad');
      await this.say(`(+10 ${Coin.name}. Your standing with ${houseById(own).name} rose. The guard at the gate will hear of it.)`);
      this.updateObjective();
      return;
    }
    const lines: string[] = [];
    if (recall('caught')) lines.push('I hear you have quick fingers. This village forgives slowly.');
    else if (recall('elderReward')) lines.push('Our carts move again, thanks to you.');
    else lines.push('The bandits are still out there, east of the road.');
    if (recall('cartHelped')) lines.push(`And a ${houseById(travellerHouse(own)).name} trader sang your praises on the way through.`);
    const c = await this.ui.choose(lines.join(' '), ['Ask about the houses', 'Ask about the girl', 'Leave'], 'Village Elder');
    if (c === 0) await this.say(['Six great houses, each in its own land. Deeds raise or lower your standing with each one.', 'Help one house and another may hear about it.', `To us, you are ${standingLabel(w.standing[own]).toLowerCase()}.`], 'Village Elder');
    if (c === 1) await this.say('Keep her safe. Where she belongs is a road for another day. (TBD)', 'Village Elder');
  }

  private async guard() {
    const w = world();
    const own = this.house;
    if (recall('captives') > 0) {
      const c = await this.ui.choose(`You bring a bound bandit to the gate. (Captives: ${recall('captives')})`, ['Hand over for justice (+3 standing, 5 bounty)', 'Sell to the labour camp (20, but the house frowns: −3)', 'Not now'], 'Gate Guard');
      if (c === 0) { remember('captives', recall('captives') - 1); Coin.add(5); this.change(own, 3, 'justice'); await this.say('“The magistrate will see them hanged or freed. Not your worry now.”', 'Gate Guard'); }
      if (c === 1) { remember('captives', recall('captives') - 1); Coin.add(20); this.change(own, -3, 'soldCaptive'); await this.say('The guard counts out the coin without meeting your eye. (Enslaving enemies: placeholder rules, TBD.)', 'Gate Guard'); }
      if (c !== 2) return;
    }
    if (w.fine > 0) {
      const c = await this.ui.choose(recall('escaped') ? `“You! The one who broke out of the cells.” The fine is now ${w.fine} ${Coin.name}.` : `You owe a fine of ${w.fine} ${Coin.name} for theft.`, [`Pay ${w.fine}`, 'Refuse'], 'Gate Guard');
      if (c === 0) {
        if (Coin.spend(w.fine)) { w.fine = 0; remember('banned', 0); remember('escaped', 0); Sfx.confirm(); this.refreshHud(); await this.say('Paid in full. Keep your hands to yourself.', 'Gate Guard'); }
        else { Sfx.deny(); await this.say('You haven\'t got it. Come back when you do.', 'Gate Guard'); }
      } else { this.change(own, -4); await this.say('Then you are no friend of this house. Guards! Take them to the cells.', 'Gate Guard'); return this.arrest(); }
      return;
    }
    const s = w.standing[own];
    const label = standingLabel(s);
    // the standing reaction: what the guard says changes with your standing
    const line = {
      Honoured: 'The guard drops to one knee. “An honour to have you back, ser.”',
      Trusted: 'The guard salutes. “The elder speaks well of you. The road is safer for it.”',
      Known: '“Good day. Mind the road east.”',
      Unknown: '“Keep moving, stranger.”',
      Distrusted: '“I have my eye on you, thief.”',
      Hated: '“You\'re not welcome here. One more step out of line and it\'s the cells.”',
    }[label];
    if (bump('guardTalks') > 1 || label !== 'Unknown') this.player.anims.stop();
    await this.say([line, `(Standing with ${houseById(own).name}: ${label}, ${s})`], 'Gate Guard');
    const c = await this.ui.choose('…', ['Leave', `Pickpocket (${catchChance(55, progress().side.pickpocket, true)}% to be caught)`], 'Gate Guard');
    if (c === 1) await this.pickpocket('the guard', 55, true, 8);
  }

  private async villagerTalk() {
    const n = bump('villagerTalks');
    const rumours = [
      'They say the seasons hit hardest at the top of the world.',
      'A merchant told me prices are mostly fixed, but some lands pay more.',
      'Watch the east road. Bandits.',
    ];
    const c = await this.ui.choose(n === 1 ? '“Oh! A new face.”' : n < 4 ? '“You again.”' : '“You do like to talk, don\'t you?”', ['Talk', `Pickpocket (${catchChance(35, progress().side.pickpocket, false)}% to be caught)`, 'Leave'], 'Villager');
    if (c === 0) await this.say(recall('caught') ? 'I\'d rather not talk to a thief.' : rumours[(n - 1) % rumours.length], 'Villager');
    if (c === 1) await this.pickpocket('the villager', 35, false, 5);
  }

  private async pickpocket(who: string, base: number, watched: boolean, loot: number) {
    const p = progress();
    const chance = catchChance(base, p.side.pickpocket, watched);
    await this.wait(300);
    if (Math.random() * 100 < chance) return this.caught(`You reach for ${who}'s purse… and a hand closes on your wrist.`);
    const got = 2 + Math.floor(Math.random() * loot);
    Coin.add(got);
    p.side.pickpocket = Math.round((p.side.pickpocket + 0.3) * 10) / 10;
    Save.write();
    Sfx.blip();
    this.refreshHud();
    await this.say(`You lift ${got} ${Coin.name} from ${who}. Nobody noticed. (Pickpocketing grows with use.)`);
  }

  private async caught(text: string) {
    const w = world();
    bump('caught');
    w.fine += 10;
    remember('banned');
    Sfx.deny();
    this.cameras.main.shake(200, 0.006);
    await this.say([text, `Caught! A fine of 10 ${Coin.name} is owed at the gate.`]);
    this.change(this.house, -6, 'thief');
    this.refreshHud();
    // caught again while already distrusted, or a third time: straight to the cells
    if (w.standing[this.house] <= -5 || (recall('caught') ?? 0) >= 3) {
      await this.say('“That\'s the last time.” Guards seize you by both arms.', 'Gate Guard');
      return this.arrest();
    }
  }

  /** Prison (round 5): getting caught can end in a cell, with ways out. */
  private async arrest() {
    Sfx.deny();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    await this.wait(650);
    Save.data.checkpoint = 'ch3_homeland';
    Save.write();
    this.scene.start('Prison', { mode: 'cell' });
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
  }

  private async merchant() {
    const w = world();
    if (recall('banned') && w.fine > 0) { await this.say('I don\'t trade with thieves. Settle your fine with the guard first.', 'Merchant'); return; }
    const disc = w.standing[this.house] >= 15 ? 0.9 : 1;
    for (;;) {
      const c = await this.ui.choose(`“Fixed prices, fair goods.”${disc < 1 ? ' (Trusted: 10% off)' : ''}  You have ${w.coin} ${Coin.name}.`, ['Buy', 'Sell', 'Equip', 'Leave'], 'Merchant');
      if (c === 3 || c < 0) return;
      if (c === 0) {
        const stock = ITEMS.filter((i) => i.price > 0 && i.id !== 'shortsword');
        const shown = stock.slice(0, 6);
        const k = await this.ui.choose('What will you buy?', [...shown.map((i) => `${i.name}  ${Math.ceil(i.price * disc)}`), 'Back'], 'Merchant');
        if (k < 0 || k >= shown.length) continue;
        const it = shown[k];
        const cost = Math.ceil(it.price * disc);
        if (!Coin.spend(cost)) { Sfx.deny(); await this.say(`You need ${cost} ${Coin.name}.`, 'Merchant'); continue; }
        addItem(it.id); if (!Recorded.pick(['coin', 'coin2'], 0.5)) Sfx.confirm(); this.refreshHud();
        await this.say(`Bought: ${it.name}. ${it.desc}`);
        if (it.kind !== 'consumable') await this.tryEquip(it.id);
      } else if (c === 1) {
        const inv = Object.entries(w.inv).filter(([id, n]) => n > 0 && !(id === w.weapon && n === 1) && !(id === w.armor && n === 1)).slice(0, 6);
        if (!inv.length) { await this.say('You have nothing I want.', 'Merchant'); continue; }
        const k = await this.ui.choose('What will you sell?', [...inv.map(([id, n]) => `${itemById(id).name} ×${n}  +${sellPrice(itemById(id))}`), 'Back'], 'Merchant');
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

  private async traveller() {
    const th = travellerHouse(this.house);
    const hn = houseById(th).name;
    if (recall('cartHelped')) { await this.say(`“${hn} won't forget you, friend.”`, 'Trader'); return; }
    if (recall('robbedTrader')) { await this.say('The trader eyes you warily and keeps a hand on the purse.', 'Trader'); return; }
    const c = await this.ui.choose(`A trader of ${hn} strains at a cart stuck in the mud. “Help a traveller?”`, ['Help push the cart', `Rob the trader (${catchChance(40, progress().side.pickpocket, false)}% to be caught)`, 'Walk on'], 'Trader');
    if (c === 0) {
      Sfx.thud(); this.cameras.main.shake(300, 0.004);
      remember('cartHelped');
      await this.say('Together you heave the cart free.');
      this.change(th, 6);
      await this.say([`“Thank you! ${hn} will hear of this.” `, '(Help one house and the others hear of it too.)'], 'Trader');
    } else if (c === 1) {
      remember('robbedTrader');
      const chance = catchChance(40, progress().side.pickpocket, false);
      if (Math.random() * 100 < chance) { await this.say('“Thief!” the trader shouts.'); this.change(th, -8); bump('caught'); }
      else { const got = 6 + Math.floor(Math.random() * 6); Coin.add(got); this.refreshHud(); await this.say(`You slip ${got} ${Coin.name} from the trader's purse while they push.`); }
    }
  }

  private async camp() {
    const c = await this.ui.choose(recall('roadWins') ? 'More bandits have drifted back to the camp.' : 'A bandit camp. Two of them sit by the fire.', [this.horseState().riding ? 'Charge in on horseback' : 'Fight (bandits: placeholder foes)', 'Leave'], undefined);
    if (c !== 0) return;
    this.goto('Battle', { kind: 'road' });
  }

  private async herald() {
    const hs = this.horseState();
    const c = await this.ui.choose('“Hear ye! The summer tourney rides today. Knights of every house may enter.”', [`Enter the joust (10 ${Coin.name}${hs.owned ? '' : ', needs a horse'})`, 'Leave'], 'Herald');
    if (c !== 0) return;
    if (!hs.owned) { Sfx.deny(); return this.say('“No horse, no joust. There is one for sale in the village.”', 'Herald'); }
    if (!Coin.spend(10)) { Sfx.deny(); return this.say(`“The entry fee is 10 ${Coin.name}.”`, 'Herald'); }
    this.refreshHud();
    this.goto('Joust');
  }

  private async girlTalk() {
    const n = bump('girlTalks');
    const lines = ['“Thank you for cutting the ropes.”', '“I can patch you up in a fight. I watched the healers do it.”', '“Are we nearly home?”'];
    await this.say(lines[(n - 1) % lines.length], 'The Girl');
  }

  private horseState() {
    const w = world();
    if (!w.horse) w.horse = { owned: false, coat: 0, riding: false };
    return w.horse;
  }

  private async horseTalk() {
    const hs = this.horseState();
    if (!hs.owned) {
      const c = await this.ui.choose(`A sturdy horse is tied by the last cottage. (Horse: placeholder, step 6)`, [`Buy the horse (40 ${Coin.name})`, 'Leave it']);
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
      this.speed = 104;
      const fx = this.facing === 'left' ? 1 : -1;
      const hop = moving && Math.floor(this.horsePhase * 7) % 2 ? 0.6 : 0;
      this.horse.setPosition(this.player.x, this.player.y + 1).setDepth(this.player.y - 0.4).setFlipX(this.facing === 'left');
      // seat the rider visually on the saddle without moving the collision position
      this.player.setOrigin(0.5 - fx / this.player.width, 1 + (7 + hop) / this.player.height).setDepth(this.player.y - 0.2);
      if (moving) this.horsePhase += dtMs / 1000;
      this.horse.setFrame(hs.coat * 2 + (moving ? Math.floor(this.horsePhase * 7) % 2 : 0));
    } else {
      this.speed = 62;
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
    this.clockTxt?.setText(ck.label);
    this.sunGlow?.setAlpha(0.7 * ck.daylight);
    this.updateHorse(dt, Math.hypot(this.player.x - ox, this.player.y - oy) > 0.05);
    if (this.villager && this.villagerThing) { const v = this.villagerThing; v.x = this.villager.x; v.y = this.villager.y + 4; v.hintY = this.villager.y - 30; }
    if (this.girl) {
      const g = this.things[this.things.length - 1];
      g.x = this.girl.x; g.y = this.girl.y + 3; g.hintY = this.girl.y - 26;
      const last = this.trail[this.trail.length - 1];
      if (!last || Math.hypot(last.x - this.player.x, last.y - this.player.y) > 1.5) this.trail.push({ x: this.player.x, y: this.player.y });
      if (this.trail.length > 12) {
        const p = this.trail.shift()!;
        const dx = p.x - this.girl.x;
        this.girl.setPosition(p.x, p.y);
        if (Math.abs(dx) > 0.2) { this.girl.setFlipX(dx < 0); if (this.girl.anims.currentAnim?.key !== 'npc_girl_side' || !this.girl.anims.isPlaying) this.girl.play('npc_girl_side'); }
      } else if (this.girl.anims.isPlaying) this.girl.anims.stop();
      this.girl.setDepth(this.girl.y);
    }
    if (!this.busy && !this.ui.talking && Controls.key('KeyI')) { Sfx.select(); openOverlay(this, 'Bag'); }
    if (this.player.x > HW - 10 || this.player.x < 8) {
      if (!this.busy && !recall('edgeNote')) { remember('edgeNote'); this.run(() => this.say('The land goes on, but the rest of this homeland is not built yet.')); }
    }
    void has;
  }
}
