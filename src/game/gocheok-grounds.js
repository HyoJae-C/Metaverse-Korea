// The Gocheok dome at the all-1/4 size (?scale=quarter,
// game/quarter-places-west.js): the silver shell from its real outline up to
// the real edge of its white roof, and after a photo (Yozi, 2026-12-27) its
// three lapped bands, the white columns, glass and stairs under it, and its
// name on the metal. The game calls it 고척모두하늘돔 (Modu Sky Dome), not by
// the real one's name. The curve between and the bands' slant are made up.
// Loaded with import() when you come near.
import * as THREE from 'three';
import { canvasTex } from '../core/three-kit.js';
import { build as buildPark } from './park-grounds.js';
import { box, meshes, painted } from './place-paint.js';

const N = 72, BASE = 2.7, DECK = 0.6, GLASS_K = 0.87; // steps round; where the shell begins and the platform under it (m); how far in the glass stands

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
  const TAU = Math.PI * 2, mix = (r, i) => { const f = ((i % N) + N) % N, k = Math.floor(f); return r[k] + (r[(k + 1) % N] - r[k]) * (f - k); };
  // A point `k` of the way out to the outline (or `out` m past it), `i` steps round.
  const pt = (i, k, y, out = 0) => { const c = i / N * TAU, r = mix(wall, i) * k + out; return [cx + Math.cos(c) * r, y, cz + Math.sin(c) * r]; };
  const quads = (list, hex) => { // [[a, b, c, d], …] → painted
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(([a, b, c, d]) => [a, b, c, a, c, d].flat()), 3)); g.computeVertexNormals(); up.push(painted(g, hex));
  };
  // Round the dome from step i0 to i1: from one [k, y] of the section to the next.
  const round = (i0, i1, [k0, y0], [k1, y1], hex, by = 1) => { const l = []; for (let i = i0; i < i1 - 1e-6; i += by) l.push([pt(i, k0, y0), pt(i, k1, y1), pt(i + by, k1, y1), pt(i + by, k0, y0)]); quads(l, hex); };

  // The way in to the concert (stores.json gocheok-sky-dome), on the side facing the crossroads.
  const [rx, rz] = data.roads[0].p[Math.floor(data.roads[0].p.length / 2)], a = Math.atan2(rz - cz, rx - cx), door = (a / TAU * N + N) % N;
  const WIDE = 8, near = (i) => Math.abs((i - door + N * 1.5) % N - N / 2); // (steps round: the stairs run this far to each side)

  // Under the shell: a white platform, stairs up to it at the front, white
  // columns, and the glass hall behind them. All inside the real outline.
  round(door + WIDE, door + N - WIDE, [0.985, 0], [0.985, DECK], 0xe9e7e2);
  round(door + WIDE, door + N - WIDE, [0.985, DECK], [GLASS_K, DECK], 0xd8d6d0);
  round(door - WIDE, door + WIDE, [0.92, DECK], [GLASS_K, DECK], 0xd8d6d0);
  const STEPS = 6, step = (n) => 0.99 - n / STEPS * 0.07;
  for (let n = 0; n < STEPS; n++) {
    round(door - WIDE, door + WIDE, [step(n), n / STEPS * DECK], [step(n), (n + 1) / STEPS * DECK], 0xbdb8ae);
    round(door - WIDE, door + WIDE, [step(n), (n + 1) / STEPS * DECK], [step(n + 1), (n + 1) / STEPS * DECK], 0xe6e1d6);
  }
  for (const d of [-WIDE, -1.7, 1.7, WIDE]) { // the slanted white walls between the flights
    const w = 0.09, q = (i, k, y) => pt(door + d + i, k, y), l = [];
    for (const i of [-w, w]) l.push([q(i, 1, 0), q(i, 1, 0.3), q(i, 0.91, DECK + 0.32), q(i, 0.91, 0)]);
    l.push([q(-w, 1, 0.3), q(w, 1, 0.3), q(w, 0.91, DECK + 0.32), q(-w, 0.91, DECK + 0.32)], [q(-w, 1, 0), q(w, 1, 0), q(w, 1, 0.3), q(-w, 1, 0.3)]);
    quads(l, 0xf4f2ed);
  }
  round(0, N, [GLASS_K, DECK], [GLASS_K, BASE - 0.45], 0x33495a);
  round(0, N, [GLASS_K, BASE - 0.45], [GLASS_K, BASE], 0xf0eee9);
  round(0, N, [GLASS_K, BASE], [1, BASE], 0xc9cbca);
  const post = (i, k, w, y0, y1, d, hex) => { const [x, , z] = pt(i, k, 0); up.push(painted(new THREE.BoxGeometry(w, y1 - y0, d).rotateY(-i / N * TAU + Math.PI / 2).translate(x, (y0 + y1) / 2, z), hex)); };
  for (let i = 0; i < N; i += lowSpec ? 1 : 0.5) post(i, GLASS_K + 0.004, 0.05, DECK, BASE - 0.45, 0.06, 0x8fa3b0);
  for (let i = 1.5; i < N; i += 3) if (near(door + i) > 1) { const [x, , z] = pt(door + i, 0.93, 0); up.push(painted(new THREE.CylinderGeometry(0.2, 0.2, BASE - DECK, 10, 1, true).translate(x, (BASE + DECK) / 2, z), 0xf4f2ed)); }
  // The middle: a tall box of dark glass, its doors lit.
  const box$ = (x, w, y0, y1, out, d, hex) => up.push(painted(new THREE.BoxGeometry(w, y1 - y0, d).translate(x, (y0 + y1) / 2, out).rotateY(Math.PI / 2 - a).translate(cx + Math.cos(a) * mix(wall, door) * 0.92, 0, cz + Math.sin(a) * mix(wall, door) * 0.92), hex));
  box$(0, 5, DECK, BASE + 0.9, 0.35, 1.9, 0x1f2a35);
  for (let x = -2.4; x <= 2.41; x += 0.6) box$(x, 0.05, DECK, BASE + 0.9, 1.32, 0.05, 0x9aa9b4);
  box$(0, 5.1, BASE + 0.86, BASE + 0.98, 0.4, 2, 0xe6e8e8);
  for (const x of [-1.2, 0, 1.2]) box$(x, 1.06, DECK, DECK + 0.95, 1.31, 0.05, 0xffe2a6);
  box$(0, 4.2, DECK + 1.05, DECK + 1.13, 1.5, 0.5, 0xf4f2ed);

  // The white roof.
  for (let k = 0; k < 5; k++) {
    const s = 1 - k / 5, e = 1 - (k + 1) / 5, y = (q) => edge + (H - edge) * (1 - q * q), l = [], at = (i, q) => { const c = i / N * TAU, r = roof[i % N] * q; return [cx + Math.cos(c) * r, y(q), cz + Math.sin(c) * r]; };
    for (let i = 0; i < N; i++) l.push([at(i, s), at(i, e), at(i + 1, e), at(i + 1, s)]);
    quads(l, k ? 0xf3f4f1 : 0xe4e7e7);
  }
  for (const [x, z] of data.lamps) up.push(painted(box(0.06, 1.5, 0.06, x, 0, z), 0x4c5257), painted(new THREE.SphereGeometry(0.13, 7, 5).translate(x, 1.55, z), 0xfff3cf));
  const own = meshes('gocheok', [], up, lowSpec);

  // The silver shell: three bands of ribbed metal, each lapping over the one
  // under it, their edges running a little aslant round the dome.
  const seam = (n, i) => [0, 0.27, 0.6, 1][n] + (n === 1 ? 0.07 : n === 2 ? 0.05 : 0) * Math.sin(i / N * TAU - a + n * 1.1);
  const skin = (i, t, out = 0) => { const c = i / N * TAU, w = mix(wall, i), r = w + (mix(roof, i) - w) * (1 - Math.cos(t * Math.PI / 2)) + out; return [cx + Math.cos(c) * r, BASE + (edge - BASE) * Math.sin(t * Math.PI / 2), cz + Math.sin(c) * r]; };
  const pos = [], uv = [], col = [], idx = [], ROWS = 5, _c = new THREE.Color();
  [0xc3ccd8, 0xe6eaf0, 0xb9c9da].forEach((hex, n) => {
    const first = pos.length / 3;
    for (let r = -1; r <= ROWS; r++) for (let i = 0; i <= N; i++) { // (row -1: the shadow under the lip)
      const t0 = seam(n, i), t1 = Math.min(1, seam(n + 1, i) + (n < 2 ? 0.02 : 0)), f = Math.max(0, r) / ROWS;
      pos.push(...skin(i, t0 + (t1 - t0) * f, r < 0 ? 0 : 0.38 * (1 - f))); uv.push(i, n * 4 + f * 4);
      _c.set(hex); if (r < 0) _c.multiplyScalar(0.35); else _c.multiplyScalar(0.88 + 0.16 * f); col.push(_c.r, _c.g, _c.b);
    }
    for (let r = 0; r <= ROWS; r++) for (let i = 0; i < N; i++) { const p = first + r * (N + 1) + i, q = p + N + 1; idx.push(p, q, q + 1, p, q + 1, p + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const ribs = canvasTex(128, 128, (c) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 16) { c.fillStyle = 'rgba(40,55,70,.16)'; c.fillRect(x, 0, 4, 128); c.fillStyle = 'rgba(40,55,70,.05)'; c.fillRect(x + 4, 0, 4, 128); }
    c.fillStyle = 'rgba(40,55,70,.2)'; c.fillRect(0, 0, 128, 5);
  });
  ribs.wrapS = ribs.wrapT = THREE.RepeatWrapping; ribs.anisotropy = 4;
  const shell = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: ribs, vertexColors: true, side: THREE.DoubleSide }));
  shell.name = 'gocheok-shell'; shell.matrixAutoUpdate = false; shell.castShadow = !lowSpec;
  own.add(shell);

  // Its name: letters straight on the metal, to the right of the doors as on the real one.
  const tex = canvasTex(1024, 512, (c) => {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const [text, font, y] of [['고척모두하늘돔', '900 138px sans-serif', 118], ['SKY DOME', 'italic 900 178px sans-serif', 292], ['GOCHEOK MODU', '800 78px sans-serif', 440]]) {
      c.font = font; c.strokeStyle = '#fff'; c.lineWidth = 16; c.strokeText(text, 512, y, 980); c.fillStyle = '#4b4a9c'; c.fillText(text, 512, y, 980);
    }
  });
  const SW = 5.6, sp = [], su = [], si = [], C = 16, R = 6, mid = door - 2.5; // (steps round; it reads from the higher step to the lower)
  for (let r = 0; r <= R; r++) for (let k = 0; k <= C; k++) { sp.push(...skin(mid + SW / 2 - k / C * SW, 0.06 + 0.33 * r / R, 0.5)); su.push(k / C, r / R); if (r < R && k < C) { const p = r * (C + 1) + k, q = p + C + 1; si.push(p, p + 1, q + 1, p, q + 1, q); } }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.setIndex(si);
  const sign = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  sign.name = 'gocheok-sign'; sign.matrixAutoUpdate = false;
  own.add(sign);
  park.group.add(own);
  return park;
}
