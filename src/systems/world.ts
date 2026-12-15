import { Save } from '../core/save';
import { HOUSES, houseById, type HouseId } from '../core/houses';
import { WEAPONS, progress } from './progress';
import { perk, standingBonus } from './sky';
import { CURRENCY, RIVALS, STANDING_LABELS } from '../core/names';

/**
 * Build order Step 5 state: currency, inventory, equipment, six-house standing,
 * NPC memory, the companion and crime. Stored inside the autosave.
 * Round 6: numbers are set (standing is 0-100, starting at 50; see core/names.ts).
 */
export interface Item {
  id: string;
  name: string;
  kind: 'consumable' | 'weapon' | 'armor' | 'trinket' | 'herb' | 'ammo';
  /** consumables used on a foe (poison, fire) */
  thrown?: boolean;
  price: number;
  desc: string;
  /** consumables: HP restored in battle */
  heal?: number;
  /** armor: damage reduction */
  def?: number;
  /** weapon: attack bonus; links to the level-gated WEAPONS list */
  atk?: number;
  weapon?: string;
  /** Round 13: ammo bundles: how many arrows you get */
  arrows?: number;
  /** Round 13: thrown items: 'one' foe or 'all' foes, and the damage, bleed and weaken they deal */
  hits?: 'one' | 'all'; dmg?: number; bleed?: number; weak?: number;
  /** Round 13: drinks and charms: cure bleeding/weakness, raise a guard, rally for N turns */
  cure?: boolean; guard?: boolean; rally?: number;
}

/** Goods. Weapons reuse the Step 3 level-gated weapon list. */
export const ITEMS: Item[] = [
  { id: 'tonic', name: 'Healing Tonic', kind: 'consumable', price: 8, heal: 18, desc: 'Restores 18 HP in battle.' },
  { id: 'bandage', name: 'Bandage', kind: 'consumable', price: 4, heal: 8, desc: 'Restores 8 HP and stops bleeding.' },
  { id: 'quiver', name: 'Bundle of Arrows', kind: 'ammo', price: 8, arrows: 10, desc: 'Ten arrows for a bow.' },
  { id: 'arrow', name: 'Arrow', kind: 'ammo', price: 0, desc: 'One arrow. A bow shot uses one.' },
  { id: 'draught', name: 'Healing Draught', kind: 'consumable', price: 16, heal: 26, desc: 'Brewed from redcap. Restores 26 HP.' },
  { id: 'ox', name: 'Ox Draught', kind: 'consumable', price: 14, heal: 0, desc: 'Brewed from sunleaf. Rally for 3 turns.' },
  { id: 'poison', name: 'Poison Vial', kind: 'consumable', price: 15, heal: 0, thrown: true, hits: 'one', bleed: 4, weak: 2, desc: 'Thrown: the foe bleeds for 4 turns and is weakened.' },
  { id: 'fireflask', name: 'Fire Flask', kind: 'consumable', price: 18, heal: 0, thrown: true, hits: 'all', dmg: 9, desc: 'Thrown: 9 burning damage to every foe.' },
  { id: 'redcap', name: 'Redcap', kind: 'herb', price: 0, desc: 'A red-capped mushroom. Two brew a Healing Draught.' },
  { id: 'sunleaf', name: 'Sunleaf', kind: 'herb', price: 0, desc: 'A bright, bitter leaf. Used in the Ox Draught and the Fire Flask.' },
  { id: 'nightshade', name: 'Nightshade', kind: 'herb', price: 0, desc: 'Purple berries. Two brew a Poison Vial.' },
  { id: 'emberroot', name: 'Emberroot', kind: 'herb', price: 0, desc: 'A root that is warm to the touch. Used in the Fire Flask.' },
  { id: 'jerkin', name: 'Padded Jerkin', kind: 'armor', price: 20, def: 1, desc: 'Light armour. -1 damage taken.' },
  { id: 'mail', name: 'Ring Mail', kind: 'armor', price: 55, def: 2, desc: 'Heavier armour. -2 damage taken.' },
  { id: 'shortsword', name: 'Worn Shortsword', kind: 'weapon', price: 6, atk: 0, weapon: 'shortsword', desc: 'What you woke up with.' },
  { id: 'bow', name: 'Hunting Bow', kind: 'weapon', price: 30, atk: 2, weapon: 'bow', desc: 'Lv 3. +2 attack.' },
  { id: 'mace', name: 'Iron Mace', kind: 'weapon', price: 40, atk: 3, weapon: 'mace', desc: 'Lv 4, Brawn 12. +3 attack.' },
  { id: 'quickblade', name: 'Quickblade', kind: 'weapon', price: 45, atk: 3, weapon: 'quickblade', desc: 'Lv 5, Dexterity 14. +3 attack.' },
  { id: 'greatsword', name: 'Greatsword', kind: 'weapon', price: 70, atk: 5, weapon: 'greatsword', desc: 'Lv 6 and the Heavy Star. +5 attack.' },
  // ---- Round 13: specialised shop stock (every item works in battle or as gear) ----
  { id: 'falchion', name: 'Baylor Steel Falchion', kind: 'weapon', price: 62, atk: 4, weapon: 'mace', desc: 'Folded red steel from the Durrah forges. Lv 4, Brawn 12. +4 attack.' },
  { id: 'longbow', name: 'Walton Yew Longbow', kind: 'weapon', price: 48, atk: 3, weapon: 'bow', desc: 'Taller than some squires. Lv 3. +3 attack.' },
  { id: 'brigandine', name: 'Baylor Brigandine', kind: 'armor', price: 95, def: 3, desc: 'Steel plates riveted inside red leather. -3 damage taken.' },
  { id: 'furs', name: 'Embera Bear Furs', kind: 'armor', price: 18, def: 1, desc: 'Warm, thick and only slightly bear-scented. -1 damage taken.' },
  { id: 'silkcloak', name: 'Sisaliss Silk Cloak', kind: 'armor', price: 24, def: 1, desc: 'Light as a rumour, tough as a grudge. -1 damage taken.' },
  { id: 'woolcloak', name: 'Traveller’s Wool Cloak', kind: 'armor', price: 12, def: 1, desc: 'Keeps off rain, wind and the occasional knife. -1 damage taken.' },
  { id: 'sunmantle', name: 'Sun-Blessed Mantle', kind: 'armor', price: 58, def: 2, desc: 'Prayed over for forty days. -2 damage taken.' },
  { id: 'bodkins', name: 'Bodkin Arrows (20)', kind: 'ammo', price: 14, arrows: 20, desc: 'Twenty armour-piercing arrows, Walton-fletched.' },
  { id: 'fireoil', name: 'Embera Fire-Oil', kind: 'consumable', price: 22, heal: 0, thrown: true, hits: 'all', dmg: 12, desc: 'Thrown: 12 burning damage to every foe.' },
  { id: 'venom', name: 'Serpent Venom', kind: 'consumable', price: 18, heal: 0, thrown: true, hits: 'one', bleed: 5, weak: 3, desc: 'Thrown: one foe bleeds for 5 turns and is weakened for 3.' },
  { id: 'scroll', name: 'Scroll of Unmaking', kind: 'consumable', price: 26, heal: 0, thrown: true, hits: 'one', dmg: 14, desc: 'Read aloud: 14 damage to one foe, ignoring armour.' },
  { id: 'rune', name: 'Rune of Warding', kind: 'consumable', price: 16, heal: 6, guard: true, cure: true, desc: 'Raises a guard, clears bleeding and restores 6 HP.' },
  { id: 'relic', name: 'Sun-Touched Relic', kind: 'consumable', price: 20, heal: 20, cure: true, desc: 'Restores 20 HP and clears bleeding and weakness.' },
  { id: 'stew', name: 'Bowl of Hearty Stew', kind: 'consumable', price: 5, heal: 12, desc: 'Restores 12 HP. Contains at least one vegetable.' },
  { id: 'ale', name: 'Mug of Tavern Ale', kind: 'consumable', price: 3, heal: 4, rally: 2, desc: 'Restores 4 HP and makes you braver for 2 turns.' },
  { id: 'trinket', name: 'Red Hand Token', kind: 'trinket', price: 0, desc: 'A crude red-painted token taken from a bandit of the Red Hand. Sells for a little.' },
];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id)!;
/** Merchants buy at half price (placeholder; the script says prices are mostly fixed with some regional variation). */
export const sellPrice = (it: Item) => Math.max(1, Math.floor(((it.id === 'trinket' ? 6 : it.kind === 'herb' ? 3 : ['draught', 'ox', 'poison', 'fireflask'].includes(it.id) ? 14 : it.price) / 2) * (perk('tongue_haggle') ? 1.15 : 1)));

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
  /** standing scale version: 2 = 0-100 (Round 6) */
  sv?: number;
}

function fresh(): WorldState {
  const own = Save.data.hero?.house;
  const standing = Object.fromEntries(HOUSES.map((h) => [h.id, 50])) as Record<HouseId, number>;
  void own;
  return { coin: 0, inv: { tonic: 1, shortsword: 1 }, weapon: 'shortsword', armor: null, standing, mem: {}, companion: false, fine: 0, sv: 2 };
}

export function world(): WorldState {
  const d = Save.data as unknown as { w?: WorldState };
  if (!d.w) d.w = fresh();
  if (d.w.sv !== 2) {
    // migrate the old -40..+40 standing to the 0-100 scale (50 = where everyone starts)
    for (const h of HOUSES) d.w.standing[h.id] = Math.max(0, Math.min(100, 50 + Math.round((d.w.standing[h.id] ?? 0) * 0.8)));
    d.w.sv = 2;
  }
  return d.w;
}

export const Coin = {
  /** The realm's silver coin (Round 6 name). */
  name: CURRENCY.many,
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
/** 0-100. Labels: Honoured 85+, Trusted 70+, Friendly 58+, Neutral 42+, Distrusted 25+, Hated below. */
export function standingLabel(v: number) {
  for (const [min, name] of STANDING_LABELS) if (v >= min) return name;
  return 'Hated';
}
/** Standing at or below this sends a repeat offender to the cells. */
export const DISTRUSTED = 41;

export interface StandingChange { house: HouseId; delta: number }

/**
 * A deed changes standing with one house. Rival houses react the other way: House Baylor and
 * House Sisaliss hate each other, so a gain with one is a loss with the other (three quarters).
 */
export function deed(house: HouseId, delta: number, flag?: string): StandingChange[] {
  return deeds([[house, delta]], flag);
}
/** Several changes at once, e.g. a choice that pleases one house and angers another. */
export function deeds(list: [HouseId, number][], flag?: string): StandingChange[] {
  const w = world();
  const sum = new Map<HouseId, number>();
  const add = (h: HouseId, d: number) => sum.set(h, (sum.get(h) ?? 0) + d);
  for (const [h, d] of list) {
    add(h, d);
    const r = RIVALS[h];
    if (r && !list.some(([x]) => x === r)) add(r, -Math.round(d * 0.75));
  }
  const out: StandingChange[] = [];
  const bonus = standingBonus();
  for (const [h, d0] of sum) {
    const d = d0 > 0 ? d0 + bonus : d0;
    const before = w.standing[h];
    w.standing[h] = Math.max(0, Math.min(100, before + d));
    if (w.standing[h] !== before) out.push({ house: h, delta: w.standing[h] - before });
  }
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
 * Chance to be caught (%): base minus skill, plus 8 for each earlier catch in this village,
 * plus 25 if the target is watchful, clamped to 5-95.
 */
export function catchChance(base: number, skill: number, watched: boolean, kind: 'pick' | 'steal' = 'steal') {
  base -= kind === 'pick' ? (perk('shadow_fingers') ? 15 : 0) : (perk('shadow_step') ? 15 : 0);
  const prior = recall('caught') * 8;
  return Math.max(5, Math.min(95, Math.round(base - (skill - 5) * 3 + prior + (watched ? 25 : 0))));
}
