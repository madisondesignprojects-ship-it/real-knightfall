import Phaser from 'phaser';
import { HAIR_COLORS, EYE_COLORS, SKIN, makeCharacter, type Look } from './characters';
import { houseById } from '../core/houses';
import type { Hero } from '../core/save';

export function heroLook(h: Hero): Look {
  const house = h.house ? houseById(h.house) : { main: '#8a7a68', trim: '#5a4a3a' };
  return {
    kind: 'adult',
    body: h.body,
    skin: SKIN,
    hair: h.hair,
    hairColor: HAIR_COLORS[h.hairColor] ?? HAIR_COLORS[0],
    eyes: h.eyes,
    eyeColor: EYE_COLORS[h.eyeColor] ?? EYE_COLORS[0],
    top: house.main,
    trim: house.trim,
    bottom: '#3a3040',
    shoes: '#4a3020',
    emblem: h.house ? house.trim : undefined,
  };
}

export function heroTexture(scene: Phaser.Scene, h: Hero, key: string) {
  makeCharacter(scene, key, heroLook(h));
}
