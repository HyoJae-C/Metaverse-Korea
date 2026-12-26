// End-to-end check: the winter furniture (core/furniture-winter.js) at home.
// Sit in the egg chair and the recliner, lie on the loft bed, in the tent; the
// fireplace, the tent and the bed have a switch. Then the five shops.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/winter-furniture.mjs [screenshot dir] [quarter]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const S = process.argv[2] || null, Q = process.argv[3] === 'quarter' ? '&scale=quarter' : '';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 } });
await useFakeRealtime(ctx, 'wfw');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  const at = { 'f-fireplace': [0, -3], 'f-egg-chair': [-2.4, -1], 'f-recliner': [2.4, -1], 'f-loft-bed': [-2.4, 1.6], 'f-tent': [2.2, 1.6] };
  localStorage.setItem('mk.items', JSON.stringify(Object.keys(at)));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify(Object.entries(at).map(([id, [x, z]]) => ({ id, x, z, ry: 0 }))));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4173/?debug' + Q + '&room=e2ewf' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
const shot = async (n, cam) => { if (!S) return; if (cam) await page.evaluate((c) => __mk.cam?.(c), cam); await page.waitForTimeout(1200); await page.screenshot({ path: `${S}/${n}${Q ? '-q' : ''}.png` }); };
await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
const n = await page.waitForFunction(() => __mk.decor() >= 1 && __mk.decor(), null, { timeout: 30000 });
console.log('pieces', await n.jsonValue());
await page.waitForTimeout(2500);
await page.evaluate(() => __mk.goto(0, 0.5, Math.PI));
await shot('room', { yaw: 0, pitch: 0.5, dist: 8 });
for (const [name, x, z, want] of [['egg', -2.4, -1, 'recline'], ['recliner', 2.4, -1, 'recline'], ['loft', -2.4, 1.6, null], ['tent', 2.2, 1.6, 'lie|mat']]) {
  await page.evaluate(([a, b]) => __mk.sitNear(a, b), [x, z]);
  await page.waitForTimeout(1500);
  const ac = await page.evaluate(() => __mk.listening().ac);
  assert(ac && (!want || new RegExp(want).test(ac)), name + ': ' + ac);
  await shot(name, { yaw: 0.6, pitch: 0.35, dist: 3.5 });
  await page.evaluate(() => __mk.stand());
  await page.waitForTimeout(600);
}
if (!Q) for (const id of ['saebyeok-living', 'neugeut-afternoon', 'eulji-sarangbang', 'eulji-retro', 'saebyeok-bedroom']) {
  await page.evaluate(() => __mk.leave()); await page.waitForTimeout(1200);
  await page.evaluate((s) => __mk.enter(s), id); await page.waitForTimeout(2500);
  await shot('shop-' + id, { yaw: 0, pitch: 0.45, dist: 7 });
}
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
