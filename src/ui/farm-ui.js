// The weekend farm's panel (game/farm.js): the seeds to plant in a bed, or
// the stall that buys what you picked.
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { barnSplit, cropById, sellPrice } from '../core/farm.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export class FarmUI {
  // view: what game/farm.js shows of the farm (crops(), barn, plantOne…).
  constructor({ root, view }) {
    Object.assign(this, { root, view });
    this.mode = 'stall';
    this.bed = -1;
    root.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  }
  get open() { return !this.root.hidden; }
  close() { this.root.hidden = true; } // (always: a sale still on its way ends with a toast)
  refresh() { if (this.open) this.render(); }
  showSeeds(bed) { this.mode = 'seeds'; this.bed = bed; this.root.hidden = false; this.render(); }
  showStall() { this.mode = 'stall'; this.root.hidden = false; this.render(); }

  render() {
    const v = this.view;
    const x = el('button', 'sheet-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => this.close();
    const seeds = this.mode === 'seeds';
    const parts = [x, el('strong', 'wallet-title', seeds ? '🌱 ' + t('farm.seedTitle') : '🧺 ' + t('farm.stall'))];
    if (v.problem === 'missing') { parts.push(el('p', 'board-empty', t('farm.missing'))); this.root.replaceChildren(...parts); return; }
    parts.push(el('p', 'fine', t(seeds ? 'farm.seedHow' : 'farm.stallHow')), el('p', 'fine', '🌟 ' + t('farm.careHow')));
    if (v.local) parts.push(el('p', 'fine board-warn', t('farm.local')));
    if (v.problem) parts.push(el('p', 'lock-warn', t('farm.network')));
    const list = el('div', 'bait-list');
    if (seeds) {
      const empty = v.empty;
      for (const c of v.crops()) {
        const paid = c.from === 'farm', have = paid ? 0 : v.seeds[c.id] || 0;
        if (c.from === 'rare' && !have) continue; // (a rare crop shows once you hold its seed)
        const row = el('div', 'bait-row farm-row' + (paid || have ? '' : ' farm-row-off'));
        const txt = el('div', 'bait-text');
        txt.append(el('b', null, `${c.emoji} ${v.name(c)} · ${t('farm.days', { n: v.days(c) })}`), el('small', null, paid || have ? t('farm.rowCare', { sell: won(c.sell), fresh: won(c.fresh), care: won(sellPrice(c, true, true)) }) : t('farm.atShop')));
        row.append(txt);
        if (paid || have) {
          const one = el('button', 'primary', paid ? won(c.seed) : t('farm.sow', { n: have }));
          one.type = 'button';
          one.disabled = v.busy || !v.known;
          one.onclick = () => v.plantOne(this.bed, c);
          row.append(one);
          const many = paid ? empty : Math.min(empty, have);
          if (many > 1) {
            const all = el('button', 'chip', paid ? t('farm.all', { n: empty, price: won(c.seed * empty) }) : t('farm.sowAll', { n: many }));
            all.type = 'button';
            all.disabled = v.busy || !v.known;
            all.onclick = () => v.plantAll(c);
            row.append(all);
          }
        }
        list.append(row);
      }
      parts.push(list);
    } else {
      const have = Object.entries(v.barn).filter(([, n]) => n > 0);
      if (!have.length) parts.push(el('p', 'board-empty', t('farm.barnEmpty')));
      for (const [k, n] of have) {
        const { id, fresh, care } = barnSplit(k), c = v.crops().find((q) => q.id === id) || cropById(id);
        if (!c) continue;
        const row = el('div', 'bait-row');
        const txt = el('div', 'bait-text');
        const each = sellPrice(c, fresh, care);
        txt.append(el('b', null, `${c.emoji} ${v.name(c)}${care ? ' 🌟 ' + t('farm.care') : fresh ? ' ✨ ' + t('farm.fresh') : ''} × ${n}`), el('small', null, t('farm.each', { n: won(each) })));
        row.append(txt, el('span', 'bait-free', won(each * n)));
        list.append(row);
      }
      if (have.length) {
        const go = el('button', 'primary', t('farm.sellAll', { n: won(v.worth()) }));
        go.type = 'button';
        go.disabled = v.busy;
        go.onclick = () => v.sell();
        parts.push(list, go);
        if (v.note) parts.push(el('p', 'fine', '⚠️ ' + v.note));
      }
    }
    parts.push(el('small', 'fine', t('temple.have', { n: Number(v.coins).toLocaleString('en-US') })));
    this.root.replaceChildren(...parts);
  }
}
