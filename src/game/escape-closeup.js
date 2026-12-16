// The escape room's close-up (Yozi 2026-12-10: "when I look into a thing,
// zoom in and show it in detail", "like the Flash escape games"). The thing
// you are looking into is drawn alone and large, in a small 3D view of its
// own at the top of its panel: drag to turn it, tap its parts (a typewriter's
// keys go down, a locked drawer rattles, a dial turns). What the game has
// already opened is open here too (the drawer, the toolbox's lid, the safe).
// Number locks are set on the thing's own wheels; the server still judges. The models are made here from boxes and cylinders,
// in far more pieces than the ones standing in the room, because only one
// is ever drawn. Downloaded the first time a thing that has one is looked
// into (game/escape-room.js).
import * as THREE from 'three';

const C = {
  wood: '#7a5433', woodDark: '#4e351f', woodLight: '#a8794a', iron: '#3a3d42', ironLight: '#6a7078', steel: '#9aa0a6', chrome: '#d5d9de',
  brass: '#c9a23f', green: '#2f5d4a', greenDark: '#1f3f33', cream: '#f1e8d2', paper: '#fbf6e6', black: '#1c1c1e', red: '#c0392b', redDark: '#8f2a20',
  safe: '#34453b', safeDark: '#26332b', cabinet: '#7d8791', cabinetDark: '#5e6770', felt: '#3f6b54', gold: '#f3d98b',
  denim: '#3b4a5e', denimDark: '#2a3646',
  cyan: '#22b8cf', magenta: '#e64980', yellow: '#f5c518', ink: '#2a2d31', lamp: '#ffe9b0',
};
const mats = new Map();
const mat = (color, glow = false) => {
  const key = color + (glow ? '!' : '');
  if (!mats.has(key)) mats.set(key, glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color }));
  return mats.get(key);
};
const geos = new Map();
const geo = (key, make) => { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); };
function box(g, w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), mat(color, o.glow));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
}
// A cylinder standing up (axis 'x' or 'z': lying along that axis).
function cyl(g, r, h, color, x = 0, y = 0, z = 0, axis = 'y', seg = 16, r2 = r) {
  const m = new THREE.Mesh(geo(`c${r},${r2},${h},${seg}`, () => new THREE.CylinderGeometry(r, r2, h, seg)), mat(color));
  m.position.set(x, y, z);
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  g.add(m);
  return m;
}
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
// A lock of n number wheels on a brass plate. With s.lock ({ n, digits,
// change }) and the thing still shut, the wheels are the lock itself
// (Yozi 2026-12-11): each shows its digit and turns when tapped, its upper
// half one up, its lower half one down; the view comes close to them.
function digitFace(fx, v) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 96;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex });
  fx.trash.push(tex, m);
  const draw = (d) => {
    const g = c.getContext('2d');
    g.fillStyle = '#f6efdc'; g.fillRect(0, 0, 64, 96);
    g.fillStyle = '#b9ad90'; g.font = '700 15px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('▲', 32, 11); g.fillText('▼', 32, 86);
    g.fillStyle = '#1c1c1e'; g.font = '900 52px sans-serif';
    g.fillText(String(d), 32, 50);
    tex.needsUpdate = true;
  };
  draw(v);
  return { m, draw };
}
function wheels(g, n, x, y, z, s, fx) {
  const L = s?.open ? null : s?.lock;
  if (L) n = L.n;
  const plate = box(g, 0.05 + n * 0.055, L ? 0.12 : 0.1, 0.02, C.brass, x, y, z);
  for (let i = 0; i < n; i++) {
    const cx = x + (i - (n - 1) / 2) * 0.055;
    if (!L) { cyl(g, 0.035, 0.045, i % 2 ? C.cream : C.chrome, cx, y, z + 0.012, 'x', 10); continue; }
    const w = group(g, cx, y, z + 0.012);
    const face = digitFace(fx, L.digits[i]);
    const tile = new THREE.Mesh(geo('wheelFace', () => new THREE.PlaneGeometry(0.048, 0.086)), face.m);
    tile.position.z = 0.012;
    w.add(tile);
    const turn = (dir) => {
      L.digits[i] = (L.digits[i] + dir + 10) % 10;
      face.draw(L.digits[i]);
      fx.sound('tock');
      fx.tween(tile.position, 'y', dir * 0.008, 60, true);
      L.change?.();
    };
    tile.userData.wheel = (hit) => turn(w.worldToLocal(hit.point.clone()).y >= 0 ? 1 : -1);
    fx.turns.push(turn);
  }
  if (L) fx.lockAt = plate;
}

// Something written or printed on a thing: a flat face painted once on a
// canvas (paint(g, W, H)), facing +z unless turned (o.rx, o.ry).
function sign(fx, g, w, h, paint, x = 0, y = 0, z = 0, o = {}) {
  const c = document.createElement('canvas');
  const k = 200 / Math.max(w, h);
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  paint(c.getContext('2d'), c.width, c.height);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex });
  fx.trash.push(tex, m);
  const mesh = new THREE.Mesh(geo(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), m);
  mesh.position.set(x, y, z);
  if (o.rx) mesh.rotation.x = o.rx;
  if (o.ry) mesh.rotation.y = o.ry;
  g.add(mesh);
  return mesh;
}

// --- Finer parts (2026-12-14, Yozi: "the detail"): every thing gets the parts
// a real one has, what moves is moved by a tap, and wood, iron, brass, paper
// and rubber read apart.
const ball = (g, r, color, x, y, z, glow = false) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 16, 12)), mat(color, glow));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new THREE.TorusGeometry(r, t, 8, 28, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
// A turned shape (a lamp's foot, an oil can): its outline spun round.
const turned = (g, key, pts, color, x, y, z) => {
  const m = new THREE.Mesh(geo(`l${key}`, () => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 18)), mat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const sidedMats = new Map();
const sided = (color) => { if (!sidedMats.has(color)) sidedMats.set(color, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); return sidedMats.get(color); };
// A few words on a plate, a label or a sticker.
const words = (fx, g, w, h, str, x, y, z, o = {}) => sign(fx, g, w, h, (c, W, H) => {
  c.fillStyle = o.bg || '#f1e8d2'; c.fillRect(0, 0, W, H);
  if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = Math.max(2, H * 0.08); c.strokeRect(0, 0, W, H); }
  c.fillStyle = o.fg || '#1c1c1e'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `${o.weight || 800} ${Math.round(H * (o.size || 0.58))}px ${o.font || 'sans-serif'}`;
  c.fillText(str, W / 2, H / 2 + 1, W * 0.92);
}, x, y, z, o);
// A sheet with ruled lines of "writing" (no words: nothing here is a clue).
const sheet = (fx, g, w, h, x, y, z, o = {}) => sign(fx, g, w, h, (c, W, H) => {
  c.fillStyle = o.bg || '#fbf6e6'; c.fillRect(0, 0, W, H);
  c.fillStyle = o.fg || '#8d8676';
  if (o.head) { c.fillStyle = o.head; c.fillRect(W * 0.1, H * 0.08, W * 0.5, H * 0.07); c.fillStyle = o.fg || '#8d8676'; }
  const n = o.lines || 7;
  for (let i = 0; i < n; i++) c.fillRect(W * 0.1, H * (0.24 + (i * 0.66) / n), W * (0.8 - ((i * 37) % 5) * 0.07), Math.max(1.5, H * 0.018));
}, x, y, z, o);
// A painted face cut round (a dial, a key top).
const round = (mesh, r) => { mesh.geometry = geo(`o${r}`, () => new THREE.CircleGeometry(r, 28)); return mesh; };
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
// A hex bolt head, facing +z.
const bolt = (g, x, y, z, r = 0.022, color = C.steel) => cyl(g, r, 0.02, color, x, y, z, 'z', 6);
// A bar handle on two posts, along x, standing out toward +z.
function barPull(g, w, x, y, z, color = C.chrome, r = 0.014) {
  for (const sx of [-1, 1]) cyl(g, r * 0.8, 0.05, color, x + sx * (w / 2 - 0.02), y, z + 0.025, 'z', 8);
  cyl(g, r, w, color, x, y, z + 0.05, 'x', 10);
}

// --- The things ------------------------------------------------------------
// Each: (root, s, fx) → nothing. s: what is open ({ open }), fx: { tween(obj,
// key, to, ms, back?), sound(name) }. A mesh's userData.tap is run when it is
// tapped.
const MODELS = {
  // The owner's desk: a typewriter with every key lettered, a banker's lamp,
  // a pedestal of drawers, the things he left on it, the locked drawer.
  desk(root, s, fx) {
    box(root, 2.3, 0.06, 1.1, C.wood, 0, 0.01, 0);
    box(root, 2.36, 0.03, 1.16, C.woodDark, 0, -0.03, 0); // the top's moulded edge
    box(root, 2.2, 0.08, 0.04, C.woodDark, 0, -0.09, 0.5); // the rail the drawers hang under
    box(root, 2.1, 0.62, 0.04, C.woodDark, 0, -0.36, -0.5); // the back panel
    box(root, 0.08, 0.72, 1.0, C.woodDark, 1.1, -0.41, 0);
    box(root, 0.02, 0.5, 0.8, C.wood, 1.145, -0.4, 0); // (its raised field)
    for (const sz of [-1, 1]) box(root, 0.12, 0.05, 0.12, C.black, 1.1, -0.79, sz * 0.42);
    // The pedestal: two drawers that slide, a plinth.
    const ped = group(root, -0.8, -0.41, 0);
    box(ped, 0.62, 0.72, 1.0, C.woodDark, 0, 0, 0);
    box(ped, 0.66, 0.06, 1.04, C.black, 0, -0.38, 0);
    for (let i = 0; i < 2; i++) {
      const d = group(ped, 0, 0.16 - i * 0.34, 0.5);
      box(d, 0.54, 0.3, 0.03, C.wood, 0, 0, 0.015);
      box(d, 0.46, 0.22, 0.012, C.woodLight, 0, 0, 0.034);
      box(d, 0.5, 0.24, 0.6, C.woodLight, 0, -0.02, -0.3);
      box(d, 0.44, 0.012, 0.5, i ? C.cream : C.paper, 0, 0.09, -0.3, { ry: 0.08 });
      box(d, 0.2, 0.035, 0.004, C.brass, 0, 0, 0.041);
      ring(d, 0.06, 0.009, C.brass, 0, 0.005, 0.052, { arc: Math.PI, rz: Math.PI });
      tapAll(d, () => { fx.sound('tock'); fx.tween(d.position, 'z', d.position.z > 0.6 ? 0.5 : 0.86, 240); });
    }
    // The drawer: shut and locked, or pulled out with the layout sheet in it.
    const drawer = group(root, 0.45, -0.21, 0.5);
    box(drawer, 0.9, 0.26, 0.04, C.wood, 0, 0, 0.02);
    for (const sy of [-1, 1]) box(drawer, 0.84, 0.014, 0.008, C.woodLight, 0, sy * 0.108, 0.043);
    for (const sx of [-1, 1]) box(drawer, 0.014, 0.23, 0.008, C.woodLight, sx * 0.42, 0, 0.043);
    box(drawer, 0.84, 0.2, 0.6, C.woodLight, 0, -0.01, -0.3);
    for (const sx of [-1, 1]) cyl(drawer, 0.012, 0.05, C.brass, sx * 0.11, 0.075, 0.06, 'z', 8);
    cyl(drawer, 0.018, 0.26, C.brass, 0, 0.075, 0.085, 'x', 10);
    wheels(drawer, 4, 0, -0.04, 0.045, s, fx);
    if (s.open) {
      drawer.position.z = 0.92;
      const lay = group(drawer, 0, 0.095, -0.3);
      lay.rotation.y = 0.15;
      sheet(fx, lay, 0.6, 0.42, 0, 0, 0, { rx: -Math.PI / 2, lines: 9, head: '#c0392b' });
      box(drawer, 0.012, 0.012, 0.3, C.yellow, 0.34, 0.1, -0.28, { ry: 0.5 }); // a pencil
    }
    tapAll(drawer, () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(drawer.position, 'z', 0.54, 70, true); });
    // The blotter, and what he left on it.
    box(root, 0.86, 0.012, 0.6, C.greenDark, 0.62, 0.046, 0.16);
    for (const sx of [-1, 1]) box(root, 0.07, 0.016, 0.6, C.woodDark, 0.62 + sx * 0.43, 0.048, 0.16);
    const proofs = group(root, 0.6, 0.056, 0.2);
    for (let i = 0; i < 4; i++) box(proofs, 0.42, 0.006, 0.56, i % 2 ? C.cream : C.paper, 0, i * 0.007, 0, { ry: (i - 1.5) * 0.05 });
    const topSheet = group(proofs, 0, 0.03, 0);
    topSheet.rotation.y = 0.08;
    sheet(fx, topSheet, 0.42, 0.56, 0, 0, 0, { rx: -Math.PI / 2, lines: 11 });
    const pen = group(root, 0.9, 0.07, 0.3);
    pen.rotation.y = 0.9;
    cyl(pen, 0.012, 0.26, C.black, 0, 0, 0, 'x', 8);
    cyl(pen, 0.013, 0.03, C.brass, 0.05, 0, 0, 'x', 8);
    cyl(pen, 0.004, 0.05, C.gold, -0.15, 0, 0, 'x', 6, 0.011);
    // An ink bottle, a stamp on its pad, a cup gone cold.
    cyl(root, 0.06, 0.09, C.ink, 0.3, 0.085, -0.34);
    cyl(root, 0.035, 0.03, C.brass, 0.3, 0.145, -0.34);
    box(root, 0.2, 0.03, 0.14, C.iron, 1.0, 0.055, -0.36);
    box(root, 0.17, 0.012, 0.11, C.redDark, 1.0, 0.072, -0.36);
    const stamp = group(root, 0.98, 0.08, -0.36);
    box(stamp, 0.09, 0.03, 0.06, C.woodLight, 0, 0.015, 0);
    cyl(stamp, 0.018, 0.07, C.woodLight, 0, 0.06, 0);
    ball(stamp, 0.03, C.woodDark, 0, 0.11, 0);
    tapAll(stamp, () => { fx.sound('bump'); fx.tween(stamp.position, 'y', 0.13, 110, true); });
    const cup = group(root, 0.16, 0.04, 0.36);
    cyl(cup, 0.085, 0.012, C.cream, 0, 0.006, 0, 'y', 18);
    cyl(cup, 0.05, 0.08, C.paper, 0, 0.05, 0, 'y', 16, 0.04);
    cyl(cup, 0.043, 0.004, '#3b2414', 0, 0.089, 0, 'y', 16);
    ring(cup, 0.026, 0.008, C.paper, 0.06, 0.05, 0);
    // The typewriter.
    const tw = group(root, -0.35, 0.04, 0.05);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(tw, 0.035, 0.02, C.black, sx * 0.4, 0.008, sz * 0.33);
    box(tw, 0.95, 0.15, 0.8, C.green, 0, 0.09, 0);
    box(tw, 0.97, 0.02, 0.82, C.greenDark, 0, 0.022, 0);
    box(tw, 0.95, 0.2, 0.36, C.green, 0, 0.26, -0.22);
    box(tw, 0.9, 0.03, 0.42, C.greenDark, 0, 0.19, 0.17, { rx: 0.3 });
    for (const sx of [-1, 1]) box(tw, 0.03, 0.1, 0.44, C.green, sx * 0.46, 0.2, 0.16, { rx: 0.3 });
    words(fx, tw, 0.34, 0.055, 'EULJI  No.3', 0, 0.3, -0.036, { bg: '#c9a23f', fg: '#3a2a08', size: 0.62 });
    box(tw, 0.36, 0.07, 0.012, C.brass, 0, 0.3, -0.044);
    const keys = 'QWERTYUIOPASDFGHJKL.ZXCVBNM,-!';
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 10; i++) {
        const k = group(tw, (i - 4.5) * 0.082 + r * 0.02, 0.27 - r * 0.05, 0.05 + r * 0.12);
        cyl(k, 0.034, 0.02, C.chrome, 0, 0, 0, 'y', 12);
        cyl(k, 0.029, 0.012, C.black, 0, 0.012, 0, 'y', 12);
        cyl(k, 0.006, 0.08, C.steel, 0, -0.045, 0, 'y', 6);
        const face = sign(fx, k, 0.046, 0.046, (c, W, H) => {
          c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, W, H);
          c.fillStyle = '#f1e8d2'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.47, 0, 7); c.fill();
          c.fillStyle = '#1c1c1e'; c.font = `900 ${Math.round(H * 0.6)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(keys[r * 10 + i], W / 2, H / 2 + 2);
        }, 0, 0.0185, 0, { rx: -Math.PI / 2 });
        round(face, 0.027);
        k.userData.ch = keys[r * 10 + i];
        tapAll(k, () => { fx.sound('tock'); fx.tween(k.position, 'y', k.position.y - 0.03, 70, true); fx.tween(arm.rotation, 'x', -0.9, 70, true); });
      }
    }
    const space = box(tw, 0.5, 0.02, 0.05, C.black, 0.02, 0.1, 0.39);
    space.userData.tap = () => { fx.sound('tock'); fx.tween(space.position, 'y', 0.08, 70, true); fx.tween(carriage.position, 'x', carriage.position.x - 0.03, 90); };
    // The type basket and the bar that strikes.
    for (let i = 0; i < 13; i++) box(tw, 0.012, 0.16, 0.012, C.steel, (i - 6) * 0.03, 0.34, -0.04 - Math.abs(i - 6) * 0.004, { rz: (i - 6) * -0.09, rx: -0.5 });
    const arm = group(tw, 0, 0.3, -0.02);
    box(arm, 0.014, 0.2, 0.014, C.chrome, 0, 0.1, 0);
    box(arm, 0.03, 0.03, 0.02, C.steel, 0, 0.2, 0);
    // The ribbon: two spools and the red-and-black band between them.
    for (const sx of [-1, 1]) {
      cyl(tw, 0.07, 0.03, C.black, sx * 0.3, 0.38, -0.12, 'y', 14);
      cyl(tw, 0.075, 0.006, C.ironLight, sx * 0.3, 0.397, -0.12, 'y', 14);
      cyl(tw, 0.02, 0.02, C.brass, sx * 0.3, 0.405, -0.12, 'y', 8);
    }
    box(tw, 0.6, 0.012, 0.004, C.redDark, 0, 0.385, -0.06);
    box(tw, 0.6, 0.012, 0.004, C.black, 0, 0.373, -0.06);
    // The carriage: roller, knobs, the paper under its bail, the return lever.
    const carriage = group(tw, 0, 0.42, -0.3);
    cyl(carriage, 0.06, 1.0, C.black, 0, 0, 0, 'x', 18);
    for (const sx of [-1, 1]) {
      cyl(carriage, 0.075, 0.05, C.ironLight, sx * 0.54, 0, 0, 'x', 14);
      for (let j = 0; j < 8; j++) box(carriage, 0.05, 0.012, 0.012, C.iron, sx * 0.54, Math.sin((j * Math.PI) / 4) * 0.075, Math.cos((j * Math.PI) / 4) * 0.075);
      box(carriage, 0.03, 0.14, 0.12, C.green, sx * 0.49, -0.03, 0);
    }
    const page = group(carriage, 0, 0.26, -0.05);
    page.rotation.x = -0.18;
    box(page, 0.56, 0.5, 0.008, C.paper, 0, 0, 0);
    sheet(fx, page, 0.5, 0.22, 0, -0.1, 0.005, { lines: 4, fg: '#2a2d31' });
    box(carriage, 1.0, 0.02, 0.02, C.chrome, 0, 0.08, 0.05);
    for (const sx of [-1, 1]) cyl(carriage, 0.02, 0.05, C.black, sx * 0.2, 0.08, 0.05, 'x', 10);
    box(carriage, 0.9, 0.03, 0.006, C.steel, 0, 0.035, 0.066); // the ruler of the paper scale
    for (let j = 0; j < 9; j++) box(carriage, 0.004, 0.016, 0.002, C.black, (j - 4) * 0.1, 0.04, 0.07);
    const lever = group(carriage, -0.5, 0.1, 0.06);
    lever.rotation.y = -0.6;
    box(lever, 0.26, 0.02, 0.03, C.chrome, -0.12, 0, 0);
    ball(lever, 0.022, C.chrome, -0.25, 0, 0);
    tapAll(lever, () => { fx.sound('reveal'); fx.tween(carriage.position, 'x', 0, 260); });
    const bell = cyl(tw, 0.05, 0.03, C.brass, 0.38, 0.37, -0.3, 'y', 12, 0.02); // the end-of-line bell
    bell.userData.tap = () => fx.sound('reveal');
    // A banker's lamp: a weighted foot, a curved neck, the green glass shade, a pull chain.
    const lamp = group(root, 0.86, 0.04, -0.3);
    turned(lamp, 'lampfoot', [[0, 0], [0.15, 0], [0.15, 0.02], [0.1, 0.04], [0.03, 0.06], [0.02, 0.1], [0, 0.1]], C.brass, 0, 0, 0);
    cyl(lamp, 0.014, 0.3, C.brass, 0, 0.24, 0);
    ball(lamp, 0.024, C.brass, 0, 0.2, 0);
    ring(lamp, 0.05, 0.012, C.brass, 0, 0.39, 0.05, { arc: Math.PI / 2, ry: -Math.PI / 2, rz: Math.PI / 2 });
    const shade = new THREE.Mesh(geo('lampshade', () => new THREE.CylinderGeometry(0.11, 0.11, 0.4, 16, 1, false, 0, Math.PI)), sided(C.felt));
    shade.rotation.set(0, 0, Math.PI / 2);
    shade.position.set(0, 0.42, 0.08);
    lamp.add(shade);
    for (const sx of [-1, 1]) cyl(lamp, 0.112, 0.012, C.brass, sx * 0.2, 0.42, 0.08, 'x', 16);
    const bulb = cyl(lamp, 0.03, 0.26, C.lamp, 0, 0.43, 0.08, 'x', 10);
    bulb.material = mat(C.lamp, true);
    const chain = group(lamp, 0.12, 0.4, 0.12);
    for (let i = 0; i < 6; i++) ball(chain, 0.008, C.brass, 0, -i * 0.022, 0);
    ball(chain, 0.014, C.brass, 0, -0.14, 0);
    const flick = () => { fx.sound('tock'); bulb.visible = !bulb.visible; fx.tween(chain.position, 'y', 0.37, 90, true); };
    shade.userData.tap = flick;
    tapAll(chain, flick);
    return { fit: 1.75, y: 0.1 };
  },
  // The filing cabinet: four drawers on label holders and bar pulls; the top
  // one opens with the lock. On top, what an office piles there.
  cabinet(root, s, fx) {
    box(root, 0.9, 1.9, 0.8, C.cabinet, 0, 0, 0);
    box(root, 0.94, 0.04, 0.84, C.cabinetDark, 0, 0.97, 0);
    box(root, 0.92, 0.08, 0.82, C.black, 0, -0.99, 0);
    for (const sx of [-1, 1]) box(root, 0.006, 1.7, 0.6, C.cabinetDark, sx * 0.452, 0, 0); // (the pressed side panels)
    const names = ['A – F', 'G – M', 'N – S', 'T – Z'];
    for (let i = 0; i < 4; i++) {
      box(root, 0.86, 0.014, 0.02, C.black, 0, 0.93 - i * 0.46, 0.4); // the gap over each drawer
      const d = group(root, 0, 0.7 - i * 0.46, 0.4);
      box(d, 0.82, 0.4, 0.03, C.cabinetDark, 0, 0, 0.015);
      box(d, 0.76, 0.34, 0.012, '#8d97a1', 0, 0, 0.034);
      barPull(d, 0.34, 0, -0.06, 0.035);
      box(d, 0.26, 0.12, 0.012, C.brass, -0.14, 0.09, 0.04); // the label holder
      words(fx, d, 0.22, 0.085, names[i], -0.14, 0.09, 0.0475, { size: 0.5, font: 'serif' });
      if (i === 0) {
        wheels(d, 3, 0.27, 0.12, 0.04, s, fx);
        box(d, 0.78, 0.34, 0.7, C.cabinet, 0, -0.02, -0.36);
        if (s.open) {
          d.position.z = 0.95;
          for (const sx of [-1, 1]) box(d, 0.012, 0.012, 0.68, C.chrome, sx * 0.37, 0.16, -0.36); // the rails the folders hang on
          const tabs = [C.red, C.yellow, C.felt, C.denim, C.cyan, C.magenta];
          for (let j = 0; j < 6; j++) {
            const f = group(d, 0, 0.04, -0.08 - j * 0.1);
            f.rotation.x = -0.1;
            box(f, 0.7, 0.3, 0.014, j % 2 ? '#d9b97a' : '#cfae6c', 0, 0, 0);
            box(f, 0.66, 0.27, 0.008, C.paper, 0, 0.01, -0.012);
            box(f, 0.11, 0.04, 0.014, tabs[j], -0.26 + j * 0.1, 0.165, 0);
          }
        }
      } else {
        cyl(d, 0.022, 0.012, C.chrome, 0.3, 0.1, 0.04, 'z', 12); // its own little key lock
        box(d, 0.006, 0.02, 0.004, C.black, 0.3, 0.1, 0.047);
      }
      const open = i === 0 && s.open;
      tapAll(d, () => { fx.sound(open ? 'pop' : 'bump'); if (!open) fx.tween(d.position, 'z', 0.44, 70, true); });
    }
    // On top: an archive box, a pile of ledgers, a jar of pencils.
    const arch = group(root, -0.16, 0.99, -0.05);
    arch.rotation.y = 0.12;
    box(arch, 0.44, 0.24, 0.5, '#b9925a', 0, 0.12, 0);
    box(arch, 0.46, 0.06, 0.52, '#a57f4a', 0, 0.25, 0);
    box(arch, 0.1, 0.03, 0.01, C.black, 0, 0.14, 0.251);
    words(fx, arch, 0.26, 0.08, '1978', 0, 0.06, 0.2515, { size: 0.7, font: 'serif' });
    for (let i = 0; i < 3; i++) box(root, 0.3 - i * 0.02, 0.035, 0.4, [C.greenDark, C.redDark, C.denim][i], 0.27, 1.01 + i * 0.036, 0.12, { ry: (i - 1) * 0.12 });
    box(root, 0.27, 0.005, 0.37, C.paper, 0.27, 1.1, 0.12, { ry: 0.12 });
    const jar = group(root, 0.3, 0.99, -0.24);
    cyl(jar, 0.05, 0.12, C.steel, 0, 0.06, 0, 'y', 14);
    for (let i = 0; i < 4; i++) box(jar, 0.012, 0.2, 0.012, [C.yellow, C.red, C.yellow, C.denim][i], (i - 1.5) * 0.018, 0.14, (i % 2) * 0.02 - 0.01, { rz: (i - 1.5) * 0.12 });
    return { fit: 2.0, y: 0.12 };
  },
  // The red toolbox: pressed ribs, corner guards, two toggle latches, a hasp
  // with a number lock; inside, the tray of tools and the press's manual.
  toolbox(root, s, fx) {
    box(root, 1.5, 0.5, 0.7, C.red, 0, 0, 0);
    box(root, 1.46, 0.03, 0.66, C.black, 0, -0.26, 0);
    for (const y of [-0.12, 0.02]) for (const sz of [-1, 1]) box(root, 1.3, 0.03, 0.012, C.redDark, 0, y, sz * 0.352);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) { box(root, 0.07, 0.52, 0.07, C.redDark, sx * 0.72, 0, sz * 0.32); box(root, 0.09, 0.09, 0.09, C.steel, sx * 0.715, -0.21, sz * 0.315); }
      // A drop handle at each end.
      box(root, 0.012, 0.1, 0.3, C.steel, sx * 0.757, 0.04, 0);
      for (const sz of [-1, 1]) cyl(root, 0.014, 0.05, C.chrome, sx * 0.78, 0.04, sz * 0.1, 'x', 8);
      cyl(root, 0.018, 0.24, C.black, sx * 0.805, 0.04, 0, 'z', 10);
    }
    for (let i = 0; i < 3; i++) cyl(root, 0.022, 0.16, C.chrome, (i - 1) * 0.5, 0.25, -0.365, 'x', 10); // the hinge
    const lid = group(root, 0, 0.25, -0.35);
    box(lid, 1.5, 0.14, 0.7, C.red, 0, 0.07, 0.35);
    box(lid, 1.52, 0.03, 0.72, C.redDark, 0, 0.005, 0.35);
    for (const sz of [-1, 0, 1]) box(lid, 1.3, 0.012, 0.07, '#d2473a', 0, 0.146, 0.35 + sz * 0.2);
    for (const sx of [-1, 1]) { box(lid, 0.05, 0.07, 0.07, C.chrome, sx * 0.24, 0.175, 0.35); box(lid, 0.09, 0.01, 0.11, C.chrome, sx * 0.24, 0.145, 0.35); }
    cyl(lid, 0.022, 0.5, C.chrome, 0, 0.2, 0.35, 'x', 10);
    cyl(lid, 0.03, 0.3, C.black, 0, 0.2, 0.35, 'x', 12);
    box(lid, 0.16, 0.16, 0.014, C.steel, 0, 0.0, 0.708); // the hasp, hanging from the lid
    box(root, 0.07, 0.05, 0.03, C.chrome, 0, 0.12, 0.365); // its staple
    // The latches: flipped up by a tap (the lock still holds the lid).
    for (const sx of [-1, 1]) {
      box(root, 0.12, 0.1, 0.012, C.steel, sx * 0.5, 0.14, 0.357);
      box(lid, 0.1, 0.03, 0.02, C.chrome, sx * 0.5, 0.03, 0.712);
      const latch = group(root, sx * 0.5, 0.1, 0.37);
      box(latch, 0.08, 0.16, 0.012, C.chrome, 0, 0.08, 0);
      box(latch, 0.1, 0.025, 0.02, C.chrome, 0, 0.165, 0.004);
      latch.userData.latch = true;
      if (s.open) latch.rotation.x = 2.2;
    }
    const sticker = group(root, -0.42, -0.08, 0.353);
    sticker.rotation.z = -0.06;
    words(fx, sticker, 0.34, 0.11, '을지인쇄', 0, 0, 0, { fg: '#c0392b', edge: '#c0392b', size: 0.6 });
    for (const [x, y, w] of [[0.5, -0.17, 0.16], [0.35, 0.1, 0.07], [-0.1, -0.2, 0.1]]) box(root, w, 0.008, 0.004, '#d98a80', x, y, 0.352, { rz: 0.2 }); // scuffs
    if (s.open) {
      lid.rotation.x = -1.9;
      box(root, 1.42, 0.012, 0.62, '#5e1a14', 0, 0.253, 0); // (looking down into it)
      for (const sz of [-1, 1]) box(root, 1.5, 0.05, 0.04, C.red, 0, 0.27, sz * 0.33);
      for (const sx of [-1, 1]) box(root, 0.04, 0.05, 0.7, C.red, sx * 0.73, 0.27, 0);
      const inn = group(root, 0, 0.06, 0);
      box(inn, 1.4, 0.02, 0.6, C.steel, 0, 0.2, 0); // the tray
      for (const sx of [-1, 1]) box(inn, 0.02, 0.06, 0.6, C.steel, sx * 0.7, 0.23, 0);
      box(inn, 0.02, 0.05, 0.6, C.steel, 0.12, 0.23, 0);
      const man = group(inn, -0.3, 0.215, 0.0);
      man.rotation.y = 0.14;
      box(man, 0.62, 0.03, 0.46, C.cream, 0, 0.015, 0);
      sign(fx, man, 0.62, 0.46, (c, W, H) => {
        c.fillStyle = '#e9dfc4'; c.fillRect(0, 0, W, H);
        c.fillStyle = '#2a2d31'; c.fillRect(W * 0.08, H * 0.1, W * 0.84, H * 0.16);
        c.fillStyle = '#e9dfc4'; c.font = `900 ${Math.round(H * 0.11)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('MANUAL', W / 2, H * 0.185);
        c.strokeStyle = '#2a2d31'; c.lineWidth = 3;
        c.beginPath(); c.arc(W * 0.5, H * 0.62, H * 0.2, 0, 7); c.stroke();
        c.beginPath(); c.arc(W * 0.5, H * 0.62, H * 0.05, 0, 7); c.fill();
        for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; c.beginPath(); c.moveTo(W * 0.5 + Math.cos(a) * H * 0.05, H * 0.62 + Math.sin(a) * H * 0.05); c.lineTo(W * 0.5 + Math.cos(a) * H * 0.2, H * 0.62 + Math.sin(a) * H * 0.2); c.stroke(); }
      }, 0, 0.031, 0, { rx: -Math.PI / 2 });
      // A spanner, a screwdriver, pliers, an oily rag.
      const sp = group(inn, 0.42, 0.225, 0.14);
      sp.rotation.y = -0.5;
      box(sp, 0.4, 0.02, 0.05, C.chrome, 0, 0, 0);
      for (const sx of [-1, 1]) ring(sp, 0.04, 0.016, C.chrome, sx * 0.22, 0, 0, { rx: Math.PI / 2, arc: Math.PI * 1.5, rz: sx > 0 ? -2.3 : 0.8 });
      const sd = group(inn, 0.44, 0.235, -0.14);
      sd.rotation.y = 0.3;
      cyl(sd, 0.03, 0.18, C.yellow, -0.12, 0, 0, 'x', 10);
      cyl(sd, 0.01, 0.26, C.steel, 0.1, 0, 0, 'x', 8);
      const pl = group(inn, 0.5, 0.225, 0.0);
      for (const k of [-1, 1]) { box(pl, 0.2, 0.02, 0.03, C.denim, -0.1, 0, k * 0.03, { ry: k * 0.16 }); box(pl, 0.12, 0.02, 0.025, C.steel, 0.07, 0, k * 0.008, { ry: -k * 0.08 }); }
      cyl(pl, 0.02, 0.025, C.chrome, 0.01, 0, 0);
      box(inn, 0.3, 0.03, 0.22, C.denimDark, -0.5, 0.225, -0.18, { ry: 0.4 });
    } else wheels(root, 3, 0, 0.04, 0.37, s, fx);
    root.traverse((m) => { if (m.isMesh) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(lid.rotation, 'x', -0.07, 80, true); }; });
    for (const latch of root.children.filter((c) => c.userData.latch)) tapAll(latch, () => { fx.sound('tock'); fx.tween(latch.rotation, 'x', latch.rotation.x > 1 ? 0 : 2.2, 160); });
    return { fit: 1.25, y: 0.1 };
  },
  // The type cabinet: shallow drawers divided into boxes of sorts, a sloped
  // case on top, the composing stick the word is set in, an ink brayer.
  typecase(root, s, fx) {
    box(root, 1.6, 1.3, 0.7, C.woodDark, 0, 0, 0);
    box(root, 1.66, 0.05, 0.76, C.wood, 0, 0.66, 0);
    box(root, 1.64, 0.08, 0.74, C.black, 0, -0.68, 0);
    for (const sx of [-1, 1]) { box(root, 0.012, 1.1, 0.5, C.wood, sx * 0.803, 0, 0); for (const sz of [-1, 1]) box(root, 0.1, 0.14, 0.1, C.woodDark, sx * 0.72, -0.78, sz * 0.27); }
    const names = ['A – E', 'F – J', 'K – O', 'P – T', 'U – Z', '0 – 9'];
    for (let i = 0; i < 6; i++) {
      const d = group(root, 0, 0.5 - i * 0.2, 0.35);
      box(d, 1.5, 0.17, 0.03, i % 2 ? C.wood : C.woodLight, 0, 0, 0.015);
      box(d, 1.5, 0.012, 0.034, C.woodDark, 0, -0.079, 0.016);
      for (const sx of [-1, 1]) { // a cup pull
        const cup = new THREE.Mesh(geo('cuppull', () => new THREE.SphereGeometry(0.045, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mat(C.brass));
        cup.position.set(sx * 0.48, -0.01, 0.03);
        cup.rotation.x = Math.PI / 2;
        cup.scale.set(1.3, 0.8, 1);
        d.add(cup);
      }
      box(d, 0.26, 0.09, 0.008, C.brass, 0, 0.01, 0.034);
      words(fx, d, 0.22, 0.062, names[i], 0, 0.01, 0.0395, { size: 0.62, font: 'serif' });
      box(d, 1.44, 0.02, 0.62, C.wood, 0, -0.07, -0.3);
      for (let j = 0; j <= 8; j++) box(d, 0.012, 0.07, 0.6, C.woodLight, -0.7 + j * 0.175, -0.03, -0.3);
      for (const z of [-0.02, -0.3, -0.58]) box(d, 1.42, 0.07, 0.012, C.woodLight, 0, -0.03, z);
      for (let j = 0; j < 16; j++) for (let k = 0; k < 2; k++) box(d, 0.035, 0.06, 0.05, (j + k) % 3 ? C.steel : C.chrome, -0.64 + (j % 8) * 0.175 + k * 0.05, -0.03, -0.17 - Math.floor(j / 8) * 0.27 + k * 0.03);
      tapAll(d, () => { fx.sound('tock'); fx.tween(d.position, 'z', d.position.z > 0.5 ? 0.35 : 0.8, 220); });
    }
    // The sloped case on top: a tray of small boxes, a few sorts in each.
    const tray = group(root, 0, 0.86, -0.06);
    tray.rotation.x = 0.32;
    box(tray, 1.56, 0.03, 0.6, C.wood, 0, 0, 0);
    for (const sz of [-1, 1]) box(tray, 1.56, 0.06, 0.02, C.woodDark, 0, 0.03, sz * 0.3);
    for (let i = 0; i <= 9; i++) box(tray, 0.014, 0.05, 0.6, C.woodDark, -0.77 + i * 0.171, 0.03, 0);
    for (let j = 1; j < 4; j++) box(tray, 1.54, 0.05, 0.012, C.woodDark, 0, 0.03, -0.3 + j * 0.15);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i * 7 + j * 3) % 5) box(tray, 0.07, 0.03, 0.06, (i + j) % 2 ? C.steel : C.chrome, -0.685 + i * 0.171, 0.03, -0.225 + j * 0.15, { ry: ((i * 5 + j) % 3 - 1) * 0.3 });
    box(root, 1.5, 0.16, 0.03, C.woodDark, 0, 0.75, -0.36); // what holds the case up
    // The composing stick: a brass tray with a sliding knee; the word, once set.
    const stick = group(root, -0.1, 0.7, 0.43);
    box(stick, 0.9, 0.02, 0.14, C.brass, 0, 0, 0);
    box(stick, 0.9, 0.09, 0.016, C.brass, 0, 0.04, -0.07);
    box(stick, 0.02, 0.09, 0.14, C.brass, -0.45, 0.04, 0);
    const knee = group(stick, s.open ? 0.3 : 0.2, 0.04, 0);
    box(knee, 0.03, 0.09, 0.14, C.brass, 0, 0, 0);
    cyl(knee, 0.02, 0.03, C.steel, 0.03, 0.02, 0.04, 'x', 8);
    tapAll(knee, () => { fx.sound('tock'); fx.tween(knee.position, 'x', knee.position.x + 0.05, 90, true); });
    const n = s.open ? 5 : 0;
    for (let i = 0; i < n; i++) { box(stick, 0.11, 0.12, 0.09, C.steel, -0.36 + i * 0.125, 0.07, 0); box(stick, 0.11, 0.012, 0.012, C.iron, -0.36 + i * 0.125, 0.05, 0.046); }
    // A brayer on its ink slab, a pair of tweezers.
    box(root, 0.3, 0.02, 0.24, C.ink, 0.6, 0.7, 0.44);
    const br = group(root, 0.6, 0.75, 0.44);
    cyl(br, 0.04, 0.2, C.black, 0, 0, 0, 'x', 14);
    for (const sx of [-1, 1]) box(br, 0.012, 0.012, 0.1, C.steel, sx * 0.11, 0, 0.05);
    box(br, 0.234, 0.012, 0.012, C.steel, 0, 0, 0.1);
    cyl(br, 0.022, 0.14, C.woodLight, 0, 0, 0.17, 'z', 10);
    tapAll(br, () => { fx.sound('tock'); fx.tween(br.position, 'x', 0.52, 160, true); });
    for (const k of [-1, 1]) box(root, 0.2, 0.008, 0.012, C.chrome, 0.56, 0.69, 0.24 + k * 0.008, { ry: k * 0.05 });
    return { fit: 1.8, y: 0.16 };
  },
  // A wall lever (Yozi 2026-12-11: "pulling, in more detail"): dragged
  // down by its handle. s.open: it is down now. A cast plate bolted to the
  // wall, striped ends, the conduit that feeds it, a lamp that says which
  // way it stands.
  lever(root, s, fx) {
    box(root, 0.7, 1.3, 0.08, C.iron, 0, 0, -0.04);
    box(root, 0.5, 1.0, 0.04, C.ironLight, 0, 0, 0.02);
    for (const sx of [-1, 1]) box(root, 0.03, 1.0, 0.06, C.iron, sx * 0.25, 0, 0.03);
    const stripes = (c, W, H) => { c.fillStyle = '#f5c518'; c.fillRect(0, 0, W, H); c.fillStyle = '#1c1c1e'; for (let x = -H; x < W; x += H * 0.9) { c.beginPath(); c.moveTo(x, H); c.lineTo(x + H * 0.45, H); c.lineTo(x + H * 1.45, 0); c.lineTo(x + H, 0); c.fill(); } };
    for (const sy of [-1, 1]) sign(fx, root, 0.44, 0.07, stripes, 0, sy * 0.455, 0.0405);
    box(root, 0.08, 0.62, 0.02, C.black, 0, -0.02, 0.05); // the slot
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(root, sx * 0.29, sy * 0.58, 0.02, 0.03);
    // The conduit down the wall, and its elbow into the plate.
    cyl(root, 0.045, 0.5, C.steel, 0.2, 0.9, -0.04);
    cyl(root, 0.06, 0.05, C.ironLight, 0.2, 0.67, -0.04);
    // The lamp: red while up, green once down.
    cyl(root, 0.065, 0.05, C.black, 0.15, 0.31, 0.06, 'z', 14);
    ball(root, 0.048, s.open ? '#57d38a' : C.red, 0.15, 0.31, 0.09, true);
    words(fx, root, 0.18, 0.06, 'POWER', 0.15, 0.19, 0.0405, { bg: '#c9a23f', fg: '#3a2a08', size: 0.6 });
    // The pivot between its two cheeks, and the arm.
    for (const sx of [-1, 1]) { box(root, 0.03, 0.26, 0.16, C.steel, sx * 0.075, -0.3, 0.1); cyl(root, 0.035, 0.02, C.brass, sx * 0.1, -0.3, 0.1, 'x', 6); }
    cyl(root, 0.05, 0.2, C.black, 0, -0.3, 0.1, 'x', 12);
    const arm = group(root, 0, -0.3, 0.1);
    box(arm, 0.05, 0.56, 0.03, C.steel, 0, 0.3, 0);
    cyl(arm, 0.04, 0.2, C.black, 0, 0.6, 0, 'y', 12); // the grip
    for (let i = 0; i < 4; i++) cyl(arm, 0.044, 0.012, C.iron, 0, 0.53 + i * 0.045, 0, 'y', 12);
    const knob = new THREE.Mesh(geo('knob', () => new THREE.SphereGeometry(0.09, 16, 12)), mat(C.red));
    knob.position.y = 0.76;
    arm.add(knob);
    const set = (k) => { arm.rotation.x = 0.25 + k * 1.75; };
    set(s.open ? 1 : 0);
    if (s.act && !s.open) fx.pull(arm, set, true);
    return { fit: 0.95, y: 0 };
  },
  // The fuse box: its door open, porcelain fuses in their clips, the wires,
  // an ammeter, a knife switch to push up.
  fuse(root, s, fx) {
    box(root, 0.9, 1.1, 0.2, C.cabinetDark, 0, 0, -0.1);
    box(root, 0.8, 1.0, 0.02, '#d8cfb8', 0, 0, 0.01);
    for (const sy of [-1, 1]) box(root, 0.9, 0.03, 0.06, C.cabinet, 0, sy * 0.535, 0.03);
    box(root, 0.03, 1.1, 0.06, C.cabinet, 0.435, 0, 0.03);
    cyl(root, 0.05, 0.4, C.steel, 0.2, 0.75, -0.1); // the conduits in and out
    cyl(root, 0.05, 0.4, C.steel, -0.2, -0.75, -0.1);
    const door = group(root, -0.45, 0, 0.02);
    box(door, 0.9, 1.1, 0.03, C.cabinet, 0.45, 0, 0);
    box(door, 0.8, 1.0, 0.012, C.cabinetDark, 0.45, 0, -0.02);
    for (const sy of [-1, 1]) cyl(door, 0.025, 0.16, C.steel, 0, sy * 0.36, 0, 'y', 8);
    box(door, 0.06, 0.14, 0.03, C.chrome, 0.84, 0, 0.03);
    const diagram = group(door, 0.45, 0.1, -0.028);
    diagram.rotation.y = Math.PI;
    sign(fx, diagram, 0.5, 0.6, (c, W, H) => { // the wiring diagram pasted inside the door
      c.fillStyle = '#efe4c6'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#3a3d42'; c.lineWidth = 2;
      for (let i = 0; i < 3; i++) { const x = W * (0.25 + i * 0.25); c.strokeRect(x - 8, H * 0.2, 16, H * 0.14); c.beginPath(); c.moveTo(x, H * 0.08); c.lineTo(x, H * 0.2); c.moveTo(x, H * 0.34); c.lineTo(x, H * 0.6); c.lineTo(W * 0.5, H * 0.72); c.lineTo(W * 0.5, H * 0.92); c.stroke(); }
      c.beginPath(); c.arc(W * 0.5, H * 0.72, 7, 0, 7); c.fill();
    }, 0, 0, 0);
    door.rotation.y = -2.0;
    for (let i = 0; i < 3; i++) {
      const x = -0.22 + i * 0.12;
      box(root, 0.09, 0.34, 0.02, C.black, x, 0.28, 0.03);
      cyl(root, 0.04, 0.2, C.paper, x, 0.28, 0.07);
      for (const sy of [-1, 1]) { cyl(root, 0.045, 0.04, C.brass, x, 0.28 + sy * 0.11, 0.07); box(root, 0.07, 0.03, 0.05, C.brass, x, 0.28 + sy * 0.11, 0.05); }
      box(root, 0.03, 0.05, 0.004, C.red, x, 0.28, 0.111);
      cyl(root, 0.012, 0.4, [C.red, C.black, C.denim][i], x, -0.07, 0.035); // its wire down to a terminal
      cyl(root, 0.022, 0.03, C.brass, x, -0.27, 0.035, 'z', 6);
    }
    // The ammeter.
    cyl(root, 0.11, 0.05, C.black, 0.24, 0.3, 0.04, 'z', 20);
    sign(fx, root, 0.19, 0.19, (c, W, H) => {
      c.fillStyle = '#1c1c1e'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#f6efdc'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.48, 0, 7); c.fill();
      c.strokeStyle = '#1c1c1e'; c.lineWidth = 3;
      for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.15 + i * 0.0875); c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * W * 0.4, H * 0.62 + Math.sin(a) * W * 0.4); c.lineTo(W / 2 + Math.cos(a) * W * 0.32, H * 0.62 + Math.sin(a) * W * 0.32); c.stroke(); }
      c.strokeStyle = '#c0392b'; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, H * 0.62); c.lineTo(W * 0.24, H * 0.36); c.stroke();
      c.fillStyle = '#1c1c1e'; c.font = `900 ${Math.round(H * 0.16)}px sans-serif`; c.textAlign = 'center'; c.fillText('A', W / 2, H * 0.88);
    }, 0.24, 0.3, 0.066).geometry = geo('o0.095', () => new THREE.CircleGeometry(0.095, 28));
    cyl(root, 0.04, 0.03, C.black, 0.24, 0.06, 0.03, 'z', 12);
    ball(root, 0.03, C.red, 0.24, 0.06, 0.05, true); // the pilot light
    words(fx, root, 0.2, 0.06, 'MAIN', -0.24, -0.4, 0.0215, { bg: '#c9a23f', fg: '#3a2a08', size: 0.62 });
    // The knife switch: a slate base, the hinge, two jaws, the blades and their handle.
    box(root, 0.36, 0.5, 0.03, C.ink, 0, -0.16, 0.03);
    box(root, 0.3, 0.1, 0.05, C.black, 0, -0.32, 0.05);
    for (const sx of [-1, 1]) { box(root, 0.03, 0.12, 0.06, C.brass, sx * 0.09, -0.02, 0.065); box(root, 0.05, 0.03, 0.02, C.brass, sx * 0.09, 0.06, 0.05); bolt(root, sx * 0.09, -0.4, 0.05, 0.02, C.brass); }
    const arm = group(root, 0, -0.32, 0.08);
    for (const sx of [-1, 1]) box(arm, 0.02, 0.36, 0.05, C.brass, sx * 0.09, 0.18, 0);
    box(arm, 0.22, 0.03, 0.03, C.brass, 0, 0.3, 0);
    box(arm, 0.3, 0.07, 0.07, C.black, 0, 0.38, 0.02);
    for (let i = 0; i < 5; i++) box(arm, 0.012, 0.075, 0.075, C.iron, -0.1 + i * 0.05, 0.38, 0.02);
    const set = (k) => { arm.rotation.x = 1.35 - k * 1.35; };
    set(0);
    if (s.act) fx.pull(arm, set, false);
    return { fit: 1.05, y: -0.08 };
  },
  // The paper cart: a platform truck of planks on four casters, reams still
  // in their wrappers, loose sheets on top; the top ones are pushed to the press.
  cart(root, s, fx) {
    box(root, 1.3, 0.05, 0.9, C.ironLight, 0, -0.32, 0);
    for (let i = 0; i < 5; i++) box(root, 1.28, 0.03, 0.17, i % 2 ? C.wood : C.woodLight, 0, -0.285, -0.36 + i * 0.18);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const w = group(root, sx * 0.52, -0.36, sz * 0.34);
      box(w, 0.14, 0.02, 0.14, C.steel, 0, 0, 0);
      for (const k of [-1, 1]) box(w, 0.012, 0.12, 0.07, C.steel, k * 0.04, -0.06, 0);
      cyl(w, 0.07, 0.05, C.black, 0, -0.1, 0, 'x', 14);
      cyl(w, 0.03, 0.06, C.chrome, 0, -0.1, 0, 'x', 10);
    }
    // The push handle.
    for (const sx of [-1, 1]) { cyl(root, 0.022, 0.9, C.steel, sx * 0.58, 0.13, -0.42); ball(root, 0.022, C.steel, sx * 0.58, 0.58, -0.42); box(root, 0.07, 0.05, 0.07, C.iron, sx * 0.58, -0.3, -0.42); }
    cyl(root, 0.022, 1.16, C.steel, 0, 0.58, -0.42, 'x');
    cyl(root, 0.032, 0.5, C.black, 0, 0.58, -0.42, 'x', 12);
    cyl(root, 0.014, 1.16, C.steel, 0, 0.0, -0.42, 'x');
    // A delivery note on a clipboard, hung on the handle.
    const clip = group(root, 0.38, 0.4, -0.4);
    clip.rotation.x = 0.06;
    box(clip, 0.26, 0.34, 0.012, C.woodLight, 0, 0, 0);
    sheet(fx, clip, 0.22, 0.28, 0, -0.01, 0.008, { lines: 6 });
    box(clip, 0.1, 0.04, 0.02, C.chrome, 0, 0.15, 0.012);
    cyl(clip, 0.006, 0.1, C.steel, 0, 0.19, -0.01);
    // The reams: two wrapped, strapped and labelled; then loose stock.
    for (let i = 0; i < 2; i++) {
      box(root, 1.0, 0.1, 0.7, '#b9925a', 0, -0.22 + i * 0.1, 0);
      box(root, 1.004, 0.012, 0.704, '#8f6f3e', 0, -0.17 + i * 0.1, 0);
      for (const sx of [-1, 1]) box(root, 0.04, 0.104, 0.706, C.ink, sx * 0.3, -0.22 + i * 0.1, 0);
      words(fx, root, 0.26, 0.07, 'A3 · 500', 0, -0.22 + i * 0.1, 0.3515, { size: 0.6 });
    }
    box(root, 1.0, 0.1, 0.7, C.paper, 0, -0.02, 0);
    for (let i = 0; i < 6; i++) box(root, 1.004 - (i % 2) * 0.01, 0.004, 0.704, C.cream, (i % 3 - 1) * 0.004, -0.06 + i * 0.016, 0);
    const top = group(root, 0, 0.05, 0);
    box(top, 1.0, 0.03, 0.7, C.paper, 0, 0, 0);
    box(top, 1.0, 0.006, 0.7, C.cream, 0, 0.018, 0);
    const set = (k) => { top.position.set(k * 0.9, 0.05 + Math.sin(k * Math.PI) * 0.25, 0); top.rotation.z = -k * 0.25; };
    set(0);
    if (s.act) fx.pull(top, set, false);
    return { fit: 1.25, y: 0 };
  },
  // The press: a cast frame on four feet, the bed and its rails, the
  // cylinder with its grippers, the inking rollers under their fountain,
  // gears, a flywheel with a crank, the feed board, the motor's switch.
  machine(root, s, fx) {
    box(root, 2.2, 0.7, 1.3, C.iron, 0, -0.35, 0);
    box(root, 2.26, 0.06, 1.36, C.black, 0, -0.03, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(root, 0.2, 0.2, 0.2, C.black, sx * 0.95, -0.8, sz * 0.5); box(root, 0.3, 0.04, 0.3, C.iron, sx * 0.95, -0.9, sz * 0.5); bolt(root, sx * 0.95, -0.6, sz > 0 ? 0.652 : -0.652, 0.03); }
    for (const sx of [-0.5, 0.5]) box(root, 0.7, 0.4, 0.012, C.ironLight, sx, -0.36, 0.652); // the pressed panels of the base
    box(root, 2.0, 0.08, 1.1, C.ironLight, 0, 0.04, 0);
    for (const sz of [-1, 1]) box(root, 2.0, 0.03, 0.05, C.chrome, 0, 0.095, sz * 0.46); // the rails the bed runs on
    box(root, 0.9, 0.04, 0.7, C.steel, -0.3, 0.1, 0); // the forme's bed
    if (s.open) { // the forme locked up in its chase: type, wooden furniture, two quoins
      box(root, 0.86, 0.035, 0.05, C.black, -0.3, 0.135, -0.31);
      box(root, 0.86, 0.035, 0.05, C.black, -0.3, 0.135, 0.31);
      for (const sx of [-1, 1]) box(root, 0.05, 0.035, 0.62, C.black, -0.3 + sx * 0.405, 0.135, 0);
      for (let i = 0; i < 12; i++) box(root, 0.16, 0.03, 0.1, i % 2 ? C.steel : C.chrome, -0.6 + (i % 4) * 0.2, 0.135, -0.2 + Math.floor(i / 4) * 0.16);
      box(root, 0.76, 0.028, 0.06, C.woodLight, -0.3, 0.133, 0.24);
      for (const sx of [-1, 1]) box(root, 0.1, 0.03, 0.03, C.brass, -0.3 + sx * 0.2, 0.134, 0.285);
    }
    if (s.act && !s.open) { // the made-up forme, waiting on the front edge: pushed onto its bed
      const forme = group(root, -0.3, 0.14, 0.95);
      box(forme, 0.8, 0.05, 0.5, C.black, 0, 0, 0);
      for (let i = 0; i < 8; i++) box(forme, 0.16, 0.03, 0.16, i % 2 ? C.steel : C.chrome, -0.28 + (i % 4) * 0.19, 0.04, -0.1 + Math.floor(i / 4) * 0.2);
      box(forme, 0.7, 0.028, 0.05, C.woodLight, 0, 0.04, 0.2);
      const set = (k) => { forme.position.z = 0.95 - k * 0.95; forme.position.y = 0.14 + Math.sin(k * Math.PI) * 0.12; };
      fx.pull(forme, set, false);
    }
    // The side frames that carry the cylinder.
    for (const sz of [-1, 1]) {
      box(root, 0.5, 0.36, 0.08, C.iron, 0.45, 0.24, sz * 0.56);
      box(root, 0.26, 0.4, 0.08, C.iron, 0.45, 0.56, sz * 0.56);
      cyl(root, 0.1, 0.1, C.ironLight, 0.45, 0.5, sz * 0.57, 'z', 14);
      for (const k of [-1, 1]) bolt(root, 0.45 + k * 0.19, 0.12, sz * 0.61, 0.025);
    }
    const drum = group(root, 0.45, 0.5, 0);
    cyl(drum, 0.34, 1.0, C.ironLight, 0, 0, 0, 'z', 24);
    for (const sz of [-1, 1]) cyl(drum, 0.35, 0.04, C.iron, 0, 0, sz * 0.5, 'z', 24);
    box(drum, 0.03, 0.04, 0.9, C.chrome, -0.33, 0.06, 0); // the gripper bar
    for (let i = 0; i < 5; i++) box(drum, 0.05, 0.012, 0.04, C.chrome, -0.345, 0.05, -0.36 + i * 0.18);
    // The gear on the cylinder's end and the pinion that drives it.
    const gear = (g, r, n, color, x, y, z) => { const w = group(g, x, y, z); cyl(w, r, 0.05, color, 0, 0, 0, 'z', 20); for (let i = 0; i < n; i++) box(w, 0.05, 0.05, 0.05, color, Math.cos((i * 2 * Math.PI) / n) * r, Math.sin((i * 2 * Math.PI) / n) * r, 0, { rz: (i * 2 * Math.PI) / n }); return w; };
    const big = gear(root, 0.26, 18, C.steel, 0.45, 0.5, -0.64);
    const pinion = gear(root, 0.1, 8, C.brass, 0.08, 0.42, -0.64);
    // Ink: the fountain, three rollers on their cores, the frame that holds them.
    for (let i = 0; i < 3; i++) {
      cyl(root, 0.07, 0.9, [C.cyan, C.magenta, C.yellow][i], -0.05 - i * 0.16, 0.56 + i * 0.06, 0, 'z', 14);
      cyl(root, 0.02, 1.06, C.chrome, -0.05 - i * 0.16, 0.56 + i * 0.06, 0, 'z', 8);
    }
    for (const sz of [-1, 1]) { box(root, 0.5, 0.3, 0.03, C.iron, -0.22, 0.6, sz * 0.5, { rz: -0.36 }); box(root, 0.06, 0.46, 0.05, C.iron, -0.42, 0.3, sz * 0.5); }
    box(root, 0.5, 0.05, 0.9, C.ink, -0.3, 0.84, 0);
    box(root, 0.5, 0.1, 0.03, C.ink, -0.3, 0.88, -0.45);
    box(root, 0.03, 0.1, 0.9, C.ink, -0.54, 0.88, 0);
    for (let i = 0; i < 6; i++) cyl(root, 0.018, 0.05, C.brass, -0.56, 0.88, -0.36 + i * 0.144, 'x', 8); // the fountain's keys
    // The flywheel: rim, spokes, hub, and a crank handle on the rim.
    const wheel = group(root, 0.45, 0.5, 0.72);
    ring(wheel, 0.46, 0.05, C.black, 0, 0, 0);
    ring(wheel, 0.4, 0.02, C.iron, 0, 0, 0.03);
    for (let i = 0; i < 6; i++) box(wheel, 0.05, 0.84, 0.04, C.iron, 0, 0, 0, { rz: (i * Math.PI) / 6 });
    cyl(wheel, 0.1, 0.12, C.iron, 0, 0, 0, 'z', 14);
    cyl(wheel, 0.05, 0.16, C.brass, 0, 0, 0, 'z', 12);
    cyl(wheel, 0.018, 0.14, C.steel, 0, 0.44, 0.08, 'z', 8);
    cyl(wheel, 0.035, 0.12, C.woodLight, 0, 0.44, 0.16, 'z', 12);
    const spin = () => { fx.sound('tock'); fx.tween(wheel.rotation, 'z', wheel.rotation.z - Math.PI / 2, 500); fx.tween(drum.rotation, 'z', drum.rotation.z - Math.PI / 2, 500); fx.tween(big.rotation, 'z', big.rotation.z - Math.PI / 2, 500); fx.tween(pinion.rotation, 'z', pinion.rotation.z + Math.PI * 1.3, 500); };
    tapAll(wheel, spin);
    // The feed board: side guides, a pile of stock, one sheet at the grippers.
    const feed = group(root, 1.2, 0.5, 0);
    feed.rotation.z = -0.35;
    box(feed, 0.9, 0.04, 1.0, C.wood, 0, 0, 0);
    for (const sz of [-1, 1]) box(feed, 0.9, 0.05, 0.02, C.woodDark, 0, 0.04, sz * 0.49);
    box(feed, 0.03, 0.05, 0.3, C.brass, 0.3, 0.045, 0.36);
    for (let i = 0; i < 4; i++) box(feed, 0.6, 0.008, 0.7, i % 2 ? C.cream : C.paper, 0.04, 0.026 + i * 0.008, 0, { ry: (i - 1.5) * 0.015 });
    for (const sz of [-1, 1]) box(root, 0.05, 0.5, 0.05, C.iron, 1.3, 0.2, sz * 0.4, { rz: 0.5 }); // its stays
    // The impression lever in its bracket.
    box(root, 0.12, 0.1, 0.12, C.iron, -1.0, 0.1, 0.5);
    const lever = group(root, -1.0, 0.1, 0.5);
    box(lever, 0.05, 0.7, 0.05, C.steel, 0, 0.35, 0);
    cyl(lever, 0.04, 0.16, C.black, 0, 0.64, 0, 'y', 12);
    ball(lever, 0.06, C.red, 0, 0.76, 0);
    tapAll(lever, () => { fx.sound('bump'); fx.tween(lever.rotation, 'z', 0.5, 160, true); });
    // The maker's plate, the motor's switch, an oil can.
    words(fx, root, 0.5, 0.14, '을지 No.7', -0.6, -0.3, 0.665, { bg: '#c9a23f', fg: '#3a2a08', size: 0.5, font: 'serif' });
    box(root, 0.54, 0.18, 0.02, C.brass, -0.6, -0.3, 0.652);
    box(root, 0.22, 0.3, 0.06, C.black, 0.5, -0.32, 0.68);
    const on = ball(root, 0.04, '#57d38a', 0.5, -0.25, 0.71), off = ball(root, 0.04, C.red, 0.5, -0.39, 0.71);
    for (const b of [on, off]) b.userData.tap = () => { fx.sound('tock'); fx.tween(b.position, 'z', 0.69, 80, true); };
    const can = group(root, -0.9, 0.08, -0.38);
    turned(can, 'oilcan', [[0, 0], [0.09, 0], [0.09, 0.1], [0.02, 0.2], [0.012, 0.22], [0, 0.22]], C.brass, 0, 0, 0);
    cyl(can, 0.008, 0.2, C.brass, 0.08, 0.27, 0, 'y', 6).rotation.z = -0.9;
    ring(can, 0.045, 0.01, C.brass, -0.1, 0.09, 0);
    return { fit: 2.3, y: 0 };
  },
  // The safe: a plinth on castors, a thick door on two heavy hinges, gilt
  // lining and the maker's name, a numbered dial, a three-spoke handle;
  // inside, a shelf, two small drawers, the picture book.
  safe(root, s, fx) {
    box(root, 1.5, 1.7, 0.2, C.safeDark, 0, 0, -0.55);
    for (const sx of [-1, 1]) box(root, 0.14, 1.7, 1.1, C.safe, sx * 0.68, 0, 0);
    for (const sy of [-1, 1]) box(root, 1.5, 0.14, 1.1, C.safe, 0, sy * 0.78, 0);
    box(root, 1.56, 0.1, 1.16, C.safeDark, 0, -0.9, 0);
    box(root, 1.54, 0.04, 1.14, C.safeDark, 0, 0.87, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(root, 0.08, 0.08, C.black, sx * 0.6, -1.0, sz * 0.42, 'x', 12);
    box(root, 1.2, 1.4, 0.02, C.felt, 0, 0, -0.44); // the lining
    box(root, 1.22, 0.03, 0.9, C.safeDark, 0, -0.1, -0.02);
    for (const sx of [-1, 1]) { // two small drawers under the shelf
      const d = group(root, sx * 0.31, -0.24, 0.3);
      box(d, 0.56, 0.2, 0.03, C.safe, 0, 0, 0);
      box(d, 0.5, 0.16, 0.5, C.safeDark, 0, 0, -0.26);
      ball(d, 0.03, C.brass, 0, 0, 0.03);
      tapAll(d, () => { fx.sound('tock'); fx.tween(d.position, 'z', d.position.z > 0.4 ? 0.3 : 0.58, 220); });
    }
    box(root, 1.22, 0.03, 0.9, C.safeDark, 0, -0.36, -0.02);
    for (let i = 0; i < 3; i++) box(root, 0.5, 0.03, 0.3, [C.cream, C.paper, '#d9b97a'][i], -0.25, -0.33 + i * 0.03, -0.1, { ry: (i - 1) * 0.1 }); // old envelopes
    if (s.open) {
      const book = group(root, 0, -0.04, 0.05);
      book.rotation.y = 0.25;
      box(book, 0.5, 0.07, 0.66, C.gold, 0, 0, 0, { glow: true });
      box(book, 0.47, 0.05, 0.62, C.paper, 0.012, 0, 0);
      sign(fx, book, 0.5, 0.66, (c, W, H) => { // its cover: a lane of small shops under a moon
        c.fillStyle = '#f3d98b'; c.fillRect(0, 0, W, H);
        c.fillStyle = '#fbf6e6'; c.beginPath(); c.arc(W * 0.7, H * 0.26, W * 0.13, 0, 7); c.fill();
        c.fillStyle = '#7a5433';
        for (let i = 0; i < 4; i++) { const x = W * (0.1 + i * 0.21), h = H * (0.16 + (i % 2) * 0.07); c.fillRect(x, H * 0.72 - h, W * 0.18, h); c.beginPath(); c.moveTo(x - 4, H * 0.72 - h); c.lineTo(x + W * 0.09, H * 0.72 - h - H * 0.06); c.lineTo(x + W * 0.18 + 4, H * 0.72 - h); c.fill(); }
        c.fillStyle = '#4e351f'; c.fillRect(W * 0.08, H * 0.72, W * 0.84, H * 0.02);
        c.fillRect(W * 0.2, H * 0.82, W * 0.6, H * 0.035); c.fillRect(W * 0.32, H * 0.89, W * 0.36, H * 0.02);
      }, 0, 0.036, 0, { rx: -Math.PI / 2 });
    }
    const door = group(root, -0.6, 0, 0.55);
    box(door, 1.22, 1.44, 0.14, C.safe, 0.6, 0, 0);
    box(door, 1.0, 1.2, 0.03, C.safeDark, 0.6, 0, 0.08);
    box(door, 1.1, 1.3, 0.1, C.safeDark, 0.6, 0, -0.1); // the plug of the door
    for (let i = 0; i < 3; i++) cyl(door, 0.035, 0.1, C.chrome, 1.2, 0.4 - i * 0.4, -0.1, 'x', 10); // its bolts
    for (const [w, h, x, y] of [[0.9, 0.012, 0.6, 0.54], [0.9, 0.012, 0.6, -0.68], [0.012, 1.22, 0.15, -0.07], [0.012, 1.22, 1.05, -0.07]]) box(door, w, h, 0.004, C.gold, x, y, 0.097); // gilt lining
    words(fx, door, 0.5, 0.09, 'EULJI SAFE Co.', 0.6, 0.62, 0.0975, { bg: '#26332b', fg: '#f3d98b', size: 0.6, font: 'serif' });
    for (const sy of [-1, 1]) { // a hinge: plate, knuckles, a finial
      box(door, 0.16, 0.26, 0.02, C.ironLight, 0.07, sy * 0.5, 0.075);
      cyl(door, 0.05, 0.26, C.ironLight, -0.02, sy * 0.5, 0.06, 'y', 12);
      for (const k of [-1, 1]) ball(door, 0.05, C.ironLight, -0.02, sy * 0.5 + k * 0.14, 0.06);
      for (const k of [-1, 1]) bolt(door, 0.1, sy * 0.5 + k * 0.08, 0.09, 0.018, C.iron);
    }
    // The dial: a ring of numbers, a knurled knob, the mark it is read against.
    cyl(door, 0.24, 0.02, C.iron, 0.6, 0.22, 0.095, 'z', 28);
    const dial = group(door, 0.6, 0.22, 0.1);
    cyl(dial, 0.2, 0.05, C.chrome, 0, 0, 0, 'z', 28);
    sign(fx, dial, 0.4, 0.4, (c, W, H) => {
      c.fillStyle = '#d5d9de'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#f6efdc'; c.beginPath(); c.arc(W / 2, H / 2, W * 0.49, 0, 7); c.fill();
      c.fillStyle = '#1c1c1e'; c.strokeStyle = '#1c1c1e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${Math.round(W * 0.085)}px sans-serif`;
      for (let i = 0; i < 50; i++) {
        const a = (i / 50) * Math.PI * 2 - Math.PI / 2, r0 = W * (i % 5 ? 0.45 : 0.42);
        c.lineWidth = i % 5 ? 1.5 : 3; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r0, H / 2 + Math.sin(a) * r0); c.lineTo(W / 2 + Math.cos(a) * W * 0.485, H / 2 + Math.sin(a) * W * 0.485); c.stroke();
        if (i % 5 === 0) c.fillText(String(i * 2), W / 2 + Math.cos(a) * W * 0.35, H / 2 + Math.sin(a) * W * 0.35);
      }
    }, 0, 0, 0.0255).geometry = geo('o0.2', () => new THREE.CircleGeometry(0.2, 40));
    cyl(dial, 0.11, 0.08, C.black, 0, 0, 0.05, 'z', 20);
    for (let i = 0; i < 16; i++) box(dial, 0.014, 0.02, 0.08, C.iron, Math.cos((i * Math.PI) / 8) * 0.11, Math.sin((i * Math.PI) / 8) * 0.11, 0.05, { rz: (i * Math.PI) / 8 });
    cyl(dial, 0.05, 0.02, C.chrome, 0, 0, 0.095, 'z', 14);
    box(door, 0.03, 0.06, 0.02, C.red, 0.6, 0.47, 0.1);
    const handle = group(door, 0.6, -0.22, 0.1);
    cyl(handle, 0.07, 0.1, C.brass, 0, 0, 0.01, 'z', 14);
    cyl(handle, 0.1, 0.02, C.ironLight, 0, 0, -0.01, 'z', 16);
    for (let i = 0; i < 3; i++) { const a = (i * 2 * Math.PI) / 3 + 0.5; box(handle, 0.035, 0.26, 0.035, C.brass, Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0.05, { rz: -a }); ball(handle, 0.04, C.brass, Math.sin(a) * 0.27, Math.cos(a) * 0.27, 0.05); }
    wheels(door, 3, 0.6, -0.56, 0.1, s, fx);
    if (s.open) door.rotation.y = -1.9;
    tapAll(dial, () => { fx.sound('tock'); fx.tween(dial.rotation, 'z', dial.rotation.z - 0.9, 240); });
    tapAll(handle, () => { fx.sound(s.open ? 'pop' : 'bump'); fx.tween(handle.rotation, 'z', 0.5, 140, true); });
    return { fit: 1.9, y: -0.05 };
  },
  // --- Things that only had words before (2026-12-11: "the room is half") ---
  // The printing plate on its sloped stand: the digits stand mirrored, as
  // type does (s.data: the digits this player can see; null: inked over).
  plate(root, s, fx) {
    const d = s.data || [null, null, null, null], n = d.length;
    box(root, 1.7, 0.08, 1.0, C.wood, 0, -0.42, 0);
    for (const sx of [-1, 1]) box(root, 0.08, 0.5, 0.7, C.woodDark, sx * 0.7, -0.18, -0.1, { rx: 0.5 });
    const top = group(root, 0, 0.02, 0);
    top.rotation.x = 0.55;
    box(top, 1.5, 0.06, 0.8, C.woodLight, 0, 0, 0);
    box(top, 1.5, 0.08, 0.05, C.woodDark, 0, 0.03, 0.4);
    box(top, 1.24, 0.05, 0.56, C.steel, 0, 0.05, 0);
    for (const sz of [-1, 1]) box(top, 1.3, 0.07, 0.05, C.iron, 0, 0.06, sz * 0.3);
    for (const sx of [-1, 1]) box(top, 0.05, 0.07, 0.65, C.iron, sx * 0.65, 0.06, 0);
    for (const sx of [-1, 1]) cyl(top, 0.03, 0.03, C.brass, sx * 0.55, 0.1, 0.3, 'y', 8);
    const w = Math.min(0.24, 1.0 / n);
    d.forEach((v, i) => {
      const x = ((n - 1) / 2 - i) * (w + 0.03); // (the whole line runs backwards, as type is set)
      const b = group(top, x, 0.1, 0);
      box(b, w, 0.05, 0.38, v == null ? C.ink : C.chrome, 0, 0, 0);
      if (v != null) sign(fx, b, w * 0.9, 0.34, (g, W, H) => { g.fillStyle = '#d5d9de'; g.fillRect(0, 0, W, H); g.translate(W, 0); g.scale(-1, 1); g.fillStyle = '#2a2d31'; g.font = `900 ${H * 0.8}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(v), W / 2, H * 0.54); }, 0, 0.027, 0, { rx: -Math.PI / 2 });
      b.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(b.position, 'y', 0.07, 80, true); }; });
    });
    // The hand roller: runs over the type when tapped.
    const roller = group(top, -0.5, 0.2, 0.52);
    cyl(roller, 0.05, 0.3, C.black, 0, 0, 0, 'z', 14);
    box(roller, 0.03, 0.03, 0.36, C.steel, 0, 0.09, 0);
    for (const sz of [-1, 1]) box(roller, 0.03, 0.1, 0.02, C.steel, 0, 0.05, sz * 0.17);
    cyl(roller, 0.035, 0.3, C.wood, 0.16, 0.09, 0, 'x', 10);
    roller.traverse((m) => { m.userData.tap = () => { fx.sound('reveal'); fx.tween(roller.position, 'z', 0, 220, true); fx.tween(roller.position, 'x', 0.3, 220, true); }; });
    box(root, 0.3, 0.02, 0.22, C.ink, 0.62, -0.37, 0.3, { ry: 0.3 });
    return { fit: 1.5, y: -0.05 };
  },
  // The wall mirror: the plate across the room reads the right way in it.
  mirror(root, s, fx) {
    const d = s.data;
    const m = group(root, 0, 0.05, 0);
    box(m, 1.05, 1.5, 0.06, C.woodDark, 0, 0, -0.03);
    for (const sx of [-1, 1]) box(m, 0.09, 1.5, 0.1, C.wood, sx * 0.5, 0, 0);
    for (const sy of [-1, 1]) box(m, 1.09, 0.09, 0.1, C.wood, 0, sy * 0.72, 0);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) cyl(m, 0.035, 0.03, C.brass, sx * 0.5, sy * 0.72, 0.05, 'z', 8);
    const glass = box(m, 0.92, 1.36, 0.02, '#b7d0d6', 0, 0, 0.01);
    for (let i = 0; i < 3; i++) box(m, 0.03 + i * 0.02, 0.9, 0.004, '#e9f6f8', -0.25 + i * 0.09, 0.2 - i * 0.05, 0.022, { rz: -0.5, glow: true }).position.y += 0.2;
    box(m, 0.2, 0.1, 0.004, '#93aeb5', 0.3, 0.55, 0.022); // (the tarnish in a corner)
    if (d) {
      // What stands in the glass: the stand and the plate, small and readable.
      box(m, 0.62, 0.3, 0.004, '#5d6b70', 0, -0.3, 0.022);
      sign(fx, m, 0.56, 0.24, (g, W, H) => {
        g.fillStyle = '#aab4b8'; g.fillRect(0, 0, W, H);
        g.font = `900 ${H * 0.72}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        d.forEach((v, i) => { const x = (i + 0.5) * (W / d.length); g.fillStyle = v == null ? '#2a2d31' : '#e8edf0'; g.fillRect(x - W / d.length * 0.42, H * 0.1, W / d.length * 0.84, H * 0.8); if (v != null) { g.fillStyle = '#2a2d31'; g.fillText(String(v), x, H * 0.54); } });
      }, 0, -0.3, 0.026);
    }
    cyl(root, 0.02, 0.04, C.iron, 0, 0.9, -0.03, 'z', 8);
    box(root, 0.02, 0.14, 0.01, C.iron, 0, 0.84, -0.02);
    box(root, 0.8, 0.04, 0.2, C.wood, 0, -0.82, 0.08);
    cyl(root, 0.05, 0.12, C.cream, -0.25, -0.74, 0.08);
    box(root, 0.22, 0.03, 0.06, C.black, 0.15, -0.785, 0.1, { ry: 0.3 });
    glass.userData.tap = () => { fx.sound('tock'); fx.tween(m.rotation, 'z', 0.05, 120, true); };
    return { fit: 1.65, y: 0 };
  },
  // The ink shelf: four tins, each with its colour and its number
  // (s.data: [{ ink, num, color } | null]).
  inks(root, s, fx) {
    const d = s.data || [null, null, null, null], n = d.length;
    box(root, 2.1, 0.07, 0.55, C.wood, 0, -0.3, 0);
    box(root, 2.1, 1.0, 0.05, C.woodDark, 0, 0.15, -0.28);
    for (const sx of [-1, 1]) box(root, 0.06, 0.3, 0.4, C.iron, sx * 0.85, -0.45, -0.05, { rx: 0.5 });
    const spare = [C.cyan, C.magenta, C.yellow, C.ink];
    d.forEach((x, i) => {
      const tin = group(root, (i - (n - 1) / 2) * 0.48, -0.265, 0);
      cyl(tin, 0.19, 0.36, C.steel, 0, 0.18, 0, 'y', 20);
      cyl(tin, 0.195, 0.2, x ? x.color : C.ironLight, 0, 0.17, 0, 'y', 20);
      cyl(tin, 0.2, 0.03, C.chrome, 0, 0.37, 0, 'y', 20);
      cyl(tin, 0.06, 0.02, C.steel, 0, 0.39, 0, 'y', 10);
      box(tin, 0.03, 0.16, 0.01, x ? x.color : spare[i % 4], 0.12, 0.3, 0.155, { ry: 0.6 }); // (a run of ink down the side)
      if (x) sign(fx, tin, 0.2, 0.17, (g, W, H) => { g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c1c1e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.42}px sans-serif`; g.fillText(String(x.ink), W / 2, H * 0.28); g.font = `900 ${H * 0.5}px sans-serif`; g.fillText(String(x.num), W / 2, H * 0.72); }, 0, 0.17, 0.197);
      tin.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(tin.position, 'y', -0.16, 140, true); }; });
    });
    // The knife and the rag.
    box(root, 0.5, 0.012, 0.07, C.chrome, 0.5, -0.255, 0.22, { ry: 0.25 });
    box(root, 0.2, 0.03, 0.06, C.wood, 0.83, -0.25, 0.13, { ry: 0.25 });
    box(root, 0.3, 0.03, 0.22, C.cream, -0.75, -0.25, 0.2, { ry: -0.3 });
    box(root, 0.1, 0.032, 0.08, C.magenta, -0.72, -0.25, 0.22, { ry: -0.3 });
    for (let i = 0; i < 3; i++) box(root, 0.5, 0.012, 0.012, C.brass, -0.6 + i * 0.6, 0.45, -0.25);
    return { fit: 1.65, y: 0.05 };
  },
  // The shipping ledger, open on its sloped desk: a leaf turns.
  ledger(root, s, fx) {
    box(root, 0.5, 0.9, 0.4, C.woodDark, 0, -0.6, -0.1);
    box(root, 0.9, 0.06, 0.6, C.woodDark, 0, -1.05, -0.1);
    const top = group(root, 0, -0.05, 0);
    top.rotation.x = 0.42;
    box(top, 1.5, 0.06, 0.95, C.wood, 0, 0, 0);
    box(top, 1.5, 0.1, 0.05, C.woodDark, 0, 0.05, 0.47);
    box(top, 1.24, 0.03, 0.76, C.redDark, 0, 0.045, 0);
    for (const sx of [-1, 1]) {
      box(top, 0.58, 0.05, 0.7, C.paper, sx * 0.3, 0.08, 0);
      box(top, 0.58, 0.01, 0.7, C.cream, sx * 0.3, 0.05, 0.004);
      for (let i = 0; i < 8; i++) box(top, 0.5, 0.002, 0.008, C.ink, sx * 0.3, 0.106, -0.27 + i * 0.075);
      box(top, 0.006, 0.002, 0.62, C.red, sx * 0.3 + 0.14, 0.107, 0);
      for (let i = 0; i < 6; i++) box(top, 0.1 + ((i * 7) % 3) * 0.05, 0.002, 0.03, C.ironLight, sx * 0.3 - 0.12, 0.107, -0.24 + i * 0.075);
    }
    box(top, 0.03, 0.02, 0.5, C.red, 0, 0.09, 0.2); // (the ribbon)
    const leaf = group(top, 0, 0.11, 0);
    box(leaf, 0.56, 0.004, 0.68, C.paper, 0.29, 0, 0);
    for (let i = 0; i < 8; i++) box(leaf, 0.48, 0.002, 0.008, C.ink, 0.29, 0.004, -0.27 + i * 0.075);
    leaf.traverse((m) => { m.userData.tap = () => { fx.sound('reveal'); fx.tween(leaf.rotation, 'z', leaf.rotation.z > 1 ? 0 : 2.9, 420); }; });
    // Pen, inkwell, blotter.
    cyl(top, 0.07, 0.1, C.black, 0.62, 0.08, -0.3, 'y', 12);
    cyl(top, 0.045, 0.02, C.brass, 0.62, 0.14, -0.3, 'y', 12);
    const pen = group(top, 0.62, 0.07, 0.1);
    cyl(pen, 0.015, 0.36, C.black, 0, 0, 0, 'z', 8);
    cyl(pen, 0.012, 0.06, C.brass, 0, 0, 0.2, 'z', 8, 0.002);
    pen.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(pen.rotation, 'y', 0.5, 120, true); }; });
    return { fit: 1.5, y: -0.15 };
  },
  // The wall calendar: its page lifts.
  calendar(root, s, fx) {
    box(root, 1.0, 1.3, 0.03, C.cream, 0, 0, -0.02);
    cyl(root, 0.02, 0.05, C.iron, 0, 0.7, -0.01, 'z', 8);
    box(root, 1.0, 0.1, 0.04, C.iron, 0, 0.6, 0);
    for (let i = 0; i < 7; i++) cyl(root, 0.03, 0.02, C.chrome, -0.39 + i * 0.13, 0.62, 0.02, 'x', 10);
    box(root, 0.96, 1.1, 0.01, C.paper, 0, -0.02, 0); // (the page under)
    const page = group(root, 0, 0.53, 0.012);
    box(page, 0.96, 1.1, 0.008, C.paper, 0, -0.55, 0);
    box(page, 0.96, 0.3, 0.004, C.red, 0, -0.15, 0.006);
    for (let i = 0; i < 3; i++) box(page, 0.1, 0.16, 0.004, C.paper, -0.14 + i * 0.14, -0.15, 0.009);
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      if (r === 4 && c > 2) continue;
      box(page, 0.1, 0.11, 0.004, c === 0 ? '#f3c4bd' : c === 6 ? '#c6d8ea' : C.cream, -0.39 + c * 0.13, -0.42 - r * 0.145, 0.006);
      box(page, 0.04, 0.035, 0.004, c === 0 ? C.red : C.ink, -0.41 + c * 0.13, -0.4 - r * 0.145, 0.009);
    }
    const ring = new THREE.Mesh(geo('calRing', () => new THREE.TorusGeometry(0.055, 0.008, 6, 20)), mat(C.red));
    ring.position.set(-0.13, -0.855, 0.012);
    page.add(ring);
    page.traverse((m) => { m.userData.tap = () => { fx.sound('reveal'); fx.tween(page.rotation, 'x', -0.9, 260, true); }; });
    return { fit: 1.5, y: 0 };
  },
  // The printer's apron on its peg: ink on it, a pocket.
  apron(root, s, fx) {
    box(root, 0.5, 0.16, 0.04, C.wood, 0, 0.85, -0.06);
    cyl(root, 0.03, 0.16, C.brass, 0, 0.85, 0.02, 'z', 10);
    cyl(root, 0.045, 0.02, C.brass, 0, 0.85, 0.1, 'z', 10);
    const a = group(root, 0, 0.85, 0.04);
    for (const sx of [-1, 1]) box(a, 0.035, 0.42, 0.02, C.denimDark, sx * 0.1, -0.19, 0, { rz: sx * 0.42 });
    box(a, 0.44, 0.48, 0.03, C.denim, 0, -0.6, 0);
    box(a, 0.44, 0.04, 0.035, C.denimDark, 0, -0.38, 0);
    box(a, 0.86, 0.95, 0.03, C.denim, 0, -1.3, 0);
    box(a, 0.86, 0.05, 0.035, C.denimDark, 0, -1.76, 0);
    for (const sx of [-1, 1]) box(a, 0.03, 0.5, 0.02, C.denimDark, sx * 0.46, -1.1, 0, { rz: sx * -0.12 });
    const pocket = group(a, 0, -1.2, 0.02);
    box(pocket, 0.46, 0.3, 0.025, C.denimDark, 0, 0, 0);
    for (const sx of [-1, 1]) cyl(pocket, 0.015, 0.01, C.brass, sx * 0.21, 0.13, 0.015, 'z', 8);
    box(pocket, 0.04, 0.2, 0.012, C.yellow, 0.12, 0.14, -0.005);
    cyl(pocket, 0.012, 0.2, C.red, -0.1, 0.14, -0.005, 'y', 6);
    pocket.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(pocket.rotation, 'x', 0.35, 110, true); }; });
    box(a, 0.16, 0.1, 0.005, C.cyan, -0.22, -1.52, 0.018, { rz: 0.4 });
    box(a, 0.1, 0.14, 0.005, C.magenta, 0.25, -0.95, 0.018, { rz: -0.3 });
    box(a, 0.08, 0.06, 0.005, C.black, 0.08, -0.62, 0.018, { rz: 0.2 });
    box(a, 0.12, 0.05, 0.005, C.yellow, 0.2, -1.58, 0.018);
    a.children.forEach((m) => { if (m.isMesh) m.userData.tap = () => { fx.sound('tock'); fx.tween(a.rotation, 'z', 0.09, 240, true); }; });
    return { fit: 1.75, y: -0.05 };
  },
  // The wooden radio: the knob moves the needle, the other one the lamp.
  radio(root, s, fx) {
    box(root, 1.4, 0.8, 0.5, C.wood, 0, 0, 0);
    box(root, 1.3, 0.06, 0.46, C.woodDark, 0, 0.42, 0);
    box(root, 1.26, 0.68, 0.02, C.woodLight, 0, 0, 0.255);
    for (const sx of [-1, 1]) box(root, 0.12, 0.05, 0.4, C.black, sx * 0.5, -0.42, 0);
    box(root, 0.58, 0.52, 0.02, C.cream, -0.28, 0.02, 0.262);
    for (let i = 0; i < 8; i++) box(root, 0.025, 0.52, 0.03, C.woodDark, -0.525 + i * 0.07, 0.02, 0.27);
    for (const sy of [-1, 1]) box(root, 0.62, 0.03, 0.035, C.brass, -0.28, 0.02 + sy * 0.275, 0.27);
    const lit = box(root, 0.46, 0.2, 0.02, C.lamp, 0.33, 0.17, 0.262, { glow: true });
    box(root, 0.5, 0.24, 0.015, C.brass, 0.33, 0.17, 0.258);
    for (let i = 0; i < 9; i++) box(root, 0.006, i % 2 ? 0.04 : 0.07, 0.004, C.ink, 0.13 + i * 0.05, 0.22, 0.274);
    const needle = box(root, 0.012, 0.17, 0.006, C.red, 0.2, 0.17, 0.276);
    const knobs = [0.2, 0.46].map((x, i) => {
      const k = group(root, x, -0.14, 0.27);
      cyl(k, 0.075, 0.06, i ? C.black : C.brass, 0, 0, 0.03, 'z', 16);
      box(k, 0.012, 0.06, 0.01, C.cream, 0, 0.035, 0.062);
      return k;
    });
    knobs[0].traverse((m) => { m.userData.tap = () => { fx.sound('tock'); const to = needle.position.x > 0.4 ? 0.16 : needle.position.x + 0.08; fx.tween(needle.position, 'x', to, 200); fx.tween(knobs[0].rotation, 'z', knobs[0].rotation.z - 0.8, 200); }; });
    knobs[1].traverse((m) => { m.userData.tap = () => { fx.sound('tock'); lit.visible = !lit.visible; fx.tween(knobs[1].rotation, 'z', lit.visible ? 0 : -0.9, 120); }; });
    const aerial = group(root, 0.55, 0.44, -0.15);
    cyl(aerial, 0.012, 0.8, C.chrome, 0, 0.4, 0, 'y', 6);
    cyl(aerial, 0.025, 0.03, C.chrome, 0, 0.8, 0, 'y', 8);
    aerial.rotation.z = -0.35;
    aerial.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(aerial.rotation, 'z', aerial.rotation.z < -0.2 ? 0.1 : -0.35, 240); }; });
    box(root, 0.3, 0.1, 0.012, C.brass, -0.28, -0.3, 0.262);
    return { fit: 1.3, y: 0.05 };
  },
  // The black dial phone: the dial turns and runs back, the handset lifts.
  phone(root, s, fx) {
    box(root, 1.5, 0.05, 1.1, C.woodDark, 0, -0.3, 0);
    box(root, 0.9, 0.22, 0.7, C.black, 0, -0.16, 0);
    box(root, 0.7, 0.2, 0.5, C.black, 0, 0.02, -0.06);
    box(root, 0.8, 0.03, 0.5, C.black, 0, 0.0, 0.14, { rx: 0.6 });
    const face = group(root, 0, 0.04, 0.16);
    face.rotation.x = 0.6;
    cyl(face, 0.27, 0.02, C.cream, 0, 0.02, 0, 'y', 28);
    const dial = group(face, 0, 0.045, 0);
    const disc = cyl(dial, 0.26, 0.02, C.chrome, 0, 0, 0, 'y', 28);
    disc.material = mat('#30343a');
    for (let i = 0; i < 10; i++) { const a = 0.9 + i * 0.5; cyl(dial, 0.04, 0.024, C.cream, Math.sin(a) * 0.19, 0, Math.cos(a) * 0.19, 'y', 12); }
    cyl(dial, 0.09, 0.03, C.brass, 0, 0.005, 0, 'y', 16);
    box(face, 0.03, 0.04, 0.1, C.chrome, 0.2, 0.06, 0.2, { ry: 0.8 });
    dial.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(dial.rotation, 'y', -2.4, 420, true); }; });
    for (const sx of [-1, 1]) { box(root, 0.08, 0.14, 0.3, C.black, sx * 0.24, 0.18, -0.12); box(root, 0.08, 0.06, 0.06, C.chrome, sx * 0.24, 0.26, -0.12); }
    const hand = group(root, 0, 0.3, -0.12);
    box(hand, 0.8, 0.09, 0.12, C.black, 0, 0.04, 0);
    for (const sx of [-1, 1]) { cyl(hand, 0.12, 0.1, C.black, sx * 0.42, -0.02, 0, 'y', 16); cyl(hand, 0.09, 0.02, C.iron, sx * 0.42, -0.075, 0, 'y', 14); }
    hand.traverse((m) => { m.userData.tap = () => { fx.sound(hand.position.y > 0.4 ? 'bump' : 'pop'); fx.tween(hand.position, 'y', hand.position.y > 0.4 ? 0.3 : 0.62, 260); fx.tween(hand.rotation, 'z', hand.position.y > 0.4 ? 0 : 0.25, 260); }; });
    for (let i = 0; i < 9; i++) cyl(root, 0.03, 0.03, C.black, -0.5 - i * 0.022, -0.2 + Math.sin(i * 1.3) * 0.03, 0.1 + i * 0.045, 'z', 8); // (the curled cord)
    box(root, 0.3, 0.01, 0.22, C.paper, 0.55, -0.27, 0.3, { ry: -0.3 });
    cyl(root, 0.012, 0.26, C.yellow, 0.55, -0.255, 0.3, 'x', 6);
    return { fit: 1.25, y: 0 };
  },
  // The wire wastebasket: crumpled sheets; they hop when poked.
  trash(root, s, fx) {
    box(root, 1.5, 0.04, 1.5, C.woodDark, 0, -0.5, 0);
    cyl(root, 0.3, 0.03, C.iron, 0, -0.465, 0, 'y', 20);
    for (let i = 0; i < 18; i++) {
      const g = group(root, 0, 0, 0);
      g.rotation.y = (i * Math.PI) / 9;
      box(g, 0.014, 0.74, 0.014, C.ironLight, 0.365, -0.1, 0, { rz: -0.19 });
    }
    for (const [y, r] of [[0.26, 0.435], [-0.1, 0.365]]) {
      const ring = new THREE.Mesh(geo('bin' + r, () => new THREE.TorusGeometry(r, 0.016, 6, 28)), mat(C.iron));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      root.add(ring);
    }
    const ball = (x, y, z, r, c, spin) => {
      const m = new THREE.Mesh(geo('wad' + r, () => new THREE.IcosahedronGeometry(r, 0)), mat(c));
      m.position.set(x, y, z);
      m.rotation.set(spin, spin * 2, spin * 3);
      root.add(m);
      m.userData.tap = () => { fx.sound('tock'); fx.tween(m.position, 'y', y + 0.22, 160, true); fx.tween(m.rotation, 'x', spin + 1.5, 320); };
    };
    ball(-0.1, -0.3, 0.05, 0.16, C.paper, 0.4); ball(0.14, -0.26, -0.1, 0.14, C.cream, 1.1); ball(0.02, -0.08, 0.12, 0.15, C.paper, 2.0);
    ball(-0.15, -0.05, -0.12, 0.13, C.cream, 2.7); ball(0.16, 0.02, 0.06, 0.14, C.paper, 3.3); ball(-0.02, 0.16, -0.02, 0.15, C.paper, 4.1);
    ball(0.62, -0.38, 0.4, 0.12, C.cream, 5.0);
    box(root, 0.2, 0.02, 0.26, C.paper, -0.58, -0.47, 0.42, { ry: 0.5 });
    box(root, 0.05, 0.3, 0.02, C.yellow, 0.2, 0.2, -0.2, { rz: 0.4, rx: -0.3 });
    return { fit: 1.3, y: -0.1 };
  },
};
export const CLOSEUPS = Object.keys(MODELS);
export { MODELS as PRESS_MODELS }; // (for looking at each model alone while working on it)
// For another room's own models (its createUi's `models`): the same boxes,
// cylinders and colours, and number wheels. A model is (root, s, fx) → { fit,
// y }; s: { open, lock, act }; fx: tween(obj, key, to, ms, back?),
// sound(name), pull(obj, set(k), down) for a part dragged by hand; a mesh's
// userData.tap is run when it is tapped.
export const KIT = { THREE, C, mat, geo, box, cyl, group, wheels, sign };
// (Rooms: import these by name. Importing KIT itself keeps all of three.js in the first download.)
export { C, mat, geo, box, cyl, group, wheels, sign };

// The view: one canvas, kept from thing to thing. { sfx }: the game's sounds.
export function createCloseup({ sfx, models = null }) {
  const all = models ? { ...MODELS, ...models } : MODELS; // (a room's own things, over the first room's)
  const wrap = document.createElement('div');
  wrap.className = 'esc-closeup';
  wrap.style.cssText = 'position:relative;height:clamp(170px,34vh,260px);margin:0 0 10px;border-radius:14px;overflow:hidden;background:radial-gradient(circle at 50% 35%,#5b4a36,#1b1612);touch-action:none;cursor:grab';
  let canvas = null;
  let renderer = null, scene = null, camera = null, root = null, shown = null, running = false, last = 0;
  let yaw = 0.5, pitch = 0.32, dist = 3, idle = 0;
  // A live lock: where its wheels are and how near to come; near: looking at them now.
  let lockView = null, near = false, whole = { dist: 3, y: 0 }, liveLock = null; // (liveLock: the lock the wheels set, moved to each new panel)
  const focus = new THREE.Vector3();
  const zoomBtn = document.createElement('button');
  zoomBtn.type = 'button';
  zoomBtn.style.cssText = 'position:absolute;right:8px;top:8px;width:40px;height:40px;border-radius:50%;border:2px solid #000;background:#f5c518;font-size:18px;cursor:pointer';
  function aim(toLock) {
    near = !!(toLock && lockView);
    zoomBtn.hidden = !lockView;
    zoomBtn.textContent = near ? '↩' : '🔒';
    if (near) { focus.copy(lockView.at); dist = lockView.dist; yaw = 0; pitch = 0.1; }
    else { focus.set(0, whole.y, 0); dist = whole.dist; yaw = 0.5; pitch = 0.32; }
    idle = 0;
  }
  zoomBtn.onclick = () => aim(!near);
  // What to do with the part that moves ("⬇ drag to pull"), over the picture.
  const tip = document.createElement('div');
  tip.style.cssText = 'position:absolute;left:50%;bottom:8px;transform:translateX(-50%);padding:4px 12px;border-radius:999px;background:rgba(0,0,0,.6);color:#ffe066;font-weight:800;font-size:13px;white-space:nowrap;pointer-events:none';
  tip.hidden = true;
  const tweens = [];
  const fx = {
    trash: [], turns: [], lockAt: null,
    // A part moved by hand: dragged down (or up) it goes from 0 to 1 by
    // set(k); let go near the end it is done (act.done()), else it falls back.
    pulls: [],
    pull(obj, set, down) {
      const P = { set, down, k: 0, held: false, wait: 0 };
      fx.pulls.push(P);
      obj.traverse((m) => { m.userData.pull = P; });
    },
    sound(name) { sfx()?.[name]?.(); },
    // Ease obj[key] to `to` in ms; back: and home again.
    tween(obj, key, to, ms, back = false) {
      const old = tweens.findIndex((w) => w.obj === obj && w.key === key);
      const from = old >= 0 ? tweens[old].home : obj[key];
      if (old >= 0) tweens.splice(old, 1);
      tweens.push({ obj, key, from: obj[key], home: back ? from : to, to, ms, t: 0, back });
    },
  };
  function init() {
    canvas = document.createElement('canvas'); // (a new one each time: a context given up is not got back)
    canvas.style.cssText = 'width:100%;height:100%;display:block';
    wrap.replaceChildren(canvas, zoomBtn, tip);
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a3f35, 1.5));
    const sun = new THREE.DirectionalLight(0xffe2b0, 1.6);
    sun.position.set(2, 4, 3);
    scene.add(sun);
    camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    // Drag to turn; a tap (hardly moved) is a press on what is under it.
    let down = null;
    canvas.addEventListener('pointerdown', (e) => {
      // (a thing with one part to move: a drag anywhere on the picture moves it, so a thumb need not find the handle)
      down = { x: e.clientX, y: e.clientY, moved: 0, pull: under(e)?.object.userData.pull || (act && fx.pulls.length === 1 ? fx.pulls[0] : null) };
      if (down.pull?.wait) down.pull = null; // (it is still down from the last pull)
      if (down.pull) down.pull.held = true;
      canvas.setPointerCapture(e.pointerId);
      idle = 0;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.moved += Math.abs(dx) + Math.abs(dy);
      down.x = e.clientX; down.y = e.clientY;
      if (down.pull) { const P = down.pull; P.k = Math.max(0, Math.min(1, P.k + ((P.down ? dy : -dy) / (canvas.clientHeight * 0.45)))); P.set(P.k); return; }
      yaw -= dx * 0.01;
      pitch = Math.max(-0.1, Math.min(1.2, pitch + dy * 0.008));
    });
    const up = (e) => {
      if (down?.pull) letGo(down.pull);
      if (down && down.moved < 8 && e.type === 'pointerup') tap(e);
      down = null;
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  }
  const ray = new THREE.Raycaster(), at = new THREE.Vector2();
  function under(e) {
    const r = canvas.getBoundingClientRect();
    at.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(at, camera);
    return ray.intersectObject(root, true).find((h) => h.object.visible);
  }
  let act = null;
  function letGo(P) {
    P.held = false;
    if (P.k < 0.8) return; // (falls back in the loop)
    P.k = 1; P.set(1);
    P.wait = 1.3; // (stays there a moment, then is ready again)
    fx.sound('tock');
    act?.done?.();
  }
  function tap(e) {
    const hit = under(e);
    if (hit?.object.userData.wheel) hit.object.userData.wheel(hit);
    else hit?.object.userData.tap?.();
  }
  function loop(now) {
    if (!running) return;
    if (!wrap.isConnected) { running = false; return; } // (its panel was closed)
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    const w = wrap.clientWidth, h = wrap.clientHeight;
    if (w && h && (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio()))) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i];
      tw.t += dt * 1000;
      const k = Math.min(1, tw.t / tw.ms), e = 1 - (1 - k) * (1 - k);
      tw.obj[tw.key] = tw.from + (tw.to - tw.from) * e;
      if (k < 1) continue;
      if (tw.back) Object.assign(tw, { from: tw.to, to: tw.home, t: 0, back: false });
      else tweens.splice(i, 1);
    }
    for (const P of fx.pulls) {
      if (P.held) continue;
      if (P.wait > 0) { P.wait = Math.max(0, P.wait - dt); continue; }
      if (P.k > 0) { P.k = Math.max(0, P.k - dt * 4); P.set(P.k); }
    }
    idle += dt;
    const sway = idle > 2 && !near ? Math.sin((idle - 2) * 0.5) * 0.12 : 0; // (left alone, it turns a little; not while a lock is being set)
    const a = yaw + sway, d = dist * (camera.aspect < 1.2 ? 1.25 : 1);
    camera.position.set(focus.x + Math.sin(a) * Math.cos(pitch) * d, focus.y + Math.sin(pitch) * d, focus.z + Math.cos(a) * Math.cos(pitch) * d);
    camera.lookAt(focus);
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  return {
    el: wrap,
    has: (id) => id in all,
    // Show thing `id` (open: what the game has opened of it; lock: { n,
    // digits, change } for a number lock to be set on the thing itself). The
    // same thing in the same state is left as it is turned.
    show(id, open, lock = null, doing = null, data = null) {
      if (!renderer) init();
      act = doing;
      tip.hidden = !doing;
      if (doing) tip.textContent = doing.label;
      const key = id + (open ? '+' : lock ? '#' + lock.n : '') + (doing ? '!' : '') + (data ? JSON.stringify(data) : '');
      // The same thing shown again for a new panel (closed and opened again):
      // its wheels keep what they show, and now set the new panel's lock and
      // its read-out (2026-12-12: "the numbers below don't change" — the
      // wheels were still writing to the panel that had been closed).
      if (shown === key && lock && liveLock) {
        lock.digits.splice(0, lock.digits.length, ...liveLock.digits.slice(0, lock.digits.length));
        liveLock.digits = lock.digits;
        liveLock.change = lock.change;
        lock.change?.();
      }
      if (shown !== key) {
        if (root) scene.remove(root);
        for (const x of fx.trash) x.dispose();
        fx.trash.length = 0; fx.turns.length = 0; fx.pulls.length = 0; fx.lockAt = null;
        tweens.length = 0;
        root = new THREE.Group();
        liveLock = lock ? { n: lock.n, digits: lock.digits, change: lock.change } : null;
        const view = all[id](root, { open: !!open, lock: liveLock, act: !!doing, data }, fx);
        scene.add(root);
        whole = { dist: view.fit * 1.7, y: view.y };
        lockView = null;
        if (fx.lockAt) {
          root.updateMatrixWorld(true);
          lockView = { at: fx.lockAt.getWorldPosition(new THREE.Vector3()), dist: Math.max(0.3, (0.05 + lock.n * 0.055) * 1.45) };
        }
        aim(true);
        shown = key;
      }
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
    },
    // (tests) drag the moving part all the way and let go
    haul() { const P = fx.pulls[0]; if (!P || P.wait) return false; letGo(Object.assign(P, { k: 1 })); return true; },
    // (tests) turn wheel i of the live lock; is the view on the lock
    turn(i, dir = 1) { fx.turns[i]?.(dir); return !!fx.turns[i]; },
    get near() { return near; },
    get shown() { return shown; },
    // (tests) press the first part of the thing that answers a tap
    poke() { let done = false; root?.traverse((m) => { if (!done && m.userData.tap) { m.userData.tap(); done = true; } }); return done; },
    dispose() {
      running = false;
      if (renderer) { renderer.forceContextLoss(); renderer.dispose(); renderer = null; }
      for (const x of fx.trash) x.dispose();
      fx.trash.length = 0; fx.turns.length = 0;
      shown = null; root = null;
    },
  };
}
