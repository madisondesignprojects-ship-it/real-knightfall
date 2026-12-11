import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4174/?fx=low';
const OUT = '/workspace/knightfall/shots/live/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k, hold = 80) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); await sleep(150); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const HOUSE = process.env.HOUSE || 'walton';
await pg.goto(BASE);
// day 5, 21:30 = autumn night
await pg.evaluate((house) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 14 * 60 }, hero: { body: 'boy', hair: 0, hairColor: 1, eyes: 0, eyeColor: 0, house, name: 'Rowan' }, w: { coin: 60, inv: { tonic: 1, shortsword: 1 }, weapon: 'shortsword', armor: null, standing: { baylor: 0, chosen: 0, embera: 0, mithius: 0, sisaliss: 0, walton: 10 }, mem: { arrived: 1, metElder: 1 }, companion: true, fine: 0, horse: { owned: true, coat: 0, riding: true } } })), HOUSE);
await pg.reload();
await sleep(5000); await press('Enter'); await sleep(1500); await press('Enter');
for (let i = 0; i < 30 && !((await kf('window.__kf.scene()')) || []).includes('Homeland'); i++) await sleep(500);
await sleep(2500);
const idle = async () => { for (let i = 0; i < 40; i++) { const t = await kf('window.__kf.talking()'); const p = await kf('window.__kf.player()'); if (!t && p && !p.busy) return; if (t) { const k = await kf(`window.__kf.game.scene.getScene('UI').pending?.kind`); await press(k === 'choose' ? 'Escape' : 'Enter'); } await sleep(250); } };
await idle();
await kf(`window.__kf.game.scene.getScene('Homeland').player.setPosition(596, 128)`); await sleep(800);
await pg.screenshot({ path: OUT + 'r5_herald.png' });
await press('KeyE'); await sleep(1500); await press('Enter'); await sleep(3500);
console.log('scene', JSON.stringify(await kf('window.__kf.scene()')));
await sleep(2600);
for (let p = 0; p < 3; p++) {
  // wait until the marker is near the centre, then strike
  for (let i = 0; i < 200; i++) { const a = await kf(`window.__kf.game.scene.getScene('Joust').aim`); const on = await kf(`window.__kf.game.scene.getScene('Joust').aiming`); if (on && a > 0.46 && a < 0.54) break; await sleep(10); }
  await press('Enter', 40);
  if (p === 0) { await sleep(500); await pg.screenshot({ path: OUT + 'r5_joust.png' }); }
  await sleep(4200);
}
await sleep(3000);
console.log('after', JSON.stringify(await kf('window.__kf.scene()')), JSON.stringify((await kf('window.__kf.save()')).w.mem));
await b.close();
console.log('errors', JSON.stringify(errors));
