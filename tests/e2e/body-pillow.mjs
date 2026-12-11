// End-to-end check: fruit pajamas and a body pillow (Kkuljam Pajamas,
// core/body-pillow.js, game/body-pillow.js). In the pajamas, lie on a bed
// that has a body pillow on it: you hug it on your side and it leaves the
// bed; get up and it is back. Screenshots to a folder if one is given.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/body-pillow.mjs [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const S = process.argv[2] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'bpw');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  localStorage.setItem('mk.items', JSON.stringify(['f-bodypillow-cream', 'f-flower-bed', 'outfit-pajama-strawberry']));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([
    { id: 'f-flower-bed', x: -2.5, z: -1.8, ry: 0 }, { id: 'f-bodypillow-cream', x: -2.2, z: -1.6, ry: Math.PI / 2, y: 0.59 }]));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4173/?debug&room=e2ebp' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.addStyleTag({ content: '#keys-help,.keys-panel,#keys{display:none!important}' });
await page.evaluate(() => { __mk.setLook({ model: 'pajama-strawberry', skirt: null }); __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => __mk.decor() >= 2, null, { timeout: 30000 });
await page.waitForTimeout(2500);
const shot = async (n, cam) => { if (!S) return; await page.evaluate((c) => { __mk.cam?.(c); const b = document.getElementById('decor-btn'); if (b) b.style.visibility = 'hidden'; }, cam); await page.waitForTimeout(1500); await page.screenshot({ path: `${S}/${n}.png` }); };
await page.evaluate(() => __mk.goto(-1.2, 0.2, Math.PI * 0.8));
await shot('1-pillow-on-bed', { yaw: 0.6, pitch: 0.45, dist: 4 });
await page.evaluate(() => __mk.sitNear(-2.1, -2, 'bed'));
await page.waitForTimeout(2000);
const ac = await page.evaluate(() => __mk.listening().ac);
assert(ac === 'hug', 'lying on that bed: hugging the pillow (' + ac + ')');
await shot('2-hugging', { yaw: 0.9, pitch: 0.7, dist: 3 });
await page.evaluate(() => __mk.stand());
await page.waitForTimeout(1500);
assert((await page.evaluate(() => __mk.listening().ac)) !== 'hug', 'up again: no hug');
// the shop, inside and from the street
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
await page.evaluate(() => __mk.enter('kkuljam-pajamas'));
await page.waitForTimeout(3000);
await page.evaluate(() => __mk.goto(0, 2.5, Math.PI));
await shot('3-shop', { yaw: 0, pitch: 0.25, dist: 6 });
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
await page.evaluate(() => { const [x, z, ry] = __mk.doorOf('kkuljam-pajamas'); __mk.goto(x + Math.sin(ry) * 7, z + Math.cos(ry) * 7, ry + Math.PI); });
await page.waitForTimeout(3000);
await shot('4-street', { yaw: 0.5, pitch: 0.2, dist: 14 });
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
