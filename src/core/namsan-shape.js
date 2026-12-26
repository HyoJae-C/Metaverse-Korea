// Namsan's shape (no three.js, so scripts and tests can use it too): a
// rounded hill on an ellipse (rx, rz) round its foot's centre, h metres
// high, leaning so that its top sits at (px, pz) from that centre, where
// N Seoul Tower stands. Real Namsan's summit is near its west end, with the
// long ridge running east, so the west slope is the steep one.
//
// A point of the hill: (u, v) on the unit disc of the foot, height
// y = h * (1 - u² - v²)^e, and x = rx u + px y/h, z = rz v + pz y/h.
// e is 0.5 by default (a round dome, steep as a wall at its foot); 1.5
// gives a mountain whose slope eases off to nothing at the foot, so a trail
// can start up it gently (scripts/build-namsan-real.mjs).
const lift = (l, s) => (s > 0 ? s ** (l.e || 0.5) : 0);

// The level top round the tower (the summit plaza): l.flat metres all round,
// or the real plaza's outline (l.flatRad: N radii at angles 2πi/N from the
// top, like l.rad; scripts/build-namsan-plaza.mjs).
export function namsanFlat(l, a) {
  const F = l.flatRad;
  if (!F) return l.flat || 0;
  const N = F.length, t = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * N, i = Math.floor(t) % N, f = t - Math.floor(t);
  return F[i] * (1 - f) + F[(i + 1) % N] * f;
}

// The trails' ways up (l.spur, scripts/build-namsan-wall.mjs): { lines:
// [[[x, z, h], ...], ...] from the foot's centre, w }: the city wall
// trail from Baekbeom Square and the trail from Sowol-ro. Within w m of one the ground is eased from the hill's to the trail's
// even climb (cut into the slope where the hill is higher, built up where it
// dips), so the trail goes up at a walkable grade instead of over the
// west side's bumps.
const SPUR_SOFT = 0.04; // m²: (a way's own height holds on it: within a centimetre where another is 10 m off)
// Every stretch of the ways, with the bounds of what it eases (asked for each
// point of the hill's ground).
const stretches = new WeakMap();
function stretchesOf(sp) {
  let out = stretches.get(sp);
  if (!out) {
    out = [];
    for (const L of sp.lines) for (let i = 1; i < L.length; i++) {
      const [x1, z1, h1] = L[i - 1], [x2, z2, h2] = L[i], dx = x2 - x1, dz = z2 - z1;
      out.push({ x1, z1, h1, dx, dz, dh: h2 - h1, l2: dx * dx + dz * dz || 1, x0: Math.min(x1, x2) - sp.w, x9: Math.max(x1, x2) + sp.w, z0: Math.min(z1, z2) - sp.w, z9: Math.max(z1, z2) + sp.w });
    }
    stretches.set(sp, out);
  }
  return out;
}
function spurY(l, x, z, y) {
  const sp = l.spur;
  if (!sp) return y;
  const top = Math.hypot(x - (l.px || 0), z - (l.pz || 0)) - namsanFlat(l, Math.atan2(z - (l.pz || 0), x - (l.px || 0))); // (the summit plaza stays level)
  if (top <= 0) return y;
  // The height eased to: every stretch of a way within w, weighted by
  // closeness, so where ways (or one way's switchbacks) at different heights
  // pass near each other the ground ramps between them instead of stepping
  // where one becomes the nearer (steps of up to 9 m: Yozi 2026-12-05, the sky
  // showed under the city wall by the cable car's upper station).
  let best = Infinity, sw = 0, sh = 0;
  for (const s of stretchesOf(sp)) {
    if (x < s.x0 || x > s.x9 || z < s.z0 || z > s.z9) continue;
    const { x1, z1, h1, dx, dz, dh } = s;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / s.l2));
    const d = Math.hypot(x - x1 - dx * t, z - z1 - dz * t);
    if (d >= sp.w) continue;
    const wt = (1 - d / sp.w) ** 2 / (d * d + SPUR_SOFT);
    sw += wt; sh += wt * (h1 + dh * t);
    if (d < best) best = d;
  }
  if (best >= sp.w) return y;
  const h = sh / sw;
  // (with the real ground, l.dem, the ways up already end level with the plaza)
  const t = l.dem ? best / sp.w : Math.max(best / sp.w, 1 - top / 6), k = t >= 1 ? 1 : t * t * (3 - 2 * t);
  return h + (y - h) * k;
}

// Or a real outline (l.rad): N radii, metres from the top (px, pz), at
// angles 2πi/N (from +x towards +z), so the foot follows the real hill's
// edge (scripts/build-namsan-real.mjs). (u, v) is then a point of the unit
// disc round the top: r = |(u, v)|, along its angle.
export function namsanRadius(l, a) {
  const N = l.rad.length, t = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * N, i = Math.floor(t) % N, f = t - Math.floor(t);
  return l.rad[i] * (1 - f) + l.rad[(i + 1) % N] * f;
}
// Or the real ground (l.dem, scripts/build-namsan-terrain.mjs): { n, k } on
// the same angles as l.rad and n + 1 rings (0 at the level top's edge, n at
// the foot); k[i * (n + 1) + j] is the height there in thousandths of l.h.
function demK(l, r, a) {
  const { n, k } = l.dem, N = l.rad.length;
  const t = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * N, i0 = Math.floor(t) % N, i1 = (i0 + 1) % N, f = t - Math.floor(t);
  const s = Math.min(1, Math.max(0, r)) * n, j0 = Math.min(n - 1, Math.floor(s)), g = s - j0;
  const v = (i, j) => k[i * (n + 1) + j];
  return ((v(i0, j0) * (1 - g) + v(i0, j0 + 1) * g) * (1 - f) + (v(i1, j0) * (1 - g) + v(i1, j0 + 1) * g) * f) / 1000;
}
// The hill's own height at r (0 the level top's edge, 1 the foot) along angle a, before the trails' ways up.
export const namsanShapeY = (l, r, a) => (l.dem && l.rad ? l.h * demK(l, r, a) : l.h * lift(l, 1 - r * r));

// (x, z) from the foot's centre -> how far out from the top, 0..1 (1 at the foot)
// (namsanFlat: the level top round it, for the summit plaza.)
const radial = (l, x, z) => {
  const dx = x - (l.px || 0), dz = z - (l.pz || 0), a = Math.atan2(dz, dx), f = namsanFlat(l, a);
  return Math.max(0, Math.hypot(dx, dz) - f) / (namsanRadius(l, a) - f);
};

export function namsanPoint(l, u, v) {
  if (l.rad) {
    const r = Math.hypot(u, v), R = r ? namsanRadius(l, Math.atan2(v, u)) : 0, f = namsanFlat(l, Math.atan2(v, u));
    const d = f + r * (R - f), k = r ? d / r : 0; // (the level top stretches the inner rings out)
    const x = (l.px || 0) + u * k, z = (l.pz || 0) + v * k;
    return [x, r < 1 ? spurY(l, x, z, namsanShapeY(l, r, Math.atan2(v, u))) : 0, z];
  }
  const k = lift(l, 1 - u * u - v * v);
  return [l.rx * u + (l.px || 0) * k, l.h * k, l.rz * v + (l.pz || 0) * k];
}

// The ground height of the hill at (x, z) from its foot's centre (0 off the hill).
export function namsanGround(l, x, z) {
  if (l.rad) { const r = radial(l, x, z); return r < 1 ? spurY(l, x, z, namsanShapeY(l, r, Math.atan2(z - (l.pz || 0), x - (l.px || 0)))) : 0; }
  let k = 0;
  for (let i = 0; i < 40; i++) {
    const u = (x - (l.px || 0) * k) / l.rx, v = (z - (l.pz || 0) * k) / l.rz;
    const next = lift(l, 1 - u * u - v * v);
    if (Math.abs(next - k) < 1e-6) { k = next; break; }
    k = (k + next) / 2;
  }
  return l.h * k;
}

// Is (x, z) (from the foot's centre) on the hill's foot, with a margin?
export const onNamsan = (l, x, z, m = 0) => {
  if (!l.rad) return (x / (l.rx + m)) ** 2 + (z / (l.rz + m)) ** 2 < 1;
  const dx = x - (l.px || 0), dz = z - (l.pz || 0);
  return Math.hypot(dx, dz) < namsanRadius(l, Math.atan2(dz, dx)) + m;
};
// How far the hill reaches from its foot's centre (for a quick box test).
export const namsanReach = (l) => (l.rad ? Math.max(...l.rad) + Math.hypot(l.px || 0, l.pz || 0) : Math.max(l.rx, l.rz));
