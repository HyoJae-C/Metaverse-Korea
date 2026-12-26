// A hill you walk on by its level top and its ways up (core/skypark-ground.js):
// its ground on a grid, and its paths, roads and stairs. Haneul Park
// (game/nanji-park.js) and Noeul Park (game/nanji-grounds.js) wear it; loaded
// with them.
import * as THREE from 'three';
import { addSnowCover } from '../core/snow-cover.js';
import { skyparkBox } from '../core/skypark-ground.js';
import { heightGrid } from '../core/height-grid.js';

export const HILL_SINK = 0.12; // the grid is drawn this much lower (you walk on the true height)

// l: the landmark (at l.x, l.z); y(x, z): its height; c: the grid (m);
// shade(x, z): a THREE.Color for the ground there.
export function hillGround(l, y, c, shade) {
  const [bx0, bz0, bx1, bz1] = skyparkBox(l);
  const pos = [], col = [];
  const hg = heightGrid(l.x + bx0, l.z + bz0, l.x + bx1, l.z + bz1, c, y); // (each corner's height once, not once per cell)
  for (let j = 0; j < hg.zs.length - 1; j++) for (let i = 0; i < hg.xs.length - 1; i++) {
    const x = hg.xs[i], z = hg.zs[j], x2 = hg.xs[i + 1], z2 = hg.zs[j + 1];
    const q = [[x, hg.y(i, j), z], [x2, hg.y(i + 1, j), z], [x2, hg.y(i + 1, j + 1), z2], [x, hg.y(i, j + 1), z2]];
    if (Math.max(q[0][1], q[1][1], q[2][1], q[3][1]) < HILL_SINK) continue;
    for (const k of [0, 3, 2, 0, 2, 1]) {
      const [a, h, b] = q[k];
      pos.push(a, h - HILL_SINK, b);
      const on = shade(a, b);
      col.push(on.r, on.g, on.b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, addSnowCover(new THREE.MeshLambertMaterial({ vertexColors: true })));
  ground.name = 'ground-skypark';
  ground.receiveShadow = true;
  return ground;
}

// The paths on the top (`paths`, `w` m wide), the ways up paved, the stairs as
// steps. All in the street's metres. Returns the meshes.
export function hillWays({ paths = [], trails, topH, w: pathW = 1.4 }) {
  const out = [];
  const pos = [];
  const ribbon = (p, w, lift, yAt) => {
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.01) continue;
      const nx = (-(b[1] - a[1]) / len) * w / 2, nz = ((b[0] - a[0]) / len) * w / 2;
      const ya = yAt(a) + lift, yb = yAt(b) + lift;
      pos.push(a[0] + nx, ya, a[1] + nz, b[0] + nx, yb, b[1] + nz, b[0] - nx, yb, b[1] - nz, a[0] + nx, ya, a[1] + nz, b[0] - nx, yb, b[1] - nz, a[0] - nx, ya, a[1] - nz);
    }
  };
  for (const p of paths) ribbon(p, pathW, 0.04, () => topH);
  for (const t of trails) if (!t.steps) {
    const fine = [];
    for (let i = 1; i < t.p.length; i++) { const a = t.p[i - 1], b = t.p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let k = i === 1 ? 0 : 1; k <= n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[2] + ((b[2] - a[2]) * k) / n]); }
    ribbon(fine, t.w, 0.05, (q) => q[2]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const paving = new THREE.Mesh(geo, addSnowCover(new THREE.MeshLambertMaterial({ color: 0xd8c9a6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })));
  paving.name = 'skypark-paths';
  paving.receiveShadow = true;
  out.push(paving);
  // the steps: one block every 0.45 m of climb
  const steps = [];
  for (const t of trails) if (t.steps) {
    for (let i = 1; i < t.p.length; i++) {
      const a = t.p[i - 1], b = t.p[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), rise = b[2] - a[2];
      const n = Math.max(1, Math.round(Math.abs(rise) / 0.18)), ry = Math.atan2(b[0] - a[0], b[1] - a[1]);
      for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; steps.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + rise * f, ry, len / n, t.w]); }
    }
  }
  if (steps.length) {
    const block = new THREE.BoxGeometry(1, 0.4, 1).translate(0, -0.2, 0);
    const mesh = new THREE.InstancedMesh(block, new THREE.MeshLambertMaterial({ color: 0xb9a888 }), steps.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s = new THREE.Vector3();
    steps.forEach(([x, z, yy, ry, d, w], i) => mesh.setMatrixAt(i, m4.compose(v.set(x, yy + 0.02, z), q.setFromAxisAngle(up, ry), s.set(w, 1, Math.max(d, 0.3) + 0.05))));
    mesh.computeBoundingSphere();
    mesh.name = 'skypark-steps';
    mesh.receiveShadow = true;
    out.push(mesh);
  }
  return out;
}
