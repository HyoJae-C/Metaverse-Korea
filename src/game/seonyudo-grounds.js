// Seonyudo Park at the all-1/4 size (?scale=quarter, game/quarter-places-west.js
// puts its land, water, houses and bridges into the map): what you see there.
//
//   The old waterworks' basins, now gardens: the purifying garden's steel
//     basins and the greenhouse, the Aquatic Garden, the Garden of Time's
//     concrete walls, the Garden of Green Columns; the round theatre and playground.
//   The lookout deck and Seonyugyo, the arched footbridge (core/han-bridges.js
//     has their heights; Yanghwa Bridge is drawn with the Han's other bridges).
//   Yanghwa Hangang Park's paths, bike road, football pitch and car parks.
//   Trees, in 125 m cells: only the near ones are drawn.
//
// Shapes and places are OpenStreetMap's; what is made up is listed in the data
// file (`approx`). Loaded with import() when you come near, about 20 draw calls.
import { BY_40 } from '../core/world-scale.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addSnowCover } from '../core/snow-cover.js';
import { BARE, leafHash } from '../core/season.js';
import { inPoly } from '../core/geom.js';
import { deckHeight } from '../core/han-bridges.js';
import { makeRibbons } from '../core/world.js';
import { treeKinds } from './quarter-fill.js';

const CELL = 125, TREES = 200; // m
const PATHS = { foot: [0xd9cbac, 0.06], drive: [0xa3a5a9, 0.064], bike: [0xb5695a, 0.068] };
const CONCRETE = 0xb9b6ad, STEEL = 0x8f989d, WOOD = 0xb08a5e, RAIL = 0xe9ebea, WATER = 0x6fa9b8, WHITE = 0xffffff;
const IVY = BARE ? 0x8a7355 : 0x5d9a4e, REED = BARE ? 0xc2a76b : 0x7fae58, SHRUB = BARE ? 0x6f8f5c : 0x6aa653;
const over = (n) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 });

// One merged mesh of painted pieces.
function painter() {
  const list = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const add = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    list.push(g.setAttribute('color', new THREE.BufferAttribute(a, 3)));
  };
  const poly = (p, y, h = 0) => { // a flat outline at y, or walls h high with a lid
    const s = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
    return (h ? new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }) : new THREE.ShapeGeometry(s)).rotateX(-Math.PI / 2).translate(0, y, 0);
  };
  const box = (w, h, d, x, y, z, ry, hex) => add(new THREE.BoxGeometry(w, h, d).applyMatrix4(m4.compose(new THREE.Vector3(x, y + h / 2, z), q.setFromAxisAngle(up, ry), one)), hex);
  return {
    list, add, box,
    flat: (p, y, hex) => add(poly(p, y), hex),
    solid: (p, y, h, hex) => add(poly(p, y, h), hex),
    // a wall or rail from a to b, each [x, y (its foot), z]
    bar(a, b, w, h, hex) {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
      if (l < 0.01) return;
      const m = new THREE.Matrix4().lookAt(d, new THREE.Vector3(), up).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h / 2, (a[2] + b[2]) / 2);
      add(new THREE.BoxGeometry(w, h, l).applyMatrix4(m), hex);
    },
    mesh(name, mat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; },
  };
}

const mean = (p) => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
const grown = (p, k) => { const c = mean(p); return p.map(([x, z]) => [c[0] + (x - c[0]) * k, c[1] + (z - c[1]) * k]); };
// A spot of a four-cornered outline: a, b from 0 to 1 along its two sides.
const spot = ([A, B, C, D], a, b) => [0, 1].map((i) => (A[i] * (1 - a) + B[i] * a) * (1 - b) + (D[i] * (1 - a) + C[i] * a) * b);

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group();
  group.name = 'seonyudo';
  const flat = painter(), up = painter(), wet = painter(), glass = painter();
  const line = (a, b, w, y, hex) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * w / 2, nz = (dx / l) * w / 2; flat.flat([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], y, hex); };
  const tuft = (x, z, y, h, r, hex) => { // a clump of thin blades, leaning out
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + x * 5, t = h * (0.75 + 0.35 * leafHash(x + i, z)); up.add(new THREE.ConeGeometry(0.035, t, 3).translate(0, t / 2, 0).rotateZ(-0.28).rotateY(a).translate(x + Math.cos(a) * r * 0.4, y, z - Math.sin(a) * r * 0.4), hex); }
  };
  const bush = (x, z, y, r, hex) => up.add(new THREE.IcosahedronGeometry(r, 0).scale(1, 0.8, 1).translate(x, y + r * 0.5, z), hex);
  const edges = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
  const [isle] = data.ground.filter((g) => inPoly(-3440, 30, g));

  // The island's stone edge, a low kerb (open where Yanghwa Bridge lands).
  const landing = (x, z) => data.bridges.some((b) => !b.own && [b.pts[0], b.pts.at(-1)].some((q) => Math.hypot(q[0] - x, q[1] - z) < b.w * 0.62));
  for (const [a, b] of edges(isle)) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let from = null;
    for (let i = 0; i <= n; i++) {
      const q = at(i / n), shut = i < n && !landing(...at((i + 0.5) / n));
      if (shut) from ??= q;
      else if (from) { up.bar([from[0], 0, from[1]], [q[0], 0, q[1]], 0.26, 0.13, CONCRETE); from = null; }
    }
  }

  // --- the old basins ---
  // The purifying garden: steel basins, each lower than the last, the water going down them.
  for (const { p, h } of data.steps) {
    up.solid(p, 0, h, STEEL);
    wet.flat(grown(p, 0.9), h + 0.012, WATER);
    for (let i = 0; i < 11; i++) { const q = spot(p, i % 2 ? 0.72 : 0.28, (i + 0.5) / 11); tuft(...q, h, 0.2 + leafHash(...q) * 0.16, 0.13, REED); }
  }
  { // The greenhouse, green all year.
    const p = data.glass, H = 1.15, ridge = 1.55, [A, B, C, D] = p, top = [spot(p, 0.5, 0), spot(p, 0.5, 1)];
    const tri = (...v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); glass.add(g, 0xcfe9ea); };
    const at = ([x, z], y) => [x, y, z];
    for (const [a, b] of edges(p)) { tri(at(a, 0), at(b, 0), at(b, H)); tri(at(a, 0), at(b, H), at(a, H)); }
    for (const [a, b] of [[A, D], [B, C]]) { tri(at(a, H), at(b, H), at(top[1], ridge)); tri(at(a, H), at(top[1], ridge), at(top[0], ridge)); }
    tri(at(A, H), at(B, H), at(top[0], ridge)); tri(at(D, H), at(C, H), at(top[1], ridge));
    for (let i = 0; i <= 8; i++) for (const [s, e] of [[0, 0.5], [1, 0.5]]) {
      const a = spot(p, s, i / 8), r = spot(p, e, i / 8);
      up.box(0.045, H, 0.045, a[0], 0, a[1], 0, RAIL); up.bar(at(a, H), at(r, ridge), 0.045, 0.045, RAIL);
    }
    for (const [a, b] of edges(p)) { up.bar(at(a, H), at(b, H), 0.05, 0.05, RAIL); up.bar(at(a, 0), at(b, 0), 0.07, 0.12, CONCRETE); }
    up.bar(at(top[0], ridge), at(top[1], ridge), 0.05, 0.05, RAIL);
    for (let i = 0; i < 16; i++) { const q = spot(p, i % 2 ? 0.74 : 0.26, (i + 0.7) / 17), r = 0.24 + leafHash(...q) * 0.2; bush(...q, 0.12 + leafHash(q[1], q[0]) * 0.3, r, [0x4f9a55, 0x6fb35c, 0x3f8450][i % 3]); }
  }
  // The Aquatic Garden: concrete basins of lotus and reeds.
  data.ponds.forEach(({ p, h }, k) => {
    up.solid(p, 0, h, CONCRETE);
    const w = grown(p, 0.84);
    wet.flat(w, h + 0.012, WATER);
    for (let i = 0; i < 9; i++) {
      const q = spot(w, 0.12 + 0.76 * leafHash(k * 9 + i, 3), 0.1 + 0.8 * ((i + 0.5) / 9));
      if (k % 2) tuft(...q, h, 0.28 + leafHash(...q) * 0.2, 0.12, REED);
      else {
        flat.add(new THREE.CircleGeometry(0.17, 7).rotateX(-Math.PI / 2).translate(q[0], h + 0.03, q[1]), BARE ? 0x9b8a5c : 0x5fa65a);
        if (!BARE && i % 3 === 0) up.add(new THREE.IcosahedronGeometry(0.075, 0).translate(q[0], h + 0.13, q[1]), 0xf4a9c4);
      }
    }
  });
  for (const p of data.pads) flat.flat(p, 0.045, 0xcfc4a8); // (fine gravel under the two gardens)
  // The Garden of Time: the settling tank's bare walls, ivy over them, beds between.
  data.time.walls.forEach(([x0, z0, x1, z1], i) => {
    const h = 0.85 + (i % 3) * 0.12;
    up.bar([x0, 0, z0], [x1, 0, z1], 0.18, h, CONCRETE);
    const t0 = 0.1 + leafHash(i, 1) * 0.3, t1 = 0.6 + leafHash(i, 2) * 0.35, at = (t) => [x0 + (x1 - x0) * t, h * 0.3, z0 + (z1 - z0) * t];
    up.bar(at(t0), at(t1), 0.25, h * 0.74, IVY);
  });
  for (const { p, h } of data.time.beds) {
    up.solid(p, 0, h, 0x7b6a55);
    for (let i = 0; i < 5; i++) { const q = spot(p, (i + 0.5) / 5, 0.3 + 0.4 * leafHash(i, p[0][0])); bush(...q, h, 0.17 + leafHash(...q) * 0.12, i % 2 ? SHRUB : REED); }
  }
  // The Garden of Green Columns: the clear water tank's columns, roof gone, wrapped in ivy.
  for (const [x, z] of data.columns) {
    const e = leafHash(x, z);
    up.box(0.2, 1.3, 0.2, x, 0, z, -0.565, CONCRETE); up.box(0.34, 0.08, 0.34, x, 1.3, z, -0.565, CONCRETE);
    up.add(new THREE.CylinderGeometry(0.145, 0.185, 0.75 + e * 0.45, 6).translate(x, (0.75 + e * 0.45) / 2, z), IVY);
  }
  // The round thickening tanks: a theatre and a playground, each inside its old wall.
  const rings = data.solid.filter((p) => p.length === 4 && data.rounds.some((r) => Math.abs(Math.hypot(p[0][0] - r.x, p[0][1] - r.z) - r.r) < 0.06 && Math.abs(Math.hypot(p[1][0] - r.x, p[1][1] - r.z) - r.r) < 0.06));
  for (const p of rings) up.solid(p, 0, 0.55, CONCRETE);
  const disc = (x, z, r, y, hex) => flat.add(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2).translate(x, y, z), hex);
  for (const { k, x, z, r } of data.rounds) {
    disc(x, z, r - 0.1, 0.07, k === 'play' ? 0xd9a066 : 0xc9c5ba);
    if (k === 'theatre') { disc(x, z, r * 0.72, 0.074, 0xb3aea2); disc(x, z, r * 0.5, 0.078, 0xc9c5ba); disc(x, z, r * 0.32, 0.082, WOOD); } else {
      up.box(0.62, 0.62, 0.62, x - 0.32, 0, z - 0.2, -0.565, 0xf2c14e); up.add(new THREE.ConeGeometry(0.55, 0.42, 4).rotateY(Math.PI / 4 - 0.565).translate(x - 0.32, 1.02, z - 0.2), 0xe2574c);
      up.bar([x - 0.05, 0.5, z - 0.03], [x + 0.62, 0.04, z + 0.4], 0.36, 0.05, 0x4aa3df);
    }
  }
  { // Seonyujeong, the pavilion over the water.
    const { p } = data.pavilion, c = mean(p), roof = grown(p, 1.5), rise = 0.42;
    up.solid(p, 0, 0.16, 0xc4beb0);
    for (const q of grown(p, 0.84)) up.box(0.09, 0.85, 0.09, q[0], 0.16, q[1], -0.565, 0x8a4f36);
    const ridge = [spot(roof, 0.3, 0.5), spot(roof, 0.7, 0.5)], y0 = 0.98, y1 = y0 + rise, [A, B, C, D] = roof;
    up.solid(roof, y0 - 0.06, 0.07, 0x6b4a38);
    const face = (...v) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.flatMap(([[x, z], y]) => [x, y, z]), 3)); g.computeVertexNormals(); up.add(g, 0x4c5257); };
    const [R, S] = ridge;
    face([A, y0], [B, y0], [S, y1]); face([A, y0], [S, y1], [R, y1]); face([C, y0], [D, y0], [R, y1]); face([C, y0], [R, y1], [S, y1]); face([B, y0], [C, y0], [S, y1]); face([D, y0], [A, y0], [R, y1]);
    up.bar([R[0], y1 - 0.03, R[1]], [S[0], y1 - 0.03, S[1]], 0.1, 0.09, 0x3f4448);
    up.box(0.7, 0.05, 0.7, c[0], 0.17, c[1], -0.565, WOOD);
  }

  for (const [x, z, ry] of data.benches) {
    const k = BY_40;
    up.box(0.62 * k, 0.035 * k, 0.2 * k, x, 0.15 * k, z, ry, WOOD); up.box(0.62 * k, 0.13 * k, 0.03 * k, x - Math.sin(ry) * 0.11 * k, 0.21 * k, z - Math.cos(ry) * 0.11 * k, ry, WOOD);
    for (const o of [-0.24 * k, 0.24 * k]) up.box(0.04 * k, 0.15 * k, 0.18 * k, x + Math.cos(ry) * o, 0, z - Math.sin(ry) * o, ry, STEEL);
  }
  for (const [x, z] of data.lamps) { up.box(0.05, 1.05, 0.05, x, 0, z, 0, 0x5d666b); up.add(new THREE.CylinderGeometry(0.09, 0.07, 0.13, 6).translate(x, 1.1, z), 0xfff1c9); }

  // --- the lookout deck, its stairs, and Seonyugyo ---
  const [deck, span, stair] = data.bridges.filter((b) => b.own);
  const way = (b, s, off = 0) => { const [p, q] = b.pts, l = b.len, dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l; return [p[0] + dx * s - dz * off, deckHeight(b, s), p[1] + dz * s + dx * off]; };
  const H = deckHeight(deck, 1), raised = (q, y) => [q[0], q[1] + y, q[2]];
  const fence = (a, b) => { // posts, a top rail and two wires
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.1));
    for (let i = 0; i <= n; i++) up.box(0.05, 0.36 * BY_40, 0.05, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, a[2] + (b[2] - a[2]) * i / n, 0, STEEL);
    up.bar(raised(a, 0.34 * BY_40), raised(b, 0.34 * BY_40), 0.07, 0.05, WOOD); for (const y of [0.12, 0.23]) up.bar(raised(a, y * BY_40), raised(b, y * BY_40), 0.018, 0.018, STEEL);
  };
  up.solid(data.lookout, H - 0.12, 0.11, WOOD);
  for (let s = 0.5; s < deck.len; s += 0.5) { const a = way(deck, s, -1.7), b = way(deck, s, 1.7); if ([a, b].every((q) => inPoly(q[0], q[2], data.lookout))) up.bar(raised(a, 0), raised(b, 0), 0.02, 0.006, 0x8b6a45); }
  for (let s = 1; s < deck.len; s += 3.2) for (const o of [-1.45, 1.45]) { const q = way(deck, s, o); up.box(0.14, H - 0.1, 0.14, q[0], 0, q[2], 0, STEEL); }
  const doors = [way(span, span.len - 1.2), way(stair, 1.8)];
  for (const [a, b] of edges(data.lookout)) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)), at = (t) => [a[0] + (b[0] - a[0]) * t, H, a[1] + (b[1] - a[1]) * t];
    let from = null;
    for (let i = 0; i <= n; i++) {
      const m = at((i + 0.5) / n), shut = i < n && !doors.some((q) => Math.hypot(q[0] - m[0], q[2] - m[2]) < 0.95);
      if (shut) from ??= at(i / n); else if (from) { fence(from, at(i / n)); from = null; }
    }
  }
  { // the stairs down into the park
    const s0 = 1.95, n = 14, l = stair.len - s0 - 0.4;
    for (let i = 0; i < n; i++) { const a = way(stair, s0 + l * i / n), b = way(stair, s0 + l * (i + 1) / n), y = (a[1] + b[1]) / 2; up.bar([a[0], y - 0.1, a[2]], [b[0], y - 0.1, b[2]], 1.4, 0.1, i % 2 ? WOOD : 0xa07c52); }
    for (const o of [-0.72, 0.72]) { fence(way(stair, s0, o), way(stair, s0 + l, o)); up.bar(raised(way(stair, s0, o), -0.26), raised(way(stair, s0 + l, o), -0.2), 0.08, 0.2, STEEL); }
  }
  { // the footbridge: a wooden deck on one slender arch that springs from the water
    const n = 28, rib = (s) => { const t = s / span.len; return Math.min(deckHeight(span, s) - 0.2, -0.3 + 12 * t * (1 - t)); };
    for (let i = 0; i < n; i++) {
      const s0 = span.len * i / n, s1 = span.len * (i + 1) / n, a = way(span, s0), b = way(span, s1);
      up.bar(raised(a, -0.12), raised(b, -0.12), 1.62, 0.11, i % 2 ? WOOD : 0xa9845a);
      for (const o of [-0.8, 0.8]) up.bar(raised(way(span, s0, o), -0.16), raised(way(span, s1, o), -0.16), 0.08, 0.2, RAIL);
      const A = [a[0], rib(s0), a[2]], B = [b[0], rib(s1), b[2]];
      if (A[1] > -0.4 && B[1] > -0.4) up.bar(raised(A, -0.2), raised(B, -0.2), 0.95, 0.24, 0xf0efe8);
      if (i % 4 === 2) fence(way(span, s0 - span.len * 2 / n, -0.76), way(span, s0 + span.len * 2 / n, -0.76)), fence(way(span, s0 - span.len * 2 / n, 0.76), way(span, s0 + span.len * 2 / n, 0.76));
      if (a[1] - rib(s0) > 0.45 && i % 2 === 0) for (const o of [-0.4, 0.4]) { const q = way(span, s0, o); up.box(0.07, a[1] - rib(s0) - 0.1, 0.07, q[0], rib(s0), q[2], 0, 0xf0efe8); }
    }
  }

  // --- the bank ---
  for (const p of data.pitches) {
    flat.flat(p, 0.036, 0x57a35a);
    const q = [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]].map((o) => spot(p.slice(0, 4), ...o)), long = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) > Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]);
    const f = (a, b) => (long ? spot(q, a, b) : spot(q, b, a));
    for (const [a, b] of [...edges(q), [f(0.5, 0), f(0.5, 1)]]) line(a, b, 0.1, 0.064, WHITE);
    for (const e of [0, 1]) {
      const box = [f(e, 0.25), f(Math.abs(e - 0.16), 0.25), f(Math.abs(e - 0.16), 0.75), f(e, 0.75)], g = [f(e, 0.42), f(e, 0.58)];
      for (let i = 0; i < 3; i++) line(box[i], box[i + 1], 0.1, 0.064, WHITE);
      for (const o of g) up.box(0.06, 0.62, 0.06, o[0], 0, o[1], 0, WHITE);
      up.bar([g[0][0], 0.6, g[0][1]], [g[1][0], 0.6, g[1][1]], 0.06, 0.06, WHITE);
    }
  }
  const cars = [];
  for (const p of data.cars) {
    flat.flat(p, 0.036, 0x9a9ca1);
    let e = edges(p).sort((a, b) => Math.hypot(b[1][0] - b[0][0], b[1][1] - b[0][1]) - Math.hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]))[0];
    const l = Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), c = (e[1][0] - e[0][0]) / l, s = (e[1][1] - e[0][1]) / l, m = mean(p), R = l;
    for (let v = -R; v < R; v += 2.9) for (let u = -R; u < R; u += 0.66) {
      const at = (a, b) => [m[0] + a * c - b * s, m[1] + a * s + b * c];
      if (![at(u, v), at(u, v + 0.6), at(u, v - 0.6), at(u + 0.33, v)].every((o) => inPoly(...o, p))) continue;
      line(at(u - 0.33, v - 0.6), at(u - 0.33, v + 0.6), 0.04, 0.064, 0xe9e9e9);
      if (leafHash(u + m[0], v) < 0.4) cars.push([...at(u, v), Math.PI / 2 - Math.atan2(s, c)]);
    }
  }
  for (const p of data.piers) up.solid(p, 0.05, 0.12, 0xb9a27c);

  const lit = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...o });
  group.add(flat.mesh('seonyudo-flat', addSnowCover(lit(over(4)))), up.mesh('seonyudo-built', lit({ flatShading: true })), wet.mesh('seonyudo-water', lit({ emissive: 0x1c4a5c, emissiveIntensity: 0.35, ...over(2) })));
  const pane = glass.mesh('seonyudo-glass', lit({ transparent: true, opacity: 0.32, depthWrite: false }));
  group.add(pane);
  for (const [kind, [hex, y]] of Object.entries(PATHS)) {
    const m = makeRibbons(data.paths[kind].map((l) => ({ p: Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2], l[i * 2 + 1]]), w: data.widths[kind] })), hex, y);
    if (m) { m.name = 'seonyudo-paths-' + kind; Object.assign(m.material, over(3)); m.matrixAutoUpdate = false; group.add(m); }
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  const many = (name, geo, mat, list, tint = null) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
    list.forEach(([x, z, ry = 0, size = 1], i) => { m.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.setFromAxisAngle(axis, ry), s.setScalar(size))); if (tint) m.setColorAt(i, c.set(tint[Math.floor(leafHash(x, z) * tint.length) % tint.length])); });
    m.name = name; m.matrixAutoUpdate = false; m.castShadow = !lowSpec; m.computeBoundingSphere();
    group.add(m);
    return m;
  };
  const car = painter();
  car.box(1.12, 0.2, 0.46, 0, 0.05, 0, Math.PI / 2, WHITE); car.box(0.62, 0.16, 0.4, 0, 0.25, 0, Math.PI / 2, 0x55606b);
  many('seonyudo-cars', mergeGeometries(car.list), new THREE.MeshLambertMaterial({ vertexColors: true }), cars, ['#f4f4f2', '#2f3338', '#b9bec4', '#f4f4f2', '#8d2f2f', '#2f4f7f']);

  // Trees, by cells.
  const kinds = treeKinds(), wood = addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true })), cells = new Map();
  for (let i = 0; i < data.trees.length; i += 2) {
    const x = data.trees[i], z = data.trees[i + 1], key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    if (!cells.has(key)) cells.set(key, { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, lists: [[], []] });
    cells.get(key).lists[leafHash(x, z) < 0.35 ? 0 : 1].push([x, z, x * 7, 0.8 + leafHash(z, x) * 0.8]);
  }
  for (const c of cells.values()) c.meshes = c.lists.map((l, i) => many('seonyudo-trees', kinds[i], wood, l)).filter(Boolean);

  scene.add(group);
  const [x0, z0, x1, z1] = data.box, near = lowSpec ? TREES * 0.7 : TREES;
  return {
    group,
    counts: { trees: data.trees.length / 2, cars: cars.length },
    update(p) {
      group.visible = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < 520;
      if (group.visible) for (const c of cells.values()) { const on = Math.hypot(p.x - c.x, p.z - c.z) < near + CELL / 2; for (const m of c.meshes) m.visible = on; }
    },
  };
}
