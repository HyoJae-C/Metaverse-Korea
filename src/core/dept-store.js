// MODU Department Store (모두백화점, stores.json "haneul-dept"): five floors
// of made-up luxury brands by Seokchon Lake, laid out like a real department
// store. Every floor has the same plan, seen from the door:
//
//        ┌──────┬────────── back boutique ──────────┬──────┐
//        │      │  (1F: the makeup counter's mirror) │      │
//        │ left ├─────────[fascia sign]──────────────┤right │
//        │ bou- ⌐            ▲ ▼ escalators          ⌐ bou- │
//        │tique │             (marble floor)         │tique │
//        ├──────┘                                    └──────┤
//        │     [lift] floor guide           information desk│
//        └───────────────────────[door]──────────────────────┘
//
// Each brand (stores.json "floors"[].brands: back, left, right) has its own
// wall colour, rug, fascia and two mannequins in its clothes; its products
// (each product's "floor" and "brand") hang along its wall. The escalators
// are the look of a department store; the lift by the door changes floors.
// Every floor is its own interior (core/museum.js museumFloorStore), and only
// the ground floor has the door out. The static pieces are merged into one
// mesh per colour, so a floor stays well inside the room draw-call budget.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { COUNTER_H } from './counter-face.js';
import { segmentsCross as crosses } from './collision.js';
import { localName } from './i18n.js';

export const ROOM_DEPT = { w: 36, d: 28, h: 5.4 };
const BACK = { x0: -8, x1: 8, z1: -8.6 }; // the back boutique, from the back wall to z1
const SIDE = { w: 6, z0: -11, z1: 3 }; // the side boutiques, along the side walls
const PART_H = 3.2; // the boutiques' walls and fascias, lower than the room
const ESC = { x: 1.5, z0: -3.5, z1: 4.5, w: 1.2 }; // the escalators: one each side of x = 0
export const DEPT_LIFT = { x: -8, z: 9.6 }; // where you stand to call the lift
const CORE_Z = 8.4; // the lift's shaft, its doors facing the entrance
const DESK = { x: 8, z: 8.4 };
const SPOT = 3; // metres between products on a wall
const SEAT_H = 0.38;
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
const SERIF = '"Didot", "Bodoni 72", "Times New Roman", Georgia, serif';

const baseOf = (store) => store.base || store;
export const deptFloorDef = (store, floor = store.floor || 1) => baseOf(store).floors?.find((f) => f.floor === floor) || null;
export const deptFloorList = (store) => (baseOf(store).floors || []).map((f) => f.floor);

// The lift's floor list (ui/museum-ui.js showLift): the floor's name and its brands.
export function deptFloors(store, lang) {
  return (baseOf(store).floors || []).map((f) => ({ floor: f.floor, lines: [localName(f.name, lang), f.brands.map((b) => b.name).join(' · ')] }));
}

// Where each product of this floor stands, in the order of store.products
// (already this floor's: museumFloorStore): [x, z, ry], back to its brand's
// wall. The back boutique's products line its back wall, the side ones
// theirs, centred on each boutique.
export function deptSpots(store, room = ROOM_DEPT) {
  const { w, d } = room;
  const by = [[], [], []];
  for (const p of store.products || []) by[Math.min(2, Math.max(0, p.brand | 0))].push(p);
  const centred = (n, mid, gap) => Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * gap);
  const sideMid = (SIDE.z0 + SIDE.z1) / 2, sideGap = Math.min(SPOT + 0.2, (SIDE.z1 - SIDE.z0 - 2) / Math.max(1, by[1].length, by[2].length));
  const at = new Map();
  centred(by[0].length, 0, SPOT).forEach((x, i) => at.set(by[0][i], [x, -d / 2 + 1.3, 0]));
  centred(by[1].length, sideMid, sideGap).forEach((z, i) => at.set(by[1][i], [-w / 2 + 0.8, z, Math.PI / 2]));
  centred(by[2].length, sideMid, sideGap).forEach((z, i) => at.set(by[2][i], [w / 2 - 0.8, z, -Math.PI / 2]));
  return (store.products || []).map((p) => at.get(p));
}

// A white marble floor with soft grey veins, in big tiles.
function marbleTex(room) {
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#f3f0ea'; g.fillRect(0, 0, W, H);
    let k = 7;
    const rnd = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(150,145,138,${0.12 + rnd() * 0.18})`;
      g.lineWidth = 0.6 + rnd() * 1.6;
      g.beginPath();
      let x = rnd() * W, y = rnd() * H;
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += (rnd() - 0.3) * 60; y += (rnd() - 0.5) * 40; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(120,110,95,0.25)'; g.lineWidth = 2;
    g.strokeRect(0, 0, W, H); // the tile joints
  }, { repeat: [room.w / 2.4, room.d / 2.4] });
}

// A brand's fascia: its name in big letters, what it sells under it.
function fasciaTex(b) {
  return canvasTex(1024, 128, (g, W, H) => {
    g.fillStyle = b.bg; g.fillRect(0, 0, W, H);
    g.fillStyle = b.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `600 64px ${SERIF}`;
    g.fillText(b.name.split('').join(' '), W / 2, 54);
    g.font = `600 22px ${FONT}`;
    g.fillText(b.sub, W / 2, 104);
  });
}

// The floor guide by the lift: every floor, this one marked.
function guideTex(store, floor) {
  const floors = [...(baseOf(store).floors || [])].reverse();
  return canvasTex(512, 640, (g, W, H) => {
    g.fillStyle = '#1d1d22'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#d4af37'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `600 40px ${SERIF}`;
    g.fillText('MODU', W / 2, 52);
    g.font = `600 20px ${FONT}`;
    g.fillText('모두백화점 · FLOOR GUIDE', W / 2, 92);
    const row = (H - 130) / Math.max(1, floors.length);
    floors.forEach((f, i) => {
      const y = 130 + i * row;
      if (f.floor === floor) { g.fillStyle = 'rgba(212,175,55,0.25)'; g.fillRect(16, y + 4, W - 32, row - 8); }
      g.fillStyle = '#d4af37'; g.textAlign = 'left';
      g.font = `700 44px ${FONT}`;
      g.fillText(`${f.floor}F`, 34, y + row / 2 - 8);
      g.fillStyle = '#f4efe2';
      g.font = `700 30px ${FONT}`;
      g.fillText(`${f.name.ko} · ${f.name.en}`, 130, y + row / 2 - 20);
      g.fillStyle = '#b9b2a2';
      g.font = `500 19px ${FONT}`;
      g.fillText(f.brands.map((b) => b.name).join(' · '), 130, y + row / 2 + 16);
    });
  });
}

// The makeup mirror's silvered glass: a soft sheen across it, a row of
// bulbs along the top like a dressing-room mirror.
function mirrorTex() {
  return canvasTex(512, 128, (g, W, H) => {
    const grad = g.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#dfe6ea'); grad.addColorStop(0.45, '#f7fafb'); grad.addColorStop(0.55, '#e9eff2'); grad.addColorStop(1, '#cfd8de');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff7e0';
    for (let x = 16; x < W; x += 32) { g.beginPath(); g.arc(x, 9, 5, 0, Math.PI * 2); g.fill(); }
  });
}

function labelTex(text, bg, ink, w = 512, h = 128, size = 54) {
  return canvasTex(w, h, (g, W, H) => {
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${size}px ${FONT}`;
    g.fillText(text, W / 2, H / 2 + 2);
  });
}

// Builds a floor's fittings. kit: { block } from core/interior.js. Returns
// { seats, clerk, lift, visitors }.
export function buildDept(scene, room, kit, store) {
  const { w, d } = room;
  const floor = store.floor || 1;
  const def = deptFloorDef(store, floor);
  const brands = def?.brands || [];
  const top = Math.max(...deptFloorList(store), 1);
  const { block } = kit;
  const seats = [], visitors = [];
  const screens = []; // what fades between the camera and you: { a, b (its line on the floor), meshes, signs }

  // Everything that never moves, by colour: merged into one mesh each at the end.
  const parts = new Map();
  const put = (geo, color, x, y, z, ry = 0, rx = 0) => {
    geo.rotateX(rx); geo.rotateY(ry); geo.translate(x, y, z);
    (parts.get(color) || parts.set(color, []).get(color)).push(geo);
  };
  const boxAt = (sx, sy, sz, x, y, z, color) => put(new THREE.BoxGeometry(sx, sy, sz), color, x, y, z);
  const planeAt = (pw, ph, x, y, z, ry, color) => put(new THREE.PlaneGeometry(pw, ph), color, x, y, z, ry);
  const flatAt = (pw, pd, x, y, z, color) => put(new THREE.PlaneGeometry(pw, pd).rotateX(-Math.PI / 2), color, x, y, z);
  const sign = (tex, pw, ph, x, y, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(x, y, z);
    m.rotation.y = ry;
    scene.add(m);
    return m;
  };

  // The marble floor, over the room's own.
  const marble = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: marbleTex(room) }));
  marble.position.y = 0.004;
  scene.add(marble);

  // The boutiques: [area, the wall it's against, the open side and its fascia].
  const sx0 = w / 2 - SIDE.w;
  const shops = [
    { x0: BACK.x0, x1: BACK.x1, z0: -d / 2, z1: BACK.z1, wall: { len: BACK.x1 - BACK.x0, x: 0, z: -d / 2 + 0.03, ry: 0 }, front: { len: BACK.x1 - BACK.x0, x: 0, z: BACK.z1, ry: 0 }, sides: 'x' },
    { x0: -w / 2, x1: -sx0, z0: SIDE.z0, z1: SIDE.z1, wall: { len: SIDE.z1 - SIDE.z0, x: -w / 2 + 0.03, z: (SIDE.z0 + SIDE.z1) / 2, ry: Math.PI / 2 }, front: { len: SIDE.z1 - SIDE.z0, x: -sx0, z: (SIDE.z0 + SIDE.z1) / 2, ry: Math.PI / 2 }, sides: 'z' },
    { x0: sx0, x1: w / 2, z0: SIDE.z0, z1: SIDE.z1, wall: { len: SIDE.z1 - SIDE.z0, x: w / 2 - 0.03, z: (SIDE.z0 + SIDE.z1) / 2, ry: -Math.PI / 2 }, front: { len: SIDE.z1 - SIDE.z0, x: sx0, z: (SIDE.z0 + SIDE.z1) / 2, ry: -Math.PI / 2 }, sides: 'z' },
  ];
  const T = 0.15;
  shops.forEach((s, k) => {
    const b = brands[k];
    if (!b) return;
    const cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
    flatAt(s.x1 - s.x0 - 0.3, s.z1 - s.z0 - 0.3, cx, 0.008, cz, b.rug); // its rug
    planeAt(s.wall.len, PART_H, s.wall.x, PART_H / 2, s.wall.z, s.wall.ry, b.wall); // its wall colour
    put(new THREE.BoxGeometry(s.wall.len, 0.06, 0.04), '#c9a24a', s.wall.x, PART_H, s.wall.z, s.wall.ry); // a gold line on top
    // The brand's name again on its own wall, over the rails, as boutiques do.
    const lw = Math.min(s.wall.len - 2, 4.8), lo = new THREE.Vector3(Math.sin(s.wall.ry), 0, Math.cos(s.wall.ry)).multiplyScalar(0.03);
    const ftex = fasciaTex(b);
    sign(ftex, lw, lw / 8, s.wall.x + lo.x, 2.78, s.wall.z + lo.z, s.wall.ry);
    // Its two side walls and the fascia over its open side (the brand's sign
    // on its face): faded while they stand between the camera and you, so
    // you can see yourself inside the boutique (see, below).
    const fade = new THREE.MeshLambertMaterial({ color: b.wall, transparent: true });
    const solid = (geo, material, x, y, z, ry, a, c) => {
      const m = new THREE.Mesh(geo.rotateY(ry), material);
      m.position.set(x, y, z);
      scene.add(m);
      screens.push({ a, b: c, meshes: [m], signs: [] });
      return screens.at(-1);
    };
    if (s.sides === 'x') for (const x of [s.x0, s.x1]) { solid(new THREE.BoxGeometry(T, PART_H, s.z1 - s.z0), fade, x, PART_H / 2, cz, 0, [x, s.z0], [x, s.z1]); block(x, cz, T + 0.1, s.z1 - s.z0); }
    else for (const z of [s.z0, s.z1]) { solid(new THREE.BoxGeometry(s.x1 - s.x0, PART_H, T), fade, cx, PART_H / 2, z, 0, [s.x0, z], [s.x1, z]); block(cx, z, s.x1 - s.x0, T + 0.1); }
    const f = s.front, fh = 0.7, fy = PART_H + fh / 2 - 0.35;
    const half = new THREE.Vector3(Math.cos(f.ry), 0, -Math.sin(f.ry)).multiplyScalar(f.len / 2);
    const fascia = solid(new THREE.BoxGeometry(f.len, fh, T), new THREE.MeshLambertMaterial({ color: b.bg, transparent: true }), f.x, fy, f.z, f.ry, [f.x - half.x, f.z - half.z], [f.x + half.x, f.z + half.z]);
    const out = new THREE.Vector3(Math.sin(f.ry), 0, Math.cos(f.ry)).multiplyScalar(T / 2 + 0.01);
    const sw = Math.min(f.len - 0.4, 7);
    fascia.signs.push(sign(ftex, sw, sw / 8, f.x + out.x, fy, f.z + out.z, f.ry));
    // Two mannequins at the opening, in the brand's first clothes.
    const own = (store.products || []).filter((p) => (p.brand | 0) === k);
    const inward = new THREE.Vector3(-Math.sin(f.ry), 0, -Math.cos(f.ry)); // from the open side into the shop
    const side = new THREE.Vector3(Math.cos(f.ry), 0, -Math.sin(f.ry));
    for (const [j, sgn] of [[0, -1], [1, 1]]) {
      const c = own[j % Math.max(1, own.length)]?.color || b.bg;
      const p = new THREE.Vector3(f.x, 0, f.z).addScaledVector(side, sgn * (f.len / 2 - 1)).addScaledVector(inward, 0.8);
      mannequin(put, p.x, p.z, f.ry, c);
      block(p.x, p.z, 0.6, 0.6);
    }
    // A shopper already looking round (not on a product's own spot).
    const v = new THREE.Vector3(f.x, 0, f.z).addScaledVector(inward, s.sides === 'x' ? 1.4 : 2.4).addScaledVector(side, 1.6);
    visitors.push({ x: v.x, z: v.z, ry: f.ry + Math.PI });
  });

  // 1F: the makeup counter in the back boutique, a long mirror with chairs:
  // sit down to choose a lipstick or a blush (the lip shops' menu, game/beauty.js).
  if (floor === 1) {
    const n = 3, mw = n * 2.6, mz = -d / 2 + 0.12;
    boxAt(mw + 0.2, 1.75, 0.08, 0, 1.55, mz, '#e9dcc8');
    // A silvered glass, not a live mirror: a reflection draws the whole floor
    // a second time (over the room's draw-call budget); in the chair the
    // camera looks at your face itself (game/beauty.js).
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(mw, 1.55), new THREE.MeshBasicMaterial({ map: mirrorTex() }));
    glass.position.set(0, 1.55, mz + 0.05);
    scene.add(glass);
    boxAt(mw, 0.08, 0.42, 0, 0.72, mz + 0.25, '#fbf6ee');
    const shades = ['#c8323f', '#e07a6a', '#b0476a', '#d98a8a'];
    for (let i = 0; i < n; i++) {
      const mx = (i - (n - 1) / 2) * (mw / n);
      shades.forEach((c, k) => {
        boxAt(0.05, 0.12, 0.05, mx - 0.3 + k * 0.12, 0.82, mz + 0.25, '#1d1d22');
        boxAt(0.04, 0.06, 0.04, mx - 0.3 + k * 0.12, 0.91, mz + 0.25, c);
      });
      const cz = mz + 1.15;
      boxAt(0.6, 0.12, 0.6, mx, SEAT_H, cz, '#f2e6e9');
      boxAt(0.6, 0.6, 0.1, mx, SEAT_H + 0.35, cz + 0.28, '#f2e6e9');
      boxAt(0.12, SEAT_H, 0.12, mx, SEAT_H / 2, cz, '#c9a24a');
      seats.push({ x: mx, z: cz, ry: Math.PI, stand: [mx, cz + 1], beauty: 'lips', mirrorZ: mz });
      block(mx, cz, 0.7, 0.7);
    }
    block(0, mz + 0.25, mw, 0.5);
    // Glass cases of perfume and skincare either side of the mirror.
    for (const x of [-6, 6]) {
      boxAt(1.8, 0.9, 0.7, x, 0.45, -d / 2 + 1.4, '#fbf6ee');
      boxAt(1.8, 0.04, 0.7, x, 0.92, -d / 2 + 1.4, '#c9a24a');
      ['#f2d7a0', '#e8b4c4', '#cfe0f0', '#f6efe6', '#d9c0f0'].forEach((c, k) => boxAt(0.14, 0.2 + (k % 2) * 0.08, 0.14, x - 0.6 + k * 0.3, 1.05 + (k % 2) * 0.04, -d / 2 + 1.4, c));
      block(x, -d / 2 + 1.4, 1.9, 0.8);
    }
  }

  // The escalators: up on the right, down on the left, glass sides.
  const rise = room.h, run = ESC.z1 - ESC.z0, len = Math.hypot(rise, run), tilt = Math.atan2(rise, run);
  for (const s of [-1, 1]) {
    const x = s * ESC.x;
    put(new THREE.BoxGeometry(ESC.w, 0.35, len), '#8a8f99', x, rise / 2, (ESC.z0 + ESC.z1) / 2, 0, tilt); // the truss
    put(new THREE.BoxGeometry(ESC.w - 0.2, 0.02, len), '#3b3d44', x, rise / 2 + 0.185, (ESC.z0 + ESC.z1) / 2, 0, tilt); // the steps
    for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.06, 0.08, len + 0.6), '#1d1d22', x + e * (ESC.w / 2), rise / 2 + 1.05, (ESC.z0 + ESC.z1) / 2, 0, tilt); // handrails
    boxAt(ESC.w + 0.3, 0.06, 1.2, x, 0.03, ESC.z1 + 0.6, '#b8bcc2'); // the landing plate
  }
  const glassMat = new THREE.MeshLambertMaterial({ color: '#cfe6ee', transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const glassGeos = [];
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const g = new THREE.PlaneGeometry(len, 1).rotateY(Math.PI / 2).rotateX(tilt);
    g.translate(s * ESC.x + e * (ESC.w / 2), rise / 2 + 0.6, (ESC.z0 + ESC.z1) / 2);
    glassGeos.push(g);
  }
  scene.add(new THREE.Mesh(mergeGeometries(glassGeos), glassMat));
  block(0, (ESC.z0 + ESC.z1) / 2, 2 * ESC.x + ESC.w + 0.4, run + 0.6);
  const up = floor < top ? `▲ ${floor + 1}F` : '', down = floor > 1 ? `▼ ${floor - 1}F` : '';
  if (up) sign(labelTex(up, '#1d1d22', '#ffffff', 256, 96, 52), 1.1, 0.42, ESC.x, 2.4, ESC.z1 + 0.05, 0);
  if (down) sign(labelTex(down, '#1d1d22', '#ffffff', 256, 96, 52), 1.1, 0.42, -ESC.x, 2.4, ESC.z1 + 0.05, 0);
  for (const s of [-1, 1]) boxAt(0.06, 2.2, 0.06, s * ESC.x, 1.1, ESC.z1 + 0.02, '#1d1d22'); // their posts

  // The lift: a shaft with steel doors and the floor over them, the floor guide beside it.
  const L = DEPT_LIFT;
  boxAt(3.2, 3.4, 1, L.x, 1.7, CORE_Z, '#e7e1d6');
  boxAt(1.7, 2.3, 0.04, L.x, 1.15, CORE_Z + 0.52, '#b8bcc2');
  boxAt(0.02, 2.3, 0.05, L.x, 1.15, CORE_Z + 0.53, '#8a8f99'); // the gap between the doors
  boxAt(2, 0.1, 0.06, L.x, 2.35, CORE_Z + 0.52, '#c9a24a');
  sign(labelTex(`${floor}F`, '#1d1d22', '#ff9a3c', 256, 96, 60), 0.6, 0.22, L.x, 2.75, CORE_Z + 0.52, 0);
  block(L.x, CORE_Z, 3.3, 1.1);
  const gx = L.x + 2.6;
  boxAt(1.3, 2.3, 0.08, gx, 1.15, CORE_Z + 0.2, '#1d1d22');
  sign(guideTex(store, floor), 1.2, 1.5, gx, 1.35, CORE_Z + 0.25, 0);
  block(gx, CORE_Z + 0.2, 1.4, 0.3);

  // The information desk on the other side of the door, the concierge behind it.
  boxAt(3, COUNTER_H, 0.8, DESK.x, COUNTER_H / 2, DESK.z, '#fbf6ee');
  boxAt(3.06, 0.05, 0.86, DESK.x, COUNTER_H + 0.025, DESK.z, '#c9a24a');
  block(DESK.x, DESK.z, 3.1, 0.9);
  sign(labelTex('INFORMATION · 안내', '#1d1d22', '#d4af37', 768, 128, 50), 2.4, 0.4, DESK.x, 2.6, DESK.z - 0.9, 0);
  boxAt(2.5, 0.45, 0.04, DESK.x, 2.6, DESK.z - 0.92, '#1d1d22');
  for (const s of [-1, 1]) boxAt(0.03, PART_H - 2.6 + 1.2, 0.03, DESK.x + s * 1.1, 2.6 + (PART_H - 2.6 + 1.2) / 2 - 0.2, DESK.z - 0.92, '#8a8f99');

  // Big planters by the escalators, and benches to rest on facing them.
  for (const s of [-1, 1]) {
    boxAt(0.9, 0.7, 0.9, s * 6, 0.35, 5.5, '#efe9de');
    put(new THREE.IcosahedronGeometry(0.75, 1), '#6fae6a', s * 6, 1.35, 5.5);
    block(s * 6, 5.5, 1, 1);
    // (along z, facing the escalators)
    boxAt(0.55, 0.1, 1.8, s * 6, SEAT_H, 1.5, '#8a5a3a');
    boxAt(0.45, SEAT_H, 1.7, s * 6, SEAT_H / 2, 1.5, '#e9e2d6');
    for (const dz of [-0.45, 0.45]) seats.push({ x: s * 6, z: 1.5 + dz, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, stand: [s * 6 - s * 0.9, 1.5 + dz] });
    block(s * 6, 1.5, 0.55, 1.8);
  }

  for (const [color, geos] of parts) scene.add(new THREE.Mesh(mergeGeometries(geos.map((g) => g.index ? g.toNonIndexed() : g)), new THREE.MeshLambertMaterial({ color })));
  for (const v of visitors) block(v.x, v.z, 0.5, 0.5);
  // Each frame (main.js): you at (px, pz), the camera at (cx, cz2).
  const see = (px, pz, cx, cz2) => {
    for (const sc of screens) {
      const hide = cx != null && crosses(px, pz, cx, cz2, sc.a[0], sc.a[1], sc.b[0], sc.b[1]);
      const o = hide ? 0.18 : 1;
      for (const m of sc.meshes) {
        if (m.material.opacity === o) continue;
        m.material.opacity = o;
        m.material.depthWrite = !hide;
      }
      for (const sg of sc.signs) sg.visible = !hide;
    }
  };
  return { seats, clerk: { x: DESK.x, z: DESK.z - 0.75, ry: 0 }, lift: { ...L }, visitors, see };
}

// A faceless shop mannequin in one colour of clothes: a round base, a pole,
// the body in the garment's colour, white arms and head.
function mannequin(put, x, z, ry, color) {
  put(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 16), '#1d1d22', x, 0.025, z);
  put(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), '#c9a24a', x, 0.4, z);
  put(new THREE.CylinderGeometry(0.17, 0.13, 0.75, 12), color, x, 1.12, z, ry);
  put(new THREE.SphereGeometry(0.18, 12, 8).scale(1.2, 0.5, 0.8), color, x, 1.47, z, ry);
  for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.045, 0.04, 0.6, 8), color, x + Math.cos(ry) * s * 0.24, 1.18, z - Math.sin(ry) * s * 0.24, ry);
  put(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8), '#f1ece4', x, 1.58, z);
  put(new THREE.SphereGeometry(0.13, 14, 10).scale(0.9, 1.15, 1), '#f1ece4', x, 1.75, z);
}
