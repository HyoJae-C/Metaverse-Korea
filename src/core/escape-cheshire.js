// 「웃음이 남은 자리」's rooms (rules: escape-cheshire-rules.js). One scene, fifteen
// places along z, only one of them drawn at a time; chapter 2's four are in
// escape-cheshire-scene.js, the six after them in escape-cheshire-court-scene.js,
// chapter 1's five here:
//   hall    the tea house's front, where a team is made
//   tea     the tea room: the chair, the cabinet, the cat's marks
//   shelf   the cabinet's upper shelf as a small body sees it (eight times as large)
//   party   the back room, with the long table, the tray, the kettle and the bowls
//   table   the same table as a small body walks on it
// A small body is never drawn smaller: the place is built larger. The table
// is made by one function and put down twice, so what is done to it with a
// big body is there for the small one.
//
// The cat is our own: a Korean street tabby in celadon green. It loses its stripes and its
// tail to the places it holds open, and gets them back one by one.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { createCharacter } from './character.js';
import { makeGat } from './pungmul-props.js';
import { SCALE, TRAY, BOWLS, POUR, angleOf, trayY, flow } from './escape-cheshire-rules.js';
import { buildGarden, GARDEN_LAYOUT } from './escape-cheshire-scene.js';
import { buildCourt, COURT_LAYOUT } from './escape-cheshire-court-scene.js';

export const ROOM_ESCAPE_CHESHIRE = { w: 24, d: 132, h: 3.4, z0: -330 };

const Z0 = 66, H = 3.3, HW = 6;
const TZ = -42; // the small body's table: the tray's middle (x 0)
const RZ = -6.4, RY = 0.72; // the back room's table: its middle, and its top
const SZ = 18.5; // the shelf's back wall
const CX = -2.2, SHELF_Y = 1.5; // the cabinet's middle, and its shelf
export const CHESHIRE_LAYOUT = {
  ...GARDEN_LAYOUT, ...COURT_LAYOUT,
  walls: [56],
  zones: { hall: [-6, 6, 56, 66], tea: [-6, 6, 43, 56], shelf: [-9, 9, 14, 40], way: [-2.2, 2.2, 0.5, 13.5], party: [-6, 6, -12, 0], table: [-9, 9, -66, -12.02], ...GARDEN_LAYOUT.zones, ...COURT_LAYOUT.zones },
  desk: { x: 4.2, z: 61 },
  out: { x: 0, z: 58.5 },
  in: { x: 0.6, z: 53.6 }, woke: { x: 1.9, z: 51.5 }, // (woke: at the table, where I had laid my head)
  chair: { x: CX, z: 44.35 }, // where it stands at first: the four marks in the dust
  tableAt: [1.55, 3.85, 48.6, 49.8], slotIn: { x: 1.28, z: 49.2 }, // its place at the table
  shelfIn: { x: -4, z: 21.6 }, door: { x: 4.5, z: 19.6 }, shelfTea: { x: -6.2, z: 20.8 },
  wayIn: { x: 0, z: 11.6 }, wayOut: { x: 0, z: 1.3 }, // inside the cabinet, from the little door to the table
  partyIn: { x: -1.6, z: -3.9 }, tableIn: { x: 0.6, z: TZ + 17.6 }, cameOut: { x: 0, z: TZ + 28.2 }, ladders: { down: { x: 0, z: TZ + 27.3 }, up: { x: 0, z: TZ + 22.4 } }, tableTea: { x: 3.9, z: TZ + 11 },
  cord: { x: 0, z: TZ }, bowl: { x: 6 / SCALE, z: RZ + 2.9 / SCALE }, realCord: { x: 0, z: RZ + 0.3 }, realTea: { x: -11 / SCALE, z: RZ + 3.9 / SCALE },
  hatter: { x: 11 / SCALE, z: RZ - 9.2 / SCALE }, hare: { x: -6 / SCALE, z: RZ - 9.6 / SCALE }, mouse: { x: 4.7, z: TZ + 6.9 },
  into: { x: 0.4, z: TZ - 17.2 }, // before the small painted screen, at the table's far end
  rack: { x: -5.3, z: -5 }, basin: { x: 3.6, z: -2.2 },
  props: [
    { id: 'board', x: -5.6, z: 62 }, { id: 'menu', x: 5.6, z: 64.4 }, { id: 'shoes', x: -4.6, z: 57.2 },
    { id: 'clock', x: 2.4, z: 43.5 }, { id: 'window', x: 5.6, z: 49 }, { id: 'kitchen', x: -5.6, z: 51.6 }, { id: 'tins', x: 5.2, z: 44 }, { id: 'chest', x: -4.7, z: 43.6 },
    { id: 'marks', x: CX, z: 44.35 }, { id: 'smile1', x: -0.75, z: 43.9 }, { id: 'tin2', x: -1.2, z: 19.8 }, { id: 'rack', x: -5.4, z: -5 }, { id: 'snack', x: 3.9, z: TZ + 11 }, { id: 'smile2', x: -2.4, z: TZ + 7.4 }, { id: 'screen', x: 3.6, z: -11.2 }, { id: 'curtain', x: -3.4, z: -11.4 },
    ...GARDEN_LAYOUT.props, ...COURT_LAYOUT.props,
  ],
};

const C = {
  wood: '#8a5a38', woodDark: '#4f3220', woodLight: '#b98353', floor: '#9b6b45', floor2: '#8d5f3c', wall: '#d9c6a2', wallLow: '#6f4a30', ceil: '#3a281d',
  paper: '#f4ead0', paperLit: '#ffe9b4', brass: '#cf9d3c', brassDark: '#8f6a24', celadon: '#a9c9b4', celadonDark: '#7ea38d', white: '#f3efe6', tea: '#b9773a', water: '#9fd3e6',
  red: '#b5452f', navy: '#26364d', green: '#587a4f', black: '#231b17', bamboo: '#c9b06a', night: '#16223a', moon: '#fdf3c8', dust: '#c7a67e', iron: '#4a4340', straw: '#d3b06c',
  pink: '#e7a3a0', dasik: ['#d9a441', '#5f8a55', '#8c4a3c', '#e9cfa0'],
};

// --- The smile, and the cat ------------------------------------------------------
let smileTex = null;
export function smileTexture() {
  if (smileTex) return smileTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  const arc = (dip) => { g.beginPath(); g.moveTo(12, 22); g.quadraticCurveTo(128, dip, 244, 22); g.quadraticCurveTo(128, 88, 12, 22); g.closePath(); };
  g.shadowColor = '#ffd98a'; g.shadowBlur = 14;
  arc(190); g.fillStyle = '#4a1f2a'; g.fill();
  g.shadowBlur = 0;
  g.save(); arc(178); g.clip();
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#c9b7a4'; g.lineWidth = 3;
  for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(12 + i * 19.4, 10); g.lineTo(20 + i * 18, 128); g.stroke(); }
  g.restore();
  arc(190); g.strokeStyle = '#4a1f2a'; g.lineWidth = 6; g.stroke();
  smileTex = new THREE.CanvasTexture(c);
  smileTex.colorSpace = THREE.SRGBColorSpace;
  return smileTex;
}
function makeSmile(w) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smileTexture(), transparent: true, depthWrite: false }));
  s.scale.set(w, w / 2, 1);
  s.userData = { w, on: 0, want: 0 };
  s.visible = false;
  return s;
}

// The cat, about half a metre long, its feet at y 0, facing +z.
function makeCat() {
  const root = new THREE.Group(), tilt = new THREE.Group();
  root.add(tilt);
  const mats = {};
  const m = (color, basic) => (mats[color] ||= new (basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial)({ color, transparent: true }));
  const fur = '#b4d8bd', dark = '#2c5a49', cream = '#eef0dc'; // (celadon green)
  const put = (geo, color, x, y, z, parent = tilt, o = {}) => {
    const q = new THREE.Mesh(geo, m(color, o.basic));
    q.position.set(x, y, z);
    if (o.s) q.scale.set(...o.s);
    if (o.r) q.rotation.set(...o.r);
    parent.add(q);
    return q;
  };
  const ball = new THREE.SphereGeometry(1, 18, 12);
  put(ball, fur, 0, 0.22, -0.02, tilt, { s: [0.12, 0.115, 0.235] });
  put(ball, cream, 0, 0.2, 0.12, tilt, { s: [0.085, 0.09, 0.1] });
  const head = new THREE.Group();
  head.position.set(0, 0.35, 0.22);
  tilt.add(head);
  put(ball, fur, 0, 0, 0, head, { s: [0.13, 0.112, 0.112] });
  put(ball, cream, 0, -0.035, 0.07, head, { s: [0.075, 0.052, 0.055] });
  put(ball, '#c9736f', 0, -0.006, 0.122, head, { s: [0.014, 0.01, 0.01] });
  for (const s of [-1, 1]) {
    put(new THREE.ConeGeometry(0.05, 0.095, 4), fur, s * 0.076, 0.115, 0, head, { r: [0, Math.PI / 4, -s * 0.22] });
    put(new THREE.ConeGeometry(0.028, 0.06, 4), '#d99a94', s * 0.075, 0.108, 0.018, head, { r: [0, Math.PI / 4, -s * 0.22] });
    put(ball, '#e6d04f', s * 0.052, 0.022, 0.096, head, { s: [0.026, 0.029, 0.014], basic: true });
    put(ball, '#1d1a17', s * 0.052, 0.022, 0.108, head, { s: [0.009, 0.024, 0.008], basic: true });
  }
  const grin = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.06), new THREE.MeshBasicMaterial({ map: smileTexture(), transparent: true, depthWrite: false }));
  grin.position.set(0, -0.052, 0.132);
  head.add(grin);
  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.066, 0.18, sz > 0 ? 0.14 : -0.15);
    put(new THREE.CylinderGeometry(0.031, 0.026, 0.17, 8), fur, 0, -0.085, 0, g);
    put(ball, cream, 0, -0.163, 0.012, g, { s: [0.033, 0.02, 0.042] });
    tilt.add(g);
    return g;
  });
  // What it leaves behind: the stripes and the tail.
  const stripes = new THREE.Group(), tail = new THREE.Group();
  for (const [z, r] of [[-0.15, 0.094], [-0.07, 0.113], [0.01, 0.118], [0.09, 0.108]]) {
    put(new THREE.TorusGeometry(r, 0.012, 6, 20, Math.PI), dark, 0, 0.222, z, stripes, { s: [1.03, 0.98, 1.3] });
  }
  for (const dx of [-0.035, 0, 0.035]) put(ball, dark, dx, 0.43, 0.262, stripes, { s: [0.012, 0.038, 0.056], r: [0.6, 0, 0] });
  tail.position.set(0, 0.25, -0.24);
  const bones = [];
  let at = tail;
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Group();
    b.position.z = i ? -0.058 : 0;
    put(ball, i % 2 ? dark : fur, 0, 0, -0.03, b, { s: [0.028 - i * 0.001, 0.028 - i * 0.001, 0.042] });
    at.add(b); bones.push(b); at = b;
  }
  tilt.add(stripes, tail);
  let phase = 0, t = 0;
  return {
    root, grin,
    wear(s, l) { stripes.visible = s; tail.visible = l; },
    only(on) { for (const q of tilt.children) q.visible = !on || q === head; }, // (its head, and nothing else)
    fade(o) { for (const x of Object.values(mats)) { x.opacity = o; x.depthWrite = o > 0.6; } grin.material.opacity = o; root.visible = o > 0.01; },
    pose(dt, how, speed = 0) {
      t += dt;
      phase += dt * (how === 'walk' ? 4 + speed * 9 : 0);
      const k = Math.min(1, dt * 9), sit = how === 'sit' || how === 'reach' || how === 'up';
      tilt.rotation.x += ((sit ? (how === 'reach' ? -0.85 : -0.55) : how === 'leap' ? -0.35 : 0) - tilt.rotation.x) * k;
      tilt.position.y += ((sit ? 0.03 : 0) - tilt.position.y) * k;
      tilt.position.z += ((sit ? -0.04 : 0) - tilt.position.z) * k;
      head.rotation.x += ((how === 'up' ? -0.35 : sit ? 0.45 : 0) - head.rotation.x) * k;
      legs.forEach((g, i) => {
        const swing = how === 'walk' ? Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6 : how === 'leap' ? (i < 2 ? -0.9 : 0.9) : sit ? (i < 2 ? (how === 'reach' && i === 1 ? -1.5 + Math.sin(t * 9) * 0.35 : 0.5) : -0.7) : 0;
        g.rotation.x += (swing - g.rotation.x) * Math.min(1, dt * 16);
      });
      bones.forEach((b, i) => { b.rotation.x = 0.28 + (i > 3 ? -0.1 : 0); b.rotation.y = Math.sin(t * 2.2 - i * 0.5) * 0.16; });
    },
  };
}

// The white rabbit, three quarters of a metre to the tips of its ears, on its
// hind legs: a navy vest with a red edge, and a watch on a chain. Always late.
// It moves as the cat does (runCat): 'walk' is a hop, 'up' a look at the watch.
// The March hare is made the same way: brown, a wisp of straw on its head, a
// mustard vest, and a teacup for the watch ('tea': it drinks).
function makeRabbit({ fur = '#fbf8f2', vest = '#2f4468', trim = C.red, hare = false } = {}) {
  const root = new THREE.Group(), tilt = new THREE.Group(), mats = {};
  root.add(tilt);
  const m = (color) => (mats[color] ||= new THREE.MeshLambertMaterial({ color, transparent: true }));
  const ball = new THREE.SphereGeometry(1, 18, 12);
  const put = (geo, color, x, y, z, parent, s, r) => {
    const q = new THREE.Mesh(geo, m(color));
    q.position.set(x, y, z);
    if (s) q.scale.set(...s);
    if (r) q.rotation.set(...r);
    parent.add(q);
    return q;
  };
  const pink = hare ? '#d99a86' : '#eeb0ae';
  put(ball, fur, 0, 0.2, 0, tilt, [0.105, 0.12, 0.1]);
  put(new THREE.CylinderGeometry(0.094, 0.126, 0.17, 18), vest, 0, 0.25, 0, tilt);
  put(new THREE.TorusGeometry(0.125, 0.009, 6, 22).rotateX(Math.PI / 2), trim, 0, 0.168, 0, tilt);
  put(new THREE.BoxGeometry(0.014, 0.15, 0.012), trim, 0, 0.25, 0.113, tilt, null, [-0.18, 0, 0]);
  for (const y of [0.22, 0.28]) put(ball, C.brass, 0.026, y, 0.12 - (y - 0.22) * 0.2, tilt, [0.009, 0.009, 0.006]);
  put(ball, fur, 0, 0.17, -0.11, tilt, [0.045, 0.045, 0.045]);
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.01);
  tilt.add(head);
  put(ball, fur, 0, 0, 0, head, [0.1, 0.098, 0.096]);
  put(ball, fur, 0, -0.032, 0.066, head, [0.052, 0.038, 0.04]);
  put(ball, pink, 0, -0.012, 0.104, head, [0.013, 0.009, 0.009]);
  const ears = [-1, 1].map((s) => {
    put(ball, '#2a1a1c', s * 0.046, 0.016, 0.083, head, [0.015, 0.021, 0.011]);
    put(ball, '#ffffff', s * 0.046 + 0.005, 0.025, 0.093, head, [0.005, 0.006, 0.003]);
    put(ball, pink, s * 0.068, -0.026, 0.07, head, [0.016, 0.01, 0.006]);
    const e = new THREE.Group();
    e.position.set(s * 0.042, 0.08, -0.01); e.rotation.z = -s * 0.14;
    put(ball, fur, 0, 0.11, 0, e, [0.03, 0.125, 0.017]); put(ball, pink, 0, 0.11, 0.013, e, [0.017, 0.095, 0.008]);
    head.add(e);
    return e;
  });
  const limb = (x, y, z, len, r, foot) => { const g = new THREE.Group(); g.position.set(x, y, z); put(new THREE.CylinderGeometry(r, r * 0.9, len, 10), fur, 0, -len / 2, 0, g); put(ball, fur, 0, -len, foot ? 0.03 : 0, g, foot ? [0.036, 0.022, 0.07] : [0.028, 0.028, 0.028]); tilt.add(g); return g; };
  const legs = [-1, 1].map((s) => limb(s * 0.056, 0.13, 0, 0.11, 0.034, true)), arms = [-1, 1].map((s) => limb(s * 0.108, 0.31, 0.01, 0.12, 0.022));
  const watch = new THREE.Group();
  watch.position.set(0, -0.135, 0.02);
  if (hare) {
    put(new THREE.CylinderGeometry(0.045, 0.028, 0.055, 16), C.white, 0, -0.02, 0.03, watch, null, [Math.PI / 2, 0, 0]); put(new THREE.CylinderGeometry(0.04, 0.04, 0.004, 16), C.tea, 0, -0.02, 0.056, watch, null, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 7; i++) put(new THREE.CylinderGeometry(0.004, 0.004, 0.13, 5), C.straw, (i - 3) * 0.012, 0.1, 0.02, head, null, [0.5 + (i % 3) * 0.2, 0, (i - 3) * 0.32]);
  } else { put(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 20), C.brass, 0, 0, 0, watch); put(new THREE.CylinderGeometry(0.032, 0.032, 0.016, 20), C.white, 0, -0.001, 0, watch);
  put(new THREE.BoxGeometry(0.004, 0.004, 0.024), C.black, 0, -0.01, 0.008, watch); put(new THREE.BoxGeometry(0.018, 0.004, 0.004), C.black, 0.007, -0.01, 0, watch); }
  arms[1].add(watch);
  let t = 0, hop = 0;
  return {
    root,
    fade(o) { for (const x of Object.values(mats)) { x.opacity = o; x.depthWrite = o > 0.6; } root.visible = o > 0.01; },
    pose(dt, how) {
      t += dt;
      const k = Math.min(1, dt * 12), run = how === 'walk' || how === 'leap', up = how === 'up', sip = how === 'tea' ? Math.max(0, Math.sin(t * 0.8)) : 0;
      hop = run ? hop + dt * 10 : 0;
      const air = run ? Math.abs(Math.sin(hop)) : 0, glance = up && Math.sin(t * 2.6) > 0; // (at the watch, at the clock, at the watch)
      tilt.position.y += (air * 0.13 - tilt.position.y) * Math.min(1, dt * 20);
      tilt.rotation.x += ((run ? 0.3 - air * 0.16 : 0) - tilt.rotation.x) * k;
      head.rotation.x += ((up ? (glance ? -0.42 : 0.36) : run ? -0.22 : sip * -0.14) - head.rotation.x) * k;
      head.rotation.y += ((up && !glance ? -0.3 : 0) - head.rotation.y) * k;
      legs.forEach((g) => { g.rotation.x += ((run ? 0.9 - air * 1.7 : 0) - g.rotation.x) * k; });
      arms[0].rotation.x += ((run ? -0.9 + air : 0.1) - arms[0].rotation.x) * k;
      arms[1].rotation.x += ((up ? -1.65 + Math.sin(t * 16) * 0.05 : run ? -1.1 : how === 'tea' ? -1.2 - sip * 0.75 : -0.2) - arms[1].rotation.x) * k;
      arms[1].rotation.z += ((up ? -0.5 : sip * -0.55) - arms[1].rotation.z) * k;
      ears.forEach((e, i) => { e.rotation.x += ((run ? -0.75 + air * 0.4 : Math.sin(t * 3 + i * 2) * 0.06) - e.rotation.x) * k; });
    },
  };
}

// The dormouse, asleep in a teacup with its chin on the rim: as large as a
// small body, so the two can talk. It opens its eyes a moment when spoken to.
function makeDormouse() {
  const root = new THREE.Group(), body = new THREE.Group(), L = (color) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
  const ball = new THREE.SphereGeometry(1, 18, 12), fur = L('#c08c5a'), cream = L('#f0dcc0'), dark = L('#2a1c16'), pink = L('#dca08e'), cup = L(C.celadon);
  const put = (geo, mat, x, y, z, parent, s, r) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); if (s) q.scale.set(...s); if (r) q.rotation.set(...r); parent.add(q); return q; };
  put(new THREE.LatheGeometry([[0, 0.12], [0.5, 0.12], [0.5, 0], [0.62, 0], [0.64, 0.12], [0.98, 0.6], [1.08, 1.1], [1.0, 1.1], [0.9, 0.64], [0, 0.24]].map(([x, y]) => new THREE.Vector2(x, y)), 28), cup, 0, 0, 0, root);
  put(ball, fur, 0, 0.78, -0.1, body, [0.72, 0.62, 0.66]);
  const head = new THREE.Group();
  head.position.set(0, 1.42, 0.5); body.add(head);
  put(ball, fur, 0, 0, 0, head, [0.5, 0.43, 0.47]); put(ball, cream, 0, -0.13, 0.28, head, [0.27, 0.2, 0.24]); put(ball, pink, 0, -0.04, 0.52, head, [0.06, 0.045, 0.04]);
  const shut = [], wide = [];
  for (const s of [-1, 1]) {
    put(ball, fur, s * 0.36, 0.34, -0.06, head, [0.2, 0.22, 0.07]); put(ball, pink, s * 0.36, 0.34, 0.0, head, [0.13, 0.15, 0.04]);
    shut.push(put(new THREE.TorusGeometry(0.085, 0.017, 6, 12, Math.PI), dark, s * 0.2, 0.07, 0.425, head, null, [0, s * 0.42, Math.PI]));
    wide.push(put(ball, dark, s * 0.2, 0.06, 0.41, head, [0.075, 0.1, 0.05]));
    put(ball, cream, s * 0.42, 1.12, 0.92, body, [0.15, 0.1, 0.16]);
    for (const k of [-1, 1]) put(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4), dark, s * 0.36, -0.1 + k * 0.05, 0.42, head, null, [0, 0, Math.PI / 2 + s * k * 0.14]);
  }
  root.add(body);
  let t = 0, awake = 0;
  return {
    root,
    wake() { awake = 3.2; },
    tick(dt) {
      t += dt; awake = Math.max(0, awake - dt);
      const up = awake > 0;
      for (const m of shut) m.visible = !up;
      for (const m of wide) m.visible = up;
      body.scale.set(1, 1 + Math.sin(t * 1.5) * 0.02, 1);
      head.rotation.x += ((up ? -0.12 : 0.24 + Math.sin(t * 1.5) * 0.05) - head.rotation.x) * Math.min(1, dt * 5);
      head.rotation.z += ((up ? 0 : 0.2) - head.rotation.z) * Math.min(1, dt * 5);
    },
  };
}

// The hatter's watch: it tells the day of the month, and nothing else.
function makeDayWatch() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fbf6ea'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#231b17'; g.font = 'bold 72px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(new Date().getDate()), 64, 70);
  const face = new THREE.CanvasTexture(c);
  face.colorSpace = THREE.SRGBColorSpace;
  const root = new THREE.Group(), brass = new THREE.MeshLambertMaterial({ color: C.brass });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.22, 28).rotateX(Math.PI / 2), brass), dial = new THREE.Mesh(new THREE.CircleGeometry(0.82, 28), new THREE.MeshBasicMaterial({ map: face })), ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16), brass);
  dial.position.z = 0.12; ring.position.y = 1.12;
  root.add(rim, dial, ring);
  return root;
}

// The hatter, one of our own people: a seller of gats (the horsehair hats)
// with three of them on, one over another. He has been at tea since the clock
// stopped. Put in the table's own metres, so he is a giant to a small body.
function makeHatter() {
  const ch = createCharacter({ model: 'hanbok-durumagi-white', hair: 'ash', dye: 'silver', hairStyle: 'bun', skin: 'light', eyeShape: 'puppy', blush: 'coral', tee: null, skirt: null });
  const hats = new THREE.Group();
  [[0, 0, 0], [0.03, 0.2, -0.1], [-0.02, 0.4, 0.13]].forEach(([x, y, r]) => { const q = makeGat(); q.position.set(x, y, 0); q.rotation.z = r; hats.add(q); });
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.01), new THREE.MeshLambertMaterial({ color: C.paper })), string = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.012), new THREE.MeshLambertMaterial({ color: C.red }));
  string.position.set(0.3, 0.24, 0.5); tag.position.set(0.3, 0.13, 0.5); tag.rotation.z = 0.12;
  hats.add(string, tag); // (a price tag nobody has filled in)
  const white = new THREE.MeshLambertMaterial({ color: '#e9e6e0' }), beard = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 12), white);
  beard.position.set(0, -0.27, 0.26); beard.rotation.x = Math.PI - 0.16; hats.add(beard);
  ch.addProp('head', hats);
  ch.root.scale.setScalar(SCALE);
  ch.root.position.set(11, -RY * SCALE, -9.2);
  ch.shadow.visible = false;
  return ch;
}

// A cat's way: steps one after another.
//   { go: [x, y | null, z], t, hop }   walk (or leap) there; y null: the floor given by yAt
//   { wait: t, pose, face, ev }        stay so; ev is told as it starts
//   { until: fn, pose, face }          stay so until fn() is true
//   { fade: t, ev }                    go, leaving the smile
function runCat(cat, from, steps, { yAt = () => 0, ghost = false, tell = () => {}, done = () => {} } = {}) {
  let i = -1, s = null, t = 0, x = from[0], y = from[1] ?? yAt(from[0]), z = from[2], sx = x, sy = y, sz = z, ry = from[3] ?? cat.root.rotation.y, over = false;
  const full = ghost ? 0.45 : 1;
  const next = () => {
    s = steps[++i]; t = 0; sx = x; sy = y; sz = z;
    if (!s) { over = true; cat.fade(0); done(); return; }
    if (s.ev) tell(s.ev);
  };
  cat.fade(full);
  cat.root.rotation.y = ry;
  next();
  return {
    get over() { return over; },
    stop() { if (!over) { over = true; cat.fade(0); } },
    tick(dt) {
      if (over) return;
      t += dt;
      let how = s.pose || 'stand', want = s.face, speed = 0;
      if (s.go) {
        const u = Math.min(1, t / s.t), [gx, gy, gz] = s.go, ty = gy ?? yAt(gx);
        x = sx + (gx - sx) * u; z = sz + (gz - sz) * u;
        y = gy == null && !s.hop ? yAt(x) : sy + (ty - sy) * u + (s.hop ? Math.sin(Math.PI * u) * s.hop : 0);
        want = Math.atan2(gx - sx, gz - sz);
        speed = Math.hypot(gx - sx, gz - sz) / s.t / (cat.root.scale.x || 1);
        how = s.hop ? 'leap' : 'walk';
        if (u >= 1) next();
      } else {
        if (sy != null && s.ride) y = yAt(x);
        if (s.fade) cat.fade(full * Math.max(0, 1 - t / s.fade));
        if (s.until ? s.until() || t > 12 : t >= (s.fade || s.wait)) next();
      }
      if (over) return;
      if (want != null) { const d = Math.atan2(Math.sin(want - ry), Math.cos(want - ry)); ry += d * Math.min(1, dt * 8); }
      cat.root.position.set(x, y, z);
      cat.root.rotation.y = ry;
      cat.pose(dt, how, speed);
    },
  };
}

// --- The bowls -------------------------------------------------------------------
// About two metres across for a small body; `s` is its size in the room it is put in.
export function makeBowl(id) {
  const g = new THREE.Group();
  const L = (color, o) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, ...o });
  const turn = (pts, mat) => { const q = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 28), mat); g.add(q); return q; };
  if (id === 'cracked') {
    turn([[0, 0.08], [0.42, 0.08], [0.42, 0], [0.5, 0], [0.52, 0.1], [0.86, 0.42], [1.02, 0.9], [0.96, 0.9], [0.8, 0.46], [0.4, 0.16], [0, 0.14]], L(C.celadon));
    // the crack: from the rim half way down, on the side people see
    const pts = [[0.02, 0.9], [-0.05, 0.78], [0.05, 0.67], [-0.04, 0.56], [0.03, 0.47]];
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1], [x2, y2] = pts[i], r = (y) => 0.5 + y * 0.585 + 0.02;
      const q = new THREE.Mesh(new THREE.BoxGeometry(0.035, Math.hypot(x2 - x1, y2 - y1) + 0.02, 0.05), new THREE.MeshBasicMaterial({ color: '#2d3a33' }));
      q.position.set((x1 + x2) / 2, (y1 + y2) / 2, r((y1 + y2) / 2));
      q.rotation.set(0.5, 0, -Math.atan2(x2 - x1, y2 - y1) + Math.PI);
      g.add(q);
    }
  } else if (id === 'cup') {
    turn([[0, 0.05], [0.2, 0.05], [0.24, 0], [0.28, 0.06], [0.42, 0.3], [0.46, 0.55], [0.41, 0.55], [0.36, 0.3], [0, 0.12]], L(C.white));
    for (const y of [0.42, 0.48]) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.44 + (y - 0.42) * 0.2, 0.012, 6, 24).rotateX(Math.PI / 2), L(C.navy)); q.position.y = y; g.add(q); }
  } else if (id === 'basket') {
    const mat = L(C.straw);
    for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.5 + i * 0.1, 0.032, 6, 28).rotateX(Math.PI / 2), mat); q.position.y = 0.05 + i * 0.13; g.add(q); }
    for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, q = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.03), mat); q.position.set(Math.cos(a) * 0.76, 0.38, Math.sin(a) * 0.76); q.rotation.set(0, -a + Math.PI / 2, 0); q.rotateX(-0.6); g.add(q); }
    for (let i = -3; i <= 3; i++) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.9), mat); q.position.set(i * 0.14, 0.04, 0); g.add(q); }
  } else {
    turn([[0, 0.02], [0.72, 0.02], [0.78, 0], [1.06, 0.86], [1.2, 0.92], [1.2, 0.97], [1.02, 0.92], [0.72, 0.1], [0, 0.08]], L(C.brass, { emissive: '#3a2604' }));
    for (const y of [0.3, 0.55]) { const q = new THREE.Mesh(new THREE.TorusGeometry(0.79 + y * 0.31, 0.014, 6, 28).rotateX(Math.PI / 2), L(C.brassDark)); q.position.y = y; g.add(q); }
  }
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C.water, transparent: true, opacity: 0.85 }));
  water.visible = false;
  g.add(water);
  g.userData.water = (w) => { // (how full it looks: the bowl's own rim, not its weight)
    const k = { cracked: w, cup: w / 0.12, basket: 0, brass: w }[id];
    water.visible = k > 0.02;
    const [r0, r1, y1] = { cracked: [0.4, 0.96, 0.84], cup: [0.2, 0.4, 0.53], basket: [0, 0, 0], brass: [0.7, 1.0, 0.86] }[id];
    water.scale.setScalar(r0 + (r1 - r0) * k);
    water.position.y = 0.12 + (y1 - 0.12) * k;
  };
  return g;
}

// The folding screen's painting (Yozi's picture), a quarter of it on each of
// its four leaves: one path runs through them all.
let painting = null;
function paintedLeaf(i, w, h) {
  painting ||= new THREE.TextureLoader().load((import.meta.env?.BASE_URL || '/') + 'assets/escape/cheshire-screen.webp', (tx) => { tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; });
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 4);
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: painting }));
}

// The cabinet that stands across from the table's first end, its shelf as high as the table's top: the
// little door in its back is the one a small body comes out by. A ladder leans on each of the two,
// and a book lies either side of the floor between. (Same metres as the long table.)
function endCabinet(root, floorY, behind) {
  const b = new Batch(), X1 = -26.45, X0 = -29.8, xm = (X0 + X1) / 2, w = X1 - X0;
  if (behind) b.box(w, -floorY, 10, xm, floorY / 2, 0, C.wood);
  else { b.add(new THREE.PlaneGeometry(10, -floorY).rotateY(Math.PI / 2), C.wood, X1, floorY / 2, 0); b.add(new THREE.PlaneGeometry(w, 10).rotateX(-Math.PI / 2), C.wood, xm, 0, 0); } // (nothing of it between the camera and me on the floor)
  // (what stands on the cabinet's front is seen from the front only, for the same reason; a ladder's ends above the edge are whole)
  const front = (wide, high, z, y, c, d) => b.add(new THREE.PlaneGeometry(wide, high).rotateY(Math.PI / 2), c, X1 + d, y, z);
  for (const z of [-0.55, 0.55]) { front(0.13, -floorY, z, floorY / 2, C.bamboo, 0.2); b.box(0.13, 0.95, 0.13, X1 + 0.14, 0.475, z, C.bamboo); b.box(0.13, 0.95 - floorY, 0.13, -20.8, (floorY + 0.95) / 2, z, C.bamboo); }
  for (let y = floorY + 0.5; y < 0.1; y += 0.52) { front(1.1, 0.11, 0, y, C.woodLight, 0.19); b.add(new THREE.CylinderGeometry(0.055, 0.055, 1.1, 8).rotateX(Math.PI / 2), C.woodLight, -20.82, y, 0); }
  for (const s of [-1, 1]) { const c = s < 0 ? C.red : C.navy; b.box(4.9, 0.16, 3.3, -23.75, floorY + 0.08, s * 6.2, c); b.box(4.9, 0.16, 3.3, -23.75, floorY + 1.2, s * 6.2, c); b.box(4.7, 0.98, 3.1, -23.75, floorY + 0.64, s * 6.15, C.paper); b.box(4.9, 1.28, 0.14, -23.75, floorY + 0.64, s * 7.85, c); }
  front(10.2, 0.5, 0, -0.3, C.woodDark, 0.05); for (const z of [-2.45, 2.45]) front(4.4, -floorY - 1.4, z, floorY / 2 - 0.2, C.woodLight, 0.03);
  for (let i = -1; i <= 1; i++) b.box(w, 0.012, 0.05, xm, 0.004, i * 2.4, C.woodDark);
  for (const s of [-1, 1]) b.box(w, 6, 0.4, xm, 3, s * 5, C.woodDark);
  b.box(w + 0.3, 0.4, 10.8, xm, 6.1, 0, C.woodDark);
  // Its back, seen from the front only, so that it never stands between the camera and me.
  const face = (wide, high, z, y, c, d) => b.add(new THREE.PlaneGeometry(wide, high).rotateY(Math.PI / 2), c, X0 + d, y, z);
  face(10, 6, 0, 3, C.woodLight, 0.01); face(2.2, 2.75, 0, 1.37, C.woodDark, 0.03); face(1.7, 2.5, 0, 1.25, C.black, 0.05);
  face(1.6, 2.4, -2, 1.2, C.green, 0.07); for (const y of [0.65, 1.75]) face(1.2, 0.8, -2, y, '#6f9466', 0.09); b.add(new THREE.CircleGeometry(0.11, 16).rotateY(Math.PI / 2), C.brass, X0 + 0.12, 1.2, -2.65);
  // A cup and a tin, either side of the door.
  b.add(new THREE.CylinderGeometry(0.75, 0.5, 1.2, 24, 1, true), C.celadon, X0 + 0.9, 0.6, -3.5); b.add(new THREE.TorusGeometry(0.75, 0.05, 8, 26).rotateX(Math.PI / 2), C.celadonDark, X0 + 0.9, 1.2, -3.5); b.add(new THREE.CylinderGeometry(0.68, 0.68, 0.02, 22), C.woodDark, X0 + 0.9, 1.0, -3.5);
  b.add(new THREE.CylinderGeometry(0.7, 0.7, 2.3, 24), C.navy, X0 + 0.9, 1.15, 3.2); b.add(new THREE.CylinderGeometry(0.75, 0.75, 0.4, 24), C.brass, X0 + 0.9, 2.4, 3.2);
  if (behind) b.box(0.3, 6.2 - floorY, 10.4, X0 - 0.16, (6.2 + floorY) / 2, 0, C.woodDark);
  b.flush(root);
}

// --- The long table, once for each size of body ------------------------------------
// In the small body's metres: x along the way, the tables' tops at y 0.
function longTable(root, floorY) {
  const b = new Batch();
  for (const s of [-1, 1]) {
    const x = s * (TRAY.gap + TRAY.table / 2);
    b.box(TRAY.table, 0.8, TRAY.depth, x, -0.41, 0, C.wood);
    b.box(TRAY.table + 0.1, 0.22, TRAY.depth + 0.1, x, -0.72, 0, C.woodDark);
    for (let i = -2; i <= 2; i++) b.box(TRAY.table, 0.012, 0.05, x, 0, i * 2.4, C.woodDark);
    for (const dx of [-6.6, 6.6]) for (const dz of [-4.8, 4.8]) b.box(0.9, -floorY - 0.8, 0.9, x + dx, (floorY - 0.8) / 2, dz, C.woodDark);
  }
  // A patchwork cloth under the tea things, on the first table.
  const patch = ['#d8c3a5', '#a9b9a6', '#c98f7a', '#e6d9b8', '#8fa3b5', '#b9a1b8'];
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) b.box(1.5, 0.03, 1.1, -13.6 + i * 1.52, 0.02, 2.3 + j * 1.12, patch[(i * 2 + j * 3) % 6]);
  // The cold tea and the plate of dasik.
  b.add(new THREE.CylinderGeometry(1.3, 0.9, 0.16, 24), C.white, -11.9, 0.14, 4.2);
  b.add(new THREE.CylinderGeometry(0.72, 0.42, 0.95, 20, 1, true), C.celadonDark, -9.7, 0.52, 4.4);
  b.add(new THREE.CylinderGeometry(0.69, 0.69, 0.02, 20), C.tea, -9.7, 0.82, 4.4, { basic: true });
  [[-12.3, 4.0], [-11.5, 3.8], [-11.9, 4.7], [-11.2, 4.5]].forEach(([x, z], i) => {
    b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16), C.dasik[i], x, 0.32, z);
    for (let k = 0; k < 6; k++) b.add(new THREE.SphereGeometry(0.07, 8, 6), C.paper, x + Math.cos(k * 1.05) * 0.19, 0.42, z + Math.sin(k * 1.05) * 0.19, { sy: 0.4 });
  });
  // A spoon and chopsticks laid along the other side; a folded napkin.
  for (const dz of [0, 0.45]) b.add(new THREE.CylinderGeometry(0.11, 0.07, 8.5, 8).rotateZ(Math.PI / 2), C.brass, -13.4, 0.12, -4.2 - dz);
  b.add(new THREE.CylinderGeometry(0.12, 0.09, 6.2, 8).rotateZ(Math.PI / 2), C.brass, -12.6, 0.13, -3.3); b.add(new THREE.SphereGeometry(0.62, 16, 10), C.brass, -16.1, 0.16, -3.3, { sy: 0.22, sx: 1.35 });
  // The hatter's stool, his tea and the pot he never puts down for long.
  b.add(new THREE.CylinderGeometry(1.5, 1.7, 2.9, 20), C.wood, 11, floorY + 1.45, -9.4); b.add(new THREE.CylinderGeometry(1.62, 1.62, 0.22, 20), C.red, 11, floorY + 2.95, -9.4);
  b.add(new THREE.CylinderGeometry(1.4, 1.6, 3.1, 20), C.wood, -6, floorY + 1.55, -9.6); b.add(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 20), C.navy, -6, floorY + 3.1, -9.6); // (the hare's)
  b.add(new THREE.CylinderGeometry(0.62, 0.4, 0.72, 20, 1, true), C.celadon, 9.6, 0.38, -4.6); b.add(new THREE.CylinderGeometry(0.58, 0.58, 0.02, 20), C.tea, 9.6, 0.62, -4.6, { basic: true });
  b.add(new THREE.SphereGeometry(0.95, 20, 14), C.white, 12.6, 0.72, -4.7, { sy: 0.8 }); b.add(new THREE.SphereGeometry(0.16, 10, 8), C.navy, 12.6, 1.55, -4.7); b.add(new THREE.CylinderGeometry(0.1, 0.2, 1.0, 10), C.white, 11.55, 0.95, -4.7, { rz: 0.8 }); b.add(new THREE.TorusGeometry(0.42, 0.09, 8, 18), C.white, 13.6, 0.8, -4.7);
  // On the second table: a lamp under a paper shade, and the painted screen, folded.
  b.add(new THREE.CylinderGeometry(0.9, 1.1, 0.3, 20), C.woodDark, 15.5, 0.16, -4.1); b.add(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 8), C.brassDark, 15.5, 1.3, -4.1);
  b.add(new THREE.CylinderGeometry(0.75, 1.0, 1.7, 12, 1, true), C.paperLit, 15.5, 2.9, -4.1, { basic: true });
  for (let i = 0; i < 4; i++) {
    const z = -2.4 + i * 1.6, a = i % 2 ? 0.75 : -0.75;
    b.box(0.16, 5.4, 2.1, 19, 2.75, z, C.woodDark, { ry: a }); b.box(0.2, 4.8, 1.75, 19, 2.8, z, C.paper, { ry: a });
    const q = paintedLeaf(i, 1.75, 4.8);
    q.position.set(19 - Math.cos(a) * 0.12, 2.8, z + Math.sin(a) * 0.12); q.rotation.y = a - Math.PI / 2; root.add(q);
  }
  // The foot the tray rocks on, from the floor between the tables.
  b.add(new THREE.CylinderGeometry(0.34, 0.95, TRAY.pivot - floorY - 0.2, 14), C.brassDark, 0, (TRAY.pivot + floorY - 0.2) / 2, 0);
  b.add(new THREE.CylinderGeometry(0.32, 0.32, 3.2, 12).rotateX(Math.PI / 2), C.brass, 0, TRAY.pivot - 0.3, 0);
  // The kettle on its bamboo post; the cord runs along the arm and hangs over the tray's middle.
  b.add(new THREE.CylinderGeometry(0.24, 0.28, 9.6, 10), C.bamboo, 8.9, 4.8, 2.9); b.add(new THREE.CylinderGeometry(1.0, 1.1, 0.3, 18), C.woodDark, 8.9, 0.15, 2.9);
  b.add(new THREE.CylinderGeometry(0.17, 0.17, 10.1, 10).rotateZ(Math.PI / 2), C.bamboo, 4.3, 9.3, 2.9); b.add(new THREE.CylinderGeometry(0.15, 0.15, 3.3, 10).rotateX(Math.PI / 2), C.bamboo, 0, 9.3, 1.4);
  for (const y of [1.7, 3.6, 5.5, 7.4]) b.add(new THREE.CylinderGeometry(0.31, 0.31, 0.12, 10), '#a88f4c', 8.9, y, 2.9);
  b.add(new THREE.SphereGeometry(1.25, 22, 14), C.iron, 6, 7.5, 2.9, { sy: 0.78 }); b.add(new THREE.CylinderGeometry(0.5, 0.6, 0.24, 18), C.iron, 6, 8.5, 2.9); b.add(new THREE.SphereGeometry(0.14, 10, 8), C.brass, 6, 8.7, 2.9);
  for (const dx of [-0.8, 0.8]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), C.brassDark, 6 + dx, 8.7, 2.9, { rz: dx * 0.5 });
  b.add(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 12), C.brass, 6, 6.35, 2.9); b.box(0.12, 0.12, 0.9, 6, 6.5, 3.3, C.brass);
  b.box(6, 0.035, 0.035, 3, 9.08, 2.9, C.red); b.box(0.035, 0.035, 2.9, 0, 9.08, 1.45, C.red); b.box(0.035, 2.6, 0.035, 6, 7.8, 3.72, C.red);
  b.flush(root);

  // The tray: a long board with a rail, a weight under its near end, the bowl's arm at the far one.
  const tray = new THREE.Group(), tb = new Batch();
  tray.position.y = TRAY.pivot;
  tb.box(TRAY.half * 2, 0.2, TRAY.width * 2, 0, -0.1, 0, C.woodLight);
  for (const s of [-1, 1]) tb.box(TRAY.half * 2, 0.34, 0.14, 0, 0.1, s * TRAY.width, C.woodDark);
  for (let i = -6; i <= 6; i++) tb.box(0.04, 0.012, TRAY.width * 2 - 0.2, i, 0.005, 0, C.wood);
  for (const s of [-1, 1]) tb.box(0.3, 0.26, TRAY.width * 2 + 0.06, s * (TRAY.half - 0.14), -0.1, 0, C.brass);
  for (const s of [-1, 1]) { tb.add(new THREE.CylinderGeometry(0.42, 0.5, 0.8, 16), C.iron, -5.9, 0.3, s * 2.35); tb.box(0.5, 0.14, 0.9, -5.9, -0.05, s * 1.95, C.iron); tb.add(new THREE.TorusGeometry(0.2, 0.05, 6, 14), C.iron, -5.9, 0.8, s * 2.35); }
  tb.box(0.3, 0.14, 1.6, 6, -0.08, 2.1, C.brass); tb.add(new THREE.CylinderGeometry(1.0, 0.9, 0.1, 24), C.brass, 6, -0.04, 2.9);
  tb.flush(tray);
  root.add(tray);
  const bowls = {};
  for (const id of Object.keys(BOWLS)) { const q = makeBowl(id); q.position.set(6, 0.02, 2.9); q.visible = false; tray.add(q); bowls[id] = q; }

  const cord = new THREE.Group(), red = new THREE.MeshLambertMaterial({ color: C.red });
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 5.4, 6), red); line.position.y = -2.7;
  const knot = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), red); knot.position.y = -5.45;
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.75, 10), red); tassel.position.y = -5.95;
  cord.add(line, knot, tassel); cord.position.set(0, 9.2, 0);
  root.add(cord);
  const wet = new THREE.MeshBasicMaterial({ color: C.water, transparent: true, opacity: 0.8 });
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 1, 8), wet), spill = [0, 1, 2, 3, 4].map(() => new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 1, 6), wet)), drops = [0, 1, 2].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), wet));
  root.add(stream, ...spill, ...drops);
  const smile = makeSmile(1.5);
  smile.position.set(0, 3.4, 0.45);
  root.add(smile);
  let t = 0, swing = 0;
  return {
    smile, tray,
    pull() { swing = 1; },
    show(S, dt) {
      t += dt;
      swing = Math.max(0, swing - dt * 0.6);
      cord.rotation.z = Math.sin(t * 7) * 0.09 * swing + Math.sin(t * 1.3) * 0.012;
      cord.position.y = 9.2 - (S.open > 0 ? 0.35 : 0);
      tray.rotation.z = S.angle;
      for (const id in bowls) { bowls[id].visible = id === S.bowl; }
      const q = bowls[S.bowl];
      q?.userData.water(S.w);
      const ca = Math.cos(S.angle), top = TRAY.pivot + 6 * Math.sin(S.angle), x = 6 * ca;
      stream.visible = S.open > 0;
      const low = S.bowl === 'basket' || !S.bowl ? top - 1.6 : top + 0.25;
      stream.scale.y = 6.1 - low; stream.position.set(6, (6.1 + low) / 2, 2.9);
      const over = S.open > 0 && (S.bowl === 'basket' || (S.bowl === 'cup' && S.w >= 0.11));
      spill.forEach((m, i) => { const a = i * 1.26 + 0.4, r = S.bowl === 'cup' ? 0.48 : 0.55; m.visible = over; m.scale.y = top + 0.3; m.position.set(x + Math.cos(a) * r, (top + 0.3) / 2, 2.9 + Math.sin(a) * r); });
      const leaks = S.bowl === 'cracked' && S.w > 0.01;
      drops.forEach((m, i) => { const u = (t * 1.1 + i / 3) % 1; m.visible = leaks; m.position.set(x, (top + 0.45) * (1 - u * u), 3.85); });
    },
  };
}

export function buildEscapeCheshire(store, ROOM, EXIT) {
  const L = { ...CHESHIRE_LAYOUT, props: CHESHIRE_LAYOUT.props.map((q) => ({ ...q })) };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1a120e');
  const hemi = new THREE.HemisphereLight(0xfff0d8, 0x4a382c, 1.5), amb = new THREE.AmbientLight(0xffe6c4, 0.45);
  const lampA = new THREE.PointLight(0xffd9a0, 12, 18), lampB = new THREE.PointLight(0x9fc0ff, 5, 16); // (two lamps, moved to the place I am in)
  scene.add(hemi, amb, lampA, lampB);
  const colliders = [], teaRects = [];
  const block = (x, z, sx, sz) => {
    colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
    if (z > 42 && z < 57) teaRects.push([x - sx / 2, x + sx / 2, z - sz / 2, z + sz / 2]);
  };
  const places = {};
  for (const id of Object.keys(L.zones)) { places[id] = new THREE.Group(); scene.add(places[id]); }

  // A room of the house: floor boards, plaster over a wooden dado, posts, a ceiling.
  function room(b, z1, z2) {
    const zc = (z1 + z2) / 2, len = z2 - z1;
    for (let i = 0; i < 12; i++) b.box(0.985, 0.04, len, -5.5 + i, -0.02, zc, i % 2 ? C.floor : C.floor2);
    b.add(new THREE.PlaneGeometry(HW * 2, len).rotateX(Math.PI / 2), C.ceil, 0, H, zc);
    for (const s of [-1, 1]) {
      b.add(new THREE.PlaneGeometry(len, H), C.wall, s * HW, H / 2, zc, { ry: -s * Math.PI / 2 });
      b.box(0.05, 0.9, len, s * (HW - 0.02), 0.45, zc, C.wallLow); b.box(0.09, 0.07, len, s * (HW - 0.04), 0.93, zc, C.woodDark);
      for (let z = z1; z <= z2 + 0.01; z += len / 4) b.box(0.16, H, 0.2, s * (HW - 0.06), H / 2, Math.min(z2 - 0.1, Math.max(z1 + 0.1, z)), C.woodDark);
      block(s * (HW + 0.25), zc, 0.6, len);
    }
    for (const [z, ry] of [[z1, 0], [z2, Math.PI]]) {
      const s = ry ? -1 : 1;
      b.add(new THREE.PlaneGeometry(HW * 2, H), C.wall, 0, H / 2, z, { ry });
      b.box(HW * 2, 0.9, 0.05, 0, 0.45, z + s * 0.02, C.wallLow); b.box(HW * 2, 0.07, 0.09, 0, 0.93, z + s * 0.04, C.woodDark);
      block(0, z, HW * 2, 0.4);
    }
  }
  // A paper lantern on the wall.
  const lantern = (b, x, z) => { b.box(0.3, 0.04, 0.04, x + Math.sign(x) * 0.08, 2.36, z, C.woodDark); b.add(new THREE.SphereGeometry(0.17, 14, 10), C.paperLit, x, 2.1, z, { basic: true, sy: 1.25 }); for (const y of [1.89, 2.31]) b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), C.woodDark, x, y, z); };
  // A lattice window or door of paper: w × h, its middle at (x, y, z), facing ry.
  function lattice(b, x, y, z, w, h, ry, lit = C.paperLit, cols = 4, rows = 5) {
    const cos = Math.cos(ry), sin = Math.sin(ry), at = (dx, dz) => [x + dx * cos + dz * sin, z - dx * sin + dz * cos];
    const bar = (bw, bh, d, dx, dy, dz, color, o) => { const [px, pz] = at(dx, dz); b.box(bw, bh, d, px, y + dy, pz, color, { ry, ...o }); };
    bar(w, h, 0.03, 0, 0, 0, lit, { basic: true });
    for (const s of [-1, 1]) { bar(0.09, h + 0.18, 0.1, s * (w / 2 + 0.04), 0, 0.02, C.woodDark); bar(w + 0.18, 0.09, 0.1, 0, s * (h / 2 + 0.04), 0.02, C.woodDark); }
    for (let i = 1; i < cols; i++) bar(0.03, h, 0.04, -w / 2 + (w * i) / cols, 0, 0.025, C.wood);
    for (let i = 1; i < rows; i++) bar(w, 0.03, 0.04, 0, -h / 2 + (h * i) / rows, 0.025, C.wood);
  }

  // --- The front: where a team is made ------------------------------------------------
  {
    const b = new Batch();
    room(b, 56, Z0);
    lattice(b, 0, 1.15, 56.12, 1.6, 2.2, 0); // the tea room's door
    b.box(2.1, 2.35, 0.05, EXIT.x, 1.18, Z0 - 0.04, C.woodDark); b.box(1.8, 2.1, 0.06, EXIT.x, 1.1, Z0 - 0.06, C.night, { basic: true }); // out to the alley
    b.box(0.7, COUNTER_H - 0.05, 3.2, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.wood); b.box(0.86, 0.06, 3.4, L.desk.x - 0.9, COUNTER_H - 0.03, L.desk.z, C.woodDark);
    block(L.desk.x - 0.9, L.desk.z, 0.9, 3.4);
    for (const [dz, c] of [[-1.1, C.celadon], [-0.75, C.white], [1.1, C.celadonDark]]) b.add(new THREE.CylinderGeometry(0.1, 0.06, 0.13, 14), c, L.desk.x - 0.9, COUNTER_H + 0.06, L.desk.z + dz);
    for (let i = 0; i < 3; i++) { b.box(0.32, 0.05, 3.4, 5.8, 1.15 + i * 0.5, 61, C.woodDark); for (let k = 0; k < 8; k++) b.add(new THREE.CylinderGeometry(0.09, 0.09, 0.26, 12), [C.red, C.navy, C.green, C.brass, C.white][(i * 3 + k) % 5], 5.76, 1.31 + i * 0.5, 59.6 + k * 0.4); }
    b.box(0.05, 1.2, 1.7, -HW + 0.05, 1.7, 62, C.woodDark); b.box(0.05, 1.06, 1.56, -HW + 0.07, 1.7, 62, '#2c3a30'); // the fastest teams
    for (let i = 0; i < 4; i++) b.box(0.012, 0.05, 1.1 - i * 0.17, -HW + 0.1, 2.0 - i * 0.2, 62, i ? C.paper : C.brass, { basic: true });
    b.box(0.03, 0.9, 0.62, HW - 0.04, 1.6, 64.4, C.paper); for (let i = 0; i < 5; i++) b.box(0.012, 0.03, 0.4, HW - 0.06, 1.85 - i * 0.12, 64.4, C.black);
    b.box(0.9, 0.42, 0.4, -5.2, 0.21, 57.1, C.wood); block(-5.2, 57.1, 0.95, 0.5); for (const dx of [-0.2, 0.2]) b.box(0.13, 0.09, 0.28, -5.2 + dx, 0.47, 57.1, C.navy);
    b.box(1.6, 0.1, 0.5, -2.8, 0.42, 64.9, C.wood); b.box(1.4, 0.36, 0.1, -2.8, 0.18, 64.9, C.woodDark); block(-2.8, 64.9, 1.7, 0.6);
    for (const s of [-1, 1]) lantern(b, s * (HW - 0.22), 58.6);
    b.flush(places.hall);
  }

  // --- The tea room ----------------------------------------------------------------------
  const tea = places.tea;
  {
    const b = new Batch();
    room(b, 43, 56);
    lattice(b, 0, 1.15, 55.88, 1.6, 2.2, Math.PI, '#cbb68c');
    for (const z of [47.8, 50.2]) lattice(b, HW - 0.06, 1.75, z, 1.9, 1.3, -Math.PI / 2, '#31466e', 5, 4);
    b.add(new THREE.SphereGeometry(0.26, 18, 12), C.moon, HW - 0.1, 2.05, 48.2, { basic: true, sx: 0.1 });
    b.box(0.36, 0.08, 4.9, HW - 0.2, 1.04, 49, C.wood); // the sill
    // The kitchen's door: a cloth over a lit opening (its light is a thing of its own, below).
    b.box(0.12, 2.3, 0.12, -HW + 0.07, 1.15, 50.75, C.woodDark); b.box(0.12, 2.3, 0.12, -HW + 0.07, 1.15, 52.45, C.woodDark); b.box(0.14, 0.12, 1.85, -HW + 0.08, 2.32, 51.6, C.woodDark);
    for (let i = 0; i < 4; i++) b.box(0.03, 0.75, 0.38, -HW + 0.14, 1.88, 50.98 + i * 0.41, i % 2 ? C.navy : '#33465f');
    // The table, its other chairs pushed in.
    b.box(2.3, 0.09, 1.2, 2.7, 0.74, 49.2, C.wood); b.box(2.1, 0.12, 1.0, 2.7, 0.64, 49.2, C.woodDark);
    for (const dx of [-1, 1]) for (const dz of [-0.46, 0.46]) b.box(0.1, 0.7, 0.1, 2.7 + dx, 0.35, 49.2 + dz, C.woodDark);
    block(2.7, 49.2, 2.3, 1.2);
    for (const [x, z, s] of [[2.15, 48.45, -1], [3.2, 48.45, -1], [2.15, 49.95, 1], [3.2, 49.95, 1]]) {
      b.box(0.46, 0.06, 0.44, x, 0.44, z, C.woodLight); b.box(0.46, 0.5, 0.06, x, 0.72, z + s * 0.2, C.wood);
      for (const dx of [-0.19, 0.19]) for (const dz of [-0.18, 0.18]) b.box(0.05, 0.42, 0.05, x + dx, 0.21, z + dz, C.woodDark);
      block(x, z + s * 0.1, 0.5, 0.45);
    }
    b.add(new THREE.CylinderGeometry(0.16, 0.12, 0.18, 16), C.iron, 2.9, 0.87, 49.1); b.add(new THREE.SphereGeometry(0.03, 8, 6), C.brass, 2.9, 0.98, 49.1); for (const [x, z] of [[2.2, 49.4], [3.3, 48.9], [2.5, 48.9]]) b.add(new THREE.CylinderGeometry(0.07, 0.045, 0.08, 14), C.celadon, x, 0.83, z);
    // The cabinet: drawers and doors below, the open shelf above.
    const z = 43.38;
    b.box(2.5, SHELF_Y - 0.04, 0.72, CX, (SHELF_Y - 0.04) / 2, z, C.woodDark); b.box(2.56, 0.07, 0.8, CX, SHELF_Y - 0.035, z, C.wood);
    for (const dx of [-0.82, 0, 0.82]) { b.box(0.76, 0.92, 0.03, CX + dx, 0.56, z + 0.37, C.wood); b.box(0.6, 0.76, 0.02, CX + dx, 0.56, z + 0.39, C.woodLight); b.box(0.76, 0.26, 0.03, CX + dx, 1.2, z + 0.37, C.wood); b.add(new THREE.TorusGeometry(0.045, 0.012, 6, 14), C.brass, CX + dx, 1.18, z + 0.4); b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12).rotateX(Math.PI / 2), C.brass, CX + dx + 0.28, 0.6, z + 0.41); }
    for (const s of [-1, 1]) b.box(0.07, 0.86, 0.7, CX + s * 1.2, SHELF_Y + 0.43, z, C.woodDark);
    b.box(2.5, 0.86, 0.05, CX, SHELF_Y + 0.43, 43.06, C.wood); b.box(2.64, 0.12, 0.82, CX, SHELF_Y + 0.9, z, C.woodDark);
    block(CX, z, 2.5, 0.75);
    for (const [dx, r, h, c] of [[-0.18, 0.08, 0.14, C.white], [0.08, 0.08, 0.14, C.celadon], [0.95, 0.09, 0.28, C.red], [-0.4, 0.1, 0.36, C.navy]]) b.add(new THREE.CylinderGeometry(r, r * 0.75, h, 14), c, CX + dx, SHELF_Y + h / 2, 43.25);
    b.add(new THREE.CylinderGeometry(0.13, 0.1, 0.02, 18), C.white, CX - 0.95, SHELF_Y + 0.02, 43.42); b.add(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 14), C.celadonDark, CX - 0.68, SHELF_Y + 0.05, 43.46);
    for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 10), C.dasik[i], CX - 1.0 + i * 0.06, SHELF_Y + 0.045, 43.4 + (i % 2) * 0.05);
    b.box(0.22, 0.32, 0.015, CX + 0.56, SHELF_Y + 0.16, 43.09, C.black);
    // The dust in front of it: four clean squares, and a cat's steps up the door from the height of a seat.
    b.box(1.5, 0.006, 1.1, CX, 0.006, 44.35, C.dust);
    for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) b.box(0.1, 0.004, 0.1, CX + dx, 0.011, 44.35 + dz, C.black);
    [[-0.12, 0.56], [0.06, 0.74], [-0.1, 0.94], [0.08, 1.14], [-0.06, 1.34]].forEach(([dx, y]) => { b.box(0.06, 0.05, 0.012, CX + dx, y, z + 0.405, '#e9d8b8'); for (const k of [-1, 0, 1]) b.box(0.02, 0.025, 0.012, CX + dx + k * 0.027, y + 0.045, z + 0.405, '#e9d8b8'); });
    // The long way round: a chest, a wall shelf.
    b.box(1.3, 0.8, 0.6, -4.95, 0.4, 43.4, C.wood); b.box(1.34, 0.06, 0.64, -4.95, 0.82, 43.4, C.woodDark); for (const dx of [-0.5, 0, 0.5]) b.box(0.1, 0.8, 0.02, -4.95 + dx, 0.4, 43.71, C.brassDark); b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 16).rotateX(Math.PI / 2), C.brass, -4.95, 0.5, 43.73);
    block(-4.95, 43.4, 1.35, 0.65);
    b.box(0.75, 0.05, 0.36, -3.95, 1.95, 43.26, C.woodDark);
    // Tea tins, a pot of bamboo, the clock, the lamp over the table, a mat.
    b.box(1.5, 0.9, 0.5, 5.1, 0.45, 43.35, C.wood); block(5.1, 43.35, 1.5, 0.55); for (let i = 0; i < 6; i++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.28, 14), [C.red, C.navy, C.green, C.brass, C.white, C.celadonDark][i], 4.5 + i * 0.24, 1.04, 43.35);
    b.add(new THREE.CylinderGeometry(0.28, 0.2, 0.5, 16), C.navy, 5.2, 0.25, 54.8); for (let i = 0; i < 5; i++) b.add(new THREE.CylinderGeometry(0.025, 0.03, 1.7 + i * 0.1, 6), C.green, 5.2 + Math.cos(i * 1.3) * 0.12, 1.2, 54.8 + Math.sin(i * 1.3) * 0.12, { rz: 0.05 * (i - 2) }); block(5.2, 54.8, 0.6, 0.6);
    b.add(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 24).rotateX(Math.PI / 2), C.woodDark, 2.4, 2.25, 43.1); b.add(new THREE.CylinderGeometry(0.28, 0.28, 0.09, 24).rotateX(Math.PI / 2), C.paper, 2.4, 2.25, 43.11, { basic: true });
    for (let i = 0; i < 12; i++) b.box(0.015, 0.05, 0.01, 2.4 + Math.sin(i * Math.PI / 6) * 0.23, 2.25 + Math.cos(i * Math.PI / 6) * 0.23, 43.165, C.black, { rz: -i * Math.PI / 6 });
    b.box(0.03, 0.15, 0.01, 2.33, 2.3, 43.17, C.black, { rz: 0.9 }); b.box(0.022, 0.21, 0.01, 2.4, 2.35, 43.175, C.red);
    b.flush(tea);
  }
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffd68a' }), shadeMat = new THREE.MeshBasicMaterial({ color: C.paperLit });
  const kitchen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.2), glowMat); kitchen.position.set(-HW + 0.06, 1.12, 51.6); kitchen.rotation.y = Math.PI / 2;
  const shade = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.25, 1), shadeMat); shade.position.set(HW - 0.22, 2.1, 46.1); // (a lantern by the window: the owner puts it out)
  tea.add(kitchen, shade);
  // The chair: its back against what it is pushed to.
  const chair = new THREE.Group();
  {
    const b = new Batch();
    b.box(0.5, 0.06, 0.48, 0, 0.44, 0, C.red); b.box(0.5, 0.05, 0.06, 0, 1.02, -0.21, C.wood); b.box(0.42, 0.06, 0.04, 0, 0.78, -0.21, C.wood); for (const dx of [-0.2, 0, 0.2]) b.box(0.05, 0.56, 0.05, dx, 0.74, -0.21, C.woodLight);
    for (const dx of [-0.2, 0.2]) for (const dz of [-0.2, 0.2]) b.box(0.055, 0.42, 0.055, dx, 0.21, dz, C.woodDark);
    b.flush(chair); tea.add(chair);
  }
  // While I carry it and have not put it away: its empty place at the table, marked on the floor and from above.
  const gap = new THREE.Group(), gapMat = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, depthWrite: false, toneMapped: false });
  {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 4, 1, Math.PI / 4), gapMat), tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), gapMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.025; tip.rotation.x = Math.PI; tip.name = 'tip';
    gap.add(ring, tip); gap.position.set(L.slotIn.x - 0.2, 0, L.slotIn.z); gap.visible = false; tea.add(gap);
  }
  // The little door on the shelf, and the cup that can stand in it; again large on the shelf itself.
  const little = new THREE.Group(), leaf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.015), new THREE.MeshLambertMaterial({ color: C.green }));
  leaf.position.set(0.1, 0.15, 0); little.add(leaf); little.position.set(CX + 0.46, SHELF_Y, 43.1);
  const sillCup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.045, 0.11, 14), new THREE.MeshLambertMaterial({ color: C.white })); sillCup.position.set(CX + 0.57, SHELF_Y + 0.055, 43.27);
  const teaSmile = makeSmile(0.26); teaSmile.position.set(CX + 0.66, SHELF_Y + 0.27, 43.24);
  tea.add(little, sillCup, teaSmile);

  // --- The shelf, large -------------------------------------------------------------------------
  const shelf = places.shelf;
  {
    const b = new Batch();
    b.box(18, 0.5, 5.6, 0, -0.26, SZ + 2.8, C.wood); b.box(18, 0.5, 0.3, 0, -0.3, SZ + 5.6, C.woodDark);
    for (let i = -1; i <= 1; i++) b.box(18, 0.012, 0.04, 0, 0.002, SZ + 2.8 + i * 1.4, C.woodDark);
    const wallX = [[-9, 3.7], [5.3, 9]];
    for (const [x1, x2] of wallX) b.box(x2 - x1, 7, 0.3, (x1 + x2) / 2, 3.5, SZ - 0.15, C.woodLight);
    b.box(1.6, 4.6, 0.3, 4.5, 4.7, SZ - 0.15, C.woodLight); b.box(2.2, 3, 0.1, 4.5, 1.5, SZ - 0.5, C.black, { basic: true });
    for (const dx of [-0.95, 0.95]) b.box(0.24, 2.6, 0.2, 4.5 + dx, 1.25, SZ + 0.06, C.woodDark); b.box(2.14, 0.24, 0.2, 4.5, 2.5, SZ + 0.06, C.woodDark);
    for (const x of [-9, -4.5, 0, 9]) b.box(0.3, 7, 0.24, x, 3.5, SZ + 0.05, C.woodDark);
    for (const s of [-1, 1]) b.box(0.5, 7.2, 5.6, s * 9.2, 3.4, SZ + 2.8, C.woodDark); b.box(19, 0.5, 4.2, 0, 7.1, SZ + 2.1, C.woodDark);
    // The same cups and tins, as tall as I am or taller.
    const cup = (x, z, r, h, c, rim) => { b.add(new THREE.CylinderGeometry(r, r * 0.66, h, 26, 1, true), c, x, h / 2, z); b.add(new THREE.TorusGeometry(r, 0.06, 8, 28).rotateX(Math.PI / 2), rim, x, h, z); b.add(new THREE.CylinderGeometry(r * 0.66, r * 0.7, 0.14, 24), rim, x, 0.07, z); b.add(new THREE.CylinderGeometry(r * 0.93, r * 0.93, 0.02, 24), C.woodDark, x, h * 0.86, z); block(x, z, r * 1.5, r * 1.5); };
    cup(-1.5, SZ + 1.5, 0.95, 1.5, C.white, C.navy); cup(0.9, SZ + 1.5, 0.95, 1.5, C.celadon, C.celadonDark);
    b.add(new THREE.CylinderGeometry(0.85, 0.85, 3, 26), C.navy, -3.4, 1.5, SZ + 1.3); b.add(new THREE.CylinderGeometry(0.9, 0.9, 0.5, 26), C.brass, -3.4, 3.2, SZ + 1.3); b.box(0.9, 1.0, 0.05, -3.4, 1.6, SZ + 2.14, C.paper); block(-3.4, SZ + 1.3, 1.5, 1.5);
    b.add(new THREE.CylinderGeometry(0.8, 0.8, 2.3, 26), C.red, 7.5, 1.15, SZ + 1.2); b.add(new THREE.CylinderGeometry(0.85, 0.85, 0.4, 26), C.brass, 7.5, 2.45, SZ + 1.2); block(7.5, SZ + 1.2, 1.5, 1.5);
    b.add(new THREE.CylinderGeometry(1.15, 0.8, 0.16, 26), C.white, -7.5, 0.1, SZ + 2.7); [[-7.9, 2.5], [-7.2, 2.3], [-7.4, 3.2]].forEach(([x, z], i) => b.add(new THREE.CylinderGeometry(0.32, 0.32, 0.2, 16), C.dasik[i], x, 0.28, SZ + z)); block(-7.5, SZ + 2.7, 1.4, 1.4);
    b.add(new THREE.CylinderGeometry(0.6, 0.38, 0.85, 22, 1, true), C.celadonDark, -5.4, 0.43, SZ + 3.3); b.add(new THREE.CylinderGeometry(0.57, 0.57, 0.02, 22), C.tea, -5.4, 0.7, SZ + 3.3, { basic: true }); block(-5.4, SZ + 3.3, 0.9, 0.9);
    // Far below, the room.
    b.add(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), '#2b1d15', 0, -12, SZ + 30); b.box(16, 1, 9, 22, -6.4, SZ + 46, '#3a281d');
    b.flush(shelf);
    block(-9, SZ + 2.8, 0.6, 6); block(9, SZ + 2.8, 0.6, 6); block(0, SZ, 18, 0.5); block(0, SZ + 5.7, 18, 0.4);
  }
  const bigDoor = new THREE.Group();
  {
    const b = new Batch();
    b.box(1.6, 2.4, 0.12, 0.8, 1.2, 0, C.green); for (const y of [0.65, 1.75]) b.box(1.2, 0.8, 0.14, 0.8, y, 0, '#6f9466'); b.add(new THREE.SphereGeometry(0.1, 12, 8), C.brass, 1.4, 1.2, 0.12);
    b.flush(bigDoor); bigDoor.position.set(3.7, 0, SZ + 0.14); shelf.add(bigDoor);
  }
  const bigCup = makeBowl('cup'); bigCup.position.set(4.75, 0, SZ + 1.35); bigCup.scale.setScalar(1.25);
  const shelfSmile = makeSmile(1.3); shelfSmile.position.set(5.35, 2.05, SZ + 0.75);
  shelf.add(bigCup, shelfSmile);

  // --- Inside the cabinet: the way from the little door to the table ------------------------------
  {
    const way = places.way, b = new Batch(), N = 0.7, S0 = 13.2, mid = 9.5, len = 20;
    b.box(4.6, 0.3, len, 0, -0.15, mid, C.woodDark);
    for (let i = -1; i <= 1; i++) b.box(0.05, 0.012, len, i * 1.1, 0.004, mid, C.black);
    for (const s of [-1, 1]) {
      b.box(0.3, 6, len, s * 2.4, 3, mid, C.wallLow); block(s * 2.35, 7, 0.4, 14);
      for (let z = 1.6; z < 19; z += 2.2) b.box(0.16, 6, 0.22, s * 2.2, 3, z, C.woodDark);
      for (const [z, y] of s < 0 ? [[10, 2.4], [4.9, 1.7]] : [[7.6, 2], [2.9, 2.6]]) b.box(0.04, 1.5, 0.07, s * 2.24, y, z, C.paperLit, { basic: true }); // (light through the cracks)
    }
    for (let z = 2.7; z < 13; z += 3.3) b.box(4.6, 0.3, 0.36, 0, 4.3, z, C.woodDark);
    // The far end: a frame, the light, the green door standing open.
    for (const s of [-1, 1]) b.box(1.5, 6, 0.3, s * 1.6, 3, N - 0.1, C.wallLow); b.box(1.8, 3.4, 0.3, 0, 4.3, N - 0.1, C.wallLow);
    b.box(1.7, 2.6, 0.05, 0, 1.3, N - 0.15, C.paperLit, { basic: true }); b.box(1.7, 0.02, 2.6, 0, 0.012, N + 1.4, '#a8743f');
    for (const s of [-1, 1]) b.box(0.18, 2.7, 0.3, s * 0.94, 1.35, N + 0.1, C.woodDark); b.box(2.06, 0.2, 0.3, 0, 2.7, N + 0.1, C.woodDark);
    b.box(0.12, 2.4, 1.5, -1.02, 1.25, N + 0.95, C.green); b.add(new THREE.SphereGeometry(0.1, 12, 8), C.brass, -0.92, 1.2, N + 1.55);
    // Behind me, the door I came in by: painted on one side only, so that it never hides me from the camera.
    const back = (w, h, x, y, c, d) => b.add(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), c, x, y, S0 - d);
    back(4.6, 6, 0, 3, C.wallLow, 0); back(2.1, 2.8, 0, 1.4, C.woodDark, 0.02); back(1.7, 2.5, 0, 1.25, C.green, 0.04); for (const y of [0.65, 1.75]) back(1.2, 0.8, 0, y, '#6f9466', 0.06);
    // What has rolled in here over the years: a brass coin, a button, a needle, a reel of thread.
    b.add(new THREE.TorusGeometry(0.55, 0.2, 8, 28), C.brass, 1.85, 0.72, 9.3, { ry: 1.2 });
    b.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 22), C.red, -1.6, 0.06, 8.1); for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), C.black, -1.6 + s * 0.13, 0.12, 8.1);
    b.add(new THREE.CylinderGeometry(0.035, 0.015, 3, 8), C.white, -1.85, 1.4, 5.6, { rz: 0.2 });
    b.add(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 20), C.navy, 1.65, 0.5, 4.4); for (const y of [0.05, 0.95]) b.add(new THREE.CylinderGeometry(0.52, 0.52, 0.1, 20), C.woodLight, 1.65, y, 4.4);
    // A cat went this way.
    for (let i = 0; i < 9; i++) b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 12), C.dust, i % 2 ? 0.2 : -0.2, 0.012, 11 - i * 0.95);
    b.flush(way);
    block(0, N - 0.1, 4.6, 0.3); block(0, S0 + 0.1, 4.6, 0.3); block(1.9, 9.3, 0.5, 1); block(1.7, 4.4, 0.9, 0.9);
  }

  // --- The back room ------------------------------------------------------------------------------
  const party = places.party;
  const small = new THREE.Group(); // the table, as a big body sees it
  small.position.set(0, RY, RZ); small.scale.setScalar(1 / SCALE);
  party.add(small);
  const tableR = longTable(small, -RY * SCALE);
  endCabinet(small, -RY * SCALE, true);
  {
    const b = new Batch();
    room(b, -12, 0);
    for (const x of [-4.4, 0, 4.4]) lattice(b, x, 1.75, -11.9, 1.7, 1.5, 0, '#31466e', 4, 4);
    for (const s of [-1, 1]) block(s * (13 / SCALE), RZ, TRAY.table / SCALE, TRAY.depth / SCALE);
    block(0, RZ, (TRAY.gap * 2) / SCALE, 0.5); block(-25.5 / SCALE, RZ, 9.2 / SCALE, 12 / SCALE);
    // The rack of bowls on the west wall, the basin for what is poured away.
    b.box(0.5, 0.9, 2.2, -5.72, 0.45, -5, C.wood); b.box(0.56, 0.05, 2.3, -5.7, 0.92, -5, C.woodDark); b.box(0.06, 0.7, 2.2, -5.95, 1.3, -5, C.woodDark); block(-5.72, -5, 0.6, 2.2);
    b.add(new THREE.CylinderGeometry(0.36, 0.28, 0.34, 24, 1, true), C.navy, 3.6, 0.5, -2.2); b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.02, 24), '#3c4f63', 3.6, 0.6, -2.2); b.box(0.6, 0.34, 0.6, 3.6, 0.17, -2.2, C.woodDark); block(3.6, -2.2, 0.75, 0.75);
    // Cushions round the table, the folded screens by the wall, a curtain, lamps.
    [[-2.2, -5.0], [-1.0, -4.9], [0.1, -8.4], [2.6, -8.1], [-1.9, -8.1]].forEach(([x, z], i) => b.add(new THREE.CylinderGeometry(0.34, 0.36, 0.12, 20), [C.red, C.navy, C.green, '#b98a3a', '#7d5a75'][i], x, 0.06, z));
    for (let i = 0; i < 4; i++) { const a = i % 2 ? 0.7 : -0.7; b.box(0.5, 1.7, 0.04, 3.0 + i * 0.36, 0.87, -11.3, C.woodDark, { ry: a }); b.box(0.42, 1.5, 0.05, 3.0 + i * 0.36, 0.9, -11.29, C.paper, { ry: a }); const q = paintedLeaf(i, 0.42, 1.5); q.position.set(3.0 + i * 0.36 + Math.sin(a) * 0.035, 0.9, -11.29 + Math.cos(a) * 0.035); q.rotation.y = a; party.add(q); } block(3.6, -11.3, 1.9, 0.5);
    for (let i = 0; i < 5; i++) b.box(0.3, 2.2, 0.06, -4.0 + i * 0.3, 1.1, -11.6 + (i % 2) * 0.05, i % 2 ? '#6c3a3a' : '#7d4545');
    block(L.hatter.x, L.hatter.z - 0.05, 0.55, 0.6); block(L.hare.x, L.hare.z - 0.05, 0.5, 0.6);
    lantern(b, -HW + 0.22, -8.6); lantern(b, HW - 0.22, -8.6); lantern(b, HW - 0.22, -3.4);
    b.flush(party);
  }
  const racked = Object.keys(BOWLS).map((id, i) => { const q = makeBowl(id); q.scale.setScalar(1 / SCALE); q.position.set(-5.66, 0.95, -5.8 + i * 0.52); party.add(q); return [id, q]; });

  // --- The same table, large -------------------------------------------------------------------------
  const table = places.table;
  const big = new THREE.Group();
  big.position.set(0, 0, TZ); big.rotation.y = Math.PI / 2; // (its x runs to -z, away from where I start)
  table.add(big);
  const tableS = longTable(big, -RY * SCALE);
  endCabinet(big, -RY * SCALE);
  {
    const b = new Batch();
    b.add(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), '#3d2a1e', 0, -RY * SCALE, TZ);
    for (let i = -6; i <= 6; i++) b.box(0.2, 0.02, 120, i * 8, -RY * SCALE + 0.02, TZ, '#2f2017');
    b.box(96, 27, 1, 0, 7.5, TZ - 45, '#8c7553'); b.box(96, 7.2, 1.2, 0, -2.2, TZ - 45, '#4c3221');
    for (const s of [-1, 1]) { b.box(1, 27, 96, s * 48, 7.5, TZ, '#8c7553'); b.box(1.2, 7.2, 96, s * 48, -2.2, TZ, '#4c3221'); }
    for (const x of [-35, 0, 35]) lattice(b, x, 8.5, TZ - 44.3, 13, 12, 0, '#31466e', 4, 4);
    for (const s of [-1, 1]) b.add(new THREE.SphereGeometry(2.2, 18, 12), C.paperLit, s * 26, 15.5, TZ - 8, { basic: true, sy: 0.85 });
    [[-7, 9, C.red], [8, 18, C.navy], [10, -12, C.green]].forEach(([x, z, c]) => b.add(new THREE.CylinderGeometry(2.8, 2.9, 1, 24), c, x * 1.6, -RY * SCALE + 0.5, TZ + z));
    b.flush(table);
    const len = (TRAY.gap + TRAY.table) * 2, gx = TRAY.width + 0.05, side = TRAY.depth / 2 - gx;
    for (const s of [-1, 1]) {
      block(s * (TRAY.depth / 2 + 0.2), TZ, 0.6, len + 1); if (s < 0) block(0, TZ - len / 2 - 0.2, TRAY.depth, 0.6);
      block(s * (gx + side / 2), TZ, side, TRAY.gap * 2 - 0.5); // (the gap, either side of the tray)
    }
    block(2.9, TZ - 8.9, 1.6, 1.6); block(-4.1, TZ - 15.5, 1.6, 1.6); block(2.4, TZ - 19, 1, 6); block(-2.6, TZ - 19, 1, 1); // the post, the lamp, the screen
    block(L.mouse.x, L.mouse.z, 1.9, 1.9);
    // The cabinet's shelf at this end: open to the table, closed at its sides and its back.
    for (const s of [-1, 1]) { block(s * 5, TZ + 28.2, 0.5, 3.8); block(s * 3.2, TZ + 28.9, 1.5, 1.5); block(s * 6.2, TZ + 23.75, 3.3, 5.6); } block(0, TZ + 30.1, 10.4, 0.5);
    block(0, TZ + 21, TRAY.depth + 1, 0.7); block(0, TZ + 26.5, 10.4, 0.6); // (the two edges: over them by the ladders only)
    block(4.2, TZ + 11.9, 2, 2); block(4.4, TZ + 9.7, 1.1, 1.1); // the plate, the tea
  }

  // --- What changes ------------------------------------------------------------------------------------
  const S = {
    lit: 1, out: false, // (out: the teahouse shut for the night)
    chairX: L.chair.x, chairZ: L.chair.z, chairRy: Math.PI, held: false, climbed: false, tucked: false,
    door: 'ajar', prop: false, saucer: 0,
    bowl: 'cracked', w: 0, open: 0, angle: TRAY.tilt, onTray: false, demo: false, hand: null,
  };
  let zone = 'hall', who = null, t = 0, hold = null, lastX = 0, lastZ = 0, reach = 0.78, doorA = 0.3, dragged = 0, moved = 0;
  const low = (s) => trayY(s * 6.8, S.angle) < 0.8;
  // The ends of the tray: closed to walk on while that end is up; and no stepping off a high end.
  const gate = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], off });
  for (const s of [-1, 1]) {
    const zAt = (x) => TZ - s * x;
    gate(0, zAt(4.6), TRAY.width * 2 + 0.2, 0.8, () => S.onTray || low(s));
    gate(0, zAt(6.45), TRAY.width * 2 + 0.6, 0.5, () => !S.onTray || low(s));
    for (const q of [-1, 1]) gate(q * (TRAY.width + 0.25), zAt(5.9), 0.4, 1.8, () => !S.onTray || low(s));
  }
  gate(0, TZ + 7.6, TRAY.width * 2 + 1, 0.3, () => !S.demo); // (while the cat is on it)

  const catT = makeCat(), catB = makeCat();
  tea.add(catT.root); big.add(catB.root); catB.root.scale.setScalar(SCALE * 0.8);
  for (const c of [catT, catB]) { c.fade(0); c.wear(false, false); }
  const rabT = makeRabbit(), rabB = makeRabbit();
  tea.add(rabT.root); big.add(rabB.root); rabB.root.scale.setScalar(SCALE * 0.8);
  rabT.fade(0); rabB.fade(0);
  const hatters = { party: makeHatter(), table: makeHatter() };
  small.add(hatters.party.root); big.add(hatters.table.root);
  // (in the table's own metres, for each size of table: the hare on its stool, the dormouse, the watch)
  const guests = Object.fromEntries([['party', small], ['table', big]].map(([id, to]) => {
    const hare = makeRabbit({ fur: '#a9794c', vest: '#c99a2e', trim: C.green, hare: true }), mouse = makeDormouse(), day = makeDayWatch();
    hare.root.scale.setScalar(12); hare.root.position.set(-6, -RY * SCALE + 3.2, -9.6);
    mouse.root.position.set(-6.9, 0.04, 4.7); mouse.root.rotation.y = -Math.PI / 2 - 0.35;
    day.position.set(8.1, 0.95, -3.7); day.rotation.y = -0.75; day.rotation.x = -0.08;
    to.add(hare.root, mouse.root, day);
    return [id, { hare, mouse }];
  }));
  const part2 = buildGarden({ places, block, gate, tools: { makeCat, makeRabbit, makeDormouse, makeHatter, makeSmile, runCat, paintedLeaf, lattice, SCALE } });
  const part3 = buildCourt({ places, block, tools: { makeCat, makeSmile, makeRabbit, makeHatter, makeBowl, runCat, lattice, ...part2.kit } });
  let runT = null, runB = null, runR = null, demoRun = false, nod = 0, bob = 0;
  const held = new THREE.Group(); // what I carry, before me
  scene.add(held);
  const holding = { id: null };
  function carry(id) {
    if (holding.id === id) return;
    holding.id = id; held.clear();
    if (id) { const q = makeBowl(id); q.scale.setScalar(1 / SCALE); q.position.y = 0; held.add(q); }
  }

  const FLOOR_OF = (x, z) => {
    const id = zoneOf(z);
    if (id === 'tea') return S.climbed && Math.hypot(x - S.chairX, z - S.chairZ) < 0.45 ? 0.47 : 0;
    if (id !== 'table') return part2.floorAt(id, x, z);
    if (S.rung) return S.rung.y;
    if (z > TZ + 21 && z < TZ + 26.5) return -RY * SCALE; // (the floor between the cabinet and the table)
    const lx = TZ - z;
    return S.onTray && Math.abs(lx) <= TRAY.half - 0.05 && Math.abs(x) <= TRAY.width + 0.1 ? Math.max(0, trayY(lx, S.angle)) : 0;
  };
  function zoneOf(z) { for (const id in L.zones) if (z >= L.zones[id][2] && z < L.zones[id][3] + (id === 'hall' ? 1 : 0)) return id; return zone; }
  const hitsTea = (x, z, r) => teaRects.some(([x1, x2, z1, z2]) => x + r > x1 && x - r < x2 && z + r > z1 && z - r < z2);
  const LOOKS = {
    hall: ['#1a120e', [0, 2.7, 61], 13, [-4, 2.2, 64]], tea: ['#120d0b', [2.4, 2.6, 48.6], 12, [4.6, 2, 48.5]], shelf: ['#1b120d', [-1, 6, 25], 26, [5, 4, 24]],
    way: ['#0d0907', [0, 2.2, 2.4], 11, [0, 2.6, 10.5]],
    party: ['#120d0b', [0.4, 2.9, -5], 13, [4, 2.2, -10]], table: ['#1d1510', [0, 13, TZ + 2], 75, [-8, 9, TZ - 22]],
    yard: ['#f2c48d', [0, 5, -76], 14, [5, 3, -81]], garden: ['#f2c48d', [0, 6, -98], 16, [0, 4, -110]], grass: ['#dfe3a6', [2, 9, -126], 40, [-4, 5, -128]], wall: ['#f2c48d', [0, 8, -152], 40, [0, 4, -165]],
    field: ['#f2c48d', [0, 6, -186], 14, [0, 4, -195]], shade: ['#4a4468', [0, 1.5, -211.6], 22, [-4, 4, -218]], pond: ['#b9c7d8', [0, 6, -236], 14, [0, 4, -246]], court: ['#f2c48d', [0, 6, -262], 16, [0, 4, -270]], under: ['#3a1512', [0, 4.5, -290], 60, [0, 2, -297]], stair: ['#221a3e', [0, 8, -312], 60, [4, 6, -318]],
  };
  const OUTDOORS = { yard: 1.25, garden: 1.25, grass: 1.15, wall: 1.25, field: 1.25, shade: 0.8, pond: 1.2, court: 1.25, under: 0.9, stair: 1.1 };

  function tick(dt, pos) {
    t += dt;
    if (pos) {
      zone = zoneOf(pos.z);
      for (const id in places) places[id].visible = id === zone;
      const [bg, a, power, q] = LOOKS[zone], dim = zone === 'tea' ? 0.35 + 0.65 * S.lit : 1;
      scene.background.set(bg);
      lampA.position.set(...a); lampA.intensity = power * dim; lampA.distance = zone === 'table' ? 70 : ['shelf', 'grass', 'wall', 'under', 'stair'].includes(zone) ? 40 : 18;
      lampB.position.set(...q); lampB.intensity = zone === 'table' ? 30 : zone === 'shelf' ? 8 : 5;
      hemi.intensity = 1.5 * (0.6 + 0.4 * dim) * (OUTDOORS[zone] || 1); amb.intensity = 0.45 * dim;
      if (zone === 'tea') teaTick(dt, pos);
      if (S.rung && zone !== 'table') S.rung = null;
      if (S.rung) climb(dt, pos); else if (zone === 'table') tableTick(pos);
      lastX = pos.x; lastZ = pos.z;
      held.visible = !!holding.id && zone === 'party';
      if (who && held.visible) { const r = who.rotation.y; held.position.set(pos.x + Math.sin(r) * 0.42, 0.62, pos.z + Math.cos(r) * 0.42); held.rotation.y = r; }
    }
    S.lit += ((S.out ? 0 : 1) - S.lit) * Math.min(1, dt * 2);
    glowMat.color.set('#ffd68a').lerp(new THREE.Color('#1b1410'), 1 - S.lit);
    shadeMat.color.set(C.paperLit).lerp(new THREE.Color('#8d7a5a'), 1 - S.lit);
    // The little door: as far as the smile holds it; wide while a hand does, or with the cup in it.
    const wantA = S.prop ? 1.15 : S.door === 'wide' ? 1.35 : 0.3;
    doorA += (wantA - doorA) * Math.min(1, dt * (wantA < doorA ? 3 : 9));
    little.rotation.y = bigDoor.rotation.y = -doorA;
    sillCup.visible = bigCup.visible = S.prop;
    // Water, then weight, then the tray.
    Object.assign(S, flow(S, dt));
    const want = angleOf(S.w);
    S.angle += (want - S.angle) * Math.min(1, dt * 2.2);
    if (zone === 'table') tableS.show(S, dt); else if (zone === 'party') tableR.show(S, dt);
    for (const [id, q] of racked) q.visible = id !== S.bowl && id !== holding.id;
    for (const m of [teaSmile, shelfSmile, tableR.smile, tableS.smile, ...part2.smiles, ...part3.smiles]) {
      const u = m.userData;
      u.on += (u.want - u.on) * Math.min(1, dt * 2.5);
      m.visible = u.on > 0.02;
      m.material.opacity = u.on * (0.86 + Math.sin(t * 2.4) * 0.14);
    }
    runT?.tick(dt); runB?.tick(dt); runR?.tick(dt);
    part2.tick(dt, zone, pos, who?.rotation.y || 0);
    part3.tick(dt, zone, pos, who?.rotation.y || 0);
    const hat = hatters[zone];
    if (hat && pos) { // (he turns to whoever is there; a nod as he talks)
      const lx = zone === 'party' ? pos.x * SCALE : TZ - pos.z, lz = zone === 'party' ? (pos.z - RZ) * SCALE : pos.x;
      const want = Math.max(-0.75, Math.min(0.75, Math.atan2(lx - 11, lz + 9.2)));
      hat.root.rotation.y += (want - hat.root.rotation.y) * Math.min(1, dt * 2);
      nod = Math.max(0, nod - dt);
      hat.root.rotation.x = Math.sin(nod * 9) * 0.035 * Math.min(1, nod);
      hat.animate(dt, 0, true);
      const { hare, mouse } = guests[zone], turnTo = Math.max(-0.9, Math.min(0.9, Math.atan2(lx + 6, lz + 9.6)));
      bob = Math.max(0, bob - dt);
      hare.pose(dt, 'tea');
      hare.root.rotation.y += (turnTo - hare.root.rotation.y) * Math.min(1, dt * 2.6);
      hare.root.position.y = -RY * SCALE + 3.2 + Math.abs(Math.sin(bob * 7)) * 0.5 * Math.min(1, bob);
      mouse.tick(dt);
    }
  }
  function teaTick(dt, pos) {
    if (S.climbed && Math.hypot(pos.x - S.chairX, pos.z - S.chairZ) > 0.42) S.climbed = false; // (stepped down)
    if (S.held && who) {
      // The chair goes where I go, before me, and neither of us through a wall.
      const r = who.rotation.y, turn = Math.atan2(Math.sin(r - hold), Math.cos(r - hold)), next = hold + turn * Math.min(1, dt * 5);
      const near = reach + (0.78 - reach) * Math.min(1, dt * 4);
      let a = next, d = near, cx = pos.x + Math.sin(a) * d, cz = pos.z + Math.cos(a) * d;
      if (hitsTea(cx, cz, 0.22)) {
        // (stopped one way, it slides along the other, so that I am not stuck at a corner)
        const X = pos.x, Z = pos.z;
        a = hold; d = reach;
        for (const [x, z] of [[X, Z], [X, lastZ], [lastX, Z], [lastX, lastZ]]) {
          pos.x = x; pos.z = z; cx = x + Math.sin(a) * d; cz = z + Math.cos(a) * d;
          if (!hitsTea(cx, cz, 0.22)) break;
        }
      }
      if (!hitsTea(cx, cz, 0.215)) { hold = a; reach = d; moved = Math.hypot(cx - S.chairX, cz - S.chairZ); dragged += moved; S.chairX = cx; S.chairZ = cz; S.chairRy = a + Math.PI; }
    } else if (!S.climbed) {
      const dx = pos.x - S.chairX, dz = pos.z - S.chairZ, d = Math.hypot(dx, dz) || 1;
      if (d < 0.6) { pos.x = S.chairX + (dx / d) * 0.6; pos.z = S.chairZ + (dz / d) * 0.6; }
    }
    gap.visible = S.held && !S.out;
    if (gap.visible) { gapMat.opacity = 0.8 + 0.2 * Math.sin(t * 4); gap.getObjectByName('tip').position.y = 1.35 + 0.08 * Math.sin(t * 4); }
    chair.position.x += (S.chairX - chair.position.x) * Math.min(1, dt * 14); chair.position.z += (S.chairZ - chair.position.z) * Math.min(1, dt * 14);
    const da = Math.atan2(Math.sin(S.chairRy - chair.rotation.y), Math.cos(S.chairRy - chair.rotation.y));
    chair.rotation.y += da * Math.min(1, dt * 10);
  }
  // A ladder: along its way by itself, rung by rung. (way: [seconds, z, y] one after another)
  const D0 = -RY * SCALE, LADDERS = {
    down: { ry: 0, way: [[0.3, TZ + 26, 0], [2.1, TZ + 25.85, D0], [0.35, TZ + 25, D0]] },
    up: { ry: Math.PI, way: [[0.3, TZ + 21.65, D0], [2.1, TZ + 21.5, 0], [0.4, TZ + 19.8, 0]] },
  };
  function ladder(id, { step, done } = {}) {
    if (S.rung || !who) return;
    const l = LADDERS[id], p = who.position;
    S.rung = { id, way: [[0, p.z, p.y], ...l.way], x0: p.x, i: 1, u: 0, y: p.y, n: 0, step, done };
  }
  function climb(dt, pos) {
    const r = S.rung, l = LADDERS[r.id], [len, z, y] = r.way[r.i], [, zWas, yWas] = r.way[r.i - 1];
    r.u = Math.min(1, r.u + dt / len);
    pos.z = zWas + (z - zWas) * r.u; pos.x = r.i === 1 ? r.x0 * (1 - r.u) : 0; r.y = yWas + (y - yWas) * r.u; pos.y = r.y;
    if (who) who.rotation.y = l.ry;
    const n = Math.floor(Math.abs(r.y) / 0.72); if (r.i === 2 && n !== r.n) { r.n = n; r.step?.(); }
    if (r.u >= 1) { r.u = 0; r.i += 1; if (r.i >= r.way.length) { S.rung = null; r.done?.(); } }
  }
  function tableTick(pos) {
    const lx = TZ - pos.z, on = Math.abs(lx) <= TRAY.half - 0.05 && Math.abs(pos.x) <= TRAY.width + 0.1, y = trayY(lx, S.angle);
    S.onTray = on && (S.onTray ? true : y - pos.y < 0.75 && y - pos.y > -0.9);
    // (the end I stand on has gone up: back from its edge, onto the board)
    if (S.onTray) for (const s of [-1, 1]) if (!low(s) && lx * s > 5.82) pos.z = TZ - s * 5.8;
    if (!on && Math.abs(lx) < 4.2) pos.z = TZ - Math.sign(lx || -1) * 5.6; // (never over the gap)
  }
  chair.position.set(S.chairX, 0, S.chairZ);

  // --- The cat's two ways ----------------------------------------------------------------------------------
  // Over the marks where its step stood, the long way round, and in at the little door.
  function catTea(opts = {}) {
    runT?.stop();
    catT.wear(false, false);
    runT = runCat(catT, [5.5, 1.08, 47.4, -2.4], [
      { wait: 1.1, pose: 'sit', ev: opts.ghost ? null : 'seen' }, { go: [4.4, 0, 46.2], t: 0.7, hop: 0.5 }, { go: [0.2, 0, 45.4], t: 2.2 }, { go: [CX + 0.05, 0, 44.5], t: 1.4 },
      { wait: 1.5, pose: 'up', face: Math.PI, ev: opts.ghost ? null : 'stops' }, { wait: 1.5, pose: 'reach', face: Math.PI }, { wait: 0.7, pose: 'stand', face: Math.PI / 2 + 0.2 },
      { go: [-4.7, 0, 44.9], t: 1.8 }, { go: [-4.8, 0.85, 43.5], t: 0.6, hop: 0.5 }, { wait: 0.35 }, { go: [-3.95, 1.98, 43.3], t: 0.6, hop: 0.45 }, { go: [CX - 0.4, SHELF_Y, 43.45], t: 0.55, hop: 0.25 }, { go: [CX + 0.5, SHELF_Y, 43.4], t: 0.9 },
      { wait: 0.6, pose: 'reach', face: Math.PI, ev: 'bites' }, { fade: 1.1 },
    ], { ...opts, tell: (ev) => { if (ev === 'bites') smileAt('tea', true); if (ev) opts.tell?.(ev); } });
    return runT;
  }
  // Up the low end; alone it is too light; the cord; the water; down and across.
  function catTable(opts = {}) {
    runB?.stop();
    const ghost = !!opts.ghost, yAt = (x) => (Math.abs(x) < TRAY.half - 0.1 ? Math.max(0, trayY(x, S.angle)) : 0);
    catB.wear(true, false);
    S.demo = true; demoRun = true;
    runB = runCat(catB, [-9.5, 0, -0.4, -Math.PI / 2], [
      { wait: 1.6, pose: 'sit', face: -Math.PI / 2 }, { go: [-6.5, null, 0], t: 0.9 }, { go: [3.9, null, 0], t: 2.8 }, { wait: 1.1, pose: 'up', face: Math.PI / 2, ev: 'light', ride: true }, { go: [-0.9, null, 0], t: 1.5 },
      { wait: 0.8, pose: 'up', face: Math.PI / 2, ride: true }, { wait: 1.0, pose: 'reach', face: Math.PI / 2, ev: 'bat', ride: true }, { until: () => S.angle < 0.035, pose: 'sit', face: Math.PI / 2, ride: true },
      { go: [6.2, null, 0], t: 1.2 }, { go: [10.4, 0, 0], t: 0.75, hop: 1.1, ev: 'leaps' }, { wait: 0.8, pose: 'stand', face: Math.PI / 2 }, { go: [15, 0, 0.4], t: 1.6 }, { fade: 1.2 },
    ], { ...opts, yAt, ghost, tell: (ev) => { if (ev === 'bat') { pour(); smileAt('table', true); } if (ev) opts.tell?.(ev); }, done: () => { S.demo = false; demoRun = false; opts.done?.(); } });
    return runB;
  }
  // Out at the far side, with what it left behind.
  function catEnd(opts = {}) {
    runB?.stop();
    catB.wear(true, true);
    runB = runCat(catB, [17.2, 0, 1.6, -Math.PI / 2], [{ wait: 1.2, pose: 'sit', face: -Math.PI / 2 }, { go: [13.6, 0, 0.8], t: 1.5 }, { wait: 3.6, pose: 'sit', face: -Math.PI / 2, ev: 'says' }, { go: [17, 0, 1.8], t: 1.6 }, { fade: 0.9 }], { ...opts, tell: opts.tell });
    return runB;
  }
  // The rabbit: past the clock and in behind the kitchen's cloth; and at the end, off behind the screen.
  function rabbitTea(opts = {}) {
    runR?.stop();
    runR = runCat(rabT, [2.4, 0, 45.2, -1], [
      { go: [-0.2, 0, 47.2], t: 1.1 }, { go: [-0.9, 0, 50.4], t: 1.2 }, { wait: 3.4, pose: 'up', face: 0.4, ev: 'watch' }, { go: [-5.5, 0, 51.6], t: 1.7 }, { fade: 0.25 },
    ], opts);
    return runR;
  }
  function rabbitEnd(opts = {}) {
    runR?.stop();
    runR = runCat(rabB, [8.6, 0, 4.4, Math.PI / 2], [{ go: [12.4, 0, 2.2], t: 1.0 }, { wait: 1.7, pose: 'up', face: -Math.PI / 2, ev: 'late' }, { go: [17.4, 0, 3.2], t: 0.9 }, { fade: 0.4 }], opts);
    return runR;
  }
  function smileAt(id, on) { for (const m of id === 'tea' ? [teaSmile, shelfSmile] : [tableR.smile, tableS.smile]) m.userData.want = on ? 1 : 0; }
  function pour() { S.open = POUR.secs; tableS.pull(); tableR.pull(); }

  function reset() {
    runT?.stop(); runB?.stop(); runR?.stop(); runT = runB = runR = null; demoRun = false; carry(null);
    Object.assign(S, { out: false, lit: 1, chairX: L.chair.x, chairZ: L.chair.z, chairRy: Math.PI, held: false, climbed: false, tucked: false, door: 'ajar', prop: false, bowl: 'cracked', w: 0, open: 0, angle: TRAY.tilt, onTray: false, demo: false, rung: null });
    smileAt('tea', false); smileAt('table', false);
    part2.reset(); part3.reset();
  }
  part2.reset();
  tick(1, { x: 0, z: 62, y: 0 });

  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => { if (zone === 'way') return Math.abs(x) > 2.05 || z < 1 || z > 18.8; if (zone === 'table') return Math.abs(x) > 8 || z < -65 || z > -6.5; const [x1, x2, z1, z2] = L.zones[zone], m = { table: -1, shelf: -1, yard: 0.6, garden: 0.6, grass: -6, wall: -8, field: 0.6, shade: 0.6, pond: 0.6, court: 0.6, under: 2.3, stair: -3 }[zone] ?? 0.3; return x < x1 + m || x > x2 - m || z < z1 + m || z > z2 - m; },
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    floorAt: FLOOR_OF,
    tick,
    escape: {
      ...Object.fromEntries(['S3', 'T4', 'D3', 'found', 'ballTo', 'aim', 'strikeAt', 'gates', 'setShadow', 'runShadow', 'showDance', 'padGlow', 'weep', 'bean', 'stair', 'kingNods', 'catSill', 'catHome'].map((k) => [k, part3[k]])),
      get rolling() { return part3.rolling; }, get shadowOn() { return part3.shadowOn; }, get dancing() { return part3.dancing; },
      layout: L, S, S2: part2.S2, seats: part2.seats, knock: part2.knock, broken: part2.broken, catYard: part2.catYard, catWall: part2.catWall, catLast: part2.catLast, rabbitLast: part2.rabbitLast,
      smile: part2.smile, wash: part2.wash, shake: part2.shake, know: part2.know, paleAt: part2.paleAt, wakeMouse: part2.wakeMouse,
      reset, carry, pour, ladder, smileAt, catTea, catTable, catEnd, rabbitTea, rabbitEnd,
      nod() { nod = 2.4; }, bob() { bob = 1.8; }, wake() { guests.table.mouse.wake(); }, get rabbitOn() { return !!runR && !runR.over; },
      set(next) { Object.assign(S, next); },
      follow(root) { who = root; },
      get zone() { return zone; }, get carrying() { return holding.id; }, get busy() { return demoRun; }, get catOn() { return (!!runT && !runT.over) || (!!runB && !runB.over) || part2.on || part3.on; }, get dragged() { return dragged; },
      grab() { const p = who.position; hold = Math.atan2(S.chairX - p.x, S.chairZ - p.z); reach = Math.max(0.6, Math.hypot(S.chairX - p.x, S.chairZ - p.z)); S.held = true; S.tucked = false; },
      drop() { S.held = false; },
      high: (s) => !low(s),
    },
  };
}
