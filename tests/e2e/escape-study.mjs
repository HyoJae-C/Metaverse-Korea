// End-to-end check: the secret study 「금비밀 박사의 비밀서재」, alone and with
// no server (the game's own keeper). Walk into the house on the lane behind
// Myeongdong, pay, and play the fifteen steps with what a player has: pull a
// book, turn the globe, walk into the four books and out again, fold the map
// under my feet, set the clock and the tank, type the four pictures, lay the
// three pages, and bring the doctor home.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-study.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
const view = process.env.VIEW ? process.env.VIEW.split('x').map(Number) : null; // VIEW=390x800 plays the room at a phone's size
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const shot = async (name) => { if (shotDir) { await page.waitForTimeout(900); await page.screenshot({ path: `${shotDir}/study-${name}.png` }); } };
const SPINES = ['red', 'blue', 'green', 'yellow', 'orange', 'violet'], CRATE = ['tall', 'short', 'thick', 'thin', 'wide'], PAGES = ['dawn', 'noon', 'dusk', 'night'];
const KEY_ICON = { moon: '☾', sun: '☀', star: '★', leaf: '☘', wave: '≈', key: '⚷', bird: '🕊', fish: '🐟', bell: '🔔', anchor: '⚓', heart: '♥', cloud: '☁' };
const KEYS = Object.keys(KEY_ICON);
const landX = (i, folds = []) => -37.4 + 1.15 + i * 3.3 - folds.filter((f) => f < i).length;
let ok = false, step = 'start';
try {
  await page.goto(url + (url.includes('?') ? '&' : '?') + 'debug&room=study' + Date.now());
  await page.click('#next-btn');
  await page.fill('#nickname', 'Reader');
  await page.click('#start-btn', { timeout: 90000 });
  await page.waitForSelector('#hud:not([hidden])', { timeout: 90000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  if (view) await page.setViewportSize({ width: view[0], height: view[1] });
  await page.evaluate(() => __mk.wallet.add(20000, 'test'));
  const before = await page.evaluate(() => __mk.wallet.coins);
  await page.evaluate(() => __mk.enter('myeongdong-study-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt(), null, { timeout: 20000 });
  await page.waitForFunction(() => __mk.escape.loaded && __mk.escape.roomId === 'study' && !!__mk.escape.layout, null, { timeout: 20000 });
  await shot('lobby');
  const layout = () => page.evaluate(() => __mk.escape.layout);
  let L = await layout();
  const actAt = async (x, z, emoji) => {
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
  if (await page.locator('.esc-hud .dots i').count() !== 15) throw new Error('the hud does not show fifteen steps');
  await shot('title');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  await shot('brief');
  await page.evaluate(() => __mk.escape.close());
  await page.mouse.click(450, 350); // (the story card: a tap closes it)
  await page.evaluate(() => __mk.escape.close());

  const clue = () => page.evaluate(() => __mk.escape.state.run.clue);
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  const clueHas = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 10000 });
  // A story scene: seen, then tapped away.
  const cut = async (name) => { await page.waitForSelector('.sd-cut', { timeout: 6000 }); await page.waitForTimeout(1500); await shot('cut-' + name); await page.click('.sd-cut').catch(() => {}); await page.waitForFunction(() => !document.querySelector('.sd-cut'), null, { timeout: 8000 }); };
  const look = async (id) => {
    L = await layout();
    const q = L.props.find((x) => x.id === id);
    if (!q) throw new Error('no prop ' + id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6], [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) {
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
  const inHand = async (k) => {
    await page.evaluate(() => __mk.escape.close());
    await page.click('#bag-btn');
    await page.click(`.esc-panel button[data-hand="${k}"]`, { timeout: 5000 });
    await page.waitForSelector(`.sd-hand[data-k="${k}"]`, { timeout: 5000 });
  };
  const useIt = () => page.click('.esc-panel button:has-text("✋")', { timeout: 5000 });
  const primary = () => page.click('.esc-panel .primary:not([data-hand])', { timeout: 5000 });
  // Into a book from the reading stand; out by the page's edge where it set me down.
  const BOOKS = ['album', 'atlas', 'sea', 'tale'];
  const into = async (k) => {
    await look('lectern');
    await page.locator('.esc-panel .sd-book').nth(BOOKS.indexOf(k)).click();
    await page.waitForFunction(() => Math.abs(__mk.me()[0]) > 12, null, { timeout: 8000 });
    await page.waitForFunction(() => !document.querySelector('.sd-cut'), null, { timeout: 8000 });
  };
  const home = async (k) => {
    L = await layout();
    await page.evaluate(() => __mk.escape.close());
    await actAt(L.worlds[k].x, L.worlds[k].z, '📖');
    await page.waitForFunction(() => Math.abs(__mk.me()[0]) < 12, null, { timeout: 8000 });
    await page.waitForFunction(() => !document.querySelector('.sd-cut'), null, { timeout: 8000 });
  };
  // A stepper's arrow (0: ◀, 1: ▶) of the nth stepper in the panel, n times; each waits for the game to answer.
  const arrow = async (nth, dir, times, read) => {
    for (let i = 0; i < times; i++) {
      const was = JSON.stringify(await read());
      await page.locator('.esc-panel .sd-step').nth(nth).locator('button').nth(dir).click();
      await page.waitForFunction(([w, src]) => JSON.stringify(eval(src)(__mk.escape.state.run.clue)) !== w, [was, read.src], { timeout: 5000 });
      await page.waitForTimeout(120);
    }
  };
  const reader = (src) => { const f = async () => eval(src)(await clue()); f.src = src; return f; };

  // 0 The bookcase: the book that is not in the old photograph. A wrong one slides back.
  step = '0 bookcase';
  let c = await clue();
  await look('photo');
  if (await page.locator('.esc-panel .sd-photo .sd-spine.gone').count() !== 1) throw new Error('the photograph does not show one empty place');
  await shot('photo');
  await look('bookcase');
  await shot('close-bookcase');
  await page.locator('.esc-panel .sd-grid .sd-spine').nth(c.odd[0] * 6 + c.odd[1]).click();
  await until(1);
  await cut('bookcase');
  await shot('bookcase-open');
  // 1 The notebook's colour, the globe's pin.
  step = '1 globe';
  await look('lectern');
  await shot('notebook');
  await look('globe');
  c = await clue();
  await arrow(0, 1, (c.pins.indexOf(c.pin) * 2 - c.globe + 16) % 16, reader('(c) => c.globe'));
  await shot('globe');
  await primary();
  await until(2);
  await inHand('bookmark');
  await look('lectern');
  await useIt();
  await clueHas(() => __mk.escape.state.run.clue.unlocked);
  await look('lectern');
  await shot('books');
  // 9 The tank and the sea (one water).
  step = '9 sea';
  await into('sea');
  await shot('sea-high');
  await look('rock');
  await look('boat');
  await primary(); // (not yet: the water is wrong)
  await page.waitForTimeout(400);
  if ((await page.evaluate(() => __mk.escape.state.run.done)) & 512) throw new Error('the wreck was reached with the water wrong');
  await home('sea');
  await look('tank');
  c = await clue();
  await arrow(0, c.stain > c.tank ? 1 : 0, Math.abs(c.stain - c.tank), reader('(c) => c.tank'));
  c = await clue();
  await arrow(1, c.cairn > c.wreck ? 1 : 0, Math.abs(c.cairn - c.wreck), reader('(c) => c.wreck'));
  await shot('tank');
  await into('sea');
  await shot('sea-set');
  await look('boat');
  await primary();
  await until(512);
  await home('sea');
  // 4 The atlas: folded on the crease between the two marks of the note.
  step = '4 atlas';
  await look('cabinet');
  await shot('note');
  await into('atlas');
  await shot('atlas');
  c = await clue();
  const crease = c.marks.indexOf(c.join[0]);
  if (c.marks[crease + 1] !== c.join[1]) throw new Error('the note\'s marks are not neighbours');
  await actAt(landX(crease) + 0.8, 0, '🗺️');
  await until(16);
  await shot('atlas-folded');
  // 5 The X where the lands met; the box, opened on the desk.
  step = '5 box';
  await look('cross');
  await primary();
  await clueHas(() => __mk.escape.state.run.clue.dug);
  await home('atlas');
  // 2 The album: what kept its colour → the spines.
  step = '2 album';
  await into('album');
  await shot('album');
  await home('album');
  await look('case0');
  c = await clue();
  for (const k of c.kept) await page.locator('.esc-panel .sd-spine.big').nth(SPINES.indexOf(k.col)).click();
  await until(4);
  // 3 The clock's key; the clock at the studio's hour.
  step = '3 clock';
  await inHand('clockKey');
  await look('clock');
  await useIt();
  await clueHas(() => __mk.escape.state.run.clue.wound);
  await look('clock');
  c = await clue();
  await arrow(0, 1, (c.door - c.clock + 12) % 12, reader('(c) => c.clock'));
  await shot('clock');
  await into('album');
  await look('studiodoor');
  await primary();
  await until(8);
  await cut('studio');
  await shot('studio');
  await home('album');
  // 5 (the rest): the small key on the desk.
  step = '5 desk';
  await inHand('smallKey');
  await look('desk');
  await useIt();
  await until(32);
  await cut('piece');
  // The crate has come (the first four are done).
  // 6 The picture book: the pages in the day's order, the branch over the stream.
  step = '6 tale';
  await page.waitForTimeout(600);
  if (await page.$('.sd-cut')) await cut('crate');
  await look('lectern');
  for (let i = 0; i < 4; i++) {
    c = await clue();
    const j = c.pages.indexOf(PAGES[i]);
    if (j === i) continue;
    await page.locator('.esc-panel .sd-row .sd-spine.big').nth(i).click();
    await page.locator('.esc-panel .sd-row .sd-spine.big').nth(j).click();
    await clueHas(([k, id]) => __mk.escape.state.run.clue.pages[k] === id, [i, PAGES[i]]);
    await page.waitForTimeout(150);
  }
  await into('tale');
  await shot('tale');
  await look('tree');
  await primary();
  await clueHas(() => __mk.escape.state.run.clue.branch);
  await inHand('branch');
  await look('stream');
  await useIt();
  await until(64);
  await shot('tale-bridge');
  // The hut on the page, its lamp lit: looking at it offers the way in, which sets me down inside.
  await look('hutdoor');
  await page.click('.esc-panel button:has-text("🚪")', { timeout: 5000 });
  await page.waitForFunction(() => __mk.me()[1] < -17 && Math.abs(__mk.me()[0] - 28) < 3, null, { timeout: 5000 });
  await shot('hut-in');
  // 7 The hut's window; the shelves in the study.
  step = '7 shelves';
  await look('hutshelf');
  await shot('hut-window');
  // 10 The little study: the bookcase with the worn floor.
  step = '10 mini';
  c = await clue();
  await look('mini');
  await page.locator('.esc-panel .sd-row .sd-spine.big').nth(c.worn).click();
  await until(1024);
  await home('tale');
  step = '7 shelves (study)';
  await look('shelves');
  c = await clue();
  for (let i = 0; i < 5; i++) for (let n = 0; n < c.window[i]; n++) {
    await page.locator('.esc-panel .sd-step').nth(4 - i).locator('button').nth(1).click();
    await clueHas(([k, v]) => __mk.escape.state.run.clue.shelves[k] === v, [i, n + 1]);
    await page.waitForTimeout(100);
  }
  await shot('shelves');
  await primary();
  await until(128);
  await cut('hearth');
  // 8 The typewriter: four pictures, from the photograph's back.
  step = '8 typewriter';
  await look('typewriter');
  await shot('close-typewriter');
  c = await clue();
  for (const k of c.order) await page.locator('.esc-panel .esc-keys button').nth(KEYS.indexOf(k)).click();
  await page.click('.esc-panel .esc-btns .primary');
  await until(256);
  // 10 (the rest): the postbox key.
  step = '10 postbox';
  await into('album');
  await inHand('postKey');
  await look('postbox');
  await useIt();
  await clueHas(() => __mk.escape.state.run.clue.page2);
  await home('album');
  // 11 The atlas on two creases at once; the way under the map.
  step = '11 under';
  await look('cabinet');
  await into('atlas');
  c = await clue();
  const want = [c.marks.indexOf(c.join2[0]), c.marks.indexOf(c.join2[2])];
  let folds = [crease];
  const tapCrease = async (i) => {
    const x = folds.includes(i) ? landX(i, folds) + 1.15 : landX(i, folds) + 0.8;
    await actAt(x, 0, '🗺️');
    await page.waitForTimeout(500);
    folds = (await clue()).folds;
  };
  if (!want.includes(crease)) { await tapCrease(crease); if (folds.length) throw new Error('the old fold did not open'); }
  for (const i of want) if (!folds.includes(i)) await tapCrease(i);
  await clueHas(() => __mk.escape.state.run.clue.under);
  await shot('atlas-two-folds');
  await look('stairs');
  await primary();
  await page.waitForFunction(() => __mk.me()[1] < -10, null, { timeout: 5000 });
  await shot('under');
  await look('stand');
  await primary();
  await until(2048);
  L = await layout();
  await page.evaluate(() => __mk.escape.close());
  await actAt(L.worlds.under.x, L.worlds.under.z, '⬆️');
  await home('atlas');
  // 12 The crate: the book that fits the gap.
  step = '12 crate';
  await look('case2');
  await shot('gap');
  await look('crate');
  c = await clue();
  await page.locator('.esc-panel .sd-row .sd-bk').nth(CRATE.indexOf(c.gap)).click();
  await until(4096);
  // 13 Three pages on the light table.
  step = '13 pages';
  await look('lighttable');
  c = await clue();
  if (!c.turns) throw new Error('the three pages are not all here');
  await shot('lighttable-first');
  // (the whole glass turns too: three pages at once, and back round)
  for (let n = 0; n < 4; n++) {
    const was = (await clue()).turns[0];
    await page.locator('.esc-panel .sd-table').click();
    await clueHas((w) => __mk.escape.state.run.clue.turns[0] !== w, was);
    await page.waitForTimeout(100);
  }
  for (let i = 0; i < 3; i++) for (let n = (4 - c.turns[i]) % 4; n > 0; n--) {
    const was = (await clue()).turns[i];
    await page.locator('.esc-panel .sd-row .sd-sheet').nth(i).click();
    await clueHas(([k, w]) => __mk.escape.state.run.clue.turns[k] !== w, [i, was]);
    await page.waitForTimeout(100);
  }
  await shot('lighttable');
  await primary();
  await until(8192);
  // 14 The pen from the safe, the drawing in the manuscript: the doctor comes home.
  step = '14 door';
  await look('safe');
  await inHand('pen');
  await look('manuscript');
  await useIt();
  await cut('doctor');
  await shot('morning');
  await page.waitForSelector('.esc-splash.end', { timeout: 12000 });
  if (await page.evaluate(() => __mk.me()[1]) <= L.walls[0]) throw new Error('not back at the desk');
  await page.waitForTimeout(1800);
  await shot('end');
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'clear') throw new Error('not out');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('secret study: out alone, paid 8,000, fifteen steps, four books walked');
} catch (e) {
  console.error('FAILED at', step, ':', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/study-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
