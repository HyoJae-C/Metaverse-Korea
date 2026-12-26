// Gwangnaru Hangang Park (광나루한강공원) at the all-1/4 size (?scale=quarter):
// what you see there (its land, water and houses are put into the map by
// game/quarter-places-east.js; tools/seoul-city/build_gwangnaru.py made the
// numbers). Its bike road, paths, pitches, pool and trees (game/park-grounds.js),
// the reeds of Amsa Ecological Park, the four bridges overhead with their piers
// in the river, and Olympic-daero behind it with its cars.
import * as THREE from 'three';
import { SEASON, leafHash } from '../core/season.js';
import { makeRibbons } from '../core/world.js';
import { buildParkGrounds } from './park-grounds.js';
import { pairs, painter, tufts } from './place-hills.js';

const NEAR = 170, REEDS = 125; // m: past NEAR no reed is drawn; they are cut in strips this long
const THICK = 0.5, SPEED = 6, GAP = 15; // m, m/s, m between two cars
const REED = { winter: ['#c9b382', '#b89f6c', '#d6c69b'], autumn: ['#cdb679', '#bfa565', '#dccb98'], other: ['#7f9f4f', '#93ac5c', '#6f9146'] };

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group(), y0 = () => 0;
  group.name = 'gwangnaru';
  // (the river is the map's own, in its own colour)
  const park = buildParkGrounds({ scene: group, real: { ...data, areas: data.areas.filter((a) => a.k !== 'water') }, y: y0, lowSpec });

  // The bridges: a slab from slice to slice, its low walls, its piers.
  const up = painter();
  for (const { p, piers, rail } of data.bridges) {
    const top = [], side = [], quad = (list, a, b, c, d) => list.push(...a, ...b, ...c, ...a, ...c, ...d);
    const geo = (list) => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; };
    for (let i = 1; i < p.length; i++) {
      const [ax, az, bx, bz, ay] = p[i - 1], [cx, cz, dx, dz, cy] = p[i], lo = (y) => Math.max(0, y - THICK);
      quad(top, [ax, ay, az], [cx, cy, cz], [dx, cy, dz], [bx, ay, bz]);
      quad(side, [ax, lo(ay), az], [bx, lo(ay), bz], [dx, lo(cy), dz], [cx, lo(cy), cz]);
      for (const [x, z, u, v] of [[ax, az, cx, cz], [bx, bz, dx, dz]]) quad(side, [x, lo(ay), z], [u, lo(cy), v], [u, cy + 0.22, v], [x, ay + 0.22, z]);
    }
    up.add(geo(top), rail ? '#8d8a84' : '#6f7278'); up.add(geo(side), rail ? '#7f94a3' : '#cfccc4');
    for (const [x, z, y] of piers) up.add(new THREE.CylinderGeometry(0.42, 0.42, y - 0.2, 8, 1).translate(x, (y - 0.2) / 2, z), '#bdb9b0');
  }
  const bridges = up.mesh('gwangnaru-bridges', new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  bridges.castShadow = !lowSpec;
  group.add(bridges);

  const road = makeRibbons(data.express.map(([w, ...l]) => ({ w, p: pairs(l) })), 0x70747b, 0.05);
  road.name = 'olympic-daero'; group.add(road);

  // Cars on it, each line the way it really runs.
  const lines = data.traffic.map((l) => { const p = pairs(l), s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, s, len: s.at(-1) }; });
  const list = lines.flatMap((l, i) => Array.from({ length: Math.floor(l.len / (lowSpec ? GAP * 1.6 : GAP)) }, (_, j) => ({ l, at: (j + leafHash(i, j) * 0.6) * (lowSpec ? GAP * 1.6 : GAP), side: ((i * 7 + j) % 3 - 1) * 0.85 })));
  const car = painter();
  car.add(new THREE.BoxGeometry(0.46, 0.2, 1.12).translate(0, 0.2, 0), '#ffffff'); car.add(new THREE.BoxGeometry(0.4, 0.17, 0.6).translate(0, 0.38, -0.05), '#5a6670');
  const base = car.mesh('', new THREE.MeshLambertMaterial({ vertexColors: true })), cars = new THREE.InstancedMesh(base.geometry, base.material, list.length);
  cars.name = 'olympic-daero-cars'; cars.matrixAutoUpdate = false; cars.frustumCulled = false;
  const o = new THREE.Object3D(), c = new THREE.Color(), PAINT = ['#f2f2f0', '#2f3338', '#9aa0a6', '#d8dadc', '#35557d', '#a63a35'];
  list.forEach((_, i) => cars.setColorAt(i, c.set(PAINT[Math.floor(leafHash(i, 3) * PAINT.length)])));
  const drive = (dt) => {
    list.forEach((q, i) => {
      const { p, s, len } = q.l; q.at = (q.at + SPEED * dt) % len;
      let k = 1; while (k < s.length - 1 && s[k] < q.at) k++;
      const [x1, z1] = p[k - 1], [x2, z2] = p[k], f = (q.at - s[k - 1]) / (s[k] - s[k - 1]), a = Math.atan2(x2 - x1, z2 - z1);
      o.position.set(x1 + (x2 - x1) * f + Math.cos(a) * q.side, 0.05, z1 + (z2 - z1) * f - Math.sin(a) * q.side); o.rotation.y = a; o.updateMatrix(); cars.setMatrixAt(i, o.matrix);
    });
    cars.instanceMatrix.needsUpdate = true;
  };
  drive(0); group.add(cars);

  // Reeds, straw-coloured in the cold months.
  const tone = (REED[SEASON] || REED.other).map((h) => new THREE.Color(h)), strips = new Map();
  for (const [x, z] of pairs(data.reeds)) if (!lowSpec || leafHash(x, z + 5) < 0.7) { const k = Math.floor(z / REEDS); if (!strips.has(k)) strips.set(k, []); strips.get(k).push(x, z); }
  const reeds = [...strips].map(([k, l]) => { const m = tufts(l, y0, { w: 0.09, wide: 0.5, high: 0.55, tint: (h) => tone[Math.floor(h * 997) % 3] }); m.name = 'amsa-reeds'; group.add(m); return { m, z: (k + 0.5) * REEDS }; });

  scene.add(group);
  const [x0, z0, x1, z1] = data.box;
  return {
    group,
    update(p, dt) {
      const far = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1));
      group.visible = far < 480;
      if (!group.visible) return;
      for (const r of reeds) r.m.visible = far < NEAR && Math.abs(p.z - r.z) < NEAR;
      drive(Math.min(dt || 0, 0.1));
      park.update(p, dt);
    },
  };
}
