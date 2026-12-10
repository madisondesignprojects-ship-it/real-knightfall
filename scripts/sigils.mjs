// Dump all sigil + icon textures as a contact sheet (debug aid). Usage: BASE_URL=... node scripts/sigils.mjs [prefix] [out]
import { chromium } from 'playwright-core';
const base = process.env.BASE_URL || 'http://localhost:4173/?fx=low';
const prefix = process.argv[2] || 'sigil_';
const out = process.argv[3] || 'shots/sigils-sheet.png';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--enable-unsafe-swiftshader'] });
const pg = await b.newPage({ viewport: { width: 1000, height: 700 } });
await pg.goto(base);
await pg.waitForFunction(() => window.__kf?.game?.scene?.isActive?.('Title'), null, { timeout: 30000 });
const imgs = await pg.evaluate((prefix) => {
  const g = window.__kf.game; const res = [];
  for (const k of g.textures.getTextureKeys()) if (k.startsWith(prefix)) res.push([k, g.textures.get(k).getSourceImage().toDataURL()]);
  return res;
}, prefix);
await pg.setContent(`<body style="background:#222;margin:8px;display:flex;flex-wrap:wrap;gap:10px">${imgs.map(([k, d]) => `<div style="color:#ccc;font:10px monospace"><img src="${d}" style="image-rendering:pixelated;height:${prefix === 'sigil_' ? 280 : 96}px"><br>${k}</div>`).join('')}</body>`);
await pg.screenshot({ path: out, fullPage: true });
await b.close();
console.log(imgs.length, 'textures ->', out);
