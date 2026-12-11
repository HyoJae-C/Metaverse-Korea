// The detector stall's panel (game/dig.js): the detector to buy, the junk
// the stall pays for, and my collection of finds.
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export class DigUI {
  // view: what game/dig.js shows (detector, finds, items(), junk(), buy(), sell()…).
  constructor({ root, view }) {
    Object.assign(this, { root, view, tab: 'stall' });
    root.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  }
  get open() { return !this.root.hidden; }
  close() { if (this.view.busy) return; this.root.hidden = true; }
  refresh() { if (this.open) this.render(); }
  show(tab = 'stall') { this.tab = tab; this.root.hidden = false; this.render(); }

  render() {
    const v = this.view;
    const x = el('button', 'sheet-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => this.close();
    x.disabled = v.busy;
    const parts = [x, el('strong', 'wallet-title', '📡 ' + t('dig.stall'))];
    if (v.problem === 'missing') { parts.push(el('p', 'board-empty', t('dig.missing'))); this.root.replaceChildren(...parts); return; }
    const tabs = el('div', 'dig-tabs');
    for (const [id, label] of [['stall', t('dig.tabStall')], ['dex', `${t('dig.tabDex')} ${v.dex}/${v.items().length}`]]) {
      const b = el('button', this.tab === id ? 'on' : '', label);
      b.type = 'button';
      b.dataset.tab = id;
      b.onclick = () => { this.tab = id; this.render(); };
      tabs.append(b);
    }
    parts.push(tabs);
    if (v.local) parts.push(el('p', 'fine board-warn', t('dig.local')));
    if (v.problem) parts.push(el('p', 'lock-warn', t('dig.network')));
    if (this.tab === 'dex') parts.push(...this.dex()); else parts.push(...this.stall());
    this.root.replaceChildren(...parts);
  }

  stall() {
    const v = this.view, parts = [el('p', 'fine', t('dig.how')), el('p', 'fine', t('dig.where'))];
    const list = el('div', 'bait-list');
    const det = el('div', 'bait-row');
    const dt = el('div', 'bait-text');
    dt.append(el('b', null, '📡 ' + t('dig.detector')), el('small', null, t(v.detector ? 'dig.detectorMine' : 'dig.detectorHow')));
    det.append(dt);
    if (v.detector) det.append(el('span', 'bait-free', '✓'));
    else {
      const buy = el('button', 'primary', won(v.cfg.price));
      buy.type = 'button';
      buy.dataset.act = 'buy';
      buy.disabled = v.busy || !v.known;
      buy.onclick = () => v.buy();
      det.append(buy);
    }
    list.append(det);
    const junk = v.items().filter((i) => i.kind === 'junk' && v.finds[i.id]?.n > 0);
    for (const i of junk) {
      const n = v.finds[i.id].n;
      const row = el('div', 'bait-row');
      const txt = el('div', 'bait-text');
      txt.append(el('b', null, `${i.emoji} ${v.name(i.id)} × ${n}`), el('small', null, t('dig.each', { n: won(i.price) })));
      row.append(txt, el('span', 'bait-free', won(i.price * n)));
      list.append(row);
    }
    parts.push(list);
    if (junk.length) {
      const go = el('button', 'primary', t('dig.sellAll', { n: won(v.junk().paid) }));
      go.type = 'button';
      go.dataset.act = 'sell';
      go.disabled = v.busy;
      go.onclick = () => v.sell();
      parts.push(go);
    } else if (v.detector) parts.push(el('p', 'board-empty', t('dig.noJunk')));
    parts.push(el('small', 'fine', t('temple.have', { n: Number(v.coins).toLocaleString('en-US') })));
    return parts;
  }

  dex() {
    const v = this.view, grid = el('div', 'dig-dex');
    for (const i of v.items()) {
      const f = v.finds[i.id], got = (f?.found || 0) > 0;
      const card = el('div', `dig-card s${i.star}${got ? '' : ' no'}`);
      card.dataset.item = i.id;
      card.append(el('span', 'e', got ? i.emoji : '❔'), el('b', null, got ? v.name(i.id) : '???'),
        el('small', null, '★'.repeat(i.star) + (got ? ` · ${t('dig.times', { n: f.found })}` : '')));
      grid.append(card);
    }
    return [el('p', 'fine', t('dig.dexHow')), grid];
  }
}
