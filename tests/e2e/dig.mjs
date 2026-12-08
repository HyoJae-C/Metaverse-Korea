// End-to-end check: metal detecting on top of Haneul Park (game/dig.js).
// The stall sells the detector, the detector shows a signal on the top,
// standing over something buried offers "Dig", a dig puts a find in the
// collection and the stall buys the junk (a browser-only wallet pays at once).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/dig.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'dig');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message + (process.env.STACK ? ' ' + e.stack : '')));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2edg' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.evaluate(() => __mk.digging.load());
await page.waitForFunction(() => __mk.digging.state()?.known, null, { timeout: 20000 });
const st = await page.evaluate(() => __mk.digging.state());
assert(st.spots >= 100, `spots on the top: ${st.spots}`);
assert(!st.detector && st.live.length === 0, 'no detector, nothing buried for me yet');
// The stall: buy the detector.
await page.evaluate(([x, z]) => __mk.place(x, z), st.stand);
await page.waitForFunction(() => (__mk.action() || '').includes('📡'), null, { timeout: 10000 });
if (S) { await page.waitForTimeout(1500); await page.screenshot({ path: `${S}/1-stall.png` }); }
const coins0 = await page.evaluate(() => __mk.coins());
await page.evaluate(() => __mk.act());
await page.waitForSelector('#dig-panel:not([hidden]) .bait-row', { timeout: 15000 });
if (S) { await page.waitForTimeout(400); await page.screenshot({ path: `${S}/2-panel.png` }); }
await page.click('#dig-panel [data-act="buy"]');
await page.click('.spend-ask .primary', { timeout: 5000 }).catch(() => {});
await page.waitForFunction(() => __mk.digging.state().detector, null, { timeout: 10000 });
const coins1 = await page.evaluate(() => __mk.coins());
assert(coins0 - coins1 === 100000, `the detector cost ₩100,000: ${coins0 - coins1}`);
await page.click('#dig-panel .sheet-x');
const live = (await page.evaluate(() => __mk.digging.state())).live;
assert(live.length === 5, `five things buried for me: ${live.length}`);
// Away from it: a signal but no "Dig"; over it: "Here!" and "Dig".
await page.evaluate(([x, z]) => __mk.place(x + 9, z), [live[0].x, live[0].z]);
await page.waitForFunction(() => __mk.digging.state().held && !document.querySelector('.dig-meter').hidden, null, { timeout: 8000 });
assert(await page.evaluate(() => __mk.heldKind?.() === 'detector'), 'bought: the detector is in my hand');
// Put away, it hears nothing; taken out again, it does.
await page.click('#stow-btn');
await page.waitForFunction(() => document.querySelector('.dig-meter').hidden, null, { timeout: 5000 });
assert(await page.evaluate(() => !__mk.digging.state().held), 'in the bag it detects nothing');
await page.evaluate(() => __mk.holdDetector());
await page.waitForFunction(() => !document.querySelector('.dig-meter').hidden, null, { timeout: 5000 });
assert(await page.evaluate(() => document.querySelectorAll('.dig-meter i.on').length >= 1 && !(__mk.action() || '').includes('⛏')), 'a signal 9 m away, nothing to dig yet');
if (S) { await page.waitForTimeout(600); await page.screenshot({ path: `${S}/3-signal.png` }); }
let n = 0;
for (let i = 0; i < 3; i++) {
  const s = (await page.evaluate(() => __mk.digging.state())).live[0];
  await page.evaluate(([x, z]) => __mk.place(x + 0.4, z), [s.x, s.z]);
  await page.waitForFunction(() => (__mk.action() || '').includes('⛏'), null, { timeout: 8000 });
  if (S && i === 0) { await page.waitForTimeout(600); await page.screenshot({ path: `${S}/4-here.png` }); }
  await page.evaluate(() => __mk.act());
  await page.waitForFunction((k) => __mk.digging.state().holes > k, i, { timeout: 10000 });
  if (S && i === 0) { await page.waitForTimeout(300); await page.screenshot({ path: `${S}/5-found.png` }); }
  n++;
  if (i < 2) await page.waitForTimeout(10200); // (the gap between two digs)
}
const after = await page.evaluate(() => __mk.digging.state());
const found = Object.values(after.finds).reduce((a, f) => a + f.found, 0);
assert(n === 3 && found === 3, `three digs, three finds: ${found}`);
assert(after.live.length === 5, 'a new one is buried after each dig');
// In another park too: Seoul Forest's ground has the same five things buried somewhere in it.
const grounds = (await page.evaluate(() => __mk.digging.survey())).filter((g) => g.d === 'seongsu' && g.n >= 30);
assert(grounds.length >= 3, `Seoul Forest has ground to detect on: ${grounds.length}`);
let park = null;
for (const g of grounds) {
  await page.evaluate(([x, z]) => __mk.place(x, z), g.at);
  await page.waitForFunction(() => __mk.digging.state().zone !== 'skypark', null, { timeout: 8000 });
  await page.waitForTimeout(900);
  park = await page.evaluate(() => __mk.digging.state());
  if (park.zone) break;
}
assert(park.zone && park.zone !== 'skypark' && park.live.length === 5, `in Seoul Forest: ground ${park.zone}, ${park.live.length} buried`);
await page.waitForTimeout(9000); // (the gap)
await page.evaluate(([x, z]) => __mk.place(x + 0.4, z), [park.live[0].x, park.live[0].z]);
await page.waitForFunction(() => (__mk.action() || '').includes('⛏'), null, { timeout: 8000 });
if (S) { await page.waitForTimeout(600); await page.screenshot({ path: `${S}/7-forest.png` }); }
await page.evaluate(() => __mk.act());
await page.waitForFunction(() => Object.values(__mk.digging.state().finds).reduce((a, f) => a + f.found, 0) === 4, null, { timeout: 10000 });
// The collection, and the stall buys the junk (if any came up).
await page.evaluate(([x, z]) => __mk.place(x, z), st.stand);
await page.waitForFunction(() => (__mk.action() || '').includes('📡'), null, { timeout: 10000 });
await page.evaluate(() => __mk.act());
await page.waitForSelector('#dig-panel:not([hidden]) .bait-row', { timeout: 15000 });
const junk = await page.$('#dig-panel [data-act="sell"]');
if (junk) {
  await junk.click();
  await page.waitForFunction(() => !document.querySelector('#dig-panel [data-act="sell"]'), null, { timeout: 10000 });
  const coins2 = await page.evaluate(() => __mk.coins());
  assert(coins2 > coins1 && coins2 - coins1 <= 4000, `the junk sold for ₩${coins2 - coins1}`);
}
await page.click('#dig-panel [data-tab="dex"]');
await page.waitForSelector('#dig-panel .dig-card', { timeout: 5000 });
const cards = await page.evaluate(() => [document.querySelectorAll('#dig-panel .dig-card').length, document.querySelectorAll('#dig-panel .dig-card:not(.no)').length]);
assert(cards[0] === 28 && cards[1] >= 1 && cards[1] <= 4, `the collection shows 28 cards, ${cards[1]} found`);
if (S) { await page.waitForTimeout(400); await page.screenshot({ path: `${S}/6-dex.png` }); }
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
