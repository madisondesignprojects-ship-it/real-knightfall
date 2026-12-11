import Phaser from 'phaser';
import { FONT_UI } from '../core/constants';
import { houseById } from '../core/houses';
import type { StandingChange } from './world';
import { standingLabel, world } from './world';
import { UIScene } from './ui';

/**
 * Round 6: standing-change notices. One panel per house, stacked vertically under the HUD
 * (never overlapping), each in that house's colours with its sigil, an arrow and the new label,
 * so a choice that pleases one house and angers another reads at a glance.
 */
const live: Phaser.GameObjects.Container[] = [];
const ROW = 40, TOP = 66;

function restack(ui: Phaser.Scene) {
  live.forEach((c, i) => ui.tweens.add({ targets: c, y: TOP + i * ROW, duration: 180, ease: 'Quad.out' }));
}

export function notifyStanding(scene: Phaser.Scene, changes: StandingChange[], reason?: string) {
  const ui = UIScene.get(scene) as unknown as Phaser.Scene;
  const w = world();
  changes.filter((c) => c.delta).forEach((c, k) => {
    const h = houseById(c.house);
    const main = Phaser.Display.Color.HexStringToColor(h.main).color;
    const trim = Phaser.Display.Color.HexStringToColor(h.trim).color;
    const up = c.delta > 0;
    const W = 330, H = 34;
    const bg = ui.add.graphics();
    bg.fillStyle(0x0e0b14, 0.85).fillRoundedRect(-W, 0, W, H, 7);
    bg.fillStyle(main, 0.95).fillRoundedRect(-W, 0, 40, H, { tl: 7, bl: 7, tr: 0, br: 0 });
    bg.lineStyle(2, trim, 1).strokeRoundedRect(-W, 0, W, H, 7);
    bg.fillStyle(up ? 0x8ae08a : 0xf07a6a, 1).fillRect(-6, 4, 3, H - 8);
    const sig = ui.add.image(-W + 20, H / 2, `sigil_${h.id}`).setDisplaySize(26, 26);
    const label = `${h.name}  ${up ? '▲ +' : '▼ '}${c.delta}  · ${standingLabel(w.standing[c.house])} ${w.standing[c.house]}`;
    const t = ui.add.text(-W + 48, H / 2, label, { fontFamily: FONT_UI, fontSize: '16px', color: up ? '#d8f4d0' : '#ffd2c8' }).setOrigin(0, 0.5);
    const items: Phaser.GameObjects.GameObject[] = [bg, sig, t];
    if (reason && k === 0) {
      const r = ui.add.text(-W, H + 2, reason, { fontFamily: FONT_UI, fontSize: '13px', color: '#c8c0d8', stroke: '#0e0b14', strokeThickness: 4 }).setOrigin(0, 0);
      items.push(r);
    }
    const box = ui.add.container(Math.round(944 + 40), TOP + live.length * ROW, items).setDepth(30).setAlpha(0);
    live.push(box);
    ui.tweens.add({ targets: box, x: 944, alpha: 1, duration: 260, delay: k * 120, ease: 'Back.out' });
    ui.time.delayedCall(3600 + k * 250, () => {
      ui.tweens.add({ targets: box, alpha: 0, x: 984, duration: 300, onComplete: () => { const i = live.indexOf(box); if (i >= 0) live.splice(i, 1); box.destroy(); restack(ui); } });
    });
  });
}
