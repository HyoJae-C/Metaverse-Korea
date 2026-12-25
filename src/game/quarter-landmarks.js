// The all-1/4 size (?scale=quarter, core/world-scale.js), step 5 of the move:
// landmarks that were enlarged on purpose (50% or 37.5% of real, to look grand
// beside a bigger person) go down to 1/4 like everything else. Each shrinks
// round its own middle, with its walls, its doors and what belongs to it.
// Pure data, changed in place before the city is built; loaded with
// game/quarter-map.js, only with the switch on.

import { PLACES, inPlace, placeNow, placeOf } from '../core/shrunk-places.js';
import { PEOPLE_SIZED } from './quarter-props.js';

// type: the landmark in the middle. k: its new size against today's. r: what
// goes with it, by the middle of each thing (m from the landmark). with: other
// landmarks of the place. shops: doors in its walls (a number: this far out). solid: whether the plain
// blockers round it are its own (else only its "custom" buildings).
export const SHRUNK = [
  { type: 'tower63', k: 0.5, r: 24, solid: true, shops: true },
  { type: 'heunginjimun', k: 0.5, r: 17, solid: true, with: ['ongseong', 'citywall'] },
  { type: 'sungnyemun', k: 0.5, r: 22, solid: true, with: ['citywall'] },
  { type: 'cathedral', k: 0.5, r: 17, shops: true },
  { type: 'oldstation', k: 2 / 3, r: 6, shops: true },
  { type: 'haneultower', k: 0.5, r: 10, shops: 20 }, // (its podium: hugTower below)
];

const middle = (p) => {
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
};

// Modu Tower's podium is a crescent round the tower: its outer edge is the
// real podium's and stays, its inner edge follows the smaller tower in.
function hugTower(map) {
  const t = map.landmarks.find((l) => l.type === 'haneultower');
  if (!t) return;
  const pull = (p, [cx, cz]) => p.map(([x, z]) => (Math.hypot(x - cx, z - cz) < 20 ? [cx + (x - cx) / 2, cz + (z - cz) / 2] : [x, z]));
  const crescent = (p, [cx, cz]) => p.every(([x, z]) => Math.hypot(x - cx, z - cz) < 28);
  for (const b of map.buildings) if (b.approx && b.custom && crescent(b.p, [t.x, t.z])) b.p = pull(b.p, [t.x, t.z]);
  for (const l of map.landmarks) if (l.type === 'haneulstore') l.blocks = l.blocks.map((b) => { const c = [t.x - l.x, t.z - l.z]; return crescent(b.p, c) ? { ...b, p: pull(b.p, c) } : b; });
}

// A whole place (core/shrunk-places.js): all of it that is its own, grounds
// and walls too. The boards and benches on it move and shrink with the people
// (game/quarter-props.js).
function shrinkPlaces(map) {
  for (const place of PLACES) {
    const { k, point } = placeOf(place.id, true);
    const mine = (p) => inPlace(place, middle(p));
    const smaller = (o) => ({ ...o, p: o.p.map(point), ...(o.h && { h: o.h * k }) });
    // (its own buildings: "custom", or made for it with a reason)
    map.buildings = map.buildings.map((b) => ((b.custom || b.why) && mine(b.p) ? smaller(b) : b));
    map.blockers = map.blockers.map((b) => (mine(b.p) ? smaller(b) : b));
    if (map.areas) map.areas = map.areas.map((a) => (mine(a.p) ? smaller(a) : a));
    for (const o of [...map.landmarks, ...(map.pois || [])]) {
      if (!Number.isFinite(o.x) || !inPlace(place, [o.x, o.z])) continue;
      [o.x, o.z] = point([o.x, o.z]);
      if (!o.type || PEOPLE_SIZED.has(o.type)) continue;
      o.sc = [(o.sc?.[0] ?? 1) * k, (o.sc?.[1] ?? o.sc?.[0] ?? 1) * k];
      o.shrunk = k;
      if (o.clear) o.clear *= k;
      if (o.type === 'maitreya') o.h *= 0.75; // (the statue was 50%, its plaza 37.5%)
    }
  }
}

// N Seoul Tower's summit shrinks by its own number (core/namsan-tower.js
// NAMSAN_SUMMIT); only the tower's door is in the shops' list.
function namsanDoor(map) {
  const l = map.landmarks.find((o) => o.type === 'namsan'), x = l && l.x + l.px, z = l && l.z + l.pz;
  return (p) => (l && Math.hypot(p[0] - x, p[1] - z) < 14 ? [x + ((p[0] - x) * 2) / 3, z + ((p[1] - z) * 2) / 3] : null);
}

// Returns where doors move: at([x, z]) → the new spot, or null (not one of these).
export function shrinkLandmarks(map, list = SHRUNK) {
  const doors = [namsanDoor(map)];
  hugTower(map);
  shrinkPlaces(map);
  doors.push((p) => (PLACES.some((q) => inPlace(q, p)) ? placeNow(p, true) : null));
  for (const s of list) for (const l of map.landmarks.filter((o) => o.type === s.type)) {
    const cx = l.x, cz = l.z, near = (x, z) => Math.hypot(x - cx, z - cz) <= s.r;
    const at = ([x, z]) => [cx + (x - cx) * s.k, cz + (z - cz) * s.k];
    const smaller = (b) => ({ ...b, p: b.p.map(at), ...(b.h && { h: b.h * s.k }) });
    map.buildings = map.buildings.map((b) => (b.custom && near(...middle(b.p)) ? smaller(b) : b));
    if (s.solid) map.blockers = map.blockers.map((b) => (near(...middle(b.p)) ? smaller(b) : b));
    for (const o of [l, ...map.landmarks.filter((q) => s.with?.includes(q.type) && near(q.x, q.z))]) {
      o.sc = [(o.sc?.[0] ?? 1) * s.k, (o.sc?.[1] ?? o.sc?.[0] ?? 1) * s.k];
      [o.x, o.z] = at([o.x, o.z]);
      o.shrunk = s.k; // (for what stands so many metres from it)
    }
    if (s.shops) doors.push((p) => (Math.hypot(p[0] - cx, p[1] - cz) <= (s.shops === true ? s.r : s.shops) ? at(p) : null));
  }
  return (p) => { for (const d of doors) { const to = d(p); if (to) return to; } return null; };
}
