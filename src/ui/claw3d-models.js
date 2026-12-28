// The claw machine's plushies as soft models (ui/claw3d-ui.js): each is one
// skinned mesh whose bones are the balls of core/claw-kinds.js, so it squashes
// where the claw presses. Bright cloth colours, glossy eyes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CLAW_KINDS } from '../core/claw-kinds.js';

const DARK = '#1d1626', WHITE = '#ffffff';
// One coloured bit. s: scale, t: turn; gloss: plastic instead of cloth.
const bit = (geo, color, [x, y, z], s = [1, 1, 1], t = [0, 0, 0], gloss = false) => {
  const g = geo.index ? geo : geo.toNonIndexed();
  g.scale(...s); g.rotateX(t[0]); g.rotateY(t[1]); g.rotateZ(t[2]); g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.userData = { gloss };
  return g;
};
let plain = false; // (fewer corners: homePlush)
const ball = (r, color, at, s, t, gloss) => bit(new THREE.SphereGeometry(r, ...(plain ? (r > 0.25 ? [16, 12] : [8, 6]) : r > 0.25 ? [30, 22] : [16, 12])), color, at, s, t, gloss);
const loop = (r, tube, arc, color, at, t, gloss) => bit(new THREE.TorusGeometry(r, tube, plain ? 5 : 8, plain ? 12 : 22, arc), color, at, [1, 1, 1], t, gloss);
const two = (f) => [-1, 1].flatMap(f);

// Eyes with a shine, blushing cheeks and a mouth, on a head at `y` whose front is at z.
const face = (y, z, { eye = 0.075, gap = 0.19, cheek = '#ff7f9c', mouth = 'smile' } = {}) => [
  ...two((s) => [
    ball(eye, DARK, [s * gap, y, z], [0.9, 1.15, 0.55], [0, s * 0.35, 0], true),
    ball(eye * 0.34, WHITE, [s * gap + 0.02, y + eye * 0.45, z + eye * 0.5], [1, 1, 0.5], [0, 0, 0], true),
    ball(0.075, cheek, [s * (gap + 0.13), y - 0.13, z - 0.05], [1.15, 0.7, 0.4], [0, s * 0.6, 0]),
  ]),
  mouth === 'sad' ? loop(0.05, 0.013, Math.PI, DARK, [0, y - 0.18, z + 0.03], [0, 0, 0])
    : mouth ? loop(0.05, 0.013, Math.PI, DARK, [0, y - 0.1, z + 0.045], [0, 0, Math.PI]) : null,
].filter(Boolean);
const sitting = (fur, belly, paw = fur) => [
  ball(0.46, fur, [0, 0.46, 0], [1, 1.02, 0.94]), ball(0.33, belly, [0, 0.45, 0.2], [1, 1.1, 0.78]),
  ball(0.51, fur, [0, 1.16, 0.03], [1.08, 0.95, 0.97]),
  ...two((s) => [
    ball(0.17, fur, [s * 0.45, 0.62, 0.14], [0.95, 1.45, 0.95], [0.3, 0, s * 0.6]),
    ball(0.21, fur, [s * 0.28, 0.2, 0.34], [0.95, 0.92, 1.25]), ball(0.13, paw, [s * 0.29, 0.21, 0.55], [1, 1, 0.45]),
  ]),
];
const muzzle = (color, nose = DARK) => [ball(0.2, color, [0, 1.06, 0.45], [1.15, 0.8, 0.62]), ball(0.052, nose, [0, 1.14, 0.575], [1.3, 0.85, 0.7], [0, 0, 0], true)];
const curls = (color, n, f) => Array.from({ length: n }, (_, i) => { const [at, r] = f(i, n); return ball(r, color, at); });

const LOOKS = {
  'plush-bear': () => [...sitting('#b8621f', '#ffd79a', '#ffd79a'), ...muzzle('#ffe6bd'), ...face(1.24, 0.47),
    ...two((s) => [ball(0.18, '#b8621f', [s * 0.38, 1.56, 0], [1, 1, 0.6]), ball(0.11, '#ffb45e', [s * 0.38, 1.56, 0.07], [1, 1, 0.5])]),
    ball(0.075, '#ff2350', [0, 0.77, 0.42]), ...two((s) => [ball(0.13, '#ff2350', [s * 0.15, 0.77, 0.4], [1.1, 0.75, 0.5], [0, 0, s * 0.35])])],
  'plush-tiger': () => [...sitting('#ff8a12', '#fff3dc', '#fff3dc'), ...muzzle('#fff6e6', '#ff4f78'), ...face(1.24, 0.47),
    ...two((s) => [ball(0.18, '#ff8a12', [s * 0.38, 1.56, 0], [1, 1, 0.6]), ball(0.1, '#fff3dc', [s * 0.38, 1.56, 0.07], [1, 1, 0.5]),
      ...[1.32, 1.16, 1.0].map((y, i) => ball(0.2, DARK, [s * (0.5 - Math.abs(y - 1.16) * 0.22), y, 0.02], [0.32, 0.17, 1.15 - i * 0.12])),
      ...[0.56, 0.36].map((y) => ball(0.2, DARK, [s * 0.36, y, -0.16], [0.55, 0.17, 1.1], [0, -s * 0.3, 0]))]),
    // (the king's mark on its forehead)
    ...[[1.5, 0.12], [1.42, 0.15], [1.34, 0.1]].map(([y, w]) => ball(w, DARK, [0, y, 0.36 + (1.5 - y) * 0.62], [1, 0.16, 0.5], [-0.8, 0, 0])),
    loop(0.3, 0.075, Math.PI * 1.1, '#ff8a12', [0.1, 0.32, -0.5], [0, Math.PI / 2, 0.3])],
  'plush-rabbit': () => [...sitting('#ff8fc4', '#ffffff', '#ffffff'), ...face(1.2, 0.48), ball(0.045, '#ff2f7a', [0, 1.12, 0.53], [1.25, 0.8, 0.7], [0, 0, 0], true),
    ...two((s) => [ball(0.15, '#ff8fc4', [s * 0.22, 1.86, -0.01], [0.95, 2.05, 0.62], [0, 0, -s * 0.1]), ball(0.085, '#ffffff', [s * 0.22, 1.86, 0.08], [0.95, 2.3, 0.35], [0, 0, -s * 0.1])]),
    ball(0.16, '#ffffff', [0, 0.35, -0.46]), loop(0.33, 0.05, Math.PI * 2, '#19c5ff', [0, 0.78, 0.03], [Math.PI / 2, 0, 0])],
  'plush-simurugi': () => [...sitting('#27d3a8', '#eafff6', '#0fae88'), ...face(1.14, 0.49, { mouth: 'sad', gap: 0.2 }),
    ...two((s) => [ball(0.17, '#0fae88', [s * 0.5, 1.22, 0], [0.7, 1.55, 0.6], [0, 0, s * 0.45]), ball(0.075, DARK, [s * 0.2, 1.3, 0.455], [1.25, 0.24, 0.35], [-0.2, 0, -s * 0.42])]),
    ...curls('#7df0d0', 5, (i) => [[(i - 2) * 0.13, 1.62 - Math.abs(i - 2) * 0.05, 0.1], 0.13])],
  'plush-mongle': () => [
    ball(0.52, '#ffffff', [0, 0.64, -0.04]), ...curls('#ffffff', 26, (i, n) => { const y = 1 - (2 * i + 1) / n, r = Math.sqrt(1 - y * y), a = i * 2.4; return [[Math.cos(a) * r * 0.46, 0.66 + y * 0.42, Math.sin(a) * r * 0.46 - 0.05], 0.2]; }),
    ball(0.33, '#ffcfa3', [0, 0.92, 0.36], [1.05, 0.95, 0.8]), ...face(0.95, 0.62, { eye: 0.06, gap: 0.14 }), ...curls('#ffffff', 5, (i) => [[(i - 2) * 0.13, 1.22 - Math.abs(i - 2) * 0.04, 0.42], 0.12]),
    ...two((s) => [ball(0.11, '#ffcfa3', [s * 0.4, 1.0, 0.32], [1.6, 0.65, 0.6], [0, 0, -s * 0.35]), ball(0.13, '#3d2b56', [s * 0.24, 0.12, 0.2], [1, 1.1, 1]), ball(0.13, '#3d2b56', [s * 0.24, 0.12, -0.28], [1, 1.1, 1])]),
    loop(0.3, 0.045, Math.PI * 2, '#2f7bff', [0, 0.68, 0.3], [0.9, 0, 0]), ball(0.075, '#ffd400', [0, 0.58, 0.62], [1, 1, 1], [0, 0, 0], true)],
  'plush-mandu': () => [
    ball(0.5, '#ffe9b8', [0, 0.4, 0], [1.55, 0.84, 1.08]), ball(0.4, '#ffe9b8', [0, 0.62, -0.02], [1.55, 0.62, 0.62]),
    ...Array.from({ length: 9 }, (_, i) => { const a = (i - 4) / 4; return ball(0.115, i % 2 ? '#ffd98a' : '#fff4d6', [a * 0.62, 0.92 - a * a * 0.34, -0.02], [0.75, 1.25, 1.1], [0, 0, -a * 0.75]); }),
    ...face(0.48, 0.5, { gap: 0.2, eye: 0.085 }), ...two((s) => [ball(0.12, '#ffe9b8', [s * 0.36, 0.06, 0.28], [1, 0.8, 1.2])]),
    ball(0.1, '#25c04b', [0.2, 0.98, 0.1], [1.5, 0.3, 0.7], [0.3, 0.4, 0.5]), ball(0.1, '#ff4a2a', [-0.06, 1.05, 0.08], [0.9, 0.4, 0.7], [0.3, 0, 0])],
  'plush-bungeo': () => [
    ball(0.45, '#d9801f', [-0.08, 0.62, 0], [1.5, 0.98, 0.78]), ball(0.28, '#d9801f', [0.52, 0.64, 0], [1.3, 0.8, 0.72]),
    ...two((s) => [ball(0.2, '#ffb347', [0.96, 0.64 + s * 0.23, 0], [1.05, 0.62, 0.5], [0, 0, s * 0.75]),
      ...[[-0.02, 0.78], [0.22, 0.78], [0.1, 0.6], [0.34, 0.6], [-0.02, 0.44], [0.22, 0.44]].map(([x, y]) => loop(0.1, 0.022, Math.PI, '#ffc266', [x, y, s * (0.335 - x * 0.1)], [0, 0, -Math.PI / 2])),
      ball(0.17, '#ffb347', [-0.06, 0.56, s * 0.36], [1, 0.6, 0.4], [0, 0, 0.5]),
      ball(0.085, WHITE, [-0.44, 0.74, s * 0.27], [1, 1, 0.5], [0, -s * 0.35, 0], true), ball(0.055, DARK, [-0.45, 0.74, s * 0.31], [1, 1, 0.5], [0, -s * 0.35, 0], true),
      ball(0.075, '#ff6f61', [-0.5, 0.56, s * 0.25], [1, 0.7, 0.4], [0, -s * 0.4, 0])]),
    ball(0.19, '#ffb347', [-0.05, 1.05, 0], [1.6, 0.7, 0.45]), loop(0.085, 0.04, Math.PI * 2, '#a9530d', [-0.74, 0.6, 0], [0, Math.PI / 2, 0]), ball(0.075, '#5b1f18', [-0.74, 0.6, 0], [0.5, 1, 1])],
  'plush-haechi': () => [...sitting('#ffc400', '#fff3c8', '#ff3b30'), ball(0.2, '#fff3c8', [0, 1.04, 0.44], [1.25, 0.8, 0.62]), ball(0.07, '#ff3b30', [0, 1.13, 0.56], [1.4, 0.85, 0.8], [0, 0, 0], true), ...face(1.27, 0.47, { gap: 0.2, eye: 0.085 }),
    ...curls('#0a5cff', 13, (i, n) => { const a = Math.PI * (-0.2 + (i * 1.4) / (n - 1)); return [[Math.cos(a) * 0.53, 1.16 + Math.sin(a) * 0.5, -0.1], 0.155]; }),
    ...curls('#19b3ff', 12, (i, n) => { const a = Math.PI * (-0.15 + (i * 1.3) / (n - 1)); return [[Math.cos(a) * 0.46, 1.16 + Math.sin(a) * 0.46, -0.3], 0.16]; }),
    ...two((s) => [ball(0.13, '#ffc400', [s * 0.34, 1.6, 0.1], [0.9, 1.1, 0.6]), ball(0.09, '#0a5cff', [s * 0.21, 1.43, 0.42], [1.3, 0.45, 0.5], [0, 0, s * 0.35])]),
    bit(new THREE.ConeGeometry(0.09, 0.3, 14), '#fff7da', [0, 1.75, 0.12], [1, 1, 1], [0.15, 0, 0], true),
    loop(0.33, 0.055, Math.PI * 2, '#ff2350', [0, 0.78, 0.03], [Math.PI / 2, 0, 0]), ball(0.11, '#ffe34d', [0, 0.7, 0.42], [1, 1, 1], [0, 0, 0], true),
    ...curls('#0a5cff', 3, (i) => [[(i - 1) * 0.13, 0.42 + (i % 2) * 0.12, -0.5], 0.15])],
};

// The weave: a fine bumpy cloth, drawn once.
function cloth() {
  const n = 128, c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 110 + Math.random() * 145; im.data.set([v, v, v, 255], i * 4); }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(7, 4);
  return t;
}

// One that stands in a home: a single light mesh, its shape shared by all of its kind.
const atHome = {};
let homeCloth = null;
export function homePlush(kind) {
  if (!atHome[kind]) { plain = true; try { const g = atHome[kind] = mergeGeometries(LOOKS[kind]()); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); } finally { plain = false; } }
  return new THREE.Mesh(atHome[kind], homeCloth ||= new THREE.MeshLambertMaterial({ vertexColors: true }));
}

// makePlushies(low) → { mesh(kind): a new soft plushie, pose(mesh, body), still(kind), dispose() }
export function makePlushies(low = false) {
  const weave = cloth();
  const Cloth = low ? THREE.MeshStandardMaterial : THREE.MeshPhysicalMaterial;
  const fabric = new Cloth({ vertexColors: true, roughness: 0.92, bumpMap: weave, bumpScale: 1.2, ...(low ? {} : { sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff') }) });
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.05 });
  const made = {};
  const geometry = (kind) => {
    if (made[kind]) return made[kind];
    const bits = LOOKS[kind](), join = (g) => mergeGeometries(bits.filter((b) => b.userData.gloss === g));
    const geo = mergeGeometries([join(false), join(true)], true), balls = CLAW_KINDS[kind].balls;
    const P = geo.attributes.position, idx = new Uint16Array(P.count * 4), w = new Float32Array(P.count * 4);
    for (let i = 0; i < P.count; i++) {
      const near = balls.map(([x, y, z, r], b) => [b, 1 / Math.max(0.03, Math.hypot(P.getX(i) - x, P.getY(i) - y, P.getZ(i) - z) - r * 0.55) ** 3]).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const sum = near.reduce((a, b) => a + b[1], 0);
      near.forEach(([b, v], k) => { idx[i * 4 + k] = b; w[i * 4 + k] = v / sum; });
    }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
    return (made[kind] = geo);
  };
  return {
    mesh(kind) {
      const m = new THREE.SkinnedMesh(geometry(kind), [fabric, gloss]);
      const bones = CLAW_KINDS[kind].balls.map(([x, y, z]) => { const b = new THREE.Bone(); b.position.set(x, y, z); b.matrixAutoUpdate = false; b.matrixWorldAutoUpdate = false; return b; });
      const inv = CLAW_KINDS[kind].balls.map(([x, y, z]) => new THREE.Matrix4().makeTranslation(-x, -y, -z));
      m.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
      m.bindMode = THREE.DetachedBindMode;
      m.frustumCulled = false;
      m.castShadow = m.receiveShadow = true;
      m.userData.kind = kind;
      return m;
    },
    // Put its bones where the physics has the balls.
    pose(m, body, size = 1) {
      const q = Q.set(...body.q), p = body.p;
      m.skeleton.bones.forEach((b, i) => b.matrixWorld.compose(V.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), q, S.setScalar(size)));
    },
    // A plain one that keeps its shape (the prize shown off, the pictures on the shelf).
    still(kind) { return new THREE.Mesh(geometry(kind), [fabric, gloss]); },
    dispose() { Object.values(made).forEach((g) => g.dispose()); fabric.dispose(); gloss.dispose(); weave.dispose(); },
  };
}
const Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
