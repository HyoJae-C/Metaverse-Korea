// 「웃음이 남은 자리」 (The Place a Smile Was Left), first playable part: the
// tea house and the tilting tray. A cat that comes and goes leaves its smile
// where it touched something to change the way. The way closes again behind
// it; the player makes the same way with their own body and props it open
// with a thing, and the smile goes out.
//
// Three steps (bit k of a game's `done`):
//   0 the chair: the owner asks for it to be pushed in; it was the cat's step
//     to the cabinet. Back on its four marks in the dust, and up
//   1 the little door: a spring shuts it. Held open by a big hand, a teacup
//     set on the sill; then through it with a small body
//   2 the tray that water tilts: the weight has to come after I am on it.
//     A bowl that does not leak, set with a big body; then small, up the low
//     end, and the cord pulled from the middle
//
// This part is chapter 1, open to all in Sinchon, for ₩20,000 of game money (Yozi 2026-12-19). One to four play it
// at once, sharing one game and one clock; nothing needs two people (Yozi
// 2026-12-19: "not together, just at the same time"). The server's copy of
// these rules is supabase/159_escape_cheshire.sql: keep the two alike. Where
// the server has no such room yet (rules.local), it is played alone on this
// device. No keepsake yet.

// The table's measures, in the small body's metres (the room's own table is
// an eighth of it). x runs along the way, from the first table to the second.
export const SCALE = 8;
export const TRAY = { half: 7, width: 1.7, pivot: 1.5, tilt: 0.2, gap: 5, table: 16, depth: 12 };
// How full a bowl gets (1 = heavy enough to bring the far end down), and if it keeps it.
export const BOWLS = {
  cracked: { max: 0.5, leaks: true }, // (the water stops at the crack)
  cup: { max: 0.12 }, // (runs over at once)
  basket: { max: 0 }, // (straight through)
  brass: { max: 1 },
};
export const POUR = { secs: 4, fill: 0.3, leak: 0.16 };
export const angleOf = (w) => TRAY.tilt * (1 - 2 * w); // (> 0: the near end is down)
export const trayY = (x, angle) => TRAY.pivot + x * Math.tan(angle);
// The water a moment later. s = { bowl, w, open } (open: seconds the kettle still runs).
export function flow(s, dt) {
  const b = BOWLS[s.bowl] || { max: 0 };
  let { w, open } = s;
  if (open > 0) { w = Math.min(b.max, w + POUR.fill * dt); open = Math.max(0, open - dt); } else if (b.leaks) w = Math.max(0, w - POUR.leak * dt);
  return { ...s, w: Math.min(w, b.max), open };
}

export const PUZZLES = 3;
export const NEED = [0, 1, 3];
export const PROPS_FOR_DOOR = ['cup', 'saucer'];
const has = (done, k) => ((done >> k) & 1) === 1;
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// Nothing is drawn by lot here: the answers are in how the things behave.
export function makePuzzle() {
  return { ans: [null, null, null], reveal: ['chair', 'cup', 'brass'] };
}
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {};
  return { n, tidy: !!ex.tidy, prop: !!ex.prop, bowl: ex.bowl || 'cracked', full: !!ex.full, pulls: ex.pulls || 0 }; // (pulls: how often the cord was pulled, so a teammate's kettle runs too)
}
export const check = () => false; // (no number locks)

// Every move. g = { done, extra }.
export function act(p, g, what, arg = {}) {
  const { done } = g, ex = g.extra || {};
  const stage = { status: 'stage' };
  switch (what) {
    case 'tidy': // the chair pushed in, as the owner asked
      return { extra: { ...ex, tidy: true } };
    case 'climb': // the chair on its marks, and up on it
      if (!ready(done, 0) || !ex.tidy) return stage;
      return { right: true, set_done: 1 };
    case 'prop': // something set on the sill while the door is held open
      if (!ready(done, 1) || !PROPS_FOR_DOOR.includes(arg.thing)) return stage;
      return arg.thing === 'cup' ? { right: true, extra: { ...ex, prop: true } } : { wrong: true, right: false };
    case 'through':
      if (!ready(done, 1) || !ex.prop || !arg.small) return stage;
      return { right: true, set_done: 2 };
    case 'bowl': // another bowl set on the tray's arm (an empty one)
      if (!ready(done, 2) || !BOWLS[arg.id]) return stage;
      return { extra: { ...ex, bowl: arg.id, full: false } };
    case 'empty': // its water poured away
      if (!ready(done, 2)) return stage;
      return { extra: { ...ex, full: false } };
    case 'pull': // the cord: the kettle runs into whatever stands there
      if (!ready(done, 2)) return stage;
      return { extra: { ...ex, full: BOWLS[ex.bowl || 'cracked'].max === 1, pulls: (ex.pulls || 0) + 1 } };
    case 'cross': // off the far end, onto the second table
      if (!ready(done, 2) || !ex.full || !arg.small) return stage;
      return { right: true, set_done: 4 };
    default:
      return null;
  }
}

export const rules = { id: 'cheshire', puzzles: PUZZLES, need: NEED, locks: [], mins: 50, fee: 20000, local: true, hints: 6, fire: 2, art: { title: 'cheshire-title', end: 'cheshire-end' }, makePuzzle, cluesFor, check, act };
