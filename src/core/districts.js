// A region can be one map (map.json) or several districts joined into one
// compressed city: each district is its own map file, shifted by an offset in
// metres. This lets a hand-made district (a landmark or two, a few streets,
// easy to walk) sit next to others, e.g. Gyeongbokgung, Hongdae, Seongsu and
// the Han River in one Seoul map. See docs/WORLD.md.
//
// region.json:
//   "districts": [
//     { "id": "seongsu", "map": "map.json", "offset": [0, 0] },
//     { "id": "hongdae", "map": "districts/hongdae.json", "offset": [-900, 0] }
//   ],
//   "links": [ { "k": "primary", "w": 16, "p": [[-500, 0], [-400, 0]] } ],
//   "water": [ { "p": [[x, z], ...], "blockers": [optional, split for bridges] } ]
//
// Map files may also have "blockers": polygons you can't walk into (a river,
// a palace wall) that are not buildings.
//
// closed: land not built yet (region.json "closed", core/closed-grid.js: rectangles [x0, z0, x1, z1],
// scripts/build-closed.mjs): low blockers you can't walk into, and
// map.closed for drawing it grey.
//
// base: all of Seoul under the districts (region.json "base": a file,
// scripts/build-base.mjs): the big roads (base: true), water and green of
// the land with no district yet, and decks, the bridges those roads cross
// water on (collision lets you walk a deck over a river's blocker).
import { closedRects } from './closed-grid.js';
import { inPoly } from './geom.js';
import { raiseHanBridges } from './han-bridges.js';
import { boatPose, lineLengths } from './boat-taxi.js';
const LISTS = ['roads', 'buildings', 'rail', 'areas', 'blockers'];

const shiftPoly = (p, dx, dz) => p.map(([x, z]) => [Math.round((x + dx) * 10) / 10, Math.round((z + dz) * 10) / 10]);

// water: river stretches between districts (region.json "water"), e.g. the Han
// River joining one riverside park to the next. Each is a water area and a
// blocker you can't walk into (leave a gap in it where a bridge crosses).
export function mergeDistricts(parts, links = [], water = [], closed = [], base = null) {
  const out = { meta: { ...(parts[0]?.map.meta || {}), districts: [] }, pois: [], landmarks: [], streams: [], closed: [], decks: [] };
  for (const k of LISTS) out[k] = [];
  for (const { id, map, offset = [0, 0] } of parts) {
    const [dx, dz] = offset;
    for (const k of LISTS) for (const item of map[k] || []) out[k].push({ ...item, p: shiftPoly(item.p, dx, dz), ...(item.holes ? { holes: item.holes.map((h) => shiftPoly(h, dx, dz)) } : {}), d: id }); // (holes: an island in an area)
    for (const poi of map.pois || []) out.pois.push({ ...poi, x: poi.x + dx, z: poi.z + dz, d: id });
    for (const l of map.landmarks || []) out.landmarks.push(l.p ? { ...l, p: shiftPoly(l.p, dx, dz) } : { ...l, x: l.x + dx, z: l.z + dz });
    for (const s of map.streams || []) out.streams.push({ ...s, at: [s.at[0] + dx, s.at[1] + dz], d: id }); // core/stream.js
    out.meta.districts.push({ id, offset: [dx, dz], ...(map.meta?.parts ? { parts: map.meta.parts } : {}), ...(map.meta?.enclosure ? { enclosure: map.meta.enclosure } : {}), ...(map.meta?.hill ? { hill: map.meta.hill } : {}), ...(map.meta?.ridge ? { ridge: map.meta.ridge } : {}) }); // hill: a sloped street (core/hill-ground.js); ridge: a hill with a city wall on top (core/ridge-ground.js)
  }
  for (const r of links) out.roads.push({ ...r, d: 'link' });
  for (const w of water) {
    out.areas.push({ k: 'water', p: w.p, d: 'link' });
    for (const p of w.blockers || [w.p]) out.blockers.push({ p, d: 'link' });
  }
  if (base) {
    for (const r of base.roads || []) out.roads.push({ ...r, d: 'base' });
    for (const a of base.areas || []) {
      out.areas.push({ ...a, d: 'base' });
      if (a.k === 'water') out.blockers.push({ p: a.p, d: 'base' });
    }
    for (const d of base.decks || []) out.decks.push(d.p);
  }
  for (const [x0, z0, x1, z1] of closed) {
    const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    out.closed.push(p);
    out.blockers.push({ p, low: true, d: 'closed' }); // (low: the camera may look over it)
  }
  return out;
}

// Loads a region's map: a single file, or its districts joined together.
export async function loadRegionMap(region, fetchJson) {
  if (!region.districts?.length) return liftStations(await fetchJson(region.mapFile || 'map.json'));
  const [base, boats, ...maps] = await Promise.all([region.base ? fetchJson(region.base) : null, region.boatTaxi ? fetchJson(region.boatTaxi) : null, ...region.districts.map((d) => fetchJson(d.map))]);
  const out = mergeDistricts(region.districts.map((d, i) => ({ ...d, map: maps[i] })), region.links || [], region.water || [], closedRects(region.closed), base);
  // The Han River Boat Taxi (region.json "boatTaxi", scripts/build-boat-taxi.mjs):
  // its piers and gangways are decks you walk on over the river.
  if (boats) {
    out.boatTaxi = boats;
    for (const p of boats.piers) out.decks.push(p.dock, p.gang);
    // The Han's bridges, up off the water so the boats pass under (core/han-bridges.js).
    const lens = lineLengths(boats.route), west = [];
    for (let s = 0; s <= lens.at(-1); s += 3) { const q = boatPose(boats.route, lens, boats.piers, s, -1); west.push([q.x, q.z]); }
    out.bridges = raiseHanBridges(out, boats.route, [boats.route, west]);
  }
  return liftStations(out);
}

// Elevated stations that come from map data (e.g. OpenStreetMap) as
// ordinary buildings, so they were solid blocks across the streets below.
// A building that an elevated railway runs through for 20 m or more is a
// station deck: raise it so people walk underneath (like other overhangs).
export const DECK_HEIGHT = 4.5;
export function liftStations(map) {
  const elevated = (map.rail || []).filter((r) => r.e);
  if (!elevated.length) return map;
  const along = []; // [x, z, metres of track it stands for]
  for (const r of elevated) for (let i = 1; i < r.p.length; i++) {
    const [x1, z1] = r.p[i - 1], [x2, z2] = r.p[i];
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(len / 2));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; along.push([x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, len / n]); }
  }
  for (const b of map.buildings || []) {
    if (b.m) continue;
    let inside = 0;
    let x0 = Infinity, x9 = -Infinity, z0 = Infinity, z9 = -Infinity;
    for (const [x, z] of b.p) { x0 = Math.min(x0, x); x9 = Math.max(x9, x); z0 = Math.min(z0, z); z9 = Math.max(z9, z); }
    for (const [x, z, m] of along) if (x >= x0 && x <= x9 && z >= z0 && z <= z9 && inPoly(x, z, b.p)) inside += m;
    if (inside >= 20) b.m = Math.min(DECK_HEIGHT, b.h - 1);
  }
  return map;
}

// Where something stands: local metres ("at": [x, z], for hand-made
// districts) or a lat/lon anchor (for maps made from real coordinates).
export function placeOf(item, center, latLonToLocal) {
  if (Array.isArray(item.at) && item.at.length === 2 && item.at.every(Number.isFinite)) return item.at;
  return latLonToLocal(center, item.anchor.lat, item.anchor.lon);
}

// Which district a point is in: the smallest box (its buildings and land
// areas, not water) that holds it, else the smallest within a margin, else
// the one with the nearest box centre. A small district beside a big one
// (Olympic Park next to Songpa) wins inside its own box. `map` is a joined
// map (mergeDistricts); a single-file map has no districts (null).
export function districtBoxes(map) {
  const out = [];
  const items = [...(map?.buildings || []), ...(map?.areas || []).filter((a) => a.k !== 'water')];
  for (const { id, offset = [0, 0], parts } of map?.meta?.districts || []) {
    // A district that lists meta.parts (boxes in its own metres, see
    // scripts/place-districts.mjs) uses those: e.g. Gyeongbokgung's palace and
    // stream, with Bukchon tucked into the corner between them.
    if (parts?.length) {
      // (Corners in either order: a box written right-to-left, like
      // Heunginjimun's, used to match nothing.)
      for (const { box: [ax, az, bx, bz] } of parts) out.push({ id, x0: Math.min(ax, bx) + offset[0], x1: Math.max(ax, bx) + offset[0], z0: Math.min(az, bz) + offset[1], z1: Math.max(az, bz) + offset[1] });
      continue;
    }
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of items) {
      if (b.d !== id) continue;
      for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    }
    if (x0 < x1) out.push({ id, x0, x1, z0, z1 });
  }
  return out;
}
// A district tucked into another's corner (Bukchon beside Gyeongbokgung)
// sits inside the bigger box: the smallest box holding the point wins.
export function districtAt(boxes, x, z, margin = 40) {
  const area = (b) => (b.x1 - b.x0) * (b.z1 - b.z0);
  const hold = (m) => boxes.filter((b) => x >= b.x0 - m && x <= b.x1 + m && z >= b.z0 - m && z <= b.z1 + m).sort((a, b) => area(a) - area(b));
  const hit = hold(0)[0] || hold(margin)[0];
  if (hit) return hit.id;
  let best = null, bd = Infinity;
  for (const b of boxes) {
    const d = Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2);
    if (d < bd) { bd = d; best = b.id; }
  }
  return best;
}
