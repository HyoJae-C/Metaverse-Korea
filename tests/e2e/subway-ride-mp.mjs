// Two players boarding the same train see each other in the car, with a few
// passengers already riding (not in CI; Yozi 2026-12-01: "can I see my friend
// in the subway train? and put in some other passengers").
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/subway-ride-mp.mjs http://localhost:4173/ [shots dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3];
const ROOM = 'e2esub' + Math.random().toString(36).slice(2, 8);
const browsers = [], errors = [];
let failed = 0;
const assert = (ok, msg) => { console.log(`${ok ? 'ok' : 'FAIL'} ${msg}`); if (!ok) failed++; };
async function join(name) {
  const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + '?debug&weather=clear&room=' + ROOM);
  await page.click('#next-btn'); await page.fill('#nickname', name);
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const [a, b] = await Promise.all([join('Rider'), join('Friend')]);
// Down the first exit's stairs into the hall.
async function intoHall(page) {
  await page.evaluate(() => {
    const [x, z, ry] = __mk.subway().exits[0];
    const c = Math.cos(ry), s = Math.sin(ry), bb = 1.2; // well down the steps
    __mk.goto(x + bb * s, z + bb * c, ry);
  });
  await page.waitForFunction(() => __mk.subway().mode === 'store' && __mk.subwayStairs(), null, { timeout: 60000 });
}
await Promise.all([intoHall(a), intoHall(b)]);
await b.waitForFunction(() => __mk.peers().some((p) => p.name === 'Rider' && p.shown), null, { timeout: 60000 });
// Wait for the up train's doors, then both board it.
await a.waitForFunction(() => __mk.doorsOpen(0) > 2.5, null, { timeout: 30000, polling: 100 });
await Promise.all([a.evaluate(() => __mk.board(0)), b.evaluate(() => __mk.board(0))]);
await b.waitForFunction(() => __mk.metro()?.mode === 'train', null, { timeout: 10000 });
assert(await b.evaluate(() => __mk.trainNpcs()) >= 5, 'passengers already riding in the car');
await a.evaluate(() => __mk.pickStop(2)); await b.evaluate(() => __mk.pickStop(2));
const saw = await b.waitForFunction(() => __mk.peers().some((p) => p.name === 'Rider' && p.shown), null, { timeout: 15000 }).then(() => true, () => false);
assert(saw, 'the friend who boarded the same train is in the car');
if (S) {
  await b.evaluate(() => { document.getElementById('train-panel').hidden = true; });
  await b.evaluate(() => __mk.cam({ yaw: Math.PI / 2, pitch: 0.3, dist: 5 })); // down the car
  await b.waitForTimeout(800);
  await b.screenshot({ path: `${S}/train-friend.png` });
}
assert(errors.length === 0, 'no page errors ' + errors.join(' | '));
for (const br of browsers) await br.close();
process.exit(failed ? 1 : 0);
