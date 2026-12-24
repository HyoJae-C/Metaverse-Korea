// The door to quick chat (game/quick-chat.js): the only part in the first
// download. The lines, their words (i18n/quick-chat/) and the panel load
// the first time someone taps 💬 on the emote wheel or someone near says
// one.
import { config } from '../config.js';

export function quickChatDoor(game) {
  let mod = null;
  const load = () => (mod ||= import('./quick-chat.js').then((m) => m.createQuickChat(game)));
  return {
    // Off with chat off, and in a temple's silent dharma hall.
    get ok() { return config.chatEnabled && !game.silent(); },
    // A message from someone else: true when it is quick chat (heard or not).
    hear(id, e) {
      if (typeof e !== 'string' || !e.startsWith('qc:')) return false;
      load().then((q) => q.hear(id, e)).catch(() => {});
      return true;
    },
    // The panel of lines, in the language in use: opts.picked() after a line is sent, opts.back() for ↩.
    panel: (opts) => load().then((q) => q.panel(opts)),
  };
}
