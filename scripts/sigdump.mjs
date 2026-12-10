import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const base = process.env.BASE_URL || 'http://localhost:4173/?fx=low&cmp=1';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 800, height: 600 } });
await pg.goto(base);
await pg.waitForFunction(() => window.__kf?.game?.scene?.isActive?.('Title'), null, { timeout: 30000 });
const imgs = await pg.evaluate(() => {
  const g = window.__kf.game; const res = {};
  for (const k of g.textures.getTextureKeys()) if (/sigil_/.test(k)) res[k] = g.textures.get(k).getSourceImage().toDataURL();
  return res;
});
for (const [k, d] of Object.entries(imgs)) writeFileSync(`/tmp/tex_${k}.png`, Buffer.from(d.split(',')[1], 'base64'));
await b.close();
console.log(Object.keys(imgs).join(' '));
