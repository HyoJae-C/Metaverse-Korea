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
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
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

  // --- Little makers (Yozi 2026-12-11: "keep the details alive"): each thing
  // built from the parts it has in a real shop, not one box for it.
  const cyl = (r, h, x, y, z, c, o = {}, seg = 10, r2 = r) => b.add(new THREE.CylinderGeometry(r, r2, h, seg), c, x, y, z, o);
  const ball = (r, x, y, z, c, o) => b.add(new THREE.SphereGeometry(r, r > 0.12 ? 14 : r > 0.04 ? 10 : 6, r > 0.12 ? 10 : r > 0.04 ? 7 : 5), c, x, y, z, o);
  // A plush puppy (BORI's shape) sitting on (x, y, z), facing ry (0: +z), k: size (1 ≈ 0.35 m).
  const pup = (x, y, z, c, k = 1, ry = 0) => {
    const at = (dx, dz) => [x + Math.cos(ry) * dx + Math.sin(ry) * dz, z - Math.sin(ry) * dx + Math.cos(ry) * dz];
    ball(0.1 * k, x, y + 0.095 * k, z, c, { sy: 0.95 });
    const [hx, hz] = at(0, 0.02 * k); ball(0.085 * k, hx, y + 0.25 * k, hz, c);
    for (const s of [-1, 1]) { const [ex, ez] = at(s * 0.068 * k, 0); ball(0.034 * k, ex, y + 0.32 * k, ez, c, { sy: 1.6 }); }
    for (const s of [-1, 1]) { const [px, pz] = at(s * 0.05 * k, 0.08 * k); ball(0.032 * k, px, y + 0.03 * k, pz, c); }
    const [nx, nz] = at(0, 0.1 * k); ball(0.016 * k, nx, y + 0.24 * k, nz, '#2b2430');
    for (const s of [-1, 1]) { const [ex, ez] = at(s * 0.032 * k, 0.088 * k); ball(0.011 * k, ex, y + 0.275 * k, ez, '#2b2430'); }
  };
  // A wire rack against a wall: posts, shelves; fill(y, i) puts things on shelf i.
  const rack = (x, z, w, d, levels, fill, along = 'x') => {
    const [sw, sd] = along === 'x' ? [w, d] : [d, w];
    for (const a of [-1, 1]) for (const c of [-1, 1]) b.box(0.035, levels[levels.length - 1] + 0.1, 0.035, x + a * (sw / 2 - 0.02), (levels[levels.length - 1] + 0.1) / 2, z + c * (sd / 2 - 0.02), C.metalDark);
    levels.forEach((y, i) => { b.box(sw, 0.03, sd, x, y, z, C.metal); fill(y + 0.015, i); });
    block(x, z, sw + 0.05, sd + 0.05);
  };

  // --- A, the shop --------------------------------------------------------
  // The shelf on the east wall: pink back, white sides, a lit header, four tiers
  // (the plushies go on the middle one, on its four cream mats).
  {
    const { x, z } = L.props[0], front = x - 0.15;
    b.box(0.04, 2.3, 2.4, x + 0.43, 1.15, z, C.pink);
    for (const s of [-1, 1]) b.box(0.6, 2.3, 0.05, x + 0.15, 1.15, z + s * 1.2, C.white);
    b.box(0.62, 0.36, 2.46, x + 0.15, 2.48, z, C.white); // (its sign: below, with the others)
    b.box(0.6, 0.16, 2.4, x + 0.15, 0.08, z, C.white);
    for (const y of [0.62, 1.2, 1.8]) { b.box(0.58, 0.04, 2.36, x + 0.15, y, z, C.wood); b.box(0.01, 0.05, 2.3, front - 0.01, y - 0.01, z, C.pink); }
    // Up top: boxed plushies, a window in each box.
    for (let i = 0; i < 6; i++) { const zz = z - 0.95 + i * 0.38, c = [C.pink, C.sky, C.mint][i % 3]; b.box(0.2, 0.26, 0.26, x + 0.12, 1.95, zz, c); b.box(0.005, 0.15, 0.17, x + 0.017, 1.97, zz, C.cream); b.box(0.006, 0.04, 0.17, x + 0.017, 1.86, zz, C.white); }
    for (let i = 0; i < 4; i++) b.box(0.4, 0.006, 0.4, x + 0.1, 1.225, z - 0.84 + i * 0.56, C.cream);
    // Below: mugs with a coloured band, a handle out front.
    for (let i = 0; i < 6; i++) { const zz = z - 0.95 + i * 0.38; cyl(0.06, 0.13, x + 0.06, 0.705, zz, C.white); cyl(0.0615, 0.03, x + 0.06, 0.73, zz, [C.pink, C.mint, C.yellow][i % 3]); b.box(0.03, 0.07, 0.012, x - 0.015, 0.71, zz, C.white); }
    // On the plinth: folded totes.
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) b.box(0.36, 0.034, 0.5, x + 0.12, 0.18 + j * 0.036, z - 0.75 + i * 0.75, [C.cream, C.pink, C.mint][(i + j) % 3]);
    block(x + 0.15, z, 0.7, 2.5);
  }
  // The cart of plushies beside it: a basket on wheels, a push bar.
  b.box(0.9, 0.04, 0.6, 3.3, 0.3, 10.4, C.metal);
  b.box(0.9, 0.04, 0.6, 3.3, 0.58, 10.4, C.metal);
  for (const s of [-1, 1]) { b.box(0.9, 0.22, 0.02, 3.3, 0.7, 10.4 + s * 0.29, C.metalDark); b.box(0.02, 0.22, 0.6, 3.3 + s * 0.44, 0.7, 10.4, C.metalDark); }
  for (const [dx, dz] of [[-0.42, -0.27], [0.42, -0.27], [-0.42, 0.27], [0.42, 0.27]]) { b.box(0.03, 0.56, 0.03, 3.3 + dx, 0.32, 10.4 + dz, C.metalDark); cyl(0.05, 0.04, 3.3 + dx, 0.05, 10.4 + dz, '#2b2430', { rz: Math.PI / 2 }); }
  for (const s of [-1, 1]) b.box(0.03, 0.4, 0.03, 3.77, 0.95, 10.4 + s * 0.25, C.metalDark);
  b.box(0.04, 0.04, 0.56, 3.77, 1.15, 10.4, C.pink);
  block(3.3, 10.4, 1, 0.7);
  // Two tables of goods with cloths and a riser; their price tags hang off the front.
  const table = (x, z, cloth) => {
    b.box(1.7, 0.05, 0.9, x, 0.75, z, C.white);
    for (const s of [-1, 1]) { b.box(1.72, 0.42, 0.006, x, 0.54, z + s * 0.452, cloth); b.box(0.006, 0.42, 0.9, x + s * 0.852, 0.54, z, cloth); }
    for (const [dx, dz] of [[-0.78, -0.4], [0.78, -0.4], [-0.78, 0.4], [0.78, 0.4]]) b.box(0.05, 0.33, 0.05, x + dx, 0.165, z + dz, C.woodDark);
    b.box(1.2, 0.16, 0.3, x, 0.855, z - 0.25, C.white);
    block(x, z, 1.8, 1.0);
  };
  const tag = (x, z) => { b.box(0.004, 0.08, 0.004, x, 0.74, z + 0.462, '#2b2430'); b.box(0.11, 0.075, 0.005, x, 0.67, z + 0.466, C.white); b.box(0.06, 0.012, 0.006, x, 0.68, z + 0.468, C.pink); };
  {
    const x = -1.2, z = 9.8; // table 1: a cap, a bear, a mug, a tote
    table(x, z, '#ffd6e6');
    const xs = [-0.6, -0.2, 0.2, 0.6].map((d) => x + d);
    ball(0.09, xs[0], 0.775, z + 0.05, C.sky, { sy: 0.65 }); b.box(0.15, 0.012, 0.09, xs[0], 0.782, z + 0.17, C.sky); ball(0.015, xs[0], 0.84, z + 0.05, C.white);
    pup(xs[1], 0.775, z + 0.05, C.kraft, 0.9);
    cyl(0.07, 0.15, xs[2], 0.85, z + 0.05, C.white); cyl(0.0715, 0.035, xs[2], 0.87, z + 0.05, C.pink); b.box(0.04, 0.08, 0.015, xs[2] + 0.085, 0.85, z + 0.05, C.white);
    b.box(0.26, 0.3, 0.05, xs[3], 0.925, z + 0.05, C.cream); for (const s of [-1, 1]) b.box(0.015, 0.12, 0.015, xs[3] + s * 0.07, 1.13, z + 0.05, C.kraft); ball(0.04, xs[3], 0.93, z + 0.078, C.pink, { sz: 0.3 });
    xs.forEach((px) => tag(px, z));
    // On the riser: more of the same, lined up.
    for (let i = 0; i < 5; i++) pup(x - 0.48 + i * 0.24, 0.935, z - 0.25, [C.pink, C.mint, C.yellow, C.sky, C.violet][i], 0.45);
  }
  {
    const x = -1.4, z = 2.8; // table 2: a keyring, socks, a phone case, a notebook
    table(x, z, '#d6f3ea');
    const xs = [-0.6, -0.2, 0.2, 0.6].map((d) => x + d);
    b.add(new THREE.TorusGeometry(0.04, 0.008, 6, 14), C.metal, xs[0], 0.83, z + 0.05); pup(xs[0], 0.775, z + 0.08, C.yellow, 0.35);
    for (const s of [-1, 1]) { b.box(0.06, 0.16, 0.03, xs[1] + s * 0.05, 0.855, z + 0.05, s < 0 ? C.pink : C.mint); b.box(0.06, 0.03, 0.09, xs[1] + s * 0.05, 0.79, z + 0.08, s < 0 ? C.pink : C.mint); }
    b.box(0.09, 0.17, 0.014, xs[2], 0.86, z + 0.03, C.violet, { rx: -0.25 }); ball(0.025, xs[2], 0.88, z + 0.05, C.white, { sz: 0.3 });
    b.box(0.15, 0.025, 0.2, xs[3], 0.79, z + 0.05, C.yellow); b.box(0.15, 0.026, 0.02, xs[3], 0.79, z - 0.04, C.pink);
    xs.forEach((px) => tag(px, z));
    for (let i = 0; i < 6; i++) b.box(0.13, 0.08, 0.13, x - 0.5 + i * 0.2, 0.975, z - 0.25, [C.pink, C.white, C.sky, C.mint, C.yellow, C.violet][i]);
  }
  // The photo booth: walls with white trim, a lit sign on top, the curtain at the
  // way in (east). Inside: the camera, its screen and ring light on the north
  // wall, the dark backdrop on the south wall (the flash shows things on it), a stool.
  {
    const x = -4.7, z = 2.4;
    for (const s of [-1, 1]) {
      b.box(1.6, 2.3, 0.06, x, 1.15, z + s * 0.9, C.pink);
      b.box(1.62, 0.07, 0.08, x, 0.035, z + s * 0.9, C.white);
      b.box(0.08, 2.3, 0.08, x + 0.8, 1.15, z + s * 0.9, C.white);
    }
    b.box(0.06, 2.3, 1.8, x - 0.8, 1.15, z, C.pink); b.box(1.7, 0.06, 1.9, x, 2.3, z, C.pink);
    b.box(0.1, 0.4, 1.9, x + 0.82, 2.52, z, C.white); // (its sign: below)
    b.box(0.03, 0.03, 1.8, x + 0.76, 2.18, z, C.metal); // the curtain rod; the curtain, gathered to the north
    for (let i = 0; i < 6; i++) cyl(0.045, 1.85, x + 0.76, 1.24, z + 0.84 - i * 0.075, i % 2 ? C.violet : '#cdbdff');
    b.box(1.5, 1.9, 0.04, x, 1.1, z - 0.84, '#3a2e45');
    for (let i = 0; i < 5; i++) b.add(new THREE.CircleGeometry(0.05, 5), C.yellow, x - 0.55 + i * 0.27, 1.5 + (i % 2) * 0.35, z - 0.818);
    b.box(0.9, 1.0, 0.24, x - 0.2, 1.0, z + 0.74, C.white);
    b.box(0.5, 0.32, 0.01, x - 0.2, 1.25, z + 0.615, '#6fd6ff', { basic: true });
    b.add(new THREE.TorusGeometry(0.17, 0.025, 8, 24), '#fff3c4', x - 0.2, 1.72, z + 0.62, { basic: true });
    cyl(0.06, 0.05, x - 0.2, 1.72, z + 0.63, '#2b2430', { rx: Math.PI / 2 });
    b.box(0.18, 0.24, 0.02, x + 0.15, 1.05, z + 0.615, '#2b2430');
    cyl(0.18, 0.05, x - 0.2, 0.5, z - 0.15, C.mint); cyl(0.03, 0.48, x - 0.2, 0.24, z - 0.15, C.metal); cyl(0.16, 0.02, x - 0.2, 0.01, z - 0.15, C.metal);
    b.box(0.32, 0.14, 0.22, x - 0.55, 0.07, z - 0.55, C.kraft); b.box(0.14, 0.04, 0.02, x - 0.58, 0.16, z - 0.55, '#2b2430'); b.box(0.1, 0.07, 0.06, x - 0.48, 0.17, z - 0.52, C.gold);
    // Outside, on its south wall: the print slot and last week's strips pinned up.
    b.box(0.32, 0.3, 0.12, x + 0.45, 0.95, z - 0.99, C.white); b.box(0.2, 0.025, 0.01, x + 0.45, 0.92, z - 1.052, '#2b2430');
    for (let i = 0; i < 3; i++) {
      b.box(0.13, 0.46, 0.006, x - 0.5 + i * 0.22, 1.5, z - 0.935, C.white);
      for (let j = 0; j < 4; j++) b.box(0.1, 0.085, 0.007, x - 0.5 + i * 0.22, 1.67 - j * 0.105, z - 0.937, [C.pink, C.sky, C.mint, C.yellow][(i + j) % 4]);
    }
    for (const dz of [-0.9, 0.9]) block(x, z + dz, 1.7, 0.15);
    block(x - 0.8, z, 0.15, 1.9);
    block(x + 0.45, z - 0.99, 0.35, 0.14);
  }
  // The gacha machine: a red cabinet with its white front (coin slot, crank, the
  // flap where the capsule comes out), a clear dome of two-tone capsules, a red cap.
  {
    const x = 1.6, z = 2.0;
    b.box(0.6, 0.9, 0.6, x, 0.45, z, '#e8505b');
    b.box(0.5, 0.52, 0.01, x, 0.56, z + 0.305, C.white);
    b.box(0.42, 0.08, 0.012, x, 0.76, z + 0.31, C.pink);
    b.box(0.07, 0.12, 0.02, x - 0.13, 0.6, z + 0.315, C.metalDark); b.box(0.012, 0.07, 0.01, x - 0.13, 0.6, z + 0.327, '#2b2430');
    cyl(0.085, 0.04, x + 0.1, 0.58, z + 0.33, C.white, { rx: Math.PI / 2 }, 18); b.box(0.15, 0.032, 0.03, x + 0.1, 0.58, z + 0.355, C.pink);
    b.box(0.2, 0.14, 0.06, x, 0.2, z + 0.31, '#2b2430'); b.box(0.17, 0.11, 0.012, x, 0.21, z + 0.345, C.metal, { rx: 0.25 });
    cyl(0.31, 0.06, x, 0.93, z, C.white, {}, 20);
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4, r = 0.06 + (i % 4) * 0.04, y = 1.0 + Math.floor(i / 7) * 0.085 + (i % 2) * 0.02;
      const cx = x + Math.cos(a) * r, cz = z + Math.sin(a) * r;
      ball(0.06, cx, y + 0.012, cz, [C.pink, C.yellow, C.sky, C.mint, C.violet][i % 5], { sy: 0.6 });
      ball(0.06, cx, y - 0.012, cz, C.white, { sy: 0.6 });
    }
    cyl(0.13, 0.08, x, 1.56, z, '#e8505b', {}, 18);
    block(x, z, 0.7, 0.7);
  }
  // The register counter: a BORI face on the front; on top, the till's screen
  // (to the cashier), the little screen for the customer, the receipt printer,
  // a card reader, bags, pens and a small yellow BORI; the drawer below.
  {
    const x = 4.6, z = 2.5;
    b.box(1.8, 0.95, 0.7, x, 0.475, z, C.white);
    b.box(1.9, 0.04, 0.8, x, 0.97, z, C.pink);
    b.box(1.82, 0.08, 0.72, x, 0.04, z, C.pink);
    b.add(new THREE.CircleGeometry(0.2, 20), C.pink, x, 0.55, z + 0.352);
    b.add(new THREE.CircleGeometry(0.13, 18), C.cream, x, 0.53, z + 0.354);
    for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(0.06, 12), C.cream, x + s * 0.12, 0.68, z + 0.353);
    b.add(new THREE.CircleGeometry(0.025, 10), '#2b2430', x, 0.52, z + 0.356);
    b.box(0.34, 0.06, 0.28, x - 0.3, 1.02, z, '#3a3a3a');
    cyl(0.025, 0.2, x - 0.3, 1.14, z - 0.05, C.metal);
    b.box(0.4, 0.28, 0.03, x - 0.3, 1.3, z - 0.1, '#3a3a3a', { rx: 0.2 });
    b.box(0.35, 0.23, 0.005, x - 0.3, 1.3, z - 0.118, '#6fd6ff', { rx: 0.2, basic: true });
    b.box(0.16, 0.11, 0.02, x - 0.3, 1.19, z + 0.13, '#3a3a3a', { rx: -0.3 });
    b.box(0.13, 0.08, 0.005, x - 0.3, 1.19, z + 0.142, '#6fd6ff', { rx: -0.3, basic: true });
    b.box(0.5, 0.12, 0.02, x - 0.3, 0.84, z - 0.36, '#3a3a3a'); cyl(0.015, 0.02, x - 0.1, 0.84, z - 0.375, C.gold, { rx: Math.PI / 2 }, 10);
    b.box(0.16, 0.12, 0.2, x + 0.25, 1.05, z - 0.05, C.white); b.box(0.09, 0.07, 0.003, x + 0.25, 1.14, z + 0.06, C.white, { rx: -0.5 });
    b.box(0.08, 0.025, 0.14, x + 0.5, 1.0, z + 0.15, '#2b2430');
    for (let i = 0; i < 3; i++) b.box(0.3, 0.035, 0.22, x + 0.62, 1.008 + i * 0.036, z - 0.15, [C.pink, C.white, C.mint][i]);
    cyl(0.04, 0.1, x - 0.72, 1.04, z - 0.15, C.mint); for (let i = 0; i < 3; i++) b.box(0.012, 0.14, 0.012, x - 0.73 + i * 0.012, 1.11, z - 0.15, [C.pink, C.sky, C.yellow][i], { rz: (i - 1) * 0.15 });
    pup(x - 0.7, 0.99, z + 0.18, C.yellow, 0.5);
    b.box(0.3, 0.04, 1.2, W / 2 - 0.15, 1.55, z, C.wood); // a shelf of gift boxes behind
    for (let i = 0; i < 4; i++) { b.box(0.2, 0.18, 0.2, W / 2 - 0.16, 1.66, z - 0.42 + i * 0.28, [C.pink, C.mint, C.white, C.yellow][i]); b.box(0.21, 0.03, 0.21, W / 2 - 0.16, 1.7, z - 0.42 + i * 0.28, C.gold); }
    block(x, z, 1.9, 0.8);
  }
  // The glass case in the middle: a white plinth on a gold foot, a gold-edged
  // glass box (the glass: below) on a pink cushion, a LIMITED plate, a rope behind.
  {
    const z = 6.6;
    b.box(0.8, 1.0, 0.8, 0, 0.5, z, C.white);
    b.box(0.86, 0.06, 0.86, 0, 0.03, z, C.gold);
    b.box(0.9, 0.04, 0.9, 0, 1.0, z, C.gold);
    b.box(0.42, 0.11, 0.006, 0, 0.78, z + 0.403, C.pink); b.box(0.3, 0.03, 0.007, 0, 0.78, z + 0.405, C.white);
    cyl(0.2, 0.04, 0, 1.04, z, '#ffd6e6', {}, 20);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.025, 0.7, 0.025, sx * 0.39, 1.37, z + sz * 0.39, C.gold);
    for (const s of [-1, 1]) { b.box(0.8, 0.025, 0.025, 0, 1.72, z + s * 0.39, C.gold); b.box(0.025, 0.025, 0.8, s * 0.39, 1.72, z, C.gold); }
    for (const sx of [-1, 1]) { cyl(0.12, 0.03, sx * 0.95, 0.015, z + 1.15, C.gold, {}, 16); cyl(0.025, 0.9, sx * 0.95, 0.46, z + 1.15, C.gold); ball(0.045, sx * 0.95, 0.93, z + 1.15, C.gold); }
    for (const [x0, x1, y0, y1] of [[-0.95, 0, 0.88, 0.76], [0, 0.95, 0.76, 0.88]]) b.add(new THREE.CylinderGeometry(0.02, 0.02, Math.hypot(x1 - x0, y1 - y0), 8), '#c8102e', (x0 + x1) / 2, (y0 + y1) / 2, z + 1.15, { rz: Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2 });
    block(0, z, 0.9, 0.9);
    block(0, z + 1.15, 2.1, 0.15);
  }
  // Footprint stickers in front of it.
  for (const f of L.feet) {
    b.add(new THREE.CircleGeometry(0.22, 16).rotateX(-Math.PI / 2), C.pink, f.x, 0.004, f.z);
    for (const dx of [-0.07, 0.07]) b.add(new THREE.CircleGeometry(0.05, 10).rotateX(-Math.PI / 2), C.white, f.x + dx, 0.006, f.z - 0.05);
  }
  // Mannequins in BORI hoodies (a hood, a pocket, a heart).
  for (const [x, z, c] of [[3.6, 8.3, C.sky], [3.6, 4.8, C.yellow]]) {
    cyl(0.22, 0.04, x, 0.02, z, C.metalDark);
    b.box(0.04, 0.9, 0.04, x, 0.47, z, C.metalDark);
    cyl(0.2, 0.62, x, 1.2, z, c, {}, 14, 0.17);
    for (const s of [-1, 1]) ball(0.08, x, 1.45, z + s * 0.2, c);
    ball(0.13, x - 0.08, 1.58, z, c, { sx: 0.6 });
    b.box(0.03, 0.12, 0.22, x - 0.19, 1.05, z, c);
    b.add(new THREE.CircleGeometry(0.05, 12), C.white, x - 0.205, 1.32, z - 0.05, { ry: -Math.PI / 2 });
    ball(0.13, x, 1.68, z, '#f4e6dc');
    block(x, z, 0.5, 0.5);
  }
  // Two fitting rooms in the south-west corner, curtains open to the north.
  for (const x of [-5.3, -3.8]) {
    b.box(0.05, 2.2, 1.2, x - 0.7, 1.1, 11.2, C.white); b.box(0.05, 2.2, 1.2, x + 0.7, 1.1, 11.2, C.white);
    b.box(0.03, 0.03, 1.4, x, 2.1, 10.62, C.metal, { ry: Math.PI / 2 });
    for (let i = 0; i < 4; i++) cyl(0.04, 1.9, x - 0.6 + i * 0.07, 1.15, 10.62, i % 2 ? C.violet : '#cdbdff');
    b.box(0.5, 0.3, 0.3, x, 0.15, 11.6, C.wood); // (a stool)
    b.box(0.6, 0.9, 0.02, x, 1.4, 11.94, '#dbeaf0', { basic: true }); // (a mirror inside)
    block(x - 0.7, 11.2, 0.1, 1.2); block(x + 0.7, 11.2, 0.1, 1.2);
  }
  b.box(0.04, 1.6, 0.8, -W / 2 + 0.03, 1.2, 9.1, '#dbeaf0', { basic: true }); // the mirror
  b.box(0.05, 1.7, 0.9, -W / 2 + 0.02, 1.2, 9.1, C.white);
  cyl(0.25, 0.4, 5.4, 0.2, 11.5, C.white, {}, 12, 0.2); // the plant
  ball(0.42, 5.4, 0.85, 11.5, '#5aa66a');
  for (let i = 0; i < 5; i++) ball(0.18, 5.4 + Math.cos(i * 1.3) * 0.3, 0.95 + (i % 2) * 0.25, 11.5 + Math.sin(i * 1.3) * 0.3, '#4c9a5d');
  block(5.4, 11.5, 0.6, 0.6);
  for (let i = 0; i < 4; i++) { const c = [C.pink, C.white, C.mint, C.pink][i]; b.box(0.4, 0.45, 0.14, 5.4, 0.23 + i * 0.03, 3.8 + i * 0.16, c); for (const s of [-1, 1]) b.box(0.012, 0.14, 0.012, 5.4 + s * 0.1, 0.52 + i * 0.03, 3.8 + i * 0.16, '#2b2430'); } // shopping bags
  block(5.4, 4.0, 0.5, 0.8);
  // The GRAND OPEN standee: a stand, the board, its stars.
  b.box(0.9, 1.6, 0.05, 1.7, 0.95, 11.2, C.yellow);
  b.box(0.95, 0.06, 0.3, 1.7, 0.03, 11.2, C.white); b.box(0.04, 0.2, 0.04, 1.7, 0.13, 11.2, C.white);
  b.box(0.8, 0.22, 0.055, 1.7, 1.5, 11.2, C.pink);
  for (let i = 0; i < 5; i++) b.add(new THREE.CircleGeometry(0.09, 5), C.white, 1.45 + (i % 3) * 0.25, 0.9 + ((i / 3) | 0) * 0.35 + (i % 2) * 0.1, 11.17, { ry: Math.PI });
  block(1.7, 11.2, 0.95, 0.3);
  // A balloon arch round the door from the desk, on two ribbons.
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    ball(0.16, -Math.cos(a) * 1.15, 0.3 + Math.sin(a) * 2.2, 11.8, [C.pink, C.white, C.sky][i % 3]);
  }
  for (const sx of [-1, 1]) b.box(0.02, 0.8, 0.02, sx * 1.2, 0.4, 11.8, C.pink);
  // A big BORI in the corner by the mirror: the pop-up's photo spot.
  cyl(0.55, 0.14, -3.3, 0.07, 8.4, C.pink, {}, 24);
  pup(-3.3, 0.14, 8.4, C.cream, 3.4, Math.PI / 2);
  cyl(0.24, 0.07, -3.27, 0.75, 8.4, '#e8505b', {}, 18); // (a red scarf)
  block(-3.3, 8.4, 1.1, 1.1);
  // The shutter: its housing with end caps, the guide rails, the button box
  // (up and down) beside it.
  b.box(0.2, 0.3, 3.8, -W / 2 + 0.1, 2.75, 6.6, C.metalDark);
  for (const s of [-1, 1]) { b.box(0.24, 0.36, 0.06, -W / 2 + 0.12, 2.75, 6.6 + s * 1.92, C.metal); b.box(0.12, 2.6, 0.1, -W / 2 + 0.07, 1.3, 6.6 + s * 1.84, C.metalDark); }
  b.box(0.12, 0.34, 0.22, -W / 2 + 0.06, 1.2, L.shutterBtn.z, '#333');
  cyl(0.04, 0.03, -W / 2 + 0.13, 1.28, L.shutterBtn.z, C.mint, { rz: Math.PI / 2 }, 12);
  cyl(0.04, 0.03, -W / 2 + 0.13, 1.12, L.shutterBtn.z, '#e8505b', { rz: Math.PI / 2 }, 12);
  // The neon on its dark board, on four stand-offs; its cable runs down to the
  // transformer on the floor.
  b.box(0.03, 1.12, 2.78, W / 2 - 0.02, 2.0, 6.6, '#2b2430');
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) cyl(0.02, 0.05, W / 2 - 0.06, 2.0 + sy * 0.46, 6.6 + sz * 1.28, C.metal, { rz: Math.PI / 2 }, 8);
  b.box(0.02, 1.45, 0.02, W / 2 - 0.02, 0.75, 7.95, '#2b2430');
  b.box(0.14, 0.2, 0.26, W / 2 - 0.08, 0.1, 7.95, C.metalDark);

  // --- B, the packing room ------------------------------------------------
  // The packing table: a mat under it; on it the boxes being packed, a scale,
  // ribbon rolls, the tape gun, a cutter; a roll of kraft paper at its end.
  b.box(2.8, 0.01, 1.5, 2.4, 0.005, -2.6, '#4a4650');
  b.box(2.4, 0.06, 1.0, 2.4, 0.86, -2.6, C.white);
  b.box(2.4, 0.03, 0.9, 2.4, 0.3, -2.6, C.metal);
  for (const [dx, dz] of [[-1.1, -0.42], [1.1, -0.42], [-1.1, 0.42], [1.1, 0.42]]) b.box(0.05, 0.84, 0.05, 2.4 + dx, 0.42, -2.6 + dz, C.metal);
  for (let i = 0; i < 4; i++) { b.box(0.36, 0.26, 0.3, 1.65 + i * 0.5, 1.02, -2.6, C.kraft); for (const s of [-1, 1]) b.box(0.36, 0.01, 0.15, 1.65 + i * 0.5, 1.2, -2.6 + s * 0.2, C.kraft, { rx: s * 1.0 }); }
  for (let i = 0; i < 6; i++) b.box(0.3, 0.2, 0.26, 1.5 + (i % 3) * 0.36, 0.42 + Math.floor(i / 3) * 0.2, -2.6, C.kraft); // packed ones below, a BORI sticker on each
  for (let i = 0; i < 6; i++) b.add(new THREE.CircleGeometry(0.05, 12), C.pink, 1.5 + (i % 3) * 0.36, 0.42 + Math.floor(i / 3) * 0.2, -2.469);
  cyl(0.08, 0.06, 3.4, 0.92, -2.95, '#d8a24a');
  b.box(0.26, 0.05, 0.26, 3.35, 0.915, -2.25, C.white); b.box(0.2, 0.01, 0.2, 3.35, 0.945, -2.25, C.metal); b.box(0.08, 0.04, 0.01, 3.35, 0.915, -2.12, '#6fd6ff', { basic: true }); // the scale
  b.box(0.16, 0.02, 0.03, 1.2, 0.9, -2.2, '#e8505b'); // (a cutter)
  for (const s of [-1, 1]) b.box(0.04, 0.5, 0.04, 3.75, 1.1, -2.6 + s * 0.4, C.metalDark);
  cyl(0.09, 0.85, 3.75, 1.25, -2.6, C.kraft, { rx: Math.PI / 2 });
  block(2.4, -2.6, 2.5, 1.1);
  for (let i = 0; i < 10; i++) b.box(0.9, 0.018, 0.6, 1.1, 0.01 + i * 0.019, -4.0, i % 3 ? C.kraft : '#b88a55', { ry: (i % 4) * 0.04 }); // flat boxes, stacked
  block(1.1, -4.0, 1.0, 0.7);
  // The label printer on its stand: a roll at the back, labels coming out.
  b.box(0.6, 0.7, 0.5, 4.9, 0.35, -0.8, C.metal); b.box(0.56, 0.02, 0.46, 4.9, 0.4, -0.8, C.metalDark);
  b.box(0.4, 0.22, 0.3, 4.9, 0.81, -0.8, '#444'); b.box(0.12, 0.04, 0.005, 4.8, 0.85, -0.645, '#3fd07a', { basic: true });
  cyl(0.07, 0.2, 4.9, 0.93, -0.92, C.white, { rz: Math.PI / 2 });
  b.box(0.16, 0.003, 0.18, 4.9, 0.8, -0.58, C.white, { rx: 0.5 });
  block(4.9, -0.8, 0.7, 0.6);
  // The manager's desk: a laptop, a lamp, papers, a mug, a little plant, a chair on wheels.
  b.box(1.6, 0.05, 0.8, -3.4, 0.75, -2.3, C.wood);
  for (const [dx, dz] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) b.box(0.05, 0.74, 0.05, -3.4 + dx, 0.37, -2.3 + dz, C.woodDark);
  b.box(0.45, 0.5, 0.6, -2.85, 0.45, -2.3, C.white); for (let i = 0; i < 3; i++) b.box(0.4, 0.01, 0.01, -2.85, 0.3 + i * 0.15, -1.99, C.metal); // drawers
  b.box(0.5, 0.02, 0.34, -3.6, 0.79, -2.3, '#333'); b.box(0.5, 0.32, 0.02, -3.6, 0.95, -2.47, '#333', { rx: -0.2 }); b.box(0.44, 0.26, 0.005, -3.6, 0.95, -2.455, '#6fd6ff', { rx: -0.2, basic: true });
  cyl(0.05, 0.11, -2.9, 0.83, -2.2, C.white, {}, 10, 0.04);
  cyl(0.07, 0.02, -4.05, 0.785, -2.55, '#2b2430'); b.box(0.02, 0.4, 0.02, -4.05, 0.98, -2.55, '#2b2430', { rz: 0.2 }); cyl(0.06, 0.1, -3.98, 1.2, -2.5, C.yellow, { rz: 0.8 }, 12, 0.1);
  for (let i = 0; i < 3; i++) b.box(0.22, 0.004, 0.3, -3.05 + i * 0.03, 0.78 + i * 0.004, -2.4, C.white, { ry: i * 0.2 });
  cyl(0.05, 0.08, -2.75, 0.815, -2.55, C.pink); ball(0.07, -2.75, 0.9, -2.55, '#5aa66a');
  cyl(0.24, 0.07, -3.4, 0.47, -1.6, '#444', {}, 16); b.box(0.44, 0.45, 0.06, -3.4, 0.75, -1.37, '#444'); cyl(0.03, 0.36, -3.4, 0.26, -1.6, C.metal);
  for (let i = 0; i < 5; i++) { const a = i * 1.257; b.box(0.26, 0.03, 0.04, -3.4 + Math.cos(a) * 0.13, 0.07, -1.6 + Math.sin(a) * 0.13, C.metalDark, { ry: -a }); }
  block(-3.4, -2.3, 1.7, 0.9);
  // Lockers, with vents, handles and name cards.
  for (let i = 0; i < 4; i++) {
    const z = -6.1 + i * 0.5;
    b.box(0.45, 1.9, 0.48, -W / 2 + 0.26, 0.95, z, i % 2 ? C.sky : C.mint);
    for (let v = 0; v < 3; v++) b.box(0.005, 0.02, 0.26, -W / 2 + 0.49, 1.7 - v * 0.05, z, '#2b2430');
    b.box(0.02, 0.14, 0.03, -W / 2 + 0.5, 1.0, z + 0.15, C.metal);
    b.box(0.005, 0.07, 0.16, -W / 2 + 0.49, 1.45, z, C.white);
  }
  block(-W / 2 + 0.3, -5.35, 0.6, 2.1);
  b.box(0.05, 1.7, 0.05, 5.3, 0.85, -5.6, C.metalDark); b.box(0.7, 0.05, 0.05, 5.3, 1.65, -5.6, C.metalDark); cyl(0.2, 0.03, 5.3, 0.015, -5.6, C.metalDark); // the coat rack, aprons on it
  for (const dx of [-0.25, 0.25]) { b.box(0.3, 0.7, 0.05, 5.3 + dx, 1.25, -5.6, C.pink); b.box(0.14, 0.12, 0.055, 5.3 + dx, 1.12, -5.6, C.white); }
  block(5.3, -5.6, 0.6, 0.4);
  b.box(0.03, 1.0, 1.4, -W / 2 + 0.03, 1.6, -0.3, '#c99a63'); // the cork board
  b.box(0.035, 1.06, 1.46, -W / 2 + 0.02, 1.6, -0.3, C.woodDark);
  for (let i = 0; i < 5; i++) b.box(0.035, 0.22, 0.22, -W / 2 + 0.04, 1.4 + (i % 2) * 0.35, -0.8 + i * 0.25, [C.yellow, C.pink, C.white][i % 3]);
  // Snacks for the night in an open box, the water cooler.
  b.box(0.7, 0.5, 0.5, 3.2, 0.25, -6.2, C.kraft);
  for (let i = 0; i < 6; i++) b.box(0.16, 0.22, 0.06, 2.98 + (i % 3) * 0.22, 0.56, -6.32 + Math.floor(i / 3) * 0.2, [C.yellow, '#e8505b', C.sky][i % 3], { rx: 0.2 });
  b.box(0.36, 0.95, 0.36, 1.2, 0.475, -6.3, C.white); cyl(0.15, 0.4, 1.2, 1.15, -6.3, '#bfe3ff'); cyl(0.06, 0.06, 1.2, 1.38, -6.3, '#8cc8ff');
  b.box(0.04, 0.05, 0.04, 1.12, 0.78, -6.11, '#e8505b'); b.box(0.04, 0.05, 0.04, 1.28, 0.78, -6.11, C.sky); b.box(0.3, 0.02, 0.12, 1.2, 0.6, -6.08, C.metal);
  block(3.2, -6.2, 0.8, 0.6); block(1.2, -6.3, 0.5, 0.5);
  b.box(0.06, 0.4, 0.5, 5.15, 0.2, -3.4, C.metalDark); b.box(0.06, 0.4, 0.5, 5.75, 0.2, -3.4, C.metalDark); // bubble wrap on its stand
  cyl(0.3, 0.9, 5.45, 0.5, -3.4, '#e6f2f8', { rx: Math.PI / 2 });
  b.box(0.6, 0.002, 0.7, 5.45, 0.45, -2.75, '#e6f2f8', { rx: 1.2 });
  block(5.45, -3.4, 0.7, 0.95);
  // A rack of supplies on the west wall: tape, ribbon, tissue, BORI stickers.
  rack(-5.62, -3.2, 1.6, 0.5, [0.3, 0.8, 1.3, 1.8], (y, i) => {
    for (let k = 0; k < 4; k++) {
      const z = -3.8 + k * 0.4;
      if (i === 0) b.box(0.4, 0.3, 0.32, -5.62, y + 0.15, z, C.kraft);
      else if (i === 1) for (let t = 0; t < 2; t++) cyl(0.07, 0.05, -5.65, y + 0.025 + t * 0.05, z, [C.pink, C.mint, C.yellow, C.sky][(k + t) % 4]);
      else if (i === 2) b.box(0.36, 0.18, 0.3, -5.62, y + 0.09, z, [C.white, C.cream, '#ffd6e6', C.white][k]);
      else { b.box(0.3, 0.12, 0.25, -5.62, y + 0.06, z, C.pink); b.add(new THREE.CircleGeometry(0.04, 10), C.white, -5.47 + 0.001, y + 0.06, z, { ry: Math.PI / 2 }); }
    }
  }, 'z');
  // A roll cage of parcels ready for the morning, by the door from the shop.
  {
    const x = 4.6, z = 0.35;
    b.box(0.8, 0.04, 0.6, x, 0.12, z, C.metal);
    for (const s of [-1, 1]) { b.box(0.8, 1.2, 0.02, x, 0.72, z + s * 0.3, C.metal, { sz: 1 }); b.box(0.02, 1.2, 0.6, x + s * 0.4, 0.72, z, C.metal); }
    for (const [dx, dz] of [[-0.35, -0.25], [0.35, -0.25], [-0.35, 0.25], [0.35, 0.25]]) cyl(0.05, 0.04, x + dx, 0.05, z + dz, '#2b2430', { rz: Math.PI / 2 });
    for (let i = 0; i < 6; i++) { b.box(0.32, 0.26, 0.24, x - 0.18 + (i % 2) * 0.36, 0.28 + Math.floor(i / 2) * 0.27, z, C.kraft); b.box(0.12, 0.08, 0.005, x - 0.18 + (i % 2) * 0.36, 0.3 + Math.floor(i / 2) * 0.27, z + 0.123, C.white); }
    block(x, z, 0.85, 0.65);
  }
  cyl(0.18, 0.5, 4.3, 0.25, -6.45, C.metalDark, {}, 14, 0.15); // a bin, a broom against the wall
  b.box(0.03, 1.3, 0.03, 4.75, 0.7, -6.85, C.woodDark, { rx: -0.1 }); b.box(0.3, 0.12, 0.06, 4.75, 0.06, -6.8, '#e8505b');
  block(4.3, -6.45, 0.4, 0.4);

  // --- C, the stock room --------------------------------------------------
  // The shelf of boxes on the north wall: three rows of four (row 0 at the top),
  // a number plate on each upright.
  const BOXES = [];
  {
    const z = -16.4;
    for (const x of [-2.7, 2.7]) for (const s of [-1, 1]) b.box(0.06, 2.4, 0.06, x, 1.2, z + s * 0.32, C.metalDark);
    for (const x of [-2.7, 2.7]) for (let k = 0; k < 6; k++) b.box(0.02, 0.02, 0.62, x, 0.3 + k * 0.38, z, C.metalDark, { rx: k % 2 ? 0.5 : -0.5 });
    for (const y of [0.2, 1.0, 1.8]) { b.box(5.4, 0.05, 0.7, 0, y, z, C.metal); b.box(5.4, 0.08, 0.03, 0, y - 0.04, z + 0.35, '#e7c84a'); }
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
      const x = -1.95 + col * 1.3, y = [1.8, 1.0, 0.2][row] + 0.28;
      if (row > 0) { b.box(0.9, 0.52, 0.55, x, y, z, C.kraft); b.box(0.9, 0.005, 0.12, x, y + 0.262, z, '#b88a55'); }
      BOXES.push({ x, y, z: z + 0.28, at: [x, y, z] });
    }
    block(0, z, 5.5, 0.8);
  }
  // Wire racks either side of it: shrink-wrapped plush, bags of capsules, spare
  // signs, folded banners.
  for (const x0 of [-4.5, 4.2]) {
    rack(x0, -16.55, 1.8, 0.6, [0.15, 0.7, 1.25, 1.8], (y, i) => {
      for (let k = 0; k < 3; k++) {
        const x = x0 - 0.6 + k * 0.6;
        if (i === 0) { b.box(0.5, 0.4, 0.45, x, y + 0.2, -16.55, C.kraft); b.box(0.5, 0.06, 0.46, x, y + 0.2, -16.55, C.white); }
        else if (i === 1) { b.box(0.48, 0.38, 0.45, x, y + 0.19, -16.55, '#dfe6ea'); for (let p = 0; p < 2; p++) ball(0.09, x - 0.1 + p * 0.2, y + 0.15, -16.32, [C.pink, C.mint, C.yellow][(k + p) % 3]); }
        else if (i === 2) for (let p = 0; p < 3; p++) ball(0.09, x - 0.15 + p * 0.15, y + 0.08, -16.5, [C.violet, C.sky, C.pink][(k + p) % 3], { sy: 0.8 });
        else b.box(0.5, 0.12, 0.4, x, y + 0.06, -16.55, [C.pink, C.white, C.yellow][k]);
      }
    });
  }
  // The switchboard for the neon on the west wall, a warning sticker, and its
  // conduit running up and along the wall toward the shop.
  b.box(0.16, 1.0, 1.2, -W / 2 + 0.08, 1.4, -11.6, C.metalDark);
  b.box(0.17, 0.9, 1.1, -W / 2 + 0.085, 1.4, -11.6, C.metal);
  for (let i = 0; i < 4; i++) cyl(0.05, 0.03, -W / 2 + 0.17, 1.55, -12.0 + i * 0.27, '#111', { rz: Math.PI / 2 }, 10);
  b.add(new THREE.CircleGeometry(0.09, 3), C.yellow, -W / 2 + 0.172, 1.78, -11.2, { ry: Math.PI / 2 });
  b.box(0.06, 1.0, 0.06, -W / 2 + 0.05, 2.4, -11.6, '#8a9098');
  b.box(0.06, 0.06, 4.4, -W / 2 + 0.05, 2.9, -9.4, '#8a9098');
  block(-W / 2 + 0.2, -11.6, 0.4, 1.3);
  // The hand truck, a ladder, pallets with wrapped stock, a helium tank (balloons
  // for tomorrow), a mannequin fallen over, last season's Christmas box.
  block(4.6, -13.2, 0.7, 0.6); // (the hand truck: built to move, below)
  for (const s of [-1, 1]) b.box(0.05, 2.6, 0.05, 5.6, 1.3, -15.8 + s * 0.2, C.metal, { rz: -0.15 });
  for (let k = 0; k < 7; k++) b.box(0.04, 0.03, 0.4, 5.6 + 0.15 * (0.2 + k * 0.35 - 1.3), 0.2 + k * 0.35, -15.8, C.metal);
  for (const [x, z] of [[-4.3, -15.2], [-3.9, -13.3]]) {
    for (const y of [0.05, 0.13]) b.box(1.2, 0.05, 1.0, x, y, z, C.wood);
    for (const dx of [-0.5, 0, 0.5]) b.box(0.12, 0.06, 1.0, x + dx, 0.09, z, C.woodDark);
    b.box(1.16, 0.9, 0.96, x, 0.61, z, '#dfe6ea'); // (the stock under its wrap)
    for (let k = 0; k < 4; k++) b.box(0.13, 0.9, 0.005, x - 0.45 + k * 0.3, 0.61, z + 0.483, C.kraft);
    for (let k = 0; k < 2; k++) b.box(0.52, 0.36, 0.44, x - 0.28 + k * 0.56, 1.24, z + (k ? 0.2 : -0.2), C.kraft);
    block(x, z, 1.3, 1.1);
  }
  cyl(0.16, 1.2, -5.4, 0.6, -13.8, '#7dbfe8'); cyl(0.05, 0.1, -5.4, 1.25, -13.8, C.metal); ball(0.12, -5.25, 1.55, -13.7, C.pink); ball(0.12, -5.5, 1.62, -13.9, C.sky);
  b.box(0.005, 0.35, 0.005, -5.3, 1.33, -13.75, '#2b2430'); b.box(0.005, 0.4, 0.005, -5.45, 1.38, -13.85, '#2b2430');
  block(-5.4, -13.8, 0.4, 0.4);
  cyl(0.17, 0.6, 2.4, 0.2, -11.0, C.mint, { rz: Math.PI / 2 }, 12, 0.2);
  ball(0.13, 2.0, 0.14, -11.0, '#f4e6dc');
  b.box(0.04, 0.9, 0.04, 2.95, 0.04, -11.0, C.metalDark, { rz: Math.PI / 2 });
  block(2.4, -11.0, 1.1, 0.5);
  b.box(0.8, 0.6, 0.6, -2.4, 0.3, -9.2, '#c8102e'); b.box(0.82, 0.1, 0.62, -2.4, 0.62, -9.2, '#2a7a40'); b.box(0.1, 0.62, 0.62, -2.4, 0.3, -9.2, C.gold);
  block(-2.4, -9.2, 0.9, 0.7);
  // A cage of plush bags by the east wall; a clipboard and a STOCK sign (below).
  {
    const x = 4.4, z = -14.8;
    b.box(0.8, 0.04, 0.6, x, 0.12, z, C.metal);
    for (const s of [-1, 1]) { b.box(0.8, 1.2, 0.02, x, 0.72, z + s * 0.3, C.metal); b.box(0.02, 1.2, 0.6, x + s * 0.4, 0.72, z, C.metal); }
    for (let k = 0; k < 8; k++) ball(0.16, x - 0.2 + (k % 2) * 0.4, 0.32 + Math.floor(k / 2) * 0.22, z - 0.1 + ((k >> 1) % 2) * 0.2, '#dfe6ea', { sy: 0.8 });
    block(x, z, 0.85, 0.65);
  }
  b.box(0.02, 0.4, 0.3, W / 2 - 0.02, 1.5, -12.6, C.woodDark); b.box(0.022, 0.32, 0.26, W / 2 - 0.025, 1.48, -12.6, C.white);
  for (let k = 0; k < 4; k++) b.box(0.023, 0.015, 0.2, W / 2 - 0.03, 1.58 - k * 0.06, -12.6, '#2b2430');
  // Painted floor marks: the bays.
  for (const [x, z] of [[-4.5, -15.9], [4.2, -15.9]]) for (const s of [-1, 1]) { b.box(2.0, 0.003, 0.06, x, 0.003, z + 0.75 * s + 0.15, C.yellow); }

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
    b.add(new THREE.CylinderGeometry(0.12, 0, 0.22, 3), [C.pink, C.mint, C.yellow, C.sky][i % 4], W / 2 - 0.06, 2.95 - Math.sin((i % 6) / 5 * Math.PI) * 0.12, z);
  }
  { // a wall shelf of small goods behind the yellow mannequin (clear of the neon), a framed poster past the neon
    const z = 4.45;
    b.box(0.3, 0.04, 1.2, W / 2 - 0.15, 1.75, z, C.wood);
    for (const s of [-1, 1]) b.box(0.26, 0.14, 0.03, W / 2 - 0.15, 1.67, z + s * 0.5, C.woodDark);
    for (let i = 0; i < 5; i++) b.box(0.16, 0.14 + (i % 2) * 0.06, 0.16, W / 2 - 0.15, 1.85 + (i % 2) * 0.03, z - 0.48 + i * 0.24, [C.pink, C.white, C.sky, C.mint, C.yellow][i]);
    b.box(0.03, 0.62, 0.46, W / 2 - 0.02, 1.6, 8.36, C.woodDark); b.box(0.032, 0.54, 0.38, W / 2 - 0.025, 1.6, 8.36, C.cream);
    b.add(new THREE.CircleGeometry(0.11, 16), C.pink, W / 2 - 0.042, 1.66, 8.36, { ry: -Math.PI / 2 });
  }
  for (let i = 0; i < 4; i++) { // tote bags on hooks by the fitting rooms
    const x = -2.6 + i * 0.35;
    b.box(0.05, 0.05, 0.05, x, 1.95, 11.92, C.metalDark);
    b.box(0.28, 0.34, 0.03, x, 1.62, 11.9, [C.cream, C.pink, C.mint, C.white][i]);
    b.box(0.02, 0.2, 0.01, x, 1.86, 11.9, '#333');
  }
  // A little clock over the register.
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
  // The shop's own signs: over the shelf, on the photo booth, by the shutter
  // button; in the back, the packing steps and the stock room's sign.
  const plate = (lines, bg, w, h, x, y, z, ry, cw = 1024, ch = 256) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: signTexture(lines, bg, cw, ch) }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
  };
  plate([['BORI ♥ PLUSH', 140, '900 150px system-ui, sans-serif', '#ff5fa2']], '#fffafc', 2.2, 0.3, L.props[0].x - 0.165, 2.48, L.props[0].z, -Math.PI / 2, 1024, 256);
  plate([['BORI 4-CUT', 110, '900 120px system-ui, sans-serif', '#ff5fa2'], ['PHOTO ✦ ₩0 TONIGHT', 210, '700 60px system-ui, sans-serif', '#7a6a8a']], '#ffffff', 1.8, 0.36, -4.7 + 0.875, 2.52, 2.4, Math.PI / 2);
  plate([['OPEN 10:00', 70, '900 80px system-ui, sans-serif', '#2b2430'], ['▲ HOLD', 180, '800 70px system-ui, sans-serif', '#2a9a60']], '#ffd966', 0.44, 0.22, -W / 2 + 0.02, 1.62, L.shutterBtn.z, Math.PI / 2, 512, 256);
  plate([['PACKING  1 · 2 · 3', 60, '900 64px system-ui, sans-serif', '#ff5fa2'], ['① BOX   ② TAPE   ③ LABEL', 150, '700 56px system-ui, sans-serif', '#2b2430'], ['♥ thank you ♥', 220, '700 40px system-ui, sans-serif', '#7a6a8a']], '#ffffff', 1.0, 0.5, W / 2 - 0.02, 1.6, -2.0, -Math.PI / 2, 512, 256);
  plate([['STOCK', 120, '900 170px system-ui, sans-serif', '#2b2430']], '#f5c518', 1.4, 0.35, 0, 2.55, -Z0 + 0.02, 0, 1024, 256);
  // The gacha's dome: clear, the capsules seen through it.
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshLambertMaterial({ color: '#e8f6ff', transparent: true, opacity: 0.28, depthWrite: false }));
  dome.position.set(1.6, 1.22, 2.0);
  scene.add(dome);
  // The neon (off until the switchboard is wired and the lever pulled).
  const neonOff = new THREE.MeshBasicMaterial({ map: neonTexture(false) }), neonOn = new THREE.MeshBasicMaterial({ map: neonTexture(true) });
  const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.98), neonOff);
  neon.position.set(W / 2 - 0.045, 2.0, 6.6);
  neon.rotation.y = -Math.PI / 2;
  scene.add(neon);
  const neonGlow = new THREE.PointLight(0xff6fb0, 0, 6);
  neonGlow.position.set(W / 2 - 1, 2, 6.6);
  scene.add(neonGlow);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- What moves ---------------------------------------------------------
  const state = { open: [false, false, false], shelf: null, cart: true, figure: false, held: false, neon: false, power: false, levers: [false, false], shutter: false, box: -1, truck: 'home', down: -1 };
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
  // Plushies (BORI's shape): five on the cart until the shelf is done, then four on the shelf.
  // (each plush two meshes: its body in its colour, its eyes and nose)
  const part = (g, x, y, z, sy = 1) => g.clone().scale(1, sy, 1).translate(x, y, z);
  const S = (r, a = 10, c = 7) => new THREE.SphereGeometry(r, a, c);
  const plushBody = mergeGeometries([part(S(0.1), 0, 0.095, 0, 0.95), part(S(0.085), 0, 0.25, 0.02), ...[-1, 1].map((s) => part(S(0.034, 8, 6), s * 0.068, 0.32, 0, 1.6)), ...[-1, 1].map((s) => part(S(0.032, 8, 6), s * 0.05, 0.03, 0.08))]);
  const plushFace = mergeGeometries([...[-1, 1].map((s) => part(S(0.014, 6, 5), s * 0.032, 0.275, 0.09)), part(S(0.016, 6, 5), 0, 0.24, 0.103)]);
  const pupDark = new THREE.MeshLambertMaterial({ color: '#2b2430' });
  const plush = (color, x, y, z, ry, k) => {
    const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color });
    g.add(new THREE.Mesh(plushBody, m), new THREE.Mesh(plushFace, pupDark));
    g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(k); g.userData.mat = m;
    scene.add(g);
    return g;
  };
  const cartPlush = ['pink', 'mint', 'yellow', 'sky', 'violet'].map((c, i) => plush(C[c], 3.05 + (i % 3) * 0.25, 0.6, 10.28 + Math.floor(i / 3) * 0.26, -Math.PI / 2 + (i - 2) * 0.3, 0.85));
  const shelfPlush = [0, 1, 2, 3].map((i) => {
    const m = plush(C.pink, L.props[0].x + 0.08, 1.23, L.props[0].z - 0.84 + i * 0.56, -Math.PI / 2, 1.1);
    m.visible = false;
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
  // The hand truck (Yozi 2026-12-11: "really take the box down with the cart"):
  // it rolls from its corner to the shelf, and a top-row box comes down onto it.
  const truck = new THREE.Group();
  {
    const dark = new THREE.MeshLambertMaterial({ color: C.metalDark }), pink = new THREE.MeshLambertMaterial({ color: C.pink }), tyre = new THREE.MeshLambertMaterial({ color: '#2b2430' });
    const part = (geo, m, x, y, z, rx = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); truck.add(o); };
    part(new THREE.BoxGeometry(0.5, 0.04, 0.42), dark, 0, 0.04, 0);
    for (const s of [-1, 1]) part(new THREE.BoxGeometry(0.04, 1.2, 0.04), dark, -0.2, 0.62, s * 0.18, 0, -0.15);
    part(new THREE.BoxGeometry(0.04, 0.04, 0.42), pink, -0.29, 1.2, 0);
    for (const s of [-1, 1]) part(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), tyre, -0.15, 0.1, s * 0.24, Math.PI / 2);
  }
  const TRUCK_HOME = { x: 4.6, z: -13.2, ry: 0 };
  truck.position.set(TRUCK_HOME.x, 0, TRUCK_HOME.z);
  scene.add(truck);
  const boxMat = new THREE.MeshLambertMaterial({ color: C.kraft }), boxTop = new THREE.MeshLambertMaterial({ color: '#b88a55' });
  const topBoxes = BOXES.slice(0, 4).map((q) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.52, 0.55), boxMat));
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.005, 0.12), boxTop); t.position.y = 0.262; g.add(t);
    g.position.set(...q.at);
    scene.add(g);
    return g;
  });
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
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 3.62), new THREE.MeshLambertMaterial({ color: C.metalDark }));
  bar.position.y = 0.035;
  shutter.add(bar);
  for (const dz of [-0.9, 0.9]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.22), bar.material); h.position.set(0.05, 0.12, dz); shutter.add(h); }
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
      shelfPlush.forEach((m, i) => { m.visible = !!state.shelf; if (state.shelf?.[i]) m.userData.mat.color.set(C[state.shelf[i]] || C.pink); });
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
    // The hand truck: home, waiting at the shelf, or under the box it brought down.
    const dn = state.down, at = dn >= 0 ? BOXES[dn] : null;
    const goal = state.truck === 'home' ? TRUCK_HOME : { x: at ? at.x : 0, z: -15.35, ry: Math.PI / 2 };
    const kt = Math.min(1, dt * 2.2);
    truck.position.x += (goal.x - truck.position.x) * kt;
    truck.position.z += (goal.z - truck.position.z) * kt;
    truck.rotation.y += (goal.ry - truck.rotation.y) * kt;
    const there = Math.hypot(goal.x - truck.position.x, goal.z - truck.position.z) < 0.06;
    topBoxes.forEach((g, i) => {
      const q = BOXES[i];
      const [tx, ty, tz] = i === dn && there ? [truck.position.x, 0.32, truck.position.z] : i === dn ? [q.at[0], q.at[1], q.at[2] + 0.35] : q.at;
      const kb = Math.min(1, dt * 3);
      g.position.x += (tx - g.position.x) * kb; g.position.y += (ty - g.position.y) * kb; g.position.z += (tz - g.position.z) * kb;
    });
    if (state.box >= 0) {
      const q = BOXES[state.box], g = topBoxes[state.box];
      const [qx, qy, qz] = g ? [g.position.x, g.position.y, g.position.z + 0.28] : [q.x, q.y, q.z];
      lid.position.set(qx, qy + 0.3, qz - 0.1);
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
