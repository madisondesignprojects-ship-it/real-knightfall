import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { Recorded } from '../core/audiofiles';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { paint, shade, type Painter } from '../art/pixel';
import { addFace, portraitFor, exprFor } from '../art/portraits';
import { shopFor, type ShopDef, type ShopKind } from '../systems/shops';
import { Coin, addItem, equip, itemById, sellPrice, world, type Item } from '../systems/world';
import { WEAPONS, weaponBlock } from '../systems/progress';
import { perk } from '../systems/sky';
import type { HouseId } from '../core/houses';

/** Round 13: a shop interior. You step through the door into the keeper's room and trade at the counter. */
type Look = 'sword' | 'great' | 'mace' | 'bow' | 'arrows' | 'armor' | 'cloak' | 'flask' | 'bandage' | 'scroll' | 'rune' | 'relic' | 'stew' | 'ale' | 'herb' | 'token';
const LOOK: Record<string, [Look, string]> = {
  shortsword: ['sword', '#b8c0cc'], quickblade: ['sword', '#d8e0f0'], falchion: ['sword', '#e0a0a0'], greatsword: ['great', '#c8ccd8'], mace: ['mace', '#9aa0aa'],
  bow: ['bow', '#a87a4a'], longbow: ['bow', '#d8a060'], quiver: ['arrows', '#c8b080'], bodkins: ['arrows', '#a8b0c0'], arrow: ['arrows', '#c8b080'],
  jerkin: ['armor', '#8a6a42'], mail: ['armor', '#a8b0b8'], brigandine: ['armor', '#a83a2a'],
  woolcloak: ['cloak', '#7a6a52'], silkcloak: ['cloak', '#3a9a5a'], furs: ['cloak', '#a88a6a'], sunmantle: ['cloak', '#f0d070'],
  tonic: ['flask', '#5ad07a'], draught: ['flask', '#5a9aff'], ox: ['flask', '#ff9040'], poison: ['flask', '#8ad040'], fireflask: ['flask', '#ff5a2a'], fireoil: ['flask', '#ffb030'], venom: ['flask', '#3ae08a'],
  bandage: ['bandage', '#f0ece0'], scroll: ['scroll', '#e8dcb0'], rune: ['rune', '#8ad8ff'], relic: ['relic', '#ffe080'], stew: ['stew', '#b06a3a'], ale: ['ale', '#e8b040'],
  redcap: ['herb', '#c83a2a'], sunleaf: ['herb', '#e8d040'], nightshade: ['herb', '#6a3a9a'], emberroot: ['herb', '#e8702a'], trinket: ['token', '#c83a2a'],
};

function drawIcon(p: Painter, look: Look, c: string) {
  const d = shade(c, -0.35), l = shade(c, 0.35), O = '#1a1220';
  switch (look) {
    case 'sword': case 'great': { const n = look === 'great' ? 12 : 9; for (let i = 0; i < n; i++) { p.rect(3 + i, 12 - i, 2, 2, c); p.px(3 + i, 12 - i, l); } p.rect(2, 11, 4, 1, '#8a6a3a'); p.rect(3, 12, 1, 3, '#5a3a22'); p.rect(1, 10, 1, 4, '#d8b060'); p.rect(5, 14, 1, 1, '#d8b060'); break; }
    case 'mace': p.rect(7, 6, 2, 9, '#5a3a22'); p.circle(8, 5, 4, c); p.px(6, 3, l); for (const [x, y] of [[3, 5], [12, 5], [8, 0]]) p.px(x, y, d); break;
    case 'bow': for (let i = 0; i < 14; i++) { const x = 4 + Math.round(Math.sin((i / 13) * Math.PI) * 6); p.rect(x, 1 + i, 2, 1, c); } p.rect(4, 1, 1, 14, '#e8e0d0'); break;
    case 'arrows': for (const x of [5, 8, 11]) { p.rect(x, 3, 1, 11, '#8a6a3a'); p.rect(x - 1, 2, 3, 2, c); p.rect(x - 1, 12, 3, 2, '#e8e0d0'); } p.rect(3, 9, 11, 5, '#6a4a2a'); break;
    case 'armor': p.rect(3, 3, 10, 10, c); p.rect(1, 3, 3, 5, c); p.rect(12, 3, 3, 5, c); p.rect(6, 3, 4, 2, O); p.rect(4, 6, 8, 1, l); p.rect(4, 12, 8, 1, d); for (let y = 7; y < 12; y += 2) p.rect(5, y, 6, 1, d); break;
    case 'cloak': p.rect(5, 2, 6, 2, c); p.rect(4, 4, 8, 4, c); p.rect(3, 8, 10, 6, c); p.rect(7, 4, 2, 10, d); p.rect(4, 4, 1, 9, l); p.px(8, 3, '#d8b060'); break;
    case 'flask': p.rect(7, 1, 2, 2, '#8a6a3a'); p.rect(6, 3, 4, 3, '#d8e8f0'); p.circle(8, 10, 5, '#d8e8f0'); p.circle(8, 10, 4, c); p.rect(5, 8, 2, 2, l); p.rect(4, 13, 8, 1, d); break;
    case 'bandage': p.circle(8, 8, 6, c); p.circle(8, 8, 2, '#c8c0b0'); p.rect(2, 8, 12, 1, '#c8c0b0'); p.rect(11, 3, 2, 2, '#c83a3a'); break;
    case 'scroll': p.rect(3, 4, 10, 8, c); p.rect(2, 3, 2, 10, d); p.rect(12, 3, 2, 10, d); for (let y = 6; y < 11; y += 2) p.rect(5, y, 6, 1, '#6a3a9a'); break;
    case 'rune': p.rect(3, 2, 10, 12, '#6a6a7a'); p.rect(4, 3, 8, 10, '#8a8a9a'); p.rect(7, 4, 2, 8, c); p.rect(5, 6, 6, 1, c); p.rect(5, 10, 2, 1, c); p.rect(9, 9, 2, 1, c); break;
    case 'relic': p.rect(4, 11, 8, 3, '#a87a2a'); p.rect(6, 4, 4, 7, c); p.circle(8, 4, 3, c); p.px(7, 3, '#ffffff'); for (const [x, y] of [[2, 4], [14, 4], [8, 0]]) p.px(x, y, '#fff0b0'); break;
    case 'stew': p.rect(2, 8, 12, 5, '#6a4a2a'); p.rect(3, 13, 10, 1, '#4a3420'); p.rect(3, 7, 10, 2, c); p.px(5, 7, '#e8c040'); p.px(9, 7, '#5ab04a'); p.rect(6, 2, 1, 3, 'rgba(255,255,255,0.5)'); p.rect(9, 3, 1, 3, 'rgba(255,255,255,0.5)'); break;
    case 'ale': p.rect(4, 4, 7, 10, '#8a6a3a'); p.rect(5, 5, 5, 8, c); p.rect(4, 2, 7, 3, '#fff8e8'); p.rect(11, 6, 2, 5, '#8a6a3a'); p.rect(5, 6, 1, 6, l); break;
    case 'herb': p.rect(7, 6, 2, 8, '#3a6a2a'); p.circle(8, 5, 4, c); p.px(7, 4, l); break;
    default: p.circle(8, 8, 6, c); p.circle(8, 8, 4, d); p.rect(7, 4, 2, 8, l);
  }
}
export function itemIcon(scene: Phaser.Scene, id: string) {
  const key = `item_${id}`;
  if (!scene.textures.exists(key)) { const [look, c] = LOOK[id] ?? ['token', '#c8a060']; paint(scene, key, 16, 16, (p) => drawIcon(p, look, c)); }
  return key;
}

export class ShopScene extends Phaser.Scene {
  private from = '';
  private def!: ShopDef;
  private tab: 'buy' | 'sell' = 'buy';
  private idx = 0;
  private rows: Phaser.GameObjects.Container[] = [];
  private list: { id: string; price: number; n?: number }[] = [];
  private coinTxt!: Phaser.GameObjects.Text;
  private info!: Phaser.GameObjects.Text;
  private tabTxt: Phaser.GameObjects.Text[] = [];
  private speech!: Phaser.GameObjects.Text;
  private face!: Phaser.GameObjects.Image;
  private full = ''; private typed = 0; private blink = 2000; private mouth = 0; private expr = 0;
  private leaving = false;

  constructor() { super('Shop'); }
  init(data: { from?: string; kind?: ShopKind; house?: HouseId }) {
    this.from = data.from ?? '';
    this.def = shopFor(data.kind ?? 'store', data.house ?? 'baylor');
    this.tab = 'buy'; this.idx = 0; this.leaving = false; this.rows = []; this.tabTxt = [];
  }

  private disc() { return (world().standing[this.def.house] >= 70 ? 0.9 : 1) * (perk('tongue_haggle') ? 0.9 : 1) * this.def.mult; }

  create() {
    const D = this.def;
    this.cameras.main.fadeIn(350, 0, 0, 0);
    // ---- the room, painted once per shop kind ----
    const key = `shop_room_${D.kind}`;
    if (!this.textures.exists(key)) paint(this, key, 320, 180, (p) => this.room(p, D));
    this.add.image(0, 0, key).setOrigin(0).setScale(3);
    // warm light from the window and the lamp
    const glow = this.add.circle(150, 140, 160, Phaser.Display.Color.HexStringToColor(D.accent).color, 0.08).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: glow, alpha: 0.6, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    // dust motes in the light
    this.add.particles(0, 0, 'mote', { x: { min: 40, max: 460 }, y: { min: 60, max: 360 }, lifespan: 5000, speedY: { min: -6, max: 4 }, speedX: { min: -4, max: 4 }, scale: { min: 1, max: 2 }, alpha: { start: 0.5, end: 0 }, tint: 0xffe8b0, frequency: 260, blendMode: 'ADD' });
    // stock on the shelves (the real stock, as little icons)
    D.stock.slice(0, 8).forEach((id, i) => this.add.image(70 + (i % 4) * 58, 118 + Math.floor(i / 4) * 66, itemIcon(this, id)).setScale(2.6));
    // the keeper behind the counter
    addFace(D.keeper, D.house, 'merchant');
    const fk = portraitFor(this, D.keeper)!;
    this.face = this.add.image(250, 300, fk, 0).setScale(4.4);
    const cg = this.add.graphics();
    cg.fillStyle(0x3a2418, 1).fillRect(20, 380, 460, 70).fillStyle(0x5a3a22, 1).fillRect(20, 374, 460, 10).fillStyle(0x7a5232, 1).fillRect(20, 374, 460, 3);
    for (let x = 40; x < 480; x += 60) cg.fillStyle(0x2a180e, 1).fillRect(x, 386, 2, 60);
    this.add.image(400, 362, itemIcon(this, D.stock[0])).setScale(2.2);
    this.add.text(250, 394, D.keeper, { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.goldText, stroke: '#120d18', strokeThickness: 4 }).setOrigin(0.5, 0);
    this.add.text(250, 420, D.trade, { fontFamily: FONT_UI, fontSize: '15px', color: COLORS.dim, stroke: '#120d18', strokeThickness: 3 }).setOrigin(0.5, 0);
    // speech bubble
    const sb = this.add.graphics();
    sb.fillStyle(0xfff6e0, 0.97).fillRoundedRect(20, 20, 460, 76, 12).fillTriangle(220, 94, 250, 94, 240, 112);
    sb.lineStyle(2, 0x3a2418, 1).strokeRoundedRect(20, 20, 460, 76, 12);
    this.speech = this.add.text(36, 30, '', { fontFamily: FONT_UI, fontSize: '19px', color: '#2a1a12', wordWrap: { width: 428 }, lineSpacing: 2 });
    // ---- the counter book: buy / sell list ----
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.95).fillRoundedRect(500, 20, 440, 500, 12);
    g.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(500, 20, 440, 500, 12);
    g.lineStyle(1, COLORS.gold, 0.35).strokeRoundedRect(506, 26, 428, 488, 9);
    this.add.text(720, 34, D.name, { fontFamily: FONT_TITLE, fontSize: D.name.length > 26 ? '19px' : '23px', color: COLORS.goldText, align: 'center', wordWrap: { width: 410 } }).setOrigin(0.5, 0);
    this.tabTxt = ['Buy', 'Sell'].map((t, i) => this.add.text(560 + i * 90, 80, t, { fontFamily: FONT_UI, fontSize: '21px', color: COLORS.paper }).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.tab = i ? 'sell' : 'buy'; this.idx = 0; this.build(); }));
    this.coinTxt = this.add.text(918, 84, '', { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.goldText }).setOrigin(1, 0);
    this.info = this.add.text(520, 410, '', { fontFamily: FONT_UI, fontSize: '15px', color: '#c8c0d0', wordWrap: { width: 404 }, lineSpacing: 2 });
    this.add.text(918, 494, Controls.isTouch ? 'tap to choose · tap again to trade' : '↑↓ choose · ←→ buy/sell · Enter trade · Esc leave', { fontFamily: FONT_UI, fontSize: '13px', color: '#7a7088' }).setOrigin(1, 0);
    const leave = this.add.text(522, 490, '◀ Leave', { fontFamily: FONT_UI, fontSize: '16px', color: COLORS.paper }).setOrigin(0, 0).setInteractive({ useHandCursor: true }).on('pointerdown', () => this.leave());
    void leave;
    this.talk(D.hello[Math.floor(Math.random() * D.hello.length)]);
    this.build();
    Controls.clear(); Controls.navQueue.length = 0;
  }

  /** The shop room: plank walls, beams, shelves, a window and a hanging lamp. */
  private room(p: Painter, D: ShopDef) {
    p.grad(0, 0, 320, 180, [[0, shade(D.wall, 0.12)], [1, shade(D.wall, -0.3)]]);
    for (let x = 0; x < 320; x += 12) { p.rect(x, 0, 1, 130, shade(D.wall, -0.25)); p.rect(x + 1, 0, 1, 130, shade(D.wall, 0.08)); }
    p.rect(0, 0, 320, 6, '#2a1a12'); for (const x of [0, 108, 212, 314]) p.rect(x, 0, 6, 130, '#3a2418');
    // window with warm daylight
    p.rect(122, 14, 40, 30, '#2a1a12'); p.grad(124, 16, 36, 26, [[0, '#ffe8b0'], [1, '#e8a060']]); p.rect(141, 16, 2, 26, '#2a1a12'); p.rect(124, 28, 36, 2, '#2a1a12');
    // shelves
    for (const y of [46, 68]) { p.rect(10, y, 150, 3, '#6a4428'); p.rect(10, y + 3, 150, 1, '#2a1a12'); for (const x of [14, 150]) p.rect(x, y + 3, 2, 5, '#4a2e1a'); }
    // hanging trade goods on the right wall
    const r = D.accent;
    for (let i = 0; i < 5; i++) { p.rect(224 + i * 18, 8, 1, 8 + (i % 2) * 6, '#2a1a12'); p.rect(220 + i * 18, 16 + (i % 2) * 6, 9, 12, i % 2 ? shade(r, -0.2) : shade(r, 0.1)); }
    // lamp
    p.rect(190, 0, 1, 20, '#2a1a12'); p.rect(186, 20, 9, 7, '#3a2a1a'); p.rect(188, 22, 5, 4, '#ffd070');
    // floor
    p.rect(0, 130, 320, 50, D.floor); for (let y = 134; y < 180; y += 8) p.rect(0, y, 320, 1, shade(D.floor, -0.3));
    p.grad(0, 124, 320, 10, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.35)']]);
    // barrels and a crate
    for (const x of [262, 284]) { p.rect(x, 108, 18, 24, '#6a4428'); p.rect(x, 112, 18, 2, '#3a2a1a'); p.rect(x, 124, 18, 2, '#3a2a1a'); p.rect(x + 3, 108, 2, 24, '#8a5a32'); }
    p.rect(296, 118, 20, 14, '#7a5232'); p.rect(296, 118, 20, 2, '#a87a4a');
  }

  private talk(s: string) { this.full = s; this.typed = 0; this.expr = exprFor(s); }

  private build() {
    const w = world();
    this.rows.forEach((r) => r.destroy()); this.rows = [];
    if (this.tab === 'buy') this.list = this.def.stock.map((id) => ({ id, price: Math.max(1, Math.ceil(itemById(id).price * this.disc())) }));
    else this.list = Object.entries(w.inv).filter(([id, n]) => n > 0 && id !== 'arrow' && !(id === w.weapon && n === 1) && !(id === w.armor && n === 1)).map(([id, n]) => ({ id, n, price: sellPrice(itemById(id)) }));
    this.idx = Math.min(this.idx, Math.max(0, this.list.length - 1));
    const rowH = this.list.length > 7 ? 36 : 42;
    this.list.slice(0, 8).forEach((e, i) => {
      const it = itemById(e.id);
      const c = this.add.container(520, 118 + i * rowH);
      const bg = this.add.rectangle(0, 0, 400, rowH - 4, 0xffffff, 0).setOrigin(0).setName('bg');
      const ic = this.add.image(18, (rowH - 4) / 2, itemIcon(this, e.id)).setScale(2);
      const nm = this.add.text(40, (rowH - 4) / 2, `${it.name}${e.n ? ` ×${e.n}` : ''}`, { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.paper }).setOrigin(0, 0.5).setName('nm');
      const pr = this.add.text(392, (rowH - 4) / 2, `${this.tab === 'sell' ? '+' : ''}${e.price}`, { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.goldText }).setOrigin(1, 0.5);
      c.add([bg, ic, nm, pr]);
      bg.setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (this.idx === i) this.trade(); else { this.idx = i; this.refresh(); } });
      this.rows.push(c);
    });
    if (!this.list.length) this.rows.push(this.add.container(520, 130, [this.add.text(10, 0, this.tab === 'sell' ? 'You have nothing they want.' : 'Sold out.', { fontFamily: FONT_UI, fontSize: '18px', color: COLORS.dim })]));
    this.refresh();
  }

  private refresh() {
    const w = world();
    this.coinTxt.setText(`${w.coin} ${Coin.name}`);
    this.tabTxt.forEach((t, i) => t.setColor((i === 0) === (this.tab === 'buy') ? COLORS.goldText : '#7a7088').setText(((i === 0) === (this.tab === 'buy') ? '▶ ' : '  ') + (i ? 'Sell' : 'Buy')));
    this.rows.forEach((r, i) => {
      const bg = r.getByName('bg') as Phaser.GameObjects.Rectangle | null;
      const nm = r.getByName('nm') as Phaser.GameObjects.Text | null;
      bg?.setFillStyle(0xe9cc7a, i === this.idx ? 0.16 : 0);
      nm?.setColor(i === this.idx ? COLORS.goldText : COLORS.paper);
    });
    const e = this.list[this.idx];
    if (!e) { this.info.setText(''); return; }
    const it = itemById(e.id);
    const owned = w.inv[e.id] ?? 0;
    const worn = e.id === w.weapon || e.id === w.armor ? ' (worn)' : '';
    const gate = it.kind === 'weapon' ? this.gate(it) : null;
    this.info.setText(`${it.desc}\nYou own: ${owned}${worn}${gate ? `\n${gate}` : ''}`);
  }

  private gate(it: Item) { const wp = WEAPONS.find((x) => x.id === it.weapon); return wp ? weaponBlock(wp) : null; }

  private trade() {
    const e = this.list[this.idx];
    if (!e) return;
    const it = itemById(e.id);
    const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    if (this.tab === 'buy') {
      if (!Coin.spend(e.price)) { Sfx.deny(); this.talk(pick(this.def.broke)); this.refresh(); return; }
      if (it.arrows) addItem('arrow', it.arrows); else addItem(it.id);
      if (!Recorded.pick(['coin', 'coin2'], 0.5)) Sfx.confirm();
      let line = pick(this.def.bought);
      // wear new gear straight away when it beats what you have and you can use it
      if (it.kind === 'weapon' || it.kind === 'armor') {
        const w = world();
        const cur = it.kind === 'weapon' ? itemById(w.weapon) : w.armor ? itemById(w.armor) : null;
        const better = it.kind === 'weapon' ? (it.atk ?? 0) > (cur?.atk ?? 0) : (it.def ?? 0) > (cur?.def ?? 0);
        if (better) {
          const err = equip(it.id, (wid) => { const wp = WEAPONS.find((x) => x.id === wid); return wp ? weaponBlock(wp) : null; });
          line = err ? `“${err.replace(/\.$/, '')}. Keep it for later; it won’t mind waiting.”` : `${line} (Equipped: ${it.name}.)`;
          if (!err && !Recorded.play('draw', 0.5)) Sfx.select();
        }
      }
      this.talk(line);
    } else {
      addItem(it.id, -1); Coin.add(e.price);
      if (!Recorded.pick(['coin', 'coin2'], 0.5)) Sfx.confirm();
      this.talk(pick(this.def.sold));
    }
    this.build();
  }

  private leave() {
    if (this.leaving) return;
    this.leaving = true;
    Sfx.select();
    this.talk(this.def.bye[Math.floor(Math.random() * this.def.bye.length)]);
    this.time.delayedCall(900, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.time.delayedCall(320, () => { this.scene.stop(); if (this.from) this.scene.resume(this.from); });
    });
  }

  update(_t: number, dt: number) {
    // typewriter speech and an animated face (blink, mouth while talking)
    if (this.typed < this.full.length) { this.typed = Math.min(this.full.length, this.typed + dt * 0.045); this.speech.setText(this.full.slice(0, Math.floor(this.typed))); }
    this.blink -= dt; this.mouth += dt;
    const b = this.blink < 0; if (this.blink < -130) this.blink = 2200 + Math.random() * 2400;
    const talking = this.typed < this.full.length;
    const st = b ? 1 : talking ? [2, 3, 0, 3][Math.floor(this.mouth / 95) % 4] : 0;
    const fr = this.expr * 4 + st;
    if (this.face.frame.name !== String(fr)) this.face.setFrame(fr);
    if (this.leaving) return;
    if (Controls.cancel()) { this.leave(); return; }
    const n = Controls.nav();
    if (n === 'up' || n === 'down') { if (this.list.length) { this.idx = (this.idx + (n === 'up' ? -1 : 1) + Math.min(8, this.list.length)) % Math.min(8, this.list.length); Sfx.blip(); this.refresh(); } }
    if (n === 'left' || n === 'right') { this.tab = this.tab === 'buy' ? 'sell' : 'buy'; this.idx = 0; Sfx.select(); this.build(); }
    if (Controls.action()) { if (this.typed < this.full.length) { this.typed = this.full.length; this.speech.setText(this.full); } else this.trade(); }
  }
}
