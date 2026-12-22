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

// --- The things ------------------------------------------------------------
// Each: (root, s, fx) → nothing. s: what is open ({ open }), fx: { tween(obj,
// key, to, ms, back?), sound(name) }. A mesh's userData.tap is run when it is
// tapped.
const MODELS = {
  // The owner's desk: a typewriter with every key, a lamp, the locked drawer.
  desk(root, s, fx) {
    box(root, 2.3, 0.08, 1.1, C.wood, 0, 0.0, 0);
    box(root, 2.2, 0.34, 1.0, C.woodDark, 0, -0.21, 0);
    for (const sx of [-1, 1]) box(root, 0.1, 0.7, 1.0, C.woodDark, sx * 1.05, -0.4, 0);
    // The drawer: shut and locked, or pulled out with the layout sheet in it.
    const drawer = group(root, 0.45, -0.21, 0.5);
    box(drawer, 0.9, 0.26, 0.04, C.wood, 0, 0, 0.02);
    box(drawer, 0.84, 0.2, 0.6, C.woodLight, 0, -0.01, -0.3);
    cyl(drawer, 0.03, 0.2, C.brass, 0, 0.06, 0.07, 'x', 10);
    wheels(drawer, 4, 0, -0.04, 0.045, s, fx);
    if (s.open) { drawer.position.z = 0.92; box(drawer, 0.6, 0.01, 0.42, C.paper, 0, 0.1, -0.3, { ry: 0.15 }); }
    drawer.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(drawer.position, 'z', 0.54, 70, true); }; });
    // The typewriter.
    const tw = group(root, -0.35, 0.04, 0.05);
    box(tw, 0.95, 0.16, 0.8, C.green, 0, 0.08, 0);
    box(tw, 0.95, 0.2, 0.36, C.green, 0, 0.26, -0.22);
    box(tw, 0.9, 0.03, 0.42, C.greenDark, 0, 0.19, 0.17, { rx: 0.3 });
    box(tw, 0.3, 0.05, 0.012, C.brass, 0, 0.3, -0.035);
    const keys = 'QWERTYUIOPASDFGHJKL.ZXCVBNM,-!';
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 10; i++) {
        const k = group(tw, (i - 4.5) * 0.082 + r * 0.02, 0.27 - r * 0.05, 0.05 + r * 0.12);
        cyl(k, 0.034, 0.02, C.black, 0, 0, 0, 'y', 12);
        cyl(k, 0.027, 0.012, C.cream, 0, 0.012, 0, 'y', 12);
        cyl(k, 0.006, 0.08, C.steel, 0, -0.045, 0, 'y', 6);
        k.userData.ch = keys[r * 10 + i];
        k.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(k.position, 'y', k.position.y - 0.03, 70, true); fx.tween(arm.rotation, 'x', -0.9, 70, true); }; });
      }
    }
    const space = box(tw, 0.5, 0.02, 0.05, C.black, 0.02, 0.1, 0.39);
    space.userData.tap = () => { fx.sound('tock'); fx.tween(space.position, 'y', 0.08, 70, true); fx.tween(carriage.position, 'x', carriage.position.x - 0.03, 90); };
    // The type basket and the bar that strikes.
    for (let i = 0; i < 13; i++) box(tw, 0.012, 0.16, 0.012, C.steel, (i - 6) * 0.03, 0.34, -0.04 - Math.abs(i - 6) * 0.004, { rz: (i - 6) * -0.09, rx: -0.5 });
    const arm = group(tw, 0, 0.3, -0.02);
    box(arm, 0.014, 0.2, 0.014, C.chrome, 0, 0.1, 0);
    // The carriage: roller, knobs, the paper, the return lever.
    const carriage = group(tw, 0, 0.42, -0.3);
    cyl(carriage, 0.06, 1.0, C.black, 0, 0, 0, 'x', 18);
    for (const sx of [-1, 1]) cyl(carriage, 0.075, 0.05, C.ironLight, sx * 0.54, 0, 0, 'x', 14);
    box(carriage, 0.56, 0.5, 0.008, C.paper, 0, 0.26, -0.05, { rx: -0.18 });
    for (let i = 0; i < 4; i++) box(carriage, 0.4 - (i % 2) * 0.12, 0.012, 0.004, C.ink, -0.03 - (i % 2) * 0.06, 0.16 + i * 0.045, -0.03 - i * 0.008, { rx: -0.18 });
    box(carriage, 1.0, 0.02, 0.02, C.chrome, 0, 0.08, 0.05);
    const lever = box(carriage, 0.26, 0.02, 0.03, C.chrome, -0.6, 0.1, 0.12, { ry: -0.6 });
    lever.userData.tap = () => { fx.sound('reveal'); fx.tween(carriage.position, 'x', 0, 260); };
    for (const sx of [-1, 1]) cyl(tw, 0.07, 0.03, C.black, sx * 0.3, 0.38, -0.12, 'y', 14);
    // A banker's lamp.
    const lamp = group(root, 0.8, 0.04, -0.3);
    cyl(lamp, 0.13, 0.03, C.brass, 0, 0.015, 0);
    cyl(lamp, 0.015, 0.36, C.brass, 0, 0.2, 0);
    const shade = cyl(lamp, 0.09, 0.34, C.felt, 0, 0.4, 0.04, 'x', 14);
    const bulb = box(lamp, 0.26, 0.02, 0.1, C.lamp, 0, 0.345, 0.05, { glow: true });
    shade.userData.tap = () => { fx.sound('tock'); bulb.visible = !bulb.visible; };
    return { fit: 1.75, y: 0.1 };
  },
  // The filing cabinet: four drawers; the top one opens with the lock.
  cabinet(root, s, fx) {
    box(root, 0.9, 1.9, 0.8, C.cabinet, 0, 0, 0);
    for (let i = 0; i < 4; i++) {
      const d = group(root, 0, 0.7 - i * 0.46, 0.4);
      box(d, 0.82, 0.4, 0.03, C.cabinetDark, 0, 0, 0.015);
      box(d, 0.3, 0.035, 0.04, C.chrome, 0, 0.02, 0.05);
      box(d, 0.2, 0.09, 0.012, C.cream, 0, 0.12, 0.034);
      if (i === 0) {
        wheels(d, 3, 0.27, 0.12, 0.04, s, fx);
        box(d, 0.78, 0.34, 0.7, C.cabinet, 0, -0.02, -0.36);
        if (s.open) { d.position.z = 0.95; for (let j = 0; j < 5; j++) box(d, 0.7, 0.3, 0.012, j % 2 ? C.cream : C.paper, 0, 0.05, -0.1 - j * 0.1, { rx: -0.12 }); }
      }
      const open = i === 0 && s.open;
      d.traverse((m) => { m.userData.tap = () => { fx.sound(open ? 'pop' : 'bump'); if (!open) fx.tween(d.position, 'z', 0.44, 70, true); }; });
    }
    return { fit: 1.7, y: 0 };
  },
  // The red toolbox: a number lock on its hasp; inside, the press's manual.
  toolbox(root, s, fx) {
    box(root, 1.5, 0.5, 0.7, C.red, 0, 0, 0);
    for (const sx of [-1, 1]) { box(root, 0.06, 0.52, 0.72, C.redDark, sx * 0.7, 0, 0); cyl(root, 0.02, 0.24, C.chrome, sx * 0.78, 0.05, 0, 'z', 8); }
    const lid = group(root, 0, 0.25, -0.35);
    box(lid, 1.5, 0.14, 0.7, C.red, 0, 0.07, 0.35);
    box(lid, 1.52, 0.03, 0.72, C.redDark, 0, 0.005, 0.35);
    box(lid, 0.5, 0.03, 0.05, C.chrome, 0, 0.2, 0.35);
    for (const sx of [-1, 1]) box(lid, 0.03, 0.08, 0.05, C.chrome, sx * 0.24, 0.17, 0.35);
    box(root, 0.16, 0.2, 0.03, C.steel, 0, 0.14, 0.36);
    if (s.open) {
      lid.rotation.x = -1.9;
      box(root, 0.7, 0.03, 0.5, C.paper, -0.2, 0.27, 0, { ry: 0.2 });
      box(root, 0.5, 0.012, 0.1, C.ink, -0.2, 0.29, -0.1, { ry: 0.2 });
      box(root, 0.5, 0.05, 0.07, C.chrome, 0.42, 0.28, 0.1, { ry: -0.5 });
    } else wheels(root, 3, 0, 0.04, 0.37, s, fx);
    root.traverse((m) => { if (m.isMesh) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(lid.rotation, 'x', -0.07, 80, true); }; });
    return { fit: 1.25, y: 0.1 };
  },
  // The type cabinet: shallow drawers of letters, a composing stick on top.
  typecase(root, s, fx) {
    box(root, 1.6, 1.3, 0.7, C.woodDark, 0, 0, 0);
    for (let i = 0; i < 6; i++) {
      const d = group(root, 0, 0.5 - i * 0.2, 0.35);
      box(d, 1.5, 0.17, 0.03, i % 2 ? C.wood : C.woodLight, 0, 0, 0.015);
      for (const sx of [-1, 1]) cyl(d, 0.022, 0.03, C.brass, sx * 0.4, 0, 0.045, 'z', 10);
      box(d, 0.2, 0.06, 0.012, C.cream, 0, 0.02, 0.035);
      box(d, 1.44, 0.03, 0.62, C.wood, 0, -0.06, -0.3);
      for (let j = 0; j < 16; j++) box(d, 0.07, 0.05, 0.07, j % 3 ? C.steel : C.chrome, -0.6 + (j % 8) * 0.17, -0.02, -0.16 - Math.floor(j / 8) * 0.22);
      d.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(d.position, 'z', d.position.z > 0.5 ? 0.35 : 0.8, 220); }; });
    }
    // The sloped case on top and the stick the word is set in.
    box(root, 1.6, 0.05, 0.75, C.wood, 0, 0.78, -0.02, { rx: -0.32 });
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) box(root, 0.14, 0.04, 0.13, (i + j) % 2 ? C.woodLight : C.woodDark, -0.68 + i * 0.17, 0.84 - (j - 1.5) * 0.055, -0.02 + (j - 1.5) * 0.17, { rx: -0.32 });
    box(root, 0.9, 0.05, 0.12, C.brass, 0, 0.7, 0.42);
    const n = s.open ? 5 : 0;
    for (let i = 0; i < n; i++) box(root, 0.11, 0.12, 0.09, C.steel, -0.28 + i * 0.14, 0.78, 0.42);
    return { fit: 1.6, y: 0.1 };
  },
  // A wall lever (Yozi 2026-12-11: "pulling, in more detail"): dragged
  // down by its handle. s.open: it is down now.
  lever(root, s, fx) {
    box(root, 0.7, 1.3, 0.08, C.iron, 0, 0, -0.04);
    box(root, 0.5, 1.0, 0.04, C.ironLight, 0, 0, 0.02);
    box(root, 0.08, 0.7, 0.02, C.black, 0, 0, 0.05);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) cyl(root, 0.025, 0.03, C.steel, sx * 0.29, sy * 0.58, 0.02, 'z', 8);
    box(root, 0.16, 0.1, 0.03, s.open ? C.felt : C.red, 0, 0.52, 0.05, { glow: true });
    const arm = group(root, 0, -0.3, 0.06);
    cyl(arm, 0.035, 0.7, C.steel, 0, 0.35, 0);
    const knob = new THREE.Mesh(geo('knob', () => new THREE.SphereGeometry(0.09, 16, 12)), mat(C.red));
    knob.position.y = 0.72;
    arm.add(knob);
    cyl(root, 0.07, 0.16, C.black, 0, -0.3, 0.06, 'x', 12);
    const set = (k) => { arm.rotation.x = 0.25 + k * 1.75; };
    set(s.open ? 1 : 0);
    if (s.act && !s.open) fx.pull(arm, set, true);
    return { fit: 0.95, y: 0 };
  },
  // The fuse box: its door open, a knife switch to push up.
  fuse(root, s, fx) {
    box(root, 0.9, 1.1, 0.2, C.cabinetDark, 0, 0, -0.1);
    box(root, 0.8, 1.0, 0.02, C.cream, 0, 0, 0.01);
    const door = group(root, -0.45, 0, 0.02);
    box(door, 0.9, 1.1, 0.03, C.cabinet, 0.45, 0, 0);
    door.rotation.y = -2.0;
    for (let i = 0; i < 3; i++) { cyl(root, 0.045, 0.2, C.paper, -0.22 + i * 0.12, 0.28, 0.06); cyl(root, 0.05, 0.04, C.brass, -0.22 + i * 0.12, 0.39, 0.06); cyl(root, 0.05, 0.04, C.brass, -0.22 + i * 0.12, 0.17, 0.06); }
    box(root, 0.12, 0.08, 0.02, C.red, 0.26, 0.3, 0.03, { glow: true });
    box(root, 0.3, 0.1, 0.05, C.black, 0, -0.32, 0.04);
    for (const sx of [-1, 1]) box(root, 0.03, 0.12, 0.05, C.brass, sx * 0.09, -0.02, 0.05);
    const arm = group(root, 0, -0.32, 0.07);
    for (const sx of [-1, 1]) box(arm, 0.02, 0.36, 0.05, C.brass, sx * 0.09, 0.18, 0);
    box(arm, 0.3, 0.07, 0.07, C.black, 0, 0.38, 0.02);
    const set = (k) => { arm.rotation.x = 1.35 - k * 1.35; };
    set(0);
    if (s.act) fx.pull(arm, set, false);
    return { fit: 1.05, y: -0.08 };
  },
  // The paper cart: a stack of fresh sheets; the top ones are pushed to the press.
  cart(root, s, fx) {
    box(root, 1.3, 0.06, 0.9, C.ironLight, 0, -0.3, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cyl(root, 0.07, 0.05, C.black, sx * 0.55, -0.42, sz * 0.36, 'x', 12); box(root, 0.04, 0.1, 0.04, C.iron, sx * 0.55, -0.36, sz * 0.36); }
    for (const sx of [-1, 1]) cyl(root, 0.02, 0.8, C.steel, sx * 0.6, 0.1, -0.42);
    cyl(root, 0.02, 1.2, C.steel, 0, 0.5, -0.42, 'x');
    box(root, 1.0, 0.3, 0.7, C.paper, 0, -0.12, 0);
    for (let i = 0; i < 5; i++) box(root, 1.01, 0.004, 0.71, C.cream, 0, -0.24 + i * 0.06, 0);
    const top = group(root, 0, 0.05, 0);
    box(top, 1.0, 0.03, 0.7, C.paper, 0, 0, 0);
    box(top, 1.0, 0.006, 0.7, C.cream, 0, 0.018, 0);
    const set = (k) => { top.position.set(k * 0.9, 0.05 + Math.sin(k * Math.PI) * 0.25, 0); top.rotation.z = -k * 0.25; };
    set(0);
    if (s.act) fx.pull(top, set, false);
    return { fit: 1.25, y: 0 };
  },
  // The press: bed, cylinder, flywheel, ink rollers, the feed board.
  machine(root, s, fx) {
    box(root, 2.2, 0.7, 1.3, C.iron, 0, -0.35, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(root, 0.16, 0.2, 0.16, C.black, sx * 0.95, -0.8, sz * 0.5);
    box(root, 2.0, 0.08, 1.1, C.ironLight, 0, 0.04, 0);
    box(root, 0.9, 0.04, 0.7, C.steel, -0.3, 0.1, 0); // the forme's bed
    if (s.open) for (let i = 0; i < 12; i++) box(root, 0.16, 0.03, 0.1, i % 2 ? C.steel : C.chrome, -0.6 + (i % 4) * 0.2, 0.135, -0.22 + Math.floor(i / 4) * 0.2);
    if (s.act && !s.open) { // the made-up forme, waiting on the front edge: pushed onto its bed
      const forme = group(root, -0.3, 0.14, 0.95);
      box(forme, 0.8, 0.05, 0.5, C.black, 0, 0, 0);
      for (let i = 0; i < 8; i++) box(forme, 0.16, 0.03, 0.16, i % 2 ? C.steel : C.chrome, -0.28 + (i % 4) * 0.19, 0.04, -0.1 + Math.floor(i / 4) * 0.2);
      const set = (k) => { forme.position.z = 0.95 - k * 0.95; forme.position.y = 0.14 + Math.sin(k * Math.PI) * 0.12; };
      fx.pull(forme, set, false);
    }
    const drum = cyl(root, 0.34, 1.0, C.ironLight, 0.45, 0.5, 0, 'z', 24);
    for (const sz of [-1, 1]) box(root, 0.18, 0.7, 0.08, C.iron, 0.45, 0.4, sz * 0.56);
    for (let i = 0; i < 3; i++) cyl(root, 0.07, 0.96, [C.cyan, C.magenta, C.yellow][i], -0.05 - i * 0.16, 0.56 + i * 0.06, 0, 'z', 12);
    box(root, 0.5, 0.06, 0.9, C.ink, -0.3, 0.84, 0);
    const wheel = group(root, 0.45, 0.5, 0.72);
    cyl(wheel, 0.5, 0.08, C.black, 0, 0, 0, 'z', 28);
    cyl(wheel, 0.42, 0.09, C.iron, 0, 0, 0, 'z', 28);
    for (let i = 0; i < 6; i++) box(wheel, 0.05, 0.8, 0.1, C.black, 0, 0, 0, { rz: (i * Math.PI) / 6 });
    cyl(wheel, 0.08, 0.14, C.brass, 0, 0, 0, 'z', 12);
    const spin = () => { fx.sound('tock'); fx.tween(wheel.rotation, 'z', wheel.rotation.z - Math.PI / 2, 500); fx.tween(drum.rotation, 'y', drum.rotation.y + Math.PI / 2, 500); };
    wheel.traverse((m) => { m.userData.tap = spin; });
    box(root, 0.9, 0.04, 1.0, C.wood, 1.2, 0.5, 0, { rz: -0.35 }); // the feed board
    box(root, 0.6, 0.02, 0.7, C.paper, 1.22, 0.54, 0, { rz: -0.35 });
    const lever = group(root, -1.0, 0.05, 0.5);
    box(lever, 0.05, 0.7, 0.05, C.steel, 0, 0.35, 0);
    cyl(lever, 0.07, 0.07, C.red, 0, 0.72, 0, 'y', 12);
    lever.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(lever.rotation, 'z', 0.5, 160, true); }; });
    box(root, 0.5, 0.14, 0.02, C.brass, -0.6, -0.3, 0.66);
    return { fit: 2.3, y: 0 };
  },
  // The safe: a dial, a handle, a thick door; the picture book inside.
  safe(root, s, fx) {
    box(root, 1.5, 1.7, 0.2, C.safeDark, 0, 0, -0.55);
    for (const sx of [-1, 1]) box(root, 0.14, 1.7, 1.1, C.safe, sx * 0.68, 0, 0);
    for (const sy of [-1, 1]) box(root, 1.5, 0.14, 1.1, C.safe, 0, sy * 0.78, 0);
    box(root, 1.22, 0.03, 0.9, C.safeDark, 0, -0.1, -0.02);
    const book = box(root, 0.5, 0.08, 0.66, C.gold, 0, -0.04, 0.05, { ry: 0.25, glow: true });
    book.visible = !!s.open;
    const door = group(root, -0.6, 0, 0.55);
    box(door, 1.22, 1.44, 0.14, C.safe, 0.6, 0, 0);
    box(door, 1.0, 1.2, 0.03, C.safeDark, 0.6, 0, 0.08);
    for (const sy of [-1, 1]) cyl(door, 0.05, 0.22, C.ironLight, 0, sy * 0.5, 0, 'y', 10);
    const dial = group(door, 0.6, 0.22, 0.1);
    cyl(dial, 0.2, 0.05, C.chrome, 0, 0, 0, 'z', 28);
    cyl(dial, 0.12, 0.09, C.black, 0, 0, 0.03, 'z', 20);
    for (let i = 0; i < 12; i++) box(dial, 0.012, 0.05, 0.012, C.black, Math.sin((i * Math.PI) / 6) * 0.16, Math.cos((i * Math.PI) / 6) * 0.16, 0.03, { rz: -(i * Math.PI) / 6 });
    box(door, 0.03, 0.06, 0.02, C.red, 0.6, 0.46, 0.1);
    const handle = group(door, 0.6, -0.22, 0.1);
    cyl(handle, 0.07, 0.08, C.brass, 0, 0, 0, 'z', 14);
    for (let i = 0; i < 3; i++) box(handle, 0.04, 0.5, 0.04, C.brass, 0, 0, 0.05, { rz: (i * Math.PI) / 3 });
    wheels(door, 3, 0.6, -0.56, 0.1, s, fx);
    if (s.open) door.rotation.y = -1.9;
    dial.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(dial.rotation, 'z', dial.rotation.z - 0.9, 240); }; });
    handle.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); fx.tween(handle.rotation, 'z', 0.5, 140, true); }; });
    return { fit: 1.9, y: 0 };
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
    trash: [], turns: [], ticks: [], lockAt: null, // (ticks: called every frame with the seconds, for a part that never rests)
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
    for (const f of fx.ticks) f(now / 1000);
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
        fx.trash.length = 0; fx.turns.length = 0; fx.ticks.length = 0; fx.pulls.length = 0; fx.lockAt = null;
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
