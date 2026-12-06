// End-to-end check: samgyeopsal grilled at the table (game/grill-table.js).
// Two players sit at the same table in Dwaejimaru. A opens the grill and
// starts: four slices go on A's half of the grill, a tap on one flips it,
// and B, across the table, sees A's meat (from A's "gr"). Serving all four
// ends the round; getting up takes the meat off for both. Realtime runs on
// the fake server.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/grill-table.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10);
const browsers = [], errors = [];
const launch = () => chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function join(name) {
  const browser = await launch();
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 900, height: 640 } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=' + ROOM);
  await page.click('#next-btn');
  await page.fill('#nickname', '');
  await page.type('#nickname', name);
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  return page;
}

let ok = false, step = 'joining';
try {
  const a = await join('Griller A');
  const b = await join('Friend B');
  step = 'both in Dwaejimaru';
  for (const p of [a, b]) await p.evaluate(() => __mk.enter('dwaejimaru-bbq'));
  for (const p of [a, b]) await p.waitForFunction(() => __mk.grillSeat(0) != null, null, { timeout: 30000 });
  step = 'both sit at the first table';
  await a.evaluate(() => { const s = __mk.grillSeat(0); __mk.sitNear(s[0], s[1], 'grill'); });
  await b.evaluate(() => { const s = __mk.grillSeat(1); __mk.sitNear(s[0], s[1], 'grill'); });
  await a.waitForFunction(() => /🥓/.test(__mk.action() || ''), null, { timeout: 15000 });
  step = 'A opens the grill and starts';
  await a.evaluate(() => __mk.act());
  await a.waitForSelector('#grill-strip:not([hidden]) .gs-actions button.primary', { timeout: 5000 });
  await a.click('#grill-strip .gs-actions button.primary');
  await a.waitForFunction(() => __mk.grill()?.me?.slices.length === 4, null, { timeout: 5000 });
  await a.waitForTimeout(900); // (the camera comes down over the table)
  step = 'A taps slice 1 on the grill to flip it';
  const at = await a.evaluate(() => __mk.grill().me.slices[1].at);
  const [px, py] = await a.evaluate((v) => __mk.project(...v), at);
  await a.mouse.click(px, py);
  await a.waitForFunction(() => __mk.grill().me.slices[1].down === 1, null, { timeout: 3000 });
  const others = await a.evaluate(() => __mk.grill().me.slices.filter((s, i) => i !== 1 && s.down).length);
  if (others) throw new Error('the tap flipped another slice too');
  step = 'B sees A\'s meat';
  await b.waitForFunction(() => __mk.grill()?.peers === 1, null, { timeout: 20000 });
  await a.waitForTimeout(5000); // (cooking: grill marks and smoke)
  if (shotDir) {
    await a.screenshot({ path: shotDir + '/grill-a.png' });
    await b.evaluate(() => __mk.act()); // (B opens the grill too, not starting: the view over the table)
    await b.waitForTimeout(900);
    await b.screenshot({ path: shotDir + '/grill-b.png' });
  }
  step = 'A serves all four';
  for (let i = 0; i < 4; i++) await a.evaluate((k) => __mk.grillDo('serve', k), i);
  await a.waitForFunction(() => __mk.grill().me.done, null, { timeout: 3000 });
  await a.waitForSelector('#grill-strip .gs-result', { timeout: 3000 });
  if (shotDir) await a.screenshot({ path: shotDir + '/grill-a-done.png' });
  step = 'A gets up: the meat comes off for both';
  await a.evaluate(() => __mk.stand());
  await a.waitForFunction(() => !__mk.grill().open && !__mk.grill().me, null, { timeout: 3000 });
  await b.waitForFunction(() => __mk.grill().peers === 0, null, { timeout: 20000 });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('grill-table: ok');
} catch (e) {
  console.error('FAILED at', step, '-', e.message, errors);
} finally {
  for (const br of browsers) await br.close();
  process.exit(ok ? 0 : 1);
}
