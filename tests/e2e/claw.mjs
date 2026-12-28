// End-to-end check: the claw shop's two machines, with real taps. Pays
// through the "spend it?" window, plays a claw round and wins the ten-second
// machine once; the giant is in the bag with a receipt.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/claw.mjs http://localhost:4173/
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', SHOTS = process.env.SHOTS;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let step = 'joining';
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true });
  await useFakeRealtime(ctx, 'Claw');
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${n}.png` }) : null);
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 10));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Claw');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');

  const ui = (f, arg) => page.evaluate(`(${f})(__mk.panel('claw').ui, ${JSON.stringify(arg)})`);
  const stand = async (kind) => {
    const { x, z } = await page.evaluate((k) => __mk.clawSpots().find((s) => !!s.count === k), kind);
    await page.evaluate(([a, b]) => __mk.goto(a, b, Math.PI), [x, z]);
    await page.waitForTimeout(700);
    await shot(kind ? 'room10' : 'room');
    await page.evaluate(() => __mk.act());
    await page.waitForSelector('.cw .cw-big', { timeout: 30000 });
    await page.waitForTimeout(800);
  };
  const pay = async () => {
    await page.tap('.cw-big');
    await page.waitForSelector('.spend-ask:not([hidden]) .primary', { timeout: 5000 });
    await page.tap('.spend-ask .primary');
  };
  step = 'the claw shop';
  await page.evaluate(() => __mk.enter('lucky-claw'));
  await page.waitForFunction(() => __mk.clawSpots()?.length, null, { timeout: 30000 });
  await page.waitForTimeout(1500);

  step = 'a claw round';
  await stand(false);
  assert.equal(await ui((u) => u.sim.phase), 'idle');
  assert.equal(await ui((u) => u.sim.bodies.some((b) => b.kind === 'plush-haechi')), false, 'no haechi in Seongsu');
  await pay();
  assert.equal(await ui((u) => u.sim.phase), 'aim', 'paid: the round is on');
  await page.tap('.cw-big');
  assert.notEqual(await ui((u) => u.sim.phase), 'aim', 'one tap lowers it');
  await shot('claw');
  await page.waitForFunction(() => __mk.panel('claw').ui.sim.phase === 'idle', null, { timeout: 90000 });
  if (await page.isVisible('.cw-ok')) await page.tap('.cw-ok');
  await page.tap('.cw-x');
  assert.equal(await page.isVisible('.cw'), false, 'closed');

  step = 'the ten-second machine';
  await stand(true);
  await pay();
  assert.equal(await ui((u) => u.phase), 'run');
  await ui((u) => { const f = () => (performance.now() - u.from >= 9900 ? u._stop(10.004) : setTimeout(f, 5)); f(); }); // (a hundredth wide: too narrow to hit on a slow test machine)
  await page.waitForSelector('.cw-card.win .cw-ok', { timeout: 40000 });
  await page.waitForTimeout(600);
  await shot('win');
  await page.tap('.cw-ok');
  const saved = await page.evaluate(() => ['mk.items', 'mk.paid'].map((k) => localStorage.getItem(k) || Object.keys(localStorage).join()));
  assert.match(saved[0], /plush-giant-bear/, 'the giant is mine');
  assert.match(saved[1], /plush-giant-bear/, 'with a receipt');
  assert.equal(await page.isDisabled('.cw-big'), true, 'empty until the hour strikes');
  await page.tap('.cw-x');
  assert.deepEqual(errors, []);
  console.log('claw: ok');
} catch (e) {
  console.error('FAILED at', step, e.message, errors);
  process.exitCode = 1;
} finally { await browser.close(); }
