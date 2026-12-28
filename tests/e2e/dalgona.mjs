// End-to-end check: the dalgona cart beside Seongsu Square, with real taps.
// Walks up, pays through the "spend it?" window, scratches one candy out whole
// (the last of the five shapes) and leaves with it in hand and the hairpin on.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/dalgona.mjs http://localhost:4173/
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let step = 'joining';
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true });
  await useFakeRealtime(ctx, 'Dal');
  await ctx.addInitScript(() => { if (!localStorage.getItem('mk.dalgona')) localStorage.setItem('mk.dalgona', JSON.stringify({ left: 0, won: { heart: 1, star: 1, umbrella: 1, tower: 1 } })); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${n}.png` }) : null);
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 10));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Dal');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');

  step = 'the cart';
  await page.waitForFunction(() => __mk.dalgona().built, null, { timeout: 60000 });
  await page.evaluate(() => { const { x, z } = __mk.dalgona().stand; __mk.goto(x, z, 0.75 + Math.PI); });
  await page.waitForTimeout(900);
  await shot('cart');
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.dg .dg-go', { timeout: 30000 });
  assert.equal(await page.getAttribute('[data-shape=circle]', 'aria-pressed'), 'true', 'the shape still to do is picked');

  step = 'paying';
  const money = await page.evaluate(() => localStorage.getItem('mk.dalgona'));
  assert.equal(JSON.parse(money).left, 0);
  await page.tap('.dg-go');
  await page.waitForSelector('.spend-ask:not([hidden]) .primary', { timeout: 5000 });
  await page.tap('.spend-ask .primary');
  await page.waitForFunction(() => __mk.dalgonaUi().mode === 'play', null, { timeout: 40000 });
  const left = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.dalgona')).left);
  assert.equal(await left(), 3);

  step = 'scratching';
  await page.tap('.dg-wet');
  assert.equal(await page.isDisabled('.dg-wet'), true, 'water: once a round');
  const at = await page.evaluate(() => { const u = __mk.dalgonaUi(), p = u.game.pts[0], v = u.cam.position.clone().set(p.x / 100, 0.085, p.y / 100).project(u.cam), b = u.cv.getBoundingClientRect(); return [b.left + (v.x + 1) / 2 * b.width, b.top + (1 - v.y) / 2 * b.height]; });
  const arrow = () => page.evaluate(() => getComputedStyle(__mk.dalgonaUi().cv).cursor);
  await page.mouse.move(6, 90);
  await page.waitForTimeout(500);
  assert.notEqual(await arrow(), 'none', 'beside the tray the mouse shows');
  await page.mouse.move(...at);
  await page.waitForFunction(() => __mk.dalgonaUi().cv.style.cursor === 'none', null, { timeout: 5000 }); // (the needle is the mouse now)
  await page.mouse.down();
  await page.waitForFunction(() => __mk.dalgonaUi().game.pts[0].d >= 1, null, { timeout: 30000 });
  assert.equal(await left(), 2, 'the first scratch uses the round');
  await page.mouse.up();
  await shot('scratch');
  // (the rest of the way by itself: 20 s of a steady hand is long on a slow test machine)
  await page.evaluate(() => { const g = __mk.dalgonaUi().game; for (const p of g.pts) p.d = 1; });
  await page.mouse.down();
  await page.waitForSelector('.dg-row .dg-alt', { timeout: 30000 });
  await page.mouse.up();
  await shot('won');
  assert.notEqual(await arrow(), 'none', 'after the round the mouse shows');
  assert.equal(await left(), 3, 'one more round for a whole shape');

  step = 'the hairpin and the candy';
  await page.tap('.dg-row .dg-alt >> nth=0');
  await page.tap('.dg-row .dg-alt >> nth=1');
  assert.equal(await page.isVisible('.dg'), false, 'closed');
  const saved = await page.evaluate(() => [localStorage.getItem('mk.items'), localStorage.getItem('mk.paid'), Object.entries(localStorage).map((e) => e.join('=')).join('\n')]);
  assert.match(saved[0], /acc-dalgona-pin/, 'the pin is mine');
  assert.match(saved[1], /acc-dalgona-pin/, 'with a receipt');
  assert.match(saved[2], /"snack":"dalgona-circle"/, 'the candy is in my hand');
  assert.match(saved[2], /"head":"pin-dalgona"/, 'the pin is on');
  await page.waitForTimeout(600);
  await shot('after');
  assert.deepEqual(errors, []);
  console.log('dalgona: ok');
} catch (e) {
  console.error('FAILED at', step, e.message, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
