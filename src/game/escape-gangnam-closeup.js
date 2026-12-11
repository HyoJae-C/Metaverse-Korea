// The Gangnam gallery's close-ups (Yozi 2026-12-11: "the new rooms have less
// detail"): the puzzle things drawn alone and large in the close-up view, in
// many more pieces than in the room, like the Euljiro room's (game/
// escape-closeup.js, whose boxes, cylinders and number wheels these use).
// Number locks are turned on the thing's own wheels (the desk's drawer, the
// easel's paint box, the paddle terminal, the safe); the rack's handles, the
// crate and the gavel are moved by hand (one drag anywhere on the picture).
// Each: (root, s, fx) → { fit, y }; s: { open, lock, act }.
import { Mesh, SphereGeometry } from 'three';
import { C, mat, geo, box, cyl, group, wheels } from './escape-closeup.js';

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
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(root, 0.045, 0.62, G.walnutDark, sx * 1.0, -0.66, sz * 0.42, 'y', 10, 0.03);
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
  // The wall safe behind the stage: thick door, four wheels, a brass handle;
  // open, the certificate and the seal on its shelf.
  safe(root, s, fx) {
    box(root, 1.3, 1.3, 0.2, C.safeDark, 0, 0, -0.5);
    for (const sx of [-1, 1]) box(root, 0.12, 1.3, 1.0, C.safe, sx * 0.59, 0, 0);
    for (const sy of [-1, 1]) box(root, 1.3, 0.12, 1.0, C.safe, 0, sy * 0.59, 0);
    box(root, 1.06, 0.03, 0.8, C.safeDark, 0, -0.08, -0.02);
    const cert = group(root, 0, -0.06, 0);
    box(cert, 0.42, 0.012, 0.3, G.white, -0.12, 0.01, 0, { ry: 0.12 });
    box(cert, 0.3, 0.013, 0.02, G.gold, -0.12, 0.012, -0.08, { ry: 0.12 });
    cyl(cert, 0.06, 0.03, C.red, 0.25, 0.02, 0.05, 'y', 18);
    cert.visible = !!s.open;
    const door = group(root, -0.53, 0, 0.5);
    box(door, 1.06, 1.06, 0.12, C.safe, 0.53, 0, 0);
    box(door, 0.86, 0.86, 0.02, C.safeDark, 0.53, 0, 0.07);
    for (const sy of [-1, 1]) cyl(door, 0.045, 0.2, C.ironLight, 0, sy * 0.36, 0, 'y', 10);
    for (let i = 0; i < 4; i++) cyl(door, 0.02, 0.02, C.chrome, 0.53 + (i % 2 ? 0.36 : -0.36), i < 2 ? 0.36 : -0.36, 0.08, 'z', 8);
    const handle = group(door, 0.53, 0.12, 0.09);
    cyl(handle, 0.07, 0.08, G.gold, 0, 0, 0, 'z', 16);
    for (let i = 0; i < 4; i++) box(handle, 0.035, 0.42, 0.035, G.gold, 0, 0, 0.05, { rz: (i * Math.PI) / 4 });
    wheels(door, 4, 0.53, -0.26, 0.09, s, fx);
    if (s.open) door.rotation.y = -1.9;
    handle.traverse((m) => { m.userData.tap = () => { fx.sound(s.open ? 'pop' : 'bump'); fx.tween(handle.rotation, 'z', 0.6, 160, true); }; });
    return { fit: 1.6, y: 0 };
  },
  // The restorer's easel: the canvas being mended on it, a palette, brushes
  // in a jar, and the paint box on its tray (its four blanks give the
  // cabinet's numbers: the lock is on the cabinet).
  easel(root, s, fx) {
    for (const sx of [-1, 1]) box(root, 0.06, 2.0, 0.06, G.pine, sx * 0.45, 0, 0, { rz: sx * -0.1 });
    box(root, 0.06, 2.0, 0.06, G.pine, 0, -0.05, -0.45, { rx: 0.25 });
    box(root, 1.1, 0.06, 0.18, G.pine, 0, -0.32, 0.03);
    box(root, 0.5, 0.05, 0.06, G.pine, 0, 0.78, 0.0);
    // The canvas: a 4x4 of colour squares with four bare patches.
    const cv = group(root, 0, 0.25, 0.02);
    box(cv, 0.9, 0.9, 0.03, G.white2, 0, 0, 0);
    const tones = PALETTE;
    for (let i = 0; i < 16; i++) {
      const v = live.squares ? live.squares[i] : 0;
      box(cv, 0.2, 0.2, 0.012, v ? PALETTE[v - 1] : '#efe7d2', -0.33 + (i % 4) * 0.22, 0.33 - Math.floor(i / 4) * 0.22, 0.02);
    }
    // The paint box on the tray.
    const pb = group(root, 0.05, -0.26, 0.05);
    box(pb, 0.62, 0.12, 0.28, G.walnut, 0, 0, 0);
    const lid = group(pb, 0, 0.06, -0.14);
    box(lid, 0.62, 0.03, 0.28, G.walnutDark, 0, 0.015, 0.14);
    lid.rotation.x = -1.6; // (open: only paints in it)
    for (let i = 0; i < 6; i++) box(pb, 0.07, 0.04, 0.14, tones[i], -0.22 + i * 0.09, 0.07, 0);
    pb.traverse((m) => { m.userData.tap = () => fx.sound('pop'); });
    // A palette and a jar of brushes on a stool beside it.
    const stool = group(root, 0.95, -0.6, 0.2);
    cyl(stool, 0.2, 0.04, G.pine, 0, 0.3, 0, 'y', 18);
    for (let i = 0; i < 3; i++) box(stool, 0.03, 0.6, 0.03, G.pine, Math.sin(i * 2.1) * 0.13, 0, Math.cos(i * 2.1) * 0.13);
    cyl(stool, 0.15, 0.015, G.oak, -0.03, 0.33, 0.02, 'y', 18);
    for (let i = 0; i < 5; i++) cyl(stool, 0.022, 0.012, tones[i * 2], -0.1 + i * 0.045, 0.345, 0.05 - (i % 2) * 0.05, 'y', 10);
    cyl(stool, 0.05, 0.12, C.glass || '#cfe6ee', 0.1, 0.38, -0.05, 'y', 12);
    for (let i = 0; i < 4; i++) cyl(stool, 0.007, 0.26, G.walnut, 0.08 + i * 0.012, 0.48, -0.05, 'y', 6);
    return { fit: 2.4, y: 0 };
  },
  // The paddle terminal by the lobby: a kiosk with a screen of paddle
  // numbers and three wheels to block one; blocked, its screen shows 🚫.
  terminal(root, s, fx) {
    box(root, 0.6, 1.1, 0.4, G.white2, 0, -0.35, 0);
    box(root, 0.7, 0.05, 0.5, G.dark, 0, 0.22, 0);
    box(root, 0.66, 0.5, 0.08, G.dark, 0, 0.5, -0.15, { rx: -0.35 });
    const scr = box(root, 0.56, 0.38, 0.02, s.open ? '#7a1f2a' : G.screen, 0, 0.52, -0.1, { rx: -0.35, glow: true });
    for (let i = 0; i < 4; i++) box(root, 0.4 - (i % 2) * 0.12, 0.025, 0.005, s.open ? '#ffb3b3' : G.glow, -0.04, 0.62 - i * 0.07, -0.075 + i * 0.022, { rx: -0.35, glow: true });
    scr.userData.tap = () => fx.sound('tock');
    // A paddle in a holder on its side, the three wheels on the front.
    const pad = group(root, 0.42, 0.2, 0.05);
    cyl(pad, 0.12, 0.02, G.white, 0, 0.18, 0, 'z', 20);
    box(pad, 0.04, 0.3, 0.02, G.walnut, 0, -0.02, 0);
    pad.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(pad.rotation, 'z', 0.4, 150, true); }; });
    wheels(root, 3, 0, 0.0, 0.21, s, fx);
    box(root, 0.5, 0.08, 0.02, G.gold, 0, -0.85, 0.205);
    return { fit: 1.7, y: 0 };
  },
  // The vault's sliding racks: five steel panels with a painting on each and
  // a handle at either end. Pulled (both handles; a drag on the picture),
  // the panels slide out.
  racks(root, s, fx) {
    box(root, 2.0, 0.06, 2.2, C.iron, 0, -0.8, -0.2);
    box(root, 2.0, 0.06, 2.2, C.iron, 0, 0.8, -0.2);
    box(root, 2.0, 1.6, 0.04, C.ironLight, 0, 0, -1.3);
    for (let i = 0; i < 6; i++) box(root, 0.04, 0.02, 2.2, C.steel, -0.75 + i * 0.3, 0.77, -0.2);
    const panels = [];
    for (let i = 0; i < 5; i++) {
      const p = group(root, -0.6 + i * 0.3, 0, -0.2);
      box(p, 0.03, 1.5, 2.0, C.ironLight, 0, 0, 0);
      for (let j = 0; j < 5; j++) box(p, 0.035, 0.012, 2.0, C.steel, 0, -0.6 + j * 0.3, 0);
      box(p, 0.06, 0.06, 0.06, C.steel, 0, 0.76, -0.9);
      painting(p, 0.6, 0.48, 0.03, 0.1 - (i % 2) * 0.25, 0.2 - (i % 3) * 0.2, Math.PI / 2);
      painting(p, 0.5, 0.4, -0.03, -0.2 + (i % 2) * 0.3, -0.5 + (i % 2) * 0.2, -Math.PI / 2);
      cyl(p, 0.022, 0.3, C.chrome, 0, 0, 1.03, 'y', 10);
      panels.push(p);
    }
    box(root, 0.12, 0.08, 0.04, s.open ? C.felt : C.red, 0.9, 0.7, 0.82, { glow: true });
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
    box(cart, 1.6, 0.06, 1.0, C.iron, 0, 0, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(cart, 0.09, 0.06, G.dark, sx * 0.65, -0.12, sz * 0.4, 'x', 14);
    box(cart, 0.04, 0.9, 0.04, C.iron, -0.82, 0.45, 0);
    cyl(cart, 0.025, 1.0, C.iron, -0.82, 0.9, 0, 'z', 8);
    const crate = group(root, 0, -0.05, 0);
    box(crate, 1.3, 0.9, 0.7, G.pine, 0, 0, 0);
    for (let i = 0; i < 4; i++) box(crate, 1.32, 0.04, 0.72, G.oak, 0, -0.38 + i * 0.25, 0);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(crate, 0.1, 0.1, 0.74, C.iron, sx * 0.62, sy * 0.42, 0);
    box(crate, 0.4, 0.22, 0.01, G.white, 0.25, 0.08, 0.356);
    for (let i = 0; i < 3; i++) box(crate, 0.3 - i * 0.06, 0.02, 0.011, G.dark, 0.22, 0.14 - i * 0.05, 0.357);
    cyl(crate, 0.07, 0.11, C.red, -0.35, 0.1, 0.36, 'z', 16, 0.04);
    const lid = box(crate, 1.32, 0.04, 0.72, G.oak, 0, 0.47, 0);
    lid.visible = true;
    const set = (k) => { cart.position.x = k * 0.9; crate.position.x = k * 0.9; crate.position.y = -0.05 + Math.sin(k * Math.PI) * 0.06; };
    set(s.open ? 1 : 0);
    if (s.act && !s.open) fx.pull(crate, set, false);
    else crate.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(crate.position, 'y', crate.position.y + 0.03, 70, true); }; });
    return { fit: 2.2, y: 0 };
  },
  // The auctioneer's lectern: walnut, the house's gold plate, a lamp, the
  // sound block and the gavel; struck (a drag down), it knocks.
  lectern(root, s, fx) {
    box(root, 0.9, 1.1, 0.6, G.walnut, 0, -0.35, 0);
    box(root, 1.0, 0.06, 0.7, G.walnutDark, 0, 0.23, 0, { rx: -0.12 });
    box(root, 0.5, 0.12, 0.01, G.gold, 0, -0.1, 0.305);
    for (const sx of [-1, 1]) box(root, 0.04, 1.1, 0.62, G.walnutDark, sx * 0.47, -0.35, 0);
    cyl(root, 0.012, 0.3, G.gold, -0.35, 0.4, -0.2, 'y', 8);
    cyl(root, 0.07, 0.06, C.felt, -0.35, 0.56, -0.2, 'y', 14, 0.04);
    sphere(root, 0.025, C.lamp, -0.35, 0.52, -0.2, 10);
    box(root, 0.36, 0.01, 0.26, G.white, -0.1, 0.27, 0.0, { rx: -0.12 });
    cyl(root, 0.11, 0.04, G.walnutDark, 0.25, 0.29, 0.05, 'y', 20);
    const arm = group(root, 0.42, 0.3, 0.05);
    cyl(arm, 0.02, 0.32, G.oak, -0.16, 0.0, 0, 'x', 8);
    cyl(arm, 0.055, 0.16, G.walnut, -0.32, 0.0, 0, 'z', 14);
    for (const dz of [-0.06, 0.06]) cyl(arm, 0.058, 0.015, G.gold, -0.32, 0, dz, 'z', 14);
    const set = (k) => { arm.rotation.z = 0.7 - k * 0.7; };
    set(s.open ? 0 : 0);
    arm.rotation.z = s.open ? 0 : 0.7;
    if (s.act && !s.open) fx.pull(arm, set, true);
    else arm.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(arm.rotation, 'z', 0, 90, true); }; });
    return { fit: 1.5, y: 0 };
  },
  // --- The smaller things: each in its own close-up too ---------------------
  // A crate in the lobby (two: tomorrow's and another), its label and climate tag.
  crate1: (root, s, fx) => smallCrate(root, fx, '#c9a46c'),
  crate2: (root, s, fx) => smallCrate(root, fx, '#b8925c'),
  // The shredder over its bin, strips caught in its teeth.
  trash(root, s, fx) {
    cyl(root, 0.42, 0.9, G.grey, 0, -0.35, 0, 'y', 20, 0.36);
    box(root, 1.0, 0.25, 0.5, G.dark, 0, 0.22, 0);
    box(root, 0.7, 0.02, 0.06, '#111', 0, 0.35, 0);
    const led = box(root, 0.05, 0.03, 0.01, s.open ? C.felt : '#ffb300', 0.38, 0.27, 0.255, { glow: true });
    led.userData.tap = () => fx.sound('tock');
    const inks = ['#c0392b', '#2980b9', '#27ae60', '#f1c40f', '#8e44ad', '#e67e22'];
    if (!s.open) for (let i = 0; i < 6; i++) box(root, 0.07, 0.5, 0.005, G.white, -0.22 + i * 0.09, 0.55 + (i % 3) * 0.04, 0, { rz: (i - 2.5) * 0.05 });
    if (!s.open) for (let i = 0; i < 6; i++) box(root, 0.01, 0.5, 0.006, inks[i], -0.255 + i * 0.09, 0.55 + (i % 3) * 0.04, 0, { rz: (i - 2.5) * 0.05 });
    for (let i = 0; i < 9; i++) box(root, 0.04, 0.3, 0.004, G.white2, -0.25 + Math.sin(i * 1.7) * 0.2, -0.25, Math.cos(i * 1.3) * 0.2, { rz: i * 0.4, ry: i });
    return { fit: 1.6, y: 0 };
  },
  // The vault door's two climate dials: a big brass ring, a needle, a scale.
  'dial-temp': (root, s, fx) => climateDial(root, fx, '#e8590c'),
  'dial-hum': (root, s, fx) => climateDial(root, fx, '#1c7ed6'),
  // The CCTV: a camera on its bracket and the little monitor under it.
  cctv(root, s, fx) {
    box(root, 0.08, 0.5, 0.08, G.grey, 0, 0.55, -0.3);
    const cam = group(root, 0, 0.75, -0.1);
    box(cam, 0.3, 0.22, 0.6, G.white2, 0, 0, 0);
    cyl(cam, 0.09, 0.06, G.dark, 0, 0, 0.32, 'z', 18);
    sphere(cam, 0.06, '#334', 0, 0, 0.34, 12);
    box(cam, 0.36, 0.02, 0.66, G.grey, 0, 0.12, 0);
    box(cam, 0.03, 0.03, 0.01, C.red, 0.1, 0.06, 0.305, { glow: true });
    cam.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(cam.rotation, 'y', cam.rotation.y + 0.4, 300, true); }; });
    box(root, 0.9, 0.62, 0.12, G.dark, 0, -0.2, 0);
    box(root, 0.8, 0.5, 0.01, '#2b3a3f', 0, -0.2, 0.065, { glow: true });
    for (let i = 0; i < 4; i++) box(root, 0.38, 0.24, 0.012, ['#3d5257', '#46595e', '#3a4a50', '#4b5f63'][i], (i % 2 ? 0.2 : -0.2), -0.07 - Math.floor(i / 2) * 0.26, 0.07, { glow: true });
    return { fit: 1.5, y: 0.1 };
  },
  // The lab's screen of the vault camera.
  monitor(root, s, fx) {
    box(root, 1.3, 0.8, 0.07, G.dark, 0, 0.2, 0);
    box(root, 1.2, 0.7, 0.01, '#14262e', 0, 0.2, 0.04, { glow: true });
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) box(root, 0.11, 0.11, 0.012, (i + j) % 3 ? '#20414f' : '#2c5a6c', -0.28 + i * 0.13, 0.46 - j * 0.13, 0.045, { glow: true });
    box(root, 0.1, 0.35, 0.06, G.grey, 0, -0.35, -0.05);
    box(root, 0.5, 0.03, 0.3, G.grey, 0, -0.52, 0);
    const kb = box(root, 0.8, 0.03, 0.25, G.dark, 0, -0.5, 0.35);
    kb.userData.tap = () => fx.sound('tock');
    return { fit: 1.6, y: 0 };
  },
  // The UV lamp on the lab bench: a hood with violet tubes, a switch.
  uv(root, s, fx) {
    box(root, 1.6, 0.06, 0.9, G.white2, 0, -0.5, 0);
    for (const sx of [-1, 1]) box(root, 0.06, 0.8, 0.06, G.grey, sx * 0.6, -0.1, -0.3);
    box(root, 1.4, 0.12, 0.5, G.dark, 0, 0.32, -0.1);
    for (let i = 0; i < 3; i++) cyl(root, 0.025, 1.2, s.open ? '#b197fc' : '#5f3dc4', 0, 0.24, -0.25 + i * 0.12, 'x', 10);
    if (s.open) painting(root, 0.6, 0.45, 0, -0.45, 0.05, 0).rotation.x = -Math.PI / 2;
    const sw = box(root, 0.08, 0.12, 0.04, s.open ? C.felt : C.red, 0.7, -0.4, 0.42, { glow: true });
    sw.userData.tap = () => { fx.sound('tock'); fx.tween(sw.position, 'y', -0.43, 80, true); };
    return { fit: 1.8, y: 0 };
  },
  // The lab cabinet: grey steel, two doors, four number wheels on the right
  // door; open, the X-ray films in sleeves.
  cabinet(root, s, fx) {
    box(root, 1.0, 1.7, 0.5, C.cabinet, 0, 0, -0.05);
    box(root, 0.92, 1.6, 0.02, C.cabinetDark, 0, 0, 0.2);
    for (let i = 0; i < 3; i++) box(root, 0.9, 0.02, 0.45, C.steel, 0, -0.5 + i * 0.5, -0.05);
    if (s.open) for (let i = 0; i < 5; i++) box(root, 0.02, 0.35, 0.3, '#33424a', -0.3 + i * 0.12, 0.2, -0.05, { rz: 0.08 });
    for (const sx of [-1, 1]) {
      const d = group(root, sx * 0.48, 0, 0.21);
      box(d, 0.47, 1.6, 0.03, C.cabinet, -sx * 0.235, 0, 0);
      box(d, 0.03, 0.2, 0.04, C.chrome, -sx * 0.42, 0, 0.03);
      if (s.open) d.rotation.y = sx * 1.9;
      d.traverse((m) => { m.userData.tap = () => { if (s.open) fx.sound('pop'); else shake(fx, d); }; });
      if (sx > 0) wheels(d, 4, -0.235, 0.25, 0.03, s, fx);
    }
    return { fit: 2.0, y: 0 };
  },
  // The light box: a white glowing table, films clipped on top.
  lightbox(root, s, fx) {
    box(root, 1.5, 0.12, 0.9, G.grey, 0, -0.3, 0);
    box(root, 1.4, 0.02, 0.8, '#f8f9fa', 0, -0.23, 0, { glow: true });
    for (let i = 0; i < 5; i++) box(root, 0.24, 0.005, 0.32, '#2a3a44', -0.56 + i * 0.28, -0.215, 0, { ry: (i - 2) * 0.04 });
    for (const sx of [-1, 1]) box(root, 0.06, 0.6, 0.06, G.grey, sx * 0.65, -0.65, 0);
    const clip = box(root, 0.08, 0.03, 0.04, C.chrome, 0, -0.2, -0.38);
    clip.userData.tap = () => fx.sound('tock');
    return { fit: 1.7, y: -0.2 };
  },
  // The magnifier lamp: a ring lens on a jointed arm over a pinned photo.
  magnifier(root, s, fx) {
    box(root, 1.2, 0.04, 0.8, G.white2, 0, -0.5, 0);
    box(root, 0.45, 0.005, 0.45, '#c9b79c', 0.1, -0.475, 0.05);
    cyl(root, 0.12, 0.04, G.grey, -0.45, -0.46, -0.25, 'y', 16);
    const arm = group(root, -0.45, -0.44, -0.25);
    box(arm, 0.04, 0.6, 0.04, G.grey, 0, 0.3, 0, { rz: -0.4 });
    box(arm, 0.6, 0.04, 0.04, G.grey, 0.38, 0.55, 0.1, { rz: 0.15, ry: -0.3 });
    const lens = group(arm, 0.6, 0.45, 0.25);
    cyl(lens, 0.26, 0.06, G.white, 0, 0, 0, 'y', 28);
    cyl(lens, 0.2, 0.065, '#cfe6ee', 0, 0, 0, 'y', 28);
    lens.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(lens.position, 'y', 0.4, 120, true); }; });
    return { fit: 1.6, y: -0.1 };
  },
  // The lot board behind the stage: five cards in brass clips.
  lotboard(root, s, fx) {
    box(root, 1.8, 1.0, 0.06, G.walnut, 0, 0, 0);
    box(root, 1.7, 0.9, 0.01, C.felt, 0, 0, 0.035);
    for (let i = 0; i < 5; i++) {
      const c = group(root, -0.64 + i * 0.32, -0.05, 0.045);
      box(c, 0.26, 0.5, 0.01, G.white, 0, 0, 0);
      box(c, 0.08, 0.04, 0.02, G.gold, 0, 0.26, 0.005);
      for (let j = 0; j < 3; j++) box(c, 0.16, 0.025, 0.012, ['#f3c623', '#2f9e44', '#c9a46c'][j], 0, 0.1 - j * 0.1, 0.003);
      c.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(c.rotation, 'z', 0.15, 120, true); }; });
    }
    box(root, 1.2, 0.12, 0.02, G.gold, 0, 0.42, 0.04);
    return { fit: 1.9, y: 0 };
  },
  // The mirror floor in the vault: tiles, gold mirror stands, the red glass, the lamp.
  grid(root, s, fx) {
    const B = live.board, at = (x, y) => [-0.64 + x * 0.32, -0.64 + y * 0.32];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const block = B?.blocks.some(([bx, by]) => bx === i && by === j);
      box(root, 0.3, block ? 0.3 : 0.04, 0.3, block ? '#e9e4da' : (i + j) % 2 ? '#3a3d42' : '#4a4e55', at(i, j)[0], block ? -0.17 : -0.3, at(i, j)[1]);
    }
    const panes = [];
    for (const m of B?.mirrors || []) {
      const [x, z] = at(m.x, m.y);
      const g = group(root, x, -0.1, z);
      box(g, 0.05, 0.3, 0.05, m.fixed ? G.grey : G.gold, 0, -0.05, 0);
      panes.push(box(g, 0.32, 0.24, 0.02, '#dfe7ec', 0, 0.12, 0, { ry: m.m === '/' ? Math.PI / 4 : -Math.PI / 4 }));
      g.traverse((q) => { q.userData.tap = () => { fx.sound('tock'); fx.tween(g.position, 'y', -0.07, 80, true); }; });
    }
    // (turned in the panel below: the same model follows, without being made again)
    live.update = () => (live.board?.mirrors || []).forEach((m, i) => { if (panes[i]) panes[i].rotation.y = m.m === '/' ? Math.PI / 4 : -Math.PI / 4; });
    if (B) {
      const [fx0, fz0] = at(B.filter[0], B.filter[1]);
      box(root, 0.26, 0.26, 0.02, '#e03131', fx0, -0.12, fz0, { glow: true, ry: Math.PI / 4 });
      const [lx, lz] = at(-1, B.lamp);
      const lamp = group(root, lx + 0.1, -0.15, lz);
      cyl(lamp, 0.08, 0.16, G.dark, 0, 0, 0, 'x', 14);
      cyl(lamp, 0.06, 0.01, '#fff3bf', 0.085, 0, 0, 'x', 14);
      const [sx, sz] = at(B.sensor[0], B.sensor[1]);
      box(root, 0.14, 0.14, 0.14, s.open ? C.felt : C.red, sx * 0.88, -0.2, sz * 0.88, { glow: true });
    }
    return { fit: 2.0, y: -0.2 };
  },
  // The badge board in the lobby: six hooks of visitor lanyards.
  badges(root, s, fx) {
    box(root, 1.8, 0.9, 0.05, G.white2, 0, 0, 0);
    const cols = (live.badges || Array(6).fill(null)).map((b) => (b ? COLOR[b.color] : '#9aa0a6'));
    for (let i = 0; i < cols.length; i++) {
      const b = group(root, -0.75 + i * 0.3, 0.3, 0.04);
      cyl(b, 0.015, 0.06, C.chrome, 0, 0, 0, 'z', 8);
      box(b, 0.03, 0.4, 0.005, cols[i], 0, -0.22, 0.01);
      box(b, 0.18, 0.24, 0.01, G.white, 0, -0.5, 0.012);
      box(b, 0.12, 0.03, 0.012, G.dark, 0, -0.45, 0.016);
      b.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(b.rotation, 'z', 0.25, 160, true); }; });
    }
    return { fit: 1.9, y: -0.1 };
  },
  // The catalog on its stand, open at the lots.
  catalog(root, s, fx) {
    box(root, 0.7, 0.04, 0.5, G.walnut, 0, -0.3, 0, { rx: -0.4 });
    for (const sx of [-1, 1]) {
      const pg = group(root, sx * 0.17, -0.26, 0.02);
      pg.rotation.x = -0.4;
      box(pg, 0.32, 0.01, 0.44, G.white, 0, 0, 0, { rz: sx * 0.06 });
      for (let i = 0; i < 4; i++) box(pg, 0.12, 0.012, 0.08, '#adb5bd', -0.06, 0.004, -0.15 + i * 0.1);
      for (let i = 0; i < 4; i++) box(pg, 0.1, 0.012, 0.01, G.dark, 0.08, 0.004, -0.15 + i * 0.1);
      pg.traverse((m) => { m.userData.tap = () => { fx.sound('pop'); fx.tween(pg.rotation, 'z', sx * -0.4, 160, true); }; });
    }
    cyl(root, 0.03, 0.6, G.walnutDark, 0, -0.65, -0.1, 'y', 10);
    return { fit: 1.2, y: -0.3 };
  },
  // The care card in its sleeve, on the crate's side.
  carecard(root, s, fx) {
    box(root, 0.8, 0.55, 0.02, '#e7f5ff', 0, 0, 0);
    box(root, 0.7, 0.45, 0.025, G.white, 0, 0, 0.002);
    cyl(root, 0.06, 0.03, '#1c7ed6', -0.22, 0.08, 0.02, 'z', 16);
    for (let i = 0; i < 3; i++) box(root, 0.3, 0.025, 0.03, '#adb5bd', 0.1, 0.1 - i * 0.08, 0.005);
    return { fit: 0.9, y: 0 };
  },
  // The colour chart: nine numbered swatches.
  colorchart(root, s, fx) {
    box(root, 1.4, 0.5, 0.03, G.white, 0, 0, 0);
    for (let i = 0; i < 9; i++) { const sw = box(root, 0.13, 0.26, 0.035, PALETTE[i], -0.6 + i * 0.15, 0.04, 0.003); sw.userData.tap = () => fx.sound('tock'); }
    return { fit: 1.4, y: 0 };
  },
  // The four small paintings on the office wall, in their coloured frames.
  paintings(root, s, fx) {
    box(root, 2.2, 1.0, 0.04, G.white2, 0, 0, -0.05);
    (live.frames || ['red', 'blue', 'green', 'yellow'].map((color) => ({ color }))).map((f) => COLOR[f.color]).forEach((c, i) => {
      const p = group(root, -0.78 + i * 0.52, 0, 0);
      box(p, 0.42, 0.42, 0.04, c, 0, 0, 0);
      box(p, 0.34, 0.34, 0.045, '#e9e1cc', 0, 0, 0.003);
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
    return { fit: 2.2, y: 0 };
  },
  // The curator's note pinned to the wall.
  'curator-note': (root, s, fx) => {
    box(root, 0.6, 0.8, 0.02, '#fff9db', 0, 0, 0, { rz: 0.04 });
    cyl(root, 0.03, 0.03, C.red, 0, 0.36, 0.02, 'z', 12);
    for (let i = 0; i < 5; i++) box(root, 0.4 - (i % 2) * 0.1, 0.02, 0.025, '#495057', -0.02, 0.2 - i * 0.1, 0.005, { rz: 0.04 });
    return { fit: 0.9, y: 0 };
  },
};
function smallCrate(root, fx, wood) {
  const c = group(root, 0, -0.1, 0);
  box(c, 1.2, 0.8, 0.5, wood, 0, 0, 0);
  for (let i = 0; i < 4; i++) box(c, 1.22, 0.035, 0.52, G.oak, 0, -0.33 + i * 0.22, 0);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) box(c, 0.08, 0.08, 0.54, C.iron, sx * 0.57, sy * 0.37, 0);
  box(c, 0.42, 0.24, 0.01, G.white, 0.22, 0.06, 0.256);
  for (let i = 0; i < 3; i++) box(c, 0.32 - i * 0.07, 0.02, 0.011, G.dark, 0.2, 0.13 - i * 0.055, 0.257);
  box(c, 0.2, 0.2, 0.01, '#e7f5ff', -0.35, 0.06, 0.256);
  cyl(c, 0.06, 0.1, C.red, -0.35, -0.22, 0.26, 'z', 14, 0.035);
  c.traverse((m) => { m.userData.tap = () => { fx.sound('bump'); fx.tween(c.position, 'y', -0.07, 70, true); }; });
  return { fit: 1.5, y: 0 };
}
function climateDial(root, fx, color) {
  box(root, 0.9, 0.9, 0.06, G.white2, 0, 0, -0.04);
  cyl(root, 0.36, 0.06, G.gold, 0, 0, 0, 'z', 32);
  cyl(root, 0.3, 0.065, G.white, 0, 0, 0.003, 'z', 32);
  for (let i = 0; i < 13; i++) { const a = -2.2 + (i * 4.4) / 12; box(root, 0.012, i % 3 ? 0.03 : 0.06, 0.01, G.dark, Math.sin(a) * 0.25, Math.cos(a) * 0.25, 0.04, { rz: -a }); }
  const needle = group(root, 0, 0, 0.045);
  box(needle, 0.02, 0.24, 0.01, color, 0, 0.1, 0);
  cyl(root, 0.04, 0.05, G.dark, 0, 0, 0.05, 'z', 14);
  const knob = group(root, 0, -0.55, 0.05);
  cyl(knob, 0.12, 0.08, G.dark, 0, 0, 0, 'z', 20);
  for (let i = 0; i < 12; i++) box(knob, 0.015, 0.03, 0.09, G.grey, Math.sin(i * 0.52) * 0.12, Math.cos(i * 0.52) * 0.12, 0, { rz: -i * 0.52 });
  knob.traverse((m) => { m.userData.tap = () => { fx.sound('tock'); fx.tween(knob.rotation, 'z', knob.rotation.z - 0.5, 150); fx.tween(needle.rotation, 'z', needle.rotation.z - 0.25, 150); }; });
  box(root, 0.9, 0.3, 0.06, G.white2, 0, -0.55, -0.04);
  return { fit: 1.2, y: -0.2 };
}
