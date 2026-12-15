import { shake } from '../fx/shake';
import { changeTrust } from '../systems/crime';
import { currentCapital } from '../systems/travel';
import Phaser from 'phaser';
import { perk, train, weaponClass } from '../systems/sky';
import { elowenFights, type Crime, type Fighter } from '../systems/crime';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { Music, Recorded } from '../core/audiofiles';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { Save } from '../core/save';
import { houseById } from '../core/houses';
import { FRAME } from '../art/characters';
import { heroTexture } from '../art/hero';
import { BIOMES, makeHomeland } from '../art/homeland';
import { makeNpcs } from '../art/npcs';
import { grade } from '../fx/hd2d';
import { arrowFx, itemFx, skillFx } from '../fx/battlefx';
import { UIScene } from '../systems/ui';
import { gainXp, useStat } from '../systems/progress';
import { Coin, addItem, bump, deed, itemById, recall, remember, world } from '../systems/world';
import { clock, skyTint, SEASON_TINT } from '../systems/time';
import { GIRL } from '../core/names';
import { alive, bandits, girlUnit, heroUnit, hurt, skillOf, strike, type Hit, type Unit } from '../systems/battle';

type Kind = 'field' | 'road' | 'ordeal';
type Ordeal = { opp: Fighter; champ: Fighter | null; crime: Crime; poisoned?: boolean };
const fighter = (f: Fighter, side: 'party' | 'foe', tex: string): Unit => ({ id: side === 'party' ? 'hero' : 'brute', name: f.name, role: side === 'party' ? 'Knight' : 'Tank', side, tex, hp: 30 + f.lvl * 7, maxHp: 30 + f.lvl * 7, atk: Math.round(4 + f.lvl * 1.6), def: Math.floor(f.lvl / 2), spd: 4 + Math.floor(f.lvl / 2), crit: 8, st: { bleed: 0, stun: 0, guard: false, rally: 0, weak: 0 }, cd: 0 });
type Pending = { kind: 'menu'; n: number; idx: number; resolve: (i: number) => void; cancel: boolean } | { kind: 'target'; list: Unit[]; idx: number; resolve: (u: Unit | null) => void };

/** Turn-based party battle (build order Step 5). 'field' = the opening battle; 'road' = repeatable bandits on the road. */
export class BattleScene extends Phaser.Scene {
  private kind: Kind = 'field';
  private units: Unit[] = [];
  private spr = new Map<Unit, Phaser.GameObjects.Sprite>();
  private bars = new Map<Unit, { bar: Phaser.GameObjects.Rectangle; txt: Phaser.GameObjects.Text; stx: Phaser.GameObjects.Text }>();
  private log!: Phaser.GameObjects.Text;
  private menuTexts: Phaser.GameObjects.Text[] = [];
  private cursor!: Phaser.GameObjects.Text;
  private pending: Pending | null = null;
  private menuLabels: string[] = [];
  private turnTxt!: Phaser.GameObjects.Text;
  /** Round 5: fighting on horseback (road battles, when you ride in). */
  private mounted = false;
  private steed?: Phaser.GameObjects.Sprite;
  private chargeCd = 0;
  /** Round 10 (VIII): stamina, so house skills can't be spammed. */
  private sta = 8;
  private readonly STA_MAX = 10;
  private staBar?: Phaser.GameObjects.Rectangle;
  private staTxt?: Phaser.GameObjects.Text;
  private curBase = { x: 0, y: 0 };
  private camBase?: { z: number; x: number; y: number };
  /** The camera at rest (the render scale sets its zoom, so cinematic moves are relative to it). */
  private rest() { const c = this.cameras.main; if (!this.camBase) this.camBase = { z: c.zoom, x: c.midPoint.x, y: c.midPoint.y }; return this.camBase; }
  private skip = false;
  private tapped = false;

  constructor() {
    super('Battle');
  }

  private ordeal?: Ordeal;
  private fx8 = { firstMelee: true, firstShot: true, skirmish: false, riposte: false };
  init(data: { kind?: Kind; ordeal?: Ordeal }) {
    this.kind = data.kind ?? 'field';
    this.ordeal = data.ordeal;
    this.fx8 = { firstMelee: true, firstShot: true, skirmish: false, riposte: false };
    this.spr.clear();
    this.bars.clear();
    this.pending = null;
    this.unread = false; this.more = undefined; this.skip = false; this.tapped = false;
    const h = world().horse;
    this.mounted = this.kind === 'road' && !!h?.owned && !!h?.riding;
    this.chargeCd = 0;
    this.steed = undefined;
  }

  create() {
    Music.area('battle');
    const hero = Save.data.hero!;
    const house = houseById(hero.house);
    const b = BIOMES[hero.house];
    const ui = UIScene.get(this);
    ui.touchEnabled = false;
    ui.setTouchVisible(false);
    this.events.once('shutdown', () => { ui.touchEnabled = true; ui.setTouchVisible(true); });
    makeHomeland(this, b);
    makeNpcs(this, hero.house);
    heroTexture(this, hero, 'hero');

    // backdrop: the field, from the house's biome, lit HD-2D style
    this.add.image(0, 0, 'hl_sky').setOrigin(0).setScale(3);
    this.add.image(-200, 340, 'hl_far').setOrigin(0, 1).setScale(3).setAlpha(0.95);
    this.add.image(-600, 400, 'hl_mid').setOrigin(0, 1).setScale(3);
    this.add.image(-1500, 300, 'hl_ground').setOrigin(0).setScale(3);
    for (const [x, y, s] of [[90, 330, 3], [880, 320, 3.2], [40, 520, 5], [930, 540, 5.5]] as const) this.add.image(x, y, 'hl_tree').setOrigin(0.5, 1).setScale(s).setAlpha(y > 500 ? 0.9 : 1).setTint(y > 500 ? 0x555555 : 0xffffff);
    if (this.kind === 'field') this.add.image(840, 400, 'hl_cart').setOrigin(0.5, 1).setScale(3).setAngle(-12);
    // Round 6: light shafts, drifting motes and swaying foreground grass
    const shafts = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    for (const x of [560, 700, 840]) shafts.fillStyle(b.sun, 0.06).fillPoints([new Phaser.Geom.Point(x, 0), new Phaser.Geom.Point(x + 60, 0), new Phaser.Geom.Point(x - 90, 430), new Phaser.Geom.Point(x - 200, 430)], true);
    this.tweens.add({ targets: shafts, alpha: 0.6, duration: 3000, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.particles(0, 0, 'mote', { x: { min: 0, max: GAME_W }, y: { min: 120, max: 420 }, lifespan: 5000, speedX: { min: -8, max: 8 }, speedY: { min: -6, max: 4 }, scale: { min: 1, max: 2 }, alpha: { onEmit: () => 0, onUpdate: (_p: unknown, _k: string, t: number) => Math.sin(t * Math.PI) * 0.6 }, tint: 0xfff0c8, frequency: 140, blendMode: 'ADD' });
    for (let i = 0; i < 26; i++) { const t = this.add.image(i * 38 + (i % 3) * 7, 432, 'hl_tuft').setOrigin(0.5, 1).setScale(4).setTint(0x5a5a48); this.tweens.add({ targets: t, angle: { from: -4, to: 4 }, duration: 1400 + (i % 5) * 200, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
    const sun = this.add.image(760, 70, 'glow').setScale(4).setTint(b.sun).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: sun, alpha: 0.35, duration: 2400, yoyo: true, repeat: -1 });

    // units
    const od = this.kind === 'ordeal' ? this.ordeal : undefined;
    const party: Unit[] = [od?.champ ? fighter(od.champ, 'party', 'npc_traveller') : heroUnit(hero.house, hero.name)];
    if (this.mounted) { party[0].atk += 2; party[0].spd += 2; }
    if (this.kind === 'road' && world().companion && elowenFights()) party.push(girlUnit());
    this.units = [...party, ...(od ? [fighter(od.opp, 'foe', 'npc_guard')] : bandits(this.kind === 'ordeal' ? 'road' : this.kind))];
    const place = (u: Unit, i: number) => {
      const foe = u.side === 'foe';
      const x = foe ? 640 + i * 90 : 330 - i * 100;
      const y = 400 + (i % 2) * 22;
      this.add.image(x, y - 2, 'foot_shadow').setScale(u.id === 'hero' && this.mounted ? 7 : 4.5, 4).setAlpha(0.9);
      const s = this.add.sprite(x, y, u.tex, FRAME.side).setOrigin(0.5, 1).setScale(u.id === 'girl' ? 3.4 : 5).setFlipX(foe);
 this.spr.set(u, s);
      if (u.id === 'hero' && this.mounted) {
        const coat = world().horse!.coat;
        this.steed = this.add.sprite(x, y, 'horse', coat * 2).setOrigin(0.5, 1).setScale(5);
        s.setY(y - 62).setDepth(1);
      }
    };
    party.forEach(place);
    // idle breathing
    this.units.filter((u) => u.side === 'foe').forEach(place);
    for (const [, sp] of this.spr) this.tweens.add({ targets: sp, scaleY: sp.scaleY * 1.03, duration: 900 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    if (this.steed) this.tweens.add({ targets: this.steed, scaleY: 5.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    UIScene.get(this).clearObjective();
    if (this.kind === 'field') {
      // the girl, tied up beside the cart
      const g = this.add.sprite(820, 410, 'npc_girl', FRAME.down).setOrigin(0.5, 1).setScale(4);
      g.setName('captive');
      this.add.rectangle(820, 380, 38, 5, 0x6a4a2a);
    }

    // Round 5: time of day and season colour the field
    const ck = clock();
    this.add.rectangle(0, 0, GAME_W, GAME_H, skyTint(Math.max(0.35, ck.daylight), ck.hour), 1).setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.add.rectangle(0, 300, GAME_W, GAME_H - 300, SEASON_TINT[ck.season], 1).setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    if (ck.season === 'Winter' || b.snow) this.add.particles(0, 0, 'mote', { x: { min: 0, max: GAME_W }, y: -10, lifespan: 6000, speedY: { min: 40, max: 80 }, speedX: { min: -15, max: 10 }, scale: { min: 1, max: 2.5 }, frequency: 40 });
    if (ck.season === 'Autumn') this.add.particles(0, 0, 'mote', { x: { min: 0, max: GAME_W }, y: -10, lifespan: 7000, speedY: { min: 30, max: 60 }, speedX: { min: -30, max: 30 }, scale: { min: 2, max: 3 }, rotate: { min: 0, max: 360 }, frequency: 160, tint: [0xd86a2a, 0xe8a03a] });

    // HUD
    const pg = this.add.graphics();
    pg.fillStyle(COLORS.panel, 0.94).fillRoundedRect(16, 430, GAME_W - 32, 96, 10);
    pg.lineStyle(2, COLORS.gold, 0.9).strokeRoundedRect(16, 430, GAME_W - 32, 96, 10);
    this.units.forEach((u, i) => {
      const col = u.side === 'party' ? 0 : 1;
      const row = this.units.filter((x) => x.side === u.side).indexOf(u);
      const x = 34 + col * 300, y = 442 + row * 40;
      this.add.text(x, y, `${u.name}`, { fontFamily: FONT_UI, fontSize: '16px', color: u.side === 'party' ? COLORS.paper : '#f0b0a0' });
      this.add.text(x + 160, y, u.role, { fontFamily: FONT_UI, fontSize: '12px', color: '#8a8098' });
      this.add.rectangle(x, y + 22, 140, 8, 0x2a2232).setOrigin(0, 0.5);
      const bar = this.add.rectangle(x, y + 22, 140, 8, u.side === 'party' ? 0x6ac86a : 0xd85a4a).setOrigin(0, 0.5);
      const txt = this.add.text(x + 146, y + 14, '', { fontFamily: FONT_UI, fontSize: '13px', color: COLORS.dim });
      const stx = this.add.text(x + 200, y + 14, '', { fontFamily: FONT_UI, fontSize: '13px', color: '#e8c060' });
      this.bars.set(u, { bar, txt, stx });
      if (u.id === 'hero') {
        this.add.rectangle(x, y + 31, 140, 4, 0x2a2232).setOrigin(0, 0.5);
        this.staBar = this.add.rectangle(x, y + 31, 140, 4, 0xe8c040).setOrigin(0, 0.5);
        this.staTxt = this.add.text(x + 146, y + 26, '', { fontFamily: FONT_UI, fontSize: '11px', color: '#e8c040' });
      }
      void i;
    });
    this.log = this.add.text(GAME_W / 2, 30, '', { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.paper, backgroundColor: '#15121fcc', padding: { left: 14, right: 26, top: 6, bottom: 6 }, align: 'center', wordWrap: { width: 760 } }).setOrigin(0.5, 0);
    this.turnTxt = this.add.text(GAME_W - 24, 406, '', { fontFamily: FONT_UI, fontSize: '13px', color: '#8a8098' }).setOrigin(1, 0);
    this.cursor = this.add.text(0, 0, '▼', { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.goldText, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setVisible(false);
    this.input.on('pointerdown', () => { this.tapped = true; });
    this.refresh();
    grade(this, b.mood === 'evening' ? 'evening' : b.mood, { tilt: 0.25, bloom: 0.35 });
    this.cameras.main.fadeIn(700, 0, 0, 0);
    void house;
    this.run();
  }

  // ---------- flow ----------
  private async run() {
    await this.wait(500);
    await this.skyOpening();
    if (this.kind === 'ordeal') {
      const od = this.ordeal!;
      await this.say(`The Ordeal of Steel. ${od.champ ? `${od.champ.name} fights in your name` : 'You fight in your own name'} against ${od.opp.name}. Steel decides.`);
    } else await this.say(this.kind === 'field'
      ? 'You wake in a field, bound, as two men of the Red Hand, Gorran Half-Ear and Vesk the Knife, argue over a cart. A little girl is tied beside it. Your bonds give. Fight!'
      : this.mounted ? 'Bandits block the road! You meet them in the saddle. (Mounted: +2 attack, +2 speed, Charge.)' : 'The Red Hand blocks the road!');
    let round = 1;
    for (;;) {
      const order = this.units.filter(alive).sort((a, b) => b.spd - a.spd);
      for (const u of order) {
        if (!alive(u) || this.over()) continue;
        this.turnTxt.setText(`Round ${round} · ${u.name}`);
        u.st.guard = false;
        if (u.st.bleed > 0) {
          u.st.bleed--;
          hurt(u, 2);
          this.pop(u, '2', '#e05050');
          await this.say(`${u.name} bleeds.`, 500);
          this.refresh();
          if (!alive(u)) { await this.fall(u); continue; }
        }
        if (u.st.stun > 0) { u.st.stun--; await this.say(`${u.name} is stunned and loses the turn.`, 700); continue; }
        if (u.cd > 0) u.cd--;
        if (u.side === 'party') await (u.id === 'girl' ? this.girlTurn(u) : this.heroTurn(u));
        else await this.foeTurn(u);
        if (u.st.rally > 0) u.st.rally--;
        if (u.st.weak > 0) u.st.weak--;
        this.refresh();
        if (this.over()) break;
      }
      if (this.over()) break;
      round++;
    }
    await this.finish(this.units.some((u) => u.side === 'party' && u.id === 'hero' && alive(u)));
  }

  private over() {
    const hero = this.units.find((u) => u.id === 'hero')!;
    return !alive(hero) || this.units.filter((u) => u.side === 'foe').every((u) => !alive(u));
  }

  private foes() { return this.units.filter((u) => u.side === 'foe' && alive(u)); }

  private async heroTurn(u: Unit) {
    const house = Save.data.hero!.house;
    const sk = skillOf(house);
    for (;;) {
      const items = Object.entries(world().inv).filter(([id, n]) => n > 0 && itemById(id).kind === 'consumable');
      const opts = ['Attack', u.cd > 0 ? `${sk.name} (${u.cd})` : `${sk.name} · 4 ST`, 'Defend', `Item${items.length ? '' : ' (none)'}`];
      if (this.mounted) opts.push(this.chargeCd > 0 ? `Charge (${this.chargeCd})` : 'Charge · 3 ST');
      if (perk('hawk_volley') && weaponClass(world().weapon) === 'hawk') opts.push(`Volley (${world().inv.arrow ?? 0} arrows)`);
      if (this.chargeCd > 0) this.chargeCd--;
      this.sta = Math.min(this.STA_MAX, this.sta + 1); this.refresh();
      await this.say(`${u.name}: choose a command.`, 0);
      const c = await this.menu(opts, false);
      if (c === 0) {
        const t = await this.target(this.foes());
        if (!t) continue;
        await this.attack(u, t);
        useStat('brawn', 0.05);
        return this.afterHits();
      }
      if (opts[c]?.startsWith('Volley')) {
        if ((world().inv.arrow ?? 0) < 2) { Sfx.deny(); await this.say('A volley needs at least 2 arrows.', 900); continue; }
        addItem('arrow', -2);
        await this.say(`${u.name} looses a volley!`, 500);
        for (const f of this.foes()) { this.report(u, strike(u, f, 0.6), 'volleys'); await this.wait(160); }
        const note = train('hawk', 0.3); if (note) await this.say(note, 900);
        return this.afterHits();
      }
      if (c === 1) {
        if (u.cd > 0) { Sfx.deny(); await this.say(`${sk.name} is not ready (${u.cd} more turn${u.cd > 1 ? 's' : ''}).`, 900); continue; }
        if (this.sta < 4) { Sfx.deny(); await this.say(`Too tired for ${sk.name} (needs 4 stamina, you have ${this.sta}). Defend to catch your breath.`, 1100); continue; }
        this.sta -= 4;
        if (sk.target === 'self') {
          { const hs = this.spr.get(u)!; await skillFx(this, house, { x: hs.x, y: hs.y - 80 }, { x: hs.x, y: hs.y - 80 }); }
          u.hp = Math.min(u.maxHp, u.hp + 12); u.st.bleed = 0; u.cd = sk.cd;
          Sfx.chime(); this.pop(u, '+12', '#8af08a');
          await this.say(`${sk.name}: light closes your wounds.`, 900);
          return;
        }
        const t = await this.target(this.foes());
        if (!t) continue;
        u.cd = sk.cd;
        await this.lunge(u, t);
        { const hs = this.spr.get(u)!, ts = this.spr.get(t)!; await skillFx(this, house, { x: hs.x, y: hs.y - 80 }, { x: ts.x, y: ts.y - 80 }); }
        if (house === 'baylor') { const h = strike(u, t, 1.6); this.report(u, h, sk.name); if (!h.miss && Math.random() < 0.4) { h.target.st.stun = 1; await this.say(`${h.target.name} is stunned!`, 600); } }
        else if (house === 'sisaliss') { for (let i = 0; i < 2; i++) { const h = strike(u, t, 0.7); this.report(u, h, sk.name); if (!h.miss) h.target.st.bleed = 3; await this.wait(250); } }
        else if (house === 'walton') this.report(u, strike(u, t, 1.3, { pierce: true, sure: true }), sk.name);
        else if (house === 'embera') { this.report(u, strike(u, t, 2.0), sk.name); hurt(u, 3); this.pop(u, '3', '#e05050'); }
        else if (house === 'mithius') { const h = strike(u, t, 0.6, { pierce: true }); this.report(u, h, sk.name); h.target.st.weak = 3; await this.say(`${h.target.name} is weakened by the curse.`, 600); }
        return this.afterHits();
      }
      if (c === 4) {
        if (this.chargeCd <= 0 && this.sta < 3) { Sfx.deny(); await this.say('Your horse is blown (needs 3 stamina).', 1000); continue; }
        if (this.chargeCd <= 0) this.sta -= 3;
        if (this.chargeCd > 0) { Sfx.deny(); this.chargeCd++; await this.say(`The horse needs to wheel round first (${this.chargeCd - 1} more).`, 900); this.chargeCd--; continue; }
        const t = await this.target(this.foes());
        if (!t) continue;
        this.chargeCd = 3;
        await this.lunge(u, t, 0.85);
        const h = strike(u, t, 1.8);
        this.report(u, h, 'charges down');
        if (!h.miss && Math.random() < 0.45) { h.target.st.stun = 1; await this.say(`${h.target.name} is trampled and stunned!`, 600); }
        return this.afterHits();
      }
      if (c === 2) { this.sta = Math.min(this.STA_MAX, this.sta + 3); this.refresh(); u.st.guard = true; if (perk('sword_riposte')) this.fx8.riposte = true; Sfx.thud(); await this.say(`${u.name} raises a guard.${perk('sword_riposte') ? ' (Riposte ready.)' : ''}`, 700); return; }
      if (c === 3) {
        if (!items.length) { Sfx.deny(); continue; }
        const pick = await this.menu([...items.map(([id, n]) => `${itemById(id).name} ×${n}`), 'Back'], true);
        if (pick < 0 || pick >= items.length) continue;
        const it = itemById(items[pick][0]);
        if (it.thrown) {
          // Round 13: thrown items share one path (poison, venom and scrolls hit one foe; fire hits them all)
          const one = it.hits === 'one';
          const t = one ? await this.target(this.foes()) : null;
          if (one && !t) continue;
          addItem(it.id, -1);
          const fx = it.dmg && !one ? 'fireflask' : 'poison';
          { const us = this.spr.get(u); await itemFx(this, fx, (t ? [t] : this.foes()).map((f) => { const fs = this.spr.get(f)!; return { x: fs.x, y: fs.y - 80 }; }), us ? { x: us.x + 20, y: us.y - 100 } : undefined); }
          for (const f of t ? [t] : this.foes()) {
            if (it.dmg) { hurt(f, it.dmg); this.pop(f, String(it.dmg), '#ff9a4a'); }
            if (it.bleed) f.st.bleed = it.bleed;
            if (it.weak) f.st.weak = it.weak;
            if (!it.dmg) this.pop(f, it.id === 'venom' ? 'envenomed' : 'poisoned', '#9af07a');
          }
          await this.say(t ? `${u.name} uses ${it.name} on ${t.name}.${it.bleed ? ` ${t.name} bleeds and weakens.` : ''}` : `${u.name} hurls ${it.name}! Flames wash over every foe.`, 900);
          return this.afterHits();
        }
        addItem(it.id, -1);
        let heal = it.heal ?? 0;
        if (it.id === 'draught' && perk('caul_potent')) heal = Math.round(heal * 1.5);
        if (perk('mercy')) heal = Math.round(heal * 1.5);
        if (it.id === 'ox') { u.st.rally = 3; if (perk('br_berserk')) heal += 12; }
        u.hp = Math.min(u.maxHp, u.hp + heal);
        if (it.id === 'bandage') u.st.bleed = 0;
        if (it.cure) { u.st.bleed = 0; u.st.weak = 0; }
        if (it.guard) u.st.guard = true;
        if (it.rally) u.st.rally = Math.max(u.st.rally, it.rally);
        if (perk('caul_master') && ['draught', 'ox'].includes(it.id)) { u.st.bleed = 0; u.st.weak = 0; u.st.guard = true; }
        { const us = this.spr.get(u)!; await itemFx(this, ['ox', 'draught', 'bandage'].includes(it.id) ? it.id : it.id === 'ale' ? 'ox' : 'tonic', [{ x: us.x, y: us.y - 80 }]); }
        if (heal) this.pop(u, `+${heal}`, '#8af08a');
        await this.say(`${u.name} uses ${/^[AEIOU]/.test(it.name) ? 'an' : 'a'} ${it.name}.${it.id === 'ox' ? ' Rallied for 3 turns!' : it.rally ? ` Braver for ${it.rally} turns!` : it.guard ? ' A ward shimmers up.' : ''}`, 800);
        this.refresh();
        return;
      }
    }
  }

  /** Support companion. She never attacks the front line and cannot die. */
  private async girlTurn(u: Unit) {
    const hero = this.units.find((x) => x.id === 'hero')!;
    for (;;) {
      await this.say('Elowen: what should she do?', 0);
      const c = await this.menu([u.cd > 0 ? `Mend (${u.cd})` : 'Mend', 'Rally', 'Throw a stone'], false, u.cd > 0 || hero.hp > hero.maxHp * 0.6 ? 2 : 0);
      if (c === 0) {
        if (u.cd > 0) { Sfx.deny(); continue; }
        const mend = perk('mercy') ? 15 : 10;
        u.cd = 2; hero.hp = Math.min(hero.maxHp, hero.hp + mend); hero.st.bleed = 0;
        Sfx.chime(); this.pop(hero, `+${mend}`, '#8af08a');
        return this.say('She binds your wounds. +10 HP, bleeding stopped.', 900);
      }
      if (c === 1) { hero.st.rally = 2; Sfx.shimmer(); return this.say('She shouts encouragement. Your attacks hit 30% harder for 2 turns.', 1000); }
      const t = this.foes()[Math.floor(Math.random() * this.foes().length)];
      const h = strike(u, t, 1, { pierce: true });
      this.report(u, h, 'throws a stone at');
      if (!h.miss && Math.random() < 0.25) { h.target.st.stun = 1; await this.say(`${h.target.name} is dazed!`, 600); }
      return this.afterHits();
    }
  }

  /** Foe AI with simple battlefield awareness: the tank covers a wounded ally; the striker hunts the weakest. */
  private async foeTurn(u: Unit) {
    await this.wait(350);
    const targets = this.units.filter((x) => x.side === 'party' && alive(x) && !x.undying);
    if (!targets.length) return;
    const ally = this.foes().find((x) => x !== u);
    if (u.role === 'Tank' && ally && ally.hp < ally.maxHp * 0.5 && u.cd === 0) {
      ally.st.covered = u; u.cd = 3; Sfx.thud();
      return this.say(`${u.name} steps in front of ${ally.name}, shielding it.`, 900);
    }
    const t = u.role === 'Striker' ? targets.sort((a, b) => a.hp - b.hp)[0] : targets[0];
    await this.lunge(u, t);
    if (u.role === 'Striker' && u.cd === 0) { u.cd = 2; const h = strike(u, t, 0.9); this.report(u, h, 'makes a dirty cut on'); if (!h.miss) h.target.st.bleed = 2; }
    else if (u.role === 'Tank' && u.cd === 0 && Math.random() < 0.5) { u.cd = 2; const h = strike(u, t, 1.3); this.report(u, h, 'swings a heavy club at'); if (!h.miss && Math.random() < 0.3) { h.target.st.stun = 1; await this.say(`${h.target.name} is stunned!`, 500); } }
    else this.report(u, strike(u, t), 'attacks');
    await this.afterHits();
  }

  private lastHits: Hit[] = [];
  private report(a: Unit, h: Hit, verb: string) {
    this.lastHits.push(h);
    const s = this.spr.get(h.target)!;
    if (h.miss) { this.pop(h.target, 'miss', '#c8c8d8'); this.logLine(`${a.name} ${/^[A-Z]/.test(verb) ? `uses ${verb} on` : verb} ${h.target.name}, but misses.`); Sfx.whoosh(); return; }
    if (!Recorded.pick(['hit', 'hit2'], 0.6)) Sfx.thud();
    shake(this, h.crit ? 220 : 130, h.crit ? 0.014 : 0.006);
    if (h.crit) this.cameras.main.flash(90, 255, 240, 200, false);
    // Round 10 (XIV): punch-in on every hit, slow-motion on crits, a coloured burst
    { // screen-space battle camera: punch the target sprite instead of zooming the view
      this.tweens.add({ targets: s, scaleX: s.scaleX * (h.crit ? 1.12 : 1.06), scaleY: s.scaleY * (h.crit ? 0.9 : 0.95), duration: 70, yoyo: true });
      if (h.crit) { this.tweens.timeScale = 0.3; this.time.delayedCall(160, () => { this.tweens.timeScale = 1; }); }
      const bc = a.side === 'party' && /^[A-Z]/.test(verb) ? houseById(Save.data.hero!.house).glow : h.crit ? 0xffe070 : 0xff8060;
      this.fxBurst(s.x, s.y - 70, { speed: { min: 80, max: h.crit ? 320 : 200 }, scale: { start: 3, end: 0 }, lifespan: 500, quantity: h.crit ? 40 : 18, tint: bc, blendMode: 'ADD', emitting: false }, h.crit ? 40 : 18); }
    s.setTintFill(0xffffff);
    this.time.delayedCall(90, () => { s.setTintFill(0xff5040); this.time.delayedCall(60, () => s.clearTint()); });
    // Round 6: slash arc, sparks, knockback, and a house-coloured burst for skills
    const skill = /^[A-Z]/.test(verb);
    const col = a.side === 'party' && skill ? houseById(Save.data.hero!.house).glow : 0xfff0c8;
    this.slash(s.x, s.y - 70, a.side === 'foe' ? -1 : 1, col, h.crit || skill);
    this.burst(s.x, s.y - 70, skill ? col : 0xffe0a0, skill ? 26 : 12);
    const dir = a.side === 'foe' ? -1 : 1;
    const base = s.getData('hx') ?? s.x; s.setData('hx', base);
    this.tweens.add({ targets: [s, ...(h.target.id === 'hero' && this.steed ? [this.steed] : [])], x: `+=${dir * (h.crit ? 26 : 14)}`, duration: 90, yoyo: true, ease: 'Quad.out' });
    this.pop(h.target, `${h.dmg}${h.crit ? '!' : ''}`, h.crit ? '#ffe070' : '#ffffff');
    const act = /^[A-Z]/.test(verb) ? `uses ${verb} on` : verb;
    this.logLine(`${a.name} ${act} ${h.target.name} for ${h.dmg}${h.crit ? ' (critical!)' : ''}.`);
    this.refresh();
  }

  /** Round 13: a hit report stays on screen; a second report in the same action is added below it. */
  private logLine(t: string) {
    if (this.unread) { const lines = this.log.text.split('\n').slice(-2); this.log.setText([...lines, t].join('\n')); }
    else this.log.setText(t);
    this.unread = true;
  }

  private async afterHits() {
    await this.wait(300);
    if (this.unread) await this.ack();
    for (const h of this.lastHits) if (!alive(h.target) && this.spr.get(h.target)?.alpha === 1) await this.fall(h.target);
    this.lastHits = [];
    this.refresh();
  }

  private async fall(u: Unit) {
    const s = this.spr.get(u)!;
    for (const f of this.units) if (f.st.covered === u) f.st.covered = undefined;
    Sfx.deny();
    this.tweens.killTweensOf(s);
    s.setTint(0xd0c0c0);
    // stagger, topple and thud into the dust
    await new Promise<void>((r) => this.tweens.add({ targets: s, x: s.x + (u.side === 'foe' ? 10 : -10), duration: 160, yoyo: true, repeat: 1, onComplete: () => r() }));
    await new Promise<void>((r) => this.tweens.add({ targets: s, angle: u.side === 'foe' ? 88 : -88, y: s.y + 8, duration: 420, ease: 'Bounce.out', onComplete: () => r() }));
    shake(this, 160, 0.008);
    this.dustPuff(s.x, s.y, 22);
    this.tweens.add({ targets: s, alpha: 0.35, duration: 600 });
    s.setTint(0x806878);
    await this.say(`${u.name} falls.`, 700);
  }

  private async finish(won: boolean) {
    this.cursor.setVisible(false);
    if (this.kind === 'ordeal') return this.ordealEnd(won);
    if (!won) {
      if (this.kind === 'field') {
        await this.say('You fall, but the book is not finished with you. The page turns back.', 1800);
        this.scene.restart({ kind: 'field' });
      } else {
        // Round 5: sometimes the bandits take you instead of your purse (becoming enslaved)
        if (Math.random() < 0.4 || recall('forceCapture')) {
          remember('forceCapture', 0);
          await this.say('You fall. Rough hands drag you away in chains…', 2000);
          this.scene.start('Prison', { mode: 'captive' });
          return;
        }
        const lost = Math.floor(world().coin / 2);
        Coin.add(-lost);
        await this.say(`You wake back in the village. The bandits took ${lost} ${Coin.name}.`, 2000);
        this.scene.start('Homeland', { at: 'village' });
      }
      return;
    }
    Sfx.chime();
    const xp = this.kind === 'field' ? 120 : 45;
    const coin = (this.kind === 'field' ? 15 : 6 + Math.floor(Math.random() * 6)) + (perk('hawk_hunt') ? 3 : 0);
    const lv = gainXp(xp);
    Coin.add(coin);
    addItem('trinket', 1);
    const vt = this.add.text(GAME_W / 2, 200, 'Victory', { fontFamily: FONT_TITLE, fontSize: '56px', color: '#ffe8a8', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: vt, alpha: 1, duration: 500 });
    await this.say(`+${xp} XP · +${coin} ${Coin.name} · a Red Hand Token${lv ? ` · Level up! (+${lv} stat and perk point${lv > 1 ? 's' : ''})` : ''}`, 2200);
    vt.destroy();
    if (this.kind === 'field') {
      Save.setFlag('fieldWon');
      const g = this.children.getByName('captive') as Phaser.GameObjects.Sprite;
      const hero = this.spr.get(this.units[0])!;
      await new Promise<void>((r) => this.tweens.add({ targets: hero, x: 760, duration: 900, onComplete: () => r() }));
      // Round 10 (VII): a quieter, closer rescue
      Music.area('home');
      const vg = this.add.graphics().setDepth(400).setAlpha(0);
      for (let i = 0; i < 14; i++) vg.lineStyle(26, 0x000000, 0.07).strokeRect(i * 13, i * 13, GAME_W - i * 26, GAME_H - i * 26);
      this.tweens.add({ targets: vg, alpha: 1, duration: 1200 });
      this.add.particles(820, 380, 'mote', { x: { min: -60, max: 60 }, y: { min: -80, max: 20 }, lifespan: 2600, speedY: { min: -12, max: -4 }, scale: { min: 1, max: 2 }, alpha: { start: 0.7, end: 0 }, tint: 0xffe0a0, frequency: 120 });
      // Round 13: the rescue plays in the dialogue box, so Elowen's face is there from her very first word
      const ui = UIScene.get(this);
      const KID = 'Little Girl', E = GIRL.name;
      await ui.say(['The girl is tied to the cart wheel. She is small, and shaking, and trying very hard not to cry.', 'She flinches when she sees your blade.']);
      await ui.say('“P-please don’t… I don’t have anything. I’m only small.”', KID);
      const c = await ui.choose('What do you do?', ['Kneel and lay your blade down', '“It’s all right. They’re gone.”', 'Cut the ropes quickly']);
      if (c === 0) { changeTrust(6); await ui.say('You kneel in the dirt and set the blade aside. Slowly, her shoulders come down from her ears.'); await ui.say('“…You put it down. Bandits never put it down.”', KID); }
      else if (c === 1) { changeTrust(3); await ui.say('“Gone?” She looks past you at the bodies, then back at you. “…Gone. Good. They smelled like old cheese.”', KID); }
      else { await ui.say('You cut fast. She shrinks back against the wheel, then realises she is free.'); await ui.say('“Oh. You’re cutting the ropes. Not… me. Good.”', KID); }
      Sfx.page();
      await ui.say(['You cut her bonds. She looks up at the sigil you wear: it is her house too.', 'For a long moment she says nothing. Then she tugs your sleeve, very lightly, as if checking you are real.']);
      const d = await ui.choose('She is still trembling.', ['Take her hand. “You’re safe now.”', '“Are you alright? Are you hurt?”', '“We need to move. More may come.”']);
      if (d === 0) { changeTrust(4); await ui.say('You offer your hand. After a moment she takes it, small fingers cold as river stones. Somewhere a bird starts singing again.'); await ui.say('“Your hand is very sweaty for a hero.”', KID); }
      else if (d === 1) { changeTrust(3); await ui.say('“My wrists hurt. And my pride. Mostly my wrists.” She sniffs, and stands up on her own.', KID); }
      else await ui.say('She nods, wipes her face on her cloak, and gets up. Brave. Too brave for her age.');
      this.tweens.add({ targets: vg, alpha: 0, duration: 900 });
      g.setFrame(FRAME.side).setFlipX(true);
      // Round 13 (Jacob): a real choice to take her home, and a scolding fit for a knave if you refuse
      await ui.say('“I’m Elowen.” She lifts her chin. “Will you take me home?”', E);
      const insults = [
        ['“NO?” Elowen stares at you as if you have grown a second, uglier head.', '“Thou art a knave most foul, a festering boil upon the arse of the realm, a codpiece stuffed with turnips! Mine own goat hath more honour, and he eateth his own beard!”', '“…Mum taught me that one. Ask me again. Properly this time.”'],
        ['She folds her arms. “Thou lily-livered, onion-eyed scullion. Thou wouldst leave a child in a field? Even the crows are judging thee.”', 'A crow on the cart caws, pointedly.', '“I shall ask once more, and thou shalt say yes.”'],
      ];
      let asks = 0;
      for (;;) {
        const yes = await ui.choose(asks ? '“Will you take me home? Last chance to be a hero.”' : '“Will you take me home?”', ['Yes', 'No'], E);
        if (yes !== 1) {
          changeTrust(asks ? 0 : 3);
          await ui.say(asks ? '“Finally. Your sense took the long road, but it got here.”' : '“Really? …Thank you. I knew the sigil meant something.”', E);
          break;
        }
        changeTrust(-2);
        if (asks >= insults.length) { await ui.say(['Elowen picks up her bundle and stands at your heel anyway.', '“I’m coming with you regardless, thou great walking disappointment. Someone has to keep thee alive.”'], E); break; }
        await ui.say(insults[asks], E);
        asks++;
      }
      await this.say('Elowen has joined you as a support companion.', 1600);
      world().companion = true;
      Save.checkpoint('ch3_homeland');
      this.cameras.main.fadeOut(900, 0, 0, 0);
      await this.wait(950);
      await UIScene.get(this).card('Chapter 3', 'The Road Home', 2200);
      this.scene.start('Homeland', { at: 'road' });
    } else {
      bump('roadWins');
      // Round 5, crime list: "enslave enemies". You may bind a beaten bandit and bring them to the gate.
      await this.say('One bandit is still breathing. Bind them and take them captive?', 0);
      const c = await this.menu(['Bind the bandit (take captive)', 'Let them crawl away'], false, 1);
      if (c === 0) { bump('captives'); await this.say('You bind the bandit. The gate guard will decide what happens to them.', 1600); }
      // Round 9: ambushed on the world-map road; carry on to where you were going
      const amb = recall('roadAmbush');
      if (amb) { remember('roadAmbush', 0); this.scene.start(amb === 2 ? 'Capital' : 'Homeland', amb === 2 ? { house: currentCapital() } : { at: 'village' }); return; }
      this.scene.start('Homeland', { at: 'wild' });
    }
  }

  /** Win: cleared of the charge. Lose: death, game over (Jacob's rule). */
  private async ordealEnd(won: boolean) {
    const ui = UIScene.get(this);
    const hero = Save.data.hero!;
    if (won) {
      Sfx.chime();
      const w = world();
      w.fine = 0;
      remember('banned', 0); remember('caught', 0); remember('escaped', 0);
      deed(hero.house, 3);
      await this.say('The crowd roars. Steel has spoken: you are cleared of the charge. (+3 standing)', 2400);
      Save.checkpoint('ch3_homeland');
      this.scene.start('Homeland', { at: 'village' });
      return;
    }
    Sfx.deny();
    await this.say(this.ordeal?.champ ? 'Your champion falls. By the law of the Ordeal, so do you.' : 'You fall, and do not rise.', 2200);
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    await this.wait(1250);
    Save.checkpoint('ch3_homeland');
    await ui.card('You have fallen', 'The Ordeal of Steel has judged you. Your story ends here.', 3000);
    this.scene.start('Title');
  }

  /** Round 8: stars that act as a battle opens. */
  private async skyOpening() {
    const hero = this.units.find((u) => u.id === 'hero')!;
    if (perk('bear_roar')) { hero.st.rally = 2; this.pop(hero, 'War Roar!', '#ffd070'); }
    if (perk('shadow_ambush')) for (const f of this.foes()) if (Math.random() < 0.3) { f.st.stun = 1; this.pop(f, 'ambushed', '#c8a0ff'); }
    if (this.ordeal?.poisoned) for (const f of this.foes()) { f.st.bleed = 4; f.st.weak = 2; this.pop(f, 'poisoned cup', '#9af07a'); }
    this.refresh();
  }

  /** A basic attack, shaped by the Night Sky. Bows use arrows; melee trains the Sword or the Bear. */
  private async attack(u: Unit, t: Unit) {
    const cls = weaponClass(world().weapon);
    let bow = cls === 'hawk';
    if (bow && !(world().inv.arrow ?? 0)) { bow = false; await this.say('Out of arrows! You swing the bow like a club.', 700); }
    let mult = bow ? 1 : cls === 'hawk' ? 0.5 : 1;
    let atkB = 0, critB = 0, sure = false;
    if (bow) {
      if (!(perk('hawk_fletch') && Math.random() < 0.5)) addItem('arrow', -1);
      if (perk('hawk_draw')) atkB += 3;
      if (perk('br_silent') && this.fx8.firstShot) sure = true;
      this.fx8.firstShot = false;
    } else {
      if (this.fx8.riposte) { mult *= 2; this.fx8.riposte = false; this.pop(u, 'Riposte!', '#ffe08a'); }
      if (this.fx8.skirmish) { mult *= 1.5; this.fx8.skirmish = false; }
      if (perk('bear_last') && cls === 'bear' && u.hp < u.maxHp * 0.25) mult *= 1.5;
      if (perk('sword_duel') && this.foes().length === 1) critB += 15;
      if (perk('sword_master') && this.fx8.firstMelee) sure = true;
      this.fx8.firstMelee = false;
    }
    if (perk('cruel') && t.hp < t.maxHp / 2) mult *= 1.2;
    await this.lunge(u, t, bow ? 0.25 : 0.55);
    if (bow) { const hs = this.spr.get(u)!, ts = this.spr.get(t)!; await arrowFx(this, { x: hs.x + 30, y: hs.y - 90 }, { x: ts.x, y: ts.y - 85 }); }
    const saved = { atk: u.atk, crit: u.crit };
    u.atk += atkB; u.crit = sure ? 100 : u.crit + critB;
    const h = strike(u, t, mult, bow ? { sure } : sure ? { sure } : {});
    u.atk = saved.atk; u.crit = saved.crit;
    this.report(u, h, bow ? 'shoots' : 'strikes');
    if (h.miss) return;
    if (h.crit && ((bow && perk('hawk_master')) || (cls === 'bear' && perk('bear_master')))) { const x = Math.round(h.dmg / 3); hurt(h.target, x); this.pop(h.target, `+${x}`, '#ffb060'); }
    if (bow) {
      if ((perk('hawk_pin') && Math.random() < 0.3) || sure) { h.target.st.stun = 1; await this.say(`${h.target.name} is pinned and stunned!`, 600); }
      if (perk('br_skirmish')) this.fx8.skirmish = true;
    } else if (cls === 'sword') {
      if (perk('sword_cut') && Math.random() < 0.3) { h.target.st.bleed = 2; this.pop(h.target, 'bleed', '#e05050'); }
      if (perk('sword_flurry') && Math.random() < 0.25 && alive(h.target)) { await this.wait(200); this.report(u, strike(u, h.target, 0.8), 'strikes again'); }
    } else if (cls === 'bear') {
      if (perk('bear_crush') && Math.random() < 0.3) { h.target.st.stun = 1; await this.say(`${h.target.name} reels, stunned!`, 600); }
      const other = this.foes().find((f) => f !== h.target);
      if (perk('bear_cleave') && other) { await this.wait(200); this.report(u, strike(u, other, 0.5), 'cleaves'); }
    }
    const note = train(bow ? 'hawk' : cls === 'hawk' ? 'sword' : cls, 0.25);
    if (note) await this.say(note, 1000);
  }

  // ---------- helpers ----------
  private refresh() {
    this.statusFx();
    this.staBar?.setSize(140 * (this.sta / this.STA_MAX), 4);
    for (const [u, o] of this.bars) {
      o.bar.width = Math.max(0, 140 * (u.hp / u.maxHp));
      o.txt.setText(`${u.hp}/${u.maxHp}`);
      const s: string[] = [];
      if (u.st.bleed) s.push(`Bleed ${u.st.bleed}`);
      if (u.st.stun) s.push('Stun');
      if (u.st.guard) s.push('Guard');
      if (u.st.rally) s.push('Rally');
      if (u.st.weak) s.push('Weak');
      if (u.undying && u.hp <= 1) s.push('Shaken');
      o.stx.setText(s.join(' '));
      if (u.id === 'hero') this.staTxt?.setText(`stamina ${this.sta}/${this.STA_MAX}`);
    }
  }

  private fxBurst(x: number, y: number, cfg: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig, n: number) {
    const e = this.add.particles(x, y, 'mote', cfg).setDepth(500);
    e.explode(n);
    this.time.delayedCall(1200, () => e.destroy());
  }

  private pop(u: Unit, text: string, color: string) {
    const s = this.spr.get(u)!;
    // Round 10 (XIV): healing sparkles and a soft glow
    if (text.startsWith('+')) { this.fxBurst(s.x, s.y - 40, { x: { min: -30, max: 30 }, speedY: { min: -90, max: -40 }, scale: { start: 2.5, end: 0 }, lifespan: 900, quantity: 24, tint: [0x8af08a, 0xe8ffc0], blendMode: 'ADD', emitting: false }, 24); const gl = this.add.circle(s.x, s.y - 70, 60, 0x8af08a, 0.35).setBlendMode(Phaser.BlendModes.ADD); this.tweens.add({ targets: gl, alpha: 0, scale: 1.6, duration: 700, onComplete: () => gl.destroy() }); }
    const big = text.endsWith('!');
    const t = this.add.text(Math.round(s.x + Phaser.Math.Between(-12, 12)), Math.round(s.y - 150), text, { fontFamily: FONT_UI, fontSize: big ? '40px' : '30px', color, stroke: '#1a0c10', strokeThickness: 6 }).setOrigin(0.5).setDepth(50).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: 160, ease: 'Back.out' });
    this.tweens.add({ targets: t, y: t.y - 46, alpha: 0, delay: 380, duration: 700, ease: 'Quad.in', onComplete: () => t.destroy() });
  }

  // ---------- Round 6 combat effects ----------
  /** A crescent weapon arc across the target. */
  private slash(x: number, y: number, dir: number, color: number, heavy: boolean) {
    const g = this.add.graphics().setDepth(45).setBlendMode(Phaser.BlendModes.ADD);
    const r = heavy ? 70 : 54;
    g.lineStyle(heavy ? 10 : 7, color, 1).beginPath().arc(0, 0, r, -1.9, 0.5).strokePath();
    g.lineStyle(3, 0xffffff, 1).beginPath().arc(0, 0, r - 4, -1.7, 0.3).strokePath();
    g.setPosition(x, y).setScale(dir, 1).setAngle(dir > 0 ? -20 : 20).setAlpha(1);
    this.tweens.add({ targets: g, angle: dir > 0 ? 40 : -40, alpha: 0, scaleY: 1.15, duration: 230, ease: 'Quad.out', onComplete: () => g.destroy() });
  }
  private burst(x: number, y: number, color: number, n: number) {
    const e = this.add.particles(x, y, 'mote', { speed: { min: 80, max: 260 }, angle: { min: 0, max: 360 }, scale: { start: 2.6, end: 0 }, lifespan: { min: 250, max: 520 }, tint: [color, 0xffffff], blendMode: 'ADD', emitting: false }).setDepth(46);
    e.explode(n);
    this.time.delayedCall(700, () => e.destroy());
  }
  private dustPuff(x: number, y: number, n: number) {
    const e = this.add.particles(x, y - 4, 'mote', { speedX: { min: -120, max: 120 }, speedY: { min: -50, max: -5 }, scale: { start: 4, end: 1 }, alpha: { start: 0.55, end: 0 }, lifespan: 700, tint: 0xc8b490, emitting: false }).setDepth(44);
    e.explode(n);
    this.time.delayedCall(900, () => e.destroy());
  }
  /** Status particles: bleeding drops and stun stars, refreshed each turn. */
  private statusFx() {
    for (const [u, s] of this.spr) {
      const want = alive(u) ? (u.st.bleed ? 'bleed' : u.st.stun ? 'stun' : '') : '';
      const cur = s.getData('fx') as Phaser.GameObjects.Particles.ParticleEmitter | undefined;
      if ((s.getData('fxk') ?? '') === want) { cur?.setPosition(s.x, s.y - 80); continue; }
      cur?.destroy();
      s.setData('fxk', want);
      if (!want) { s.setData('fx', undefined); continue; }
      const e = want === 'bleed'
        ? this.add.particles(s.x, s.y - 80, 'mote', { x: { min: -14, max: 14 }, speedY: { min: 40, max: 90 }, gravityY: 300, scale: { start: 2, end: 1 }, lifespan: 500, tint: [0xc02020, 0x801010], frequency: 120 })
        : this.add.particles(s.x, s.y - 150, 'mote', { emitZone: { type: 'edge', source: new Phaser.Geom.Ellipse(0, 0, 50, 14), quantity: 12 }, scale: 2.2, lifespan: 400, tint: 0xffe060, blendMode: 'ADD', frequency: 60 });
      e.setDepth(47);
      s.setData('fx', e);
    }
  }

  private lunge(a: Unit, t: Unit, reach = 0.55) {
    const s = this.spr.get(a)!, ts = this.spr.get(t)!;
    const dx = (ts.x - s.x) * reach;
    if (a.id === 'hero' && this.steed) {
      if (!Recorded.pick(['swing', 'swing2', 'swing3'], 0.5)) Sfx.whoosh();
      const st = this.steed, coat = world().horse!.coat;
      st.setFrame(coat * 2 + 1);
      const charge = reach > 0.7;
      const ghosts: Phaser.GameObjects.Image[] = [];
      const trail = charge ? this.time.addEvent({ delay: 30, repeat: 8, callback: () => {
        for (const o of [st, s]) { const gI = this.add.image(o.x, o.y, o.texture.key, o.frame.name).setOrigin(0.5, 1).setScale(o.scaleX, o.scaleY).setAlpha(0.35).setTint(0xffd8a0); ghosts.push(gI); this.tweens.add({ targets: gI, alpha: 0, duration: 260, onComplete: () => gI.destroy() }); }
        this.dustPuff(st.x - 30, st.y, 3);
      } }) : null;
      return new Promise<void>((r) => this.tweens.add({ targets: [s, st], x: `-=${charge ? 24 : 10}`, duration: charge ? 200 : 120, ease: 'Quad.out', onComplete: () => {
        this.tweens.add({ targets: [s, st], x: `+=${dx + (charge ? 24 : 10)}`, duration: charge ? 240 : 200, yoyo: true, ease: 'Quad.easeIn', onYoyo: () => { if (charge) shake(this, 200, 0.01); r(); }, onComplete: () => { st.setFrame(coat * 2); trail?.remove(); } });
      } }));
    }
    if (!Recorded.pick(['swing', 'swing2', 'swing3'], 0.5)) Sfx.whoosh();
    // wind back, then lunge with a little hop and a lean into the blow
    const x0 = s.x, dir = Math.sign(dx) || 1;
    return new Promise<void>((r) => this.tweens.add({ targets: s, x: x0 - dir * 10, angle: -dir * 6, duration: 110, ease: 'Quad.out', onComplete: () => {
      this.tweens.add({ targets: s, y: s.y - 10, duration: 90, yoyo: true });
      this.tweens.add({ targets: s, x: x0 + dx, angle: dir * 10, duration: 150, ease: 'Quad.in', onComplete: () => {
        r();
        this.tweens.add({ targets: s, x: x0, angle: 0, duration: 260, delay: 80, ease: 'Quad.out' });
      } });
    } }));
  }

  /**
   * Round 13: battle text waits for you. Every message stays until you press Enter / E / Space or tap
   * (Jacob: "the word prompts go too fast still"). A hold of 0 is a prompt above a menu and doesn't wait.
   */
  private unread = false;
  private more?: Phaser.GameObjects.Text;
  private async say(text: string, hold = 1100) {
    if (this.unread) await this.ack();
    this.log.setText(text);
    if (!hold) return;
    this.unread = true;
    await this.ack();
  }

  /** Wait for a press on whatever the log shows now (a hit report, a status line). */
  private ack() {
    this.unread = false;
    this.skip = false;
    Controls.action();
    const t0 = this.time.now;
    this.more ??= this.add.text(0, 0, '▼', { fontFamily: FONT_UI, fontSize: '13px', color: COLORS.goldText, stroke: '#000', strokeThickness: 3 }).setOrigin(1, 1).setDepth(60);
    const m = this.more;
    return new Promise<void>((r) => {
      const ev = this.time.addEvent({ delay: 40, loop: true, callback: () => {
        const b = this.log.getBounds();
        m.setVisible(this.time.now - t0 > 250).setPosition(b.right - 7, b.bottom - 4 + Math.sin(this.time.now / 160) * 2);
        // a short grace period so a held key from the menu doesn't skip a line unread
        if (this.skip && this.time.now - t0 < 250) this.skip = false;
        if (this.skip) { ev.remove(); this.skip = false; m.setVisible(false); r(); }
      } });
    });
  }

  private wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(ms, r)); }

  private menu(labels: string[], cancel: boolean, start = 0): Promise<number> {
    this.clearMenu();
    this.menuLabels = labels;
    // Round 10: right-aligned in the panel; two columns when there are more than 4 options
    const two = labels.length > 4, rows = two ? Math.ceil(labels.length / 2) : labels.length;
    const fs = rows > 3 ? 17 : 19, gap = Math.min(24, 84 / rows);
    this.menuTexts = labels.map((l, i) =>
      this.add.text(two && i < rows ? GAME_W - 210 : GAME_W - 34, 438 + (two ? i % rows : i) * gap, l, { fontFamily: FONT_UI, fontSize: `${fs}px`, color: COLORS.paper }).setOrigin(1, 0).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { if (this.pending?.kind === 'menu') { this.pending.idx = i; this.confirm(); } }));
    Controls.clear();
    Controls.navQueue.length = 0;
    return new Promise((resolve) => { this.pending = { kind: 'menu', n: labels.length, idx: start, resolve, cancel }; this.drawMenu(); });
  }

  private target(list: Unit[]): Promise<Unit | null> {
    if (list.length === 1) return Promise.resolve(list[0]);
    Controls.clear();
    for (const u of list) this.spr.get(u)!.setInteractive({ useHandCursor: true }).once('pointerdown', () => { if (this.pending?.kind === 'target') { this.pending.idx = list.indexOf(u); this.confirm(); } });
    this.log.setText('Choose a target (←/→, Enter; Esc to go back).');
    const weakest = list.reduce((m, u, i) => (u.hp < list[m].hp ? i : m), 0);
    return new Promise((resolve) => { this.pending = { kind: 'target', list, idx: weakest, resolve }; this.drawMenu(); });
  }

  private drawMenu() {
    const p = this.pending;
    this.cursor.setVisible(false);
    if (!p) return;
    if (p.kind === 'menu') this.menuTexts.forEach((t, i) => t.setText((i === p.idx ? '▶ ' : '  ') + this.menuLabels[i]).setColor(i === p.idx ? COLORS.goldText : COLORS.paper));
    else { const s = this.spr.get(p.list[p.idx])!; this.curBase = { x: s.x, y: s.y - s.displayHeight * (s.originY) - 14 }; this.cursor.setVisible(true).setPosition(this.curBase.x, this.curBase.y); }
  }

  private clearMenu() { this.menuTexts.forEach((t) => t.destroy()); this.menuTexts = []; }

  private confirm() {
    const p = this.pending;
    if (!p) return;
    this.pending = null;
    Sfx.select();
    this.cursor.setVisible(false);
    if (p.kind === 'menu') { this.clearMenu(); p.resolve(p.idx); }
    else { p.list.forEach((u) => this.spr.get(u)!.disableInteractive()); p.resolve(p.list[p.idx]); }
  }

  update(t: number) {
    // the dialogue box (the rescue scene) owns the keys while it is open
    if (UIScene.get(this).talking) { this.tapped = false; return; }
    if (this.cursor?.visible) this.cursor.setPosition(this.curBase.x, this.curBase.y + Math.sin(t / 150) * 3);
    const p = this.pending;
    if (!p) { if (Controls.action() || this.tapped) this.skip = true; this.tapped = false; return; }
    this.tapped = false;
    const n = Controls.nav();
    const len = p.kind === 'menu' ? p.n : p.list.length;
    if (n) {
      const d = (p.kind === 'menu' ? n === 'down' : n === 'right' || n === 'down') ? 1 : (p.kind === 'menu' ? n === 'up' : n === 'left' || n === 'up') ? -1 : 0;
      if (d) { p.idx = (p.idx + d + len) % len; Sfx.blip(); this.drawMenu(); }
    }
    if (Controls.action()) this.confirm();
    else if (Controls.cancel()) {
      if (p.kind === 'target') { this.pending = null; p.list.forEach((u) => this.spr.get(u)!.disableInteractive()); this.cursor.setVisible(false); p.resolve(null); }
      else if (p.cancel) { this.pending = null; this.clearMenu(); p.resolve(-1); }
    }
  }
}
