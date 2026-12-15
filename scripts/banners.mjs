import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4174/';
const OUT = '/workspace/knightfall/shots/live/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1920, height: 1080 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k, hold = 160) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); await sleep(90); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const waitScene = async (n, s = 30) => { for (let i = 0; i < s * 2; i++) { if (((await kf('window.__kf.scene()')) || []).includes(n)) return true; await sleep(500); } return false; };
const lines = async () => { for (let i = 0; i < 30; i++) { if (!(await kf('window.__kf.talking()'))) return; if ((await kf(`window.__kf.game.scene.getScene('UI').pending?.kind`)) === 'choose') return; await press('Enter'); await sleep(300); } };
const tag = process.env.TAG || 'ban';
const core = { dex: 10, faith: 10, occult: 10, brawn: 10, luck: 10, vigor: 10, int: 10, poise: 10 };
await pg.goto(BASE);
await pg.evaluate((core) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'boy', hair: 0, hairColor: 1, eyes: 0, eyeColor: 1, house: 'baylor', name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 0, core, side: { speech: 5, pickpocket: 5 }, stars: ['root'], equipped: 'shortsword' }, w: { coin: 80, inv: { shortsword: 1 }, weapon: 'shortsword', armor: null, standing: { baylor: 50, chosen: 50, embera: 50, mithius: 50, sisaliss: 50, walton: 50 }, mem: { arrived: 1, metElder: 1, roadWins: 1, elderReward: 1, edgeNote: 1, ch4_arrived: 1 }, companion: false, fine: 0, sv: 2 } })), core);
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
await waitScene('Homeland'); await sleep(2500); await lines();
const H = `window.__kf.game.scene.getScene('Homeland')`;
const caps = (process.env.CAPS || 'baylor,sisaliss,walton,embera,mithius,chosen').split(',');
for (const cap of caps) {
  await kf(`${H}.scene.start('Capital', { house: '${cap}' })`);
  await sleep(4500); await lines();
  const C = `window.__kf.game.scene.getScene('Capital')`;
  for (const x of (process.env.XS || '40,200,360,520,700,860').split(',')) {
    await kf(`(() => { const s = ${C}; s.player.x = ${x}; s.player.y = 146; })()`); await sleep(900);
    await pg.screenshot({ path: OUT + `${tag}_${cap}_${x}.png` });
  }
}
console.log('errors', JSON.stringify(errors));
await b.close();
