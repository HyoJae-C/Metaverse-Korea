// End-to-end check: Christmas carols (game/carol-music.js). Until 26 December
// the street shuffles the carols with the everyday songs; a carol record on
// the record player at home plays there and the shuffle comes back when you leave.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/carols.mjs [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
const S = process.argv[2] || null;
const assert = (ok, msg) => { if (!ok) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('ok', msg); };
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 960, height: 640 }, deviceScaleFactor: S ? 2 : 1 });
await useFakeRealtime(ctx, 'carol');
await ctx.addInitScript(() => {
  if (localStorage.getItem('mk.home.forest-lane-apt')) return;
  localStorage.setItem('mk.items', JSON.stringify(['f-record', 'lp-carol-silent', 'lp-carol-deck']));
  localStorage.setItem('mk.home.forest-lane-apt', JSON.stringify([{ id: 'rug', x: 0, z: -1.2, ry: 0 }, { id: 'f-record', x: -2, z: -2.6, ry: 0 }]));
});
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.goto('http://localhost:4173/?debug&room=e2ecr' + Math.random().toString(36).slice(2, 8));
await page.click('#next-btn').catch(() => {});
await page.fill('#nickname', 'Tester').catch(() => {});
await page.click('#start-btn', { timeout: 90000 }).catch(() => {});
await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
await page.addStyleTag({ content: '#keys-help,.keys-panel,#keys{display:none!important}' });
if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
await page.waitForFunction(() => window.__mk, null, { timeout: 60000 });
await page.waitForFunction(() => __mk.music().season === 4, null, { timeout: 30000 });
await page.evaluate(() => document.getElementById('music-btn').click()); // (it sits in the settings sheet)
await page.waitForTimeout(800);
let m = await page.evaluate(() => __mk.music());
assert(m.on && /^(carol|st)-/.test(m.track), 'the street plays a carol or an everyday song (shuffled together): ' + m.track);
await page.evaluate(() => { __mk.homeStub?.(); __mk.enter('forest-lane-apt'); });
await page.waitForFunction(() => __mk.decor() >= 2, null, { timeout: 30000 });
await page.evaluate(() => __mk.goto(-2, -1.6, Math.PI));
await page.waitForTimeout(800);
const choices = await page.evaluate(() => __mk.choices() || [__mk.action()]);
console.log('choices', JSON.stringify(choices));
assert(choices.some((l) => l.includes('Silent Night')) && choices.some((l) => l.includes('Deck the Halls')), 'by the record player: a button per record');
await page.evaluate(() => { const c = __mk.choices() || []; __mk.pick(c.findIndex((l) => l.includes('Silent Night'))); });
await page.waitForTimeout(800);
m = await page.evaluate(() => __mk.music());
assert(m.track === 'carol-silent', 'the record plays at home: ' + m.track);
assert(JSON.parse(await page.evaluate(() => localStorage.getItem('mk.home.forest-lane-apt'))).some((i) => i.lp === 'lp-carol-silent'), 'the record stays on the player');
const after = await page.evaluate(() => __mk.choices() || [__mk.action()]);
assert(after.some((l) => l.includes('⏹️')), 'and a Stop button');
if (S) { await page.evaluate(() => __mk.cam?.({ yaw: 0.3, pitch: 0.15, dist: 4 })); await page.waitForTimeout(1000); await page.screenshot({ path: `${S}/1-record-player.png` }); }
await page.evaluate(() => __mk.leave());
await page.waitForTimeout(1500);
m = await page.evaluate(() => __mk.music());
assert(/^(carol|st)-/.test(m.track), 'out on the street: the street shuffle again: ' + m.track);
await page.evaluate(() => __mk.enter('pan-records'));
await page.waitForTimeout(3000);
if (S) { await page.evaluate(() => { __mk.goto(0, 2.5, Math.PI); __mk.cam?.({ yaw: 0, pitch: 0.05, dist: 4.5 }); }); await page.waitForTimeout(1500); await page.screenshot({ path: `${S}/2-pan-records.png` }); }
// Buy Jingle Bells at the counter card: limited-time, then it says so.
const i = await page.evaluate(() => __mk.productsAt().findIndex((p) => JSON.stringify(p).includes('lp-carol-jingle')));
await page.evaluate((k) => __mk.product(k < 0 ? 0 : k), i);
await page.waitForTimeout(500);
const before = await page.evaluate(() => __mk.coins());
const label = await page.textContent('#product-adopt');
assert(/🪙 10,?000/.test(label.replace(/\s/g, '')) || label.includes('10000') || label.includes('10,000'), 'a carol record costs ₩10,000: ' + label);
await page.click('#product-adopt');
await page.waitForTimeout(400);
if (await page.isVisible('.spend-ask .primary')) { if (S) await page.screenshot({ path: `${S}/3-ask.png` }); await page.click('.spend-ask .primary'); } // (the game asks first: game/spend-ask.js)
await page.waitForTimeout(600);
const have = await page.textContent('#product-adopt');
assert(have.includes('7'), 'bought: 7 days left: ' + have);
assert(before - await page.evaluate(() => __mk.coins()) === 10000, 'paid ₩10,000');
assert(await page.evaluate(() => JSON.parse(localStorage.getItem('mk.items')).includes('lp-carol-jingle')), 'the record is in my things');
assert(await page.evaluate(() => document.getElementById('product-gift').hidden && document.getElementById('product-wrap').hidden), 'not a gift (it would run out)');
if (S) await page.screenshot({ path: `${S}/3-bought.png` });
assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
