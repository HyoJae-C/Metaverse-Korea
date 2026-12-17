// End-to-end check: Modu Archery Range below Inwangsan. At a lane on the
// shooting line the 🏹 button opens the desk; a paid round puts you on the
// line; a short pull is only let down; a full draw aimed at the target and
// let go flies an arrow; five arrows end the round on the result card.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/archery.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const PHONE = process.env.PHONE === '1';
const [W, H] = PHONE ? [390, 844] : [1000, 700];
const page = await (await browser.newContext({ viewport: { width: 1000, height: 700 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
const mk = (f, ...x) => page.evaluate(([f, x]) => window.__mk[f](...x), [f, x]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const label = async () => [await mk('action'), ...((await mk('choices')) || [])].join('|');
const until = async (f, ms = 15000, what = '') => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await f()) return; await wait(100); } throw new Error('timed out ' + what + ' ' + await label()); };
const shot = async (name) => { if (shotDir) await page.screenshot({ path: `${shotDir}/${name}.png` }); };
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Archer');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (PHONE) await page.setViewportSize({ width: W, height: H }); // (a phone's shape)
  const { spot } = await mk('archery');
  if (!spot) throw new Error('no archery landmark');
  // Walking up the path: the range from behind the line.
  await mk('place', spot.x + 1, spot.z + 14); await mk('face', 0);
  await wait(3000);
  await shot('archery-walk-up');
  await mk('place', spot.x, spot.z + 0.6); await mk('face', 0);
  await until(async () => (await label()).includes('🏹'), 20000, 'archery button');
  const ch = await mk('choices');
  if (ch) await mk('pick', ch.findIndex((c) => c.includes('🏹'))); else await mk('act');
  await page.waitForSelector('.arch-panel:not([hidden])', { timeout: 5000 });
  await shot('archery-desk');
  await page.click('.arch-panel .primary');
  await page.click('.spend-ask .primary', { timeout: 5000 }); // the game's own "spend ₩2,000?"
  await until(async () => (await mk('archery')).playing, 5000, 'round started');
  await wait(800);
  await shot('archery-rest');
  console.log('bottom:', await page.evaluate(() => { return document.elementsFromPoint(innerWidth / 2, innerHeight - 27).map((e) => e.tagName + '#' + e.id + '.' + e.className).join(' | '); }));
  // A short pull: let down, not shot.
  await page.mouse.move(W / 2, H / 2); await page.mouse.down(); await page.mouse.move(W / 2, H / 2 + 40, { steps: 4 }); await page.mouse.up();
  await wait(300);
  for (let n = 0; n < 5; n++) {
    await until(async () => (await mk('archery')).phase === 'rest', 9000, 'next arrow');
    await page.mouse.move(W / 2, 200); await page.mouse.down();
    await page.mouse.move(W / 2, 200 + H * 0.19, { steps: 8 }); // full draw
    await wait(200);
    // raise the tip onto the target (it starts 0.03 rad low), a bit into the wind
    await page.mouse.move(W / 2, 200 + H * 0.19 - 0.03 / ((9 * Math.PI) / 180 / H), { steps: 10 });
    await wait(700);
    if (n === 0) await shot('archery-full-draw');
    await page.mouse.up();
    await wait(1200);
    if (n === 0) await shot('archery-flight');
    await wait(2300);
    if (n === 0) await shot('archery-landed');
  }
  console.log('hits:', JSON.stringify((await mk('archery')).hits));
  await page.waitForSelector('.arch-panel:not([hidden])', { timeout: 8000 });
  console.log('result:', (await page.textContent('.arch-panel')).slice(0, 120));
  await shot('archery-result');
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
} catch (e) {
  console.error(e.message);
  await shot('archery-fail').catch(() => {});
} finally {
  await browser.close();
  console.log(ok ? 'OK' : 'FAILED');
  process.exit(ok ? 0 : 1);
}
