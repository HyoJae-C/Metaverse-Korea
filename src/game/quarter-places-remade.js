// The all-1/4 size (?scale=quarter): parks the game had already, their insides
// laid out for play, now as they really lie (Yozi 2026-12-26: "이미 기존것들도
// 다시 만들어야될것도 많을거야"). tools/seoul-city/build_park.py has the real
// ground, paths and buildings; what the game keeps there (the skate park, the
// pool, the zoo's door...) moves to its real spot, or to the nearest room for it.
// Pure data, changed in place before the city is built.
import { pointInPoly } from '../core/collision.js';
import { PEACE_GATE_PILLARS } from '../core/olympic-park.js';
import { PEOPLE_Q } from '../core/world-scale.js';

const middle = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const turned = (x, z, ry, [a, b]) => [x + a * Math.cos(ry) + b * Math.sin(ry), z - a * Math.sin(ry) + b * Math.cos(ry)];
const rect = (x, z, ry, w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map((q) => turned(x, z, ry, q));

// Out with the old inside: lawns, walks, houses, walls and cherry rows of
// district d (what stays is moved by the caller first). ground: the real outlines.
function clear(map, d, data, types) {
  const inside = (x, z) => data.ground.some((g) => pointInPoly(x, z, g));
  for (const k of ['areas', 'buildings']) map[k] = map[k].filter((o) => o.d !== d || o.h0);
  map.blockers = map.blockers.filter((b) => b.d !== d);
  map.roads = map.roads.filter((r) => r.k !== 'walk' || !(r.d === d || r.d === 'songpa') || !inside(...r.p[r.p.length >> 1]));
  map.landmarks = map.landmarks.filter((l) => !(types.includes(l.type) && inside(...(l.p ? middle(l.p) : [l.x, l.z]))));
}

// A landmark to its new spot, with the blockers and signs within r of it, its
// place on the map (pois) too. They come back with d: the park's own.
function carry(map, l, to, r, d) {
  const by = [to[0] - l.x, to[1] - l.z], near = (x, z) => Math.abs(x - l.x) <= r[0] && Math.abs(z - l.z) <= r[1];
  const walls = map.blockers.filter((b) => near(...middle(b.p))).map((b) => ({ ...b, d, p: b.p.map(([x, z]) => [x + by[0], z + by[1]]) }));
  const others = [...map.landmarks.filter((o) => o !== l && o.type === 'sign'), ...map.pois].filter((o) => near(o.x, o.z));
  for (const o of [l, ...others]) { o.x += by[0]; o.z += by[1]; }
  return walls;
}
const post = (x, z, r) => rect(x, z, 0, r * 2, r * 2);

export function olympicPark(map, data) {
  const d = 'olympic-park', find = (t) => map.landmarks.find((l) => l.type === t), walls = [];
  const gate = find('peacegate'), skate = find('skatepark'), court = find('basketball'), tree = find('lonetree'), pool = find('poolhall');
  const name = map.landmarks.find((l) => l.type === 'sign' && l.title?.en === 'Olympic Park');
  walls.push(...carry(map, skate, data.free.skate, [27, 19], 'olympic'), ...carry(map, court, data.free.court, [4, 6], 'olympic'));
  clear(map, d, data, ['blossoms']);
  // The Peace Gate across its square: you walk through it towards the lake.
  const [gx, gz, run] = data.gate, ry = -run, k = gate.sc[0];
  Object.assign(gate, { x: gx, z: gz, ry });
  for (const q of PEACE_GATE_PILLARS.at) walls.push(rect(...turned(gx, gz, ry, q.map((v) => v * k)), ry, 1.8 * k, 1.8 * k));
  if (name) { [name.x, name.z] = turned(gx, gz, ry, [9, -5]); name.ry = ry; }
  [tree.x, tree.z] = data.tree; walls.push(post(...data.tree, 0.18));
  // The pool: the game's hall on the real arena's plot.
  const plot = middle(data.halls.find((h) => h.k === 'pool').p), s = POOL_K, w = pool.w * s, deep = pool.d * s;
  Object.assign(pool, { x: plot[0], z: plot[1], ry: Math.PI, sc: [s, pool.sc?.[1] ?? s] });
  map.buildings.push({ d, custom: true, h: pool.h * pool.sc[1], h0: pool.h, p: rect(...plot, 0, w, deep) });
  const poi = map.pois.find((p) => p.name?.ko === '올림픽공원 수영장'); if (poi) [poi.x, poi.z] = plot;
  const whole = map.pois.find((p) => p.name?.ko === '올림픽공원'); if (whole) [whole.x, whole.z] = data.free.ring;
  // The rose garden: drawn at the size its people see.
  map.landmarks.push({ type: 'rosegarden', d, r: 14, clear: 17 * PEOPLE_Q, sc: [PEOPLE_Q, PEOPLE_Q], x: data.garden[0], z: data.garden[1], label: { ko: '장미광장', en: 'Rose Plaza', ja: 'バラ広場', zh: '玫瑰广场' } });
  map.quarterTroupe = data.free.ring.slice(0, 2);
  for (const h of data.halls) if (h.k !== 'pool') walls.push(h.p);
  for (const a of data.art) walls.push(post(a[0], a[1], 0.35));
  map.blockers.push(...walls.map((b) => (Array.isArray(b) ? { p: b, d: 'olympic' } : b)));
  Object.assign((map.quarterShops ||= {}), Object.fromEntries(Object.entries(data.doors).map(([id, at]) => [id, [at]])), { 'olympic-park-pool': [[plot[0], plot[1] - deep / 2 - 0.3]] });
}
const POOL_K = 0.55; // (48 x 36 m today: inside the round arena, 33 m across)

export function grandPark(map, data) {
  const d = 'grand-park', find = (t) => map.landmarks.find((l) => l.type === t), walls = [];
  const gate = find('cgpgate'), zoo = find('zooentrance'), name = map.landmarks.find((l) => l.type === 'sign' && Math.hypot(l.x - gate.x, l.z - gate.z) < 25);
  clear(map, d, data, ['blossoms', 'zoofence']);
  const [gx, gz, run] = data.gate, ry = -run, k = gate.sc[0];
  Object.assign(gate, { x: gx, z: gz, ry });
  for (const s of [-1, 1]) walls.push(post(...turned(gx, gz, ry, [7 * k * s, 0]), 0.8 * k));
  if (name) { [name.x, name.z] = turned(gx, gz, ry, [4.4, 1.5]); name.ry = ry; }
  const [x, z] = data.free.zoo, w = zoo.w * PEOPLE_Q, deep = zoo.d * PEOPLE_Q;
  Object.assign(zoo, { x, z, sc: [PEOPLE_Q, zoo.sc?.[1] ?? PEOPLE_Q] });
  map.buildings.push({ d, custom: true, h: zoo.h * zoo.sc[1], h0: zoo.h, p: rect(x, z, 0, w, deep) });
  const poi = map.pois.find((p) => p.name?.ko === '서울어른도대공원'); if (poi) [poi.x, poi.z] = [gx, gz];
  for (const a of data.art) walls.push(post(a[0], a[1], 0.35));
  for (const [rx, rz, r] of data.rides) walls.push(post(rx, rz, r * 0.8));
  map.blockers.push(...walls.map((p) => ({ p, d: 'cgp' })));
  Object.assign((map.quarterShops ||= {}), Object.fromEntries(Object.entries(data.doors).map(([id, at]) => [id, [at]])), { 'cgp-zoo': [[x - w / 2 - 0.3, z]] });
}

const draw = () => import('./park-grounds.js');
export const REMADE = [
  { id: 'olympic', names: { olympic: { ko: '올림픽공원', en: 'Olympic Park' } }, apply: olympicPark, draw },
  { id: 'cgp', names: { cgp: { ko: '서울어른도대공원', en: "Grown-ups' Grand Park" } }, apply: grandPark, draw },
];
