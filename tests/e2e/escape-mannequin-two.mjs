// End-to-end check of 「눈 떼지 마」 for two at once: two browsers, one game on a
// pretend server (the same rules, kept here). Each sees the other in the mall;
// a mannequin stands still while either of them looks at it; what one does is
// done for both; one of them moves the mannequins, and both see them in the
// same places; when that one leaves, the other carries on.
//   node tests/e2e/escape-mannequin-two.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
import { rules, act } from '../../src/core/escape-mannequin-rules.js';

const url = process.argv[2] || 'http://localhost:4173/', shotDir = process.argv[3] || null;
const bad = [], errors = [], NAMES = ['Ann', 'Ben'];
const check = (what, good, more = '') => { console.log(good ? 'ok  ' : 'BAD ', what, good ? '' : more); if (!good) bad.push(what); };
// --- the pretend server: the shapes of supabase/120 and 132 ---
let game = null;
const view = (me) => {
  const g = game;
  if (!g || !g.in.includes(me)) return null;
  return { id: g.id, room: 'mannequin', state: g.state, leader: me === 0, me: g.in.indexOf(me), quit: false, paid: !!g.paid[me], names: g.in.map((i) => NAMES[i]), n: g.in.length, done: g.done, tries: g.tries, hints: 0, hint_max: 6, hint_lv: Array(rules.puzzles).fill(0), lens: Array(rules.puzzles).fill(null), wait_ms: 0, ends_at: g.ends,
    clue: g.state === 'playing' && g.paid[me] ? rules.cluesFor(g.puz, g.done, 1, g.in.length, { extra: g.extra }) : null, reveal: {}, result: g.state === 'clear' ? { ms: 60000, stars: 3, hints: 0, team: g.in.length, tries: g.tries, first: true } : null };
};
function rpc(me, fn, a) {
  const ok = (o = {}) => ({ status: 'ok', ...o });
  switch (fn) {
    case 'escape_state': return ok({ open: true, op: true, fee: 0, mins: rules.mins, now: Date.now(), cleared: false, best_ms: null, lobbies: game?.state === 'lobby' && !game.in.includes(me) ? [{ id: game.id, leader: NAMES[0], n: game.in.length }] : [], run: view(me) });
    case 'escape_open': game = { id: 'run-1', state: 'lobby', in: [me], paid: {}, done: 0, tries: 0, extra: {}, puz: rules.makePuzzle() }; return ok({ run: game.id });
    case 'escape_join': game.in.push(me); return ok({ run: game.id });
    case 'escape_begin': Object.assign(game, { state: 'playing', ends: Date.now() + rules.mins * 60000 }); game.paid[me] = true; return ok({ run: game.id, price: 0 });
    case 'escape_enter': game.paid[me] = true; return ok({ price: 0 });
    case 'escape_act': {
      const { extra, set_done: bits = 0, status = 'ok', ...out } = act(game.puz, { done: game.done, extra: game.extra }, a.p_what, a.p_arg) || { status: 'bad' };
      if (status !== 'ok') return { ...out, status, done: game.done };
      if (extra) game.extra = extra;
      if (out.wrong) game.tries += 1;
      game.done |= bits;
      if (game.done === 2 ** rules.puzzles - 1) game.state = 'clear';
      return ok({ ...out, done: game.done });
    }
    default: return { status: 'bad' };
  }
}
const launch = () => chromium.launch({ executablePath: process.env.CHROME || process.env.E2E_CHROMIUM || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const browsers = [], pages = [], ROOM = 'mannequin-two' + Date.now();
let L = null, step = 'start';
async function player(me) {
  const browser = await launch(); browsers.push(browser);
  const ctx = await browser.newContext({ viewport: { width: 480, height: 360 }, locale: 'en-US' });
  await useFakeRealtime(ctx, NAMES[me]);
  await ctx.route(/\.supabase\.co\//, (r) => r.abort('internetdisconnected')); // (no server but the pretend one)
  const page = await ctx.newPage(); pages[me] = page;
  page.on('pageerror', (e) => errors.push(NAMES[me] + ': ' + e.message));
  await page.exposeFunction('pretend', (fn, a) => rpc(me, fn, a));
  await page.goto(url + '?debug&weather=clear&room=' + ROOM);
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', NAMES[me]);
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForSelector('#hud:not([hidden])', { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => __mk.enter('dongdaemun-mannequin-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'mannequin' && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 60000 });
  await page.evaluate(() => { __mk.escape.testCloud = { status: 'cloud', user: { id: 'me' }, client: { rpc: async (fn, a) => ({ data: await window.pretend(fn, a), error: null }) } }; });
  L ||= await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
  return page;
}
const wait = (p, f, arg = null, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
const at = async (p, x, z, emoji) => {
  await p.evaluate(() => __mk.escape.close());
  await p.evaluate(([a, b]) => __mk.place(a, b), [x, z]);
  await p.waitForFunction((e) => (__mk.action() || '').includes(e), emoji, { timeout: 15000 });
  await p.evaluate((e) => { __mk.act(); const o = [...document.querySelectorAll('#hud button')].find((b) => /^\s*1/.test(b.textContent) && b.textContent.includes(e)); o?.click(); }, emoji); // (somebody near: a list to choose from)
};
const men = (p) => p.evaluate(() => T.S.men.map((m) => [m.x, m.z] + '').join(' '));
try {
  const [a, b] = await Promise.all([player(0), player(1)]);
  step = 'one team';
  await at(a, L.desk.x - 2.4, L.desk.z, '🗝️');
  await a.click('.esc-panel .primary', { timeout: 15000 });
  await a.waitForSelector('.esc-team', { timeout: 10000 });
  await at(b, L.desk.x - 2.4, L.desk.z, '🗝️');
  await b.click('.esc-panel .esc-lobby', { timeout: 15000 });
  await b.waitForSelector('.esc-team', { timeout: 10000 });
  check('both names at the desk', await wait(a, () => document.querySelectorAll('.esc-team > div').length === 2));
  for (const p of [a, b]) {
    await p.evaluate(() => document.querySelector('.esc-panel .sheet-x').click());
    await at(p, 0, L.walls[0] + 1.4, '🚪');
    await p.waitForFunction(() => !!__mk.escape.ui?.stage, null, { timeout: 60000 });
    await p.evaluate(() => { globalThis.T = __mk.escape.ui.stage.test; });
  }
  step = 'they see each other';
  check('Ann sees Ben', await wait(a, () => T.V.length === 2));
  check('Ben sees Ann', await wait(b, () => T.V.length === 2));
  const leads = [await a.evaluate(() => T.lead()), await b.evaluate(() => T.lead())];
  check('one of them moves the mannequins', leads[0] !== leads[1], String(leads));
  await b.evaluate(() => { T.p.x = 11; T.p.z = 19; T.p.yaw = 1; });
  check('Ben walks on Ann\'s screen', await wait(a, () => Math.abs(T.V[1].x - 11) < 0.1 && Math.abs(T.V[1].yaw - 1) < 0.05));
  if (shotDir) { await a.evaluate(() => { T.p.x = 9; T.p.z = 19; T.p.yaw = Math.PI / 2; }); await a.waitForTimeout(700); await a.screenshot({ path: `${shotDir}/mannequin-two.png` }); }
  step = 'what one does, both have';
  await a.evaluate(() => { T.win('torch'); T.win('open'); });
  check('the gate is open for Ben', await wait(b, () => T.S.open));
  check('the server knows it once', await wait(a, () => (__mk.escape.state.run.done & 1) === 1) && game.tries === 0, String(game.tries));
  step = 'eyes';
  // Ann looks at a mannequin, Ben looks away: it stands still; Ann looks away too: it comes.
  const spot = (p, x, z, yaw) => p.evaluate(([a1, b1, c]) => { T.p.x = a1; T.p.z = b1; T.p.yaw = c; }, [x, z, yaw]);
  await spot(a, 12, 13.5, Math.PI); await spot(b, 10, 12, Math.PI);
  check('it follows them out of the first room', await wait(a, () => T.S.men[0].z <= 16, null, 30000));
  await spot(b, 10, 12, Math.PI);
  let m0; // (it may take a step while Ann turns to it: look again)
  for (let k = 0; k < 6; k++) { m0 = await a.evaluate(() => { const m = T.S.men[0]; T.p.x = 12; T.p.z = 14; T.p.yaw = Math.atan2(m.x - 12, m.z - 14); return [m.x, m.z]; }); await a.waitForTimeout(700); if ((await men(a)).startsWith(String(m0)) && (await men(b)).startsWith(String(m0)) && await a.evaluate(() => T.iSee(T.S.men[0]))) break; }
  await a.waitForTimeout(2500);
  const [s0, s1] = [await men(a), await men(b)];
  check('it is held by Ann\'s eyes, on both screens', s0 === s1 && s0.startsWith(String(m0)) && await b.evaluate(() => T.S.men[0].seen), `${s0} / ${s1}`);
  await spot(b, 13, 5, Math.PI); await spot(a, 12, 5, Math.PI);
  check('nobody looks: it comes', await wait(a, ([x, z]) => T.S.men[0].x !== x || T.S.men[0].z !== z, m0, 15000));
  await spot(a, 12, 15, Math.PI); await a.waitForTimeout(1500);
  await a.evaluate(() => { T.dark(0); });
  await b.waitForTimeout(1500);
  check('the same places on both screens', (await men(a)) === (await men(b)), (await men(a)) + ' / ' + (await men(b)));
  step = 'hands';
  await b.evaluate(() => { T.advance(9); }); // (as if they had got to the photo booth)
  await b.evaluate(() => { T.win('lamp'); });
  check('the lamp is lit for Ann', await wait(a, () => T.S.lamp && T.S.deep, null, 30000));
  await spot(a, 13, -1, Math.PI); await spot(b, 13, -4, Math.PI);
  await b.evaluate(() => { const c = document.querySelectorAll('.mq-joints button'); c[1].click(); });
  check('a joint turned by Ben is turned for Ann', await wait(a, () => T.hands.j[1] === 1));
  step = 'one goes';
  const first = leads[0] ? a : b, second = leads[0] ? b : a;
  await first.close();
  check('the other moves the mannequins now', await wait(second, () => T.V.length === 1 && T.lead(), null, 40000));
  await second.evaluate(() => { T.advance(17); T.win('kid'); T.win('out'); });
  check('and gets out', await wait(second, () => __mk.escape.state.run?.state === 'clear', null, 20000), JSON.stringify([game.done, game.extra]));
  check('no page errors', !errors.length, errors.join(' | '));
} catch (e) {
  bad.push(step + ': ' + e.message);
  if (shotDir) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${shotDir}/mannequin-two-failed${i}.png` }).catch(() => {});
  console.error('FAILED at', step, ':', e.message, errors);
} finally { await Promise.all(browsers.map((x) => x.close())); }
console.log(bad.length ? `눈 떼지 마 for two: ${bad.length} BAD` : '눈 떼지 마 for two: all good');
process.exit(bad.length ? 1 : 0);
