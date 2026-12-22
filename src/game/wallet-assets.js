// The wallet's "my money" box: Seoul Bank and Modu Securities balances next
// to the cash (Yozi 2026-12-03). Loaded the first time the wallet opens;
// asks the server each time it opens, and shows nothing when it can't
// (offline, not signed in).
import '../ui/panels.css';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { pctText } from '../core/invest.js';
import { sumAssets } from '../core/wallet-assets.js';

export function createWalletAssets({ $, cloud, wallet }) {
  const box = $('wallet-assets');
  let asking = 0;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const row = (icon, name, amount, sub) => {
    const r = el('div', 'asset-row');
    const top = el('div', 'asset-top');
    top.append(el('span', 'asset-name', icon + ' ' + name), el('b', 'asset-amt', amount));
    r.append(top);
    for (const s of sub) if (s) r.append(el('small', 'asset-sub', s));
    return r;
  };

  async function refresh() {
    const my = ++asking;
    if (!wallet.server) { box.hidden = true; return; }
    box.hidden = false;
    box.replaceChildren(el('strong', 'asset-title', '💼 ' + t('wallet.assets')), el('p', 'fine', t('wallet.assetsLoading')));
    const [sv, mk, mine] = await Promise.all([
      cloud.savingsStatus?.() ?? null,
      cloud.investMarket?.() ?? null,
      cloud.investMine?.() ?? null,
    ]);
    if (my !== asking || $('wallet-panel').hidden) return;
    const s = sumAssets({ coins: wallet.coins, sv, mk, mine });
    if (!s.bank && !s.stocks) { box.hidden = true; return; }
    const rows = [el('strong', 'asset-title', '💼 ' + t('wallet.assets'))];
    if (s.bank) {
      rows.push(row('🏦', t('wallet.bank'), won(s.bank.total), [
        t('wallet.bankLine', { a: won(s.bank.saved), d: won(s.bank.locked) }),
        s.bank.got ? t('wallet.interest', { n: won(s.bank.got) }) : '',
      ]));
    }
    if (s.stocks) {
      const r = row('📈', t('wallet.stocks'), won(s.stocks.total), [
        s.stocks.any ? t('wallet.stocksLine', { v: won(s.stocks.value), pct: pctText(s.stocks.pct) }) : t('wallet.stocksNone'),
        s.stocks.pending ? t('wallet.pending', { n: won(s.stocks.pending) }) : '',
      ]);
      if (s.stocks.any) r.querySelector('.asset-sub').classList.add(s.stocks.pct > 0 ? 'up' : s.stocks.pct < 0 ? 'down' : 'flat');
      rows.push(r);
    }
    const tot = el('div', 'asset-total');
    tot.append(el('span', null, t('wallet.assetsTotal')), el('b', null, won(s.total)));
    rows.push(tot, el('p', 'fine', t('wallet.assetsNote')));
    box.replaceChildren(...rows);
  }

  return { refresh };
}
