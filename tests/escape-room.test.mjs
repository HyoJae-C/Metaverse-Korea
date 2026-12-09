import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESCAPE, ESCAPE_ROOMS, INKS, makePuzzle, answerOf, cluesFor, starsFor, clockText, LocalEscape } from '../src/core/escape-rules.js';
import { ITEMS, canHaveMany } from '../src/core/inventory.js';

// A random source that is the same every run.
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };

test('a puzzle: four inked digits, three plates with three cells in common, five pages', () => {
  for (let s = 1; s <= 200; s++) {
    const p = makePuzzle(seeded(s));
    assert.deepEqual([...p.types.map((x) => x.ink)].sort(), [...INKS].sort());
    assert.deepEqual([...p.order].sort(), [...INKS].sort());
    assert.match(answerOf(p, 0), /^\d{4}$/);
    const all = p.plates[0] & p.plates[1] & p.plates[2];
    assert.equal(all.toString(2).replaceAll('0', '').length, 3, 'three cells under all three plates');
    assert.equal(answerOf(p, 1), String(all));
    assert.deepEqual(p.sheets.map((x) => x.page).sort(), [1, 2, 3, 4, 5]);
    assert.match(answerOf(p, 3), /^[0-3]{5}$/);
    assert.equal(answerOf(p, 2), null, 'the levers have no answer to type');
  }
});

test('the code reads the digits in the card\'s order of inks', () => {
  const p = { types: [{ ink: 'red', digit: 6 }, { ink: 'green', digit: 1 }, { ink: 'blue', digit: 7 }, { ink: 'yellow', digit: 4 }], order: ['blue', 'red', 'yellow', 'green'], plates: [0b111000111, 0b101010111, 0b100000111], sheets: [{ page: 3, dir: 1 }, { page: 1, dir: 0 }, { page: 2, dir: 3 }, { page: 5, dir: 2 }, { page: 4, dir: 2 }] };
  assert.equal(answerOf(p, 0), '7641');
  assert.equal(answerOf(p, 1), String(0b100000111));
  assert.equal(answerOf(p, 3), '03122');
});

test('a team\'s clues are dealt out: nobody alone holds a whole clue, together they hold it all', () => {
  const p = makePuzzle(seeded(7));
  for (const n of [2, 3, 4]) {
    for (const stage of [0, 1, 3]) {
      const views = Array.from({ length: n }, (_, me) => cluesFor(p, stage, me, n));
      const key = stage === 0 ? 'types' : stage === 1 ? 'plates' : 'sheets';
      const len = p[key].length;
      for (let i = 0; i < len; i++) assert.equal(views.filter((v) => v[key][i] != null).length, 1, `${key}[${i}] has one holder of ${n}`);
      if (stage === 0) {
        assert.equal(views.filter((v) => v.order).length, 1, 'one holds the order card');
        for (const v of views) assert.ok(!(v.order && v.types.every(Boolean)), 'nobody has the card and every digit');
      } else if (n <= len) for (const v of views) assert.ok(v[key].some((x) => x == null), 'nobody has every piece');
    }
  }
  // Alone, everything; and a member who has gone has theirs shown to all.
  assert.deepEqual(cluesFor(p, 0, 0, 1), { types: p.types, order: p.order });
  assert.deepEqual(cluesFor(p, 3, 0, 2, [1]).sheets, p.sheets);
});

test('stars and the clock', () => {
  assert.deepEqual([0, 1, 2, 3].map(starsFor), [3, 2, 1, 1]);
  assert.equal(clockText(20 * 60000), '20:00');
  assert.equal(clockText(61500), '1:02');
  assert.equal(clockText(-5), '0:00');
});

test('a game with no server: pay, four stages, out', async () => {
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
  assert.ok(r.clue.types.every(Boolean) && r.clue.order, 'alone I see the whole clue');
  // A wrong try jams the lock.
  assert.deepEqual(await k.tryLock('local', 'xx'), { right: false, stage: 0, wait_ms: ESCAPE.waitMs });
  assert.equal((await k.tryLock('local', answerOf(k.run.puz, 0))).error, 'wait');
  now += ESCAPE.waitMs;
  assert.equal((await k.tryLock('local', answerOf(k.run.puz, 0))).stage, 1);
  assert.equal((await k.hint()).hints, 1);
  assert.equal((await k.hint()).hints, 1, 'the same stage\'s hint again is free');
  assert.equal((await k.tryLock('local', answerOf(k.run.puz, 1))).stage, 2);
  assert.equal((await k.tryLock('local', '1')).error, 'stage', 'the levers are not a lock');
  // Alone: one lever, then the other in time.
  assert.equal((await k.lever('local', 0)).open, false);
  now += ESCAPE.soloLeverMs + 1;
  assert.equal((await k.lever('local', 1)).open, false, 'too late');
  now += 2000;
  assert.equal((await k.lever('local', 0)).open, true);
  now += 60000;
  assert.equal((await k.tryLock('local', answerOf(k.run.puz, 3))).stage, 4);
  r = (await k.state('press')).run;
  assert.equal(r.state, 'clear');
  assert.equal(r.result.stars, 2);
  assert.equal((await k.state('press')).cleared, false, 'nothing is kept without the server');
});

test('a game with no server: the clock runs out', async () => {
  let now = 0;
  const k = new LocalEscape({ coins: 9000, take() {} }, { now: () => now });
  await k.open('press');
  await k.begin();
  now = ESCAPE.mins * 60000 + 1;
  assert.equal((await k.tryLock('local', '0000')).error, 'gone');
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
  for (const fn of ['escape_state', 'escape_open', 'escape_join', 'escape_leave', 'escape_begin', 'escape_enter', 'escape_try', 'escape_lever', 'escape_hint']) {
    assert.match(sql, new RegExp(`grant execute on function public\\.${fn}\\(`), fn);
  }
  for (const fn of ['escape_make', 'escape_answer', 'escape_clue', 'escape_view', 'escape_finish', 'escape_pay', 'escape_mine', 'escape_sweep']) {
    assert.doesNotMatch(sql, new RegExp(`grant execute on function public\\.${fn}\\(`), fn + ' is the server\'s own');
  }
  assert.match(sql, /revoke all on public\.escape_runs from anon, authenticated/);
  const game = readFileSync(new URL('../src/game/escape-room.js', import.meta.url), 'utf8');
  assert.doesNotMatch(game, /answerOf|makePuzzle/, 'the page judges nothing');
});

test('every thing to investigate has its words, and a free spot to stand where no clue or lock takes the button', async () => {
  const ctx = new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 100 }) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const elStub = () => ({ width: 0, height: 0, style: {}, getContext: () => ctx });
  globalThis.document ||= { createElement: elStub };
  const { buildEscapePress, ROOM_ESCAPE_PRESS, PRESS_LAYOUT: L } = await import('../src/core/escape-press.js');
  const { CollisionMap } = await import('../src/core/collision.js');
  const { STRINGS } = await import('../src/i18n/strings.js');
  const built = buildEscapePress({}, ROOM_ESCAPE_PRESS, { x: 0, z: ROOM_ESCAPE_PRESS.d / 2 - 0.9 });
  const map = new CollisionMap(built.colliders.filter((c) => !c.off));
  const taken = [[L.desk, 3.4], [L.types, 2.1], [L.order, 2.1], [L.keypad, 2.1], [L.plates, 2.1], [L.pad, 2.1], [L.levers[0], 1.9], [L.levers[1], 1.9], [L.sheets, 2.6], [L.safe, 2.4], [{ x: 0, z: L.walls[0] }, 2.2]];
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
