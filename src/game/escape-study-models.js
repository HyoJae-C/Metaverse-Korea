// Dr. Geum's secret study (the Myeongdong escape room): its furniture drawn
// alone and large for the frame's close-up view (game/escape-closeup.js).
// Yozi 2026-12-14: "this is work where the furniture detail must be done very
// well", so the furniture comes before the puzzles: every piece has the parts
// a real one has (drawer pulls, a pendulum, keys, a valve), the parts that
// move do move when tapped, and wood, brass, leather, paper and glass read
// apart. Nothing here decides anything; the puzzles are laid on later.
import * as THREE from 'three';
import { box, cyl, group, geo, mat, sign } from './escape-closeup.js';

const P = {
  walnut: '#5a3a22', walnutDark: '#3b2414', walnutLight: '#7d5532', oak: '#9a7044', mahogany: '#6b2f1f',
  brass: '#c9a23f', brassDark: '#8f6f24', gold: '#e9c75a', iron: '#2c2e33', ironLight: '#54585f', soot: '#17140f',
  leather: '#2f5a44', leatherDark: '#1f3d2e', oxblood: '#6e1f1f', navy: '#1f2f52', ochre: '#b98a2e', plum: '#4a2646', teal: '#1f5a5e', tan: '#b08a5a',
  paper: '#f4ecd6', paperOld: '#e2d3ac', cream: '#efe6cf', ink: '#1d1b22', stone: '#b9b2a4', stoneDark: '#8c8576', brick: '#7a3b2a',
  red: '#b5302a', ember: '#ff7a2a', sea: '#2f6f9a', seaLight: '#7fc3e0', sand: '#cdb98a', weed: '#3f7d4a', white: '#f6f2ea', porcelain: '#e8eef2',
};
const BOOKS = [P.oxblood, P.navy, P.leather, P.ochre, P.plum, P.teal, P.tan, P.mahogany, P.leatherDark, '#3a3a40', '#7a5a2a', '#2d4a3a'];

// The same "random" every time: a book's width must not change between looks.
const seeded = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const ball = (g, r, color, x, y, z, s = [1, 1, 1], glow = false) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 20, 14)), mat(color, glow));
  m.position.set(x, y, z);
  m.scale.set(...s);
  g.add(m);
  return m;
};
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new THREE.TorusGeometry(r, t, 8, 40, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
// A turned shape (a baluster, a finial, a lamp shade): its outline spun round.
const turned = (g, key, pts, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`l${key}`, () => new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 20)), mat(color));
  if (o.side) m.material = sided(color);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
const sidedMats = new Map();
const sided = (color) => { if (!sidedMats.has(color)) sidedMats.set(color, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); return sidedMats.get(color); };
const glassMat = new THREE.MeshLambertMaterial({ color: '#d7ecf2', transparent: true, opacity: 0.22, depthWrite: false });
const waterMat = new THREE.MeshLambertMaterial({ color: P.sea, transparent: true, opacity: 0.45, depthWrite: false });
const clear = (g, m, w, h, d, x, y, z) => {
  const b = new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m);
  b.position.set(x, y, z);
  g.add(b);
  return b;
};
// A round face painted once (a key top), lying flat, facing up.
function disc(fx, g, r, paint, x, y, z) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  paint(c.getContext('2d'), 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex });
  fx.trash.push(tex, m);
  const mesh = new THREE.Mesh(geo(`d${r}`, () => new THREE.CircleGeometry(r, 20)), m);
  mesh.position.set(x, y, z);
  mesh.rotation.x = -Math.PI / 2;
  g.add(mesh);
  return mesh;
}
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
// A brass drawer pull: two posts and a drop bail.
function pull(g, x, y, z, w = 0.09) {
  for (const sx of [-1, 1]) cyl(g, 0.008, 0.018, P.brass, x + sx * w / 2, y, z + 0.009, 'z', 8);
  ring(g, w / 2, 0.005, P.brass, x, y, z + 0.018, { arc: Math.PI, rz: Math.PI });
  box(g, w + 0.03, 0.028, 0.003, P.brassDark, x, y, z + 0.001);
}
// A drawer that slides out when tapped (and back), with its front panel and pull.
function drawer(g, fx, w, h, d, x, y, z, wood = P.walnut) {
  const dr = group(g, x, y, z);
  box(dr, w, h, 0.02, wood, 0, 0, d / 2 - 0.01);
  box(dr, w - 0.03, h - 0.03, 0.006, P.walnutLight, 0, 0, d / 2 + 0.001); // the raised field
  box(dr, w - 0.02, h - 0.02, d - 0.02, P.walnutDark, 0, 0, -0.01);
  box(dr, w - 0.05, 0.005, d - 0.06, P.paperOld, 0, h / 2 - 0.02, -0.01); // what lies in it
  pull(dr, 0, 0, d / 2 + 0.004, Math.min(0.1, w * 0.4));
  let out = false;
  tapAll(dr, () => { out = !out; fx.sound(out ? 'tap' : 'tock'); fx.tween(dr.position, 'z', z + (out ? d * 0.55 : 0), 260); });
  return dr;
}
// The doctor's mark on a thing joined to a book's world: a knot of gold thread.
function goldKnot(g, x, y, z, k = 1) {
  const n = group(g, x, y, z);
  ring(n, 0.018 * k, 0.005 * k, P.gold, -0.012 * k, 0, 0);
  ring(n, 0.018 * k, 0.005 * k, P.gold, 0.012 * k, 0, 0);
  ring(n, 0.018 * k, 0.005 * k, P.gold, 0, 0.012 * k, 0, { rx: 0.5 });
  for (const sx of [-1, 1]) cyl(n, 0.004 * k, 0.05 * k, P.gold, sx * 0.014 * k, -0.04 * k, 0, 'y', 6);
  return n;
}
// A row of books standing on a shelf: every spine its own width, height,
// colour and wear; gilt bands; now and then one leans or a few lie flat.
function bookRow(g, rnd, x0, x1, y, z, hMax, depth) {
  let x = x0;
  const made = [];
  while (x < x1 - 0.03) {
    const roll = rnd();
    if (roll < 0.07 && x1 - x > 0.2) { // a small pile lying flat
      let py = y;
      const n = 2 + Math.floor(rnd() * 2), w = 0.15 + rnd() * 0.04;
      for (let i = 0; i < n; i++) {
        const t = r3(0.025 + Math.floor(rnd() * 3) * 0.008);
        const b = box(g, r3(w - i * 0.012), t, r3(depth * 0.9), BOOKS[Math.floor(rnd() * BOOKS.length)], x + w / 2, py + t / 2, z, { ry: (rnd() - 0.5) * 0.3 });
        made.push(b);
        py += t;
      }
      x += w + 0.012;
      continue;
    }
    const t = r3(0.022 + Math.floor(rnd() * 5) * 0.007), h = r3(hMax * (0.72 + Math.floor(rnd() * 5) * 0.06));
    if (x + t > x1) break;
    const color = BOOKS[Math.floor(rnd() * BOOKS.length)];
    const lean = roll > 0.93 ? 0.16 : 0;
    const bk = group(g, x + t / 2 + (lean ? 0.012 : 0), y, z);
    bk.rotation.z = -lean;
    box(bk, t, h, depth, color, 0, h / 2, 0);
    box(bk, r3(t - 0.006), r3(h - 0.008), r3(depth - 0.004), P.paperOld, 0, h / 2, -0.003); // the block of pages, seen from above
    const bands = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < bands; i++) box(bk, r3(t + 0.001), 0.006, 0.002, P.gold, 0, r3(h * (0.2 + i * 0.28)), depth / 2);
    if (rnd() < 0.4) box(bk, r3(t * 0.7), r3(h * 0.16), 0.002, P.cream, 0, r3(h * 0.72), depth / 2 + 0.0005); // a paper label
    made.push(bk);
    x += t + (lean ? 0.03 : 0.002);
  }
  return made;
}

// --- The eight pieces -------------------------------------------------------
export const STUDY_MODELS = {
  // The bookcase that turns. A tall walnut case: plinth, fluted sides, a
  // cornice with dentils, five shelves of books; the whole middle swings on a
  // hidden pivot (tap the brass bust) and shows the dark way behind.
  'study-bookcase'(root, s, fx) {
    const W = 1.5, H = 1.9, D = 0.34;
    // The wall it stands in, and the dark way behind.
    box(root, 2.3, 2.1, 0.04, '#6d5a48', 0, 0.02, -D / 2 - 0.05).userData.backdrop = true; // (not in the room's own copy)
    box(root, W - 0.12, H - 0.3, 0.02, P.soot, 0, 0, -D / 2 - 0.025).userData.backdrop = true;
    // The fixed frame: sides, plinth, cornice.
    for (const sx of [-1, 1]) {
      box(root, 0.08, H, D, P.walnut, sx * (W / 2 - 0.04), 0, 0);
      for (let i = -1; i <= 1; i++) box(root, 0.008, H - 0.36, 0.006, P.walnutDark, sx * (W / 2 - 0.04) + i * 0.018, 0, D / 2 + 0.001); // flutes
      box(root, 0.1, 0.06, D + 0.02, P.walnutLight, sx * (W / 2 - 0.04), H / 2 - 0.2, 0); // capital
      box(root, 0.1, 0.06, D + 0.02, P.walnutLight, sx * (W / 2 - 0.04), -H / 2 + 0.2, 0);
    }
    box(root, W + 0.06, 0.16, D + 0.04, P.walnutDark, 0, -H / 2 + 0.08, 0);
    box(root, W + 0.1, 0.03, D + 0.08, P.walnutLight, 0, -H / 2 + 0.17, 0);
    box(root, W + 0.04, 0.1, D + 0.02, P.walnut, 0, H / 2 - 0.09, 0);
    box(root, W + 0.14, 0.04, D + 0.1, P.walnutDark, 0, H / 2 - 0.02, 0);
    box(root, W + 0.2, 0.025, D + 0.14, P.walnutLight, 0, H / 2 + 0.012, 0);
    for (let i = 0; i < 22; i++) box(root, 0.03, 0.03, 0.02, P.walnutLight, -W / 2 + 0.06 + i * ((W - 0.12) / 21), H / 2 - 0.06, D / 2 + 0.02); // dentils
    // The part that turns.
    const leaf = group(root, 0, 0, 0);
    leaf.userData.part = 'leaf'; // (the room's own copy moves these parts by name: core/escape-study.js)
    const iw = W - 0.18, ih = H - 0.34, y0 = -ih / 2;
    box(leaf, iw, ih, 0.02, P.walnutDark, 0, 0, -D / 2 + 0.02); // back board
    const rows = 5, gap = ih / rows, rnd = seeded(1978);
    for (let i = 0; i <= rows; i++) {
      box(leaf, iw, 0.025, D - 0.04, P.walnut, 0, y0 + i * gap, 0);
      box(leaf, iw, 0.012, 0.012, P.walnutLight, 0, y0 + i * gap, D / 2 - 0.02); // the shelf's moulded edge
    }
    for (let i = 0; i < rows; i++) {
      const y = y0 + i * gap + 0.0125;
      if (i === 2) { // the middle shelf: books, the bust, a gap with a brass box
        bookRow(leaf, rnd, -iw / 2 + 0.01, -0.16, y, 0.02, gap - 0.07, 0.2);
        bookRow(leaf, rnd, 0.2, iw / 2 - 0.01, y, 0.02, gap - 0.07, 0.2);
        const bust = group(leaf, 0.02, y, 0.03);
        box(bust, 0.1, 0.03, 0.1, P.walnutDark, 0, 0.015, 0);
        turned(bust, 'bustBase', [[0.04, 0], [0.045, 0.01], [0.03, 0.03], [0.026, 0.06], [0.05, 0.085], [0.055, 0.11], [0.03, 0.125], [0.022, 0.14]], P.brass, 0, 0.03, 0);
        ball(bust, 0.04, P.brass, 0, 0.2, 0, [0.9, 1.1, 1]);
        ball(bust, 0.012, P.brassDark, 0, 0.2, 0.036, [1, 1.4, 1]); // nose
        box(bust, 0.07, 0.012, 0.03, P.brassDark, 0, 0.228, 0.01); // brow
        let open = !!s.open;
        const swing = () => { open = !open; fx.sound(open ? 'tock' : 'tap'); fx.tween(leaf.rotation, 'y', open ? -1.15 : 0, 900); };
        tapAll(bust, swing);
        if (open) leaf.rotation.y = -1.15;
      } else bookRow(leaf, rnd, -iw / 2 + 0.01, iw / 2 - 0.01, y, 0.02, gap - 0.07, 0.2);
    }
    // One book stands a finger's width proud of the rest, a gold knot on its spine.
    const odd = group(leaf, iw / 2 - 0.2, y0 + 3 * gap + 0.0125, 0.06);
    box(odd, 0.04, gap - 0.1, 0.2, P.oxblood, 0, (gap - 0.1) / 2, 0);
    for (const k of [0.2, 0.5, 0.8]) box(odd, 0.041, 0.006, 0.002, P.gold, 0, (gap - 0.1) * k, 0.1);
    goldKnot(odd, 0, (gap - 0.1) * 0.35, 0.104, 0.5);
    tapAll(odd, () => { fx.sound('tap'); fx.tween(odd.position, 'z', 0.13, 160, true); });
    // The wear on the floor where it has swung, and a ladder rail.
    ring(root, 0.6, 0.006, '#4a3a2c', -iw / 2, -H / 2 + 0.002, 0.3, { arc: Math.PI / 2.2, rx: -Math.PI / 2 });
    cyl(root, 0.012, W + 0.1, P.brass, 0, H / 2 - 0.24, D / 2 + 0.05, 'x', 10);
    for (const sx of [-1, 1]) box(root, 0.02, 0.04, 0.06, P.brassDark, sx * (W / 2 - 0.02), H / 2 - 0.24, D / 2 + 0.025);
    return { fit: 1.75, y: 0 };
  },

  // The doctor's desk: a pedestal desk with a tooled green leather top, nine
  // drawers that pull out, a banker's lamp, an open book, pen and ink, a
  // magnifier, a cup of tea gone cold and the ring it left.
  'study-desk'(root, s, fx) {
    const W = 1.6, D = 0.8, H = 0.76;
    const g = group(root, 0, -0.5, 0);
    // Top: walnut frame, leather field, gilt tooling.
    box(g, W, 0.04, D, P.walnut, 0, H - 0.02, 0);
    box(g, W + 0.03, 0.015, D + 0.03, P.walnutLight, 0, H - 0.045, 0);
    box(g, W - 0.14, 0.004, D - 0.14, P.leather, 0, H + 0.002, 0);
    for (const [w, d, x, z] of [[W - 0.2, 0.006, 0, D / 2 - 0.1], [W - 0.2, 0.006, 0, -D / 2 + 0.1], [0.006, D - 0.2, W / 2 - 0.1, 0], [0.006, D - 0.2, -W / 2 + 0.1, 0]]) box(g, w, 0.001, d, P.gold, x, H + 0.0045, z);
    // Pedestals, each three drawers; the kneehole with one wide drawer over it.
    for (const sx of [-1, 1]) {
      const px = sx * (W / 2 - 0.24);
      box(g, 0.44, H - 0.1, D - 0.06, P.walnutDark, px, (H - 0.1) / 2 + 0.02, -0.01);
      box(g, 0.46, 0.05, D - 0.04, P.walnut, px, 0.025, 0); // plinth
      for (const [i, h] of [[0, 0.24], [1, 0.19], [2, 0.14]]) {
        const y = 0.07 + [0.12, 0.345, 0.52][i];
        drawer(g, fx, 0.4, h - 0.02, 0.5, px, y, D / 2 - 0.28);
      }
      for (const ex of [-1, 1]) box(g, 0.02, H - 0.1, 0.02, P.walnut, px + ex * 0.22, (H - 0.1) / 2 + 0.02, D / 2 - 0.03); // corner stiles
    }
    drawer(g, fx, 0.6, 0.09, 0.5, 0, H - 0.1, D / 2 - 0.28);
    box(g, 0.64, 0.5, 0.02, P.walnutDark, 0, 0.42, -D / 2 + 0.05); // modesty panel
    // The banker's lamp: brass foot and stem, green glass shade, a pull chain.
    const lamp = group(g, -0.5, H + 0.004, -0.18);
    turned(lamp, 'lampFoot', [[0.09, 0], [0.09, 0.01], [0.05, 0.025], [0.014, 0.04], [0.012, 0.24], [0.02, 0.25]], P.brass, 0, 0, 0);
    cyl(lamp, 0.01, 0.2, P.brass, 0, 0.26, 0.02, 'x', 8);
    const shade = new THREE.Mesh(geo('lampShade', () => new THREE.CylinderGeometry(0.075, 0.075, 0.3, 16, 1, true, 0, Math.PI)), sided('#1f6b4a'));
    shade.rotation.z = Math.PI / 2; shade.rotation.y = Math.PI / 2; shade.position.set(0, 0.27, 0.03);
    lamp.add(shade);
    const bulb = box(lamp, 0.24, 0.02, 0.05, '#fff2c4', 0, 0.272, 0.03, { glow: true });
    const chain = cyl(lamp, 0.003, 0.08, P.brass, 0.1, 0.2, 0.06, 'y', 5);
    ball(lamp, 0.008, P.brass, 0.1, 0.156, 0.06);
    let lit = true;
    tapAll(chain, () => { lit = !lit; bulb.visible = lit; fx.sound('tap'); fx.tween(chain.position, 'y', 0.185, 90, true); });
    // The open book on a blotter, a ribbon across it.
    box(g, 0.5, 0.006, 0.36, P.leatherDark, 0.02, H + 0.006, 0.12);
    const bk = group(g, 0.02, H + 0.012, 0.12);
    box(bk, 0.38, 0.012, 0.26, P.oxblood, 0, 0.006, 0);
    for (const sx of [-1, 1]) box(bk, 0.18, 0.022, 0.24, P.paper, sx * 0.092, 0.022, 0, { rz: sx * -0.06 });
    sign(fx, bk, 0.17, 0.23, (q, w, h) => { q.fillStyle = P.paper; q.fillRect(0, 0, w, h); q.fillStyle = '#6b5a45'; for (let i = 0; i < 14; i++) q.fillRect(w * 0.1, h * (0.1 + i * 0.058), w * (i % 5 === 4 ? 0.5 : 0.8), 2); }, -0.092, 0.0345, 0, { rx: -Math.PI / 2 });
    sign(fx, bk, 0.17, 0.23, (q, w, h) => { q.fillStyle = P.paper; q.fillRect(0, 0, w, h); q.strokeStyle = '#6b5a45'; q.lineWidth = 2; q.beginPath(); q.arc(w / 2, h * 0.4, w * 0.3, 0, 7); q.stroke(); q.beginPath(); q.moveTo(w * 0.2, h * 0.4); q.lineTo(w * 0.8, h * 0.4); q.moveTo(w / 2, h * 0.18); q.lineTo(w / 2, h * 0.62); q.stroke(); q.fillStyle = '#6b5a45'; for (let i = 0; i < 4; i++) q.fillRect(w * 0.1, h * (0.72 + i * 0.058), w * 0.8, 2); }, 0.092, 0.0345, 0, { rx: -Math.PI / 2 });
    box(bk, 0.012, 0.002, 0.3, P.red, 0.03, 0.036, 0.02, { ry: 0.08 }); // ribbon
    // Ink bottle, dip pen on its rest, blotting roll.
    const ink = group(g, 0.42, H + 0.004, -0.2);
    cyl(ink, 0.035, 0.05, '#1b2a44', 0, 0.025, 0, 'y', 8);
    cyl(ink, 0.016, 0.02, '#1b2a44', 0, 0.06, 0, 'y', 8);
    cyl(ink, 0.02, 0.012, P.brass, 0, 0.076, 0, 'y', 8);
    box(g, 0.14, 0.012, 0.03, P.brassDark, 0.42, H + 0.01, -0.08);
    const pen = group(g, 0.42, H + 0.026, -0.08);
    pen.rotation.y = 0.2;
    cyl(pen, 0.006, 0.18, P.mahogany, 0, 0, 0, 'x', 6);
    cyl(pen, 0.004, 0.035, P.brass, 0.105, 0, 0, 'x', 6, 0.0005);
    // The magnifier, the cup and saucer, the ring a cup left, loose papers, round glasses.
    const mag = group(g, -0.2, H + 0.012, 0.28);
    mag.rotation.y = -0.6;
    ring(mag, 0.05, 0.006, P.brass, 0, 0, 0, { rx: Math.PI / 2 });
    clear(mag, glassMat, 0.07, 0.003, 0.07, 0, 0, 0);
    cyl(mag, 0.009, 0.11, P.walnutDark, 0.105, 0, 0, 'x', 8);
    const cup = group(g, 0.6, H + 0.004, 0.2);
    cyl(cup, 0.06, 0.008, P.porcelain, 0, 0.004, 0, 'y', 20, 0.04);
    turned(cup, 'cup', [[0.022, 0], [0.036, 0.01], [0.04, 0.05], [0.042, 0.055], [0.038, 0.055], [0.034, 0.012]], P.porcelain, 0, 0.008, 0, { side: true });
    cyl(cup, 0.034, 0.002, '#5a3b22', 0, 0.045, 0, 'y', 16); // the tea, gone cold
    ring(cup, 0.016, 0.004, P.porcelain, 0.05, 0.035, 0, {});
    ring(g, 0.036, 0.002, '#24402f', 0.33, H + 0.0055, 0.3, { rx: Math.PI / 2 }); // the ring a cup left
    for (const [x, z, ry] of [[-0.55, 0.22, 0.2], [-0.52, 0.2, -0.15], [-0.5, 0.25, 0.5]]) box(g, 0.16, 0.001, 0.22, P.paper, x, H + 0.006 + Math.abs(ry) * 0.004, z, { ry });
    const gl = group(g, 0.25, H + 0.02, -0.05);
    gl.rotation.y = 0.3;
    for (const sx of [-1, 1]) { ring(gl, 0.022, 0.003, P.brass, sx * 0.028, 0, 0, {}); cyl(gl, 0.002, 0.09, P.brass, sx * 0.05, 0, -0.045, 'z', 5); }
    box(gl, 0.014, 0.003, 0.003, P.brass, 0, 0.008, 0);
    // The chair pushed back: a leather seat, buttoned back, turned legs.
    const ch = group(g, 0.05, 0, -D / 2 - 0.42);
    box(ch, 0.5, 0.07, 0.48, P.oxblood, 0, 0.46, 0);
    box(ch, 0.46, 0.46, 0.06, P.oxblood, 0, 0.75, -0.22, { rx: 0.12 });
    box(ch, 0.54, 0.05, 0.08, P.walnut, 0, 1.0, -0.25, { rx: 0.12 });
    for (const sx of [-1, 1]) box(ch, 0.04, 0.56, 0.06, P.walnut, sx * 0.25, 0.74, -0.225, { rx: 0.12 });
    for (let i = 0; i < 6; i++) ball(ch, 0.012, P.brass, -0.14 + (i % 3) * 0.14, 0.66 + Math.floor(i / 3) * 0.18, -0.178 + Math.floor(i / 3) * -0.02);
    for (const [x, z] of [[-0.21, 0.2], [0.21, 0.2], [-0.21, -0.2], [0.21, -0.2]]) turned(ch, 'chairLeg', [[0.014, 0], [0.02, 0.03], [0.016, 0.1], [0.028, 0.2], [0.02, 0.36], [0.026, 0.43]], P.walnutDark, x, 0, z);
    for (const sx of [-1, 1]) { box(ch, 0.05, 0.035, 0.42, P.walnut, sx * 0.25, 0.68, 0); turned(ch, 'armPost', [[0.014, 0], [0.022, 0.1], [0.014, 0.19]], P.walnut, sx * 0.25, 0.49, 0.17); }
    return { fit: 1.5, y: -0.08 };
  },

  // The globe on its stand: a turned walnut tripod, a brass meridian and
  // horizon ring, the globe tilted on its axis (tap: it spins), a red-headed
  // pin in it, and a small drawer in the stand's collar.
  'study-globe'(root, s, fx) {
    const g = group(root, 0, -0.75, 0);
    // The stand: three splayed legs, a turned column, a collar with a drawer.
    for (let i = 0; i < 3; i++) {
      const leg = group(g, 0, 0, 0);
      leg.rotation.y = (i / 3) * Math.PI * 2;
      turned(leg, 'globeLeg', [[0.02, 0], [0.03, 0.03], [0.018, 0.08], [0.03, 0.3], [0.022, 0.46]], P.walnut, 0.2, 0, 0, { rz: 0.42 });
      ball(leg, 0.03, P.brass, 0.3, 0.025, 0, [1, 0.6, 1]);
      cyl(leg, 0.01, 0.3, P.walnutDark, 0.14, 0.14, 0, 'x', 8); // stretcher
    }
    turned(g, 'globeCol', [[0.05, 0.36], [0.07, 0.4], [0.04, 0.46], [0.03, 0.56], [0.05, 0.64], [0.035, 0.7], [0.06, 0.78], [0.09, 0.8]], P.walnut, 0, 0, 0);
    box(g, 0.2, 0.07, 0.2, P.walnutDark, 0, 0.4, 0);
    drawer(g, fx, 0.15, 0.05, 0.19, 0, 0.4, 0.004, P.walnut);
    // The horizon ring (flat, wide) on four arms, and the meridian (upright).
    const R = 0.34, cy = 1.16;
    for (let i = 0; i < 4; i++) { const a = group(g, 0, 0.8, 0); a.rotation.y = i * Math.PI / 2 + Math.PI / 4; ring(a, R + 0.03, 0.012, P.walnut, 0, cy - 0.8, 0, { arc: Math.PI / 2, rz: -Math.PI / 2 }); }
    const hz = new THREE.Mesh(geo('globeHz', () => new THREE.RingGeometry(R + 0.02, R + 0.1, 48)), sided(P.walnutLight));
    hz.rotation.x = -Math.PI / 2; hz.position.y = cy;
    g.add(hz);
    ring(g, R + 0.1, 0.008, P.brass, 0, cy, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; box(g, 0.004, 0.001, i % 6 ? 0.03 : 0.06, P.walnutDark, Math.cos(a) * (R + 0.06), cy + 0.001, Math.sin(a) * (R + 0.06), { ry: -a + Math.PI / 2 }); }
    ring(g, R + 0.015, 0.01, P.brass, 0, cy, 0, {});
    // The globe, tilted 23°: seas, lands, the lines of the grid.
    const tilt = group(g, 0, cy, 0);
    tilt.rotation.z = 0.41;
    cyl(tilt, 0.008, R * 2 + 0.06, P.brass, 0, 0, 0, 'y', 8);
    for (const sy of [-1, 1]) ball(tilt, 0.02, P.brass, 0, sy * (R + 0.02), 0);
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const q = c.getContext('2d');
    q.fillStyle = '#c9b98a'; q.fillRect(0, 0, 512, 256); // an old globe's sea is the colour of tea
    q.fillStyle = '#a9c0b0'; q.globalAlpha = 0.5; q.fillRect(0, 0, 512, 256); q.globalAlpha = 1;
    const land = (pts, col) => { q.fillStyle = col; q.strokeStyle = '#5a4a30'; q.lineWidth = 1.5; q.beginPath(); pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.fill(); q.stroke(); };
    land([[60, 50], [110, 40], [150, 60], [140, 95], [115, 110], [105, 140], [85, 120], [70, 90]], '#d9c27a'); // a north land
    land([[120, 140], [150, 150], [160, 190], [140, 225], [125, 190]], '#c9a86a'); // a south land
    land([[240, 60], [290, 45], [300, 70], [280, 85], [262, 80], [250, 95]], '#d6b07a'); // a western land
    land([[250, 105], [300, 100], [315, 150], [290, 205], [270, 170], [255, 140]], '#caa56a');
    land([[300, 50], [400, 35], [450, 55], [440, 90], [410, 100], [395, 130], [370, 110], [340, 120], [320, 90]], '#d9c27a'); // the great eastern land
    land([[420, 160], [465, 155], [470, 185], [435, 195]], '#c9a86a');
    land([[30, 232], [480, 228], [480, 250], [30, 250]], '#e6dcc0');
    q.strokeStyle = 'rgba(70,55,35,.45)'; q.lineWidth = 1;
    for (let i = 1; i < 12; i++) { q.beginPath(); q.moveTo(i * 512 / 12, 0); q.lineTo(i * 512 / 12, 256); q.stroke(); }
    for (let i = 1; i < 6; i++) { q.beginPath(); q.moveTo(0, i * 256 / 6); q.lineTo(512, i * 256 / 6); q.stroke(); }
    q.strokeStyle = 'rgba(150,50,40,.7)'; q.lineWidth = 2; q.beginPath(); q.moveTo(0, 128); q.lineTo(512, 128); q.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const gm = new THREE.MeshLambertMaterial({ map: tex });
    fx.trash.push(tex, gm);
    const spin = group(tilt, 0, 0, 0);
    spin.userData.part = 'spin';
    spin.add(new THREE.Mesh(geo('globeBall', () => new THREE.SphereGeometry(R, 40, 28)), gm));
    // The pin: on the great eastern land's far shore (u≈0.86 across, v≈0.36 down).
    const lon = 0.86 * Math.PI * 2, lat = (0.5 - 0.36) * Math.PI;
    const pin = group(spin, -Math.cos(lon) * Math.cos(lat) * R, Math.sin(lat) * R, Math.sin(lon) * Math.cos(lat) * R);
    pin.lookAt(0, 0, 0);
    cyl(pin, 0.003, 0.05, P.ironLight, 0, 0, -0.025, 'z', 5);
    ball(pin, 0.012, P.red, 0, 0, -0.055);
    goldKnot(pin, 0, 0.02, -0.04, 0.45);
    spin.rotation.y = -2.2;
    tapAll(spin, () => { fx.sound('tap'); fx.tween(spin.rotation, 'y', spin.rotation.y + Math.PI / 3, 500); });
    return { fit: 1.3, y: 0.15 };
  },

  // The longcase clock: a hood with a broken arch and three brass finials, a
  // painted dial with a moon in its arch, hands that move (tap the dial), a
  // glazed trunk door with the pendulum swinging and two weights on chains.
  'study-clock'(root, s, fx) {
    const g = group(root, 0, -1.02, 0);
    // Plinth and base.
    box(g, 0.56, 0.08, 0.32, P.walnutDark, 0, 0.04, 0);
    box(g, 0.5, 0.42, 0.28, P.walnut, 0, 0.29, 0);
    box(g, 0.38, 0.3, 0.006, P.walnutLight, 0, 0.29, 0.141);
    box(g, 0.32, 0.24, 0.006, P.walnut, 0, 0.29, 0.143);
    box(g, 0.54, 0.03, 0.31, P.walnutLight, 0, 0.515, 0);
    // The trunk: a glazed door, the pendulum and weights within.
    box(g, 0.4, 0.92, 0.02, P.walnutDark, 0, 0.99, -0.095);
    for (const sx of [-1, 1]) { box(g, 0.03, 0.92, 0.22, P.walnut, sx * 0.185, 0.99, 0); box(g, 0.05, 0.92, 0.03, P.walnut, sx * 0.175, 0.99, 0.11); cyl(g, 0.012, 0.9, P.walnutLight, sx * 0.21, 0.99, 0.115, 'y', 8); }
    box(g, 0.4, 0.05, 0.03, P.walnut, 0, 0.555, 0.11);
    box(g, 0.4, 0.05, 0.03, P.walnut, 0, 1.425, 0.11);
    clear(g, glassMat, 0.3, 0.82, 0.004, 0, 0.99, 0.118);
    ball(g, 0.012, P.brass, 0.15, 0.99, 0.13);
    const pend = group(g, 0, 1.44, 0);
    pend.userData.part = 'pend';
    cyl(pend, 0.004, 0.66, P.brass, 0, -0.33, 0, 'y', 6);
    cyl(pend, 0.07, 0.012, P.brass, 0, -0.68, 0, 'z', 24);
    cyl(pend, 0.05, 0.014, P.gold, 0, -0.68, 0.001, 'z', 24);
    cyl(pend, 0.008, 0.03, P.brassDark, 0, -0.765, 0, 'y', 6); // the rating nut
    goldKnot(pend, 0, -0.56, 0.008, 0.6);
    pend.rotation.z = 0.09;
    const tick = () => { fx.tween(pend.rotation, 'z', -pend.rotation.z > 0 ? 0.09 : -0.09, 950); };
    tapAll(pend, () => { fx.sound('tock'); tick(); });
    for (const sx of [-1, 1]) { cyl(g, 0.002, 0.5 + sx * 0.08, P.brassDark, sx * 0.09, 1.19 - sx * 0.04, -0.04, 'y', 5); cyl(g, 0.028, 0.14, P.brass, sx * 0.09, 0.87 - sx * 0.08, -0.04, 'y', 14); ball(g, 0.012, P.brassDark, sx * 0.09, 0.95 - sx * 0.08, -0.04); }
    box(g, 0.54, 0.03, 0.31, P.walnutLight, 0, 1.465, 0);
    // The hood: columns, the dial behind glass, the broken-arch pediment.
    box(g, 0.5, 0.5, 0.28, P.walnutDark, 0, 1.73, -0.01);
    for (const sx of [-1, 1]) { turned(g, 'hoodCol', [[0.022, 0], [0.026, 0.02], [0.016, 0.04], [0.016, 0.4], [0.026, 0.42], [0.022, 0.44]], P.walnutLight, sx * 0.225, 1.5, 0.135); }
    const face = group(g, 0, 1.72, 0.135);
    sign(fx, face, 0.36, 0.44, (q, w, h) => {
      q.fillStyle = P.walnutDark; q.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.59, r = w * 0.46;
      q.fillStyle = P.cream; q.beginPath(); q.arc(cx, h * 0.26, r * 0.62, Math.PI, 0); q.fill(); q.fillRect(cx - r, h * 0.26, r * 2, h * 0.7);
      q.fillStyle = '#243a63'; q.beginPath(); q.arc(cx, h * 0.26, r * 0.5, Math.PI, 0); q.fill(); // the night sky in the arch
      q.fillStyle = '#f3d98b'; q.beginPath(); q.arc(cx - r * 0.12, h * 0.19, r * 0.2, 0, 7); q.fill(); // the moon
      q.fillStyle = '#243a63'; q.beginPath(); q.arc(cx - r * 0.02, h * 0.17, r * 0.17, 0, 7); q.fill();
      q.fillStyle = '#fff'; for (const [sx, sy] of [[0.25, 0.2], [0.34, 0.12], [0.1, 0.1], [0.3, 0.23]]) q.fillRect(cx + r * sx, h * sy, 2, 2);
      q.strokeStyle = P.brassDark; q.lineWidth = 3; q.beginPath(); q.arc(cx, cy, r * 0.86, 0, 7); q.stroke(); q.beginPath(); q.arc(cx, cy, r * 0.62, 0, 7); q.stroke();
      q.fillStyle = P.ink; q.font = `700 ${Math.round(r * 0.2)}px serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
      const R = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; q.save(); q.translate(cx + Math.sin(a) * r * 0.74, cy - Math.cos(a) * r * 0.74); q.rotate(a); q.fillText(R[i], 0, 0); q.restore(); }
      for (let i = 0; i < 60; i++) { const a = (i / 60) * Math.PI * 2, l = i % 5 ? 0.03 : 0.06; q.fillRect(cx + Math.sin(a) * r * 0.89 - 1, cy - Math.cos(a) * r * 0.89 - 1, 2, 2 + l); }
      q.fillStyle = P.brassDark; for (const [x, y] of [[0.12, 0.36], [0.88, 0.36], [0.12, 0.93], [0.88, 0.93]]) { q.beginPath(); q.arc(w * x, h * y, w * 0.05, 0, 7); q.fill(); } // spandrels
    }, 0, 0, 0);
    const hr = group(face, 0, -0.04, 0.004), mn = group(face, 0, -0.04, 0.007);
    hr.userData.part = 'hr'; mn.userData.part = 'mn';
    box(hr, 0.014, 0.085, 0.002, P.ink, 0, 0.04, 0); ball(hr, 0.012, P.ink, 0, 0.06, 0, [1, 1.3, 0.2]);
    box(mn, 0.008, 0.13, 0.002, P.ink, 0, 0.06, 0);
    cyl(face, 0.01, 0.01, P.brass, 0, -0.04, 0.008, 'z', 10);
    let m = 11 * 60 + 40; // twenty to midnight
    const set = () => { fx.tween(mn.rotation, 'z', -(m / 60) * Math.PI * 2, 300); fx.tween(hr.rotation, 'z', -(m / 720) * Math.PI * 2, 300); };
    mn.rotation.z = -(m / 60) * Math.PI * 2; hr.rotation.z = -(m / 720) * Math.PI * 2;
    tapAll(face, () => { m += 30; fx.sound('tap'); set(); });
    clear(g, glassMat, 0.38, 0.46, 0.004, 0, 1.72, 0.15);
    box(g, 0.56, 0.035, 0.32, P.walnutLight, 0, 1.99, 0);
    for (const sx of [-1, 1]) { ring(g, 0.13, 0.03, P.walnut, sx * 0.14, 2.0, 0.1, { arc: Math.PI / 1.6, rz: sx > 0 ? 0.2 : Math.PI / 2.9 }); ball(g, 0.03, P.walnutLight, sx * 0.03, 2.11, 0.1, [1, 1, 0.6]); }
    for (const x of [-0.24, 0, 0.24]) turned(g, 'finial', [[0.012, 0], [0.022, 0.012], [0.01, 0.03], [0.028, 0.06], [0.022, 0.085], [0.006, 0.1], [0.002, 0.13]], P.brass, x, x ? 2.005 : 2.06, 0.1);
    return { fit: 1.95, y: 0.05 };
  },

  // The fireplace: a carved stone surround and oak mantel, a brick firebox
  // black with soot, an iron fireback with a cast pattern, andirons and
  // half-burnt logs on a bed of ash and embers, fire irons, a brass fender.
  'study-fireplace'(root, s, fx) {
    const g = group(root, 0, -0.75, 0);
    box(g, 2.2, 1.9, 0.06, '#6d5a48', 0, 0.95, -0.34).userData.backdrop = true; // the wall and chimney breast (not in the room's own copy)
    box(g, 1.5, 0.78, 0.22, '#77634f', 0, 1.5, -0.2);
    for (const sx of [-1, 1]) box(g, 0.24, 1.12, 0.22, '#77634f', sx * 0.63, 0.56, -0.2);
    box(g, 1.04, 0.9, 0.02, '#0d0b09', 0, 0.48, -0.3);
    // Hearth and surround.
    box(g, 1.7, 0.05, 0.6, P.stoneDark, 0, 0.025, 0.12);
    for (let i = 0; i < 5; i++) box(g, 0.004, 0.051, 0.6, '#6f695c', -0.68 + i * 0.34, 0.025, 0.12);
    for (const sx of [-1, 1]) {
      box(g, 0.22, 1.02, 0.2, P.stone, sx * 0.62, 0.56, -0.02);
      box(g, 0.26, 0.1, 0.24, P.stoneDark, sx * 0.62, 0.1, -0.01);
      box(g, 0.14, 0.8, 0.02, P.stoneDark, sx * 0.62, 0.58, 0.085); // sunk panel
      turned(g, 'fpCol', [[0.05, 0], [0.06, 0.03], [0.04, 0.07], [0.036, 0.7], [0.055, 0.74], [0.05, 0.78]], P.stone, sx * 0.62, 0.17, 0.11);
      box(g, 0.26, 0.08, 0.26, P.stone, sx * 0.62, 1.03, 0);
    }
    box(g, 1.46, 0.2, 0.2, P.stone, 0, 1.01, -0.02);
    box(g, 0.9, 0.12, 0.02, P.stoneDark, 0, 1.01, 0.085);
    for (let i = 0; i < 7; i++) ball(g, 0.03, P.stone, -0.36 + i * 0.12, 1.01, 0.095, [1, 1, 0.4]); // a row of carved roses
    goldKnot(g, 0, 1.01, 0.115, 0.9);
    box(g, 1.66, 0.06, 0.32, P.walnut, 0, 1.14, 0.02); // the mantel shelf
    box(g, 1.6, 0.03, 0.28, P.walnutLight, 0, 1.1, 0.01);
    // The firebox: brick sides and back, black with soot higher up.
    const brick = (q, w, h) => {
      q.fillStyle = '#2a211c'; q.fillRect(0, 0, w, h);
      for (let r = 0; r < 12; r++) for (let c2 = -1; c2 < 7; c2++) { const k = 0.5 + ((r * 7 + c2 * 13) % 5) * 0.08; q.fillStyle = `rgb(${Math.round(122 * k)},${Math.round(59 * k)},${Math.round(42 * k)})`; q.fillRect((c2 + (r % 2) * 0.5) * w / 6 + 2, r * h / 12 + 2, w / 6 - 4, h / 12 - 4); }
      const sh = q.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(10,8,6,.95)'); sh.addColorStop(0.7, 'rgba(10,8,6,.35)'); sh.addColorStop(1, 'rgba(10,8,6,.1)'); q.fillStyle = sh; q.fillRect(0, 0, w, h);
    };
    sign(fx, g, 1.02, 0.86, brick, 0, 0.48, -0.28);
    for (const sx of [-1, 1]) sign(fx, g, 0.4, 0.86, brick, sx * 0.505, 0.48, -0.09, { ry: -sx * Math.PI / 2 });
    box(g, 1.02, 0.02, 0.4, P.soot, 0, 0.06, -0.09);
    box(g, 1.02, 0.02, 0.4, P.soot, 0, 0.91, -0.09);
    // The iron fireback: a cast plate with a sun, that slides down when tapped.
    const plate = group(g, 0, 0.44, -0.26);
    plate.userData.part = 'plate';
    box(plate, 0.56, 0.62, 0.025, P.iron, 0, 0, 0);
    box(plate, 0.5, 0.56, 0.008, P.ironLight, 0, 0, 0.014);
    box(plate, 0.46, 0.52, 0.008, P.iron, 0, 0, 0.016);
    ring(plate, 0.1, 0.012, P.ironLight, 0, 0.03, 0.022, {});
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; box(plate, 0.012, 0.07, 0.008, P.ironLight, Math.sin(a) * 0.16, 0.03 + Math.cos(a) * 0.16, 0.022, { rz: -a }); }
    ball(plate, 0.05, P.ironLight, 0, 0.03, 0.02, [1, 1, 0.3]);
    for (const [x, y] of [[-0.22, 0.25], [0.22, 0.25], [-0.22, -0.25], [0.22, -0.25]]) ball(plate, 0.014, P.ironLight, x, y, 0.02);
    let down = !!s.open;
    if (down) plate.position.y = -0.2;
    tapAll(plate, () => { down = !down; fx.sound('tock'); fx.tween(plate.position, 'y', down ? -0.2 : 0.44, 700); });
    box(g, 0.5, 0.56, 0.004, '#0d0b09', 0, 0.44, -0.277); // the way behind it
    // Andirons, logs, ash, embers.
    for (const sx of [-1, 1]) {
      const a = group(g, sx * 0.22, 0.07, 0.06);
      box(a, 0.025, 0.02, 0.3, P.iron, 0, 0.05, -0.08);
      for (const z of [0.06, -0.2]) box(a, 0.02, 0.05, 0.02, P.iron, 0, 0.025, z);
      turned(a, 'andiron', [[0.02, 0], [0.028, 0.04], [0.014, 0.1], [0.022, 0.2], [0.012, 0.26], [0.03, 0.31], [0.02, 0.35], [0.002, 0.37]], P.brassDark, 0, 0.05, 0.07);
    }
    cyl(g, 0.3, 0.02, '#8d8880', 0, 0.075, -0.02, 'y', 20, 0.36);
    for (const [x, y, z, ry, len] of [[-0.02, 0.16, -0.04, 0.1, 0.5], [0.04, 0.17, 0.04, -0.2, 0.46], [0, 0.25, 0, 0.5, 0.4]]) {
      const lg = group(g, x, y, z);
      lg.rotation.y = ry;
      cyl(lg, 0.045, len, '#3a2a1c', 0, 0, 0, 'x', 10);
      cyl(lg, 0.046, len * 0.4, '#16110d', len * 0.2, 0, 0, 'x', 10); // the burnt end
      for (const sx of [-1, 1]) cyl(lg, 0.04, 0.004, '#b08a5a', sx * (len / 2), 0, 0, 'x', 10);
    }
    for (const [x, z, r] of [[-0.1, 0.02, 0.02], [0.06, -0.06, 0.025], [0.15, 0.05, 0.016], [-0.02, 0.08, 0.018], [0.1, 0.1, 0.012]]) ball(g, r, P.ember, x, 0.095, z, [1, 0.6, 1], true);
    // Fire irons on a stand, and the brass fender.
    const st = group(g, 0.92, 0.05, 0.2);
    cyl(st, 0.07, 0.015, P.brassDark, 0, 0.008, 0, 'y', 16);
    cyl(st, 0.008, 0.6, P.brass, 0, 0.3, 0, 'y', 8);
    box(st, 0.16, 0.01, 0.02, P.brass, 0, 0.52, 0);
    ball(st, 0.02, P.brass, 0, 0.61, 0);
    for (const [x, kind] of [[-0.06, 'poker'], [0, 'tongs'], [0.06, 'shovel']]) {
      cyl(st, 0.005, 0.46, P.iron, x, 0.28, 0.02, 'y', 6);
      ball(st, 0.012, P.brass, x, 0.52, 0.02);
      if (kind === 'shovel') box(st, 0.05, 0.07, 0.006, P.iron, x, 0.06, 0.02);
      if (kind === 'poker') box(st, 0.03, 0.006, 0.006, P.iron, x + 0.012, 0.06, 0.02);
    }
    box(g, 1.3, 0.07, 0.012, P.brass, 0, 0.085, 0.39);
    for (const sx of [-1, 1]) { box(g, 0.012, 0.07, 0.24, P.brass, sx * 0.65, 0.085, 0.27); ball(g, 0.022, P.brass, sx * 0.65, 0.135, 0.39); }
    for (let i = 0; i < 12; i++) box(g, 0.05, 0.04, 0.013, P.brassDark, -0.6 + i * 0.109, 0.085, 0.391);
    // On the mantel: candlesticks, a framed photograph, a carriage clock, a pipe on its rack.
    for (const x of [-0.7, 0.7]) { turned(g, 'candle', [[0.04, 0], [0.045, 0.01], [0.012, 0.03], [0.018, 0.08], [0.01, 0.13], [0.03, 0.15], [0.03, 0.16]], P.brass, x, 1.17, 0.02); cyl(g, 0.012, 0.14, P.cream, x, 1.4, 0.02, 'y', 8); ball(g, 0.008, P.ember, x, 1.482, 0.02, [1, 1.8, 1], true); }
    const fr = group(g, -0.34, 1.17, 0);
    fr.rotation.x = -0.14;
    box(fr, 0.2, 0.26, 0.015, P.brassDark, 0, 0.13, 0);
    sign(fx, fr, 0.16, 0.22, (q, w, h) => { q.fillStyle = '#cfc3a6'; q.fillRect(0, 0, w, h); q.fillStyle = '#5b5346'; q.beginPath(); q.arc(w / 2, h * 0.36, w * 0.2, 0, 7); q.fill(); q.fillRect(w * 0.22, h * 0.56, w * 0.56, h * 0.44); q.fillStyle = '#cfc3a6'; q.fillRect(w * 0.44, h * 0.56, w * 0.12, h * 0.2); q.strokeStyle = '#3b352c'; q.lineWidth = 2; q.beginPath(); q.arc(w * 0.42, h * 0.35, w * 0.06, 0, 7); q.arc(w * 0.58, h * 0.35, w * 0.06, 0, 7); q.stroke(); }, 0, 0.13, 0.009);
    const cc = group(g, 0.1, 1.17, 0.02);
    box(cc, 0.12, 0.16, 0.09, P.brass, 0, 0.08, 0);
    sign(fx, cc, 0.09, 0.09, (q, w, h) => { q.fillStyle = P.white; q.fillRect(0, 0, w, h); q.strokeStyle = P.ink; q.lineWidth = 3; q.beginPath(); q.arc(w / 2, h / 2, w * 0.42, 0, 7); q.stroke(); q.beginPath(); q.moveTo(w / 2, h / 2); q.lineTo(w / 2, h * 0.18); q.moveTo(w / 2, h / 2); q.lineTo(w * 0.72, h * 0.6); q.stroke(); }, 0, 0.09, 0.046);
    ring(cc, 0.03, 0.005, P.brass, 0, 0.185, 0, {});
    const pipe = group(g, 0.42, 1.19, 0.04);
    cyl(pipe, 0.02, 0.04, P.mahogany, 0, 0.01, 0, 'y', 10);
    cyl(pipe, 0.006, 0.12, P.ink, 0.07, 0.005, 0, 'x', 6);
    return { fit: 1.6, y: 0.05 };
  },

  // The typewriter: a black iron frame with gilt lines, four banks of round
  // glass-topped keys that go down when tapped, the fan of type bars, the
  // carriage with its roller, knobs, return lever and a sheet half typed, two
  // ribbon spools, a bell.
  'study-typewriter'(root, s, fx) {
    const g = group(root, 0, -0.16, 0);
    // The frame.
    box(g, 0.62, 0.04, 0.56, P.iron, 0, 0.02, 0);
    for (const sx of [-1, 1]) { box(g, 0.03, 0.2, 0.34, P.iron, sx * 0.295, 0.14, -0.1); box(g, 0.03, 0.1, 0.22, P.iron, sx * 0.295, 0.06, 0.17, { rx: 0.5 }); box(g, 0.002, 0.012, 0.3, P.gold, sx * 0.311, 0.2, -0.1); }
    box(g, 0.62, 0.12, 0.03, P.iron, 0, 0.1, -0.265);
    box(g, 0.56, 0.05, 0.02, P.iron, 0, 0.215, 0.075, { rx: -0.5 });
    sign(fx, g, 0.3, 0.035, (q, w, h) => { q.fillStyle = '#2c2e33'; q.fillRect(0, 0, w, h); q.fillStyle = P.gold; q.font = `700 ${Math.round(h * 0.7)}px serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('G E U M  ·  N o. 5', w / 2, h / 2 + 1); }, 0, 0.217, 0.087, { rx: -0.5 });
    // Keys: four banks stepping up to the back, each a lever, a ring and a glass top.
    const rows = [[10, 0.245, 0.05], [10, 0.19, 0.078], [9, 0.135, 0.106], [9, 0.08, 0.134]];
    const marks = '◆●▲■★♥☾☀♣♠✚◐⬟⬢✿☂⚑♪⚓✈☘⚙♜♞♛⌂☎✉✂⌛⚖☕♨⚗☄⚘♫';
    let n = 0;
    for (const [count, z, y] of rows) for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 0.054;
      const k = group(g, x, y, z);
      cyl(k, 0.004, 0.06, P.ironLight, 0, -0.03, -0.012, 'y', 5);
      cyl(k, 0.021, 0.008, P.brass, 0, 0, 0, 'y', 14);
      const ch = marks[n++ % marks.length];
      disc(fx, k, 0.017, (q, w, h) => { q.fillStyle = P.cream; q.fillRect(0, 0, w, h); q.fillStyle = P.ink; q.font = `700 ${Math.round(h * 0.56)}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, w / 2, h / 2 + 2); }, 0, 0.0045, 0);
      tapAll(k, () => { fx.sound('tap'); fx.tween(k.position, 'y', y - 0.018, 70, true); fx.tween(sheet.position, 'x', sheet.position.x - 0.006 < -0.1 ? 0.1 : sheet.position.x - 0.006, 80); });
    }
    box(g, 0.34, 0.012, 0.03, P.ink, 0, 0.035, 0.295); // the space bar
    for (const sx of [-1, 1]) cyl(g, 0.004, 0.03, P.ironLight, sx * 0.14, 0.02, 0.29, 'y', 5);
    // The basket: a fan of type bars lying in a half ring.
    ring(g, 0.15, 0.008, P.ironLight, 0, 0.2, -0.02, { arc: Math.PI, rx: -Math.PI / 2 + 0.5 });
    for (let i = 0; i < 26; i++) { const a = (i / 25) * Math.PI - Math.PI / 2; box(g, 0.004, 0.004, 0.13, P.ironLight, Math.sin(a) * 0.09, 0.2 + Math.cos(a) * 0.02, -0.02 - Math.cos(a) * 0.05, { ry: a * 0.9, rx: 0.3 }); }
    // The carriage: rails, roller, knobs, paper bail, the return lever.
    const car = group(g, 0, 0.28, -0.17);
    box(car, 0.7, 0.02, 0.1, P.iron, 0, -0.03, 0);
    cyl(car, 0.036, 0.6, '#16161a', 0, 0.02, 0, 'x', 18);
    for (const sx of [-1, 1]) { cyl(car, 0.045, 0.03, P.ironLight, sx * 0.33, 0.02, 0, 'x', 16); cyl(car, 0.048, 0.008, P.iron, sx * 0.34, 0.02, 0, 'x', 16); box(car, 0.02, 0.07, 0.08, P.iron, sx * 0.305, 0, 0); }
    cyl(car, 0.004, 0.56, P.ironLight, 0, 0.062, 0.02, 'x', 6);
    for (const x of [-0.15, 0.15]) cyl(car, 0.012, 0.016, P.ironLight, x, 0.062, 0.02, 'x', 10);
    const lever = group(car, -0.36, 0.03, 0.03);
    cyl(lever, 0.005, 0.14, P.ironLight, -0.02, 0.01, 0.06, 'z', 6);
    ball(lever, 0.012, P.ironLight, -0.02, 0.01, 0.13);
    const sheet = group(car, 0, 0.03, -0.02);
    tapAll(lever, () => { fx.sound('tock'); fx.tween(lever.rotation, 'y', 0.5, 140, true); fx.tween(sheet.position, 'x', 0.1, 260); });
    sign(fx, sheet, 0.3, 0.3, (q, w, h) => {
      q.fillStyle = P.paper; q.fillRect(0, 0, w, h);
      q.fillStyle = '#2a2730'; q.font = `${Math.round(h * 0.07)}px monospace`; q.textBaseline = 'top';
      const lines = ['◆ ● ▲ ☾   ☀ ♣', '✚ ◐ ⬟ ✿ ☂', '⚓ ✈ ☘   ⚙ ♜ ♞', '♛ ⌂ ☎'];
      lines.forEach((t, i) => q.fillText(t, w * 0.1, h * (0.5 + i * 0.1)));
    }, 0, 0.15, -0.02, { rx: -0.2 });
    box(sheet, 0.3, 0.3, 0.001, P.paperOld, 0, 0.15, -0.022, { rx: -0.2 });
    // Ribbon spools, the bell at the back, rubber feet.
    for (const sx of [-1, 1]) { cyl(g, 0.045, 0.02, P.ironLight, sx * 0.2, 0.25, -0.04, 'y', 18); cyl(g, 0.032, 0.022, '#5a1a1a', sx * 0.2, 0.25, -0.04, 'y', 18); cyl(g, 0.008, 0.03, P.brass, sx * 0.2, 0.255, -0.04, 'y', 8); }
    box(g, 0.36, 0.004, 0.012, '#5a1a1a', 0, 0.25, -0.08);
    const bell = turned(g, 'bell', [[0.04, 0], [0.038, 0.012], [0.02, 0.028], [0.004, 0.032]], P.brass, 0.2, 0.17, -0.29, { rx: -Math.PI / 2, side: true });
    tapAll(bell, () => fx.sound('tock'));
    for (const [x, z] of [[-0.27, 0.24], [0.27, 0.24], [-0.27, -0.24], [0.27, -0.24]]) cyl(g, 0.022, 0.016, '#16161a', x, -0.006, z, 'y', 10);
    // What it stands on: an iron safe's top, hinted.
    box(g, 0.8, 0.03, 0.7, P.walnutDark, 0, -0.03, 0);
    return { fit: 0.72, y: 0.06 };
  },

  // The fish tank: a walnut cabinet with two doors, a glass tank framed in
  // brass with marks etched up one pane, water whose level falls and rises
  // (tap the valve wheel or the tap), sand, weed, a wreck of a model ship, two
  // goldfish, a hooded lamp.
  'study-fishtank'(root, s, fx) {
    const g = group(root, 0, -0.85, 0);
    const W = 1.2, D = 0.46, CH = 0.74, TH = 0.56;
    // The cabinet.
    box(g, W + 0.06, 0.07, D + 0.04, P.walnutDark, 0, 0.035, 0);
    box(g, W, CH - 0.11, D, P.walnut, 0, 0.07 + (CH - 0.11) / 2, 0);
    for (const sx of [-1, 1]) {
      const dx = sx * (W / 4 - 0.01);
      box(g, W / 2 - 0.06, CH - 0.2, 0.012, P.walnutLight, dx, 0.07 + (CH - 0.11) / 2, D / 2 + 0.006);
      box(g, W / 2 - 0.16, CH - 0.3, 0.008, P.walnut, dx, 0.07 + (CH - 0.11) / 2, D / 2 + 0.013);
      ball(g, 0.014, P.brass, sx * 0.04, 0.07 + (CH - 0.11) / 2, D / 2 + 0.024);
      for (const y of [0.2, 0.56]) box(g, 0.012, 0.05, 0.012, P.brassDark, sx * (W / 2 - 0.02), y, D / 2 + 0.008); // hinges
    }
    box(g, W + 0.08, 0.04, D + 0.06, P.walnutDark, 0, CH - 0.02, 0);
    // The tank: brass frame, glass, the etched marks.
    const t = group(g, 0, CH, 0);
    box(t, W - 0.06, 0.03, D - 0.06, P.brassDark, 0, 0.015, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(t, 0.02, TH, 0.02, P.brass, sx * (W / 2 - 0.04), TH / 2, sz * (D / 2 - 0.04));
    for (const y of [0.03, TH]) { for (const sz of [-1, 1]) box(t, W - 0.08, 0.02, 0.02, P.brass, 0, y, sz * (D / 2 - 0.04)); for (const sx of [-1, 1]) box(t, 0.02, 0.02, D - 0.08, P.brass, sx * (W / 2 - 0.04), y, 0); }
    const iw = W - 0.1, id = D - 0.1;
    for (const sz of [-1, 1]) clear(t, glassMat, iw, TH - 0.03, 0.006, 0, TH / 2 + 0.015, sz * (D / 2 - 0.04));
    for (const sx of [-1, 1]) clear(t, glassMat, 0.006, TH - 0.03, id, sx * (W / 2 - 0.04), TH / 2 + 0.015, 0);
    for (let i = 0; i <= 8; i++) box(t, i % 2 ? 0.03 : 0.055, 0.003, 0.001, P.white, -iw / 2 + 0.05 + (i % 2 ? 0.015 : 0.0275), 0.08 + i * 0.05, D / 2 - 0.036);
    goldKnot(t, -iw / 2 + 0.1, TH - 0.06, D / 2 - 0.03, 0.7);
    // Sand in dunes, stones, weed.
    box(t, iw, 0.04, id, P.sand, 0, 0.05, 0);
    for (const [x, z, r] of [[-0.3, 0.05, 0.12], [0.1, -0.08, 0.16], [0.4, 0.06, 0.1]]) ball(t, r, P.sand, x, 0.05, z, [1, 0.3, 0.8]);
    for (const [x, z, r] of [[-0.42, -0.1, 0.035], [-0.36, -0.06, 0.02], [0.3, 0.1, 0.03], [0.02, 0.12, 0.018]]) ball(t, r, P.stoneDark, x, 0.08, z, [1, 0.7, 1]);
    for (const [x, z, n2] of [[-0.44, 0.08, 4], [0.44, -0.08, 5], [0.34, -0.12, 3]]) for (let i = 0; i < n2; i++) box(t, 0.012, 0.14 + i * 0.05, 0.004, i % 2 ? P.weed : '#2f6a3c', x + i * 0.016, 0.07 + (0.14 + i * 0.05) / 2, z + (i % 2) * 0.02, { rz: (i - n2 / 2) * 0.09 });
    // The wreck: a hull heeled over, ribs showing, a broken mast, a stern cabin. It can be slid along the sand.
    const ship = group(t, 0.05, 0.1, 0);
    ship.userData.part = 'ship';
    ship.rotation.z = 0.28; ship.rotation.y = 0.35;
    const hull = turned(ship, 'hull', [[0, -0.14], [0.03, -0.12], [0.05, -0.04], [0.055, 0.06], [0.045, 0.13], [0.02, 0.16]], '#5b4027', 0, 0.02, 0, { rz: Math.PI / 2, side: true });
    hull.scale.set(1, 1, 0.75);
    box(ship, 0.26, 0.006, 0.07, '#7a5a38', 0, 0.045, 0);
    for (let i = 0; i < 5; i++) box(ship, 0.006, 0.05, 0.08, '#3d2a18', -0.1 + i * 0.05, 0.02, 0); // ribs
    box(ship, 0.07, 0.04, 0.07, '#4a3320', 0.12, 0.07, 0); // the stern cabin
    for (const sz of [-1, 1]) box(ship, 0.012, 0.012, 0.002, P.gold, 0.12, 0.075, sz * 0.036);
    cyl(ship, 0.007, 0.16, '#3d2a18', -0.02, 0.13, 0, 'y', 6);
    cyl(ship, 0.005, 0.11, '#3d2a18', -0.07, 0.07, 0.04, 'x', 6).rotation.y = 0.5; // the fallen yard
    box(ship, 0.07, 0.05, 0.001, P.paperOld, -0.02, 0.15, 0.005, { rz: 0.2 }); // a rag of sail
    cyl(ship, 0.004, 0.09, '#3d2a18', -0.15, 0.06, 0, 'x', 5).rotation.z = Math.PI / 2 - 0.5; // the bowsprit
    let at = 0;
    tapAll(ship, () => { at = (at + 1) % 3; fx.sound('tap'); fx.tween(ship.position, 'x', [0.05, 0.3, -0.25][at], 600); });
    // Two goldfish.
    const fish = [];
    for (const [x, y, z, k] of [[-0.2, 0.3, 0.05, 1], [0.25, 0.22, -0.06, 0.8]]) {
      const f = group(t, x, y, z);
      ball(f, 0.028 * k, '#f08a24', 0, 0, 0, [1.6, 1, 0.7]);
      box(f, 0.03 * k, 0.04 * k, 0.002, '#f7b04a', -0.055 * k, 0, 0, { rz: 0.3 });
      box(f, 0.02 * k, 0.02 * k, 0.002, '#f7b04a', 0, 0.03 * k, 0);
      ball(f, 0.004 * k, P.ink, 0.03 * k, 0.006 * k, 0.014 * k);
      f.userData.part = 'fish' + fish.length; // (the room's copy hides a fish the water has left)
      fish.push(f);
      tapAll(f, () => { fx.tween(f.position, 'x', -f.position.x, 1400); f.rotation.y = f.position.x > 0 ? Math.PI : 0; });
    }
    // The water: its level is what the valve changes.
    const levels = [0.5, 0.3, 0.12];
    let lv = s.open ? 2 : 0;
    const water = clear(t, waterMat, iw - 0.01, 1, id - 0.01, 0, 0, 0);
    water.userData.keep = 'water';
    const top = new THREE.Mesh(geo('tankTop', () => new THREE.PlaneGeometry(iw - 0.01, id - 0.01)), new THREE.MeshBasicMaterial({ color: P.seaLight, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    fx.trash.push(top.material);
    top.rotation.x = -Math.PI / 2;
    top.userData.keep = 'sheen';
    t.add(top);
    const H = { h: levels[lv] };
    const lay = () => { water.scale.y = H.h; water.position.y = 0.03 + H.h / 2; top.position.y = 0.03 + H.h + 0.004; for (const f of fish) f.visible = f.position.y < 0.03 + H.h; };
    lay();
    // (the level is eased by hand: fx.tween moves one number, and the box, the sheen and the fish follow it)
    const ease = (to) => { const from = H.h, t0 = performance.now(); const step = () => { const k = Math.min(1, (performance.now() - t0) / 1200); H.h = from + (to - from) * (1 - (1 - k) * (1 - k)); lay(); if (k < 1 && water.parent) requestAnimationFrame(step); }; step(); };
    // The plumbing at the right end: a brass tap above, a drain pipe and a valve wheel below.
    const px = W / 2 - 0.02;
    cyl(g, 0.012, 0.5, P.brass, px + 0.06, CH + 0.3, -0.1, 'y', 8);
    cyl(g, 0.012, 0.14, P.brass, px, CH + 0.55, -0.1, 'x', 8);
    cyl(g, 0.012, 0.05, P.brass, px - 0.06, CH + 0.53, -0.1, 'y', 8);
    const tap = group(g, px + 0.06, CH + 0.57, -0.1);
    box(tap, 0.1, 0.012, 0.014, P.brass, 0, 0.012, 0);
    ball(tap, 0.012, P.brass, 0, 0.012, 0);
    cyl(g, 0.014, 0.12, P.brassDark, px + 0.04, CH + 0.07, 0.08, 'x', 8);
    cyl(g, 0.014, 0.5, P.brassDark, px + 0.1, CH - 0.17, 0.08, 'y', 8);
    const wheel = group(g, px + 0.1, CH - 0.06, 0.1);
    ring(wheel, 0.05, 0.008, P.red, 0, 0, 0.02, {});
    for (let i = 0; i < 4; i++) box(wheel, 0.1, 0.008, 0.006, P.red, 0, 0, 0.02, { rz: i * Math.PI / 4 });
    cyl(wheel, 0.01, 0.03, P.brass, 0, 0, 0.012, 'z', 8);
    tapAll(wheel, () => { if (lv >= 2) return; lv++; fx.sound('tock'); fx.tween(wheel.rotation, 'z', wheel.rotation.z - Math.PI, 700); ease(levels[lv]); });
    tapAll(tap, () => { if (lv <= 0) return; lv--; fx.sound('tap'); fx.tween(tap.rotation, 'y', tap.rotation.y + Math.PI / 2, 300); ease(levels[lv]); });
    box(g, 0.14, 0.1, 0.12, P.ironLight, px + 0.1, 0.05, 0.08); // the pail the drain runs to
    // The hooded lamp over it.
    box(t, W - 0.2, 0.03, D - 0.16, P.walnutDark, 0, TH + 0.07, 0);
    box(t, W - 0.3, 0.008, D - 0.26, '#fff2c4', 0, TH + 0.052, 0, { glow: true });
    for (const sx of [-1, 1]) box(t, 0.014, 0.06, 0.014, P.brass, sx * (W / 2 - 0.14), TH + 0.03, 0);
    return { fit: 1.25, y: 0.05 };
  },

  // The reading stand: a turned column on a tripod foot, a sloped desk with a
  // ledge, four old books bound shut with iron straps and a brass lock with a
  // thin slot, a reading candle on a swinging arm.
  'study-lectern'(root, s, fx) {
    const g = group(root, 0, -0.8, 0);
    for (let i = 0; i < 3; i++) {
      const leg = group(g, 0, 0, 0);
      leg.rotation.y = (i / 3) * Math.PI * 2 + 0.5;
      box(leg, 0.3, 0.05, 0.06, P.walnut, 0.15, 0.06, 0, { rz: -0.25 });
      ball(leg, 0.035, P.walnutDark, 0.3, 0.03, 0, [1, 0.7, 1]);
    }
    turned(g, 'lectCol', [[0.07, 0.06], [0.08, 0.1], [0.045, 0.16], [0.035, 0.3], [0.06, 0.42], [0.04, 0.5], [0.032, 0.8], [0.05, 0.9], [0.07, 0.94], [0.03, 0.98]], P.walnut, 0, 0, 0);
    ring(g, 0.05, 0.008, P.brass, 0, 0.42, 0, { rx: Math.PI / 2 });
    // The sloped desk.
    const top = group(g, 0, 1.06, 0);
    top.rotation.x = 0.5;
    box(top, 0.7, 0.035, 0.5, P.walnut, 0, 0, 0);
    box(top, 0.72, 0.02, 0.52, P.walnutLight, 0, -0.02, 0);
    box(top, 0.7, 0.05, 0.03, P.walnutDark, 0, 0.035, 0.235); // the ledge
    box(top, 0.6, 0.003, 0.4, P.leatherDark, 0, 0.019, -0.01);
    for (const sx of [-1, 1]) turned(top, 'lectKnob', [[0.012, 0], [0.02, 0.012], [0.008, 0.03], [0.016, 0.045], [0.004, 0.06]], P.brass, sx * 0.33, 0.02, -0.23);
    // The four books: a thick one below, three on it, each strapped.
    const cols = [P.oxblood, P.navy, P.leather, P.ochre];
    const lay = [[-0.155, 0.05, 0.27, 0.19, 0.055, 0.04], [0.155, 0.05, 0.27, 0.19, 0.05, -0.05], [-0.155, -0.14, 0.27, 0.17, 0.045, -0.03], [0.155, -0.14, 0.27, 0.17, 0.06, 0.05]];
    lay.forEach(([x, z, w, d, h, ry], i) => {
      const b = group(top, x, 0.02, z);
      b.rotation.y = ry;
      box(b, w, h, d, cols[i], 0, h / 2, 0);
      box(b, w - 0.012, h - 0.012, d - 0.004, P.paperOld, 0.004, h / 2, 0);
      box(b, w, 0.004, d + 0.002, cols[i], 0, h - 0.002, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(b, 0.03, 0.006, 0.03, P.brassDark, sx * (w / 2 - 0.015), h + 0.001, sz * (d / 2 - 0.015)); // corner pieces
      // (each cover carries its world's sign: a camera, a compass, a leaf, a wave)
      sign(fx, b, 0.09, 0.09, (q, cw, chh) => {
        q.fillStyle = cols[i]; q.fillRect(0, 0, cw, chh); q.strokeStyle = P.gold; q.fillStyle = P.gold; q.lineWidth = 6; q.lineCap = 'round';
        const cx = cw / 2, cy = chh / 2, r = cw * 0.32;
        if (i === 0) { q.strokeRect(cx - r, cy - r * 0.6, r * 2, r * 1.3); q.beginPath(); q.arc(cx, cy + r * 0.05, r * 0.4, 0, 7); q.stroke(); q.fillRect(cx - r * 0.4, cy - r * 0.9, r * 0.8, r * 0.3); }
        if (i === 1) { q.beginPath(); q.arc(cx, cy, r, 0, 7); q.stroke(); q.beginPath(); q.moveTo(cx, cy - r * 0.8); q.lineTo(cx + r * 0.25, cy); q.lineTo(cx, cy + r * 0.8); q.lineTo(cx - r * 0.25, cy); q.closePath(); q.fill(); }
        if (i === 2) { q.beginPath(); q.moveTo(cx, cy + r); q.quadraticCurveTo(cx - r * 1.3, cy, cx, cy - r); q.quadraticCurveTo(cx + r * 1.3, cy, cx, cy + r); q.stroke(); q.beginPath(); q.moveTo(cx, cy + r * 1.2); q.lineTo(cx, cy - r * 0.6); q.stroke(); }
        if (i === 3) { for (const dy of [-0.4, 0.2]) { q.beginPath(); q.moveTo(cx - r, cy + r * dy); q.quadraticCurveTo(cx - r * 0.5, cy + r * (dy - 0.5), cx, cy + r * dy); q.quadraticCurveTo(cx + r * 0.5, cy + r * (dy + 0.5), cx + r, cy + r * dy); q.stroke(); } }
      }, 0, h + 0.0045, 0, { rx: -Math.PI / 2 });
      // The iron strap round it and its lock: a brass plate with a thin slot.
      box(b, 0.03, h + 0.012, d + 0.012, P.iron, w * 0.3, h / 2, 0);
      const lock = group(b, w * 0.3, h / 2, d / 2 + 0.008);
      box(lock, 0.05, 0.04, 0.012, P.brass, 0, 0, 0);
      box(lock, 0.004, 0.022, 0.002, P.ink, 0, 0, 0.007);
      tapAll(lock, () => { fx.sound('tap'); fx.tween(b.rotation, 'y', ry + 0.05, 70, true); }); // it rattles: shut
      goldKnot(b, -w * 0.32, h + 0.012, d * 0.3, 0.5).rotation.x = -Math.PI / 2;
    });
    // The candle arm.
    const arm = group(g, 0, 0.96, 0);
    cyl(arm, 0.006, 0.46, P.brass, 0.23, 0.02, -0.26, 'x', 6);
    cyl(arm, 0.006, 0.3, P.brass, 0.46, 0.17, -0.26, 'y', 6);
    turned(arm, 'candleCup', [[0.012, 0], [0.04, 0.01], [0.04, 0.02], [0.018, 0.022]], P.brass, 0.46, 0.32, -0.26, { side: true });
    cyl(arm, 0.013, 0.1, P.cream, 0.46, 0.39, -0.26, 'y', 8);
    ball(arm, 0.009, P.ember, 0.46, 0.455, -0.26, [1, 1.8, 1], true);
    tapAll(arm, () => { fx.sound('tap'); fx.tween(arm.rotation, 'y', arm.rotation.y ? 0 : 0.7, 500); });
    return { fit: 1.35, y: 0.05 };
  },
};
