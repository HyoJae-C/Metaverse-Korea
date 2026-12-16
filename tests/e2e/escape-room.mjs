// End-to-end check: the Euljiro basement escape room, alone and with no
// server (the game's own keeper: core/escape-rules.js). Make a team at the
// desk, pay, go down, read each clue off the screen the way a player would,
// solve the ten puzzles and get out.
//   npm run build && npx vite preview --port 4173 &
//   node tests/e2e/escape-room.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';

const url = process.argv[2] || 'http://localhost:4173/';
const shotDir = process.argv[3] || null;
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 900, height: 640 } });
await noServer(page); // the game's own keeper, also in CI (no-server.mjs)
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
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('a title on walking into the shop');
  const L = await page.evaluate(() => __mk.escape.layout);
  // Something to investigate by the door: the old posters.
  const poster = L.props.find((q) => q.id === 'poster');
  await actAt(poster.x + 0.8, poster.z, '🔍');
  await page.waitForSelector('.esc-story', { timeout: 5000 });
  await shot('investigate');
  await page.click('.esc-panel .sheet-x');
  // The lobby's chalkboard: the fastest teams and my own rank (none without the server, but the board draws).
  const chalk = L.props.find((q) => q.id === 'board');
  await actAt(chalk.x, chalk.z - 1, '🔍');
  await page.waitForSelector('.esc-rank', { timeout: 5000 });
  await shot('board');
  await page.click('.esc-panel .sheet-x');
  // The door down is locked until a game starts.
  await actAt(0, 14.4, '🔒');
  // The desk: make a team. The game starts at the door: paid there, opened by my own hand.
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await shot('team');
  if (await page.locator('.esc-panel .primary').count()) throw new Error('the desk still starts the game');
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  const paid = before - await page.evaluate(() => __mk.wallet.coins);
  if (paid !== 5000) throw new Error('the game cost ' + paid);
  // Through the door: the title over everything while I am set down inside, then a flash of "start!" that goes by itself.
  if (await page.evaluate(() => __mk.escape.splash) !== 'title') throw new Error('no title at the door');
  await shot('title');
  if (await page.evaluate(() => __mk.me()[1]) >= L.walls[0]) throw new Error('not through the door');
  await page.waitForFunction(() => __mk.escape.splash === 'go', null, { timeout: 6000 });
  await shot('go');
  // The situation, under the clock: open as the game starts, folded to its title by a tap, and open again by another.
  await page.waitForFunction(() => __mk.escape.brief === 'open', null, { timeout: 6000 });
  await shot('brief-open');
  await page.click('.esc-brief');
  if (await page.evaluate(() => __mk.escape.brief) !== 'folded') throw new Error('the situation does not fold');
  await shot('brief-folded');
  await page.click('.esc-brief');
  if (await page.evaluate(() => __mk.escape.brief) !== 'open') throw new Error('the situation does not open again');
  await page.click('.esc-brief');
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 5000 });
  // The memo pad keeps what I write while the game lasts, and opens over a thing being looked into (by the 📝 at the panel's top) without closing it.
  await page.click('.esc-hud button:text-is("📝")');
  await page.fill('.esc-pad textarea', '5845 / TNIRP');
  await page.click('.esc-pad .sheet-x');
  const lamp = L.props.find((q) => q.id === 'drawers');
  await actAt(lamp.x + 1.2, lamp.z, '🔍');
  await page.waitForSelector('.esc-panel .esc-story', { timeout: 5000 });
  await page.click('.esc-panel .esc-memo-btn');
  if (await page.inputValue('.esc-pad textarea') !== '5845 / TNIRP') throw new Error('the memo was not kept');
  if (!await page.isVisible('.esc-panel .esc-story')) throw new Error('the memo closed what I was looking into');
  await page.click('.esc-pad .esc-memo-btn'); // (see-through)
  if (!await page.evaluate(() => document.querySelector('.esc-pad').classList.contains('thin'))) throw new Error('the memo does not go see-through');
  await shot('memo');
  await page.click('.esc-pad .sheet-x');
  await page.evaluate(() => __mk.escape.close());
  const done = () => page.evaluate(() => __mk.escape.state.run.done);
  // The shop's own Exit in a game asks "give up?" first (and keeps me in when I say no).
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Exit/.test(b.textContent) && b.offsetParent)?.click());
  await page.waitForSelector('.esc-panel .esc-btns .chip', { timeout: 5000 });
  await page.click('.esc-panel .primary'); // keep playing
  if (!await page.evaluate(() => __mk.escape.state.run?.state === 'playing')) throw new Error('the Exit button ended the game without asking');
  // The game has its own music (when music is on), and the street's comes back after.
  if (!await page.evaluate(() => __mk.music().on)) await page.evaluate(() => document.getElementById('music-btn').click());
  await page.waitForFunction(() => __mk.music().on, null, { timeout: 5000 });
  await page.waitForFunction(() => __mk.escape.tune === 'escape-press', null, { timeout: 5000 });
  const until = (bit) => page.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 10000 });
  // Investigate a thing: stand by it (wherever it is the nearest) and press the button.
  const closeShots = new Set();
  const look = async (id) => {
    const q = L.props.find((x) => x.id === id);
    await page.evaluate(() => __mk.escape.close());
    for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) {
      await page.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
      await page.waitForTimeout(120);
      if (!/🔍|✨/.test(await page.evaluate(() => __mk.action() || ''))) continue;
      await page.evaluate(() => __mk.act());
      await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
      await page.waitForTimeout(250);
      if (await page.evaluate(() => __mk.escape.viewing) === id) {
        // A thing with a close-up is drawn alone and large at the top of its panel.
        if (['desk', 'cabinet', 'toolbox', 'typecase', 'machine', 'safe'].includes(id) && await page.evaluate(() => __mk.escape.roomId) === 'press') {
          await page.waitForFunction((x) => (__mk.escape.closeup || '').startsWith(x), id, { timeout: 10000 });
          if (!closeShots.has(id)) { closeShots.add(id); await shot('close-' + id); }
        }
        return;
      }
      await page.evaluate(() => __mk.escape.close());
    }
    throw new Error('could not reach ' + id);
  };
  // A number lock: on a thing with a close-up its own wheels are turned (the first time, one by a real tap on the picture), else the pad.
  let tapped = false;
  const type = async (digits) => {
    const want = String(digits);
    if (await page.evaluate(() => __mk.escape.dial) == null) { for (const d of want) await page.click(`.esc-keys button:text-is("${d}")`); return; }
    if (!await page.evaluate(() => __mk.escape.dialNear)) throw new Error('the view is not on the lock');
    if (!tapped) {
      tapped = true;
      await page.waitForTimeout(400);
      const box = await page.locator('.esc-closeup canvas').boundingBox();
      await shot('dial');
      await page.mouse.click(box.x + box.width * 0.5 + box.width * 0.045, box.y + box.height * 0.42);
      if (/^0+$/.test(await page.evaluate(() => __mk.escape.dial))) throw new Error('a tap on a wheel turns nothing');
    }
    await page.evaluate((want) => {
      const cur = __mk.escape.dial;
      [...want].forEach((d, i) => { for (let j = (+d - +cur[i] + 10) % 10; j > 0; j--) __mk.escape.turn(i, 1); });
    }, want);
    const got = await page.evaluate(() => __mk.escape.dial);
    if (got !== want) throw new Error(`dial reads ${got}, wanted ${want}`);
    if ((await page.textContent('.esc-read')).replace(/\s/g, '') !== want) throw new Error('the readout does not follow the wheels');
  };
  const open = () => page.click('.esc-panel .esc-btns .primary');
  const cells = (sel) => page.$$eval(sel, (rows) => rows.map((r) => [...r.children].map((c) => c.textContent)));

  // The door down has shut behind me: going back out asks first.
  await actAt(0, L.walls[0] - 1.1, '🚪');
  await page.waitForSelector('.esc-panel .chip');
  await shot('quit');
  await page.click('.esc-panel .primary'); // keep playing
  if (await page.evaluate(() => __mk.escape.state.run.state) !== 'playing') throw new Error('asking to leave ended the game');
  // 0 The office: the plate reads backwards; the mirror shows it right.
  await look('plate');
  await page.waitForSelector('.esc-flip .esc-type');
  await shot('plate');
  await look('mirror');
  const code = (await page.$$eval('.esc-type', (els) => els.map((e) => e.textContent))).join('');
  await shot('mirror');
  await look('desk');
  // A wrong code first: the lock jams, the drawer stays shut.
  await type(code.split('').map((d) => (Number(d) + 1) % 10).join(''));
  await open();
  await page.waitForSelector('.esc-read.bad', { timeout: 5000 });
  if (await done() !== 0) throw new Error('a wrong code opened the drawer');
  await page.waitForTimeout(2200);
  await type(code);
  await shot('drawer');
  await open();
  await until(1);
  // 1 The page layout: two numbers in a row add up to the same.
  await look('cabinet');
  const rows = await cells('.esc-table > div');
  const sum = rows.map((r) => r.map(Number)).find((r) => r.every((n) => n > 0)).reduce((x, y) => x + y);
  await shot('pages');
  await type(rows.filter((r) => r.includes('?')).map((r) => sum - Number(r.find((x) => x !== '?'))).join(''));
  await open();
  await until(2);
  // 2 The note in the bag shows where the key is.
  await page.click('#bag-btn');
  await page.waitForSelector('.esc-item .esc-big');
  await shot('bag');
  const memo = await page.textContent('.esc-item .esc-big');
  await look(Object.entries({ calendar: '📅', apron: '🥼', radio: '📻', phone: '☎️', trash: '🗑️' }).find(([, icon]) => memo.includes(icon))[0]);
  await until(4);
  await shot('key');
  // The key is in the bag; it opens the workshop door when used at the door.
  if (await page.evaluate(() => __mk.escape.state.run.unlocked) !== false) throw new Error('the door opened without the key being used');
  await page.evaluate(() => __mk.escape.close());
  await page.click('#bag-btn');
  await page.waitForSelector('.esc-item .primary');
  await shot('bag-key');
  await page.evaluate(() => __mk.escape.close());
  await actAt(0, L.walls[1] + 1.2, '🗝️');
  await page.waitForFunction(() => __mk.escape.state.run.unlocked === true, null, { timeout: 5000 });
  // 3 The workshop: the proof against the order.
  await look('lighttable');
  const order = (await cells('.esc-table > div')).map((r) => r[2]);
  await shot('order');
  await look('cart');
  const proof = (await cells('.esc-table > div')).map((r) => r[2]);
  await look('toolbox');
  await type(order.map((v, i) => (v !== proof[i] ? i + 1 : '')).join(''));
  await open();
  await until(8);
  // 4 The inks, in the order of the numbers on the press.
  await look('inks');
  const tins = await page.$$eval('.esc-tin', (els) => els.map((e) => [e.firstChild.textContent, e.querySelector('small').textContent]));
  await shot('tins');
  await look('machine');
  const seq = (await page.textContent('.esc-read')).split('▶').map((x) => x.trim());
  for (const n of seq) await page.click(`.esc-keys button:text-is("${tins.find((x) => x[1] === n)[0]}")`);
  await shot('press');
  await open();
  await until(16);
  // 5 The type, set backwards.
  await look('typecase');
  const word = await page.textContent('.esc-read');
  for (const ch of word.split('').reverse()) await page.click(`.esc-keys button:not([disabled]):text-is("${ch}")`);
  await shot('type');
  await open();
  await until(32);
  // 6 Six pieces of the torn order, somewhere in the workshop.
  for (const id of ['machine', 'inks', 'fuse', 'rolls', 'cutter', 'workbench', 'cart', 'lunch']) await look(id);
  await look('gate');
  // The pieces lie in a heap: drag each onto its place on the board.
  if (await page.isVisible('.esc-keys')) throw new Error('the lock shows before the order is put together');
  for (let j = 0; j < 6; j++) {
    const from = await page.locator(`.esc-tray .esc-piece[data-piece="${j}"]`).boundingBox();
    const to = await page.locator(`.esc-slot[data-slot="${j}"]`).boundingBox();
    await page.mouse.move(from.x + 40, from.y + 40);
    await page.mouse.down();
    await page.mouse.move(to.x + 42, to.y + 42, { steps: 6 });
    if (j === 5) await shot('jigsaw');
    await page.mouse.up();
  }
  await page.waitForSelector('.esc-keys');
  const no = (await page.textContent('.esc-read')).replace(/\D/g, '');
  if (no.length !== 3) throw new Error('the torn order reads ' + no);
  await shot('slip');
  await type(no);
  await open();
  await until(64);
  // 7 The press: the manual's three steps, then both levers (alone, one after the other).
  await page.click('#bag-btn');
  const manual = await page.textContent('.esc-item .esc-big');
  await shot('manual');
  const at = { '⚡': 'fuse', '📄': 'cart', '🔠': 'machine' };
  for (const icon of manual.split('▶').slice(0, 3).map((x) => x.trim())) {
    await look(at[icon]);
    const before = await page.evaluate(() => __mk.escape.state.run.step);
    await shot('step-' + at[icon]);
    if (!await page.evaluate(() => __mk.escape.haul())) throw new Error('nothing to move by hand on the ' + at[icon]); // (the part dragged to its end)
    await page.waitForFunction((n) => __mk.escape.state.run.step === n + 1, before, { timeout: 5000 });
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => __mk.escape.close());
  // The first lever by a real drag on its picture, the second by the button under it.
  await actAt(L.levers[0].x + 1, L.levers[0].z, '🕹️');
  await page.waitForFunction(() => __mk.escape.closeup === 'lever!', null, { timeout: 10000 });
  await page.waitForTimeout(500);
  await shot('lever');
  const lv = await page.locator('.esc-closeup canvas').boundingBox();
  await page.mouse.move(lv.x + lv.width * 0.5, lv.y + lv.height * 0.3);
  await page.mouse.down();
  await page.mouse.move(lv.x + lv.width * 0.5, lv.y + lv.height * 0.95, { steps: 8 });
  await page.mouse.up();
  // (The levers are not timed: the panel closes, and nothing counts down.)
  await page.waitForFunction(() => !__mk.escape.viewing, null, { timeout: 5000 });
  await page.waitForTimeout(600);
  if (/\d/.test(await page.evaluate(() => __mk.escape.count || ''))) throw new Error('the levers still count down');
  await shot('lever-pulled');
  await actAt(L.levers[1].x - 1, L.levers[1].z, '🕹️');
  await page.click('.esc-panel .esc-btns .primary');
  await until(128);
  for (const [name, x, z] of [['room-office', 0, 9.5], ['room-workshop', 0, -1.5], ['room-stairs', 0, -8.2], ['room-store', 0, -10.6], ['room-basement', 3, -14]]) { await page.evaluate(([px, pz]) => __mk.goto(px, pz, Math.PI), [x, z]); await shot(name); }
  // 8 The ledger: the line that fits the order → the safe.
  await look('ledger');
  const line = (await cells('.esc-table > div')).find((r) => r[0].endsWith(no) && r[1].endsWith(' ' + order[0]) && r[2].endsWith(' ' + order[1]));
  await shot('ledger');
  await look('safe');
  await type(line[3].replace(/\D/g, ''));
  await open();
  await until(256);
  // Two teams at once: a running game moves me to my team's own room, and the next look at the server's state (no such game here) back to the desk's.
  const deskRoom = await page.evaluate(() => __mk.netRoomName());
  await page.evaluate(() => __mk.escape.setNet('team1'));
  if (await page.evaluate(() => __mk.netRoomName()) !== deskRoom + '-team1') throw new Error('no room of the team\'s own: ' + await page.evaluate(() => __mk.netRoomName()));
  await page.waitForFunction((d) => __mk.netRoomName() === d, deskRoom, { timeout: 8000 });
  // 9 The four stamps, in the order of the work → out.
  await look('backdoor');
  const stamps = await page.$$eval('.esc-type.sm', (els) => els.map((e) => e.firstChild.textContent));
  await shot('stamps');
  await type(stamps.join(''));
  await open();
  // Out: no result yet; the back door is the way, and it comes out in the lobby, where the result shows.
  await page.waitForFunction(() => (__mk.action() || '').includes('🚪'), null, { timeout: 10000 });
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('the result before walking out');
  await page.evaluate(() => __mk.act());
  await page.waitForSelector('.esc-splash.end .esc-stars', { timeout: 10000 });
  if (await page.evaluate(() => __mk.me()[1]) <= L.walls[0]) throw new Error('not back in the lobby');
  await page.waitForTimeout(1800); // (the stars land one by one)
  await shot('out');
  const end = await page.evaluate(() => __mk.escape.state.run);
  if (end.state !== 'clear' || end.result.stars !== 3) throw new Error('ended ' + JSON.stringify(end));
  await page.click('.esc-splash.end button'); // back to the desk
  if (await page.evaluate(() => __mk.escape.splash)) throw new Error('the ending stays up');
  await page.waitForFunction((z) => __mk.me()[1] > z, L.walls[0], { timeout: 5000 });
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  // The notebook's page: no button without the server's word (this game is the browser's own), and the page itself draws.
  await page.evaluate(() => { __mk.escape.close(); document.getElementById('notes-btn').click(); });
  await page.waitForTimeout(800);
  if (!await page.evaluate(() => document.getElementById('escbook-btn').hidden)) throw new Error('the notebook offers the escape page offline');
  await page.evaluate(() => { document.getElementById('notes-panel').hidden = true; return __mk.escapeBook.show(); });
  await page.waitForFunction(() => __mk.escapeBook.open && !!document.querySelector('.esc-book-room'), null, { timeout: 5000 });
  await shot('book');
  await page.evaluate(() => __mk.escapeBook.close());
  if (/^escape/.test(await page.evaluate(() => __mk.escape.tune))) throw new Error('the game\'s music plays on after the game');
  if (process.env.FEET) console.log(JSON.stringify(await page.evaluate(() => [__mk.escape.feet, __mk.escape.layout.props.filter((q) => !__mk.escape.feet[q.id]).map((q) => q.id)])));
  // What the game opened is open in the close-up, and its parts answer a tap.
  await look('desk');
  if (await page.evaluate(() => __mk.escape.closeup) !== 'desk+') throw new Error('the desk\'s drawer is not shown open');
  if (!await page.evaluate(() => __mk.escape.poke())) throw new Error('nothing on the desk answers a tap');
  await shot('close-desk-open');
  await page.evaluate(() => __mk.escape.close());
  // Big things are reached from the front, all along their edge (the press: its long west side).
  for (const [x, z, id] of [[3.95, -3.4, 'machine'], [3.95, -2.4, 'machine'], [3.95, -4.5, 'machine'], [5.2, 0.0, 'toolbox'], [5.3, -1.4, 'workbench'], [3, 8.1, 'desk']]) {
    await page.evaluate(([px, pz]) => __mk.place(px, pz), [x, z]);
    await page.waitForTimeout(150);
    await page.evaluate(() => __mk.act());
    await page.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 }).catch(() => {});
    const got = await page.evaluate(() => __mk.escape.viewing);
    if (got !== id) throw new Error(`at ${x}, ${z}: looked into ${got}, not ${id} (${await page.evaluate(() => __mk.action() + ' ' + JSON.stringify(__mk.me()))})`);
    await page.evaluate(() => __mk.escape.close());
  }
  // The last room is a real basement: its floor is lower, down the stair.
  await page.evaluate(() => __mk.goto(3, -15, Math.PI));
  await page.waitForFunction(() => __mk.escape.y < -1.5, null, { timeout: 5000 });
  await page.evaluate(() => __mk.goto(0, -5, Math.PI));
  await page.waitForFunction(() => Math.abs(__mk.escape.y) < 0.01, null, { timeout: 5000 });
  // The frame for the rooms to come: another room's part (its rules and its
  // screens), played here in this room's walls. Two puzzles: a lock on the
  // desk, then a move of its own on the cabinet.
  await page.evaluate(() => __mk.escape.useRoom('demo', {
    strings: { en: { 'escape.demo.intro.line': 'DEMO INTRO (its own text, come with the room)' } },
    rules: {
      id: 'demo', puzzles: 2, need: [0, 1], locks: [0], mins: 9, fee: 1000, fire: 4,
      makePuzzle: () => ({ ans: ['37', null] }),
      cluesFor: (p, done, me, n, { extra }) => ({ note: 'three-seven', taps: extra.taps || 0 }),
      check: (p, k, a) => ({ right: a === p.ans[k], penalty_ms: 60000 }),
      act: (p, g, what) => (what !== 'knock' ? null : (g.done & 1) !== 1 ? { status: 'stage' } : { extra: { taps: (g.extra.taps || 0) + 1 }, set_done: (g.extra.taps || 0) + 1 >= 2 ? 2 : 0, taps: (g.extra.taps || 0) + 1 }),
    },
    createUi: (api) => ({
      holds: (id, r) => (id === 'desk' ? [api.hint('NOTE ' + r.clue.note), ...(api.ready(0) ? api.lock({ k: 0, min: 2, max: 2 }) : [])]
        : id === 'cabinet' && api.ready(1) ? [api.button('primary', 'KNOCK ' + r.clue.taps, async () => { await api.act('knock'); api.redraw(); })] : []),
      bag: (r, item) => { item('🧪', 'demo', api.hint('DEMO BAG')); return true; },
      solved: () => false,
      hintProps: () => ['desk'],
      finale: (done) => { window.__demoFinale = true; setTimeout(done, 400); }, // (the room's own last scene, then the result)
    }),
  }));
  const before2 = await page.evaluate(() => __mk.wallet.coins);
  await actAt(L.desk.x - 2.4, L.desk.z, '🗝️');
  if (!(await page.textContent('.esc-panel')).includes('DEMO INTRO')) throw new Error('the room\'s own strings did not come with it');
  await page.click('.esc-panel .primary', { timeout: 15000 });
  await page.waitForSelector('.esc-team', { timeout: 10000 });
  await page.click('.esc-panel .sheet-x');
  await actAt(0, L.walls[0] + 1.4, '🚪');
  await page.waitForTimeout(300);
  if (await page.isVisible('.spend-ask .primary').catch(() => false)) await page.click('.spend-ask .primary');
  await page.waitForSelector('.esc-hud:not([hidden])', { timeout: 10000 });
  if (before2 - await page.evaluate(() => __mk.wallet.coins) !== 1000) throw new Error('the demo room did not take its own price');
  if (await page.locator('.esc-hud .dots i').count() !== 2) throw new Error('the demo room does not show its two puzzles');
  await page.waitForFunction(() => __mk.escape.splash === 'go', null, { timeout: 6000 });
  await page.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 5000 });
  // A hint marks the thing in the room itself (a floating marker), not only on the button.
  await page.click('.esc-hud button:has-text("💡")');
  await page.click('.esc-panel .esc-lobby');
  await page.click('.esc-panel .primary');
  await page.waitForFunction(() => __mk.escape.marks === 1, null, { timeout: 5000 });
  await page.evaluate(() => { __mk.escape.close(); __mk.place(1.5, 10.5); });
  await shot('hint-mark');
  await look('desk');
  if (!(await page.textContent('.esc-panel')).includes('NOTE three-seven')) throw new Error('the demo room\'s own clue is not shown');
  const ends = await page.evaluate(() => __mk.escape.state.run.ends_at);
  await type('38');
  await open();
  await page.waitForFunction((e) => e - __mk.escape.state.run.ends_at === 60000, ends, { timeout: 5000 }); // (a wrong answer took a minute)
  await page.waitForTimeout(2200);
  await type('37');
  await open();
  await until(1);
  await page.click('#bag-btn');
  if (!(await page.textContent('.esc-panel')).includes('DEMO BAG')) throw new Error('the demo room\'s bag is not its own');
  await look('cabinet');
  await page.click('.esc-panel button:has-text("KNOCK 0")');
  await page.click('.esc-panel button:has-text("KNOCK 1")');
  await page.waitForSelector('.esc-splash.end', { timeout: 10000 });
  if (!await page.evaluate(() => window.__demoFinale)) throw new Error('the room\'s own finale did not play');
  await shot('demo-end');
  if (errors.length) throw new Error('page errors: ' + errors.join(' | '));
  ok = true;
  console.log('escape room: out with 3 stars, paid 5,000; another room\'s part plays in the frame');
} catch (e) {
  console.error('FAILED', e.message, errors);
  if (shotDir) await page.screenshot({ path: `${shotDir}/escape-failed.png` }).catch(() => {});
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
