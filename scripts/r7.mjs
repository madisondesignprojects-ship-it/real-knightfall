import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4174/';
const OUT = '/workspace/knightfall/shots/live/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k, hold = 80) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); await sleep(150); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const S = (n) => `window.__kf.game.scene.getScene('${n}')`;
const waitScene = async (n, s = 30) => { for (let i = 0; i < s * 2; i++) { if (((await kf('window.__kf.scene()')) || []).includes(n)) return true; await sleep(500); } return false; };
const drain = async () => { for (let i = 0; i < 30; i++) { if (!(await kf('window.__kf.talking()'))) return; await press('Enter'); await sleep(350); } };
await pg.goto(BASE);
await pg.evaluate(() => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch2_hole', flags: {}, savedAt: 1 })));
await pg.reload(); await sleep(12000); await press('Enter');
console.log('hole', await waitScene('Hole'), await kf('window.__kf.scene()'));
await sleep(6000); await press('ArrowRight', 300); await sleep(2000);
await kf(`${S('Hole')}.player.setPosition(160, 130)`); await sleep(300);
await press('KeyE'); await sleep(800); console.log('busy', await kf(`${S('Hole')}.busy`)); if (!(await kf(`${S('Hole')}.busy`))) { await press('Enter'); } await sleep(5000); await drain(); await sleep(2500);
await pg.screenshot({ path: OUT + 'r7_hole_crack.png' });
await pg.keyboard.down('ArrowRight'); await sleep(2500); await pg.keyboard.up('ArrowRight');
console.log('hollow', await waitScene('Hollow', 8));
await sleep(1500);
// walk the whole path from the crack to the well without teleporting
await pg.keyboard.down('ArrowRight'); await sleep(9000);
await pg.screenshot({ path: OUT + 'r7_lost_room.png' });
await sleep(13000); await pg.keyboard.up('ArrowRight');
console.log('walked to x', await kf(`${S('Hollow')}.player.x`), 'y', await kf(`${S('Hollow')}.player.y`));
// flavour: fridge
await kf(`${S('Hollow')}.player.setPosition(300, 128)`); await sleep(500);
await press('KeyE'); await sleep(1200);
await pg.screenshot({ path: OUT + 'r7_fridge.png' });
await drain();
// hall
await kf(`${S('Hollow')}.player.setPosition(690, 124)`); await sleep(1600);
await pg.screenshot({ path: OUT + 'r7_hall.png' });
// keeper
await kf(`${S('Hollow')}.player.setPosition(860, 146)`); await sleep(600);
await press('KeyE'); await sleep(900); await press('Enter'); await sleep(500); await press('Enter'); await sleep(700);
await pg.screenshot({ path: OUT + 'r7_keeper.png' });
await drain();
console.log('flags', JSON.stringify((await kf('window.__kf.save()')).flags));
// a secret page
await kf(`${S('Hollow')}.player.setPosition(846, 222)`); await sleep(400); await press('KeyE'); await sleep(600); await drain();
console.log('page2', (await kf('window.__kf.save()')).flags.ch2_page_2);
await kf(`${S('Hollow')}.player.setPosition(1180, 170)`); await sleep(1800);
await pg.screenshot({ path: OUT + 'r7_well.png' });
await kf(`${S('Hollow')}.player.setPosition(1250, 170)`); await sleep(400);
await press('KeyE'); await sleep(14000);
await pg.screenshot({ path: OUT + 'r7_prompt.png' });
await press('Enter');
console.log('creation', await waitScene('Creation', 8));
console.log('errors', JSON.stringify(errors));
await b.close();
