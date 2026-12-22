#!/usr/bin/env node
// Builds Jamsil in Songpa's map (districts/songpa.json): the buildings round
// Jamsil Station and Seokchon Lake on their real places at the game's 1/4.
// Roads, the lakes, Modu Land's island and the ballpark are left as they are.
//
// Building outlines and two streets come from OpenStreetMap
// (scripts/data/jamsil-osm.json: an Overpass export Yozi made, already in the
// map's own metres; © OpenStreetMap contributors, ODbL). The names and the
// designs are our own (HANEUL, Modu Tower): no real brand is named.
//
//                     offices and hotels along Olympic-ro
//   ───────────── Olympic-ro ──── Jamsil Station ──────────────────────
//   HANEUL complex: department      │  Modu Tower + its podium,
//   store, hotel, glass-roofed hall │  HANEUL MALL, World Park lawn
//   ───────────── Jamsil-ro ────────┴──────── Jamsil-ro ───── Ogeum-ro
//        west lake (Modu Land)      Songpa-daero      east lake
//
// What is not the real line (each also says so in the map, "why"):
//   - Modu Tower is 50% (a map exception), so it is wider than the real
//     podium at 1/4: the podium is drawn as a crescent round its west and
//     north sides instead of the real outline.
//   - The game's streets are wider than the real ones at 1/4, so corners of
//     the big outlines that would stand on a street are pushed back to its
//     kerb, and a few towers are moved off it (PUSHED, MOVED below).
//   - Only the offices and hotels along the big streets by the station are
//     built (Yozi: no need for many apartments); the lakeside park is as it was.
//
//   node scripts/build-jamsil.mjs   rewrites the map and the "at" of the
//                                   places in SPOTS in stores.json

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pc from 'polygon-clipping';
import { closedRects } from '../src/core/closed-grid.js';
import { r1, inPoly, lineDist, segSegDist, nearestOn } from './street-rows.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = path.join(root, 'public', 'regions', 'another-seoul');
const file = path.join(R, 'districts', 'songpa.json');
const map = JSON.parse(readFileSync(file, 'utf8'));
const OSM = JSON.parse(readFileSync(path.join(root, 'scripts', 'data', 'jamsil-osm.json'), 'utf8'));
const region = JSON.parse(readFileSync(path.join(R, 'region.json'), 'utf8'));
const OFFSET = region.districts.find((d) => d.id === 'songpa').offset;
// Closed land (empty Seoul you cannot walk into): nothing is built within 16 m of it.
const closed = closedRects(region.closed);
const nearClosed = (p) => p.some(([x, z]) => closed.some(([x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - x - OFFSET[0], 0, x + OFFSET[0] - x1), Math.max(z0 - z - OFFSET[1], 0, z + OFFSET[1] - z1)) < 16));
const N = (en, ko, ja, zh) => ({ ko, en, ja, zh });
const round = (p) => p.map(([x, z]) => [r1(x), r1(z)]);
const centre = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const areaOf = (p) => Math.abs(p.reduce((s, [x, z], i) => { const [x2, z2] = p[(i + 1) % p.length]; return s + x * z2 - x2 * z; }, 0)) / 2;

export const TOWER = [595, 120]; // Modu Tower (its octagon and landmark: unchanged)
export const TOWER_R = 17.5;
const OSM_ID = { complex: 26281660, hotel: 606461831, dept: 606461832, hall: 357630219, podium: 357630220 };

// ---- streets ----
// Ours first out, so the script can be run again.
map.roads = map.roads.filter((r) => r.src !== 'jamsil');
const road = (en) => map.roads.find((r) => r.n?.en === en);
// Modu Land Bridge once ran north through the real complex's place to
// Olympic-ro: it starts on Jamsil-ro now, as the real way to the island does.
const jamsilRo = road('Jamsil-ro');
const bridge = road('Modu Land Bridge');
bridge.p = [[535, r1(nearestOn([535, 185], jamsilRo.p).at[1])], bridge.p.at(-1)];
// Jamsil-ro east of Songpa-daero (between the tower and the east lake) and
// the top of Ogeum-ro up to Olympic-ro: the tower's block is a real block.
const daero = road('Songpa-daero'), olympic = road('Olympic-ro');
const east = OSM.roads['jamsil-ro-east'].slice(1);
east.unshift(nearestOn(east[0], daero.p).at.map(r1));
const ogeum = OSM.roads['ogeum-ro-north'].slice();
ogeum[ogeum.length - 1] = nearestOn(ogeum.at(-1), olympic.p).at.map(r1);
map.roads.push(
  { n: jamsilRo.n, w: 8, k: 'residential', p: east, src: 'jamsil' },
  { n: N('Ogeum-ro', '오금로', '梧琴路', '梧琴路'), w: 8, k: 'residential', p: ogeum, src: 'jamsil' },
);
const streets = map.roads.filter((r) => r.k !== 'walk');
const walk = road('Seokchon Lake walk');

// How far a point or an outline is inside a street's kerb (+ margin); 0 when clear.
const kerb = (r, m) => r.w / 2 + m;
function pushPoint(q, m = 1.2) {
  let [x, z] = q;
  for (let k = 0; k < 3; k++) {
    for (const r of streets) {
      const n = nearestOn([x, z], r.p), need = kerb(r, m);
      if (n.d >= need || n.d < 0.01) continue;
      x += ((x - n.at[0]) / n.d) * (need - n.d);
      z += ((z - n.at[1]) / n.d) * (need - n.d);
    }
  }
  return [x, z];
}
const edgeGap = (p, line) => {
  let m = Infinity;
  for (let i = 0; i < p.length; i++) for (let k = 1; k < line.length; k++) m = Math.min(m, segSegDist(p[i], p[(i + 1) % p.length], line[k - 1], line[k]));
  return m;
};
// Move a whole outline off the streets (small towers keep their shape).
function moveOff(p, m = 1) {
  let q = p, moved = 0;
  for (let k = 0; k < 6; k++) {
    let worst = null;
    for (const r of streets) {
      const lack = kerb(r, m) - edgeGap(q, r.p);
      if (lack > 0 && (!worst || lack > worst.lack)) worst = { lack, r };
    }
    if (!worst) return { p: q, moved };
    const c = centre(q), n = nearestOn(c, worst.r.p), d = n.d || 1;
    const step = worst.lack + 0.3, dx = ((c[0] - n.at[0]) / d) * step, dz = ((c[1] - n.at[1]) / d) * step;
    q = q.map(([x, z]) => [x + dx, z + dz]);
    moved += step;
  }
  return { p: q, moved: Infinity };
}

// ---- the water and the lakeside park ----
const water = map.areas.filter((a) => a.k === 'water' && a.sunk);
const wet = (p) => p.some(([x, z]) => water.some((a) => inPoly(x, z, a.p))) || water.some((a) => a.p.some(([x, z]) => inPoly(x, z, p)));
map.areas = map.areas.filter((a) => a.src !== 'jamsil');

// ---- the big places ----
const osm = (id) => OSM.buildings.find((b) => b.id === id);
const PUSHED = [];
const pushed = (p, what) => {
  const q = p.map((v) => pushPoint(v));
  const far = Math.max(...q.map((v, i) => Math.hypot(v[0] - p[i][0], v[1] - p[i][1])));
  if (far > 0.05) PUSHED.push(`${what}: corners moved up to ${far.toFixed(1)} m back to the kerb`);
  return round(q);
};
const rel = (p, [cx, cz]) => p.map(([x, z]) => [r1(x - cx), r1(z - cz)]);

// The HANEUL complex west of Songpa-daero: the real outline (department
// store, hotel and the glass-roofed hall behind them are one building).
const complex = pushed(osm(OSM_ID.complex).p, 'HANEUL complex');
const dept = pushed(osm(OSM_ID.dept).p, 'HANEUL department store');
const hotel = pushed(osm(OSM_ID.hotel).p, 'HANEUL hotel');
const grown = (p, k = 1.05) => { const c = centre(p); return p.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]); }; // (the simplified outlines leave hairline gaps between them)
const joined = pc.union([complex], [grown(dept)], [grown(hotel)]);
joined.sort((a, b) => areaOf(b[0]) - areaOf(a[0])); // (pushing corners off the street can pinch off a sliver: the big piece is the place)
if (joined.slice(1).some((q) => areaOf(q[0]) > 5)) throw new Error('the complex is not one outline');
const whole = round(joined[0][0].slice(0, -1)); // (what you walk into: the three as one)
// HANEUL MALL north-east of the tower.
const hall = pushed(osm(OSM_ID.hall).p, 'HANEUL MALL');
// The tower's podium: a crescent from the south-west round the west and
// north sides to the mall, as deep as the real podium reaches (about 26 m
// from the tower's centre) where the streets leave room.
const arc = [];
for (let a = 150; a <= 285; a += 9) {
  const t = (a * Math.PI) / 180;
  let r = 26;
  const at = (rr) => [TOWER[0] + Math.cos(t) * rr, TOWER[1] + Math.sin(t) * rr];
  while (r > TOWER_R + 3 && streets.some((s) => lineDist(at(r), s.p) < kerb(s, 1.2))) r -= 0.5;
  if (r > TOWER_R + 3) arc.push({ t, r });
}
const podium = round([...arc.map(({ t, r }) => [TOWER[0] + Math.cos(t) * r, TOWER[1] + Math.sin(t) * r]),
  ...arc.toReversed().map(({ t }) => [TOWER[0] + Math.cos(t) * (TOWER_R + 0.4), TOWER[1] + Math.sin(t) * (TOWER_R + 0.4)])]);
const podiumDrawn = round([...arc.map(({ t, r }) => [TOWER[0] + Math.cos(t) * r, TOWER[1] + Math.sin(t) * r]),
  ...arc.toReversed().map(({ t }) => [TOWER[0] + Math.cos(t) * (TOWER_R - 3), TOWER[1] + Math.sin(t) * (TOWER_R - 3)])]);

const H = { hall: 10, dept: 14, hotel: 32, mall: 15, podium: 12 }; // m: the real heights at 1/4 (hotel 129 m, mall 61 m, store 12 floors)
const keep = (en) => map.buildings.find((b) => b.n?.en === en);
const big = [
  keep('Modu Ballpark') || map.buildings.find((b) => b.p.length === 16),
  keep('Modu Tower'),
  { h: H.dept, custom: true, p: whole, n: N('HANEUL Department Store', '하늘 백화점', 'ハヌル百貨店', '天空百货'), src: 'jamsil' },
  { h: H.mall, custom: true, p: hall, n: N('HANEUL MALL', '하늘몰', 'ハヌルモール', '天空购物中心'), src: 'jamsil' },
  { h: H.podium, custom: true, p: podium, src: 'jamsil', approx: true, why: 'Modu Tower is 50% (35 m across), wider than the real podium at 1/4, so the podium is a crescent round its west and north sides, not the real outline.' },
];

// ---- the real buildings along the big streets by the station ----
// Yozi (2026-12-03): no need for many apartments. Only the row of offices and
// hotels that faces Olympic-ro or Songpa-daero north of the lakes is built,
// as a backdrop to the station crossing; apartment blocks and the low houses
// round the lakes are left out, and the lakeside park stays as it was.
const NEAR = 30; // m from the street's middle to the building's centre
const CORNER_TOWER = 1417968061; // the tall tower on the station's north-west corner (flats, but it is the corner's face)
const WALLS = ['#b9cfe0', '#c9d6de', '#d8d2c6', '#aebfd1', '#cfd8dc'];
const special = new Set(Object.values(OSM_ID));
const MOVED = [], LEFT = [];
const filler = [];
const clash = (p, list, gap = 1) => list.some((b) => edgeGap(p, [...b.p, b.p[0]]) < gap || inPoly(...centre(p), b.p) || inPoly(...centre(b.p), p));
for (const b of OSM.buildings) {
  if (special.has(b.id)) continue;
  const label = b.name || `way ${b.id}`, c = centre(b.p);
  if ((b.kind === 'apartments' && b.id !== CORNER_TOWER) || areaOf(b.p) < 40 || c[1] > 100 || Math.min(lineDist(c, olympic.p), lineDist(c, daero.p), lineDist(c, ogeum)) > NEAR) { LEFT.push(label); continue; }
  const { p, moved } = moveOff(b.p);
  if (moved > 9 || wet(p) || nearClosed(p) || clash(p, [...big, ...filler])) { LEFT.push(`${label} (no room off the street)`); continue; }
  if (moved) MOVED.push(`${label}: ${moved.toFixed(1)} m off the street`);
  const h = Math.max(5, Math.round(b.h ? b.h / 4 : b.levels ? (b.levels * 3.3 + 2) / 4 : 7));
  filler.push({ h, p: round(p), wall: WALLS[b.id % WALLS.length], roof: '#b7bcc2', src: 'jamsil',
    ...(moved && { why: `OSM way ${b.id}, moved ${moved.toFixed(1)} m off the game's wider street` }) });
}

map.buildings = [...big, ...filler];

// ---- World Park: the lawn between the mall and Jamsil-ro ----
const lawnTop = [], lawnBottom = [];
for (let x = 616; x <= 660; x += 4) {
  const zRoad = nearestOn([x, 130], east).at[1] - 7;
  let z = zRoad - 1;
  while (z > 60 && !inPoly(x, z, hall) && Math.hypot(x - TOWER[0], z - TOWER[1]) > TOWER_R + 6) z -= 0.5;
  if (zRoad - z < 6) continue;
  lawnTop.push([x, z + 3]);
  lawnBottom.push([x, zRoad]);
}
const lawn = round([...lawnTop, ...lawnBottom.toReversed()]);
map.areas.push({ k: 'park', id: 'world-park', p: lawn, src: 'jamsil' });

// ---- the landmarks that draw the big places (core/haneul.js) ----
map.landmarks = map.landmarks.filter((l) => l.type !== 'haneulstore');
const cc = centre(whole).map(r1), hc = centre(hall).map(r1);
const tower = map.landmarks.findIndex((l) => l.type === 'haneultower');
map.landmarks.splice(tower, 0,
  { type: 'haneulstore', x: cc[0], z: cc[1], accent: '#4f8fd8',
    blocks: [
      { p: rel(complex, cc), h: H.hall },
      { p: rel(dept, cc), h: H.dept },
      { p: rel(hotel, cc), h: H.hotel, wall: '#e6e0d6', step: 3.2 },
    ],
    dome: { at: rel([[488, 161]], cc)[0], rx: 27, rz: 12, h: 7, ry: r1(Math.atan2(14.2, 45)) }, // the glass roof over the hall, along its long side
    board: { at: rel([centre(dept)], cc)[0], y: H.dept, ry: r1(Math.atan2(25, 63)), title: 'HANEUL', sub: 'DEPARTMENT STORE' } },
  { type: 'haneulstore', x: hc[0], z: hc[1], accent: '#2fa39a', wall: '#f6f4ef', glass: '#4a6072', // white panels and dark glass
    blocks: [{ p: rel(hall, hc), h: H.mall }, { p: rel(podiumDrawn, hc), h: H.podium }],
    vault: { at: [0, 0], len: 44, r: 11, ry: r1(Math.atan2(12.4, 29.2)) }, // the mall's long curved roof
    board: { at: [0, 0], y: H.mall + 6, ry: r1(Math.atan2(12.4, 29.2)), title: 'HANEUL MALL', sub: 'LAKESIDE SHOPPING' } });

map.meta.source = map.meta.source.replace(/ The HANEUL (department store and mall|complex)[^]*$/, '').replace('runs south from Olympic-ro to the island', 'runs south from Jamsil-ro to the island')
  + ' The HANEUL complex (department store, hotel and glass-roofed hall), HANEUL MALL and the buildings round Jamsil Station stand on their real outlines at 1/4 (OpenStreetMap; scripts/build-jamsil.mjs), drawn by core/haneul.js with Modu Tower (fictional, where the real 555 m tower is, at 1/2: 278 m).';

writeFileSync(file, JSON.stringify(map, null, 1) + '\n');

// ---- doors ----
const SPOTS = {
  'haneul-dept': [520.5, 119.2], // the store's north wall, on Olympic-ro
  'info-songpa': [552.2, 151.5], // the complex's east wall, on Songpa-daero
  'haneul-mall': [633, 106.5], // the mall's south wall, on World Park
  'modu-sky': [612.8, 120], // the ring before the stone portal on the tower's east face (core/tower-entrance.js: face 15.6 + 2.2 m)
};
const storesFile = path.join(R, 'stores.json');
let text = readFileSync(storesFile, 'utf8');
for (const [id, [x, z]] of Object.entries(SPOTS)) {
  const re = new RegExp(`("id": "${id}",[^]*?"at": )\\[[^\\]]*\\]`);
  if (!re.test(text)) throw new Error(`no "at" for ${id}`);
  text = text.replace(re, `$1[${r1(x + OFFSET[0])}, ${r1(z + OFFSET[1])}]`);
}
writeFileSync(storesFile, text);

console.log(`${filler.length} real buildings along the big streets; left out: ${LEFT.join(', ')}`);
console.log('pushed:\n  ' + PUSHED.join('\n  '));
console.log('moved:\n  ' + MOVED.join('\n  '));
console.log('World Park lawn (map metres):', JSON.stringify(lawn));
