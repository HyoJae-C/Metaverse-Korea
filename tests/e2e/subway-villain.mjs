// The subway villains (not in CI; Yozi 2026-12-01: "a villain in the subway
// now and then"): each of the four rides along when forced, says its lines,
// and goes quiet when you ask (🤫), with the passengers clapping.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/subway-villain.mjs http://localhost:4173/ [shots dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3];
const errors = [];
let failed = 0;
const assert = (ok, msg) => { console.log(`${ok ? 'ok' : 'FAIL'} ${msg}`); if (!ok) failed++; };
const browser = await chromium.launch({ executablePath: process.env.E2E_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + '?debug&weather=clear&room=e2evil' + Math.random().toString(36).slice(2, 6));
await page.click('#next-btn'); await page.fill('#nickname', 'Shusher');
await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
await page.waitForSelector('#hud:not([hidden])', { timeout: 120000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.evaluate(() => {
  const [x, z, ry] = __mk.subway().exits[0];
  __mk.goto(x + 1.2 * Math.sin(ry), z + 1.2 * Math.cos(ry), ry);
});
await page.waitForFunction(() => __mk.subway().mode === 'store' && __mk.subwayStairs(), null, { timeout: 60000 });
for (const kind of (process.env.KINDS || 'spread,phone,music,drunk').split(',')) {
  await page.evaluate((k) => __mk.forceVillain(k), kind);
  await page.waitForFunction(() => __mk.doorsOpen(0) > 2.5, null, { timeout: 30000, polling: 100 });
  await page.evaluate(() => __mk.board(0));
  await page.waitForFunction(() => __mk.villain(), null, { timeout: 15000 });
  await page.evaluate(() => { __mk.pickStop(__mk.metro().from + 3); document.getElementById('train-panel').hidden = true; });
  await page.waitForTimeout(4000); // (a line or two)
  const v = await page.evaluate(() => __mk.villain());
  assert(v.kind === kind && !v.quiet, `${kind}: rides along, loud`);
  if (S) { // close up: stand 2.4 m down the aisle from them, the camera behind you
    for (const [k, yaw] of [Math.PI / 2, -Math.PI / 2].entries()) {
      await page.evaluate(({ x, yaw: y }) => { __mk.goto(x - Math.sign(Math.sin(y)) * 2.4, 0, 0); __mk.cam({ yaw: y, pitch: 0.25, dist: 3 }); }, { ...v, yaw });
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${S}/villain-${kind}-${k}.png` });
    }
  }
  await page.evaluate(({ x, z }) => __mk.goto(x + (x > 0 ? -1 : 1), z > 0 ? z - 0.9 : z + 0.9, 0), v);
  await page.waitForFunction(() => __mk.action()?.includes('🤫'), null, { timeout: 5000 }).catch(() => {});
  assert((await page.evaluate(() => __mk.action())) ?.includes('🤫'), `${kind}: the 🤫 button next to them`);
  await page.evaluate(() => __mk.pick(0)); // (beside a seat: 🤫 first, then sit down)
  await page.waitForTimeout(2600);
  assert(await page.evaluate(() => __mk.villain()?.quiet), `${kind}: quiet after asking`);
  if (S) await page.screenshot({ path: `${S}/villain-${kind}-quiet.png` });
  await page.waitForFunction(() => __mk.metro() == null, null, { timeout: 30000 });
  assert(await page.evaluate(() => __mk.villain() == null), `${kind}: gone when you get off`);
}
assert(errors.length === 0, 'no page errors ' + errors.join(' | '));
await browser.close();
process.exit(failed ? 1 : 0);
