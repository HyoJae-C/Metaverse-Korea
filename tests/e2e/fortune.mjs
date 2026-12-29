// End-to-end check: the two fortune shops. A birthday gives a reading (paid
// once, read again for nothing), and two friends see how their signs go
// together: each types their own birthday, and a "no" gives the money back.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/fortune.mjs http://localhost:4173/      (SHOTS=dir for pictures)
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

const [a, b] = await Promise.all([visit('Mina', { width: 390, height: 780 }), visit('Juno', { width: 900, height: 640 })]);
await enter(a, 'unsu-tojeong', 0, 0.2);
await a.waitForTimeout(1500); await a.shot('tojeong-room');
await open(a, '토정비결');
await a.evaluate(() => __mk.wallet.add(100000, { name: 'test' }));
const pick = (page, i, v) => page.locator(`${P} select`).nth(i).selectOption(String(v));
await pick(a, 0, 1995); await pick(a, 1, 9); await pick(a, 2, 9); // (15th of the 8th lunar month)
await a.shot('tojeong-form');
const before = await coins(a);
await a.click(`${P} .order-actions .primary`);
await yesPay(a);
await a.waitForSelector(`${P} .ft-stick.on`); await a.shot('tojeong-cast');
await a.waitForSelector(`${P} .ft-code`);
await a.shot('tojeong-read');
assert.match(await a.textContent(`${P} .ft-code`), /421/);
assert.equal(await a.locator(`${P} .ft-month`).count(), 12);
assert.equal(await coins(a), before - 20000);
await a.evaluate(() => { document.getElementById('fortune-panel').scrollTop = 330; }); await a.shot('tojeong-read2');
await a.click(`${P} .order-actions .primary`); // another birthday: the same one again costs nothing
await a.click(`${P} .order-actions .primary`);
await a.waitForSelector(`${P} .ft-code`);
assert.equal(await coins(a), before - 20000);
assert.deepEqual(await a.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mk.') && localStorage[k].includes('1995'))), []); // (never copied to the account)
await a.keyboard.press('Escape');
await a.waitForSelector('#fortune-panel', { state: 'hidden' });

await enter(b, 'star-match', -2.0, -0.9);
await enter(a, 'star-match', -2.9, -0.9);
await a.waitForTimeout(1500); await a.shot('star-room');
for (const [p, m, d] of [[a, 8, 15], [b, 12, 25]]) { await open(p, '궁합'); await pick(p, 0, m); await pick(p, 1, d); }
await a.shot('star-form');
const money = await coins(a);
const ask = async () => { await a.locator(`${P} .ft-friend`).first().click(); await yesPay(a); await b.waitForSelector(`${P} .ft-offer .primary`); };
await a.waitForFunction(() => !!__mk.fortune.state, null, { timeout: 5000 });
await a.evaluate(() => document.querySelector('#fortune-panel .sheet-x').click()); await open(a, '궁합');
await a.waitForSelector(`${P} .ft-friend`);
await pick(a, 2, 12); await a.shot('star-form2');
await a.locator(`${P} .ft-tabs button`).nth(1).click(); // what a sign is like: free
await a.locator(`${P} .ft-signs button`).nth(3).click();
assert.match(await a.textContent(`${P} .ft-trait`), /게자리.*껍데기/s); await a.shot('star-traits');
await a.locator(`${P} .ft-tabs button`).nth(0).click();
await a.evaluate(() => document.querySelector('#fortune-panel').scrollTo(0, 0));
await ask();
assert.equal(await coins(a), money - 10000);
await b.click(`${P} .ft-offer button:not(.primary)`); // "no": the money comes back
await a.waitForFunction((m) => __mk.wallet.coins === m, money);
await ask(); await b.shot('star-asked');
await b.click(`${P} .ft-offer .primary`);
for (const p of [a, b]) await p.waitForSelector(`${P} .ft-score`);
await a.shot('star-match');
await a.evaluate(() => { document.getElementById('fortune-panel').scrollTop = 9999; }); await a.shot('star-match2');
const score = (p) => p.textContent(`${P} .ft-score`);
assert.equal(await score(a), await score(b));
assert.match(await a.textContent(`${P} .ft-names`), /사자자리.*Juno.*염소자리/s);
assert.equal(await coins(a), money - 10000);
const alone = async (d) => { // on your own: both birthdays, and another day gives another page
  await a.click(`${P} .order-actions .primary`);
  await pick(a, 2, 12); await pick(a, 3, d);
  await a.locator(`${P} .ft-friend`).last().click(); await yesPay(a);
  await a.waitForSelector(`${P} .ft-score`);
  return a.evaluate(() => JSON.stringify(__mk.fortune.state().view.m));
};
const same = await a.evaluate(() => JSON.stringify(__mk.fortune.state().view.m));
assert.equal(await alone(25), same); // (as with the friend born that day)
assert.notEqual(await alone(26), same);
assert.equal(await coins(a), money - 30000);
await a.click(`${P} .ft-place button`); // out to the place it named
await a.waitForFunction(() => __mk.room().id == null || !__mk.room().id);
assert.deepEqual(errors, []);
console.log('fortune shops: reading 421, paid once; a match with a friend, refunded on no:', (await score(b)).slice(0, 30));
await Promise.all([a, b].map((p) => p.context().browser().close()));
