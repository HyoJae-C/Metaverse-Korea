// A plain strip of wall up a building, where one bay's windows would be.
//
// A tall shop sign (a circle, a triangle, an arch) is higher than the band of
// wall between two floors, so it sat over the window above the door (Yozi
// 2026-12-24). Taking out that one window would leave a hole in the rows
// ("only that floor without a window looks odd"), so the whole bay over the
// door is plain wall to the roof, as a stair core is, and the sign hangs on it.
//
// No new texture and no new mesh: the bay's quad is cut out of the wall's
// (core/world.js makeBuildings: four corners a wall, u in bays, v in storeys)
// and drawn with the strip of wall that stands between two windows, run back
// and forth across the bay so the courses and joints stay whole.
import * as THREE from 'three';
import { FACADE_WIN } from './facades.js';
import { layerOf, GROUND_SHIFT, WINDOWS } from './ground-floors.js';

// Where the plain bay's u turns, as [fraction of the bay, u] pairs. The strip
// between two windows is 1 - win/64 of a bay wide, centred on a whole u; odd
// ones only (the air conditioners hang by the even ones).
export function plainBay(win) {
  const half = (1 - win / 64) / 2 - 1 / 64;
  const m = Math.max(1, Math.ceil(1 / (2 * half))), p = 1 / (2 * m);
  const at = [[0, 1]];
  for (let j = 0; j < m; j++) at.push([(2 * j + 1) * p, j % 2 ? 1 - p : 1 + p]);
  at.push([1, 1]);
  return at;
}

// walls: world.js's wall mesh. doors: [{ x, z }] on a wall, each in the bay
// to clear. Returns how many bays were cleared.
// The walls shops' doors are on get show windows along their ground floor:
// the made one could have a brown house door or a shutter right beside the
// shop's own door, and its glass stuck out behind it (Yozi 2026-12-27).
export function shopWalls(walls, doors) {
  const a = walls?.geometry?.attributes, layer = a?.facade?.array, pos = a?.position.array;
  if (!layer) return 0;
  const near = new Map(), CELL = 16; // (doors by where they are: the walls are all of Seoul's)
  for (const d of doors) { const k = Math.floor(d.x / CELL) + ',' + Math.floor(d.z / CELL); near.has(k) ? near.get(k).push(d) : near.set(k, [d]); }
  let n = 0;
  for (let q = 0; q < layer.length; q += 4) {
    if (layer[q] < GROUND_SHIFT) continue; // (a plain wall, or one too short for a window)
    const i = q * 3, x1 = pos[i], z1 = pos[i + 2], dx = pos[i + 3] - x1, dz = pos[i + 5] - z1, len = Math.hypot(dx, dz);
    const on = (d) => { const t = ((d.x - x1) * dx + (d.z - z1) * dz) / len; return t >= 0 && t <= len && Math.abs((d.x - x1) * dz - (d.z - z1) * dx) / len < 0.03; };
    let hit = false;
    for (let cx = Math.floor((Math.min(x1, x1 + dx) - 0.1) / CELL); cx <= Math.floor((Math.max(x1, x1 + dx) + 0.1) / CELL) && !hit; cx++) {
      for (let cz = Math.floor((Math.min(z1, z1 + dz) - 0.1) / CELL); cz <= Math.floor((Math.max(z1, z1 + dz) + 0.1) / CELL) && !hit; cz++) hit = !!near.get(cx + ',' + cz)?.some(on);
    }
    if (!hit) continue;
    for (let c = 0; c < 4; c++) layer[q + c] = layerOf(layer[q + c]) + WINDOWS * GROUND_SHIFT;
    n++;
  }
  if (n) a.facade.needsUpdate = true;
  return n;
}

export function plainColumns(walls, doors) {
  const g = walls?.geometry;
  if (!g?.attributes?.facade || !doors.length) return 0;
  const pos = g.attributes.position.array, uv = g.attributes.uv.array, layer = g.attributes.facade.array, many = g.attributes.bays?.array;
  // (a far wall's u starts before its first window and ends after its last: core/world.js)
  const count1 = (q) => many?.[q * 4] || Math.round(uv[q * 8 + 2]), ends = (q) => (many?.[q * 4] ? [uv[q * 8], uv[q * 8 + 2]] : [0, count1(q)]);
  // Which bays of which wall (a wall: four vertices from 4q).
  const cut = new Map();
  for (const d of doors) {
    let first = -1; // (a wall in two pieces, one over the other, is cut in both: a building with its real floors, core/world.js)
    for (let q = 0; q < pos.length / 12; q++) {
      const a = q * 12, x1 = pos[a], z1 = pos[a + 2], dx = pos[a + 3] - x1, dz = pos[a + 5] - z1;
      if (Math.abs(d.x - x1) > Math.abs(dx) + 0.1 || Math.abs(d.z - z1) > Math.abs(dz) + 0.1) continue;
      if (first >= 0 && [0, 2, 3, 5].some((i) => pos[first + i] !== pos[a + i])) continue;
      const len = Math.hypot(dx, dz);
      const n = count1(q), [u0, u1] = ends(q);
      if (!(FACADE_WIN[layerOf(layer[q * 4])] > 0) || n < 1 || len < 1) continue;
      const t = ((d.x - x1) * dx + (d.z - z1) * dz) / len;
      if (t < 0 || t > len || Math.abs((d.x - x1) * dz - (d.z - z1) * dx) / len > 0.08) continue;
      if (!cut.has(q)) cut.set(q, new Set());
      cut.get(q).add(Math.max(0, Math.min(n - 1, Math.floor(u0 + (t / len) * (u1 - u0)))));
      if (first < 0) first = a;
    }
  }
  if (!cut.size) return 0;

  // Each cut wall becomes pieces [from, to, u at from, u at to] (from, to: 0…1 along it).
  const pieces = new Map();
  let more = 0, bays = 0;
  for (const [q, ks] of cut) {
    const n = count1(q), [u0, u1] = ends(q), at = (u) => (u - u0) / (u1 - u0), list = [], turns = plainBay(FACADE_WIN[layerOf(layer[q * 4])]);
    let run = u0;
    for (let k = 0; k <= n; k++) {
      if (k < n && !ks.has(k)) continue;
      const end = k < n ? k : u1;
      if (end > run) list.push([at(run), at(end), run, end]);
      if (k < n) { for (let i = 1; i < turns.length; i++) list.push([at(k + turns[i - 1][0]), at(k + turns[i][0]), turns[i - 1][1], turns[i][1]]); bays++; }
      run = k + 1;
    }
    pieces.set(q, list);
    more += list.length - 1;
  }

  const count = pos.length / 3, index = Array.from(g.index.array);
  for (const name of Object.keys(g.attributes)) {
    const old = g.attributes[name], size = old.itemSize, arr = new old.array.constructor((count + more * 4) * size);
    arr.set(old.array);
    let at = count;
    for (const [q, list] of pieces) {
      const s = q * 4, corner = (c) => old.array.slice((s + c) * size, (s + c + 1) * size);
      const c0 = corner(0), c1 = corner(1), c2 = corner(2), c3 = corner(3);
      list.forEach(([f, t, uf, ut], i) => {
        const v = i ? at : s; // (the first piece takes the wall's own four corners)
        if (i) at += 4;
        for (let c = 0; c < 4; c++) {
          const from = c === 0 || c === 3, lo = c < 2 ? c0 : c3, hi = c < 2 ? c1 : c2, k = from ? f : t;
          for (let e = 0; e < size; e++) arr[(v + c) * size + e] = name === 'position' ? lo[e] + (hi[e] - lo[e]) * k : lo[e];
          if (name === 'uv') arr[(v + c) * size] = from ? uf : ut;
        }
        if (i && name === 'position') index.push(v, v + 1, v + 2, v, v + 2, v + 3);
      });
    }
    g.setAttribute(name, new THREE.BufferAttribute(arr, size, old.normalized));
  }
  g.setIndex(index);
  return bays;
}
