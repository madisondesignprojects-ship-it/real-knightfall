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
const pend = () => kf(`window.__kf.game.scene.getScene('UI').pending?.kind`);
const core = { dex: 10, faith: 10, occult: 10, brawn: 10, luck: 10, vigor: 10, int: 10, poise: 10 };
const side = { speech: 6, pickpocket: 5, sneak: 5, ranged: 5, alchemy: 5, enchanting: 5, move: 5 };
const tag = process.env.TAG || 'r10';
await pg.goto(BASE);
await pg.evaluate(([core, side]) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch3_homeland', flags: { fieldWon: true }, savedAt: 1, t: { min: 2 * 1440 + 10 * 60 }, hero: { body: 'girl', hair: 1, hairColor: 2, eyes: 0, eyeColor: 1, house: 'baylor', name: 'Rowan' }, prog: { level: 4, xp: 0, statPoints: 0, perkPoints: 1, core, side, stars: ['root'], equipped: 'shortsword' }, w: { coin: 60, inv: { tonic: 1, shortsword: 1 }, weapon: 'shortsword', armor: null, standing: { baylor: 72, chosen: 50, embera: 50, mithius: 50, sisaliss: 40, walton: 50 }, mem: { arrived: 1, metElder: 1, roadWins: 1, elderReward: 1, trust: 65, edgeNote: 1 }, companion: true, fine: 0, sv: 2, horse: { owned: false, coat: 1, riding: false } } })), [core, side]);
await pg.reload(); await sleep(Number(process.env.LOADWAIT || 9000)); await press('Enter'); await sleep(1500); await press('Enter');
console.log('homeland', await waitScene('Homeland'));
await sleep(3000); await lines();
// A8: walk to the west post with Elowen following and press E, 10 times
let ok = 0;
for (let i = 0; i < 10; i++) {
  await kf(`${S('Homeland')}.player.setPosition(${i % 2 ? 90 : 70}, ${126 + (i % 3) * 6})`); await sleep(300);
  await pg.keyboard.down('ArrowLeft'); await sleep(2600 + (i % 3) * 200); await pg.keyboard.up('ArrowLeft'); await sleep(300);
  await press('KeyE'); await sleep(900);
  const pr = await kf(`window.__kf.game.scene.getScene('UI').pending?.options?.[0] ?? ''`);
  if (String(pr).includes('map')) ok++;
  else console.log('miss', i, pr, await kf(`JSON.stringify({x:${S('Homeland')}.player.x, gx:${S('Homeland')}.girl.x})`));
  if (i === 0) await pg.screenshot({ path: OUT + tag + '_mappost.png' });
  await press('ArrowDown'); await press('Enter'); await sleep(500); await lines();
}
console.log('map post opened', ok, '/10');
await kf(`void ${S('Homeland')}.run(() => ${S('Homeland')}.girlTalk())`); await sleep(800);
for (let i = 0; i < 4 && (await pend()) !== 'choose'; i++) { await press('Enter'); await sleep(500); }
await pg.screenshot({ path: OUT + tag + '_elowen_talk.png' });
await press('ArrowDown'); await press('Enter'); await sleep(500); await lines();
await kf(`${S('Homeland')}.player.setPosition(1140, 126)`); await sleep(400);
await kf(`void ${S('Homeland')}.run(() => ${S('Homeland')}.camp())`); await sleep(800); await press('Enter');
console.log('battle', await waitScene('Battle', 10)); await sleep(3500);
for (let i = 0; i < 12; i++) { if ((await kf(`${S('Battle')}.pending?.kind`)) === 'menu') break; await sleep(700); }
await pg.screenshot({ path: OUT + tag + '_battle_menu.png' });
console.log('foes', await kf(`${S('Battle')}.foes().length`));
await press('Enter'); await sleep(400);
console.log('target', await kf(`JSON.stringify({k:${S('Battle')}.pending?.kind, y:${S('Battle')}.cursor.y, v:${S('Battle')}.cursor.visible})`));
await pg.screenshot({ path: OUT + tag + '_battle_target.png' });
console.log('errors', JSON.stringify(errors));
await b.close();
