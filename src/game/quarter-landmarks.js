// The all-1/4 size (?scale=quarter, core/world-scale.js), step 5 of the move:
// landmarks that were enlarged on purpose (50% or 37.5% of real, to look grand
// beside a bigger person) go down to 1/4 like everything else. Each shrinks
// round its own middle, with its walls, its doors and what belongs to it.
// Pure data, changed in place before the city is built; loaded with
// game/quarter-map.js, only with the switch on.

import { PLACES, inPlace, placeNow, placeOf } from '../core/shrunk-places.js';
import { PEOPLE_K } from '../core/world-scale.js';
import { pointInPoly } from '../core/collision.js';
import { FARM_HOUSE, farmToWorld } from '../core/farm-site.js';
import { PEOPLE_SIZED } from './quarter-props.js';
import { lowerOutsides } from './quarter-outsides.js';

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
  // Seonjeongneung: what stands at the tombs, each on its real spot.
  { type: 'royaltomb', k: 0.5, r: 5, solid: true },
  { type: 'jeongjagak', k: 0.5, r: 3, solid: true },
  { type: 'hongsalmun', k: 0.5, r: 3, solid: true },
  { type: 'bigak', k: 0.5, r: 1.5, solid: true },
  { type: 'tombhall', k: 0.5, r: 1.5, solid: true },
  { type: 'palacegate', mark: 'sp', k: 0.5, r: 7, solid: true }, // Daehanmun (its wall reaches on to it: pathsAndWalls)
  // Gwanghwamun Square's two statues stood at their real height (10 and 17 m).
  { type: 'statue', k: 0.25, r: 10, solid: true },
  { type: 'bluehouse', k: 0.5, r: 20, solid: true }, // (50%)
  { type: 'peacegate', k: 0.35, r: 16, solid: true }, // (real: 62 m wide, 24 m high)
  { type: 'lonetree', k: 0.3, r: 2, solid: true },
  { type: 'cgpgate', k: 0.35, r: 8, solid: true },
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

// The tombs' stone paths, half as wide and on to the smaller hall's platform;
// the stone walls of the palaces and shrines, 50% of the real height (the
// two big palaces' own files have theirs: they say how thick).
function pathsAndWalls(map) {
  const halls = map.landmarks.filter((l) => l.type === 'jeongjagak');
  for (const l of map.landmarks) {
    if (l.type === 'chamdo') {
      const [a, b] = [l.p.at(-2), l.p.at(-1)], hall = halls.find((h) => Math.hypot(h.x - b[0], h.z - b[1]) < 8), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const on = hall ? hall.base[1] / 4 : 0; // (its front edge steps back this far)
      l.w *= 0.5;
      l.p = [...l.p.slice(0, -1), [b[0] + ((b[0] - a[0]) / len) * on, b[1] + ((b[1] - a[1]) / len) * on]];
    } else if (l.type === 'wall' && !l.t) { l.h = (l.h || 4) * 0.5; l.t = 0.7; } else if (l.type === 'bluegate') l.up = (l.up || 0.5) * 0.5;
    else if (l.type === 'bhfence') l.sc = [1, 0.5];
  }
  // Daehanmun: a piece of wall each side, where the bigger gate stood.
  const gate = map.landmarks.find((l) => l.type === 'palacegate' && l.sp);
  if (gate) for (const s of [-1, 1]) {
    const [x, z0, z1] = [gate.x, gate.z + s * 2.4, gate.z + s * 5.3];
    map.landmarks.push({ type: 'wall', h: 1.5, t: 0.7, p: [[x, z0], [x, z1], [x + 1.3, z1]], sp: 1 });
    map.blockers.push({ p: [[x - 0.5, z0], [x + 0.5, z0], [x + 0.5, z1], [x - 0.5, z1]], sp: 1, wall: 1 });
  }
}

// Seoul Botanic Park's greenhouse (50%, a little west of its real spot to
// clear the road) goes back to its real spot and size. Its inside is laid out
// at the old size and drawn at l.k (game/botanic-site.js); the garden round
// it, given from the greenhouse's middle, stays where it is.
export function realGreenhouse(map) {
  const l = map.landmarks.find((o) => o.type === 'botanic'), offset = map.meta?.districts?.find((d) => d.id === 'magok')?.offset;
  if (!l || !offset || l.k) return null;
  const from = [l.x, l.z], r = l.r, k = l.realR / l.r, to = [l.real[0] + offset[0], l.real[1] + offset[1]], dx = from[0] - to[0], dz = from[1] - to[1];
  const spot = ([x, z, ...rest]) => [x + dx, z + dz, ...rest];
  for (const key of ['trees', 'beds', 'reeds', 'benches', 'deck']) if (l[key]) l[key] = l[key].map(spot);
  for (const key of ['fields', 'bridges']) if (l[key]) l[key] = l[key].map((p) => p.map(spot));
  Object.assign(l, { x: to[0], z: to[1], r: l.realR, k });
  // (the walks to its doors go on to where they are now)
  for (const d of l.doors) {
    const c = Math.cos(d.a), s = Math.sin(d.a);
    map.roads?.push({ k: 'walk', w: d.w * k, d: 'magok', p: [[from[0] + c * (r + 1.5), from[1] + s * (r + 1.5)], [to[0] + c * l.r, to[1] + s * l.r]] });
  }
  return (p) => (Math.hypot(p[0] - from[0], p[1] - from[1]) < r + 4 ? [to[0] + (p[0] - from[0]) * k, to[1] + (p[1] - from[1]) * k] : null);
}

// Gimpo's planes and runway widths (50%): the parked planes keep their noses
// at the jet bridges.
export function realPlanes(map) {
  const l = map.landmarks.find((o) => o.type === 'gimpoairport');
  if (!l || l.k) return;
  l.k = 0.5;
  for (const r of Object.values(l.runways)) r.w *= l.k;
  for (const s of l.stands) s.v += l.plane.len / 4;
  for (const s of l.intlStands || []) s.u -= l.plane.len / 4;
  l.plane = { ...l.plane, len: l.plane.len * l.k, span: l.plane.span * l.k, h: l.plane.h * l.k };
}

// Banpo Bridge, 60% as wide as today, as the big roads are
// (game/quarter-map.js); its piers stand just outside Jamsu Bridge's road
// under it, and its fountain's nozzles at its edges (core/rainbow-jets.js).
export const BANPO_W = 13.4;
function narrowBanpo(map) {
  for (const l of map.landmarks) if (l.type === 'banpobridge' && l.wRamp) { l.w = BANPO_W; l.wRamp *= 0.6; }
}

// A whole place (core/shrunk-places.js): all of it that is its own, grounds
// and walls too. The boards and benches on it move and shrink with the people
// (game/quarter-props.js).
function shrinkPlaces(map) {
  for (const place of PLACES) {
    const { k, point } = placeOf(place.id, true);
    const mine = (o) => (place.d ? o.d === place.d : inPlace(place, middle(o.p)));
    const smaller = (o) => ({ ...o, p: o.p.map(point), ...(o.h && { h: o.h * k }) });
    // (its own buildings: "custom", or made for it with a reason)
    map.buildings = map.buildings.map((b) => ((b.custom || b.why || place.d) && mine(b) ? smaller(b) : b));
    map.blockers = map.blockers.map((b) => (mine(b) ? smaller(b) : b));
    if (map.areas) map.areas = map.areas.map((a) => (mine(a) ? smaller(a) : a));
    if (place.d && map.roads) map.roads = map.roads.map((r) => (mine(r) ? { ...smaller(r), w: r.w * k } : r));
    for (const o of [...map.landmarks, ...(map.pois || [])]) {
      if (!Number.isFinite(o.x) || !inPlace(place, [o.x, o.z])) continue;
      [o.x, o.z] = point([o.x, o.z]);
      if (!o.type || PEOPLE_SIZED.has(o.type)) continue;
      o.sc = [(o.sc?.[0] ?? 1) * k, (o.sc?.[1] ?? o.sc?.[0] ?? 1) * k];
      o.shrunk = k;
      if (o.clear) o.clear *= k;
      if (o.type === 'plazalawn') o.y = 0.016; // (the mown grass takes y twice, city-hall-model.js: 0.027, a hair over the ground as before)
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

// Seoul Forest's flower gardens were laid out for the bigger person (roses
// up to the chest, paths of 2 m): a garden goes down with the people, its
// benches and sign with it, and the walk that ended at its hedge goes on to
// the new one. A patch of wildflowers keeps most of its ground: smaller
// flowers, more of them.
export function smallerGardens(map, k = PEOPLE_K) {
  for (const g of map.landmarks.filter((l) => l.type === 'rosegarden' || l.type === 'flowergarden')) {
    const near = (x, z) => Math.hypot(x - g.x, z - g.z) < g.r + 3, at = ([x, z]) => [g.x + (x - g.x) * k, g.z + (z - g.z) * k];
    map.blockers = map.blockers.map((b) => { // (moved only: they shrink with what they belong to, quarterProps)
      const c = middle(b.p);
      if (!near(...c)) return b;
      const [x, z] = at(c);
      return { ...b, p: b.p.map((q) => [q[0] - c[0] + x, q[1] - c[1] + z]) };
    });
    for (const o of map.landmarks) if (o !== g && ['bench', 'sign'].includes(o.type) && near(o.x, o.z)) [o.x, o.z] = at([o.x, o.z]);
    for (const r of [...map.roads]) for (const end of r.k === 'walk' ? [r.p[0], r.p.at(-1)] : []) if (near(...end)) map.roads.push({ k: 'walk', w: r.w, d: r.d, p: [end, at(end)] });
    g.sc = [k, k];
    g.clear *= k;
  }
  for (const l of map.landmarks) if (l.type === 'meadow') { l.r *= 0.6 / k; l.sc = [k, k]; }
}

// Returns where doors move: at([x, z]) → the new spot, or null (not one of these).
// What you walk into on the street itself goes by the people in it, as what
// you use does (quarter-props.js): the weekend farm's glasshouse, and in Bukchon
// the Open House and the homes that open their yards (walls, blockers and
// signs). Each shrinks round its door, so it still opens on its street. (The
// Open House was drawn at 43% on the ground already: its height follows.)
export function walkIns(map, k = PEOPLE_K) {
  for (const l of map.landmarks) {
    if (l.type === 'openhouse') l.sc = [l.sc[0], l.sc[0]];
    else if (l.type === 'greenhouse') { // (Seoul Forest's butterflies: its door is in the -z wall)
      const z0 = l.z - l.d / 2, at = ([x, z]) => [l.x + (x - l.x) * k, z0 + (z - z0) * k];
      map.blockers = map.blockers.map((b) => (b.p.every(([x, z]) => Math.abs(x - l.x) < l.w / 2 + 0.5 && z > z0 - 0.5 && z < z0 + l.d + 0.5) ? { ...b, p: b.p.map(at) } : b));
      l.z = at([l.x, l.z])[1]; l.sc = [k, k];
    }
    else if (l.type === 'farm') { [l.x, l.z] = farmToWorld(l, 0, FARM_HOUSE.hl * (1 - k)); l.sc = [k, k]; }
  }
  for (const b of map.buildings.filter((o) => o.visit)) {
    const [ux, uz] = b.fr, m = middle(b.p), deep = Math.max(...b.p.map(([x, z]) => (x - m[0]) * ux + (z - m[1]) * uz));
    const gate = [m[0] + ux * deep, m[1] + uz * deep], was = b.p;
    const at = ([x, z]) => [gate[0] + (x - gate[0]) * k, gate[1] + (z - gate[1]) * k];
    b.p = was.map(at); b.h *= k; b.hk = k;
    map.blockers = map.blockers.map((q) => (q.d === b.d && pointInPoly(...middle(q.p), was) ? { ...q, p: q.p.map(at) } : q));
    for (const l of map.landmarks) if (l.visit && Math.hypot(l.x - gate[0], l.z - gate[1]) < 5) [l.x, l.z] = at([l.x, l.z]);
  }
}

export function shrinkLandmarks(map, list = SHRUNK) {
  const doors = [namsanDoor(map)];
  hugTower(map);
  pathsAndWalls(map);
  const glass = realGreenhouse(map);
  if (glass) doors.push(glass);
  realPlanes(map);
  narrowBanpo(map);
  smallerGardens(map);
  walkIns(map);
  lowerOutsides(map);
  shrinkPlaces(map);
  doors.push((p) => (PLACES.some((q) => inPlace(q, p)) ? placeNow(p, true) : null));
  for (const s of list) for (const l of map.landmarks.filter((o) => o.type === s.type && (!s.mark || o[s.mark]))) {
    const cx = l.x, cz = l.z, near = (x, z) => Math.hypot(x - cx, z - cz) <= s.r;
    const at = ([x, z]) => [cx + (x - cx) * s.k, cz + (z - cz) * s.k];
    const smaller = (b) => ({ ...b, p: b.p.map(at), ...(b.h && { h: b.h * s.k }) });
    map.buildings = map.buildings.map((b) => (b.custom && near(...middle(b.p)) ? smaller(b) : b));
    if (s.solid) map.blockers = map.blockers.map((b) => (!b.wall && near(...middle(b.p)) ? smaller(b) : b));
    for (const o of [l, ...map.landmarks.filter((q) => s.with?.includes(q.type) && near(q.x, q.z))]) {
      o.sc = [(o.sc?.[0] ?? 1) * s.k, (o.sc?.[1] ?? o.sc?.[0] ?? 1) * s.k];
      [o.x, o.z] = at([o.x, o.z]);
      o.shrunk = s.k; // (for what stands so many metres from it)
    }
    if (s.shops) doors.push((p) => (Math.hypot(p[0] - cx, p[1] - cz) <= (s.shops === true ? s.r : s.shops) ? at(p) : null));
  }
  return (p) => { for (const d of doors) { const to = d(p); if (to) return to; } return null; };
}
