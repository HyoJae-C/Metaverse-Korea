// Quick chat (Yozi 2026-12-23): set lines on the emote wheel's 💬 petal.
// Only the line's id goes over the emote channel ('qc:<id>'); everyone
// reads it in their own language (i18n "qc.<id>"), so a player who knows no
// Korean can still say hi to one who knows no English.
// Keep ids stable: they go over the network. A new line needs its key in
// every language file.
export const QUICK_LINES = [
  { id: 'hi', emoji: '👋' },
  { id: 'thanks', emoji: '🙏' },
  { id: 'sorry', emoji: '🙇' },
  { id: 'nice', emoji: '👍' },
  { id: 'follow', emoji: '👉' },
  { id: 'wait', emoji: '✋' },
  { id: 'together', emoji: '🚶' },
  { id: 'friend', emoji: '🤝' },
  { id: 'busy', emoji: '⏳' },
  { id: 'bye', emoji: '👋' },
];
const BY_ID = new Map(QUICK_LINES.map((l) => [l.id, l]));

export const quickMsg = (id) => 'qc:' + id;
// The line a message names, or null (not quick chat, or a line this game doesn't know).
export function parseQuick(e) {
  if (typeof e !== 'string' || !e.startsWith('qc:')) return null;
  return BY_ID.get(e.slice(3)) || null;
}
