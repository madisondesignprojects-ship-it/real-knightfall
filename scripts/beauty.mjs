// Full-quality stills of key beats, loaded straight from autosave checkpoints.
import { chromium } from 'playwright-core';
const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = new URL('../shots/', import.meta.url).pathname;
const hero = { body: 'girl', hair: 2, hairColor: 4, eyes: 2, eyeColor: 1, house: 'sisaliss', name: 'Rowan' };
const beats = [
  ['hd_bedroom_alarm', 'ch1_bedroom_morning', {}, 2500],
  ['hd_street_morning', 'ch1_street_morning', { ate: true, alarmOff: true }, 2500],
  ['hd_bedroom_after', 'ch1_bedroom_after', { talked: true }, 2500],
  ['hd_hole', 'ch2_hole', {}, 4200],
  ['hd_bookfall_emerge', 'ch2_bookfall', {}, 15600],
  ['hd_bookfall_named', 'ch2_bookfall', {}, 19500],
];
const only = process.argv[2];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [name, cp, flags, gameMs] of beats) {
  if (only && !name.includes(only)) continue;
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.log('ERR', name, e.message)); page.on('response', (r) => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); });
  await page.goto(BASE);
  await page.evaluate(([cp, flags, hero]) => localStorage.setItem('knightfall.save.v1', JSON.stringify({ v: 1, checkpoint: cp, flags, hero, savedAt: 1 })), [cp, flags, hero]);
  await page.reload();
  for (let i = 0; i < 60; i++) {
    const ok = await page.evaluate(() => window.__kf && window.__kf.game.scene.getScene('Title').ready);
    if (ok) break;
    await sleep(300);
  }
  await page.keyboard.press('Enter');
  // wait in game time (software rendering is slow)
  const now = () => page.evaluate(() => { const s = window.__kf.game.scene.getScenes(true).find((x) => x.scene.key !== 'UI' && x.scene.key !== 'Title'); return s ? s.time.now - (s.__t0 ??= s.time.now) : -1; });
  const t0 = Date.now();
  while (Date.now() - t0 < 240000) { const t = await now(); if (t >= gameMs) break; await sleep(200); }
  const faded = () => page.evaluate(() => { const s = window.__kf.game.scene.getScenes(true).find((x) => x.scene.key !== 'UI' && x.scene.key !== 'Title'); const f = s && s.cameras.main.fadeEffect; return !!f && !f.isRunning && (f.direction === false || f.alpha < 0.05); });
  for (let i = 0; i < 300 && !(await faded()); i++) await sleep(200);
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log('shot', name);
  await page.close();
}
await browser.close();
