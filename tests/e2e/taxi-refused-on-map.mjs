// End-to-end check: where no taxi can come (no road a car can use near), the
// map's 🚕 buttons say why on the map itself. The game's toast sits under the
// map, so the refusal used to look like a dead button (Yozi 2026-12-12).
// Also: walking out of a shop (the escape café) to the street, the taxi comes.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/taxi-refused-on-map.mjs http://localhost:4173/
import { chromium } from 'playwright';
const url = process.argv[2] || 'http://localhost:4173/';
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2etaxino' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.evaluate(() => __mk.wallet.add(100000, 'test'));
const mapOpen = () => page.isVisible('#map-panel:not([hidden])');
const said = () => page.evaluate(() => { const el = document.querySelector('#map-panel .map-say'); if (!el || el.hidden) return null; const r = el.getBoundingClientRect(); el.style.pointerEvents = 'auto'; const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); el.style.pointerEvents = ''; return (el === top || el.contains(top)) ? el.textContent : 'covered by ' + top?.className; });
async function pickFromSearch() {
  await page.click('#map-btn');
  await page.waitForSelector('#map-panel:not([hidden])');
  await page.locator('#map-panel .map-list input').fill('golf');
  await page.locator('#map-panel .map-list').getByText(/Screen Golf/).first().click();
  await page.waitForSelector('.map-peek:not([hidden])');
}
// Inside Gyeongbokgung's grounds, far from any road a car can use.
await page.evaluate(() => __mk.place(-1740, -1000));
await page.waitForTimeout(300);
await pickFromSearch();
await page.click('.map-peek-taxi');
await page.waitForTimeout(200);
const s1 = await said();
assert(s1 && !s1.startsWith('covered') && (await mapOpen()), `card's taxi says why on the map: ${s1}`);
await page.click('#map-panel .map-close');
await page.click('#map-btn');
await page.click('#map-taxi');
await page.waitForTimeout(200);
const s2 = await said();
assert(s2 && !s2.startsWith('covered'), `map's Taxi button says why on the map: ${s2}`);
await page.click('#map-panel .map-close');
// Out of the escape café by its door, then a taxi from the street.
await page.evaluate(() => __mk.enter('gangnam-gallery-escape'));
await page.waitForTimeout(3000);
await page.evaluate(() => __mk.leave ? __mk.leave() : null);
await page.waitForTimeout(1500);
await pickFromSearch();
await page.click('.map-peek-taxi');
await page.waitForSelector('.spend-ask:not([hidden]), #taxi-ride:not([hidden])', { timeout: 15000 }).catch(() => {});
console.log('said after the shop:', await said());
if (await page.isVisible('.spend-ask:not([hidden])')) await page.click('.spend-ask:not([hidden]) .primary');
let riding = false;
for (let i = 0; i < 30 && !riding; i++) { await page.waitForTimeout(500); riding = await page.evaluate(() => !document.getElementById('taxi-ride').hidden); }
assert(riding, 'out of the escape café, the taxi comes');
assert(!errors.length, 'no page errors ' + errors.join(' | '));
await browser.close();
