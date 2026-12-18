// End-to-end check: a place picked from the map's search list shows where it
// is first (a pin, its neighbourhood and gu, how far) instead of setting off
// at once, with each way to go (walk, bike, subway, taxi), how long and how
// much; "Walk there" on the card then starts the guide.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/map-peek.mjs http://localhost:4173/ [screenshot dir] [query]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const Q = process.argv[4] || 'Namsan';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, ctx] of [...(process.env.ONLY === 'phone' ? [] : [['pc', { viewport: { width: 1000, height: 680 } }]]), ['phone', { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }]]) {
  const context = await browser.newContext({ ...ctx, deviceScaleFactor: S ? 2 : 1 });
  await useFakeRealtime(context, 'peek-' + name);
  const page = await context.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2epeek' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.waitForSelector('#start-btn', { state: 'visible', timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.fill('#nickname', 'Tester').catch(() => {});
  await page.evaluate(() => document.getElementById('start-btn').click());
  await page.waitForFunction(() => !document.getElementById('hud').hidden && window.__mk, null, { timeout: 180000 }).catch(async (e) => {
    await page.screenshot({ path: `/tmp/stuck-${name}.png` });
    console.log(await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => b.id + ':' + b.textContent.trim().slice(0, 20)).join(' | ')));
    throw e;
  });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.click('#map-btn');
  await page.waitForSelector('#map-panel:not([hidden])');
  await page.fill('#map-panel .map-search', Q);
  await page.waitForTimeout(300);
  const row = page.locator('#map-panel .map-results .map-row').filter({ hasNotText: '🗺️' }).first();
  const title = await row.locator('strong').textContent();
  await row.click();
  await page.waitForTimeout(800);
  assert(await page.isVisible('#map-panel'), `${name}: the map stays open after picking "${title}"`);
  assert(await page.isVisible('#map-panel .map-peek'), `${name}: the place card shows`);
  const where = await page.locator('#map-panel .map-peek-text small').textContent();
  console.log(`${name}: card = ${title} / ${where}`);
  assert(/gu|구/i.test(where) && /m\b|km/.test(where), `${name}: the card says the gu and how far`);
  // Each way says how long and what it costs (core/trip-times.js).
  const ways = await page.$$eval('#map-panel .map-peek-btns button:not([hidden])', (bs) => bs.map((b) => b.textContent));
  console.log(`${name}: ways = ${ways.join(' | ')}`);
  assert(ways.length >= 3 && ways.every((w) => /\d/.test(w)), `${name}: walk, bike and taxi with times`);
  assert(ways.some((w) => /🚕.*(🪙|₩)/.test(w)), `${name}: the taxi says its fare`);
  if (S) await page.screenshot({ path: `${S}/peek-${name}.png` });
  await page.click('#map-panel .map-peek-go');
  await page.waitForTimeout(400);
  assert(!(await page.isVisible('#map-panel')), `${name}: "Walk there" closes the map and guides`);
  assert(!errors.length, `${name}: no page errors ` + errors.join(' | '));
}
await browser.close();
