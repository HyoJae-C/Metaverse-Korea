// End-to-end check: Seoul Botanic Park. In by the garden's station gate,
// through its door into the greenhouse, a pot plant bought for your home, back
// out to the garden and off by the lake gate; the greenhouse's own street
// door; snow in the garden and none under the glass.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/botanic.mjs http://localhost:4173/ [screenshot dir]   (DAY=1: daytime pictures)
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const R = new URL('../../public/regions/another-seoul/', import.meta.url);
const read = (f) => JSON.parse(readFileSync(new URL(f, R)));
const [ox, oz] = read('region.json').districts.find((d) => d.id === 'magok').offset;
const l = read('districts/magok.json').landmarks.find((q) => q.type === 'botanic');
const gx = l.real[0] + ox, gz = l.real[1] + oz;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'botanic');
if (process.env.DAY) await ctx.addInitScript(() => {
  const CYC = 240 * 60000, O = 7 * 3600000, now = Date.now(), off = Math.floor((now - O) / CYC) * CYC + O + 115 * 60000 - now, RD = Date;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
  window.Date = FD;
});
// Today's first mission is "visit the greenhouse": going in from the garden must count.
await ctx.addInitScript(() => {
  const d = new Date(), p = (n) => String(n).padStart(2, '0'), day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  if (!localStorage.getItem('mk.daily')) localStorage.setItem('mk.daily', JSON.stringify({ day, missions: [{ type: 'visit', target: 'seoul-botanic-greenhouse', need: 1, id: 'visit:seoul-botanic-greenhouse', n: 0 }], bonus: false, streak: 1, last: day, total: 0 }));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=e2ebot' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);
const label = () => page.evaluate(() => document.getElementById('action-btn')?.textContent || '');

// Outside, at the garden's station gate: the lid, and a button to go in.
const { GATES, GLASS_DOOR, inLid } = await import('../../src/core/botanic-lid.js');
const at = (q) => [q[0] + ox, q[1] + oz], here = () => page.evaluate(() => { const q = __mk.outside(); return [q.x, q.z]; });
const act = async (text) => { await page.waitForFunction((t) => (document.getElementById('action-btn')?.textContent || '').includes(t), text, { timeout: 10000 }); await page.click('#action-btn'); };
const room = (id) => page.waitForFunction((k) => (k ? __mk.room().id === k : __mk.room().mode === 'street'), id, { timeout: 30000 });
const station = GATES[1], lake = GATES[2];
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), at(station.ring));
await page.waitForFunction(() => !!__mk.botanic?.group, null, { timeout: 30000 });
assert(true, 'the park loaded near');
await page.evaluate((yaw) => __mk.cam({ yaw, pitch: 0.25, dist: 8 }), station.ry);
await wait(2500);
await shot('1-station-gate');
const outside = await page.evaluate(() => __mk.renderInfo());
console.log('outside render', JSON.stringify(outside));
assert(outside.frameTris < 130000 && outside.calls < 200, 'the street by the gate stays light');
// The lid is solid: walking at the hedge beside the gate stops at it.
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), at([-88, 30]));
await page.evaluate((ry) => { __mk.cam({ yaw: ry + Math.PI, pitch: 0.3, dist: 8 }); __mk.face(ry); }, Math.PI / 2);
await wait(500);
await page.keyboard.down('w'); await wait(4000); await page.keyboard.up('w');
const wall = await here();
assert(!inLid(wall[0] - ox, wall[1] - oz), `the hedge stops me (${wall.map((v) => v.toFixed(1))})`);

// In by the station gate, across the garden, into the greenhouse.
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), at(station.ring));
await act('🚪');
await room('seoul-botanic-garden');
await wait(2500);
await shot('2-garden');
const inside = { r: await page.evaluate(() => __mk.renderInfo()) };
console.log('garden render', JSON.stringify(inside.r));
assert(inside.r.frameTris < 150000 && inside.r.calls < 300, 'the garden is inside the room budget');
await page.evaluate(() => { __mk.goto(0, -28.5, 0); });
await act('🌴');
await room('seoul-botanic-greenhouse');
await wait(2500);
await shot('3-greenhouse');
const glass = await page.evaluate(() => __mk.renderInfo());
console.log('greenhouse render', JSON.stringify(glass));
assert(glass.frameTris < 150000 && glass.calls < 300, 'and so is the greenhouse');
const visit = await page.evaluate(() => __mk.missions().find((m) => m.target === 'seoul-botanic-greenhouse'));
assert(visit && visit.n === 1, `going in counts as the visit for a daily mission (${JSON.stringify(visit)})`);

// A pot plant: look, buy, and it is in the bag.
await page.evaluate(() => __mk.product(0));
await page.waitForSelector('#product-panel:not([hidden])', { timeout: 10000 });
await wait(600);
await shot('4-buy-sheet');
const buy = await page.evaluate(() => [...document.querySelectorAll('#product-panel button')].filter((b) => !b.hidden && b.offsetParent && /18,000/.test(b.textContent)).map((b) => b.id)[0]);
await page.click('#' + buy);
await page.click('.spend-ask:not([hidden]) .primary', { timeout: 5000 }).catch(() => {});
await page.waitForFunction(() => __mk.owns('plant-monstera'), null, { timeout: 8000 }).catch(() => {});
assert(await page.evaluate(() => __mk.owns('plant-monstera')), 'bought the monstera: it is in the bag');
if (!(await page.isHidden('#product-panel'))) await page.keyboard.press('Escape');

// Back to the garden by the same door, and out by the lake gate.
await page.evaluate(() => __mk.goto(0, 21, 0));
await act('🌷');
await room('seoul-botanic-garden');
assert(true, 'back in the garden');
await page.evaluate(() => __mk.goto(-49, -28.4, 0));
await act('🚪');
await room(null);
await wait(800);
const left = await here();
assert(Math.hypot(left[0] - ox - lake.ring[0], left[1] - oz - lake.ring[1]) < 4, `out at the lake gate, not where I came in (${left.map((v) => v.toFixed(1))})`);

// The greenhouse's own door on the street: in, and out to the street again.
const own = [gx + Math.cos(GLASS_DOOR.a) * GLASS_DOOR.ring, gz + Math.sin(GLASS_DOOR.a) * GLASS_DOOR.ring];
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), own);
await page.evaluate((yaw) => __mk.cam({ yaw, pitch: 0.25, dist: 9 }), Math.PI / 2 - GLASS_DOOR.a);
await wait(1500);
await shot('5-greenhouse-door');
await act('🚪');
await room('seoul-botanic-greenhouse');
await wait(800);
await shot('5b-greenhouse-from-street');
// (from there the garden is one door away, and the greenhouse's street door is still there)
await page.evaluate(() => __mk.goto(0, 17, 0));
await page.evaluate(() => __mk.cam({ yaw: Math.PI, pitch: 0.2, dist: 7 }));
await wait(600);
await shot('5c-garden-door');
await page.evaluate(() => __mk.goto(0, 21, 0));
await act('🌷');
await room('seoul-botanic-garden');
assert(true, 'in by the street door, on into the garden');
await wait(500);
await act('🌴');
await room('seoul-botanic-greenhouse');
await page.evaluate(() => __mk.goto(21, 1.3, 0));
await act('🚪');
await room(null);
const again = await here();
assert(Math.hypot(again[0] - own[0], again[1] - own[1]) < 4, 'and out by it');

// Snow on the street: it lies in the garden too, and not under the glass.
await page.evaluate(() => __mk.snow(1));
await page.evaluate(() => __mk.enter('seoul-botanic-garden'));
await room('seoul-botanic-garden');
await wait(2500);
await shot('6-garden-snow');
assert(await page.evaluate(() => __mk.snow()) === 1, 'snow in the garden');
await page.evaluate(() => __mk.enter('seoul-botanic-greenhouse'));
await room('seoul-botanic-greenhouse');
await wait(1500);
assert(await page.evaluate(() => __mk.snow()) === 0, 'no snow under the glass');
await page.evaluate(() => { __mk.snow(0); __mk.leave(); });
await room(null);
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));

// The streams: no walking through the water (only where a path crosses).
{
  const mgd = read('districts/magok.json');
  const st = mgd.blockers.filter((b) => b.stream).sort((a, b) => b.p.length - a.p.length)[0];
  const inP = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; };
  // a spot in the water, and a dry spot 4 m from it
  let wet = null, dry = null;
  for (let i = 0; i < st.p.length && !dry; i++) {
    const a = st.p[i], b = st.p[(i + Math.floor(st.p.length / 2)) % st.p.length], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!inP(m[0], m[1], st.p)) continue;
    for (let t = 0; t < 12 && !dry; t++) { const q = [m[0] + Math.cos(t * 0.52) * 4, m[1] + Math.sin(t * 0.52) * 4]; if (!mgd.blockers.some((k) => inP(q[0], q[1], k.p)) && !mgd.buildings.some((k) => inP(q[0], q[1], k.p))) { wet = m; dry = q; } }
  }
  assert(!!dry, 'found a stream bank to try');
  const [dox, doz] = read('region.json').districts.find((d) => d.id === 'magok').offset;
  await page.evaluate(([x, z]) => __mk.goto(x, z, 0), [dry[0] + dox, dry[1] + doz]);
  const ry = Math.atan2(wet[0] - dry[0], wet[1] - dry[1]);
  await page.evaluate((r) => { __mk.cam({ yaw: r + Math.PI, pitch: 0.35, dist: 9 }); __mk.face(r); }, ry);
  await wait(600);
  await page.keyboard.down('w'); await wait(2500); await page.keyboard.up('w');
  const q = await page.evaluate(() => { const o = __mk.outside(); return [o.x, o.z]; });
  assert(!inP(q[0] - dox, q[1] - doz, st.p), `the stream stops me (${Math.hypot(q[0] - dox - wet[0], q[1] - doz - wet[1]).toFixed(1)} m from the middle of the water)`);
  await shot('16-stream-bank');
}

// The Cactus & Succulent House: a door on the forest school, four pot plants inside.
const cactus = read('stores.json').stores.find((q) => q.id === 'botanic-cactus-house');
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), cactus.at);
await page.evaluate(() => __mk.cam({ yaw: 0.6, pitch: 0.3, dist: 16 }));
await wait(2500);
await shot('13-cactus-house-door');
console.log('door action:', await label());
await page.evaluate(() => __mk.enter('botanic-cactus-house'));
await page.waitForFunction(() => __mk.room().mode !== 'street', null, { timeout: 30000 });
await wait(2500);
await shot('14-cactus-house-inside');
assert(await page.evaluate(() => __mk.room().id === 'botanic-cactus-house'), 'walked into the cactus house');
await page.evaluate(() => __mk.product(3));
await wait(800);
assert(await page.evaluate(() => /Golden barrel/.test(document.body.innerText)), 'the golden barrel cactus is for sale there');
await shot('15-cactus-buy-sheet');
await page.keyboard.press('Escape');
await page.evaluate(() => __mk.leave?.());
await page.waitForFunction(() => __mk.room().mode === 'street', null, { timeout: 30000 }).catch(() => {});

// Magongnaru Station: down exit 3 into the station, and it is on the route map.
const st = read('region.json').subway.stations.find((q) => q.id === 'magongnaru-station'), ex = st.exits[0];
const { outsideOf } = await import('../../src/core/subway.js');
const mouth = outsideOf(ex, 2.5);
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), [mouth.x, mouth.z]);
await page.evaluate((yaw) => __mk.cam({ yaw, pitch: 0.35, dist: 16 }), ex.ry + 0.6);
await wait(1500);
await shot('11-station-exit');
await page.evaluate((ry) => { __mk.cam({ yaw: ry + Math.PI, pitch: 0.3, dist: 8 }); __mk.face(ry); }, Math.atan2(ex.at[0] - mouth.x, ex.at[1] - mouth.z));
await wait(600);
await page.keyboard.down('w');
const went = await page.waitForFunction(() => __mk.room().mode !== 'street', null, { timeout: 15000 }).then(() => true, () => false);
await page.keyboard.up('w');
assert(went, 'walked down exit 3 into Magongnaru Station');
console.log('room:', JSON.stringify(await page.evaluate(() => { const r = __mk.room(); return { mode: r.mode, store: r.store?.id || r.id || null }; })));
await wait(1500);
await shot('12-in-the-station');
assert(errors.length === 0, 'no page errors at the end' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(process.exitCode ? 'FAILED' : 'OK');
