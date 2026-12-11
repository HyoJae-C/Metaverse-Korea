// The Hongdae escape room (홍대 방탈출 「마지막 공연」): CLUB dB, a made-up
// underground live club on its closing night. From the street door: the
// club's bar and ticket desk, then three rooms in a row, each behind a door:
//   the green room   a bulb mirror with polaroids, the tour posters, the
//                    band's lockers, a sofa, the walkman and the warm-up keys
//   backstage        the amp, the patch bay and the mixer, a wall of records,
//                    the light console, cases with coloured tape
//   the stage        the drums, the keyboard, the mic and the guitar, six
//                    floor monitors, four front lights, and the curtain:
//                    behind it the crowd, waiting
// Nothing hangs over the middle of a room above 2.5 m (the camera rides
// high): the stage lights stand on the floor at the front.
// The doors, the amp, the desk's lamps, the lights, the howl and the curtain
// move with the game (escape.set, from game/escape-hongdae-ui.js).
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';

export const ROOM_ESCAPE_HONGDAE = { w: 14, d: 44, h: 3.4 };

const W = 14, H = 3.4, Z0 = 22;
const DOOR_W = 1.7, DOOR_H = 2.3;
// The lights' colours, by their switches (R 4, G 2, B 1).
export const MIX = ['#1b1b22', '#3b6cff', '#3fd07a', '#2fd6e0', '#ff3b3b', '#c04bff', '#ffd23f', '#ffffff'];
export const HONGDAE_LAYOUT = {
  walls: [13, 2, -9], // the walls across: the bar | the green room | backstage | the stage
  desk: { x: 4.4, z: 16.6 },
  wait: { x: 0, z: 14.6 },
  out: { x: 0, z: 15 },
  marks: [-4.5, -1.5, 1.5, 4.5].map((x) => ({ x, z: -13.6 })), // the band's spots, as you stand on the stage facing the crowd: left to right
  lamps: [-4.5, -1.5, 1.5, 4.5].map((x) => ({ x, z: -16.1 })),
  monitors: [-5.2, -3.1, -1, 1, 3.1, 5.2].map((x) => ({ x, z: -15.2 })),
  parts: [{ x: -2.6, z: -11.4 }, { x: 2.6, z: -10.5 }, { x: -1.8, z: -12.4 }, { x: 0, z: -12.6 }], // the encore's keys, drums, guitar, mic
  props: [
    // the bar
    { id: 'merch', x: -4.6, z: 19.6 }, { id: 'fridge', x: -6.4, z: 15.2 }, { id: 'flyers', x: -6.6, z: 17.6 }, { id: 'pillar', x: -1.8, z: 16.4 },
    { id: 'coats', x: 6.2, z: 20.6 }, { id: 'photo10', x: 6.6, z: 13.9 }, { id: 'board', x: -6.7, z: 20.6 },
    // the green room
    { id: 'posters', x: -6.6, z: 8 }, { id: 'mirror', x: 6.5, z: 8 }, { id: 'lockers', x: 6.3, z: 3.6 }, { id: 'walkman', x: 1.4, z: 11 },
    { id: 'xylo', x: 2.6, z: 11 }, { id: 'warmkeys', x: -2.6, z: 3.6 }, { id: 'sofa', x: 3.8, z: 12.2 }, { id: 'pizza', x: -0.4, z: 9.3 },
    { id: 'minifridge', x: -6.3, z: 12.3 }, { id: 'rack', x: -4, z: 12.4 }, { id: 'cases', x: -6.2, z: 3.2 },
    // backstage
    { id: 'amp', x: 5.7, z: -0.6 }, { id: 'tape0', x: -5.6, z: 1.1 }, { id: 'tape1', x: 1.8, z: 0.8 }, { id: 'tape2', x: -2.2, z: -1.6 }, { id: 'tape3', x: 4.2, z: -3.8 },
    { id: 'patch', x: -6.6, z: -3.4 }, { id: 'mixer', x: -4.4, z: -5.6 }, { id: 'records', x: 6.6, z: -6.2 }, { id: 'console', x: 2.6, z: -7.6 },
    { id: 'drumpad', x: -1.6, z: -7.7 }, { id: 'stagedoor', x: 1.3, z: -8.6 }, { id: 'extinguisher', x: -6.6, z: -8 }, { id: 'cueboard', x: 6.6, z: 1.2 },
    // the stage
    { id: 'drums', x: 2.6, z: -10.5 }, { id: 'iem', x: 4.5, z: -9.8 }, { id: 'stickbag', x: 3.9, z: -11.2 }, { id: 'keys', x: -2.6, z: -11.4 },
    { id: 'guitar', x: -1.8, z: -12.4 }, { id: 'mic', x: 0, z: -12.6 }, { id: 'plot', x: 6.6, z: -10.6 }, { id: 'lightboard', x: -6.3, z: -10.6 },
    ...[-5.2, -3.1, -1, 1, 3.1, 5.2].map((x, i) => ({ id: 'mon' + i, x, z: -15.2 })),
    { id: 'curtain', x: 0, z: -17.2 },
  ],
};

const C = {
  barFloor: '#2a2630', barWall: '#3b3346', barCeil: '#16141b', counter: '#2b2b31', counterTop: '#ff2e8a',
  floor: '#3a3a40', wall: '#4a4552', wall2: '#423d4a', ceil: '#141318', door: '#2f3a48', frame: '#18181d',
  black: '#1c1c22', grey: '#5a5a66', light: '#9a9aa6', wood: '#6b4a2e', woodDark: '#4a3322', cream: '#efe7d2',
  pink: '#ff2e8a', cyan: '#2fd6e0', yellow: '#ffd23f', red: '#e5484d', blue: '#3b6cff', green: '#3fd07a', purple: '#9b5de5',
  stage: '#2b2523', curtain: '#7a1424', chrome: '#c9ccd3', tape: '#e0e0e0', lampOff: '#7a2e2e', lampOn: '#3fd07a',
};
const POSTER = { red: '#e5484d', blue: '#3b6cff', yellow: '#ffd23f', green: '#3fd07a' };

function signTexture(lines, bg, w = 1024, h = 256) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, y, font, color, glow] of lines) {
    if (glow) { g.shadowColor = glow; g.shadowBlur = 24; }
    g.fillStyle = color; g.font = font; g.fillText(text, w / 2, y, w - 40);
    g.shadowBlur = 0;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildEscapeHongdae(store, ROOM, EXIT) {
  const L = HONGDAE_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0f0e13');
  scene.add(new THREE.HemisphereLight(0xe9dcff, 0x3a3048, 1.2), new THREE.AmbientLight(0xffe9f4, 0.42));
  for (const [z, power, color] of [[17.5, 12, 0xff9ad0], [7.5, 9, 0xffe0b0], [-3.5, 8, 0xc8d8ff], [-12.5, 12, 0xfff1dc]]) {
    const lamp = new THREE.PointLight(color, power, 16);
    lamp.position.set(0, H - 0.5, z);
    scene.add(lamp);
  }
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();
  const zones = [[13, Z0], [2, 13], [-9, 2], [-Z0, -9]];

  zones.forEach(([z1, z2], i) => {
    const zc = (z1 + z2) / 2, len = z2 - z1, bar = i === 0;
    b.add(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2), bar ? C.barFloor : i === 3 ? C.stage : C.floor, 0, 0, zc);
    b.add(new THREE.PlaneGeometry(W, len).rotateX(Math.PI / 2), bar ? C.barCeil : C.ceil, 0, H, zc);
    for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(len, H), bar ? C.barWall : i % 2 ? C.wall : C.wall2, s * W / 2, H / 2, zc, { ry: -s * Math.PI / 2 });
  });
  b.add(new THREE.PlaneGeometry(W, H), C.barWall, 0, H / 2, Z0, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(W, H), C.black, 0, H / 2, -Z0);
  b.add(new THREE.PlaneGeometry(2, 2.4), '#2a2f3a', EXIT.x, 1.2, Z0 - 0.03, { ry: Math.PI }); // the door to the street stairs

  // The walls across, each face seen only from its own room.
  const faces = zones.map(() => new Batch());
  const frames = L.walls.map(() => new Batch());
  const side = (W - DOOR_W) / 2;
  L.walls.forEach((z, i) => {
    const south = faces[i], north = faces[i + 1];
    const cs = i === 0 ? C.barWall : i % 2 ? C.wall2 : C.wall, cn = i % 2 ? C.wall2 : C.wall;
    for (const sx of [-1, 1]) {
      const x = sx * (DOOR_W / 2 + side / 2);
      south.add(new THREE.PlaneGeometry(side, H), cs, x, H / 2, z + 0.06);
      north.add(new THREE.PlaneGeometry(side, H), cn, x, H / 2, z - 0.06, { ry: Math.PI });
      block(x, z, side, 0.3);
    }
    south.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cs, 0, (H + DOOR_H) / 2, z + 0.06);
    north.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cn, 0, (H + DOOR_H) / 2, z - 0.06, { ry: Math.PI });
    for (const sx of [-1, 1]) frames[i].box(0.1, DOOR_H, 0.2, sx * (DOOR_W / 2 + 0.05), DOOR_H / 2, z, C.frame);
    frames[i].box(DOOR_W + 0.2, 0.1, 0.2, 0, DOOR_H + 0.05, z, C.frame);
  });
  const lids = zones.map(([z1, z2]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0f0e13' }));
    m.position.set(0, H + 0.02, (z1 + z2) / 2);
    scene.add(m);
    return m;
  });
  const frameGroups = frames.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });
  const faceGroups = faces.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });

  const legs = (x, z, sx, sz, h, c) => { for (const dx of [-1, 1]) for (const dz of [-1, 1]) b.box(0.05, h, 0.05, x + dx * (sx / 2 - 0.05), h / 2, z + dz * (sz / 2 - 0.05), c); };
  const crate = (x, z, w, d, h, c = C.black, y = 0) => {
    b.box(w, h, d, x, y + h / 2, z, c);
    for (const dy of [0.04, h - 0.04]) b.box(w + 0.02, 0.04, d + 0.02, x, y + dy, z, C.chrome);
    if (!y) block(x, z, w + 0.05, d + 0.05);
  };
  const tape = (x, y, z, ry, color) => b.box(0.24, 0.07, 0.012, x, y, z, color, { ry, basic: true });

  // --- The bar -------------------------------------------------------------
  b.box(0.7, COUNTER_H - 0.05, 3.4, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.counter);
  b.box(0.86, 0.05, 3.6, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.counterTop, { basic: true });
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.6);
  for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 8), ['#3fd07a', '#e5484d', '#ffd23f', '#2fd6e0'][i % 4], W / 2 - 0.2, 1.4 + Math.floor(i / 3) * 0.4, L.desk.z - 0.6 + (i % 3) * 0.6);
  b.box(0.3, 0.05, 2.2, W / 2 - 0.18, 1.24, L.desk.z, C.woodDark);
  b.box(0.3, 0.05, 2.2, W / 2 - 0.18, 1.64, L.desk.z, C.woodDark);
  b.box(0.16, 0.12, 0.12, L.desk.x - 0.9, COUNTER_H + 0.06, L.desk.z + 1.3, C.pink); // the wristband stamp
  // The merch table: T-shirts, CDs, a sign.
  b.box(1.8, 0.75, 0.8, L.props[0].x, 0.375, L.props[0].z, C.black);
  for (let i = 0; i < 4; i++) b.box(0.32, 0.03, 0.36, L.props[0].x - 0.6 + i * 0.4, 0.77 + (i % 2) * 0.03, L.props[0].z, [C.pink, C.black, C.cream, C.cyan][i]);
  for (let i = 0; i < 5; i++) b.box(0.14, 0.14, 0.02, L.props[0].x - 0.5 + i * 0.25, 0.85, L.props[0].z - 0.3, [C.yellow, C.purple, C.cyan, C.red, C.cream][i], { rx: -0.6 });
  block(L.props[0].x, L.props[0].z, 1.9, 0.9);
  // The drinks fridge (glowing), the flyer wall, a sticker-covered pillar.
  b.box(0.7, 1.9, 0.8, -6.4, 0.95, 15.2, C.grey);
  b.box(0.02, 1.6, 0.66, -6.04, 1.0, 15.2, '#bfefff', { basic: true });
  for (let i = 0; i < 12; i++) b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 6), [C.green, C.red, C.yellow][i % 3], -6.2, 0.45 + Math.floor(i / 4) * 0.5, 14.95 + (i % 4) * 0.17);
  block(-6.4, 15.2, 0.8, 0.9);
  for (let i = 0; i < 14; i++) b.box(0.012, 0.36, 0.26, -W / 2 + 0.02, 1.1 + (i % 3) * 0.42, 16.6 + Math.floor(i / 3) * 0.33 + (i % 2) * 0.05, [C.pink, C.yellow, C.cyan, C.cream, C.purple, C.green][i % 6], { rx: (i % 3 - 1) * 0.08 });
  // The board of the fastest crews: a black letter board in a pink frame.
  b.box(0.05, 1.2, 1.7, -W / 2 + 0.03, 1.7, 20.6, C.pink);
  b.box(0.05, 1.08, 1.58, -W / 2 + 0.05, 1.7, 20.6, C.black);
  for (let i = 0; i < 4; i++) b.box(0.01, 0.06, 1.2 - i * 0.18, -W / 2 + 0.08, 2.0 - i * 0.2, 20.5 - i * 0.06, i ? C.cream : C.yellow, { basic: true });
  b.add(new THREE.CylinderGeometry(0.35, 0.35, H, 12), C.grey, -1.8, H / 2, 16.4);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4, y = 0.5 + (i * 0.37) % 2.2;
    b.box(0.16, 0.12, 0.012, -1.8 + Math.sin(a) * 0.355, y, 16.4 + Math.cos(a) * 0.355, [C.pink, C.yellow, C.cyan, C.cream, C.purple, C.green, C.red][i % 7], { ry: a, basic: true });
  }
  block(-1.8, 16.4, 0.75, 0.75);
  // Coats on hooks, ten years of photos, high tables to lean on.
  b.box(1.4, 0.06, 0.1, 6.6, 1.9, 20.6, C.chrome, { ry: Math.PI / 2 });
  for (let i = 0; i < 4; i++) b.box(0.08, 0.9, 0.42, 6.75, 1.4, 20.1 + i * 0.32, [C.black, '#5a3a6a', '#2f3a48', '#7a5a3a'][i]);
  block(6.6, 20.6, 0.5, 1.5);
  for (let i = 0; i < 6; i++) {
    b.box(0.03, 0.5, 0.66, W / 2 - 0.03, 1.5 + (i % 2) * 0.6, 13.6 + Math.floor(i / 2) * 0.8 - 0.4, C.black);
    b.box(0.035, 0.4, 0.56, W / 2 - 0.035, 1.5 + (i % 2) * 0.6, 13.6 + Math.floor(i / 2) * 0.8 - 0.4, ['#6a5a8a', '#8a4a5a', '#4a6a8a'][i % 3]);
  }
  for (const [x, z] of [[-3.8, 14.4], [1.6, 20.4]]) {
    b.add(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 14), C.black, x, 1.05, z);
    b.add(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 8), C.chrome, x, 0.52, z);
    block(x, z, 0.6, 0.6);
  }

  // --- The green room --------------------------------------------------------
  // The tour posters on the west wall (their colours come with the game: set()).
  const posterSlots = [5.6, 7.2, 8.8, 10.4].flatMap((z, i) => (i < 3 ? [{ z, y: 1.95 }, { z, y: 0.95 }] : [])).slice(0, 6);
  for (const s of posterSlots) b.box(0.02, 0.86, 0.66, -W / 2 + 0.02, s.y, s.z, C.cream);
  // The bulb mirror and a makeup table under it.
  b.box(0.05, 1.3, 1.6, W / 2 - 0.04, 1.65, 8, C.black);
  b.box(0.02, 1.1, 1.4, W / 2 - 0.08, 1.65, 8, '#cfe0ea', { basic: true });
  for (let i = 0; i < 12; i++) {
    const t = i / 11, onSide = i < 4 ? [-0.75, 1.1 + t * 3.3] : i < 8 ? [0.75, 1.1 + (t - 0.36) * 3.3] : [-0.6 + (i - 8) * 0.4, 2.33];
    b.add(new THREE.SphereGeometry(0.045, 8, 6), '#fff4c8', W / 2 - 0.08, onSide[1], 8 + onSide[0], { basic: true });
  }
  b.box(0.6, 0.06, 1.6, W / 2 - 0.35, 0.78, 8, C.woodDark);
  legs(W / 2 - 0.35, 8, 0.6, 1.6, 0.76, C.black);
  for (const [dz, c, h] of [[-0.5, C.pink, 0.22], [-0.3, C.cream, 0.16], [0.4, C.black, 0.26], [0.55, C.purple, 0.12]]) b.add(new THREE.CylinderGeometry(0.035, 0.035, h, 8), c, W / 2 - 0.35, 0.81 + h / 2, 8 + dz);
  block(W / 2 - 0.35, 8, 0.7, 1.7);
  // The band's lockers.
  for (let i = 0; i < 4; i++) {
    b.box(0.5, 1.9, 0.48, W / 2 - 0.27, 0.95, 2.9 + i * 0.5, i === 1 ? '#5a3a6a' : C.grey);
    b.box(0.02, 0.3, 0.3, W / 2 - 0.52, 1.6, 2.9 + i * 0.5, C.light);
    b.box(0.02, 0.08, 0.04, W / 2 - 0.53, 1.0, 3.05 + i * 0.5, C.chrome);
  }
  b.box(0.03, 0.14, 0.14, W / 2 - 0.53, 1.25, 3.4, C.yellow); // (the raccoon sticker on the band's)
  block(W / 2 - 0.27, 3.65, 0.6, 2.1);
  // The sofa, a low table with the walkman, a toy xylophone and a pizza box.
  b.box(2.4, 0.42, 0.9, 3.8, 0.21, 12.2, '#6a2a3a');
  b.box(2.4, 0.5, 0.2, 3.8, 0.62, 12.6, '#6a2a3a');
  for (const dx of [-1.25, 1.25]) b.box(0.2, 0.62, 0.9, 3.8 + dx, 0.31, 12.2, '#5a2030');
  block(3.8, 12.2, 2.7, 1);
  b.box(2, 0.05, 0.7, 2, 0.45, 11, C.woodDark);
  legs(2, 11, 2, 0.7, 0.43, C.black);
  block(2, 11, 2.1, 0.8);
  b.box(0.16, 0.06, 0.24, 1.4, 0.51, 11, C.yellow); // the walkman
  b.add(new THREE.TorusGeometry(0.08, 0.012, 6, 14, Math.PI), C.black, 1.25, 0.5, 11.1, { rx: -Math.PI / 2 });
  b.box(0.5, 0.04, 0.18, 2.6, 0.49, 11, C.woodDark); // the xylophone
  for (let i = 0; i < 8; i++) b.box(0.05, 0.02, 0.14 - i * 0.008, 2.4 + i * 0.058, 0.52, 11, ['#e5484d', '#ff8a3c', '#ffd23f', '#3fd07a', '#2fd6e0', '#3b6cff', '#9b5de5', '#ff6fb5'][i], { basic: true });
  b.box(0.5, 0.06, 0.5, -0.4, 0.03, 9.3, C.cream, { ry: 0.3 });
  b.box(0.5, 0.02, 0.5, -0.4, 0.07, 9.25, '#d9b48a', { ry: 0.5, rx: -0.5 });
  // The warm-up keyboard on its stand (eight big keys with number stickers).
  b.box(1.3, 0.1, 0.38, -2.6, 0.8, 3.6, C.black);
  for (let i = 0; i < 8; i++) b.box(0.14, 0.03, 0.26, -3.15 + i * 0.157, 0.865, 3.62, C.cream);
  for (const dx of [-0.5, 0.5]) b.box(0.04, 0.78, 0.04, -2.6 + dx, 0.39, 3.6, C.chrome, { rz: dx * 0.5 });
  b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), C.black, -2.6, 0.5, 4.3);
  block(-2.6, 3.7, 1.4, 0.6);
  // A mini fridge, a coat rack, guitar cases, a plant, graffiti tags.
  b.box(0.55, 0.85, 0.55, -6.3, 0.425, 12.3, C.cream);
  b.box(0.5, 0.06, 0.4, -6.3, 0.88, 12.3, C.grey);
  block(-6.3, 12.3, 0.6, 0.6);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8), C.chrome, -4, 0.9, 12.4);
  for (let i = 0; i < 4; i++) b.box(0.42, 0.8, 0.1, -4 + Math.cos(i * 1.6) * 0.18, 1.3, 12.4 + Math.sin(i * 1.6) * 0.18, [C.black, '#a33', '#355', C.cream][i], { ry: i * 1.6 });
  block(-4, 12.4, 0.6, 0.6);
  for (let i = 0; i < 3; i++) b.box(0.42, 1.1, 0.14, -6.2, 0.55, 2.7 + i * 0.36, C.black, { rz: 0.15 });
  block(-6.2, 3.1, 0.6, 1.2);
  b.add(new THREE.CylinderGeometry(0.2, 0.15, 0.36, 10), '#b5623a', 5.9, 0.18, 12.4);
  b.add(new THREE.IcosahedronGeometry(0.36, 1), '#4f8a52', 5.9, 0.75, 12.4);
  block(5.9, 12.4, 0.5, 0.5);
  for (const [x, y, z, w, c, ry] of [[-6.98, 2.6, 4.2, 1.2, C.pink, Math.PI / 2], [6.98, 2.7, 10.8, 1, C.cyan, -Math.PI / 2], [-3, 2.8, 2.07, 1.4, C.yellow, 0]]) b.box(w, 0.3, 0.012, x, y, z, c, { ry, basic: true });

  // --- Backstage ------------------------------------------------------------
  // The amp stack: two cabinets and the head with four coloured knobs.
  b.box(0.9, 0.8, 0.5, 5.7, 0.4, -0.6, C.black);
  b.box(0.9, 0.8, 0.5, 5.7, 1.2, -0.6, C.black);
  for (const y of [0.4, 1.2]) b.box(0.8, 0.7, 0.01, 5.7, y, -0.34, '#2a2a30');
  b.box(0.9, 0.3, 0.45, 5.7, 1.75, -0.62, C.black);
  b.box(0.86, 0.04, 0.01, 5.7, 1.86, -0.39, C.yellow);
  ['red', 'blue', 'yellow', 'green'].forEach((k, i) => b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.05, 10).rotateX(Math.PI / 2), POSTER[k], 5.4 + i * 0.2, 1.72, -0.37));
  block(5.7, -0.6, 1, 0.6);
  // The four coloured tapes: on a guitar case, a mic stand, a cable reel, a road case.
  b.box(1.1, 0.14, 0.4, -5.6, 0.07, 1.1, C.black, { ry: 0.2 }); tape(-5.6, 0.15, 1.1, 0.2, POSTER.red);
  block(-5.6, 1.1, 1.2, 0.5);
  b.add(new THREE.CylinderGeometry(0.2, 0.24, 0.04, 12), C.black, 1.8, 0.02, 0.8);
  b.add(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), C.chrome, 1.8, 0.75, 0.8); tape(1.8, 1.0, 0.82, 0, POSTER.blue);
  block(1.8, 0.8, 0.4, 0.4);
  b.add(new THREE.CylinderGeometry(0.36, 0.36, 0.3, 16).rotateZ(Math.PI / 2), '#a33', -2.2, 0.36, -1.6); tape(-2.07, 0.36, -1.6, Math.PI / 2, POSTER.yellow);
  b.add(new THREE.TorusGeometry(0.28, 0.04, 6, 18).rotateY(Math.PI / 2), C.black, -2.2, 0.36, -1.6);
  block(-2.2, -1.6, 0.5, 0.8);
  crate(4.2, -3.8, 1, 0.6, 0.7); tape(4.2, 0.5, -3.49, 0, POSTER.green);
  // The patch bay on the west wall, the mixer on its desk.
  b.box(0.06, 0.9, 1.4, -W / 2 + 0.05, 1.5, -3.4, C.black);
  for (let i = 0; i < 12; i++) b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 6).rotateZ(Math.PI / 2), C.chrome, -W / 2 + 0.09, 1.3 + Math.floor(i / 6) * 0.4, -3.95 + (i % 6) * 0.22);
  for (let i = 0; i < 6; i++) b.box(0.02, 0.4 + (i % 3) * 0.1, 0.02, -W / 2 + 0.1, 1.5, -3.95 + i * 0.22, [C.red, C.red, C.blue, C.blue, C.yellow, C.yellow][(i * 5) % 6], { rx: (i - 2.5) * 0.2 });
  b.box(1.4, 0.06, 0.8, -4.4, 0.78, -5.6, C.woodDark);
  legs(-4.4, -5.6, 1.4, 0.8, 0.76, C.black);
  b.box(1.1, 0.06, 0.5, -4.4, 0.84, -5.6, C.grey, { rx: -0.15 });
  for (let i = 0; i < 6; i++) b.box(0.03, 0.02, 0.22, -4.8 + i * 0.16, 0.88, -5.6, C.light, { rx: -0.15 });
  block(-4.4, -5.6, 1.5, 0.9);
  // The wall of records: twelve sleeves.
  for (let i = 0; i < 12; i++) b.box(0.02, 0.3, 0.3, W / 2 - 0.02, 1.2 + Math.floor(i / 4) * 0.42, -6.8 + (i % 4) * 0.4, [C.pink, C.yellow, C.cyan, C.purple, C.red, C.cream, C.green, C.blue][i % 8]);
  b.box(0.3, 0.05, 1.8, W / 2 - 0.15, 1.0, -6.2, C.woodDark);
  // The light console on a road case, the drum practice pad on a stand.
  crate(2.6, -7.6, 1.2, 0.7, 0.75);
  b.box(1.0, 0.06, 0.5, 2.6, 0.8, -7.6, C.grey, { rx: -0.2 });
  for (let i = 0; i < 6; i++) b.box(0.1, 0.03, 0.1, 2.2 + i * 0.16, 0.84, -7.55, C.light, { rx: -0.2 });
  b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), C.grey, -1.6, 0.85, -7.7);
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.052, 16), '#333', -1.6, 0.852, -7.7);
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.82, 6), C.chrome, -1.6, 0.41, -7.7);
  block(-1.6, -7.7, 0.4, 0.4);
  // The stage door's keypad, an extinguisher, the cue board, a water crate, a clock.
  b.box(0.22, 0.32, 0.06, 1.3, 1.3, L.walls[2] + 0.1, C.frame);
  for (let i = 0; i < 9; i++) b.box(0.04, 0.04, 0.02, 1.24 + (i % 3) * 0.06, 1.38 - Math.floor(i / 3) * 0.07, L.walls[2] + 0.14, C.light);
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 10), C.red, -6.6, 0.4, -8);
  b.box(0.04, 1.0, 1.3, W / 2 - 0.03, 1.6, 1.2, '#2a2a30');
  for (let i = 0; i < 5; i++) b.box(0.02, 0.05, 0.9 - (i % 3) * 0.2, W / 2 - 0.06, 1.95 - i * 0.16, 1.15, C.cream);
  crate(-4.5, -0.4, 0.6, 0.45, 0.3, '#2f6a9a'); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6), '#bfe6ff', -4.7 + (i % 3) * 0.2, 0.4, -0.5 + Math.floor(i / 3) * 0.2);
  b.add(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 18).rotateX(Math.PI / 2), '#f6f1e4', 0, 2.75, L.walls[1] - 0.08);
  crate(-6.2, -6.8, 0.8, 0.6, 0.6); crate(-6.2, -6.8, 0.6, 0.5, 0.45, C.black, 0.6);
  crate(5.9, -8.1, 0.8, 0.6, 0.5, '#3a2a4a');

  // --- The stage --------------------------------------------------------------
  // The drum kit on a riser, off to the side so the way in from the stage
  // door stays clear (Yozi 2026-12-11: "the way is blocked"): kick, snare,
  // tom, floor tom, hi-hat and a cymbal.
  const DK = 2.6;
  b.box(2.6, 0.2, 1.8, DK, 0.1, -10.2, '#1c1a1a');
  block(DK, -10.35, 2.4, 1.3);
  b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.36, 18).rotateX(Math.PI / 2), '#8a1f2a', DK, 0.52, -10.3);
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 18).rotateX(Math.PI / 2), C.cream, DK, 0.52, -10.49);
  for (const [x, y, z, r, h, c] of [[-0.45, 0.72, -10.75, 0.17, 0.12, '#8a1f2a'], [0.25, 0.86, -10.1, 0.15, 0.14, '#8a1f2a'], [0.6, 0.5, -10.7, 0.2, 0.36, '#8a1f2a']]) {
    b.add(new THREE.CylinderGeometry(r, r, h, 16), c, DK + x, y, z);
    b.add(new THREE.CylinderGeometry(r, r, 0.012, 16), C.cream, DK + x, y + h / 2 + 0.006, z);
  }
  for (const [x, y, z, r] of [[-0.75, 0.95, -10.6, 0.18], [0.75, 1.25, -10.0, 0.24]]) {
    b.add(new THREE.CylinderGeometry(r, r * 0.95, 0.01, 18), '#d8b448', DK + x, y, z);
    b.add(new THREE.CylinderGeometry(0.012, 0.012, y - 0.2, 6), C.chrome, DK + x, (y + 0.2) / 2, z);
  }
  b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 12), C.black, DK, 0.62, -9.75);
  // The in-ear pack on a little case beside the riser; the stick bag at its back corner.
  crate(4.5, -9.8, 0.4, 0.3, 0.32, C.black);
  b.box(0.06, 0.1, 0.03, 4.5, 0.39, -9.8, C.grey);
  b.box(0.12, 0.3, 0.04, 3.7, 0.35, -11.15, '#2f3a48');
  for (const dx of [-0.03, 0.03]) b.box(0.015, 0.45, 0.015, 3.7 + dx, 0.4, -11.15, '#d9b48a');
  // The stage keyboard, the guitar on its stand by the amp, the mic stand, a bass.
  b.box(1.2, 0.1, 0.36, -2.6, 0.9, -11.4, C.black);
  for (let i = 0; i < 14; i++) b.box(0.07, 0.02, 0.2, -3.1 + i * 0.077, 0.96, -11.38, C.cream);
  for (const dx of [-0.45, 0.45]) b.box(0.04, 0.88, 0.04, -2.6 + dx, 0.44, -11.4, C.chrome, { rz: dx * 0.5 });
  block(-2.6, -11.4, 1.3, 0.5);
  b.box(0.7, 0.6, 0.35, -2.6, 0.3, -12.6, C.black);
  b.box(0.32, 0.5, 0.06, -1.8, 0.7, -12.4, '#c0392b', { rz: 0.1 });
  b.box(0.06, 0.6, 0.04, -1.74, 1.2, -12.4, C.woodDark, { rz: 0.1 });
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 6), C.chrome, -1.8, 0.25, -12.4);
  block(-2.2, -12.5, 1.4, 0.6);
  b.add(new THREE.CylinderGeometry(0.18, 0.22, 0.03, 12), C.black, 0, 0.015, -12.6);
  b.add(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 6), C.chrome, 0, 0.73, -12.6);
  b.add(new THREE.SphereGeometry(0.045, 8, 6), C.grey, 0, 1.5, -12.65);
  b.box(0.3, 0.9, 0.08, -4.5, 0.6, -10.0, C.black, { rz: -0.15 });
  b.box(0.36, 0.55, 0.06, -4.55, 0.4, -9.97, '#2f3a48', { rz: -0.15 });
  block(-4.5, -10, 0.5, 0.4);
  // --- More of a real club (Yozi 2026-12-11: "the detail is a little lower") --
  // Only to look at: no puzzle in any of it, and nothing in the middle of a
  // room above 2.5 m. The bar: stools, a neon sign, wall speakers.
  for (const z of [15.0, 16.0, 17.2, 18.2]) {
    b.add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), C.black, L.desk.x - 1.55, 0.76, z);
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 8), C.chrome, L.desk.x - 1.55, 0.37, z);
    b.add(new THREE.TorusGeometry(0.15, 0.012, 6, 16).rotateX(Math.PI / 2), C.chrome, L.desk.x - 1.55, 0.3, z);
  }
  b.box(1.5, 0.05, 0.04, -2.6, 2.55, Z0 - 0.04, C.pink, { basic: true });
  b.box(1.5, 0.05, 0.04, -2.6, 1.95, Z0 - 0.04, C.pink, { basic: true });
  for (const x of [-3.33, -1.87]) b.box(0.05, 0.65, 0.04, x, 2.25, Z0 - 0.04, C.pink, { basic: true });
  for (let i = 0; i < 6; i++) b.box(0.2, 0.04, 0.03, -3.05 + i * 0.22, 2.25 + (i % 2 ? 0.1 : -0.1), Z0 - 0.06, C.cyan, { basic: true, rz: i % 2 ? -0.5 : 0.5 });
  for (const sx of [-1, 1]) { b.box(0.5, 0.7, 0.4, sx * (W / 2 - 0.3), 2.5, Z0 - 0.5, C.black); b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 14).rotateX(Math.PI / 2), C.grey, sx * (W / 2 - 0.3), 2.42, Z0 - 0.29); }
  // The green room: a rug and a low table by the sofa (water, a setlist, a cake box), a floor lamp.
  b.box(3.2, 0.012, 2.2, 3.2, 0.006, 10.6, '#4a2f5a');
  b.box(1.1, 0.06, 0.55, 3.8, 0.42, 10.8, C.woodDark);
  for (const dx of [-0.48, 0.48]) for (const dz of [-0.22, 0.22]) b.box(0.05, 0.4, 0.05, 3.8 + dx, 0.2, 10.8 + dz, C.black);
  block(3.8, 10.8, 1.15, 0.6);
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), '#bfe6ff', 3.45 + i * 0.12, 0.56, 10.7 + (i % 2) * 0.12);
  b.box(0.3, 0.005, 0.4, 4.1, 0.455, 10.8, C.cream, { ry: 0.3 });
  b.add(new THREE.CylinderGeometry(0.15, 0.2, 0.3, 12), C.cream, 6.1, 1.65, 11.9);
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), C.chrome, 6.1, 0.75, 11.9);
  b.add(new THREE.CylinderGeometry(0.18, 0.18, 0.03, 12), C.black, 6.1, 0.015, 11.9);
  // Backstage: a ladder on the wall, coils of cable on the floor, tape rolls on a case.
  for (const dz of [-0.22, 0.22]) b.box(0.05, 2.6, 0.05, W / 2 - 0.12, 1.3, -2.6 + dz, C.light, { rz: 0.08 });
  for (let i = 0; i < 7; i++) b.box(0.04, 0.03, 0.44, W / 2 - 0.12 - i * 0.012, 0.3 + i * 0.34, -2.6, C.light);
  for (const [x, z, c] of [[-3.8, -2.9, C.black], [0.9, -4.7, '#2f3a48'], [-0.9, 0.9, C.black]]) {
    for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.28 - i * 0.05, 0.02, 6, 20).rotateX(Math.PI / 2), c, x, 0.02 + i * 0.012, z);
  }
  for (let i = 0; i < 3; i++) b.add(new THREE.TorusGeometry(0.06, 0.025, 6, 12).rotateX(Math.PI / 2), [C.yellow, C.red, C.blue][i], -6.0 + i * 0.16, 1.07, -6.8);
  // The stage: speaker stacks at the front corners, cables along the floor,
  // the setlist taped down, a towel and water at each player's spot.
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      b.box(0.95, 0.78, 0.7, sx * 6.3, 0.39 + i * 0.8, -16.3, C.black);
      for (const dy of [-0.15, 0.17]) b.add(new THREE.CylinderGeometry(0.2 - (dy > 0 ? 0.08 : 0), 0.2 - (dy > 0 ? 0.08 : 0), 0.02, 16).rotateX(Math.PI / 2), C.grey, sx * 6.3, 0.39 + i * 0.8 + dy, -15.94);
    }
    block(sx * 6.3, -16.3, 1.0, 0.75);
  }
  for (const [x1, z1, x2, z2] of [[-2.6, -11.6, -2.6, -12.4], [2.6, -11.1, 2.6, -9.3], [0, -12.6, -0.9, -9.3], [-1.8, -12.4, -2.4, -12.5], [-4.5, -10.2, -5.8, -9.4]]) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    b.box(0.03, 0.012, len, (x1 + x2) / 2, 0.008, (z1 + z2) / 2, '#0c0c10', { ry: Math.atan2(x2 - x1, z2 - z1) });
  }
  b.box(0.3, 0.004, 0.42, 0.45, 0.004, -13.0, C.cream, { ry: -0.2, basic: true });
  for (let i = 0; i < 6; i++) b.box(0.2, 0.003, 0.012, 0.45, 0.007, -13.15 + i * 0.05, '#333', { ry: -0.2 });
  for (const m of L.marks) {
    b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), '#bfe6ff', m.x + 0.45, 0.11, m.z + 0.3);
    b.box(0.3, 0.03, 0.2, m.x - 0.45, 0.015, m.z + 0.3, [C.pink, C.cyan, C.yellow, C.purple][L.marks.indexOf(m)]);
  }
  // The band's spots (tape crosses), the light board, the stage plot.
  for (const m of L.marks) for (const r of [0.6, -0.6]) b.box(0.42, 0.006, 0.06, m.x, 0.006, m.z, C.tape, { ry: r, basic: true });
  b.box(0.8, 0.9, 0.5, -6.3, 0.45, -10.6, C.black);
  b.box(0.7, 0.04, 0.42, -6.3, 0.92, -10.6, C.grey, { rx: -0.25 });
  for (let i = 0; i < 12; i++) b.box(0.06, 0.03, 0.06, -6.55 + (i % 4) * 0.16, 0.95, -10.75 + Math.floor(i / 4) * 0.13, [C.red, C.green, C.blue][Math.floor(i / 4)], { basic: true });
  block(-6.3, -10.6, 0.9, 0.6);
  b.box(0.04, 0.9, 1.2, W / 2 - 0.03, 1.5, -10.6, C.cream);
  // The four front light stands; the six floor monitors (wedges).
  for (const p of L.lamps) {
    b.add(new THREE.CylinderGeometry(0.2, 0.24, 0.03, 10), C.black, p.x, 0.015, p.z);
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), C.chrome, p.x, 0.5, p.z);
    b.add(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 12).rotateX(-Math.PI / 2 - 0.35), C.black, p.x, 1.08, p.z);
    block(p.x, p.z, 0.4, 0.4);
  }
  for (const p of L.monitors) {
    b.box(0.6, 0.32, 0.45, p.x, 0.16, p.z, C.black, { rx: -0.35 });
    b.box(0.5, 0.24, 0.01, p.x, 0.2, p.z + 0.17, '#2a2a30', { rx: -0.35 });
    block(p.x, p.z, 0.65, 0.5);
  }
  // A haze machine, a towel, the setlist taped to the floor, cables.
  crate(-6.2, -13.6, 0.5, 0.35, 0.3, '#3a3a40');
  b.box(0.36, 0.01, 0.24, 1.0, 0.005, -12.9, C.cream, { ry: 0.2, basic: true });
  b.box(0.3, 0.012, 0.16, -1.4, 0.21, -11.0, C.cream, { ry: -0.4 });
  for (const [x1, z1, x2, z2] of [[-2.6, -11.4, -4.5, -15.2], [0, -12.6, -1, -15.2], [2.6, -11.4, 3.1, -15.2], [0, -10.3, 6.0, -9.4]]) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    b.box(0.03, 0.012, len, (x1 + x2) / 2, 0.006, (z1 + z2) / 2, C.black, { ry: Math.atan2(x2 - x1, z2 - z1) });
  }
  // The stage's front edge and the floor beyond (the crowd stands there, behind the curtain).
  b.box(W, 0.05, 0.1, 0, 0.025, -16.8, C.yellow, { basic: true });
  block(0, -19.4, W, 5); // (no one walks into the crowd)
  b.flush(scene);

  // The signs: CLUB dB over the bar, "B2" over the door down, "STAGE" over the stage door.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshBasicMaterial({ map: signTexture([
    ['CLUB dB', 110, '900 132px system-ui, sans-serif', '#ff2e8a', '#ff2e8a'],
    ['LIVE · HONGDAE · SINCE 2016', 212, '700 44px system-ui, sans-serif', '#2fd6e0'],
  ], '#0f0e13') }));
  sign.position.set(W / 2 - 0.04, 2.75, L.desk.z);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  const b2 = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.4), new THREE.MeshBasicMaterial({ map: signTexture([['B2 ⬇ GREEN ROOM', 64, '900 64px system-ui, sans-serif', '#ffd23f']], '#18181d', 512, 128) }));
  b2.position.set(0, DOOR_H + 0.42, L.walls[0] + 0.08);
  frameGroups[0].add(b2);
  const st = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.4), new THREE.MeshBasicMaterial({ map: signTexture([['⭐ STAGE', 64, '900 70px system-ui, sans-serif', '#ff2e8a']], '#18181d', 512, 128) }));
  st.position.set(0, DOOR_H + 0.42, L.walls[2] + 0.08);
  frameGroups[2].add(st);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- What moves -------------------------------------------------------------
  const state = { open: [false, false, false], posters: null, amp: false, mixer: false, console: false, lights: [0, 0, 0, 0], howl: -1, curtain: false, out: false };
  const lampOff = new THREE.MeshBasicMaterial({ color: C.lampOff }), lampOn = new THREE.MeshBasicMaterial({ color: C.lampOn });
  const doorMat = new THREE.MeshLambertMaterial({ color: C.door });
  const doors = L.walls.map((z, i) => {
    const hinge = new THREE.Group();
    hinge.position.set(-DOOR_W / 2, 0, z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.08), doorMat);
    leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.06), new THREE.MeshLambertMaterial({ color: C.chrome }));
    bar.position.set(DOOR_W / 2, 1.0, 0.08);
    hinge.add(leaf, bar);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampOff);
    lamp.position.set(DOOR_W / 2 + 0.35, DOOR_H + 0.1, z + 0.12);
    scene.add(hinge, lamp);
    block(0, z, DOOR_W, 0.3, () => state.open[i]);
    return { hinge, lamp, a: 0 };
  });
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), doorMat);
  shut.position.set(0, DOOR_H / 2, L.walls[0] - 0.07);
  shut.rotation.y = Math.PI;
  shut.visible = false;
  scene.add(shut);
  // The posters' faces (colour and border band), drawn when the game says what they are.
  const posterMats = posterSlots.map(() => new THREE.MeshBasicMaterial({ color: C.cream }));
  posterSlots.forEach((s, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.5), posterMats[i]);
    m.position.set(-W / 2 + 0.035, s.y + 0.1, s.z);
    m.rotation.y = Math.PI / 2;
    scene.add(m);
  });
  // Lamps that light up: the amp's, the mixer's, the console's.
  const leds = [[5.95, 1.72, -0.37], [-3.8, 0.9, -5.35], [3.1, 0.86, -7.3]].map(([x, y, z]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), lampOff);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  });
  // The front lights' beams: a pool of colour on each spot.
  const pools = L.marks.map((p) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }));
    m.position.set(p.x, 0.012, p.z);
    m.visible = false;
    scene.add(m);
    return m;
  });
  const lenses = L.lamps.map((p) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.12, 12), new THREE.MeshBasicMaterial({ color: MIX[0] }));
    m.position.set(p.x, 1.14, p.z + 0.15);
    m.rotation.x = -0.35;
    scene.add(m);
    return m;
  });
  // The howling monitor's red light.
  const howlLed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2020' }));
  howlLed.visible = false;
  scene.add(howlLed);
  // The curtain (rises at the end), and the crowd behind it, with the band among them.
  const curtain = new THREE.Group();
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ color: C.curtain }));
  cloth.position.y = H / 2;
  curtain.add(cloth);
  for (let i = 0; i < 14; i++) {
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.06, H, 0.05), new THREE.MeshLambertMaterial({ color: '#5a0e1a' }));
    fold.position.set(-W / 2 + 0.5 + i, H / 2, 0.03);
    curtain.add(fold);
  }
  curtain.position.set(0, 0, -17.2);
  curtain.traverse((o) => { o.frustumCulled = false; });
  scene.add(curtain);
  const crowd = new THREE.Group();
  const cb = new Batch();
  const shirt = ['#e5484d', '#3b6cff', '#ffd23f', '#3fd07a', '#9b5de5', '#efe7d2', '#1c1c22', '#ff2e8a'];
  for (let i = 0; i < 42; i++) {
    const x = -6.2 + (i % 14) * 0.95 + (Math.floor(i / 14) % 2) * 0.4, z = -18.2 - Math.floor(i / 14) * 1.1, h = 1.5 + ((i * 7) % 5) * 0.06;
    cb.box(0.42, h - 0.3, 0.26, x, (h - 0.3) / 2, z, shirt[i % 8]);
    cb.add(new THREE.SphereGeometry(0.15, 8, 6), '#e8c4a0', x, h - 0.12, z);
    if (i % 3 === 0) cb.box(0.08, 0.5, 0.08, x + 0.25, h + 0.1, z, '#e8c4a0', { rz: -0.3 }); // (a hand up)
  }
  // The band: four in the front row, raccoon masks on.
  for (let m = 0; m < 4; m++) {
    const x = -2.4 + m * 1.6, z = -17.8;
    cb.box(0.46, 1.3, 0.28, x, 0.65, z, ['#9b5de5', '#ffd23f', '#2fd6e0', '#efe7d2'][m]);
    cb.add(new THREE.SphereGeometry(0.16, 10, 8), '#e8c4a0', x, 1.45, z);
    cb.box(0.3, 0.08, 0.05, x, 1.48, z + 0.14, '#1c1c22');
    for (const dx of [-0.11, 0.11]) cb.box(0.07, 0.1, 0.05, x + dx, 1.63, z, '#5a5a66');
    for (const dx of [-0.28, 0.28]) cb.box(0.08, 0.45, 0.08, x + dx, 1.5, z, '#e8c4a0', { rz: dx * 1.2 });
  }
  cb.flush(crowd);
  crowd.visible = false;
  scene.add(crowd);

  let mineZone = 0, curtainA = 0, t = 0, at = null;
  const zoneOf = (z) => (z > L.walls[0] ? 0 : z > L.walls[1] ? 1 : z > L.walls[2] ? 2 : 3);
  function tick(dt, pos) {
    t += dt;
    if (pos) at = pos;
    if (pos) {
      const mine = zoneOf(pos.z);
      mineZone = mine;
      // Every room's walls stay up: through an open door the rooms beyond are
      // seen whole (Yozi 2026-12-11: "the walls are open, you see it all").
      // The camera never leaves my room (camBlocked), so no wall is in its way.
      faceGroups.forEach((g) => { g.visible = true; });
      frameGroups.forEach((g) => { g.visible = true; });
      lids.forEach((m, i) => { m.visible = i > mine; });
      shut.visible = mine === 1 && !state.open[0];
      doors.forEach((d, i) => { d.hinge.visible = d.lamp.visible = mine <= i; });
    }
    const k = Math.min(1, dt * 4);
    doors.forEach((d, i) => {
      d.a += ((state.open[i] ? 1 : 0) - d.a) * k;
      d.hinge.rotation.y = d.a * 1.75;
      d.lamp.material = state.open[i] ? lampOn : lampOff;
    });
    if (state.posters) state.posters.forEach((q, i) => posterMats[i]?.color.set(POSTER[q.color] || C.cream));
    [state.amp, state.mixer, state.console].forEach((on, i) => { leds[i].material = on ? lampOn : lampOff; });
    state.lights.forEach((m, i) => {
      lenses[i].material.color.set(MIX[m] || MIX[0]);
      pools[i].visible = m > 0;
      if (m > 0) pools[i].material.color.set(MIX[m]);
    });
    if (state.howl >= 0) {
      const p = L.monitors[state.howl];
      howlLed.position.set(p.x, 0.36, p.z + 0.2);
      howlLed.visible = !!at && Math.hypot(at.x - p.x, at.z - p.z) < 1.5 && Math.sin(t * 18) > 0; // (shaking, close up: for those who cannot hear it)
    } else howlLed.visible = false;
    curtainA += ((state.curtain ? 1 : 0) - curtainA) * Math.min(1, dt * 0.8);
    curtain.position.y = curtainA * (H - 0.3);
    crowd.visible = curtainA > 0.05;
    crowd.position.y = state.curtain ? Math.abs(Math.sin(t * 5)) * 0.06 : 0; // (jumping)
  }
  lids.forEach((m, i) => { m.visible = i > 0; });
  tick(1, null);

  // People already here: two at the bar, one at the merch table.
  const visitors = [{ x: -3.4, z: 14.9, ry: Math.PI / 2 }, { x: -4.2, z: 13.9, ry: 0.4 }, { x: -4.6, z: 18.7, ry: Math.PI }];
  for (const v of visitors) block(v.x, v.z, 0.6, 0.6);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    // The camera stays in the room I am in, and on the stage it stays in front of the curtain.
    camBlocked: (x, z) => Math.abs(x) > W / 2 - 0.3 || z < (mineZone === 3 ? -16.9 : zones[mineZone][0] + 0.3) || z > zones[mineZone][1] - 0.3,
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors },
    tick,
    escape: { layout: L, set(next) { Object.assign(state, next); } },
  };
}
