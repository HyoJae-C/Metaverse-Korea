// The Myeongdong escape room (명동 방탈출): 「범인은 나」 ("I Am the Culprit").
// 10:25 in room 1107 of a made-up hotel. The news shows my own face: someone
// in my clothes, my hair and my face took the golden turtle from the lobby
// last night, while I slept. The police come up at 11:00. A recorder hidden
// in the room plays back whoever moved there, as a see-through figure
// walking the real room (game/escape-double-ghost.js).
//
// 35 minutes, one or two players (Yozi 2027-01-01), everyone sees the same. Nothing is timed
// in seconds: a recording can always be stopped and turned back.
//
// Eight steps (bit k of a game's `done`):
//   0 the note's eye: curtains drawn, light off, and the recorder's red dot
//     shows where it hides (one of three things)
//   1 the chair, the lamp and the wardrobe back to where last night's me
//     used them → the way behind the wardrobe
//   2 three towels moved about at night: the one with the card key in it
//     → the card, used in hand, on the reader of that way
//   3 a photo on the thief's board, taken in my room: stand where it was
//     taken from → the hidden camera's memory → into the recorder
//   4 the real me and the thief practising, one over the other: stop where
//     the two part (the hand)
//   5 four trips with a heavy bag: the place it was left at → the turtle
//   6 a guard looks in through the door: a recording of me, inside what he
//     sees, in the dark, while I am next door
//   7 the lobby: eight guests, one with both of the thief's habits
//
// The server makes the answers and judges (supabase/270_escape_double.sql,
// the same rules); this file is the offline game and the tests' copy.

export const PUZZLES = 8;
export const NEED = [0, 1, 2, 4, 8, 8, 48, 64];
export const SPOTS = ['clock', 'plant', 'minibar'];
export const PIECES = ['chair', 'lamp', 'wardrobe'];
export const SLOTS = { chair: 4, lamp: 4, wardrobe: 3 }; // (slot 0: as found this morning; the places: core/escape-double.js)
export const TOWELS = 3, SWAPS = 5, VIEWS = 5, HIDES = 4, GUESTS = 8;
export const ACT_KINDS = ['reach', 'reach', 'reach', 'bow', 'stretch', 'look'];
export const ACT_S = 4; // each act of the practice recording, in seconds
export const MS = { wrong: 3000, guess: 8000, accuse: 120000 };
export const ITEMS = ['recorder', 'card', 'photo', 'memory', 'turtle'];
// What the guard sees through the door of 1107: a wedge from the door inward.
export const SIGHT = { x: -2.5, z: 4, slope: 0.3, far: -3.6 };
export const inSight = (x, z) => z <= SIGHT.z && z >= SIGHT.far && Math.abs(x - SIGHT.x) <= SIGHT.slope * (SIGHT.z - z);
export const REC = { n: 40, step: 0.25, min: 30, share: 0.8 }; // ten seconds of me

const int = (rnd, n) => Math.floor(rnd() * n);
const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) { const j = int(rnd, i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
};
export const has = (done, k) => ((done >> k) & 1) === 1;
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// Where the towel that began at `at` ends after the swaps.
export const follow = (at, swaps) => swaps.reduce((p, [a, b]) => (p === a ? b : p === b ? a : p), at);

export function makePuzzle(rnd = Math.random) {
  const was = Object.fromEntries(PIECES.map((k) => [k, 1 + int(rnd, SLOTS[k] - 1)]));
  // (never the same pair twice running: that would undo itself; the card's towel moves at once)
  const card = int(rnd, TOWELS), swaps = [];
  let out = (card + 1 + int(rnd, 2)) % 3; // (the towel left alone)
  for (let i = 0; i < SWAPS; i++) {
    swaps.push([0, 1, 2].filter((x) => x !== out));
    out = (out + 1 + int(rnd, 2)) % 3;
  }
  const acts = shuffle(ACT_KINDS, rnd);
  const reaches = acts.flatMap((a, i) => (a === 'reach' ? [i] : []));
  const slip = reaches[int(rnd, 3)];
  const tour = shuffle([0, 1, 2, 3], rnd), hide = int(rnd, HIDES);
  // three left-handed, three who crack their neck, one of them both
  const order = shuffle([0, 1, 2, 3, 4, 5, 6, 7], rnd), thief = order[0];
  const guests = Array.from({ length: GUESTS }, (_, i) => ({ left: order.indexOf(i) < 3, neck: [0, 3, 4].includes(order.indexOf(i)) }));
  const spot = SPOTS[int(rnd, 3)], view = int(rnd, VIEWS), towel = follow(card, swaps);
  return {
    spot, was, card, swaps, view, acts, slip, tour, hide, guests, thief,
    ans: [spot, null, towel, view, slip, hide, null, thief],
    reveal: [spot, was, towel, view, slip, hide, 'dark', thief],
  };
}

const START = { chair: 0, lamp: 0, wardrobe: 0 };

// What the team may see now: everyone the same.
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {}, curtain = !!ex.curtain, light = ex.light !== false;
  const out = { n, items: ex.items || [], at: ex.at || START, curtain, light, door: !!ex.door, mem: !!ex.mem, rec: ex.rec || null };
  if (has(done, 0) || (curtain && !light)) out.spot = p.spot; // (the red dot)
  if (has(done, 0)) out.was = p.was;
  if (has(done, 1)) out.towels = { card: p.card, swaps: p.swaps };
  if (ex.door) out.view = p.view;
  if (ex.mem) { out.acts = p.acts; out.slip = p.slip; out.tour = p.tour; out.hide = p.hide; }
  if (has(done, 6)) out.guests = p.guests;
  return out;
}

export function check() { return false; } // (no number locks)

// Every move. g = { done, extra, me, n, now }.
export function act(p, g, what, arg = {}) {
  const { done } = g, ex = g.extra || {}, items = ex.items || [];
  const stage = { status: 'stage' };
  const wrong = (more = {}) => ({ wrong: true, right: false, lock_ms: MS.wrong, ...more });
  const holding = (it) => items.includes(it) && arg.hand === it;
  const swap = (gone, come) => [...items.filter((x) => !gone.includes(x)), ...come.filter((x) => !items.includes(x))];
  const win = (k, more = {}) => ({ right: true, set_done: 1 << k, ...more });
  const dark = !!ex.curtain && ex.light === false;
  const pick = (n) => Number.isInteger(arg.i) && arg.i >= 0 && arg.i < n;
  switch (what) {
    case 'curtain': return { extra: { ...ex, curtain: arg.on === true } }; // (on: drawn)
    case 'light': return { extra: { ...ex, light: arg.on === true } };
    case 'find': // the red dot in the dark
      if (!ready(done, 0) || !dark || !SPOTS.includes(arg.id)) return stage;
      return arg.id === p.spot ? win(0, { extra: { ...ex, items: swap([], ['recorder']) } }) : wrong();
    case 'push': { // one piece of furniture to one of its places
      if (!ready(done, 1) || !PIECES.includes(arg.piece) || !Number.isInteger(arg.to) || arg.to < 0 || arg.to >= SLOTS[arg.piece]) return stage;
      const at = { ...START, ...ex.at, [arg.piece]: arg.to }, extra = { ...ex, at };
      return PIECES.every((k) => at[k] === p.was[k]) ? win(1, { extra }) : { extra };
    }
    case 'towel': // unfold one
      if (!ready(done, 2) || !pick(TOWELS)) return stage;
      return arg.i === p.ans[2] ? win(2, { extra: { ...ex, items: swap([], ['card']) } }) : wrong({ lock_ms: MS.guess });
    case 'door': // the card in hand, on the reader
      if (!has(done, 2) || ex.door || !holding('card')) return stage;
      return { extra: { ...ex, door: true, items: swap(['card'], []) } };
    case 'take': // the photo of my own room, off the board
      if (!ready(done, 3) || !ex.door || items.includes('photo')) return stage;
      return { extra: { ...ex, items: swap([], ['photo']) } };
    case 'match': // the photo in hand, standing at one of the places
      if (!ready(done, 3) || !holding('photo') || !pick(VIEWS)) return stage;
      return arg.i === p.view ? win(3, { extra: { ...ex, items: swap(['photo'], ['memory']) } }) : wrong();
    case 'load': // the memory into the recorder
      if (!items.includes('memory')) return stage;
      return { extra: { ...ex, mem: true, items: swap(['memory'], []) } };
    case 'shot': // the two recordings, stopped at one moment
      if (!ready(done, 4) || !ex.mem || typeof arg.t !== 'number' || !(arg.t >= 0 && arg.t < ACT_KINDS.length * ACT_S)) return stage;
      return Math.floor(arg.t / ACT_S) === p.slip ? win(4) : wrong();
    case 'search':
      if (!ready(done, 5) || !ex.mem || !pick(HIDES)) return stage;
      return arg.i === p.hide ? win(5, { extra: { ...ex, items: swap([], ['turtle']) } }) : wrong({ lock_ms: MS.guess });
    case 'record': { // me, ten seconds, as I stood and walked
      if (!ready(done, 6) || !Array.isArray(arg.pts) || arg.pts.length < REC.min || arg.pts.length > REC.n) return stage;
      if (!arg.pts.every((q) => Array.isArray(q) && q.length === 2 && q.every((v) => typeof v === 'number' && Math.abs(v) < 30))) return stage;
      return { extra: { ...ex, rec: arg.pts } };
    }
    case 'hide': { // next door, holding my breath: the guard looks in
      if (!ready(done, 6) || arg.room !== 'other') return stage;
      if (!ex.rec) return wrong({ seen: 'nobody' });
      if (ex.rec.filter(([x, z]) => inSight(x, z)).length < ex.rec.length * REC.share) return wrong({ seen: 'empty' });
      return dark ? win(6) : wrong({ seen: 'bright' });
    }
    case 'accuse':
      if (!ready(done, 7) || !pick(GUESTS)) return stage;
      return arg.i === p.thief ? win(7, { open: true }) : wrong({ penalty_ms: MS.accuse });
    default: return null;
  }
}

export const rules = {
  id: 'double', puzzles: PUZZLES, need: NEED, locks: [], mins: 35, fee: 8000, hints: 6, fire: 4, maxTeam: 2,
  makePuzzle, cluesFor, check, act,
};
