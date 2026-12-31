// A quick check for PRs that change only escape room files (CI runs it in
// place of the long e2e step; scripts/ci-scope.mjs). Each room is walked into
// and must load its parts with no page error, and an ordinary shop must still
// open: src/core/interior.js imports some rooms' builders, so a room file that
// throws would take every interior down with it. Under a minute; the full
// play-throughs (tests/e2e/escape-<room>.mjs) are for running by hand.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-smoke.mjs http://localhost:4173/
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const ROOMS = [['eulji-press-escape', 'press'], ['seongsu-popup-escape', 'seongsu'], ['hongdae-club-escape', 'hongdae'], ['gangnam-gallery-escape', 'gangnam'], ['bukchon-shrine-escape', 'shaman'], ['gangnam-gallery-jewel', 'jewel'], ['myeongdong-study-escape', 'study'], ['cheshire-tea-escape', 'cheshire'], ['jamsil-masque-escape', 'masque'], ['myeongdong-double-escape', 'double'], ['dongdaemun-mannequin-escape', 'mannequin']];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
await noServer(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
let ok = false, step = 'start';
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=smoke' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Smoke');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  for (const [store, id] of ROOMS) {
    step = id;
    const t0 = Date.now();
    await page.evaluate((s) => __mk.enter(s), store);
    await page.waitForFunction((r) => __mk.room()?.id === r, store, { timeout: 30000 });
    await page.waitForFunction((r) => __mk.escape.loaded && !!__mk.escape.layout && __mk.escape.roomId === r && (r === 'press' || !!__mk.escape.ui), id, { timeout: 30000 });
    // (the room's own part, downloaded on walking in: __mk.escape.ui; the first room has none)
    if (errors.length) throw new Error('page error: ' + errors.join(' | '));
    console.log(`ok ${id} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    await page.evaluate(() => __mk.leave());
    await page.waitForFunction(() => __mk.room()?.mode === 'street', null, { timeout: 20000 });
  }
  step = 'a shop';
  await page.evaluate(() => __mk.enter('dice-and-tea'));
  await page.waitForFunction(() => __mk.room()?.id === 'dice-and-tea', null, { timeout: 30000 });
  if (errors.length) throw new Error('page error: ' + errors.join(' | '));
  console.log('ok an ordinary shop still opens');
  ok = true;
  console.log('Escape rooms load OK');
} catch (e) {
  console.error(`FAILED at ${step}: ${e.message}`, errors);
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
