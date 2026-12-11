import Phaser from 'phaser';
import { Music } from '../../core/audiofiles';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { COLORS, FONT_TITLE, FONT_UI, GAME_H, GAME_W } from '../../core/constants';
import { HOUSES, houseById, type HouseId } from '../../core/houses';
import { Save, type Hero } from '../../core/save';
import { EYE_COLORS, EYE_STYLES, FRAME, HAIR_COLORS, HAIR_STYLES } from '../../art/characters';
import { heroTexture } from '../../art/hero';
import { dust, grade } from '../../fx/hd2d';
import { UIScene } from '../../systems/ui';
import { SIGIL_H, SIGIL_W } from '../../art/sigils';

type RowId = 'body' | 'hair' | 'hairColor' | 'eyes' | 'eyeColor' | 'house' | 'name' | 'done';
const ROWS: { id: RowId; label: string }[] = [
  { id: 'body', label: 'Body' },
  { id: 'hair', label: 'Hairstyle' },
  { id: 'hairColor', label: 'Hair colour' },
  { id: 'eyes', label: 'Eyes' },
  { id: 'eyeColor', label: 'Eye colour' },
  { id: 'house', label: 'House' },
  { id: 'name', label: 'Name' },
  { id: 'done', label: '' },
];

/** Chapter 2, beat 3: body, hair + colour, eyes + colour, one of six houses, then a name. */
export class CreationScene extends Phaser.Scene {
  private hero: Omit<Hero, 'house'> & { house: HouseId | null } = { body: 'boy', hair: 0, hairColor: 1, eyes: 0, eyeColor: 0, house: null, name: '' };
  private row = 0;
  private values: Phaser.GameObjects.Text[] = [];
  private labels: Phaser.GameObjects.Text[] = [];
  private swatches: Phaser.GameObjects.Rectangle[] = [];
  private cursor!: Phaser.GameObjects.Rectangle;
  private preview!: Phaser.GameObjects.Sprite;
  private banner!: Phaser.GameObjects.Image;
  private bannerGlow!: Phaser.GameObjects.Image;
  private motto!: Phaser.GameObjects.Text;
  private rail: Phaser.GameObjects.Image[] = [];
  private bigSigil!: Phaser.GameObjects.Image;
  private bigGlow!: Phaser.GameObjects.Image;
  private railHint!: Phaser.GameObjects.Text;
  private doneBtn!: Phaser.GameObjects.Text;
  private texN = 0;
  private texKey = '';
  private input$!: HTMLInputElement;
  private typing = false;
  private leaving = false;

  constructor() {
    super('Creation');
  }

  create() {
    Music.area('book');
    this.leaving = false;
    this.row = 0;
    const ui = UIScene.get(this);
    ui.touchEnabled = false;
    ui.setTouchVisible(false);
    this.cameras.main.setBackgroundColor('#07050a');

    // the hole, seen from inside the light
    this.add.image(0, 0, 'hole_bg').setOrigin(0).setScale(3).setAlpha(0.55);
    this.add.rectangle(0, 0, GAME_W, GAME_H, 0x07050a, 0.45).setOrigin(0);
    this.bannerGlow = this.add.image(90, 270, 'glow').setScale(2.6, 3.6).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.banner = this.add.image(90, 270, 'banner_baylor').setDisplaySize(120, 240).setAlpha(0);
    // the big illustrated sigil, and a rail with all six so every house can be seen at once
    this.bigGlow = this.add.image(410, 262, 'glow').setScale(3.4, 3.8).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD);
    this.bigSigil = this.add.image(410, 262, 'sigil_baylor').setDisplaySize(SIGIL_W * 4.2, SIGIL_H * 4.2).setAlpha(0);
    this.rail = HOUSES.map((h, i) =>
      this.add.image(66 + i * 74, 62, `sigil_${h.id}`).setDisplaySize(SIGIL_W * 1.15, SIGIL_H * 1.15).setAlpha(0.55)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => { this.row = ROWS.findIndex((r) => r.id === 'house'); this.hero.house = h.id; Sfx.select(); this.showBanner(); this.rebuild(); this.refresh(); }));
    this.railHint = this.add.text(250, 108, 'Choose the house you most identify with', { fontFamily: FONT_UI, fontSize: '15px', color: '#c8b898' }).setOrigin(0.5);
    this.add.image(250, 0, 'shaft').setOrigin(0.5, 0).setScale(3, 3).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.add.image(250, 500, 'glow').setScale(2.6, 0.6).setTint(0xfff0c8).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD);
    dust(this, 160, 0, 180, 520, 0xfff0d0, 3);
    this.preview = this.add.sprite(250, 500, '__DEFAULT').setOrigin(0.5, 1).setScale(8);

    // panel
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.9).fillRoundedRect(520, 30, 410, 480, 12);
    g.lineStyle(3, COLORS.gold, 1).strokeRoundedRect(520, 30, 410, 480, 12);
    this.add.text(725, 66, 'Write your story', { fontFamily: FONT_TITLE, fontSize: '30px', color: '#f0dca8' }).setOrigin(0.5);
    this.cursor = this.add.rectangle(536, 0, 378, 40, 0xd9b45a, 0.16).setOrigin(0, 0.5).setStrokeStyle(2, 0xd9b45a, 0.8);

    ROWS.forEach((r, i) => {
      const y = this.rowY(i);
      if (r.id === 'done') {
        this.doneBtn = this.add.text(725, y, 'Write my story', { fontFamily: FONT_TITLE, fontSize: '26px', color: '#f0dca8', backgroundColor: '#3a2a18', padding: { x: 22, y: 8 } })
          .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', () => { this.row = i; this.activate(); });
        this.labels.push(this.doneBtn);
        this.values.push(this.doneBtn);
        return;
      }
      this.labels.push(this.add.text(552, y, r.label, { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.dim }).setOrigin(0, 0.5).setInteractive().on('pointerdown', () => { this.row = i; this.refresh(); if (r.id === 'name') this.activate(); }));
      const left = this.add.text(700, y, '◀', { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.goldText }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      const right = this.add.text(900, y, '▶', { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.goldText }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      left.on('pointerdown', () => { this.row = i; this.change(-1); });
      right.on('pointerdown', () => { this.row = i; this.change(1); });
      if (r.id === 'name') { left.setVisible(false); right.setVisible(false); }
      const v = this.add.text(800, y, '', { fontFamily: FONT_UI, fontSize: '22px', color: COLORS.paper }).setOrigin(0.5).setInteractive().on('pointerdown', () => { this.row = i; this.refresh(); if (r.id === 'name') this.activate(); });
      this.values.push(v);
      if (r.id === 'hairColor' || r.id === 'eyeColor') this.swatches[i] = this.add.rectangle(800, y, 60, 22, 0xffffff).setStrokeStyle(2, 0x1a1220);
    });
    this.motto = this.add.text(725, this.rowY(5) + 26, '', { fontFamily: FONT_TITLE, fontSize: '15px', color: '#b8a888', fontStyle: 'italic' }).setOrigin(0.5);
    this.add.text(725, 530, Controls.isTouch ? 'tap ◀ ▶ to change' : '↑ ↓ choose   ← → change   Enter select', { fontFamily: FONT_UI, fontSize: '16px', color: '#7a7088' }).setOrigin(0.5, 1);

    this.input$ = document.getElementById('name-input') as HTMLInputElement;
    const onInput = () => {
      this.hero.name = this.input$.value.replace(/[^\p{L}\p{N} '\-]/gu, '').slice(0, 16);
      this.refresh();
    };
    const onKey = (e: KeyboardEvent) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); this.input$.blur(); if (e.key === 'Enter' && this.hero.name.trim()) this.row = ROWS.length - 1; } };
    const onBlur = () => { this.typing = false; this.hero.name = this.hero.name.trim(); Controls.clear(); this.refresh(); };
    this.input$.addEventListener('input', onInput);
    this.input$.addEventListener('keydown', onKey);
    this.input$.addEventListener('blur', onBlur);
    this.events.once('shutdown', () => {
      this.input$.removeEventListener('input', onInput);
      this.input$.removeEventListener('keydown', onKey);
      this.input$.removeEventListener('blur', onBlur);
      this.input$.blur();
      ui.touchEnabled = true;
      ui.setTouchVisible(true);
    });

    grade(this, 'hole', { tilt: 0, bloom: 0.3, vignette: 0.4 });
    this.cameras.main.fadeIn(1200, 0, 0, 0);
    this.rebuild();
    this.refresh();
    Controls.clear();
    Controls.navQueue.length = 0;
    // the preview slowly turns so you can see every side
    const turns = [FRAME.down, FRAME.side, FRAME.up, FRAME.side];
    let t = 0;
    this.time.addEvent({ delay: 1600, loop: true, callback: () => {
      t = (t + 1) % 4;
      this.preview.setFrame(turns[t]).setFlipX(t === 3);
    } });
  }

  private rowY(i: number) {
    return 118 + i * 46 + (i >= 6 ? 22 : 0) + (i >= 7 ? 6 : 0);
  }

  private rebuild() {
    const old = this.texKey;
    this.texKey = `hero_prev_${++this.texN}`;
    // before a house is chosen the tunic is plain and undyed
    heroTexture(this, this.hero as Hero, this.texKey);
    const f = Number(this.preview.frame.name) || 0;
    this.preview.setTexture(this.texKey, f);
    if (old) {
      this.textures.remove(old);
      ['down', 'up', 'side'].forEach((d) => this.anims.remove(`${old}_${d}`));
    }
  }

  private change(dir: number) {
    const id = ROWS[this.row].id;
    const h = this.hero;
    const wrap = (v: number, n: number) => (v + dir + n) % n;
    switch (id) {
      case 'body': h.body = h.body === 'boy' ? 'girl' : 'boy'; break;
      case 'hair': h.hair = wrap(h.hair, HAIR_STYLES.length); break;
      case 'hairColor': h.hairColor = wrap(h.hairColor, HAIR_COLORS.length); break;
      case 'eyes': h.eyes = wrap(h.eyes, EYE_STYLES.length); break;
      case 'eyeColor': h.eyeColor = wrap(h.eyeColor, EYE_COLORS.length); break;
      case 'house': {
        const i = h.house ? HOUSES.findIndex((x) => x.id === h.house) : dir > 0 ? -1 : 0;
        h.house = HOUSES[(i + dir + HOUSES.length) % HOUSES.length].id;
        this.showBanner();
        break;
      }
      default: return;
    }
    Sfx.select();
    this.rebuild();
    this.refresh();
  }

  private showBanner() {
    const house = houseById(this.hero.house!);
    this.banner.setTexture(`banner_${house.id}`).setDisplaySize(120, 240);
    this.banner.setAlpha(0);
    this.tweens.add({ targets: this.banner, alpha: 0.95, duration: 350 });
    this.bannerGlow.setTint(house.glow);
    this.tweens.add({ targets: this.bannerGlow, alpha: 0.3, duration: 350 });
    this.bigSigil.setTexture(`sigil_${house.id}`).setAlpha(0).setScale(this.bigSigil.scaleX * 0.9);
    this.bigSigil.setDisplaySize(SIGIL_W * 4.2, SIGIL_H * 4.2);
    this.tweens.add({ targets: this.bigSigil, alpha: 1, scale: this.bigSigil.scaleX, duration: 380, ease: 'Back.easeOut' });
    this.bigGlow.setTint(house.glow);
    this.tweens.add({ targets: this.bigGlow, alpha: 0.4, duration: 350 });
    this.railHint.setVisible(false);
    HOUSES.forEach((h, i) => {
      const on = h.id === house.id;
      this.rail[i].setAlpha(on ? 1 : 0.5).setDisplaySize(SIGIL_W * (on ? 1.4 : 1.15), SIGIL_H * (on ? 1.4 : 1.15)).setDepth(on ? 2 : 0);
    });
    Sfx.shimmer();
  }

  private refresh() {
    const h = this.hero;
    const house = h.house ? houseById(h.house) : null;
    const vals: Record<RowId, string> = {
      body: h.body === 'boy' ? 'Boy' : 'Girl',
      hair: HAIR_STYLES[h.hair],
      hairColor: '',
      eyes: EYE_STYLES[h.eyes],
      eyeColor: '',
      house: house ? house.name.replace('House of the ', '').replace('House ', '') : 'Choose…',
      name: this.typing ? `${h.name}|` : h.name || (Controls.isTouch ? 'tap to write' : 'Enter to write'),
      done: '',
    };
    ROWS.forEach((r, i) => {
      if (r.id === 'done') return;
      this.values[i].setText(vals[r.id]);
      this.values[i].setColor(r.id === 'house' && !house ? '#c88a6a' : r.id === 'name' && !h.name && !this.typing ? '#7a7088' : COLORS.paper);
      this.labels[i].setColor(i === this.row ? COLORS.goldText : COLORS.dim);
    });
    this.swatches[2]?.setFillStyle(Phaser.Display.Color.HexStringToColor(HAIR_COLORS[h.hairColor]).color);
    this.swatches[4]?.setFillStyle(Phaser.Display.Color.HexStringToColor(EYE_COLORS[h.eyeColor]).color);
    this.motto.setText(house ? `“${house.motto}”` : '');
    const ready = !!house && !!h.name.trim();
    this.doneBtn.setAlpha(ready ? 1 : 0.45);
    this.cursor.setY(this.rowY(this.row)).setVisible(ROWS[this.row].id !== 'done');
    this.doneBtn.setBackgroundColor(this.row === ROWS.length - 1 ? '#6a4a20' : '#3a2a18');
  }

  private activate() {
    const id = ROWS[this.row].id;
    if (id === 'name') {
      this.typing = true;
      this.input$.value = this.hero.name;
      this.input$.focus();
      Sfx.select();
      this.refresh();
      return;
    }
    if (id === 'done') {
      const h = this.hero;
      if (!h.house) { Sfx.deny(); this.row = 5; this.refresh(); this.shake(5); return; }
      if (!h.name.trim()) { Sfx.deny(); this.row = 6; this.refresh(); this.shake(6); return; }
      void this.finish();
      return;
    }
    this.change(1);
  }

  private shake(i: number) {
    const t = this.values[i];
    this.tweens.add({ targets: t, x: t.x + 6, duration: 50, yoyo: true, repeat: 3 });
  }

  private async finish() {
    if (this.leaving) return;
    this.leaving = true;
    const hero = { ...this.hero, name: this.hero.name.trim() } as Hero;
    Save.setHero(hero);
    heroTexture(this, hero, 'hero');
    Sfx.chime();
    Save.checkpoint('ch2_bookfall');
    this.cameras.main.fadeOut(1200, 0, 0, 0);
    this.time.delayedCall(1250, () => this.scene.start('BookFall'));
  }

  update() {
    if (this.typing || this.leaving) return;
    const n = Controls.nav();
    if (n === 'up' || n === 'down') {
      this.row = (this.row + (n === 'up' ? -1 : 1) + ROWS.length) % ROWS.length;
      Sfx.select();
      this.refresh();
    } else if (n === 'left' || n === 'right') {
      this.change(n === 'left' ? -1 : 1);
    }
    if (Controls.action()) this.activate();
  }
}
