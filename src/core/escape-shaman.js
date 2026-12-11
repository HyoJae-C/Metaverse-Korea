// Night at the Shrine (신당의 밤): an escape room in a Bukchon hanok, a
// fortune-teller's house closed thirty years ago. A made-up house, not a
// real one, and not any real shrine. From the street door: the front desk,
// then three rooms in a row, each behind a door:
//   the reading room   the low fortune table, cushions, the calendar, the
//                      twelve animals on the wall, the stick tube, a wardrobe
//   the shrine         the altar with five candles, the painting of the five
//                      generals, the compass, five flag holes, the bell, the
//                      chest, the drums
//   the inner house    the wooden floor with the shoes, the grandmother's
//                      room (her mirror stand, the diary, the tablet), then
//                      the yard: jars, the circle, the gate out
// Nothing here makes the shaman or the gods a monster: what frightens is the
// dark and a child who could not leave (game/escape-shaman-ui.js). The doors,
// the candles, the flags, what moves in the dark and the shoes follow the
// game's state (escape.set); the rules: core/escape-shaman-rules.js.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { MOVE_PROPS, SHOE_SPOTS, FIVE } from './escape-shaman-rules.js';

export const ROOM_ESCAPE_SHAMAN = { w: 12, d: 44, h: 3.2 };

const W = 12, H = 3.2, Z0 = 22;
const DOOR_W = 1.6, DOOR_H = 2.1;
const YARD = -17.4; // the inner house's room ends here; the yard is open to the night
export const FLAG_HEX = { blue: '#2f5fb3', red: '#c0392b', yellow: '#e8b923', white: '#f4f1ea', black: '#1d1d1f' };
// Where the five flags go (SLOTS in the rules): a cross round the shrine's middle, 2.8 m out
// towards each wall (the door's, then clockwise), and the middle itself (Yozi 2026-12-11).
const SLOT_MID = [0, -2.5];
const SLOT_AT = [[0, 2.9], [-2.8, 0], [0, -2.9], [2.8, 0], [0, 0]].map(([dx, dz]) => [SLOT_MID[0] + dx, SLOT_MID[1] + dz]);

export const SHAMAN_LAYOUT = {
  walls: [13, 3, -8], // (0: from the desk into the reading room)
  desk: { x: 4.2, z: 16.6 },
  out: { x: 0, z: 15 },
  circle: { x: 0, z: -19.6, r: 1.3 }, // the send-off: everyone stands in it
  safe: { x: 0, z: -19.6 }, // (where the story is read once out: the frame's name for it)
  slots: SLOT_AT.map(([x, z]) => ({ x, z })),
  props: [
    // The front desk's room.
    { id: 'notice', x: -5.7, z: 19.2 }, { id: 'board', x: 5.7, z: 20.6 }, { id: 'bench', x: -4.2, z: 21.2 },
    // The reading room.
    { id: 'fortuneTable', x: 0, z: 8.6 }, { id: 'calendar', x: 5.7, z: 10.6 }, { id: 'zodiac', x: -5.7, z: 7.4 },
    { id: 'sticks', x: 2.4, z: 5.2 }, { id: 'wardrobe', x: -5.2, z: 4.4 }, { id: 'shrineDoor', x: 2.2, z: 3.5 },
    { id: 'cushions', x: -5.0, z: 10.8 }, { id: 'riceTray', x: -2.4, z: 9.2 }, { id: 'coins', x: 2.4, z: 8.6 },
    { id: 'tv', x: 5.2, z: 7.4 }, { id: 'phone', x: 5.2, z: 4.6 }, { id: 'lamp', x: -5.2, z: 12.3 },
    { id: 'shoeShelf', x: 4.6, z: 12.3 }, { id: 'kettle', x: -2.2, z: 11.8 },
    // The shrine.
    { id: 'altar', x: 4.9, z: -2.4 }, { id: 'generals', x: 5.7, z: 1.4 }, { id: 'mirror', x: 4.9, z: -5.2 },
    { id: 'compass', x: -2.0, z: 0.9 }, { id: 'book', x: -3.6, z: -1.6 }, { id: 'flags', x: -5.2, z: 1.2 }, { id: 'bell', x: 2.6, z: -6.6 }, { id: 'chest', x: -5.2, z: -4.6 },
    { id: 'incense', x: 3.3, z: -4.3 }, { id: 'fruit', x: 3.3, z: -0.7 }, { id: 'riceCakes', x: 3.0, z: 0.6 }, { id: 'gong', x: -5.6, z: -0.6 },
    { id: 'knives', x: -5.7, z: -6.6 }, { id: 'drum', x: -1.7, z: -7.1 }, { id: 'janggu', x: 1.3, z: -7.2 }, { id: 'hanji', x: -3.6, z: -5.4 },
    { id: 'radio', x: 0.6, z: 1.8 }, { id: 'candleBox', x: 5.4, z: -7.2 }, { id: 'bowl', x: 1.4, z: -4.6 }, { id: 'mat', x: -1.8, z: -4.0 },
    // The inner house: the shoes on the step, the grandmother's room, the yard.
    ...SHOE_SPOTS.map((id, i) => ({ id, x: -3.0 + i * 1.2, z: -9.0 })),
    { id: 'diary', x: -4.6, z: -14.2 }, { id: 'tablet', x: 0, z: -15.4 }, { id: 'jagae', x: 4.9, z: -12.8 },
    { id: 'hanbok', x: 5.5, z: -15.6 }, { id: 'sewing', x: -2.4, z: -12.4 }, { id: 'bedding', x: -5.2, z: -16.4 },
    { id: 'circle', x: 0, z: -19.6 }, { id: 'jars', x: -4.6, z: -20.4 }, { id: 'gate', x: 3.6, z: -21.4 },
  ],
};

const C = {
  lobbyFloor: '#b89a74', lobbyWall: '#e9dfcc', lobbyCeil: '#3b3129', counter: '#4e3424', counterTop: '#d9c7a6',
  floor: '#8a6a48', floor2: '#7a5c3d', wall: '#ddd0b6', wall2: '#cfc1a4', ceil: '#2a231d', beam: '#5a4030', door: '#6b4a32', frame: '#3a2a1e',
  wood: '#7a5636', woodDark: '#4e351f', hanji: '#efe6cf', hanjiOld: '#d8caa8', brass: '#b8923a', red: '#a8322a', paperRed: '#c0392b',
  charm: '#e9c75a', dirt: '#5d4a38', sky: '#0f1424', stone: '#7d7a72', jar: '#4a3326', candle: '#f3ead6', flame: '#ffcc66',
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

export function buildEscapeShaman(store, ROOM, EXIT) {
  const L = SHAMAN_LAYOUT;
  const at = (id) => L.props.find((p) => p.id === id);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120f0d');
  const hemi = new THREE.HemisphereLight(0xffe7c8, 0x3a3028, 1.0), amb = new THREE.AmbientLight(0xffdcb0, 0.35);
  scene.add(hemi, amb);
  // A warm lamp at the desk; candlelight in every room (dimmer the further in).
  const lamps = [[17.5, 13, 0xfff0d8], [8, 7, 0xffc98a], [-2.5, 6, 0xffb46a], [-13, 5, 0xffc07a], [-19.6, 3, 0x9fb4ff]].map(([z, power, color]) => {
    const l = new THREE.PointLight(color, power, 15);
    l.position.set(0, H - 0.6, z);
    l.userData.base = power;
    scene.add(l);
    return l;
  });
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();
  const cylAt = (r, h, x, y, z, c, axis = 'y') => b.add(new THREE.CylinderGeometry(r, r, h, 12), c, x, y, z, axis === 'x' ? { rz: Math.PI / 2 } : {});
  const legs = (x, z, sx, sz, h, c) => { for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.box(0.06, h, 0.06, x + dx * (sx / 2 - 0.06), h / 2, z + dz * (sz / 2 - 0.06), c); };
  const zones = [[13, Z0], [3, 13], [-8, 3], [-Z0, -8]]; // (south to north: the desk, then the three rooms)

  // Floors, side walls, ceilings. The inner house's yard has dirt and the night sky.
  zones.forEach(([z1, z2], i) => {
    const zc = (z1 + z2) / 2, len = z2 - z1, lobby = i === 0;
    if (i === 3) {
      const room = z2 - YARD, yard = YARD - z1;
      b.add(new THREE.PlaneGeometry(W, room).rotateX(-Math.PI / 2), C.floor, 0, 0, (z2 + YARD) / 2);
      b.add(new THREE.PlaneGeometry(W, yard).rotateX(-Math.PI / 2), C.dirt, 0, 0, (YARD + z1) / 2);
      b.add(new THREE.PlaneGeometry(W, room).rotateX(Math.PI / 2), C.ceil, 0, H, (z2 + YARD) / 2);
      b.add(new THREE.PlaneGeometry(W, yard).rotateX(Math.PI / 2), C.sky, 0, H + 0.6, (YARD + z1) / 2, { basic: true });
      for (let x = -W / 2 + 0.6; x < W / 2; x += 0.6) b.box(0.02, 0.004, room, x, 0.002, (z2 + YARD) / 2, C.floor2); // (the floorboards)
    } else {
      b.add(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2), lobby ? C.lobbyFloor : i === 1 ? C.floor2 : C.floor, 0, 0, zc);
      b.add(new THREE.PlaneGeometry(W, len).rotateX(Math.PI / 2), lobby ? C.lobbyCeil : C.ceil, 0, H, zc);
    }
    for (const sx of [-1, 1]) b.add(new THREE.PlaneGeometry(len, H + (i === 3 ? 0.6 : 0)), lobby ? C.lobbyWall : i % 2 ? C.wall : C.wall2, sx * W / 2, H / 2, zc, { ry: -sx * Math.PI / 2 });
    if (!lobby) for (let z = z1 + 1.6; z < z2 && (i !== 3 || z > YARD); z += 1.6) for (const sx of [-1, 1]) b.box(0.06, H, 0.12, sx * (W / 2 - 0.03), H / 2, z, C.beam); // (posts along the walls)
  });
  b.add(new THREE.PlaneGeometry(W, H), C.lobbyWall, 0, H / 2, Z0, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(W, H + 0.6), C.wall2, 0, (H + 0.6) / 2, -Z0);
  b.add(new THREE.PlaneGeometry(2, 2.3), '#d9e8ef', EXIT.x, 1.15, Z0 - 0.03, { ry: Math.PI }); // the door you came in by

  // The walls across, each face seen only from its own room.
  const faces = zones.map(() => new Batch());
  const side = (W - DOOR_W) / 2;
  const frames = L.walls.map(() => new Batch());
  L.walls.forEach((z, i) => {
    const south = faces[i], north = faces[i + 1];
    const cs = i === 0 ? C.lobbyWall : i % 2 ? C.wall2 : C.wall, cn = i % 2 ? C.wall : C.wall2;
    for (const sx of [-1, 1]) {
      const x = sx * (DOOR_W / 2 + side / 2);
      south.add(new THREE.PlaneGeometry(side, H), cs, x, H / 2, z + 0.06);
      north.add(new THREE.PlaneGeometry(side, H), cn, x, H / 2, z - 0.06, { ry: Math.PI });
      block(x, z, side, 0.3);
    }
    south.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cs, 0, (H + DOOR_H) / 2, z + 0.06);
    north.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cn, 0, (H + DOOR_H) / 2, z - 0.06, { ry: Math.PI });
    for (const sx of [-1, 1]) frames[i].box(0.1, DOOR_H, 0.2, sx * (DOOR_W / 2 + 0.05), DOOR_H / 2, z, C.frame);
    frames[i].box(DOOR_W + 0.2, 0.12, 0.2, 0, DOOR_H + 0.06, z, C.frame);
  });
  const lids = zones.map(([z1, z2]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#120f0d' }));
    m.position.set(0, H + 0.7, (z1 + z2) / 2);
    scene.add(m);
    return m;
  });
  const frameGroups = frames.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });
  const faceGroups = faces.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });

  // --- The front desk -----------------------------------------------------
  b.box(0.7, COUNTER_H - 0.05, 3.4, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.counter);
  b.box(0.86, 0.05, 3.6, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.counterTop);
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.6);
  b.box(2.6, 0.42, 0.5, -4.2, 0.21, Z0 - 0.8, C.wood); // a bench to wait on
  block(-4.2, Z0 - 0.8, 2.7, 0.6);
  b.box(0.04, 1.3, 0.9, -W / 2 + 0.03, 1.6, 19.2, '#1d1d1f'); // the notice: horror, Korean and Hanja needed
  b.box(0.045, 1.1, 0.75, -W / 2 + 0.04, 1.6, 19.2, C.hanjiOld);
  b.box(0.05, 1.0, 1.5, W / 2 - 0.03, 1.55, 20.6, C.woodDark); // the record board: the fastest teams
  for (let i = 0; i < 3; i++) b.box(0.055, 0.22, 1.2, W / 2 - 0.04, 1.85 - i * 0.3, 20.6, C.hanjiOld);
  for (let i = 0; i < 4; i++) b.box(0.4, 0.4, 0.34, -W / 2 + 0.22, 0.25 + i * 0.42, 15.4, C.woodDark); // shoe cubbies
  block(-W / 2 + 0.25, 15.4, 0.5, 0.5);

  // --- The reading room ---------------------------------------------------
  {
    const t = at('fortuneTable');
    b.box(1.3, 0.06, 0.75, t.x, 0.36, t.z, C.red); // the low fortune table, its drawer, a cloth
    legs(t.x, t.z, 1.3, 0.75, 0.34, C.woodDark);
    b.box(0.5, 0.1, 0.5, t.x, 0.27, t.z, C.woodDark);
    b.box(0.9, 0.01, 0.5, t.x, 0.395, t.z, C.hanji);
    for (const dz of [-0.75, 0.75]) b.box(0.6, 0.08, 0.6, t.x, 0.04, t.z + dz, dz < 0 ? '#5a2e6e' : '#7a2e2e'); // her cushion, the client's
    block(t.x, t.z, 1.4, 0.85);
  }
  { // the calendar on the east wall: a month grid
    const c = at('calendar');
    b.box(0.02, 0.9, 0.62, W / 2 - 0.03, 1.55, c.z, C.hanji);
    b.box(0.022, 0.16, 0.62, W / 2 - 0.035, 1.92, c.z, C.paperRed);
    for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) b.box(0.024, 0.08, 0.06, W / 2 - 0.04, 1.75 - r * 0.13, c.z - 0.24 + k * 0.08, (k === 0 ? C.paperRed : '#8a7e66'));
  }
  { // the twelve animals in a ring on the west wall
    const c = at('zodiac');
    b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.04, 24).rotateZ(Math.PI / 2), C.woodDark, -W / 2 + 0.03, 1.6, c.z);
    b.add(new THREE.CylinderGeometry(0.54, 0.54, 0.045, 24).rotateZ(Math.PI / 2), C.hanjiOld, -W / 2 + 0.035, 1.6, c.z);
    for (let i = 0; i < 12; i++) {
      const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
      b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10).rotateZ(Math.PI / 2), i === 0 ? C.paperRed : '#6b5a40', -W / 2 + 0.04, 1.6 - Math.sin(a) * 0.42, c.z + Math.cos(a) * 0.42);
    }
  }
  { // the stick tube on a stand
    const s = at('sticks');
    legs(s.x, s.z, 0.5, 0.5, 0.5, C.woodDark);
    b.box(0.5, 0.04, 0.5, s.x, 0.52, s.z, C.wood);
    b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.32, 12), C.brass, s.x, 0.7, s.z);
    for (let i = 0; i < 6; i++) b.box(0.012, 0.18, 0.012, s.x - 0.04 + (i % 3) * 0.04, 0.92, s.z - 0.02 + Math.floor(i / 3) * 0.04, C.hanjiOld);
    block(s.x, s.z, 0.6, 0.6);
  }
  { // the wardrobe (its door opens: escape.set)
    const w = at('wardrobe');
    b.box(0.7, 1.9, 1.6, -W / 2 + 0.37, 0.95, w.z, C.woodDark);
    b.box(0.02, 1.6, 0.7, -W / 2 + 0.73, 1.0, w.z + 0.38, C.wood);
    for (const dz of [-0.06, 0.06]) b.box(0.03, 0.12, 0.03, -W / 2 + 0.75, 1.0, w.z + dz, C.brass);
    block(-W / 2 + 0.37, w.z, 0.8, 1.7);
  }
  // The shrine door's dial: three wheels of Hanja numbers.
  b.box(0.36, 0.2, 0.06, at('shrineDoor').x, 1.2, L.walls[1] + 0.1, C.frame);
  for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 10).rotateZ(Math.PI / 2), C.brass, at('shrineDoor').x - 0.1 + i * 0.1, 1.2, L.walls[1] + 0.14);
  // Spare cushions, the rice tray, the coins, the TV, the phone, a lamp, the shoe shelf, the kettle.
  for (let k = 0; k < 4; k++) b.box(0.6, 0.08, 0.6, at('cushions').x, 0.04 + k * 0.085, at('cushions').z, ['#7a2e2e', '#2f5d8a', '#5a2e6e', '#4b6b4a'][k], { ry: k * 0.2 });
  block(at('cushions').x, at('cushions').z, 0.7, 0.7);
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 18), C.wood, at('riceTray').x, 0.025, at('riceTray').z);
  b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.02, 18), '#f3efe6', at('riceTray').x, 0.06, at('riceTray').z);
  b.box(0.36, 0.36, 0.36, at('coins').x, 0.18, at('coins').z, C.woodDark);
  for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 12), C.brass, at('coins').x - 0.08 + i * 0.08, 0.37, at('coins').z);
  block(at('coins').x, at('coins').z, 0.4, 0.4);
  b.box(0.5, 0.5, 1.2, W / 2 - 0.3, 0.25, at('tv').z, C.woodDark);
  b.box(0.5, 0.45, 0.6, W / 2 - 0.35, 0.74, at('tv').z, '#4a4036');
  b.box(0.02, 0.32, 0.42, W / 2 - 0.61, 0.74, at('tv').z, '#1a1d1c', { basic: true });
  block(W / 2 - 0.3, at('tv').z, 0.6, 1.3);
  legs(W / 2 - 0.3, at('phone').z, 0.45, 0.45, 0.6, C.woodDark);
  b.box(0.45, 0.04, 0.45, W / 2 - 0.3, 0.62, at('phone').z, C.wood);
  b.box(0.2, 0.08, 0.22, W / 2 - 0.3, 0.68, at('phone').z, '#2a2a2a');
  block(W / 2 - 0.3, at('phone').z, 0.5, 0.5);
  b.box(0.04, 1.4, 0.04, at('lamp').x, 0.7, at('lamp').z, C.woodDark);
  b.add(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 10, 1, true), C.hanji, at('lamp').x, 1.5, at('lamp').z, { basic: true });
  block(at('lamp').x, at('lamp').z, 0.4, 0.4);
  b.box(1.0, 0.8, 0.36, at('shoeShelf').x, 0.4, at('shoeShelf').z, C.wood);
  for (let k = 0; k < 3; k++) b.box(0.24, 0.1, 0.3, at('shoeShelf').x - 0.3 + k * 0.3, 0.45, at('shoeShelf').z, ['#2a2a2a', '#7a5a3a', '#e0d9c8'][k]);
  block(at('shoeShelf').x, at('shoeShelf').z, 1.1, 0.45);
  b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 16), C.woodDark, at('kettle').x, 0.02, at('kettle').z);
  b.add(new THREE.CylinderGeometry(0.1, 0.12, 0.26, 12), '#b8b2a6', at('kettle').x, 0.17, at('kettle').z);

  // --- The shrine ---------------------------------------------------------
  { // the altar against the east wall: tiers, the cloth, the offerings
    const a = at('altar');
    for (let k = 0; k < 3; k++) b.box(1.0 - k * 0.2, 0.32, 4.4, W / 2 - 0.55 + k * 0.1, 0.16 + k * 0.32, a.z - 0.4, k ? C.wood : C.red);
    b.box(0.02, 0.6, 4.2, W / 2 - 0.04, 2.0, a.z - 0.4, C.paperRed); // a red cloth above
    block(W / 2 - 0.55, a.z - 0.4, 1.1, 4.5);
  }
  { // the painting of the five generals: five figures in their colours
    const g = at('generals');
    b.box(0.03, 1.2, 1.9, W / 2 - 0.03, 1.9, g.z, C.woodDark);
    b.box(0.035, 1.05, 1.75, W / 2 - 0.04, 1.9, g.z, C.hanjiOld);
    FIVE.forEach((f, i) => b.box(0.04, 0.6, 0.24, W / 2 - 0.05, 1.85, g.z - 0.68 + i * 0.34, FLAG_HEX[f.color]));
  }
  { // the bronze mirror (명두) on its stand at the altar's end
    const m = at('mirror');
    b.box(0.3, 0.9, 0.3, m.x, 0.45, m.z, C.woodDark);
    b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20).rotateZ(Math.PI / 2), '#8a6a2e', m.x - 0.1, 1.15, m.z);
    block(m.x, m.z, 0.4, 0.4);
  }
  { // the compass on a low stand
    const c = at('compass');
    b.box(0.5, 0.3, 0.5, c.x, 0.15, c.z, C.woodDark);
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), '#c9a35a', c.x, 0.33, c.z);
    b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.055, 20), '#2b2b2b', c.x, 0.335, c.z);
    block(c.x, c.z, 0.55, 0.55);
  }
  { // the book of fortunes, open on a low reading stand
    const k = at('book');
    b.box(0.5, 0.36, 0.4, k.x, 0.18, k.z, C.woodDark);
    for (const dx of [-0.11, 0.11]) b.box(0.21, 0.02, 0.3, k.x + dx, 0.38, k.z, C.hanjiOld, { rz: dx < 0 ? 0.12 : -0.12 });
    block(k.x, k.z, 0.55, 0.45);
  }
  // The flag holes in the floor, a jar the flags stand in until planted.
  for (const [x, z] of SLOT_AT) { b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), C.brass, x, 0.01, z); b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 14), '#2a1f17', x, 0.015, z); }
  // Faint lines on the floor join the four holes to the middle one: the five places read as one cross.
  b.box(0.03, 0.004, 5.4, SLOT_MID[0], 0.004, SLOT_MID[1], C.floor2); b.box(5.2, 0.004, 0.03, SLOT_MID[0], 0.004, SLOT_MID[1], C.floor2);
  b.add(new THREE.CylinderGeometry(0.2, 0.16, 0.5, 12), C.jar, at('flags').x, 0.25, at('flags').z);
  block(at('flags').x, at('flags').z, 0.45, 0.45);
  { // the bell on its stand
    const s = at('bell');
    b.box(0.08, 1.1, 0.08, s.x, 0.55, s.z, C.woodDark);
    b.box(0.5, 0.05, 0.05, s.x, 1.1, s.z, C.woodDark);
    for (let i = 0; i < 3; i++) b.add(new THREE.SphereGeometry(0.05, 8, 6), C.brass, s.x - 0.15 + i * 0.15, 1.0, s.z);
    block(s.x, s.z, 0.3, 0.3);
  }
  { // the chest (반닫이): a front that drops open
    const c = at('chest');
    b.box(0.6, 0.75, 1.3, -W / 2 + 0.32, 0.375, c.z, C.woodDark);
    b.box(0.02, 0.32, 1.1, -W / 2 + 0.63, 0.52, c.z, C.wood);
    b.box(0.03, 0.12, 0.18, -W / 2 + 0.64, 0.52, c.z, C.brass);
    block(-W / 2 + 0.32, c.z, 0.7, 1.4);
  }
  // What may move in the dark is drawn apart, each with its own stand (thingModel below).
  for (const id of ['incense', 'fruit', 'riceCakes', 'radio', 'bowl', 'gong', 'drum', 'janggu', 'candleBox', 'hanji']) { const p = at(id); block(p.x, p.z, 0.55, 0.5); }
  b.box(0.04, 0.9, 0.7, -W / 2 + 0.03, 1.5, at('knives').z, C.woodDark); // a rack on the wall

  // --- The inner house ----------------------------------------------------
  b.box(W, 0.18, 0.9, 0, 0.09, -8.9, C.wood); // the step up onto the wooden floor
  b.box(0.7, 1.7, 1.6, at('diary').x - 0.4, 0.85, at('diary').z, C.woodDark); // her mirror stand and drawers
  b.box(0.04, 0.6, 0.5, at('diary').x - 0.04, 1.3, at('diary').z, '#9fb2b8', { basic: true });
  block(at('diary').x - 0.4, at('diary').z, 0.8, 1.7);
  b.box(0.8, 0.3, 0.5, at('tablet').x, 0.15, at('tablet').z, C.woodDark); // the little table with the empty tablet
  b.box(0.14, 0.36, 0.05, at('tablet').x, 0.48, at('tablet').z, C.hanji);
  block(at('tablet').x, at('tablet').z, 0.9, 0.6);
  b.box(0.6, 1.8, 2.0, W / 2 - 0.32, 0.9, at('jagae').z, '#1c1714'); // the mother-of-pearl wardrobe
  for (let i = 0; i < 9; i++) b.box(0.02, 0.1, 0.1, W / 2 - 0.63, 0.5 + (i % 3) * 0.5, at('jagae').z - 0.6 + Math.floor(i / 3) * 0.6, '#cfe6e2', { basic: true });
  block(W / 2 - 0.32, at('jagae').z, 0.7, 2.1);
  b.box(0.04, 0.04, 1.4, W / 2 - 0.15, 2.0, at('hanbok').z, C.woodDark); // a hanbok on its rack
  b.box(0.06, 0.9, 0.7, W / 2 - 0.18, 1.5, at('hanbok').z, '#d9a3b0');
  b.box(0.065, 0.3, 0.72, W / 2 - 0.185, 1.75, at('hanbok').z, '#f2e6cf');
  b.box(0.5, 0.18, 0.4, at('sewing').x, 0.09, at('sewing').z, C.red);
  for (let k = 0; k < 3; k++) b.box(1.2, 0.1, 0.8, at('bedding').x + 0.2, 0.05 + k * 0.1, at('bedding').z, ['#d9cfb4', '#a8322a', '#2f5d8a'][k]);
  block(at('bedding').x + 0.2, at('bedding').z, 1.3, 0.9);
  // The edge between room and yard, the jars, the gate with its rope.
  b.box(W, 0.12, 0.3, 0, 0.06, YARD, C.wood);
  for (const [dx, dz, r] of [[0, 0, 0.32], [0.7, 0.2, 0.26], [-0.6, 0.3, 0.22], [0.2, -0.6, 0.28]]) {
    b.add(new THREE.SphereGeometry(r, 12, 10), C.jar, at('jars').x + dx, r * 0.9, at('jars').z + dz, { sy: 1.15 });
  }
  block(at('jars').x, at('jars').z, 1.6, 1.4);
  b.box(1.6, 2.3, 0.1, at('gate').x, 1.15, -Z0 + 0.06, C.woodDark);
  b.box(1.9, 0.14, 0.18, at('gate').x, 2.35, -Z0 + 0.08, C.frame);
  b.box(1.8, 0.03, 0.03, at('gate').x, 2.1, -Z0 + 0.14, '#c9b98a'); // the straw rope over it
  b.add(new THREE.TorusGeometry(L.circle.r, 0.04, 6, 40).rotateX(-Math.PI / 2), '#f3ead6', L.circle.x, 0.02, L.circle.z, { basic: true }); // the circle, chalk-white
  // --- Dressing: more things in every room, to look at, not to solve (Yozi
  // 2026-12-11: "the detail is a little less"). Only colours already in the
  // room, so no new draw calls; against the walls or low, so the way stays clear.
  const FIVE_C = FIVE.map((f) => FLAG_HEX[f.color]);
  // The lobby: an umbrella stand, framed old photos, a stack of newspapers by the bench.
  cylAt(0.16, 0.5, -5.55, 0.25, 14.2, C.woodDark);
  for (const [dx, h] of [[-0.06, 0.8], [0.05, 0.75], [0, 0.85]]) b.box(0.03, h, 0.03, -5.55 + dx, h / 2, 14.2 + dx, C.frame, { rz: dx * 2 });
  for (const [z, w] of [[16.2, 0.5], [17.0, 0.36], [17.7, 0.44]]) { b.box(0.04, w * 0.8, w, -W / 2 + 0.03, 1.75, z, C.frame); b.box(0.045, w * 0.8 - 0.08, w - 0.08, -W / 2 + 0.04, 1.75, z, C.hanjiOld); }
  for (let i = 0; i < 6; i++) b.box(0.42, 0.03, 0.3, -2.6, 0.015 + i * 0.03, 21.4, i % 2 ? C.hanji : C.hanjiOld, { ry: i * 0.07 });
  // The reading room: an eight-panel folding screen on the west wall; a wall shelf of jars and
  // a paper fan on the east wall; floor cushions round the reading table; a brazier.
  for (let i = 0; i < 8; i++) {
    const z = 8.0 + i * 0.26, x = -W / 2 + 0.12 + (i % 2) * 0.08;
    b.box(0.03, 1.5, 0.25, x, 0.8, z, C.frame, { ry: (i % 2 ? 0.3 : -0.3) });
    b.box(0.035, 1.3, 0.21, x + 0.01, 0.82, z, i % 2 ? C.hanji : C.hanjiOld, { ry: (i % 2 ? 0.3 : -0.3) });
    b.box(0.036, 0.06, 0.06, x + 0.02, 1.1 - (i % 3) * 0.2, z, i % 3 ? C.red : C.woodDark); // (plum blossom, painted)
  }
  b.box(0.3, 0.04, 1.4, W / 2 - 0.15, 1.75, 9.0, C.wood);
  for (let i = 0; i < 5; i++) cylAt(0.08 + (i % 2) * 0.03, 0.18 + (i % 3) * 0.05, W / 2 - 0.15, 1.77 + (0.18 + (i % 3) * 0.05) / 2, 8.45 + i * 0.28, i % 2 ? C.jar : C.stone);
  for (let i = 0; i < 9; i++) b.box(0.02, 0.5, 0.06, W / 2 - 0.04, 2.35, 9.0 + (i - 4) * 0.055, i % 2 ? C.hanji : C.paperRed, { rx: (i - 4) * 0.18 });
  for (const [dx, dz] of [[-1.15, 0], [1.15, 0], [0, 0.95]]) b.box(0.62, 0.08, 0.62, dx, 0.04, 8.6 + dz, C.red);
  cylAt(0.28, 0.3, -1.2, 0.15, 5.6, C.brass); cylAt(0.22, 0.04, -1.2, 0.31, 5.6, C.jar); block(-1.2, 5.6, 0.6, 0.6);
  // The shrine: paper flowers either side of the altar; five-colour cloth strips on the west
  // wall; brass bowls on a low shelf against the back wall; a straw mat by the door.
  for (const dz of [-1.05, 1.05]) {
    cylAt(0.12, 0.35, 4.9, 1.1, -2.4 + dz, C.brass);
    for (let i = 0; i < 7; i++) b.box(0.14, 0.14, 0.14, 4.9 + Math.cos(i * 0.9) * 0.12, 1.45 + (i % 3) * 0.12, -2.4 + dz + Math.sin(i * 0.9) * 0.12, FIVE_C[i % 5], { ry: i });
  }
  FIVE_C.forEach((c, i) => b.box(0.02, 1.7, 0.16, -W / 2 + 0.05, 1.75, -2.4 - i * 0.2, c));
  b.box(0.04, 0.05, 1.2, -W / 2 + 0.06, 2.62, -2.8, C.woodDark);
  b.box(1.4, 0.3, 0.3, -3.6, 0.15, L.walls[2] + 0.2, C.woodDark); block(-3.6, L.walls[2] + 0.2, 1.4, 0.3);
  for (let i = 0; i < 4; i++) cylAt(0.1, 0.08, -4.1 + i * 0.33, 0.34, L.walls[2] + 0.2, C.brass);
  b.box(1.0, 0.02, 0.7, 2.2, 0.01, L.walls[1] - 0.8, C.charm);
  // The inner house: a wall clock stopped at the hour, a child's drawing pinned on the east
  // wall, a low tea table with two cups (one very small), floor cushions.
  cylAt(0.22, 0.05, -W / 2 + 0.04, 2.1, -11.0, C.woodDark, 'x'); cylAt(0.18, 0.06, -W / 2 + 0.05, 2.1, -11.0, C.hanji, 'x');
  b.box(0.07, 0.14, 0.015, -W / 2 + 0.09, 2.15, -11.0, C.frame); b.box(0.07, 0.015, 0.1, -W / 2 + 0.09, 2.1, -10.96, C.frame);
  b.box(0.02, 0.4, 0.55, W / 2 - 0.03, 1.4, -10.4, C.hanji); b.box(0.025, 0.12, 0.12, W / 2 - 0.04, 1.45, -10.5, C.paperRed); b.box(0.025, 0.2, 0.04, W / 2 - 0.04, 1.32, -10.25, C.woodDark);
  b.box(0.8, 0.05, 0.55, -4.2, 0.32, -10.4, C.wood); for (const sx of [-1, 1]) b.box(0.05, 0.3, 0.45, -4.2 + sx * 0.35, 0.15, -10.4, C.woodDark); block(-4.2, -10.4, 0.8, 0.55);
  cylAt(0.05, 0.07, -4.35, 0.38, -10.4, C.candle); cylAt(0.03, 0.045, -4.0, 0.37, -10.4, C.candle);
  for (const dz of [-0.75, 0.75]) b.box(0.5, 0.07, 0.5, -4.2, 0.035, -10.4 + dz, C.red);
  // The yard: a bare persimmon tree in the corner, a straw broom by the gate.
  cylAt(0.12, 2.2, 5.0, 1.1, -18.8, C.woodDark); block(5.0, -18.8, 0.4, 0.4);
  for (const [a, h, l] of [[0.6, 1.6, 0.9], [2.4, 1.9, 0.8], [4.1, 2.1, 0.7], [5.4, 1.4, 0.6]]) b.box(0.05, l, 0.05, 5.0 + Math.cos(a) * l * 0.35, h + 0.3, -18.8 + Math.sin(a) * l * 0.35, C.woodDark, { rz: Math.cos(a) * 0.7, rx: Math.sin(a) * 0.7 });
  for (const [dx, dz] of [[0.3, 0.1], [-0.25, 0.2], [0.1, -0.3]]) b.add(new THREE.SphereGeometry(0.07, 8, 6), C.paperRed, 5.0 + dx, 2.0 + dz, -18.8 + dz);
  b.box(0.04, 1.1, 0.04, 2.2, 0.6, -21.7, C.wood, { rz: 0.2 }); b.box(0.26, 0.35, 0.08, 2.08, 0.15, -21.7, C.charm, { rz: 0.2 });

  b.flush(scene);

  // Signs: the desk's, and a plate over the door in.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTexture([
    ['청월당 · 신당의 밤', 92, '900 96px serif', '#e9c75a'],
    ['ESCAPE ROOM · NIGHT AT THE SHRINE', 200, '700 46px system-ui, sans-serif', '#f4f1ea'],
  ], '#2a1712') }));
  sign.position.set(W / 2 - 0.04, 2.6, L.desk.z);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.36), new THREE.MeshBasicMaterial({ map: signTexture([['🔥5 · 한국어·漢字', 64, '900 64px system-ui, sans-serif', '#e9c75a']], '#2a1712', 512, 128) }));
  plate.position.set(0, DOOR_H + 0.42, L.walls[0] + 0.08);
  frameGroups[0].add(plate);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- What moves -----------------------------------------------------------
  const state = { open: [false, false, false], wardrobe: false, chest: false, drawer: false, dark: false, flags: {}, lit: 0, moved: false, shoeStep: 0, out: false, burnt: false };
  const doorMat = new THREE.MeshLambertMaterial({ color: C.door });
  const doors = L.walls.map((z, i) => {
    const hinge = new THREE.Group();
    hinge.position.set(-DOOR_W / 2, 0, z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.06), doorMat);
    leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0);
    // Lattice and paper, like a hanok door.
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W - 0.24, DOOR_H - 0.5), new THREE.MeshBasicMaterial({ color: '#e8dcc0' }));
    paper.position.set(DOOR_W / 2, DOOR_H / 2 + 0.1, 0.035);
    hinge.add(leaf, paper);
    scene.add(hinge);
    block(0, z, DOOR_W, 0.3, () => state.open[i]);
    return { hinge, a: 0 };
  });
  const gateLeaf = new THREE.Group();
  gateLeaf.position.set(at('gate').x - 0.8, 0, -Z0 + 0.12);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 0.06), new THREE.MeshLambertMaterial({ color: '#3d2a1c' }));
  gl.position.set(0.8, 1.1, 0);
  gateLeaf.add(gl);
  scene.add(gateLeaf);
  let gateA = 0;
  // The candles on the altar: five, in the five colours, each with a flame.
  const flames = FIVE.map((f, i) => {
    const z = at('altar').z - 1.6 + i * 0.6, x = W / 2 - 0.45;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), new THREE.MeshLambertMaterial({ color: FLAG_HEX[f.color] }));
    c.position.set(x, 1.11, z);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 8), new THREE.MeshBasicMaterial({ color: C.flame }));
    fl.position.set(x, 1.32, z);
    fl.visible = false;
    scene.add(c, fl);
    return fl;
  });
  // The flags, planted (one stick and a cloth each), hidden until put in.
  const flagMeshes = FIVE.map((f) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), new THREE.MeshLambertMaterial({ color: C.woodDark }));
    pole.position.y = 0.8;
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshLambertMaterial({ color: FLAG_HEX[f.color], side: THREE.DoubleSide }));
    cloth.position.set(0.31, 1.35, 0);
    g.add(pole, cloth);
    g.visible = false;
    scene.add(g);
    return g;
  });
  // What may move in the dark: each a thing you can name at a glance, with its own stand,
  // one mesh each (vertex colours), and where it goes when moved.
  const things = Object.fromEntries(MOVE_PROPS.map((id) => {
    const p = at(id), g = new THREE.Group();
    g.add(thingModel(id));
    g.position.set(p.x, 0, p.z);
    scene.add(g);
    return [id, { g, home: [p.x, p.z], a: 0, turn: (MOVE_PROPS.indexOf(id) % 2 ? 1 : -1) * 0.9 }];
  }));
  let movedIds = [];
  // The child's shoes: small white rubber shoes that come closer to the door (state.shoeStep).
  const childShoes = new THREE.Group();
  { const s = thingModel('shoes:#f1efe8:0.75'); s.position.y = 0.18; childShoes.add(s); }
  scene.add(childShoes);
  // The grown-ups' shoes on the step: four pairs at the other spots.
  let shoeSpot = null;
  const shoes = new THREE.Group();
  scene.add(shoes);
  const placeShoes = (spot) => {
    if (spot === shoeSpot) return;
    shoeSpot = spot;
    shoes.clear();
    const free = SHOE_SPOTS.filter((s) => s !== spot).slice(0, 4);
    free.forEach((id, k) => {
      const p = at(id);
      const s = thingModel('shoes:' + ['#2a2a2a', '#7a5a3a', '#e0d9c8', '#3a3f55'][k] + ':1.2');
      s.position.set(p.x, 0.18, p.z);
      shoes.add(s);
    });
  };
  // The smoke of the paper burning at the end.
  const burn = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.2, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb35a', transparent: true, opacity: 0.55, depthWrite: false }));
  burn.position.set(L.circle.x, 0.6, L.circle.z);
  burn.visible = false;
  scene.add(burn);
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), doorMat);
  shut.position.set(0, DOOR_H / 2, L.walls[0] - 0.07);
  shut.rotation.y = Math.PI;
  shut.visible = false;
  scene.add(shut);

  let mineZone = 0, flicker = 0;
  const zoneOf = (z) => (z > L.walls[0] ? 0 : z > L.walls[1] ? 1 : z > L.walls[2] ? 2 : 3);
  function tick(dt, pos) {
    if (pos) {
      const mine = zoneOf(pos.z);
      mineZone = mine;
      // The walls of the rooms next door too: through an open door the next room has its far wall (Yozi 2026-12-11, in the Hongdae room).
      faceGroups.forEach((g, i) => { g.visible = Math.abs(i - mine) <= 1; });
      frameGroups.forEach((g, i) => { g.visible = mine <= i + 1; });
      lids.forEach((m, i) => { m.visible = i > mine; });
      shut.visible = mine === 1 && !state.open[0];
      doors.forEach((d, i) => { d.hinge.visible = mine <= i; });
    }
    const k = Math.min(1, dt * 4);
    doors.forEach((d, i) => {
      d.a += ((state.open[i] ? 1 : 0) - d.a) * k;
      d.hinge.rotation.y = d.a * 1.75;
    });
    gateA += ((state.out ? 1 : 0) - gateA) * k;
    gateLeaf.rotation.y = -gateA * 1.6;
    // The dark: every light but the yard's falls nearly to nothing; candles flicker.
    flicker += dt * 9;
    lamps.forEach((l, i) => {
      const want = state.dark && i > 0 ? 0.05 : l.userData.base * (i > 0 ? 0.9 + Math.sin(flicker + i * 2.1) * 0.08 : 1);
      l.intensity += (want - l.intensity) * Math.min(1, dt * (state.dark ? 12 : 3));
    });
    hemi.intensity += ((state.dark ? 0.08 : 1.0) - hemi.intensity) * Math.min(1, dt * 6);
    amb.intensity += ((state.dark ? 0.03 : 0.35) - amb.intensity) * Math.min(1, dt * 6);
    flames.forEach((f, i) => { f.visible = i < state.lit; f.scale.y = 1 + Math.sin(flicker * 1.7 + i) * 0.2; });
    FIVE.forEach((_, i) => {
      const slot = state.flags?.[i];
      const g = flagMeshes[i];
      g.visible = slot != null;
      if (slot != null) g.position.set(SLOT_AT[slot][0], 0, SLOT_AT[slot][1]);
    });
    for (const [id, t] of Object.entries(things)) {
      const want = state.moved && movedIds.includes(id) ? 1 : 0;
      t.a += (want - t.a) * Math.min(1, dt * 20); // (it moves while the room is dark: fast)
      t.g.position.set(t.home[0] + t.a * 0.55 * Math.sign(t.turn), 0, t.home[1] + t.a * 0.45);
      t.g.rotation.y = t.a * t.turn;
    }
    const step = Math.min(6, state.shoeStep || 0);
    const p0 = shoeSpot ? at(shoeSpot) : at(SHOE_SPOTS[0]);
    childShoes.position.set(p0.x * (1 - step / 6), 0, p0.z + (step / 6) * 0.8);
    burn.visible = !!state.burnt;
    if (burn.visible) burn.scale.y = 1 + Math.sin(flicker * 2) * 0.15;
  }
  lids.forEach((m, i) => { m.visible = i > 0; });
  tick(1, null);

  const visitors = [{ x: -4.8, z: 20.2, ry: Math.PI / 2 }, { x: -3.6, z: 20.4, ry: Math.PI / 2 - 0.4 }];
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => Math.abs(x) > W / 2 - 0.3 || z < zones[mineZone][0] + 0.3 || z > zones[mineZone][1] - 0.3,
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors },
    tick,
    // The game's state, shown: the three doors, the wardrobe, the chest, the
    // dark, the flags planted, how many candles are lit, what has moved, the
    // child's shoes, the gate.
    escape: {
      layout: L,
      set(next) {
        if (next.movedIds) movedIds = next.movedIds;
        if (next.shoeSpot) placeShoes(next.shoeSpot);
        Object.assign(state, next);
      },
    },
  };
}

// --- The things that may move: one merged mesh each, coloured per vertex -------------
const THING_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
function thingModel(id) {
  const parts = [];
  const col = new THREE.Color();
  const add = (geo, color, x, y, z, { rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) => {
    const g = (geo.index ? geo.toNonIndexed() : geo);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    col.set(color);
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.set([col.r, col.g, col.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    parts.push(g);
  };
  const box = (w, h, d, x, y, z, c, o) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, o);
  const cyl = (r, h, x, y, z, c, { r2 = r, seg = 14, ...o } = {}) => add(new THREE.CylinderGeometry(r, r2, h, seg), c, x, y, z, o);
  const ball = (r, x, y, z, c) => add(new THREE.SphereGeometry(r, 10, 8), c, x, y, z);
  // A low table (soban): top at y = 0.44.
  const soban = (w = 0.5, d = 0.42) => {
    box(w, 0.04, d, 0, 0.42, 0, C.wood);
    box(w - 0.04, 0.05, d - 0.04, 0, 0.375, 0, C.woodDark);
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) box(0.05, 0.36, 0.05, dx * (w / 2 - 0.06), 0.18, dz * (d / 2 - 0.06), C.woodDark);
  };
  const T = 0.44; // (the table top)
  switch (id) {
    case 'incense': // a brass censer, three sticks smoking
      soban();
      cyl(0.13, 0.03, 0, T + 0.015, 0, C.woodDark);
      cyl(0.1, 0.1, 0, T + 0.08, 0, C.brass, { r2: 0.08 });
      for (const a of [0, 2.1, 4.2]) box(0.025, 0.04, 0.025, Math.cos(a) * 0.075, T + 0.03, Math.sin(a) * 0.075, C.brass);
      cyl(0.09, 0.012, 0, T + 0.13, 0, '#8a8278');
      for (const [dx, h, rz] of [[-0.03, 0.26, 0.08], [0, 0.3, 0], [0.03, 0.24, -0.08]]) {
        cyl(0.005, h, dx, T + 0.13 + h / 2, 0, '#7a2e2e', { seg: 5, rz });
        ball(0.01, dx - Math.sin(rz) * h, T + 0.13 + h, 0, '#ff9a4a');
      }
      break;
    case 'fruit': // apples and a pear piled on a raised offering dish
      soban();
      cyl(0.05, 0.12, 0, T + 0.06, 0, C.woodDark, { r2: 0.07 });
      cyl(0.17, 0.03, 0, T + 0.135, 0, C.woodDark, { r2: 0.13 });
      for (const [x, z, c] of [[-0.07, -0.05, '#c0392b'], [0.07, -0.05, '#b8322a'], [0, 0.07, '#c0392b']]) { ball(0.065, x, T + 0.2, z, c); cyl(0.006, 0.03, x, T + 0.27, z, '#4e351f', { seg: 5 }); }
      ball(0.06, 0, T + 0.3, 0, '#e3c35a'); ball(0.045, 0, T + 0.36, 0, '#e3c35a');
      break;
    case 'riceCakes': // a tower of layered rice cake on a dish
      soban();
      cyl(0.17, 0.03, 0, T + 0.015, 0, '#b8b2a6');
      ['#f3ead6', '#e8a3a8', '#f3ead6', '#8fb07a', '#f3ead6', '#e8a3a8'].forEach((c, i) => box(0.2 - i * 0.012, 0.045, 0.2 - i * 0.012, 0, T + 0.055 + i * 0.047, 0, c, { ry: i * 0.12 }));
      break;
    case 'gong': // the gong in its wooden frame, a padded mallet
      box(0.6, 0.06, 0.3, 0, 0.03, 0, C.woodDark);
      for (const dx of [-0.26, 0.26]) box(0.05, 0.8, 0.05, dx, 0.43, 0, C.woodDark);
      box(0.62, 0.06, 0.06, 0, 0.84, 0, C.woodDark);
      for (const dx of [-0.1, 0.1]) box(0.01, 0.12, 0.01, dx, 0.74, 0, '#c9b98a');
      cyl(0.22, 0.04, 0, 0.47, 0, C.brass, { rx: Math.PI / 2, seg: 22 });
      cyl(0.06, 0.06, 0, 0.47, 0.02, '#a07e30', { rx: Math.PI / 2 });
      cyl(0.012, 0.32, 0.18, 0.1, 0.12, C.wood, { rz: 1.2, seg: 6 });
      ball(0.045, 0.32, 0.16, 0.12, '#a8322a');
      break;
    case 'knives': // the two ritual blades, white paper strips at the hilts, on a low rest
      box(0.5, 0.12, 0.2, 0, 0.06, 0, C.woodDark);
      for (const dz of [-0.05, 0.05]) {
        box(0.32, 0.006, 0.04, 0.05, 0.13, dz, '#cfd3d6');
        box(0.1, 0.025, 0.03, -0.16, 0.135, dz, C.woodDark);
        for (let i = 0; i < 4; i++) box(0.012, 0.004, 0.16, -0.22 - i * 0.012, 0.125, dz + (i - 1.5) * 0.01, C.hanji, { ry: (i - 1.5) * 0.25 });
      }
      break;
    case 'drum': // a barrel drum lying in its stand
      for (const dx of [-0.16, 0.16]) { box(0.04, 0.3, 0.04, dx, 0.15, -0.12, C.woodDark, { rx: 0.25 }); box(0.04, 0.3, 0.04, dx, 0.15, 0.12, C.woodDark, { rx: -0.25 }); }
      cyl(0.22, 0.34, 0, 0.42, 0, '#a8322a', { rz: Math.PI / 2, r2: 0.22, seg: 18 });
      cyl(0.235, 0.05, 0, 0.42, 0, '#7a2e2e', { rz: Math.PI / 2, seg: 18 });
      for (const dx of [-0.175, 0.175]) cyl(0.215, 0.012, dx, 0.42, 0, C.hanjiOld, { rz: Math.PI / 2, seg: 18 });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; ball(0.012, -0.17, 0.42 + Math.sin(a) * 0.2, Math.cos(a) * 0.2, C.brass); }
      break;
    case 'janggu': // the hourglass drum on its cushion, the cords across
      box(0.6, 0.06, 0.32, 0, 0.03, 0, '#7a2e2e');
      cyl(0.17, 0.2, -0.16, 0.24, 0, '#8a3b32', { rz: Math.PI / 2, r2: 0.05 });
      cyl(0.05, 0.12, 0, 0.24, 0, '#8a3b32', { rz: Math.PI / 2 });
      cyl(0.05, 0.2, 0.16, 0.24, 0, '#8a3b32', { rz: Math.PI / 2, r2: 0.15 });
      cyl(0.2, 0.02, -0.27, 0.24, 0, C.hanjiOld, { rz: Math.PI / 2, seg: 18 });
      cyl(0.18, 0.02, 0.25, 0.24, 0, C.hanjiOld, { rz: Math.PI / 2, seg: 18 });
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; box(0.5, 0.006, 0.006, 0, 0.24 + Math.sin(a) * 0.1, Math.cos(a) * 0.1, '#c0392b', { ry: 0, rz: 0 }); }
      break;
    case 'hanji': // a stack of hanji and two rolls on a low table
      soban(0.56, 0.44);
      for (let i = 0; i < 6; i++) box(0.34, 0.012, 0.26, -0.06, T + 0.008 + i * 0.013, 0, i % 2 ? C.hanji : C.hanjiOld, { ry: (i % 3 - 1) * 0.04 });
      for (const [z, c] of [[-0.12, C.hanji], [0.12, '#e9c75a']]) cyl(0.035, 0.42, 0.16, T + 0.035, z, c, { rx: Math.PI / 2, seg: 10 });
      break;
    case 'radio': // an old valve radio: cloth speaker, dial, two knobs
      soban();
      box(0.4, 0.26, 0.2, 0, T + 0.13, 0, '#5a3a22');
      box(0.38, 0.03, 0.19, 0, T + 0.27, 0, '#3a2a1e');
      box(0.2, 0.17, 0.01, -0.07, T + 0.14, 0.101, '#c9b98a');
      for (let i = 0; i < 4; i++) box(0.2, 0.006, 0.012, -0.07, T + 0.08 + i * 0.04, 0.106, '#5a3a22');
      box(0.1, 0.05, 0.01, 0.12, T + 0.19, 0.101, '#efe6cf');
      box(0.004, 0.045, 0.012, 0.13, T + 0.19, 0.106, '#a8322a');
      for (const dx of [0.09, 0.15]) cyl(0.02, 0.03, dx, T + 0.08, 0.11, '#2a1f17', { rx: Math.PI / 2, seg: 10 });
      break;
    case 'candleBox': // a wooden box, lid open, white candles inside
      box(0.42, 0.16, 0.26, 0, 0.08, 0, C.wood);
      box(0.38, 0.02, 0.22, 0, 0.15, 0, '#3a2a1e');
      box(0.42, 0.02, 0.26, 0, 0.26, -0.15, C.wood, { rx: -1.2 });
      for (let i = 0; i < 5; i++) cyl(0.022, 0.34, 0, 0.18, -0.08 + i * 0.04, C.candle, { rz: Math.PI / 2, seg: 8 });
      box(0.04, 0.03, 0.02, 0, 0.12, 0.135, C.brass);
      break;
    case 'bowl': // a brass bowl of clear water on a white cloth
      soban();
      box(0.36, 0.006, 0.36, 0, T + 0.003, 0, C.hanji, { ry: 0.78 });
      cyl(0.13, 0.11, 0, T + 0.06, 0, C.brass, { r2: 0.08, seg: 18 });
      cyl(0.124, 0.006, 0, T + 0.113, 0, '#7fa6bd', { seg: 18 });
      break;
    case 'mat': // a straw mat, rolled up and tied
      cyl(0.11, 0.9, 0, 0.11, 0, '#c2a46a', { rz: Math.PI / 2, seg: 14 });
      cyl(0.115, 0.004, 0, 0.11, 0, '#a88a5a', { rz: Math.PI / 2, seg: 14 });
      for (const dx of [-0.3, 0.3]) cyl(0.116, 0.03, dx, 0.11, 0, '#7a2e2e', { rz: Math.PI / 2, seg: 14 });
      cyl(0.05, 0.005, 0.452, 0.11, 0, '#8a6a3a', { rz: Math.PI / 2, seg: 10 });
      break;
    default: {
      // shoes:<colour>:<size>: a pair of rubber shoes (gomusin), the toes turned up.
      const [kind, color, size] = id.split(':');
      if (kind !== 'shoes') { box(0.3, 0.3, 0.3, 0, 0.15, 0, C.wood); break; }
      const k = Number(size) || 1, dark = new THREE.Color(color).multiplyScalar(0.75).getStyle();
      for (const dx of [-0.07 * k, 0.07 * k]) {
        // A boat-shaped body, the opening dark at the back, the toe a little point turned up.
        add(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), color, dx, 0.008, 0, { sx: 0.045 * k, sy: 0.055 * k, sz: 0.12 * k });
        add(new THREE.CylinderGeometry(1, 1, 0.012, 16), dark, dx, 0.006, 0, { sx: 0.047 * k, sz: 0.122 * k });
        add(new THREE.CylinderGeometry(1, 1, 0.01, 14), '#2a1f17', dx, 0.008 + 0.054 * k, -0.02 * k, { sx: 0.03 * k, sz: 0.055 * k });
        add(new THREE.ConeGeometry(0.014 * k, 0.05 * k, 8), color, dx, 0.045 * k, 0.12 * k, { rx: 1.0 });
      }
    }
  }
  const m = new THREE.Mesh(mergeGeometries(parts), THING_MAT);
  return m;
}
