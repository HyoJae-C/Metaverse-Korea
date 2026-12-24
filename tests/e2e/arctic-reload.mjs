// A reload in Rovaniemi: back in the village where I stood, with the fish still
// in my bucket (Yozi 12-24 "새로고침하면 김포공항으로 돌아오는거같아"). Gone home: no way back.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-reload.mjs [http://localhost:4173/]
import { chromium } from 'playwright';
const url = (process.argv[2] || 'http://localhost:4173/') + '?debug&weather=clear', errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 640, height: 440 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
async function start(first) {
  await page.goto(url);
  await page.click('#next-btn');
  if (first) await page.fill('#nickname', 'Mina');
  await page.waitForSelector('#start-btn:visible', { timeout: 20000 }).catch(() => {});
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
}
const here = () => page.evaluate(() => { const p = __mk.arctic._test.game.me.root.position; return { id: __mk.room()?.id, x: p.x, z: p.z }; });
await start(true);
await page.evaluate(() => { localStorage.setItem('mk.arcticticket', 'A' + Date.now()); localStorage.setItem('mk.arcticcircle', String(Date.now())); __mk.enter('modu-air-north'); });
await page.waitForFunction(() => __mk.room()?.id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
await page.evaluate(() => { __mk.arctic._test.elk.now = () => 0; __mk.arctic._test.game.enterInner(__mk.arctic.ARCTIC_STORE); });
await page.waitForFunction(() => __mk.room()?.id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 60000 });
await page.evaluate(() => { const d = __mk.arctic._test.layout().clinicDoor; __mk.place(d.x, d.z + 3); });
await page.waitForTimeout(4000);
const was = await here();
// Two fish in the bucket.
await page.evaluate(() => { __mk.arctic.bucket.add('fi-perch'); __mk.arctic.bucket.add('fi-pike'); });
const had = await page.evaluate(() => __mk.arctic.bucket.items.join());
await start(false);
await page.waitForFunction(() => __mk.room()?.id === 'arctic-north-pole', null, { timeout: 60000 }).catch(() => {});
await page.waitForSelector('.arc-return', { state: 'detached', timeout: 20000 });
const now = await here();
assert(now.id === 'arctic-north-pole' && Math.hypot(now.x - was.x, now.z - was.z) < 1.5, `back where I stood (${JSON.stringify([was, now])})`);
assert(had && had === await page.evaluate(() => __mk.arctic.bucket.items.join()), `the bucket is as it was (${had})`);
// Older than half an hour: Seoul as ever.
await page.addInitScript(() => { const h = JSON.parse(localStorage.getItem('mkarctic.here') || 'null'); if (h) localStorage.setItem('mkarctic.here', JSON.stringify({ ...h, t: Date.now() - 31 * 60e3 })); });
await start(false);
await page.waitForTimeout(5000);
assert(await page.evaluate(() => __mk.room()?.id !== 'arctic-north-pole' && !localStorage.getItem('mkarctic.here')), 'too long ago: not taken there');
assert(!errors.length, `no page errors ${errors.join(' | ')}`);
await browser.close();
