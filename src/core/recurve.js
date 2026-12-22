// Olympic-style archery (양궁, recurve) at Modu Archery Field in Ttukseom
// Han River Park. No DOM, so it can be unit-tested and replayed anywhere.
//
// Real numbers (World Archery, outdoor recurve): the target face is 122 cm
// across, ten rings 6.1 cm wide (the 10 is 12.2 cm across, the inner X half
// that), its middle 130 cm above the ground, 70 m from the shooting line.
// The flight is worked out in real metres; the map is real Seoul at 1/4, so
// the field is 17.5 m long on the map, but the targets stand at their real
// size (things people use are people-sized, like benches): only the length
// is drawn at 1/4 (game/recurve-field.js).
//
// Unlike 국궁 (core/archery.js) a recurve has a sight: you put its pin on
// the gold and let go. What makes it hard is what makes it hard for real:
// the pin never stands still (breath, the heartbeat, tired arms the longer
// you hold), the wind pushes the arrow off, a jerky release kicks it to the
// side, and a draw that creeps forward drops the arrow low.
//
// The same inputs always give the same flight (fixed time step, no
// randomness inside fly()), so every screen flies the same arrow.

export const SCALE = 0.25; // game metres per real metre, along the field
export const RANGE = 70; // m, shooting line to the face
export const FACE_R = 0.61; // m: the face's outer edge (122 cm across)
export const RING = 0.061; // m: each ring's width
export const X_R = 0.0305; // m: the inner 10 (X)
export const ARROW_R = 0.0028; // m: half a shaft (an arrow touching a line scores the higher ring)
export const CENTRE_Y = 1.3; // m: the gold's middle above the ground
export const EYE = 1.45; // m: where the arrow leaves (the anchor under the chin)
export const V_FULL = 60; // m/s: an Olympic recurve
const G = 9.8;
const DRAG = 0.0018; // 1/m: a carbon arrow keeps most of its speed over 70 m
const SIDE_DRAG = 0.0024; // 1/m: across, the fletching meets the air much harder
const DT = 1 / 480;

// Arrow speed for how far the string is drawn (1 = to the anchor; past the
// clicker nothing more comes out). A draw that has crept forward is slower.
export function speedFor(draw) {
  const d = Math.max(0, Math.min(1, draw));
  return V_FULL * (0.4 + 0.6 * d);
}

// Fly one arrow. pitch / yaw in radians (yaw + = right), wind across the
// field in m/s (+ = blowing left to right). Returns the path (real metres:
// x right, y up, z downrange; every `every`-th step) and where it crossed
// the face's plane: at = { x, y } from the gold's middle, or null if it fell
// short of the target.
export function fly({ pitch, yaw = 0, draw = 1, wind = 0 }, every = 24) {
  const v = speedFor(draw);
  let x = 0, y = EYE, z = 0;
  let vx = v * Math.cos(pitch) * Math.sin(yaw);
  let vy = v * Math.sin(pitch);
  let vz = v * Math.cos(pitch) * Math.cos(yaw);
  const path = [[x, y, z]];
  let t = 0, n = 0;
  while (t < 6) {
    const rvx = vx - wind;
    const sp = Math.hypot(rvx, vy, vz);
    vx += -SIDE_DRAG * sp * rvx * DT;
    vy += (-G - DRAG * sp * vy) * DT;
    vz += -DRAG * sp * vz * DT;
    const pz = z;
    x += vx * DT; y += vy * DT; z += vz * DT; t += DT;
    if (++n % every === 0) path.push([x, y, z]);
    if (z >= RANGE && pz < RANGE) {
      const f = (RANGE - pz) / (z - pz);
      const ax = x - vx * DT * (1 - f), ay = y - vy * DT * (1 - f);
      const tt = t - DT * (1 - f);
      path.push([ax, ay, RANGE]);
      return { at: { x: ax, y: ay - CENTRE_Y }, t: tt, path };
    }
    if (y <= 0) { path.push([x, 0, z]); return { at: null, t, path }; }
  }
  return { at: null, t, path };
}

// The pitch that puts a full-draw arrow on the gold with no wind: where the
// sight is set (an archer sets it once for 70 m).
let p0 = null;
export function sightPitch() {
  if (p0 != null) return p0;
  let lo = -0.05, hi = 0.15;
  for (let i = 0; i < 50; i++) {
    const m = (lo + hi) / 2;
    const r = fly({ pitch: m }, 1e9);
    if ((r.at ? r.at.y : -9) < 0) lo = m; else hi = m;
  }
  return (p0 = (lo + hi) / 2);
}
// The sight's pin held on a point of the face (metres from the gold's
// middle, + right / up): the bow's aim.
export const aimAt = (ax, ay) => ({ pitch: sightPitch() + ay / RANGE, yaw: ax / RANGE });

// A point on the face → its score: 10..1, 0 off the face (M). The X (inner
// 10) counts 10 and breaks ties. An arrow touching a line takes the higher.
export function score(at) {
  if (!at) return { s: 0, x: false, r: Infinity };
  const r = Math.hypot(at.x, at.y);
  const edge = r - ARROW_R;
  if (edge <= X_R) return { s: 10, x: true, r };
  const n = Math.ceil(edge / RING - 1e-9);
  return { s: n <= 1 ? 10 : Math.max(0, 11 - n), x: false, r };
}
export const label = (sc) => (sc.x ? 'X' : sc.s ? String(sc.s) : 'M');

// The pin's wobble at full draw (radians, real; × RANGE = metres on the
// face): a slow figure eight from breathing and balance, a small jolt at
// each heartbeat, both bigger with a racing heart, and growing once the
// arms tire (after HOLD_EASY seconds). `phase` makes each arrow different.
export const HOLD_EASY = 4;
export const HOLD_TIRED = 9; // from here the draw creeps forward too
export function sway(held, bpm = 72, phase = 0) {
  const k = Math.max(0, held - HOLD_EASY);
  const amp = 0.0011 * (bpm / 72) + Math.min(0.006, k * k * 0.00025);
  const t = held + phase;
  const beat = (t * bpm) / 60;
  const pulse = Math.exp(-((beat - Math.floor(beat)) * 9)) * 0.00025 * (bpm / 72);
  return {
    yaw: amp * (Math.sin(t * 0.9) + 0.35 * Math.sin(t * 2.3 + 1.7)),
    pitch: amp * (0.6 * Math.sin(t * 1.8 + 0.5) + 0.3 * Math.sin(t * 3.1)) + pulse,
  };
}
// How much of the draw is left after holding this long (the clicker would
// have stopped a real archer: here the arrow just comes out slower).
export const drawAfter = (held) => Math.max(0.96, 1 - Math.max(0, held - HOLD_TIRED) * 0.004);

// The kick of letting go (radians): small for a clean release, bigger the
// faster the hand was moving (jerk 0..1). rand: 0..1 numbers.
export function releaseKick(jerk = 0, rand = Math.random) {
  const j = Math.max(0, Math.min(1, jerk));
  const k = 0.00025 + 0.0035 * j;
  return { yaw: (rand() - 0.5) * 2 * k, pitch: (rand() - 0.5) * k };
}

// A seeded stream of 0..1 numbers (the winds of a session, the NPCs' aim).
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
// The wind for each arrow of a session: a base that turns slowly, and gusts.
// Everyone with the seed gets the same winds. m/s, + = left to right.
export function winds(seed, n = 40) {
  const r = rng(seed);
  let base = (r() - 0.5) * 5;
  return Array.from({ length: n }, () => {
    base += (r() - 0.5) * 0.8;
    base = Math.max(-3.5, Math.min(3.5, base));
    return Math.round((base + (r() - 0.5) * 1.4) * 10) / 10;
  });
}

// Where the wind alone would put an arrow aimed at the gold (m on the face):
// what a good archer reads off the flags and aims against.
export function drift(wind) {
  const r = fly({ ...aimAt(0, 0), wind }, 1e9);
  return r.at ? r.at.x : 0;
}

// The field's own archers: how well each reads the wind and holds.
// sd: spread of their aim on the face (m); read: how much of the wind's
// push they aim off (1 = all of it).
export const NPC_LEVELS = {
  club: { sd: 0.16, read: 0.55 },
  pro: { sd: 0.09, read: 0.8 },
  ace: { sd: 0.058, read: 0.92 },
};
// An NPC's arrow: an aim on the face (the same message a player sends).
export function npcAim(level, wind, rand = Math.random) {
  const L = NPC_LEVELS[level] || NPC_LEVELS.pro;
  const g = () => { let s = 0; for (let i = 0; i < 6; i++) s += rand(); return (s - 3) / Math.sqrt(0.5); }; // ~normal
  return { ax: -drift(wind) * L.read + g() * L.sd, ay: g() * L.sd, draw: 1, wind };
}
// The flight of an aim on the face (a player's, an NPC's, someone else's).
export function shoot({ ax, ay, draw = 1, wind = 0, kick = null }) {
  const a = aimAt(ax, ay);
  if (kick) { a.yaw += kick.yaw; a.pitch += kick.pitch; }
  const res = fly({ ...a, draw, wind });
  return { ...res, sc: score(res.at) };
}

// ── A set-system match (individual recurve) ──
// Sets of three arrows each; the higher set total takes 2 set points, a tie
// 1 each; first to 6 wins. At 5-5, one arrow each (shoot-off): nearer the
// middle wins. The two take turns, one arrow at a time; the one behind on
// set points starts the next set (level: they swap).
export const SET_ARROWS = 3, WIN_AT = 6;
export function newMatch() {
  return { sets: [], cur: [[], []], pts: [0, 0], first: 0, turn: 0, shootOff: null, winner: null };
}
// The next to shoot (0 or 1), or null when it's over.
export const whoShoots = (m) => (m.winner != null ? null : m.turn);
// One arrow by `who`: { s, x, r } from score(). Returns the match (changed).
export function matchShot(m, who, sc) {
  if (m.winner != null || who !== m.turn) return m;
  if (m.shootOff) {
    m.shootOff[who] = sc;
    const [a, b] = m.shootOff;
    if (a && b) {
      const da = a.s ? a.r : Infinity, db = b.s ? b.r : Infinity;
      if (da === db) { m.shootOff = [null, null]; m.turn = m.first; return m; } // (exactly level: again)
      m.winner = da < db ? 0 : 1;
      return m;
    }
    m.turn = 1 - who;
    return m;
  }
  m.cur[who].push(sc);
  if (m.cur[0].length < SET_ARROWS || m.cur[1].length < SET_ARROWS) { m.turn = 1 - who; return m; }
  // The set is over.
  const tot = m.cur.map((a) => a.reduce((n, q) => n + q.s, 0));
  const g = tot[0] > tot[1] ? [2, 0] : tot[0] < tot[1] ? [0, 2] : [1, 1];
  m.pts = [m.pts[0] + g[0], m.pts[1] + g[1]];
  m.sets.push({ arrows: m.cur, tot, got: g });
  m.cur = [[], []];
  if (m.pts[0] >= WIN_AT || m.pts[1] >= WIN_AT) { m.winner = m.pts[0] > m.pts[1] ? 0 : 1; return m; }
  m.first = m.pts[0] < m.pts[1] ? 0 : m.pts[1] < m.pts[0] ? 1 : 1 - m.first;
  if (m.pts[0] === 5 && m.pts[1] === 5) m.shootOff = [null, null];
  m.turn = m.first;
  return m;
}
// A set total so far, for the board.
export const setSum = (arr) => arr.reduce((n, q) => n + q.s, 0);

// Real metres from the line → game metres on the field.
export const toGameM = (m) => m * SCALE;
