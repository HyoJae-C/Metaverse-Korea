// Gocheok Sky Dome at the all-1/4 size (?scale=quarter,
// game/quarter-places-west.js): the silver shell from its real outline up to
// the real edge of its white roof, glass round its foot, its name towards
// Gyeongin-ro, and the lamps on its square. The curve between is made up.
// Loaded with import() when you come near.
import * as THREE from 'three';
import { canvasTex } from '../core/three-kit.js';
import { build as buildPark } from './park-grounds.js';
import { box, meshes, painted } from './place-paint.js';

const N = 72, GLASS = 1.5; // m of glass round the foot

// How far an outline is from (cx, cz) along each of N ways.
function reach(p, cx, cz) {
  return Array.from({ length: N }, (_, i) => {
    const a = i / N * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let best = 0;
    p.forEach((q, j) => {
      const b = p[(j + 1) % p.length], ex = b[0] - q[0], ez = b[1] - q[1], det = ex * dz - ez * dx;
      if (Math.abs(det) < 1e-9) return;
      const wx = q[0] - cx, wz = q[1] - cz, t = (ex * wz - ez * wx) / det, u = (dx * wz - dz * wx) / det;
      if (u >= -1e-6 && u <= 1 + 1e-6 && t > best) best = t;
    });
    return best;
  });
}

export function build({ scene, data, groundY, lowSpec = false }) {
  const park = buildPark({ scene, data, groundY, lowSpec }), up = [];
  const cx = data.skin.reduce((s, q) => s + q[0], 0) / data.skin.length, cz = data.skin.reduce((s, q) => s + q[1], 0) / data.skin.length;
  const wall = reach(data.dome, cx, cz), roof = reach(data.skin, cx, cz), H = data.h, edge = H * 0.86;
  const band = (r0, y0, r1, y1, paint) => {
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, v = [[i, r0, y0], [i, r1, y1], [j, r1, y1], [i, r0, y0], [j, r1, y1], [j, r0, y0]], pos = [];
      for (const [k, r, y] of v) pos.push(cx + Math.cos(k / N * Math.PI * 2) * r[k], y, cz + Math.sin(k / N * Math.PI * 2) * r[k]);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
      up.push(painted(g, paint(i)));
    }
  };
  band(wall.map((r) => r * 0.965), 0, wall.map((r) => r * 0.965), GLASS, (i) => (i % 3 ? 0x5e7f92 : 0xe3e5e4));
  const at = (t) => wall.map((r, i) => r + (roof[i] - r) * (1 - Math.cos(t * Math.PI / 2))), high = (t) => GLASS + (edge - GLASS) * Math.sin(t * Math.PI / 2);
  band(wall.map((r) => r * 0.965), GLASS, wall, GLASS, () => 0x9aa1a6);
  for (let k = 0; k < 9; k++) band(at(k / 9), high(k / 9), at((k + 1) / 9), high((k + 1) / 9), (i) => [0xb6bdc2, 0xb1b9be, 0xbbc2c6][(i + k * 2) % 3]);
  for (let k = 0; k < 5; k++) { const s = 1 - k / 5, e = 1 - (k + 1) / 5, y = (q) => edge + (H - edge) * (1 - q * q); band(roof.map((r) => r * s), y(s), roof.map((r) => r * e), y(e), (i) => (i % 6 ? 0xf3f4f1 : 0xd9dddd)); }
  for (const [x, z] of data.lamps) up.push(painted(box(0.06, 1.5, 0.06, x, 0, z), 0x4c5257), painted(new THREE.SphereGeometry(0.13, 7, 5).translate(x, 1.55, z), 0xfff3cf));
  // The way in to the concert (stores.json gocheok-sky-dome), on the side facing the crossroads.
  const [rx, rz] = data.roads[0].p[Math.floor(data.roads[0].p.length / 2)], a = Math.atan2(rz - cz, rx - cx), i = Math.round((a < 0 ? a + Math.PI * 2 : a) / (Math.PI * 2) * N) % N;
  for (const [sx, sy, sz, y, out, c] of [[4.6, 1.5, 0.5, 0.75, 0.1, 0x2b3346], [1.9, 1.2, 0.06, 0.62, 0.38, 0xffe6b0], [5.2, 0.14, 1.3, 1.55, 0.55, 0xf3f4f1]]) for (const x of sx === 1.9 ? [-1.05, 1.05] : [0]) up.push(painted(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, out).rotateY(Math.PI / 2 - a).translate(cx + Math.cos(a) * wall[i], 0, cz + Math.sin(a) * wall[i]), c));
  const own = meshes('gocheok', [], up, lowSpec);

  // Its name over the doors, a little out from the shell.
  const tex = canvasTex(1024, 160, (g) => {
    g.fillStyle = '#23303a'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 84px sans-serif'; g.fillText('고척스카이돔', 330, 84); g.font = '700 50px sans-serif'; g.fillText('GOCHEOK SKYDOME', 780, 86);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.4), new THREE.MeshBasicMaterial({ map: tex }));
  sign.name = 'gocheok-sign';
  sign.position.set(cx + Math.cos(a) * (wall[i] + 0.3), GLASS + 0.9, cz + Math.sin(a) * (wall[i] + 0.3)); sign.rotation.y = Math.PI / 2 - a;
  own.add(sign);
  park.group.add(own);
  return park;
}
