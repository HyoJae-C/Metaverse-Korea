// End-to-end check: two people at Modu Archery Range. One shoots a round;
// the other, standing behind the line, sees that archer at full draw with a
// bow, the arrow fly, and the range's own archers stepping back from the
// lane in use.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/archery-mp.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const ROOM = 'e2earch' + Math.random().toString(36).slice(2, 8);
const W = 1000, H = 700;
const errors = [], browsers = [];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function join(name) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&hour=11&room=' + ROOM);
  await page.click('#next-btn');
  await page.fill('#nickname', name);
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  const mk = (f, ...x) => page.evaluate(([f, x]) => window.__mk[f](...x), [f, x]);
  const until = async (f, ms = 15000, what = '') => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await wait(150); } throw new Error(name + ' timed out: ' + what); };
  return { page, mk, until };
}
let ok = false;
try {
  const A = await join('Gungsa'), B = await join('Watcher');
  const { spot } = await A.mk('archery');
  // B stands behind the line, a little to the side, looking down the range.
  await B.mk('place', spot.x - 3, spot.z + 5); await B.mk('face', 0);
  await A.mk('place', spot.x, spot.z + 0.6); await A.mk('face', 0);
  await B.until(async () => ((await B.mk('archery'))?.npcs ?? 0) >= 2, 20000, 'range archers');
  await wait(2500);
  if (S) await B.page.screenshot({ path: `${S}/mp-before.png` });
  await A.until(async () => ((await A.mk('action')) || '').includes('🏹') || ((await A.mk('choices')) || []).some((c) => c.includes('🏹')), 20000, 'button');
  const ch = await A.mk('choices');
  if (ch) await A.mk('pick', ch.findIndex((c) => c.includes('🏹'))); else await A.mk('act');
  await A.page.click('.arch-panel .primary');
  await A.page.click('.spend-ask .primary', { timeout: 5000 });
  await A.until(async () => (await A.mk('archery')).playing, 5000, 'round');
  await B.until(async () => (await B.mk('archery')).archers >= 1, 10000, 'sees the archer');
  const lane = (await B.mk('archery')).npcs;
  console.log('ok B sees the archer; range archers still shooting:', lane);
  await A.until(async () => (await A.mk('archery')).phase === 'rest', 9000, 'rest');
  const P = A.page;
  await P.mouse.move(W / 2, 200); await P.mouse.down();
  await P.mouse.move(W / 2, 200 + H * 0.19, { steps: 8 });
  await wait(200);
  await P.mouse.move(W / 2, 200 + H * 0.19 - 0.03 / ((9 * Math.PI) / 180 / H), { steps: 10 });
  await wait(600);
  await P.mouse.up();
  await B.until(async () => (await B.mk('archery')).flights >= 1, 6000, 'sees the arrow');
  await wait(900);
  if (S) await B.page.screenshot({ path: `${S}/mp-arrow.png` });
  console.log('ok B sees the arrow fly');
  ok = true;
} catch (e) { console.error('FAIL', e.message); }
if (errors.length) { console.error('page errors:', errors); ok = false; }
for (const b of browsers) await b.close();
process.exit(ok ? 0 : 1);
