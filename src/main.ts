import Phaser from 'phaser';
import { GAME_H, GAME_W } from './core/constants';
import { RS, installDisplay } from './core/display';
import './core/controls';
import { BootScene } from './scenes/Boot';
import { TitleScene } from './scenes/Title';
import { UIScene } from './systems/ui';
import { BedroomScene } from './scenes/ch1/Bedroom';
import { KitchenScene } from './scenes/ch1/Kitchen';
import { StreetScene } from './scenes/ch1/Street';
import { ClockScene } from './scenes/ch1/Clock';
import { BookOpenScene } from './scenes/ch1/BookOpen';
import { HoleScene } from './scenes/ch2/Hole';
import { HollowScene } from './scenes/ch2/Hollow';
import { CreationScene } from './scenes/ch2/Creation';
import { BookFallScene } from './scenes/ch2/BookFall';
import { EndScene } from './scenes/End';
import { SheetScene } from './scenes/Sheet';
import { CodexScene } from './scenes/Codex';
import { PauseScene } from './scenes/Pause';
import { BattleScene } from './scenes/Battle';
import { HomelandScene } from './scenes/ch3/Homeland';
import { CapitalScene } from './scenes/ch4/Capital';
import { WorldMapScene } from './scenes/ch4/WorldMap';
import { PrisonScene } from './scenes/ch3/Prison';
import { JoustScene } from './scenes/Joust';
import { BagScene } from './scenes/Bag';
import { SettingsScene } from './scenes/SettingsMenu';
import { ShopScene } from './scenes/Shop';
import { Save } from './core/save';
import { watchPerformance } from './fx/hd2d';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_W * RS,
  height: GAME_H * RS,
  backgroundColor: '#0b0a10',
  pixelArt: true,
  roundPixels: true,
  // fullscreen the #game wrapper (not a Phaser-made div) so the hidden name input stays inside it (Round 11, fix III)
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, fullscreenTarget: 'game' },
  input: { activePointers: 3 },
  // World scenes first; the UI overlay is last so it draws on top.
  scene: [BootScene, TitleScene, BedroomScene, KitchenScene, StreetScene, ClockScene, BookOpenScene, HoleScene, HollowScene, CreationScene, BookFallScene, HomelandScene, CapitalScene, WorldMapScene, PrisonScene, JoustScene, BattleScene, EndScene, SheetScene, CodexScene, PauseScene, BagScene, SettingsScene, ShopScene, UIScene],
});

watchPerformance(game);
installDisplay(game);

// Small read-only hook for automated play-testing.
(window as unknown as { __kf: object }).__kf = {
  game,
  scene: () => game.scene.getScenes(true).map((s) => s.scene.key).filter((k) => k !== 'UI'),
  player: () => {
    const s = game.scene.getScenes(true).find((x) => (x as unknown as { player?: Phaser.GameObjects.Sprite }).player) as unknown as { player?: Phaser.GameObjects.Sprite; busy?: boolean } | undefined;
    return s?.player ? { x: s.player.x, y: s.player.y, busy: s.busy } : null;
  },
  save: () => Save.data,
  talking: () => (game.scene.getScene('UI') as unknown as { talking: boolean }).talking,
};
