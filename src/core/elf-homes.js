// Where the elves of Santa Claus Village live and work (Yozi 12-25: "들어갈수
// 없어도 집이랑 엘프주민도 더놓으면좋겟네"): homes to look at, each with its own colours,
// roof and front garden, the toy workshop with its windows full, the
// gingerbread bakery, and the wooden market huts of the wrapping job and the
// fish shop. Built from the parts of core/arctic-houses.js into Batches.
import * as THREE from 'three';
import { WOOD, PITCH, frame, gableRoof, gableWall, pane, door, wreathOn, chimney, stoneFoot, porch, rake, eave, doorTrees, cabinBody } from './arctic-houses.js';

const SNOW = WOOD.snow, WHITE = '#fdfaf2';
// Painted boards on a stone foot, white corners.
function boardBody(f, w, d, h, c, c2) {
  stoneFoot(f, 0, 0, w, d);
  f.box(w, h - 0.3, d, 0, h / 2 + 0.15, 0, c);
  const n = Math.round(w / 0.42), m = Math.round(d / 0.42);
  for (const s of [-1, 1]) {
    for (let i = 1; i < n; i++) f.box(0.05, h - 0.34, 0.03, -w / 2 + i * w / n, h / 2 + 0.15, s * (d / 2 + 0.012), c2);
    for (let i = 1; i < m; i++) f.box(0.03, h - 0.34, 0.05, s * (w / 2 + 0.012), h / 2 + 0.15, -d / 2 + i * d / m, c2);
    for (const q of [-1, 1]) f.box(0.2, h - 0.3, 0.2, s * (w / 2 - 0.04), h / 2 + 0.15, q * (d / 2 - 0.04), WHITE);
  }
}
const flowerBox = (f, x, y, z, w = 1.3) => { f.box(w, 0.2, 0.26, x, y, z, WOOD.trim); f.box(w, 0.07, 0.3, x, y + 0.13, z, SNOW); for (let i = 0; i < 5; i++) { f.add(new THREE.SphereGeometry(0.12, 6, 5), '#2f7a48', x + (i / 4 - 0.5) * (w - 0.25), y + 0.2, z + 0.03); f.add(new THREE.SphereGeometry(0.055, 5, 4), '#ff3348', x + (i / 4 - 0.5) * (w - 0.25), y + 0.3, z + 0.08); } };
function roundWindow(f, y, z, r = 0.45) {
  f.add(new THREE.CylinderGeometry(r + 0.12, r + 0.12, 0.06, 18), WHITE, 0, y, z + 0.03, { rx: Math.PI / 2 });
  f.add(new THREE.CylinderGeometry(r, r, 0.06, 18), WOOD.glow, 0, y, z + 0.06, { rx: Math.PI / 2, basic: true });
  f.box(0.06, r * 2, 0.03, 0, y, z + 0.1, WOOD.dark); f.box(r * 2, 0.06, 0.03, 0, y, z + 0.1, WOOD.dark);
}
// A round tower under a witch's-hat roof, thick with snow.
function turret(f, x, z, h, wall, tip, bulbs) {
  f.add(new THREE.CylinderGeometry(1.15, 1.25, h, 12), wall, x, h / 2, z); f.add(new THREE.CylinderGeometry(1.32, 1.36, 0.36, 12), WOOD.stone, x, 0.18, z);
  f.add(new THREE.ConeGeometry(1.62, 0.5, 12), WOOD.dark, x, h + 0.12, z);
  f.add(new THREE.ConeGeometry(1.66, 1.5, 12), SNOW, x, h + 0.85, z); f.add(new THREE.ConeGeometry(0.72, 1.7, 10), SNOW, x + 0.06, h + 2.0, z, { rz: -0.1 });
  f.add(new THREE.SphereGeometry(0.17, 8, 6), tip, x + 0.17, h + 2.9, z);
  f.box(0.62, 0.95, 0.08, x, h * 0.62, z + 1.17, WHITE); f.box(0.46, 0.79, 0.08, x, h * 0.62, z + 1.2, WOOD.glow, { basic: true }); f.box(0.05, 0.79, 0.03, x, h * 0.62, z + 1.25, WOOD.dark);
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; bulbs.mini.push(f.at(x + Math.cos(a) * 1.6, h - 0.08, z + Math.sin(a) * 1.6)); }
}
// ---- what stands in front of a home ----
const YARD = {
  wood(f, x, z) { for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - (r % 2); i++) { const px = x + (i - 2 + (r % 2) * 0.5) * 0.27, py = 0.16 + r * 0.24; f.add(new THREE.CylinderGeometry(0.13, 0.13, 0.6, 7), '#7a5136', px, py, z, { rx: Math.PI / 2 }); f.add(new THREE.CircleGeometry(0.105, 7), '#e3bd86', px, py, z + 0.305); } f.box(1.5, 0.12, 0.7, x, 1.1, z, SNOW); },
  skis(f, x, z) { for (const [k, c] of [[-0.16, '#d8203a'], [0.12, '#2f6fd6'], [0.36, '#d8203a']]) { f.box(0.11, 1.9, 0.04, x + k, 1.0, z, c, { rx: -0.14, rz: k * 0.12 }); f.box(0.11, 0.24, 0.04, x + k * 0.9, 1.98, z - 0.08, c, { rx: 0.5, rz: k * 0.12 }); } },
  mail(f, x, z, c = '#d8203a') { f.box(0.11, 1.0, 0.11, x, 0.5, z, WOOD.trim); f.box(0.44, 0.32, 0.56, x, 1.12, z, c); f.box(0.5, 0.1, 0.62, x, 1.32, z, SNOW); f.box(0.3, 0.05, 0.02, x, 1.18, z + 0.29, WHITE); f.box(0.04, 0.26, 0.1, x + 0.25, 1.3, z, '#ffd84a'); },
  sled(f, x, z) { for (const s of [-1, 1]) f.box(0.05, 0.06, 1.25, x + s * 0.24, 0.05, z, WOOD.dark); for (let i = -1; i < 2; i++) f.box(0.13, 0.05, 1.1, x + i * 0.17, 0.27, z, '#d8203a'); for (const q of [-0.35, 0.35]) f.box(0.56, 0.18, 0.06, x, 0.15, z + q, WOOD.dark); f.box(0.42, 0.34, 0.42, x, 0.47, z - 0.1, '#2f6fd6'); f.box(0.1, 0.35, 0.43, x, 0.47, z - 0.1, '#ffd84a'); f.box(0.43, 0.35, 0.1, x, 0.47, z - 0.1, '#ffd84a'); },
  barrel(f, x, z) { f.add(new THREE.CylinderGeometry(0.3, 0.27, 0.7, 10), '#8a5a34', x, 0.35, z); for (const y of [0.16, 0.54]) f.add(new THREE.CylinderGeometry(0.31, 0.31, 0.06, 10), '#4a4f58', x, y, z); for (let i = 0; i < 5; i++) f.add(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 5), i % 2 ? '#d8203a' : WHITE, x + (i - 2) * 0.09, 0.95, z + (i % 2) * 0.08, { rz: (i - 2) * -0.1 }); },
  bench(f, x, z) { f.box(1.3, 0.09, 0.42, x, 0.46, z, WOOD.log); for (const s of [-0.5, 0.5]) f.box(0.12, 0.44, 0.36, x + s, 0.22, z, WOOD.dark); f.box(1.3, 0.34, 0.07, x, 0.78, z - 0.2, WOOD.log); f.box(1.2, 0.06, 0.36, x, 0.53, z, SNOW); },
};
// A picket fence along the front, with a little gate, shut (so nobody gets caught in the yard).
function pickets(f, w, z, c = WHITE, gap = 0.75) {
  for (let i = 0; i < 5; i++) f.box(0.2, 0.62 + Math.sin(i / 4 * Math.PI) * 0.16, 0.05, (i - 2) * 0.27, 0.36, z + 0.05, '#e2a51e'); f.box(1.3, 0.07, 0.05, 0, 0.45, z + 0.09, '#b87a12');
  for (const s of [-1, 1]) {
    const len = w / 2 - gap, n = Math.max(2, Math.round(len / 0.34));
    f.box(len, 0.07, 0.05, s * (gap + len / 2), 0.32, z, c); f.box(len, 0.07, 0.05, s * (gap + len / 2), 0.58, z, c);
    for (let i = 0; i <= n; i++) { f.box(0.14, 0.72, 0.05, s * (gap + i * len / n), 0.38, z + 0.03, c); f.add(new THREE.ConeGeometry(0.1, 0.14, 4), SNOW, s * (gap + i * len / n), 0.8, z + 0.03); }
  }
}

// Each home's own look. wall/line: boards; logs: a log house. steep: its gable's pitch.
const HOMES = {
  red: { wall: '#c42f2a', line: '#a02420', door: '#1f6b3a', shutters: WHITE, steep: 1.0, yard: [['wood', -1], ['mail', 1]], fence: true },
  yellow: { wall: '#eda320', line: '#cc8412', door: '#c42f2a', shutters: '#1f6b3a', steep: 0.85, turret: '#d8203a', yard: [['sled', 1]] },
  green: { wall: '#2b8050', line: '#1f6640', door: '#e2a51e', shutters: '#d8203a', steep: 1.25, yard: [['skis', 1], ['barrel', -1]], fence: true },
  blue: { wall: '#2f6fc0', line: '#23589e', door: '#d8203a', shutters: WHITE, steep: 0.95, yard: [['bench', -1], ['mail', 1]] },
  logs: { logs: [WOOD.log, WOOD.log2], door: '#2f6fc0', shutters: '#c42f2a', steep: 0.8, porch: true, yard: [['wood', 1]] },
  plum: { wall: '#a23a5e', line: '#86294a', door: '#2b8050', shutters: '#f2c230', steep: 1.1, turret: '#ffd84a', yard: [['barrel', 1]] },
};

/** An elf's home. H: { x, z, ry (0 or a half-turn, a quarter), w, d, look }. */
export function elfHome(b, H, bulbs) {
  const f = frame(b, H.x, H.z, H.ry || 0), { w, d } = H, o = HOMES[H.look], h = 2.7, z1 = d / 2, P = o.steep, top = h + P * w / 2;
  if (o.logs) cabinBody(f, w, d, h, o.logs); else boardBody(f, w, d, h, o.wall, o.line);
  gableWall(f, { span: w, len: d, h, pitch: P, color: o.logs ? WOOD.core : o.wall });
  if (!o.logs) for (let i = -3; i <= 3; i++) { const x = i * w / 8, y = P * (w / 2 - Math.abs(x)); f.box(0.05, y - 0.1, 0.03, x, h + y / 2, z1 + 0.012, o.line); }
  f.box(w + 0.1, 0.18, 0.12, 0, h, z1 + 0.04, WHITE);
  gableRoof(f, { span: w, len: d + 1.1, h, pitch: P, over: 0.5, snow: 0.44 });
  roundWindow(f, h + P * w * 0.2, z1 + 0.02, Math.min(0.46, P * w * 0.09));
  const wreathY = h + P * w * 0.2 + 0.85; if (wreathY < top - 0.75) wreathOn(f, 0, wreathY, z1 + 0.08, 0.24);
  door(f, 0, z1 + 0.05, o.door, true);
  if (o.porch) porch(f, 0, z1, { w: 2.6, depth: 1.3, h: 2.4 });
  else { f.box(1.9, 0.1, 1.0, 0, 2.62, z1 + 0.5, WOOD.trim); f.box(2.0, 0.2, 1.1, 0, 2.77, z1 + 0.5, SNOW); for (const s of [-1, 1]) f.box(0.08, 0.7, 0.08, s * 0.8, 2.3, z1 + 0.35, WHITE, { rx: -0.8 }); f.box(1.7, 0.14, 0.9, 0, 0.07, z1 + 0.5, WOOD.stone); }
  for (const s of [-1, 1]) if (!(o.turret && s < 0)) { pane(f, s * w * 0.33, 1.6, z1 + 0.05, 0.95, 1.0, { shutters: o.shutters, cols: 2 }); flowerBox(f, s * w * 0.33, 0.92, z1 + 0.2, 1.1); }
  if (o.turret) turret(f, -w / 2 - 0.05, z1 - 0.1, h + 0.9, o.wall || WOOD.log, o.turret, bulbs);
  chimney(f, w * 0.27, -d * 0.2, h + P * w * 0.15, top + 0.75);
  rake(f, 0, z1 + 0.6, w, h, 0.5, P, 0.4).forEach((p, i) => bulbs[['red', 'mini', 'green', 'mini'][i % 4]].push(p));
  bulbs.mini.push(...eave(f, -w / 2 + 0.2, w / 2 - 0.2, h - 0.14, z1 + 0.18, 0.5));
  for (const [kind, s] of o.yard) YARD[kind](f, s * (w / 2 - 0.55), z1 + (kind === 'skis' ? 0.3 : 0.85));
  if (o.fence) pickets(f, w + 0.6, z1 + 1.75);
  const made = front(H, o.fence ? 1.9 : 1.25, o.fence ? 0 : 0.85);
  if (o.turret) { const [tx, , tz] = f.at(-w / 2 - 0.05, 0, z1 - 0.1); made.rects.push([tx, tz, 2.7, 2.7]); }
  return made;
}
// What stops you in front of a house: its yard, left and right of the door. H's quarter-turns only.
function front(H, deep, gap) {
  const c = Math.round(Math.cos(H.ry || 0)), s = Math.round(Math.sin(H.ry || 0)), out = [];
  for (const q of [-1, 1]) {
    const len = H.w / 2 - gap, dx = q * (gap + len / 2), dz = H.d / 2 + deep / 2;
    out.push([H.x + dx * c + dz * s, H.z - dx * s + dz * c, Math.abs(c) * len + Math.abs(s) * deep, Math.abs(s) * len + Math.abs(c) * deep]);
  }
  return { rects: out, sign: signAt(H, 3.05, H.d / 2 + 1.12) };
}
const signAt = (H, y, dz) => ({ x: H.x + Math.sin(H.ry || 0) * dz, y, z: H.z + Math.cos(H.ry || 0) * dz, ry: H.ry || 0 });
/** The ground a house covers, whichever way it is turned. */
export const spanOf = (H) => (Math.abs(Math.sin(H.ry || 0)) > 0.5 ? { x: H.x, z: H.z, w: H.d, d: H.w } : { x: H.x, z: H.z, w: H.w, d: H.d });

// The toy workshop: a long log hall, two great windows full of toys, candy-striped posts, a toy train on its ridge.
export function toyHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z, H.ry || 0), { w, d } = H, h = 3.4, z1 = d / 2;
  cabinBody(f, w, d, h, ['#a8407a', '#8c3064']);
  gableWall(f, { span: d, len: w - 0.1, h, color: '#7a2358', turn: true });
  gableRoof(f, { span: d, len: w + 1.2, h, turn: true });
  door(f, 0, z1 + 0.14, '#ffc12e', true);
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 1.55), z = z1 + 0.42;
    pane(f, x, 1.65, z1 + 0.14, 2.1, 1.5, { cols: 3 });
    f.box(2.2, 0.1, 0.55, x, 0.98, z, WHITE); f.box(2.2, 0.5, 0.3, x, 0.68, z1 + 0.28, '#7a2358');
    if (s < 0) { // a teddy, blocks, a ball
      f.add(new THREE.SphereGeometry(0.23, 10, 8), '#b87844', x - 0.65, 1.24, z); f.add(new THREE.SphereGeometry(0.17, 10, 8), '#b87844', x - 0.65, 1.56, z); for (const q of [-1, 1]) f.add(new THREE.SphereGeometry(0.07, 6, 5), '#8a5230', x - 0.65 + q * 0.13, 1.7, z); f.add(new THREE.SphereGeometry(0.08, 6, 5), '#f3d3ac', x - 0.65, 1.53, z + 0.14);
      [['#d8203a', 0, 0], ['#2f6fd6', 0.3, 0], ['#ffc12e', 0.15, 0.28]].forEach(([c, q, y]) => f.box(0.27, 0.27, 0.27, x - 0.1 + q, 1.17 + y, z, c));
      f.add(new THREE.SphereGeometry(0.2, 10, 8), '#1f9a4c', x + 0.7, 1.23, z); f.add(new THREE.CylinderGeometry(0.205, 0.205, 0.07, 12), WHITE, x + 0.7, 1.23, z);
    } else { // a train with two wagons
      [['#d8203a', -0.65], ['#2f6fd6', 0], ['#1f9a4c', 0.62]].forEach(([c, q], i) => { f.box(0.46, 0.2, 0.26, x + q, 1.2, z, c); if (!i) { f.add(new THREE.CylinderGeometry(0.05, 0.07, 0.2, 7), '#2a2320', x + q - 0.12, 1.4, z); f.box(0.2, 0.24, 0.26, x + q + 0.13, 1.38, z, '#ffc12e'); } else f.box(0.24, 0.2, 0.2, x + q, 1.38, z, i > 1 ? '#ffc12e' : '#d8203a'); for (const k of [-0.14, 0.14]) f.add(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 9), '#2a2320', x + q + k, 1.09, z, { rx: Math.PI / 2 }); });
    }
    for (let i = 0; i < 9; i++) f.add(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 9), i % 2 ? '#d8203a' : WHITE, s * 1.1, 0.14 + i * 0.28, z1 + 1.0); // candy canes
    f.add(new THREE.TorusGeometry(0.3, 0.13, 8, 10, Math.PI), '#d8203a', s * 0.8, 2.52, z1 + 1.0);
  }
  for (const x of [-2.5, 2.5]) { // dormers
    gableWall(f, { x, z: z1 - 0.9, span: 1.7, len: 1.5, h: 4.1, color: '#8c3064' }); f.box(1.7, 1.2, 1.5, x, 3.6, z1 - 0.9, '#8c3064');
    gableRoof(f, { x, z: z1 - 1.1, span: 1.7, len: 2.2, h: 4.1, over: 0.28, snow: 0.25 });
    f.box(0.8, 0.8, 0.06, x, 3.85, z1 - 0.13, WHITE); f.box(0.64, 0.64, 0.06, x, 3.85, z1 - 0.1, WOOD.glow, { basic: true }); f.box(0.05, 0.64, 0.03, x, 3.85, z1 - 0.06, WOOD.dark);
  }
  chimney(f, 0.4, -1, 4.2, 6.8);
  bulbs.mini.push(...eave(f, -w / 2 - 0.4, w / 2 + 0.4, h - 0.62, z1 + 0.66));
  [[0.5, '#2f6fd6', -w / 2 - 0.1], [0.42, '#1f9a4c', -w / 2 + 0.55], [0.36, '#ffc12e', w / 2 + 0.05]].forEach(([s, c, x]) => { f.box(s, s, s, x, s / 2, z1 + 1.2, c); f.box(s * 0.2, s + 0.01, s + 0.01, x, s / 2, z1 + 1.2, WHITE); });
  return { ...front(H, 1.5, 1.0), sign: signAt(H, 3.3, z1 + 1.15) };
}

// The bakery: a gingerbread house, white icing along every edge, sweets on its roof.
export function bakeryHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z, H.ry || 0), { w, d } = H, h = 3.0, z1 = d / 2, P = 1.05, GB = '#b56a2c', ICE = '#ffffff', SWEET = ['#e8324a', '#2fae5a', '#ffc12e', '#3f8fe8', '#f06ab0'];
  stoneFoot(f, 0, 0, w, d); f.box(w, h - 0.2, d, 0, h / 2 + 0.1, 0, GB);
  gableWall(f, { span: w, len: d, h, pitch: P, color: GB });
  gableRoof(f, { span: w, len: d + 1.2, h, pitch: P, over: 0.55, snow: 0.42 });
  for (const s of [-1, 1]) {
    f.add(new THREE.CapsuleGeometry(0.1, h - 0.4, 3, 7), ICE, s * w / 2, h / 2 + 0.1, z1, {});
    const len = Math.hypot(w / 2, P * w / 2), a = Math.atan(P);
    f.add(new THREE.CapsuleGeometry(0.1, len - 0.3, 3, 7), ICE, s * w / 4, h + P * w / 4 - 0.16, z1 + 0.06, { rz: s * (Math.PI / 2 - a) });
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; f.add(new THREE.SphereGeometry(0.17, 9, 6), SWEET[(i + (s > 0 ? 2 : 0)) % 5], s * (w / 2 + 0.3) * (1 - t), h + P * (w / 2 + 0.3) * t + 0.1, z1 + 0.68); }
    pane(f, s * w * 0.32, 1.6, z1 + 0.05, 1.35, 1.2, { cols: 2 });
    for (let i = 0; i < 7; i++) f.add(new THREE.SphereGeometry(0.1, 7, 5), ICE, s * w * 0.32 + (i / 6 - 0.5) * 1.6, 2.36 + Math.sin(i / 6 * Math.PI) * 0.14, z1 + 0.12);
    // Bread and cakes on the sill.
    f.box(1.6, 0.09, 0.42, s * w * 0.32, 0.93, z1 + 0.28, WHITE);
    for (let i = 0; i < 3; i++) if (s < 0) f.add(new THREE.CapsuleGeometry(0.11, 0.24, 3, 8).rotateZ(Math.PI / 2), i % 2 ? '#e0a050' : '#c97f34', s * w * 0.32 + (i - 1) * 0.5, 1.07, z1 + 0.3); else { f.add(new THREE.CylinderGeometry(0.17, 0.13, 0.17, 9), '#c97f34', s * w * 0.32 + (i - 1) * 0.5, 1.06, z1 + 0.3); f.add(new THREE.SphereGeometry(0.17, 9, 6), ['#f06ab0', ICE, '#7a4220'][i], s * w * 0.32 + (i - 1) * 0.5, 1.18, z1 + 0.3); f.add(new THREE.SphereGeometry(0.05, 6, 5), '#e8324a', s * w * 0.32 + (i - 1) * 0.5, 1.36, z1 + 0.3); }
    f.add(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 7), WHITE, s * (w / 2 + 0.15), 0.85, z1 + 1.1); f.add(new THREE.CylinderGeometry(0.42, 0.42, 0.13, 18), s > 0 ? '#e8324a' : '#2fae5a', s * (w / 2 + 0.15), 1.95, z1 + 1.1, { rx: Math.PI / 2 }); f.add(new THREE.TorusGeometry(0.24, 0.05, 6, 16), ICE, s * (w / 2 + 0.15), 1.95, z1 + 1.18); // lollipops
  }
  f.add(new THREE.CapsuleGeometry(0.1, w - 0.3, 3, 7).rotateZ(Math.PI / 2), ICE, 0, h, z1 + 0.06);
  roundWindow(f, h + 1.35, z1 + 0.02, 0.5);
  for (let i = 0; i < 5; i++) f.add(new THREE.SphereGeometry(0.11, 8, 6), SWEET[i], (i - 2) * 0.62, h + 0.42, z1 + 0.06);
  door(f, 0, z1 + 0.05, '#7a4220', true);
  for (let i = 0; i < 10; i++) f.box(0.21, 0.07, 1.0, -0.95 + i * 0.21, 2.62, z1 + 0.55, i % 2 ? WHITE : '#e8324a', { rx: 0.3 });
  chimney(f, w * 0.25, -0.9, h + 1.2, h + P * w / 2 + 1);
  bulbs.mini.push(...rake(f, 0, z1 + 0.76, w, h, 0.55, P, 0.42), ...eave(f, -w / 2 + 0.2, w / 2 - 0.2, h - 0.16, z1 + 0.2, 0.45));
  doorTrees(f, [-1.45, 1.45], z1 + 1.35, bulbs.mini);
  return { ...front(H, 1.7, 0.95), sign: signAt(H, 3.3, z1 + 1.12) };
}

// A market hut round a counter that is already there: a snowy gable roof on carved
// posts, a scalloped awning, a back wall with shelves. sell(f): what is on them.
export function marketHut(b, { x, z, w = 4.4, d = 2.6, stripes = ['#d8203a', WHITE], wall = '#8a4a26', sell }, bulbs) {
  const f = frame(b, x, z), h = 2.75, zf = d / 2;
  for (const s of [-1, 1]) {
    f.box(0.2, h, 0.2, s * w / 2, h / 2, zf, WHITE); for (let i = 0; i < 6; i++) f.box(0.215, 0.2, 0.215, s * w / 2, 0.3 + i * 0.42, zf, stripes[0], { ry: 0 }); // striped posts
    f.box(0.2, h, 0.2, s * w / 2, h / 2, -zf, WOOD.dark);
    f.box(0.08, 1.0, d - 0.2, s * w / 2, 0.55, 0, wall);
  }
  f.box(w, h - 0.1, 0.1, 0, h / 2, -zf, wall); for (let i = 1; i < 9; i++) f.box(0.05, h - 0.15, 0.02, -w / 2 + i * w / 9, h / 2, -zf + 0.06, WOOD.dark);
  for (const y of [1.35, 1.95]) f.box(w - 0.4, 0.06, 0.36, 0, y, -zf + 0.24, WOOD.log);
  gableRoof(f, { span: d + 0.2, len: w + 0.9, h: h + 0.05, pitch: PITCH, over: 0.4, snow: 0.34, turn: true });
  gableWall(f, { span: d, len: w, h, color: wall, turn: true });
  const n = 12; for (let i = 0; i < n; i++) { const px = -w / 2 - 0.2 + (i + 0.5) * (w + 0.4) / n, c = stripes[i % 2]; f.box((w + 0.4) / n, 0.05, 0.85, px, h - 0.27, zf + 0.62, c, { rx: 0.42 }); f.add(new THREE.CylinderGeometry((w + 0.4) / n / 2, (w + 0.4) / n / 2, 0.05, 10), c, px, h - 0.5, zf + 1.0, { rx: Math.PI / 2 }); }
  bulbs.mini.push(...eave(f, -w / 2 - 0.2, w / 2 + 0.2, h - 0.7, zf + 1.04, 0.42));
  sell?.(f, -zf + 0.24);
}
export const parcel = (f, x, y, z, s, c, r) => { f.box(s, s, s * 0.8, x, y + s / 2, z, c); f.box(s * 0.18, s + 0.01, s * 0.81, x, y + s / 2, z, r); f.box(s + 0.01, s * 0.18, s * 0.81, x, y + s / 2, z, r); };

// Pennants on a string from a to b ([x, y, z]).
export function pennants(b, a, c, colors = ['#d8203a', '#ffc12e', '#1f9a4c', '#2f6fd6'], sag = 0.45) {
  const len = Math.hypot(c[0] - a[0], c[2] - a[2]), n = Math.round(len / 0.5), ry = -Math.atan2(c[2] - a[2], c[0] - a[0]);
  for (let i = 1; i < n; i++) {
    const t = i / n, y = a[1] + (c[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, g = new THREE.CylinderGeometry(0.2, 0.2, 0.025, 3).rotateX(Math.PI / 2).rotateZ(Math.PI);
    b.add(g, colors[i % colors.length], a[0] + (c[0] - a[0]) * t, y - 0.12, a[2] + (c[2] - a[2]) * t, { ry });
  }
}
