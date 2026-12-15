import { FOLK } from '../core/names';
import type { HouseId } from '../core/houses';

/**
 * Round 13 (Jacob, t450u): "the shops look good but you can't go in and buy anything... I'm looking for
 * specialised shops with specialised things." Every shop building now has a door you can walk through,
 * a keeper with a face and a tongue, and its own stock. Prices are build placeholders.
 */
export type ShopKind = 'blacksmith' | 'alchemist' | 'bowyer' | 'tailor' | 'inn' | 'store' | 'special';
export interface ShopDef {
  kind: ShopKind; house: HouseId; name: string; trade: string; keeper: string; stock: string[]; mult: number;
  hello: string[]; bought: string[]; broke: string[]; sold: string[]; bye: string[];
  /** interior colours: wall, floor, accent */
  wall: string; floor: string; accent: string;
}

const KEEPERS: Record<HouseId, Record<Exclude<ShopKind, 'store'>, string>> = {
  baylor: { blacksmith: 'Hamid Ironhand', alchemist: 'Old Rasha the Brewer', bowyer: 'Faris Quickstring', tailor: 'Yasmin of the Needle', inn: 'Big Omar', special: 'Kassim the Forge-Bear' },
  sisaliss: { blacksmith: 'Ssorin Coalhand', alchemist: 'Mother Vey', bowyer: 'Tal the Fletcher', tailor: 'Lirra Threadwhisper', inn: 'Hessa of the Long Table', special: 'Madame Ssyl' },
  walton: { blacksmith: 'Gideon Hammersmith', alchemist: 'Dr. Prudence Pell', bowyer: 'Aldous Penhallow the Younger', tailor: 'Master Cuthbert Snip', inn: 'Bess Goodale', special: 'Edwin Penhallow, Bowyer' },
  embera: { blacksmith: 'Bjorn Emberfist', alchemist: 'Grandmother Sigrid', bowyer: 'Leif Longdraw', tailor: 'Ingrid Pelt', inn: 'Torvald the Barrel', special: 'Ulfa the Furrier' },
  mithius: { blacksmith: 'Mordecai Blackanvil', alchemist: 'Sister Nightshade', bowyer: 'Corvin Quill', tailor: 'Madame Veil', inn: 'Grimsby the Quiet', special: 'Archivist Thren' },
  chosen: { blacksmith: 'Brother Anvil', alchemist: 'Healer Leilani', bowyer: 'Keola the Fletcher', tailor: 'Sister Linen', inn: 'Old Makoa', special: 'Reliquarian Seraphine' },
};

const SPECIAL: Record<HouseId, { name: string; trade: string; stock: string[]; hello: string[] }> = {
  baylor: { name: 'The Bear & Anvil Steelworks', trade: 'Baylor steel', stock: ['falchion', 'brigandine', 'mace', 'greatsword', 'mail'], hello: ['“Baylor steel. Folded forty times, quenched in a bad mood.”', '“Touch the blades. Go on. If you cut yourself, that’s a free demonstration.”'] },
  sisaliss: { name: 'Silk & Venom', trade: 'silks and poisons', stock: ['silkcloak', 'venom', 'poison', 'quickblade', 'draught'], hello: ['“Silk for the shoulders, venom for the enemies. Both are very… flattering.”', '“Don’t lick anything on the bottom shelf, darling. Or the top one.”'] },
  walton: { name: 'Penhallow & Sons, Bowyers', trade: 'Walton bows', stock: ['longbow', 'bow', 'bodkins', 'quiver', 'woolcloak'], hello: ['“Walton yew, Walton gut, Walton prices. Two of those are the best in the realm.”', '“Every bow is guaranteed for life. Your life. Read the small print.”'] },
  embera: { name: 'Ulfa’s Furs & Fire-Oils', trade: 'furs and fire-oils', stock: ['furs', 'fireoil', 'fireflask', 'stew', 'jerkin'], hello: ['“Furs to keep you warm. Fire-oil to keep everyone else warm. Very warm.”', '“That bear? Died of old age. Mostly. Don’t ask the bear.”'] },
  mithius: { name: 'The Quiet Scriptorium', trade: 'scrolls and runes', stock: ['scroll', 'rune', 'poison', 'draught', 'ox'], hello: ['“Scrolls and runes. Whisper, please. Some of the stock is listening.”', '“Do not read the scrolls aloud in here. We lost an apprentice that way. Well, most of him.”'] },
  chosen: { name: 'The Dawn Reliquary', trade: 'relics and blessings', stock: ['relic', 'sunmantle', 'rune', 'tonic', 'bandage'], hello: ['“Relics, each one blessed. Some twice, in case the first one didn’t take.”', '“That is a genuine toe-bone of Saint Aurel. We have eleven. He was a very blessed man.”'] },
};

const BASE: Record<Exclude<ShopKind, 'special'>, { trade: string; name: (h: HouseId) => string; stock: (h: HouseId) => string[]; hello: string[] }> = {
  blacksmith: { trade: 'weapons and armour', name: (h) => ({ baylor: 'The Red Anvil', sisaliss: 'The Coiled Forge', walton: 'Gilded Hammer Smithy', embera: 'The Ember Forge', mithius: 'Blackanvil’s', chosen: 'The Dawnforge' })[h],
    stock: (h) => ['mace', 'quickblade', 'greatsword', 'jerkin', 'mail', ...(h === 'baylor' ? ['falchion'] : [])],
    hello: ['“Swords, maces, mail. If it’s sharp or heavy, it’s mine.”', '“Mind the anvil. And the forge. And the dog. Mostly the dog.”', '“You hold that blade like a soup spoon. We can work on that.”'] },
  alchemist: { trade: 'flasks and poisons', name: (h) => ({ baylor: 'Rasha’s Cures & Curses', sisaliss: 'The Green Bottle', walton: 'Pell’s Licensed Remedies', embera: 'Sigrid’s Hot Tonics', mithius: 'The Nightshade Pharmacy', chosen: 'House of Gentle Waters' })[h],
    stock: () => ['tonic', 'bandage', 'draught', 'ox', 'poison', 'fireflask'],
    hello: ['“Tonics on the left, poisons on the right. Please don’t mix them up. Again.”', '“Everything here cures something. Some of it also causes something.”', '“Side effects may include living. You’re welcome.”'] },
  bowyer: { trade: 'bows and arrows', name: (h) => ({ baylor: 'Quickstring Bows', sisaliss: 'The Grass Arrow', walton: 'Penhallow Fletchers', embera: 'Longdraw & Daughter', mithius: 'The Silent Quill', chosen: 'Reef & Feather' })[h],
    stock: (h) => ['bow', 'longbow', 'quiver', 'bodkins', ...(h === 'walton' ? [] : ['woolcloak'])],
    hello: ['“Bows, arrows, and absolutely no refunds on arrows. They tend not to come back.”', '“Pointy end goes towards the enemy. That one’s free advice.”'] },
  tailor: { trade: 'cloaks and padding', name: (h) => ({ baylor: 'Yasmin’s Robes', sisaliss: 'Threadwhisper’s', walton: 'Snip & Sons, Tailors', embera: 'Pelt & Wool', mithius: 'Veil’s Fine Shadows', chosen: 'The Linen Loom' })[h],
    stock: (h) => ['woolcloak', 'jerkin', ...(h === 'embera' ? ['furs'] : h === 'sisaliss' ? ['silkcloak'] : h === 'chosen' ? ['sunmantle'] : ['silkcloak'])],
    hello: ['“Darling, that cloak. Who did this to you? Never mind. We can fix it.”', '“A knight should look like a knight. Currently you look like a knight’s laundry.”'] },
  inn: { trade: 'food and drink', name: (h) => ({ baylor: 'The Thirsty Bear', sisaliss: 'The Tall Grass Tavern', walton: 'The Counting Cup', embera: 'The Warm Barrel', mithius: 'The Last Candle', chosen: 'The Sunny Gull' })[h],
    stock: () => ['stew', 'ale', 'tonic', 'bandage'],
    hello: ['“Sit, sit! Stew’s hot, ale’s cold, and the bard’s mercifully on a break.”', '“Today’s stew is the same as yesterday’s stew. Only braver.”', '“No brawling. Unless it’s funny. Then I sell tickets.”'] },
  store: { trade: 'a bit of everything', name: (h) => `${FOLK[h].merchant}’s General Goods`,
    stock: () => ['tonic', 'bandage', 'quiver', 'jerkin', 'woolcloak', 'stew'],
    hello: ['“A bit of everything, and a lot of the bits nobody else wants!”', '“If I don’t have it, you don’t need it. If you need it, I’ll have it Tuesday.”'] },
};

const BOUGHT = ['“Pleasure doing business. Mostly the business part.”', '“Sold! Treat it better than your last one.”', '“A wise purchase. I say that about every purchase, but I mean it this time.”', '“Coin received. My children will eat tonight. Well, nibble.”'];
const BROKE = ['“You are short. Not in height. Well, also in height.”', '“That purse is lighter than a feather’s ghost. Come back richer.”', '“I don’t do credit. The last knight I gave credit to is a skeleton now.”'];
const SOLD = ['“I’ll take it. Don’t tell me where it’s been.”', '“Hm. Fair. Ish.”', '“Into the pile it goes. The pile is very happy.”'];
const BYE = ['“Mind the step. And the bandits. Mostly the bandits.”', '“Come back soon! Or late. Your coin keeps either way.”', '“Off you go, hero. Try not to die before your next visit.”'];

const COLOURS: Record<ShopKind, [string, string, string]> = {
  blacksmith: ['#4a3a34', '#2e2420', '#ff8a3a'], alchemist: ['#3a4a3e', '#2a2a24', '#7ad08a'], bowyer: ['#5a4630', '#3a2c1e', '#d8b060'],
  tailor: ['#5a3e4a', '#3a2a2a', '#e8a0c0'], inn: ['#5a3e2a', '#3a281a', '#ffc060'], store: ['#5a4a36', '#3a3024', '#f0c95a'], special: ['#3e3450', '#2a2234', '#c8a0ff'],
};

export function shopFor(kind: ShopKind, house: HouseId): ShopDef {
  const [wall, floor, accent] = COLOURS[kind];
  const common = { kind, house, mult: house === 'walton' ? 1.1 : 1, bought: BOUGHT, broke: BROKE, sold: SOLD, bye: BYE, wall, floor, accent };
  if (kind === 'special') { const S = SPECIAL[house]; return { ...common, name: S.name, trade: S.trade, keeper: KEEPERS[house].special, stock: S.stock, hello: S.hello }; }
  const B = BASE[kind];
  return { ...common, name: B.name(house), trade: B.trade, keeper: kind === 'store' ? FOLK[house].merchant : KEEPERS[house][kind], stock: B.stock(house), hello: B.hello };
}

/** The sign each shop kind hangs (the specialty shop borrows the trade it is closest to). */
export const SPECIAL_SIGN: Record<HouseId, 'blacksmith' | 'curio' | 'bowyer' | 'tailor' | 'temple'> = { baylor: 'blacksmith', sisaliss: 'curio', walton: 'bowyer', embera: 'tailor', mithius: 'curio', chosen: 'temple' };
