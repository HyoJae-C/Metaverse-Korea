// The all-1/4 size (?scale=quarter, core/world-scale.js), step 5 of the move:
// landmarks that were enlarged on purpose (50% or 37.5% of real, to look grand
// beside a bigger person) go down to 1/4 like everything else. Each shrinks
// round its own middle, with its walls, its doors and what belongs to it.
// Pure data, changed in place before the city is built; loaded with
// game/quarter-map.js, only with the switch on.

// type: the landmark in the middle. k: its new size against today's. r: what
// goes with it, by the middle of each thing (m from the landmark). with: other
// landmarks of the place. shops: doors in its walls. solid: whether the plain
// blockers round it are its own (else only its "custom" buildings).
export const SHRUNK = [
  { type: 'tower63', k: 0.5, r: 24, solid: true, shops: true },
  { type: 'heunginjimun', k: 0.5, r: 17, solid: true, with: ['ongseong', 'citywall'] },
  { type: 'sungnyemun', k: 0.5, r: 22, solid: true, with: ['citywall'] },
  { type: 'cathedral', k: 0.5, r: 17, shops: true },
  { type: 'oldstation', k: 2 / 3, r: 6, shops: true },
];

const middle = (p) => {
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
};

// Returns where doors move: at([x, z]) → the new spot, or null (not one of these).
export function shrinkLandmarks(map, list = SHRUNK) {
  const doors = [];
  for (const s of list) for (const l of map.landmarks.filter((o) => o.type === s.type)) {
    const cx = l.x, cz = l.z, near = (x, z) => Math.hypot(x - cx, z - cz) <= s.r;
    const at = ([x, z]) => [cx + (x - cx) * s.k, cz + (z - cz) * s.k];
    const smaller = (b) => ({ ...b, p: b.p.map(at), ...(b.h && { h: b.h * s.k }) });
    map.buildings = map.buildings.map((b) => (b.custom && near(...middle(b.p)) ? smaller(b) : b));
    if (s.solid) map.blockers = map.blockers.map((b) => (near(...middle(b.p)) ? smaller(b) : b));
    for (const o of [l, ...map.landmarks.filter((q) => s.with?.includes(q.type) && near(q.x, q.z))]) {
      o.sc = [(o.sc?.[0] ?? 1) * s.k, (o.sc?.[1] ?? o.sc?.[0] ?? 1) * s.k];
      [o.x, o.z] = at([o.x, o.z]);
    }
    if (s.shops) doors.push((p) => (near(...p) ? at(p) : null));
  }
  return (p) => { for (const d of doors) { const to = d(p); if (to) return to; } return null; };
}
