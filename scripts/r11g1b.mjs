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
const clickGame = async (gx, gy) => { const r = await pg.evaluate(() => { const c = document.querySelector('canvas').getBoundingClientRect(); return { l: c.left, t: c.top, w: c.width, h: c.height }; }); await pg.mouse.click(r.l + gx / 960 * r.w, r.t + gy / 540 * r.h); };
const core = { dex: 10, faith: 10, occult: 10, brawn: 10, luck: 10, vigor: 10, int: 10, poise: 10 };
const side = { speech: 6, pickpocket: 5, sneak: 5, ranged: 5, alchemy: 5, enchanting: 5, move: 5 };
await pg.goto(BASE);
await pg.evaluate(([core, side]) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'boy', hair: 1, hairColor: 2, eyes: 0, eyeColor: 1, house: 'sisaliss', name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 1, core, side, stars: ['root'], equipped: 'shortsword' }, w: { coin: 60, inv: { tonic: 2, shortsword: 1 }, weapon: 'shortsword', armor: null, standing: { baylor: 40, chosen: 50, embera: 50, mithius: 50, sisaliss: 60, walton: 50 }, mem: { arrived: 1, metElder: 1, roadWins: 1, elderReward: 1, edgeNote: 1 }, companion: false, fine: 0, sv: 2 } })), [core, side]);
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
console.log('homeland', await waitScene('Homeland')); await sleep(3000); await lines();
await clickGame(880, 38); await sleep(1500);
console.log('fs', await pg.evaluate(() => !!document.fullscreenElement), 'lock', await pg.evaluate(() => window.__kfLock ?? 'none'));
await press('Escape'); await sleep(1200);
console.log('after Esc scenes', JSON.stringify(await kf('window.__kf.scene()')), 'fs', await pg.evaluate(() => !!document.fullscreenElement));
await pg.screenshot({ path: OUT + 'r11_pause_fullscreen.png' });
await press('Escape'); await sleep(1000);
await kf(`${S('Homeland')}.player.setPosition(1140, 126)`); await sleep(400);
await kf(`void ${S('Homeland')}.run(() => ${S('Homeland')}.camp())`); await sleep(800); await press('Enter');
console.log('battle', await waitScene('Battle', 10)); await sleep(2500);
let found = false;
for (let i = 0; i < 40 && !found; i++) {
  const st = await kf(`JSON.stringify({k:${S('Battle')}.pending?.kind, l:${S('Battle')}.menuLabels?.[0]})`);
  const o = JSON.parse(st);
  if (o.k === 'menu' && o.l === 'Attack') { await press('Enter'); await sleep(500); found = true; }
  else if (o.k === 'menu') { await press('Enter'); await sleep(600); }
  else await sleep(500);
}
for (let n = 0; n < 2; n++) {
  const r = await kf(`(() => { const B=${S('Battle')}; const p=B.pending; if(!p||p.kind!=='target') return 'no target: '+(p&&p.kind); const s=B.spr.get(p.list[p.idx]); return JSON.stringify({cx:Math.round(B.cursor.x),cy:Math.round(B.cursor.y),sx:Math.round(s.x),top:Math.round(s.y-s.displayHeight),vis:B.cursor.visible}); })()`);
  console.log('target', n, r);
  await pg.screenshot({ path: OUT + `r11_target_${n}.png` });
  await press('ArrowRight'); await sleep(600);
}
console.log('errors', JSON.stringify(errors));
await b.close();
