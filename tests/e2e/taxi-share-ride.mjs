// End-to-end check: a shared taxi. A calls one with B standing close, B
// joins; one taxi comes, both get in (each vanishes on the other's screen),
// both ride, both step out at the drop-off. Realtime runs on the fake
// server (fake-realtime.mjs).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/taxi-share-ride.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const errors = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function join(name) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 640 } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + ROOM);
  await page.click('#next-btn');
  await page.fill('#nickname', name);
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const mk = (pg, f, ...x) => pg.evaluate(([f, x]) => window.__mk[f](...x), [f, x]);
// Is A's name tag showing on B's screen?
const tagShown = (pg, name) => pg.evaluate((n) => [...document.querySelectorAll('#labels > *')].some((e) => e.textContent.includes(n) && e.style.display !== 'none' && e.offsetParent !== null), name);
let ok = false;
try {
  const a = await join('ShareA'), b = await join('ShareB');
  await mk(a, 'place', 30, 14); await mk(a, 'face', 1.2);
  await mk(b, 'place', 32, 16); await mk(b, 'face', 1.2);
  await wait(5000);
  await mk(a, 'taxi', 158, 59, 'Street');
  await a.click('#taxi-share-panel:not([hidden]) .primary', { timeout: 10000 }); // ask the people near
  await b.click('#taxi-share-panel:not([hidden]) .primary', { timeout: 15000 }); // B: join
  await wait(800);
  await a.evaluate(() => document.querySelector('#taxi-share-panel:not([hidden]) .primary')?.click()); // A: go (the panel redraws twice a second)
  await a.click('.spend-ask:not([hidden]) .primary', { timeout: 10000 });
  await wait(1700);
  if (shotDir) { await a.screenshot({ path: `${shotDir}/a-shared-coming.png` }); await b.screenshot({ path: `${shotDir}/b-shared-coming.png` }); }
  if (await b.isVisible('#taxi-ride:not([hidden])')) throw new Error('B left before the taxi came');
  await Promise.all([a, b].map((pg) => pg.waitForSelector('#taxi-ride:not([hidden])', { timeout: 15000 })));
  console.log('both in the taxi');
  await wait(1200);
  if (await tagShown(a, 'ShareB') || await tagShown(b, 'ShareA')) throw new Error('a rider still shows on the other screen');
  await Promise.all([a, b].map((pg) => pg.waitForSelector('#taxi-ride[hidden]', { state: 'attached', timeout: 15000 })));
  await wait(900);
  if (shotDir) await b.screenshot({ path: `${shotDir}/b-shared-dropoff.png` });
  await wait(3000);
  if (!(await tagShown(a, 'ShareB')) || !(await tagShown(b, 'ShareA'))) throw new Error('riders do not see each other after the drop-off');
  console.log('both stepped out');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
} catch (e) {
  console.error('FAIL', e.message);
} finally {
  await browser.close();
}
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
