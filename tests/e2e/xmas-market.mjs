// End-to-end check: the Gwanghwamun Christmas market (?xmas=open puts it out
// and open whatever the date and hour). It loads as you come near, the
// booths have sellers and goods to look at, and you can ride a reindeer on
// the carousel: it carries you round.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/xmas-market.mjs http://localhost:4173/ [screenshot dir]   (DAY=1: daytime pictures)
import { chromium } from 'playwright';
import { MARKET_SITES } from '../../src/core/xmas-market.js';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const site = MARKET_SITES.find((s) => s.id === (process.env.SITE || 'gwanghwamun')); // (SITE=jamsil for the other)
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'xmas');
// The game's clock: 20:30 in the evening (or noon with DAY=1).
await ctx.addInitScript((min) => {
  const CYC = 240 * 60000, O = 7 * 3600000, now = Date.now(), off = Math.floor((now - O) / CYC) * CYC + O + min * 60000 - now, RD = Date;
  class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
  window.Date = FD;
}, process.env.DAY ? 115 : 190);
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&' + (process.env.NOXMAS ? '' : 'xmas=open&') + 'weather=clear&room=e2exm' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);
const state = () => page.evaluate((id) => __mk.xmasMarket().find((q) => q.id === id), site.id);

// From the south end of the lane, looking north up the market.
const [cx, cz] = site.at;
const start = site.id === 'jamsil' ? [site.tree.at[0] + 4, site.tree.at[1] - 0.5] : [cx + 5, cz + 16]; // (in the open, looking along the market)
await page.evaluate(([x, z]) => __mk.goto(x, z, 0), start);
if (!process.env.NOXMAS) await page.waitForFunction(() => __mk.xmasMarket().some((q) => q.built), null, { timeout: 30000 });
await wait(2500);
let st = await state();
assert(st.season && st.open && st.shown, `the market is out and open (${JSON.stringify(st)})`);
const YAW = site.id === 'jamsil' ? -Math.PI / 2 : 0;
await page.evaluate((y) => __mk.cam({ yaw: y, pitch: 0.18, dist: 12 }), YAW);
await wait(1200);
await shot('1-lane-from-south');
console.log('render', JSON.stringify(await page.evaluate(() => __mk.renderInfo?.())));
if (process.env.NOXMAS) process.exit(0); // (only the draw calls without the market, to compare)
await page.evaluate(() => __mk.cam({ yaw: 0.6, pitch: 0.7, dist: 55 }));
await wait(1200);
await shot('2-from-above');
await page.evaluate(([x, z]) => __mk.goto(x, z, Math.PI), site.id === 'jamsil' ? [cx + 19, cz - 8] : [cx - 5, cz - 14]);
await page.evaluate((y) => __mk.cam({ yaw: y + Math.PI, pitch: 0.2, dist: 12 }), YAW);
await wait(1500);
await shot('2b-lane-from-north');

// At a booth's counter: its goods to look at.
const [bx, bz, bry] = site.booths[0];
await page.evaluate(([x, z, ry]) => __mk.goto(x + Math.sin(ry) * 1.75, z + Math.cos(ry) * 1.75, ry + Math.PI), [bx, bz, bry]);
await wait(1500);
const look = await page.evaluate(() => __mk.action());
assert(/👀/.test(look || ''), `at the first booth: "${look}"`);
await page.evaluate(([ry]) => __mk.cam({ yaw: ry, pitch: 0.15, dist: 5 }), [bry]);
await wait(800);
await shot('3-booth');

// Ride a reindeer: the carousel carries you round.
const t0 = await state();
const seat = await page.evaluate(([x, z]) => __mk.sitNear(x, z, 'xmas'), site.carousel.at);
assert(seat, 'sat on a reindeer');
await wait(200);
const a = await page.evaluate(() => { const q = __mk.outside(); return [q.x, q.z]; });
await wait(2500);
const b = await page.evaluate(() => { const q = __mk.outside(); return [q.x, q.z]; });
const moved = Math.hypot(a[0] - b[0], a[1] - b[1]);
assert(moved > 1, `the carousel carried me ${moved.toFixed(2)} m in 2.5 s`);
const r = Math.hypot(b[0] - site.carousel.at[0], b[1] - site.carousel.at[1]);
assert(Math.abs(r - (site.carousel.r - 0.9)) < 0.3, `still on the ride (${r.toFixed(2)} m from its middle)`);
assert((await state()).turn > t0.turn, 'it turns while open');
await page.evaluate(([x, z]) => __mk.cam({ yaw: Math.atan2(x, z), pitch: 0.25, dist: 9 }), [b[0] - site.carousel.at[0], b[1] - site.carousel.at[1]]);
await wait(600);
await shot('4-riding');

assert(errors.length === 0, `no page errors ${errors.slice(0, 3).join(' | ')}`);
await browser.close();
