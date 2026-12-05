// End-to-end check: B sees A's taxi. A calls one on a Seongsu road: on B's
// screen the taxi drives up, A vanishes into it (no character, no name tag)
// while A rides, and at A's drop-off (B waiting there) it pulls in and A
// steps out. Realtime runs on the fake server (fake-realtime.mjs).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/taxi-seen.mjs http://localhost:4173/ [shot dir]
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
  const a = await join('CabA'), b = await join('CabB');
  await mk(a, 'place', 30, 14); await mk(a, 'face', 1.2);
  await mk(b, 'place', 33, 19); await mk(b, 'face', -2);
  await wait(5000);
  if (!(await tagShown(b, 'CabA'))) throw new Error('B does not see A before the taxi');
  await mk(a, 'taxi', 158, 59, 'Street');
  await a.click('.spend-ask:not([hidden]) .primary', { timeout: 10000 });
  await wait(1600);
  if (shotDir) await b.screenshot({ path: `${shotDir}/b-taxi-coming.png` });
  await a.waitForSelector('#taxi-ride:not([hidden])', { timeout: 15000 });
  await wait(1500);
  if (await tagShown(b, 'CabA')) throw new Error('B still sees A while A rides');
  console.log('B: A is in the taxi (hidden)');
  // B goes to the drop-off and waits for A to step out there.
  await mk(b, 'place', 152, 63);
  await a.waitForSelector('#taxi-ride[hidden]', { state: 'attached', timeout: 15000 });
  await wait(900);
  if (shotDir) await b.screenshot({ path: `${shotDir}/b-taxi-dropoff.png` });
  await wait(2500);
  if (!(await tagShown(b, 'CabA'))) throw new Error('B does not see A after the drop-off');
  console.log('B: A stepped out');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
} catch (e) {
  console.error('FAIL', e.message);
} finally {
  await browser.close();
}
console.log(ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
