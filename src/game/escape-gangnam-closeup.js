// The Gangnam gallery's close-ups (Yozi 2026-12-11: "the new rooms have less
// detail"): the puzzle things drawn alone and large in the close-up view, in
// many more pieces than in the room, like the Euljiro room's (game/
// escape-closeup.js, whose boxes, cylinders and number wheels these use).
// Number locks are turned on the thing's own wheels (the desk's drawer, the
// easel's paint box, the paddle terminal, the safe); the rack's handles, the
// crate and the gavel are moved by hand (one drag anywhere on the picture).
// Yozi 2026-12-14 (the detail rule, after the secret study's furniture): a
// thing has the parts a real one has (hinges, screws, vents, feet), the parts
// that move do move when tapped, and wood, steel, brass, glass and paper read
// apart. What the wheels, the pulls and `live` do is as before.
// Each: (root, s, fx) → { fit, y }; s: { open, lock, act }.
import { BoxGeometry, DoubleSide, LatheGeometry, Mesh, MeshLambertMaterial, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { C, mat, geo, box, cyl, group, wheels, sign } from './escape-closeup.js';

const G = {
  walnut: '#5a3a24', walnutDark: '#3b2616', oak: '#a8794a', white: '#f4f2ee', white2: '#e4e0d8', gold: '#d8b25a', goldDark: '#a8873e',
  wine: '#6b2732', night: '#1d2a44', moon: '#f3e7b5', grey: '#8d8f94', dark: '#26252a', screen: '#1c3b4a', glow: '#79e0ff', pine: '#c9a46c',
};
const sphere = (g, r, color, x, y, z, seg = 14) => {
  const m = new Mesh(geo(`s${r},${seg}`, () => new SphereGeometry(r, seg, Math.max(6, seg - 4))), mat(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new Mesh(geo(`gt${r},${t},${o.arc || 0}`, () => new TorusGeometry(r, t, 8, 28, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0);
  g.add(m);
  return m;
};
// A turned shape (a leg, a bin, a shade): its outline spun round.
const sidedMats = new Map();
const sided = (color) => { if (!sidedMats.has(color)) sidedMats.set(color, new MeshLambertMaterial({ color, side: DoubleSide })); return sidedMats.get(color); };
const turned = (g, key, pts, color, x, y, z, o = {}) => {
  const m = new Mesh(geo(`gl${key}`, () => new LatheGeometry(pts.map(([r, h]) => new Vector2(r, h)), 18)), o.side ? sided(color) : mat(color));
  m.position.set(x, y, z);
  m.rotation.set(o.rx || 0, 0, o.rz || 0);
  g.add(m);
  return m;
};
const glassMat = new MeshLambertMaterial({ color: '#d7ecf2', transparent: true, opacity: 0.22, depthWrite: false });
const pane = (g, w, h, d, x, y, z) => { const b = new Mesh(geo(`gb${w},${h},${d}`, () => new BoxGeometry(w, h, d)), glassMat); b.position.set(x, y, z); g.add(b); return b; };
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
const screw = (g, x, y, z, r = 0.014) => cyl(g, r, 0.008, C.chrome, x, y, z, 'z', 8);
const press = (fx, part, axis = 'z', by = -0.012, snd = 'tock') => { const base = part.position[axis]; tapAll(part, () => { fx.sound(snd); part.position[axis] = base; fx.tween(part.position, axis, base + by, 70, true); }); };
// A small framed painting: the night scene of 「달밤의 새」 (no clue in it).
function painting(g, w, h, x, y, z, ry = 0) {
  const p = group(g, x, y, z);
  p.rotation.y = ry;
  box(p, w + 0.08, h + 0.08, 0.04, G.gold, 0, 0, 0);
  box(p, w, h, 0.045, G.night, 0, 0, 0.003);
  box(p, w, h * 0.22, 0.05, '#2f3b2a', 0, -h * 0.39, 0.004);
  cyl(p, w * 0.08, 0.05, G.moon, w * 0.3, h * 0.25, 0.006, 'z', 16);
  box(p, w * 0.22, h * 0.16, 0.052, '#5b2f2a', -w * 0.1, -h * 0.22, 0.006);
  return p;
}
// What the panels already show, so the model agrees with them (set by the
// room's closeup() before each draw): the colours of the frames, the badges'
// lanyards (null: a teammate's), the canvas' squares, the mirror floor.
export const live = { frames: null, badges: null, squares: null, board: null, update: null };
const COLOR = { red: '#d8452f', blue: '#2f6fd6', green: '#2f8f4b', yellow: '#e3b341', purple: '#7b3fe4', orange: '#e07a1f', black: '#222', white: '#ffffff' };
const PALETTE = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#8e44ad', '#7f5539', '#2c2c2c']; // (as the colour chart)
const shake = (fx, obj) => { fx.sound('bump'); fx.tween(obj.position, 'x', obj.position.x + 0.03, 60, true); };

export const MODELS = {
  // The curator's desk: walnut, a green leather top, a brass lamp, catalogs,
  // a pen tray, the four little paintings' sticky-note pad, the locked drawer.
  desk(root, s, fx) {
    box(root, 2.2, 0.07, 1.05, G.walnut, 0, 0, 0);
    box(root, 1.5, 0.008, 0.62, C.felt, -0.15, 0.04, 0.05);
    box(root, 2.1, 0.34, 0.95, G.walnutDark, 0, -0.2, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { turned(root, 'dleg', [[0.05, 0], [0.05, -0.06], [0.03, -0.1], [0.045, -0.16], [0.04, -0.3], [0.024, -0.56], [0.034, -0.6], [0.026, -0.63]], G.walnutDark, sx * 1.0, -0.36, sz * 0.42); cyl(root, 0.03, 0.02, G.gold, sx * 1.0, -1.0, sz * 0.42, 'y', 10); }
    box(root, 2.24, 0.02, 1.09, G.walnutDark, 0, -0.04, 0); // the top's moulding
    for (const [w, d, x, z] of [[1.5, 0.012, -0.15, 0.36], [1.5, 0.012, -0.15, -0.26], [0.012, 0.62, -0.9, 0.05], [0.012, 0.62, 0.6, 0.05]]) box(root, w, 0.01, d, G.gold, x, 0.042, z); // the leather's tooled line
    for (const dy of [-0.12, -0.28]) { const dr = group(root, -0.55, dy, 0.48); box(dr, 0.8, 0.13, 0.02, G.walnut, 0, 0, 0); for (const hx of [-0.2, 0.2]) { ring(dr, 0.035, 0.007, G.gold, hx, -0.01, 0.02, { arc: Math.PI, rz: Math.PI }); cyl(dr, 0.012, 0.01, G.gold, hx - 0.035, -0.01, 0.014, 'z', 8); cyl(dr, 0.012, 0.01, G.gold, hx + 0.035, -0.01, 0.014, 'z', 8); } press(fx, dr, 'z', 0.03, 'bump'); }
    // a desk phone
    const phone = group(root, -0.3, 0.04, -0.3); phone.rotation.y = 0.3;
    box(phone, 0.3, 0.05, 0.22, G.dark, 0, 0.025, 0, { rx: 0.15 }); for (let i = 0; i < 12; i++) box(phone, 0.03, 0.012, 0.025, G.white2, 0.02 + (i % 3) * 0.045, 0.062 - Math.floor(i / 3) * 0.006, -0.06 + Math.floor(i / 3) * 0.04);
    const hs = group(phone, -0.09, 0.08, 0); box(hs, 0.06, 0.035, 0.24, G.dark, 0, 0, 0); for (const sz of [-1, 1]) box(hs, 0.07, 0.05, 0.07, G.dark, 0, -0.012, sz * 0.09);
    tapAll(hs, () => { fx.sound('tock'); hs.position.y = 0.08; fx.tween(hs.position, 'y', 0.13, 130, true); });
    // The drawer: its four wheels, then pulled out with the keycard and the loupe in it.
    const drawer = group(root, 0.5, -0.2, 0.48);
    box(drawer, 0.9, 0.26, 0.04, G.walnut, 0, 0, 0.02);
    box(drawer, 0.84, 0.2, 0.6, G.oak, 0, -0.01, -0.3);
    box(drawer, 0.3, 0.025, 0.03, G.gold, 0, 0.08, 0.05);
    wheels(drawer, 4, 0, -0.045, 0.045, s, fx);
    if (s.open) {
      drawer.position.z = 0.9;
      box(drawer, 0.3, 0.012, 0.19, G.white, -0.15, 0.1, -0.25, { ry: 0.2 });
      box(drawer, 0.06, 0.013, 0.05, G.gold, -0.22, 0.106, -0.25, { ry: 0.2 });
      cyl(drawer, 0.07, 0.02, C.chrome, 0.18, 0.1, -0.3, 'y', 18);
      cyl(drawer, 0.012, 0.16, G.dark, 0.18, 0.1, -0.18, 'z', 8);
    }
    drawer.traverse((m) => { m.userData.tap = () => { if (s.open) fx.sound('pop'); else { fx.sound('bump'); fx.tween(drawer.position, 'z', 0.52, 70, true); } }; });
    // The lamp: base, arm, shade, its bulb lit.
    const lamp = group(root, -0.8, 0.04, -0.3);
    cyl(lamp, 0.12, 0.03, G.gold, 0, 0.015, 0, 'y', 18);
    cyl(lamp, 0.015, 0.45, G.gold, 0, 0.24, 0, 'y', 8);
    cyl(lamp, 0.13, 0.12, C.felt, 0.06, 0.48, 0.05, 'y', 18, 0.06);
    box(lamp, 0.06, 0.03, 0.06, C.lamp, 0.06, 0.41, 0.05, { glow: true });
    lamp.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(lamp.rotation, 'y', lamp.rotation.y + 0.5, 200); }; });
    // Catalogs in a stack, a pen tray, the note pad.
    for (let i = 0; i < 4; i++) box(root, 0.42, 0.04, 0.3, [G.white, G.wine, G.white2, G.night][i], 0.6, 0.06 + i * 0.042, -0.25, { ry: (i - 1.5) * 0.06 });
    box(root, 0.3, 0.03, 0.09, G.goldDark, 0.05, 0.05, -0.32);
    for (const dx of [-0.07, 0, 0.07]) cyl(root, 0.008, 0.2, [G.dark, C.red, G.gold][Math.round(dx / 0.07) + 1], dx + 0.05, 0.075, -0.32, 'x', 6);
    for (let i = 0; i < 3; i++) box(root, 0.12, 0.006, 0.12, ['#ffe066', '#ffadad', '#a5d8ff'][i], -0.3 + i * 0.01, 0.048 + i * 0.006, 0.18 + i * 0.01, { ry: 0.1 * i });
    // A small framed picture standing on the desk.
    painting(root, 0.26, 0.2, 0.15, 0.2, -0.38, -0.2);
    return { fit: 2.2, y: -0.1 };
  },
  // The wall safe behind the stage: a thick door on capped hinges, four
  // wheels, a spoked brass handle, the maker's plate; open, its bolts, the
  // certificate and the seal on a felt shelf.
  safe(root, s, fx) {
    box(root, 2.3, 2.0, 0.06, G.white2, 0, 0, -0.64); box(root, 1.5, 1.5, 0.08, G.walnut, 0, 0, -0.6); // the wall and the frame it sits in
    box(root, 1.3, 1.3, 0.2, C.safeDark, 0, 0, -0.5);
    for (const sx of [-1, 1]) box(root, 0.12, 1.3, 1.0, C.safe, sx * 0.59, 0, 0);
    for (const sy of [-1, 1]) box(root, 1.3, 0.12, 1.0, C.safe, 0, sy * 0.59, 0);
    box(root, 1.06, 1.06, 0.01, C.felt, 0, 0, -0.395); // the lining
    box(root, 1.06, 0.03, 0.8, C.safeDark, 0, -0.08, -0.02); box(root, 1.02, 0.006, 0.76, C.felt, 0, -0.062, -0.02);
    for (const sx of [-1, 1]) for (const sy of [0.36, 0, -0.36]) box(root, 0.02, 0.09, 0.06, '#111', sx * 0.531, sy, 0.44); // where the bolts go
    box(root, 0.4, 0.26, 0.3, G.walnutDark, -0.28, -0.38, -0.1); box(root, 0.1, 0.03, 0.01, G.gold, -0.28, -0.38, 0.052); box(root, 0.36, 0.2, 0.26, G.night, 0.22, -0.41, -0.12); // boxes below
    const cert = group(root, 0, -0.06, 0);
    box(cert, 0.42, 0.012, 0.3, G.white, -0.12, 0.01, 0, { ry: 0.12 });
    box(cert, 0.3, 0.013, 0.02, G.gold, -0.12, 0.012, -0.08, { ry: 0.12 });
    for (let i = 0; i < 4; i++) box(cert, 0.26 - (i % 2) * 0.06, 0.013, 0.008, G.grey, -0.12, 0.012, -0.03 + i * 0.035, { ry: 0.12 });
    cyl(cert, 0.06, 0.03, C.red, 0.25, 0.02, 0.05, 'y', 18); cyl(cert, 0.04, 0.034, '#a32626', 0.25, 0.02, 0.05, 'y', 12);
    for (const rz of [-0.3, 0.3]) box(cert, 0.035, 0.004, 0.14, C.red, 0.25 + rz * 0.1, 0.012, 0.14, { ry: rz });
    cert.visible = !!s.open;
    const door = group(root, -0.53, 0, 0.5);
    box(door, 1.06, 1.06, 0.12, C.safe, 0.53, 0, 0);
    box(door, 0.94, 0.94, 0.02, C.safeDark, 0.53, 0, 0.065); box(door, 0.86, 0.86, 0.02, C.safe, 0.53, 0, 0.07); box(door, 0.8, 0.8, 0.012, C.safeDark, 0.53, 0, 0.078);
    box(door, 0.9, 0.9, 0.1, C.safeDark, 0.53, 0, -0.1); // the door's inner slab
    for (const sy of [0.36, 0, -0.36]) cyl(door, 0.028, 0.1, C.chrome, 1.04, sy, -0.1, 'x', 10); // the bolts
    for (const sy of [-1, 1]) { cyl(door, 0.05, 0.22, C.ironLight, 0, sy * 0.36, 0.02, 'y', 12); sphere(door, 0.05, C.ironLight, 0, sy * 0.36 + 0.11, 0.02, 10); sphere(door, 0.05, C.ironLight, 0, sy * 0.36 - 0.11, 0.02, 10); }
    for (let i = 0; i < 4; i++) cyl(door, 0.022, 0.02, C.chrome, 0.53 + (i % 2 ? 0.4 : -0.4), i < 2 ? 0.4 : -0.4, 0.085, 'z', 8);
    box(door, 0.3, 0.09, 0.008, G.gold, 0.53, 0.36, 0.086); for (const sx of [-1, 1]) screw(door, 0.53 + sx * 0.13, 0.36, 0.09, 0.008); // the maker's plate (blank)
    const handle = group(door, 0.53, 0.12, 0.09);
    cyl(handle, 0.09, 0.03, G.goldDark, 0, 0, 0, 'z', 20); cyl(handle, 0.06, 0.09, G.gold, 0, 0, 0.02, 'z', 16); sphere(handle, 0.04, G.gold, 0, 0, 0.075, 12);
    for (let i = 0; i < 3; i++) { const sp = group(handle, 0, 0, 0.05); sp.rotation.z = (i * Math.PI) / 3; cyl(sp, 0.016, 0.44, G.gold, 0, 0, 0, 'y', 8); for (const sy of [-1, 1]) sphere(sp, 0.032, G.gold, 0, sy * 0.22, 0, 10); }
    box(door, 0.5, 0.15, 0.012, G.goldDark, 0.53, -0.26, 0.082); // the wheels' plate
    wheels(door, 4, 0.53, -0.26, 0.09, s, fx);
    if (s.open) door.rotation.y = -1.9;
    handle.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); fx.tween(handle.rotation, 'z', 0.6, 160, true); }; });
    return { fit: 2.2, y: 0 };
  },
  // The restorer's easel: the canvas being mended on it, a palette, brushes
  // in a jar, and the paint box on its tray (its four blanks give the
  // cabinet's numbers: the lock is on the cabinet).
  easel(root, s, fx) {
    for (const sx of [-1, 1]) { box(root, 0.06, 2.0, 0.06, G.pine, sx * 0.45, 0, 0, { rz: sx * -0.1 }); box(root, 0.08, 0.03, 0.08, G.dark, sx * 0.55, -1.0, 0); }
    box(root, 0.06, 2.0, 0.06, G.pine, 0, -0.05, -0.45, { rx: 0.25 });
    box(root, 0.06, 2.3, 0.04, G.oak, 0, 0.1, -0.02); for (let i = 0; i < 7; i++) cyl(root, 0.012, 0.05, G.dark, 0, -0.1 + i * 0.12, -0.02, 'z', 6); // the mast and its peg holes
    box(root, 1.1, 0.06, 0.18, G.pine, 0, -0.32, 0.03); box(root, 1.1, 0.04, 0.02, G.oak, 0, -0.27, 0.11);
    box(root, 0.5, 0.05, 0.06, G.pine, 0, 0.78, 0.0); box(root, 0.3, 0.06, 0.08, G.oak, 0, 0.73, 0.03);
    for (const [x, y] of [[0, 0.86], [0, -0.42]]) { cyl(root, 0.03, 0.06, G.gold, x, y, 0.04, 'z', 6); box(root, 0.09, 0.02, 0.02, G.gold, x, y, 0.07); } // wing nuts
    box(root, 0.5, 0.012, 0.012, G.dark, 0, -0.6, -0.2, { ry: Math.PI / 2, rz: 0.5 }); // the chain to the back leg
    // The canvas: a 4x4 of colour squares with four bare patches.
    const cv = group(root, 0, 0.25, 0.02);
    box(cv, 0.94, 0.94, 0.02, G.oak, 0, 0, -0.012); // the stretcher
    box(cv, 0.9, 0.9, 0.03, G.white2, 0, 0, 0);
    for (let i = 0; i < 12; i++) cyl(cv, 0.008, 0.035, G.dark, i < 6 ? -0.4 + i * 0.16 : -0.4 + (i - 6) * 0.16, i < 6 ? 0.455 : -0.455, 0, 'y', 5); // tacks along the edge
    const tones = PALETTE;
    for (let i = 0; i < 16; i++) {
      const v = live.squares ? live.squares[i] : 0;
      box(cv, 0.2, 0.2, 0.012, v ? PALETTE[v - 1] : '#efe7d2', -0.33 + (i % 4) * 0.22, 0.33 - Math.floor(i / 4) * 0.22, 0.02);
    }
    // The paint box on the tray.
    const pb = group(root, 0.05, -0.26, 0.05);
    box(pb, 0.62, 0.12, 0.28, G.walnut, 0, 0, 0);
    for (const sx of [-1, 1]) { box(pb, 0.05, 0.05, 0.012, G.gold, sx * 0.2, 0.02, 0.142); box(pb, 0.04, 0.04, 0.03, G.gold, sx * 0.29, -0.04, 0.13); }
    const lid = group(pb, 0, 0.06, -0.14);
    box(lid, 0.62, 0.03, 0.28, G.walnutDark, 0, 0.015, 0.14); box(lid, 0.5, 0.006, 0.18, G.oak, 0, -0.002, 0.14);
    lid.rotation.x = -1.6; // (open: only paints in it)
    for (let i = 0; i < 6; i++) { cyl(pb, 0.028, 0.16, G.white2, -0.22 + i * 0.09, 0.07, 0, 'z', 8); box(pb, 0.058, 0.03, 0.06, tones[i], -0.22 + i * 0.09, 0.075, 0); cyl(pb, 0.014, 0.03, G.dark, -0.22 + i * 0.09, 0.07, 0.09, 'z', 6); } // tubes with their bands and caps
    pb.traverse((m) => { m.userData.tap = () => fx.sound('pop'); });
    // A palette and a jar of brushes on a stool beside it; a rag over the rung.
    const stool = group(root, 0.95, -0.6, 0.2);
    cyl(stool, 0.2, 0.04, G.pine, 0, 0.3, 0, 'y', 18);
    for (let i = 0; i < 3; i++) box(stool, 0.03, 0.6, 0.03, G.pine, Math.sin(i * 2.1) * 0.13, 0, Math.cos(i * 2.1) * 0.13);
    ring(stool, 0.13, 0.012, G.oak, 0, -0.1, 0, { rx: Math.PI / 2 });
    cyl(stool, 0.15, 0.015, G.oak, -0.03, 0.33, 0.02, 'y', 18); cyl(stool, 0.025, 0.02, G.pine, -0.12, 0.332, -0.04, 'y', 10);
    for (let i = 0; i < 5; i++) sphere(stool, 0.024, tones[i * 2], -0.1 + i * 0.045, 0.342, 0.05 - (i % 2) * 0.05, 8).scale.y = 0.4;
    const jar = group(stool, 0.1, 0.32, -0.05);
    pane(jar, 0.1, 0.13, 0.1, 0, 0.065, 0); cyl(jar, 0.045, 0.04, '#9db8c9', 0, 0.02, 0, 'y', 12);
    for (let i = 0; i < 4; i++) { cyl(jar, 0.007, 0.3, G.walnut, -0.02 + i * 0.014, 0.17, (i % 2) * 0.016, 'y', 6).rotation.z = (i - 1.5) * 0.1; cyl(jar, 0.009, 0.03, C.chrome, -0.02 + i * 0.014 - (i - 1.5) * 0.013, 0.3, (i % 2) * 0.016, 'y', 6); box(jar, 0.014, 0.04, 0.008, tones[i + 2], -0.02 + i * 0.014 - (i - 1.5) * 0.016, 0.335, (i % 2) * 0.016); }
    tapAll(jar, () => { fx.sound('tock'); jar.rotation.z = 0; fx.tween(jar.rotation, 'z', 0.1, 90, true); });
    box(root, 0.2, 0.3, 0.01, '#d9d2c2', 0.42, -0.5, 0.06, { rz: 0.1 }); for (let i = 0; i < 3; i++) box(root, 0.05, 0.04, 0.012, tones[i * 3], 0.38 + i * 0.04, -0.46 - i * 0.07, 0.062); // the rag
    return { fit: 2.4, y: 0 };
  },
  // The paddle terminal by the lobby: a kiosk on a foot with a tilted screen
  // of paddle numbers, a card slot, a paddle in its holder and three wheels
  // to block one; blocked, its screen goes red.
  terminal(root, s, fx) {
    box(root, 0.8, 0.04, 0.56, G.dark, 0, -0.92, 0); // the foot
    box(root, 0.6, 1.1, 0.4, G.white2, 0, -0.35, 0);
    for (const sx of [-1, 1]) box(root, 0.02, 1.1, 0.42, G.grey, sx * 0.3, -0.35, 0);
    for (let i = 0; i < 6; i++) box(root, 0.36, 0.012, 0.01, G.grey, 0, -0.5 - i * 0.035, 0.202); // the vent
    box(root, 0.7, 0.05, 0.5, G.dark, 0, 0.22, 0);
    box(root, 0.66, 0.5, 0.08, G.dark, 0, 0.5, -0.15, { rx: -0.35 });
    box(root, 0.08, 0.3, 0.08, G.grey, 0, 0.35, -0.2);
    const scr = sign(fx, root, 0.56, 0.38, (g, W, H) => {
      g.fillStyle = s.open ? '#5a1620' : '#12303d'; g.fillRect(0, 0, W, H);
      g.fillStyle = s.open ? '#7a1f2a' : '#1c4557'; g.fillRect(0, 0, W, H * 0.16);
      g.fillStyle = s.open ? '#ffb3b3' : '#79e0ff';
      for (let i = 0; i < 5; i++) { g.fillRect(W * 0.08, H * (0.26 + i * 0.14), W * 0.1, H * 0.07); g.fillRect(W * 0.24, H * (0.27 + i * 0.14), W * (0.5 - (i % 2) * 0.14), H * 0.05); }
      g.fillRect(W * 0.08, H * 0.05, W * 0.3, H * 0.06);
      if (s.open) { g.strokeStyle = '#ffb3b3'; g.lineWidth = H * 0.05; g.beginPath(); g.arc(W * 0.82, H * 0.6, H * 0.16, 0, 7); g.moveTo(W * 0.82 - H * 0.11, H * 0.6 - H * 0.11); g.lineTo(W * 0.82 + H * 0.11, H * 0.6 + H * 0.11); g.stroke(); }
    }, 0, 0.52, -0.105, { rx: -0.35 });
    scr.userData.tap = () => fx.sound('tock');
    box(root, 0.03, 0.03, 0.01, s.open ? C.red : G.glow, 0.28, 0.3, -0.02, { glow: true, rx: -0.35 });
    // the card slot and a paddle rest on the shelf
    box(root, 0.2, 0.012, 0.05, '#111', -0.18, 0.247, 0.14); box(root, 0.24, 0.006, 0.09, G.grey, -0.18, 0.246, 0.14); box(root, 0.16, 0.004, 0.06, G.gold, -0.18, 0.256, 0.17, { rx: 0.2 });
    // A paddle in a holder on its side, the three wheels on the front.
    box(root, 0.06, 0.14, 0.1, G.grey, 0.33, 0.1, 0.05); box(root, 0.1, 0.03, 0.12, G.grey, 0.38, 0.04, 0.05);
    const pad = group(root, 0.42, 0.2, 0.05);
    cyl(pad, 0.12, 0.02, G.white, 0, 0.18, 0, 'z', 20); ring(pad, 0.12, 0.008, G.gold, 0, 0.18, 0);
    turned(pad, 'phandle', [[0.012, -0.17], [0.022, -0.15], [0.016, -0.06], [0.024, 0.02], [0.018, 0.07]], G.walnut, 0, 0, 0);
    pad.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(pad.rotation, 'z', 0.4, 150, true); }; });
    box(root, 0.44, 0.16, 0.012, G.grey, 0, 0.0, 0.203); for (const sx of [-1, 1]) screw(root, sx * 0.2, 0.06, 0.21, 0.008);
    wheels(root, 3, 0, 0.0, 0.21, s, fx);
    box(root, 0.5, 0.08, 0.02, G.gold, 0, -0.85, 0.205);
    return { fit: 1.9, y: -0.1 };
  },
  // The vault's sliding racks: five steel mesh panels on ceiling rails with a
  // painting on each and a handle at either end. Pulled (both handles; a drag
  // on the picture), the panels slide out.
  racks(root, s, fx) {
    box(root, 2.0, 0.06, 2.2, C.iron, 0, -0.8, -0.2);
    box(root, 2.0, 0.06, 2.2, C.iron, 0, 0.8, -0.2);
    box(root, 2.0, 1.6, 0.04, C.ironLight, 0, 0, -1.3);
    for (const sx of [-1, 1]) box(root, 0.04, 1.6, 2.2, C.ironLight, sx * 0.98, 0, -0.2).visible = sx < 0;
    for (let i = 0; i < 6; i++) box(root, 0.04, 0.02, 2.2, C.steel, -0.75 + i * 0.3, 0.77, -0.2);
    for (let i = 0; i < 5; i++) box(root, 0.02, 0.012, 2.2, C.steel, -0.6 + i * 0.3, -0.765, -0.2); // floor guides
    const panels = [];
    for (let i = 0; i < 5; i++) {
      const p = group(root, -0.6 + i * 0.3, 0, -0.2);
      for (const [w, h, y, z] of [[0.03, 0.04, 0.73, 0], [0.03, 0.04, -0.73, 0]]) box(p, w, h, 2.0, C.ironLight, 0, y, z);
      for (const sz of [-1, 1]) box(p, 0.03, 1.5, 0.04, C.ironLight, 0, 0, sz * 0.98);
      for (let j = 0; j < 9; j++) box(p, 0.012, 0.008, 2.0, C.steel, 0, -0.6 + j * 0.15, 0); // the mesh
      for (let j = 0; j < 12; j++) box(p, 0.012, 1.46, 0.008, C.steel, 0, 0, -0.88 + j * 0.16);
      for (const sz of [-0.9, 0.9]) { box(p, 0.05, 0.06, 0.06, C.steel, 0, 0.77, sz); cyl(p, 0.03, 0.02, G.dark, 0, 0.8, sz, 'x', 10); } // the trolleys
      painting(p, 0.6, 0.48, 0.03, 0.1 - (i % 2) * 0.25, 0.2 - (i % 3) * 0.2, Math.PI / 2);
      painting(p, 0.5, 0.4, -0.03, -0.2 + (i % 2) * 0.3, -0.5 + (i % 2) * 0.2, -Math.PI / 2);
      for (const [py, pz] of [[0.42 - (i % 2) * 0.25, 0.2 - (i % 3) * 0.2]]) for (const dz of [-0.2, 0.2]) box(p, 0.04, 0.05, 0.012, G.gold, 0.03, py, pz + dz); // S hooks
      cyl(p, 0.022, 0.3, C.chrome, 0.0, 0, 1.06, 'y', 10); for (const sy of [-1, 1]) box(p, 0.03, 0.03, 0.08, C.chrome, 0, sy * 0.14, 1.03);
      box(p, 0.06, 0.1, 0.006, G.white, 0, 0.5, 1.004); // the bay's tag (blank)
      panels.push(p);
    }
    box(root, 0.2, 0.16, 0.06, G.dark, 0.9, 0.7, 0.8); box(root, 0.12, 0.08, 0.04, s.open ? C.felt : C.red, 0.9, 0.7, 0.82, { glow: true });
    const set = (k) => { panels.forEach((p, i) => { p.position.z = -0.2 + k * (0.5 + (i % 2) * 0.25); }); };
    set(s.open ? 1 : 0);
    const handles = [panels[0], panels[4]];
    if (s.act && !s.open) { fx.pull(handles[0], set, false); const P = fx.pulls.at(-1); handles[1].traverse((m) => { m.userData.pull = P; }); } // (one pull: any panel's handle, or anywhere)
    if (!s.act && !s.open) panels.forEach((h) => h.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(h.position, 'z', h.position.z + 0.04, 60, true); }; }));
    return { fit: 2.8, y: 0 };
  },
  // The shipping crate on its cart: pine slats, corner irons, the lot label,
  // FRAGILE glasses; packed, its lid nailed. Lifted (or pushed on the cart
  // alone: a drag on the picture), it rolls onto the stage.
  crate(root, s, fx) {
    const cart = group(root, 0, -0.55, 0);
    box(cart, 1.6, 0.06, 1.0, C.iron, 0, 0, 0); box(cart, 1.5, 0.012, 0.9, G.dark, 0, 0.036, 0); // the bed and its rubber mat
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(cart, 0.1, 0.07, 0.1, C.ironLight, sx * 0.65, -0.06, sz * 0.4); box(cart, 0.012, 0.12, 0.1, C.ironLight, sx * 0.65 + 0.045, -0.13, sz * 0.4); cyl(cart, 0.09, 0.06, G.dark, sx * 0.65, -0.16, sz * 0.4, 'x', 14); cyl(cart, 0.035, 0.065, C.chrome, sx * 0.65, -0.16, sz * 0.4, 'x', 10); }
    for (const sz of [-1, 1]) box(cart, 0.04, 0.9, 0.04, C.iron, -0.82, 0.45, sz * 0.4);
    cyl(cart, 0.025, 1.0, C.iron, -0.82, 0.9, 0, 'z', 8); for (const sz of [-1, 1]) cyl(cart, 0.032, 0.2, G.dark, -0.82, 0.9, sz * 0.25, 'z', 8); // rubber grips
    const crate = group(root, 0, -0.05, 0);
    box(crate, 1.3, 0.9, 0.7, G.pine, 0, 0, 0);
    for (let i = 0; i < 6; i++) box(crate, 0.008, 0.9, 0.704, '#b48f58', -0.54 + i * 0.216, 0, 0); // the gaps between the slats
    for (let i = 0; i < 4; i++) box(crate, 1.32, 0.04, 0.72, G.oak, 0, -0.38 + i * 0.25, 0);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { box(crate, 0.1, 0.1, 0.74, C.iron, sx * 0.62, sy * 0.42, 0); for (const sz of [-1, 1]) cyl(crate, 0.012, 0.01, C.chrome, sx * 0.62, sy * 0.42, sz * 0.372, 'z', 6); }
    for (const sx of [-1, 1]) { box(crate, 0.012, 0.1, 0.24, G.dark, sx * 0.656, 0.1, 0); box(crate, 0.02, 0.03, 0.2, G.pine, sx * 0.67, 0.1, 0); } // rope handles' cleats
    box(crate, 0.4, 0.22, 0.01, G.white, 0.25, 0.08, 0.356);
    for (let i = 0; i < 3; i++) box(crate, 0.3 - i * 0.06, 0.02, 0.011, G.dark, 0.22, 0.14 - i * 0.05, 0.357);
    // the FRAGILE glass, stencilled
    sign(fx, crate, 0.2, 0.26, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = '#c92a2a'; g.lineWidth = W * 0.07; g.lineJoin = 'round'; g.beginPath(); g.moveTo(W * 0.2, H * 0.1); g.lineTo(W * 0.8, H * 0.1); g.lineTo(W * 0.72, H * 0.45); g.lineTo(W * 0.5, H * 0.55); g.lineTo(W * 0.28, H * 0.45); g.closePath(); g.moveTo(W * 0.5, H * 0.55); g.lineTo(W * 0.5, H * 0.85); g.moveTo(W * 0.28, H * 0.88); g.lineTo(W * 0.72, H * 0.88); g.stroke(); }, -0.35, 0.08, 0.357);
    for (const ax of [-0.1, 0.02]) box(crate, 0.02, 0.12, 0.006, G.dark, ax, -0.24, 0.357); for (const ax of [-0.1, 0.02]) cyl(crate, 0.03, 0.006, G.dark, ax, -0.17, 0.357, 'z', 3); // this way up
    const lid = box(crate, 1.32, 0.04, 0.72, G.oak, 0, 0.47, 0);
    lid.visible = true;
    for (let i = 0; i < 8; i++) cyl(crate, 0.012, 0.008, C.ironLight, -0.56 + (i % 4) * 0.373, 0.492, i < 4 ? 0.3 : -0.3, 'y', 6); // nail heads
    const set = (k) => { cart.position.x = k * 0.9; crate.position.x = k * 0.9; crate.position.y = -0.05 + Math.sin(k * Math.PI) * 0.06; };
    set(s.open ? 1 : 0);
    if (s.act && !s.open) fx.pull(crate, set, false);
    else crate.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(crate.position, 'y', crate.position.y + 0.03, 70, true); }; });
    return { fit: 2.2, y: 0 };
  },
  // The auctioneer's lectern: panelled walnut on a plinth, the house's gold
  // plate, a reading lamp, a microphone, a glass of water, the sound block and
  // the gavel; struck (a drag down), it knocks.
  lectern(root, s, fx) {
    box(root, 1.04, 0.08, 0.72, G.walnutDark, 0, -0.94, 0); // the plinth
    box(root, 0.9, 1.1, 0.6, G.walnut, 0, -0.35, 0);
    box(root, 0.7, 0.36, 0.012, G.walnutDark, 0, 0.0, 0.302); box(root, 0.7, 0.42, 0.012, G.walnutDark, 0, -0.56, 0.302); // sunk panels
    for (const [w, h, x, y] of [[0.72, 0.012, 0, -0.34], [0.72, 0.012, 0, -0.78], [0.012, 0.44, -0.36, -0.56], [0.012, 0.44, 0.36, -0.56]]) box(root, w, h, 0.016, G.goldDark, x, y, 0.304);
    box(root, 1.0, 0.06, 0.7, G.walnutDark, 0, 0.23, 0, { rx: -0.12 }); box(root, 1.0, 0.05, 0.03, G.walnut, 0, 0.215, 0.35, { rx: -0.12 }); // the top and its lip
    box(root, 0.5, 0.12, 0.01, G.gold, 0, -0.1, 0.31); for (const sx of [-1, 1]) screw(root, sx * 0.22, -0.1, 0.316, 0.008);
    for (const sx of [-1, 1]) box(root, 0.04, 1.1, 0.62, G.walnutDark, sx * 0.47, -0.35, 0);
    // the lamp
    cyl(root, 0.05, 0.016, G.gold, -0.35, 0.275, -0.2, 'y', 12);
    cyl(root, 0.012, 0.3, G.gold, -0.35, 0.4, -0.2, 'y', 8);
    turned(root, 'lshade', [[0.03, 0.06], [0.08, 0]], C.felt, -0.35, 0.53, -0.2, { side: true });
    sphere(root, 0.025, C.lamp, -0.35, 0.54, -0.2, 10);
    // the microphone on its bent neck
    cyl(root, 0.04, 0.016, G.dark, 0.0, 0.285, -0.24, 'y', 12); cyl(root, 0.008, 0.34, G.dark, 0, 0.45, -0.22, 'y', 6).rotation.x = 0.12; cyl(root, 0.008, 0.14, G.dark, 0, 0.64, -0.16, 'y', 6).rotation.x = 0.9;
    const mic = group(root, 0, 0.68, -0.09); mic.rotation.x = 0.9; cyl(mic, 0.018, 0.07, G.dark, 0, 0, 0, 'y', 8); sphere(mic, 0.03, G.grey, 0, 0.05, 0, 10);
    tapAll(mic, () => fx.sound('bump'));
    box(root, 0.36, 0.01, 0.26, G.white, -0.1, 0.27, 0.0, { rx: -0.12 });
    for (let i = 0; i < 6; i++) box(root, 0.26 - (i % 3) * 0.04, 0.011, 0.008, G.grey, -0.12, 0.285 - i * 0.0042, -0.09 + i * 0.035, { rx: -0.12 });
    cyl(root, 0.008, 0.16, G.dark, 0.0, 0.262, 0.2, 'x', 6); // a pen in the lip
    const glass = group(root, -0.36, 0.3, 0.12); pane(glass, 0.07, 0.1, 0.07, 0, 0.05, 0); cyl(glass, 0.03, 0.05, '#bcdcec', 0, 0.03, 0, 'y', 10);
    tapAll(glass, () => fx.sound('tock'));
    cyl(root, 0.11, 0.04, G.walnutDark, 0.25, 0.29, 0.05, 'y', 20); cyl(root, 0.085, 0.008, G.walnut, 0.25, 0.312, 0.05, 'y', 20);
    const arm = group(root, 0.42, 0.3, 0.05);
    cyl(arm, 0.02, 0.32, G.oak, -0.16, 0.0, 0, 'x', 8); cyl(arm, 0.026, 0.1, G.walnut, -0.02, 0, 0, 'x', 8); sphere(arm, 0.028, G.walnut, 0.03, 0, 0, 8);
    cyl(arm, 0.055, 0.16, G.walnut, -0.32, 0.0, 0, 'z', 14);
    for (const dz of [-0.06, 0.06]) cyl(arm, 0.058, 0.015, G.gold, -0.32, 0, dz, 'z', 14);
    for (const dz of [-0.085, 0.085]) cyl(arm, 0.045, 0.012, G.walnutDark, -0.32, 0, dz, 'z', 14);
    const set = (k) => { arm.rotation.z = 0.7 - k * 0.7; };
    set(s.open ? 0 : 0);
    arm.rotation.z = s.open ? 0 : 0.7;
    if (s.act && !s.open) fx.pull(arm, set, true);
    else arm.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(arm.rotation, 'z', 0, 90, true); }; });
    return { fit: 1.9, y: -0.1 };
  },
  // --- The smaller things: each in its own close-up too ---------------------
  // A crate in the lobby (two: tomorrow's and another), its label and climate tag.
  crate1: (root, s, fx) => smallCrate(root, fx, '#c9a46c'),
  crate2: (root, s, fx) => smallCrate(root, fx, '#b8925c'),
  // The shredder over its bin: a slot with teeth, a switch, strips caught in
  // it, a clear bag of cuttings below.
  trash(root, s, fx) {
    turned(root, 'bin', [[0.34, 0], [0.36, 0.02], [0.42, 0.88], [0.44, 0.9]], G.grey, 0, -0.8, 0, { side: true });
    cyl(root, 0.34, 0.02, '#77797e', 0, -0.79, 0, 'y', 20); ring(root, 0.43, 0.014, G.dark, 0, 0.1, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 3; i++) ring(root, 0.365 + i * 0.022, 0.006, '#77797e', 0, -0.6 + i * 0.3, 0, { rx: Math.PI / 2 }); // the bin's ribs
    box(root, 1.0, 0.25, 0.5, G.dark, 0, 0.22, 0); box(root, 1.02, 0.03, 0.52, '#3a393f', 0, 0.345, 0);
    box(root, 0.7, 0.02, 0.06, '#111', 0, 0.362, 0);
    for (let i = 0; i < 16; i++) box(root, 0.012, 0.012, 0.05, C.chrome, -0.33 + i * 0.044, 0.358, 0); // the teeth
    for (let i = 0; i < 5; i++) box(root, 0.004, 0.12, 0.02, '#111', 0.502, 0.22, -0.16 + i * 0.08); // side vents
    box(root, 0.22, 0.05, 0.006, G.grey, -0.3, 0.27, 0.252); // the maker's strip (blank)
    const led = box(root, 0.05, 0.03, 0.01, s.open ? C.felt : '#ffb300', 0.38, 0.27, 0.255, { glow: true });
    led.userData.tap = () => fx.sound('tock');
    const sw = group(root, 0.24, 0.27, 0.255); box(sw, 0.1, 0.05, 0.01, '#111', 0, 0, 0); const knob = box(sw, 0.035, 0.04, 0.02, C.red, s.open ? 0.025 : -0.025, 0, 0.01);
    tapAll(sw, () => { fx.sound('tock'); fx.tween(knob.position, 'x', -knob.position.x, 80, true); });
    cyl(root, 0.012, 0.5, G.dark, 0.5, 0.0, -0.2, 'y', 6); // the lead
    const inks = ['#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#e67e22'];
    if (!s.open) for (let i = 0; i < 6; i++) box(root, 0.07, 0.5, 0.005, G.white, -0.22 + i * 0.09, 0.55 + (i % 3) * 0.04, 0, { rz: (i - 2.5) * 0.05 });
    if (!s.open) for (let i = 0; i < 6; i++) box(root, 0.01, 0.5, 0.006, inks[i], -0.255 + i * 0.09, 0.55 + (i % 3) * 0.04, 0, { rz: (i - 2.5) * 0.05 });
    for (let i = 0; i < 9; i++) box(root, 0.04, 0.3, 0.004, G.white2, -0.25 + Math.sin(i * 1.7) * 0.2, -0.25, Math.cos(i * 1.3) * 0.2, { rz: i * 0.4, ry: i });
    for (let i = 0; i < 14; i++) box(root, 0.03, 0.2, 0.004, i % 3 ? G.white : G.white2, Math.sin(i * 2.3) * 0.24, -0.6 + (i % 4) * 0.04, Math.cos(i * 1.9) * 0.24, { rz: i * 0.7, rx: i * 0.5 });
    return { fit: 1.9, y: -0.1 };
  },
  // The vault door's two climate dials: a big brass ring, a needle, a scale.
  'dial-temp': (root, s, fx) => climateDial(root, fx, '#e8590c'),
  'dial-hum': (root, s, fx) => climateDial(root, fx, '#1c7ed6'),
  // The CCTV: a housed camera with a sun shield on a jointed bracket, its
  // cable, and the little four-way monitor under it.
  cctv(root, s, fx) {
    box(root, 1.5, 1.9, 0.04, G.white2, 0, 0.1, -0.36); // the wall
    box(root, 0.16, 0.2, 0.03, G.grey, 0, 0.62, -0.33); for (const [sx, sy] of [[-0.05, 0.07], [0.05, 0.07], [-0.05, -0.07], [0.05, -0.07]]) screw(root, sx, 0.62 + sy, -0.312, 0.01);
    cyl(root, 0.03, 0.26, G.grey, 0, 0.62, -0.2, 'z', 10); sphere(root, 0.05, G.dark, 0, 0.62, -0.08, 10); cyl(root, 0.025, 0.1, G.grey, 0, 0.68, -0.08, 'y', 8);
    ring(root, 0.1, 0.008, G.dark, 0.1, 0.56, -0.3, { arc: Math.PI, rz: Math.PI, ry: 0.3 }); // the cable's loop
    const cam = group(root, 0, 0.8, -0.06);
    box(cam, 0.3, 0.22, 0.6, G.white2, 0, 0, 0); box(cam, 0.31, 0.02, 0.56, G.grey, 0, -0.03, 0);
    cyl(cam, 0.1, 0.05, G.grey, 0, 0, 0.3, 'z', 18);
    cyl(cam, 0.09, 0.06, G.dark, 0, 0, 0.32, 'z', 18);
    sphere(cam, 0.06, '#334', 0, 0, 0.34, 12); sphere(cam, 0.02, '#9fc3e6', 0.02, 0.02, 0.39, 6);
    box(cam, 0.36, 0.02, 0.72, G.grey, 0, 0.12, 0.04); for (const sx of [-1, 1]) box(cam, 0.02, 0.05, 0.72, G.grey, sx * 0.17, 0.1, 0.04); // the sun shield
    box(cam, 0.03, 0.03, 0.01, C.red, 0.1, 0.06, 0.305, { glow: true });
    cyl(cam, 0.03, 0.05, G.dark, 0, 0, -0.32, 'z', 8);
    cam.rotation.x = 0.2;
    cam.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(cam.rotation, 'y', cam.rotation.y + 0.4, 300, true); }; });
    box(root, 0.9, 0.62, 0.12, G.dark, 0, -0.2, 0); box(root, 0.3, 0.2, 0.3, G.dark, 0, -0.2, -0.18); box(root, 0.5, 0.04, 0.3, G.grey, 0, -0.53, -0.1); // the monitor on a shelf
    box(root, 0.8, 0.5, 0.01, '#2b3a3f', 0, -0.2, 0.065, { glow: true });
    for (let i = 0; i < 4; i++) box(root, 0.38, 0.24, 0.012, ['#3d5257', '#46595e', '#3a4a50', '#4b5f63'][i], (i % 2 ? 0.2 : -0.2), -0.07 - Math.floor(i / 2) * 0.26, 0.07, { glow: true });
    for (let i = 0; i < 4; i++) box(root, 0.05, 0.02, 0.004, C.red, (i % 2 ? 0.05 : -0.35), 0.03 - Math.floor(i / 2) * 0.26, 0.078, { glow: true }); // REC marks
    for (let i = 0; i < 3; i++) press(fx, cyl(root, 0.014, 0.012, G.grey, 0.3 + i * 0.045, -0.48, 0.062, 'z', 8));
    box(root, 0.02, 0.02, 0.006, G.glow, -0.4, -0.48, 0.062, { glow: true });
    return { fit: 1.9, y: 0.15 };
  },
  // The lab's screen of the vault camera: a monitor on its stand, a keyboard,
  // a mouse.
  monitor(root, s, fx) {
    box(root, 2.0, 0.04, 1.0, G.white2, 0, -0.555, 0.15); // the bench
    box(root, 1.3, 0.8, 0.07, G.dark, 0, 0.2, 0); box(root, 0.9, 0.5, 0.06, '#1c1b1f', 0, 0.2, -0.05);
    box(root, 1.2, 0.7, 0.01, '#14262e', 0, 0.2, 0.04, { glow: true });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) box(root, 0.11, 0.11, 0.012, (i + j) % 3 ? '#20414f' : '#2c5a6c', -0.28 + i * 0.13, 0.46 - j * 0.13, 0.045, { glow: true });
    for (let i = 0; i < 4; i++) box(root, 0.16, 0.02, 0.012, '#3f7d93', -0.5, 0.44 - i * 0.06, 0.045, { glow: true }); for (let i = 0; i < 3; i++) box(root, 0.14 - i * 0.03, 0.02, 0.012, '#3f7d93', 0.47, 0.44 - i * 0.06, 0.045, { glow: true }); // readouts beside the grid
    box(root, 0.03, 0.02, 0.008, G.glow, 0.58, -0.17, 0.037, { glow: true }); box(root, 0.14, 0.03, 0.006, G.grey, 0, -0.175, 0.037);
    box(root, 0.1, 0.35, 0.06, G.grey, 0, -0.35, -0.05); cyl(root, 0.04, 0.07, G.dark, 0, -0.22, -0.05, 'x', 10);
    box(root, 0.5, 0.03, 0.3, G.grey, 0, -0.52, 0);
    const kb = group(root, 0, -0.5, 0.35); kb.rotation.x = 0.08;
    box(kb, 0.8, 0.03, 0.25, G.dark, 0, 0, 0);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 13; k++) { if (r === 3 && k > 2 && k < 9) continue; press(fx, box(kb, 0.048, 0.016, 0.044, '#3a393f', -0.35 + k * 0.058, 0.022, -0.085 + r * 0.056), 'y', -0.008); }
    press(fx, box(kb, 0.34, 0.016, 0.044, '#3a393f', -0.03, 0.022, 0.083), 'y', -0.008);
    const mouse = group(root, 0.62, -0.52, 0.36); sphere(mouse, 0.06, G.dark, 0, 0, 0, 10).scale.set(0.75, 0.45, 1.2); box(mouse, 0.004, 0.012, 0.06, G.grey, 0, 0.022, -0.03); box(root, 0.3, 0.006, 0.26, '#3a4654', 0.62, -0.532, 0.36);
    tapAll(mouse, () => { fx.sound('tock'); mouse.position.x = 0.62; fx.tween(mouse.position, 'x', 0.66, 90, true); });
    return { fit: 1.9, y: -0.05 };
  },
  // The UV lamp on the lab bench: a hood with violet tubes in sockets on two
  // posts with height knobs, a rocker switch on its lead, goggles beside.
  uv(root, s, fx) {
    box(root, 1.6, 0.06, 0.9, G.white2, 0, -0.5, 0); box(root, 1.6, 0.03, 0.02, G.grey, 0, -0.5, 0.45);
    box(root, 0.9, 0.006, 0.6, '#2b2d33', 0, -0.466, 0.05); // the black mat
    for (const sx of [-1, 1]) { box(root, 0.16, 0.03, 0.2, G.grey, sx * 0.6, -0.455, -0.3); cyl(root, 0.03, 0.8, G.grey, sx * 0.6, -0.06, -0.3, 'y', 10); cyl(root, 0.045, 0.1, G.dark, sx * 0.6, 0.2, -0.3, 'y', 10); const k = cyl(root, 0.035, 0.04, G.dark, sx * 0.66, 0.2, -0.3, 'x', 8); tapAll(k, () => { fx.sound('tock'); fx.tween(k.rotation, 'x', k.rotation.x + 0.8, 120); }); }
    box(root, 1.4, 0.12, 0.5, G.dark, 0, 0.32, -0.1); box(root, 1.44, 0.03, 0.54, '#3a393f', 0, 0.385, -0.1); box(root, 1.3, 0.02, 0.42, '#c9cdd3', 0, 0.262, -0.1); // the hood and its reflector
    for (let i = 0; i < 8; i++) box(root, 0.1, 0.006, 0.3, '#111', -0.49 + i * 0.14, 0.402, -0.1); // vents
    box(root, 0.3, 0.04, 0.03, G.grey, 0, 0.4, 0.1); // the carrying grip
    for (let i = 0; i < 3; i++) { cyl(root, 0.025, 1.2, s.open ? '#b197fc' : '#5f3dc4', 0, 0.24, -0.25 + i * 0.12, 'x', 10).material = mat(s.open ? '#b197fc' : '#5f3dc4', !!s.open); for (const sx of [-1, 1]) cyl(root, 0.03, 0.05, G.white2, sx * 0.62, 0.24, -0.25 + i * 0.12, 'x', 10); }
    if (s.open) painting(root, 0.6, 0.45, 0, -0.45, 0.05, 0).rotation.x = -Math.PI / 2;
    box(root, 0.16, 0.05, 0.2, G.dark, 0.7, -0.445, 0.34);
    const sw = box(root, 0.08, 0.12, 0.04, s.open ? C.felt : C.red, 0.7, -0.4, 0.42, { glow: true });
    sw.userData.tap = () => { fx.sound('tock'); fx.tween(sw.position, 'y', -0.43, 80, true); };
    // goggles
    const gg = group(root, -0.62, -0.42, 0.3); gg.rotation.y = 0.4;
    for (const sx of [-1, 1]) { cyl(gg, 0.06, 0.05, G.dark, sx * 0.07, 0, 0, 'z', 14); cyl(gg, 0.048, 0.054, '#e8a33a', sx * 0.07, 0, 0, 'z', 14); }
    box(gg, 0.04, 0.02, 0.03, G.dark, 0, 0.01, 0); ring(gg, 0.13, 0.008, G.dark, 0, 0, -0.06, { arc: Math.PI, rx: Math.PI / 2, rz: Math.PI });
    tapAll(gg, () => { fx.sound('tock'); gg.position.y = -0.42; fx.tween(gg.position, 'y', -0.36, 120, true); });
    return { fit: 1.9, y: 0 };
  },
  // The lab cabinet: grey steel on feet, two doors with louvres, label
  // holders and bar handles, four number wheels on the right door; open, the
  // X-ray films in sleeves, jars and boxes on its shelves.
  cabinet(root, s, fx) {
    if (s.open) { // open: a hollow box, so the shelves show
      box(root, 1.0, 1.7, 0.02, C.cabinetDark, 0, 0, -0.29); for (const sx of [-1, 1]) box(root, 0.03, 1.7, 0.5, C.cabinet, sx * 0.485, 0, -0.05); for (const sy of [-1, 1]) box(root, 1.0, 0.03, 0.5, C.cabinet, 0, sy * 0.835, -0.05);
    } else box(root, 1.0, 1.7, 0.5, C.cabinet, 0, 0, -0.05);
    box(root, 1.04, 0.04, 0.54, C.cabinetDark, 0, 0.87, -0.05); for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(root, 0.035, 0.08, C.black, sx * 0.42, -0.89, -0.05 + sz * 0.18, 'y', 8);
    if (!s.open) box(root, 0.92, 1.6, 0.02, C.cabinetDark, 0, 0, 0.2);
    for (let i = 0; i < 3; i++) box(root, 0.9, 0.02, 0.45, C.steel, 0, -0.5 + i * 0.5, -0.05);
    if (s.open) {
      for (let i = 0; i < 5; i++) { box(root, 0.02, 0.35, 0.3, '#33424a', -0.3 + i * 0.12, 0.2, -0.05, { rz: 0.08 }); box(root, 0.024, 0.05, 0.1, G.white, -0.3 + i * 0.12 - 0.012, 0.35, 0.02, { rz: 0.08 }); }
      box(root, 0.3, 0.2, 0.3, '#8a6a44', -0.2, -0.39, -0.02); box(root, 0.31, 0.03, 0.31, '#7a5c3a', -0.2, -0.28, -0.02);
      for (let i = 0; i < 3; i++) { cyl(root, 0.05, 0.16, '#6d4c2a', 0.12 + i * 0.12, -0.41, 0, 'y', 10); cyl(root, 0.03, 0.04, G.dark, 0.12 + i * 0.12, -0.31, 0, 'y', 8); box(root, 0.07, 0.07, 0.004, G.white, 0.12 + i * 0.12, -0.42, 0.05); }
      box(root, 0.5, 0.06, 0.3, G.white2, 0, 0.54, -0.03); box(root, 0.24, 0.1, 0.2, G.white, 0.25, 0.62, -0.05, { ry: 0.2 });
    }
    for (const sx of [-1, 1]) {
      const d = group(root, sx * 0.48, 0, 0.21);
      box(d, 0.47, 1.6, 0.03, C.cabinet, -sx * 0.235, 0, 0);
      box(d, 0.39, 1.5, 0.006, '#9aa5ad', -sx * 0.235, 0, 0.016);
      for (let i = 0; i < 4; i++) { box(d, 0.26, 0.016, 0.012, C.cabinetDark, -sx * 0.235, 0.66 - i * 0.04, 0.02, { rx: 0.5 }); box(d, 0.26, 0.016, 0.012, C.cabinetDark, -sx * 0.235, -0.56 - i * 0.04, 0.02, { rx: 0.5 }); }
      box(d, 0.18, 0.07, 0.008, C.chrome, -sx * 0.235, 0.46, 0.02); box(d, 0.15, 0.045, 0.004, G.white, -sx * 0.235, 0.46, 0.026); // the label holder (blank)
      for (const hy of [0.6, 0, -0.6]) cyl(d, 0.012, 0.12, C.ironLight, 0, hy, 0.005, 'y', 8);
      box(d, 0.03, 0.2, 0.04, C.chrome, -sx * 0.42, 0, 0.03); for (const sy of [-1, 1]) box(d, 0.03, 0.03, 0.03, C.chrome, -sx * 0.42, sy * 0.085, 0.015);
      if (sx > 0) { cyl(d, 0.022, 0.012, C.chrome, -0.42, -0.16, 0.02, 'z', 10); box(d, 0.36, 0.14, 0.01, C.cabinetDark, -0.235, 0.25, 0.02); }
      if (s.open) d.rotation.y = sx * 1.9;
      d.traverse((m) => { m.userData.tap = () => { if (s.open) fx.sound('pop'); else shake(fx, d); }; });
      if (sx > 0) wheels(d, 4, -0.235, 0.25, 0.03, s, fx);
    }
    return { fit: 2.1, y: 0 };
  },
  // The light box: a lit white table in a steel frame on four legs, films
  // under a clip bar, a loupe, a switch.
  lightbox(root, s, fx) {
    box(root, 1.5, 0.12, 0.9, G.grey, 0, -0.3, 0); box(root, 1.54, 0.02, 0.94, '#77797e', 0, -0.245, 0);
    box(root, 1.4, 0.02, 0.8, '#f8f9fa', 0, -0.236, 0, { glow: true });
    for (let i = 0; i < 5; i++) { const f = group(root, -0.56 + i * 0.28, -0.222, 0.03); f.rotation.y = (i - 2) * 0.04; box(f, 0.24, 0.005, 0.32, '#2a3a44', 0, 0, 0); box(f, 0.2, 0.006, 0.26, '#3d5361', 0, 0.001, 0.0); box(f, 0.1, 0.007, 0.14, '#5d7886', 0.02, 0.002, -0.02); box(f, 0.05, 0.006, 0.02, G.white, -0.08, 0.002, 0.14); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { box(root, 0.06, 0.6, 0.06, G.grey, sx * 0.68, -0.65, sz * 0.38); cyl(root, 0.035, 0.02, G.dark, sx * 0.68, -0.96, sz * 0.38, 'y', 8); }
    box(root, 1.3, 0.03, 0.03, G.grey, 0, -0.8, 0.38); box(root, 1.3, 0.03, 0.03, G.grey, 0, -0.8, -0.38);
    box(root, 1.36, 0.02, 0.04, C.chrome, 0, -0.215, -0.36); // the clip bar
    for (let i = 0; i < 5; i++) { const clip = box(root, 0.08, 0.03, 0.05, C.chrome, -0.56 + i * 0.28, -0.2, -0.36); clip.userData.tap = () => fx.sound('tock'); }
    for (let i = 0; i < 8; i++) box(root, 0.006, 0.06, 0.04, '#55575c', 0.752, -0.3, -0.28 + i * 0.08); // vents
    const sw = box(root, 0.08, 0.05, 0.02, C.felt, -0.6, -0.3, 0.455, { glow: true }); press(fx, sw);
    cyl(root, 0.012, 0.5, G.dark, 0.74, -0.55, -0.42, 'y', 6);
    const lp = group(root, 0.5, -0.2, 0.3); cyl(lp, 0.06, 0.05, G.dark, 0, 0, 0, 'y', 14); cyl(lp, 0.045, 0.054, '#cfe6ee', 0, 0, 0, 'y', 14); ring(lp, 0.06, 0.008, C.chrome, 0, 0.026, 0, { rx: Math.PI / 2 });
    tapAll(lp, () => { fx.sound('tock'); lp.position.y = -0.2; fx.tween(lp.position, 'y', -0.14, 110, true); });
    return { fit: 1.9, y: -0.35 };
  },
  // The magnifier lamp: a ring lens on a sprung, jointed arm clamped to the
  // bench, over a pinned photo; tweezers and a swab jar beside.
  magnifier(root, s, fx) {
    box(root, 1.2, 0.04, 0.8, G.white2, 0, -0.5, 0); box(root, 1.2, 0.03, 0.02, G.grey, 0, -0.5, 0.4);
    box(root, 0.45, 0.005, 0.45, '#c9b79c', 0.1, -0.475, 0.05); box(root, 0.37, 0.006, 0.37, '#8f7f67', 0.1, -0.474, 0.05); box(root, 0.3, 0.007, 0.2, '#b9a98c', 0.1, -0.473, 0.02);
    for (const [px, pz] of [[-0.1, -0.15], [0.3, -0.15], [-0.1, 0.25], [0.3, 0.25]]) sphere(root, 0.014, C.red, px, -0.465, pz, 6);
    cyl(root, 0.12, 0.04, G.grey, -0.45, -0.46, -0.25, 'y', 16); cyl(root, 0.05, 0.08, G.dark, -0.45, -0.41, -0.25, 'y', 12);
    const arm = group(root, -0.45, -0.44, -0.25);
    box(arm, 0.04, 0.6, 0.04, G.grey, 0, 0.3, 0, { rz: -0.4 }); cyl(arm, 0.012, 0.44, C.chrome, 0.07, 0.3, 0.03, 'y', 6).rotation.z = -0.4; // the spring
    for (let i = 0; i < 8; i++) ring(arm, 0.016, 0.004, C.chrome, 0.02 + i * 0.016, 0.16 + i * 0.038, 0.03, { rx: Math.PI / 2, rz: -0.4 });
    cyl(arm, 0.04, 0.07, G.dark, 0.115, 0.575, 0, 'z', 10); // the elbow
    box(arm, 0.6, 0.04, 0.04, G.grey, 0.38, 0.55, 0.1, { rz: 0.15, ry: -0.3 });
    cyl(arm, 0.03, 0.06, G.dark, 0.62, 0.5, 0.2, 'z', 10);
    const lens = group(arm, 0.6, 0.45, 0.25);
    cyl(lens, 0.26, 0.06, G.white, 0, 0, 0, 'y', 28);
    cyl(lens, 0.2, 0.065, '#cfe6ee', 0, 0, 0, 'y', 28);
    ring(lens, 0.23, 0.014, '#fff8dc', 0, -0.032, 0, { rx: Math.PI / 2 }).material = mat('#fff8dc', true); // the ring light
    ring(lens, 0.2, 0.008, C.chrome, 0, 0.034, 0, { rx: Math.PI / 2 }); box(lens, 0.06, 0.03, 0.03, G.dark, 0.26, 0, 0); // a switch on the rim
    lens.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(lens.position, 'y', 0.4, 120, true); }; });
    for (const sz of [-1, 1]) box(root, 0.26, 0.006, 0.012, C.chrome, 0.44, -0.475, -0.28 + sz * 0.008, { ry: 0.5 + sz * 0.04 }); // tweezers
    const jar = group(root, -0.2, -0.48, 0.28); pane(jar, 0.1, 0.12, 0.1, 0, 0.06, 0); for (let i = 0; i < 4; i++) { cyl(jar, 0.004, 0.16, G.pine, -0.02 + i * 0.012, 0.09, (i % 2) * 0.02 - 0.01, 'y', 5); sphere(jar, 0.012, G.white, -0.02 + i * 0.012, 0.17, (i % 2) * 0.02 - 0.01, 6); }
    tapAll(jar, () => fx.sound('tock'));
    return { fit: 1.6, y: -0.1 };
  },
  // The lot board behind the stage: a framed baize board, five cards in brass
  // bulldog clips, the house's gold plate, a picture light over it.
  lotboard(root, s, fx) {
    box(root, 1.8, 1.0, 0.06, G.walnut, 0, 0, 0);
    for (const [w, h, x, y] of [[1.86, 0.07, 0, 0.5], [1.86, 0.07, 0, -0.5], [0.07, 1.0, -0.9, 0], [0.07, 1.0, 0.9, 0]]) box(root, w, h, 0.08, G.walnutDark, x, y, 0.01);
    box(root, 1.7, 0.9, 0.01, C.felt, 0, 0, 0.035);
    for (let i = 0; i < 5; i++) {
      const c = group(root, -0.64 + i * 0.32, -0.05, 0.045);
      box(c, 0.26, 0.5, 0.01, G.white, 0, 0, 0); box(c, 0.24, 0.48, 0.004, '#fbfaf6', 0, 0, 0.006);
      box(c, 0.08, 0.04, 0.02, G.gold, 0, 0.26, 0.005); ring(c, 0.022, 0.005, G.gold, 0, 0.29, 0.01); cyl(c, 0.008, 0.02, C.chrome, 0, 0.31, 0.01, 'z', 6);
      box(c, 0.1, 0.06, 0.012, G.night, 0, 0.19, 0.003); // a thumbnail
      for (let j = 0; j < 3; j++) box(c, 0.16, 0.025, 0.012, ['#f3c623', '#2f9e44', '#c9a46c'][j], 0, 0.1 - j * 0.1, 0.003);
      for (let j = 0; j < 3; j++) box(c, 0.12, 0.008, 0.011, G.grey, -0.02, 0.07 - j * 0.1, 0.003);
      c.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(c.rotation, 'z', 0.15, 120, true); }; });
    }
    box(root, 1.2, 0.12, 0.02, G.gold, 0, 0.42, 0.04); for (const sx of [-1, 1]) screw(root, sx * 0.56, 0.42, 0.052, 0.01);
    for (const sx of [-1, 1]) cyl(root, 0.012, 0.2, G.gold, sx * 0.4, 0.6, 0.1, 'z', 6); cyl(root, 0.035, 1.0, G.gold, 0, 0.6, 0.2, 'x', 12); box(root, 0.9, 0.008, 0.03, C.lamp, 0, 0.572, 0.2, { glow: true }); // the picture light
    return { fit: 2.0, y: 0.05 };
  },
  // The mirror floor in the vault: tiles in a steel kerb, gold mirror stands on turntables, the red glass, the lamp.
  grid(root, s, fx) {
    const B = live.board, at = (x, y) => [-0.64 + x * 0.32, -0.64 + y * 0.32];
    box(root, 1.72, 0.04, 1.72, C.iron, 0, -0.335, 0);
    for (const [w, d, x, z] of [[1.76, 0.04, 0, 0.86], [1.76, 0.04, 0, -0.86], [0.04, 1.76, 0.86, 0], [0.04, 1.76, -0.86, 0]]) box(root, w, 0.08, d, C.steel, x, -0.31, z);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const block = B?.blocks.some(([bx, by]) => bx === i && by === j);
      box(root, 0.3, block ? 0.3 : 0.04, 0.3, block ? '#e9e4da' : (i + j) % 2 ? '#3a3d42' : '#4a4e55', at(i, j)[0], block ? -0.17 : -0.3, at(i, j)[1]);
      if (block) { box(root, 0.32, 0.03, 0.32, '#d6d0c4', at(i, j)[0], -0.3, at(i, j)[1]); box(root, 0.32, 0.02, 0.32, '#d6d0c4', at(i, j)[0], -0.02, at(i, j)[1]); } // a plinth: its foot and cap
    }
    const panes = [];
    for (const m of B?.mirrors || []) {
      const [x, z] = at(m.x, m.y);
      const g = group(root, x, -0.1, z);
      cyl(g, 0.11, 0.02, m.fixed ? G.grey : G.goldDark, 0, -0.17, 0, 'y', 16);
      box(g, 0.05, 0.3, 0.05, m.fixed ? G.grey : G.gold, 0, -0.05, 0);
      if (!m.fixed) sphere(g, 0.035, G.gold, 0, 0.26, 0, 8);
      const pn = box(g, 0.32, 0.24, 0.02, '#dfe7ec', 0, 0.12, 0, { ry: m.m === '/' ? Math.PI / 4 : -Math.PI / 4 });
      box(pn, 0.34, 0.02, 0.03, m.fixed ? G.grey : G.gold, 0, 0.125, 0); box(pn, 0.34, 0.02, 0.03, m.fixed ? G.grey : G.gold, 0, -0.125, 0);
      panes.push(pn);
      g.traverse((q) => { q.userData.tap = () => { fx.sound('tock'); fx.tween(g.position, 'y', -0.07, 80, true); }; });
    }
    // (turned in the panel below: the same model follows, without being made again)
    live.update = () => (live.board?.mirrors || []).forEach((m, i) => { if (panes[i]) panes[i].rotation.y = m.m === '/' ? Math.PI / 4 : -Math.PI / 4; });
    if (B) {
      const [fx0, fz0] = at(B.filter[0], B.filter[1]);
      box(root, 0.26, 0.26, 0.02, '#e03131', fx0, -0.12, fz0, { glow: true, ry: Math.PI / 4 });
      cyl(root, 0.08, 0.02, G.dark, fx0, -0.27, fz0, 'y', 12); box(root, 0.03, 0.04, 0.03, G.dark, fx0, -0.25, fz0);
      const [lx, lz] = at(-1, B.lamp);
      const lamp = group(root, lx + 0.1, -0.15, lz);
      cyl(lamp, 0.08, 0.16, G.dark, 0, 0, 0, 'x', 14);
      cyl(lamp, 0.06, 0.01, '#fff3bf', 0.085, 0, 0, 'x', 14).material = mat('#fff3bf', true);
      ring(lamp, 0.08, 0.01, C.chrome, 0.08, 0, 0, { ry: Math.PI / 2 }); box(lamp, 0.04, 0.14, 0.04, G.grey, -0.02, -0.11, 0); box(lamp, 0.14, 0.02, 0.14, G.grey, -0.02, -0.17, 0);
      const [sx, sz] = at(B.sensor[0], B.sensor[1]);
      box(root, 0.14, 0.14, 0.14, s.open ? C.felt : C.red, sx * 0.88, -0.2, sz * 0.88, { glow: true });
      box(root, 0.18, 0.03, 0.18, G.dark, sx * 0.88, -0.275, sz * 0.88);
    }
    return { fit: 2.0, y: -0.2 };
  },
  // The badge board in the lobby: a framed board, six hooks of visitor
  // lanyards with clips and sleeves, a sign-in sheet on its clipboard.
  badges(root, s, fx) {
    box(root, 1.8, 0.9, 0.05, G.white2, 0, 0, 0);
    for (const [w, h, x, y] of [[1.84, 0.04, 0, 0.45], [1.84, 0.04, 0, -0.45], [0.04, 0.9, -0.9, 0], [0.04, 0.9, 0.9, 0]]) box(root, w, h, 0.07, G.grey, x, y, 0.005);
    box(root, 1.7, 0.05, 0.02, G.walnut, 0, 0.3, 0.03); // the hook rail
    const cols = (live.badges || Array(6).fill(null)).map((b) => (b ? COLOR[b.color] : '#9aa0a6'));
    for (let i = 0; i < cols.length; i++) {
      const b = group(root, -0.75 + i * 0.3, 0.3, 0.04);
      cyl(b, 0.015, 0.06, C.chrome, 0, 0, 0, 'z', 8); sphere(b, 0.02, C.chrome, 0, 0, 0.035, 8);
      box(b, 0.03, 0.4, 0.005, cols[i], 0, -0.22, 0.01); box(b, 0.03, 0.4, 0.005, cols[i], 0.012, -0.22, 0.014, { rz: 0.03 });
      box(b, 0.04, 0.05, 0.012, C.chrome, 0, -0.4, 0.014); ring(b, 0.014, 0.004, C.chrome, 0, -0.365, 0.014); // the clip
      box(b, 0.18, 0.24, 0.01, G.white, 0, -0.5, 0.012);
      pane(b, 0.2, 0.26, 0.006, 0, -0.5, 0.02); // the sleeve
      box(b, 0.07, 0.08, 0.012, '#cfd4da', -0.04, -0.5, 0.016); cyl(b, 0.02, 0.014, '#9aa0a6', -0.04, -0.485, 0.017, 'z', 10); // a grey face
      box(b, 0.12, 0.03, 0.012, G.dark, 0, -0.42, 0.016);
      for (let j = 0; j < 2; j++) box(b, 0.07, 0.01, 0.012, G.grey, 0.045, -0.48 - j * 0.03, 0.016);
      box(b, 0.14, 0.02, 0.012, cols[i], 0, -0.59, 0.016);
      b.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(b.rotation, 'z', 0.25, 160, true); }; });
    }
    return { fit: 1.9, y: -0.1 };
  },
  // The catalog on its brass stand, open at the lots, a ribbon down the fold.
  catalog(root, s, fx) {
    cyl(root, 0.2, 0.03, G.goldDark, 0, -0.95, -0.1, 'y', 20); cyl(root, 0.12, 0.03, G.gold, 0, -0.92, -0.1, 'y', 16);
    turned(root, 'cpost', [[0.03, 0], [0.05, 0.04], [0.022, 0.1], [0.022, 0.3], [0.04, 0.33], [0.022, 0.36], [0.022, 0.56], [0.045, 0.6]], G.gold, 0, -0.91, -0.1);
    box(root, 0.7, 0.04, 0.5, G.walnut, 0, -0.3, 0, { rx: -0.4 }); // the rest
    box(root, 0.68, 0.02, 0.46, G.wine, 0, -0.275, 0.008, { rx: -0.4 }); // the cover under the pages
    for (const sx of [-1, 1]) {
      const pg = group(root, sx * 0.17, -0.26, 0.02);
      pg.rotation.x = -0.4;
      box(pg, 0.32, 0.014, 0.44, '#e9e4d6', 0, -0.008, 0, { rz: sx * 0.03 }); // the leaves under
      box(pg, 0.32, 0.01, 0.44, G.white, 0, 0, 0, { rz: sx * 0.06 });
      for (let i = 0; i < 4; i++) { box(pg, 0.12, 0.012, 0.08, '#adb5bd', -0.06, 0.004, -0.15 + i * 0.1); box(pg, 0.1, 0.013, 0.06, ['#5b6b7a', '#7a6b5b', '#6b7a5b', '#7a5b6b'][i], -0.06, 0.004, -0.15 + i * 0.1); }
      for (let i = 0; i < 4; i++) { box(pg, 0.1, 0.012, 0.01, G.dark, 0.08, 0.004, -0.17 + i * 0.1); box(pg, 0.08, 0.012, 0.006, G.grey, 0.07, 0.004, -0.15 + i * 0.1); box(pg, 0.06, 0.012, 0.006, G.grey, 0.06, 0.004, -0.135 + i * 0.1); }
      pg.traverse((m) => { m.userData.tap = () => { fx.sound('pop'); fx.tween(pg.rotation, 'z', sx * -0.4, 160, true); }; });
    }
    box(root, 0.016, 0.004, 0.5, C.red, 0, -0.245, 0.02, { rx: -0.4 }); // the ribbon down the fold
    return { fit: 1.5, y: -0.45 };
  },
  // The care card in its clear sleeve, taped to the crate's side.
  carecard(root, s, fx) {
    box(root, 1.3, 0.9, 0.04, G.pine, 0, 0, -0.03); for (let i = 0; i < 4; i++) box(root, 0.008, 0.9, 0.042, '#b48f58', -0.5 + i * 0.33, 0, -0.03); box(root, 1.3, 0.05, 0.06, G.oak, 0, 0.3, -0.03); // the crate's slats
    box(root, 0.8, 0.55, 0.02, '#e7f5ff', 0, 0, 0);
    box(root, 0.7, 0.45, 0.025, G.white, 0, 0, 0.002);
    pane(root, 0.8, 0.55, 0.008, 0, 0, 0.018);
    for (const [x, y, rz] of [[-0.38, 0.26, 0.78], [0.38, 0.26, -0.78], [-0.38, -0.26, -0.78], [0.38, -0.26, 0.78]]) box(root, 0.16, 0.05, 0.006, '#d9c9a0', x, y, 0.024, { rz }); // tape
    cyl(root, 0.06, 0.03, '#1c7ed6', -0.22, 0.08, 0.02, 'z', 16); ring(root, 0.06, 0.006, G.dark, -0.22, 0.08, 0.036);
    for (let i = 0; i < 3; i++) box(root, 0.3, 0.025, 0.03, '#adb5bd', 0.1, 0.1 - i * 0.08, 0.005);
    box(root, 0.56, 0.006, 0.03, G.dark, 0, -0.13, 0.004); for (let i = 0; i < 14; i++) box(root, 0.006 + (i % 3) * 0.006, 0.06, 0.03, G.dark, -0.2 + i * 0.03, -0.17, 0.004); // a rule and a bar code
    return { fit: 1.1, y: 0 };
  },
  // The colour chart: nine swatches on a card in a ring binder clip.
  colorchart(root, s, fx) {
    box(root, 1.8, 0.9, 0.03, G.white2, 0, 0, -0.03); // the wall
    box(root, 1.4, 0.5, 0.03, G.white, 0, 0, 0); box(root, 1.44, 0.54, 0.01, G.grey, 0, 0, -0.012);
    for (let i = 0; i < 9; i++) { const sw = group(root, -0.6 + i * 0.15, 0.04, 0.003); box(sw, 0.13, 0.26, 0.035, PALETTE[i], 0, 0, 0); box(sw, 0.13, 0.05, 0.036, G.white, 0, -0.155, 0); press(fx, sw); }
    for (const sx of [-1, 1]) { cyl(root, 0.025, 0.012, C.chrome, sx * 0.62, 0.21, 0.016, 'z', 10); cyl(root, 0.012, 0.016, G.dark, sx * 0.62, 0.21, 0.018, 'z', 8); } // eyelets
    for (let i = 0; i < 21; i++) box(root, 0.004, i % 5 ? 0.02 : 0.04, 0.004, G.dark, -0.66 + i * 0.066, -0.225 + (i % 5 ? 0 : 0.01), 0.016); // a ruled edge
    return { fit: 1.5, y: 0 };
  },
  // The four small paintings on the office wall, in their coloured frames,
  // on a picture rail, a little brass plate under each.
  paintings(root, s, fx) {
    box(root, 2.2, 1.0, 0.04, G.white2, 0, 0, -0.05); box(root, 2.2, 0.26, 0.05, G.walnut, 0, -0.63, -0.045); box(root, 2.2, 0.03, 0.07, G.walnutDark, 0, -0.5, -0.04); // the wall and its dado
    box(root, 2.2, 0.04, 0.06, G.gold, 0, 0.42, -0.03); // the picture rail
    (live.frames || ['red', 'blue', 'green', 'yellow'].map((color) => ({ color }))).map((f) => COLOR[f.color]).forEach((c, i) => {
      const p = group(root, -0.78 + i * 0.52, 0, 0);
      for (const sx of [-1, 1]) box(p, 0.004, 0.24, 0.004, G.dark, sx * 0.07, 0.31, -0.02, { rz: sx * 0.3 }); // its wires up to the rail
      box(p, 0.42, 0.42, 0.04, c, 0, 0, 0);
      for (const [w, h, x, y] of [[0.46, 0.03, 0, 0.215], [0.46, 0.03, 0, -0.215], [0.03, 0.46, -0.215, 0], [0.03, 0.46, 0.215, 0]]) box(p, w, h, 0.055, c, x, y, 0.004); // the frame's raised edge
      box(p, 0.34, 0.34, 0.045, '#e9e1cc', 0, 0, 0.003);
      box(p, 0.14, 0.035, 0.008, G.gold, 0, -0.29, -0.02);
      // what is in it, as many as the panel counts: apples, fish, stars, flowers (the panel's 🍎🐟⭐🌸)
      const n = live.frames?.[i]?.count || 0;
      for (let k = 0; k < n; k++) {
        const x = -0.11 + (k % 3) * 0.11, y = 0.11 - Math.floor(k / 3) * 0.11, z = 0.03;
        if (i === 0) { cyl(p, 0.035, 0.012, C.red, x, y, z, 'z', 12); box(p, 0.008, 0.02, 0.01, G.walnut, x, y + 0.04, z); }
        else if (i === 1) { box(p, 0.07, 0.03, 0.012, '#2f6fd6', x - 0.008, y, z); box(p, 0.025, 0.025, 0.012, '#2f6fd6', x + 0.035, y, z, { rz: Math.PI / 4 }); }
        else if (i === 2) { for (const r of [0, 1.26, 2.51]) box(p, 0.012, 0.07, 0.012, G.gold, x, y, z, { rz: r }); }
        else { for (let q = 0; q < 5; q++) { const a = (q / 5) * Math.PI * 2; cyl(p, 0.013, 0.01, '#e64980', x + Math.cos(a) * 0.017, y + Math.sin(a) * 0.017, z, 'z', 8); } cyl(p, 0.01, 0.012, G.gold, x, y, z + 0.002, 'z', 8); }
      }
      p.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(p.rotation, 'z', 0.08, 140, true); }; });
    });
    return { fit: 2.2, y: -0.05 };
  },
  // The curator's note pinned to the wall: lined paper, a curled corner, a brass pin.
  'curator-note': (root, s, fx) => {
    box(root, 1.0, 1.1, 0.03, G.white2, 0, 0, -0.03);
    const n = group(root, 0, 0.36, 0);
    box(n, 0.6, 0.8, 0.02, '#fff9db', 0, -0.36, 0, { rz: 0.04 });
    box(n, 0.1, 0.1, 0.012, '#f1e6b0', 0.262, -0.735, 0.012, { rz: 0.04 + Math.PI / 4 });
    for (let i = 0; i < 5; i++) box(n, 0.4 - (i % 2) * 0.1, 0.02, 0.025, '#495057', -0.02, -0.16 - i * 0.1, 0.005, { rz: 0.04 });
    box(n, 0.2, 0.012, 0.025, '#1c7ed6', 0.12, -0.68, 0.005, { rz: -0.1 }); // a signature's stroke
    cyl(n, 0.03, 0.03, G.gold, 0, 0, 0.02, 'z', 12); sphere(n, 0.022, G.gold, 0, 0, 0.04, 8);
    tapAll(n, () => { fx.sound('tock'); n.rotation.z = 0; fx.tween(n.rotation, 'z', 0.08, 180, true); });
    return { fit: 1.0, y: 0 };
  },
};
function smallCrate(root, fx, wood) {
  box(root, 1.7, 0.04, 0.9, G.dark, 0, -0.6, 0); for (const sx of [-1, 1]) box(root, 0.1, 0.08, 0.6, G.oak, sx * 0.4, -0.54, 0); // the floor and its skids
  const c = group(root, 0, -0.1, 0);
  box(c, 1.2, 0.8, 0.5, wood, 0, 0, 0);
  for (let i = 0; i < 5; i++) box(c, 0.008, 0.8, 0.504, '#a98852', -0.48 + i * 0.24, 0, 0);
  for (let i = 0; i < 4; i++) box(c, 1.22, 0.035, 0.52, G.oak, 0, -0.33 + i * 0.22, 0);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { box(c, 0.08, 0.08, 0.54, C.iron, sx * 0.57, sy * 0.37, 0); cyl(c, 0.01, 0.008, C.chrome, sx * 0.57, sy * 0.37, 0.272, 'z', 6); }
  for (const sx of [-1, 1]) { box(c, 0.012, 0.08, 0.2, G.dark, sx * 0.606, 0.1, 0); ring(c, 0.07, 0.012, '#d8d2c0', sx * 0.62, 0.06, 0, { arc: Math.PI, rz: Math.PI, ry: Math.PI / 2 }); } // rope handles
  box(c, 0.42, 0.24, 0.01, G.white, 0.22, 0.06, 0.256);
  for (let i = 0; i < 3; i++) box(c, 0.32 - i * 0.07, 0.02, 0.011, G.dark, 0.2, 0.13 - i * 0.055, 0.257);
  box(c, 0.2, 0.2, 0.01, '#e7f5ff', -0.35, 0.06, 0.256); pane(c, 0.22, 0.22, 0.006, -0.35, 0.06, 0.264);
  cyl(c, 0.06, 0.1, C.red, -0.35, -0.22, 0.26, 'z', 14, 0.035);
  for (let i = 0; i < 6; i++) cyl(c, 0.01, 0.008, C.ironLight, -0.5 + i * 0.2, 0.404, 0.2, 'y', 6);
  c.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(c.position, 'y', -0.07, 70, true); }; });
  return { fit: 1.5, y: 0 };
}
function climateDial(root, fx, color) {
  box(root, 1.3, 1.7, 0.08, C.steel, 0, -0.15, -0.09); for (const [sx, sy] of [[-0.58, 0.62], [0.58, 0.62], [-0.58, -0.92], [0.58, -0.92]]) cyl(root, 0.035, 0.03, C.ironLight, sx, sy, -0.04, 'z', 6); // the vault door's plate and its bolts
  box(root, 0.9, 0.9, 0.06, G.white2, 0, 0, -0.04);
  for (const [sx, sy] of [[-0.4, 0.4], [0.4, 0.4], [-0.4, -0.4], [0.4, -0.4]]) screw(root, sx, sy, -0.006, 0.014);
  cyl(root, 0.36, 0.06, G.gold, 0, 0, 0, 'z', 32); ring(root, 0.36, 0.016, G.goldDark, 0, 0, 0.03);
  cyl(root, 0.3, 0.065, G.white, 0, 0, 0.003, 'z', 32);
  for (let i = 0; i < 13; i++) { const a = -2.2 + (i * 4.4) / 12; box(root, 0.012, i % 3 ? 0.03 : 0.06, 0.01, G.dark, Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.04, { rz: -a }); }
  for (let i = 0; i < 5; i++) { const a = 0.9 + i * 0.3; box(root, 0.03, 0.012, 0.008, color, Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0.039, { rz: -a }); } // the coloured band (no number)
  const needle = group(root, 0, 0, 0.045);
  box(needle, 0.02, 0.24, 0.01, color, 0, 0.1, 0); box(needle, 0.03, 0.06, 0.01, G.dark, 0, -0.04, 0);
  cyl(root, 0.04, 0.05, G.dark, 0, 0, 0.05, 'z', 14); cyl(root, 0.015, 0.06, G.gold, 0, 0, 0.055, 'z', 8);
  pane(root, 0.5, 0.5, 0.006, 0, 0, 0.07); // the glass
  const knob = group(root, 0, -0.55, 0.05);
  cyl(knob, 0.12, 0.08, G.dark, 0, 0, 0, 'z', 20);
  for (let i = 0; i < 12; i++) box(knob, 0.015, 0.03, 0.09, G.grey, Math.sin(i * 0.52) * 0.12, Math.cos(i * 0.52) * 0.12, 0, { rz: -i * 0.52 });
  box(knob, 0.012, 0.08, 0.01, G.white, 0, 0.06, 0.042);
  knob.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(knob.rotation, 'z', knob.rotation.z - 0.5, 150); fx.tween(needle.rotation, 'z', needle.rotation.z - 0.25, 150); }; });
  box(root, 0.9, 0.3, 0.06, G.white2, 0, -0.55, -0.04);
  for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; box(root, 0.008, 0.03, 0.006, G.dark, Math.sin(a) * 0.17, -0.55 + Math.cos(a) * 0.17, -0.008, { rz: -a }); }
  return { fit: 1.5, y: -0.2 };
}
