// End-to-end check: Hwanghak Used Furniture by Dongmyo (game/used-furniture.js).
// Two oak chairs bought, one standing at home: the shop lists the chair with
// one to sell, sells it (a browser-only wallet pays at once) and the one at
// home stays.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/used-furniture.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const CHAIR = process.env.PIECE || 'f-low-table';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'usedf');
await ctx.addInitScript((id) => {
  if (localStorage.getItem('mk.usedfSet')) return;
  localStorage.setItem('mk.usedfSet', '1');
  localStorage.setItem('mk.items', JSON.stringify([id]));
  localStorage.setItem('mk.itemN', JSON.stringify({ [id]: 1 }));
  localStorage.setItem('mk.paid', JSON.stringify({ [id]: { paid: 80000, op: null, bn: 'a', w: 1, more: [{ paid: 80000, op: null, bn: 'b' }] } }));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([{ id, x: 1, z: -2, ry: 0 }]));
}, CHAIR);
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2euf' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.evaluate(() => __mk.enter('hwanghak-used-furniture'));
await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
const [cx, cz] = await page.evaluate(() => __mk.clerkAt());
await page.evaluate(([x, z]) => __mk.place(x, z + 1.8), [cx, cz]);
await page.waitForFunction(() => (__mk.action() || '').includes('🪑'), null, { timeout: 10000 });
await page.waitForTimeout(1500);
if (S) { await page.evaluate(() => __mk.cam?.({ yaw: 0, pitch: 0.45, dist: 9 })); await page.waitForTimeout(600); await page.screenshot({ path: `${S}/1-shop-inside.png` }); }
await page.evaluate(() => __mk.act());
await page.waitForSelector('#resale-panel:not([hidden]) .fish-row', { timeout: 15000 });
const row = page.locator('#resale-panel .fish-row').first();
assert((await row.textContent()).includes('1'), `the row says one is at home: "${await row.textContent()}"`);
if (S) await page.screenshot({ path: `${S}/2-sell-panel.png` });
await row.locator('button').click();
await page.click('.spend-ask .primary', { timeout: 5000 }).catch(() => {});
await page.waitForFunction(() => !document.querySelector('#resale-panel .fish-row button:not([disabled])'), null, { timeout: 10000 });
await page.waitForTimeout(500);
if (S) await page.screenshot({ path: `${S}/3-sold.png` });
const left = await page.evaluate((id) => [JSON.parse(localStorage.getItem('mk.items') || '[]').includes(id), localStorage.getItem('mk.itemN'), JSON.parse(localStorage.getItem('mk.paid'))[id]], CHAIR);
assert(left[0] && left[1] === null, 'one copy left (the one at home)');
assert(left[2] && !left[2].more && left[2].bn === 'a', 'its receipt stays, the sold one went');
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
