// End-to-end check: Seongsu's Christmas home pop-up (core/xmas-decor.js).
// The tree, wreath and neon signs stand in the home; walking up to the tree
// offers Decorate the tree, and an ornament tapped there hangs on it (saved
// with the room). Then the shop and its door. Screenshots to a folder if given.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/xmas-home.mjs [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const S = process.argv[2] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'xmash');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  localStorage.setItem('mk.items', JSON.stringify(['xmas-tree', 'xmas-wreath', 'lamp-xneon-merry', 'lamp-xneon-tree', 'lamp-xneon-snow', 'xo-ball', 'xo-star', 'xo-cane', 'xl-color']));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([
    { id: 'rug', x: 0, z: -1.2, ry: 0 }, { id: 'sofa', x: 2.8, z: -2.5, ry: 0 },
    { id: 'xmas-tree', x: -1.6, z: -2.2, ry: 0, dr: 'xo-ball,xo-star|xl-color' },
    { id: 'xmas-wreath', x: 0.4, z: -9, ry: 0 }, { id: 'lamp-xneon-merry', x: 2.8, z: -9, ry: 0 }, { id: 'lamp-xneon-tree', x: -3.6, z: -9, ry: 0 }, { id: 'lamp-xneon-snow', x: -9, z: 0, ry: 0 }]));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4173/?debug&room=e2exm' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
await page.addStyleTag({ content: '#keys-help,.keys-panel,#keys{display:none!important}' });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => __mk.decor() >= 7, null, { timeout: 30000 });
const at = await page.evaluate(() => __mk.decorAt());
assert(at.filter(([id]) => /^(xmas-|lamp-xneon-)/.test(id)).length === 5, 'the tree, the wreath and three neon signs are in the room');
await page.evaluate(() => { __mk.goto(0, 2.2, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.12, dist: 5.5 }); });
await page.waitForTimeout(1500);
if (S) await page.screenshot({ path: `${S}/1-home.png` });
await page.evaluate(() => __mk.goto(-1.6, -1.2, Math.PI));
await page.waitForTimeout(800);
const label = await page.evaluate(() => (__mk.choices() || [__mk.action()]).find((l) => l?.includes('🎄')) || null);
assert(!!label, 'by the tree: Decorate the tree (' + label + ')');
await page.evaluate(() => { const c = __mk.choices(); if (c) __mk.pick(c.findIndex((l) => l.includes('🎄'))); else __mk.act(); });
await page.waitForSelector('.xtree-panel:not([hidden])', { timeout: 15000 });
const shown = await page.$$eval('.xtree-item', (bs) => bs.map((b) => [b.textContent, b.classList.contains('on')]));
console.log('panel', JSON.stringify(shown));
assert(shown.length === 4, 'the panel lists my 3 ornaments and 1 light');
await page.evaluate(() => [...document.querySelectorAll('.xtree-item')].find((b) => !b.classList.contains('on') && b.closest('[data-k="orn"]')).click());
await page.waitForTimeout(500);
const dr = await page.evaluate(() => JSON.parse(localStorage.getItem('mk.home.forest-lane-apt')).find((i) => i.id === 'xmas-tree').dr);
assert(dr === 'xo-ball,xo-star,xo-cane|xl-color', 'the candy canes hang on it, saved: ' + dr);
await page.evaluate(() => { __mk.cam?.({ yaw: 0.3, pitch: 0.1, dist: 3 }); });
await page.waitForTimeout(1200);
if (S) await page.screenshot({ path: `${S}/2-tree-panel.png` });
await page.evaluate(() => document.querySelector('.xtree-panel .sheet-x').click());
await page.evaluate(() => { __mk.goto(-0.5, 0.5, Math.PI); __mk.cam?.({ yaw: 0.1, pitch: -0.05, dist: 4.5 }); });
await page.waitForTimeout(1200);
if (S) await page.screenshot({ path: `${S}/3-wall.png` });
console.log('draw', await page.evaluate(() => JSON.stringify(__mk.renderInfo?.())));
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
await page.evaluate(() => __mk.enter('popup-c'));
await page.waitForTimeout(3500);
const n = await page.evaluate(() => __mk.productsAt()?.length);
assert(n === 13, `13 things on display (${n})`);
await page.evaluate(() => { __mk.goto(0, 6, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.25, dist: 7 }); });
await page.waitForTimeout(1500);
if (S) await page.screenshot({ path: `${S}/4-shop.png` });
await page.evaluate(() => __mk.product(0));
await page.waitForTimeout(800);
const btn = await page.textContent('#product-panel button.primary, #product-action').catch(() => '');
console.log('tree card', btn);
if (S) await page.screenshot({ path: `${S}/5-card.png` });
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
await page.evaluate(() => { const [x, z, ry] = __mk.doorOf('popup-c'); __mk.goto(x + Math.sin(ry) * 7, z + Math.cos(ry) * 7, ry + Math.PI); __mk.cam?.({ yaw: Math.PI, pitch: 0.15, dist: 9 }); document.querySelectorAll('.toast, #hint, .hint').forEach((e) => (e.style.display = 'none')); });
await page.waitForTimeout(4000);
if (S) await page.screenshot({ path: `${S}/6-street.png` });
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
