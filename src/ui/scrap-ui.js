// The scrap yard's panel (game/scrap.js): what I carry and what the yard
// pays for it, and the handcart to buy.
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export class ScrapUI {
  // view: what game/scrap.js shows (bag, items(), worth(), sell(), buyCart()…).
  constructor({ root, view }) {
    Object.assign(this, { root, view });
    root.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  }
  get open() { return !this.root.hidden; }
  close() { if (this.view.busy) return; this.root.hidden = true; }
  refresh() { if (this.open) this.render(); }
  show() { this.root.hidden = false; this.render(); }

  render() {
    const v = this.view;
    const x = el('button', 'sheet-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => this.close();
    x.disabled = v.busy;
    const parts = [x, el('strong', 'wallet-title', '♻️ ' + t('scrap.yard'))];
    if (v.problem === 'missing') { parts.push(el('p', 'board-empty', t('scrap.missing'))); this.root.replaceChildren(...parts); return; }
    parts.push(el('p', 'fine', t('scrap.how', { hand: v.cfg.hand, cart: v.cfg.cart })));
    if (v.local) parts.push(el('p', 'fine board-warn', t('scrap.local')));
    if (v.problem) parts.push(el('p', 'lock-warn', t('scrap.network')));
    const list = el('div', 'bait-list');
    // The handcart.
    const cart = el('div', 'bait-row');
    const ct = el('div', 'bait-text');
    ct.append(el('b', null, '🛒 ' + t('scrap.cart')), el('small', null, t(v.cart ? 'scrap.cartMine' : 'scrap.cartHow', { n: v.cfg.cart, hand: v.cfg.hand })));
    cart.append(ct);
    if (v.cart) cart.append(el('span', 'bait-free', '✓'));
    else {
      const buy = el('button', 'primary', won(v.cfg.cartPrice));
      buy.type = 'button';
      buy.disabled = v.busy || !v.known;
      buy.onclick = () => v.buyCart();
      cart.append(buy);
    }
    list.append(cart);
    // My load.
    const have = v.items().filter((i) => v.bag[i.id] > 0);
    for (const i of have) {
      const n = v.bag[i.id];
      const row = el('div', 'bait-row');
      const txt = el('div', 'bait-text');
      txt.append(el('b', null, `${i.emoji} ${v.name(i.id)} × ${n}`), el('small', null, t('scrap.each', { n: won(i.price) })));
      row.append(txt, el('span', 'bait-free', won(i.price * n)));
      list.append(row);
    }
    parts.push(list);
    if (!have.length) parts.push(el('p', 'board-empty', t('scrap.empty')));
    else {
      const go = el('button', 'primary', t('scrap.sellAll', { n: won(v.worth()) }));
      go.type = 'button';
      go.disabled = v.busy;
      go.onclick = () => v.sell();
      parts.push(go);
    }
    parts.push(el('small', 'fine', `${t('scrap.load', { n: v.count, cap: v.cap })} · ${t('temple.have', { n: Number(v.coins).toLocaleString('en-US') })}`));
    this.root.replaceChildren(...parts);
  }
}
