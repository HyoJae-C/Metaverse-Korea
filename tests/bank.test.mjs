import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { checkSend, parseAmount, sendCap, MEMOS } = await import('../src/core/bank.js');
const { BANK_TEXT, whyText } = await import('../src/ui/bank-ui.js');
const { CloudSave } = await import('../src/core/cloud-save.js');
const { BANK_LABEL } = await import('../src/game/bank.js');

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('what the form checks before asking the server', () => {
  const base = { to: 'Mina', n: 5000, balance: 20000, min: 1000, max: 500000, me: 'Yozi' };
  assert.equal(checkSend(base), null);
  assert.equal(checkSend({ ...base, to: '  ' }), 'name');
  assert.equal(checkSend({ ...base, to: 'yo zi' }), 'self', 'same name, any case or spaces');
  assert.equal(checkSend({ ...base, n: 999 }), 'amount');
  assert.equal(checkSend({ ...base, n: 500001 }), 'amount');
  assert.equal(checkSend({ ...base, n: NaN }), 'amount');
  assert.equal(checkSend({ ...base, n: 30000 }), 'poor');
});

test('the amount box takes commas, ₩ and spaces', () => {
  assert.equal(parseAmount('12,000'), 12000);
  assert.equal(parseAmount(' ₩5000 '), 5000);
  assert.ok(Number.isNaN(parseAmount('5k')));
  assert.ok(Number.isNaN(parseAmount('-500')));
  assert.ok(Number.isNaN(parseAmount('')));
});

function cloudWith(answers, user = { id: 'u1' }) {
  const c = Object.create(CloudSave.prototype);
  c.user = user;
  c.calls = [];
  c.client = { rpc: async (fn, args) => { c.calls.push([fn, args]); return answers[fn] ?? { error: { code: 'PGRST202' } }; } };
  return c;
}

test('closed ("coming soon") unless the server says this account may send', async () => {
  assert.equal((await cloudWith({}).bankStatus()).open, false, 'SQL not run yet');
  assert.equal((await cloudWith({}, null).bankStatus()).open, false, 'not signed in');
  assert.equal((await cloudWith({ bank_status: { data: { status: 'ok', open: false, min: 1000, max: 500000 } } }).bankStatus()).open, false);
  assert.equal((await cloudWith({ bank_status: { data: { status: 'ok', open: 'yes' } } }).bankStatus()).open, false, 'only a real true opens it');
  const before077 = await cloudWith({ bank_status: { data: { status: 'ok', open: true, min: 1000, max: 500000 } } }).bankStatus();
  assert.equal(before077.open, true);
  assert.equal(before077.max, 500000);
  assert.equal(before077.ready, true, 'before 077: no rules');
  assert.equal(before077.left, null);
  assert.equal(before077.keep, 0);
  const st = await cloudWith({ bank_status: { data: { status: 'ok', open: true, min: 1000, max: 250000, op: false, ready: false, days: 3, missions: 12, min_days: 7, min_missions: 35, keep: 1000000, day_max: 250000, left: 50000, friends_only: true } } }).bankStatus();
  assert.deepEqual(st, { open: true, min: 1000, max: 250000, op: false, ready: false, days: 3, missions: 12, minDays: 7, minMissions: 35, keep: 1000000, dayMax: 250000, left: 50000, friendsOnly: true });
});

test('sending asks the server once, and news of money sent to me', async () => {
  assert.equal((await cloudWith({}).bankSend({ op: 'x', to: 'Mina', n: 1000, memo: 'thanks' })).status, 'offline');
  const c = cloudWith({ bank_send: { data: { status: 'ok', coins: 9000, ver: 3, name: 'Mina', n: 1000 } } });
  assert.equal((await c.bankSend({ op: 'id1', to: 'Mina with a long name', n: 1000.4, memo: 'coffee' })).status, 'ok');
  assert.deepEqual(c.calls[0], ['bank_send', { p_op: 'id1', p_to: 'Mina with a long', p_n: 1000, p_memo: 'coffee' }]);
  const r = await cloudWith({ bank_news: { data: { status: 'ok', coins: 6000, ver: 9, items: [{ name: 'Op', n: 5000, memo: 'trip' }, { name: 'x', n: 0 }] } } }).bankNews();
  assert.deepEqual(r, { items: [{ name: 'Op', n: 5000, memo: 'trip' }], coins: 6000, ver: 9 });
  assert.equal(await cloudWith({}).bankNews(), null);
});

test('the server only lets operators send, and moves both wallets in one go', () => {
  const sql = read('supabase/028_bank.sql');
  assert.match(sql, /bank_open boolean not null default false/);
  assert.match(sql, /if not \(coalesce\(s\.bank_open, false\) or exists \(select 1 from public\.operators/);
  assert.match(sql, /order by user_id for update/);
  for (const m of MEMOS) assert.ok(sql.includes(`'${m}'`), m);
  assert.match(sql, /revoke all on public\.bank_transfers from anon, authenticated/);
});

test('Seoul Bank: the head office on Euljiro and a branch where people spend, each in a tall building on a big street', async () => {
  const { nearestFacade } = await import('../src/core/storefronts.js');
  const { pointInPoly } = await import('../src/core/collision.js');
  const R = 'public/regions/another-seoul/';
  const region = JSON.parse(read(R + 'region.json'));
  const mapOf = (d) => {
    if (d === 'seongsu') return JSON.parse(read(R + 'map.json')).buildings;
    const e = region.districts.find((x) => x.id === d);
    const [ox, oz] = e.offset;
    return JSON.parse(read(R + (e.file || e.map))).buildings.map((b) => ({ ...b, p: b.p.map(([x, z]) => [x + ox, z + oz]) }));
  };
  const stores = JSON.parse(read(R + 'stores.json')).stores;
  const banks = stores.filter((s) => s.workshop === 'bank');
  assert.deepEqual(banks.map((b) => b.district).sort(), ['euljiro', 'gangnam', 'seongsu', 'yeouido']); // (Jongno: once its offices round Jonggak are on the map)
  assert.equal(banks.find((b) => b.id === 'seoul-bank').name.ko, '서울은행 본점'); // (the id stays: saved trips and guides name it)
  for (const b of banks) {
    assert.equal(b.front, 'bank', `${b.id}: a bank's front (pillars, stone canopy), not a shop's`);
    assert.match(b.name.ko, /^서울은행/);
    const bs = mapOf(b.district);
    const f = nearestFacade(bs, b.at[0], b.at[1], (x, z) => bs.some((q) => pointInPoly(x, z, q.p)));
    assert.ok(f && Math.hypot(f.x - b.at[0], f.z - b.at[1]) < 3, `${b.id} by a wall`);
    const home = bs.find((q) => pointInPoly(f.x - f.nx * 0.5, f.z - f.nz * 0.5, q.p));
    assert.ok(home.h >= 30, `${b.id}: in a tall building (${home.h} m), not a small old one (Yozi 2026-12-02)`);
    for (const o of stores) if (o !== b) assert.ok(Math.hypot(o.at[0] - b.at[0], o.at[1] - b.at[1]) > 8, `${b.id} has its wall to itself (${o.id})`);
  }
  assert.equal(BANK_TEXT.soon.ko, '🚧 준비중입니다');
  const langs = ['en', 'ko', 'ja', 'zh', 'es', 'ar', 'vi', 'fr', 'th', 'id'];
  const walk = (o, path) => {
    if (o.en) { for (const l of langs) assert.ok(o[l], `${path} ${l}`); return; }
    for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
  };
  walk(BANK_TEXT, 'BANK_TEXT');
  walk(BANK_LABEL, 'BANK_LABEL');
});

test('side-account rules: keep 1,000,000 and send 250,000 a day at most (077)', () => {
  const base = { to: 'Mina', n: 200000, balance: 1300000, min: 1000, max: 250000, me: 'Yozi', keep: 1000000, left: 250000 };
  assert.equal(checkSend(base), null);
  assert.equal(checkSend({ ...base, n: 250001 }), 'amount', 'over one transfer');
  assert.equal(checkSend({ ...base, balance: 1150000 }), 'keep', 'would leave 950,000');
  assert.equal(checkSend({ ...base, balance: 1200000 }), null, 'leaves exactly 1,000,000');
  assert.equal(checkSend({ ...base, left: 100000 }), 'daylimit');
  assert.equal(checkSend({ ...base, balance: 5000000, keep: 0, left: null, n: 250000 }), null, 'operators: no keep, no daily limit');
  assert.equal(sendCap({ balance: 1150000, max: 250000, keep: 1000000, left: 250000 }), 150000);
  assert.equal(sendCap({ balance: 3000000, max: 250000, keep: 1000000, left: 40000 }), 40000);
  assert.equal(sendCap({ balance: 900000, max: 250000, keep: 1000000, left: 250000 }), 0);
  assert.equal(sendCap({ balance: 9000000, max: 250000 }), 250000);
});

test('the bank says why, with the numbers', () => {
  globalThis.localStorage = { getItem: () => 'en', setItem: () => {}, removeItem: () => {} };
  for (const k of ['young', 'keep', 'daylimit', 'notfriend']) assert.ok(BANK_TEXT.why[k]?.ko, k);
  const t = whyText('young', { days: 3, missions: 12, minDays: 7, minMissions: 35 });
  assert.ok(t.includes('7') && t.includes('35') && t.includes('12'), t);
  assert.ok(!whyText('keep', { keep: 1000000, cap: 150000 }).includes('{'));
  assert.ok(!whyText('daylimit', { dayMax: 250000, left: 0 }).includes('{'));
});

test('the server checks the side-account rules, not just the form (077)', () => {
  const sql = read('supabase/077_bank_rules.sql');
  assert.match(sql, /bank_keep bigint not null default 1000000/);
  assert.match(sql, /bank_day_max bigint not null default 250000/);
  assert.match(sql, /bank_friends_only boolean not null default true/);
  assert.match(sql, /not v_op and not public\.gift_ready\(uid\)/, '7 days + 35 missions, same as gifts');
  assert.match(sql, /not public\.are_friends\(uid, v_to\)/);
  assert.match(sql, /w\.coins - p_n < s\.bank_keep/);
  assert.match(sql, /bank_sent_today\(uid\) \+ p_n > s\.bank_day_max/);
  assert.match(sql, /at time zone 'Asia\/Seoul'/, 'a Korean day');
  // The rules are checked after the sender's wallet is locked, so two sends at once can't both fit.
  assert.ok(sql.indexOf('for update') < sql.indexOf('bank_sent_today(uid) + p_n'));
});

test('savings: asked of the server, hidden when it can\'t be asked (078)', async () => {
  assert.equal(await cloudWith({}).savingsStatus(), null, 'SQL not run yet');
  assert.equal(await cloudWith({ savings_status: { data: { status: 'ok', open: false, amount: 5 } } }).savingsStatus(), null, 'switched off');
  assert.deepEqual(await cloudWith({ savings_status: { data: { status: 'ok', open: true, amount: 600000, today: 600, new: 1200, total: 3000, last: 1200, rate: 0.001, cap: 5000000 } } }).savingsStatus(),
    { amount: 600000, today: 600, week: 0, next: '', weekly: false, got: 1200, total: 3000, last: 1200, rate: 0.001, cap: 5000000, rates: [], min: 0, deposits: [] }, 'before 082');
  const after082 = await cloudWith({ savings_status: { data: { status: 'ok', open: true, amount: 600000, low: 500000, week: 250, next: '2026-12-07', new: 0, total: 0, last: 0, rate: 0.0005, cap: 0,
    rates: { 52: 0.13, 2: 0.05, 12: 0.08, 24: 0.1 }, min: 10000, deposits: [{ id: 3, n: 1000000, weeks: 12, rate: 0.08, interest: 18461, ends: '2027-02-24T02:00:00Z', left: 7257600 }, { id: 0, n: 5 }] } } }).savingsStatus();
  assert.equal(after082.weekly, true);
  assert.equal(after082.week, 250);
  assert.deepEqual(after082.rates, [[2, 0.05], [12, 0.08], [24, 0.1], [52, 0.13]], 'shortest term first');
  assert.deepEqual(after082.deposits, [{ id: 3, n: 1000000, weeks: 12, rate: 0.08, interest: 18461, ends: '2027-02-24T02:00:00Z', left: 7257600 }]);
  const d = cloudWith({ deposit_open: { data: { status: 'ok', amount: 0, id: 4 } }, deposit_break: { data: { status: 'ok', amount: 1000000 } } });
  assert.equal((await d.depositOpen({ op: 'o3', weeks: 12.2, n: 1000000.4 })).status, 'ok');
  assert.deepEqual(d.calls[0], ['deposit_open', { p_op: 'o3', p_weeks: 12, p_n: 1000000 }]);
  assert.equal((await d.depositBreak(4)).status, 'ok');
  assert.deepEqual(d.calls[1], ['deposit_break', { p_id: 4 }]);
  assert.equal((await cloudWith({}).depositOpen({ op: 'o4', weeks: 2, n: 1 })).status, 'offline');
  const c = cloudWith({ savings_move: { data: { status: 'ok', coins: 400000, ver: 5, amount: 600000 } } });
  assert.equal((await c.savingsMove({ op: 'o1', n: -1000.2 })).status, 'ok');
  assert.deepEqual(c.calls[0], ['savings_move', { p_op: 'o1', p_n: -1000 }]);
  assert.equal((await cloudWith({}).savingsMove({ op: 'o2', n: 5 })).status, 'offline');
});

test('savings: 0.1% a day on up to 5,000,000, worked out by the server (078)', () => {
  const sql = read('supabase/078_savings.sql');
  assert.match(sql, /savings_rate numeric not null default 0\.001/);
  assert.match(sql, /savings_cap bigint not null default 5000000/);
  assert.match(sql, /least\(a, s\.savings_cap\) \* s\.savings_rate/, 'interest on at most the cap');
  assert.match(sql, /at time zone 'Asia\/Seoul'/, 'a Korean day');
  assert.match(sql, /revoke all on public\.savings from anon, authenticated/);
  assert.match(sql, /v\.amount \+ p_n > s\.savings_cap/);
  for (const k of ['save', 'saved', 'rate', 'putIn', 'takeOut', 'interest']) assert.ok(BANK_TEXT[k]?.ko, k);
  for (const k of ['full', 'short', 'typeAmount']) assert.ok(BANK_TEXT.why[k]?.ko, k);
});

test('082: a savings account paid every Monday on the week\'s lowest amount, term deposits, no cap', async () => {
  const sql = read('supabase/082_bank_deposits.sql');
  assert.match(sql, /\{"2":0\.05,"4":0\.06,"12":0\.08,"24":0\.10,"52":0\.13\}/, '2, 4, 12, 24 weeks and a year at 5, 6, 8, 10, 13% a year (Yozi 2026-12-02)');
  assert.match(sql, /savings_rate = 0\.0005, savings_cap = 0/, '2.6% a year, no cap');
  assert.match(sql, /extract\(isodow from today\)/, 'Mondays');
  assert.match(sql, /at time zone 'Asia\/Seoul'/, 'Korean Mondays');
  assert.match(sql, /week_low = least\(week_low, amount \+ p_n\)/, 'taking money out lowers the week\'s amount');
  assert.match(sql, /floor\(p_n \* r \* p_weeks \/ 52\.0\)/, 'a term earns rate × weeks / 52');
  assert.match(sql, /status = 'broken'[\s\S]*amount = amount \+ d\.n,/, 'taken out early: the money only');
  assert.match(sql, /a := a \+ d\.n \+ d\.interest/, 'ended: money and interest back to the account');
  assert.match(sql, /revoke all on public\.deposits from anon, authenticated/);
  for (const fn of ['deposit_open(uuid, int, bigint)', 'deposit_break(bigint)', 'savings_status()']) assert.ok(sql.includes(`grant execute on function public.${fn} to authenticated`), fn);
  const { depositInterest, pctYear } = await import('../src/ui/bank-ui.js');
  assert.equal(depositInterest(1000000, 0.13, 52), 130000);
  assert.equal(depositInterest(1000000, 0.05, 2), 1923, 'the server\'s floor');
  assert.equal(pctYear(0.0005 * 52), '2.6');
  for (const k of ['deposit', 'locked', 'depIntro', 'weeks', 'year', 'term', 'depGo', 'depItem', 'depBreak', 'depBreakSure', 'depOk', 'depBack']) assert.ok(BANK_TEXT[k]?.ko, k);
  for (const k of ['depMin', 'gone']) assert.ok(BANK_TEXT.why[k]?.ko, k);
});

test('the bank window loads on first use, not in the first download', () => {
  const src = read('src/game/bank.js');
  assert.ok(!/^import .*bank-ui/m.test(src), 'no static import of ui/bank-ui.js');
  assert.match(src, /import\('\.\.\/ui\/bank-ui\.js'\)/);
});
