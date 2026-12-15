import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4174/';
const OUT = '/workspace/knightfall/shots/live/';
const T = process.env.TAG || 'r13';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k, hold = 140) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); await sleep(90); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const shot = (n) => pg.screenshot({ path: OUT + `${T}_${n}.png` });
const log = (...a) => console.log(...a);
const scenes = () => kf('window.__kf.scene()');
const UI = `window.__kf.game.scene.getScene('UI')`;
const uiKind = () => kf(`${UI}.pending?.kind ?? null`);
const uiText = () => kf(`${UI}.full`);
const waitScene = async (n, s = 30) => { for (let i = 0; i < s * 2; i++) { if (((await scenes()) || []).includes(n)) return true; await sleep(500); } return false; };
const core = { dex: 10, faith: 10, occult: 10, brawn: 12, luck: 10, vigor: 10, int: 10, poise: 10 };
const save = (mem, extra = {}) => ({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'boy', hair: 0, hairColor: 1, eyes: 0, eyeColor: 1, house: 'baylor', name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 0, core, side: { speech: 5, pickpocket: 5 }, stars: ['root'], equipped: 'shortsword' }, w: { coin: 200, inv: { shortsword: 1, tonic: 1 }, weapon: 'shortsword', armor: null, standing: { baylor: 50, chosen: 50, embera: 50, mithius: 50, sisaliss: 50, walton: 50 }, mem, companion: true, fine: 0, sv: 2, ...extra } });
await pg.goto(BASE);
await pg.evaluate((s) => localStorage.setItem('knightfall.save.v1', JSON.stringify(s)), save({ arrived: 1, metElder: 1, edgeNote: 1 }));
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
await waitScene('Homeland'); await sleep(2500);
for (let i = 0; i < 10 && (await kf('window.__kf.talking()')); i++) { await press('Enter'); await sleep(300); }
const H = `window.__kf.game.scene.getScene('Homeland')`;
if (!process.env.BATTLE_ONLY) {
// 1. map locked before the road is safe: M gives a witty line
await press('KeyM'); await sleep(1200);
log('locked map line:', await uiText(), 'scenes', await scenes());
await shot('map_locked');
for (let i = 0; i < 5 && (await kf('window.__kf.talking()')); i++) { await press('Enter'); await sleep(400); }
// 2. shops: walk into the first cottage door (speciality) in the Baylor homeland
const cx = await kf(`${H}.things.filter(t => t.hintY === 82 && t.priority === 1).map(t => t.x)`);
log('door spots', JSON.stringify(cx));
await kf(`(() => { const s = ${H}; s.player.x = ${cx[0]}; s.player.y = 107; })()`); await sleep(600);
await press('KeyE'); await sleep(1800);
log('after door', await scenes());
await shot('shop_special');
const coin0 = await kf('window.__kf.save().w.coin');
await press('Enter'); await sleep(1200);
const coin1 = await kf('window.__kf.save().w.coin');
log('bought: coin', coin0, '->', coin1, 'inv', JSON.stringify(await kf('window.__kf.save().w.inv')), 'weapon', await kf('window.__kf.save().w.weapon'));
await shot('shop_bought');
await press('ArrowRight'); await sleep(500); await shot('shop_sell');
await press('Escape'); await sleep(2200);
log('after leave', await scenes());
// alchemist door
await kf(`(() => { const s = ${H}; s.player.x = ${cx[1]}; s.player.y = 107; })()`); await sleep(600);
await press('KeyE'); await sleep(1800); await shot('shop_alchemist'); await press('Escape'); await sleep(2200);
// inn
await kf(`(() => { const s = ${H}; s.player.x = ${cx[2]}; s.player.y = 107; })()`); await sleep(600);
await press('KeyE'); await sleep(1800); await shot('shop_inn'); await press('Escape'); await sleep(2200);
// 3. road made safe: M opens the map, also with Elowen following; Esc/M closes
await kf(`(() => { window.__kf.save().w.mem.roadWins = 1; })()`);
await kf(`(() => { const s = ${H}; s.player.x = 30; s.player.y = 134; })()`); await sleep(800);
await press('KeyM'); await sleep(1800);
log('M ->', await scenes());
await shot('map_open');
await press('KeyM'); await sleep(2500);
log('M again ->', await scenes());
await waitScene('Homeland'); await sleep(2000);
for (let i = 0; i < 6 && (await kf('window.__kf.talking()')); i++) { await press('Enter'); await sleep(300); }
// pause menu Map entry
await press('Escape'); await sleep(900);
log('pause ->', await scenes());
await shot('pause_map');
await press('ArrowDown'); await sleep(200); await press('Enter'); await sleep(2200);
log('pause Map ->', await scenes());
await press('Escape'); await sleep(2500); await waitScene('Homeland');
// 4. capital shop
await kf(`${H}.scene.start('Capital', { house: 'sisaliss' })`); await sleep(4500);
for (let i = 0; i < 6 && (await kf('window.__kf.talking()')); i++) { await press('Enter'); await sleep(300); }
const C = `window.__kf.game.scene.getScene('Capital')`;
await kf(`(() => { const s = ${C}; s.player.x = 561; s.player.y = 107; })()`); await sleep(700);
await press('KeyE'); await sleep(1800); await shot('shop_cap_special'); await press('Escape'); await sleep(2200);
log('capital M');
await press('KeyM'); await sleep(1800); log('cap M ->', await scenes()); await press('Escape'); await sleep(2500);
}
// 5. the field battle: messages wait, Elowen's face, the yes/no and the insult
await kf(`(() => { const w = window.__kf.save().w; w.companion = false; })()`);
const cur = (await scenes()).find((k) => k !== 'UI');
await kf(`window.__kf.game.scene.getScene('${cur}').scene.start('Battle', { kind: 'field' })`); await sleep(6000);
const B = `window.__kf.game.scene.getScene('Battle')`;
await shot('battle_intro');
const t0 = Date.now(); await sleep(5000);
log('intro still up after 5s:', await kf(`${B}.log.text.slice(0, 40)`));
await press('Enter'); await sleep(800);
await kf(`${B}.units.filter(u => u.side === 'foe').forEach(u => { u.hp = 1; })`);
for (let i = 0; i < 40; i++) {
  if (await kf('window.__kf.talking()')) break;
  const p = await kf(`${B}.pending?.kind ?? null`);
  if (i === 6) await shot('battle_msg');
  await press('Enter'); await sleep(700);
}
log('battle log at msg shot ok');
for (let i = 0; i < 30; i++) {
  const k = await uiKind(); const t = await uiText();
  if (k === 'choose' && /take me home/.test(t)) break;
  if (i === 1) await shot('elowen_first');
  if (k === 'say' && /please/i.test(t)) await shot('elowen_first_face');
  await press('Enter'); await sleep(900);
}
log('choice prompt:', await uiText());
await shot('elowen_yesno');
await press('ArrowDown'); await sleep(300); await press('Enter'); await sleep(2500);
log('after No:', await uiText());
await shot('elowen_insult');
await press('Enter'); await sleep(2200); await shot('elowen_insult2'); await press('Enter'); await sleep(1500); await press('Enter'); await sleep(1500);
log('re-ask:', await uiKind(), await uiText());
await press('Enter'); await sleep(2000);
log('after yes:', await uiText());
for (let i = 0; i < 6; i++) { await press('Enter'); await sleep(900); }
await sleep(6000);
log('end scenes', await scenes(), 'companion', await kf('window.__kf.save().w.companion'));
console.log('errors', JSON.stringify(errors));
await b.close();
