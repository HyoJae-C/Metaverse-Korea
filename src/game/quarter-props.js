// The all-1/4 size (?scale=quarter, core/world-scale.js), step 4 of the move:
// the things on the street go by the people on it, so they are PEOPLE_K times
// today's size: benches, park boards, street gates, market stalls. Pure data
// (the map's landmarks and blockers, changed in place before the city is
// built); loaded with game/quarter-map.js, only with the switch on.
import { PEOPLE_K } from '../core/world-scale.js';

// Map landmarks a person uses, by today's size.
export const PEOPLE_SIZED = new Set(['bench', 'sign', 'fleastall', 'janggitable', 'timecapsule', 'icecream', 'busking']);

const middle = (p) => {
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, size: Math.max(x1 - x0, z1 - z0) };
};

// The street a gate stands over: the nearest point on a road to it, and the
// turn that puts the gate across it (the one nearest to how it stood).
export function gateSpot(roads, l, reach = 14) {
  let best = null;
  for (const r of roads) {
    if (r.base) continue;
    for (let i = 0; i + 1 < r.p.length; i++) {
      const [x1, z1] = r.p[i], [x2, z2] = r.p[i + 1], dx = x2 - x1, dz = z2 - z1;
      if (Math.min(x1, x2) - l.x > reach || l.x - Math.max(x1, x2) > reach || Math.min(z1, z2) - l.z > reach || l.z - Math.max(z1, z2) > reach) continue;
      const len = Math.hypot(dx, dz);
      if (len < 0.5) continue;
      const t = Math.max(0, Math.min(1, ((l.x - x1) * dx + (l.z - z1) * dz) / (len * len)));
      const x = x1 + dx * t, z = z1 + dz * t, d = Math.hypot(l.x - x, l.z - z);
      // a gate faces along its street: a street it stood along is not its own
      const along = Math.abs((dx * Math.sin(l.ry || 0) + dz * Math.cos(l.ry || 0)) / len);
      if (d > reach || along < 0.7 || (best && d >= best.d)) continue;
      const s = dx * Math.sin(l.ry || 0) + dz * Math.cos(l.ry || 0) < 0 ? -1 : 1;
      best = { d, x, z, w: r.w, ry: Math.atan2(dx * s, dz * s) };
    }
  }
  return best;
}

export function quarterProps(map, k = PEOPLE_K) {
  const small = [];
  for (const l of map.landmarks) {
    if (l.type === 'arch') {
      const to = gateSpot(map.roads, l);
      // (w is before the scale: the pillars stand at the street's edges)
      if (to) Object.assign(l, { x: to.x, z: to.z, ry: to.ry, w: Math.min(l.w || 12, (to.w + 0.5) / k) });
      l.sc = [k, k];
      continue;
    }
    if (!PEOPLE_SIZED.has(l.type)) continue;
    if (l.type === 'icecream') l.s = (l.s || 1) * k; // (its model takes s: core/park-art.js)
    else l.sc = [(l.sc?.[0] ?? 1) * k, (l.sc?.[1] ?? l.sc?.[0] ?? 1) * k];
    if (l.reach) l.reach *= k;
    small.push(l);
  }
  // What you bump into shrinks with it.
  map.blockers = (map.blockers || []).map((b) => {
    const m = middle(b.p);
    if (m.size > 4.5) return b;
    const l = small.find((s) => Math.hypot(s.x - m.x, s.z - m.z) < 0.7);
    return l ? { ...b, p: b.p.map(([x, z]) => [l.x + (x - l.x) * k, l.z + (z - l.z) * k]) } : b;
  });
  return map;
}
