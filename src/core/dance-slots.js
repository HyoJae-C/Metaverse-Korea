// Which basic emotes on the wheel are swapped for a dance learned at Modu
// Dance Academy (game/dance-academy.js). Kept in this browser ("mk." keys go
// to the cloud save with the rest):
//   mk.dances      the moves whose lesson is passed: ["step", …] (the server
//                  has the receipts: supabase/095_dance.sql; signed in, the
//                  academy writes its answer here)
//   mk.danceSlots  { basic emote id: move }, e.g. { "laugh": "wave" }
// Tiny and in the first download (the wheel reads it).
import { DANCE_MOVES } from './dance-moves.js';

const LEARNED = 'mk.dances';
const SLOTS = 'mk.danceSlots';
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

// { basic id: move } for moves still learned (one slot per move).
export function danceSlots(storage = globalThis.localStorage) {
  const v = read(SLOTS, {}, storage);
  const known = new Set(learnedDances(storage));
  const out = {};
  if (v && typeof v === 'object') for (const [k, m] of Object.entries(v)) if (known.has(m)) out[k] = m;
  return out;
}
// Put move in slot (a basic emote id), or move = null to give the slot its
// emote back. A move sits in one slot at a time.
export function setDanceSlot(slot, move, storage = globalThis.localStorage) {
  const s = danceSlots(storage);
  for (const k of Object.keys(s)) if (s[k] === move) delete s[k];
  if (move) s[slot] = move;
  else delete s[slot];
  write(SLOTS, s, storage);
}

export const onDanceSlots = (f) => { listeners.add(f); return () => listeners.delete(f); };
