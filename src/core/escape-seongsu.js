// The Seongsu escape room (성수 방탈출): "the night before the pop-up". A
// made-up character brand, BORI, opens its first pop-up tomorrow; the shop
// is set up but not finished. From the street door: the escape café's front
// desk, then three rooms in a row, each behind a door:
//   A the shop          shelf, tables of goods, photo booth, gacha machine,
//                       register, the empty glass case, the neon sign (off)
//                       and the shutter (down: the way out at the end)
//   B the packing room  packing table, label printer, the manager's desk, lockers
//   C the stock room    the shelf of twelve boxes, the neon's switchboard, two levers
// What moves follows the game (escape.set, from game/escape-seongsu-ui.js);
// the rules: core/escape-seongsu-rules.js. Loaded with the room builder
// (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';

export const ROOM_ESCAPE_SEONGSU = { w: 12, d: 34, h: 3.2 };

const W = 12, H = 3.2, Z0 = 17;
const DOOR_W = 1.7, DOOR_H = 2.3;
// Shop colours: a pastel pop-up in front, plain rooms behind.
const C = {
  lobbyFloor: '#d9cbb8', lobbyWall: '#fbf3ea', lobbyCeil: '#3b3430', counter: '#e8a5b8', counterTop: '#fff6f8',
  shopFloor: '#f1e4d6', shopWall: '#fdeff3', shopWall2: '#eef7f5', shopCeil: '#fbf8f4',
  backFloor: '#cfc9c0', backWall: '#eceef0', stockFloor: '#a6a199', stockWall: '#c8c4bc', ceil: '#3a3632',
  door: '#f2f2f2', frame: '#cfc4ba', wood: '#d8b892', woodDark: '#9b7653', white: '#fbfbfb', metal: '#9aa1a8', metalDark: '#5d646b',
  pink: '#ff9ec4', mint: '#7fdcc0', yellow: '#ffd966', sky: '#8cc8ff', violet: '#b9a0ff', kraft: '#c99a63', gold: '#f1c232', cream: '#fff6e9',
  lampOff: '#8a3a3a', lampOn: '#3fd07a', shutter: '#b8bcc2',
};
// Where things are (x, z): the screens use the same places.
export const SEONGSU_LAYOUT = {
  walls: [12, 1, -7], // the three walls across: lobby | A | B | C
  desk: { x: 3.6, z: 14.6 },
  out: { x: 0, z: 13.6 }, // back by the desk, when the game is over
  safe: { x: 0, z: 6.6 }, // (the glass case: where the story is read at the end)
  levers: [{ x: -5.6, z: -9.2 }, { x: 5.6, z: -9.2 }],
  shutterBtn: { x: -5.6, z: 4.3 },
  feet: [-1.5, -0.5, 0.5, 1.5].map((x) => ({ x, z: 4.8 })),
  props: [
    // A, the shop (the puzzles' things first)
    { id: 'shelf', x: 5.4, z: 10 }, { id: 'cart', x: 3.3, z: 10.4 }, { id: 'register', x: 4.6, z: 2.5 },
    { id: 'table1', x: -1.2, z: 9.8 }, { id: 'table2', x: -1.4, z: 2.8 }, { id: 'booth', x: -4.7, z: 2.4 },
    { id: 'gacha', x: 1.6, z: 2.0 }, { id: 'case', x: 0, z: 6.6 }, { id: 'shutter', x: -5.6, z: 6.6 }, { id: 'neon', x: 5.6, z: 6.6 },
    { id: 'door1', x: 0, z: 1.7 },
    { id: 'mannequin', x: 3.6, z: 8.3 }, { id: 'mannequin2', x: 3.6, z: 4.8 }, { id: 'fitting1', x: -5.3, z: 10.9 }, { id: 'fitting2', x: -3.8, z: 10.9 },
    { id: 'plant', x: 5.4, z: 11.5 }, { id: 'bags', x: 5.4, z: 4.0 }, { id: 'mirror', x: -5.8, z: 9.1 }, { id: 'standee', x: 1.7, z: 11.2 },
    { id: 'balloons', x: -1.9, z: 11.6 },
    // the lobby: the record board (the frame's: the three fastest teams and my rank)
    { id: 'board', x: -5.7, z: 13.1 },
    // B, the packing room
    { id: 'packing', x: 2.4, z: -2.6 }, { id: 'printer', x: 4.9, z: -0.8 }, { id: 'mdesk', x: -3.4, z: -2.3 },
    { id: 'lockers', x: -5.5, z: -5.2 }, { id: 'aprons', x: 5.3, z: -5.6 }, { id: 'staffboard', x: -5.8, z: -0.3 },
    { id: 'snacks', x: 3.2, z: -6.2 }, { id: 'water', x: 1.2, z: -6.3 }, { id: 'bubble', x: 5.4, z: -3.4 }, { id: 'door2', x: 0, z: -6.3 },
    // C, the stock room
    { id: 'stock', x: 0, z: -15.6 }, { id: 'panel', x: -5.6, z: -11.6 }, { id: 'truck', x: 4.6, z: -13.2 }, { id: 'ladder', x: 5.5, z: -15.8 },
    { id: 'pallets', x: -4.3, z: -15.2 }, { id: 'tank', x: -5.4, z: -13.8 }, { id: 'fallen', x: 2.4, z: -11.0 }, { id: 'seasonbox', x: -2.4, z: -9.2 },
  ],
};

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const signTexture = (lines, bg, w = 1024, h = 256) => canvasTexture(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const [text, y, font, color] of lines) { g.fillStyle = color; g.font = font; g.fillText(text, w / 2, y, w - 40); }
});
// The neon letters, off (dim tubes) or on (glowing).
const neonTexture = (on) => canvasTexture(1024, 384, (g, w, h) => {
  g.fillStyle = '#2b2430'; g.fillRect(0, 0, w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 230px system-ui, sans-serif';
  if (on) { g.shadowColor = '#ff5fa2'; g.shadowBlur = 40; }
  g.lineWidth = 14; g.strokeStyle = on ? '#ff8cc0' : '#6b5560';
  g.strokeText('BORI', w / 2, h / 2 - 10);
  g.fillStyle = on ? '#fff0f7' : '#3d3239';
  g.fillText('BORI', w / 2, h / 2 - 10);
  g.shadowBlur = 0;
  g.font = '700 46px system-ui, sans-serif';
  g.fillStyle = on ? '#9ff0ff' : '#4a4650';
  g.fillText('♥ POP-UP STORE ♥', w / 2, h - 40);
});
// Outside the shutter: the street in the morning, people waiting.
const streetTexture = () => canvasTexture(512, 256, (g, w, h) => {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#9fd3ff'); sky.addColorStop(0.6, '#fff1d6');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffd56b'; g.beginPath(); g.arc(w * 0.8, h * 0.25, 26, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c9b8a6'; g.fillRect(0, h * 0.72, w, h * 0.28);
  for (let i = 0; i < 9; i++) {
    const x = 30 + i * 52, c = ['#ff9ec4', '#8cc8ff', '#7fdcc0', '#ffd966', '#b9a0ff'][i % 5];
    g.fillStyle = c; g.fillRect(x - 12, h * 0.55, 24, 52);
    g.fillStyle = '#f2c9a5'; g.beginPath(); g.arc(x, h * 0.5, 13, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2c25'; g.fillRect(x - 13, h * 0.46, 26, 6);
  }
});

export function buildEscapeSeongsu(store, ROOM, EXIT) {
  const L = SEONGSU_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#211d1f');
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7a72, 1.35), new THREE.AmbientLight(0xfff2e8, 0.5));
  for (const [z, power, color] of [[14.5, 12, 0xfff0d8], [9, 12, 0xffffff], [4, 12, 0xffffff], [-3, 9, 0xf4f6ff], [-12, 9, 0xe8f0ff]]) {
    const lamp = new THREE.PointLight(color, power, 16);
    lamp.position.set(0, H - 0.4, z);
    scene.add(lamp);
  }
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();
  const zones = [[12, Z0], [1, 12], [-7, 1], [-Z0, -7]];
  const floors = [C.lobbyFloor, C.shopFloor, C.backFloor, C.stockFloor];
  const walls = [C.lobbyWall, C.shopWall, C.backWall, C.stockWall];
  zones.forEach(([z1, z2], i) => {
    const zc = (z1 + z2) / 2, len = z2 - z1;
    b.add(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2), floors[i], 0, 0, zc);
    b.add(new THREE.PlaneGeometry(W, len).rotateX(Math.PI / 2), i === 1 ? C.shopCeil : i ? C.ceil : C.lobbyCeil, 0, H, zc);
    b.add(new THREE.PlaneGeometry(len, H), i === 1 ? C.shopWall2 : walls[i], -W / 2, H / 2, zc, { ry: Math.PI / 2 });
    b.add(new THREE.PlaneGeometry(len, H), walls[i], W / 2, H / 2, zc, { ry: -Math.PI / 2 });
  });
  // The shop floor: pale planks; the stock room: painted lines.
  for (let z = 1.5; z < 12; z += 1) b.box(W, 0.003, 0.02, 0, 0.002, z, '#e4d3c2');
  for (const x of [-3.2, 3.2]) b.box(0.08, 0.003, 9.6, x, 0.002, -12, '#e7c84a');
  b.add(new THREE.PlaneGeometry(W, H), C.lobbyWall, 0, H / 2, Z0, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(W, H), C.stockWall, 0, H / 2, -Z0);
  b.add(new THREE.PlaneGeometry(2, 2.4), '#d9e8ef', EXIT.x, 1.2, Z0 - 0.03, { ry: Math.PI }); // the door you came in by

  // The walls across, each face turned to its own room. All stay up: through an
  // open door the rooms beyond are seen whole (Yozi 2026-12-11, in Hongdae: "the
  // walls are open, you see it all"); the camera never leaves my room (camBlocked).
  const faces = zones.map(() => new Batch());
  const frames = L.walls.map(() => new Batch());
  const side = (W - DOOR_W) / 2;
  L.walls.forEach((z, i) => {
    const south = faces[i], north = faces[i + 1], cs = walls[i], cn = walls[i + 1];
    for (const sx of [-1, 1]) {
      const x = sx * (DOOR_W / 2 + side / 2);
      south.add(new THREE.PlaneGeometry(side, H), cs, x, H / 2, z + 0.06);
      north.add(new THREE.PlaneGeometry(side, H), cn, x, H / 2, z - 0.06, { ry: Math.PI });
      block(x, z, side, 0.3);
      frames[i].box(0.1, DOOR_H, 0.2, sx * (DOOR_W / 2 + 0.05), DOOR_H / 2, z, C.frame);
    }
    south.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cs, 0, (H + DOOR_H) / 2, z + 0.06);
    north.add(new THREE.PlaneGeometry(DOOR_W, H - DOOR_H), cn, 0, (H + DOOR_H) / 2, z - 0.06, { ry: Math.PI });
    frames[i].box(DOOR_W + 0.2, 0.1, 0.2, 0, DOOR_H + 0.05, z, C.frame);
  });
  const lids = zones.map(([z1, z2]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#211d1f' }));
    m.position.set(0, H + 0.02, (z1 + z2) / 2);
    scene.add(m);
    return m;
  });
  const frameGroups = frames.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });
  for (const f of faces) { const g = new THREE.Group(); f.flush(g); scene.add(g); }

  // --- The front desk -----------------------------------------------------
  b.box(0.7, COUNTER_H - 0.05, 3.2, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.counter);
  b.box(0.86, 0.05, 3.4, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.counterTop);
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.4);
  b.box(2.4, 0.42, 0.5, -4, 0.21, Z0 - 0.5, C.wood);
  block(-4, Z0 - 0.5, 2.5, 0.6);
  // The record board (the frame shows the night's fastest teams when it is looked into).
  b.box(0.04, 1.1, 1.3, -W / 2 + 0.03, 1.65, 13.1, '#2b2430');
  b.box(0.05, 0.14, 1.1, -W / 2 + 0.05, 2.05, 13.1, C.yellow);
  for (const [i, c] of [C.yellow, C.white, C.pink].entries()) b.box(0.05, 0.1, 0.9 - i * 0.15, -W / 2 + 0.05, 1.78 - i * 0.22, 13.1, c);
  // A wall of BORI posters by the bench.
  for (const [z, c] of [[14.6, C.mint], [15.8, C.yellow]]) {
    b.box(0.02, 1.0, 0.8, -W / 2 + 0.03, 1.7, z, C.white);
    b.add(new THREE.CircleGeometry(0.26, 18), c, -W / 2 + 0.05, 1.78, z, { ry: Math.PI / 2 });
  }

  // --- A, the shop --------------------------------------------------------
  // The shelf on the east wall: three tiers (the plushies go on the middle one).
  {
    const { x, z } = L.props[0];
    b.box(0.6, 2.0, 2.4, x + 0.15, 1.0, z, C.white);
    for (const y of [0.45, 1.05, 1.65]) b.box(0.62, 0.04, 2.3, x + 0.1, y, z, C.wood);
    for (let i = 0; i < 6; i++) b.box(0.18, 0.18, 0.18, x + 0.2, 1.76, z - 0.9 + i * 0.36, [C.pink, C.sky, C.mint][i % 3]); // (boxed goods up top)
    block(x + 0.15, z, 0.7, 2.5);
  }
  // The cart of plushies beside it.
  b.box(0.9, 0.06, 0.6, 3.3, 0.55, 10.4, C.metal);
  b.box(0.9, 0.3, 0.6, 3.3, 0.72, 10.4, C.metalDark, { sx: 1, sy: 1, sz: 1 });
  for (const [dx, dz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8).rotateZ(Math.PI / 2), '#333', 3.3 + dx, 0.06, 10.4 + dz);
  block(3.3, 10.4, 1, 0.7);
  // Two tables of goods (their price tags hang off the front).
  const goods = (x, z, cols) => {
    b.box(1.6, 0.06, 0.8, x, 0.74, z, C.wood);
    for (const [dx, dz] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) b.box(0.05, 0.72, 0.05, x + dx, 0.36, z + dz, C.woodDark);
    cols.forEach((c, i) => {
      b.box(0.24, 0.18 + (i % 2) * 0.08, 0.22, x - 0.54 + i * 0.36, 0.86 + (i % 2) * 0.04, z, c);
      b.box(0.12, 0.08, 0.005, x - 0.54 + i * 0.36, 0.6, z + 0.405, C.white); // (the tag)
    });
    block(x, z, 1.7, 0.9);
  };
  goods(-1.2, 9.8, [C.pink, '#c99a63', C.white, C.mint]);
  goods(-1.4, 2.8, [C.yellow, C.sky, C.violet, C.pink]);
  // The photo booth: a box with a curtain, open to the east.
  {
    const x = -4.7, z = 2.4;
    b.box(1.6, 2.3, 0.06, x, 1.15, z - 0.9, C.pink); b.box(1.6, 2.3, 0.06, x, 1.15, z + 0.9, C.pink);
    b.box(0.06, 2.3, 1.8, x - 0.8, 1.15, z, C.pink); b.box(1.7, 0.06, 1.9, x, 2.3, z, C.pink);
    b.box(0.04, 1.2, 0.5, x + 0.8, 1.6, z - 0.62, C.white); // (the curtain, drawn back)
    b.box(0.04, 1.9, 1.7, x - 0.76, 1.1, z, '#3a2e45'); // the dark backdrop the flash shows things on
    b.box(0.3, 0.3, 0.2, x - 0.6, 1.5, z - 0.6, '#222'); // the camera
    b.box(0.5, 0.4, 0.4, x + 0.95, 0.9, z + 0.9, C.white); // the print slot outside
    for (const dz of [-0.9, 0.9]) block(x, z + dz, 1.7, 0.15);
    block(x - 0.8, z, 0.15, 1.9);
  }
  // The gacha machine: a red stand, a clear dome of capsules.
  b.box(0.6, 0.9, 0.6, 1.6, 0.45, 2.0, '#e8505b');
  b.add(new THREE.SphereGeometry(0.34, 18, 12), '#dff4ff', 1.6, 1.22, 2.0, { basic: true });
  for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.07, 8, 6), [C.pink, C.yellow, C.sky, C.mint][i % 4], 1.6 + Math.cos(i * 2.1) * 0.18, 1.06 + (i % 3) * 0.08, 2.0 + Math.sin(i * 2.1) * 0.18);
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12).rotateX(Math.PI / 2), '#f4f4f4', 1.6, 0.62, 2.31);
  block(1.6, 2.0, 0.7, 0.7);
  // The register counter.
  b.box(1.8, 0.95, 0.7, 4.6, 0.475, 2.5, C.white);
  b.box(1.9, 0.04, 0.8, 4.6, 0.97, 2.5, C.pink);
  b.box(0.42, 0.22, 0.36, 4.3, 1.1, 2.5, '#3a3a3a');
  b.box(0.36, 0.2, 0.03, 4.3, 1.32, 2.36, '#6fd6ff', { basic: true });
  block(4.6, 2.5, 1.9, 0.8);
  // The glass case in the middle: a white plinth, a glass box (the figure goes in it).
  b.box(0.8, 1.0, 0.8, 0, 0.5, 6.6, C.white);
  b.box(0.9, 0.04, 0.9, 0, 1.0, 6.6, C.gold);
  block(0, 6.6, 0.9, 0.9);
  // Footprint stickers in front of it.
  for (const f of L.feet) {
    b.add(new THREE.CircleGeometry(0.22, 16).rotateX(-Math.PI / 2), C.pink, f.x, 0.004, f.z);
    for (const dx of [-0.07, 0.07]) b.add(new THREE.CircleGeometry(0.05, 10).rotateX(-Math.PI / 2), C.white, f.x + dx, 0.006, f.z - 0.05);
  }
  // Mannequins (one has a coat with pockets).
  for (const [x, z, c] of [[3.6, 8.3, C.sky], [3.6, 4.8, C.yellow]]) {
    b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), C.metalDark, x, 0.02, z);
    b.box(0.04, 0.9, 0.04, x, 0.47, z, C.metalDark);
    b.add(new THREE.CylinderGeometry(0.2, 0.17, 0.6, 12), c, x, 1.2, z);
    b.add(new THREE.SphereGeometry(0.13, 12, 10), '#f4e6dc', x, 1.66, z);
    block(x, z, 0.5, 0.5);
  }
  // Two fitting rooms in the south-west corner, curtains open to the north.
  for (const x of [-5.3, -3.8]) {
    b.box(0.05, 2.2, 1.2, x - 0.7, 1.1, 11.2, C.white); b.box(0.05, 2.2, 1.2, x + 0.7, 1.1, 11.2, C.white);
    b.box(0.4, 1.9, 0.04, x - 0.5, 1.15, 10.62, C.violet);
    b.box(0.5, 0.3, 0.3, x, 0.15, 11.6, C.wood); // (a stool)
    block(x - 0.7, 11.2, 0.1, 1.2); block(x + 0.7, 11.2, 0.1, 1.2);
  }
  b.box(0.04, 1.6, 0.8, -W / 2 + 0.03, 1.2, 9.1, '#dbeaf0', { basic: true }); // the mirror
  b.add(new THREE.CylinderGeometry(0.25, 0.2, 0.4, 12), C.white, 5.4, 0.2, 11.5); // the plant
  b.add(new THREE.SphereGeometry(0.42, 12, 10), '#5aa66a', 5.4, 0.85, 11.5);
  block(5.4, 11.5, 0.6, 0.6);
  for (let i = 0; i < 4; i++) b.box(0.4, 0.45, 0.14, 5.4, 0.23 + i * 0.03, 3.8 + i * 0.16, [C.pink, C.white, C.mint, C.pink][i]); // shopping bags
  block(5.4, 4.0, 0.5, 0.8);
  b.box(0.9, 1.6, 0.05, 1.7, 0.8, 11.2, C.yellow); // the GRAND OPEN standee
  block(1.7, 11.2, 0.9, 0.2);
  // A balloon arch round the door from the desk.
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    b.add(new THREE.SphereGeometry(0.16, 10, 8), [C.pink, C.white, C.sky][i % 3], -Math.cos(a) * 1.15, 0.3 + Math.sin(a) * 2.2, 11.8);
  }
  // The shutter's housing on the west wall, its button beside it.
  b.box(0.2, 0.3, 3.8, -W / 2 + 0.1, 2.75, 6.6, C.metalDark);
  b.box(0.12, 0.3, 0.2, -W / 2 + 0.06, 1.2, L.shutterBtn.z, '#333');

  // --- B, the packing room ------------------------------------------------
  b.box(2.4, 0.06, 1.0, 2.4, 0.86, -2.6, C.white);
  for (const [dx, dz] of [[-1.1, -0.42], [1.1, -0.42], [-1.1, 0.42], [1.1, 0.42]]) b.box(0.05, 0.84, 0.05, 2.4 + dx, 0.42, -2.6 + dz, C.metal);
  for (let i = 0; i < 4; i++) b.box(0.36, 0.26, 0.3, 1.65 + i * 0.5, 1.02, -2.6, C.kraft);
  b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), '#d8a24a', 3.4, 0.92, -2.95);
  block(2.4, -2.6, 2.5, 1.1);
  for (let i = 0; i < 3; i++) b.box(0.6, 0.4, 0.5, 1.0 + i * 0.1, 0.2 + i * 0.4, -4.0, C.kraft, { ry: i * 0.2 }); // stacked flat boxes
  block(1.1, -4.0, 0.8, 0.7);
  b.box(0.6, 0.7, 0.5, 4.9, 0.35, -0.8, C.metal); // the label printer's stand
  b.box(0.4, 0.22, 0.3, 4.9, 0.81, -0.8, '#444');
  block(4.9, -0.8, 0.7, 0.6);
  b.box(1.6, 0.05, 0.8, -3.4, 0.75, -2.3, C.wood); // the manager's desk
  for (const [dx, dz] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) b.box(0.05, 0.74, 0.05, -3.4 + dx, 0.37, -2.3 + dz, C.woodDark);
  b.box(0.5, 0.02, 0.34, -3.6, 0.79, -2.3, '#333'); b.box(0.5, 0.32, 0.02, -3.6, 0.95, -2.47, '#333', { rx: -0.2 }); // a laptop
  b.add(new THREE.CylinderGeometry(0.05, 0.04, 0.11, 10), C.white, -2.9, 0.83, -2.2);
  b.box(0.5, 0.45, 0.5, -3.4, 0.23, -1.6, '#444');
  block(-3.4, -2.3, 1.7, 0.9);
  for (let i = 0; i < 4; i++) b.box(0.45, 1.9, 0.5, -W / 2 + 0.26, 0.95, -6.1 + i * 0.5, i % 2 ? C.sky : C.mint); // lockers
  block(-W / 2 + 0.3, -5.35, 0.6, 2.1);
  b.box(0.05, 1.7, 0.05, 5.3, 0.85, -5.6, C.metalDark); b.box(0.7, 0.05, 0.05, 5.3, 1.65, -5.6, C.metalDark); // the coat rack, aprons on it
  for (const dx of [-0.25, 0.25]) b.box(0.3, 0.7, 0.05, 5.3 + dx, 1.25, -5.6, C.pink);
  block(5.3, -5.6, 0.6, 0.4);
  b.box(0.03, 1.0, 1.4, -W / 2 + 0.03, 1.6, -0.3, '#c99a63'); // the cork board
  for (let i = 0; i < 5; i++) b.box(0.035, 0.22, 0.22, -W / 2 + 0.04, 1.4 + (i % 2) * 0.35, -0.8 + i * 0.25, [C.yellow, C.pink, C.white][i % 3]);
  b.box(0.7, 0.5, 0.5, 3.2, 0.25, -6.2, C.kraft); // snacks
  b.add(new THREE.CylinderGeometry(0.18, 0.18, 1.1, 12), '#bfe3ff', 1.2, 0.55, -6.3); // water
  block(3.2, -6.2, 0.8, 0.6); block(1.2, -6.3, 0.5, 0.5);
  b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14).rotateX(Math.PI / 2), '#e6f2f8', 5.4, 0.3, -3.4); // bubble wrap
  block(5.4, -3.4, 0.7, 0.95);

  // --- C, the stock room --------------------------------------------------
  // The shelf of boxes on the north wall: three rows of four (row 0 at the top).
  const BOXES = [];
  {
    const z = -16.4;
    for (const x of [-2.7, 2.7]) b.box(0.06, 2.4, 0.7, x, 1.2, z, C.metalDark);
    for (const y of [0.2, 1.0, 1.8]) b.box(5.4, 0.05, 0.7, 0, y, z, C.metal);
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
      const x = -1.95 + col * 1.3, y = [1.8, 1.0, 0.2][row] + 0.28;
      b.box(0.9, 0.52, 0.55, x, y, z, C.kraft);
      BOXES.push({ x, y, z: z + 0.28 });
    }
    block(0, z, 5.5, 0.8);
  }
  // The switchboard for the neon on the west wall.
  b.box(0.16, 1.0, 1.2, -W / 2 + 0.08, 1.4, -11.6, C.metalDark);
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10).rotateZ(Math.PI / 2), '#111', -W / 2 + 0.17, 1.55, -12.0 + i * 0.27);
  block(-W / 2 + 0.2, -11.6, 0.4, 1.3);
  b.box(0.9, 0.06, 0.5, 4.6, 0.12, -13.2, C.metalDark); b.box(0.06, 1.2, 0.5, 4.17, 0.7, -13.2, C.metalDark); // the hand truck
  block(4.6, -13.2, 1, 0.6);
  b.box(0.06, 2.6, 0.5, 5.6, 1.3, -15.8, C.metal, { rz: 0.15 }); // a ladder against the wall
  b.box(1.2, 0.14, 1.0, -4.3, 0.07, -15.2, C.wood); b.box(1.2, 0.14, 1.0, -4.3, 0.21, -15.2, C.wood); // pallets
  block(-4.3, -15.2, 1.3, 1.1);
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 1.2, 12), '#7dbfe8', -5.4, 0.6, -13.8); // a helium tank
  block(-5.4, -13.8, 0.4, 0.4);
  b.add(new THREE.CylinderGeometry(0.17, 0.2, 0.6, 12).rotateZ(Math.PI / 2), C.mint, 2.4, 0.2, -11.0); // a mannequin, fallen over
  b.add(new THREE.SphereGeometry(0.13, 10, 8), '#f4e6dc', 2.0, 0.14, -11.0);
  block(2.4, -11.0, 0.9, 0.5);
  b.box(0.8, 0.6, 0.6, -2.4, 0.3, -9.2, '#c8102e'); b.box(0.82, 0.1, 0.1, -2.4, 0.62, -9.2, '#2a7a40'); // last season's Christmas box
  block(-2.4, -9.2, 0.9, 0.7);

  // --- More to look at (Yozi 2026-12-11: "the details are a bit lower"): on the
  // walls and along them only, nothing in the way and nothing hung high in the
  // middle of a room (the camera).
  // Lights along both long walls, a rug, bunting, wall shelves of goods.
  zones.forEach(([z1, z2], zi) => {
    for (let z = z1 + 1.2; z < z2 - 0.6; z += 2.2) for (const sx of [-1, 1]) {
      b.box(0.12, 0.08, 0.3, sx * (W / 2 - 0.25), H - 0.06, z, '#2b2430');
      b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 10), zi === 3 ? '#555' : C.white, sx * (W / 2 - 0.35), H - 0.18, z);
      b.add(new THREE.CircleGeometry(0.05, 10).rotateX(Math.PI / 2), '#fff3c4', sx * (W / 2 - 0.35), H - 0.265, z, { basic: true });
    }
  });
  b.add(new THREE.CircleGeometry(1.4, 28).rotateX(-Math.PI / 2), C.white, 0, 0.003, 6.6); // the rug round the case, white-edged
  b.add(new THREE.CircleGeometry(1.32, 28).rotateX(-Math.PI / 2), '#ffd6e6', 0, 0.004, 6.6);
  for (let i = 0; i < 18; i++) { // bunting along the shop's east wall
    const z = 11.4 - i * 0.55;
    if (Math.abs(z - L.desk.z) < 2) continue;
    b.add(new THREE.CylinderGeometry(0.12, 0, 0.22, 3), [C.pink, C.mint, C.yellow, C.sky][i % 4], W / 2 - 0.06, 2.55 - Math.sin((i % 6) / 5 * Math.PI) * 0.12, z);
  }
  for (const z of [9.0, 7.0]) { // two wall shelves of small goods by the mannequins
    b.box(0.3, 0.04, 1.4, W / 2 - 0.15, 1.75, z, C.wood);
    for (let i = 0; i < 5; i++) b.box(0.16, 0.14 + (i % 2) * 0.06, 0.16, W / 2 - 0.15, 1.85 + (i % 2) * 0.03, z - 0.56 + i * 0.28, [C.pink, C.white, C.sky, C.mint, C.yellow][(i + (z > 8 ? 0 : 2)) % 5]);
  }
  for (let i = 0; i < 4; i++) { // tote bags on hooks by the fitting rooms
    const x = -2.6 + i * 0.35;
    b.box(0.05, 0.05, 0.05, x, 1.95, 11.92, C.metalDark);
    b.box(0.28, 0.34, 0.03, x, 1.62, 11.9, [C.cream, C.pink, C.mint, C.white][i]);
    b.box(0.02, 0.2, 0.01, x, 1.86, 11.9, '#333');
  }
  // The GRAND OPEN standee's stars, the balloon arch's ribbons, a little clock over the register.
  for (let i = 0; i < 5; i++) b.add(new THREE.CircleGeometry(0.09, 5), C.white, 1.45 + (i % 3) * 0.25, 1.1 + ((i / 3) | 0) * 0.35 + (i % 2) * 0.1, 11.17, { ry: Math.PI });
  for (const sx of [-1, 1]) b.box(0.02, 0.8, 0.02, sx * 1.2, 0.4, 11.8, C.pink);
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20).rotateZ(Math.PI / 2), C.white, W / 2 - 0.04, 2.1, 2.5);
  for (const a of [0, 2.1]) b.box(0.01, 0.15, 0.015, W / 2 - 0.08, 2.1 + Math.cos(a) * 0.06, 2.5 + Math.sin(a) * 0.06, '#333', { rx: a });
  // The lobby: a clock, a plant in each corner, cushions on the bench, a BORI mat at the door.
  for (const [x, z] of [[5.5, Z0 - 0.4], [-5.6, L.walls[0] + 0.5]]) { b.add(new THREE.CylinderGeometry(0.2, 0.16, 0.36, 12), C.white, x, 0.18, z); b.add(new THREE.SphereGeometry(0.32, 10, 8), '#5aa66a', x, 0.7, z); block(x, z, 0.45, 0.45); }
  [C.pink, C.mint, C.yellow].forEach((c, i) => b.box(0.5, 0.12, 0.4, -4.7 + i * 0.7, 0.48, Z0 - 0.5, c));
  b.box(1.4, 0.01, 0.8, 0, 0.004, L.walls[0] + 1.2, '#ff9ec4');
  b.add(new THREE.CircleGeometry(0.2, 16).rotateX(-Math.PI / 2), C.white, 0, 0.011, L.walls[0] + 1.2);
  // B: a shelf of supplies on the east wall, ribbon rolls and a tape gun on the table, a clock, a schedule.
  b.box(0.35, 0.04, 2.0, W / 2 - 0.18, 1.9, -5.0, C.metal);
  b.box(0.35, 0.04, 2.0, W / 2 - 0.18, 2.35, -5.0, C.metal);
  for (let i = 0; i < 6; i++) b.box(0.26, 0.3, 0.28, W / 2 - 0.18, 2.07 + (i % 2) * 0.45, -5.7 + (i >> 1) * 0.65, i % 3 ? C.kraft : C.white);
  for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 14).rotateX(Math.PI / 2), [C.pink, C.mint, C.yellow][i], 1.5 + i * 0.2, 0.96, -2.95);
  b.box(0.12, 0.14, 0.24, 2.9, 0.96, -2.25, '#e8505b'); // the tape gun
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20).rotateX(Math.PI / 2), C.white, 0, 2.3, L.walls[1] - 0.09);
  b.box(1.4, 0.8, 0.02, -2.6, 1.6, L.walls[2] + 0.08, C.white); // the schedule board
  for (let i = 0; i < 4; i++) b.box(1.2, 0.05, 0.01, -2.6, 1.85 - i * 0.16, L.walls[2] + 0.095, [C.pink, C.sky, C.mint, C.yellow][i]);
  // C: boxes stacked along the east wall, caution tape on the floor, an extinguisher, bare bulbs.
  for (let i = 0; i < 6; i++) b.box(0.7, 0.5, 0.6, W / 2 - 0.45, 0.25 + (i % 2) * 0.5, -10.4 - (i >> 1) * 0.7, C.kraft, { ry: (i % 3) * 0.06 });
  block(W / 2 - 0.45, -11.1, 0.8, 2.2);
  for (let i = 0; i < 10; i++) b.box(0.25, 0.004, 0.08, -2.4 + i * 0.5, 0.004, -15.1, i % 2 ? '#222' : '#f5c518', { ry: 0.6 });
  b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 12), '#c8102e', -W / 2 + 0.2, 0.25, -9.6);
  b.box(0.3, 0.05, 0.05, -W / 2 + 0.25, 1.2, -9.6, '#333');
  for (const z of [-10, -14]) for (const x of [-5.2, 5.2]) { b.box(0.01, 0.4, 0.01, x, H - 0.2, z, '#333'); b.add(new THREE.SphereGeometry(0.07, 10, 8), '#fff3c4', x, H - 0.45, z, { basic: true }); }
  b.box(W - 0.4, 0.12, 0.12, 0, H - 0.25, -16.8, '#8a9098'); // a pipe along the back wall

  b.flush(scene);

  // Signs: over the desk, over the door in.
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshBasicMaterial({ map: signTexture([
    ['팝업 오픈 전야', 92, '900 100px system-ui, sans-serif', '#ff5fa2'],
    ['ESCAPE ROOM · THE NIGHT BEFORE THE POP-UP', 202, '700 44px system-ui, sans-serif', '#ffffff'],
  ], '#2b2430') }));
  sign.position.set(W / 2 - 0.04, 2.6, L.desk.z);
  sign.rotation.y = -Math.PI / 2;
  scene.add(sign);
  const over = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.36), new THREE.MeshBasicMaterial({ map: signTexture([['BORI ♥ STAFF ONLY', 64, '900 64px system-ui, sans-serif', '#ff5fa2']], '#fff6f8', 512, 128) }));
  over.position.set(0, DOOR_H + 0.4, L.walls[0] + 0.08);
  frameGroups[0].add(over);
  // The neon (off until the switchboard is wired and the lever pulled).
  const neonOff = new THREE.MeshBasicMaterial({ map: neonTexture(false) }), neonOn = new THREE.MeshBasicMaterial({ map: neonTexture(true) });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.98), neonOff);
  neon.position.set(W / 2 - 0.04, 2.0, 6.6);
  neon.rotation.y = -Math.PI / 2;
  scene.add(neon);
  const neonGlow = new THREE.PointLight(0xff6fb0, 0, 6);
  neonGlow.position.set(W / 2 - 1, 2, 6.6);
  scene.add(neonGlow);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- What moves ---------------------------------------------------------
  const state = { open: [false, false, false], shelf: null, cart: true, figure: false, held: false, neon: false, power: false, levers: [false, false], shutter: false, box: -1 };
  const lampOff = new THREE.MeshBasicMaterial({ color: C.lampOff }), lampOn = new THREE.MeshBasicMaterial({ color: C.lampOn });
  const doorMat = new THREE.MeshLambertMaterial({ color: C.door });
  const doors = L.walls.map((z, i) => {
    const hinge = new THREE.Group();
    hinge.position.set(-DOOR_W / 2, 0, z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.08), doorMat);
    leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshLambertMaterial({ color: C.gold }));
    knob.position.set(DOOR_W - 0.18, 1.05, 0.08);
    hinge.add(leaf, knob);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lampOff);
    lamp.position.set(DOOR_W / 2 + 0.35, DOOR_H + 0.1, z + 0.12);
    scene.add(hinge, lamp);
    block(0, z, DOOR_W, 0.3, () => state.open[i]);
    return { hinge, lamp, a: 0 };
  });
  // Plushies: five on the cart until the shelf is done, then four on the shelf.
  const plushGeo = new THREE.SphereGeometry(0.13, 12, 10);
  const plushMat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const cartPlush = ['pink', 'mint', 'yellow', 'sky', 'violet'].map((c, i) => {
    const m = new THREE.Mesh(plushGeo, plushMat(C[c]));
    m.position.set(3.0 + (i % 3) * 0.3, 1.0, 10.25 + Math.floor(i / 3) * 0.3);
    scene.add(m);
    return m;
  });
  const shelfPlush = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(plushGeo, plushMat(C.pink));
    m.position.set(L.props[0].x + 0.05, 1.2, L.props[0].z - 0.84 + i * 0.56);
    m.visible = false;
    scene.add(m);
    return m;
  });
  // The golden BORI: in the case once placed.
  const figure = new THREE.Group();
  const gold = new THREE.MeshLambertMaterial({ color: C.gold, emissive: '#5a4300' });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), gold);
  body.position.y = 0.16;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), gold);
  head.position.set(0, 0.36, 0.03);
  const ears = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), gold); e.scale.set(1, 1.6, 0.6); e.position.set(s * 0.09, 0.45, 0); return e; });
  figure.add(body, head, ...ears);
  figure.position.set(0, 1.02, 6.6);
  figure.visible = false;
  scene.add(figure);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.7, 0.78), new THREE.MeshLambertMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.25, depthWrite: false }));
  glass.position.set(0, 1.37, 6.6);
  scene.add(glass);
  // The opened box on the stock shelf (once found): its lid up.
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.55), new THREE.MeshLambertMaterial({ color: '#b0864f' }));
  lid.visible = false;
  scene.add(lid);
  // Levers on the stock room's two walls.
  const levers = L.levers.map((p, i) => {
    const g = new THREE.Group();
    const s = Math.sign(p.x);
    g.position.set(s * (W / 2 - 0.08), 1.25, p.z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.6, 0.36), new THREE.MeshLambertMaterial({ color: C.metalDark }));
    const arm = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.05), new THREE.MeshLambertMaterial({ color: C.metal }));
    rod.position.set(-s * 0.28, 0.2, 0);
    rod.rotation.z = s * 0.9;
    const grip = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshLambertMaterial({ color: '#ff5fa2' }));
    grip.position.set(-s * 0.46, 0.36, 0);
    arm.add(rod, grip);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampOff);
    lamp.position.set(-s * 0.02, 0.5, 0);
    g.add(box, arm, lamp);
    scene.add(g);
    return { arm, lamp, s, a: 0, i };
  });
  // The shutter: slats that roll up into the housing; the street behind it.
  const shutter = new THREE.Group();
  for (let i = 0; i < 13; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.19, 3.6), new THREE.MeshLambertMaterial({ color: i % 2 ? C.shutter : '#a9aeb5' }));
    slat.position.set(0, 0.1 + i * 0.2, 0);
    shutter.add(slat);
  }
  shutter.position.set(-W / 2 + 0.06, 0, 6.6);
  scene.add(shutter);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), new THREE.MeshBasicMaterial({ map: streetTexture() }));
  street.position.set(-W / 2 + 0.01, 1.3, 6.6);
  street.rotation.y = Math.PI / 2;
  scene.add(street);
  const morning = new THREE.PointLight(0xfff0c8, 0, 9);
  morning.position.set(-W / 2 + 1, 1.8, 6.6);
  scene.add(morning);
  block(-W / 2 + 0.1, 6.6, 0.3, 3.6); // (a wall either way: the shutter is the way out only in the story)
  const shut = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), doorMat);
  shut.position.set(0, DOOR_H / 2, L.walls[0] - 0.07);
  shut.rotation.y = Math.PI;
  shut.visible = false;
  scene.add(shut);

  let mineZone = 0, shutA = 0, neonT = 0, lastShelf = '';
  const zoneOf = (z) => (z > L.walls[0] ? 0 : z > L.walls[1] ? 1 : z > L.walls[2] ? 2 : 3);
  function tick(dt, pos) {
    if (pos) {
      const mine = zoneOf(pos.z);
      mineZone = mine;
      lids.forEach((m, i) => { m.visible = i > mine; });
      shut.visible = mine === 1 && !state.open[0];
    }
    const k = Math.min(1, dt * 4);
    doors.forEach((d, i) => {
      d.a += ((state.open[i] ? 1 : 0) - d.a) * k;
      d.hinge.rotation.y = d.a * 1.75;
      d.lamp.material = state.open[i] ? lampOn : lampOff;
    });
    const sh = state.shelf ? state.shelf.join() : '';
    if (sh !== lastShelf) {
      lastShelf = sh;
      shelfPlush.forEach((m, i) => { m.visible = !!state.shelf; if (state.shelf?.[i]) m.material.color.set(C[state.shelf[i]] || C.pink); });
    }
    cartPlush.forEach((m, i) => { m.visible = state.cart || (state.shelf && !state.shelf.includes(['pink', 'mint', 'yellow', 'sky', 'violet'][i])); });
    figure.visible = state.figure;
    if (state.figure) figure.rotation.y += dt * 0.8;
    for (const l of levers) {
      l.a += ((state.levers[l.i] ? 1 : 0) - l.a) * Math.min(1, dt * 8);
      l.arm.rotation.z = -l.s * l.a * 1.1;
      l.lamp.material = state.power ? lampOn : lampOff;
    }
    // The neon flickers on, letter by letter as it warms.
    neonT = state.neon ? neonT + dt : 0;
    const lit = state.neon && (neonT > 1.2 || Math.sin(neonT * 40) > 0.2);
    neon.material = lit ? neonOn : neonOff;
    neonGlow.intensity = lit ? 3 : 0;
    shutA += ((state.shutter ? 1 : 0) - shutA) * Math.min(1, dt * 1.2);
    shutter.position.y = shutA * 2.5;
    shutter.scale.y = 1 - shutA * 0.9;
    street.visible = shutA > 0.02;
    morning.intensity = shutA * 6;
    if (state.box >= 0) {
      const q = BOXES[state.box];
      lid.position.set(q.x, q.y + 0.3, q.z - 0.1);
      lid.rotation.x = -1.2;
      lid.visible = true;
    } else lid.visible = false;
  }
  lids.forEach((m, i) => { m.visible = i > 0; });
  tick(1, null);

  // People already here: two friends at the desk, a third looking at the posters.
  const visitors = [{ x: 1.4, z: 14.4, ry: Math.PI / 2 }, { x: 1.2, z: 15.4, ry: Math.PI / 2 + 0.4 }, { x: -5, z: 14.6, ry: -Math.PI / 2 }];
  for (const v of visitors) block(v.x, v.z, 0.6, 0.6);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => Math.abs(x) > W / 2 - 0.3 || z < zones[mineZone][0] + 0.3 || z > zones[mineZone][1] - 0.3,
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors },
    tick,
    // doors [in, to B, to C], shelf (colours on it), cart (plushies still on it), figure (in the case),
    // neon, power (switchboard wired), levers, shutter (up), box (the opened one, or -1)
    escape: { layout: L, set(next) { Object.assign(state, next); } },
  };
}
