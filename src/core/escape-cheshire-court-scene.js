// 「웃음이 남은 자리」, the places of chapters 3 and 4 (rules:
// escape-cheshire-court.js), behind the Queen's wall:
//   field  jangchigi: a crane for a stick, a hedgehog for a ball
//   shade  a lamp, a paper wall, and a cat's head with no body
//   pond   the dancing floor of the turtle and the haetae
//   court  the King and the Queen, a covered table, an empty dish
//   under  beneath that table, as a small body sees it
//   stair  the court come down as a pack of cards
// and what chapter 4 adds to the tea room. Built by escape-cheshire.js.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { createCharacter } from './character.js';
import { makeGat } from './pungmul-props.js';
import { BOARD, DIRS, roll, SPOTS, THINGS, noShade, LEDGE, SLOTS, CARDS, FALLEN } from './escape-cheshire-court.js';

const CELL = 1.5, U = 0.24; // a cell of the board; a stroke of a card, in height
const cellAt = ([x, y]) => ({ x: (x - BOARD.gate) * CELL, z: -195 + y * CELL });
const PAPER_Z = -221, POND = { x: 0, z: -238 }, MATE = { x: 0, z: -244 }, PAD = 1.55, TABLE = { x: 0, z: -264 }, UZ = -292, STAIR_Z = -318;
const padsOf = (c) => Object.fromEntries(Object.entries(DIRS).map(([d, [dx, dz]]) => [d, { x: c.x + dx * PAD, z: c.z + dz * PAD }]));
export const COURT_LAYOUT = {
  zones: { field: [-9, 9, -200, -175], shade: [-8, 8, -224, -202], pond: [-9, 9, -250, -227], court: [-9, 9, -276, -251], under: [-10, 10, -302, -282], stair: [-9, 9, -328, -306] },
  fieldIn: { x: 0, z: -181.4 }, crane: { x: 6.7, z: -185.4 }, call: { x: -4.2, z: -183.6 }, fieldOut: { x: 0, z: -196.6 }, queen: { x: -7.5, z: -190.5 },
  shadeIn: { x: 0, z: -207.6 }, lamp: { x: 0, z: -211.2 }, spots: { body: { x: 0, z: -213.4 }, tail: { x: 2.7, z: -215.6 }, legs: { x: 0, z: -217.8 } }, shelfOf: Object.fromEntries(THINGS.map((id, i) => [id, { x: -6.3, z: -209.8 - i * 1.7 }])), shadeOut: { x: 5.8, z: -220.4 },
  pondIn: { x: 0, z: -232.6 }, floor: POND, pads: padsOf(POND), matePads: padsOf(MATE), haetae: { x: 5.2, z: -240 }, pondOut: { x: -5, z: -245.6 },
  courtIn: { x: 0, z: -257 }, cloth: TABLE, throne: { x: 0, z: -269.6 },
  underIn: { x: 0, z: UZ + 3.2 }, crumbs: [{ x: -4.6, z: UZ + 1.2 }, { x: 3.4, z: UZ + 2.6 }, { x: 4.9, z: UZ - 3.4 }, { x: -2.4, z: UZ - 4.2 }], bean: { x: 1.1, z: UZ - 5.2 },
  stairIn: { x: -2.4, z: -310.6 }, slots: [...Array(SLOTS).keys()].map((i) => ({ x: -4.8 + i * 1.6, z: STAIR_Z })),
  watch: { x: 1.4, z: 50.3 }, chest: { x: -4.7, z: 43.9 }, sash: { x: 5.2, z: 49 }, seat: { x: 0.95, z: 49.2 }, from: { cushion: { x: 5.2, z: 50.8 }, cup: { x: 3.9, z: 49.4 }, tin: { x: 5.1, z: 44.2 } },
  props: [
    { id: 'stones', x: 5.9, z: -190.4 }, { id: 'paper', x: 0, z: -219.6 }, { id: 'keeper', x: 5.2, z: -219 }, { id: 'dish', x: 0, z: -262.9 }, { id: 'jack', x: 3.6, z: -265.6 }, { id: 'throne', x: 0, z: -269.6 },
    { id: 'shortleg', x: -5.2, z: UZ - 3 }, { id: 'cards', x: -2.4, z: -313 }, { id: 'watch', x: 1.4, z: 50.3 },
  ],
};

const K = {
  sand: '#d8bf94', sand2: '#cdb286', grass: '#7f9f5c', grass2: '#6d8f50', line: '#f1e7cf', stone: '#a79c8b', stone2: '#8b8172', wood: '#7a4c30', dark: '#4f3220', red: '#b5452f', deep: '#8c2f26', brass: '#cf9d3c', gold: '#e0b64e',
  white: '#f3efe6', paper: '#f4ead0', lit: '#ffe9b4', ink: '#231b17', navy: '#26364d', green: '#587a4f', celadon: '#a9c9b4', water: '#6fa3a8', shell: '#4f6b4e', skin: '#8fae7c', lion: '#8fa7b0', mane: '#4d6a80', cookie: '#b9742c', syrup: '#8a4a17', bean: '#5b1f1c', night: '#141026', cloth: '#a83a32',
};

export function buildCourt({ places, block, tools }) {
  const { makeCat, makeSmile, makeBowl, runCat, stoneWall, far, pine, lattice, cameBy } = tools;
  const L = COURT_LAYOUT, lam = (color, o) => new THREE.MeshLambertMaterial({ color, ...o }), flat = (color, o) => new THREE.MeshBasicMaterial({ color, ...o });
  const mesh = (geo, mat, x, y, z, to, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (r) m.rotation.set(...r); to.add(m); return m; };
  const ball = new THREE.SphereGeometry(1, 16, 12), orb = (mat, x, y, z, s, to) => { const m = mesh(ball, mat, x, y, z, to); m.scale.set(...(Array.isArray(s) ? s : [s, s, s])); return m; };
  const { field, shade, pond, court, under, stair, tea } = places;
  let t = 0;
  const people = []; // [zone, character, how it stands]
  const person = (zone, look, x, z, ry, o = {}) => {
    const c = createCharacter({ tee: null, skirt: null, hair: 'black', dye: 'black', hairStyle: 'short', ...look });
    c.root.position.set(x, o.y || 0, z); c.root.rotation.y = ry; if (o.s) c.root.scale.setScalar(o.s);
    places[zone].add(c.root); people.push({ zone, c, o, x, z, ry, nod: 0 });
    return people[people.length - 1];
  };
  const QUEEN = { model: 'hanbok-queen', skirt: 'chima-red', hairStyle: 'bun', lip: 'cherry' }, KING = { model: 'hanbok-gonryongpo' }, KEEPER = { model: 'hanbok-dallyeong' };
  const walls = (b, x, z1, z0) => { // (z0: where the ground begins; three more behind it, for the view over my shoulder)
    const z2 = z0 + 3; b.box(x * 2, 0.1, 3.6, 0, -0.06, z0 + 1.6, K.sand2); for (const s of [-1, 1]) { stoneWall(b, z1, z2, s * x, 1.9, 'z'); block(s * x, (z1 + z2) / 2, 0.8, z2 - z1); } stoneWall(b, -x, x, z2, 1.9); block(0, z2, x * 2, 0.7);
  };
  // A gate of red posts with a tiled roof, its two leaves apart (they swing).
  function gateway(b, to, x, z, w = 2) {
    for (const s of [-1, 1]) { b.box(0.26, 2.7, 0.3, x + s * (w / 2 + 0.13), 1.35, z, K.red); }
    b.box(w + 1.1, 0.24, 0.4, x, 2.72, z, K.deep); for (const s of [-1, 1]) b.box(w + 1.7, 0.1, 0.8, x, 3.0, z + s * 0.34, '#4b4f55', { rx: s * 0.5 }); b.box(w + 1.7, 0.14, 0.2, x, 3.2, z, '#3b3f45');
    b.box(w, 2.6, 0.03, x, 1.3, z - 0.3, K.lit, { basic: true });
    const leaves = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(x + s * w / 2, 0, z - 0.04); mesh(new THREE.BoxGeometry(w / 2, 2.55, 0.08), lam(K.deep), -s * w / 4, 1.28, 0, g); for (const y of [0.5, 1.3, 2.1]) mesh(new THREE.BoxGeometry(w / 2 - 0.1, 0.07, 0.11), lam(K.brass), -s * w / 4, y, 0, g); to.add(g); return g; });
    const G = { open: false, u: 0, tick(dt) { G.u += ((G.open ? 1 : 0) - G.u) * Math.min(1, dt * 2.4); leaves.forEach((g, i) => { g.rotation.y = (i ? -1 : 1) * G.u * 1.35; }); } };
    return G;
  }
  // A card of tujeon standing: paper with n strokes of ink, a face, hands.
  function cardMan(to, x, z, ry, n, o = {}) {
    const g = new THREE.Group(), ink = lam(K.ink);
    mesh(new THREE.BoxGeometry(0.46, 1.5, 0.06), lam(K.paper), 0, 1.0, 0, g); for (let i = 0; i < n; i++) mesh(new THREE.BoxGeometry(0.26 - (i % 2) * 0.08, 0.04, 0.065), ink, (i % 2) * 0.03, 0.42 + i * 0.1, 0, g).rotation.z = (i % 2 ? -1 : 1) * 0.3;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.026, 8, 6), ink, s * 0.09, 1.52, 0.035, g); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6), ink, s * 0.12, 0.14, 0, g); }
    mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 14), ink, 0, 1.8, 0, g); mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 18), ink, 0, 1.75, 0, g); // (a soldier's felt hat)
    if (o.spear) { mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.3, 6), lam(K.wood), 0.32, 1.15, 0.04, g); mesh(new THREE.ConeGeometry(0.06, 0.24, 8), lam('#b9b4aa'), 0.32, 2.4, 0.04, g); mesh(new THREE.ConeGeometry(0.09, 0.18, 8), lam(K.red), 0.32, 2.2, 0.04, g, [Math.PI, 0, 0]); }
    g.position.set(x, 0, z); g.rotation.y = ry; to.add(g);
    return g;
  }

  // --- Jangchigi -----------------------------------------------------------------------------
  const S3 = { hold: null, aim: null, ball: [...BOARD.start], out: false };
  const hog = new THREE.Group(), hogIn = new THREE.Group(), arrow = new THREE.Group();
  let path = null; // the roll under way
  let gateF;
  {
    const b = new Batch(), z2 = -178.4;
    b.box(18, 0.1, 22, 0, -0.05, -188, K.grass); b.box(70, 0.1, 70, 0, -0.16, -188, K.grass2); b.box(2.4, 0.02, 5, 0, 0.004, -181, K.sand);
    walls(b, 9, -197, z2); cameBy(b, 0, z2 + 3, K.lit, K.red, 0.5, 0.5); for (const s of [-1, 1]) { stoneWall(b, s < 0 ? -9 : 1.3, s < 0 ? -1.3 : 9, -197, 1.9); block(s * 5.2, -197, 7.8, 0.7); } block(0, -197.3, 2.8, 0.5);
    far(b, -188, 26); pine(b, -10.5, -193, 5); pine(b, 10.6, -186, 4.6);
    // The board: beaten earth, cells in chalk, and a low rope round it.
    const z0 = cellAt([0, 0]).z - CELL / 2, w = BOARD.w * CELL, d = BOARD.h * CELL;
    b.box(w, 0.02, d, 0, 0.006, z0 + d / 2, K.sand);
    for (let i = 0; i <= BOARD.w; i++) b.box(0.04, 0.006, d, -w / 2 + i * CELL, 0.02, z0 + d / 2, K.line); for (let j = 0; j <= BOARD.h; j++) b.box(w, 0.006, 0.04, 0, 0.02, z0 + j * CELL, K.line);
    const rail = (x, z, ww, dd) => b.box(ww, 0.12, dd, x, 0.07, z, K.wood);
    rail(-w / 2 - 0.08, z0 + d / 2, 0.12, d + 0.2); rail(w / 2 + 0.08, z0 + d / 2, 0.12, d + 0.2); rail(0, z0 + d + 0.08, w, 0.12); for (const s of [-1, 1]) rail(s * (w / 4 + CELL / 4), z0 - 0.08, w / 2 - CELL / 2, 0.12);
    // What stands on it: round stones, some with moss.
    BOARD.stones.forEach((q, i) => { const p = cellAt(q); b.add(new THREE.SphereGeometry(0.52, 14, 10), i % 2 ? K.stone : K.stone2, p.x, 0.16, p.z, { sy: 0.62, ry: i }); b.add(new THREE.SphereGeometry(0.3, 10, 8), i % 3 ? K.stone2 : K.grass2, p.x + 0.16, 0.36, p.z - 0.08, { sy: 0.5 }); });
    // The Queen's mat under its awning; the post with a gourd whistle; the crane's basin.
    b.box(2.2, 0.24, 2.8, L.queen.x - 0.1, 0.12, L.queen.z, K.red); for (const dx of [-0.9, 0.9]) for (const dz of [-1.2, 1.2]) b.box(0.09, 2.9, 0.09, L.queen.x - 0.1 + dx, 1.45, L.queen.z + dz, K.dark); b.box(2.5, 0.09, 3.1, L.queen.x - 0.1, 2.95, L.queen.z, K.cloth); b.box(2.54, 0.2, 3.14, L.queen.x - 0.1, 2.83, L.queen.z, K.gold); block(L.queen.x - 0.1, L.queen.z, 2.2, 2.8);
    b.box(0.1, 1.15, 0.1, L.call.x, 0.57, L.call.z, K.dark); b.add(new THREE.SphereGeometry(0.11, 12, 10), '#d9a95a', L.call.x, 1.2, L.call.z); b.add(new THREE.SphereGeometry(0.07, 12, 10), '#d9a95a', L.call.x, 1.36, L.call.z); b.add(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 8), K.dark, L.call.x, 1.46, L.call.z); block(L.call.x, L.call.z, 0.35, 0.35);
    b.add(new THREE.CylinderGeometry(0.62, 0.5, 0.16, 20), K.stone, L.crane.x, 0.08, L.crane.z); b.add(new THREE.CircleGeometry(0.54, 20).rotateX(-Math.PI / 2), K.water, L.crane.x, 0.165, L.crane.z);
    gateF = gateway(b, field, 0, -197, 2);
    b.flush(field);
    for (const [x, z, ry, n] of [[-1.7, -196.2, 0.2, 5], [1.7, -196.2, -0.2, 7], [7.6, -193.6, -1.3, 4]]) { cardMan(field, x, z, ry, n, { spear: true }); block(x, z, 0.5, 0.4); }
    // The hedgehog: a ball of spines when it is struck, and a face to look out when it lies still.
    const spine = lam('#6b4a35'), tip = lam('#d8c39c'), face = lam('#e3c49d'), ink = lam(K.ink);
    orb(spine, 0, 0, 0, 0.27, hogIn);
    for (let i = 0; i < 70; i++) { const y = 1 - (i + 0.5) / 35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4, v = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), q = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.15, 5), i % 3 ? spine : tip); q.position.copy(v).multiplyScalar(0.31); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); hogIn.add(q); }
    const look = new THREE.Group(); orb(face, 0, -0.03, 0.25, [0.15, 0.13, 0.12], look); orb(face, 0, -0.06, 0.36, [0.05, 0.045, 0.07], look); orb(ink, 0, -0.05, 0.43, 0.025, look); for (const s of [-1, 1]) { orb(ink, s * 0.065, 0.01, 0.355, 0.02, look); orb(face, s * 0.12, 0.1, 0.22, [0.045, 0.045, 0.02], look); orb(face, s * 0.11, -0.25, 0.14, [0.045, 0.03, 0.07], look); }
    hog.add(hogIn, look); hog.userData.look = look; hog.position.y = 0.3; field.add(hog);
    const am = flat('#fff3c4', { transparent: true, opacity: 0.85, depthWrite: false }); mesh(new THREE.BoxGeometry(0.1, 0.01, 0.7), am, 0, 0, 0.75, arrow); mesh(new THREE.ConeGeometry(0.2, 0.36, 3), am, 0, 0, 1.22, arrow, [Math.PI / 2, 0, 0]).scale.z = 0.05; arrow.position.y = 0.05; arrow.visible = false; field.add(arrow);
  }
  person('field', QUEEN, L.queen.x, L.queen.z, Math.PI / 2, { y: 0.24 });
  // The crane, in the basin or held by its legs under the arm: its beak is the stick's end.
  const crane = new THREE.Group(), neck = new THREE.Group();
  { const white = lam('#f7f5ef'), black = lam('#26262b'), leg = lam('#4b4a48');
    orb(white, 0, 0, 0, [0.17, 0.16, 0.32], crane); for (const s of [-1, 1]) { orb(white, s * 0.13, 0.03, -0.05, [0.05, 0.12, 0.28], crane); orb(black, s * 0.09, 0.0, -0.34, [0.05, 0.06, 0.16], crane); mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.62, 6), leg, s * 0.06, -0.42, 0, crane); }
    for (let i = 0; i < 7; i++) orb(i > 1 && i < 6 ? black : white, 0, 0.07 + i * 0.09, 0.26 + Math.sin(i * 0.9) * 0.05, [0.055, 0.065, 0.055], neck); orb(white, 0, 0.72, 0.29, [0.07, 0.065, 0.09], neck); orb(lam('#c9302c'), 0, 0.775, 0.28, [0.045, 0.025, 0.055], neck); mesh(new THREE.ConeGeometry(0.02, 0.26, 7), lam('#8d8a5a'), 0, 0.71, 0.47, neck, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) orb(black, s * 0.06, 0.74, 0.33, 0.012, neck);
    crane.add(neck); field.add(crane); }
  let swing = 0;

  function ballTo(next, { now = false } = {}) { // (null: out by the gate)
    const from = S3.ball, to = next ? cellAt(next) : { x: 0, z: -199 };
    S3.out = !next;
    if (next) S3.ball = [...next];
    if (now) { path = null; hog.position.set(to.x, 0.3, to.z); hog.visible = !!next; return; }
    const a = cellAt(from); hog.visible = true;
    path = { x: hog.position.x, z: hog.position.z, to, t: 0, len: Math.max(0.35, Math.hypot(to.x - a.x, to.z - a.z) / 6.5) };
  }
  // Which way it would go: from me, through it.
  function aim(p) { const q = cellAt(S3.ball), dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (S3.out || path || d > 1.75 || d < 0.05) return null; return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'e' : 'w') : dz > 0 ? 's' : 'n'; }
  function tickField(dt, pos, ry) {
    gateF.tick(dt);
    const look = hog.userData.look;
    if (path) {
      path.t += dt; const u = Math.min(1, path.t / path.len), e = 1 - (1 - u) ** 1.6, nx = path.x + (path.to.x - path.x) * e, nz = path.z + (path.to.z - path.z) * e;
      hogIn.rotation.x += (nz - hog.position.z) / 0.3; hogIn.rotation.z -= (nx - hog.position.x) / 0.3;
      hog.position.set(nx, 0.3 + Math.abs(Math.sin(u * 9)) * 0.06 * (1 - u), nz); look.visible = false;
      if (u >= 1) { path = null; if (S3.out) hog.visible = false; }
    } else { look.visible = true; if (pos) { const want = Math.atan2(pos.x - hog.position.x, pos.z - hog.position.z); look.rotation.y += Math.atan2(Math.sin(want - look.rotation.y), Math.cos(want - look.rotation.y)) * Math.min(1, dt * 3); } hog.position.y = 0.3 + Math.sin(t * 2.4) * 0.008; }
    S3.aim = pos && S3.hold === 'crane' ? aim(pos) : null;
    arrow.visible = !!S3.aim;
    if (S3.aim) { const [dx, dz] = DIRS[S3.aim]; arrow.position.set(hog.position.x, 0.05, hog.position.z); arrow.rotation.y = Math.atan2(dx, dz); arrow.children[0].material.opacity = 0.6 + Math.sin(t * 5) * 0.25; }
    swing = Math.max(0, swing - dt * 2.4);
    if (S3.hold === 'crane' && pos) { const s = Math.sin(swing * Math.PI); crane.position.set(pos.x + Math.sin(ry + 0.7) * 0.4, pos.y + 0.75, pos.z + Math.cos(ry + 0.7) * 0.4); crane.rotation.set(1.0 + s * 0.9, ry, 0, 'YXZ'); neck.rotation.x = Math.sin(t * 1.7) * 0.25 * (1 - s); }
    else { crane.position.set(L.crane.x, 0.82, L.crane.z); crane.rotation.set(0, -1.9, 0, 'YXZ'); neck.rotation.x = Math.sin(t * 0.8) * 0.12; }
  }

  // --- The cat's shadow -----------------------------------------------------------------------------
  // The five things, as they are: also as dark shapes on the paper.
  function thing(id) {
    const g = new THREE.Group();
    if (id === 'jar') { orb(lam('#5b3a2a'), 0, 0.34, 0, [0.34, 0.34, 0.34], g); mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 18), lam('#6d4632'), 0, 0.68, 0, g); }
    if (id === 'table') { mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 12), lam(K.wood), 0, 0.5, 0, g); mesh(new THREE.TorusGeometry(0.45, 0.03, 6, 24).rotateX(Math.PI / 2), lam(K.dark), 0, 0.54, 0, g); for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.5, 8), lam(K.dark), x, 0.25, z, g); }
    if (id === 'cane') { mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 8), lam('#a87a45'), 0, 0.42, 0, g); mesh(new THREE.TorusGeometry(0.15, 0.03, 8, 18, Math.PI * 1.15), lam('#a87a45'), 0.15, 0.85, 0, g); }
    if (id === 'basket') { const m = lam('#d3b06c', { side: THREE.DoubleSide }); for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.2 + i * 0.03, 0.016, 6, 24).rotateX(Math.PI / 2), m, 0, 0.03 + i * 0.1, 0, g); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; mesh(new THREE.BoxGeometry(0.03, 0.56, 0.015), m, Math.cos(a) * 0.28, 0.28, Math.sin(a) * 0.28, g, [0, -a + Math.PI / 2, 0]); } }
    if (id === 'fan') { const m = lam(K.paper, { side: THREE.DoubleSide }); mesh(new THREE.CircleGeometry(0.5, 20, 0.35, Math.PI - 0.7), m, 0, 0.2, 0, g); for (let i = 0; i < 7; i++) { const a = 0.4 + i * 0.39; mesh(new THREE.BoxGeometry(0.02, 0.52, 0.02), lam(K.dark), Math.cos(a) * 0.26, 0.2 + Math.sin(a) * 0.26, 0.01, g, [0, 0, a - Math.PI / 2]); } }
    return g;
  }
  const dark = flat('#33261f'), G3 = { shade: noShade(), run: 0, gone: false };
  function shadowOf(id) { // (about a unit high, its middle at 0)
    const g = new THREE.Group(), q = (geo, x, y, r) => { mesh(geo, dark, x, y, 0, g, r ? [0, 0, r] : null); };
    if (id === 'jar') { mesh(new THREE.CircleGeometry(0.5, 28), dark, 0, 0, 0, g).scale.set(1.12, 0.78, 1); q(new THREE.PlaneGeometry(0.5, 0.14), 0, 0.4); }
    if (id === 'table') { q(new THREE.PlaneGeometry(1.15, 0.14), 0, 0.4); for (const x of [-0.45, -0.28, 0.28, 0.45]) q(new THREE.PlaneGeometry(0.11, 0.85), x, -0.02); }
    if (id === 'cane') { q(new THREE.PlaneGeometry(0.1, 0.8), 0, -0.1); mesh(new THREE.RingGeometry(0.13, 0.23, 20, 1, 0, Math.PI * 1.2), dark, 0.18, 0.28, 0, g); }
    if (id === 'basket') { for (let i = 0; i < 6; i++) q(new THREE.PlaneGeometry(0.62 + i * 0.09, 0.045), 0, -0.45 + i * 0.17); for (let i = 0; i < 8; i++) q(new THREE.PlaneGeometry(0.04, 0.92), -0.38 + i * 0.109, 0, (i - 3.5) * -0.05); }
    if (id === 'fan') { mesh(new THREE.CircleGeometry(0.75, 24, 0.35, Math.PI - 0.7), dark, 0, -0.4, 0, g); q(new THREE.PlaneGeometry(0.06, 0.3), 0, -0.45); }
    return g;
  }
  const onWall = { body: [0.1, 1.72, 1.15], legs: [0.1, 0.82, 1.05], tail: [1.05, 2.05, 1.05] };
  const things = {}, shadows = new THREE.Group(), shadeOfHead = new THREE.Group(), shadowAt = {};
  let gateS, headCat, keeper, flame;
  {
    const b = new Batch();
    b.box(16, 0.1, 19, 0, -0.05, -214.5, '#b9a27c'); b.box(60, 0.1, 60, 0, -0.16, -214, '#54683f');
    walls(b, 8, -221, -205.4); cameBy(b, 0, -202.4, '#f2c48d', K.red); for (const [x1, x2] of [[-8, -3.4], [3.4, 4.7], [6.9, 8]]) { stoneWall(b, x1, x2, -221, 1.9); } block(0, -221.2, 16, 0.8);
    far(b, -214, 22, false); b.add(new THREE.CircleGeometry(1.3, 30), '#fdf3c8', -6, 8.6, -236, { basic: true });
    // The paper wall: one great sheet in a frame, lit from before.
    b.box(6.5, 3.5, 0.06, 0, 1.85, PAPER_Z, K.lit, { basic: true }); for (const s of [-1, 1]) b.box(0.2, 3.9, 0.24, s * 3.35, 1.95, PAPER_Z, K.dark); b.box(6.9, 0.2, 0.26, 0, 3.7, PAPER_Z, K.dark); b.box(6.9, 0.2, 0.26, 0, 0.1, PAPER_Z, K.dark);
    // The lamp, and three places between it and the paper: a tall stool near it, a post, a mat by the paper.
    b.add(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 18), K.brass, L.lamp.x, 0.05, L.lamp.z); b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 8), K.brass, L.lamp.x, 0.4, L.lamp.z); b.add(new THREE.CylinderGeometry(0.15, 0.09, 0.07, 16), K.brass, L.lamp.x, 0.78, L.lamp.z); block(L.lamp.x, L.lamp.z, 0.7, 0.7);
    const q = L.spots; b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 20), K.wood, q.body.x, 0.86, q.body.z); for (const [dx, dz] of [[-0.25, -0.2], [0.25, -0.2], [0, 0.28]]) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 7), K.dark, q.body.x + dx, 0.42, q.body.z + dz); block(q.body.x, q.body.z, 0.85, 0.85);
    b.add(new THREE.CylinderGeometry(0.2, 0.26, 0.6, 12), K.stone, q.tail.x, 0.3, q.tail.z); block(q.tail.x, q.tail.z, 0.5, 0.5);
    b.add(new THREE.CylinderGeometry(0.75, 0.75, 0.03, 28), K.cloth, q.legs.x, 0.02, q.legs.z); b.add(new THREE.CylinderGeometry(0.6, 0.6, 0.035, 28), '#c98f7a', q.legs.x, 0.02, q.legs.z);
    b.box(0.9, 0.42, 8.2, -6.75, 0.21, -213.2, K.wood); b.box(0.96, 0.05, 8.3, -6.75, 0.44, -213.2, K.dark); block(-6.75, -213.2, 0.95, 8.3);
    gateS = gateway(b, shade, L.shadeOut.x, -221, 1.9);
    b.flush(shade);
    flame = mesh(new THREE.SphereGeometry(0.075, 10, 8), flat('#ffb74a'), L.lamp.x, 0.9, L.lamp.z, shade); flame.scale.y = 1.7;
    for (const id of THINGS) { things[id] = thing(id); shade.add(things[id]); shadowAt[id] = shadowOf(id); shadows.add(shadowAt[id]); }
    shadows.position.z = PAPER_Z + 0.06; shade.add(shadows);
    // Its head over the paper's left, and that head's own shadow.
    mesh(new THREE.CircleGeometry(0.42, 26), dark, 0, 0, 0, shadeOfHead).scale.y = 0.88; for (const s of [-1, 1]) mesh(new THREE.CircleGeometry(0.2, 3, Math.PI / 2), dark, s * 0.24, 0.36, 0, shadeOfHead); shadeOfHead.position.set(-0.75, 2.25, 0); shadows.add(shadeOfHead);
    headCat = makeCat(); headCat.only(true); headCat.root.scale.setScalar(2.4); shade.add(headCat.root);
    keeper = person('shade', KEEPER, L.shadeOut.x, -219.7, 0); block(L.shadeOut.x, -220.6, 2, 0.6);
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 6), lam(K.wood), 0.42, 1.05, 0.12, keeper.c.root); mesh(new THREE.SphereGeometry(0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam('#b9b4aa', { side: THREE.DoubleSide }), 0.42, 2.1, 0.12, keeper.c.root).scale.x = 0.2;
  }
  const smile6 = makeSmile(0.9); smile6.position.set(-2.1, 2.1, PAPER_Z + 1.2); shade.add(smile6); // (what it leaves there)
  function setShadow(s, gone) { G3.shade = { ...s }; if (gone != null) { G3.gone = gone; if (gone && !G3.run) G3.run = 99; } }
  function tickShade(dt, pos, ry) {
    smile6.userData.want = G3.run > 4 ? 1 : 0;
    gateS.tick(dt);
    flame.scale.x = 1 + Math.sin(t * 11) * 0.12; const q = 1 + Math.sin(t * 7) * 0.008;
    if (G3.run && G3.run < 99) G3.run += dt;
    const r = G3.run > 1.6 ? G3.run - 1.6 : 0, off = r * 3.6;
    shadows.position.x = off; shadows.position.y = Math.abs(Math.sin(r * 9)) * 0.14; shadows.visible = off < 2.4 || off === 0;
    for (const id of THINGS) {
      const spot = SPOTS.find((k) => G3.shade[k] === id), g = things[id], d = shadowAt[id];
      d.visible = !!spot;
      if (spot) { const p = L.spots[spot], [x, y, k] = onWall[spot]; g.position.set(p.x, spot === 'body' ? 0.9 : spot === 'tail' ? 0.6 : 0.04, p.z); g.rotation.y = 0; d.position.set(x, y, 0); d.scale.setScalar(k * q); }
      else if (S3.hold === id && pos) { g.position.set(pos.x + Math.sin(ry) * 0.5, pos.y + 0.5, pos.z + Math.cos(ry) * 0.5); g.rotation.y = ry; }
      else { const p = L.shelfOf[id]; g.position.set(p.x - 0.4, 0.46, p.z); g.rotation.y = Math.PI / 2; }
    }
    headCat.root.visible = !G3.gone || G3.run < 4; const u = 2.2;
    headCat.root.position.set(-2.1, u - 0.85 + Math.sin(t * 1.5) * 0.06, PAPER_Z + 1.4); headCat.root.rotation.y = 0.35; headCat.pose(dt, 'stand');
    if (G3.run > 1.6 && G3.run < 99) { const k = Math.min(1, (G3.run - 1.8) / 2.6); if (k > 0) { keeper.c.root.position.set(L.shadeOut.x + k * 2.6, 0, -219.7 + k * 4); keeper.c.root.rotation.y = 0.6; keeper.speed = k < 1 ? 1 : 0; keeper.c.root.visible = k < 1; } }
    if (G3.run >= 99) keeper.c.root.visible = false; else if (!G3.run) { keeper.c.root.visible = true; keeper.speed = 0; keeper.c.root.position.set(L.shadeOut.x, 0, -219.7); keeper.c.root.rotation.y = 0; }
  }

  // --- The turtle's dance ---------------------------------------------------------------------------------
  const turtle = new THREE.Group(), haetae = new THREE.Group(), drumArm = new THREE.Group(), padM = {}, matePadM = {};
  const D3 = { show: null, at: 'c', weep: 0, beat: 0 };
  let gateP;
  {
    const b = new Batch();
    b.box(18, 0.1, 20, 0, -0.05, -240, '#c9bda2'); b.box(70, 0.1, 70, 0, -0.18, -240, K.grass2);
    walls(b, 9, -249.6, -230.4); cameBy(b, 0, -227.4, '#4a4468', K.red);
    b.box(17.4, 0.04, 8.2, 0, 0.02, -245.4, K.water); block(0, -241.4, 5, 0.3); block(4.2, -246, 9, 8.4); block(-1.7, -246, 3, 8.4); block(-8.2, -246, 2, 8.4); // (the water is not walked on; the path to the gate is, on the left)
    b.add(new THREE.CylinderGeometry(2.75, 2.9, 0.12, 40), K.stone, POND.x, 0.0, POND.z); b.add(new THREE.CylinderGeometry(2.5, 2.5, 0.02, 40), '#cfc3aa', POND.x, 0.06, POND.z);
    b.add(new THREE.CylinderGeometry(2.75, 2.95, 0.3, 40), K.stone, MATE.x, 0.06, MATE.z); b.add(new THREE.CylinderGeometry(2.5, 2.5, 0.02, 40), '#cfc3aa', MATE.x, 0.22, MATE.z);
    b.box(2.6, 0.06, 5.6, -5, 0.05, -243.2, '#c9bda2');
    for (let i = 0; i < 16; i++) { const a = i * 2.39, x = ((i * 4.3) % 15) - 7.5, z = -242.4 - ((i * 2.7) % 6.5); if (Math.hypot(x - MATE.x, z - MATE.z) > 3.3 && Math.abs(x + 5) > 1.6) { b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.02, 14), i % 2 ? '#5f8a55' : '#4f7d45', x, 0.05, z); if (i % 3 === 0) { for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.11, 8, 6), '#f0b7c0', x + Math.cos(k + a) * 0.11, 0.2, z + Math.sin(k + a) * 0.11, { sy: 1.5 }); } } }
    far(b, -240, 26); pine(b, 10.4, -244, 5); pine(b, -10.6, -236, 4.6);
    b.add(new THREE.CylinderGeometry(0.4, 0.4, 0.34, 24).rotateX(Math.PI / 2), K.wood, L.haetae.x - 0.75, 0.66, L.haetae.z + 0.5); for (const s of [-1, 1]) b.add(new THREE.CircleGeometry(0.38, 24), K.paper, L.haetae.x - 0.75, 0.66, L.haetae.z + 0.5 + s * 0.18, { ry: s > 0 ? 0 : Math.PI }); b.box(0.7, 0.28, 0.3, L.haetae.x - 0.75, 0.14, L.haetae.z + 0.5, K.dark); block(L.haetae.x - 0.3, L.haetae.z + 0.2, 1.9, 1.4);
    gateP = gateway(b, pond, -5, -247.4, 2);
    b.flush(pond);
    const ringOf = (to, q, y) => { const g = new THREE.Group(), m = lam('#9aa68f', { emissive: '#000000' }); mesh(new THREE.CylinderGeometry(0.5, 0.54, 0.06, 24), m, 0, 0, 0, g); mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 24).rotateX(Math.PI / 2), lam('#6f7d68'), 0, 0.035, 0, g); g.position.set(q.x, y, q.z); to.add(g); return { m, glow: 0 }; };
    for (const d in DIRS) { padM[d] = ringOf(pond, L.pads[d], 0.08); matePadM[d] = ringOf(pond, L.matePads[d], 0.25); }
    ringOf(pond, POND, 0.075); ringOf(pond, MATE, 0.245);
    // The turtle, upright, in an envoy's hat; a letter under its arm for somebody's liver.
    const shell = lam(K.shell), skin = lam(K.skin), belly = lam('#e2d9ae'), ink = lam(K.ink);
    orb(shell, 0, 0.62, -0.08, [0.42, 0.5, 0.26], turtle); orb(belly, 0, 0.6, 0.06, [0.33, 0.42, 0.2], turtle); for (const [x, y] of [[0, 0.85], [-0.2, 0.62], [0.2, 0.62], [0, 0.4]]) mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 6).rotateX(Math.PI / 2), lam('#3f5840'), x, y, -0.34, turtle);
    const th = new THREE.Group(); th.position.set(0, 1.2, 0.1); orb(skin, 0, 0, 0, [0.2, 0.18, 0.21], th); orb(skin, 0, -0.04, 0.22, [0.07, 0.055, 0.12], th); for (const s of [-1, 1]) { orb(lam('#ffffff'), s * 0.1, 0.08, 0.15, 0.055, th); orb(ink, s * 0.1, 0.08, 0.2, 0.026, th); } mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.2, 10), skin, 0, 1.05, 0.06, turtle);
    const hat = makeGat(); hat.scale.setScalar(0.62); hat.position.y = 0.06; th.add(hat); turtle.add(th);
    const tear = [-1, 1].map((s) => orb(flat('#9fd3e6'), s * 0.12, 0, 0.2, 0.025, th)); turtle.userData = { th, tear };
    turtle.userData.arms = [-1, 1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.36, 0.84, 0.06); orb(skin, s * 0.14, -0.06, 0, [0.18, 0.065, 0.07], g); turtle.add(g); return g; }); for (const s of [-1, 1]) orb(skin, s * 0.2, 0.1, 0.08, [0.11, 0.1, 0.17], turtle);
    turtle.position.set(MATE.x, 0.24, MATE.z); turtle.scale.setScalar(1.15); pond.add(turtle);
    // The haetae: a stone lion's curls, one horn, a bell; it keeps the beat.
    const li = lam(K.lion), ma = lam(K.mane); orb(li, 0, 0.5, -0.1, [0.4, 0.46, 0.46], haetae); orb(lam('#d8dcd0'), 0, 0.5, 0.2, [0.26, 0.34, 0.2], haetae); const hh = new THREE.Group(); hh.position.set(0, 1.1, 0.16); orb(li, 0, 0, 0, [0.36, 0.32, 0.32], hh); orb(li, 0, -0.1, 0.25, [0.23, 0.15, 0.16], hh); orb(ink, 0, -0.01, 0.38, [0.07, 0.05, 0.05], hh); mesh(new THREE.ConeGeometry(0.07, 0.22, 10), lam(K.gold), 0, 0.36, 0.1, hh); mesh(new THREE.BoxGeometry(0.28, 0.03, 0.02), ink, 0, -0.17, 0.37, hh);
    for (const s of [-1, 1]) { orb(lam('#ffffff'), s * 0.15, 0.09, 0.25, 0.09, hh); orb(ink, s * 0.15, 0.09, 0.32, 0.045, hh); orb(lam(K.red), s * 0.15, 0.2, 0.25, [0.1, 0.03, 0.05], hh); orb(li, s * 0.24, 0.08, 0.3, [0.13, 0.1, 0.2], haetae); } for (let i = 0; i < 14; i++) { const a = -0.5 + (i / 13) * (Math.PI + 1); orb(ma, Math.cos(a) * 0.36, Math.sin(a) * 0.32, -0.08 - (i % 2) * 0.08, 0.1, hh); } orb(lam(K.gold), 0, 0.74, 0.36, 0.08, haetae);
    haetae.userData = { hh }; haetae.add(hh); drumArm.position.set(-0.34, 0.78, 0.14); orb(li, 0, -0.04, 0.16, [0.09, 0.08, 0.22], drumArm); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 6), lam(K.wood), 0, 0.02, 0.5, drumArm, [Math.PI / 2, 0, 0]); haetae.add(drumArm); haetae.position.set(L.haetae.x, 0, L.haetae.z); haetae.rotation.y = -0.55; pond.add(haetae);
  }
  function showDance(steps, done) { D3.show = { steps, t: -0.6, i: -1, done }; }
  function tickPond(dt) {
    gateP.tick(dt); D3.beat = Math.max(0, D3.beat - dt * 3.5); D3.weep = Math.max(0, D3.weep - dt);
    const s = D3.show;
    if (s) {
      s.t += dt; const i = Math.floor(s.t / 1.15);
      if (i !== s.i && i >= 0) { s.i = i; if (i < s.steps.length) { D3.at = s.steps[i]; matePadM[D3.at].glow = 1; D3.beat = 1; s.beat?.(i); } else { D3.at = 'c'; D3.show = null; s.done?.(); } }
    }
    const to = D3.at === 'c' ? MATE : L.matePads[D3.at], dx = to.x - turtle.position.x, dz = to.z - turtle.position.z, d = Math.hypot(dx, dz), k = Math.min(1, dt * 6);
    turtle.position.x += dx * k; turtle.position.z += dz * k; turtle.position.y = 0.24 + Math.min(0.3, d * 0.35) * Math.abs(Math.sin(t * 8)) + Math.abs(Math.sin(t * 2)) * 0.02;
    const U3 = turtle.userData; U3.arms.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * (d > 0.1 || s ? 0.7 + Math.sin(t * 8 + i) * 0.4 : Math.sin(t * 1.6) * 0.1 - 0.2); }); U3.th.rotation.x = D3.weep ? 0.35 + Math.sin(t * 12) * 0.05 : Math.sin(t * 1.3) * 0.05; U3.tear.forEach((m, i) => { m.visible = D3.weep > 0; m.position.y = 0.04 - ((t * 0.9 + i * 0.5) % 1) * 0.5; });
    drumArm.rotation.x = -0.5 + (1 - D3.beat) * 0.15 + D3.beat * 0.9; haetae.userData.hh.rotation.z = Math.sin(t * 2.7) * 0.07;
    for (const set of [padM, matePadM]) for (const q of Object.values(set)) { q.glow = Math.max(0, q.glow - dt * 1.1); q.m.emissive.setRGB(q.glow * 0.75, q.glow * 0.55, q.glow * 0.15); }
  }

  // --- The court ----------------------------------------------------------------------------------------------
  const won = [], cookies = [], cards = [];
  function yakgwa(s) { // a flower of fried dough, shining with syrup
    const g = new THREE.Group(), m = lam(K.cookie, { emissive: '#2a1204' }), dark2 = lam(K.syrup);
    mesh(new THREE.CylinderGeometry(0.4, 0.42, 0.2, 24), m, 0, 0.1, 0, g); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.2, 12), m, Math.cos(a) * 0.38, 0.1, Math.sin(a) * 0.38, g); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 8), dark2, Math.cos(a) * 0.3, 0.205, Math.sin(a) * 0.3, g); } mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20).rotateX(Math.PI / 2), dark2, 0, 0.2, 0, g);
    g.scale.setScalar(s);
    return g;
  }
  let king;
  {
    const b = new Batch(), z1 = -275, z2 = -254.4;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 14; j++) b.box(1.46, 0.06, 1.46, -8.25 + i * 1.5, -0.03, -254.9 - j * 1.5, (i * 3 + j * 5) % 4 ? '#b9af9d' : '#a89d8b'); b.box(70, 0.1, 70, 0, -0.2, -264, K.grass2);
    walls(b, 9, z1, z2); cameBy(b, 0, z2 + 3, '#b9c7d8', K.red); stoneWall(b, -9, 9, z1, 1.9); block(0, z1, 18, 0.7); far(b, -264, 26);
    // The dais, the screen of the sun, the moon and the five peaks, two seats.
    b.box(7, 0.5, 3.4, 0, 0.25, -272.6, K.deep); b.box(7.2, 0.08, 3.6, 0, 0.5, -272.6, K.gold); b.box(2.4, 0.25, 0.6, 0, 0.12, -270.7, K.stone); block(0, -272.5, 7.2, 3.7);
    b.box(6.6, 3.2, 0.1, 0, 2.2, -274.2, '#27506b'); for (const [x, h, w] of [[0, 2.3, 1.5], [-1.3, 1.8, 1.3], [1.3, 1.8, 1.3], [-2.4, 1.4, 1.1], [2.4, 1.4, 1.1]]) b.add(new THREE.ConeGeometry(w, h, 5), x ? '#3f7a5c' : '#2f6a70', x, 0.65 + h / 2, -274.1, { sz: 0.08 }); b.add(new THREE.CircleGeometry(0.34, 24), '#d8412f', 2.1, 3.2, -274.08, { basic: true }); b.add(new THREE.CircleGeometry(0.34, 24), '#f7f3e2', -2.1, 3.2, -274.08, { basic: true }); for (const s of [-1, 1]) b.box(0.14, 3.5, 0.2, s * 3.35, 2.25, -274.2, K.red); b.box(6.9, 0.16, 0.2, 0, 3.9, -274.2, K.red);
    for (const s of [-1, 1]) { b.box(0.95, 1.2, 0.14, s * 1.15, 1.15, -273.6, K.red); b.box(0.95, 0.1, 0.1, s * 1.15, 1.78, -273.6, K.gold); }
    // The covered table in the middle, a cloth to the ground, and the dish on it.
    const T3 = TABLE; b.box(1.9, 0.06, 1.5, T3.x, 0.78, T3.z, K.cloth, { rz: 0.035 }); for (const s of [-1, 1]) { b.box(1.9, 0.76, 0.04, T3.x, 0.39, T3.z + s * 0.74, K.cloth); b.box(0.04, 0.76, 1.5, T3.x + s * 0.94, 0.39, T3.z, K.cloth); b.box(1.9, 0.05, 0.05, T3.x, 0.05, T3.z + s * 0.745, K.gold); } const patch = ['#e0b64e', '#a9c9b4', '#d8c3a5', '#26364d', '#c98f7a', '#587a4f']; for (let i = 0; i < 6; i++) b.box(0.3, 0.3, 0.01, T3.x - 0.78 + i * 0.31, 0.42, T3.z + 0.767, patch[i]);
    b.add(new THREE.CylinderGeometry(0.42, 0.2, 0.07, 26), K.white, T3.x + 0.2, 0.86, T3.z); b.add(new THREE.TorusGeometry(0.4, 0.018, 6, 28).rotateX(Math.PI / 2), K.navy, T3.x + 0.2, 0.9, T3.z); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 10), K.syrup, T3.x - 0.25 - i * 0.11, 0.828 - i * 0.004, T3.z + 0.1 + (i % 2) * 0.05); // (drops of syrup, to the low side)
    b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10), K.syrup, T3.x - 0.96, 0.6, T3.z + 0.1, { rz: Math.PI / 2 }); b.box(0.01, 0.4, 0.035, T3.x - 0.965, 0.42, T3.z + 0.1, K.syrup); block(T3.x, T3.z, 2.0, 1.6);
    // The broken yardstick, and the things the King may measure with.
    b.box(0.8, 0.5, 0.6, 2.6, 0.25, -269.6, K.wood); b.box(0.86, 0.04, 0.66, 2.6, 0.51, -269.6, K.dark); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6).rotateZ(Math.PI / 2), K.brass, 2.5, 0.55, -269.5); b.add(new THREE.SphereGeometry(0.05, 10, 8), K.brass, 2.82, 0.55, -269.72, { sy: 0.4 }); b.add(new THREE.CylinderGeometry(0.03, 0.04, 0.05, 10), K.red, 2.35, 0.56, -269.75); b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), K.wood, 3.06, 0.6, -269.5, { rz: -0.14 }); b.add(new THREE.ConeGeometry(0.16, 0.4, 10), '#d3b06c', 3.14, 0.2, -269.5); block(2.7, -269.6, 1.1, 0.7);
    b.box(0.03, 0.02, 0.9, -2.4, 0.53, -271.4, K.wood, { ry: 0.7 }); b.box(0.03, 0.02, 0.7, -1.9, 0.53, -271.2, K.wood, { ry: -0.5 });
    b.flush(court);
    king = person('court', KING, 1.15, -272.6, 0, { y: 0.5 }); person('court', QUEEN, -1.15, -272.6, 0, { y: 0.5 });
    person('court', { model: 'hanbok-baji-navy' }, 3.6, -266.4, -0.7); block(3.6, -266.4, 0.5, 0.5); // (Jack, the accused)
    const hat = tools.makeHatter(), hare = tools.makeRabbit({ fur: '#a9794c', vest: '#c99a2e', trim: '#587a4f', hare: true }), herald = tools.makeRabbit();
    hat.root.scale.setScalar(1); hat.root.position.set(-4.6, 0, -266.6); hat.root.rotation.y = 0.8; court.add(hat.root); people.push({ zone: 'court', c: hat, o: {}, x: -4.6, z: -266.6, ry: 0.8, nod: 0 }); block(-4.6, -266.6, 0.5, 0.5);
    for (const [q, x, z, ry] of [[hare, -5.9, -265.4, 1.1], [herald, 5.2, -269.2, -0.6]]) { q.root.scale.setScalar(1.6); q.root.position.set(x, 0, z); q.root.rotation.y = ry; court.add(q.root); block(x, z, 0.5, 0.5); people.push({ zone: 'court', pose: q }); }
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) cards.push(cardMan(court, s * 7.7, -258.5 - i * 3.6, -s * Math.PI / 2, 3 + ((i * 2 + (s > 0 ? 1 : 0)) % 6), { spear: true }));
    for (let i = 0; i < FALLEN; i++) { const g = yakgwa(0.25); g.position.set(TABLE.x - 0.7 + i * 0.46, 0, TABLE.z + 1.25); g.visible = false; court.add(g); won.push(g); }
  }

  // --- Under the cloth, small ---------------------------------------------------------------------------------------
  const beanG = new THREE.Group();
  {
    const b = new Batch(), h = 6.2;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.box(5.9, 0.3, 4.9, -9 + i * 6, -0.15, UZ - 7.5 + j * 5, (i + j) % 2 ? '#8e8474' : '#9a907f');
    b.box(17, 0.4, 14.4, 0, h, UZ, K.wood, { rz: 0.03 }); for (let i = -2; i <= 2; i++) b.box(17, 0.2, 0.5, 0, h - 0.3, UZ + i * 3, K.dark, { rz: 0.03 });
    for (const s of [-1, 1]) { b.box(16, h + 0.6, 0.12, 0, h / 2, UZ + s * 7, '#8f2f29'); b.box(0.12, h + 0.6, 14, s * 8, h / 2, UZ, '#8f2f29'); for (let i = 0; i < 12; i++) { b.box(0.5, h + 0.4, 0.2, -7.4 + i * 1.34, h / 2, UZ + s * 6.95, i % 2 ? '#a83a32' : '#9c352e'); b.box(0.2, h + 0.4, 0.5, s * 7.95, h / 2, UZ - 6.4 + i * 1.16, i % 2 ? '#a83a32' : '#9c352e'); } b.box(16, 0.22, 0.1, 0, 0.12, UZ + s * 6.8, '#ffe3a6', { basic: true }); b.box(0.1, 0.22, 14, s * 7.8, 0.12, UZ, '#ffe3a6', { basic: true }); block(0, UZ + s * 7, 16, 0.6); block(s * 8, UZ, 0.6, 14); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const short = sx < 0 && sz < 0; b.box(1.0, h, 1.0, sx * 6.3, h / 2 + (short ? 0.25 : 0), UZ + sz * 5.2, K.dark); if (!short) b.box(1.2, 0.3, 1.2, sx * 6.3, 0.15, UZ + sz * 5.2, K.brass); block(sx * 6.3, UZ + sz * 5.2, 1.1, 1.1); }
    // The way the syrup went.
    for (let i = 0; i < 14; i++) b.add(new THREE.CylinderGeometry(0.2 + (i % 3) * 0.1, 0.24 + (i % 3) * 0.1, 0.03, 12), K.syrup, -7.2 + i * 0.95, 0.015, UZ + 1.4 + Math.sin(i * 0.8) * 1.7 - i * 0.22);
    for (let i = 0; i < 10; i++) b.add(new THREE.SphereGeometry(0.12 + (i % 3) * 0.06, 8, 6), '#c7b79b', ((i * 5.1) % 13) - 6.5, 0.08, UZ - 5 + ((i * 3.3) % 10));
    b.flush(under);
    L.crumbs.forEach((q, i) => { const g = yakgwa(1.9); g.position.set(q.x, i === 1 ? 0.75 : 0.02, q.z); if (i === 1) g.rotation.set(1.2, 0.4, 0); g.rotation.y = i; under.add(g); cookies.push(g); });
    // (a red bean, as large as a pillow)
    const bm = lam(K.bean, { emissive: '#1c0605' }); orb(bm, -0.14, 0.24, 0, [0.3, 0.24, 0.24], beanG); orb(bm, 0.16, 0.24, 0.04, [0.3, 0.23, 0.23], beanG); orb(lam('#f0e4cf'), 0.02, 0.34, 0.2, [0.14, 0.05, 0.05], beanG); beanG.position.set(L.bean.x, 0, L.bean.z); under.add(beanG);
  }

  // --- The stair of cards -----------------------------------------------------------------------------------------------
  const deck = {}, flying = [];
  {
    const b = new Batch();
    b.box(19, 0.3, 10, 0, -0.15, -314, K.paper); for (let i = 0; i < 9; i++) b.box(1.9, 0.02, 4.4, -8 + i * 2, 0.005 + (i % 2) * 0.01, -311.6 - (i % 3) * 1.2, i % 2 ? '#e9dcc0' : '#f8f0dc', { ry: (i % 5 - 2) * 0.09 });
    for (const s of [-1, 1]) block(s * 9.2, -314, 0.6, 12); block(0, -308.6, 19, 0.6); block(0, STAIR_Z + 0.2, 19, 1.5);
    // The ledge, and the tea house's own window over it.
    const h = LEDGE * U, x = L.slots[SLOTS - 1].x + 2.6; b.box(3.4, h, 2.2, x, h / 2, STAIR_Z - 0.4, K.dark); b.box(3.6, 0.12, 2.4, x, h, STAIR_Z - 0.4, K.wood); lattice(b, x, h + 1.15, STAIR_Z - 1.4, 1.5, 1.9, 0, K.lit, 4, 5);
    L.slots.forEach((q) => { b.box(1.46, 0.05, 1.3, q.x, 0.03, q.z, '#cfbb92'); b.box(1.3, 0.055, 1.14, q.x, 0.03, q.z, '#e6d7b4'); });
    for (let i = 0; i < 40; i++) { const a = i * 2.4; b.add(new THREE.SphereGeometry(0.06, 6, 5), K.gold, Math.cos(a) * (11 + (i % 7)), 1 + ((i * 1.7) % 11), -318 + Math.sin(a) * (10 + (i % 5)), { basic: true }); }
    b.flush(stair);
    for (const n of CARDS) {
      const g = new THREE.Group(), h2 = n * U; mesh(new THREE.BoxGeometry(1.36, h2, 1.14), lam(K.paper), 0, h2 / 2, 0, g); mesh(new THREE.BoxGeometry(1.4, 0.04, 1.18), lam(K.red), 0, h2, 0, g);
      for (let i = 0; i < n; i++) mesh(new THREE.BoxGeometry(0.7 - (i % 2) * 0.18, 0.05, 0.02), lam(K.ink), (i % 2) * 0.05, (i + 0.5) * U, 0.58, g).rotation.z = (i % 2 ? -1 : 1) * 0.1;
      stair.add(g); deck[n] = { g, h: h2 };
    }
    for (let i = 0; i < 26; i++) { const g = mesh(new THREE.BoxGeometry(0.4, 1.1, 0.02), lam(i % 3 ? K.paper : K.cloth), 0, 0, 0, stair); flying.push({ g, a: i * 2.4, r: 7 + (i % 6) * 1.4, y: 1 + (i % 9) * 0.9, s: 0.12 + (i % 4) * 0.05 }); }
  }
  let set = []; // the cards set up, from the lowest place
  function tickStair(dt) {
    let row = 0;
    for (const n of CARDS) { const i = set.indexOf(n), q = deck[n], to = i >= 0 ? L.slots[i] : { x: -6.4 + row * 2, z: STAIR_Z - 4.6 }; if (i < 0) row++; const k = Math.min(1, dt * 7); q.g.position.x += (to.x - q.g.position.x) * k; q.g.position.z += (to.z - q.g.position.z) * k; q.g.position.y = Math.min(1, Math.abs(to.z - q.g.position.z) * 0.5) * 1.6; }
    flying.forEach((f, i) => { const a = f.a + t * f.s; f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(t * 0.7 + i) * 0.6, -319 + Math.sin(a) * f.r * 0.7); f.g.rotation.set(t * f.s * 4 + i, a, t * f.s * 3); f.g.visible = f.g.position.z < -319 || f.y > 5; });
  }

  // --- The tea room at night: what chapter 4 puts there -----------------------------------------------------------------
  const T4 = { on: false, sash: 0, want: 0, under: null, served: false, hold: null, sit: 0 };
  const kit = {
    cushion: () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 20), lam('#7c3b35'), 0, 0.05, 0, g); mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 20).rotateX(Math.PI / 2), lam('#8d4a42'), 0, 0.1, 0, g); return g; },
    cup: () => { const g = new THREE.Group(), q = makeBowl('cup'); q.scale.setScalar(0.2); g.add(q); return g; },
    tin: () => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 16), lam(K.red), 0, 0.13, 0, g); mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 16), lam(K.brass), 0, 0.28, 0, g); mesh(new THREE.BoxGeometry(0.1, 0.12, 0.01), lam(K.paper), 0, 0.13, 0.1, g); return g; },
  };
  const night = new THREE.Group(), home = {}, sash = new THREE.Group(), watch = new THREE.Group(), served = kit.cup(), outside = makeCat();
  tea.add(night);
  for (const id in kit) { home[id] = kit[id](); night.add(home[id]); }
  { // a window that slides up, before the painted one; the watch on the table's corner
    const bar = (w, h, x, y) => mesh(new THREE.BoxGeometry(0.05, h, w), lam(K.dark), 0, y, x, sash); mesh(new THREE.BoxGeometry(0.02, 1.1, 1.5), flat('#8fb0d8', { transparent: true, opacity: 0.22, depthWrite: false }), 0, 0.6, 0, sash); for (const x of [-0.76, 0, 0.76]) bar(0.07, 1.2, x, 0.6); for (const y of [0.03, 0.6, 1.17]) bar(1.58, 0.07, 0, y);
    const knob = mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 16), lam(K.brass), -0.05, 0.12, 0, sash, [0, Math.PI / 2, 0]); sash.userData.knob = knob; night.add(sash);
    mesh(new THREE.BoxGeometry(0.02, 1.36, 1.7), flat('#101a33'), 5.9, 1.75, 49, night); for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(0.14, 2.4, 0.1), lam(K.dark), 5.84, 1.95, 49 + s * 0.85, night); orb(flat('#fdf3c8'), 5.88, 2.15, 49.45, [0.01, 0.16, 0.16], night);
    mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20), lam(K.brass), 0, 0.0125, 0, watch); mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.028, 20), lam(K.white), 0, 0.013, 0, watch); for (let i = 0; i < 6; i++) mesh(new THREE.TorusGeometry(0.016, 0.005, 5, 10), lam(K.brass), 0.1 + i * 0.026, 0.008, Math.sin(i) * 0.02, watch, [Math.PI / 2, 0, 0]); watch.position.set(1.72, 0.785, 49.62); night.add(watch);
    served.position.set(1.78, 0.785, 49.2); night.add(served);
    outside.root.scale.setScalar(1); night.add(outside.root); outside.wear(true, true); }
  let runC = null;
  const AT = { cushion: [5.8, 1.08, 50.5], cup: [3.35, 0.785, 49.45], tin: [4.5, 0.9, 43.38] };
  function tickNight(dt, pos, ry) {
    night.visible = T4.on;
    if (!T4.on) return;
    for (const id in home) { const g = home[id], held = T4.hold === id, here = T4.under === id; g.visible = !(id === 'cup' && T4.served); if (held && pos) { g.position.set(pos.x + Math.sin(ry) * 0.42, pos.y + 0.62, pos.z + Math.cos(ry) * 0.42); g.rotation.y = ry; g.scale.setScalar(1); } else if (here) { g.position.set(5.72, 1.08, 49); g.scale.y = id === 'cushion' ? Math.max(0.35, Math.min(1, T4.sash / 0.12)) : 1; } else { g.position.set(...AT[id]); g.scale.setScalar(1); } }
    served.visible = T4.served;
    const want = T4.want, k = want > T4.sash ? 5 : 2.2; T4.sash += Math.sign(want - T4.sash) * Math.min(Math.abs(want - T4.sash), dt * (want > T4.sash ? 0.9 : 0.55) * (k / 3));
    sash.position.set(5.74, 1.1 + T4.sash, 49);
    if (runC && !runC.over) runC.tick(dt); else if (T4.cat) { outside.fade(1); outside.root.position.set(...T4.cat); outside.root.rotation.y = T4.catRy; outside.pose(dt, 'sit'); } else outside.fade(0);
  }
  // It comes as far as the sill, and no farther; and, once there is a place for it, in.
  function catSill(o = {}) { runC?.stop(); T4.cat = [5.55, 1.1, 49.35]; T4.catRy = -Math.PI / 2; runC = runCat(outside, [5.85, 1.1, 49.9, -2.6], [{ go: T4.cat, t: 0.9 }, { wait: 1.2, pose: 'sit', face: -Math.PI / 2, ev: 'sill' }], o); return runC; }
  function catHome(chair, o = {}) {
    const c = [chair.x, 0.47, chair.z]; runC?.stop();
    runC = runCat(outside, T4.cat || [5.55, 1.1, 49.35, -Math.PI / 2], [{ wait: 0.8, pose: 'sit', face: -Math.PI / 2 }, { go: [4.7, 0, 47.4], t: 0.8, hop: 0.4, ev: 'down' }, { go: [2.2, 0, 47.2], t: 1.9 }, { go: [chair.x - 0.5, 0, 48.2], t: 1.5 }, { go: c, t: 0.55, hop: 0.3 }, { wait: 1.6, pose: 'sit', face: Math.PI / 2, ev: 'sits' }, { wait: 3.6, pose: 'reach', face: Math.PI / 2, ev: 'drinks' }, { wait: 1.4, pose: 'sit', face: Math.PI / 2 }], { ...o, done: () => { T4.cat = c; T4.catRy = Math.PI / 2; o.done?.(); } });
    return runC;
  }

  function reset() {
    Object.assign(S3, { hold: null, aim: null }); swing = 0; ballTo(BOARD.start, { now: true }); gateF.open = gateS.open = gateP.open = false;
    Object.assign(G3, { shade: noShade(), run: 0, gone: false }); Object.assign(D3, { show: null, at: 'c', weep: 0, beat: 0 });
    found([]); beanG.visible = true; set = []; runC?.stop(); runC = null;
    Object.assign(T4, { on: false, sash: 0, want: 0, under: null, served: false, hold: null, cat: null });
  }
  function found(list) { won.forEach((g, i) => { g.visible = list.includes(i); }); cookies.forEach((g, i) => { g.visible = !list.includes(i); }); }
  reset();
  CARDS.forEach((n, i) => deck[n].g.position.set(-6.4 + i * 2, 0, STAIR_Z - 4.6));
  return {
    S3, T4, D3, reset, found, smiles: [smile6],
    ballTo, aim: () => S3.aim, strikeAt(dir) { swing = 1; return roll(S3.ball, dir); }, get rolling() { return !!path; },
    gates: { field: (on) => { gateF.open = on; }, shade: (on) => { gateS.open = on; }, pond: (on) => { gateP.open = on; } },
    setShadow, runShadow() { if (!G3.run) { G3.run = 0.01; G3.gone = true; } }, get shadowOn() { return G3.run > 0 && G3.run < 4.4; },
    showDance, padGlow(d) { padM[d].glow = 1; D3.beat = 1; }, weep() { D3.weep = 4; }, get dancing() { return !!D3.show; },
    bean(on) { beanG.visible = on; }, stair(cards2) { set = [...cards2]; }, kingNods() { king.nod = 2; },
    catSill, catHome, get on() { return !!runC && !runC.over; },
    tick(dt, zone, pos, ry) {
      t += dt;
      for (const p of people) if (p.zone === zone) {
        if (p.pose) { p.pose.pose(dt, 'tea'); continue; }
        p.c.animate(dt, p.speed || 0, !!p.o.sit); p.nod = Math.max(0, p.nod - dt); p.c.root.rotation.x = Math.sin(p.nod * 9) * 0.05 * Math.min(1, p.nod);
      }
      if (zone === 'field') tickField(dt, pos, ry); else if (zone === 'shade') tickShade(dt, pos, ry); else if (zone === 'pond') tickPond(dt);
      else if (zone === 'court') cards.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.5 + i) * 0.03; }); else if (zone === 'stair') tickStair(dt); else if (zone === 'tea') tickNight(dt, pos, ry);
    },
  };
}
