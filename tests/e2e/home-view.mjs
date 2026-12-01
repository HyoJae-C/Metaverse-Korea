// End-to-end check: the view from the home's windows (core/home-view.js).
// Walk into the home by day and at night: the room builds with no errors and
// the window panes differ between the two (the sky, the city's lights).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/home-view.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const fail = (m) => { throw new Error(m); };
const CYCLE = 180; // minutes: the game's day (core/daynight.js)
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
let ok = false, step = 'joining';
// The window pane's mean colour, read off a screenshot of the middle of the left window.
async function look(name, minute) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
  await useFakeRealtime(ctx, 'home-view-' + name);
  await ctx.addInitScript(({ minute, CYCLE }) => {
    // The clock, moved so the game's day is at `minute`.
    const real = Date.now.bind(Date), len = CYCLE * 60e3;
    const shift = minute * 60e3 - (real() % len);
    Date.now = () => real() + shift;
  }, { minute, CYCLE });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2ehv' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn').catch(() => {});
  await page.fill('#nickname', 'Viewer').catch(() => {});
  await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  step = name + ': home';
  await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
  await page.waitForFunction(() => __mk.inside?.() ?? true, null, { timeout: 30000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { __mk.goto(0, 1.5); __mk.cam?.({ yaw: 0, pitch: 0.3, dist: 4.2 }); });
  await page.waitForTimeout(1200);
  if (S) await page.screenshot({ path: `${S}/home-view-${name}.png` });
  // (The left window's upper half: sky by day, dark at night.)
  const shot = await page.screenshot({ clip: { x: 290, y: 150, width: 50, height: 30 } });
  const rgb = await page.evaluate(async (b64) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + b64;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const s = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k];
    return s.map((v) => v / (d.length / 4));
  }, shot.toString('base64'));
  await ctx.close();
  return rgb;
}
try {
  const day = await look('day', 55);
  const night = await look('night', 150);
  step = 'compare';
  const lum = ([r, g, b]) => 0.3 * r + 0.6 * g + 0.1 * b;
  console.log('window sky by day', day.map(Math.round), 'at night', night.map(Math.round));
  if (!(day[2] > day[0] && lum(day) > 120)) fail('the day window is not a blue sky: ' + day.map(Math.round));
  if (!(lum(night) < lum(day) * 0.5)) fail('the night window is not dark: ' + night.map(Math.round));
  if (errors.length) fail('page errors: ' + errors.join(' | '));
  ok = true;
} catch (e) {
  console.error(`FAILED at "${step}": ${e.message}`);
} finally {
  await browser.close();
}
console.log(ok ? 'home view OK' : 'home view FAILED');
process.exit(ok ? 0 : 1);
