import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESCAPE, ESCAPE_ROOMS, INKS, KEY_PROPS, PIECE_PROPS, STEPS, NEED, PUZZLES, makePuzzle, cluesFor, starsFor, clockText, has, ready, LocalEscape } from '../src/core/escape-rules.js';
import { ITEMS, canHaveMany } from '../src/core/inventory.js';

// A random source that is the same every run.
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

test('a puzzle: every answer can be worked out from what the clues show', () => {
  for (let s = 1; s <= 300; s++) {
    const p = makePuzzle(seeded(s));
    assert.equal(p.ans[0], p.plate.join(''));
    // The page layout: the two numbers side by side add up to N + 1.
    const blanks = p.rows.filter((r) => r.includes(0));
    assert.equal(blanks.length, 2);
    for (const r of p.rows) if (!r.includes(0)) assert.equal(r[0] + r[1], p.pagesN + 1);
    assert.equal(p.ans[1], blanks.map((r) => p.pagesN + 1 - (r[0] || r[1])).join(''));
    assert.ok(KEY_PROPS.includes(p.ans[2]));
    // The proof: two or three lines differ from the order.
    const wrong = p.order.map((v, i) => (v !== p.proof[i] ? i + 1 : '')).join('');
    assert.match(wrong, /^[1-6]{2,3}$/);
    assert.equal(p.ans[3], wrong);
    assert.equal(p.order[4], String(p.pagesN), 'the order is for the same book');
    // The inks: the press's numbers, each on one tin.
    assert.deepEqual(p.tins.map((x) => x.ink).sort(), [...INKS].sort());
    assert.equal(new Set(p.tins.map((x) => x.num)).size, 4);
    assert.equal(p.ans[4], p.seq.map((n) => p.tins.find((x) => x.num === n).ink).join(''));
    assert.equal(p.ans[5], [...p.word].reverse().join(''));
    assert.deepEqual([...p.tiles].sort(), [...p.word].sort());
    assert.equal(p.hide.length, 6);
    assert.ok(p.hide.every((id) => PIECE_PROPS.includes(id)) && new Set(p.hide).size === 6);
    assert.match(p.ans[6], /^\d{3}$/);
    assert.deepEqual([...p.manual].sort(), [...STEPS].sort());
    // The ledger: one line fits the order's number, copies and size.
    const fit = p.ledger.filter((x) => String(x.no) === p.ans[6] && x.qty === p.order[0] && x.size === p.order[1]);
    assert.equal(fit.length, 1);
    assert.equal(p.ans[8], String(fit[0].store));
    assert.equal(new Set(p.ledger.map((x) => x.store)).size, 6);
    assert.equal(p.ans[9], p.stamps.join(''));
    assert.equal(p.ans[7], null, 'the press has no answer to type');
  }
});

test('what a puzzle needs first', () => {
  assert.ok(ready(0, 0) && !ready(0, 1) && !ready(1, 0));
  assert.ok([3, 4, 5, 6].every((k) => ready(7, k)), 'the workshop\'s four in any order');
  assert.ok(!ready(7 | 8 | 16, 7) && ready(63, 7));
  assert.ok(!ready(63, 8) && ready(127, 8));
  assert.ok(!ready(511 - 128, 9) && ready(511, 9));
  assert.equal(NEED.length, PUZZLES);
  assert.ok(has(5, 0) && !has(5, 1) && has(5, 2));
});

test('a team\'s clues are dealt out, and nothing of a puzzle not reached is shown', () => {
  const p = makePuzzle(seeded(7));
  assert.deepEqual(Object.keys(cluesFor(p, 0, 0, 1)).sort(), ['plate', 'stamps']);
  assert.equal(cluesFor(p, 3, 0, 1).order, undefined, 'the workshop\'s clues wait for the key');
  for (const n of [2, 3, 4]) {
    const views = Array.from({ length: n }, (_, me) => cluesFor(p, 127, me, n, { found: [p.hide[0], p.hide[3]] }));
    for (const key of ['plate', 'tins', 'ledger']) {
      for (let i = 0; i < p[key].length; i++) assert.equal(views.filter((v) => v[key][i] != null).length, 1, `${key}[${i}] has one holder of ${n}`);
    }
    for (let i = 0; i < 4; i++) assert.equal(views.filter((v) => v.pages.rows[i] != null).length, 1);
    assert.equal(views.filter((v) => v.order).length, 1, 'one holds the order');
    assert.equal(views.filter((v) => v.proof).length, 1, 'one holds the proof');
    for (const v of views) assert.ok(!(v.order && v.proof), 'nobody holds both');
    assert.equal(views.filter((v) => v.seq).length, 1);
    for (const v of views) assert.ok(!(v.seq && v.tins.every(Boolean)), 'nobody has the press\'s order and every tin');
    // What is found is the team's: everyone sees the same torn order.
    for (const v of views) assert.deepEqual(v.slip, { no: [p.ans[6][0], null, null], qty: p.order[0], size: null });
  }
  // Alone, everything; and a member who has gone has theirs shown to all.
  const solo = cluesFor(p, 1023, 0, 1, { found: p.hide });
  assert.deepEqual(solo.ledger, p.ledger);
  assert.deepEqual(solo.slip, { no: [...p.ans[6]], qty: p.order[0], size: p.order[1] });
  assert.deepEqual(solo.stamps, { in: p.stamps[0], set: p.stamps[1], proof: p.stamps[2], print: p.stamps[3] });
  assert.deepEqual(cluesFor(p, 127, 0, 2, { away: [1] }).ledger, p.ledger);
});

test('stars and the clock', () => {
  assert.deepEqual([0, 1, 3, 4, 6].map(starsFor), [3, 2, 2, 1, 1]);
  assert.equal(clockText(20 * 60000), '20:00');
  assert.equal(clockText(61500), '1:02');
  assert.equal(clockText(-5), '0:00');
});

test('a game with no server: pay, ten puzzles, out', async () => {
  let now = 1000;
  const wallet = { coins: 6000, take(n) { this.coins -= n; return n; } };
  const k = new LocalEscape(wallet, { now: () => now, rnd: seeded(3) });
  assert.equal((await k.state('press')).run, null);
  await k.open('press');
  assert.equal((await k.state('press')).run.state, 'lobby');
  assert.equal((await k.begin()).price, ESCAPE.fee);
  assert.equal(wallet.coins, 1000);
  let r = (await k.state('press')).run;
  assert.equal(r.state, 'playing');
  assert.ok(r.clue.plate.every((d) => d != null), 'alone I see the whole clue');
  const ans = k.run.puz.ans;
  // A wrong try jams the lock; a puzzle not reached cannot be tried.
  assert.deepEqual(await k.tryLock('local', 0, 'xx'), { right: false, done: 0, wait_ms: ESCAPE.waitMs });
  assert.equal((await k.tryLock('local', 0, ans[0])).error, 'wait');
  now += ESCAPE.waitMs;
  assert.equal((await k.tryLock('local', 1, ans[1])).error, 'stage');
  assert.equal((await k.tryLock('local', 0, ans[0])).done, 1);
  // Hints: where, how, the answer; a level taken is free to read again.
  assert.equal((await k.hint('local', 5)).error, 'stage');
  for (const lv of [1, 2, 3]) assert.equal((await k.hint('local', 1)).level, lv);
  assert.deepEqual(await k.hint('local', 1), { k: 1, level: 3, hints: 3 });
  assert.equal((await k.state('press')).run.reveal[1], ans[1]);
  assert.equal((await k.search('local', ans[2])).key, false, 'no key before the note');
  assert.equal((await k.tryLock('local', 1, ans[1])).done, 3);
  assert.equal((await k.search('local', 'poster')).key, false);
  assert.equal((await k.use('local', 'key')).error, 'stage', 'no key to use yet');
  assert.equal((await k.search('local', ans[2])).key, true);
  assert.equal((await k.state('press')).run.unlocked, false, 'finding the key does not open the door');
  assert.equal((await k.use('local', 'key')).used, true);
  assert.equal((await k.state('press')).run.unlocked, true);
  assert.deepEqual((await k.state('press')).run.lens.map((n, i) => n === null || n === ans[i].length), Array(10).fill(true), 'each lock says how long its answer is');
  // The workshop, in any order.
  assert.equal((await k.step('local', k.run.puz.manual[0])).error, 'stage', 'the press is not ready');
  for (const q of [5, 3, 4]) assert.equal((await k.tryLock('local', q, ans[q])).right, true);
  for (const id of k.run.puz.hide) assert.equal((await k.search('local', id)).piece, true);
  assert.deepEqual(await k.search('local', k.run.puz.hide[0]), { key: false, piece: false, found: 6, done: 63 });
  assert.equal((await k.state('press')).run.clue.slip.no.join(''), ans[6]);
  assert.equal((await k.tryLock('local', 8, ans[8])).error, 'stage', 'the safe is behind the basement door');
  assert.equal((await k.tryLock('local', 6, ans[6])).done, 127);
  // The press: a step out of order starts it over; then the levers, one after the other in time.
  const m = k.run.puz.manual;
  assert.equal((await k.lever('local', 0)).error, 'stage');
  assert.equal((await k.step('local', m[0])).step, 1);
  assert.deepEqual(await k.step('local', m[2]), { right: false, step: 0 });
  for (const [i, s] of m.entries()) assert.equal((await k.step('local', s)).step, i + 1);
  assert.equal((await k.lever('local', 0)).open, false);
  now += ESCAPE.soloLeverMs + 1;
  assert.equal((await k.lever('local', 1)).open, false, 'too late');
  now += 2000;
  assert.equal((await k.lever('local', 0)).open, true);
  assert.equal((await k.tryLock('local', 9, ans[9])).error, 'stage', 'the letter in the safe first');
  assert.equal((await k.tryLock('local', 8, ans[8])).done, 511);
  now += 60000;
  assert.equal((await k.tryLock('local', 9, ans[9])).done, 1023);
  r = (await k.state('press')).run;
  assert.equal(r.state, 'clear');
  assert.equal(r.result.stars, 2);
  assert.equal(r.result.tries, 1);
  assert.equal((await k.state('press')).cleared, false, 'nothing is kept without the server');
});

test('a game with no server: the clock runs out', async () => {
  let now = 0;
  const k = new LocalEscape({ coins: 9000, take() {} }, { now: () => now });
  await k.open('press');
  await k.begin();
  now = ESCAPE.mins * 60000 + 1;
  assert.equal((await k.tryLock('local', 0, '000')).error, 'gone');
  assert.equal((await k.state('press')).run.state, 'fail');
});

test('the keepsake is an item of its own that cannot be had twice', () => {
  const id = ESCAPE_ROOMS.press.item;
  assert.ok(ITEMS[id]?.furniture);
  assert.equal(canHaveMany(id), false);
  assert.equal(ITEMS[id].price, undefined, 'never for sale');
});

test('the server keeps the answers: the game never sends or reads a whole puzzle', () => {
  const sql = readFileSync(new URL('../supabase/116_escape.sql', import.meta.url), 'utf8');
  for (const fn of ['escape_state', 'escape_open', 'escape_join', 'escape_leave', 'escape_begin', 'escape_enter', 'escape_try', 'escape_search', 'escape_step', 'escape_lever', 'escape_hint']) {
    assert.match(sql, new RegExp(`grant execute on function public\\.${fn}\\(`), fn);
  }
  for (const fn of ['escape_make', 'escape_deal', 'escape_need', 'escape_clue', 'escape_view', 'escape_finish', 'escape_pay', 'escape_mine', 'escape_sweep']) {
    assert.doesNotMatch(sql, new RegExp(`grant execute on function public\\.${fn}\\(`), fn + ' is the server\'s own');
  }
  assert.match(sql, /revoke all on public\.escape_runs from anon, authenticated/);
  const game = readFileSync(new URL('../src/game/escape-room.js', import.meta.url), 'utf8');
  assert.doesNotMatch(game, /makePuzzle|\.ans\[/, 'the page judges nothing');
});

test('every thing to investigate has its words, and a free spot to stand where nothing else takes the button', async () => {
  const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const elStub = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx });
  globalThis.document ||= { createElement: elStub };
  const { buildEscapePress, ROOM_ESCAPE_PRESS, PRESS_LAYOUT: L } = await import('../src/core/escape-press.js');
  const { CollisionMap } = await import('../src/core/collision.js');
  const { STRINGS } = await import('../src/i18n/strings.js');
  const built = buildEscapePress({}, ROOM_ESCAPE_PRESS, { x: 0, z: ROOM_ESCAPE_PRESS.d / 2 - 0.9 });
  const map = new CollisionMap(built.colliders.filter((c) => !c.off));
  const taken = [[L.desk, 3.4], [L.levers[0], 1.9], [L.levers[1], 1.9], [{ x: 0, z: L.walls[0] }, 2.2]];
  // (the things the puzzles are on are all there)
  for (const id of [...KEY_PROPS, ...PIECE_PROPS, 'plate', 'typecase', 'toolbox', 'mirror', 'desk', 'cabinet', 'lighttable', 'gate', 'ledger', 'safe', 'backdoor']) assert.ok(L.props.some((q) => q.id === id), id);
  const zone = (z) => L.walls.filter((w) => z < w).length;
  assert.ok(L.props.length >= 12);
  for (const q of L.props) {
    assert.ok(STRINGS.en['escape.prop.' + q.id], q.id + ' has words');
    let free = false;
    for (let a = 0; a < 24 && !free; a++) for (const r of [0.6, 0.9, 1.2, 1.5]) {
      const x = q.x + Math.cos(a * Math.PI / 12) * r, z = q.z + Math.sin(a * Math.PI / 12) * r;
      if (Math.abs(x) > ROOM_ESCAPE_PRESS.w / 2 - 0.4 || Math.abs(z) > ROOM_ESCAPE_PRESS.d / 2 - 0.4) continue;
      if (zone(z) !== zone(q.z)) continue; // (not through a wall)
      if (map.blocked(x, z, 0.3)) continue;
      if (taken.some(([p, d]) => Math.hypot(x - p.x, z - p.z) < d)) continue;
      if (L.props.some((o) => o !== q && Math.hypot(x - o.x, z - o.z) < Math.hypot(x - q.x, z - q.z))) continue;
      free = true; break;
    }
    assert.ok(free, q.id + ' can be reached');
  }
});

// A room after the first: its rules are a module of their own, and the
// keeper keeps what its check and act answer (the server does the same:
// supabase/120_escape_rooms.sql).
test('another room plays by its own rules: locks, a time penalty, a move, two buttons together, the end', async () => {
  const { LocalRoomEscape, together, readyIn } = await import('../src/core/escape-rules.js');
  const rules = {
    id: 'demo', puzzles: 3, need: [0, 1, 3], locks: [0, 1], mins: 30, minsSolo: 35, fee: 3000, hints: 2,
    makePuzzle: () => ({ ans: ['42', 'red', null], pieces: ['a', 'b', 'c', 'd'] }),
    cluesFor: (p, done, me, n, { extra }) => ({ pieces: p.pieces.map((x, i) => (i % n === me ? x : null)), found: extra.found || [] }),
    check: (p, k, a) => ({ right: a === p.ans[k], penalty_ms: k === 1 ? 60000 : 0, lock_ms: k === 1 ? 10000 : 0 }),
    act(p, g, what, arg) {
      if (what === 'find') return { extra: { ...g.extra, found: [...(g.extra.found || []), arg.prop] }, got: true };
      if (what === 'press') {
        if ((g.done & 3) !== 3) return { status: 'stage' };
        const tg = together(g.extra, 'btn', arg.i, g.me, g.n, 2, 3000, 15000, g.now);
        return { extra: tg.extra, open: tg.open, set_done: tg.open ? 4 : 0 };
      }
      return null;
    },
  };
  assert.equal(readyIn(rules.need, 1, 1), true);
  assert.equal(readyIn(rules.need, 1, 2), false);
  let now = 1e6;
  const wallet = { coins: 5000, take(n) { this.coins -= n; return n; } };
  const k = new LocalRoomEscape(wallet, rules, { now: () => now });
  assert.equal((await k.state()).mins, 35); // (alone)
  await k.open('demo');
  assert.equal((await k.begin('op', 'local')).price, 3000);
  let v = (await k.state()).run;
  assert.deepEqual(v.lens, [2, 3, null]);
  assert.deepEqual(v.clue.pieces, ['a', 'b', 'c', 'd']);
  assert.equal((await k.tryLock('local', 2, 'x')).error, 'bad');
  assert.equal((await k.tryLock('local', 1, 'red')).error, 'stage');
  assert.equal((await k.tryLock('local', 0, '42')).right, true);
  const before = (await k.state()).run.ends_at;
  const wrong = await k.tryLock('local', 1, 'blue');
  assert.deepEqual([wrong.right, wrong.wait_ms, wrong.penalty_ms], [false, 10000, 60000]);
  assert.equal(before - (await k.state()).run.ends_at, 60000);
  assert.equal((await k.tryLock('local', 1, 'red')).error, 'wait');
  now += 10000;
  assert.equal((await k.act('local', 'press', { i: 0 })).error, 'stage');
  assert.equal((await k.hint('local', 1)).level, 1);
  await k.hint('local', 1);
  assert.equal((await k.hint('local', 1)).error, 'none'); // (this room gives two)
  assert.equal((await k.tryLock('local', 1, 'red')).right, true);
  assert.equal((await k.act('local', 'find', { prop: 'vase' })).got, true);
  assert.deepEqual((await k.state()).run.clue.found, ['vase']);
  assert.equal((await k.act('local', 'nosuch')).error, 'bad');
  assert.equal((await k.act('local', 'press', { i: 0 })).open, false);
  now += 16000; // (too late for the other button)
  assert.equal((await k.act('local', 'press', { i: 1 })).open, false);
  now += 5000;
  const end = await k.act('local', 'press', { i: 0 });
  assert.deepEqual([end.open, end.done], [true, 7]);
  v = (await k.state()).run;
  assert.equal(v.state, 'clear');
  assert.equal(v.result.stars, 2);
  // Two buttons, a team: by two different members, within the team's time.
  let tg = together({}, 'b', 0, 0, 2, 2, 3000, 15000, 100);
  assert.equal(together(tg.extra, 'b', 1, 0, 2, 2, 3000, 15000, 200).open, false); // (the same member)
  assert.equal(together(tg.extra, 'b', 1, 1, 2, 2, 3000, 15000, 200).open, true);
  assert.equal(together(tg.extra, 'b', 1, 1, 2, 2, 3000, 15000, 4000).open, false);
});

test('the master key opens the next puzzle, one a press, to the end', async () => {
  const now = 1000;
  const k = new LocalEscape({ coins: 9000, take() {} }, { now: () => now });
  await k.open('press');
  await k.begin('op', null, {});
  const seen = [];
  for (let i = 0; i < 10; i++) seen.push((await k.master()).k);
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(k.run.state, 'clear');
  assert.equal((await k.master()).error, 'gone');
});
