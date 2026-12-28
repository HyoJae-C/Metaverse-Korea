// The batting cage in 3D (야구 연습장): the rules, no drawing, so they can be
// unit-tested. Metres and seconds: home plate is (0, 0, 0), the pitching
// machine is towards -z. Free to play (records: core/arcade.js).
import { flightTime } from './arcade.js';
export const HALL = { half: 7.6, top: 8.2, back: -21.5 }; // the nets round the hall
export const BOARD = { x: 0, y: 4.75, w: 5.4, h: 2.7 }; // the HOME RUN board on the back net
export const FEEL = {
  lead: 0.02, // people press a touch before the ball is there
  touch: 0.13, // s: beyond this the bat finds only air
  dx: 0.4, dy: 0.24, // m between where you tapped and the ball
};
export const KINDS = {
  fast: { speed: 1, arch: 0.3, bx: 0, by: 0 },
  curve: { speed: 0.84, arch: 0.45, bx: 0.22, by: 0.4 },
  slider: { speed: 0.93, arch: 0.32, bx: 0.45, by: 0.1 },
  change: { speed: 0.8, arch: 0.42, bx: -0.1, by: 0.15 },
};
export function makePitch(kmh, mix, rand = Math.random) {
  const r = rand(), kind = !mix || r < 0.45 ? 'fast' : r < 0.65 ? 'curve' : r < 0.85 ? 'slider' : 'change', k = KINDS[kind];
  const v = Math.round((kmh + (rand() - 0.5) * 4) * k.speed);
  return { kind, kmh: v, T: flightTime(v), from: [0, 1.5, -17.7], to: [(rand() - 0.5) * 0.36, 0.45 + rand() * 0.36, 0], k };
}
// Where the ball is at u (0 = leaves the machine, 1 = over the plate).
export function ballAt(p, u, out = []) {
  const { from: a, to: b, k } = p, late = u < 1 ? u - u ** 3 : -(u - 1) * 2;
  out[0] = a[0] + (b[0] - a[0]) * u - k.bx * late;
  out[1] = Math.max(0.05, a[1] + (b[1] - a[1]) * u + (k.arch + k.by) * late);
  out[2] = a[2] + (b[2] - a[2]) * u;
  return out;
}
// err: seconds from the ball reaching the plate to your tap (- = early).
// dx, dy: your tap minus the ball, in metres. Early pulls the ball left, late
// pushes it right; tapping under the ball lifts it, over it tops it.
export function strike(err, dx, dy, rand = Math.random) {
  const e = err + FEEL.lead;
  if (Math.abs(e) > FEEL.touch) return { miss: e < 0 ? 'early' : 'late', e };
  if (Math.abs(dx) > FEEL.dx || Math.abs(dy) > FEEL.dy) return { miss: 'place', e };
  const y = dy / FEEL.dy, x = dx / FEEL.dx, t = e / 0.1;
  const q = Math.max(0.2, 1 - 0.4 * y * y - 0.2 * x * x - 0.2 * Math.min(1.6, t * t));
  return { e, q, spray: e * 245 + (rand() - 0.5) * 1.2, launch: 14.5 - dy * 72 + (rand() - 0.5) * 1.2, speed: 25 + 14 * q };
}
// The flight inside the hall, a point every 1/120 s, and what it hit first.
export function fly(hit, from) {
  const dt = 1 / 120, A = (hit.spray * Math.PI) / 180, B = (hit.launch * Math.PI) / 180, p = [...from], pts = [[...p]];
  const v = [Math.sin(A) * Math.cos(B) * hit.speed, Math.sin(B) * hit.speed, -Math.cos(A) * Math.cos(B) * hit.speed];
  let first = null, at = 0, spot = null;
  for (let i = 1; i < 120 * 3.2; i++) {
    v[1] -= 9.81 * dt;
    for (let k = 0; k < 3; k++) p[k] += v[k] * dt;
    const stop = (what) => { if (!first) { first = what; at = i * dt; spot = [...p]; } };
    if (p[1] < 0.05) { p[1] = 0.05; stop('floor'); v[1] = v[1] < -1 ? -v[1] * 0.4 : 0; v[0] *= v[1] ? 0.8 : 0.985; v[2] *= v[1] ? 0.8 : 0.985; }
    if (p[1] > HALL.top) { p[1] = HALL.top; stop('top'); v[1] = -1; v[0] *= 0.3; v[2] *= 0.3; }
    if (Math.abs(p[0]) > HALL.half) { p[0] = Math.sign(p[0]) * HALL.half; stop('side'); v[0] *= -0.08; v[1] *= 0.2; v[2] *= 0.15; }
    if (p[2] < HALL.back) { p[2] = HALL.back; stop('back'); v[2] *= -0.07; v[0] *= 0.15; v[1] *= 0.15; }
    pts.push([...p]);
  }
  return { pts, first, at, spot };
}
// What you see is what you get: the board is a home run, the back net a hit,
// the side nets a foul, the floor or the roof net an out (weak).
export function call(f) {
  if (f.first === 'side') return 'foul';
  if (f.first === 'back') return Math.abs(f.spot[0] - BOARD.x) < BOARD.w / 2 && Math.abs(f.spot[1] - BOARD.y) < BOARD.h / 2 ? 'homerun' : 'hit';
  return f.first === 'floor' && f.at > 0.38 ? 'hit' : 'weak'; // (a low drive that nearly carries is a hit)
}
// How far it would have gone outside, on the scale the game uses today.
export function distance(kind, hit, rand = Math.random) {
  if (kind === 'homerun') return Math.round(100 + Math.max(0, 1 - Math.abs(hit.e) / 0.04) * 14 + Math.max(0, hit.q - 0.7) * 40 + rand() * 6);
  if (kind === 'hit') return Math.round(38 + hit.q * 50 + rand() * 9);
  return 0;
}
