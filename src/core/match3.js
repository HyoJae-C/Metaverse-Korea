// Food match-3 (음식 3개 맞추기, Yozi 2026-12-24): the serving shift's game,
// and the North Pole's gift wrapping with Christmas faces (WRAP_FACES).
// Swap two neighbouring dishes; three or more of a kind in a row or column
// are served (cleared), the rest fall and new dishes drop in. One round is
// ROUND_SEC long; the shift pays by its points (job_finish, supabase/
// 214_serving_match3.sql). No DOM here, so it can be unit-tested.
//
// The server checks what the game says (points and moves) against the time it
// timed: a move scores at most PTS_MOVE_MAX, and nobody makes more than
// MOVES_PER_SEC moves a second. Keep these the same as the SQL.

export const W = 7, H = 7;
export const ROUND_SEC = 60;
export const PTS_TILE = 10; // a dish served, times the chain (1, 2, 3…)
export const PTS_FOUR = 20, PTS_FIVE = 50; // more for a line of 4 / 5+
export const ORDER_BONUS = 100; // a table's order filled
export const PTS_MOVE_MAX = 400; // one move scores at most this (the server checks it)
export const MOVES_PER_SEC = 3; // (the server's limit on moves a second)
export const FULL_PTS = 5000; // a round this good pays the most (job_kinds.full_pts)

export const SERVING_FOODS = ['🍕', '🍔', '🥗', '🥪', '🍦', '🍝']; // (a western place, Yozi 2026-12-24; drawn: public/assets/match3/serve-N.webp)
// The North Pole elves' gift wrapping (game/arctic.js, Yozi 2026-12-24: "엘프
// 얼굴, 산타 얼굴"): Santa, an elf, a reindeer, a snowman, a gift and a star,
// each on a plate of its own colour (ui/match3.css .m3-arctic).
export const WRAP_FACES = ['🎅', '🧝', '🦌', '⛄', '🎁', '⭐'];

const at = (x, y) => y * W + x;
const pick = (n, rand) => Math.floor(rand() * n);

// Every cell that is part of a line of 3+, and the lines themselves.
// board: array of W*H kinds (0..K-1; -1 = empty).
export function findLines(board) {
  const lines = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W;) {
      const k = board[at(x, y)];
      let n = 1;
      while (x + n < W && k >= 0 && board[at(x + n, y)] === k) n++;
      if (k >= 0 && n >= 3) lines.push({ kind: k, cells: Array.from({ length: n }, (_, i) => at(x + i, y)) });
      x += n;
    }
  }
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H;) {
      const k = board[at(x, y)];
      let n = 1;
      while (y + n < H && k >= 0 && board[at(x, y + n)] === k) n++;
      if (k >= 0 && n >= 3) lines.push({ kind: k, cells: Array.from({ length: n }, (_, i) => at(x, y + i)) });
      y += n;
    }
  }
  return lines;
}

export const neighbours = (a, b) => {
  const ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0;
  return Math.abs(ax - bx) + Math.abs(ay - by) === 1;
};

const swapped = (board, a, b) => {
  const s = board.slice();
  [s[a], s[b]] = [s[b], s[a]];
  return s;
};

// A swap that makes a line, or null. Returns [a, b].
export function findMove(board) {
  for (let i = 0; i < W * H; i++) {
    for (const j of [i + 1, i + W]) {
      if (j >= W * H || (j === i + 1 && j % W === 0)) continue;
      if (board[i] === board[j]) continue;
      if (findLines(swapped(board, i, j)).length) return [i, j];
    }
  }
  return null;
}

// A full board with no lines yet and at least one move.
export function newBoard(kinds, rand = Math.random) {
  for (;;) {
    const b = new Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        let k;
        do k = pick(kinds, rand);
        while ((x >= 2 && b[at(x - 1, y)] === k && b[at(x - 2, y)] === k) || (y >= 2 && b[at(x, y - 1)] === k && b[at(x, y - 2)] === k));
        b[at(x, y)] = k;
      }
    }
    if (findMove(b)) return b;
  }
}

// A table's order: `need` dishes of one kind. A later stage (core/career.js)
// asks for more: stage 2, 10–13 of a kind; from stage 3, two kinds at once
// (kind2 / need2 / got2), each 5–7 and one more a stage up to 8–10.
export function newOrder(kinds, rand = Math.random, table = 1 + pick(6, rand), stage = 1) {
  const kind = pick(kinds, rand);
  if (stage < 2) return { kind, need: 6 + pick(4, rand), got: 0, table, stage };
  if (stage < 3) return { kind, need: 10 + pick(4, rand), got: 0, table, stage };
  const more = Math.min(3, stage - 3);
  const kind2 = (kind + 1 + pick(kinds - 1, rand)) % kinds;
  return { kind, need: 5 + more + pick(3, rand), got: 0, kind2, need2: 5 + more + pick(3, rand), got2: 0, table, stage };
}
export const orderFilled = (o) => o.got >= o.need && (o.kind2 == null || o.got2 >= o.need2);
// How far along an order is, 0–1.
export const orderShare = (o) => (Math.min(o.got, o.need) + (o.kind2 == null ? 0 : Math.min(o.got2, o.need2))) / (o.need + (o.kind2 == null ? 0 : o.need2));

// Swap a and b and serve every line that follows. Returns null when the swap
// makes no line (the dishes go back), else { steps, pts, board, order, filled }:
// steps: [{ cleared: [cell], board (after the fall), fall: [rows each cell
// fell; new dishes from above], chain }], for the animation.
export function play(board, a, b, kinds, order, rand = Math.random) {
  if (!neighbours(a, b) || board[a] === board[b]) return null;
  let cur = swapped(board, a, b);
  if (!findLines(cur).length) return null;
  const steps = [];
  let pts = 0, chain = 0, filled = 0;
  order = order && { ...order };
  for (let lines = findLines(cur); lines.length; lines = findLines(cur)) {
    chain++;
    const clear = new Set();
    for (const l of lines) {
      for (const c of l.cells) clear.add(c);
      if (l.cells.length >= 5) pts += PTS_FIVE;
      else if (l.cells.length === 4) pts += PTS_FOUR;
    }
    pts += clear.size * PTS_TILE * chain;
    if (order) {
      for (const c of clear) { if (cur[c] === order.kind) order.got++; else if (cur[c] === order.kind2) order.got2++; }
      if (orderFilled(order)) {
        pts += ORDER_BONUS;
        filled++;
        order = newOrder(kinds, rand, undefined, order.stage);
      }
    }
    // The fall: each column drops its dishes into the gaps, new ones on top.
    const next = cur.slice(), fall = new Array(W * H).fill(0);
    for (let x = 0; x < W; x++) {
      let dst = H - 1;
      for (let y = H - 1; y >= 0; y--) {
        const c = at(x, y);
        if (clear.has(c)) continue;
        next[at(x, dst)] = cur[c];
        fall[at(x, dst)] = dst - y;
        dst--;
      }
      const fresh = dst + 1;
      for (let y = dst; y >= 0; y--) {
        next[at(x, y)] = pick(kinds, rand);
        fall[at(x, y)] = fresh;
      }
    }
    steps.push({ cleared: [...clear], board: next, fall, chain });
    cur = next;
  }
  // No move left: the dishes are shuffled (a new board).
  if (!findMove(cur)) {
    cur = newBoard(kinds, rand);
    steps.push({ cleared: [], board: cur, fall: new Array(W * H).fill(H), chain, shuffled: true });
  }
  return { steps, pts: Math.min(pts, PTS_MOVE_MAX), board: cur, order, filled };
}

// 0..1 for the pay: points out of FULL_PTS.
export const scoreOf = (pts) => Math.max(0, Math.min(1, (pts || 0) / FULL_PTS));
// What the server would accept (the same check as job_finish).
export const plausible = (pts, moves, sec) => moves >= 0 && pts >= 0 && pts <= moves * PTS_MOVE_MAX && moves <= Math.ceil(sec * MOVES_PER_SEC) + 3;
