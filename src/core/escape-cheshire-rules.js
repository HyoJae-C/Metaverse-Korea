// 「웃음이 남은 자리」 (The Place a Smile Was Left): the tea
// house and the tilting tray, the tea that never ends and the Queen's garden,
// the court, and the last window. A cat that comes and goes leaves its smile
// where it touched something to change the way. The way closes again behind
// it; the player makes the same way with their own body and props it open
// with a thing, and the smile goes out.
//
// Sixteen steps (bit k of a game's `done`):
//   0 the chair: the owner asks for it to be pushed in; it was the cat's step
//     to the cabinet. Back on its four marks in the dust, and up
//   1 the little door: a spring shuts it. Held open by a big hand, a teacup
//     set on the sill; then through it with a small body
//   2 the tray that water tilts: the weight has to come after I am on it.
//     A bowl that does not leak, set with a big body; then small, up the low
//     end, and the cord pulled from the middle
//   3 the moving seats, 4 the painted peonies, 5 the mushroom: chapter 2, in
//     escape-cheshire-garden.js
//   6 to 15: chapters 3 and 4, in escape-cheshire-court.js
//
// All chapters are one room with one fee (Yozi 2026-12-19). Open to all in Sinchon, for ₩20,000 of game money (Yozi 2026-12-19). One to four play it
// at once, sharing one game and one clock; nothing needs two people (Yozi
// 2026-12-19: "not together, just at the same time"). The server's copy of
// these rules is supabase/160_escape_cheshire_chapters.sql: keep the two alike. Where
// the server has no such room yet (rules.local), it is played alone on this
// device. No keepsake yet.

import { SEATS, TREES, SHOVE_MS, LEAVES, seatsAtFirst, ring, takeCup, putCup, drawWhite } from './escape-cheshire-garden.js';
import { BOARD, DIRS, roll, SPOTS, THINGS, noShade, setShade, isCat, STEPS, drawDance, mirror, FALLEN, ACCUSED, FUSS_MS, RULERS, RULE, validStair, tooHigh, TICKS, drawWatch, trueTime, DRAWERS, SMILES, UNDER } from './escape-cheshire-court.js';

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

export const PUZZLES = 16;
export const NEED = [0, 1, 3, 7, 15, 31, 63, 127, 255, 511, 1023, 2047, 4095, 8191, 16383, 32767]; // (one after another)
export const PROPS_FOR_DOOR = ['cup', 'saucer'];
const has = (done, k) => ((done >> k) & 1) === 1;
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// Drawn by lot: the white peony, the turtle's dance, the rabbit's watch. The
// other answers are in how the things behave.
export function makePuzzle(rnd = Math.random) {
  return { ans: Array(PUZZLES).fill(null), reveal: ['chair', 'cup', 'brass', 'seat', 'peony', 'mushroom', 'hedgehog', 'shadow', 'dance', 'nobody', 'bean', 'stair', 'clock', 'drawers', 'tin', 'seat'], white: drawWhite(rnd), dance: drawDance(rnd), watch: drawWatch(rnd) };
}
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {}, wet = ex.wet || [];
  return { n, tidy: !!ex.tidy, prop: !!ex.prop, bowl: ex.bowl || 'cracked', full: !!ex.full, pulls: ex.pulls || 0, tea: ex.tea || seatsAtFirst(), wet, white: has(done, 4) || wet.includes(p.white) ? p.white : null,
    ball: ex.ball || BOARD.start, shade: ex.shade || noShade(), dance: has(done, 7) ? p.dance : null, found: ex.found || [], watch: has(done, 11) ? p.watch : null, chair: !!ex.chair, served: !!ex.served }; // (pulls: how often the cord was pulled, so a teammate's kettle runs too; white: once it has been washed)
}
const within = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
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
    case 'ring': { // the gong: all move one place on, and the screen folds by a leaf, or is leaned shut
      if (!ready(done, 3)) return stage;
      const tea = ring(ex.tea || seatsAtFirst());
      return tea.leaf >= LEAVES ? { right: true, set_done: 8, extra: { ...ex, tea } } : { extra: { ...ex, tea } };
    }
    case 'cup': case 'putcup': { // a cup taken from an empty place, or put back
      if (!ready(done, 3) || !within(arg.seat, SEATS)) return stage;
      const tea = (what === 'cup' ? takeCup : putCup)(ex.tea || seatsAtFirst(), arg.seat);
      return tea ? { extra: { ...ex, tea } } : stage;
    }
    case 'wash': // water poured over a peony
      if (!ready(done, 4) || !within(arg.tree, TREES)) return stage;
      return { extra: { ...ex, wet: [...(ex.wet || []).filter((i) => i !== arg.tree), arg.tree].sort() } };
    case 'shove': // a peony pushed: only the one planted last night gives
      if (!ready(done, 4) || !within(arg.tree, TREES)) return stage;
      return arg.tree === p.white ? { right: true, set_done: 16 } : { wrong: true, right: false, penalty_ms: SHOVE_MS };
    case 'gate': // in at the hole, small, from the top of the wall
      if (!ready(done, 5) || !arg.small || !arg.wall) return stage;
      return { right: true, set_done: 32 };
    case 'strike': { // the hedgehog, struck: it rolls till something stops it
      if (!ready(done, 6) || !Object.hasOwn(DIRS, arg.dir ?? '')) return stage;
      const ball = roll(ex.ball || BOARD.start, arg.dir);
      return ball ? { extra: { ...ex, ball } } : { right: true, set_done: 64 };
    }
    case 'call': // called back to where it began
      if (!ready(done, 6)) return stage;
      return { extra: { ...ex, ball: BOARD.start } };
    case 'shade': { // a thing set before the lamp, or taken away (null)
      if (!ready(done, 7) || !SPOTS.includes(arg.spot) || !(arg.thing === null || THINGS.includes(arg.thing))) return stage;
      const shade = setShade(ex.shade || noShade(), arg.spot, arg.thing);
      return isCat(shade) ? { right: true, set_done: 128, extra: { ...ex, shade } } : { extra: { ...ex, shade } };
    }
    case 'dance': // my five steps
      if (!ready(done, 8) || !Array.isArray(arg.steps) || arg.steps.length !== STEPS) return stage;
      return arg.steps.every((d, i) => d === mirror(p.dance[i])) ? { right: true, set_done: 256 } : { wrong: true, right: false };
    case 'find': // one of the yakgwa under the cloth
      if (!ready(done, 9) || !arg.small || !within(arg.i, FALLEN)) return stage;
      return { extra: { ...ex, found: [...(ex.found || []).filter((i) => i !== arg.i), arg.i].sort() } };
    case 'verdict': // who took them: nobody, once they are all there to show
      if (!ready(done, 9) || !ACCUSED.includes(arg.who)) return stage;
      return arg.who === 'nobody' && (ex.found || []).length === FALLEN ? { right: true, set_done: 512 } : { wrong: true, right: false, penalty_ms: FUSS_MS };
    case 'measure': // the King measures me with what I hand him
      if (!ready(done, 10) || !Object.hasOwn(RULERS, arg.by ?? '')) return stage;
      return RULERS[arg.by] > RULE ? { right: true, set_done: 1024 } : { wrong: true, right: false };
    case 'stair': // five cards set up, and climbed
      if (!ready(done, 11) || !validStair(arg.cards)) return stage;
      return tooHigh(arg.cards) < 0 ? { right: true, set_done: 2048 } : { wrong: true, right: false };
    case 'clock': // the wall clock set (in steps of five minutes from twelve)
      if (!ready(done, 12) || !within(arg.t, TICKS)) return stage;
      return arg.t === trueTime(p.watch) ? { right: true, set_done: 4096 } : { wrong: true, right: false };
    case 'drawers': // five pulled out, one after another
      if (!ready(done, 13) || !Array.isArray(arg.order) || arg.order.length !== SMILES.length || !arg.order.every((x) => DRAWERS.includes(x))) return stage;
      return arg.order.every((x, i) => x === SMILES[i]) ? { right: true, set_done: 8192 } : { wrong: true, right: false };
    case 'sash': // something under the window while it is held up
      if (!ready(done, 14) || !Object.hasOwn(UNDER, arg.thing ?? '')) return stage;
      return UNDER[arg.thing] === 'sound' ? { right: true, set_done: 16384 } : { wrong: true, right: false };
    case 'pullout': case 'serve': { // the chair drawn out for the cat; a cup set at that place
      if (!ready(done, 15)) return stage;
      const next = { ...ex, [what === 'serve' ? 'served' : 'chair']: true };
      return next.served && next.chair ? { right: true, set_done: 32768, extra: next } : { extra: next };
    }
    default:
      return null;
  }
}

export const rules = { id: 'cheshire', puzzles: PUZZLES, need: NEED, locks: [], mins: 70, fee: 20000, local: true, hints: 8, fire: 4, art: { title: 'cheshire-title', end: 'cheshire-end' }, makePuzzle, cluesFor, check, act };
