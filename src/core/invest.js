// Investing (투자하기): the rules the game shows. What is bought is a company
// (26 made-up ones, two to a sector), the index or its inverse; the 13 themes
// are the companies' sectors (supabase/087_invest_stocks.sql). Prices are made and
// orders filled by the server (supabase/079_invest.sql, 081_invest_slots.sql):
// four prices a weekday, and an order fills at the next one, never at a price
// already known.

export const THEMES = ['semi', 'ai', 'kpop', 'game', 'auto', 'battery', 'beauty', 'bio', 'bank', 'build', 'steel', 'energy', 'ship'];
// 모두 종합지수: the average of the 13 themes, bought and sold like one
// (supabase/083_invest_index.sql). Not in THEMES: it has no companies and no
// trend of its own.
export const INDEX = 'all';
// 모두 인버스: the opposite of the index's move at every price time
// (supabase/085_invest_inverse.sql).
export const INVERSE = 'inv';
export const THEME_ICON = {
  all: '📊', inv: '🔃',
  semi: '💾', ai: '🤖', kpop: '🎤', game: '🎮', auto: '🚗', battery: '🔋', beauty: '💄',
  bio: '🧬', bank: '🏦', build: '🏗️', steel: '🔩', energy: '⚡', ship: '🚢',
};
// The companies: a sector's two, 'semi1' and 'semi2' (names and what they do:
// data/invest-companies.js, in the same order). Each wears its sector's icon.
export const STOCKS = THEMES.flatMap((id) => [id + '1', id + '2']);
export const sectorOf = (id) => (STOCKS.includes(id) ? id.slice(0, -1) : null);
for (const id of STOCKS) THEME_ICON[id] = THEME_ICON[sectorOf(id)];

// Operators' "/흐름 <theme> <trend>" (or "/trend semi up"): the market's
// mood for a theme, -2 급락 … 2 급등.
export const TREND_WORDS = {
  '급등': 2, '강세': 2, '상승': 1, '오름': 1, '보합': 0, '하락': -1, '내림': -1, '급락': -2, '약세': -2,
  surge: 2, up: 1, flat: 0, down: -1, crash: -2,
  '2': 2, '+2': 2, '1': 1, '+1': 1, '0': 0, '-1': -1, '-2': -2,
};
export const THEME_WORDS = {
  '반도체': 'semi', '칩': 'semi', ai: 'ai', '인공지능': 'ai', '케이팝': 'kpop', 'k팝': 'kpop', '엔터': 'kpop', 'k팝·엔터': 'kpop',
  '게임': 'game', '자동차': 'auto', '차': 'auto', '배터리': 'battery', '2차전지': 'battery', '뷰티': 'beauty', '화장품': 'beauty',
  '바이오': 'bio', '헬스케어': 'bio', '은행': 'bank', '건설': 'build', '철강': 'steel', '에너지': 'energy', '화학': 'energy',
  '에너지·화학': 'energy', '조선': 'ship', '방산': 'ship', '조선·방산': 'ship',
};
for (const id of THEMES) THEME_WORDS[id] = id;

// "흐름 반도체 상승" → { theme: 'semi', trend: 1 }; null if it isn't one.
export function parseTrendCommand(code) {
  const m = /^(?:흐름|trend)\s+(\S+)\s+(\S+)$/i.exec(String(code).trim());
  if (!m) return null;
  const theme = THEME_WORDS[m[1].toLowerCase()];
  const trend = TREND_WORDS[m[2].toLowerCase()];
  if (!theme || trend === undefined) return { bad: true };
  return { theme, trend };
}

// "+5.2%" / "-0.8%" / "0.0%" for a change (0.052).
export function pctText(change) {
  const v = Math.round((Number(change) || 0) * 1000) / 10;
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;
}

// "1.2345" units, trimmed.
export function unitsText(u) {
  const v = Number(u) || 0;
  return v >= 100 ? v.toFixed(2) : v.toFixed(4).replace(/\.?0+$/, '') || '0';
}

// What a holding is worth and how it's doing: { value, gain, pct }.
export function holdingWorth({ units, cost }, price) {
  const value = Math.floor((Number(units) || 0) * (Number(price) || 0));
  const gain = value - (Number(cost) || 0);
  return { value, gain, pct: cost > 0 ? gain / cost : 0 };
}

// Units to sell for a share of a holding (1 = all). Rounded down to the
// server's 8 places, so "all" is exactly what's held.
export function sellUnits(units, share) {
  const u = Number(units) || 0;
  if (share >= 1) return u;
  return Math.floor(u * share * 1e8) / 1e8;
}

// A theme from the market as shown: { price, change }. The price on the
// board is the price an order fills at, at once (supabase 098), so nothing
// stirs it for show any more (until 098 the screens' prices wandered ±0.4%
// between price times). When a price changes next the server alone knows:
// each company at its own moments, one to eight a weekday.
export function liveQuote(t) {
  return { price: Number(t.price) || 0, change: Number(t.change) || 0 };
}

// Price steps (호가 단위), as on the real Korean market; the server's
// invest_tick (supabase/085_invest_inverse.sql). The index and its inverse
// are kept to two decimal places instead.
export function tickOf(price) {
  const p = Number(price) || 0;
  return p < 2000 ? 1 : p < 5000 ? 5 : p < 20000 ? 10 : p < 50000 ? 50 : p < 200000 ? 100 : p < 500000 ? 500 : 1000;
}
const pointsNot = (id) => id === INDEX || id === INVERSE;
export function onTick(id, price) {
  const p = Number(price) || 0;
  if (pointsNot(id)) return Math.round(p * 100) / 100;
  const k = tickOf(p);
  return Math.max(1, Math.round(p / k) * k);
}
// "72,100" for a theme, "2,512.37" for the index.
export function priceText(id, price) {
  const d = pointsNot(id) ? 2 : 0;
  return (Number(price) || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
}

// The lobby board (core/invest-hall.js drawBoard): lines of companies on a
// page, two companies a line. game/invest.js turns the pages.
export const BOARD_LINES = 5;

// The whole market's mood (시장 분위기), -2 … 2: how the Bank of Korea's News
// Sentiment Index stands against its last 20 days (supabase/090_invest_mood.sql).
// moodLevel() is the word for it: -2 dark … 0 calm … 2 bright; null when the
// server has none (no number shown: it is a lean, not a forecast).
export function moodLevel(mood) {
  if (mood == null || mood === '' || !Number.isFinite(Number(mood))) return null;
  const m = Number(mood);
  return m <= -1.2 ? -2 : m <= -0.4 ? -1 : m < 0.4 ? 0 : m < 1.2 ? 1 : 2;
}
export const MOOD_ICON = { '-2': '🌧️', '-1': '🌥️', 0: '⛅', 1: '🌤️', 2: '☀️' };
