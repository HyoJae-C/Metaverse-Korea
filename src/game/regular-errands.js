// 단골 부탁 (regular errands): from Lv 45, three errands built on repeat play
// in the 📅 panel; finish one and the next comes at once (Yozi 2026-12-27,
// 60 · 90 · 120 XP). The server puts them up, counts the play it already
// records and pays (supabase/166_regular_errands.sql); this only shows the
// board and asks. Loaded by game/daily.js when the panel opens at Lv 45+.
import { t } from '../core/i18n.js';
import { xpServer, xpGained } from '../core/xp-play.js';

export const REGULAR_ICON = { delivery: '🛵', shift: '🏪', words: '📖', rare: '🎣', bowling: '🎳', hoop: '🏀', bat: '⚾', cookgame: '🍳', sing: '🎤' };

let board = null, at = 0, asking = null, off = false, note = '';

function ask(fn, args) {
  const c = xpServer();
  if (!c) return Promise.resolve({ error: 'offline' });
  return Promise.resolve(c.rpc(fn, args)).catch((error) => ({ error }));
}

async function load(force) {
  if (off) return null;
  if (!force && board && performance.now() - at < 20e3) return board;
  asking ||= ask('regular_get').then(({ data, error }) => {
    asking = null;
    if (error) { if (/function|does not exist|schema cache/i.test(String(error.message || error))) off = true; return board; } // (166 not run yet: show nothing)
    board = data && Array.isArray(data.slots) ? data : null; at = performance.now();
    return board;
  });
  return asking;
}

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

export function regularText(s) { return t('regular.k.' + s.code, { n: s.n }); }

function paint(sub, list) {
  const b = board;
  sub.hidden = list.hidden = !b;
  if (!b) { list.replaceChildren(); return; }
  sub.querySelector('small')?.remove();
  sub.append(el('small', 'regular-hint', t('regular.hint')));
  const swapIn = b.swap_at ? Math.ceil((Date.parse(b.swap_at) - Date.now()) / 60e3) : 0;
  const rows = b.slots.map((s) => {
    const done = s.got >= s.n;
    const li = el('li', 'regular-row' + (done ? ' due' : ''));
    li.append(el('span', 'tick', REGULAR_ICON[s.code] || '🔁'), el('span', 'm-text', regularText(s)), el('span', 'm-prog', `${s.got}/${s.n}`));
    if (done) {
      const btn = el('button', 'm-go', t('regular.claim', { xp: b.xp }));
      btn.type = 'button';
      btn.onclick = () => act(sub, list, btn, 'regular_claim', s.slot);
      li.append(btn);
    } else if (swapIn <= 0) {
      const btn = el('button', 'm-go regular-swap', '🔄 ' + t('regular.swap'));
      btn.type = 'button';
      btn.onclick = () => act(sub, list, btn, 'regular_swap', s.slot);
      li.append(btn);
    }
    return li;
  });
  if (swapIn > 0) rows.push(el('li', 'regular-note', t('regular.swapWait', { m: swapIn })));
  if (note) rows.push(el('li', 'regular-note', note));
  list.replaceChildren(...rows);
}

async function act(sub, list, btn, fn, slot) {
  btn.disabled = true;
  const { data, error } = await ask(fn, { p_slot: slot });
  if (error || !data) { note = t('regular.fail'); await load(true); paint(sub, list); return; }
  if (fn === 'regular_claim') {
    board = data.board || null;
    note = data.gained > 0 ? t('regular.got', { xp: data.gained }) : '';
    xpGained(data.gained, 'regular');
  } else { board = data; note = ''; }
  at = performance.now();
  paint(sub, list);
}

// Show (or hide) the board in the 📅 panel: the section title and its list.
export async function renderRegular(sub, list) {
  if (!sub || !list) return;
  if (board) paint(sub, list); // (what we had, at once)
  note = '';
  await load(false);
  paint(sub, list);
}
