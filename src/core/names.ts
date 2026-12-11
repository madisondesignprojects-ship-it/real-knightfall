import type { HouseId } from './houses';

/**
 * Round 6: names for everything the scripts left open (Jacob, t399u: "I want anything with TBD
 * to be named, and make it fit the time/theme"). Medieval, and each house's people sound like
 * their culture. Round 7 built the last two held items to Jacob's rules: enslaving civilians ("the Chain
 * Trade") and trial by combat ("the Ordeal of Steel"). The scripts' deliberate mysteries
 * ("another", the cause of the Ashed) stay mysteries in-world.
 */
export const CURRENCY = { one: 'mark', many: 'marks' };

export interface Folk { village: string; elder: string; merchant: string; guard: string; villager: string; capital: string; ruler: string; landmark: string; wild: string }
export const FOLK: Record<HouseId, Folk> = {
  baylor: { village: 'Qasr Aldun', elder: 'Elder Hakim Barek', merchant: 'Zahra the Spicer', guard: 'Captain Tariq', villager: 'Nadim', capital: 'Durrah', ruler: 'the High Warlord', landmark: 'the Red Mesas', wild: 'the Saltscrub' },
  sisaliss: { village: 'Reedhollow', elder: 'Elder Ysolde Vey', merchant: 'Shen Lirr', guard: 'Watchman Kesh', villager: 'Mira', capital: 'Sesh’varin', ruler: 'the Serpent Council', landmark: 'the Whispering Steppe', wild: 'the Tallgrass' },
  walton: { village: 'Goldhaven', elder: 'Elder Alderic Penn', merchant: 'Rosalind Gale', guard: 'Warden Hugh Marlow', villager: 'Tobin', capital: 'Aurelion', ruler: 'the Merchant Prince', landmark: 'the Gilded Harbour', wild: 'the Orchard Wilds' },
  embera: { village: 'Cinderfrost', elder: 'Elder Brenna Ashmoor', merchant: 'Corwin Flint', guard: 'Shieldmaiden Ragna', villager: 'Edda', capital: 'Emberhold', ruler: 'the Flame-Warden', landmark: 'the Burning Peak', wild: 'the White Pines' },
  mithius: { village: 'Grimwater', elder: 'Elder Morwen Thale', merchant: 'Silas Crane', guard: 'Warden Vesper', villager: 'Ines', capital: 'Nocthaven', ruler: 'the Shade Conclave', landmark: 'the Under-Vaults', wild: 'the Barrowmoor' },
  chosen: { village: 'Haloport', elder: 'Mother Celestine', merchant: 'Aurel the Chandler', guard: 'Brother Cassian', villager: 'Lio', capital: 'Lumen', ruler: 'the High Hierophant', landmark: 'the Temple of Dawn', wild: 'the Palm Shallows' },
};
/** A knight of each house, for the tourney and travellers. */
export const KNIGHT: Record<HouseId, string> = {
  baylor: 'Ser Rurik Baylor', sisaliss: 'Ser Lys Ashgrass', walton: 'Ser Aldous Penhallow', embera: 'Ser Kael Cindermane', mithius: 'Ser Morcant Vale', chosen: 'Ser Lucan Brightwell',
};
export const TRADER = 'Oswin the Carter';
export const JAILER = 'Old Grieve';
export const CAPTOR = 'Murk';
export const HERALD = 'Herald Pellam';
export const ROAD = 'the Pilgrim’s Road';
export const BANDITS = 'the Red Hand';
export const FOES = { brute: 'Gorran Half-Ear', cut: 'Vesk the Knife', roadBrute: 'Red Hand Bruiser', roadCut: 'Red Hand Cutpurse' };
export const GIRL = { name: 'Elowen', look: 'About eight and small for her age, pale-blonde hair in a single braid, freckles, a moss-green hooded cloak and a bone whistle on a cord.' };
export const MOM = 'Diane';
export const CH3_TITLE = 'The Road Home';
export const ORDER = { doctors: 'the Order of the Lantern', priests: 'the Dawn Temple' };
export const HORSE_BREEDS = ['Desert Courser', 'Northern Destrier', 'Island Palfrey'];
export const TOURNEY = 'the Midsummer Tilt';
export const HELD = { chainTrade: 'the Chain Trade', ordeal: 'the Ordeal of Steel' };
export const REALM = 'Aldmoor';
export const ASHED_LAND = 'the Greyfall';

/** The standing scale (0-100, everyone starts at 50) and its labels. */
export const STANDING_LABELS: [number, string][] = [[85, 'Honoured'], [70, 'Trusted'], [58, 'Friendly'], [42, 'Neutral'], [25, 'Distrusted'], [0, 'Hated']];
/** House Baylor and House Sisaliss hate each other (Jacob, t399u). */
export const RIVALS: Partial<Record<HouseId, HouseId>> = { baylor: 'sisaliss', sisaliss: 'baylor' };
