// End-to-end check: the arrows that fine-tune a piece of furniture (Yozi
// 2026-12-02). Open the bed from the catalogue: ▲ moves it a quarter metre
// away from the camera, ◀ ▶ sideways, held down it keeps going until the
// wall stops it, and ↺ turns it back the other way. The layout is saved.
// Carried, it goes a whole floor square at a time.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/piece-nudge.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const url = process.argv[2] || 'http://localhost:4173/';
const S = process.argv[3] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'piece-nudge');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([{ id: 'bed', x: 0, z: -2, ry: 0 }]));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=e2epn' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.waitForSelector('#start-btn:not([disabled])', { timeout: 90000 }).catch(() => {});
await page.evaluate(() => document.getElementById('start-btn').click());
await page.waitForSelector('#hud:not([hidden])', { timeout: 60000 }).catch(async (e) => { await page.screenshot({ path: (S || '.') + '/nudge-stuck.png' }); throw e; });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => (__mk.decorAt() || []).some((i) => i[0] === 'bed'), null, { timeout: 30000 });
const wait = (ms) => page.waitForTimeout(ms);
const bed = () => page.evaluate(() => __mk.decorAt().find((i) => i[0] === 'bed').slice(1, 3));
const saved = () => page.evaluate(() => { const b = JSON.parse(localStorage.getItem('mk.home.forest-lane-apt')).find((i) => i.id === 'bed'); return [b.x, b.z, +(b.ry / Math.PI * 4).toFixed(2)]; });
const tap = (dir) => page.locator(`#piece-pad [data-nudge="${dir}"]`).click();

await page.evaluate(() => { __mk.goto(0, 2, Math.PI); __mk.cam({ yaw: 0 }); }); // facing -z, the camera behind me
await wait(1200);
await page.click('#decor-btn');
await wait(300);
await page.click('#decor-grid [data-id="bed"]');
await wait(400);
assert(await page.isVisible('#piece-pad'), 'the arrows show for the open piece');
const [x0, z0] = await bed();
await tap('up'); await wait(200);
let [x, z] = await bed();
assert(x === x0 && Math.abs(z - (z0 - 0.25)) < 1e-6, `▲ moves it 25 cm away from the camera: ${[x, z]}`);
await tap('right'); await wait(200);
[x, z] = await bed();
assert(Math.abs(x - (x0 + 0.25)) < 1e-6, `▶ moves it 25 cm to the right on screen: ${[x, z]}`);
await tap('left'); await tap('down'); await wait(200);
assert(String(await bed()) === String([x0, z0]), '◀ and ▼ bring it back');
assert(String((await saved()).slice(0, 2)) === String([x0, z0]), 'the layout is saved as it goes');
if (S) await page.screenshot({ path: `${S}/nudge-pad.png` });
// Held down: it keeps going until the wall.
const box = await page.locator('#piece-pad [data-nudge="left"]').boundingBox();
await page.locator('#piece-pad [data-nudge="left"]').dispatchEvent('pointerdown');
await wait(3500);
const [xa] = await bed();
await wait(1500);
const [xb] = await bed();
await page.locator('#piece-pad [data-nudge="left"]').dispatchEvent('pointerup');
assert(xa < x0 - 1 && xa === xb && box, `held, it runs to the wall and stops there: ${xa}`);
await tap('left'); await wait(200);
assert((await bed())[0] === xb, 'no further than the wall');
// Against the back wall it still moves sideways (Yozi 2026-12-03: it didn't: the wall axis was re-snapped into the wall).
await page.locator('#piece-pad [data-nudge="up"]').dispatchEvent('pointerdown');
await wait(4000);
await page.locator('#piece-pad [data-nudge="up"]').dispatchEvent('pointerup');
const [xw, zw] = await bed();
await page.locator('#piece-pad [data-nudge="right"]').click(); await wait(200);
const [xr, zr] = await bed();
assert(zw < z0 - 1 && zr === zw && Math.abs(xr - xw - 0.25) < 0.23, `against the back wall, ▶ still moves it: ${[xw, zw]} → ${[xr, zr]}`);
await page.locator('#piece-pad [data-nudge="left"]').click(); await wait(200);
assert((await bed())[0] < xr, 'and ◀ moves it back toward the side wall');
// The other way round.
await page.click('#piece-rotate'); await wait(200);
await page.click('#piece-rotate-back'); await wait(200);
assert((await saved())[2] === 0, '↺ undoes 🔄');
// Carried: the arrows hide (it goes where I walk).
await page.click('#piece-move'); await wait(300);
assert(await page.isHidden('#piece-pad'), 'no arrows while it is carried');
if (S) await page.screenshot({ path: `${S}/nudge-carry.png` });
// Carried, it goes one floor square at a time, its edge on the floor's lines (Yozi 2026-12-05).
const seen = [];
for (let i = 0; i <= 30; i++) { await page.evaluate((x) => __mk.goto(x, 1, Math.PI), -1.5 + i * 0.1); await wait(120); seen.push((await bed())[0]); }
const stops = [...new Set(seen.map((v) => v.toFixed(2)))].map(Number);
const steps = stops.slice(1).map((v, i) => +(v - stops[i]).toFixed(2));
assert(stops.length >= 5 && stops.length <= 8 && steps.every((d) => d === 0.5), `carried 3 m, it stops only a square apart: ${stops} (${steps})`);
if (S) await page.screenshot({ path: `${S}/carry-square.png` });
// Turning doesn't swing it; a step of mine is one square of its (Yozi 2026-12-06: a long fish tank leapt several squares).
const [tx, tz] = await bed();
const turned = [];
for (const ry of [Math.PI * 0.8, Math.PI / 2, 0.3, 0, -Math.PI / 2, Math.PI]) { await page.evaluate((r) => __mk.goto(1.5, 1, r), ry); await wait(150); turned.push((await bed()).join()); }
assert(turned.every((v) => v === [tx, tz].join()), `turning on the spot, it stays: ${turned}`);
const walked = [];
for (let i = 1; i <= 10; i++) { await page.evaluate(([z, r]) => __mk.goto(1.5, z, r), [1 + i * 0.1, i % 2 ? 0 : Math.PI / 2]); await wait(120); walked.push((await bed())[1]); }
const hops = walked.map((v, i) => +(v - (i ? walked[i - 1] : tz)).toFixed(2));
assert(hops.every((d) => d === 0 || Math.abs(d - 0.5) < 0.02) && Math.abs(walked.at(-1) - tz - 1) < 0.02, `walking (cm rounding allowed) 1 m while turning, it goes a square at a time: ${hops}`);
assert(errors.length === 0, 'no page errors: ' + errors.join(' | '));
await browser.close();
console.log(process.exitCode ? 'piece nudge FAILED' : 'piece nudge ok');
