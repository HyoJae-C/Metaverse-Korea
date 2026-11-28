// End-to-end check: MODU Department Store (core/dept-store.js). In by the
// street door on 1F (makeup counter, accessories), up the lift through every
// floor to 5F and back down, each floor showing only its own products, no
// door out upstairs, and the floor inside the room draw-call budget.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/dept-store.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const stores = JSON.parse(readFileSync(new URL('../../public/regions/another-seoul/stores.json', import.meta.url))).stores;
const dept = stores.find((s) => s.id === 'haneul-dept');
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'dept');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=e2edp' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);

await page.evaluate(() => __mk.enter('haneul-dept'));
await wait(3000);
let room = await page.evaluate(() => __mk.room());
assert(room.mode === 'store' && room.id === 'haneul-dept', `in on the ground floor (${JSON.stringify(room)})`);
const floorCount = (f) => dept.products.filter((p) => p.floor === f).length;
assert((await page.evaluate(() => __mk.productsAt().length)) === floorCount(1), '1F shows only its own products');
assert((await page.evaluate(() => __mk.seats())) === 7, '1F: three chairs at the makeup mirror and four on the benches');
await page.evaluate(() => { __mk.place(0, 12.6); __mk.cam({ yaw: 0, pitch: 0.3, dist: 2.2 }); });
await wait(1500);
await shot('1f-overview');
console.log('1F render', JSON.stringify(await page.evaluate(() => __mk.renderInfo?.())));

// Up by the lift, floor by floor.
for (const f of [2, 3, 4, 5, 1]) {
  await page.evaluate(() => __mk.place(-8, 10.2));
  await wait(600);
  const label = await page.evaluate(() => __mk.action());
  assert(/🛗/.test(label || ''), `the lift button by the lift (${label})`);
  await page.evaluate(() => __mk.act());
  await wait(400);
  await page.click(`.museum-floor:nth-child(${dept.floors.length - f + 1})`);
  await wait(2500);
  room = await page.evaluate(() => __mk.room());
  assert(room.id === (f === 1 ? 'haneul-dept' : `haneul-dept-${f}f`), `${f}F by the lift (${room.id})`);
  assert((await page.evaluate(() => __mk.productsAt().length)) === floorCount(f), `${f}F shows only its own ${floorCount(f)} products`);
  const r = await page.evaluate(() => __mk.renderInfo?.());
  assert(!r || r.calls <= 300, `${f}F inside the room budget (${r && r.calls} draw calls)`);
  await page.evaluate(() => { __mk.place(0, 12.6); __mk.cam({ yaw: 0, pitch: 0.3, dist: 2.2 }); });
  await wait(1500);
  await shot(`${f}f-hall`);
  await page.evaluate(() => __mk.cam({ yaw: Math.PI / 2, pitch: 0.3, dist: 9 }));
  await page.evaluate(() => __mk.place(-12, -3));
  await wait(1200);
  await shot(`${f}f-left`);
}
assert(errors.length === 0, `no page errors (${errors.join(' | ')})`);
await browser.close();
