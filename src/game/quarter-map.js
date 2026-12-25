// The all-1/4 size (?scale=quarter, core/world-scale.js), step 3 of the move:
// a district's made-up blocks and streets give way to the real ones at 1/4
// (public/regions/<region>/quarter/<district>.json, made by
// tools/seoul-city/build_quarter.py). Loaded only with the switch on.
import { STOREY_NOW } from '../core/world-scale.js';

// Districts done so far; the rest keep today's blocks at a quarter of the height.
export const QUARTER_DISTRICTS = ['seongsu', 'gyeongbokgung', 'itaewon', 'seodaemun', 'hongdae', 'yeonnam', 'mangwon', 'yeouido', 'euljiro', 'dongmyo', 'myeongdong', 'gangnam', 'samseong'];

// A made-up block or street: nothing on it but its shape. Anything more (a
// landmark's own building, a palace hall, a hanok, a hillside house) is a
// place's own and stays. (tools/seoul-city/build_quarter.py: the same rule.)
const PLAIN = new Set(['p', 'h', 'f', 'it', 'd', 'k', 'w', 'n']);
export const isPlain = (x) => Object.keys(x).every((k) => PLAIN.has(k) && (k !== 'n' || x.k));

// One building of the file: [storeys, x, z, dx, dz, dx, dz...] in units.
export function unpackBuilding(flat, { unit, storey }, d) {
  let x = flat[1], z = flat[2];
  const p = [[x * unit, z * unit]];
  for (let i = 3; i < flat.length; i += 2) { x += flat[i]; z += flat[i + 1]; p.push([x * unit, z * unit]); }
  return { h: flat[0] * storey, h0: flat[0] * STOREY_NOW, p, d }; // (h0: picks its kind of wall, core/facades.js)
}

// Puts a district's file into the joined map (core/districts.js), in place.
// What is a place's own stays, and the park walks in keepRoads.
export function applyQuarter(map, id, data, offset = [0, 0]) {
  const at = ([x, z]) => Math.round((x + offset[0]) * 10) + ',' + Math.round((z + offset[1]) * 10);
  const keep = new Set(data.keepRoads.map(at));
  map.buildings = map.buildings.filter((b) => b.d !== id || !isPlain(b)).concat(data.buildings.map((f) => unpackBuilding(f, data, id)));
  map.roads = map.roads.filter((r) => r.d !== id || !isPlain(r) || (r.k === 'walk' && keep.has(at([r.p[0][0] - offset[0], r.p[0][1] - offset[1]])))).concat(data.roads.map((r) => ({ ...r, d: id })));
}

// Shops go to the nearest real wall on a street ([front, second door...]).
export function moveShops(stores, moved) {
  for (const s of stores) {
    const to = moved[s.id];
    if (!to?.length) continue;
    s.at = to[0];
    s.doors?.forEach((d, i) => { if (to[i + 1]) d.at = to[i + 1]; });
  }
}

export async function loadQuarter(map, region, fetchJson) {
  const moved = {};
  await Promise.all(QUARTER_DISTRICTS.map(async (id) => {
    const data = await fetchJson(`quarter/${id}.json`);
    applyQuarter(map, id, data, region.districts.find((d) => d.id === id)?.offset);
    Object.assign(moved, data.stores);
  }));
  map.quarterShops = moved;
  return map;
}
