// Walks the GPS line all over the real map, as auto-walk does (main.js), and
// counts where it gets caught: a route through walls, or a walker held up.
// The walls of the filled-in city come tile by tile as you go, as in the game.
//   npx vite --port 5199 &
//   node tests/e2e/gps-walks.mjs http://localhost:5199/ [walks] [out.json]
// Not in CI: run it after a change to the streets, the size of people or buildings, or the nav grid.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:5199/', N = +(process.argv[3] || 200), out = process.argv[4];
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 400, height: 300 } });
await useFakeRealtime(ctx, 'gps');
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('page:', e.message));
page.on('console', (m) => { if (m.text().startsWith('gps')) console.error(m.text()); });
await page.goto(url + '?debug&room=gps' + Date.now());
await page.click('#next-btn', { timeout: 90000 });
await page.fill('#nickname', 'gps');
await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
await page.waitForFunction(() => window.__mk?.gps, null, { timeout: 240000 });
const res = await page.evaluate(async ({ N, opt }) => {
  const { simulate } = await import('/tests/e2e/gps-sim.js');
  return simulate(window.__mk.gps(), { N, ...opt });
}, { N, opt: JSON.parse(process.env.OPT || '{}') });
await browser.close();
if (out) writeFileSync(out, JSON.stringify(res));
console.log(JSON.stringify(res.sum, null, 1));
for (const w of res.walks.filter((q) => !q.arrived || q.held > 2).sort((a, b) => b.held - a.held).slice(0, 25)) console.log(`${w.arrived ? 'late ' : 'STUCK'} ${w.from} -> ${w.to} ${w.dist} m, held ${w.held} s${w.at ? ' at ' + w.at : ''}`);
