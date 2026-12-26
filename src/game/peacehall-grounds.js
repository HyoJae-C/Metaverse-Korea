// Kyung Hee University (경희대) at the all-1/4 size (?scale=quarter): what you see
// there (its land, roads and houses are put into the map by
// game/quarter-places-east.js; tools/seoul-city/build_peacehall.py made the
// numbers). The Gothic Peace Hall (평화의전당) and the main hall with its columns,
// both on their real outlines, their looks made up; the wooded hill behind them,
// paths, courts and trees (game/park-grounds.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildParkGrounds } from './park-grounds.js';
import { heightOn, hillMeshes, offHills, painter } from './place-hills.js';

const STONE = '#cfc8b8', PALE = '#ded8ca', EDGE = '#b3ab9a', SLATE = '#5d6b73', GLASS = '#3d5a78', DOOR = '#5a4030', ROSE = ['#c9563c', '#d9a441', '#4f7fb5', '#5b8f6a'];

// A pointed arch, w wide and h high, as a flat shape standing on (0, 0).
function arch(w, h) {
  const s = new THREE.Shape(), r = w / 2, up = Math.max(0, h - w * 0.9);
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, up);
  s.quadraticCurveTo(r, up + w * 0.55, 0, h); s.quadraticCurveTo(-r, up + w * 0.55, -r, up);
  return new THREE.ShapeGeometry(s, 4);
}

// The hall is drawn round its middle, its front to +z, then turned to its real spot.
function kit() {
  const up = painter(), box = (w, h, d, x, y, z, hex) => up.add(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex);
  const spire = (r, h, x, y, z, hex = SLATE) => up.add(new THREE.ConeGeometry(r * Math.SQRT2, h, 4).rotateY(Math.PI / 4).translate(x, y + h / 2, z), hex);
  const roof = (w, h, d, x, y, z, hex) => { // a gable along z
    const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h);
    up.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(x, y, z - d / 2), hex);
  };
  // a flat piece on a wall that looks to ry (0: the front)
  const on = (geo, x, y, z, ry, hex) => up.add(geo.rotateY(ry).translate(x, y, z), hex);
  return { up, box, spire, roof, on };
}

function peace({ w, d }) {
  const { up, box, spire, roof, on } = kit(), H = 7.2, T = 3.6, W = w - 1.6, side = W / 2, front = d / 2;
  box(W, H, d - 1.2, 0, 0, -0.4, STONE);
  roof(W * 0.62, 4.6, d - 1.6, 0, H, -0.6, SLATE); box(W + 0.2, 0.25, d - 1, 0, H, -0.4, PALE);
  // Buttresses with pinnacles, tall windows between them.
  const n = 6, step = (d - T - 2) / n;
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) {
    const z = -front + 0.9 + i * step;
    box(0.8, H * 0.72, 0.45, s * (side + 0.3), 0, z, EDGE); box(0.5, H * 0.4, 0.4, s * (side + 0.12), H * 0.6, z, EDGE); spire(0.24, 1.3, s * (side + 0.1), H, z, PALE);
    if (i < n) { on(arch(1.1, 3.9), s * (side + 0.03), 1.9, z + step / 2, s * Math.PI / 2, GLASS); box(0.06, 3.4, 0.08, s * (side + 0.05), 1.9, z + step / 2, PALE); }
  }
  // The front: two towers, the gable with its rose window, three doors.
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - T / 2 + 0.5), z = front - T / 2;
    box(T, 12.4, T, x, 0, z, STONE);
    for (const y of [4.2, 8.2, 12.2]) box(T + 0.25, 0.25, T + 0.25, x, y, z, PALE);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { box(0.5, 12.6, 0.5, x + a * T / 2, 0, z + b * T / 2, EDGE); spire(0.3, 1.9, x + a * T / 2, 12.6, z + b * T / 2, PALE); }
    spire(T * 0.36, 4.4, x, 12.4, z);
    for (const [y, h] of [[4.9, 2.8], [8.8, 2.9]]) for (const dx of [-0.65, 0.65]) {
      on(arch(0.8, h), x + dx, y, front + 0.03, 0, GLASS); on(arch(0.8, h), x + s * (T / 2 + 0.03), y, z + dx, s * Math.PI / 2, GLASS);
    }
    on(arch(1.7, 2.9), x, 0, front + 0.04, 0, PALE); on(arch(1.2, 2.4), x, 0, front + 0.07, 0, DOOR);
  }
  const mid = W - T * 2 + 1.2, z = front - 0.7;
  box(mid, 8.6, 1, 0, 0, z - 0.5, PALE); roof(mid, 3, 1, 0, 8.6, z - 0.5, PALE); spire(0.22, 1.6, 0, 11.4, z - 0.5, PALE);
  on(arch(3, 3.7), 0, 0, z + 0.04, 0, STONE); on(arch(2.2, 3), 0, 0, z + 0.07, 0, DOOR); box(0.08, 2.4, 0.06, 0, 0, z + 0.08, PALE);
  on(new THREE.CircleGeometry(1.75, 24), 0, 6.4, z + 0.04, 0, EDGE); on(new THREE.CircleGeometry(1.5, 24), 0, 6.4, z + 0.06, 0, GLASS);
  for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI; on(new THREE.CircleGeometry(0.26, 8), Math.cos(a) * 1.08, 6.4 + Math.sin(a) * 1.08, z + 0.08, 0, ROSE[i % 4]); }
  on(new THREE.CircleGeometry(0.5, 12), 0, 6.4, z + 0.08, 0, ROSE[1]);
  return up;
}

function mainHall({ w, d }) {
  const { up, box, on } = kit(), H = 3.9, front = d / 2, wing = d * 0.62;
  box(w, H, wing, 0, 0, -d / 2 + wing / 2 + 0.3, STONE); box(w * 0.42, H + 0.5, d - 1.4, 0, 0, -0.7, PALE);
  box(w + 0.3, 0.3, wing + 0.3, 0, H, -d / 2 + wing / 2 + 0.3, EDGE);
  const wall = -d / 2 + wing + 0.3;
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (const y of [0.55, 2.2]) on(new THREE.PlaneGeometry(0.6, 1.15), s * (w * 0.21 + 0.75 + i * (w * 0.29 - 0.9) / 5), y + 0.55, wall + 0.02, 0, GLASS);
  // The porch: columns under a pediment.
  const W = w * 0.42, n = 8;
  box(W + 0.6, 0.25, 2, 0, 0, front - 0.9, EDGE);
  for (let i = 0; i < n; i++) { const x = -W / 2 + 0.3 + i * (W - 0.6) / (n - 1); up.add(new THREE.CylinderGeometry(0.19, 0.23, H - 0.35, 8).translate(x, 0.25 + (H - 0.35) / 2, front - 0.35), PALE); box(0.55, 0.18, 0.55, x, H - 0.15, front - 0.35, PALE); }
  for (let i = 0; i < 3; i++) on(new THREE.PlaneGeometry(0.9, 1.9), (i - 1) * 2, 1.2, front - 1.38, 0, DOOR);
  box(W + 0.4, 0.5, 1.9, 0, H, front - 0.9, PALE);
  const s = new THREE.Shape(); s.moveTo(-W / 2 - 0.3, 0); s.lineTo(W / 2 + 0.3, 0); s.lineTo(0, 1.5);
  up.add(new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: false }).translate(0, H + 0.5, front - 1.85), PALE);
  const t = new THREE.Shape(); t.moveTo(-W / 2 + 0.6, 0.15); t.lineTo(W / 2 - 0.6, 0.15); t.lineTo(0, 1.2);
  on(new THREE.ShapeGeometry(t), 0, H + 0.5, front + 0.07, 0, EDGE);
  return up;
}

const DRAW = { peace, main: mainHall };

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group(), y = heightOn(data.hills);
  group.name = 'peacehall';
  const park = buildParkGrounds({ scene: group, real: { ...data, trees: offHills(data.trees, y) }, y, lowSpec });
  group.add(...hillMeshes(data.hills, y, { cell: 4 }));
  const halls = data.landmarks.map((l) => mergeGeometries(DRAW[l.kind](l).list).rotateY(l.ry).translate(l.x, 0, l.z));
  const m = new THREE.Mesh(mergeGeometries(halls), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  m.name = 'khu-halls'; m.matrixAutoUpdate = false; m.castShadow = !lowSpec; m.receiveShadow = true;
  group.add(m);
  scene.add(group);
  const [x0, z0, x1, z1] = data.box;
  return {
    group,
    update(p, dt) {
      group.visible = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < 520;
      if (group.visible) park.update(p, dt);
    },
  };
}
