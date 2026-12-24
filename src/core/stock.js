// Stocking the convenience store's shelves, the mart shift's game (Yozi
// 2026-12-24: the old counter quiz was "반복적이고 재미없는 알바"; picked
// "진열대 채우기"). 60 seconds: one thing at a time comes out of the box and
// goes on the shelf it belongs to. A run of right ones pays more, a full
// shelf pays a bonus and is cleared, and from the second full shelf on the
// shelf that filled swaps places with another, so the hands can't go blind.
// Pure rules, drawn by ui/stock-ui.js; the pay is by the points
// (core/career.js SCORED), checked by the server (job_finish_pts, SQL 217).
export const ROUND_SEC = 60;
export const SHELF = 5; // things on a full shelf
export const PTS_ITEM = 20;
export const COMBO_STEP = 2; // more for each right one in a row…
export const COMBO_MAX = 20; // …up to this
export const PTS_SHELF = 100;
// The most one placed thing can make, and how fast a hand can place them:
// what the server holds a round to (job_kinds.pts_move_max, moves_sec).
export const PTS_MOVE_MAX = 150;
export const MOVES_PER_SEC = 4;
export const FULL_PTS = 5000; // points for full pay

// The four shelves, each with the things that go on it. `ko` is the label
// (the meaning comes from match3.<id> in the player's language).
export const SHELVES = [
  { id: 'drink', icon: '🥤', ko: '음료', rom: 'eumnyo', items: ['🥤', '🧃', '🥛', '☕', '🧋', '🍶'] },
  { id: 'meal', icon: '🍙', ko: '식사', rom: 'siksa', items: ['🍙', '🍜', '🥪', '🌭', '🍱', '🥚'] },
  { id: 'snack', icon: '🍪', ko: '과자', rom: 'gwaja', items: ['🍪', '🍫', '🍬', '🍭', '🍩', '🍿'] },
  { id: 'goods', icon: '🧻', ko: '생활용품', rom: 'saenghwal yongpum', items: ['🧻', '🧼', '🪥', '🧴', '🔋', '☂️'] },
];

const pick = (rand, n) => Math.min(n - 1, Math.floor(rand() * n));
// The next thing out of the box: { shelf, emoji }. Never the same emoji twice
// running, so a new one is always seen to arrive.
export function nextItem(rand = Math.random, last = null) {
  for (let i = 0; i < 8; i++) {
    const shelf = pick(rand, SHELVES.length);
    const emoji = SHELVES[shelf].items[pick(rand, SHELVES[shelf].items.length)];
    if (emoji !== last?.emoji || i === 7) return { shelf, emoji };
  }
  return null;
}

// A new round: `fill[s]` things on shelf s, `spot[p]` the shelf standing at
// place p (0–3, read left to right, top to bottom), the thing in hand and
// the one after it.
// stage (core/career.js): from stage 2 every full shelf changes places;
// from stage 3 two shelves also change places every few things placed (10,
// then 2 fewer a stage, down to 4).
export function newRound(rand = Math.random, stage = 1) {
  const item = nextItem(rand);
  return { stage, fill: SHELVES.map(() => []), spot: SHELVES.map((_, i) => i), combo: 0, pts: 0, moves: 0, shelves: 0, item, next: nextItem(rand, item) };
}

// Put the thing in hand on shelf s. Wrong: { ok: false } and the run of
// right ones is over. Right: { ok, pts, full (the shelf filled and was
// cleared), swap ([placeA, placeB] that changed places) }.
export function place(st, s, rand = Math.random) {
  if (s !== st.item.shelf) { st.combo = 0; return { ok: false, pts: 0, full: false, swap: null }; }
  let pts = PTS_ITEM + Math.min(COMBO_MAX, st.combo * COMBO_STEP);
  st.combo++;
  st.moves++;
  st.fill[s].push(st.item.emoji);
  let full = false, swap = null;
  if (st.fill[s].length >= SHELF) {
    full = true;
    pts += PTS_SHELF;
    st.fill[s] = [];
    st.shelves++;
    if (st.shelves >= 2 || st.stage >= 2) swap = swapSpots(st, st.spot.indexOf(s), rand);
  }
  const every = st.stage >= 3 ? Math.max(4, 10 - (st.stage - 3) * 2) : 0;
  if (every && !swap && st.moves % every === 0) swap = swapSpots(st, pick(rand, SHELVES.length), rand);
  st.pts += pts;
  st.item = st.next;
  st.next = nextItem(rand, st.item);
  return { ok: true, pts, full, swap };
}

function swapSpots(st, a, rand) {
  const b = (a + 1 + pick(rand, SHELVES.length - 1)) % SHELVES.length;
  [st.spot[a], st.spot[b]] = [st.spot[b], st.spot[a]];
  return [a, b];
}

// 0–1 for the pay.
export const scoreOf = (pts) => Math.max(0, Math.min(1, (Number(pts) || 0) / FULL_PTS));
// Could a hand have made these points in this many placed things and seconds?
export const plausible = (pts, moves, sec) => pts >= 0 && moves >= 0 && pts <= moves * PTS_MOVE_MAX && moves <= Math.ceil(sec * MOVES_PER_SEC) + 3;
