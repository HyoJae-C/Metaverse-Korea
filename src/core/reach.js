// Can you walk from (x, z) to (tx, tz), a point on a street? A flood over
// free ground on a 1 m grid, out from (x, z) until it comes within `reach`
// of that point (the street's half width and a little more). Ground walled off by a fence, a wall or a ring of trees runs
// out first. Used to keep today's people out of places nobody can walk to
// (임옥순 inside the zoo's fenced wood, 2026-12-18).
//   blocked(x, z): true where you cannot stand; give it a wider body than
//     a player's (0.6 m) so a 1 m step cannot hop through a thin fence.
//   room: how many cells the flood may cover before it gives up and calls
//     the ground open (a field that wide is no pen).
export function canReach(blocked, x, z, tx, tz, { step = 1, room = 60000, reach = step * 1.6 } = {}) {
  if (blocked(x, z)) return false;
  const far = Math.max(Math.abs(tx - x), Math.abs(tz - z)) / step;
  const half = Math.ceil(far + 150 / step), w = half * 2 + 1;
  const seen = new Uint8Array(w * w), queue = new Int32Array(room + 4);
  let head = 0, tail = 0;
  const c = half * w + half;
  seen[c] = 1; queue[tail++] = c;
  const near = reach * reach;
  while (head < tail) {
    const k = queue[head++], i = k % w, j = (k - i) / w;
    const px = x + (i - half) * step, pz = z + (j - half) * step;
    if ((px - tx) ** 2 + (pz - tz) ** 2 <= near) return true;
    for (let d = 0; d < 4; d++) {
      const a = i + (d === 0 ? 1 : d === 1 ? -1 : 0), b = j + (d === 2 ? 1 : d === 3 ? -1 : 0);
      if (a < 0 || b < 0 || a >= w || b >= w) return true; // (that far out: open ground)
      const n = b * w + a;
      if (seen[n]) continue;
      seen[n] = 1;
      if (blocked(x + (a - half) * step, z + (b - half) * step)) continue;
      if (tail >= room) return true;
      queue[tail++] = n;
    }
  }
  return false;
}
// The nearest point on any street (roads: [{ p: [[x, z], …], w }]): [x, z, width].
export function nearestOnRoads(roads, x, z) {
  let best = null, bd = Infinity;
  for (const r of roads) {
    const p = r.p;
    for (let i = 0; i < p.length - 1; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[i + 1], dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)), qx = x1 + dx * u, qz = z1 + dz * u;
      const d = (qx - x) ** 2 + (qz - z) ** 2;
      if (d < bd) { bd = d; best = [qx, qz, r.w || 0]; }
    }
  }
  return best;
}
