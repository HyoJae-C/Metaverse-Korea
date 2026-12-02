import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
const { THEMES, THEME_ICON, parseTrendCommand, pctText, unitsText, holdingWorth, sellUnits, fillDay } = await import('../src/core/invest.js');
const { INVEST_TEXT, THEME_NAME, whyText, newsText, dayText } = await import('../src/ui/invest-ui.js');
const { INVEST_LABEL } = await import('../src/game/invest.js');
const { CloudSave } = await import('../src/core/cloud-save.js');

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

test('an order fills at the next 15:30 weekday close, as the server works it out', () => {
  const at = (s) => new Date(s);
  assert.equal(fillDay(at('2026-12-02T15:29:00+09:00')), '2026-12-02', 'Wednesday before the close');
  assert.equal(fillDay(at('2026-12-02T15:30:00+09:00')), '2026-12-03', 'at the close: tomorrow');
  assert.equal(fillDay(at('2026-12-04T16:00:00+09:00')), '2026-12-07', 'Friday evening: Monday');
  assert.equal(fillDay(at('2026-12-05T10:00:00+09:00')), '2026-12-07', 'Saturday: Monday');
  assert.equal(fillDay(at('2026-12-01T23:30:00Z')), '2026-12-02', 'a Korean day, not UTC');
  const sql = read('supabase/079_invest.sql');
  assert.match(sql, /k::time >= time '15:30'/);
  assert.match(sql, /at time zone 'Asia\/Seoul'/);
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

test('the desk is indoors: not in the first download', () => {
  const main = read('src/main.js');
  assert.doesNotMatch(main, /import .*['"]\.\/game\/invest\.js['"]/);
  assert.doesNotMatch(main, /import .*['"]\.\/core\/invest\.js['"]/);
  assert.match(main, /import\('\.\/game\/invest\.js'\)/);
  assert.match(read('src/game/invest.js'), /import\('\.\.\/ui\/invest-ui\.js'\)/);
});
