// Shifts that go on by stages (core/career.js) and the day's 10 of a job.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DAY_MAX, STAGE_CAP, STAGE_STEP, STAGE_MAX, PASS, STAGED, stageBonus, passPts, passed, stars } from '../src/core/career.js';
import { newOrders, newTicket, ticketShare, ORDERS_FROM, ORDERS_SHOWN, play, newBoard, findMove, FULL_PTS, PTS_MOVE_MAX } from '../src/core/match3.js';
import { LocalCareer, shiftPayFor, FIRST_N, SCORED } from '../src/core/career.js';

const seeded = (s = 7) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const fakeWallet = () => { const w = { got: [], add(n) { w.got.push(n); } }; return w; };

test('a stage pays 10% more than the one before, at most 50%; its goal rises to 3,500', () => {
  assert.deepEqual([1, 2, 3, 6, 7, 40].map(stageBonus), [1, 1.1, 1.2, 1.5, 1.5, 1.5]);
  assert.deepEqual([1, 2, 6, 7, 40].map(passPts), [800, 1000, 1800, 2000, 2400]);
  assert.ok(passed(1, 800) && !passed(1, 799) && !passed(2, 800));
  assert.deepEqual([stars(1, 799, 3000), stars(1, 800, 3000), stars(1, 1900, 3000), stars(1, 3000, 3000)], [0, 1, 2, 3]);
  const base = { job: 'serving', sec: 60, score: 1, mine: false, todayN: FIRST_N };
  assert.equal(shiftPayFor({ ...base, stage: 3 }), Math.round(shiftPayFor(base) * 1.2 / 10) * 10);
  assert.equal(shiftPayFor({ job: 'delivery', sec: 80, score: 1, mine: false, todayN: FIRST_N, stage: 6 }), shiftPayFor({ job: 'delivery', sec: 80, score: 1, mine: false, todayN: FIRST_N }), 'no stages in a delivery');
  for (const j of STAGED) assert.ok(SCORED[j], j);
});

test('orders: none before stage 3, then three tickets at once of different kinds, bigger by stage', () => {
  const rand = seeded(4);
  assert.equal(ORDERS_FROM, 3);
  for (let i = 0; i < 200; i++) {
    assert.deepEqual(newOrders(6, rand, 1).tickets, []);
    assert.deepEqual(newOrders(6, rand, 2).tickets, []);
    const c = newOrders(6, rand, 3), d = newOrders(6, rand, 10);
    assert.equal(c.tickets.length, ORDERS_SHOWN);
    assert.equal(new Set(c.tickets.map((t) => t.kind)).size, ORDERS_SHOWN);
    assert.ok(c.tickets.every((t) => t.need >= 3 && t.need <= 4 && t.got === 0));
    assert.ok(d.tickets.every((t) => t.need >= 6 && t.need <= 7));
    assert.ok(![0, 1].includes(newTicket(6, rand, 3, [0, 1]).kind));
  }
  assert.equal(ticketShare({ need: 4, got: 1 }), 0.25);
  assert.equal(ticketShare({ need: 4, got: 9 }), 1);
});

test('a stage-3 round plays through: any ticket fills, three stay up, a move stays under the cap', () => {
  const rand = seeded(8);
  let board = newBoard(6, rand), orders = newOrders(6, rand, 3), filled = 0;
  for (let i = 0; i < 300; i++) {
    const m = findMove(board);
    if (!m) break;
    const r = play(board, m[0], m[1], 6, orders, rand);
    assert.ok(r.pts <= PTS_MOVE_MAX);
    board = r.board; orders = r.orders; filled += r.filled;
    assert.equal(orders.stage, 3);
    assert.equal(new Set(orders.tickets.map((t) => t.kind)).size, ORDERS_SHOWN);
  }
  assert.ok(filled > 10, String(filled));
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
  const two = await round('serving', 'next', 900);
  assert.equal(two.stage, 2);
  assert.equal(two.left0, DAY_MAX - 1, 'going on takes no heart');
  assert.ok(!two.pass, '900 is under stage 2\'s 1,000');
  const again = await round('serving', 'again', 1100);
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
  assert.match(sql, new RegExp(`stage_step numeric not null default ${STAGE_STEP} `));
  assert.match(sql, new RegExp(`stage_max numeric not null default ${STAGE_MAX} `));
  assert.match(sql, new RegExp(`stage_cap int not null default ${STAGE_CAP} `));
  const easier = readFileSync(new URL('../supabase/220_stages_easier.sql', import.meta.url), 'utf8');
  assert.ok(easier.includes(`set stage_pass = ${PASS.base}, stage_pass_step = ${PASS.step}, stage_pass_max = ${PASS.max} where id in (${[...STAGED].map((j) => `'${j}'`).join(', ')})`));
  assert.ok(easier.includes(`set full_pts = ${FULL_PTS} where id in ('serving', 'wrap')`));
});
