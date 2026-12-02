// The dances learned at Modu Dance Academy (game/dance-academy.js), which
// the emote wheel's 💃 petal opens. Kept in this browser ("mk." keys go to
// the cloud save with the rest):
//   mk.dances      the moves whose lesson is passed: ["step", …] (the server
//                  has the receipts: supabase/095_dance.sql; signed in, the
//                  academy writes its answer here)
// Tiny and in the first download (the wheel reads it).
import { DANCE_MOVES } from './dance-moves.js';

const LEARNED = 'mk.dances';
const listeners = new Set();

function read(key, fallback, storage) {
  try { const v = JSON.parse(storage?.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; }
}
function write(key, v, storage) {
  try { storage?.setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ }
  listeners.forEach((f) => f());
}

export function learnedDances(storage = globalThis.localStorage) {
  const v = read(LEARNED, [], storage);
  return Array.isArray(v) ? v.filter((m) => DANCE_MOVES[m]) : [];
}
export function setLearnedDances(moves, storage = globalThis.localStorage) {
  const v = [...new Set(moves.filter((m) => DANCE_MOVES[m]))];
  if (JSON.stringify(v) !== JSON.stringify(learnedDances(storage))) write(LEARNED, v, storage);
}

export const onDanceSlots = (f) => { listeners.add(f); return () => listeners.delete(f); };
