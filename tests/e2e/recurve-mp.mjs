// End-to-end check: two people at Modu Archery Field play a 1:1 match. One
// asks the other from the desk, the other accepts on the offer card; they
// shoot in turns on neighbouring lanes, each sees the other's arrows, and
// both screens end on the same result.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/recurve-mp.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const ROOM = 'e2ercv' + Math.random().toString(36).slice(2, 8);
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
  const until = async (f, ms = 15000, what = '') => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await wait(150); } throw new Error(name + ' timed out: ' + what + ' ' + JSON.stringify(await mk('recurve'))); };
  return { name, page, mk, until };
}
// One arrow: pull to the anchor, raise the pin onto the gold, let go.
async function arrow(P) {
  const p = P.page;
  await p.mouse.move(W / 2, 200); await p.mouse.down();
  await p.mouse.move(W / 2, 200 + H * 0.19, { steps: 8 });
  await wait(150);
  const mPerPx = (2 * Math.tan((5.5 * Math.PI) / 360) * 17.5) / H;
  await p.mouse.move(W / 2, 200 + H * 0.19 - 0.42 / (mPerPx * 0.5), { steps: 10 });
  await wait(700);
  await p.mouse.up();
}
let ok = false;
try {
  const A = await join('Robin'), B = await join('Tell');
  const { spot } = await A.mk('recurve');
  const at = (i) => { const lx = (i - 1.5) * 2.5, lz = 0.4; return [spot.x + lx * Math.cos(spot.ry) + lz * Math.sin(spot.ry), spot.z - lx * Math.sin(spot.ry) + lz * Math.cos(spot.ry)]; };
  await B.mk('place', ...at(1)); await A.mk('place', ...at(0));
  await A.until(async () => ((await A.mk('action')) || '').includes('🎯') || ((await A.mk('choices')) || []).some((c) => c.includes('🎯')), 30000, 'button');
  await A.until(async () => (await A.mk('peers')).some((q) => q.name === 'Tell' && Math.hypot(q.x - spot.x, q.z - spot.z) < 20), 40000, 'sees Tell');
  const ch = await A.mk('choices');
  if (ch) await A.mk('pick', ch.findIndex((c) => c.includes('🎯'))); else await A.mk('act');
  await A.page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 5000 });
  await A.page.click('.rcv-panel button:has-text("Tell")', { timeout: 8000 });
  await B.until(async () => (await B.mk('recurve')).offer, 10000, 'offer');
  if (S) await B.page.screenshot({ path: `${S}/recurve-mp-offer.png` });
  await B.page.click('.rcv-panel .primary');
  await A.until(async () => (await A.mk('recurve')).match, 8000, 'A in the match');
  await B.until(async () => (await B.mk('recurve')).match, 3000, 'B in the match');
  console.log('ok match started');
  let shots = 0, snapped = false;
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    const [a, b] = [await A.mk('recurve'), await B.mk('recurve')];
    if (!a.playing && !b.playing) break;
    let shot = false;
    for (const [P, s] of [[A, a], [B, b]]) {
      if (s.playing && s.phase === 'rest' && s.match && s.match.winner == null && s.match.turn === s.match.me) { await arrow(P); shots++; shot = true; break; }
    }
    if (!shot && !snapped && shots === 3 && S) { await wait(1200); await A.page.screenshot({ path: `${S}/recurve-mp-watch.png` }); snapped = true; }
    await wait(250);
  }
  await A.page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 10000 });
  await B.page.waitForSelector('.rcv-panel:not([hidden])', { timeout: 10000 });
  const [ra, rb] = [await A.page.textContent('.rcv-panel'), await B.page.textContent('.rcv-panel')];
  if (S) await B.page.screenshot({ path: `${S}/recurve-mp-result.png` });
  const score = (t) => (t.match(/(\d+)\s*:\s*(\d+)/) || []).slice(1).map(Number);
  const [sa, sb] = [score(ra), score(rb)];
  console.log(shots, 'arrows; A', sa, ra.slice(0, 40), '| B', sb, rb.slice(0, 40));
  if (sa.length !== 2 || sa[0] !== sb[1] || sa[1] !== sb[0]) throw new Error('the two screens disagree');
  if (Math.max(...sa) < 6) throw new Error('nobody reached 6');
  ok = true;
} catch (e) { console.error('FAIL', e.message); }
if (errors.length) { console.error('page errors:', errors); ok = false; }
for (const b of browsers) await b.close();
console.log(ok ? 'OK' : 'FAILED');
process.exit(ok ? 0 : 1);
