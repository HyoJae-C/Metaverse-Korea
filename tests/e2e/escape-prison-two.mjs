// End-to-end check of 「강철교도소」 for two at once: two players, one game on a
// pretend server (the same rules, kept here). What one does is seen by the
// other (the things in the bag, the tile, the made bed), nobody is moved by a
// teammate, the roll call passes while one of the two lies in the cell, and the
// game ends for both.
//   node tests/e2e/escape-prison-two.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';
import { rules, act, ROLL_CALLS } from '../../src/core/escape-prison-rules.js';

const url = process.argv[2] || 'http://localhost:4173/', shotDir = process.argv[3] || null;
const bad = [], errors = [];
const check = (what, good, more = '') => { console.log(good ? 'ok  ' : 'BAD ', what, good ? '' : more); if (!good) bad.push(what); };

// --- the pretend server: the shapes of supabase/120 and 132 ---
const NAMES = ['Ann', 'Ben'];
let game = null;
const view = (me) => {
  const g = game;
  if (!g || !g.in.includes(me)) return null;
  const on = g.state === 'playing';
  return { id: g.id, room: 'prison', state: g.state, leader: me === 0, me: g.in.indexOf(me), quit: false, paid: !!g.paid[me], names: g.in.map((i) => NAMES[i]), n: g.in.length, done: g.done, tries: g.tries, hints: 0, hint_max: 6, hint_lv: Array(rules.puzzles).fill(0), lens: Array(rules.puzzles).fill(null), wait_ms: 0, ends_at: g.ends,
    clue: on && g.paid[me] ? rules.cluesFor(g.puz, g.done, g.in.indexOf(me), g.in.length, { extra: g.extra }) : null, reveal: {}, result: g.state === 'clear' ? { ms: 60000, stars: 3, hints: 0, team: g.in.length, tries: g.tries, first: true } : null };
};
const reports = [];
function rpc(me, fn, a) {
  const ok = (o = {}) => ({ status: 'ok', ...o });
  switch (fn) {
    case 'escape_state': return ok({ open: true, op: true, fee: 0, mins: rules.mins, now: Date.now(), cleared: false, best_ms: null, lobbies: game?.state === 'lobby' && !game.in.includes(me) ? [{ id: game.id, leader: NAMES[0], n: game.in.length }] : [], run: view(me) });
    case 'escape_open': game = { id: 'run-1', state: 'lobby', in: [me], paid: {}, done: 0, tries: 0, extra: {}, puz: rules.makePuzzle() }; return ok({ run: game.id });
    case 'escape_join': game.in.push(me); return ok({ run: game.id });
    case 'escape_begin': Object.assign(game, { state: 'playing', ends: Date.now() + rules.mins * 60000 }); game.paid[me] = true; return ok({ run: game.id, price: 0 });
    case 'escape_enter': game.paid[me] = true; return ok({ price: 0 });
    case 'escape_act': {
      if (a.p_what === 'rollcall') reports.push([NAMES[me], a.p_arg]);
      const { extra, set_done: bits = 0, status = 'ok', ...out } = act(game.puz, { done: game.done, extra: game.extra, me: game.in.indexOf(me), n: game.in.length, now: Date.now() }, a.p_what, a.p_arg) || { status: 'bad' };
      if (status !== 'ok') return { ...out, status, done: game.done };
      if (extra) game.extra = extra;
      if (out.wrong) game.tries += 1;
      if (out.penalty_ms) game.ends -= out.penalty_ms;
      game.done |= bits;
      if (game.done === 2 ** rules.puzzles - 1) game.state = 'clear';
      return ok({ ...out, done: game.done });
    }
    default: return { status: 'bad' };
  }
}

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let L = null, step = 'start';
async function player(me) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 700 }, locale: process.env.LOCALE || 'en-US' });
  const page = await ctx.newPage();
  await noServer(page);
  page.on('pageerror', (e) => errors.push(NAMES[me] + ': ' + e.message));
  await page.exposeFunction('pretend', (fn, a) => rpc(me, fn, a));
  await page.goto(url + '?debug&weather=clear&room=prison-two' + me + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', NAMES[me]);
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.enter('itaewon-prison-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'prison' && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 60000 });
  await page.evaluate(() => { __mk.escape.testCloud = { status: 'cloud', user: { id: 'me' }, client: { rpc: async (fn, a) => ({ data: await window.pretend(fn, a), error: null }) } }; });
  L ||= await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
  return page;
}
const wait = (p, f, arg = null, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
const at = async (p, x, z, emoji) => {
  await p.evaluate(() => __mk.escape.close());
  await p.evaluate(([a, b]) => __mk.place(a, b), [x, z]);
  await p.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 15000 });
  await p.evaluate(() => __mk.act());
};
const look = async (p, id) => {
  const q = L.props.find((x) => x.id === id);
  await p.evaluate(() => __mk.escape.close());
  for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    await p.evaluate(([px, pz]) => __mk.place(px, pz), [q.x + dx, q.z + dz]);
    await p.waitForTimeout(150);
    if (!/🔍|✨/.test(await p.evaluate(() => __mk.action() || ''))) continue;
    await p.evaluate(() => __mk.act());
    await p.waitForFunction(() => __mk.escape.open, null, { timeout: 5000 });
    await p.waitForTimeout(250);
    if (await p.evaluate(() => __mk.escape.viewing) === id) return;
    await p.evaluate(() => __mk.escape.close());
  }
  throw new Error('could not reach ' + id);
};
const inHand = async (p, k) => {
  await p.evaluate(() => __mk.escape.close());
  await p.click('#bag-btn');
  await p.click(`.esc-panel button[data-hand="${k}"]`, { timeout: 5000 });
  await p.waitForSelector(`.pr-hand[data-k="${k}"]`, { timeout: 5000 });
};
const useIt = (p) => p.click('.esc-panel button[data-use]', { timeout: 5000 });
const shot = async (p, n) => { if (shotDir) await p.screenshot({ path: `${shotDir}/prison-two-${n}.png` }); };
try {
  const [a, b] = [await player(0), await player(1)];
  step = 'one team';
  await at(a, L.desk.x - 2.4, L.desk.z, '🗝️');
  await a.click('.esc-panel .primary', { timeout: 15000 });
  await a.waitForSelector('.esc-team', { timeout: 10000 });
  await at(b, L.desk.x - 2.4, L.desk.z, '🗝️');
  await b.click('.esc-panel .esc-lobby', { timeout: 15000 });
  await b.waitForSelector('.esc-team', { timeout: 10000 });
  check('both names at the desk', await wait(a, () => document.querySelectorAll('.esc-team > div').length === 2));
  for (const p of [a, b]) {
    await p.click('.esc-panel .sheet-x');
    await at(p, 0, L.walls[0] + 1.4, '🚪');
    await p.waitForSelector('.esc-hud:not([hidden])', { timeout: 15000 });
    await p.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
    await p.evaluate(() => { document.querySelector('.esc-brief')?.click(); __mk.escape.close(); });
  }
  check('both set down in the cell', (await a.evaluate(() => __mk.me()[1])) < 16 && (await b.evaluate(() => __mk.me()[1])) < 16);

  step = 'the spoon: Ann';
  await inHand(a, 'spoon');
  await look(a, 'grind');
  await useIt(a);
  check('the step is done for Ben too', await wait(b, () => (__mk.escape.state.run.done & 1) === 1));
  check('Ben\'s bag has the flat spoon', await wait(b, () => __mk.escape.state.run.clue.items.includes('flat') && !__mk.escape.state.run.clue.items.includes('spoon')));

  step = 'the tile: Ben, with the spoon Ann ground';
  const c = await b.evaluate(() => __mk.escape.state.run.clue);
  await inHand(b, 'flat');
  await look(b, 'tile');
  await useIt(b);
  await b.click(`.esc-panel button[data-tile="${4 - c.steps}"]`, { timeout: 5000 });
  check('the tile is up on Ann\'s screen', await wait(a, () => (__mk.escape.state.run.done & 2) === 2));

  step = 'down the hole: Ann alone';
  const benWas = await b.evaluate(() => __mk.me().slice(0, 2));
  await at(a, 0.6, 12.2, '⬇️');
  check('Ann is in the tunnel', await wait(a, () => __mk.me()[0] < -29, null, 8000));
  await b.waitForTimeout(1200);
  const benNow = await b.evaluate(() => __mk.me().slice(0, 2));
  check('Ben is left in the cell', Math.hypot(benWas[0] - benNow[0], benWas[1] - benNow[1]) < 0.5, JSON.stringify([benWas, benNow]));
  await shot(a, 'tunnel');

  step = 'the first roll call: Ben in the cell, the bed not made';
  const endsBefore = game.ends;
  game.ends = Date.now() + ROLL_CALLS[0] * 60000 + 1500; // (the clock jumps to just before 04:25)
  const heard = await wait(a, () => (__mk.escape.state.run.clue.calls || []).includes(1), null, 30000);
  check('the roll call is heard on both screens', heard && await wait(b, () => (__mk.escape.state.run.clue.calls || []).includes(1), null, 15000));
  check('Ben\'s screen reports first, from the bed', reports[0]?.[0] === 'Ben' && reports[0]?.[1].bed === true, JSON.stringify(reports));
  check('no minutes taken', Math.abs(game.ends - (Date.now() + ROLL_CALLS[0] * 60000)) < 30000 && game.ends > endsBefore - 46 * 60000, String(game.ends - Date.now()));
  void endsBefore;

  step = 'the second roll call: nobody in the cell, no dummy';
  await at(b, 0.6, 12.2, '⬇️');
  await wait(b, () => __mk.me()[0] < -29, null, 8000);
  const before2 = game.ends;
  game.ends = Date.now() + ROLL_CALLS[1] * 60000 + 1500;
  const set2 = game.ends;
  check('the empty bed is heard', await wait(a, () => (__mk.escape.state.run.clue.calls || []).includes(2), null, 30000));
  check('and costs three minutes', set2 - game.ends === 180000, String(set2 - game.ends));
  void before2;

  step = 'over the wall: Ann';
  game.done = 2 ** 11 - 1;
  game.extra = { ...game.extra, items: ['rope', 'tape'], dressed: true, door: true, dug: 4 };
  await a.evaluate(() => __mk.place(77, 4));
  await wait(a, () => (__mk.escape.state.run.done & 1024) === 1024, null, 15000);
  const cl = await a.evaluate(() => __mk.escape.state.run.clue);
  await inHand(a, 'rope');
  await look(a, 'wall');
  await useIt(a);
  await a.click(`.esc-panel button[data-stretch="${cl.dark}"]`, { timeout: 5000 });
  check('the end for Ann', await wait(a, () => !!document.querySelector('.esc-splash.end'), null, 15000));
  check('the end for Ben, still in the tunnel', await wait(b, () => !!document.querySelector('.esc-splash.end') || __mk.escape.state.run.state === 'clear', null, 15000));
  await a.waitForTimeout(6000);
  check('both back in the lobby', (await a.evaluate(() => __mk.me()[1])) > 16 && (await b.evaluate(() => __mk.me()[1])) > 16);
  await shot(b, 'end');
  check('no page errors', !errors.length, errors.join(' | '));
} catch (e) {
  bad.push(step + ': ' + e.message);
  console.error('FAILED at', step, ':', e.message, errors);
} finally {
  await browser.close();
}
console.log(bad.length ? `steel prison for two: ${bad.length} BAD` : 'steel prison for two: all good');
process.exit(bad.length ? 1 : 0);
