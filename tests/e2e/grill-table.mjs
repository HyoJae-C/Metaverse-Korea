// End-to-end check: samgyeopsal grilled at the table (game/grill-table.js).
// Two players sit at the same table in Dwaejimaru. A opens the grill and
// starts: two whole strips go on A's half. A tap turns a strip over; press
// and hold grabs the other with the tongs; raw it won't cut, cooked through
// a swipe across it cuts. B, across the table, sees A's meat (from A's
// "gr"). Only pieces cut free are served; all eight end the round; getting
// up takes the meat off for both. Realtime runs on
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
  await a.waitForFunction(() => __mk.grill()?.me?.slices.length === 8, null, { timeout: 5000 });
  await a.waitForTimeout(900); // (the camera comes down over the table)
  step = 'A taps a piece: the whole strip turns over';
  const pos = async (i) => a.evaluate((k) => __mk.project(...__mk.grill().me.slices[k].at), i);
  const [px, py] = await pos(1);
  await a.mouse.click(px, py);
  await a.waitForFunction(() => __mk.grill().me.slices.slice(0, 4).every((s) => s.down === 1), null, { timeout: 3000 });
  if (await a.evaluate(() => __mk.grill().me.slices.slice(4).some((s) => s.down))) throw new Error('the tap turned the other strip too');
  step = 'A presses and holds the other strip: the tongs hold it';
  const [hx, hy] = await pos(5);
  await a.mouse.move(hx, hy);
  await a.mouse.down();
  await a.waitForTimeout(700);
  await a.mouse.up();
  await a.waitForFunction(() => __mk.grill().me.holding === 1, null, { timeout: 2000 });
  step = 'raw meat does not cut; cooked through, a swipe across it cuts';
  if (await a.evaluate(() => __mk.grillDo('cut', [1, 0]))) throw new Error('cut raw meat');
  await a.evaluate(() => __mk.grillDo('cook', 3.4));
  await a.waitForTimeout(200);
  const [p4, p5] = [await pos(4), await pos(5)];
  const mid = [(p4[0] + p5[0]) / 2, (p4[1] + p5[1]) / 2], v = [p5[0] - p4[0], p5[1] - p4[1]], len = Math.hypot(...v), n = [-v[1] / len, v[0] / len];
  await a.mouse.move(mid[0] + n[0] * 70, mid[1] + n[1] * 70);
  await a.mouse.down();
  for (let k = 1; k <= 10; k++) await a.mouse.move(mid[0] + n[0] * (70 - k * 14), mid[1] + n[1] * (70 - k * 14));
  await a.mouse.up();
  await a.waitForFunction(() => __mk.grill().me.seams.filter(Boolean).length === 1, null, { timeout: 3000 });
  step = 'B sees A\'s meat';
  await b.waitForFunction(() => __mk.grill()?.peers === 1, null, { timeout: 20000 });
  await a.waitForTimeout(1500);
  if (shotDir) {
    await a.screenshot({ path: shotDir + '/grill-a.png' });
    await b.evaluate(() => __mk.act()); // (B opens the grill too, not starting: the view over the table)
    await b.waitForTimeout(900);
    await b.screenshot({ path: shotDir + '/grill-b.png' });
  }
  step = 'a joined piece will not go on the dish; cut free, all eight do';
  if (await a.evaluate(() => __mk.grillDo('serve', 0))) throw new Error('served a piece still joined');
  await a.evaluate(async () => { for (const k of [1, 0]) { await __mk.grillDo('hold', k); for (let p = 0; p < 3; p++) await __mk.grillDo('cut', [k, p]); } });
  if (shotDir) { await a.waitForTimeout(500); await a.screenshot({ path: shotDir + '/grill-a-cut.png' }); }
  for (let i = 0; i < 8; i++) await a.evaluate((k) => __mk.grillDo('serve', k), i);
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
