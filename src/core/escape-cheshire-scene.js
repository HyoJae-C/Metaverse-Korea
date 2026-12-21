// 「웃음이 남은 자리」, chapter 2's places (rules: escape-cheshire-garden.js):
// inside the painting on the folding screen, where it is always a little
// before sunset.
//   yard    the tea that never ends: a round table, five places, a gong
//   garden  the Queen's peonies, and behind them the mushroom and the wall
//   grass   beside the mushroom, as a small body sees it
//   wall    the top of the wall, as a small body walks on it
// Built by escape-cheshire.js, which passes in its own tools (the cat, the
// guests, the painted leaves).
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { SEATS, DOOR_SEAT, LEAVES, TREES, seatsAtFirst } from './escape-cheshire-garden.js';

const CZ = -80.2, SCREEN_Z = -83.2, ROW_Z = -100, WALL_Z = -113.5, WALL_H = 1.5;
const seatAt = (i, r = 2) => { const a = (i - DOOR_SEAT) * (Math.PI * 2 / SEATS); return { x: Math.sin(a) * r, z: CZ - Math.cos(a) * r }; };
const treeX = (i) => (i - (TREES - 1) / 2) * 1.8;
export const GARDEN_LAYOUT = {
  zones: { yard: [-8, 8, -86, -70], garden: [-9, 9, -116, -90], grass: [-9, 9, -140, -122], wall: [-6, 6, -170, -144] },
  yardIn: { x: 0, z: -75 }, gong: { x: 4.8, z: -76.6 }, screen: { x: 0, z: SCREEN_Z }, seats: [...Array(SEATS).keys()].map((i) => seatAt(i)),
  gardenIn: { x: 0, z: -95 }, well: { x: 6, z: -95.2 }, trees: [...Array(TREES).keys()].map((i) => ({ x: treeX(i), z: ROW_Z })), rowZ: ROW_Z,
  mushroom: { x: -4.6, z: -106 }, jars: { x: -6.2, z: -112.2 }, wallTop: { x: -5.6, z: WALL_Z }, wallEnd: 6.2, hole: { x: 6.9, z: WALL_Z },
  grassIn: { x: 1.5, z: -125 }, worm: { x: -1.6, z: -131.4 }, stem: { x: 3.4, z: -132.4 }, wallIn: { x: 0, z: -147 }, gate: { x: 0, z: -167.4 },
  props: [
    { id: 'sundial', x: -5.4, z: -74.2 }, { id: 'gong', x: 4.8, z: -76.6 }, { id: 'smile3', x: 1.9, z: -82.6 }, { id: 'prints', x: 0.9, z: -98.2 }, { id: 'well', x: 6, z: -95.2 },
    { id: 'sign', x: -5.8, z: -94 }, { id: 'mushroom', x: -4.6, z: -106 }, { id: 'jars', x: -6.2, z: -112.2 }, { id: 'lattice', x: 6.2, z: -112.6 }, { id: 'smile4', x: 6.4, z: -113.4 },
  ],
};

const K = {
  sand: '#d8bf94', sand2: '#cdb286', grass: '#7f9f5c', grass2: '#6d8f50', stone: '#b7ab98', stone2: '#9d917f', mortar: '#d9ccb2', tile: '#4b4f55', tile2: '#3b3f45', wood: '#7a4c30', dark: '#4f3220', red: '#b5452f', brass: '#cf9d3c',
  white: '#f3efe6', celadon: '#a9c9b4', tea: '#b9773a', paper: '#f4ead0', ink: '#231b17', sun: '#ff9d5c', hill: ['#a98a8f', '#8c7688', '#6d6479'], pine: '#4d6b4a', leaf: '#4f7d45', leaf2: '#3f6b3b', water: '#9fd3e6', jar: '#5b3a2a', jar2: '#6d4632', cap: '#a8462e', rim: '#e6c07a', stem: '#ecdcb8', navy: '#26364d',
};
const RED = new THREE.Color('#c22f3a'), WHITE = new THREE.Color('#fff6f2');

export function buildGarden({ places, block, gate, tools }) {
  const { makeCat, makeRabbit, makeDormouse, makeHatter, makeSmile, runCat, paintedLeaf, lattice, SCALE } = tools;
  const L = GARDEN_LAYOUT, lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o });
  const mesh = (geo, mat, x, y, z, to) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const { yard, garden, grass, wall } = places;

  // A wall of stones under a small tiled roof, along x (or along z).
  function stoneWall(b, x1, x2, z, h, along = 'x') {
    const len = x2 - x1, c = (x1 + x2) / 2, box = (w, hh, d, u, y, v, color, rx) => (along === 'x' ? b.box(w, hh, d, u, y, z + v, color, { rx }) : b.box(d, hh, w, z + v, y, u, color, { rz: -rx || 0 }));
    box(len, h, 0.42, c, h / 2, 0, K.mortar);
    for (let r = 0; r * 0.3 < h - 0.2; r++) for (let u = x1 + 0.25 + (r % 2) * 0.22; u < x2 - 0.1; u += 0.46) box(0.36, 0.2, 0.47, u, 0.18 + r * 0.3, 0, (Math.round(u * 7) + r) % 3 ? K.stone : K.stone2);
    for (const s of [-1, 1]) box(len, 0.06, 0.42, c, h + 0.1, s * 0.17, K.tile, s * 0.5);
    for (let u = x1 + 0.15; u < x2; u += 0.3) for (const s of [-1, 1]) box(0.09, 0.07, 0.42, u, h + 0.14, s * 0.17, K.tile2, s * 0.5);
    box(len, 0.1, 0.16, c, h + 0.24, 0, K.tile2);
  }
  // Painted hills, a sun that does not move, pines behind the walls.
  function far(b, zc, deep, sun = true) {
    for (const [i, y, r] of [[0, 3.6, 17], [1, 2.4, 15], [2, 1.2, 13]]) for (let k = -2; k <= 2; k++) b.add(new THREE.ConeGeometry(5.5 - i * 0.6, 8 - i * 1.6, 7), K.hill[i], k * 7.4 + (i % 2) * 3.4, y - 0.6, zc - deep / 2 - r + 6, { basic: true, sz: 0.2 });
    if (sun) b.add(new THREE.CircleGeometry(2.1, 36), K.sun, 5.5, 7.4, zc - deep / 2 - 14, { basic: true });
  }
  // The way I came in by, in the wall behind me: a frame with the light of the last place in it.
  // (flat against the wall, and under its roof's height, so that it never stands before the camera)
  function cameBy(b, x, z, light, post, w = 2, h = 2.3) {
    b.box(w, h, 0.04, x, h / 2, z - 0.44, light, { basic: true });
    for (const s of [-1, 1]) b.box(0.2, h + 0.1, 0.2, x + s * (w / 2 + 0.1), h / 2 + 0.05, z - 0.46, post);
    b.box(w + 0.7, 0.18, 0.22, x, h + 0.14, z - 0.46, post);
  }
  function pine(b, x, z, h) {
    b.add(new THREE.CylinderGeometry(0.1, 0.17, h, 8), K.wood, x, h / 2, z, { rz: 0.07 });
    for (const [dx, y, r] of [[-0.5, 0.72, 0.95], [0.55, 0.86, 0.85], [0, 1.02, 0.75]]) b.add(new THREE.SphereGeometry(r, 12, 8), K.pine, x + dx, h * y, z, { sy: 0.36 });
  }

  // --- The tea that never ends ---------------------------------------------------------------
  const guests = [], cups = [];
  const Y = { ...seatsAtFirst(), u: 0, swing: 0, fall: 0, drop: 0 };
  const leaves = [], gong = new THREE.Group();
  {
    const b = new Batch(), z1 = -86, z2 = -70;
    b.box(16, 0.1, 13.2, 0, -0.05, -76.6, K.sand); b.box(60, 0.1, 60, 0, -0.16, -78, K.grass);
    for (let i = 0; i < 22; i++) b.add(new THREE.CylinderGeometry(0.22 + (i % 3) * 0.07, 0.26, 0.03, 9), K.sand2, ((i * 5.3) % 14) - 7, 0.005, -71 - ((i * 3.7) % 11));
    stoneWall(b, -8, -1.6, SCREEN_Z, 1.9); stoneWall(b, 1.6, 8, SCREEN_Z, 1.9); stoneWall(b, SCREEN_Z, z2, -8, 1.9, 'z'); stoneWall(b, SCREEN_Z, z2, 8, 1.9, 'z'); stoneWall(b, -8, 8, z2, 1.9);
    far(b, (z1 + z2) / 2, 16);
    // The painting I came in by: seen from in here it is a window on the tea party's dark room.
    cameBy(b, 0, z2, '#2a1b13', K.dark, 2.4, 2.1); for (const s of [-1, 1]) b.box(0.5, 0.42, 0.02, s * 0.62, 1.35, z2 - 0.47, '#31466e', { basic: true }); b.add(new THREE.SphereGeometry(0.13, 14, 10), '#ffe9b4', 0, 1.25, z2 - 0.48, { basic: true, sz: 0.2 });
    for (const s of [-1, 1]) for (const k of [0, 1]) { const q = paintedLeaf(s < 0 ? k : 3 - k, 0.5, 2.0); q.position.set(s * (1.75 + k * 0.52), 1.08, z2 - 0.47); q.rotation.y = Math.PI; yard.add(q); }
    for (const [x, z, h] of [[-9.6, -84, 5], [9.4, -80, 4.4], [-9.4, -74, 4.2]]) pine(b, x, z, h);
    for (const s of [-1, 1]) { b.box(0.22, 2.7, 0.22, s * 1.62, 1.35, SCREEN_Z, K.dark); block(s * 4.9, SCREEN_Z, 6.4, 0.7); block(s * 8.1, -77, 0.8, 16); }
    b.box(3.9, 0.2, 0.26, 0, 2.72, SCREEN_Z, K.dark); block(0, z2, 16, 0.6);
    b.box(3.2, 2.5, 0.02, 0, 1.3, SCREEN_Z - 0.5, '#bcd98e', { basic: true }); // (the garden's light, behind the screen)
    // The round table, the five places.
    b.add(new THREE.CylinderGeometry(1.4, 1.4, 0.09, 36), K.wood, 0, 0.72, CZ); b.add(new THREE.CylinderGeometry(1.3, 1.1, 0.14, 36), K.dark, 0, 0.61, CZ); b.add(new THREE.CylinderGeometry(0.3, 0.7, 0.55, 14), K.dark, 0, 0.28, CZ);
    L.seats.forEach((q, i) => { b.add(new THREE.CylinderGeometry(0.23, 0.26, 0.38, 16), K.wood, q.x, 0.19, q.z); b.add(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 16), [K.red, K.navy, '#587a4f', '#b98a3a', '#7d5a75'][i], q.x, 0.41, q.z); block(q.x, q.z, 0.5, 0.5); });
    for (const a of [0, Math.PI / 4]) { const s = 1.22; block(0, CZ, a ? s * 2.3 : s * 1.7, a ? s * 1.7 : s * 2.3); }
    // (cups drunk long ago, heaped in the middle; a pot; a plate of dasik)
    for (let i = 0; i < 9; i++) b.add(new THREE.CylinderGeometry(0.06, 0.04, 0.07, 12), [K.white, K.celadon][i % 2], Math.cos(i * 2.4) * (0.12 + i * 0.035), 0.8 + (i % 3 === 0 ? 0.06 : 0), CZ + Math.sin(i * 2.4) * (0.12 + i * 0.035), { rz: (i % 4) * 0.4 });
    b.add(new THREE.SphereGeometry(0.15, 16, 10), K.white, 0.48, 0.87, CZ + 0.16, { sy: 0.8 }); b.add(new THREE.CylinderGeometry(0.02, 0.035, 0.18, 8), K.white, 0.65, 0.91, CZ + 0.16, { rz: -0.8 });
    // The gong's frame, and the red cord from it to the screen.
    for (const s of [-1, 1]) b.box(0.1, 1.8, 0.1, L.gong.x + s * 0.62, 0.9, L.gong.z, K.dark); b.box(1.5, 0.12, 0.14, L.gong.x, 1.82, L.gong.z, K.red); b.box(1.5, 0.08, 0.5, L.gong.x, 0.05, L.gong.z, K.dark); block(L.gong.x, L.gong.z, 1.5, 0.5);
    const cord = (x1, y1, z1a, x2, y2, z2a) => { const d = new THREE.Vector3(x2 - x1, y2 - y1, z2a - z1a), len = d.length(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); b.add(new THREE.CylinderGeometry(0.022, 0.022, len, 6), K.red, (x1 + x2) / 2, (y1 + y2) / 2, (z1a + z2a) / 2, { rx: e.x, ry: e.y, rz: e.z }); };
    cord(L.gong.x, 1.88, L.gong.z, 1.7, 2.6, SCREEN_Z + 0.2); cord(1.7, 2.6, SCREEN_Z + 0.2, -1.3, 2.55, SCREEN_Z + 0.16);
    b.box(0.5, 0.06, 0.4, 3.4, 0.36, -77.1, K.wood); for (const dx of [-0.2, 0.2]) b.box(0.05, 0.34, 0.3, 3.4 + dx, 0.17, -77.1, K.dark); block(3.4, -77.1, 0.5, 0.4); // (the little side table, with room for one cup)
    // A sundial: a bronze bowl whose shadow stands still.
    b.add(new THREE.CylinderGeometry(0.3, 0.38, 0.7, 10), K.stone, L.props[0].x, 0.35, L.props[0].z); b.add(new THREE.SphereGeometry(0.36, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), K.brass, L.props[0].x, 1.06, L.props[0].z); b.add(new THREE.CircleGeometry(0.35, 24).rotateX(-Math.PI / 2), '#6b5220', L.props[0].x, 1.0, L.props[0].z); b.add(new THREE.ConeGeometry(0.02, 0.3, 6), K.ink, L.props[0].x, 1.05, L.props[0].z, { rz: 1.2 }); block(L.props[0].x, L.props[0].z, 0.8, 0.8);
    b.flush(yard);
    gate(0, SCREEN_Z, 3.4, 0.6, () => false); // (gone through by its action)
  }
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(), q = paintedLeaf(i, 0.72, 2.2);
    mesh(new THREE.BoxGeometry(0.82, 2.36, 0.05), lam(K.dark), 0, 1.2, 0, g); q.position.set(0, 1.2, 0.03); g.add(q);
    yard.add(g); leaves.push(g);
  }
  mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 32).rotateX(Math.PI / 2), lam(K.brass, { emissive: '#3a2604' }), 0, -0.62, 0, gong); mesh(new THREE.SphereGeometry(0.14, 16, 10), lam('#b98a2e'), 0, -0.62, 0.03, gong); for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.26, 5), lam(K.red), s * 0.2, -0.12, 0, gong);
  gong.position.set(L.gong.x, 1.78, L.gong.z); yard.add(gong);
  for (let i = 0; i < SEATS; i++) { const p = seatAt(i, 1.08), g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.085, 0.055, 0.1, 16), lam(K.celadon), 0, 0.05, 0, g); mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.005, 16), lam(K.tea), 0, 0.099, 0, g); g.position.set(p.x, 0.765, p.z); yard.add(g); cups.push(g); }
  const aside = cups[0].clone(); aside.position.set(3.4, 0.39, -77.1); yard.add(aside);
  {
    const hatter = makeHatter(), hare = makeRabbit({ fur: '#a9794c', vest: '#c99a2e', trim: '#587a4f', hare: true }), mouse = makeDormouse();
    hatter.root.scale.setScalar(1); hare.root.scale.setScalar(1.5); mouse.root.scale.setScalar(0.3);
    guests.push({ root: hatter.root, y: 0, run: (dt) => hatter.animate(dt, 0, true) }, { root: hare.root, y: 0.42, run: (dt) => hare.pose(dt, 'tea') }, { root: mouse.root, y: 0.44, run: (dt) => mouse.tick(dt), mouse });
    guests.forEach((g, i) => { g.a = Y.at[i]; g.to = Y.at[i]; yard.add(g.root); });
  }
  const smile3 = makeSmile(0.6), smile4 = makeSmile(0.4), smile5 = makeSmile(1.6);
  smile3.position.set(1.2, 2.2, SCREEN_Z + 0.3); yard.add(smile3);
  const catY = makeCat(); yard.add(catY.root); catY.fade(0); catY.wear(true, true);

  // --- The Queen's peonies ----------------------------------------------------------------------
  const trees = [], G = { wet: [], white: null, moved: false, u: 0 };
  {
    const b = new Batch();
    b.box(18, 0.1, 26, 0, -0.05, -103, K.grass); b.box(70, 0.1, 70, 0, -0.16, -103, K.grass2); b.box(2.2, 0.02, 9, 0, 0.005, -94.8, K.sand); b.box(1.8, 0.02, 11, 0, 0.005, -107, K.sand);
    stoneWall(b, -116, -90, -9, 1.7, 'z'); stoneWall(b, -116, -90, 9, 1.7, 'z'); stoneWall(b, -9, 9, -90, 1.7); block(0, -90, 18, 0.7); for (const s of [-1, 1]) block(s * 9, -103, 0.8, 26);
    far(b, -103, 28); cameBy(b, 0, -90, '#f2c48d', K.dark, 2.6);
    // The clipped hedge, either side of the row.
    for (const s of [-1, 1]) { b.box(4.4, 1.7, 1.1, s * 6.75, 0.85, ROW_Z, K.leaf2); for (let i = 0; i < 12; i++) b.add(new THREE.SphereGeometry(0.34, 8, 6), i % 2 ? K.leaf : K.leaf2, s * (4.8 + i * 0.36), 1.6, ROW_Z + (i % 3 - 1) * 0.3); block(s * 6.85, ROW_Z, 4.5, 1.1); }
    // The well, with a gourd dipper on its rim.
    b.add(new THREE.CylinderGeometry(0.7, 0.8, 0.75, 16, 1, true), K.stone, L.well.x, 0.37, L.well.z); b.add(new THREE.TorusGeometry(0.7, 0.1, 8, 24).rotateX(Math.PI / 2), K.stone2, L.well.x, 0.75, L.well.z); b.add(new THREE.CircleGeometry(0.66, 24).rotateX(-Math.PI / 2), K.water, L.well.x, 0.6, L.well.z, { basic: true }); block(L.well.x, L.well.z, 1.5, 1.5);
    b.box(0.12, 1.3, 0.12, L.props[5].x, 0.65, L.props[5].z, K.dark); b.box(1.0, 0.6, 0.06, L.props[5].x, 1.3, L.props[5].z, K.paper); for (let i = 0; i < 3; i++) b.box(0.05, 0.36, 0.01, L.props[5].x - 0.25 + i * 0.25, 1.3, L.props[5].z + 0.035, K.ink); block(L.props[5].x, L.props[5].z, 0.8, 0.3);
    // Red prints that end at the row; the gardeners' pots of paint.
    for (let i = 0; i < 7; i++) { const x = 2.4 - i * 0.32 + (i % 2) * 0.12, z = -95.6 - i * 0.5; b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 10), '#b02a34', x, 0.02, z); for (const k of [-1, 0, 1]) b.add(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 8), '#b02a34', x + k * 0.05, 0.02, z - 0.085); }
    for (const x of [-2.7, 0.9, 2.9]) { b.add(new THREE.CylinderGeometry(0.15, 0.12, 0.2, 14), K.white, x + 0.45, 0.1, ROW_Z + 1.5); b.add(new THREE.CylinderGeometry(0.135, 0.135, 0.01, 14), '#c22f3a', x + 0.45, 0.2, ROW_Z + 1.5); }
    // The mushroom: two caps of lingzhi, the larger with a pale rim.
    const m = L.mushroom;
    b.add(new THREE.CylinderGeometry(0.16, 0.24, 0.95, 12), K.stem, m.x, 0.47, m.z); b.add(new THREE.CylinderGeometry(0.95, 0.7, 0.16, 28), K.cap, m.x, 1.0, m.z); b.add(new THREE.TorusGeometry(0.93, 0.07, 8, 32).rotateX(Math.PI / 2), K.rim, m.x, 1.0, m.z); b.add(new THREE.CylinderGeometry(0.1, 0.13, 0.5, 10), K.stem, m.x + 0.75, 0.25, m.z + 0.6); b.add(new THREE.CylinderGeometry(0.42, 0.3, 0.1, 20), K.cap, m.x + 0.75, 0.53, m.z + 0.6); block(m.x, m.z, 1.1, 1.1);
    // The far wall, the jars one can climb by, the gatehouse at its end with a hole at the wall's top.
    stoneWall(b, -9, 7.2, WALL_Z, WALL_H - 0.28); b.box(16.2, 0.06, 0.5, -0.9, WALL_H - 0.03, WALL_Z, K.tile2);
    for (const [dx, dz, r, h] of [[0, 0, 0.42, 0.95], [0.8, 0.25, 0.32, 0.6], [-0.75, 0.2, 0.34, 0.7]]) { b.add(new THREE.SphereGeometry(r, 18, 12), K.jar, L.jars.x + dx, h / 2, L.jars.z + dz, { sy: h / 2 / r }); b.add(new THREE.CylinderGeometry(r * 0.66, r * 0.7, 0.08, 18), K.jar2, L.jars.x + dx, h, L.jars.z + dz); block(L.jars.x + dx, L.jars.z + dz, r * 1.6, r * 1.4); }
    b.box(1.9, 3.6, 2.6, 8.1, 1.8, WALL_Z, K.mortar); b.box(2.5, 0.2, 3.4, 8.0, 3.7, WALL_Z, K.tile); b.box(2.1, 0.3, 2.6, 8.0, 3.95, WALL_Z, K.tile2); block(8.1, WALL_Z, 1.9, 2.6);
    b.box(0.03, 0.34, 0.26, 7.13, WALL_H + 0.17, WALL_Z, '#fff0b8', { basic: true }); for (const s of [-1, 1]) b.box(0.05, 0.4, 0.04, 7.12, WALL_H + 0.2, WALL_Z + s * 0.15, K.red); b.box(0.05, 0.04, 0.34, 7.12, WALL_H + 0.38, WALL_Z, K.red);
    lattice(b, 6.2, 0.75, WALL_Z + 0.26, 1.3, 1.0, 0, '#fff0b8', 6, 4); // (a barred window low in the wall: light, and a hand's width between the bars)
    b.flush(garden);
    gate(-0.9, WALL_Z, 16.4, 0.6, () => S2.onWall);
  }
  const petal = new THREE.SphereGeometry(0.14, 9, 7), eye = new THREE.SphereGeometry(0.055, 8, 6), yellow = lam('#e8c14a');
  for (let i = 0; i < TREES; i++) {
    const g = new THREE.Group(), mat = lam('#c22f3a'), leaf = lam(i % 2 ? K.leaf : K.leaf2);
    mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.7, 8), lam(K.wood), 0, 0.35, 0, g); mesh(new THREE.SphereGeometry(0.4, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), lam('#6b4a30'), 0, 0, 0, g).scale.y = 0.35;
    for (const [x, y, z, r] of [[0, 1.05, 0, 0.62], [-0.42, 0.85, 0.05, 0.45], [0.42, 0.85, 0.05, 0.45], [0, 1.45, 0, 0.42]]) mesh(new THREE.SphereGeometry(r, 12, 9), leaf, x, y, z, g);
    for (const [x, y, z] of [[0, 1.2, 0.6], [-0.42, 1.0, 0.48], [0.42, 1.02, 0.47], [-0.22, 1.55, 0.36], [0.26, 1.56, 0.34], [-0.62, 1.28, 0.2], [0.62, 1.3, 0.2], [0, 0.82, 0.58], [0, 1.2, -0.6], [0.4, 1.4, -0.4], [-0.4, 1.4, -0.4]]) {
      const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = Math.atan2(x, z);
      for (let k = 0; k < 5; k++) { const q = mesh(petal, mat, Math.cos(k * 1.257) * 0.1, Math.sin(k * 1.257) * 0.1, 0, f); q.scale.z = 0.55; }
      mesh(eye, yellow, 0, 0, 0.07, f); g.add(f);
    }
    g.position.set(treeX(i), 0, ROW_Z); garden.add(g);
    trees.push({ g, mat, wash: 0, shake: 0 });
    gate(treeX(i), ROW_Z, 1.75, 1.0, () => G.moved && G.white === i);
  }
  // The gardeners: long cards of tujeon, with a brush.
  const cards = [-2.7, 0.9, 2.9].map((x, n) => {
    const g = new THREE.Group(), ink = lam(K.ink);
    mesh(new THREE.BoxGeometry(0.34, 1.15, 0.05), lam(K.paper), 0, 0.85, 0, g); for (let k = 0; k < 3 + n; k++) mesh(new THREE.BoxGeometry(0.2 - (k % 2) * 0.07, 0.035, 0.055), ink, (k % 2) * 0.03, 0.45 + k * 0.11, 0, g).rotation.z = (k % 2 ? -1 : 1) * 0.35;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.022, 8, 6), ink, s * 0.07, 1.24, 0.03, g); mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 6), ink, s * 0.09, 0.14, 0, g); }
    mesh(new THREE.ConeGeometry(0.3, 0.16, 18), lam('#d3b06c'), 0, 1.5, 0, g);
    const arm = new THREE.Group(); arm.position.set(0.17, 1.0, 0); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), ink, 0, 0.2, 0, arm); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 6), lam(K.wood), 0, 0.52, 0, arm); mesh(new THREE.ConeGeometry(0.035, 0.12, 8), lam('#c22f3a'), 0, 0.74, 0, arm); g.add(arm);
    g.position.set(x, 0, ROW_Z + 1.25); g.rotation.y = Math.PI + 0.25 * (n - 1); garden.add(g); block(x, ROW_Z + 1.25, 0.35, 0.25);
    return { g, arm, n };
  });
  // The dipper: on the well's rim, or in my hand.
  const dipper = new THREE.Group(); mesh(new THREE.SphereGeometry(0.14, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lam('#d9a95a', { side: THREE.DoubleSide }), 0, 0, 0, dipper); mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 7).rotateX(Math.PI / 2), lam('#c08e42'), 0, 0, 0.24, dipper); const scoop = mesh(new THREE.CircleGeometry(0.125, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: K.water }), 0, -0.02, 0, dipper); garden.add(dipper);
  // The silkworm: one by the mushroom, one as large as I am when small.
  function makeWorm() {
    const g = new THREE.Group(), body = lam('#f4f0e2'), seg = [];
    for (let i = 0; i < 7; i++) seg.push(mesh(new THREE.SphereGeometry(0.5 - i * 0.03, 16, 12), body, 0, i === 0 ? 1.25 : i === 1 ? 0.8 : 0.45, -(i < 2 ? i * 0.25 : 0.2 + (i - 1) * 0.55), g));
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.06, 10, 8), lam(K.ink), s * 0.19, 1.32, 0.45, g); mesh(new THREE.SphereGeometry(0.08, 10, 8), lam('#eeb0ae'), s * 0.3, 1.17, 0.36, g); for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.09, 8, 6), body, s * 0.3, 0.7 - k * 0.16, 0.16 - k * 0.35, g); }
    mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.3, 16), lam(K.ink), 0, 1.8, 0, g); mesh(new THREE.BoxGeometry(0.5, 0.26, 0.05), lam(K.ink), 0, 1.98, -0.12, g); // (a scholar's indoor hat)
    return { g, seg };
  }
  const wormS = makeWorm(), wormB = makeWorm();
  wormS.g.scale.setScalar(1 / SCALE); wormS.g.position.set(L.mushroom.x + 0.1, 1.08, L.mushroom.z + 0.3); garden.add(wormS.g);
  const catG = makeCat(); garden.add(catG.root); catG.fade(0); catG.wear(true, true);
  smile4.position.set(7.0, WALL_H + 0.55, WALL_Z + 0.1); garden.add(smile4);

  // --- Beside the mushroom, small ------------------------------------------------------------------
  {
    const b = new Batch(), zc = -131;
    b.box(120, 0.2, 120, 0, -0.1, zc, K.grass2); b.box(17, 0.04, 17, 0, 0.0, zc, '#8a6a45');
    for (let i = 0; i < 90; i++) { const a = i * 2.399, r = 9.4 + (i % 9) * 1.3, h = 5 + (i % 5) * 1.6; b.add(new THREE.ConeGeometry(0.34, h, 4), i % 2 ? K.leaf : K.grass, Math.cos(a) * r, h / 2, zc + Math.sin(a) * r, { rz: Math.cos(a) * -0.16, rx: Math.sin(a) * 0.16 }); }
    for (let i = 0; i < 16; i++) b.add(new THREE.SphereGeometry(0.25 + (i % 4) * 0.12, 8, 6), K.stone, ((i * 4.7) % 15) - 7.5, 0.12, zc - 7 + ((i * 3.1) % 14), { sy: 0.6 });
    const cap = (x, z, r, h, s) => { b.add(new THREE.CylinderGeometry(s * 0.7, s, h, 18), K.stem, x, h / 2, z); b.add(new THREE.CylinderGeometry(r, r * 0.74, r * 0.17, 36), K.cap, x, h, z); b.add(new THREE.TorusGeometry(r * 0.98, r * 0.07, 10, 40).rotateX(Math.PI / 2), K.rim, x, h, z); block(x, z, s * 1.9, s * 1.9); };
    cap(L.stem.x, L.stem.z, 5.2, 6.6, 1.1); cap(L.worm.x, L.worm.z, 1.6, 0.9, 1.0);
    for (const [x, z, w, d] of [[-8.6, zc, 0.8, 18], [8.6, zc, 0.8, 18], [0, -139.6, 18, 0.8], [0, -122.4, 18, 0.8]]) block(x, z, w, d);
    b.flush(grass);
    wormB.g.position.set(L.worm.x, 0.98, L.worm.z + 0.3); wormB.g.scale.setScalar(1.05); grass.add(wormB.g);
  }

  // --- On the wall, small ------------------------------------------------------------------------------
  {
    const b = new Batch(), z1 = -168.6, z2 = -144, zc = (z1 + z2) / 2, len = z2 - z1;
    b.box(5, 0.4, len, 0, -0.2, zc, K.tile); b.box(140, 0.4, 140, 0, -12.4, zc, K.grass2); b.box(4.6, 12, len, 0, -6.3, zc, K.mortar);
    for (let z = z1 + 0.8; z < z2; z += 1.6) { b.box(4.9, 0.05, 0.1, 0, 0.01, z, K.tile2); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 12).rotateX(Math.PI / 2), K.tile2, s * 2.5, 0.05, z); }
    for (const s of [-1, 1]) block(s * 2.6, zc, 0.9, len);
    block(0, z2 + 0.2, 6, 0.6);
    // The gatehouse: its hole at the end, with the light of another yard in it.
    b.box(24, 20, 1, 0, 12.6, z1 - 0.9, K.mortar); for (const s of [-1, 1]) b.box(11, 2.8, 1, s * 6.6, 1.2, z1 - 0.9, K.mortar); b.box(24, 13, 1, 0, -6.8, z1 - 0.9, K.mortar);
    b.box(2.3, 2.6, 0.05, 0, 1.2, z1 - 1.3, '#fff0b8', { basic: true }); for (const s of [-1, 1]) b.box(0.3, 2.9, 0.5, s * 1.2, 1.3, z1 - 0.5, K.red); b.box(2.8, 0.3, 0.5, 0, 2.75, z1 - 0.5, K.red);
    block(0, z1 - 0.3, 6, 0.8);
    for (const [x, z, h] of [[-13, -150, 15], [14, -158, 17], [-15, -164, 14]]) { b.add(new THREE.CylinderGeometry(0.5, 0.9, h + 12, 10), K.wood, x, h / 2 - 6, z); b.add(new THREE.SphereGeometry(4.6, 14, 10), K.leaf2, x, h * 0.55, z); for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.75, 10, 8), '#c22f3a', x - Math.sign(x) * (3 + (i % 3)), h * 0.55 - 2 + (i % 5), z - 3 + i * 0.75); }
    b.flush(wall);
    smile5.position.set(1.7, 3.6, z1 + 0.2); wall.add(smile5);
  }
  const catW = makeCat(), rabW = makeRabbit();
  for (const q of [catW, rabW]) { q.root.scale.setScalar(SCALE * 0.8); wall.add(q.root); q.fade(0); }
  catW.wear(true, true);

  // --- What changes --------------------------------------------------------------------------------------
  const S2 = { onWall: false, dip: null }; // dip: null (on the well), 'empty', 'full'
  let t = 0, runs = [], cupAt = null;
  const start = (cat, from, steps, o) => { const r = runCat(cat, from, steps, o); runs = runs.filter((q) => !q.over); runs.push(r); return r; };
  // The table as the rules have it: who sits where, the cups, the screen's leaves.
  function seats(s, { now = false, stroke = false } = {}) {
    s.at.forEach((to, i) => { const g = guests[i]; if (now) g.a = g.to = to; else { let d = (to - g.to) % SEATS; if (d < 0) d += SEATS; g.to += d; } });
    Object.assign(Y, { at: [...s.at], cups: [...s.cups], leaf: s.leaf });
    if (stroke) Y.swing = 1;
    if (now) Y.u = s.leaf / LEAVES;
  }
  const knock = () => { cupAt = { t: 0 }; };
  function tickYard(dt) {
    Y.swing = Math.max(0, Y.swing - dt * 0.45);
    gong.rotation.x = Math.sin(t * 9) * 0.3 * Y.swing;
    Y.u += (Math.min(1, Y.leaf / LEAVES) - Y.u) * Math.min(1, dt * 3);
    leaves.forEach((g, i) => { const w = 0.78 * (1 - Y.u * 0.8); g.position.set(-1.17 - Y.u * 0.2 + i * w, 0, SCREEN_Z + 0.1); g.rotation.y = (i % 2 ? 1 : -1) * (0.22 + Y.u * 1.15); });
    for (const g of guests) {
      const left = g.to - g.a, step = Math.min(left, dt * (1.1 + left * 0.8)); g.a += step;
      const p = seatAt(g.a, 2), air = Math.min(1, left * 3) * Math.abs(Math.sin((g.a % 1) * Math.PI));
      g.root.position.set(p.x, g.y + air * 0.45, p.z); g.root.rotation.y = Math.atan2(-p.x, CZ - p.z);
      if (g.a > 50 && left < 1e-3) { g.a -= 50; g.to -= 50; }
      g.run(dt);
    }
    cups.forEach((c, i) => { c.visible = Y.cups[i] || (i === DOOR_SEAT && !!cupAt); });
    const c = cups[DOOR_SEAT], p = seatAt(DOOR_SEAT, 1.08);
    if (cupAt) { cupAt.t += dt; const u = cupAt.t; c.position.set(p.x - u * 0.9, Math.max(0.04, 0.765 + u * 0.6 - u * u * 4.4), p.z - u * 0.5); c.rotation.z = u * 5; if (u > 1.1) cupAt = null; } else { c.position.set(p.x, 0.765, p.z); c.rotation.z = 0; }
    aside.visible = Y.cups.includes(false) && !cupAt && !Y.broken;
  }
  function tickGarden(dt, pos, ry) {
    G.u += ((G.moved ? 1 : 0) - G.u) * Math.min(1, dt * 2);
    trees.forEach((q, i) => {
      q.wash = Math.max(0, q.wash - dt); q.shake = Math.max(0, q.shake - dt);
      const pale = i === G.white && (q.wash > 0 || G.moved);
      q.mat.color.lerp(pale ? WHITE : RED, Math.min(1, dt * (pale ? 2.4 : 0.8)));
      q.g.rotation.z = Math.sin(t * 24) * 0.05 * Math.min(1, q.shake);
      const m = i === G.white ? G.u : 0;
      q.g.position.set(treeX(i) + m * 1.3, 0, ROW_Z - m * 2);
    });
    for (const c of cards) { c.arm.rotation.x = 0.5 + Math.sin(t * 3 + c.n * 2) * 0.28; c.g.rotation.z = Math.sin(t * 1.4 + c.n) * 0.04; }
    scoop.visible = S2.dip === 'full';
    if (S2.dip && pos) { dipper.position.set(pos.x + Math.sin(ry) * 0.42, pos.y + 0.66, pos.z + Math.cos(ry) * 0.42); dipper.rotation.y = ry + Math.PI; } else { dipper.position.set(L.well.x - 0.62, 0.95, L.well.z + 0.2); dipper.rotation.y = 0.6; }
    if (S2.onWall && pos) { pos.z = WALL_Z; pos.x = Math.max(-7.6, Math.min(L.wallEnd + 0.3, pos.x)); }
  }
  const wriggle = (w) => w.seg.forEach((q, i) => { if (i > 1) q.position.y = 0.45 + Math.max(0, Math.sin(t * 2 - i * 0.8)) * 0.09; });

  // The cat at the tea: off goes the cup before the screen, the gong, and in where nobody sits.
  function catYard(o = {}) {
    const q = seatAt(DOOR_SEAT, 0.75);
    return start(catY, [-7.9, 2.1, -78, 1.2], [
      { wait: 1.4, pose: 'sit', ev: 'seen' }, { go: [-5.6, 0, -77.4], t: 0.7, hop: 0.4 }, { go: [-2.1, 0, -78.6], t: 1.7 }, { go: [-0.85, 0.77, -79.6], t: 0.55, hop: 0.4 }, { go: [q.x - 0.3, 0.77, q.z], t: 0.8 },
      { wait: 0.9, pose: 'reach', face: Math.PI }, { wait: 0.9, pose: 'up', face: Math.PI, ev: 'cup' }, { go: [1.0, 0.77, -79.5], t: 0.9 }, { go: [2.6, 0, -78.4], t: 0.6, hop: 0.3 }, { go: [L.gong.x, 0, L.gong.z + 0.75], t: 1.3 },
      { wait: 0.6, pose: 'reach', face: Math.PI }, { wait: 2.0, pose: 'up', face: -2.4, ev: 'gong' }, { go: [3.3, 0, -80.4], t: 1.2 }, { go: [1.5, 0, -82.5], t: 0.9 }, { go: [0.4, 0, -82.8], t: 0.5 }, { fade: 0.5, ev: 'in' },
    ], { ...o });
  }
  // And later: up by the jars, along the top of the wall, and in at the hole.
  function catWall(o = {}) {
    return start(catG, [-4.2, 0, -108.4, Math.PI], [
      { wait: 1.0, pose: 'sit', ev: 'seen' }, { go: [-5.9, 0, -111.2], t: 1.4 }, { go: [L.jars.x, 1.0, L.jars.z], t: 0.5, hop: 0.3 }, { wait: 0.4 }, { go: [-5.6, WALL_H, WALL_Z], t: 0.5, hop: 0.35 }, { go: [0, WALL_H, WALL_Z], t: 2.6, ev: 'along' }, { go: [6.6, WALL_H, WALL_Z], t: 2.8 },
      { wait: 0.6, pose: 'up', face: Math.PI / 2 }, { go: [7.2, WALL_H, WALL_Z], t: 0.6 }, { fade: 0.4, ev: 'in' },
    ], { ...o });
  }
  function catLast(o = {}) { return start(catW, [0, 0, -168, 0], [{ wait: 1.0, pose: 'sit', face: 0 }, { go: [0.8, 0, -163.6], t: 1.4 }, { wait: 4.2, pose: 'sit', face: 0, ev: 'says' }, { go: [0, 0, -168], t: 1.4 }, { fade: 0.8 }], o); }
  function rabbitLast(o = {}) { return start(rabW, [-1, 0, -168, 0], [{ go: [-0.9, 0, -164], t: 0.9 }, { wait: 2.6, pose: 'up', face: 0, ev: 'late' }, { go: [0, 0, -168], t: 0.8 }, { fade: 0.3 }], o); }

  function reset() {
    runs.forEach((r) => r.stop()); runs = []; cupAt = null;
    seats(seatsAtFirst(), { now: true });
    Object.assign(S2, { onWall: false, dip: null });
    Object.assign(G, { white: null, moved: false, u: 0 });
    trees.forEach((q) => { q.wash = q.shake = 0; q.mat.color.copy(RED); });
    for (const s of [smile3, smile4, smile5]) s.userData.want = 0;
  }
  return {
    kit: { stoneWall, far, pine, cameBy }, // (for the places behind the wall: escape-cheshire-court-scene.js)
    S2, seats, knock, catYard, catWall, catLast, rabbitLast, reset,
    smiles: [smile3, smile4, smile5],
    smile(n, on) { for (const s of n === 3 ? [smile3] : [smile4, smile5]) s.userData.want = on ? 1 : 0; },
    broken(on) { Y.broken = on; },
    wash(i) { trees[i].wash = 6; trees[i].shake = 0.5; },
    shake(i) { trees[i].shake = 1; },
    know(white, moved) { if (white != null) G.white = white; G.moved = !!moved; },
    paleAt: (i) => i === G.white && trees[i].wash > 0,
    wakeMouse: () => guests[2].mouse.wake(),
    get on() { return runs.some((r) => !r.over); },
    floorAt: (id, x, z) => (id === 'garden' && S2.onWall && Math.abs(z - WALL_Z) < 0.6 ? WALL_H : 0),
    tick(dt, zone, pos, ry) {
      t += dt;
      if (zone === 'yard') tickYard(dt); else if (zone === 'garden') { tickGarden(dt, pos, ry); wriggle(wormS); } else if (zone === 'grass') wriggle(wormB);
      for (const r of runs) r.tick(dt);
    },
  };
}
