// End-to-end check: Steel Prison 「강철교도소: 새벽 5시 점호」 (Itaewon), alone and
// with no server (the game's own keeper). In at the shop's desk, pay, and play
// the twelve steps with what a player has: the panels' buttons, the bag and
// the hand, the ways between the places (a tile, a drain, a door, a manhole,
// a ladder), the crawl in the tunnel and the pipe, the guard's round.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-prison.mjs http://localhost:4173/ [screenshot dir]
// It waits for the guard to go down the stairs (up to two minutes).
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
const shot = async (name, wait = 900) => { if (shotDir) { await page.waitForTimeout(wait); await page.screenshot({ path: `${shotDir}/prison-${name}.png` }); } };
let ok = false, step = 'start';
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=prison' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Inmate');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (view) await page.setViewportSize({ width: view[0], height: view[1] });
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  step = 'lobby';
  await page.evaluate(() => __mk.enter('itaewon-prison-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'prison' && !!__mk.escape.layout, null, { timeout: 30000 });
  await shot('lobby', 1500);
  const layout = () => page.evaluate(() => __mk.escape.layout);
  let L = await layout();
  const actAt = async (x, z, emoji) => {
    await page.evaluate(() => __mk.escape.close());
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
    await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
    await page.evaluate(() => __mk.act());
  };
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 8000) throw new Error('the game cost ' + paid);
  if (await page.locator('.esc-hud .dots i').count() !== 12) throw new Error('the hud does not show twelve steps');
  await shot('title');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await shot('brief');
  await page.evaluate(() => __mk.escape.close());
  await page.mouse.click(450, 350);
  await page.evaluate(() => __mk.escape.close());
  if (await page.evaluate(() => __mk.me()[1]) > 16) throw new Error('not set down in the cell');

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const look = async (id) => {
    L = await layout();
    const q = L.props.find((x) => x.id === id);
    if (!q) throw new Error('no prop ' + id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
      await page.waitForTimeout(150);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      await page.waitForTimeout(250);
      if (await page.evaluate(() => __mk.escape.viewing) === id) return;
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  const inHand = async (k) => {
    await page.evaluate(() => __mk.escape.close());
    await page.click('#bag-btn');
    await page.click(`.esc-panel button[data-hand="${k}"]`, { timeout: 5000 });
    await page.waitForSelector(`.pr-hand[data-k="${k}"]`, { timeout: 5000 });
  };
  const useIt = () => page.click('.esc-panel button[data-use]', { timeout: 5000 });
  const primary = () => page.click('.esc-panel .primary:not([data-hand]):not([data-use])', { timeout: 5000 });
  const pick = (sel) => page.click(`.esc-panel ${sel}`, { timeout: 5000 });

  // 0 the spoon on the bed's edge
  step = '0 grind';
  await look('tally');
  await shot('close-tally');
  await inHand('spoon');
  await look('grind');
  await useIt();
  await until(1);
  // 1 the tile the drawing marks
  step = '1 tile';
  let c = await clue();
  await inHand('flat');
  await look('tile');
  await useIt();
  await pick(`button[data-tile="${4 - c.steps}"]`);
  await until(2);
  await shot('tile-up');
  // 2 the sleeper, as the rules board shows
  step = '2 bunk';
  await look('rules');
  await shot('close-rules');
  await look('bunk');
  for (const [k, v] of Object.entries(c.rules)) await pick(`button[data-pick="${k}:${v}"]`);
  await primary();
  await until(4);
  await shot('bunk-made');
  // 3 down, and dig
  step = '3 dig';
  await actAt(0.6, 12.2, '⬇️');
  await page.waitForFunction(() => __mk.me()[0] < -29, null, { timeout: 8000 });
  await shot('tunnel', 1500);
  await inHand('flat');
  for (let i = 0; i < 4; i++) {
    await look('dig');
    await useIt();
    await page.waitForFunction((n) => (__mk.escape.state.run.clue.dug || 0) >= n, i + 1, { timeout: 8000 });
  }
  await until(8);
  // 4 the warm pipe's way: up into the laundry
  step = '4 pipes';
  c = await clue();
  await look('pipes');
  await shot('close-pipes');
  await pick(`button[data-way="${c.pipes.indexOf('steam')}"]`);
  await until(16);
  await page.waitForFunction(() => __mk.me()[0] < -45, null, { timeout: 8000 });
  await shot('laundry', 1500);
  // 6 the washer's cap, 5 the shirt of the guard on leave
  step = '6 washer';
  await look('washer');
  await primary();
  await until(64);
  step = '5 uniform';
  c = await clue();
  await look('roster');
  await shot('close-roster');
  await look('uniforms');
  await pick(`button[data-shirt="${c.rail.names.indexOf(c.roster.names[c.roster.off])}"]`);
  await until(32);
  // the grapple, tied to the sheet
  step = 'rope';
  await look('hooks');
  await primary();
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('grapple'), null, { timeout: 8000 });
  await page.evaluate(() => __mk.escape.close());
  await page.click('#bag-btn');
  await page.click('.esc-panel button:has-text("🪢")', { timeout: 5000 });
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('rope'), null, { timeout: 8000 });
  // 7 the pine key, by the soap
  step = '7 vise';
  await look('vise');
  await shot('close-vise');
  for (let i = 0; i < 5; i++) for (let n = 0; n < c.cuts[i]; n++) await page.locator('.esc-panel .pr-step').nth(i).locator('button').nth(1).click();
  await primary();
  await until(128);
  // the workshop's door
  step = 'door';
  await inHand('wkey');
  await look('shopdoor');
  await useIt();
  await page.waitForFunction(() => __mk.escape.state.run.clue.door, null, { timeout: 8000 });
  await actAt(-46.4, -5.6, '🚪');
  await page.waitForFunction(() => __mk.me()[0] > 20, null, { timeout: 8000 });
  await shot('corridor', 1500);
  // 8 in while the round is on the stairs
  step = '8 sneak';
  const left = await page.evaluate(() => { const t = Date.now() / 60000 % 4; return t < 2 ? (2 - t) * 60000 + 1500 : 0; });
  if (left) { console.log(`  waiting ${Math.round(left / 1000)} s for the guard to go down`); await page.waitForTimeout(left); }
  await look('guarddoor');
  await primary();
  await until(256);
  await page.waitForFunction(() => __mk.me()[1] > 0.6, null, { timeout: 8000 });
  // 9 the drawer's key under the head guard's rest day
  step = '9 keys';
  c = await clue();
  await look('keys');
  await shot('close-keys');
  await pick(`button[data-day="${c.roster.rest[c.roster.chief]}"]`);
  await until(512);
  await shot('desk-open');
  // 10 down the manhole: the way the water runs out
  step = '10 sewer';
  await actAt(30.6, 1.8, '⬇️');
  await page.waitForFunction(() => __mk.me()[0] > 49, null, { timeout: 8000 });
  c = await clue();
  await look('sewer');
  await shot('close-sewer');
  await pick(`button[data-channel="${c.out}"]`);
  await until(1024);
  // the pipe, crawled; up the ladder into the yard
  step = 'pipe';
  await page.evaluate(() => __mk.escape.close());
  await page.evaluate(() => __mk.place(54, -10));
  await shot('pipe', 1500);
  await actAt(54, -13.2, '⬆️');
  await page.waitForFunction(() => __mk.me()[0] > 70, null, { timeout: 8000 });
  await shot('yard', 1500);
  // 11 the rope, thrown where the light never sweeps
  step = '11 wall';
  c = await clue();
  await inHand('rope');
  await look('wall');
  await useIt();
  await shot('close-wall');
  await pick(`button[data-stretch="${c.dark}"]`);
  await page.waitForSelector('.esc-splash.end', { timeout: 15000 });
  await page.waitForTimeout(1800);
  await shot('end');
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not out');
  if (await page.evaluate(() => __mk.me()[1]) < 16) throw new Error('not back in the lobby');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('steel prison: out alone, paid 8,000, twelve steps');
} catch (e) {
  console.error('FAILED at', step, ':', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/prison-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
