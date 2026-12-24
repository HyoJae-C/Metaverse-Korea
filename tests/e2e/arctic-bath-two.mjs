// Two friends in Rovaniemi: in the sauna together (one throws the water, both
// feel it), one jumps into the ice hole and the other sees it, then they race
// their huskies side by side (Yozi 12-24).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/arctic-bath-two.mjs [http://localhost:4173/] [shots dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3], ROOM = 'e2ebt' + Math.random().toString(36).slice(2, 8), errors = [];
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browsers = [];
async function join(name) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 640, height: 440 } });
  await ctx.addInitScript(() => localStorage.setItem('mk.arcticcircle', String(Date.now()))); // (the certificate shown before: an open window keeps the elk off)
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
  await page.evaluate(() => { __mk.arctic._test.elk.now = () => 0; __mk.arctic._test.game.enterInner(__mk.arctic.ARCTIC_STORE); });
  await page.waitForFunction(() => __mk.room().id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 60000 });
  return page;
}
const [a, b] = await Promise.all([join('Mina'), join('Jun')]);
const shot = (p, n) => S && p.screenshot({ path: `${S}/two-${n}.jpg`, type: 'jpeg', quality: 88 });
const peer = (p) => p.evaluate(() => { const o = __mk.arctic._test.game.peopleHere()[0]; return o && { sa: o.st.sa, ac: o.st.ac, y: +o.root.position.y.toFixed(2), hk: o.st.hk, x: +o.x.toFixed(1), z: +o.z.toFixed(1) }; });
const enter = (p) => p.evaluate(() => __mk.arctic._test.game.enterInner(__mk.arctic.VILLAGE_ROOMS.sauna));
// ---- the sauna ----
await Promise.all([a, b].map(async (p, i) => {
  await enter(p); await p.waitForFunction(() => __mk.arctic._test.room()?.kind === 'sauna', null, { timeout: 30000 }); await p.waitForTimeout(800);
  await p.evaluate((i) => { const g = __mk.arctic._test.game; g.sitDown(g.interior.seats.filter((s) => s.sauna2 === 'upper')[1 + i]); __mk.cam({ yaw: 0.35, pitch: 0.2, dist: 4.4 }); }, i);
}));
await b.waitForFunction(() => __mk.arctic._test.game.peopleHere()[0]?.st.sa, null, { timeout: 30000 });
assert(await a.evaluate(() => __mk.arctic._test.game.worn().model.startsWith('swim-towel') && !__mk.arctic._test.game.look().model.startsWith('swim-')), 'in a towel, the own clothes kept');
await b.waitForTimeout(1200);
const before = await b.evaluate(() => { window.__heat = []; const s = __mk.arctic._test.bath._S; let was = s.heat; setInterval(() => { window.__heat.push(s.heat - was); was = s.heat; }, 30); return s.heat; });
await a.click('.ba-btns .ladle');
await b.waitForFunction(() => Math.max(...window.__heat) > 9, null, { timeout: 15000 }).catch(() => {});
await b.waitForTimeout(500); await shot(b, 'sauna');
assert(await b.evaluate(() => Math.max(...window.__heat)) > 9, `Mina's ladle warms Jun too (from ${before.toFixed(1)})`);
await a.evaluate(() => { __mk.arctic._test.bath._S.heat = 50; }); await a.click('.ba-btns .whisk');
const beat = await b.waitForFunction(() => { const o = __mk.arctic._test.game.peopleHere()[0]; return o?.st.ac === 'vihta' && o.root.getObjectByName('vihta')?.visible; }, null, { timeout: 15000 }).then(() => true, () => false);
assert(beat, 'Jun sees Mina with the birch whisk');
await a.waitForTimeout(900); await shot(b, 'whisk1'); await a.waitForTimeout(700); await shot(b, 'whisk2'); await shot(a, 'whisk-me');
await a.waitForFunction(() => !__mk.arctic._test.bath._S.whisk, null, { timeout: 30000 });
assert(await a.evaluate(() => __mk.arctic._test.bath._S.heat > 60 && !__mk.arctic._test.game.seated.own), 'warmer for it, and sitting as before');
await a.waitForTimeout(600); assert(await b.evaluate(() => !__mk.arctic._test.game.peopleHere()[0].root.getObjectByName('vihta').visible), 'the whisk is put away');
// ---- the ice hole ----
await a.evaluate(() => { const t = __mk.arctic._test; t.game.standUp(); t.bath._S.heat = 100; t.game.backToPark(); });
await b.evaluate(() => { const t = __mk.arctic._test; t.game.standUp(); t.game.backToPark(); });
await Promise.all([a, b].map((p) => p.waitForFunction(() => __mk.room().id === 'arctic-north-pole' && __mk.arctic._test.layout(), null, { timeout: 60000 })));
await b.evaluate(() => { __mk.place(-42.4, -5.6); __mk.cam({ yaw: 0.6, pitch: 0.35, dist: 6 }); });
await a.evaluate(() => { __mk.place(-45.8, -5.6); });
await a.waitForTimeout(800);
assert(await a.evaluate(() => __mk.arctic._test.bath._S.heat > 60), 'still hot outside');
await b.evaluate(() => { window.__air = []; const f = () => { const o = __mk.arctic._test.game.peopleHere()[0]; if (o?.st.ac === 'dive') window.__air.push(+o.root.position.y.toFixed(2)); requestAnimationFrame(f); }; f(); });
await a.evaluate(() => __mk.arctic._test.bath._jump());
await b.waitForFunction(() => { const o = __mk.arctic._test.game.peopleHere()[0]; return o?.st.ac === 'dip' && o.root.position.y < -0.3; }, null, { timeout: 20000 }).catch(() => {});
await b.waitForTimeout(500); await shot(b, 'avanto');
let q = await peer(b);
assert(q?.ac === 'dip' && q.y < -0.3 && /,1$/.test(q.sa), `Jun sees Mina in the water (${JSON.stringify(q)})`);
const air = await b.evaluate(() => window.__air);
assert(Math.max(...air) > 0.7, `and saw the whole jump (${air.join(' ')})`);
await a.click('.ba-btns .out');
await b.waitForFunction(() => { const o = __mk.arctic._test.game.peopleHere()[0]; return o && o.root.position.y > -0.05 && !/,1$/.test(o.st.sa || ''); }, null, { timeout: 15000 }).catch(() => {});
q = await peer(b);
assert(q && q.y > -0.05 && q.ac !== 'dip', `and climb out (${JSON.stringify(q)})`);
await a.evaluate(() => __mk.place(-10, 20)); await a.waitForTimeout(500);
assert(await a.evaluate(() => !__mk.arctic._test.game.worn().model?.startsWith('swim-') && !document.body.classList.contains('ba-in')), 'dressed again away from the shore');
// ---- the huskies ----
await Promise.all([a, b].map((p) => p.evaluate(() => { __mk.place(69, 4); __mk.arctic._test.husky._getOn(); })));
await Promise.all([a, b].map((p) => p.waitForFunction(() => __mk.arctic._test.husky._R?.phase === 'run', null, { timeout: 45000 }).catch(async () => console.log('FAIL no start', await p.evaluate(() => { const t = __mk.arctic._test, R = t.husky._R; return JSON.stringify({ R: R && [R.phase, R.go - Date.now()], seated: t.game.seated, at: t.game.me.root.position }); })))));
await b.waitForTimeout(2500); await shot(b, 'race');
q = await peer(b);
assert(q?.hk && await b.evaluate((x) => { const R = __mk.arctic._test.husky._R; return Number(x.split(',')[0]) * 1000 === R.go; }, q.hk), `in the same race (${JSON.stringify(q)})`);
assert(!errors.length, `no page errors ${errors.join(' | ')}`);
await Promise.all(browsers.map((x) => x.close()));
