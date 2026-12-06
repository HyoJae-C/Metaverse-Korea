// Samgyeopsal grilling minigame rules (no DOM, so it can be unit-tested).
// Four slices of pork belly sit on the grill. The side facing down cooks;
// tap a slice to flip it, and serve it once both sides are cooked. Once a
// side is cooked through, how far to take it is taste (Yozi 2026-12-06:
// "just done or golden brown, both are right"): anything from DONE up to
// burnt scores full marks, raw scores less the rawer it is, burnt scores
// zero. The round's score gives a medal.

export const SLICES = 4;
export const DONE = 0.6; // a side is cooked through from here (just done)…
export const GOLDEN = 0.8; // …golden brown here…
export const BURNT = 1.05; // …and burnt past this
export const MEDALS = [
  ['gold', 90, '🥇'],
  ['silver', 75, '🥈'],
  ['bronze', 55, '🥉'],
];
export const MEDAL_REWARD = { gold: 10000, silver: 7000, bronze: 5000 }; // first time each

// One side's score, 0..1, from how cooked it is: full from just done to
// golden and on until it burns, less the rawer it is.
export function sideScore(c) {
  if (c >= BURNT) return 0;
  if (c >= DONE) return 1;
  return Math.max(0, 1 - (DONE - c) / 0.4);
}

// Doneness label for a side: raw, cooking, golden, burnt.
export function doneness(c) {
  if (c >= BURNT) return 'burnt';
  if (c >= GOLDEN - 0.1) return 'golden';
  if (c >= 0.3) return 'cooking';
  return 'raw';
}

export function medalFor(score) {
  return MEDALS.find(([, min]) => score >= min)?.[0] || null;
}
export const medalIcon = (m) => MEDALS.find(([id]) => id === m)?.[2] || '';
export const medalRank = (m) => (m ? 3 - MEDALS.findIndex(([id]) => id === m) : 0); // gold 3 … none 0

export class Grill {
  // rand is injectable for tests. Each slice cooks at its own speed (a side
  // takes about 6 to 9 seconds), so you can't just flip them all at once.
  constructor(rand = Math.random) {
    this.slices = Array.from({ length: SLICES }, () => ({
      sides: [0, 0], // doneness of side A and side B
      down: 0, // which side faces the grill
      rate: 0.09 + rand() * 0.045,
      served: false,
      score: 0,
    }));
    this.time = 0;
  }

  step(dt) {
    this.time += dt;
    for (const s of this.slices) if (!s.served) s.sides[s.down] = Math.min(1.4, s.sides[s.down] + s.rate * dt);
  }

  flip(i) {
    const s = this.slices[i];
    if (s && !s.served) s.down = 1 - s.down;
  }

  // Take a slice off the grill. Returns its score (0..1).
  serve(i) {
    const s = this.slices[i];
    if (!s || s.served) return s?.score ?? 0;
    s.served = true;
    s.score = (sideScore(s.sides[0]) + sideScore(s.sides[1])) / 2;
    return s.score;
  }

  get done() { return this.slices.every((s) => s.served); }

  // Round score 0..100 (served slices only count once all are off).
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
// "<seat index>." then three characters a slice: which side is down (a or b,
// s once served) and how cooked each side is in tenths (base 36, 0..14).
// Coarse on purpose: it changes about four times a second, not every frame.
const LEVEL = (c) => Math.max(0, Math.min(14, Math.round(c * 10))).toString(36);
export function grillSync(seatIndex, grill) {
  if (!grill || seatIndex < 0) return undefined;
  return seatIndex + '.' + grill.slices.map((s) => (s.served ? 's' : s.down ? 'b' : 'a') + LEVEL(s.sides[0]) + LEVEL(s.sides[1])).join('');
}
export function parseGrillSync(v) {
  const m = /^(\d{1,3})\.((?:[abs][0-9a-e]{2}){4})$/.exec(String(v ?? ''));
  if (!m) return null;
  const slices = [];
  for (let i = 0; i < SLICES; i++) {
    const [st, a, b] = m[2].slice(i * 3, i * 3 + 3);
    slices.push({ down: st === 'b' ? 1 : 0, served: st === 's', sides: [parseInt(a, 36) / 10, parseInt(b, 36) / 10] });
  }
  return { seatIndex: +m[1], slices };
}
