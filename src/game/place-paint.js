// Small painted pieces the places of west Seoul are drawn with (?scale=quarter):
// each place merges its own into a flat mesh and a standing one.
import { BY_40 } from '../core/world-scale.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addSnowCover } from '../core/snow-cover.js';

export function painted(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(hex);
  g.deleteAttribute('uv');
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
const shape = (p) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
export const sheet = (p, y) => new THREE.ShapeGeometry(shape(p)).rotateX(-Math.PI / 2).translate(0, y, 0);
export const slab = (p, y, h) => new THREE.ExtrudeGeometry(shape(p), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0);
export const box = (w, h, d, x, y, z, ry = 0) => new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z);
export const shrunk = (p, k) => { const x0 = p.reduce((s, q) => s + q[0], 0) / p.length, z0 = p.reduce((s, q) => s + q[1], 0) / p.length; return p.map(([x, z]) => [x0 + (x - x0) * k, z0 + (z - z0) * k]); };
// A painted line along a closed outline.
export const loop = (p, w, y, hex) => p.map((a, i) => { const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; return painted(sheet([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], y), hex); });
export const benches = (list) => list.flatMap(([x, z, ry]) => [[0.5, 0.03, 0.16, 0.12, 0], [0.5, 0.12, 0.03, 0.17, -0.08], [0.4, 0.11, 0.05, 0, 0]].map(([w, h, d, y, back]) => painted(new THREE.BoxGeometry(w, h, d).translate(0, y + h / 2, back).scale(BY_40, BY_40, BY_40).rotateY(ry).translate(x, 0, z), y ? 0x9a6b45 : 0x55595c)));

// The two meshes: `flat` lies on the park's ground, `up` stands.
export function meshes(name, flat, up, lowSpec) {
  const group = new THREE.Group();
  group.name = name;
  for (const [n, list, mat] of [['flat', flat, () => addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }))], ['built', up, () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })]]) {
    if (!list.length) continue;
    const m = new THREE.Mesh(mergeGeometries(list), mat());
    m.name = `${name}-${n}`; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = !lowSpec && list === up;
    group.add(m);
  }
  return group;
}
