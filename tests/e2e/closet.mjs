// End-to-end check: 🪞 Style (the wardrobe, out of the bag since 2026-12-09)
// is a grid like the bag, with a row of picture tabs (all, tops, hats, ...);
// a tap puts a piece on and ticks its cell, your character turns in a preview
// (like the start screen's character maker), and 🎲 / ↩ / ✔ run along the
// bottom. Wide screens put you on the left. The bag has no wardrobe tab any more.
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
  await page.waitForSelector('#style-panel .closet-pic img', { timeout: 30000 }); // (each piece's own picture)
  const pics = await page.$$eval('#style-panel .closet-pic img', (b) => b.length);
  if (pics !== 9) throw new Error('pictures: ' + pics);
  if (await page.$('#style-panel .item-row')) throw new Error('still a list');
  if (await page.$('#style-btn')) throw new Error('the 🪞 button is still outside');
  if (!(await page.$('#style-panel .bag-tabs .chip.on:has-text("꾸미기")'))) throw new Error('Style is not a tab of the bag');
  const kinds = await page.$$eval('#style-panel .style-tab', (b) => b.map((x) => x.textContent));
  console.log('tabs:', kinds.join(' | '));
  if (kinds.length !== 7) throw new Error('tabs: ' + kinds.join(','));
  if (shotDir) await page.screenshot({ path: `${shotDir}/closet-all.png` });
  // Hats only: the cap and the beanie.
  await page.click('#style-panel .style-tab:has-text("모자")');
  const hats = await cells();
  if (hats.length !== 2) throw new Error('hats: ' + hats.join(','));
  await page.click('#style-panel .style-tab >> nth=0');
  // 🎲 dresses you at random; ↩ puts back how you looked when it opened.
  const look = () => page.$$eval('#style-panel .bag-slot.worn', (b) => b.map((x) => x.getAttribute('aria-label')).join(', '));
  const before = await look();
  for (let i = 0; i < 4 && (await look()) === before; i++) await page.click('#style-panel .style-act >> nth=0');
  if ((await look()) === before) throw new Error('random changed nothing');
  console.log('worn before:', before, '/ after 🎲:', await look());
  await page.click('#style-panel .style-act >> nth=1');
  if ((await look()) !== before) throw new Error('undo did not go back');
  // Pick the cap and wear it: its cell gets a tick.
  await page.click('#style-panel .bag-slot[aria-label="빨간 캡모자"]');
  if (!(await page.$('#style-panel .bag-slot.worn[aria-label="빨간 캡모자"]'))) throw new Error('cap not ticked');
  await page.waitForFunction(() => { const c = document.querySelector('#style-panel .style-stage canvas'); return c && c.width > 50; }, null, { timeout: 15000 }); // (the preview drawing you)
  await page.waitForTimeout(1500);
  if (!(await page.$('body.sheet-up'))) throw new Error('the game behind is not still');
  if (shotDir) await page.screenshot({ path: `${shotDir}/closet-worn.png` });
  await page.click('#style-panel .bag-slot[aria-label="빨간 캡모자"]');
  if (await page.$('#style-panel .bag-slot.worn[aria-label="빨간 캡모자"]')) throw new Error('cap not off again');
  // A hoodie's hood: up, down by the button, down by itself under a hat; "up" takes the hat off.
  const hood = () => page.textContent('#style-panel .style-hood');
  await page.click('#style-panel .bag-slot[aria-label="블랙 후드티"]');
  if (!(await hood()).includes('후드 벗기')) throw new Error('hood not up: ' + await hood());
  await page.click('#style-panel .style-hood');
  if (!(await hood()).includes('후드 쓰기')) throw new Error('hood not down');
  await page.waitForTimeout(1500);
  if (shotDir) await page.screenshot({ path: `${shotDir}/style-hood-down.png` });
  await page.click('#style-panel .style-hood');
  if (!(await hood()).includes('후드 벗기')) throw new Error('hood not up again');
  await page.click('#style-panel .bag-slot[aria-label="빨간 캡모자"]');
  if (!(await hood()).includes('후드 쓰기')) throw new Error('hood still up under the cap');
  await page.waitForTimeout(1500);
  if (shotDir) await page.screenshot({ path: `${shotDir}/style-hood-cap.png` });
  await page.click('#style-panel .style-hood');
  if (!(await hood()).includes('후드 벗기') || (await page.$('#style-panel .bag-slot.worn[aria-label="빨간 캡모자"]'))) throw new Error('hood up over the cap');
  await page.click('#style-panel .bag-slot[aria-label="블랙 후드티"]');
  if (await page.$('#style-panel .style-hood')) throw new Error('a hood button with no hood');
  // Layout A everywhere (you on top); a phone on its side puts you on the left.
  for (const [w, h, name] of [[1280, 800, 'pc'], [844, 390, 'phone-side']]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(600);
    const [st, tb] = await page.$$eval('#style-panel :is(.style-stage, .style-tabs)', (b) => b.map((x) => x.getBoundingClientRect().toJSON()));
    console.log(name, 'stage', Math.round(st.width), 'x', Math.round(st.height), 'tabs at x', Math.round(tb.x));
    if (name === 'pc' ? !(tb.y > st.bottom - 1) : !(tb.x > st.right - 1)) throw new Error(name + ': wardrobe in the wrong place');
    if (shotDir) await page.screenshot({ path: `${shotDir}/style-${name}.png` });
  }
  await page.setViewportSize({ width: 390, height: 780 });
  // Zoom in on the face: drag up over the preview.
  const sb = await (await page.$('#style-panel .style-stage canvas')).boundingBox();
  await page.mouse.move(sb.x + sb.width / 2, sb.y + sb.height * 0.8);
  await page.mouse.down();
  await page.mouse.move(sb.x + sb.width / 2 + 30, sb.y + sb.height * 0.2, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  if (shotDir) await page.screenshot({ path: `${shotDir}/style-zoom.png` });
  await page.click('#style-panel .style-act.main');
  if (!(await page.isHidden('#style-panel'))) throw new Error('done did not close');
  // The bag: no wardrobe tab; opening it closes Style.
  await mk('bagTab', 'bag');
  if (!(await page.isHidden('#style-panel'))) throw new Error('Style still open');
  const tabs = await page.$$eval('#bag-panel .bag-tabs .chip', (b) => b.map((x) => x.textContent));
  console.log('bag tabs:', tabs.join(' | '));
  if (tabs.some((x) => x.includes('옷장'))) throw new Error('wardrobe tab in the bag');
  // 🪞 in the bag's tabs opens Style; 🎒 there goes back to the bag.
  await page.click('#bag-panel .bag-tabs .chip:has-text("꾸미기")');
  if (!(await page.isHidden('#bag-panel')) || (await page.isHidden('#style-panel'))) throw new Error('the 🪞 tab did not open Style');
  await page.click('#style-panel .bag-tabs .chip >> nth=0');
  if ((await page.isHidden('#bag-panel')) || !(await page.isHidden('#style-panel'))) throw new Error('🎒 did not go back to the bag');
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
