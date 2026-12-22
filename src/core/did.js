// "The player just did this": one line for a room, a panel or a game that
// loads later to tell Seoul Outing's favours (core/today-people.js, task
// { t: 'did', e }) without being handed the game. main.js listens.
let hear = null;
export const onDid = (fn) => { hear = fn; };
export function did(e, target, info) {
  try { hear?.(e, target, info); } catch { /* a favour never breaks what was being done */ }
}
