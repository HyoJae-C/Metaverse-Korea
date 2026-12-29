// The convenience store shift: packing a delivery crate (물건 합치기, Yozi
// 2026-12-24 picked it over the shelf-stocking round). Goods drop into the
// crate one at a time; two of the same that touch become the next bigger
// thing, which scores. A round is ROUND_SEC seconds and the points are the
// pay, like the hall's match-3 (core/match3.js); stages and hearts are
// core/career.js. A crate that overflows is carried off and a new one comes:
// the round goes on (the server pays by the full minute), the run of merges
// is lost.
// No DOM here: the rules and the little physics, tested in
// tests/merge.test.mjs. The server checks the points against the drops
// (job_finish_pts: PTS_MOVE_MAX a drop, MOVES_PER_SEC drops a second).
export const ROUND_SEC = 60;
// (7.5 × 8.4 before: Yozi 2026-12-27 "더 좁고 길게". About 1 : 2 like the lanes of
// popular push-and-merge games; the biggest thing is under half the width, as in
// the popular drop-and-merge ones. Sizes only: no code or art of theirs.)
export const BOX_W = 6, BOX_H = 12; // the crate, in its own units; y grows downwards
export const LINE_Y = 1.6; // goods resting above this line: the crate is full
// The goods, small to big. r: radius. A drop is one of the first `drops` kinds.
export const GOODS = [
  { id: 'candy', emoji: '🍬', r: 0.34 },
  { id: 'gum', emoji: '🍫', r: 0.45 },
  { id: 'riceball', emoji: '🍙', r: 0.57 },
  { id: 'can', emoji: '🥫', r: 0.7 },
  { id: 'milk', emoji: '🥛', r: 0.85 },
  { id: 'ramen', emoji: '🍜', r: 1.0 },
  { id: 'lunchbox', emoji: '🍱', r: 1.17 },
  { id: 'cake', emoji: '🎂', r: 1.35 },
];
export const TOP = GOODS.length - 1; // two cakes don't merge: they leave the crate, sold
export const PTS_MERGE = [0, 10, 25, 50, 90, 150, 240, 360]; // for making each kind: big ones are worth aiming for
export const NEW_CRATE_SEC = 3; // a full crate is swapped for an empty one: no dropping meanwhile
export const PTS_SOLD = 500; // two of the biggest
export const PTS_MOVE_MAX = 150; // a drop is worth at most this over the round (job_kinds.pts_move_max)
export const MOVES_PER_SEC = 4; // nobody drops faster (job_kinds.moves_sec)
export const DROP_MS = 600; // the hand is busy this long after a drop
export const FULL_PTS = 3000; // points for full pay (job_kinds.full_pts)
export const FULL_MS = 1500; // over the line this long: the crate is full

const G = 26, DAMP = 0.992, REST = 0.18, STEP = 1 / 120;
// The pushed round (st.push): a flat table seen from its near end. A thing is
// slid in from y = its radius towards the far wall (y = BOX_H) and friction stops it.
export const PUSH_SPEED = 25, PUSH_FRICTION = 1.7;

// Which kinds drop at a stage: three at first, one more every two stages, at most five.
export const dropKinds = (stage = 1) => (stage >= 5 ? 4 : 3);
// Later stages: the crate is lower (its full line comes down), so careless drops fill it.
export const lineY = (stage = 1) => LINE_Y + 0.5 * (Math.min(10, Math.max(1, stage)) - 1);
export const nextDrop = (rand = Math.random, stage = 1) => Math.floor(rand() * dropKinds(stage));

export function newRound(rand = Math.random, stage = 1, push = false) {
  return { stage, push, items: [], seq: 0, pts: 0, moves: 0, merges: 0, crates: 1, over: 0, hand: nextDrop(rand, stage), next: nextDrop(rand, stage), t: 0, events: [] };
}

// Where the hand may hold a thing of this kind.
export const clampX = (x, kind) => Math.max(GOODS[kind].r, Math.min(BOX_W - GOODS[kind].r, x));

// Let go of the thing in hand at x. Returns the item, or null.
export function drop(st, x, rand = Math.random) {
  if (st.t < (st.wait || 0)) return null;
  const kind = st.hand;
  const it = { id: ++st.seq, kind, x: clampX(x, kind), y: GOODS[kind].r * (st.push ? 1 : 0.6), vx: 0, vy: st.push ? PUSH_SPEED : 0, born: st.t };
  st.items.push(it);
  st.moves++;
  st.hand = st.next;
  st.next = nextDrop(rand, st.stage);
  return it;
}

function physics(st, dt) {
  const items = st.items;
  for (const a of items) {
    if (st.push) { const k = Math.exp(-PUSH_FRICTION * dt); a.vx *= k; a.vy *= k; }
    else { a.vy += G * dt; a.vx *= DAMP; a.vy *= DAMP; }
    a.x += a.vx * dt; a.y += a.vy * dt;
  }
  const merged = [];
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < items.length; i++) {
      const a = items[i], ra = GOODS[a.kind].r;
      if (a.x < ra) { a.x = ra; a.vx = Math.abs(a.vx) * REST; }
      if (a.x > BOX_W - ra) { a.x = BOX_W - ra; a.vx = -Math.abs(a.vx) * REST; }
      if (st.push && a.y < ra) { a.y = ra; a.vy = Math.abs(a.vy) * REST; }
      if (a.y > BOX_H - ra) { a.y = BOX_H - ra; a.vy = -Math.abs(a.vy) * REST; a.vx *= 0.9; }
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j], rb = GOODS[b.kind].r;
        let dx = b.x - a.x, dy = b.y - a.y;
        const min = ra + rb, d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        if (a.kind === b.kind && !a.gone && !b.gone) { a.gone = b.gone = true; merged.push([a, b]); continue; }
        if (a.gone || b.gone) continue;
        const d = Math.sqrt(d2) || 0.0001;
        dx /= d; dy /= d;
        const push = (min - d) / 2, ma = ra * ra, mb = rb * rb, sa = mb / (ma + mb), sb = ma / (ma + mb);
        a.x -= dx * push * 2 * sa; a.y -= dy * push * 2 * sa;
        b.x += dx * push * 2 * sb; b.y += dy * push * 2 * sb;
        const rel = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy;
        if (rel < 0) {
          const k = -(1 + REST) * rel;
          a.vx -= dx * k * sa; a.vy -= dy * k * sa;
          b.vx += dx * k * sb; b.vy += dy * k * sb;
        }
      }
    }
  }
  for (const [a, b] of merged) {
    const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    st.merges++;
    if (a.kind === TOP) {
      st.pts += PTS_SOLD;
      st.events.push({ type: 'sold', x, y, pts: PTS_SOLD });
    } else {
      const kind = a.kind + 1, pts = PTS_MERGE[kind];
      const it = { id: ++st.seq, kind, x: clampX(x, kind), y: Math.min(y, BOX_H - GOODS[kind].r), vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2, born: st.t };
      st.items.push(it);
      st.pts += pts;
      st.events.push({ type: 'merge', x, y, kind, pts, id: it.id });
    }
  }
  if (merged.length) st.items = st.items.filter((it) => !it.gone);
  // (what a drop can be worth over the round: the server's own bound)
  st.pts = Math.min(st.pts, st.moves * PTS_MOVE_MAX);
}

// Move the crate on by dt seconds. Fills st.events ({ type: 'merge' | 'sold' |
// 'full', … }); the caller empties it.
export function step(st, dt) {
  let left = Math.min(dt, 0.1);
  while (left > 1e-6) {
    const h = Math.min(STEP, left);
    physics(st, h);
    st.t += h;
    left -= h;
    // Full: something that has settled stands over the line.
    const high = st.items.some((it) => st.t - it.born > 1 && it.y - GOODS[it.kind].r < lineY(st.stage) && Math.abs(it.vy) < 1.5);
    st.over = high ? st.over + h * 1000 : 0;
    if (st.over >= FULL_MS) {
      st.items = []; st.over = 0; st.crates++; st.wait = st.t + NEW_CRATE_SEC;
      st.events.push({ type: 'full' });
    }
  }
}

// 0..1 for the pay: points out of FULL_PTS.
export const scoreOf = (pts) => Math.max(0, Math.min(1, (Number(pts) || 0) / FULL_PTS));
// The server's check, here for the tests and the single-player career.
export const plausible = (pts, moves, sec) => moves >= 0 && pts >= 0 && pts <= moves * PTS_MOVE_MAX && moves <= Math.ceil(sec * MOVES_PER_SEC) + 3;
