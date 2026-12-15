import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../../core/constants';
import { HOUSES, houseById, type HouseId } from '../../core/houses';
import { FOLK, BANDITS } from '../../core/names';
import { Save } from '../../core/save';
import { sigilKey } from '../../art/sigils';
import { BIOMES } from '../../art/homeland';
import { UIScene } from '../../systems/ui';
import { MAP, type Place, here, hours, ownHouse, placeName, placeXY, setCapital, setLand } from '../../systems/travel';
import { addItem, deeds, describeChange, deed, remember, world, Coin } from '../../systems/world';
import { markDeed } from '../../systems/sky';
import { clock, passHours } from '../../systems/time';

/** Round 9: the illustrated world map. Travel by road between the six lands and their capitals. */
export class WorldMapScene extends Phaser.Scene {
  private from = 'land';
  private places: Place[] = [];
  private sel = 0;
  private marks: Phaser.GameObjects.Container[] = [];
  private info!: Phaser.GameObjects.Text;
  private token!: Phaser.GameObjects.Container;
  private busy = false;
  private ring!: Phaser.GameObjects.Arc;

  constructor() { super('WorldMap'); }

  init(data: { from?: string }) { this.from = data.from ?? 'land'; this.busy = false; }

  create() {
    Music.area('map');
    Controls.clear();
    UIScene.get(this).reset();
    UIScene.get(this).clearObjective();
    this.places = HOUSES.flatMap((h) => [{ house: h.id, kind: 'land' as const }, { house: h.id, kind: 'cap' as const }]);
    const cur = here(this.from);
    this.sel = Math.max(0, this.places.findIndex((p) => p.house === cur.house && p.kind === cur.kind));
    this.marks = [];
    this.drawMap();
    // Round 10 (XX): a pulsing gold ring always marks the selection
    this.ring = this.add.circle(0, 0, 17).setStrokeStyle(3, 0xf0c95a).setDepth(19);
    this.tweens.add({ targets: this.ring, scale: 1.25, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
    this.places.forEach((p, i) => this.marks.push(this.marker(p, i)));
    const [tx, ty] = placeXY(cur);
    this.token = this.add.container(tx, ty - 14, [this.add.circle(0, 0, 8, 0x15121f).setStrokeStyle(2, 0xf0c95a), this.add.image(0, 0, 'hero', 0).setScale(0.8)]).setDepth(20);
    this.tweens.add({ targets: this.token, y: ty - 18, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.text(GAME_W / 2, 18, `The Realm of Aldmoor`, { fontFamily: FONT_TITLE, fontSize: '32px', color: '#3a2418' }).setOrigin(0.5, 0);
    this.info = this.add.text(GAME_W / 2, GAME_H - 34, '', { fontFamily: FONT_UI, fontSize: '19px', color: COLORS.paper, backgroundColor: '#15121fdd', padding: { x: 12, y: 6 }, align: 'center' }).setOrigin(0.5).setDepth(30);
    this.add.text(GAME_W / 2, 60, Controls.isTouch ? 'tap a place to travel' : '← → ↑ ↓ choose   Enter travel   Esc or M stay', { fontFamily: FONT_UI, fontSize: '15px', color: '#5a4030' }).setOrigin(0.5, 0);
    this.cameras.main.fadeIn(600, 0, 0, 0);
    this.refresh();
  }

  /** Parchment, coasts, mountains, forests, roads, and a fog over the far north-east. */
  private drawMap() {
    const g = this.add.graphics();
    g.fillStyle(0x2a5a7a, 1).fillRect(0, 0, GAME_W, GAME_H);
    const r = new Phaser.Math.RandomDataGenerator(['aldmoor']);
    // the land mass (layered so the edge reads as coast)
    const blob = (pts: number[][], col: number, a = 1) => { g.fillStyle(col, a); g.fillPoints(pts.map(([x, y]) => new Phaser.Geom.Point(x, y)), true); };
    const land = [[60, 230], [120, 120], [260, 70], [470, 50], [680, 60], [860, 110], [900, 220], [880, 330], [900, 470], [780, 515], [600, 500], [470, 520], [300, 510], [180, 450], [70, 400], [40, 310]];
    blob(land.map(([x, y]) => [x + 6, y + 8]), 0x1e4258);
    blob(land, 0xe8d8b0);
    blob(land.map(([x, y]) => [GAME_W / 2 + (x - GAME_W / 2) * 0.97, 275 + (y - 275) * 0.97]), 0xf0e4c2);
    // biome washes per land
    for (const h of HOUSES) {
      const [x, y] = MAP[h.id].land;
      const b = BIOMES[h.id];
      g.fillStyle(Phaser.Display.Color.HexStringToColor(b.ground).color, 0.45).fillEllipse(x + 30, y, 230, 140);
    }
    // the islands of the Chosen
    blob([[790, 400], [850, 390], [900, 430], [870, 490], [800, 500]], 0xe6d8a0);
    // mountains across the north, forests in the middle
    for (let i = 0; i < 26; i++) {
      const x = 180 + i * 26 + r.between(-6, 6), y = 160 + Math.sin(i * 0.7) * 16 + r.between(-4, 4);
      g.fillStyle(0x8a7a68, 1).fillTriangle(x - 12, y + 10, x, y - 14, x + 12, y + 10);
      g.fillStyle(0xf4f0e8, 1).fillTriangle(x - 4, y - 5, x, y - 14, x + 4, y - 5);
    }
    for (let i = 0; i < 40; i++) {
      const x = r.between(200, 600), y = r.between(220, 360);
      g.fillStyle(0x5a7a4a, 0.9).fillCircle(x, y, r.between(4, 7));
    }
    // the fog where the map ends (nobody maps it)
    for (let i = 0; i < 14; i++) g.fillStyle(0x8a8a90, 0.12).fillCircle(880 + r.between(-50, 40), 80 + r.between(-40, 40), r.between(30, 60));
    // roads: every village to its capital, and a ring of royal roads
    g.lineStyle(3, 0x8a6a42, 0.8);
    const dash = (a: [number, number], b: [number, number]) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10); for (let i = 0; i < n; i += 2) g.lineBetween(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, a[0] + ((b[0] - a[0]) * (i + 1)) / n, a[1] + ((b[1] - a[1]) * (i + 1)) / n); };
    for (const h of HOUSES) dash(MAP[h.id].land, MAP[h.id].cap);
    const ring: HouseId[] = ['walton', 'embera', 'mithius', 'sisaliss', 'chosen', 'baylor'];
    ring.forEach((h, i) => dash(MAP[h].land, MAP[ring[(i + 1) % ring.length]].land));
    // a compass rose
    const cx = 90, cy = 470;
    g.fillStyle(0x3a2418, 1).fillTriangle(cx, cy - 34, cx - 7, cy, cx + 7, cy).fillTriangle(cx, cy + 34, cx - 7, cy, cx + 7, cy);
    g.fillStyle(0x8a6a42, 1).fillTriangle(cx - 34, cy, cx, cy - 7, cx, cy + 7).fillTriangle(cx + 34, cy, cx, cy - 7, cx, cy + 7);
    this.add.text(cx, cy - 50, 'N', { fontFamily: FONT_TITLE, fontSize: '16px', color: '#3a2418' }).setOrigin(0.5);
    // vignette edge
    const v = this.add.graphics();
    for (let i = 0; i < 12; i++) v.lineStyle(14, 0x1a1008, 0.05).strokeRect(i * 4, i * 4, GAME_W - i * 8, GAME_H - i * 8);
  }

  private marker(p: Place, i: number) {
    const [x, y] = placeXY(p);
    const h = houseById(p.house);
    const items: Phaser.GameObjects.GameObject[] = [];
    if (p.kind === 'cap') {
      items.push(this.add.image(0, 0, sigilKey(p.house)).setDisplaySize(24, 29));
    } else {
      items.push(this.add.circle(0, 0, 6, Phaser.Display.Color.HexStringToColor(h.main).color).setStrokeStyle(2, 0x3a2418));
    }
    items.push(this.add.text(0, p.kind === 'cap' ? 20 : 12, placeName(p), { fontFamily: p.kind === 'cap' ? FONT_TITLE : FONT_UI, fontSize: p.kind === 'cap' ? '15px' : '13px', color: '#2a1810', stroke: '#f0e4c2', strokeThickness: 3 }).setOrigin(0.5, 0));
    const c = this.add.container(x, y, items).setDepth(10).setSize(60, 50).setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => { if (this.sel === i) void this.travel(); else { this.sel = i; this.refresh(); } });
    return c;
  }

  private refresh() {
    const p = this.places[this.sel];
    this.marks.forEach((m, i) => m.setScale(i === this.sel ? 1.25 : 1));
    const [rx, ry] = placeXY(p); this.ring.setPosition(rx, ry);
    const cur = here(this.from);
    const at = p.house === cur.house && p.kind === cur.kind;
    const h = houseById(p.house);
    const s = world().standing[p.house];
    this.info.setText(`${placeName(p)}: ${p.kind === 'cap' ? `capital of ${h.name}, seat of ${FOLK[p.house].ruler}` : `${h.name}'s lands (${BIOMES[p.house].label})`}\n${at ? 'You are here.' : `${hours(cur, p)} hours by road${world().horse?.owned ? ' on horseback' : ' on foot'} · standing ${s}/100${p.house === ownHouse() ? ' · your house' : ''}`}`);
  }

  private async travel() {
    if (this.busy) return;
    const cur = here(this.from), p = this.places[this.sel];
    if (p.house === cur.house && p.kind === cur.kind) { this.leave(p); return; }
    this.busy = true;
    Sfx.confirm();
    const [x, y] = placeXY(p);
    const hrs = hours(cur, p);
    await new Promise<void>((r) => this.tweens.add({ targets: this.token, x, y: y - 14, duration: 500 + hrs * 220, ease: 'Sine.inOut', onComplete: () => r() }));
    // time passes on the road
    passHours(hrs);
    // half the journeys meet something on the way
    if (Math.random() < 0.55) { const out = await this.roadEvent(p); if (out === 'battle') return; }
    this.leave(p);
  }

  private leave(p: Place) {
    this.busy = true;
    if (p.kind === 'cap') setCapital(p.house); else setLand(p.house);
    Save.checkpoint(p.kind === 'cap' ? 'ch4_capital' : 'ch3_homeland');
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.time.delayedCall(650, () => this.scene.start(p.kind === 'cap' ? 'Capital' : 'Homeland', p.kind === 'cap' ? { house: p.house } : { at: 'village' }));
  }

  /** Small events on the road. Returns 'battle' if the journey turns into a fight. */
  private async roadEvent(p: Place): Promise<string> {
    const ui = UIScene.get(this);
    const n = Math.floor(Math.random() * 4);
    if (n === 0) {
      const c = await ui.choose('A pilgrim of the Dawn Temple sits by the road with a split sandal and a long way to go.', ['Mend it and share your water', 'Walk on']);
      if (c === 0) { markDeed('kind'); await ui.say(['She blesses you in a language you half know.', describeChange(deed('chosen', 2)) || '']); }
      return '';
    }
    if (n === 1) {
      const c = await ui.choose('A Baylor caravan and a Sisaliss silk train meet on a narrow bridge. Neither will back up.', ['Wave the Baylor caravan across first', 'Wave the Sisaliss train across first', 'Keep out of it']);
      if (c < 2) await ui.say(`They grumble across. ${describeChange(deeds([[c === 0 ? 'baylor' : 'sisaliss', 3]]))}`);
      return '';
    }
    if (n === 2) {
      const c = await ui.choose(`Riders of ${BANDITS} drop out of the trees ahead!`, ['Fight', `Pay them off (8 ${Coin.name})`]);
      if (c === 1 && Coin.spend(8)) { await ui.say('They count the coin and melt back into the trees.'); return ''; }
      if (p.kind === 'cap') setCapital(p.house); else setLand(p.house);
      remember('roadAmbush', p.kind === 'cap' ? 2 : 1);
      Save.checkpoint('ch3_homeland');
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.time.delayedCall(550, () => this.scene.start('Battle', { kind: 'road' }));
      return 'battle';
    }
    const herb = ['redcap', 'sunleaf', 'nightshade'][clock().day % 3];
    addItem(herb, 2);
    await ui.say(`You camp under the stars. By the fire you find two sprigs of ${herb} and sleep well.`);
    return '';
  }

  update() {
    if (this.busy) return;
    if (Controls.cancel() || Controls.key('KeyM')) { this.leave(here(this.from)); return; }
    const n = Controls.nav();
    if (n) {
      const [x0, y0] = placeXY(this.places[this.sel]);
      const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[n]!;
      let best = this.sel, bd = Infinity;
      this.places.forEach((p, i) => {
        if (i === this.sel) return;
        const [x, y] = placeXY(p); const dx = x - x0, dy = y - y0;
        const along = dx * dir[0] + dy * dir[1];
        if (along <= 0) return;
        const d = along + Math.abs(dx * dir[1] + dy * dir[0]) * 2;
        if (d < bd) { bd = d; best = i; }
      });
      if (best !== this.sel) { this.sel = best; Sfx.select(); this.refresh(); }
    }
    if (Controls.action()) void this.travel();
  }
}
