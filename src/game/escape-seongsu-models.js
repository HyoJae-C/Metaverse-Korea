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
};
const ball = (g, r, color, x, y, z, sy = 1) => {
  const m = new THREE.Mesh(geo(`s${r}`, () => new THREE.SphereGeometry(r, 18, 14)), mat(color));
  m.position.set(x, y, z);
  m.scale.y = sy;
  g.add(m);
  return m;
};
const glassMat = new THREE.MeshLambertMaterial({ color: P.glass, transparent: true, opacity: 0.35, depthWrite: false });
const glassBox = (g, w, h, d, x, y, z) => {
  const m = new THREE.Mesh(geo(`gb${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), glassMat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
// A plush puppy (BORI's shape): body, head, ears, nose. scale ~0.2 m tall.
function puppy(g, color, x, y, z, k = 1) {
  const p = group(g, x, y, z);
  ball(p, 0.07 * k, color, 0, 0.06 * k, 0, 0.9);
  ball(p, 0.06 * k, color, 0, 0.16 * k, 0.02 * k);
  for (const sx of [-1, 1]) ball(p, 0.025 * k, color, sx * 0.05 * k, 0.21 * k, 0, 1.6);
  ball(p, 0.012 * k, P.black, 0, 0.16 * k, 0.078 * k);
  for (const sx of [-1, 1]) ball(p, 0.008 * k, P.black, sx * 0.022 * k, 0.185 * k, 0.068 * k);
  return p;
}
// A flat sign with text on it (a letter on the switchboard, BORI on the case).
function label(g, fx, text, w, h, x, y, z, bg, fg, o = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(128 * w / h); c.height = 128;
  const q = c.getContext('2d');
  q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height);
  q.fillStyle = fg; q.font = '900 84px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle';
  q.fillText(text, c.width / 2, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshBasicMaterial({ map: tex });
  fx.trash.push(tex, m);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  fx.trash.push(mesh.geometry);
  mesh.position.set(x, y, z);
  if (o.ry) mesh.rotation.y = o.ry;
  g.add(mesh);
  return mesh;
}
const hop = (fx, obj) => () => { fx.sound('tap'); fx.tween(obj.position, 'y', obj.position.y + 0.06, 90, true); };

// get() → { c: the clue I see, d: the team's done bits, n }.
export function makeModels(get) {
  const has = (k) => ((get().d >> k) & 1) === 1;
  return {
    // The shelf: three tiers; the plushies go on the middle one.
    shelf(root, s, fx) {
      const { c } = get();
      box(root, 1.5, 1.4, 0.06, P.white, 0, 0, -0.27);
      for (const sx of [-1, 1]) box(root, 0.05, 1.4, 0.56, P.white, sx * 0.75, 0, 0);
      for (const y of [-0.66, -0.2, 0.26, 0.68]) box(root, 1.5, 0.04, 0.56, P.wood, 0, y, 0);
      // Up top: boxed goods in the brand's colours.
      for (let i = 0; i < 6; i++) box(root, 0.18, 0.2, 0.2, [P.pink, P.mint, '#8cc8ff'][i % 3], -0.55 + i * 0.22, 0.38, -0.05);
      // The middle tier: four plushies in the planogram's order (once done), else four empty spots.
      const shelfCols = has(0) ? c.shelf || [] : [];
      for (let i = 0; i < 4; i++) {
        const x = -0.5 + i * 0.33;
        box(root, 0.24, 0.005, 0.24, shelfCols[i] ? P.cream : P.felt, x, -0.175, 0.04);
        if (shelfCols[i]) { const pp = puppy(root, COLOR_HEX[shelfCols[i]], x, -0.18, 0.04, 1.3); pp.traverse((m) => { m.userData.tap = hop(fx, pp); }); }
        else { const tag = box(root, 0.08, 0.05, 0.005, P.white, x, -0.15, 0.27); tag.userData.tap = () => fx.sound('bump'); }
      }
      // The bottom: shopping bags and boxes.
      for (let i = 0; i < 3; i++) { box(root, 0.3, 0.28, 0.12, [P.pink, P.cream, P.mint][i], -0.45 + i * 0.45, -0.5, 0.05); for (const sx of [-1, 1]) box(root, 0.01, 0.1, 0.01, P.black, -0.45 + i * 0.45 + sx * 0.07, -0.32, 0.05); }
      label(root, fx, 'BORI', 0.5, 0.14, 0, 0.78, 0.29, P.pink, P.white);
      // A price strip along each tier.
      for (const y of [-0.21, 0.25]) box(root, 1.44, 0.04, 0.01, P.pink, 0, y - 0.03, 0.285);
      return { fit: 1.35, y: 0 };
    },
    // The register: screen, keys, the drawer (out once the key is used: the receipt in it).
    register(root, s, fx) {
      const { c } = get();
      box(root, 1.5, 0.06, 0.8, P.white, 0, -0.32, 0);
      box(root, 1.4, 0.5, 0.7, P.pink, 0, -0.6, 0);
      cyl(root, 0.13, 0.01, P.cream, 0, -0.6, 0.355, 'z', 20);
      for (const sx of [-1, 1]) cyl(root, 0.05, 0.01, P.cream, sx * 0.1, -0.5, 0.355, 'z', 12);
      cyl(root, 0.02, 0.012, P.black, 0, -0.61, 0.36, 'z', 10);
      box(root, 0.16, 0.12, 0.2, P.white, 0.52, -0.23, -0.05); box(root, 0.1, 0.08, 0.003, P.white, 0.52, -0.15, 0.06, { rx: -0.5 });
      for (let i = 0; i < 3; i++) box(root, 0.24, 0.03, 0.18, [P.pink, P.white, P.mint][i], -0.55, -0.27 + i * 0.032, 0.05);
      cyl(root, 0.035, 0.09, P.mint, -0.55, -0.2, -0.22);
      const body = group(root, 0, -0.29, 0);
      box(body, 0.7, 0.22, 0.5, P.black, 0, 0.11, 0);
      box(body, 0.66, 0.06, 0.3, '#2b2a30', 0, 0.24, 0.06, { rx: 0.35 });
      // The screen on its arm.
      cyl(body, 0.02, 0.3, P.steel, 0, 0.36, -0.18);
      box(body, 0.42, 0.26, 0.03, P.black, 0, 0.56, -0.16, { rx: -0.2 });
      box(body, 0.38, 0.22, 0.005, c.register ? P.screen : '#2c4a55', 0, 0.56, -0.143, { rx: -0.2, glow: true });
      // The keys: tap one, it goes down.
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) {
        const k = box(body, 0.09, 0.03, 0.06, i === 3 ? P.pink : P.grey, -0.17 + i * 0.11, 0.27 + r * 0.025, 0.14 - r * 0.07, { rx: 0.35 });
        k.userData.tap = () => { fx.sound('tock'); fx.tween(k.position, 'y', k.position.y - 0.012, 70, true); };
      }
      // The key slot, and the drawer.
      cyl(body, 0.02, 0.02, P.gold, 0.28, 0.17, 0.25, 'z', 10);
      const drawer = group(body, 0, 0.02, 0.25);
      box(drawer, 0.66, 0.08, 0.02, '#2b2a30', 0, 0, 0);
      box(drawer, 0.6, 0.06, 0.4, P.grey, 0, 0, -0.2);
      for (let i = 0; i < 4; i++) box(drawer, 0.12, 0.02, 0.3, i % 2 ? '#bfe3c9' : '#e8d9a8', -0.21 + i * 0.14, 0.02, -0.2);
      if (c.register) { drawer.position.z = 0.55; box(drawer, 0.16, 0.003, 0.3, P.white, 0.05, 0.05, -0.15, { ry: 0.2 }); }
      drawer.traverse((m) => { m.userData.tap = () => { fx.sound(c.register ? 'pop' : 'bump'); if (!c.register) fx.tween(drawer.position, 'z', 0.29, 70, true); }; });
      return { fit: 1.25, y: -0.15 };
    },
    // The photo booth, as it stands in the shop: pink walls with white trim, its
    // sign; inside the camera with its screen and ring light (tap: the flash),
    // the dark starry backdrop opposite, a stool, the props basket; the curtain
    // gathered at the way in.
    booth(root, s, fx) {
      box(root, 1.3, 1.6, 0.06, P.pink, 0, 0, -0.6);
      for (const sx of [-1, 1]) { box(root, 0.06, 1.6, 1.2, P.pink, sx * 0.65, 0, 0); box(root, 0.08, 1.6, 0.07, P.white, sx * 0.65, 0, 0.6); box(root, 0.08, 0.05, 1.22, P.white, sx * 0.65, -0.78, 0); }
      box(root, 1.36, 0.06, 1.26, P.pink, 0, 0.82, 0);
      box(root, 1.36, 0.24, 0.06, P.white, 0, 0.97, 0.62);
      label(root, fx, 'BORI 4-CUT', 1.1, 0.18, 0, 0.97, 0.655, P.white, P.pinkDark);
      // The camera wall (west): screen, ring light, lens, the pay panel.
      box(root, 0.16, 0.75, 0.7, P.white, -0.54, 0.0, -0.1);
      box(root, 0.005, 0.26, 0.4, P.screen, -0.458, 0.05, -0.1, { glow: true });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; box(root, 0.02, 0.035, 0.035, '#fff3c4', -0.45, 0.42 + Math.sin(a) * 0.15, -0.1 + Math.cos(a) * 0.15, { glow: true }); }
      const lens = cyl(root, 0.05, 0.04, P.black, -0.45, 0.42, -0.1, 'x', 18);
      cyl(root, 0.03, 0.045, '#6aa9d8', -0.445, 0.42, -0.1, 'x', 18);
      box(root, 0.01, 0.2, 0.14, '#2b2430', -0.458, -0.05, 0.2);
      const flash = box(root, 0.03, 0.05, 0.32, P.white, -0.44, 0.62, -0.1, { glow: true });
      for (const m of [flash, lens]) m.userData.tap = () => { fx.sound('reveal'); fx.tween(flash.scale, 'y', 3, 90, true); };
      // The dark backdrop opposite (east), with stars; the curtain at the front, gathered east.
      box(root, 0.02, 1.4, 1.1, '#3a2e45', 0.61, 0.05, -0.02);
      for (let i = 0; i < 6; i++) box(root, 0.005, 0.04, 0.04, '#ffd966', 0.598, 0.2 + (i % 2) * 0.3, -0.45 + i * 0.17, { rx: Math.PI / 4 });
      box(root, 1.2, 0.02, 0.02, P.steel, 0, 0.7, 0.58);
      for (let i = 0; i < 6; i++) cyl(root, 0.035, 1.35, i % 2 ? '#b9a0ff' : '#cdbdff', 0.56 - i * 0.06, 0.0, 0.58, 'y', 10);
      // A stool, the props basket: glasses, a crown, a bone.
      cyl(root, 0.14, 0.04, P.mint, 0.1, -0.38, 0, 'y', 18);
      cyl(root, 0.025, 0.38, P.steel, 0.1, -0.59, 0);
      cyl(root, 0.12, 0.015, P.steel, 0.1, -0.78, 0, 'y', 16);
      box(root, 0.26, 0.11, 0.18, P.kraft, -0.3, -0.72, -0.42);
      box(root, 0.12, 0.035, 0.02, P.black, -0.32, -0.65, -0.42);
      box(root, 0.08, 0.05, 0.05, P.gold, -0.24, -0.645, -0.38);
      if (has(3)) for (let i = 0; i < 4; i++) box(root, 0.06, 0.08, 0.003, i === 3 ? P.mint : P.white, -0.15 + i * 0.09, 0.3, -0.565); // (the strip, pinned up)
      return { fit: 2.0, y: 0 };
    },
    // The gacha: the dome of capsules, the coin slot, the handle (tap: it turns).
    gacha(root, s, fx) {
      box(root, 0.7, 0.7, 0.6, P.pink, 0, -0.35, 0);
      box(root, 0.72, 0.06, 0.62, P.white, 0, 0.02, 0);
      glassBox(root, 0.6, 0.6, 0.5, 0, 0.35, 0);
      box(root, 0.64, 0.04, 0.54, P.white, 0, 0.67, 0);
      const caps = ['#ff9ec4', '#7fdcc0', '#ffd966', '#8cc8ff', '#b9a0ff', '#e8505b'];
      for (let i = 0; i < 18; i++) {
        const layer = i < 9 ? 0 : i < 15 ? 1 : 2, j = layer === 0 ? i : layer === 1 ? i - 9 : i - 15; // (a heap: nine at the bottom, six, then three)
        const per = [3, 3, 3][layer], cx = (j % per - 1) * 0.15 + (layer === 1 ? 0.07 : 0), cz = (((j / per) | 0) - 1) * 0.13 + (layer ? 0.06 : 0), cy = 0.1 + layer * 0.085;
        const cap = group(root, cx, cy, cz);
        ball(cap, 0.045, caps[i % caps.length], 0, 0.012, 0, 0.6);
        ball(cap, 0.045, P.white, 0, -0.012, 0, 0.6);
        cap.traverse((m) => { m.userData.tap = () => fx.sound('tock'); });
      }
      // Coin slot, handle, the flap below with a capsule once the coins went in.
      box(root, 0.12, 0.14, 0.02, P.steelDark, -0.16, -0.18, 0.305);
      box(root, 0.02, 0.08, 0.01, P.black, -0.16, -0.17, 0.316);
      const knob = group(root, 0.14, -0.18, 0.31);
      cyl(knob, 0.1, 0.04, P.white, 0, 0, 0, 'z', 20);
      box(knob, 0.18, 0.035, 0.04, P.pinkDark, 0, 0, 0.03);
      knob.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(knob.rotation, 'z', knob.rotation.z - Math.PI / 2, 160); }; });
      box(root, 0.2, 0.14, 0.04, P.black, 0, -0.5, 0.29);
      if (has(4)) { ball(root, 0.05, '#b9a0ff', 0, -0.49, 0.33, 0.6); ball(root, 0.05, P.white, 0, -0.51, 0.33, 0.6); }
      label(root, fx, 'BORI GACHA', 0.5, 0.1, 0, -0.04, 0.302, P.white, P.pinkDark);
      return { fit: 1.2, y: 0.05 };
    },
    // The stock shelf: three rows of four boxes, each with its tape, mark and dots.
    stock(root, s, fx) {
      const { c } = get();
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(root, 0.04, 1.6, 0.04, P.steelDark, sx * 1.0, 0, sz * 0.25);
      for (const y of [-0.75, -0.25, 0.25, 0.75]) box(root, 2.04, 0.03, 0.54, P.steel, 0, y, 0);
      const boxes = c.boxes || [];
      const markColor = { heart: P.red, bone: P.white, paw: '#8a5a3c' };
      boxes.forEach(([tape, mark, dots], i) => {
        const row = (i / 4) | 0, col = i % 4, x = -0.72 + col * 0.48, y = 0.5 - row * 0.5;
        const b = group(root, x, y - 0.06, 0);
        const opened = has(6) && c.box === i;
        box(b, 0.42, 0.34, 0.42, (c.tried || []).includes(i) ? P.kraftDark : P.kraft, 0, 0, 0);
        if (!opened) box(b, 0.06, 0.006, 0.43, TAPE_HEX[tape], 0, 0.172, 0);
        box(b, 0.06, 0.2, 0.004, TAPE_HEX[tape], 0, 0.07, 0.212);
        // The mark (a heart, a bone, a paw) and its dots, on the front.
        if (mark === 'bone') { box(b, 0.1, 0.025, 0.004, markColor.bone, -0.12, 0.02, 0.213); for (const sx of [-1, 1]) for (const sy of [-1, 1]) cyl(b, 0.014, 0.004, markColor.bone, -0.12 + sx * 0.05, 0.02 + sy * 0.012, 0.213, 'z', 8); }
        else if (mark === 'heart') { for (const sx of [-1, 1]) cyl(b, 0.022, 0.004, markColor.heart, -0.12 + sx * 0.018, 0.03, 0.213, 'z', 12); box(b, 0.04, 0.04, 0.004, markColor.heart, -0.12, 0.012, 0.213, { rz: Math.PI / 4 }); }
        else { cyl(b, 0.025, 0.004, markColor.paw, -0.12, 0.0, 0.213, 'z', 12); for (let t = 0; t < 3; t++) cyl(b, 0.01, 0.004, markColor.paw, -0.145 + t * 0.025, 0.04, 0.213, 'z', 8); }
        for (let t = 0; t < dots; t++) cyl(b, 0.012, 0.004, P.black, 0.1 + t * 0.03, -0.1, 0.213, 'z', 8);
        if (opened) { box(b, 0.42, 0.01, 0.2, P.kraft, 0, 0.24, -0.25, { rx: -1.1 }); box(b, 0.42, 0.01, 0.2, P.kraft, 0, 0.24, 0.25, { rx: 1.1 }); }
        b.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(b.position, 'z', 0.05, 80, true); }; });
      });
      return { fit: 1.7, y: 0 };
    },
    // The switchboard: four sockets under B, O, R, I; the plugs in once wired; a lamp.
    panel(root, s, fx) {
      const { c } = get();
      box(root, 1.0, 1.2, 0.2, P.grey, 0, 0, -0.1);
      box(root, 0.92, 1.12, 0.02, '#e9ecef', 0, 0, 0.01);
      box(root, 0.3, 0.06, 0.01, P.black, 0, 0.48, 0.025);
      box(root, 0.08, 0.08, 0.02, c.wired || has(7) ? P.green : P.red, 0.36, 0.48, 0.03, { glow: true });
      const known = c.wiring || [];
      LETTERS.forEach((l, i) => {
        const x = -0.33 + i * 0.22;
        label(root, fx, l, 0.14, 0.12, x, 0.28, 0.022, P.black, '#ffe066');
        cyl(root, 0.06, 0.03, '#3a3d42', x, 0.05, 0.03, 'z', 16);
        if (c.wired || has(7)) {
          const plug = known[i] ? PLUG_HEX[known[i]] : '#888';
          box(root, 0.08, 0.14, 0.08, plug, x, 0.05, 0.09);
          cyl(root, 0.015, 0.5, plug, x, -0.25, 0.12);
        }
        const sock = root.children[root.children.length - 1];
        sock.userData.tap = () => fx.sound('tock');
      });
      // The main breaker.
      box(root, 0.5, 0.16, 0.04, '#3a3d42', 0, -0.36, 0.03);
      const sw = box(root, 0.08, 0.12, 0.06, has(7) ? P.green : P.black, 0, has(7) ? -0.32 : -0.4, 0.07);
      sw.userData.tap = () => fx.sound('tock');
      for (let i = 0; i < 5; i++) box(root, 0.6, 0.012, 0.01, P.steel, 0, -0.5 + i * 0.012, 0.025);
      return { fit: 1.25, y: 0 };
    },
    // The glass case: an empty stand with a spotlight, or the golden BORI.
    case(root, s, fx) {
      const { c } = get();
      box(root, 0.8, 0.7, 0.8, P.white, 0, -0.45, 0);
      box(root, 0.86, 0.05, 0.86, P.gold, 0, -0.78, 0);
      box(root, 0.86, 0.04, 0.86, P.gold, 0, -0.08, 0);
      glassBox(root, 0.76, 0.7, 0.76, 0, 0.29, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(root, 0.02, 0.7, 0.02, P.gold, sx * 0.38, 0.29, sz * 0.38);
      for (const sz of [-1, 1]) { box(root, 0.78, 0.02, 0.02, P.gold, 0, 0.64, sz * 0.38); box(root, 0.02, 0.02, 0.78, P.gold, sz * 0.38, 0.64, 0); }
      cyl(root, 0.18, 0.04, P.felt, 0, -0.04, 0, 'y', 24);
      cyl(root, 0.185, 0.01, P.pinkDark, 0, -0.065, 0, 'y', 24);
      label(root, fx, 'LIMITED', 0.36, 0.08, 0, -0.3, 0.402, P.pink, P.white);
      label(root, fx, 'BORI', 0.22, 0.06, 0, -0.42, 0.402, P.white, P.goldDark);
      // A spot of light on the cushion (the figure goes there).
      cyl(root, 0.1, 0.002, '#fff6d8', 0, -0.018, 0, 'y', 20);
      if (c.placed || has(8)) {
        const f = puppy(root, P.gold, 0, -0.02, 0, 2.2);
        ball(f, 0.03, P.goldDark, 0, 0.13, 0.17); // (a bow tie)
        f.traverse((m) => { m.userData.tap = () => { fx.sound('reveal'); fx.tween(f.rotation, 'y', f.rotation.y + Math.PI * 2, 500); }; });
      } else box(root, 0.1, 0.002, 0.1, P.white, 0, -0.012, 0).userData.tap = () => fx.sound('bump');
      return { fit: 1.1, y: 0 };
    },
    // The shutter: slats in their housing; pushed up by hand once BORI is in the case.
    shutter(root, s, fx) {
      box(root, 1.8, 0.24, 0.3, P.steelDark, 0, 0.92, 0);
      for (const sx of [-1, 1]) box(root, 0.06, 1.8, 0.1, P.steelDark, sx * 0.9, 0, 0);
      // Behind it: the street in the morning.
      box(root, 1.74, 1.74, 0.01, '#bfe3f2', 0, 0, -0.08, { glow: true });
      for (let i = 0; i < 6; i++) { cyl(root, 0.06, 0.4, ['#ff9ec4', '#8cc8ff', '#7fdcc0', '#ffd966'][i % 4], -0.6 + i * 0.24, -0.6, -0.06); ball(root, 0.05, '#f1c9a5', -0.6 + i * 0.24, -0.35, -0.06); }
      const slats = group(root, 0, 0, 0);
      for (let i = 0; i < 14; i++) box(slats, 1.74, 0.115, 0.03, i % 2 ? '#a6acb3' : '#b9bfc5', 0, 0.8 - i * 0.123, 0);
      box(slats, 0.3, 0.04, 0.05, P.black, 0, -0.84, 0.03);
      const set = (k) => { slats.position.y = k * 1.7; slats.scale.y = 1 - k * 0.9; };
      set(s.open ? 1 : 0);
      if (s.act && !s.open) fx.pull(slats, set, false);
      else slats.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(slats.position, 'y', 0.03, 70, true); }; });
      return { fit: 1.45, y: 0 };
    },
    // The doors to B and to C: a number lock of three wheels on the handle.
    door1: (root, s, fx) => door(root, s, fx, P.cream),
    door2: (root, s, fx) => door(root, s, fx, P.steel),
  };
}
function door(root, s, fx, color) {
  box(root, 1.1, 1.9, 0.08, P.white, 0, 0, -0.06);
  const leaf = group(root, -0.48, 0, 0);
  box(leaf, 0.96, 1.82, 0.05, color, 0.48, 0, 0);
  box(leaf, 0.5, 0.12, 0.01, P.pink, 0.48, 0.6, 0.03); // (the sign)
  cyl(leaf, 0.03, 0.16, P.steel, 0.86, 0, 0.06, 'x', 10);
  box(leaf, 0.06, 0.26, 0.03, P.steelDark, 0.86, -0.1, 0.035);
  wheels(leaf, 3, 0.86 - 0.12, -0.2, 0.05, s, fx);
  if (s.open) leaf.rotation.y = -1.2;
  leaf.traverse((m) => { if (!m.userData.wheel) m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); if (!s.open) fx.tween(leaf.rotation, 'y', -0.04, 70, true); }; });
  return { fit: 1.45, y: 0 };
}
