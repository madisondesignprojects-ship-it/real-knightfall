import Phaser from 'phaser';
import { Controls } from '../core/controls';
import { Sfx } from '../core/audio';
import { ZOOM } from '../core/constants';
import { FRAME } from '../art/characters';
import { UIScene } from './ui';
import { openOverlay } from '../core/codex';

export interface Interactable {
  x: number;
  y: number;
  r: number;
  hintY?: number;
  enabled?: () => boolean;
  /** Round 10: wins ties against nearby things (e.g. a companion standing by a sign). */
  priority?: number;
  use: () => Promise<void> | void;
}

export interface Exit {
  rect: Phaser.Geom.Rectangle;
  enabled?: () => boolean;
  enter: () => Promise<void> | void;
}

/**
 * Base for walkable scenes: 3/4-view movement with simple box collision,
 * y-sorted depth, interaction bubbles, exits and async story helpers.
 */
export abstract class RoomScene extends Phaser.Scene {
  player!: Phaser.GameObjects.Sprite;
  playerShadow!: Phaser.GameObjects.Image;
  charKey = 'boy';
  walls: Phaser.Geom.Rectangle[] = [];
  things: Interactable[] = [];
  exits: Exit[] = [];
  busy = false;
  speed = 62;
  facing: 'down' | 'up' | 'left' | 'right' = 'down';
  private hint!: Phaser.GameObjects.Image;
  private stepT = 0;
  private current: Interactable | null = null;
  bounds = new Phaser.Geom.Rectangle(0, 0, 320, 180);
  /** Full size of the room art; small rooms are centred like a diorama. */
  world = { w: 320, h: 180 };
  /** Optional elliptical floor (the hole in Chapter 2). */
  floor?: { cx: number; cy: number; rx: number; ry: number };
  movedDistance = 0;
  /** Round 5 angled views: the player shrinks a little as they walk away from the camera. */
  depthScale?: { y0: number; y1: number; s0: number; s1: number };

  get ui() {
    return UIScene.get(this);
  }

  /** Call from create() once the room art is in place. */
  setupPlayer(x: number, y: number, key = 'boy', face: RoomScene['facing'] = 'down') {
    this.ui.reset();
    this.charKey = key;
    this.walls = [];
    this.things = [];
    this.exits = [];
    this.busy = false;
    this.movedDistance = 0;
    Controls.cancel();
    this.playerShadow = this.add.image(x, y, 'foot_shadow').setOrigin(0.5, 0.5);
    this.player = this.add.sprite(x, y, key, FRAME.down).setOrigin(0.5, 1);
    this.face(face);
    this.hint = this.add.image(0, 0, Controls.isTouch ? 'hint_tap' : 'hint').setOrigin(0.5, 1).setDepth(8000).setVisible(false);
    this.tweens.add({ targets: this.hint, scale: 1.08, duration: 500, yoyo: true, repeat: -1 });
    const cam = this.cameras.main;
    cam.setZoom(ZOOM);
    cam.setRoundPixels(true);
    cam.removeBounds();
    cam.stopFollow();
    if (this.world.w <= 320 && this.world.h <= 180) {
      cam.centerOn(this.world.w / 2, this.world.h / 2);
    } else {
      cam.setBounds(0, 0, this.world.w, this.world.h);
      cam.startFollow(this.player, true, 0.12, 0.12, 0, 12);
    }
  }

  /** Round 13: scenes with travel open the world map here (M key or the pause menu's Map). */
  openMap?(): Promise<void> | void;

  /** Pause menu (Resume / Journal / Codex / Title). Ignored during cutscenes and dialogue. */
  openPause() {
    if (this.busy || this.ui.talking || !this.scene.isActive()) return;
    Sfx.select();
    openOverlay(this, 'Pause');
  }

  face(d: RoomScene['facing']) {
    this.facing = d;
    this.player.anims.stop();
    const f = d === 'down' ? FRAME.down : d === 'up' ? FRAME.up : FRAME.side;
    this.player.setFrame(f);
    this.player.setFlipX(d === 'left');
  }

  wall(x: number, y: number, w: number, h: number) {
    this.walls.push(new Phaser.Geom.Rectangle(x, y, w, h));
  }

  private blocked(x: number, y: number) {
    const feet = new Phaser.Geom.Rectangle(x - 4, y - 3, 8, 3);
    if (this.floor) {
      const f = this.floor;
      if (((x - f.cx) / f.rx) ** 2 + ((y - f.cy) / f.ry) ** 2 > 1) return true;
    }
    if (feet.left < this.bounds.left || feet.right > this.bounds.right || feet.top < this.bounds.top || feet.bottom > this.bounds.bottom) return true;
    return this.walls.some((w) => Phaser.Geom.Rectangle.Overlaps(w, feet));
  }

  private stepAxis(axis: 'x' | 'y', d: number) {
    const n = Math.ceil(Math.abs(d) / 0.5);
    for (let i = 0; i < n; i++) {
      const step = d / n;
      const x = this.player.x + (axis === 'x' ? step : 0);
      const y = this.player.y + (axis === 'y' ? step : 0);
      if (this.blocked(x, y)) return;
      this.player.x = x;
      this.player.y = y;
    }
  }

  update(_t: number, dtMs: number) {
    if (this.depthScale && this.player) { const d = this.depthScale; const k = Phaser.Math.Clamp((this.player.y - d.y0) / (d.y1 - d.y0), 0, 1); this.player.setScale(d.s0 + (d.s1 - d.s0) * k); }
    const dt = Math.min(dtMs, 50) / 1000;
    this.playerShadow.setPosition(this.player.x, this.player.y - 0.5).setDepth(this.player.y - 0.5);
    this.player.setDepth(this.player.y);
    if (this.busy || this.ui.talking) {
      Controls.key('KeyP'); Controls.key('KeyM');
      this.hint.setVisible(false);
      if (!this.player.anims.isPlaying || this.busy) this.player.anims.stop();
      return;
    }
    if (Controls.cancel() || Controls.key('KeyP')) { this.openPause(); return; }
    if (Controls.key('KeyM') && this.openMap) { const m = this.openMap.bind(this); this.run(() => m()); return; }
    let vx = Controls.x, vy = Controls.y;
    const len = Math.hypot(vx, vy);
    if (len > 1) { vx /= len; vy /= len; }
    if (len > 0.05) {
      const nx = this.player.x + vx * this.speed * dt;
      const ny = this.player.y + vy * this.speed * dt;
      const ox = this.player.x, oy = this.player.y;
      // slide along walls: move each axis in small sub-steps so we stop flush
      this.stepAxis('x', nx - ox);
      this.stepAxis('y', ny - oy);
      this.movedDistance += Math.hypot(this.player.x - ox, this.player.y - oy);
      const dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 'right' : 'left') : vy > 0 ? 'down' : 'up';
      this.facing = dir;
      const anim = `${this.charKey}_${dir === 'left' || dir === 'right' ? 'side' : dir}`;
      if (this.player.anims.currentAnim?.key !== anim || !this.player.anims.isPlaying) this.player.play(anim);
      this.player.setFlipX(dir === 'left');
      this.stepT -= dt;
      if (this.stepT <= 0) { Sfx.step(); this.stepT = 0.3; }
      this.onMove?.();
    } else if (this.player.anims.isPlaying) {
      this.face(this.facing);
    }

    // exits
    for (const e of this.exits) {
      if ((e.enabled?.() ?? true) && e.rect.contains(this.player.x, this.player.y)) {
        this.run(e.enter);
        return;
      }
    }

    // nearest interactable
    let best: Interactable | null = null, bestD = Infinity;
    for (const it of this.things) {
      if (!(it.enabled?.() ?? true)) continue;
      const d0 = Phaser.Math.Distance.Between(this.player.x, this.player.y, it.x, it.y);
      const d = d0 - (it.priority ?? 0);
      if (d0 < it.r && d < bestD) { best = it; bestD = d; }
    }
    this.current = best;
    if (best) {
      this.hint.setVisible(true).setPosition(best.x, (best.hintY ?? best.y - 20) + Math.sin(_t / 200));
      if (Controls.action()) this.run(best.use);
    } else {
      this.hint.setVisible(false);
      Controls.action();
    }
  }

  onMove?(): void;

  async run(fn: () => Promise<void> | void) {
    this.busy = true;
    this.hint.setVisible(false);
    try {
      await fn();
    } finally {
      if (this.scene.isActive()) this.busy = false;
      Controls.clear();
    }
  }

  wait(ms: number) {
    return new Promise<void>((r) => this.time.delayedCall(ms, r));
  }

  tween(cfg: Phaser.Types.Tweens.TweenBuilderConfig) {
    return new Promise<void>((r) => this.tweens.add({ ...cfg, onComplete: () => r() }));
  }

  /** Walk the player to a point with the walk animation (cutscene helper). */
  async walkTo(x: number, y: number, speed = this.speed) {
    const dx = x - this.player.x, dy = y - this.player.y;
    const d = Math.hypot(dx, dy);
    if (d < 1) return;
    const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    this.player.play(`${this.charKey}_${dir === 'left' || dir === 'right' ? 'side' : dir}`);
    this.player.setFlipX(dir === 'left');
    await this.tween({ targets: this.player, x, y, duration: (d / speed) * 1000 });
    this.face(dir);
  }

  say(lines: string | string[], speaker?: string) {
    return this.ui.say(lines, speaker);
  }

  async goto(key: string, data?: object, ms = 600) {
    this.ui.reset();
    this.busy = true;
    this.ui.clearObjective();
    this.cameras.main.fadeOut(ms, 0, 0, 0);
    await this.wait(ms + 50);
    this.scene.start(key, data);
  }
}
