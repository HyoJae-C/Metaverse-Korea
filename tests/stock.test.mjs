// The convenience store's shelf-stocking round (core/stock.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHELVES, SHELF, PTS_ITEM, COMBO_STEP, COMBO_MAX, PTS_SHELF, PTS_MOVE_MAX, MOVES_PER_SEC, FULL_PTS, ROUND_SEC, newRound, place, nextItem, scoreOf, plausible } from '../src/core/stock.js';

const seeded = (s = 7) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

test('four shelves, and no thing belongs to two of them', () => {
  assert.equal(SHELVES.length, 4);
  const all = SHELVES.flatMap((s) => s.items);
  assert.equal(new Set(all).size, all.length);
  for (const s of SHELVES) assert.ok(s.ko && s.rom && s.icon && s.items.length >= 5);
});

test('the same thing never comes out twice running', () => {
  const rand = seeded(3);
  let last = nextItem(rand);
  for (let i = 0; i < 500; i++) { const n = nextItem(rand, last); assert.notEqual(n.emoji, last.emoji); assert.ok(SHELVES[n.shelf].items.includes(n.emoji)); last = n; }
});

test('a wrong shelf ends the run and places nothing; right ones pay more in a row', () => {
  const rand = seeded(1), st = newRound(rand);
  const wrong = (st.item.shelf + 1) % 4;
  assert.deepEqual(place(st, wrong, rand), { ok: false, pts: 0, full: false, swap: null });
  assert.equal(st.moves, 0);
  const got = [];
  for (let i = 0; i < 3; i++) { const r = place(st, st.item.shelf, rand); got.push(r.pts - (r.full ? PTS_SHELF : 0)); }
  assert.deepEqual(got, [PTS_ITEM, PTS_ITEM + COMBO_STEP, PTS_ITEM + 2 * COMBO_STEP]);
  place(st, (st.item.shelf + 1) % 4, rand);
  assert.equal(st.combo, 0);
});

test('a full shelf pays the bonus and is cleared; from the second one on it changes places', () => {
  const rand = seeded(9), st = newRound(rand);
  let fulls = 0, swaps = 0;
  for (let i = 0; i < 200; i++) {
    const s = st.item.shelf, before = st.fill[s].length;
    const r = place(st, s, rand);
    assert.ok(r.ok && r.pts <= PTS_MOVE_MAX);
    if (before === SHELF - 1) { assert.ok(r.full); assert.equal(st.fill[s].length, 0); fulls++; if (r.swap) { swaps++; assert.notEqual(r.swap[0], r.swap[1]); } else assert.equal(fulls, 1); }
    assert.deepEqual([...st.spot].sort(), [0, 1, 2, 3]);
  }
  assert.ok(fulls > 20 && swaps === fulls - 1);
  assert.equal(st.moves, 200);
});

test('the most a move can make fits the server cap, and a brisk clean round is near full pay', () => {
  assert.ok(PTS_ITEM + COMBO_MAX + PTS_SHELF <= PTS_MOVE_MAX);
  // A hand placing one thing every 0.7 s for a minute, 1 slip in 20.
  const rand = seeded(5), st = newRound(rand);
  for (let i = 0; i < Math.floor(ROUND_SEC / 0.7); i++) { if (i % 20 === 19) place(st, (st.item.shelf + 1) % 4, rand); place(st, st.item.shelf, rand); }
  assert.ok(st.pts > FULL_PTS * 0.8 && st.pts < FULL_PTS * 1.3, String(st.pts));
  assert.ok(plausible(st.pts, st.moves, ROUND_SEC));
  assert.equal(scoreOf(FULL_PTS * 2), 1);
  assert.equal(scoreOf(FULL_PTS / 2), 0.5);
  assert.ok(!plausible(PTS_MOVE_MAX * 10 + 1, 10, ROUND_SEC));
  assert.ok(!plausible(100, ROUND_SEC * MOVES_PER_SEC + 4, ROUND_SEC));
});

test('later stages move the shelves more: every full shelf from stage 2, and every few things from stage 3', () => {
  const swaps = (stage) => { const rand = seeded(11), st = newRound(rand, stage); let n = 0; for (let i = 0; i < 60; i++) if (place(st, st.item.shelf, rand).swap) n++; return n; };
  assert.ok(swaps(2) > swaps(1));
  assert.ok(swaps(3) > swaps(2));
  assert.ok(swaps(6) > swaps(3));
  const rand = seeded(2), st = newRound(rand, 6);
  for (let i = 0; i < 100; i++) { assert.ok(place(st, st.item.shelf, rand).pts <= PTS_MOVE_MAX); assert.deepEqual([...st.spot].sort(), [0, 1, 2, 3]); }
});
