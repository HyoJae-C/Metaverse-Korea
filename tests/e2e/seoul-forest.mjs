// End-to-end check: Seoul Forest. In by every one of its six gates and out by
// the next one; every gallery from inside and back; the stamp, a sculpture and
// the picnic lawn; the tandem rental (rent, ride, get off, leave with it, and
// one left open when the page closed); how heavy it is outside and in.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/seoul-forest.mjs http://localhost:4173/ [screenshot dir]   (DAY=1: daytime pictures; PART=gates, park or tandem: only that)
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
import { FOREST_ID, GATES } from '../../src/core/seoul-forest-lid.js';
import { BOOTH, DEER, GALLERIES, STAMP } from '../../src/core/seoul-forest-places.js';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const part = (n) => !process.env.PART || process.env.PART === n;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'forest');
if (process.env.DAY) await ctx.addInitScript(() => {
  const CYC = 240 * 60000, O = 7 * 3600000, now = Date.now(), off = Math.floor((now - O) / CYC) * CYC + O + 115 * 60000 - now, RD = Date;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
  window.Date = FD;
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
page.on('dialog', (d) => d.accept());
const start = async () => {
  await page.click('#next-btn', { timeout: 8000 }).catch(() => {});
  await page.fill('#nickname', 'Tester', { timeout: 8000 }).catch(() => {});
  await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
  await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
};
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=e2eforest' + Math.random().toString(36).slice(2, 8));
await start();
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const here = () => page.evaluate(() => { const q = __mk.outside(); return [q.x, q.z]; });
const pose = () => page.evaluate(() => { const p = __mk.sky().me.root.position; return [p.x, p.y, p.z]; });
const has = (t) => (__mk.choices() || []).some((l) => l.includes(t)) || (document.getElementById('action-btn')?.textContent || '').includes(t);
// (someone strolling past makes the button a list: pick from it)
const act = async (text) => { await page.waitForFunction(has, text, { timeout: 15000 }); if (!await page.evaluate((t) => { const i = (__mk.choices() || []).findIndex((l) => l.includes(t)); if (i >= 0) __mk.pick(i); return i >= 0; }, text)) await page.click('#action-btn'); };
const room = (id) => page.waitForFunction((k) => (k ? __mk.room().id === k : __mk.room().mode === 'street'), id, { timeout: 30000 });
const go = (x, z, yaw = null, dist = 7) => page.evaluate(([a, b, y, d]) => { __mk.goto(a, b, 0); if (y !== null) { __mk.cam({ yaw: y, pitch: 0.24, dist: d }); __mk.face(y + Math.PI); } }, [x, z, yaw, dist]);
const light = async (name, tris, calls) => { await wait(1800); const r = await page.evaluate(() => __mk.renderInfo()); console.log(name, r.frameTris, r.calls); assert(r.frameTris < tris && r.calls < calls, `${name} stays light`); await shot(name); };

// The street by the main gate, then in by each gate and out by the next.
await go(GATES[0].ring[0] + GATES[0].n[0] * 3, GATES[0].ring[1] + GATES[0].n[1] * 3, GATES[0].face, 8);
await page.waitForFunction(() => !!__mk.botanic?.forest, null, { timeout: 30000 });
await light('street-main-gate', 195000, 330); // (real trees behind the gate, not a picture; passers-by come and go)
for (let i = 0; i < GATES.length && part('gates'); i++) {
  const g = GATES[i], out = GATES[(i + 1) % GATES.length];
  await go(...g.ring);
  await act('🚪');
  await room(FOREST_ID);
  await wait(300);
  const p = await pose();
  assert(Math.hypot(p[0] - g.x, p[2] - g.z) < 3, `in by the ${g.id} gate, standing at it (${p[0].toFixed(0)}, ${p[2].toFixed(0)})`);
  if (i === 0) await light('room-main-gate', 165000, 300);
  await go(out.x, out.z);
  await act('🚪');
  await room(null);
  const q = await here();
  assert(Math.hypot(q[0] - out.ring[0], q[1] - out.ring[1]) < 3, `and out by the ${out.id} gate`);
}

// Round the park.
await go(...GATES[0].ring);
await act('🚪');
await room(FOREST_ID);
if (part('park')) {
for (const [n, x, z, yaw] of [['room-pond', -320, 5, 1.2], ['room-avenue', -330, -32.2, 1.25], ['room-lake', -389, -2, -1.9], ['room-deer', DEER.x + 2, DEER.z + 10, 0.2], ['room-hill', -450.5, 27, 1.7], ['room-greenhouse', -357, 80.4, 2.67], ['room-wetland', -351, -113, 0.5], ['room-courts', -346, -44, -0.4]]) { await go(x, z, yaw); await light(n, 160000, 300); } // (by the lake 154k: 4k more trees' worth where galleries C, D and the greenhouse stood)
// (someone by the Mirror Pond stands in the water too, while it is in view)
const inWater = () => page.evaluate(() => { let s = __mk.sky().me.root; while (s.parent) s = s.parent; return s.getObjectByName('pond-mirror').children.filter((c) => c.visible).length; });
await go(-321.7, 7.4, 2.82); await wait(600);
assert(await inWater() > 0, 'you in the Mirror Pond');
await go(-340, -10, 0.66); await wait(600); // (away, and looking away: a visitor stands by it)
assert(await inWater() === 0, 'and nobody while it is out of view');
await go(STAMP.at[0] + Math.sin(STAMP.ry), STAMP.at[1] + Math.cos(STAMP.ry));
await page.waitForFunction(() => /Stamp|stamp/.test(document.getElementById('action-btn')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
assert(/stamp/i.test(await page.evaluate(() => document.getElementById('action-btn')?.textContent || '')), 'the stamp stand');
await go(-329, 33.6);
await page.waitForFunction(() => (document.getElementById('action-btn')?.textContent || '').includes('🍦'), null, { timeout: 8000 }).catch(() => {});
assert((await page.evaluate(() => document.getElementById('action-btn')?.textContent || '')).includes('🍦'), 'the strawberry sculpture in the roses');
for (const g of GALLERIES) {
  await go(g.dx, g.dz);
  await act('🖼️');
  await room(g.id);
  await wait(600);
  await page.evaluate((z) => __mk.goto(0, z, 0), ['A', 'D'].includes(g.n) ? 10.6 : 4.2);
  await act('Seoul Forest');
  await room(FOREST_ID);
  const p = await pose();
  assert(Math.hypot(p[0] - g.dx, p[2] - g.dz) < 2, `gallery ${g.n}: in, and back out in front of it`);
}
}

// The tandem.
if (part('tandem')) {
const coins = () => page.evaluate(() => __mk.wallet.coins), riding = () => page.evaluate(() => __mk.riding());
await page.evaluate(() => { const w = __mk.wallet; if (w.coins < 20000) w.add(20000 - w.coins, null); });
const rent = async () => { await go(BOOTH.x + Math.sin(BOOTH.ry) * 2.2, BOOTH.z + Math.cos(BOOTH.ry) * 2.2, BOOTH.ry); await act('🚲🚲'); await page.click('.spend-ask .primary'); await wait(500); }; // (the game asks before it takes the money)
const before = await coins();
await rent();
assert(await riding() === 2 && before - await coins() === 3000, 'on the tandem, the base fare paid');
assert(await page.isVisible('#tandem-chip'), 'the meter shows');
await shot('room-tandem');
await go(-300, 27, 1.2);
const a = await pose();
await page.keyboard.down('w'); await wait(2500); await page.keyboard.up('w');
const b = await pose();
assert(Math.hypot(a[0] - b[0], a[2] - b[2]) > 6, `it rides (${Math.hypot(a[0] - b[0], a[2] - b[2]).toFixed(1)} m)`);
await act('🚲');
await wait(900);
assert(await riding() === 0 && !(await page.isVisible('#tandem-chip')), 'off: the bike goes back');
await rent();
await go(GATES[0].x, GATES[0].z);
await act('🚪');
await room(null);
await wait(900);
assert(await riding() === 0 && await page.evaluate(() => localStorage.getItem('mktandem.rent')) === null, 'leaving the forest gives it back');
// One left open (the page closed after 45 minutes): settled on the next load.
await page.evaluate(() => localStorage.setItem('mktandem.rent', JSON.stringify({ start: Date.now() - 50 * 60000, seen: Date.now() - 5 * 60000 })));
const c0 = await coins();
await page.reload();
await page.click('#next-btn', { timeout: 40000 }).catch(() => {}); // (a returning player goes straight in)
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
await wait(3000);
assert(c0 - await coins() === 1500 && await page.evaluate(() => localStorage.getItem('mktandem.rent')) === null, 'a rental left open is settled');
}
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(process.exitCode ? 'FAILED' : 'OK');
