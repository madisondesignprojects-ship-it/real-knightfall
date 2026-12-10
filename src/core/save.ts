import { migrateHouseId, type HouseId } from './houses';

export interface Hero {
  body: 'boy' | 'girl';
  hair: number;
  hairColor: number;
  eyes: number;
  eyeColor: number;
  house: HouseId;
  name: string;
}

export interface SaveData {
  v: 1;
  checkpoint: string;
  flags: Record<string, boolean>;
  hero?: Hero;
  savedAt: number;
}

const KEY = 'knightfall.save.v1';

function fresh(): SaveData {
  return { v: 1, checkpoint: 'ch1_bedroom_morning', flags: {}, savedAt: 0 };
}

let data: SaveData = fresh();

/** Saving is automatic only (design script section 11, LOCKED). */
export const Save = {
  get data() {
    return data;
  },
  exists(): boolean {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  },
  load(): SaveData | null {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (parsed.v !== 1) return null;
      data = { ...fresh(), ...parsed };
      if (data.hero) {
        const id = migrateHouseId(data.hero.house);
        if (id && id !== data.hero.house) data.hero = { ...data.hero, house: id };
      }
      return data;
    } catch {
      return null;
    }
  },
  newGame() {
    data = fresh();
    this.write();
  },
  checkpoint(id: string) {
    data.checkpoint = id;
    this.write();
  },
  flag(k: string) {
    return !!data.flags[k];
  },
  setFlag(k: string, v = true) {
    data.flags[k] = v;
    this.write();
  },
  setHero(h: Hero) {
    data.hero = h;
    this.write();
  },
  write() {
    data.savedAt = Date.now();
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {
      /* storage full or blocked: play on without saving */
    }
  },
};
