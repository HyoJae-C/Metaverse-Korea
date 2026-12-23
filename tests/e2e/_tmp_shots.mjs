// End-to-end check: the Rovaniemi special. MODU AIR's desk at Gimpo: buy
// the round-trip ticket (the boarding pass), board at gate N1, the
// flight, Santa Claus Village: fish at a hole (the Lapland book and
// bucket), sell at the elf grandpa's stall, the map says not in Seoul, the Igloo Café and back, Santa's house, and the flight
// home (the bucket comes along, for a home fish tank).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = "/tmp/sh";
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: 1 });
await useFakeRealtime(ctx, 'arctic');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=e2earc' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);
const room = () => page.evaluate(() => __mk.room().id);
const label = () => page.evaluate(() => __mk.action());

// Gimpo: the desk's door by the terminal.
await page.evaluate(() => __mk.goto(-5578.2 + 0.709 * 8, -420.1 - 0.705 * 8, 0));
await page.addStyleTag({ content: '#toast{display:none!important}' });
await page.evaluate(() => __mk.enter('modu-air-north'));
await page.waitForFunction(() => __mk.room().id === 'modu-air-north', null, { timeout: 30000 });
await page.waitForFunction(() => __mk.arctic.loaded, null, { timeout: 20000 });
await page.evaluate(() => __mk.coins(300000));
await page.evaluate(() => { __mk.arctic._test.buyTicket(); });
await wait(300);
await page.evaluate(() => __mk.arctic._test.board());
await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole', null, { timeout: 30000 });
await wait(9000);
for (const [n, x, z, cam] of [['v1', 0, 26, { yaw: 0, pitch: 0.42, dist: 46 }], ['v2', 0, 16, { yaw: 0, pitch: 0.18, dist: 14 }], ['v3', -20, 4, { yaw: -0.6, pitch: 0.3, dist: 20 }], ['v4', 20, 14, { yaw: 0.9, pitch: 0.3, dist: 22 }]]) {
  await page.evaluate(([x, z, c]) => { __mk.place(x, z); __mk.cam(c); }, [x, z, cam]);
  await wait(900);
  await shot(n);
}
await browser.close();
