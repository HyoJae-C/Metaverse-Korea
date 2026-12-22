// Quick chat: the set lines of data/quick-chat.js, sent from the emote
// wheel's 💬 petal (ui/emote-wheel.js) and shown to everyone in their own
// language, as a chat bubble and a chat log line. They follow the typed
// chat's rules for who hears them (main.js onChat): blocked people are not
// heard, on the street only within config.chatStreetRadius, whispered in the
// library, none in a temple's silent dharma hall. Being set words, they are
// not filtered and work for guests too.
import { t } from '../core/i18n.js';
import { config } from '../config.js';
import { showBubble } from '../core/players.js';
import { quickMsg, parseQuick } from '../data/quick-chat.js';

const say = (line) => `${line.emoji} ${t('qc.' + line.id)}`;

export function createQuickChat(game) {
  let lastAt = -1e9;
  // Off where the room hides every emote but one (the silent dharma hall), or with chat off.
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
  // A message from someone else: true when it was quick chat (heard or not).
  function hear(id, e) {
    const line = parseQuick(e);
    if (!line) return typeof e === 'string' && e.startsWith('qc:'); // (a line newer than this game: ignore)
    const { others, safety, me } = game;
    if (!ok() || safety.isBlocked(id, others.nameOf(id))) return true;
    const street = game.street();
    if (street) {
      const at = others.positionOf(id);
      if (!at || Math.hypot(at.x - me.root.position.x, at.z - me.root.position.z) > config.chatStreetRadius) return true;
    }
    const quiet = game.whisper(), text = say(line);
    const name = others.chat(id, text, street ? config.chatStreetSeconds * 1000 : 6000, quiet ? 'chat whisper' : 'chat');
    if (name) game.addChatLine(name, text, quiet ? 'whisper quick' : 'quick', id);
    return true;
  }
  return { send, hear, get ok() { return ok(); } };
}
