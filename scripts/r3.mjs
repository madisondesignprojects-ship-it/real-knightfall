// Round 3 check: old 'ember' save migrates to 'embera'; creation screen shows each house's sigil.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const BASE = process.env.BASE_URL || 'http://localhost:4173/?fx=low&codex=all';
const OUT = '/workspace/knightfall/shots/live/';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k) => { await pg.keyboard.down(k); await sleep(80); await pg.keyboard.up(k); await sleep(120); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const scenes = async () => (await kf('window.__kf.scene()')) || [];

// 1. migration of an old save
await pg.goto(BASE);
await pg.evaluate(() => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch2_done', flags: {}, savedAt: 1, hero: { body: 'boy', hair: 0, hairColor: 0, eyes: 0, eyeColor: 0, house: 'ember', name: 'Old' } })));
await pg.reload();
await sleep(2500);
console.log('migrated hero:', JSON.stringify((await kf('window.__kf.save()')).hero));

// 2. creation screen: jump straight there via checkpoint
await pg.evaluate(() => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch2_creation', flags: {}, savedAt: 1 })));
await pg.reload();
await sleep(2500);
console.log('scenes', await scenes());
await pg.screenshot({ path: OUT + 'r3_creation_start.png' });
await b.close();
console.log('errors', errors);
