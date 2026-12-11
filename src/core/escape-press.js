// The Euljiro basement (을지로 지하실): an escape room in a closed print
// shop. A made-up shop, not a real one: Euljiro's lanes have been full of
// small print shops since the 1960s, and this is what one might have left
// behind. From the street door: the escape café's front desk, then down
// "the stairs" (a door) three rooms in a row, each behind a locked door:
//   the office      cases of lead type, the owner's desk, a mirror, the
//                   composing table
//   the workshop    the letterpress, the light table, tins of ink, two
//                   levers at opposite corners
//   the store room  the dispatch ledger, the old safe, the back door out
// The doors, levers, lamps and the safe move with the game's state
// (escape.set, from game/escape-room.js); the rules: core/escape-rules.js.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';

export const ROOM_ESCAPE_PRESS = { w: 14, d: 44, h: 3.4 };

const W = 14, H = 3.4, Z0 = 22;
const DOOR_W = 1.7, DOOR_H = 2.3;
// The last room is a real basement (Yozi 2026-12-10: "how about really going down"): its floor is DROP lower,
// down a stair that starts inside its door. STAIR: where the steps begin and end (z), HALF: half their width.
const DROP = 1.6, STEPS = 8, STAIR = [-9.2, -12.0], HALF = 1.1;
// Where things are (x, z): the game's prompts use the same places.
export const PRESS_LAYOUT = {
  walls: [13, 2, -9], // the three walls across the room, each with a door in the middle (0: down from the desk)
  desk: { x: 4.4, z: 16.6 },
  wait: { x: 0, z: 14.6 }, // where you stand when the door downstairs opens
  levers: [{ x: -5.9, z: 0.7 }, { x: 5.9, z: -7.7 }],
  safe: { x: 0, z: -20.3 },
  out: { x: 0, z: 15 }, // back by the desk, when the game is over
  // The way out comes round to the lobby (Yozi 2026-12-11: "escaping could bring you back to the
  // shop's lobby"): through the back door, up the back stair, out of the side door by the lockers.
  back: { x: -3.6, z: 14.3 },
  // Things to look at closely ("조사하기"): each tells a line of the shop's
  // story (escape.prop.<id>), and in a game some hold a clue, a lock or a
  // step of a puzzle (game/escape-room.js: what each does).
  props: [
    { id: 'poster', x: -6.3, z: 19.5 }, { id: 'lockers', x: -6.2, z: 14.3 },
    { id: 'drawers', x: -6.2, z: 4.9 }, { id: 'calendar', x: 6.6, z: 10.1 }, { id: 'apron', x: -3.6, z: 12.6 }, { id: 'radio', x: 3.4, z: 12.2 },
    { id: 'machine', x: 5.4, z: -3.6 }, { id: 'inks', x: 2.9, z: -8.4 }, { id: 'fuse', x: -2.6, z: 1.6 }, { id: 'rolls', x: -5.3, z: -7.3 },
    { id: 'books', x: -6.3, z: -11.2 }, { id: 'drawings', x: 4.6, z: -20.6 }, { id: 'chairs', x: -4.2, z: -20.4 }, { id: 'photo', x: 6.3, z: -17.4 },
    // (furniture: desks, a cabinet, benches and tables)
    { id: 'bench', x: -4.4, z: 21.2 }, { id: 'board', x: 4, z: 21.6 },
    { id: 'desk', x: 3, z: 7.2 }, { id: 'cabinet', x: -4.5, z: 2.7 }, { id: 'phone', x: -1.8, z: 12.6 }, { id: 'trash', x: -2.2, z: 5 },
    { id: 'cutter', x: -1.5, z: -7.5 }, { id: 'workbench', x: 6.0, z: -1.4 }, { id: 'toolbox', x: 5.7, z: 0.0 }, { id: 'cart', x: 1.2, z: 0.6 }, { id: 'lunch', x: -2, z: -5.6 },
    { id: 'trunk', x: -5.8, z: -14.4 }, { id: 'binding', x: 3.4, z: -17 }, { id: 'ledger', x: 6.3, z: -11.2 }, { id: 'ladder', x: -6.2, z: -20.4 },
    // (what the puzzles are on)
    { id: 'plate', x: -4.6, z: 8.2 }, { id: 'mirror', x: 5.9, z: 6.2 }, { id: 'lighttable', x: -4.4, z: -3.2 }, { id: 'gate', x: 0.6, z: -7.4 },
    { id: 'typecase', x: -5.6, z: -5.5 }, { id: 'safe', x: 0, z: -20.3 }, { id: 'backdoor', x: 2.3, z: -20.4 }, { id: 'line', x: 0, z: -13.4 },
  ],
};
// (where the furniture stands)
const P = { types: { x: -4.6, z: 8.2 }, order: { x: 5.6, z: 6.2 }, plates: { x: -4.4, z: -3.2 }, pad: { x: 4.2, z: -3.4 } };

const C = {
  lobbyFloor: '#cdbb9c', lobbyWall: '#f1e9da', lobbyCeil: '#3a332c', counter: '#5b4330', counterTop: '#e9dcc3',
  floor: '#6f6a63', wall: '#8b8378', wall2: '#7d766c', ceil: '#2c2925', door: '#3f4b57', frame: '#23262b',
  wood: '#6b4a2e', woodDark: '#4e351f', paper: '#efe7d2', paperOld: '#d9cfb4', iron: '#3a3d42', ironLight: '#5a5f66', lead: '#9aa0a6',
  brass: '#b8923a', safe: '#2f3b33', string: '#c9bfa6', lampOff: '#7a2e2e', lampOn: '#3fd07a',
};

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

export function buildEscapePress(store, ROOM, EXIT) {
  const L = PRESS_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1b1917');
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x5a5048, 1.25), new THREE.AmbientLight(0xffe9c8, 0.45));
  // A warm lamp over the desk, a bare bulb in each room downstairs.
  for (const [z, power, color] of [[17.5, 14, 0xfff0d8], [7.5, 9, 0xffd9a0], [-3.5, 9, 0xffd9a0], [-15.5, 9, 0xffe2b0]]) {
    const lamp = new THREE.PointLight(color, power, 16);
    lamp.position.set(0, H - 0.5 - (z < L.walls[2] ? DROP : 0), z);
    scene.add(lamp);
  }
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();
  // Everything built north of the last wall stands on the basement's floor.
  const add0 = b.add.bind(b);
  // What stands in the workshop against the basement's wall is drawn apart:
  // from the basement the camera is behind you, low on the stair, and looks
  // through that wall, so those things are hidden there (tick).
  const byWall = new Batch();
  b.add = (geo, color, x = 0, y = 0, z = 0, o) => (z > L.walls[2] && z < L.walls[2] + 1 && y > 0.05 && y < H - 0.1
    ? byWall.add(geo, color, x, y, z, o) : add0(geo, color, x, z < L.walls[2] - 0.05 ? y - DROP : y, z, o));
  const zones = [[13, Z0], [2, 13], [-9, 2], [-Z0, -9]]; // (south to north: the desk, then the three rooms)

  // Floors, side walls and ceilings, room by room.
  zones.forEach(([z1, z2], i) => {
    const zc = (z1 + z2) / 2, len = z2 - z1, lobby = i === 0;
    b.add(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2), lobby ? C.lobbyFloor : C.floor, 0, 0, zc);
    const low = i === 3 ? DROP : 0; // (the basement: the same ceiling, a floor further down)
    add0(new THREE.PlaneGeometry(W, len).rotateX(Math.PI / 2), lobby ? C.lobbyCeil : C.ceil, 0, H, zc);
    add0(new THREE.PlaneGeometry(len, H + low), lobby ? C.lobbyWall : i % 2 ? C.wall : C.wall2, -W / 2, (H - low) / 2, zc, { ry: Math.PI / 2 });
    add0(new THREE.PlaneGeometry(len, H + low), lobby ? C.lobbyWall : i % 2 ? C.wall : C.wall2, W / 2, (H - low) / 2, zc, { ry: -Math.PI / 2 });
    if (!lobby) for (let z = z1 + 1.1; z < z2; z += 2.2) b.box(W, 0.004, 0.03, 0, 0.002, z, '#5f5a54'); // (seams in the concrete)
  });
  b.add(new THREE.PlaneGeometry(W, H), C.lobbyWall, 0, H / 2, Z0, { ry: Math.PI });
  add0(new THREE.PlaneGeometry(W, H + DROP), C.wall2, 0, (H - DROP) / 2, -Z0);
  b.add(new THREE.PlaneGeometry(2, 2.4), '#d9e8ef', EXIT.x, 1.2, Z0 - 0.03, { ry: Math.PI }); // the door you came in by

  // The walls across: each face is seen only from its own room (a camera
  // behind you in the last room looks through), so they are drawn apart.
  const faces = zones.map(() => new Batch());
  const side = (W - DOOR_W) / 2;
  const frames = L.walls.map(() => new Batch());
  L.walls.forEach((z, i) => {
    const south = faces[i], north = faces[i + 1];
    const cs = i === 0 ? C.lobbyWall : i % 2 ? C.wall2 : C.wall, cn = i % 2 ? C.wall2 : C.wall;
    for (const sx of [-1, 1]) {
      const x = sx * (DOOR_W / 2 + side / 2);
      south.add(new THREE.PlaneGeometry(side, H), cs, x, H / 2, z + 0.06);
      north.add(new THREE.PlaneGeometry(side, H), cn, x, H / 2, z - 0.06, { ry: Math.PI });
      block(x, z, side, 0.3);
    }
    south.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cs, 0, (H + DOOR_H) / 2, z + 0.06);
    north.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cn, 0, (H + DOOR_H) / 2, z - 0.06, { ry: Math.PI });
    if (i === 2) north.add(new THREE.PlaneGeometry(W, DROP), cn, 0, -DROP / 2, z - 0.06, { ry: Math.PI }); // (the basement's wall goes on down)
    // The frame: drawn until you are through it (behind you it would stand
    // between the camera and you).
    for (const sx of [-1, 1]) frames[i].box(0.1, DOOR_H, 0.2, sx * (DOOR_W / 2 + 0.05), DOOR_H / 2, z, C.frame);
    frames[i].box(DOOR_W + 0.2, 0.1, 0.2, 0, DOOR_H + 0.05, z, C.frame);
  });
  // A lid over each room downstairs: from a room nearer the street the
  // camera would look over the wall into the rooms ahead.
  const lids = zones.map(([z1, z2]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#1b1917' }));
    m.position.set(0, H + 0.02, (z1 + z2) / 2);
    scene.add(m);
    return m;
  });
  const frameGroups = frames.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });
  const faceGroups = faces.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });

  // --- The front desk -----------------------------------------------------
  // (no higher than COUNTER_H, so the owner's face shows over it: core/counter-face.js)
  b.box(0.7, COUNTER_H - 0.05, 3.4, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.counter);
  b.box(0.86, 0.05, 3.6, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.counterTop);
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.6);
  b.box(0.2, 0.1, 0.2, L.desk.x - 0.9, COUNTER_H + 0.05, L.desk.z + 1.4, C.brass); // a desk bell at the end, a rack of keys on the wall
  for (let i = 0; i < 5; i++) b.box(0.04, 0.16, 0.02, W / 2 - 0.08, 1.7, L.desk.z - 0.8 + i * 0.4, C.brass, { ry: Math.PI / 2 });
  b.box(0.04, 0.5, 2.2, W / 2 - 0.06, 1.75, L.desk.z, C.woodDark);
  // A bench to wait on, lockers for bags.
  b.box(2.6, 0.42, 0.5, -4.4, 0.21, Z0 - 0.5, C.wood);
  block(-4.4, Z0 - 0.5, 2.7, 0.6);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) b.box(0.5, 0.5, 0.42, -W / 2 + 0.26, 0.3 + j * 0.54, 14.2 + i * 0.56, (i + j) % 2 ? '#c96a3a' : '#d9a441', { ry: Math.PI / 2 });
  block(-W / 2 + 0.3, 15.05, 0.6, 2.4);
  // Old posters on the west wall (blank proofs: the story is downstairs).
  for (const [z, c] of [[18.3, '#b9473a'], [19.5, '#2f5d8a'], [20.7, '#d9a441']]) {
    b.box(0.02, 1.1, 0.8, -W / 2 + 0.03, 1.7, z, C.paper);
    b.box(0.025, 0.5, 0.6, -W / 2 + 0.035, 1.85, z, c);
  }

  // --- The type room ------------------------------------------------------
  // Cases of type along the west wall: shallow drawers, row over row.
  for (let i = 0; i < 4; i++) {
    const z = 3.6 + i * 2.5;
    b.box(0.6, 2.1, 2.1, -W / 2 + 0.32, 1.05, z, C.woodDark);
    for (let j = 0; j < 7; j++) b.box(0.04, 0.2, 1.9, -W / 2 + 0.64, 0.25 + j * 0.27, z, j % 2 ? C.wood : '#7a5636');
    block(-W / 2 + 0.32, z, 0.7, 2.2);
  }
  // The composing table with the open type case on it.
  b.box(2.2, 0.9, 1.1, P.types.x, 0.45, P.types.z - 0.9, C.wood);
  b.box(1.5, 0.08, 0.8, P.types.x, 0.98, P.types.z - 0.9, C.woodDark, { rx: 0.25 });
  b.box(1.1, 0.03, 0.36, P.types.x, 1.04, P.types.z - 0.9, C.ironLight, { rx: 0.25 }); // the plate: four raised digits
  for (let i = 0; i < 4; i++) b.box(0.2, 0.05, 0.26, P.types.x - 0.39 + i * 0.26, 1.075, P.types.z - 0.9, C.lead, { rx: 0.25 });
  block(P.types.x, P.types.z - 0.9, 2.3, 1.2);
  // A mirror by the east wall (a printer reads his type in it), bundles of paper.
  b.box(0.06, 1.5, 1.0, W / 2 - 0.05, 1.55, P.order.z, C.woodDark);
  b.box(0.02, 1.3, 0.8, W / 2 - 0.09, 1.55, P.order.z, '#cfe6ee', { basic: true });
  b.box(0.022, 0.5, 0.06, W / 2 - 0.1, 1.75, P.order.z - 0.12, '#eef7fa', { basic: true, rx: 0.5 });
  for (const [x, z, n] of [[5.6, 11.6, 4], [4.6, 11.9, 2], [5.9, 4.2, 3]]) {
    for (let k = 0; k < n; k++) b.box(0.9, 0.22, 0.65, x, 0.11 + k * 0.23, z, k % 2 ? C.paper : C.paperOld, { ry: k * 0.12 });
    block(x, z, 1, 0.75);
  }

  // --- The press room -----------------------------------------------------
  // The letterpress: a heavy iron bed, the big flywheel, the round platen.
  {
    const x = P.pad.x + 1.2, z = P.pad.z;
    b.box(1.6, 0.9, 2.6, x, 0.45, z, C.iron);
    b.box(1.3, 0.5, 1.5, x, 1.15, z - 0.3, C.ironLight);
    b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 20).rotateZ(Math.PI / 2), C.iron, x + 0.9, 1.1, z + 0.5);
    b.add(new THREE.CylinderGeometry(0.16, 0.16, 1.5, 12).rotateX(Math.PI / 2), C.lead, x, 1.5, z - 0.3);
    b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 18).rotateX(Math.PI / 2.4), C.ironLight, x - 0.1, 1.75, z + 0.7);
    block(x + 0.1, z, 2.1, 2.8);
    // Its nine keys, on a post in front.
    b.box(0.1, 1, 0.1, P.pad.x - 0.2, 0.5, P.pad.z, C.iron);
    b.box(0.08, 0.5, 0.5, P.pad.x - 0.24, 1.2, P.pad.z, C.frame);
    for (let i = 0; i < 9; i++) b.box(0.03, 0.1, 0.1, P.pad.x - 0.29, 1.34 - Math.floor(i / 3) * 0.14, P.pad.z - 0.14 + (i % 3) * 0.14, C.brass);
    block(P.pad.x - 0.2, P.pad.z, 0.3, 0.6);
  }
  // The light table with the three plates, tins of ink beside it.
  b.box(2, 0.85, 1.2, P.plates.x - 1.2, 0.425, P.plates.z, C.wood);
  b.box(1.7, 0.05, 1, P.plates.x - 1.2, 0.88, P.plates.z, '#fdf6e0', { basic: true });
  [['#22b8cf', -0.5], ['#e64980', 0], ['#fcc419', 0.5]].forEach(([c, dz]) => {
    b.box(0.4, 0.012, 0.4, P.plates.x - 1.2, 0.915, P.plates.z + dz, c, { basic: true });
    b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.24, 12), c, -W / 2 + 0.4, 0.12, P.plates.z + 1.4 + dz * 0.7);
  });
  block(P.plates.x - 1.2, P.plates.z, 2.1, 1.3);
  b.box(0.5, 0.012, 0.36, P.plates.x - 1.2, 0.925, P.plates.z, C.paper, { ry: 0.2 }); // (the order, laid on the light)
  // The basement door's number lock.
  b.box(0.22, 0.32, 0.06, 1.25, 1.3, L.walls[2] + 0.1, C.frame);
  for (let i = 0; i < 9; i++) b.box(0.04, 0.04, 0.02, 1.19 + (i % 3) * 0.06, 1.38 - Math.floor(i / 3) * 0.07, L.walls[2] + 0.14, C.brass);
  // Rolls of paper in the corner.
  for (const [x, z] of [[-5.9, -7.9], [-5.1, -8.2], [5.9, 0.9]]) {
    b.add(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 14), C.paper, x, 0.6, z);
    block(x, z, 0.85, 0.85);
  }

  // --- The store room -----------------------------------------------------
  // The drying line across the room, five sheets pegged to it.
  b.box(W - 0.4, 0.015, 0.015, 0, 2.25, -14.2, C.string);
  for (let i = 0; i < 5; i++) {
    b.box(0.62, 0.86, 0.01, -3 + i * 1.5, 1.8, -14.2, i % 2 ? C.paper : C.paperOld, { rz: (i - 2) * 0.03 });
    b.box(0.05, 0.1, 0.04, -3 + i * 1.5, 2.25, -14.2, C.wood);
  }
  // Shelves of bound books and boxes along both walls.
  for (const sx of [-1, 1]) {
    for (const z of [-11.2, -17.4]) {
      b.box(0.55, 2.2, 2.6, sx * (W / 2 - 0.3), 1.1, z, C.woodDark);
      for (let j = 0; j < 4; j++) for (let k = 0; k < 5; k++) b.box(0.3, 0.36, 0.38, sx * (W / 2 - 0.5), 0.34 + j * 0.52, z - 0.96 + k * 0.48, ['#8a3b32', '#2f5d8a', '#c9a441', '#4b6b4a', '#6b4a6e'][(j * 2 + k) % 5]);
      block(sx * (W / 2 - 0.3), z, 0.7, 2.7);
    }
  }
  // The safe against the far wall.
  b.box(1.5, 1.7, 0.9, L.safe.x, 0.85, -Z0 + 0.5, C.safe);
  b.box(1.2, 1.4, 0.04, L.safe.x, 0.85, -Z0 + 0.94, '#16130f'); // (inside, behind its door)
  block(L.safe.x, -Z0 + 0.5, 1.7, 1.1);
  // The back door to the lane, with its own number lock.
  b.box(1.2, 2.2, 0.06, 2.3, 1.1, -Z0 + 0.04, C.door);
  b.box(1.36, 0.1, 0.1, 2.3, 2.25, -Z0 + 0.05, C.frame);
  for (const dx of [-0.66, 0.66]) b.box(0.08, 2.2, 0.1, 2.3 + dx, 1.1, -Z0 + 0.05, C.frame);
  b.box(0.2, 0.3, 0.05, 3.2, 1.3, -Z0 + 0.04, C.frame);
  for (let i = 0; i < 9; i++) b.box(0.04, 0.04, 0.02, 3.14 + (i % 3) * 0.06, 1.38 - Math.floor(i / 3) * 0.07, -Z0 + 0.07, C.brass);
  // --- More to look at, room by room ---------------------------------------
  // The desk's room: a doormat, a plant, a clock, an umbrella stand.
  b.box(1.8, 0.02, 1, EXIT.x, 0.011, Z0 - 1.3, '#7a5a3a');
  b.add(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 12), '#b5623a', 5.9, 0.2, 21.2);
  b.add(new THREE.IcosahedronGeometry(0.42, 1), '#4f8a52', 5.9, 0.85, 21.2);
  block(5.9, 21.2, 0.6, 0.6);
  b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 20).rotateZ(Math.PI / 2), '#f6f1e4', W / 2 - 0.04, 2.5, 19.6);
  b.add(new THREE.CylinderGeometry(0.16, 0.14, 0.5, 10), C.iron, 2.2, 0.25, 21.5);
  for (const [dx, c] of [[-0.05, '#c0392b'], [0.06, '#2f5d8a']]) b.box(0.03, 0.8, 0.03, 2.2 + dx, 0.6, 21.5, c, { rz: dx * 3 });
  // Downstairs: pipes under the ceiling and a bare bulb in every room.
  for (const z of [10.5, 5, -1, -6.5, -12, -18.5]) b.add(new THREE.CylinderGeometry(0.05, 0.05, W, 8).rotateZ(Math.PI / 2), C.ironLight, 0, H - 0.22, z);
  b.add(new THREE.CylinderGeometry(0.04, 0.04, 35, 8).rotateX(Math.PI / 2), C.iron, -W / 2 + 0.25, H - 0.35, -4.5);
  for (const z of [7.5, -3.5, -15.5]) {
    b.box(0.015, 0.5, 0.015, 0, H - 0.25, z, C.frame);
    b.add(new THREE.SphereGeometry(0.09, 10, 8), '#ffe9b0', 0, H - 0.55, z, { basic: true });
  }
  // The type room: a calendar, an apron on its hook, a desk with a radio
  // and a cup, a broom and a bucket, a stool at the composing table.
  b.box(0.02, 0.6, 0.45, W / 2 - 0.03, 1.7, 10.1, C.paper);
  b.box(0.025, 0.14, 0.45, W / 2 - 0.035, 1.93, 10.1, '#c0392b');
  for (let i = 0; i < 12; i++) b.box(0.027, 0.04, 0.04, W / 2 - 0.036, 1.74 - Math.floor(i / 4) * 0.1, 9.95 + (i % 4) * 0.1, '#8a8478');
  b.box(0.3, 0.06, 0.06, -3.6, 1.75, L.walls[0] - 0.1, C.woodDark);
  b.box(0.42, 0.8, 0.05, -3.6, 1.3, L.walls[0] - 0.12, '#3d5a80');
  b.box(0.2, 0.16, 0.06, -3.6, 1.15, L.walls[0] - 0.15, '#32496a');
  b.box(1.3, 0.7, 0.6, 3.4, 0.35, L.walls[0] - 0.42, C.wood);
  block(3.4, L.walls[0] - 0.42, 1.4, 0.7);
  b.box(0.42, 0.26, 0.16, 3.2, 0.83, L.walls[0] - 0.4, '#8a3b32');
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10).rotateX(Math.PI / 2), '#e9dcc3', 3.1, 0.84, L.walls[0] - 0.49);
  b.box(0.012, 0.4, 0.012, 3.38, 1.05, L.walls[0] - 0.4, C.lead, { rz: -0.3 });
  b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.09, 10), '#f6f1e4', 3.8, 0.745, L.walls[0] - 0.45);
  b.box(0.03, 1.3, 0.03, 6.5, 0.65, 2.5, C.wood, { rz: 0.12 });
  b.box(0.3, 0.12, 0.06, 6.42, 0.06, 2.5, '#c9a441');
  b.add(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 12), '#5a7a9a', 6.3, 0.15, 3.2);
  b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), C.woodDark, P.types.x + 0.2, 0.5, P.types.z);
  for (const [dx, dz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) b.box(0.03, 0.48, 0.03, P.types.x + 0.2 + dx, 0.24, P.types.z + dz, C.woodDark);
  // Sheets of loose type and a composing stick on the table; proofs pinned up.
  for (let i = 0; i < 3; i++) b.box(0.5, 0.012, 0.36, -W / 2 + 0.7 + 0.02 * i, 2.2, 3.4 + i * 2.5, C.paperOld);
  for (const [z, c] of [[4.6, '#2f5d8a'], [5.4, '#b9473a'], [9.2, '#4b6b4a']]) {
    b.box(0.02, 0.6, 0.44, W / 2 - 0.03, 1.5, z, C.paper);
    b.box(0.025, 0.2, 0.3, W / 2 - 0.035, 1.6, z, c);
  }
  // The press room: tins of ink on a shelf, the fuse box and its cables to
  // the levers, a wall clock, an oil can, a cart of fresh paper.
  b.box(1.6, 0.05, 0.3, 2.6, 1.1, L.walls[2] + 0.22, C.woodDark);
  b.box(1.6, 0.05, 0.3, 2.6, 1.6, L.walls[2] + 0.22, C.woodDark);
  ['#22b8cf', '#e64980', '#fcc419', '#1c1c1c', '#22b8cf', '#e64980'].forEach((c, i) => b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12), c, 2 + (i % 3) * 0.55, (i < 3 ? 1.1 : 1.6) + 0.135, L.walls[2] + 0.22));
  b.box(0.5, 0.7, 0.12, -2.6, 1.5, L.walls[1] - 0.12, '#59616b');
  b.box(0.06, 0.06, 0.02, -2.75, 1.65, L.walls[1] - 0.19, C.lampOff);
  b.box(0.03, 0.03, 4, -W / 2 + 0.06, 2.3, 0, C.frame); // (cables: along the walls to each lever)
  b.box(4.2, 0.03, 0.03, -4.9, 2.3, L.walls[1] - 0.08, C.frame);
  b.box(9.4, 0.03, 0.03, 2.2, 2.6, L.walls[1] - 0.08, C.frame);
  b.box(0.03, 0.03, 9.8, W / 2 - 0.06, 2.6, -2.9, C.frame);
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20).rotateZ(Math.PI / 2), '#f6f1e4', -W / 2 + 0.04, 2.4, -5);
  b.box(0.02, 0.2, 0.02, -W / 2 + 0.08, 2.47, -5, C.frame);
  b.add(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 10), C.brass, 3.6, 0.08, -5.4);
  b.box(1.1, 0.5, 0.7, 1.2, 0.4, 0.9, C.ironLight);
  for (let k = 0; k < 3; k++) b.box(0.9, 0.1, 0.6, 1.2, 0.7 + k * 0.1, 0.9, k % 2 ? C.paperOld : C.paper);
  block(1.2, 0.9, 1.2, 0.8);
  // The store room: a crate of children's drawings (more pinned over it),
  // three small chairs, a photograph on the shelf, a ladder, tied bundles.
  b.box(0.8, 0.45, 0.6, 4.6, 0.225, -Z0 + 0.5, C.wood);
  block(4.6, -Z0 + 0.5, 0.9, 0.7);
  for (const [dx, c, r] of [[-0.15, '#f7b6c2', 0.2], [0.1, '#bfe3f5', -0.15], [0, '#fff3b0', 0.05]]) b.box(0.42, 0.012, 0.32, 4.6 + dx, 0.46 + Math.abs(r) * 0.05, -Z0 + 0.5, c, { ry: r });
  for (const [x, y, c] of [[4.0, 1.6, '#f7b6c2'], [4.7, 1.85, '#bfe3f5'], [5.4, 1.55, '#fff3b0'], [4.8, 1.3, '#cdeccd']]) {
    b.box(0.5, 0.38, 0.012, x, y, -Z0 + 0.02, c, { rz: (x - 4.7) * 0.06 });
    b.box(0.2, 0.14, 0.014, x, y, -Z0 + 0.025, ['#e5484d', '#3b82f6', '#30a46c', '#f5c518'][Math.round(x * 2) % 4]);
  }
  for (const [x, c] of [[-4.9, '#e5484d'], [-4.2, '#3b82f6'], [-3.5, '#f5c518']]) {
    b.box(0.34, 0.04, 0.34, x, 0.27, -Z0 + 0.6, c);
    b.box(0.34, 0.34, 0.04, x, 0.44, -Z0 + 0.45, c);
    for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) b.box(0.035, 0.26, 0.035, x + dx, 0.13, -Z0 + 0.6 + dz, C.woodDark);
  }
  block(-4.2, -Z0 + 0.55, 1.9, 0.5);
  b.box(0.04, 0.34, 0.44, W / 2 - 0.62, 1.52, -17.4, C.woodDark);
  b.box(0.045, 0.26, 0.36, W / 2 - 0.64, 1.52, -17.4, '#b8b2a6');
  for (const dx of [-0.25, 0.25]) b.box(0.05, 2.6, 0.05, -6.3 + dx, 1.3, -20.9, C.wood, { rx: 0.2 });
  for (let k = 0; k < 6; k++) b.box(0.5, 0.04, 0.04, -6.3, 0.4 + k * 0.4, -20.62 - k * 0.08, C.wood);
  for (const [x, z, n] of [[-1.8, -10.3, 3], [2.3, -10.5, 2], [5.6, -14.6, 4]]) {
    for (let k = 0; k < n; k++) b.box(0.7, 0.2, 0.5, x, 0.1 + k * 0.21, z, k % 2 ? C.paper : C.paperOld, { ry: k * 0.15 });
    b.box(0.04, n * 0.21 + 0.01, 0.52, x, n * 0.105, z, C.string);
    block(x, z, 0.8, 0.6);
  }
  // --- Furniture to look into ----------------------------------------------
  const legs = (x, z, sx, sz, h, c) => { for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.box(0.06, h, 0.06, x + dx * (sx / 2 - 0.06), h / 2, z + dz * (sz / 2 - 0.06), c); };
  // The desk's room: a scarf left on the bench, the board of fastest teams.
  b.box(0.7, 0.06, 0.22, -4.9, 0.46, Z0 - 0.5, '#c0392b', { ry: 0.2 });
  b.box(0.16, 0.3, 0.2, -5.3, 0.3, Z0 - 0.42, '#c0392b');
  b.box(1.7, 1.1, 0.05, 4, 1.7, Z0 - 0.04, '#3b5a3a');
  b.box(1.8, 0.06, 0.07, 4, 2.27, Z0 - 0.05, C.wood);
  b.box(1.8, 0.06, 0.07, 4, 1.13, Z0 - 0.05, C.wood);
  for (let i = 0; i < 4; i++) b.box(1.3 - i * 0.2, 0.03, 0.01, 3.9 - i * 0.1, 2 - i * 0.2, Z0 - 0.07, '#e9e4d4');
  // The type room: the owner's desk (a typewriter, a lamp, a drawer left
  // open), a filing cabinet, a telephone on its shelf, a wastebasket.
  b.box(1.7, 0.06, 0.85, 3, 0.62, 7.2, C.wood);
  legs(3, 7.2, 1.7, 0.85, 0.6, C.woodDark);
  b.box(0.5, 0.4, 0.75, 3.55, 0.38, 7.2, C.woodDark);
  b.box(0.44, 0.12, 0.3, 3.55, 0.45, 7.75, C.wood); // (the open drawer)
  b.box(0.46, 0.16, 0.36, 2.7, 0.73, 7.2, '#2f3b33'); // the typewriter
  b.box(0.4, 0.03, 0.1, 2.7, 0.83, 7.05, C.iron);
  b.box(0.3, 0.2, 0.01, 2.7, 0.92, 7.05, C.paper, { rx: -0.2 });
  b.add(new THREE.CylinderGeometry(0.09, 0.11, 0.03, 12), C.brass, 3.6, 0.665, 7.0);
  b.box(0.02, 0.32, 0.02, 3.6, 0.82, 7.0, C.brass);
  b.add(new THREE.ConeGeometry(0.13, 0.14, 12, 1, true), '#3f7a52', 3.6, 1.0, 7.0);
  b.box(0.42, 0.42, 0.04, 2.4, 0.45, 6.5, C.woodDark, { rx: -0.1 }); // its chair, pushed back
  b.box(0.42, 0.05, 0.42, 2.4, 0.4, 6.3, C.woodDark);
  legs(2.4, 6.3, 0.42, 0.42, 0.38, C.woodDark);
  block(3, 7.2, 1.8, 0.95);
  block(2.4, 6.35, 0.5, 0.5);
  b.box(1, 1.4, 0.5, -4.5, 0.7, L.walls[1] + 0.32, '#6d7780');
  for (let j = 0; j < 4; j++) { b.box(0.9, 0.3, 0.02, -4.5, 0.2 + j * 0.34, L.walls[1] + 0.58, '#7d8791'); b.box(0.2, 0.03, 0.03, -4.5, 0.26 + j * 0.34, L.walls[1] + 0.6, C.iron); }
  block(-4.5, L.walls[1] + 0.32, 1.1, 0.6);
  b.box(0.5, 0.04, 0.26, -1.8, 1.05, L.walls[0] - 0.2, C.woodDark);
  b.box(0.26, 0.1, 0.2, -1.8, 1.12, L.walls[0] - 0.2, '#1c1c1c');
  b.box(0.3, 0.05, 0.07, -1.8, 1.2, L.walls[0] - 0.2, '#1c1c1c');
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12).rotateX(Math.PI / 2.6), '#e9e4d4', -1.8, 1.13, L.walls[0] - 0.31);
  b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 12, 1, true), '#8a8478', -2.2, 0.18, 5);
  for (const [dx, dz, y] of [[0, 0, 0.3], [0.07, 0.05, 0.36], [0.4, 0.2, 0.05], [-0.35, 0.3, 0.05]]) b.add(new THREE.IcosahedronGeometry(0.07, 0), C.paper, -2.2 + dx, y, 5 + dz);
  block(-2.2, 5, 0.45, 0.45);
  // The press room: the paper cutter, a workbench of tools with a vice, the
  // printer's stool with his lunch box.
  b.box(1.1, 0.8, 0.9, -1.5, 0.4, L.walls[2] + 0.75, C.iron);
  b.box(1.2, 0.05, 1, -1.5, 0.82, L.walls[2] + 0.75, C.ironLight);
  b.box(1.1, 0.5, 0.06, -1.5, 1.15, L.walls[2] + 0.5, C.iron);
  b.box(1, 0.1, 0.02, -1.5, 0.92, L.walls[2] + 0.54, C.lead);
  b.box(0.05, 0.05, 0.7, -0.85, 1.3, L.walls[2] + 0.8, C.lead, { rx: 0.5 });
  b.add(new THREE.SphereGeometry(0.06, 8, 6), '#c0392b', -0.85, 1.47, L.walls[2] + 1.1);
  b.box(0.6, 0.06, 0.45, -1.5, 0.88, L.walls[2] + 0.95, C.paper);
  block(-1.5, L.walls[2] + 0.75, 1.3, 1.1);
  b.box(0.8, 0.07, 1.9, 6.4, 0.6, -0.8, C.wood);
  legs(6.4, -0.8, 0.8, 1.9, 0.58, C.woodDark);
  b.box(0.7, 0.04, 1.8, 6.4, 0.2, -0.8, C.woodDark);
  b.box(0.2, 0.18, 0.26, 6.3, 0.73, -1.5, C.iron); // a vice
  b.box(0.06, 0.06, 0.4, 6.3, 0.85, -1.5, C.lead);
  for (const [dz, c, l] of [[-0.9, '#c0392b', 0.3], [-0.6, C.lead, 0.36], [-0.3, C.brass, 0.24], [0, '#2f5d8a', 0.3]]) b.box(0.05, 0.04, l, 6.45, 0.655, dz - 0.1, c, { ry: dz });
  b.box(0.6, 0.3, 0.36, 6.35, 0.785, 0.0, '#c0392b'); // the toolbox, locked
  b.box(0.62, 0.05, 0.38, 6.35, 0.95, 0.0, '#8f2a20');
  b.box(0.3, 0.03, 0.04, 6.35, 1.0, 0.0, C.iron);
  b.box(0.03, 0.1, 0.08, 6.04, 0.82, 0.0, C.brass);
  b.box(0.04, 0.8, 1.6, W / 2 - 0.04, 1.6, -0.8, C.woodDark); // the pegboard
  for (let i = 0; i < 5; i++) b.box(0.03, 0.3 + (i % 2) * 0.12, 0.05, W / 2 - 0.07, 1.6, -1.4 + i * 0.3, i % 2 ? C.lead : C.brass);
  block(6.4, -0.8, 0.9, 2);
  // The type cabinet: drawers of letters, an open case on top.
  b.box(0.6, 1.0, 1.3, -W / 2 + 0.32, 0.5, -5.5, C.woodDark);
  for (let j = 0; j < 4; j++) b.box(0.04, 0.18, 1.14, -W / 2 + 0.64, 0.16 + j * 0.23, -5.5, j % 2 ? C.wood : '#7a5636');
  b.box(0.56, 0.06, 1.2, -W / 2 + 0.34, 1.06, -5.5, C.wood, { rz: -0.25 });
  for (let i = 0; i < 5; i++) b.box(0.12, 0.12, 0.12, -W / 2 + 0.36, 1.14, -5.94 + i * 0.22, C.lead, { rz: -0.25 });
  block(-W / 2 + 0.32, -5.5, 0.7, 1.4);
  b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), '#8a3b32', -2, 0.52, -5.6);
  legs(-2, -5.6, 0.34, 0.34, 0.5, C.iron);
  b.box(0.24, 0.1, 0.16, -2, 0.6, -5.6, '#c9c4b8');
  b.box(0.26, 0.02, 0.18, -2, 0.66, -5.6, '#b0a99a');
  block(-2, -5.6, 0.45, 0.45);
  // The store room: an old trunk, the binding table (pages, thread, a
  // press of two boards), the account book on its shelf.
  b.box(1, 0.5, 0.6, -6.2, 0.25, -14.4, '#5b4330', { ry: Math.PI / 2 });
  b.box(1.02, 0.14, 0.62, -6.2, 0.57, -14.4, '#6b4f38', { ry: Math.PI / 2 });
  for (const dz of [-0.3, 0.3]) b.box(0.64, 0.66, 0.05, -6.2, 0.33, -14.4 + dz, C.brass);
  block(-6.2, -14.4, 0.7, 1.1);
  b.box(1.5, 0.06, 0.85, 3.4, 0.6, -17, C.wood);
  legs(3.4, -17, 1.5, 0.85, 0.58, C.woodDark);
  for (let k = 0; k < 4; k++) b.box(0.4, 0.03, 0.3, 2.95, 0.65 + k * 0.03, -17, k % 2 ? C.paperOld : C.paper, { ry: k * 0.08 });
  b.box(0.5, 0.05, 0.4, 3.8, 0.66, -17, C.woodDark); b.box(0.5, 0.05, 0.4, 3.8, 0.8, -17, C.woodDark);
  b.box(0.42, 0.09, 0.32, 3.8, 0.73, -17, C.paper);
  for (const dx of [-0.2, 0.2]) b.box(0.03, 0.26, 0.03, 3.8 + dx, 0.78, -17, C.lead);
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), '#c0392b', 3.35, 0.68, -16.75);
  block(3.4, -17, 1.6, 0.95);
  b.box(0.12, 0.42, 0.34, W / 2 - 0.66, 1.0, -11.2, '#7a1f1f');
  b.box(0.125, 0.1, 0.2, W / 2 - 0.665, 1.05, -11.2, C.brass);
  // --- Decoration (Yozi 2026-12-10: "more ornaments") ------------------------
  // Only to look at: nothing here is part of a puzzle. Colours already in the
  // room are used again, so the merged meshes stay as many as they were.
  const PRINT = ['#22b8cf', '#e64980', '#f5c518', '#f6f1e4', '#2f5d8a', '#c0392b'];
  // A framed print on a side wall (sx: -1 west, 1 east).
  const framed = (sx, y, z, w, h, color) => {
    b.box(0.04, h, w, sx * (W / 2 - 0.03), y, z, C.woodDark);
    b.box(0.05, h - 0.1, w - 0.1, sx * (W / 2 - 0.035), y, z, color);
  };
  // A plant in a pot, and a bundle of paper tied with string.
  const plant = (x, z, r = 0.34) => {
    b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 10), '#b5623a', x, 0.18, z);
    b.add(new THREE.IcosahedronGeometry(r, 1), '#4f8a52', x, 0.36 + r * 0.9, z);
    block(x, z, 0.5, 0.5);
  };
  const bundle = (x, z, n = 3, ry = 0) => {
    for (let i = 0; i < n; i++) b.box(0.5, 0.16, 0.36, x, 0.08 + i * 0.17, z, i % 2 ? C.paperOld : C.paper, { ry: ry + i * 0.12 });
    b.box(0.03, n * 0.17 + 0.01, 0.38, x, n * 0.085, z, C.string, { ry });
    block(x, z, 0.6, 0.5);
  };
  const crate = (x, z, s = 0.6, y = 0) => {
    b.box(s, s, s, x, y + s / 2, z, C.wood);
    for (const dy of [0.12, s - 0.12]) b.box(s + 0.02, 0.06, s + 0.02, x, y + dy, z, C.woodDark);
    if (!y) block(x, z, s + 0.1, s + 0.1);
  };
  // The desk's room: prints the shop once made, a second plant.
  [[-1, 17.4], [-1, 18.9], [-1, 20.4], [1, 14.3]].forEach(([sx, z], i) => framed(sx, 1.9, z, 0.9, 1.2, PRINT[i]));
  plant(6.3, 13.9);
  // (2026-12-11: the lobby looked bare) a runner from the street door to the
  // room's door, a small proof press shown on a stand (the two who wait are
  // looking at it), a low table of old magazines by the bench, the house
  // rules by the door, paper and crates along the walls.
  b.box(1.9, 0.012, 6.6, 0, 0.007, 16.9, '#8a3b32');
  b.box(1.6, 0.014, 6.3, 0, 0.008, 16.9, '#b9473a');
  {
    const x = -3.4, z = 17.0;
    b.box(1.1, 0.75, 0.8, x, 0.375, z, C.woodDark);
    b.box(1.2, 0.05, 0.9, x, 0.775, z, C.wood);
    b.box(0.8, 0.08, 0.5, x, 0.84, z, C.iron); // the bed
    b.box(0.5, 0.03, 0.34, x, 0.895, z, C.lead);
    for (const dx of [-1, 1]) b.box(0.07, 0.6, 0.1, x + dx * 0.33, 1.18, z, C.iron);
    b.box(0.8, 0.09, 0.14, x, 1.5, z, C.iron);
    b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 10), C.brass, x, 1.3, z);
    b.box(0.4, 0.05, 0.3, x, 1.06, z, C.ironLight); // the platen
    b.box(0.6, 0.04, 0.04, x + 0.2, 1.58, z, C.lead, { ry: 0.5 });
    b.add(new THREE.SphereGeometry(0.06, 10, 8), C.brass, x + 0.46, 1.58, z - 0.14);
    b.box(0.3, 0.012, 0.22, x - 0.38, 0.806, z + 0.3, C.paper, { ry: 0.3 });
    b.box(0.22, 0.1, 0.02, x, 0.6, z + 0.41, C.brass); // its plate
    block(x, z, 1.3, 1.0);
  }
  b.box(1.1, 0.06, 0.6, -4.4, 0.4, 20.3, C.wood);
  legs(-4.4, 20.3, 1.1, 0.6, 0.38, C.woodDark);
  b.box(0.34, 0.03, 0.26, -4.65, 0.445, 20.3, PRINT[0], { ry: 0.3 });
  b.box(0.34, 0.03, 0.26, -4.6, 0.475, 20.32, PRINT[2], { ry: -0.2 });
  b.box(0.3, 0.02, 0.24, -4.1, 0.44, 20.25, C.paper, { ry: 0.1 });
  b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 10), '#f6f1e4', -3.98, 0.48, 20.45);
  block(-4.4, 20.3, 1.2, 0.7);
  b.box(0.7, 0.95, 0.03, 1.9, 1.65, L.walls[0] + 0.07, C.woodDark); // the house rules, framed
  b.box(0.6, 0.85, 0.035, 1.9, 1.65, L.walls[0] + 0.075, C.paper);
  for (let i = 0; i < 6; i++) b.box(0.44 - (i % 3) * 0.08, 0.035, 0.04, 1.86 - (i % 3) * 0.04, 1.93 - i * 0.11, L.walls[0] + 0.078, i ? C.iron : '#c0392b');
  b.box(0.5, 0.3, 0.03, -1.7, 1.75, L.walls[0] + 0.07, C.iron); // "B1 ↓"
  b.box(0.2, 0.05, 0.035, -1.75, 1.75, L.walls[0] + 0.075, '#f6f1e4');
  b.box(0.1, 0.1, 0.035, -1.55, 1.75, L.walls[0] + 0.075, '#f6f1e4', { rz: Math.PI / 4 });
  bundle(6.3, 19.9, 3, 0.1); bundle(6.35, 19.2, 2, -0.2);
  crate(-6.5, 21.4, 0.55);
  crate(1.6, 13.5, 0.5); crate(2.2, 13.55, 0.42);
  // Type sorts in a glass-topped case under the posters.
  b.box(0.5, 0.8, 1.5, -6.7, 0.4, 19.4, C.woodDark);
  b.box(0.54, 0.04, 1.54, -6.7, 0.82, 19.4, C.wood);
  for (let i = 0; i < 10; i++) b.box(0.1, 0.05, 0.1, -6.8 + (i % 2) * 0.2, 0.865, 18.85 + Math.floor(i / 2) * 0.27, i % 3 ? C.lead : C.brass);
  block(-6.7, 19.4, 0.6, 1.6);
  // The office: a rug, a stove with its pipe and kettle, a stopped clock,
  // family photos, a shelf of ledgers, a coat on its hook, a fan.
  b.box(3.2, 0.012, 2.2, 0, 0.008, 8.6, '#8a3b32');
  b.box(2.8, 0.014, 1.8, 0, 0.009, 8.6, '#b9473a');
  b.add(new THREE.CylinderGeometry(0.26, 0.3, 0.7, 12), C.iron, 2.4, 0.45, 10.4);
  legs(2.4, 10.4, 0.5, 0.5, 0.12, C.iron);
  b.add(new THREE.CylinderGeometry(0.06, 0.06, H - 0.8, 8), C.ironLight, 2.4, (H + 0.8) / 2, 10.4);
  b.add(new THREE.SphereGeometry(0.13, 10, 8), C.brass, 2.55, 0.9, 10.5);
  block(2.4, 10.4, 0.7, 0.7);
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 20).rotateZ(Math.PI / 2), '#f6f1e4', -W / 2 + 0.05, 2.5, 6.4);
  b.box(0.02, 0.2, 0.02, -W / 2 + 0.09, 2.58, 6.4, C.frame);
  b.box(0.02, 0.02, 0.14, -W / 2 + 0.09, 2.5, 6.46, C.frame);
  [[-1, 10.4, 0.6, 0.5], [-1, 11.2, 0.5, 0.6], [1, 4.2, 0.7, 0.9], [1, 8.2, 0.9, 0.6]].forEach(([sx, z, w, h], i) => framed(sx, 1.85 + (i % 2) * 0.12, z, w, h, i % 2 ? C.paperOld : C.paper));
  b.box(0.3, 0.04, 1.8, W / 2 - 0.17, 2.3, 11.6, C.wood);
  for (let i = 0; i < 8; i++) b.box(0.22, 0.3 + (i % 3) * 0.05, 0.11, W / 2 - 0.17, 2.47 + (i % 3) * 0.025, 10.9 + i * 0.2, ['#2f5d8a', '#8a3b32', '#4b6b4a', C.paperOld][i % 4]);
  b.box(0.06, 0.06, 0.06, -W / 2 + 0.05, 2.0, 3.4, C.brass);
  b.box(0.1, 0.9, 0.5, -W / 2 + 0.1, 1.5, 3.4, '#2f5d8a');
  b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 14).rotateZ(Math.PI / 2), C.ironLight, W / 2 - 0.3, 2.2, 5.15);
  bundle(-6.2, 11.9, 4, 0.2);
  plant(5.9, 3.0, 0.3);
  // The workshop: sheets drying on a line along the wall, crates, paper, a
  // safety board, ink-stained rags, a stool. (Nothing hangs across the room:
  // the camera rides high, and a pipe or a lampshade would cross the view.)
  b.box(0.012, 0.012, 2.4, -W / 2 + 0.08, 2.72, -7.5, C.string);
  for (let i = 0; i < 5; i++) b.box(0.012, 0.46, 0.34, -W / 2 + 0.08, 2.48, -8.4 + i * 0.45, PRINT[i % 4], { rx: (i % 3 - 1) * 0.05 });
  crate(-6.3, -1.4, 0.7); crate(-6.3, -1.4, 0.5, 0.7);
  bundle(3.6, 1.3, 3); bundle(-1.9, -2.6, 2, 0.5);
  b.box(0.04, 0.9, 0.9, -W / 2 + 0.04, 2.1, -1.4, '#f6f1e4');
  b.box(0.05, 0.6, 0.2, -W / 2 + 0.045, 2.1, -1.4, '#4f8a52');
  b.box(0.05, 0.2, 0.6, -W / 2 + 0.045, 2.1, -1.4, '#4f8a52');
  framed(1, 2.2, -3.4, 1.1, 0.8, '#f5c518');
  b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), C.wood, 3.4, 0.5, -5.9);
  legs(3.4, -5.9, 0.36, 0.36, 0.48, C.iron);
  block(3.4, -5.9, 0.45, 0.45);
  for (const [x, z, c] of [[1.4, -2.2, '#e64980'], [-3.3, -6.4, '#22b8cf'], [4.6, -3.0, '#f5c518']]) b.box(0.3, 0.012, 0.24, x, 0.007, z, c, { ry: x });
  // The basement: barrels and crates, jars on a shelf, a lantern, prints of
  // the picture book on the wall, a broom.
  for (const [x, z] of [[6.2, -13.6], [5.4, -14.3], [-6.2, -17.6]]) {
    b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.8, 12), C.wood, x, 0.4, z);
    for (const y of [0.18, 0.62]) b.add(new THREE.CylinderGeometry(0.335, 0.335, 0.05, 12), C.iron, x, y, z);
    block(x, z, 0.7, 0.7);
  }
  crate(4.7, -10.0, 0.7); crate(5.5, -9.9, 0.5); crate(6.3, -19.6, 0.6); crate(6.3, -19.6, 0.45, 0.6);
  b.box(0.3, 0.04, 2.2, -W / 2 + 0.17, 2.0, -16.2, C.wood);
  for (let i = 0; i < 7; i++) b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.2 + (i % 2) * 0.06, 8), ['#22b8cf', '#e64980', '#f5c518', '#1c1c1c'][i % 4], -W / 2 + 0.17, 2.13 + (i % 2) * 0.03, -17.1 + i * 0.3);
  [[1, -14.6], [1, -15.6], [1, -16.6], [-1, -18.2], [-1, -19.2]].forEach(([sx, z], i) => framed(sx, 1.9, z, 0.8, 1.0, PRINT[(i + 2) % 6]));
  b.box(0.2, 0.3, 0.2, -2.6, 0.15, -10.6, C.iron);
  b.box(0.14, 0.2, 0.14, -2.6, 0.2, -10.6, '#ffe9b0', { basic: true });
  block(-2.6, -10.6, 0.3, 0.3);
  b.box(0.04, 1.5, 0.04, 6.7, 0.75, -9.6, C.wood, { rz: 0.12 });
  b.box(0.3, 0.2, 0.1, 6.62, 0.1, -9.6, C.string);
  // The stair down into the basement: a landing inside the door, then steps
  // between two rails (you get on and off at its ends only).
  const run = (STAIR[0] - STAIR[1]) / (STEPS - 1), rise = DROP / STEPS;
  add0(new THREE.BoxGeometry(HALF * 2, DROP, L.walls[2] - STAIR[0]), C.wall2, 0, -DROP / 2, (L.walls[2] + STAIR[0]) / 2);
  for (let i = 0; i < STEPS - 1; i++) {
    const h = DROP - (i + 1) * rise;
    add0(new THREE.BoxGeometry(HALF * 2, h, run), i % 2 ? C.wall : C.wall2, 0, -DROP + h / 2, STAIR[0] - (i + 0.5) * run);
    add0(new THREE.BoxGeometry(HALF * 2, 0.03, 0.06), C.brass, 0, -DROP + h + 0.015, STAIR[0] - i * run - 0.03);
  }
  const slope = Math.atan2(DROP - rise, STAIR[0] - STAIR[1]), railLen = Math.hypot(DROP - rise, STAIR[0] - STAIR[1]);
  for (const sx of [-1, 1]) {
    add0(new THREE.BoxGeometry(0.05, 0.05, railLen), C.iron, sx * HALF, 0.9 - (DROP - rise) / 2, (STAIR[0] + STAIR[1]) / 2, { rx: -slope });
    for (let i = 0; i <= 3; i++) {
      const f = i / 3;
      add0(new THREE.BoxGeometry(0.05, 0.9, 0.05), C.iron, sx * HALF, 0.45 - f * (DROP - rise), STAIR[0] - f * (STAIR[0] - STAIR[1]));
    }
    block(sx * (HALF + 0.03), (L.walls[2] + STAIR[1]) / 2, 0.12, L.walls[2] - STAIR[1]);
  }
  b.flush(scene);
  const byWallGroup = new THREE.Group();
  byWall.flush(byWallGroup);
  scene.add(byWallGroup);

  // The sign over the desk.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTexture([
    ['을지로 지하실', 92, '900 104px system-ui, sans-serif', '#f5c518'],
    ['ESCAPE ROOM · EULJIRO BASEMENT', 202, '700 50px system-ui, sans-serif', '#ffffff'],
  ], '#23262b') }));
  sign.position.set(W / 2 - 0.04, 2.75, L.desk.z);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  // The side door the back stair comes up to (shut: you only ever come out of it).
  b.box(1.1, DOOR_H - 0.2, 0.06, L.back.x, (DOOR_H - 0.2) / 2, L.walls[0] + 0.1, C.door);
  for (const sx of [-1, 1]) b.box(0.08, DOOR_H - 0.2, 0.1, L.back.x + sx * 0.59, (DOOR_H - 0.2) / 2, L.walls[0] + 0.1, C.frame);
  b.box(1.26, 0.08, 0.1, L.back.x, DOOR_H - 0.16, L.walls[0] + 0.1, C.frame);
  b.box(0.05, 0.05, 0.05, L.back.x + 0.4, 1.05, L.walls[0] + 0.15, C.brass);
  b.box(0.36, 0.14, 0.04, L.back.x, DOOR_H + 0.06, L.walls[0] + 0.1, C.lampOn);
  // "B1" over the door down.
  const b1 = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.4), new THREE.MeshBasicMaterial({ map: signTexture([['B1 ⬇ 인쇄소', 64, '900 76px system-ui, sans-serif', '#f5c518']], '#23262b', 512, 128) }));
  b1.position.set(0, DOOR_H + 0.42, L.walls[0] + 0.08);
  frameGroups[0].add(b1);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // What moves: the doors (hinged on the west post, swinging away from
  // you), a lamp over each, the levers, the safe's door and what is in it.
  const state = { open: [false, false, false], levers: [false, false], power: false, safe: false, out: false };
  const lampOff = new THREE.MeshBasicMaterial({ color: C.lampOff }), lampOn = new THREE.MeshBasicMaterial({ color: C.lampOn });
  const doorMat = new THREE.MeshLambertMaterial({ color: C.door });
  const doors = L.walls.map((z, i) => {
    const hinge = new THREE.Group();
    hinge.position.set(-DOOR_W / 2, 0, z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.08), doorMat);
    leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshLambertMaterial({ color: C.brass }));
    knob.position.set(DOOR_W - 0.18, 1.05, 0.08);
    hinge.add(leaf, knob);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampOff);
    lamp.position.set(DOOR_W / 2 + 0.35, DOOR_H + 0.1, z + 0.12);
    scene.add(hinge, lamp);
    block(0, z, DOOR_W, 0.3, () => state.open[i]);
    return { hinge, lamp, a: 0 };
  });
  const levers = L.levers.map((p, i) => {
    const g = new THREE.Group();
    const wx = Math.sign(p.x) * (W / 2 - 0.08);
    g.position.set(wx, 1.25, p.z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.36), new THREE.MeshLambertMaterial({ color: C.iron }));
    const arm = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), new THREE.MeshLambertMaterial({ color: C.lead }));
    rod.position.set(-Math.sign(p.x) * 0.28, 0.2, 0);
    rod.rotation.z = Math.sign(p.x) * 0.9;
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshLambertMaterial({ color: '#c0392b' }));
    grip.position.set(-Math.sign(p.x) * 0.46, 0.36, 0);
    arm.add(rod, grip);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampOff);
    lamp.position.set(-Math.sign(p.x) * 0.02, 0.5, 0);
    g.add(box, arm, lamp);
    scene.add(g);
    return { arm, lamp, a: 0, i };
  });
  const safeHinge = new THREE.Group();
  safeHinge.position.set(L.safe.x - 0.65, 0.85 - DROP, -Z0 + 0.97);
  const safeDoor = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.08), new THREE.MeshLambertMaterial({ color: '#3d4d43' }));
  safeDoor.position.set(0.65, 0, 0);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.06, 16).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: C.brass }));
  dial.position.set(0.65, 0.1, 0.07);
  safeHinge.add(safeDoor, dial);
  // In the safe: the book nobody got to read (it glows a little once open).
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.66, 0.1), new THREE.MeshBasicMaterial({ color: '#f3d98b' }));
  book.position.set(L.safe.x, 0.9 - DROP, -Z0 + 0.86);
  book.rotation.x = -0.2;
  book.visible = false;
  scene.add(safeHinge, book);
  let safeA = 0;
  // The door down, shut behind you: seen from inside (the leaf itself is not drawn once passed).
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), doorMat);
  shut.position.set(0, DOOR_H / 2, L.walls[0] - 0.07);
  shut.rotation.y = Math.PI;
  shut.visible = false;
  scene.add(shut);
  const outLamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampOff);
  outLamp.position.set(2.3, 2.45 - DROP, -Z0 + 0.12);
  scene.add(outLamp);

  let mineZone = 0; // the room I am in
  const zoneOf = (z) => (z > L.walls[0] ? 0 : z > L.walls[1] ? 1 : z > L.walls[2] ? 2 : 3);
  function tick(dt, pos) {
    if (pos) {
      const mine = zoneOf(pos.z);
      mineZone = mine;
      faceGroups.forEach((g, i) => { g.visible = i === mine; });
      frameGroups.forEach((g, i) => { g.visible = mine <= i; });
      lids.forEach((m, i) => { m.visible = i > mine; });
      byWallGroup.visible = mine < 3;
      shut.visible = mine === 1 && !state.open[0];
      doors.forEach((d, i) => { d.hinge.visible = d.lamp.visible = mine <= i; }); // (an open door behind me would stand before the camera)
    }
    const k = Math.min(1, dt * 4);
    doors.forEach((d, i) => {
      d.a += ((state.open[i] ? 1 : 0) - d.a) * k;
      d.hinge.rotation.y = d.a * 1.75; // (swings north, flat against the wall)
      d.lamp.material = state.open[i] ? lampOn : lampOff;
    });
    for (const l of levers) {
      l.a += ((state.levers[l.i] ? 1 : 0) - l.a) * Math.min(1, dt * 8);
      l.arm.rotation.z = -Math.sign(l.arm.children[0].position.x) * l.a * 1.1;
      l.lamp.material = state.power ? lampOn : lampOff;
    }
    safeA += ((state.safe ? 1 : 0) - safeA) * k;
    safeHinge.rotation.y = -safeA * 1.9;
    book.visible = safeA > 0.2;
    outLamp.material = state.out ? lampOn : lampOff;
  }
  lids.forEach((m, i) => { m.visible = i > 0; });
  tick(1, null);

  // People already here: two friends by the lockers, getting ready to go down.
  const visitors = [{ x: -5.3, z: 16.4, ry: Math.PI / 2 }, { x: -5.1, z: 17.6, ry: Math.PI / 2 + 0.5 }];
  for (const v of visitors) block(v.x, v.z, 0.6, 0.6);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    // The camera stays in the room I am in (Yozi 2026-12-10: turning the view
    // put it behind a wall, looking in from the next room).
    camBlocked: (x, z) => Math.abs(x) > W / 2 - 0.3 || z < zones[mineZone][0] + 0.3 || z > zones[mineZone][1] - 0.3,
    // How high the floor is: 0 upstairs, down the steps, DROP lower in the basement.
    floorAt: (x, z) => (z >= STAIR[0] ? 0 : z <= STAIR[1] || Math.abs(x) > HALF + 0.1 ? -DROP : -DROP * Math.min(1, (STAIR[0] - z + run * 0.5) / (STAIR[0] - STAIR[1] + run * 0.5))),
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 }, // the owner, behind the desk
    stations: { visitors },
    tick,
    // The game's state, shown: doors [down, to the workshop, to the store
    // room], the two levers, the power lamps, the safe, the back door's lamp.
    escape: { layout: L, set(next) { Object.assign(state, next); } },
  };
}
