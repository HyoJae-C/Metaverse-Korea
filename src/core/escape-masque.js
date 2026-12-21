// The Jamsil escape room (「자정의 가면무도회」, the midnight masquerade): a
// made-up hotel, the Modu Grand, on a winter night at 23:25. Nobody hangs a
// real hotel's name or rooms here. From the way in, five places in a row:
//   the lobby        the escape counter, the board, the posters
//   the cloakroom    three racks of coats with their tags, the hat shelf, the
//                    waltz chart on the wall
//   the ballroom     the crystal chandelier over a dance floor of marble
//                    tiles, ten masked guests dancing round it, the stage and
//                    its orchestra, the champagne tower, round tables, and up
//                    the stairs on the west the VIP balcony (opera glasses on
//                    its rail, the fan picture on its wall)
//   the kitchen      the three-tier cake on the island, the tray shelf, the
//                    order spike
//   the machine room the chandelier's winch, its gear board and crank, the
//                    cleat for the rope
// The guests at the doors (the ballroom's doorman, the balcony's guard, the
// kitchen's) stand in the way until what you wear or hold lets you by
// (escape.set({ pass })). Nothing hangs over the middle of a room above
// 2.5 m but the chandelier, which hangs high (4.3 m) in a room 6 m tall, so
// the camera rides under it. The rules: escape-masque-rules.js.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { createCharacter } from './character.js';

export const ROOM_ESCAPE_MASQUE = { w: 16, d: 42, h: 6 };

const W = 16, Z0 = 21;
const DOOR_W = 1.7, DOOR_H = 2.4;
// The walls across (z), each with its door's x: lobby | cloakroom | ballroom | kitchen | machine room.
const WALLS = [14, 7, -11, -17], DOOR_X = [0, 0, 4.6, -4.2];
const ZONES = [[14, Z0], [7, 14], [-11, 7], [-17, -11], [-Z0, -17]];
const HS = [3.4, 3.4, 6, 3.2, 3.6]; // each place's ceiling
export const DANCE = { x: 1.6, z: -2.2, tile: 1.3, n: 5 }; // the dance floor: n × n marble tiles round its middle
export const BALCONY = { x1: -8, x2: -5, z1: -9.5, z2: 3.6, y: 2.0 }; // the VIP balcony's floor
const STAIR = { x1: -8, x2: -6.3, z1: 3.6, z2: 6.4 }; // its stairs, up from the south (z2) to the balcony (z1)
const FOOT = 1.1; // (their lowest metre is open on the east: the way on)
const CHANDELIER = { x: DANCE.x, z: DANCE.z, y: 4.3 };

export const MASQUE_LAYOUT = {
  walls: WALLS,
  desk: { x: 4.6, z: 17.6 },
  out: { x: 0, z: 16 },
  in: { x: 0, z: 12.6 },
  props: [
    // the lobby
    { id: 'board', x: -7.5, z: 18.4 }, { id: 'poster', x: 7.5, z: 20 },
    // the cloakroom
    { id: 'coats', x: -5.6, z: 10.4 }, { id: 'coats2', x: -3.4, z: 8.6 }, { id: 'coats3', x: 3.4, z: 9.4 }, { id: 'hats', x: 7.4, z: 11.6 },
    { id: 'waltz', x: 7.9, z: 9.2 }, { id: 'checkdesk', x: 5.4, z: 12.6 }, { id: 'umbrellas', x: -7.4, z: 13.2 }, { id: 'doorman', x: 1.3, z: 7.6 },
    // the ballroom
    { id: 'floor', x: DANCE.x, z: DANCE.z + 2.6 }, { id: 'chandelier', x: DANCE.x + 2.3, z: DANCE.z }, { id: 'clock', x: 3.2, z: 6.6 },
    { id: 'tower', x: 6.4, z: -1.6 }, { id: 'tray', x: 6.9, z: -3.6 }, { id: 'stage', x: -3.6, z: -9.0 }, { id: 'stand', x: -2.0, z: -8.4 },
    { id: 'table1', x: 6.2, z: 3.8 }, { id: 'table2', x: 6.2, z: -7.6 }, { id: 'table3', x: -3.2, z: 4.9 }, { id: 'guard', x: -5.6, z: 5.9 }, { id: 'cook', x: 4.6, z: -10.4 },
    // the balcony
    { id: 'glasses', x: -5.3, z: -2.2 }, { id: 'fans', x: -7.9, z: -4.6 }, { id: 'glitter', x: -6.6, z: -8.2 }, { id: 'planter', x: -7.4, z: 1.8 }, { id: 'vipsofa', x: -7.4, z: -1.0 },
    // the kitchen
    { id: 'cake', x: 0.6, z: -14 }, { id: 'spike', x: 7.9, z: -13 }, { id: 'drawer', x: 6.6, z: -15.8 }, { id: 'shelf', x: -7.6, z: -13.4 }, { id: 'stove', x: -6.8, z: -16.2 }, { id: 'kdoor', x: DOOR_X[3], z: WALLS[3] + 0.3 },
    // the machine room
    { id: 'winch', x: 0.4, z: -19.4 }, { id: 'gears', x: 7.8, z: -19 }, { id: 'cleat', x: -6.8, z: -19.6 }, { id: 'knots', x: -7.9, z: -18.0 }, { id: 'toolbox', x: 5.6, z: -20.4 },
  ],
};

const C = {
  lobbyFloor: '#5a2230', lobbyWall: '#e9dcc4', cloakFloor: '#6b4a32', cloakWall: '#d8c7a8', ballFloor: '#d8cfbf', ballWall: '#efe4cf', ballWall2: '#b89b6a',
  kitchenFloor: '#9aa3a6', kitchenWall: '#e7ecea', machineFloor: '#4a4e53', machineWall: '#6a6f68', ceil: '#e6dcc6', kitchenCeil: '#dfe4e3', machineCeil: '#33363b', ballCeil: '#f3ead8',
  gold: '#d4af37', goldDark: '#a0802a', brass: '#c9a23f', wine: '#7a1f33', wineDark: '#4e1222', velvet: '#5b1a2c', navy: '#1f2f50', cream: '#f4ecd8',
  paper: '#fbf6e6', marble: '#efe9df', marbleDark: '#3b3a3e', marbleVein: '#c9c1b4', wood: '#7a5433', woodDark: '#4a3020', woodRed: '#6b2e1c',
  black: '#17161a', iron: '#3a3d42', steel: '#a4abb1', chrome: '#d5d9de', white: '#fbfaf6', glass: '#cfe8f0', crystal: '#e9f6ff',
  green: '#2f5d4a', leaf: '#3f7a4a', rose: '#c8384f', pink: '#f2b8c6', cake: '#fff4e4', silver: '#c9ced6',
};

// A face painted on a canvas.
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
  for (const [text, y, size, color, font = 'system-ui, sans-serif'] of lines) { g.fillStyle = color; g.font = `800 ${Math.round(h * size)}px ${font}`; g.fillText(text, w / 2, h * y, w * 0.92); }
};
const SERIF = 'Georgia, "Times New Roman", serif';
// The ballroom's clock: hands at a time (minutes after 23:00).
const clockFace = (min) => (g, w, h) => {
  const r = w / 2;
  g.fillStyle = '#f7f0dc'; g.beginPath(); g.arc(r, r, r * 0.98, 0, Math.PI * 2); g.fill();
  g.strokeStyle = C.gold; g.lineWidth = r * 0.08; g.stroke();
  g.fillStyle = '#2a2420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${Math.round(r * 0.22)}px ${SERIF}`;
  ['XII', 'III', 'VI', 'IX'].forEach((n, i) => { const a = (i * Math.PI) / 2; g.fillText(n, r + Math.sin(a) * r * 0.72, r - Math.cos(a) * r * 0.72); });
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.fillRect(r + Math.sin(a) * r * 0.86 - 2, r - Math.cos(a) * r * 0.86 - 2, 4, 4); }
  const hand = (a, len, wid) => { g.save(); g.translate(r, r); g.rotate(a); g.fillRect(-wid / 2, -len, wid, len); g.restore(); };
  hand(((11 + min / 60) / 12) * Math.PI * 2, r * 0.48, r * 0.07);
  hand((min / 60) * Math.PI * 2, r * 0.72, r * 0.045);
  g.beginPath(); g.arc(r, r, r * 0.06, 0, Math.PI * 2); g.fill();
};
// The marble tiles' painted top: veins, and a gold star on some.
function marbleTex(dark) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = dark ? C.marbleDark : C.marble; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = dark ? '#5a585e' : C.marbleVein; g.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) { g.beginPath(); let x = (i * 37) % 128, y = 0; g.moveTo(x, y); while (y < 128) { x += Math.sin(y * 0.11 + i) * 7; y += 9; g.lineTo(x, y); } g.stroke(); }
  g.strokeStyle = C.gold; g.lineWidth = 3; g.strokeRect(2, 2, 124, 124);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The guests: who they are is the rules' (escape-masque-rules.js GUESTS); this
// is how they look. feather: the mask's plume; mask: its colour.
export const FEATHER_HEX = { red: '#d1263b', blue: '#2b6fd6', green: '#2f9a5a', purple: '#7a3fc0', white: '#f4f4f0' };
export const MASK_HEX = { silver: '#c9ced6', gold: '#d4af37', black: '#26242a' };
// A half mask over the eyes, a plume on one side (in the chibi head's units: centred, face to +z).
export function makeMask(color, feather, scale = 1) {
  const g = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.15, 24, 1, true, -1.05, 2.1), m);
  band.material.side = THREE.DoubleSide;
  band.position.y = 0.04;
  const eyes = new THREE.MeshBasicMaterial({ color: '#0b0a0d' });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 6), eyes);
    e.scale.set(1.3, 0.7, 0.4);
    e.position.set(s * 0.11, 0.045, 0.325);
    g.add(e);
    const wing = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), m);
    wing.rotation.z = s * 1.9;
    wing.position.set(s * 0.26, 0.11, 0.24);
    g.add(wing);
  }
  g.add(band);
  if (feather) {
    const fm = new THREE.MeshLambertMaterial({ color: feather });
    for (let i = 0; i < 3; i++) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34 - i * 0.05, 6), fm);
      f.position.set(0.28 + i * 0.02, 0.27 + i * 0.02, 0.18 - i * 0.05);
      f.rotation.set(-0.3 - i * 0.15, 0, -0.45 - i * 0.12);
      g.add(f);
    }
  }
  g.scale.setScalar(scale);
  return g;
}

export function buildEscapeMasque(store, ROOM, EXIT) {
  const L = { ...MASQUE_LAYOUT, props: MASQUE_LAYOUT.props.map((q) => ({ ...q })) };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#120d10');
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x4a3a3a, 1.4), new THREE.AmbientLight(0xfff0d8, 0.45));
  for (const [x, y, z, power, color, far] of [[0, 3, 17.5, 9, 0xffe2b0, 14], [0, 3, 10.5, 9, 0xffe6c0, 14], [CHANDELIER.x, 4.2, CHANDELIER.z, 26, 0xfff0d0, 26], [-6.5, 3.6, -3, 6, 0xffd9a0, 10], [0, 2.9, -14, 10, 0xf2f6ff, 14], [0, 3.2, -19, 7, 0xffc890, 10]]) {
    const lamp = new THREE.PointLight(color, power, far);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  const colliders = [];
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const b = new Batch();
  const at = (id) => L.props.find((q) => q.id === id);
  const cyl = (r, h, color, x, y, z, o = {}) => b.add(new THREE.CylinderGeometry(o.r2 ?? r, r, h, o.seg || 14), color, x, y, z, o);
  const sphere = (r, color, x, y, z, o = {}) => b.add(new THREE.SphereGeometry(r, o.seg || 12, o.seg2 || 8), color, x, y, z, o);
  const put = (m, x, y, z, ry = 0, parent = scene) => { m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
  const onEast = -Math.PI / 2, onWest = Math.PI / 2;

  // --- Floors, ceilings, walls --------------------------------------------------
  const floorC = [C.lobbyFloor, C.cloakFloor, C.ballFloor, C.kitchenFloor, C.machineFloor];
  const wallC = [C.lobbyWall, C.cloakWall, C.ballWall, C.kitchenWall, C.machineWall];
  ZONES.forEach(([z1, z2], i) => {
    const zc = (z1 + z2) / 2, len = z2 - z1, h = HS[i];
    b.add(new THREE.PlaneGeometry(W, len).rotateX(-Math.PI / 2), floorC[i], 0, 0, zc);
    b.add(new THREE.PlaneGeometry(W, len).rotateX(Math.PI / 2), [C.ceil, C.ceil, C.ballCeil, C.kitchenCeil, C.machineCeil][i], 0, h, zc);
    for (const s of [-1, 1]) {
      b.add(new THREE.PlaneGeometry(len, h), wallC[i], s * W / 2, h / 2, zc, { ry: -s * Math.PI / 2 });
      b.box(0.04, 0.14, len, s * (W / 2 - 0.02), 0.07, zc, i < 3 ? C.woodDark : C.iron); // (skirting)
      if (i < 3) b.box(0.03, 0.06, len, s * (W / 2 - 0.02), i === 2 ? 1.0 : 0.95, zc, C.gold); // (the dado rail)
    }
  });
  b.add(new THREE.PlaneGeometry(W, HS[0]), C.lobbyWall, 0, HS[0] / 2, Z0, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(W, HS[4]), C.machineWall, 0, HS[4] / 2, -Z0);
  b.box(2.1, 2.5, 0.04, EXIT.x, 1.25, Z0 - 0.03, C.woodDark); // (the way back out to the street)
  b.box(1.9, 2.3, 0.02, EXIT.x, 1.2, Z0 - 0.06, C.wineDark);
  // (the walls across, each face seen only from its own place)
  const faces = ZONES.map(() => new Batch()), frames = WALLS.map(() => new Batch());
  WALLS.forEach((z, i) => {
    const dx = DOOR_X[i];
    for (const [a, c] of [[-W / 2, dx - DOOR_W / 2], [dx + DOOR_W / 2, W / 2]]) {
      const len = c - a, x = (a + c) / 2;
      faces[i].add(new THREE.PlaneGeometry(len, HS[i]), wallC[i], x, HS[i] / 2, z + 0.06);
      faces[i + 1].add(new THREE.PlaneGeometry(len, HS[i + 1]), wallC[i + 1], x, HS[i + 1] / 2, z - 0.06, { ry: Math.PI });
      block(x, z, len, 0.3);
    }
    faces[i].add(new THREE.PlaneGeometry(DOOR_W, HS[i] - DOOR_H), wallC[i], dx, (HS[i] + DOOR_H) / 2, z + 0.06);
    faces[i + 1].add(new THREE.PlaneGeometry(DOOR_W, HS[i + 1] - DOOR_H), wallC[i + 1], dx, (HS[i + 1] + DOOR_H) / 2, z - 0.06, { ry: Math.PI });
    for (const sx of [-1, 1]) frames[i].box(0.12, DOOR_H, 0.2, dx + sx * (DOOR_W / 2 + 0.06), DOOR_H / 2, z, i < 3 ? C.gold : C.steel);
    frames[i].box(DOOR_W + 0.24, 0.12, 0.2, dx, DOOR_H + 0.06, z, i < 3 ? C.gold : C.steel);
  });
  const lids = ZONES.map(([z1, z2], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, z2 - z1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#120d10' })); m.position.set(0, HS[i] + 0.02, (z1 + z2) / 2); scene.add(m); return m; });
  const flushed = (list) => list.map((f) => { const g = new THREE.Group(); f.flush(g); scene.add(g); return g; });
  const frameGroups = flushed(frames);
  const faceGroups = flushed(faces);

  // A round table under a long cloth, with a candle, a little vase and chairs round it.
  const round = (x, z, r = 0.8, chairs = 4) => {
    cyl(r, 0.04, C.white, x, 0.76, z, { seg: 24 }); cyl(r + 0.02, 0.7, C.white, x, 0.4, z, { seg: 24, r2: r - 0.04 });
    cyl(0.03, 0.18, C.cream, x, 0.87, z, { seg: 8 }); sphere(0.025, '#ffd27a', x, 0.98, z, { basic: true });
    cyl(0.05, 0.12, C.glass, x + 0.22, 0.84, z + 0.1, { seg: 10 }); sphere(0.07, C.rose, x + 0.22, 0.95, z + 0.1);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; cyl(0.006, 0.12, C.glass, x + Math.sin(a) * r * 0.6, 0.84, z + Math.cos(a) * r * 0.6, { seg: 6 }); cyl(0.03, 0.06, C.glass, x + Math.sin(a) * r * 0.6, 0.93, z + Math.cos(a) * r * 0.6, { seg: 10, r2: 0.012 }); }
    for (let i = 0; i < chairs; i++) {
      const a = (i / chairs) * Math.PI * 2 + 0.4, cx = x + Math.sin(a) * (r + 0.42), cz = z + Math.cos(a) * (r + 0.42);
      b.box(0.44, 0.06, 0.44, cx, 0.46, cz, C.gold, { ry: a }); b.box(0.42, 0.05, 0.42, cx, 0.5, cz, C.wine, { ry: a });
      b.box(0.44, 0.5, 0.05, cx + Math.sin(a) * 0.2, 0.75, cz + Math.cos(a) * 0.2, C.gold, { ry: a });
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) b.box(0.035, 0.44, 0.035, cx + lx * Math.cos(a) + lz * Math.sin(a), 0.22, cz - lx * Math.sin(a) + lz * Math.cos(a), C.goldDark);
      block(cx, cz, 0.4, 0.4);
    }
    block(x, z, r * 2 + 0.1, r * 2 + 0.1); // (the table, and each chair: you can step up between two chairs to look under the cloth)
  };
  // A wall sconce: a gold arm and two lit candles.
  const sconce = (x, y, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const sb = new Batch();
    sb.box(0.14, 0.24, 0.04, 0, 0, 0, C.gold); sb.box(0.42, 0.03, 0.03, 0, -0.08, 0.12, C.gold);
    for (const s of [-1, 1]) { sb.add(new THREE.CylinderGeometry(0.05, 0.03, 0.05, 10), C.gold, s * 0.2, -0.05, 0.12); sb.add(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), C.cream, s * 0.2, 0.03, 0.12); sb.add(new THREE.SphereGeometry(0.022, 8, 6), '#ffd27a', s * 0.2, 0.11, 0.12, { basic: true }); }
    sb.flush(g); scene.add(g);
  };
  // A tall window with heavy curtains and a pelmet (on the east wall: night outside, a city's lights).
  const windowAt = (z, h0 = 0.6, h1 = 4.8) => {
    const x = W / 2 - 0.03, hh = h1 - h0;
    b.box(0.02, hh, 1.6, x, h0 + hh / 2, z, '#0f1830', { basic: true });
    for (let i = 0; i < 14; i++) b.box(0.01, 0.04, 0.04, x - 0.01, h0 + 0.3 + ((i * 7) % 11) * 0.24, z - 0.6 + ((i * 5) % 9) * 0.15, i % 3 ? '#ffd98a' : '#9fd0ff', { basic: true });
    for (const dz of [-0.8, 0, 0.8]) b.box(0.05, hh, 0.05, x - 0.03, h0 + hh / 2, z + dz, C.white);
    b.box(0.05, 0.05, 1.7, x - 0.03, h0 + hh * 0.62, z, C.white);
    for (const s of [-1, 1]) { b.box(0.14, h1 + 0.2, 0.42, x - 0.1, (h1 + 0.2) / 2, z + s * 1.02, C.wine); for (let k = 0; k < 3; k++) b.box(0.15, h1 + 0.2, 0.04, x - 0.1, (h1 + 0.2) / 2, z + s * 1.02 + (k - 1) * 0.13, C.wineDark); b.box(0.16, 0.08, 0.46, x - 0.12, 1.4, z + s * 1.02, C.gold); }
    b.box(0.2, 0.36, 2.6, x - 0.12, h1 + 0.3, z, C.gold);
  };

  // --- The lobby: the counter, the board, posters, a sofa --------------------------
  b.box(0.8, COUNTER_H - 0.05, 3.2, L.desk.x - 0.9, (COUNTER_H - 0.05) / 2, L.desk.z, C.woodRed);
  b.box(0.94, 0.05, 3.4, L.desk.x - 0.9, COUNTER_H - 0.025, L.desk.z, C.marble);
  b.box(0.82, 0.05, 3.22, L.desk.x - 0.9, 0.1, L.desk.z, C.gold);
  block(L.desk.x - 0.9, L.desk.z, 1.0, 3.4);
  b.box(0.2, 0.04, 0.14, L.desk.x - 0.9, COUNTER_H + 0.02, L.desk.z + 1.2, C.gold); sphere(0.06, C.gold, L.desk.x - 0.9, COUNTER_H + 0.07, L.desk.z + 1.2); // (a bell)
  b.box(0.06, 1.3, 1.9, -W / 2 + 0.03, 1.7, at('board').z, C.woodDark); b.box(0.04, 1.14, 1.74, -W / 2 + 0.06, 1.7, at('board').z, C.navy);
  for (let i = 0; i < 4; i++) b.box(0.01, 0.06, 1.2 - i * 0.18, -W / 2 + 0.09, 2.0 - i * 0.2, at('board').z, i ? C.cream : C.gold, { basic: true });
  put(face(1.2, 1.7, (g, w, h) => {
    g.fillStyle = '#1a0f18'; g.fillRect(0, 0, w, h); g.strokeStyle = C.gold; g.lineWidth = w * 0.03; g.strokeRect(w * 0.05, h * 0.04, w * 0.9, h * 0.92);
    g.fillStyle = C.gold; g.textAlign = 'center'; g.font = `700 ${h * 0.07}px ${SERIF}`; g.fillText('MIDNIGHT', w / 2, h * 0.17); g.fillText('MASQUERADE', w / 2, h * 0.25);
    g.font = `${h * 0.22}px system-ui`; g.fillText('🎭', w / 2, h * 0.52);
    g.font = `700 ${h * 0.05}px ${SERIF}`; g.fillText('THE MODU GRAND · 23:00', w / 2, h * 0.8); g.fillText('자정의 가면무도회', w / 2, h * 0.88);
  }), W / 2 - 0.02, 1.6, at('poster').z, onEast);
  // (a sofa and a palm, a rug, the hotel's sign over the counter)
  b.box(2.2, 0.4, 0.8, -3.8, 0.25, 20.3, C.velvet); b.box(2.2, 0.6, 0.2, -3.8, 0.6, 20.65, C.velvet); for (const s of [-1, 1]) b.box(0.2, 0.55, 0.8, -3.8 + s * 1.1, 0.35, 20.3, C.wineDark); block(-3.8, 20.3, 2.4, 1.0);
  cyl(0.28, 0.5, C.gold, 7.2, 0.25, 15.2, { r2: 0.22 }); for (let i = 0; i < 7; i++) b.box(0.08, 0.02, 0.9, 7.2, 1.0 + (i % 3) * 0.12, 15.2, C.leaf, { ry: i * 0.9, rx: 0.6 }); cyl(0.04, 0.6, C.woodDark, 7.2, 0.75, 15.2); block(7.2, 15.2, 0.6, 0.6);
  b.add(new THREE.PlaneGeometry(5, 3.6).rotateX(-Math.PI / 2), C.wine, 0, 0.005, 17.4); b.add(new THREE.PlaneGeometry(4.6, 3.2).rotateX(-Math.PI / 2), C.gold, 0, 0.007, 17.4); b.add(new THREE.PlaneGeometry(4.4, 3.0).rotateX(-Math.PI / 2), C.wine, 0, 0.009, 17.4);
  put(face(3.0, 0.62, words(C.wineDark, ['MODU GRAND HOTEL', 0.38, 0.4, C.gold, SERIF], ['모두 그랜드호텔 · 방탈출', 0.78, 0.22, C.cream])), W / 2 - 0.03, 2.7, L.desk.z, onEast);
  sconce(-W / 2 + 0.05, 2.3, 16, onWest); sconce(W / 2 - 0.05, 2.3, 20.5, onEast);

  // --- The cloakroom: three racks of coats, the hat shelf, the waltz chart --------------
  // The cloak check's desk, its bell and its ledger, where the clerk is not.
  b.box(2.6, 1.0, 0.7, at('checkdesk').x, 0.5, at('checkdesk').z, C.woodRed); b.box(2.7, 0.05, 0.8, at('checkdesk').x, 1.02, at('checkdesk').z, C.marble);
  b.box(0.5, 0.04, 0.36, at('checkdesk').x - 0.6, 1.06, at('checkdesk').z, C.navy); b.box(0.46, 0.01, 0.3, at('checkdesk').x - 0.6, 1.085, at('checkdesk').z, C.paper);
  sphere(0.06, C.gold, at('checkdesk').x + 0.7, 1.08, at('checkdesk').z); block(at('checkdesk').x, at('checkdesk').z, 2.8, 0.9);
  for (let i = 0; i < 10; i++) b.box(0.05, 0.08, 0.02, at('checkdesk').x - 1.2 + i * 0.27, 1.6, 13.85, C.brass); // (empty hooks for tags behind it)
  // The racks: a brass rail on two stands, eight coats on hangers each (what hangs is drawn by the models; here the look).
  const COAT = ['#2a2d38', '#5a3b2a', '#7a1f33', '#2e3f5c', '#3b3a3e', '#6b5a44', '#1f3a2e', '#8a6a4a'];
  const rack = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const rb = new Batch();
    rb.add(new THREE.CylinderGeometry(0.02, 0.02, 3.0, 8).rotateZ(Math.PI / 2), C.brass, 0, 1.75, 0);
    for (const s of [-1, 1]) { rb.add(new THREE.CylinderGeometry(0.025, 0.025, 1.75, 8), C.brass, s * 1.5, 0.875, 0); rb.box(0.06, 0.04, 0.6, s * 1.5, 0.02, 0, C.brass); }
    for (let i = 0; i < 8; i++) {
      const cx = -1.3 + i * 0.37, col = COAT[(i * 3 + Math.round(x)) & 7];
      rb.box(0.03, 0.1, 0.03, cx, 1.68, 0, C.woodDark); rb.box(0.36, 0.03, 0.03, cx, 1.62, 0, C.woodDark);
      rb.box(0.34, 1.0, 0.34, cx, 1.08, 0, col); rb.box(0.12, 0.3, 0.02, cx, 1.42, 0.17, '#1a1a1e'); // (the coat, its collar)
      rb.box(0.06, 0.08, 0.01, cx + 0.1, 1.5, 0.175, C.paper); // (its tag)
    }
    rb.flush(g); scene.add(g);
  };
  rack(at('coats').x, at('coats').z, onWest); block(at('coats').x, at('coats').z, 0.7, 3.2);
  rack(at('coats2').x, at('coats2').z, 0); block(at('coats2').x, at('coats2').z, 3.2, 0.6);
  rack(at('coats3').x, at('coats3').z, 0); block(at('coats3').x, at('coats3').z, 3.2, 0.6);
  // The hat shelf: three boards, top hats and a feathered one.
  for (const y of [0.9, 1.4, 1.9]) b.box(0.45, 0.04, 2.0, W / 2 - 0.25, y, at('hats').z, C.woodDark);
  for (let i = 0; i < 6; i++) { const y = [0.92, 1.42, 1.92][i % 3] + 0.02, z = at('hats').z - 0.6 + Math.floor(i / 3) * 1.0; cyl(0.15, 0.02, C.black, W / 2 - 0.26, y, z, { seg: 16 }); cyl(0.1, 0.22, i === 4 ? C.wine : C.black, W / 2 - 0.26, y + 0.12, z, { seg: 16 }); }
  block(W / 2 - 0.25, at('hats').z, 0.5, 2.0);
  // The waltz chart, framed: drawn by game/escape-masque-models.js when looked into; here a frame of feet.
  b.box(0.05, 1.2, 1.0, W / 2 - 0.03, 1.6, at('waltz').z, C.gold);
  put(face(0.86, 1.06, (g, w, h) => { g.fillStyle = '#f6eedb'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a20'; g.font = `700 ${h * 0.07}px ${SERIF}`; g.textAlign = 'center'; g.fillText('VALSE', w / 2, h * 0.1); for (let i = 0; i < 6; i++) { g.save(); g.translate(w * (0.3 + (i % 2) * 0.4), h * (0.25 + Math.floor(i / 2) * 0.24)); g.rotate((i % 2 ? 0.3 : -0.3)); g.beginPath(); g.ellipse(0, 0, w * 0.06, h * 0.07, 0, 0, Math.PI * 2); g.fill(); g.restore(); } }), W / 2 - 0.06, 1.6, at('waltz').z, onEast);
  // An umbrella stand, a mirror and a bench, a rug to the ballroom's door.
  cyl(0.22, 0.7, C.brass, at('umbrellas').x, 0.35, at('umbrellas').z, { seg: 14 }); for (let i = 0; i < 4; i++) cyl(0.015, 0.9, ['#1a1a1e', C.wine, C.navy, '#1a1a1e'][i], at('umbrellas').x - 0.08 + i * 0.05, 0.75, at('umbrellas').z, { seg: 6 }); block(at('umbrellas').x, at('umbrellas').z, 0.5, 0.5);
  b.box(0.04, 1.6, 0.9, -W / 2 + 0.03, 1.4, 12.0, C.gold); b.box(0.02, 1.46, 0.76, -W / 2 + 0.06, 1.4, 12.0, '#b8cad2'); b.box(0.4, 0.42, 1.2, -W / 2 + 0.3, 0.21, 12.0, C.velvet); block(-W / 2 + 0.3, 12.0, 0.5, 1.2);
  b.add(new THREE.PlaneGeometry(1.6, 6.5).rotateX(-Math.PI / 2), C.wine, 0, 0.006, 10.5);
  for (const z of [9, 12.5]) for (const s of [-1, 1]) sconce(s * (W / 2 - 0.05), 2.2, z, s < 0 ? onWest : onEast);

  // --- The ballroom --------------------------------------------------------------------------
  const H2 = HS[2];
  // (columns along both long walls, a gold cornice, panelled walls)
  for (const s of [-1, 1]) for (let z = 5.4; z > -11; z -= 3.3) {
    if (s < 0 && z < 4 && z > -9.6) continue; // (the balcony's own posts stand there)
    cyl(0.24, H2, C.marble, s * (W / 2 - 0.3), H2 / 2, z, { seg: 16 }); cyl(0.32, 0.3, C.gold, s * (W / 2 - 0.3), H2 - 0.15, z, { seg: 16 }); cyl(0.32, 0.2, C.gold, s * (W / 2 - 0.3), 0.1, z, { seg: 16 });
    block(s * (W / 2 - 0.3), z, 0.6, 0.6);
  }
  for (const s of [-1, 1]) b.box(0.3, 0.3, 18, s * (W / 2 - 0.15), H2 - 0.15, -2, C.gold);
  b.box(W, 0.3, 0.3, 0, H2 - 0.15, 6.85, C.gold); b.box(W, 0.3, 0.3, 0, H2 - 0.15, -10.85, C.gold);
  for (let z = 4; z > -10; z -= 3.3) for (const [y0, y1] of [[1.2, 3.2], [3.5, 5.4]]) b.box(0.02, y1 - y0, 2.4, W / 2 - 0.02, (y0 + y1) / 2, z - 1.65, C.ballWall2);
  windowAt(2.3); windowAt(-4.3);
  // The dance floor: marble tiles, alternate light and dark, gold edged; and the rose in the middle.
  const light = new THREE.MeshLambertMaterial({ map: marbleTex(false) }), darkM = new THREE.MeshLambertMaterial({ map: marbleTex(true) });
  const T = DANCE.tile, half = (DANCE.n * T) / 2;
  const tileGeo = new THREE.PlaneGeometry(T, T).rotateX(-Math.PI / 2);
  const lightTiles = [], darkTiles = [];
  for (let r = 0; r < DANCE.n; r++) for (let c = 0; c < DANCE.n; c++) ((r + c) % 2 ? darkTiles : lightTiles).push([DANCE.x - half + T * (c + 0.5), DANCE.z - half + T * (r + 0.5)]);
  for (const [list, m] of [[lightTiles, light], [darkTiles, darkM]]) {
    const im = new THREE.InstancedMesh(tileGeo, m, list.length);
    list.forEach(([x, z], i) => im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 0.012, z)));
    scene.add(im);
  }
  b.box(DANCE.n * T + 0.2, 0.02, 0.1, DANCE.x, 0.01, DANCE.z - half - 0.05, C.gold); b.box(DANCE.n * T + 0.2, 0.02, 0.1, DANCE.x, 0.01, DANCE.z + half + 0.05, C.gold);
  b.box(0.1, 0.02, DANCE.n * T + 0.2, DANCE.x - half - 0.05, 0.01, DANCE.z, C.gold); b.box(0.1, 0.02, DANCE.n * T + 0.2, DANCE.x + half + 0.05, 0.01, DANCE.z, C.gold);
  // (the rest of the floor: big pale squares with joints)
  for (let x = -7; x <= 7; x += 2) b.box(0.02, 0.003, 17.6, x, 0.004, -2, C.marbleVein);
  for (let z = 6; z > -11; z -= 2) b.box(W, 0.003, 0.02, 0, 0.004, z, C.marbleVein);
  // The chandelier: tiers of gold rings hung with crystal drops, candles on the rims, a chain to the ceiling.
  const ch = new THREE.Group(); ch.position.set(CHANDELIER.x, CHANDELIER.y, CHANDELIER.z);
  const cb = new Batch();
  cb.add(new THREE.CylinderGeometry(0.02, 0.02, H2 - CHANDELIER.y - 0.6, 6), C.gold, 0, (H2 - CHANDELIER.y) / 2 + 0.4, 0);
  cb.add(new THREE.CylinderGeometry(0.22, 0.3, 0.1, 16), C.gold, 0, H2 - CHANDELIER.y - 0.05, 0);
  for (const [y, r, n] of [[0.9, 0.35, 8], [0.5, 0.7, 12], [0.1, 1.05, 16]]) {
    cb.add(new THREE.TorusGeometry(r, 0.03, 6, 32).rotateX(Math.PI / 2), C.gold, 0, y, 0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r;
      cb.add(new THREE.OctahedronGeometry(0.045), C.crystal, x, y - 0.12, z, { basic: true, sy: 1.8 });
      cb.add(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4), C.crystal, x, y - 0.05, z, { basic: true });
      if (i % 2 === 0) { cb.add(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8), C.cream, x, y + 0.08, z); cb.add(new THREE.SphereGeometry(0.03, 8, 6), '#ffe9b0', x, y + 0.17, z, { basic: true }); }
    }
    for (let i = 0; i < 4; i++) cb.add(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6), C.gold, Math.sin(i * 1.57) * r * 0.5, y + 0.2, Math.cos(i * 1.57) * r * 0.5, { rx: Math.cos(i * 1.57) * 0.5, rz: -Math.sin(i * 1.57) * 0.5 });
  }
  cb.add(new THREE.SphereGeometry(0.16, 14, 10), C.gold, 0, -0.1, 0); cb.add(new THREE.OctahedronGeometry(0.1), C.crystal, 0, -0.34, 0, { basic: true, sy: 1.6 });
  cb.flush(ch); scene.add(ch);
  // (its rope runs from the ceiling's pulley north, over the stage, into the machine room)
  b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14).rotateX(Math.PI / 2), C.iron, CHANDELIER.x, H2 - 0.15, CHANDELIER.z);
  b.add(new THREE.CylinderGeometry(0.018, 0.018, -WALLS[2] + CHANDELIER.z, 6).rotateX(Math.PI / 2), '#c9b38a', CHANDELIER.x, H2 - 0.12, (CHANDELIER.z + WALLS[2]) / 2);
  // The stage: a low dais, the grand piano, chairs and stands, a harp and a double bass, the podium.
  const SX1 = -4.8, SX2 = 1.6, SZ1 = -11, SZ2 = -8.0;
  b.box(SX2 - SX1, 0.4, SZ2 - SZ1, (SX1 + SX2) / 2, 0.2, (SZ1 + SZ2) / 2, C.woodRed); b.box(SX2 - SX1 + 0.04, 0.05, 0.08, (SX1 + SX2) / 2, 0.38, SZ2, C.gold);
  block((SX1 + SX2) / 2, (SZ1 + SZ2) / 2 - 0.1, SX2 - SX1, SZ2 - SZ1 - 0.1);
  for (const s of [-1, 1]) { b.box(0.5, H2 - 0.4, 0.3, s < 0 ? SX1 + 0.25 : SX2 - 0.25, (H2 + 0.4) / 2, SZ1 + 0.2, C.wine); }
  b.box(SX2 - SX1, 0.6, 0.3, (SX1 + SX2) / 2, H2 - 0.6, SZ1 + 0.2, C.wine); b.box(SX2 - SX1, 0.08, 0.32, (SX1 + SX2) / 2, H2 - 0.92, SZ1 + 0.2, C.gold);
  // the grand piano, lid up
  b.box(1.5, 0.3, 1.0, -3.6, 1.05, -9.8, C.black); b.box(0.5, 0.3, 0.6, -2.8, 1.05, -9.4, C.black);
  for (const [lx, lz] of [[-4.2, -10.2], [-3.0, -10.2], [-2.7, -9.2]]) b.box(0.08, 0.6, 0.08, lx, 0.7, lz, C.black);
  b.box(1.4, 0.04, 0.9, -3.6, 1.55, -10.0, C.black, { rx: -0.55 }); b.box(0.02, 0.6, 0.02, -3.3, 1.3, -9.8, C.chrome, { rx: -0.2 });
  b.box(1.2, 0.04, 0.16, -3.6, 1.22, -9.3, C.white); for (let i = 0; i < 9; i++) b.box(0.03, 0.03, 0.09, -4.1 + i * 0.13, 1.25, -9.32, C.black);
  b.box(0.7, 0.06, 0.34, -3.6, 0.65, -8.9, C.black); for (const dx of [-0.3, 0.3]) b.box(0.05, 0.25, 0.05, -3.6 + dx, 0.52, -8.9, C.black);
  // chairs and stands
  for (const [x, z] of [[-1.6, -9.2], [-0.4, -9.6], [0.8, -9.3], [-1.0, -10.4], [0.4, -10.5]]) {
    b.box(0.4, 0.05, 0.4, x, 0.85, z + 0.3, C.black); b.box(0.4, 0.4, 0.04, x, 1.07, z + 0.5, C.black); for (const dx of [-0.17, 0.17]) b.box(0.03, 0.45, 0.03, x + dx, 0.62, z + 0.3, C.black);
    cyl(0.012, 0.9, C.black, x, 0.85, z - 0.1, { seg: 6 }); b.box(0.42, 0.3, 0.02, x, 1.35, z - 0.12, C.black, { rx: -0.3 }); b.box(0.36, 0.24, 0.01, x, 1.36, z - 0.105, C.paper, { rx: -0.3 });
  }
  // a harp, a double bass on its side stand, the conductor's podium
  b.box(0.06, 1.6, 0.06, 1.2, 1.2, -10.4, C.gold); b.box(0.06, 0.06, 0.9, 1.2, 2.0, -10.0, C.gold, { rx: 0.3 }); b.box(0.08, 1.4, 0.08, 1.2, 1.1, -9.6, C.gold, { rx: -0.25 });
  for (let i = 0; i < 7; i++) b.box(0.006, 1.2 - i * 0.12, 0.006, 1.2, 1.1 + i * 0.04, -10.3 + i * 0.1, C.cream);
  b.add(new THREE.SphereGeometry(0.32, 12, 10), C.woodRed, -4.4, 0.85, -8.6, { sy: 1.4, sz: 0.45 }); b.box(0.06, 1.0, 0.04, -4.4, 1.6, -8.6, C.black);
  b.box(0.7, 0.2, 0.7, -0.6, 0.5, -8.4, C.woodRed); cyl(0.02, 1.1, C.gold, -0.6, 0.95, -8.6, { seg: 6 }); b.box(0.5, 0.36, 0.03, -0.6, 1.45, -8.7, C.woodDark, { rx: -0.4 });
  // The champagne tower on its table, the empty tray beside it.
  b.box(1.4, 0.06, 0.9, at('tower').x, 0.78, at('tower').z, C.white); b.box(1.42, 0.72, 0.92, at('tower').x, 0.39, at('tower').z, C.white); block(at('tower').x, at('tower').z, 1.5, 1.0);
  for (let t = 0; t < 4; t++) { const n = 4 - t; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = at('tower').x + (i - (n - 1) / 2) * 0.14, z = at('tower').z + (j - (n - 1) / 2) * 0.14, y = 0.82 + t * 0.17; cyl(0.06, 0.07, C.glass, x, y + 0.12, z, { seg: 10, r2: 0.02 }); cyl(0.05, 0.03, '#f5e3a0', x, y + 0.13, z, { seg: 10, basic: true }); cyl(0.006, 0.08, C.glass, x, y + 0.04, z, { seg: 5 }); } }
  b.box(0.6, 0.72, 0.6, at('tray').x, 0.36, at('tray').z, C.white); cyl(0.26, 0.02, C.silver, at('tray').x, 0.74, at('tray').z, { seg: 20 }); block(at('tray').x, at('tray').z, 0.7, 0.7);
  // Round tables.
  round(at('table1').x, at('table1').z); round(at('table2').x, at('table2').z); round(at('table3').x, at('table3').z, 0.7, 3);
  // The ballroom's clock over the door, the wall sconces.
  b.box(1.1, 1.1, 0.08, at('clock').x, 3.6, WALLS[1] - 0.1, C.gold);
  const clock = put(face(1.0, 1.0, clockFace(25)), at('clock').x, 3.6, WALLS[1] - 0.15, Math.PI);
  for (let z = 3.8; z > -10; z -= 3.3) sconce(W / 2 - 0.05, 2.6, z - 1.65, onEast);
  // --- The VIP balcony up the stairs: its floor 2 m up over a solid base, a rail, a sofa, the fan picture.
  const BX = (BALCONY.x1 + BALCONY.x2) / 2, BZ = (BALCONY.z1 + BALCONY.z2) / 2, BW = BALCONY.x2 - BALCONY.x1, BL = BALCONY.z2 - BALCONY.z1;
  b.box(BW - 0.03, BALCONY.y, BL, BX + 0.015, BALCONY.y / 2, BZ, C.ballWall2); b.box(BW + 0.065, 0.12, BL + 0.04, BX + 0.0675, BALCONY.y - 0.07, BZ, C.gold); // (off the wall's skirting; the gold edge's top under the floor's)
  b.add(new THREE.PlaneGeometry(BW, BL).rotateX(-Math.PI / 2), C.wine, BX, BALCONY.y + 0.004, BZ);
  for (let z = BALCONY.z1 + 0.6; z < BALCONY.z2; z += 2.2) b.box(0.03, BALCONY.y - 0.2, 0.9, BALCONY.x2 + 0.02, BALCONY.y / 2, z + 0.6, C.gold); // (the base's panels)
  // the rail: gold posts and a top bar, along the balcony's east edge and its south end
  b.box(0.08, 0.06, BL, BALCONY.x2 - 0.04, BALCONY.y + 1.0, BZ, C.gold);
  for (let z = BALCONY.z1 + 0.15; z < BALCONY.z2; z += 0.3) b.box(0.03, 1.0, 0.03, BALCONY.x2 - 0.04, BALCONY.y + 0.5, z, C.gold);
  b.box(BALCONY.x2 - STAIR.x2, 0.06, 0.08, (BALCONY.x2 + STAIR.x2) / 2, BALCONY.y + 1.0, BALCONY.z2 - 0.04, C.gold);
  for (let x = STAIR.x2 + 0.15; x < BALCONY.x2; x += 0.3) b.box(0.03, 1.0, 0.03, x, BALCONY.y + 0.5, BALCONY.z2 - 0.04, C.gold);
  block(BALCONY.x2 + 0.05, BZ, 0.2, BL); block((BALCONY.x2 + STAIR.x2) / 2, BALCONY.z2, BALCONY.x2 - STAIR.x2, 0.2);
  // the stairs: red-carpeted steps up the west wall, a gold handrail on their open side
  const steps = 10;
  for (let i = 0; i < steps; i++) {
    const z = STAIR.z2 - ((i + 0.5) / steps) * (STAIR.z2 - STAIR.z1), y = ((i + 1) / steps) * BALCONY.y;
    b.box(STAIR.x2 - STAIR.x1, y, (STAIR.z2 - STAIR.z1) / steps, (STAIR.x1 + STAIR.x2) / 2, y / 2, z, C.ballWall2);
    b.box(STAIR.x2 - STAIR.x1 - 0.3, 0.02, (STAIR.z2 - STAIR.z1) / steps, (STAIR.x1 + STAIR.x2) / 2, y + 0.01, z, C.wine);
    if (z < STAIR.z2 - FOOT) b.box(0.03, 0.9, 0.03, STAIR.x2 - 0.04, y + 0.45, z, C.gold);
  }
  // (the handrail stops short of the foot: the stairs are stepped onto from the east there, past the guard)
  const railZ = STAIR.z2 - FOOT, railY = BALCONY.y * (STAIR.z2 - railZ) / (STAIR.z2 - STAIR.z1);
  b.box(0.06, 0.06, Math.hypot(railZ - STAIR.z1, BALCONY.y - railY) + 0.1, STAIR.x2 - 0.04, (railY + BALCONY.y) / 2 + 0.95, (STAIR.z1 + railZ) / 2, C.gold, { rx: Math.atan2(BALCONY.y - railY, railZ - STAIR.z1) });
  block(STAIR.x2 + 0.05, (STAIR.z1 + railZ) / 2, 0.2, railZ - STAIR.z1);
  // the opera glasses on a little stand at the rail, the VIP sofa, a planter, the fan picture on the wall
  const Y = BALCONY.y;
  cyl(0.03, 1.0, C.gold, at('glasses').x, Y + 0.5, at('glasses').z, { seg: 8 }); b.box(0.22, 0.03, 0.18, at('glasses').x, Y + 1.0, at('glasses').z, C.gold);
  for (const dz of [-0.04, 0.04]) b.add(new THREE.CylinderGeometry(0.03, 0.035, 0.12, 12).rotateZ(Math.PI / 2), C.black, at('glasses').x + 0.04, Y + 1.06, at('glasses').z + dz);
  b.box(0.8, 0.4, 2.0, at('vipsofa').x, Y + 0.25, at('vipsofa').z, C.velvet); b.box(0.2, 0.7, 2.0, at('vipsofa').x - 0.35, Y + 0.6, at('vipsofa').z, C.velvet); for (const s of [-1, 1]) b.box(0.8, 0.5, 0.2, at('vipsofa').x, Y + 0.35, at('vipsofa').z + s * 1.0, C.wineDark);
  block(at('vipsofa').x, at('vipsofa').z, 0.9, 2.2);
  cyl(0.3, 0.6, C.gold, at('planter').x, Y + 0.3, at('planter').z, { r2: 0.24 }); sphere(0.4, C.leaf, at('planter').x, Y + 0.9, at('planter').z); for (let i = 0; i < 5; i++) sphere(0.06, C.rose, at('planter').x + Math.sin(i * 1.3) * 0.3, Y + 0.95 + (i % 2) * 0.15, at('planter').z + Math.cos(i * 1.3) * 0.3);
  block(at('planter').x, at('planter').z, 0.7, 0.7);
  b.box(0.05, 1.3, 1.6, -W / 2 + 0.03, Y + 1.5, at('fans').z, C.gold);
  put(face(1.46, 1.16, (g, w, h) => { g.fillStyle = '#f6eedb'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2a20'; g.textAlign = 'center'; g.font = `italic 700 ${h * 0.08}px ${SERIF}`; g.fillText('The Language of the Fan', w / 2, h * 0.11); for (let i = 0; i < 6; i++) { const cx = w * (0.2 + (i % 3) * 0.3), cy = h * (0.38 + Math.floor(i / 3) * 0.38); g.fillStyle = ['#c8384f', '#2b6fd6', '#2f9a5a', '#7a3fc0', '#d4af37', '#3a2a20'][i]; g.beginPath(); g.moveTo(cx, cy + h * 0.08); g.arc(cx, cy + h * 0.08, h * 0.16, Math.PI * 1.15, Math.PI * 1.85); g.closePath(); g.fill(); } }), -W / 2 + 0.06, Y + 1.5, at('fans').z, onWest);
  // the glitter on the balcony floor, where someone stood in heeled shoes (shown brighter by the models)
  for (let i = 0; i < 4; i++) b.box(0.07, 0.003, 0.16, at('glitter').x + (i % 2) * 0.16 - 0.08, Y + 0.008, at('glitter').z + i * 0.32, '#e8d27a', { basic: true, ry: 0.2 });
  sconce(-W / 2 + 0.05, Y + 1.8, -7.5, onWest); sconce(-W / 2 + 0.05, Y + 1.8, 0.4, onWest);
  // A sign over the kitchen's door and the stage's name board.
  put(face(1.4, 0.36, words(C.wineDark, ['STAFF ONLY', 0.42, 0.42, C.gold, SERIF], ['직원 전용', 0.8, 0.24, C.cream])), DOOR_X[2], DOOR_H + 0.45, WALLS[2] + 0.08, 0, frameGroups[2]);
  put(face(1.4, 0.36, words(C.wineDark, ['BALLROOM', 0.42, 0.42, C.gold, SERIF], ['크리스탈 볼룸', 0.8, 0.24, C.cream])), DOOR_X[1], DOOR_H + 0.45, WALLS[1] + 0.08, 0, frameGroups[1]);
  put(face(1.4, 0.36, words(C.wineDark, ['CLOAKROOM', 0.42, 0.42, C.gold, SERIF], ['외투 보관소', 0.8, 0.24, C.cream])), DOOR_X[0], DOOR_H + 0.45, WALLS[0] + 0.08, 0, frameGroups[0]);

  // --- The kitchen -----------------------------------------------------------------------------
  b.add(new THREE.PlaneGeometry(W, 6).rotateX(-Math.PI / 2), '#b7bfc1', 0, 0.004, -14); for (let x = -7.5; x < 8; x += 0.5) b.box(0.01, 0.003, 6, x, 0.006, -14, '#8e979a');
  // the island and its cake (the cake itself: three tiers, roses on each; the models cut it)
  b.box(2.4, 0.86, 1.2, at('cake').x, 0.43, at('cake').z, C.steel); b.box(2.5, 0.05, 1.3, at('cake').x, 0.885, at('cake').z, C.chrome); block(at('cake').x, at('cake').z, 2.5, 1.3);
  cyl(0.4, 0.03, C.silver, at('cake').x, 0.925, at('cake').z, { seg: 24 });
  for (const [y, r, h] of [[0.94, 0.34, 0.24], [1.18, 0.25, 0.2], [1.38, 0.16, 0.18]]) { cyl(r, h, C.cake, at('cake').x, y + h / 2, at('cake').z, { seg: 24 }); for (let i = 0; i < 6; i++) sphere(0.035, C.rose, at('cake').x + Math.sin(i) * r, y + h - 0.01, at('cake').z + Math.cos(i) * r); }
  b.box(0.36, 0.02, 0.05, at('cake').x + 0.75, 0.92, at('cake').z + 0.2, C.chrome); b.box(0.12, 0.025, 0.04, at('cake').x + 0.5, 0.92, at('cake').z + 0.2, C.woodDark); // (the cake knife)
  // counters along the east wall with a sink, the drawer unit, the order spike; the stove and the tray shelf on the west
  b.box(0.64, 0.9, 4.0, W / 2 - 0.37, 0.45, -14.4, C.steel); b.box(0.74, 0.04, 4.0, W / 2 - 0.37, 0.92, -14.4, C.chrome); block(W / 2 - 0.35, -14.4, 0.75, 4.0);
  b.box(0.5, 0.06, 0.7, W / 2 - 0.4, 0.9, -13.8, '#6d777b'); cyl(0.02, 0.3, C.chrome, W / 2 - 0.15, 1.07, -13.8, { seg: 6 });
  for (let i = 0; i < 3; i++) { b.box(0.02, 0.22, 0.6, W / 2 - 0.72, 0.68 - i * 0.24, at('drawer').z, '#8f989c'); b.box(0.03, 0.03, 0.2, W / 2 - 0.74, 0.7 - i * 0.24, at('drawer').z, C.chrome); }
  b.box(0.04, 0.5, 0.36, W / 2 - 0.03, 1.5, at('spike').z, C.woodDark); cyl(0.006, 0.3, C.chrome, W / 2 - 0.12, 1.5, at('spike').z, { seg: 5 });
  for (let i = 0; i < 4; i++) b.box(0.01, 0.12, 0.1, W / 2 - 0.12, 1.4 + i * 0.03, at('spike').z + (i % 2) * 0.03, C.paper, { rz: 0.1 * i });
  b.box(1.0, 0.9, 1.4, at('stove').x, 0.45, at('stove').z, C.iron); b.box(1.0, 0.04, 1.4, at('stove').x, 0.92, at('stove').z, '#1d1e21');
  for (const [dx, dz] of [[-0.25, -0.35], [0.25, -0.35], [-0.25, 0.35], [0.25, 0.35]]) cyl(0.14, 0.02, '#2b2c30', at('stove').x + dx, 0.95, at('stove').z + dz, { seg: 16 });
  cyl(0.2, 0.25, C.chrome, at('stove').x - 0.25, 1.08, at('stove').z - 0.35, { seg: 16 }); cyl(0.16, 0.1, C.iron, at('stove').x + 0.25, 1.0, at('stove').z + 0.35, { seg: 16 });
  block(at('stove').x, at('stove').z, 1.1, 1.5);
  for (const y of [0.4, 0.9, 1.4, 1.9]) b.box(0.5, 0.04, 2.2, -W / 2 + 0.3, y, at('shelf').z, C.chrome);
  for (const dz of [-1.05, 1.05]) b.box(0.04, 2.0, 0.04, -W / 2 + 0.3, 1.0, at('shelf').z + dz, C.chrome);
  for (let i = 0; i < 6; i++) cyl(0.22, 0.015, C.silver, -W / 2 + 0.32, 0.43 + Math.floor(i / 3) * 0.5 + (i % 3) * 0.02, at('shelf').z - 0.5 + (i % 3) * 0.5, { seg: 20 });
  for (let i = 0; i < 8; i++) cyl(0.04, 0.12, C.glass, -W / 2 + 0.3, 1.48, at('shelf').z - 0.9 + i * 0.25, { seg: 8 });
  block(-W / 2 + 0.3, at('shelf').z, 0.6, 2.3);
  // a fridge, hanging pans on a rail along the north wall
  b.box(1.0, 2.1, 0.8, 4.2, 1.05, -16.5, C.chrome); b.box(0.03, 0.6, 0.04, 3.75, 1.3, -16.08, C.steel); block(4.2, -16.5, 1.1, 0.9);
  b.box(4.4, 0.04, 0.04, 0.8, 2.3, WALLS[3] + 0.15, C.steel); for (let i = 0; i < 6; i++) { cyl(0.15 - (i % 3) * 0.02, 0.03, C.iron, -0.9 + i * 0.7, 1.95, WALLS[3] + 0.2, { seg: 14, rx: Math.PI / 2 }); b.box(0.02, 0.3, 0.02, -0.9 + i * 0.7, 2.15, WALLS[3] + 0.2, C.iron); }
  for (const z of [-12.5, -15.5]) for (const s of [-1, 1]) b.box(0.06, 0.08, 1.6, s * (W / 2 - 0.05), 2.6, z, '#f6fbff', { basic: true });
  put(face(1.2, 0.3, words('#5e6770', ['MACHINE ROOM', 0.5, 0.42, '#ffffff'])), DOOR_X[3], DOOR_H + 0.3, WALLS[3] + 0.08, 0, frameGroups[3]);

  // --- The machine room --------------------------------------------------------------------------
  // The winch: a drum on a cast-iron frame, the rope up through the ceiling, a brake band.
  const WX = at('winch').x, WZ = at('winch').z;
  for (const s of [-1, 1]) { b.box(0.16, 1.4, 1.2, WX + s * 0.9, 0.7, WZ, C.iron); b.box(0.3, 0.12, 1.4, WX + s * 0.9, 0.06, WZ, C.iron); }
  b.add(new THREE.CylinderGeometry(0.42, 0.42, 1.6, 24).rotateZ(Math.PI / 2), '#8a6a3a', WX, 1.0, WZ);
  for (let i = 0; i < 12; i++) b.add(new THREE.TorusGeometry(0.43, 0.022, 6, 24).rotateY(Math.PI / 2), '#c9b38a', WX - 0.66 + i * 0.12, 1.0, WZ);
  for (const s of [-1, 1]) b.add(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 24).rotateZ(Math.PI / 2), C.iron, WX + s * 0.8, 1.0, WZ);
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 10).rotateZ(Math.PI / 2), C.steel, WX, 1.0, WZ);
  b.add(new THREE.CylinderGeometry(0.03, 0.03, HS[4] - 1.4, 8), '#c9b38a', WX, (HS[4] + 1.4) / 2, WZ - 0.4);
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 16).rotateZ(Math.PI / 2), C.iron, WX, HS[4] - 0.25, WZ - 0.4);
  block(WX, WZ, 2.1, 1.5);
  // The gear board on the east wall: an iron plate, three empty axles, the crank's own gear at the end.
  b.box(0.06, 1.4, 2.4, W / 2 - 0.03, 1.4, at('gears').z, '#2e3238'); b.box(0.04, 1.3, 2.3, W / 2 - 0.07, 1.4, at('gears').z, '#5a6068');
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8).rotateZ(Math.PI / 2), C.steel, W / 2 - 0.14, 1.2 + (i % 2) * 0.35, at('gears').z - 0.9 + i * 0.6);
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16).rotateZ(Math.PI / 2), C.brass, W / 2 - 0.12, 1.55, at('gears').z + 0.9);
  b.box(0.04, 0.5, 0.04, W / 2 - 0.18, 1.55, at('gears').z + 1.1, C.iron, { rx: 0.6 });
  // The cleat on the west wall with a coil of rope, the knot chart beside it, a toolbox, a ladder, a caged lamp.
  b.box(0.1, 0.12, 0.6, -W / 2 + 0.1, 1.2, at('cleat').z, C.iron); for (const dz of [-0.24, 0.24]) b.box(0.14, 0.06, 0.08, -W / 2 + 0.15, 1.2, at('cleat').z + dz, C.iron);
  b.add(new THREE.TorusGeometry(0.22, 0.05, 8, 18).rotateX(Math.PI / 2), '#c9b38a', -W / 2 + 0.4, 0.05, at('cleat').z + 0.2); b.add(new THREE.TorusGeometry(0.18, 0.05, 8, 18).rotateX(Math.PI / 2), '#c9b38a', -W / 2 + 0.4, 0.14, at('cleat').z + 0.2);
  b.box(0.04, 0.9, 0.7, -W / 2 + 0.03, 1.5, at('knots').z, C.woodDark);
  put(face(0.62, 0.82, (g, w, h) => { g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a5a3a'; g.lineWidth = w * 0.05; g.beginPath(); g.moveTo(w * 0.5, h * 0.1); for (let i = 0; i < 4; i++) { g.bezierCurveTo(w * 0.1, h * (0.2 + i * 0.18), w * 0.9, h * (0.25 + i * 0.18), w * 0.5, h * (0.3 + i * 0.18)); } g.stroke(); }), -W / 2 + 0.06, 1.5, at('knots').z, onWest);
  b.box(0.8, 0.35, 0.4, at('toolbox').x, 0.18, at('toolbox').z, C.rose); b.box(0.82, 0.04, 0.42, at('toolbox').x, 0.37, at('toolbox').z, '#8f2a20'); b.box(0.3, 0.06, 0.04, at('toolbox').x, 0.43, at('toolbox').z, C.iron); block(at('toolbox').x, at('toolbox').z, 0.9, 0.5);
  for (const s of [-1, 1]) b.box(0.05, 3.4, 0.05, 2.6 + s * 0.22, 1.7, -20.9, C.steel); for (let i = 0; i < 10; i++) b.box(0.44, 0.03, 0.04, 2.6, 0.3 + i * 0.32, -20.9, C.steel);
  b.box(0.18, 0.24, 0.16, -3, 2.6, WALLS[3] - 0.12, '#fff2c0', { basic: true }); for (let i = 0; i < 3; i++) b.box(0.2, 0.01, 0.18, -3, 2.5 + i * 0.1, WALLS[3] - 0.12, C.iron);
  for (let x = -6; x < 7; x += 3) b.box(0.08, 0.08, 4.0, x, HS[4] - 0.08, -19, C.iron); // (beams)

  b.flush(scene);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // --- People: the dancers, the doormen, the musicians ---------------------------------------
  const state = { open: [false, false, false, false], pass: { ball: false, vip: false, staff: false }, guests: null, swap: 0, fixed: false, out: false, min: 25 };
  // The dancers: five pairs going round the floor. Their looks (mask, plume) come from the game
  // (state.guests: [{ feather, mask, ... }]); until then a pretty spread.
  const DRESS = [
    { model: 'suit-charcoal', pants: 'charcoal', shoes: 'black', hair: 'black', hairStyle: 'short', skin: 'light' },
    { model: 'dress-floral-navy', pants: 'navy', shoes: 'burgundy', hair: 'chestnut', hairStyle: 'bob', skin: 'fair' },
    { model: 'suit-navy', pants: 'navy', shoes: 'black', hair: 'espresso', hairStyle: 'crop', skin: 'tan' },
    { model: 'dress-teahouse', pants: 'black', shoes: 'red', hair: 'black', hairStyle: 'pony', skin: 'light' },
    { model: 'suit-charcoal', pants: 'black', shoes: 'brown', hair: 'ash', hairStyle: 'short', skin: 'warm' },
    { model: 'dress-floral-yellow', pants: 'cream', shoes: 'tan', hair: 'caramel', hairStyle: 'bob', skin: 'fair' },
    { model: 'suit-navy', pants: 'charcoal', shoes: 'black', hair: 'black', hairStyle: 'crop', skin: 'deep' },
    { model: 'dress-floral-navy', pants: 'navy', shoes: 'pink', hair: 'rose', hairStyle: 'pony', skin: 'light' },
    { model: 'suit-charcoal', pants: 'charcoal', shoes: 'burgundy', hair: 'espresso', hairStyle: 'short', skin: 'tan' },
    { model: 'dress-teahouse', pants: 'black', shoes: 'black', hair: 'chestnut', hairStyle: 'bob', skin: 'warm' },
  ];
  const FEATHERS = Object.keys(FEATHER_HEX);
  const DYE = { black: 'black', chestnut: 'brown', espresso: 'brown', ash: 'ash', caramel: 'blonde', rose: 'pink' };
  const dancers = DRESS.map((look, i) => {
    const ch = createCharacter({ ...look, dye: DYE[look.hair] });
    const holder = new THREE.Group();
    ch.addProp('head', holder);
    ch.root.userData.ch = ch; ch.root.userData.mask = holder;
    scene.add(ch.root);
    return ch.root;
  });
  const dress = (i, g) => { const holder = dancers[i].userData.mask; holder.clear(); holder.add(makeMask(MASK_HEX[g?.mask || (i % 3 ? 'silver' : 'gold')], FEATHER_HEX[g?.feather || FEATHERS[i % 5]])); };
  dancers.forEach((_, i) => dress(i, null));
  let dressed = null;
  // The people at the doors: a doorman in tails, the balcony's guard, the kitchen's head waiter; three musicians.
  const standing = (look, x, z, ry, hat) => {
    const ch = createCharacter({ ...look, dye: DYE[look.hair] });
    ch.root.position.set(x, 0, z); ch.root.rotation.y = ry;
    if (hat) ch.addProp('head', hat);
    scene.add(ch.root);
    return ch;
  };
  const tophat = () => { const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color: '#16151a' }); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.42, 16), m); c.position.y = 0.52; const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 18), m); brim.position.y = 0.32; const band = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.262, 0.07, 16), new THREE.MeshLambertMaterial({ color: C.wine })); band.position.y = 0.36; g.add(c, brim, band); return g; };
  const doorman = standing({ model: 'suit-charcoal', pants: 'black', shoes: 'black', hair: 'black', hairStyle: 'short', skin: 'tan' }, at('doorman').x, at('doorman').z, 0, tophat());
  const guard = standing({ model: 'suit-navy', pants: 'navy', shoes: 'black', hair: 'espresso', hairStyle: 'crop', skin: 'light' }, at('guard').x, at('guard').z, Math.PI / 2);
  guard.addProp('head', makeMask(MASK_HEX.black, null));
  const cook = standing({ model: 'shirt-white', pants: 'black', shoes: 'black', hair: 'black', hairStyle: 'short', skin: 'warm' }, at('cook').x, at('cook').z, 0);
  const musicians = [[-1.6, -9.0], [-0.4, -9.4], [0.8, -9.1]].map(([x, z], i) => standing({ model: i === 1 ? 'dress-floral-navy' : 'suit-charcoal', pants: 'black', shoes: 'black', hair: ['black', 'chestnut', 'ash'][i], hairStyle: ['short', 'bob', 'crop'][i], skin: ['light', 'fair', 'tan'][i] }, x, z + 0.0, 0));
  musicians.forEach((m) => { m.root.position.y = 0.4; });
  // Where they stand in the way (off when let by).
  block(at('doorman').x - 1.3, WALLS[1] + 0.45, DOOR_W, 0.5, () => state.pass.ball);
  block(STAIR.x2 + 0.2, STAIR.z2 - FOOT / 2, 0.4, FOOT + 0.2, () => state.pass.vip); // (the guard, at the stairs' open foot)
  block(DOOR_X[2], WALLS[2] + 0.45, DOOR_W, 0.5, () => state.pass.staff);
  const stepAside = (ch, x, z, dx) => { ch.root.position.x = x + dx; ch.root.position.z = z; };

  // --- What moves --------------------------------------------------------------------------------
  // The machine room's door, locked; the others are open doorways.
  const doorMat = new THREE.MeshLambertMaterial({ color: '#5e6770' });
  const mHinge = new THREE.Group(); mHinge.position.set(DOOR_X[3] - DOOR_W / 2, 0, WALLS[3]);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.08), doorMat); leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0); mHinge.add(leaf);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshLambertMaterial({ color: C.brass })); knob.position.set(DOOR_W - 0.18, 1.0, 0.07); mHinge.add(knob);
  scene.add(mHinge);
  block(DOOR_X[3], WALLS[3], DOOR_W, 0.3, () => state.open[3]);
  let mineZone = 0, t = 0, mA = 0;
  const zoneOf = (z) => ZONES.findIndex(([z1, z2]) => z >= z1 && z < z2);
  function tick(dt, pos) {
    t += dt;
    if (pos) {
      const mine = mineZone = Math.max(0, zoneOf(pos.z));
      lids.forEach((m, i) => { m.visible = i !== mine; });
      faceGroups.forEach((g, i) => { g.visible = i === mine; });
    }
    if (state.guests !== dressed) { dressed = state.guests; dancers.forEach((_, i) => dress(i, dressed?.[i])); }
    if (clock.userData.min !== state.min) { clock.userData.min = state.min; clock.userData.redraw(clockFace(state.min)); }
    // The waltz: five pairs round the floor, each pair turning about itself as it goes.
    const R = 2.5, speed = state.out ? 0 : 0.18;
    dancers.forEach((g, i) => {
      const pair = Math.floor(i / 2), side = i % 2 ? 1 : -1;
      const a = t * speed + (pair / 5) * Math.PI * 2, spin = t * 1.6 + pair;
      const cx = DANCE.x + Math.sin(a) * R, cz = DANCE.z + Math.cos(a) * R;
      g.position.set(cx + Math.sin(spin) * 0.36 * side, 0, cz + Math.cos(spin) * 0.36 * side);
      g.rotation.y = spin + (side > 0 ? Math.PI : 0) + Math.PI / 2;
      g.userData.ch.animate(dt, state.out ? 0 : 0.25);
    });
    stepAside(doorman, at('doorman').x, at('doorman').z, state.pass.ball ? 0.8 : 0);
    stepAside(guard, at('guard').x, at('guard').z, state.pass.vip ? 0.9 : 0);
    stepAside(cook, at('cook').x, at('cook').z, state.pass.staff ? 1.2 : 0);
    for (const ch of [doorman, guard, cook, ...musicians]) ch.animate(dt, 0);
    mA += ((state.open[3] ? 1 : 0) - mA) * Math.min(1, dt * 4); mHinge.rotation.y = -mA * 1.7;
    // The chandelier sways a little until it is tied off.
    ch.rotation.z = state.fixed ? 0 : Math.sin(t * 0.9) * 0.012;
    ch.rotation.x = state.fixed ? 0 : Math.cos(t * 0.7) * 0.01;
    ch.updateMatrix(); ch.matrixAutoUpdate = true;
  }
  tick(0.01, { x: 0, z: 18 });

  // The floor's height: the balcony and its stairs are up.
  const floorAt = (x, z) => {
    if (x >= BALCONY.x1 && x <= BALCONY.x2 && z >= BALCONY.z1 && z <= BALCONY.z2) return BALCONY.y;
    if (x >= STAIR.x1 && x <= STAIR.x2 && z > STAIR.z1 && z <= STAIR.z2) return BALCONY.y * (STAIR.z2 - z) / (STAIR.z2 - STAIR.z1);
    return 0;
  };
  const visitors = [{ x: -3.0, z: 19.6, ry: Math.PI }, { x: 1.6, z: 20.2, ry: Math.PI }];
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => x > W / 2 - 0.3 || x < -W / 2 + 0.3 || z < ZONES[mineZone][0] + 0.3 || z > ZONES[mineZone][1] - 0.3,
    floorAt,
    clerk: { x: L.desk.x, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors },
    tick,
    escape: { layout: L, set(next) { for (const k in next) if (next[k] !== undefined) state[k] = next[k]; } },
    dancers, // (for the tests and the room's own UI: who is where)
  };
}
