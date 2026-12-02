// End-to-end check: big TVs (core/tv-pieces.js, game/tv.js).
// Buy a 55-inch TV at Teheran TV Gallery, picking "on the wall"; at home it
// hangs on a wall. Switch the 70-inch TV on: the news shows. Then pay the
// installer ₩50,000 and the 70-inch one moves from its stand to the wall.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/tv.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'tv');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  localStorage.setItem('mk.items', JSON.stringify(['f-tv-65']));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([{ id: 'f-tv-65', x: 0, z: -3.76, ry: 0 }, { id: 'rug', x: 0, z: -1.6, ry: 0 }, { id: 'sofa', x: 0, z: -0.4, ry: Math.PI }, { id: 'tv', x: 3.2, z: -3.7, ry: 0 }]));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2etv' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
const wait = (ms) => page.waitForTimeout(ms);
const label = () => page.evaluate(() => document.getElementById('action-btn')?.textContent || '');
const store = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k);
const coins = () => page.evaluate(() => __mk.coins());
const layout = () => store('mk.home.forest-lane-apt');

// The shop: three TVs; buy the 55-inch one for the wall.
await page.evaluate(() => { __mk.coins(3000000); __mk.enter('teheran-tv'); });
await wait(1500);
await page.evaluate(() => { __mk.goto(0, 1.5, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.25, dist: 5.5 }); });
await wait(800);
if (S) await page.screenshot({ path: `${S}/1-tv-shop.png` });
await page.evaluate(() => __mk.goto(-1.5, -1.6, Math.PI));
await wait(700);
await page.click('#action-btn');
await page.waitForSelector('#product-panel:not([hidden])', { timeout: 10000 });
assert((await page.textContent('#product-name')).includes('55'), 'the 55-inch TV: ' + await page.textContent('#product-name'));
await page.click('#product-adopt');
await page.waitForSelector('.tv-pick:not([hidden])', { timeout: 15000 });
if (S) await page.screenshot({ path: `${S}/2-stand-or-wall.png` });
assert(await coins() === 3000000, 'nothing paid before choosing');
await page.click('.tv-pick [data-mount="wall"]');
await page.waitForSelector('.spend-ask:not([hidden])', { timeout: 5000 });
assert(await coins() === 3000000, 'asked first');
await page.click('.spend-ask .primary');
await wait(500);
assert(await coins() === 2700000, 'paid ₩300,000: ' + await coins());
assert((await store('mk.items')).includes('f-tv-55') && (await store('mk.tvMount'))['f-tv-55'] === 'wall', 'mine, for the wall');
assert(await page.isHidden('.tv-pick'), 'the sheet closes');
await page.click('#product-close').catch(() => {});

// Home: the 55-inch one goes on a wall from the catalogue.
await page.evaluate(() => { __mk.leave?.(); __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => __mk.decor() === 4, null, { timeout: 30000 });
await page.evaluate(() => __mk.goto(-2.6, -1.5, Math.PI));
await wait(500);
await page.click('#decor-btn');
assert(await page.isHidden('#decor-grid [data-id="f-tv-55"]') && await page.isVisible('#decor-grid [data-id="f-tv-55-wall"]'), 'the catalogue has the wall one only');
assert(await page.isVisible('#decor-grid [data-id="f-tv-65"]') && await page.isHidden('#decor-grid [data-id="f-tv-65-wall"]'), 'and the 70-inch one on its stand');
await page.click('#decor-grid [data-id="f-tv-55-wall"]');
await wait(400);
await page.click('#decor-close');
const hung = (await layout()).find((i) => i.id === 'f-tv-55-wall');
const room = await page.evaluate(() => __mk.room?.() || null);
assert(hung && hung.y === 0.8 && [-5.37, -3.87].some((z) => Math.abs(hung.z - z) < 0.02) && hung.ry === 0, 'hung on the back wall: ' + JSON.stringify(hung) + ' ' + JSON.stringify(room));

// Switch the 70-inch one on: the news.
await page.evaluate(() => { __mk.goto(0, -2.3, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.2, dist: 4 }); });
await wait(700);
assert((await label()).includes('📺'), `by the TV: "${await label()}"`);
await page.click('#action-btn');
await wait(300);
if (await page.isVisible('#action-menu')) await page.locator('#action-menu button', { hasText: '📺' }).first().click();
await wait(1500);
assert((await layout()).find((i) => i.id === 'f-tv-65').on === true, 'the TV is on (saved with the room)');
if (S) await page.screenshot({ path: `${S}/3-news-on.png` });
if (S) { await page.evaluate(() => __mk.cam?.({ yaw: 0, pitch: 0.1, dist: 2.2 })); await wait(7500); await page.screenshot({ path: `${S}/4-news-close.png` }); }

// The other channel: MODU ECON, 모두증권's news (the market is a stand-in here); then back to the news.
await page.evaluate(() => { __mk.investStub?.(); __mk.cam?.({ yaw: 0, pitch: 0.2, dist: 4 }); });
await page.click('#action-btn');
await page.locator('#action-menu button', { hasText: 'MODU ECON' }).first().click();
await wait(1500);
assert((await layout()).find((i) => i.id === 'f-tv-65').on === 2, 'the TV is on channel 2 (saved with the room)');
if (S) { await page.evaluate(() => __mk.cam?.({ yaw: 0, pitch: 0.1, dist: 2.2 })); await wait(1500); await page.screenshot({ path: `${S}/4b-econ.png` }); await wait(7200); await page.screenshot({ path: `${S}/4c-econ-next.png` }); }
await page.click('#action-btn');
await page.locator('#action-menu button', { hasText: 'MODU NEWS' }).first().click();
await wait(800);
assert((await layout()).find((i) => i.id === 'f-tv-65').on === true, 'back on channel 1');

// The installer: ₩50,000, and it goes up on the wall.
const before = await coins();
await page.click('#action-btn');
await page.locator('#action-menu button', { hasText: '🔧' }).first().click();
await page.waitForSelector('.spend-ask:not([hidden])', { timeout: 15000 });
if (S) await page.screenshot({ path: `${S}/5-installer-ask.png` });
await page.click('.spend-ask .primary');
await wait(1200);
assert(await coins() === before - 50000, 'paid ₩50,000');
if (S) await page.screenshot({ path: `${S}/6-installer-walks-in.png` });
// (in at the door, over to the TV, a moment's work: game/tv.js)
if (S) { await page.waitForFunction(() => __mk.tvVisit?.() === 'work', null, { timeout: 15000 }).catch(() => {}); await page.evaluate(() => __mk.cam?.({ yaw: 0.9, pitch: 0.25, dist: 4 })); await wait(400); await page.screenshot({ path: `${S}/6a-installer-at-work.png` }); }
await page.waitForFunction(() => JSON.parse(localStorage.getItem('mk.home.forest-lane-apt') || '[]').some((i) => i.id === 'f-tv-65-wall'), null, { timeout: 20000 });
if (S) await page.screenshot({ path: `${S}/6b-installer-done.png` });
const after = await layout();
assert(after.some((i) => i.id === 'f-tv-65-wall' && i.y === 0.8 && i.on) && !after.some((i) => i.id === 'f-tv-65'), 'the 70-inch TV is on the wall, still on');
assert((await store('mk.tvMount'))['f-tv-65'] === 'wall', 'and kept that way');
if (S) await page.screenshot({ path: `${S}/7-on-the-wall.png` });
// And back down for another visit.
const up = (await layout()).find((i) => i.id === 'f-tv-65-wall');
await page.evaluate((z) => __mk.goto(0, z + 1.2, Math.PI), up.z);
await wait(600);
await page.click('#action-btn');
await page.locator('#action-menu button', { hasText: '🔧' }).first().click();
await page.waitForSelector('.spend-ask:not([hidden])', { timeout: 5000 });
await page.click('.spend-ask .primary');
await page.waitForFunction(() => JSON.parse(localStorage.getItem('mk.home.forest-lane-apt') || '[]').some((i) => i.id === 'f-tv-65'), null, { timeout: 20000 });
assert((await layout()).some((i) => i.id === 'f-tv-65' && !i.y), 'back on its stand');
assert(await coins() === before - 100000, 'two visits paid');
if (S) await page.screenshot({ path: `${S}/8-back-on-stand.png` });
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
