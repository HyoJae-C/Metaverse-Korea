// End-to-end check: 🚩 Report on someone else's free-board post and on
// someone else's ornament on Seongsu Square's tree (offline here: the local
// stores answer, no server). Someone else's post and ornament are put in
// this browser's storage before the game loads.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/report-posts.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'report');
const now = new Date().toISOString();
await ctx.addInitScript(([at]) => {
  if (localStorage.getItem('mkboard.local')) return;
  localStorage.setItem('mkboard.local', JSON.stringify([
    { id: 'l1other', board: 'free', user_id: 'someone', name: 'Other', body: 'Hello from someone else', created_at: at },
  ]));
  localStorage.setItem('mksqtree.local', JSON.stringify([
    { id: 1, request_id: 'x', shape: 2, color: 0, wish: 4, name: 'Other', created_at: at },
  ]));
}, [now]);
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&xmas=1&weather=clear&room=e2erp' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.addStyleTag({ content: '#notice-pin,.info-hint,#info-hint,#keys-panel{display:none!important}' });
const shot = async (name) => { if (S) await page.screenshot({ path: `${S}/${name}.png` }); };
const wait = (ms) => page.waitForTimeout(ms);
const toast = () => page.evaluate(() => [...document.querySelectorAll('.toast, #toast')].map((d) => d.textContent).join(' '));

// The free board: my posts have Delete, someone else's has 🚩.
await page.evaluate(() => __mk.boardShow('free'));
await page.waitForSelector('#board-panel .board-report', { timeout: 10000 });
assert(await page.isVisible('#board-panel .board-report'), 'someone else\'s post has 🚩');
await page.click('#board-panel .board-report');
await page.waitForSelector('#board-panel .board-ask .report-go');
await shot('1-board-ask');
await page.click('#board-panel .board-ask .report-go');
await wait(400);
assert(!(await page.isVisible('#board-panel .board-ask')), 'sent: the question goes away');
assert(/operator|Operator|운영자/.test(await toast()), `thanks toast: "${await toast()}"`);
await page.click('#board-panel .sheet-x');

// The tree: beside it, the panel has 🚩 Report an ornament.
await page.waitForFunction(() => __mk.squareTree?.(), null, { timeout: 30000 });
const [tx, tz] = (await page.evaluate(() => __mk.squareTree())).at;
await page.evaluate(([x, z]) => __mk.goto(x + 3.6, z, -Math.PI / 2), [tx, tz]);
await page.waitForFunction(() => __mk.squareTree()?.rows === 1, null, { timeout: 20000 });
await wait(800);
await page.evaluate(() => __mk.act());
await page.waitForSelector('.sqtree-panel:not([hidden]) .sqtree-report', { timeout: 10000 });
await page.click('.sqtree-panel .sqtree-report');
await page.waitForSelector('.sqtree-panel .sqtree-report-list button');
const items = await page.$$eval('.sqtree-panel .sqtree-report-list button', (bs) => bs.map((b) => b.textContent));
assert(items.length === 1 && items[0].includes('Other'), `the list: ${JSON.stringify(items)}`);
await page.click('.sqtree-panel .sqtree-report-list button');
await page.waitForSelector('.sqtree-panel .report-go');
await shot('2-tree-ask');
await page.click('.sqtree-panel .report-go');
await wait(400);
assert(/operator|Operator|운영자/.test(await toast()), `thanks toast: "${await toast()}"`);
assert(await page.isVisible('.sqtree-panel .sqtree-report') && !(await page.isVisible('.sqtree-report-list')), 'back to the tree panel');

assert(errors.length === 0, `no page errors ${errors.slice(0, 3).join(' | ')}`);
await browser.close();
