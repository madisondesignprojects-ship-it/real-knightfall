import Phaser from 'phaser';
import { paint, shade, type Painter } from './pixel';
import { HAIR_COLORS, EYE_COLORS, SKIN } from './characters';
import { HOUSES, type HouseId } from '../core/houses';
import { FOLK, GIRL, MOM, TRADER, JAILER, HERALD } from '../core/names';
import { Save } from '../core/save';
import { currentCapital, currentLand } from '../systems/travel';

/**
 * Round 11 (G4): dialogue portraits drawn in code. Each face is a 40x40 sheet of 12 frames:
 * 3 expressions (0 neutral, 1 happy, 2 sad/worried) x 4 states (0 rest, 1 blink, 2 talk open, 3 talk half).
 */
export type Hair = 'short' | 'long' | 'braid' | 'bun' | 'bald' | 'curly' | 'cropped';
export interface FaceSpec {
  skin: string; hair: string; style: Hair; eye: string; clothes: string; trim: string; bg: string;
  old?: boolean; beard?: boolean; kid?: boolean; helmet?: boolean; crown?: boolean; hood?: string; freckles?: boolean; scarf?: string; veil?: boolean; flat?: boolean;
}
export const FW = 40;
const OUT = '#1a1220';
const SKINS = ['#f0c8a0', '#e0b088', '#c89068', '#a87048', '#8a5a3a', '#f4d8c0'];

function head(p: Painter, ox: number, s: FaceSpec) {
  // head: a rounded shape rows 8..30
  const rows: [number, number][] = [[9, 6], [10, 8], [11, 9], [12, 10], [13, 10], [14, 11], [15, 11], [16, 11], [17, 11], [18, 11], [19, 11], [20, 11], [21, 10], [22, 10], [23, 10], [24, 9], [25, 9], [26, 8], [27, 7], [28, 6], [29, 4]];
  const narrow = s.kid ? 1 : 0;
  for (const [y, hw0] of rows) { const hw = hw0 - narrow; p.rect(ox + 20 - hw, y, hw * 2, 1, s.skin); p.px(ox + 20 - hw - 1, y, OUT); p.px(ox + 20 + hw, y, OUT); }
  p.rect(ox + 16, 30, 8, 1, OUT);
  // shading on the right cheek and jaw
  for (const [y, hw0] of rows) if (y > 13) p.rect(ox + 20 + hw0 - narrow - 2, y, 2, 1, shade(s.skin, -0.12));
  // ears
  p.rect(ox + 8 + narrow, 17, 2, 4, shade(s.skin, -0.08)); p.rect(ox + 30 - narrow, 17, 2, 4, shade(s.skin, -0.08));
}

function body(p: Painter, ox: number, s: FaceSpec) {
  p.rect(ox + 17, 29, 6, 4, shade(s.skin, -0.15));
  // shoulders: flat front for everyone (Round 10, XVII)
  p.rect(ox + 6, 33, 28, 7, s.clothes); p.rect(ox + 4, 35, 32, 5, s.clothes);
  p.rect(ox + 15, 32, 10, 2, s.trim); p.rect(ox + 19, 34, 2, 6, s.trim);
  p.rect(ox + 4, 35, 32, 1, shade(s.clothes, 0.15));
  if (s.hood) { p.rect(ox + 5, 31, 30, 4, s.hood); p.rect(ox + 3, 34, 6, 6, s.hood); p.rect(ox + 31, 34, 6, 6, s.hood); }
  if (s.scarf) { p.rect(ox + 8, 31, 24, 3, s.scarf); }
}

function hairBack(p: Painter, ox: number, s: FaceSpec) {
  const h = s.hair, d = shade(h, -0.2);
  if (s.style === 'long') { p.rect(ox + 7, 10, 26, 22, d); p.rect(ox + 6, 14, 28, 18, h); }
  if (s.style === 'braid') { p.rect(ox + 8, 10, 24, 12, d); for (let y = 20; y < 36; y += 3) { p.rect(ox + 29, y, 3, 2, h); p.px(ox + 30, y + 2, d); } }
  if (s.style === 'bun') { p.circle(ox + 20, 6, 4, h); p.px(ox + 21, 4, shade(h, 0.2)); }
  if (s.style === 'curly') for (let i = 0; i < 9; i++) p.circle(ox + 9 + i * 2.8, 9 + (i % 2), 3, i % 2 ? h : d);
}

function hairFront(p: Painter, ox: number, s: FaceSpec) {
  const h = s.hair, l = shade(h, 0.18), d = shade(h, -0.2);
  if (s.style === 'bald') { p.rect(ox + 12, 9, 16, 1, shade(s.skin, 0.1)); if (s.old) { p.rect(ox + 8, 14, 2, 4, h); p.rect(ox + 30, 14, 2, 4, h); } return; }
  // a cap of hair over the crown, with a fringe
  p.rect(ox + 12, 7, 16, 2, h); p.rect(ox + 10, 9, 20, 3, h); p.rect(ox + 9, 12, 22, 2, h);
  p.rect(ox + 13, 8, 6, 1, l);
  if (s.style === 'cropped') { p.rect(ox + 9, 12, 22, 1, d); return; }
  // fringe strands
  for (let x = 11; x < 29; x += 3) p.rect(ox + x, 14, 2, (x * 7) % 3 + 1, h);
  p.rect(ox + 8, 12, 3, 8, h); p.rect(ox + 29, 12, 3, 8, h);
  if (s.style === 'long' || s.style === 'braid') { p.rect(ox + 7, 14, 3, 12, h); p.rect(ox + 30, 14, 3, s.style === 'braid' ? 6 : 12, h); }
}

function headgear(p: Painter, ox: number, s: FaceSpec) {
  if (s.helmet) { p.rect(ox + 9, 6, 22, 7, '#8a8e98'); p.rect(ox + 8, 12, 24, 2, '#6a6e78'); p.rect(ox + 19, 6, 2, 10, '#b8bcc8'); p.rect(ox + 11, 7, 6, 1, '#c8ccd8'); }
  if (s.crown) { p.rect(ox + 11, 6, 18, 3, '#e8b84a'); for (let x = 11; x < 29; x += 4) p.rect(ox + x, 3, 2, 3, '#e8b84a'); p.px(ox + 20, 7, '#c83a3a'); p.px(ox + 15, 7, '#3a8ac8'); p.px(ox + 25, 7, '#3a8ac8'); }
  if (s.veil) { p.rect(ox + 7, 8, 26, 4, '#e8e4dc'); p.rect(ox + 6, 12, 4, 20, '#e8e4dc'); p.rect(ox + 30, 12, 4, 20, '#e8e4dc'); }
}

function features(p: Painter, ox: number, s: FaceSpec, expr: number, state: number) {
  const ey = s.kid ? 19 : 18;
  const browY = ey - 3;
  const dark = shade(s.hair, -0.35);
  // brows by expression
  if (expr === 1) { p.rect(ox + 13, browY - 1, 4, 1, dark); p.rect(ox + 23, browY - 1, 4, 1, dark); }
  else if (expr === 2) { p.rect(ox + 13, browY, 2, 1, dark); p.rect(ox + 15, browY - 1, 2, 1, dark); p.rect(ox + 23, browY - 1, 2, 1, dark); p.rect(ox + 25, browY, 2, 1, dark); }
  else { p.rect(ox + 13, browY, 4, 1, dark); p.rect(ox + 23, browY, 4, 1, dark); }
  // eyes
  for (const ex of [13, 23]) {
    if (state === 1) { p.rect(ox + ex, ey + 1, 4, 1, shade(s.skin, -0.3)); continue; }
    p.rect(ox + ex, ey, 4, 3, '#f8f4ec');
    p.rect(ox + ex + 1, ey, 2, 3, s.eye);
    p.px(ox + ex + 2, ey + 1, '#120d18');
    p.px(ox + ex + 1, ey, '#ffffff');
    p.rect(ox + ex, ey - 1, 4, 1, OUT);
    if (expr === 1) p.rect(ox + ex, ey + 3, 4, 1, shade(s.skin, -0.12));
  }
  if (s.old) { p.px(ox + 12, ey + 3, shade(s.skin, -0.25)); p.px(ox + 28, ey + 3, shade(s.skin, -0.25)); p.rect(ox + 15, 12, 10, 1, shade(s.skin, -0.18)); }
  // nose
  p.rect(ox + 19, ey + 3, 2, 3, shade(s.skin, -0.1)); p.px(ox + 20, ey + 5, shade(s.skin, -0.25));
  // cheeks
  if (s.kid || !s.beard) { p.rect(ox + 12, ey + 5, 3, 1, 'rgba(224,110,110,0.45)'); p.rect(ox + 25, ey + 5, 3, 1, 'rgba(224,110,110,0.45)'); }
  if (s.freckles) for (const [x, y] of [[12, 4], [14, 5], [26, 4], [28, 5], [13, 6], [27, 6]]) p.px(ox + x, ey + y, '#c8865a');
  // mouth
  const my = ey + 8, mc = '#7a2a2a';
  if (state === 2) { p.rect(ox + 18, my - 1, 5, 3, '#3a1018'); p.rect(ox + 19, my + 1, 3, 1, '#c85a6a'); }
  else if (state === 3) { p.rect(ox + 18, my, 4, 2, '#3a1018'); }
  else if (expr === 1) { p.rect(ox + 17, my, 6, 1, mc); p.px(ox + 16, my - 1, mc); p.px(ox + 23, my - 1, mc); }
  else if (expr === 2) { p.rect(ox + 18, my, 4, 1, mc); p.px(ox + 17, my + 1, mc); p.px(ox + 22, my + 1, mc); }
  else p.rect(ox + 18, my, 4, 1, mc);
  if (s.beard) { const b = s.old ? '#d8d4cc' : shade(s.hair, -0.1); p.rect(ox + 11, ey + 6, 18, 6, b); p.rect(ox + 13, ey + 12, 14, 3, b); p.rect(ox + 17, my - 1, 6, 1, shade(b, -0.2)); if (state >= 2) p.rect(ox + 18, my, 4, 2, '#3a1018'); }
}

/** Paint (or reuse) the 12-frame sheet for a face. */
export function faceTexture(scene: Phaser.Scene, key: string, s: FaceSpec) {
  if (scene.textures.exists(key)) return key;
  const tex = paint(scene, key, FW * 12, FW, (p) => {
    for (let e = 0; e < 3; e++) for (let st = 0; st < 4; st++) {
      const ox = (e * 4 + st) * FW;
      p.grad(ox, 0, FW, FW, [[0, shade(s.bg, 0.12)], [1, shade(s.bg, -0.35)]]);
      hairBack(p, ox, s);
      body(p, ox, s);
      head(p, ox, s);
      hairFront(p, ox, s);
      headgear(p, ox, s);
      features(p, ox, s, e, st);
    }
  });
  for (let i = 0; i < 12; i++) tex.add(i, 0, i * FW, 0, FW, FW);
  return key;
}

// ---------- who looks like what ----------
const hash = (t: string) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const HCOL: Record<HouseId, string> = Object.fromEntries(HOUSES.map((h) => [h.id, h.main])) as Record<HouseId, string>;
const BG: Record<HouseId, string> = { baylor: '#8a4a2a', sisaliss: '#3a6a4a', walton: '#3a5a8a', embera: '#5a4a6a', mithius: '#3a2a4a', chosen: '#3a7a9a' };
const NATIVE_SKIN: Record<HouseId, number[]> = { baylor: [2, 3, 4], sisaliss: [1, 2, 0], walton: [0, 1, 5], embera: [5, 0, 0], mithius: [5, 0, 1], chosen: [3, 2, 4] };

function folkSpec(name: string, house: HouseId, role: 'elder' | 'merchant' | 'guard' | 'villager' | 'ruler' | 'local'): FaceSpec {
  const h = hash(name);
  const skin = SKINS[NATIVE_SKIN[house][h % 3]];
  const hair = role === 'elder' ? (h % 2 ? '#d8d4cc' : '#9a968e') : HAIR_COLORS[[0, 1, 2, 3, 6][h % 5]];
  const female = /Elder (Ysolde|Brenna|Morwen)|Mother|Zahra|Rosalind|Mira|Edda|Ines|Ragna|Saffa|Hild|Nalu|Shieldmaiden|Warden Vesper|Layla|Ssera|Agathe|Ilima|Asa|Solvei|Odile|Yrsa|Isolde|Mele|Saffa|Sevi|Mourner|Keeper Solvei/.test(name);
  const style: Hair = role === 'elder' ? (female ? 'bun' : h % 3 ? 'bald' : 'short') : female ? (['long', 'braid', 'bun'] as Hair[])[h % 3] : (['short', 'curly', 'cropped'] as Hair[])[h % 3];
  return {
    skin, hair, style, eye: EYE_COLORS[h % EYE_COLORS.length], clothes: shade(HCOL[house], role === 'villager' ? -0.25 : 0), trim: role === 'ruler' ? '#e8b84a' : '#e8d8b0', bg: BG[house],
    old: role === 'elder' || role === 'ruler' && h % 2 === 0, beard: !female && (role === 'elder' || role === 'ruler' || h % 3 === 0), helmet: role === 'guard', crown: role === 'ruler',
    scarf: house === 'baylor' && !female && role !== 'guard' ? '#e8d8b0' : undefined, veil: house === 'chosen' && female && role === 'elder', flat: true,
  };
}

let registry: Map<string, { key: string; spec: () => FaceSpec }> | null = null;
function build() {
  const r = new Map<string, { key: string; spec: () => FaceSpec }>();
  const add = (name: string, spec: () => FaceSpec) => r.set(name, { key: `face_${hash(name)}`, spec });
  const elowen = (): FaceSpec => ({ skin: '#f8dcc4', hair: '#ecd27a', style: 'braid', eye: '#3a7a4a', clothes: '#4e6a3a', trim: '#e8d8b0', bg: '#3a5a3a', kid: true, freckles: true, hood: '#4e6a3a', flat: true });
  r.set('Little Girl', { key: 'face_elowen_kid', spec: elowen });
  add(GIRL.name, () => ({ skin: '#f8dcc4', hair: '#ecd27a', style: 'braid', eye: '#3a7a4a', clothes: '#4e6a3a', trim: '#e8d8b0', bg: '#3a5a3a', kid: true, freckles: true, hood: '#4e6a3a', flat: true }));
  add(MOM, () => ({ skin: SKIN, hair: '#6a3a1e', style: 'bun', eye: '#3a2a1a', clothes: '#b05a5a', trim: '#7a3a3a', bg: '#6a5a6a', flat: true }));
  add(TRADER, () => ({ skin: '#e0b088', hair: '#5a3420', style: 'short', eye: '#3a2a1a', clothes: '#8a6a3a', trim: '#d8c090', bg: '#6a5a3a', beard: true }));
  add(JAILER, () => ({ skin: '#e0b088', hair: '#9a968e', style: 'bald', eye: '#4a4a5a', clothes: '#4a4a52', trim: '#2a2a32', bg: '#2a2a32', old: true, beard: true }));
  add(HERALD, () => ({ skin: SKIN, hair: '#d8b060', style: 'short', eye: '#2a5aa8', clothes: '#a83a3a', trim: '#e8b84a', bg: '#7a3a3a' }));
  for (const h of HOUSES) {
    const F = FOLK[h.id];
    add(F.elder, () => folkSpec(F.elder, h.id, 'elder'));
    add(F.merchant, () => folkSpec(F.merchant, h.id, 'merchant'));
    add(F.guard, () => folkSpec(F.guard, h.id, 'guard'));
    add(F.villager, () => folkSpec(F.villager, h.id, 'villager'));
    const R = F.ruler.replace(/^the /, 'The ');
    add(R, () => folkSpec(F.ruler, h.id, 'ruler'));
  }
  return r;
}

/** Register extra named speakers (the per-land locals). */
export function addFace(name: string, house: HouseId, role: 'local' | 'guard' | 'elder' | 'merchant' = 'local') {
  if (!registry) registry = build();
  if (!registry.has(name)) registry.set(name, { key: `face_${hash(name)}`, spec: () => folkSpec(name, house, role) });
}

/** The portrait texture for a speaker, or null if they have no face (signs, narration). */
export function portraitFor(scene: Phaser.Scene, speaker?: string): string | null {
  if (!speaker) return null;
  const hero = Save.data.hero;
  if (hero && speaker === hero.name) {
    const key = `face_hero_${hero.body}_${hero.hair}_${hero.hairColor}_${hero.eyeColor}_${hero.house}`;
    return faceTexture(scene, key, { skin: SKIN, hair: HAIR_COLORS[hero.hairColor], style: hero.body === 'girl' ? (['long', 'braid', 'bun', 'long', 'curly'] as Hair[])[hero.hair % 5] : (['short', 'cropped', 'curly', 'short', 'long'] as Hair[])[hero.hair % 5], eye: EYE_COLORS[hero.eyeColor], clothes: HCOL[hero.house], trim: '#e8d8b0', bg: BG[hero.house], flat: true });
  }
  if (!registry) registry = build();
  let e = registry.get(speaker);
  // Round 13: anyone without a set face gets one in the colours of the place you are standing in
  const here = (): HouseId => { try { return scene.scene.isActive('Capital') ? currentCapital() : currentLand(); } catch { return (Save.data.hero?.house ?? 'walton') as HouseId; } };
  if (!e && /Guard|Captain|Watch|Warden|Herald|Squire/.test(speaker)) { addFace(speaker, here(), 'guard'); e = registry.get(speaker); }
  if (!e && /Keeper|Smith|Merchant|Seller|Trader|Chandler|Tailor|Apothecary|Fletcher|Bowyer/.test(speaker)) { addFace(speaker, here(), 'merchant'); e = registry.get(speaker); }
  if (!e) { addFace(speaker, here()); e = registry.get(speaker); }
  return faceTexture(scene, e!.key, e!.spec());
}

/** Pick an expression from the line itself. */
export function exprFor(text: string): number {
  const t = text.toLowerCase();
  if (/(please|sorry|afraid|scared|don’t|don't|can’t|alone|lost|hurt|…|cry|dead|die)/.test(t)) return 2;
  if (/(thank|bless|welcome|!|ha!|friend|glad|well done|good)/.test(t)) return 1;
  return 0;
}
