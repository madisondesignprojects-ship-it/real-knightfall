import type { HouseId } from '../core/houses';
import { Save } from '../core/save';
import { progress } from './progress';

/**
 * Round 8: the Night Sky. One sky of six constellations (the script's Skyrim-style perk
 * constellations), bridge stars where neighbours touch, and story stars kindled by your deeds.
 * Skills grow by use; level-ups give perk points to spend anywhere.
 */
export type ConId = 'sword' | 'bear' | 'cauldron' | 'tongue' | 'shadow' | 'hawk';
export interface Con { id: ConId; name: string; style: string; color: number; house: HouseId }
/** Ring order: neighbours share a bridge star. */
export const CONS: Con[] = [
  { id: 'sword', name: 'The Sword', style: 'Light and one-handed weapons', color: 0xbfd8ff, house: 'embera' },
  { id: 'bear', name: 'The Bear', style: 'Heavy and two-handed weapons', color: 0xff9a7a, house: 'baylor' },
  { id: 'cauldron', name: 'The Cauldron', style: 'Alchemy and brewing', color: 0x9aff9a, house: 'chosen' },
  { id: 'tongue', name: 'The Tongue', style: 'Speech, trade and persuasion', color: 0xffe08a, house: 'mithius' },
  { id: 'shadow', name: 'The Shadow', style: 'Sneaking, stealing and pickpocketing', color: 0xc8a0ff, house: 'sisaliss' },
  { id: 'hawk', name: 'The Hawk', style: 'Archery', color: 0x8ae0e0, house: 'walton' },
];
export type Kind = 'perk' | 'master' | 'bridge' | 'dark' | 'virtue';
export interface SkyStar { id: string; name: string; effect: string; con?: ConId; kind: Kind; slot?: string; needs: string[]; skill?: number; deeds?: { dark?: number; kind?: number }; x: number; y: number; cons?: [ConId, ConId] }

type Def = Omit<SkyStar, 'x' | 'y' | 'needs' | 'kind'> & { kind?: Kind; slot: string };
const P = (con: ConId, slot: string, id: string, name: string, effect: string, extra: Partial<SkyStar> = {}): Def => ({ con, slot, id, name, effect, ...extra });
const DEFS: Def[] = [
  P('sword', 'root', 'sword_root', 'Steady Hand', '+2 attack with light and one-handed weapons.'),
  P('sword', 'a', 'sword_quick', 'Quick Feet', '+2 speed with a light weapon: you act sooner.'),
  P('sword', 'b', 'sword_cut', 'Opening Cut', 'One-handed hits have a 30% chance to make the foe bleed.'),
  P('sword', 'c', 'sword_riposte', 'Riposte', 'After you Defend, your next attack deals double damage.'),
  P('sword', 'd', 'sword_flurry', 'Flurry', 'One-handed attacks have a 25% chance to strike twice.'),
  P('sword', 'e', 'sword_duel', 'Duelist', '+15% critical chance when only one foe stands (the Ordeal!).'),
  P('sword', 'm', 'sword_master', 'Blade Dancer', 'Your first melee attack in every battle is a sure critical.', { kind: 'master', skill: 12 }),
  P('bear', 'root', 'bear_grip', 'Two-Handed Grip', 'Lets you wield the Greatsword (formerly the Heavy Star).'),
  P('bear', 'a', 'bear_hide', 'Thick Hide', '+2 defence against every blow.'),
  P('bear', 'b', 'bear_crush', 'Bonebreaker', 'Two-handed hits have a 30% chance to stun.'),
  P('bear', 'c', 'bear_cleave', 'Cleave', 'Two-handed attacks also hit a second foe for half damage.'),
  P('bear', 'd', 'bear_roar', 'War Roar', 'Start every battle Rallied (+30% damage for 2 turns).'),
  P('bear', 'e', 'bear_last', 'Last Stand', 'Below a quarter of your health, you deal +50% damage.'),
  P('bear', 'm', 'bear_master', 'Avalanche', 'Two-handed critical hits deal an extra third again.', { kind: 'master', skill: 12 }),
  P('cauldron', 'root', 'caul_herb', 'Herbalist', 'Gather two herbs from every patch instead of one.'),
  P('cauldron', 'a', 'caul_ox', 'Ox Draught', 'Learn the Ox Draught: Rally for 3 turns in battle.'),
  P('cauldron', 'b', 'caul_poison', 'Venomcraft', 'Learn the Poison Vial: a thrown poison that bleeds and weakens.'),
  P('cauldron', 'c', 'caul_potent', 'Potent Brews', 'Your potions heal 50% more.'),
  P('cauldron', 'd', 'caul_fire', 'Fire Flask', 'Learn the Fire Flask: 9 burning damage to every foe.'),
  P('cauldron', 'e', 'caul_batch', 'Double Batch', '30% chance each brew makes two.'),
  P('cauldron', 'm', 'caul_master', 'Grand Alchemist', 'Every potion you drink also cures bleeding and weakness and raises your guard.', { kind: 'master', skill: 12 }),
  P('tongue', 'root', 'tongue_haggle', 'Haggler', 'Buy 10% cheaper and sell for 15% more.'),
  P('tongue', 'a', 'tongue_silver', 'Silver Tongue', '+15% to inspire a champion in the Ordeal of Steel.'),
  P('tongue', 'b', 'tongue_palm', 'Open Palm', 'The jailer takes half the usual bribe.'),
  P('tongue', 'c', 'tongue_talk', 'Talk Down', 'A new choice with guards: talk your way out of a fine.'),
  P('tongue', 'd', 'tongue_kin', 'Friend of Every House', 'Every standing gain is one point bigger.'),
  P('tongue', 'm', 'tongue_master', 'Kingmaker', 'Champions you inspire are two levels stronger; hired champions cost half.', { kind: 'master', skill: 12 }),
  P('shadow', 'root', 'shadow_fingers', 'Light Fingers', 'Pickpocketing is 15% less likely to be caught.'),
  P('shadow', 'a', 'shadow_step', 'Quiet Step', 'Stealing and sneaking are 15% less likely to be caught.'),
  P('shadow', 'b', 'shadow_fence', 'Fence', 'Pickpocketing pays 50% more.'),
  P('shadow', 'c', 'shadow_lock', 'Lockpick', '+25% to slip out of a cell.'),
  P('shadow', 'd', 'shadow_ambush', 'Ambush', '30% chance each foe starts a battle stunned.'),
  P('shadow', 'e', 'shackle', 'The Shackle Star', 'A dark star: unlocks the Chain Trade. The houses and Elowen will judge you.', { kind: 'dark' }),
  P('shadow', 'm', 'shadow_master', 'Ghost', 'Your first crime each day is never caught.', { kind: 'master', skill: 12 }),
  P('hawk', 'root', 'hawk_draw', 'Steady Draw', 'Bow shots deal +3 damage.'),
  P('hawk', 'a', 'hawk_eagle', 'Eagle Eye', '+15% critical chance with a bow.'),
  P('hawk', 'b', 'hawk_pin', 'Pinning Shot', 'Bow shots have a 30% chance to stun.'),
  P('hawk', 'c', 'hawk_volley', 'Volley', 'A new battle command: loose 2 arrows at every foe (60% damage each).'),
  P('hawk', 'd', 'hawk_fletch', 'Fletcher', 'Half your arrows are recovered after each shot.'),
  P('hawk', 'e', 'hawk_hunt', 'Huntsman', '+3 marks from every battle won.'),
  P('hawk', 'm', 'hawk_master', 'Deadeye', 'Bow critical hits deal double instead of one and a half.', { kind: 'master', skill: 12 }),
];
/** Bridge stars: one for each pair of neighbours in the ring. */
const BRIDGES: { id: string; name: string; effect: string; cons: [ConId, ConId] }[] = [
  { id: 'br_warden', name: 'Warden’s Balance', effect: 'Sword + Bear: +1 attack and +1 defence with any melee weapon.', cons: ['sword', 'bear'] },
  { id: 'br_berserk', name: 'Berserker Brew', effect: 'Bear + Cauldron: drinking an Ox Draught also heals 12.', cons: ['bear', 'cauldron'] },
  { id: 'br_cup', name: 'The Poisoned Cup', effect: 'Cauldron + Tongue: before an Ordeal, poison your opponent’s cup during the parley (needs a Poison Vial).', cons: ['cauldron', 'tongue'] },
  { id: 'br_alibi', name: 'Smooth Alibi', effect: 'Tongue + Shadow: when caught, 40% chance to talk your way out entirely.', cons: ['tongue', 'shadow'] },
  { id: 'br_silent', name: 'Silent Shot', effect: 'Shadow + Hawk: your first bow shot each battle is a sure critical and stuns.', cons: ['shadow', 'hawk'] },
  { id: 'br_skirmish', name: 'Skirmisher', effect: 'Hawk + Sword: after a bow shot, your next melee attack deals +50%.', cons: ['hawk', 'sword'] },
];
/** Story stars: kindled by what you do, not bought. */
const STORY: { id: string; name: string; effect: string; kind: Kind; deeds: { dark?: number; kind?: number } }[] = [
  { id: 'cruel', name: 'The Cruel Star', effect: 'Kindled by 3 dark deeds: +20% damage against wounded foes (below half health).', kind: 'dark', deeds: { dark: 3 } },
  { id: 'mercy', name: 'The Merciful Star', effect: 'Kindled by 3 kind deeds: healing items and Elowen’s mending heal 50% more.', kind: 'virtue', deeds: { kind: 3 } },
  { id: 'oath', name: 'The Oathkeeper', effect: 'Kindled by 6 kind deeds: +10% to inspire a champion, and every standing gain is one point bigger.', kind: 'virtue', deeds: { kind: 6 } },
];

// ---- layout: a ring of constellations around a centre ----
export const SKY_C = { x: 310, y: 290, r: 152, k: 0.8 };
const ang = (i: number) => -Math.PI / 2 + (i * Math.PI) / 3;
const LOCAL: Record<string, [number, number]> = { root: [-46, 0], a: [-18, -27], b: [-18, 27], c: [13, -41], d: [16, 0], e: [13, 41], m: [46, 0] };
const NEEDS: Record<string, string[]> = { root: [], a: ['root'], b: ['root'], c: ['a'], d: ['a'], e: ['b'], m: ['d'] };
export function conCenter(c: ConId) {
  const i = CONS.findIndex((k) => k.id === c);
  return { x: SKY_C.x + Math.cos(ang(i)) * SKY_C.r, y: SKY_C.y + Math.sin(ang(i)) * SKY_C.r * SKY_C.k, a: ang(i) };
}
function build(): SkyStar[] {
  const out: SkyStar[] = [];
  for (const d of DEFS) {
    const c = conCenter(d.con!);
    const [u, v] = LOCAL[d.slot];
    const x = c.x + Math.cos(c.a) * u - Math.sin(c.a) * v;
    const y = c.y + Math.sin(c.a) * u + Math.cos(c.a) * v;
    const byslot = (s: string) => DEFS.find((k) => k.con === d.con && k.slot === s)!.id;
    out.push({ ...d, kind: d.kind ?? 'perk', needs: NEEDS[d.slot].map(byslot), x, y });
  }
  for (const b of BRIDGES) {
    const i = CONS.findIndex((k) => k.id === b.cons[0]);
    const a = ang(i) + Math.PI / 6;
    const root = (c: ConId) => DEFS.find((k) => k.con === c && k.slot === 'root')!.id;
    out.push({ id: b.id, name: b.name, effect: b.effect, kind: 'bridge', cons: b.cons, needs: [root(b.cons[0]), root(b.cons[1])], x: SKY_C.x + Math.cos(a) * 138, y: SKY_C.y + Math.sin(a) * 138 * SKY_C.k });
  }
  STORY.forEach((s, i) => out.push({ ...s, needs: [], x: SKY_C.x + (i - 1) * 38, y: SKY_C.y + (i === 1 ? -14 : 12) }));
  return out;
}
export const STARS: SkyStar[] = build();
export const starById = (id: string) => STARS.find((s) => s.id === id);

// ---- state ----
export interface SkyState { v: 1; skills: { sword: number; bear: number }; deeds: { dark: number; kind: number }; dayCrime?: number }
export function sky(): SkyState {
  const p = progress() as unknown as { sky?: SkyState; stars: string[]; perkPoints: number; core: Record<string, number> };
  if (!p.sky) {
    // migrate Round 1-7 saves: old stars map into the sky, plain stat stars refund their point
    const old = p.stars;
    const next: string[] = [];
    for (const id of old) {
      if (id === 'tier2') next.push('bear_grip');
      else if (id === 'shackle') { next.push('shackle'); if (!next.includes('shadow_fingers')) next.push('shadow_fingers'); }
      else if (id === 'brawn2' || id === 'dex2') p.perkPoints++;
    }
    p.stars = [...new Set(next)];
    p.sky = { v: 1, skills: { sword: 5, bear: 5 }, deeds: { dark: 0, kind: 0 } };
    const own = houseCon();
    const root = own && STARS.find((s) => s.con === own && s.needs.length === 0 && s.kind === 'perk');
    if (root && !p.stars.includes(root.id)) p.stars.push(root.id);
    Save.write();
  }
  return p.sky;
}
export const perk = (id: string) => { sky(); return progress().stars.includes(id); };
export function houseCon(): ConId | undefined {
  const h = Save.data.hero?.house;
  return CONS.find((c) => c.house === h)?.id;
}

/** Skill level (grows by use). Speech, Sneak, Ranged and Alchemy are the old side stats. */
export function skill(c: ConId): number {
  const p = progress();
  const s = sky();
  if (c === 'sword' || c === 'bear') return s.skills[c];
  if (c === 'tongue') return p.side.speech;
  if (c === 'hawk') return p.side.ranged;
  if (c === 'cauldron') return p.side.alchemy;
  return Math.max(p.side.sneak, p.side.pickpocket);
}
/** Use a skill. Every 5 whole levels the sky notices and grants a perk point. Returns a note or ''. */
export function train(c: ConId, amt: number): string {
  const p = progress();
  const before = skill(c);
  const s = sky();
  const add = (v: number) => Math.round((v + amt) * 100) / 100;
  if (c === 'sword' || c === 'bear') s.skills[c] = add(s.skills[c]);
  else if (c === 'tongue') p.side.speech = add(p.side.speech);
  else if (c === 'hawk') p.side.ranged = add(p.side.ranged);
  else if (c === 'cauldron') p.side.alchemy = add(p.side.alchemy);
  else p.side.sneak = add(p.side.sneak);
  const after = skill(c);
  let note = '';
  if (Math.floor(after / 5) > Math.floor(before / 5)) { p.perkPoints++; note = `${CONS.find((k) => k.id === c)!.name} grows to ${Math.floor(after)}: +1 perk point.`; }
  Save.write();
  return note;
}

export function starCost(s: SkyStar) {
  const base = s.kind === 'master' || s.kind === 'bridge' ? 2 : 1;
  const own = houseCon();
  const mine = s.con === own || (s.cons && own && s.cons.includes(own));
  return Math.max(1, base - (mine ? 1 : 0));
}
export type StarState = 'lit' | 'open' | 'locked';
export function starState(s: SkyStar): StarState {
  const p = progress();
  sky();
  if (p.stars.includes(s.id)) return 'lit';
  if (s.kind === 'virtue' || (s.kind === 'dark' && s.deeds)) return 'locked';
  return s.needs.every((n) => p.stars.includes(n)) ? 'open' : 'locked';
}
export function whyLocked(s: SkyStar): string {
  if (s.deeds) { const d = sky().deeds; return s.deeds.dark ? `Kindled only by dark deeds (${d.dark}/${s.deeds.dark}).` : `Kindled only by kind deeds (${d.kind}/${s.deeds.kind}).`; }
  const miss = s.needs.filter((n) => !progress().stars.includes(n)).map((n) => starById(n)!.name);
  return miss.length ? `Light ${miss.join(' and ')} first.` : '';
}
export function lightStar(s: SkyStar): string | null {
  const p = progress();
  const st = starState(s);
  if (st === 'lit') return 'That star already burns.';
  if (st === 'locked') return whyLocked(s) || 'Locked.';
  if (s.skill && s.con && skill(s.con) < s.skill) return `Needs ${CONS.find((c) => c.id === s.con)!.name} skill ${s.skill} (yours: ${Math.floor(skill(s.con))}). Skills grow by use.`;
  const cost = starCost(s);
  if (p.perkPoints < cost) return `Needs ${cost} perk point${cost > 1 ? 's' : ''}. Each level earns one.`;
  p.perkPoints -= cost;
  p.stars.push(s.id);
  Save.write();
  return null;
}

/** Dark and kind deeds kindle story stars. Returns the names of stars that just lit. */
export function markDeed(k: 'dark' | 'kind'): string[] {
  const s = sky();
  s.deeds[k]++;
  const p = progress();
  const lit: string[] = [];
  for (const st of STARS) {
    if (!st.deeds || p.stars.includes(st.id)) continue;
    const ok = (st.deeds.dark ?? 0) <= s.deeds.dark && (st.deeds.kind ?? 0) <= s.deeds.kind;
    if (ok) { p.stars.push(st.id); lit.push(st.name); }
  }
  Save.write();
  return lit;
}
/** Ghost: the first crime each day is never caught. */
export function ghostFree(day: number) {
  if (!perk('shadow_master')) return false;
  const s = sky();
  if (s.dayCrime === day) return false;
  s.dayCrime = day;
  Save.write();
  return true;
}
/** Extra standing on gains (Friend of Every House, the Oathkeeper). */
export const standingBonus = () => (perk('tongue_kin') ? 1 : 0) + (perk('oath') ? 1 : 0);

/** Which constellation trains when you fight with this weapon. */
export const weaponClass = (weapon: string): ConId => (/bow$/.test(weapon) ? 'hawk' : weapon === 'greatsword' ? 'bear' : 'sword');
