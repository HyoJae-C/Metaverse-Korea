// End-to-end check: a tarot reading together. One card each, then both tap the
// card they want for the last one; the same card turns over on both screens.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/tarot-together.mjs http://localhost:4173/      (SHOTS=dir for pictures)
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', SHOTS = process.env.SHOTS;
const errors = [], room = 'e2e' + Math.random().toString(36).slice(2, 10);
// (each player a browser of their own, so neither page is put to sleep)
async function visit(name, viewport) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport, hasTouch: true, locale: 'ko-KR' });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
  page.shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${n}.png` }) : null);
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + room);
  await page.click('#next-btn');
  await page.fill('#nickname', name);
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const enter = async (page, id) => {
  await page.evaluate((i) => __mk.enter(i), id);
  await page.waitForFunction((i) => __mk.room().id === i, id);
};
const P = '#tarot-panel:not([hidden])';
const act = async (page, label) => {
  await page.waitForFunction((l) => __mk.action()?.includes(l), label, { timeout: 30000 });
  await page.evaluate(() => __mk.act());
  const menu = page.locator('#action-menu button', { hasText: label });
  if (await menu.count()) await menu.first().click();
};
const sit = (page, i) => page.evaluate((k) => { const s = __mk.tarot().seats.filter((x) => !x[3])[k]; __mk.goto(s[0], s[1], 0); }, i);
const card = (page, i) => page.locator(`${P} .tarot-back`).nth(i);

const [a, b] = await Promise.all([visit('Mina', { width: 390, height: 780 }), visit('Juno', { width: 900, height: 640 })]);
for (const p of [a, b]) { await enter(p, 'starlight-tarot'); await p.evaluate(() => __mk.wallet.add(100000, { name: 'test' })); }
await sit(a, 0); await act(a, '타로 테이블에 앉기');
await a.waitForSelector(P);
await sit(b, 1);
await a.waitForTimeout(1500); // (Juno sits down on Mina's screen)
await a.click(`${P} .sheet-x`);
await act(a, '타로 보기');
await a.waitForSelector(`${P} .tarot-together`, { timeout: 20000 });
await a.locator(`${P} .tarot-together`).last().click();
await act(b, '같이 보기');
if (SHOTS) { await b.waitForTimeout(1500); await b.shot('join'); }
for (const p of [b, a]) await p.click('.spend-ask:not([hidden]) .primary', { timeout: 3000 }).catch(() => {}); // (small sums are not asked about)
await a.waitForSelector(`${P} .tarot-back`); await card(a, 3).click();
await b.waitForSelector(`${P} .tarot-spread:not(.wait)`, { timeout: 20000 }); await card(b, 5).click();
for (const p of [a, b]) await p.waitForSelector(`${P} .tarot-agree`, { timeout: 20000 });
await card(a, 7).click(); await card(b, 9).click();
await a.waitForFunction(() => document.querySelectorAll('#tarot-panel .wanted').length === 2);
await a.shot('agree-a'); await b.shot('agree-b');
await card(a, 9).click();
for (const p of [a, b]) await p.waitForSelector(`${P} .tarot-reading`, { timeout: 20000 });
const read = (p) => p.textContent(`${P} .tarot-reading`);
assert.equal(await read(a), await read(b));
assert.deepEqual(errors, []);
console.log('tarot together: one card each, the last one agreed on, the same reading on both screens');
await Promise.all([a, b].map((p) => p.context().browser().close()));
