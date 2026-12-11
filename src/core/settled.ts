import type { Entry } from './lore';
import { ASHED_LAND, CURRENCY, FOES, FOLK, GIRL, HELD, HORSE_BREEDS, KNIGHT, MOM, ORDER, REALM, TOURNEY, BANDITS } from './names';
import { HOUSES } from './houses';

/**
 * Round 6: every open item in the codex now has a name or a number. `held` = still waiting for
 * Jacob's rules or a deliberate mystery of the scripts; shown as "Still to come" / "A mystery".
 */
type Fix = { name?: string; sub?: string; add: string[]; held?: string[] };
const F = FOLK;
const lands = (id: keyof typeof FOLK, where: string): Fix => ({ add: [`Capital: ${F[id].capital}, seat of ${F[id].ruler}. Landmark: ${F[id].landmark}.`, `First village: ${F[id].village}, on the edge of ${F[id].wild}. Where: ${where}.`] });

export const SETTLED: Record<string, Fix> = {
  house_baylor: { add: ['Sworn enemy: House Sisaliss. Baylor calls them snakes in the grass; any friend of Sisaliss is no friend of Baylor (a gain with one costs standing with the other).'] },
  house_sisaliss: { add: ['Sworn enemy: House Baylor. Sisaliss calls them brutes with swords for brains; any friend of Baylor is no friend of Sisaliss (a gain with one costs standing with the other).'] },
  house_embera: { add: ['Favoured weapons: flame-tempered falchions and war-hammers, forged in Emberhold.'] },
  houses_standing: { add: ['Standing runs 0-100 and every house starts at 50. Honoured 85+, Trusted 70+, Friendly 58+, Neutral 42+, Distrusted 25+, Hated below 25.', 'House Baylor and House Sisaliss are sworn enemies: a gain with one costs three quarters as much with the other.'] },
  standing_rules: { sub: 'How deeds move standing', add: ['Small favours (carrying baskets, watering a goat, freeing a cart) earn +1 to +6, once a day each. Big deeds earn more.', 'Some choices please one house and anger another: siding in a quarrel, backing or waiving a toll. The coloured notices show both sides.', 'Distrusted (41 or less) and caught again means the cells. Trusted (70+) earns 10% off at the merchant.'] },
  realm: { name: `The Realm of ${REALM}, 1200 AD`, add: [`Six lands under one broken crown. Crossing ${REALM} on horseback takes about twelve days.`, 'Fast travel: carters ride between known villages for a few marks.', 'Borders: each has a toll gate; travellers Hated by that house are turned back.'] },
  land_baylor: lands('baylor', 'the south'),
  land_sisaliss: lands('sisaliss', 'the east'),
  land_walton: lands('walton', 'the western coast'),
  land_embera: lands('embera', 'the far north'),
  land_mithius: lands('mithius', 'the north-western mountains'),
  land_chosen: lands('chosen', 'an island in the southern sea'),
  land_ashed: { name: `Land of the Ashed: ${ASHED_LAND}`, add: [`${ASHED_LAND}: a grey, smouldering waste sealed behind the mountains. Nobody who maps it comes back.`], held: ['Who "another" is, and what truly causes the burning, stay a mystery of the scripts.'] },
  b_ashed: { add: ['They fight only when cornered and never speak. They burn from within, and their ash smells of iron.'], held: ['Their source and full history are a deliberate mystery.'] },
  b_bandits: { name: `Bandits of ${BANDITS}`, sub: 'Road gangs', add: [`${BANDITS[0].toUpperCase()}${BANDITS.slice(1)} paint their palms red. Bruisers (tanks, 20 HP, heavy club) shield their friends; Cutpurses (strikers, 13 HP, knives) hunt the weakest and cause bleeding. They camp in the wilds in every season.`] },
  b_wildlife: { add: ['Wolves (winter), boar (autumn), stags (spring), sand vipers (Baylor lands), ice bears (the north) and carrion crows (everywhere).'] },
  b_field: { name: 'The Two Foes in the Field', sub: `${FOES.brute} and ${FOES.cut}`, add: [`${FOES.brute}: a hulking Red Hand bruiser with a cudgel and a torn ear. ${FOES.cut}: a quick, thin cutthroat with a hooked knife.`] },
  b_unknown_1: { name: 'Dune Stalker', sub: 'Baylor lands · not yet met', add: ['A sand-coloured hunting cat that waits under dunes. Fast; strikes the weakest.'] },
  b_unknown_2: { name: 'Barrow Wight', sub: 'Mithius stonelands · not yet met', add: ['A cold thing in old armour that guards the burial mounds of the Barrowmoor.'] },
  w_rules: { add: ['The level and stat gates shown in the Journal are the real ones.'] },
  w_embera: { name: 'Emberforged Arms', sub: 'House Embera', add: ['Flame-tempered falchions and war-hammers. They hit hard and burn a little: the Ember Strike skill.'] },
  w_poison: { add: ['Viperbite oil is rubbed on a blade at a whetstone; it lasts one fight. Poise resists it. Unlocks at level 5.'] },
  s_status: { add: ['Bleed: 2 damage a turn for 3 turns (a Bandage cures it). Stun: lose 1 turn. Weak: hit softer for 3 turns. Rally: hit 30% harder for 2 turns. Guard: half damage for 1 turn.'] },
  c_tree: { add: ['Respec at any shrine of the Dawn Temple for 50 marks.'] },
  c_first: { name: 'The Squire', sub: 'The first constellation', add: ['The Squire: the stars every knight starts under.'] },
  c_unknown: { name: 'The Lion, the Serpent, the Lantern…', sub: 'Constellations to come', add: ['The Lion (Brawn), the Serpent (Dexterity), the Lantern (healing), the Crow (stealth), the Forge (weapons) and the Tide (travel).'] },
  se_spring: { add: ['Spring rain turns roads to mud: walking is a little slower.'] },
  se_summer: { add: [`Summer is tourney season: ${TOURNEY} rides on the road.`] },
  se_autumn: { add: ['Autumn leaves fall and the harvest is in: merchants are well stocked.'] },
  se_winter: { add: ['Winter snow and frost slow you down, except in the north where folk are used to it.'] },
  se_rules: { add: ['Two days without sleep: −2 Vigor until you rest. A winter night outdoors without a cloak: −1 HP an hour. A wool cloak or furs keep the cold off.'] },
  p_mom: { name: `Mom (${MOM})`, add: [`${MOM}: warm, busy, always one step ahead of the alarm clock.`] },
  p_hero: { add: ['A boy pulled into the book, now a hedge knight: no lands, no lord, only a name to earn.'] },
  p_girl: { name: `${GIRL.name}, the Rescued Girl`, add: [`${GIRL.look}`, 'In a fight she mends wounds, rallies you and throws stones. She never fights on the front line and can never die.'], held: ['The larger reveal behind her rescue stays a mystery for now.'] },
  p_another: { held: ['"Another" is unknown by design: the scripts keep it a mystery.'], add: [] },
  p_clergy: { add: [`The doctors are ${ORDER.doctors}; the high priests serve ${ORDER.priests}, whose shrines stand in every land.`] },
  p_trainers: { add: [`In your first village: ${HOUSES.map((h) => `${F[h.id].merchant} (${F[h.id].village})`).slice(0, 3).join(', ')} and others. Prices are fixed; Trusted customers get 10% off.`] },
  sys_horses: { sub: 'Breeds, coats and riding', add: [`Breeds: ${HORSE_BREEDS.join(', ')}. A horse costs 40 ${CURRENCY.many}.`] },
  land_first: { name: 'The First Homeland', sub: 'Your own house’s land', add: ['Your first homeland is your own house’s land.', ...HOUSES.map((h) => `${h.name}: the village of ${F[h.id].village}. ${F[h.id].elder}, ${F[h.id].merchant} the merchant, ${F[h.id].guard} at the gate, and ${F[h.id].villager}.`)] },
  sys_battle: { sub: 'Turn-based party tactics', add: ['Each house has one skill (shown in battle). Bruisers protect; cutpurses hunt. Winning on the road gives 45 XP and 6-11 marks.'] },
  sys_coin: { name: 'Marks & Merchants', sub: `The realm's silver ${CURRENCY.one}`, add: [`The ${CURRENCY.one} is a thin silver coin stamped with a broken crown. Prices are fixed; far lands pay up to a fifth more for foreign goods.`] },
  sys_crime: { add: ['These odds and penalties are the real rules.'] },
  sys_time: { add: ['A day lasts 8 real minutes; each season lasts 2 days.'] },
  sys_prison: { add: [`The cells: 1 day per offence. The jailer's bribe is 20 marks.`, `${HELD.ordeal}: when you are accused, you may demand trial by combat instead of the cells. Petty crimes (theft) face the accuser's guard (Lv 2); serious crimes (the Chain Trade) face the house champion (Lv 6).`, 'Name your champion: fight yourself; hire Brann the Sellsword (Lv 3, 36 marks) or Ser Odo Greyhelm (Lv 6, 72 marks), the price set by level; or inspire a champion with a speech. The speech chance (shown on screen) is 30% plus your Speech skill and your standing with that house; a failed speech still trains Speech.', 'Win and the charge is cleared. Lose and you die: game over.'] },
  sys_slavery: { name: `${HELD.chainTrade}`, add: ['Captives handed over for justice go to the magistrate; sold captives go to the quarries.', `${HELD.chainTrade} is locked until you light the Shackle Star in the journal's constellation. Then you may knock out a villager (sneak decides the odds) and sell them at the hidden Chain Camp in the far wilds for 45 marks.`, 'The cost: a big standing hit with that house (−18, −6 more on sale), the Ordeal or the cells if caught (a serious crime), and Elowen\'s trust. At low trust she grows afraid of you; below 20 she will not fight at your side.', 'Anyone may raid the Chain Camp to free the captives (once a day): +4 with your house, +5 with two others, and Elowen\'s trust grows.'] },
  sys_mounted: { add: ['These are the real mounted numbers. A rider can be unhorsed only in the joust.'] },
  sys_tourney: { name: `Jousting: ${TOURNEY}`, sub: 'Summer tourney', add: [`Rivals: ${HOUSES.map((h) => KNIGHT[h.id]).join(', ')}.`, 'The Grand Melee and the Archery Butts are held in later summers.', `Trial by combat is the ${HELD.ordeal.replace(/^the /, '')}: see Prison.`] },
};

export function settle(e: Entry): Entry {
  const f = SETTLED[e.id];
  const out: Entry = { ...e, placeholderNote: undefined };
  if (f) {
    if (f.name) out.name = f.name;
    if (f.sub) out.sub = f.sub;
    out.body = [...e.body, ...f.add];
  }
  out.tbd = (f?.held ?? []).map((x) => x[0].toUpperCase() + x.slice(1));
  out.body = out.body.map((b) => b.replace(/\s*\((?:build )?placeholders?[^)]*\)/gi, '').replace(/ \(TBD\)/g, ''));
  out.status = out.tbd.length ? 'partial' : 'defined';
  out.sub = out.sub?.replace(/ ?· placeholder.*$/i, '').replace(/^Placeholder$/i, 'Not yet met');
  return out;
}
