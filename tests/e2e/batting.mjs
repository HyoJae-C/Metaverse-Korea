// End-to-end check: the batting cage in 3D. Walks up to the cage, plays a
// round of ten (one real tap, the rest timed by the script) and sees the
// results, the record and the close button.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/batting.mjs http://localhost:4173/
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', SHOTS = process.env.SHOTS, WIDE = !!process.env.WIDE;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let step = 'joining';
try {
  const ctx = await browser.newContext(WIDE ? { viewport: { width: 1100, height: 700 } } : { viewport: { width: 390, height: 760 }, hasTouch: true });
  await useFakeRealtime(ctx, 'Batter');
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (n) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${n}.png` }) : null);
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 10));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Batter');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');

  step = 'the cage';
  await page.evaluate(() => __mk.enter('homerun-batting'));
  await page.waitForFunction(() => __mk.room().id === 'homerun-batting', null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const s = __mk.stations().batting[0]; __mk.goto(s.x, s.z, Math.PI); });
  await page.waitForTimeout(700);
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.bat3d-go:not([disabled])', { timeout: 60000 });
  await shot('menu');

  const ui = (f, arg) => page.evaluate(`(${f})(__mk.panel('batting').ui, ${JSON.stringify(arg)})`);
  const state = (what) => page.waitForFunction(what, null, { timeout: 60000 });
  step = 'a real tap';
  await page.click('.bat3d-go');
  await state(() => { const g = __mk.panel('batting').ui.g; return g.phase === 'pitch' && performance.now() / 1000 > g.release; });
  await page.click('.bat3d-view');
  assert.ok(await ui((u) => !!u.g.swing), 'a tap swings the bat');
  await state(() => __mk.panel('batting').ui.g.res.length === 1);
  step = 'the round';
  for (let i = 1; i < 10; i++) {
    await state(`(() => { const g = __mk.panel('batting').ui.g; return g.phase === 'pitch' && g.res.length === ${i} && !g.end && performance.now() / 1000 > g.release; })()`);
    // (on the spot and on time, whatever this machine's frame rate is)
    await ui((u, n) => { const T = u.g.p.to; u.swing(u.g.arrive - 0.02 + (n === 3 ? 0.07 : 0), { x: T[0], y: T[1], z: 0, clone() { return u.camPos.clone().set(this.x, this.y, 0); } }); }, i);
    await state(`__mk.panel('batting').ui.g.res.length === ${i + 1}`);
    if (i === 1) { await shot('homerun'); await state(() => __mk.panel('batting').ui.g.party); await page.waitForTimeout(500); await shot('cheer'); }
    if (i === 2) assert.equal(await ui((u) => u.g.res[2]), 'homerun');
    await page.waitForTimeout(600);
    await ui((u) => { if (u.g.told) u.g.end = 1; }); // (on to the next pitch)
  }
  await page.waitForSelector('.bat3d-sum', { timeout: 60000 });
  await shot('results');
  const rec = await page.evaluate(() => JSON.parse(localStorage.getItem('mk.arcade')).batting['100']);
  assert.ok(rec.hr >= 7, `perfect swings are home runs: ${JSON.stringify(rec)}`);
  step = 'closing';
  await page.click('.bat3d-x');
  assert.equal(await page.isVisible('.bat3d'), false);
  assert.equal(await page.evaluate(() => __mk.room().id), 'homerun-batting', 'back in the shop');
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.bat3d-go:not([disabled])', { timeout: 60000 });
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('.bat3d'), false, 'Escape closes it');
  await page.waitForTimeout(500);
  await shot('shop');
  assert.deepEqual(errors, []);
  console.log('PASS batting', JSON.stringify(rec));
} catch (e) {
  console.error('FAIL at', step, e, errors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
