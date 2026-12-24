// Shifts that go on by stages (core/career.js) and the day's 10 of a job.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DAY_MAX, STAGE_CAP, STAGE_STEP, STAGE_MAX, PASS, STAGED, stageBonus, passPts, passed, stars } from '../src/core/career.js';
import { newOrder, orderFilled, orderShare, play, newBoard, findMove, FULL_PTS, PTS_MOVE_MAX } from '../src/core/match3.js';
import { LocalCareer, shiftPayFor, FIRST_N, SCORED } from '../src/core/career.js';

const seeded = (s = 7) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const fakeWallet = () => { const w = { got: [], add(n) { w.got.push(n); } }; return w; };

test('a stage pays 10% more than the one before, at most 50%; its goal rises to 3,500', () => {
  assert.deepEqual([1, 2, 3, 6, 7, 40].map(stageBonus), [1, 1.1, 1.2, 1.5, 1.5, 1.5]);
  assert.deepEqual([1, 2, 6, 7, 40].map(passPts), [2000, 2300, 3500, 3500, 3500]);
  assert.ok(passed(1, 2000) && !passed(1, 1999) && !passed(2, 2000));
  assert.deepEqual([stars(1, 1999, 5000), stars(1, 2000, 5000), stars(1, 3500, 5000), stars(1, 5000, 5000)], [0, 1, 2, 3]);
  const base = { job: 'serving', sec: 60, score: 1, mine: false, todayN: FIRST_N };
  assert.equal(shiftPayFor({ ...base, stage: 3 }), Math.round(shiftPayFor(base) * 1.2 / 10) * 10);
  assert.equal(shiftPayFor({ job: 'delivery', sec: 80, score: 1, mine: false, todayN: FIRST_N, stage: 6 }), shiftPayFor({ job: 'delivery', sec: 80, score: 1, mine: false, todayN: FIRST_N }), 'no stages in a delivery');
  for (const j of STAGED) assert.ok(SCORED[j], j);
});

test('orders ask for more by stage: bigger at 2, two kinds at once from 3', () => {
  const rand = seeded(4);
  for (let i = 0; i < 200; i++) {
    const a = newOrder(6, rand, 1, 1), b = newOrder(6, rand, 1, 2), c = newOrder(6, rand, 1, 3), d = newOrder(6, rand, 1, 9);
    assert.ok(a.need >= 6 && a.need <= 9 && a.kind2 == null);
    assert.ok(b.need >= 10 && b.need <= 13 && b.kind2 == null);
    assert.ok(c.kind2 != null && c.kind2 !== c.kind && c.need >= 5 && c.need <= 7 && c.need2 >= 5 && c.need2 <= 7);
    assert.ok(d.need >= 8 && d.need <= 10 && d.need2 >= 8);
  }
  const o = { kind: 0, need: 2, got: 2, kind2: 1, need2: 2, got2: 1 };
  assert.ok(!orderFilled(o));
  assert.equal(orderShare(o), 0.75);
  assert.ok(orderFilled({ ...o, got2: 2 }) && orderFilled({ kind: 0, need: 2, got: 2 }));
});

test('a stage-3 round plays through: both kinds count, the next order keeps the stage, a move stays under the cap', () => {
  const rand = seeded(8);
  let board = newBoard(6, rand), order = newOrder(6, rand, 1, 3), filled = 0;
  for (let i = 0; i < 300; i++) {
    const m = findMove(board);
    if (!m) break;
    const r = play(board, m[0], m[1], 6, order, rand);
    assert.ok(r.pts <= PTS_MOVE_MAX);
    board = r.board; order = r.order; filled += r.filled;
    assert.equal(order.stage, 3);
    assert.ok(order.kind2 != null);
  }
  assert.ok(filled > 3, String(filled));
  assert.ok(FULL_PTS > PASS.max);
});

test('LocalCareer: hearts and stages, kept by the career, not the game', async () => {
  let now = Date.UTC(2026, 0, 5, 3);
  const w = fakeWallet(), c = new LocalCareer(w, memStore(), () => now);
  const round = async (job, mode, pts) => { const s = await c.start(job, null, mode); if (s.error) return s; now += 60e3; return { ...(await c.finish(s.run, 1, null, { pts, moves: 40 })), left0: s.left }; };
  const cheat = await round('serving', 'next', 5000);
  assert.equal(cheat.stage, 1, 'no passed round before it');
  assert.equal(cheat.left0, DAY_MAX - 1, 'a heart');
  assert.ok(cheat.pass && cheat.more);
  const two = await round('serving', 'next', 2100);
  assert.equal(two.stage, 2);
  assert.equal(two.left0, DAY_MAX - 1, 'going on takes no heart');
  assert.ok(!two.pass, '2,100 is under stage 2\'s 2,300');
  const again = await round('serving', 'again', 2400);
  assert.equal(again.stage, 2, 'the missed stage once more');
  assert.equal(again.left0, DAY_MAX - 2, 'for a heart');
  assert.ok(again.pass);
  assert.equal((await round('serving', 'again', 5000)).stage, 1, 'nothing missed: a new go');
  let last = await round('serving', 'new', 5000);
  for (let st = 2; st <= STAGE_CAP; st++) { last = await round('serving', 'next', 5000); assert.equal(last.stage, st); }
  assert.ok(last.pass && !last.more, 'the last stage ends the go');
  assert.equal((await round('serving', 'next', 5000)).stage, 1);
  assert.equal(last.left, DAY_MAX - 4);
  for (let i = 5; i < DAY_MAX; i++) last = await round('serving', 'new', 100);
  assert.equal(last.left, 0);
  assert.equal((await c.start('serving')).error, 'limit');
  assert.equal((await c.start('mart')).left, DAY_MAX - 1, 'each job has its own hearts');
  for (let i = 0; i < DAY_MAX + 3; i++) assert.ok((await c.start('delivery')).run, 'delivery has no hearts');
  now += 864e5;
  assert.ok((await c.start('serving')).run, 'a new day');
});

test('the SQL has the same numbers', () => {
  const sql = readFileSync(new URL('../supabase/218_job_stages.sql', import.meta.url), 'utf8');
  assert.match(sql, new RegExp(`day_max int not null default ${DAY_MAX} `));
  assert.match(sql, new RegExp(`stage_pass_step int not null default ${PASS.step} `));
  assert.match(sql, new RegExp(`stage_pass_max int not null default ${PASS.max} `));
  assert.match(sql, new RegExp(`stage_step numeric not null default ${STAGE_STEP} `));
  assert.match(sql, new RegExp(`stage_max numeric not null default ${STAGE_MAX} `));
  assert.match(sql, new RegExp(`stage_cap int not null default ${STAGE_CAP} `));
  assert.match(sql, new RegExp(`set stage_pass = ${PASS.base} where id in \\(${[...STAGED].map((j) => `'${j}'`).join(', ')}\\)`));
});
