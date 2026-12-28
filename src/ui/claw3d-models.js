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
const ball = (r, color, at, s, t, gloss) => bit(new THREE.SphereGeometry(r, ...(plain ? (r > 0.25 ? [16, 12] : [8, 6]) : r > 0.25 ? [30, 22] : r > 0.06 ? [16, 12] : [10, 8])), color, at, s, t, gloss);
const bitColor = (g, color) => { const c = new THREE.Color(color), a = g.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); return g; };
const loop = (r, tube, arc, color, at, t, gloss) => bit(new THREE.TorusGeometry(r, tube, plain ? 5 : 8, plain ? 12 : 22, arc), color, at, [1, 1, 1], t, gloss);
const two = (f) => [-1, 1].flatMap(f);
// A rounded triangle standing up (a rice ball); w: cut to this half width, top: and below this height.
const riceBall = (r, deep, color, at, w = 9, top = 9) => {
  const g = new THREE.SphereGeometry(1, plain ? 18 : 48, plain ? 12 : 32), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), l = Math.hypot(x, y) || 1;
    const k = [-Math.PI / 2, Math.PI / 6, (Math.PI * 5) / 6].reduce((a, t) => a + Math.max(0, (x * Math.cos(t) + y * Math.sin(t)) / l) ** 6, 0) ** (-1 / 6);
    const s = r * k * l ** 0.75 / l;
    P.setXYZ(i, Math.max(-w, Math.min(w, x * s)), Math.min(top, y * s), Math.sign(z) * deep * Math.abs(z) ** 0.55);
  }
  g.computeVertexNormals();
  return bit(g, color, at);
};
const turned = (points, color, at, gloss) => bit(new THREE.LatheGeometry(points.map((p) => new THREE.Vector2(...p)), plain ? 14 : 36), color, at, [1, 1, 1], [0, 0, 0], gloss);
const stick = (r, len, color, at, t) => bit(new THREE.CapsuleGeometry(r, len, plain ? 2 : 6, plain ? 8 : 16), color, at, [1, 1, 1], t);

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
  'plush-penguin': () => [ball(0.5, '#23407c', [0, 0.52, -0.02], [1, 1.1, 0.96]), ball(0.42, '#ffffff', [0, 0.46, 0.14], [0.98, 1.1, 0.9]), ball(0.48, '#23407c', [0, 1.14, 0.02], [1.06, 0.95, 0.98]),
    ...two((s) => [ball(0.25, '#ffffff', [s * 0.17, 1.12, 0.29], [0.95, 1.15, 0.8]), ball(0.26, '#23407c', [s * 0.5, 0.6, 0.02], [0.34, 1.25, 0.75], [0.1, 0, s * 0.5]), ball(0.15, '#ffab1a', [s * 0.21, 0.06, 0.28], [1.15, 0.5, 1.5])]),
    ...face(1.17, 0.47, { mouth: null }), ball(0.09, '#ffab1a', [0, 1.07, 0.55], [1.3, 0.65, 1.2], [0, 0, 0], true),
    // (a knitted hat and scarf)
    ball(0.47, '#ff3b4e', [0, 1.36, 0], [1.02, 0.66, 0.98]), loop(0.43, 0.08, Math.PI * 2, '#ffffff', [0, 1.37, 0.01], [Math.PI / 2, 0, 0]), ball(0.12, '#ffffff', [0, 1.71, 0]),
    loop(0.36, 0.085, Math.PI * 2, '#ff3b4e', [0, 0.82, 0.04], [Math.PI / 2, 0, 0]), ball(0.13, '#ff3b4e', [0.2, 0.62, 0.47], [0.75, 1.5, 0.4], [0, 0, 0.15])],
  'plush-panda': () => [...sitting('#ffffff', '#ffffff', '#ff9db5').map((g, i) => (i === 3 || i === 4 || i === 6 || i === 7 ? bitColor(g, '#2a2733') : g)), ball(0.17, '#ffffff', [0, 1.05, 0.45], [1.15, 0.8, 0.62]), ball(0.05, DARK, [0, 1.13, 0.56], [1.3, 0.85, 0.7], [0, 0, 0], true),
    ...two((s) => [ball(0.19, '#2a2733', [s * 0.38, 1.56, -0.02], [1, 1, 0.65]), ball(0.15, '#2a2733', [s * 0.215, 1.22, 0.415], [0.85, 1.15, 0.5], [0, s * 0.35, s * 0.5]),
      ball(0.075, DARK, [s * 0.2, 1.24, 0.485], [0.9, 1.1, 0.5], [0, s * 0.35, 0], true), ball(0.03, WHITE, [s * 0.2 + 0.02, 1.275, 0.525], [1, 1, 0.5], [0, 0, 0], true), ball(0.075, '#ff7f9c', [s * 0.36, 1.07, 0.41], [1.15, 0.7, 0.4], [0, s * 0.6, 0])]),
    loop(0.05, 0.013, Math.PI, DARK, [0, 1.08, 0.565], [0, 0, Math.PI]),
    // (bamboo in its paw)
    stick(0.045, 0.55, '#39b54a', [0.42, 0.72, 0.4], [0.15, 0, -0.3]), ...[0.5, 0.75].map((y) => ball(0.055, '#8ee07a', [0.42 + (y - 0.72) * 0.3, y, 0.4], [1.1, 0.35, 1.1])), ...[[0.6, 1.05, -0.9], [0.42, 1.1, 0.5]].map(([x, y, a]) => ball(0.12, '#39b54a', [x, y, 0.45], [0.4, 1.2, 0.2], [0, 0, a]))],
  'plush-hamster': () => [ball(0.55, '#ffb765', [0, 0.52, 0], [1.02, 0.96, 0.96]), ball(0.42, '#fffaf0', [0, 0.38, 0.18], [1.02, 0.92, 0.9]), ball(0.5, '#ffb765', [0, 0.98, 0.04], [1.1, 0.84, 0.98]), ...two((s) => [ball(0.25, '#fffaf0', [s * 0.29, 0.86, 0.3], [1.05, 0.9, 0.78]),
      ball(0.13, '#ffb765', [s * 0.38, 1.36, 0], [1, 1, 0.55]), ball(0.08, '#ff9db5', [s * 0.38, 1.36, 0.06], [1, 1, 0.5]), ball(0.11, '#ffd9c4', [s * 0.15, 0.56, 0.52], [1, 0.8, 0.9]), ball(0.13, '#ffd9c4', [s * 0.25, 0.06, 0.32], [1, 0.6, 1.4])]),
    ...face(1.04, 0.51, { gap: 0.21, eye: 0.08 }), ball(0.04, '#ff6f91', [0, 0.97, 0.545], [1.2, 0.85, 0.7], [0, 0, 0], true), ball(0.2, '#e08a35', [0, 1.33, 0.16], [0.42, 0.5, 1.1]),
    // (a sunflower seed)
    ball(0.13, '#3d3340', [0, 0.6, 0.62], [0.72, 1.25, 0.5], [0, 0, 0], true), ...two((s) => [ball(0.1, '#f4ead6', [s * 0.04, 0.6, 0.665], [0.14, 1.2, 0.35])])],
  // ---- our own: characters of Modu Seoul (core/tee-prints.js, core/escape-seongsu.js) ----
  'plush-tteokkochi': () => [stick(0.035, 1.75, '#c99a5b', [0, 0.95, 0], [0, 0, 0]),
    ...[['#a6e06e', 0.33], ['#ffffff', 0.86], ['#ff9fc0', 1.39]].flatMap(([c, y], i) => [stick(0.235, 0.42, c, [0, y, 0], [0, 0, Math.PI / 2]), ...face(y + 0.045, 0.21, { gap: 0.15, eye: 0.055, mouth: i === 1 ? 'sad' : 'smile' }).map((g) => g)])],
  'plush-bori': () => [...sitting('#ffe7c2', '#fffaf0', '#ff8fb8'), ...muzzle('#ffffff', '#3b2620'), ...face(1.24, 0.48, { cheek: '#ff8fb8' }),
    ...two((s) => [ball(0.21, '#f5bd84', [s * 0.5, 1.2, 0.02], [0.62, 1.55, 0.85], [0, 0, s * 0.32]), ball(0.13, '#ff8fb8', [s * 0.535, 1.13, 0.1], [0.6, 1.5, 0.75], [0, 0, s * 0.32])]),
    ball(0.17, '#f5bd84', [0.2, 1.4, 0.33], [1, 0.95, 0.6], [0, 0.4, 0]), ball(0.05, DARK, [0.19, 1.24, 0.5], [0.9, 1.15, 0.5], [0, 0.35, 0], true),
    loop(0.35, 0.075, Math.PI * 2, '#f0304a', [0, 0.8, 0.03], [Math.PI / 2, 0, 0]), ball(0.13, '#f0304a', [-0.2, 0.62, 0.44], [0.75, 1.35, 0.4], [0, 0, -0.2]),
    // (its bone tag)
    stick(0.04, 0.12, '#ffc61a', [0.03, 0.66, 0.5], [0, 0, Math.PI / 2]), ...two((s) => [ball(0.05, '#ffc61a', [0.03 + s * 0.09, 0.69, 0.5], [1, 1, 0.8], [0, 0, 0], true), ball(0.05, '#ffc61a', [0.03 + s * 0.09, 0.63, 0.5], [1, 1, 0.8], [0, 0, 0], true)]),
    ball(0.13, '#ffe7c2', [0, 0.42, -0.5], [0.8, 1.5, 0.8], [-0.5, 0, 0])],
  // ---- Seoul snacks ----
  // (strawberries on a stick, glazed)
  'plush-tanghulu': () => [stick(0.035, 1.75, '#e9c48a', [0, 0.98, 0], [0, 0, 0]),
    ...[[0.36, 0.33], [0.88, 0.37], [1.42, 0.31]].flatMap(([y, r], i) => [bit(new THREE.SphereGeometry(r, plain ? 14 : 30, plain ? 10 : 22), ['#ff1f3d', '#ff3350', '#ff1f3d'][i], [0, y, 0], [1.06, 1, 1.02], [0, 0, 0], true),
      ...Array.from({ length: 14 }, (_, j) => { const v = 0.8 - (j / 13) * 1.6, q = Math.sqrt(1 - v * v), a = j * 2.4 + i; return i === 1 && Math.sin(a) * q > 0.45 ? null : ball(0.02, '#ffe08a', [Math.cos(a) * q * r * 1.06, y + v * r, Math.sin(a) * q * r * 1.02], [0.8, 1.4, 0.8]); }).filter(Boolean),
      ...Array.from({ length: 6 }, (_, j) => { const a = (j / 6) * Math.PI * 2; return ball(0.1, '#35c24f', [Math.cos(a) * r * 0.42, y + r * 0.92, Math.sin(a) * r * 0.42], [1.4, 0.28, 0.6], [0, -a, 0]); })]),
    ...face(0.9, 0.365, { gap: 0.15, eye: 0.065 }), ...two((s) => [ball(0.09, '#ffffff', [-0.12 * s - 0.05, 1.5 - (s + 1) * 0.52, 0.27], [1, 0.5, 0.3], [0, 0, 0.5], true)].slice(0, s < 0 ? 1 : 0))],
  'plush-samgak': () => [riceBall(0.44, 0.36, '#ffffff', [0, 0.56, 0]), riceBall(0.455, 0.385, '#17302a', [0, 0.56, 0], 0.27, -0.1),
    ...face(0.7, 0.35, { gap: 0.2, eye: 0.08 }), ...two((s) => [ball(0.12, '#ffffff', [s * 0.62, 0.42, 0.1], [0.8, 1.2, 0.8], [0, 0, s * 0.6]), ball(0.13, '#ffffff', [s * 0.26, 0.09, 0.16], [1, 0.75, 1.3])]),
    ball(0.13, '#ff7a45', [0, 1.36, 0], [1.2, 0.6, 1]), ball(0.05, '#ffd23f', [0.05, 1.43, 0.05])],
  'plush-tteok': () => [turned([[0, 0.02], [0.38, 0.02], [0.43, 0.08], [0.6, 0.98], [0.64, 1.02], [0.6, 1.06], [0.5, 1.0], [0, 0.96]], '#ffffff', [0, 0, 0]),
    turned([[0.445, 0.1], [0.475, 0.24], [0.48, 0.24]], '#ff2f2f', [0, 0, 0]), turned([[0.565, 0.72], [0.605, 0.93], [0.61, 0.93]], '#ff2f2f', [0, 0, 0]),
    ball(0.54, '#e8320c', [0, 0.98, 0], [1, 0.34, 1], [0, 0, 0], true),
    ...[[-0.24, 1.2, 0.16, 0.5, 0.5], [0.02, 1.26, 0.2, 0.3, -0.5], [0.27, 1.18, 0.12, 0.6, -0.9], [-0.1, 1.24, -0.14, -0.4, 0.9], [0.2, 1.26, -0.16, -0.5, -0.2]].map(([x, y, z, a, b], i) => stick(0.105, 0.24, i % 2 ? '#ff5a26' : '#ff7440', [x, y, z], [a, 0, b])),
    ball(0.2, '#ffd98a', [-0.34, 1.26, -0.08], [1, 1.15, 0.28], [0.2, 0.5, 0.4]), ...[[0.1, 1.38, 0.1], [-0.08, 1.36, 0.02], [0.24, 1.35, 0]].map((at) => ball(0.045, '#2fc24a', at, [1.3, 0.6, 1])),
    ...face(0.52, 0.52, { gap: 0.18, eye: 0.075 }), ...two((s) => [ball(0.12, '#ffffff', [s * 0.24, 0.06, 0.32], [1, 0.75, 1.2])])],
  // ---- the neighbours you meet on the street ----
  'plush-kkachi': () => [ball(0.46, '#1b2036', [0, 0.54, 0], [1, 1.02, 1.02]), ball(0.41, '#ffffff', [0, 0.42, 0.1], [1.02, 0.95, 0.96]), ball(0.44, '#1b2036', [0, 1.08, 0.08], [1.05, 0.92, 1]),
    ...two((s) => [ball(0.32, '#2b55ff', [s * 0.46, 0.5, -0.16], [0.32, 0.8, 1.25], [0.45, 0, s * 0.12]), ball(0.22, '#ffffff', [s * 0.45, 0.74, 0.02], [0.45, 0.9, 1.1], [0.3, 0, s * 0.2]), ball(0.11, '#4a5070', [s * 0.17, 0.05, 0.24], [1.1, 0.5, 1.6])]),
    // (the long tail, cocked up)
    ball(0.26, '#2b55ff', [0, 0.72, -0.9], [0.62, 0.26, 2.3], [-0.45, 0, 0]), ...two((s) => [ball(0.22, '#1b2036', [s * 0.11, 0.62, -0.74], [0.6, 0.25, 1.9], [-0.45, 0, s * 0.2])]),
    // (a twig for its nest)
    stick(0.032, 0.62, '#9a5b2a', [0, 0.965, 0.8], [0, 0, Math.PI / 2 - 0.12]), stick(0.022, 0.13, '#9a5b2a', [-0.2, 1.03, 0.8], [0, 0, 0.6]), ball(0.1, '#4fc53d', [0.36, 1.07, 0.8], [0.6, 1.1, 0.25], [0, 0, -0.6]), ball(0.075, '#4fc53d', [-0.26, 1.13, 0.8], [0.6, 1.1, 0.25], [0, 0, 0.5]),
    bit(new THREE.ConeGeometry(0.1, 0.44, 14), '#525a7c', [0, 1.02, 0.68], [1, 1, 1], [Math.PI / 2, 0, 0], true),
    ...two((s) => [ball(0.092, '#ffffff', [s * 0.21, 1.15, 0.445], [0.95, 1.12, 0.5], [0, s * 0.4, 0])]), ...face(1.15, 0.485, { gap: 0.21, eye: 0.07, mouth: null })],
  'plush-bidulgi': () => [ball(0.52, '#8f9bb3', [0, 0.52, -0.02], [1.04, 0.98, 1.08]), ball(0.4, '#c9d1e0', [0, 0.42, 0.16], [1.02, 0.95, 0.95]), ball(0.4, '#1fae8a', [0, 0.86, 0.06], [1, 0.55, 0.98]), ball(0.39, '#9a5fd0', [0, 0.76, 0.08], [1.04, 0.42, 1.02]), ball(0.41, '#7683a0', [0, 1.14, 0.08], [1.05, 0.95, 0.98]),
    ...two((s) => [ball(0.32, '#76829c', [s * 0.47, 0.56, -0.1], [0.34, 0.95, 1.15], [0.3, 0, s * 0.15]), ...[0, 1].map((i) => ball(0.24, '#3f4860', [s * (0.55 - i * 0.02), 0.5 - i * 0.13, -0.22 - i * 0.05], [0.2, 0.2, 1.05], [0.3, 0, 0])), ball(0.12, '#ff6a4d', [s * 0.18, 0.05, 0.26], [1.1, 0.5, 1.6])]),
    ball(0.22, '#5b6681', [0, 0.5, -0.56], [0.9, 0.35, 1.5], [0.3, 0, 0]), ball(0.075, '#ffffff', [0, 1.12, 0.5], [1.3, 0.8, 0.9]), bit(new THREE.ConeGeometry(0.07, 0.2, 12), '#3b3350', [0, 1.05, 0.56], [1, 1, 1], [Math.PI / 2 + 0.25, 0, 0], true),
    ...two((s) => [ball(0.1, '#ff8a3c', [s * 0.21, 1.2, 0.41], [1, 1.1, 0.5], [0, s * 0.4, 0], true)]), ...face(1.2, 0.46, { gap: 0.21, eye: 0.062, mouth: null }),
    // (the prawn cracker it was after)
    stick(0.05, 0.3, '#ffb35c', [0.02, 0.98, 0.68], [0, 0, Math.PI / 2 - 0.15])],
  'plush-nyang': () => [...sitting('#ffffff', '#ffffff', '#ff9db5'), ...face(1.22, 0.48, { cheek: '#ffb3c4' }), ball(0.045, '#ff5f86', [0, 1.13, 0.535], [1.3, 0.8, 0.7], [0, 0, 0], true),
    ...two((s) => [bit(new THREE.ConeGeometry(0.19, 0.34, 18), s < 0 ? '#ff9a2e' : '#2b2735', [s * 0.32, 1.62, 0.02], [1, 1, 0.6], [0, 0, -s * 0.28]), bit(new THREE.ConeGeometry(0.11, 0.22, 14), '#ffa9bd', [s * 0.315, 1.6, 0.085], [1, 1, 0.5], [0, 0, -s * 0.28]),
      ...[0, 1].map((i) => stick(0.009, 0.2, '#8d8798', [s * 0.47, 1.1 - i * 0.07, 0.38], [0, s * 0.5, Math.PI / 2 - s * (0.12 - i * 0.24)]))]),
    ball(0.3, '#ff9a2e', [-0.27, 1.4, 0.16], [1, 0.72, 0.98], [0, 0, 0.5]), ball(0.29, '#2b2735', [0.29, 1.38, 0.14], [0.95, 0.72, 1], [0, 0, -0.5]), ball(0.3, '#ff9a2e', [0.24, 0.56, -0.2], [1, 1, 0.9]), ball(0.26, '#2b2735', [-0.25, 0.4, -0.24], [1, 1, 0.9]),
    loop(0.3, 0.075, Math.PI * 1.1, '#2b2735', [0.1, 0.32, -0.5], [0, Math.PI / 2, 0.3]), loop(0.33, 0.045, Math.PI * 2, '#ff2350', [0, 0.78, 0.03], [Math.PI / 2, 0, 0]), ball(0.085, '#ffd400', [0, 0.71, 0.4], [1, 1, 1], [0, 0, 0], true)],
  'plush-daram': () => [...sitting('#c4682a', '#ffe9c9', '#ffd29a'), ...face(1.22, 0.48), ball(0.045, DARK, [0, 1.14, 0.53], [1.3, 0.8, 0.7], [0, 0, 0], true),
    ...two((s) => [ball(0.14, '#c4682a', [s * 0.36, 1.58, 0], [0.9, 1.15, 0.6]), ball(0.08, '#ffd29a', [s * 0.36, 1.58, 0.065], [0.9, 1.15, 0.5]), ball(0.19, '#ffe9c9', [s * 0.22, 1.04, 0.4], [1.05, 0.85, 0.6]), ball(0.2, '#ffe9c9', [s * 0.22, 1.36, 0.37], [0.95, 0.28, 0.5], [-0.5, 0, s * 0.3]), ball(0.3, '#4a230f', [s * 0.15, 0.7, -0.24], [0.16, 1, 0.75])]),
    ball(0.2, '#4a230f', [0, 1.46, 0.31], [0.3, 0.8, 0.5], [-0.7, 0, 0]),
    ...curls('#a9521c', 7, (i) => [[0, 0.3 + i * 0.17, -0.56 - Math.sin((i / 6) * Math.PI) * 0.2 + (i > 4 ? (i - 4) * 0.05 : 0)], 0.2 + Math.sin((i / 6) * Math.PI) * 0.09]), ball(0.22, '#4a230f', [0, 0.95, -0.92], [0.4, 2.1, 0.55]),
    // (an acorn from Namsan)
    ball(0.14, '#e8a04a', [0, 0.52, 0.56], [0.95, 1.2, 0.95], [0, 0, 0], true), ball(0.15, '#7a4318', [0, 0.63, 0.56], [1.05, 0.6, 1.05]), ...two((s) => [ball(0.12, '#c4682a', [s * 0.17, 0.56, 0.5], [1, 0.8, 0.9])])],
  'plush-neoguri': () => [...sitting('#a08a76', '#f1e2cf', '#4a3a33').map((g, i) => (i === 3 || i === 4 || i === 6 || i === 7 ? bitColor(g, '#4a3a33') : g)), ...muzzle('#fff4e4'), ...face(1.25, 0.49),
    ...two((s) => [ball(0.21, '#4a3a33', [s * 0.27, 1.2, 0.33], [1.15, 0.72, 0.72], [0, s * 0.45, -s * 0.45]), ball(0.17, '#fff4e4', [s * 0.27, 1.41, 0.31], [1.15, 0.38, 0.62], [-0.3, 0, -s * 0.25]), ball(0.17, '#4a3a33', [s * 0.38, 1.55, 0], [1, 1, 0.6]), ball(0.1, '#f1e2cf', [s * 0.38, 1.55, 0.07], [1, 1, 0.5]), ball(0.2, '#fff4e4', [s * 0.44, 1.02, 0.18], [0.8, 0.9, 0.9])]),
    ball(0.25, '#a08a76', [0, 0.3, -0.62], [1, 0.95, 1.5], [0.4, 0, 0]), ball(0.2, '#4a3a33', [0, 0.46, -0.95], [1, 1, 1.15], [0.4, 0, 0]),
    // (a leaf on its head, for its tricks)
    ball(0.17, '#4fc53d', [0.04, 1.68, 0.1], [1.1, 0.16, 0.8], [0.25, 0.4, 0.12]), stick(0.015, 0.1, '#2c8f2a', [0.24, 1.7, 0.02], [0, 0, 1.1])],
  // ---- legends ----
  'plush-dukkeobi': () => [ball(0.58, '#7fb52c', [0, 0.46, -0.04], [1.14, 0.8, 1]), ball(0.46, '#fff0b8', [0, 0.38, 0.17], [1.1, 0.78, 0.92]), ball(0.5, '#7fb52c', [0, 0.84, 0.08], [1.2, 0.66, 0.92]),
    ...two((s) => [ball(0.17, '#7fb52c', [s * 0.3, 1.13, 0.16]), ball(0.13, '#ffffff', [s * 0.31, 1.15, 0.24], [1, 1, 0.75], [0, s * 0.2, 0], true), ball(0.085, DARK, [s * 0.305, 1.15, 0.31], [1, 1.1, 0.6], [0, s * 0.2, 0], true), ball(0.03, WHITE, [s * 0.305 + 0.025, 1.185, 0.365], [1, 1, 0.5], [0, 0, 0], true), ball(0.085, '#ff8a6b', [s * 0.42, 0.84, 0.41], [1.15, 0.7, 0.4], [0, s * 0.6, 0]),
      ball(0.24, '#6a9c1e', [s * 0.52, 0.26, -0.06], [0.75, 0.95, 1.25]), ball(0.14, '#a7d455', [s * 0.44, 0.06, 0.36], [1.3, 0.5, 1.2]), ...[[0.2, 1.08, -0.24, 0.07], [0.44, 0.86, -0.22, 0.08], [0.3, 0.72, -0.46, 0.09], [0.52, 0.6, -0.24, 0.07]].map(([x, y, z, r]) => ball(r, '#a7d455', [s * x, y, z]))]),
    loop(0.2, 0.016, Math.PI, DARK, [0, 0.86, 0.515], [0.1, 0, Math.PI]), ...two((s) => [ball(0.02, '#3f6410', [s * 0.05, 0.96, 0.53])]),
    // (a gold coin for luck)
    bit(new THREE.CylinderGeometry(0.17, 0.17, 0.06, plain ? 14 : 28), '#ffc61a', [0, 0.36, 0.62], [1, 1, 1], [Math.PI / 2 - 0.1, 0, 0], true), bit(new THREE.BoxGeometry(0.09, 0.09, 0.075), '#b97a00', [0, 0.36, 0.625], [1, 1, 1], [-0.1, 0, 0])],
  'plush-dokkaebi': () => [...sitting('#4a7dff', '#cfe0ff', '#ffd23f'), ...face(1.2, 0.48, { gap: 0.2, eye: 0.085, cheek: '#ff7f9c' }), ball(0.075, '#3563e0', [0, 1.1, 0.52], [1.2, 0.85, 0.8]), ...two((s) => [bit(new THREE.ConeGeometry(0.028, 0.075, 8), '#ffffff', [s * 0.07, 0.995, 0.5], [1, 1, 1], [Math.PI, 0, 0], true), ball(0.09, '#26345e', [s * 0.21, 1.36, 0.42], [1.3, 0.38, 0.5], [0, 0, s * 0.3]), ball(0.13, '#4a7dff', [s * 0.53, 1.18, 0], [0.75, 1.1, 0.6])]),
    ...curls('#26345e', 9, (i, n) => { const a = Math.PI * (0.02 + (i * 0.96) / (n - 1)); return [[Math.cos(a) * 0.45, 1.24 + Math.sin(a) * 0.3, -0.08], 0.16]; }),
    // (the hat that hides it, and its club)
    turned([[0, 0.3], [0.2, 0.3], [0.24, 0.27], [0.28, 0.02], [0.3, 0], [0, 0]], '#2a2340', [0, 1.55, 0]), loop(0.285, 0.035, Math.PI * 2, '#ffd23f', [0, 1.57, 0], [Math.PI / 2, 0, 0]),
    turned([[0, 0], [0.05, 0], [0.055, 0.3], [0.14, 0.55], [0.17, 0.75], [0.12, 0.86], [0, 0.88]], '#c98238', [0.56, 0.42, 0.34]), ...[[0.13, 0.62, 0.1], [-0.05, 0.6, 0.15], [0.04, 0.78, 0.15], [0.15, 0.78, 0], [-0.13, 0.74, 0.08]].map(([x, y, z]) => ball(0.04, '#ffe08a', [0.56 + x, 0.42 + y, 0.34 + z], [1, 1, 1], [0, 0, 0], true)), ball(0.12, '#4a7dff', [0.53, 0.55, 0.36])],
  'plush-gumiho': () => [...sitting('#fff6fb', '#ffffff', '#ff8fc4'), ball(0.2, '#ffffff', [0, 1.05, 0.44], [1.1, 0.75, 0.75]), ball(0.05, DARK, [0, 1.12, 0.6], [1.3, 0.85, 0.7], [0, 0, 0], true), ...face(1.25, 0.47, { cheek: '#ff6fa8' }),
    ...two((s) => [bit(new THREE.ConeGeometry(0.2, 0.46, 18), '#fff6fb', [s * 0.33, 1.68, 0], [1, 1, 0.6], [0, 0, -s * 0.25]), bit(new THREE.ConeGeometry(0.12, 0.32, 14), '#ff5fa2', [s * 0.325, 1.66, 0.075], [1, 1, 0.5], [0, 0, -s * 0.25]), ball(0.06, '#e0224f', [s * 0.27, 1.38, 0.4], [1.4, 0.35, 0.5], [0, 0, s * 0.5])]),
    ball(0.06, '#e0224f', [0, 1.45, 0.42], [0.7, 1.3, 0.5]),
    ...Array.from({ length: 9 }, (_, i) => { const a = ((i - 4) / 4) * 1.5, r = 0.86, d = -0.46 - (i % 2) * 0.13; return [ball(0.2, '#ffe3f0', [Math.sin(a) * r * 0.6, 0.62 + Math.cos(a) * r * 0.62, d], [0.85, 2.1, 0.7], [0, 0, -a]), ball(0.16, '#ff3f96', [Math.sin(a) * r * 1.02, 0.62 + Math.cos(a) * r * 1.04, d], [0.85, 1.35, 0.75], [0, 0, -a])]; }).flat(),
    // (its fox bead)
    ball(0.11, '#8a4dff', [0, 0.72, 0.46], [1, 1, 1], [0, 0, 0], true)],
  'plush-yong': () => [...sitting('#12a65a', '#ffe58a', '#ffc21a'), ball(0.24, '#4fd08a', [0, 1.04, 0.43], [1.2, 0.72, 0.8]), ...two((s) => [ball(0.03, '#0a5c33', [s * 0.09, 1.12, 0.6]), stick(0.018, 0.34, '#ffc21a', [s * 0.4, 1.02, 0.52], [0, s * 0.3, Math.PI / 2 + s * 0.35]),
      ball(0.12, '#12a65a', [s * 0.21, 1.36, 0.36], [1.1, 1, 0.8]), stick(0.05, 0.3, '#ffd34d', [s * 0.24, 1.76, -0.02], [-0.2, 0, -s * 0.3]), stick(0.04, 0.12, '#ffd34d', [s * 0.37, 1.8, -0.02], [0, 0, -s * 1.0]), ball(0.15, '#4fd08a', [s * 0.55, 1.2, -0.02], [1.2, 0.55, 0.5], [0, 0, s * 0.4])]),
    ...face(1.3, 0.485, { gap: 0.2, eye: 0.08, cheek: '#ff8a5c' }),
    ...curls('#ff5a1f', 11, (i, n) => { const t = i / (n - 1), a = -0.35 + t * 2.4; return [[0, 1.16 + Math.cos(a) * 0.55, -Math.sin(a) * 0.55 + 0.02], 0.15 - t * 0.03]; }), ...curls('#ff5a1f', 4, (i) => [[0, 0.72 - i * 0.15, -0.46], 0.1]),
    ...[0.4, 0.28, 0.16].map((y) => loop(0.2, 0.014, Math.PI * 0.8, '#e8a81a', [0, y + 0.22, 0.44], [0.1, 0, Math.PI + 0.3])),
    loop(0.34, 0.1, Math.PI * 1.1, '#12a65a', [0.05, 0.34, -0.5], [0, Math.PI / 2, 0.3]), ball(0.14, '#ff5a1f', [0.05, 0.62, -0.86]),
    // (its magic pearl)
    ball(0.15, '#dff6ff', [0, 0.56, 0.56], [1, 1, 1], [0, 0, 0], true), ...two((s) => [ball(0.11, '#12a65a', [s * 0.18, 0.55, 0.5], [1, 0.9, 0.9])])],
};

// All in gold (the gift for a finished shelf of the plushie book): light and dark stay, so its face still reads.
function gilded(geo) {
  const g = geo.clone(), a = g.attributes.color;
  for (let i = 0; i < a.count; i++) { const l = 0.3 + 0.7 * Math.sqrt(0.3 * a.getX(i) + 0.6 * a.getY(i) + 0.1 * a.getZ(i)); a.setXYZ(i, l, l * 0.56, l * 0.03); }
  return g;
}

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
  let gilt = null;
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
    gold(kind) { return new THREE.Mesh(made['gold ' + kind] ||= gilded(geometry(kind)), [gilt ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, emissive: '#5a3000', emissiveIntensity: 0.5 }), gloss]); },
    dispose() { gilt?.dispose(); Object.values(made).forEach((g) => g.dispose()); fabric.dispose(); gloss.dispose(); weave.dispose(); },
  };
}
const Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
