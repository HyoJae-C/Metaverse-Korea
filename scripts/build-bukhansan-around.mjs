#!/usr/bin/env node
// The land round Baegundae, seen from the top (Yozi 2026-11-28: "the top has
// a lot of empty bits; when I get up there, draw it all in one go"). Under the
// top there was only a white sheet of cloud from the mountain's edge out to
// the painted ring; this is the real ground there instead, at 1/4 like the
// mountain (heights 1/4 above the station: [[hill-slope-rule]]), out to the
// ring 900 m away.
//
//   The ground: AWS Terrain Tiles (zoom 13) on a 16 m grid round the top,
//     each corner coloured by what OSM has there (wood, fields and parks,
//     bare rock, water; town where nothing is mapped: those are the towns at
//     the mountain's feet). Where the mountain itself is drawn at its true
//     height, its cells are left out (the mountain covers them).
//   The towns: OSM's buildings at 1/4 (footprint and height). OSM has few
//     buildings round here, so a town cell with none gets one or two made-up
//     low blocks (meta.approx): from the top they read as town, not as wood.
//
// Data: scripts/data/bukhansan-around.json, made by
// /mnt/project-files/bukhansan/data-prep/ (around_dem.py, around_osm.py,
// around_pack.py).
//
// On the way up the far country is the skyline seen from the stop nearest
// your height (Yozi 2026-11-29: from Baegundae's skyline, lower down you saw
// the Han behind ridges that really hide it): scripts/data/
// bukhansan-horizon-{center,haru,hut}.json, made by data-prep/view.py with the
// stop's real place and eye.
//
//   node scripts/build-bukhansan-around.mjs        writes regions/another-seoul/bukhansan-around.json and bukhansan-view-{stop}.json
//   node scripts/build-bukhansan-around.mjs --check prints the numbers only
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { toGame } from '../src/core/seoul-grid.js';
import { skyparkHeight } from '../src/core/skypark-ground.js';
import { OFFSET } from './build-bukhansan.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = path.join(root, 'public', 'regions', 'another-seoul');
const src = JSON.parse(readFileSync(path.join(root, 'scripts/data/bukhansan-around.json'), 'utf8'));
const l = JSON.parse(readFileSync(path.join(R, 'districts', 'bukhansan.json'), 'utf8')).landmarks.find((m) => m.type === 'bukhansan');

export const VIEW_STOPS = ['center', 'haru', 'hut']; // the stops on the way up with their own skyline (above the hut: Baegundae's, bukhansan-view.json)
export const AROUND = {
  cell: 16, // m: the ground's cells (64 m real; from the top the nearest are 120 m off)
  reach: 880, // m from anywhere on the way you can see it from (from 20 m up: game/bukhansan-park.js view): as far as the ground goes (the painted ring stands 900 m round you)
  pathFrom: 20, // m over the station: the way from here up is where it is seen from
  pathStep: 24, // m between the way's points kept for that
  sink: 1.5, // m: drawn this much under its height (where it meets the mountain, the mountain is on top)
  floor: 0.2, // m: never drawn under this: the city's flat ground (y 0) covers it there, and from up the mountain it showed as an empty fogged plain (towns lower than the station; Yozi 2026-11-29)
  stationKeep: 60, // m round the station: the land keeps under the town's own ground and roads
  cover: 1, // m: on the mountain the land's corners are kept at least this far under its own ground (a cell the mountain is drawn over at all four corners is left out)
  minSize: 1.6, // m: no building narrower than this (at 1/4 a house is 2-3 m)
  filler: { chance: 0.75, near: 420, farShare: 0.3, w: [2.4, 4.5], h: [1.6, 4.2] }, // made-up blocks in a town cell with no OSM building: how likely, and past `near` m from the way only this share of that (one block); how wide, how high (m)
};
const A = AROUND;
const [OX, OZ] = OFFSET;
const top = l.summit;
const BASE = top.ele - top.y * 4; // the station's height above the sea (as game/bukhansan-park.js)

// Real lat/lon of a point given in metres from the top (inverse of toGame, by two steps of Newton).
const [tx, tz] = [top.at[0] + OX, top.at[1] + OZ];
const T = (() => { // the top's lat/lon: walk from a guess
  let lat = 37.65863, lon = 126.978;
  for (let k = 0; k < 6; k++) { const [x, z] = toGame(lat, lon), [x1] = toGame(lat, lon + 1e-4), [, z1] = toGame(lat + 1e-4, lon); lon += ((tx - x) / (x1 - x)) * 1e-4; lat += ((tz - z) / (z1 - z)) * 1e-4; }
  return { lat, lon };
})();
const [x0g, z0g] = toGame(T.lat, T.lon), [xLon] = toGame(T.lat, T.lon + 1e-3), [, zLat] = toGame(T.lat + 1e-3, T.lon);
const perLon = (xLon - x0g) / 1e-3, perLat = (zLat - z0g) / 1e-3; // game m a degree (z grows south: perLat < 0)
const LL = (x, z) => ({ lat: T.lat + z / perLat, lon: T.lon + x / perLon }); // (x, z) from the top -> lat/lon
const G = (lat, lon) => { const [x, z] = toGame(lat, lon); return [x - tx, z - tz]; }; // lat/lon -> (x, z) from the top

const sample = (lat, lon) => { // the real height and the cover letter
  const r = (src.lat1 - lat) / src.step, c = (lon - src.lon0) / src.step;
  const i = Math.max(0, Math.min(src.rows - 2, Math.floor(r))), j = Math.max(0, Math.min(src.cols - 2, Math.floor(c))), fr = Math.max(0, Math.min(1, r - i)), fc = Math.max(0, Math.min(1, c - j));
  const m = src.m, e = (m[i][j] * (1 - fc) + m[i][j + 1] * fc) * (1 - fr) + (m[i + 1][j] * (1 - fc) + m[i + 1][j + 1] * fc) * fr;
  return { e, k: src.cover[Math.round(r)]?.[Math.round(c)] || '.' };
};
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const r1 = (v) => Math.round(v * 10) / 10;

// --- The ground ---------------------------------------------------------------
// Where it is seen from: the way, from 20 m up to the top. The ring of far country goes round you 900 m out, so the land
// reaches 880 m from every point of it (it was 880 m round the top only: lower down, looking out, between the land's
// edge and the ring lay the city's flat ground, fogged: an empty plain. Yozi 2026-11-29).
const way = [];
for (const t of l.trails) for (const [x, z, y] of t.p) {
  if (y < A.pathFrom) continue;
  const q = [x - top.at[0], z - top.at[1]];
  if (!way.some((o) => Math.hypot(o[0] - q[0], o[1] - q[1]) < A.pathStep)) way.push(q);
}
way.push([0, 0]);
const pathD = (x, z) => { let d = Infinity; for (const [a, b] of way) d = Math.min(d, Math.hypot(x - a, z - b)); return d; };
const xs = way.map((q) => q[0]), zs = way.map((q) => q[1]);
const x0 = Math.floor((Math.min(...xs) - A.reach) / A.cell) * A.cell, z0 = Math.floor((Math.min(...zs) - A.reach) / A.cell) * A.cell;
const nx = Math.ceil((Math.max(...xs) + A.reach - x0) / A.cell) + 1, nz = Math.ceil((Math.max(...zs) + A.reach - z0) / A.cell) + 1;
const side = nx;
const ys = new Array(nx * nz), ks = new Array(nx * nz), covered = new Uint8Array(nx * nz);
let poked = 0;
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const x = x0 + i * A.cell, z = z0 + j * A.cell, { lat, lon } = LL(x, z), s = sample(lat, lon), k = j * nx + i;
  ys[k] = (s.e - BASE) / 4;
  ks[k] = s.k === '.' ? 't' : s.k;
  const hm = skyparkHeight(l, x + top.at[0], z + top.at[1]);
  if (hm > 0 && ys[k] > hm - A.cover) { if (ys[k] - hm > 2) poked++; ys[k] = hm - A.cover; } // (under the mountain wherever it is drawn: the two heights come from different maps, and where the land's was the higher it stood over the mountain's own ground, the way and its trees, by the Visitor Center: Yozi 2026-11-29)
  covered[k] = hm > 0 ? 1 : 0; // (off the mountain it is 0: the land there is drawn, even under the station's height)
}
// A cell is drawn when it is inside the reach and the mountain does not cover all four corners.
const cells = [];
let dropped = 0;
for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
  const cx = x0 + (i + 0.5) * A.cell, cz = z0 + (j + 0.5) * A.cell;
  if (pathD(cx, cz) > A.reach) continue;
  const k = j * nx + i;
  if (covered[k] && covered[k + 1] && covered[k + nx] && covered[k + nx + 1]) { dropped++; continue; }
  cells.push(k);
}
const drawn = new Uint8Array(nx * nz); for (const k of cells) drawn[k] = 1;

// --- The towns: OSM's buildings, then made-up blocks in town cells with none ----------
const town = (x, z) => { const i = Math.floor((x - x0) / A.cell), j = Math.floor((z - z0) / A.cell); return i >= 0 && j >= 0 && i < nx - 1 && j < nz - 1 && drawn[j * nx + i] ? j * nx + i : -1; };
const onMountain = (x, z) => [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => skyparkHeight(l, x + a + top.at[0], z + b + top.at[1]) > 0);
const heightAt = (x, z) => (sample(LL(x, z).lat, LL(x, z).lon).e - BASE) / 4;
const [stx, stz] = [-top.at[0], -top.at[1]]; // the station (the district's 0, 0) from the top
const floorAt = (x, z, y) => (Math.hypot(x - stx, z - stz) < A.stationKeep ? y : Math.max(y, A.floor)); // (y as drawn: after the sink)
const builds = [], hasOsm = new Set();
for (const [lat, lon, w, d, h, ang] of src.buildings) {
  const [x, z] = G(lat, lon);
  if (pathD(x, z) > A.reach - 8) continue;
  const c = town(x, z); if (c < 0) continue;
  if (onMountain(x, z)) continue; // (the Visitor Center and the hut are the mountain's own)
  hasOsm.add(c);
  builds.push([r1(x), r1(z), r1(floorAt(x, z, heightAt(x, z) - A.sink)), r1(Math.max(A.minSize, w / 4)), r1(Math.max(A.minSize, d / 4)), r1(Math.max(1.2, h / 4)), Math.round(-ang * 100) / 100]);
}
const osmCount = builds.length;
for (const k of cells) {
  if (hasOsm.has(k)) continue;
  const corners = [k, k + 1, k + side, k + side + 1];
  if (corners.filter((q) => ks[q] === 't').length < 3) continue;
  const i = k % side, j = Math.floor(k / side);
  if (Math.max(...corners.map((q) => ys[q])) - Math.min(...corners.map((q) => ys[q])) > 6) continue; // (not on a steep slope: towns are on the flat)
  const f = A.filler, near = pathD(x0 + (i + 0.5) * A.cell, z0 + (j + 0.5) * A.cell) < f.near, cnt = hash(i, j) < f.chance * (near ? 1 : f.farShare) ? (near && hash(j, i) < 0.35 ? 2 : 1) : 0;
  for (let q = 0; q < cnt; q++) {
    const x = x0 + (i + 0.2 + hash(i + q * 7, j + 3) * 0.6) * A.cell, z = z0 + (j + 0.2 + hash(i + 5, j + q * 11) * 0.6) * A.cell;
    const w = f.w[0] + hash(i + q, j + 9) * (f.w[1] - f.w[0]), d = f.w[0] + hash(i + 2, j + q + 4) * (f.w[1] - f.w[0]), h = f.h[0] + hash(i + q + 8, j + 1) ** 2 * (f.h[1] - f.h[0]);
    if (pathD(x, z) > A.reach - 8 || onMountain(x, z)) continue;
    builds.push([r1(x), r1(z), r1(floorAt(x, z, heightAt(x, z) - A.sink)), r1(w), r1(d), r1(h), Math.round(hash(i + 3, j + q) * 314) / 100]);
  }
}

export const around = {
  credit: 'Ground from AWS Terrain Tiles (SRTM); land cover and buildings © OpenStreetMap contributors (ODbL). scripts/build-bukhansan-around.mjs',
  approx: [{ what: 'town blocks', why: `OSM has few buildings round Bukhansan: a town cell (${A.cell} m) with none gets one or two made-up low blocks so the towns read as towns from the top.` }],
  cell: A.cell, x0, z0, nx, nz, reach: A.reach, path: way.map(([x, z]) => [r1(x), r1(z)]), sink: A.sink, floor: A.floor, keep: [r1(stx), r1(stz), A.stationKeep], // (the ground's corners: not under floor, but round keep [x, z, r])
  y: ys.map((v) => Math.round(v * 2)), // (half metres)
  k: ks.join(''), // f wood, g grass/fields/parks, t town, r bare rock, w water
  cells: cells.map((k) => k), // the cells drawn (by their north-west corner's index)
  builds, // [x, z, y, w, d, h, ry] from the top, metres
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const json = JSON.stringify(around);
  console.log(JSON.stringify({ top: T, side, cells: cells.length, coveredByMountain: dropped, landOverMountain: poked, buildings: { osm: osmCount, made: builds.length - osmCount }, triangles: cells.length * 2 + builds.length * 10, kb: Math.round(json.length / 1024) }));
  if (!process.argv.includes('--check')) {
    writeFileSync(path.join(R, 'bukhansan-around.json'), json + '\n');
    for (const k of VIEW_STOPS) {
      const hz = JSON.parse(readFileSync(path.join(root, `scripts/data/bukhansan-horizon-${k}.json`), 'utf8'));
      writeFileSync(path.join(R, `bukhansan-view-${k}.json`), JSON.stringify({ credit: 'Skyline from AWS Terrain Tiles (SRTM); the Han River © OpenStreetMap contributors (ODbL). scripts/data/bukhansan-horizon-' + k + '.json', eye: hz.eye, n: hz.n, bands: hz.bands, ridge: hz.ridge, low: hz.low, han: hz.han, places: [] }) + '\n');
    }
  }
}
