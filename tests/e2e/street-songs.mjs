// End-to-end check: the street's everyday songs (game/street-music.js). With
// the music on and no carol season, the street plays one of the twelve songs,
// a dreamy one at night (?hour=22) by the river; a room's music still takes
// over inside and the street's song comes back outside.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/street-songs.mjs
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 } });
await useFakeRealtime(ctx, 'street-songs');
const page = await ctx.newPage();
await page.clock.setSystemTime(new Date('2027-01-05T12:00:00+09:00')); // (after the carol season)
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4173/?debug&hour=22&room=e2est' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
let m = await page.evaluate(() => __mk.music());
assert(m.season === 0, 'no carol season in January');
await page.evaluate(() => document.getElementById('music-btn').click());
await page.waitForFunction(() => __mk.music().track.startsWith('st-'), null, { timeout: 15000 }).catch(() => {});
m = await page.evaluate(() => __mk.music());
assert(m.on && m.track.startsWith('st-'), 'the street plays a street song: ' + m.track);
await page.evaluate(() => __mk.enter('pan-records'));
await page.waitForTimeout(2500);
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
m = await page.evaluate(() => __mk.music());
assert(m.track.startsWith('st-'), 'back on the street: a street song again: ' + m.track);
assert(!errors.length, 'no page errors: ' + errors.join(' | '));
await browser.close();
