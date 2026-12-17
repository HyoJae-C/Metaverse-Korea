// "The Moon of Seoul": the puzzle things drawn alone and large in the
// close-up view (game/escape-closeup.js, whose boxes and cylinders these
// use). No clue is drawn on a model: what a team must read comes from the
// server and is shown in the panel under it.
// Yozi 2026-12-14 (the detail rule, after the secret study's furniture): a
// thing has the parts a real one has (hinges, vents, screws, a handle), the
// parts that move do move when tapped, and steel, brass, glass, cloth and
// paper read apart. Nothing here decides anything.
// Each: (root, s, fx) → { fit, y }; s: { open }.
import { BoxGeometry, CylinderGeometry, DoubleSide, LatheGeometry, Mesh, MeshLambertMaterial, OctahedronGeometry, SphereGeometry, TorusGeometry, Vector2 } from 'three';
import { C, mat, geo, box, cyl, group, sign } from './escape-closeup.js';

const J = {
  navy: '#1c2540', navy2: '#141a2e', gold: '#d8b25a', goldDark: '#a8842f', glass: '#cfe6ee', locker: '#5c7f8f', locker2: '#48687a', lockerDark: '#35505e',
  van: '#2b2f36', vanLight: '#3b4049', screen: '#0c1a12', green: '#54e08a', amber: '#ffd43b', tiger: '#e0962f', tigerDark: '#b86f1c', gem: '#bfe9ff',
  rope: '#d8d2c0', wood: '#5a3a24', woodLight: '#8a623c', paper: '#efe7d2', cork: '#b8925e', corkDark: '#a07c4c', uniform: '#3f6fa8', uniformDark: '#2f5687',
  velvet: '#5a2a30', velvetDark: '#42191f', rubber: '#1b1c1f', slat: '#9aa3ad', slatDark: '#7d8791', hazard: '#f5c518', beige: '#cfc7b4', beigeDark: '#a9a08a', cream: '#f4f2ee',
};
const WIRE = ['#d8452f', '#2f6fd6', '#2f8f4b', '#e3b341', '#f4f2ee'];
const blob = (g, r, color, x, y, z, sc = [1, 1, 1], glow = false) => { const m = new Mesh(geo(`js${r}`, () => new SphereGeometry(r, 18, 12)), mat(color, glow)); m.position.set(x, y, z); m.scale.set(...sc); g.add(m); return m; };
const stone = (g, r, x, y, z) => { const m = new Mesh(geo(`jo${r}`, () => new OctahedronGeometry(r)), mat(J.gem, true)); m.position.set(x, y, z); m.scale.y = 1.3; g.add(m); return m; };
const ring = (g, r, t, color, x, y, z, o = {}) => {
  const m = new Mesh(geo(`jt${r},${t},${o.arc || 0}`, () => new TorusGeometry(r, t, 8, 28, o.arc || Math.PI * 2)), mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
// A turned shape (a column, a knob, a sack): its outline spun round.
const turned = (g, key, pts, color, x, y, z, o = {}) => {
  const m = new Mesh(geo(`jl${key}`, () => new LatheGeometry(pts.map(([r, h]) => new Vector2(r, h)), 18)), o.side ? sided(color) : mat(color));
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.rz) m.rotation.z = o.rz;
  g.add(m);
  return m;
};
const sidedMats = new Map();
const sided = (color) => { if (!sidedMats.has(color)) sidedMats.set(color, new MeshLambertMaterial({ color, side: DoubleSide })); return sidedMats.get(color); };
const glassMat = new MeshLambertMaterial({ color: '#d7ecf2', transparent: true, opacity: 0.2, depthWrite: false });
const pane = (g, w, h, d, x, y, z) => { const b = new Mesh(geo(`jb${w},${h},${d}`, () => new BoxGeometry(w, h, d)), glassMat); b.position.set(x, y, z); g.add(b); return b; };
// A cone or a tapered drum (cyl with two radii, top first).
const taper = (g, r1, r2, h, color, x, y, z, o = {}) => { const m = new Mesh(geo(`jc${r1},${r2},${h}`, () => new CylinderGeometry(r1, r2, h, o.seg || 16)), mat(color, o.glow)); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; g.add(m); return m; };
const torchMat = new MeshLambertMaterial({ color: '#fff3b0', emissive: '#fff3b0', emissiveIntensity: 1, transparent: true, opacity: 0.4, depthWrite: false });
const tapAll = (obj, fn) => obj.traverse((m) => { m.userData.tap = fn; });
// A screw head, facing +z.
const screw = (g, x, y, z, r = 0.014) => cyl(g, r, 0.008, C.chrome, x, y, z, 'z', 8);
// A press: a key or a button that goes in and comes back.
const press = (fx, part, axis = 'z', by = -0.012, snd = 'tock') => { const base = part.position[axis]; tapAll(part, () => { fx.sound(snd); part.position[axis] = base; fx.tween(part.position, axis, base + by, 70, true); }); };

export const MODELS = {
  // A row of staff lockers; the middle one has a dial of four shapes. Open: the uniform on its hanger, the card on the shelf.
  locker(root, s, fx) {
    box(root, 2.0, 0.08, 0.56, C.iron, 0, -0.99, 0); // the plinth
    for (const fx_ of [-0.9, -0.3, 0.3, 0.9]) box(root, 0.06, 0.05, 0.5, C.black, fx_, -1.05, 0);
    box(root, 1.96, 0.04, 0.56, J.lockerDark, 0, 0.97, 0); // the top, sloped trim
    box(root, 1.96, 0.1, 0.04, J.lockerDark, 0, 0.92, 0.27);
    // on top: a cardboard box, a hard hat
    box(root, 0.5, 0.26, 0.36, '#b88a55', -0.55, 1.12, -0.02, { ry: 0.12 }); box(root, 0.52, 0.02, 0.1, '#d9c9a0', -0.55, 1.25, -0.02, { ry: 0.12 });
    blob(root, 0.15, J.amber, 0.6, 1.02, 0, [1, 0.75, 1.1]); box(root, 0.34, 0.02, 0.42, J.amber, 0.6, 1.0, 0.04);
    const doorOf = (dx, mine) => {
      if (mine && s.open) { // open: a hollow box, so what hangs inside shows
        box(root, 0.62, 1.9, 0.02, J.lockerDark, dx, 0, -0.24); box(root, 0.62, 0.03, 0.5, J.locker, dx, 0.935, 0); box(root, 0.62, 0.03, 0.5, J.locker, dx, -0.935, 0);
        for (const sx of [-1, 1]) box(root, 0.02, 1.9, 0.5, J.locker2, dx + sx * 0.3, 0, 0);
      } else {
        box(root, 0.62, 1.9, 0.5, mine ? J.locker : J.locker2, dx, 0, 0);
        box(root, 0.56, 1.84, 0.02, C.black, dx, 0, 0.245); // the dark gap round the door
      }
      const door = group(root, dx - 0.29, 0, 0.26);
      box(door, 0.58, 1.86, 0.025, mine ? J.locker : J.locker2, 0.29, 0, 0);
      box(door, 0.5, 1.78, 0.006, mine ? '#668b9b' : '#507283', 0.29, 0, 0.016); // the pressed panel
      for (let i = 0; i < 5; i++) box(door, 0.3, 0.018, 0.012, J.lockerDark, 0.29, 0.74 - i * 0.045, 0.02, { rx: 0.5 }); // louvres
      for (let i = 0; i < 3; i++) box(door, 0.3, 0.018, 0.012, J.lockerDark, 0.29, -0.7 - i * 0.045, 0.02, { rx: 0.5 });
      box(door, 0.2, 0.07, 0.008, C.chrome, 0.29, 0.5, 0.02); box(door, 0.17, 0.045, 0.004, J.cream, 0.29, 0.5, 0.026); // the name card
      for (const hy of [0.7, 0, -0.7]) cyl(door, 0.012, 0.12, C.ironLight, 0.0, hy, 0.01, 'y', 8); // hinges
      return door;
    };
    for (const dx of [-0.64, 0.64]) {
      const d = doorOf(dx, false);
      box(d, 0.03, 0.16, 0.03, C.chrome, 0.5, 0, 0.03); box(d, 0.05, 0.05, 0.02, C.ironLight, 0.5, -0.12, 0.03);
      ring(d, 0.03, 0.008, C.chrome, 0.5, -0.17, 0.035); box(d, 0.06, 0.05, 0.025, C.brass, 0.5, -0.215, 0.035); // a padlock
      tapAll(d, () => { fx.sound('bump'); d.rotation.y = 0; fx.tween(d.rotation, 'y', -0.05, 70, true); });
    }
    const door = doorOf(0, true);
    box(door, 0.26, 0.11, 0.02, C.brass, 0.36, 0.05, 0.022); // the dial plate: four windows
    for (let i = 0; i < 4; i++) { box(door, 0.046, 0.07, 0.012, C.black, 0.27 + i * 0.06, 0.05, 0.034); cyl(door, 0.026, 0.04, J.cream, 0.27 + i * 0.06, 0.05, 0.03, 'x', 12); }
    for (const [sx, sy] of [[0.245, 0.095], [0.475, 0.095], [0.245, 0.005], [0.475, 0.005]]) screw(door, sx, sy, 0.034, 0.008);
    const handle = group(door, 0.5, -0.12, 0.03);
    box(handle, 0.035, 0.14, 0.03, C.chrome, 0, 0, 0); box(handle, 0.05, 0.03, 0.05, C.chrome, 0, 0.055, 0.012);
    if (s.open) {
      door.rotation.y = -1.9;
      box(root, 0.56, 0.02, 0.44, C.ironLight, 0, 0.56, 0); // the shelf
      cyl(root, 0.012, 0.54, C.chrome, 0, 0.44, 0, 'x', 8); // the rail
      // the staff card on its lanyard
      box(root, 0.16, 0.012, 0.1, J.cream, 0.1, 0.578, 0.1, { ry: 0.3 }); box(root, 0.06, 0.014, 0.05, J.uniform, 0.07, 0.58, 0.09, { ry: 0.3 });
      ring(root, 0.07, 0.006, '#c0392b', -0.02, 0.575, 0.12, { rx: Math.PI / 2 });
      box(root, 0.2, 0.08, 0.16, '#3a3d42', -0.14, 0.61, -0.06, { ry: -0.2 }); // a folded cap
      // the uniform on a hanger
      ring(root, 0.035, 0.006, C.chrome, 0, 0.42, 0.02, { arc: Math.PI * 1.4, rz: -0.6 });
      box(root, 0.4, 0.02, 0.03, J.woodLight, 0, 0.36, 0.02);
      box(root, 0.4, 0.66, 0.1, J.uniform, 0, 0.02, 0.02); box(root, 0.012, 0.66, 0.104, J.uniformDark, 0, 0.02, 0.02); // the zip
      for (const sx of [-1, 1]) { box(root, 0.11, 0.56, 0.09, J.uniform, sx * 0.24, 0.06, 0.02, { rz: sx * 0.1 }); box(root, 0.14, 0.05, 0.11, J.uniformDark, sx * 0.1, 0.34, 0.03, { rz: sx * -0.5 }); box(root, 0.115, 0.04, 0.094, J.uniformDark, sx * 0.268, -0.2, 0.02, { rz: sx * 0.1 }); }
      box(root, 0.1, 0.035, 0.006, J.cream, 0.1, 0.2, 0.074); box(root, 0.14, 0.12, 0.006, J.uniformDark, -0.1, 0.02, 0.074); // name tag, pocket
      for (const sx of [-1, 1]) { box(root, 0.13, 0.12, 0.3, C.black, sx * 0.1, -0.86, 0.02); box(root, 0.13, 0.26, 0.14, C.black, sx * 0.1, -0.76, -0.07); } // boots
    } else {
      tapAll(door, () => { fx.sound('bump'); handle.rotation.z = 0; fx.tween(handle.rotation, 'z', -0.5, 90, true); });
    }
    return { fit: 2.5, y: 0.05 };
  },
  // The roster board: a cork board, the week's sheet, four pinned cards (their marks: the panel).
  roster(root, s, fx) {
    box(root, 1.96, 1.26, 0.05, J.wood, 0, 0, 0);
    for (const [w, h, x, y] of [[1.96, 0.07, 0, 0.6], [1.96, 0.07, 0, -0.6], [0.07, 1.26, -0.95, 0], [0.07, 1.26, 0.95, 0]]) box(root, w, h, 0.07, J.woodLight, x, y, 0.01);
    box(root, 1.82, 1.12, 0.02, J.cork, 0, 0, 0.03);
    for (let i = 0; i < 26; i++) box(root, 0.03, 0.02, 0.002, J.corkDark, -0.85 + ((i * 37) % 170) / 100, -0.5 + ((i * 53) % 100) / 100, 0.041); // cork flecks
    // the week's sheet: a printed table (no names: lines and blocks)
    sign(fx, root, 0.96, 0.8, (g, W, H) => {
      g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#27324a'; g.fillRect(0, 0, W, H * 0.12);
      g.strokeStyle = '#8a7a5a'; g.lineWidth = 1;
      for (let r = 1; r < 8; r++) { g.beginPath(); g.moveTo(0, H * (0.12 + r * 0.11)); g.lineTo(W, H * (0.12 + r * 0.11)); g.stroke(); }
      for (let c = 1; c < 6; c++) { g.beginPath(); g.moveTo(W * c / 6, H * 0.12); g.lineTo(W * c / 6, H); g.stroke(); }
      g.fillStyle = '#b9c7e6'; for (let k = 0; k < 14; k++) g.fillRect(W * (((k * 5) % 6) / 6) + 3, H * (0.12 + ((k * 3) % 8) * 0.11) + 3, W / 6 - 6, H * 0.11 - 6);
    }, -0.34, 0.02, 0.046);
    for (const [px, py] of [[-0.78, 0.38], [0.1, 0.38]]) blob(root, 0.02, C.red, px, py, 0.06);
    for (let i = 0; i < 4; i++) {
      const card = group(root, 0.44 + (i % 2) * 0.27, 0.2 - Math.floor(i / 2) * 0.32, 0.046);
      card.rotation.z = (i - 1.5) * 0.05;
      box(card, 0.22, 0.24, 0.01, J.cream, 0, 0, 0); box(card, 0.22, 0.05, 0.012, ['#d8452f', '#2f6fd6', '#2f8f4b', '#e3b341'][i], 0, 0.095, 0);
      blob(card, 0.02, ['#2f6fd6', '#c0392b', '#e3b341', '#2f8f4b'][i], 0, 0.1, 0.018);
      tapAll(card, () => { fx.sound('tock'); fx.tween(card.rotation, 'z', (i - 1.5) * 0.05 + 0.14, 120, true); });
    }
    box(root, 0.2, 0.2, 0.006, '#fff3a6', -0.7, -0.4, 0.046, { rz: -0.08 }); box(root, 0.18, 0.18, 0.006, '#ffc9de', 0.86 - 0.1, -0.44, 0.046, { rz: 0.1 }); // sticky notes
    for (let i = 0; i < 3; i++) { cyl(root, 0.008, 0.05, C.chrome, -0.2 + i * 0.12, -0.66, 0.05, 'z', 6); ring(root, 0.025, 0.005, C.brass, -0.2 + i * 0.12, -0.7, 0.06); box(root, 0.014, 0.07, 0.006, C.brass, -0.2 + i * 0.12, -0.76, 0.06); } // keys under the board
    box(root, 0.5, 0.025, 0.06, J.woodLight, -0.14, -0.655, 0.03);
    cyl(root, 0.004, 0.3, J.rope, 0.9, -0.2, 0.05, 'y', 4); cyl(root, 0.012, 0.16, '#2f6fd6', 0.9, -0.42, 0.05, 'y', 8); // a pen on a string
    return { fit: 2.2, y: -0.05 };
  },
  // The camera rack: recorders with lamps, a patch panel, a sticker inside the door.
  rack(root, s, fx) {
    box(root, 0.96, 1.96, 0.76, C.iron, 0, 0, -0.02);
    box(root, 0.86, 1.84, 0.04, C.black, 0, 0, 0.345);
    for (const sx of [-1, 1]) { box(root, 0.035, 1.84, 0.03, C.ironLight, sx * 0.415, 0, 0.37); for (let i = 0; i < 12; i++) cyl(root, 0.008, 0.01, C.black, sx * 0.415, 0.85 - i * 0.155, 0.386, 'z', 6); } // the rails and their holes
    for (const [cx, cz] of [[-0.4, 0.3], [0.4, 0.3], [-0.4, -0.34], [0.4, -0.34]]) { cyl(root, 0.05, 0.04, C.black, cx, -1.02, cz, 'x', 12); box(root, 0.06, 0.05, 0.06, C.ironLight, cx, -0.985, cz); } // casters
    const lamps = [];
    for (let i = 0; i < 4; i++) {
      const y = 0.72 - i * 0.3, u = group(root, 0, y, 0.37);
      box(u, 0.78, 0.25, 0.03, '#26282c', 0, 0, 0); box(u, 0.78, 0.012, 0.034, C.ironLight, 0, 0.12, 0);
      for (const sx of [-1, 1]) { box(u, 0.04, 0.2, 0.05, C.ironLight, sx * 0.35, 0, 0.012); screw(u, sx * 0.35, 0.08, 0.04, 0.009); screw(u, sx * 0.35, -0.08, 0.04, 0.009); } // the ears, with handles
      for (let j = 0; j < 4; j++) lamps.push(box(u, 0.028, 0.028, 0.01, (i + j) % 3 ? J.green : J.amber, -0.26 + j * 0.06, 0.06, 0.02, { glow: true }));
      box(u, 0.3, 0.045, 0.012, C.black, 0.1, 0.055, 0.02); box(u, 0.28, 0.006, 0.014, C.ironLight, 0.1, 0.055, 0.021); // the disc slot
      for (let v = 0; v < 9; v++) box(u, 0.012, 0.07, 0.008, C.black, -0.26 + v * 0.03, -0.05, 0.018); // vents
      cyl(u, 0.03, 0.02, C.ironLight, 0.2, -0.05, 0.025, 'z', 14); box(u, 0.006, 0.03, 0.006, J.cream, 0.2, -0.04, 0.037);
    }
    // the patch panel and its leads
    const pp = group(root, 0, -0.5, 0.37);
    box(pp, 0.78, 0.14, 0.03, C.ironLight, 0, 0, 0);
    for (let k = 0; k < 8; k++) { box(pp, 0.06, 0.05, 0.012, C.black, -0.3 + k * 0.086, 0.01, 0.018); if (k % 3 !== 1) { const c = WIRE[k % 5]; box(pp, 0.04, 0.035, 0.05, c, -0.3 + k * 0.086, 0.01, 0.04); ring(pp, 0.09 + (k % 3) * 0.02, 0.009, c, -0.3 + k * 0.086, -0.08 - (k % 3) * 0.02, 0.06, { arc: Math.PI, rz: Math.PI, ry: Math.PI / 2 }); } }
    box(root, 0.78, 0.2, 0.02, '#1f2023', 0, -0.76, 0.365); for (let v = 0; v < 14; v++) box(root, 0.03, 0.14, 0.006, C.black, -0.34 + v * 0.052, -0.76, 0.377); // the fan grille
    // the glass door, swung open, the sticker inside it
    const door = group(root, 0.48, 0, 0.4);
    door.rotation.y = 1.9;
    for (const [w, h, x, y] of [[0.94, 0.05, -0.47, 0.95], [0.94, 0.05, -0.47, -0.95], [0.05, 1.94, -0.025, 0], [0.05, 1.94, -0.915, 0]]) box(door, w, h, 0.03, C.iron, x, y, 0);
    pane(door, 0.86, 1.86, 0.01, -0.47, 0, 0);
    box(door, 0.24, 0.14, 0.004, '#fff7c2', -0.5, -0.3, -0.012, { rz: 0.06 }); box(door, 0.24, 0.03, 0.005, '#e3b341', -0.5, -0.245, -0.013, { rz: 0.06 });
    box(door, 0.03, 0.14, 0.04, C.chrome, -0.9, 0, 0.03);
    tapAll(root, () => { fx.sound('tock'); for (const l of lamps) l.visible = Math.random() < 0.7; });
    return { fit: 2.4, y: -0.05 };
  },
  // The wiring box: five coloured leads hanging, three screw terminals. Wired: three leads in.
  wirebox(root, s, fx) {
    box(root, 1.06, 1.16, 0.24, C.steel, 0, 0, 0);
    box(root, 0.98, 1.08, 0.02, '#e9e6dc', 0, 0, 0.115); // the back plate
    for (const [sx, sy] of [[-0.44, 0.49], [0.44, 0.49], [-0.44, -0.49], [0.44, -0.49]]) screw(root, sx, sy, 0.128);
    cyl(root, 0.05, 0.5, C.cabinetDark, 0.3, 0.83, -0.02, 'y', 12); cyl(root, 0.065, 0.05, C.ironLight, 0.3, 0.6, -0.02, 'y', 12); // conduit up, its gland
    const door = group(root, -0.53, 0, 0.12);
    box(door, 1.06, 1.16, 0.025, C.cabinet, 0.53, 0, 0); box(door, 0.96, 1.06, 0.006, C.cabinetDark, 0.53, 0, -0.016);
    for (const hy of [0.4, -0.4]) cyl(door, 0.018, 0.16, C.ironLight, 0, hy, 0, 'y', 8);
    cyl(door, 0.035, 0.03, C.black, 0.98, 0, 0.02, 'z', 12); box(door, 0.012, 0.04, 0.01, C.chrome, 0.98, 0, 0.04); // the quarter-turn lock
    sign(fx, door, 0.26, 0.24, (g, W, H) => { g.fillStyle = '#f5c518'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c1c1e'; g.beginPath(); g.moveTo(W / 2, H * 0.1); g.lineTo(W * 0.92, H * 0.88); g.lineTo(W * 0.08, H * 0.88); g.fill(); g.fillStyle = '#f5c518'; g.beginPath(); g.moveTo(W * 0.56, H * 0.34); g.lineTo(W * 0.4, H * 0.6); g.lineTo(W * 0.5, H * 0.6); g.lineTo(W * 0.44, H * 0.8); g.lineTo(W * 0.62, H * 0.52); g.lineTo(W * 0.52, H * 0.52); g.fill(); }, 0.53, 0.2, 0.014);
    door.rotation.y = -2.0;
    // the DIN rail and three terminals with their screws
    box(root, 0.86, 0.05, 0.02, C.chrome, 0, 0.3, 0.135);
    const screws = [];
    for (let i = 0; i < 3; i++) {
      const x = -0.25 + i * 0.25;
      box(root, 0.16, 0.2, 0.08, '#d9d2c0', x, 0.3, 0.17); box(root, 0.16, 0.03, 0.084, '#8a8f96', x, 0.22, 0.17);
      const sc = cyl(root, 0.035, 0.03, C.brass, x, 0.33, 0.215, 'z', 12); box(sc, 0.05, 0.032, 0.008, C.black, 0, 0, 0); screws.push(sc);
      tapAll(sc, () => { fx.sound('tock'); fx.tween(sc.rotation, 'y', sc.rotation.y + 1.2, 160); });
      for (let d = 0; d <= i; d++) blob(root, 0.012, C.black, x - i * 0.015 + d * 0.03, 0.4, 0.211); // one, two, three dots
    }
    box(root, 0.86, 0.12, 0.05, '#c9c4b6', 0, -0.02, 0.14); for (let v = 0; v < 12; v++) box(root, 0.02, 0.12, 0.052, '#a9a493', -0.38 + v * 0.07, -0.02, 0.14); // the slotted duct
    WIRE.forEach((color, i) => {
      const x = -0.36 + i * 0.18, used = s.open && i < 3;
      const lead = group(root, x, -0.5, 0.15);
      if (used) { lead.rotation.z = -(-0.25 + i * 0.25 - x) / 0.72; cyl(lead, 0.018, 0.74, color, 0, 0.37, 0, 'y', 8); cyl(lead, 0.01, 0.05, C.chrome, 0, 0.755, 0, 'y', 6); } else { cyl(lead, 0.018, 0.34, color, 0, 0.17, 0, 'y', 8); cyl(lead, 0.01, 0.05, C.chrome, 0, 0.36, 0, 'y', 6); cyl(lead, 0.024, 0.05, color, 0, 0.325, 0, 'y', 8); tapAll(lead, () => { fx.sound('tock'); fx.tween(lead.rotation, 'z', 0.25, 140, true); }); }
      box(root, 0.07, 0.07, 0.06, C.black, x, -0.53, 0.15); // the gland each comes in by
    });
    return { fit: 1.9, y: 0.1 };
  },
  // The lift: brushed doors, the call pad beside them (a card goes flat against it).
  lift(root, s, fx) {
    box(root, 2.5, 2.7, 0.08, J.navy, 0.2, 0.05, -0.06); // the wall
    box(root, 2.1, 0.12, 0.14, C.steel, 0, 1.19, 0.01); for (const sx of [-1, 1]) box(root, 0.12, 2.4, 0.14, C.steel, sx * 0.99, -0.04, 0.01); // the frame
    box(root, 1.86, 0.03, 0.2, C.chrome, 0, -1.24, 0.06); for (let i = 0; i < 3; i++) box(root, 1.86, 0.008, 0.012, C.ironLight, 0, -1.222, 0.0 + i * 0.05); // the sill and its grooves
    const doors = [-1, 1].map((sx) => {
      const d = group(root, sx * 0.465, -0.03, 0.02);
      box(d, 0.93, 2.38, 0.03, sx < 0 ? '#b8c0c8' : '#aeb6be', 0, 0, 0);
      for (let i = 0; i < 5; i++) box(d, 0.004, 2.34, 0.004, '#9ea6ae', -0.36 + i * 0.18, 0, 0.017); // the brushed grain
      box(d, 0.02, 2.38, 0.034, J.rubber, -sx * 0.455, 0, 0);
      return d;
    });
    // the floor display over the doors
    box(root, 0.6, 0.16, 0.05, C.black, 0, 1.19, 0.09);
    sign(fx, root, 0.54, 0.11, (g, W, H) => { g.fillStyle = '#12090a'; g.fillRect(0, 0, W, H); g.fillStyle = '#ff7b6b'; g.font = `900 ${H * 0.8}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('B1 · 1 · 2', W / 2, H / 2 + 1); }, 0, 1.19, 0.118);
    // the call pad: a reader with a lit ring, one button
    const pad = group(root, 1.3, 0.05, 0);
    box(pad, 0.26, 0.5, 0.05, C.chrome, 0, 0, 0); box(pad, 0.22, 0.46, 0.012, C.black, 0, 0, 0.026);
    for (const [sx, sy] of [[-0.1, 0.22], [0.1, 0.22], [-0.1, -0.22], [0.1, -0.22]]) screw(pad, sx, sy, 0.03, 0.008);
    const glow = box(pad, 0.16, 0.16, 0.008, '#3a4a6a', 0, 0.08, 0.036, { glow: true });
    ring(pad, 0.05, 0.006, '#9fb4e6', 0, 0.08, 0.042); for (let a = 0; a < 3; a++) ring(pad, 0.02 + a * 0.012, 0.004, '#9fb4e6', 0.0, 0.08, 0.043, { arc: 1.2, rz: 0.97 });
    const btn = group(pad, 0, -0.12, 0.036);
    cyl(btn, 0.04, 0.02, C.chrome, 0, 0, 0, 'z', 16); cyl(btn, 0.028, 0.024, '#f4f2ee', 0, 0, 0.004, 'z', 16);
    const led = box(pad, 0.03, 0.03, 0.008, C.red, 0, -0.2, 0.036, { glow: true });
    press(fx, btn);
    tapAll(glow, () => { fx.sound('bump'); led.visible = false; setTimeout(() => { led.visible = true; }, 300); });
    for (const d of doors) tapAll(d, () => { fx.sound('bump'); });
    return { fit: 3.0, y: 0 };
  },
  // The breaker panel: six heavy switches and the big handle that throws them.
  breakers(root, s, fx) {
    box(root, 1.56, 1.26, 0.22, C.steel, 0, 0, 0);
    box(root, 1.42, 1.12, 0.02, C.cabinetDark, 0, 0, 0.105);
    for (const cx of [-0.5, 0, 0.5]) { cyl(root, 0.05, 0.5, C.cabinetDark, cx, 0.87, -0.02, 'y', 12); cyl(root, 0.065, 0.05, C.ironLight, cx, 0.64, -0.02, 'y', 12); } // conduits
    const door = group(root, -0.78, 0, 0.11);
    box(door, 1.56, 1.26, 0.025, C.cabinet, 0.78, 0, 0); box(door, 0.5, 0.3, 0.008, '#d9dee3', 0.78, 0.2, -0.018);
    for (const hy of [0.45, -0.45]) cyl(door, 0.02, 0.18, C.ironLight, 0, hy, 0, 'y', 8);
    door.rotation.y = -2.2;
    for (let i = 0; i < 6; i++) {
      const x = -0.5 + i * 0.2;
      box(root, 0.15, 0.4, 0.06, C.black, x, 0.14, 0.14); box(root, 0.11, 0.2, 0.02, '#2a2c30', x, 0.14, 0.172);
      const tog = group(root, x, 0.14, 0.17);
      box(tog, 0.06, 0.14, 0.07, J.cream, 0, 0.05, 0.03); tog.rotation.x = -0.35;
      let on = true;
      const lamp = box(root, 0.05, 0.05, 0.012, J.green, x, 0.42, 0.118, { glow: true });
      box(root, 0.12, 0.05, 0.006, J.cream, x, -0.12, 0.118); // the label strip (blank: the letters are in the panel)
      tapAll(tog, () => { on = !on; fx.sound('tock'); fx.tween(tog.rotation, 'x', on ? -0.35 : 0.5, 90); lamp.visible = on; });
      screw(root, x, 0.31, 0.172, 0.008); screw(root, x, -0.03, 0.172, 0.008);
    }
    // the main handle on its pivot
    cyl(root, 0.06, 0.06, C.ironLight, -0.3, -0.36, 0.14, 'z', 14);
    const main = group(root, -0.3, -0.36, 0.17);
    box(main, 0.5, 0.07, 0.05, C.red, 0.22, 0, 0); cyl(main, 0.04, 0.12, C.black, 0.47, 0, 0.02, 'z', 12);
    tapAll(main, () => { fx.sound('bump'); fx.tween(main.rotation, 'z', -0.25, 120, true); });
    sign(fx, root, 0.34, 0.14, (g, W, H) => { g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, W, H); for (let k = -2; k < 12; k++) { g.fillStyle = '#f5c518'; g.beginPath(); g.moveTo(k * W / 8, H); g.lineTo(k * W / 8 + W / 16, H); g.lineTo(k * W / 8 + W / 16 + H, 0); g.lineTo(k * W / 8 + H, 0); g.fill(); } }, 0.46, -0.42, 0.118);
    box(root, 0.3, 0.02, 0.1, C.ironLight, 0.46, -0.56, 0.15); // a ledge with a tester on it
    cyl(root, 0.018, 0.2, '#e3b341', 0.46, -0.535, 0.17, 'x', 8); cyl(root, 0.006, 0.08, C.chrome, 0.6, -0.535, 0.17, 'x', 6);
    return { fit: 2.1, y: 0.1 };
  },
  // The jeweller's scale: two brass pans on a beam, six weights in their box, an empty pouch.
  // The jeweller's scale: two brass pans on chains, a needle over its plate, six weights in a lined tray, a velvet pouch.
  scale(root, s, fx) {
    box(root, 1.3, 0.14, 0.62, J.wood, 0, -0.42, 0); box(root, 1.36, 0.03, 0.68, J.woodLight, 0, -0.335, 0); box(root, 1.36, 0.03, 0.68, J.woodLight, 0, -0.505, 0);
    for (const [x, z] of [[0.6, 0.27], [-0.6, 0.27], [0.6, -0.27], [-0.6, -0.27]]) blob(root, 0.04, C.brass, x, -0.54, z, [1, 0.7, 1]);
    const drawer = group(root, -0.3, -0.42, 0.312);
    box(drawer, 0.5, 0.09, 0.02, J.woodLight, 0, 0, 0); blob(drawer, 0.024, C.brass, 0, 0, 0.022); press(fx, drawer, 'z', 0.04, 'bump');
    turned(root, 'scol', [[0.11, 0], [0.11, 0.03], [0.05, 0.06], [0.026, 0.1], [0.022, 0.5], [0.042, 0.53], [0.022, 0.56], [0.022, 0.64], [0.036, 0.67], [0, 0.71]], C.brass, 0, -0.32, 0);
    sign(fx, root, 0.2, 0.1, (g, W, H) => { g.fillStyle = '#f3ecd8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(W / 2 + i * W / 13, H * 0.9); g.lineTo(W / 2 + i * W / 13, H * (i % 5 ? 0.55 : 0.25)); g.stroke(); } }, 0, -0.17, 0.03);
    box(root, 0.22, 0.12, 0.01, C.brass, 0, -0.17, 0.022);
    const tilt = s.open ? 0 : 0.12;
    const beam = group(root, 0, 0.3, 0);
    box(beam, 0.96, 0.03, 0.022, C.brass, 0, 0, 0); cyl(beam, 0.034, 0.05, J.goldDark, 0, 0, 0, 'z', 12); cyl(beam, 0.012, 0.07, C.chrome, 0, 0, 0, 'z', 8);
    box(beam, 0.008, 0.44, 0.006, C.iron, 0, -0.22, 0.03); // the needle
    for (const sx of [-1, 1]) blob(beam, 0.022, C.brass, sx * 0.49, 0, 0);
    const pans = [-1, 1].map((sx) => {
      const pg = group(beam, sx * 0.45, 0, 0);
      ring(pg, 0.02, 0.005, C.brass, 0, -0.025, 0);
      for (let a = 0; a < 3; a++) { const ch = group(pg, 0, -0.045, 0); ch.rotation.set(0, a * 2.094 + 0.5, 0.46); cyl(ch, 0.004, 0.36, C.chrome, 0, -0.18, 0, 'y', 5); }
      turned(pg, 'span', [[0, 0], [0.1, 0.004], [0.15, 0.022], [0.166, 0.05]], C.brass, 0, -0.415, 0, { side: true });
      ring(pg, 0.166, 0.006, J.goldDark, 0, -0.365, 0, { rx: Math.PI / 2 });
      pg.rotation.z = -tilt;
      return pg;
    });
    beam.rotation.z = tilt;
    tapAll(beam, () => { fx.sound('tock'); beam.rotation.z = tilt; fx.tween(beam.rotation, 'z', tilt + 0.06, 160, true); });
    // the weights in their lined tray, tweezers beside
    box(root, 0.66, 0.07, 0.2, C.woodDark, 0.28, -0.285, 0.18); box(root, 0.62, 0.012, 0.16, J.velvet, 0.28, -0.25, 0.18);
    [0.026, 0.031, 0.036, 0.042, 0.049, 0.057].forEach((r, i) => {
      const w = group(root, 0.03 + i * 0.1, -0.245, 0.18), h = 0.04 + i * 0.012;
      cyl(w, r, h, C.brass, 0, h / 2, 0, 'y', 14); cyl(w, r * 0.45, 0.012, J.goldDark, 0, h + 0.006, 0, 'y', 10); blob(w, r * 0.5, C.brass, 0, h + 0.02, 0);
      tapAll(w, () => { fx.sound('tock'); w.position.y = -0.245; fx.tween(w.position, 'y', -0.2, 110, true); });
    });
    for (const sz of [-1, 1]) box(root, 0.3, 0.006, 0.012, C.chrome, 0.3, -0.315, -0.12 + sz * 0.008, { ry: 0.3 + sz * 0.03 });
    // the pouch: on the wood, or (swapped) in the pan
    const sack = group(s.open ? pans[0] : root, s.open ? 0 : -0.42, s.open ? -0.41 : -0.32, s.open ? 0 : 0.16);
    turned(sack, 'ssack', [[0, 0], [0.08, 0.008], [0.115, 0.06], [0.1, 0.13], [0.036, 0.175], [0.055, 0.225]], J.velvet, 0, 0, 0, { side: true });
    ring(sack, 0.04, 0.008, J.gold, 0, 0.175, 0, { rx: Math.PI / 2 }); blob(sack, 0.014, J.gold, 0.07, 0.14, 0.03);
    return { fit: 1.7, y: 0 };
  },
  // The curator's door: a slice of the door and its lever, and the pad on the wall: four arrow keys in a cross, a slit of light.
  curdoor(root, s, fx) {
    box(root, 1.5, 1.5, 0.06, J.navy, 0.05, 0, -0.06); // the wall
    box(root, 0.08, 1.5, 0.1, J.woodLight, -0.26, 0, -0.01); // the door frame
    box(root, 0.5, 1.5, 0.05, J.wood, -0.55, 0, -0.03); box(root, 0.3, 0.5, 0.012, '#4a2f1c', -0.6, 0.42, 0); box(root, 0.3, 0.6, 0.012, '#4a2f1c', -0.6, -0.3, 0);
    cyl(root, 0.045, 0.02, C.brass, -0.38, 0.02, 0.005, 'z', 16);
    const lever = group(root, -0.38, 0.02, 0.03);
    cyl(lever, 0.016, 0.05, C.brass, 0, 0, 0, 'z', 10); box(lever, 0.18, 0.03, 0.026, C.brass, -0.08, 0, 0.03);
    tapAll(lever, () => { fx.sound('bump'); lever.rotation.z = 0; fx.tween(lever.rotation, 'z', 0.4, 110, true); });
    box(root, 0.03, 0.06, 0.012, C.brass, -0.38, -0.1, 0.002); // the keyhole plate
    cyl(root, 0.022, 0.5, C.cabinetDark, 0.3, 0.6, -0.01, 'y', 10); // the conduit down to the pad
    const pad = group(root, 0.3, 0, 0);
    box(pad, 0.52, 0.72, 0.07, C.steel, 0, 0, 0); box(pad, 0.46, 0.66, 0.012, C.black, 0, 0, 0.036);
    for (const [sx, sy] of [[-0.23, 0.33], [0.23, 0.33], [-0.23, -0.33], [0.23, -0.33]]) screw(pad, sx, sy, 0.04, 0.012);
    box(pad, 0.34, 0.09, 0.01, '#2a0d0d', 0, 0.23, 0.044); box(pad, 0.3, 0.05, 0.008, '#ff7b6b', 0, 0.23, 0.05, { glow: true });
    for (let i = 0; i < 5; i++) box(pad, 0.012, 0.05, 0.006, C.ironLight, -0.06 + i * 0.03, -0.27, 0.044); // the speaker slots
    box(pad, 0.03, 0.03, 0.008, s.open ? J.green : C.red, 0.17, -0.27, 0.044, { glow: true });
    [[0, 0.07, 0], [0.12, -0.05, -Math.PI / 2], [0, -0.17, Math.PI], [-0.12, -0.05, Math.PI / 2]].forEach(([x, y, a]) => {
      const k = group(pad, x, y, 0.05);
      box(k, 0.105, 0.105, 0.024, J.gold, 0, 0, 0); box(k, 0.09, 0.09, 0.006, J.goldDark, 0, 0, 0.013);
      cyl(k, 0.03, 0.008, J.navy2, 0, 0, 0.018, 'z', 3).rotation.y = a;
      press(fx, k);
    });
    return { fit: 1.5, y: 0 };
  },
  // The balcony rail: glass under a brass handrail, the eye bolt in the floor edge, the rope's snap hook and its coil.
  hook(root, s, fx) {
    box(root, 2.4, 0.16, 0.6, '#3a3f4a', 0, -0.72, -0.1); box(root, 2.4, 0.02, 0.6, J.velvetDark, 0, -0.63, -0.1); // the floor edge, the carpet
    cyl(root, 0.04, 2.4, C.brass, 0, 0.42, 0, 'x', 14); // the handrail
    for (const px of [-1.1, 0, 1.1]) { box(root, 0.05, 1.04, 0.05, C.chrome, px, -0.11, 0); box(root, 0.09, 0.03, 0.09, C.chrome, px, -0.62, 0); cyl(root, 0.03, 0.05, C.brass, px, 0.39, 0, 'y', 10); }
    for (const px of [-0.55, 0.55]) {
      pane(root, 1.0, 0.86, 0.02, px, -0.1, 0);
      for (const [cx, cy] of [[-0.44, 0.28], [0.44, 0.28], [-0.44, -0.48], [0.44, -0.48]]) box(root, 0.08, 0.06, 0.05, C.chrome, px + cx, cy, 0);
    }
    // the eye bolt on its plate, where the rope is made fast
    box(root, 0.22, 0.02, 0.16, C.iron, 0.3, -0.61, 0.1); for (const [sx, sz] of [[-0.08, -0.05], [0.08, -0.05], [-0.08, 0.05], [0.08, 0.05]]) cyl(root, 0.012, 0.01, C.chrome, 0.3 + sx, -0.598, 0.1 + sz, 'y', 6);
    ring(root, 0.05, 0.014, C.ironLight, 0.3, -0.55, 0.1, { ry: 0.3 });
    const snap = group(root, 0.3, -0.52, 0.1);
    ring(snap, 0.045, 0.01, J.amber, 0, 0.06, 0, { ry: Math.PI / 2 }).scale.y = 1.7; box(snap, 0.012, 0.11, 0.012, C.chrome, 0, 0.06, 0.04);
    cyl(snap, 0.014, 0.9, J.rope, 0, 0.59, -0.06, 'y', 6).rotation.x = -0.12; // up over the rail
    tapAll(snap, () => { fx.sound('tock'); snap.rotation.x = 0; fx.tween(snap.rotation, 'x', 0.18, 150, true); });
    for (let i = 0; i < 4; i++) ring(root, 0.16 - i * 0.012, 0.016, J.rope, -0.5, -0.6 + i * 0.03, 0.12, { rx: Math.PI / 2 }); // the coil
    blob(root, 0.02, C.red, -0.34, -0.6, 0.14); // the rope's taped end
    return { fit: 2.4, y: -0.1 };
  },
  // The case: a navy plinth, glass on four sides and above, the stone in its claws on a tufted cushion. Closed: the cutter sits on the lid; cut: a round hole, the disc lifted off.
  case(root, s, fx) {
    box(root, 1.0, 0.56, 1.0, J.navy2, 0, -0.52, 0); box(root, 1.08, 0.06, 1.08, J.navy, 0, -0.8, 0);
    for (const [x, z, w, d] of [[0, 0.502, 0.8, 0.004], [0, -0.502, 0.8, 0.004], [0.502, 0, 0.004, 0.8], [-0.502, 0, 0.004, 0.8]]) box(root, w, 0.36, d, J.navy, x, -0.52, z); // sunk panels
    box(root, 1.1, 0.05, 1.1, J.gold, 0, -0.215, 0); box(root, 1.04, 0.02, 1.04, J.goldDark, 0, -0.25, 0);
    box(root, 0.3, 0.1, 0.008, C.brass, 0, -0.45, 0.506); for (const sx of [-1, 1]) screw(root, sx * 0.13, -0.45, 0.51, 0.008); // the plate (blank)
    cyl(root, 0.03, 0.012, C.chrome, 0.36, -0.3, 0.506, 'z', 12); box(root, 0.006, 0.02, 0.004, C.black, 0.36, -0.3, 0.514); // the keyhole
    box(root, 0.92, 0.02, 0.92, J.velvetDark, 0, -0.18, 0);
    blob(root, 0.3, J.velvet, 0, -0.14, 0, [1, 0.28, 1]); for (const [x, z] of [[0.13, 0.13], [-0.13, 0.13], [0.13, -0.13], [-0.13, -0.13]]) blob(root, 0.014, J.gold, x, -0.07, z);
    const gem = group(root, 0, 0.1, 0);
    stone(gem, 0.13, 0, 0, 0); ring(gem, 0.075, 0.012, J.gold, 0, -0.1, 0, { rx: Math.PI / 2 });
    for (let a = 0; a < 4; a++) { const c = group(gem, 0, -0.1, 0); c.rotation.set(0, a * Math.PI / 2 + 0.78, 0.5); cyl(c, 0.008, 0.13, J.gold, 0, 0.065, 0, 'y', 5); }
    cyl(gem, 0.012, 0.1, J.gold, 0, -0.15, 0, 'y', 6);
    tapAll(gem, () => { fx.sound('tock'); fx.tween(gem.rotation, 'y', gem.rotation.y + Math.PI / 2, 500); });
    for (const [x, z] of [[0.46, 0.46], [-0.46, 0.46], [0.46, -0.46], [-0.46, -0.46]]) { box(root, 0.028, 0.72, 0.028, C.chrome, x, 0.17, z); blob(root, 0.022, C.chrome, x, 0.54, z); }
    for (const [x, z, w, d] of [[0, 0.46, 0.92, 0.028], [0, -0.46, 0.92, 0.028], [0.46, 0, 0.028, 0.92], [-0.46, 0, 0.028, 0.92]]) { box(root, w, 0.028, d, C.chrome, x, 0.52, z); pane(root, w === 0.92 ? 0.9 : 0.008, 0.7, d === 0.92 ? 0.9 : 0.008, x, 0.16, z); }
    pane(root, 0.9, 0.008, 0.9, 0, 0.52, 0);
    // the cutter: a rubber cup, a knob, an arm with a wheel
    const cut = group(root, s.open ? 0.62 : 0, s.open ? -0.17 : 0.53, s.open ? 0.3 : 0);
    if (s.open) { ring(root, 0.2, 0.008, '#eaf6fa', 0, 0.526, 0, { rx: Math.PI / 2 }); cyl(root, 0.196, 0.004, J.navy2, 0, 0.522, 0, 'y', 28); cut.rotation.z = -0.2; cyl(cut, 0.2, 0.008, J.glass, 0, -0.004, 0, 'y', 28); box(root, 0.5, 0.03, 0.4, '#3a3f4a', 0.62, -0.22, 0.3); }
    taper(cut, 0.04, 0.075, 0.04, J.rubber, 0, 0.02, 0); cyl(cut, 0.02, 0.06, C.chrome, 0, 0.07, 0, 'y', 10); blob(cut, 0.035, C.brass, 0, 0.115, 0);
    const arm = group(cut, 0, 0.06, 0);
    box(arm, 0.2, 0.014, 0.02, C.chrome, 0.1, 0, 0); box(arm, 0.02, 0.05, 0.02, C.chrome, 0.2, -0.025, 0); cyl(arm, 0.012, 0.008, C.brass, 0.2, -0.052, 0, 'z', 10);
    tapAll(cut, () => { fx.sound('tock'); fx.tween(arm.rotation, 'y', arm.rotation.y + Math.PI * 2, 700); });
    return { fit: 2.1, y: 0 };
  },
  // The one on the rope: the gantry's beam and trolley, the pulley, the harness, the tiger in black with a torch.
  hang(root, s, fx) {
    box(root, 2.0, 0.03, 0.18, C.iron, 0, 1.36, 0); box(root, 2.0, 0.03, 0.18, C.iron, 0, 1.2, 0); box(root, 2.0, 0.14, 0.03, C.ironLight, 0, 1.28, 0); // an I beam
    for (const bx of [-0.9, -0.3, 0.3, 0.9]) for (const sz of [-1, 1]) cyl(root, 0.012, 0.012, C.chrome, bx, 1.38, sz * 0.06, 'y', 6);
    box(root, 0.3, 0.1, 0.26, J.amber, 0, 1.12, 0); for (const [x, z] of [[-0.1, 0.1], [0.1, 0.1], [-0.1, -0.1], [0.1, -0.1]]) cyl(root, 0.04, 0.03, C.black, x, 1.235, z, 'z', 12); // the trolley, its wheels
    box(root, 0.04, 0.12, 0.1, C.ironLight, 0, 1.02, 0); cyl(root, 0.07, 0.03, C.chrome, 0, 0.98, 0, 'z', 18); cyl(root, 0.02, 0.05, C.black, 0, 0.98, 0, 'z', 8);
    const sway = group(root, 0, 0.98, 0);
    cyl(sway, 0.012, 0.8, J.rope, 0, -0.4, 0, 'y', 6);
    ring(sway, 0.04, 0.01, J.amber, 0, -0.84, 0).scale.y = 1.6;
    const who = group(sway, 0, -1.02, 0.1); who.rotation.x = 0.95; who.scale.setScalar(1.5); // lying forward in the harness
    box(who, 0.3, 0.46, 0.18, '#1d1e22', 0, 0, 0); // the body, in black
    for (const sx of [-1, 1]) { box(who, 0.035, 0.5, 0.012, J.amber, sx * 0.09, 0, -0.096); box(who, 0.1, 0.4, 0.1, '#1d1e22', sx * 0.24, 0.12, 0.02, { rz: sx * 0.9 }); box(who, 0.11, 0.46, 0.11, '#1d1e22', sx * 0.11, -0.44, -0.04, { rx: -0.3 }); box(who, 0.11, 0.1, 0.18, C.black, sx * 0.11, -0.68, -0.1, { rx: -0.3 }); blob(who, 0.05, '#e8c39e', sx * 0.42, 0.26, 0.02); }
    box(who, 0.32, 0.06, 0.2, J.amber, 0, -0.16, 0); cyl(who, 0.03, 0.02, C.chrome, 0, 0, -0.1, 'z', 10); // the belt, the back ring
    cyl(who, 0.075, 0.012, J.gold, 0, 0.06, 0.092, 'z', 18); // the moon on the chest
    const head = group(who, 0, 0.38, 0.02);
    blob(head, 0.16, '#e8c39e', 0, 0, 0); blob(head, 0.165, J.tiger, 0, 0.01, 0.03, [1, 0.95, 0.8]);
    for (const sx of [-1, 1]) { blob(head, 0.05, J.tiger, sx * 0.11, 0.13, 0.02); blob(head, 0.025, C.black, sx * 0.06, 0.03, 0.15); box(head, 0.02, 0.07, 0.01, C.black, sx * 0.05, 0.13, 0.11); }
    blob(head, 0.06, '#fff6e0', 0, -0.05, 0.13, [1, 0.7, 0.6]); blob(head, 0.02, C.black, 0, -0.03, 0.165);
    cyl(who, 0.03, 0.14, C.chrome, 0.42, 0.26, 0.1, 'z', 10); taper(who, 0.03, 0.12, 0.4, '#fff3b0', 0.42, 0.26, 0.37, { rx: -Math.PI / 2, glow: true }).material = torchMat; // the torch and its light
    tapAll(sway, () => { fx.sound('bump'); sway.rotation.z = 0; fx.tween(sway.rotation, 'z', 0.12, 420, true); });
    return { fit: 3.0, y: 0.35 };
  },
  // The service shutter: ribbed slats in their rails under the drum box; beside it the control box (four dark windows, a lamp, a key) and the hand crank on its gear.
  shutter(root, s, fx) {
    box(root, 3.0, 0.06, 0.7, '#3a3f4a', 0, -1.13, 0.1); // the floor
    box(root, 1.9, 0.3, 0.3, C.steel, -0.4, 1.15, 0); box(root, 1.94, 0.03, 0.34, C.ironLight, -0.4, 1.31, 0); for (const sx of [-1, 1]) cyl(root, 0.03, 0.012, C.chrome, -0.4 + sx * 0.85, 1.15, 0.156, 'z', 8); // the drum box
    for (const rx of [-1.28, 0.48]) { box(root, 0.12, 2.1, 0.12, C.iron, rx, -0.05, 0); box(root, 0.03, 2.1, 0.13, C.black, rx + (rx < 0 ? 0.045 : -0.045), -0.05, 0.01); for (const by of [0.8, 0, -0.8]) cyl(root, 0.016, 0.01, C.chrome, rx, by, 0.065, 'z', 6); }
    const door = group(root, -0.4, s.open ? 1.5 : 0, 0);
    const n = s.open ? 3 : 11;
    for (let i = 0; i < n; i++) { const y = -1.0 + i * 0.19; box(door, 1.66, 0.17, 0.03, i % 2 ? J.slat : J.slatDark, 0, y - (s.open ? 1.5 - 0.62 : 0), 0); box(door, 1.66, 0.03, 0.05, '#b4bcc5', 0, y + 0.085 - (s.open ? 1.5 - 0.62 : 0), 0); }
    const by = s.open ? -1.0 - 0.88 : -1.07;
    box(door, 1.66, 0.08, 0.06, C.iron, 0, by, 0); box(door, 1.66, 0.03, 0.05, J.rubber, 0, by - 0.05, 0);
    sign(fx, door, 1.6, 0.06, (g, W, H) => { g.fillStyle = '#1c1c1e'; g.fillRect(0, 0, W, H); g.fillStyle = '#f5c518'; for (let k = -2; k < 40; k++) { g.beginPath(); g.moveTo(k * H * 2, H); g.lineTo(k * H * 2 + H, H); g.lineTo(k * H * 2 + H * 2, 0); g.lineTo(k * H * 2 + H, 0); g.fill(); } }, 0, by, 0.032);
    if (!s.open) { box(door, 0.2, 0.03, 0.03, C.chrome, 0, -0.9, 0.03); tapAll(door, () => { fx.sound('bump'); door.position.y = 0; fx.tween(door.position, 'y', 0.02, 70, true); }); }
    if (s.open) box(root, 1.66, 1.5, 0.02, '#0d1016', -0.4, -0.35, -0.2); // the night outside
    // the control box
    const ctl = group(root, 1.0, 0.42, 0.02);
    cyl(ctl, 0.025, 0.6, C.cabinetDark, 0, 0.6, 0, 'y', 10);
    box(ctl, 0.56, 0.62, 0.12, C.steel, 0, 0, 0); box(ctl, 0.5, 0.56, 0.01, C.cabinetDark, 0, 0, 0.062);
    for (const [sx, sy] of [[-0.25, 0.28], [0.25, 0.28], [-0.25, -0.28], [0.25, -0.28]]) screw(ctl, sx, sy, 0.07, 0.012);
    for (let i = 0; i < 4; i++) { box(ctl, 0.1, 0.13, 0.012, C.brass, -0.165 + i * 0.11, 0.12, 0.068); box(ctl, 0.08, 0.11, 0.008, '#10151c', -0.165 + i * 0.11, 0.12, 0.076); } // four windows (what shows in them: the panel)
    const lamp = cyl(ctl, 0.035, 0.03, s.open ? J.green : C.red, -0.15, -0.12, 0.075, 'z', 14); lamp.material = mat(s.open ? J.green : C.red, true); ring(ctl, 0.04, 0.008, C.chrome, -0.15, -0.12, 0.075);
    const key = group(ctl, 0.12, -0.12, 0.07);
    cyl(key, 0.04, 0.02, C.chrome, 0, 0, 0, 'z', 14); box(key, 0.014, 0.05, 0.03, C.brass, 0, 0, 0.02); ring(key, 0.02, 0.005, C.brass, 0, 0.02, 0.05);
    tapAll(key, () => { fx.sound('tock'); key.rotation.z = 0; fx.tween(key.rotation, 'z', -0.7, 120, true); });
    box(ctl, 0.3, 0.05, 0.006, J.hazard, 0, -0.23, 0.068);
    // the hand crank: a gear case on the rail side, a chain up to the drum
    const gear = group(root, 1.0, -0.42, 0.03); gear.scale.setScalar(1.5);
    box(gear, 0.34, 0.34, 0.14, C.iron, 0, 0, 0); cyl(gear, 0.13, 0.03, C.ironLight, 0, 0, 0.08, 'z', 20); for (let a = 0; a < 6; a++) cyl(gear, 0.012, 0.01, C.chrome, Math.cos(a * 1.047) * 0.1, Math.sin(a * 1.047) * 0.1, 0.097, 'z', 6);
    box(root, 0.02, 1.2, 0.02, C.ironLight, 0.72, 0.5, 0.03); box(root, 0.3, 0.02, 0.02, C.ironLight, 0.86, -0.1, 0.03, { rz: 0.9 });
    const crank = group(gear, 0, 0, 0.1);
    cyl(crank, 0.035, 0.05, C.chrome, 0, 0, 0, 'z', 12); box(crank, 0.05, 0.3, 0.025, C.chrome, 0, 0.13, 0.03); cyl(crank, 0.016, 0.1, C.chrome, 0, 0.27, 0.08, 'z', 8); cyl(crank, 0.032, 0.14, C.red, 0, 0.27, 0.13, 'z', 12);
    tapAll(crank, () => { fx.sound('tock'); fx.tween(crank.rotation, 'z', crank.rotation.z - Math.PI * 2, 600); });
    return { fit: 3.1, y: 0.1 };
  },
  // The van's terminal: a deep old monitor on its foot, a keyboard, a drive, notes on the bezel, a mug.
  terminal(root, s, fx) {
    box(root, 2.2, 0.06, 1.1, J.vanLight, 0, -0.39, 0.2); box(root, 2.2, 0.04, 0.03, C.chrome, 0, -0.39, 0.75); // the bench and its edge
    box(root, 0.5, 0.05, 0.36, J.beigeDark, 0, -0.335, -0.1); cyl(root, 0.1, 0.07, J.beigeDark, 0, -0.28, -0.1, 'y', 14); // the foot
    box(root, 1.16, 0.9, 0.3, J.beige, 0, 0.22, 0.02); box(root, 0.9, 0.7, 0.36, J.beigeDark, 0, 0.22, -0.3); // the tube's housing
    for (let i = 0; i < 7; i++) box(root, 0.6, 0.012, 0.03, '#8c846f', 0, 0.672, -0.1 - i * 0.045); // vents
    box(root, 1.0, 0.72, 0.02, '#3b382f', 0, 0.26, 0.172); // the bezel's shadow
    blob(root, 0.6, J.screen, 0, 0.27, -0.3, [0.8, 0.56, 0.82], true); // the bulge of the glass
    sign(fx, root, 0.84, 0.58, (g, W, H) => {
      g.fillStyle = '#0c1a12'; g.fillRect(0, 0, W, H); g.fillStyle = '#54e08a'; g.font = `700 ${H / 13}px monospace`;
      ['MODU GALLERY  //  NIGHT LINK', '', '> scan', '  cam1 .... ok', '  cam2 .... ok', '  lift .... idle', '', '> _'].forEach((t, i) => g.fillText(t, W * 0.06, H * (0.14 + i * 0.1)));
      g.fillStyle = 'rgba(84,224,138,0.08)'; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
    }, 0, 0.27, 0.198);
    box(root, 0.03, 0.03, 0.01, J.green, 0.47, -0.16, 0.175, { glow: true }); const knob = cyl(root, 0.03, 0.03, '#8c846f', 0.36, -0.16, 0.18, 'z', 12);
    tapAll(knob, () => { fx.sound('tock'); fx.tween(knob.rotation, 'y', knob.rotation.y + 0.8, 120); });
    box(root, 0.14, 0.14, 0.004, '#ffe27a', -0.46, 0.6, 0.176, { rz: 0.08 }); box(root, 0.14, 0.14, 0.004, '#ffb3c7', 0.48, 0.56, 0.176, { rz: -0.1 }); // notes on the bezel
    // the drive beside it, a disk half in
    box(root, 0.42, 0.2, 0.5, J.beige, 0.86, -0.26, 0.0); box(root, 0.3, 0.02, 0.01, C.black, 0.86, -0.24, 0.252); box(root, 0.24, 0.012, 0.1, '#2a2c30', 0.86, -0.24, 0.28); box(root, 0.02, 0.02, 0.01, J.amber, 1.02, -0.31, 0.252, { glow: true });
    // the keyboard
    const kb = group(root, -0.05, -0.33, 0.46); kb.rotation.x = 0.1;
    box(kb, 1.06, 0.05, 0.4, J.beige, 0, 0, 0); box(kb, 1.0, 0.01, 0.34, J.beigeDark, 0, 0.026, 0);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 12; k++) {
      if (r === 3 && k > 2 && k < 9) continue;
      const key = box(kb, 0.066, 0.03, 0.066, (r + k) % 7 === 0 || k > 10 ? '#8c846f' : J.cream, -0.44 + k * 0.08 + r * 0.012, 0.045, -0.12 + r * 0.08);
      press(fx, key, 'y', -0.012);
    }
    press(fx, box(kb, 0.46, 0.03, 0.066, J.cream, 0.0, 0.045, 0.12), 'y', -0.012);
    for (let i = 0; i < 7; i++) ring(root, 0.04, 0.01, C.black, -0.7 - i * 0.022, -0.34, 0.1 + i * 0.012, { ry: Math.PI / 2 }); // the coiled lead
    // the mug
    const mug = group(root, -0.86, -0.36, 0.44);
    cyl(mug, 0.075, 0.16, J.cream, 0, 0.08, 0, 'y', 16); cyl(mug, 0.065, 0.004, '#3a2414', 0, 0.158, 0, 'y', 16); ring(mug, 0.05, 0.012, J.cream, -0.085, 0.08, 0);
    tapAll(mug, () => { fx.sound('tock'); mug.rotation.z = 0; fx.tween(mug.rotation, 'z', 0.12, 90, true); });
    return { fit: 2.5, y: 0.1 };
  },
  // The winch's remote: a yellow pendant with rubber corners, a stick in its boot, two mushroom buttons, a key, a coiled lead.
  winch(root, s, fx) {
    box(root, 1.5, 0.04, 0.9, J.vanLight, 0, -0.14, 0); // the bench
    box(root, 0.8, 0.22, 0.52, J.amber, 0, 0, 0); box(root, 0.7, 0.012, 0.42, '#2a2c30', 0, 0.112, 0);
    for (const [x, z] of [[0.38, 0.24], [-0.38, 0.24], [0.38, -0.24], [-0.38, -0.24]]) { box(root, 0.08, 0.24, 0.08, J.rubber, x, 0, z); cyl(root, 0.012, 0.01, C.chrome, x * 0.84, 0.12, z * 0.76, 'y', 6); }
    ring(root, 0.07, 0.014, C.chrome, 0, 0.0, -0.3, { rx: Math.PI / 2 }); // the hanging loop
    // the stick
    taper(root, 0.03, 0.085, 0.07, J.rubber, -0.2, 0.15, 0.02); for (let i = 0; i < 3; i++) ring(root, 0.07 - i * 0.015, 0.006, '#2e3035', -0.2, 0.13 + i * 0.02, 0.02, { rx: Math.PI / 2 });
    const stick = group(root, -0.2, 0.16, 0.02);
    cyl(stick, 0.018, 0.22, C.chrome, 0, 0.11, 0, 'y', 10); blob(stick, 0.055, C.red, 0, 0.24, 0);
    stick.rotation.z = 0.12;
    tapAll(stick, () => { fx.sound('tock'); stick.rotation.x = 0; fx.tween(stick.rotation, 'x', 0.35, 110, true); });
    for (const [a, sx, sz] of [[0, 0, -0.13], [Math.PI, 0, 0.13]]) cyl(root, 0.025, 0.006, J.cream, -0.2 + sx, 0.12, 0.02 + sz, 'y', 3).rotation.y = a; // up and down arrows
    // two mushroom buttons
    [[0.14, -0.1, C.red], [0.14, 0.1, '#2f8f4b']].forEach(([x, z, col]) => {
      cyl(root, 0.075, 0.016, J.hazard, x, 0.12, z, 'y', 20); cyl(root, 0.04, 0.04, C.chrome, x, 0.14, z, 'y', 12);
      const b = group(root, x, 0.165, z);
      cyl(b, 0.06, 0.03, col, 0, 0, 0, 'y', 20); blob(b, 0.06, col, 0, 0.012, 0, [1, 0.4, 1]);
      press(fx, b, 'y', -0.02);
    });
    const key = group(root, 0.31, 0.12, 0.0);
    cyl(key, 0.035, 0.02, C.chrome, 0, 0, 0, 'y', 12); box(key, 0.012, 0.04, 0.05, C.brass, 0, 0.03, 0);
    tapAll(key, () => { fx.sound('tock'); key.rotation.y = 0; fx.tween(key.rotation, 'y', 0.8, 120, true); });
    box(root, 0.03, 0.012, 0.03, J.green, 0.31, 0.118, 0.14, { glow: true }); box(root, 0.16, 0.006, 0.05, J.cream, -0.02, 0.116, -0.17); // a lamp, a blank label
    // the lead: a gland, then coils
    cyl(root, 0.035, 0.08, C.black, 0.44, 0, 0.1, 'x', 10);
    for (let i = 0; i < 10; i++) ring(root, 0.05, 0.012, C.black, 0.5 + i * 0.026, -0.03 - i * 0.006, 0.1 + Math.sin(i * 0.5) * 0.02, { ry: Math.PI / 2 });
    return { fit: 1.6, y: 0.1 };
  },
  // The scope: a carried case with a round green tube behind a ruled glass, two pointer knobs, a switch, a probe on its lead.
  scope(root, s, fx) {
    box(root, 1.5, 0.04, 0.9, J.vanLight, 0, -0.36, 0.1);
    box(root, 0.96, 0.62, 0.56, J.beigeDark, 0, 0, 0); box(root, 0.9, 0.56, 0.02, J.beige, 0, 0, 0.275);
    for (const [x, z] of [[0.4, 0.2], [-0.4, 0.2], [0.4, -0.2], [-0.4, -0.2]]) cyl(root, 0.035, 0.03, J.rubber, x, -0.325, z, 'y', 10);
    for (const sx of [-1, 1]) cyl(root, 0.014, 0.08, C.chrome, sx * 0.3, 0.35, 0, 'y', 8); cyl(root, 0.02, 0.64, J.rubber, 0, 0.39, 0, 'x', 10); // the handle
    for (let i = 0; i < 6; i++) box(root, 0.004, 0.3, 0.02, '#8c846f', 0.482, 0.02, -0.2 + i * 0.06); // side vents
    for (const [sx, sy] of [[-0.42, 0.25], [0.42, 0.25], [-0.42, -0.25], [0.42, -0.25]]) screw(root, sx, sy, 0.287, 0.012);
    ring(root, 0.225, 0.022, C.black, -0.17, 0.02, 0.288);
    sign(fx, root, 0.42, 0.42, (g, W, H) => {
      g.clearRect(0, 0, W, H); g.fillStyle = '#0f2a1a'; g.beginPath(); g.arc(W / 2, H / 2, W / 2, 0, 7); g.fill(); g.save(); g.clip();
      g.strokeStyle = 'rgba(120,230,160,0.3)'; g.lineWidth = 1; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * W / 8, 0); g.lineTo(i * W / 8, H); g.moveTo(0, i * H / 8); g.lineTo(W, i * H / 8); g.stroke(); }
      g.strokeStyle = '#7dffa8'; g.lineWidth = 3; g.shadowColor = '#7dffa8'; g.shadowBlur = 8; g.beginPath(); for (let x = 0; x <= W; x += 2) { const y = H / 2 + Math.sin(x / W * 15) * H * 0.2 * Math.sin(x / W * 3.1); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.restore();
    }, -0.17, 0.02, 0.29);
    [[0.27, 0.14], [0.27, -0.08]].forEach(([x, y]) => {
      for (let a = 0; a < 7; a++) box(root, 0.006, 0.02, 0.004, '#3b382f', x + Math.sin(-1.2 + a * 0.4) * 0.09, y + Math.cos(-1.2 + a * 0.4) * 0.09, 0.287, { rz: 1.2 - a * 0.4 });
      const k = group(root, x, y, 0.29);
      cyl(k, 0.065, 0.02, '#2a2c30', 0, 0, 0, 'z', 20); cyl(k, 0.05, 0.05, C.black, 0, 0, 0.025, 'z', 16); box(k, 0.01, 0.05, 0.008, J.cream, 0, 0.028, 0.052);
      tapAll(k, () => { fx.sound('tock'); fx.tween(k.rotation, 'z', k.rotation.z - 0.5, 120); });
    });
    const sw = group(root, 0.15, -0.2, 0.288);
    cyl(sw, 0.02, 0.01, C.chrome, 0, 0, 0, 'z', 10); cyl(sw, 0.008, 0.06, C.chrome, 0, 0.02, 0.03, 'z', 6).rotation.x = Math.PI / 2 - 0.5;
    const led = box(root, 0.03, 0.03, 0.008, J.green, 0.38, -0.2, 0.288, { glow: true });
    tapAll(sw, () => { fx.sound('tock'); led.visible = !led.visible; sw.rotation.x = led.visible ? 0 : 0.9; });
    // the socket and the probe
    cyl(root, 0.028, 0.04, C.chrome, 0.27, -0.2, 0.3, 'z', 10); cyl(root, 0.012, 0.3, C.black, 0.27, -0.27, 0.42, 'z', 6).rotation.x = Math.PI / 2 - 0.5;
    cyl(root, 0.012, 0.36, C.black, 0.42, -0.33, 0.5, 'x', 6); cyl(root, 0.02, 0.16, C.red, 0.66, -0.33, 0.5, 'x', 8); cyl(root, 0.005, 0.07, C.chrome, 0.77, -0.33, 0.5, 'x', 5);
    return { fit: 1.6, y: 0.05 };
  },
  // The code book: red cloth with brass corners and a ribbed spine, a ribbon, tabs, a strap; a loupe and a pencil beside.
  book(root, s, fx) {
    box(root, 1.7, 0.04, 1.1, J.vanLight, 0, -0.09, 0);
    const bk = group(root, -0.1, 0, 0); bk.rotation.y = 0.12;
    box(bk, 0.9, 0.012, 0.64, '#7a1f1f', 0, -0.058, 0); box(bk, 0.85, 0.1, 0.6, J.paper, 0.015, 0, 0);
    for (let i = 0; i < 5; i++) box(bk, 0.852, 0.002, 0.602, '#d8cdb0', 0.015, -0.04 + i * 0.02, 0); // the leaves
    cyl(bk, 0.062, 0.64, '#6a1818', -0.44, 0, 0, 'z', 12); for (const rz of [-0.22, -0.08, 0.08, 0.22]) cyl(bk, 0.066, 0.012, J.goldDark, -0.44, 0, rz, 'z', 12); // the spine and its ribs
    const cover = group(bk, -0.44, 0.056, 0);
    box(cover, 0.9, 0.014, 0.64, '#8f2a2a', 0.45, 0, 0);
    for (const [x, z] of [[0.86, 0.28], [0.86, -0.28]]) box(cover, 0.09, 0.018, 0.09, C.brass, x, 0, z);
    box(cover, 0.5, 0.004, 0.2, '#7a1f1f', 0.45, 0.008, -0.06); for (const [w, d, x, z] of [[0.5, 0.01, 0.45, 0.04], [0.5, 0.01, 0.45, -0.16], [0.01, 0.2, 0.2, -0.06], [0.01, 0.2, 0.7, -0.06]]) box(cover, w, 0.006, d, J.gold, x, 0.009, z); // a tooled frame (no title)
    box(cover, 0.03, 0.018, 0.66, J.rubber, 0.74, 0.002, 0); // the strap
    for (let i = 0; i < 4; i++) box(bk, 0.07, 0.006, 0.09, ['#2f6fd6', '#2f8f4b', '#e3b341', '#d8452f'][i], 0.47, 0.02 - i * 0.014, -0.2 + i * 0.13); // tabs
    box(bk, 0.022, 0.004, 0.2, J.gold, 0.1, -0.03, 0.39, { ry: 0.2 }); // the ribbon's tail
    tapAll(cover, () => { fx.sound('bump'); cover.rotation.z = 0; fx.tween(cover.rotation, 'z', 0.16, 160, true); });
    // a loupe
    const loupe = group(root, 0.62, -0.05, 0.2); loupe.rotation.y = -0.6;
    ring(loupe, 0.11, 0.014, C.brass, 0, 0, 0, { rx: Math.PI / 2 }); const lens = pane(loupe, 0.15, 0.008, 0.15, 0, 0, 0); lens.scale.set(1, 1, 1); cyl(loupe, 0.016, 0.2, C.woodDark, 0.22, 0, 0, 'x', 8); cyl(loupe, 0.02, 0.03, C.brass, 0.125, 0, 0, 'x', 8);
    tapAll(loupe, () => { fx.sound('tock'); loupe.position.y = -0.05; fx.tween(loupe.position, 'y', 0.02, 120, true); });
    // a pencil
    cyl(root, 0.014, 0.5, J.amber, 0.5, -0.056, -0.34, 'x', 6); cyl(root, 0.014, 0.04, '#e79aa0', 0.23, -0.056, -0.34, 'x', 6); taper(root, 0.002, 0.014, 0.05, J.woodLight, 0.775, -0.056, -0.34, { rz: -Math.PI / 2, seg: 6 });
    return { fit: 1.7, y: 0.05 };
  },
  // The van's wall: a peg board, a headset on one hook, the tiger's mask on the other (taken: the hook is bare).
  mask(root, s, fx) {
    box(root, 1.5, 1.2, 0.04, J.van, 0, 0, -0.08); box(root, 1.3, 1.0, 0.02, J.vanLight, 0, 0, -0.055);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) cyl(root, 0.012, 0.004, J.rubber, -0.56 + i * 0.14, -0.42 + j * 0.14, -0.044, 'z', 6);
    for (const hx of [0, 0.5]) { cyl(root, 0.016, 0.14, C.chrome, hx, 0.4, 0.02, 'z', 8); blob(root, 0.024, C.chrome, hx, 0.4, 0.09); box(root, 0.06, 0.1, 0.01, C.chrome, hx, 0.38, -0.04); }
    // the headset
    ring(root, 0.13, 0.014, C.black, 0.5, 0.27, 0.04, { arc: Math.PI }); for (const sx of [-1, 1]) { cyl(root, 0.05, 0.04, C.black, 0.5 + sx * 0.13, 0.24, 0.04, 'x', 14); cyl(root, 0.04, 0.02, '#56617f', 0.5 + sx * 0.105, 0.24, 0.04, 'x', 12); }
    cyl(root, 0.005, 0.16, C.black, 0.33, 0.17, 0.07, 'y', 5).rotation.z = 0.5; blob(root, 0.018, C.black, 0.29, 0.1, 0.07);
    // a torch in a clip, a roll of tape
    box(root, 0.06, 0.05, 0.04, C.chrome, -0.5, 0.1, -0.03); cyl(root, 0.035, 0.3, '#2a2c30', -0.5, 0.1, 0.0, 'y', 10); cyl(root, 0.045, 0.06, C.chrome, -0.5, 0.27, 0.0, 'y', 10);
    ring(root, 0.07, 0.03, '#b9bec6', -0.48, -0.3, -0.01);
    if (s.open) return { fit: 1.6, y: 0 };
    const m = group(root, 0, 0.38, 0.03);
    ring(m, 0.2, 0.008, C.black, 0, -0.2, 0.0, { arc: Math.PI, rx: -0.2 }); // the strap, over the hook
    const f = group(m, 0, -0.42, 0.02);
    blob(f, 0.28, J.tiger, 0, 0, 0, [1, 0.92, 0.36]);
    for (const sx of [-1, 1]) {
      blob(f, 0.085, J.tiger, sx * 0.2, 0.22, 0, [1, 1, 0.5]); blob(f, 0.045, '#f6d9b8', sx * 0.2, 0.215, 0.03, [1, 1, 0.4]);
      blob(f, 0.055, C.black, sx * 0.105, 0.04, 0.085, [1.15, 0.8, 0.3]); // the eye holes
      blob(f, 0.08, '#fff6e0', sx * 0.055, -0.105, 0.085, [1, 0.8, 0.5]);
      for (const [y, rz] of [[0.0, 0.2], [-0.07, 0], [-0.14, -0.2]]) box(f, 0.09, 0.022, 0.012, C.black, sx * 0.235, y, 0.045, { rz: sx * rz, ry: sx * 0.6 });
      for (const wy of [-0.09, -0.12]) box(f, 0.14, 0.004, 0.004, C.black, sx * 0.17, wy, 0.1, { rz: sx * (wy + 0.105) * 6 });
    }
    for (const [x, h] of [[-0.07, 0.08], [0, 0.11], [0.07, 0.08]]) box(f, 0.026, h, 0.012, C.black, x, 0.25 - h / 2, 0.075, { rx: -0.45 });
    blob(f, 0.032, '#3a1d12', 0, -0.055, 0.125, [1.2, 0.8, 0.7]); box(f, 0.006, 0.05, 0.006, '#3a1d12', 0, -0.1, 0.122);
    tapAll(m, () => { fx.sound('bump'); m.rotation.z = 0; fx.tween(m.rotation, 'z', 0.14, 260, true); });
    return { fit: 1.6, y: 0 };
  },
};
