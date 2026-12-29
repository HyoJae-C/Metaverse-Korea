// The all-1/4 size (?scale=quarter, core/world-scale.js), step 3 of the move:
// a district's made-up blocks and streets give way to the real ones at 1/4
// (public/regions/<region>/quarter/<district>.json, made by
// tools/seoul-city/build_quarter.py). Loaded only with the switch on.
import { BUILT, FRONT_K, STOREY_NOW } from '../core/world-scale.js';
import { hillGround } from '../core/hill-ground.js';
import { ridgeGround } from '../core/ridge-ground.js';
import { ground as bukchonGround } from '../data/bukchon.js';
import { quarterProps } from './quarter-props.js';
import { addPlaces } from './quarter-places.js';
import { quarterNanji } from './quarter-nanji.js';
import { quarterParks, seeOverWater } from './quarter-parks.js';
import { shrinkLandmarks } from './quarter-landmarks.js';
import { quarterWalls } from './quarter-walls.js';
import { quarterLake } from './quarter-lake.js';
import { SITES, withSite, ddpMoves } from './quarter-sites.js';

// Districts done so far; the rest keep today's blocks at a quarter of the height.
export const QUARTER_DISTRICTS = ['bukchon', 'seongsu', 'gyeongbokgung', 'itaewon', 'seodaemun', 'hongdae', 'yeonnam', 'mangwon', 'yeouido', 'euljiro', 'dongmyo', 'myeongdong', 'gangnam', 'samseong',
  'songpa', 'seonjeongneung', 'jongmyo', 'seoul-station', 'olympic-park', 'grand-park', 'mokdong', 'oksu', 'magok'];

// A made-up block or street: nothing on it but its shape. Anything more (a
// landmark's own building, a palace hall, a hanok) is a
// place's own and stays; a hillside house
// (y, y0) gets the ground's height again under the real one. (tools/seoul-city/build_quarter.py: the same rule.)
const PLAIN = new Set(['p', 'h', 'f', 'it', 'gy', 'nk', 'y', 'y0', 'shop', 'main', 'd', 'k', 'w', 'n']);
export const isPlain = (x) => Object.keys(x).every((k) => PLAIN.has(k) && (k !== 'n' || x.k));

// One building of the file: [storeys, x, z, dx, dz, dx, dz...] in units.
// fl: how many floors it really has, where that is known and not what its height
// makes at 3.3 m a storey (floors: tools/seoul-city/add_floors.py).
export function unpackBuilding(flat, { unit, storey, floors }, d) {
  let x = flat[1], z = flat[2];
  const p = [[x * unit, z * unit]];
  for (let i = 3; i < flat.length; i += 2) { x += flat[i]; z += flat[i + 1]; p.push([x * unit, z * unit]); }
  return { h: flat[0] * storey, h0: flat[0] * STOREY_NOW, p, d, ...(floors?.[flat[1] + ',' + flat[2]] && { fl: floors[flat[1] + ',' + flat[2]] }) }; // (h0: picks its kind of wall, core/facades.js)
}

// On a slope a building stands with its door at the ground's highest corner
// (y) and its walls go down to the lowest (y0).
export function lift(b, groundY) {
  const ys = groundY ? b.p.map(([x, z]) => groundY(x, z)) : [0], y = Math.max(...ys);
  return y > 0.05 ? { ...b, y, y0: Math.min(...ys) } : b;
}

// A street of the file; one up a slope says so (no trees along it: they stand on the flat).
const street = (r, d, groundY) => ({ ...r, d, ...(groundY && r.p.some(([x, z]) => groundY(x, z) > 0.05) && { slope: 1 }) });

// Puts a district's file into the joined map (core/districts.js), in place.
// What is a place's own stays, and the park walks in keepRoads (keepStreets: a
// street of its own with no mark on it; dropRoads: one with a mark that goes).
export function applyQuarter(map, id, data, offset = [0, 0], groundY = null) {
  if (data.hanok) return applyVillage(map, id, data, offset);
  const at = ([x, z]) => Math.round((x + offset[0]) * 10) + ',' + Math.round((z + offset[1]) * 10);
  const keep = new Set(data.keepRoads.map(at)), stays = new Set(data.keepStreets?.map(at)), goes = new Set(data.dropRoads?.map(at));
  const old = (r) => { // today's street, gone for the real one
    const start = at([r.p[0][0] - offset[0], r.p[0][1] - offset[1]]);
    return goes.has(start) || (isPlain(r) && !(r.k === 'walk' ? keep : stays).has(start));
  };
  // (rooms: a shop's own building away from the real ones, e.g. a gallery in Seoul Forest)
  const rooms = (data.rooms || []).flatMap(([p, storeys, k, [x, z]]) => map.buildings.filter((b) => b.d === id && at([b.p[0][0] - offset[0], b.p[0][1] - offset[1]]) === at(p))
    .map((b) => ({ ...b, h: storeys * data.storey, p: b.p.map(([px, pz]) => [x + (px - x) * k, z + (pz - z) * k]) })));
  map.buildings = map.buildings.filter((b) => b.d !== id || !isPlain(b)).concat(rooms, data.buildings.map((f) => lift(unpackBuilding(f, data, id), groundY)));
  map.roads = map.roads.filter((r) => r.d !== id || !old(r)).concat(data.roads.map((r) => street(r, id, groundY)));
  // (a square made smaller, with real blocks on the rest: [its first point today, its outline])
  for (const [first, p] of data.squares || []) {
    const a = map.areas?.find((o) => o.k === 'plaza' && at([o.p[0][0] - offset[0], o.p[0][1] - offset[1]]) === at(first));
    if (a) a.p = p.map(([x, z]) => [x + offset[0], z + offset[1]]);
  }
}

// Bukchon: hanok on the real plots, each on its terrace up the hill. The homes
// you walk into (visit, the Open House) keep their size, walls and all.
function applyVillage(map, id, data, [ox, oz]) {
  const near = (p, [x, z]) => Math.abs(p[0][0] - ox - x) < 0.06 && Math.abs(p[0][1] - oz - z) < 0.06;
  const groundY = (x, z) => bukchonGround(x - ox, z - oz);
  map.buildings = map.buildings.filter((b) => b.d !== id || b.visit)
    .concat(data.buildings.map((f) => lift(unpackBuilding(f, data, id), groundY)))
    .concat(data.hanok.map((b) => { const lv = Math.max(...b.p.map(([x, z]) => groundY(x, z))); return { ...b, d: id, h: HANOK_H, hanok: 1, hk: FRONT_K, ...(lv > 0.05 && { lv, ...(b.shop && { y: lv }) }), shop: !!b.shop }; }));
  map.roads = map.roads.filter((r) => r.d !== id).concat(data.roads.map((r) => street(r, id, groundY)));
  map.blockers = map.blockers.filter((b) => b.d !== id || data.keepBlockers.some((q) => near(b.p, q)));
  const inside = (l) => l.x > ox - 100 && l.x < ox + 100 && l.z > oz - 250 && l.z < oz + 10;
  map.landmarks = map.landmarks.filter((l) => !(data.drop.includes(l.type) && inside(l)));
}
const HANOK_H = 5.4 * FRONT_K; // (stone base, wall and roof: core/hanok.js HANOK)

// Shops go to the nearest real wall on a street ([front, second door...]).
// door(at): where a door in a landmark's own wall went (game/quarter-landmarks.js).
export function moveShops(stores, moved, door = null, lake = null) {
  lake?.park(stores);
  for (const s of stores) {
    const to = moved[s.id];
    if (!to?.length) {
      if (s.at) s.at = door?.(s.at) || s.at;
      continue;
    }
    s.at = to[0];
    s.doors?.forEach((d, i) => { if (to[i + 1]) d.at = to[i + 1]; });
  }
}

// The palaces have their own files too, every hall and corridor at 1/4
// (QUARTER=1 scripts/build-gyeongbokgung.mjs): put into the district's map as
// it comes in. A file with `own` takes the place of what carries that mark; one
// without is the whole district (scripts/build-changdeokgung.mjs).
const PALACES = ['gyeongbokgung', 'changdeokgung'];
export function withPalace(map, palace) {
  if (!palace.own) return palace;
  const out = { ...map };
  for (const k of ['landmarks', 'blockers', 'areas']) out[k] = (map[k] || []).filter((o) => !o[palace.own]).concat(palace[k]);
  return out;
}
export const quarterFetch = (fetchJson) => async (file) => {
  const id = file.match(/^districts\/(\w+)\.json$/)?.[1], palace = PALACES.includes(id), site = SITES[id];
  const [map, own, built] = await Promise.all([fetchJson(file), palace && fetchJson(`quarter/palaces/${id}.json`), site && fetchJson(`quarter/${site}${site === 'stream' ? BUILT : ''}.json`)]);
  const out = own ? withPalace(map, own) : map;
  return built ? withSite(out, built) : out;
};

// The big roads between districts, drawn wide for today's people, against
// that width (tools/seoul-city/build_fill.py ROAD_K: the buildings stand clear of it).
const BASE_ROAD_K = 0.6;
const SNUG = new Set(['gimpo', 'bukhansan', 'banpo-jamwon']); // (districts still on today's map: their streets too, not their walks)
export async function loadQuarter(map, region, fetchJson) {
  const moved = {};
  for (const r of map.roads) if (r.d === 'base' || (SNUG.has(r.d) && r.k !== 'walk')) r.w *= BASE_ROAD_K;
  quarterWalls(map); // (first: the houses on Naksan stand on its ground)
  await Promise.all(QUARTER_DISTRICTS.map(async (id) => {
    const data = await fetchJson(`quarter/${id}.json`);
    const offset = region.districts.find((d) => d.id === id)?.offset, { hill, ridge } = map.meta.districts.find((d) => d.id === id) || {};
    applyQuarter(map, id, data, offset, hill ? hillGround(hill, offset) : ridge ? ridgeGround(ridge, offset) : null);
    Object.assign(moved, data.stores);
  }));
  const { hill, id: hillId } = map.meta.districts.find((d) => d.hill) || {};
  if (hill) map.quarterSlope = hillGround(hill, region.districts.find((d) => d.id === hillId)?.offset); // (shops' doors up Gyeongnidan-gil: core/storefronts.js)
  map.quarterLake = quarterLake(map, await fetchJson(`quarter/lake${BUILT}.json`));
  map.quarterDdp = ddpMoves(region, await fetchJson('quarter/ddp.json'));
  map.quarterShops = Object.assign(moved, map.quarterDdp.stores);
  map.quarterDoor = shrinkLandmarks(map);
  quarterParks(map);
  quarterNanji(map, await fetchJson('quarter/nanji.json'));
  await addPlaces(map, fetchJson);
  seeOverWater(map);
  return quarterProps(map);
}
