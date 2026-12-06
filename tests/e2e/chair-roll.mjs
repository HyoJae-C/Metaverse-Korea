// End-to-end check: rolling a gaming chair at home (game/chair-roll.js). Sit
// in the chair, hold a direction: the chair and you roll together, the chair
// turning to face the way, feet pushing; Stand leaves it there, saved.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/chair-roll.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const fail = (m) => { throw new Error(m); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let ok = false, step = 'joining';
try {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
  await useFakeRealtime(ctx, 'chair-roll');
  await ctx.addInitScript(() => {
    if (localStorage.getItem('mk.home.forest-lane-apt')) return;
    localStorage.setItem('mk.items', JSON.stringify(['f-gaming-desk', 'f-gaming-chair']));
    localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([{ id: 'f-gaming-desk', x: -1.5, z: -4.3, ry: 0 }, { id: 'f-gaming-chair', x: -1.5, z: -3.3, ry: Math.PI }]));
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2ecr' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn').catch(() => {});
  await page.fill('#nickname', 'Roller').catch(() => {});
  await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  step = 'home';
  await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
  await page.waitForFunction(() => __mk.decor() === 2, null, { timeout: 30000 });
  step = 'sit in the gaming chair';
  await page.evaluate(() => __mk.sitNear(-1.5, -3.3, 'roll'));
  await page.waitForTimeout(1500); // (chair-roll.js downloads)
  if (!(await page.evaluate(() => __mk.seated()))) fail('not seated');
  await page.evaluate(() => __mk.cam?.({ yaw: 0, pitch: 0.35, dist: 5 }));
  step = 'roll right';
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  if (S) await page.screenshot({ path: `${S}/roll-moving.png` });
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(300);
  if (!(await page.evaluate(() => __mk.seated()))) fail('moving got me up');
  const chair = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.home.forest-lane-apt')).find((i) => i.id === 'f-gaming-chair'));
  const me = await page.evaluate(() => __mk.me());
  if (me[0] < -0.5) fail('did not roll: ' + me);
  if (S) await page.screenshot({ path: `${S}/roll-after.png` });
  step = 'stand up: saved where it went';
  await page.evaluate(() => __mk.stand());
  await page.waitForTimeout(300);
  const c = await chair();
  if (!(c.x > -0.8)) fail('not saved where rolled: ' + JSON.stringify(c));
  if (Math.abs(Math.abs(c.ry) - Math.PI / 2) > 0.3) fail('not turned to face the way: ' + c.ry);
  if (errors.length) fail('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('chair roll: ok', JSON.stringify(c));
} catch (e) {
  console.error('FAILED at', step, '-', e.message, errors);
} finally {
  await browser.close();
  process.exit(ok ? 0 : 1);
}
