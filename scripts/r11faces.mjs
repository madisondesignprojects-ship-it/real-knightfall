import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4174/';
const OUT = '/workspace/knightfall/shots/live/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: Number(process.env.VW || 1920), height: Number(process.env.VH || 1080) } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k, hold = 160) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); await sleep(90); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const H = `window.__kf.game.scene.getScene('Homeland')`;
const waitScene = async (n, s = 30) => { for (let i = 0; i < s * 2; i++) { if (((await kf('window.__kf.scene()')) || []).includes(n)) return true; await sleep(500); } return false; };
const lines = async () => { for (let i = 0; i < 30; i++) { if (!(await kf('window.__kf.talking()'))) return; if ((await kf(`window.__kf.game.scene.getScene('UI').pending?.kind`)) === 'choose') return; await press('Enter'); await sleep(300); } };
const S = (n) => `window.__kf.game.scene.getScene('${n}')`;
const core = { dex: 10, faith: 10, occult: 10, brawn: 10, luck: 10, vigor: 10, int: 10, poise: 10 };
await pg.goto(BASE);
await pg.evaluate((core) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'girl', hair: 1, hairColor: 3, eyes: 0, eyeColor: 2, house: 'embera', name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 0, core, side: {}, stars: ['root'], equipped: 'shortsword' }, w: { coin: 60, inv: {}, weapon: 'shortsword', armor: null, standing: {}, mem: { arrived: 1, metElder: 1, roadWins: 1, elderReward: 1, edgeNote: 1 }, companion: false, fine: 0, sv: 2 } })), core);
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
await waitScene('Homeland'); await sleep(3000); await lines();
const who = ['Elowen', 'Diane', 'Oswin the Carter', 'Rowan', 'Elder Brenna Ashmoor', 'Elder Hakim Barek', 'Shieldmaiden Ragna', 'The Flame-Warden', 'Zahra the Spicer', 'Elder Ysolde Vey'];
const txt = ['Please don’t leave me here alone…', 'Thank you, love! Eat something first.', 'Roads are long and the carts are slow.', 'I will find the way.', 'Welcome home, child of the ember!', 'The mesas keep their secrets.', 'Stand where I can see you.', 'Kneel before the flame.', 'Spices, silks, salt!', 'The grass whispers of you.'];
for (let i = 0; i < who.length; i++) {
  await kf(`void window.__kf.game.scene.getScene('UI').say(${JSON.stringify(txt[i])}, ${JSON.stringify(who[i])})`);
  await sleep(i % 2 ? 1800 : 250);
  await pg.screenshot({ path: OUT + `r11_face_${i}.png`, clip: { x: 0, y: 640, width: 1920, height: 440 } });
  await press('Enter'); await sleep(200); await press('Enter'); await sleep(300);
}
// main-path check: real conversations still advance
console.log('scene', await kf(`window.__kf.scene()`), 'errors', JSON.stringify(errors));
await b.close();
