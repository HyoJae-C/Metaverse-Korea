// Dream Forest (북서울꿈의숲) at the all-1/4 size (?scale=quarter): what you see
// there (its land, water and houses are put into the map by
// game/quarter-places-east.js; tools/seoul-city/build_dreamforest.py made the
// numbers). Paths, playground, fountain and trees are game/park-grounds.js's;
// here are its three hills, the bridges and boardwalks, the stream and the deer.
//
// Outlines and places are OpenStreetMap's. The observatory, the pavilion on the
// pond and Changnyeongwigung Jaesa wait for pictures: their places are empty.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inPoly, skyparkHeight } from '../core/skypark-ground.js';
import { leafHash } from '../core/season.js';
import { makeRibbons } from '../core/world.js';
import { hillGround, hillWays } from './hill-ground.js';
import { buildParkGrounds } from './park-grounds.js';

const pairs = (l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]); return p; };
const WOOD = 0xa9825a;

// One merged mesh of painted solids.
function painter() {
  const list = [], up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion();
  const add = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    g.deleteAttribute('uv');
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g);
  };
  return {
    list, add,
    rod: (a, b, r, hex) => { // a bar from a to b ([x, y, z])
      dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = dir.length();
      add(new THREE.CylinderGeometry(r, r, l, 5, 1).applyQuaternion(q.setFromUnitVectors(up, dir.divideScalar(l))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
    },
    mesh(name, mat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; },
  };
}

export function build({ scene, data, groundY, lowSpec = false }) {
  const group = new THREE.Group();
  group.name = 'dreamforest';
  const { hills } = data;
  const y = (x, z) => { for (const h of hills) { const v = skyparkHeight(h, x - h.x, z - h.z); if (v) return v; } return 0; };
  const park = buildParkGrounds({ scene: group, real: data, y, lowSpec });

  const lawn = [new THREE.Color('#8dbd6c'), new THREE.Color('#84b465')], slope = [new THREE.Color('#7fae62'), new THREE.Color('#6d9a55')];
  for (const h of hills) {
    const W = ([x, z, ...r]) => [h.x + x, h.z + z, ...r], top = h.top.map(W);
    group.add(hillGround(h, y, lowSpec ? 4 : 3, (x, z) => (inPoly(x, z, top) ? lawn : slope)[leafHash(Math.round(x / 2), Math.round(z / 2)) > 0.5 ? 1 : 0]));
    group.add(...hillWays({ trails: h.trails.map((t) => ({ ...t, w: t.w * 0.7, p: t.p.map(W) })), topH: h.topH }));
  }

  const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  const solid = painter();
  const over = (m, n) => { Object.assign(m.material, { polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n * 2 }); m.matrixAutoUpdate = false; group.add(m); };
  const stream = makeRibbons(data.streams.map((l) => ({ p: pairs(l), w: 0.7 })), 0x7fb9cf, 0.07);
  if (stream) { stream.name = 'dreamforest-stream'; over(stream, 4); }
  // Bridges and boardwalks: planks, with a rail post either side.
  const planks = makeRibbons(data.bridges.map((l) => ({ p: pairs(l), w: 1 })), WOOD, 0.09);
  if (planks) { planks.name = 'dreamforest-planks'; over(planks, 5); }
  for (const l of data.bridges) {
    const p = pairs(l);
    for (let i = 1; i < p.length; i++) {
      const [ax, az] = p[i - 1], [bx, bz] = p[i], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len * 0.52, nz = (bx - ax) / len * 0.52;
      if (len < 0.9) continue;
      for (const s of [-1, 1]) { const A = [ax + nx * s, 0.42, az + nz * s], B = [bx + nx * s, 0.42, bz + nz * s]; solid.rod(A, B, 0.025, WOOD); for (const q of [A, B]) solid.rod([q[0], 0, q[2]], q, 0.03, WOOD); }
    }
  }
  { // The deer garden: a wooden fence and the deer in it.
    const p = data.spots.deer, xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 1.6));
      for (const h of [0.25, 0.48]) solid.rod([a[0], h, a[1]], [b[0], h, b[1]], 0.03, WOOD);
      for (let k = 0; k < n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; solid.rod([x, 0, z], [x, 0.55, z], 0.045, WOOD); }
    });
    const spots = [];
    for (let i = 0; spots.length < 7 && i < 200; i++) {
      const x = Math.min(...xs) + leafHash(i, 3) * (Math.max(...xs) - Math.min(...xs)), z = Math.min(...zs) + leafHash(7, i) * (Math.max(...zs) - Math.min(...zs));
      if (y(x, z) < 0.05 && inPoly(x, z, p) && spots.every((q) => Math.hypot(q[0] - x, q[1] - z) > 1.6) && p.every((a, k) => { const b = p[(k + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / l > 0.7; })) spots.push([x, z]);
    }
    for (const [x, z] of spots) deer(solid, x, z, leafHash(x, z) * 6.28);
  }
  const built = solid.mesh('dreamforest-built', paint); built.castShadow = !lowSpec;
  group.add(built);

  scene.add(group);
  const [x0, z0, x1, z1] = data.box;
  return {
    group, park,
    update(p, dt) {
      group.visible = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < 520;
      if (group.visible) park.update(p, dt);
    },
  };
}

// A spotted deer at 1/4 (a real one's back is 0.9 m up).
function deer(out, x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry), at = (u, h, v) => [x + u * c + v * s, h, z - u * s + v * c], COAT = 0xb07a48;
  const bar = (a, b, r, hex = COAT) => out.rod(at(...a), at(...b), r, hex);
  bar([-0.15, 0.22, 0], [0.15, 0.23, 0], 0.065);
  for (const u of [-0.13, 0.13]) for (const v of [-0.04, 0.04]) bar([u, 0, v], [u, 0.2, v], 0.014);
  bar([0.13, 0.24, 0], [0.21, 0.38, 0], 0.032); bar([0.19, 0.38, 0], [0.29, 0.36, 0], 0.03);
  bar([-0.2, 0.25, 0], [-0.15, 0.24, 0], 0.025, 0xf5efe4);
  if (leafHash(z, x) > 0.5) for (const v of [-1, 1]) bar([0.2, 0.4, v * 0.015], [0.16, 0.52, v * 0.07], 0.008, 0x7d5a3a);
}
