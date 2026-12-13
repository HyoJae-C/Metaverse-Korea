// Gangnam escape room no. 2 (강남 갤러리 2관): "the Moon of Seoul", a jewel
// show's hall the night before it opens (a made-up gallery and a made-up
// stone). The rules: core/escape-jewel-rules.js. Two floors:
//
//   2F  ┌ curator ┐┌───── the balcony, a ring round the hall ─────┐
//       └─────────┘│   (the hall is open below: look down)        │
//   1F             ┌──────────── the hall: the case ───────────────┐
//       ┌ security ┤ lift lobby ├ the loading dock (the shutter) ─┤
//       ├──────────── the corridor (the guard's torch) ───────────┤
//  alley├──── the staff room (lockers) ────┤ the van (the magpies)┤   (east of the dock's shutter: the back lane, the way out)
//  (van)└──────── the ticket desk (pay here; the street door) ────┘
//
// How it opens (Yozi 2026-12-12: "the moment it starts, tell them to go
// outside; at the yellow point the van picks the two up, they change in the
// van, and it lets the tiger off where the Moon of Seoul is"): everyone is
// set down at the ticket desk and goes out by the street door; out there
// (game/escape-jewel-street.js) the van pulls up at a yellow mark. Inside it
// (the van room: its own place, no door joins it to the gallery) one takes
// the mask; the van lets the tiger off in the alley by the staff room's side
// door, where it then waits; the magpies stay. Which floor I
// am on is my own (the lift), so the two floors' walls are each on only
// while I stand on that floor. Doors, the torch, the beams, the rope, the
// case and the shutter move with the game's state (escape.set).
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { createCharacter } from './character.js';
import { GRID, TOP } from './escape-jewel-rules.js';

export const ROOM_ESCAPE_JEWEL = { w: 30, d: 40, h: 7 };

const H1 = 3.4, H2 = 7, UP = 3.5, FRONT = 20, Z0 = 15, DOOR_W = 1.6, DOOR_H = 2.3;
// Rooms: [x1, x2, z1, z2] (z1 north), and the floor each is on.
export const ZONES = {
  front: [-10, 10, Z0, FRONT], alley: [-14.5, -10, 3, Z0], locker: [-10, 3.5, 9, Z0], van: [3.5, 10, 9, Z0], corridor: [-10, 10, 3, 9],
  security: [-10, -3.5, -2, 3], liftlobby: [-3.5, 3.5, -2, 3], dock: [3.5, 10, -2, 3], lane: [10, 14.5, -9, 3], hall: [-7, 7, -14, -2], curator: [-13, -7, -11, -5],
};
// The open middle of the hall: GRID x GRID cells under the ceiling rail (cell 0,0 north-west).
const VOID = [-4.6, 4.6, -11.6, -4.4], CW = (VOID[1] - VOID[0]) / GRID, CD = (VOID[3] - VOID[2]) / GRID;
export const cellAt = (cx, cz) => ({ x: VOID[0] + CW * (cx + 0.5), z: VOID[2] + CD * (cz + 0.5) });
// The corridor's pillars (x; at z 6.6): south of one, the torch does not reach.
export const PILLARS = [-5.6, -2.6, 0.4, 5.2];
export const inShade = (x, z) => z > 7.0 && PILLARS.some((px) => Math.abs(x - px) < 0.65);
export const hangY = (h) => 1.8 + h * 0.45; // (the feet of someone on the rope, h cells up)
const beamY = (h) => (h >= TOP ? UP + 1.0 : hangY(h) + 0.75);

export const JEWEL_LAYOUT = {
  zones: ZONES, walls: [Z0], void: VOID, up: UP,
  desk: { x: 5.2, z: 17.6 }, out: { x: -1.5, z: 17.4 }, in: { x: -1.5, z: 17.4 }, // (in: by the street door, clear of every block)
  getaway: { x: 11.3, z: 0.2 }, vanOut: { x: -11.4, z: 11.6 }, vanIn: { x: 4.9, z: 12 }, alleyAt: { x: -11.0, z: 13.3 }, // (by the van waiting in the alley; where I stand inside it; where it lets me off)
  doors: { entry: { x: 0, z: Z0 }, alley: { x: -10, z: 14.1 }, van: { x: 3.5, z: 12 }, staff: { x: 1.4, z: 9 }, security: { x: -7, z: 3 }, lobby: { x: 0.8, z: 3 }, hall: { x: 2.2, z: -2 }, dock: { x: 6.8, z: 3 }, cur: { x: -7, z: -8 } },
  lift: [{ x: -1.8, z: -1.2 }, { x: -1.8, z: -3.1 }], // (where I stand at the lift on each floor)
  start: { x: 0.5, z: 8.2 }, // (the corridor end the torch sends me back to)
  props: [
    // the ticket desk (before the game)
    { id: 'front-poster', x: -6, z: 19.85 }, { id: 'board', x: -9.75, z: 17.6 },
    // the van (the magpies)
    { id: 'mask', x: 4.2, z: 14.2 }, { id: 'terminal', x: 6.7, z: 9.5 }, { id: 'book', x: 4.6, z: 9.6 }, { id: 'monitors', x: 9.6, z: 10.6 },
    { id: 'plan', x: 9.75, z: 13.2 }, { id: 'winch', x: 8.4, z: 14.5 }, { id: 'scope', x: 6.2, z: 14.5 }, { id: 'coffee', x: 8.9, z: 9.5 },
    // the staff room
    { id: 'roster', x: -6.2, z: 9.2 }, { id: 'locker', x: -9.5, z: 10.3 }, { id: 'cart', x: -2.4, z: 11.2 }, { id: 'bench', x: -4.6, z: 13.6 },
    // the corridor
    { id: 'pillar', x: -5.6, z: 6.6 }, { id: 'bust', x: 9.3, z: 6 },
    // the security office
    { id: 'rack', x: -9.4, z: 0.4 }, { id: 'wirebox', x: -6.4, z: -1.7 }, { id: 'guarddesk', x: -5.2, z: 1.6 },
    // the lift lobby, the hall below
    { id: 'lift', x: -1.8, z: -1.7 }, { id: 'barrier', x: 0, z: -4.3 }, { id: 'armor', x: 6.2, z: -12.9 },
    // the loading dock
    { id: 'shutter', x: 9.6, z: 0.5 },
    // upstairs: the balcony
    { id: 'rail', x: -2.6, z: -4.7, up: true }, { id: 'hook', x: 0, z: -4.7, up: true }, { id: 'breakers', x: 2.6, z: -13.7, up: true }, { id: 'closet', x: 6.7, z: -8, up: true },
    { id: 'curdoor', x: -6.7, z: -9.4, up: true }, { id: 'lift2', x: -1.8, z: -2.3, up: true }, { id: 'telescope', x: -6.2, z: -13.2, up: true },
    // upstairs: the curator's room
    { id: 'poster', x: -12.85, z: -8, up: true }, { id: 'scale', x: -10, z: -5.7, up: true }, { id: 'gemdesk', x: -10, z: -10.3, up: true },
  ],
};

const C = {
  white: '#f1efe9', white2: '#e4e0d8', marble: '#d9d4cc', marble2: '#b9b2a6', navy: '#1c2540', navy2: '#141a2e', ceil: '#23232a', wood: '#7a5636', woodDark: '#4a3320',
  iron: '#3a3d42', steel: '#9aa3ad', brass: '#c9a24a', gold: '#d8b25a', black: '#1b1b1f', paper: '#efe7d2', red: '#c0392b', green: '#3f8f5a', blue: '#2f5d8a',
  concrete: '#8b8d90', concrete2: '#74777b', van: '#2b2f36', van2: '#1f2228', screen: '#0c1a12', lampOff: '#7a2e2e', lampOn: '#3fd07a', locker: '#5c7f8f', carpet: '#5a2a30', glass: '#cfe6ee',
};
const zoneColor = { alley: ['#2a2b2f', '#3a3230'], lane: ['#2a2b2f', '#3a3230'], front: ['#33363f', '#262830'], locker: ['#a9a59c', C.white2], van: ['#30343b', C.van], corridor: [C.marble2, C.white], security: ['#6c7078', '#8f949c'], liftlobby: [C.marble, C.white], dock: [C.concrete, C.concrete2], hall: [C.marble, C.navy], curator: [C.wood, C.white2] };

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// The scroll left in the case: a magpie on a pine and a tiger under it (호작도), drawn with a brush.
export function drawScroll(g, w, h) {
  g.fillStyle = '#efe4c6'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#7a1f1f'; g.fillRect(0, 0, w, h * 0.05); g.fillRect(0, h * 0.95, w, h * 0.05);
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.strokeStyle = '#4a3320'; g.lineWidth = w * 0.045; // the pine
  g.beginPath(); g.moveTo(w * 0.86, h * 0.92); g.bezierCurveTo(w * 0.7, h * 0.6, w * 0.92, h * 0.4, w * 0.6, h * 0.16); g.stroke();
  g.lineWidth = w * 0.02; g.beginPath(); g.moveTo(w * 0.78, h * 0.34); g.lineTo(w * 0.34, h * 0.24); g.stroke();
  g.fillStyle = '#2f5d3a'; for (const [x, y] of [[0.6, 0.13], [0.42, 0.2], [0.3, 0.22], [0.74, 0.1], [0.5, 0.1]]) { g.beginPath(); g.ellipse(w * x, h * y, w * 0.13, h * 0.035, 0, 0, 7); g.fill(); }
  g.fillStyle = '#1b1b1f'; g.beginPath(); g.ellipse(w * 0.4, h * 0.2, w * 0.07, h * 0.03, -0.3, 0, 7); g.fill(); // the magpie
  g.fillStyle = '#f4f2ee'; g.beginPath(); g.ellipse(w * 0.41, h * 0.212, w * 0.035, h * 0.014, -0.3, 0, 7); g.fill();
  g.strokeStyle = '#1b1b1f'; g.lineWidth = w * 0.018; g.beginPath(); g.moveTo(w * 0.34, h * 0.2); g.lineTo(w * 0.2, h * 0.27); g.stroke();
  g.fillStyle = '#e0962f'; g.beginPath(); g.ellipse(w * 0.42, h * 0.66, w * 0.26, h * 0.17, 0, 0, 7); g.fill(); // the tiger
  g.beginPath(); g.arc(w * 0.36, h * 0.47, w * 0.17, 0, 7); g.fill();
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(w * (0.36 + sx * 0.13), h * 0.405, w * 0.05, 0, 7); g.fill(); }
  g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(w * 0.36, h * 0.5, w * 0.1, h * 0.04, 0, 0, 7); g.fill();
  g.fillStyle = '#1b1b1f';
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(w * (0.36 + sx * 0.065), h * 0.455, w * 0.022, 0, 7); g.fill(); }
  g.beginPath(); g.arc(w * 0.36, h * 0.49, w * 0.016, 0, 7); g.fill();
  g.strokeStyle = '#1b1b1f'; g.lineWidth = w * 0.02;
  for (const [x, y, r] of [[0.3, 0.6, 0.5], [0.44, 0.6, -0.5], [0.56, 0.64, 0.3], [0.3, 0.7, 0.4], [0.5, 0.74, -0.3]]) { g.beginPath(); g.moveTo(w * x, h * y); g.lineTo(w * (x + 0.05 * Math.cos(r)), h * (y + 0.07)); g.stroke(); }
  g.beginPath(); g.moveTo(w * 0.66, h * 0.7); g.bezierCurveTo(w * 0.82, h * 0.7, w * 0.8, h * 0.55, w * 0.7, h * 0.52); g.stroke();
}

export function buildEscapeJewel(store, ROOM, EXIT) {
  const L = JEWEL_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#111218');
  scene.add(new THREE.HemisphereLight(0xffffff, 0x50505c, 1.25), new THREE.AmbientLight(0xeef2ff, 0.42));
  for (const [x, y, z, power, color] of [[0, 3, 17.5, 10, 0xfff0d8], [-4, 3, 12, 10, 0xfff6e8], [-11.4, 2.8, 12.4, 7, 0xffd9a0], [6.7, 2.6, 12, 8, 0x9fd8ff], [0, 3, 6, 9, 0xdfe6ff], [-6.7, 3, 0.5, 8, 0xe8f0ff], [0, 3, 0.5, 8, 0xfff6e8], [6.7, 3, 0.5, 8, 0xfff0d8], [0, 6.4, -8, 30, 0xfff6e8], [-10, 6.4, -8, 12, 0xffe8c8]]) {
    const lamp = new THREE.PointLight(color, power, 16);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  // What the game shows (escape.set): `level` and `hang` are this player's own.
  const state = { open: {}, tiger: false, level: 1, hang: null, guard: null, dark: false, beams: [], cells: null, smoke: false, lift: 0, cut: false, gem: true, pouch: false, scroll: false, shutter: false, switches: [], calm: null, lured: null, vanCome: false, vanGo: false };
  const colliders = [];
  let shutterA = 0;
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const on1 = () => state.level !== 1, on2 = () => state.level !== 2 || !!state.hang; // (a floor's walls are off while I am not on it)
  const b = new Batch();
  const up = (name) => name === 'curator';

  // Floors, ceilings, a lid over every room but mine.
  const lids = {};
  for (const [name, [x1, x2, z1, z2]] of Object.entries(ZONES)) {
    const [floor] = zoneColor[name], y0 = up(name) ? UP : 0, top = name === 'hall' || up(name) ? H2 : H1;
    b.add(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), floor, (x1 + x2) / 2, y0, (z1 + z2) / 2);
    b.add(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(Math.PI / 2), name === 'alley' || name === 'lane' ? '#0b1020' : C.ceil, (x1 + x2) / 2, top, (z1 + z2) / 2);
    const lid = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#111218' }));
    lid.position.set((x1 + x2) / 2, top + 0.02, (z1 + z2) / 2);
    scene.add(lid);
    lids[name] = lid;
  }
  // Walls: thin boxes from y0 up to y1, a gap for each door. along 'x': the wall runs east-west at z = at.
  const wall = (along, at, from, to, gaps, color, color2 = color, { y0 = 0, y1 = H1, off } = {}) => {
    const cuts = [from, ...gaps.flatMap((g) => [g - DOOR_W / 2, g + DOOR_W / 2]), to], h = y1 - y0, y = (y0 + y1) / 2;
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], c = cuts[i + 1], len = c - a, mid = (a + c) / 2;
      if (len <= 0.01) continue;
      if (along === 'x') { b.box(len, h, 0.06, mid, y, at - 0.03, color2); b.box(len, h, 0.06, mid, y, at + 0.03, color); block(mid, at, len, 0.3, off); }
      else { b.box(0.06, h, len, at - 0.03, y, mid, color); b.box(0.06, h, len, at + 0.03, y, mid, color2); block(at, mid, 0.3, len, off); }
    }
    for (const g of gaps) {
      if (along === 'x') b.box(DOOR_W, h - DOOR_H, 0.14, g, y0 + (h + DOOR_H) / 2, at, color);
      else b.box(0.14, h - DOOR_H, DOOR_W, at, y0 + (h + DOOR_H) / 2, g, color);
    }
  };
  const D = L.doors;
  wall('x', FRONT, -10, 10, [EXIT.x], '#262830');
  wall('x', Z0, -10, 10, [D.entry.x], C.white2, '#262830');
  for (const sx of [-1, 1]) { wall('z', sx * 10, Z0, FRONT, [], '#262830'); wall('z', sx * 10, 3, Z0, sx < 0 ? [D.alley.z] : [], sx < 0 ? C.white2 : C.van, sx < 0 ? '#3a3230' : C.van); }
  wall('z', -14.5, 3, Z0, [], '#3a3230'); wall('x', 3, -14.5, -10, [], '#3a3230'); wall('x', Z0, -14.5, -10, [], '#3a3230'); // the alley: brick on three sides
  wall('z', 3.5, 9, Z0, [], C.white2, C.van); // (no way through: the van is out in the alley)
  wall('x', 9, -10, 3.5, [D.staff.x], C.white2, C.white);
  wall('x', 9, 3.5, 10, [], C.van, C.white);
  wall('x', 3, -10, 10, [D.security.x, D.lobby.x, D.dock.x], C.white, C.white2);
  wall('z', -10, -2, 3, [], '#8f949c'); wall('z', 10, -2, -1.5, [], C.concrete2, '#3a3230'); wall('z', 10, 1.9, 3, [], C.concrete2, '#3a3230'); // (the shutter's opening between them)
  wall('z', 14.5, -9, 3, [], '#3a3230'); wall('x', 3, 10, 14.5, [], '#3a3230'); wall('x', -9, 10, 14.5, [], '#0b1020'); wall('z', 10, -9, -2, [], '#3a3230'); // the back lane: brick, and the dark it runs off into
  wall('z', -3.5, -2, 3, [], '#8f949c', C.white); wall('z', 3.5, -2, 3, [], C.white, C.concrete2);
  wall('x', -2, -10, -7, [], '#8f949c'); wall('x', -2, 7, 10, [], C.concrete2);
  // The hall: two floors high. Downstairs its south wall has the door from the lift lobby.
  wall('x', -2, -7, 7, [D.hall.x], C.white, C.navy, { off: on1 });
  wall('x', -2, -7, 7, [], C.navy, C.navy, { y0: H1, y1: H2, off: () => state.level !== 2 });
  wall('x', -14, -7, 7, [], C.navy, C.navy, { y1: H2 });
  wall('z', 7, -14, -2, [], C.navy, C.navy, { y1: H2 });
  wall('z', -7, -14, -2, [], C.navy, C.navy, { off: on1 });
  wall('z', -7, -14, -2, [D.cur.z], C.white2, C.navy, { y0: UP, y1: H2, off: () => state.level !== 2 });
  // The curator's room, upstairs to the west.
  wall('x', -11, -13, -7, [], C.white2, C.white2, { y0: UP, y1: H2 }); wall('x', -5, -13, -7, [], C.white2, C.white2, { y0: UP, y1: H2 });
  wall('z', -13, -11, -5, [], C.white2, C.white2, { y0: UP, y1: H2 });
  b.add(new THREE.PlaneGeometry(1.6, 2.4), '#d9e8ef', EXIT.x, 1.2, FRONT - 0.07, { ry: Math.PI });

  // Doors: a leaf on a hinge, a lamp over it, shut while its name is not open (state.open).
  const lampOff = new THREE.MeshBasicMaterial({ color: C.lampOff }), lampOn = new THREE.MeshBasicMaterial({ color: C.lampOn });
  const doorMat = new THREE.MeshLambertMaterial({ color: '#2e3640' });
  const doors = Object.entries(D).map(([name, d]) => {
    const along = name === 'van' || name === 'cur' || name === 'alley', y0 = name === 'cur' ? UP : 0;
    const hinge = new THREE.Group();
    hinge.position.set(along ? d.x : d.x - DOOR_W / 2, y0, along ? d.z + (name === 'cur' ? DOOR_W / 2 : -DOOR_W / 2) : d.z);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(along ? 0.07 : DOOR_W, DOOR_H, along ? DOOR_W : 0.07), doorMat);
    leaf.position.set(along ? 0 : DOOR_W / 2, DOOR_H / 2, along ? DOOR_W / 2 : 0);
    hinge.add(leaf);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), lampOff);
    lamp.position.set(d.x, y0 + DOOR_H + 0.25, d.z);
    if (name === 'van') { hinge.position.x += 0.1; lamp.visible = false; scene.add(hinge); return { name, hinge, lamp, along, a: 0 }; } // (the van's own sliding door, on a solid wall)
    scene.add(hinge, lamp);
    const shut = () => !!state.open[name] || (name === 'cur' ? state.level !== 2 : state.level !== 1);
    block(d.x, d.z, along ? 0.3 : DOOR_W, along ? DOOR_W : 0.3, shut);
    return { name, hinge, lamp, along, a: 0 };
  });

  // --- The ticket desk --------------------------------------------------------
  b.box(0.7, COUNTER_H - 0.05, 3.2, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.navy);
  b.box(0.86, 0.05, 3.4, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.gold);
  block(L.desk.x - 0.9, L.desk.z, 0.9, 3.4);
  b.box(2.4, 0.42, 0.5, -6.5, 0.21, 16.0, C.navy); block(-6.5, 16.0, 2.5, 0.6);
  b.box(1.2, 1.6, 0.02, -6, 1.7, FRONT - 0.06, C.navy2);
  b.add(new THREE.OctahedronGeometry(0.3), '#bfe9ff', -6, 1.8, FRONT - 0.09, { basic: true, sy: 1.3 });
  b.box(0.04, 1.3, 2.0, -9.97, 1.65, 17.6, C.black);
  for (let i = 0; i < 4; i++) b.box(0.045, 0.1, 1.6, -9.965, 2.05 - i * 0.26, 17.6, i ? C.white : C.gold);
  for (const x of [-3, 3]) { b.add(new THREE.CylinderGeometry(0.05, 0.08, 1, 10), C.brass, x, 0.5, 15.9); b.box(0.5, 0.02, 0.02, x, 0.92, 15.9, C.carpet); }
  b.box(2, 0.01, 4.4, 0, 0.006, 17.6, C.carpet);

  // --- The van: a desk along three walls, screens, the tiger's mask ------------
  b.box(5.4, 0.74, 0.8, 6.9, 0.37, 9.55, C.van2); block(6.9, 9.5, 5.6, 1);
  b.box(0.7, 0.74, 3.2, 9.6, 0.37, 11.9, C.van2); block(9.6, 11.9, 0.8, 3.4);
  b.box(4.6, 0.74, 0.7, 7.3, 0.37, 14.6, C.van2); block(7.3, 14.6, 4.8, 0.8);
  b.box(1.5, 0.95, 0.06, 6.7, 1.42, 9.2, C.black); b.box(1.38, 0.82, 0.02, 6.7, 1.42, 9.24, C.screen, { basic: true }); // the terminal
  for (let i = 0; i < 5; i++) b.box(0.3 + (i % 3) * 0.25, 0.03, 0.01, 6.25 + (i % 2) * 0.1, 1.72 - i * 0.13, 9.26, '#3fd07a', { basic: true });
  b.box(0.9, 0.03, 0.3, 6.7, 0.76, 9.7, C.iron);
  b.box(0.5, 0.06, 0.38, 4.6, 0.78, 9.6, '#7a1f1f'); b.box(0.46, 0.02, 0.34, 4.6, 0.82, 9.6, C.paper); // the code book
  for (const [dz, dy] of [[-0.75, 0], [0.75, 0], [-0.75, 0.62], [0.75, 0.62]]) { b.box(0.05, 0.56, 1.3, 9.9, 1.25 + dy, 10.6 + dz * 0.9, C.black); b.box(0.02, 0.48, 1.2, 9.86, 1.25 + dy, 10.6 + dz * 0.9, '#1f2d3a', { basic: true }); }
  b.box(0.03, 1.3, 1.9, 9.95, 1.6, 13.2, C.paper, { basic: true }); // the floor plan on the wall
  for (const [dy, dz, sy, sz] of [[0.3, 0, 0.5, 1.2], [-0.25, -0.5, 0.3, 0.5], [-0.25, 0.3, 0.3, 0.8]]) b.box(0.035, sy, sz, 9.94, 1.6 + dy, 13.2 + dz, '#9db4c8', { basic: true });
  b.box(0.5, 0.16, 0.36, 8.4, 0.82, 14.5, C.iron); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), C.red, 8.4, 0.98, 14.5); b.add(new THREE.SphereGeometry(0.06, 10, 8), C.red, 8.4, 1.1, 14.5); // the winch box and its stick
  b.box(0.6, 0.42, 0.3, 6.2, 0.95, 14.6, C.iron); b.box(0.42, 0.26, 0.02, 6.2, 0.98, 14.44, '#0f2a1a', { basic: true }); // the scope
  for (const dx of [-0.12, 0.12]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 12), C.steel, 6.2 + dx, 0.8, 14.42, { rx: Math.PI / 2 });
  b.add(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 10), C.white, 8.9, 0.81, 9.5); // coffee
  for (const z of [11, 13]) { b.box(0.5, 0.5, 0.5, 6.6, 0.25, z, C.iron); b.box(0.5, 0.5, 0.08, 6.6, 0.75, z + 0.22, C.iron); block(6.6, z, 0.5, 0.5); } // two seats
  b.box(0.3, 0.42, 0.08, 4.2, 1.55, 14.92, '#e0962f'); // the mask, on a hook by the door
  const maskTex = canvasTex(128, 128, (g) => { g.fillStyle = '#e0962f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#1b1b1f'; for (const x of [34, 94]) { g.beginPath(); g.arc(x, 56, 11, 0, 7); g.fill(); } g.lineWidth = 7; g.strokeStyle = '#1b1b1f'; for (const x of [20, 64, 108]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, 28); g.stroke(); } g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(64, 92, 30, 16, 0, 0, 7); g.fill(); g.fillStyle = '#1b1b1f'; g.beginPath(); g.arc(64, 84, 6, 0, 7); g.fill(); });
  const mask = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshBasicMaterial({ map: maskTex }));
  mask.position.set(4.2, 1.55, 14.87); mask.rotation.y = Math.PI;
  scene.add(mask);
  block(4.2, 14.8, 0.5, 0.3);

  // --- The alley: the lane the van comes down, the yellow mark where it stops -----
  const VAN_X = -13.1, VAN_Z = 11.6, VAN_FAR = 5.3, LANE_X = 13.3;
  const makeVan = () => {
    const car = new THREE.Group(), v = new Batch();
    v.box(1.9, 1.5, 4.4, 0, 1.05, 0, C.van); v.box(1.86, 0.5, 2.6, 0, 2.0, -0.5, C.van2); // body, roof (it drives south: its nose is +z)
    v.box(1.7, 0.5, 0.04, 0, 1.75, 2.21, '#1f2d3a', { basic: true }); v.box(0.04, 0.42, 1.0, 0.96, 1.6, 1.4, '#1f2d3a', { basic: true }); // windscreen, the driver's window
    v.box(0.05, 1.3, 1.2, 0.99, 1.0, -0.2, C.van2); v.box(0.02, 1.2, 0.5, 0.97, 1.0, -1.05, '#9fd8ff', { basic: true }); // the side door, slid open on a strip of screen light
    for (const dx of [-0.6, 0.6]) { v.box(0.3, 0.16, 0.04, dx, 0.75, 2.22, '#ffe9a8', { basic: true }); v.box(0.3, 0.14, 0.04, dx, 0.8, -2.22, '#c0392b', { basic: true }); }
    for (const dz of [-1.4, 1.4]) for (const dx of [-0.9, 0.9]) v.add(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14), C.black, dx, 0.34, dz, { rz: Math.PI / 2 });
    v.add(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), C.black, -0.5, 2.7, -1.2); // the aerial
    v.flush(car);
    return car;
  };
  const vanCar = makeVan(), laneVan = makeVan();
  {
    vanCar.position.set(VAN_X, 0, VAN_FAR);
    vanCar.visible = false;
    scene.add(vanCar);
    // The same van, round the back for the way out: nose north, its side door to the shutter.
    laneVan.rotation.y = Math.PI; laneVan.position.set(LANE_X, 0, 0.2);
    scene.add(laneVan);
    block(LANE_X, -3, 2.1, 12); // (its lane)
    b.box(2.3, 0.006, 12, LANE_X, 0.004, -3, '#1c1d20'); for (let i = 0; i < 5; i++) b.box(0.12, 0.007, 1.0, 12.1, 0.006, -8 + i * 2.3, '#c9c4b4');
    b.add(new THREE.CylinderGeometry(0.05, 0.07, 3.0, 8), C.iron, 10.4, 1.5, 2.6); b.box(0.5, 0.1, 0.2, 10.6, 3.0, 2.6, C.iron); b.box(0.36, 0.03, 0.14, 10.62, 2.94, 2.6, '#ffd9a0', { basic: true });
    block(VAN_X, 8.6, 2.1, 11); // (the whole lane: nobody stands where the van comes)
    b.box(2.3, 0.006, 11.6, VAN_X, 0.004, 8.9, '#1c1d20'); for (let i = 0; i < 5; i++) b.box(0.12, 0.007, 1.0, -11.95, 0.006, 4.4 + i * 2.3, '#c9c4b4'); // the lane, its dashes
    b.add(new THREE.CylinderGeometry(0.05, 0.07, 3.0, 8), C.iron, -10.4, 1.5, 9.5); b.box(0.5, 0.1, 0.2, -10.6, 3.0, 9.5, C.iron); b.box(0.36, 0.03, 0.14, -10.62, 2.94, 9.5, '#ffd9a0', { basic: true }); // a street lamp
    for (const [x, z] of [[-10.6, 4.0], [-10.5, 4.7]]) b.box(0.5, 0.42, 0.5, x, 0.21, z, '#5a4a36'); block(-10.55, 4.35, 0.6, 1.3); // crates at the far end
    for (const x of [-10.08, -9.92]) b.box(0.04, 0.22, 0.5, x, 2.55, D.alley.z, '#2f8f4e', { basic: true }); // the green EXIT sign over the side door, both sides
  }
  // --- The staff room -----------------------------------------------------------
  for (let i = 0; i < 6; i++) { b.box(0.5, 1.9, 0.62, -9.68, 0.95, 9.5 + i * 0.66, i === 1 ? '#6b93a5' : C.locker); b.box(0.02, 0.1, 0.3, -9.42, 1.5, 9.5 + i * 0.66, C.black); }
  block(-9.68, 11.15, 0.6, 4.1);
  b.box(0.16, 0.16, 0.05, -9.4, 1.05, 10.16, C.brass); // the dial on the one locker that matters
  b.box(2.0, 1.2, 0.04, -6.2, 1.6, 9.06, C.woodDark); b.box(1.8, 1.0, 0.02, -6.2, 1.6, 9.09, C.paper, { basic: true }); // the roster board
  for (let i = 0; i < 4; i++) b.box(1.5, 0.03, 0.01, -6.2, 1.9 - i * 0.2, 9.11, '#8a7a5a', { basic: true });
  b.box(0.7, 0.85, 1.0, -2.4, 0.5, 11.2, '#d6c23a'); b.box(0.5, 0.3, 0.5, -2.4, 1.05, 11.0, '#3f6fa8'); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.26, 8), C.steel, -2.25, 1.05, 11.5); block(-2.4, 11.2, 0.8, 1.1); // the cleaner's cart
  b.box(2.2, 0.42, 0.45, -4.6, 0.21, 13.6, C.wood); block(-4.6, 13.6, 2.3, 0.55);
  b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), C.wood, -6.9, 0.75, 14.8, { rz: 0.12 }); b.add(new THREE.CylinderGeometry(0.16, 0.14, 0.26, 12), '#3f6fa8', -6.6, 0.13, 14.6);
  b.box(0.7, 0.8, 0.5, 2.7, 0.4, 14.5, C.white2); b.add(new THREE.CylinderGeometry(0.09, 0.1, 0.22, 10), C.steel, 2.7, 0.91, 14.5); block(2.7, 14.5, 0.8, 0.6);
  for (let i = 0; i < 3; i++) b.box(0.4, 0.8, 0.12, -8.8 + i * 0.55, 1.5, 14.86, ['#3b4a5a', '#5a2a30', '#2f5d3a'][i]);

  // --- The corridor: pillars to hide behind, things along the walls ---------------
  for (const x of PILLARS) { b.box(0.9, H1, 0.9, x, H1 / 2, 6.6, C.white2); block(x, 6.6, 1, 1); b.box(1.3, 0.008, 1.9, x, 0.008, 7.95, '#4a4742'); b.box(1.3, 0.009, 0.05, x, 0.009, 8.88, '#2c2a27'); for (const sx of [-1, 1]) b.box(0.05, 0.009, 1.9, x + sx * 0.65, 0.009, 7.95, '#2c2a27'); } // (each throws a shadow to the south: a place to wait)
  b.box(1.4, 0.01, 19, 0, 0.006, 6, C.carpet, { ry: Math.PI / 2 });
  b.box(0.5, 1.0, 0.5, 9.3, 0.5, 6, C.marble2); b.add(new THREE.SphereGeometry(0.22, 12, 10), C.marble, 9.3, 1.3, 6); block(9.3, 6, 0.6, 0.6);
  b.box(0.04, 2.2, 1.2, -9.96, 1.7, 6, C.navy); b.add(new THREE.OctahedronGeometry(0.22), '#bfe9ff', -9.92, 1.9, 6, { basic: true, sy: 1.3 });
  for (const z of [3.4, 8.6]) for (let x = -8; x <= 8; x += 4) b.box(0.3, 0.08, 0.05, x, 0.3, z > 5 ? 8.94 : 3.06, '#fff3d6', { basic: true });

  // --- The security office ----------------------------------------------------------
  b.box(0.7, 2.0, 1.6, -9.5, 1.0, 0.4, C.iron); block(-9.5, 0.4, 0.8, 1.7);
  for (let i = 0; i < 5; i++) { b.box(0.02, 0.22, 1.4, -9.14, 0.4 + i * 0.36, 0.4, C.black); for (let j = 0; j < 4; j++) b.box(0.03, 0.04, 0.04, -9.12, 0.4 + i * 0.36, -0.1 + j * 0.3, (i + j) % 3 ? '#3fd07a' : '#ffd43b', { basic: true }); }
  b.box(0.9, 1.1, 0.26, -6.4, 1.3, -1.85, C.steel); b.box(0.5, 0.06, 0.02, -6.4, 1.6, -1.71, C.black); block(-6.4, -1.8, 1, 0.4); // the wiring box
  b.box(2.2, 0.74, 0.9, -5.2, 0.37, 1.6, C.woodDark); block(-5.2, 1.6, 2.3, 1);
  for (const dx of [-0.6, 0.1, 0.8]) { b.box(0.6, 0.42, 0.05, -5.2 + dx, 1.05, 1.9, C.black); b.box(0.52, 0.34, 0.02, -5.2 + dx, 1.05, 1.87, '#1f2d3a', { basic: true }); }
  b.box(0.04, 0.6, 0.8, -9.96, 1.5, 2.3, C.woodDark); for (let i = 0; i < 6; i++) b.box(0.03, 0.12, 0.04, -9.93, 1.6 - Math.floor(i / 3) * 0.25, 2.05 + (i % 3) * 0.25, C.brass);

  // --- The lift lobby and the lift ----------------------------------------------------
  b.box(1.9, 2.5, 0.12, -1.8, 1.25, -1.96, C.steel); b.box(0.9, 2.3, 0.04, -2.26, 1.15, -1.88, '#b8c0c8'); b.box(0.9, 2.3, 0.04, -1.34, 1.15, -1.88, '#aeb6be');
  b.box(0.14, 0.24, 0.04, -0.62, 1.2, -1.9, C.black); // the pad by its door
  b.box(1.9, 2.5, 0.12, -1.8, UP + 1.25, -2.06, C.steel); b.box(0.9, 2.3, 0.04, -2.26, UP + 1.15, -2.14, '#b8c0c8'); b.box(0.9, 2.3, 0.04, -1.34, UP + 1.15, -2.14, '#aeb6be');
  const liftLamp = [0, UP].map((y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.03), lampOff); m.position.set(-1.8, y + 2.62, y ? -2.16 : -1.86); scene.add(m); return m; });
  b.box(0.06, 1.2, 0.7, 3.44, 1.6, 0.4, C.navy); b.box(0.02, 0.2, 0.5, 3.4, 1.9, 0.4, C.gold, { basic: true });

  // --- The hall: the floor, the case, the rope barrier downstairs ------------------------
  for (let i = 0; i <= 4; i++) { b.box(VOID[1] - VOID[0], 0.008, 0.05, 0, 0.005, VOID[2] + i * (VOID[3] - VOID[2]) / 4, C.marble2); b.box(0.05, 0.008, VOID[3] - VOID[2], VOID[0] + i * (VOID[1] - VOID[0]) / 4, 0.005, (VOID[2] + VOID[3]) / 2, C.marble2); }
  const mid = cellAt(2, 2);
  b.box(1.0, 1.0, 1.0, mid.x, 0.5, mid.z, C.navy2); b.box(1.1, 0.06, 1.1, mid.x, 1.03, mid.z, C.gold); b.box(0.5, 0.08, 0.5, mid.x, 1.1, mid.z, '#5a2a30');
  block(mid.x, mid.z, 1.2, 1.2, on1);
  const glassMat = new THREE.MeshLambertMaterial({ color: C.glass, transparent: true, opacity: 0.28, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), glassMat);
  glass.position.set(mid.x, 1.41, mid.z);
  const hole = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  hole.position.set(mid.x, 1.77, mid.z);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshBasicMaterial({ color: '#bfe9ff' }));
  gem.scale.y = 1.3; gem.position.set(mid.x, 1.33, mid.z);
  const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshLambertMaterial({ color: '#6b5a3a' }));
  pouch.scale.y = 0.75; pouch.position.set(mid.x, 1.22, mid.z);
  const scroll = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.5), new THREE.MeshBasicMaterial({ map: canvasTex(192, 320, drawScroll), side: THREE.DoubleSide }));
  scroll.position.set(mid.x, 1.42, mid.z - 0.3);
  const caseLamp = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.03, 1.12), lampOff);
  caseLamp.position.set(mid.x, 1.075, mid.z);
  scene.add(glass, hole, gem, pouch, scroll, caseLamp);
  // Downstairs the case is fenced off: posts, a rope, a floor that would shout.
  const fence = [-3, 3, -11, -5];
  for (const [x, z] of [[fence[0], fence[2]], [fence[1], fence[2]], [fence[0], fence[3]], [fence[1], fence[3]], [0, fence[2]], [0, fence[3]], [fence[0], -8], [fence[1], -8]]) b.add(new THREE.CylinderGeometry(0.04, 0.07, 0.95, 10), C.brass, x, 0.475, z);
  b.box(6, 0.04, 0.04, 0, 0.86, fence[2], C.carpet); b.box(6, 0.04, 0.04, 0, 0.86, fence[3], C.carpet); b.box(0.04, 0.04, 6, fence[0], 0.86, -8, C.carpet); b.box(0.04, 0.04, 6, fence[1], 0.86, -8, C.carpet);
  block(0, fence[2], 6.2, 0.3, on1); block(0, fence[3], 6.2, 0.3, on1); block(fence[0], -8, 0.3, 6.2, on1); block(fence[1], -8, 0.3, 6.2, on1);
  b.add(new THREE.CylinderGeometry(0.3, 0.2, 1.1, 14), '#2f5d8a', -6.2, 0.55, -3); block(-6.2, -3, 0.7, 0.7, on1);
  b.box(0.6, 1.9, 0.5, 6.2, 0.95, -12.9, C.steel); b.add(new THREE.SphereGeometry(0.2, 10, 8), C.steel, 6.2, 2.05, -12.9); block(6.2, -12.9, 0.7, 0.6, on1);
  for (const x of [-5, 5]) b.box(0.06, 5.5, 1.6, x < 0 ? -6.93 : 6.93, 3.6, -8, C.navy2); // long banners
  for (const x of [-6.9, 6.9]) b.add(new THREE.OctahedronGeometry(0.4), '#bfe9ff', x * 0.995, 4.4, -8, { basic: true, sy: 1.3, sx: 0.2 });

  // --- Upstairs: the balcony ring, its rail, the ceiling rail -------------------------------
  const slab = (x1, x2, z1, z2) => { b.box(x2 - x1, 0.16, z2 - z1, (x1 + x2) / 2, UP - 0.08, (z1 + z2) / 2, C.marble); };
  slab(-7, 7, VOID[3], -2); slab(-7, 7, -14, VOID[2]); slab(-7, VOID[0], VOID[2], VOID[3]); slab(VOID[1], 7, VOID[2], VOID[3]);
  const railMat = C.brass;
  for (const [x, z, sx, sz] of [[0, VOID[3], VOID[1] - VOID[0], 0.06], [0, VOID[2], VOID[1] - VOID[0], 0.06], [VOID[0], (VOID[2] + VOID[3]) / 2, 0.06, VOID[3] - VOID[2]], [VOID[1], (VOID[2] + VOID[3]) / 2, 0.06, VOID[3] - VOID[2]]]) {
    b.box(sx, 0.06, sz, x, UP + 1.0, z, railMat);
    b.box(Math.max(sx, 0.02), 0.9, Math.max(sz, 0.02), x, UP + 0.5, z, '#dff1f7', { basic: false });
    block(x, z, Math.max(sx, 0.3), Math.max(sz, 0.3), on2);
  }
  b.box(0.14, 0.2, 0.14, 0, UP + 1.05, VOID[3], C.iron); // the hook on the rail
  b.add(new THREE.TorusGeometry(0.16, 0.035, 8, 18), C.iron, 0, UP + 1.3, VOID[3]); b.box(0.5, 0.05, 0.16, 0, UP + 1.04, VOID[3], C.gold); // (an anchor ring big enough to be seen as one)
  b.box(0.9, 0.012, 0.6, 0, UP + 0.006, VOID[3] + 0.82, C.gold); b.box(0.78, 0.014, 0.48, 0, UP + 0.007, VOID[3] + 0.82, C.navy);
  { // The look-out over the hall (Yozi 2026-12-13: "it is too hard to know the rail is where you look"): a viewer on a post, a brass plate to stand on.
    const vx = -2.6, vz = VOID[3] + 0.22;
    b.add(new THREE.CylinderGeometry(0.05, 0.09, 1.1, 10), C.brass, vx, UP + 0.55, vz);
    b.box(0.4, 0.2, 0.3, vx, UP + 1.22, vz, C.navy); b.box(0.42, 0.04, 0.32, vx, UP + 1.33, vz, C.gold);
    for (const dx of [-0.1, 0.1]) { b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 10).rotateX(Math.PI / 2), C.brass, vx + dx, UP + 1.22, vz + 0.2); b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 10).rotateX(Math.PI / 2), C.black, vx + dx, UP + 1.22, vz - 0.18); }
    b.box(0.9, 0.012, 0.6, vx, UP + 0.006, vz + 0.6, C.gold); b.box(0.78, 0.014, 0.48, vx, UP + 0.007, vz + 0.6, C.navy);
    for (const dx of [-0.14, 0.14]) b.box(0.12, 0.016, 0.26, vx + dx, UP + 0.008, vz + 0.6, C.gold, { basic: true });
  }
  b.box(0.12, 0.12, VOID[3] - VOID[2] + 1, 0, H2 - 0.3, (VOID[2] + VOID[3]) / 2, C.iron); b.box(VOID[1] - VOID[0], 0.12, 0.12, 0, H2 - 0.3, mid.z, C.iron); // the ceiling rails
  b.box(1.4, 1.5, 0.2, 2.6, UP + 1.3, -13.86, C.steel); for (let i = 0; i < 6; i++) b.box(0.12, 0.3, 0.04, 2.1 + i * 0.2, UP + 1.3, -13.74, C.black); // the breaker panel
  b.box(0.5, 2.2, 1.2, 6.72, UP + 1.1, -8, C.woodDark); b.box(0.02, 2.0, 0.5, 6.46, UP + 1.1, -8.3, C.wood); b.box(0.02, 2.0, 0.5, 6.46, UP + 1.1, -7.7, C.wood); // the gondola closet
  b.box(0.04, 0.3, 0.22, -6.94, UP + 1.25, -9.4, C.black); for (let i = 0; i < 4; i++) b.box(0.02, 0.05, 0.05, -6.91, UP + 1.3 - Math.floor(i / 2) * 0.1, -9.45 + (i % 2) * 0.1, C.gold, { basic: true }); // the keypad by the curator's door
  b.add(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), C.brass, -6.2, UP + 0.55, -13.2); b.add(new THREE.CylinderGeometry(0.07, 0.05, 0.6, 10), C.brass, -6.2, UP + 1.2, -13.2, { rx: 1.1 });
  // --- Upstairs: the curator's room ------------------------------------------------------------
  b.box(0.03, 1.5, 1.1, -12.96, UP + 1.6, -8, C.navy2); b.add(new THREE.OctahedronGeometry(0.2), '#bfe9ff', -12.92, UP + 1.8, -8, { basic: true, sy: 1.3, sx: 0.3 });
  b.box(1.3, 0.8, 0.7, -10, UP + 0.4, -5.6, C.woodDark); block(-10, -5.6, 1.4, 0.8, () => state.level !== 2);
  b.box(0.5, 0.04, 0.3, -10, UP + 0.84, -5.6, C.brass); b.box(0.03, 0.4, 0.03, -10, UP + 1.05, -5.6, C.brass); b.box(0.6, 0.02, 0.03, -10, UP + 1.24, -5.6, C.brass);
  for (const sx of [-1, 1]) b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.02, 14), C.brass, -10 + sx * 0.28, UP + 1.05, -5.6);
  b.box(1.8, 0.78, 0.8, -10, UP + 0.39, -10.4, C.wood); block(-10, -10.4, 1.9, 0.9, () => state.level !== 2);
  b.box(0.4, 0.02, 0.3, -10.3, UP + 0.8, -10.4, C.paper); b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 8), C.brass, -9.5, UP + 0.93, -10.4); b.add(new THREE.ConeGeometry(0.14, 0.16, 12), '#2f5d3a', -9.5, UP + 1.12, -10.4);
  b.box(0.5, 0.8, 0.4, -7.6, UP + 0.4, -5.5, C.woodDark); b.add(new THREE.TorusGeometry(0.07, 0.015, 6, 16), C.brass, -7.6, UP + 0.86, -5.5, { rx: Math.PI / 2 });
  b.box(3, 0.01, 2.2, -10, UP + 0.006, -8, C.carpet);
  // --- The loading dock -------------------------------------------------------------------------
  b.box(1.2, 0.14, 1.2, 5.2, 0.07, -1, C.wood); b.box(1.0, 0.7, 1.0, 5.2, 0.49, -1, '#b88a55'); block(5.2, -1, 1.3, 1.3);
  // the shutter's control box (four dark windows, a red lamp) and the hand crank under it, on the wall beside
  b.box(0.1, 0.5, 0.46, 9.9, 1.4, 2.32, C.steel); for (let k = 0; k < 4; k++) b.box(0.02, 0.1, 0.07, 9.845, 1.5, 2.17 + k * 0.1, C.black);
  b.box(0.02, 0.06, 0.06, 9.845, 1.3, 2.22, '#ff7b6b', { basic: true }); b.box(0.03, 0.05, 0.03, 9.84, 1.3, 2.42, C.brass);
  b.box(0.03, 0.3, 0.03, 9.93, 1.07, 2.32, C.iron); b.box(0.1, 0.3, 0.3, 9.9, 0.85, 2.32, C.iron);
  b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 14), C.steel, 9.84, 0.85, 2.32, { rz: Math.PI / 2 }); b.box(0.025, 0.26, 0.04, 9.81, 0.96, 2.32, C.steel);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), C.red, 9.76, 1.08, 2.32, { rz: Math.PI / 2 });
  for (const sz of [-1, 1]) b.box(0.16, 3.0, 0.12, 9.9, 1.5, 0.2 + sz * 1.76, C.iron); // its rails, the drum box over it
  b.box(0.34, 0.34, 3.6, 9.78, 3.17, 0.2, C.steel);
  // (its slats and the striped bottom bar are painted on: one mesh that goes up)
  const slats = canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#9aa3ad' : '#8a939d'; g.fillRect(0, (i * h) / 14, w, h / 14 + 1); g.fillStyle = '#c5ccd4'; g.fillRect(0, (i * h) / 14, w, 3); g.fillStyle = '#6f7882'; g.fillRect(0, ((i + 1) * h) / 14 - 2, w, 2); }
    g.fillStyle = '#1b1b1f'; g.fillRect(0, h - 14, w, 14); g.fillStyle = '#ffd43b'; for (let k = -1; k < 20; k++) { g.beginPath(); g.moveTo(k * 16, h); g.lineTo(k * 16 + 8, h); g.lineTo(k * 16 + 16, h - 14); g.lineTo(k * 16 + 8, h - 14); g.fill(); }
  });
  const shutter = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3, 3.4), new THREE.MeshLambertMaterial({ map: slats }));
  shutter.position.set(9.9, 1.5, 0.2);
  scene.add(shutter);
  block(9.95, 0.2, 0.3, 3.4, () => shutterA > 0.7); // (shut: no way through)
  b.box(0.16, H1 - 3, 3.4, 10, (H1 + 3) / 2, 0.2, C.concrete2);
  // The yellow mark out in the lane: where the van takes the tiger in.
  const wayOut = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.72, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f' }));
  wayOut.position.set(L.getaway.x, 0.02, L.getaway.z); wayOut.visible = false;
  scene.add(wayOut);
  // --- The parts a real one has (Yozi 2026-12-14: the detail rule). All in the same merged batch and the same colours: no more draws. ---
  { // the lockers: a kick, a top, seams, louvres, name cards, handles, padlocks; a box and a hard hat on top
    b.box(0.54, 0.1, 4.0, -9.67, 0.05, 11.15, C.iron); b.box(0.56, 0.05, 4.0, -9.68, 1.925, 11.15, C.iron);
    for (let i = 0; i < 6; i++) {
      const z = 9.5 + i * 0.66;
      b.box(0.012, 1.8, 0.02, -9.425, 1.0, z + 0.32, C.iron);
      for (let j = 0; j < 4; j++) { b.box(0.014, 0.022, 0.3, -9.424, 1.8 - j * 0.05, z, C.iron); b.box(0.014, 0.022, 0.3, -9.424, 0.38 - j * 0.05, z, C.iron); }
      b.box(0.014, 0.06, 0.2, -9.424, 1.36, z, C.white);
      b.box(0.04, 0.16, 0.04, -9.41, 1.0, z + 0.22, C.steel);
      if (i !== 1) b.box(0.03, 0.06, 0.06, -9.4, 0.87, z + 0.22, C.brass);
      for (const y of [0.4, 1.6]) b.box(0.02, 0.1, 0.02, -9.42, y, z - 0.3, C.steel);
    }
    for (let k = 0; k < 4; k++) b.box(0.012, 0.05, 0.025, -9.372, 1.05, 10.115 + k * 0.03, C.white);
    b.box(0.4, 0.26, 0.5, -9.68, 2.08, 12.4, '#b88a55'); b.add(new THREE.SphereGeometry(0.15, 10, 8), '#d6c23a', -9.66, 1.97, 9.9, { sy: 0.75 });
  }
  { // the roster board: a frame, the table's uprights, notes, keys; the bench's top; the cart's wheels and push bar
    for (const y of [2.22, 0.98]) b.box(2.08, 0.06, 0.07, -6.2, y, 9.08, C.wood); for (const sx of [-1, 1]) b.box(0.06, 1.24, 0.07, -6.2 + sx * 1.02, 1.6, 9.08, C.wood);
    for (let k = 0; k < 6; k++) b.box(0.02, 0.66, 0.01, -6.95 + k * 0.3, 1.6, 9.11, '#8a7a5a', { basic: true });
    b.box(0.16, 0.16, 0.012, -5.48, 1.22, 9.105, '#d6c23a'); b.box(0.16, 0.16, 0.012, -6.95, 2.02, 9.105, C.blue); b.box(0.03, 0.03, 0.03, -5.48, 1.28, 9.115, C.red);
    for (let k = 0; k < 3; k++) b.box(0.02, 0.1, 0.02, -6.5 + k * 0.08, 0.9, 9.1, C.brass);
    b.box(2.24, 0.04, 0.49, -4.6, 0.44, 13.6, C.woodDark); for (const sx of [-1, 1]) b.box(0.08, 0.42, 0.4, -4.6 + sx * 1.0, 0.21, 13.6, C.iron);
    for (const sx of [-1, 1]) { for (const sz of [-1, 1]) b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), C.black, -2.4 + sx * 0.3, 0.07, 11.2 + sz * 0.42, { rz: Math.PI / 2 }); b.box(0.04, 0.3, 0.04, -2.4 + sx * 0.3, 1.05, 11.68, C.steel); }
    b.box(0.64, 0.04, 0.04, -2.4, 1.2, 11.68, C.steel);
  }
  { // the recorder rack: its rails, knobs, a slot on each unit, a vent on top, the cable trunk up the wall
    for (const sz of [-1, 1]) b.box(0.03, 1.96, 0.05, -9.135, 1.0, 0.4 + sz * 0.76, C.steel);
    for (let i = 0; i < 5; i++) { b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), C.steel, -9.12, 0.4 + i * 0.36, 1.0, { rz: Math.PI / 2 }); b.box(0.02, 0.02, 0.4, -9.125, 0.33 + i * 0.36, 0.5, C.steel); }
    b.box(0.5, 0.03, 1.0, -9.5, 2.015, 0.4, C.black); b.box(0.12, H1 - 2.0, 0.12, -9.78, (H1 + 2.0) / 2, 0.4, C.black); b.box(0.012, 0.1, 0.14, -9.12, 1.92, 1.05, C.white);
    // the wiring box: a door with hinges and a lock, the warning plate, its conduit
    b.box(0.82, 1.02, 0.012, -6.4, 1.3, -1.715, '#8f949c'); for (const sy of [-1, 1]) b.box(0.04, 0.14, 0.04, -6.86, 1.3 + sy * 0.35, -1.72, C.iron);
    b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 10), C.black, -6.05, 1.3, -1.7, { rx: Math.PI / 2 });
    b.box(0.2, 0.2, 0.012, -6.4, 1.15, -1.705, '#ffd43b', { basic: true }); b.box(0.04, 0.12, 0.014, -6.4, 1.15, -1.703, C.black);
    b.add(new THREE.CylinderGeometry(0.04, 0.04, H1 - 1.85, 8), C.iron, -6.4, (H1 + 1.85) / 2, -1.9);
    // the guard's desk: monitor feet, a keyboard, a mug, his chair
    for (const dx of [-0.6, 0.1, 0.8]) b.box(0.06, 0.14, 0.06, -5.2 + dx, 0.8, 1.92, C.black);
    b.box(0.5, 0.03, 0.18, -5.1, 0.755, 1.45, C.black); b.add(new THREE.CylinderGeometry(0.05, 0.045, 0.12, 10), C.white, -4.5, 0.8, 1.4);
    b.box(0.5, 0.08, 0.5, -5.2, 0.48, 0.55, C.black); b.box(0.5, 0.5, 0.06, -5.2, 0.8, 0.31, C.black); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.44, 8), C.steel, -5.2, 0.22, 0.55); b.box(0.5, 0.04, 0.5, -5.2, 0.02, 0.55, C.iron);
    block(-5.2, 0.5, 0.6, 0.6);
  }
  { // the lift on both floors: posts, a sill, the door seam, the floor display; the pad's housing, ring and button
    for (const [y, zf, s] of [[0, -1.88, 1], [UP, -2.14, -1]]) {
      for (const sx of [-1, 1]) b.box(0.1, 2.5, 0.16, -1.8 + sx * 0.95, y + 1.25, zf - s * 0.04, C.iron);
      b.box(1.8, 0.02, 0.16, -1.8, y + 0.012, zf + s * 0.04, C.steel); b.box(0.03, 2.3, 0.05, -1.8, y + 1.15, zf + s * 0.01, C.black);
      b.box(0.6, 0.16, 0.05, -1.8, y + 2.38, zf, C.black); b.box(0.4, 0.07, 0.01, -1.8, y + 2.38, zf + s * 0.028, '#ff7b6b', { basic: true });
    }
    b.box(0.2, 0.32, 0.03, -0.62, 1.2, -1.915, C.steel); b.box(0.08, 0.08, 0.01, -0.62, 1.25, -1.876, '#9fd8ff', { basic: true }); b.box(0.04, 0.04, 0.014, -0.62, 1.13, -1.876, C.white);
  }
  { // the case: a foot, sunk panels, a plate each way, the glass' corner posts and top frame; balls on the fence posts
    b.box(1.1, 0.1, 1.1, mid.x, 0.05, mid.z, C.navy);
    for (const sg of [-1, 1]) { b.box(0.76, 0.6, 0.012, mid.x, 0.55, mid.z + sg * 0.502, C.navy); b.box(0.012, 0.6, 0.76, mid.x + sg * 0.502, 0.55, mid.z, C.navy); b.box(0.3, 0.1, 0.012, mid.x, 0.92, mid.z + sg * 0.51, C.brass); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.03, 0.72, 0.03, mid.x + sx * 0.45, 1.42, mid.z + sz * 0.45, C.steel);
    for (const sg of [-1, 1]) { b.box(0.93, 0.03, 0.03, mid.x, 1.77, mid.z + sg * 0.45, C.steel); b.box(0.03, 0.03, 0.93, mid.x + sg * 0.45, 1.77, mid.z, C.steel); }
    for (const [x, z] of [[fence[0], fence[2]], [fence[1], fence[2]], [fence[0], fence[3]], [fence[1], fence[3]], [0, fence[2]], [0, fence[3]], [fence[0], -8], [fence[1], -8]]) b.add(new THREE.SphereGeometry(0.06, 8, 6), C.brass, x, 0.98, z);
  }
  { // upstairs: the rail's posts; the breaker panel's toggles, lamps, labels, main handle and conduits; the closet's pulls; the door pad's housing
    for (const x of [VOID[0], 0, VOID[1]]) for (const z of [VOID[2], VOID[3]]) b.box(0.07, 1.0, 0.07, x, UP + 0.5, z, C.brass);
    for (const x of [VOID[0], VOID[1]]) b.box(0.07, 1.0, 0.07, x, UP + 0.5, (VOID[2] + VOID[3]) / 2, C.brass);
    for (let i = 0; i < 6; i++) { const x = 2.1 + i * 0.2; b.box(0.05, 0.12, 0.05, x, UP + 1.34, -13.72, C.white); b.box(0.05, 0.05, 0.02, x, UP + 1.56, -13.752, '#3fd07a', { basic: true }); b.box(0.1, 0.04, 0.012, x, UP + 1.08, -13.755, C.paper); }
    b.box(0.4, 0.06, 0.06, 2.4, UP + 0.82, -13.73, C.red); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), C.black, 2.62, UP + 0.82, -13.71, { rx: Math.PI / 2 });
    b.box(0.4, 0.08, 0.012, 3.0, UP + 0.72, -13.755, '#ffd43b', { basic: true });
    for (const dx of [-0.4, 0, 0.4]) b.add(new THREE.CylinderGeometry(0.04, 0.04, H2 - (UP + 2.05), 8), C.iron, 2.6 + dx, (H2 + UP + 2.05) / 2, -13.9);
    for (const sz of [-1, 1]) b.box(0.03, 0.2, 0.03, 6.44, UP + 1.1, -8 + sz * 0.06, C.brass);
    b.box(0.03, 0.44, 0.34, -6.96, UP + 1.22, -9.4, C.steel); b.box(0.02, 0.03, 0.16, -6.915, UP + 1.4, -9.4, '#ff7b6b', { basic: true });
    // the curator's room: desk tops, the scale's chains and its row of weights
    b.box(1.36, 0.04, 0.76, -10, UP + 0.8, -5.6, C.wood); b.box(1.86, 0.04, 0.86, -10, UP + 0.775, -10.4, C.woodDark);
    for (const sx of [-1, 1]) b.box(0.01, 0.2, 0.01, -10 + sx * 0.28, UP + 1.15, -5.6, C.steel);
    for (let k = 0; k < 5; k++) b.add(new THREE.CylinderGeometry(0.02 + k * 0.005, 0.02 + k * 0.005, 0.04 + k * 0.01, 8), C.brass, -9.72 + k * 0.07, UP + 0.84 + k * 0.005, -5.38);
  }
  { // the van: the monitor's deep housing and foot, keys, the book's corners and ribbon, the remote's yellow top and buttons, the scope's handle and trace
    b.box(1.56, 1.02, 0.14, 6.7, 1.42, 9.12, C.white2); b.box(0.4, 0.2, 0.2, 6.7, 0.84, 9.2, C.white2); b.box(0.8, 0.012, 0.22, 6.7, 0.78, 9.7, C.white2);
    for (const dx of [-0.21, 0.21]) b.box(0.06, 0.066, 0.06, 4.6 + dx, 0.78, 9.76, C.gold); b.box(0.02, 0.022, 0.4, 4.5, 0.822, 9.62, C.gold);
    b.box(0.46, 0.012, 0.32, 8.4, 0.906, 14.5, '#d6c23a'); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), C.red, 8.54, 0.925, 14.42); b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), C.green, 8.54, 0.925, 14.58);
    b.box(0.4, 0.03, 0.04, 6.2, 1.19, 14.6, C.black); b.box(0.3, 0.02, 0.012, 6.2, 0.98, 14.425, '#3fd07a', { basic: true });
  }
  b.flush(scene);

  // --- What moves ---------------------------------------------------------------------------------
  // The guard's torch along the corridor.
  const torch = new THREE.Group();
  const spot = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.5, depthWrite: false }));
  spot.position.y = 0.02; spot.scale.z = 1.9;
  // The guard himself (Yozi 2026-12-13: "a robot? he should be an NPC"): a capped man who walks the
  // corridor in the middle of his own light, torch in hand, turned a little to the pillars' side.
  const guard = createCharacter({ model: 'jacket-black', pants: 'black', shoes: 'black', head: 'cap-black', hair: 'black', hairStyle: 'short', skin: 'light' });
  guard.root.position.set(0, 0, -1.0);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#141a2e' }));
  lamp.position.set(0.2, 0.5, 0.24); lamp.rotation.x = 0.5;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: '#fff3b0' }));
  glow.position.set(0, 0, 0.121); lamp.add(glow);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.9, 16, 1, true).translate(0, -0.95, 0).rotateX(-Math.PI / 2 + 0.5), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.copy(lamp.position);
  guard.root.add(lamp, beam);
  let guardWas = null, guardDir = 1;
  torch.add(spot, guard.root);

  torch.position.set(0, 0, 6);
  scene.add(torch);
  // The beams: six red lines over the hall, seen once smoke is in the air.
  const beamMat = new THREE.MeshBasicMaterial({ color: '#ff3b3b', transparent: true, opacity: 0.85 });
  const beamMeshes = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.03), beamMat); m.visible = false; scene.add(m); return m; });
  const haze = new THREE.Mesh(new THREE.BoxGeometry(VOID[1] - VOID[0], 2.6, VOID[3] - VOID[2]), new THREE.MeshBasicMaterial({ color: '#cfd6e6', transparent: true, opacity: 0.07, depthWrite: false }));
  haze.position.set(0, 3.2, (VOID[2] + VOID[3]) / 2);
  haze.visible = false;
  scene.add(haze);
  // The marks on the hall floor, seen from the balcony only: four tiles of sixteen, numbered by dots.
  const marks = Array.from({ length: 4 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(96, 96, (g) => { g.fillStyle = C.gold; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.fillStyle = C.navy2; for (let k = 0; k <= i; k++) { g.beginPath(); g.arc(48 + (k - i / 2) * 20, 48, 8, 0, 7); g.fill(); } }), transparent: true }));
    m.visible = false;
    scene.add(m);
    return m;
  });
  // The rope from the ceiling rail down to whoever hangs on it.
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), new THREE.MeshBasicMaterial({ color: '#d8d2c0' }));
  const trolley = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.3), new THREE.MeshLambertMaterial({ color: C.iron }));
  rope.visible = trolley.visible = false;
  scene.add(rope, trolley);
  const switches = Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.06), lampOn); m.position.set(2.1 + i * 0.2, UP + 1.36, -13.7); scene.add(m); return m; });

  const zoneOf = (x, z) => {
    if (state.level === 2 || state.hang) return x < -7 ? 'curator' : 'hall';
    return Object.keys(ZONES).find((k) => { const [x1, x2, z1, z2] = ZONES[k]; return k !== 'curator' && x >= x1 && x <= x2 && z >= z1 && z <= z2; }) || 'corridor';
  };
  // "Something can be done here": a small gold diamond turning over the look-out and over the anchor ring, while the stone is still in its case.
  const markMat = new THREE.MeshBasicMaterial({ color: '#ffd76a', transparent: true, opacity: 0.9 });
  const spots = [[-2.6, VOID[3] + 0.22, 1.75], [0, VOID[3], 1.75]].map(([x, z, h]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), markMat); m.scale.y = 1.5; m.position.set(x, UP + h, z); m.visible = false; scene.add(m); return m; });
  let mine = 'front', tt = 0;
  function tick(dt, pos) {
    tt += dt;
    { const show = state.level === 2 && !state.hang && state.gem && !state.scroll; for (const m of spots) { m.visible = show; if (show) { m.rotation.y = tt * 1.6; m.position.y = UP + 1.75 + Math.sin(tt * 2.2) * 0.06; } } markMat.opacity = 0.65 + 0.3 * Math.sin(tt * 3); }
    if (pos) {
      mine = zoneOf(pos.x, pos.z);
      for (const [k, lid] of Object.entries(lids)) lid.visible = k !== mine && !(state.shutter && (k === 'lane' || k === 'dock') && (mine === 'lane' || mine === 'dock'));
    }
    if (state.vanCome) { vanCar.visible = true; vanCar.position.z += (VAN_Z - vanCar.position.z) * Math.min(1, dt * 2.2); }
    const k = Math.min(1, dt * 4);
    for (const d of doors) {
      d.a += ((state.open[d.name] ? 1 : 0) - d.a) * k;
      d.hinge.rotation.y = d.name === 'cur' ? Math.PI + d.a * 1.5 : d.along ? d.a * 1.5 : -d.a * 1.5; // (the curator's door swings into the room, not across the balcony)
      d.lamp.material = state.open[d.name] ? lampOn : lampOff;
    }
    torch.visible = state.guard != null;
    if (state.guard != null) {
      if (guardWas != null && Math.abs(state.guard - guardWas) > 0.001) guardDir = state.guard > guardWas ? 1 : -1;
      guardWas = state.guard;
      torch.position.x = state.guard; spot.material.opacity = state.dark ? 0.06 : 0.5; beam.visible = !state.dark;
      const yaw = guardDir * (Math.PI / 2 - 0.5), d = Math.atan2(Math.sin(yaw - guard.root.rotation.y), Math.cos(yaw - guard.root.rotation.y)); // (east or west, leaning south)
      guard.root.rotation.y += d * Math.min(1, dt * 5);
      guard.animate(dt, 0.45);
    } else guardWas = null;
    liftLamp[0].material = state.lift === 1 ? lampOn : lampOff;
    liftLamp[1].material = state.lift === 2 ? lampOn : lampOff;
    const show = state.smoke;
    haze.visible = show;
    beamMeshes.forEach((m, i) => {
      const bm = state.beams[i];
      m.visible = !!bm && show;
      if (!m.visible) return;
      const row = bm.line[0] === 'r', c = cellAt(row ? 2 : +bm.line[1], row ? +bm.line[1] : 2);
      m.position.set(row ? 0 : c.x, beamY(bm.h), row ? c.z : (VOID[2] + VOID[3]) / 2);
      m.scale.set(row ? VOID[1] - VOID[0] : 1, 1, row ? 1 : VOID[3] - VOID[2]); // (rail to rail only: nothing crosses the balcony where I walk)
    });
    marks.forEach((m, i) => {
      const c = state.cells?.[i];
      m.visible = c != null && state.level === 2;
      if (m.visible) m.position.set(VOID[0] + (VOID[1] - VOID[0]) / 4 * ((c % 4) + 0.5), 0.02, VOID[2] + (VOID[3] - VOID[2]) / 4 * (Math.floor(c / 4) + 0.5));
    });
    const hg = state.rope;
    rope.visible = trolley.visible = !!hg;
    if (hg) {
      const c = cellAt(hg.x, hg.z), y = hangY(hg.h) + 1.2, top = H2 - 0.4;
      trolley.position.set(c.x, top, c.z);
      rope.position.set(c.x, (top + y) / 2, c.z);
      rope.scale.y = Math.max(0.1, top - y);
    }
    hole.visible = !!state.cut;
    gem.visible = !!state.gem; gem.rotation.y = tt;
    pouch.visible = !!state.pouch; scroll.visible = !!state.scroll;
    caseLamp.material = state.calm === true || state.lured === true ? lampOn : lampOff;
    switches.forEach((m, i) => { m.material = state.switches?.[i] === false ? lampOff : lampOn; m.position.y = UP + (state.switches?.[i] === false ? 1.24 : 1.36); });
    shutterA += ((state.shutter ? 1 : (state.crank || 0) * 0.5) - shutterA) * Math.min(1, dt * 1.2); // (cranked: up by thirds of half its way, not yet a way through)
    shutter.position.y = 1.5 + shutterA * 2.9;
    wayOut.visible = !!state.shutter && !state.vanGo;
    if (state.vanGo) { laneVan.userData.v = (laneVan.userData.v || 0) + dt * 5; laneVan.position.z = Math.max(-20, laneVan.position.z - laneVan.userData.v * dt); laneVan.visible = laneVan.position.z > -19; }
    else if (laneVan.position.z !== 0.2) { laneVan.position.z = 0.2; laneVan.userData.v = 0; laneVan.visible = true; }
    mask.visible = !state.masked;
  }
  tick(1, { x: 0, z: 17 });

  // While I hang, I stay in my cell: a cage round each cell, on only for the one I am in.
  for (let cx = 0; cx < GRID; cx++) for (let cz = 0; cz < GRID; cz++) {
    const c = cellAt(cx, cz), here = () => !(state.hang && state.hang.x === cx && state.hang.z === cz);
    block(c.x, c.z - 0.55, 1.4, 0.3, here); block(c.x, c.z + 0.55, 1.4, 0.3, here); block(c.x - 0.55, c.z, 0.3, 1.4, here); block(c.x + 0.55, c.z, 0.3, 1.4, here);
  }
  const clerk = { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 };
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => { const [x1, x2, z1, z2] = ZONES[mine]; return x < x1 + 0.3 || x > x2 - 0.3 || z < z1 + 0.3 || z > z2 - 0.3; },
    floorAt: (x, z) => (state.hang ? hangY(state.hang.h) : state.level === 2 && z < -2 ? UP : 0),
    clerk, stations: { visitors: [] }, tick,
    escape: { layout: L, set(next) { Object.assign(state, next); }, get state() { return state; } },
  };
}
