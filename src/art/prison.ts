import Phaser from 'phaser';
import { paint, rng, shade } from './pixel';

/** Round 5: the cell (prison) and the bandit work camp (captivity). Original pixel art made in code. */
export function makePrison(scene: Phaser.Scene) {
  paint(scene, 'pr_cell', 320, 180, (p) => {
    const r = rng(77);
    // back wall: big stone blocks
    p.grad(0, 0, 320, 110, [[0, '#2a2632'], [1, '#3a3442']]);
    for (let y = 0; y < 110; y += 12) for (let x = (y / 12) % 2 ? -10 : 0; x < 320; x += 22) {
      const c = shade('#4a4452', (r() - 0.5) * 0.25);
      p.rect(x + 1, y + 1, 20, 10, c); p.rect(x + 1, y + 1, 20, 1, shade(c, 0.15));
    }
    // floor, seen at an angle
    p.grad(0, 110, 320, 70, [[0, '#3a3230'], [1, '#252022']]);
    for (let y = 112; y < 180; y += 9) p.rect(0, y, 320, 1, '#2a2426');
    for (let i = 0; i < 300; i++) p.px(r() * 320, 110 + r() * 70, '#4a4040');
    // straw
    for (let i = 0; i < 120; i++) { const x = 24 + r() * 70, y = 128 + r() * 26; p.rect(x, y, 3, 1, r() > 0.5 ? '#a8904a' : '#8a7438'); }
    // window with bars
    p.rect(118, 22, 28, 20, '#1a1620'); p.rect(120, 24, 24, 16, '#2a3a6a');
    for (let x = 124; x < 144; x += 6) p.rect(x, 24, 2, 16, '#4a4452');
    // loose stone (glints)
    p.rect(52, 86, 14, 8, '#5a5262'); p.rect(53, 87, 12, 1, '#6a6272'); p.rect(52, 93, 14, 1, '#1a1620');
    // corridor beyond the bars
    p.rect(204, 0, 116, 110, '#24202a');
    p.rect(286, 30, 26, 80, '#1a1418'); p.rect(288, 32, 22, 78, '#3a2a22'); p.rect(305, 70, 3, 3, '#c8a050');
    // torch bracket
    p.rect(250, 52, 3, 10, '#2a2020'); p.rect(248, 48, 7, 5, '#6a4a2a');
  });
  paint(scene, 'pr_bars', 12, 120, (p) => {
    p.rect(0, 0, 12, 4, '#2a2630'); p.rect(0, 116, 12, 4, '#2a2630');
    p.rect(4, 0, 4, 120, '#1e1a22'); p.rect(5, 0, 1, 120, '#5a5664');
  });
  paint(scene, 'pr_cot', 60, 20, (p) => {
    p.rect(0, 6, 60, 10, '#3a2a1e'); p.rect(0, 4, 60, 4, '#7a6a4a'); p.rect(2, 2, 14, 4, '#8a7a5a');
    p.rect(2, 16, 3, 4, '#2a1e16'); p.rect(55, 16, 3, 4, '#2a1e16');
  });
  paint(scene, 'pr_bucket', 12, 12, (p) => { p.rect(1, 2, 10, 10, '#4a3a2a'); p.rect(1, 2, 10, 2, '#6a5a4a'); p.rect(1, 6, 10, 1, '#2a2a2a'); });
  paint(scene, 'pr_post', 8, 40, (p) => { p.rect(1, 0, 6, 40, '#4a3420'); p.rect(2, 0, 1, 40, '#6a4a2a'); p.rect(0, 28, 8, 3, '#5a5a66'); });
  paint(scene, 'pr_logs', 44, 18, (p) => {
    for (const [x, y] of [[0, 10], [14, 10], [28, 10], [7, 2], [21, 2]]) { p.rect(x, y, 16, 8, '#6a4a2e'); p.circle(x + 15, y + 4, 4, '#a8845a'); p.circle(x + 15, y + 4, 2, '#8a6a42'); }
  });
}
