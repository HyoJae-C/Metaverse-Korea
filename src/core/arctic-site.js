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
//                 office, the shops and the post office (doors: arctic-rooms.js).
// A made-up place, not a map: merged by colour (Batch), a few dozen draw calls.
import * as THREE from 'three';
import { createSantaFlight } from './arctic-santa.js';
import { createAurora } from './aurora.js';
import { buildHuskyPark } from './husky-park.js';
import { trailDist } from './husky-trail.js';
import { Batch } from './cathedral-hall.js';
import { canvasTex } from './three-kit.js';
import { getLanguage, localName } from './i18n.js';
import { COUNTER_H } from './counter-face.js';
import { buildTree } from './xmas-decor.js';
import { buildPlane } from './arctic-plane.js';
import { buildAvanto } from './arctic-bath.js';
import { postHouse, giftHouse, xmasHouse, clinicHouse, officeHouse, saunaHouse } from './arctic-houses.js';
import { buildAirport } from './arctic-airport.js';
import { reindeerGeo, sleighGeo, snowmanGeo, walkingLegs } from './arctic-figures.js';
import { hangSign, arrowSign } from './arctic-signs.js';
import { elfHome, toyHouse, bakeryHouse, marketHut, parcel, pennants, spanOf } from './elf-homes.js';
import { snowGround, lanternPillar, lightString, snowfall } from './arctic-glow.js';

export const ROOM_AIRDESK = { w: 30, d: 12, h: 5 };
const lowSpec = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4); // (as main.js)
const AIR_LINE = 1.2, AIR_SECURITY = 4.5, AIR_PASSPORT = 9.5, AIR_GATE = 13.9; // (the desk's steps, west to east on one line)
export const ROOM_ARCTIC = { w: 124, d: 104, h: 30 }; // (was 80 deep: the plane stood by the campfire, Yozi 12-23)
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const PLANE = { len: 22.3, span: 17.9, h: 5.9 }; // Gimpo's MODU AIR planes (districts/gimpo.json)
const box4 = (x, z, sx, sz) => ({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });

const sign = (w, h, draw) => new THREE.MeshBasicMaterial({ map: canvasTex(w, h, draw), transparent: true });
export function textSign(text, sub, { bg = '#1f3c5a', fg = '#ffffff', w = 512, h = 160 } = {}) {
  return sign(w, h, (g) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect?.(4, 4, w - 8, h - 8, 22); g.fill();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `800 ${Math.round(h * (sub ? 0.36 : 0.5))}px ${FONT}`; g.fillText(text, w / 2, sub ? h * 0.38 : h / 2, w - 30);
    if (sub) { g.font = `700 ${Math.round(h * 0.2)}px ${FONT}`; g.globalAlpha = 0.85; g.fillText(sub, w / 2, h * 0.76, w - 30); }
  });
}
const doorOf = (H) => ({ x: H.x, z: H.z + H.d / 2 + 3.2, ry: 0 }); // a village house's door, seen from outside
export const plane = (mat, w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; return m; };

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
  // The way out (Yozi 12-25: "나가는 곳을 제대로 표시해줘"): green, as at any airport. Automatic
  // doors to the street in the south wall, a lit sign over them, one hanging in the hall that
  // points there, two standing ones beside the doors, and arrows on the floor.
  const way = localName({ en: 'WAY OUT', ko: '나가는 곳', ja: '出口', zh: '出口' }, getLanguage()) || 'WAY OUT';
  const exitSign = (turn) => sign(1024, 256, (g) => { // turn: which way its arrow points (0 up)
    g.fillStyle = '#0f8a4a'; g.beginPath(); g.roundRect(4, 4, 1016, 248, 26); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 8; g.beginPath(); g.roundRect(16, 16, 992, 224, 18); g.stroke();
    g.fillStyle = '#fff'; g.save(); g.translate(888, 128); g.rotate(turn); g.beginPath(); for (const [x, y] of [[0, -74], [68, 0], [28, 0], [28, 70], [-28, 70], [-28, 0], [-68, 0]]) g.lineTo(x, y); g.fill(); g.restore();
    g.fillRect(52, 52, 104, 152); g.fillStyle = '#0f8a4a'; g.beginPath(); g.arc(112, 84, 13, 0, 7); g.fill(); g.strokeStyle = '#0f8a4a'; g.lineWidth = 15; g.lineCap = g.lineJoin = 'round'; // somebody walking out of a door
    for (const l of [[[106, 106], [98, 146], [76, 184]], [[98, 146], [124, 162], [126, 190]], [[106, 110], [80, 122], [74, 142]], [[106, 110], [130, 130]]]) { g.beginPath(); for (const [x, y] of l) g.lineTo(x, y); g.stroke(); }
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 100px ${FONT}`; g.fillText(way === 'WAY OUT' ? 'EXIT' : way, 480, 98, 600); g.font = `800 58px ${FONT}`; g.fillText(way === 'WAY OUT' ? 'WAY OUT · 나가는 곳' : 'EXIT', 480, 188, 600);
  });
  {
    const eb = new Batch(), G = '#0f8a4a', z = d / 2, ex = EXIT.x;
    for (const s of [-1, 1]) { eb.box(0.16, 2.6, 0.22, ex + s * 1.5, 1.3, z - 0.1, '#8fa0b2'); eb.box(1.3, 2.35, 0.05, ex + s * 0.7, 1.2, z - 0.08, '#bfe3ff', {}); eb.box(0.06, 2.35, 0.07, ex + s * 0.06, 1.2, z - 0.1, '#5b6b7c'); eb.box(0.05, 0.7, 0.08, ex + s * 0.2, 1.15, z - 0.14, '#5b6b7c'); }
    eb.box(3.2, 0.16, 0.24, ex, 2.62, z - 0.1, '#8fa0b2'); eb.box(3.0, 0.012, 1.5, ex, 0.008, z - 0.85, G);
    for (const s of [-1, 1]) { // the standing signs, read from both sides
      eb.box(0.1, 1.9, 0.1, ex + s * 2.4, 0.95, z - 0.7, '#5b6b7c'); eb.box(0.7, 0.08, 0.5, ex + s * 2.4, 0.04, z - 0.7, '#5b6b7c');
      for (const k of [0, Math.PI]) scene.add(plane(exitSign(s * (k ? 1 : -1) * Math.PI / 2), 1.7, 0.425, ex + s * 2.4, 2.0, z - 0.7 + (k ? -0.07 : 0.07), k));
      block(ex + s * 2.4, z - 0.7, 0.6, 0.5);
    }
    // Arrows: from the checks and from the counter to the doors.
    const arrow = (x, az, ry) => { eb.add(new THREE.CircleGeometry(0.34, 3).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), G, x, 0.013, az, { ry }); eb.box(0.16, 0.006, 0.42, x - Math.sin(ry) * 0.32, 0.011, az - Math.cos(ry) * 0.32, G, { ry }); };
    for (let az = BZ + 1; az < z - 1.7; az += 1) arrow(ex, az, 0);
    for (let x = AIR_GATE - 1; x > ex + 0.8; x -= 1.6) if ([AIR_SECURITY, AIR_PASSPORT].every((q) => Math.abs(x - q) > 0.5)) arrow(x, BZ + 0.55, -Math.PI / 2);
    for (let x = -8; x < ex - 0.8; x += 1.6) arrow(x, BZ + 0.55, Math.PI / 2);
    eb.flush(scene);
    scene.add(plane(exitSign(0), 3.4, 0.85, ex, 3.25, z - 0.06, Math.PI));
    // Hanging in the hall: from the counter side it points on to the doors, from the doors' side back to them.
    for (const k of [0, Math.PI]) scene.add(plane(exitSign(Math.PI * (k ? 0 : 1)), 2.6, 0.65, ex, 3.3, BZ + 1.8 + (k ? -0.05 : 0.05), k));
  }
  const step = (text, sub, x) => {
    scene.add(plane(textSign(text, sub, { bg: '#2f8fe0', w: 640 }), 3, 0.75, x - 0.27, 3.3, BZ, -Math.PI / 2));
    scene.add(plane(exitSign(0), 3, 0.75, x + 0.27, 3.3, BZ, Math.PI / 2)); // (straight on, back into the hall)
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
  stall: { x: -30, z: -17.6 }, // on the lake's shore, facing the ice (it stood by the reindeer, Yozi 12-23)
  wrap: { x: 31, z: -7 },
  cabin: { x: 0, z: -24, w: 12, d: 9, h: 3.6 },
  post: { x: -19, z: -23, w: 10, d: 7, h: 4 },
  shops: [{ x: 16, z: -24, w: 7, d: 6, h: 3.4 }, { x: 27, z: -24, w: 7, d: 6, h: 3.4 }],
  clinic: { x: 38, z: -23.6, w: 8, d: 6.5, h: 3.4 }, // the elves' hospital (the giant elk: game/arctic-elk.js)
  // Where the elves live and work, to look at (Yozi 12-25): Elf Lane on the way from the airport
  // to the campfire, a row by the campfire, and one south of the way to the huskies.
  toys: { x: 40, z: -9.5, w: 9, d: 5.4, ry: 0 },
  bakery: { x: 44, z: 18.6, w: 6.6, d: 5, ry: Math.PI },
  homes: [
    { x: -9.6, z: 19.2, w: 4.6, d: 4.2, ry: 0, look: 'yellow' }, { x: -16.8, z: 18.8, w: 4.8, d: 4.4, ry: 0, look: 'red' },
    { x: -11.8, z: 35.6, w: 4.6, d: 4.2, ry: Math.PI, look: 'green' }, { x: -19.4, z: 35, w: 5, d: 4.4, ry: Math.PI, look: 'logs' },
    { x: 15.2, z: 32.6, w: 4.8, d: 4.4, ry: -Math.PI / 2, look: 'blue' },
    { x: -45, z: 17.5, w: 4.8, d: 4.4, ry: Math.PI / 2, look: 'plum' }, { x: -45.4, z: 25.4, w: 4.6, d: 4.2, ry: Math.PI / 2, look: 'blue' },
    { x: 51.6, z: 18.8, w: 4.6, d: 4.4, ry: Math.PI, look: 'red' }, { x: 58, z: 18.6, w: 4.8, d: 4.4, ry: Math.PI, look: 'yellow' },
  ],
  track: { x: 28, z: 25, rx: 8, rz: 4.5 },
  // Two things to do only here (Yozi 12-24), for which the village grew 17 m to either side:
  pond: { x: -43.5, z: -2, r: 7 }, // the lake's western bay, open for swimmers
  avanto: { x: -45, z: -3.4, w: 3.6, d: 2.6 }, // the ice hole, its deck and ladder on the north side
  sauna: { x: -51, z: -15, w: 9, d: 6.5, h: 3.4 }, // the log sauna on its shore
  husky: { x: 53.5, z: -8, w: 14, d: 13 }, // the Husky Park's yard (kennels round a fence)
  gate: { x: 45, z: 4 }, // its gate; the way on runs east to the start
  start: { x: 70, z: 4 }, // the end of the way through the drifts, by the husky trail's arch
  plane: { x: -14, z: 46.6 },
  exit: { x: -7.6, z: 43.2 }, // the foot of its stairs, on the village's side
  airport: { x: 5, z: 42.5, w: 13, d: 9, h: 3.6 }, // the log terminal, its front to the village
  entry: { x: 5.2, z: 44.4, ry: Math.PI }, // inside it, the front door ahead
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
  const block = (x, z, sx, sz, off) => colliders.push(off ? { ...box4(x, z, sx, sz), off } : box4(x, z, sx, sz));
  const seats = [];
  const b = new Batch();
  const lamps = { blue: [], warm: [], mini: [], red: [], green: [] }, pools = []; // pools: warm light on the snow (core/arctic-glow.js)

  // ---- ground, the lake, the edge ----
  b.add(new THREE.PlaneGeometry(w + 160, d + 160, 1, 1).rotateX(-Math.PI / 2), '#e6eef7');
  b.add(new THREE.CircleGeometry(L.lake.r, 48).rotateX(-Math.PI / 2), '#a9d4ee', L.lake.x, 0.01, L.lake.z);
  b.add(new THREE.RingGeometry(L.lake.r, L.lake.r + 0.6, 48).rotateX(-Math.PI / 2), '#f4f8fc', L.lake.x, 0.015, L.lake.z);
  for (let i = 0; i < 9; i++) { // cracks and frost lines on the ice
    const a = i * 0.7, r = 1.5 + (i % 4) * 1.6;
    b.box(0.06, 0.004, 1.6 + (i % 3) * 0.6, L.lake.x + Math.cos(a) * r, 0.02, L.lake.z + Math.sin(a) * r, '#d7ecf8', { ry: a * 1.3 });
  }
  // The edge: snow drifts all round (you walk up to them, not past), and far white hills.
  // They follow the square edge, so no corner of the village lies under one.
  const drift = [];
  for (let i = 0; i < 72; i++) {
    const s = 3 + (i * 37 % 5), side = i % 4, t = ((Math.floor(i / 4) + 0.5) / 18 - 0.5) * 1.08, o = s * 0.72;
    drift.push(side < 2 ? [t * w, (side ? 1 : -1) * (d / 2 + o), s] : [(side - 2 ? 1 : -1) * (w / 2 + o), t * d, s]);
  }
  for (const [x, z, s] of drift) if (trailDist(x, z) > s + 6 && !(x > 58 && Math.abs(z - L.start.z) < s + 4.6)) b.add(new THREE.SphereGeometry(s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#f4f8fc', x, 0, z, { sy: 0.45 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.3, r = 142 + (i % 3) * 14;
    b.add(new THREE.ConeGeometry(18 + (i % 4) * 6, 14 + (i % 5) * 5, 6), '#dfe8f2', Math.cos(a) * r, 5, Math.sin(a) * r);
  }
  block(0, -d / 2 - 0.5, w, 1); block(0, d / 2 + 0.5, w, 1); block(-w / 2 - 0.5, 0, 1, d); 
  { const z = L.start.z, a = z - 4.4 + d / 2, c = d / 2 - z - 4.4; block(w / 2 + 0.5, -d / 2 + a / 2, 1, a); block(w / 2 + 0.5, d / 2 - c / 2, 1, c); } // (open where the way to the husky trail goes)

  // ---- the plane you came on, its stairs ----
  buildPlane(b, L.plane, L.exit.x - L.plane.x, (x, y, z) => { for (const q of [-1, 1]) { const m = plane(textSign('MODU AIR', null, { bg: '#f7f8fa', fg: '#1f6fd0', w: 512, h: 80 }), 3.2, 0.5, x, y, L.plane.z + q * z, q > 0 ? 0 : Math.PI); m.rotation.order = 'YXZ'; m.rotation.x = -0.62; scene.add(m); } });
  b.box(1.0, 0.1, 3.4, L.exit.x, 1.0, L.plane.z - 1.9, '#e2e6ea', { rx: -0.55 }); // the stairs up to the door
  for (let i = 0; i < 9; i++) b.box(1.0, 0.05, 0.1, L.exit.x, 0.22 + i * 0.205, L.plane.z - 3.26 + i * 0.335, '#6b7685');
  for (const s of [-1, 1]) b.box(0.05, 1.0, 3.4, L.exit.x + s * 0.5, 1.6, L.plane.z - 1.9, '#9aa3ad', { rx: -0.55 });
  // The apron's fence (Yozi 12-25: "비행기쪽은 울타리쳐야겟지"): from the terminal round the plane; you board through the airport's side door.
  {
    const ax = L.airport.x - L.airport.w / 2, zf = 38.7, xw = -28, runs = [[ax - 0.1, zf, xw, zf], [xw, zf, xw, d / 2], [ax, L.airport.z + L.airport.d / 2, ax, d / 2]];
    const net = canvasTex(64, 64, (g) => { g.strokeStyle = '#dbe6f2'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 32); g.lineTo(32, 0); g.lineTo(64, 32); g.lineTo(32, 64); g.closePath(); g.stroke(); }), mats = [];
    for (const [x0, z0, x1, z1] of runs) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2.4)), ry = z0 === z1 ? 0 : Math.PI / 2, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      const t = net.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(len / 0.4, 4); mats.push(t);
      const m = plane(new THREE.MeshLambertMaterial({ map: t, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide }), len, 1.6, mx, 0.95, mz, ry); scene.add(m);
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; b.add(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 8), i % 2 ? '#f7f9fb' : '#d42a34', x, 0.95, z); b.add(new THREE.SphereGeometry(0.13, 8, 5), '#f8fbff', x, 1.94, z, { sy: 0.7 }); }
      for (const y of [0.14, 1.78]) b.box(len, 0.07, 0.07, mx, y, mz, '#b9c4d0', { ry });
      block(mx, mz, ry ? 0.3 : len, ry ? len : 0.3);
    }
    for (const x of [-5.4, -17.6]) hangSign(scene, b, 'apron', 2.4, x, 1.5, zf - 0.12, Math.PI);
  }
  block(L.plane.x, L.plane.z, PLANE.len, 2.4);
  block(L.plane.x - 1, L.plane.z, 4, PLANE.span * 0.8);
  for (const s of [-1, 1]) block(L.plane.x + 1.8, L.plane.z + s * 6.6, 2.8, 4.6); // the swept outer wings

  // ---- fishing holes: a dark round hole, a snow rim, an ice-block stool, a little rod stand ----
  for (const hz of L.holes) {
    b.add(new THREE.CircleGeometry(0.55, 20).rotateX(-Math.PI / 2), '#0f2f4f', hz.x, 0.025, hz.z);
    b.add(new THREE.TorusGeometry(0.62, 0.12, 6, 20).rotateX(Math.PI / 2), '#f4f8fc', hz.x, 0.06, hz.z);
    const ox = hz.x - L.lake.x, oz = hz.z - L.lake.z, k = 2.2 / Math.hypot(ox, oz); // the stool on the lake's outer side
    b.box(0.5, 0.36, 0.5, hz.x + ox * k, 0.18, hz.z + oz * k, '#cfe6f6');
  }
  // A "fishing" board by the south edge of the lake.
  hangSign(scene, b, 'pilkki', 3.6, L.lake.x + 4, 2.2, L.lake.z + L.lake.r + 1.6, 0, { two: true, bulbs: lamps.mini });
  b.box(0.12, 1.9, 0.12, L.lake.x + 2.4, 0.95, L.lake.z + L.lake.r + 1.55, '#7a5a3c');
  b.box(0.12, 1.9, 0.12, L.lake.x + 5.6, 0.95, L.lake.z + L.lake.r + 1.55, '#7a5a3c');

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
  hangSign(scene, b, 'cafe', 3.4, I.x - I.r - 1.95, 3.0, I.z, -Math.PI / 2, { bulbs: lamps.mini });
  block(I.x, I.z, I.r * 2 - 0.6, I.r * 2 - 0.6);
  block(I.x - I.r - 0.6, I.z + 1.3, 2.6, 0.3); block(I.x - I.r - 0.6, I.z - 1.3, 2.6, 0.3);
  const iglooDoor = { x: I.x - I.r - 2.6, z: I.z, ry: -Math.PI / 2 };

  // ---- the elf grandpa's stall: fish bought, bait sold ----
  const S = L.stall;
  b.box(3.2, COUNTER_H, 0.9, S.x, COUNTER_H / 2, S.z, '#cfe6f6');
  b.box(3.4, 0.12, 1.1, S.x, COUNTER_H + 0.02, S.z, '#f4f8fc');
  marketHut(b, { x: S.x, z: S.z - 0.75, w: 4.2, d: 2.4, stripes: ['#2f6fd6', '#fdfaf2'], wall: '#2a5d8f', sell(f, z) { // jars and tins on the shelves, the day's catch hung up to dry
    for (let i = 0; i < 7; i++) { f.add(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 9), ['#e8324a', '#ffc12e', '#2fae5a'][i % 3], (i - 3) * 0.5, 1.5, z); f.add(new THREE.CylinderGeometry(0.13, 0.11, 0.2, 9), i % 2 ? '#cfd8e2' : '#e2a51e', (i - 3) * 0.48, 2.08, z); }
    for (const [i, c] of ['#4f8fc0', '#7aa86a', '#d9763a', '#8fb8d8'].entries()) { const x = [-1.75, -1.35, 1.35, 1.75][i]; f.add(new THREE.SphereGeometry(0.2, 9, 6).scale(0.5, 1.25, 0.32), c, x, 2.05, 1.1); f.add(new THREE.ConeGeometry(0.12, 0.2, 4).scale(1, 1, 0.3), c, x, 1.74, 1.1); }
  } }, lamps);
  for (const k of [-1.1, -0.4, 0.3, 1.0]) b.add(new THREE.CylinderGeometry(0.22, 0.18, 0.28, 10), k > 0 ? '#2f74c0' : '#a9d4ee', S.x + k, COUNTER_H + 0.18, S.z); // buckets of fish and bait tins
  block(S.x, S.z, 3.4, 1.1); block(S.x, S.z - 1.9, 4.4, 0.4); for (const q of [-1, 1]) block(S.x + q * 2.1, S.z - 0.75, 0.4, 2.5);
  hangSign(scene, b, 'fish', 3.4, S.x, 2.84, S.z + 1.3, 0);
  const stallSpot = { x: S.x, z: S.z + 1.3 }, grandpa = { x: S.x, z: S.z - 0.85, ry: 0 };

  // ---- the elves' wrapping table (the part-time job) ----
  const Wp = L.wrap;
  b.box(3.6, 0.08, 1.2, Wp.x, 0.82, Wp.z, '#c98b4f');
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.5, 0.5]) b.box(0.1, 0.82, 0.1, Wp.x + sx, 0.41, Wp.z + sz, '#8a5a3a');
  [['#d7262e', -1.2], ['#1f8a4a', -0.75], ['#e2b13c', -0.3]].forEach(([c, dx]) => b.add(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 10), c, Wp.x + dx, 0.95, Wp.z - 0.3, { rz: Math.PI / 2, ry: 0.2 })); // paper rolls
  [['#2f6fd6', '#f2c230', 0.5], ['#d7262e', '#ffffff', 1.0], ['#1f8a4a', '#c8102e', 1.45]].forEach(([c, r, dx]) => { b.box(0.36, 0.3, 0.36, Wp.x + dx, 1.01, Wp.z + 0.1, c); b.box(0.37, 0.31, 0.06, Wp.x + dx, 1.01, Wp.z + 0.1, r); });
  for (let i = 0; i < 7; i++) { const c = ['#c8102e', '#2f6fd6', '#e2b13c', '#1f8a4a'][i % 4], s2 = 0.35 + (i % 3) * 0.12; b.box(s2, s2, s2, Wp.x - 2.6 + (i % 3) * 0.45, s2 / 2 + Math.floor(i / 3) * 0.4, Wp.z - 1.1 + (i % 2) * 0.3, c, { ry: i }); } // the pile of done ones
  block(Wp.x, Wp.z, 3.8, 1.4); block(Wp.x - 2.2, Wp.z - 1, 1.6, 1);
  // Their market hut round it: parcels on the shelves, rolls of paper, ribbons, a great gift on its roof.
  marketHut(b, { x: Wp.x, z: Wp.z - 0.8, w: 5, d: 3.2, stripes: ['#d8203a', '#fdfaf2'], wall: '#1f6b3a', sell(f, z) {
    const C = [['#d8203a', '#ffd84a'], ['#2f6fd6', '#fdfaf2'], ['#ffc12e', '#d8203a'], ['#a8407a', '#ffd84a'], ['#1f9a4c', '#fdfaf2']];
    for (let i = 0; i < 8; i++) { parcel(f, (i - 3.5) * 0.54, 1.38, z, 0.3 + (i % 3) * 0.05, ...C[i % 5]); parcel(f, (i - 3.5) * 0.54, 1.98, z, 0.26 + (i % 2) * 0.08, ...C[(i * 2 + 1) % 5]); }
    parcel(f, 1.75, 3.85, 0.5, 0.95, '#d8203a', '#ffd84a'); for (const q of [-1, 1]) f.add(new THREE.SphereGeometry(0.24, 9, 6).scale(1.3, 0.75, 0.5), '#ffd84a', 1.75 + q * 0.27, 4.95, 0.5, { rz: q * 0.5 });
    for (const [q, c] of [[-2.05, '#d8203a'], [2.05, '#2f6fd6']]) for (let i = 0; i < 3; i++) f.add(new THREE.CylinderGeometry(0.07, 0.07, 1.15, 8), ['#ffd84a', c, '#1f9a4c'][i], q + (i - 1) * 0.16, 0.6, -0.9 + (i % 2) * 0.14, { rz: (i - 1) * 0.08 });
  } }, lamps);
  block(Wp.x, Wp.z - 2.4, 5.2, 0.4); for (const q of [-1, 1]) block(Wp.x + q * 2.5, Wp.z - 0.8, 0.4, 3.4);
  hangSign(scene, b, 'wrap', 3.8, Wp.x, 2.86, Wp.z + 1.68, 0);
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
  for (let x = -56; x <= 56; x += 7) {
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
  hangSign(scene, b, 'circle', 5.8, 0, 3.75, L.circleZ, 0, { two: true, bulbs: lamps.mini });
  // The big tree in the square, lit.
  const big = new THREE.Group();
  buildTree(big, 'xo-ball,xo-star,xo-cane|xl-color');
  big.scale.setScalar(7);
  big.position.set(L.tree.x, 0, L.tree.z);
  scene.add(big);
  block(L.tree.x, L.tree.z, 3, 3);
  // The signpost: arrows to far places (great-circle km from the village).
  const SP = L.signpost;
  b.box(0.2, 5.0, 0.2, SP.x, 2.5, SP.z, '#6a4a30');
  block(SP.x, SP.z, 0.6, 0.6);
  [[{ en: 'SOUL · SEOUL', ko: 'SOUL 서울', ja: 'SOUL ソウル', zh: 'SOUL 首尔' }, '6 684 km', -0.5], [{ en: 'POHJOISNAPA', ko: '북극점', ja: '北極点', zh: '北极点' }, '2 608 km', 0.4], [{ en: 'HELSINKI', ko: '헬싱키', ja: 'ヘルシンキ', zh: '赫尔辛基' }, '710 km', 1.3], [{ en: 'TOKIO', ko: 'TOKIO 도쿄', ja: 'TOKIO 東京', zh: 'TOKIO 东京' }, '7 354 km', -1.1], [{ en: 'NEW YORK', ko: '뉴욕', ja: 'ニューヨーク', zh: '纽约' }, '6 322 km', 2.2], [{ en: 'SHANGHAI', ko: '상하이', ja: '上海', zh: '上海' }, '7 089 km', -0.8], [{ en: 'DELHI', ko: '델리', ja: 'デリー', zh: '德里' }, '5 436 km', -1.6], [{ en: 'BERLIINI · BERLIN', ko: 'BERLIINI 베를린', ja: 'BERLIINI ベルリン', zh: 'BERLIINI 柏林' }, '1 702 km', 0.0]].forEach(([n, km, ry], i) => {
    const g = new THREE.Group(), name = localName(n, getLanguage()) || n.en; g.position.set(SP.x, 4.6 - i * 0.4, SP.z); g.rotation.y = ry; scene.add(g);
    for (const k of [1, -1]) g.add(plane(arrowSign(name, km, ['#b3202c', '#1c4f94', '#1c7040', '#c26a10', '#7a2358', '#1d6f7a', '#8a5a14', '#3d3a8a'][i], k < 0), 1.9, 0.5, 0.85, 0, k * 0.12, k > 0 ? 0 : Math.PI)); // read from both sides
  });
  b.add(new THREE.ConeGeometry(0.3, 0.32, 8), '#f8fbff', SP.x, 5.15, SP.z); pennants(b, [SP.x, 4.8, SP.z], [7, 3.6, L.circleZ + 0.6]);
  // The log houses (core/arctic-houses.js), each with its sign over the door.
  const signOn = (S, id) => hangSign(scene, b, id, S.w * 1.12, S.x, S.y + 0.08, S.z, S.ry || 0);
  let saunaSmoke = null;
  const shore = new Batch(), yard = new Batch(); // (the sauna's shore and the Husky Park: one mesh each)
  for (const [build, H, id] of [
    [postHouse, L.post, 'post'],
    [giftHouse, L.shops[0], 'gift'],
    [xmasHouse, L.shops[1], 'xmas'],
    [saunaHouse, L.sauna, 'sauna'],
    [clinicHouse, L.clinic, 'clinic'],
  ]) {
    const made = build(H === L.sauna ? shore : b, H, lamps); if (made.smoke) saunaSmoke = made.smoke;
    signOn(made.sign, id);
    pools.push([H.x, H.z + H.d / 2 + 1, H.w * 0.8, 0.85]);
    block(H.x, H.z, H.w + 0.4, H.d + 0.4);
    for (const r of made.rects) block(...r);
  }
  b.box(0.6, 1.0, 0.45, L.post.x + 3.4, 0.5, L.post.z + L.post.d / 2 + 0.8, '#f08a1c'); // an orange mailbox
  b.box(0.66, 0.08, 0.5, L.post.x + 3.4, 1.04, L.post.z + L.post.d / 2 + 0.8, '#d86a10');
  block(L.post.x + 3.4, L.post.z + L.post.d / 2 + 0.8, 0.8, 0.7);
  // The elves' homes, their toy workshop and bakery: closed doors, lit windows. One mesh a
  // neighbourhood, not drawn when it is behind you.
  const spans = [];
  for (const part of [L.homes.slice(0, 5), L.homes.slice(5, 7), [...L.homes.slice(7), L.bakery, L.toys]]) {
    const nb = new Batch();
    for (const H of part) {
      const made = (H === L.bakery ? bakeryHouse : H === L.toys ? toyHouse : elfHome)(nb, H, lamps), G = spanOf(H);
      if (!H.look) hangSign(scene, nb, H === L.bakery ? 'bakery' : 'toys', 3.6, made.sign.x, made.sign.y, made.sign.z, made.sign.ry);
      block(G.x, G.z, G.w + 0.4, G.d + 0.4); for (const r of made.rects) block(...r);
      pools.push([made.sign.x, made.sign.z, H.w * 0.95, 0.85]); spans.push(G);
    }
    nb.flushOne(scene);
  }
  // Elf Lane's own sign over the way to the campfire, pennants and lights across it.
  for (const z of [24.2, 30]) { b.box(0.2, 4.1, 0.2, -5.6, 2.05, z, '#7a5a3c'); b.add(new THREE.ConeGeometry(0.3, 0.26, 7), '#f8fbff', -5.6, 4.2, z); block(-5.6, z, 0.5, 0.5); }
  hangSign(scene, b, 'lane', 4.2, -5.6, 3.35, 27.1, Math.PI / 2, { two: true, bulbs: lamps.mini }); b.box(0.12, 0.12, 5.8, -5.6, 3.98, 27.1, '#7a5a3c');
  for (const [a, c] of [[[-7.4, 4.0, 21.8], [-9.6, 4.0, 33]], [[-14.2, 4.1, 21.8], [-15.6, 4.1, 32.4]], [[-19, 4.0, 21.6], [-21.6, 4.0, 32.4]]]) { pennants(b, a, c); lamps.mini.push(...lightString(a, c, 0.45, 0.6)); }
  // Lamp posts along the ways from the plane to the square and on to the houses.
  for (const [x, z] of [[-13, 27.6], [3.4, 19], [4, -8], [-4, -10], [8, -16], [-8, -16], [14, 10], [-14, 8], [-18, 0], [18, 2], [22, 16], [1.6, 26], [7.6, 29], [1.6, 32], [7.6, 35], [-6, 36], [-23, 25], [40, 13.8], [48, 13.4], [55, 13.8], [36, -4], [-40, 21.4]]) {
    b.box(0.16, 2.6, 0.16, x, 1.3, z, '#7a5a3c'); b.add(new THREE.ConeGeometry(0.34, 0.26, 6), '#f6f9fc', x, 3.05, z);
    lamps.warm.push([x, 2.75, z]);
    pools.push([x, z, 4, 0.6]);
    block(x, z, 0.4, 0.4);
  }
  // Snowmen.
  for (const [x, z, k, kind, ry] of [[-8, 6, 1, 0, 0.4], [9, 7, 0.85, 1, -0.4], [-13.2, 23.4, 1.0, 2, 0.3], [21.5, -19, 0.9, 1, 0], [-1.5, 29, 1.15, 0, 0.6], [10.4, 28.6, 0.9, 2, -0.5], [47.8, 15.4, 1, 1, 3.1], [-41.4, 21.6, 1.05, 0, 1.2]]) {
    snowmanGeo(b, x, z, k, ry, kind);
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
  hangSign(scene, b, 'sleigh', 3.2, TR.x - TR.rx - 1.5, 1.85, TR.z - TR.rz - 1, 0.5, { two: true, bulbs: lamps.mini });
  for (const sx of [-1.3, 1.3]) b.box(0.1, 1.5, 0.1, TR.x - TR.rx - 1.5 + sx * Math.cos(0.5), 0.75, TR.z - TR.rz - 1 - sx * Math.sin(0.5), '#7a5a3c');
  // ---- Santa's office: a house to look at, its door opens onto a room (core/arctic-rooms.js) ----
  const C = L.cabin, cx1 = C.x + C.w / 2, cz1 = C.z + C.d / 2;
  block(C.x, C.z, C.w + 0.4, C.d + 0.4);
  const office = officeHouse(b, C, lamps);
  for (const r of office.rects) block(...r);
  signOn(office.sign, 'office');
  // ---- the airport: you land in it ----
  const portRoof = new THREE.Group(), portHide = new Batch();
  const airport = buildAirport({ A: L.airport, b, hide: portHide, scene, roof: portRoof, bulbs: lamps.mini, block, seats, hang: hangSign, reindeer: reindeerGeo, Batch, stairs: L.exit });
  portHide.flush(portRoof);
  scene.add(portRoof);
  const miniGeo = lowSpec ? new THREE.IcosahedronGeometry(0.08, 0) : new THREE.SphereGeometry(0.075, 6, 4);
  // ---- the Husky Park and its trail round the village (core/husky-park.js) ----
  const park = buildHuskyPark({ L, scene, b: yard, block, hang: hangSign, bulbs: lamps, pools, light: lowSpec, ROOM });
  // ---- the ice hole in the lake's bay, by the sauna (core/arctic-bath.js) ----
  const avanto = buildAvanto({ L, scene, b: shore, block, bulbs: lamps, pools, door: doorOf(L.sauna) });
  shore.flushOne(scene); yard.flushOne(scene);
  // The lamps: a few instanced sets of glowing bulbs (no lights: cheap).
  for (const [k, mat, geo] of [['blue', blueLamp, lampGeo], ['warm', warmLamp, lampGeo], ['mini', warmLamp, miniGeo], ['red', new THREE.MeshBasicMaterial({ color: '#ff5a5a' }), miniGeo], ['green', new THREE.MeshBasicMaterial({ color: '#6aff9a' }), miniGeo]]) {
    const im = new THREE.InstancedMesh(geo, mat, lamps[k].length), m4 = new THREE.Matrix4();
    lamps[k].forEach(([x, y, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, y, z)));
    scene.add(im);
  }

  // A sleigh by the door, waiting for the 24th.
  sleighGeo(b, cx1 + 2.3, cz1 - 0.2, Math.PI / 2);
  for (const [i, c] of ['#1f8a4a', '#2f6fd6', '#e2b13c'].entries()) b.box(0.36, 0.36, 0.36, cx1 + 2.0 + (i % 2) * 0.1, 1.0, cz1 - 0.7 + i * 0.45, c, { ry: i });
  block(cx1 + 2.3, cz1 - 0.2, 3, 1.9);

  // ---- reindeer: two resting by Santa's sleigh, one walking the north-east corner ----
  const ab = new Batch();
  reindeerGeo(ab, cx1 + 5.2, cz1 - 1.6, -Math.PI / 2, true);
  reindeerGeo(ab, cx1 + 5.4, cz1 + 0.4, -Math.PI / 2 - 0.4, true);
  ab.flush(scene);
  block(cx1 + 5.3, cz1 - 0.6, 2.4, 3.6);
  const deer = new THREE.Group(); // two reindeer pulling a sleigh round the track
  const db = new Batch(); const pair = [[-0.62, 0], [0.62, 0]], legs = walkingLegs(pair); for (const [x, z] of pair) reindeerGeo(db, x, z, 0, false, { legs: false, harness: true });
  sleighGeo(db, 0, -2.7);
  db.flush(deer);
  deer.add(legs);
  // Two more by the hay, waiting for their turn.
  b.box(1.9, 0.5, 0.7, 14, 0.32, 23.4, '#8a5a34'); b.add(new THREE.SphereGeometry(0.5, 12, 7), '#d8b85e', 14, 0.5, 23.4, { sx: 1.7, sy: 0.7, sz: 0.6 });
  reindeerGeo(b, 13.4, 21.7, 0.12, false, { harness: true }); reindeerGeo(b, 14.8, 21.5, -0.2); reindeerGeo(b, 16.9, 23.2, -2.0, true);
  block(14, 23.4, 2, 0.8); block(14.1, 21.6, 2.3, 1.8); block(16.9, 23.2, 1.8, 1.4);
  scene.add(deer);
  // ---- the forest round the village: snowy spruce past the drifts ----
  const fb2 = new Batch();
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2 + (i % 3) * 0.02, r = 1 + (i * 0.618 % 1) * 0.35;
    const x = Math.cos(a) * (w / 2 + 8) * r, z = Math.sin(a) * (d / 2 + 8) * r;
    if (trailDist(x, z) > 9 && !(x > 55 && Math.abs(z - L.start.z) < 8)) spruceGeo(fb2, x, z, 7 + (i * 37 % 6));
  }
  // Woods behind the houses, and clumps along the way in from the airport.
  for (let i = 0; i < 62; i++) spruceGeo(fb2, -60 + (i % 31) * 3.95 + (i * 5 % 3) * 0.7, -38 - Math.floor(i / 31) * 6 - (i * 7 % 4), 6.5 + (i * 37 % 5));
  block(0, -45, w, 16);
  for (const [x, z, h] of [[-4.2, 33, 4.2], [19.5, 31, 5.5], [19.6, 35, 6.6], [-23.8, 37, 6], [-13.2, 16.6, 4.6], [-49.5, 21.4, 7], [-49, 13.6, 6.4], [-48.6, 30, 6], [48, 23, 6.6], [54.8, 22.8, 6], [39, 21, 5.4], [-27, 32, 6.5], [21, 38, 7], [27, 36, 6], [33, 39, 7], [38, 35, 5.5], [-31, 34, 5.5], [-36, 29, 7], [-38, 37, 6], [-33, 42, 7], [-40, 45, 6.5], [24, 45, 6.5], [31, 46, 7.5], [18, 47, 6]]) { spruceGeo(fb2, x, z, h); block(x, z, 1.2, 1.2); }
  fb2.flush(scene);
  b.flush(scene);

  // ---- the snow under it all: trodden ways and pools of warm light (one painted ground) ----
  const Pl = L.post, [S0, S1] = L.shops, door0 = [C.x, cz1 + 1], hub = [0, 6.5];
  pools.push([L.tree.x, L.tree.z, 7.5, 0.7], [F.x, F.z, 7, 0.55], [S.x, S.z + 0.6, 4, 0.7], [Wp.x, Wp.z + 0.4, 4.4, 0.75], [iglooDoor.x, iglooDoor.z, 3.6, 0.6], [C.x, cz1 + 1.2, 7.5, 0.85], [L.exit.x, L.exit.z, 4, 0.7], [L.airport.x, airport.z0 - 1.5, 5, 0.8]);
  scene.add(snowGround({ w, d, pools, ways: [
    [[L.airport.x, airport.z0], [4.6, 30], [4, 21], [0, 14], hub], [[4.6, 33], [-14, 29], [F.x + 4, F.z + 1.5]],
    [hub, [-5, 1], [-3.5, -9], door0], [[-3.5, -9], [Pl.x + 3.4, Pl.z + 6.5], [Pl.x, Pl.z + 5]], [[-5, 1], [-17, 1.5], [-26, 4.6]], [[-17, 1.5], [-20, 14], [F.x + 4.5, F.z]],
    [hub, [5, 1], [6, -10], door0], [[6, -10], [S0.x, S0.z + 5]], [[6, -10], [20, -16], [S1.x, S1.z + 5], [L.clinic.x, L.clinic.z + 5]], [[5, 1], [16, -1], [Wp.x, Wp.z + 2.2]],
    [[37, 0.5], [41, 9], [44, 14.6], [58, 14.4]], [[36, 0], [40, -5]], [[-26, 19.5], [-40, 20], [-42, 24]], [[-14, 29], [-20, 28.6]],
    [[0, 14], [8, 18.5], [17, 20.5]], [[16, -1], [37, 0.5], [L.gate.x, L.gate.z], [L.start.x - 9, L.start.z]], [[L.husky.x, L.gate.z], [L.husky.x, L.husky.z]], [[L.sauna.x + 3, L.sauna.z + 7.5], [-38, -10.5], [-33, 7], [-26, 4.6]], [[-17, 1.5], [-16.5, -10], [S.x + 3, S.z + 2], [S.x, S.z + 1.8]], [[5, 1], [15, 5], [iglooDoor.x, iglooDoor.z]],
  ] }));
  const snowing = snowfall(w, d);
  scene.add(snowing.points);

  // ---- the sky: stars, and now and then the northern lights (core/aurora.js) ----
  // Two sizes of stars, thicker along the Milky Way's band; most of the time they have the sky to themselves.
  for (const [n, size, color, band] of [[1100, 1.2, '#cfdcff', 0.45], [260, 2.1, '#ffffff', 0.2]]) {
    const pos = [];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, q = Math.random() < band, e = q ? 0 : 0.12 + Math.random() * 1.35, r = 180, v = new THREE.Vector3(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r);
      if (q) v.set(Math.cos(a) * r, (Math.random() + Math.random() - 1) * 34, Math.sin(a) * r).setLength(r).applyAxisAngle(new THREE.Vector3(0.8, 0, 0.6), 1.05);
      if (v.y > 14) pos.push(v.x, v.y, v.z);
    }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, fog: false })));
  }
  const aurora = createAurora(scene, { light: lowSpec, hemi, ice: [L.lake, L.pond] });

  const santa = createSantaFlight(scene, { light: lowSpec }); // (across the sky as they fade)

  // ---- motion: the fire, the aurora, the walking reindeer ----
  let t = 0;
  const animate = (dt) => {
    t += dt;
    snowing.tick(dt);
    flames.forEach((f, i) => { const k = 0.85 + Math.sin(t * 11 + i * 2) * 0.12 + Math.sin(t * 27 + i) * 0.06; f.scale.y = k * (i ? 1 : 0.8); });
    fireLight.intensity = 16 + Math.sin(t * 9) * 2.5 + Math.sin(t * 23) * 1.2;
    airport.turn(t); avanto.tick(dt);
    // The sleigh goes round its track, slowly.
    const T = L.track, a = (Date.now() / 1000 * SLEIGH_SPEED) % (Math.PI * 2); // (by the clock: everyone sees it at the same spot, with whoever rides it)
    deer.position.set(T.x + Math.cos(a) * T.rx, Math.abs(Math.sin(t * 5)) * 0.03, T.z + Math.sin(a) * T.rz);
    legs.step(t * 5);
    deer.rotation.y = Math.atan2(-Math.sin(a) * T.rx, Math.cos(a) * T.rz);
  };
  animate(0);

  return {
    scene, products: [], colliders, seats, clerk: null, trainer: null, barkeep: null, turntable: null, tv: null,
    room: { ...ROOM, x1: L.start.x + 4 }, exit: { ...L.exit }, entry: { ...L.entry }, noExit: true, // (home is by the plane's stairs: game/arctic.js, with the flight)
    stations: {},
    animate,
    // Not inside the igloo or a house, nor under the drifts at the edge.
    camBlocked: (x, z) => !park.racing && (Math.abs(x) > w / 2 - 2 && !park.inWay(x, z) || z > d / 2 - 3 || z < -36 || Math.hypot(x - I.x, z - I.z) < I.r + 0.4
      || (Math.abs(x - L.plane.x) < PLANE.len / 2 + 0.6 && Math.abs(z - L.plane.z) < 2)
      || airport.walls(x, z)
      || [L.post, C, ...L.shops, L.clinic, L.sauna, ...spans, ...[-1, 1].map((s) => ({ x: C.x + s * 8.2, z: C.z - 0.9, w: 4.4, d: 6 }))].some((H) => Math.abs(x - H.x) < H.w / 2 + 0.8 && Math.abs(z - H.z) < H.d / 2 + 0.8)),
    arctic: {
      holes: L.holes, lake: L.lake, fire: L.fire, iglooDoor, stallSpot, grandpa, wrapSpot, wrapElf,
      officeDoor: doorOf(C), giftDoor: doorOf(L.shops[0]), postDoor: doorOf(L.post), clinicDoor: doorOf(L.clinic), saunaDoor: doorOf(L.sauna), avanto: { ...avanto, smoke: saunaSmoke }, // (in front of each: where you come back out)
      airport: { ...airport, roof: portRoof },
      homes: L.homes, toys: L.toys, bakery: L.bakery, aurora, santa, husky: park, deer, track: L.track, circleZ: L.circleZ, post: L.post, square: L.square, shops: L.shops,
    },
  };
}

// The Igloo Café's room: the plain café room (core/interior.js) with walls of
// snow blocks and a pale blue floor (store.igloo).
export const iglooWall = () => snowBlockTexture();
