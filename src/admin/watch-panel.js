// 👁 Watch (Live map): the game in a frame over the map, its camera following
// one player (src/game/watch.js). The player is not told and can't tell.
// This page only hands over who to follow and the operator's sign-in token;
// the server answers operators only (supabase/290_ops_watch.sql).
// The game only runs while a player is being watched.
import { agoText } from './view.js';

export const watchUrl = (base) => `${base}?watch=1`;
const TOKEN_MS = 30000; // the token is renewed about once an hour: pass on the latest

// What the line over the picture says.
export function watchText(s, describe = (p) => p) {
  const where = s.place ? describe(s.place) : '';
  return {
    live: `🔴 Live · ${where}`,
    map: `📍 ${where} · nobody near them: moves every few seconds`,
    alone: `🚪 ${where} · alone in there: they can't be seen until someone comes in`,
    room: `🚪 ${where} · this place can't be shown`,
    home: '🏠 At home: homes are never shown',
    worship: '🙏 At a religious place: temples and churches are never shown',
    gone: `⚪ Not online${Number.isFinite(s.age) ? ` · seen ${agoText(s.age)}` : ''}`,
    denied: '⛔ Operators only (sign in again in the game, then reload this page)',
    setup: 'Run supabase/290_ops_watch.sql once in the Supabase dashboard (SQL Editor → New query → paste → Run)',
  }[s.state] || '⏳ Opening the game…';
}

export function createWatchPanel({ client, $, base, describePlace }) {
  const box = $('watch'), nameEl = $('watchName'), stateEl = $('watchState'), screen = $('watchScreen');
  let uid = null, iframe = null, timer = 0;

  async function pass() {
    if (!uid || !iframe) return;
    const { data } = await client.auth.getSession();
    const token = data.session?.access_token;
    if (token && uid) iframe?.contentWindow?.postMessage({ type: 'mk-watch', uid, token }, location.origin);
  }
  addEventListener('message', (e) => {
    if (!iframe || e.source !== iframe.contentWindow || e.origin !== location.origin || e.data?.type !== 'mk-watching') return;
    if (e.data.state === 'ready') { pass(); return; }
    if (e.data.uid !== uid) return; // (the last one watched)
    if (e.data.name) nameEl.textContent = e.data.name;
    stateEl.textContent = watchText(e.data, describePlace);
  });
  function open(id, name) {
    uid = id;
    nameEl.textContent = name || '?';
    stateEl.textContent = watchText({});
    box.hidden = false;
    if (!iframe) {
      iframe = document.createElement('iframe');
      iframe.title = 'Watching a player';
      iframe.src = watchUrl(base);
      screen.append(iframe);
      timer = setInterval(pass, TOKEN_MS);
    } else pass();
  }
  function close() {
    uid = null;
    clearInterval(timer);
    iframe?.remove();
    iframe = null;
    box.hidden = true;
  }
  $('watchClose').onclick = close;
  return { open, close, get uid() { return uid; } };
}
