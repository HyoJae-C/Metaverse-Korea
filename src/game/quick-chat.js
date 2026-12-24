// Quick chat: the set lines of data/quick-chat.js, sent from the emote
// wheel's 💬 petal (ui/emote-wheel.js, through game/quick-chat-door.js) and
// shown to everyone in their own language, as a chat bubble and a chat log
// line. They follow the typed chat's rules for who hears them (main.js
// onChat): blocked people are not heard, on the street only within
// config.chatStreetRadius, whispered in the library, none in a temple's
// silent dharma hall. Being set words, they are not filtered and work for
// guests too.
import { t, getLanguage, addStrings } from '../core/i18n.js';
import { config } from '../config.js';
import { showBubble } from '../core/players.js';
import { QUICK_LINES, quickMsg, parseQuick } from '../data/quick-chat.js';

// English and the language in use (zht reads zh).
const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar'];
const loaded = new Set();
function loadWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const want = ['en', l].filter((x, i, a) => a.indexOf(x) === i && LANGS.includes(x) && !loaded.has(x));
  return Promise.all(want.map((x) => import(`../i18n/quick-chat/${x}.js`).then((m) => { addStrings({ [x]: m.default }); loaded.add(x); }, () => {})));
}

const say = (line) => `${line.emoji} ${t('qc.' + line.id)}`;

export async function createQuickChat(game) {
  await loadWords(getLanguage());
  let lastAt = -1e9;
  const ok = () => config.chatEnabled && !game.silent();
  function send(line) {
    const now = performance.now() / 1000;
    if (!ok() || now - lastAt < config.chatCooldown) return false;
    lastAt = now;
    const text = say(line), quiet = game.whisper();
    showBubble(game.myLabel, game.$('labels'), text, 6000, quiet ? 'chat whisper' : 'chat');
    game.addChatLine(game.nickname, text, quiet ? 'mine whisper quick' : 'mine quick');
    game.net.sendEmote(quickMsg(line.id));
    game.onSent?.();
    return true;
  }
  async function hear(id, e) {
    const line = parseQuick(e);
    if (!line) return; // (a line newer than this game)
    await loadWords(getLanguage());
    const { others, safety, me } = game;
    if (!ok() || safety.isBlocked(id, others.nameOf(id))) return;
    const street = game.street();
    if (street) {
      const at = others.positionOf(id);
      if (!at || Math.hypot(at.x - me.root.position.x, at.z - me.root.position.z) > config.chatStreetRadius) return;
    }
    const quiet = game.whisper(), text = say(line);
    const name = others.chat(id, text, street ? config.chatStreetSeconds * 1000 : 6000, quiet ? 'chat whisper' : 'chat');
    if (name) game.addChatLine(name, text, quiet ? 'whisper quick' : 'quick', id);
  }
  // Two columns of lines above the emote button, and ↩ back to the emotes.
  let el = null;
  async function panel({ picked, back }) {
    await loadWords(getLanguage());
    if (!el) {
      el = document.createElement('div');
      el.className = 'quick-chat';
      el.setAttribute('role', 'menu');
      for (const line of QUICK_LINES) {
        const b = document.createElement('button');
        b.setAttribute('role', 'menuitem');
        b.dataset.line = line.id;
        b.append(Object.assign(document.createElement('span'), { textContent: line.emoji }), document.createTextNode(''));
        b.onclick = (e) => { e.stopPropagation(); send(line); picked(); };
        el.appendChild(b);
      }
      const ret = Object.assign(document.createElement('button'), { className: 'quick-back', textContent: '↩' });
      ret.setAttribute('aria-label', 'emotes');
      ret.onclick = (e) => { e.stopPropagation(); back(); };
      el.appendChild(ret);
    }
    el.setAttribute('aria-label', t('qc.open'));
    for (const b of el.querySelectorAll('[data-line]')) b.lastChild.textContent = ' ' + t('qc.' + b.dataset.line); // (in the language now chosen)
    return el;
  }
  return { send, hear, panel };
}
