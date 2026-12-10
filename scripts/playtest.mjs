// Headless play-through of Chapters 1-2 with real key presses. Screenshots go to shots/.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const OUT = process.env.OUT_DIR ? process.env.OUT_DIR.replace(/\/?$/, '/') : new URL('../shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const kf = (expr) => page.evaluate(`window.__kf && (${expr})`);
const scene = async () => (await kf('window.__kf.scene()')) || [];
let n = 0;
const ONLY = process.env.SHOTS !== '0';
const shot = async (name) => { n++; if (!ONLY) return; const f = `${OUT}${String(n).padStart(2, '0')}_${name}.png`; await page.screenshot({ path: f }); console.log('shot', f); };
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

async function waitScene(key, timeout = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if ((await scene()).includes(key)) return;
    await sleep(150);
  }
  throw new Error(`timeout waiting for scene ${key}; at ${await scene()} player ${JSON.stringify(await kf('window.__kf.player()'))}`);
}
async function waitIdle(timeout = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await kf('window.__kf.talking()')) { await page.keyboard.press('KeyE'); await sleep(300); continue; }
    const p = await kf('window.__kf.player()');
    if (p && !p.busy) return;
    await sleep(150);
  }
  throw new Error('timeout waiting idle');
}
async function press(k, ms = 80) { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k); await sleep(90); }
async function walkTo(x, y, timeout = 20000) {
  const t0 = Date.now();
  const held = new Set();
  const set = async (k, on) => { if (on && !held.has(k)) { held.add(k); await page.keyboard.down(k); } if (!on && held.has(k)) { held.delete(k); await page.keyboard.up(k); } };
  const none = async () => { for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) await set(k, false); };
  try {
    while (Date.now() - t0 < timeout) {
      const p = await kf('window.__kf.player()');
      if (!p) { await none(); await sleep(100); continue; }
      const dx = x - p.x, dy = y - p.y;
      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) return true;
      if (p.busy || (await kf('window.__kf.talking()'))) { await none(); await sleep(150); if (await kf('window.__kf.talking()')) await page.keyboard.press('KeyE'); continue; }
      await set('ArrowRight', dx > 1.5); await set('ArrowLeft', dx < -1.5);
      await set('ArrowDown', dy > 1.5); await set('ArrowUp', dy < -1.5);
      await sleep(25);
    }
    log('walkTo timeout', x, y, JSON.stringify(await kf('window.__kf.player()')));
    return false;
  } finally {
    for (const k of [...held]) await page.keyboard.up(k);
  }
}
async function talkThrough() { await sleep(300); for (let i = 0; i < 30 && (await kf('window.__kf.talking()')); i++) { await page.keyboard.press('KeyE'); await sleep(350); } }

try {
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await waitScene('Title');
  await sleep(3000);
  await shot('title');
  await press('Enter');

  // ---- Chapter 1 ----
  await waitScene('Bedroom');
  await sleep(2600);
  await shot('alarm_wakeup');
  await press('ArrowRight', 200);
  await sleep(800);
  // ---- pause menu -> journal -> codex -> resume ----
  await waitIdle();
  await press('Escape');
  await waitScene('Pause', 5000);
  await sleep(400); await shot('pause_menu');
  await press('ArrowDown'); await press('Enter');
  await waitScene('Sheet', 5000); await sleep(500); await shot('journal_from_pause');
  await press('Escape'); await waitScene('Pause', 5000);
  await press('ArrowDown'); await press('Enter');
  await waitScene('Codex', 5000); await sleep(500);
  await press('Escape'); await waitScene('Pause', 5000);
  await press('Escape'); await waitScene('Bedroom', 5000);
  log('pause menu OK');
  await walkTo(53, 77);
  await press('KeyE'); await talkThrough();
  await shot('bedroom_morning');
  await walkTo(181, 60); await walkTo(181, 52, 4000);
  await waitScene('Kitchen');
  log('-> kitchen');
  await sleep(1500);
  await shot('mom_morning');
  await waitIdle();
  await walkTo(60, 80); await walkTo(180, 80); await walkTo(211, 70); await walkTo(211, 58, 3000);
  await sleep(500); await shot('breakfast_gate'); await waitIdle();
  await walkTo(180, 84); await walkTo(121, 96);
  await press('KeyE'); await sleep(900); await shot('breakfast'); await waitIdle();
  await walkTo(180, 84); await walkTo(211, 70); await walkTo(211, 58, 3000);
  await waitScene('Street');
  log('-> street');
  await sleep(1500);
  await shot('street_morning');
  await walkTo(97, 112); await walkTo(640, 126, 30000);
  await sleep(2500); await shot('bus_wait');
  await sleep(5000); await shot('bus_arrives');
  await walkTo(650, 134); await press('KeyE');
  await waitScene('Clock');
  log('-> clock');
  await sleep(5200); await shot('clock_spin');
  await waitScene('Street', 30000);
  await sleep(4500);
  await waitIdle();
  await shot('street_afternoon');
  await walkTo(97, 112, 30000); await walkTo(97, 94, 4000);
  await waitScene('Kitchen');
  log('-> kitchen after');
  for (let i = 0; i < 60 && !(await kf('window.__kf.talking()')); i++) await sleep(150);
  await sleep(400);
  await shot('mom_how_was_school');
  await press('ArrowDown'); await press('KeyE');
  await talkThrough(); await waitIdle();
  await walkTo(180, 84); await walkTo(60, 80); await walkTo(31, 70); await walkTo(31, 58, 3000);
  await waitScene('Bedroom');
  log('-> bedroom after');
  await sleep(1500);
  await shot('bedroom_after_book_glow');
  await walkTo(140, 62); await walkTo(113, 60); await press('KeyE'); await talkThrough();
  await waitScene('BookOpen');
  await sleep(1800); await shot('book_cover');
  await press('KeyE');
  await sleep(3500); await shot('pages_flipping');

  // ---- Chapter 2 ----
  await waitScene('Hole', 30000);
  log('-> hole');
  await sleep(3500); await shot('hole_dark');
  await press('ArrowUp', 200);
  await sleep(1200);
  await walkTo(130, 132); await sleep(200);
  await walkTo(160, 129);
  await press('KeyE');
  await sleep(9500); await shot('prompt_title_moment');
  for (let i = 0; i < 40 && !(await scene()).includes('Creation'); i++) { await press('Enter'); await sleep(800); }
  await waitScene('Creation');
  log('-> creation');
  await sleep(1500);
  const nav = async (k, times = 1) => { for (let i = 0; i < times; i++) await press(k); };
  await nav('ArrowRight');
  await nav('ArrowDown'); await nav('ArrowRight', 2);
  await nav('ArrowDown'); await nav('ArrowRight', 3);
  await nav('ArrowDown'); await nav('ArrowRight', 2);
  await nav('ArrowDown'); await nav('ArrowRight', 1);
  await nav('ArrowDown'); await nav('ArrowRight', 5);
  await nav('ArrowDown'); await press('Enter'); await sleep(200);
  await page.keyboard.type('Rowan', { delay: 60 }); await press('Enter');
  await sleep(400);
  await shot('character_creation');
  await press('Enter');
  await waitScene('BookFall');
  log('-> bookfall');
  await sleep(5000); await shot('bookshelf_appears');
  await sleep(5200); await shot('book_opens');
  await sleep(3600); await shot('hero_emerges');
  await sleep(3000); await shot('hero_named');
  for (let i = 0; i < 30 && !(await scene()).includes('End'); i++) { await press('Enter'); await sleep(1000); }
  await waitScene('End', 40000);
  await sleep(2500); await shot('end_card');
  // ---- codex from the end screen: show-all review mode ----
  await press('KeyB'); await waitScene('Codex', 5000); await sleep(600);
  await shot('codex_houses_locked_mode');
  await press('KeyV'); await sleep(500);
  await shot('codex_houses');
  await press('ArrowDown'); await sleep(300); await press('ArrowDown'); await sleep(300); await shot('codex_house_entry');
  await press('ArrowRight'); await sleep(300); await shot('codex_lands');
  await press('ArrowRight'); await sleep(300); await shot('codex_bestiary');
  await press('ArrowRight'); await sleep(300); await shot('codex_weapons');
  await press('ArrowRight'); await sleep(300); await press('ArrowDown', 3); await sleep(300); await shot('codex_stats');
  await press('ArrowRight'); await sleep(300); await press('ArrowDown'); await sleep(300); await shot('codex_constellations');
  await press('ArrowRight'); await sleep(300); await shot('codex_seasons');
  await press('ArrowRight'); await sleep(300); await shot('codex_people');
  await press('KeyV');
  await press('Escape'); await waitScene('End', 5000);
  log('codex OK');
  log('save', JSON.stringify(await kf('window.__kf.save()')));
  log('PLAYTEST PASSED');
} catch (e) {
  log('FAILED', e.message);
  await page.screenshot({ path: `${OUT}zz_failure.png` });
} finally {
  log('errors', errors.length ? errors.slice(0, 10) : 'none');
  await browser.close();
}
