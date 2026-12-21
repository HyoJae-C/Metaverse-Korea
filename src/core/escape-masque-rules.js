// The Jamsil escape room (잠실 방탈출): 「자정의 가면무도회」 ("The Midnight
// Masquerade"). A made-up hotel, the Modu Grand; nothing to do with any real
// one. 23:15: a guest with no name on the list has come to the ball, and at
// the stroke of twelve the great chandelier is to come down on the floor.
// Find who it is among ten masked guests, make the chandelier fast, and hand
// them to the guard before midnight.
//
// 45 minutes (the ballroom's clock reads 23:15 → 00:00), one to four players,
// everyone sees the same. Nothing is timed in seconds. From 23:45 the guests
// trade masks after each song (every three minutes): the balcony's opera
// glasses see each trade.
//
// Places (core/escape-masque.js): the cloakroom, the ballroom and its VIP
// balcony, the kitchen, the chandelier's machine room. The doormen let you by
// as what you wear or carry says you are: a silver mask (a guest) into the
// ballroom, the gold one (a VIP) up to the balcony, a waiter's tray of the
// balcony's order into the kitchen.
//
// Twelve steps (bit k of a game's `done`):
//   0 the coat whose tag bears the invitation's seal: in its pocket the silver
//     mask, the dance card and a torn plume (the first sign)
//   1 in the silver mask, the waltz chart's silver steps walked on the floor's
//     tiles, one to six → the gold mask
//   2 the tray loaded with as many glasses as the balcony's order slip asks,
//     held → the kitchen's head waiter lets you in
//   3 the cake cut where the fan said (the lady on the balcony across, seen
//     through the opera glasses; the fan picture: tier, then slice) → the
//     machine room's key, and a glass with lipstick (the second sign)
//   4 the key in hand on the machine room's door
//   5 three gears on their axles by their teeth (the plates say how many), and
//     the crank turned → a glove caught in it (the third sign)
//   6 the rope wound round the cleat as many times as the knot chart shows →
//     the chandelier fast
//   7 the glitter on the balcony's floor, where someone stood (the fourth
//     sign: the shoe), and where the prints lead
//   8 under the round table the prints lead to: a brooch pin (the fifth sign)
//   9 one sign is a plant: its wax is not the invitation's
//  10 the dance card: the one guest all the true signs fit
//  11 the card in hand, to the guard: which dancer is that guest now, after
//     the masks have traded (a wrong name: three minutes off the clock)
// NEED says what each needs first.
//
// What is carried is the team's (extra.items). A thing in the bag does
// nothing until it is taken in hand; a mask is worn from the bag.
//
// The server makes the answers and judges (supabase/210_escape_masque.sql,
// the same rules); this file is the offline game and the tests' copy.

export const PUZZLES = 12;
export const NEED = [0, 1, 1, 6, 8, 16, 32, 1, 128, 425, 512, 1088];
export const SEALS = ['rose', 'crown', 'swan', 'star', 'key', 'moon', 'harp', 'leaf', 'sun'];
export const COATS = 9; // three racks of three
export const FEATHERS = ['red', 'blue', 'green', 'purple', 'white'];
export const MASKS = ['silver', 'gold'];
export const GUESTS = 10;
// What a guest is known by, and the step that finds each sign.
export const ATTRS = { feather: FEATHERS, glass: ['champagne', 'water'], glove: ['white', 'black'], shoe: ['heel', 'flat'], brooch: ['star', 'moon'] };
export const SIGNS = [['feather', 0], ['glass', 3], ['glove', 5], ['shoe', 7], ['brooch', 8]];
export const N = 5; // the dance floor: N × N tiles; cell = row * N + col, row 0 the north
export const STEPS = 6;
export const TIERS = 3, SLICES = 8, POSES = 6;
export const TEETH = [10, 12, 16]; // the three gears
export const TABLES = 3;
export const SWAP_AT = [30, 33, 36, 39, 42]; // minutes into the game: a trade after each song from 23:45
export const START_MIN = 15; // the clock: 23:15 at the start
export const MS = { wrong: 3000, accuse: 180000 };
export const ITEMS = ['invite', 'silver', 'card', 'gold', 'tray', 'knife', 'key', 'g0', 'g1', 'g2'];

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
const nbrs = (c) => [c - N, c + N, c % N ? c - 1 : -1, c % N < N - 1 ? c + 1 : -1].filter((x) => x >= 0 && x < N * N);

// The guests' looks now, after the trades by this minute of the game.
export function looksAt(looks, swaps, minute) {
  const out = looks.map((l) => ({ ...l }));
  SWAP_AT.forEach((m, i) => { if (minute >= m && swaps[i]) { const [a, b] = swaps[i]; [out[a], out[b]] = [out[b], out[a]]; } });
  return out;
}
export const tradesBy = (minute) => SWAP_AT.filter((m) => minute >= m).length;

// A walk of six tiles, each beside the last, none twice.
function waltzPath(rnd) {
  for (;;) {
    const path = [N * (N - 1) + int(rnd, N)]; // (it starts on the south row, by the door)
    while (path.length < STEPS) {
      const next = nbrs(path[path.length - 1]).filter((c) => !path.includes(c));
      if (!next.length) break;
      path.push(next[int(rnd, next.length)]);
    }
    if (path.length === STEPS) return path;
  }
}

export function makePuzzle(rnd = Math.random) {
  const seal = SEALS[int(rnd, SEALS.length)];
  const tags = shuffle(SEALS, rnd);
  const waltz = waltzPath(rnd);
  const partner = waltz.map((c) => { const o = nbrs(c).filter((x) => !waltz.includes(x)); return o.length ? o[int(rnd, o.length)] : c; });
  const served = 1 + int(rnd, 4);
  const fans = [int(rnd, TIERS), int(rnd, POSES)];
  const axles = shuffle([0, 1, 2], rnd);
  const wraps = 2 + int(rnd, 4);
  const table = int(rnd, TABLES);
  // The ten: each a mask and a plume of their own, and four more things.
  const looks = shuffle(MASKS.flatMap((mask) => FEATHERS.map((feather) => ({ mask, feather }))), rnd);
  const guests = looks.map((l) => ({ ...l, glass: ATTRS.glass[int(rnd, 2)], glove: ATTRS.glove[int(rnd, 2)], shoe: ATTRS.shoe[int(rnd, 2)], brooch: ATTRS.brooch[int(rnd, 2)] }));
  const c = int(rnd, GUESTS);
  const fake = SIGNS[1 + int(rnd, 4)][0]; // (never the plume: it is the first)
  // The one who shares the plume must differ in a true sign, or the true signs fit two.
  const twin = guests.findIndex((g, i) => i !== c && g.feather === guests[c].feather);
  const real = ['glass', 'glove', 'shoe', 'brooch'].filter((a) => a !== fake);
  if (real.every((a) => guests[twin][a] === guests[c][a])) {
    const a = real[int(rnd, 3)];
    guests[twin][a] = ATTRS[a].find((v) => v !== guests[c][a]);
  }
  const signs = SIGNS.map(([a]) => ({ attr: a, val: a === fake ? ATTRS[a].find((v) => v !== guests[c][a]) : guests[c][a], wax: a === fake ? 'black' : 'red' }));
  const swaps = SWAP_AT.map(() => { const a = int(rnd, GUESTS); let b = int(rnd, GUESTS - 1); if (b >= a) b += 1; return [a, b]; });
  const coat = tags.indexOf(seal);
  return {
    seal, tags, waltz, partner, served, fans, axles, wraps, table, guests, c, fake, signs, swaps,
    ans: [coat, null, served, null, null, null, wraps, null, table, null, c, c],
    // (the third hint of each)
    reveal: [coat, waltz, served, fans, true, axles, wraps, true, table, fake, c, c],
  };
}

// What the team may see now: everyone the same (me and away are the frame's).
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {};
  const out = {
    n, items: ex.items || ['invite'], mask: ex.mask || null, staff: !!ex.staff, st: ex.st || 0, placed: ex.placed || [null, null, null],
    seal: p.seal, tags: p.tags, waltz: p.waltz, partner: p.partner, served: p.served,
    looks: p.guests.map((g) => ({ mask: g.mask, feather: g.feather })), swaps: p.swaps,
    found: SIGNS.filter(([, k]) => has(done, k)).map(([a]) => p.signs.find((s) => s.attr === a)),
  };
  if (has(done, 0)) out.guests = p.guests;
  if (has(done, 1) || ex.mask === 'gold') out.fans = p.fans;
  if (has(done, 4)) { out.axles = p.axles; out.wraps = p.wraps; }
  if (has(done, 7)) out.table = p.table;
  return out;
}

export function check() { return false; } // (no number locks)

// Every move. g = { done, extra, me, n, now }.
export function act(p, g, what, arg = {}) {
  const { done } = g;
  const ex = g.extra || {};
  const items = ex.items || ['invite'];
  const stage = { status: 'stage' };
  const wrong = (more = {}) => ({ wrong: true, right: false, lock_ms: MS.wrong, ...more });
  const holding = (it) => items.includes(it) && arg.hand === it;
  const swap = (gone, come) => [...items.filter((x) => !gone.includes(x)), ...come.filter((x) => !items.includes(x))];
  const win = (k, more = {}) => ({ right: true, set_done: 1 << k, ...more });
  const idx = (v, n) => (Number.isInteger(v) && v >= 0 && v < n ? v : null);
  switch (what) {
    case 'pocket': { // a coat's pocket, turned out
      const i = idx(arg.i, COATS);
      if (!ready(done, 0) || i == null) return stage;
      return i === p.ans[0] ? win(0, { extra: { ...ex, items: swap([], ['silver', 'card']) } }) : wrong();
    }
    case 'wear': // a mask from the bag, on the face (the other one off)
      if (!MASKS.includes(arg.kind) || !items.includes(arg.kind)) return stage;
      return { extra: { ...ex, mask: arg.kind } };
    case 'step': { // a tile of the dance floor stepped on, in the silver mask
      const cell = idx(arg.cell, N * N), st = ex.st || 0;
      if (!ready(done, 1) || cell == null || ex.mask !== 'silver' || !p.waltz.includes(cell)) return stage;
      if (cell === p.waltz[st]) return st + 1 >= STEPS ? win(1, { extra: { ...ex, st: STEPS, items: swap([], ['gold']) } }) : { extra: { ...ex, st: st + 1 } };
      if (st && cell === p.waltz[st - 1]) return stage; // (still on the last one)
      return st ? { extra: { ...ex, st: 0 }, missed: true } : stage;
    }
    case 'take': { // a thing picked up: the tray, the cake knife, a gear
      const can = { tray: !!ex.mask, knife: !!ex.staff, g0: !!ex.staff, g1: ex.mask === 'gold', g2: !!ex.mask }[arg.what];
      const placed = ex.placed || [];
      if (!can || items.includes(arg.what) || placed.includes(arg.what) || (arg.what === 'tray' && ex.staff)) return stage;
      return { extra: { ...ex, items: swap([], [arg.what]) } };
    }
    case 'serve': { // the tray in hand, glasses on it from the tower
      const n = idx(arg.n, 7);
      if (!ready(done, 2) || !holding('tray') || n == null) return stage;
      return n === p.served ? win(2, { extra: { ...ex, staff: true, items: swap(['tray'], []) } }) : wrong();
    }
    case 'cut': { // the knife in hand, at the cake
      const tier = idx(arg.tier, TIERS), slice = idx(arg.slice, SLICES);
      if (!ready(done, 3) || !holding('knife') || tier == null || slice == null) return stage;
      return tier === p.fans[0] && slice === p.fans[1] ? win(3, { extra: { ...ex, items: swap(['knife'], ['key']) } }) : wrong();
    }
    case 'unlock': // the key in hand, on the machine room's door
      if (!ready(done, 4) || !holding('key')) return stage;
      return win(4, { extra: { ...ex, items: swap(['key'], []) } });
    case 'place': { // a gear in hand, on an axle (one already there comes back to the bag)
      const at = idx(arg.at, 3);
      if (!ready(done, 5) || at == null || !['g0', 'g1', 'g2'].includes(arg.hand) || !holding(arg.hand)) return stage;
      const placed = [...(ex.placed || [null, null, null])], back = placed[at];
      placed[at] = arg.hand;
      return { extra: { ...ex, placed, items: swap([arg.hand], back ? [back] : []) } };
    }
    case 'crank': { // the crank turned: the gears must mesh
      const placed = ex.placed || [];
      if (!ready(done, 5) || placed.filter(Boolean).length < 3) return stage;
      // (wrong: they grind, and slip off their axles back into the bag)
      return placed.every((gk, a) => gk === 'g' + p.axles[a]) ? win(5) : wrong({ extra: { ...ex, placed: [null, null, null], items: swap([], placed) } });
    }
    case 'wind': { // the rope round the cleat, so many times
      const n = idx(arg.n, 9);
      if (!ready(done, 6) || n == null) return stage;
      return n === p.wraps ? win(6) : wrong();
    }
    case 'trace': // the glitter on the balcony's floor
      if (!ready(done, 7) || ex.mask !== 'gold') return stage;
      return win(7);
    case 'search': { // under a round table
      const i = idx(arg.i, TABLES);
      if (!ready(done, 8) || i == null) return stage;
      return i === p.table ? win(8) : wrong();
    }
    case 'fake': // the sign that is a plant
      if (!ready(done, 9) || !ATTRS[arg.attr]) return stage;
      return arg.attr === p.fake ? win(9) : wrong();
    case 'name': { // the guest on the dance card
      const i = idx(arg.i, GUESTS);
      if (!ready(done, 10) || i == null) return stage;
      return i === p.c ? win(10) : wrong();
    }
    case 'accuse': { // the card in hand, to the guard: that dancer
      const d = idx(arg.d, GUESTS);
      if (!ready(done, 11) || !holding('card') || d == null) return stage;
      return d === p.c ? win(11, { open: true }) : wrong({ penalty_ms: MS.accuse });
    }
    default:
      return null;
  }
}

export const rules = {
  id: 'masque', puzzles: PUZZLES, need: NEED, locks: [], mins: 45, fee: 8000, hints: 6, fire: 4,
  makePuzzle, cluesFor, check, act,
};
