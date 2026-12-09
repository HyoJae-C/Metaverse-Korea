// End-to-end check: the bag fills the screen, the same things share a slot
// (three picnic mats: one slot ×3), each slot has its name under it (in the
// language in use: 돗자리, not "Picnic mat"), things to eat come first, and
// the group chips show one group. While the bag is open the view behind is
// still and the name tags are hidden (body.sheet-up).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/bag-stacks.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const mat = { kind: 'gift', sips: 1, name: 'Picnic mat', icon: '🧺', g: 'mat' };
const items = [
  { kind: 'umbrella' }, mat, mat, { kind: 'coffee', sips: 3, name: 'Latte' }, mat, { kind: 'coffee', sips: 1, name: 'Latte' },
  { kind: 'duckmold' }, { kind: 'ginkgo', n: 4 }, { kind: 'letter', sips: 3 }, { kind: 'food', sips: 4, name: 'Takeout' },
];
let ok = false;
try {
  for (const [name, viewport] of [['phone', { width: 390, height: 780 }], ['pc', { width: 1280, height: 800 }]]) {
    const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2 });
    await useFakeRealtime(ctx, 'Bag');
    await ctx.addInitScript((bag) => { try { localStorage.setItem('mk.lang', 'ko'); localStorage.setItem('mk.bag', bag); } catch { /* ignore */ } }, JSON.stringify({ cap: 20, items }));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
    await page.click('#next-btn');
    await page.fill('#nickname', 'Bag');
    await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
    await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0)); // (building the world blocks the page: see gifts.mjs)
    await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
    if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
    await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
    await page.evaluate(() => window.__mk.bagTab('bag'));
    await page.waitForTimeout(600);
    const slots = await page.$$eval('#bag-panel .bag-grid .bag-slot:not(.empty)', (b) => b.map((x) => x.getAttribute('aria-label')));
    console.log(name, 'slots:', slots.join(' | '));
    if (!slots.includes('돗자리 ×3')) throw new Error('mats not stacked as 돗자리 ×3');
    if (slots.filter((s) => s.startsWith('돗자리')).length !== 1) throw new Error('more than one mat slot');
    const count = await page.textContent('#bag-panel .bag-count');
    if (!count.startsWith('7/')) throw new Error('count: ' + count);
    const names = await page.$$eval('#bag-panel .bag-grid .bag-slot:not(.empty) .bag-name', (b) => b.length);
    if (names !== slots.length) throw new Error('names: ' + names);
    const box = await page.$eval('#bag-panel', (e) => { const r = e.getBoundingClientRect(); return [r.top, r.bottom]; });
    if (box[0] > 20 || box[1] < viewport.height - 20) throw new Error('not full height: ' + box);
    if (!(await page.$('body.sheet-up'))) throw new Error('view behind not stilled');
    if (shotDir) await page.screenshot({ path: `${shotDir}/bag-${name}.png` });
    const chips = await page.$$eval('#bag-panel .bag-cats .chip', (b) => b.map((x) => x.textContent));
    console.log(name, 'chips:', chips.join(' | '));
    if (chips.length !== 4) throw new Error('chips: ' + chips);
    await page.click('#bag-panel .bag-cats .chip >> nth=1');
    const eat = await page.$$eval('#bag-panel .bag-grid .bag-slot:not(.empty)', (b) => b.map((x) => x.getAttribute('aria-label')));
    if (eat.length !== 2) throw new Error('eat: ' + eat);
    await page.click('#bag-panel .bag-cats .chip >> nth=0');
    await page.click('#bag-panel .bag-slot[aria-label="돗자리 ×3"]');
    const title = await page.textContent('#bag-panel .bag-info > strong');
    if (!title.includes('돗자리') || !title.includes('×3')) throw new Error('title: ' + title);
    if (shotDir) await page.screenshot({ path: `${shotDir}/bag-${name}-picked.png` });
    await page.click('#bag-panel > .sheet-x');
    await page.waitForTimeout(600);
    if (await page.$('body.sheet-up')) throw new Error('still after closing');
    await ctx.close();
  }
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
  console.log('bag stacks OK');
} catch (e) {
  console.error('FAIL', e.message);
} finally {
  await browser.close();
  process.exit(ok ? 0 : 1);
}
