// The Seoul Station escape room (「00:17, 없는 막차」): a made-up night side of
// the station, not a copy of any real room of it. From the way in: the
// closed ticket hall, then three places in a row, each behind a door:
//   the night office   the train ledger and the gauge's paper strip, the
//                      board's terminal, the lost property shelf, the steel
//                      box, the tape recorder
//   the signal room    the relay board, the auxiliary power, the light table
//                      and the film safe
//   the closed platform   screen doors along the track, the car board, the
//                      gate log and the name tags, the dispatch desk and the
//                      microphone; the train comes in here
// Nothing hangs over the middle of a room above 2.5 m (the camera rides
// high). Doors, lamps, boards, the train and the people move with the game
// (escape.set, from game/escape-train-ui.js). The rules: escape-train-rules.js.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { createCharacter } from './character.js';

export const ROOM_ESCAPE_TRAIN = { w: 14, d: 44, h: 3.4 };

const W = 14, H = 3.4, Z0 = 22;
const DOOR_W = 1.7, DOOR_H = 2.3;
const EDGE = -1.9; // the screen doors' line: the track is west of it
const TRACK = -3.75, CAR_W = 2.9;
const GATES = [-10, -14, -18]; // the screen doors that open (z)
export const TRAIN_LAYOUT = {
  walls: [13, 3, -6], // the ticket hall | the night office | the signal room | the platform
  desk: { x: 4.4, z: 16.6 },
  out: { x: 0, z: 15 },
  arrive: { x: 1.6, z: -14 }, // where the team stands when the train's doors open
  props: [
    // the ticket hall
    { id: 'board', x: -6.6, z: 18.6 }, { id: 'gates', x: -4.2, z: 14.6 }, { id: 'shutter', x: -3.6, z: 21.4 }, { id: 'lostposter', x: 6.6, z: 20.4 },
    // the night office
    { id: 'depart', x: -2.6, z: 12.6 }, { id: 'sensor', x: -6.3, z: 10.6 }, { id: 'terminal', x: -6.3, z: 7.2 }, { id: 'ledger', x: 3.4, z: 10.4 },
    { id: 'cctv', x: 5.9, z: 12.2 }, { id: 'shelf', x: 6.4, z: 7.4 }, { id: 'slip', x: 6.6, z: 4.6 }, { id: 'steelbox', x: 3.2, z: 4.1 },
    { id: 'recorder', x: -3.2, z: 4.1 }, { id: 'kettle', x: -6.4, z: 4.1 }, { id: 'door1', x: 0, z: 3.4 },
    // the signal room
    { id: 'relay', x: -6.5, z: -1.4 }, { id: 'power', x: 6.4, z: -0.6 }, { id: 'lighttable', x: -3.2, z: -4.4 }, { id: 'filmsafe', x: 4.2, z: -4.9 },
    { id: 'intercom', x: 2.6, z: 2.7 }, { id: 'racks', x: -4, z: 2.4 }, { id: 'door2', x: 0, z: -5.6 },
    // the platform
    { id: 'repairlog', x: 3.2, z: -6.6 }, { id: 'coupler', x: 6.4, z: -9.2 }, { id: 'gatelog', x: 6.5, z: -12.2 }, { id: 'roster', x: 6.5, z: -14.8 },
    { id: 'dispatch', x: 5.2, z: -18.6 }, { id: 'mic', x: 1.6, z: -20.6 }, { id: 'screendoor', x: -1.6, z: -14 }, { id: 'bench', x: 2.4, z: -11.4 },
  ],
};

const C = {
  hallFloor: '#8d9197', hallWall: '#c9ccc8', hallCeil: '#3a3f46', officeFloor: '#6d6a60', officeWall: '#b9c2b4', officeWall2: '#7f9082',
  signalFloor: '#4a4f55', signalWall: '#5f6b75', platFloor: '#a3a6a8', platWall: '#d4d7d6', ceil: '#23272c', bed: '#2b2a28',
  steel: '#9aa0a6', chrome: '#cfd3d8', iron: '#3a3d42', black: '#1b1d21', wood: '#7a5433', woodDark: '#4e351f', cream: '#f1e8d2', paper: '#fbf6e6',
  blue: '#2b5fa8', navy: '#1f3350', yellow: '#f5c518', red: '#c0392b', green: '#3fd07a', orange: '#e8792b', door: '#3b5266', frame: '#20242a',
  lampOff: '#7a2e2e', lampOn: '#3fd07a', screen: '#0c1a14', amber: '#ffb02e',
};

// A face painted on a canvas; .redraw(paint) paints it again.
function face(w, h, paint, px = 256) {
  const c = document.createElement('canvas');
  const k = px / Math.max(w, h);
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
  m.userData.redraw = (p) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); p(g, c.width, c.height); tex.needsUpdate = true; };
  m.userData.redraw(paint);
  return m;
}
const words = (bg, ...lines) => (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, y, size, color] of lines) { g.fillStyle = color; g.font = `800 ${Math.round(h * size)}px system-ui, sans-serif`; g.fillText(text, w / 2, h * y, w * 0.94); }
};
// The departure board: the train that is not in the timetable, and how many are aboard.
const departs = (aboard) => words('#0b0d10', ['00:17', 0.36, 0.46, '#ffb02e'], [`▶ ----    👤 ${aboard}`, 0.78, 0.24, aboard ? '#3fd07a' : '#ff6b5e']);

export function buildEscapeTrain(store, ROOM, EXIT) {
  // (a layout of its own: the screens move things out of reach while they cannot be used)
  const L = { ...TRAIN_LAYOUT, props: TRAIN_LAYOUT.props.map((q) => ({ ...q })) };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0e1114');
  scene.add(new THREE.HemisphereLight(0xe6eef5, 0x39404a, 1.5), new THREE.AmbientLight(0xfff3e0, 0.5));
  for (const [z, power, color] of [[17.5, 11, 0xe8f2ff], [8, 11, 0xffe2b0], [-1.5, 8, 0xbfe0ff], [-14, 13, 0xeaf4ff]]) {
    const lamp = new THREE.PointLight(color, power, 17);
    lamp.position.set(z < -6 ? 2.6 : 0, H - 0.5, z);
    scene.add(lamp);
  }
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();
  const zones = [[13, Z0], [3, 13], [-6, 3], [-Z0, -6]];
  const at = (id) => L.props.find((q) => q.id === id);
  const cyl = (r, h, color, x, y, z, o = {}) => b.add(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 12), color, x, y, z, o);

  // --- Floors, ceilings, walls --------------------------------------------------
  const floorC = [C.hallFloor, C.officeFloor, C.signalFloor, C.platFloor], wallC = [C.hallWall, C.officeWall, C.signalWall, C.platWall];
  zones.forEach(([z1, z2], i) => {
    const zc = (z1 + z2) / 2, len = z2 - z1, plat = i === 3;
    const x0 = plat ? EDGE - 0.1 : -W / 2, w = W / 2 - x0;
    b.add(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2), floorC[i], x0 + w / 2, 0, zc);
    b.add(new THREE.PlaneGeometry(W, len).rotateX(Math.PI / 2), i ? C.ceil : C.hallCeil, 0, H, zc);
    for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(len, plat && s < 0 ? H + 1 : H), plat && s < 0 ? '#34383d' : wallC[i], s * W / 2, plat && s < 0 ? (H - 1) / 2 : H / 2, zc, { ry: -s * Math.PI / 2 });
    // (a skirting board, and a band of colour at hand height)
    for (const s of plat ? [1] : [-1, 1]) {
      b.box(0.04, 0.12, len, s * (W / 2 - 0.02), 0.06, zc, C.iron);
      b.box(0.02, 0.1, len, s * (W / 2 - 0.01), 1.02, zc, [C.blue, C.officeWall2, C.orange, C.blue][i]);
    }
  });
  b.add(new THREE.PlaneGeometry(W, H), C.hallWall, 0, H / 2, Z0, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(W / 2 - EDGE, H), C.platWall, (W / 2 + EDGE) / 2, H / 2, -Z0);
  b.add(new THREE.PlaneGeometry(W / 2 + EDGE, H + 1), '#050607', (-W / 2 + EDGE) / 2, (H - 1) / 2, -Z0, { basic: true }); // the tunnel's mouth
  b.box(2.1, 2.4, 0.04, EXIT.x, 1.2, Z0 - 0.03, C.iron); // the stairs back up to the open part of the station
  for (let i = 0; i < 7; i++) b.box(1.9, 0.05, 0.02, EXIT.x, 0.2 + i * 0.3, Z0 - 0.06, C.steel);
  // (tiles: joints drawn on the two public floors)
  for (let x = -6; x <= 6; x += 2) b.box(0.02, 0.004, 9, x, 0.003, 17.5, '#7d8187');
  for (let z = 14; z < 22; z += 2) b.box(W, 0.004, 0.02, 0, 0.003, z, '#7d8187');
  for (let z = -20; z < -6; z += 2) b.box(W / 2 - EDGE, 0.004, 0.02, (W / 2 + EDGE) / 2, 0.003, z, '#8f9294');

  // The walls across, each face seen only from its own room.
  const faces = zones.map(() => new Batch()), frames = L.walls.map(() => new Batch());
  const side = (W - DOOR_W) / 2;
  L.walls.forEach((z, i) => {
    for (const sx of [-1, 1]) {
      const x = sx * (DOOR_W / 2 + side / 2);
      faces[i].add(new THREE.PlaneGeometry(side, H), wallC[i], x, H / 2, z + 0.06);
      faces[i + 1].add(new THREE.PlaneGeometry(side, i === 2 ? H + 1 : H), wallC[i + 1], x, i === 2 ? (H - 1) / 2 : H / 2, z - 0.06, { ry: Math.PI });
      block(x, z, side, 0.3);
    }
    faces[i].add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), wallC[i], 0, (H + DOOR_H) / 2, z + 0.06);
    faces[i + 1].add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), wallC[i + 1], 0, (H + DOOR_H) / 2, z - 0.06, { ry: Math.PI });
    for (const sx of [-1, 1]) frames[i].box(0.1, DOOR_H, 0.2, sx * (DOOR_W / 2 + 0.05), DOOR_H / 2, z, C.frame);
    frames[i].box(DOOR_W + 0.2, 0.1, 0.2, 0, DOOR_H + 0.05, z, C.frame);
  });
  const lids = zones.map(([z1, z2]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0e1114' }));
    m.position.set(0, H + 0.02, (z1 + z2) / 2);
    scene.add(m);
    return m;
  });
  const flushed = (list) => list.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });
  const frameGroups = flushed(frames);
  flushed(faces);

  const legs = (x, z, sx, sz, h, c = C.iron) => { for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.box(0.05, h, 0.05, x + dx * (sx / 2 - 0.05), h / 2, z + dz * (sz / 2 - 0.05), c); };
  const table = (x, z, sx, sz, h = 0.72, top = C.woodDark) => { b.box(sx, 0.06, sz, x, h, z, top); legs(x, z, sx, sz, h - 0.02); block(x, z, sx, sz); };
  const put = (m, x, y, z, ry = 0, parent = scene) => { m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  const onEast = -Math.PI / 2, onWest = Math.PI / 2; // (a face on the east wall looks west)

  // --- The ticket hall, shut for the night ------------------------------------------
  b.box(0.7, COUNTER_H - 0.05, 3.4, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.navy);
  b.box(0.86, 0.05, 3.6, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.chrome);
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.6);
  b.box(0.24, 0.12, 0.2, L.desk.x - 0.9, COUNTER_H + 0.06, L.desk.z + 1.3, C.black); // the night guard's radio
  cyl(0.012, 0.22, C.chrome, L.desk.x - 0.82, COUNTER_H + 0.2, L.desk.z + 1.3, { seg: 6 });
  cyl(0.05, 0.1, C.cream, L.desk.x - 0.9, COUNTER_H + 0.05, L.desk.z - 1.2);
  // Four ticket gates with their paddles shut.
  for (let i = 0; i < 5; i++) {
    const x = -6.3 + i * 1.05;
    b.box(0.24, 0.8, 1.3, x, 0.4, 14.6, C.steel);
    b.box(0.26, 0.04, 1.32, x, 0.82, 14.6, C.navy);
    b.box(0.14, 0.012, 0.2, x, 0.846, 15.0, i % 2 ? C.lampOff : C.blue, { basic: true });
    if (i < 4) for (const dx of [0.26, 0.79]) b.box(0.42, 0.34, 0.04, x + dx, 0.55, 14.6, C.red);
  }
  block(-4.2, 14.6, 4.5, 1.3);
  // The shutter to the street side, half the south wall, and its notice.
  for (let i = 0; i < 12; i++) b.box(3.6, 0.17, 0.05 + (i % 2) * 0.02, -4, 0.1 + i * 0.2, Z0 - 0.06, i % 2 ? '#8b9096' : '#7b8086');
  b.box(0.5, 0.35, 0.02, -4, 1.4, Z0 - 0.12, C.yellow, { basic: true });
  // Ticket machines, benches, a pillar with a band, a bin, a fire extinguisher.
  for (const z of [18.4, 19.6]) {
    b.box(0.6, 1.5, 0.9, 6.65, 0.75, z - 0.2, C.blue); b.box(0.02, 0.5, 0.62, 6.34, 1.1, z - 0.2, '#16324f', { basic: true }); b.box(0.02, 0.12, 0.4, 6.34, 0.62, z - 0.2, C.black);
  }
  block(6.65, 18.8, 0.65, 2.2);
  for (const z of [17.6]) { for (let i = 0; i < 4; i++) { b.box(0.5, 0.06, 0.48, -1.9, 0.38, z - 0.8 + i * 0.52, C.steel); b.box(0.05, 0.4, 0.48, -2.14, 0.6, z - 0.8 + i * 0.52, C.steel); } b.box(0.1, 0.36, 1.9, -1.9, 0.18, z, C.iron); block(-1.9, z, 0.6, 2.2); }
  cyl(0.18, 0.6, C.iron, 1.9, 0.3, 21.3); block(1.9, 21.3, 0.4, 0.4);
  cyl(0.1, 0.5, C.red, 6.6, 0.28, 13.6); cyl(0.04, 0.1, C.black, 6.6, 0.58, 13.6);
  b.box(0.05, 1.25, 1.8, -W / 2 + 0.03, 1.7, at('board').z, C.navy); // the fastest teams
  b.box(0.05, 1.1, 1.65, -W / 2 + 0.05, 1.7, at('board').z, C.black);
  for (let i = 0; i < 4; i++) b.box(0.01, 0.06, 1.2 - i * 0.18, -W / 2 + 0.08, 2.0 - i * 0.2, at('board').z - i * 0.06, i ? C.cream : C.amber, { basic: true });
  put(face(1.0, 1.35, words('#f1e8d2', ['LAST TRAIN', 0.16, 0.1, '#c0392b'], ['🚉', 0.45, 0.3, '#1f3350'], ['00:17 ?', 0.78, 0.15, '#1f3350'])), W / 2 - 0.02, 1.7, at('lostposter').z, onEast);

  // --- The night office ------------------------------------------------------------------
  // The gauge: a cabinet with a drum and a paper strip running out of it.
  b.box(0.8, 0.95, 1.0, -6.5, 0.475, 10.6, '#58665c'); b.box(0.7, 0.3, 0.9, -6.5, 1.1, 10.6, C.black);
  b.add(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 16).rotateX(Math.PI / 2), C.paper, -6.25, 1.1, 10.6);
  b.box(0.01, 0.7, 0.42, -6.08, 0.72, 10.6, C.paper);
  for (let i = 0; i < 6; i++) b.box(0.012, 0.012, 0.3, -6.075, 1.0 - i * 0.1, 10.6, i === 3 ? C.red : C.iron);
  for (let i = 0; i < 3; i++) cyl(0.02, 0.02, [C.green, C.amber, C.red][i], -6.14, 1.3, 10.3 + i * 0.1, { basic: true });
  block(-6.5, 10.6, 0.9, 1.1);
  // The board's terminal: a console with three number wheels under a green screen.
  b.box(0.8, 0.75, 1.5, -6.5, 0.375, 7.2, C.navy); b.box(0.6, 0.06, 1.5, -6.4, 0.78, 7.2, C.steel, { rz: -0.15 });
  b.box(0.5, 0.6, 0.8, -6.65, 1.12, 7.2, C.black); b.box(0.02, 0.44, 0.62, -6.39, 1.14, 7.2, C.screen, { basic: true });
  for (let i = 0; i < 4; i++) b.box(0.012, 0.02, 0.4 - (i % 2) * 0.12, -6.375, 1.28 - i * 0.08, 7.2 + (i % 2) * 0.06, C.green, { basic: true });
  for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.07, 12).rotateX(Math.PI / 2), C.cream, -6.2, 0.83, 7.05 + i * 0.12);
  block(-6.5, 7.2, 0.9, 1.6);
  // The night clerk's desk: the ledger under a lamp, a chair, a phone.
  table(3.6, 10.4, 2.4, 1.1);
  b.box(0.62, 0.05, 0.42, 3.4, 0.78, 10.4, '#2f4f3f'); for (const dx of [-0.15, 0.15]) b.box(0.28, 0.012, 0.38, 3.4 + dx, 0.812, 10.4, C.paper);
  cyl(0.1, 0.03, C.iron, 4.5, 0.77, 10.1); cyl(0.014, 0.4, C.iron, 4.5, 0.97, 10.1, { seg: 6 }); b.box(0.32, 0.08, 0.16, 4.36, 1.18, 10.15, '#2f6a4a'); b.box(0.26, 0.01, 0.12, 4.36, 1.135, 10.15, '#ffe9b0', { basic: true });
  b.box(0.22, 0.08, 0.2, 2.65, 0.79, 10.2, C.black); b.box(0.26, 0.05, 0.07, 2.65, 0.86, 10.2, C.black);
  b.box(0.44, 0.06, 0.44, 3.5, 0.42, 11.5, '#3b5266'); b.box(0.44, 0.5, 0.06, 3.5, 0.72, 11.72, '#3b5266'); cyl(0.03, 0.4, C.iron, 3.5, 0.2, 11.5); cyl(0.22, 0.04, C.iron, 3.5, 0.02, 11.5); block(3.5, 11.5, 0.5, 0.5);
  // Screens of the cameras below: four small ones, one shows the platform.
  b.box(0.9, 0.7, 1.4, 6.5, 0.35, 12.2, C.iron); block(6.5, 12.2, 0.95, 1.4);
  for (let i = 0; i < 4; i++) { const y = 0.95 + Math.floor(i / 2) * 0.48, z = 11.87 + (i % 2) * 0.64; b.box(0.4, 0.44, 0.58, 6.6, y, z, C.black); b.box(0.01, 0.34, 0.48, 6.39, y, z, i === 1 ? '#27485a' : '#15191d', { basic: true }); }
  // The lost property shelf: what is on it, each with a tag on a string.
  const sz = 7.4;
  for (const y of [0.06, 0.62, 1.18, 1.74]) b.box(0.5, 0.05, 2.4, 6.7, y, sz, C.steel);
  for (const dz of [-1.18, 0, 1.18]) b.box(0.5, 1.8, 0.04, 6.7, 0.9, sz + dz, C.steel);
  b.box(0.16, 0.05, 0.05, 6.6, 1.24, sz - 0.85, '#c9a23f'); b.add(new THREE.TorusGeometry(0.05, 0.015, 6, 14).rotateY(Math.PI / 2), '#c9a23f', 6.6, 1.28, sz - 0.72); // the key
  for (let i = 0; i < 3; i++) b.box(0.3, 0.05, 0.4, 6.62, 1.23 + i * 0.05, sz - 0.3, i % 2 ? '#f1e8d2' : '#c0392b'); // the scarf
  b.box(0.16, 0.2, 0.34, 6.6, 1.31, sz + 0.35, C.black); for (const dz of [-0.08, 0.08]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.01, 12).rotateZ(Math.PI / 2), C.chrome, 6.515, 1.32, sz + 0.35 + dz); // the recorder
  b.add(new THREE.CylinderGeometry(0.02, 0.05, 0.8, 8).rotateX(Math.PI / 2), '#2b5fa8', 6.6, 0.72, sz - 0.65); // the umbrella
  cyl(0.17, 0.03, C.navy, 6.62, 0.66, sz + 0.1); cyl(0.12, 0.12, C.navy, 6.62, 0.72, sz + 0.1); // the cap
  b.box(0.2, 0.05, 0.14, 6.6, 0.67, sz + 0.7, C.orange); for (let i = 0; i < 4; i++) b.box(0.03, 0.04, 0.12, 6.53 + i * 0.045, 0.67, sz + 0.82, C.orange); // the glove
  for (const [y, dz] of [[1.2, -0.95], [1.2, -0.05], [1.2, 0.6], [0.6, -0.25], [0.6, 0.33], [0.6, 0.95]]) b.box(0.012, 0.12, 0.16, 6.43, y - 0.04, sz + dz, C.paper);
  for (let i = 0; i < 3; i++) b.box(0.4, 0.34, 0.5, 6.7, 1.94, sz - 0.8 + i * 0.75, ['#a8794a', '#8a6038', '#b98a58'][i]);
  block(6.7, sz, 0.6, 2.5);
  // The handover slip, on a clipboard on the wall; a row of hooks with a uniform coat.
  b.box(0.03, 0.5, 0.36, W / 2 - 0.03, 1.4, 4.6, C.woodDark); b.box(0.01, 0.42, 0.3, W / 2 - 0.055, 1.38, 4.6, C.paper); b.box(0.03, 0.06, 0.14, W / 2 - 0.06, 1.62, 4.6, C.chrome);
  for (let i = 0; i < 4; i++) b.box(0.012, 0.014, 0.2, W / 2 - 0.065, 1.5 - i * 0.07, 4.6, C.iron);
  b.box(0.05, 0.05, 0.9, W / 2 - 0.04, 1.75, 5.5, C.wood); b.box(0.14, 0.85, 0.42, W / 2 - 0.12, 1.28, 5.4, C.navy); b.box(0.15, 0.05, 0.43, W / 2 - 0.12, 1.2, 5.4, C.yellow);
  // The steel box on its stand, the tape recorder on its table.
  table(3.2, 4.0, 1.3, 0.8, 0.6, C.steel);
  b.box(0.8, 0.34, 0.5, 3.2, 0.8, 4.0, '#6a7078'); b.box(0.82, 0.04, 0.52, 3.2, 0.93, 4.0, '#555b62'); b.box(0.22, 0.08, 0.02, 3.2, 0.8, 4.26, '#c9a23f');
  table(-3.2, 4.0, 1.7, 0.8, 0.66);
  b.box(0.8, 0.16, 0.56, -3.35, 0.77, 3.95, '#3a3d42'); for (const dx of [-0.2, 0.2]) { cyl(0.16, 0.02, C.chrome, -3.35 + dx, 0.87, 3.9, { seg: 18 }); cyl(0.05, 0.03, C.black, -3.35 + dx, 0.88, 3.9); }
  ['#c0392b', '#2b5fa8', '#f5c518', '#2f8a5a'].forEach((c, i) => { b.box(0.13, 0.035, 0.18, -2.72 + (i % 2) * 0.16, 0.71 + Math.floor(i / 2) * 0.04, 4.0, c); });
  // A little kitchen corner, filing cabinets, a wall calendar, a wall clock, strip lights.
  b.box(0.6, 0.8, 1.1, -6.6, 0.4, 4.1, C.cream); b.box(0.64, 0.05, 1.14, -6.6, 0.82, 4.1, C.steel); block(-6.6, 4.1, 0.7, 1.2);
  cyl(0.11, 0.2, C.chrome, -6.6, 0.94, 4.3); cyl(0.05, 0.04, C.black, -6.6, 1.06, 4.3); for (let i = 0; i < 3; i++) cyl(0.04, 0.09, [C.cream, C.blue, C.red][i], -6.5 - (i % 2) * 0.12, 0.89, 3.75 + i * 0.1);
  for (const x of [-6.6, -5.95]) { b.box(0.6, 1.3, 0.6, x, 0.65, 12.6, '#7d8791'); for (let i = 0; i < 4; i++) { b.box(0.52, 0.27, 0.02, x, 0.2 + i * 0.31, 12.29, '#8d97a1'); b.box(0.16, 0.03, 0.03, x, 0.24 + i * 0.31, 12.27, C.chrome); } }
  block(-6.28, 12.6, 1.3, 0.65);
  for (const z of [6, 10]) for (const s of [-1, 1]) b.box(0.06, 0.1, 1.5, s * (W / 2 - 0.05), 2.5, z, '#fff6dc', { basic: true }); // (lamps on the walls: nothing hangs mid-room)
  b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20).rotateX(Math.PI / 2), C.cream, 2.6, 2.6, L.walls[1] + 0.1); b.box(0.02, 0.15, 0.01, 2.6, 2.66, L.walls[1] + 0.125, C.black); b.box(0.02, 0.1, 0.01, 2.63, 2.64, L.walls[1] + 0.126, C.black, { rz: -1.0 });
  put(face(0.6, 0.8, words('#fbf6e6', ['12', 0.3, 0.34, '#c0392b'], ['▦▦▦▦', 0.62, 0.14, '#3a3d42'], ['▦▦▦▦', 0.8, 0.14, '#3a3d42'])), -W / 2 + 0.02, 1.8, 5.6, onWest);

  // --- The signal room ----------------------------------------------------------------------
  // The relay board: a tall steel panel with sixteen lamps on a lit diagram.
  b.box(0.3, 2.2, 2.6, -6.8, 1.15, -1.4, '#2e3b44'); b.box(0.04, 1.7, 1.9, -6.63, 1.3, -1.4, '#12181c');
  block(-6.8, -1.4, 0.4, 2.7);
  // The auxiliary power: a cabinet with three dials and a vent that hums.
  b.box(0.7, 1.9, 1.9, 6.6, 0.95, -0.6, '#8a5a2a'); b.box(0.03, 1.0, 1.6, 6.23, 1.25, -0.6, C.iron);
  for (let i = 0; i < 3; i++) { b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18).rotateZ(Math.PI / 2), C.cream, 6.2, 1.45, -1.15 + i * 0.55); b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 12).rotateZ(Math.PI / 2), C.black, 6.18, 1.08, -1.15 + i * 0.55); }
  for (let i = 0; i < 5; i++) b.box(0.02, 0.03, 1.4, 6.24, 0.25 + i * 0.09, -0.6, C.black);
  block(6.6, -0.6, 0.75, 2.0);
  // The light table and the film safe.
  b.box(1.5, 0.66, 0.95, -3.2, 0.33, -4.5, C.steel); b.box(1.3, 0.02, 0.8, -3.2, 0.675, -4.5, '#fffbe0', { basic: true }); b.box(0.4, 0.008, 0.4, -3.42, 0.69, -4.5, '#e88a80', { basic: true }); b.box(0.4, 0.009, 0.4, -2.95, 0.69, -4.42, '#8ab0e8', { basic: true, ry: 0.5 });
  block(-3.2, -4.5, 1.6, 1.0);
  b.box(0.9, 1.0, 0.75, 4.2, 0.5, -5.45, '#34453b'); b.box(0.78, 0.86, 0.03, 4.2, 0.5, -5.06, '#26332b'); b.add(new THREE.TorusGeometry(0.1, 0.015, 6, 16), C.chrome, 4.0, 0.52, -5.02); b.box(0.24, 0.09, 0.02, 4.32, 0.62, -5.03, '#c9a23f');
  block(4.2, -5.45, 0.95, 0.8);
  // Racks of relays with little lamps, cable trays along the walls, reels.
  for (let i = 0; i < 4; i++) {
    const x = -5.9 + i * 1.05;
    b.box(0.9, 2.0, 0.4, x, 1.0, 2.65, '#2b3238');
    for (let r = 0; r < 6; r++) { b.box(0.8, 0.24, 0.02, x, 0.3 + r * 0.3, 2.44, '#3b444c'); for (let k = 0; k < 5; k++) b.box(0.04, 0.04, 0.01, x - 0.3 + k * 0.15, 0.34 + r * 0.3, 2.425, (i * 7 + r * 3 + k) % 4 ? '#24506a' : C.green, { basic: true }); }
  }
  block(-4.3, 2.65, 4.2, 0.5);
  for (const s of [-1, 1]) { b.box(0.3, 0.06, 8.6, s * 6.8, 2.75, -1.5, C.steel); for (let i = 0; i < 3; i++) b.box(0.05, 0.05, 8.6, s * 6.8 - 0.09 + i * 0.09, 2.81, -1.5, [C.red, C.blue, C.yellow][i]); }
  for (const dx of [-0.2, 0.2]) b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 20).rotateZ(Math.PI / 2), C.wood, 5.6 + dx, 0.42, 2.2);
  b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 16).rotateZ(Math.PI / 2), C.black, 5.6, 0.42, 2.2); block(5.6, 2.2, 0.6, 0.9);
  // Line 4: an old wall phone; its lamp.
  b.box(0.36, 0.5, 0.14, 2.6, 1.35, 2.84, C.black); b.box(0.1, 0.4, 0.1, 2.48, 1.36, 2.73, '#2b2d31'); b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 14).rotateX(Math.PI / 2), C.cream, 2.67, 1.38, 2.76);
  for (let z = -5; z < 2.6; z += 1.5) b.box(0.9, 0.006, 0.06, 0, 0.005, z, C.yellow, { basic: true });

  // --- The platform ---------------------------------------------------------------------------
  // The track bed, its rails and sleepers; the edge with its yellow strip.
  const plen = 16, pz = -14;
  b.add(new THREE.PlaneGeometry(W / 2 + EDGE, plen).rotateX(-Math.PI / 2), C.bed, (-W / 2 + EDGE) / 2, -0.95, pz);
  for (const dx of [-0.72, 0.72]) b.box(0.08, 0.12, plen, TRACK + dx, -0.84, pz, C.chrome);
  for (let i = 0; i < 24; i++) b.box(2.2, 0.08, 0.22, TRACK, -0.92, -6.4 - i * 0.67, '#4d4a45');
  b.box(0.06, 0.95, plen, EDGE - 0.1, -0.48, pz, '#55595e');
  b.box(0.34, 0.012, plen, EDGE + 0.45, 0.006, pz, C.yellow, { basic: true });
  for (let i = 0; i < 40; i++) b.box(0.26, 0.014, 0.05, EDGE + 0.45, 0.012, -6.4 - i * 0.39, '#d9a900');
  // Screen doors: posts and a header all along; glass between; the leaves that open are below.
  for (let z = -6.3; z > -22; z -= 0.98) if (!GATES.some((q) => Math.abs(z - q) < 0.8)) b.box(0.12, 2.1, 0.08, EDGE, 1.05, z, C.steel);
  b.box(0.2, 0.28, plen, EDGE, 2.22, pz, '#39434c'); b.box(0.14, 0.1, plen, EDGE, 0.05, pz, C.steel);
  for (const z of GATES) { b.box(0.22, 0.06, 1.7, EDGE, 2.1, z, C.blue); for (const s of [-1, 1]) b.box(0.14, 2.1, 0.1, EDGE, 1.05, z + s * 0.82, C.navy); }
  block((-W / 2 + EDGE) / 2 + 0.06, pz, W / 2 + EDGE + 0.12, plen); // (no one walks onto the track)
  const glass = new THREE.MeshLambertMaterial({ color: '#9fc4d4', transparent: true, opacity: 0.22, depthWrite: false });
  const pane = (len, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 2), glass); m.position.set(EDGE, 1.1, z); m.rotation.y = onWest; scene.add(m); return m; };
  for (const [z1, z2] of [[-6.1, -9.18], [-10.82, -13.18], [-14.82, -17.18], [-18.82, -21.9]]) pane(z1 - z2, (z1 + z2) / 2);
  // The four cars' board, the gate log's printer, the name tags.
  b.box(0.12, 1.3, 2.4, W / 2 - 0.08, 1.45, -9.2, C.navy); b.box(0.03, 1.1, 2.2, W / 2 - 0.16, 1.45, -9.2, '#e6ebee');
  b.box(0.05, 0.05, 2.1, W / 2 - 0.19, 1.22, -9.2, C.iron); ['#f5c518', '#e6ebee', '#e8792b', '#2b5fa8'].forEach((c, i) => { b.box(0.06, 0.3, 0.42, W / 2 - 0.2, 1.42, -10.0 + i * 0.53, c); for (const dz of [-0.12, 0.12]) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10).rotateZ(Math.PI / 2), C.black, W / 2 - 0.2, 1.25, -10.0 + i * 0.53 + dz); });
  b.box(0.5, 1.05, 0.7, 6.72, 0.52, -12.2, '#58665c'); b.box(0.02, 0.3, 0.4, 6.46, 0.82, -12.2, C.screen, { basic: true }); b.box(0.01, 0.5, 0.26, 6.45, 0.4, -12.2, C.paper); block(6.72, -12.2, 0.55, 0.8);
  b.box(0.08, 1.2, 1.7, W / 2 - 0.05, 1.5, -14.8, C.wood); for (let i = 0; i < 12; i++) { b.box(0.03, 0.2, 0.28, W / 2 - 0.11, 1.88 - Math.floor(i / 4) * 0.34, -15.4 + (i % 4) * 0.4, i % 5 === 2 ? C.yellow : C.paper); b.box(0.04, 0.02, 0.02, W / 2 - 0.11, 2.0 - Math.floor(i / 4) * 0.34, -15.4 + (i % 4) * 0.4, C.chrome); }
  // The repair log: a thick binder chained to a stand by the door.
  b.box(0.7, 0.05, 0.5, 3.2, 0.92, -6.6, C.steel, { rx: -0.25 }); b.box(0.5, 0.06, 0.36, 3.2, 0.97, -6.6, '#8f2a20', { rx: -0.25 }); b.box(0.42, 0.02, 0.3, 3.2, 1.01, -6.6, C.paper, { rx: -0.25 }); cyl(0.04, 0.9, C.iron, 3.2, 0.45, -6.55); cyl(0.22, 0.04, C.iron, 3.2, 0.02, -6.55); block(3.2, -6.6, 0.6, 0.5);
  // The dispatch desk: an L of switches and lamps with a lever.
  b.box(2.4, 0.75, 0.8, 5.2, 0.375, -18.9, C.navy); b.box(2.4, 0.06, 0.75, 5.2, 0.8, -18.8, C.steel, { rx: 0.12 }); b.box(2.4, 0.6, 0.12, 5.2, 1.12, -19.2, C.black); b.box(2.2, 0.42, 0.02, 5.2, 1.14, -19.13, '#10202a', { basic: true });
  for (let i = 0; i < 9; i++) b.box(0.14, 0.04, 0.1, 4.2 + i * 0.22, 0.86, -18.7, [C.red, C.yellow, C.cream][Math.floor(i / 3)]);
  for (let i = 0; i < 3; i++) b.box(1.5, 0.02, 0.01, 5.2, 1.02 + i * 0.1, -19.115, [C.red, C.green, C.amber][i], { basic: true });
  b.box(0.06, 0.34, 0.06, 6.25, 1.0, -18.75, C.red, { rx: 0.4 }); block(5.2, -18.95, 2.5, 0.85);
  // The microphone, on a small desk by the end wall, under the platform's board.
  table(1.6, -20.9, 1.3, 0.7, 0.66, C.steel); cyl(0.1, 0.03, C.black, 1.6, 0.7, -20.85); cyl(0.013, 0.34, C.chrome, 1.6, 0.87, -20.85, { seg: 6 }); b.add(new THREE.SphereGeometry(0.06, 12, 10), C.iron, 1.6, 1.07, -20.82); b.box(0.2, 0.06, 0.14, 1.95, 0.72, -20.75, C.red); b.box(0.3, 0.3, 0.2, 1.1, 0.84, -20.95, C.black);
  // Benches, a pillar line, a vending machine that is off, the station's signs.
  for (const z of [-11.4, -16.2]) { for (let i = 0; i < 4; i++) b.box(0.46, 0.05, 0.42, 2.4, 0.38, z - 0.72 + i * 0.48, C.blue); b.box(0.08, 0.36, 1.8, 2.4, 0.18, z, C.iron); block(2.4, z, 0.55, 2.0); }
  b.box(0.7, 1.8, 0.9, 6.6, 0.9, -16.7, '#3a4450'); b.box(0.02, 1.1, 0.7, 6.24, 1.15, -16.7, '#141a20', { basic: true }); for (let i = 0; i < 12; i++) cyl(0.04, 0.16, [C.red, C.green, C.blue, C.orange][i % 4], 6.3, 0.75 + Math.floor(i / 4) * 0.32, -16.95 + (i % 4) * 0.17); block(6.6, -16.7, 0.75, 0.95);
  for (const z of [-7.4, -11, -13.5, -19.6]) b.box(0.06, 0.1, 1.1, W / 2 - 0.05, 2.6, z, '#eaf6ff', { basic: true });
  b.flush(scene);

  // --- Signs and boards ----------------------------------------------------------------------------
  const plate = (ko, en, bg = C.navy) => face(1.5, 0.42, words(bg, [ko, 0.36, 0.44, '#ffffff'], [en, 0.78, 0.24, '#cfe0ea']));
  put(plate('야간 역무실', 'NIGHT OFFICE'), 0, DOOR_H + 0.42, L.walls[0] + 0.08, 0, frameGroups[0]);
  put(plate('신호기계실', 'SIGNAL ROOM', '#7a3f12'), 0, DOOR_H + 0.42, L.walls[1] + 0.08, 0, frameGroups[1]);
  put(plate('봉쇄 승강장', 'CLOSED PLATFORM', '#7a1f1a'), 0, DOOR_H + 0.42, L.walls[2] + 0.08, 0, frameGroups[2]);
  put(face(3.2, 0.7, words(C.blue, ['서울역 · 야간', 0.36, 0.42, '#ffffff'], ['SEOUL STATION · AFTER HOURS', 0.78, 0.22, '#dbe9f6'])), W / 2 - 0.03, 2.75, L.desk.z, onEast);
  const boards = [put(face(1.7, 0.75, departs(0)), at('depart').x, 1.75, L.walls[0] - 0.09, Math.PI), put(face(2.2, 0.95, departs(0)), 2.6, 2.05, -Z0 + 0.04)];
  // The camera's picture of the platform: dark, and a torch that blinks.
  const relayLamps = [];
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#24506a' }));
    m.position.set(-6.6, 1.3 + (1.5 - Math.floor(i / 4)) * 0.4, -1.4 - (1.5 - (i % 4)) * -0.44);
    m.position.z = -1.4 + (1.5 - (i % 4)) * 0.44; // (seen from the east: the first column is on the left, +z)
    relayLamps.push(m); scene.add(m);
  }
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- What moves --------------------------------------------------------------------------------------
  const state = { open: [false, false, false], path: null, power: false, line: false, aboard: 0, train: false, out: false };
  const basic = (color) => new THREE.MeshBasicMaterial({ color });
  const lampOff = basic(C.lampOff), lampOn = basic(C.lampOn), padDark = basic('#15181c'), padLit = basic('#3aa0ff');
  const doorMat = new THREE.MeshLambertMaterial({ color: C.door }), barMat = new THREE.MeshLambertMaterial({ color: C.chrome });
  const doors = L.walls.map((z, i) => {
    const hinge = new THREE.Group();
    hinge.position.set(-DOOR_W / 2, 0, z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.08), doorMat), bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.06), barMat);
    leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0);
    bar.position.set(DOOR_W - 0.2, 1.0, 0.08);
    hinge.add(leaf, bar);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampOff);
    lamp.position.set(DOOR_W / 2 + 0.35, DOOR_H + 0.1, z + 0.12);
    scene.add(hinge, lamp);
    block(0, z, DOOR_W, 0.3, () => state.open[i]);
    return { hinge, lamp, a: 0 };
  });
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), doorMat); // (the door shut behind me)
  shut.position.set(0, DOOR_H / 2, L.walls[0] - 0.07);
  shut.rotation.y = Math.PI;
  scene.add(shut);
  // The platform door's card pad: dark until the power is on.
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.28, 0.05), padDark);
  pad.position.set(DOOR_W / 2 + 0.35, 1.15, L.walls[2] + 0.1);
  // The power cabinet's lamp and line 4's lamp.
  const powerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampOff), callLamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), lampOff);
  powerLamp.position.set(6.2, 1.72, -0.6); callLamp.position.set(2.6, 1.66, 2.78);
  scene.add(pad, powerLamp, callLamp);
  // The screen doors' leaves.
  const leaves = GATES.flatMap((z) => [-1, 1].map((s) => { const m = pane(0.74, z + s * 0.37); m.userData = { z: z + s * 0.37, s }; return m; }));
  // Someone's torch across the track, until the train stands there.
  const torch = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), basic('#fff6cf')), halo = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0.35, depthWrite: false }));
  torch.position.set(-6.2, 0.4, -14.6); halo.position.set(-6.1, 0.4, -14.6); halo.rotation.y = onWest;
  scene.add(torch, halo);
  // The rescue train: two cars, windows lit, doors where the screen doors are.
  const train = new THREE.Group(), tb = new Batch();
  for (const zc of [-9.9, -17.9]) {
    const len = 7.7;
    tb.box(CAR_W, 0.5, len, TRACK, -0.35, zc, C.iron); tb.box(CAR_W, 0.08, len, TRACK, -0.06, zc, '#777c82');
    tb.box(CAR_W, 0.12, len, TRACK, 2.62, zc, C.chrome); tb.box(0.08, 2.6, len, TRACK - CAR_W / 2, 1.28, zc, C.chrome);
    tb.box(0.02, 0.8, len - 0.6, TRACK - CAR_W / 2 + 0.06, 1.5, zc, '#1d2c36', { basic: true });
    for (const s of [-1, 1]) tb.box(CAR_W, 2.6, 0.08, TRACK, 1.28, zc + s * (len / 2 - 0.04), C.chrome);
    tb.box(1.4, 0.04, len - 0.8, TRACK, 2.52, zc, '#fff8e0', { basic: true });
    tb.box(0.5, 0.1, len - 0.8, TRACK - 1.1, 0.42, zc, C.blue);
  }
  // (its side to the platform, with gaps at the doors)
  const gaps = [-6.05, ...GATES.flatMap((z) => [z + 0.68, z - 0.68]), -21.75];
  for (let i = 0; i < gaps.length; i += 2) {
    const z1 = gaps[i], z2 = gaps[i + 1], len = z1 - z2, zc = (z1 + z2) / 2;
    tb.box(0.08, 0.95, len, TRACK + CAR_W / 2, 0.45, zc, C.chrome); tb.box(0.08, 0.6, len, TRACK + CAR_W / 2, 2.3, zc, C.chrome);
    tb.box(0.09, 0.16, len, TRACK + CAR_W / 2, 0.62, zc, C.orange);
    for (const q of [z1 - 0.08, zc, z2 + 0.08]) tb.box(0.08, 1.1, 0.16, TRACK + CAR_W / 2, 1.46, q, C.chrome);
  }
  for (const z of GATES) tb.box(0.08, 0.3, 1.36, TRACK + CAR_W / 2, 2.42, z, C.chrome);
  tb.flush(train);
  const carDoors = GATES.flatMap((z) => [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.26, 0.67), new THREE.MeshLambertMaterial({ color: '#b8bec4' })); m.position.set(TRACK + CAR_W / 2, 1.13, z + s * 0.335); m.userData = { z: z + s * 0.335, s }; train.add(m); return m; }));
  train.visible = false;
  scene.add(train);
  // Those who went down, as the game's own characters (Yozi 2026-12-18: "make the NPCs with our
  // characters"): orange work fleeces, hard hats and a reflective band; the trainee in yellow, in front.
  const HAIR = ['bob', 'short', 'pony', 'crop', 'short'], SKIN = ['light', 'tan', 'light', 'fair', 'tan'];
  const people = [0, 1, 2, 3, 4].map((i) => {
    const ch = createCharacter(i ? { model: 'fleece-orange', pants: 'navy', shoes: 'black', hair: 'black', hairStyle: HAIR[i], skin: SKIN[i] }
      : { model: 'basic', shirt: 'butter', pants: 'navy', shoes: 'white', hair: 'chestnut', hairStyle: HAIR[0], skin: SKIN[0] });
    const hat = new THREE.Group(), shell = new THREE.MeshLambertMaterial({ color: i ? '#f4f7f8' : C.yellow });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.37, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), shell); dome.position.y = 0.1; dome.scale.set(1.06, 0.92, 1.1);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.03, 18), shell); brim.position.set(0, 0.11, 0.04);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.62), shell); ridge.position.y = 0.44;
    hat.add(dome, brim, ridge);
    ch.addProp('head', hat);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.255, 0.05, 14), new THREE.MeshLambertMaterial({ color: '#eef3a0', emissive: '#6a7020' })); band.position.y = 0.46;
    ch.addProp('body', band);
    const g = ch.root;
    if (!i) g.scale.setScalar(0.9);
    g.rotation.y = onWest; // (walking east, onto the platform)
    g.visible = false;
    g.userData.ch = ch;
    scene.add(g);
    return g;
  });

  let mineZone = 0, t = 0, trainZ = -18, gateA = 0, walk = 0, drawn = 0;
  const zoneOf = (z) => (z > L.walls[0] ? 0 : z > L.walls[1] ? 1 : z > L.walls[2] ? 2 : 3);
  function tick(dt, pos) {
    t += dt;
    if (pos) {
      const mine = mineZone = zoneOf(pos.z);
      lids.forEach((m, i) => { m.visible = i > mine; });
      shut.visible = mine === 1 && !state.open[0];
      doors.forEach((d, i) => { d.hinge.visible = d.lamp.visible = mine <= i; });
      pad.visible = mine <= 2;
    }
    const k = Math.min(1, dt * 4);
    doors.forEach((d, i) => { d.a += ((state.open[i] ? 1 : 0) - d.a) * k; d.hinge.rotation.y = d.a * 1.75; d.lamp.material = state.open[i] ? lampOn : lampOff; });
    pad.material = state.power ? padLit : padDark;
    powerLamp.material = state.power ? lampOn : lampOff;
    callLamp.material = state.power && Math.sin(t * 5) > 0 ? lampOn : lampOff;
    relayLamps.forEach((m, i) => { m.material.color.set(state.path?.includes(i) ? C.green : '#24506a'); });
    if (drawn !== state.aboard) { drawn = state.aboard; for (const m of boards) m.userData.redraw(departs(drawn)); }
    // The train slides in and stops; then, at the end, both rows of doors open and they walk out.
    trainZ += ((state.train ? 0 : -18) - trainZ) * Math.min(1, dt * 1.3);
    if (!state.train) trainZ = -18;
    train.visible = state.train;
    train.position.z = trainZ;
    const stopped = state.train && trainZ > -0.05;
    if (stopped) train.position.z = 0;
    gateA += ((state.out && stopped ? 1 : 0) - gateA) * Math.min(1, dt * 2.4);
    for (const m of [...leaves, ...carDoors]) { m.position.z = m.userData.z + m.userData.s * gateA * 0.64; m.updateMatrix(); }
    walk = state.out && gateA > 0.6 ? Math.min(1, walk + dt * 0.45) : state.out ? walk : 0;
    people.forEach((g, i) => {
      g.visible = state.out && stopped && i < state.aboard;
      const go = Math.max(0, Math.min(1, walk * 1.6 - i * 0.14)), gate = GATES[1] + (i % 2 ? -0.28 : 0.28);
      g.position.set(-3.4 - i * 0.12 + go * (2.9 + (i % 2) * 0.35), 0, gate + (i - 2) * 0.62 * go);
      if (g.visible) g.userData.ch.animate(dt, go > 0 && go < 1 ? 0.5 : 0);
    });
    const blink = !state.train && Math.sin(t * 2.2) > -0.2 && Math.sin(t * 9) > 0.1;
    torch.visible = halo.visible = blink;
  }
  tick(1, { x: 0, z: 18 });

  const visitors = [{ x: -1.9, z: 18.9, ry: 1.2 }, { x: -0.9, z: 19.4, ry: -2.2 }, { x: 5.4, z: 20.6, ry: Math.PI / 2 }];
  for (const v of visitors) block(v.x, v.z, 0.5, 0.5);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => x > W / 2 - 0.3 || x < (mineZone === 3 ? EDGE + 0.2 : -W / 2 + 0.3) || z < zones[mineZone][0] + 0.3 || z > zones[mineZone][1] - 0.3,
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors },
    tick,
    escape: { layout: L, set(next) { Object.assign(state, next); } },
  };
}
