// Closing time, 31 December 20:00 KST (Yozi 2026-12-25): someone in Rovaniemi
// is told, flies home and gets off at the desk, though the desk takes nobody
// new; and a dressed club goes back to its own look and songs while you are in it.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-closing.mjs [http://localhost:4173/]
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://localhost:4173/', errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function join() {
  const page = await (await browser.newContext({ viewport: { width: 480, height: 320 } })).newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { // the evening of the 31st, an hour before closing
    const real = Date.now.bind(Date);
    window.__shift = Date.parse('2026-12-31T19:00:00+09:00') - real();
    Date.now = () => real() + window.__shift;
    localStorage.setItem('mk.arcticticket', 'A' + Date.now());
  });
  await page.goto(url + '?debug&weather=clear&room=e2ecl' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn'); await page.fill('#nickname', 'Mina');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const close = (page) => page.evaluate(() => { window.__shift += 3600e3; });
async function finland() {
  const page = await join(), room = (id) => page.waitForFunction((r) => __mk.room().id === r, id, { timeout: 40000 });
  await page.evaluate(() => __mk.enter('modu-air-north'));
  await page.waitForFunction(() => __mk.room().id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
  await page.evaluate(() => __mk.arctic._test.board());
  await room('arctic-cabin-out');
  await page.waitForTimeout(1500);
  await page.evaluate(() => __mk.arctic._test.flight.land());
  await room('arctic-north-pole');
  await page.evaluate(() => { __mk.arctic._test.state.finDue = false; });
  await close(page);
  await page.waitForFunction(() => __mk.arctic._test.state.endSaid && __mk.arctic._test.state.panel, null, { timeout: 20000 });
  assert(true, 'told that it has ended, with the flight home');
  await page.evaluate(() => __mk.arctic._test.flyBack());
  await room('arctic-cabin-home');
  await page.waitForTimeout(1500);
  await page.evaluate(() => __mk.arctic._test.flight.land());
  await room('modu-air-north');
  assert(true, 'home, off the plane at the desk');
  await page.waitForTimeout(1500);
  await page.evaluate(() => __mk.leave());
  await page.waitForFunction(() => !__mk.room()?.id, null, { timeout: 10000 }).catch(() => {});
  await page.evaluate(() => __mk.enter('modu-air-north'));
  await page.waitForTimeout(1500);
  assert(await page.evaluate(() => __mk.room()?.id !== 'modu-air-north'), 'the desk is closed to anyone new');
}
async function club() {
  const page = await join(), led = () => page.evaluate(() => !!__mk.clubXmas?.());
  await page.evaluate(() => __mk.enter('club-orbit'));
  await page.waitForFunction(() => __mk.clubXmas(), null, { timeout: 30000 });
  assert(await led(), 'the club is dressed at 19:00');
  await page.waitForFunction(() => /Mix\)$/.test(__mk.clubSong() || ''), null, { timeout: 15000 });
  assert(true, 'and plays a carol remix: ' + await page.evaluate(() => __mk.clubSong()));
  await close(page);
  await page.waitForFunction(() => __mk.clubSong() && !/Mix\)$/.test(__mk.clubSong()), null, { timeout: 30000 });
  assert(true, 'then its own songs: ' + await page.evaluate(() => __mk.clubSong()));
  await page.waitForFunction(() => !__mk.clubXmas(), null, { timeout: 30000 });
  assert(!(await led()), 'and its own again after 20:00');
}
await Promise.all([finland(), club()].map((p) => p.catch((e) => assert(false, e.message.split('\n')[0]))));
assert(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
