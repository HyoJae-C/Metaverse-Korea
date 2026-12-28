// End-to-end check: the cover on the way in and out of a big room
// (game/tips.js, game/loading-cards.js). The Botanic garden's code is held
// back 6 s: three cards in turn, off as soon as the room is ready; out again
// and back in without waiting; a small shop keeps its one tip.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/loading-cards.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3];
const [W, H] = (process.env.SIZE || '960x640').split('x').map(Number), LANG = process.env.UI || 'en';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: S ? 2 : 1, locale: LANG });
await useFakeRealtime(ctx, 'loading');
const HOLD = 6000;
await ctx.route(/botanic-rooms-.*\.js/, async (r) => { await new Promise((f) => { setTimeout(f, HOLD); }); await r.continue(); });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + '?debug&weather=clear&room=e2ebot' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
const shown = () => page.evaluate(() => { const b = document.getElementById('room-loading'); return { on: !b.hidden, top: [...b.querySelectorAll('.load-card')].filter((c) => +getComputedStyle(c).opacity > 0.9).length }; });
const until = (on) => page.waitForFunction((o) => document.getElementById('room-loading').hidden !== o, on, { timeout: 30000 });

const G = 'seoul-botanic-garden';
await page.evaluate((id) => { const [x, z, ry] = __mk.doorOf(id); __mk.goto(x + Math.sin(ry) * 2, z + Math.cos(ry) * 2, ry); __mk.warmDoor(id); }, G);
await page.waitForTimeout(6000); // (the park, and the cards' pictures)
await page.evaluate((id) => { window.t0 = performance.now(); __mk.enterDoor(id); }, G);
for (const [i, at] of [1000, 3000, 5000].entries()) {
  await page.waitForFunction((ms) => performance.now() - window.t0 > ms, at);
  const s = await shown();
  assert(s.on && s.top === i + 1, `card ${i + 1} is up at ${at / 1000} s (${s.top})`);
  if (S) await page.screenshot({ path: `${S}/card-${i + 1}.png` });
}
await until(false);
assert(await page.evaluate((id) => __mk.room().id === id, G), 'the cover goes with the garden there');
assert(!(await page.$('.load-card')), 'and takes its cards along');
// Out: on the street behind a cover that doesn't wait for anything.
const timed = (fn) => page.evaluate(async (src) => {
  const t0 = performance.now(), box = document.getElementById('room-loading');
  new Function(src)();
  const seen = !box.hidden;
  while (!box.hidden) await new Promise((r) => { setTimeout(r, 10); });
  return { seen, ms: Math.round(performance.now() - t0) };
}, fn);
const out = await timed("document.getElementById('store-exit').click()");
console.log('out', JSON.stringify(out));
assert(out.seen && await page.evaluate(() => __mk.room().mode === 'street'), 'out to the street behind the cover');
const again = await timed(`__mk.enterDoor('${G}')`);
console.log('again', JSON.stringify(again));
assert(again.seen && await page.evaluate((id) => __mk.room().id === id, G), 'and in again');
await timed("document.getElementById('store-exit').click()");
// A small shop: one tip, no cards, and no cover on the way out.
await page.evaluate(() => __mk.enterDoor('monoroom'));
assert((await shown()).on && !(await page.$('.load-card')), 'a small shop has its tip only');
await until(false);
const shop = await timed("document.getElementById('store-exit').click()");
assert(!shop.seen && await page.evaluate(() => __mk.room().mode === 'street'), 'and lets you out at once');
assert(!errors.length, 'no page errors ' + errors.join(' | '));
await browser.close();
