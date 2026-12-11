import Phaser from 'phaser';
import { paint, shade } from './pixel';

/**
 * A simple side-view horse, 32x26, two walk frames per coat colour. Build placeholder
 * (the scripts list horses but describe no look). Frame 0-1 brown, 2-3 black, 4-5 grey.
 */
export const HORSE_COATS = [
  { name: 'Bay', body: '#8a5230', dark: '#4a2a18', mane: '#2a1a10' },
  { name: 'Black', body: '#2e2a30', dark: '#1a171c', mane: '#0e0c10' },
  { name: 'Grey', body: '#b8b8bc', dark: '#7a7a80', mane: '#5a5a60' },
];

export function makeHorse(scene: Phaser.Scene) {
  const FW = 32, FH = 26;
  paint(scene, 'horse', FW * 6, FH, (p) => {
    HORSE_COATS.forEach((c, ci) => {
      for (let step = 0; step < 2; step++) {
        const ox = (ci * 2 + step) * FW;
        const B = c.body, D = c.dark, M = c.mane;
        // legs
        const legA = step ? 1 : 0, legB = step ? -1 : 1;
        const leg = (x: number, off: number, col: string) => { p.rect(ox + x + off, 17, 2, 8, col); p.rect(ox + x + off - 0, 24, 3, 1, '#1a1220'); };
        leg(8, legA, D); leg(13, legB, D);
        leg(20, legB, B); leg(25, legA, B);
        // body
        p.rect(ox + 6, 9, 22, 9, B);
        p.rect(ox + 6, 9, 22, 2, shade(B, 0.15));
        p.rect(ox + 7, 16, 20, 2, D);
        // chest and neck
        p.rect(ox + 23, 5, 4, 8, B);
        p.rect(ox + 26, 3, 4, 5, B);
        // head, muzzle
        p.rect(ox + 26, 2, 6, 4, B);
        p.rect(ox + 30, 4, 2, 3, shade(B, -0.2));
        p.px(ox + 29, 3, '#0e0c10');
        // ears
        p.rect(ox + 26, 0, 1, 2, B); p.rect(ox + 28, 0, 1, 2, B);
        // mane and tail
        for (let i = 0; i < 6; i++) p.rect(ox + 22, 3 + i, 2, 1, M);
        p.rect(ox + 2, 8, 4, 3, M); p.rect(ox + 1, 10 + step, 3, 7, M);
        // saddle and blanket
        p.rect(ox + 13, 8, 8, 2, '#7a2a2a'); p.rect(ox + 14, 6, 6, 2, '#5a3a22');
        // outline (top and bottom edges only, light touch)
        p.rect(ox + 6, 18, 22, 1, '#1a1220');
      }
    });
  });
  // Round 5 fix: register the six frames (before, the whole sheet was drawn as one image)
  const tex = scene.textures.get('horse');
  for (let i = 0; i < 6; i++) tex.add(i, 0, i * FW, 0, FW, FH);
}
