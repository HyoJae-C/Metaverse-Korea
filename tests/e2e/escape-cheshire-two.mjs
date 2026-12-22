// End-to-end check of 「웃음이 남은 자리」 for two at once: two players, one
// game on a pretend server (the same rules, kept here), each on their own
// way: what one does is seen by the other, nobody is moved by a teammate,
// and the game ends for both.
//   node tests/e2e/escape-cheshire-two.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { noServer } from './no-server.mjs';
import { part2 } from './escape-cheshire-garden.mjs';
import { part3 } from './escape-cheshire-court.mjs';
import { rules, act } from '../../src/core/escape-cheshire-rules.js';

const url = process.argv[2] || 'http://localhost:4173/', shotDir = process.argv[3] || null;
const bad = [], errors = [];
const check = (what, good, more = '') => { console.log(good ? 'ok  ' : 'BAD ', what, good ? '' : more); if (!good) bad.push(what); };

// --- the pretend server: the shapes of supabase/120 and 126 ---
const NAMES = ['Ann', 'Ben'];
let game = null;
const view = (me) => {
  const g = game;
  if (!g || !g.in.includes(me)) return null;
  const on = g.state === 'playing';
  return { id: g.id, room: 'cheshire', state: g.state, leader: me === 0, me: g.in.indexOf(me), quit: false, paid: !!g.paid[me], names: g.in.map((i) => NAMES[i]), n: g.in.length, done: g.done, tries: g.tries, hints: 0, hint_max: 6, hint_lv: Array(rules.puzzles).fill(0), lens: Array(rules.puzzles).fill(null), wait_ms: 0, ends_at: g.ends,
    clue: on && g.paid[me] ? rules.cluesFor(g.puz, g.done, 0, 1, { extra: g.extra }) : null, reveal: {}, result: g.state === 'clear' ? { ms: 60000, stars: 3, hints: 0, team: g.in.length, tries: g.tries, first: true } : null };
};
function rpc(me, fn, a) {
  const ok = (o = {}) => ({ status: 'ok', ...o });
  switch (fn) {
    case 'escape_state': return ok({ open: true, op: false, fee: 0, mins: rules.mins, now: Date.now(), cleared: false, best_ms: null, lobbies: game?.state === 'lobby' && !game.in.includes(me) ? [{ id: game.id, leader: NAMES[0], n: game.in.length }] : [], run: view(me) });
    case 'escape_open': game = { id: 'run-1', state: 'lobby', in: [me], paid: {}, done: 0, tries: 0, extra: {}, puz: rules.makePuzzle() }; return ok({ run: game.id });
    case 'escape_join': game.in.push(me); return ok({ run: game.id });
    case 'escape_begin': Object.assign(game, { state: 'playing', ends: Date.now() + rules.mins * 60000 }); game.paid[me] = true; return ok({ run: game.id, price: 0 });
    case 'escape_enter': game.paid[me] = true; return ok({ price: 0 });
    case 'escape_act': {
      const { extra, set_done: bits = 0, status = 'ok', ...out } = act(game.puz, { done: game.done, extra: game.extra }, a.p_what, a.p_arg) || { status: 'bad' };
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

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: process.env.GPU ? ['--use-angle=d3d11'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let L = null, step = 'start';
async function player(me) {
  const ctx = await browser.newContext({ viewport: { width: 1000, height: 700 }, locale: process.env.LOCALE || 'en-US' });
  const page = await ctx.newPage();
  await noServer(page);
  page.on('pageerror', (e) => errors.push(NAMES[me] + ': ' + e.message));
  await page.exposeFunction('pretend', (fn, a) => rpc(me, fn, a));
  await page.goto(url + '?debug&weather=clear&escape=cheshire&room=two' + me + Date.now());
  await page.click('#next-btn', { timeout: 120000 });
  await page.fill('#nickname', NAMES[me]);
  await page.evaluate(() => setTimeout(() => document.getElementById('start-btn').click(), 0));
  await page.waitForFunction(() => window.__mk?.escape?.loaded && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 180000 });
  if (await page.isVisible('#welcome-panel')) await page.click('#welcome-close');
  await page.evaluate(() => { __mk.escape.testCloud = { status: 'cloud', user: { id: 'me' }, client: { rpc: async (fn, a) => ({ data: await window.pretend(fn, a), error: null }) } }; });
  L ||= await page.evaluate(() => JSON.parse(JSON.stringify(__mk.escape.layout)));
  return page;
}
const wait = (p, f, arg = null, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false);
const zone = (p, z, ms = 20000) => wait(p, (q) => __mk.escape.ui.scene.zone === q && !document.querySelector('.ch-iris'), z, ms);
const press = async (p, text) => { await p.waitForFunction((e) => (__mk.action() || '').includes(e), text, { timeout: 20000 }); await p.evaluate(() => __mk.act()); };
const at = async (p, x, z, text) => { await p.evaluate(([a, b]) => __mk.place(a, b), [x, z]); await press(p, text); };
const S = (p) => p.evaluate(() => { const b = __mk.escape.ui.scene; return { ...b.S, zone: b.zone }; });
const shot = async (p, n) => { if (shotDir) await p.screenshot({ path: `${shotDir}/cheshire-two-${n}.png` }); };
const words = (await import(`../../src/i18n/escape/cheshire/${(process.env.LOCALE || 'en').startsWith('ko') ? 'ko' : 'en'}.js`)).default;
const T = (k) => words['escape.cheshire.ui.' + k];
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
  await shot(a, 'desk');
  for (const p of [a, b]) {
    await p.click('.esc-panel .sheet-x');
    await at(p, 0, L.walls[0] + 1.4, '🚪');
    await p.waitForSelector('.esc-hud:not([hidden])', { timeout: 15000 });
    await p.waitForFunction(() => !document.querySelector('.esc-splash'), null, { timeout: 12000 });
  }
  await a.waitForTimeout(2200);
  for (const p of [a, b]) await p.evaluate(() => document.querySelector('.esc-brief')?.click());
  check('yellow hair first, then green', await a.evaluate(() => __mk.look().dye) === 'team-yellow' && await wait(b, () => __mk.look().dye === 'team-green'));

  step = 'the chair: by Ben';
  await at(b, L.chair.x + 0.9, L.chair.z + 0.4, '🪑');
  await b.evaluate(() => __mk.goto(0.1, 49.2, Math.PI / 2));
  await b.waitForTimeout(800);
  await press(b, T('pushIn'));
  check('Ann sees the chair pushed in', await wait(a, (q) => Math.hypot(__mk.escape.ui.scene.S.chairX - q.x, __mk.escape.ui.scene.S.chairZ - q.z) < 0.1, L.slotIn));
  await shot(a, 'mate-tidy');
  check('the cat comes for both', await wait(a, () => __mk.escape.ui.draft.smile1, null, 40000) && await wait(b, () => __mk.escape.ui.draft.smile1, null, 40000));
  for (const p of [a, b]) await wait(p, () => !__mk.escape.ui.scene.catOn, null, 20000);

  step = 'up on it: Ann';
  await a.evaluate(() => __mk.place(0.5, 49.9));
  await press(a, T('grab'));
  await a.evaluate(() => __mk.goto(-2.2, 45.3, Math.PI));
  await a.waitForTimeout(900);
  await press(a, T('drop'));
  await b.evaluate(() => __mk.place(2.5, 48.5));
  const was = await b.evaluate(() => __mk.pose().slice(1, 3));
  await press(a, T('climb'));
  check('the step is done for Ben too', await wait(b, () => (__mk.escape.state.run.done & 1) === 1));
  await b.waitForTimeout(1200);
  const now = await b.evaluate(() => __mk.pose().slice(1, 3));
  check('Ben is left where he was', Math.hypot(was[0] - now[0], was[1] - now[1]) < 0.5, JSON.stringify([was, now]));
  check('the chair stands at the cabinet for Ben', await b.evaluate((q) => Math.hypot(__mk.escape.ui.scene.S.chairX - q.x, __mk.escape.ui.scene.S.chairZ - q.z) < 0.1, L.chair));

  step = 'through the little door: Ann';
  const panel = async (p, text) => p.locator('.esc-panel button', { hasText: text }).first().click({ timeout: 8000 });
  await press(a, T('shelf'));
  await a.waitForTimeout(1000);
  await panel(a, T('push')); await panel(a, T('liftCup')); await panel(a, T('at.sill'));
  await wait(a, () => __mk.escape.state.run.clue.prop);
  await a.waitForTimeout(700);
  await panel(a, T('drink'));
  check('Ann is small', await zone(a, 'shelf'));
  await at(a, L.door.x, L.door.z + 0.9, T('through'));
  check('Ann is inside the cabinet', await zone(a, 'way'));
  await a.evaluate(([x, z]) => __mk.place(x, z), [L.wayOut.x, L.wayOut.z + 0.6]);
  await zone(a, 'table');
  await at(a, L.ladders.down.x, L.ladders.down.z, T('ladderDown'));
  check('Ann is down on the floor', await wait(a, () => !__mk.escape.ui.scene.S.rung && __mk.escape.y < -5));
  await at(a, L.ladders.up.x, L.ladders.up.z, T('ladderUp'));
  check('Ann is on the table', await wait(a, () => !__mk.escape.ui.scene.S.rung && Math.abs(__mk.escape.y) < 0.1));
  await b.waitForTimeout(2500);
  check('Ben is still in the tea house', (await S(b)).zone === 'tea', JSON.stringify(await S(b)));
  await shot(b, 'mate-through');

  step = 'Ben follows';
  await at(b, L.chair.x + 0.8, L.chair.z + 0.5, T('climb'));
  await press(b, T('shelf'));
  await b.waitForTimeout(1000);
  await panel(b, T('drink'));
  check('Ben is small', await zone(b, 'shelf'));
  await at(b, L.door.x, L.door.z + 0.9, T('through'));
  check('Ben is inside the cabinet', await zone(b, 'way'));
  await b.evaluate(([x, z]) => __mk.place(x, z), [L.wayOut.x, L.wayOut.z + 0.6]);
  await zone(b, 'table');
  await at(b, L.ladders.down.x, L.ladders.down.z, T('ladderDown'));
  check('Ben is down on the floor', await wait(b, () => !__mk.escape.ui.scene.S.rung && __mk.escape.y < -5));
  await at(b, L.ladders.up.x, L.ladders.up.z, T('ladderUp'));
  check('Ben is on the table', await wait(b, () => !__mk.escape.ui.scene.S.rung && Math.abs(__mk.escape.y) < 0.1));
  for (const p of [a, b]) { await wait(p, () => __mk.escape.ui.draft.smile2, null, 40000); await wait(p, () => !__mk.escape.ui.scene.busy, null, 40000); }

  step = 'the bowl: Ben, large';
  await at(b, L.tableTea.x - 1.8, L.tableTea.z + 1, T('eat'));
  await zone(b, 'party');
  await at(b, L.rack.x + 1.1, L.rack.z, '🔍');
  await b.waitForTimeout(900);
  await b.click('.esc-panel button[data-bowl="brass"]');
  await b.evaluate(([x, z]) => __mk.place(x, z), [L.bowl.x + 0.1, -5.1]);
  await b.waitForTimeout(400); // (the same button is there everywhere)
  await press(b, T('setBowl'));
  check('Ann sees the new bowl', await wait(a, () => __mk.escape.ui.scene.S.bowl === 'brass'));
  check('Ann is still small', (await S(a)).zone === 'table');

  step = 'the tray: Ann, with the cord pulled by Ben';
  await a.evaluate((z) => __mk.goto(0, z, Math.PI), L.cord.z + 8.6);
  await wait(a, () => __mk.escape.ui.scene.S.angle > 0.18);
  const walk = async (p, f, ms) => { await p.keyboard.down('ArrowUp'); const g = await wait(p, f, null, ms); await p.keyboard.up('ArrowUp'); return g; };
  check('Ann walks up the tray', await walk(a, () => Math.abs(__mk.pose()[2] - __mk.escape.layout.cord.z) < 0.6, 8000));
  await at(b, -0.1, -5.5, T('pull'));
  check('the water runs for Ann', await wait(a, () => __mk.escape.ui.scene.S.angle < -0.17, null, 15000), JSON.stringify(await S(a)));
  await shot(a, 'mate-pull');
  await walk(a, () => __mk.escape.ui.draft?.arrived, 10000);
  check('Ann is across', await wait(a, () => __mk.escape.ui.draft.arrived));
  check('Ben is told, and left where he was', await wait(b, () => (__mk.escape.state.run.done & 4) === 4) && (await S(b)).zone === 'party');
  step = 'Ben crosses after her';
  await at(b, L.bowl.x + 0.1, -5.1, T('empty'));
  await b.waitForTimeout(800);
  await at(b, L.realTea.x, -5.1, T('drink'));
  await zone(b, 'table');
  await b.evaluate((z) => __mk.goto(0, z, Math.PI), L.cord.z + 8.6);
  await wait(b, () => __mk.escape.ui.scene.S.angle > 0.18);
  await walk(b, () => Math.abs(__mk.pose()[2] - __mk.escape.layout.cord.z) < 0.6, 8000);
  await press(b, T('pull'));
  await wait(b, () => __mk.escape.ui.scene.S.angle < -0.17);
  await walk(b, () => __mk.escape.ui.draft?.arrived, 10000);
  check('Ben is across too', await wait(b, () => __mk.escape.ui.draft.arrived));
  await at(b, L.into.x, L.into.z + 0.6, T('into'));
  check('Ben is at the endless tea', await zone(b, 'yard'));
  step = 'chapter 2: Ann';
  await part2({ page: a, W: (k) => words['escape.cheshire.' + k], shot: (n, ms = 300) => a.waitForTimeout(ms).then(() => shot(a, n)), say: (s) => { step = 'Ann: ' + s; console.log('  ', step); }, also: async (s) => {
    if (s === 'folded') { check('the screen folds for Ben', await wait(b, () => (__mk.escape.state.run.done & 8) === 8) && (await S(b)).zone === 'yard'); await b.waitForTimeout(1500); await shot(b, 'mate-fold'); await at(b, 1.15, -82.15, T('pass')); check('Ben goes past it too', await zone(b, 'garden')); }
    if (s === 'pushed') { check('the peony is out of the way for Ben', await wait(b, () => (__mk.escape.state.run.done & 16) === 16)); await b.waitForTimeout(1500); await shot(b, 'mate-peony'); }
  } });
  step = 'chapters 3 and 4: Ann';
  const follow = { hedgehog: [64, null], shadow: [128, null], dance: [256, null], verdict: [512, null] };
  await part3({ page: a, W: (k) => words['escape.cheshire.' + k], shot: (n, ms = 300) => a.waitForTimeout(ms).then(() => shot(a, n)), say: (s) => { step = 'Ann: ' + s; console.log('  ', step); }, also: async (s) => {
    check('Ben is told of the ' + s + ', and left where he was', await wait(b, (q) => (__mk.escape.state.run.done & q) === q, follow[s][0]) && (await S(b)).zone === 'garden', JSON.stringify(await S(b)));
  } });
  check('cleared for Ann', await wait(a, () => __mk.escape.state.run?.state === 'clear'));
  check('and for Ben', await wait(b, () => __mk.escape.state.run?.state === 'clear'));
  step = 'the ending';
  check('the ending for Ann', await wait(a, () => !!document.querySelector('.esc-splash.end'), null, 30000));
  check('the ending for Ben', await wait(b, () => !!document.querySelector('.esc-splash.end'), null, 30000));
  await b.waitForTimeout(1200);
  await shot(b, 'end');
  for (const p of [a, b]) { await p.click('.esc-splash button'); check('own clothes again', await wait(p, () => __mk.look().model !== 'dress-teahouse', null, 6000)); }

  step = 'a server without this room yet';
  await a.evaluate(() => { __mk.escape.testCloud = { status: 'cloud', user: { id: 'me' }, client: { rpc: async (fn) => ({ data: fn === 'escape_state' ? { status: 'ok', open: false, op: false, fee: null, mins: null, now: Date.now(), cleared: false, best_ms: null, lobbies: [], run: null } : { status: 'closed' }, error: null }) } }; });
  await at(a, L.desk.x - 2.4, L.desk.z, '🗝️');
  await a.click('.esc-panel .primary', { timeout: 15000 });
  await a.waitForSelector('.esc-team', { timeout: 10000 });
  await a.click('.esc-panel .sheet-x');
  await at(a, 0, L.walls[0] + 1.4, '🚪');
  check('it is played alone on the device', await wait(a, () => __mk.escape.state?.run?.state === 'playing' && __mk.escape.state.local === true));
} catch (e) { bad.push(step); console.log('FAILED at', step, '-', e.message.split('\n')[0]); }
if (errors.length) console.log('errors:', [...new Set(errors)].slice(0, 5).join('\n'));
console.log(bad.length || errors.length ? 'FAILED ' + bad.join(' | ') : 'OK');
await browser.close();
process.exit(bad.length || errors.length ? 1 : 0);
