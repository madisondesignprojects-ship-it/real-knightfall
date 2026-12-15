import type { HouseId } from '../core/houses';
import { FOLK, GIRL, KNIGHT } from '../core/names';
import { progress } from './progress';
import { perk } from './sky';
import { recall, remember, world } from './world';

/**
 * Round 7: the Chain Trade and the Ordeal of Steel, built to Jacob's rules (t405u, t406u).
 * Chain Trade: unlocked by the Shackle Star; knock out a villager and sell them at a hidden camp.
 * Costs: a big standing hit with that house, prison (or the Ordeal) if caught, Elowen's trust.
 * Captives can be freed from the camp for standing. Ordeal: offered instead of prison when
 * accused; the opponent depends on the crime; losing means death and game over.
 */
export const CHAIN_STAR = 'shackle';
export const chainUnlocked = () => progress().stars.includes(CHAIN_STAR);

/** Elowen's trust in you, 0-100 (starts at 60). */
export function trust() {
  const v = world().mem.trust;
  return v === undefined ? 60 : v;
}
export function changeTrust(delta: number) {
  const v = Math.max(0, Math.min(100, trust() + delta));
  remember('trust', v);
  return v;
}
export function trustLabel(v = trust()) {
  return v >= 80 ? 'Devoted' : v >= 60 ? 'Trusting' : v >= 40 ? 'Wary' : v >= 20 ? 'Afraid of you' : 'Broken';
}
/** Elowen refuses to fight beside you when her trust is gone. */
export const elowenFights = () => trust() >= 20;
export function elowenReact(delta: number): string {
  const v = trust();
  if (delta > 0) return v >= 80 ? `${GIRL.name} gives you a small, serious nod. “That was right.”` : `${GIRL.name} watches the freed captives go, and smiles at you for the first time in a while.`;
  if (v < 20) return `${GIRL.name} won't look at you. She walks well behind now, and she will not fight at your side.`;
  if (v < 40) return `${GIRL.name} flinches when you come near. “Is that what you'd do to me?”`;
  return `${GIRL.name} goes very quiet. “That's not what knights do.”`;
}

export type Crime = 'petty' | 'serious';
export interface Fighter { name: string; lvl: number }

/** Petty crimes face the accuser's guard; serious crimes face the house champion. */
export function accuser(house: HouseId, crime: Crime): Fighter {
  return crime === 'serious' ? { name: KNIGHT[house], lvl: 6 } : { name: FOLK[house].guard, lvl: 2 };
}
/** Champions for hire: the price follows their level. */
export const HIRELINGS: Fighter[] = [{ name: 'Brann the Sellsword', lvl: 3 }, { name: 'Ser Odo Greyhelm', lvl: 6 }];
export const hirePrice = (f: Fighter) => Math.round(f.lvl * 12 * (perk('tongue_master') ? 0.5 : 1));
/** Chance (%) a speech inspires a champion: Speech skill plus your standing with that house. */
export function inspireChance(house: HouseId) {
  const speech = progress().side.speech;
  const s = world().standing[house];
  return Math.max(5, Math.min(95, Math.round(30 + (speech - 5) * 4 + (s - 50) * 0.8 + (perk('tongue_silver') ? 15 : 0) + (perk('oath') ? 10 : 0))));
}
/** A volunteer who answers a good speech; stronger when the house likes you. */
export const volunteer = (house: HouseId): Fighter => ({ name: 'Ser Wynn the Unsworn', lvl: 3 + Math.floor(world().standing[house] / 25) + (perk('tongue_master') ? 2 : 0) });

export const chainCaptives = () => recall('chained');

/** Dice for crime and speech rolls (0-1). Playtests can pin it with window.__kfRoll. */
export function roll() {
  const f = (globalThis as unknown as { __kfRoll?: number }).__kfRoll;
  return typeof f === 'number' ? f : Math.random();
}
