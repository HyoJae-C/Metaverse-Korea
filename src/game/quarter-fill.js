// The all-1/4 size (?scale=quarter, core/world-scale.js), step 6 of the move:
// the real buildings between the districts, where the city used to end in bare
// or grey ground (public/regions/<region>/quarter/fill/, made by
// tools/seoul-city/build_fill.py). 132,000 of them, so only what the fog
// leaves is built: the 500 m tiles round you are fetched, and their 125 m
// cells made one a frame and dropped again behind you. They wear the same
// walls and roofs as the districts' own (core/world.js makeBuildings).
// Loaded with import(), only with the switch on.
import * as THREE from 'three';
import { makeBuildings, makeRibbons, COLORS } from '../core/world.js';
import { unpackBuilding, lift } from './quarter-map.js';

export const CELL = 125;
const LANES = [3.4, 3, 2.6, 1.7]; // widths by kind, as in the districts (build_quarter.py ROAD)
const LANE_Y = 0.036; // just under the districts' streets
const SOLID_REACH = 60; // m past the view: a tile's walls are solid before you get there

// A tile's buildings and lanes by cell: "cx,cz" -> { x, z (its middle), list, lanes }. One with
// fewer than 0 storeys stands on closed land, so it needs no blocker.
export function cellsOf(data, [tx, tz], index) {
  const cells = new Map(), k = index.tile / index.unit;
  const cellAt = (x, z) => {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), key = cx + ',' + cz;
    if (!cells.has(key)) cells.set(key, { x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, list: [], lanes: [] });
    return cells.get(key);
  };
  for (const f of data.r) {
    let x = f[1], z = f[2];
    const at = () => [tx * index.tile + x * index.laneUnit, tz * index.tile + z * index.laneUnit], p = [at()];
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push(at()); }
    cellAt(...p[p.length >> 1]).lanes.push({ w: LANES[f[0]], p, base: true, squareEnds: true }); // (plain joints: the fewest triangles)
  }
  for (const f of data.b) {
    const b = unpackBuilding([Math.abs(f[0]), f[1] + tx * k, f[2] + tz * k, ...f.slice(3)], index, 'fill');
    b.h0 = Math.max(4, b.h0); // (so a one-storey house has a real wall too: core/facades.js)
    if (f[0] > 0) b.solid = true;
    cellAt(...b.p[0]).list.push(b);
  }
  return cells;
}

// base: the folder's address. collision, groundY(x, z): the street's. mats:
// { walls, roofs } to wear (the districts' own).
export function createQuarterFill({ scene, base, collision, groundY, lowSpec = false, mats = null, fetchJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u)))) }) {
  const VIEW = lowSpec ? 200 : 300, DROP = VIEW + 80; // m from you to a cell's middle
  const tiles = new Map(); // "tx_tz" -> its cells, or null while it comes
  const city = scene.getObjectByName('world')?.children || [];
  mats ||= Object.fromEntries(['walls', 'roofs'].map((n) => [n, city.find((o) => o.name === n)?.material]));
  const laneMat = new THREE.MeshLambertMaterial({ color: COLORS.road, polygonOffset: true, polygonOffsetFactor: -1 });
  let index = null, have = new Set(), last = -1;
  fetchJson(base + 'index.json').then((j) => { index = j; have = new Set(j.tiles.map((t) => t.join('_'))); }).catch(() => {});
  const stats = { cells: 0, buildings: 0 };

  function build(c) {
    c.lifted ||= c.list.map((b) => lift(b, groundY));
    const { walls, roofs } = makeBuildings(c.lifted, lowSpec, mats);
    const lanes = makeRibbons(c.lanes.filter((r) => !r.p.some(([x, z]) => groundY(x, z) > 0.05)), COLORS.road, LANE_Y); // (a hill has its own ground: no flat lane through it)
    if (lanes) { lanes.name = 'lanes'; lanes.material.dispose(); lanes.material = laneMat; }
    c.meshes = [walls, roofs, lanes].filter(Boolean);
    for (const m of c.meshes) { m.name = 'fill-' + m.name; m.matrixAutoUpdate = false; m.receiveShadow = !lowSpec; }
    scene.add(...c.meshes);
    stats.cells++; stats.buildings += c.list.length;
  }
  function drop(c) {
    for (const m of c.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    c.meshes = null;
    stats.cells--; stats.buildings -= c.list.length;
  }
  function fetchTile(key) {
    tiles.set(key, null);
    fetchJson(`${base}${key}.json`).then((data) => {
      const cells = cellsOf(data, key.split('_').map(Number), index);
      for (const c of cells.values()) collision?.add(c.list.filter((b) => b.solid));
      tiles.set(key, cells);
    }).catch(() => setTimeout(() => tiles.delete(key), 15000)); // (asked again later)
  }

  // Every frame: at most one cell is made, the nearest first.
  function update(p, now = performance.now()) {
    if (!index || now - last < 50) return;
    last = now;
    const T = index.tile, R = VIEW + SOLID_REACH;
    for (let tx = Math.floor((p.x - R) / T); tx <= Math.floor((p.x + R) / T); tx++) for (let tz = Math.floor((p.z - R) / T); tz <= Math.floor((p.z + R) / T); tz++) {
      const key = tx + '_' + tz;
      if (have.has(key) && !tiles.has(key)) fetchTile(key);
    }
    let best = null, near = VIEW;
    for (const cells of tiles.values()) for (const c of cells?.values() || []) {
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (c.meshes && d > DROP) drop(c);
      else if (!c.meshes && d < near) { near = d; best = c; }
    }
    if (best) build(best);
  }
  return { update, stats, get ready() { return !!index; } };
}
