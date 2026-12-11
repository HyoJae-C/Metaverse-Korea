// End-to-end check: Modu Screen Golf (Gangnam). Walk up to the desk, pay
// the green fee, and the view goes to hole 1; a swing on the gauge sends the
// ball down the fairway; ✕ pauses the round and a free mat resumes it.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/screen-golf.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) await page.screenshot({ path: `${shotDir}/${name}.png` }); };
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=golf' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Golfer');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(100000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('modu-screen-golf'));
  await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
  const [cx, cz] = await page.evaluate(() => __mk.clerkAt());
  await page.evaluate(([x, z]) => __mk.place(x, z + 2.4), [cx, cz]);
  await page.waitForFunction(() => (__mk.action() || '').includes('⛳'), null, { timeout: 10000 });
  await page.waitForTimeout(1200);
  await shot('golf-room');
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.golf-panel .primary', { timeout: 15000 });
  await shot('golf-desk');
  await page.click('.golf-panel .primary');
  await page.click('.spend-ask .primary', { timeout: 5000 });
  await page.waitForSelector('.golf-hud:not([hidden])', { timeout: 10000 });
  if ((await page.evaluate(() => __mk.wallet.coins)) !== before - 8000) throw new Error('the green fee was not paid once');
  await page.waitForTimeout(2300);
  await shot('golf-tee');
  let st = await page.evaluate(() => __mk.golf.state());
  if (st.hole !== 1 || st.mode !== 'aim' || st.club !== 'driver') throw new Error('not on the first tee with the driver: ' + JSON.stringify(st));
  // The gauge: tap to start, tap for power, tap for accuracy (left alone it
  // swings by itself, so the taps come quickly and the result is read after).
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __mk.golf.state().mode === 'power');
  await page.waitForTimeout(700);
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  await page.keyboard.press('Space');
  await page.waitForFunction(() => __mk.golf.state().strokes >= 1, null, { timeout: 20000 });
  await shot('golf-flight');
  await page.waitForFunction(() => __mk.golf.state().mode === 'aim', null, { timeout: 30000 });
  st = await page.evaluate(() => __mk.golf.state());
  if (st.strokes < 1 || !(st.at.z > 15)) throw new Error('the drive did not go down the hole: ' + JSON.stringify(st));
  // Finish the hole with the caddie's marks (no gauge), then look at the green.
  for (let i = 0; i < 12; i++) {
    st = await page.evaluate(() => __mk.golf.state());
    if (st.hole !== 1) break;
    if (st.club === 'putter') { await page.waitForTimeout(500); await shot('golf-putt'); }
    await page.evaluate(() => { const s = __mk.golf.state(); const want = s.want == null ? 1 : (s.want - 0.12) / 0.88; __mk.golf.shoot(want, 0); __mk.golf.skip(40); });
    await page.waitForFunction(() => __mk.golf.state().mode === 'aim', null, { timeout: 20000 });
  }
  st = await page.evaluate(() => __mk.golf.state());
  if (st.hole !== 2 || st.scores.length !== 1) throw new Error('hole 1 was not finished: ' + JSON.stringify(st));
  await page.waitForTimeout(2300);
  await shot('golf-hole2');
  // ✕ pauses; a free mat resumes on the same hole without paying again.
  await page.click('.golf-x');
  await page.waitForSelector('.golf-hud', { state: 'hidden' });
  const bay = await page.evaluate(() => __mk.interiorInfo?.()?.golfBays?.[0] || null);
  await page.evaluate((b) => __mk.place(b ? b.x : -2.1, b ? b.z + 0.6 : -2), bay);
  await page.waitForFunction(() => (__mk.action() || '').includes('⛳'), null, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.golf-hud:not([hidden])', { timeout: 10000 });
  st = await page.evaluate(() => __mk.golf.state());
  if (st.hole !== 2) throw new Error('the round did not resume on hole 2');
  if ((await page.evaluate(() => __mk.wallet.coins)) !== before - 8000) throw new Error('resuming cost money');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('screen golf e2e passed');
} catch (e) {
  console.error('screen golf e2e FAILED:', e.message);
  if (errors.length) console.error(errors.join('\n'));
  await shot('golf-fail');
} finally {
  await browser.close();
  process.exit(ok ? 0 : 1);
}
