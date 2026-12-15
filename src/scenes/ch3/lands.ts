import Phaser from 'phaser';
import type { HouseId } from '../../core/houses';
import { recall, remember } from '../../systems/world';
import { progress } from '../../systems/progress';
import { clock } from '../../systems/time';
import { addFace } from '../../art/portraits';

/**
 * Round 11 (G5, A7): every foreign land is its own place. Each has its own village layout and
 * landmarks, its own people and lines, and two unique events with their own outcomes. Standing
 * always goes to the house that owns the land. The homeland keeps the original layout.
 */
export interface LandCtx {
  house: HouseId;
  say(t: string | string[], who?: string): Promise<void>;
  choose(q: string, o: string[], who?: string): Promise<number>;
  change(delta: number, why?: string): void;
  kindle(k: 'kind' | 'dark'): Promise<void> | void;
  coin(n: number): void;
  spend(n: number): boolean;
  item(id: string, n?: number): void;
  hours(n: number): void;
  shake(): void;
  companion: boolean;
}
type XY = [number, number];
export interface LandNpc { name: string; sprite: 'npc_villager' | 'npc_merchant' | 'npc_elder' | 'npc_traveller' | 'npc_guard'; at: XY; tint?: number; flip?: boolean; lines: string[]; after: string }
export interface LandEvent { id: string; at: XY; run: (c: LandCtx) => Promise<void> }
export interface Land {
  cottages: [number, number][];
  stall: number; elder: XY; well: XY; still: XY; patch: XY; walk: [number, number]; lanterns: number[];
  draw: (s: Phaser.Scene) => void;
  npcs: LandNpc[];
  events: LandEvent[];
  shop: { hello: string; stock: string[]; mult: number };
}

/** Homeland layout (unchanged from Round 10). */
export const HOME_LAYOUT = { cottages: [[50, 0], [130, 1], [320, 0], [410, 1]] as [number, number][], stall: 220, elder: [290, 126] as XY, well: [268, 124] as XY, still: [147, 146] as XY, patch: [96, 144] as XY, walk: [160, 250] as [number, number], lanterns: [90, 180, 365, 455] };

// ---- tiny drawing helpers (pixel rects in world space) ----
const G = (s: Phaser.Scene, y: number) => s.add.graphics().setDepth(y);
const R = (g: Phaser.GameObjects.Graphics, c: number, x: number, y: number, w: number, h: number, a = 1) => g.fillStyle(c, a).fillRect(x, y, w, h);
const glow = (s: Phaser.Scene, x: number, y: number, c: number, sc = 0.4, a = 0.5) => { if (s.textures.exists('glow')) s.add.image(x, y, 'glow').setTint(c).setScale(sc).setAlpha(a).setBlendMode(Phaser.BlendModes.ADD).setDepth(9001); };
const wall = (s: Phaser.Scene, x: number, y: number, w: number, h: number) => (s as unknown as { wall: (x: number, y: number, w: number, h: number) => void }).wall(x, y, w, h);

/** A once-only event: first time a choice with outcomes; afterwards a line that depends on what you chose. */
async function once(c: LandCtx, id: string, ask: string, opts: string[], who: string | undefined, outs: ((c: LandCtx) => Promise<void>)[], after: string[]) {
  const k = `lev_${id}`, done = recall(k);
  if (done) { await c.say(after[done - 1] ?? after[0], who); return; }
  const ch = await c.choose(ask, [...opts, 'Leave'], who);
  if (ch < 0 || ch >= opts.length) return;
  remember(k, ch + 1);
  await outs[ch](c);
}
const roll = (stat: number, base: number) => Math.random() * 100 < base + stat * 4;

export const LANDS: Partial<Record<HouseId, Land>> = {
  // ---------------- BAYLOR: temperate desert, bears, the High Warlord ----------------
  baylor: {
    cottages: [[60, 1], [180, 0], [420, 1]], stall: 310, elder: [130, 112], well: [220, 128], still: [70, 146], patch: [370, 146], walk: [150, 260], lanterns: [120, 250, 370],
    draw: (s) => {
      // the oasis pool with two palms
      const g = G(s, 140); R(g, 0x2a7aa8, 384, 128, 56, 10, 0.9); R(g, 0x5ab0d8, 390, 129, 40, 3, 0.8); R(g, 0x8a7a48, 380, 137, 64, 2);
      for (const px of [380, 446]) { const t = G(s, 136); R(t, 0x7a5a32, px, 100, 3, 36); for (let i = 0; i < 5; i++) R(t, 0x5a8a3a, px - 10 + i * 2, 96 + (i % 2) * 3, 12, 3); }
      wall(s, 384, 128, 56, 8);
      // the bear totem: a sandstone obelisk with a carved bear
      const o = G(s, 112); R(o, 0xc08a5a, 246, 66, 12, 46); R(o, 0xa86e42, 254, 66, 4, 46); R(o, 0x6a3a22, 248, 76, 8, 6); R(o, 0x6a3a22, 249, 72, 2, 3); R(o, 0x6a3a22, 253, 72, 2, 3); R(o, 0xd8a878, 244, 110, 16, 3);
      wall(s, 244, 104, 16, 8);
      // the dice awning, striped red and cream
      const a = G(s, 106); for (let i = 0; i < 8; i++) R(a, i % 2 ? 0xe8d8b0 : 0xb03a2a, 30 + i * 5, 92, 5, 6); R(a, 0x6a4a2a, 30, 98, 2, 12); R(a, 0x6a4a2a, 68, 98, 2, 12); R(a, 0x8a5a3a, 40, 104, 20, 4);
    },
    npcs: [
      { name: 'Old Jamal the Storyteller', sprite: 'npc_elder', at: [190, 146], tint: 0xe8d0b0, lines: ['“Sit, sit. Have you heard how the first Warlord wrestled a bear for this valley? He lost. The bear liked him anyway.”', '“The Red Mesas hold the old bear-graves. Walk past them quietly.”', '“A story for a story. Tell me one day where you came from, stranger. Not today. Your eyes are still too new.”'], after: '“My stories are done for today. Come back when the sun is kinder.”' },
      { name: 'Layla the Camel-Girl', sprite: 'npc_villager', at: [430, 112], tint: 0xf0c890, flip: true, lines: ['“That one is Qamar. She bites everyone except me.”', '“Camels can smell water three valleys away. People can’t smell trouble three steps away.”'], after: '“Qamar says hello. Well. She spat. Same thing.”' },
    ],
    events: [
      { id: 'bay_wrestle', at: [250, 128], run: (c) => once(c, 'bay_wrestle', 'Under the bear totem a ring is scratched in the sand. Tamir the Ox, bare-chested, beckons. “Two falls of three. Win and the purse is yours.”', ['Wrestle him (Brawn)', 'Pay 3 marks to watch the next bout'], 'Tamir the Ox', [
        async (c) => { c.shake(); if (roll(progress().core.brawn, 25)) { c.coin(10); c.change(5, 'Threw Tamir the Ox at the bear totem'); await c.say(['You hook his heel and he goes down like a felled palm. The crowd roars.', '“Ha! The bear smiles on you. Take the purse.”'], 'Tamir the Ox'); } else { c.change(2, 'Wrestled honestly at the bear totem'); await c.say(['He lifts you like a sack of dates and sets you down very gently.', '“You lost, but you got up. In Baylor that counts.”'], 'Tamir the Ox'); } },
        async (c) => { if (!c.spend(3)) { await c.say('You haven’t 3 marks.'); return; } c.change(1); await c.say('Tamir throws a caravan guard twice. You learn where to put your feet. (You will remember.)', 'Tamir the Ox'); },
      ], ['“The bear-thrower returns! Nobody wants to wrestle you now.”', '“Back again? Get in the ring next time.”']) },
      { id: 'bay_camel', at: [410, 146], run: (c) => once(c, 'bay_camel', 'A camel stands knee-deep in the oasis and will not come out. Its owner is pulling on the rope and losing.', ['Coax it out with dates from the stall (2 marks)', 'Wade in and push', 'Laugh and walk on'], 'Layla the Camel-Girl', [
        async (c) => { if (!c.spend(2)) { await c.say('You haven’t 2 marks.'); return; } c.change(4, 'Coaxed a Baylor camel from the oasis'); await c.say('Qamar follows the dates out of the water like a lamb. Layla laughs. “You think like a camel. That is a compliment.”', 'Layla the Camel-Girl'); },
        async (c) => { c.shake(); c.change(3, 'Pushed a camel out of the oasis'); await c.say('You push. The camel sits down. You push harder. Eventually it gets bored and walks out, and you are soaked to the waist.', 'Layla the Camel-Girl'); },
        async (c) => { c.change(-3); await c.say('Layla’s glare follows you all the way to the cistern.'); },
      ], ['“Qamar remembers the dates. She keeps looking at you.”', '“The wet stranger! Your boots are still drying on my roof.”', 'Layla turns her back on you.']) },
      { id: 'bay_dice', at: [50, 116], run: (c) => once(c, 'bay_dice', 'Under a striped awning, three caravan guards play bone dice. “Five marks a throw, stranger.”', ['Throw honestly (5 marks, Luck)', 'Palm a loaded die (dark)'], 'Dice Players', [
        async (c) => { if (!c.spend(5)) { await c.say('You haven’t 5 marks.'); return; } if (roll(progress().core.luck, 30)) { c.coin(15); c.change(2); await c.say('Three bears! The guards groan and pay up, grinning.', 'Dice Players'); } else await c.say('Snake-eyes. “Sisaliss luck,” one of them says, and they all spit.', 'Dice Players'); },
        async (c) => { if (roll(progress().side.pickpocket, 20)) { c.coin(12); void c.kindle('dark'); await c.say('The die rolls true for you. Nobody notices. Nobody yet.'); } else { c.change(-6, 'Caught with a loaded die'); await c.say('A guard catches your wrist and shakes out the die. They throw you out of the shade, which here is worse than a beating.'); } },
      ], ['“The honest thrower! Sit, sit.”', 'The guards cover their dice when you come near.']) },
    ],
    shop: { hello: '“Spice, steel and shade. Haggle loud: the sun is watching.”', stock: ['mace', 'greatsword', 'jerkin', 'tonic', 'bandage', 'quiver'], mult: 1 },
  },

  // ---------------- SISALISS: whispering steppe, serpents, the Serpent Council ----------------
  sisaliss: {
    cottages: [[90, 0], [250, 1], [330, 0]], stall: 160, elder: [400, 128], well: [300, 146], still: [430, 146], patch: [40, 146], walk: [200, 340], lanterns: [60, 210, 290, 450],
    draw: (s) => {
      // the coiled serpent stone
      const g = G(s, 118); R(g, 0x6a7a62, 26, 106, 30, 12); R(g, 0x7a8a72, 30, 96, 22, 10); R(g, 0x8a9a82, 34, 86, 14, 10); R(g, 0x3a7a4a, 38, 80, 8, 6); R(g, 0xd8e040, 40, 82, 2, 1); R(g, 0x3a5a3a, 28, 116, 26, 2);
      wall(s, 26, 108, 30, 8);
      // dye vats: green, gold, red
      [0x3a9a4a, 0xd8b040, 0xa83a3a].forEach((col, i) => { const v = G(s, 112); R(v, 0x5a4a3a, 186 + i * 16, 100, 12, 10); R(v, col, 187 + i * 16, 100, 10, 3); });
      wall(s, 186, 102, 46, 6);
      // silk drying on lines between poles
      const l = G(s, 100); R(l, 0x5a4a3a, 380, 68, 2, 32); R(l, 0x5a4a3a, 460, 68, 2, 32); R(l, 0x3a2a1a, 380, 70, 82, 1); [0x3a9a4a, 0xe8d8b0, 0x6a8a3a, 0xd8b040].forEach((col, i) => R(l, col, 386 + i * 18, 71, 12, 16, 0.9));
    },
    npcs: [
      { name: 'Ssera the Dyer', sprite: 'npc_merchant', at: [210, 112], tint: 0xb8e0b0, lines: ['“Green for the Council. Gold for the harvest. Red…” She wrinkles her nose. “Red is for Baylor and for blood.”', '“The best green comes from crushed beetles. Don’t tell the silk buyers.”'], after: '“My hands are green to the elbow. Come back when they are clean. So: never.”' },
      { name: 'Tol the Grass-Listener', sprite: 'npc_villager', at: [110, 128], tint: 0xc8d8a0, lines: ['“Shh. Put your ear to the ground. Hear that? The grass is gossiping.”', '“It says you came from very far. Further than the map goes.”', '“It says the girl is not what she seems. But the grass says that about everyone.”'], after: '“The grass is quiet today. That is when I worry.”' },
    ],
    events: [
      { id: 'sis_dye', at: [210, 128], run: (c) => once(c, 'sis_dye', 'Ssera needs one more hand to stir a vat for the Council’s new banner. “Choose the colour. Choose well.”', ['Stir the green vat', 'Stir the gold vat', 'Stir the red vat'], 'Ssera the Dyer', [
        async (c) => { c.change(5, 'Dyed the Council banner green'); await c.say('The banner comes out the green of spring grass. Ssera hangs it with her own hands.', 'Ssera the Dyer'); },
        async (c) => { c.coin(4); c.change(1); await c.say('“Gold. Not wrong. Not right.” She sells it to a Walton trader instead and gives you a cut.', 'Ssera the Dyer'); },
        async (c) => { c.change(-4, 'Dyed a Sisaliss banner Baylor red'); await c.say('The whole street goes silent. A child starts laughing. Ssera does not.', 'Ssera the Dyer'); },
      ], ['“Our banner flies green over the Council hall. Your green.”', '“The Walton trader paid well for our gold.”', '“The red one is still in the vat. We use it to scare children.”']) },
      { id: 'sis_stone', at: [70, 128], run: (c) => once(c, 'sis_stone', 'The serpent stone is warm. Locals say if you whisper a true secret to it, the grass will keep you safe.', ['Whisper a true secret', 'Whisper a lie', 'Pour a cup of milk at its base'], undefined, [
        async (c) => { c.change(4, 'Told the serpent stone a truth'); void c.kindle('kind'); await c.say('You whisper it. The grass bends away from you in a slow ring, as if listening.'); await c.say('“It liked that one. Last fellow told it he’d never cheated at dice. The grass laughed for a week.”', 'Old Grass-Wife'); },
        async (c) => { c.item('nightshade', 1); c.change(-2); await c.say('The grass hisses. Something cold brushes your ankle. When you look down, a sprig of nightshade lies on your boot.'); },
        async (c) => { c.change(3, 'Honoured the serpent stone'); await c.say('A thin green snake drinks the milk, looks at you, and goes. Tol, watching, looks impressed.'); },
      ], ['The grass bends politely around your boots.', 'The grass hisses when you pass.', 'A thin green snake suns itself on the stone. It does not leave.']) },
    ],
    shop: { hello: '“Silk, quickblades and quiet. The grass hears every price.”', stock: ['quickblade', 'bow', 'quiver', 'tonic', 'bandage', 'jerkin'], mult: 1 },
  },

  // ---------------- WALTON: the Gilded Harbour, the Merchant Prince ----------------
  walton: {
    cottages: [[40, 1], [110, 0], [300, 1]], stall: 200, elder: [250, 128], well: [130, 146], still: [380, 146], patch: [190, 146], walk: [60, 180], lanterns: [80, 160, 340, 440],
    draw: (s) => {
      // the quay: planks, a moored cog and bollards
      const q = G(s, 96); R(q, 0x2a6a9a, 360, 84, 110, 14); R(q, 0x5aa0c8, 360, 86, 110, 2, 0.7); for (let x = 360; x < 470; x += 8) R(q, 0x8a6a42, x, 96, 7, 6); R(q, 0x6a4a2a, 360, 102, 110, 2);
      R(q, 0x6a4a2a, 390, 72, 46, 10); R(q, 0x4a3420, 392, 80, 42, 3); R(q, 0x5a4a3a, 412, 40, 2, 32); R(q, 0xe8e0c8, 400, 44, 24, 20, 0.95); R(q, 0x3a5a8a, 400, 52, 24, 3);
      wall(s, 360, 92, 110, 10);
      // the lighthouse at the far west of the village
      const l = G(s, 104); R(l, 0xe8e0d0, 176, 40, 14, 64); for (let y = 48; y < 100; y += 14) R(l, 0xa83a3a, 176, y, 14, 5); R(l, 0x4a4a52, 174, 34, 18, 6); R(l, 0xffe090, 179, 36, 8, 4);
      glow(s, 183, 38, 0xffe090, 0.5, 0.6);
      // apple barrels and crates
      const b = G(s, 140); for (const [x, y] of [[436, 124], [450, 126], [442, 134]]) { R(b, 0x7a5a32, x, y, 10, 10); R(b, 0x4a3420, x, y + 3, 10, 1); R(b, 0xc83a2a, x + 2, y - 1, 6, 2); }
      wall(s, 434, 124, 28, 18);
    },
    npcs: [
      { name: 'Captain Merrow', sprite: 'npc_guard', at: [400, 112], tint: 0xd0d8f0, lines: ['“Three days out of the Gilded Harbour and not a single storm. Bad luck, that. The sea is saving it up.”', '“The Merchant Prince owns half the ships in this harbour. The other half owe him money.”'], after: '“Tide turns at dusk. I sail with it. Don’t stand on my ropes.”' },
      { name: 'Dockhand Fenn', sprite: 'npc_villager', at: [320, 128], tint: 0xf0d8b0, lines: ['“Apples for Aurelion, salt for Durrah, and something in these crates that ticks. Don’t ask.”', '“Ever seen the lighthouse lamp go out? Me neither. Keeper’s getting old though.”'], after: '“Back to hauling. Somebody’s got to.”' },
    ],
    events: [
      { id: 'wal_customs', at: [370, 128], run: (c) => once(c, 'wal_customs', 'A customs clerk asks you to hold the lantern while she tallies crates. One crate is marked “apples” but clinks like steel.', ['Point out the crate', 'Take the captain’s quiet bribe (10, dark)', 'Say nothing'], 'Customs Clerk Odile', [
        async (c) => { c.change(5, 'Caught a smuggled crate at the Walton quay'); c.coin(4); await c.say('The crate is full of Baylor blades. Odile writes your name in the ledger with a flourish and pays a finder’s fee.', 'Customs Clerk Odile'); },
        async (c) => { c.coin(10); void c.kindle('dark'); c.change(-3); await c.say('The captain presses coins into your glove as the crate goes by. Odile frowns at her numbers all evening.'); },
        async (c) => { await c.say('The crate goes by. You will hear about it later, or you won’t.'); },
      ], ['“My finest lantern-holder! The ledger remembers you.”', 'Odile counts the crates twice when you are near.', 'Odile nods to you, distracted.']) },
      { id: 'wal_light', at: [190, 128], run: (c) => once(c, 'wal_light', 'The lighthouse keeper, old Barnaby, is wheezing at the foot of the stairs. “Lamp’s guttering. Ships coming in at dusk. My knees won’t make the climb.”', ['Climb and trim the lamp for him', 'Charge him 5 marks to do it'], 'Keeper Barnaby', [
        async (c) => { c.hours(1); c.change(6, 'Kept the Walton lighthouse lit'); void c.kindle('kind'); await c.say(['Two hundred steps. The lamp flares bright as a second sun.', 'At dusk three ships come in safe. Barnaby makes sure the whole harbour knows who climbed.'], 'Keeper Barnaby'); },
        async (c) => { c.hours(1); c.coin(5); c.change(1); await c.say('He pays. You climb. The ships come in. In Walton, nobody thinks the worse of you for charging. Much.', 'Keeper Barnaby'); },
      ], ['“There’s my climber! The lamp’s never burned so bright.”', '“Good work, for a price. The Walton way.”']) },
    ],
    shop: { hello: '“Ledgered and stamped, every item. Walton prices: fair, plus a little.”', stock: ['mail', 'bow', 'quiver', 'tonic', 'bandage', 'quickblade'], mult: 1.1 },
  },

  // ---------------- EMBERA: the frozen north, the Flame-Warden ----------------
  embera: {
    cottages: [[70, 0], [200, 1], [290, 0], [430, 1]], stall: 360, elder: [130, 128], well: [250, 146], still: [40, 146], patch: [420, 146], walk: [160, 320], lanterns: [30, 140, 250, 470],
    draw: (s) => {
      // the frozen pond
      const p = G(s, 144); R(p, 0xbfe0f0, 92, 134, 70, 12, 0.95); R(p, 0xffffff, 100, 136, 30, 2, 0.8); R(p, 0x8ab0c8, 120, 140, 1, 5); R(p, 0x8ab0c8, 121, 139, 6, 1);
      wall(s, 92, 136, 70, 8);
      // the ember shrine: a stone brazier with an undying flame
      const e = G(s, 110); R(e, 0x5a5a62, 236, 96, 28, 14); R(e, 0x6a6a72, 240, 90, 20, 6); R(e, 0xff7020, 244, 82, 12, 8); R(e, 0xffc040, 247, 78, 6, 6); R(e, 0xfff0b0, 249, 80, 2, 3);
      glow(s, 250, 82, 0xff8030, 0.8, 0.7);
      s.add.particles(250, 80, 'mote', { speedY: { min: -18, max: -8 }, speedX: { min: -4, max: 4 }, scale: { start: 1, end: 0 }, lifespan: 1200, frequency: 140, tint: [0xffa040, 0xff6020], blendMode: 'ADD' }).setDepth(111);
      wall(s, 236, 100, 28, 10);
      // a fish-drying rack and an axe log
      const r = G(s, 108); R(r, 0x5a3a22, 316, 84, 2, 24); R(r, 0x5a3a22, 346, 84, 2, 24); R(r, 0x4a2a1a, 316, 86, 32, 1); for (let i = 0; i < 4; i++) R(r, 0xa8b0b8, 320 + i * 7, 87, 3, 8);
      const a = G(s, 132); R(a, 0x6a4a2a, 450, 120, 12, 12); R(a, 0x8a6a42, 451, 120, 10, 2); R(a, 0xb8bcc8, 456, 114, 1, 7);
    },
    npcs: [
      { name: 'Skald Torvi', sprite: 'npc_elder', at: [320, 128], tint: 0xe0d8f0, lines: ['“Every winter I sing the Long Saga. It takes nine nights. Last year somebody fell asleep on night two. We still talk about him.”', '“The Burning Peak has never gone dark. Not once in a thousand winters. Not yet.”'], after: '“My throat is resting. Bring mead.”' },
      { name: 'Little Asa', sprite: 'npc_villager', at: [180, 128], tint: 0xfff0e0, lines: ['“Are you a real knight? Can you skate? I can skate backwards.”', '“Mama says don’t go on the pond past the reeds. The ice there is thin like paper.”'], after: '“I’m busy. I’m building a snow bear.”' },
    ],
    events: [
      { id: 'emb_shrine', at: [250, 124], run: (c) => once(c, 'emb_shrine', 'The shrine-keeper stops you at the undying flame. “None warm themselves here who cannot speak the words of the house.”', ['“For an ember burns brightest in the dark.”', '“The fire never dies.”', '“Winter is coming.”'], 'Shrine-Keeper Solvei', [
        async (c) => { c.change(6, 'Spoke the words of House Embera at the shrine'); void c.kindle('kind'); await c.say(['The keeper smiles for the first time. “Then warm yourself, ember-friend.”', 'The flame leans toward you, just a little.'], 'Shrine-Keeper Solvei'); },
        async (c) => { c.change(-1); await c.say('“Close. Close is cold, out here.” She turns you away kindly.', 'Shrine-Keeper Solvei'); },
        async (c) => { c.change(-2); await c.say('“It is always coming. That is not the point.” She does not smile.', 'Shrine-Keeper Solvei'); },
      ], ['“Ember-friend. Warm yourself.”', '“Have you learned the words yet?”', 'The keeper pretends not to see you.']) },
      { id: 'emb_axe', at: [440, 128], run: (c) => once(c, 'emb_axe', 'Shieldmaidens are throwing hand-axes at a log. One holds out an axe, handle first. “Hit the knot and drink free all winter.”', ['Throw (Dexterity)', 'Throw with your eyes shut (Luck)'], 'Shieldmaiden Ragna', [
        async (c) => { if (roll(progress().core.dex, 25)) { c.change(5, 'Split the knot at the Embera axe-log'); c.coin(6); await c.say('Thunk. Dead centre. The shieldmaidens bang their shields and pour you something that burns.', 'Shieldmaiden Ragna'); } else { c.change(1); await c.say('The axe bounces off and lands in a snowbank. “Again next winter,” Ragna says, not unkindly.', 'Shieldmaiden Ragna'); } },
        async (c) => { if (roll(progress().core.luck, 15)) { c.change(7, 'Hit the knot blindfolded'); c.coin(8); await c.say('Thunk. Silence. Then a roar. They will be telling this one in the Long Saga.', 'Shieldmaiden Ragna'); } else { c.shake(); await c.say('The axe sails over the log, over the rack and into Torvi’s door. He is not amused.', 'Skald Torvi'); } },
      ], ['“The knot-splitter! Sit, drink.”', '“Ready to try again with your eyes open?”']) },
    ],
    shop: { hello: '“Furs, flasks and good steel. Nothing that breaks in the cold.”', stock: ['greatsword', 'mail', 'jerkin', 'tonic', 'bandage', 'mace'], mult: 1 },
  },

  // ---------------- MITHIUS: Grimwater, barrows and vaults, the Shade Conclave ----------------
  mithius: {
    cottages: [[150, 1], [240, 0], [440, 0]], stall: 60, elder: [330, 128], well: [190, 146], still: [270, 146], patch: [420, 146], walk: [100, 220], lanterns: [100, 200, 300, 390],
    draw: (s) => {
      // the standing stones
      const g = G(s, 112); [[300, 70, 10, 38], [316, 78, 8, 30], [330, 66, 10, 42], [346, 80, 8, 28], [360, 72, 10, 36]].forEach(([x, y, w, h]) => { R(g, 0x5a5a6a, x, y, w, h); R(g, 0x7a7a8a, x, y, 3, h); R(g, 0x8a6aaa, x + 3, y + 10, 2, 2, 0.8); });
      glow(s, 330, 90, 0x8a6aff, 0.6, 0.35);
      wall(s, 298, 100, 74, 8);
      // the crypt door in a mound
      const d = G(s, 106); R(d, 0x3a4a3a, 380, 84, 50, 22); R(d, 0x4a5a4a, 386, 80, 38, 6); R(d, 0x5a5a62, 396, 88, 18, 18); R(d, 0x1a1420, 399, 91, 12, 15); R(d, 0x8a8a92, 404, 96, 2, 2);
      wall(s, 380, 96, 50, 10);
      // a crow perch
      const c = G(s, 120); R(c, 0x3a2a22, 20, 92, 2, 28); R(c, 0x3a2a22, 12, 94, 18, 2); [14, 22, 27].forEach((x) => R(c, 0x1a1a22, x, 90, 3, 4));
    },
    npcs: [
      { name: 'Mourner Agathe', sprite: 'npc_villager', at: [120, 128], tint: 0xc8c0d8, lines: ['“I am paid to weep at funerals. I am very good. I once made a tax collector cry.”', '“The Conclave buries its dead with their eyes open, so they can watch who comes to the grave.”'], after: '“No funerals today. I am practising my sniff.”' },
      { name: 'Crow-Keeper Bram', sprite: 'npc_elder', at: [40, 116], tint: 0xb8b0c8, lines: ['“My crows carry messages to every house in Aldmoor. They read them too. Crows are terrible gossips.”', '“That one is Inkwell. He stole a ring from the Conclave once. They made him a member.”'], after: '“Caw. That means go away. In crow.”' },
    ],
    events: [
      { id: 'mit_crypt', at: [405, 120], run: (c) => once(c, 'mit_crypt', 'Letters are carved on the crypt door: “The more you take from me, the bigger I become. What am I?”', ['“A hole.”', '“A debt.”', '“Silence.”'], undefined, [
        async (c) => { c.item('bandage', 2); c.item('poison', 1); c.change(4, 'Answered the riddle of the Grimwater crypt'); await c.say(['The door grinds open a hand’s width. Inside, on a stone shelf: two bandages and a vial, left for whoever was clever.', 'From somewhere below, someone claps, slowly.']); },
        async (c) => { c.change(1); await c.say('“A Walton answer. Not wrong, in Walton.” The voice from the dark sounds bored. Nothing opens.', 'Voice in the Crypt'); },
        async (c) => { c.shake(); c.change(-1); await c.say('Cold air breathes out of the cracks, and your lantern gutters. You decide not to guess again.'); },
      ], ['The crypt door stands a hand’s width open. Nobody has closed it.', 'The dry voice laughs as you pass.', 'The crypt door is very closed.']) },
      { id: 'mit_crow', at: [60, 128], run: (c) => once(c, 'mit_crow', 'Bram offers to send a crow anywhere in Aldmoor for 3 marks. “Or,” he says, “I could tell you what the last crow carried. For 6.”', ['Send a crow to say Elowen is safe (3)', 'Buy the last crow’s secret (6)'], 'Crow-Keeper Bram', [
        async (c) => { if (!c.spend(3)) { await c.say('You haven’t 3 marks.'); return; } c.change(3, 'Sent word for a lost child through Grimwater crows'); void c.kindle('kind'); await c.say(['Inkwell takes the note and is gone over the barrows.', c.companion ? 'Elowen watches him go until he is a dot. “Do you think someone will read it?”' : 'You hope someone, somewhere, reads it.'], 'Crow-Keeper Bram'); },
        async (c) => { if (!c.spend(6)) { await c.say('You haven’t 6 marks.'); return; } c.change(-1); await c.say(['Bram leans close. “The Shade Conclave asked about a knight from nowhere, and a girl with a braid.”', '“That is all. That is plenty.”'], 'Crow-Keeper Bram'); },
      ], ['“Inkwell came back with nothing in his beak. That’s good news, in crow.”', '“The Conclave is still asking about you. I told them nothing. Mostly.”']) },
    ],
    shop: { hello: '“Vials, blades and bandages. Silas Crane asks no questions; he already knows.”', stock: ['quickblade', 'bandage', 'tonic', 'jerkin', 'quiver', 'bow'], mult: 1 },
  },

  // ---------------- CHOSEN: Haloport, the Palm Shallows, the High Hierophant ----------------
  chosen: {
    cottages: [[120, 0], [210, 1], [380, 0]], stall: 300, elder: [60, 128], well: [430, 146], still: [180, 146], patch: [250, 146], walk: [100, 260], lanterns: [40, 160, 260, 450],
    draw: (s) => {
      // the star-pillar with a glowing orb
      const g = G(s, 112); R(g, 0xf4f0e4, 20, 60, 12, 52); R(g, 0xd8d0c0, 28, 60, 4, 52); R(g, 0xc8a050, 16, 56, 20, 4); R(g, 0xc8a050, 16, 108, 20, 4);
      R(g, 0xd8f0ff, 22, 46, 8, 8); glow(s, 26, 50, 0x8ad8ff, 0.7, 0.7);
      wall(s, 16, 104, 20, 8);
      // drying nets and an outrigger canoe on the sand
      const n = G(s, 104); R(n, 0x8a6a3a, 430, 72, 2, 30); R(n, 0x8a6a3a, 466, 72, 2, 30); for (let y = 74; y < 98; y += 4) R(n, 0xc8b890, 430, y, 38, 1, 0.8); for (let x = 432; x < 466; x += 4) R(n, 0xc8b890, x, 74, 1, 24, 0.8);
      const k = G(s, 134); R(k, 0x8a5a2a, 330, 128, 44, 5); R(k, 0x6a3a1a, 334, 132, 36, 2); R(k, 0x8a6a3a, 340, 122, 1, 6); R(k, 0x8a6a3a, 364, 122, 1, 6); R(k, 0x6a4a2a, 336, 121, 32, 2);
      wall(s, 330, 126, 44, 8);
    },
    npcs: [
      { name: 'Star-Reader Ilima', sprite: 'npc_elder', at: [100, 112], tint: 0xf0f0ff, lines: ['“The stars over Haloport are closer than anywhere else. That is why the temple is here. And the fishing is good.”', '“Last month a new star appeared. Then it moved. Stars should not move.”'], after: '“The sky is cloudy in my head today. Come back at dusk.”' },
      { name: 'Fisher Kai', sprite: 'npc_villager', at: [400, 128], tint: 0xe8c8a0, lines: ['“Race you to the reef! No? Coward. Friendly coward.”', '“The turtles come up on the beach to lay eggs. Touch one and the priests will feed you to the crabs.”'], after: '“Tide’s out. Nothing to catch but sunburn.”' },
    ],
    events: [
      { id: 'cho_stars', at: [50, 128], run: (c) => once(c, 'cho_stars', 'Ilima hands you a brass lens. “Choose a star. I will read it for you.”', ['The bright one shaped like a sword', 'The small one beside it', 'The grey smudge low in the east'], 'Star-Reader Ilima', [
        async (c) => { c.change(4, 'Had your star read in Haloport'); await c.say('“The Knight. It burns hard and brief. It means a long road and a short rest.” She frowns. “Rest anyway.”', 'Star-Reader Ilima'); },
        async (c) => { c.change(5, 'Chose the Child-star in Haloport'); void c.kindle('kind'); await c.say(['“The Child. It never leaves the Knight’s side.” She glances at you strangely.', c.companion ? 'Elowen tugs your sleeve. “She means me, doesn’t she? I’m the Child. I’m a star.”' : '“Someone is waiting for you, I think.”'], 'Star-Reader Ilima'); },
        async (c) => { c.change(2); await c.say(['Ilima lowers the lens very slowly. “That is not a star. That is the Greyfall.”', '“The Hierophant should hear of this.”'], 'Star-Reader Ilima'); },
      ], ['“Your sword-star is bright tonight.”', '“The Child-star is still beside the Knight. Good.”', '“The grey smudge is a little bigger. Do not tell anyone I said so.”']) },
      { id: 'cho_turtle', at: [360, 146], run: (c) => once(c, 'cho_turtle', 'A sea turtle lies on its back above the tide line, flippers waving slowly. A gull is watching hopefully.', ['Flip it and walk it to the water', 'Take its shell to sell (dark)', 'Race Kai to the reef instead (Vigor)'], undefined, [
        async (c) => { c.change(6, 'Saved a sacred turtle in Haloport'); void c.kindle('kind'); await c.say(['It is heavier than it looks. At the water it turns its old eyes on you, then is gone.', 'Kai, who saw, tells everyone by noon.']); },
        async (c) => { c.coin(10); void c.kindle('dark'); c.change(-8, 'Killed a sacred turtle'); await c.say('Ten marks from a shell-trader who will not meet your eye. The priests hear by nightfall. They always hear.'); },
        async (c) => { if (roll(progress().core.vigor, 25)) { c.coin(6); c.change(3, 'Beat Kai to the reef'); await c.say('You touch the reef first, half-drowned and laughing. Kai pays up and someone else flips the turtle.', 'Fisher Kai'); } else { c.change(1); await c.say('Kai wins by a boat-length. Someone else flips the turtle while you cough up the sea.', 'Fisher Kai'); } },
      ], ['A small turtle track runs from the dunes to the water. Kai grins at you.', 'People step out of your way on the beach. Not politely.', '“Rematch?” Kai calls.']) },
    ],
    shop: { hello: '“Candles, blessings and blades. Everything here has been prayed over, even the arrows.”', stock: ['tonic', 'bandage', 'bow', 'quiver', 'mail', 'mace'], mult: 1 },
  },
};

/** Register faces for the land's people so portraits match their house. */
export function landFaces(house: HouseId) {
  const L = LANDS[house];
  if (!L) return;
  for (const n of L.npcs) addFace(n.name, house, n.sprite === 'npc_elder' ? 'elder' : n.sprite === 'npc_guard' ? 'guard' : 'local');
}

/** An NPC's next line: walks through their lines once, then a resting line; a new day brings one fresh repeat. */
export function npcLine(house: HouseId, i: number): string {
  const n = LANDS[house]!.npcs[i];
  const k = `lnpc_${house}_${i}`;
  const seen = recall(k) ?? 0;
  if (seen < n.lines.length) { remember(k, seen + 1); return n.lines[seen]; }
  return n.after.replace('today', clock().season === 'Winter' ? 'this winter' : 'today');
}

/** Round 11 (G5): each foreign capital gets its own performer and one event only it has. */
export interface CapitalExtra { singer: { who: string; ask: string; song: string }; who: string; tint: number; event: (c: LandCtx) => Promise<void> }
export const CAPITALS: Record<HouseId, CapitalExtra> = {
  baylor: { singer: { who: 'Drummer Idris', ask: 'A drummer pounds out the march of the Warlord’s riders on a goat-skin drum.', song: '“Every rider in Durrah learns this beat before they learn to walk. It means: we are coming, and we are thirsty.”' }, who: 'Bear-Keeper Nasir', tint: 0xe8c8a0,
    event: (c) => once(c, 'cap_bay_bear', 'In a stone pit, a chained old bear paces. Its keeper sighs. “The Warlord wants it to fight at the feast. It is too old. It will die.”', ['Speak for the bear to the Warlord’s steward', 'Bet on the bear (5)'], 'Bear-Keeper Nasir', [
      async (c) => { c.change(5, 'Spoke for an old bear in Durrah'); void c.kindle('kind'); await c.say('The steward grumbles, but the bear is “retired to the Warlord’s gardens.” Nasir hugs you, which is like being hugged by a door.', 'Bear-Keeper Nasir'); },
      async (c) => { if (!c.spend(5)) { await c.say('You haven’t 5 marks.'); return; } c.coin(12); c.change(-2); await c.say('The old bear wins, somehow. You win 12 marks. Nasir will not look at you.', 'Bear-Keeper Nasir'); },
    ], ['“The old bear sleeps in the gardens now. It snores like thunder.”', 'Nasir turns away from you.']) },
  sisaliss: { singer: { who: 'Flute-Player Sevi', ask: 'A flute-player charms a basket of green snakes into a slow dance.', song: '“The snakes do not hear the music. They feel me breathing. Breathe slowly in Sesh’varin, stranger.”' }, who: 'Councillor’s Scribe Ashk', tint: 0xb8d8b0,
    event: (c) => once(c, 'cap_sis_scroll', 'A Council scribe has dropped a sealed scroll in the grass. On it: the Baylor bear, crossed out in green ink.', ['Return it to the Council hall', 'Read it first (dark)'], 'Councillor’s Scribe Ashk', [
      async (c) => { c.change(5, 'Returned a Serpent Council scroll'); await c.say('Ashk nearly faints with relief. “The Council remembers every kindness. Every one.”', 'Councillor’s Scribe Ashk'); },
      async (c) => { void c.kindle('dark'); c.change(-3); await c.say(['It is a list of Baylor caravan routes, with “burn” written beside two of them.', 'You put it back. Somebody saw the broken seal.']); },
    ], ['Ashk bows very low to you.', 'Ashk hurries past, clutching his scrolls.']) },
  walton: { singer: { who: 'Auctioneer Quill', ask: 'Not a singer: an auctioneer, rattling off bids so fast it sounds like a song.', song: '“Sold! To the lady with the gold teeth! In Aurelion, friend, everything is for sale, even the song.”' }, who: 'Guild-Master Pell', tint: 0xd8d8f0,
    event: (c) => once(c, 'cap_wal_auction', 'A sealed lot goes up: “one box, contents unknown.” The bidding stops at 8 marks. The guild-master looks at you.', ['Bid 9 marks', 'Bid it up and drop out (dark)'], 'Guild-Master Pell', [
      async (c) => { if (!c.spend(9)) { await c.say('You haven’t 9 marks.'); return; } c.item('draught', 1); c.item('tonic', 1); c.change(3, 'Bought blind at the Aurelion auction'); await c.say('Inside: a Healing Draught, a Tonic, and a note: “Thank you for your business.” Very Walton.', 'Guild-Master Pell'); },
      async (c) => { void c.kindle('dark'); c.change(-2); await c.say('You bid against a merchant until he pays 20 for a box of buttons. Pell’s eyes narrow. He knows the trick; he invented it.', 'Guild-Master Pell'); },
    ], ['“Back for another lot? I keep the good boxes for regulars.”', 'Pell has a guard stand next to you for the whole auction.']) },
  embera: { singer: { who: 'Skald Yrsa', ask: 'A skald with frost in her braids sings of the first Flame-Warden carrying fire up the Burning Peak.', song: '“She climbed for nine days with an ember in her bare hands. When she reached the top, her hands were ash, and the peak was burning. It still is.”' }, who: 'Watch-Captain Brandr', tint: 0xe0e0f0,
    event: (c) => once(c, 'cap_emb_watch', 'On the wall, a brazier has gone out. The watch-captain glares at a shaking young guard. “Out on watch. In Emberhold. Do you know what that means?”', ['Relight it before anyone else sees', 'Take the blame for the boy'], 'Watch-Captain Brandr', [
      async (c) => { c.change(4, 'Relit an Emberhold watch-fire'); await c.say('It catches on the third strike. Brandr pretends he saw nothing, which is how Embera says thank you.', 'Watch-Captain Brandr'); },
      async (c) => { c.change(6, 'Took the blame for a young Embera guard'); void c.kindle('kind'); await c.say('Brandr stares at you a long time. “A foreigner, covering for one of mine.” He laughs, once, like a cracked bell. “Go on, both of you.”', 'Watch-Captain Brandr'); },
    ], ['“The fires burn bright tonight. Your doing, I hear.”', '“The boy has not let a fire go out since. You shamed him well.”']) },
  mithius: { singer: { who: 'Masked Mummer', ask: 'A mummer in a white mask acts out a funeral, playing both the mourner and the corpse.', song: '“In Nocthaven we rehearse our deaths so we are not nervous on the day. Would you like a rehearsal? Half price.”' }, who: 'Vault-Warden Isolde', tint: 0xc8c0e0,
    event: (c) => once(c, 'cap_mit_vault', 'At the top of the stairs to the Under-Vaults, a warden blocks the way. “The Conclave lets one stranger a year look into the vaults. Today it is you. Or nobody.”', ['Look into the vaults', 'Refuse politely'], 'Vault-Warden Isolde', [
      async (c) => { c.hours(1); c.change(4, 'Looked into the Under-Vaults'); await c.say(['Below: shelves of jars, and in every jar a candle that does not burn down.', '“One for every soul in Nocthaven,” Isolde says. “Yours is not here. Yet.”'], 'Vault-Warden Isolde'); },
      async (c) => { c.change(2, 'Refused the vaults with good manners'); await c.say('“Wise,” Isolde says. “The last one who looked is still down there. Counting.”', 'Vault-Warden Isolde'); },
    ], ['Isolde nods. “Your candle is still not on the shelves. Good.”', '“Still refusing? Good. Stay that way.”']) },
  chosen: { singer: { who: 'Choir-Child Mele', ask: 'A child in a white robe sings the dawn hymn alone on the temple steps, perfectly.', song: '“The Hierophant says I have the voice of the morning star. I just like singing. The gulls join in sometimes.”' }, who: 'Acolyte Kahu', tint: 0xf0f0ff,
    event: (c) => once(c, 'cap_cho_pilgrim', 'A pilgrim has fainted on the hot temple steps. An acolyte hesitates: pilgrims must climb unaided, by temple law.', ['Carry her up anyway', 'Shade her and fetch water, but let her climb'], 'Acolyte Kahu', [
      async (c) => { c.change(-1); void c.kindle('kind'); await c.say('You carry her to the top. The priests frown at the broken rule. The pilgrim, waking, kisses your hand.', 'Acolyte Kahu'); },
      async (c) => { c.change(5, 'Helped a pilgrim the temple way'); await c.say('She drinks, rests, and climbs the last steps herself. The priests nod. Rules and kindness, both.', 'Acolyte Kahu'); },
    ], ['The pilgrim you carried waves to you from the steps.', 'Kahu smiles. “You understood the steps.”']) },
};
