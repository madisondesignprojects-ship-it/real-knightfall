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
const core = { dex: 10, faith: 10, occult: 10, brawn: 10, luck: 10, vigor: 10, int: 10, poise: 10 };
const own = process.env.OWN || 'walton';
const lands = (process.env.LANDS || 'baylor,sisaliss,embera,mithius,chosen').split(',').filter((x) => x && x !== 'none');
await pg.goto(BASE);
await pg.evaluate(([core, own]) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'boy', hair: 0, hairColor: 1, eyes: 0, eyeColor: 1, house: own, name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 0, core, side: { speech: 5, pickpocket: 5 }, stars: ['root'], equipped: 'shortsword' }, w: { coin: 80, inv: { shortsword: 1 }, weapon: 'shortsword', armor: null, standing: { baylor: 50, chosen: 50, embera: 50, mithius: 50, sisaliss: 50, walton: 50 }, mem: { arrived: 1, metElder: 1, roadWins: 1, elderReward: 1, edgeNote: 1 }, companion: true, fine: 0, sv: 2 } })), [core, own]);
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
await waitScene('Homeland'); await sleep(2500); await lines();
const out = {};
for (const land of lands) {
  await kf(`${H}.scene.restart({ land: '${land}', at: 'village' })`);
  await sleep(3500); await lines(); await sleep(300); await lines();
  const st0 = await kf(`JSON.stringify(window.__kf.save().w.standing)`);
  // overview: stand mid-village
  await kf(`(() => { const s = ${H}; s.player.x = 240; s.player.y = 140; })()`); await sleep(900);
  await pg.screenshot({ path: OUT + `r11_land_${land}.png` });
  const spots = await kf(`JSON.stringify(${H}.things.filter((t) => t.y >= 100 && t.x < 470).map((t) => [t.x, t.y]))`);
  // try every land NPC and event (they sit at the coordinates in lands.ts)
  const res = await kf(`JSON.stringify((window.__kfLands = 1, null))`);
  void res;
  const n = Number(await kf(`${H}.things.length`));
  let done = 0, shot = false;
  for (let i = 0; i < n; i++) {
    const info = JSON.parse(await kf(`JSON.stringify((() => { const t = ${H}.things[${i}]; return { x: t.x, y: t.y, src: t.land || '' }; })())`));
    if (!info.src) continue;
    await kf(`(() => { const s = ${H}; s.player.x = ${info.x}; s.player.y = ${info.y} + 6; void s.things[${i}].use(); })()`);
    await sleep(900);
    if (!shot && info.src === 'event') { await pg.screenshot({ path: OUT + `r11_land_${land}_event.png` }); shot = true; }
    for (let k = 0; k < 12; k++) { const kind = await kf(`window.__kf.game.scene.getScene('UI').pending?.kind`); if (!kind) break; await press('Enter'); await sleep(450); }
    done++;
  }
  const st1 = await kf(`JSON.stringify(window.__kf.save().w.standing)`);
  out[land] = { interactions: done, before: JSON.parse(st0)[land], after: JSON.parse(st1)[land], spots: JSON.parse(spots).length };
}
if (process.env.CAP) {
  const cap = process.env.CAP;
  await kf(`${H}.scene.start('Capital', { house: '${cap}' })`);
  await sleep(6000); await lines();
  console.log('cap scenes', await kf('window.__kf.scene()'), 'errors so far', JSON.stringify(errors));
  const C = `window.__kf.game.scene.getScene('Capital')`;
  const st0 = await kf(`window.__kf.save().w.standing['${cap}']`);
  console.log('cap', await kf(`${C}.house + ' own=' + ${C}.own`));
  console.log('things', await kf(`JSON.stringify(${C}.things.map((t) => t.x))`));
  await kf(`(() => { const s = ${C}; s.player.x = 660; s.player.y = 138; void s.things.find((t) => t.x === 660).use(); })()`);
  await sleep(1200); await pg.screenshot({ path: OUT + `r11_capital_${cap}_event.png` });
  for (let k = 0; k < 12; k++) { const kind = await kf(`window.__kf.game.scene.getScene('UI').pending?.kind`); if (!kind) break; await press('Enter'); await sleep(450); }
  await kf(`(() => { const s = ${C}; s.player.x = 236; s.player.y = 134; void s.things.find((t) => t.x === 236).use(); })()`);
  await sleep(1000); await press('ArrowDown'); await press('Enter'); await sleep(900); await pg.screenshot({ path: OUT + `r11_capital_${cap}_singer.png` }); await lines();
  out.capital = { cap, before: st0, after: await kf(`window.__kf.save().w.standing['${cap}']`) };
}
console.log(JSON.stringify(out));
console.log('errors', JSON.stringify(errors));
await b.close();
