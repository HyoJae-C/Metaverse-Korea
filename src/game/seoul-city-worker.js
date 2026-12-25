// Builds one whole-Seoul city tile (tools/seoul-city/build_tiles.py) into
// plain arrays, off the main thread: ground, roads, building walls and roofs
// in 250 m cells, and a bridge-deck height grid for riding over the river.
// Each cell comes twice: as it is, and `far`, a plain box a building for when
// it is a street or two away. `coarse`: the ground on every n-th point only.
import { ShapeUtils, Vector2 } from 'three';
import { facadesFor, PLAIN, FACADE_ROOFS, BAY, STOREY } from '../core/facades.js';

const WALL_TINTS = [0xfbe3d3, 0xfff1d0, 0xe3f0f7, 0xefe4f7, 0xe2f2dc, 0xffd9c7, 0xdfe8f1, 0xfaf3e6, 0xf6dcd2, 0xe9d8c6, 0xd6e4ea, 0xf3e5c8];
const ROOF_TINTS = [0xe08f78, 0xb7c7a0, 0x8fb0c4, 0xc9a3c9, 0x9cc28a, 0xe8a07f, 0xa7b5c9, 0xd9c5a3, 0xd49a8a, 0xb8a089, 0x93b3bd, 0xd8b98a];
// Road kinds from the builder: 1 motorway/trunk, 2 primary/secondary, 3 tertiary,
// 4 residential, 5 service, 6 cycleway/pedestrian, 7 ramps. Widths in game metres
// (about real / 4, but wide enough to ride; the base map draws its big roads 14 and 10 m).
const ROAD_W = [0, 12, 8, 5.5, 3.2, 2.2, 2, 4.5];
const ROAD_C = [0, 0x7f7c84, 0x7f7c84, 0x8d8a8f, 0x8d8a8f, 0x9a979b, 0xc0503f, 0x7f7c84];
const LC_COL = [0xe9e2d0, 0x7cc4e8, 0x9fd486, 0x8cc77a, 0xa8a297];
const CELLS = 4;
const DECK = 250; // deck grid a side (4 m)
const ROOFS = 1000; // roof grid a side (1 m): narrow streets stay open between the houses

const FAR_AREA = 6; // far away, buildings smaller than this (game m²) are left out

// The box round outline p, turned to its longest wall, shrunk to the
// outline's own area so a street doesn't close up behind an L-shaped house.
function boxOf(p) {
  let best = 0, ux = 1, uz = 0, area = 0;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], l = Math.hypot(bx - ax, bz - az);
    area += ax * bz - bx * az;
    if (l > best) { best = l; ux = (bx - ax) / l; uz = (bz - az) / l; }
  }
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, z] of p) { const a = x * ux + z * uz, b = -x * uz + z * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const k = Math.sqrt(Math.min(1, Math.abs(area) / 2 / ((a1 - a0) * (b1 - b0) || 1))), am = (a0 + a1) / 2, bm = (b0 + b1) / 2, ha = (a1 - a0) / 2 * k, hb = (b1 - b0) / 2 * k;
  const at = (a, b) => [a * ux - b * uz, a * uz + b * ux];
  return [at(am - ha, bm + hb), at(am + ha, bm + hb), at(am + ha, bm - hb), at(am - ha, bm - hb)]; // (counter-clockwise in x, -z)
}

const rgb = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

self.onmessage = async (e) => {
  const { url, tile, grid: G0, coarse = 1, lc: LC, q, x0, z0, quarter } = e.data;
  // quarter: every building exactly 1/4 of its real height, windows and storeys too
  // (the tiles hold the game's heights; build_tiles.py game_h, turned back into real metres)
  const realOf = (h) => (h <= 9 ? h / 0.75 : 12 + (h - 9) / 0.45);
  const STO = quarter ? 3.3 / 4 : STOREY, BY = quarter ? 3 / 4 : BAY;
  const raw = await (await fetch(url)).arrayBuffer();
  // (gzip inside; a server that already unpacked it hands over the plain bytes)
  const head = new Uint8Array(raw, 0, 2);
  const buf = head[0] === 0x1f && head[1] === 0x8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw;
  const dv = new DataView(buf);
  let o = 12;
  const grid = (G0 - 1) / coarse + 1;
  const hgt = new Float32Array(grid * grid);
  for (let j = 0; j < grid; j++) for (let i = 0; i < grid; i++) hgt[j * grid + i] = dv.getInt16(o + 2 * (j * G0 + i) * coarse, true) / 100;
  o += 2 * G0 * G0;
  const lc = new Uint8Array(buf, o, LC * LC); o += LC * LC;
  const cx = x0 + tile / 2, cz = z0 + tile / 2;
  const step = tile / (grid - 1);
  const ground = (x, z) => {
    const gx = Math.min(grid - 1.001, Math.max(0, (x - x0) / step)), gz = Math.min(grid - 1.001, Math.max(0, (z - z0) / step));
    const ix = gx | 0, iz = gz | 0, fx = gx - ix, fz = gz - iz;
    const a = hgt[iz * grid + ix], b = hgt[iz * grid + ix + 1], c = hgt[(iz + 1) * grid + ix], d = hgt[(iz + 1) * grid + ix + 1];
    // (the two triangles the ground is drawn with, so nothing sinks into it)
    return fx + fz <= 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  };

  // Ground colour image.
  const img = new Uint8Array(LC * LC * 4);
  const pal = LC_COL.map((h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255]);
  for (let i = 0; i < LC * LC; i++) {
    // (texture row 0 is the tile's south edge, uv v = 0; the land-cover rows run from the north)
    const c = pal[lc[(LC - 1 - ((i / LC) | 0)) * LC + (i % LC)]] || pal[0];
    let hsh = Math.imul(i ^ (i >>> 7), 0x9e3779b1); hsh ^= hsh >>> 15; hsh = Math.imul(hsh, 0x85ebca6b); hsh ^= hsh >>> 13;
    const n = (hsh & 7) - 4; // a little grain
    img[i * 4] = c[0] + n; img[i * 4 + 1] = c[1] + n; img[i * 4 + 2] = c[2] + n; img[i * 4 + 3] = 255;
  }

  // Buildings.
  const nb = dv.getUint32(o, true); o += 4;
  const blds = [];
  for (let i = 0; i < nb; i++) {
    const n = dv.getUint16(o, true), h = dv.getUint16(o + 2, true) / 10; o += 4;
    const p = [];
    for (let k = 0; k < n; k++, o += 4) p.push([cx + dv.getInt16(o, true) * q, cz + dv.getInt16(o + 2, true) * q]);
    blds.push({ p, h, d: 'city' });
  }
  const facades = facadesFor(blds);
  const RS = tile / ROOFS;
  const roofs = new Uint16Array(ROOFS * ROOFS); // cm above -50 m (0: no building)
  const cells = [];
  const empty = () => ({ wPos: [], wNor: [], wUv: [], wCol: [], wKind: [], wIdx: [], rPos: [], rCol: [], rIdx: [] });
  for (let i = 0; i < CELLS * CELLS; i++) cells.push({ ...empty(), far: empty(), sPos: [], sCol: [], sIdx: [] });
  const cellOf = (x, z) => cells[Math.min(CELLS - 1, Math.max(0, ((z - z0) / tile * CELLS) | 0)) * CELLS + Math.min(CELLS - 1, Math.max(0, ((x - x0) / tile * CELLS) | 0))];
  const col = [0, 0, 0], roof = [0, 0, 0];
  blds.forEach((b, bi) => {
    let p = b.p;
    let area = 0;
    for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length]; area += ax * bz - bx * az; }
    if (area > 0) p = [...p].reverse(); // (counter-clockwise in x, -z, as world.js: walls face out)
    let lo = Infinity, hi = -Infinity, mx = 0, mz = 0;
    for (const [x, z] of p) { const g = ground(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g); mx += x; mz += z; }
    mx /= p.length; mz /= p.length;
    const C = cellOf(mx, mz);
    const base = lo - 0.3, top = hi + (quarter ? realOf(b.h) / 4 : b.h);
    const topCm = Math.round((top + 50) * 100);
    // roof grid (1 m): keeps riders and the camera out of buildings
    let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
    for (const [x, z] of p) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
    let hit = false;
    for (let gz = Math.max(0, Math.floor((bz0 - z0) / RS)); gz <= Math.min(ROOFS - 1, Math.floor((bz1 - z0) / RS)); gz++) {
      for (let gx = Math.max(0, Math.floor((bx0 - x0) / RS)); gx <= Math.min(ROOFS - 1, Math.floor((bx1 - x0) / RS)); gx++) {
        const px = x0 + (gx + 0.5) * RS, pz = z0 + (gz + 0.5) * RS;
        let inside = false;
        for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
          const [xi, zi] = p[i], [xj, zj] = p[j];
          if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) inside = !inside;
        }
        if (inside) { roofs[gz * ROOFS + gx] = Math.max(roofs[gz * ROOFS + gx], topCm); hit = true; }
      }
    }
    if (!hit) for (let i = 0; i < p.length; i++) { // (too thin for any cell's middle: the cells under its outline)
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2) || 1;
      for (let j = 0; j < n; j++) {
        const gx = Math.floor((ax + (bx - ax) * j / n - x0) / RS), gz = Math.floor((az + (bz - az) * j / n - z0) / RS);
        if (gx >= 0 && gz >= 0 && gx < ROOFS && gz < ROOFS) roofs[gz * ROOFS + gx] = Math.max(roofs[gz * ROOFS + gx], topCm);
      }
    }
    const t = (bi * 7 + p.length) % WALL_TINTS.length;
    let wc = WALL_TINTS[t], rc = ROOF_TINTS[t];
    const { kind, layer, pick, tint } = facades[bi];
    if (kind !== PLAIN) { wc = tint; rc = FACADE_ROOFS[kind][(pick >> 3) % FACADE_ROOFS[kind].length]; }
    [col[0], col[1], col[2]] = rgb(wc); [roof[0], roof[1], roof[2]] = rgb(rc);
    const storeys = Math.max(1, Math.round((top - base) / STO));
    draw(C, p, base, top, storeys, kind, layer);
    if (Math.abs(area) / 2 > FAR_AREA) draw(C.far, p.length > 4 ? boxOf(p) : p, base, top, storeys, kind, layer);
  });

  // One building's walls and roof into C (outline p, wall colour col, roof colour roof).
  function draw(C, p, base, top, storeys, kind, layer) {
    let u = 0;
    for (let i = 0; i < p.length; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.01) continue;
      let v0 = base / STO, v1 = top / STO, u0 = u / BY, u1 = (u + len) / BY;
      if (kind !== PLAIN) { v0 = 0; v1 = storeys; u0 = 0; u1 = (len < BY * 0.6 ? 0 : Math.max(1, Math.round(len / BY))) || 0.06; }
      const s = C.wPos.length / 3;
      C.wPos.push(x1, base, z1, x2, base, z2, x2, top, z2, x1, top, z1);
      C.wUv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      const nx = Math.round(-(z2 - z1) / len * 127), nz = Math.round((x2 - x1) / len * 127);
      for (let k = 0; k < 4; k++) { C.wNor.push(nx, 0, nz); C.wCol.push(col[0], col[1], col[2]); C.wKind.push(layer); }
      C.wIdx.push(s, s + 1, s + 2, s, s + 2, s + 3);
      u += len;
    }
    let tris;
    try { tris = ShapeUtils.triangulateShape(p.map(([x, z]) => new Vector2(x, -z)), []); } catch { tris = []; }
    const s = C.rPos.length / 3;
    for (const [x, z] of p) { C.rPos.push(x, top, z); C.rCol.push(roof[0], roof[1], roof[2]); }
    for (const [a, bb, c] of tris) C.rIdx.push(s + a, s + c, s + bb);
  }

  // Roads: ribbons that follow the ground; bridges run straight between their ends.
  const nr = dv.getUint32(o, true); o += 4;
  const bigRoads = { sPos: [], sCol: [], sIdx: [] };
  const deck = new Float32Array(DECK * DECK).fill(-1e9);
  const dstep = tile / DECK;
  const list = [];
  for (let i = 0; i < nr; i++) {
    const k = dv.getUint8(o), flag = dv.getUint8(o + 1), n = dv.getUint16(o + 2, true); o += 4;
    const p = [];
    for (let j = 0; j < n; j++, o += 4) p.push([cx + dv.getInt16(o, true) * q, cz + dv.getInt16(o + 2, true) * q]);
    list.push({ k, flag, p });
  }
  list.sort((a, b) => b.k - a.k); // small roads first, big ones drawn over
  for (const { k, flag, p } of list) {
    if (flag === 2) continue; // tunnels: under the ground
    // densify to 8 m
    const pts = [];
    for (let j = 0; j < p.length - 1; j++) {
      const [ax, az] = p[j], [bx, bz] = p[j + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 8));
      for (let s = 0; s < steps; s++) pts.push([ax + (bx - ax) * s / steps, az + (bz - az) * s / steps]);
    }
    pts.push(p[p.length - 1]);
    let L = 0; const acc = [0];
    for (let j = 1; j < pts.length; j++) acc.push(L += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
    const y0 = ground(...pts[0]), y1 = ground(...pts[pts.length - 1]);
    const lift = 0.04 + (8 - k) * 0.006 + (flag === 1 ? 0.5 : 0);
    const ys = pts.map((pt, j) => (flag === 1 ? y0 + (y1 - y0) * (acc[j] / (L || 1)) : ground(...pt)) + lift);
    const w = ROAD_W[k] / 2, c = rgb(ROAD_C[k]);
    const big = k <= 3 || k === 7 || flag === 1; // big roads and bridges: one mesh a tile; small ones go with the cells
    let last = null; // the cell mesh the last point went into
    for (let j = 0; j < pts.length; j++) {
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const put = (C) => { C.sPos.push(pts[j][0] - dz * w, ys[j], pts[j][1] + dx * w, pts[j][0] + dz * w, ys[j], pts[j][1] - dx * w); C.sCol.push(...c, ...c); };
      const C = big ? bigRoads : cellOf(pts[j][0], pts[j][1]);
      const to = last || C, s = to.sPos.length / 3;
      put(to);
      if (j > 0) to.sIdx.push(s - 2, s, s - 1, s - 1, s, s + 1);
      if (to !== C) put(C); // (over a cell's edge: the next stretch starts here in the next cell)
      last = C;
      if (flag === 1) { // mark the deck so a rider rolls over it
        for (let t = -w; t <= w; t += 2) {
          const gx = Math.floor((pts[j][0] - dz * t - x0) / dstep), gz = Math.floor((pts[j][1] + dx * t - z0) / dstep);
          for (const [ox, oz] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
            const X = gx + ox, Z = gz + oz;
            if (X >= 0 && Z >= 0 && X < DECK && Z < DECK) deck[Z * DECK + X] = Math.max(deck[Z * DECK + X], ys[j] - 0.04);
          }
        }
      }
    }
  }

  const F = (a) => new Float32Array(a);
  const pack = (C) => ({
    wPos: F(C.wPos), wNor: new Int8Array(C.wNor), wUv: F(C.wUv), wCol: F(C.wCol), wKind: new Uint8Array(C.wKind), wIdx: new Uint32Array(C.wIdx),
    rPos: F(C.rPos), rCol: F(C.rCol), rIdx: new Uint32Array(C.rIdx),
  });
  const packRoads = (C) => ({ pos: F(C.sPos), col: F(C.sCol), idx: new Uint32Array(C.sIdx) });
  const outCells = cells.map((C) => ({ full: pack(C), far: pack(C.far), roads: packRoads(C) }));
  const msg = { hgt, grid, img, cells: outCells, roads: packRoads(bigRoads), deck, roofs, bytes: buf.byteLength, nb, nr };
  const transfer = [hgt.buffer, img.buffer, deck.buffer, roofs.buffer];
  for (const part of [msg.roads, ...outCells.flatMap((c) => [c.full, c.far, c.roads])]) for (const a of Object.values(part)) transfer.push(a.buffer);
  self.postMessage(msg, transfer);
};
