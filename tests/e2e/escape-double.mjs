// End-to-end check: 「범인은 나」 I Am the Culprit (Myeongdong), alone and with no
// server (the game's own keeper). In at the shop's desk, pay, up the lift,
// and the eight steps with what a player has: the dark, the furniture pushed,
// the towels, the photo in the hand, the recorder's bar, ten seconds of me,
// the eight guests.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-double.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const view = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 }, locale: process.env.LOCALE || 'en-US' });
await noServer(page);
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name, wait = 700) => { if (shotDir) { await page.waitForTimeout(wait); await page.screenshot({ path: `${shotDir}/double-${name}.png` }); } };
let ok = false, step = 'start';
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=double' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Guest');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (view) await page.setViewportSize({ width: view[0], height: view[1] });
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  step = 'lobby';
  await page.evaluate(() => __mk.enter('myeongdong-double-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'double' && !!__mk.escape.layout, null, { timeout: 30000 });
  await shot('lobby', 1500);
  const L = await page.evaluate(() => __mk.escape.layout);
  const close = () => page.evaluate(() => __mk.escape.close());
  const place = (x, z) => page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  const actAt = async (x, z, emoji) => {
    await close();
    await place(x, z);
    await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
    await page.evaluate(() => __mk.act());
  };
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️').catch(() => actAt(L.desk.x, L.desk.z + 1.4, '🗝️'));
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 8000) throw new Error('the game cost ' + paid);
  if (await page.locator('.esc-hud .dots i').count() !== 8) throw new Error('the hud does not show eight steps');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await shot('brief');
  await close();
  await page.mouse.click(450, 350);
  await close();
  if (await page.evaluate(() => __mk.me()[1]) > 5) throw new Error('not set down in room 1107');
  await shot('room', 1200);

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const look = async (id) => {
    const q = L.props.find((x) => x.id === id);
    if (!q) throw new Error('no prop ' + id);
    await close();
    for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      await place(q.x + dx, q.z + dz);
      await page.waitForTimeout(150);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      await page.waitForTimeout(250);
      if (await page.evaluate(() => __mk.escape.viewing) === id) return;
      await close();
    }
    throw new Error('could not reach ' + id);
  };
  const pick = (sel) => page.click(`.esc-panel ${sel}`, { timeout: 5000 });
  const bag = async () => { await close(); await page.click('#bag-btn'); };
  const inHand = async (k) => { await bag(); await pick(`button[data-hand="${k}"]`); await page.waitForSelector(`.db-hand[data-k="${k}"]`, { timeout: 5000 }); };
  const seek = (t) => page.evaluate((v) => { const r = document.querySelector('.db-rec:not(.in) input[type=range]'); const end = globalThis.__dbEnd; r.value = Math.round(v / end * 1000); r.dispatchEvent(new Event('input')); }, t);
  const dark = async (on) => {
    if ((await clue()).curtain !== on) { await look('curtain'); await pick('button[data-set="curtain"]'); await page.waitForFunction((v) => __mk.escape.state.run.clue.curtain === v, on, { timeout: 5000 }); }
    if ((await clue()).light === on) { await look('switch'); await pick('button[data-set="light"]'); await page.waitForFunction((v) => __mk.escape.state.run.clue.light === !v, on, { timeout: 5000 }); }
  };

  step = '0 the eye in the dark';
  await look('note'); await shot('close-note');
  await dark(true);
  await close(); await place(-3, 1); await shot('dark');
  let c = await clue();
  await look(c.spot); await shot('close-eye');
  await pick(`button[data-find="${c.spot}"]`);
  await until(1);
  await dark(false);
  await close(); await place(-2.6, 2.6);
  step = '1 the furniture';
  await shot('night', 1500);
  for (const k of ['chair', 'lamp', 'wardrobe']) {
    c = await clue();
    await look(k); if (k === 'chair') await shot('close-plan');
    await pick(`button[data-to="${c.was[k]}"]`);
    await page.waitForFunction(([p, to]) => __mk.escape.state.run.clue.at[p] === to, [k, c.was[k]], { timeout: 5000 });
  }
  await until(2);
  await close(); await place(-2.6, 2.6); await shot('furniture');
  step = '2 the towels';
  c = await clue();
  await look('towels'); await shot('close-towels', 1500);
  const at = c.towels.swaps.reduce((p, [a, b]) => (p === a ? b : p === b ? a : p), c.towels.card);
  await pick(`button[data-towel="${at}"]`);
  await until(4);
  step = '3 the photo';
  await inHand('card');
  await look('waydoor'); await shot('close-reader');
  await pick('button[data-use]');
  await page.waitForFunction(() => __mk.escape.state.run.clue.door, null, { timeout: 5000 });
  await close(); await place(1.6, 1.6); await shot('room1109', 1200);
  await look('photos'); await shot('close-photos', 1200);
  await pick('button[data-take="photo"]');
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('photo'), null, { timeout: 5000 });
  await inHand('photo');
  c = await clue();
  const VIEWS = [[-3.0, 3.0], [-1.4, 1.75], [-4.15, 2.0], [-4.6, 0.3], [-2.6, 0.7]]; // (core/escape-double.js)
  await place(...VIEWS[(c.view + 1) % 5]); await page.waitForSelector('.db-find', { timeout: 5000 }); await shot('finder-off', 900);
  await place(...VIEWS[c.view]); await shot('finder-on', 900);
  await page.click('.db-rec button[data-here]');
  await until(8);
  step = '4 two of me';
  await bag(); await pick('button[data-load]');
  await page.waitForFunction(() => __mk.escape.state.run.clue.mem, null, { timeout: 5000 });
  await close(); await place(2.2, 2.6);
  await page.click('.db-rec button[data-clip="two"]');
  c = await clue();
  await page.evaluate(() => { globalThis.__dbEnd = 23.98; }); // (six acts of four seconds)
  await seek(c.slip * 4 + 2); await shot('two', 900);
  await page.click('.db-rec button[data-shot]');
  await until(16);
  step = '5 the turtle';
  await page.click('.db-rec button[data-clip="trips"]'); await shot('trips', 1500);
  await look(['bed2', 'bar2', 'plant2', 'bath2'][c.hide]); await shot('close-hide');
  await pick(`button[data-search="${c.hide}"]`);
  await until(32);
  step = '6 the other me';
  await dark(false);
  await close(); await place(-2.5, 0.6); await shot('light-on-floor', 900);
  await page.click('.db-rec button[data-rec]');
  await page.waitForFunction(() => !!__mk.escape.state.run.clue.rec, null, { timeout: 40000 });
  await look('mydoor'); await shot('close-guard');
  await dark(true);
  await look('waydoor2'); await shot('close-waydoor2');
  await pick('button[data-hide]');
  await until(64);
  step = '7 the guests';
  await close(); await place(L.lift.x - 0.4, L.lift.z); await shot('hall', 1200);
  await actAt(L.lift.x - 0.4, L.lift.z, '🛗');
  await page.waitForFunction(() => __mk.me()[1] > 11, null, { timeout: 5000 });
  await place(0, 18.8); await shot('guests', 1500); console.log('draws', await page.evaluate(() => __mk.gpu?.().calls ?? null));
  c = await clue();
  const thief = c.guests.findIndex((g) => g.left && g.neck);
  if (shotDir) { const g = L.props.find((q) => q.id === 'g' + thief); await place(g.x * 0.72, 15.6 + (g.z - 15.6) * 0.72 + 1.2); for (const n of [1, 2, 3]) await shot('thief' + n, 1500); }
  await look('g' + thief); await shot('close-guest', 1200);
  await pick(`button[data-guest="${thief}"]`);
  await page.waitForFunction(() => (__mk.escape.state.run?.done & 128) || __mk.escape.state.run?.state === 'clear', null, { timeout: 10000 });
  await shot('caught', 3600);
  await page.waitForFunction(() => __mk.escape.state.run?.state === 'clear', null, { timeout: 15000 });
  await shot('end', 5000);
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('ok: 「범인은 나」 played to the end');
} catch (e) {
  console.error(`failed at ${step}: ${e.message}`, errors.slice(0, 5));
  await shot('failed', 0);
} finally { await browser.close(); }
process.exit(ok ? 0 : 1);
