import Phaser from 'phaser';
import { SKIN, makeCharacter, type Look } from './characters';
import { houseById, type HouseId } from '../core/houses';

const base = (o: Partial<Look>): Look => ({ kind: 'adult', body: 'boy', skin: SKIN, hair: 0, hairColor: '#3a2a1a', eyes: 0, eyeColor: '#3a2a1a', top: '#6a5a48', trim: '#4a3a2a', bottom: '#3a3040', shoes: '#3a2a1a', ...o });

/**
 * Sprites for the first homeland and the field battle. All are unnamed placeholder roles:
 * the scripts define no individual NPCs here. The girl wears your house colours
 * (the script says she is of the same house you chose).
 */
export function makeNpcs(scene: Phaser.Scene, house: HouseId) {
  const h = houseById(house);
  makeCharacter(scene, 'npc_girl', base({ kind: 'kid', body: 'girl', hair: 2, hairColor: '#ecd27a', eyeColor: '#3a7a4a', top: '#4e6a3a', trim: h.trim, bottom: '#5a4a3a', shoes: '#4a3020', emblem: h.trim }));
  makeCharacter(scene, 'npc_elder', base({ hair: 0, hairColor: '#e8e4dc', top: '#5a4a6a', trim: h.trim, bottom: '#3a3448', emblem: h.trim }));
  makeCharacter(scene, 'npc_merchant', base({ body: 'girl', hair: 3, hairColor: '#6a3a1e', top: '#8a6a3a', trim: '#e8d8a8', bottom: '#4a3a2a', apron: true }));
  makeCharacter(scene, 'npc_guard', base({ hair: 4, hairColor: '#2a1a12', top: h.main, trim: '#9aa0a8', bottom: '#4a4a52', shoes: '#2a2a30', emblem: h.trim }));
  makeCharacter(scene, 'npc_villager', base({ body: 'girl', hair: 1, hairColor: '#d8b060', top: '#7a8a5a', trim: '#5a6a3a', bottom: '#4a4a3a' }));
  const other = house === 'walton' ? houseById('baylor') : houseById('walton');
  makeCharacter(scene, 'npc_traveller', base({ hair: 1, hairColor: '#5a3420', top: other.main, trim: other.trim, bottom: '#5a4a3a', emblem: other.trim }));
  makeCharacter(scene, 'bandit_brute', base({ hair: 4, hairColor: '#1c1c2c', skin: '#d8a880', top: '#5a4a3a', trim: '#3a2a20', bottom: '#2a2420', shoes: '#1a1410' }));
  makeCharacter(scene, 'bandit_cut', base({ hair: 1, hairColor: '#4a2a1a', skin: '#e0b890', top: '#3a3a3a', trim: '#8a2a2a', bottom: '#2a2a2a', shoes: '#1a1410', eyes: 1 }));
}

export const travellerHouse = (house: HouseId): HouseId => (house === 'walton' ? 'baylor' : 'walton');
