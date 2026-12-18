// End-to-end check: Night at the Shrine (신당의 밤), alone and with no server
// (the game's own keeper: core/escape-rules.js with core/escape-shaman-rules.js).
// Walk into the Bukchon shop, pay, and solve the ten puzzles through the
// room's own screens, working each answer out from what the screens show
// (the clue the game was given, as a player reads it).
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-shaman.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) { await page.waitForTimeout(900); await page.screenshot({ path: `${shotDir}/shaman-${name}.png` }); } };
const actAt = async (x, z, emoji) => {
  await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
  await page.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 10000 });
  await page.evaluate(() => __mk.act());
};
const NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const FIVE = ['blue', 'red', 'yellow', 'white', 'black'];
const nthDate = (start, wd, nth) => 1 + ((wd - start + 7) % 7) + 7 * (nth - 1);
const NAMES = { 明月: ['ㅁ', 'ㅕ', 'ㅇ', 'ㅇ', 'ㅝ', 'ㄹ'], 金玉: ['ㄱ', 'ㅡ', 'ㅁ', 'ㅇ', 'ㅗ', 'ㄱ'], 玉水: ['ㅇ', 'ㅗ', 'ㄱ', 'ㅅ', 'ㅜ'], 水月: ['ㅅ', 'ㅜ', 'ㅇ', 'ㅝ', 'ㄹ'] };
const SPLIT = { 明月: [3, 3], 金玉: [3, 3], 玉水: [3, 2], 水月: [2, 3] };
let ok = false;
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=shaman' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Escaper');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('bukchon-shrine-escape'));
  await page.waitForFunction(() => __mk.escape.loaded && !!__mk.escape.layout && __mk.escape.roomId === 'shaman', null, { timeout: 20000 });
  await shot('lobby');
  const L = await page.evaluate(() => __mk.escape.layout);
  // The desk makes the team; the game starts at the door to the house, paid there.
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 5000) throw new Error('the game cost ' + paid);
  if (await page.evaluate(() => __mk.escape.splash) !== 'title') throw new Error('no title at the door');
  await shot('title');
  if (await page.evaluate(() => __mk.me()[1]) >= L.walls[0]) throw new Error('not through the door');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  if (await page.locator('.esc-hud .dots i').count() !== 10) throw new Error('not ten puzzles on the HUD');

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const look = async (id) => {
    const q = L.props.find((x) => x.id === id);
    if (!q) throw new Error('no prop ' + id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
      await page.waitForTimeout(120);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      await page.waitForTimeout(250);
      if (await page.evaluate(() => __mk.escape.viewing) === id) return;
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  const keys = async (labels) => { for (const d of labels) await page.click(`.esc-keys button:text-is("${d}")`); };
  // A number lock on a thing with a close-up is its own wheels: the close-up must be up, then they are turned.
  const closeShots = new Set();
  const seeClose = async (id) => {
    await page.waitForFunction((x) => (__mk.escape.closeup || '').startsWith(x), id, { timeout: 10000 });
    if (!closeShots.has(id)) { closeShots.add(id); await shot('close-' + id); }
  };
  const wheels = async (want) => {
    await page.waitForFunction((n) => (__mk.escape.dial || '').length === n, want.length, { timeout: 10000 });
    await page.evaluate((w) => { const cur = __mk.escape.dial; [...w].forEach((d, i) => { for (let j = (+d - +cur[i] + 10) % 10; j > 0; j--) __mk.escape.turn(i, 1); }); }, want);
    if (await page.evaluate(() => __mk.escape.dial) !== want) throw new Error('the wheels read ' + await page.evaluate(() => __mk.escape.dial));
  };
  const open = () => page.click('.esc-panel .esc-btns .primary');

  // 0 The calendar's notes: "Nth weekday" → the last digit of each date.
  let c = await clue();
  await look('calendar');
  await shot('calendar');
  if (shotDir) for (const [name, z] of [['room-reading', 12.0], ['room-shrine', 2.4], ['room-inner', -8.6]]) {
    await page.evaluate(() => __mk.escape.close());
    await page.evaluate((zz) => { __mk.place(0, zz); __mk.cam({ yaw: 0, pitch: 0.12, dist: 2.2 }); }, z);
    await shot(name);
  }
  await look('fortuneTable');
  await seeClose('fortuneTable');
  await wheels(c.notes.map((x) => String(nthDate(c.calendar.start, x.wd, x.nth))).join(''));
  await open();
  await until(1);
  // The charm's five loose pieces can be found before any puzzle (Yozi 2026-12-11).
  for (const id of ['cushions', 'riceTray', 'coins', 'tv', 'phone', 'lamp', 'shoeShelf', 'kettle']) await look(id);
  c = await clue();
  if (c.charm?.pieces !== 5 || c.charm.digits) throw new Error('five loose charm pieces, no numbers yet: ' + JSON.stringify(c.charm));
  // 1 Today's clients and their animals → the sticks.
  await look('sticks');
  await seeClose('sticks');
  for (const x of c.clients) await page.locator('.shm-sticks button').nth(x.animal).click();
  await shot('sticks');
  await open();
  await until(2);
  // The pot gave a key: it opens the wardrobe (the sixth piece and the matches).
  await look('wardrobe');
  await page.locator('.esc-panel button', { hasText: '🗝️' }).click();
  await page.waitForFunction(() => __mk.escape.state.run?.clue?.used?.wardrobe, null, { timeout: 10000 });
  // 2 The charm: its numbers open the shrine door.
  c = await clue();
  if (!c.charm?.digits) throw new Error('the charm is not whole after searching the room');
  await page.click('#bag-btn');
  await page.waitForSelector('.shm-charm');
  await shot('charm');
  await look('shrineDoor');
  await seeClose('shrineDoor');
  await keys(c.charm.digits.map((d) => NUMS[d - 1]));
  await open();
  await until(4);
  // Through the open shrine door, the shrine's far wall stands (each room's walls drawn from next door too).
  await page.evaluate(() => __mk.escape.close());
  await page.evaluate(() => { __mk.place(0, 4.6); __mk.cam({ yaw: 0, pitch: 0.02, dist: 1.2 }); });
  await page.waitForTimeout(1500);
  await shot('through-door');
  // 3 The five flags: each colour's direction (the painting), north (the compass).
  c = await clue();
  await look('generals');
  await look('compass');
  await shot('compass');
  const north = c.shrine.north;
  const slotOf = { blue: (1 + north) % 4, red: (2 + north) % 4, yellow: 4, white: (3 + north) % 4, black: north };
  await look('flags');
  await seeClose('flags');
  for (const [i, color] of FIVE.entries()) {
    await page.locator('.esc-panel .shm-flags button').nth(i).click();
    await page.locator('.esc-panel .shm-plan .hole').nth(slotOf[color]).click();
  }
  await until(8);
  await shot('flags');
  // 4 In the dark four things moved: each hides a piece of the birth slip.
  await page.waitForTimeout(3400);
  c = await clue();
  await shot('moved');
  for (const id of c.movedIds) await look(id);
  await until(16);
  // 5 The slip's month, day and hour (the period's first hour, from the book's table) → the chest.
  c = await clue();
  await look('book');
  await shot('book');
  const p2 = (n) => String(n).padStart(2, '0');
  await look('chest');
  await seeClose('chest');
  await wheels(p2(c.slip.month) + p2(c.slip.day) + p2((23 + 2 * c.slip.si) % 24));
  await open();
  await until(32);
  // Board 길 in the altar drawer: two picture cards that mean 吉 (scholar 士 + mouth 口) → the fan.
  const board = async (cards) => {
    for (const id of cards) await page.locator(`.esc-panel .shm-cards .shm-card[aria-label="${id}"]`).click();
    await page.evaluate(() => { const p = document.querySelector('.esc-panel'); p.scrollTop = p.scrollHeight; });
    await shot('board-' + cards.join('-'));
    await open();
  };
  await look('altar');
  await board(['scholar', 'mouth']);
  await page.waitForFunction(() => __mk.escape.state.run?.clue?.used?.altar, null, { timeout: 10000 });
  // 6 The fan's numbers → ring the bell that many times, four times over.
  c = await clue();
  await look('bell');
  await seeClose('bell');
  for (const [i, n] of c.fan.entries()) {
    for (let j = 0; j < n; j++) await page.click('.shm-bell');
    if (i < 3) await page.locator('.esc-panel .esc-btns button').nth(0).click();
  }
  await shot('bell');
  await open();
  await until(64);
  // The inner house's door: board 흉, two cards whose shapes make 凶 (cup 凵 + X).
  await page.evaluate(() => __mk.escape.close());
  await actAt(0, -7.3, '🎴');
  await page.waitForFunction(() => __mk.escape.viewing === 'innerBoard', null, { timeout: 5000 });
  await board(['cup', 'cross']);
  await page.waitForFunction(() => __mk.escape.state.run?.clue?.used?.inner, null, { timeout: 10000 });
  // 7 One pair of shoes too many: where the child's stand.
  c = await clue();
  await shot('shoes');
  await look(c.shoes.spot);
  await until(128);
  // 8 The diary's riddles give the name's Hanja; set it in jamo on the tablet.
  c = await clue();
  await look('diary');
  await shot('diary');
  const hanja = c.diary.pages.slice(0, 2).join('');
  // The diary says how the grandmother rang for the child; ringing so brings her shadow, who writes the name.
  const ring = await page.evaluate(() => { const KO = { 한: 1, 두: 2, 세: 3, 네: 4 }; const m = [...document.querySelectorAll('.shm-diary')].map((d) => d.textContent).join(' ').match(/방울을 (.) 번 흔들고.*다시 (.) 번/); return m && [KO[m[1]], KO[m[2]]]; });
  if (!ring) throw new Error('the diary does not say how to ring');
  for (let i = 0; i < ring[0]; i++) await page.click('.shm-bell');
  await page.click('.shm-counts + div button:nth-child(1)');
  for (let i = 0; i < ring[1]; i++) await page.click('.shm-bell');
  await page.click('.shm-counts + div button:nth-child(3)');
  await page.waitForSelector('.shm-cut', { timeout: 5000 });
  await page.waitForTimeout(8200);
  await shot('granny');
  await page.click('.shm-cut');
  await page.waitForSelector('.shm-cut', { state: 'detached', timeout: 5000 });
  await look('diary');
  if (!(await page.evaluate((h) => [...document.querySelectorAll('.shm-diary')].some((d) => [...h].every((ch) => d.textContent.includes(ch))), hanja))) throw new Error('the name is not left on the paper door');
  await shot('diary-after');
  const want = NAMES[hanja], split = SPLIT[hanja];
  // Board 화 seals the tablet: 禍 = altar 礻 + pouting mouth 咼 (the page of radicals in the cabinet).
  await look('jagae');
  await shot('okpyeon');
  await look('tablet');
  await board(['jesa', 'pout']);
  await page.waitForFunction(() => __mk.escape.state.run?.clue?.used?.hwa, null, { timeout: 10000 });
  await look('tablet');
  const used = new Set();
  for (const [k, j] of want.entries()) {
    const block = k < split[0] ? 0 : 1, part = k < split[0] ? k : k - split[0];
    const i = c.diary.tiles.findIndex((x, n) => x === j && !used.has(n));
    used.add(i);
    await page.locator('.shm-tiles button').nth(i).click();
    await page.locator('.shm-name > div').nth(block).locator('button').nth(part).click();
  }
  await shot('name');
  await open();
  await until(256);
  await page.waitForTimeout(1800); // (the face in the mirror)
  // 9 Born on a weekday: light the candles round the cycle from its element; then the circle.
  c = await clue();
  const from = [null, null, 1, 4, 0, 3, 2][c.born.day];
  await look('altar');
  await seeClose('altar');
  for (let i = 0; i < 5; i++) await page.locator('.shm-candles button').nth((from + i) % 5).click();
  await shot('candles');
  await open();
  await page.waitForFunction(() => __mk.escape.state.run.clue?.born?.lit, null, { timeout: 5000 });
  // Board 복 on the paper: the animals, each turned upright, set where 福's strokes go.
  await look('circle');
  const AT = [[2, 0], [0, 2], [3, 3], [1, 5], [5, 6], [8, 0], [9, 2], [8, 6]]; // (the right rabbit a row low: the side strokes have leeway)
  for (const [i, [x, y]] of AT.entries()) {
    const piece = () => page.locator(`.esc-panel .shm-piece[data-piece="${i}"]`);
    await piece().click();
    for (let n = 0; n < 4 && await piece().getAttribute('data-rot') !== '0'; n++) await piece().click();
    await page.locator(`.esc-panel .shm-grid i[data-cell="${x},${y}"]`).click();
  }
  await page.evaluate(() => { const p = document.querySelector('.esc-panel'); p.scrollTop = 0; });
  await shot('bok');
  await open();
  await page.waitForFunction(() => __mk.escape.state.run?.clue?.used?.bok, null, { timeout: 10000 });
  await page.evaluate(() => __mk.escape.close());
  await actAt(L.circle.x, L.circle.z, '⭕');
  // Out: the paper burns, the gate opens, then the result.
  await page.waitForTimeout(2800);
  await shot('gate');
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('the result before the gate opened');
  await page.waitForSelector('.esc-splash.end', { timeout: 10000 });
  await page.waitForTimeout(1800);
  await shot('end');
  await page.click('.esc-splash.end button');
  await page.waitForFunction((z) => __mk.me()[1] > z, L.walls[0], { timeout: 5000 });
  if (await page.evaluate(() => __mk.escape.state.run?.state ?? __mk.escape.state.cleared) === 'playing') throw new Error('still playing');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('shaman room: out alone, paid 5,000, ten puzzles through the screens');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/shaman-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
