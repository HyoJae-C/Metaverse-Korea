// The escape room page of the notebook (Yozi 2026-12-10: "put the escape
// rooms in the notes too"). One card a room: out or not yet, how many times,
// the best time, the most stars, the first day. The server keeps the record
// (escape_book, SQL 118); this only shows it. The notebook's button stays
// hidden until the server says escape rooms are open to this player, so it
// opens to everyone with the rooms themselves. Downloaded when the notebook
// is first opened.
import { t } from '../core/i18n.js';
import { ESCAPE, ESCAPE_ROOMS, clockText } from '../core/escape-rules.js';

const LISTED = Object.keys(ESCAPE_ROOMS).filter((id) => !ESCAPE_ROOMS[id].trial); // (a room still being written)

const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const TITLE = { press: 'escape.title' }; // (a room's name)

// game: { cloud, after: the panel to stand next to }.
export function createEscapeBook(game) {
  const root = el('div', 'sheet order-panel game-panel stamp-panel');
  root.id = 'escbook-panel'; // (fills the screen like the other books: style.css)
  root.hidden = true;
  game.after.after(root);
  let book = null, askedAt = 0;

  async function ask() {
    const c = game.cloud;
    if (!(c?.status === 'cloud' && c.client && c.user)) return null;
    if (book && Date.now() - askedAt < 30000) return book;
    try {
      const { data, error } = await c.client.rpc('escape_book');
      if (error || data?.status !== 'ok') return book;
      askedAt = Date.now();
      return (book = data);
    } catch { return book; }
  }
  function render() {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('escape.close'));
    x.onclick = () => { root.hidden = true; };
    root.replaceChildren(x, el('h3', null, '🗝️ ' + t('escape.book')));
    const mine = new Map((book?.rooms || []).map((r) => [r.room, r]));
    for (const id of LISTED) {
      const r = mine.get(id), card = el('div', 'esc-book-room' + (r ? ' out' : ''));
      card.style.cssText = 'margin:10px 0;padding:12px 14px;border-radius:14px;background:#fff;box-shadow:0 1px 0 rgba(0,0,0,.08)' + (r ? '' : ';opacity:.75');
      card.append(el('b', null, `${r ? '✅' : '🔒'} ${t(TITLE[id] || `escape.${id}.title`)}`));
      const line = el('div');
      line.style.cssText = 'margin-top:6px;display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px';
      if (r) {
        line.append(el('span', null, '★'.repeat(r.stars) + '☆'.repeat(Math.max(0, 3 - r.stars))), el('span', null, '🏁 ' + clockText(r.best_ms)),
          ...(r.least_hints != null ? [el('span', null, '💡 ' + r.least_hints + (r.hint_max != null ? '/' + r.hint_max : ''))] : []), // (the fewest hints used, out of the room's: SQL 161)
          el('span', null, '🚪 ' + t('escape.book.times', { n: r.clears })), el('span', null, '📅 ' + new Date(r.first_at).toLocaleDateString()));
      } else line.append(el('span', null, t('escape.book.notYet', { n: ESCAPE.mins })));
      card.append(line);
      root.append(card);
    }
  }
  return {
    get open() { return !root.hidden; },
    close() { root.hidden = true; },
    // The notebook is open: show its button if the rooms are open to me.
    async offer(btn) {
      const b = await ask();
      btn.hidden = !b?.open;
      if (b?.open) btn.querySelector('span').textContent = `${t('escape.book')} · ${b.rooms.filter((r) => LISTED.includes(r.room)).length}/${LISTED.length}`;
    },
    async show() { root.hidden = false; render(); await ask(); if (!root.hidden) render(); },
  };
}
