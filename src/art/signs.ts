import Phaser from 'phaser';

/** Round 10: building types, each with a hanging sign and a pictogram so you can tell the shops apart. */
export type BuildingType = 'home' | 'blacksmith' | 'alchemist' | 'inn' | 'store' | 'temple' | 'guard' | 'stable' | 'bowyer' | 'tailor' | 'curio';
const ICON: Record<BuildingType, string[]> = {
  // 9x7 pixel pictograms: a = main colour, b = second colour
  blacksmith: ['.aaa.....', 'aaaab....', '.aaa.b...', '......b..', 'bbbbbbb..', '..bbb....', '.bbbbb...'],
  alchemist: ['...b.....', '...b.....', '..aaa....', '.aaaaa...', 'aaaaaaa..', 'aaaaaaa..', '.aaaaa...'],
  inn: ['bbbbb....', 'aaaaa.a..', 'aaaaa..a.', 'aaaaa..a.', 'aaaaa.a..', 'aaaaa....', '.aaa.....'],
  store: ['..aaa....', '.a...a...', 'a..b..a..', 'a.bbb.a..', 'a..b..a..', '.a...a...', '..aaa....'],
  temple: ['....a....', '...aaa...', 'aaaaaaaaa', '...aaa...', '..a.a.a..', '.a..a..a.', '....a....'],
  guard: ['aaaaaaa..', 'abbbbba..', 'abbabba..', 'abaaaba..', 'abbabba..', '.abbba...', '..aaa....'],
  stable: ['.aaaaa...', 'aa...aa..', 'a.....a..', 'a.....a..', 'a.....a..', 'b.....b..', '.........'],
  bowyer: ['.a.......', 'a.a....b.', 'a..a..b..', 'a...ab...', 'a..ba....', 'a.b..a...', '.a.....a.'],
  tailor: ['..aaaaa..', '.aaaaaaa.', 'aa.aaa.aa', 'aa.aaa.aa', '...aaa...', '...aaa...', '..aa.aa..'],
  curio: ['....a....', '...aba...', '..abbba..', '.abbbbba.', '..abbba..', '...aba...', '....a....'],
  home: ['....a....', '...aaa...', '..aaaaa..', '.aaaaaaa.', '..abbba..', '..abbba..', '..abbba..'],
};
const COL: Record<BuildingType, [number, number]> = {
  blacksmith: [0xb8c0cc, 0x6a7080], alchemist: [0x7ad08a, 0xd8d0c0], inn: [0xe8b040, 0xfff0d0], store: [0xf0c95a, 0xa87a2a],
  temple: [0xfff0b0, 0xfff0b0], bowyer: [0xc89a5a, 0xe8e0d0], tailor: [0xc85a8a, 0xf0d0e0], curio: [0xb08aff, 0x5a3aa8], guard: [0xc0c8d0, 0xa83a2a], stable: [0xa0a8b0, 0x8a6a3a], home: [0xd8a070, 0x6a3a22],
};
export const BUILDING_NAME: Record<BuildingType, string> = { bowyer: 'Bowyer', tailor: 'Tailor', curio: 'Curiosities', home: 'Home', blacksmith: 'Blacksmith', alchemist: 'Alchemist', inn: 'Inn', store: 'General Store', temple: 'Temple', guard: 'Guard House', stable: 'Stable' };

/** Hang a sign from a bracket at (x, y) (the bracket's wall end). */
export function hangSign(scene: Phaser.Scene, x: number, y: number, type: BuildingType, depth = 103) {
  const g = scene.add.graphics({ x, y }).setDepth(depth);
  const ox = x, oy = y;
  x = 0; y = 0;
  g.fillStyle(0x2a1a12, 1).fillRect(x, y, 10, 1).fillRect(x + 2, y + 1, 1, 2).fillRect(x + 8, y + 1, 1, 2);
  g.fillStyle(0x5a3a22, 1).fillRect(x, y + 3, 11, 9);
  g.fillStyle(0x7a5232, 1).fillRect(x + 1, y + 4, 9, 7);
  const [a, b] = COL[type];
  ICON[type].forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.' && i < 9) g.fillStyle(c === 'a' ? a : b, 1).fillRect(x + 1 + i, y + 4 + j, 1, 1); }));
  // a gentle sway
  scene.tweens.add({ targets: g, angle: { from: -1.5, to: 1.5 }, duration: 1800 + (ox % 7) * 100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  void oy;
  return g;
}
