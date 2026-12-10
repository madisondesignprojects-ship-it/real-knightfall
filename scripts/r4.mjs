// Round 4 check: opening battle -> companion joins -> homeland; NPC, merchant, standing, theft.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4174/?fx=low';
const HOUSE = process.env.HOUSE || 'embera';
const SHOTS = process.env.SHOTS !== '0';
const OUT = '/workspace/knightfall/shots/live/';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const pg = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
pg.on('pageerror', (e) => errors.push(String(e)));
pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const press = async (k, hold = 80) => { await pg.keyboard.down(k); await sleep(hold); await pg.keyboard.up(k); await sleep(150); };
const kf = (e) => pg.evaluate(`window.__kf && (${e})`);
const scenes = async () => (await kf('window.__kf.scene()')) || [];
const fast = () => kf(`(() => { for (const k of ['Battle','Homeland']) { const s = window.__kf.game.scene.getScene(k); if (s && s.sys.isActive()) { s.time.timeScale = 4; s.tweens.timeScale = 4; } } return window.__kf.game.loop.actualFps; })()`);
const idle = async () => { for (let i = 0; i < 40; i++) { const t = await kf('window.__kf.talking()'); const p = await kf('window.__kf.player()'); if (!t && p && !p.busy) return; if (t) { const k = await kf(`window.__kf.game.scene.getScene('UI').pending?.kind`); await press(k === 'choose' ? 'Escape' : 'Enter'); } await sleep(250); } };
const shot = async (n) => { if (SHOTS) await pg.screenshot({ path: `${OUT}r4_${n}.png` }); };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
await pg.goto(BASE);
await pg.evaluate((house) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: 'ch2_done', flags: {}, savedAt: 1, hero: { body: 'boy', hair: 0, hairColor: 1, eyes: 0, eyeColor: 0, house, name: 'Rowan' } })), HOUSE);
await pg.reload();
await sleep(5000); await press('Enter'); await sleep(1500); await press('Enter');
for (let i = 0; i < 30 && !(await scenes()).includes('Battle'); i++) await sleep(500);
log('scenes', await scenes());
await sleep(3000);
let shotBattle = false;
for (let i = 0; i < 160 && (await scenes()).includes('Battle'); i++) {
  if (i % 10 === 0) log('fps', await fast());
  await press('Enter');
  await sleep(250);
  if (i === 14 && !shotBattle) { shotBattle = true; await shot(`battle_${HOUSE}`); }
}
log('battle text', await kf(`window.__kf.game.scene.getScene('Battle').log?.text`));
log('after battle', await scenes(), JSON.stringify((await kf('window.__kf.save()')).prog?.level));
for (let i = 0; i < 30 && !(await scenes()).includes('Homeland'); i++) { await sleep(500); await press('Enter'); }
await sleep(2500);
for (let i = 0; i < 6; i++) await press('Enter');
log('scenes', await scenes(), await kf('window.__kf.player()'));
const tp = (x, y) => kf(`(() => { const s = window.__kf.game.scene.getScene('Homeland'); if (!s.player) return false; s.player.setPosition(${x}, ${y}); return true; })()`);
await shot(`homeland_${HOUSE}_road`);
// talk to the elder
await tp(290, 132); await sleep(400); await press('KeyE');
await sleep(500); await idle();
// merchant: buy a tonic
await tp(220, 120); await sleep(400); await press('KeyE'); await sleep(600);
await shot(`merchant_${HOUSE}`);
await press('Enter'); await sleep(400); await press('Enter'); await sleep(400); // Buy -> first item (tonic)
await press('Enter'); await sleep(400); // "Bought" line
await sleep(600); // Leave via idle()
await idle();
// camp battle
log('pre-camp', await scenes(), await kf('window.__kf.talking()'), JSON.stringify(await kf('window.__kf.player()')));
await tp(1140, 130); await sleep(400); await press('KeyE'); await sleep(500); await press('Enter');
for (let i = 0; i < 30 && !(await scenes()).includes('Battle'); i++) await sleep(300);
log('camp', await scenes(), await kf('window.__kf.talking()'), JSON.stringify(await kf('window.__kf.player()')));
await sleep(2500);
for (let i = 0; i < 4; i++) { await press('Enter'); await sleep(300); }
await shot(`battle_party_${HOUSE}`);
for (let i = 0; i < 200 && (await scenes()).includes('Battle'); i++) { if (i % 10 === 0) await fast(); await press('Enter'); await sleep(200); }
for (let i = 0; i < 30 && !(await scenes()).includes('Homeland'); i++) await sleep(500);
await sleep(2000);
// elder reward (standing deed), then the guard reacts
await tp(290, 132); await sleep(400); await press('KeyE');
await sleep(500); await idle();
await tp(470, 128); await sleep(400); await press('KeyE'); await sleep(1500);
await shot(`standing_reaction_${HOUSE}`);
await idle();
const s = await kf('window.__kf.save()');
log('world', JSON.stringify(s.w), 'level', s.prog?.level, 'checkpoint', s.checkpoint);
await press('KeyI'); await sleep(1200);
await shot(`bag_${HOUSE}`);
await b.close();
log('errors', JSON.stringify(errors));
