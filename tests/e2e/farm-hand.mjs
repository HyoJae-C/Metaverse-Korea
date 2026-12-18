// End-to-end check: the weekend farm by hand (Yozi 2026-12-17). A hard bed
// is tilled with the hoe (three strokes, the rows appear) and then planted;
// a growing crop with weeds has them pulled; a grown crop that was tilled,
// watered and weeded is picked "with care" and sells for fresh × 1.25.
// Played without the server (core/farm-till.js LocalFarm).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/farm-hand.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { STALL_STAND, bedSpot, farmToWorld } from '../../src/core/farm-site.js';
import { cropById, localWeeds } from '../../src/core/farm.js';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const R = new URL('../../public/regions/another-seoul/', import.meta.url);
const region = JSON.parse(readFileSync(new URL('region.json', R), 'utf8'));
const lm = (district, type) => { const [ox, oz] = region.districts.find((d) => d.id === district).offset; const l = JSON.parse(readFileSync(new URL(`districts/${district}.json`, R), 'utf8')).landmarks.find((q) => q.type === type); return { x: l.x + ox, z: l.z + oz, ry: l.ry }; };
const farm = lm('itaewon', 'farm');
// Beds made ready before the game starts: bed 2 a pumpkin growing with
// weeds, bed 3 a grown carrot, tilled and watered, with weeds.
const NOW = Date.now(), DAY = 86400e3;
const withWeeds = (crop, i, ago, n) => { for (let k = 0; k < 400; k++) { const at = NOW - ago - k * 60e3; const b = { crop, at, wet: null, n, tl: true, pulled: 0 }; if (localWeeds(b, i, NOW) > 0) return b; } throw new Error('no weeds'); };
const beds = [null, null, withWeeds('pumpkin', 2, 6 * DAY, 6), withWeeds('carrot', 3, 5 * DAY + 3600e3, 5)];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 900, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await ctx.addInitScript((b) => { if (!localStorage.getItem('mkfarm.local')) localStorage.setItem('mkfarm.local', JSON.stringify({ beds: b, soil: [], barn: {}, seeds: {}, ids: [] })); }, beds);
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2efarm' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn');
await page.fill('#nickname', 'Tester');
await page.click('#start-btn', { timeout: 90000 });
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.evaluate(() => __mk.snow(0));
await page.evaluate(() => { const w = __mk.wallet; w.add(50000 - w.coins, null); });
const action = () => page.evaluate(() => __mk.action() || '');
const local = () => page.evaluate(() => JSON.parse(localStorage.getItem('mkfarm.local')));
const at = async (i) => { const [bx, bz] = bedSpot(i); await page.evaluate(([x, z]) => __mk.place(x, z), farmToWorld(farm, bx * 0.4, bz)); await page.waitForTimeout(900); };
const shot = async (name, i) => { if (!S) return; const [bx] = bedSpot(i); await page.evaluate((c) => __mk.cam(c), { dist: 4.2, pitch: 0.55, yaw: farm.ry + (bx < 0 ? 1.9 : -1.9) }); await page.waitForTimeout(150); await page.screenshot({ path: `${S}/${name}.png` }); };

await page.evaluate(([x, z]) => __mk.goto(x, z, 0), farmToWorld(farm, 0, 12));
await page.waitForTimeout(3500); // (the glasshouse loads)

// 1. Till bed 0.
await at(0);
assert((await action()).includes('Till the soil'), `a hard bed: "${await action()}"`);
await shot('1-hard-bed', 0);
await page.evaluate(() => __mk.act());
await page.waitForTimeout(300);
await shot('2-hoe-swing', 0);
await page.waitForTimeout(2600);
assert((await local()).soil.includes(0), 'bed 0 is tilled');
assert((await action()).includes('Plant a seed'), `then plant: "${await action()}"`);
await shot('3-tilled-rows', 0);
await page.evaluate(() => __mk.act());
await page.waitForSelector('#farm-panel:not([hidden]) .farm-row', { timeout: 8000 });
assert((await page.textContent('#farm-panel')).includes('with care'), 'the seed panel tells about care');
await page.click('#farm-panel .farm-row:has-text("Lettuce") button.primary');
await page.waitForTimeout(400);
if (await page.isVisible('.spend-ask')) await page.click('.spend-ask .primary');
await page.waitForTimeout(1500);
const st = await local();
assert(st.beds[0]?.crop === 'lettuce' && st.beds[0].tl === true && !st.soil.includes(0), 'lettuce in tilled soil, the soil used up');

// 2. Pull the pumpkin's weeds (bed 2): water first, then weeds.
await at(2);
assert((await action()).includes('Water'), `thirsty first: "${await action()}"`);
await page.evaluate(() => __mk.act());
await page.waitForTimeout(400);
await shot('4-watering-can', 2);
await page.waitForTimeout(2200);
assert((await action()).includes('Pull weeds'), `weeds next: "${await action()}"`);
await shot('5-weeds', 2);
await page.evaluate(() => __mk.act());
await page.waitForTimeout(500);
await shot('6-pulling', 2);
await page.waitForTimeout(2200);
assert((await local()).beds[2].pulled > 0, 'the weeds are pulled');
assert(!(await action()).includes('Pull weeds'), `no weeds left: "${await action()}"`);

// 3. The grown carrot (bed 3): weeds first, then picked with care.
await at(3);
assert((await action()).includes('Pull weeds'), `a grown crop that can be cared for: weeds first: "${await action()}"`);
await page.evaluate(() => __mk.act());
await page.waitForTimeout(2400);
assert((await action()).includes('Harvest'), `then harvest: "${await action()}"`);
await page.evaluate(() => __mk.act());
await page.waitForTimeout(800);
await shot('7-harvest', 3);
await page.waitForTimeout(1500);
assert(JSON.stringify((await local()).barn) === '{"carrot*":1}', 'a carrot with care in the barn: ' + JSON.stringify((await local()).barn));

// 4. The stand pays fresh × 1.25.
await page.evaluate(([x, z]) => __mk.place(x, z), farmToWorld(farm, ...STALL_STAND));
await page.waitForTimeout(900);
assert((await action()).includes('Farm stand'), `at the stand: "${await action()}"`);
await page.evaluate(() => __mk.act());
await page.waitForSelector('#farm-panel:not([hidden]) button.primary', { timeout: 8000 });
assert((await page.textContent('#farm-panel')).includes('with care'), 'the barn shows the carrot with care');
if (S) { await page.waitForTimeout(300); await page.screenshot({ path: `${S}/8-stand.png` }); }
const c0 = await page.evaluate(() => __mk.wallet.coins);
await page.click('#farm-panel button.primary');
await page.waitForTimeout(1200);
assert(await page.evaluate(() => __mk.wallet.coins) - c0 === cropById('carrot').care && cropById('carrot').care === 37500, 'sold for 37,500 (fresh 30,000 × 1.25)');
assert(!errors.length, 'page errors: ' + errors.join(' | '));
console.log(process.exitCode ? 'FAILED' : 'farm by hand e2e ok');
await browser.close();
