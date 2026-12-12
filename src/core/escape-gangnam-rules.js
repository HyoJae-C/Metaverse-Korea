// Gangnam escape room (강남 방탈출): "the night before the auction" (경매
// 전날 밤). A made-up gallery in Cheongdam: tomorrow's star lot, a made-up
// painter's "Birds in Moonlight", has been swapped for a fake; the curator
// hid the real one among four fakes in the vault. Five rooms off a hall:
// the lobby, the curator's office, the vault, the lab, the stage behind the
// auction hall. Eleven puzzles (bit k of a game's `done`):
//   0 the four small paintings: count what is in each, in the sticky notes' colour order → the desk
//   1 tomorrow's crate (its lot is the catalog's ★ lot): its temperature, the care card's humidity → the vault door
//   2 the shredded catalog page: six strips back in order (each torn edge's ink meets the next) → the photo of the real one
//   3 the mirrors: light from the lamp, through the red glass, onto the rack's sensor → the racks
//   4 the painting being restored: its four blank squares, by palette number → the lab cabinet (X-ray films, UV lamp)
//   5 the forger: the one visitor badge whose lanyard and hours fit the CCTV → the stage door
//   6 the real painting: the one that fits the photo, the size and the hidden sketch (wrong: time lost)
//   7 the real painting under the UV lamp → four clock hands: the safe's number
//   8 the five lot cards, cheapest first (coins, notes and gold bars) → the gavel
//   9 the safe → the certificate and the seal
//  10 crate it, carry it onto the stage, three strokes of the gavel → out
// Alone, every clue is yours; in a team piece i is member i mod n's.
// Pure rules: no three.js, no DOM (the server makes the same answers:
// supabase/123_escape_gangnam.sql). `rules` at the end is what the escape
// room frame plays (core/escape-rules.js, LocalRoomEscape).
import { together } from './escape-rules.js';

export const GANGNAM = {
  id: 'gangnam', store: 'gangnam-gallery-escape', item: 'escape-gangnam-frame',
  mins: 30, minsSolo: 35, fire: 4, puzzles: 11, hints: 5,
  penaltyMs: { team: 120000, solo: 60000 }, lockMs: 10000,
};
// What each puzzle needs first (bit masks of `done`).
export const NEED = [0, 0, 1, 2, 1, 2, 4 + 8 + 16, 64, 32, 32 + 128, 64 + 256 + 512];
// The number locks (the rest are moves: rules.act).
export const LOCKS = [0, 4, 5, 9];
// Two spots to press, by any hand, in any order, with no seconds to beat
// (HOLD_MS): 1 the two dials at either end of the vault door, 6 the
// rack's two handles, 10 lifting the crate onto the stage.

export const FRAME_COLORS = ['red', 'blue', 'green', 'yellow'];
export const SHAPES = ['circle', 'triangle', 'square', 'diamond', 'star'];
export const LANYARDS = ['red', 'blue', 'green', 'yellow', 'purple', 'white'];
// Korean canvas sizes (호), in cm.
export const CANVAS = [['72.7', '60.6'], ['65.1', '53.0'], ['60.6', '50.0'], ['53.0', '45.5'], ['80.3', '65.1']];
// The painting's details that can tell the real one apart: [what, the real one's, a copy's].
export const DETAILS = [['birds', 3, 4], ['moon', 'full', 'half'], ['windows', 2, 3], ['tree', 'left', 'right']];
export const GRID = 5;
export const INKS = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'black'];

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const int = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1));
export const has = (done, k) => ((done >> k) & 1) === 1;
export const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// --- The mirrors (3) ------------------------------------------------------
// Cells are [x, y], y down. The lamp shines east into row `lamp` from the
// west wall; the sensor is the cell just outside the grid where the light
// must leave. '/' turns east→north; '\' turns east→south.
const turn = (m, [dx, dy]) => (m === '/' ? [-dy, -dx] : [dy, dx]);
const key = (x, y) => `${x},${y}`;
export function traceLight(board, turns) {
  const at = new Map(board.mirrors.map((m, i) => [key(m.x, m.y), m.fixed ? m.m : (turns[i] ?? m.m)]));
  const blocks = new Set(board.blocks.map(([x, y]) => key(x, y)));
  let x = -1, y = board.lamp, d = [1, 0], red = false;
  for (let step = 0; step < 64; step++) {
    x += d[0]; y += d[1];
    if (x < 0 || y < 0 || x >= GRID || y >= GRID) return { x, y, red, hit: x === board.sensor[0] && y === board.sensor[1] && red };
    if (blocks.has(key(x, y))) return { x, y, red, hit: false };
    if (x === board.filter[0] && y === board.filter[1]) red = true;
    const m = at.get(key(x, y));
    if (m) d = turn(m, d);
  }
  return { x, y, red, hit: false };
}

function makeBoard(rnd) {
  for (let tries = 0; tries < 500; tries++) {
    const lamp = int(0, GRID - 1, rnd);
    let x = 0, y = lamp, d = [1, 0];
    const path = [[x, y]], seen = new Set([key(x, y)]), turnsAt = [];
    let ok = false;
    for (let step = 0; step < 30; step++) {
      // Turn here sometimes (never in the first cell or twice in a row).
      if (step > 0 && turnsAt.at(-1)?.[2] !== step - 1 && rnd() < 0.45) {
        const m = rnd() < 0.5 ? '/' : '\\';
        d = turn(m, d);
        turnsAt.push([x, y, step, m]);
      }
      const nx = x + d[0], ny = y + d[1];
      if (nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) { ok = nx >= 0 || ny !== lamp; break; } // (not back out the lamp's own wall row)
      if (seen.has(key(nx, ny))) break;
      x = nx; y = ny;
      seen.add(key(x, y)); path.push([x, y]);
    }
    const sensor = [x + d[0], y + d[1]];
    if (!ok || turnsAt.length < 3 || turnsAt.length > 4 || path.length < 7) continue;
    const straight = path.filter(([px, py]) => !turnsAt.some(([tx, ty]) => tx === px && ty === py));
    if (!straight.length) continue;
    const filter = pick(straight, rnd);
    const free = shuffle(Array.from({ length: GRID * GRID }, (_, i) => [i % GRID, Math.floor(i / GRID)]).filter(([cx, cy]) => !seen.has(key(cx, cy))), rnd);
    if (free.length < 5) continue;
    const decoy = free[0];
    const mirrors = shuffle([...turnsAt.map(([mx, my, , m]) => ({ x: mx, y: my, m })), { x: decoy[0], y: decoy[1], m: pick(['/', '\\'], rnd) }], rnd);
    const fixed = free[1];
    mirrors.push({ x: fixed[0], y: fixed[1], m: pick(['/', '\\'], rnd), fixed: true });
    const board = { lamp, sensor, filter, blocks: free.slice(2, 5), mirrors };
    // The answer that works, then a start that does not.
    const solution = mirrors.map((m) => m.m);
    const start = mirrors.map((m) => (m.fixed ? m.m : pick(['/', '\\'], rnd)));
    if (!traceLight(board, solution).hit) continue;
    if (traceLight(board, start).hit) start[mirrors.findIndex((m) => !m.fixed)] = start[mirrors.findIndex((m) => !m.fixed)] === '/' ? '\\' : '/';
    if (traceLight(board, start).hit) continue;
    return { ...board, start, solution };
  }
  throw new Error('no board');
}

// A pressed side stays pressed: no seconds to beat (Yozi 2026-12-12: "no time limits"; a day, so an old game's press is not kept for ever).
export const HOLD_MS = 86400000;

// --- A team's answers -----------------------------------------------------
export function makePuzzle(rnd = Math.random) {
  // 0: the four small paintings.
  const frames = shuffle(FRAME_COLORS, rnd).map((color) => ({ color, count: int(2, 9, rnd) }));
  const notes = shuffle(FRAME_COLORS, rnd);
  // 1: two crates in the lobby; the catalog's ★ lot says which ships tomorrow.
  const [size, size2] = shuffle(CANVAS, rnd);
  const lots = shuffle(Array.from({ length: 40 }, (_, i) => i + 1), rnd).slice(0, 2);
  const temp = int(18, 24, rnd), hum = pick([40, 45, 50, 55, 60], rnd);
  const temp2 = pick([18, 19, 20, 21, 22, 23, 24].filter((t) => t !== temp), rnd);
  const crates = shuffle([{ lot: lots[0], temp, size, real: true }, { lot: lots[1], temp: temp2, size: size2 }], rnd);
  // 2: the shredded page: six strips. Each torn edge carries a line of ink
  // that goes on in the next strip's edge (seam colours); the page's own
  // margin (white) is at both ends.
  const seams = ['white', ...shuffle(INKS, rnd).slice(0, 5), 'white'];
  const ids = shuffle(['A', 'B', 'C', 'D', 'E', 'F'], rnd);
  const strips = shuffle(ids.map((id, i) => ({ id, l: seams[i], r: seams[i + 1] })), rnd);
  // 3: the mirrors.
  const board = makeBoard(rnd);
  // 4: the painting being restored: 4x4 squares of palette colours 1-9, four blank.
  const squares = Array.from({ length: 16 }, () => int(1, 9, rnd));
  const blanks = shuffle([...Array(16).keys()], rnd).slice(0, 4).sort((a, b) => a - b);
  // 5: six visitor badges; the CCTV caught a lanyard colour and a time (hours, halves).
  const cctv = { color: pick(LANYARDS, rnd), at: pick([20, 20.5, 21, 21.5, 22], rnd) };
  const fits = (b) => b.in <= cctv.at && cctv.at <= b.out;
  const span = (yes) => {
    for (;;) {
      const a = int(36, 46, rnd) / 2, b = a + int(1, 4, rnd) / 2;
      if (fits({ in: a, out: b }) === yes) return [a, b];
    }
  };
  const others = LANYARDS.filter((c) => c !== cctv.color);
  const kinds = [[true, true], [true, false], [true, false], [false, true], [false, true], [false, false]];
  const paddles = shuffle(Array.from({ length: 900 }, (_, i) => 100 + i), rnd).slice(0, 6);
  const badges = shuffle(kinds.map(([col, time], i) => {
    const [a, b] = span(time);
    return { paddle: paddles[i], color: col ? cctv.color : pick(others, rnd), in: a, out: b, forger: i === 0 };
  }), rnd);
  // 6: five paintings on the racks. The real one has all three tells; every
  // pair of tells still leaves a copy, so it takes all three to be sure.
  const detail = pick(DETAILS, rnd);
  const patterns = shuffle([[1, 1, 0], [1, 0, 1], [0, 1, 1], pick([[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]], rnd)], rnd);
  const shapes = shuffle(SHAPES, rnd);
  const paintings = [[1, 1, 1], ...patterns].map(([d, s, u], i) => ({
    shape: shapes[i], detail: d ? detail[1] : detail[2], size: s ? size : size2, sketch: !!u, real: i === 0,
  }));
  const racks = shuffle(paintings, rnd);
  // 7, 9: the clock hands under UV (1-9 o'clock) = the safe.
  const hands = [int(1, 9, rnd), int(1, 9, rnd), int(1, 9, rnd), int(1, 9, rnd)];
  // 8: five lot cards, each estimate in coins (1M), notes (10M) and gold bars (100M).
  const ests = shuffle(Array.from({ length: 30 }, (_, i) => i), rnd).slice(0, 5).map((i) => {
    const won = [3, 5, 8, 12, 15, 23, 27, 31, 46, 52, 64, 75, 89, 105, 112, 130, 147, 160, 205, 230, 260, 310, 320, 410, 450, 505, 560, 620, 700, 810].at(i);
    return { bars: Math.floor(won / 100), notes: Math.floor((won % 100) / 10), coins: won % 10, won };
  });
  const cards = shuffle(['A', 'B', 'C', 'D', 'E'], rnd).map((id, i) => ({ id, ...ests[i] }));
  const real = racks.find((x) => x.real);
  return {
    reveal: [null, `${temp} / ${hum}`, ids.join(' '), board.solution.join(' '), null, null, real.shape, null, null, null, null],
    frames, notes, crates, star: lots[0], hum, strips, board, squares, blanks, cctv, badges, detail: detail[0], paintings: racks, hands, cards,
    ans: [
      notes.map((c) => frames.find((f) => f.color === c).count).join(''),
      `${temp}${hum}`,
      ids.join(''),
      board.solution.join(''),
      blanks.map((i) => squares[i]).join(''),
      String(paddles[0]),
      shapes[0],
      'uv',
      [...cards].sort((a, b) => a.won - b.won).map((c) => c.id).join(''),
      hands.join(''),
      'sold',
    ],
  };
}

// --- My pieces of the clues of every puzzle reached ------------------------
// Member `me` of n (away: members whose pieces everyone sees). Pieces that are
// not mine are null; things everyone can see in the room are not dealt.
export function cluesFor(p, done, me, _n, { extra = {} } = {}) {
  const mine = () => true; // (Yozi 2026-12-12: nothing is dealt out any more; a team sees what one alone sees)
  const deal = (a) => a.map((x, i) => (mine(i) ? x : null));
  const real = p.paintings.find((x) => x.real);
  const out = {
    frames: p.frames, notes: deal(p.notes),
    crates: mine(0) ? p.crates.map(({ lot, temp, size }) => ({ lot, temp, size })) : null,
    star: mine(1) ? p.star : null, hum: mine(2) ? p.hum : null,
    strips: has(done, 2) ? null : p.strips,
    badges: deal(p.badges.map(({ paddle, color, in: a, out: b }) => ({ paddle, color, in: a, out: b }))),
  };
  if (has(done, 0)) out.loupe = true;
  if (has(done, 1)) {
    const { lamp, sensor, filter, blocks, mirrors, start } = p.board;
    const turns = extra.turns || start;
    out.board = { lamp, sensor, filter, blocks, mirrors: mirrors.map(({ x, y, fixed }, i) => ({ x, y, fixed: !!fixed, m: turns[i] })) };
    // The CCTV in the vault: one still shows the time, one the lanyard.
    out.cctv = { at: mine(0) ? p.cctv.at : null, color: mine(1) ? p.cctv.color : null };
  }
  if (has(done, 2)) out.photo = { what: p.detail, value: mine(0) ? real.detail : null, size: mine(1) ? real.size : null };
  if (has(done, 3)) out.racks = p.paintings.map(({ shape, detail, size }) => ({ shape, detail, size }));
  out.restore = { squares: p.squares.map((v, i) => (p.blanks.includes(i) ? null : v)), blanks: p.blanks, photo: p.squares }; // (the photo: every square, shown mirrored)
  if (has(done, 4)) {
    out.films = p.paintings.map(({ shape, sketch }) => ({ shape, sketch }));
    out.sketchNote = mine(2); // (the curator's drawing: the painter paints a boat, then a mountain over it)
  }
  if (has(done, 5)) out.cards = p.cards.map(({ id, bars, notes, coins }, i) => (mine(i) ? { id, bars, notes, coins } : { id }));
  if (has(done, 7)) out.hands = p.hands;
  // The room's own state: what was pressed, the rack, the crate.
  const pressed = (key) => Object.fromEntries(Object.entries(extra[key] || {}).map(([i, v]) => [i, { at: v.at, by: v.by }]));
  out.state = {
    dials: extra.dials || {}, p1: pressed('p1'), p6: pressed('p6'), p10: pressed('p10'),
    rackOpen: !!extra.rackOpen, tried: extra.tried || [], packed: !!extra.packed, onStage: !!extra.onStage, strikes: extra.strikes || 0,
  };
  return out;
}

// --- Judging -------------------------------------------------------------------
// The number locks (0, 4, 5, 9): the answer as typed.
export const check = (p, k, answer) => ({ right: LOCKS.includes(k) && String(answer ?? '').trim() === String(p.ans[k]) });

// Every other move. g = { done, extra, me, n, now }; nothing is changed
// here: the answer says what to keep (extra, set_done) and what it costs.
export function act(p, g, what, arg = {}) {
  const { done, me, now } = g;
  const n = 1; // (Yozi 2026-12-12: no move needs a second person; a team plays as one alone does)
  const extra = g.extra || {};
  const stage = (k) => (ready(done, k) ? null : { status: 'stage' });
  const wrong = (more = {}) => ({ wrong: true, right: false, ...more });
  const press = (key, k, spot) => together(extra, key, spot, me, n, 2, HOLD_MS, HOLD_MS, now);
  switch (what) {
    case 'dial': { // 1: a dial set and pressed; both pressed together → judged
      const spot = Number(arg.spot), value = Number(arg.value);
      if (stage(1)) return stage(1);
      if (!(spot === 0 || spot === 1) || !Number.isFinite(value)) return null;
      const dials = { ...(extra.dials || {}), [spot]: value };
      const t = press('p1', 1, spot);
      if (!t.open) return { extra: { ...t.extra, dials }, open: false };
      const ok = dials[0] === Number(p.ans[1].slice(0, 2)) && dials[1] === Number(p.ans[1].slice(2));
      if (ok) return { extra: { ...t.extra, dials }, set_done: 1 << 1, open: true, right: true };
      return wrong({ extra: { ...t.extra, p1: {}, dials } });
    }
    case 'strips': { // 2: the order of the six strips
      if (stage(2)) return stage(2);
      const order = Array.isArray(arg.order) ? arg.order.join('') : String(arg.order ?? '');
      return order === p.ans[2] ? { set_done: 1 << 2, right: true } : wrong();
    }
    case 'turn': { // 3: one mirror turned ('/' ⇄ '\'); the light reaching the sensor through red opens the rack
      if (stage(3)) return stage(3);
      const i = Number(arg.i), m = p.board.mirrors[i];
      if (!m || m.fixed) return null;
      const turns = [...(extra.turns || p.board.start)];
      turns[i] = turns[i] === '/' ? '\\' : '/';
      const hit = traceLight(p.board, turns).hit;
      return { extra: { ...extra, turns }, set_done: hit ? 1 << 3 : 0, right: hit };
    }
    case 'handle': { // 6: the rack's two handles, pulled together
      if (stage(6)) return stage(6);
      const spot = Number(arg.spot);
      if (!(spot === 0 || spot === 1)) return null;
      const t = press('p6', 6, spot);
      return { extra: { ...t.extra, rackOpen: extra.rackOpen || t.open }, open: t.open };
    }
    case 'pick': { // 6: the painting taken out; a wrong one sounds the alarm
      if (stage(6)) return stage(6);
      if (!extra.rackOpen) return { status: 'stage' };
      const shape = String(arg.shape ?? '');
      if (!SHAPES.includes(shape)) return null;
      const tried = extra.tried || [];
      if (tried.includes(shape)) return { status: 'bad' };
      if (shape === p.ans[6]) return { set_done: 1 << 6, right: true };
      return wrong({ extra: { ...extra, tried: [...tried, shape] }, penalty_ms: n <= 1 ? GANGNAM.penaltyMs.solo : GANGNAM.penaltyMs.team, lock_ms: GANGNAM.lockMs });
    }
    case 'use': { // 7: the real painting under the UV lamp
      if (stage(7)) return stage(7);
      return arg.item === 'painting' && arg.target === 'uv' ? { set_done: 1 << 7, right: true } : wrong();
    }
    case 'cards': { // 8: the five lot cards, cheapest first
      if (stage(8)) return stage(8);
      const order = Array.isArray(arg.order) ? arg.order.join('') : String(arg.order ?? '');
      return order === p.ans[8] ? { set_done: 1 << 8, right: true } : wrong();
    }
    case 'pack': // 10: the painting and the certificate into the crate, sealed
      if (stage(10)) return stage(10);
      return { extra: { ...extra, packed: true } };
    case 'lift': { // 10: two lift the crate onto the stage (alone: the cart)
      if (stage(10)) return stage(10);
      if (!extra.packed) return { status: 'stage' };
      const spot = Number(arg.spot);
      if (!(spot === 0 || spot === 1)) return null;
      const t = press('p10', 10, spot);
      return { extra: { ...t.extra, onStage: extra.onStage || t.open }, open: t.open };
    }
    case 'strike': { // 10: three strokes of the gavel: sold
      if (stage(10)) return stage(10);
      if (!extra.onStage) return { status: 'stage' };
      const strikes = (extra.strikes || 0) + 1;
      return { extra: { ...extra, strikes }, strikes, set_done: strikes >= 3 ? 1 << 10 : 0 };
    }
    default: return null;
  }
}

export const rules = {
  id: 'gangnam', puzzles: GANGNAM.puzzles, need: NEED, locks: LOCKS, mins: 30, minsSolo: 35, hints: GANGNAM.hints, fee: 5000, fire: GANGNAM.fire,
  makePuzzle, cluesFor, check, act,
};
