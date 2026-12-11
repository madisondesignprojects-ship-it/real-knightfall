import { Save } from '../core/save';

/**
 * Build order Step 3: core stats, side stats, leveling, level-gated weapons.
 * Build order Step 4: the first constellation perk tree.
 *
 * Names and descriptions come from the design script (LOCKED). Every number
 * here (starting values, XP curve, requirements, star effects) is a
 * PLACEHOLDER because the script lists them as TBD.
 */
export const CORE_STATS = [
  { id: 'dex', name: 'Dexterity', desc: 'Speed and ability to use higher-level Dexterity weapons.' },
  { id: 'faith', name: 'Faith (Holy)', desc: 'Holy spell damage and healing intensity.' },
  { id: 'occult', name: 'Occult (Dark Magic)', desc: 'Curse and dark-magic damage.' },
  { id: 'brawn', name: 'Brawn', desc: 'Physical attack strength.' },
  { id: 'luck', name: 'Luck', desc: 'Critical-hit chance, better loot percentages, and random events in battle.' },
  { id: 'vigor', name: 'Vigor', desc: 'Health.' },
  { id: 'int', name: 'Intelligence', desc: 'Available Magika for spells, curses, and occult use.' },
  { id: 'poise', name: 'Poise', desc: 'Resistance to physical damage, elemental damage, curses, poison, and magic generally.' },
] as const;
export type CoreId = (typeof CORE_STATS)[number]['id'];

export const SIDE_STATS = [
  { id: 'speech', name: 'Speech', group: 'Social & stealth' },
  { id: 'pickpocket', name: 'Pickpocketing', group: 'Social & stealth' },
  { id: 'sneak', name: 'Sneak', group: 'Social & stealth' },
  { id: 'ranged', name: 'Ranged', group: 'Craft & field' },
  { id: 'alchemy', name: 'Alchemy', group: 'Craft & field' },
  { id: 'enchanting', name: 'Enchanting', group: 'Craft & field' },
  { id: 'move', name: 'Movement Speed', group: 'Craft & field' },
] as const;
export type SideId = (typeof SIDE_STATS)[number]['id'];

export interface Weapon {
  id: string;
  name: string;
  type: string;
  level: number;
  stat?: { id: CoreId; min: number };
  star?: string;
}

/** Weapon types from the house descriptions; requirements are placeholders. */
export const WEAPONS: Weapon[] = [
  { id: 'shortsword', name: 'Worn Shortsword', type: 'Sword', level: 1 },
  { id: 'bow', name: 'Hunting Bow', type: 'Bow', level: 3 },
  { id: 'mace', name: 'Iron Mace', type: 'Mace', level: 4, stat: { id: 'brawn', min: 12 } },
  { id: 'quickblade', name: 'Quickblade', type: 'Quickblade (Dexterity)', level: 5, stat: { id: 'dex', min: 14 } },
  { id: 'greatsword', name: 'Greatsword', type: 'Greatsword (two-handed)', level: 6, star: 'tier2' },
];

export interface Star {
  id: string;
  name: string;
  effect: string;
  x: number;
  y: number;
  needs: string[];
}

/** First constellation only (Step 4). Layout and perks are TBD in the script: placeholders. */
export const FIRST_CONSTELLATION = {
  name: 'The First Constellation',
  stars: [
    { id: 'root', name: 'First Light', effect: 'Opens this constellation.', x: 0, y: 0, needs: [] },
    { id: 'brawn2', name: 'Star of Strength', effect: '+2 Brawn (placeholder)', x: -90, y: -70, needs: ['root'] },
    { id: 'dex2', name: 'Star of Speed', effect: '+2 Dexterity (placeholder)', x: 90, y: -70, needs: ['root'] },
    { id: 'shackle', name: 'The Shackle Star', effect: 'A dark path: unlocks the Chain Trade. The houses and Elowen will judge you.', x: -190, y: -10, needs: ['root'] },
    { id: 'tier2', name: 'The Heavy Star', effect: 'Unlocks a stronger weapon tier: two-handed weapons.', x: 0, y: -150, needs: ['brawn2', 'dex2'] },
  ] as Star[],
};

export interface Progress {
  level: number;
  xp: number;
  statPoints: number;
  perkPoints: number;
  core: Record<CoreId, number>;
  side: Record<SideId, number>;
  stars: string[];
  equipped: string;
}

export function xpToNext(level: number) {
  return 100 * level; // PLACEHOLDER curve (XP curves are TBD)
}

function fresh(): Progress {
  const core = Object.fromEntries(CORE_STATS.map((s) => [s.id, 10])) as Record<CoreId, number>;
  const side = Object.fromEntries(SIDE_STATS.map((s) => [s.id, 5])) as Record<SideId, number>;
  return { level: 1, xp: 0, statPoints: 0, perkPoints: 0, core, side, stars: [], equipped: 'shortsword' };
}

export function progress(): Progress {
  const d = Save.data as unknown as { prog?: Progress };
  if (!d.prog) d.prog = fresh();
  return d.prog;
}

/** Conventional XP from activities. Returns how many levels were gained. */
export function gainXp(amount: number) {
  const p = progress();
  p.xp += amount;
  let gained = 0;
  while (p.xp >= xpToNext(p.level)) {
    p.xp -= xpToNext(p.level);
    p.level++;
    p.statPoints++; // player allocation
    p.perkPoints++; // level-unlocked perk point
    gained++;
  }
  Save.write();
  return gained;
}

/** Use-based growth hook (locked as "both" in the script); rates are TBD. */
export function useStat(id: CoreId, amount = 0.1) {
  const p = progress();
  p.core[id] = Math.round((p.core[id] + amount) * 10) / 10;
  Save.write();
}

export function allocate(id: CoreId) {
  const p = progress();
  if (p.statPoints <= 0) return false;
  p.statPoints--;
  p.core[id]++;
  Save.write();
  return true;
}

/** Why a weapon can't be used, or null if it can. */
export function weaponBlock(w: Weapon): string | null {
  const p = progress();
  const reasons: string[] = [];
  if (p.level < w.level) reasons.push(`needs level ${w.level} (you are level ${p.level})`);
  if (w.stat && Math.floor(p.core[w.stat.id]) < w.stat.min) {
    const s = CORE_STATS.find((c) => c.id === w.stat!.id)!;
    reasons.push(`needs ${s.name} ${w.stat.min} (you have ${Math.floor(p.core[w.stat.id])})`);
  }
  if (w.star && !p.stars.includes(w.star)) {
    const st = FIRST_CONSTELLATION.stars.find((s) => s.id === w.star)!;
    reasons.push(`needs the star "${st.name}" lit`);
  }
  return reasons.length ? `You can't wield the ${w.name} yet: it ${reasons.join(', and ')}.` : null;
}

export function starState(s: Star): 'lit' | 'open' | 'locked' {
  const p = progress();
  if (p.stars.includes(s.id)) return 'lit';
  return s.needs.every((n) => p.stars.includes(n)) ? 'open' : 'locked';
}

/** Spending a level lights a star and unlocks it (Step 4 definition of done). */
export function lightStar(s: Star): string | null {
  const p = progress();
  const st = starState(s);
  if (st === 'lit') return 'That star already burns.';
  if (st === 'locked') return 'Light a star connected to it first.';
  if (p.perkPoints <= 0) return 'You need a perk point. Each level earns one.';
  p.perkPoints--;
  p.stars.push(s.id);
  if (s.id === 'brawn2') p.core.brawn += 2;
  if (s.id === 'dex2') p.core.dex += 2;
  Save.write();
  return null;
}
