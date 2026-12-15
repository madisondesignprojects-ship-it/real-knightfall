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
const tag = process.env.TAG || 'before';
for (const [key, name] of [['Bedroom', 'ch1_bedroom'], ['Kitchen', 'ch1_kitchen'], ['Street', 'ch1_street'], ['Hollow', 'ch2_hollow']]) {
  await pg.goto(BASE); await sleep(Number(process.env.LOADWAIT || 9000));
  await kf(`(() => { const g = window.__kf.game; g.scene.getScenes(true).forEach((s) => g.scene.stop(s.scene.key)); g.scene.start('${key}'); })()`);
  await sleep(3000);
  await pg.screenshot({ path: OUT + `bldg_${tag}_${name}_a.png` });
  for (let i = 0; i < 4; i++) { await press('Enter'); await sleep(600); }
  await pg.screenshot({ path: OUT + `bldg_${tag}_${name}_b.png` });
  console.log(key, await kf('window.__kf.scene()'));
}
console.log('errors', JSON.stringify(errors));
await b.close();
