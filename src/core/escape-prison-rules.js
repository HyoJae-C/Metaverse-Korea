// The Itaewon escape room (이태원 방탈출): 「강철교도소: 새벽 5시 점호」
// ("Steel Prison: the 5 a.m. roll call"). A made-up modern prison; nothing to
// do with any real one. I am the inmate of cell 304, put here for a night I
// did not do: the CCTV tape that shows it lies in the head guard's desk. At
// 05:00 the morning roll call finds the cell empty or finds me gone with the
// tape. Two roll calls come before it (04:25, 04:45): a guard looks through
// the bars, and the bed must not be empty.
//
// 45 minutes (the clock reads 04:15 → 05:00), one to four players, everyone
// sees the same. Nothing is timed in seconds: the guard's round follows the
// corridor's clock and its sheet, and the roll calls the game's clock.
//
// Places (core/escape-prison.js): cell 304, the old tunnel under it (crawled),
// the laundry, the workshop, the corridor and the guard room, the sewer (its
// last stretch crawled), the yard.
//
// Twelve steps (bit k of a game's `done`):
//   0 grind the spoon flat on the bed's concrete edge
//   1 lift the loose tile: the tally under the bed draws the toilet and N
//     prints from it; the tile N along the cracked row from the toilet
//   2 make up a sleeper in the bed as the rules board shows a sleeper lies
//     (head, shoes, blanket: a run's), for the roll calls
//   3 dig through the last of the old tunnel with the flat spoon (four goes)
//   4 three ways at the tunnel's fork, each with a pipe: the warm one
//     (steam) goes to the laundry
//   5 the laundry's rail of pressed guard shirts: wear the one of the guard
//     the roster has on leave today (nobody will meet him in the halls)
//   6 the broken washer's filter cap: behind it a bedsheet
//   7 carve the corridor key from pine, by the key pressed into the soap on
//     the workbench (five cut depths) → used, in hand, on the workshop's door
//   8 into the guard room while the round is on the stairs (its sheet: four
//     minutes a round, the first two in the corridor; the corridor's clock)
//     — and in a guard's shirt. Seen: three minutes off the clock
//   9 the key board: the drawer's key hangs under the day the head guard
//     rests (the roster) → the tape, the manhole's hook
//  10 the sewer's fork: the way the water runs out (the paper boat, the low
//     tide line)
//  11 over the wall, by the sheet rope with the workshop's grapple, on the
//     one stretch the searchlight never sweeps
// NEED says what each needs first.
//
// What is carried is the team's (extra.items): the spoon (then the flat
// spoon), the sheet, the grapple, the rope (the two tied), the wooden key,
// the tape. A thing in the bag does nothing until it is taken in hand.
//
// The server makes the answers and judges (supabase/200_escape_prison.sql,
// the same rules); this file is the offline game and the tests' copy.

export const PUZZLES = 12;
export const NEED = [0, 1, 0, 3, 8, 16, 16, 16, 128, 256, 512, 1024];
export const PIPES = ['steam', 'rust', 'cable'];
export const DAYS = 7;
export const GUARDS = ['KANG', 'MIN', 'SEO', 'YOON', 'HAN', 'BAEK', 'JO', 'NAM', 'OH', 'RYU'];
export const SIZES = ['90', '95', '100', '105'];
export const CUTS = 5, DEPTH = 4; // five cuts, each 0..3 deep
export const TILE_ROW = 2, TILE_N = 5; // the cracked row of the 5 × 5 floor, the toilet at its east end (column 4)
export const DIGS = 4;
export const ROUND = 4, IN_HALL = 2; // the guard's round, in minutes of the corridor's clock: the first two in the corridor
export const STRETCHES = 3;
// The searchlight on the wall at `t` seconds: { x: 0 (left end) to 1 (right
// end), on }. It runs over one lit stretch, goes out, and comes on over the
// next, never over `dark` (none yet: all three).
export const SWEEP_S = 3, SWEEP_GAP_S = 0.7;
export function searchlight(t, dark = null) {
  const lit = [0, 1, 2].filter((i) => i !== dark), turn = SWEEP_S + SWEEP_GAP_S;
  const at = ((t % (turn * lit.length)) + turn * lit.length) % (turn * lit.length);
  const k = Math.min(1, (at % turn) / SWEEP_S);
  return { x: (lit[Math.floor(at / turn)] + 0.15 + k * 0.7) / STRETCHES, on: at % turn < SWEEP_S };
}
export const MS = { wrong: 3000, seen: 180000, roll: 180000 };
export const DUMMY = { head: ['door', 'wall'], shoes: ['under', 'foot'], blanket: ['shoulder', 'chest'] };
// The roll calls, by the game's clock: minutes left when the guard looks in.
export const ROLL_CALLS = [35, 15];
export const ITEMS = ['spoon', 'flat', 'sheet', 'grapple', 'rope', 'wkey', 'tape'];

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const int = (rnd, n) => Math.floor(rnd() * n);
export const has = (done, k) => ((done >> k) & 1) === 1;
const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => Number(x) === Number(b[i]));

// The corridor's clock: the guard is in the corridor in the first two minutes of each four.
export const inHall = (now) => Math.floor(now / 60000) % ROUND < IN_HALL;
// What the corridor's clock shows (it runs on the prison's own night: 4 o'clock).
export const hallClock = (now) => [4, Math.floor(now / 60000) % 60];

export function makePuzzle(rnd = Math.random) {
  const steps = 1 + int(rnd, 4);
  const dummy = Object.fromEntries(Object.entries(DUMMY).map(([k, v]) => [k, v[int(rnd, 2)]]));
  const pipes = shuffle(PIPES, rnd);
  // The roster: six guards, each a rest day; today one more is on leave; one is the head guard.
  const names = shuffle(GUARDS, rnd).slice(0, 6);
  const today = int(rnd, DAYS);
  const rest = shuffle([0, 1, 2, 3, 4, 5, 6], rnd).slice(0, 6);
  const off = int(rnd, 6);
  let chief = int(rnd, 5);
  if (chief >= off) chief += 1;
  // (nobody rests today: the one on leave has the 휴가 stamp instead; six guards, six of seven days, so one day is free)
  const free = [0, 1, 2, 3, 4, 5, 6].find((d) => !rest.includes(d));
  if (rest.includes(today)) rest[rest.indexOf(today)] = free;
  // The rail of shirts: the same six in another order, each with a size tag.
  const rail = shuffle([0, 1, 2, 3, 4, 5], rnd);
  const sizes = rail.map(() => SIZES[int(rnd, SIZES.length)]);
  const cuts = Array.from({ length: CUTS }, () => int(rnd, DEPTH));
  if (cuts.every((c) => c === cuts[0])) cuts[2] = (cuts[0] + 1) % DEPTH;
  const out = int(rnd, 2), dark = int(rnd, STRETCHES);
  const at = TILE_ROW * TILE_N + (TILE_N - 1 - steps);
  return {
    steps, dummy, pipes, names, today, rest, off, chief, rail, sizes, cuts, out, dark,
    ans: [null, at, null, null, pipes.indexOf('steam'), rail.indexOf(off), null, null, null, rest[chief], out, dark],
    // (the third hint of each)
    reveal: [true, at, dummy, true, pipes.indexOf('steam'), rail.indexOf(off), true, cuts, 'stairs', rest[chief], out, dark],
  };
}

// What the team may see now: everyone the same (me and away are the frame's).
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {};
  const out = {
    n, items: ex.items || ['spoon'], calls: ex.calls || [], dressed: !!ex.dressed, dug: ex.dug || 0, door: !!ex.door,
    steps: p.steps, rules: p.dummy,
  };
  if (has(done, 3)) out.pipes = p.pipes;
  if (has(done, 4)) {
    out.roster = { names: p.names, today: p.today, rest: p.rest, off: p.off, chief: p.chief };
    out.rail = { names: p.rail.map((i) => p.names[i]), sizes: p.sizes };
    out.cuts = p.cuts;
  }
  if (has(done, 10)) out.dark = p.dark; // (from the yard the light's sweep is seen)
  if (has(done, 9)) out.out = p.out;
  return out;
}

export function check() { return false; } // (no number locks)

// Every move. g = { done, extra, me, n, now }.
export function act(p, g, what, arg = {}) {
  const { done, now } = g;
  const ex = g.extra || {};
  const items = ex.items || ['spoon'];
  const stage = { status: 'stage' };
  const wrong = (more = {}) => ({ wrong: true, right: false, lock_ms: MS.wrong, ...more });
  const holding = (it) => items.includes(it) && arg.hand === it;
  const swap = (gone, come) => [...items.filter((x) => !gone.includes(x)), ...come.filter((x) => !items.includes(x))];
  const win = (k, more = {}) => ({ right: true, set_done: 1 << k, ...more });
  switch (what) {
    case 'grind': // the spoon in hand, on the bed's edge
      if (!ready(done, 0) || !holding('spoon')) return stage;
      return win(0, { extra: { ...ex, items: swap(['spoon'], ['flat']) } });
    case 'tile': // the flat spoon in hand, into the grout round one tile
      if (!ready(done, 1) || !holding('flat') || !Number.isInteger(arg.at)) return stage;
      return arg.at === p.ans[1] ? win(1) : wrong();
    case 'dummy': {
      if (!ready(done, 2)) return stage;
      for (const k of Object.keys(DUMMY)) if (!DUMMY[k].includes(arg[k])) return stage;
      return Object.keys(DUMMY).every((k) => arg[k] === p.dummy[k]) ? win(2) : wrong();
    }
    case 'dig': { // the flat spoon in hand, at the tunnel's face
      if (!ready(done, 3) || !holding('flat')) return stage;
      const dug = (ex.dug || 0) + 1;
      return dug >= DIGS ? win(3, { extra: { ...ex, dug } }) : { extra: { ...ex, dug } };
    }
    case 'way': // the tunnel's fork
      if (!ready(done, 4) || !Number.isInteger(arg.i) || arg.i < 0 || arg.i > 2) return stage;
      return arg.i === p.ans[4] ? win(4) : wrong();
    case 'wear': // a shirt off the rail
      if (!ready(done, 5) || !Number.isInteger(arg.i) || arg.i < 0 || arg.i > 5) return stage;
      return arg.i === p.ans[5] ? win(5, { extra: { ...ex, dressed: true } }) : wrong();
    case 'cap': // the washer's filter cap
      if (!ready(done, 6)) return stage;
      return win(6, { extra: { ...ex, items: swap([], ['sheet']) } });
    case 'grapple': // off the workshop's tool wall
      if (!has(done, 4) || items.includes('grapple') || items.includes('rope')) return stage;
      return { extra: { ...ex, items: swap([], ['grapple']) } };
    case 'tie': // the sheet and the grapple, tied into a rope
      if (!items.includes('sheet') || !items.includes('grapple')) return stage;
      return { extra: { ...ex, items: swap(['sheet', 'grapple'], ['rope']) } };
    case 'carve': // five depths filed into the pine blank
      if (!ready(done, 7) || !Array.isArray(arg.cuts)) return stage;
      return same(arg.cuts, p.cuts) ? win(7, { extra: { ...ex, items: swap([], ['wkey']) } }) : wrong();
    case 'door': // the wooden key in hand, on the workshop's door
      if (!has(done, 7) || !holding('wkey')) return stage;
      return { extra: { ...ex, door: true } };
    case 'sneak': // the guard room's door, from the corridor
      if (!ready(done, 8) || !ex.door) return stage;
      if (inHall(now)) return { wrong: true, right: false, lock_ms: 5000, penalty_ms: MS.seen, seen: 'guard' };
      if (!ex.dressed) return { wrong: true, right: false, lock_ms: 5000, penalty_ms: MS.seen, seen: 'camera' };
      return win(8);
    case 'hookkey': // a key off the board, tried in the drawer
      if (!ready(done, 9) || !Number.isInteger(arg.i) || arg.i < 0 || arg.i >= DAYS) return stage;
      return arg.i === p.ans[9] ? win(9, { extra: { ...ex, items: swap([], ['tape']) } }) : wrong();
    case 'channel': // the sewer's fork
      if (!ready(done, 10) || (arg.i !== 0 && arg.i !== 1)) return stage;
      return arg.i === p.out ? win(10) : wrong();
    case 'climb': // the rope in hand, thrown at one stretch of the wall
      if (!ready(done, 11) || !holding('rope') || !items.includes('tape') || !Number.isInteger(arg.i) || arg.i < 0 || arg.i >= STRETCHES) return stage;
      return arg.i === p.dark ? win(11, { open: true }) : wrong({ penalty_ms: MS.seen, seen: 'light' });
    case 'rollcall': { // the game's clock says a guard looks in (any of the team's screens says it; once each)
      const k = Number(arg.n);
      const calls = ex.calls || [];
      if ((k !== 1 && k !== 2) || calls.includes(k)) return stage;
      const ok = has(done, 2) || arg.bed === true;
      return { extra: { ...ex, calls: [...calls, k] }, rollcall: ok ? 'ok' : 'empty', ...(ok ? {} : { penalty_ms: MS.roll }) };
    }
    default:
      return null;
  }
}

export const rules = {
  id: 'prison', puzzles: PUZZLES, need: NEED, locks: [], mins: 45, fee: 8000, hints: 6, fire: 4,
  makePuzzle, cluesFor, check, act,
};
