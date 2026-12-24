// The log houses of Santa Claus Village (core/arctic-site.js), after Yozi's
// postcard painting: walls of round logs crossing at the corners on a stone
// foot, thick soft snow on the roofs, lit paned windows, a porch with steps,
// and the office's tall pointed tower. Everything goes into Batches (merged by
// colour), so the whole village stays a few dozen draw calls.
import * as THREE from 'three';

const WOOD = { log: '#c08a55', log2: '#a9733f', dark: '#6b4327', trim: '#8a5a34', stone: '#9a948e', stone2: '#7f7a78', snow: '#f8fbff', glow: '#ffcf78', core: '#8f5f38' };
const PITCH = 0.68; // roof rise per metre

// Adds to a Batch in a house's own frame: x along the front, z out of the door.
function frame(b, X, Z, RY = 0) {
  const M = new THREE.Matrix4().makeRotationY(RY).setPosition(X, 0, Z);
  const add = (geo, color, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0, basic = false } = {}) => {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
    b.add(geo.applyMatrix4(m.premultiply(M)), color, 0, 0, 0, { basic });
  };
  return {
    add,
    box: (w, h, d, x, y, z, color, o) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z, o),
    at: (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M).toArray(),
  };
}

// A gable roof over a span (eave to eave, its ends facing ±z) and a length:
// timber, and on it snow as thick as a mattress with rounded eaves.
function gableRoof(f, { x = 0, z = 0, span, len, h, over = 0.6, pitch = PITCH, snow = 0.42, turn = false }) {
  const e = span / 2 + over, top = h + pitch * span / 2, ye = h - pitch * over;
  const put = (shape, depth, color, bevel) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 5 });
    g.translate(0, 0, -depth / 2 + bevel);
    if (turn) g.rotateY(Math.PI / 2);
    f.add(g, color, x, 0, z);
  };
  const t = new THREE.Shape([[-e, ye], [0, top], [e, ye], [e, ye - 0.24], [0, top - 0.26], [-e, ye - 0.24]].map(([a, c]) => new THREE.Vector2(a, c)));
  put(t, len, WOOD.dark, 0);
  const s = new THREE.Shape(), k = snow, q = e + 0.1;
  s.moveTo(-q, ye - 0.04);
  s.quadraticCurveTo(-q - 0.16, ye + k * 0.75, -q + 0.4, ye + k + pitch * 0.4);
  s.lineTo(-0.7, top + k - pitch * 0.62);
  s.quadraticCurveTo(0, top + k + 0.12, 0.7, top + k - pitch * 0.62);
  s.lineTo(q - 0.4, ye + k + pitch * 0.4);
  s.quadraticCurveTo(q + 0.16, ye + k * 0.75, q, ye - 0.04);
  s.lineTo(0, top + 0.02);
  put(s, len + 0.24, WOOD.snow, 0.09);
}

// The filled wall under a gable (its face on +z and -z).
function gableWall(f, { x = 0, z = 0, span, len, h, pitch = PITCH, color, turn = false }) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-span / 2, h), new THREE.Vector2(span / 2, h), new THREE.Vector2(0, h + pitch * span / 2)]), { depth: len, bevelEnabled: false });
  g.translate(0, 0, -len / 2);
  if (turn) g.rotateY(Math.PI / 2);
  f.add(g, color, x, 0, z);
}

// One wall of logs, from (x0,z0) to (x1,z1), ends sticking out past the corner.
function logWall(f, x0, z0, x1, z1, h, { y0 = 0.42, ends = 0.3, colors = [WOOD.log, WOOD.log2] } = {}) {
  const along = Math.abs(x1 - x0) > Math.abs(z1 - z0), len = Math.hypot(x1 - x0, z1 - z0) + ends * 2, R = 0.18;
  for (let y = y0 + (along ? 0 : R * 0.9), i = 0; y < h; y += R * 1.8, i++) {
    f.add(new THREE.CylinderGeometry(R, R, len, 9), colors[i % 2], (x0 + x1) / 2, y, (z0 + z1) / 2, along ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 });
  }
}

// A paned window on a front (+z) wall: frame, light, bars, snow on the sill.
function pane(f, x, y, z, w = 1.2, h = 1.15, { shutters = null, cols = 3 } = {}) {
  f.box(w + 0.26, h + 0.26, 0.1, x, y, z + 0.02, WOOD.trim);
  f.box(w, h, 0.06, x, y, z + 0.06, WOOD.glow, { basic: true });
  f.box(w * 0.7, h * 0.45, 0.02, x, y - h * 0.18, z + 0.09, '#ffe4a6', { basic: true });
  for (let i = 1; i < cols; i++) f.box(0.055, h, 0.05, x - w / 2 + w * i / cols, y, z + 0.11, WOOD.dark);
  f.box(w, 0.055, 0.05, x, y + h * 0.08, z + 0.11, WOOD.dark);
  f.box(w + 0.46, 0.1, 0.26, x, y - h / 2 - 0.16, z + 0.1, WOOD.trim);
  f.add(new THREE.CapsuleGeometry(0.09, w + 0.2, 3, 8), WOOD.snow, x, y - h / 2 - 0.08, z + 0.14, { rz: Math.PI / 2 });
  f.add(new THREE.CapsuleGeometry(0.07, w + 0.1, 3, 8), WOOD.snow, x, y + h / 2 + 0.16, z + 0.08, { rz: Math.PI / 2 });
  if (shutters) for (const s of [-1, 1]) {
    f.box(0.42, h + 0.16, 0.07, x + s * (w / 2 + 0.36), y, z + 0.05, shutters);
    for (const k of [-0.28, 0, 0.28]) f.box(0.32, 0.05, 0.03, x + s * (w / 2 + 0.36), y + k * h, z + 0.1, WOOD.snow);
  }
}

function door(f, x, z, color, wreath) {
  f.box(1.5, 2.45, 0.1, x, 1.28, z + 0.02, WOOD.trim);
  f.box(1.2, 2.2, 0.08, x, 1.18, z + 0.07, color);
  for (const k of [-0.4, 0, 0.4]) f.box(0.03, 2.1, 0.02, x + k * 0.75, 1.18, z + 0.12, WOOD.dark);
  f.box(0.62, 0.5, 0.03, x, 1.82, z + 0.12, WOOD.glow, { basic: true });
  f.box(0.05, 0.5, 0.03, x, 1.82, z + 0.14, WOOD.dark);
  f.add(new THREE.SphereGeometry(0.06, 8, 6), '#e2b13c', x + 0.45, 1.08, z + 0.15);
  if (wreath) wreathOn(f, x, 1.3, z + 0.17, 0.24);
}

function wreathOn(f, x, y, z, r = 0.3) {
  f.add(new THREE.TorusGeometry(r, r * 0.34, 6, 14), '#2f7a48', x, y, z);
  for (let i = 0; i < 6; i++) f.add(new THREE.SphereGeometry(r * 0.17, 6, 5), i % 2 ? '#e2b13c' : '#d8203a', x + Math.cos(i * 1.05) * r, y + Math.sin(i * 1.05) * r, z + r * 0.3);
  for (const s of [-1, 1]) f.add(new THREE.ConeGeometry(r * 0.28, r * 0.6, 4), '#d8203a', x + s * r * 0.3, y - r, z + r * 0.35, { rz: s * Math.PI / 2 });
}

function chimney(f, x, z, y0, y1) {
  f.box(0.9, y1 - y0, 0.9, x, (y0 + y1) / 2, z, WOOD.stone);
  for (let y = y0 + 0.2, i = 0; y < y1 - 0.1; y += 0.34, i++) f.box(0.42, 0.24, 0.94, x + (i % 2 ? 0.2 : -0.2), y, z, WOOD.stone2);
  f.box(1.1, 0.16, 1.1, x, y1, z, WOOD.stone2);
  f.add(new THREE.SphereGeometry(0.6, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), WOOD.snow, x, y1 + 0.06, z);
}

function stoneFoot(f, x, z, w, d) {
  f.box(w + 0.3, 0.34, d + 0.3, x, 0.17, z, WOOD.stone);
  const n = Math.floor(w / 0.6);
  for (let i = 0; i < n; i++) f.box(0.44, 0.2, 0.06, x - w / 2 + (i + 0.5) * w / n, 0.12 + (i % 2) * 0.09, z + d / 2 + 0.16, WOOD.stone2);
}

// The porch before a door: two posts with braces, a beam, its own snowy gable, a deck.
function porch(f, x, z1, { w = 3.8, depth = 2, h = 2.75, back = 2.4, log = [WOOD.log, WOOD.log2], fill = WOOD.core }) {
  f.box(w + 0.2, 0.08, depth + 0.2, x, 0.04, z1 + depth / 2, WOOD.trim);
  for (const s of [-1, 1]) {
    const px = x + s * w / 2;
    f.box(0.44, 0.5, 0.44, px, 0.25, z1 + depth, WOOD.stone);
    f.add(new THREE.CylinderGeometry(0.15, 0.17, h - 0.5, 9), log[0], px, 0.5 + (h - 0.5) / 2, z1 + depth);
    f.box(0.12, 0.9, 0.12, px - s * 0.3, h - 0.36, z1 + depth, WOOD.trim, { rz: -s * 0.75 });
    f.add(new THREE.CylinderGeometry(0.13, 0.13, depth + 0.3, 8), log[1], px, h, z1 + depth / 2, { rx: Math.PI / 2 });
    for (const y of [0.55, 0.95]) f.box(0.08, 0.08, depth - 0.3, px, y, z1 + depth / 2, WOOD.trim); // the rail at the side
    f.add(new THREE.CapsuleGeometry(0.07, depth - 0.5, 3, 8), WOOD.snow, px, 1.02, z1 + depth / 2, { rx: Math.PI / 2 });
  }
  f.add(new THREE.CylinderGeometry(0.16, 0.16, w + 0.7, 9), log[0], x, h, z1 + depth, { rz: Math.PI / 2 });
  gableWall(f, { x, z: z1 + depth / 2 - 0.1, span: w, len: depth, h, color: fill });
  const g = PITCH * w / 2; // the king post and struts on the gable
  f.box(0.14, g - 0.1, 0.1, x, h + g / 2, z1 + depth - 0.06, WOOD.dark);
  gableRoof(f, { x, z: z1 + (depth + 0.45 - back) / 2, span: w, len: depth + 0.45 + back, h, over: 0.45, snow: 0.34 });
}

// Points of a string of bulbs along the porch's or a front gable's two slopes.
function rake(f, x, z, span, h, over, pitch, step = 0.42) {
  const out = [], e = span / 2 + over, n = Math.round(e / step);
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const u = e * i / n; if (s > 0 && !i) continue; out.push(f.at(x + s * u, h + pitch * (span / 2 - u) - 0.2, z)); }
  return out;
}
const eave = (f, x0, x1, y, z, step = 0.5) => { const out = [], n = Math.round((x1 - x0) / step); for (let i = 0; i <= n; i++) out.push(f.at(x0 + (x1 - x0) * i / n, y - (i % 2) * 0.05, z)); return out; };

// Small snowy trees in pots with lights, one each side of a door.
function doorTrees(f, xs, z, bulbs) {
  for (const x of xs) {
    f.add(new THREE.CylinderGeometry(0.26, 0.2, 0.36, 10), '#b8322c', x, 0.18, z);
    [[0.62, 0.75, 0.7], [0.48, 0.65, 1.15], [0.32, 0.55, 1.58]].forEach(([r, h, y], k) => {
      f.add(new THREE.ConeGeometry(r, h, 9), '#2f6b4a', x, y, z);
      f.add(new THREE.ConeGeometry(r * 0.6, h * 0.42, 9), WOOD.snow, x, y + h * 0.31, z);
      for (let i = 0; i < 5; i++) { const a = i * 1.26 + k; bulbs.push(f.at(x + Math.cos(a) * r * 0.86, y - h * 0.34, z + Math.sin(a) * r * 0.86)); }
    });
    f.add(new THREE.SphereGeometry(0.1, 8, 6), '#ffe08a', x, 1.92, z, { basic: true });
  }
}

const cabinBody = (f, w, d, h, logs) => {
  stoneFoot(f, 0, 0, w, d);
  f.box(w - 0.1, h - 0.1, d - 0.1, 0, h / 2, 0, WOOD.core);
  for (const s of [-1, 1]) { logWall(f, -w / 2, s * d / 2, w / 2, s * d / 2, h, { colors: logs }); logWall(f, s * w / 2, -d / 2, s * w / 2, d / 2, h, { colors: logs }); }
};
const RED = ['#b8402f', '#a23626'];

// The post office: red logs, a wide porch in the middle, a clock in its gable, shuttered windows.
export function postHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z), { w, d } = H, h = 3.3, z1 = d / 2;
  cabinBody(f, w, d, h, RED);
  gableWall(f, { span: d, len: w - 0.1, h, color: '#8c2f22', turn: true });
  gableRoof(f, { span: d, len: w + 1.2, h, turn: true });
  porch(f, 0, z1, { w: 4.2, log: ['#f1ece2', '#e2dbcc'], fill: '#a23626' });
  door(f, 0, z1 + 0.14, '#2f6b4a', true);
  for (const x of [-3.6, 3.6]) pane(f, x, 1.75, z1 + 0.14, 1.25, 1.2, { shutters: '#2f6b4a' });
  f.add(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), '#fff7e0', 0, 3.72, z1 + 2.02, { rx: Math.PI / 2, basic: true });
  f.box(0.05, 0.3, 0.03, 0, 3.84, z1 + 2.07, '#2a2320'); f.box(0.22, 0.05, 0.03, 0.09, 3.72, z1 + 2.07, '#2a2320');
  chimney(f, -3.2, -0.8, 4.2, 6.6);
  bulbs.mini.push(...eave(f, -w / 2 - 0.5, -2.7, h - 0.62, z1 + 0.66), ...eave(f, 2.7, w / 2 + 0.5, h - 0.62, z1 + 0.66), ...rake(f, 0, z1 + 2.5, 4.2, 2.75, 0.45, PITCH));
  doorTrees(f, [-2.9], z1 + 1.5, bulbs.mini); // (the mailbox stands on the other side)
  // Mail sacks and parcels waiting on the porch.
  for (const [x, z, s] of [[-1.45, 0.6, 0.42], [-1.3, 1.2, 0.34]]) f.add(new THREE.SphereGeometry(s, 9, 7), '#c9ab7c', x, s * 0.85, z1 + z);
  f.box(0.6, 0.4, 0.5, 1.45, 0.28, z1 + 0.6, '#c98b4f'); f.box(0.44, 0.34, 0.4, 1.42, 0.65, z1 + 0.6, '#d8203a'); f.box(0.08, 0.35, 0.42, 1.42, 0.65, z1 + 0.6, '#f2c230');
  return { sign: { w: 3.7, x: H.x, y: 2.32, z: H.z + z1 + 2.2 }, rects: [[H.x - 2.1, H.z + z1 + 1, 0.4, 2.2], [H.x + 2.1, H.z + z1 + 1, 0.4, 2.2], [H.x - 2.9, H.z + z1 + 1.5, 0.9, 0.9]] };
}

// The souvenir shop: honey logs, two wide display windows with hats and scarves, a striped awning.
export function giftHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z), { w, d } = H, h = 3.4, z1 = d / 2;
  cabinBody(f, w, d, h, [WOOD.log, WOOD.log2]);
  gableWall(f, { span: d, len: w - 0.1, h, color: WOOD.core, turn: true });
  gableRoof(f, { span: d, len: w + 1.2, h, turn: true });
  door(f, 0, z1 + 0.14, '#1f6b3a', true);
  for (const s of [-1, 1]) {
    const x = s * 2.25;
    pane(f, x, 1.6, z1 + 0.14, 1.9, 1.35, { cols: 2 });
    f.box(1.9, 0.08, 0.3, x, 1.02, z1 + 0.34, WOOD.trim); // the shelf, with what the shop sells
    f.add(new THREE.ConeGeometry(0.2, 0.5, 9), '#2f8f4a', x - 0.6, 1.33, z1 + 0.34); f.add(new THREE.TorusGeometry(0.19, 0.06, 6, 12), '#d8203a', x - 0.6, 1.12, z1 + 0.34, { rx: Math.PI / 2 });
    f.add(new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#2f6fb6', x, 1.14, z1 + 0.34); f.add(new THREE.TorusGeometry(0.21, 0.06, 6, 12), WOOD.snow, x, 1.12, z1 + 0.34, { rx: Math.PI / 2 }); f.add(new THREE.SphereGeometry(0.09, 8, 6), WOOD.snow, x, 1.42, z1 + 0.34);
    f.box(0.3, 0.3, 0.24, x + 0.6, 1.21, z1 + 0.34, '#d8203a'); f.box(0.07, 0.31, 0.25, x + 0.6, 1.21, z1 + 0.34, '#f2c230');
  }
  for (let i = 0; i < 14; i++) f.box((w - 0.3) / 14, 0.07, 1.2, -w / 2 + 0.15 + (i + 0.5) * (w - 0.3) / 14, 2.55, z1 + 0.7, i % 2 ? '#fdfaf2' : '#1f7a44', { rx: 0.32 });
  bulbs.mini.push(...eave(f, -w / 2 - 0.4, w / 2 + 0.4, h - 0.62, z1 + 0.66), ...eave(f, -w / 2 + 0.2, w / 2 - 0.2, 2.28, z1 + 1.3, 0.6));
  chimney(f, 2.2, -0.9, 4.2, 6.4);
  // A dormer with a round lit window in the snow.
  gableWall(f, { x: 0, z: z1 - 0.9, span: 1.9, len: 1.6, h: 4.15, color: WOOD.log2 });
  f.box(1.9, 1.3, 1.6, 0, 3.6, z1 - 0.9, WOOD.log2);
  gableRoof(f, { x: 0, z: z1 - 1.1, span: 1.9, len: 2.3, h: 4.15, over: 0.3, snow: 0.26 });
  f.add(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 18), WOOD.trim, 0, 4.1, z1 - 0.07, { rx: Math.PI / 2 });
  f.add(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 18), WOOD.glow, 0, 4.1, z1 - 0.04, { rx: Math.PI / 2, basic: true });
  f.box(0.05, 0.72, 0.03, 0, 4.1, z1, WOOD.dark); f.box(0.72, 0.05, 0.03, 0, 4.1, z1, WOOD.dark);
  doorTrees(f, [-3.9, 3.9], z1 + 0.5, bulbs.mini);
  return { sign: { w: 3.6, x: H.x, y: 3.2, z: H.z + z1 + 1.05 }, rects: [[H.x - 3.9, H.z + z1 + 0.5, 0.9, 0.9], [H.x + 3.9, H.z + z1 + 0.5, 0.9, 0.9]] };
}

// The Christmas House: two floors under a steep front gable, candy-cane posts, coloured lights.
export function xmasHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z), { w, d } = H, h = 3.4, z1 = d / 2, P = 1.15;
  cabinBody(f, w, d, h, RED);
  gableWall(f, { span: w, len: d, h, pitch: P, color: '#f3e6cf' });
  for (const s of [-1, 1]) f.box(0.16, w * 0.62, 0.08, s * w * 0.2, h + 1.7, z1 + 0.04, WOOD.dark, { rz: s * 0.86 }); // half-timbering
  f.box(w, 0.2, 0.14, 0, h, z1 + 0.06, WOOD.dark);
  gableRoof(f, { span: w, len: d + 1.3, h, pitch: P, over: 0.55, snow: 0.46 });
  for (const s of [-1, 1]) pane(f, s * 0.78, h + 1.0, z1 + 0.05, 1.0, 1.1, { cols: 2 });
  f.box(2.9, 0.26, 0.4, 0, h + 0.2, z1 + 0.24, '#7a4a2e'); // a window box of holly
  for (let i = 0; i < 9; i++) { f.add(new THREE.SphereGeometry(0.2, 7, 5), '#2f7a48', -1.25 + i * 0.31, h + 0.36, z1 + 0.26); if (i % 2) f.add(new THREE.SphereGeometry(0.07, 6, 5), '#ff3348', -1.25 + i * 0.31, h + 0.5, z1 + 0.4); }
  wreathOn(f, 0, h + 2.45, z1 + 0.08, 0.42);
  door(f, 0, z1 + 0.14, '#1f6b3a', true);
  for (const s of [-1, 1]) {
    pane(f, s * 2.25, 1.65, z1 + 0.14, 1.4, 1.25, { shutters: '#f3e6cf' });
    for (let i = 0; i < 9; i++) f.add(new THREE.CylinderGeometry(0.13, 0.13, 0.28, 9), i % 2 ? '#d8203a' : '#ffffff', s * 1.15, 0.14 + i * 0.28, z1 + 0.95); // candy canes
    f.add(new THREE.TorusGeometry(0.3, 0.13, 8, 10, Math.PI), '#d8203a', s * 0.85, 2.52, z1 + 0.95);
  }
  chimney(f, -2.3, -1.2, 4.6, 7.4);
  const slope = rake(f, 0, z1 + 0.72, w, h, 0.55, P, 0.36);
  slope.forEach((p, i) => bulbs[['red', 'mini', 'green'][i % 3]].push(p));
  bulbs.mini.push(...eave(f, -w / 2 + 0.2, w / 2 - 0.2, h - 0.2, z1 + 0.3, 0.45));
  doorTrees(f, [-3.9, 3.9], z1 + 0.5, bulbs.mini);
  return { sign: { w: 3.2, x: H.x, y: 2.95, z: H.z + z1 + 1.1 }, rects: [[H.x - 1.15, H.z + z1 + 0.95, 0.4, 0.4], [H.x + 1.15, H.z + z1 + 0.95, 0.4, 0.4], [H.x - 3.9, H.z + z1 + 0.5, 0.9, 0.9], [H.x + 3.9, H.z + z1 + 0.5, 0.9, 0.9]] };
}

// A heart with a plaster across it: the elves' hospital's own sign.
export function heartSign(f, x, y, z, s = 1) {
  const h = new THREE.Shape();
  h.moveTo(0, -0.5); h.bezierCurveTo(-0.75, 0.0, -0.5, 0.62, 0, 0.28); h.bezierCurveTo(0.5, 0.62, 0.75, 0.0, 0, -0.5);
  f.add(new THREE.ExtrudeGeometry(h, { depth: 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 10 }).scale(s, s, 1), '#2f9a62', x, y, z);
  f.add(new THREE.CapsuleGeometry(0.11 * s, 0.5 * s, 4, 10).scale(1, 1, 0.3), '#ffe3c2', x, y + 0.04 * s, z + 0.13, { rz: -0.8 });
  f.box(0.17 * s, 0.17 * s, 0.04, x, y + 0.04 * s, z + 0.155, '#fff6e6', { rz: -0.8 });
}

// The elves' stretcher sled, its front to +z (the one that fetches people: game/arctic-rescue.js).
export function stretcherSled(f, x = 0, z = 0) {
  for (const s of [-1, 1]) {
    f.box(0.07, 0.07, 1.9, x + s * 0.32, 0.08, z, WOOD.dark);
    f.add(new THREE.TorusGeometry(0.2, 0.036, 6, 10, Math.PI / 2), WOOD.dark, x + s * 0.32, 0.27, z + 0.94, { ry: -Math.PI / 2, rz: -Math.PI / 2 });
    for (const k of [-0.6, 0.6]) f.box(0.05, 0.26, 0.05, x + s * 0.32, 0.22, z + k, WOOD.dark);
  }
  f.box(0.8, 0.1, 1.8, x, 0.38, z, '#f8fbff'); f.box(0.84, 0.06, 0.95, x, 0.45, z + 0.35, '#2f9a62'); f.box(0.56, 0.12, 0.3, x, 0.48, z - 0.68, '#ffffff');
}

// The elves' hospital (Yozi 12-24: whoever the giant elk runs down wakes up here):
// white logs under a front gable, mint shutters, a porch lamp, a stretcher sled.
export function clinicHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z), { w, d } = H, h = 3.4, z1 = d / 2, P = 0.8, white = ['#f3eee2', '#e2dccd'], mint = '#7cc4a4';
  cabinBody(f, w, d, h, white);
  gableWall(f, { span: w, len: d, h, pitch: P, color: '#ece5d4' });
  for (const s of [-1, 1]) f.box(0.16, w * 0.6, 0.08, s * w * 0.22, h + 1.15, z1 + 0.04, '#4f9476', { rz: s * 0.9 });
  f.box(w, 0.2, 0.14, 0, h, z1 + 0.06, '#4f9476');
  gableRoof(f, { span: w, len: d + 1.4, h, pitch: P, over: 0.55, snow: 0.46 });
  heartSign(f, 0, h + 1.35, z1 + 0.06, 1.25);
  door(f, 0, z1 + 0.14, '#2f9a62', true);
  for (const s of [-1, 1]) {
    pane(f, s * 2.35, 1.65, z1 + 0.14, 1.4, 1.25, { shutters: mint });
    f.add(new THREE.CylinderGeometry(0.09, 0.09, 2.5, 10), '#f8fbff', s * 1.15, 1.25, z1 + 1.0);
    for (let i = 0; i < 5; i++) f.add(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 10), '#2f9a62', s * 1.15, 0.3 + i * 0.5, z1 + 1.0);
  }
  f.box(2.9, 0.12, 1.3, 0, 2.55, z1 + 0.6, WOOD.trim); f.add(new THREE.CapsuleGeometry(0.62, 1.7, 4, 12).scale(1, 1, 0.34), WOOD.snow, 0, 2.66, z1 + 0.6, { rz: Math.PI / 2, rx: 0 });
  chimney(f, 2.4, -1.2, 4.2, 6.6);
  // The stretcher sled that fetches people, leaning ready by the door.
  const sx = -3.1, sz = z1 + 1.55;
  stretcherSled(f, sx, sz);
  const slope = rake(f, 0, z1 + 0.78, w, h, 0.55, P, 0.4);
  slope.forEach((p, i) => bulbs[i % 2 ? 'green' : 'mini'].push(p));
  bulbs.mini.push(...eave(f, -w / 2 + 0.2, w / 2 - 0.2, h - 0.2, z1 + 0.3, 0.45));
  doorTrees(f, [3.6], z1 + 0.6, bulbs.mini);
  return { sign: { w: 3.2, x: H.x, y: 3.0, z: H.z + z1 + 1.28 }, rects: [[H.x - 1.15, H.z + z1 + 1, 0.4, 0.4], [H.x + 1.15, H.z + z1 + 1, 0.4, 0.4], [H.x + sx, H.z + sz, 0.9, 2], [H.x + 3.6, H.z + z1 + 0.6, 0.9, 0.9]] };
}

// The lakeside sauna (game/arctic-bath.js): dark red logs, a deep porch over the
// split birch and the bench, one small window, a chimney that smokes.
export function saunaHouse(b, H, bulbs) {
  const f = frame(b, H.x, H.z), { w, d } = H, h = 3.0, z1 = d / 2, ALDER = '#d9a266';
  cabinBody(f, w, d, h, ['#a5432f', '#8f3526']);
  gableWall(f, { span: w, len: d, h, color: '#8c3526' });
  gableRoof(f, { z: 0.8, span: w, len: d + 2.6, h, snow: 0.5 });
  f.add(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 24), WOOD.trim, 0, h + 1.35, z1 + 0.05, { rx: Math.PI / 2 }); // a round window in the gable
  f.add(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 24), WOOD.glow, 0, h + 1.35, z1 + 0.09, { rx: Math.PI / 2, basic: true });
  f.box(1.0, 0.06, 0.05, 0, h + 1.35, z1 + 0.14, WOOD.dark); f.box(0.06, 1.0, 0.05, 0, h + 1.35, z1 + 0.14, WOOD.dark);
  door(f, 0, z1 + 0.14, '#f1ece2', true);
  pane(f, 2.7, 1.75, z1 + 0.14, 1.3, 1.0, { cols: 2 });
  f.box(w + 0.4, 0.08, 1.9, 0, 0.04, z1 + 0.95, WOOD.trim); // the porch's deck and posts
  for (const s of [-1, 1]) { f.add(new THREE.CylinderGeometry(0.15, 0.17, h - 0.1, 9), WOOD.log, s * (w / 2 - 0.1), h / 2, z1 + 1.75); f.box(0.12, 0.9, 0.12, s * (w / 2 - 0.42), h - 0.4, z1 + 1.75, WOOD.trim, { rz: -s * 0.75 }); }
  f.add(new THREE.CylinderGeometry(0.16, 0.16, w + 0.5, 9), WOOD.log, 0, h, z1 + 1.75, { rz: Math.PI / 2 });
  // Split birch stacked against the wall, with its white bark.
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9 - (r % 2); i++) f.add(new THREE.CylinderGeometry(0.135, 0.135, 0.62, 7), ['#e6cfa4', '#d3ae78', '#f3ead6'][(i * 2 + r) % 3], -3.85 + i * 0.275 + (r % 2) * 0.137, 0.36 + r * 0.24, z1 + 0.55, { rx: Math.PI / 2 });
  f.box(2.75, 0.14, 0.6, -2.72, 0.15, z1 + 0.55, WOOD.dark);
  // The cooling bench under the window: two buckets, a towel.
  f.box(2.3, 0.09, 0.5, 2.8, 0.48, z1 + 0.7, ALDER); for (const s of [-1, 1]) f.box(0.1, 0.46, 0.42, 2.8 + s, 0.23, z1 + 0.7, WOOD.dark);
  for (const [x, c] of [[2.0, '#c98e52'], [2.5, ALDER]]) { f.add(new THREE.CylinderGeometry(0.19, 0.15, 0.3, 14), c, x, 0.68, z1 + 0.7); f.add(new THREE.TorusGeometry(0.185, 0.02, 5, 16).rotateX(Math.PI / 2), '#3a4048', x, 0.76, z1 + 0.7); }
  f.box(0.5, 0.14, 0.36, 3.5, 0.6, z1 + 0.7, '#e0482f'); f.box(0.5, 0.05, 0.36, 3.5, 0.69, z1 + 0.7, '#ffffff');
  chimney(f, 2.6, -1.4, 4.0, 6.4);
  bulbs.mini.push(...rake(f, 0, z1 + 2.1, w, h, 0.6, PITCH, 0.5));
  return { sign: { w: 3.4, x: H.x, y: 2.95, z: H.z + z1 + 1.95 }, rects: [[H.x - 2.72, H.z + z1 + 0.55, 2.8, 0.7], [H.x + 2.8, H.z + z1 + 0.7, 2.4, 0.6], ...[-1, 1].map((s) => [H.x + s * (w / 2 - 0.1), H.z + z1 + 1.75, 0.4, 0.4])], smoke: [H.x + 2.6, 6.6, H.z - 1.4] };
}

// Santa's office. `rb` holds what hides while you are inside (the roof, the
// tower, the porch and the front); `b` the two side wings, which stay.
// The cabin's own three log walls and its room are arctic-site.js's.
export function officeHouse(b, C, bulbs) {
  const f = frame(b, C.x, C.z), g = f, { w, d, h } = C, z1 = d / 2, rects = [];
  cabinBody(f, w, d, h, [WOOD.log, WOOD.log2]);
  door(f, 0, z1 + 0.14, '#c8102e', true); // (inside is its own room: core/arctic-rooms.js)
  gableWall(f, { x: -w / 2, span: d, len: 0.3, h, color: WOOD.core, turn: true }); gableWall(f, { x: w / 2, span: d, len: 0.3, h, color: WOOD.core, turn: true });
  gableRoof(f, { span: d, len: w + 0.9, h, turn: true });
  for (const x of [-4.1, 4.1]) pane(f, x, 1.8, z1 + 0.16, 1.7, 1.25);
  // The wings, lower and set back.
  const W = { w: 4.2, d: 6, h: 2.9, z: -0.9 };
  for (const s of [-1, 1]) {
    const x = s * (w / 2 + W.w / 2 + 0.1), z = W.z, front = z + W.d / 2;
    g.box(W.w, 0.34, W.d + 0.3, x, 0.17, z, WOOD.stone);
    g.box(W.w - 0.1, W.h, W.d - 0.1, x, W.h / 2, z, WOOD.core);
    logWall(g, x - W.w / 2, front, x + W.w / 2, front, W.h, { ends: 0.1 }); logWall(g, x + s * W.w / 2, z - W.d / 2, x + s * W.w / 2, front, W.h);
    gableWall(g, { x, z, span: W.d, len: W.w - 0.1, h: W.h, color: WOOD.core, turn: true });
    gableRoof(g, { x: x + s * 0.2, z, span: W.d, len: W.w + 0.7, h: W.h, turn: true });
    for (const k of [-1, 1]) pane(g, x + k * 1.05, 1.65, front + 0.16, 1.1, 1.1);
    chimney(g, x + s * 0.7, z - 1, 3.9, 5.9);
    bulbs.mini.push(...eave(g, x - W.w / 2, x + W.w / 2 + s * 0.2, W.h - 0.6, front + 0.66));
    rects.push([C.x + x, C.z + z, W.w + 0.4, W.d + 0.4]);
  }
  // The porch and, behind its gable, the tower.
  porch(f, 0, z1, { w: 4.6, depth: 2.2, h: 3.0, back: 2.6 });
  const tz = z1 - 2.5, S = 4.2, y0 = h + 0.4, y1 = 8.6, half = S / 2;
  f.box(S - 0.1, y1 - y0, S - 0.1, 0, (y0 + y1) / 2, tz, WOOD.core);
  f.box(S + 0.14, 1.5, S + 0.14, 0, 5.7, tz, WOOD.stone);
  for (let i = 0; i < 18; i++) f.box(0.5, 0.26, 0.06, -half + 0.35 + (i % 6) * 0.7, 5.25 + Math.floor(i / 6) * 0.42, tz + half + 0.09, WOOD.stone2);
  for (const s of [-1, 1]) for (const k of [-1, 1]) f.add(new THREE.CylinderGeometry(0.2, 0.2, y1 - 6.4, 9), WOOD.log, s * half, (6.4 + y1) / 2, tz + k * half);
  for (let i = 0; i < 4; i++) { // lit windows on all four sides
    const q = frame(b, C.x, C.z + tz, i * Math.PI / 2);
    q.box(S + 0.2, 0.18, 0.2, 0, 6.5, half, WOOD.trim);
    for (const x of [-1.25, 0, 1.25]) { q.box(1.08, 1.5, 0.08, x, 7.42, half, WOOD.trim); q.box(0.9, 1.3, 0.06, x, 7.42, half + 0.04, WOOD.glow, { basic: true }); q.box(0.05, 1.3, 0.04, x, 7.42, half + 0.09, WOOD.dark); q.box(0.9, 0.05, 0.04, x, 7.5, half + 0.09, WOOD.dark); }
    bulbs.mini.push(...eave(q, -half - 0.8, half + 0.8, 8.42, half + 0.85));
  }
  // Its roof: a wide snowy skirt sweeping up into a red-brown spire (four-sided, squared to the walls).
  const ring = [[3.9, 8.45], [4.35, 8.5], [4.3, 8.85], [3.3, 9.7], [2.45, 10.7], [1.85, 11.8]].map(([r, y]) => new THREE.Vector2(r, y));
  f.add(new THREE.LatheGeometry(ring, 4), WOOD.snow, 0, 0, tz, { ry: Math.PI / 4 });
  f.box(6, 0.12, 6, 0, 8.5, tz, WOOD.dark);
  f.add(new THREE.LatheGeometry([[1.9, 11.7], [1.25, 13.4], [0.62, 15.6], [0.06, 18]].map(([r, y]) => new THREE.Vector2(r, y)), 4), '#c0602f', 0, 0, tz, { ry: Math.PI / 4 });
  for (const s of [-1, 1]) for (const k of [-1, 1]) f.add(new THREE.ConeGeometry(0.34, 2.2, 5), WOOD.snow, s * 0.95, 12.2, tz + k * 0.95, { rz: s * 0.22, rx: -k * 0.22 }); // snow caught on its corners
  f.add(new THREE.CylinderGeometry(0.03, 0.06, 1.8, 6), WOOD.snow, 0, 18.7, tz);
  f.add(new THREE.SphereGeometry(0.16, 8, 6), '#ffe08a', 0, 19.6, tz, { basic: true });
  bulbs.mini.push(...eave(f, -w / 2 - 0.3, -2.9, h - 0.62, z1 + 0.66), ...eave(f, 2.9, w / 2 + 0.3, h - 0.62, z1 + 0.66), ...rake(f, 0, z1 + 2.7, 4.6, 3.0, 0.45, PITCH));
  doorTrees(f, [-3.2, 3.2], z1 + 1.7, bulbs.mini);
  rects.push([C.x - 2.3, C.z + z1 + 2.2, 0.5, 0.5], [C.x + 2.3, C.z + z1 + 2.2, 0.5, 0.5], [C.x - 3.2, C.z + z1 + 1.7, 0.9, 0.9], [C.x + 3.2, C.z + z1 + 1.7, 0.9, 0.9]);
  return { sign: { w: 4.1, x: C.x, y: 2.5, z: C.z + z1 + 2.42 }, rects };
}

export { frame, logWall, gableWall, gableRoof, porch, pane, rake, wreathOn, WOOD, PITCH, door, chimney, stoneFoot, eave, doorTrees, cabinBody }; // (the airport, the rooms, the elves' homes: core/arctic-airport.js, arctic-rooms.js, elf-homes.js)
