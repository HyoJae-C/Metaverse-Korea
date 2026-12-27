// The garden of Seoul Botanic Park as a room of its own, under the street's
// lid (core/botanic-lid.js): a lawn of flowers with a rose circle in the
// middle, a wisteria tunnel, a pond with a willow, the lake with its boardwalk
// to the west, and the greenhouse at the north end, whose door leads on inside
// (core/greenhouse-room.js). Three gates, the street's: leave by any of them.
// Its sky, light, rain and snow are the street's (openSky: game/botanic-near.js).
// Bigger than its 1/4 patch on the map, and made up: the real garden's plan is
// not copied. Comes with the first visit (core/botanic-rooms.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { createPlanting, skyDome, butterflies, paving, grass, rnd } from './garden-kit.js';
import { buildGreenhouseShell } from './greenhouse-shell.js';

export const GARDEN = { x0: -76, x1: 27, z0: -31, z1: 32, lake: [-49, 0, 14, 10.5], rose: 4.6, ring: 8.4, pond: [-17.5, 5, 6.4, 4.6], tunnel: [16.5, 13, -7] };
// The gates, in the order of core/botanic-lid.js GATES: where you leave, and which way you face coming in.
export const GARDEN_GATES = [{ x: 0, z: 31, ry: Math.PI }, { x: -73.6, z: 13, ry: Math.PI / 2 }, { x: -49, z: -28.6, ry: 0 }];
const DOOR_Z = -32; // the greenhouse's door
const SHELL_R = 22.8;

// The walks: [x, z] lines and how wide.
const W = [
  { w: 4.2, p: [[0, 33], [0, 8]] }, { w: 4.2, p: [[0, -8], [0, -33]] },
  { w: 2.6, p: [[-6.9, 0], [-11, -3], [-17, -4], [-22, 0], [-25, 6], [-22, 13], [-15, 16], [-8, 17], [0, 20]] },
  { w: 2.8, p: [[6.9, 0], [12, -3], [16.5, -9], [16.5, 0], [16.5, 14], [11, 19], [0, 20]] },
  { w: 2.6, p: [[16.5, -9], [13, -18], [6, -23], [0, -25], [-7, -23], [-15, -17], [-17, -4]] },
  { w: 2.8, p: [[-25, 6], [-29, 5], [-33.2, 3]] }, { w: 3, p: [[-74.6, 13], [-70, 12.6], [-63, 9.6]] }, { w: 3, p: [[-49, -30], [-49, -13]] },
  { w: 2.8, p: Array.from({ length: 13 }, (_, i) => [-49 + Math.cos(i * 0.5236) * 16.6, Math.sin(i * 0.5236) * 13.1]) },
];
const smooth = (p) => new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getSpacedPoints(Math.max(8, p.length * 8)).map((q) => [q.x, q.z]);
export const WALKS = W.map((o) => ({ w: o.w, p: smooth(o.p) }));
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
// How far a spot is from the nearest walk's edge (less than 0: on it).
export const offWalk = (x, z) => { let d = Math.abs(Math.hypot(x, z) - (GARDEN.rose + GARDEN.ring) / 2) - (GARDEN.ring - GARDEN.rose) / 2; for (const o of WALKS) for (let i = 1; i < o.p.length; i++) d = Math.min(d, segD(x, z, o.p[i - 1], o.p[i]) - o.w / 2); return d; };
const inPond = (x, z, pad = 0) => ((x - GARDEN.pond[0]) / (GARDEN.pond[2] + pad)) ** 2 + ((z - GARDEN.pond[1]) / (GARDEN.pond[3] + pad)) ** 2 < 1;

export function buildThemeGarden(store, ROOM) {
  const scene = new THREE.Scene();
  const dome = skyDome(scene, { radius: 150 }); dome.position.x = -24; dome.updateMatrix();
  scene.fog = new THREE.Fog('#dff0f5', 60, 170);
  const hemi = new THREE.HemisphereLight('#f6fcff', '#8fae6a', 1.8), ambient = new THREE.AmbientLight('#ffffff', 0.2); scene.add(hemi, ambient);
  const sun = new THREE.DirectionalLight('#ffe9c0', 1.7); sun.position.set(-18, 26, 20); scene.add(sun);
  const mesh = (geo, mat, parent = scene) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const P = createPlanting(), { add, bar, r } = P;

  // --- Ground, walks, the pond ----------------------------------------------------
  const lawn = grass('#83c762'); lawn.wrapS = lawn.wrapT = THREE.RepeatWrapping; lawn.repeat.set(100, 100);
  mesh(new THREE.CircleGeometry(150, 40).rotateX(-Math.PI / 2).translate(-24, 0, 0), new THREE.MeshLambertMaterial({ map: lawn }));
  const strips = [];
  const strip = (p, w, y) => { const pos = [], uv = [], idx = []; p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; pos.push(x + nx, y, z + nz, x - nx, y, z - nz); uv.push((x + nx) / 3, (z + nz) / 3, (x - nx) / 3, (z - nz) / 3); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  WALKS.forEach((o, i) => strips.push(strip(o.p, o.w, 0.03 + i * 0.004)));
  const ring = new THREE.RingGeometry(GARDEN.rose, GARDEN.ring, 48).rotateX(-Math.PI / 2).translate(0, 0.055, 0), pos = ring.attributes.position, uv = ring.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3, pos.getZ(i) / 3); strips.push(ring);
  const pave = paving('#f0e4cc', '#dccdb0'); pave.wrapS = pave.wrapT = THREE.RepeatWrapping;
  mesh(mergeGeometries(strips), new THREE.MeshLambertMaterial({ map: pave, side: THREE.DoubleSide }));
  const [px, pz, prx, prz] = GARDEN.pond;
  const water = canvasTex(256, 256, (g) => { const s = g.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, '#a5dcee'); s.addColorStop(1, '#4aa9bd'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.4)'; for (let i = 0; i < 46; i++) { g.lineWidth = 1 + rnd(i, 1); g.beginPath(); g.ellipse(rnd(i, 2) * 256, rnd(i, 3) * 256, 8 + rnd(i, 4) * 18, 2, 0, 0, 7); g.stroke(); } });
  mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(prx, 1, prz).translate(px, 0.07, pz), new THREE.MeshLambertMaterial({ map: water })).name = 'water';
  for (let i = 0; i < 44; i++) { const a = i * 0.1428, x = px + Math.cos(a) * (prx + 0.1), z = pz + Math.sin(a) * (prz + 0.1); add('rock', ['#a9a598', '#c0bbad', '#8f8c80'][i % 3], x, 0.08, z, 0.36 + r() * 0.2, 0.2 + r() * 0.12, 0.34, 0, r() * 6, 0, r()); if (i % 3 === 0) P.tuft('plumes', '#e9dcb8', x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5, 1.4); else if (i % 3 === 1) P.tuft('spikes', '#7f7fe8', x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.45, 0.8); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt((i + 1) / 18), x = px + Math.cos(a) * q * prx * 0.85, z = pz + Math.sin(a) * q * prz * 0.85, s = 0.6 + r() * 0.5; add('pad', '#6bb85c', x, 0.085, z, s, 1, s, 0, r() * 6, 0, r()); if (i % 3 === 0) for (let k = 0; k < 8; k++) add('strap', k % 2 ? '#ff9ec8' : '#ffffff', x, 0.1, z, 0.14, 0.3, 0.3, -0.75, k * 0.785, 0, 0.9); }
  // A willow leaning over it.
  bar('#7d6a50', [px - 5.8, 0, pz - 4.6], [px - 4.9, 4.6, pz - 3.9], 0.38, 'trunk'); P.crown('clump', ['#a4cc62', '#b9da78', '#8fbd55'], px - 4.8, 5, pz - 3.8, 2.3, 1.2, 2.3, 40, 1.4, -0.3);
  for (let i = 0; i < 46; i++) { const a = i * 2.4, q = 1.2 + r() * 1.7; add('fern', ['#a9d166', '#c0df80', '#95c257'][i % 3], px - 4.8 + Math.cos(a) * q, 5.4 - q * 0.2, pz - 3.8 + Math.sin(a) * q, 0.5, 3.1, 3.1, 1.25, Math.PI / 2 - a, 0, r()); }

  // --- The lake: a boardwalk over it, reeds, lilies, willows and cherry trees ----------
  const [lx, lz, lrx, lrz] = GARDEN.lake;
  mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(lrx, 1, lrz).translate(lx, 0.07, lz), new THREE.MeshLambertMaterial({ map: water })).name = 'water';
  for (let i = 0; i < 90; i++) {
    const a = i * 0.0698, x = lx + Math.cos(a) * (lrx + 0.1), z = lz + Math.sin(a) * (lrz + 0.1);
    if (Math.abs(x - lx) < 1.9) continue;
    add('rock', ['#a9a598', '#c0bbad', '#8f8c80'][i % 3], x, 0.08, z, 0.42 + r() * 0.3, 0.2 + r() * 0.14, 0.4, 0, r() * 6, 0, r());
    if (Math.sin(a * 3) > -0.2) { const q = 0.93 - r() * 0.07; P.tuft(i % 4 ? 'plumes' : 'spikes', i % 4 ? '#e4d7ae' : '#7f7fe8', lx + Math.cos(a) * lrx * q, lz + Math.sin(a) * lrz * q, i % 4 ? 1.5 + r() * 0.5 : 0.95); }
  }
  for (let i = 0; i < 44; i++) { const a = i * 2.4, q = Math.sqrt((i + 1) / 46) * 0.84, x = lx + Math.cos(a) * q * lrx, z = lz + Math.sin(a) * q * lrz, s = 0.7 + r() * 0.7; if (Math.abs(x - lx) < 2.4 || Math.sin(x * 0.4) + Math.cos(z * 0.5) < 0) continue; add('pad', '#6bb85c', x, 0.085, z, s, 1, s, 0, r() * 6, 0, r()); if (i % 2) for (let k = 0; k < 8; k++) add('strap', k % 2 ? '#ff9ec8' : '#ffffff', x, 0.1, z, 0.17, 0.36, 0.36, -0.75, k * 0.785, 0, 0.9); }
  add('box', '#c79a68', lx, 0.12, lz, 2.8, 0.1, lrz * 2 + 1.6, 0, 0, 0, 0.6);
  for (let z = -lrz - 0.6; z <= lrz + 0.6; z += 0.42) add('box', z % 0.84 < 0.42 ? '#d3a775' : '#bb8d5b', lx, 0.18, z, 2.8, 0.03, 0.36, 0, 0, 0, r());
  for (const s of [-1, 1]) { add('box', '#f6f8f4', lx + s * 1.36, 0.98, lz, 0.09, 0.09, lrz * 2 + 1.2); for (let z = -lrz - 0.4; z <= lrz + 0.5; z += 1.75) add('box', '#f6f8f4', lx + s * 1.36, 0.55, z, 0.1, 0.9, 0.1); }
  for (const [wx, wz, t] of [[-60.6, -9.6, 0.6], [-37.4, 9.4, 3.7], [-61.5, 9, -0.6]]) { // willows leaning over it
    bar('#7d6a50', [wx, 0, wz], [wx + Math.cos(t) * 0.9, 4.6, wz + Math.sin(t) * 0.7], 0.38, 'trunk'); P.crown('clump', ['#a4cc62', '#b9da78', '#8fbd55'], wx + Math.cos(t), 5, wz + Math.sin(t) * 0.8, 2.3, 1.2, 2.3, 40, 1.4, -0.3);
    for (let i = 0; i < 42; i++) { const a = i * 2.4, q = 1.2 + r() * 1.7; add('fern', ['#a9d166', '#c0df80', '#95c257'][i % 3], wx + Math.cos(t) + Math.cos(a) * q, 5.4 - q * 0.2, wz + Math.sin(t) * 0.8 + Math.sin(a) * q, 0.5, 3.1, 3.1, 1.25, Math.PI / 2 - a, 0, r()); }
  }
  for (let i = 0; i < 9; i++) { const a = 0.35 + i * 0.7, x = lx + Math.cos(a) * 20.4, z = lz + Math.sin(a) * 17; if (offWalk(x, z) < 1.3) continue; P.tree(x, z, 2.8, 1.5, ['#ffc4da', '#ffdbe9', '#ffaacb'], 'blossoms', '#6f5646'); }

  // --- The rose circle: a tree of flowers in the middle ------------------------------
  for (const [q, n, kind, c, s] of [[4.2, 40, 'daisies', '#ffffff', 0.75], [3.55, 32, 'tulips', '#ff5f7e', 0.85], [2.9, 26, 'tulips', '#ffc93d', 0.9], [2.2, 20, 'spikes', '#9a7be0', 0.95]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; P.tuft(kind, c, Math.cos(a) * q, Math.sin(a) * q, s); }
  P.tree(0, 0, 3.2, 1.75, ['#ffc0d9', '#ffd9e8', '#ff9fc6'], 'blossoms', '#6f5646');
  for (let i = 0; i < 40; i++) { const a = i * 2.4, q = Math.sqrt(rnd(i, 5)) * 8; add('ball', i % 2 ? '#ffc7dc' : '#ffe1ec', Math.cos(a) * q, 0.075, Math.sin(a) * q, 0.06, 0.012, 0.045, 0, a, 0, 0.9); } // fallen petals

  // --- Drifts of flowers: ribbons of one colour each, winding over the lawn -----------
  const KIND = [['tulips', '#ff4f6d'], ['tulips', '#ffc93d'], ['daisies', '#ff8fbd'], ['spikes', '#8f74e6'], ['daisies', '#ffffff'], ['tulips', '#ff8a4a'], ['spikes', '#5f8ff0'], ['daisies', '#ffd76a'], ['tulips', '#ff9fcb']];
  let i = 0;
  for (let x = GARDEN.x0 + 2; x <= 26; x += 0.68) for (let z = -30; z <= 30; z += 0.68) {
    i++;
    const X = x + (rnd(i, 1) - 0.5) * 0.35, Z = z + (rnd(i, 2) - 0.5) * 0.35, d = offWalk(X, Z);
    if (d < 0.35 || Math.hypot(X, Z) < GARDEN.ring || inPond(X, Z, 1.2) || (x < -28 && (((X - lx) / (lrx + 0.8)) ** 2 + ((Z - lz) / (lrz + 0.8)) ** 2 < 1 || d > 3.4)) || Math.hypot(X - px + 5.8, Z - pz + 4.6) < 1) continue;
    const wave = Z * 0.32 + Math.sin(X * 0.21) * 1.5 + X * 0.05, band = ((Math.floor(wave) % 9) + 9) % 9, patch = Math.sin(X * 0.17 + 1) + Math.cos(Z * 0.15 + X * 0.08);
    if (d > 4.2 && patch < 0.15) continue; // (open lawn between the drifts)
    if (d > 2.6 && patch < -0.4) continue;
    if (x < -28 && (X < -71 || Math.abs(Z) > 25) && d > 1.6) continue;
    const [kind, c] = KIND[band]; P.tuft(kind, c, X, Z, 0.72 + rnd(i, 3) * 0.2);
  }

  // --- The wisteria tunnel, the gate, lamps, benches ---------------------------------
  const [tx, tz1, tz0] = GARDEN.tunnel;
  for (let z = tz0; z <= tz1; z += 2) {
    const hw = 1.75; let q0 = null;
    for (const s of [-1, 1]) bar('#f6f8f4', [tx + s * hw, 0, z], [tx + s * hw, 2.3, z], 0.09);
    for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, q = [tx + Math.cos(a) * hw, 2.3 + Math.sin(a) * 1.15, z]; if (q0) bar('#f6f8f4', q0, q, 0.09); if (z < tz1) { P.crown('clump', ['#7fb85a', '#94c96a'], q[0], q[1] + 0.12, z + 1, 0.35, 0.2, 0.9, 5, 0.75, 0); for (let j = 0; j < 3; j++) if (k % 2 === 0 || j === 1) add('wisteria', ['#b79af5', '#dccbff', '#9c7fe8'][(k + j) % 3], q[0], q[1] + 0.05, z + 0.35 + j * 0.65, 0.6, k % 8 ? 0.6 + r() * 0.35 : 1 + r() * 0.3, 0.6, 0, r() * 3, 0, 0.8); } q0 = q; }
  }
  for (const s of [-1, 1]) { P.bush(s * 3.6, 30.2, 1.6, ['#ff7fb4', '#ffa6cc', '#ffffff'], 'blossoms'); P.bush(s * 5.6, 30.6, 1.3, ['#ffc64a', '#ffe08a'], 'blossoms'); P.cypress(s * 2.95, 25.5, 3.2); P.cypress(s * 2.95, 14, 3); P.cypress(s * 2.95, -13, 3); P.cypress(s * 3.4, -28.5, 4); }
  const benches = [[2.9, 22.4, -Math.PI / 2], [-2.9, 11.5, Math.PI / 2], [-9.8, 8.5, -Math.PI / 2 - 0.3], [-2.9, -17, Math.PI / 2], [2.9, -17, -Math.PI / 2], [9.6, -10.5, -0.9], [-66.8, -5, Math.PI / 2], [-31.4, -5.5, -Math.PI / 2], [-55, 15.4, Math.PI], [-42, -15.6, 0]];
  for (const [x, z, ry] of benches) { const c = Math.cos(ry), s = Math.sin(ry); add('box', '#c48d57', x, 0.42, z, 1.7, 0.09, 0.5, 0, ry, 0, 0.6); add('box', '#c48d57', x - s * 0.24, 0.74, z - c * 0.24, 1.7, 0.34, 0.07, 0, ry, 0, 0.6); for (const u of [-0.7, 0.7]) add('box', '#ffffff', x + c * u, 0.21, z - s * u, 0.09, 0.42, 0.44, 0, ry); }

  // --- Trees all round the edge, and the greenhouse ----------------------------------
  const TREES = [['#6fb552', '#86c763', '#5aa348'], ['#ffc4da', '#ffdbe9', '#ffaacb'], ['#8cc860', '#a4d873', '#74b652']];
  const edge = []; { const c = [[29.5, 34], [-77.5, 34], [-77.5, -34], [29.5, -34]]; c.forEach(([ax, az], i) => { const [bx, bz] = c[(i + 1) % 4], n = Math.round(Math.hypot(bx - ax, bz - az) / 3.3); for (let q = 0; q < n; q++) edge.push([ax + (bx - ax) * q / n, az + (bz - az) * q / n]); }); }
  edge.forEach(([ex, ez], k) => {
    const x = ex + (rnd(k, 6) - 0.5) * 2.4, z = ez + (rnd(k, 7) - 0.5) * 2.4;
    if (GARDEN_GATES.some((g) => Math.hypot(x - g.x, z - g.z) < 5.4) || Math.hypot(x, z - DOOR_Z + SHELL_R) < SHELL_R + 2.6) return;
    const t = k % 5 === 2 ? 1 : k % 2 ? 0 : 2; P.tree(x, z, 2.6 + rnd(k, 1) * 1.4, 1.35 + rnd(k, 2) * 0.5, TREES[t], t === 1 ? 'blossoms' : 'clump');
  });
  // The gates from inside: a white arch with flowers over the way out.
  for (const g of GARDEN_GATES) { const c = Math.cos(g.ry), sn = Math.sin(g.ry), at = (u, y) => [g.x + u * c - sn * 1.3, y, g.z - u * sn - c * 1.3]; for (const s of [-1, 1]) { bar('#f6f8f4', at(s * 2.1, 0), at(s * 2.1, 2.7), 0.2); for (let i = 0; i < 2; i++) { const [bx, , bz] = at(s * (3.2 + i * 1.6), 0); if (g.x !== 0) P.bush(bx, bz, 1.5 - i * 0.2, i ? ['#ffc64a', '#ffe08a'] : ['#ff7fb4', '#ffa6cc', '#ffffff'], 'blossoms'); } } let q0 = null; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, q = at(Math.cos(a) * 2.1, 2.7 + Math.sin(a) * 1.35); if (q0) bar('#f6f8f4', q0, q, 0.18); q0 = q; P.crown('blossoms', ['#ff9fc6', '#ffd3e4', '#ffffff'], ...q, 0.42, 0.34, 0.42, 7, 0.6, 0); } }
  // Lamps along the walks, lit after dark.
  const lamps = [[2.7, 18], [-2.7, 5.5 + 13], [2.7, -11], [-2.7, -22], [-13, 18.3], [13.8, 18.6], [-19.5, -6.6], [-30, 7], [-65, 5.5], [-51, 15.2], [-33, -8.5], [-51.2, -17], [-70, 15]];
  const glass = new THREE.MeshLambertMaterial({ color: '#fff3d6', emissive: '#ffc873', emissiveIntensity: 0 }), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), glass, lamps.length), pool = new THREE.InstancedMesh(new THREE.CircleGeometry(3.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => { const c = g.createRadialGradient(64, 64, 0, 64, 64, 64); c.addColorStop(0, 'rgba(255,205,120,0.55)'); c.addColorStop(1, 'rgba(255,205,120,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }), transparent: true, opacity: 0, depthWrite: false }), lamps.length), lm = new THREE.Matrix4();
  lamps.forEach(([x, z], k) => { bar('#5a6a60', [x, 0, z], [x, 2.5, z], 0.09); add('box', '#5a6a60', x, 2.86, z, 0.34, 0.05, 0.34); bulbs.setMatrixAt(k, lm.makeTranslation(x, 2.65, z)); pool.setMatrixAt(k, lm.makeTranslation(x, 0.09, z)); });
  bulbs.computeBoundingSphere(); pool.computeBoundingSphere(); pool.visible = false; scene.add(bulbs, pool);
  const shell = buildGreenhouseShell({ r: SHELL_R, doors: [{ a: Math.PI / 2, w: 4.4, main: true }] });
  shell.position.set(0, 0, DOOR_Z - SHELL_R); scene.add(shell);

  const stats = P.build(scene), fly = butterflies(scene, 16, [5, 24]), wings = scene.children.at(-1);

  // --- What you can't walk through -------------------------------------------------
  const oval = (x, z, a, b, n = 16) => ({ p: Array.from({ length: n }, (_, k) => [x + Math.cos((k / n) * 6.283) * a, z + Math.sin((k / n) * 6.283) * b]) });
  const colliders = [oval(0, 0, 0.6, 0.6, 8), oval(px, pz, prx, prz), ...[-1, 1].map((s) => ({ p: Array.from({ length: 14 }, (_, k) => { const a = -1.47 + (k / 13) * 2.94; return [lx + s * (Math.cos(a) * lrx + (Math.cos(a) * lrx < 1.4 ? 1.4 - Math.cos(a) * lrx : 0)), lz + Math.sin(a) * lrz]; }) })), oval(0, DOOR_Z - SHELL_R, SHELL_R, SHELL_R, 40)];
  const seats = [];
  for (const [x, z, ry] of benches) { const c = Math.cos(ry), s = Math.sin(ry); colliders.push({ p: [[-0.85, -0.25], [0.85, -0.25], [0.85, 0.25], [-0.85, 0.25]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]) }); for (const u of [-0.42, 0.42]) seats.push({ x: x + c * u, z: z - s * u, ry, stand: [x + c * u + s * 0.8, z - s * u + c * 0.8] }); }
  // The street's hour and weather, as it changes (0 day .. 1 night).
  const night = (k, wet) => { glass.emissiveIntensity = k * 1.6; pool.visible = k > 0.05; pool.material.opacity = k; wings.visible = !wet && k < 0.6; };
  const people = [[-6.2, 19, 2.6], [6.2, 5.6, -2.4], [-10.6, 0.8, -1.2], [15.7, 3, 0.2], [17.3, 4.1, -2.9], [-33.4, -3, -1.5], [-49.6, 3.4, -1.6], [-48.4, 2.2, 1.6], [-64.4, -5.8, 1.4], [3.4, -20.4, 2.9]].map(([x, z, ry]) => ({ x, z, ry }));
  return { scene, products: [], colliders, seats, clerk: null, trainer: null, barkeep: null, turntable: null, tv: null, room: ROOM, exit: { ...GARDEN_GATES[0] }, noExit: false, gates: GARDEN_GATES, stations: { greenhouseDoor: { x: 0, z: DOOR_Z + 2.2 }, visitors: people }, openSky: { hemi, sun, ambient, dome, night }, animate: fly, plantStats: stats };
}
