// End-to-end check: the Midnight Masquerade 「자정의 가면무도회」 (Jamsil), alone and
// with no server (the game's own keeper). In at the shop's desk, pay, and play
// the twelve steps with what a player has: the panels' buttons, the bag and
// the hand, the masks worn, the waltz walked tile by tile, the doormen.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-masque.mjs http://localhost:4173/ [screenshot dir]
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
const shot = async (name, wait = 900) => { if (shotDir) { await page.waitForTimeout(wait); await page.screenshot({ path: `${shotDir}/masque-${name}.png` }); } };
let ok = false, step = 'start';
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&weather=clear&room=masque' + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', 'Guest');
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (view) await page.setViewportSize({ width: view[0], height: view[1] });
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  step = 'lobby';
  await page.evaluate(() => __mk.enter('jamsil-masque-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'masque' && !!__mk.escape.layout, null, { timeout: 30000 });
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
  if (await page.evaluate(() => __mk.me()[1]) > 14) throw new Error('not set down in the cloakroom');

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
    await page.waitForSelector(`.mq-hand[data-k="${k}"]`, { timeout: 5000 });
  };
  const useIt = () => page.click('.esc-panel button[data-use]', { timeout: 5000 });
  const primary = () => page.click('.esc-panel .primary:not([data-hand]):not([data-use])', { timeout: 5000 });
  const pick = (sel) => page.click(`.esc-panel ${sel}`, { timeout: 5000 });

  const bag = async () => { await page.evaluate(() => __mk.escape.close()); await page.click('#bag-btn'); };
  const wear = async (k) => { await bag(); await page.click(`.esc-panel button[data-wear="${k}"]`, { timeout: 5000 }); await page.waitForFunction((m) => __mk.escape.state.run.clue.mask === m, k, { timeout: 5000 }); };
  // 0 the coat with the invitation's seal
  step = '0 coats';
  let c = await clue();
  const coat = c.tags.indexOf(c.seal);
  await look(['coats', 'coats2', 'coats3'][Math.floor(coat / 3)]);
  await shot('close-coats');
  await pick(`button[data-pocket="${(coat + 1) % 3 + Math.floor(coat / 3) * 3}"]`); // (a wrong one first)
  await page.waitForTimeout(3300);
  await pick(`button[data-pocket="${coat}"]`);
  await until(1);
  // 1 in the silver mask, past the doorman; the waltz's silver steps
  step = '1 waltz';
  await look('doorman');
  await wear('silver');
  await page.evaluate(() => __mk.escape.close());
  await shot('ballroom', 1200);
  c = await clue();
  const DANCE = { x: 1.6, z: -2.2, tile: 1.3 };
  for (const cell of c.waltz) {
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [DANCE.x + ((cell % 5) - 2) * DANCE.tile, DANCE.z + (Math.floor(cell / 5) - 2) * DANCE.tile]);
    await page.waitForTimeout(700);
  }
  await until(2);
  // 2 the tray, loaded as the slip asks
  step = '2 tray';
  await look('tray');
  await shot('close-slip');
  await primary();
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('tray'), null, { timeout: 5000 });
  await inHand('tray');
  await look('tower');
  await useIt();
  for (let i = 0; i < c.served; i++) await page.click('.esc-panel .mq-step button:last-of-type');
  await primary();
  await until(4);
  // the gold mask: the balcony, the lady's fan, the glitter, the planter's gear
  step = '3 balcony';
  await wear('gold');
  await page.evaluate(() => __mk.escape.close());
  await page.evaluate(() => __mk.place(-5.9, 5.8));
  await page.waitForTimeout(400);
  await page.evaluate(() => __mk.place(-7.2, 4.6));
  await page.waitForTimeout(400);
  await page.evaluate(() => __mk.place(-6.5, 0));
  await page.waitForTimeout(800);
  await look('glasses');
  await shot('close-glasses');
  await look('fans');
  await shot('close-fans');
  await look('glitter');
  await primary();
  await until(128);
  await look('planter');
  await primary();
  // the kitchen: the cake, the drawer's gear; the stand's gear
  step = '3 cake';
  await page.evaluate(() => __mk.place(-3, -6));
  await page.waitForTimeout(600);
  await look('stand');
  await primary();
  await look('drawer');
  await primary();
  c = await clue();
  await look('cake');
  await primary(); // (the knife)
  await page.waitForFunction(() => __mk.escape.state.run.clue.items.includes('knife'), null, { timeout: 5000 });
  await inHand('knife');
  await look('cake');
  await useIt();
  await pick(`button[data-tier="${c.fans[0]}"]`);
  await pick(`button[data-slice="${c.fans[1]}"]`);
  await primary();
  await until(8);
  await shot('cake-cut');
  // 4 the machine room's door; 5 the gears; 6 the rope
  step = '4 door';
  await inHand('key');
  await look('kdoor');
  await useIt();
  await until(16);
  step = '5 gears';
  c = await clue();
  for (let at = 0; at < 3; at++) {
    await inHand('g' + c.axles[at]);
    await look('gears');
    await useIt();
    await pick(`button[data-axle="${at}"]`);
    await page.waitForFunction((a) => !!__mk.escape.state.run.clue.placed[a], at, { timeout: 5000 });
  }
  await look('gears');
  await shot('close-gears');
  await primary();
  await until(32);
  step = '6 rope';
  await look('knots');
  await look('cleat');
  for (let i = 0; i < c.wraps; i++) await page.click('.esc-panel .mq-step button:last-of-type');
  await primary();
  await until(64);
  // 8 under the table the prints lead to
  step = '8 table';
  c = await clue();
  await look(['table1', 'table2', 'table3'][c.table]);
  await primary();
  await until(256);
  // 9 the plant, 10 the guest: on the dance card
  step = '9 card';
  c = await clue();
  await bag();
  await shot('card');
  const fake = c.found.find((s) => s.wax !== 'red').attr;
  await pick(`button[data-fake="${fake}"]`);
  await until(512);
  const real = c.found.filter((s) => s.wax === 'red');
  const who = c.guests.findIndex((g) => real.every((s) => g[s.attr] === s.val));
  await bag();
  await pick(`button[data-guest="${who}"]`);
  await until(1024);
  // 11 the card to the guard: that dancer
  step = '11 accuse';
  await inHand('card');
  await look('guard');
  await useIt();
  await shot('close-guard');
  await pick(`button[data-dancer="${who}"]`);
  await page.waitForSelector('.esc-splash.end', { timeout: 15000 });
  await page.waitForTimeout(1800);
  await shot('end');
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not cleared');
  if (await page.evaluate(() => __mk.me()[1]) < 16) throw new Error('not back in the lobby');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('midnight masquerade: cleared alone, paid 8,000, twelve steps');
} catch (e) {
  console.error('FAILED at', step, ':', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/masque-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
