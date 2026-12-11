import { perk, skill, weaponClass } from './sky';
import { FOES, GIRL } from '../core/names';
import { houseById, type HouseId } from '../core/houses';
import { progress } from './progress';
import { itemById, world } from './world';

/**
 * Build order Step 5: standard on-ground battle. Party tactics in the spirit of the script
 * (roles, battlefield awareness, Luck-driven crits). Every number, skill and foe here is a
 * Battle numbers, foes and house skills (set in Round 6; see the codex).
 */
export type Role = 'Knight' | 'Support' | 'Tank' | 'Striker';
export interface Status { bleed: number; stun: number; guard: boolean; rally: number; weak: number; covered?: Unit }
export interface Unit {
  id: string;
  name: string;
  role: Role;
  side: 'party' | 'foe';
  tex: string;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  crit: number;
  st: Status;
  cd: number;
  /** cannot die (the companion): drops to 1 HP and stays shaken instead */
  undying?: boolean;
}

const st = (): Status => ({ bleed: 0, stun: 0, guard: false, rally: 0, weak: 0 });

export function heroUnit(house: HouseId, name: string): Unit {
  const p = progress(), w = world();
  const wAtk = itemById(w.weapon)?.atk ?? 0;
  const aDef = w.armor ? itemById(w.armor).def ?? 0 : 0;
  const maxHp = 40 + Math.floor((p.core.vigor - 10) * 3) + (p.level - 1) * 5;
  // Round 8: the Night Sky shapes the hero
  const cls = weaponClass(w.weapon);
  const melee = cls !== 'hawk';
  const atkSky = (perk('sword_root') && cls === 'sword' ? 2 : 0) + (perk('br_warden') && melee ? 1 : 0) + Math.max(0, Math.floor((skill(cls) - 5) / 5));
  const defSky = (perk('bear_hide') ? 2 : 0) + (perk('br_warden') && melee ? 1 : 0);
  return {
    id: 'hero', name, role: 'Knight', side: 'party', tex: 'hero', hp: maxHp, maxHp,
    atk: 7 + Math.floor((p.core.brawn - 10) / 2) + wAtk + p.level + atkSky, def: aDef + Math.floor((p.core.poise - 10) / 3) + defSky,
    spd: 5 + Math.floor((p.core.dex - 10) / 2) + (perk('sword_quick') && cls === 'sword' ? 2 : 0), crit: 5 + Math.max(0, (p.core.luck - 10) * 2) + (perk('hawk_eagle') && cls === 'hawk' ? 15 : 0), st: st(), cd: 0,
  };
}
/** The rescued girl: support role, never a frontline fighter, cannot die. */
export function girlUnit(): Unit {
  return { id: 'girl', name: GIRL.name, role: 'Support', side: 'party', tex: 'npc_girl', hp: 16, maxHp: 16, atk: 1, def: 0, spd: 6, crit: 0, st: st(), cd: 0, undying: true };
}
export function bandits(kind: 'field' | 'road'): Unit[] {
  const k = kind === 'field' ? 1 : 1.1 + Math.min(4, progress().level - 1) * 0.15;
  return [
    { id: 'brute', name: kind === 'field' ? FOES.brute : FOES.roadBrute, role: 'Tank', side: 'foe', tex: 'bandit_brute', hp: Math.round(18 * k), maxHp: Math.round(18 * k), atk: Math.round(3 * k), def: 1, spd: 3, crit: 5, st: st(), cd: 0 },
    { id: 'cut', name: kind === 'field' ? FOES.cut : FOES.roadCut, role: 'Striker', side: 'foe', tex: 'bandit_cut', hp: Math.round(12 * k), maxHp: Math.round(12 * k), atk: Math.round(3 * k), def: 0, spd: 7, crit: 8, st: st(), cd: 0 },
  ];
}

export interface Skill { name: string; desc: string; target: 'foe' | 'self'; cd: number }
/** One house skill each, drawn from the house descriptions. */
export const HOUSE_SKILL: Record<HouseId, Skill> = {
  baylor: { name: 'Mighty Blow', desc: 'A two-handed swing: heavy damage, may stun.', target: 'foe', cd: 2 },
  sisaliss: { name: 'Quick Cuts', desc: 'Two fast cuts that cause bleeding.', target: 'foe', cd: 2 },
  walton: { name: 'Aimed Shot', desc: 'A shot from range that ignores guard and armour.', target: 'foe', cd: 2 },
  embera: { name: 'Brazen Rush', desc: 'A reckless charge: huge damage, but it costs you 3 HP.', target: 'foe', cd: 2 },
  mithius: { name: 'Curse', desc: 'Weakens a foe for 3 turns and wounds it.', target: 'foe', cd: 2 },
  chosen: { name: 'Blessing', desc: 'Heal yourself and stop bleeding.', target: 'self', cd: 3 },
};
export const skillOf = (h: HouseId) => HOUSE_SKILL[h];
export const houseName = (h: HouseId) => houseById(h).name;

export interface Hit { target: Unit; dmg: number; crit: boolean; miss: boolean; note?: string }

/** Damage roll. Guard halves, rally +30%, weak -30%, Luck crits x1.5. */
export function strike(a: Unit, t: Unit, mult = 1, opts: { pierce?: boolean; sure?: boolean } = {}): Hit {
  // a tank covering an ally takes the hit instead
  if (t.st.covered && t.st.covered.hp > 0 && t.st.covered !== a) t = t.st.covered;
  if (!opts.sure && Math.random() < 0.08) return { target: t, dmg: 0, crit: false, miss: true };
  const crit = Math.random() * 100 < a.crit;
  let d = a.atk * mult + Math.floor(Math.random() * 3);
  if (!opts.pierce) d -= t.def;
  if (a.st.rally > 0) d *= 1.3;
  if (a.st.weak > 0) d *= 0.7;
  if (crit) d *= 1.5;
  if (t.st.guard && !opts.pierce) d *= 0.5;
  const dmg = Math.max(1, Math.round(d));
  hurt(t, dmg);
  return { target: t, dmg, crit, miss: false };
}
export function hurt(t: Unit, dmg: number) {
  t.hp = Math.max(t.undying ? 1 : 0, t.hp - dmg);
}
export const alive = (u: Unit) => u.hp > 0;
