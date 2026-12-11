import { CONS, STARS, starById } from '../systems/sky';
import { HOUSES, houseById, type HouseId } from './houses';
import { CORE_STATS, SIDE_STATS, WEAPONS } from '../systems/progress';

/**
 * World codex content. SOURCE OF TRUTH = the two design scripts only
 * (doc1 = "Complete Design Script", doc2 = "Design Script / Build Document").
 * Nothing here is invented canon: anything the scripts do not define is listed in `tbd`
 * and rendered as an explicit "TBD" block.
 */
export type SectionId = 'houses' | 'lands' | 'bestiary' | 'weapons' | 'stats' | 'stars' | 'seasons' | 'people';

/** When an entry becomes readable (everything is readable in "show all" mode). */
export type Unlock =
  | 'always'      // available from the title screen
  | 'ch1'         // a story has been started
  | 'hero'        // the character has been created (Chapter 2)
  | `own:${HouseId}` // the player belongs to this house
  | `flag:${string}` // a save flag is set (e.g. fieldWon)
  | 'story';      // needs a story beat that is not built yet / not defined in the scripts

export interface Entry {
  id: string;
  section: SectionId;
  name: string;
  sub?: string;
  /** texture key for the illustration */
  icon: string;
  /** house id: draw the big pixel sigil + banner art instead of an icon */
  house?: HouseId;
  body: string[];
  /** what the scripts leave open for this entry */
  tbd?: string[];
  /** 'defined' = fully from the scripts, 'partial' = named/sketched only, 'tbd' = placeholder */
  status: 'defined' | 'partial' | 'tbd';
  unlock: Unlock;
  /** how to find it, shown while it is locked */
  hint?: string;
  /** a build placeholder (not script canon) is shown: label it */
  placeholderNote?: string;
}

export const SECTIONS: { id: SectionId; name: string; icon: string }[] = [
  { id: 'houses', name: 'Houses', icon: 'sigil_baylor' },
  { id: 'lands', name: 'Lands', icon: 'land_walton' },
  { id: 'bestiary', name: 'Bestiary', icon: 'ic_ashed' },
  { id: 'weapons', name: 'Weapons', icon: 'ic_greatsword' },
  { id: 'stats', name: 'Stats', icon: 'ic_vigor' },
  { id: 'stars', name: 'Constellations', icon: 'ic_constellation' },
  { id: 'seasons', name: 'Seasons', icon: 'ic_summer' },
  { id: 'people', name: 'People', icon: 'ic_mom' },
];

const L = (section: SectionId, id: string, rest: Omit<Entry, 'id' | 'section'>): Entry => ({ id, section, ...rest });

// ---------- HOUSES ----------
const HOUSE_TEXT: Record<HouseId, { body: string[]; tbd?: string[] }> = {
  baylor: {
    body: ['Temperament: strength and boldness.', 'Weapons: greatswords, battle axes, maces and two-handed weapons.', 'Homeland: a temperate, moderate desert.'],
  },
  sisaliss: {
    body: ['Temperament: cunning, intelligent, manipulative.', 'Weapons: quickblades and whips; masters of Dexterity.', 'Homeland: Asia-like long-grass lands.'],
  },
  walton: {
    body: ['Temperament: passive, rich, liberal.', 'Weapons: bows and ranged weapons; masters of distance.', 'Homeland: a paradise city.'],
  },
  embera: {
    body: ['Temperament: fiery, brazen, unruly.', 'Homeland: the cold, "the top of the world".'],
    tbd: ['Favoured weapons: the scripts do not name any yet.'],
  },
  mithius: {
    body: ['Temperament: a dark-magic culture that worships the dark arts and is skilled at all of them.', 'Weapons: whips, but heavy magic, curses above all.', 'Homeland: gothic, low-wealth stone buildings; some people live underground.'],
  },
  chosen: {
    body: ['Power: talismans, healing and blessings, holy spells.', 'Homeland: a small island country known only as the "Land of the Gods". Tropical, almost.'],
  },
};
const HOUSE_COMMON_TBD = ['House standing is tracked separately for all six houses (numbers TBD).'];
const houseEntries = HOUSES.map((h) =>
  L('houses', `house_${h.id}`, {
    name: h.name, sub: `"${h.motto}"`, icon: `sigil_${h.id}`, house: h.id, status: h.id === 'embera' ? 'partial' : 'defined', unlock: 'hero',
    body: HOUSE_TEXT[h.id].body, tbd: [...(HOUSE_TEXT[h.id].tbd ?? []), ...HOUSE_COMMON_TBD.slice(0, 0)],
    hint: 'Choose your house at character creation.',
  }));
const houseGeneral = L('houses', 'houses_standing', {
  name: 'House standing', sub: 'How the six houses see you', icon: 'ic_poise', status: 'partial', unlock: 'hero',
  body: [
    'Deeds raise or lower your standing with each house separately. Help one house and another may hear about it.',
    'A house’s common weapons should be common in its lands, taught by its people and gated by its trainers.',
    'Your own house is an identity choice first: it sets starting sympathies and standing.',
  ],
  tbd: ['Standing numbers, thresholds and consequences.'],
});

// ---------- LANDS ----------
const land = (id: HouseId, name: string, sub: string, body: string[], tbd: string[]): Entry =>
  L('lands', `land_${id}`, { name, sub, icon: `land_${id}`, status: 'partial', unlock: `own:${id}`, body, tbd, hint: 'Belongs to a house. Learn of it as you meet its people.' });
const LAND_TBD = ['Towns, rulers and landmarks.', 'Where it sits on the map.'];
const landEntries: Entry[] = [
  L('lands', 'realm', {
    name: 'The Realm, 1200 AD', sub: 'A kingdom divided', icon: 'land_walton', status: 'partial', unlock: 'hero',
    body: [
      'A kingdom divided between six great houses, in the year 1200.',
      'One continuous open map connects the six known house lands. A world map with fog of war and discovered locations is intended.',
      'The world holds villages, cities, castles, taverns, shops, farms, forests, caves, dungeons, bandit camps and military sites.',
      'Each homeland is a biome, and seasons change all of them.',
    ],
    tbd: ['Exact map scale.', 'Fast travel (whether it exists, and its limits).', 'Border enforcement and regional travel limits.'],
  }),
  land('baylor', 'Baylor Lands', 'Temperate / moderate desert', ['Home of House Baylor.', 'Biome: temperate, moderate desert.'], LAND_TBD),
  land('sisaliss', 'Sisaliss Grasslands', 'Asia-like long-grass lands', ['Home of House Sisaliss.', 'Biome: Asia-like long-grass lands.'], LAND_TBD),
  land('walton', 'Walton Paradise', 'A paradise city', ['Home of House Walton.', 'Biome: a paradise city.'], LAND_TBD),
  land('embera', 'The Top of the World', 'The cold north', ['Home of House Embera.', 'Biome: the frozen "top of the world". Winter cold is felt most here.'], LAND_TBD),
  land('mithius', 'Mithius Stonelands', 'Gothic stone and underground', ['Home of House Mithius.', 'Biome: gothic, low-wealth stone buildings; some residents live underground.'], LAND_TBD),
  land('chosen', 'The Land of the Gods', 'A small tropical island country', ['Home of the House of the Chosen.', 'Biome: a small island country known only as the "Land of the Gods". Tropical, almost.'], LAND_TBD),
  L('lands', 'land_ashed', {
    name: 'Land of the Ashed', sub: 'The seventh land · hidden', icon: 'land_ashed', status: 'partial', unlock: 'story',
    hint: 'Hidden until a story beat the scripts have not defined.',
    body: [
      'A seventh land exists but is initially hidden from the player.',
      'Its people, the Ashed, are a scorned group of creatures touched by "another", an entity whose identity and nature remain unknown.',
      'The Ashed suffer a spreading disease that makes their bodies burn from the inside out through internal combustion. High Priests and doctors have never found a logical explanation.',
    ],
    tbd: ['Its location, look and biome.', 'Its history and how the player finds it.', 'The identity of "another" and the ultimate cause of the disease (intentionally undefined).'],
  }),
];

// ---------- BESTIARY (scripts define almost none: placeholders are marked) ----------
const BEAST_TBD_COMMON = ['Appearance, stats, attacks and loot.', 'Where it lives and in which seasons.'];
const bestiary: Entry[] = [
  L('bestiary', 'b_ashed', {
    name: 'The Ashed', sub: 'Scorned creatures touched by "another"', icon: 'ic_ashed', status: 'partial', unlock: 'story',
    hint: 'Hidden until the seventh land is found.',
    body: ['A scorned group of creatures touched by "another".', 'A spreading disease makes their bodies burn from the inside out. No priest or doctor has explained it.'],
    tbd: ['Whether they fight, speak or flee.', ...BEAST_TBD_COMMON, 'Source and full history of the Ashed (intentionally undefined).'],
  }),
  L('bestiary', 'b_bandits', {
    name: 'Bandits', sub: 'Named in the scripts · placeholder roles', icon: 'ic_bandit', status: 'partial', unlock: 'flag:fieldWon',
    hint: 'Fight bandits in the opening battle.',
    placeholderNote: 'The Brute (Tank), Cutthroat (Striker) and the camp’s stragglers are build placeholders.',
    body: ['The world is populated by living NPCs with routines, including bandits. Bandit camps are listed among the places in the world.', 'Events can happen without the player triggering them.'],
    tbd: ['Types, roles and numbers.', ...BEAST_TBD_COMMON],
  }),
  L('bestiary', 'b_wildlife', {
    name: 'Wildlife', sub: 'Named in the scripts only', icon: 'ic_wildlife', status: 'partial', unlock: 'story',
    hint: 'No wildlife encounters are built yet.',
    body: ['Wildlife is listed among the things that live in the world, alongside merchants, patrols and bandits.'],
    tbd: ['Every species.', ...BEAST_TBD_COMMON],
  }),
  L('bestiary', 'b_field', {
    name: 'The Two Foes in the Field', sub: 'The opening field battle · placeholder bandits', icon: 'ic_captors', status: 'partial', unlock: 'flag:fieldWon',
    hint: 'Met in the opening field battle.',
    body: ['After emerging from the book, the player wakes in a field during a battle, captured while travelling toward their house’s homeland. After defeating two enemies, the player rescues a little girl.', 'In the build they are a Bandit Brute (Tank: shields a wounded ally, heavy swings that can stun) and a Bandit Cutthroat (Striker: hunts the weakest, dirty cuts cause bleeding).'],
    tbd: ['Who the two enemies really are.', 'Their look, weapons and roles.'],
    placeholderNote: 'Bandits stand in for the two foes until the scripts define them. Their stats are build placeholders.',
  }),
  L('bestiary', 'b_unknown_1', {
    name: 'Undiscovered Creature', sub: 'Placeholder', icon: 'ic_unknown', status: 'tbd', unlock: 'story',
    hint: 'The scripts define no named creature list.',
    body: ['The scripts intend enemies with roles and battlefield awareness, and regional danger, but they do not define any creature.'],
    tbd: ['The creature list.', 'Enemy roles and stats.', ...BEAST_TBD_COMMON, 'Boss rules.'],
  }),
  L('bestiary', 'b_unknown_2', {
    name: 'Undiscovered Creature', sub: 'Placeholder', icon: 'ic_unknown', status: 'tbd', unlock: 'story',
    hint: 'The scripts define no named creature list.', body: ['Reserved. Nothing is defined for this entry.'], tbd: BEAST_TBD_COMMON,
  }),
];

// ---------- WEAPONS ----------
const gate = (type: string) =>
  WEAPONS.filter((w) => w.type.toLowerCase().includes(type.toLowerCase())).map((w) => {
    const r = [`Lv ${w.level}`];
    if (w.stat) r.push(`${CORE_STATS.find((c) => c.id === w.stat!.id)!.name} ${w.stat.min}`);
    if (w.star) r.push(`star: ${starById(w.star)?.name ?? w.star}`);
    return `In-game placeholder: ${w.name} (${r.join(', ')})`;
  });
const W_TBD = ['Exact damage, range, level and stat requirements (the numbers here are build placeholders).'];
const weapon = (id: string, name: string, sub: string, icon: string, body: string[], keys: string[], status: Entry['status'] = 'partial', unlock: Unlock = 'hero'): Entry => ({
  id: `w_${id}`, section: 'weapons', name, sub, icon, status, unlock, hint: 'Choose a house, then train.',
  body: [...body, ...keys.flatMap(gate)], tbd: W_TBD,
  placeholderNote: keys.some((k) => gate(k).length) ? 'The listed in-game weapon and its gates are placeholders, not script canon.' : undefined,
});
const weaponEntries: Entry[] = [
  L('weapons', 'w_rules', {
    name: 'How weapons are earned', sub: 'Level, stat and star gates', icon: 'ic_poise', status: 'defined', unlock: 'hero', hint: 'Choose a house first.',
    body: [
      'Weapons have level requirements to unlock and use. A greatsword is not just expensive: the player must have earned it.',
      'Higher-level Dexterity weapons also require Dexterity, on top of level.',
      'A star in a constellation can unlock a stronger tier of a weapon type.',
      'A house’s common weapons are common in its lands, taught by its people and gated by its trainers.',
    ],
    tbd: ['The level and stat table for every weapon.'],
  }),
  weapon('greatsword', 'Greatswords', 'House Baylor · two-handed', 'ic_greatsword', ['A favoured weapon of House Baylor.'], ['greatsword']),
  weapon('axe', 'Battle Axes', 'House Baylor', 'ic_battleaxe', ['A favoured weapon of House Baylor.'], []),
  weapon('mace', 'Maces', 'House Baylor', 'ic_mace', ['A favoured weapon of House Baylor.'], ['mace']),
  weapon('twohand', 'Two-Handed Weapons', 'House Baylor', 'ic_maul', ['Baylor’s heavy, two-handed arms.'], []),
  weapon('quick', 'Quickblades', 'House Sisaliss · Dexterity', 'ic_quickblade', ['A weapon of House Sisaliss, masters of Dexterity.'], ['quickblade']),
  weapon('whip', 'Whips', 'Houses Sisaliss and Mithius', 'ic_whip', ['Used by both House Sisaliss and House Mithius.'], []),
  weapon('bow', 'Bows & Ranged', 'House Walton', 'ic_bow', ['House Walton are masters of distance.'], ['bow']),
  weapon('holy', 'Talismans & Holy Spells', 'House of the Chosen', 'ic_talisman', ['Talismans, healing and blessings, holy spells.'], []),
  weapon('curse', 'Heavy Magic & Curses', 'House Mithius', 'ic_curse', ['Curses above all, in a culture skilled at every dark art.'], []),
  L('weapons', 'w_embera', {
    name: 'Embera Weapons', sub: 'Not defined', icon: 'ic_unknown', status: 'tbd', unlock: 'hero', hint: 'Choose a house first.',
    body: ['The scripts do not say what House Embera favours.'], tbd: ['Favoured weapons of House Embera.'],
  }),
  L('weapons', 'w_poison', {
    name: 'Poisoned Arms', sub: 'Named in the systems list', icon: 'ic_alchemy', status: 'partial', unlock: 'story', hint: 'A later system.',
    body: ['Poison weapons and arrows are on the foundation systems list.', 'Poison is also one of the status effects named for combat.'], tbd: ['How poison is applied and resisted (Poise resists poison).', 'Unlock timing.'],
  }),
];

// ---------- STATS ----------
const CORE_ICON: Record<string, string> = { dex: 'dex', faith: 'faith', occult: 'occult', brawn: 'brawn', luck: 'luck', vigor: 'vigor', int: 'intel', poise: 'poise' };
const SIDE_ICON: Record<string, string> = { speech: 'speech', pickpocket: 'pickpocket', sneak: 'sneak', ranged: 'ranged', alchemy: 'alchemy', enchanting: 'enchant', move: 'boot' };
const statEntries: Entry[] = [
  ...CORE_STATS.map((s) => L('stats', `s_${s.id}`, {
    name: s.name, sub: 'Core stat', icon: `ic_${CORE_ICON[s.id]}`, status: 'defined', unlock: 'hero', hint: 'Opens with your character.',
    body: [s.desc], tbd: s.id === 'vigor' || s.id === 'brawn' ? ['Exact numbers and growth rates.'] : undefined,
  })),
  ...SIDE_STATS.map((s) => L('stats', `s_${s.id}`, {
    name: s.name, sub: `Side stat · ${s.group}`, icon: `ic_${SIDE_ICON[s.id]}`, status: 'partial', unlock: 'hero', hint: 'Opens with your character.',
    body: [`A side stat in the ${s.group.toLowerCase()} group. It grows by use.`], tbd: ['What it governs in numbers; the exact skill list.'],
  })),
  L('stats', 's_status', {
    name: 'Status Effects', sub: 'Combat conditions', icon: 'ic_curse', status: 'partial', unlock: 'hero', hint: 'Opens with your character.',
    body: ['A deep status-effect system is intended: poison, bleeding, burns, curses and disease. Poise gives resistance to curses, poison and magic.'],
    tbd: ['Durations, stacking and cures.'],
  }),
];

// ---------- CONSTELLATIONS ----------
const starEntries: Entry[] = [
  L('stars', 'c_tree', {
    name: 'The Night Sky', sub: 'Every skill in one sky', icon: 'ic_constellation', status: 'defined', unlock: 'hero', hint: 'Opens with your character.',
    body: [
      'Abilities live in one night sky of six constellations, in the manner of Skyrim’s skill stars: the Sword, the Bear, the Cauldron, the Tongue, the Shadow and the Hawk.',
      'Skills grow by use: swing a sword and the Sword grows; brew and the Cauldron grows. Every 5 skill levels the sky grants a perk point, and so does every character level. Points can be spent anywhere.',
      'Most stars cost 1 point; masters and bridge stars cost 2. Your house’s constellation glows brighter, its first star is lit for free, and its stars cost one point less.',
      'Master stars also need that skill at 12. Open the sky from the journal (C) or the pause menu.',
    ],
  }),
  ...CONS.map((c) => L('stars', `c_${c.id}`, {
    name: c.name, sub: `${c.style} · favoured by ${houseById(c.house).name}`, icon: 'ic_constellation', status: 'defined', unlock: 'hero', hint: 'Opens with your character.',
    body: STARS.filter((s) => s.con === c.id).map((s) => `${s.name}${s.kind === 'master' ? ' (master)' : s.kind === 'dark' ? ' (dark star)' : ''}: ${s.effect}`),
  })),
  L('stars', 'c_bridges', {
    name: 'Bridge Stars', sub: 'Where neighbouring constellations touch', icon: 'ic_constellation', status: 'defined', unlock: 'hero', hint: 'Opens with your character.',
    body: ['Each bridge needs the first star of both neighbours and costs 2 points.', ...STARS.filter((s) => s.kind === 'bridge').map((s) => `${s.name}: ${s.effect}`)],
  }),
  L('stars', 'c_story', {
    name: 'Stars of Deeds', sub: 'Dark and virtuous stars', icon: 'ic_constellation', status: 'defined', unlock: 'hero', hint: 'Opens with your character.',
    body: ['These stars cannot be bought. Your choices kindle them. Dark deeds: the Chain Trade, selling captives, theft. Kind deeds: freeing captives, favours, honest justice, helping travellers.', ...STARS.filter((s) => s.deeds).map((s) => `${s.name}: ${s.effect}`)],
  }),
];

// ---------- SEASONS ----------
const seasonEntries: Entry[] = [
  L('seasons', 'se_spring', { name: 'Spring', sub: 'Mud', icon: 'ic_spring', status: 'partial', unlock: 'hero', hint: 'Opens with your character.', body: ['Spring brings mud.'], tbd: ['Its effect on travel, dress and each homeland (numbers).'] }),
  L('seasons', 'se_summer', { name: 'Summer', sub: 'Tourneys', icon: 'ic_summer', status: 'partial', unlock: 'hero', hint: 'Opens with your character.', body: ['Summer is the season of tourneys.'], tbd: ['Tourney rules, dates and rewards.'] }),
  L('seasons', 'se_autumn', { name: 'Autumn', sub: 'Harvests', icon: 'ic_autumn', status: 'partial', unlock: 'hero', hint: 'Opens with your character.', body: ['Autumn brings the harvests.'], tbd: ['Its effect on travel, dress and each homeland.'] }),
  L('seasons', 'se_winter', { name: 'Winter', sub: 'Cold, most of all in the north', icon: 'ic_winter', status: 'partial', unlock: 'hero', hint: 'Opens with your character.', body: ['Winter cold is felt most at the top of the world.'], tbd: ['Its effect on travel, dress and each homeland.'] }),
  L('seasons', 'se_rules', {
    name: 'Seasons & Survival', sub: 'Locked rules', icon: 'ic_boot', status: 'partial', unlock: 'hero', hint: 'Opens with your character.',
    body: [
      'Seasons affect travel, clothing and regional atmosphere, and they change every homeland.',
      'Sleep is part of the survival and life simulation.',
      'Temperature matters, and seasonal clothing matters.',
      'There is no hunger system.',
    ],
    tbd: ['Sleep penalties.', 'Temperature thresholds and exposure effects.', 'Clothing protection values.'],
  }),
];

// ---------- PEOPLE ----------
const people: Entry[] = [
  L('people', 'p_boy', { name: 'The Reader', sub: 'Chapter 1', icon: 'ic_boy', status: 'defined', unlock: 'ch1', hint: 'Start the story.', body: ['A modern boy, bored by an ordinary school day, who opens a book called Knightfall.', 'Chapter 1’s boy is the reader. Chapter 2’s character is who he becomes inside the book.'] }),
  L('people', 'p_mom', { name: 'Mom', sub: 'Chapter 1', icon: 'ic_mom', status: 'partial', unlock: 'ch1', hint: 'Start the story.', body: ['The boy’s mother. She tells him to get ready for school, makes sure he eats breakfast, and asks how school was.'], tbd: ['Her name and anything beyond Chapter 1.'] }),
  L('people', 'p_hero', { name: 'Your Character', sub: 'A hedge knight', icon: 'ic_hero', status: 'partial', unlock: 'hero', hint: 'Create your character.', body: ['Poor, unproven and free to wander, fight, steal, serve or rise. The player is not the chosen one at the start.', 'You choose a body (boy or girl), hair, eyes, a house and sigil, and a name.'], tbd: ['Backstory beyond the opening.'] }),
  L('people', 'p_girl', {
    name: 'The Rescued Girl', sub: 'Companion', icon: 'ic_girl', status: 'partial', unlock: 'flag:fieldWon', hint: 'Met after the opening field battle.', placeholderNote: 'In the build she is called “the Girl”: her name, look and abilities (Mend, Rally, Throw a stone) are placeholders. She is never targeted, cannot die and is in no romance system.',
    body: ['About 9 to 10 years old, and of the same house you chose. Rescued after the opening battle; the goal is to take her safely home.', 'A permanent support companion. Not a frontline fighter, she cannot die or be permanently lost. She is excluded from all romance systems.'],
    tbd: ['Her name, look and abilities.', 'The larger reveal behind her rescue (intentionally undefined).'],
  }),
  L('people', 'p_another', { name: '"Another"', sub: 'An unknown entity', icon: 'ic_another', status: 'tbd', unlock: 'story', hint: 'Hidden story.', body: ['An entity who has touched the Ashed. Its identity and nature remain unknown.'], tbd: ['Everything. The scripts say not to invent it.'] }),
  L('people', 'p_clergy', { name: 'High Priests & Doctors', sub: 'Named in the scripts', icon: 'ic_clergy', status: 'partial', unlock: 'story', hint: 'Met later.', body: ['They have never found a logical explanation for the Ashed burning from within.'], tbd: ['Individuals, orders and where they serve.'] }),
  L('people', 'p_trainers', { name: 'Trainers & Merchants', sub: 'Named in the scripts', icon: 'ic_pickpocket', status: 'partial', unlock: 'flag:fieldWon', hint: 'Met in the first homeland.', placeholderNote: 'The village merchant, its goods and prices are build placeholders.', body: ['Each house’s trainers teach its common weapons. Merchants buy and sell, with mostly fixed prices and some regional variation.'], tbd: ['Specific people, shops, currency and prices.'] }),
];


// ---------- ROUND 4: first homeland and Step 5 systems (build placeholders) ----------
const r4: Entry[] = [
  L('stats', 'sys_horses', {
    name: 'Horses', sub: 'Step 6, started · placeholder', icon: 'ic_boot', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['A horse is tied by the last cottage in the village. Buy it, ride it (faster than walking), and change its coat (Bay, Black, Grey). When you are on foot it follows you.'],
    tbd: ['Horse breeds, prices and customisation options.'],
    placeholderNote: 'The horse, its price and coats are build placeholders.',
  }),
  L('lands', 'land_first', {
    name: 'The First Homeland', sub: 'Your house’s land · placeholder village', icon: 'land_walton', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['A village, a road and the wilderness, themed by your own house’s biome (desert, long grass, paradise city, frozen north, gothic stone or tropical island).', 'Villagers: an elder, a merchant, a gate guard, a villager and a travelling trader of another house. A bandit camp lies east of the road.'],
    tbd: ['Which house’s homeland comes first (Jacob to pick).', 'The village’s name, its people and their names.', 'Its real layout and landmarks.'],
    placeholderNote: 'The whole village is a build placeholder until the first homeland is chosen.',
  }),
  L('houses', 'standing_rules', {
    name: 'Standing in play', sub: 'How deeds move standing · placeholder numbers', icon: 'ic_poise', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Your own house starts at +10, the others at 0. Labels: Hated, Distrusted, Unknown, Known (5+), Trusted (15+), Honoured (40+).', 'A deed changes standing with one house. Word travels: every other house shifts by a quarter of that change.', 'Clearing the road bandits for the elder: +8 with your house. Helping the trader: +6 with the trader’s house. Getting caught stealing: -6 with your house and a 10-coin fine. The gate guard greets you according to your standing.'],
    tbd: ['Standing numbers, thresholds and consequences.', 'Which houses hear of which deeds.'],
    placeholderNote: 'All standing numbers and rules here are build placeholders.',
  }),
  L('stats', 'sys_battle', {
    name: 'On-ground Battle', sub: 'Turn-based party tactics · placeholder numbers', icon: 'ic_brawn', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Fight the opening battle.',
    body: ['Turn order by speed (Dexterity). Commands: Attack, your house skill, Defend (halves damage) and Item.', 'Status effects: Bleed (2 damage a turn), Stun (lose a turn), Guard, Rally (+30% damage), Weak (-30% damage). Luck gives critical hits (x1.5). Brawn and Vigor raise attack and health; armour and Poise reduce damage.', 'House skills: Baylor Mighty Blow, Sisaliss Quick Cuts, Walton Aimed Shot, Embera Brazen Rush, Mithius Curse, the Chosen Blessing.', 'The opening battle gives 120 XP; road bandits give 45.'],
    tbd: ['Every battle number.', 'Real house skills and enemy roles.'],
    placeholderNote: 'House skill names, numbers and the XP rewards are build placeholders.',
  }),
  L('stats', 'sys_coin', {
    name: 'Currency & Merchants', sub: 'Coin, goods and gear · placeholder', icon: 'ic_luck', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Coin is earned from battles, rewards and theft. The merchant sells tonics, bandages, armour and the level-gated weapons, and buys at half price. Trusted standing gives 10% off.', 'Weapons still obey their level, stat and star gates when equipped.'],
    tbd: ['The currency’s name.', 'Prices and regional variation.'],
    placeholderNote: '“Coin”, the goods and all prices are build placeholders.',
  }),
  L('stats', 'sys_crime', {
    name: 'Stealing & Pickpocketing', sub: 'Odds of being caught · placeholder', icon: 'ic_pickpocket', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Every attempt shows its % chance to be caught. Pickpocketing and Sneak lower the odds and grow each time you succeed. Each earlier catch, and a watchful target such as a guard, raise them.', 'Caught: -6 standing with the village’s house, a 10-coin fine at the gate, and the merchant won’t trade until it is paid. Refusing the fine, or getting caught again while distrusted (or a third time), lands you in the cells.'],
    tbd: ['Real odds and penalties.'],
    placeholderNote: 'The odds formula and penalties are build placeholders.',
  }),
];

// ---------- ROUND 5: time, seasons, prison, captivity, mounted combat (build placeholders) ----------
const r5: Entry[] = [
  L('seasons', 'sys_time', {
    name: 'Day, Night & Seasons', sub: 'The clock of the world · placeholder lengths', icon: 'ic_summer', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Time passes in the open world. Dawn and dusk warm the light, nights turn blue and the lanterns, windows and campfires glow brighter.', 'Seasons turn in the order of the script: Spring (rain and mud), Summer (tourneys), Autumn (falling leaves, harvest) and Winter (snow and frost). The frozen north always has snow.', 'Picking a lock or sawing a chain is easier at night.'],
    tbd: ['Real day and season lengths (placeholder: a day is 8 real minutes, a season is 2 days).', 'How seasons change travel, dress and each homeland.'],
    placeholderNote: 'Day length, season length and their effects are build placeholders.',
  }),
  L('stats', 'sys_prison', {
    name: 'Prison & Escape', sub: 'Crime list · Start system · placeholder', icon: 'ic_captors', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Refuse a fine, or get caught again while distrusted, and the guards drag you to the cells.', 'Ways out: serve the sentence on the cot (fine cleared, +2 standing), pay double the fine, bribe the jailer (odds rise with standing), or pick the lock with a nail hidden in the wall (Sneak and Dex help, nights help). A failed attempt adds a day.', 'Escaping leaves you wanted: the fine doubles and the gate guard knows your face.'],
    tbd: ['Sentence lengths, odds and prices.', 'Prisons in other lands, and trial by combat (scheduled, not on the spot).'],
    placeholderNote: 'The cell, the jailer and every number are build placeholders.',
  }),
  L('stats', 'sys_slavery', {
    name: 'Captivity & Captives', sub: 'Crime list · Start system · placeholder', icon: 'ic_captors', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Lose on the road and bandits may take you instead of your purse: you wake in chains at their camp and are made to work. Work (and find a flint), saw the chain (better at night), buy your freedom, or wait until they grow careless.', 'The Girl is never captured or harmed: she hides and finds you once you are free.', 'Beat bandits on the road and you may bind one as a captive. At the gate, hand them over for justice (+3 standing) or sell them to a labour camp (more coin, −3 standing).'],
    tbd: ['The full rules for enslavement in each land.', '“Enslave civilians” from the crime list is not built yet: it needs Jacob’s rules.'],
    placeholderNote: 'Captivity, captives and their numbers are build placeholders.',
  }),
  L('stats', 'sys_mounted', {
    name: 'Fighting on Horseback', sub: 'Horses & honour · placeholder numbers', icon: 'ic_boot', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Ride into a road battle and you fight in the saddle: +2 attack, +2 speed, and a Charge command (1.8× damage, may trample and stun, needs 3 turns to wheel round).'],
    tbd: ['Real mounted numbers, unhorsing, and horse injuries.'],
    placeholderNote: 'Mounted bonuses and the Charge are build placeholders.',
  }),
  L('stats', 'sys_tourney', {
    name: 'Jousting & Tourneys', sub: 'Summer · placeholder rules', icon: 'ic_summer', status: 'tbd', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['In summer a herald stands on the road. Pay the entry fee and ride three passes down the tilt against a knight of another house. Strike as the marker crosses the gold: centre hits score 3 and may unhorse, edge hits score 1. Dex steadies your aim.', 'Win: 40 coin and +5 standing with your own house.'],
    tbd: ['Tourney rules, dates, rivals and rewards.', 'Melee and archery events.', 'Trial by combat (scheduled, not on the spot).'],
    placeholderNote: 'The herald, the rival, the fee, scoring and prize are build placeholders.',
  }),  L('lands', 'r9_capitals', {
    name: 'The Six Capitals', sub: 'Chapter 4 · placeholder cities', icon: 'ic_summer', status: 'partial', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Durrah (Baylor, the High Warlord), Sesh’varin (Sisaliss, the Serpent Council), Aurelion (Walton, the Merchant Prince), Emberhold (Embera, the Flame-Warden), Nocthaven (Mithius, the Shade Conclave), Lumen (Chosen, the High Hierophant).', 'Chapter 4: once your own road is safe, take the road post at the west end of your village and ride to your capital. Walk the market, the fountain and the keep, then kneel before your ruler.', 'The ruler remembers your standing, your deeds (kind or dark, chains or justice) and how Elowen looks at you. Swear fealty and carry a sealed letter to a rival capital, ask leave to take Elowen home first, or refuse the throne.', 'Other houses’ rulers only receive you at standing 70 or more.'],
    tbd: ['What the sealed letter says.', 'Where Elowen’s home is.', 'Full districts, quests and courts for each capital.'],
    placeholderNote: 'City layouts, rulers’ words and every number are build placeholders.',
  }),
  L('lands', 'r9_map', {
    name: 'The World Map', sub: 'Travel between the six lands · placeholder', icon: 'ic_boot', status: 'partial', unlock: 'flag:fieldWon', hint: 'Reached after the opening battle.',
    body: ['Each land has a village and a capital, joined by royal roads. Travel takes hours of game time; a horse halves it.', 'The road is not empty: pilgrims, quarrelling Baylor and Sisaliss caravans, campfires with herbs, and ambushes by the Red Hand.', 'Each foreign village has its own biome, music, merchant and a guard who judges you by your standing there. Baylor and Sisaliss do not forget whose sigil you wear.', 'The north-east edge of the map is fog. Nobody maps it.'],
    tbd: ['Real travel times and road events.', 'The full homelands of the other five houses.'],
    placeholderNote: 'Distances, times and events are build placeholders.',
  }),
];

import { settle } from './settled';
export const ENTRIES: Entry[] = ([
  ...houseEntries, houseGeneral, ...r4.filter((e) => e.section === 'houses'), ...landEntries, ...bestiary, ...weaponEntries, ...statEntries, ...starEntries, ...seasonEntries, ...people, ...r4.filter((e) => e.section !== 'houses'), ...r5,
] as Entry[]).map(settle);

export const entriesOf = (s: SectionId) => ENTRIES.filter((e) => e.section === s);

/** Everything the scripts leave open, for the review report: entries that are placeholders or have TBD items. */
export const CODEX_TBD = ENTRIES.filter((e) => e.status === 'tbd' || (e.tbd && e.tbd.length)).map((e) => ({ id: e.id, name: e.name, status: e.status, tbd: e.tbd ?? [] }));
