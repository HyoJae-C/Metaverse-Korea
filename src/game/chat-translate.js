// The 🌐 button on someone else's chat line: tapped, the line is translated
// into the reader's game language by the server function translate
// (supabase/functions/translate/, which holds the Google key and the daily
// limits of supabase/240_chat_translate.sql) and shown under it. Never on its
// own (Yozi 2026-12-24). Loaded on the first tap (chat.js).
import { config } from '../config.js';
import { filterText } from '../core/safety.js';
import { getLanguage, t } from '../core/i18n.js';

const done = new Map(); // `${lang}\n${text}` → translation, for this visit
const ERROR_KEY = { auth: 'chat.translateSignIn', user: 'chat.translateLimit', all: 'chat.translateLimit' };

export async function askTranslation(cloud, text, lang) {
  const memo = lang + '\n' + text;
  if (done.has(memo)) return { text: done.get(memo) };
  if (!cloud?.client || !config.net.url) return { error: 'failed' };
  if (cloud.guest) return { error: 'auth' };
  try {
    const { data: { session } } = await cloud.client.auth.getSession();
    if (!session) return { error: 'auth' };
    const r = await fetch(config.net.url + '/functions/v1/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: config.net.key, Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({ text, target: lang }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.text) return { error: j.error || 'failed' };
    done.set(memo, j.text);
    return { text: j.text };
  } catch {
    return { error: 'failed' };
  }
}

// line: the chat line's element; btn: its 🌐 button. A second tap hides the
// translation again.
export async function translateLine(game, line, btn, text) {
  const shown = line.querySelector('.chat-tr-out');
  if (shown) { shown.hidden = !shown.hidden; return; }
  if (btn.disabled) return;
  btn.disabled = true;
  btn.classList.add('busy');
  const r = await askTranslation(game.cloud, text, getLanguage());
  btn.disabled = false;
  btn.classList.remove('busy');
  if (!r.text) { game.shop.toast(t(ERROR_KEY[r.error] || 'chat.translateFailed')); return; }
  const out = document.createElement('div');
  out.className = 'chat-tr-out';
  out.textContent = filterText(r.text); // text only, never HTML
  line.append(out);
}
