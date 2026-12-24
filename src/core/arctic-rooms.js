// The rooms behind three doors of Santa Claus Village (Yozi 12-23: "방 형식으로",
// "우체국도 안에서 구경"): Santa's office, the souvenir shop and Santa's main post
// office. Built by core/interior.js; game/arctic.js has the people and the play.
// Made-up insides with the feel of the real ones, not copies.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { canvasTex } from './three-kit.js';
import { buildTree } from './xmas-decor.js';
import { frame, logWall, wreathOn, heartSign, WOOD } from './arctic-houses.js';
import { textSign, plane } from './arctic-site.js';
import { saunaRoom } from './arctic-bath.js';
import { lieSpot } from './lie-spot.js';

export const ROOM_SANTA = { w: 15, d: 11, h: 4.4 };
export const ROOM_SOUVENIR = { w: 13, d: 9.5, h: 4 };
export const ROOM_SANTAPOST = { w: 17, d: 11.5, h: 4.4 };
export const ROOM_CLINIC = { w: 13, d: 9.5, h: 4 };

const RED = '#c8102e', GOLD = '#e2b13c', GREEN = '#1f6b3a', CREAM = '#fffaf0';
const rnd = (i) => (Math.sin(i * 127.1) * 43758.5453) % 1 * 0.5 + 0.5; // the same every time

// The night outside a window: aurora over snowy spruce.
const nightView = () => canvasTex(256, 192, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 192);
  sky.addColorStop(0, '#0d1a3c'); sky.addColorStop(0.75, '#2d4f86'); sky.addColorStop(1, '#5d82b8');
  g.fillStyle = sky; g.fillRect(0, 0, 256, 192);
  g.globalAlpha = 0.5;
  for (const [y, c] of [[52, '#4fe3a4'], [66, '#7ad9e8']]) { g.strokeStyle = c; g.lineWidth = 15; g.beginPath(); g.moveTo(-10, y + 20); g.bezierCurveTo(70, y - 40, 150, y + 45, 266, y - 14); g.stroke(); }
  g.globalAlpha = 1;
  g.fillStyle = '#e9f1fa'; g.fillRect(0, 160, 256, 32);
  for (let i = 0; i < 9; i++) {
    const x = 14 + i * 29, h = 48 + (i * 23) % 34;
    g.fillStyle = '#1b3a36'; g.beginPath(); g.moveTo(x, 164 - h); g.lineTo(x + 15, 166); g.lineTo(x - 15, 166); g.fill();
    g.fillStyle = '#dfeaf5'; g.beginPath(); g.moveTo(x, 164 - h); g.lineTo(x + 6, 164 - h * 0.6); g.lineTo(x - 6, 164 - h * 0.6); g.fill();
  }
});

// What the three share: a plank floor, log walls (their middles on the room's
// edge), a boarded ceiling seen only from below, windows, string lights, the door.
function logRoom(ROOM, { floor = '#b07c4c', logs = [WOOD.log, WOOD.log2], windows = [], lamps = [] }) {
  const { w, d, h } = ROOM, scene = new THREE.Scene(), colliders = [], seats = [];
  scene.background = new THREE.Color('#2a1a12');
  scene.add(new THREE.HemisphereLight(0xfff0d8, 0x9a7350, 2.0));
  const b = new Batch(), f = frame(b, 0, 0);
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), floor);
  for (let i = 1; i < d / 0.6; i++) b.box(w, 0.004, 0.025, 0, 0.003, -d / 2 + i * 0.6, '#8d5f38');
  for (const [a, c, e, g] of [[-w / 2, -d / 2, w / 2, -d / 2], [-w / 2, d / 2, w / 2, d / 2], [-w / 2, -d / 2, -w / 2, d / 2], [w / 2, -d / 2, w / 2, d / 2]]) logWall(f, a, c, e, g, h, { y0: 0.17, ends: 0, colors: logs });
  b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), '#8f5f38', 0, h, 0);
  for (let i = 1; i < 5; i++) b.add(new THREE.PlaneGeometry(w, 0.32).rotateX(Math.PI / 2), WOOD.dark, 0, h - 0.02, -d / 2 + i * d / 5);
  // Windows: [x, z, ry, width].
  const view = windows.length && new THREE.MeshBasicMaterial({ map: nightView() });
  for (const [x, z, ry, ww = 1.7] of windows) {
    const q = frame(b, x, z, ry), hh = 1.35, y = 1.95;
    scene.add(plane(view, ww, hh, x + Math.sin(ry) * 0.24, y, z + Math.cos(ry) * 0.24, ry));
    for (const s of [-1, 1]) { q.box(0.12, hh + 0.24, 0.14, s * (ww / 2 + 0.03), y, 0.25, CREAM); q.box(ww + 0.2, 0.12, 0.14, 0, y + s * (hh / 2 + 0.03), 0.25, CREAM); }
    q.box(0.05, hh, 0.06, 0, y, 0.27, CREAM); q.box(ww, 0.05, 0.06, 0, y, 0.27, CREAM);
    q.box(ww + 0.4, 0.07, 0.34, 0, y - hh / 2 - 0.1, 0.34, WOOD.trim);
    for (const s of [-1, 1]) q.box(0.3, hh + 0.5, 0.08, s * (ww / 2 + 0.24), y + 0.05, 0.34, RED); // curtains
  }
  // The door you came in by, in the middle of the front wall.
  b.box(1.9, 2.75, 0.12, 0, 1.37, d / 2 - 0.2, WOOD.trim); b.box(1.5, 2.5, 0.1, 0, 1.25, d / 2 - 0.26, RED);
  b.add(new THREE.SphereGeometry(0.07, 8, 6), GOLD, 0.55, 1.15, d / 2 - 0.34);
  b.box(2.2, 0.012, 1.1, 0, 0.012, d / 2 - 0.95, '#5a3422');
  // String lights along the back and side walls: four colours, no lamps.
  const cols = ['#ff4a5a', '#ffd84a', '#4ab0ff', '#3aff7a'], geo = new THREE.SphereGeometry(0.06, 6, 4), m4 = new THREE.Matrix4(), pts = [];
  const string = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.42); for (let i = 0; i <= n; i++) pts.push([x0 + (x1 - x0) * i / n, h - 0.4 - Math.abs(Math.sin(i / 6 * Math.PI)) * 0.2, z0 + (z1 - z0) * i / n]); };
  string(-w / 2 + 0.3, -d / 2 + 0.26, w / 2 - 0.3, -d / 2 + 0.26); string(-w / 2 + 0.26, -d / 2 + 0.3, -w / 2 + 0.26, d / 2 - 0.3); string(w / 2 - 0.26, -d / 2 + 0.3, w / 2 - 0.26, d / 2 - 0.3);
  for (let k = 0; k < 4; k++) {
    const own = pts.filter((_, i) => i % 4 === k), im = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: cols[k] }), own.length);
    own.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(...p)));
    scene.add(im);
  }
  for (const [x, y, z, power = 9] of lamps) { const l = new THREE.PointLight(0xffc27a, power, 9); l.position.set(x, y, z); scene.add(l); }
  const tick = []; // moving things: (t) => …
  let t = 0;
  const done = (extra) => {
    b.flush(scene);
    return {
      scene, products: [], colliders, seats, clerk: null, trainer: null, barkeep: null, turntable: null, tv: null,
      room: ROOM, exit: { x: 0, z: d / 2 - 0.9 }, noExit: false, stations: {},
      animate: (dt) => { t += dt; for (const fn of tick) fn(t); },
      camBlocked: (x, z) => Math.abs(x) > w / 2 - 0.45 || Math.abs(z) > d / 2 - 0.45,
      villageRoom: extra,
    };
  };
  const present = (x, z, s, i, y = 0) => {
    const [c, r] = [[RED, '#f2c230'], [GREEN, '#ffffff'], ['#2f6fd6', '#f2c230'], [GOLD, RED], ['#ffffff', RED], ['#8a3ad2', '#ffffff']][i % 6], ry = i * 1.3;
    b.box(s, s, s, x, y + s / 2, z, c, { ry });
    b.box(s + 0.01, s + 0.01, 0.06, x, y + s / 2, z, r, { ry }); b.box(0.06, s + 0.02, s + 0.01, x, y + s / 2, z, r, { ry });
    for (const k of [-1, 1]) b.add(new THREE.SphereGeometry(s * 0.16, 7, 5), r, x + k * s * 0.13, y + s * 1.06, z, { sx: 1.2, sy: 0.7 });
  };
  const tree = (x, z, scale, n = 7) => {
    const g = new THREE.Group();
    buildTree(g, 'xo-ball,xo-star,xo-cane|xl-color');
    g.scale.setScalar(scale); g.position.set(x, 0, z); scene.add(g);
    block(x, z, 1.5, 1.5);
    for (let i = 0; i < n; i++) { const a = i * 1.05; present(x + Math.cos(a) * 1.25, z + Math.sin(a) * 1.25, 0.32 + (i % 3) * 0.1, i); }
  };
  const rug = (x, z, rx, rz, c = '#a3172a', edge = '#f0d9a8') => { for (const [k, col, y] of [[1, edge, 0.012], [0.93, c, 0.018], [0.6, edge, 0.022], [0.55, c, 0.026]]) b.add(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), col, x, y, z, { sx: rx * k, sz: rz * k }); };
  const sack = (x, z, s, c = '#c9ab7c') => { b.add(new THREE.SphereGeometry(s, 12, 9), c, x, s * 0.82, z, { sy: 1.1 }); b.add(new THREE.CylinderGeometry(s * 0.5, s * 0.34, s * 0.42, 10), c, x, s * 1.95, z); b.add(new THREE.TorusGeometry(s * 0.36, s * 0.07, 6, 14).rotateX(Math.PI / 2), RED, x, s * 1.76, z); block(x, z, s * 1.7, s * 1.7); };
  return { scene, b, f, w, d, h, block, seats, tick, done, present, tree, rug, sack };
}

// ---- Santa's office: his chair on a low stage, the fire, the great clock ----
function office(store, ROOM) {
  const R = logRoom(ROOM, { windows: [[-7.5, 1.6, Math.PI / 2], [7.5, 2.4, -Math.PI / 2], [-4.4, 5.5, Math.PI], [4.4, 5.5, Math.PI]], lamps: [[0, 3.4, -1.5, 11], [4.4, 1.0, -3.9, 7]] });
  const { b, f, w, d, h, scene, block, seats, tick } = R, back = -d / 2;
  R.rug(0, 0.4, 2.7, 1.9);
  b.box(1.5, 0.012, 3, 0, 0.008, 3.2, '#a3172a'); // the runner from the door
  // The stage, his chair (carved, high-backed, red) and a guests' bench on each side of it.
  b.box(6.2, 0.16, 2.6, 0, 0.08, back + 1.6, WOOD.trim); b.box(6.0, 0.02, 2.4, 0, 0.17, back + 1.6, '#8a1222');
  const cz = back + 1.35;
  b.box(1.35, 0.5, 1.0, 0, 0.42, cz, WOOD.dark); b.box(1.1, 0.16, 0.85, 0, 0.7, cz + 0.06, RED);
  b.box(1.4, 2.1, 0.2, 0, 1.3, cz - 0.45, WOOD.dark); b.box(1.05, 1.5, 0.12, 0, 1.45, cz - 0.33, RED);
  b.add(new THREE.CylinderGeometry(0.7, 0.7, 0.2, 24, 1, false, 0, Math.PI).rotateX(-Math.PI / 2), WOOD.dark, 0, 2.35, cz - 0.45);
  b.add(new THREE.SphereGeometry(0.13, 10, 8), GOLD, 0, 2.62, cz - 0.33);
  for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(0.035, 6, 5), GOLD, -0.4 + (i % 3) * 0.4, 1.2 + Math.floor(i / 3) * 0.5, cz - 0.26);
  for (const s of [-1, 1]) { b.box(0.2, 0.75, 1.0, s * 0.68, 0.62, cz + 0.05, WOOD.dark); b.box(0.24, 0.08, 1.05, s * 0.68, 1.02, cz + 0.05, RED); b.add(new THREE.SphereGeometry(0.12, 9, 7), GOLD, s * 0.68, 1.08, cz + 0.58); }
  block(0, cz - 0.1, 1.7, 0.9);
  seats.push({ x: 0, z: cz + 0.15, y: 0.34, ry: 0, stand: [0, cz + 1.6] }); // anyone may try it while he's in Seoul
  for (const s of [-1, 1]) {
    b.box(1.5, 0.12, 0.6, s * 2.05, 0.6, cz, '#c98b4f'); b.box(1.5, 0.6, 0.1, s * 2.05, 1.0, cz - 0.32, '#c98b4f');
    for (const k of [-0.6, 0.6]) b.box(0.12, 0.4, 0.5, s * 2.05 + k, 0.36, cz, WOOD.dark);
    for (const k of [-0.36, 0.36]) seats.push({ x: s * 2.05 + k, z: cz + 0.05, y: 0.2, ry: 0, stand: [s * 2.05 + k, cz + 1.5] });
    block(s * 2.05, cz - 0.1, 1.5, 0.6);
    // Lanterns at the stage's corners.
    b.add(new THREE.CylinderGeometry(0.05, 0.09, 1.7, 8), WOOD.dark, s * 3.0, 0.85, back + 2.7); b.add(new THREE.CylinderGeometry(0.17, 0.14, 0.36, 6), '#ffcf7a', s * 3.0, 1.88, back + 2.7, { basic: true }); b.add(new THREE.ConeGeometry(0.24, 0.2, 6), WOOD.dark, s * 3.0, 2.16, back + 2.7);
    block(s * 3.0, back + 2.7, 0.3, 0.3);
  }
  scene.add(plane(textSign('🎅 SANTA CLAUS', '산타클로스 · Joulupukki', { bg: GREEN, w: 640 }), 3.2, 0.8, 0, 3.3, back + 0.24));
  // The stone fireplace: stockings, a wreath, wood beside it.
  const fx = 5.1, fz = back + 0.6;
  b.box(2.7, 1.7, 0.9, fx, 0.85, fz, WOOD.stone); b.box(1.7, h - 1.7, 0.7, fx, 1.7 + (h - 1.7) / 2, fz - 0.1, WOOD.stone);
  for (let i = 0; i < 26; i++) { const y = 0.18 + Math.floor(i / 4) * 0.62, x = fx - 1.0 + (i % 4) * 0.66 + (Math.floor(i / 4) % 2) * 0.16; if (y < 1.6 ? Math.abs(x - fx) > 0.8 : Math.abs(x - fx) < 0.62) b.box(0.5, 0.34, 0.06, x, y, fz + (y < 1.6 ? 0.45 : 0.27), i % 2 ? WOOD.stone2 : '#aaa39c'); }
  b.box(1.4, 1.05, 0.1, fx, 0.62, fz + 0.42, '#1a1518'); b.box(3.0, 0.16, 1.15, fx, 1.76, fz + 0.06, WOOD.dark);
  [RED, GREEN, RED, GOLD].forEach((c, i) => { const x = fx - 1.05 + i * 0.7; b.box(0.2, 0.42, 0.07, x, 1.42, fz + 0.6, c); b.box(0.32, 0.16, 0.07, x + 0.06, 1.2, fz + 0.6, c); b.box(0.24, 0.11, 0.09, x, 1.62, fz + 0.6, CREAM); });
  wreathOn(f, fx, 2.75, fz + 0.32, 0.42);
  block(fx, fz, 3.0, 1.2);
  for (let i = 0; i < 9; i++) b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.7, 8).rotateX(Math.PI / 2), i % 2 ? '#a9733f' : '#8a5a34', 7.0 - (i % 3) * 0.23, 0.12 + Math.floor(i / 3) * 0.21, fz + 0.1);
  for (const [k, c] of [[-0.3, '#5a3422'], [0.3, '#6b4327']]) b.add(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 8).rotateZ(Math.PI / 2 + k * 0.5), c, fx, 0.22, fz + 0.52);
  const flames = [[-0.25, 0.42, '#ff7a2a'], [0.22, 0.5, '#ff9a3a'], [0, 0.62, '#ffc04a']].map(([x, s, c]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.17, s, 7).translate(0, s / 2, 0), new THREE.MeshBasicMaterial({ color: c })); m.position.set(fx + x, 0.24, fz + 0.52); scene.add(m); return m; });
  tick.push((t) => flames.forEach((m, i) => { m.scale.set(1, 0.85 + Math.sin(t * (11 + i * 2.3) + i) * 0.18, 1); }));
  // Tree and presents in the other corner; his sack.
  R.tree(-5.3, back + 1.9, 2.0); R.sack(-3.75, back + 0.85, 0.5, '#a3172a');
  // The great clock on the west wall: brass wheels and a slow pendulum.
  const k = frame(b, -w / 2 + 0.3, -0.9, Math.PI / 2);
  k.box(2.0, 3.7, 0.3, 0, 1.85, 0, WOOD.dark); k.box(1.6, 1.8, 0.06, 0, 1.15, 0.16, '#2b1a10');
  k.add(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 28).rotateX(Math.PI / 2), GOLD, 0, 2.85, 0.17); k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 28).rotateX(Math.PI / 2), CREAM, 0, 2.85, 0.18);
  for (let i = 0; i < 12; i++) k.box(0.04, i % 3 ? 0.08 : 0.15, 0.02, Math.sin(i * Math.PI / 6) * 0.52, 2.85 + Math.cos(i * Math.PI / 6) * 0.52, 0.24, '#2a2320', { rz: -i * Math.PI / 6 });
  k.box(0.05, 0.36, 0.02, -0.09, 3.0, 0.25, '#2a2320', { rz: 0.55 }); k.box(0.04, 0.5, 0.02, 0.02, 3.08, 0.26, RED, { rz: -0.06 });
  block(-w / 2 + 0.3, -0.9, 0.6, 2.1);
  const gear = (r, n, c) => { const gb = new Batch(), g = new THREE.Group(); gb.add(new THREE.TorusGeometry(r, r * 0.13, 6, 24), c); for (let i = 0; i < n; i++) gb.box(r * 0.2, r * 0.24, 0.05, Math.cos(i / n * 6.283) * r * 1.15, Math.sin(i / n * 6.283) * r * 1.15, 0, c, { rz: i / n * 6.283 }); for (let i = 0; i < 3; i++) gb.box(r * 1.9, r * 0.12, 0.04, 0, 0, 0, c, { rz: i * Math.PI / 3 }); gb.flush(g); scene.add(g); g.rotation.order = 'YXZ'; g.rotation.y = Math.PI / 2; return g; };
  const g1 = gear(0.34, 12, GOLD), g2 = gear(0.22, 8, '#b8742e');
  g1.position.set(-w / 2 + 0.54, 1.5, -1.3 + 0.1); g2.position.set(-w / 2 + 0.54, 1.12, -0.62);
  const pend = new THREE.Group(), pb = new Batch();
  pb.box(0.04, 1.35, 0.04, 0, -0.68, 0, '#b8742e'); pb.add(new THREE.CylinderGeometry(0.21, 0.21, 0.07, 20).rotateZ(Math.PI / 2), GOLD, 0, -1.4, 0); pb.flush(pend);
  pend.position.set(-w / 2 + 0.62, 2.05, -0.9); scene.add(pend);
  tick.push((t) => { pend.rotation.x = Math.sin(t * 1.6) * 0.3; g1.rotation.z = t * 0.35; g2.rotation.z = -t * 0.53; });
  // East wall: shelves of name books, by year; before it the great book on its stand.
  const sh = frame(b, w / 2 - 0.42, -1.2, -Math.PI / 2);
  sh.box(2.8, 2.8, 0.06, 0, 1.4, -0.2, WOOD.dark);
  for (let y = 0; y < 5; y++) { sh.box(2.8, 0.06, 0.4, 0, 0.12 + y * 0.66, 0, WOOD.trim); if (y < 4) for (let i = 0; i < 17; i++) { const t2 = rnd(y * 20 + i), bh = 0.38 + t2 * 0.16; sh.box(0.12, bh, 0.26, -1.25 + i * 0.156, 0.15 + y * 0.66 + bh / 2, 0, [RED, GREEN, '#2f5a8a', '#8a5a34', GOLD][Math.floor(t2 * 4.99)]); } }
  for (const s of [-1, 1]) sh.box(0.08, 2.86, 0.42, s * 1.4, 1.43, 0, WOOD.trim);
  block(w / 2 - 0.42, -1.2, 0.6, 2.9);
  const book = { x: 5.0, z: 0.4 };
  b.add(new THREE.CylinderGeometry(0.09, 0.14, 1.0, 9), WOOD.dark, book.x, 0.5, book.z); b.add(new THREE.CylinderGeometry(0.36, 0.42, 0.08, 14), WOOD.dark, book.x, 0.04, book.z);
  b.box(1.1, 0.06, 0.75, book.x, 1.05, book.z, WOOD.trim, { rx: 0.4 });
  for (const s of [-1, 1]) { b.box(0.48, 0.09, 0.62, book.x + s * 0.245, 1.12, book.z, CREAM, { rx: 0.4, rz: s * 0.05 }); for (let i = 0; i < 5; i++) b.box(0.34, 0.006, 0.02, book.x + s * 0.245, 1.215 - i * 0.038, book.z - 0.16 + i * 0.09, '#7a6a58', { rx: 0.4 }); }
  block(book.x, book.z, 0.9, 0.7);
  // The table with his note, cookies and milk.
  const note = { x: -4.4, z: 2.2 };
  b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 22), '#c98b4f', note.x, 0.76, note.z); b.add(new THREE.CylinderGeometry(0.09, 0.2, 0.74, 9), WOOD.dark, note.x, 0.37, note.z);
  b.box(0.34, 0.01, 0.26, note.x - 0.2, 0.8, note.z + 0.12, CREAM, { ry: 0.2 }); b.add(new THREE.CylinderGeometry(0.2, 0.17, 0.03, 18), '#ffffff', note.x + 0.22, 0.81, note.z + 0.12);
  for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 10), '#b8742e', note.x + 0.22 + Math.cos(i * 1.4) * 0.09, 0.84 + (i === 4 ? 0.025 : 0), note.z + 0.12 + Math.sin(i * 1.4) * 0.09);
  b.add(new THREE.CylinderGeometry(0.06, 0.05, 0.18, 12), '#ffffff', note.x, 0.88, note.z - 0.22);
  block(note.x, note.z, 1.1, 1.1);
  return R.done({ kind: 'office', note, book, host: { x: 1.9, z: back + 3.5, ry: -0.25 }, santa: { x: 1.15, z: back + 3.3, ry: 0 } });
}

// ---- the souvenir shop: hats and scarves on the walls, an elf at the till ----
const elfHat = (b, x, y, z) => { b.add(new THREE.ConeGeometry(0.17, 0.42, 10), '#2f8f4a', x, y + 0.27, z); b.add(new THREE.TorusGeometry(0.16, 0.05, 6, 14).rotateX(Math.PI / 2), RED, x, y + 0.06, z); b.add(new THREE.SphereGeometry(0.045, 7, 5), GOLD, x, y + 0.5, z); };
const beanie = (b, x, y, z, c = '#2f6fb6') => { b.add(new THREE.SphereGeometry(0.19, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2), c, x, y + 0.08, z, { sy: 1.1 }); b.add(new THREE.TorusGeometry(0.175, 0.05, 6, 14).rotateX(Math.PI / 2), '#f8fbff', x, y + 0.06, z); b.add(new THREE.SphereGeometry(0.07, 8, 6), '#f8fbff', x, y + 0.33, z); };
const deerToy = (b, x, y, z, s = 1) => { const c = '#9a6a42'; b.add(new THREE.SphereGeometry(0.15 * s, 10, 8), c, x, y + 0.15 * s, z, { sy: 1.05 }); b.add(new THREE.SphereGeometry(0.115 * s, 10, 8), c, x, y + 0.38 * s, z + 0.03 * s); b.add(new THREE.SphereGeometry(0.035 * s, 7, 5), RED, x, y + 0.36 * s, z + 0.15 * s); for (const k of [-1, 1]) { b.add(new THREE.SphereGeometry(0.016 * s, 5, 4), '#1d1b22', x + k * 0.045 * s, y + 0.42 * s, z + 0.135 * s); b.box(0.022 * s, 0.17 * s, 0.022 * s, x + k * 0.07 * s, y + 0.53 * s, z, '#5a3a24', { rz: -k * 0.4 }); b.box(0.022 * s, 0.09 * s, 0.022 * s, x + k * 0.13 * s, y + 0.56 * s, z, '#5a3a24', { rz: -k * 1.1 }); b.add(new THREE.SphereGeometry(0.055 * s, 7, 5), '#7a5232', x + k * 0.1 * s, y + 0.05 * s, z + 0.1 * s); } };
function shop(store, ROOM) {
  const R = logRoom(ROOM, { floor: '#c08d5c', windows: [[-4.1, 4.75, Math.PI], [4.1, 4.75, Math.PI]], lamps: [[0, 3.2, 0, 12]] });
  const { b, f, w, d, scene, block } = R, back = -d / 2;
  R.rug(0, 1.0, 1.9, 1.4, GREEN);
  // The counter in front of the back wall: red panels, a till, a bell, wrapping paper.
  const cx = 1.4, cz = back + 2.1;
  b.box(4.2, 1.0, 0.8, cx, 0.5, cz, '#a9733f'); b.box(4.4, 0.08, 0.95, cx, 1.04, cz, WOOD.dark);
  for (let i = 0; i < 5; i++) b.box(0.7, 0.7, 0.04, cx - 1.64 + i * 0.82, 0.5, cz + 0.41, i % 2 ? GREEN : RED);
  b.box(0.55, 0.3, 0.42, cx + 1.4, 1.23, cz, '#273038'); b.box(0.5, 0.3, 0.05, cx + 1.4, 1.5, cz - 0.08, '#6db8f2', { rx: 0.25 });
  b.add(new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), GOLD, cx + 0.8, 1.08, cz + 0.2);
  [RED, GREEN, GOLD].forEach((c, i) => b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 10).rotateZ(Math.PI / 2), c, cx - 1.4, 1.14 + (i === 2 ? 0.1 : 0), cz - 0.1 + (i === 2 ? 0.06 : i * 0.13)));
  R.present(cx - 0.5, cz, 0.3, 0, 1.08); R.present(cx - 0.1, cz + 0.05, 0.22, 2, 1.08);
  block(cx, cz, 4.4, 0.95);
  // Wall shelves: [x, z, ry, length] and what stands on each board.
  const shelf = (x, z, ry, len, boards) => {
    const sb = new Batch(), g = new THREE.Group();
    sb.box(len, 2.5, 0.05, 0, 1.4, -0.2, '#7a4e32');
    for (const s of [-1, 1]) sb.box(0.08, 2.6, 0.46, s * len / 2, 1.3, 0, WOOD.dark);
    boards.forEach((put, k) => { const y = 0.35 + k * 0.72; sb.box(len, 0.06, 0.46, 0, y, 0, WOOD.trim); const n = Math.floor(len / 0.5); for (let i = 0; i < n; i++) put(sb, -len / 2 + (i + 0.5) * len / n, y + 0.03, 0.02, i); });
    sb.box(len + 0.1, 0.08, 0.5, 0, 2.64, 0, WOOD.dark);
    sb.flush(g); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const side = Math.abs(Math.sin(ry)) > 0.5; block(x, z, side ? 0.6 : len, side ? len : 0.6);
  };
  const folded = (q, x, y, z, i) => { for (let k = 0; k < 3; k++) q.box(0.34, 0.09, 0.3, x, y + 0.05 + k * 0.095, z, [RED, '#f2efe6', GREEN, '#2f6fb6'][(i + k) % 4]); };
  const mug = (q, x, y, z, i) => { q.add(new THREE.CylinderGeometry(0.09, 0.08, 0.2, 12), [RED, '#ffffff', GREEN, '#2f6fb6'][i % 4], x, y + 0.1, z); q.add(new THREE.TorusGeometry(0.055, 0.016, 5, 10), [RED, '#ffffff', GREEN, '#2f6fb6'][i % 4], x + 0.11, y + 0.1, z); };
  const globe = (q, x, y, z, i) => { q.add(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 14), WOOD.dark, x, y + 0.045, z); q.add(new THREE.SphereGeometry(0.13, 12, 9), '#bfe0f5', x, y + 0.2, z); q.add(new THREE.ConeGeometry(0.06, 0.13, 7), '#ffffff', x, y + 0.2, z + 0.09); q.box(0.05, 0.05, 0.02, x, y + 0.13, z + 0.125, i % 2 ? RED : GREEN); };
  shelf(-w / 2 + 0.5, -0.6, Math.PI / 2, 5.2, [folded, (q, x, y, z, i) => deerToy(q, x, y, z, i % 2 ? 0.9 : 1), elfHat, (q, x, y, z, i) => beanie(q, x, y, z, i % 2 ? '#2f6fb6' : RED)]);
  shelf(w / 2 - 0.5, -0.2, -Math.PI / 2, 4.6, [folded, mug, globe, (q, x, y, z, i) => (i % 2 ? elfHat : beanie)(q, x, y, z)]);
  shelf(cx, back + 0.45, 0, 4.4, [folded, mug, globe, (q, x, y, z, i) => deerToy(q, x, y, z, 0.95)]);
  // Scarves on a rail by the tree; a middle table with the best sellers; candy canes in a barrel.
  R.tree(-5.0, back + 1.15, 1.45, 5);
  const rx = -2.55, rz = back + 0.62;
  for (const s of [-0.85, 0.85]) b.box(0.07, 1.8, 0.07, rx + s, 0.9, rz, WOOD.dark);
  b.box(1.8, 0.06, 0.06, rx, 1.8, rz, WOOD.dark);
  for (let i = 0; i < 6; i++) { const x = rx - 0.68 + i * 0.27, c = [RED, '#2f6fb6', GREEN][i % 3]; b.box(0.19, 1.1, 0.05, x, 1.27, rz + 0.05, c); for (let j = 0; j < 4; j++) b.box(0.195, 0.07, 0.055, x, 0.85 + j * 0.25, rz + 0.05, '#f8fbff'); b.box(0.19, 0.09, 0.02, x, 0.68, rz + 0.05, '#f8fbff'); }
  block(rx, rz, 1.9, 0.4);
  const tx = -2.2, tz = 0.5;
  b.add(new THREE.CylinderGeometry(0.85, 0.85, 0.07, 26), '#c98b4f', tx, 0.78, tz); b.add(new THREE.CylinderGeometry(0.86, 0.95, 0.5, 26, 1, true), RED, tx, 0.52, tz); b.add(new THREE.CylinderGeometry(0.12, 0.3, 0.75, 10), WOOD.dark, tx, 0.38, tz);
  b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 18), CREAM, tx, 0.93, tz);
  elfHat(b, tx, 1.06, tz); for (let i = 0; i < 6; i++) { const a = i * 1.05, x = tx + Math.cos(a) * 0.6, z = tz + Math.sin(a) * 0.6; (i % 2 ? beanie : deerToy)(b, x, 0.82, z); }
  block(tx, tz, 1.6, 1.6);
  const bx = 3.0, bz = 2.6;
  b.add(new THREE.CylinderGeometry(0.36, 0.3, 0.75, 14), '#a9733f', bx, 0.38, bz); for (const y of [0.15, 0.6]) b.add(new THREE.TorusGeometry(0.355, 0.025, 5, 18).rotateX(Math.PI / 2), '#5a5f66', bx, y, bz);
  for (let i = 0; i < 9; i++) { const a = i * 0.7, x = bx + Math.cos(a) * 0.2, z = bz + Math.sin(a) * 0.2; b.box(0.04, 0.5, 0.04, x, 0.95, z, i % 2 ? RED : '#ffffff'); b.add(new THREE.TorusGeometry(0.06, 0.02, 5, 8, Math.PI), i % 2 ? '#ffffff' : RED, x + 0.06, 1.2, z); }
  block(bx, bz, 0.75, 0.75);
  scene.add(plane(textSign('🎁 SOUVENIRS', '기념품 · ROVANIEMI', { bg: GREEN, w: 640 }), 3, 0.75, cx, 3.2, back + 0.24));
  wreathOn(f, -2.55, 2.6, back + 0.28, 0.34);
  return R.done({ kind: 'gift', counter: { x: cx, z: cz + 1.2 }, table: { x: tx, z: tz }, host: { x: cx, z: cz - 0.8, ry: 0 } });
}

// ---- Santa's main post office: the letter wall, two mailboxes, the writing desk ----
function post(store, ROOM) {
  const R = logRoom(ROOM, { logs: ['#c79a66', '#b5854f'], windows: [[-8.5, 1.9, Math.PI / 2], [8.5, 2.9, -Math.PI / 2], [-5, 5.75, Math.PI], [5, 5.75, Math.PI]], lamps: [[-4, 3.4, -1, 9], [4, 3.4, -1, 9]] });
  const { b, f, w, d, scene, block, seats } = R, back = -d / 2;
  const inst = []; // the letters: [x, y, z, ry, rz, colour]
  R.rug(0, 1.5, 2.2, 1.5, '#1f4a7a');
  // The counter, elves behind it: scales, a stamp, parcels.
  const cz = back + 2.6;
  b.box(6.4, 1.02, 0.85, 0, 0.51, cz, '#a23626'); b.box(6.6, 0.08, 1.0, 0, 1.06, cz, WOOD.dark);
  for (let i = 0; i < 7; i++) b.box(0.62, 0.62, 0.04, -2.64 + i * 0.88, 0.52, cz + 0.44, CREAM);
  for (let i = 0; i < 7; i++) b.add(new THREE.CircleGeometry(0.17, 16), i % 2 ? '#1f4a7a' : RED, -2.64 + i * 0.88, 0.52, cz + 0.465);
  b.box(0.5, 0.12, 0.4, -2.4, 1.16, cz, '#5a5f66'); b.box(0.44, 0.03, 0.36, -2.4, 1.26, cz, '#dfe5ec'); R.present(-2.4, cz, 0.26, 3, 1.28);
  b.add(new THREE.CylinderGeometry(0.09, 0.11, 0.1, 12), '#2a2320', 0.2, 1.15, cz + 0.05); b.add(new THREE.CylinderGeometry(0.03, 0.045, 0.2, 10), WOOD.trim, 0.2, 1.3, cz + 0.05); b.add(new THREE.SphereGeometry(0.05, 8, 6), RED, 0.2, 1.42, cz + 0.05);
  b.box(0.3, 0.03, 0.22, 0.55, 1.115, cz + 0.05, '#1f4a7a');
  b.box(0.55, 0.36, 0.42, 2.4, 1.28, cz, '#c98b4f'); b.box(0.57, 0.05, 0.12, 2.4, 1.3, cz, '#e9d3a8'); b.box(0.36, 0.26, 0.32, 2.35, 1.59, cz, '#d9a86a');
  for (let i = 0; i < 14; i++) inst.push([1.2 + (i % 2) * 0.03, 1.115 + i * 0.013, cz, 0, 0, i, true]);
  block(0, cz, 6.6, 1.0);
  // The wall of pigeonholes, by country, half full of letters.
  const N = 14, M = 5, pw = 0.58, ph = 0.42, px = -N * pw / 2, py = 0.95;
  b.box(N * pw + 0.16, M * ph + 0.16, 0.06, 0, py + M * ph / 2, back + 0.24, WOOD.dark);
  for (let i = 0; i <= N; i++) b.box(0.04, M * ph, 0.34, px + i * pw, py + M * ph / 2, back + 0.42, WOOD.trim);
  for (let j = 0; j <= M; j++) b.box(N * pw + 0.04, 0.04, 0.34, 0, py + j * ph, back + 0.42, WOOD.trim);
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) for (let k = 0, n = Math.floor(rnd(i * 9 + j) * 6); k < n; k++) inst.push([px + (i + 0.5) * pw + (rnd(i + j * 3 + k) - 0.5) * 0.14, py + j * ph + 0.12, back + 0.34 + k * 0.045, 0, (rnd(k + i * 7) - 0.5) * 0.24, i + j + k]);
  b.box(N * pw + 0.2, 0.6, 0.5, 0, 0.5, back + 0.42, '#a9733f');
  for (let i = 0; i < 7; i++) { b.box(1.08, 0.46, 0.03, px + 0.58 + i * 1.16, 0.5, back + 0.68, '#c08a55'); b.add(new THREE.SphereGeometry(0.045, 7, 5), GOLD, px + 0.58 + i * 1.16, 0.5, back + 0.71); }
  block(0, back + 0.4, N * pw + 0.3, 0.8);
  scene.add(plane(textSign("📮 SANTA CLAUS' MAIN POST OFFICE", '산타클로스 중앙우체국 · 96930 ARCTIC CIRCLE', { bg: RED, w: 1024, h: 150 }), 6.4, 0.94, 0, 3.72, back + 0.24));
  // The letter wall, west: children's letters pinned up, a few to read.
  const lw = frame(b, -w / 2 + 0.24, -1.6, Math.PI / 2);
  lw.box(4.6, 2.3, 0.06, 0, 1.75, 0, '#c9a06a'); for (const s of [-1, 1]) { lw.box(4.8, 0.1, 0.1, 0, 1.75 + s * 1.18, 0.02, WOOD.dark); lw.box(0.1, 2.46, 0.1, s * 2.35, 1.75, 0.02, WOOD.dark); }
  for (let i = 0; i < 32; i++) { const x = -1.95 + (i % 8) * 0.555 + (rnd(i) - 0.5) * 0.1, y = 0.98 + Math.floor(i / 8) * 0.52 + (rnd(i + 40) - 0.5) * 0.08, big = i % 3 === 0, rz = (rnd(i + 80) - 0.5) * 0.24, c = ['#fffaf0', '#ffe9ef', '#e6f2ff', '#fff3c9', '#e9f7e4'][i % 5]; lw.box(big ? 0.4 : 0.34, big ? 0.46 : 0.38, 0.012, x, y, 0.045 + (i % 2) * 0.008, c, { rz }); for (let k = 0; k < 3; k++) lw.box(0.22, 0.016, 0.006, x, y + 0.06 - k * 0.07, 0.062, ['#4a5a8a', '#a33a4a', '#3a7a4a'][i % 3], { rz }); lw.add(new THREE.SphereGeometry(0.024, 6, 5), i % 2 ? RED : GREEN, x, y + 0.15, 0.07); }
  scene.add(plane(textSign('💌 LETTERS TO SANTA', '1985년부터 198개 나라에서 1,500만 통 넘게 · 15 million+ letters', { bg: '#1f4a7a', w: 1024, h: 170 }), 4.2, 0.7, -w / 2 + 0.26, 3.35, -1.6, Math.PI / 2));
  for (const [x, z, s] of [[-7.6, 1.0, 0.42], [-7.1, -4.6, 0.5], [-6.0, -4.9, 0.42]]) R.sack(x, z, s);
  for (let i = 0; i < 12; i++) inst.push([-7.1 + (rnd(i) - 0.5) * 0.5, 1.16 + rnd(i + 9) * 0.14, -4.6 + (rnd(i + 5) - 0.5) * 0.5, i, 0.5, i]);
  // The two boxes: yellow goes today, red waits for next Christmas (as in the real one).
  const boxAt = (x, z, ry, c, dark, text, sub) => {
    const q = frame(b, x, z, ry);
    q.box(0.95, 1.35, 0.75, 0, 0.75, 0, c); q.add(new THREE.CylinderGeometry(0.375, 0.375, 0.95, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2), c, 0, 1.42, 0);
    q.box(0.62, 0.07, 0.03, 0, 1.3, 0.385, '#2a2320'); q.box(0.7, 0.4, 0.02, 0, 0.75, 0.385, CREAM); q.box(1.05, 0.12, 0.85, 0, 0.06, 0, dark); q.box(0.75, 0.1, 0.1, 0, 1.42, 0.38, dark);
    q.add(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 14).rotateX(Math.PI / 2), GOLD, 0, 0.75, 0.4);
    block(x, z, 0.95, 1.05);
    scene.add(plane(textSign(text, sub, { bg: dark, w: 640, h: 190 }), 1.7, 0.5, x + Math.sin(ry) * 0.05, 2.3, z + Math.cos(ry) * 0.05, ry));
    q.box(0.06, 0.7, 0.06, 0, 2.0, -0.05, WOOD.dark);
  };
  const ex = w / 2 - 0.8;
  boxAt(ex, -0.75, -Math.PI / 2, '#f2c230', '#9a6a12', 'SENT TODAY', '노란 통 · 오늘 바로 보내기');
  boxAt(ex, 1.1, -Math.PI / 2, RED, '#7a0f1e', 'FOR CHRISTMAS', '빨간 통 · 크리스마스에 맞춰');
  // The writing desk with stools: the postcard maker. And racks of cards by it.
  const desk = { x: 4.7, z: 1.3 };
  b.box(2.6, 0.08, 1.1, desk.x, 0.8, desk.z, '#c98b4f'); for (const s of [-1, 1]) for (const k of [-1, 1]) b.box(0.1, 0.78, 0.1, desk.x + s * 1.18, 0.39, desk.z + k * 0.43, WOOD.dark);
  for (const [x, z, ry] of [[-0.8, 0.2, 0.2], [0, 0.22, -0.1], [0.85, 0.2, 0.15], [0.35, -0.25, 0.7]]) { b.box(0.36, 0.01, 0.25, desk.x + x, 0.85, desk.z + z, CREAM, { ry }); b.box(0.06, 0.012, 0.07, desk.x + x + 0.12, 0.852, desk.z + z - 0.07, RED, { ry }); }
  b.add(new THREE.CylinderGeometry(0.08, 0.07, 0.17, 10), GREEN, desk.x - 0.35, 0.92, desk.z - 0.3); for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.01, 0.01, 0.26, 5), [RED, '#1f4a7a', GOLD, GREEN][i], desk.x - 0.35 + (i - 1.5) * 0.03, 1.08, desk.z - 0.3, { rz: (1.5 - i) * 0.16 });
  block(desk.x, desk.z, 2.6, 1.1);
  for (const x of [-0.8, 0, 0.8]) { b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 14), RED, desk.x + x, 0.46, desk.z + 1.0); b.add(new THREE.CylinderGeometry(0.05, 0.16, 0.44, 8), WOOD.dark, desk.x + x, 0.22, desk.z + 1.0); seats.push({ x: desk.x + x, z: desk.z + 1.0, y: 0.04, ry: Math.PI, stand: [desk.x + x, desk.z + 1.7] }); }
  const kx = 7.4, kz = -3.6; // the card rack
  b.box(1.5, 1.9, 0.08, kx, 1.05, kz - 0.1, WOOD.dark, { rx: -0.12 });
  for (let j = 0; j < 4; j++) { b.box(1.4, 0.05, 0.14, kx, 0.42 + j * 0.42, kz + 0.04 - j * 0.045, WOOD.trim); for (let i = 0; i < 4; i++) { const c = ['#2b4a86', '#1f7a5a', '#b8402f', '#e6b45a'][(i + j) % 4], x = kx - 0.51 + i * 0.34, y = 0.58 + j * 0.42, z = kz + 0.03 - j * 0.045; b.box(0.29, 0.22, 0.02, x, y, z, '#ffffff', { rx: -0.12 }); b.box(0.25, 0.18, 0.022, x, y, z + 0.003, c, { rx: -0.12 }); b.add(new THREE.ConeGeometry(0.05, 0.1, 4), '#ffffff', x, y - 0.03, z + 0.02); } }
  block(kx, kz, 1.6, 0.7);
  // Parcels stacked for the sleigh; the tree by the door.
  for (const [x, z, s, y, i] of [[4.7, -4.6, 0.7, 0, 0], [5.45, -4.7, 0.6, 0, 1], [4.95, -4.65, 0.5, 0.7, 2], [5.5, -4.65, 0.4, 0.6, 3], [4.95, -4.65, 0.32, 1.2, 4]]) R.present(x, z, s, i, y);
  block(5.05, -4.65, 1.6, 0.9);
  R.tree(-4.6, 3.7, 1.5, 6);
  wreathOn(f, -5.6, 2.7, back + 0.28, 0.4);
  // The letters themselves: one instanced envelope.
  const eb = new THREE.BoxGeometry(0.26, 0.18, 0.012), im = new THREE.InstancedMesh(eb, new THREE.MeshLambertMaterial({ color: '#ffffff' }), inst.length), o = new THREE.Object3D(), c = new THREE.Color(), COLS = ['#fffaf0', '#f6d9d9', '#dbe9fb', '#fbeebb', '#ffffff', '#dff0da'];
  inst.forEach(([x, y, z, ry, rz, i, flat], n) => { o.position.set(x, y, z); o.rotation.set(flat ? Math.PI / 2 : 0, ry, rz); o.updateMatrix(); im.setMatrixAt(n, o.matrix); im.setColorAt(n, c.set(COLS[i % 6])); });
  scene.add(im);
  return R.done({
    kind: 'post', desk: { x: desk.x, z: desk.z + 1.0 }, boxes: [{ x: ex - 1.0, z: -0.75 }, { x: ex - 1.0, z: 1.1 }], letters: { x: -w / 2 + 1.0, z: -1.6 },
    host: { x: -1.2, z: cz - 0.85, ry: 0 }, sorter: { x: 2.2, z: cz - 0.8, ry: Math.PI - 0.4 }, helper: { x: -5.6, z: -3.4, ry: 0.9 },
  });
}

// ---- the elves' hospital: five beds under knitted blankets, cocoa on the drip stands ----
function clinic(store, ROOM) {
  const R = logRoom(ROOM, { floor: '#c9a27a', logs: ['#efe8d8', '#e0d7c4'], windows: [[-4.3, -4.75, 0, 1.5], [0, -4.75, 0, 1.5], [6.5, 1.2, -Math.PI / 2], [-4.3, 4.75, Math.PI]], lamps: [[-2.2, 3.2, -1.6, 9], [4.2, 3, 0.5, 8]] });
  const { b, f, w, d, scene, block, seats, tick } = R, back = -d / 2, MINT = '#7cc4a4', DEEP = '#2f9a62', bz = back + 1.75, top = 0.55, beds = [], plaid = [RED, DEEP, '#2f6fb6'];
  R.rug(1.9, 1.7, 1.9, 1.35, DEEP, '#f3e6cf');
  // Three along the back wall, two along the front one facing them (each patient a bed
  // of their own, Yozi 12-25). dir -1: the same bed turned round, built in its own frame.
  [[-4.9, 1], [-2.3, 1], [0.3, 1], [4.9, -1], [2.5, -1]].forEach(([bx, dir], i) => {
    const F = dir > 0 ? f : frame(b, 0, 0, Math.PI);
    // The bed: a carved head and foot board, a mattress, a fat pillow, a striped knitted blanket.
    for (const s of [-1, 1]) for (const k of [-0.95, 0.85]) F.box(0.1, 0.5, 0.1, bx + s * 0.46, 0.25, bz + k, WOOD.trim);
    F.box(1.08, 0.2, 1.95, bx, 0.34, bz - 0.05, WOOD.log); F.box(0.96, 0.14, 1.85, bx, 0.48, bz - 0.05, '#ffffff');
    F.box(1.1, 1.05, 0.1, bx, 0.62, bz - 1.04, WOOD.trim); F.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 22, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), WOOD.trim, bx, 1.13, bz - 1.04);
    heartSign(F, bx, 1.22, bz - 1.0, 0.34);
    F.box(1.1, 0.72, 0.1, bx, 0.45, bz + 0.94, WOOD.trim);
    F.add(new THREE.CapsuleGeometry(0.16, 0.44, 5, 14).rotateZ(Math.PI / 2).scale(1, 0.5, 1.1), '#ffffff', bx, 0.58, bz - 0.78);
    F.box(1.02, 0.05, 1.02, bx, top + 0.02, bz + 0.36, plaid[i % 3]);
    for (const s of [-1, 1]) F.box(0.03, 0.26, 1.02, bx + s * 0.52, 0.44, bz + 0.36, plaid[i % 3]);
    for (let j = 0; j < 4; j++) F.box(1.03, 0.055, 0.07, bx, top + 0.021, bz - 0.04 + j * 0.27, '#fdf6e8');
    F.box(1.03, 0.07, 0.2, bx, top + 0.03, bz - 0.2, '#fdf6e8'); // turned down
    // The drip stand: a bag of hot chocolate, with its tube.
    const px = bx + 0.86, pz = bz - 0.7;
    F.add(new THREE.CylinderGeometry(0.025, 0.025, 2, 8), '#b9c4cc', px, 1.0, pz); F.add(new THREE.CylinderGeometry(0.24, 0.28, 0.05, 14), '#8d9aa4', px, 0.03, pz); F.box(0.36, 0.03, 0.03, px, 1.98, pz, '#b9c4cc');
    F.add(new THREE.CapsuleGeometry(0.11, 0.2, 5, 12).scale(1, 1, 0.55), '#7a4a2e', px - 0.13, 1.72, pz); F.add(new THREE.CapsuleGeometry(0.114, 0.05, 5, 12).scale(1, 1, 0.56), '#f3e6cf', px - 0.13, 1.84, pz);
    F.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(px - 0.13, 1.52, pz), new THREE.Vector3(px - 0.1, 0.75, pz + 0.3), new THREE.Vector3(bx + 0.42, 0.66, bz + 0.05)), 10, 0.012, 5), '#c98b5a');
    block(dir * bx, dir * (bz - 0.05), 1.12, 2.05); block(dir * px, dir * pz, 0.4, 0.4);
    const [lx, lz] = lieSpot(bx, bz - 0.8);
    beds.push({ x: dir * lx, z: dir * lz, ry: dir > 0 ? 0 : Math.PI, reach: bz + 0.15 - lz, stand: [dir * (bx + (dir > 0 ? 0.98 : -0.98)), dir * (bz + 0.6)], lie: true });
  });
  seats.push(...beds);
  // Striped curtains on rails between the beds.
  for (const x of [-3.6, -1.0]) { b.box(0.04, 0.04, 2.3, x, 2.35, back + 1.45, '#b9c4cc'); for (let i = 0; i < 7; i++) b.add(new THREE.CylinderGeometry(0.07, 0.085, 1.75, 8), i % 2 ? '#ffffff' : MINT, x, 1.45, back + 0.42 + i * 0.12); }
  // The doctor's desk: a book, a lamp, a jar of candy canes, a stethoscope.
  const dx = 4.4, dz = back + 1.9;
  b.box(2.5, 0.09, 1.0, dx, 0.84, dz, '#c98b4f'); b.box(2.3, 0.72, 0.08, dx, 0.44, dz + 0.36, MINT); for (const s of [-1, 1]) b.box(0.6, 0.78, 0.84, dx + s * 0.86, 0.4, dz - 0.02, '#a9733f');
  heartSign(f, dx, 0.47, dz + 0.36, 0.42);
  b.box(1.2, 0.3, 0.55, dx, 0.15, dz - 0.8, WOOD.trim); // (the step the doctor stands on)
  b.box(0.62, 0.05, 0.42, dx - 0.25, 0.91, dz, CREAM); b.box(0.02, 0.055, 0.42, dx - 0.25, 0.912, dz, WOOD.dark);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.box(0.2, 0.004, 0.012, dx - 0.25 + s * 0.15, 0.938, dz - 0.13 + i * 0.06, '#8d9aa4');
  b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.26, 14), '#dff0f5', dx + 0.8, 1.02, dz); for (let i = 0; i < 5; i++) { const x = dx + 0.8 + Math.cos(i * 1.25) * 0.05, z = dz + Math.sin(i * 1.25) * 0.05; b.box(0.025, 0.36, 0.025, x, 1.1, z, i % 2 ? RED : '#ffffff'); b.add(new THREE.TorusGeometry(0.04, 0.013, 5, 8, Math.PI), i % 2 ? RED : '#ffffff', x + 0.04, 1.28, z); }
  b.add(new THREE.TorusGeometry(0.13, 0.016, 6, 20).rotateX(Math.PI / 2), '#2b3238', dx + 0.35, 0.9, dz + 0.1); b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12), '#c9ced3', dx + 0.35, 0.91, dz + 0.27);
  b.add(new THREE.CylinderGeometry(0.03, 0.1, 0.3, 10), GOLD, dx - 0.95, 1.03, dz); b.add(new THREE.ConeGeometry(0.2, 0.22, 14, 1, true), DEEP, dx - 0.95, 1.27, dz); b.add(new THREE.SphereGeometry(0.07, 8, 6), '#fff0c0', dx - 0.95, 1.2, dz, { basic: true });
  block(dx, dz, 2.6, 1.1);
  // Behind it: shelves of jars, and the letters test with reindeer getting smaller.
  b.box(2.3, 1.9, 0.06, dx + 0.6, 2.05, back + 0.26, '#a9733f');
  for (let j = 0; j < 3; j++) { const y = 1.3 + j * 0.62; b.box(2.3, 0.06, 0.34, dx + 0.6, y, back + 0.42, WOOD.trim); for (let i = 0; i < 6; i++) { const x = dx - 0.36 + i * 0.38, c = [RED, DEEP, GOLD, '#2f6fb6', '#8a3ad2', '#f0862a'][(i + j * 2) % 6], tall = 0.2 + ((i * 7 + j * 3) % 3) * 0.05; b.add(new THREE.CylinderGeometry(0.1, 0.1, tall, 12), c, x, y + 0.03 + tall / 2, back + 0.42); b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), WOOD.dark, x, y + 0.06 + tall, back + 0.42); b.box(0.11, 0.09, 0.02, x, y + 0.03 + tall / 2, back + 0.52, CREAM); } }
  const chart = canvasTex(256, 384, (g) => {
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 384); g.strokeStyle = '#2f9a62'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 374);
    g.textAlign = 'center'; g.fillStyle = '#2b3238';
    [['🎄', 92, 100], ['🎁 ⭐', 62, 178], ['🦌 🔔 ⛄', 42, 240], ['🎅 🧦 🍪 🕯️', 28, 290], ['❄️ 🧣 🍬 🎀 🧤', 18, 328]].forEach(([s, px, y]) => { g.font = `${px}px serif`; g.fillText(s, 128, y); });
  });
  scene.add(plane(new THREE.MeshLambertMaterial({ map: chart }), 1.0, 1.5, -w / 2 + 0.24, 1.9, -0.6, Math.PI / 2));
  // By the door: a stove that glows, a bench, crutches, the tree.
  const sx = w / 2 - 1.0, sz = 3.4;
  b.add(new THREE.CylinderGeometry(0.42, 0.46, 1.0, 18), '#3a4048', sx, 0.62, sz); b.add(new THREE.CylinderGeometry(0.48, 0.48, 0.07, 18), '#2b3036', sx, 1.15, sz); b.add(new THREE.CylinderGeometry(0.11, 0.11, 2.9, 12), '#3a4048', sx, 2.6, sz); b.box(0.06, 0.34, 0.4, sx - 0.43, 0.62, sz, '#ff9a3c', { basic: true }); for (let i = -1; i <= 1; i++) b.box(0.03, 0.36, 0.03, sx - 0.47, 0.62, sz + i * 0.12, '#2b3036');
  const glow = new THREE.PointLight(0xff8a3c, 5, 5); glow.position.set(sx - 1, 0.9, sz); scene.add(glow); tick.push((t) => { glow.intensity = 5 + Math.sin(t * 9) * 0.8 + Math.sin(t * 21) * 0.4; });
  block(sx, sz, 1, 1);
  R.tree(5.5, 0.6, 1.15, 5);
  const bench = [2.6, 3.3].map((x) => ({ x: x + 0.3, z: 4.0, y: 0.02, ry: Math.PI, stand: [x + 0.3, 3.1] }));
  seats.push(...bench);
  b.box(1.9, 0.09, 0.5, 3.25, 0.44, 4.1, '#c98b4f'); for (const s of [-0.8, 0.8]) b.box(0.1, 0.42, 0.42, 3.25 + s, 0.21, 4.1, WOOD.dark); block(3.25, 4.15, 1.9, 0.5);
  scene.add(plane(textSign('ELF HOSPITAL', '엘프 병원 · 코코아 수액 무료', { bg: '#24784e', w: 640 }), 2.8, 0.7, -2.3, 3.3, back + 0.24));
  return R.done({ kind: 'clinic', beds, bench, host: { x: 1.75, z: bz + 0.35, ry: -1.9 }, doctor: { x: dx, z: dz - 0.8, y: 0.3, ry: 0 } });
}

// ---- the lakeside sauna: benches in steps and a stove full of stones (core/arctic-bath.js) ----
function sauna(store, ROOM) {
  const R = logRoom(ROOM, { floor: '#a9764a', logs: ['#d39a60', '#c08650'], windows: [[-ROOM.w / 2, 0.1, Math.PI / 2, 1.3], [2.9, ROOM.d / 2, Math.PI, 1.3]], lamps: [[-2.6, 3.1, -0.4, 9], [2.6, 3.0, 2.4, 7]] });
  return R.done(saunaRoom(R));
}

export const buildVillageRoom = (store, ROOM) => ({ office, gift: shop, post, clinic, sauna })[store.arcticDoor](store, ROOM);
