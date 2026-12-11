import Phaser from 'phaser';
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
import { UIScene } from '../systems/ui';
import { gainXp, useStat } from '../systems/progress';
import { Coin, addItem, bump, itemById, recall, remember, world } from '../systems/world';
import { clock, skyTint, SEASON_TINT } from '../systems/time';
import { alive, bandits, girlUnit, heroUnit, hurt, skillOf, strike, type Hit, type Unit } from '../systems/battle';

type Kind = 'field' | 'road';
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

  constructor() {
    super('Battle');
  }

  init(data: { kind?: Kind }) {
    this.kind = data.kind ?? 'field';
    this.spr.clear();
    this.bars.clear();
    this.pending = null;
    const h = world().horse;
    this.mounted = this.kind === 'road' && !!h?.owned && !!h?.riding;
    this.chargeCd = 0;
    this.steed = undefined;
  }

  create() {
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
    const sun = this.add.image(760, 70, 'glow').setScale(4).setTint(b.sun).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: sun, alpha: 0.35, duration: 2400, yoyo: true, repeat: -1 });

    // units
    const party: Unit[] = [heroUnit(hero.house, hero.name)];
    if (this.mounted) { party[0].atk += 2; party[0].spd += 2; }
    if (this.kind === 'road' && world().companion) party.push(girlUnit());
    this.units = [...party, ...bandits(this.kind)];
    const place = (u: Unit, i: number) => {
      const foe = u.side === 'foe';
      const x = foe ? 640 + i * 90 : 330 - i * 100;
      const y = 400 + (i % 2) * 22;
      this.add.image(x, y + 1, 'shadow').setScale(4, 3).setAlpha(0.6);
      const s = this.add.sprite(x, y, u.tex, FRAME.side).setOrigin(0.5, 1).setScale(u.id === 'girl' ? 4 : 5).setFlipX(foe);
 this.spr.set(u, s);
      if (u.id === 'hero' && this.mounted) {
        const coat = world().horse!.coat;
        this.steed = this.add.sprite(x, y, 'horse', coat * 2).setOrigin(0.5, 1).setScale(5);
        s.setY(y - 62).setDepth(1);
      }
    };
    party.forEach(place);
    this.units.filter((u) => u.side === 'foe').forEach(place);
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
      void i;
    });
    this.log = this.add.text(GAME_W / 2, 30, '', { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.paper, backgroundColor: '#15121fcc', padding: { x: 12, y: 6 }, align: 'center', wordWrap: { width: 760 } }).setOrigin(0.5, 0);
    this.turnTxt = this.add.text(640, 440, '', { fontFamily: FONT_UI, fontSize: '13px', color: '#8a8098' });
    this.cursor = this.add.text(0, 0, '▼', { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.goldText, stroke: '#000', strokeThickness: 3 }).setOrigin(0.5).setVisible(false);
    this.tweens.add({ targets: this.cursor, y: '+=4', duration: 300, yoyo: true, repeat: -1 });
    this.add.text(GAME_W - 24, 12, 'Placeholder foes & numbers (TBD)', { fontFamily: FONT_UI, fontSize: '12px', color: '#a89cb8' }).setOrigin(1, 0);
    this.refresh();
    grade(this, b.mood === 'evening' ? 'evening' : b.mood, { tilt: 0.25, bloom: 0.35 });
    this.cameras.main.fadeIn(700, 0, 0, 0);
    void house;
    this.run();
  }

  // ---------- flow ----------
  private async run() {
    await this.wait(500);
    await this.say(this.kind === 'field'
      ? 'You wake in a field, bound, as two bandits argue over a cart. A little girl is tied beside it. Your bonds give. Fight!'
      : this.mounted ? 'Bandits block the road! You meet them in the saddle. (Mounted: +2 attack, +2 speed, Charge.)' : 'Bandits block the road!');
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
      const opts = ['Attack', u.cd > 0 ? `${sk.name} (${u.cd})` : sk.name, 'Defend', `Item${items.length ? '' : ' (none)'}`];
      if (this.mounted) opts.push(this.chargeCd > 0 ? `Charge (${this.chargeCd})` : 'Charge');
      if (this.chargeCd > 0) this.chargeCd--;
      await this.say(`${u.name}: choose a command.`, 0);
      const c = await this.menu(opts, false);
      if (c === 0) {
        const t = await this.target(this.foes());
        if (!t) continue;
        await this.lunge(u, t);
        this.report(u, strike(u, t), 'strikes');
        useStat('brawn', 0.05);
        return this.afterHits();
      }
      if (c === 1) {
        if (u.cd > 0) { Sfx.deny(); await this.say(`${sk.name} is not ready (${u.cd} more turn${u.cd > 1 ? 's' : ''}).`, 900); continue; }
        if (sk.target === 'self') {
          u.hp = Math.min(u.maxHp, u.hp + 12); u.st.bleed = 0; u.cd = sk.cd;
          Sfx.chime(); this.pop(u, '+12', '#8af08a');
          await this.say(`${sk.name}: light closes your wounds.`, 900);
          return;
        }
        const t = await this.target(this.foes());
        if (!t) continue;
        u.cd = sk.cd;
        await this.lunge(u, t);
        if (house === 'baylor') { const h = strike(u, t, 1.6); this.report(u, h, sk.name); if (!h.miss && Math.random() < 0.4) { h.target.st.stun = 1; await this.say(`${h.target.name} is stunned!`, 600); } }
        else if (house === 'sisaliss') { for (let i = 0; i < 2; i++) { const h = strike(u, t, 0.7); this.report(u, h, sk.name); if (!h.miss) h.target.st.bleed = 3; await this.wait(250); } }
        else if (house === 'walton') this.report(u, strike(u, t, 1.3, { pierce: true, sure: true }), sk.name);
        else if (house === 'embera') { this.report(u, strike(u, t, 2.0), sk.name); hurt(u, 3); this.pop(u, '3', '#e05050'); }
        else if (house === 'mithius') { const h = strike(u, t, 0.6, { pierce: true }); this.report(u, h, sk.name); h.target.st.weak = 3; await this.say(`${h.target.name} is weakened by the curse.`, 600); }
        return this.afterHits();
      }
      if (c === 4) {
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
      if (c === 2) { u.st.guard = true; Sfx.thud(); await this.say(`${u.name} raises a guard.`, 700); return; }
      if (c === 3) {
        if (!items.length) { Sfx.deny(); continue; }
        const pick = await this.menu([...items.map(([id, n]) => `${itemById(id).name} ×${n}`), 'Back'], true);
        if (pick < 0 || pick >= items.length) continue;
        const it = itemById(items[pick][0]);
        addItem(it.id, -1);
        u.hp = Math.min(u.maxHp, u.hp + (it.heal ?? 0));
        if (it.id === 'bandage') u.st.bleed = 0;
        Sfx.chime(); this.pop(u, `+${it.heal}`, '#8af08a');
        await this.say(`${u.name} uses a ${it.name}.`, 800);
        return;
      }
    }
  }

  /** Support companion. She never attacks the front line and cannot die. */
  private async girlTurn(u: Unit) {
    const hero = this.units.find((x) => x.id === 'hero')!;
    for (;;) {
      await this.say('The Girl: what should she do?', 0);
      const c = await this.menu([u.cd > 0 ? `Mend (${u.cd})` : 'Mend', 'Rally', 'Throw a stone'], false, u.cd > 0 || hero.hp > hero.maxHp * 0.6 ? 2 : 0);
      if (c === 0) {
        if (u.cd > 0) { Sfx.deny(); continue; }
        u.cd = 2; hero.hp = Math.min(hero.maxHp, hero.hp + 10); hero.st.bleed = 0;
        Sfx.chime(); this.pop(hero, '+10', '#8af08a');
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
    if (h.miss) { this.pop(h.target, 'miss', '#c8c8d8'); this.log.setText(`${a.name} ${/^[A-Z]/.test(verb) ? `uses ${verb} on` : verb} ${h.target.name}, but misses.`); Sfx.whoosh(); return; }
    if (!Recorded.pick(['hit', 'hit2'], 0.6)) Sfx.thud();
    this.cameras.main.shake(120, h.crit ? 0.012 : 0.005);
    s.setTintFill(0xffffff);
    this.time.delayedCall(90, () => s.clearTint());
    this.pop(h.target, `${h.dmg}${h.crit ? '!' : ''}`, h.crit ? '#ffe070' : '#ffffff');
    const act = /^[A-Z]/.test(verb) ? `uses ${verb} on` : verb;
    this.log.setText(`${a.name} ${act} ${h.target.name} for ${h.dmg}${h.crit ? ' (critical!)' : ''}.`);
    this.refresh();
  }

  private async afterHits() {
    await this.wait(650);
    for (const h of this.lastHits) if (!alive(h.target) && this.spr.get(h.target)?.alpha === 1) await this.fall(h.target);
    this.lastHits = [];
    this.refresh();
  }

  private async fall(u: Unit) {
    const s = this.spr.get(u)!;
    for (const f of this.units) if (f.st.covered === u) f.st.covered = undefined;
    Sfx.deny();
    await new Promise<void>((r) => this.tweens.add({ targets: s, alpha: 0.001, angle: u.side === 'foe' ? 80 : -80, duration: 500, onComplete: () => r() }));
    s.setAlpha(0.25);
    await this.say(`${u.name} falls.`, 700);
  }

  private async finish(won: boolean) {
    this.cursor.setVisible(false);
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
    const coin = this.kind === 'field' ? 15 : 6 + Math.floor(Math.random() * 6);
    const lv = gainXp(xp);
    Coin.add(coin);
    addItem('trinket', 1);
    const vt = this.add.text(GAME_W / 2, 200, 'Victory', { fontFamily: FONT_TITLE, fontSize: '56px', color: '#ffe8a8', stroke: '#000', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: vt, alpha: 1, duration: 500 });
    await this.say(`+${xp} XP · +${coin} ${Coin.name} · a Bandit Token${lv ? ` · Level up! (+${lv} stat and perk point${lv > 1 ? 's' : ''})` : ''}`, 2200);
    vt.destroy();
    if (this.kind === 'field') {
      Save.setFlag('fieldWon');
      const g = this.children.getByName('captive') as Phaser.GameObjects.Sprite;
      const hero = this.spr.get(this.units[0])!;
      await new Promise<void>((r) => this.tweens.add({ targets: hero, x: 760, duration: 900, onComplete: () => r() }));
      Sfx.page();
      await this.say('You cut her bonds. She looks up at the sigil you wear: it is her house too.', 1800);
      g.setFrame(FRAME.side).setFlipX(true);
      await this.say('“Will you take me home?” (Her name is not in the scripts yet: TBD.)', 2000);
      await this.say('The Girl has joined you as a support companion.', 1600);
      world().companion = true;
      Save.checkpoint('ch3_homeland');
      this.cameras.main.fadeOut(900, 0, 0, 0);
      await this.wait(950);
      await UIScene.get(this).card('Chapter 3', 'The Road Home (build placeholder title)', 2200);
      this.scene.start('Homeland', { at: 'road' });
    } else {
      bump('roadWins');
      // Round 5, crime list: "enslave enemies". You may bind a beaten bandit and bring them to the gate.
      await this.say('One bandit is still breathing. Bind them and take them captive?', 0);
      const c = await this.menu(['Bind the bandit (take captive)', 'Let them crawl away'], false, 1);
      if (c === 0) { bump('captives'); await this.say('You bind the bandit. The gate guard will decide what happens to them. (Captives: placeholder)', 1600); }
      this.scene.start('Homeland', { at: 'wild' });
    }
  }

  // ---------- helpers ----------
  private refresh() {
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
    }
  }

  private pop(u: Unit, text: string, color: string) {
    const s = this.spr.get(u)!;
    const t = this.add.text(s.x, s.y - 150, text, { fontFamily: FONT_UI, fontSize: '28px', color, stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(50);
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  private lunge(a: Unit, t: Unit, reach = 0.55) {
    const s = this.spr.get(a)!, ts = this.spr.get(t)!;
    const dx = (ts.x - s.x) * reach;
    if (a.id === 'hero' && this.steed) {
      if (!Recorded.pick(['swing', 'swing2', 'swing3'], 0.5)) Sfx.whoosh();
      const st = this.steed, coat = world().horse!.coat;
      st.setFrame(coat * 2 + 1);
      return new Promise<void>((r) => this.tweens.add({ targets: [s, st], x: `+=${dx}`, duration: 220, yoyo: true, ease: 'Quad.easeIn', onYoyo: () => r(), onComplete: () => st.setFrame(coat * 2) }));
    }
    if (!Recorded.pick(['swing', 'swing2', 'swing3'], 0.5)) Sfx.whoosh();
    return new Promise<void>((r) => this.tweens.add({ targets: s, x: s.x + dx, duration: 160, yoyo: true, ease: 'Quad.easeIn', onYoyo: () => r() }));
  }

  private say(text: string, hold = 1100) {
    this.log.setText(text);
    return this.wait(hold);
  }

  private wait(ms: number) { return new Promise<void>((r) => this.time.delayedCall(ms, r)); }

  private menu(labels: string[], cancel: boolean, start = 0): Promise<number> {
    this.clearMenu();
    this.menuLabels = labels;
    this.menuTexts = labels.map((l, i) =>
      this.add.text(700, 440 + i * 22 - Math.max(0, labels.length - 4) * 11, l, { fontFamily: FONT_UI, fontSize: '19px', color: COLORS.paper }).setInteractive({ useHandCursor: true })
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
    else { const s = this.spr.get(p.list[p.idx])!; this.cursor.setVisible(true).setPosition(s.x, s.y - 160); }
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

  update() {
    const p = this.pending;
    if (!p) return;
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
