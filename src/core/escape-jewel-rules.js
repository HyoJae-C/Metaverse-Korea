// Gangnam escape room no. 2 (강남 갤러리 2관): "the Moon of Seoul" (서울의
// 달). The night before a jewel show opens, a team of two to four lifts the
// show's diamond and leaves a magpie-and-tiger scroll in its place. One of
// them is the tiger (호랑이: inside, hands), the rest are magpies (까치: in
// the van outside, eyes and keyboard); together they are the old painting
// of the magpie and the tiger. The two sides see different things, and can
// tell each other without a word: a signal pad sends arrows, shapes, digits.
// Twelve puzzles (bit k of a game's `done`):
//   0 the staff roster's four marks, read through the magpies' code book → the locker's shape dial
//   1 past the guard's torch to the security office (the magpies watch the guard, and can cut a light)
//   2 the camera: the tiger wires the loop, a magpie hacks the right camera (two digits are on a sticker inside)
//   3 the lift: called down and sent up from the van, boarded with the staff card
//   4 the hall floor from the balcony: four marked tiles, read on the magpies' plan → the curator's door
//   5 the scale: weights as heavy as the stone (its number is on the poster, its weight in the catalogue)
//   6 smoke shows the beams: the three at rail height, by the letters on the magpies' map → the breakers
//   7 the rope: a magpie works the winch like a claw machine, the tiger sees how high each beam is
//   8 the glass: the tiger cuts a circle while a magpie holds the case's vibration sensor flat
//   9 the swap: the stone for the pouch within three seconds, while a magpie lures the guard away; the scroll
//  10 the emergency shutter (Yozi 2026-12-13: "something simple the two solve by talking", "and the tiger works something too"):
//     four marks on its panel, which a magpie turns into digits with the code table and types as `shutter open ####`;
//     then the tiger winds the shutter up by its hand crank
//  11 the way out: the tiger runs to the van in the back lane → out
// Hanging the scroll (9) sets the alarm off (Yozi 2026-12-13): from then the clock reads five minutes,
// whatever was left, and whoever is not in the van when it runs out meets the police.
// One left alone (the others gone) plays both sides.
// Pure rules: no three.js, no DOM (the server makes the same answers:
// supabase/129_escape_jewel.sql). `rules` at the end is what the escape
// room frame plays (core/escape-rules.js, LocalRoomEscape).

export const JEWEL = { id: 'jewel', store: 'gangnam-gallery-jewel', item: 'escape-jewel-case', mins: 30, fire: 4, puzzles: 12, hints: 6, minTeam: 2, penaltyMs: 30000, lockMs: 10000 };
export const NEED = [0, 1, 2, 2, 4 + 8, 16, 16, 32 + 64, 128, 256, 512, 1024];
export const ALARM_MS = 300000; // (from the alarm to the police)
export const LOCKS = [0, 4];
export const CRANKS = 8, CRANK_STAGES = 3; // (turns in a lift, and lifts; then the latch) // (turns of the shutter's crank, counted on the tiger's screen)
export const GLYPHS = 8, SHAPES = 4; // (the roster's marks; the locker dial's shapes)
export const WIRES = ['red', 'blue', 'green', 'yellow', 'white'];
export const DIRS = ['u', 'r', 'd', 'l'];
export const WEIGHTS = [1, 2, 3, 5, 10, 20];
export const GRID = 5, TOP = 4, START = { x: 2, z: 4, h: TOP }, GOAL = { x: 2, z: 2, h: 0 };
export const WAVE_MS = 20000, SWAP_MS = 3500, LURE_MS = 20000, LURE_REST = 35000, DARK_MS = 8000, DARKS = 3;
export const GUARD_MS = 16000; // (one sweep of the corridor and back)
// Where the guard's torch is along the corridor (x, metres) at server time `now`: there and back.
export const guardX = (now) => { const u = (((now % GUARD_MS) + GUARD_MS) % GUARD_MS) / GUARD_MS; return -8.5 + 17 * (u < 0.5 ? u * 2 : 2 - u * 2); };
// The low beams the rope must pass (line and height; r2 = the row z 2, c1 = the column x 1): every one has a way through.
const WINCH = ['c11 c21 c31', 'c11 c21 c32', 'c11 c22 c31', 'c11 c22 c32', 'c11 c22 c33', 'c12 c21 c31', 'c12 c21 c32', 'c12 c22 c31', 'c12 c22 c32', 'c12 c22 c33', 'c12 c23 c32', 'c12 c23 c33', 'c13 c22 c31', 'c13 c22 c32', 'c13 c22 c33', 'c13 c23 c32', 'c13 c23 c33', 'r01 c01 c21', 'r02 c11 c23', 'r03 c22 r32', 'r01 c23 c41', 'c02 c13 c23', 'c01 c21 c32', 'c02 c22 c41', 'r13 r22 c23', 'r11 c23 r42', 'c13 r21 c21', 'c13 c21 r42', 'r21 c22 c31', 'r22 c22 c43', 'c21 r32 r42', 'c22 c33 r41'];
export const WINCH_COUNT = WINCH.length;

const shuffle = (a, rnd) => {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
const int = (lo, hi, rnd) => lo + Math.floor(rnd() * (hi - lo + 1));
export const has = (done, k) => ((done >> k) & 1) === 1;
export const ready = (done, k) => !has(done, k) && (done & NEED[k]) === NEED[k];

// Is the cell (x, z) at height h crossed by a beam that is on?
export const crossed = (beams, x, z, h) => beams.some((b) => b.on !== false && b.h === h && (b.line[0] === 'r' ? +b.line[1] === z : +b.line[1] === x));
// The low beams of layout i, mirrored east-west or not.
export function winchBeams(i, mirror) {
  return WINCH[i].split(' ').map((s) => ({ line: s[0] + (mirror && s[0] === 'c' ? 4 - +s[1] : s[1]), h: +s[2] }));
}

// A team's answers (the server's are made the same way: escape_make_jewel).
export function makePuzzle(rnd = Math.random) {
  const book = shuffle([0, 0, 1, 1, 2, 2, 3, 3], rnd); // (mark → shape)
  const roster = shuffle([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 4);
  const wires = shuffle([0, 1, 2, 3, 4], rnd).slice(0, 3);
  const cam = int(1, 4, rnd);
  const code = Array.from({ length: 8 }, () => int(0, 9, rnd)).join('');
  const mask = shuffle([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 2).sort((a, b) => a - b);
  let arrows, cells;
  do {
    arrows = Array.from({ length: 16 }, () => DIRS[int(0, 3, rnd)]);
    cells = shuffle([...Array(16).keys()], rnd).slice(0, 4);
  } while (new Set(cells.map((c) => arrows[c])).size < 2);
  const cat = shuffle(Array.from({ length: 28 }, (_, i) => 11 + i), rnd).slice(0, 8);
  const no = int(1, 8, rnd);
  const low = winchBeams(int(0, WINCH.length - 1, rnd), rnd() < 0.5);
  const free = shuffle(['r0', 'r1', 'r2', 'r3', 'r4', 'c0', 'c1', 'c2', 'c3', 'c4'].filter((l) => !low.some((b) => b.line === l)), rnd).slice(0, 3);
  const sw = shuffle([0, 1, 2, 3, 4, 5], rnd);
  const beams = shuffle([...low, ...free.map((line) => ({ line, h: TOP }))], rnd).map((b, i) => ({ ...b, sw: sw[i] }));
  const high = beams.filter((b) => b.h === TOP).map((b) => b.sw).sort((a, b) => a - b);
  const wave = Array.from({ length: 8 }, () => [int(1, 5, rnd), int(1, 5, rnd)]);
  const phone = String(int(201, 498, rnd));
  const marks = shuffle([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 4), gcode = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], rnd).slice(0, 8); // (the panel's marks; mark → digit)
  const shut = marks.map((g) => gcode[g]).join('');
  const a0 = roster.map((g) => book[g]).join(''), a4 = cells.map((c) => arrows[c]).join('');
  return {
    book, roster, wires, cam, code, mask, arrows, cells, cat, no, beams, high, wave, phone, marks, gcode, shut,
    ans: [a0, null, null, null, a4, null, null, null, null, null, null],
    reveal: [a0, 'go', wires.join(' '), 'lift', a4, String(cat[no - 1]), high.join(' '), 'winch', 'calm', 'lure', shut],
  };
}

const T = (role) => role === 'tiger' || role === 'both', M = (role) => role === 'magpie' || role === 'both';
export const roleOf = (extra, me, n, away = []) => (n <= 1 ? 'both' : extra?.tiger === me ? 'tiger' : extra?.tiger == null || away.includes(extra.tiger) ? 'none' : 'magpie');
// The wave the sensor shows now, and whether the dials cancel it (alone: the van does it itself).
export const waveNow = (p, extra, now) => p.wave[Math.floor(Math.max(0, now - (extra?.t7 || 0)) / WAVE_MS) % p.wave.length];
export const calmNow = (p, extra, n, now) => n <= 1 || (extra?.wave?.[0] === waveNow(p, extra, now)[0] && extra?.wave?.[1] === waveNow(p, extra, now)[1]);
// Is the guard lured away now (alone: he comes and goes by himself, ten seconds each)?
export const luredNow = (extra, n, now) => (n <= 1 ? Math.floor(now / 10000) % 2 === 0 : (extra?.lure || 0) > now);

// What member `me` of n may see: each side its own half.
export function cluesFor(p, done, me, n, { away = [], extra = {}, now = Date.now() } = {}) {
  const role = roleOf(extra, me, n, away), t = T(role), m = M(role), on = (k) => ready(done, k);
  const smoke = !!extra.smoke, beams = p.beams.map((b) => ({ ...b, on: !has(done, 6) || b.h !== TOP }));
  const out = {
    role, tiger: extra.tiger ?? null, gone: n > 1 && extra.tiger != null && away.includes(extra.tiger), sig: extra.sig || null,
    items: extra.items || [], wired: !!extra.wired, lift: extra.lift || 0, board: !!extra.board, smoke, w: extra.w || null,
    dark: extra.dark || 0, darks: DARKS - (extra.darks || 0), swapped: !!extra.swapped, grab: extra.grab || 0, alarm: extra.alarm || 0, unlocked: !!extra.unlocked,
    calm: has(done, 7) && !has(done, 8) ? calmNow(p, extra, n, now) : null,
    lured: has(done, 8) && !has(done, 9) ? luredNow(extra, n, now) : null,
  };
  if (t) {
    if (on(0)) out.roster = p.roster;
    if (on(2)) out.sticker = p.mask.map((i) => p.code[i]);
    if (on(4)) out.cells = p.cells;
    if (on(5)) out.no = p.no;
    if (smoke && !has(done, 7)) out.beams = beams.filter((b) => b.on);
    if (on(10) && !extra.unlocked) out.marks = p.marks;
  }
  if (m) {
    if (on(0)) out.book = p.book;
    if (on(2)) { out.wires = p.wires; out.cam = p.cam; out.masked = [...p.code].map((c, i) => (p.mask.includes(i) ? 'X' : c)).join(''); }
    if (on(4)) out.arrows = p.arrows;
    if (on(5)) out.cat = p.cat;
    if (smoke && !has(done, 7)) out.map = beams.filter((b) => b.on).map((b) => ({ line: b.line, sw: b.sw, ...((extra.lit || []).includes(b.line) ? { h: b.h } : {}) })); // (h: a beam the tiger's torch has found)
    if (has(done, 7) && !has(done, 8)) out.wave = { list: p.wave, t7: extra.t7 || 0, set: extra.wave || [0, 0] };
    if (on(9)) { out.phone = p.phone; out.lure = extra.lure || 0; out.lureAt = extra.lureAt || 0; }
    if (on(10)) out.gcode = p.gcode;
  }
  return out;
}

// A terminal line, judged ({ ...act's answer, out: what the screen prints }).
function terminal(p, g, cmd) {
  const { done, extra, n, now } = g;
  const w = String(cmd || '').trim().toLowerCase().split(/\s+/).slice(0, 4);
  const denied = () => {
    const bad = (extra.bad || 0) + 1, trace = bad % 3 === 0;
    return { extra: { ...extra, bad, lockT: now + JEWEL.lockMs }, wrong: true, penalty_ms: trace ? JEWEL.penaltyMs : 0, out: trace ? 'trace' : 'denied' };
  };
  if ((extra.lockT || 0) > now) return { out: 'locked' }; // (a wrong line locks the keyboard for ten seconds)
  const ok = (more, out) => ({ ...more, extra: { ...extra, ...(more.extra || {}), bad: 0 }, out });
  if (w[0] === 'hack' && /^cam[1-4]$/.test(w[1] || '')) {
    if (!ready(done, 2)) return { out: has(done, 2) ? 'done' : 'offline' };
    if (!extra.wired && n > 1) return { out: 'link' };
    return +w[1][3] === p.cam && w[2] === p.code ? ok({ set_done: 1 << 2 }, 'granted') : denied();
  }
  if (w[0] === 'lift' && (w[1] === 'call' || w[1] === 'go')) {
    if (!ready(done, 3)) return { out: has(done, 3) ? 'done' : 'offline' };
    if (w[1] === 'call') return w[2] === '1' ? ok({ extra: { lift: 1 } }, 'lift1') : denied();
    if (w[2] !== '2') return denied();
    return extra.board ? ok({ set_done: 1 << 3 }, 'lift2') : { out: 'empty' };
  }
  if (w[0] === 'light' && w[1] === 'off') {
    if (!ready(done, 1)) return { out: 'offline' };
    if ((extra.darks || 0) >= DARKS) return { out: 'none' };
    return ok({ extra: { dark: now + DARK_MS, darks: (extra.darks || 0) + 1 } }, 'dark');
  }
  if (w[0] === 'call') {
    if (!ready(done, 9)) return { out: 'offline' };
    if (w[1] !== p.phone) return denied();
    if ((extra.lureAt || 0) + LURE_REST > now) return { out: 'busy' };
    return ok({ extra: { lure: now + LURE_MS, lureAt: now } }, 'ring');
  }
  if (w[0] === 'shutter' && w[1] === 'open') {
    if (!ready(done, 10)) return { out: has(done, 10) ? 'done' : 'offline' };
    if (extra.unlocked) return { out: 'done' };
    if (w[2] !== p.shut) return denied();
    return ok({ extra: { unlocked: true } }, 'shutter');
  }
  return { out: 'unknown' };
}

// A move that is not a typed lock (the frame's rules.act). Nothing is changed
// here: the answer says what to keep (extra, set_done) and what it costs.
export function act(p, g, what, arg = {}) {
  const { done, me, n, now } = g, extra = g.extra || {}, away = g.away || [];
  const role = roleOf(extra, me, n, away), t = T(role), m = M(role);
  const items = extra.items || [], got = (it) => items.includes(it);
  const stage = { status: 'stage' }, alarm = (more = {}) => ({ wrong: true, penalty_ms: JEWEL.penaltyMs, right: false, ...more });
  const wrong = (more = {}) => ({ wrong: true, lock_ms: 3000, right: false, ...more });
  switch (what) {
    case 'role': // (the tiger's mask: the first to take it; again when the tiger is gone)
      if (n <= 1 || (extra.tiger != null && !away.includes(extra.tiger))) return stage;
      return { extra: { ...extra, tiger: me }, right: true };
    case 'sig': { // (the signal pad: a few letters, shown to everyone for a few seconds)
      const v = String(arg.v ?? '').slice(0, 12);
      if (!/^[\w.:-]{1,12}$/.test(v)) return { status: 'bad' };
      return { extra: { ...extra, sig: { v, by: me, at: now, n: (extra.sig?.n || 0) + 1 } } };
    }
    case 'term':
      if (!m) return { status: 'role' };
      return terminal(p, { done, extra, n, now }, arg.cmd);
    case 'caught': // (the torch found the tiger)
      if (!t || !ready(done, 1)) return stage;
      if (extra.dark > now) return { right: true };
      return alarm();
    case 'sneak':
      return t && ready(done, 1) ? { set_done: 1 << 1, right: true } : stage;
    case 'wire':
      if (!t || !ready(done, 2) || extra.wired) return stage;
      if (Array.isArray(arg.order) && arg.order.join() === p.wires.join()) return { extra: { ...extra, wired: true }, set_done: n <= 1 ? 1 << 2 : 0, right: true };
      return wrong();
    case 'find': { // (the smoke can in the cleaner's cart, the rope in the gondola closet)
      const it = arg.what;
      if (!t || !['spray', 'rope'].includes(it) || !has(done, it === 'spray' ? 0 : 3) || got(it)) return stage;
      return { extra: { ...extra, items: [...items, it] }, right: true, found: it };
    }
    case 'card':
      if (!t || !ready(done, 3) || !got('card')) return stage;
      if (n <= 1) return { set_done: 1 << 3, right: true };
      if (extra.lift !== 1) return { right: false, why: 'red' };
      return { extra: { ...extra, board: true }, right: true };
    case 'weigh': {
      if (!t || !ready(done, 5)) return stage;
      const set = [...new Set(Array.isArray(arg.set) ? arg.set.map(Number) : [])].filter((x) => WEIGHTS.includes(x));
      const sum = set.reduce((a, b) => a + b, 0);
      return sum === p.cat[p.no - 1] ? { extra: { ...extra, items: [...items, 'pouch'] }, set_done: 1 << 5, right: true } : wrong({ sum });
    }
    case 'smoke':
      if (!t || !has(done, 4) || has(done, 7) || !got('spray')) return stage;
      return { extra: { ...extra, smoke: true }, right: true };
    case 'laser': {
      if (!t || !ready(done, 6) || !extra.smoke) return stage;
      const set = [...new Set(Array.isArray(arg.set) ? arg.set.map(Number) : [])].sort((a, b) => a - b);
      return set.join() === p.high.join() ? { set_done: 1 << 6, right: true } : alarm();
    }
    case 'hook':
      if (!t || !ready(done, 7) || !got('rope') || extra.w) return stage;
      return { extra: { ...extra, w: { ...START } }, right: true };
    case 'shine': { // (the hanging tiger's torch: the beams through this cell and the four next to it show, with their height, on the magpies' plan)
      if (!t || !ready(done, 7) || !extra.w) return stage;
      const near = (b) => Math.abs(+b.line[1] - (b.line[0] === 'r' ? extra.w.z : extra.w.x)) <= 1;
      const lit = [...new Set([...(extra.lit || []), ...p.beams.filter((b) => b.h !== TOP && near(b)).map((b) => b.line)])].sort();
      return { extra: { ...extra, lit }, right: true, lit: lit.length };
    }
    case 'winch': { // (one step of the claw: l r u d along the rail, down, up)
      if (!m || !ready(done, 7) || !extra.w) return stage;
      const d = { l: [-1, 0, 0], r: [1, 0, 0], u: [0, -1, 0], d: [0, 1, 0], down: [0, 0, -1], up: [0, 0, 1] }[arg.d];
      if (!d) return { status: 'bad' };
      const w = { x: extra.w.x + d[0], z: extra.w.z + d[1], h: extra.w.h + d[2] };
      if (w.x < 0 || w.x >= GRID || w.z < 0 || w.z >= GRID || w.h < 0 || w.h > TOP) return { right: false, why: 'edge', w: extra.w };
      if (crossed(p.beams.filter((b) => b.h !== TOP), w.x, w.z, w.h)) return alarm({ extra: { ...extra, w: { ...START } }, why: 'beam', w: { ...START } });
      const goal = w.x === GOAL.x && w.z === GOAL.z && w.h === GOAL.h;
      return { extra: { ...extra, w, ...(goal ? { t7: now } : {}) }, set_done: goal ? 1 << 7 : 0, right: true, w };
    }
    case 'wave': {
      if (!m || !has(done, 7) || has(done, 8)) return stage;
      const a = Number(arg.a), b = Number(arg.b);
      if (!(a >= 1 && a <= 5 && b >= 1 && b <= 5)) return { status: 'bad' };
      return { extra: { ...extra, wave: [a, b] }, calm: calmNow(p, { ...extra, wave: [a, b] }, n, now) };
    }
    case 'cut':
      if (!t || !ready(done, 8)) return stage;
      if (!calmNow(p, extra, n, now)) return alarm({ why: 'shake' });
      return Number(arg.score) >= 70 ? { set_done: 1 << 8, right: true } : { right: false, why: 'rough' };
    case 'grab':
      if (!t || !ready(done, 9) || extra.swapped || !got('pouch')) return stage;
      return { extra: { ...extra, grab: now }, right: true };
    case 'pouch': {
      if (!t || !ready(done, 9) || extra.swapped || !extra.grab) return stage;
      const late = now - extra.grab > SWAP_MS, seen = !luredNow(extra, n, now);
      if (late || seen) return alarm({ extra: { ...extra, grab: 0 }, why: late ? 'late' : 'seen' });
      return { extra: { ...extra, grab: 0, swapped: true, items: [...items.filter((x) => x !== 'pouch'), 'gem'] }, right: true };
    }
    case 'scroll':
      if (!t || !ready(done, 9) || !extra.swapped) return stage;
      return { extra: { ...extra, w: null, alarm: now }, set_done: 1 << 9, right: true, ends_ms: ALARM_MS }; // (the alarm: five minutes on the clock from now)
    case 'crank': // (the shutter, wound up by hand once its lock is released)
      if (!t || !ready(done, 10) || !extra.unlocked) return stage;
      return { set_done: 1 << 10, right: true };
    case 'board': // into the van, out in the lane
      if (!t || !ready(done, 11)) return stage;
      return { set_done: 1 << 11, right: true };
    default:
      return null;
  }
}
// The locker gives the uniform and the staff card (the frame keeps what check answers).
export function check(p, k, answer, { extra = {} } = {}) {
  if (String(answer) !== p.ans[k]) return { right: false };
  return k === 0 ? { right: true, extra: { ...extra, items: [...(extra.items || []), 'card'] } } : { right: true };
}

export const rules = { ...JEWEL, need: NEED, locks: LOCKS, makePuzzle, cluesFor, check, act };
