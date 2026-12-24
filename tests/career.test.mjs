import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  LEVELS, PER_MIN, STD_SEC, MIN_SEC, FIRST_N, FIRST_PAY, CHANGE_DAYS,
  levelOf, skillOf, hourly, shiftPayFor, xpFor, nextChange, LocalCareer, SIDE_JOBS, PAY_MULT, SCORED, SKILL,
} from '../src/core/career.js';
import * as STOCK from '../src/core/stock.js';
import { DAY_MAX } from '../src/core/career.js';

const memStore = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const fakeWallet = () => { const w = { got: [], add(n, note, opt) { w.got.push({ n, opt }); } }; return w; };

SKILL.open = true; // (the tests below are of job skill when it is open)

test('job skill is closed for now: no picking a job, no bonus, no skill', async () => {
  SKILL.open = false;
  try {
    const base = { job: 'serving', sec: 60, score: 1, todayN: FIRST_N };
    assert.equal(shiftPayFor({ ...base, mine: true, xp: 2500 }), shiftPayFor({ ...base, mine: false, xp: 0 }));
    const store = new Map();
    const c = new LocalCareer({ add() {} }, { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, () => Date.UTC(2026, 11, 24, 3));
    assert.equal((await c.choose('delivery')).error, 'closed');
    const sql = readFileSync(new URL('../supabase/219_skill_closed.sql', import.meta.url), 'utf8');
    assert.match(sql, /skill_on boolean not null default false/);
    assert.match(sql, /if not cfg\.skill_on then return jsonb_build_object\('status', 'closed'\)/);
  } finally { SKILL.open = true; }
});

test('hourly pay follows the curve Yozi approved: base 25k, Lv1 30k, Lv3 40k, Lv5 50k, Lv10 60k', () => {
  const near = (a, b) => Math.abs(a - b) <= 1000;
  assert.ok(near(hourly(null), 25000));
  assert.ok(near(hourly(1), 30000));
  assert.ok(near(hourly(3), 40000));
  assert.ok(near(hourly(5), 50000));
  assert.ok(near(hourly(10), 60000));
});

test('levels: first ones come fast, Lv10 takes a month of an hour a day', () => {
  // a shift is about 1.5 minutes and gives 2 points on average: 40 shifts an hour
  const hoursTo = (lv) => LEVELS.find((l) => l.lv === lv).xp / 2 / 40;
  assert.ok(hoursTo(3) <= 1, 'Lv3 within the first hour');
  assert.ok(hoursTo(5) >= 4 && hoursTo(5) <= 8, 'Lv5 in about a week');
  assert.ok(hoursTo(10) >= 30, 'Lv10 takes 30+ hours');
  assert.equal(levelOf(0).lv, 1);
  assert.equal(levelOf(59).lv, 2);
  assert.equal(levelOf(60).lv, 3);
  assert.equal(levelOf(99999).lv, 10);
  assert.deepEqual(skillOf(70), { lv: 3, mult: 1.6, xp: 70, into: 10, need: 140 });
  assert.equal(skillOf(2500).need, 0);
});

test('shift pay: first five of the day pay 5,000, then time x level, too fast pays nothing', () => {
  const D = STD_SEC.delivery / 60; // (a shift without points: the delivery run)
  assert.equal(shiftPayFor({ job: 'delivery', sec: 90, score: 1, mine: false, todayN: 0 }), FIRST_PAY);
  assert.equal(shiftPayFor({ job: 'delivery', sec: 90, score: 1, mine: false, todayN: FIRST_N }), Math.round(PER_MIN * D / 10) * 10);
  const lv10 = shiftPayFor({ job: 'delivery', sec: 90, score: 1, mine: true, xp: 2500, todayN: 9 });
  assert.equal(lv10, Math.round(PER_MIN * D * 2.4 / 10) * 10);
  // dawdling is not paid: time counts up to the job's standard
  assert.equal(shiftPayFor({ job: 'mart', sec: 600, score: 1, mine: false, todayN: 9 }), shiftPayFor({ job: 'mart', sec: STD_SEC.mart, score: 1, mine: false, todayN: 9 }));
  assert.equal(shiftPayFor({ job: 'mart', sec: MIN_SEC.mart - 1, score: 1, mine: true, todayN: 0 }), 0);
  // the store's shelves pay by their points, like the hall
  assert.equal(shiftPayFor({ job: 'mart', sec: 60, score: 1, mine: false, todayN: FIRST_N }), shiftPayFor({ job: 'serving', sec: 60, score: 1, mine: false, todayN: FIRST_N }));
  assert.ok(shiftPayFor({ job: 'serving', sec: 90, score: 0, mine: false, todayN: 9 }) > 0, 'showing up still pays');
  assert.equal(xpFor(0), 1); assert.equal(xpFor(1), 3);
});

test('LocalCareer: no daily limit for delivery, skill only for my job, change once a week', async () => {
  let now = Date.UTC(2026, 10, 21, 3);
  const w = fakeWallet();
  const c = new LocalCareer(w, memStore(), () => now);
  assert.equal((await c.choose('delivery')).job, 'delivery');
  assert.equal((await c.choose('serving')).error, 'wait');
  for (let i = 0; i < DAY_MAX; i++) {
    const { run } = await c.start('delivery');
    now += 60e3;
    const r = await c.finish(run, 1, null);
    assert.ok(r.paid > 0, `shift ${i + 1} pays`);
  }
  assert.equal(w.got.length, DAY_MAX, 'more than the five well-paid ones');
  assert.ok((await c.start('delivery')).run, 'delivery has no hearts');
  assert.ok(w.got.slice(0, 5).every((g) => g.n === FIRST_PAY));
  const { run } = await c.start('serving');
  now += 60e3;
  assert.equal((await c.finish(run, 1, null)).xp, 0, 'not my job: no skill');
  const info = await c.info();
  assert.equal(info.skills.delivery.xp, DAY_MAX * 3);
  assert.equal(info.skills.serving.shifts, 1);
  const fast = await c.start('mart');
  now += 3e3;
  assert.equal((await c.finish(fast.run, 1, null)).error, 'fast');
  now += CHANGE_DAYS * 864e5;
  assert.equal((await c.choose('serving')).job, 'serving');
  assert.equal(nextChange(0, now), 0);
});

test('the SQL has the same numbers as the game', () => {
  const sql = readFileSync(new URL('../supabase/065_jobs.sql', import.meta.url), 'utf8');
  for (const l of LEVELS) assert.match(sql, new RegExp(`\\(${l.lv}, ${l.xp}, ${l.mult}(\\.0)?\\)`), `level ${l.lv}`);
  const side = readFileSync(new URL('../supabase/212_arctic_wrap.sql', import.meta.url), 'utf8'); // (the North Pole's gift-wrapping shift)
  for (const [job, sec] of Object.entries(STD_SEC)) if (job !== 'serving' && job !== 'wrap' && job !== 'mart') assert.match(SIDE_JOBS.includes(job) ? side : sql, new RegExp(`\\('${job}', ${sec}, \\d+,`), job); // (serving: 214_serving_match3.sql, tests/match3.test.mjs)
  for (const job of SIDE_JOBS) assert.match(side, new RegExp(`'${job}', \\d+, \\d+, 'job', ${PAY_MULT[job]}\\)`), job + ' pay'); // (its seconds: 215_wrap_match3.sql)
  const stock = readFileSync(new URL('../supabase/217_mart_stock.sql', import.meta.url), 'utf8'); // (the store's shelves, core/stock.js)
  assert.match(stock, new RegExp(`std_sec = ${STD_SEC.mart}, pay_lo = ${SCORED.mart.lo}, pay_hi = ${SCORED.mart.hi}, full_pts = ${STOCK.FULL_PTS}, pts_move_max = ${STOCK.PTS_MOVE_MAX}, moves_sec = ${STOCK.MOVES_PER_SEC}\\s+where id = 'mart'`));
  const fast = readFileSync(new URL('../supabase/216_job_min_sec.sql', import.meta.url), 'utf8'); // (the shortest shifts that pay)
  for (const [job, sec] of Object.entries(MIN_SEC)) assert.match(fast, new RegExp(`\\('${job}', ${sec}\\)`), job + ' min_sec');
  assert.match(sql, new RegExp(`per_min int not null default ${PER_MIN}`));
  assert.match(sql, new RegExp(`first_n int not null default ${FIRST_N}`));
  assert.match(sql, new RegExp(`first_pay int not null default ${FIRST_PAY}`));
  assert.match(sql, new RegExp(`change_days int not null default ${CHANGE_DAYS}`));
});
