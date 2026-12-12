// "The Moon of Seoul": the puzzle things drawn alone and large in the
// close-up view (game/escape-closeup.js, whose boxes and cylinders these
// use). No clue is drawn on a model: what a team must read comes from the
// server and is shown in the panel under it.
// Each: (root, s, fx) → { fit, y }; s: { open }.
import { Mesh, OctahedronGeometry, SphereGeometry } from 'three';
import { C, mat, geo, box, cyl, group } from './escape-closeup.js';

const J = { navy: '#1c2540', navy2: '#141a2e', gold: '#d8b25a', glass: '#cfe6ee', locker: '#5c7f8f', locker2: '#48687a', van: '#2b2f36', screen: '#0c1a12', green: '#54e08a', tiger: '#e0962f', gem: '#bfe9ff', rope: '#d8d2c0', wood: '#5a3a24', paper: '#efe7d2' };
const WIRE = ['#d8452f', '#2f6fd6', '#2f8f4b', '#e3b341', '#f4f2ee'];
const blob = (g, r, color, x, y, z, sy = 1) => { const m = new Mesh(geo(`js${r}`, () => new SphereGeometry(r, 14, 10)), mat(color)); m.position.set(x, y, z); m.scale.y = sy; g.add(m); return m; };
const stone = (g, r, x, y, z) => { const m = new Mesh(geo(`jo${r}`, () => new OctahedronGeometry(r)), mat(J.gem, true)); m.position.set(x, y, z); m.scale.y = 1.3; g.add(m); return m; };

export const MODELS = {
  // A row of staff lockers; the middle one has a dial of four shapes. Open: the uniform on its hook, the card on the shelf.
  locker(root, s) {
    for (const dx of [-0.62, 0, 0.62]) {
      box(root, 0.6, 1.9, 0.5, dx ? J.locker2 : J.locker, dx, 0, 0);
      for (let i = 0; i < 3; i++) box(root, 0.3, 0.02, 0.01, C.black, dx, 0.72 - i * 0.06, 0.255);
      box(root, 0.6, 0.06, 0.52, C.iron, dx, -0.98, 0);
    }
    const door = group(root, -0.3, 0, 0.26);
    box(door, 0.58, 1.86, 0.03, J.locker, 0.29, 0, 0);
    cyl(door, 0.09, 0.03, C.brass, 0.42, 0.05, 0.025, 'z', 20);
    for (let i = 0; i < 4; i++) box(door, 0.022, 0.022, 0.012, C.black, 0.42 + Math.cos(i * 1.57) * 0.055, 0.05 + Math.sin(i * 1.57) * 0.055, 0.042, { rz: i * 0.4 });
    box(door, 0.03, 0.12, 0.03, C.chrome, 0.5, -0.12, 0.03);
    if (s.open) {
      door.rotation.y = -1.9;
      box(root, 0.5, 0.02, 0.4, C.iron, 0, 0.55, 0);
      box(root, 0.16, 0.01, 0.1, '#f4f2ee', 0.08, 0.565, 0.08, { ry: 0.3 });
      box(root, 0.36, 0.7, 0.06, '#3f6fa8', 0, 0.05, -0.05);
      box(root, 0.1, 0.3, 0.06, '#3f6fa8', -0.22, 0.2, -0.05, { rz: 0.3 });
      box(root, 0.1, 0.3, 0.06, '#3f6fa8', 0.22, 0.2, -0.05, { rz: -0.3 });
    }
    return { fit: 2.3, y: 0 };
  },
  // The roster board: a cork board, the week's sheet, four pinned cards (their marks: the panel).
  roster(root) {
    box(root, 1.9, 1.2, 0.05, J.wood, 0, 0, 0);
    box(root, 1.76, 1.06, 0.02, '#b8925e', 0, 0, 0.03);
    box(root, 1.0, 0.8, 0.01, J.paper, -0.3, 0, 0.045);
    for (let i = 0; i < 6; i++) box(root, 0.86, 0.012, 0.004, '#8a7a5a', -0.3, 0.3 - i * 0.12, 0.052);
    for (let i = 0; i < 4; i++) { box(root, 0.2, 0.2, 0.012, '#f4f2ee', 0.45 + (i % 2) * 0.26, 0.2 - Math.floor(i / 2) * 0.3, 0.046, { rz: (i - 1.5) * 0.05 }); cyl(root, 0.018, 0.02, C.red, 0.45 + (i % 2) * 0.26, 0.28 - Math.floor(i / 2) * 0.3, 0.06, 'z', 10); }
    return { fit: 2.1, y: 0 };
  },
  // The camera rack: recorders with lamps, a patch panel, a sticker inside the door.
  rack(root) {
    box(root, 0.9, 1.9, 0.7, C.iron, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      box(root, 0.8, 0.26, 0.02, C.black, 0, 0.7 - i * 0.33, 0.36);
      for (let j = 0; j < 4; j++) box(root, 0.03, 0.03, 0.01, (i + j) % 3 ? J.green : '#ffd43b', -0.3 + j * 0.08, 0.76 - i * 0.33, 0.375, { glow: true });
      box(root, 0.3, 0.05, 0.01, C.ironLight, 0.2, 0.68 - i * 0.33, 0.375);
    }
    box(root, 0.24, 0.14, 0.008, '#fff7c2', 0.25, -0.7, 0.376, { rz: 0.06 });
    return { fit: 2.2, y: 0 };
  },
  // The wiring box: five coloured leads hanging, three screw terminals marked 1 2 3. Wired: three leads in.
  wirebox(root, s) {
    box(root, 1.0, 1.1, 0.22, C.steel, 0, 0, 0);
    const door = group(root, -0.5, 0, 0.11);
    box(door, 1.0, 1.1, 0.02, C.cabinet, 0.5, 0, 0);
    door.rotation.y = -2.0;
    box(root, 0.8, 0.12, 0.03, C.black, 0, 0.3, 0.12);
    for (let i = 0; i < 3; i++) cyl(root, 0.035, 0.03, C.brass, -0.25 + i * 0.25, 0.3, 0.14, 'z', 12);
    WIRE.forEach((color, i) => {
      const x = -0.36 + i * 0.18, used = s.open && i < 3;
      cyl(root, 0.018, used ? 0.5 : 0.36, color, x, used ? 0.02 : -0.3, 0.13, 'y', 8).rotation.z = used ? (i - 1) * 0.25 : 0;
      box(root, 0.05, 0.06, 0.03, color, x, -0.48, 0.13);
    });
    return { fit: 1.7, y: 0 };
  },
  // The lift: brushed doors, the call pad beside them (a card goes flat against it).
  lift(root) {
    box(root, 1.9, 2.4, 0.1, C.steel, 0, 0, 0);
    box(root, 0.86, 2.2, 0.03, '#b8c0c8', -0.44, -0.05, 0.06); box(root, 0.86, 2.2, 0.03, '#aeb6be', 0.44, -0.05, 0.06);
    box(root, 0.5, 0.14, 0.03, C.black, 0, 1.12, 0.06);
    box(root, 0.24, 0.4, 0.04, C.black, 1.2, 0, 0.03);
    box(root, 0.16, 0.16, 0.01, '#3a4a6a', 1.2, 0.06, 0.055, { glow: true });
    box(root, 0.04, 0.04, 0.012, C.red, 1.2, -0.12, 0.055, { glow: true });
    return { fit: 2.8, y: 0 };
  },
  // The breaker panel: six heavy switches, lettered A to F in the panel, and the big handle that throws them.
  breakers(root) {
    box(root, 1.5, 1.2, 0.2, C.steel, 0, 0, 0);
    box(root, 1.36, 1.06, 0.02, C.cabinetDark, 0, 0, 0.1);
    for (let i = 0; i < 6; i++) { box(root, 0.14, 0.34, 0.05, C.black, -0.5 + i * 0.2, 0.15, 0.13); box(root, 0.07, 0.14, 0.06, '#f4f2ee', -0.5 + i * 0.2, 0.22, 0.16); box(root, 0.05, 0.05, 0.01, J.green, -0.5 + i * 0.2, 0.4, 0.115, { glow: true }); }
    box(root, 0.5, 0.1, 0.06, C.red, 0, -0.32, 0.14);
    box(root, 0.3, 0.08, 0.008, '#ffd43b', 0.45, -0.42, 0.112);
    return { fit: 1.9, y: 0 };
  },
  // The jeweller's scale: two brass pans on a beam, six weights in their box, an empty pouch.
  scale(root, s) {
    box(root, 1.2, 0.06, 0.6, J.wood, 0, -0.4, 0);
    cyl(root, 0.03, 0.7, C.brass, 0, -0.03, 0, 'y', 12);
    const beam = group(root, 0, 0.3, 0);
    box(beam, 0.9, 0.03, 0.03, C.brass, 0, 0, 0);
    for (const sx of [-1, 1]) { cyl(beam, 0.006, 0.3, C.chrome, sx * 0.42, -0.15, 0, 'y', 6); cyl(beam, 0.16, 0.02, C.brass, sx * 0.42, -0.3, 0, 'y', 20); }
    beam.rotation.z = s.open ? 0 : 0.12;
    box(root, 0.5, 0.08, 0.2, C.woodDark, 0.25, -0.33, 0.2);
    [0.03, 0.035, 0.04, 0.045, 0.055, 0.065].forEach((r, i) => cyl(root, r, 0.05 + i * 0.012, C.brass, 0.05 + i * 0.085, -0.27, 0.2, 'y', 12));
    blob(root, 0.1, '#6b5a3a', -0.4, s.open ? -0.02 : -0.3, s.open ? 0 : 0.2, 0.75);
    return { fit: 1.6, y: 0 };
  },
  // The curator's door pad: four arrow keys in a cross and a slit of light.
  curdoor(root) {
    box(root, 0.5, 0.7, 0.06, C.black, 0, 0, 0);
    box(root, 0.3, 0.06, 0.01, '#ff7b6b', 0, 0.24, 0.035, { glow: true });
    for (const [x, y] of [[0, 0.08], [0.11, -0.03], [0, -0.14], [-0.11, -0.03]]) box(root, 0.09, 0.09, 0.02, J.gold, x, y, 0.04);
    return { fit: 1.0, y: 0 };
  },
  // The hook on the balcony rail and the gondola's rope.
  hook(root) {
    box(root, 2.0, 0.07, 0.07, C.brass, 0, 0.3, 0);
    box(root, 2.0, 0.8, 0.02, J.glass, 0, -0.12, 0);
    cyl(root, 0.08, 0.03, C.iron, 0, 0.42, 0, 'x', 16);
    box(root, 0.06, 0.14, 0.06, C.iron, 0, 0.36, 0);
    return { fit: 2.2, y: 0 };
  },
  // The case from above, as the one on the rope sees it: the glass lid, the stone on its cushion; cut: a round hole.
  case(root, s) {
    box(root, 1.0, 0.5, 1.0, J.navy2, 0, -0.5, 0);
    box(root, 1.1, 0.06, 1.1, J.gold, 0, -0.22, 0);
    box(root, 0.5, 0.08, 0.5, '#5a2a30', 0, -0.15, 0);
    stone(root, 0.13, 0, 0.06, 0);
    for (const [x, z] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) box(root, 0.025, 0.7, 0.025, C.chrome, x, 0.15, z);
    for (const [x, z, w, d] of [[0, 0.45, 0.92, 0.025], [0, -0.45, 0.92, 0.025], [0.45, 0, 0.025, 0.92], [-0.45, 0, 0.025, 0.92]]) box(root, w, 0.025, d, C.chrome, x, 0.5, z);
    if (s.open) cyl(root, 0.2, 0.016, J.navy2, 0, 0.5, 0, 'y', 28);
    else { cyl(root, 0.06, 0.05, C.iron, 0, 0.54, 0, 'y', 16); cyl(root, 0.012, 0.16, C.chrome, 0.1, 0.56, 0, 'x', 8); }
    return { fit: 1.9, y: 0.1 };
  },
  hang(root) {
    cyl(root, 0.012, 1.6, J.rope, 0, 0.3, 0, 'y', 6);
    box(root, 0.3, 0.14, 0.3, C.iron, 0, 1.15, 0);
    box(root, 1.6, 0.06, 0.06, C.iron, 0, 1.25, 0);
    blob(root, 0.2, J.tiger, 0, -0.55, 0);
    box(root, 0.3, 0.34, 0.2, '#3f6fa8', 0, -0.9, 0);
    return { fit: 2.6, y: 0.2 };
  },
  // The shutter and its keypad: a clock in red digits over ten keys.
  shutter(root, s) {
    const door = group(root, -0.4, s.open ? 1.1 : 0, 0);
    for (let i = 0; i < 9; i++) box(door, 1.5, 0.2, 0.04, i % 2 ? '#9aa3ad' : '#8a939d', 0, 0.8 - i * 0.2, 0);
    box(root, 0.1, 2.0, 0.1, C.iron, -1.2, 0, 0); box(root, 0.1, 2.0, 0.1, C.iron, 0.4, 0, 0);
    box(root, 0.4, 0.6, 0.06, C.black, 0.85, 0.1, 0.02);
    box(root, 0.3, 0.1, 0.01, '#ff7b6b', 0.85, 0.3, 0.055, { glow: true });
    for (let i = 0; i < 12; i++) box(root, 0.07, 0.07, 0.015, '#d5d9de', 0.75 + (i % 3) * 0.1, 0.16 - Math.floor(i / 3) * 0.1, 0.055);
    return { fit: 2.6, y: 0 };
  },
  // The van's terminal: a deep old monitor, a keyboard, cables, a mug.
  terminal(root) {
    box(root, 1.2, 0.85, 0.5, C.ironLight, 0, 0.2, -0.1);
    box(root, 1.04, 0.68, 0.02, J.screen, 0, 0.22, 0.16, { glow: true });
    for (let i = 0; i < 6; i++) box(root, 0.3 + ((i * 37) % 50) / 100, 0.024, 0.005, J.green, -0.34 + ((i * 13) % 20) / 100, 0.45 - i * 0.085, 0.175, { glow: true });
    box(root, 1.0, 0.05, 0.36, C.iron, 0, -0.3, 0.42, { rx: 0.08 });
    for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) box(root, 0.07, 0.02, 0.06, '#d5d9de', -0.4 + k * 0.08, -0.265 + r * 0.004, 0.3 + r * 0.075);
    cyl(root, 0.06, 0.13, '#f4f2ee', 0.8, -0.26, 0.3, 'y', 14);
    box(root, 1.9, 0.04, 1.0, J.van, 0, -0.35, 0.2);
    return { fit: 2.0, y: 0 };
  },
  // The winch's remote: a steel box, a red stick, two big buttons, a coiled lead.
  winch(root) {
    box(root, 0.7, 0.2, 0.5, C.iron, 0, 0, 0);
    box(root, 0.66, 0.01, 0.46, '#ffd43b', 0, 0.105, 0);
    cyl(root, 0.025, 0.24, C.chrome, -0.15, 0.22, 0, 'y', 10).rotation.z = 0.15;
    blob(root, 0.06, C.red, -0.17, 0.36, 0);
    cyl(root, 0.07, 0.04, C.red, 0.16, 0.13, -0.08, 'y', 18); cyl(root, 0.07, 0.04, '#56617f', 0.16, 0.13, 0.1, 'y', 18);
    for (let i = 0; i < 8; i++) cyl(root, 0.05, 0.012, C.black, 0.42 + i * 0.03, -0.02, 0.1, 'x', 12);
    return { fit: 1.3, y: 0.1 };
  },
  // The scope: a green round screen, two fat knobs under it.
  scope(root) {
    box(root, 0.9, 0.6, 0.5, C.ironLight, 0, 0, 0);
    cyl(root, 0.2, 0.02, '#0f2a1a', -0.15, 0.05, 0.255, 'z', 28);
    for (let i = 0; i < 9; i++) box(root, 0.03, 0.03 + Math.abs(Math.sin(i * 0.9)) * 0.14, 0.004, J.green, -0.31 + i * 0.04, 0.05, 0.268, { glow: true });
    for (const y of [0.14, -0.1]) { cyl(root, 0.07, 0.05, C.black, 0.27, y, 0.27, 'z', 20); box(root, 0.012, 0.05, 0.01, '#f4f2ee', 0.27, y + 0.03, 0.297); }
    return { fit: 1.3, y: 0 };
  },
  // The code book: red cloth, a ribbon, tabs down its side.
  book(root) {
    box(root, 0.9, 0.1, 0.64, '#7a1f1f', 0, 0, 0, { ry: 0.12 });
    box(root, 0.84, 0.08, 0.6, J.paper, 0.01, 0.005, 0, { ry: 0.12 });
    box(root, 0.9, 0.012, 0.64, '#8f2a2a', 0, 0.055, 0, { ry: 0.12 });
    box(root, 0.4, 0.014, 0.12, J.gold, 0, 0.062, -0.1, { ry: 0.12 });
    for (let i = 0; i < 4; i++) box(root, 0.06, 0.012, 0.09, ['#2f6fd6', '#2f8f4b', '#e3b341', '#d8452f'][i], 0.46, 0.0, -0.2 + i * 0.13, { ry: 0.12 });
    box(root, 0.02, 0.004, 0.5, J.gold, -0.1, 0.064, 0.2, { ry: 0.3 });
    return { fit: 1.3, y: 0 };
  },
  // The tiger's mask on its hook.
  mask(root, s) {
    box(root, 0.8, 1.0, 0.04, J.van, 0, 0, -0.06);
    cyl(root, 0.02, 0.1, C.chrome, 0, 0.36, -0.02, 'z', 8);
    if (s.open) return { fit: 1.2, y: 0 };
    blob(root, 0.26, J.tiger, 0, 0, 0.02).scale.z = 0.35;
    for (const sx of [-1, 1]) { blob(root, 0.08, J.tiger, sx * 0.2, 0.22, 0.02); blob(root, 0.035, C.black, sx * 0.1, 0.04, 0.1); }
    blob(root, 0.1, '#fff6e0', 0, -0.1, 0.07).scale.z = 0.4;
    blob(root, 0.03, C.black, 0, -0.06, 0.12);
    for (const x of [-0.1, 0, 0.1]) box(root, 0.025, 0.1, 0.01, C.black, x, 0.2, 0.1);
    return { fit: 1.2, y: 0 };
  },
};
