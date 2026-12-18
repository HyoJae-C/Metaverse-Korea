// End-to-end check: the big tree on Seongsu Square that everyone decorates
// (?xmas=1 puts it out whatever the date). It stands on the square, beside it
// the button hangs an ornament (offline here: it stays in this browser), the
// ornament shows on the tree with my name and my own message, and a second one the same day is
// refused.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/square-tree.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'sqtree');
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&xmas=1&weather=clear&room=e2est' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);
const state = () => page.evaluate(() => __mk.squareTree());

// The tree loads a few seconds in; stand on the square a few steps from it.
await page.waitForFunction(() => __mk.squareTree?.(), null, { timeout: 30000 });
const [tx, tz] = (await state()).at;
await page.evaluate(([x, z]) => __mk.goto(x + 9, z - 1, -Math.PI / 2), [tx, tz]);
await page.waitForFunction(() => __mk.squareTree()?.shown, null, { timeout: 20000 });
assert((await state()).shown, 'the tree stands on the square');
await page.evaluate(() => __mk.cam({ pitch: 0.2, dist: 7 }));
await wait(1200);
await shot('1-tree');

// Beside it: hang an ornament.
await page.evaluate(([x, z]) => __mk.goto(x + 3.6, z, -Math.PI / 2), [tx, tz]);
await wait(1200);
const label = await page.evaluate(() => __mk.action());
assert(/🎄/.test(label || ''), `beside the tree: "${label}"`);
await page.evaluate(() => __mk.act());
await page.waitForSelector('.sqtree-panel:not([hidden])', { timeout: 10000 });
await page.click('.sqtree-panel .xtree-row button:nth-child(2)'); // ⭐
await page.click('.sqtree-panel .wish-colors button:nth-child(4)'); // blue
await page.click('.sqtree-panel .wish-list button:nth-child(3)');
// Or a message of my own (152): the box opens under the list.
await page.click('.sqtree-panel .sqtree-own');
await page.fill('.sqtree-panel .sqtree-note', 'Hello Seoul! www.spam.com');
await wait(300);
await shot('2-panel');
await page.click('.sqtree-panel button.primary');
await page.waitForFunction(() => __mk.squareTree().rows === 1, null, { timeout: 10000 });
const st = await state();
assert(st.rows === 1 && st.mine && st.today, `my ornament is on the tree (${JSON.stringify(st)})`);
assert(await page.isHidden('.sqtree-panel'), 'the panel closed');
await wait(800);
const tags = await page.$$eval('.temple-tag', (ds) => ds.filter((d) => d.style.display !== 'none').map((d) => d.textContent));
assert(tags.some((s) => s.includes('Tester') && s.includes('⭐')), `my name shows on it: ${JSON.stringify(tags)}`);
assert(tags.some((s) => s.includes('Hello Seoul!') && s.includes('***') && !s.includes('spam')), `my own message shows, the link masked: ${JSON.stringify(tags)}`);
await page.evaluate(() => __mk.cam({ pitch: 0.3, dist: 6 }));
await wait(800);
await shot('3-hung');

// A second one today: the button says it's done for today.
const again = await page.evaluate(() => __mk.action());
assert(/🎄/.test(again || '') && again !== label, `after hanging: "${again}"`);

assert(errors.length === 0, `no page errors ${errors.slice(0, 3).join(' | ')}`);
await browser.close();
