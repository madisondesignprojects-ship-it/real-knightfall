import Phaser from 'phaser';
import { makeTextures } from '../art/textures';
import { boyLook, makeCharacter, momLook, shadowLook } from '../art/characters';
import { HOUSES } from '../core/houses';
import { Save } from '../core/save';
import { heroTexture } from '../art/hero';
import { makeHorse } from '../art/horse';
import { makeSigils } from '../art/sigils';
import { makeIcons } from '../art/icons';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    HOUSES.forEach((h) => this.load.image(`banner_${h.id}`, `banners/${h.id}.webp`));
  }

  async create() {
    makeTextures(this);
    makeSigils(this);
    makeIcons(this);
    makeHorse(this);
    makeCharacter(this, 'boy', boyLook());
    makeCharacter(this, 'mom', momLook());
    makeCharacter(this, 'shadow', shadowLook());
    const saved = Save.load();
    if (saved?.hero) heroTexture(this, saved.hero, 'hero');
    try {
      await Promise.race([
        Promise.all([document.fonts.load('26px "Pixelify Sans"'), document.fonts.load('44px Cinzel')]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    } catch {
      /* fall back to system fonts */
    }
    this.scene.launch('UI');
    this.scene.start('Title');
  }
}
