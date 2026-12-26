// Boramae Park at the all-1/4 size (?scale=quarter, game/quarter-places-west.js):
// what only it has. The paths, courts, fountains and trees are drawn as in
// every park (game/park-grounds.js).
//
//   The red running track round the big lawn.
//   The Air Park's eight old planes on their pads (real spots; looks made up).
//   Benches along the paths (made up).
//   The rose garden's beds between its spokes, and the pond's reeds.
//
// Loaded with import() when you come near; two draw calls of its own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addSnowCover } from '../core/snow-cover.js';
import { leafHash } from '../core/season.js';
import { pointInPoly } from '../core/collision.js';
import { build as buildPark } from './park-grounds.js';

const over = (n) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 });

function painted(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(hex);
  g.deleteAttribute('uv');
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
const sheet = (p, y) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0);
const shrunk = (p, k) => { const x0 = p.reduce((s, q) => s + q[0], 0) / p.length, z0 = p.reduce((s, q) => s + q[1], 0) / p.length; return p.map(([x, z]) => [x0 + (x - x0) * k, z0 + (z - z0) * k]); };

// An old plane l long, nose along +x, standing on its wheels.
const PAINT = { heli: [0x5b6b45, 0x3d4a30], jet: [0x98a3ab, 0x6f7a83], prop: [0xb4b9b8, 0x6f7a80], cargo: [0x6f7a55, 0x4d5a40] };
export function plane(kind, l) {
  const out = [], [main, dark] = PAINT[kind], add = (g, hex = main) => out.push(painted(g, hex));
  const r = l * (kind === 'cargo' ? 0.085 : kind === 'heli' ? 0.12 : 0.05), y = r + l * (kind === 'heli' ? 0.06 : 0.09);
  const wing = (pts, high, hex = main) => { // [along, out] one side, and its mirror
    for (const s of [1, -1]) {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape((s > 0 ? pts : [...pts].reverse()).map(([a, b]) => new THREE.Vector2(a * l, b * l * s))), { depth: l * 0.012, bevelEnabled: false });
      add(g.rotateX(-Math.PI / 2).translate(0, high, 0), hex);
    }
  };
  const fin = (pts, hex = main) => add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a * l, y + b * l))), { depth: l * 0.014, bevelEnabled: false }).translate(0, 0, -l * 0.007), hex);
  const tube = (r0, r1, from, to, yy = y, z = 0, hex = main) => add(new THREE.CylinderGeometry(r1, r0, (to - from) * l, 8).rotateZ(-Math.PI / 2).translate((from + to) / 2 * l, yy, z), hex);
  if (kind === 'heli') {
    add(new THREE.SphereGeometry(1, 10, 7).scale(l * 0.24, r, r * 0.95).translate(l * 0.16, y, 0));
    add(new THREE.SphereGeometry(1, 8, 5).scale(l * 0.1, r * 0.62, r * 0.8).translate(l * 0.32, y + r * 0.12, 0), 0x3f5560);
    tube(l * 0.02, l * 0.055, -0.5, 0, y + r * 0.3); fin([[-0.5, 0.03], [-0.43, 0.03], [-0.49, 0.16], [-0.53, 0.16]], dark);
    add(new THREE.CylinderGeometry(l * 0.015, l * 0.015, r * 0.7, 6).translate(l * 0.1, y + r * 1.2, 0), dark);
    add(new THREE.BoxGeometry(l * 0.92, l * 0.008, l * 0.032).rotateY(0.5).translate(l * 0.1, y + r * 1.55, 0), 0x2f332f);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(l * 0.34, l * 0.014, l * 0.014).translate(l * 0.14, l * 0.012, s * r * 0.9), dark), add(new THREE.BoxGeometry(l * 0.012, y - r * 0.5, r * 1.9).translate(l * (0.14 + s * 0.09), (y - r * 0.5) / 2, 0), dark);
    return mergeGeometries(out);
  }
  const jet = kind === 'jet';
  tube(r * (jet ? 0.85 : 0.35), r, -0.46, jet ? -0.1 : 0.05); tube(r, r, jet ? -0.1 : 0.05, 0.3);
  tube(r, jet ? r * 0.08 : r * 0.55, 0.3, jet ? 0.5 : 0.46);
  add(new THREE.SphereGeometry(1, 8, 5).scale(l * (jet ? 0.09 : 0.06), r * 0.7, r * 0.6).translate(l * (jet ? 0.22 : 0.3), y + r * 0.75, 0), 0x3f5560);
  if (jet) {
    wing([[0.1, 0.02], [-0.2, 0.32], [-0.29, 0.32], [-0.2, 0.02]], y - r * 0.3); wing([[-0.32, 0.02], [-0.44, 0.15], [-0.5, 0.15], [-0.46, 0.02]], y, dark);
    fin([[-0.24, 0.03], [-0.42, 0.21], [-0.5, 0.21], [-0.46, 0.03]], dark);
    for (const s of [-1, 1]) tube(r * 0.45, r * 0.5, -0.3, 0.12, y - r * 0.1, s * r * 0.95, dark);
  } else {
    const high = kind === 'cargo' ? y + r * 0.8 : y + r * 0.2;
    wing([[0.13, 0], [0.09, 0.5], [0.01, 0.5], [-0.05, 0]], high); wing([[-0.36, 0], [-0.39, 0.18], [-0.45, 0.18], [-0.46, 0]], y + r * 0.3, dark);
    fin([[-0.3, 0.04], [-0.42, 0.26], [-0.48, 0.26], [-0.46, 0.02]], dark);
    if (kind === 'cargo') for (const s of [-1, 1]) { tube(r * 0.32, r * 0.42, -0.02, 0.2, high - r * 0.1, s * l * 0.17, dark); add(new THREE.BoxGeometry(l * 0.01, l * 0.17, l * 0.016).translate(l * 0.21, high - r * 0.1, s * l * 0.17), 0x2f332f); }
  }
  for (const [a, b] of [[0.32, 0], [-0.08, 0.09], [-0.08, -0.09]]) add(new THREE.BoxGeometry(l * 0.014, y, l * 0.014).translate(a * l, y / 2, b * l), dark), add(new THREE.CylinderGeometry(l * 0.024, l * 0.024, l * 0.02, 8).rotateX(Math.PI / 2).translate(a * l, l * 0.024, b * l), 0x26282a);
  return mergeGeometries(out);
}

export function build({ scene, data, groundY, lowSpec = false }) {
  const park = buildPark({ scene, data, groundY, lowSpec }), flat = [], up = [];
  const ring = (p, w, y, hex) => flat.push(...p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; return painted(sheet([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], y), hex); }));
  flat.push(painted(sheet(data.track, 0.04), 0xb8583f), painted(sheet(data.lawn, 0.05), 0x8fc673));
  ring(data.lawn, 0.07, 0.058, 0xf4f1ea); ring(shrunk(data.track, 0.985), 0.05, 0.058, 0xf4f1ea);
  for (const q of data.planes) {
    flat.push(painted(sheet(q.pad, 0.07), 0xc9c6bd));
    up.push(plane(q.k, q.l).rotateY(-Math.atan2(q.u[1], q.u[0])).translate(q.x, 0.02, q.z));
  }
  const [rx, rz, rr, spokes] = data.roses; // low hedges between the garden's spokes, the last roses on them
  spokes.forEach((s, i) => {
    const a = s * Math.PI / 4, b = (spokes[(i + 1) % spokes.length] + (i + 1 === spokes.length ? 8 : 0)) * Math.PI / 4, arc = [];
    for (const [r, from, to] of [[rr * 0.86, a + 0.24, b - 0.24], [rr * 0.42, b - 0.4, a + 0.4]]) for (let k = 0; k <= 3; k++) { const t = from + (to - from) * k / 3; arc.push(new THREE.Vector2(rx + Math.cos(t) * r, -(rz + Math.sin(t) * r))); }
    if (b - a > 0.9) return;
    up.push(painted(new THREE.ExtrudeGeometry(new THREE.Shape(arc), { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2), 0x5d8a4e));
    for (let k = 0; k < 5; k++) { const t = a + 0.35 + (b - a - 0.7) * k / 4, r = rr * (0.55 + 0.25 * (k % 2)); up.push(painted(new THREE.IcosahedronGeometry(0.07, 0).translate(rx + Math.cos(t) * r, 0.24, rz + Math.sin(t) * r), [0xd84a5f, 0xf2a3b3, 0xf7e3c0][(i + k) % 3])); }
  });
  for (const [x, z, ry] of data.benches) for (const [w, h, d, y, back] of [[0.5, 0.03, 0.16, 0.12, 0], [0.5, 0.12, 0.03, 0.17, -0.08], [0.4, 0.11, 0.05, 0, 0]]) up.push(painted(new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, back).rotateY(ry).translate(x, 0, z), y ? 0x9a6b45 : 0x55595c));
  const xs = data.reeds.map((q) => q[0]), zs = data.reeds.map((q) => q[1]);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.7) for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.7) {
    const a = x + leafHash(x, z) * 0.5, b = z + leafHash(z, x) * 0.5, h = 0.35 + leafHash(a, b) * 0.35;
    if (pointInPoly(a, b, data.reeds)) up.push(painted(new THREE.ConeGeometry(0.13, h, 4, 1, true).translate(a, h / 2, b), leafHash(b, a) < 0.5 ? 0xc9b07a : 0xa9a869));
  }
  const own = new THREE.Group();
  own.name = 'boramae';
  for (const [name, list, mat] of [['boramae-flat', flat, addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, ...over(2) }))], ['boramae-built', up, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })]]) {
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !lowSpec && list === up;
    own.add(m);
  }
  park.group.add(own);
  return park;
}
