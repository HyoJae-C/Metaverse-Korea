// End-to-end check: lipsticks and perfume sit in the bag's Wardrobe tab, not
// in the bag's slots; putting a lipstick on from there changes the lips,
// uses one, and the colour stays after the last use.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/lipstick.mjs http://localhost:4173/ [shot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 });
await ctx.addInitScript(() => {
  try {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('mk.lang', 'ko');
    localStorage.setItem('mk.bag', JSON.stringify({ items: [{ kind: 'umbrella' }], vanity: [{ kind: 'lipstick', c: 'mint', sips: 2 }, { kind: 'lipstick', c: 'scarlet', sips: 5 }] }));
  } catch { /* ignore */ }
});
await useFakeRealtime(ctx, 'Closet');
const page = await ctx.newPage();
page.on('pageerror', (e) => errors.push(e.message));
const mk = (f, ...x) => page.evaluate(([f, x]) => window.__mk[f](...x), [f, x]);
const lip = () => page.evaluate(() => JSON.parse(localStorage.getItem('mk.look') || '{}').lip || null);
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2e' + Math.random().toString(36).slice(2, 8));
  await page.click('#next-btn');
  await page.fill('#nickname', 'Lips');
  await page.waitForSelector('#start-btn:not([disabled])', { state: 'visible', timeout: 90000 });
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0)); // (building the world blocks the page: see gifts.mjs)
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  const kinds = await mk('bagKinds');
  if (kinds.join() !== 'umbrella') throw new Error('bag slots: ' + kinds);
  await mk('bagTab', 'closet');
  await page.click('#style-panel .style-tab >> nth=-1'); // (💄 beauty, the last tab)
  const cells = () => page.$$eval('#style-panel .bag-vanity-grid .bag-slot:not(.empty)', (b) => b.map((x) => x.getAttribute('aria-label') + ':' + x.querySelector('small')?.textContent));
  console.log('wardrobe:', (await cells()).join(', '));
  if ((await cells()).length !== 2) throw new Error('lipsticks not in the wardrobe');
  await page.click('#style-panel .bag-vanity-grid .bag-slot >> nth=0');
  await page.click('#style-panel .bag-actions .chip.on');
  if (await lip() !== 'mint') throw new Error('lip after 1st: ' + await lip());
  if (shotDir) await page.screenshot({ path: `${shotDir}/wardrobe-lipstick.png` });
  await page.click('#style-panel .bag-actions .chip.on'); // (still picked) the last use
  const left = await cells();
  console.log('after last use:', left.join(', '));
  if (left.length !== 1 || await lip() !== 'mint') throw new Error('after last: ' + left + ' ' + await lip());
  // A lip shop: the mirror tries colours on for free; buying puts a lipstick
  // (5 uses) in the wardrobe and the face goes back until you put it on.
  await page.click('#style-panel .sheet-x');
  await mk('enter', 'lip-green');
  await page.waitForTimeout(1500);
  await mk('openBeauty', 'lips');
  await page.click('#beauty-panel .beauty-opt.swatch >> nth=2');
  const buy = await page.textContent('#beauty-panel .order-actions .primary');
  console.log('mirror:', await page.textContent('#beauty-panel .beauty-price'), '|', buy);
  if (!buy.replace(/\D/g, '').endsWith('11000')) throw new Error('buy button: ' + buy);
  if (shotDir) await page.screenshot({ path: `${shotDir}/mirror.png` });
  const before = await page.evaluate(() => window.__mk.wallet.coins);
  await page.click('#beauty-panel .order-actions .primary');
  await page.click('.spend-ask .primary', { timeout: 5000 }); // ("spend ₩…?")
  const after = await page.evaluate(() => window.__mk.wallet.coins);
  if (before - after !== 11000) throw new Error(`paid ${before - after}`);
  if (await lip() !== 'mint') throw new Error('mirror changed the lips for good: ' + await lip());
  // (a lipstick was already used above, so no how-to card; for a first-time
  // buyer it comes up, and its button opens the bag with the new one picked)
  if (await page.$('.stick-how')) throw new Error('how-to card for someone who knows');
  await page.evaluate(() => localStorage.removeItem('mk.stickUsed'));
  // Blush, the second tab: ₩8,000 here, five uses, onto the cheeks.
  await mk('openBeauty', 'lips');
  await page.click('#beauty-panel .beauty-tab >> nth=1');
  await page.click('#beauty-panel .beauty-opt.swatch >> nth=0');
  const buyBlush = await page.textContent('#beauty-panel .order-actions .primary');
  console.log('blush tab:', buyBlush);
  if (!buyBlush.replace(/\D/g, '').endsWith('8000')) throw new Error('blush button: ' + buyBlush);
  if (shotDir) await page.screenshot({ path: `${shotDir}/mirror-blush.png` });
  await page.click('#beauty-panel .order-actions .primary');
  await page.click('.spend-ask .primary', { timeout: 5000 }); // ("spend ₩…?")
  await page.waitForSelector('.stick-how');
  if (shotDir) await page.screenshot({ path: `${shotDir}/how-card.png` });
  await page.click('.stick-how .primary');
  if (await page.$('.stick-how')) throw new Error('how-to card still up');
  if (await page.getAttribute('#style-panel .bag-vanity-grid .bag-slot.on', 'aria-label') !== '블러셔 · Peach') throw new Error('the new blush is not picked');
  if (shotDir) { await page.waitForTimeout(1500); await page.screenshot({ path: `${shotDir}/how-bag.png` }); }
  console.log('after buying:', (await cells()).join(', '));
  if ((await cells()).length !== 3) throw new Error('bought lipstick/blush not in the wardrobe');
  await page.click('#style-panel .bag-actions .chip.on');
  const blush = await page.evaluate(() => JSON.parse(localStorage.getItem('mk.look') || '{}').blush || null);
  if (blush !== 'peach') throw new Error('blush: ' + blush);
  await page.click('#style-panel .sheet-x');
  await mk('openBeauty', 'lips'); // (the mirror close-up, to see the cheeks)
  await page.waitForTimeout(800);
  if (shotDir) await page.screenshot({ path: `${shotDir}/blush-on.png` });
  await page.click('#beauty-panel .sheet-x');
  await page.reload();
  await page.waitForLoadState('load');
  if (await lip() !== 'mint') throw new Error('colour lost after reload');
  if (errors.length) throw new Error(errors.join('\n'));
  ok = true;
  console.log('lipstick OK');
} catch (e) {
  console.error('FAIL', e.message);
  if (shotDir) await page.screenshot({ path: `${shotDir}/lipstick-fail.png` });
} finally {
  await browser.close();
  process.exit(ok ? 0 : 1);
}
