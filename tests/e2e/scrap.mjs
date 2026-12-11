// End-to-end check: scrap collecting (game/scrap.js). Piles lie beside
// buildings in Seongsu; walking up to one and picking it up puts a piece in
// the load, the Dongmyo Scrap Yard sells the handcart and buys the load (a
// browser-only wallet pays at once).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/scrap.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'scrap');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2esc' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.evaluate(() => __mk.scrapLoad());
await page.waitForFunction(() => __mk.scrap()?.known, null, { timeout: 20000 });
const st = await page.evaluate(() => __mk.scrap());
console.log('spots', st.spots);
assert(st.spots > 300, `spots beside buildings: ${st.spots}`);
// Walk the piles in sight: three pieces by hand.
let n = 0;
for (let i = 0; i < 12 && n < 3; i++) {
  const s = await page.evaluate(() => __mk.scrapNear());
  await page.evaluate(([x, z, ry]) => __mk.place(x + Math.sin(ry) * 1.3, z + Math.cos(ry) * 1.3), [s.x, s.z, s.ry]);
  await page.waitForFunction(() => (__mk.action() || '').includes('♻️'), null, { timeout: 8000 });
  if (S && n === 0) { await page.waitForTimeout(800); await page.screenshot({ path: `${S}/1-pile.png` }); }
  await page.evaluate(() => __mk.act());
  await page.waitForFunction((k) => Object.values(__mk.scrap().bag).reduce((a, b) => a + b, 0) > k, n, { timeout: 8000 });
  n++;
  await page.waitForTimeout(3200); // (the gap between two picks)
}
assert(n === 3, 'three piles picked up');
// The yard: buy the cart, sell the load.
const coins0 = await page.evaluate(() => __mk.coins());
await page.evaluate(() => __mk.enter('dongmyo-scrap-yard'));
await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
const [cx, cz] = await page.evaluate(() => __mk.clerkAt());
await page.evaluate(([x, z]) => __mk.place(x, z + 1.8), [cx, cz]);
await page.waitForFunction(() => (__mk.action() || '').includes('♻️'), null, { timeout: 10000 });
await page.evaluate(() => __mk.act());
await page.waitForSelector('#scrap-panel:not([hidden]) .bait-row', { timeout: 15000 });
if (S) { await page.waitForTimeout(500); await page.screenshot({ path: `${S}/2-yard.png` }); }
await page.click('#scrap-panel .bait-row button.primary');
await page.click('.spend-ask .primary', { timeout: 5000 }).catch(() => {});
await page.waitForFunction(() => __mk.scrap().cart, null, { timeout: 10000 });
const coins1 = await page.evaluate(() => __mk.coins());
assert(coins0 - coins1 === 120000, `the handcart cost ₩120,000: ${coins0 - coins1}`);
await page.click('#scrap-panel > button.primary');
await page.waitForFunction(() => Object.keys(__mk.scrap().bag).length === 0, null, { timeout: 10000 });
const coins2 = await page.evaluate(() => __mk.coins());
assert(coins2 > coins1 && coins2 - coins1 <= 3 * 7000, `the load sold for ₩${coins2 - coins1}`);
if (S) { await page.waitForTimeout(500); await page.screenshot({ path: `${S}/3-sold.png` }); }
// Back out on the street with one piece in the cart: a second player near
// sees the cart behind me (st.rc with my walking, Yozi 2026-12-09).
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
const s1 = await page.evaluate(() => __mk.scrapNear());
await page.evaluate(([x, z, ry]) => __mk.place(x + Math.sin(ry) * 1.3, z + Math.cos(ry) * 1.3), [s1.x, s1.z, s1.ry]);
await page.waitForFunction(() => (__mk.action() || '').includes('♻️'), null, { timeout: 8000 });
await page.evaluate(() => __mk.act());
await page.waitForFunction(() => __mk.scrap().cartShown, null, { timeout: 8000 });
const page2 = await (await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 })).newPage();
await useFakeRealtime(page2.context(), 'scrap');
page2.on('pageerror', (e) => errors.push('B: ' + e.message));
await page2.goto(page.url());
await page2.click('#next-btn').catch(() => {});
await page2.fill('#nickname', 'Friend').catch(() => {});
await page2.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page2.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page2.isVisible('#welcome-panel')) await page2.click('#welcome-close');
await page2.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page2.evaluate(([x, z]) => __mk.place(x + 4, z + 4), [s1.x, s1.z]);
await page.evaluate(([x, z]) => __mk.place(x + 1, z + 1), [s1.x, s1.z]); // (a step, so a fresh state goes out)
const seen = await page2.waitForFunction(() => __mk.scrap()?.peerCarts === 1, null, { timeout: 30000 }).then(() => true).catch(() => false);
assert(seen, "the other player sees my handcart");
if (S && seen) { await page2.waitForTimeout(800); await page2.screenshot({ path: `${S}/4-friend-sees-cart.png` }); }
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
