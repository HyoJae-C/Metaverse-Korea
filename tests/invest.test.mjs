import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { THEMES, THEME_ICON, parseTrendCommand, pctText, unitsText, holdingWorth, sellUnits, fillAt, PRICE_TIMES } = await import('../src/core/invest.js');
const { INVEST_TEXT, THEME_NAME, whyText, newsText, dayText, feeOf, feePct } = await import('../src/ui/invest-ui.js');
const { INVEST_LABEL } = await import('../src/game/invest.js');
const { CloudSave } = await import('../src/core/cloud-save.js');
const { COMPANIES } = await import('../src/data/invest-companies.js');
const { TOWER63, tower63Width } = await import('../src/core/yeouido-models.js');
const { ROOM_INVEST, INVEST_LAYOUT } = await import('../src/core/invest-hall.js');
const { inPolygon } = await import('../src/core/seoul-grid.js');

const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'ar', 'vi', 'fr', 'pt', 'th', 'id'];

test('13 themes, the same on the server and in the game (079)', () => {
  assert.equal(THEMES.length, 13);
  const sql = read('supabase/079_invest.sql');
  for (const id of THEMES) {
    assert.ok(THEME_ICON[id], id);
    assert.ok(THEME_NAME[id], id);
    assert.match(sql, new RegExp(`\\('${id}',\\s*\\d+,`), `${id} seeded`);
  }
});

test('every word in every language', () => {
  const walk = (o, path) => {
    if (o.en !== undefined) { for (const l of LANGS) assert.ok(o[l], `${path}.${l}`); return; }
    for (const [k, v] of Object.entries(o)) walk(v, `${path}.${k}`);
  };
  walk(INVEST_TEXT, 'INVEST_TEXT');
  walk(THEME_NAME, 'THEME_NAME');
  walk(INVEST_LABEL, 'INVEST_LABEL');
  for (const l of ['en', 'ko', 'ja', 'zh', 'es', 'ar', 'vi', 'fr', 'pt', 'th', 'id']) {
    const f = read(`src/i18n/${l}.js`);
    for (const k of ['ledger.investBuy', 'ledger.investSell', 'ledger.investCancel']) assert.ok(f.includes(`'${k}'`) || f.includes(`"${k}"`), `${l} ${k}`);
  }
});

test('four prices a weekday (90, 90, 90, 120 minutes); an order fills at the next one, as the server works it out', () => {
  const at = (s) => new Date(s);
  assert.deepEqual(PRICE_TIMES, ['10:30', '12:00', '13:30', '15:30']);
  const mins = PRICE_TIMES.map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)));
  assert.deepEqual([540, ...mins].slice(1).map((m, i) => m - [540, ...mins][i]), [90, 90, 90, 120], 'the market\'s 390 minutes from 09:00');
  assert.equal(fillAt(at('2026-12-02T10:29:00+09:00')), '2026-12-02 10:30', 'Wednesday morning');
  assert.equal(fillAt(at('2026-12-02T10:30:00+09:00')), '2026-12-02 12:00', 'at a price time: the next one');
  assert.equal(fillAt(at('2026-12-02T13:45:00+09:00')), '2026-12-02 15:30');
  assert.equal(fillAt(at('2026-12-02T15:30:00+09:00')), '2026-12-03 10:30', 'after the last: tomorrow morning');
  assert.equal(fillAt(at('2026-12-04T16:00:00+09:00')), '2026-12-07 10:30', 'Friday evening: Monday');
  assert.equal(fillAt(at('2026-12-05T11:00:00+09:00')), '2026-12-07 10:30', 'Saturday: Monday');
  assert.equal(fillAt(at('2026-12-01T23:30:00Z')), '2026-12-02 10:30', 'a Korean day, not UTC');
  const sql = read('supabase/081_invest_slots.sql');
  assert.match(sql, /array\[time '10:30', time '12:00', time '13:30', time '15:30'\]/);
  assert.match(sql, /at time zone 'Asia\/Seoul'/);
  assert.match(sql, /if k::time < t then return d \+ t/, 'strictly the next price');
});

test('operators\' /흐름 command', () => {
  assert.deepEqual(parseTrendCommand('흐름 반도체 상승'), { theme: 'semi', trend: 1 });
  assert.deepEqual(parseTrendCommand('흐름 AI 급등'), { theme: 'ai', trend: 2 });
  assert.deepEqual(parseTrendCommand('trend bank crash'), { theme: 'bank', trend: -2 });
  assert.deepEqual(parseTrendCommand('흐름 조선 -1'), { theme: 'ship', trend: -1 });
  assert.deepEqual(parseTrendCommand('흐름 반도체 대박'), { bad: true });
  assert.equal(parseTrendCommand('헬기'), null);
});

test('numbers on the board', () => {
  assert.equal(pctText(0.0523), '+5.2%');
  assert.equal(pctText(-0.008), '-0.8%');
  assert.equal(pctText(0), '0.0%');
  assert.equal(unitsText(9.4219214), '9.4219');
  assert.equal(unitsText(2), '2');
  assert.deepEqual(holdingWorth({ units: 10, cost: 100000 }, 11000), { value: 110000, gain: 10000, pct: 0.1 });
  assert.equal(sellUnits(9.4219214, 1), 9.4219214, 'all is exactly what is held');
  assert.equal(sellUnits(9.4219214, 0.5), 4.7109607);
  assert.equal(dayText('2026-12-03'), '12/3');
  assert.equal(dayText('2026-12-03 10:30'), '12/3 10:30');
  assert.equal(newsText('semi', 0.08, 0), '');
  assert.ok(newsText('semi', 0.08, 2).length > 0);
  assert.notEqual(newsText('semi', 0.08, 1), newsText('semi', -0.08, 1));
  assert.equal(whyText('nope'), whyText('offline'));
});

function cloudWith(answers, user = { id: 'u1' }) {
  const c = Object.create(CloudSave.prototype);
  c.user = user;
  c.calls = [];
  c.client = { rpc: async (fn, args) => { c.calls.push([fn, args]); return answers[fn] ?? { error: { code: 'PGRST202' } }; } };
  return c;
}

test('the game asks the server, and reads "offline" when it can\'t', async () => {
  assert.equal((await cloudWith({}).investMarket()).status, 'offline', 'SQL not run yet');
  assert.equal((await cloudWith({}, null).investMine()).status, 'offline', 'not signed in');
  const c = cloudWith({ invest_order: { data: { status: 'ok', coins: 900, ver: 2, day: '2026-12-02' } } });
  assert.equal((await c.investOrder({ op: 'o1', theme: 'semi', side: 'buy', n: 100 })).day, '2026-12-02');
  assert.deepEqual(c.calls[0], ['invest_order', { p_op: 'o1', p_theme: 'semi', p_side: 'buy', p_n: 100 }]);
  await c.investCancel({ op: 'o2', order: 'o1' });
  assert.deepEqual(c.calls[1], ['invest_cancel', { p_op: 'o2', p_order: 'o1' }]);
  await c.investSetTrend({ theme: 'ai', trend: 2 });
  assert.deepEqual(c.calls[2], ['invest_set_trend', { p_theme: 'ai', p_trend: 2 }]);
});

test('the server: receipts, next close, no limit on getting rich (079)', () => {
  const sql = read('supabase/079_invest.sql');
  for (const k of ['invest_buy', 'invest_sell', 'invest_cancel']) assert.ok(sql.includes(`'${k}'`), k);
  assert.match(sql, /invest_open boolean not null default false/, 'operators only until opened');
  assert.match(sql, /public\.invest_last_close\(now\(\)\) >= o\.fill_day/, 'no cancelling once the close has passed');
  assert.match(sql, /0\.25 \* t\.trend/, 'the trend leans the move');
  assert.match(sql, /greatest\(-s\.invest_cap, least\(s\.invest_cap, r\)\)/, 'a day moves at most ±invest_cap');
  assert.doesNotMatch(sql, /invest_max|day_max|per_player/, 'no limit on how much one player invests or wins');
  assert.ok(sql.indexOf('perform 1 from public.invest_orders where status = \'pending\'') < sql.indexOf('for o in select * from public.invest_orders'), 'orders locked before any wallet');
  for (const f of ['invest_market()', 'invest_mine()', 'invest_history(text)', 'invest_order(uuid, text, text, numeric)', 'invest_cancel(uuid, uuid)', 'invest_set_trend(text, int)']) {
    assert.ok(sql.includes(`grant execute on function public.${f} to authenticated`), f);
  }
  for (const f of ['invest_fill(date)', 'invest_catch_up()']) {
    assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated`), f + ' is the server\'s own');
  }
});

test('081: four prices a day move like one day of 079, orders at the next price', () => {
  const sql = read('supabase/081_invest_slots.sql');
  assert.match(sql, /s\.invest_drift \/ 4 \+ t\.vol \* \(0\.25 \* t\.trend \/ 4 \+ \(0\.6 \* m \+ 0\.8 \* public\.invest_normal\(\)\) \/ 2\)/, 'a quarter of the drift and trend, half the spread');
  assert.match(sql, /greatest\(base \* \(1 - s\.invest_cap\), least\(base \* \(1 \+ s\.invest_cap\), p\)\)/, 'a day moves at most ±invest_cap from the day before');
  assert.match(sql, /public\.invest_last_at\(now\(\)\) >= o\.fill_at/, 'no cancelling once its price is made');
  assert.doesNotMatch(sql, /invest_max|day_max|per_player/, 'no limit on how much one player invests or wins');
  assert.ok(sql.indexOf('perform 1 from public.invest_orders where status = \'pending\'') < sql.indexOf('for o in select * from public.invest_orders'), 'orders locked before any wallet');
  for (const f of ['invest_market()', 'invest_mine()', 'invest_history(text)', 'invest_order(uuid, text, text, numeric)', 'invest_cancel(uuid, uuid)']) {
    assert.ok(sql.includes(`grant execute on function public.${f} to authenticated`), f);
  }
  for (const f of ['invest_fill(timestamp)', 'invest_catch_up()']) {
    assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated`), f + ' is the server\'s own');
  }
});

test('the desk is indoors: not in the first download', () => {
  const main = read('src/main.js');
  assert.doesNotMatch(main, /import .*['"]\.\/game\/invest\.js['"]/);
  assert.doesNotMatch(main, /import .*['"]\.\/core\/invest\.js['"]/);
  assert.match(main, /import\('\.\/game\/invest\.js'\)/);
  assert.match(read('src/game/invest.js'), /import\('\.\.\/ui\/invest-ui\.js'\)/);
});

test('two made-up companies a theme, each with a line about it', () => {
  for (const id of THEMES) {
    assert.equal(COMPANIES[id]?.length, 2, id);
    for (const co of COMPANIES[id]) {
      assert.ok(co.name.ko && co.name.en, id);
      for (const l of ['ko', 'en', 'ja', 'zh']) assert.ok(co.about[l], `${co.name.en} about.${l}`);
    }
  }
  const all = JSON.stringify(COMPANIES);
  for (const real of ['한화', '삼성', '하이닉스', '현대', '하이브', '아모레', '"바이브엔터테인먼트"', '더바이브']) assert.ok(!all.includes(real), `no real company: ${real}`);
  assert.ok(newsText('kpop', 0.08, 1, '2026-12-02').includes(' · '), 'the news names a company');
  assert.equal(newsText('kpop', 0.08, 1, '2026-12-02'), newsText('kpop', 0.08, 1, '2026-12-02'), 'the same line for everyone that day');
});

test('모두증권 is in the 63 tower: its own door, a room that loads at the door', () => {
  const stores = JSON.parse(read('public/regions/another-seoul/stores.json')).stores;
  const s = stores.find((x) => x.id === 'modu-securities');
  assert.ok(s, 'in stores.json');
  assert.equal(s.workshop, 'invest');
  assert.equal(s.front, 'landmark', 'the tower is drawn with its door: only the ring');
  assert.equal(s.size, 'invest');
  const region = JSON.parse(read('public/regions/another-seoul/region.json'));
  const off = region.districts.find((d) => d.id === 'yeouido').offset;
  const map = JSON.parse(read('public/regions/another-seoul/districts/yeouido.json'));
  const local = [s.at[0] - off[0], s.at[1] - off[1]];
  assert.ok(!map.blockers.some((b) => inPolygon(local[0], local[1], b.p)), 'the ring is outside the tower and its revolving door');
  const tower = map.landmarks.find((l) => l.type === 'tower63');
  const dist = Math.hypot(local[0] - tower.x, local[1] - tower.z);
  assert.ok(dist > 22.4 && dist < 26, `the ring is just in front of the canopy (${dist.toFixed(1)} m from the middle)`);
  assert.match(read('src/core/interior.js'), /store\.workshop === 'invest'\) return buildInvestHall/);
  assert.ok(INVEST_LAYOUT.board.w < ROOM_INVEST.w && INVEST_LAYOUT.desk.w < ROOM_INVEST.w);
});

test('the 63 tower: about half the real 249 m, half its footprint too, leaning in towards the top', () => {
  assert.ok(Math.abs(TOWER63.h - 249 / 2) < 2);
  assert.ok(Math.abs(TOWER63.len - 68 / 2) < 0.6 && Math.abs(TOWER63.w0 - 44 / 2) < 0.6);
  const tower = JSON.parse(read('public/regions/another-seoul/districts/yeouido.json')).landmarks.find((l) => l.type === 'tower63');
  assert.ok(tower.len >= TOWER63.len && tower.w >= TOWER63.w0, 'its podium (and blocker) holds the whole foot');
  assert.equal(tower63Width(0), TOWER63.w0);
  assert.equal(tower63Width(1), TOWER63.w1);
  assert.ok(tower63Width(0.25) - tower63Width(0.5) > tower63Width(0.5) - tower63Width(0.75), 'flared at the foot, nearly straight above');
  assert.doesNotMatch(read('src/core/yeouido-models.js'), /Hanwha|한화/i, 'no real brand on the crown');
});

test('084: the home computer\'s fee, worked out by the server, shown the same in the game', () => {
  const sql = read('supabase/084_invest_home_fee.sql');
  assert.match(sql, /invest_home_fee numeric not null default 0\.01/); // 1%, changeable without a release
  assert.match(sql, /place = 'modu-securities'/); // free only at the desk, by the server's own spot report
  assert.match(sql, /'invest_fee'/); // its own receipt line
  assert.match(sql, /ceil\(p_n \* v_rate\)/);
  const stores = JSON.parse(read('public/regions/another-seoul/stores.json')).stores;
  assert.equal(stores.find((s) => s.id === 'modu-securities')?.workshop, 'invest');
  // (rounded up like the server; floats don't add a won)
  assert.equal(feeOf(100000, 0.01), 1000);
  assert.equal(feeOf(700, 0.01), 7);
  assert.equal(feeOf(12345, 0.01), 124);
  assert.equal(feeOf(100000, 0), 0);
  assert.equal(feePct(0.01), '1%');
  assert.equal(feePct(0.005), '0.5%');
  for (const k of ['feeHow', 'feeBuy', 'feeSell', 'feeTaken', 'look']) for (const l of LANGS) assert.ok(INVEST_TEXT[k][l], k + ' ' + l);
  for (const l of LANGS) assert.ok(INVEST_LABEL.pc[l], 'pc ' + l);
});

test('every home has a computer: the old desk in the starter room, and a home made before gets it once', async () => {
  const { starterLayout, COMPUTERS, furnitureById } = await import('../src/core/furniture.js');
  assert.ok(starterLayout(9, 8).some((i) => COMPUTERS.has(i.id)));
  for (const id of COMPUTERS) assert.ok(furnitureById(id), id);
  assert.ok(!furnitureById('desk').item, 'the old desk is free');
  const decor = read('src/game/decor.js');
  assert.match(decor, /function givePc\(\)/);
  assert.match(read('src/main.js'), /decorGame\.pcAct\(p\)/);
  for (const l of LANGS) {
    const s = read(`src/i18n/${l}.js`);
    for (const k of ['ledger.investFee', 'pc.stocks', 'pc.given', 'pc.inDecor']) assert.ok(s.includes(`'${k}'`) || s.includes(`"${k}"`), l + ' ' + k);
  }
});
