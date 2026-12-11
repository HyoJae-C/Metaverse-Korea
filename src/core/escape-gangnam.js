// The Gangnam escape room (강남 방탈출): "the night before the auction", in a
// made-up gallery in Cheongdam (MODU Gallery; the auction house, the painter
// and the painting are made up too). The rules: core/escape-gangnam-rules.js.
// From the street door, rooms off a hall that runs north:
//
//        ┌──────────── behind the stage (P8-P10, the lift out) ───────────┐
//        ├── the vault (P3, P6) ──┤hall├── the lab (P4, P7) ──────────────┤
//        ├── the office (P0, P2) ─┤    ├── the show room (to look at) ───┤
//        ├──────────────── the lobby (P1, P5: the crates, the badges) ────┤
//        └──── the escape café's own desk (pay here; the street door) ───┘
//
// Every door is within 6 m of the hall's middle, so one player alone does
// not spend the clock walking. Doors, racks, mirrors, the light, the safe
// and the crate move with the game's state (escape.set).
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { GRID, traceLight } from './escape-gangnam-rules.js';

export const ROOM_ESCAPE_GANGNAM = { w: 20, d: 40, h: 3.6 };

const W = 20, H = 3.6, Z0 = 15, FRONT = 20, HALL = 1.5, DOOR_W = 1.6, DOOR_H = 2.3;
// Lines across (z) and along (x) where the walls stand.
const ZL = 9, ZM = 1, ZB = -7; // lobby | office & show room | vault & lab | behind the stage
// Rooms: [x1, x2, z1, z2] (z1 north).
export const ZONES = {
  front: [-W / 2, W / 2, Z0, FRONT],
  lobby: [-W / 2, W / 2, ZL, Z0],
  office: [-W / 2, -HALL, ZM, ZL],
  show: [HALL, W / 2, ZM, ZL],
  hall: [-HALL, HALL, ZB, ZL],
  vault: [-W / 2, -HALL, ZB, ZM],
  lab: [HALL, W / 2, ZB, ZM],
  stage: [-W / 2, W / 2, -Z0 + 1, ZB],
};
// The mirror floor in the vault: GRID x GRID cells of CELL m, row 0 north.
const CELL = 0.8, GX = -7.75, GZ = -5;
export const cellAt = (cx, cy) => ({ x: GX + CELL * (cx + 0.5), z: GZ + CELL * (cy + 0.5) });

export const GANGNAM_LAYOUT = {
  zones: ZONES,
  walls: [Z0], // (the frame's: the wall between the café's desk and the game, its door at x = 0)
  desk: { x: 5.2, z: 17.6 },
  safe: { x: 8.7, z: -13.2 },
  doors: { front: { x: 0, z: Z0 }, vault: { x: -HALL, z: -3 }, lab: { x: HALL, z: -3 }, stage: { x: 0, z: ZB } },
  out: { x: -1.5, z: 17.4 },
  wait: { x: 0, z: 0 },
  // Things to look at closely ("조사하기"): the centre of each piece of
  // furniture (looked into from its edge). The ones a puzzle is on are
  // apart from the furniture around them.
  props: [
    // the café's desk (before the game: things to look at)
    { id: 'front-poster', x: -6, z: 19.85 }, { id: 'front-bench', x: -6.5, z: 16.0 }, { id: 'board', x: -9.75, z: 17.6 },
    // the lobby
    { id: 'crate1', x: -6.6, z: 13.4 }, { id: 'crate2', x: -4.4, z: 13.6 }, { id: 'badges', x: -9.6, z: 11.2 }, { id: 'catalog', x: 2.8, z: 10.4 },
    { id: 'poster', x: -2.6, z: 14.8 }, { id: 'sofa', x: -7, z: 9.9 }, { id: 'vase', x: 9.2, z: 9.7 }, { id: 'umbrella', x: 2.4, z: 14.5 },
    { id: 'guestbook', x: 4.9, z: 10.3 }, { id: 'plinth', x: -2.6, z: 10.6 }, { id: 'reception', x: 5.7, z: 12 },
    // the office
    { id: 'desk', x: -6, z: 5 }, { id: 'paintings', x: -9.75, z: 5 }, { id: 'trash', x: -4.1, z: 3.1 }, { id: 'carecard', x: -7.4, z: 1.2 },
    { id: 'bookshelf', x: -9.4, z: 2.2 }, { id: 'coat', x: -2.2, z: 8.4 }, { id: 'phone', x: -4.2, z: 7 }, { id: 'coffee', x: -8.9, z: 8.4 },
    { id: 'whiteboard', x: -5.6, z: 8.8 }, { id: 'blinds', x: -9.8, z: 7.6 }, { id: 'plant', x: -2.3, z: 1.6 }, { id: 'suitcase', x: -7.9, z: 2.9 },
    // the hall
    { id: 'dial-temp', x: -1.4, z: 0.4 }, { id: 'dial-hum', x: -1.4, z: -6.4 }, { id: 'terminal', x: 1.3, z: -6.2 },
    // the vault
    { id: 'grid', x: GX + (GRID * CELL) / 2, z: GZ + (GRID * CELL) / 2 }, { id: 'racks', x: -9.3, z: -3 }, { id: 'cctv', x: -4, z: 0.75 },
    { id: 'hygro', x: -2.1, z: -6.7 }, { id: 'wrapped', x: -8.8, z: 0.1 }, { id: 'bubble', x: -9.3, z: -6.4 }, { id: 'gloves', x: -6.4, z: 0.6 },
    { id: 'statue', x: -3, z: -6.2 }, { id: 'emptyframes', x: -5.6, z: -6.7 }, { id: 'ladder', x: -7.6, z: -6.7 }, { id: 'lamp', x: GX - 0.45, z: GZ - 0.2 },
    // the lab
    { id: 'easel', x: 5.6, z: -3 }, { id: 'cabinet', x: 9.4, z: -0.8 }, { id: 'lightbox', x: 9.3, z: -5 }, { id: 'uv', x: 6.2, z: -6.4 },
    { id: 'microscope', x: 3.2, z: -6.3 }, { id: 'solvents', x: 8.8, z: 0.55 }, { id: 'brushes', x: 3.4, z: 0.55 }, { id: 'magnifier', x: 6.4, z: 0.6 },
    { id: 'colorchart', x: 9.75, z: -3 }, { id: 'curator-note', x: 1.65, z: -5.6 }, { id: 'monitor', x: 1.65, z: -0.6 },
    // behind the stage
    { id: 'lectern', x: 2.6, z: -11.2 }, { id: 'lotboard', x: -3.2, z: -13.75 }, { id: 'safe', x: 8.7, z: -13.2 }, { id: 'crate', x: -6, z: -9.4 },
    { id: 'easel-stage', x: 0, z: -12.4 }, { id: 'paddles', x: -9.4, z: -11 }, { id: 'curtain', x: -0.2, z: -13.85 }, { id: 'spotlight', x: 9, z: -8 },
    { id: 'chairs', x: -9, z: -7.9 }, { id: 'lift', x: 5.4, z: -13.85 }, { id: 'cart', x: -8.5, z: -13.1 },
  ],
};

const C = {
  white: '#f4f2ee', white2: '#e9e6e0', floorLobby: '#d8d2c8', floorWood: '#b08a62', floorVault: '#4a4f57', wallVault: '#5e6670',
  floorLab: '#e6ebee', wallLab: '#f7fafb', floorStage: '#2a2426', wallStage: '#3b2f33', ceil: '#2c2b2e', curtain: '#8c1d2c',
  wood: '#7a5636', woodDark: '#4e351f', iron: '#3a3d42', steel: '#9aa3ad', brass: '#c9a24a', gold: '#d8b25a', glass: '#cfe6ee',
  red: '#c0392b', blue: '#2f5d8a', green: '#3f8f5a', yellow: '#e3b341', paper: '#efe7d2', canvas: '#e9e1cc', black: '#1d1c1f',
  door: '#2e3640', lampOff: '#7a2e2e', lampOn: '#3fd07a', beam: '#ff4d4d',
};
const zoneColor = { front: ['#3a3436', '#2c2628'], lobby: [C.floorLobby, C.white], office: [C.floorWood, C.white2], show: [C.floorLobby, C.white], hall: [C.floorLobby, C.white2], vault: [C.floorVault, C.wallVault], lab: [C.floorLab, C.wallLab], stage: [C.floorStage, C.wallStage] };

function signTexture(lines, bg, w = 1024, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, y, font, color] of lines) { g.fillStyle = color; g.font = font; g.fillText(text, w / 2, y, w - 40); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildEscapeGangnam(store, ROOM, EXIT) {
  const L = GANGNAM_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#18171a');
  scene.add(new THREE.HemisphereLight(0xffffff, 0x585058, 1.3), new THREE.AmbientLight(0xfff4e6, 0.45));
  for (const [x, z, power, color] of [[0, 12, 14, 0xfff6e8], [-5.7, 5, 9, 0xffe8c8], [5.7, 5, 9, 0xfff6e8], [-5.7, -3, 6, 0xc8d8ff], [5.7, -3, 11, 0xffffff], [-4, -10.5, 12, 0xffd8b8], [4, -10.5, 12, 0xffd8b8]]) {
    const lamp = new THREE.PointLight(color, power, 15);
    lamp.position.set(x, H - 0.4, z);
    scene.add(lamp);
  }
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();

  // Floors, ceilings, and a lid over each room: from one room the camera
  // must not look over a wall into the next (shown for every room but mine).
  const lids = {};
  for (const [name, [x1, x2, z1, z2]] of Object.entries(ZONES)) {
    const [floor] = zoneColor[name];
    b.add(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), floor, (x1 + x2) / 2, 0, (z1 + z2) / 2);
    b.add(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(Math.PI / 2), C.ceil, (x1 + x2) / 2, H, (z1 + z2) / 2);
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#18171a' }));
    lid.position.set((x1 + x2) / 2, H + 0.02, (z1 + z2) / 2);
    scene.add(lid);
    lids[name] = lid;
  }
  // Walls: thin boxes, a gap for each door. along: 'x' (the wall runs east-west at z = at) or 'z'.
  const wall = (along, at, from, to, gaps, color, color2 = color) => {
    const cuts = [from, ...gaps.flatMap((g) => [g - DOOR_W / 2, g + DOOR_W / 2]), to];
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], c = cuts[i + 1], len = c - a, mid = (a + c) / 2;
      if (len <= 0.01) continue;
      if (along === 'x') {
        b.box(len, H, 0.06, mid, H / 2, at - 0.03, color2);
        b.box(len, H, 0.06, mid, H / 2, at + 0.03, color);
        block(mid, at, len, 0.3);
      } else {
        b.box(0.06, H, len, at - 0.03, H / 2, mid, color);
        b.box(0.06, H, len, at + 0.03, H / 2, mid, color2);
        block(at, mid, 0.3, len);
      }
    }
    for (const g of gaps) { // the lintel over the door
      if (along === 'x') b.box(DOOR_W, H - DOOR_H, 0.14, g, (H + DOOR_H) / 2, at, color);
      else b.box(0.14, H - DOOR_H, DOOR_W, at, (H + DOOR_H) / 2, g, color);
    }
  };
  // Outer walls.
  wall('x', FRONT, -W / 2, W / 2, [EXIT.x], '#2c2628');
  wall('x', Z0, -W / 2, W / 2, [0], C.white, '#2c2628');
  for (const sx of [-1, 1]) wall('z', sx * W / 2, Z0, FRONT, [], '#2c2628');
  wall('x', -Z0 + 1, -W / 2, W / 2, [], C.wallStage);
  for (const sx of [-1, 1]) {
    wall('z', sx * W / 2, ZL, Z0, [], C.white);
    wall('z', sx * W / 2, ZM, ZL, [], sx < 0 ? C.white2 : C.white);
    wall('z', sx * W / 2, ZB, ZM, [], sx < 0 ? C.wallVault : C.wallLab);
    wall('z', sx * W / 2, -Z0 + 1, ZB, [], C.wallStage);
  }
  // Across: the lobby's north wall (open into the hall), the middle, the stage's south wall (its door).
  wall('x', ZL, -W / 2, W / 2, [0], C.white, C.white2);
  wall('x', ZM, -W / 2, -HALL, [], C.white2, C.wallVault);
  wall('x', ZM, HALL, W / 2, [], C.white, C.wallLab);
  wall('x', ZB, -W / 2, W / 2, [0], C.wallVault, C.wallStage);
  // Along the hall: the office (an open doorway), the vault, the show room (open), the lab.
  wall('z', -HALL, ZM, ZL, [5], C.white2, C.white2);
  wall('z', -HALL, ZB, ZM, [L.doors.vault.z], C.wallVault, C.white2);
  wall('z', HALL, ZM, ZL, [5], C.white2, C.white);
  wall('z', HALL, ZB, ZM, [L.doors.lab.z], C.white2, C.wallLab);
  b.add(new THREE.PlaneGeometry(1.6, 2.4), '#d9e8ef', EXIT.x, 1.2, FRONT - 0.07, { ry: Math.PI }); // the street door, glass
  // The escape café's desk (no higher than COUNTER_H: the clerk's face shows over it), a bench, a poster of the room.
  b.box(0.7, COUNTER_H - 0.05, 3.2, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, '#5a2a30');
  b.box(0.86, 0.05, 3.4, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.gold);
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.4);
  b.box(2.4, 0.42, 0.5, -6.5, 0.21, 16.0, '#6b2732');
  block(-6.5, 16.0, 2.5, 0.6);
  b.box(1.2, 1.6, 0.02, -6, 1.7, FRONT - 0.06, '#1d1c1f');
  b.box(0.9, 0.9, 0.021, -6, 1.85, FRONT - 0.065, C.gold);
  // The record board on the west wall (the three fastest teams: the frame's 'board').
  b.box(0.04, 1.3, 2.0, -W / 2 + 0.03, 1.65, 17.6, '#1d1c1f');
  for (let i = 0; i < 4; i++) b.box(0.045, 0.1, 1.6, -W / 2 + 0.035, 2.05 - i * 0.26, 17.6, i ? '#f4f2ee' : C.gold);
  // The hall: a runner down the middle, small lights low on the walls (nothing hangs across).
  b.box(1.4, 0.01, ZL - ZB - 0.4, 0, 0.006, (ZL + ZB) / 2, '#5a2a30');
  for (let z = ZB + 1; z < ZL; z += 2) for (const sx of [-1, 1]) b.box(0.05, 0.08, 0.3, sx * (HALL - 0.06), 0.3, z, '#fff3d6', { basic: true });

  // --- The lobby ------------------------------------------------------------
  // The gallery's own front desk (a guard stands by it).
  const desk = { x: 6.6, z: 12 };
  b.box(0.7, COUNTER_H - 0.05, 3.6, desk.x - 0.9, (COUNTER_H - 0.05) / 2, desk.z, C.white2);
  b.box(0.86, 0.05, 3.8, desk.x - 0.9, COUNTER_H - 0.025, desk.z, C.black);
  block(desk.x - 0.9, desk.z, 0.9, 3.8);
  // Two shipping crates, stencilled (their labels: the game's close-up).
  for (const [x, z, s] of [[-6.6, 13.4, 1.25], [-4.4, 13.6, 1.0]]) {
    b.box(1.6 * s, 1.3 * s, 0.5, x, 0.65 * s, z, '#b88a55');
    for (const dy of [0.2, 1.1]) b.box(1.62 * s, 0.08, 0.52, x, dy * s, z, '#8a6236');
    b.box(0.5, 0.36, 0.01, x - 0.3, 0.8 * s, z - 0.26, C.paper, { basic: true });
    block(x, z, 1.7 * s, 0.6);
  }
  // The visitor badges, pinned on a board on the west wall.
  b.box(0.05, 1.2, 1.9, -W / 2 + 0.05, 1.5, 11.2, C.woodDark);
  for (let i = 0; i < 6; i++) {
    b.box(0.02, 0.32, 0.24, -W / 2 + 0.09, 1.75 - Math.floor(i / 3) * 0.48, 10.6 + (i % 3) * 0.6, C.paper, { basic: true });
    b.box(0.02, 0.05, 0.05, -W / 2 + 0.1, 1.96 - Math.floor(i / 3) * 0.48, 10.6 + (i % 3) * 0.6, [C.red, C.blue, C.green, C.yellow, '#7a4aa0', '#ffffff'][i]);
  }
  // The catalog on a stand; the guest book on a small table; a sofa; a sculpture on a plinth.
  b.box(0.08, 1.1, 0.08, 2.8, 0.55, 10.4, C.black);
  b.box(0.5, 0.04, 0.38, 2.8, 1.12, 10.4, C.black, { rx: -0.4 });
  b.box(0.42, 0.02, 0.3, 2.8, 1.15, 10.38, '#1f3f66', { rx: -0.4 });
  block(2.8, 10.4, 0.6, 0.5);
  b.box(0.8, 0.75, 0.6, 4.9, 0.375, 10.3, C.wood);
  b.box(0.36, 0.04, 0.26, 4.9, 0.77, 10.3, C.paper);
  block(4.9, 10.3, 0.9, 0.7);
  b.box(2.4, 0.45, 0.9, -7, 0.225, 9.9, '#3b4a5a');
  b.box(2.4, 0.5, 0.2, -7, 0.65, 9.55, '#3b4a5a');
  block(-7, 9.85, 2.5, 1);
  b.box(0.8, 1.0, 0.8, -2.6, 0.5, 10.6, C.white);
  b.add(new THREE.TorusKnotGeometry(0.22, 0.07, 48, 8), C.gold, -2.6, 1.35, 10.6);
  block(-2.6, 10.6, 0.9, 0.9);
  // A vase of flowers, an umbrella stand, the auction poster by the door.
  b.add(new THREE.CylinderGeometry(0.2, 0.14, 0.7, 12), '#2b2b2f', 9.2, 0.35, 9.7);
  for (const [dx, dz, c] of [[0, 0, '#e8a0b4'], [0.12, 0.06, '#f4f0e0'], [-0.1, 0.08, '#e8a0b4']]) b.add(new THREE.SphereGeometry(0.11, 8, 6), c, 9.2 + dx, 0.85, 9.7 + dz);
  block(9.2, 9.7, 0.5, 0.5);
  b.add(new THREE.CylinderGeometry(0.16, 0.14, 0.5, 10), C.iron, 2.4, 0.25, 14.5);
  block(2.4, 14.5, 0.4, 0.4);
  b.box(1, 1.4, 0.02, -2.6, 1.7, Z0 - 0.06, '#1f3f66');
  b.box(0.7, 0.7, 0.021, -2.6, 1.85, Z0 - 0.065, '#e9e1cc');
  // Framed pictures all round the lobby (to look at, not puzzles).
  for (const [x, c] of [[-8.4, '#8a6f9c'], [5.2, '#4a7a8c'], [7.6, '#c49a4a']]) {
    b.box(1.1, 0.8, 0.04, x, 1.8, Z0 - 0.07, C.gold);
    b.box(0.95, 0.65, 0.045, x, 1.8, Z0 - 0.075, c);
  }

  // --- The office -------------------------------------------------------------
  b.box(1.8, 0.76, 0.9, -6, 0.38, 5, C.woodDark);
  b.box(0.6, 0.4, 0.05, -6, 1.0, 4.7, C.black); // the monitor, sticky notes round its edge
  for (const [dx, dy, c] of [[-0.33, 0.15, C.red], [0.33, 0.12, C.blue], [-0.33, -0.12, C.green], [0.33, -0.15, C.yellow]]) b.box(0.08, 0.08, 0.01, -6 + dx, 1.0 + dy, 4.73, c, { basic: true });
  b.box(0.5, 0.5, 0.5, -6, 0.25, 5.8, '#2b2b2f'); // the chair
  block(-6, 5, 1.9, 1);
  // The four small paintings on the west wall: each frame a colour, things to count inside.
  [C.red, C.blue, C.green, C.yellow].forEach((c, i) => {
    b.box(0.04, 0.6, 0.75, -W / 2 + 0.06, 1.6, 3.65 + i * 0.9, c);
    b.box(0.045, 0.48, 0.62, -W / 2 + 0.065, 1.6, 3.65 + i * 0.9, C.canvas);
  });
  b.add(new THREE.CylinderGeometry(0.17, 0.14, 0.4, 12), '#6c6f75', -4.1, 0.2, 3.1); // the bin, the shredder on it
  b.box(0.36, 0.14, 0.24, -4.1, 0.47, 3.1, C.iron);
  block(-4.1, 3.1, 0.4, 0.4);
  b.box(0.04, 0.5, 0.7, -7.4, 1.5, ZM + 0.06, C.paper, { ry: Math.PI / 2 }); // the care card, pinned
  // A bookshelf, a coat stand, a phone on a side table, a coffee machine, a whiteboard, blinds, a plant, a suitcase.
  b.box(0.5, 2.2, 1.6, -9.5, 1.1, 2.2, C.wood);
  for (let j = 0; j < 4; j++) for (let k = 0; k < 6; k++) b.box(0.3, 0.38, 0.2, -9.45, 0.35 + j * 0.5, 1.6 + k * 0.24, ['#8a3b32', '#2f5d8a', '#c9a441', '#4b6b4a', '#e9e1cc'][(j + k) % 5]);
  block(-9.5, 2.2, 0.6, 1.7);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), C.black, -2.2, 0.9, 8.4);
  b.box(0.5, 0.8, 0.2, -2.2, 1.3, 8.45, '#7a6a5a');
  block(-2.2, 8.4, 0.4, 0.4);
  b.box(0.5, 0.6, 0.5, -4.2, 0.3, 7, C.wood);
  b.box(0.22, 0.08, 0.16, -4.2, 0.64, 7, C.black);
  block(-4.2, 7, 0.6, 0.6);
  b.box(0.6, 0.9, 0.5, -8.9, 0.45, 8.4, '#3a3a3e');
  b.box(0.4, 0.4, 0.42, -8.9, 1.1, 8.4, C.steel);
  block(-8.9, 8.4, 0.7, 0.6);
  b.box(1.8, 1.0, 0.03, -5.6, 1.6, ZL - 0.08, '#fbfbf8');
  for (let i = 0; i < 5; i++) b.box(0.24, 0.16, 0.031, -6.3 + i * 0.35, 1.7 - (i % 2) * 0.25, ZL - 0.085, [C.red, C.blue, C.green, C.yellow, '#7a4aa0'][i], { basic: true });
  for (let i = 0; i < 9; i++) b.box(0.03, 0.06, 1.2, -W / 2 + 0.08, 1.2 + i * 0.12, 7.6, '#d9d4c8');
  b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 10), '#b5623a', -2.3, 0.18, 1.6);
  b.add(new THREE.IcosahedronGeometry(0.38, 1), '#4f8a52', -2.3, 0.75, 1.6);
  block(-2.3, 1.6, 0.5, 0.5);
  b.box(0.7, 0.5, 0.3, -7.9, 0.25, 2.9, '#a33a3a', { ry: 0.3 });
  block(-7.9, 2.9, 0.8, 0.5);

  // --- The show room (to look at: the gallery's current show) -----------------
  for (let i = 0; i < 4; i++) {
    const z = 2.2 + i * 1.8;
    b.box(0.04, 1.2, 1.3, W / 2 - 0.06, 1.7, z, C.gold);
    b.box(0.045, 1.05, 1.15, W / 2 - 0.065, 1.7, z, ['#355c7d', '#c06c84', '#f8b195', '#6c5b7b'][i]);
  }
  for (let i = 0; i < 3; i++) {
    b.box(1.6, 1.1, 0.04, 3.6 + i * 2.2, 1.7, ZL - 0.07, C.white2);
    b.box(1.4, 0.9, 0.045, 3.6 + i * 2.2, 1.7, ZL - 0.075, ['#99b898', '#e84a5f', '#2a363b'][i]);
  }
  b.box(2.4, 0.45, 0.6, 5.8, 0.225, 5, C.black); // a bench in the middle
  block(5.8, 5, 2.5, 0.7);

  // --- The hall -------------------------------------------------------------
  // The two climate dials either side of the vault door (far apart: two hands in a team).
  for (const z of [0.4, -6.4]) {
    b.box(0.08, 0.4, 0.3, -HALL + 0.06, 1.3, z, C.iron);
    b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 16).rotateZ(Math.PI / 2), C.steel, -HALL + 0.12, 1.32, z);
  }
  // The auction terminal by the stage door.
  b.box(0.3, 1.1, 0.4, 1.3, 0.55, -6.2, C.black);
  b.box(0.04, 0.3, 0.36, 1.13, 1.2, -6.2, '#1f6f8b', { basic: true, rz: 0.3 });
  block(1.3, -6.2, 0.4, 0.5);

  // --- The vault --------------------------------------------------------------
  // The rack: five sliding screens on the west wall; the security lamp; the sensor.
  for (let i = 0; i < 5; i++) b.box(1.3, 2.6, 0.06, -9.3, 1.35, -5 + i * 1, C.steel, { ry: Math.PI / 2 });
  b.box(1.5, 0.08, 5.2, -9.3, 2.7, -3, C.iron);
  block(-9.3, -3, 1.4, 5.2);
  // The floor grid: thin lines; the lamp on its post at the west end of a row (moved by set()).
  for (let i = 0; i <= GRID; i++) {
    b.box(GRID * CELL, 0.008, 0.02, GX + (GRID * CELL) / 2, 0.005, GZ + i * CELL, '#7c8590');
    b.box(0.02, 0.008, GRID * CELL, GX + i * CELL, 0.005, GZ + (GRID * CELL) / 2, '#7c8590');
  }
  // The CCTV screen on the south wall; a hygrometer; wrapped crates; bubble wrap; gloves; a statue under a sheet; empty frames; a ladder.
  b.box(0.9, 0.55, 0.05, -4, 2.1, ZM - 0.08, C.black);
  b.box(0.8, 0.45, 0.051, -4, 2.1, ZM - 0.085, '#3a5a4a', { basic: true });
  b.box(0.2, 0.3, 0.05, -2.1, 1.5, ZB + 0.08, '#e8e8e8');
  for (const [x, z, s] of [[-8.8, 0.1, 1], [-7.9, 0.2, 0.7]]) { b.box(0.8 * s, 1.2 * s, 0.6, x, 0.6 * s, z, '#b88a55'); block(x, z, 0.8 * s, 0.6); }
  b.add(new THREE.CylinderGeometry(0.35, 0.35, 1.1, 14), '#cfe0e8', -9.3, 0.55, -6.4);
  block(-9.3, -6.4, 0.7, 0.7);
  b.box(0.4, 0.15, 0.3, -6.4, 0.95, 0.6, '#e8e8e8');
  b.box(0.8, 0.9, 0.5, -6.4, 0.45, 0.6, C.steel);
  block(-6.4, 0.6, 0.9, 0.6);
  b.box(0.6, 0.6, 0.6, -3, 0.3, -6.2, C.white);
  b.add(new THREE.ConeGeometry(0.4, 1.2, 10), '#d9d4c8', -3, 1.2, -6.2);
  block(-3, -6.2, 0.7, 0.7);
  for (let i = 0; i < 4; i++) b.box(1.0 - i * 0.1, 0.8 - i * 0.08, 0.06, -5.6, 0.45, -6.75 + i * 0.08, C.gold, { rx: -0.15 });
  block(-5.6, -6.6, 1.1, 0.5);
  for (const dx of [-0.25, 0.25]) b.box(0.05, 2.4, 0.05, -7.6 + dx, 1.2, -6.75, C.steel, { rx: 0.15 });
  for (let i = 0; i < 6; i++) b.box(0.5, 0.04, 0.04, -7.6, 0.3 + i * 0.36, -6.72 + i * 0.05, C.steel);
  block(-7.6, -6.7, 0.6, 0.4);

  // --- The lab ------------------------------------------------------------------
  // The painting being restored, on its easel (squares to fill: the close-up).
  for (const dx of [-0.35, 0.35]) b.box(0.05, 1.8, 0.05, 5.6 + dx, 0.9, -3, C.wood, { rx: -0.1 });
  b.box(0.9, 0.9, 0.04, 5.6, 1.35, -2.95, C.canvas, { rx: -0.1 });
  block(5.6, -3, 0.9, 0.6);
  // The cabinet, the light box on the wall, the UV lamp on a cart; a microscope; solvents; brushes; a magnifier lamp; a colour chart.
  b.box(0.6, 1.9, 1.2, 9.4, 0.95, -0.8, C.steel);
  b.box(0.02, 0.06, 0.3, 9.08, 1.1, -0.8, C.iron);
  block(9.4, -0.8, 0.7, 1.3);
  b.box(0.06, 1.0, 1.6, W / 2 - 0.06, 1.6, -5, '#fdfdf8', { basic: true });
  block(9.3, -5, 0.4, 1.6);
  b.box(0.7, 0.8, 0.5, 6.2, 0.4, -6.4, C.steel);
  b.add(new THREE.CylinderGeometry(0.12, 0.18, 0.3, 12), '#5b3fa0', 6.2, 1.0, -6.4);
  block(6.2, -6.4, 0.8, 0.6);
  b.box(1.4, 0.8, 0.7, 3.2, 0.4, -6.3, C.white2);
  b.box(0.15, 0.4, 0.2, 3.2, 1.0, -6.3, C.black);
  block(3.2, -6.3, 1.5, 0.8);
  b.box(1.4, 0.85, 0.6, 8.6, 0.425, 0.55, C.white2);
  for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), ['#6d8f3a', '#b04a3a', '#c9a441', '#3a6db0', '#8a8a8a'][i], 8.1 + i * 0.25, 0.96, 0.55);
  block(8.6, 0.55, 1.5, 0.7);
  b.box(1.0, 0.85, 0.6, 3.4, 0.425, 0.55, C.white2);
  for (let i = 0; i < 6; i++) b.box(0.02, 0.3, 0.02, 3.1 + i * 0.12, 1.0, 0.55, C.wood, { rz: (i - 2.5) * 0.08 });
  block(3.4, 0.55, 1.1, 0.7);
  b.box(0.7, 0.85, 0.5, 6.4, 0.425, 0.6, C.white2);
  b.add(new THREE.TorusGeometry(0.16, 0.03, 8, 20), C.steel, 6.4, 1.3, 0.6);
  block(6.4, 0.6, 0.8, 0.6);
  for (let i = 0; i < 9; i++) b.box(0.02, 0.18, 0.18, W / 2 - 0.05, 1.3 + Math.floor(i / 3) * 0.24, -3.25 + (i % 3) * 0.24, ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#8e44ad', '#7f5539', '#2c2c2c'][i], { basic: true });
  b.box(0.03, 0.8, 1.0, HALL + 0.08, 1.5, -5.6, '#c7a77a'); // the curator's board (her drawings pinned on it)
  for (let i = 0; i < 3; i++) b.box(0.031, 0.22, 0.26, HALL + 0.085, 1.6 - (i % 2) * 0.25, -5.95 + i * 0.33, C.paper, { basic: true });
  b.box(0.04, 0.5, 0.8, HALL + 0.08, 1.9, -0.6, C.black); // the screen showing the vault (in a team: where the light shows)
  b.box(0.041, 0.42, 0.7, HALL + 0.085, 1.9, -0.6, '#16282f', { basic: true });

  // --- Behind the stage ----------------------------------------------------------
  const ZS = -Z0 + 1;
  // The red curtain along the north wall, the stage's lift door, a spotlight on a stand.
  for (let i = 0; i < 14; i++) b.box(0.6, H - 0.2, 0.12, -6.8 + i * 0.55, (H - 0.2) / 2, ZS + 0.14 + (i % 2) * 0.06, C.curtain);
  b.box(1.8, 2.5, 0.06, 5.4, 1.25, ZS + 0.06, '#4a4048');
  b.box(2.0, 0.12, 0.1, 5.4, 2.56, ZS + 0.07, C.gold);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 6), C.black, 9, 0.9, -8);
  b.add(new THREE.CylinderGeometry(0.22, 0.16, 0.4, 12).rotateX(Math.PI / 2.6), C.black, 9, 1.9, -8.1);
  block(9, -8, 0.5, 0.5);
  // The lectern (its drawer holds the gavel), the board for the five lot cards, the easel the lot goes on.
  b.box(0.8, 1.15, 0.6, 2.6, 0.575, -11.2, C.woodDark);
  b.box(0.9, 0.05, 0.6, 2.6, 1.18, -11.25, C.wood, { rx: 0.25 });
  b.box(0.3, 0.06, 0.2, 2.6, 1.22, -11.3, C.gold); // the brass plate on top
  block(2.6, -11.2, 0.9, 0.7);
  b.box(2.6, 1.2, 0.05, -3.2, 1.7, ZS + 0.26, C.black);
  for (let i = 0; i < 5; i++) b.box(0.4, 0.55, 0.01, -4.2 + i * 0.5, 1.7, ZS + 0.29, C.paper, { basic: true });
  for (const dx of [-0.4, 0.4]) b.box(0.06, 1.9, 0.06, dx, 0.95, -12.4, C.gold, { rx: -0.1 });
  b.box(1.0, 0.06, 0.2, 0, 0.8, -12.3, C.gold);
  block(0, -12.4, 1.0, 0.5);
  // The safe; the crate (it goes onto the stage at the end: moved by set()); paddles on a rack; stacked chairs; the cart.
  b.box(1.2, 1.4, 0.9, 8.7, 0.7, -13.2, '#2f3b33');
  block(8.7, -13.2, 1.3, 1.0);
  b.box(0.06, 1.4, 1.8, -W / 2 + 0.06, 1.4, -11, C.wood);
  for (let i = 0; i < 12; i++) {
    b.box(0.02, 0.24, 0.24, -W / 2 + 0.12, 1.75 - Math.floor(i / 6) * 0.5, -11.75 + (i % 6) * 0.3, '#f4f2ee', { basic: true });
    b.box(0.02, 0.24, 0.03, -W / 2 + 0.12, 1.5 - Math.floor(i / 6) * 0.5, -11.75 + (i % 6) * 0.3, C.black);
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.box(0.5, 0.06, 0.5, -9 + j * 0.6, 0.45 + i * 0.12, -7.9, '#6b2732');
  block(-8.4, -7.9, 1.9, 0.6);
  b.box(0.9, 0.12, 0.6, -8.5, 0.25, -13.1, C.steel);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6).rotateZ(0.3), C.steel, -8.95, 0.7, -13.1);
  block(-8.5, -13.1, 1.0, 0.7);

  // Signs: the gallery's name over the desk; a plate over each door (pictures: no words to read).
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTexture([
    ['MODU GALLERY', 110, '700 120px Georgia, serif', '#1d1c1f'], ['모두 갤러리 · 청담', 200, '500 54px system-ui, sans-serif', '#6a6560'],
  ], '#f4f2ee') }));
  sign.position.set(W / 2 - 0.04, 2.7, desk.z);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: signTexture([
    ['🔨  경매 전날 밤', 110, '800 96px system-ui, sans-serif', '#d8b25a'], ['THE NIGHT BEFORE THE AUCTION', 205, '600 52px system-ui, sans-serif', '#f4f2ee'],
  ], '#1d1c1f') }));
  front.position.set(0, 2.95, Z0 + 0.09);
  scene.add(front);
  const plates = [['🖼️  ❄️', -HALL - 0.08, L.doors.vault.z, Math.PI / 2], ['🔬', HALL + 0.08, L.doors.lab.z, -Math.PI / 2], ['🔨', 0, ZB + 0.08, 0]];
  for (const [text, x, z, ry] of plates) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), new THREE.MeshBasicMaterial({ map: signTexture([[text, 64, '72px system-ui, sans-serif', '#f4f2ee']], '#1d1c1f', 512, 128) }));
    m.position.set(x, DOOR_H + 0.4, z);
    m.rotation.y = ry;
    scene.add(m);
  }
  b.flush(scene);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- What moves ------------------------------------------------------------------
  const state = { open: { front: false, vault: false, lab: false, stage: false }, racks: false, board: null, turns: null, beam: false, safe: false, crate: false, out: false, pulled: null };
  const lampOff = new THREE.MeshBasicMaterial({ color: C.lampOff }), lampOn = new THREE.MeshBasicMaterial({ color: C.lampOn });
  const doorMat = new THREE.MeshLambertMaterial({ color: C.door });
  // Doors: [name, hinge x, z, the way it lies (0: across x, 1: along z)].
  const doors = [['front', -DOOR_W / 2, Z0, 0], ['vault', -HALL, L.doors.vault.z - DOOR_W / 2, 1], ['lab', HALL, L.doors.lab.z - DOOR_W / 2, 1], ['stage', -DOOR_W / 2, ZB, 0]].map(([name, x, z, along]) => {
    const hinge = new THREE.Group();
    hinge.position.set(x, 0, z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(along ? 0.08 : DOOR_W, DOOR_H, along ? DOOR_W : 0.08), doorMat);
    leaf.position.set(along ? 0 : DOOR_W / 2, DOOR_H / 2, along ? DOOR_W / 2 : 0);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lampOff);
    lamp.position.set(along ? 0 : DOOR_W / 2, DOOR_H + 0.12, along ? DOOR_W / 2 : 0);
    hinge.add(leaf);
    scene.add(hinge, lamp);
    lamp.position.add(hinge.position);
    const d = L.doors[name];
    block(d.x, d.z, along ? 0.3 : DOOR_W, along ? DOOR_W : 0.3, () => state.open[name]);
    return { name, hinge, lamp, along, a: 0 };
  });
  // The paintings slide out of the rack once the light reaches its sensor; the one pulled comes further.
  const rackFaces = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.85), new THREE.MeshLambertMaterial({ color: C.canvas }));
    m.position.set(-9.3, 1.4, -5 + i);
    m.rotation.y = 0;
    scene.add(m);
    return m;
  });
  let rackA = 0;
  // The mirrors on the grid and the light: rebuilt when the board or the turns change.
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);
  let drawn = '';
  const beamMat = new THREE.MeshBasicMaterial({ color: C.beam, transparent: true, opacity: 0.85 });
  function drawBoard() {
    const key = JSON.stringify([state.board, state.turns, state.beam]);
    if (key === drawn) return;
    drawn = key;
    boardGroup.clear();
    const bd = state.board;
    if (!bd) return;
    const turns = state.turns || bd.mirrors.map((m) => m.m);
    bd.mirrors.forEach((m, i) => {
      const { x, z } = cellAt(m.x, m.y);
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.5, 8), new THREE.MeshLambertMaterial({ color: m.fixed ? C.iron : C.brass }));
      stand.position.y = 0.25;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.03), new THREE.MeshBasicMaterial({ color: C.glass }));
      glass.position.y = 0.75;
      glass.rotation.y = (m.fixed ? m.m : turns[i]) === '/' ? Math.PI / 4 : -Math.PI / 4;
      g.add(stand, glass);
      boardGroup.add(g);
    });
    for (const [cx, cy] of bd.blocks) {
      const { x, z } = cellAt(cx, cy);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), new THREE.MeshLambertMaterial({ color: C.white2 }));
      p.position.set(x, 0.7, z);
      boardGroup.add(p);
    }
    {
      const { x, z } = cellAt(...bd.filter);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.6, 0.66), new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.35 }));
      f.position.set(x, 0.75, z);
      boardGroup.add(f);
    }
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 10).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff6c8' }));
    const lampAt = cellAt(-1, bd.lamp);
    lamp.position.set(lampAt.x + 0.25, 0.75, lampAt.z);
    const sensorAt = cellAt(...bd.sensor);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), state.beam && traceLight(bd, turns).hit ? lampOn : lampOff);
    sensor.position.set(sensorAt.x, 0.75, sensorAt.z);
    boardGroup.add(lamp, sensor);
    // The light, cell to cell, as far as it goes (only where it can be seen: state.beam).
    if (!state.beam) return;
    const pts = [[-1, bd.lamp, false]];
    const at = new Map(bd.mirrors.map((m, i) => [`${m.x},${m.y}`, m.fixed ? m.m : turns[i]]));
    const blocks = new Set(bd.blocks.map(([x, y]) => `${x},${y}`));
    let x = -1, y = bd.lamp, d = [1, 0], red = false;
    for (let s = 0; s < 40; s++) {
      x += d[0]; y += d[1];
      if (x === bd.filter[0] && y === bd.filter[1]) red = true;
      pts.push([x, y, red]);
      if (x < 0 || y < 0 || x >= GRID || y >= GRID || blocks.has(`${x},${y}`)) break;
      const m = at.get(`${x},${y}`);
      if (m) d = m === '/' ? [-d[1], -d[0]] : [d[1], d[0]];
    }
    for (let i = 1; i < pts.length; i++) {
      const a = cellAt(pts[i - 1][0], pts[i - 1][1]), c = cellAt(pts[i][0], pts[i][1]);
      const len = Math.hypot(c.x - a.x, c.z - a.z);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, len), pts[i - 1][2] ? beamMat : new THREE.MeshBasicMaterial({ color: '#fff6c8' }));
      seg.position.set((a.x + c.x) / 2, 0.75, (a.z + c.z) / 2);
      seg.lookAt(c.x, 0.75, c.z);
      boardGroup.add(seg);
    }
  }
  // The safe's door; the crate behind the stage, which goes onto the easel; the lift's lamp.
  const safeHinge = new THREE.Group();
  safeHinge.position.set(8.1, 0.7, -12.73);
  const safeDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.25, 0.06), new THREE.MeshLambertMaterial({ color: '#3d4d43' }));
  safeDoor.position.set(0.55, 0, 0);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 16).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: C.brass }));
  dial.position.set(0.55, 0.1, 0.05);
  safeHinge.add(safeDoor, dial);
  scene.add(safeHinge);
  let safeA = 0;
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.25), new THREE.MeshLambertMaterial({ color: '#b88a55' }));
  scene.add(crate);
  let crateA = 0;
  const outLamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampOff);
  outLamp.position.set(5.4, 2.75, ZS + 0.12);
  scene.add(outLamp);

  const zoneOf = (x, z) => Object.keys(ZONES).find((k) => { const [x1, x2, z1, z2] = ZONES[k]; return x >= x1 && x <= x2 && z >= z1 && z <= z2; }) || 'hall';
  let mine = 'front';
  function tick(dt, pos) {
    if (pos) {
      mine = zoneOf(pos.x, pos.z);
      for (const [k, lid] of Object.entries(lids)) lid.visible = k !== mine;
    }
    const k = Math.min(1, dt * 4);
    for (const d of doors) {
      d.a += ((state.open[d.name] ? 1 : 0) - d.a) * k;
      d.hinge.rotation.y = d.along ? d.a * 1.6 * (d.hinge.position.x < 0 ? -1 : 1) : -d.a * 1.6;
      d.lamp.material = state.open[d.name] ? lampOn : lampOff;
    }
    rackA += ((state.racks ? 1 : 0) - rackA) * k;
    rackFaces.forEach((m, i) => { m.position.x = -9.3 + rackA * (state.pulled === i ? 1.2 : 0.45); m.updateMatrix(); });
    drawBoard();
    safeA += ((state.safe ? 1 : 0) - safeA) * k;
    safeHinge.rotation.y = -safeA * 1.8;
    crateA += ((state.crate ? 1 : 0) - crateA) * Math.min(1, dt * 1.5);
    crate.position.set(-6 + crateA * 6, 0.45 + crateA * 0.5, -9.4 - crateA * 2.9);
    outLamp.material = state.out ? lampOn : lampOff;
  }
  tick(1, { x: 0, z: 17 });

  // People already here: a guard by the desk, a couple looking at the show.
  const visitors = [{ x: 7.6, z: 13.8, ry: -Math.PI / 2 }, { x: 8.6, z: 4, ry: -Math.PI / 2 }, { x: 8.8, z: 5.2, ry: -Math.PI / 2 - 0.4 }];
  for (const v of visitors) block(v.x, v.z, 0.6, 0.6);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    // The camera stays in the room I am in (as in the Euljiro room).
    camBlocked: (x, z) => { const [x1, x2, z1, z2] = ZONES[mine]; return x < x1 + 0.3 || x > x2 - 0.3 || z < z1 + 0.3 || z > z2 - 0.3; },
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors },
    tick,
    // The game's state, shown: doors { vault, lab, stage }, the racks out
    // (and which painting is pulled), the board and its mirrors' turns, the
    // light (beam: where it can be seen), the safe, the crate on stage, the lift.
    escape: { layout: L, set(next) { Object.assign(state, next); } },
  };
}
