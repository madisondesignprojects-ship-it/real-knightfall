import Phaser from 'phaser';
import type { RoomScene } from './room';

/**
 * Round 7 direction aid: a small gold chevron bobbing over the current goal, plus a faint arrow
 * beside the player that points toward it when it is far away or off screen.
 */
export class Guide {
  private mark: Phaser.GameObjects.Image;
  private arrow: Phaser.GameObjects.Image;
  private target: { x: number; y: number } | null = null;

  constructor(private s: RoomScene) {
    this.mark = s.add.image(0, 0, 'goal_mark').setOrigin(0.5, 1).setDepth(9500).setVisible(false);
    this.arrow = s.add.image(0, 0, 'guide_arrow').setDepth(9500).setAlpha(0.8).setVisible(false);
  }

  set(x: number, y: number, objective?: string) {
    this.target = { x, y };
    if (objective) this.s.ui.objective(objective);
  }

  clear() {
    this.target = null;
    this.mark.setVisible(false);
    this.arrow.setVisible(false);
  }

  update(t: number) {
    const p = this.s.player;
    if (!this.target || !p) { this.mark.setVisible(false); this.arrow.setVisible(false); return; }
    const { x, y } = this.target;
    this.mark.setVisible(true).setPosition(x, y + Math.sin(t / 260) * 2);
    const d = Phaser.Math.Distance.Between(p.x, p.y - 8, x, y);
    const view = this.s.cameras.main.worldView;
    const off = !view.contains(x, y);
    const show = !this.s.busy && (d > 90 || off);
    this.arrow.setVisible(show);
    if (show) {
      const a = Math.atan2(y - (p.y - 8), x - p.x);
      this.arrow.setPosition(p.x + Math.cos(a) * 15, p.y - 9 + Math.sin(a) * 11).setRotation(a);
      this.arrow.setAlpha(0.55 + Math.sin(t / 220) * 0.25);
    }
  }
}
