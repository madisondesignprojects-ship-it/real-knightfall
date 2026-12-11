import Phaser from 'phaser';
import { GIRL } from '../core/names';
import { trust, trustLabel } from '../systems/crime';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../core/constants';
import { HOUSES } from '../core/houses';
import { Save } from '../core/save';
import { SIGIL_H, SIGIL_W } from '../art/sigils';
import { WEAPONS, weaponBlock } from '../systems/progress';
import { Coin, equip, itemById, standingLabel, world } from '../systems/world';

/** Bag & Standing overlay: coin, inventory, equipment, and standing with all six houses. */
export class BagScene extends Phaser.Scene {
  private from = '';
  private idx = 0;
  private ids: string[] = [];
  private rows: Phaser.GameObjects.Text[] = [];
  private info!: Phaser.GameObjects.Text;

  constructor() {
    super('Bag');
  }

  init(data: { from?: string }) {
    this.from = data.from ?? '';
    this.idx = 0;
  }

  create() {
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 0.7).setOrigin(0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.97).fillRoundedRect(40, 30, GAME_W - 80, GAME_H - 60, 12);
    g.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(40, 30, GAME_W - 80, GAME_H - 60, 12);
    this.add.text(70, 48, 'Bag & Standing', { fontFamily: FONT_TITLE, fontSize: '30px', color: COLORS.goldText });
    const w = world();
    this.add.text(GAME_W - 70, 56, `${w.coin} ${Coin.name}${w.fine ? `   (fine owed: ${w.fine})` : ''}`, { fontFamily: FONT_UI, fontSize: '20px', color: COLORS.goldText }).setOrigin(1, 0);
    this.add.text(70, 100, 'Inventory  (Enter: equip)', { fontFamily: FONT_UI, fontSize: '16px', color: COLORS.dim });
    this.ids = Object.keys(w.inv).filter((id) => w.inv[id] > 0);
    this.rows = this.ids.map((id, i) =>
      this.add.text(76, 128 + i * 28, '', { fontFamily: FONT_UI, fontSize: '19px', color: COLORS.paper }).setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { this.idx = i; this.use(); }));
    this.info = this.add.text(76, 128 + Math.max(1, this.ids.length) * 28 + 14, '', { fontFamily: FONT_UI, fontSize: '15px', color: '#b8b0c0', wordWrap: { width: 380 } });
    this.add.text(76, 440, `Companion: ${w.companion ? `${GIRL.name} (support) · trust ${trustLabel()} ${trust()}/100` : '—'}`, { fontFamily: FONT_UI, fontSize: '16px', color: COLORS.paper });

    this.add.text(500, 100, 'House standing', { fontFamily: FONT_UI, fontSize: '16px', color: COLORS.dim });
    const own = Save.data.hero?.house;
    HOUSES.forEach((h, i) => {
      const y = 130 + i * 50;
      this.add.image(520, y + 16, `sigil_${h.id}`).setDisplaySize(SIGIL_W * 0.7, SIGIL_H * 0.7);
      const v = w.standing[h.id];
      this.add.text(552, y, `${h.name}${h.id === own ? '  (yours)' : ''}`, { fontFamily: FONT_UI, fontSize: '17px', color: COLORS.paper });
      this.add.text(552, y + 20, `${standingLabel(v)}  ${v}/100`, { fontFamily: FONT_UI, fontSize: '15px', color: v >= 58 ? '#9ad890' : v < 42 ? '#e08a7a' : COLORS.dim });
      this.add.rectangle(760, y + 28, 120, 6, 0x2a2232).setOrigin(0, 0.5);
      const f = Phaser.Math.Clamp(v / 100, 0, 1);
      this.add.rectangle(760, y + 28, 120 * f, 6, Phaser.Display.Color.HexStringToColor(h.main).color).setOrigin(0, 0.5);
      this.add.rectangle(760 + 60, y + 28, 1, 10, 0xffffff, 0.5);
    });
    this.add.text(500, 440, '0-100 · everyone starts at 50 · Baylor and Sisaliss are sworn rivals', { fontFamily: FONT_UI, fontSize: '13px', color: '#7a7088' });
    this.add.text(GAME_W / 2, GAME_H - 46, 'Esc / I to close', { fontFamily: FONT_UI, fontSize: '14px', color: '#7a7088' }).setOrigin(0.5);
    this.refresh();
    Controls.clear();
    Controls.navQueue.length = 0;
  }

  private refresh() {
    const w = world();
    this.rows.forEach((r, i) => {
      const id = this.ids[i];
      const worn = id === w.weapon || id === w.armor;
      r.setText(`${i === this.idx ? '▶ ' : '  '}${itemById(id).name} ×${w.inv[id]}${worn ? '  (equipped)' : ''}`).setColor(i === this.idx ? COLORS.goldText : COLORS.paper);
    });
    const it = this.ids[this.idx] ? itemById(this.ids[this.idx]) : null;
    this.info.setText(it ? it.desc : 'Empty.');
  }

  private use() {
    const id = this.ids[this.idx];
    if (!id) return;
    const err = equip(id, (wid) => { const wp = WEAPONS.find((x) => x.id === wid); return wp ? weaponBlock(wp) : null; });
    if (err) { Sfx.deny(); this.info.setText(err); return; }
    Sfx.select();
    this.refresh();
  }

  private close() {
    Sfx.select();
    this.scene.stop();
    if (this.from) this.scene.resume(this.from);
  }

  update() {
    if (Controls.cancel() || Controls.key('KeyI')) { this.close(); return; }
    const n = Controls.nav();
    if ((n === 'up' || n === 'down') && this.ids.length) { this.idx = (this.idx + (n === 'up' ? -1 : 1) + this.ids.length) % this.ids.length; Sfx.blip(); this.refresh(); }
    if (Controls.action()) this.use();
  }
}
