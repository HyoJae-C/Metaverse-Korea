// End-to-end check of 「범인은 나」 for two at once: two browsers, one game on a
// pretend server (the same rules, and n = 1 for a team as supabase/132 says).
// The face on the news is the one's who opened the game, on both screens, and
// the friend's words say so; they see each other in the room; the photo of the
// empty room is empty; what one pushes does not shut the other in; the steps are
// played by turns to the end.
//   node tests/e2e/escape-double-two.mjs http://localhost:4173/ [screenshot dir]
import { chromium } from 'playwright';
import { useFakeRealtime } from './fake-realtime.mjs';
import { rules, act } from '../../src/core/escape-double-rules.js';

const url = process.argv[2] || 'http://localhost:4173/', shotDir = process.argv[3] || null;
const bad = [], errors = [], NAMES = ['Ann', 'Ben'];
const check = (what, good, more = '') => { console.log(good ? 'ok  ' : 'BAD ', what, good ? '' : more); if (!good) bad.push(what); };
// --- the pretend server: the shapes of supabase/120 and 132 ---
let game = null;
const view = (me) => {
  const g = game;
  if (!g || !g.in.includes(me)) return null;
  return { id: g.id, room: 'double', state: g.state, leader: me === 0, me: g.in.indexOf(me), quit: false, paid: !!g.paid[me], names: g.in.map((i) => NAMES[i]), n: 1, done: g.done, tries: g.tries, hints: 0, hint_max: 6, hint_lv: Array(rules.puzzles).fill(0), lens: Array(rules.puzzles).fill(null), wait_ms: 0, ends_at: g.ends,
    clue: g.state === 'playing' && g.paid[me] ? rules.cluesFor(g.puz, g.done, 1, 1, { extra: g.extra }) : null, reveal: {}, result: g.state === 'clear' ? { ms: 60000, stars: 3, hints: 0, team: g.in.length, tries: g.tries, first: true } : null };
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
const browsers = [], pages = [], ROOM = 'double-two' + Date.now();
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
  await page.evaluate(() => __mk.enter('myeongdong-double-escape'));
  await page.waitForFunction(() => !!__mk.clerkAt() && __mk.escape.loaded && __mk.escape.roomId === 'double' && !!__mk.escape.layout && !!__mk.escape.ui, null, { timeout: 60000 });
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
const act1 = async (p, id, sel) => { // looks into a thing and presses a button there
  const q = L.props.find((x) => x.id === id);
  await p.evaluate(() => __mk.escape.close());
  for (const [dx, dz] of [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    await p.evaluate(([x, z]) => __mk.place(x, z), [q.x + dx, q.z + dz]);
    await p.waitForTimeout(200);
    if (!/🔍|✨|1/.test(await p.evaluate(() => __mk.action() || ''))) continue;
    await p.evaluate(() => { __mk.act(); if (!__mk.escape.open) [...document.querySelectorAll('#hud button')].find((b) => /🔍|✨/.test(b.textContent))?.click(); });
    await p.waitForTimeout(300);
    if (await p.evaluate(() => __mk.escape.viewing) === id) { if (sel) await p.click('.esc-panel ' + sel, { timeout: 5000 }); return; }
    await p.evaluate(() => __mk.escape.close());
  }
  throw new Error(`could not reach ${id}: ${await p.evaluate(() => __mk.action() || '-')} at ${await p.evaluate(() => __mk.me().slice(0, 2).join())}`);
};
const until = (p, bit) => p.waitForFunction((b) => (__mk.escape.state.run.done & b) === b, bit, { timeout: 15000 });
const clue = (p, f, arg) => p.waitForFunction(`(${f})(__mk.escape.state.run.clue, ${JSON.stringify(arg ?? null)})`, null, { timeout: 15000 });
const inBag = async (p, sel) => { await p.evaluate(() => __mk.escape.close()); await p.click('#bag-btn'); await p.click('.esc-panel ' + sel, { timeout: 5000 }); };
const stand = (p, x, z) => p.evaluate(([a, b]) => { __mk.escape.close(); __mk.place(a, b); }, [x, z]);
const shot = async (p, name) => { if (shotDir) { await p.waitForTimeout(900); await p.screenshot({ path: `${shotDir}/double-two-${name}.png` }); } };
try {
  const [a, b] = await Promise.all([player(0), player(1)]);
  await a.evaluate(() => __mk.setLook?.({ shirt: 'coral', hair: 'blonde', hairStyle: 'twin' }));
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
    await p.waitForFunction(() => __mk.escape.state.run?.paid && __mk.me()[1] < 5, null, { timeout: 30000 });
  }
  step = 'they see each other';
  const sees = (o) => __mk.peers().some((q) => q.name === o && q.shown);
  await stand(a, -3.2, 0.2); await stand(b, -2.6, 1.6);
  check('Ann sees Ben', await wait(a, sees, 'Ben')); check('Ben sees Ann', await wait(b, sees, 'Ann'));
  step = 'one face';
  const face = (p) => p.evaluate(() => { const { look, drawn, name } = __mk.escape.ui.face; return { look, drawn, name }; });
  const own = await a.evaluate(() => __mk.escape.ui.face.look);
  check('the face on Ben\'s news is Ann\'s', await wait(b, (w) => { const f = __mk.escape.ui.face; return f.name === 'Ann' && f.look && f.look.hair === w.hair && f.look.shirt === w.shirt && f.look.hairStyle === w.hairStyle && f.drawn.includes(JSON.stringify(f.look)); }, own), JSON.stringify([own, await face(b)]));
  await stand(a, -5, 0.6);
  await act1(b, 'tv'); check('Ben reads Ann\'s name', /Ann's face/.test(await b.innerText('.esc-panel')), await b.innerText('.esc-panel'));
  await shot(b, 'tv'); await stand(b, -4.6, 0.3);
  await act1(a, 'tv'); check('Ann reads "my face"', /my face/.test(await a.innerText('.esc-panel')));
  step = 'the eye';
  await act1(a, 'curtain', '[data-set="curtain"]'); await act1(b, 'switch', '[data-set="light"]');
  await clue(a, '(c) => c.curtain && c.light === false && c.spot');
  await act1(a, game.puz.spot, '[data-find]'); await until(b, 1);
  await act1(b, 'curtain', '[data-set="curtain"]'); await act1(a, 'switch', '[data-set="light"]');
  await clue(b, '(c) => !c.curtain && c.light !== false');
  check('last night plays on both screens', await wait(a, () => __mk.escape.ui.rec.clip === 'night' && !!__mk.escape.ui.ghostAt()) && await wait(b, () => __mk.escape.ui.rec.clip === 'night' && !!__mk.escape.ui.ghostAt()));
  await stand(a, -2.6, 2.6); await stand(b, -3, 2.9); await shot(b, 'night');
  step = 'the furniture';
  const { PLACES, VIEWS } = await import('../../src/core/escape-double.js');
  const to = PLACES.chair[game.puz.was.chair];
  await stand(b, -to.u, to.z); await b.waitForTimeout(500);
  await act1(a, 'chair', `button[data-to="${game.puz.was.chair}"]`);
  check('the chair pushed onto Ben moves Ben aside', await wait(b, ([x, z]) => { const [px, pz] = __mk.me(); return Math.hypot(px - x, pz - z) > 0.9; }, [-to.u, to.z]));
  await act1(b, 'lamp', `button[data-to="${game.puz.was.lamp}"]`); await clue(a, '(c, w) => c.at.lamp === w', game.puz.was.lamp);
  await act1(a, 'wardrobe', `button[data-to="${game.puz.was.wardrobe}"]`); await until(b, 2);
  step = 'the towels';
  await act1(b, 'towels', `[data-towel="${game.puz.ans[2]}"]`); await until(a, 4);
  step = 'the way';
  await clue(a, '(c) => c.items.includes("card")');
  await inBag(a, 'button[data-hand="card"]'); await act1(a, 'waydoor', 'button[data-use]');
  await clue(b, '(c) => c.door');
  step = 'the photo';
  // (Ann in the middle of the room while Ben's picture of it is made)
  await stand(a, -3.3, 0.6);
  await act1(b, 'photos', 'button[data-take="photo"]'); await clue(a, '(c) => c.items.includes("photo")');
  await inBag(b, 'button[data-hand="photo"]');
  await stand(b, ...VIEWS[game.puz.view]); await b.waitForSelector('.db-find'); await shot(b, 'finder');
  await b.click('.db-rec button[data-here]'); await until(a, 8);
  step = 'two of Ann';
  await inBag(a, '[data-load]'); await clue(b, '(c) => c.mem');
  await stand(b, 2.2, 2.6);
  await b.click('.db-rec button[data-clip="two"]'); await b.evaluate((v) => __mk.escape.ui.rec.seek(v), game.puz.slip * 4 + 2);
  await b.click('.db-rec button[data-shot]'); await until(a, 16);
  step = 'the turtle';
  await act1(a, ['bed2', 'bar2', 'plant2', 'bath2'][game.puz.hide], `button[data-search="${game.puz.hide}"]`); await until(b, 32);
  step = 'the other Ann';
  await stand(b, -2.5, 0.6);
  check('Ben records himself as Ann', await wait(b, () => /as Ann/.test(document.querySelector('.db-rec')?.innerText || '')));
  await b.click('.db-rec button[data-rec]'); await clue(a, '(c) => c.rec && c.rec.length >= 30').catch(() => clue(a, '(c) => c.rec && c.rec.length >= 30'));
  await act1(b, 'curtain', '[data-set="curtain"]'); await act1(b, 'switch', '[data-set="light"]');
  await clue(a, '(c) => c.curtain && c.light === false');
  await act1(a, 'waydoor2', 'button[data-hide]'); await until(b, 64);
  step = 'the guests';
  for (const p of [a, b]) { await stand(p, L.lift.x - 0.4, L.lift.z); await at(p, L.lift.x - 0.4, L.lift.z, '🛗'); await p.waitForFunction(() => __mk.me()[1] > 11, null, { timeout: 8000 }); }
  await act1(b, 'g' + game.puz.thief, `button[data-guest="${game.puz.thief}"]`);
  for (const p of [a, b]) check('caught, on both screens', await wait(p, () => __mk.escape.state.run?.state === 'clear', null, 20000));
  await b.waitForTimeout(9000); await shot(b, 'end');
  check('Ben\'s ending is about Ann', /Ann's\./.test(await b.evaluate(() => document.body.innerText)));
  check('no page errors', !errors.length, errors.join(' | '));
} catch (e) {
  bad.push(step + ': ' + e.message);
  if (shotDir) for (const [i, p] of pages.entries()) await p.screenshot({ path: `${shotDir}/double-two-failed${i}.png` }).catch(() => {});
  console.error('FAILED at', step, ':', e.message, errors);
} finally { await Promise.all(browsers.map((x) => x.close())); }
console.log(bad.length ? `범인은 나 for two: ${bad.length} BAD` : '범인은 나 for two: all good');
process.exit(bad.length ? 1 : 0);
