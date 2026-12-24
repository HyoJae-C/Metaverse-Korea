// Rovaniemi's huskies and their racing sled (Yozi likes no careless animals:
// "엉성한 동물 싫어"): a thick double coat with the white mask, brows and socks,
// pricked ears, ice-blue eyes, a plumed tail over the back, a red harness and
// booties. A dog is one body and four legs, both instanced with their colours in
// the vertices, so forty dogs are a handful of draw calls. Nose to +z, feet on y 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const UP = new THREE.Vector3(0, 1, 0), V = (a) => new THREE.Vector3(...a);
const WHITE = '#fbfaf6', NOSE = '#1d1a1c', RED = '#d42a34', EYE = '#7fd0ff', TONGUE = '#f0788a', PINK = '#e6b4ac';
// [the coat, its darkest along the back]
export const COATS = [['#6d7684', '#454c59'], ['#34373f', '#1f2127'], ['#b0713f', '#8a5229'], ['#a9b1bb', '#7d8792']];

export function painted(parts) { // [[geometry, colour], …] → one geometry with its colours in the vertices
  const col = new THREE.Color();
  return mergeGeometries(parts.map(([g, c]) => {
    const n = g.index ? g.toNonIndexed() : g, k = n.attributes.position.count, a = new Float32Array(k * 3);
    col.set(c); for (let i = 0; i < k; i++) col.toArray(a, i * 3);
    n.deleteAttribute('uv'); n.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return n;
  }));
}
export const limb = (p, q, r0, r1, seg = 10) => {
  const a = V(p), d = V(q).sub(a), len = d.length();
  return new THREE.CylinderGeometry(r1, r0, len, seg).applyMatrix4(new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new THREE.Vector3(1, 1, 1)));
};
const kit = (light) => {
  const seg = light ? [10, 7] : [16, 11];
  const ball = (p, r, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.SphereGeometry(r, ...(r < 0.05 ? [8, 6] : seg)).scale(sx, sy, sz).rotateX(rx).translate(...p);
  const tube = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), light ? 7 : 12, r, light ? 6 : 9);
  return { ball, tube, seg };
};

function bodyParts([coat, back], light) {
  const { ball, tube } = kit(light), out = [], put = (g, c) => out.push([g, c]);
  // The trunk: a deep chest, a tucked loin, strong hips; dark along the back, white below.
  put(new THREE.CapsuleGeometry(0.165, 0.42, light ? 4 : 7, light ? 10 : 18).rotateX(Math.PI / 2).translate(0, 0.6, -0.04), coat);
  put(ball([0, 0.6, 0.2], 0.2, 0.92, 1.08, 1.05), coat); put(ball([0, 0.61, -0.28], 0.178, 0.98, 1.04, 1.05), coat);
  put(ball([0, 0.69, -0.04], 0.15, 0.82, 0.75, 2.25), back);
  put(ball([0, 0.5, 0.03], 0.142, 0.92, 0.72, 1.9), WHITE); put(ball([0, 0.55, 0.32], 0.142, 0.95, 1.25, 0.72), WHITE);
  // The neck in its thick ruff.
  put(limb([0, 0.66, 0.22], [0, 0.88, 0.41], 0.17, 0.13, light ? 10 : 16), coat); put(ball([0, 0.74, 0.33], 0.155, 1.05, 1.05, 0.95), coat);
  put(ball([0, 0.72, 0.4], 0.12, 1.0, 1.3, 0.7, 0.3), WHITE); put(limb([0, 0.75, 0.18], [0, 0.95, 0.36], 0.11, 0.09), back);
  // The head: a broad skull, the white mask and brows, a wedge of a muzzle.
  put(ball([0, 0.95, 0.46], 0.132, 1.06, 0.95, 1.02), coat); put(ball([0, 1.005, 0.43], 0.1, 1.0, 0.75, 1.1), back);
  for (const s of [-1, 1]) {
    put(ball([s * 0.066, 0.918, 0.52], 0.076, 0.95, 0.95, 0.85), WHITE); // cheeks
    put(ball([s * 0.05, 1.01, 0.56], 0.026, 1.15, 0.8, 0.7), WHITE); // a brow
    put(ball([s * 0.06, 0.968, 0.572], 0.0245, 0.95, 1.05, 0.7), NOSE); put(ball([s * 0.0615, 0.969, 0.58], 0.0185, 0.95, 1.05, 0.75), EYE); put(ball([s * 0.0615, 0.969, 0.5905], 0.0095, 1, 1.1, 0.6), '#101014'); put(ball([s * 0.057, 0.976, 0.595], 0.004), '#ffffff');
    // Ears, upright, pink inside.
    put(new THREE.ConeGeometry(0.056, 0.155, light ? 6 : 10).scale(1, 1, 0.55).rotateZ(-s * 0.2).translate(s * 0.083, 1.115, 0.425), back);
    put(new THREE.ConeGeometry(0.034, 0.108, light ? 5 : 8).scale(1, 1, 0.5).rotateZ(-s * 0.2).translate(s * 0.082, 1.1, 0.443), PINK);
  }
  put(ball([0, 0.998, 0.545], 0.022, 0.8, 1.7, 0.6), back); // the dark blaze between the brows
  put(limb([0, 0.93, 0.54], [0, 0.905, 0.69], 0.073, 0.05, light ? 8 : 14), WHITE); put(ball([0, 0.905, 0.69], 0.051, 1.05, 0.9, 0.9), WHITE);
  put(limb([0, 0.965, 0.56], [0, 0.943, 0.69], 0.03, 0.022, 8), coat);
  put(ball([0, 0.932, 0.733], 0.025, 1.25, 0.9, 0.85), NOSE);
  put(ball([0, 0.862, 0.655], 0.036, 0.95, 0.55, 1.35, 0.15), WHITE); // the lower jaw, a smile and the tongue out
  put(ball([0, 0.88, 0.672], 0.034, 0.95, 0.35, 1.2, 0.1), '#5a2430'); put(ball([0.012, 0.852, 0.702], 0.026, 0.95, 1.35, 0.4, -0.15), TONGUE);
  // The tail: a plume curled over the back, white at its tip.
  put(tube([[0, 0.68, -0.44], [0, 0.82, -0.56], [0, 0.98, -0.52], [0, 1.03, -0.38]], 0.078), coat); put(ball([0, 0.92, -0.565], 0.075, 0.9, 1.35, 0.9), back); put(ball([0, 1.025, -0.44], 0.072, 0.9, 0.85, 1.25), coat); put(ball([0, 1.0, -0.33], 0.06, 0.9, 0.85, 1.2), WHITE);
  // The harness: a padded collar, straps along the sides, the ring at the tail.
  put(new THREE.TorusGeometry(0.163, 0.022, 6, light ? 14 : 22).scale(1, 1.12, 1).rotateX(-0.75).translate(0, 0.685, 0.27), RED);
  for (const s of [-1, 1]) { put(tube([[s * 0.172, 0.62, 0.24], [s * 0.176, 0.65, 0], [s * 0.15, 0.7, -0.28], [0, 0.755, -0.43]], 0.014), RED); }
  put(new THREE.TorusGeometry(0.187, 0.016, 6, light ? 14 : 22).scale(0.97, 1.05, 1).translate(0, 0.6, 0.06), RED);
  return out;
}
// A front leg and a hind leg, hanging from (0, 0, 0).
function legParts(coat, hind, light) {
  const { ball } = kit(light), n = light ? 7 : 10;
  return hind
    ? [[ball([0, -0.04, 0.01], 0.1, 0.72, 1.25, 1.05), coat], [limb([0, -0.1, 0.03], [0, -0.27, -0.06], 0.062, 0.036, n), coat], [ball([0, -0.27, -0.06], 0.036), WHITE], [limb([0, -0.27, -0.06], [0, -0.47, -0.01], 0.034, 0.03, n), WHITE], [limb([0, -0.42, -0.02], [0, -0.5, 0], 0.038, 0.042, n), RED], [ball([0, -0.505, 0.025], 0.045, 0.95, 0.7, 1.4), RED]]
    : [[ball([0, -0.02, 0], 0.08, 0.75, 1.4, 1), coat], [limb([0, -0.06, 0], [0, -0.28, -0.01], 0.05, 0.034, n), coat], [ball([0, -0.28, -0.01], 0.034), WHITE], [limb([0, -0.28, -0.01], [0, -0.47, 0], 0.033, 0.029, n), WHITE], [limb([0, -0.42, 0], [0, -0.5, 0], 0.037, 0.041, n), RED], [ball([0, -0.505, 0.025], 0.044, 0.95, 0.7, 1.4), RED]];
}
const HIPS = [[-0.095, 0.53, 0.22, 0], [0.095, 0.53, 0.22, 0], [-0.1, 0.53, -0.28, 1], [0.1, 0.53, -0.28, 1]];

// A pack of up to `max` dogs in one scene. Each frame: begin(), put(…) for each dog, end().
export function huskyPack(max = 40, light = false) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), root = new THREE.Group();
  const mk = (geo, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.count = 0; root.add(m); return m; };
  const bodies = COATS.map((c) => mk(painted(bodyParts(c, light)), max)), legs = COATS.map(([c]) => [0, 1].map((h) => mk(painted(legParts(c, h, light)), max * 2)));
  const o = new THREE.Object3D(), leg = new THREE.Object3D(), m = new THREE.Matrix4();
  o.rotation.order = 'YXZ';
  const add = (im, mx) => { if (im.count < im.instanceMatrix.count) im.setMatrixAt(im.count++, mx); };
  return {
    root,
    begin() { for (const b of bodies) b.count = 0; for (const l of legs) for (const q of l) q.count = 0; },
    // coat: 0-3; phase: where in its stride (radians); gait: 0 standing … 1 flat out;
    // sit: 0-1 sitting back on its haunches; lean: into a bend; hop: metres off the ground.
    put({ coat = 0, x, z, y = 0, ry = 0, phase = 0, gait = 0, sit = 0, lean = 0, nod = 0 }) {
      const c = coat % COATS.length, up = Math.max(0, Math.sin(phase)) * 0.09 * gait;
      o.position.set(x, y + up - sit * 0.08, z); o.rotation.set(Math.sin(phase + 0.9) * 0.13 * gait - sit * 0.55 + nod, ry, lean); o.updateMatrix();
      add(bodies[c], o.matrix);
      HIPS.forEach(([hx, hy, hz, hind], i) => {
        // A gallop: hind legs together, then the front ones, each pair a beat apart.
        const ph = phase + (hind ? Math.PI * 0.95 : 0) + (i % 2 ? 0.45 : 0);
        leg.position.set(hx, hy, hz); leg.rotation.set(Math.sin(ph) * 0.95 * gait + (sit ? (hind ? -0.75 : 0.55) * sit : 0), 0, 0); leg.updateMatrix();
        add(legs[c][hind], m.multiplyMatrices(o.matrix, leg.matrix));
      });
    },
    end() { for (const b of [...bodies, ...legs.flat()]) { b.instanceMatrix.needsUpdate = true; b.visible = b.count > 0; } },
    dispose() { for (const b of [...bodies, ...legs.flat()]) { b.geometry.dispose(); b.dispose(); } mat.dispose(); root.removeFromParent(); },
  };
}

// The racing sled: ash wood runners turned up at the front, a basket with a
// canvas bed, a hoop to hold; the driver stands behind the basket. Pulled to +z, the
// driver's feet at z 0. In front lies the gangline to two pairs of dogs.
export const PAIRS = [2.75, 4.25], ASIDE = 0.42, STAND_Y = 0.17; // where the dogs run, metres ahead and aside; how high the driver stands
export function sledGeometry(trim = '#d42a34') {
  const ASH = '#d8a566', DARK = '#8a5a34', out = [], put = (g, c) => out.push([g, c]);
  const tube = (pts, r, n = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, 7);
  for (const s of [-1, 1]) {
    put(tube([[s * 0.27, 0.05, -0.55], [s * 0.27, 0.045, 0.3], [s * 0.26, 0.05, 1.25], [s * 0.2, 0.2, 1.68], [s * 0.1, 0.44, 1.78]], 0.028, 18), ASH); // a runner
    put(new THREE.BoxGeometry(0.1, 0.03, 0.42).translate(s * 0.27, 0.1, -0.12), '#33363c'); // its footboard
    for (const [z, y] of [[0.28, 0.5], [0.75, 0.42], [1.2, 0.34]]) put(limb([s * 0.27, 0.05, z], [s * 0.24, y, z - 0.02], 0.02, 0.018, 7), DARK);
    put(tube([[s * 0.23, 0.98, 0.1], [s * 0.245, 0.62, 0.24], [s * 0.24, 0.42, 0.8], [s * 0.2, 0.36, 1.3], [s * 0.1, 0.43, 1.74]], 0.019), ASH); // the rail
    put(limb([s * 0.27, 0.05, 0.12], [s * 0.23, 0.98, 0.1], 0.021, 0.019, 7), ASH);
  }
  put(tube([[-0.23, 0.96, 0.1], [-0.17, 1.08, 0.06], [0, 1.11, 0.05], [0.17, 1.08, 0.06], [0.23, 0.96, 0.1]], 0.022), DARK); // the hoop to hold
  put(tube([[-0.21, 0.2, 1.67], [-0.12, 0.36, 1.86], [0.12, 0.36, 1.86], [0.21, 0.2, 1.67]], 0.022), DARK); // the brush bow
  put(new THREE.BoxGeometry(0.46, 0.03, 1.06).translate(0, 0.2, 0.76), DARK);
  put(new THREE.BoxGeometry(0.44, 0.17, 0.92).translate(0, 0.3, 0.78), trim); put(new THREE.CapsuleGeometry(0.11, 0.24, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.7, 3.6).translate(0, 0.385, 0.78), '#f3ead9'); // the bag, a sheepskin on it
  put(new THREE.BoxGeometry(0.47, 0.03, 0.05).translate(0, 0.43, 0.5), '#e9b93a'); put(new THREE.BoxGeometry(0.47, 0.03, 0.05).translate(0, 0.43, 1.05), '#e9b93a');
  put(new THREE.BoxGeometry(0.42, 0.2, 0.015).translate(0, 0.78, 0.15), trim); // the number board's cloth
  // The lines: one down the middle, a tug to each harness.
  put(limb([0, 0.34, 1.86], [0, 0.42, PAIRS[1] - 0.7], 0.011, 0.011, 5), '#2f6fd6');
  for (const z of PAIRS) for (const s of [-1, 1]) { put(limb([0, 0.4, z - 0.95], [s * ASIDE, 0.74, z - 0.44], 0.009, 0.009, 5), '#2f6fd6'); put(limb([0, 0.44, z - 0.1], [s * (ASIDE - 0.14), 0.68, z + 0.24], 0.007, 0.007, 5), '#2f6fd6'); }
  return painted(out);
}
