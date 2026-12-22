// The dances learned at Modu Dance Academy (game/dance-academy.js), which
// the emote wheel's 💃 petal opens. Kept in this browser ("mk." keys go to
// the cloud save with the rest):
//   mk.dances      days of lessons passed for each move: { "step": 1, … }
//                  (the server has the receipts: supabase/095_dance.sql;
//                  signed in, the academy writes its answer here)
// Tiny and in the first download (the wheel reads it).
import { DANCE_MOVES, DANCE_IDS, danceDays } from './dance-moves.js';

const LEARNED = 'mk.dances';
const listeners = new Set();

function read(key, fallback, storage) {
  try { const v = JSON.parse(storage?.getItem(key) || 'null'); return v ?? fallback; } catch { return fallback; }
}
function write(key, v, storage) {
  try { storage?.setItem(key, JSON.stringify(v)); } catch { /* storage blocked */ }
  listeners.forEach((f) => f());
}

// { move: days of lessons passed } (an old list of moves counts as learned).
export function danceProgress(storage = globalThis.localStorage) {
  const v = read(LEARNED, {}, storage);
  const out = {};
  if (Array.isArray(v)) { for (const m of v) if (DANCE_MOVES[m]) out[m] = danceDays(m); }
  else if (v && typeof v === 'object') for (const [m, d] of Object.entries(v)) if (DANCE_MOVES[m] && d > 0) out[m] = Math.min(danceDays(m), Math.floor(d));
  return out;
}
export function setDanceProgress(progress, storage = globalThis.localStorage) {
  const v = {};
  for (const [m, d] of Object.entries(progress || {})) if (DANCE_MOVES[m] && d > 0) v[m] = Math.min(danceDays(m), Math.floor(d));
  if (JSON.stringify(v) !== JSON.stringify(danceProgress(storage))) write(LEARNED, v, storage);
}
// The moves on the wheel (a day or more learned), in the academy's order.
export const learnedDances = (storage = globalThis.localStorage) => {
  const p = danceProgress(storage);
  return DANCE_IDS.filter((m) => p[m] > 0);
};

export const onDanceSlots = (f) => { listeners.add(f); return () => listeners.delete(f); };
