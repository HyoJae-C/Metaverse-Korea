// The husky trail of Rovaniemi (Yozi 12-24: "핀란드에서만 특별활동"): one loop
// through the woods round the whole village, driven with a team of four
// huskies. Pure rules: the way, what lies on it, how the sled runs, when a
// race starts and what time is possible. The looks are core/husky-park.js and
// core/husky-figure.js, the play game/arctic-husky.js; tests/husky-trail.test.mjs.
import * as THREE from 'three';

// Clockwise on the map (north first), from the start arch by the Husky Park.
export const TRAIL = [
  [78, 6], [79, -16], [72, -32], [84, -48], [72, -68], [52, -62], [40, -76], [22, -84], [6, -66], [-12, -66], [-24, -84], [-44, -82], [-52, -64],
  [-72, -66], [-86, -50], [-73, -34], [-76, -18], [-92, -6], [-88, 14], [-73, 22], [-76, 40], [-88, 54], [-74, 72], [-54, 62], [-40, 74], [-20, 86],
  [0, 70], [18, 65], [32, 80], [52, 82], [62, 64], [80, 62], [88, 44], [74, 30],
];
export const HALF = 5; // metres of packed snow each side of the middle
// A cubic B-spline through them: round bends, no corners.
const ROUND = TRAIL.flatMap((_, i) => {
  const [a, b, c, d] = [0, 1, 2, 3].map((k) => TRAIL[(i - 1 + k + TRAIL.length) % TRAIL.length]);
  return [0, 1 / 3, 2 / 3].map((u) => {
    const w = [(1 - u) ** 3 / 6, (3 * u ** 3 - 6 * u * u + 4) / 6, (-3 * u ** 3 + 3 * u * u + 3 * u + 1) / 6, u ** 3 / 6];
    return new THREE.Vector3(a[0] * w[0] + b[0] * w[1] + c[0] * w[2] + d[0] * w[3], 0, a[1] * w[0] + b[1] * w[1] + c[1] * w[2] + d[1] * w[3]);
  });
});
const curve = new THREE.CatmullRomCurve3(ROUND, true, 'centripetal');
curve.arcLengthDivisions = 1200;
export const LAP = curve.getLength();
const N = Math.round(LAP * 2); // a point every half metre, looked up while driving
const PTS = Array.from({ length: N }, (_, i) => { const p = curve.getPointAt(i / N), d = curve.getTangentAt(i / N); return [p.x, p.z, Math.atan2(d.x, d.z)]; });
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// How hard it turns there: radians a metre (+ to the left of the way you drive).
const BEND = PTS.map((_, i) => wrap(PTS[(i + 6) % N][2] - PTS[(i - 6 + N) % N][2]) / 6);

// The spot s metres along, `off` metres to the left of the middle: { x, z, ry, bend }.
export function trailAt(s, off = 0) {
  const u = (((s % LAP) + LAP) % LAP) / LAP * N, i = Math.floor(u) % N, k = u - Math.floor(u), a = PTS[i], b = PTS[(i + 1) % N];
  const ry = a[2] + wrap(b[2] - a[2]) * k;
  return { x: a[0] + (b[0] - a[0]) * k + Math.cos(ry) * off, z: a[1] + (b[1] - a[1]) * k - Math.sin(ry) * off, ry, bend: BEND[i] };
}
// How far (x, z) is from the middle of the trail.
export function trailDist(x, z) {
  let d = Infinity;
  for (let i = 0; i < N; i += 4) d = Math.min(d, Math.hypot(PTS[i][0] - x, PTS[i][1] - z));
  return d;
}

// The metre mark nearest (x, z), looked for only near `s` (so nobody skips a stretch): { s, off }.
export function onTrail(x, z, s) {
  const mid = Math.round(((s % LAP) + LAP) % LAP / LAP * N);
  let best = Infinity, at = mid;
  for (let k = -16; k <= 24; k++) { const i = (mid + k + N) % N, q = Math.hypot(PTS[i][0] - x, PTS[i][1] - z); if (q < best) { best = q; at = k; } }
  const [px, pz, ry] = PTS[(mid + at + N) % N], dx = x - px, dz = z - pz;
  const along = dx * Math.sin(ry) + dz * Math.cos(ry), lap = Math.floor(s / LAP) * LAP;
  return { s: lap + (mid + at) / N * LAP + Math.max(-0.5, Math.min(0.5, along)), off: dx * Math.cos(ry) - dz * Math.sin(ry), ry };
}

// ---- what lies on the trail: snow humps and logs to steer round, bones to pick up ----
// { s, off, x, z, ry, kind: 'hump'|'log'|'bone' }, the same for everyone; none on the first stretch, by the arch, or in a tight bend.
export const THINGS = (() => {
  const out = [], rnd = (i) => { const q = Math.sin(i * 91.7 + 2.3) * 43758.5453; return q - Math.floor(q); };
  const put = (s, off, kind) => { const p = trailAt(s, off); out.push({ s, off, kind, x: p.x, z: p.z, ry: p.ry }); };
  for (let i = 0, s = 50; s < LAP - 35; i++, s += 17 + rnd(i) * 7) {
    const side = rnd(i + 50) < 0.5 ? -1 : 1;
    if (Math.abs(trailAt(s).bend) < 0.045) put(s, side * (0.6 + rnd(i + 90) * 2.4), i % 4 === 3 ? 'log' : 'hump');
    if (i % 3 !== 2) for (const k of [0, 2.6, 5.2]) put(s + 8 + k, -side * (0.4 + rnd(i + 130) * 2.4), 'bone'); // bones lie in threes
  }
  return out;
})();

// ---- the sled: steered freely (Yozi 12-24: "드리프트라던가 스킬도 써서") ----
export const CRUISE = 11.5, FAST = 16, HOWL_V = 18.5, SLOW = 5.5; // m/s: running, a drift's kick, the howl, deep snow
export const GRIP = 0.95, SLIDE = 1.75; // how fast it turns, radians a second: running, drifting
export const TIP = 1.0; // seconds in the snow after a hump or a log
export const LEVELS = [0.55, 1.25, 2.1]; // seconds of drift for a blue, an orange and a purple kick
export const KICK = [0.7, 1.25, 2.0]; // and how long each kick lasts
export const BONES = 9; // bones that fill the howl
export const HOWL = 2.8; // seconds of the howl: fastest, and straight through humps
export class Sled {
  constructor(lane = 0, back = 6) {
    const p = trailAt(LAP - back, lane);
    Object.assign(this, { x: p.x, z: p.z, ry: p.ry, go: p.ry, s: -back, off: lane, v: 0, t: 0, kick: 0, howl: 0, tip: 0, bones: 0, hits: 0, drift: null, done: null, got: new Set() });
  }
  get level() { return this.drift ? LEVELS.filter((q) => this.drift.t >= q).length : 0; }
  // steer: -1 (right) to 1 (left); drift: the button held; howl: just pressed.
  // Returns what happened, in order: 'drift' | 'kick1'-'kick3' | 'howl' | 'hit' | 'smash' | 'bone' | 'finish'.
  tick(dt, { steer = 0, drift = false, howl = false } = {}) {
    const said = [], over = this.done != null;
    steer = Math.max(-1, Math.min(1, steer));
    if (!over) this.t += dt;
    this.tip = Math.max(0, this.tip - dt); this.kick = Math.max(0, this.kick - dt); this.howl = Math.max(0, this.howl - dt);
    // The drift: begun by holding the button in a turn; it keeps its side until let go.
    if (this.drift) {
      const D = this.drift;
      if (!drift || this.tip || over || this.v < 4.5) {
        const n = this.level;
        this.drift = null;
        if (n && !this.tip && !over) { this.kick = Math.max(this.kick, KICK[n - 1]); said.push('kick' + n); }
      } else D.t += dt * (steer * D.side > 0.3 ? 1.15 : 0.8); // (leaning into it charges it sooner)
    } else if (drift && Math.abs(steer) > 0.25 && this.v > 7 && !this.tip && !over) { this.drift = { side: Math.sign(steer), t: 0 }; said.push('drift'); }
    if (howl && this.bones >= BONES && !this.tip && !over) { this.bones = 0; this.howl = HOWL; said.push('howl'); }
    // Turning: the sled's nose (ry); the way it really goes (go) comes after it, late when it slides.
    const D = this.drift, k = Math.min(1, this.v / 5);
    const rate = D ? D.side * (SLIDE * 0.62 + SLIDE * 0.38 * steer * D.side) : steer * GRIP;
    if (!this.tip) this.ry += rate * k * dt;
    this.go += wrap(this.ry - this.go) * Math.min(1, dt * (D ? 3.4 : 9));
    const deep = Math.abs(this.off) > HALF;
    const want = over ? 0 : this.tip ? 1.5 : this.howl ? HOWL_V : deep ? SLOW : this.kick ? FAST : D ? CRUISE * 0.95 : CRUISE;
    this.v += (want - this.v) * Math.min(1, dt * (want > this.v ? (this.kick || this.howl ? 4 : 1.6) : this.tip ? 7 : over ? 1.4 : 2.2));
    this.x += Math.sin(this.go) * this.v * dt; this.z += Math.cos(this.go) * this.v * dt;
    let at = onTrail(this.x, this.z, this.s);
    // Past the deep snow stand the trees: along them, not through; and never the wrong way round.
    const edge = HALF + 1.8;
    if (Math.abs(at.off) > edge) { const p = trailAt(at.s, Math.sign(at.off) * edge); this.x = p.x; this.z = p.z; at.off = Math.sign(at.off) * edge; }
    const turned = wrap(this.ry - at.ry), most = D ? 1.25 : 0.95;
    if (Math.abs(turned) > most) { const fix = (Math.abs(turned) - most) * Math.sign(turned) * Math.min(1, dt * 8); this.ry -= fix; this.go -= fix; }
    this.s = Math.max(this.s - 0.5, at.s); this.off = at.off;
    if (over) return said;
    for (const [i, o] of THINGS.entries()) {
      if (this.got.has(i) || Math.abs(o.s - this.s) > 4) continue;
      const near = Math.hypot(o.x - this.x, o.z - this.z);
      if (o.kind === 'bone') { if (near < 1.5) { this.got.add(i); this.bones = Math.min(BONES, this.bones + 1); said.push('bone'); } }
      else if (near < (o.kind === 'log' ? 1.45 : 1.15)) {
        this.got.add(i);
        if (this.howl) said.push('smash'); else { this.tip = TIP; this.kick = 0; this.drift = null; this.hits++; said.push('hit'); }
      }
    }
    if (this.s >= LAP) { this.done = this.t; said.push('finish'); }
    return said;
  }
}
// Nobody is faster than this (seconds): the server's floor too (supabase/222).
export const FLOOR = Math.floor(LAP / FAST);

// ---- the start: every 20 seconds by the shared clock, so friends who get on in time run together ----
export const EVERY = 20e3, GET_READY = 5e3;
export const nextGo = (now) => Math.ceil((now + GET_READY) / EVERY) * EVERY;
// My lane among those who start with me: [ids] → metres to the left.
export const laneOf = (id, ids) => { const all = [...new Set([...ids, id])].sort(), i = all.indexOf(id) % 4; return [-0.9, 0.9, -2.7, 2.7][i]; };
