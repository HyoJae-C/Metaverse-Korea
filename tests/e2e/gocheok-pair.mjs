// End-to-end check: two people at the concert in Gocheok Sky Dome, one on a
// phone. A stick goes up on both screens, one of the two is asked up on
// stage and the other sees it, and they fill the encore together.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/gocheok-pair.mjs http://localhost:4173/ [screenshot dir]
// Realtime runs on a fake server in this script (fake-realtime.mjs).
import { chromium, devices } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
import { programme, encoreNeed } from '../../src/core/gocheok-show.js';

const url = process.argv[2] || 'http://localhost:4173/', S = process.argv[3] || null;
const assert = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) process.exitCode = 1; };
const ROOM = 'e2e' + Math.random().toString(36).slice(2, 10), errors = [], browsers = [];
async function join(name, view) {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  browsers.push(browser);
  const ctx = await browser.newContext(view);
  await useFakeRealtime(ctx, name);
  await ctx.addInitScript(() => { const real = Date.now.bind(Date); let off = 0; Date.now = () => real() + off; window.__showAt = (t) => { const n = Date.now() / 1000; off += (t - (n % 3600)) * 1000; }; });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(name + ' ' + e.message)); page.on('dialog', (d) => d.accept());
  await page.goto(`${url}?debug&room=${ROOM}`);
  await page.click('#next-btn'); await page.fill('#nickname', name); await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  return page;
}
const P = programme(), at = (part, n = 0) => P.filter((p) => p.part === part)[n].from;
const [a, b] = await Promise.all([join('Anna', { viewport: { width: 800, height: 600 } }), join('Bora', { ...devices['iPhone 13'] })]), both = [a, b];
const jump = (t) => Promise.all(both.map((p) => p.evaluate((x) => window.__showAt(x), t)));
const state = (p) => p.evaluate(() => { const g = __mk.gocheok(); return { ...g, tap: 0 }; });
await jump(at('song') + 30);
await Promise.all(both.map((p) => p.evaluate(() => __mk.enter('gocheok-sky-dome'))));
await Promise.all(both.map((p) => p.waitForFunction(() => __mk.gocheok()?.here && __mk.peers().length === 1, null, { timeout: 60000 })));
await b.waitForTimeout(1500);
if (S) await b.screenshot({ path: S + '/phone.png' });
await a.evaluate(() => __mk.gocheok().tap());
await b.waitForFunction(() => __mk.gocheok().up === 1, null, { timeout: 5000 }).then(() => assert(true, 'A\'s stick is up on B\'s screen'), () => assert(false, 'A\'s stick is up on B\'s screen'));

await jump(at('guest') + 3.5);
const asked = await Promise.race(both.map((p) => p.waitForFunction(() => /Go up/.test(__mk.action() || ''), null, { timeout: 9000 }).then(() => p)));
const other = asked === a ? b : a;
assert(!/Go up/.test(await other.evaluate(() => __mk.action() || '')), 'only one of the two is asked up');
if (asked === b) await b.tap('#action-btn'); else await a.keyboard.press('KeyE');
await other.waitForTimeout(2500);
assert((await state(other)).guest && (await state(other)).words > 0.4, 'the other sees who is on stage');
if (S) await b.screenshot({ path: S + '/phone-guest.png' });

await jump(at('call') + 1);
await a.waitForTimeout(700);
for (let i = 0; i < Math.ceil(encoreNeed(2) / 2) + 1; i++) await Promise.all([a.keyboard.press('KeyE'), b.tap('#action-btn', { timeout: 2000 }).catch(() => {}), a.waitForTimeout(160)]);
await a.waitForTimeout(2500);
const s = await Promise.all(both.map(state));
assert(s.every((q) => q.full), `the encore is full on both screens (${s.map((q) => q.taps)} of ${encoreNeed(2)})`);
console.log('errors', errors); assert(!errors.length, 'no page errors');
await Promise.all(browsers.map((q) => q.close()));
