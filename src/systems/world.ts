import { Save } from '../core/save';
import { HOUSES, houseById, type HouseId } from '../core/houses';
import { WEAPONS, progress } from './progress';

/**
 * Build order Step 5 state: currency, inventory, equipment, six-house standing,
 * NPC memory, the companion and crime. Stored inside the autosave.
 * Every number here is a PLACEHOLDER: the design scripts leave prices, standing
 * numbers, thresholds and odds as TBD (see CODEX_TBD).
 */
export interface Item {
  id: string;
  name: string;
  kind: 'consumable' | 'weapon' | 'armor' | 'trinket';
  price: number;
  desc: string;
  /** consumables: HP restored in battle */
  heal?: number;
  /** armor: damage reduction */
  def?: number;
  /** weapon: attack bonus; links to the level-gated WEAPONS list */
  atk?: number;
  weapon?: string;
}

/** Placeholder goods. Weapons reuse the Step 3 level-gated weapon list. */
export const ITEMS: Item[] = [
  { id: 'tonic', name: 'Healing Tonic', kind: 'consumable', price: 8, heal: 18, desc: 'Restores 18 HP in battle.' },
  { id: 'bandage', name: 'Bandage', kind: 'consumable', price: 4, heal: 8, desc: 'Restores 8 HP and stops bleeding.' },
  { id: 'jerkin', name: 'Padded Jerkin', kind: 'armor', price: 20, def: 1, desc: 'Light armour. -1 damage taken.' },
  { id: 'mail', name: 'Ring Mail', kind: 'armor', price: 55, def: 2, desc: 'Heavier armour. -2 damage taken.' },
  { id: 'shortsword', name: 'Worn Shortsword', kind: 'weapon', price: 6, atk: 0, weapon: 'shortsword', desc: 'What you woke up with.' },
  { id: 'bow', name: 'Hunting Bow', kind: 'weapon', price: 30, atk: 2, weapon: 'bow', desc: 'Lv 3. +2 attack.' },
  { id: 'mace', name: 'Iron Mace', kind: 'weapon', price: 40, atk: 3, weapon: 'mace', desc: 'Lv 4, Brawn 12. +3 attack.' },
  { id: 'quickblade', name: 'Quickblade', kind: 'weapon', price: 45, atk: 3, weapon: 'quickblade', desc: 'Lv 5, Dexterity 14. +3 attack.' },
  { id: 'greatsword', name: 'Greatsword', kind: 'weapon', price: 70, atk: 5, weapon: 'greatsword', desc: 'Lv 6 and the Heavy Star. +5 attack.' },
  { id: 'trinket', name: 'Bandit Token', kind: 'trinket', price: 0, desc: 'A crude token taken from a bandit. Sells for a little.' },
];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;
/** Merchants buy at half price (placeholder; the script says prices are mostly fixed with some regional variation). */
export const sellPrice = (it: Item) => Math.max(1, Math.floor((it.id === 'trinket' ? 6 : it.price) / 2));

export interface WorldState {
  coin: number;
  inv: Record<string, number>;
  weapon: string;
  armor: string | null;
  standing: Record<HouseId, number>;
  mem: Record<string, number>;
  companion: boolean;
  /** coin owed to the guard after being caught */
  fine: number;
  /** horses (step 6, started in round 4): owned, coat index, riding now */
  horse?: { owned: boolean; coat: number; riding: boolean };
}

function fresh(): WorldState {
  const own = Save.data.hero?.house;
  const standing = Object.fromEntries(HOUSES.map((h) => [h.id, h.id === own ? 10 : 0])) as Record<HouseId, number>;
  return { coin: 0, inv: { tonic: 1, shortsword: 1 }, weapon: 'shortsword', armor: null, standing, mem: {}, companion: false, fine: 0 };
}

export function world(): WorldState {
  const d = Save.data as unknown as { w?: WorldState };
  if (!d.w) d.w = fresh();
  return d.w;
}

export const Coin = {
  /** Placeholder currency name: the script defines a currency system but not its name. */
  name: 'coin',
  add(n: number) { world().coin = Math.max(0, world().coin + n); Save.write(); },
  spend(n: number) { const w = world(); if (w.coin < n) return false; w.coin -= n; Save.write(); return true; },
};

export function addItem(id: string, n = 1) {
  const w = world();
  w.inv[id] = (w.inv[id] ?? 0) + n;
  if (w.inv[id] <= 0) delete w.inv[id];
  Save.write();
}
export const has = (id: string) => (world().inv[id] ?? 0) > 0;

/** Equip a weapon (respects the Step 3 level/stat/star gates) or armour. Returns an error line or null. */
export function equip(id: string, gate: (weaponId: string) => string | null): string | null {
  const it = itemById(id);
  if (!has(id)) return `You don't have a ${it.name}.`;
  const w = world();
  if (it.kind === 'weapon') {
    const why = gate(it.weapon!);
    if (why) return why;
    w.weapon = id;
    progress().equipped = it.weapon!;
  } else if (it.kind === 'armor') w.armor = id;
  else return `The ${it.name} can't be equipped.`;
  Save.write();
  return null;
}
export const weaponOf = () => WEAPONS.find((x) => x.id === itemById(world().weapon).weapon) ?? WEAPONS[0];

// ---------- house standing ----------
/** Standing labels and thresholds are placeholders (TBD in the script). */
export function standingLabel(v: number) {
  if (v >= 40) return 'Honoured';
  if (v >= 15) return 'Trusted';
  if (v >= 5) return 'Known';
  if (v > -5) return 'Unknown';
  if (v > -20) return 'Distrusted';
  return 'Hated';
}

export interface StandingChange { house: HouseId; delta: number }

/**
 * A deed changes standing with one house; "help one house and another may hear about it".
 * Which houses hear, and how much, is a PLACEHOLDER rule: every other house shifts by a
 * quarter of the change (rounded toward zero), as word travels.
 */
export function deed(house: HouseId, delta: number, flag?: string): StandingChange[] {
  const w = world();
  const out: StandingChange[] = [{ house, delta }];
  w.standing[house] += delta;
  const echo = Math.trunc(delta / 4);
  if (echo) for (const h of HOUSES) if (h.id !== house) { w.standing[h.id] += echo; out.push({ house: h.id, delta: echo }); }
  if (flag) w.mem[flag] = 1;
  Save.write();
  return out;
}
export const describeChange = (c: StandingChange[]) =>
  c.filter((x) => x.delta).map((x) => `${houseById(x.house).name} ${x.delta > 0 ? '+' : ''}${x.delta}`).join(' · ');

// ---------- NPC memory ----------
export const remember = (k: string, v = 1) => { world().mem[k] = v; Save.write(); };
export const recall = (k: string) => world().mem[k] ?? 0;
export const bump = (k: string) => { const w = world(); w.mem[k] = (w.mem[k] ?? 0) + 1; Save.write(); return w.mem[k]; };

// ---------- crime ----------
/**
 * Chance to be caught (%). PLACEHOLDER formula: base minus skill, plus a penalty for
 * each earlier catch in this village, clamped to 5-95.
 */
export function catchChance(base: number, skill: number, watched: boolean) {
  const prior = recall('caught') * 8;
  return Math.max(5, Math.min(95, Math.round(base - (skill - 5) * 3 + prior + (watched ? 25 : 0))));
}
