// XP for a finished round of a game with no server record of its own
// (minigames, board games, workouts): xpPlay('<kind>') when the round is
// over. The server decides the amount and whether it counts
// (supabase/150_player_level.sql, xp_play and xp_play_kinds); the browser
// only says which game ended. Fire and forget: nothing waits on it.
let client = null, onGain = null;

// set by main.js once a server wallet is open: (supabase client, (xp, kind) => {})
export function setXpPlay(c, gained) { client = c || null; onGain = gained || null; }

export function xpPlay(kind) {
  if (!client || !kind) return;
  try {
    Promise.resolve(client.rpc('xp_play', { p_kind: kind }))
      .then((res) => { if (res && !res.error && res.data > 0) onGain?.(res.data, kind); })
      .catch(() => {});
  } catch { /* no server: nothing to give */ }
}

// For other XP the server hands out on a tap (game/regular-errands.js): the
// same signed-in client, and the same "+N XP" under the Lv chip.
export function xpServer() { return client; }
export function xpGained(xp, kind) { if (xp > 0) onGain?.(xp, kind); }
