// The all-1/4 size (?scale=quarter, core/world-scale.js), step 6 of the move:
// the real buildings between the districts, where the city used to end in bare
// or grey ground (public/regions/<region>/quarter/fill/, made by
// tools/seoul-city/build_fill.py). 132,000 of them, so only what the fog
// leaves is built: the 500 m tiles round you are fetched, and their 125 m
// cells made one a frame and dropped again behind you. They wear the same
// walls and roofs as the districts' own (core/world.js makeBuildings).
// Loaded with import(), only with the switch on.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeBuildings, makeFlatPolys, makeRibbons, pineCrown, COLORS } from '../core/world.js';
import { pointInPoly } from '../core/collision.js';
import { bareTree } from '../core/bare-tree.js';
import { BARE, leafHash } from '../core/season.js';
import { STOREY_M, TRUNK_K } from '../core/world-scale.js';
import { unpackBuilding, lift } from './quarter-map.js';
import { MOODS } from '../core/building-moods.js';
import { castTypes } from '../core/building-types.js';
import { CUTE } from '../core/cute.js';
import { addSoft, dropSoft } from './soft-near.js';
import { addFine, dropFine, updateFine } from './fine-detail.js';
import { moodAt } from './street-moods.js';
import { createPlaces } from './quarter-places.js';
import { paintGround } from './quarter-ground.js';

export const CELL = 125;
const LANES = [3.4, 3, 2.6, 1.7]; // widths by kind, as in the districts (build_quarter.py ROAD)
const LANE_Y = 0.036; // just under the districts' streets
const LAWNS = [[COLORS.park, 0.014], [0x93bd7c, 0.016]]; // a park or lawn, a wood: colour and height, over closed land and under every street
const SOLID_REACH = 60; // m past the view: a tile's walls are solid before you get there

// A tile's buildings, lanes, lawns and trees by cell: "cx,cz" -> { x, z (its middle), list, lanes, lawns, trees }. One with
// fewer than 0 storeys stands on closed land, so it needs no blocker.
export function cellsOf(data, [tx, tz], index) {
  const cells = new Map(), k = index.tile / index.unit;
  const cellAt = (x, z) => {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), key = cx + ',' + cz;
    if (!cells.has(key)) cells.set(key, { x: (cx + 0.5) * CELL, z: (cz + 0.5) * CELL, list: [], lanes: [], lawns: [[], []], trees: [] });
    return cells.get(key);
  };
  for (const f of data.r) {
    let x = f[1], z = f[2];
    const at = () => [tx * index.tile + x * index.laneUnit, tz * index.tile + z * index.laneUnit], p = [at()];
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push(at()); }
    cellAt(...p[p.length >> 1]).lanes.push({ w: LANES[f[0]], p, base: true, squareEnds: true }); // (plain joints: the fewest triangles)
  }
  const { laneUnit: u, tile: T } = index;
  for (const f of data.g || []) { // (cut along the cells: any point well inside says which)
    let x = f[1], z = f[2], mx = 0, mz = 0;
    const p = [[tx * T + x * u, tz * T + z * u]];
    for (let i = 3; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; p.push([tx * T + x * u, tz * T + z * u]); }
    for (const q of p) { mx += q[0] / p.length; mz += q[1] / p.length; }
    cellAt(mx, mz).lawns[f[0]].push(p);
  }
  for (let i = 0; i < (data.t || []).length; i += 2) { const x = tx * T + data.t[i] * u, z = tz * T + data.t[i + 1] * u; cellAt(x, z).trees.push([x, z]); }
  for (const f of data.b) {
    const b = unpackBuilding([Math.abs(f[0]), f[1] + tx * k, f[2] + tz * k, ...f.slice(3)], index, 'fill');
    b.h0 = Math.max(4, b.h0); // (so a one-storey house has a real wall too: core/facades.js)
    if (f[0] > 0) b.solid = true;
    cellAt(...b.p[0]).list.push(b);
  }
  return cells;
}

// The two kinds of tree, trunk and crown in one mesh: an evergreen, and a round
// one (bare in winter). About 2 m tall at instance size 1, as a real one of 8 m.
export function treeKinds() {
  const paint = (g, hex) => {
    if (g.index) g = g.toNonIndexed();
    g.deleteAttribute('uv');
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  };
  const barkOn = (g) => paint(g, 0x8a705a);
  const trunk = (h) => paint(new THREE.CylinderGeometry(0.15 * TRUNK_K, 0.21 * TRUNK_K, h, 5, 1, true).translate(0, h / 2, 0), 0xa47a55);
  return [
    mergeGeometries([trunk(1.2), paint(pineCrown(), 0x5f9e5a)]).scale(0.42, 0.42, 0.42),
    BARE ? barkOn(bareTree('round', true)).scale(0.54, 0.54, 0.54) : mergeGeometries([trunk(1.6), paint(new THREE.IcosahedronGeometry(1.25, 1).translate(0, 2.5, 0), 0x8fcf7a)]).scale(0.54, 0.54, 0.54),
  ];
}

// base: the folder's address. collision, groundY(x, z): the street's. mats:
// { walls, roofs } to wear (the districts' own). onTile(outlines): new walls have come.
export function createQuarterFill({ scene, base, collision, groundY, places = [], lowSpec = false, mats = null, onTile = null, fetchJson = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u)))) }) {
  const VIEW = lowSpec ? 200 : 300, DROP = VIEW + 80, TREES = lowSpec ? 120 : 190; // m from you to a cell's middle
  const FAR = lowSpec ? 320 : 420, TALL = 5 * STOREY_M; // out to here only a cell's taller buildings (across the Han the far bank was a bare line); the fog has the rest
  const tiles = new Map(); // "tx_tz" -> its cells, or null while it comes
  const city = scene.getObjectByName('world')?.children || [];
  mats ||= Object.fromEntries(['walls', 'roofs'].map((n) => [n, city.find((o) => o.name === n)?.material]));
  const laneMat = new THREE.MeshLambertMaterial({ color: COLORS.road, polygonOffset: true, polygonOffsetFactor: -1 });
  const laneMats = new Map(); // (each kind of neighbourhood has its own paving)
  const laneOf = (mood) => { if (!laneMats.has(mood)) { const m = laneMat.clone(); m.color.setHex(MOODS[mood].lane); laneMats.set(mood, m); } return laneMats.get(mood); };
  const treeMat = new THREE.MeshLambertMaterial({ vertexColors: true }), lawnMats = LAWNS.map(([color]) => new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -1 }));
  let kinds = null; // the trees' two meshes, made with the first tree
  let index = null, have = new Set(), last = -1;
  fetchJson(base + 'index.json').then((j) => { index = j; have = new Set(j.tiles.map((t) => t.join('_'))); }).catch(() => {});
  paintGround(scene);
  const stats = { cells: 0, buildings: 0 };

  // The cell's buildings, each with its type: the streets of the neighbourhood it is in.
  const raise = (c) => { c.lifted = c.list.map((b) => lift(b, groundY)); };
  function typed(c) {
    if (c.cast) return c.lifted;
    if (!c.lifted) raise(c);
    c.cast = true;
    for (const b of c.lifted) b.mood = moodAt(b.p[0][0], b.p[0][1]);
    castTypes(c.lifted, { roads: c.lanes, near: true });
    return c.lifted;
  }
  function build(c) {
    typed(c);
    const { walls, roofs } = makeBuildings(c.lifted, lowSpec, mats, 'big');
    const lanes = makeRibbons(c.lanes.filter((r) => !r.p.some(([x, z]) => groundY(x, z) > 0.05)), COLORS.road, LANE_Y); // (a hill has its own ground: no flat lane through it)
    if (lanes) { lanes.name = 'lanes'; lanes.material.dispose(); lanes.material = laneOf(moodAt(c.x, c.z)); }
    const lawns = c.lawns.map((list, i) => {
      const m = makeFlatPolys(list, LAWNS[i][0], LAWNS[i][1]);
      if (m) { m.name = 'lawn'; m.material.dispose(); m.material = lawnMats[i]; }
      return m;
    });
    c.meshes = [walls, roofs, lanes, ...lawns].filter(Boolean);
    for (const m of c.meshes) { m.name = 'fill-' + m.name; m.matrixAutoUpdate = false; m.receiveShadow = !lowSpec; }
    scene.add(...c.meshes);
    for (const m of [walls, roofs]) m?.geometry.deleteAttribute('home');
    if (CUTE && walls) c.soft = addSoft(c.lifted, [walls, roofs].filter(Boolean), scene, mats);
    c.fine = addFine(c.lifted, scene, mats, lowSpec);
    stats.cells++; stats.buildings += c.list.length;
  }
  // The trees come nearer than the walls do: small, and many.
  function plant(c) {
    kinds ||= treeKinds();
    const at = new THREE.Object3D();
    c.wood = [[], []];
    for (const [x, z] of c.trees) if (groundY(x, z) < 0.05) c.wood[leafHash(x, z) < 0.4 ? 0 : 1].push([x, z]);
    c.wood = c.wood.map((list, i) => {
      if (!list.length) return null;
      const m = new THREE.InstancedMesh(kinds[i], treeMat, list.length);
      list.forEach(([x, z], k) => {
        const s = 0.75 + leafHash(z, x) * 0.7;
        at.position.set(x, 0, z); at.rotation.y = x * 7; at.scale.set(s, s, s); at.updateMatrix();
        m.setMatrixAt(k, at.matrix);
      });
      m.name = 'fill-trees'; m.matrixAutoUpdate = false; m.castShadow = !lowSpec;
      return m;
    }).filter(Boolean);
    if (c.wood.length) scene.add(...c.wood);
  }
  function fell(c) {
    for (const m of c.wood) { m.removeFromParent(); m.dispose(); } // (the geometry is shared)
    c.wood = null;
  }
  // From afar: the tall ones alone.
  function sketch(c) {
    const tall = typed(c).filter((b) => b.h >= TALL);
    c.far = [];
    if (!tall.length) return;
    const { walls, roofs } = makeBuildings(tall, lowSpec, mats, 'big');
    c.far = [walls, roofs].filter(Boolean);
    for (const m of c.far) { m.geometry.deleteAttribute('home'); m.name = 'fill-far'; m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = false; }
    scene.add(...c.far);
  }
  function forget(c) {
    for (const m of c.far) { m.removeFromParent(); m.geometry.dispose(); }
    c.far = null;
  }
  function drop(c) {
    dropFine(c.fine); dropSoft(c.soft); c.soft = null;
    for (const m of c.meshes) { m.removeFromParent(); m.geometry.dispose(); }
    c.meshes = null;
    stats.cells--; stats.buildings -= c.list.length;
  }
  // A place made since the tiles were (build_fill.py keeps off the ones it knew).
  // (a place opens land the tiles were made without: the houses on it and beside it get their walls)
  const runs = places.flatMap(({ data }) => data.open), opened = ([x, z]) => runs.some(([x0, z0, x1, z1]) => x > x0 - 10 && x < x1 + 10 && z > z0 - 10 && z < z1 + 10);
  const taken = places.flatMap(({ data }) => data.ground.map((p) => [data.box, p]));
  const isTaken = ([x, z]) => taken.some(([b, p]) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && pointInPoly(x, z, p));
  function clear(cells) {
    if (!taken.length) return;
    for (const c of cells.values()) {
      c.list = c.list.filter((b) => !b.p.some(isTaken));
      c.lanes = c.lanes.filter((r) => !r.p.some(isTaken));
      c.trees = c.trees.filter((t) => !isTaken(t));
    }
  }
  function fetchTile(key) {
    tiles.set(key, null);
    fetchJson(`${base}${key}.json`).then((data) => {
      const cells = cellsOf(data, key.split('_').map(Number), index);
      clear(cells);
      const solid = [...cells.values()].flatMap((c) => c.list.filter((b) => b.solid || opened(b.p[0])));
      collision?.add(solid);
      tiles.set(key, cells);
      onTile?.(solid.map((b) => b.p));
    }).catch(() => setTimeout(() => tiles.delete(key), 15000)); // (asked again later)
  }

  const made = createPlaces({ scene, places, groundY, lowSpec }); // (the real places brought to life: game/quarter-places.js)
  let then = 0;
  // Every frame: at most one cell is made or planted, the nearest first.
  function update(p, now = performance.now()) {
    updateFine(p);
    made.update(p, Math.min(0.1, (now - then) / 1000));
    then = now;
    if (!index || now - last < 50) return;
    last = now;
    const T = index.tile, R = Math.max(VIEW + SOLID_REACH, FAR);
    for (let tx = Math.floor((p.x - R) / T); tx <= Math.floor((p.x + R) / T); tx++) for (let tz = Math.floor((p.z - R) / T); tz <= Math.floor((p.z + R) / T); tz++) {
      const key = tx + '_' + tz;
      if (have.has(key) && !tiles.has(key)) fetchTile(key);
    }
    let best = null, near = VIEW, faint = null, off = FAR;
    for (const cells of tiles.values()) for (const c of cells?.values() || []) {
      const dx = c.x - p.x, dz = c.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (c.wood && d > TREES + 40) fell(c);
      else if (!c.wood && c.meshes && d < TREES && c.trees.length) { plant(c); return; }
      if (c.far && (c.meshes || d > FAR + 60)) forget(c);
      if (c.meshes && d > DROP) drop(c);
      else if (!c.meshes && d < near) { near = d; best = c; }
      else if (!c.meshes && !c.far && d < off) { off = d; faint = c; }
    }
    // (its ground heights one look, its types the next, then its walls: together they were a long frame)
    const next = best || faint;
    if (next && !next.lifted) raise(next);
    else if (next && !next.cast) typed(next);
    else if (best) build(best);
    else if (faint) sketch(faint);
  }
  return { update, stats, get ready() { return !!index; } };
}
