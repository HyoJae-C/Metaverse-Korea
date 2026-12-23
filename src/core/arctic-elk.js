// Rovaniemi's wild giant elk (Yozi 12-24: "가끔 길들여지지 않은 거대 엘크가 뜨는데 보면
// 도망가야 해"): when it comes, where it trots, and when it charges. By the
// shared clock, so everyone in the village sees the same elk at the same spot.
// Pure rules; the looks are core/arctic-elk-figure.js, the play game/arctic-elk.js.
import * as THREE from 'three';

export const SLOT = 12 * 60e3; // it comes once in every twelve minutes, at no fixed moment
export const OMEN = 7; // seconds of heavy steps in the woods before it breaks out
export const TROT = 3.6; // m/s (you walk at 4.2 and run at 7)
export const RING = 6.5; // metres round it: stay inside and it charges
export const PATIENCE = 1.9; // seconds you may stay in the ring (half of that right by it)
export const LUNGE = 0.75; // seconds a charge takes; it aims until AIM of them, then runs straight
export const AIM = 0.45;
export const HIT = 1.9; // metres from where the charge ends
export const GRACE = 5; // seconds after fishing, a shift, a seat or a room before it minds you (Yozi 12-24)
export const HEAL = 30; // seconds in the elves' hospital

// Its way: out of the woods in the west, past the campfire and the lake to the
// square, by the wrapping stall, along the houses and back to the woods. Every
// other time the other way round. [x, z, seconds it stops there to paw the snow]
export const WAY = [
  [-58, 11], [-47, 10.4], [-37, 8.4], [-27, 7.6], [-19, 5.6, 2.6], [-14, 5.4], [-9.6, 9.3], [-2, 9], [4.4, 7.4, 2.8], [7.6, 4.4], [13, 3.4], [19.4, -1.6],
  [22, -8.6], [18.6, -14, 2.6], [10, -13], [2, -12.6], [-7, -12.4], [-13, -11.6, 2.4], [-15.4, -6], [-15.6, 0], [-18, 4.6], [-29, 7.2], [-40, 8.8], [-48, 10.4], [-58, 11],
];
const curve = new THREE.CatmullRomCurve3(WAY.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
curve.arcLengthDivisions = 600;
export const WAY_LENGTH = curve.getLength();
// The stops as [metres along, seconds].
const STOPS = (() => {
  const lens = curve.getLengths(600), n = WAY.length - 1;
  return WAY.flatMap(([, , s], i) => (s ? [[lens[Math.round((i / n) * 600)], s]] : []));
})();
export const VISIT = WAY_LENGTH / TROT + STOPS.reduce((a, s) => a + s[1], 0); // seconds from the woods back into them
const hash = (n) => { const s = Math.sin(n * 91.17 + 3.7) * 43758.5453; return s - Math.floor(s); };

// This slot's visit: { start (ms, the omen's first step), back (which way round) }.
export function visitAt(now) {
  const k = Math.floor(now / SLOT);
  return { k, start: k * SLOT + 20e3 + hash(k) * (SLOT - (OMEN + VISIT) * 1000 - 40e3), back: k % 2 === 1 };
}

const at = new THREE.Vector3(), dir = new THREE.Vector3();
// The elk now, or null: { phase: 'omen'|'trot'|'paw', t (seconds since the omen), x, z, ry, go (metres trotted) }.
export function elkAt(now) {
  const v = visitAt(now), t = (now - v.start) / 1000;
  if (t < 0 || t > OMEN + VISIT) return null;
  const first = v.back ? WAY[WAY.length - 1] : WAY[0];
  if (t < OMEN) return { phase: 'omen', t, x: first[0], z: first[1], ry: Math.PI / 2, go: 0, k: v.k };
  let left = t - OMEN, go = 0, phase = 'trot';
  for (const [m, s] of v.back ? [...STOPS].reverse().map(([a, b]) => [WAY_LENGTH - a, b]) : STOPS) {
    const till = (m - go) / TROT;
    if (left < till) break;
    left -= till; go = m;
    if (left < s) { phase = 'paw'; left = 0; break; }
    left -= s;
  }
  go = Math.min(WAY_LENGTH, go + left * TROT);
  const u = v.back ? 1 - go / WAY_LENGTH : go / WAY_LENGTH;
  curve.getPointAt(u, at); curve.getTangentAt(u, dir);
  if (v.back) dir.negate();
  return { phase, t, x: at.x, z: at.z, ry: Math.atan2(dir.x, dir.z), go, k: v.k };
}

// How cross it is with me, 0 to 1 (1: it charges). free: I'm fishing, on a shift,
// sitting or have just stopped, so it leaves me alone.
export function crossness(was, dist, dt, free) {
  if (free || dist > RING) return Math.max(0, was - dt / 1.2);
  return Math.min(1, was + dt / (dist < RING / 2 ? PATIENCE / 2 : PATIENCE));
}

// A charge from the elk at (x, z) towards me: where it is after s seconds, once
// its aim is fixed on (tx, tz). It overshoots a little.
export function lungeAt(x, z, tx, tz, s) {
  const k = Math.min(1, s / LUNGE), e = k * k * (3 - 2 * k);
  return { x: x + (tx - x) * e, z: z + (tz - z) * e, done: k >= 1 };
}
