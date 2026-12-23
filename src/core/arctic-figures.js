// Rovaniemi's reindeer and snowmen (Yozi 12-23: "순록 디자인도 구리다", so made again): a round
// soft body, a thick cream ruff, a broad pale muzzle, big swept antlers with
// tines, white socks and, in harness, a red blanket and gold bells. Merged by
// colour into the caller's Batch; nose to +z, feet on y 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const COAT = '#94704f', BACK = '#7a5a3e', BELLY = '#cdb798', CREAM = '#f3ead9', LEG = '#6d5039', HOOF = '#2b211b', HORN = '#d9c39a', RED = '#c8102e', GOLD = '#e9b93a';
const UP = new THREE.Vector3(0, 1, 0), V = (a) => new THREE.Vector3(...a);
// A tapered limb from p to q.
function limb(p, q, r0, r1, seg = 10) {
  const a = V(p), d = V(q).sub(a), len = d.length();
  return new THREE.CylinderGeometry(r1, r0, len, seg).applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1)));
}
const ball = (p, r, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.SphereGeometry(r, 16, 12).scale(sx, sy, sz).rotateX(rx).translate(...p);
const horn = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), 10, r, 6);

export const HIPS = [[-0.19, 0.86, 0.42], [0.19, 0.86, 0.42], [-0.2, 0.88, -0.46], [0.2, 0.88, -0.46]]; // where its legs hang from
const legParts = () => [[limb([0, 0.04, 0], [0, -0.42, 0.02], 0.115, 0.06), LEG], [ball([0, -0.42, 0.02], 0.064), LEG], [limb([0, -0.42, 0.02], [0, -0.74, 0], 0.055, 0.045), CREAM], [limb([0, -0.86, 0.02], [0, -0.73, 0], 0.085, 0.058), HOOF]];

// legs: false leaves them out (the walking ones: walkingLegs).
export function reindeerGeo(b, x = 0, z = 0, ry = 0, lying = false, { legs = true, harness = false } = {}) {
  const drop = lying ? -0.5 : 0, M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  const put = (g, c, dy = drop) => b.add(g.translate(0, dy, 0).applyMatrix4(M), c);
  // Body: chest, barrel and rump in one line, a darker back, a pale belly and tail.
  put(new THREE.CapsuleGeometry(0.34, 0.72, 8, 18).rotateX(Math.PI / 2).scale(0.92, 1, 1).translate(0, 1.04, -0.02), COAT);
  put(ball([0, 1.09, 0.4], 0.36, 0.92, 1.02, 0.95), COAT); put(ball([0, 1.1, -0.44], 0.35, 0.95, 1, 1), COAT);
  put(ball([0, 1.2, -0.05], 0.3, 0.8, 0.82, 2.0), BACK); put(ball([0, 0.88, 0], 0.27, 0.95, 0.8, 1.85), BELLY);
  put(ball([0, 1.08, -0.7], 0.2, 0.95, 1.1, 0.6), CREAM); put(ball([0, 1.2, -0.82], 0.08, 0.8, 1.5, 0.8, 0.5), CREAM);
  // The ruff and the neck.
  put(limb([0, 1.12, 0.46], [0, 1.66, 0.8], 0.27, 0.16, 16), CREAM);
  put(ball([0, 1.14, 0.62], 0.25, 0.85, 1.25, 0.8, 0.35), CREAM); put(ball([0, 0.98, 0.64], 0.15, 0.8, 1.5, 0.75, 0.2), CREAM);
  put(limb([0, 1.32, 0.38], [0, 1.72, 0.7], 0.2, 0.12, 14), COAT);
  // The head: brow, a broad muzzle, nose, eyes with a glint, ears.
  put(ball([0, 1.74, 0.86], 0.175, 0.9, 0.95, 1.15), COAT);
  put(limb([0, 1.72, 0.92], [0, 1.6, 1.2], 0.145, 0.105, 14), COAT); put(ball([0, 1.595, 1.2], 0.118, 1.05, 0.9, 1), CREAM);
  put(ball([0, 1.63, 1.3], 0.052, 1.3, 0.85, 0.8), '#2a1a14');
  for (const s of [-1, 1]) {
    put(ball([s * 0.135, 1.775, 0.98], 0.036, 0.7, 1.15, 1), '#17110e'); put(ball([s * 0.155, 1.79, 0.995], 0.011), '#ffffff');
    put(new THREE.ConeGeometry(0.065, 0.22, 10).scale(1, 1, 0.5).rotateZ(-s * 1.25).translate(s * 0.25, 1.83, 0.76), BACK);
    put(new THREE.ConeGeometry(0.038, 0.15, 8).scale(1, 1, 0.5).rotateZ(-s * 1.25).translate(s * 0.24, 1.83, 0.785), CREAM);
    // Antlers: a long beam back, out and forward again, with its tines.
    put(horn([[s * 0.07, 1.87, 0.82], [s * 0.2, 2.1, 0.62], [s * 0.4, 2.4, 0.52], [s * 0.46, 2.72, 0.66], [s * 0.36, 2.94, 0.9]], 0.032), HORN);
    put(horn([[s * 0.09, 1.92, 0.79], [s * 0.1, 2.02, 0.98], [s * 0.05, 2.14, 1.14]], 0.024), HORN);
    put(horn([[s * 0.27, 2.2, 0.57], [s * 0.36, 2.3, 0.76], [s * 0.34, 2.45, 0.9]], 0.023), HORN);
    put(horn([[s * 0.44, 2.55, 0.56], [s * 0.6, 2.7, 0.5], [s * 0.64, 2.86, 0.54]], 0.021), HORN);
    put(horn([[s * 0.45, 2.76, 0.7], [s * 0.54, 2.92, 0.78], [s * 0.52, 3.05, 0.88]], 0.019), HORN);
    put(ball([s * 0.36, 2.94, 0.9], 0.032), HORN);
  }
  if (lying) { // legs folded under it
    for (const s of [-1, 1]) {
      put(limb([s * 0.24, 0.24, 0.3], [s * 0.3, 0.1, 0.72], 0.1, 0.06), LEG, 0); put(limb([s * 0.3, 0.09, 0.72], [s * 0.2, 0.07, 0.42], 0.055, 0.045), CREAM, 0);
      put(ball([s * 0.28, 0.28, -0.46], 0.2, 0.8, 0.9, 1.2), COAT, 0); put(limb([s * 0.34, 0.09, -0.5], [s * 0.36, 0.07, 0.02], 0.06, 0.05), CREAM, 0); put(ball([s * 0.36, 0.07, 0.05], 0.062, 1, 0.8, 1.3), HOOF, 0);
    }
  } else if (legs) for (const h of HIPS) for (const [g, c] of legParts()) put(g.translate(...h), c);
  if (harness) {
    put(new THREE.CylinderGeometry(0.385, 0.385, 0.5, 22, 1, true, -Math.PI * 0.62, Math.PI * 1.24).rotateX(-Math.PI / 2).scale(0.94, 1, 1).translate(0, 1.07, -0.08), RED);
    for (const k of [-0.33, 0.17]) put(new THREE.TorusGeometry(0.383, 0.018, 6, 26).scale(0.94, 1, 1).translate(0, 1.07, k), GOLD);
    put(new THREE.TorusGeometry(0.29, 0.035, 8, 24).rotateX(-0.95).translate(0, 1.26, 0.58), RED);
    for (let i = -2; i <= 2; i++) put(ball([Math.sin(i * 0.5) * 0.31, 1.12 - Math.cos(i * 0.5) * 0.06, 0.66 + Math.cos(i * 0.5) * 0.17], 0.042), GOLD);
    put(new THREE.TorusGeometry(0.15, 0.014, 5, 18).rotateX(0.42).translate(0, 1.655, 1.06), RED); // the halter
  }
}

// Legs that walk, for reindeer standing at spots [[x, z], …] in a moving group:
// one instanced mesh; step(phase) swings them (diagonal pairs together).
export function walkingLegs(spots) {
  const col = new THREE.Color();
  const geo = mergeGeometries(legParts().map(([g, c]) => {
    const n = (g.index ? g.toNonIndexed() : g), k = n.attributes.position.count, a = new Float32Array(k * 3);
    col.set(c); for (let i = 0; i < k; i++) col.toArray(a, i * 3);
    n.deleteAttribute('uv'); n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return n;
  }));
  const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), spots.length * 4), o = new THREE.Object3D();
  im.frustumCulled = false;
  im.step = (ph) => {
    spots.forEach(([x, z], r) => HIPS.forEach(([hx, hy, hz], i) => {
      o.position.set(x + hx, hy, z + hz); o.rotation.x = Math.sin(ph + r * 0.8 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.42; o.updateMatrix();
      im.setMatrixAt(r * 4 + i, o.matrix);
    }));
    im.instanceMatrix.needsUpdate = true;
  };
  im.step(0);
  return im;
}

// A snowman (again after Yozi 12-23 "눈사람 디자인도 별로야"): three round balls, a
// coal smile, a carrot, a knitted scarf with a hanging end, mittens on twig arms
// and a hat (kind 0 a top hat, 1 a bobble hat, 2 an elf's). Faces ry (0: +z).
const COAL = '#22201f', SNOW = '#fbfdff';
export function snowmanGeo(b, x, z, k = 1, ry = 0, kind = 0) {
  const M = new THREE.Matrix4().makeRotationY(ry).multiply(new THREE.Matrix4().makeScale(k, k, k)).setPosition(x, 0, z);
  const put = (g, c) => b.add(g.applyMatrix4(M), c);
  const snow = (y, r, sy = 0.92) => put(new THREE.SphereGeometry(r, 28, 20).scale(1, sy, 1).translate(0, y, 0), SNOW);
  const wool = ['#c8102e', '#2f6fb6', '#1f7a44'][kind % 3], wool2 = ['#fff4e0', '#ffffff', '#f2c230'][kind % 3];
  put(new THREE.SphereGeometry(0.72, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1.15, 0.22, 1.15), '#eaf1f9'); // the snow it was rolled from
  snow(0.5, 0.58); snow(1.2, 0.43); snow(1.78, 0.33, 0.96);
  // The face.
  for (const s of [-1, 1]) {
    put(ball([s * 0.115, 1.86, 0.285], 0.042, 1, 1.2, 0.7), COAL); put(ball([s * 0.105, 1.88, 0.317], 0.012), '#ffffff');
    put(ball([s * 0.19, 1.74, 0.245], 0.05, 1, 0.65, 0.5), '#f7b7b7'); // rosy cheeks
  }
  put(new THREE.ConeGeometry(0.048, 0.34, 12).rotateX(Math.PI / 2 + 0.08).translate(0, 1.78, 0.47), '#f0862a');
  for (let i = 0; i < 6; i++) { const a = -0.75 + i * 0.3; put(ball([Math.sin(a) * 0.17, 1.7 - Math.cos(a) * 0.07 + 0.01, Math.sqrt(0.105 - (Math.sin(a) * 0.17) ** 2) - 0.012], 0.018), COAL); }
  for (const [y, zz] of [[1.36, 0.4], [1.18, 0.43], [1.0, 0.41]]) put(ball([0, y, zz], 0.037, 1, 1, 0.6), COAL);
  // The scarf: a thick ring, a knot, two striped ends.
  put(new THREE.TorusGeometry(0.265, 0.082, 12, 28).rotateX(Math.PI / 2).scale(1, 1.05, 1).translate(0, 1.525, 0), wool);
  put(ball([0.17, 1.5, 0.27], 0.09), wool);
  for (const [sx, len, tilt] of [[0.15, 0.5, 0.06], [0.27, 0.36, 0.28]]) for (let i = 0, n = 5; i < n; i++) {
    const t = (i + 0.5) / n, y = 1.47 - t * len;
    put(new THREE.BoxGeometry(0.15, len / n + 0.004, 0.05).rotateZ(tilt).translate(sx + tilt * t * len, y, 0.37 + t * 0.06), i % 2 ? wool2 : wool);
  }
  // Arms with mittens, one waving.
  for (const [s, hand] of [[-1, [-0.86, 1.72, 0.12]], [1, [0.84, 1.08, 0.2]]]) {
    put(limb([s * 0.36, 1.3, 0.05], hand, 0.032, 0.024, 7), '#6b4a30');
    put(ball(hand, 0.095, 0.9, 1.15, 0.7), wool); put(ball([hand[0] - s * 0.07, hand[1] + 0.03, hand[2] + 0.02], 0.045), wool);
  }
  if (kind % 3 === 0) {
    put(new THREE.CylinderGeometry(0.4, 0.4, 0.045, 28).rotateX(-0.08).translate(0, 2.03, -0.02), COAL);
    put(new THREE.CylinderGeometry(0.255, 0.235, 0.42, 26).rotateX(-0.08).translate(0, 2.25, -0.04), COAL);
    put(new THREE.CylinderGeometry(0.247, 0.243, 0.09, 26).rotateX(-0.08).translate(0, 2.1, -0.025), RED);
    for (const s of [-1, 1]) put(ball([0.15 + s * 0.045, 2.12, 0.195], 0.05, 1.2, 0.6, 0.4), '#2f7a48');
    put(ball([0.15, 2.12, 0.22], 0.026), RED);
  } else {
    put(new THREE.TorusGeometry(0.27, 0.07, 10, 26).rotateX(Math.PI / 2).translate(0, 2.0, -0.01), wool2);
    if (kind % 3 === 1) { put(new THREE.SphereGeometry(0.29, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.1, 1).translate(0, 2.0, -0.01), wool); put(ball([0, 2.37, -0.01], 0.1), wool2); } else { put(horn([[0, 2.0, 0], [0.02, 2.22, -0.02], [0.12, 2.42, -0.04], [0.3, 2.4, -0.02]], 0.05), wool); put(new THREE.ConeGeometry(0.28, 0.5, 22).translate(0.01, 2.23, -0.01), wool); put(ball([0.33, 2.38, -0.02], 0.065), GOLD); }
  }
}

// The sleigh: a red shell with a high curled back, gold edges, a cream seat for
// two and curled runners. Its seat's middle at (0, 0); it is pulled to +z.
export function sleighGeo(b, x = 0, z = 0, ry = 0) {
  const M = new THREE.Matrix4().makeRotationY(ry).setPosition(x, 0, z);
  const put = (g, c) => b.add(g.applyMatrix4(M), c);
  // A side, seen from the right: (forward, up).
  const side = new THREE.Shape();
  side.moveTo(-0.8, 0.42); side.lineTo(0.95, 0.42); side.bezierCurveTo(1.35, 0.45, 1.45, 0.95, 1.2, 1.12); side.bezierCurveTo(1.0, 0.82, 0.6, 0.78, 0.2, 0.86); side.bezierCurveTo(-0.3, 0.98, -0.62, 1.25, -0.82, 1.72); side.bezierCurveTo(-1.18, 1.62, -1.25, 0.7, -0.8, 0.42);
  for (const s of [-1, 1]) {
    put(new THREE.ExtrudeGeometry(side, { depth: 0.07, bevelEnabled: false, curveSegments: 10 }).rotateY(-Math.PI / 2).translate(s * 0.8 + 0.035, 0, 0), RED);
    put(horn([[s * 0.8, 1.12, 1.2], [s * 0.8, 0.86, 0.75], [s * 0.8, 0.88, 0.15], [s * 0.8, 1.2, -0.5], [s * 0.8, 1.72, -0.82]], 0.045), GOLD);
    for (const [zz, y] of [[-0.45, 0.72], [0.05, 0.64], [0.55, 0.62]]) put(ball([s * 0.845, y, zz], 0.075, 0.4, 1, 1), GOLD);
    put(horn([[s * 0.68, 0.06, -1.25], [s * 0.68, 0.05, 0], [s * 0.68, 0.06, 1.2], [s * 0.68, 0.32, 1.62], [s * 0.68, 0.62, 1.5], [s * 0.68, 0.58, 1.34]], 0.04), GOLD); // a runner
    for (const zz of [-0.7, 0.1, 0.85]) put(limb([s * 0.68, 0.06, zz], [s * 0.62, 0.45, zz], 0.028, 0.028, 7), GOLD);
    put(limb([s * 0.5, 0.5, 1.3], [s * 0.42, 1.02, 3.1], 0.02, 0.02, 6), '#5a3a24'); // a shaft to its reindeer
  }
  put(new THREE.BoxGeometry(1.6, 0.08, 2.0).translate(0, 0.46, 0.15), '#8a1222');
  put(new THREE.BoxGeometry(1.56, 0.5, 0.08).rotateX(0.35).translate(0, 0.72, 1.18), RED); // the dash
  put(new THREE.BoxGeometry(1.56, 1.15, 0.1).rotateX(-0.28).translate(0, 1.14, -0.74), RED); put(limb([-0.82, 1.72, -0.9], [0.82, 1.72, -0.9], 0.06, 0.06), GOLD);
  put(new THREE.CapsuleGeometry(0.17, 1.12, 6, 14).rotateZ(Math.PI / 2).scale(1, 0.9, 1.7).translate(0, 0.68, -0.2), CREAM); // the seat
  put(new THREE.CapsuleGeometry(0.15, 1.12, 6, 14).rotateZ(Math.PI / 2).scale(1, 2.0, 0.8).translate(0, 1.18, -0.62), CREAM); // its back
}
