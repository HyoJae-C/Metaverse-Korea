import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { THEMES, THEME_ICON, parseTrendCommand, pctText, unitsText, holdingWorth, sellUnits, INDEX, INVERSE, tickOf, onTick, priceText, liveQuote, STOCKS, sectorOf } = await import('../src/core/invest.js');
const { INVEST_TEXT, THEME_NAME, whyText, newsText, dayText, themeName, company, moodText, rumorLines, rumorResults, newsFeed, feeOf, feePct } = await import('../src/ui/invest-ui.js');
const { INVEST_LABEL } = await import('../src/game/invest.js');
const { CloudSave } = await import('../src/core/cloud-save.js');
const { COMPANIES } = await import('../src/data/invest-companies.js');
const { TOWER63, tower63Width } = await import('../src/core/yeouido-models.js');
const INVEST_CORE = await import('../src/core/invest.js');
const { ROOM_INVEST, INVEST_LAYOUT, drawChart, drawBoard } = await import('../src/core/invest-hall.js');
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

test('083: every theme starts at its own price, and the index follows the themes', () => {
  const sql = read('supabase/083_invest_index.sql');
  const starts = THEMES.map((id) => Number(new RegExp(`\\('${id}', (\\d+)\\)`).exec(sql)?.[1]));
  assert.ok(starts.every((v) => v > 0), 'a start for each theme');
  assert.equal(new Set(starts).size, THEMES.length, 'no two themes start at the same price');
  assert.match(sql, /update public\.invest_prices set price = round\(price \* k, 4\)/, 're-based, not reset');
  assert.match(sql, /update public\.invest_holdings set units = trunc\(units \/ k, 8\)/, 'a holding keeps its worth');
  assert.equal(INDEX, 'all');
  assert.ok(!THEMES.includes(INDEX), 'the index is not one of the 13 (no trend, no companies)');
  assert.match(sql, /\('all', 0, '모두 종합지수', 'Modu Composite', [\d.]+, 1000, true\)/);
  assert.match(sql, /order by composite, ord loop/, 'the index is made after the themes');
  assert.match(sql, /r := case when movers > 0 then moved \/ movers else 0 end/, 'the average of their moves');
  assert.match(sql, /where id = p_theme and not composite/, 'operators cannot set its trend');
  assert.ok(THEME_ICON[INDEX] && THEME_NAME[INDEX]);
  assert.equal(parseTrendCommand('흐름 all 상승')?.bad, true);
  assert.equal(newsText(INDEX, 0.05, 2, '2026-12-02'), newsText(INDEX, 0.05, 1, '2026-12-02'), 'one line for the index, no company');
  assert.notEqual(newsText(INDEX, 0.05, 1), newsText(INDEX, -0.05, 1));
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

test('the lobby\'s back wall: the board on the left, the graph on the right; the news on the east wall', () => {
  const G = INVEST_LAYOUT.chart, B = INVEST_LAYOUT.board, N = INVEST_LAYOUT.news;
  assert.ok(B.x + B.w / 2 < G.x - G.w / 2, 'side by side, not over each other');
  assert.ok(B.x - B.w / 2 > -ROOM_INVEST.w / 2 && G.x + G.w / 2 < ROOM_INVEST.w / 2, 'both on the wall');
  for (const S of [B, G]) assert.ok(S.y + S.h / 2 < ROOM_INVEST.h && S.y - S.h / 2 > 1.9, 'under the ceiling, over the clerks\' heads');
  assert.ok(B.h >= 3.5, 'text a third bigger than on the 2.7 m board');
  assert.ok(N.z - N.w / 2 > INVEST_LAYOUT.lift.z + 1.6 && N.z + N.w / 2 < ROOM_INVEST.d / 2, 'the news: clear of the lift and its sign');
  assert.ok(N.y + N.h / 2 < ROOM_INVEST.h && N.y - N.h / 2 > 1.2);
  const hall = read('src/core/invest-hall.js');
  assert.match(hall, /newsWall\.position\.set\(w \/ 2 - 0\.06, N\.y, N\.z\);/, 'on the east wall, no longer on the glass');
  const ctx = () => {
    const log = { strokes: [], texts: [] };
    const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'stroke' ? () => log.strokes.push(o.strokeStyle) : k === 'fillText' ? (t) => log.texts.push(String(t)) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
    return { g, log };
  };
  const up = ctx();
  drawChart(up.g, 1024, 544, { title: '📊 모두 종합지수', price: '1,020', pct: '2.0%', change: 0.02, points: [1000, 990, 1020], from: '12/1 15:30', to: '12/2 12:00' });
  assert.equal(up.log.strokes.at(-1), '#ff5a5f');
  for (const t of ['📊 모두 종합지수', '1,020', '▲ 2.0%', '1,020', '990', '12/1 15:30', '12/2 12:00']) assert.ok(up.log.texts.includes(t), t);
  const down = ctx();
  drawChart(down.g, 1024, 544, { title: 'x', price: '9', pct: '1.0%', change: -0.01, points: [10, 9] });
  assert.equal(down.log.strokes.at(-1), '#4aa3ff');
  const none = ctx();
  drawChart(none.g, 1024, 544, { title: 'x', points: [5] });
  assert.ok(!none.log.strokes.includes('#ff5a5f') && !none.log.strokes.includes('#4aa3ff'), 'one price is not a line yet');
  drawChart(none.g, 1024, 544, null);
  assert.match(read('src/main.js'), /invest\.showBoard\(built\.investBoard, built\.investChart, built\.investNews\)/);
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

test('모두 인버스: the opposite of the index at every price time (085)', () => {
  const sql = read('supabase/085_invest_inverse.sql');
  assert.equal(INVERSE, 'inv');
  assert.ok(!THEMES.includes(INVERSE));
  assert.match(sql, /\('inv', 0, '모두 인버스', 'Modu Inverse', [\d.]+, 1000, true, true\)/);
  assert.match(sql, /update public\.invest_themes set ord = -1 where id = 'all'/, 'the index is made before its inverse');
  assert.match(sql, /if t\.inverse then[\s\S]*?r := -idx;/);
  assert.match(sql, /if t\.composite and not t\.inverse then idx := p \/ prev - 1; end if;/);
  assert.match(sql, /moved := 0; movers := 0; idx := 0;/, 'each price time on its own');
  assert.ok(THEME_ICON[INVERSE] && THEME_NAME[INVERSE]);
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(THEME_NAME.inv[lang] && INVEST_TEXT.inverseAbout[lang], lang);
  assert.equal(parseTrendCommand('흐름 inv 상승')?.bad, true);
  assert.equal(newsText(INVERSE, 0.05, 1), newsText(INDEX, -0.05, 1), 'the inverse rose: the market fell');
});

test('prices sit on the real market\'s price steps; the indexes keep two places', () => {
  const sql = read('supabase/085_invest_inverse.sql');
  for (const [p, k] of [[1999, 1], [2000, 5], [4999, 5], [5000, 10], [19999, 10], [20000, 50], [49999, 50], [50000, 100], [199999, 100], [200000, 500], [499999, 500], [500000, 1000]]) assert.equal(tickOf(p), k, String(p));
  assert.match(sql, /when p < 2000 then 1 when p < 5000 then 5 when p < 20000 then 10 when p < 50000 then 50\s+when p < 200000 then 100 when p < 500000 then 500 else 1000/);
  assert.match(sql, /round\(p \/ public\.invest_tick\(p\)\) \* public\.invest_tick\(p\)/);
  assert.match(sql, /if t\.composite then p := greatest\(round\(p, 2\), 0\.01\)/);
  assert.equal(onTick('semi', 72149), 72100);
  assert.equal(onTick('build', 8904.6), 8900);
  assert.equal(onTick(INDEX, 2512.3749), 2512.37);
  assert.equal(priceText('semi', 72100), '72,100');
  assert.equal(priceText(INDEX, 2512.3), '2,512.30');
});

test('the price on show is the price an order fills at: nothing stirs it (098)', () => {
  assert.deepEqual(liveQuote({ id: 'semi1', price: 72100, change: 0.01 }), { price: 72100, change: 0.01 });
  assert.doesNotMatch(read('src/core/invest.js'), /Math\.random|Math\.sin/);
});
test('companies, not themes, are what is bought: 26 of them, two to a sector (087)', () => {
  const sql = read('supabase/087_invest_stocks.sql');
  assert.equal(STOCKS.length, 26);
  assert.equal(new Set(STOCKS).size, 26);
  const starts = [];
  for (const id of STOCKS) {
    const sec = sectorOf(id);
    assert.ok(THEMES.includes(sec), id);
    const co = company(id);
    assert.ok(co && co === COMPANIES[sec][Number(id.slice(-1)) - 1], id);
    assert.equal(themeName(id), co.name.en, 'called by its own name');
    assert.equal(THEME_ICON[id], THEME_ICON[sec]);
    // The server's row: the same id, sector and Korean name, a start on its price step.
    const m = new RegExp(`\\('${id}', '${sec}', [12], '([^']+)', '([^']+)', (\\d+), [\\d.]+\\)`).exec(sql);
    assert.ok(m, id + ' in 087');
    assert.equal(m[1], co.name.ko); assert.equal(m[2], co.name.en);
    assert.equal(Number(m[3]) % tickOf(Number(m[3])), 0, id + ' starts on its step');
    starts.push(Number(m[3]));
    assert.equal(parseTrendCommand(`흐름 ${id} 상승`)?.bad, true, 'trends are set by sector');
  }
  assert.equal(new Set(starts).size, 26, 'no two companies start at the same price');
  assert.equal(sectorOf(INDEX), null); assert.equal(sectorOf('semi'), null);
  assert.equal(parseTrendCommand('흐름 반도체 상승')?.theme, 'semi');
  assert.match(sql, /update public\.invest_themes set listed = false where sector is null and not composite and listed/);
  assert.match(sql, /where t\.active and t\.listed\)/, 'the market lists companies and the indexes only');
  assert.match(sql, /where id = p_theme and active and listed\) then/, 'a sector cannot be ordered');
  assert.match(sql, /where id = p_theme and not composite and sector is null/, 'trends: sectors only');
  assert.match(sql, /r := coalesce\(\(smove ->> t\.sector\)::numeric, 0\) \+ t\.own \* public\.invest_normal\(\) \/ 2;/, 'a company: its sector plus its own');
  assert.match(sql, /if t\.sector is not null then moved := moved \+ \(p \/ prev - 1\); movers := movers \+ 1; end if;/, 'the index: the companies');
  assert.match(sql, /order by composite, \(sector is not null\), ord loop/);
  // Holders are changed over half and half, with a receipt line each.
  assert.match(sql, /ua := round\(v \/ 2 \/ pa, 8\); ub := round\(v \/ 2 \/ pb, 8\);/);
  assert.ok((sql.match(/insert into public\.invest_converted/g) || []).length >= 3, 'holding, waiting buy, waiting sell');
  assert.match(sql, /'fee', greatest\(0, least\(0\.2/, 'keeps 084\'s home fee');
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.sector[lang] && INVEST_TEXT.moved[lang], lang);
  assert.equal(newsText('semi1', 0.1, 1, '2026-12-02').includes(company('semi1').name.en), true);
});

test('the lobby board: the indexes pinned, the companies a readable page at a time', () => {
  const { BOARD_LINES } = INVEST_CORE;
  assert.ok(BOARD_LINES * 2 <= 10, 'at most ten companies a page');
  assert.equal(BOARD_LINES * 2 % 2, 0, 'a sector\'s two companies share a line');
  const texts = [];
  const g = new Proxy({}, { get: (o, k) => (k === 'fillText' ? (t, x, y) => texts.push([t, x, y]) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
  const row = (name) => ({ name, price: '1,000', change: 0.01, pct: '1.0%' });
  drawBoard(g, 2048, 512, STOCKS.map(row), 'T', { pinned: [row('IDX'), row('INV')], page: '1 / 3' });
  const names = texts.map((t) => t[0]);
  assert.ok(names.includes('IDX') && names.includes('INV') && names.includes('1 / 3'));
  assert.ok(names.includes(STOCKS[BOARD_LINES * 2 - 1]) && !names.includes(STOCKS[BOARD_LINES * 2]), 'one page only');
  const y = (n) => texts.find((t) => t[0] === n)[2];
  assert.equal(y(STOCKS[0]), y(STOCKS[1]), 'the two on one line');
  assert.ok(y(STOCKS[0]) > y('IDX') && y(STOCKS[BOARD_LINES * 2 - 1]) < 512);
  const src = read('src/game/invest.js');
  assert.match(src, /wallPage\+\+; paintWall\(\)/);
});

test('the market leans with the Bank of Korea news sentiment index, and says so (090)', () => {
  const sql = read('supabase/090_invest_mood.sql');
  const { moodLevel, MOOD_ICON } = INVEST_CORE;
  assert.deepEqual([-2, -1.2, -1.19, -0.4, -0.39, 0, 0.39, 0.4, 1.19, 1.2, 2].map(moodLevel), [-2, -2, -1, -1, 0, 0, 0, 1, 1, 2, 2]);
  assert.equal(moodLevel(null), null); assert.equal(moodLevel(undefined), null); assert.equal(moodLevel('x'), null);
  for (const lv of [-2, -1, 0, 1, 2]) { assert.ok(MOOD_ICON[lv]); for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.moods[lv][lang], `${lv} ${lang}`); }
  for (const lang of Object.keys(THEME_NAME.all)) {
    assert.ok(INVEST_TEXT.mood[lang].includes('{m}'), lang);
    assert.ok(INVEST_TEXT.moodSource[lang].includes('{day}'), lang);
  }
  assert.match(INVEST_TEXT.moodSource.ko, /한국은행 뉴스심리지수.*가공/, 'the source and that it is processed');
  assert.match(INVEST_TEXT.moodSource.en, /Bank of Korea.*processed/);
  assert.match(read('src/game/invest.js'), /한국은행 뉴스심리지수 참고\(가공\)/, 'on the lobby board too');
  assert.equal(moodText({ mood: 1.5, mood_day: '2026-11-29' }).includes(INVEST_TEXT.moods[2].en), true);
  assert.equal(moodText({ mood: null }), ''); assert.equal(moodText({ mood: 0.3 }), '', 'no day, no mood shown');
  // The server: the key from the vault, never in the repo; at most every 6 hours; never raises.
  assert.match(sql, /from vault\.decrypted_secrets where name = 'ecos_key'/);
  assert.doesNotMatch(sql, /StatisticSearch\/[A-Z0-9]{12,}/, 'no key in the file');
  assert.match(sql, /523Y001\/D\//);
  assert.match(sql, /mood_try_at > now\(\) - interval '6 hours' then return 'waiting'/);
  assert.match(sql, /exception when others then/);
  assert.match(sql, /0\.25 \* \(t\.trend \+ mood \+/, 'a sector leans by its trend plus the mood');
  assert.match(sql, /coalesce\(x\.mood, 0\) \* s\.invest_mood_weight/);
  assert.match(sql, /between 2 and 21\)\) \/ 6/, 'newest against the 20 before');
  assert.match(sql, /'fee', greatest\(0, least\(0\.2/, 'the market keeps the home fee');
  assert.match(sql, /where t\.active and t\.listed\)/);
  assert.match(sql, /revoke all on function public\.invest_mood_refresh\(boolean\) from public, anon, authenticated/);
});

test('sectors have a trend of their own for a few days, and rumours go round before a price (090)', () => {
  const sql = read('supabase/090_invest_mood.sql');
  assert.match(sql, /0\.25 \* \(t\.trend \+ mood \+ t\.auto\) \/ 4/, 'trend + mood + the sector\'s own lean');
  assert.match(sql, /t\.auto_until := d::date \+ 2 \+ floor\(random\(\) \* 5\)::int;/, '3 to 7 days');
  assert.match(sql, /invest_rumor_hit numeric not null default 0\.65/);
  assert.match(sql, /\(case when ru\.truth then ru\.dir else -ru\.dir end\) \* ru\.size/);
  assert.match(sql, /nd := public\.invest_next_at\(d at time zone 'Asia\/Seoul'\);/, 'a rumour is about the next price');
  assert.match(sql, /revoke all on public\.invest_rumors from anon, authenticated/);
  const sent = /'rumors', coalesce\(\(select jsonb_agg\(jsonb_build_object\(([^)]*)\)/.exec(sql)[1];
  assert.doesNotMatch(sent, /truth|size/, 'whether it is so never leaves the server');
  const lines = rumorLines({ rumors: [{ theme: 'beauty2', dir: 1, n: 2 }, { theme: 'ship1', dir: -1, n: 9 }, { theme: 'x', dir: 0 }] });
  assert.equal(lines.length, 2);
  assert.ok(lines[0].text.includes(company('beauty2').name.en) && lines[0].dir === 1);
  assert.ok(lines[1].text.includes(company('ship1').name.en));
  assert.deepEqual(rumorLines({}), []);
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.rumor[lang].includes('{x}') && INVEST_TEXT.rumorHow[lang], lang);
});

test('rumours read in their sector\'s own words, and the news says after how they came out (090)', async () => {
  const { RUMORS, rumorSet } = await import('../src/data/invest-rumors.js');
  const { THEMES } = await import('../src/core/invest.js');
  assert.deepEqual(Object.keys(RUMORS).sort(), [...THEMES].sort(), 'every sector has its rumours');
  for (const sec of THEMES) for (const way of ['up', 'down']) {
    assert.equal(RUMORS[sec][way].length, 3, `${sec} ${way}`);
    for (const r of RUMORS[sec][way]) for (const lang of ['ko', 'en']) {
      assert.equal(r[lang].length, 3);
      for (const line of r[lang]) assert.ok(line.includes('{t}') && line.length <= 70, line);
    }
  }
  // Read as the company's own position, never as a rumour, and a figure anyone can look up is a result (Yozi 2026-12-02).
  for (const sec of THEMES) for (const way of ['up', 'down']) for (const r of RUMORS[sec][way]) {
    assert.match(r.ko[0], /(다는|라는) 입장$/, r.ko[0]);
    assert.match(r.en[0], /^\{t\} says /, r.en[0]);
    for (const line of r.ko) assert.doesNotMatch(line, /소문|이야기|임박설|사실무근/, line);
  }
  assert.equal(rumorSet('beauty', 1, 1, 'ko')[1], '{t}, 외국인 방문객 구매 1위');
  assert.equal(rumorSet('semi', 1, 1, 'ko')[2], '{t}, 공급 계약 무산'); // (Yozi: "계약 무산 이런 걸로 가는 거지?")
  assert.equal(rumorSet('semi', 1, 1, 'ja'), null);
  const sql = read('supabase/090_invest_mood.sql');
  assert.match(sql, /'results', coalesce\(\(select jsonb_agg\(jsonb_build_object\('theme', x\.theme, 'dir', x\.dir, 'n', x\.n, 'truth', x\.truth\)[^;]*where x\.at = d\)/, 'only the price already out');
  assert.match(sql, /'truth', case when x\.at <= d then x\.truth end/, 'the month\'s news keeps a rumour\'s truth until its price');
  assert.match(sql, /grant execute on function public\.invest_news\(int\) to authenticated/);
  const out = rumorResults({ results: [{ theme: 'semi1', dir: 1, n: 1, truth: false }, { theme: 'bio2', dir: -1, n: 3, truth: false }, { theme: 'kpop1', dir: 1, n: 2, truth: true }, { theme: 'x1', dir: 1, truth: true }, { theme: 'ai1', dir: 1 }] });
  assert.deepEqual(out.map((r) => r.dir), [-1, 1, 1], 'a false rumour pushed the price the other way');
  assert.ok(out[0].text.includes(company('semi1').name.en) && /falls through/.test(out[0].text));
  assert.ok(/stands/.test(out[1].text));
  const feed = newsFeed([{ at: '2026-12-02 12:00', theme: 'ship1', dir: -1, n: 1, truth: null }, { at: '2026-12-02 10:30', theme: 'kpop1', dir: 1, n: 1, truth: true }, { at: '2026-12-02 10:30', theme: 'auto2', dir: -1, n: 1, truth: false }]);
  assert.deepEqual(feed.map((f) => [f.kind, f.dir]), [['rumor', 0], ['true', 1], ['false', 1]]);
  assert.deepEqual(newsFeed(null), []);
  for (const lang of Object.keys(THEME_NAME.all)) for (const k of ['rumorTrue', 'rumorFalse']) assert.ok(INVEST_TEXT[k][lang].includes('{x}'), `${k} ${lang}`);
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.newsWall[lang] && INVEST_TEXT.noNews[lang], lang);
  const hall = read('src/core/invest-hall.js');
  assert.match(hall, /news: \{ w: 6\.4, h: 3\.4, y: 3\.3, z: 3\.0 \}/);
  assert.match(hall, /investNews: \{ draw: drawNewsWall \}/);
});

test('a rumour is worth more the earlier you order, and there is one before every price (091)', () => {
  const sql = read('supabase/091_invest_rumor_early.sql');
  assert.match(sql, /update public\.wallet_settings set invest_rumor_rate = 1, invest_rumor_hit = 0\.6 where id = 1;/);
  assert.match(sql, /greatest\(p_at - interval '90 minutes', p_made at time zone 'Asia\/Seoul'\)/, 'a rumour goes round for 90 minutes');
  assert.match(sql, /m := public\.invest_rumor_edge\(o\.theme, p_at, o\.placed_at\);\s+if m <> 0 then p := greatest\(round\(p \/ \(1 \+ m\), 2\), 0\.01\); end if;/, 'an early order fills near the price before the news');
  assert.match(sql, /revoke all on function public\.invest_rumor_edge\(text, timestamp, timestamptz\) from public, anon, authenticated/);
  assert.match(sql, /random\(\) < s\.invest_rumor_more then 2 else 1/);
  const sent = /'rumors', coalesce\(\(select jsonb_agg\(jsonb_build_object\(([\s\S]*?)order by x\.theme/.exec(sql)[1];
  assert.doesNotMatch(sent, /truth|size/, 'whether it is so still never leaves the server');
  assert.match(sql, /invest_fee/, 'the home fee of 084 is kept');
});

test('one bad rumour in four is about the bosses, and reads the same before the price and after', async () => {
  const { BOSS_RUMORS, rumorSet } = await import('../src/data/invest-rumors.js');
  for (const r of BOSS_RUMORS) for (const lang of ['ko', 'en']) for (const line of r[lang]) assert.ok(line.includes('{t}') && line.length <= 70, line);
  let boss = 0, n = 0;
  for (let d = 1; d <= 28; d++) for (const time of ['10:30', '12:00', '13:30', '15:30']) for (const id of ['semi1', 'bank2', 'kpop1']) {
    const at = `2026-12-${String(d).padStart(2, '0')} ${time}`, set = rumorSet(id.slice(0, -1), -1, 2, 'ko', at, id);
    n++;
    if (BOSS_RUMORS.some((b) => b.ko === set)) boss++;
    assert.equal(rumorSet(id.slice(0, -1), -1, 2, 'ko', at + ':00', id), set, 'seconds do not change it');
    assert.ok(!BOSS_RUMORS.some((b) => b.ko === rumorSet(id.slice(0, -1), 1, 2, 'ko', at, id)), 'never a good rumour');
  }
  assert.ok(boss / n > 0.15 && boss / n < 0.35, `about a quarter: ${boss}/${n}`);
  // The same words on the window (the next price), the result (the last price) and the month's news.
  const pick = (() => { for (let d = 1; d <= 28; d++) { const at = `2026-12-${String(d).padStart(2, '0')} 12:00`; if (BOSS_RUMORS.some((b) => b.en === rumorSet('semi', -1, 1, 'en', at, 'semi1'))) return at; } })();
  const r = { theme: 'semi1', dir: -1, n: 1 };
  const said = rumorLines({ next: pick, rumors: [r] })[0].text;
  const after = rumorResults({ at: pick, results: [{ ...r, truth: true }] })[0].text;
  const feed = newsFeed([{ ...r, at: pick, truth: null }, { ...r, at: pick, truth: true }]);
  assert.ok(feed[0].text === said && feed[1].text === after && /boss|chief/.test(said + after), said + ' / ' + after);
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
  for (const k of ['feeHow', 'feeBuy', 'feeSell', 'feeTaken', 'look', 'newsTab', 'today', 'newsDays']) for (const l of LANGS) assert.ok(INVEST_TEXT[k][l], k + ' ' + l);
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

test('the home computer lists the last 7 days\' news, standing still, today first', () => {
  const g = read('src/game/invest.js');
  assert.match(g, /cloud\.investNews\(7\)/);
  assert.match(g, /onNews: where === 'desk' \? null : newsPage/); // (the lobby has its own screen)
  assert.match(read('src/ui/invest-ui.js'), /news\(place, \{ items, today, onBack \}\)/);
});

test('news adds up over 7 days, and there is market news, odd news and a rare big day (096)', async () => {
  const { MACRO_NEWS, BIG_NEWS, ODD_NEWS, kindSet } = await import('../src/data/invest-rumors.js');
  const sql = read('supabase/096_invest_stories.sql');
  // The odds multiply with the level, and the sizes follow it.
  assert.match(sql, /hit := power\(s\.invest_rumor_hit, lv\) \/ \(power\(s\.invest_rumor_hit, lv\) \+ power\(1 - s\.invest_rumor_hit, lv\)\);/);
  assert.match(sql, /update public\.wallet_settings set invest_rumor_hit = 0\.62 where id = 1;/);
  assert.match(sql, /greatest\(0, least\(3, 1 \+ coalesce\(sum\(/, 'the level: 1 for itself, 0 to 3');
  assert.match(sql, /1 - extract\(epoch from \(p_at - x\.at\)\) \/ 604800\.0/, 'old news fades over 7 days');
  assert.match(sql, /x\.kind in \('co', 'big'\)\) or \(x\.kind = 'macro'/, 'odd news never counts');
  const odds = (lv, h = 0.62) => h ** lv / (h ** lv + (1 - h) ** lv);
  assert.deepEqual([0, 1, 2, 3].map((l) => Math.round(odds(l) * 100)), [50, 62, 73, 81]);
  // Never the level or an odd line's way before its price.
  const market = sql.slice(sql.indexOf('function public.invest_market()'), sql.indexOf('function public.invest_news('));
  assert.ok(!/lvl|'miss'|'size'/.test(market), 'the level and sizes stay on the server');
  assert.match(market, /'dir', case when x\.kind = 'odd' then 0 else x\.dir end/);
  assert.match(sql, /'dir', case when x\.kind = 'odd' and x\.at > d then 0 else x\.dir end/);
  assert.match(sql, /r\.at <= d or \(now\(\) at time zone 'Asia\/Seoul'\) >= r\.at - interval '90 minutes'/, 'news is not listed before it is out');
  // A big day: 20 to 30%, few happen; each draw in a query of its own (an ORDER BY random() beside it hands it the sort's number).
  assert.match(sql, /sz := round\(\(0\.20 \+ random\(\) \* 0\.10\)::numeric, 4\);/);
  assert.match(sql, /random\(\) < s\.invest_big_hit, sz, round\(sz \* 0\.17, 4\), 'big'/);
  assert.ok(!/random\(\) < [^\n]*\n\s*from public\.invest_themes x where[^\n]*order by random\(\)/.test(sql));
  assert.match(sql, /invest_rumors_size_check check \(size > 0 and size <= 0\.35\)/);
  // The words.
  assert.equal(MACRO_NEWS.length, 8);
  for (const mset of MACRO_NEWS) for (const way of ['up', 'down']) for (const lang of ['ko', 'en']) {
    assert.equal(mset[way][lang].length, 3);
    for (const line of mset[way][lang]) assert.ok(line.length <= 72 && !/소문|\{t\}/.test(line), line);
  }
  for (const mset of MACRO_NEWS) for (const way of ['up', 'down']) assert.match(mset[way].ko[0], /(다는|라는) 입장$/);
  for (const way of ['up', 'down']) for (const b of BIG_NEWS[way]) { assert.match(b.ko[0], /(다는|라는) 입장$/); for (const lang of ['ko', 'en']) for (const line of b[lang]) assert.ok(line.includes('{t}') && line.length <= 72, line); }
  assert.equal(ODD_NEWS.length, 10);
  for (const o of ODD_NEWS) for (const lang of ['ko', 'en']) assert.ok(o[lang].includes('{t}') && o[lang].length <= 72 && !/강남스타일|Gangnam/.test(o[lang]), o[lang]);
  assert.equal(kindSet('macro', -1, 1, 'ko')[0], '산유국 모임, 원유 증산을 논의 중이라는 입장');
  assert.equal(kindSet('odd', 0, 2, 'ko'), '{t} 대표, 탕수육 찍먹파냐 부먹파냐 토론한 것으로 밝혀져…');
  assert.equal(kindSet('big', 1, 9, 'ja'), null);
  // On the window.
  const lines = rumorLines({ next: '2026-12-03 12:00', rumors: [{ theme: 'all', kind: 'macro', dir: 1, n: 4 }, { theme: 'beauty2', kind: 'co', dir: 1, n: 1, past: [1, -1, 1, 1, 1, -1, 1] }, { theme: 'game1', kind: 'odd', dir: 0, n: 1 }, { theme: 'bank2', kind: 'big', dir: -1, n: 2 }, { theme: 'semi1', dir: 0, n: 1 }] });
  assert.deepEqual(lines.map((l) => [l.kind, l.icon, l.dir]), [['macro', '🌐', 1], ['co', '📢', 1], ['odd', '🤔', 0], ['big', '🚨', -1]]);
  assert.equal(lines[1].past, '▲▲▲▼▲', 'the last five');
  assert.equal(lines[0].past, '');
  assert.ok(lines[2].text.includes(company('game1').name.en) && lines[3].text.includes(company('bank2').name.en));
  const out = rumorResults({ at: '2026-12-03 10:30', results: [{ theme: 'game1', kind: 'odd', dir: -1, n: 1, truth: true }, { theme: 'all', kind: 'macro', dir: 1, n: 2, truth: false }, { theme: 'bank2', kind: 'big', dir: -1, n: 1, truth: false }] });
  assert.deepEqual(out.map((r) => r.dir), [-1, -1, 1]);
  assert.ok(out[0].text.endsWith('❓→▼') && /on hold/.test(out[1].text) && /nothing wrong/.test(out[2].text));
  const feed = newsFeed([{ at: '2026-12-03 12:00', theme: 'game1', kind: 'odd', dir: 0, n: 3, truth: null }, { at: '2026-12-03 10:30', theme: 'game2', kind: 'odd', dir: 1, n: 3, truth: true }]);
  assert.deepEqual(feed.map((f) => [f.kind, f.dir, f.icon]), [['rumor', 0, '🤔'], ['true', 1, '🤔']], 'a coin flip keeps 🤔: neither true nor false');
  assert.ok(feed[0].text.endsWith('❓') && feed[1].text.endsWith('❓→▲'), 'a coin flip: ❓ before, ❓→▲ after (Yozi 2026-12-29)');
  for (const lang of Object.keys(THEME_NAME.all)) {
    for (const k of ['odd', 'bigUp', 'bigDown']) assert.ok(INVEST_TEXT[k][lang].includes('{t}'), `${k} ${lang}`);
    assert.ok(INVEST_TEXT.macro[lang] && INVEST_TEXT.past[lang].includes('{a}'), lang);
  }
});

test('news comes out at its own time, and being early counts in the last 90 minutes (097)', () => {
  const sql = read('supabase/097_invest_news_any_time.sql');
  // Each piece of news draws its own time between the price before and 15 minutes before its own.
  assert.match(sql, /span := greatest\(0, extract\(epoch from \(nd - d\)\) - s\.invest_news_gap \* 60\);/);
  assert.equal(sql.match(/case when s\.invest_news_any then d \+ make_interval\(secs => floor\(random\(\) \* span\)\) end/g).length, 4, 'all four kinds');
  // Seen from its own time (old rows: 90 minutes before), never before it was made.
  assert.match(sql, /greatest\(coalesce\(p_show, p_at - interval '90 minutes'\), p_made at time zone 'Asia\/Seoul'\)/);
  // The share runs down only inside the last 90 minutes.
  assert.match(sql, /greatest\(public\.invest_news_from\(p_at, p_show, p_made\), p_at - interval '90 minutes'\)/);
  assert.match(sql, /f := public\.invest_news_edge_from\(ru\.at, ru\.show_at, ru\.made_at\);/);
  // The market and the list show nothing before its time, and never the time of news still to come.
  const market = sql.slice(sql.indexOf('function public.invest_market()'), sql.indexOf('function public.invest_news('));
  assert.match(market, />= public\.invest_news_from\(x\.at, x\.show_at, x\.made_at\)\)/);
  assert.match(sql.slice(sql.indexOf('function public.invest_news(')), />= public\.invest_news_from\(r\.at, r\.show_at, r\.made_at\)\)/);
  assert.ok(!/lvl|'miss'|'size'|'show_at'/.test(market), 'the level, sizes and coming times stay on the server');
});

test('orders fill at once, and each company changes at moments only the server knows (098)', () => {
  const sql = read('supabase/098_invest_instant.sql');
  const part = (name, end) => sql.slice(sql.indexOf(`function public.${name}(`), sql.indexOf(end, sql.indexOf(`function public.${name}(`)));
  // An order: filled as it is placed, at the last price made; a sale pays now.
  const order = part('invest_order', 'grant execute on function public.invest_order');
  assert.match(order, /select price, at into v_price, v_last from public\.invest_prices where theme = p_theme order by at desc limit 1;/);
  assert.match(order, /v_units := trunc\(v_won \/ v_price, 8\);/);
  assert.match(order, /v_won := floor\(p_n \* v_price\)::bigint;/, 'never more back than went in at the same price');
  assert.equal(order.match(/'filled', true/g).length, 3, 'a buy, a sale, and either asked again');
  assert.doesNotMatch(order, /to_char\(v_at/, 'a waiting order is not told its minute either');
  // The moments: from the server's secret, and nothing that asks for them is open to the game.
  for (const f of ['invest_day_times(date)', 'invest_theme_times(text, date)', 'invest_next_at(timestamptz)', 'invest_last_at(timestamptz)', 'invest_theme_next(text, timestamp)', 'invest_key(timestamp)']) {
    assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated;`), f);
  }
  assert.match(sql, /invest_hash\(k \|\| ':t:' \|\| p_day::text/);
  assert.match(sql, /n := lo \+ \(public\.invest_hash\(k \|\| ':n:' \|\| p_theme \|\| ':' \|\| p_day::text\) % \(hi - lo \+ 1\)\)::int;/, 'each company its own number a day');
  const market = part('invest_market', 'grant execute on function public.invest_market');
  assert.match(market, /'next', null,/);
  assert.match(market, /'times', '\[\]'::jsonb,/);
  assert.ok(!/show_at\)?, 'YYYY|invest_next_at|'from'/.test(market.replace(/public\.invest_news_from\([^)]*\)\)/g, '')), 'no time to come in what the game is sent');
  const news = part('invest_news', 'grant execute on function public.invest_news');
  assert.match(news, /case when x\.at <= d then x\.at else public\.invest_news_from\(x\.at, x\.show_at, x\.made_at\) end/, 'news to come says when it was told');
  // A company takes its sector's step of this very moment: nothing is owed from earlier ones
  // (a company that moved would tell where its sector's other one goes next).
  const make = part('invest_catch_up', 'revoke all on function public.invest_catch_up');
  assert.match(make, /\(lean ->> t\.sector\)::numeric, 0\) \* np \/ nc \+ coalesce\(\(stir ->> t\.sector\)::numeric, 0\) \* sqrt\(np \/ nc\)/);
  assert.match(make, /t\.own \* public\.invest_normal\(\) \/ sqrt\(nc\)/, 'a day moves as much, however many prices');
  assert.match(make, /r := mac;/, 'market news reaches every company at once');
  assert.match(make, /na := public\.invest_theme_next\(cid, d\);/, 'news is about its company\'s own next price');
  assert.match(make, /kn := 3\.5 \/ greatest\(1,/);
  // The game: no time promised, and a piece of news reads the same before and after its price.
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.how[lang] && !INVEST_TEXT.how[lang].includes('{'), lang);
  const r = { theme: 'semi1', dir: 1, n: 1, kind: 'co', key: '1df9247189d9' };
  const before = rumorLines({ rumors: [r] })[0].text, listed = newsFeed([{ ...r, at: '2026-12-03 11:00' }])[0].text;
  assert.equal(before, listed);
  assert.match(read('src/game/invest.js'), /if \(r\.filled\) \{\s+lastFilled\?\.add\(op\);/, 'a sale filled at once is not paid twice on screen');
});

test('everything the desk asks of the window is there (the toast after an order called what was not)', async () => {
  const ui = await import('../src/ui/invest-ui.js');
  const asked = new Set([...read('src/game/invest.js').matchAll(/\bK\.([A-Za-z_]\w*)/g)].map((m) => m[1]));
  assert.ok(asked.has('unitsText') && asked.has('cost') && asked.has('won'));
  for (const k of asked) assert.ok(k in ui, `invest-ui.js has no ${k}`);
  assert.equal(ui.fmt(ui.L(ui.INVEST_TEXT.filledBuy), { u: ui.unitsText(5.57534246), p: ui.cost('ship1', 131400) }).includes('{'), false);
});

test('the boards say when a price last changed, and that the market is shut', async () => {
  const { boardWhen, marketOpen } = await import('../src/ui/invest-ui.js');
  const mk = { at: '2026-12-03 15:27' };
  const night = new Date('2026-12-03T14:19:00Z'), noon = new Date('2026-12-03T03:00:00Z'), sat = new Date('2026-12-05T03:00:00Z');   // 23:19, 12:00, Saturday noon (Korea)
  assert.ok(marketOpen(noon) && !marketOpen(night) && !marketOpen(sat));
  assert.ok(marketOpen(new Date('2026-12-03T00:00:00Z')) && !marketOpen(new Date('2026-12-03T06:30:00Z')), '09:00 to 15:30');
  assert.equal(boardWhen(mk, night), 'Market closed 12/3 15:30', 'shut: the last change is left out');
  assert.equal(boardWhen(mk, noon), 'Last change 12/3 15:27');
  assert.equal(boardWhen({ at: '2026-12-04 15:12' }, sat), 'Market closed 12/4 15:30', 'the weekend: Friday\'s close');
  assert.equal(boardWhen({}, sat), 'Market closed 15:30');
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.lastMove[lang].includes('{day}') && INVEST_TEXT.closed[lang].includes('15'), lang);
  assert.match(read('src/game/invest.js'), /K\.boardWhen\(mk\)/, 'the wall board too');
});

test('news in the night, a big day at the open, and orders that wait while the market is shut (099)', () => {
  const sql = read('supabase/099_invest_night_news.sql');
  // The night's news: after the day's last price, about each company's first price of the next trading day, out from the close on.
  assert.match(sql, /add column if not exists invest_night_news int not null default 3;/);
  assert.match(sql, /if nd::date > d::date then\s+op := nd::date \+ time '09:00';\s+cl := greatest\(d, d::date \+ time '15:30'\);/);
  assert.match(sql, /limit greatest\(0, s\.invest_night_news\)\) y loop/);
  assert.match(sql, /kc := greatest\(0, 1 - s\.invest_night_news \/ \(3\.5 \* s\.invest_rumor_rate \* \(1 \+ s\.invest_rumor_more\)\)\);/, 'the day gives up as many as the night takes');
  // A big day: told only in the night, landing at the day's first moment whoever's it is.
  assert.match(sql, /if not s\.invest_big_night and random\(\) < least\(1, s\.invest_big_rate \* kn\) then/);
  assert.match(sql, /if s\.invest_big_night and random\(\) < least\(1, s\.invest_big_rate \* 3\.5\) then/);
  assert.match(sql, /select nd, y\.id,[^;]*'big',\s+cl \+ make_interval/);
  assert.match(sql, /r := mac;[^;]*\n[^\n]*\n\s+select \* into ru from public\.invest_rumors x where x\.at = d and x\.theme = t\.id and x\.kind = 'big';/);
  assert.equal((sql.match(/cl \+ make_interval\(secs => floor\(random\(\) \* span\)\)/g) || []).length, 2, 'never out before the close, while orders still fill at once');
  // With the market shut an order waits for the next first price, at the price as made.
  assert.match(sql, /return coalesce\(array_length\(ts, 1\), 0\) > 0 and k >= ts\[1\] and k < k::date \+ time '15:30';/);
  assert.match(sql, /if v_now and not public\.invest_trading\(now\(\)\) then v_now := false; end if;/);
  assert.match(sql, /function public\.invest_rumor_edge\(p_theme text, p_at timestamp, p_placed timestamptz\) returns numeric\s+language sql[^;]*select 0::numeric/, 'no better price for an order placed in the night');
  assert.match(sql, /revoke all on function public\.invest_trading\(timestamptz\) from public, anon, authenticated;/);
  // The minute of the day's first price is never sent.
  assert.match(sql, /'fill', to_char\(o\.fill_at, case when o\.status = 'pending' then 'YYYY-MM-DD' else 'YYYY-MM-DD HH24:MI' end\)/);
  for (const lang of Object.keys(THEME_NAME.all)) for (const k of ['reserve', 'ordered', 'pendingBuy', 'pendingSell']) assert.ok(INVEST_TEXT[k][lang], `${k} ${lang}`);
  assert.match(INVEST_TEXT.pendingBuy.ko, /예약 매수/);
  assert.match(read('src/ui/invest-ui.js'), /if \(!marketOpen\(\)\) body\.push\(el\('p', 'order-hint invest-reserve'/);
});

test('the market moves on news as it comes out, and the move comes off what the news does later (100)', async () => {
  const sql = read('supabase/100_invest_news_reaction.sql');
  assert.match(sql, /add column if not exists invest_jump_max numeric not null default 0\.015;/);
  // Drawn with the news, apart from its truth: both kinds of company news, the day's and the night's.
  assert.equal((sql.match(/way \* round\(\(random\(\) \* s\.invest_jump_max\)::numeric, 4\)\)/g) || []).length, 2);
  // What is left at the price: all of it less what the market made of it; never the whole again.
  assert.match(sql, /select public\.invest_rumor_move\(ru\) - case when ru\.jumped_at is not null then coalesce\(ru\.jump, 0\) else 0 end/);
  assert.equal((sql.match(/r := r \+ public\.invest_rumor_rest\(ru\);/g) || []).length, 2);
  assert.doesNotMatch(sql, /r := r \+ public\.invest_rumor_move\(ru\);/);
  // While the market trades: a price of its own, before any later moment is made; shut: at the next moment.
  assert.match(sql, /exit when d is null or d > last_at or steps > 1600;\s+perform public\.invest_news_jumps\(d - interval '1 second'\);/);
  assert.match(sql, /continue when not \(coalesce\(array_length\(ts, 1\), 0\) > 0 and ru\.f >= ts\[1\] and ru\.f < ru\.f::date \+ time '15:30'\);/);
  assert.match(sql, /x\.jumped_at is null and x\.jump is not null\s+and x\.at > d and public\.invest_news_from\(x\.at, x\.show_at, x\.made_at\) <= d loop\s+r := r \+ ru\.jump;/);
  assert.equal((sql.match(/perform public\.invest_news_jumps\(\(now\(\) at time zone 'Asia\/Seoul'\)::timestamp\);/g) || []).length, 3, 'also when no new moment is due');
  // Odd news and market news never move early (an odd one would give its way away); the game is told only a move already made.
  assert.doesNotMatch(sql, /'odd',[^;]*invest_jump_max/);
  assert.match(sql, /'jump', case when x\.jumped_at is not null and x\.kind <> 'odd' then x\.jump end/);
  for (const f of ['invest_news_jumps(timestamp)', 'invest_rumor_rest(public.invest_rumors)']) assert.ok(sql.includes(`revoke all on function public.${f} from public, anon, authenticated;`), f);
  const { movedText } = await import('../src/ui/invest-ui.js');
  assert.equal(movedText({ jump: 0.0123 }), '+1.2%');
  assert.equal(movedText({ jump: -0.004 }), '−0.4%');
  assert.equal(movedText({ jump: 0 }), '0.0%');
  assert.equal(movedText({ jump: null }), '');
  assert.equal(movedText({}), '');
  for (const lang of Object.keys(THEME_NAME.all)) assert.ok(INVEST_TEXT.sinceNews[lang].includes('{p}'), lang);
  assert.equal(rumorLines({ rumors: [{ theme: 'ai1', kind: 'co', dir: 1, n: 1, jump: 0.01 }] })[0]?.moved, '+1.0%');
});
