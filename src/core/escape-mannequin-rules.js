// The Dongdaemun escape room (동대문 방탈출): 「눈 떼지 마」 ("Don't Look
// Away"). 4:20 in the morning in a made-up clothes mall, the lights off.
// The mannequins stand still while anyone looks at them, and come one step
// nearer when nobody does. Twelve steps, one after another; 60 minutes, one
// to four players, everyone sees the same mall.
//
// The mall is its own picture over the game (game/escape-mannequin-stage.js):
// what is walked, looked at and moved there is worked out by the players'
// own browsers (one of them moves the mannequins for the team), and each
// step, once done, is told to the server with what it was done with. What
// can be checked, it checks (supabase/280_escape_mannequin.sql, the same
// rules); this file is the offline game and the tests' copy.
//
// Bit k of a game's `done`:
//   0 the shutter's four colours, small shirt to large   1 the hat box
//   2 through the inner shutter   3 the uniform, sewn   4 the store room's card
//   5 three dressed by their shadows   6 each at its own place   7 the show window
//   8 the staff room's locker, and out of it   9 the hand in the mirror, and on
//   10 the child to its mother   11 out into the morning

export const PUZZLES = 12;
export const NEED = Array.from({ length: PUZZLES }, (_, k) => (k ? 1 << (k - 1) : 0));
export const TRUE = ['guard', 'porter', 'sew'];
export const BOX_PICKS = [1, 2, 3, 5, 6, 7, 9, 10, 11]; // (the hat boxes it can be in, by number: not the row nearest the gate, nor the left column)
export const LOCKERS = 7, GHOSTS = 6;
// Who looks where in the staff room: [the chain of five from the red scarf, the locker the last one looks at].
// Every one of these gives each look one answer (tests/escape-mannequin.test.mjs).
export const CHAINS = [
  [[3, 6, 1, 0, 5, 2, 4], 3], [[3, 1, 4, 2, 5, 0, 6], 1], [[5, 0, 4, 2, 3, 1, 6], 5], [[4, 2, 0, 3, 5, 1, 6], 2], [[3, 2, 1, 0, 4, 6, 5], 4], [[4, 2, 1, 0, 3, 6, 5], 6],
  [[3, 5, 0, 4, 2, 1, 6], 2], [[4, 2, 0, 3, 6, 1, 5], 5], [[4, 2, 0, 3, 5, 1, 6], 3], [[2, 1, 0, 3, 6, 4, 5], 0], [[0, 3, 4, 2, 5, 1, 6], 0], [[5, 0, 4, 2, 6, 1, 3], 3],
  [[1, 0, 4, 2, 5, 3, 6], 0], [[1, 0, 4, 2, 5, 3, 6], 3], [[0, 4, 2, 6, 1, 3, 5], 6], [[1, 0, 4, 2, 6, 3, 5], 4], [[2, 3, 1, 0, 5, 6, 4], 2], [[0, 3, 6, 1, 4, 2, 5], 4],
  [[2, 3, 1, 0, 4, 6, 5], 6], [[1, 0, 4, 2, 5, 3, 6], 1], [[5, 0, 4, 2, 6, 1, 3], 2], [[2, 4, 1, 0, 3, 6, 5], 5], [[5, 0, 4, 2, 3, 1, 6], 6], [[0, 1, 4, 2, 6, 3, 5], 5],
];
// Everything done in a game, in its order: the twelve steps (k) and what is done between two of them (no k).
// id: the mall's own name for it; what, arg: the move that tells the server.
export const STEPS = [
  { id: 'torch', what: 'torch' },
  { id: 'open', what: 'colours', k: 0, arg: (p) => ({ order: [0, 1, 2, 3].map((n) => p.sizes.indexOf(n)) }) },
  { id: 'handle', what: 'box', k: 1, arg: (p) => ({ i: p.box }) },
  { id: 'fitted', what: 'fitted' },
  { id: 'through', what: 'through', k: 2 },
  { id: 'sewn', what: 'sewn', k: 3 },
  { id: 'key', what: 'key' },
  { id: 'got', what: 'store', k: 4 },
  { id: 'card', what: 'card' },
  { id: 'lamp', what: 'lamp' },
  { id: 'dressed', what: 'dress', k: 5, arg: (p) => ({ who: p.who }) },
  { id: 'lights', what: 'posts', k: 6 },
  { id: 'shown', what: 'window', k: 7, arg: (p) => ({ joints: [0, 1, 2].map((j) => level(p, p.gap, j)) }) },
  { id: 'fkey', what: 'fkey', arg: (p) => ({ i: CHAINS[p.chain][1] }) },
  { id: 'gaze', what: 'staff', k: 8 },
  { id: 'mkey', what: 'mkey', arg: (p) => ({ i: p.ghost }) },
  { id: 'ghost', what: 'mirror', k: 9 },
  { id: 'kid', what: 'child', k: 10 },
  { id: 'out', what: 'out', k: 11 },
];
// The step each of the things between belongs to: the next one with a number.
export const BETWEEN = Object.fromEntries(STEPS.flatMap((s, i) => (s.k == null ? [[s.what, STEPS.slice(i).find((x) => x.k != null).k]] : [])));
// How many of STEPS a game has behind it. (An operator's master key skips over what lies between.)
export function stepsDone(done, got = []) {
  for (let i = STEPS.length - 1; i >= 0; i--) if (STEPS[i].k != null ? has(done, STEPS[i].k) : got.includes(STEPS[i].what)) return i + 1;
  return 0;
}

const int = (rnd, n) => Math.floor(rnd() * n);
const shuffle = (a, rnd) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = int(rnd, i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; };
export const has = (done, k) => ((done >> k) & 1) === 1;
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];
// The show window: how joint j stands in the i-th of the five.
export const level = (p, i, j) => (p.dir[j] ? i : 4 - i);

export function makePuzzle(rnd = Math.random) {
  const sizes = shuffle([0, 1, 2, 3], rnd); // (how big each colour's shirt is, 0 the smallest)
  const box = BOX_PICKS[int(rnd, BOX_PICKS.length)];
  // who stands on which mark, and whose place in the corridor is how deep: the deepest is never in the middle
  const who = shuffle(TRUE, rnd), depth = shuffle(TRUE, rnd);
  if (who[1] === depth[2]) [who[0], who[1]] = [who[1], who[0]];
  const gap = 1 + int(rnd, 3), dir = [rnd() < 0.5, rnd() < 0.5, rnd() < 0.5];
  if (dir[0] === dir[1] && dir[1] === dir[2]) dir[1] = !dir[1];
  const chain = int(rnd, CHAINS.length), ghost = int(rnd, GHOSTS), seed = 1 + int(rnd, 1e6);
  const order = [0, 1, 2, 3].map((n) => sizes.indexOf(n)), joints = [0, 1, 2].map((j) => (dir[j] ? gap : 4 - gap));
  const ans = [order, box, null, null, null, who, null, joints, CHAINS[chain][1], ghost, null, null];
  return { sizes, box, who, depth, gap, dir, chain, ghost, seed, ans, reveal: ans };
}

// What the team may see: the whole mall is drawn from it (every answer stands in it, to be seen by who looks).
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const { sizes, box, who, depth, gap, dir, chain, ghost, seed } = p;
  return { n, sizes, box, who, depth, gap, dir, chain, ghost, seed, got: extra?.got || [] };
}

export function check() { return false; } // (no number locks)

const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

// Every move. Told twice (by two of a team, or after a lost answer), the second changes nothing.
export function act(p, { done, extra }, what, arg = {}) {
  const got = extra?.got || [], stage = { status: 'stage' }, wrong = { wrong: true, right: false };
  const win = (k, right = true) => (has(done, k) ? {} : !ready(done, k) ? stage : right ? { right: true, set_done: 1 << k } : wrong);
  if (Object.hasOwn(BETWEEN, what)) {
    const k = BETWEEN[what];
    if (got.includes(what) || has(done, k)) return {};
    if (!ready(done, k) || (what === 'lamp' && !got.includes('card'))) return stage;
    if (what === 'fkey' && arg.i !== p.ans[8]) return wrong;
    if (what === 'mkey' && arg.i !== p.ghost) return wrong;
    return { extra: { ...extra, got: [...got, what] } };
  }
  const after = (k, it) => (has(done, k) || got.includes(it) ? win(k) : stage);
  switch (what) {
    case 'colours': return win(0, same(arg.order, p.ans[0]));
    case 'box': return win(1, arg.i === p.box);
    case 'through': return after(2, 'fitted');
    case 'sewn': return win(3);
    case 'store': return after(4, 'key');
    case 'dress': return has(done, 5) || got.includes('lamp') ? win(5, same(arg.who, p.who)) : stage;
    case 'posts': return win(6);
    case 'window': return win(7, same(arg.joints, p.ans[7]));
    case 'staff': return after(8, 'fkey');
    case 'mirror': return after(9, 'mkey');
    case 'child': return win(10);
    case 'out': return win(11);
    default: return null;
  }
}

export const rules = { id: 'mannequin', puzzles: PUZZLES, need: NEED, locks: [], mins: 60, fee: 8000, hints: 6, fire: 4, makePuzzle, cluesFor, check, act };
