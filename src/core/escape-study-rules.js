// The Myeongdong escape room (명동 방탈출): "Dr. Geum's secret study"
// (「금비밀 박사의 비밀서재」). Dr. Geum Bimil, an old collector of books and
// maker of odd devices, has not been heard from for three days; his study
// was locked from inside. Tomorrow at nine the auction house takes every
// book away, and he is inside one of them. Find which, and bring him back.
//
// The room's one rule (told on the briefing card, and never broken): what
// the doctor joined with gold thread moves alike in the study and inside a
// book. Both ends carry a gold knot.
//
// Hard (fire 4), 50 minutes, the same alone or in a team (Yozi 2026-12-14: no
// parts, nothing that needs two). No words to read: colours, pictures,
// places. One lock only (the typewriter's four picture keys). Nothing is
// timed but the clock on the wall.
//
// Places: the study, the reading room behind the bookcase, the room behind
// the fireplace; and inside four books: the photo album (a grey alley), the
// atlas (you walk on the map), the picture book (a wood, a page a scene),
// the sea book (a shore and a wreck).
//
// Fifteen steps (bit k of a game's `done`):
//   0 the bookcase: the one book that is not in the old photograph → it turns
//   1 the globe: the pin of the page's colour under the pointer → a bookmark
//     (the bookmark, used on the reading stand, unlocks three of the books)
//   2 the album: the three things that kept their colour → those spines, pulled
//     in the alley's order → the clock's key
//   3 the clock's hands move the album's sun: at the hour on the studio's door
//     it opens → the young doctor's photograph and a small key
//   4 the atlas: folded on the crease that joins the two marks → a way to the X
//   5 the box dug up at the X, grown in the study, opened with the small key → the
//     picture book's missing piece (it unlocks that book)
//   6 the picture book: its pages back in the day's order, a branch across the stream
//   7 the bookcase shelves set as the hut's window shows → the fireback goes down
//   8 the typewriter: four picture keys, in the order on the photograph's back → the safe
//   9 the fish tank: the water to the stain on the sea's rock, the wreck to the cairn → page one
//  10 the little study in the hut: the bookcase with the worn floor → the postbox key
//     (the album's postbox: page two)
//  11 the atlas folded on two creases at once → the way under the map → page three
//  12 the auctioneer's crate: the book whose shape fits the gap → the light table
//  13 the three pages laid over one another, each turned right → the drawing of the door
//  14 the drawing finished in the manuscript: the doctor walks out → the back door
// NEED says what each needs first. After the bookmark there are always two
// or three things open at once.
//
// The server makes the answers and judges (supabase/138_escape_study.sql,
// the same rules); this file is the offline game and the tests' copy.

export const ROWS = 4, COLS = 6; // the bookcase's marked spines
export const PINS = ['red', 'blue', 'green', 'yellow', 'white', 'black', 'orange', 'violet'];
export const PIN_HEX = { red: '#d8362c', blue: '#2f62c9', green: '#2f9a55', yellow: '#f1c232', white: '#f4f1e8', black: '#26242a', orange: '#f08a24', violet: '#8a55c9' };
export const GLOBE_STEPS = 16; // the globe turns in sixteenths; the pins are at the even ones
// The album's alley, from its mouth inward: what may have kept its colour.
export const ALLEY = ['postbox', 'awning', 'bicycle', 'window', 'gate', 'lantern'];
export const SPINES = ['red', 'blue', 'green', 'yellow', 'orange', 'violet'];
export const SPINE_HEX = { red: '#b5302a', blue: '#2f4f9a', green: '#2f6a4a', yellow: '#d9a82e', orange: '#d9742a', violet: '#6a3f8a' };
// The typewriter's keys that matter (it has more; these twelve can be asked for).
export const KEYS = ['moon', 'sun', 'star', 'leaf', 'wave', 'key', 'bird', 'fish', 'bell', 'anchor', 'heart', 'cloud'];
export const KEY_ICON = { moon: '☾', sun: '☀', star: '★', leaf: '☘', wave: '≈', key: '⚷', bird: '🕊', fish: '🐟', bell: '🔔', anchor: '⚓', heart: '♥', cloud: '☁' };
// The atlas: five creases; each joins the mark on its left to the mark on its right.
export const MARKS = ['tower', 'bridge', 'tree', 'well', 'gate', 'rock'];
export const MARK_ICON = { tower: '🗼', bridge: '🌉', tree: '🌳', well: '⛲', gate: '⛩', rock: '🪨' };
export const CREASES = 5;
export const PAGES = ['dawn', 'noon', 'dusk', 'night']; // the picture book's scenes, by the sun in their corner
export const SHELVES = 5, SHELF_STEPS = 4;
export const LEVELS = 5, SPOTS = 3; // the tank's water (0 empty … 4 full), the wreck's three places
export const MINIS = 3;
export const CRATE = ['tall', 'short', 'thick', 'thin', 'wide']; // the crate's five books, by shape
export const SHEETS = 3;
export const PUZZLES = 15;
export const NEED = [
  0, 1, 2, 4, 2, 24, 32, 64, 136,
  2, 64, 16, 15, 512 + 1024 + 2048 + 4096, 256 + 8192,
];
export const MS = { wrong: 3000 };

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
const same = (a, b) => Array.isArray(a) && a.length === b.length && a.every((x, i) => String(x) === String(b[i]));

export function makePuzzle(rnd = Math.random) {
  const odd = [int(rnd, ROWS), int(rnd, COLS)];
  const pins = shuffle(PINS, rnd); // pin i sits at globe step i * 2
  const pin = PINS[int(rnd, PINS.length)];
  // Three things of the alley keep a colour each; the answer is those colours from the alley's mouth inward.
  const kept = shuffle(ALLEY, rnd).slice(0, 3).sort((a, b) => ALLEY.indexOf(a) - ALLEY.indexOf(b));
  const cols = shuffle(SPINES, rnd).slice(0, 3);
  const hour = 1 + int(rnd, 12);
  const keys = shuffle(KEYS, rnd).slice(0, 4);
  // The atlas: the marks along its creases (crease i lies between marks[i] and marks[i + 1]).
  const marks = shuffle(MARKS, rnd);
  const crease = int(rnd, CREASES);
  let a = int(rnd, CREASES), b = int(rnd, CREASES - 1);
  if (b >= a) b += 1;
  if (a > b) [a, b] = [b, a]; // (the two creases, in no order)
  const pages = (() => { for (;;) { const s = shuffle(PAGES, rnd); if (!same(s, PAGES)) return s; } })();
  const shelves = Array.from({ length: SHELVES }, () => int(rnd, SHELF_STEPS));
  const level = 1 + int(rnd, LEVELS - 2), spot = int(rnd, SPOTS);
  const mini = int(rnd, MINIS);
  const crate = CRATE[int(rnd, CRATE.length)];
  const turns = (() => { for (;;) { const s = Array.from({ length: SHEETS }, () => int(rnd, 4)); if (s.some((x) => x)) return s; } })();
  return {
    odd, pins, pin, kept, cols, hour, keys, marks, crease, fold2: [a, b], pages, shelves, level, spot, mini, crate, turns,
    ans: [null, null, null, null, null, null, null, null, keys.map((k) => KEYS.indexOf(k).toString(16)).join(''), null, null, null, null, null, null],
    // (the third hint of a puzzle that is not a lock)
    reveal: [
      odd, pin, cols, hour, crease, 'box', PAGES, shelves, null,
      [level, spot], mini, [a, b], crate, 'turn', 'draw',
    ],
  };
}

// What the team may see now: everyone the same (me, n and away are the frame's).
export function cluesFor(p, done, me, n, { extra = {} } = {}) {
  const ex = extra || {};
  const out = { n, odd: p.odd, pins: p.pins };
  // (the bookcase's photograph shows every marked spine but the odd one: the screen draws it from `odd`)
  if (has(done, 0)) { out.pin = p.pin; out.globe = ex.globe ?? 1; }
  if (has(done, 1)) {
    out.unlocked = !!ex.unlocked;
    out.kept = p.kept.map((thing, i) => ({ thing, col: p.cols[i] }));
    out.marks = p.marks; out.join = [p.marks[p.crease], p.marks[p.crease + 1]]; out.fold = ex.fold ?? -1;
    out.door = p.hour;
    out.stain = p.level; out.cairn = p.spot; out.tank = ex.tank ?? LEVELS - 1; out.wreck = ex.wreck ?? (p.spot + 1) % SPOTS;
  }
  if (has(done, 2)) { out.clockKey = true; out.clock = ex.clock ?? ((p.hour + 5) % 12) + 1; out.wound = !!ex.wound; }
  if (has(done, 3)) out.order = p.keys;
  if (has(done, 4)) { out.dug = !!ex.dug; out.join2 = [p.marks[p.fold2[0]], p.marks[p.fold2[0] + 1], p.marks[p.fold2[1]], p.marks[p.fold2[1] + 1]]; out.folds = ex.folds || []; out.under = !!ex.under; }
  if (has(done, 5)) { out.pages = ex.pages || p.pages; out.branch = !!ex.branch; }
  if (has(done, 6)) { out.window = p.shelves; out.shelves = ex.shelves || Array(SHELVES).fill(0); out.worn = p.mini; }
  if (has(done, 9)) out.page1 = true;
  if (has(done, 10)) { out.postKey = true; out.page2 = !!ex.page2; }
  if (has(done, 11)) out.page3 = true;
  // The crate comes once the first four are done.
  if ((done & NEED[12]) === NEED[12]) out.gap = p.crate;
  // (the pages can be turned once all three are in hand: the second waits in the postbox)
  if ((done & NEED[13]) === NEED[13] && has(done, 12) && ex.page2) out.turns = ex.turns || p.turns;
  if (has(done, 13)) out.drawing = true;
  return out;
}

// The one lock: the typewriter's four keys (answer: their places in KEYS, in hex).
export function check(p, k, answer) {
  return k === 8 && String(answer).toLowerCase() === p.ans[8];
}

// Every other move. g = { done, extra, me, n, now }.
export function act(p, g, what, arg = {}) {
  const { done } = g;
  const ex = g.extra || {};
  const stage = { status: 'stage' };
  const wrong = () => ({ wrong: true, right: false, lock_ms: MS.wrong });
  const num = (v, n) => { const x = Number(v); return Number.isInteger(x) && x >= 0 && x < n ? x : null; };
  switch (what) {
    case 'pull': { // a spine of the bookcase
      if (!ready(done, 0)) return stage;
      const r = num(arg.row, ROWS), c = num(arg.col, COLS);
      if (r == null || c == null) return stage;
      return r === p.odd[0] && c === p.odd[1] ? { right: true, set_done: 1 } : wrong();
    }
    case 'globe': { // turned to a step; the pointer pressed
      if (!ready(done, 1)) return stage;
      const at = num(arg.at, GLOBE_STEPS);
      if (at == null) return stage;
      if (!arg.press) return { extra: { ...ex, globe: at } };
      return at === p.pins.indexOf(p.pin) * 2 ? { right: true, set_done: 2, extra: { ...ex, globe: at } } : { ...wrong(), extra: { ...ex, globe: at } };
    }
    case 'bookmark': // used on the reading stand
      if (!has(done, 1)) return stage;
      return { extra: { ...ex, unlocked: true } };
    case 'spines':
      if (!ready(done, 2) || !ex.unlocked) return stage;
      return same(arg.order, p.cols) ? { right: true, set_done: 4 } : wrong();
    case 'wind': // the clock's key, used on the clock
      if (!has(done, 2)) return stage;
      return { extra: { ...ex, wound: true } };
    case 'clock': { // its hands, set to an hour
      if (!has(done, 2) || !ex.wound) return stage;
      const h = Number(arg.h);
      if (!(Number.isInteger(h) && h >= 1 && h <= 12)) return stage;
      return { extra: { ...ex, clock: h } };
    }
    case 'studio': // the album's photo studio: open at its hour
      if (!ready(done, 3) || !ex.wound) return stage;
      return ex.clock === p.hour ? { right: true, set_done: 8 } : { status: 'stage', shut: true };
    case 'fold': { // the atlas, on one crease (-1: unfolded)
      if (!has(done, 1) || !ex.unlocked) return stage;
      const i = arg.i === -1 ? -1 : num(arg.i, CREASES);
      if (i == null) return stage;
      if (has(done, 4)) return { extra: { ...ex, fold: i } };
      if (i === -1) return { extra: { ...ex, fold: -1 } };
      return i === p.crease ? { right: true, set_done: 16, extra: { ...ex, fold: i } } : { ...wrong(), extra: { ...ex, fold: i } };
    }
    case 'dig': // at the X
      if (!has(done, 4)) return stage;
      return { extra: { ...ex, dug: true } };
    case 'box': // the box, in the study, with the small key
      if (!ready(done, 5) || !ex.dug) return stage;
      return { right: true, set_done: 32 };
    case 'pages': { // the picture book's pages, put in an order
      if (!has(done, 5) || has(done, 6)) return stage;
      if (!Array.isArray(arg.order) || arg.order.length !== PAGES.length || !PAGES.every((x) => arg.order.includes(x))) return stage;
      return { extra: { ...ex, pages: arg.order.map(String) } };
    }
    case 'branch': // broken off in the dawn scene
      if (!has(done, 5)) return stage;
      return { extra: { ...ex, branch: true } };
    case 'bridge': // laid over the stream in the dusk scene
      if (!ready(done, 6) || !ex.branch) return stage;
      return same(ex.pages || p.pages, PAGES) ? { right: true, set_done: 64 } : { status: 'stage', order: true };
    case 'shelves': {
      if (!ready(done, 7)) return stage;
      if (!Array.isArray(arg.h) || arg.h.length !== SHELVES || arg.h.some((x) => num(x, SHELF_STEPS) == null)) return stage;
      const h = arg.h.map(Number);
      if (!arg.set) return { extra: { ...ex, shelves: h } };
      return same(h, p.shelves) ? { right: true, set_done: 128, extra: { ...ex, shelves: h } } : { ...wrong(), extra: { ...ex, shelves: h } };
    }
    case 'tank': { // the water's level and where the wreck lies
      if (!has(done, 1) || !ex.unlocked) return stage;
      const lv = num(arg.level, LEVELS), sp = num(arg.spot, SPOTS);
      if (lv == null || sp == null) return stage;
      return { extra: { ...ex, tank: lv, wreck: sp } };
    }
    case 'wreck': // into the wreck, in the sea book
      if (!ready(done, 9) || !ex.unlocked) return stage;
      return ex.tank === p.level && ex.wreck === p.spot ? { right: true, set_done: 512 } : { status: 'stage', sea: true };
    case 'mini': {
      if (!ready(done, 10)) return stage;
      const i = num(arg.i, MINIS);
      if (i == null) return stage;
      return i === p.mini ? { right: true, set_done: 1024 } : wrong();
    }
    case 'postbox': // the album's postbox, with its key
      if (!has(done, 10)) return stage;
      return { extra: { ...ex, page2: true } };
    case 'fold2': { // two creases, in either order ([]: unfolded)
      if (!has(done, 4) || has(done, 11)) return stage;
      if (!Array.isArray(arg.folds) || arg.folds.length > 2 || arg.folds.some((x) => num(x, CREASES) == null)) return stage;
      const f = arg.folds.map(Number);
      if (f.length < 2 || f[0] === f[1]) return { extra: { ...ex, folds: f.slice(0, 1) } };
      return same([...f].sort((x, y) => x - y), p.fold2) ? { right: true, extra: { ...ex, folds: f, under: true } } : { ...wrong(), extra: { ...ex, folds: f } };
    }
    case 'tunnel': // the end of the way under the map
      if (!ready(done, 11) || !ex.under) return stage;
      return { right: true, set_done: 2048 };
    case 'crate':
      if (!ready(done, 12)) return stage;
      if (!CRATE.includes(arg.book)) return stage;
      return arg.book === p.crate ? { right: true, set_done: 4096 } : wrong();
    case 'sheets': { // the three pages on the light table, each turned 0..3 quarter turns
      if (!ready(done, 13) || !ex.page2) return stage;
      if (!Array.isArray(arg.turns) || arg.turns.length !== SHEETS || arg.turns.some((x) => num(x, 4) == null)) return stage;
      const t = arg.turns.map(Number);
      if (!arg.set) return { extra: { ...ex, turns: t } };
      return t.every((x) => x === 0) ? { right: true, set_done: 8192, extra: { ...ex, turns: t } } : { ...wrong(), extra: { ...ex, turns: t } };
    }
    case 'draw': // the drawing put into the manuscript
      if (!ready(done, 14)) return stage;
      return { right: true, open: true, set_done: 16384 };
    default:
      return null;
  }
}

export const rules = {
  id: 'study', puzzles: PUZZLES, need: NEED, locks: [8], mins: 50, fee: 8000, hints: 8, fire: 4,
  makePuzzle, cluesFor, check, act,
};
