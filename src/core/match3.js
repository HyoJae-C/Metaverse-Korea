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
export const FULL_PTS = 3000; // a round this good pays the most (job_kinds.full_pts)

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

// Orders (Yozi 2026-12-24: hunting one kind made the round hard, "아무거로나가
// 더 좋을 것 같은데", "단계가 올라가면 특정 조건도", "그다음 조건들도 한번에
// 표시"): stages 1 and 2 have none, any line scores. From stage 3 there are
// ORDERS_SHOWN tickets at once, each for some dishes of one kind (no two the
// same kind); any of them fills in any order, a filled one pays ORDER_BONUS
// and a new ticket takes its place. A ticket asks for 3–4 at stage 3 and one
// more every two stages, up to 6–7.
// orders: { stage, tickets: [{ kind, need, got, table }] }.
export const ORDERS_FROM = 3, ORDERS_SHOWN = 3;
export function newTicket(kinds, rand = Math.random, stage = ORDERS_FROM, taken = []) {
  const free = [...Array(kinds).keys()].filter((k) => !taken.includes(k));
  const more = Math.min(3, Math.floor(Math.max(0, stage - ORDERS_FROM) / 2));
  return { kind: free[pick(free.length, rand)], need: 3 + more + pick(2, rand), got: 0, table: 1 + pick(9, rand) };
}
export function newOrders(kinds, rand = Math.random, stage = 1) {
  const tickets = [];
  if (stage >= ORDERS_FROM) for (let i = 0; i < Math.min(ORDERS_SHOWN, kinds); i++) tickets.push(newTicket(kinds, rand, stage, tickets.map((t) => t.kind)));
  return { stage, tickets };
}
// How far along a ticket is, 0–1.
export const ticketShare = (t) => Math.min(t.got, t.need) / t.need;

// Swap a and b and serve every line that follows. Returns null when the swap
// makes no line (the dishes go back), else { steps, pts, board, orders, filled
// (tickets filled), served: [tables] }:
// steps: [{ cleared: [cell], board (after the fall), fall: [rows each cell
// fell; new dishes from above], chain }], for the animation.
export function play(board, a, b, kinds, orders, rand = Math.random) {
  if (!neighbours(a, b) || board[a] === board[b]) return null;
  let cur = swapped(board, a, b);
  if (!findLines(cur).length) return null;
  const steps = [];
  let pts = 0, chain = 0, filled = 0;
  const served = [];
  orders = orders && { ...orders, tickets: orders.tickets.map((t) => ({ ...t })) };
  for (let lines = findLines(cur); lines.length; lines = findLines(cur)) {
    chain++;
    const clear = new Set();
    for (const l of lines) {
      for (const c of l.cells) clear.add(c);
      if (l.cells.length >= 5) pts += PTS_FIVE;
      else if (l.cells.length === 4) pts += PTS_FOUR;
    }
    pts += clear.size * PTS_TILE * chain;
    if (orders) {
      for (const c of clear) { const t = orders.tickets.find((o) => o.kind === cur[c]); if (t) t.got++; }
      orders.tickets.forEach((t, i) => {
        if (t.got < t.need) return;
        pts += ORDER_BONUS;
        filled++;
        served.push(t.table);
        orders.tickets[i] = newTicket(kinds, rand, orders.stage, orders.tickets.filter((o, j) => j !== i).map((o) => o.kind));
      });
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
  return { steps, pts: Math.min(pts, PTS_MOVE_MAX), board: cur, orders, filled, served };
}

// 0..1 for the pay: points out of FULL_PTS.
export const scoreOf = (pts) => Math.max(0, Math.min(1, (pts || 0) / FULL_PTS));
// What the server would accept (the same check as job_finish).
export const plausible = (pts, moves, sec) => moves >= 0 && pts >= 0 && pts <= moves * PTS_MOVE_MAX && moves <= Math.ceil(sec * MOVES_PER_SEC) + 3;
