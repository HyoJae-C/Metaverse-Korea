// End-to-end check: the fishing line's code (core/fishing-rig.js) is not
// downloaded until somebody takes out a rod, and then the line is in the water for the
// angler and for a friend beside them.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/lazy-rig.mjs http://localhost:4173/      (SHOTS=dir for pictures)
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/', SHOTS = process.env.SHOTS, room = 'e2e' + Math.random().toString(36).slice(2, 10);
const errors = [];
async function visit(name) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: 640, height: 480 } });
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage(); page.rigs = 0;
  page.on('request', (r) => { if (/fishing-rig-/.test(r.url())) page.rigs++; });
  page.on('pageerror', (e) => errors.push(name + ': ' + e.message));
  await page.goto(url + '?debug&room=' + room);
  await page.click('#next-btn'); await page.fill('#nickname', name);
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.waitForFunction(() => window.__mk);
  return page;
}
const [a, b] = await Promise.all([visit('RodA'), visit('RodB')]);
const park = await a.evaluate(async () => { // (the first Han River park on the map)
  const region = await (await fetch('regions/another-seoul/region.json')).json();
  for (const d of region.districts) {
    const map = await (await fetch('regions/another-seoul/' + d.map)).json(), l = (map.landmarks || []).find((q) => q.type === 'hanpark');
    if (l) return l.store;
  }
  return null;
});
for (const [page, off] of [[a, 0], [b, 1.5]]) {
  await page.evaluate((id) => __mk.enter(id), park);
  const drop = await page.evaluate(() => __mk.pose());
  await page.evaluate(([x, z]) => __mk.place(x, z), [drop[1], drop[2]]);
  await page.waitForFunction((id) => __mk.hanPark()?.id === id, park, { timeout: 20000 });
  await page.waitForFunction(() => __mk.spots()?.length, null, { timeout: 20000 });
  const [x, z] = (await page.evaluate(() => __mk.spots()))[0];
  await page.evaluate(([p, q]) => __mk.place(p, q), [x + off, z]);
}
for (const page of [a, b]) await page.waitForFunction(() => __mk.near() === 1, null, { timeout: 30000 });
for (const page of [a, b]) assert.equal(page.rigs, 0, 'not downloaded by standing at the water');
await a.evaluate(() => {
  const all = __mk.choices?.(), i = (all || []).findIndex((l) => /🎣/.test(l || '') && !/contest/i.test(l));
  if (all && i >= 0) __mk.pick(i); else __mk.act();
});
await a.waitForSelector('.fish-panel:not([hidden])', { timeout: 15000 });
await a.locator('.fish-panel:not([hidden]) button.primary').first().click();
await a.waitForFunction(() => __mk.fishing() !== 'idle', null, { timeout: 5000 });
await a.waitForTimeout(2500);
if (SHOTS) await Promise.all([a.screenshot({ path: SHOTS + '/rig-a.png' }), b.screenshot({ path: SHOTS + '/rig-b.png' })]);
assert.equal(a.rigs, 1, 'taking out the rod brought it'); assert.equal(b.rigs, 1, "the friend's page fetched it for the cast it saw");
assert.deepEqual(errors, []);
console.log('PASS');
process.exit(0);
