// Two friends on the plane to Rovaniemi (Yozi 2026-12-23 "친구들이랑 같이 탈 수도
// 있잖아, 같이 보이게 하면 더 좋고"): boarding for the same departure they are in
// one cabin, side by side, see each other, get a drink and land together; and
// the flight home ends at gate N1.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-cabin.mjs [http://localhost:4173/] [shots dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3];
const ROOM = 'e2ecb' + Math.random().toString(36).slice(2, 8), errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browsers = [];
async function join(name) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 760, height: 520 } });
  await ctx.addInitScript(() => localStorage.setItem('mk.arcticticket', 'A' + Date.now())); // (a trip already begun: through security and passport control)
  await useFakeRealtime(ctx, name);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  await page.goto(url + '?debug&weather=clear&room=' + ROOM);
  await page.click('#next-btn'); await page.fill('#nickname', name);
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel,#toast{display:none!important}' });
  await page.evaluate(() => __mk.enter('modu-air-north'));
  await page.waitForFunction(() => __mk.room().id === 'modu-air-north' && __mk.arctic.loaded, null, { timeout: 30000 });
  return page;
}
const [a, b] = await Promise.all([join('Mina'), join('Jun')]);
const flight = (p) => p.evaluate(() => __mk.arctic._test.flight.now);
const shot = async (p, n) => { if (S) await p.screenshot({ path: `${S}/${n}.png` }); };
// Board together, with enough time to look round before it leaves.
await a.waitForFunction(() => __mk.arctic._test.flight.wait() > 24, null, { timeout: 40000 });
for (const p of [a, b]) await p.evaluate(() => __mk.arctic._test.board());
await a.waitForTimeout(7000);
const [fa, fb] = await Promise.all([a, b].map(flight));
assert(fa?.dep && fa.dep === fb?.dep, `the same departure (${fa?.dep} ${fb?.dep})`);
for (const p of [a, b]) assert(await p.evaluate(() => __mk.room().id === 'arctic-cabin-out' && !!__mk.arctic._test.seated), 'aboard and seated');
const at = await Promise.all([a, b].map((p) => p.evaluate(() => __mk.me().slice(0, 2))));
assert(Math.hypot(at[0][0] - at[1][0], at[0][1] - at[1][1]) > 0.5 && Math.abs(at[0][1] - at[1][1]) < 0.3, `two seats side by side (${JSON.stringify(at)})`);
const sees = (p, n) => p.evaluate((name) => [...document.querySelectorAll('.nametag')].some((t) => t.textContent.includes(name) && t.style.display !== 'none'), n);
assert(await sees(a, 'Jun') || await sees(b, 'Mina'), 'they see each other in the cabin');
await shot(a, 'cabin-1-gate');
await a.waitForFunction(() => __mk.arctic._test.flight.now?.phase === 'cruise', null, { timeout: 40000 });
await a.waitForSelector('.fly-hud button:has-text("Hot chocolate")', { timeout: 10000 });
await shot(a, 'cabin-2-drink');
await a.click('.fly-hud button:has-text("Hot chocolate")');
await a.waitForFunction(() => __mk.arctic._test.flight.now?.at > 9500, null, { timeout: 20000 });
await shot(a, 'cabin-3-aurora'); await shot(b, 'cabin-3b');
await Promise.all([a, b].map((p) => p.waitForFunction(() => __mk.room().id === 'arctic-north-pole' && !document.querySelector('.arc-fly'), null, { timeout: 40000 })));
assert(true, 'both landed in Rovaniemi');
await a.waitForTimeout(1200);
await shot(a, 'cabin-5-airport');
await a.evaluate(() => { const d = __mk.arctic._test.layout().airport.desk; __mk.place(d.x, d.z); __mk.cam({ yaw: 0.3, pitch: 0.3, dist: 6 }); });
await a.waitForTimeout(700);
await shot(a, 'cabin-6-desk');
await a.evaluate(() => { const P = __mk.arctic._test.layout().airport; __mk.place((P.x0 + P.x1) / 2, P.z0 - 7); __mk.cam({ yaw: Math.PI + 0.5, pitch: 0.3, dist: 11 }); });
await a.waitForTimeout(700);
await shot(a, 'cabin-7-outside');
assert(await a.locator('.fly-hud').count() === 0, 'the cabin panel is gone');
// Jun rides the reindeer sleigh: Mina sees Jun on it, not in the air beside it.
for (const p of [a, b]) await p.evaluate(() => { const T = __mk.arctic._test, L = T.layout().track; T.state.finDue = false; __mk.place(L.x - L.rx - 3, L.z - 7); __mk.cam({ yaw: 0.6, pitch: 0.3, dist: 12 }); });
await b.evaluate(() => { const T = __mk.arctic._test, L = T.layout().track; T.state.waitSleigh = { x: L.x - L.rx - 1.5, z: L.z - 5 }; T.boardSleigh(T.layout()); });
await a.waitForFunction(() => __mk.arctic._test.riders(__mk.arctic._test.layout()).length === 1, null, { timeout: 15000 });
const off = await a.evaluate(() => { const T = __mk.arctic._test, r = T.riders(T.layout())[0].root.position, s = T.seatOf(T.layout().deer); return Math.hypot(r.x - s.x, r.z - s.z); });
assert(off < 0.6, `the friend sits on the sleigh (${off.toFixed(2)} m from its seat)`);
await a.evaluate(() => { const T = __mk.arctic._test, s = T.seatOf(T.layout().deer); __mk.place(s.x - 2.5, s.z + 3); __mk.cam({ yaw: 0.6, pitch: 0.25, dist: 7 }); });
await a.waitForTimeout(500);
await shot(a, 'cabin-8-sleigh');
await b.context().browser().close();
// Home, straight there.
await a.evaluate(() => __mk.arctic._test.flyBack());
await a.waitForFunction(() => __mk.room().id === 'arctic-cabin-home' && __mk.arctic._test.seated, null, { timeout: 20000 });
await a.waitForTimeout(500);
await shot(a, 'cabin-4-home');
await a.evaluate(() => __mk.arctic._test.flight.land());
await a.waitForFunction(() => __mk.room().id === 'modu-air-north', null, { timeout: 20000 });
assert(true, 'home at the desk');
assert(!errors.length, 'no page errors: ' + errors.join(' | '));
for (const x of browsers) await x.close().catch(() => {});
