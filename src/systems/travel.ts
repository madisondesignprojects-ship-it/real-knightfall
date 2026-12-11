import { HOUSES, type HouseId } from '../core/houses';
import { Save } from '../core/save';
import { FOLK } from '../core/names';
import { recall, remember, world } from './world';

/**
 * Round 9: travel between the six lands. `landAt` = which house's land you stand in
 * (0 = your own homeland). `capAt` = which capital (for resuming in a capital).
 */
const idx = (h: HouseId) => HOUSES.findIndex((x) => x.id === h) + 1;
const byIdx = (i: number) => HOUSES[i - 1]?.id;
export const ownHouse = () => Save.data.hero!.house;
export function currentLand(): HouseId {
  return byIdx(recall('landAt')) ?? ownHouse();
}
export function setLand(h: HouseId) { remember('landAt', h === ownHouse() ? 0 : idx(h)); }
export function currentCapital(): HouseId { return byIdx(recall('capAt')) ?? ownHouse(); }
export function setCapital(h: HouseId) { remember('capAt', idx(h)); }

/** Map positions (on a 960x540 parchment) for each land's village and capital. Greyfall is not on it. */
export const MAP: Record<HouseId, { land: [number, number]; cap: [number, number] }> = {
  embera: { land: [330, 128], cap: [430, 96] },
  mithius: { land: [612, 150], cap: [690, 112] },
  walton: { land: [168, 288], cap: [118, 356] },
  sisaliss: { land: [640, 288], cap: [744, 262] },
  baylor: { land: [404, 380], cap: [272, 410] },
  chosen: { land: [744, 430], cap: [826, 470] },
};
export type Place = { house: HouseId; kind: 'land' | 'cap' };
export const placeName = (p: Place) => (p.kind === 'cap' ? FOLK[p.house].capital : FOLK[p.house].village);
export const placeXY = (p: Place) => MAP[p.house][p.kind];
/** Road hours between two places; a horse halves them. */
export function hours(a: Place, b: Place) {
  const [x1, y1] = placeXY(a), [x2, y2] = placeXY(b);
  const h = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 40));
  return world().horse?.owned ? Math.max(1, Math.ceil(h / 2)) : h;
}
/** Where you are now, for the map. */
export function here(from: string): Place {
  return from === 'capital' ? { house: currentCapital(), kind: 'cap' } : { house: currentLand(), kind: 'land' };
}
