// Theme investing (투자하기) at a securities desk (store workshop 'invest',
// 모두증권 in the 63 tower). The server changes each company's price one to
// eight times a weekday, at moments it alone knows, and fills an order at
// once at the price on the board (supabase/079_invest.sql,
// 098_invest_instant.sql); this asks it and
// shows the window (ui/invest-ui.js, loaded on first use). Operators set a
// theme's trend with "/흐름 반도체 상승" in the chat.
// Also on the computer at home (Yozi 2026-12-02, core/furniture.js
// COMPUTERS): the same window, for a fee the server takes (084: free only
// when it has me in Modu Securities). A visitor's computer: prices only.
import { localName, getLanguage } from '../core/i18n.js';
import { newOpId } from '../core/wallet.js';
import { parseTrendCommand, pctText, THEME_ICON, sectorOf, liveQuote, priceText, BOARD_LINES } from '../core/invest.js';
import { did } from '../core/did.js';
const NEWS_LINES = 5; // (core/invest-hall.js NEWS_LINES: the room's code loads with the room)

// The desk's name and walk-up button: shown before the window's code loads.
export const INVEST_LABEL = {
  clerk: { en: 'Securities clerk', ko: '증권 창구 직원', ja: '証券窓口係', zh: '证券柜员', es: 'Agente de valores', ar: 'موظف الأوراق المالية', vi: 'Nhân viên chứng khoán', fr: 'Conseiller boursier', pt: 'Atendente da corretora', th: 'พนักงานหลักทรัพย์', id: 'Petugas sekuritas' },
  pc: { en: 'Computer', ko: '컴퓨터', ja: 'パソコン', zh: '电脑', es: 'Ordenador', ar: 'الحاسوب', vi: 'Máy tính', fr: 'Ordinateur', pt: 'Computador', th: 'คอมพิวเตอร์', id: 'Komputer' },
  open: { en: 'Invest', ko: '투자하기', ja: '投資する', zh: '投资', es: 'Invertir', ar: 'استثمر', vi: 'Đầu tư', fr: 'Investir', pt: 'Investir', th: 'ลงทุน', id: 'Investasi' },
};
const TREND_TEXT = {
  ok: { en: '📈 Trend set: {t} → {n}', ko: '📈 흐름 바꿈: {t} → {n}' },
  bad: { en: '📈 /흐름 <theme> <급등|상승|보합|하락|급락>, e.g. /흐름 반도체 상승', ko: '📈 /흐름 <테마> <급등|상승|보합|하락|급락> 예: /흐름 반도체 상승' },
  denied: { en: '📈 Operators only.', ko: '📈 운영자만 쓸 수 있어.' },
  failed: { en: '📈 Couldn\'t reach the server.', ko: '📈 서버에 연결하지 못했어.' },
};
const TREND_NAME = { 2: '급등', 1: '상승', 0: '보합', '-1': '하락', '-2': '급락' };

export function createInvest(game) {
  const { cloud, shop, refreshWallet } = game;
  let ui = null;
  let K = null; // ui/invest-ui.js
  const kit = () => import('../ui/invest-ui.js').then((m) => { K = m; ui ||= new m.InvestUI(); return m; });
  const L = (o) => localName(o, getLanguage());
  const fmt = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
  // Where the window is open: 'desk' (Modu Securities), 'home' (my
  // computer) or 'guest' (a friend's: prices only).
  let where = 'desk', homeId = null;
  const atDesk = () => (where === 'desk' ? game.interior?.store?.workshop === 'invest' : !!game.home && game.home.home === homeId && !!game.home.guest === (where === 'guest'));
  const place = () => (where === 'desk' ? localName(game.interior?.store?.name, getLanguage()) || '📈' : '💻 ' + L(INVEST_LABEL.pc));
  // The fee this order pays (the server's word: 0 when it has me at the desk).
  const feeRate = () => (mk && !mk.desk ? Math.max(0, Number(mk.fee) || 0) : 0);
  const trades = () => where !== 'guest';
  let asking = 0;
  let mk = null; // the last market answer
  let mine = null;

  async function load() {
    const [m, me] = await Promise.all([cloud.investMarket(), cloud.investMine()]);
    if (m?.status !== 'ok') return false;
    mk = m;
    mine = me?.status === 'ok' ? me : { holdings: [], orders: [] };
    paintWall();
    await noteFills(me);
    return true;
  }

  // The big board on the wall (core/invest-hall.js): the server's prices.
  // The two indexes stay on top; the companies go by a page at a time, a
  // few sectors each, so the text is big enough to read (Yozi 2026-12-02:
  // all 28 at once was "보기 너무 힘들지").
  let wall = null, wallPage = 0;
  // Under the board's title: the market's mood and where it comes from (the
  // Bank of Korea asks for its name and "processed" wherever its index is used).
  const WALL_SOURCE = { en: 'Bank of Korea News Sentiment Index, processed', ko: '한국은행 뉴스심리지수 참고(가공)', ja: '韓国銀行ニュース心理指数を参考（加工）', zh: '参考韩国银行新闻情绪指数（经加工）' };
  const wallFoot = () => { const m = K.moodText(mk); return m ? `${m}  ·  ${L(WALL_SOURCE)}` : ''; };
  function paintWall() {
    if (!wall || !mk || !K) return;
    const line = (t, icon) => { const q = liveQuote(t); return { name: (icon ? (THEME_ICON[t.id] || '') + ' ' : '') + K.themeName(t.id), price: priceText(t.id, q.price), change: q.change, pct: pctText(q.change).replace(/^[+-]/, '') }; };
    const pinned = mk.themes.filter((t) => !(t.sector || sectorOf(t.id)));
    const rest = mk.themes.filter((t) => t.sector || sectorOf(t.id));
    const size = BOARD_LINES * 2, pages = Math.max(1, Math.ceil(rest.length / size)), at = wallPage % pages;
    wall.draw(rest.slice(at * size, at * size + size).map((t) => line(t, true)), `${place()}  ·  ${K.boardWhen(mk)}`,
      { foot: wallFoot(), pinned: pinned.map((t) => line(t, true)), page: pages > 1 ? `${at + 1} / ${pages}` : '' });
  }
  // The news screen across the lobby: the rumours and how they came out,
  // newest first (asked for once per price time).
  let newsWall = null, newsAt = '';
  async function paintNews() {
    const n = newsWall;
    if (!n || !mk || !K) return;
    if (newsAt === (mk.at || mk.day)) return;
    const r = await cloud.investNews(7);
    if (n !== newsWall || r?.status !== 'ok') return;
    newsAt = mk.at || mk.day;
    const lines = K.newsFeed(r.items).slice(0, NEWS_LINES).map((x) => ({ when: K.dayText(x.at), text: `${x.icon} ${x.text}`, dir: x.dir }));
    n.draw(`📰 ${L(K.INVEST_TEXT.newsWall)}`, lines.length ? lines : [{ text: L(K.INVEST_TEXT.noNews), dir: 0 }], L(K.INVEST_TEXT.rumorHow));
  }
  // The graph screen beside it: the index, then each theme, a few seconds
  // each. A theme's prices are asked for once per price time.
  const GRAPH_S = 6;
  let graph = null, graphAt = 0, graphTimer = 0;
  const hists = new Map(); // theme → { at (the market's price time), points, from, to }
  async function paintGraph() {
    const g = graph;
    if (!g || !mk?.themes?.length || !K) return;
    const t = mk.themes[graphAt++ % mk.themes.length];
    let h = hists.get(t.id);
    if (h?.at !== (mk.at || mk.day)) {
      const rows = await cloud.investHistory(t.id);
      if (g !== graph) return; // (left the lobby meanwhile)
      const list = Array.isArray(rows) ? rows : [];
      h = { at: mk.at || mk.day, points: list.map((r) => Number(r.price)), from: K.dayText(list[0]?.at || list[0]?.day), to: K.dayText(list[list.length - 1]?.at || list[list.length - 1]?.day) };
      hists.set(t.id, h);
    }
    // (the line ends at the price on show now: it stirs while the market is open)
    const q = liveQuote(t);
    g.draw({ title: `${THEME_ICON[t.id] || ''} ${K.themeName(t.id)}`, price: priceText(t.id, q.price), change: q.change, pct: pctText(q.change).replace(/^[+-]/, ''), points: q.price !== Number(t.price) ? [...h.points, q.price] : h.points, from: h.from, to: h.to, places: t.id === 'all' || t.id === 'inv' ? 2 : 0 });
  }
  async function showBoard(board, chart = null, news = null) {
    wall = board;
    graph = chart;
    newsWall = news; newsAt = '';
    graphAt = 0; wallPage = 0;
    clearInterval(graphTimer);
    await kit();
    if (await load()) { paintWall(); paintNews(); }
    if (!chart || graph !== chart) return;
    paintGraph();
    let n = 0;
    graphTimer = setInterval(() => {
      if (!atDesk() || graph !== chart) { clearInterval(graphTimer); if (graph === chart) graph = null; return; }
      if (document.hidden) return;
      if (++n % 2 === 0) { paintGraph(); wallPage++; paintWall(); paintNews(); } // the board's next page
    }, GRAPH_S * 500);
  }

  function openDesk() { where = 'desk'; homeId = null; return openWindow(); }
  // The computer at home: mine to trade on, a friend's to look at.
  function openPc(guest) {
    if (!game.home) return;
    where = guest ? 'guest' : 'home'; homeId = game.home.home;
    return openWindow();
  }
  async function openWindow() {
    const my = ++asking;
    await kit();
    if (my !== asking) return;
    ui.asking(place());
    await game.wallet.flush?.(); // the balance shown is the server's
    const ok = await load();
    if (my !== asking || !ui.open || !atDesk()) return;
    if (!ok) { ui.failed(place()); return; }
    board();
  }

  const board = () => ui.board(place(), { mk: view(), coins: game.wallet.coins, onTheme: theme, onMine: myPage, onNews: where === 'desk' ? null : newsPage, fee: feeRate(), where });
  // The computer: the last 7 days' news as a list that stands still (Yozi
  // 2026-12-02; the lobby's screen scrolls past). Today in Korea first.
  async function newsPage() {
    const my = ++asking;
    const r = await cloud.investNews(7);
    if (my !== asking || !ui.open || !atDesk()) return;
    const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    ui.news(place(), { items: r?.status === 'ok' ? K.newsFeed(r.items) : [], today, onBack: board });
  }
  // A friend's computer: the prices, not the buttons.
  const view = () => (trades() ? mk : { ...mk, open: false, look: true });
  const myPage = () => ui.mine(place(), { mk, mine, onTheme: theme, onCancel: cancel, onBack: board });

  async function theme(id) {
    const my = ++asking;
    const hist = await cloud.investHistory(id);
    if (my !== asking || !ui.open) return;
    ui.theme(place(), {
      mk: view(), id, mine: trades() ? mine : null, coins: game.wallet.coins, hist: Array.isArray(hist) ? hist : [], fee: feeRate(), where,
      onBack: board, onCancel: cancel,
      onBuy: async (text) => {
        const n = Math.floor(Number(String(text).replace(/[^\d]/g, '')) || 0);
        if (!(n > 0)) return K.whyText('typeAmount');
        if (n > game.wallet.coins) return K.whyText('poor');
        // Asked like any payment (it goes to the server, not wallet.spend()).
        if (game.wallet.askSpend && !game.wallet.askSpend(n, { k: 'ledger.investBuy' })) return ' ';
        const op = newOpId();
        const r = await cloud.investOrder({ op, theme: id, side: 'buy', n });
        if (r.status !== 'ok') return K.whyText(r.status);
        const fee = Math.max(0, Math.min(n, Number(r.fee) || 0)); // (its own receipt line)
        game.wallet.charged(n - fee, r, { k: 'ledger.investBuy' });
        if (fee) game.wallet.charged(fee, r, { k: 'ledger.investFee' });
        refreshWallet();
        return placed(id, r, op, 'buy');
      },
      onSell: async (units) => {
        if (!(units > 0)) return K.whyText('short');
        const op = newOpId();
        const r = await cloud.investOrder({ op, theme: id, side: 'sell', n: units });
        if (r.status !== 'ok') return K.whyText(r.status);
        return placed(id, r, op, 'sell');
      },
    });
  }

  // An order the server took. It fills at once (098, r.filled): a sale's
  // money is in the wallet now, and noteFills has nothing left to tell.
  async function placed(id, r, op, side) {
    game.sfx?.pop?.();
    if (r.filled) {
      lastFilled?.add(op);
      const got = Number(r.won) || 0, fee = Number(r.fee) || 0;
      if (side === 'sell') {
        if (got) game.wallet.credited(got, r, { k: 'ledger.investSell' });
        if (fee) game.wallet.charged(fee, r, { k: 'ledger.investFee' });
        refreshWallet();
        shop.toast('📈 ' + K.fmt(K.L(K.INVEST_TEXT.filledSell), { n: K.won(got - fee) }));
      } else { did('invest'); shop.toast('📈 ' + K.fmt(K.L(K.INVEST_TEXT.filledBuy), { u: K.unitsText(r.units), p: K.cost(id, r.price) })); }
    } else { if (side !== 'sell') did('invest'); shop.toast(K.fmt(K.L(K.INVEST_TEXT.ordered), { day: K.dayText(r.at || r.day) })); }
    await load();
    if (ui.open && atDesk()) theme(id);
    return '';
  }

  async function cancel(o) {
    const r = await cloud.investCancel({ op: newOpId(), order: o.id });
    if (r.status !== 'ok') return K.whyText(r.status);
    if (o.side === 'buy') {
      game.wallet.credited(Number(o.won) || 0, r, { k: 'ledger.investCancel' });
      if (Number(o.fee) > 0) game.wallet.credited(Number(o.fee), r, { k: 'ledger.investFee' }); // (the fee comes back too)
      refreshWallet();
    }
    await load();
    if (ui.open && atDesk()) myPage();
    return '';
  }

  // Sells that went through since I last looked paid into the wallet on the
  // server: show the new balance (on start, every few minutes, at a desk).
  let lastFilled = null;
  async function checkFills() {
    if (!game.wallet.server || document.hidden) return;
    noteFills(await cloud.investMine());
  }
  async function noteFills(me) {
    if (me?.status !== 'ok') return;
    const done = (me.orders || []).filter((o) => o.status === 'filled');
    if (lastFilled) {
      const fresh = done.filter((o) => !lastFilled.has(o.id));
      if (fresh.length) {
        await kit();
        const sold = fresh.filter((o) => o.side === 'sell');
        const got = sold.reduce((s, o) => s + (Number(o.won) || 0), 0), fee = sold.reduce((s, o) => s + (Number(o.fee) || 0), 0);
        if (got) { game.wallet.credited(got, me, { k: 'ledger.investSell' }); if (fee) game.wallet.charged(fee, me, { k: 'ledger.investFee' }); refreshWallet(); }
        shop.toast(K.fmt(K.L(K.INVEST_TEXT.filledNews), { n: fresh.length }));
      }
    }
    lastFilled = new Set(done.map((o) => o.id));
  }

  // Operators: "/흐름 반도체 상승". true when the code was this command.
  async function command(code) {
    const c = parseTrendCommand(code);
    if (!c) return false;
    if (c.bad) { shop.toast(L(TREND_TEXT.bad)); return true; }
    const r = await cloud.investSetTrend(c);
    if (r.status === 'ok') shop.toast(fmt(L(TREND_TEXT.ok), { t: c.theme, n: TREND_NAME[c.trend] }));
    else shop.toast(L(TREND_TEXT[r.status] || (r.status === 'theme' || r.status === 'bad' ? TREND_TEXT.bad : TREND_TEXT.failed)));
    return true;
  }

  // Leaving the desk closes the window.
  setInterval(() => { if (ui?.open && !atDesk()) ui.close(); }, 1000);
  setInterval(checkFills, 3 * 60 * 1000); // (once loaded: I've been to a desk this visit)

  return {
    openDesk, openPc, checkFills, command, showBoard,
    get investUi() { return ui || { open: false }; },
    clerkLabel: () => '📈 ' + L(INVEST_LABEL.clerk), actionLabel: () => '📈 ' + L(INVEST_LABEL.open),
  };
}
