// What the wallet shows beside the cash: Seoul Bank (savings account + term
// deposits) and Modu Securities (holdings at the last price, plus buy orders
// waiting for the next price). View only; the server's answers, summed.
import { holdingWorth } from './invest.js';

// sv: cloud.savingsStatus() (null: not offered), mk/mine: invest_market /
// invest_mine answers. Returns null for a part the server didn't answer.
export function sumAssets({ coins = 0, sv = null, mk = null, mine = null } = {}) {
  const bank = sv ? { saved: sv.amount || 0, locked: (sv.deposits || []).reduce((a, d) => a + (d.n || 0), 0), got: sv.got || 0 } : null;
  if (bank) bank.total = bank.saved + bank.locked;
  let stocks = null;
  if (mk?.status === 'ok' && mine?.status === 'ok') {
    const price = Object.fromEntries((mk.themes || []).map((t) => [t.id, t.price]));
    let value = 0, cost = 0;
    for (const h of mine.holdings || []) { value += holdingWorth(h, price[h.theme]).value; cost += Number(h.cost) || 0; }
    const pending = (mine.orders || []).filter((o) => o.status === 'pending' && o.side === 'buy')
      .reduce((a, o) => a + (Number(o.won) || 0), 0);
    stocks = { value, cost, pct: cost > 0 ? (value - cost) / cost : 0, pending, total: value + pending, any: !!(mine.holdings || []).length };
  }
  const total = Math.max(0, Math.round(coins)) + (bank?.total || 0) + (stocks?.total || 0);
  return { bank, stocks, total };
}
