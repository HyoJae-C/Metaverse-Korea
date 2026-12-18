// Korean traditional archery (국궁) at Hwanghakjeong, no DOM so it can be
// unit-tested and re-run anywhere.
//
// The flight is worked out in REAL metres, like a real 각궁 shot: the target
// stands 145 m from the shooting line (사대) and an arrow leaves at about
// 52 m/s on a high arc (12 m up), in the air for about three seconds. The game map is
// real Seoul at 1/4, so the screen draws the same path scaled by SCALE (the
// target is 36 m away there) and the arc keeps its real shape.
//
// There is no sight, as on a real bow: the archer points the arrow tip
// somewhere on or above the target (pitch, yaw) and has to learn how far to
// hold over, and read the wind off the flags. How far the string is drawn
// changes the speed (a short draw falls short). Holding a full draw too long
// makes the arms shake, and letting go adds a small kick to the side.
//
// The same inputs always give the same flight (fixed time step, no
// randomness inside fly()), so a round can be checked by flying it again.

export const SCALE = 0.25; // game metres per real metre (the map's 1/4)
export const RANGE = 145; // m, shooting line to target face (real)
// 과녁: 6자 6치 wide × 8자 8치 tall (1자 ≈ 30.3 cm), standing on the ground.
export const TARGET_W = 2.0;
export const TARGET_H = 2.67;
export const ARROWS = 5; // one round (1순) is five arrows
export const EYE = 1.5; // m, where the arrow leaves the bow (real)
export const V_FULL = 52; // m/s at a full draw (만작) of a 각궁
const G = 9.8;
const DRAG = 0.0004; // 1/m: a light bamboo arrow loses speed slowly
const SIDE_DRAG = 0.004; // 1/m: sideways the arrow is pushed much harder (3 m/s of wind ≈ 3 m of drift)
const DT = 1 / 240;

// Arrow speed for how far the string is drawn (0 = not at all, 1 = 만작).
// Past a full draw nothing more comes out of the bow.
export function speedFor(draw) {
  const d = Math.max(0, Math.min(1, draw));
  return V_FULL * (0.35 + 0.65 * d);
}

// Fly one arrow. pitch / yaw in radians (yaw + = right), wind in m/s
// (+ = blowing left to right, - = right to left; along the range is
// ignored, it only changes the carry a little). Returns the path (every
// `every`-th step, real metres: x right, y up, z downrange) and where it
// ended: { hit, at: {x, y} on the target face if it got there, z, t }.
export function fly({ pitch, yaw = 0, draw = 1, wind = 0 }, every = 8) {
  const v = speedFor(draw);
  let x = 0, y = EYE, z = 0;
  let vx = v * Math.cos(pitch) * Math.sin(yaw);
  let vy = v * Math.sin(pitch);
  let vz = v * Math.cos(pitch) * Math.cos(yaw);
  const path = [[x, y, z]];
  let t = 0, n = 0, cross = null;
  while (t < 8) {
    const rvx = vx - wind; // the air moves with the wind
    const sp = Math.hypot(rvx, vy, vz);
    vx += -SIDE_DRAG * sp * rvx * DT; // fletching turns the arrow into the air it meets
    vy += (-G - DRAG * sp * vy) * DT;
    vz += -DRAG * sp * vz * DT;
    const pz = z;
    x += vx * DT; y += vy * DT; z += vz * DT; t += DT;
    if (++n % every === 0) path.push([x, y, z]);
    if (z >= RANGE && pz < RANGE) {
      // At the target face: where did it cross?
      const f = (RANGE - pz) / (z - pz);
      const ax = x - vx * DT * (1 - f), ay = y - vy * DT * (1 - f);
      cross = { x: ax, y: ay };
      const hit = Math.abs(ax) <= TARGET_W / 2 && ay >= 0 && ay <= TARGET_H;
      if (hit) { path.push([ax, ay, RANGE]); return { hit, at: cross, z: RANGE, x: ax, t, path }; }
    }
    // Missed: it flies on over or past the target and lands (in the 무겁 behind it).
    if (y <= 0) { path.push([x, 0, z]); return { hit: false, at: cross, z, x, t, path }; }
  }
  return { hit: false, at: cross, z, x, t, path };
}

// The pitch that drops a full-draw arrow on the target's middle with no
// wind: what an archer learns by shooting. Used by tests and the hint.
export function pitchForCentre(draw = 1) {
  let lo = 0, hi = 0.6;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    const r = fly({ pitch: m, draw }, 1e9);
    const y = r.at ? r.at.y : -1;
    if (y < TARGET_H / 2) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}

// Arms shaking at full draw: none for the first HOLD_EASY seconds, then
// growing. Returns an offset in radians {pitch, yaw}; `phase` keeps two
// screens in step.
export const HOLD_EASY = 2.5;
export function shake(held, phase = 0) {
  const k = Math.max(0, held - HOLD_EASY);
  const amp = 0.0009 + Math.min(0.012, k * k * 0.0016);
  const t = held + phase;
  return {
    pitch: amp * (Math.sin(t * 5.1) + 0.6 * Math.sin(t * 12.7 + 1)),
    yaw: amp * (Math.sin(t * 4.3 + 2) + 0.6 * Math.sin(t * 11.3)),
  };
}

// The kick of letting go: the thumb ring (깍지) rolling off the string.
// A small random yaw, bigger the jerkier the release (0 = clean, 1 = snatched).
export function releaseKick(jerk = 0, rand = Math.random) {
  return (rand() - 0.5) * (0.0012 + 0.004 * Math.max(0, Math.min(1, jerk)));
}

// Wind for a round: a base direction and strength, gusting a little each
// arrow. Seeded so every arrow of a round can be replayed.
export function roundWind(seed) {
  let s = seed >>> 0 || 1;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const base = (r() - 0.5) * 6; // -3 .. 3 m/s
  return Array.from({ length: ARROWS }, () => Math.round((base + (r() - 0.5) * 1.6) * 10) / 10);
}

// A round's result: hits (관중) and whether all five hit (몰기).
export function roundResult(hits) {
  const n = hits.filter(Boolean).length;
  return { hits: n, molgi: n === ARROWS };
}

// Real metres → game metres, measured from the shooting line.
export const toGameM = (m) => m * SCALE;
