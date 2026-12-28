// The racehorses by Seoul Forest's main gate: six dark bronze horses with
// their jockeys, running in a line over a strip of grass toward the gate,
// after Yozi's photos (2026-12-28). One mesh for all six. The number of
// horses, the riders and the two lanes are the real group's; the legs of each
// horse are ours. Comes with the room (core/seoul-forest-room.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const UP = new THREE.Vector3(), SIDE = new THREE.Vector3(), ALONG = new THREE.Vector3();
// A smooth tube along points [forward, up, side, half height, half width].
function tube(pts, n = 6) {
  const pos = [], idx = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    ALONG.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    UP.crossVectors(SIDE.set(0, 0, 1), ALONG).normalize();
    SIDE.crossVectors(ALONG, UP).normalize();
    for (let k = 0; k < n; k++) {
      const q = (k / n) * Math.PI * 2, u = Math.cos(q) * p[3], s = Math.sin(q) * (p[4] ?? p[3]);
      pos.push(p[0] + UP.x * u + SIDE.x * s, p[1] + UP.y * u + SIDE.y * s, p[2] + UP.z * u + SIDE.z * s);
    }
  });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const a = i * n + k, b = i * n + (k + 1) % n; idx.push(a, b, a + n, b, b + n, a + n); }
  for (const [r, flip] of [[0, false], [(pts.length - 1) * n, true]]) for (let k = 1; k < n - 1; k++) idx.push(r, ...(flip ? [r + k, r + k + 1] : [r + k + 1, r + k]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const ball = (f, y, s, r, w = 8) => { const g = new THREE.SphereGeometry(r, w, 6); g.deleteAttribute('uv'); return g.translate(f, y, s); };

// How a horse's legs swing, in degrees from straight down, forward plus:
// front [forearm, cannon, foot] left and right, hind [thigh, gaskin, cannon, foot] left and right.
const STRIDES = [
  { front: [[52, 48, 62], [2, 0, 18]], hind: [[-22, -62, -40, -60], [30, -32, 0, 25]] },
  { front: [[66, -30, -58], [36, -58, -80]], hind: [[22, -40, 8, 30], [-8, -55, -18, -5]] },
  { front: [[34, 30, 44], [-22, -62, -84]], hind: [[44, -14, 30, 48], [-18, -64, -46, -58]] },
];
const FRONT = [[0.5, 0.078], [0.38, 0.048], [0.14, 0.05]], HIND = [[0.42, 0.12], [0.42, 0.06], [0.38, 0.05], [0.13, 0.052]];

// One horse with its jockey, running toward +x, its lowest hoof on y = 0. (Metres, life size: 1.7 m at the back.)
function racer(stride, whip) {
  const parts = [], legs = [];
  const leg = (f, y, s, bones, swing, r) => {
    const p = [[f, y + 0.16, s * 0.85, r * 1.05, r * 0.7], [f, y, s, r, r * 0.8]];
    bones.forEach(([l, w], i) => { const a = swing[i] * Math.PI / 180; f += Math.sin(a) * l; y -= Math.cos(a) * l; p.push([f, y, s, w, w * 0.85]); });
    const a = swing.at(-1) * Math.PI / 180;
    p.push([f + Math.sin(a) * 0.09, y - Math.cos(a) * 0.09, s, 0.075, 0.07]);
    legs.push(y - Math.cos(a) * 0.09); parts.push(tube(p));
  };
  [-1, 1].forEach((s, i) => { leg(0.6, 1.18, s * 0.15, FRONT, stride.front[i], 0.15); leg(-0.7, 1.3, s * 0.16, HIND, stride.hind[i], 0.23); });
  parts.push(
    tube([[-1.05, 1.42, 0, 0.12, 0.1], [-0.92, 1.42, 0, 0.27, 0.23], [-0.62, 1.39, 0, 0.34, 0.29], [-0.2, 1.34, 0, 0.31, 0.27], [0.2, 1.31, 0, 0.35, 0.27], [0.5, 1.35, 0, 0.37, 0.26], [0.76, 1.38, 0, 0.29, 0.21], [0.92, 1.4, 0, 0.14, 0.12]], 10), // body
    tube([[0.5, 1.46, 0, 0.29, 0.17], [0.84, 1.76, 0, 0.21, 0.115], [1.1, 2.02, 0, 0.155, 0.085], [1.27, 2.17, 0, 0.12, 0.075]], 8), // neck
    tube([[1.15, 2.2, 0, 0.07, 0.06], [1.27, 2.17, 0, 0.145, 0.095], [1.45, 2.02, 0, 0.115, 0.08], [1.64, 1.86, 0, 0.075, 0.058], [1.74, 1.78, 0, 0.055, 0.05]], 8), // head
    tube([[-1.0, 1.55, 0, 0.05], [-1.25, 1.56, 0, 0.085, 0.06], [-1.6, 1.44, 0, 0.1, 0.06], [-1.92, 1.3, 0, 0.02]]), // tail
    tube([[-0.36, 1.7, 0, 0.05, 0.16], [-0.1, 1.67, 0, 0.05, 0.2], [0.16, 1.68, 0, 0.05, 0.15]]), // saddle
    tube([[-0.34, 1.98, 0, 0.1, 0.1], [-0.2, 2.03, 0, 0.17, 0.16], [0.1, 2.18, 0, 0.16, 0.17], [0.3, 2.24, 0, 0.12, 0.19], [0.42, 2.3, 0, 0.06, 0.06]], 8), // the rider's back
    ball(0.53, 2.4, 0, 0.155), tube([[0.6, 2.42, 0, 0.03, 0.13], [0.76, 2.38, 0, 0.012, 0.09]]), // helmet and its peak
  );
  for (const s of [-1, 1]) {
    parts.push(
      tube([[1.2, 2.24, s * 0.055, 0.045, 0.03], [1.19, 2.43, s * 0.065, 0.006]], 4), // ear
      tube([[-0.2, 1.98, s * 0.12, 0.12, 0.1], [0.2, 1.74, s * 0.29, 0.085], [-0.08, 1.42, s * 0.31, 0.055], [-0.06, 1.36, s * 0.31, 0.05], [0.16, 1.33, s * 0.31, 0.03, 0.045]]), // leg and boot
      tube([[0.76, 1.97, s * 0.07, 0.011], [1.6, 1.88, s * 0.065, 0.011]], 3), // rein
    );
    const back = whip && s > 0;
    parts.push(back
      ? tube([[0.26, 2.22, 0.15, 0.075], [-0.06, 2.2, 0.36, 0.055], [-0.2, 1.92, 0.42, 0.045]])
      : tube([[0.28, 2.2, s * 0.15, 0.075], [0.4, 1.95, s * 0.25, 0.055], [0.76, 1.97, s * 0.07, 0.045]]));
    if (back) parts.push(tube([[-0.16, 2.02, 0.42, 0.014], [-0.42, 1.38, 0.44, 0.01]], 3));
  }
  return mergeGeometries(parts).translate(0, -Math.min(...legs), 0);
}

// The strip of grass, in metres from its own middle: along (toward the gate) and across.
export const STRIP = { l: 11.4, w: 4.4 };
// Each one's place in the strip [along, across, stride, holding a whip]: the first alone, the last three close together.
export const RACERS = [[3.9, 0.95, 0, true], [1.75, -0.95, 1], [-0.35, 0.85, 2], [-1.9, -1.0, 0], [-2.95, 0.35, 1], [-3.85, -1.25, 2]];
const K = 0.86; // (a little under life size, for the strip's length at 1/4)

// All six in one mesh, about the strip's middle, running toward +x.
export function makeRacers() {
  const strides = STRIDES.flatMap((s) => [racer(s, true), racer(s, false)]);
  const geo = mergeGeometries(RACERS.map(([x, z, k, whip]) => strides[k * 2 + (whip ? 0 : 1)].clone().scale(K, K, K).translate(x, 0, z)));
  strides.forEach((g) => g.dispose());
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#444b50' }));
  m.name = 'forest-racers';
  return m;
}
