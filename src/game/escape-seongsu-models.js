// The Seongsu room's close-ups (Yozi 2026-12-11: "the details of these are a
// bit lower"): each thing with a puzzle drawn alone and large at the top of
// its panel, in the frame's close-up view (game/escape-closeup.js), as the
// Euljiro room's are. Turn it by dragging, tap its parts; what the team has
// done shows (the plushies on the shelf, the receipt out, the plugs in, BORI
// in the case). The doors' number locks are set on their own wheels; the
// shutter is pushed up by hand. Nothing here decides anything: the moves
// still go to the server through the panel below.
import * as THREE from 'three';
import { box, cyl, group, geo, mat, wheels } from './escape-closeup.js';
import { COLOR_HEX, TAPE_HEX, PLUG_HEX, LETTERS } from '../core/escape-seongsu-rules.js';

const P = {
  white: '#f7f3ee', pink: '#ff9ec4', pinkDark: '#e47aa3', mint: '#7fdcc0', cream: '#fff6f8', kraft: '#c99a63', kraftDark: '#a87c4c',
  steel: '#9aa0a6', steelDark: '#5d636b', black: '#1f1d22', gold: '#f1c232', goldDark: '#c9971a', wood: '#d8b48a', glass: '#cfe8f2',
  screen: '#7fe3ff', red: '#e8505b', green: '#4cbf73', grey: '#cfd3d8', felt: '#fde2ea',
  oak: '#c89a68', oakDark: '#9c7148', chrome: '#dfe4e9', rubber: '#2a282d', paper: '#fbf8f1', plastic: '#f2eef0', brass: '#d3a84a',
  fabric: '#ead8e0', tape: '#d9c7a0', navy: '#2a3550', skin: '#f1c9a5',
};
// Shiny parts (chrome, glass rims, the gold figure) are Phong; the rest stay
// matte (Lambert, the kit's mat()), so metal, paper, plush and wood read apart.
const shinyMats = new Map();
const shiny = (color, sh = 80) => { const k = color + sh; if (!shinyMats.has(k)) shinyMats.set(k, new THREE.MeshPhongMaterial({ color, shininess: sh, specular: 0x777777 })); return shinyMats.get(k); };
const metal = (m, color, sh) => { m.material = shiny(color, sh); return m; };
const ball = (g, r, color, x, y, z, sy = 1, o = {}) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 18, 14)), o.shiny ? shiny(color) : mat(color));
  m.position.set(x, y, z);
  m.scale.y = sy;
  if (o.sx) m.scale.x = o.sx;
  if (o.sz) m.scale.z = o.sz;
  g.add(m);
  return m;
};
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new THREE.Mesh(geo(`t${r},${t},${o.arc || 0}`, () => new THREE.TorusGeometry(r, t, 8, 36, o.arc || Math.PI * 2)), o.shiny ? shiny(color) : mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
const glassMat = new THREE.MeshPhongMaterial({ color: P.glass, transparent: true, opacity: 0.28, depthWrite: false, shininess: 120, specular: 0xffffff });
const glassBox = (g, w, h, d, x, y, z) => {
  const m = new THREE.Mesh(geo(`gb${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), glassMat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const glassBall = (g, r, x, y, z) => {
  const m = new THREE.Mesh(geo(`gs${r}`, () => new THREE.SphereGeometry(r, 28, 20)), glassMat);
  m.position.set(x, y, z);
  m.renderOrder = 2;
  g.add(m);
  return m;
};
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
// A plush puppy (BORI's shape): body, head with a muzzle, floppy ears with a
// lighter inside, paws, a tail, a collar and its bone tag. ~0.2 m tall at k 1.
function puppy(g, color, x, y, z, k = 1, o = {}) {
  const p = group(g, x, y, z);
  const opt = o.shiny ? { shiny: true } : {};
  ball(p, 0.07 * k, color, 0, 0.065 * k, 0, 0.9, opt);
  ball(p, 0.062 * k, color, 0, 0.165 * k, 0.015 * k, 0.95, opt);
  ball(p, 0.03 * k, o.muzzle || P.cream, 0, 0.15 * k, 0.065 * k, 0.75, { sx: 1.15 });
  ball(p, 0.012 * k, P.black, 0, 0.162 * k, 0.093 * k);
  for (const sx of [-1, 1]) {
    const ear = ball(p, 0.03 * k, color, sx * 0.058 * k, 0.185 * k, -0.005 * k, 1.7, opt);
    ear.rotation.z = sx * 0.5;
    ball(p, 0.018 * k, o.inner || P.pinkDark, sx * 0.062 * k, 0.18 * k, 0.012 * k, 1.5).rotation.z = sx * 0.5;
    ball(p, 0.009 * k, P.black, sx * 0.024 * k, 0.188 * k, 0.07 * k);
    ball(p, 0.003 * k, P.white, sx * 0.022 * k, 0.192 * k, 0.078 * k);
    ball(p, 0.026 * k, color, sx * 0.04 * k, 0.012 * k, 0.05 * k, 0.6, opt); // (front paws)
    ball(p, 0.011 * k, o.inner || P.pinkDark, sx * 0.042 * k, 0.15 * k, 0.062 * k, 0.6, { sz: 0.5 }); // (blush)
  }
  ball(p, 0.02 * k, color, 0, 0.07 * k, -0.07 * k, 1.4, opt).rotation.x = -0.6; // (tail)
  ring(p, 0.048 * k, 0.008 * k, o.collar || P.red, 0, 0.115 * k, 0.012 * k, { rx: Math.PI / 2 - 0.25 });
  metal(cyl(p, 0.013 * k, 0.005 * k, o.tag || P.gold, 0, 0.098 * k, 0.066 * k, 'z', 14), o.tag || P.gold); // (the name tag)
  return p;
}
// A flat sign with text on it (a letter on the switchboard, BORI on the case).
function label(g, fx, text, w, h, x, y, z, bg, fg, o = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(128 * w / h); c.height = 128;
  const q = c.getContext('2d');
  q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height);
  q.fillStyle = fg; q.font = `900 ${o.size || 84}px sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.fillText(text, c.width / 2, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex });
  fx.trash.push(tex, m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  fx.trash.push(mesh.geometry);
  mesh.position.set(x, y, z);
  if (o.ry) mesh.rotation.y = o.ry;
  if (o.rx) mesh.rotation.x = o.rx;
  g.add(mesh);
  return mesh;
}
const hop = (fx, obj) => () => { fx.sound('tap'); fx.tween(obj.position, 'y', obj.position.y + 0.06, 90, true); };
// A shopping bag: the body, a folded top, two rope handles.
function bag(g, color, x, y, z, w = 0.3, h = 0.28) {
  const b = group(g, x, y, z);
  box(b, w, h, 0.12, color, 0, 0, 0);
  box(b, w + 0.004, 0.03, 0.124, P.white, 0, h / 2 - 0.015, 0);
  for (const sz of [-1, 1]) ring(b, 0.055, 0.006, P.black, 0, h / 2, sz * 0.045, { arc: Math.PI });
  ball(b, 0.035, P.white, 0, -0.02, 0.062, 1, { sz: 0.15 }); // (the BORI face printed on it)
  for (const sx of [-1, 1]) ball(b, 0.016, P.white, sx * 0.03, 0.01, 0.062, 1.5, { sz: 0.15 });
  return b;
}
// A boxed plush: a box with a die-cut window and a hang tab.
function boxedToy(g, color, x, y, z) {
  const b = group(g, x, y, z);
  box(b, 0.18, 0.22, 0.14, color, 0, 0, 0);
  box(b, 0.12, 0.12, 0.004, '#fff4f8', 0, 0.02, 0.071);
  ball(b, 0.035, color, 0, 0.0, 0.06, 1, { sz: 0.5 });
  ball(b, 0.03, color, 0, 0.055, 0.062, 1, { sz: 0.5 });
  box(b, 0.06, 0.03, 0.004, P.white, 0, 0.125, 0);
  box(b, 0.16, 0.025, 0.004, P.white, 0, -0.08, 0.071);
  return b;
}
const pull = (g, x, y, z, w = 0.12, color = P.chrome) => {
  for (const sx of [-1, 1]) metal(cyl(g, 0.008, 0.03, color, x + sx * w / 2, y, z + 0.015, 'z', 8), color);
  return metal(cyl(g, 0.008, w + 0.016, color, x, y, z + 0.03, 'x', 8), color);
};
const screw = (g, x, y, z, axis = 'z') => metal(cyl(g, 0.008, 0.004, P.chrome, x, y, z, axis, 8), P.chrome);

// get() → { c: the clue I see, d: the team's done bits, n }.
export function makeModels(get) {
  const has = (k) => ((get().d >> k) & 1) === 1;
  return {
    // The shelf: a white gondola with a pegboard back, oak shelves on steel
    // brackets, price rails; boxed plushies up top, the four plushies in the
    // planogram's order on the middle tier (once done, else four empty felt
    // spots with their tags), shopping bags below. Tap a plush: it hops.
    shelf(root, s, fx) {
      const { c } = get();
      box(root, 1.5, 1.4, 0.04, P.white, 0, 0, -0.27);
      for (let r = 0; r < 9; r++) for (let q = 0; q < 12; q++) cyl(root, 0.007, 0.004, '#d9d2cc', -0.66 + q * 0.12, -0.6 + r * 0.15, -0.248, 'z', 6);
      for (const sx of [-1, 1]) { box(root, 0.05, 1.46, 0.56, P.white, sx * 0.75, 0.03, 0); box(root, 0.06, 0.05, 0.6, P.steelDark, sx * 0.75, -0.72, 0.01); }
      box(root, 1.56, 0.08, 0.58, P.white, 0, 0.78, 0);
      for (const y of [-0.66, -0.2, 0.26]) {
        box(root, 1.44, 0.035, 0.52, P.oak, 0, y, 0.01);
        box(root, 1.44, 0.006, 0.52, P.oakDark, 0, y - 0.019, 0.01);
        for (const sx of [-0.55, 0.55]) metal(box(root, 0.02, 0.06, 0.44, P.chrome, sx, y - 0.045, -0.02), P.chrome);
        box(root, 1.44, 0.045, 0.012, P.pink, 0, y - 0.01, 0.28);
        for (let i = 0; i < 4; i++) box(root, 0.07, 0.032, 0.004, P.white, -0.5 + i * 0.33, y - 0.01, 0.287);
      }
      // Up top: boxed plushies in the brand's colours.
      for (let i = 0; i < 6; i++) boxedToy(root, [P.pink, P.mint, '#8cc8ff'][i % 3], -0.55 + i * 0.22, 0.395, -0.05);
      // The middle tier: four plushies in the planogram's order (once done), else four empty spots.
      const shelfCols = has(0) ? c.shelf || [] : [];
      for (let i = 0; i < 4; i++) {
        const x = -0.5 + i * 0.33;
        box(root, 0.24, 0.006, 0.24, shelfCols[i] ? P.cream : P.felt, x, -0.18, 0.04);
        if (shelfCols[i]) { const pp = puppy(root, COLOR_HEX[shelfCols[i]], x, -0.177, 0.04, 1.3); tapAll(pp, hop(fx, pp)); }
        else { const tag = box(root, 0.08, 0.05, 0.005, P.white, x, -0.15, 0.27); tag.userData.tap = () => fx.sound('bump'); }
      }
      // The bottom: shopping bags.
      for (let i = 0; i < 3; i++) bag(root, [P.pink, P.cream, P.mint][i], -0.45 + i * 0.45, -0.5, 0.05);
      label(root, fx, 'BORI', 0.5, 0.14, 0, 0.78, 0.292, P.pink, P.white);
      return { fit: 1.35, y: 0 };
    },
    // The register: a counter with a BORI face; on it the till (keys that go
    // down, a screen on its arm, the key slot, the cash drawer with its coin
    // cups, out with the receipt once the key is used), a receipt printer with
    // its paper curling out, a card reader, a scanner on its stand, bags.
    register(root, s, fx) {
      const { c } = get();
      box(root, 1.5, 0.05, 0.8, P.white, 0, -0.32, 0);
      metal(box(root, 1.5, 0.012, 0.012, P.chrome, 0, -0.32, 0.405), P.chrome);
      box(root, 1.4, 0.5, 0.7, P.pink, 0, -0.6, 0);
      box(root, 1.42, 0.05, 0.72, P.pinkDark, 0, -0.83, 0);
      ball(root, 0.13, P.cream, 0, -0.6, 0.35, 1, { sz: 0.1 });
      for (const sx of [-1, 1]) ball(root, 0.06, P.cream, sx * 0.12, -0.49, 0.35, 1.4, { sz: 0.1 }).rotation.z = sx * 0.4;
      ball(root, 0.022, P.black, 0, -0.62, 0.365, 0.8, { sz: 0.4 });
      for (const sx of [-1, 1]) ball(root, 0.014, P.black, sx * 0.05, -0.56, 0.364, 1, { sz: 0.4 });
      // The printer: its body, the slot, the paper curling out.
      const pr = group(root, 0.52, -0.3, -0.05);
      box(pr, 0.16, 0.11, 0.2, P.plastic, 0, 0.055, 0);
      box(pr, 0.16, 0.02, 0.12, '#e3dde0', 0, 0.12, -0.03);
      box(pr, 0.11, 0.006, 0.01, P.black, 0, 0.11, 0.06);
      box(pr, 0.09, 0.003, 0.12, P.paper, 0, 0.15, 0.1, { rx: -0.9 });
      box(pr, 0.012, 0.012, 0.004, P.green, 0.06, 0.06, 0.101, { glow: true });
      // The card reader, the scanner on its stand.
      const cr = group(root, 0.27, -0.29, 0.22);
      box(cr, 0.08, 0.025, 0.13, P.rubber, 0, 0.012, 0, { rx: -0.15 });
      box(cr, 0.06, 0.004, 0.04, '#59d6a8', 0, 0.027, -0.03, { glow: true, rx: -0.15 });
      for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) box(cr, 0.014, 0.004, 0.012, P.grey, -0.02 + q * 0.02, 0.027, 0.01 + r * 0.016, { rx: -0.15 });
      const sc = group(root, -0.36, -0.29, -0.2);
      cyl(sc, 0.05, 0.015, P.rubber, 0, 0.008, 0, 'y', 14);
      box(sc, 0.04, 0.13, 0.05, P.rubber, 0, 0.08, 0, { rx: 0.4 });
      box(sc, 0.05, 0.04, 0.03, '#e8505b', 0, 0.14, 0.03, { rx: 0.4, glow: true });
      for (let i = 0; i < 3; i++) box(root, 0.24, 0.03, 0.18, [P.pink, P.white, P.mint][i], -0.58, -0.28 + i * 0.032, 0.12);
      cyl(root, 0.035, 0.09, P.mint, -0.55, -0.2, -0.24, 'y', 14);
      const body = group(root, 0, -0.29, 0);
      box(body, 0.7, 0.22, 0.5, P.black, 0, 0.11, 0);
      box(body, 0.66, 0.06, 0.3, '#2b2a30', 0, 0.24, 0.06, { rx: 0.35 });
      // The screen on its arm, the till's own receipt slot.
      metal(cyl(body, 0.02, 0.3, P.steel, 0, 0.36, -0.18, 'y', 10), P.steel);
      box(body, 0.42, 0.26, 0.03, P.black, 0, 0.56, -0.16, { rx: -0.2 });
      box(body, 0.38, 0.22, 0.005, c.register ? P.screen : '#2c4a55', 0, 0.56, -0.143, { rx: -0.2, glow: true });
      if (c.register) label(body, fx, '₩ ?,???', 0.3, 0.07, 0, 0.55, -0.138, P.screen, '#1d4a5a', { rx: -0.2 });
      // The keys: tap one, it goes down.
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
        const k = box(body, 0.09, 0.03, 0.06, i === 3 ? P.pink : P.grey, -0.17 + i * 0.11, 0.27 + r * 0.025, 0.14 - r * 0.07, { rx: 0.35 });
        k.userData.tap = () => { fx.sound('tock'); fx.tween(k.position, 'y', k.position.y - 0.012, 70, true); };
      }
      // The key slot (the key in it once used), and the drawer with its coin cups.
      metal(cyl(body, 0.024, 0.02, P.brass, 0.28, 0.17, 0.25, 'z', 14), P.brass);
      box(body, 0.006, 0.026, 0.004, P.black, 0.28, 0.17, 0.262);
      if (c.register) { const k = group(body, 0.28, 0.17, 0.27); metal(box(k, 0.012, 0.03, 0.04, P.brass, 0, 0, 0.02), P.brass); metal(ring(k, 0.022, 0.006, P.brass, 0, 0.0, 0.06, { ry: Math.PI / 2 }), P.brass); }
      const drawer = group(body, 0, 0.02, 0.25);
      box(drawer, 0.66, 0.08, 0.02, '#2b2a30', 0, 0, 0);
      box(drawer, 0.12, 0.014, 0.01, P.steel, 0, 0, 0.015);
      box(drawer, 0.6, 0.06, 0.4, P.grey, 0, 0, -0.2);
      for (let i = 0; i < 4; i++) box(drawer, 0.12, 0.02, 0.24, i % 2 ? '#bfe3c9' : '#e8d9a8', -0.21 + i * 0.14, 0.02, -0.24);
      for (let i = 0; i < 5; i++) { cyl(drawer, 0.04, 0.03, '#cfd3d8', -0.24 + i * 0.12, 0.02, -0.06, 'y', 14); metal(cyl(drawer, 0.03, 0.01, i % 2 ? P.gold : P.chrome, -0.24 + i * 0.12, 0.035, -0.06, 'y', 14), i % 2 ? P.gold : P.chrome); }
      if (c.register) { drawer.position.z = 0.55; box(drawer, 0.16, 0.003, 0.3, P.paper, 0.05, 0.05, -0.15, { ry: 0.2 }); for (let i = 0; i < 5; i++) box(drawer, 0.1, 0.002, 0.008, '#b9b2b6', 0.05, 0.052, -0.25 + i * 0.04, { ry: 0.2 }); }
      tapAll(drawer, () => { fx.sound(c.register ? 'pop' : 'bump'); if (!c.register) fx.tween(drawer.position, 'z', 0.29, 70, true); });
      return { fit: 1.25, y: -0.15 };
    },
    // The photo booth, as it stands in the shop: pink walls with white trim, its
    // bulb-lit sign; inside the camera with its screen and ring light (tap: the
    // flash), coin and photo slots, the dark starry backdrop opposite, a stool,
    // the props basket; the curtain on rings at the way in.
    booth(root, s, fx) {
      box(root, 1.3, 1.6, 0.06, P.pink, 0, 0, -0.6);
      for (const sx of [-1, 1]) { box(root, 0.06, 1.6, 1.2, P.pink, sx * 0.65, 0, 0); box(root, 0.08, 1.6, 0.07, P.white, sx * 0.65, 0, 0.6); box(root, 0.08, 0.05, 1.22, P.white, sx * 0.65, -0.78, 0); }
      for (let i = 0; i < 5; i++) box(root, 0.004, 1.5, 0.012, P.pinkDark, 0.682, 0, -0.5 + i * 0.24); // (wall panels)
      box(root, 1.36, 0.06, 1.26, P.pink, 0, 0.82, 0);
      box(root, 1.36, 0.24, 0.06, P.white, 0, 0.97, 0.62);
      label(root, fx, 'BORI 4-CUT', 1.0, 0.16, 0, 0.97, 0.655, P.white, P.pinkDark);
      for (let i = 0; i < 12; i++) ball(root, 0.014, '#fff3c4', -0.62 + i * 0.113, 1.075, 0.655).material = mat('#fff3c4', true);
      // The camera wall (west): screen, ring light, lens, the coin and photo slots.
      box(root, 0.16, 0.75, 0.7, P.white, -0.54, 0.0, -0.1);
      box(root, 0.006, 0.3, 0.44, P.black, -0.459, 0.05, -0.1);
      box(root, 0.004, 0.26, 0.4, P.screen, -0.455, 0.05, -0.1, { glow: true });
      label(root, fx, 'SMILE!', 0.3, 0.1, -0.452, 0.05, -0.1, P.screen, P.navy, { ry: Math.PI / 2 });
      ring(root, 0.15, 0.018, '#fff3c4', -0.45, 0.42, -0.1, { ry: Math.PI / 2 }).material = mat('#fff3c4', true);
      const lens = metal(cyl(root, 0.06, 0.05, P.black, -0.45, 0.42, -0.1, 'x', 18), P.black, 120);
      metal(cyl(root, 0.035, 0.052, '#6aa9d8', -0.448, 0.42, -0.1, 'x', 18), '#6aa9d8', 150);
      const pay = group(root, -0.455, -0.08, 0.2);
      box(pay, 0.01, 0.2, 0.14, '#2b2430', 0, 0, 0);
      metal(box(pay, 0.006, 0.05, 0.012, P.chrome, 0.005, 0.05, 0), P.chrome);
      box(pay, 0.006, 0.012, 0.09, P.black, 0.005, -0.06, 0);
      label(pay, fx, '🪙', 0.04, 0.04, 0.009, 0.05, 0.045, '#2b2430', '#ffd966', { ry: Math.PI / 2, size: 90 });
      const flash = box(root, 0.03, 0.05, 0.32, P.white, -0.44, 0.62, -0.1, { glow: true });
      for (const m of [flash, lens]) m.userData.tap = () => { fx.sound('reveal'); fx.tween(flash.scale, 'y', 3, 90, true); };
      // The dark backdrop opposite (east), with stars; the curtain at the front on its rod and rings, gathered east.
      box(root, 0.02, 1.4, 1.1, '#3a2e45', 0.61, 0.05, -0.02);
      for (let i = 0; i < 6; i++) box(root, 0.005, 0.04, 0.04, '#ffd966', 0.598, 0.2 + (i % 2) * 0.3, -0.45 + i * 0.17, { rx: Math.PI / 4, glow: true });
      metal(cyl(root, 0.012, 1.22, P.chrome, 0, 0.7, 0.58, 'x', 10), P.chrome);
      const cur = group(root, 0, 0, 0);
      for (let i = 0; i < 7; i++) { metal(ring(cur, 0.02, 0.004, P.chrome, 0.56 - i * 0.055, 0.7, 0.58, { ry: Math.PI / 2 }), P.chrome); cyl(cur, 0.032, 1.35, i % 2 ? '#b9a0ff' : '#cdbdff', 0.56 - i * 0.055, 0.0, 0.58, 'y', 10); }
      tapAll(cur, () => { fx.sound('tap'); fx.tween(cur.position, 'x', -0.08, 120, true); });
      // A stool, the props basket: glasses, a crown, a bone.
      cyl(root, 0.14, 0.04, P.mint, 0.1, -0.38, 0, 'y', 18);
      metal(cyl(root, 0.025, 0.38, P.steel, 0.1, -0.59, 0, 'y', 10), P.steel);
      metal(ring(root, 0.09, 0.008, P.steel, 0.1, -0.66, 0, { rx: Math.PI / 2 }), P.steel);
      metal(cyl(root, 0.12, 0.015, P.steel, 0.1, -0.78, 0, 'y', 16), P.steel);
      box(root, 0.26, 0.11, 0.18, P.kraft, -0.3, -0.72, -0.42);
      for (let i = 0; i < 4; i++) box(root, 0.262, 0.006, 0.182, P.kraftDark, -0.3, -0.76 + i * 0.03, -0.42);
      for (const sx of [-1, 1]) ring(root, 0.022, 0.005, P.black, -0.32 + sx * 0.026, -0.64, -0.42);
      box(root, 0.02, 0.005, 0.01, P.black, -0.32, -0.64, -0.42);
      const crown = group(root, -0.22, -0.66, -0.38);
      metal(cyl(crown, 0.035, 0.025, P.gold, 0, 0, 0, 'y', 12), P.gold);
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; metal(box(crown, 0.012, 0.03, 0.012, P.gold, Math.sin(a) * 0.033, 0.025, Math.cos(a) * 0.033), P.gold); }
      if (has(3)) for (let i = 0; i < 4; i++) box(root, 0.06, 0.08, 0.003, i === 3 ? P.mint : P.white, -0.15 + i * 0.09, 0.3, -0.565); // (the strip, pinned up)
      return { fit: 2.0, y: 0 };
    },
    // The gacha: a round glass globe of capsules on a pink stand, a chrome
    // collar, the price plate, the coin slot, the crank handle (tap: it turns),
    // the outlet flap below (tap: it swings) with a capsule once the coins went in.
    gacha(root, s, fx) {
      // (red with a white front, as it stands in the shop)
      box(root, 0.66, 0.72, 0.56, P.red, 0, -0.36, 0);
      for (const sx of [-1, 1]) box(root, 0.02, 0.72, 0.58, '#c93f4a', sx * 0.33, -0.36, 0);
      box(root, 0.56, 0.44, 0.01, P.white, 0, -0.27, 0.282);
      box(root, 0.7, 0.04, 0.6, P.white, 0, -0.74, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(root, 0.03, 0.04, P.rubber, sx * 0.28, -0.78, sz * 0.22, 'y', 10);
      metal(cyl(root, 0.27, 0.06, P.chrome, 0, 0.03, 0, 'y', 32), P.chrome);
      metal(cyl(root, 0.24, 0.02, P.chrome, 0, 0.065, 0, 'y', 32), P.chrome);
      glassBall(root, 0.3, 0, 0.3, 0);
      metal(cyl(root, 0.07, 0.04, P.chrome, 0, 0.6, 0, 'y', 20), P.chrome);
      cyl(root, 0.05, 0.03, P.red, 0, 0.63, 0, 'y', 20);
      const caps = ['#ff9ec4', '#7fdcc0', '#ffd966', '#8cc8ff', '#b9a0ff', '#e8505b'];
      let n = 0;
      for (const [r, y, k] of [[0.2, 0.12, 9], [0.17, 0.2, 7], [0.11, 0.28, 5], [0.0, 0.33, 1]]) {
        for (let j = 0; j < k; j++) {
          const a = (j / k) * Math.PI * 2 + y * 3;
          const cap = group(root, Math.sin(a) * r, y, Math.cos(a) * r);
          cap.rotation.set(a, y * 7, a * 0.5);
          ball(cap, 0.045, caps[n++ % caps.length], 0, 0.012, 0, 0.6);
          ball(cap, 0.045, P.white, 0, -0.012, 0, 0.6);
          cap.traverse((m) => { m.userData.tap = () => fx.sound('tock'); });
        }
      }
      // The price plate, the coin slot (a coin drawn by it), the crank.
      label(root, fx, 'BORI GACHA', 0.46, 0.08, 0, -0.1, 0.289, P.pink, P.white);
      const slot = group(root, -0.15, -0.28, 0.288);
      metal(box(slot, 0.13, 0.16, 0.02, P.chrome, 0, 0, 0), P.chrome);
      box(slot, 0.016, 0.07, 0.01, P.black, 0, 0.02, 0.01);
      for (let i = 0; i < 3; i++) { metal(cyl(slot, 0.012, 0.004, P.gold, -0.028 + i * 0.028, -0.05, 0.012, 'z', 14), P.gold); }
      const knob = group(root, 0.14, -0.28, 0.298);
      metal(cyl(knob, 0.09, 0.03, P.chrome, 0, 0, 0, 'z', 24), P.chrome);
      box(knob, 0.17, 0.04, 0.05, P.pinkDark, 0, 0, 0.035);
      for (const sx of [-1, 1]) ball(knob, 0.025, P.pinkDark, sx * 0.085, 0, 0.035);
      tapAll(knob, () => { fx.sound('tock'); fx.tween(knob.rotation, 'z', knob.rotation.z - Math.PI / 2, 160); });
      box(root, 0.22, 0.16, 0.02, P.black, 0, -0.6, 0.28);
      const flap = group(root, 0, -0.52, 0.295);
      box(flap, 0.2, 0.14, 0.01, P.chrome, 0, -0.07, 0);
      metal(box(flap, 0.06, 0.012, 0.016, P.chrome, 0, -0.125, 0.008), P.chrome);
      tapAll(flap, () => { fx.sound('tap'); fx.tween(flap.rotation, 'x', 1.1, 120, true); });
      if (has(4)) { flap.rotation.x = 1.1; ball(root, 0.05, '#b9a0ff', 0, -0.58, 0.31, 0.6); ball(root, 0.05, P.white, 0, -0.6, 0.31, 0.6); }
      return { fit: 1.2, y: 0.05 };
    },
    // The stock shelf: steel uprights with their punched holes, cross braces,
    // feet; three rows of four cartons, each with its tape, mark and dots, a
    // shipping label and the flap seam. Tap a carton: it slides out a little.
    stock(root, s, fx) {
      const { c } = get();
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        box(root, 0.045, 1.6, 0.045, P.steelDark, sx * 1.0, 0, sz * 0.25);
        for (let i = 0; i < 16; i++) box(root, 0.012, 0.03, 0.004, P.black, sx * 1.0, -0.75 + i * 0.1, sz * 0.25 + sz * 0.024);
        box(root, 0.08, 0.02, 0.08, P.rubber, sx * 1.0, -0.81, sz * 0.25);
      }
      for (const sx of [-1, 1]) { box(root, 0.01, 0.02, 0.7, P.steelDark, sx * 1.0, -0.5, 0, { rx: 1.0 }); box(root, 0.01, 0.02, 0.7, P.steelDark, sx * 1.0, 0.5, 0, { rx: -1.0 }); }
      for (const y of [-0.75, -0.25, 0.25, 0.75]) {
        metal(box(root, 2.04, 0.03, 0.54, P.steel, 0, y, 0), P.steel, 30);
        box(root, 2.04, 0.05, 0.012, '#7e858c', 0, y - 0.01, 0.27);
      }
      const boxes = c.boxes || [];
      const markColor = { heart: P.red, bone: P.white, paw: '#8a5a3c' };
      boxes.forEach(([tape, mark, dots], i) => {
        const row = (i / 4) | 0, col = i % 4, x = -0.72 + col * 0.48, y = 0.5 - row * 0.5;
        const b = group(root, x, y - 0.06, 0);
        const opened = has(6) && c.box === i;
        box(b, 0.42, 0.34, 0.42, (c.tried || []).includes(i) ? P.kraftDark : P.kraft, 0, 0, 0);
        box(b, 0.424, 0.004, 0.424, P.kraftDark, 0, 0.12, 0);
        if (!opened) { box(b, 0.004, 0.003, 0.42, P.kraftDark, 0, 0.172, 0); box(b, 0.06, 0.006, 0.43, TAPE_HEX[tape], 0, 0.172, 0); }
        box(b, 0.06, 0.2, 0.004, TAPE_HEX[tape], 0, 0.07, 0.212);
        // A shipping label with its barcode, on the side.
        box(b, 0.004, 0.09, 0.13, P.paper, 0.212, 0.02, 0.05);
        for (let t = 0; t < 7; t++) box(b, 0.002, 0.04, 0.006 + (t % 3) * 0.003, P.black, 0.215, 0.0, 0.0 + t * 0.015);
        // The mark (a heart, a bone, a paw) and its dots, on the front.
        if (mark === 'bone') { box(b, 0.1, 0.025, 0.004, markColor.bone, -0.12, 0.02, 0.213); for (const sx of [-1, 1]) for (const sy of [-1, 1]) cyl(b, 0.014, 0.004, markColor.bone, -0.12 + sx * 0.05, 0.02 + sy * 0.012, 0.213, 'z', 8); }
        else if (mark === 'heart') { for (const sx of [-1, 1]) cyl(b, 0.022, 0.004, markColor.heart, -0.12 + sx * 0.018, 0.03, 0.213, 'z', 12); box(b, 0.04, 0.04, 0.004, markColor.heart, -0.12, 0.012, 0.213, { rz: Math.PI / 4 }); }
        else { cyl(b, 0.025, 0.004, markColor.paw, -0.12, 0.0, 0.213, 'z', 12); for (let t = 0; t < 3; t++) cyl(b, 0.01, 0.004, markColor.paw, -0.145 + t * 0.025, 0.04, 0.213, 'z', 8); }
        for (let t = 0; t < dots; t++) cyl(b, 0.012, 0.004, P.black, 0.1 + t * 0.03, -0.1, 0.213, 'z', 8);
        box(b, 0.1, 0.03, 0.003, P.black, -0.12, -0.12, 0.213); box(b, 0.094, 0.024, 0.003, P.kraft, -0.12, -0.12, 0.2135); // ("THIS SIDE UP" box)
        for (const sx of [-1, 1]) box(b, 0.008, 0.02, 0.003, P.black, -0.12 + sx * 0.02, -0.12, 0.214);
        if (opened) { box(b, 0.42, 0.01, 0.2, P.kraft, 0, 0.24, -0.25, { rx: -1.1 }); box(b, 0.42, 0.01, 0.2, P.kraft, 0, 0.24, 0.25, { rx: 1.1 }); }
        tapAll(b, () => { fx.sound('bump'); fx.tween(b.position, 'z', 0.05, 80, true); });
      });
      return { fit: 1.7, y: 0 };
    },
    // The switchboard: a grey cabinet on hinges with its latch, the warning
    // sign, a cable duct; four sockets (two pin holes each) under B, O, R, I;
    // the plugs in once wired (a moulded head, a strain relief, the cable into
    // the duct); the main breaker with its handle (tap: it moves), the rows of
    // small breakers, and the lamp.
    panel(root, s, fx) {
      const { c } = get();
      box(root, 1.0, 1.2, 0.2, P.grey, 0, 0, -0.1);
      box(root, 0.92, 1.12, 0.02, '#e9ecef', 0, 0, 0.01);
      for (const y of [0.42, -0.42]) { metal(box(root, 0.03, 0.12, 0.04, P.steel, -0.47, y, 0.01), P.steel); metal(cyl(root, 0.01, 0.14, P.chrome, -0.485, y, 0.03, 'y', 8), P.chrome); }
      metal(box(root, 0.04, 0.12, 0.03, P.steelDark, 0.44, 0.0, 0.03), P.steelDark);
      for (const [x, y] of [[-0.42, 0.52], [0.42, 0.52], [-0.42, -0.52], [0.42, -0.52]]) screw(root, x, y, 0.022);
      box(root, 0.3, 0.06, 0.01, P.black, -0.05, 0.48, 0.025);
      const warn = group(root, 0.2, 0.48, 0.024);
      box(warn, 0.07, 0.07, 0.004, '#ffd23f', 0, 0, 0, { rz: Math.PI / 4 });
      label(warn, fx, '⚡', 0.05, 0.05, 0, 0, 0.004, '#ffd23f', P.black, { size: 100 });
      const lamp = c.wired || has(7) ? P.green : P.red;
      metal(cyl(root, 0.045, 0.02, P.chrome, 0.36, 0.48, 0.025, 'z', 18), P.chrome);
      ball(root, 0.035, lamp, 0.36, 0.48, 0.04, 1, { sz: 0.6 }).material = mat(lamp, true);
      const known = c.wiring || [];
      box(root, 0.86, 0.06, 0.05, P.steel, 0, -0.58 + 0.04, 0.03);
      LETTERS.forEach((l, i) => {
        const x = -0.33 + i * 0.22;
        label(root, fx, l, 0.14, 0.12, x, 0.28, 0.022, P.black, '#ffe066');
        const sock = cyl(root, 0.06, 0.03, '#3a3d42', x, 0.05, 0.03, 'z', 18);
        cyl(root, 0.05, 0.004, '#f2f2f2', x, 0.05, 0.046, 'z', 18);
        for (const sx of [-1, 1]) cyl(root, 0.008, 0.006, P.black, x + sx * 0.018, 0.05, 0.048, 'z', 8);
        sock.userData.tap = () => fx.sound('tock');
        if (c.wired || has(7)) {
          const plug = known[i] ? PLUG_HEX[known[i]] : '#888';
          box(root, 0.09, 0.12, 0.07, plug, x, 0.05, 0.085);
          box(root, 0.095, 0.02, 0.075, P.rubber, x, 0.0, 0.085);
          cyl(root, 0.022, 0.06, plug, x, -0.04, 0.09, 'y', 10, 0.016);
          cyl(root, 0.015, 0.42, plug, x, -0.28, 0.1, 'y', 8);
        }
      });
      // The main breaker, its handle up once the sign is lit, small breakers by it.
      box(root, 0.5, 0.16, 0.04, '#3a3d42', -0.1, -0.33, 0.03);
      const sw = box(root, 0.08, 0.12, 0.06, has(7) ? P.green : P.black, -0.1, has(7) ? -0.29 : -0.37, 0.07);
      box(root, 0.1, 0.02, 0.05, P.steel, -0.1, -0.33, 0.06);
      sw.userData.tap = () => { fx.sound('tock'); fx.tween(sw.position, 'y', sw.position.y + 0.03, 80, true); };
      for (let i = 0; i < 4; i++) { box(root, 0.045, 0.12, 0.04, P.white, 0.25 + i * 0.05, -0.33, 0.03); const t = box(root, 0.02, 0.035, 0.03, P.black, 0.25 + i * 0.05, -0.31, 0.06); t.userData.tap = () => fx.sound('tock'); }
      return { fit: 1.25, y: 0 };
    },
    // The glass case: a white plinth with a gold trim, a little drawer and its
    // lock, glass on gold posts, a spotlight on its arm; the velvet cushion,
    // empty (a spot of light) or with the golden BORI on it.
    case(root, s, fx) {
      const { c } = get();
      box(root, 0.8, 0.7, 0.8, P.white, 0, -0.45, 0);
      metal(box(root, 0.86, 0.05, 0.86, P.gold, 0, -0.78, 0), P.gold);
      metal(box(root, 0.86, 0.04, 0.86, P.gold, 0, -0.08, 0), P.gold);
      box(root, 0.5, 0.004, 0.004, P.grey, 0, -0.56, 0.401);
      metal(cyl(root, 0.018, 0.01, P.gold, 0, -0.6, 0.402, 'z', 12), P.gold);
      box(root, 0.004, 0.014, 0.004, P.black, 0, -0.6, 0.408);
      glassBox(root, 0.76, 0.7, 0.76, 0, 0.29, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) metal(box(root, 0.02, 0.7, 0.02, P.gold, sx * 0.38, 0.29, sz * 0.38), P.gold);
      for (const sz of [-1, 1]) { metal(box(root, 0.78, 0.02, 0.02, P.gold, 0, 0.64, sz * 0.38), P.gold); metal(box(root, 0.02, 0.02, 0.78, P.gold, sz * 0.38, 0.64, 0), P.gold); }
      // The spotlight above, on its arm from the back.
      metal(box(root, 0.02, 0.3, 0.02, P.black, 0, 0.8, -0.38), P.black);
      metal(box(root, 0.02, 0.02, 0.3, P.black, 0, 0.94, -0.24), P.black);
      const spot = group(root, 0, 0.9, -0.08);
      spot.rotation.x = 0.5;
      metal(cyl(spot, 0.04, 0.1, P.black, 0, 0, 0, 'y', 14, 0.06), P.black);
      cyl(spot, 0.05, 0.004, '#fff6d8', 0, -0.052, 0, 'y', 14).material = mat('#fff6d8', true);
      cyl(root, 0.18, 0.04, '#a8324f', 0, -0.04, 0, 'y', 24);
      metal(cyl(root, 0.185, 0.01, P.gold, 0, -0.065, 0, 'y', 24), P.gold);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; ball(root, 0.016, P.gold, Math.sin(a) * 0.17, -0.02, Math.cos(a) * 0.17, 1, { shiny: true }); }
      label(root, fx, 'LIMITED', 0.36, 0.08, 0, -0.3, 0.402, P.pink, P.white);
      label(root, fx, 'BORI', 0.22, 0.06, 0, -0.42, 0.402, P.white, P.goldDark);
      // A spot of light on the cushion (the figure goes there).
      cyl(root, 0.1, 0.002, '#fff6d8', 0, -0.018, 0, 'y', 20);
      if (c.placed || has(8)) {
        const f = puppy(root, P.gold, 0, -0.02, 0, 2.2, { shiny: true, muzzle: '#f7dc7a', inner: '#e0a23a', collar: '#a8324f', tag: P.chrome });
        tapAll(f, () => { fx.sound('reveal'); fx.tween(f.rotation, 'y', f.rotation.y + Math.PI * 2, 500); });
      } else box(root, 0.1, 0.002, 0.1, P.white, 0, -0.012, 0).userData.tap = () => fx.sound('bump');
      return { fit: 1.1, y: 0 };
    },
    // The shutter: ribbed slats in their housing with its end caps, the guide
    // rails, the bottom bar with its handle and floor lock, a key switch on
    // the side; pushed up by hand once BORI is in the case.
    shutter(root, s, fx) {
      metal(box(root, 1.86, 0.26, 0.32, P.steelDark, 0, 0.93, 0), P.steelDark, 30);
      for (const sx of [-1, 1]) { metal(cyl(root, 0.16, 0.04, P.steel, sx * 0.93, 0.93, 0, 'x', 20), P.steel); screw(root, sx * 0.952, 0.93, 0, 'x'); }
      for (const sx of [-1, 1]) { metal(box(root, 0.07, 1.8, 0.11, P.steelDark, sx * 0.9, 0, 0), P.steelDark, 30); box(root, 0.02, 1.8, 0.04, P.black, sx * 0.87, 0, 0); }
      const ks = group(root, 1.02, 0.0, 0.05);
      metal(box(ks, 0.1, 0.16, 0.04, P.steel, 0, 0, 0), P.steel);
      metal(cyl(ks, 0.02, 0.01, P.brass, 0, 0.02, 0.024, 'z', 12), P.brass);
      box(ks, 0.03, 0.03, 0.006, P.green, 0, -0.045, 0.022, { glow: true });
      // Behind it: the street in the morning, and the queue.
      box(root, 1.74, 1.74, 0.01, '#bfe3f2', 0, 0, -0.08, { glow: true });
      for (let i = 0; i < 6; i++) { cyl(root, 0.06, 0.4, ['#ff9ec4', '#8cc8ff', '#7fdcc0', '#ffd966'][i % 4], -0.6 + i * 0.24, -0.6, -0.06); ball(root, 0.05, P.skin, -0.6 + i * 0.24, -0.35, -0.06); }
      const slats = group(root, 0, 0, 0);
      for (let i = 0; i < 14; i++) {
        const y = 0.8 - i * 0.123;
        metal(box(slats, 1.74, 0.115, 0.03, i % 2 ? '#a6acb3' : '#b9bfc5', 0, y, 0), '#b0b6bc', 40);
        box(slats, 1.74, 0.012, 0.036, '#8a9097', 0, y + 0.05, 0);
        for (let j = 0; j < 9; j++) box(slats, 0.03, 0.006, 0.034, '#7a8087', -0.8 + j * 0.2, y - 0.02, 0);
      }
      metal(box(slats, 1.76, 0.07, 0.06, P.steelDark, 0, -0.85, 0.01), P.steelDark);
      metal(pull(slats, 0, -0.85, 0.035, 0.3), P.chrome);
      for (const sx of [-1, 1]) { metal(box(slats, 0.06, 0.05, 0.03, P.brass, sx * 0.6, -0.87, 0.04), P.brass); box(slats, 0.012, 0.02, 0.004, P.black, sx * 0.6, -0.87, 0.056); }
      const set = (k) => { slats.position.y = k * 1.7; slats.scale.y = 1 - k * 0.9; };
      set(s.open ? 1 : 0);
      if (s.act && !s.open) fx.pull(slats, set, false);
      else tapAll(slats, () => { fx.sound('bump'); fx.tween(slats.position, 'y', 0.03, 70, true); });
      return { fit: 1.45, y: 0 };
    },
    // The doors to B and to C: a number lock of three wheels on the handle.
    door1: (root, s, fx) => door(root, s, fx, P.cream, 'PACKING ROOM', false),
    door2: (root, s, fx) => door(root, s, fx, P.steel, 'STOCK · STAFF ONLY', true),
  };
}
// A door in its frame: two raised panels (or, the stock room's, a plain steel
// leaf with rivets and a kick plate), three hinges, a lever handle on its
// rose, a sign plate, and the number lock's wheels on the handle plate.
function door(root, s, fx, color, sign, steel) {
  box(root, 1.1, 1.9, 0.08, P.white, 0, 0, -0.06);
  box(root, 1.16, 0.06, 0.1, P.white, 0, 0.95, -0.05);
  const leaf = group(root, -0.48, 0, 0);
  const lm = box(leaf, 0.96, 1.82, 0.05, color, 0.48, 0, 0);
  if (steel) metal(lm, color, 40);
  for (let i = 0; i < 3; i++) { metal(box(root, 0.03, 0.1, 0.03, P.chrome, -0.5, 0.65 - i * 0.65, 0.01), P.chrome); metal(cyl(root, 0.012, 0.12, P.chrome, -0.5, 0.65 - i * 0.65, 0.026, 'y', 8), P.chrome); }
  if (!steel) for (const [y, h] of [[0.38, 0.78], [-0.48, 0.7]]) {
    box(leaf, 0.7, h, 0.012, '#f6e7ea', 0.48, y, 0.03);
    for (const sy of [-1, 1]) box(leaf, 0.72, 0.016, 0.02, '#ead7dc', 0.48, y + sy * h / 2, 0.033);
    for (const sx of [-1, 1]) box(leaf, 0.016, h, 0.02, '#ead7dc', 0.48 + sx * 0.35, y, 0.033);
  } else {
    for (const y of [0.86, -0.86]) for (let i = 0; i < 8; i++) metal(ball(leaf, 0.008, P.chrome, 0.08 + i * 0.115, y, 0.027), P.chrome);
    metal(box(leaf, 0.94, 0.22, 0.008, '#b7bcc2', 0.48, -0.78, 0.03), '#b7bcc2', 90);
  }
  box(leaf, 0.46, 0.1, 0.008, P.pink, 0.48, 0.62, 0.033);
  label(leaf, fx, sign, 0.42, 0.06, 0.48, 0.62, 0.038, P.pink, P.white, { size: 60 });
  metal(box(leaf, 0.07, 0.3, 0.012, P.chrome, 0.86, -0.08, 0.03), P.chrome);
  metal(cyl(leaf, 0.03, 0.03, P.chrome, 0.86, 0, 0.045, 'z', 16), P.chrome);
  metal(box(leaf, 0.16, 0.025, 0.025, P.chrome, 0.8, 0, 0.07), P.chrome);
  metal(cyl(leaf, 0.008, 0.02, P.chrome, 0.86, 0, 0.06, 'z', 8), P.chrome);
  box(leaf, 0.012, 0.03, 0.004, P.black, 0.86, -0.2, 0.038);
  wheels(leaf, 3, 0.86 - 0.12, -0.2, 0.05, s, fx);
  if (s.open) leaf.rotation.y = -1.2;
  leaf.traverse((m) => { if (!m.userData.wheel) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(leaf.rotation, 'y', -0.04, 70, true); }; });
  return { fit: 1.45, y: 0 };
}
