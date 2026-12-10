export type HouseId = 'baylor' | 'sisaliss' | 'walton' | 'embera' | 'mithius' | 'chosen';

export interface House {
  id: HouseId;
  name: string;
  motto: string;
  temperament: string;
  /** Tabard colour and trim, picked from the house banner artwork. */
  main: string;
  trim: string;
  glow: number;
}

/** From the design script, section 3 (LOCKED). Banner art is Jacob's saved asset. */
export const HOUSES: House[] = [
  { id: 'baylor', name: 'House Baylor', motto: 'Bravery makes a Baylor.', temperament: 'Strength, boldness.', main: '#a3242a', trim: '#e8dcc0', glow: 0xff6a4a },
  { id: 'chosen', name: 'House of the Chosen', motto: 'Blessed be the light.', temperament: 'Talismans, healing, blessings.', main: '#2a4fa8', trim: '#f0c95a', glow: 0xffe28a },
  { id: 'embera', name: 'House Embera', motto: 'For an ember burns brightest in the dark.', temperament: 'Fiery, brazen, unruly.', main: '#2a2224', trim: '#f07a2a', glow: 0xff8a2a },
  { id: 'mithius', name: 'House Mithius', motto: 'The darkness takes, the darkness gives.', temperament: 'Dark-magic culture; skilled at many disciplines.', main: '#4a2e6a', trim: '#c8c8d0', glow: 0xb48aff },
  { id: 'sisaliss', name: 'House Sisaliss', motto: 'Stay in the grass.', temperament: 'Cunning, intelligent, manipulative.', main: '#2c6a3a', trim: '#b8c0b0', glow: 0x7aff9a },
  { id: 'walton', name: 'House Walton', motto: 'Prosperity comes with a price.', temperament: 'Passive, wealthy, liberal.', main: '#d8c49a', trim: '#5a3a22', glow: 0xffd98a },
];

export const houseById = (id: HouseId) => HOUSES.find((h) => h.id === id)!;

/**
 * House Ember was renamed House Embera (Jacob, t391u). The motto still reads "For an ember burns brightest in the dark."
 * Older saves stored the house id 'ember'; map it so they keep working.
 */
export function migrateHouseId(id: string | undefined): HouseId | undefined {
  if (id === 'ember') return 'embera';
  return id as HouseId | undefined;
}
