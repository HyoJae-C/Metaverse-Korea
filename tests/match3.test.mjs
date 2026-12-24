import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  W, H, findLines, findMove, newBoard, newOrders, play, neighbours, scoreOf, plausible,
  PTS_MOVE_MAX, MOVES_PER_SEC, FULL_PTS, ROUND_SEC, SERVING_FOODS, WRAP_FACES,
} from '../src/core/match3.js';
import { shiftPayFor, SCORED, STD_SEC, FIRST_PAY, FIRST_N } from '../src/core/career.js';

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

test('match-3: a new board has no lines and a move', () => {
  const rand = seeded(7);
  for (let i = 0; i < 50; i++) {
    const b = newBoard(SERVING_FOODS.length, rand);
    assert.equal(b.length, W * H);
    assert.equal(findLines(b).length, 0);
    assert.ok(findMove(b));
  }
});

test('match-3: a swap with no line goes back; a good one clears, fills and scores', () => {
  const rand = seeded(3);
  for (let i = 0; i < 100; i++) {
    const b = newBoard(6, rand);
    const [a, c] = findMove(b);
    const r = play(b, a, c, 6, newOrders(6, rand, 3), rand);
    assert.ok(r && r.steps.length && r.pts > 0 && r.pts <= PTS_MOVE_MAX);
    assert.ok(r.board.every((k) => k >= 0 && k < 6));
    assert.equal(findLines(r.board).length, 0, 'every line is served');
    assert.ok(findMove(r.board), 'a move is left');
  }
  const b = newBoard(6, rand);
  assert.equal(play(b, 0, W + 1, 6, null, rand), null, 'not neighbours');
  assert.ok(neighbours(0, 1) && neighbours(0, W) && !neighbours(W - 1, W));
});

test('match-3: filling an order pays its bonus and brings a new one', () => {
  // A row ready to clear three 0s with an order that needs them.
  const rand = seeded(5);
  for (let i = 0; i < 200; i++) {
    const b = newBoard(6, rand);
    const [a, c] = findMove(b);
    const s = b.slice(); [s[a], s[c]] = [s[c], s[a]];
    const kind = s[findLines(s)[0].cells[0]];
    const r = play(b, a, c, 6, { stage: 3, tickets: [{ kind, need: 1, got: 0, table: 2 }] }, rand);
    assert.ok(r.filled >= 1);
    assert.equal(r.served[0], 2);
    assert.equal(r.orders.tickets.length, 1, 'a new ticket in its place');
    assert.ok(r.orders.tickets[0].got < r.orders.tickets[0].need);
    assert.equal(play(b, a, c, 6, newOrders(6, rand, 1), rand).filled, 0, 'no orders before stage 3');
  }
});

test('match-3 pay: more points, more pay; the server check', () => {
  assert.equal(scoreOf(0), 0);
  assert.equal(scoreOf(FULL_PTS * 2), 1);
  const pay = (pts, todayN) => shiftPayFor({ job: 'serving', sec: ROUND_SEC, score: scoreOf(pts), mine: false, todayN });
  assert.ok(pay(0, 9) < pay(2000, 9) && pay(2000, 9) < pay(FULL_PTS, 9));
  assert.ok(pay(0, 0) < pay(FULL_PTS, 0), 'the first shifts too');
  assert.equal(pay(FULL_PTS, 0), FIRST_PAY * SCORED.serving.hi);
  assert.ok(FIRST_N > 0 && STD_SEC.serving === ROUND_SEC);
  assert.ok(plausible(3000, 30, 60));
  assert.ok(!plausible(PTS_MOVE_MAX * 10 + 1, 10, 60), 'too many points for the moves');
  assert.ok(!plausible(1000, 60 * MOVES_PER_SEC + 10, 60), 'too many moves for the time');
});

test('match-3: the SQL has the same numbers', () => {
  const sql = readFileSync(new URL('../supabase/214_serving_match3.sql', import.meta.url), 'utf8');
  const { lo, hi } = SCORED.serving;
  assert.match(sql, new RegExp(`std_sec = ${STD_SEC.serving}, pay_lo = ${lo}, pay_hi = ${hi}, full_pts = 5000, pts_move_max = ${PTS_MOVE_MAX}, moves_sec = ${MOVES_PER_SEC}`));
});

test('match-3 words: every language has every one, in the late pack only', async () => {
  const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'];
  const en = (await import('../src/i18n/match3/en.js')).default;
  const { STRINGS } = await import('../src/i18n/strings.js');
  const code = ['../src/ui/match3-ui.js', '../src/ui/job-ui.js', '../src/game/arctic.js'].map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n');
  for (const k of code.matchAll(/t\('(match3\.\w+)'/g)) assert.ok(en[k[1]], k[1]);
  for (const k of code.matchAll(/key: '(match3\.\w+)'/g)) assert.ok(en[k[1]], k[1]);
  for (const l of LANGS) {
    const p = (await import(`../src/i18n/match3/${l}.js`)).default;
    for (const k of Object.keys(en)) assert.ok(p[k], `${l} ${k}`);
    for (const k of Object.keys(p)) assert.ok(!(k in (STRINGS[l] || {})), `${l} ${k} is in one file only`);
  }
});

test('match-3: the North Pole wrapping has the same numbers, and six faces that differ', () => {
  const sql = readFileSync(new URL('../supabase/215_wrap_match3.sql', import.meta.url), 'utf8');
  const { lo, hi } = SCORED.wrap;
  assert.match(sql, new RegExp(`std_sec = ${STD_SEC.wrap}, pay_lo = ${lo}, pay_hi = ${hi}, full_pts = 5000, pts_move_max = ${PTS_MOVE_MAX}, moves_sec = ${MOVES_PER_SEC}`));
  assert.equal(new Set(WRAP_FACES).size, 6);
  const css = readFileSync(new URL('../src/ui/match3.css', import.meta.url), 'utf8');
  for (let k = 0; k < WRAP_FACES.length; k++) assert.match(css, new RegExp(`\\.m3-arctic \\.m3-cell\\[data-k="${k}"\\]`), `plate ${k}`);
});
