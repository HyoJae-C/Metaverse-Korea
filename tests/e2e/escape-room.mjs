// End-to-end check: the Euljiro basement escape room, alone and with no
// server (the game's own keeper: core/escape-rules.js). Make a team at the
// desk, pay, go down, read each clue off the screen the way a player would,
// open the three locks and pull the two levers, and get out.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-room.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) { await page.waitForTimeout(900); await page.screenshot({ path: `${shotDir}/escape-${name}.png` }); } };
// Stand at a place of the room's layout and press the action button.
const actAt = async (x, z, emoji) => {
  await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
};
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=escape' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Escaper');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('eulji-press-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
  await shot('lobby');
  await page.waitForFunction(() => __mk.escape.loaded && !!__mk.escape.layout, null, { timeout: 20000 });
  const L = await page.evaluate(() => __mk.escape.layout);
  // Something to investigate by the door: the old posters.
  const poster = L.props.find((q) => q.id === 'poster');
  await actAt(poster.x + 0.8, poster.z, '🔍');
  await page.waitForSelector('.esc-story', { timeout: 5000 });
  await shot('investigate');
  await page.click('.esc-panel .sheet-x');
  // The door down is locked until a game starts.
  await actAt(0, 14.4, '🔒');
  // The desk: make a team, start (and pay).
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await shot('team');
  await page.click('.esc-panel .primary');
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 5000) throw new Error('the game cost ' + paid);

  // The type room: the digits (mirrored on screen) by their ink, the card's order.
  await actAt(L.types.x, L.types.z, '🔍');
  await page.waitForSelector('.esc-type');
  await shot('types');
  const types = await page.$$eval('.esc-type', (els) => els.map((e) => [e.querySelector('i').style.background, e.querySelector('b').textContent]));
  await actAt(L.order.x, L.order.z, '🔍');
  await page.waitForSelector('.esc-ink');
  await shot('order');
  const order = await page.$$eval('.esc-ink', (els) => els.map((e) => e.style.background));
  const code = order.map((ink) => types.find(([c]) => c === ink)[1]);
  await actAt(L.keypad.x, L.keypad.z, '🔒');
  await page.waitForSelector('.esc-keys');
  // A wrong code first: the lock jams, the door stays shut.
  const wrong = code.map((d) => String((Number(d) + 1) % 10));
  for (const d of wrong) await page.click(`.esc-keys button:text-is("${d}")`);
  await page.click('.esc-panel .primary');
  await page.waitForSelector('.esc-read.bad', { timeout: 5000 });
  if (await page.evaluate(() => __mk.escape.state.run.stage) !== 0) throw new Error('a wrong code opened the door');
  await page.waitForTimeout(2200);
  for (const d of code) await page.click(`.esc-keys button:text-is("${d}")`);
  await shot('keypad');
  await page.click('.esc-panel .primary');
  await page.waitForFunction(() => __mk.escape.state.run.stage === 1, null, { timeout: 10000 });

  // The press room: the cells all three plates colour.
  await actAt(L.plates.x, L.plates.z, '🔍');
  await page.waitForSelector('.esc-clue > .esc-grid');
  await shot('plates');
  const plates = await page.$$eval('.esc-clue > .esc-grid', (els) => els.map((g) => [...g.children].map((c) => !!c.style.background)));
  const cells = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => plates.every((p) => p[i]));
  await actAt(L.pad.x - 1.2, L.pad.z, '🔒');
  await page.waitForSelector('.esc-grid.big');
  for (const i of cells) await page.click(`.esc-grid.big button:nth-child(${i + 1})`);
  await shot('pad');
  await page.click('.esc-panel .primary');
  await page.waitForFunction(() => __mk.escape.state.run.stage === 2, null, { timeout: 10000 });
  // The levers: one, then the other (alone, in time).
  await actAt(L.levers[0].x + 1, L.levers[0].z, '🕹️');
  await page.waitForTimeout(400);
  await shot('lever');
  await actAt(L.levers[1].x - 1, L.levers[1].z, '🕹️');
  await page.waitForFunction(() => __mk.escape.state.run.stage === 3, null, { timeout: 10000 });

  for (const [name, x, z] of [['room-type', 0, 9.5], ['room-press', 0, -1.5], ['room-store', 0, -11]]) { await page.evaluate(([px, pz]) => __mk.goto(px, pz, Math.PI), [x, z]); await shot(name); }
  // The store room: the arrows in page order, into the safe.
  await actAt(L.sheets.x, L.sheets.z, '🔍');
  await page.waitForSelector('.esc-sheet');
  await shot('sheets');
  const sheets = await page.$$eval('.esc-sheet', (els) => els.map((e) => [Number(e.querySelector('small').textContent.slice(2)), e.firstChild.textContent]));
  const arrows = sheets.sort((a, b) => a[0] - b[0]).map((s) => s[1]);
  await actAt(L.safe.x, L.safe.z + 1.6, '🔒');
  await page.waitForSelector('.esc-keys.dirs');
  for (const a of arrows) await page.click(`.esc-keys.dirs button:text-is("${a}")`);
  await shot('safe');
  await page.click('.esc-panel .primary');
  await page.waitForSelector('.esc-stars', { timeout: 10000 });
  await shot('out');
  const end = await page.evaluate(() => __mk.escape.state.run);
  if (end.state !== 'clear' || end.result.stars !== 3) throw new Error('ended ' + JSON.stringify(end));
  await page.click('.esc-panel .primary'); // back to the desk
  await page.waitForFunction((z) => __mk.me()[1] > z, L.walls[0], { timeout: 5000 });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('escape room: out with 3 stars, paid 5,000');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/escape-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
