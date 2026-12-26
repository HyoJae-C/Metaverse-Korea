// The real parks at the all-1/4 size (?scale=quarter): what you see on them.
// Nanji (game/quarter-nanji.js) has all of it; the parks in game/quarter-places.js
// have what their file holds (tools/seoul-city/build_park.py). The map has their
// land, water and houses already.
//
//   Noeul Park's hill with its road, its loop and its stairs (game/hill-ground.js).
//   The footpaths, the Han bike road and the park roads.
//   The baseball diamonds, football pitches, courts, the skate park, the bike
//     school, playgrounds, the riverside pool, the Mirror Fountain, car parks.
//   The campground's other tents, the yacht clubs on the river with their boats.
//   The Oil Tank Culture Park's tanks, and the World Cup Stadium.
//   Halls with a shape of their own (a dome, a stadium's bowl), sculptures and
//     fairground rides.
//   Trees, in 125 m cells: only the near ones are drawn.
//
// Shapes and places are OpenStreetMap's; heights, tents, boats, parked cars and
// trees are made up. Loaded with import() by game/nanji-walk.js, about 30 draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addSnowCover } from '../core/snow-cover.js';
import { leafHash } from '../core/season.js';
import { inPoly } from '../core/skypark-ground.js';
import { PEOPLE_K } from '../core/world-scale.js';
import { makeRibbons } from '../core/world.js';
import { hillGround, hillWays } from './hill-ground.js';
import { treeKinds } from './quarter-fill.js';

const CELL = 125, TREES = 200; // m
const GROUND = { baseball: 0x7fb865, soccer: 0x57a35a, court: 0x4f8f78, skate: 0xa9abb0, track: 0x8b8e94, play: 0xe9a75c, dog: 0xc9b98a, parking: 0x9a9ca1, dirt: 0xc7a679, pool: 0xe6e0d2, mirror: 0xcfd4d6 };
const PATHS = { foot: [0xd9cbac, 0.06], drive: [0xa3a5a9, 0.064], bike: [0xb5695a, 0.068] };
const over = (n) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 }); // (over the map's own ground from far off too)
const WHITE = 0xffffff, DIRT = 0xc48a57, WATER = 0x74c8ea;

// One merged mesh of painted pieces: flat ones are drawn a hair apart by y.
function painter() {
  const list = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const add = (geo, hex) => {
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g);
    return g;
  };
  const poly = (p, y, h = 0) => { // a flat outline at y, or walls h high with a lid
    const s = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = h ? new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }) : new THREE.ShapeGeometry(s);
    return g.rotateX(-Math.PI / 2).translate(0, y, 0);
  };
  return {
    list, add,
    flat: (p, y, hex) => add(poly(p, y), hex),
    solid: (p, y, h, hex) => add(poly(p, y, h), hex),
    box: (w, h, d, x, y, z, ry, hex) => add(new THREE.BoxGeometry(w, h, d).applyMatrix4(m4.compose(new THREE.Vector3(x, y + h / 2, z), q.setFromAxisAngle(up, ry), new THREE.Vector3(1, 1, 1))), hex),
    mesh(name, mat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; },
  };
}

// The box round an outline along its longest side: middle, half length and half
// width, and its turn (at(u, v): a point of it in the street's metres).
export function frameOf(p) {
  let best = [0, 0];
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > best[0]) best = [l, Math.atan2(b[1] - a[1], b[0] - a[0])]; });
  const t = best[1], c = Math.cos(t), s = Math.sin(t), us = p.map(([x, z]) => x * c + z * s), vs = p.map(([x, z]) => -x * s + z * c);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), mu = (u0 + u1) / 2, mv = (v0 + v1) / 2;
  return { x: mu * c - mv * s, z: mu * s + mv * c, u: (u1 - u0) / 2, v: (v1 - v0) / 2, ry: -t, at: (u, v) => [(mu + u) * c - (mv + v) * s, (mu + u) * s + (mv + v) * c] };
}

// Home plate: the corner nearest a right angle between two long sides, and the
// ways its two foul lines run.
export function homePlate(p) {
  let best = null;
  p.forEach((q, i) => {
    const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], la = Math.hypot(a[0] - q[0], a[1] - q[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]);
    const ua = [(a[0] - q[0]) / la, (a[1] - q[1]) / la], ub = [(b[0] - q[0]) / lb, (b[1] - q[1]) / lb], off = Math.abs(ua[0] * ub[0] + ua[1] * ub[1]);
    const score = Math.min(la, lb) - off * 40;
    if (!best || score > best.score) best = { score, at: q, a: ua, b: ub };
  });
  return best;
}

// What stands in the other parks: big halls, sculptures, rides (all shapes made up, on the real spots).
const ART = [0xd9534f, 0xf0c14b, 0x4f7fb5, 0xe8e4da, 0x8a8f96, 0x5f9e6e];
function standing(up, { halls = [], art = [], rides = [] }) {
  for (const { k, wall, roof, p } of halls) {
    const f = frameOf(p), grow = (g) => p.map(([x, z]) => [f.x + (x - f.x) * g, f.z + (z - f.z) * g]);
    if (k === 'pool') continue; // (the game's own: core/olympic-park.js poolHall)
    if (k === 'bowl') { // stands round an open middle
      const inner = grow(0.62), n = p.length, pos = [];
      const quad = (a, ha, b, hb) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; pos.push(a[i][0], ha, a[i][1], b[j][0], hb, b[j][1], a[j][0], ha, a[j][1], a[i][0], ha, a[i][1], b[i][0], hb, b[i][1], b[j][0], hb, b[j][1]); } };
      quad(p, 0, p, wall); quad(p, wall, grow(0.94), wall); quad(grow(0.94), wall, inner, 0.4);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); up.add(g, 0xd8d4ca);
      up.solid(inner, 0.02, 0.05, 0xc9a26b);
    } else {
      up.solid(p, 0, wall, 0xe9e6de); up.solid(grow(1.006), wall * 0.3, wall * 0.42, 0x6f8797);
      if (k === 'dome') up.add(new THREE.SphereGeometry(1, 24, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(f.u * 0.98, roof, f.v * 0.98).rotateY(f.ry).translate(f.x, wall, f.z), 0xf6f5f1);
      else up.solid(grow(1.03), wall, roof, 0xa9aeb2);
    }
  }
  const row = art.filter((a) => a[2]), mid = row.reduce((s, a) => [s[0] + a[0] / row.length, s[1] + a[1] / row.length], [0, 0]);
  for (const [x, z] of row) { // the pillars with masks each side of the Peace Plaza, looking in at it
    const ry = Math.atan2(mid[0] - x, mid[1] - z), hex = [0xc9563c, 0xe6b84a, 0xf1e6cf, 0x7a4a34][Math.floor(leafHash(x, z) * 4)];
    up.box(0.55, 0.14, 0.55, x, 0, z, ry, 0xbdb7ab); up.box(0.26, 1.25, 0.26, x, 0.14, z, ry, 0xd8d3c8);
    up.add(new THREE.SphereGeometry(0.3, 8, 6).scale(1, 1.25, 0.5).rotateY(ry).translate(x + Math.sin(ry) * 0.06, 1.65, z + Math.cos(ry) * 0.06), hex);
    for (const s of [-1, 1]) up.box(0.09, 0.05, 0.05, x + Math.sin(ry) * 0.2 + Math.cos(ry) * 0.11 * s, 1.7, z + Math.cos(ry) * 0.2 - Math.sin(ry) * 0.11 * s, ry, 0x2b2320);
    up.box(0.16, 0.05, 0.05, x + Math.sin(ry) * 0.2, 1.5, z + Math.cos(ry) * 0.2, ry, 0x2b2320);
  }
  for (const [x, z] of art.filter((a) => !a[2])) {
    const h = leafHash(x, z), hex = ART[Math.floor(leafHash(z, x) * ART.length)], s = 0.8 + h * 0.6, ry = h * 6;
    up.box(0.7, 0.12, 0.7, x, 0, z, ry, 0xcfc9bd);
    if (h < 0.25) up.add(new THREE.TorusGeometry(0.5 * s, 0.1, 6, 16).rotateY(ry).translate(x, 0.12 + 0.55 * s, z), hex);
    else if (h < 0.5) { up.box(0.3, 1.5 * s, 0.3, x, 0.12, z, ry, hex); up.box(0.75, 0.22, 0.22, x, 0.12 + 1.1 * s, z, ry + 0.7, hex); }
    else if (h < 0.75) up.add(new THREE.IcosahedronGeometry(0.5 * s, 0).rotateY(ry).translate(x, 0.12 + 0.5 * s, z), hex);
    else up.add(new THREE.BoxGeometry(0.7, 0.7, 0.7).rotateZ(0.62).rotateX(0.62).rotateY(ry).scale(s, s, s).translate(x, 0.12 + 0.55 * s, z), hex);
  }
  rides.forEach(([x, z, r], i) => { // roundabouts under a striped tent
    up.add(new THREE.CylinderGeometry(r, r, 0.15, 20).translate(x, 0.08, z), 0xe9d9b8);
    up.add(new THREE.CylinderGeometry(r * 0.18, r * 0.18, 1.6, 10).translate(x, 0.8, z), 0xffffff);
    for (let j = 0; j < 10; j++) {
      const a = j / 5 * Math.PI, w = Math.PI / 5;
      up.add(new THREE.ConeGeometry(r * 1.05, 0.9, 2, 1, true, a, w).translate(x, 2.05, z), [[0xe2574c, 0xfff4dd], [0x4aa3df, 0xfff4dd], [0xf2c14e, 0xffffff]][i % 3][j % 2]);
      if (j % 2) { const u = x + Math.sin(a) * r * 0.75, v = z + Math.cos(a) * r * 0.75; up.box(0.05, 1.5, 0.05, u, 0.15, v, 0, 0xf5d77a); up.box(0.18, 0.28, 0.46, u, 0.5, v, a + Math.PI / 2, ART[(i + j) % ART.length]); }
    }
  });
}

// A place's drawing (game/quarter-places.js draw).
export const build = ({ scene, data, groundY, lowSpec }) => buildParkGrounds({ scene, real: data, y: groundY || (() => 0), lowSpec });

export function buildParkGrounds({ scene, real, y, lowSpec = false }) {
  const group = new THREE.Group();
  group.name = 'park-grounds';
  const flat = painter(), up = painter(), wet = painter(), k = PEOPLE_K;
  const line = (a, b, w, yy, hex) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2; flat.flat([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], yy, hex); };
  const loop = (p, w, yy, hex) => p.forEach((a, i) => line(a, p[(i + 1) % p.length], w, yy, hex));
  const disc = (x, z, r, yy, hex, n = 20) => flat.flat(Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]), yy, hex);
  const jets = []; // [x, z, height]

  // The Han River Park's lawn is the map's; the pitches lie on it.
  const cars = [];
  for (const { t, p } of real.pitches) {
    if (t === 'dirt' || t === 'track') { flat.flat(p, t === 'dirt' ? 0.03 : 0.033, GROUND[t]); continue; }
    flat.flat(p, 0.036, GROUND[t]);
    const f = frameOf(p);
    if (t === 'soccer') {
      const u = f.u * 0.92, v = f.v * 0.9, C = [[-u, -v], [u, -v], [u, v], [-u, v]].map((q) => f.at(...q));
      for (let i = 0; i < 8; i += 2) flat.flat([[-u + i * u / 4, -v], [-u + (i + 1) * u / 4, -v], [-u + (i + 1) * u / 4, v], [-u + i * u / 4, v]].map((q) => f.at(...q)), 0.064, 0x66b168);
      loop(C, 0.1, 0.064, WHITE); line(f.at(0, -v), f.at(0, v), 0.1, 0.064, WHITE);
      loop(Array.from({ length: 18 }, (_, i) => f.at(Math.cos(i / 9 * Math.PI) * v * 0.27, Math.sin(i / 9 * Math.PI) * v * 0.27)), 0.1, 0.064, WHITE);
      for (const s of [-1, 1]) {
        loop([[s * u, -v * 0.55], [s * u * 0.7, -v * 0.55], [s * u * 0.7, v * 0.55], [s * u, v * 0.55]].map((q) => f.at(...q)), 0.1, 0.064, WHITE);
        for (const e of [-1, 1]) up.box(0.06, 0.62, 0.06, ...((q) => [q[0], 0, q[1]])(f.at(s * u, e * 0.92)), f.ry, WHITE);
        up.box(0.06, 0.06, 1.9, ...((q) => [q[0], 0.6, q[1]])(f.at(s * u, 0)), f.ry, WHITE);
      }
    } else if (t === 'baseball') {
      const h = homePlate(p), at = (a, b) => [h.at[0] + h.a[0] * a + h.b[0] * b, h.at[1] + h.a[1] * a + h.b[1] * b], M = 1.6, B = 6.86; // (27.4 m between the bases)
      flat.flat([[0.2, 0.2], [M + B + 2.6, 0.2], ...Array.from({ length: 7 }, (_, i) => { const w = i / 6 * Math.PI / 2; return [M + Math.cos(w) * (B + 3.4), M + Math.sin(w) * (B + 3.4)]; }), [0.2, M + B + 2.6]].map((q) => at(...q)), 0.064, DIRT);
      flat.flat([[M + 0.9, M + 0.9], [M + B - 0.9, M + 0.9], [M + B - 0.9, M + B - 0.9], [M + 0.9, M + B - 0.9]].map((q) => at(...q)), 0.056, 0x86bf6b);
      disc(...at(M + B / 2, M + B / 2), 0.75, 0.064, DIRT, 12);
      for (const q of [[M, M], [M + B, M], [M + B, M + B], [M, M + B]]) flat.flat([[-0.16, -0.16], [0.16, -0.16], [0.16, 0.16], [-0.16, 0.16]].map(([a, b]) => at(q[0] + a, q[1] + b)), 0.064, WHITE);
      const far = f.u * 1.25;
      line(at(M, M), at(far, M), 0.09, 0.064, WHITE); line(at(M, M), at(M, far), 0.09, 0.064, WHITE);
      for (const q of [[M + 4, 0.3], [0.3, M + 4]]) { const [x, z] = at(...q); up.box(3.2, 0.6, 0.8, x, 0, z, Math.atan2(-(q[0] > 1 ? h.a : h.b)[1], (q[0] > 1 ? h.a : h.b)[0]), 0x3f6f9f); } // (the dugouts)
    } else if (t === 'court') {
      const u = f.u * 0.86, v = f.v * 0.84;
      loop([[-u, -v], [u, -v], [u, v], [-u, v]].map((q) => f.at(...q)), 0.08, 0.064, WHITE); line(f.at(0, -v), f.at(0, v), 0.08, 0.064, WHITE);
    } else if (t === 'skate') {
      for (const [u, v, w, h, hex] of [[-0.5, 0.1, 2.2, 0.5, 0x7d8fa3], [0.2, -0.2, 1.6, 0.35, 0xc2705a], [0.5, 0.25, 2, 0.6, 0x7d8fa3], [-0.1, 0.4, 1.4, 0.25, 0xd0b15c]]) {
        const [x, z] = f.at(u * f.u, v * f.v);
        const ramp = new THREE.CylinderGeometry(w / 2, w / 2, w, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 6).scale(1, h / w * 1.3, 1.1).rotateY(f.ry).translate(x, h * 0.3, z);
        up.add(ramp, hex);
      }
    } else if (t === 'play') {
      const s = Math.min(1, f.v / 3), [x, z] = [f.x, f.z];
      up.box(0.9 * s, 1.1 * s, 0.9 * s, x, 0, z, f.ry, 0xf2c14e);
      up.add(new THREE.ConeGeometry(0.85 * s, 0.7 * s, 4).rotateY(Math.PI / 4 + f.ry).translate(x, 1.45 * s, z), 0xe2574c);
      up.add(new THREE.BoxGeometry(2 * s, 0.06, 0.5 * s).rotateZ(-0.5).translate(1.25 * s, 0.5 * s, 0).rotateY(f.ry).translate(x, 0, z), 0x4aa3df);
      up.add(new THREE.TorusGeometry(0.55 * s, 0.05, 5, 12).rotateY(f.ry).translate(...((q) => [q[0], 0.45 * s, q[1]])(f.at(-1.6 * s, 0.6 * s))), 0x57b36a);
    } else if (t === 'pool' || t === 'mirror') {
      const mid = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), inner = p.map(([x, z]) => [mid[0] + (x - mid[0]) * 0.93, mid[1] + (z - mid[1]) * 0.93]);
      wet.flat(inner, 0.052, t === 'pool' ? WATER : 0xa9d8e8);
      if (t === 'mirror') { // the ring of jets, and the tall ones in the middle
        for (let i = 0; i < 16; i++) jets.push([f.x + Math.cos(i / 8 * Math.PI) * f.v * 0.62, f.z + Math.sin(i / 8 * Math.PI) * f.v * 0.62, 1.1]);
        for (let i = 0; i < 5; i++) jets.push([f.x + Math.cos(i / 2.5 * Math.PI) * f.v * 0.22, f.z + Math.sin(i / 2.5 * Math.PI) * f.v * 0.22, 2.4]);
      } else p.forEach((a, i) => { // parasols along its edge
        const b = p[(i + 1) % p.length], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.4);
        for (let j = 0; j < n; j++) { const w = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * w, z = a[1] + (b[1] - a[1]) * w, ox = (x - mid[0]) * 0.05, oz = (z - mid[1]) * 0.05; up.box(0.05, 1.15, 0.05, x + ox, 0, z + oz, 0, 0xdddddd); up.add(new THREE.ConeGeometry(0.75, 0.3, 8).translate(x + ox, 1.25, z + oz), [0xf26d5b, 0xffd166, 0x4aa3df][(i + j) % 3]); }
      });
    } else if (t === 'parking') {
      for (let v = -f.v + 0.9; v < f.v - 0.5; v += 2.9) for (let u = -f.u + 0.6; u < f.u - 0.4; u += 0.66) {
        const q = f.at(u, v), e = f.at(u, v + 0.5), g = f.at(u, v - 0.5);
        if (![q, e, g].every((o) => inPoly(o[0], o[1], p))) continue;
        line(f.at(u - 0.33, v - 0.6), f.at(u - 0.33, v + 0.6), 0.04, 0.064, 0xe9e9e9);
        if (leafHash(q[0], q[1]) < 0.5) cars.push([...q, f.ry + Math.PI / 2]);
      }
    }
  }
  for (const [x, z, r] of real.fountains) { wet.flat(Array.from({ length: 14 }, (_, i) => [x + Math.cos(i / 7 * Math.PI) * r * 0.6, z + Math.sin(i / 7 * Math.PI) * r * 0.6]), 0.052, 0xa9d8e8); jets.push([x, z, 1.8]); }

  for (const a of real.areas) if (a.k === 'plaza') flat.flat(a.p, 0.032, 0xd8d2c5); // (a lawn round it would cover the map's own)
  for (const a of real.areas) if (a.k === 'water') wet.flat(a.p, 0.05, 0x7fb9cf);

  // The yacht clubs, afloat, and their boats at the piers.
  for (const p of real.piers || []) up.solid(p, 0.05, 0.12, 0xb9a27c);
  const yachts = [];
  for (const p of real.boats || []) {
    const f = frameOf(p), big = p.map(([x, z]) => [f.x + (x - f.x) * 1.12, f.z + (z - f.z) * 1.12]);
    up.solid(big, 0.03, 0.18, 0x5c6b78); up.solid(p, 0.2, 0.8, 0xf1f1ee); up.solid(p.map(([x, z]) => [f.x + (x - f.x) * 1.04, f.z + (z - f.z) * 1.04]), 0.98, 0.1, 0x2f6fa8); up.solid(p.map(([x, z]) => [f.x + (x - f.x) * 0.7, f.z + (z - f.z) * 0.7]), 1.08, 0.7, 0xf7f7f4);
    for (let i = -2; i <= 2; i++) yachts.push([...f.at(i * f.u * 0.42, f.v + 1.6), f.ry + Math.PI / 2]);
  }
  for (const [x, z, ry] of yachts) {
    if (!real.ground.some((g) => inPoly(x, z, g))) {
      up.add(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1.35, 0.32, 0.4).rotateY(ry).translate(x, 0.3, z), 0xf5f5f2);
      up.box(0.05, 3, 0.05, x, 0.2, z, ry, 0xd7d7d7);
      up.add(new THREE.CylinderGeometry(0.01, 0.55, 2.3, 3, 1).scale(1, 1, 0.08).rotateY(ry).translate(x, 1.7, z), 0xffffff);
    }
  }
  // The oil tanks, round: rusty steel, a flat lid.
  real.tanks?.forEach(([x, z, r], i) => {
    up.add(new THREE.CylinderGeometry(r, r, 3.6, 28).translate(x, 1.8, z), [0x8a6a55, 0x9aa0a4, 0x7b5a48][i % 3]);
    up.add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.16, 28).translate(x, 3.65, z), 0x5d5148);
    up.add(new THREE.CylinderGeometry(r * 1.01, r * 1.01, 0.1, 28).translate(x, 1.9, z), 0x5d5148);
  });

  standing(up, real);

  if (real.stadium) { // The World Cup Stadium: the round stand, the pitch, and the white roof hung from sixteen masts.
    const S = real.stadium, n = 48, c = [S.x, S.z], [pu, pv, turn] = S.pitch;
    const R = (a) => { let best = 0; const dx = Math.cos(a), dz = Math.sin(a); S.p.forEach((q, i) => { const b = S.p[(i + 1) % S.p.length], ex = b[0] - q[0], ez = b[1] - q[1], det = ex * dz - ez * dx; if (Math.abs(det) < 1e-9) return; const wx = q[0] - c[0], wz = q[1] - c[1], t = (ex * wz - ez * wx) / det, u = (dx * wz - dz * wx) / det; if (t > best && u >= -1e-6 && u <= 1 + 1e-6) best = t; }); return best; };
    const out = Array.from({ length: n }, (_, i) => R(i / n * Math.PI * 2) || 28);
    // the inner edge: an oval a little past the pitch
    const inn = (i, grow) => { const a = i / n * Math.PI * 2 - turn, x = pu / 2 * grow, z = pv / 2 * grow; return 1 / ((Math.abs(Math.cos(a) / x) ** 4 + Math.abs(Math.sin(a) / z) ** 4) ** 0.25); };
    const pt = (i, r, h) => { const a = (i % n) / n * Math.PI * 2; return [c[0] + Math.cos(a) * r, h, c[1] + Math.sin(a) * r]; };
    const band = (ra, ha, rb, hb, hex) => {
      const pos = [];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = pt(i, ra(i), ha(i)), B = pt(j, ra(j), ha(j)), C = pt(j, rb(j), hb(j)), D = pt(i, rb(i), hb(i)); pos.push(...A, ...C, ...B, ...A, ...D, ...C); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); up.add(g, hex);
    };
    const flatY = (h) => () => h, o = (s) => (i) => out[i] * s, peak = (i) => (i % 3 === 0 ? 0.9 : 0);
    band(o(1), flatY(0), o(1), flatY(2.2), 0xb9b2a6); band(o(1), flatY(2.2), o(0.98), flatY(7.6), 0xd9dcdd); // (its foot, then the glass front)
    band(o(0.98), flatY(7.6), (i) => inn(i, 1.45), flatY(3.4), 0xb8433f); band((i) => inn(i, 1.45), flatY(3), (i) => inn(i, 1.16), flatY(0.5), 0xc9534b); // (the upper and the lower stand)
    band(o(1.04), (i) => 9.4 + peak(i), (i) => (out[i] * 0.4 + inn(i, 1.35) * 0.6), (i) => 11 + peak(i) * 0.6, 0xf4f3ee); // (the roof: a kite's paper)
    band(o(0.985), flatY(7.6), o(1.04), (i) => 9.4 + peak(i), 0xe6e8e8);
    for (let i = 0; i < n; i += 3) {
      const [x, , z] = pt(i, out[i] * 0.99, 0);
      up.box(0.34, 13.2, 0.34, x, 0, z, 0, 0xf0f0ee);
      const a = pt(i, out[i] * 0.99, 13.2), b = pt(i, out[i] * 0.4 + inn(i, 1.35) * 0.6, 11.5), len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(0, 1, 0)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      up.add(new THREE.BoxGeometry(0.08, 0.08, len).applyMatrix4(m), 0xe2e2e0);
    }
    const f = (u, v) => [c[0] + u * Math.cos(turn) - v * Math.sin(turn), c[1] + u * Math.sin(turn) + v * Math.cos(turn)], h = [pu / 2 * 1.12, pv / 2 * 1.12];
    flat.flat([[-h[0], -h[1]], [h[0], -h[1]], [h[0], h[1]], [-h[0], h[1]]].map((q) => f(...q)), 0.036, GROUND.soccer);
    loop([[-pu / 2, -pv / 2], [pu / 2, -pv / 2], [pu / 2, pv / 2], [-pu / 2, pv / 2]].map((q) => f(...q)), 0.12, 0.064, WHITE);
    line(f(0, -pv / 2), f(0, pv / 2), 0.12, 0.064, WHITE);
  }

  const ground = () => addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...over(1) }));
  for (const [q, name, mat] of [[flat, 'pitches', ground()], [up, 'built', new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })], [wet, 'water', new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c4a5c, emissiveIntensity: 0.35, side: THREE.DoubleSide, ...over(2) })]]) if (q.list.length) group.add(q.mesh('park-' + name, mat));

  // Paths on the flat; the ones on Noeul's top go up with it.
  const H = real.hill, high = [], pairs = (l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]); return p; };
  for (const [kind, [hex, yy]] of Object.entries(PATHS)) {
    const list = [];
    for (const l of real.paths[kind]) { const p = pairs(l), m = p[p.length >> 1]; if (y(...m) > 1) high.push(p); else list.push({ p, w: real.widths[kind] }); }
    const m = makeRibbons(list, hex, yy);
    if (m) { m.name = 'park-paths-' + kind; Object.assign(m.material, over(3)); m.matrixAutoUpdate = false; group.add(m); }
  }
  if (H) { // Noeul Park.
    const W = ([x, z, ...r]) => [H.x + x, H.z + z, ...r], top = H.top.map(W);
    const lawn = [new THREE.Color('#9cc877'), new THREE.Color('#93c070')], slope = [new THREE.Color('#86b768'), new THREE.Color('#739f58')];
    group.add(hillGround(H, y, 3, (x, z) => (inPoly(x, z, top) ? lawn : slope)[leafHash(Math.round(x / 2), Math.round(z / 2)) > 0.5 ? 1 : 0]));
    group.add(...hillWays({ paths: high, trails: H.trails.map((t) => ({ ...t, p: t.p.map(W) })), topH: H.topH, w: 1 }));
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
  const many = (name, geo, mat, list, tint = null) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length), c = new THREE.Color();
    list.forEach(([x, z, ry = 0, size = 1, yy = 0], i) => { m.setMatrixAt(i, m4.compose(v.set(x, yy, z), q.setFromAxisAngle(axis, ry), s.setScalar(size))); if (tint) m.setColorAt(i, c.set(tint[Math.floor(leafHash(x, z) * tint.length) % tint.length])); });
    m.name = name; m.matrixAutoUpdate = false; m.castShadow = !lowSpec; m.computeBoundingSphere();
    group.add(m);
    return m;
  };
  { // The campground's tents nobody sits at, and parked cars (a real car at 1/4).
    const part = painter();
    part.add(new THREE.SphereGeometry(1.35, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.85, 1.2), WHITE);
    part.add(new THREE.PlaneGeometry(0.8, 0.8).translate(0, 0.42, 1.6), 0x3a3a42);
    many('park-tents', mergeGeometries(part.list), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), (real.tents || []).map(([x, z, a]) => [x, z, a, k]), ['#f2a541', '#5aa9e6', '#e85d75', '#7cc576', '#f7d046', '#9b7ede']);
    const car = painter();
    car.box(1.12, 0.2, 0.46, 0, 0.05, 0, 0, WHITE); car.box(0.62, 0.16, 0.4, -0.05, 0.25, 0, 0, 0x55606b);
    many('park-cars', mergeGeometries(car.list), new THREE.MeshLambertMaterial({ vertexColors: true }), cars, ['#f4f4f2', '#2f3338', '#b9bec4', '#f4f4f2', '#8d2f2f', '#2f4f7f']);
  }
  // The fountains' jets: thin white cones that breathe.
  const jet = many('park-jets', new THREE.CylinderGeometry(0.02, 0.09, 1, 5, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.7 }), jets.map(([x, z]) => [x, z]));
  if (jet) jet.castShadow = false;

  // Trees, by cells.
  const kinds = treeKinds(), wood = addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true })), cells = new Map();
  for (let i = 0; i < real.trees.length; i += 2) {
    const x = real.trees[i], z = real.trees[i + 1], key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    if (lowSpec && leafHash(x * 3, z) < 0.35) continue;
    if (!cells.has(key)) cells.set(key, { x: (Math.floor(x / CELL) + 0.5) * CELL, z: (Math.floor(z / CELL) + 0.5) * CELL, lists: [[], []], meshes: [] });
    cells.get(key).lists[leafHash(x, z) < 0.35 ? 0 : 1].push([x, z, x * 7, 0.8 + leafHash(z, x) * 0.7, Math.max(0, y(x, z) - 0.12)]);
  }
  for (const c of cells.values()) c.meshes = c.lists.map((l, i) => many('park-trees', kinds[i], wood, l)).filter(Boolean);

  scene.add(group);
  const mid = [(real.box[0] + real.box[2]) / 2, (real.box[1] + real.box[3]) / 2], half = Math.max(real.box[2] - real.box[0], real.box[3] - real.box[1]) / 2;
  const near = lowSpec ? TREES * 0.7 : TREES;
  let t = 0;
  return {
    group,
    counts: { trees: real.trees.length / 2, tents: real.tents?.length || 0, cars: cars.length, jets: jets.length },
    update(p, dt) {
      group.visible = Math.hypot(p.x - mid[0], p.z - mid[1]) < half + 620;
      if (!group.visible) return;
      for (const c of cells.values()) { const on = Math.hypot(p.x - c.x, p.z - c.z) < near + CELL / 2; for (const m of c.meshes) m.visible = on; }
      t += dt;
      if (jet) {
        jets.forEach(([x, z, h], i) => jet.setMatrixAt(i, m4.compose(v.set(x, 0.04, z), q.identity(), s.set(1, h * (0.75 + 0.25 * Math.sin(t * 2.2 + i)), 1))));
        jet.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
