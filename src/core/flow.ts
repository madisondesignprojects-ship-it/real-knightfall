import Phaser from 'phaser';

/** Where each autosave checkpoint resumes. */
export const ROUTES: Record<string, [string, object?]> = {
  ch1_bedroom_morning: ['Bedroom', { phase: 'morning' }],
  ch1_kitchen_morning: ['Kitchen', { phase: 'morning' }],
  ch1_street_morning: ['Street', { phase: 'morning' }],
  ch1_clock: ['Clock'],
  ch1_street_afternoon: ['Street', { phase: 'afternoon' }],
  ch1_kitchen_after: ['Kitchen', { phase: 'after' }],
  ch1_bedroom_after: ['Bedroom', { phase: 'after' }],
  ch1_book: ['BookOpen'],
  ch2_hole: ['Hole'],
  ch2_hollow: ['Hollow'],
  ch2_creation: ['Creation'],
  ch2_bookfall: ['BookFall'],
  ch2_done: ['Battle', { kind: 'field' }],
  ch3_homeland: ['Homeland', { at: 'village' }],
  ch4_capital: ['Capital'],
};

export function resume(scene: Phaser.Scene, checkpoint: string) {
  const [key, data] = ROUTES[checkpoint] ?? ROUTES.ch1_bedroom_morning;
  scene.scene.start(key, data);
}
