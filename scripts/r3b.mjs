import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4173/?fx=low';
const OUT = '/workspace/knightfall/shots/live/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k) => { await pg.keyboard.down(k); await sleep(80); await pg.keyboard.up(k); await sleep(150); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const scenes = async () => (await kf('window.__kf.scene()')) || [];
await pg.goto(BASE);
await pg.evaluate(() => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch2_creation', flags: {}, savedAt: 1 })));
await pg.reload();
await sleep(3500);
await sleep(1500); await press('Enter'); await sleep(1500); await press('Enter'); // Continue
for (let i = 0; i < 30 && !(await scenes()).includes('Creation'); i++) await sleep(500);
console.log('scenes', await scenes());
await sleep(1500);
// go to house row: rows body, hair, hairColor, eyes, eyeColor, house
for (let i = 0; i < 5; i++) await press('ArrowDown');
const names = ['baylor', 'chosen', 'embera', 'mithius', 'sisaliss', 'walton'];
for (let i = 0; i < 6; i++) {
  await press('ArrowRight');
  await sleep(700);
  await pg.screenshot({ path: `${OUT}r3_creation_house${i + 1}.png` });
}
await b.close();
console.log('errors', errors);
