// Rovaniemi's wild giant elk: a bull of Finland's own kind (the moose, "hirvi"),
// half as big again as a real one. Not a reindeer: a shoulder hump, a long heavy
// nose, a beard of skin under the throat, pale stilts of legs and wide flat
// antlers with points. Nose to +z, feet on y 0. Five draw calls in all: the
// body, the head (it lowers it to charge), upper and lower legs, the snow it kicks up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COAT = '#64462f', DARK = '#3f2b1f', BACK = '#8a6444', BELLY = '#4d3728', LEG = '#b3a591', LEG2 = '#8f7f6b', HOOF = '#1c1613';
const MUZZLE = '#a08569', HORN = '#c9ab7b', TIP = '#efe0bd', EYE = '#ffb52e';
export const ELK_SCALE = 1.5;
const V = (a) => new THREE.Vector3(...a), UP = new THREE.Vector3(0, 1, 0);
const limb = (p, q, r0, r1, seg = 14) => {
  const a = V(p), d = V(q).sub(a), len = d.length();
  return new THREE.CylinderGeometry(r1, r0, len, seg, 1).applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1)));
};
const ball = (p, r, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.SphereGeometry(r, 20, 14).scale(sx, sy, sz).rotateX(rx).translate(...p);
// Parts [geometry, colour, second colour at the top] into one mesh's geometry, coloured by vertex.
function merged(parts) {
  const a = new THREE.Color(), b = new THREE.Color(), c = new THREE.Color();
  return mergeGeometries(parts.map(([g, col, top]) => {
    const n = g.index ? g.toNonIndexed() : g, pos = n.attributes.position, rgb = new Float32Array(pos.count * 3);
    n.deleteAttribute('uv');
    n.computeBoundingBox();
    const { min, max } = n.boundingBox;
    a.set(col); b.set(top || col);
    for (let i = 0; i < pos.count; i++) c.lerpColors(a, b, THREE.MathUtils.smoothstep((pos.getY(i) - min.y) / (max.y - min.y || 1), 0.35, 0.95)).toArray(rgb, i * 3);
    n.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    return n;
  }));
}

// A body along z from rings [z, middle y, half width, half height]: one smooth skin.
function hide(rings, seg = 22) {
  const pos = [], idx = [], n = rings.length;
  const path = (k) => new THREE.CatmullRomCurve3(rings.map((r) => new THREE.Vector3(r[k], r[k + 1] ?? 0, 0)));
  const c0 = path(0), c1 = path(2), steps = (n - 1) * 4;
  for (let i = 0; i <= steps; i++) {
    const p = c0.getPoint(i / steps), q = c1.getPoint(i / steps);
    for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2; pos.push(Math.sin(a) * q.x, p.y + Math.cos(a) * q.y, p.x); }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nr = g.attributes.normal; // (no seam along the back)
  for (let i = 0; i <= steps; i++) { const a = i * (seg + 1), b = a + seg; nr.setXYZ(b, nr.getX(a), nr.getY(a), nr.getZ(a)); }
  return g;
}

// One flat antler: a short beam out to the side, then a wide cupped blade with points.
function antler(s) {
  const o = new THREE.Shape(), pts = [[0.3, -0.05], [0.5, -0.12], [0.74, -0.1], [1.0, 0.1], [1.06, 0.02], [1.13, 0.2], [1.22, 0.3], [1.35, 0.29], [1.25, 0.46], [1.24, 0.58], [1.38, 0.68], [1.2, 0.72], [1.13, 0.8], [1.2, 0.98], [1.02, 0.88], [0.93, 0.9], [0.92, 1.08], [0.8, 0.88], [0.72, 0.8], [0.62, 0.9], [0.58, 0.66], [0.5, 0.42], [0.36, 0.14]];
  pts.forEach(([x, y], i) => { // round between the points, sharp at them
    if (!i) { o.moveTo(x, y); return; }
    const [px, py] = pts[i - 1];
    o.quadraticCurveTo((px + x) / 2 + (y - py) * 0.12, (py + y) / 2 - (x - px) * 0.12, x, y);
  });
  const g = new THREE.ExtrudeGeometry(o, { depth: 0.03, bevelEnabled: true, bevelSize: 0.028, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - 0.015 + (x - 0.8) * (x - 0.8) * 0.5 + y * y * 0.12); } // cupped forward
  g.rotateX(-0.62).scale(s, 1, 1); // the blade leans back
  if (s < 0) { const a = p.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) [a[i + k], a[i + 3 + k]] = [a[i + 3 + k], a[i + k]]; }
  g.computeVertexNormals();
  return g.translate(s * 0.02, 0.14, 0.02);
}

const NECK = [0, 1.96, 1.2]; // where the head turns
function bodyGeo() {
  return merged([
    // [z, y, half width, half height]: tail end, rump, loin, barrel, chest and hump, base of the neck.
    [hide([[-1.02, 1.5, 0.02, 0.03], [-0.95, 1.47, 0.24, 0.28], [-0.68, 1.45, 0.37, 0.42], [-0.3, 1.45, 0.38, 0.4], [0.1, 1.46, 0.42, 0.46], [0.48, 1.56, 0.42, 0.56], [0.76, 1.66, 0.33, 0.48], [0.98, 1.78, 0.25, 0.36], [1.2, 1.92, 0.21, 0.28], [1.34, 1.98, 0.12, 0.17]]), BELLY, BACK],
    [ball([0, 1.99, 0.42], 0.24, 0.62, 0.75, 1.5, -0.1), BACK], [ball([0, 1.98, 0.78], 0.17, 0.5, 0.95, 1.5, 0.42), DARK], // the hump and its mane
    ...[-1, 1].flatMap((s) => [[ball([s * 0.25, 1.36, 0.5], 0.25, 0.72, 1.35, 1), COAT], [ball([s * 0.23, 1.32, -0.66], 0.27, 0.72, 1.35, 1.05), COAT]]), // shoulders and thighs
    [ball([0, 1.5, -1.02], 0.075, 0.8, 1.5, 0.7, 0.35), DARK],
  ]);
}
function headGeo() {
  return merged([
    [hide([[-0.2, 0.0, 0.06, 0.1], [-0.08, 0.04, 0.17, 0.2], [0.12, 0.02, 0.165, 0.2], [0.34, -0.07, 0.125, 0.165], [0.56, -0.16, 0.115, 0.15], [0.74, -0.23, 0.14, 0.175], [0.88, -0.27, 0.125, 0.15], [0.93, -0.28, 0.004, 0.004]]), COAT, BACK],
    [hide([[0.58, -0.19, 0.09, 0.12], [0.76, -0.25, 0.148, 0.165], [0.89, -0.29, 0.128, 0.14], [0.95, -0.3, 0.075, 0.085], [0.968, -0.305, 0.002, 0.002]]), MUZZLE],
    [ball([0, -0.42, 0.72], 0.1, 0.85, 0.5, 1.4, 0.25), DARK], // the chin
    [ball([0, -0.42, 0.12], 0.085, 0.55, 2.1, 0.9, -0.12), DARK], [ball([0, -0.6, 0.14], 0.06, 0.6, 1.6, 0.8), DARK], // the beard of skin
    ...[-1, 1].flatMap((s) => [
      [ball([s * 0.075, -0.235, 0.925], 0.032, 0.8, 0.75, 0.6), '#140d0a'],
      [ball([s * 0.142, 0.07, 0.2], 0.044, 0.6, 1, 1.1), '#120c09'], [ball([s * 0.162, 0.072, 0.212], 0.026, 0.6, 1, 1), EYE], [ball([s * 0.174, 0.072, 0.218], 0.012, 0.6, 1.5, 1), '#120c09'],
      [limb([s * 0.17, 0.16, 0.1], [s * 0.145, 0.105, 0.31], 0.036, 0.024, 8), DARK], // a frown
      [new THREE.ConeGeometry(0.085, 0.34, 12).scale(1, 1, 0.45).rotateZ(-s * 1.15).translate(s * 0.29, 0.15, -0.1), COAT],
      [new THREE.ConeGeometry(0.05, 0.25, 10).scale(1, 1, 0.45).rotateZ(-s * 1.15).translate(s * 0.29, 0.147, -0.078), LEG],
      [limb([s * 0.08, 0.17, 0.0], [s * 0.42, 0.2, -0.02], 0.062, 0.05, 10), HORN], [antler(s), HORN, TIP],
    ]),
  ]);
}
const HIP = [[-0.24, 1.22, 0.52], [0.24, 1.22, 0.52], [-0.23, 1.2, -0.68], [0.23, 1.2, -0.68]], KNEE = 0.56; // where the legs hang, how long to the knee
const upperGeo = () => merged([[limb([0, 0.12, 0], [0, -KNEE, 0], 0.15, 0.078), LEG2, COAT], [ball([0, -KNEE, 0], 0.083, 1, 1.15, 1), LEG2]]);
const lowerGeo = () => merged([[limb([0, 0, 0], [0, -0.54, 0], 0.074, 0.05), LEG], [ball([0, -0.53, 0], 0.062), LEG2], [limb([0, -0.65, 0.045], [0, -0.54, 0], 0.085, 0.055, 10), HOOF], [ball([0, -0.52, -0.055], 0.028), HOOF]]);

export function buildElk() {
  const root = new THREE.Group(), g = new THREE.Group(), head = new THREE.Group();
  root.add(g); g.scale.setScalar(ELK_SCALE);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const body = new THREE.Mesh(bodyGeo(), mat), skull = new THREE.Mesh(headGeo(), mat);
  head.position.set(...NECK); head.add(skull);
  const upper = new THREE.InstancedMesh(upperGeo(), mat, 4), lower = new THREE.InstancedMesh(lowerGeo(), mat, 4);
  const trunk = new THREE.Group(); trunk.add(body, head);
  g.add(trunk, upper, lower);
  const PUFF = 16, snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 7, 5), new THREE.MeshLambertMaterial({ color: '#f6faff', transparent: true, opacity: 0.85 }), PUFF);
  const puffs = Array.from({ length: PUFF }, () => ({ t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
  root.add(snow);
  for (const m of [upper, lower, snow]) m.frustumCulled = false;
  const o = new THREE.Object3D(), k = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  k.position.y = -KNEE; o.add(k);
  let next = 0, down = [];
  // ph: the stride's phase; pace 0 standing, 1 a trot, 2 a charge; low 0-1 the head down;
  // paw 0-1: scraping the snow with a front foot. Returns how many hoofs came down.
  const pose = (dt, ph, { pace = 1, low = 0, paw = 0, t = 0 } = {}) => {
    let steps = 0;
    const amp = pace > 1.5 ? 0.85 : 0.5 * Math.min(1, pace);
    HIP.forEach(([x, y, z], i) => {
      const off = pace > 1.5 ? [0, 0.5, 2.7, 3.2][i] : (i === 0 || i === 3 ? 0 : Math.PI), a = ph + off; // (a gallop; a trot's crossed pairs)
      let hip = Math.sin(a) * amp, knee = Math.max(0, Math.cos(a)) * amp * 1.5 + 0.02;
      if (paw && i === 1) { const q = (t * 1.5) % 1; hip = -0.55 + Math.sin(q * Math.PI * 2) * 0.4; knee = 0.75 - Math.sin(q * Math.PI * 2) * 0.35; }
      o.position.set(x, y, z); o.rotation.x = -hip; k.rotation.x = knee;
      o.updateMatrixWorld(true);
      upper.setMatrixAt(i, o.matrixWorld); lower.setMatrixAt(i, k.matrixWorld);
      const on = paw && i === 1 ? (t * 1.5) % 1 > 0.5 : pace > 0.1 && Math.cos(a) < 0;
      if (on && !down[i] && dt > 0) {
        steps++;
        for (let j = 0; j < (pace > 1.5 || paw ? 3 : 1); j++) { const s = puffs[next++ % PUFF], b = Math.random() * 6.3; Object.assign(s, { t: 0, x: x * ELK_SCALE, y: 0.05, z: z * ELK_SCALE, vx: Math.cos(b) * 0.9, vy: 1 + Math.random() * 1.6, vz: Math.sin(b) * 0.9 - pace * 1.3 - paw * 1.6 }); }
      }
      down[i] = on;
    });
    upper.instanceMatrix.needsUpdate = lower.instanceMatrix.needsUpdate = true;
    trunk.position.y = Math.abs(Math.sin(ph)) * 0.05 * pace; trunk.rotation.x = pace > 1.5 ? Math.sin(ph) * 0.05 : 0;
    head.rotation.x = low * 0.62 + Math.sin(ph) * 0.05 * pace + (paw ? Math.sin(t * 3) * 0.06 : 0);
    head.rotation.z = paw ? Math.sin(t * 2.1) * 0.1 : 0;
    puffs.forEach((s, i) => {
      s.t += dt;
      if (s.t > 0.7) { snow.setMatrixAt(i, none); return; }
      const q = s.t; o.position.set(s.x + s.vx * q, Math.max(0.03, s.y + s.vy * q - 3.2 * q * q), s.z + s.vz * q); o.rotation.x = 0;
      const keep = o.scale.x; o.scale.setScalar(0.5 + q * 1.6 - q * q * 2.2); o.updateMatrix(); snow.setMatrixAt(i, o.matrix); o.scale.setScalar(keep);
    });
    snow.instanceMatrix.needsUpdate = true;
    return steps;
  };
  pose(0, 0);
  return { root, pose, head, dispose() { for (const m of [body, skull, upper, lower, snow]) m.geometry.dispose(); mat.dispose(); snow.material.dispose(); upper.dispose(); lower.dispose(); snow.dispose(); } };
}
