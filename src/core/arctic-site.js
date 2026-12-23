// The Rovaniemi special's rooms (core/arctic.js has the rules, game/arctic.js
// the play): built by core/interior.js, in the room builder's download.
//   buildAirDesk  MODU AIR's Rovaniemi desk at Gimpo Airport: the ticket
//                 counter, a departures board and benches, then the way
//                 out in order: ① check-in ② security (a belt through the
//                 X-ray) ③ passport control ④ gate N1 (Yozi 12-23 "출입국
//                 절차도 간단하게"; the play is game/arctic-border.js).
//   buildArctic   Santa Claus Village, Rovaniemi (first a made-up North
//                 Pole): snow under the aurora and the
//                 stars, the MODU AIR plane you came on, a frozen lake with
//                 fishing holes, a campfire with log benches, the Igloo
//                 Café, the elf grandpa's fish and bait stall, Santa's log
//                 house (walk in: tree, presents, fireplace and stockings,
//                 wreath and lights, his armchair) and a few animals.
// A made-up place, not a map: merged by colour (Batch), a few dozen draw calls.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { canvasTex } from './three-kit.js';
import { COUNTER_H } from './counter-face.js';
import { buildTree, XMAS_PIECES } from './xmas-decor.js';
import { planeGeometry } from '../game/gimpo-site.js';
import { postHouse, giftHouse, xmasHouse, officeHouse } from './arctic-houses.js';
import { buildAirport } from './arctic-airport.js';
import { snowGround, lanternPillar, lightString, snowfall } from './arctic-glow.js';

export const ROOM_AIRDESK = { w: 30, d: 12, h: 5 };
const AIR_LINE = 1.2, AIR_SECURITY = 4.5, AIR_PASSPORT = 9.5, AIR_GATE = 13.9; // (the desk's steps, west to east on one line)
export const ROOM_ARCTIC = { w: 90, d: 80, h: 30 };
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const PLANE = { len: 22.3, span: 17.9, h: 5.9 }; // Gimpo's MODU AIR planes (districts/gimpo.json)
const box4 = (x, z, sx, sz) => ({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });

const sign = (w, h, draw) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true });
function textSign(text, sub, { bg = '#1f3c5a', fg = '#ffffff', w = 512, h = 160 } = {}) {
  return sign(w, h, (g) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect?.(4, 4, w - 8, h - 8, 22); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.round(h * (sub ? 0.36 : 0.5))}px ${FONT}`; g.fillText(text, w / 2, sub ? h * 0.38 : h / 2, w - 30);
    if (sub) { g.font = `700 ${Math.round(h * 0.2)}px ${FONT}`; g.globalAlpha = 0.85; g.fillText(sub, w / 2, h * 0.76, w - 30); }
  });
}
const plane = (mat, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; return m; };

// ---- MODU AIR desk ---------------------------------------------------------
export function buildAirDesk(store, ROOM = ROOM_AIRDESK, EXIT = { x: 0, z: ROOM.d / 2 - 0.9 }) {
  const { w, d, h } = ROOM;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9f1fa');
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfd9e6, 2.1));
  const colliders = [];
  const block = (x, z, sx, sz) => colliders.push(box4(x, z, sx, sz));
  const b = new Batch();
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#d9dee6');
  for (let i = -3; i <= 3; i++) b.box(0.04, 0.005, d, i * 2.6, 0.003, 0, '#c4cad3'); // floor tile lines
  for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(d, h), '#f4f7fb', s * w / 2, h / 2, 0, { ry: -s * Math.PI / 2 });
  b.add(new THREE.PlaneGeometry(w, h), '#f4f7fb', 0, h / 2, -d / 2);
  b.add(new THREE.PlaneGeometry(w, h), '#f4f7fb', 0, h / 2, d / 2, { ry: Math.PI });
  b.box(w, 0.4, 0.05, 0, 0.2, -d / 2 + 0.03, '#2f8fe0'); // a blue band along the counter wall
  // The counter: white with a blue front, the clerk behind it.
  const cz = -d / 2 + 2.2, cx = -3;
  b.box(5, COUNTER_H, 0.8, cx, COUNTER_H / 2, cz, '#f7f8fa');
  b.box(5.02, 0.18, 0.82, cx, COUNTER_H - 0.2, cz, '#2f8fe0');
  for (const s of [-1.4, 1.4]) b.box(0.5, 0.35, 0.4, cx + s, COUNTER_H + 0.18, cz, '#273038'); // the screens
  block(cx, cz, 5, 0.8);
  // Queue posts with a blue belt.
  for (const x of [cx - 2.4, cx + 2.4]) for (const z of [cz + 1.6, cz + 3.4]) b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), '#9aa3ad', x, 0.48, z);
  for (const x of [cx - 2.4, cx + 2.4]) b.box(0.04, 0.06, 1.8, x, 0.9, cz + 2.5, '#2f74c0');
  // Benches: in the hall, and at the gate.
  const seats = [];
  for (const [x, z] of [[-11.5, 3.6], [-7.5, 3.6], [12.2, 4.2]]) {
    b.box(2.6, 0.08, 0.6, x, 0.42, z, '#2f8fe0');
    b.box(2.6, 0.4, 0.06, x, 0.65, z + 0.3, '#2f8fe0');
    for (const k of [-0.8, 0, 0.8]) seats.push({ x: x + k, z: z - 0.05, y: 0, ry: Math.PI, stand: [x + k, z - 0.8] });
    block(x, z + 0.1, 2.6, 0.7);
  }
  // Self check-in kiosks on the west side, and suitcases waiting.
  for (const x of [-12.6, -11, -9.4]) {
    b.box(0.6, 1.1, 0.4, x, 0.55, cz, '#e7ebf0');
    b.box(0.62, 0.5, 0.08, x, 1.35, cz + 0.05, '#273038', { rx: -0.25 });
    b.box(0.5, 0.38, 0.02, x, 1.36, cz + 0.11, '#6db8f2', { rx: -0.25 });
    block(x, cz, 0.6, 0.5);
  }
  for (const [x, z, c, h2] of [[-13.4, 2.9, '#c8102e', 0.75], [-9.5, 2.6, '#2f6b3f', 0.6], [10.4, 4.3, '#e0a72e', 0.7]]) {
    b.box(0.5, h2, 0.3, x, h2 / 2 + 0.06, z, c);
    b.box(0.26, 0.3, 0.03, x, h2 + 0.18, z - 0.1, '#8b939c');
  }
  // ② Security and ③ passport control: glass walls across the hall, each with
  // a sliding door on the one line (z = BZ) that opens once you are through.
  const BZ = AIR_LINE, half = 1, doors = [];
  const glass = new THREE.MeshLambertMaterial({ color: '#bfe0f5', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false });
  for (const x of [AIR_SECURITY, AIR_PASSPORT]) {
    for (const [z0, z1] of [[-d / 2, BZ - half], [BZ + half, d / 2]]) {
      const len = z1 - z0, zc = (z0 + z1) / 2, g = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.5, len), glass);
      g.position.set(x, 1.25, zc);
      scene.add(g);
      b.box(0.1, 0.1, len, x, 2.52, zc, '#8fa0b2');
      b.box(0.1, 0.12, len, x, 0.06, zc, '#8fa0b2');
      block(x, zc, 0.16, len);
    }
    // The gate frame: like a walk-through detector, with a light on top.
    for (const s of [-1, 1]) b.box(0.5, 2.6, 0.14, x, 1.3, BZ + s * (half + 0.02), '#dfe5ec');
    b.box(0.5, 0.3, half * 2 + 0.3, x, 2.7, BZ, '#dfe5ec');
    const lamp = new THREE.MeshBasicMaterial({ color: '#e2483d' }), light = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 1.5), lamp);
    light.position.set(x, 2.7, BZ);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.4, half * 2), glass.clone());
    leaf.material.color.set('#6db8f2'); leaf.material.opacity = 0.5;
    leaf.position.set(x, 1.2, BZ);
    scene.add(light, leaf);
    const door = { x, leaf, lamp, z: BZ, wide: half * 2, open: false, k: 0 };
    colliders.push({ ...box4(x, BZ, 0.16, half * 2), off: () => door.open });
    doors.push(door);
  }
  // The belt through the X-ray, beside the security door; its officer behind it.
  const bz = BZ - 2.1, belt = { z: bz, x0: AIR_SECURITY - 1.9, x1: AIR_SECURITY + 2.9, y: 0.82 };
  const bl = belt.x1 - belt.x0, bc = (belt.x0 + belt.x1) / 2;
  b.box(bl, 0.12, 0.8, bc, 0.72, bz, '#2b3036');
  for (const s of [-1, 1]) b.box(bl, 0.1, 0.05, bc, 0.76, bz + s * 0.42, '#aab4bf');
  for (let i = 0; i < 5; i++) b.box(0.08, 0.68, 0.7, belt.x0 + 0.2 + i * (bl - 0.4) / 4, 0.34, bz, '#8b939c');
  b.box(1.5, 0.3, 1, AIR_SECURITY, 1.62, bz, '#e7ebf0');
  for (const s of [-1, 1]) b.box(1.5, 1.7, 0.1, AIR_SECURITY, 0.92, bz + s * 0.5, '#e7ebf0');
  b.box(1.52, 0.12, 0.02, AIR_SECURITY, 1.5, bz + 0.56, '#2f8fe0');
  for (const s of [-1, 1]) b.box(0.02, 0.6, 0.86, AIR_SECURITY + s * 0.72, 1.12, bz, '#39434d'); // rubber curtains
  block(bc, bz, bl, 1);
  const tray = new THREE.Group(), tb = new Batch();
  tb.box(0.75, 0.08, 0.55, 0, 0.04, 0, '#7f8a96');
  tb.box(0.5, 0.3, 0.3, 0, 0.22, 0, '#c8102e');
  tb.box(0.2, 0.06, 0.05, 0, 0.4, 0, '#3a2a20');
  tb.flush(tray);
  tray.position.set(belt.x0 + 0.5, belt.y, bz);
  tray.visible = false;
  scene.add(tray);
  // The passport booth: a glass-fronted counter beside its door.
  const pz = BZ - 2.15;
  b.box(1.5, 1.05, 1.7, AIR_PASSPORT, 0.525, pz, '#24476b');
  b.box(1.6, 0.06, 1.8, AIR_PASSPORT, 1.08, pz, '#e7ebf0');
  b.box(0.06, 0.34, 0.5, AIR_PASSPORT - 0.35, 1.3, pz + 0.45, '#273038'); // its screen
  b.box(1.7, 0.12, 1.9, AIR_PASSPORT, 2.62, pz, '#24476b');
  block(AIR_PASSPORT, pz, 1.6, 1.8);
  // The floor's blue line, along the four steps.
  b.box(AIR_GATE - 1, 0.006, 0.22, (AIR_GATE + 1) / 2, 0.006, BZ, '#2f8fe0');
  b.box(0.22, 0.006, BZ - (cz + 1.2), 1, 0.006, (BZ + cz + 1.2) / 2, '#2f8fe0');
  // The gate's window onto the apron: the plane waiting at dusk.
  const view = sign(1024, 384, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 260); sky.addColorStop(0, '#27407a'); sky.addColorStop(0.65, '#e59a7c'); sky.addColorStop(1, '#f7d6a4');
    g.fillStyle = sky; g.fillRect(0, 0, 1024, 260); g.fillStyle = '#5b6470'; g.fillRect(0, 260, 1024, 124);
    g.fillStyle = '#39485e'; for (let i = 0; i < 26; i++) g.fillRect(i * 40, 246 - ((i * 37) % 26), 34, 40); // the city along the field
    g.fillStyle = '#f4d35e'; g.fillRect(0, 344, 1024, 5);
    g.fillStyle = '#3b434d'; g.fillRect(392, 280, 10, 40); g.fillRect(700, 280, 10, 40); for (const x of [397, 705]) { g.beginPath(); g.arc(x, 322, 15, 0, 7); g.fill(); }
    g.fillStyle = '#f7f9fb'; g.beginPath(); g.moveTo(190, 236); g.quadraticCurveTo(230, 192, 330, 190); g.lineTo(800, 190); g.lineTo(884, 92); g.lineTo(926, 92); g.lineTo(900, 214); g.quadraticCurveTo(860, 272, 740, 280); g.lineTo(290, 280); g.quadraticCurveTo(212, 272, 190, 236); g.fill();
    g.fillStyle = '#2f8fe0'; g.beginPath(); g.moveTo(812, 178); g.lineTo(884, 92); g.lineTo(926, 92); g.lineTo(908, 178); g.fill(); g.fillRect(222, 250, 640, 9);
    g.fillStyle = '#2b3a4c'; for (let i = 0; i < 15; i++) g.fillRect(330 + i * 30, 212, 14, 18); g.beginPath(); g.moveTo(226, 214); g.lineTo(276, 202); g.lineTo(276, 220); g.lineTo(218, 226); g.fill();
    g.fillStyle = '#d5dce4'; g.beginPath(); g.moveTo(470, 258); g.lineTo(640, 258); g.lineTo(700, 326); g.lineTo(664, 326); g.fill();
    g.fillStyle = '#1f3c5a'; g.font = `800 26px ${FONT}`; g.fillText('MODU AIR', 640, 246);
  });
  const vx = (AIR_PASSPORT + w / 2) / 2;
  scene.add(plane(view, 4.8, 1.8, vx, 2.0, -d / 2 + 0.05));
  for (const s of [-1, 0, 1]) b.box(0.07, 1.9, 0.08, vx + s * 2.4, 2, -d / 2 + 0.07, '#e7ebf0');
  for (const s of [-1, 1]) b.box(4.9, 0.09, 0.08, vx, 2 + s * 0.92, -d / 2 + 0.07, '#e7ebf0');
  // Gate N1 on the east wall, at the end of the line.
  b.box(0.1, 2.6, 2.4, w / 2 - 0.05, 1.3, BZ, '#2f8fe0');
  b.box(0.12, 2.3, 2.0, w / 2 - 0.08, 1.15, BZ, '#bfe3ff');
  b.flush(scene);
  // Signs: over the counter, the departures board, each step, and the way out.
  scene.add(plane(textSign('① CHECK-IN ✈ ROVANIEMI', '체크인 · 모두에어 로바니에미 특별편', { w: 1024, h: 200 }), 7, 1.37, cx, 3.4, -d / 2 + 0.06));
  const board = sign(512, 256, (g) => {
    g.fillStyle = '#0d1420'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#9fc4e4'; g.font = `700 30px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('DEPARTURES 출발', 24, 34);
    g.fillStyle = '#ffd84a'; g.font = `800 38px ui-monospace, Menlo, monospace`;
    g.fillText('MA 1225  ROVANIEMI', 24, 100);
    g.fillStyle = '#7fe08a'; g.font = `700 32px ${FONT}`;
    g.fillText('GATE N1  · BOARDING', 24, 156);
    g.fillStyle = '#ffffff'; g.font = `700 26px ${FONT}`;
    g.fillText('~12/31 · 왕복 Round trip', 24, 214);
  });
  scene.add(plane(board, 3.2, 1.6, -11, 3.1, -d / 2 + 0.06));
  const step = (text, sub, x) => {
    scene.add(plane(textSign(text, sub, { bg: '#2f8fe0', w: 640 }), 3, 0.75, x - 0.27, 3.3, BZ, -Math.PI / 2));
    scene.add(plane(textSign('EXIT', '나가는 곳', { bg: '#2f7d4f', w: 640 }), 3, 0.75, x + 0.27, 3.3, BZ, Math.PI / 2));
  };
  step('② SECURITY', '보안검색', AIR_SECURITY);
  step('③ PASSPORT', '출국심사', AIR_PASSPORT);
  scene.add(plane(textSign('④ GATE N1', '로바니에미행 탑승구', { bg: '#2f8fe0', w: 640 }), 3, 0.75, w / 2 - 0.15, 3.1, BZ, -Math.PI / 2));
  const gate = { x: AIR_GATE, z: BZ, ry: -Math.PI / 2 };
  return {
    scene, products: [], colliders, seats, clerk: { x: cx, z: cz - 0.75, y: 0, ry: 0 }, trainer: null, barkeep: null, turntable: null, tv: null,
    room: ROOM, exit: EXIT, noExit: false, stations: {}, animate: () => {},
    camBlocked: (x, z) => Math.abs(x) > w / 2 - 0.3 || Math.abs(z) > d / 2 - 0.3,
    airDesk: {
      counter: { x: cx, z: cz + 1.1 }, gate, doors, belt, tray,
      security: { x: AIR_SECURITY - 1.1, z: BZ }, passport: { x: AIR_PASSPORT - 1.3, z: BZ },
      officers: [{ x: AIR_SECURITY + 1.7, z: bz - 0.95, ry: 0 }, { x: AIR_PASSPORT + 0.25, y: 0.5, z: pz, ry: -Math.PI / 2 }],
    },
  };
}

// ---- The North Pole ------------------------------------------------------------
// Where things stand (room metres; the plane at the south, Santa's house at the north).
// Santa Claus Village in feel (Yozi 12-23 "대충 느낌만 살려", no map): the
// square on the Arctic Circle line with the big tree and the signpost, Santa's
// office to the north (walk in), the main post office and the gift shops
// beside it, the ice-fishing pond to the west, the reindeer sleigh track to
// the south-east, the plane at the south.
export const SLEIGH_SPEED = 0.18; // radians a second round the track (a lap in ~35 s)
export const ARCTIC_LAYOUT = {
  lake: { x: -28, z: -6, r: 9 },
  holes: Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 + 0.3; return { x: -28 + Math.cos(a) * 5.6, z: -6 + Math.sin(a) * 5.6 }; }),
  square: { x: 0, z: 2, r: 11 },
  circleZ: 12, // the Arctic Circle line, west to east
  tree: { x: 0, z: 0 },
  signpost: { x: 10.5, z: 15 },
  fire: { x: -30, z: 18 },
  igloo: { x: 28, z: 6, r: 4.6 },
  stall: { x: 14, z: 22 },
  wrap: { x: 31, z: -7 },
  cabin: { x: 0, z: -24, w: 12, d: 9, h: 3.6 },
  post: { x: -19, z: -23, w: 10, d: 7, h: 4 },
  shops: [{ x: 16, z: -24, w: 7, d: 6, h: 3.4 }, { x: 27, z: -24, w: 7, d: 6, h: 3.4 }],
  track: { x: 28, z: 25, rx: 8, rz: 4.5 },
  plane: { x: -14, z: 32 },
  exit: { x: -7.6, z: 33.2 },
  airport: { x: 5, z: 30.5, w: 13, d: 9, h: 3.6 }, // the log terminal, its front to the village
  entry: { x: 5.2, z: 32.4, ry: Math.PI }, // inside it, the front door ahead
};

function snowBlockTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#f4f8fc'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#c9d8e8'; g.lineWidth = 5;
    for (let r = 0; r < 4; r++) {
      g.beginPath(); g.moveTo(0, r * 64); g.lineTo(256, r * 64); g.stroke();
      for (let c = 0; c < 4; c++) { const x = c * 64 + (r % 2) * 32; g.beginPath(); g.moveTo(x, r * 64); g.lineTo(x, r * 64 + 64); g.stroke(); }
    }
  }, { repeat: [4, 2] });
}
export function auroraTexture() {
  return canvasTex(512, 128, (g, w, h) => {
    const grd = g.createLinearGradient(0, h, 0, 0);
    grd.addColorStop(0, 'rgba(80,255,170,0.0)');
    grd.addColorStop(0.15, 'rgba(80,255,170,0.85)');
    grd.addColorStop(0.55, 'rgba(60,220,200,0.35)');
    grd.addColorStop(1, 'rgba(170,90,255,0.0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(200,255,230,${0.05 + Math.random() * 0.12})`; g.fillRect(Math.random() * w, 0, 2 + Math.random() * 5, h); }
    const fade = g.createLinearGradient(0, 0, w, 0); // soft ends
    fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(0.28, 'rgba(0,0,0,0)'); fade.addColorStop(0.72, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, w, h);
  });
}

// A low-poly reindeer (brown, a pale neck and rump, antlers), its geometry
// merged; nose to +z, on y 0. Rovaniemi's reindeer pull sleighs round the village.
function reindeerGeo(b, x = 0, z = 0, ry = 0, lying = false) {
  const o = (dx, dy, dz) => [x + Math.cos(ry) * dx + Math.sin(ry) * dz, dy, z - Math.sin(ry) * dx + Math.cos(ry) * dz];
  const put = (geo, c, dx, dy, dz, opt = {}) => { const [px, py, pz] = o(dx, dy, dz); b.add(geo, c, px, py, pz, { ...opt, ry: (opt.ry || 0) + ry }); };
  const y = lying ? -0.55 : 0;
  put(new THREE.SphereGeometry(0.5, 10, 8), '#7a5a3c', 0, 1.05 + y, 0, { sx: 0.7, sy: 0.75, sz: 1.35 });
  put(new THREE.SphereGeometry(0.3, 8, 6), '#e8e0d0', 0, 1.05 + y, -0.62); // the pale rump
  put(new THREE.CylinderGeometry(0.17, 0.24, 0.7, 8), '#d8ccb8', 0, 1.4 + y, 0.55, { rx: -0.6 }); // the neck and its ruff
  put(new THREE.SphereGeometry(0.2, 8, 6), '#6a4a30', 0, 1.72 + y, 0.82, { sz: 1.5 });
  put(new THREE.SphereGeometry(0.07, 6, 4), '#2a1a12', 0, 1.68 + y, 1.1);
  for (const s2 of [-1, 1]) {
    put(new THREE.CylinderGeometry(0.03, 0.04, 0.6, 5), '#c8b48a', s2 * 0.12, 2.05 + y, 0.72, { rz: s2 * 0.5 }); // antlers
    put(new THREE.CylinderGeometry(0.025, 0.03, 0.35, 5), '#c8b48a', s2 * 0.32, 2.3 + y, 0.82, { rx: 0.6, rz: s2 * 0.2 });
    put(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 5), '#c8b48a', s2 * 0.28, 2.2 + y, 0.6, { rx: -0.5 });
    if (!lying) for (const dz of [-0.45, 0.4]) put(new THREE.CylinderGeometry(0.06, 0.05, 0.85, 6), '#5a4030', s2 * 0.2, 0.43, dz);
  }
}
// A snowy spruce: three cones of dark green with snow on each tier.
function spruceGeo(b, x, z, h) {
  for (let i = 0; i < 4; i++) {
    const r = h * (0.31 - i * 0.065), y = h * (0.24 + i * 0.195), hh = h * 0.34;
    b.add(new THREE.ConeGeometry(r, hh, 7), '#2a5a48', x, y, z);
    b.add(new THREE.ConeGeometry(r * 0.72, hh * 0.62, 7), '#eef4fa', x, y + hh * 0.23, z);
  }
  b.add(new THREE.CylinderGeometry(h * 0.04, h * 0.05, h * 0.2, 5), '#4a3424', x, h * 0.1, z);
}

export function buildArctic(store, ROOM = ROOM_ARCTIC) {
  const L = ARCTIC_LAYOUT;
  const { w, d } = ROOM;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0a1330');
  scene.fog = new THREE.Fog('#0a1330', 45, 130);
  const hemi = new THREE.HemisphereLight(0xc4d6ff, 0x8a6a60, 1.7);
  const moon = new THREE.DirectionalLight(0xbfd6ff, 0.8);
  moon.position.set(-20, 40, 10);
  scene.add(hemi, moon);
  const colliders = [];
  const block = (x, z, sx, sz) => colliders.push(box4(x, z, sx, sz));
  const seats = [];
  const b = new Batch();

  // ---- ground, the lake, the edge ----
  b.add(new THREE.PlaneGeometry(w + 120, d + 120, 1, 1).rotateX(-Math.PI / 2), '#e6eef7');
  b.add(new THREE.CircleGeometry(L.lake.r, 48).rotateX(-Math.PI / 2), '#a9d4ee', L.lake.x, 0.01, L.lake.z);
  b.add(new THREE.RingGeometry(L.lake.r, L.lake.r + 0.6, 48).rotateX(-Math.PI / 2), '#f4f8fc', L.lake.x, 0.015, L.lake.z);
  for (let i = 0; i < 9; i++) { // cracks and frost lines on the ice
    const a = i * 0.7, r = 1.5 + (i % 4) * 1.6;
    b.box(0.06, 0.004, 1.6 + (i % 3) * 0.6, L.lake.x + Math.cos(a) * r, 0.02, L.lake.z + Math.sin(a) * r, '#d7ecf8', { ry: a * 1.3 });
  }
  // The edge: snow drifts all round (you walk up to them, not past), and far white hills.
  // They follow the square edge, so no corner of the village lies under one.
  const drift = [];
  for (let i = 0; i < 60; i++) {
    const s = 3 + (i * 37 % 5), side = i % 4, t = ((Math.floor(i / 4) + 0.5) / 15 - 0.5) * 1.08, o = s * 0.72;
    drift.push(side < 2 ? [t * w, (side ? 1 : -1) * (d / 2 + o), s] : [(side - 2 ? 1 : -1) * (w / 2 + o), t * d, s]);
  }
  for (const [x, z, s] of drift) b.add(new THREE.SphereGeometry(s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#f4f8fc', x, 0, z, { sy: 0.45 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3, r = 95 + (i % 3) * 14;
    b.add(new THREE.ConeGeometry(18 + (i % 4) * 6, 14 + (i % 5) * 5, 6), '#dfe8f2', Math.cos(a) * r, 5, Math.sin(a) * r);
  }
  block(0, -d / 2 - 0.5, w, 1); block(0, d / 2 + 0.5, w, 1); block(-w / 2 - 0.5, 0, 1, d); block(w / 2 + 0.5, 0, 1, d);

  // ---- the plane you came on, its stairs ----
  const pg = planeGeometry(PLANE);
  const ry = -Math.PI / 2; // nose to -x
  const pm = [[pg.white, '#f7f8fa'], [pg.color, '#2f8fe0'], [pg.dark, '#273038']];
  for (const [g, c] of pm) b.add(g.clone(), c, L.plane.x, 0, L.plane.z, { ry });
  b.box(1.0, 0.1, 3.4, L.exit.x, 1.0, L.plane.z + 1.9, '#e2e6ea', { rx: 0.55 }); // the stairs up to the door
  for (const s of [-1, 1]) b.box(0.05, 1.0, 3.4, L.exit.x + s * 0.5, 1.6, L.plane.z + 1.9, '#9aa3ad', { rx: 0.55 });
  block(L.plane.x, L.plane.z, PLANE.len, 2.4);
  block(L.plane.x - 1, L.plane.z, 4, PLANE.span * 0.8);

  // ---- fishing holes: a dark round hole, a snow rim, an ice-block stool, a little rod stand ----
  for (const hz of L.holes) {
    b.add(new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2), '#0f2f4f', hz.x, 0.025, hz.z);
    b.add(new THREE.TorusGeometry(0.62, 0.12, 6, 20).rotateX(Math.PI / 2), '#f4f8fc', hz.x, 0.06, hz.z);
    const ox = hz.x - L.lake.x, oz = hz.z - L.lake.z, k = 1.4 / Math.hypot(ox, oz); // the stool on the lake's outer side
    b.box(0.5, 0.36, 0.5, hz.x + ox * k, 0.18, hz.z + oz * k, '#cfe6f6');
  }
  // A "fishing" board by the south edge of the lake.
  const fishSign = plane(textSign('🎣 ICE FISHING', '얼음낚시 · 핀란드 물고기 5종 · Lapland Book', { bg: '#2f6fb6', w: 768 }), 3.6, 0.75, L.lake.x + 4, 2.2, L.lake.z + L.lake.r + 1.6, 0);
  b.box(0.12, 1.9, 0.12, L.lake.x + 2.4, 0.95, L.lake.z + L.lake.r + 1.55, '#7a5a3c');
  b.box(0.12, 1.9, 0.12, L.lake.x + 5.6, 0.95, L.lake.z + L.lake.r + 1.55, '#7a5a3c');
  scene.add(fishSign);

  // ---- the campfire, three log benches ----
  const F = L.fire;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; b.add(new THREE.DodecahedronGeometry(0.22, 0), '#6e7782', F.x + Math.cos(a) * 0.8, 0.12, F.z + Math.sin(a) * 0.8); }
  for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.1, 0.1, 1.2, 8), '#6b4a2f', F.x, 0.2, F.z, { rz: Math.PI / 2, ry: i * 0.8 });
  block(F.x, F.z, 1.8, 1.8);
  // Five log benches all round, ten seats: sit and you look north over the fire to the aurora (seat.sky, main.js sitDown).
  for (const a of [0, 1, 2, 3, 4].map((i) => Math.PI / 2 + i * Math.PI * 0.4)) {
    const bx = F.x + Math.cos(a) * 2.9, bz = F.z + Math.sin(a) * 2.9, rot = -a + Math.PI / 2;
    b.add(new THREE.CylinderGeometry(0.26, 0.26, 2.2, 10), '#7a5136', bx, 0.26, bz, { rz: Math.PI / 2, ry: rot });
    b.box(0.9, 0.05, 0.62, bx, 0.53, bz, '#c8102e', { ry: rot }); // a red blanket on it
    for (const k of [-0.6, 0.6]) {
      const sx = bx + Math.cos(rot) * k, sz = bz - Math.sin(rot) * k;
      seats.push({ x: sx, z: sz, y: 0.18, ry: Math.atan2(F.x - sx, F.z - sz), sky: { yaw: 0, pitch: -0.08 }, campfire: true, stand: [bx + Math.cos(a) * 0.9 + Math.cos(rot) * k, bz + Math.sin(a) * 0.9 - Math.sin(rot) * k] });
    }
    block(bx, bz, Math.abs(Math.cos(rot)) * 2.2 + 0.5, Math.abs(Math.sin(rot)) * 2.2 + 0.5);
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.92 });
  const flameIn = new THREE.MeshBasicMaterial({ color: '#fff1a8' });
  const flames = [0, 1, 2].map((i) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.32 - i * 0.06, 0.9 - i * 0.12, 8), i ? flameMat : flameIn);
    m.position.set(F.x + (i - 1) * 0.18, 0.55, F.z + (i % 2) * 0.12);
    scene.add(m);
    return m;
  });
  flames[0].scale.set(0.7, 0.8, 0.7);
  const fireLight = new THREE.PointLight(0xffa64a, 18, 14);
  fireLight.position.set(F.x, 1.2, F.z);
  scene.add(fireLight);

  // ---- the Igloo Café: a dome of snow blocks, its tunnel to the west ----
  const I = L.igloo;
  const blockMat = new THREE.MeshLambertMaterial({ map: snowBlockTexture() });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(I.r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), blockMat);
  dome.position.set(I.x, 0, I.z);
  const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.6, 16, 1, true, 0, Math.PI), blockMat);
  tunnel.material.side = THREE.DoubleSide;
  tunnel.rotation.set(0, 0, Math.PI / 2);
  tunnel.position.set(I.x - I.r - 0.6, 0, I.z);
  tunnel.rotation.order = 'ZYX';
  scene.add(dome, tunnel);
  b.add(new THREE.CircleGeometry(1.15, 16, 0, Math.PI), '#3a2418', I.x - I.r - 1.88, 0, I.z, { ry: -Math.PI / 2 }); // the warm dark doorway
  const iglooLight = new THREE.PointLight(0xffc27a, 6, 6);
  iglooLight.position.set(I.x - I.r - 2.6, 1.4, I.z);
  scene.add(iglooLight);
  scene.add(plane(textSign('☕ IGLOO CAFÉ', '이글루 카페 · coffee & hot food', { bg: '#7a4a2e' }), 3, 0.94, I.x - I.r - 1.95, 3.1, I.z, -Math.PI / 2));
  block(I.x, I.z, I.r * 2 - 0.6, I.r * 2 - 0.6);
  block(I.x - I.r - 0.6, I.z + 1.3, 2.6, 0.3); block(I.x - I.r - 0.6, I.z - 1.3, 2.6, 0.3);
  const iglooDoor = { x: I.x - I.r - 2.6, z: I.z, ry: -Math.PI / 2 };

  // ---- the elf grandpa's stall: fish bought, bait sold ----
  const S = L.stall;
  b.box(3.2, COUNTER_H, 0.9, S.x, COUNTER_H / 2, S.z, '#cfe6f6');
  b.box(3.4, 0.12, 1.1, S.x, COUNTER_H + 0.02, S.z, '#f4f8fc');
  for (const s of [-1, 1]) b.box(0.14, 2.6, 0.14, S.x + s * 1.5, 1.3, S.z - 0.55, '#7a5a3c');
  b.box(3.6, 0.12, 1.6, S.x, 2.65, S.z - 0.2, '#c8102e', { rx: -0.2 }); // the red awning
  for (const k of [-1.1, -0.4, 0.3, 1.0]) b.add(new THREE.CylinderGeometry(0.22, 0.18, 0.28, 10), k > 0 ? '#2f74c0' : '#a9d4ee', S.x + k, COUNTER_H + 0.18, S.z); // buckets of fish and bait tins
  block(S.x, S.z, 3.4, 1.1);
  scene.add(plane(textSign('🐟 ELF FISH SHOP', '라플란드 생선·미끼 · sells only here', { bg: '#c8102e' }), 3.2, 1.0, S.x, 3.4, S.z - 0.5, 0));
  const stallSpot = { x: S.x, z: S.z + 1.3 }, grandpa = { x: S.x, z: S.z - 0.85, ry: 0 };

  // ---- the elves' wrapping table (the part-time job) ----
  const Wp = L.wrap;
  b.box(3.6, 0.08, 1.2, Wp.x, 0.82, Wp.z, '#c98b4f');
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.5, 0.5]) b.box(0.1, 0.82, 0.1, Wp.x + sx, 0.41, Wp.z + sz, '#8a5a3a');
  [['#d7262e', -1.2], ['#1f8a4a', -0.75], ['#e2b13c', -0.3]].forEach(([c, dx]) => b.add(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 10), c, Wp.x + dx, 0.95, Wp.z - 0.3, { rz: Math.PI / 2, ry: 0.2 })); // paper rolls
  [['#2f6fd6', '#f2c230', 0.5], ['#d7262e', '#ffffff', 1.0], ['#1f8a4a', '#c8102e', 1.45]].forEach(([c, r, dx]) => { b.box(0.36, 0.3, 0.36, Wp.x + dx, 1.01, Wp.z + 0.1, c); b.box(0.37, 0.31, 0.06, Wp.x + dx, 1.01, Wp.z + 0.1, r); });
  for (let i = 0; i < 7; i++) { const c = ['#c8102e', '#2f6fd6', '#e2b13c', '#1f8a4a'][i % 4], s2 = 0.35 + (i % 3) * 0.12; b.box(s2, s2, s2, Wp.x - 2.6 + (i % 3) * 0.45, s2 / 2 + Math.floor(i / 3) * 0.4, Wp.z - 1.1 + (i % 2) * 0.3, c, { ry: i }); } // the pile of done ones
  block(Wp.x, Wp.z, 3.8, 1.4); block(Wp.x - 2.2, Wp.z - 1, 1.6, 1);
  scene.add(plane(textSign('🎁 ELF WRAP SHOP', '선물 포장 알바 · part-time 1.25×', { bg: '#1f8a4a', w: 768 }), 3.4, 0.71, Wp.x, 2.7, Wp.z - 0.75, 0));
  for (const sx of [-1.5, 1.5]) b.box(0.1, 2.4, 0.1, Wp.x + sx, 1.2, Wp.z - 0.75, '#7a5a3c');
  const wrapSpot = { x: Wp.x, z: Wp.z + 1.3 }, wrapElf = { x: Wp.x + 0.8, z: Wp.z - 1.2, ry: 0 };

  // ---- the village: the square on the Arctic Circle, the post office, the gift shops ----
  const Q = L.square;
  b.add(new THREE.CircleGeometry(Q.r, 40).rotateX(-Math.PI / 2), '#d6dde6', Q.x, 0.012, Q.z); // trodden snow
  b.add(new THREE.RingGeometry(Q.r - 0.3, Q.r, 40).rotateX(-Math.PI / 2), '#c2ccd8', Q.x, 0.014, Q.z);
  // The Arctic Circle: a lit line across the whole village, posts with blue lamps along it.
  const lineMat = new THREE.MeshBasicMaterial({ color: '#eaf6ff' });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(w - 2, 0.32).rotateX(-Math.PI / 2), lineMat);
  line.position.set(0, 0.03, L.circleZ);
  scene.add(line);
  const lampGeo = new THREE.SphereGeometry(0.16, 8, 6), blueLamp = new THREE.MeshBasicMaterial({ color: '#8fd0ff' }), warmLamp = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  const lamps = { blue: [], warm: [], mini: [], red: [], green: [] }, pools = []; // pools: warm light on the snow (core/arctic-glow.js)
  for (let x = -42; x <= 42; x += 7) {
    if (Math.abs(x) < 3) continue;
    if (Math.abs(x) <= 28) { lanternPillar(b, x, L.circleZ + 0.6); block(x, L.circleZ + 0.6, 0.9, 0.9); pools.push([x, L.circleZ + 0.6, 4.6, 0.75]); continue; }
    b.box(0.1, 1.1, 0.1, x, 0.55, L.circleZ + 0.5, '#5a6470');
    lamps.blue.push([x, 1.18, L.circleZ + 0.5]);
  }
  for (const s of [-1, 1]) { // strings of lights from the arch along the pillars
    lamps.mini.push(...lightString([s * 2.6, 3.4, L.circleZ], [s * 7, 3.5, L.circleZ + 0.6]));
    for (const x of [7, 14, 21]) lamps.mini.push(...lightString([s * x, 3.5, L.circleZ + 0.6], [s * (x + 7), 3.5, L.circleZ + 0.6], 0.7));
  }
  // The arch over the line in the middle of the square: "ARCTIC CIRCLE 66°33′07″N".
  for (const sx of [-2.6, 2.6]) b.box(0.3, 3.4, 0.3, sx, 1.7, L.circleZ, '#3a2a1e');
  scene.add(plane(textSign('ARCTIC CIRCLE · 66°33′07″N', '북극권 · 이 선을 넘으면 북극권이에요', { bg: '#12304f', w: 1024, h: 180 }), 5.8, 1.02, 0, 3.7, L.circleZ + 0.02, 0));
  scene.add(plane(textSign('ARCTIC CIRCLE · 66°33′07″N', '북극권 · Napapiiri', { bg: '#12304f', w: 1024, h: 180 }), 5.8, 1.02, 0, 3.7, L.circleZ - 0.02, Math.PI));
  // The big tree in the square, lit.
  const big = new THREE.Group();
  buildTree(big, 'xo-ball,xo-star,xo-cane|xl-color');
  big.scale.setScalar(7);
  big.position.set(L.tree.x, 0, L.tree.z);
  scene.add(big);
  block(L.tree.x, L.tree.z, 3, 3);
  // The signpost: arrows to far places (great-circle km from the village).
  const SP = L.signpost;
  b.box(0.2, 4.2, 0.2, SP.x, 2.1, SP.z, '#6a4a30');
  block(SP.x, SP.z, 0.6, 0.6);
  [['SEOUL 서울', '6,684 km', -0.5], ['NORTH POLE 북극점', '2,608 km', 0.4], ['HELSINKI', '710 km', 1.3], ['TOKYO 東京', '7,354 km', -1.1], ['NEW YORK', '6,322 km', 2.2]].forEach(([n, km, ry], i) => {
    const m = plane(textSign(n, km, { bg: ['#c8102e', '#2f6fb6', '#1f6b3a', '#7a4a2e', '#3a3a6a'][i], w: 512, h: 128 }), 1.7, 0.42, 0, 0, 0, 0);
    const g = new THREE.Group(); g.position.set(SP.x, 3.7 - i * 0.48, SP.z); g.rotation.y = ry; m.position.set(0.85, 0, 0.12); g.add(m);
    const back = m.clone(); back.position.z = -0.12; back.rotation.y = Math.PI; g.add(back); scene.add(g); // read from both sides
  });
  // The log houses (core/arctic-houses.js), each with its sign over the door.
  const signOn = (to, S, name, sub, bg) => to.add(plane(textSign(name, sub, { bg, w: 1024, h: 200 }), S.w, S.w * 0.195, S.x, S.y, S.z, 0));
  for (const [build, H, name, sub, bg] of [
    [postHouse, L.post, 'SANTA CLAUS MAIN POST OFFICE', '산타 중앙우체국 · 세계 어린이들의 편지가 모이는 곳', '#8a1c22'],
    [giftHouse, L.shops[0], 'SOUVENIRS', '기념품 · 엘프 모자 · 털모자 · 목도리', '#1f6b3a'],
    [xmasHouse, L.shops[1], 'CHRISTMAS HOUSE', '크리스마스 하우스 · 장식 · 선물', '#7a1f2a'],
  ]) {
    const made = build(b, H, lamps);
    signOn(scene, made.sign, name, sub, bg);
    pools.push([H.x, H.z + H.d / 2 + 1, H.w * 0.8, 0.85]);
    block(H.x, H.z, H.w + 0.4, H.d + 0.4);
    for (const r of made.rects) block(...r);
  }
  b.box(0.6, 1.0, 0.45, L.post.x + 3.4, 0.5, L.post.z + L.post.d / 2 + 0.8, '#f08a1c'); // an orange mailbox
  b.box(0.66, 0.08, 0.5, L.post.x + 3.4, 1.04, L.post.z + L.post.d / 2 + 0.8, '#d86a10');
  block(L.post.x + 3.4, L.post.z + L.post.d / 2 + 0.8, 0.8, 0.7);
  // Lamp posts along the ways from the plane to the square and on to the houses.
  for (const [x, z] of [[-11, 24], [3.4, 19], [4, -8], [-4, -10], [8, -16], [-8, -16], [14, 10], [-14, 8], [-18, 0], [18, 2], [22, 16]]) {
    b.box(0.16, 2.6, 0.16, x, 1.3, z, '#7a5a3c'); b.add(new THREE.ConeGeometry(0.34, 0.26, 6), '#f6f9fc', x, 3.05, z);
    lamps.warm.push([x, 2.75, z]);
    pools.push([x, z, 4, 0.6]);
    block(x, z, 0.4, 0.4);
  }
  // Snowmen.
  for (const [x, z, k] of [[-8, 6, 1], [9, 7, 0.8], [-12, 24, 1.1], [21.5, -19, 0.9]]) {
    b.add(new THREE.SphereGeometry(0.6 * k, 12, 8), '#f8fbff', x, 0.5 * k, z);
    b.add(new THREE.SphereGeometry(0.42 * k, 12, 8), '#f8fbff', x, 1.25 * k, z);
    b.add(new THREE.SphereGeometry(0.3 * k, 12, 8), '#f8fbff', x, 1.82 * k, z);
    b.add(new THREE.ConeGeometry(0.06 * k, 0.3 * k, 6), '#f08a1c', x, 1.82 * k, z + 0.38 * k, { rx: Math.PI / 2 });
    b.box(0.5 * k, 0.1 * k, 0.1 * k, x, 1.55 * k, z + 0.1 * k, '#c8102e');
    block(x, z, 1.3 * k, 1.3 * k);
  }
  // The reindeer sleigh track (south-east): a trodden oval with a low fence.
  const TR = L.track;
  b.add(new THREE.RingGeometry(0.88, 1.12, 48).scale(TR.rx, TR.rz, 1).rotateX(-Math.PI / 2), '#cfd8e2', TR.x, 0.016, TR.z);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, x = TR.x + Math.cos(a) * TR.rx * 1.25, z = TR.z + Math.sin(a) * TR.rz * 1.3;
    if (x > 40 || z > 37) continue;
    b.box(0.1, 0.8, 0.1, x, 0.4, z, '#7a5a3c');
  }
  scene.add(plane(textSign('🦌 REINDEER SLEIGH RIDE', '순록 썰매 타는 길', { bg: '#7a4a2e', w: 768 }), 3, 0.62, TR.x - TR.rx - 1.5, 1.8, TR.z - TR.rz - 1, 0.5));
  for (const sx of [-1.3, 1.3]) b.box(0.1, 1.5, 0.1, TR.x - TR.rx - 1.5 + sx * Math.cos(0.5), 0.75, TR.z - TR.rz - 1 - sx * Math.sin(0.5), '#7a5a3c');
  // ---- Santa's house: logs, a red door, a snowy roof, a chimney ----
  const C = L.cabin, cx0 = C.x - C.w / 2, cx1 = C.x + C.w / 2, cz0 = C.z - C.d / 2, cz1 = C.z + C.d / 2, door = 1.8, T = 0.3;
  const logs = (len, x, z, ry2, to = b) => { for (let y = 0.16; y < C.h; y += 0.32) to.add(new THREE.CylinderGeometry(0.17, 0.17, len, 8), y % 0.64 < 0.32 ? '#c08a55' : '#a9733f', x, y, z, { rz: Math.PI / 2, ry: ry2 }); };
  logs(C.w, C.x, cz0, 0); // back
  logs(C.d, cx0, C.z, Math.PI / 2); logs(C.d, cx1, C.z, Math.PI / 2); // sides
  const half = (C.w - door) / 2;
  // The front, the door left open: with the roof, hidden while you are inside (so the camera sees in).
  const fb = new Batch();
  logs(half, cx0 + half / 2, cz1, 0, fb); logs(half, cx1 - half / 2, cz1, 0, fb);
  fb.box(door, C.h - 2.4, T, C.x, 2.4 + (C.h - 2.4) / 2, cz1, '#a9733f'); // over the door
  fb.box(0.08, 2.3, door * 0.9, C.x + door / 2 + 0.05, 1.15, cz1 + door * 0.45, '#c8102e'); // the red door, swung open
  block(C.x, cz0, C.w + 0.4, T * 2); block(cx0, C.z, T * 2, C.d); block(cx1, C.z, T * 2, C.d);
  block(cx0 + half / 2, cz1, half, T * 2); block(cx1 - half / 2, cz1, half, T * 2);
  b.add(new THREE.PlaneGeometry(C.w - 0.4, C.d - 0.4).rotateX(-Math.PI / 2), '#a86d44', C.x, 0.02, C.z); // the wooden floor
  b.add(new THREE.PlaneGeometry(3.4, 2.4).rotateX(-Math.PI / 2), '#b8182a', C.x, 0.03, C.z + 0.6); // a red rug
  const roof = new THREE.Group(); // hidden while you are inside (game/arctic.js)
  const rb = new Batch();
  const office = officeHouse(b, rb, C, lamps);
  for (const r of office.rects) block(...r);
  rb.flush(roof);
  fb.flush(roof);
  scene.add(roof);
  signOn(roof, office.sign, '🎅 SANTA CLAUS OFFICE', '산타 사무실 · 산타를 만나는 곳', '#1f6b3a');
  // ---- the airport: you land in it ----
  const portRoof = new THREE.Group(), portHide = new Batch();
  const airport = buildAirport({ A: L.airport, b, hide: portHide, scene, roof: portRoof, bulbs: lamps.mini, block, seats, text: textSign, reindeer: reindeerGeo, Batch });
  portHide.flush(portRoof);
  scene.add(portRoof);
  const miniGeo = new THREE.SphereGeometry(0.075, 6, 4);
  // The lamps: a few instanced sets of glowing bulbs (no lights: cheap).
  for (const [k, mat, geo] of [['blue', blueLamp, lampGeo], ['warm', warmLamp, lampGeo], ['mini', warmLamp, miniGeo], ['red', new THREE.MeshBasicMaterial({ color: '#ff5a5a' }), miniGeo], ['green', new THREE.MeshBasicMaterial({ color: '#6aff9a' }), miniGeo]]) {
    const im = new THREE.InstancedMesh(geo, mat, lamps[k].length), m4 = new THREE.Matrix4();
    lamps[k].forEach(([x, y, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, y, z)));
    scene.add(im);
  }

  // Inside: the fireplace with stockings (back wall, right), the tree (left
  // corner) with presents under it, Santa's armchair, a table with a note.
  const fpx = C.x + 2.6, fpz = cz0 + 0.55;
  b.box(2.2, 1.6, 0.7, fpx, 0.8, fpz, '#9b9590');
  b.box(1.2, 0.9, 0.12, fpx, 0.55, fpz + 0.3, '#1d1b22');
  b.box(2.5, 0.12, 0.85, fpx, 1.66, fpz + 0.05, '#6b3a24');
  for (const k of [-0.75, 0, 0.75]) { b.box(0.22, 0.4, 0.06, fpx + k, 1.3, fpz + 0.42, '#c8102e'); b.box(0.24, 0.1, 0.07, fpx + k, 1.52, fpz + 0.42, '#f6f9fc'); }
  block(fpx, fpz, 2.4, 0.9);
  const hearth = new THREE.PointLight(0xff9a3a, 6, 6);
  hearth.position.set(fpx, 0.7, fpz + 0.6);
  scene.add(hearth);
  const hearthFlame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 8), flameMat);
  hearthFlame.position.set(fpx, 0.4, fpz + 0.15);
  scene.add(hearthFlame);
  const tree = new THREE.Group();
  buildTree(tree, 'xo-ball,xo-star,xo-cane|xl-color');
  tree.scale.setScalar(1.9);
  tree.position.set(cx0 + 1.4, 0, cz0 + 1.4);
  scene.add(tree);
  block(cx0 + 1.4, cz0 + 1.4, 1.6, 1.6);
  const presents = [['#c8102e', '#f2c230'], ['#1f8a4a', '#ffffff'], ['#2f6fd6', '#f2c230'], ['#e2b13c', '#c8102e'], ['#ffffff', '#c8102e'], ['#8a3ad2', '#ffffff']];
  presents.forEach(([c, r], i) => {
    const a = i * 1.05, px = cx0 + 1.4 + Math.cos(a) * 1.25, pz = cz0 + 1.4 + Math.sin(a) * 1.25, s = 0.32 + (i % 3) * 0.1;
    b.box(s, s, s, px, s / 2, pz, c, { ry: a });
    b.box(s + 0.01, s + 0.01, 0.06, px, s / 2, pz, r, { ry: a });
    b.box(0.06, s + 0.02, s + 0.01, px, s / 2, pz, r, { ry: a });
  });
  // The armchair, facing the fire.
  const chx = C.x + 0.9, chz = cz0 + 2.9;
  b.box(1.0, 0.45, 0.9, chx, 0.23, chz, '#a3172a');
  b.box(1.0, 0.9, 0.2, chx, 0.7, chz + 0.42, '#a3172a');
  for (const s of [-1, 1]) b.box(0.18, 0.62, 0.9, chx + s * 0.5, 0.32, chz, '#8a1222');
  block(chx, chz, 1.1, 1.0);
  const santaSeat = { x: chx, z: chz - 0.05, ry: Math.PI };
  // A little table with a note and cookies and milk.
  const tbx = cx1 - 1.3, tbz = C.z + 1.2;
  b.add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), '#c98b4f', tbx, 0.72, tbz);
  b.add(new THREE.CylinderGeometry(0.06, 0.08, 0.7, 8), '#8a5a3a', tbx, 0.35, tbz);
  b.box(0.3, 0.01, 0.22, tbx - 0.12, 0.755, tbz, '#fffaf0');
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10), '#ffffff', tbx + 0.18, 0.82, tbz - 0.08);
  block(tbx, tbz, 1.0, 1.0);
  // Garland lights along the inside of the walls, and a wreath on the back wall.
  const bulbs = [];
  const bulbCols = ['#ff4a5a', '#ffd84a', '#4ab0ff', '#3aff7a'];
  for (let i = 0; i < 26; i++) {
    const t = i / 25, x = cx0 + 0.35 + t * (C.w - 0.7);
    bulbs.push({ x, y: C.h - 0.35 - Math.sin(t * Math.PI * 6) ** 2 * 0.18, z: cz0 + 0.35, c: bulbCols[i % 4] });
  }
  const bulbMats = bulbCols.map((c) => new THREE.MeshBasicMaterial({ color: c }));
  const bulbGeo = new THREE.SphereGeometry(0.06, 6, 4);
  for (let k = 0; k < 4; k++) {
    const list = bulbs.filter((q) => q.c === bulbCols[k]);
    const im = new THREE.InstancedMesh(bulbGeo, bulbMats[k], list.length);
    const m = new THREE.Matrix4();
    list.forEach((q, i) => im.setMatrixAt(i, m.makeTranslation(q.x, q.y, q.z)));
    scene.add(im);
  }
  const wreath = new THREE.Group();
  XMAS_PIECES.find((p) => p.id === 'xmas-wreath')?.build(wreath);
  wreath.scale.setScalar(1.6);
  wreath.position.set(C.x - 1.2, 0.6, cz0 + 0.36);
  scene.add(wreath);
  const cabinLight = new THREE.PointLight(0xffd9a0, 8, 9);
  cabinLight.position.set(C.x, C.h - 0.6, C.z);
  scene.add(cabinLight);
  // A sleigh by the door, waiting for the 24th.
  b.box(2.4, 0.5, 1.2, cx1 + 2.4, 0.55, cz1 - 1, '#c8102e');
  b.box(0.6, 0.6, 1.2, cx1 + 1.4, 0.85, cz1 - 1, '#c8102e');
  for (const s of [-1, 1]) b.box(2.8, 0.08, 0.08, cx1 + 2.3, 0.1, cz1 - 1 + s * 0.5, '#e2b13c');
  block(cx1 + 2.3, cz1 - 1, 3, 1.4);

  // ---- reindeer: two resting by Santa's sleigh, one walking the north-east corner ----
  const ab = new Batch();
  reindeerGeo(ab, cx1 + 5.2, cz1 - 1.6, -Math.PI / 2, true);
  reindeerGeo(ab, cx1 + 5.4, cz1 + 0.4, -Math.PI / 2 - 0.4, true);
  ab.flush(scene);
  block(cx1 + 5.3, cz1 - 0.6, 2.4, 3.6);
  const deer = new THREE.Group(); // two reindeer pulling a sleigh round the track
  const db = new Batch(); reindeerGeo(db, -0.6, 0); reindeerGeo(db, 0.6, 0);
  db.box(1.6, 0.5, 2.0, 0, 0.55, -2.6, '#c8102e'); db.box(1.6, 0.7, 0.4, 0, 0.95, -3.4, '#a30e24');
  for (const sx of [-0.7, 0.7]) { db.box(0.08, 0.08, 2.8, sx, 0.08, -2.5, '#e2b13c'); db.box(0.04, 0.04, 2.2, sx * 0.85, 1.0, -0.9, '#5a4030'); }
  db.flush(deer);
  scene.add(deer);
  // ---- the forest round the village: snowy spruce past the drifts ----
  const fb2 = new Batch();
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2 + (i % 3) * 0.02, r = 1 + (i * 0.618 % 1) * 0.35;
    spruceGeo(fb2, Math.cos(a) * (w / 2 + 8) * r, Math.sin(a) * (d / 2 + 8) * r, 7 + (i * 37 % 6));
  }
  fb2.flush(scene);
  b.flush(scene);

  // ---- the snow under it all: trodden ways and pools of warm light (one painted ground) ----
  const Pl = L.post, [S0, S1] = L.shops, door0 = [C.x, cz1 + 1], hub = [0, 6.5];
  pools.push([L.tree.x, L.tree.z, 7.5, 0.7], [F.x, F.z, 7, 0.55], [S.x, S.z + 0.6, 4, 0.7], [Wp.x, Wp.z + 0.4, 4.4, 0.75], [iglooDoor.x, iglooDoor.z, 3.6, 0.6], [C.x, cz1 + 1.2, 7.5, 0.85], [L.exit.x, L.exit.z - 1, 4, 0.5], [L.airport.x, airport.z0 - 1.5, 5, 0.8]);
  scene.add(snowGround({ w, d, pools, ways: [
    [[L.airport.x, airport.z0], [4, 21], [0, 14], hub],
    [hub, [-5, 1], [-3.5, -9], door0], [[-3.5, -9], [Pl.x + 3.4, Pl.z + 6.5], [Pl.x, Pl.z + 5]], [[-5, 1], [-17, 1.5], [-26, 4.6]], [[-17, 1.5], [-20, 14], [F.x + 4.5, F.z]],
    [hub, [5, 1], [6, -10], door0], [[6, -10], [S0.x, S0.z + 5]], [[6, -10], [20, -16], [S1.x, S1.z + 5]], [[5, 1], [16, -1], [Wp.x, Wp.z + 2.2]],
    [[0, 14], [8, 18.5], [S.x, S.z + 1.8]], [[8, 18.5], [17, 20.5]], [[5, 1], [15, 5], [iglooDoor.x, iglooDoor.z]],
  ] }));
  const snowing = snowfall(w, d);
  scene.add(snowing.points);

  // ---- the sky: stars and five bands of aurora, curving round the north ----
  const starPos = [];
  for (let i = 0; i < 500; i++) {
    const a = Math.random() * Math.PI * 2, e = 0.15 + Math.random() * 1.3, r = 180;
    starPos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
  }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffffff', size: 1.3, sizeAttenuation: false, fog: false })));
  const auroraMat = new THREE.MeshBasicMaterial({ map: auroraTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const bands = [[-60, 40, -110, 0.3], [-10, 46, -120, -0.05], [56, 39, -108, -0.3], [122, 42, -50, -1.1], [-122, 42, -50, 1.1]].map(([x, y, z, rot]) => {
    const g = new THREE.PlaneGeometry(120, 34, 40, 1);
    const m = new THREE.Mesh(g, auroraMat);
    m.position.set(x, y, z); m.rotation.y = rot;
    m.userData.base = Float32Array.from(g.attributes.position.array);
    scene.add(m);
    return m;
  });

  // ---- motion: the fire, the aurora, the walking reindeer ----
  let t = 0;
  const animate = (dt) => {
    t += dt;
    snowing.tick(dt);
    flames.forEach((f, i) => { const k = 0.85 + Math.sin(t * 11 + i * 2) * 0.12 + Math.sin(t * 27 + i) * 0.06; f.scale.y = k * (i ? 1 : 0.8); });
    fireLight.intensity = 16 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23) * 1.2;
    hearthFlame.scale.y = 0.9 + Math.sin(t * 13) * 0.12;
    bands.forEach((m, k) => {
      const p = m.geometry.attributes.position, base = m.userData.base;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3];
        p.array[i * 3 + 2] = Math.sin(x * 0.05 + t * 0.35 + k * 2) * 9 + Math.sin(x * 0.11 - t * 0.21) * 3;
        p.array[i * 3 + 1] = base[i * 3 + 1] + Math.sin(x * 0.07 + t * 0.5 + k) * 1.5;
      }
      p.needsUpdate = true;
    });
    auroraMat.opacity = 0.75 + Math.sin(t * 0.4) * 0.2;
    airport.turn(t);
    // The sleigh goes round its track, slowly.
    const T = L.track, a = t * SLEIGH_SPEED;
    deer.position.set(T.x + Math.cos(a) * T.rx, Math.abs(Math.sin(t * 5)) * 0.04, T.z + Math.sin(a) * T.rz);
    deer.rotation.y = Math.atan2(-Math.sin(a) * T.rx, Math.cos(a) * T.rz);
  };
  animate(0);

  return {
    scene, products: [], colliders, seats, clerk: null, trainer: null, barkeep: null, turntable: null, tv: null,
    room: ROOM, exit: { ...L.exit }, entry: { ...L.entry }, noExit: true, // (home is by the plane's stairs: game/arctic.js, with the flight)
    stations: {},
    animate,
    // Not inside the igloo or a house, nor under the drifts at the edge.
    camBlocked: (x, z) => Math.abs(x) > w / 2 - 2 || Math.abs(z) > d / 2 - 3 || Math.hypot(x - I.x, z - I.z) < I.r + 0.4
      || (Math.abs(x - L.plane.x) < PLANE.len / 2 + 0.6 && Math.abs(z - L.plane.z) < 2)
      || airport.walls(x, z)
      || [L.post, ...L.shops, ...[-1, 1].map((s) => ({ x: C.x + s * 8.2, z: C.z - 0.9, w: 4.4, d: 6 }))].some((H) => Math.abs(x - H.x) < H.w / 2 + 0.8 && Math.abs(z - H.z) < H.d / 2 + 0.8),
    arctic: {
      holes: L.holes, lake: L.lake, fire: L.fire, iglooDoor, stallSpot, grandpa, wrapSpot, wrapElf,
      cabin: { x0: cx0, x1: cx1, z0: cz0, z1: cz1, roof }, santaSeat, note: { x: tbx, z: tbz },
      airport: { ...airport, roof: portRoof },
      deer, track: L.track, circleZ: L.circleZ, post: L.post, square: L.square, shops: L.shops,
    },
  };
}

// The Igloo Café's room: the plain café room (core/interior.js) with walls of
// snow blocks and a pale blue floor (store.igloo).
export const iglooWall = () => snowBlockTexture();
