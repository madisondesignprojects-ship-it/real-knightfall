import Phaser from 'phaser';
import { Sfx } from '../../core/audio';
import { Controls } from '../../core/controls';
import { Save } from '../../core/save';
import { FONT_TITLE, GAME_H, GAME_W } from '../../core/constants';
import type { RoomScene } from '../../systems/room';

/** "How will they write your story?" — held as the title moment of the game. */
export async function titlePrompt(scene: RoomScene) {
  const ui = scene.ui;
  const bg = ui.add.rectangle(0, 0, GAME_W, GAME_H, 0x000000, 1).setOrigin(0).setDepth(30);
  const glow = ui.add.image(GAME_W / 2, GAME_H / 2, 'glow').setScale(6, 1.6).setTint(0xffd890).setAlpha(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(31);
  const line = ui.add.text(GAME_W / 2, GAME_H / 2, 'How will they write your story?', { fontFamily: FONT_TITLE, fontSize: '38px', color: '#f3e4bc' }).setOrigin(0.5).setAlpha(0).setDepth(32);
  line.setLetterSpacing(10);
  Sfx.chime();
  await scene.tween({ targets: glow, alpha: 0.18, duration: 2000 });
  // letter-spacing isn't animatable through a tween, so step it by hand while the line fades in
  ui.tweens.add({ targets: line, alpha: 1, duration: 2600, ease: 'Sine.out' });
  const track = { v: 10 };
  ui.tweens.add({ targets: track, v: 2, duration: 3600, ease: 'Sine.out', onUpdate: () => line.setLetterSpacing(track.v) });
  await scene.wait(5200);
  const more = ui.add.text(GAME_W / 2, GAME_H - 80, Controls.isTouch ? 'tap' : 'press any key', { fontFamily: FONT_TITLE, fontSize: '18px', color: '#8a7e68' }).setOrigin(0.5).setAlpha(0).setDepth(32);
  ui.tweens.add({ targets: more, alpha: 1, duration: 900, yoyo: true, repeat: -1 });
  Controls.clear();
  ui.touchEnabled = false;
  await new Promise<void>((r) => {
    const ev = scene.time.addEvent({ delay: 40, loop: true, callback: () => { if (Controls.any()) { ev.remove(); r(); } } });
  });
  ui.touchEnabled = true;
  Sfx.confirm();
  Save.checkpoint('ch2_creation');
  scene.scene.start('Creation');
  ui.tweens.add({ targets: [line, more, glow], alpha: 0, duration: 1200, onComplete: () => { line.destroy(); more.destroy(); glow.destroy(); } });
  ui.tweens.add({ targets: bg, alpha: 0, duration: 1600, delay: 400, onComplete: () => bg.destroy() });
}
