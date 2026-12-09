// End-to-end check: 🪞 Style (the wardrobe, out of the bag since 2026-12-09)
// is a grid like the bag, with chips per kind (tops, bottoms, hats, ...) and
// a sort chip; a tap puts a piece on and ticks its cell, and your character
// turns in a preview at the top (like the start screen's character maker). The bag has no wardrobe tab any more.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/closet.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => { try { localStorage.setItem('mk.lang', 'ko'); } catch { /* ignore */ } });
await useFakeRealtime(ctx, 'Closet');
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(e.message));
const mk = (f, ...x) => page.evaluate(([f, x]) => window.__mk[f](...x), [f, x]);
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Closet');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0)); // (building the world blocks the page: see gifts.mjs)
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  for (const id of ['outfit-rogue', 'pants-indigo', 'shoes-pink', 'acc-cap-red', 'acc-scarf', 'acc-beanie-grey', 'acc-tote-river', 'outfit-hoodie-black', 'acc-glasses']) await mk('giveItem', id);
  await mk('bagTab', 'closet');
  await page.waitForTimeout(1500); // (the preview's download)
  const cells = () => page.$$eval('#style-panel .bag-closet-grid .bag-slot:not(.empty)', (b) => b.map((x) => x.getAttribute('aria-label')));
  const all = await cells();
  if (all.length !== 9) throw new Error('cells: ' + all.join(','));
  if (await page.$('#style-panel .item-row')) throw new Error('still a list');
  if (await page.$('#style-panel .bag-tabs')) throw new Error('Style has tabs');
  const kinds = await page.$$eval('#style-panel .closet-kinds .chip', (b) => b.map((x) => x.textContent));
  console.log('kinds:', kinds.join(' | '));
  if (kinds.length !== 7) throw new Error('kinds: ' + kinds.join(','));
  if (shotDir) await page.screenshot({ path: `${shotDir}/closet-all.png` });
  // Hats only: the cap and the beanie.
  await page.click('#style-panel .closet-kinds .chip:has-text("모자")');
  const hats = await cells();
  if (hats.length !== 2) throw new Error('hats: ' + hats.join(','));
  // Sort by name, then price.
  await page.click('#style-panel .closet-kinds .chip:has-text("전체")');
  await page.click('#style-panel .closet-sort');
  const byName = await cells();
  if (byName.join() !== [...byName].sort((a, b) => a.localeCompare(b)).join()) throw new Error('name order: ' + byName);
  await page.click('#style-panel .closet-sort');
  console.log('by price:', (await cells()).join(', '));
  // Pick the cap and wear it: its cell gets a tick.
  await page.click('#style-panel .bag-slot[aria-label="빨간 캡모자"]');
  if (!(await page.$('#style-panel .bag-slot.worn[aria-label="빨간 캡모자"]'))) throw new Error('cap not ticked');
  await page.waitForFunction(() => { const c = document.querySelector('#style-panel .style-stage canvas'); return c && c.width > 50; }, null, { timeout: 15000 }); // (the preview drawing you)
  await page.waitForTimeout(1500);
  if (!(await page.$('body.sheet-up'))) throw new Error('the game behind is not still');
  if (shotDir) await page.screenshot({ path: `${shotDir}/closet-worn.png` });
  await page.click('#style-panel .bag-slot[aria-label="빨간 캡모자"]');
  if (await page.$('#style-panel .bag-slot.worn[aria-label="빨간 캡모자"]')) throw new Error('cap not off again');
  // The bag: no wardrobe tab; opening it closes Style.
  await mk('bagTab', 'bag');
  if (!(await page.isHidden('#style-panel'))) throw new Error('Style still open');
  const tabs = await page.$$eval('#bag-panel .bag-tabs .chip', (b) => b.map((x) => x.textContent));
  console.log('bag tabs:', tabs.join(' | '));
  if (tabs.some((x) => x.includes('옷장'))) throw new Error('wardrobe tab in the bag');
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
  console.log('closet OK');
} catch (e) {
  console.error('FAIL', e.message);
  if (shotDir) await page.screenshot({ path: `${shotDir}/closet-fail.png` });
} finally {
  await browser.close();
  process.exit(ok ? 0 : 1);
}
