// End-to-end check: the 63 tower (Yozi 2026-12-02). In Modu Securities'
// lobby the lift in the east wall takes you up to the 60th-floor deck
// (stores.json sky63-deck, core/sky-deck.js SITES.sixty3); outside, the
// view tilts up to the tower's top, and its garden has trees.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/sky63.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=sky63' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Skyward');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.enter('modu-securities'));
  await page.waitForFunction(() => __mk.room().id === 'modu-securities', null, { timeout: 30000 });
  await page.evaluate(() => __mk.place(8, -2.4));
  await page.waitForFunction(() => (__mk.action() || '').includes('🛗'), null, { timeout: 10000 });
  if (shotDir) { await page.evaluate(() => __mk.cam({ yaw: -Math.PI / 2, pitch: 0.2 })); await page.waitForTimeout(800); await page.screenshot({ path: `${shotDir}/lobby-lift.png` }); }
  await page.evaluate(() => __mk.act());
  await page.waitForFunction(() => document.querySelector('.skydeck-lift'), null, { timeout: 30000 });
  await page.waitForTimeout(8000); // (the ride up)
  if (shotDir) { await page.evaluate(() => __mk.cam({ yaw: 0, pitch: 0.15 })); await page.waitForTimeout(1500); await page.screenshot({ path: `${shotDir}/deck-1.png` }); }
  if (shotDir) { await page.evaluate(() => __mk.cam({ yaw: Math.PI, pitch: 0.15 })); await page.waitForTimeout(1500); await page.screenshot({ path: `${shotDir}/deck-2.png` }); }
  await page.evaluate(() => __mk.leave());
  await page.waitForTimeout(6000);
  ok = !errors.length;
} catch (e) {
  console.error(e);
} finally {
  console.log(errors.length ? errors : 'no page errors');
  await browser.close();
}
console.log(ok ? 'sky63 e2e: ok' : 'sky63 e2e: FAILED');
process.exit(ok ? 0 : 1);
