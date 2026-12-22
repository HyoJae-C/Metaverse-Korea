// Samgyeopsal grilling minigame rules (no DOM, so it can be unit-tested).
//
// Two whole strips of pork belly (통삼겹) go on the grill (Yozi 2026-12-06).
// The side facing down cooks. Cut a strip with the scissors and its pieces
// come apart; a piece (or what is still joined) flips as one, and only a
// piece cut free goes on the dish. The scissors work once one side is
// cooked through (stage 4, Yozi). Cut pieces cook faster (CUT_SPEED).
//
// A side cooks through seven stages (Yozi): 1 raw, 2 and 3 still pink,
// 4 cooked through (edible), 5 golden, 6 deep golden, 7 burnt. From 4 it is
// taste ("just done or golden brown, both are right"): 4 to 6 score full
// marks, 7 scores zero, and below 4 less the rawer it is. Stages 1 to 4 go
// slowly, 4 to 7 quickly (Yozi: watch it, then don't look away).
// Doneness is a number of stages, 0 to 7: stage = floor(c) + 1.

export const STRIPS = 2; // whole strips on the grill
export const PIECES = 4; // pieces a strip cuts into
export const SLICES = STRIPS * PIECES; // pieces in all (a strip's are joined until cut)
export const STAGES = 7;
export const DONE = 3; // stage 4 starts: cooked through
export const GOLDEN = 4; // stage 5
export const BURNT = 6; // stage 7
export const MAX = 7;
export const SLOW = [0.36, 0.08]; // stages a second before DONE: base + up to this much more (a strip's own)
export const FAST = [0.75, 0.15]; // …and from DONE on
export const CUT_SPEED = 1.3; // a piece cut from its strip cooks this much faster
export const MEDALS = [
  ['gold', 90, '🥇'],
  ['silver', 75, '🥈'],
  ['bronze', 55, '🥉'],
];
export const MEDAL_REWARD = { gold: 10000, silver: 7000, bronze: 5000 }; // first time each


// One side's score, 0..1, from how cooked it is.
export function sideScore(c) {
  if (c >= BURNT) return 0;
  if (c >= DONE) return 1;
  return Math.max(0, 1 - (DONE - c) / 2);
}

// The stage, 1..7, of a side cooked c.
export const stageOf = (c) => Math.max(1, Math.min(STAGES, Math.floor(c) + 1));

export function medalFor(score) {
  return MEDALS.find(([, min]) => score >= min)?.[0] || null;
}
export const medalIcon = (m) => MEDALS.find(([id]) => id === m)?.[2] || '';
export const medalRank = (m) => (m ? 3 - MEDALS.findIndex(([id]) => id === m) : 0); // gold 3 … none 0

export class Grill {
  // rand is injectable for tests. Each strip cooks at its own speed, so the
  // two can't just be turned together.
  constructor(rand = Math.random) {
    this.slices = [];
    for (let k = 0; k < STRIPS; k++) {
      const u = rand();
      for (let p = 0; p < PIECES; p++) {
        this.slices.push({
          strip: k, piece: p,
          sides: [0, 0], // doneness of side A and side B
          down: 0, // which side faces the grill
          slow: SLOW[0] + u * SLOW[1], fast: FAST[0] + u * FAST[1],
          served: false,
          score: 0,
        });
      }
    }
    this.seams = new Array(STRIPS * (PIECES - 1)).fill(false); // cut between piece p and p + 1 of a strip
    this.time = 0;
  }

  seamIndex(strip, p) { return strip * (PIECES - 1) + p; }
  // The pieces joined to piece i (itself included), in order.
  group(i) {
    const s = this.slices[i];
    if (!s) return [];
    const base = s.strip * PIECES;
    let a = s.piece, b = s.piece;
    while (a > 0 && !this.seams[this.seamIndex(s.strip, a - 1)]) a--;
    while (b < PIECES - 1 && !this.seams[this.seamIndex(s.strip, b)]) b++;
    const out = [];
    for (let p = a; p <= b; p++) out.push(base + p);
    return out;
  }

  step(dt) {
    this.time += dt;
    for (let i = 0; i < this.slices.length; i++) {
      const s = this.slices[i];
      if (s.served) continue;
      const c = s.sides[s.down];
      const cutBoost = this.group(i).length < PIECES ? CUT_SPEED : 1;
      s.sides[s.down] = Math.min(MAX, c + (c < DONE ? s.slow : s.fast) * cutBoost * dt);
    }
  }

  // Whether strip k can be cut between piece p and p + 1: not yet, and
  // only once one side of both is cooked through (Yozi: from stage 4).
  canCut(strip, p) {
    if (strip < 0 || strip >= STRIPS || p < 0 || p >= PIECES - 1 || this.seams[this.seamIndex(strip, p)]) return false;
    const a = this.slices[strip * PIECES + p], b = this.slices[strip * PIECES + p + 1];
    return Math.max(...a.sides) >= DONE && Math.max(...b.sides) >= DONE;
  }
  // Cut there. Returns whether it was cut now.
  cut(strip, p) {
    if (!this.canCut(strip, p)) return false;
    this.seams[this.seamIndex(strip, p)] = true;
    return true;
  }

  // Turn piece i over, with what is still joined to it.
  flip(i) {
    const s = this.slices[i];
    if (!s || s.served) return;
    const down = 1 - s.down;
    for (const j of this.group(i)) this.slices[j].down = down;
  }

  // Take piece i off the grill, once it is cut free. Returns its score
  // (0..1), or null while it is still joined to another piece.
  serve(i) {
    const s = this.slices[i];
    if (!s) return null;
    if (s.served) return s.score;
    if (this.group(i).length > 1) return null;
    s.served = true;
    s.score = (sideScore(s.sides[0]) + sideScore(s.sides[1])) / 2;
    return s.score;
  }

  get done() { return this.slices.every((s) => s.served); }

  // Round score 0..100.
  get score() { return Math.round((this.slices.reduce((a, s) => a + s.score, 0) / SLICES) * 100); }
}

// Medals kept on this device (and in the cloud save): { grill: 'gold' }.
const MEDAL_KEY = 'mk.medals';
export class Medals {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    try { this.m = JSON.parse(storage?.getItem(MEDAL_KEY) || '{}') || {}; } catch { this.m = {}; }
  }
  best(game) { return this.m[game] || null; }
  // Records a medal; returns the coins earned for medals better than before.
  add(game, medal) {
    const before = medalRank(this.m[game]), now = medalRank(medal);
    if (now <= before) return 0;
    let coins = 0;
    for (const [id] of MEDALS) if (medalRank(id) > before && medalRank(id) <= now) coins += MEDAL_REWARD[id];
    this.m[game] = medal;
    try { this.storage?.setItem(MEDAL_KEY, JSON.stringify(this.m)); } catch { /* storage blocked */ }
    return coins;
  }
}

// What others in the restaurant see of our grill (the player state's "gr"):
// "<seat index>." then the cuts (two hex digits, a bit a cut line), then
// three characters a piece: which side is down (a or b, s once served) and
// each side's doneness in half stages (base 36, 0..14); then "h" and a
// strip's number while our tongs hold it. Coarse on purpose: it changes a
// few times a second, not every frame.
const LEVEL = (c) => Math.max(0, Math.min(14, Math.floor(c * 2))).toString(36);
export function grillSync(seatIndex, grill, hold = null) {
  if (!grill || seatIndex < 0) return undefined;
  const cuts = grill.seams.reduce((a, on, n) => a | (on ? 1 << n : 0), 0);
  return seatIndex + '.' + cuts.toString(16).padStart(2, '0') + grill.slices.map((s) => (s.served ? 's' : s.down ? 'b' : 'a') + LEVEL(s.sides[0]) + LEVEL(s.sides[1])).join('') + (hold != null && hold >= 0 && hold < STRIPS ? 'h' + hold : '');
}
const SYNC_RE = new RegExp(`^(\\d{1,3})\\.([0-9a-f]{2})((?:[abs][0-9a-e]{2}){${SLICES}})(?:h(\\d))?$`);
export function parseGrillSync(v) {
  const m = SYNC_RE.exec(String(v ?? ''));
  if (!m) return null;
  const cuts = parseInt(m[2], 16);
  if (cuts >= 1 << (STRIPS * (PIECES - 1))) return null;
  const seams = Array.from({ length: STRIPS * (PIECES - 1) }, (_, n) => !!(cuts & (1 << n)));
  const slices = [];
  for (let i = 0; i < SLICES; i++) {
    const [st, a, b] = m[3].slice(i * 3, i * 3 + 3);
    slices.push({ strip: Math.floor(i / PIECES), piece: i % PIECES, down: st === 'b' ? 1 : 0, served: st === 's', sides: [parseInt(a, 36) / 2, parseInt(b, 36) / 2] });
  }
  const hold = m[4] != null && +m[4] < STRIPS ? +m[4] : null;
  return { seatIndex: +m[1], seams, slices, hold };
}
