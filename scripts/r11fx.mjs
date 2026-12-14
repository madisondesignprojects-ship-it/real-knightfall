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
const house = process.env.HOUSE || 'embera';
const core = { dex: 10, faith: 10, occult: 10, brawn: 10, luck: 10, vigor: 10, int: 10, poise: 10 };
const side = { speech: 6, pickpocket: 5, sneak: 5, ranged: 5, alchemy: 5, enchanting: 5, move: 5 };
const bow = house === 'walton';
await pg.goto(BASE);
await pg.evaluate(([core, side, house, bow]) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'boy', hair: 1, hairColor: 2, eyes: 0, eyeColor: 1, house, name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 0, core, side, stars: ['root'], equipped: bow ? 'bow' : 'shortsword' }, w: { coin: 60, inv: { tonic: 2, shortsword: 1, bow: 1, arrow: 9, fireflask: 1 }, weapon: bow ? 'bow' : 'shortsword', armor: null, standing: { baylor: 50, chosen: 50, embera: 50, mithius: 50, sisaliss: 50, walton: 50 }, mem: { arrived: 1, metElder: 1, roadWins: 1, elderReward: 1, edgeNote: 1 }, companion: false, fine: 0, sv: 2 } })), [core, side, house, bow]);
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
await waitScene('Homeland'); await sleep(3000); await lines();
await kf(`void ${S('Homeland')}.run(() => ${S('Homeland')}.camp())`); await sleep(800); await press('Enter');
console.log('battle', await waitScene('Battle', 10)); await sleep(2500);
const heroMenu = async () => { for (let i = 0; i < 40; i++) { const o = JSON.parse(await kf(`JSON.stringify({k:${S('Battle')}.pending?.kind, l:${S('Battle')}.menuLabels?.[0]})`)); if (o.k === 'menu' && o.l === 'Attack') return true; if (o.k) await press('Enter'); await sleep(500); } return false; };
const plan = (process.env.PLAN || 'skill,item,attack').split(',');
for (const step of plan) {
  if (!(await heroMenu())) { console.log('no hero menu'); break; }
  await kf(`(() => { const b = ${S('Battle')}; b.tweens.timeScale = 0.25; b.time.timeScale = 0.25; })()`);
  if (step === 'skill') { await press('ArrowDown'); await press('Enter', 120); }
  if (step === 'item') { await press('ArrowDown'); await press('ArrowDown'); await press('ArrowDown'); await press('Enter'); await sleep(300); await press('ArrowDown'); await press('Enter', 120); }
  if (step === 'attack') await press('Enter', 120);
  for (let i = 0; i < 8; i++) { await sleep(150); if ((await kf(`${S('Battle')}.pending?.kind`)) === 'target') { await press('Enter', 100); break; } }
  for (const [i, w] of [[1, 150], [2, 450], [3, 600]]) { await sleep(w); await pg.screenshot({ path: OUT + `r11_fx_${house}_${step}_${i}.png` }); }
  await kf(`(() => { const b = ${S('Battle')}; b.tweens.timeScale = 1; b.time.timeScale = 1; })()`);
  await sleep(1500);
}
console.log('errors', JSON.stringify(errors));
await b.close();
