// Other players' levels for the mark in front of their names (core/emblems.js
// styleNameTag opts.mark): asked of the server, which keeps the levels
// (supabase/232_level_marks.sql name_levels), never taken from what a player
// sends, so nobody can wear a mark above their level. Names asked within a
// moment go together in one call; an answer is kept for ten minutes.
//   createNameLevels(client() → supabase client or null) → { markOf(name) → Promise<0…6 | null> }
import { markOf as markOfLevel } from '../core/player-level.js';

const KEEP_MS = 10 * 60000, RETRY_MS = 60000, GATHER_MS = 300, MAX = 50;

export function createNameLevels(client) {
  const known = new Map(); // name → { at, p, keep }
  let queue = new Map(); // name → [resolve]
  let timer = 0;

  async function flush() {
    timer = 0;
    const batch = queue;
    queue = new Map();
    const names = [...batch.keys()];
    let got = null;
    try {
      const c = client();
      if (c) {
        const { data, error } = await c.rpc('name_levels', { p_names: names });
        if (!error && data && typeof data === 'object') got = data;
      }
    } catch { /* offline: no mark for now */ }
    for (const [name, rs] of batch) {
      const lv = Math.floor(Number(got?.[name]));
      const mark = lv >= 1 && lv <= 1000 ? markOfLevel(lv) : null;
      if (mark == null) { const k = known.get(name); if (k) k.keep = RETRY_MS; }
      rs.forEach((r) => r(mark));
    }
  }

  function markOf(name) {
    name = String(name || '').slice(0, 16);
    if (!name || name === '?') return Promise.resolve(null);
    const k = known.get(name);
    if (k && Date.now() - k.at < k.keep) return k.p;
    const p = new Promise((r) => {
      const rs = queue.get(name);
      if (rs) rs.push(r); else queue.set(name, [r]);
      if (queue.size >= MAX) { clearTimeout(timer); flush(); } else if (!timer) timer = setTimeout(flush, GATHER_MS);
    });
    known.set(name, { at: Date.now(), p, keep: KEEP_MS });
    return p;
  }
  return { markOf };
}
