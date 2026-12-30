// End-to-end check: the saju shops in Hongdae and Seongsu. A birthday gives
// eight letters (paid once, read again for nothing), six without the hour, and
// the room's pillars light up.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/saju.mjs http://localhost:4173/      (SHOTS=dir for pictures)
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
const enter = async (page, id, x, z) => {
  await page.evaluate((i) => __mk.enter(i), id);
  await page.waitForFunction((i) => __mk.room().id === i, id);
  await page.evaluate(([a, b]) => __mk.goto(a, b, Math.PI), [x, z]);
};
const coins = (page) => page.evaluate(() => __mk.wallet.coins);
const P = '#fortune-panel:not([hidden])';
const open = async (page, label) => {
  await page.waitForFunction((l) => __mk.action()?.includes(l), label, { timeout: 20000 });
  await page.evaluate(() => __mk.act());
  const menu = page.locator('#action-menu button', { hasText: label });
  if (await menu.count()) await menu.first().click();
  await page.waitForSelector(P);
};
const yesPay = (page) => page.click('.spend-ask:not([hidden]) .primary');

const a = await visit('Mina', { width: 390, height: 780 });
await a.evaluate(() => { __mk.goto(-7.8, 38.7, 0.75 + Math.PI); __mk.cam({ yaw: 0.75, pitch: 0.3 }); }); // (looking at the dalgona cart)
await a.waitForFunction(() => [...document.querySelectorAll('#labels *')].some((e) => e.textContent.includes('달고나') && e.getClientRects().length), null, { timeout: 30000 });
await enter(a, 'saju-seongsu', 0, 0.2);
await a.waitForTimeout(500);
assert.ok(!(await a.evaluate(() => [...document.querySelectorAll('#labels *')].some((e) => e.textContent.includes('달고나') && e.getClientRects().length))), "no street seller's name hangs over the room");
await open(a, '사주');
await a.evaluate(() => __mk.wallet.add(100000, { name: 'test' }));
const pick = (i, v) => a.locator(`${P} select`).nth(i).selectOption(String(v));
await pick(0, 2000); await pick(1, 1); await pick(2, 1); await a.shot('saju-form');
const before = await coins(a), read = async (paying) => {
  await a.click(`${P} .order-actions .primary`);
  if (paying) await yesPay(a);
  await a.waitForSelector(`${P} .sj-bars`, { timeout: 15000 });
  return (await a.locator(`${P} .sj-pillar b`).allTextContents()).map((t) => t[0]).join('');
};
assert.equal(await read(true), '––戊午丙子己卯'); // 1 January 2000, hour not known: still the 己卯 year
assert.equal(await coins(a), before - 30000);
await a.click(`${P} .order-actions .primary`);
assert.equal(await read(false), '––戊午丙子己卯'); // the same one again
assert.equal(await coins(a), before - 30000);
await a.click(`${P} .order-actions .primary`);
await pick(3, 6); // noon
await a.click(`${P} .order-actions .primary`); await yesPay(a);
await a.waitForSelector(`${P} .sj-pillar.on`); await a.waitForSelector(`${P} .sj-bars`, { timeout: 15000 });
assert.equal((await a.locator(`${P} .sj-pillar b`).allTextContents()).map((t) => t[0]).join(''), '戊午戊午丙子己卯');
await a.shot('saju-read');
await a.evaluate(() => { document.getElementById('fortune-panel').scrollTop = 420; }); await a.shot('saju-read2');
for (const [i, sel, n] of [[1, '.sj-life span', 9], [2, '.sj-months div', 12]]) { // your life, the year
  await a.locator(`${P} .sj-tabs button`).nth(i).click();
  assert.equal(await a.locator(`${P} ${sel}`).count(), n);
  assert.ok(!/undefined|\{\w+\}/.test(await a.locator(P).innerText()));
  await a.evaluate(() => { document.getElementById('fortune-panel').scrollTop = 190; }); await a.shot('saju-tab' + i);
  await a.evaluate(() => { document.getElementById('fortune-panel').scrollTop = 9999; }); await a.shot('saju-tab' + i + 'b');
}
await a.keyboard.press('Escape');
await a.setViewportSize({ width: 900, height: 600 }); await a.waitForTimeout(1200); await a.shot('saju-room');
await a.evaluate(() => __mk.leave());
await enter(a, 'saju-hongdae', 0, 0.2); // the other shop: the same room, the same birthday
await open(a, '사주');
assert.equal(await read(false), '戊午戊午丙子己卯');
assert.deepEqual(errors, []);
console.log('saju shops: eight letters, six without the hour, paid once');
await a.context().browser().close();
