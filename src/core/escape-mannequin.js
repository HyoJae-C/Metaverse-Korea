// The Dongdaemun escape room (동대문 방탈출) 「눈 떼지 마」: the shop in front,
// a stall by the back stairs of a made-up clothes mall (no real mall's name,
// mark or plan). The game itself is a picture over the screen
// (game/escape-mannequin-stage.js), so there is only this room and the dark
// landing behind its shutter, where my body waits meanwhile.
// The rules: core/escape-mannequin-rules.js. Loaded with the room builder
// (core/interior.js), not in the first download.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';

export const ROOM_ESCAPE_MANNEQUIN = { w: 11, d: 16, h: 3.2 };
const DOOR = -3.4; // (the shutter down to the mall)
export const MANNEQUIN_LAYOUT = {
  walls: [DOOR], desk: { x: 3.4, z: 2.2 }, out: { x: 0, z: 1.6 }, in: { x: 0, z: -6 },
  props: [{ id: 'board', x: -5, z: 3.6 }, { id: 'window', x: -3.2, z: -2.6 }, { id: 'rack', x: -4.5, z: 0.6 }, { id: 'boxes', x: 4.6, z: -1.6 }, { id: 'notice', x: 2, z: -3.2 }, { id: 'clock', x: 5.2, z: 4.8 }],
};

// ---- clothes as they hang: half an outline from the neck down (mirrored), y from the hanger
export const CUTS = ['tee', 'shirt', 'coat', 'dress', 'hood', 'skirt'], DYES = [0xc24a44, 0x3f6fae, 0xd9a83f, 0x4f9560, 0x8f5fa6, 0xe6ddc8, 0x35406a, 0xc97a45, 0x86a3b8, 0x2f6a66];
export function garment(cut, color, s = 1) {
  const L = { tee: 0.62, shirt: 0.72, coat: 1.12, dress: 1.05, hood: 0.7, skirt: 0.62 }[cut], hem = { tee: 0.2, shirt: 0.2, coat: 0.25, dress: 0.33, hood: 0.22, skirt: 0.3 }[cut];
  const half = cut === 'skirt' ? [[0, -0.12], [0.14, -0.12], [0.15, -0.17], [hem, -L]] : cut === 'tee' ? [[0, -0.09], [0.07, -0.03], [0.2, -0.07], [0.36, -0.2], [0.29, -0.31], [0.2, -0.24], [hem, -L]] : cut === 'dress' ? [[0, -0.14], [0.08, -0.03], [0.17, -0.07], [0.16, -0.24], [0.13, -0.42], [hem, -L]] : [[0, -0.08], [0.07, -0.02], [0.2, -0.07], [0.29, -0.3], [0.34, -0.68], [0.25, -0.7], [0.2, -0.33], [hem, -L]];
  const sh = new THREE.Shape(); half.forEach(([x, y], i) => (i ? sh.lineTo(x * s, y * s) : sh.moveTo(x, y * s))); [...half].reverse().forEach(([x, y]) => sh.lineTo(-x * s, y * s));
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const tint = (g, c) => { const q = g.index ? g.toNonIndexed() : g, n = q.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); return q; };
  const parts = [tint(new THREE.ExtrudeGeometry(sh, { depth: 0.045, bevelEnabled: false }).translate(0, 0, -0.0225), color), tint(new THREE.TorusGeometry(0.03, 0.006, 5, 10, 4.4).translate(0, 0.03, 0), 0xb9bcc4)];
  const dark = new THREE.Color(color).multiplyScalar(0.62).getHex(), pale = new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.45).getHex();
  for (const z of [0.026, -0.026]) {
    if (cut === 'shirt' || cut === 'coat') { parts.push(tint(box(0.018 * s, (L - 0.12) * s, 0.008, 0, -(L / 2 + 0.05) * s, z), dark)); for (let i = 0; i < 4; i++) parts.push(tint(box(0.026 * s, 0.026 * s, 0.012, 0.03 * s, -(0.18 + i * 0.13) * s, z), pale)); }
    if (cut === 'coat') for (const x of [-0.11, 0.11]) parts.push(tint(box(0.11 * s, 0.03 * s, 0.01, x * s, -0.66 * s, z), dark));
    if (cut === 'hood') parts.push(tint(box(0.22 * s, 0.13 * s, 0.01, 0, -0.52 * s, z), dark)); if (cut === 'dress') parts.push(tint(box(0.29 * s, 0.045 * s, 0.01, 0, -0.42 * s, z), pale)); if (cut === 'skirt') parts.push(tint(box(0.29 * s, 0.05 * s, 0.01, 0, -0.145 * s, z), dark));
  }
  return mergeGeometries(parts);
}


const FONT = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export function buildEscapeMannequin(store, ROOM, EXIT) {
  const L = MANNEQUIN_LAYOUT, scene = new THREE.Scene(), colliders = [], b = new Batch(), W = ROOM.w / 2, S = ROOM.d / 2, N = -S, H = ROOM.h;
  scene.background = new THREE.Color('#0d0f14');
  scene.add(new THREE.HemisphereLight(0xfff0dc, 0x5a4a48, 1.5), new THREE.AmbientLight(0xffe6c8, 0.35));
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  const picture = (w, h, map, x, y, z, ry = 0, lit = false) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? new THREE.MeshBasicMaterial({ map }) : new THREE.MeshLambertMaterial({ map })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  const cyl = (r, h, x, y, z, c, o, r2 = r) => b.add(new THREE.CylinderGeometry(r2, r, h, 14), c, x, y, z, o);

  // ---- the shell: terrazzo squares, a cream wall over a wine dado, a brass line, a low ceiling with tubes
  const tiles = canvas(256, 256, (g, w) => { for (let i = 0; i < 4; i++) { g.fillStyle = (i % 2) ^ (i >> 1) ? '#c9b898' : '#a58d70'; g.fillRect((i % 2) * w / 2, (i >> 1) * w / 2, w / 2, w / 2); } for (let i = 0; i < 160; i++) { g.fillStyle = ['#8f3f45', '#efe6cf', '#6b5a48'][i % 3]; g.fillRect((i * 67) % w, (i * 101) % w, 4, 3); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(ROOM.w / 2, ROOM.d / 2);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tiles })));
  b.add(new THREE.PlaneGeometry(ROOM.w, ROOM.d).rotateX(Math.PI / 2), '#cfc6b4', 0, H, 0);
  const wall = (len, x, z, ry, c = '#dcc9a6') => { const o = { ry }, nx = Math.sin(ry), nz = Math.cos(ry); b.add(new THREE.PlaneGeometry(len, H), c, x, H / 2, z, o); b.box(len, 1, 0.05, x + nx * 0.02, 0.5, z + nz * 0.02, '#7f3340', o); b.box(len, 0.06, 0.08, x + nx * 0.03, 1.03, z + nz * 0.03, '#c9a25a', o); b.box(len, 0.12, 0.07, x + nx * 0.03, 0.06, z + nz * 0.03, '#4a1f28', o); };
  wall(ROOM.d, -W, 0, Math.PI / 2); wall(ROOM.d, W, 0, -Math.PI / 2); wall(ROOM.w, 0, S, Math.PI); wall(ROOM.w, 0, N, 0, '#3c4048');
  for (const s of [-1, 1]) wall(W - 1.15, s * (W + 1.15) / 2, DOOR, 0); b.box(2.3, 0.62, 0.3, 0, H - 0.31, DOOR, '#a8483f');
  for (const x of [-2.6, 2.6]) { b.box(1.5, 0.05, 0.2, x, H - 0.03, 2, '#efe9da'); cyl(0.025, 1.4, x, H - 0.08, 2, '#fffdf4', { rz: Math.PI / 2, basic: true }); }
  for (const s of [-1, 1]) { block(s * W, 0, 0.2, ROOM.d); block(s * (W + 1.15) / 2, DOOR, W - 1.15, 0.24); } block(0, S, ROOM.w, 0.2); block(0, N, ROOM.w, 0.2); block(0, DOOR, 2.3, 0.2);

  // ---- the shutter, pulled up as far as a knee, and nothing but dark under it
  for (let i = 0; i < 13; i++) { b.box(2.26, 0.15, 0.06, 0, 0.62 + i * 0.17, DOOR + 0.06, '#9aa3ad'); b.box(2.26, 0.02, 0.09, 0, 0.7 + i * 0.17, DOOR + 0.06, '#7b848e'); }
  b.add(new THREE.PlaneGeometry(2.26, 0.6), '#050608', 0, 0.28, DOOR + 0.05, { basic: true }); for (const s of [-1, 1]) b.box(0.09, 2.6, 0.14, s * 1.17, 1.3, DOOR + 0.06, '#5b6672');
  for (const s of [-1, 1]) { b.box(0.09, 0.05, 0.2, s * 0.13, 0.03, DOOR + 0.12, '#d8d0c2'); } // (two feet, just inside)
  picture(2.2, 0.5, canvas(704, 160, (g, w, h) => { g.fillStyle = '#a8483f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe9b0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 86px ${FONT}`; g.fillText('눈 떼지 마', w / 2, 66); g.font = `800 30px ${FONT}`; g.fillText("DON'T LOOK AWAY", w / 2, 132); }), 0, H - 0.31, DOOR + 0.17);

  // ---- the desk: a stall's counter with a till, a tape measure and folded shirts
  b.box(0.8, COUNTER_H - 0.05, 2.4, L.desk.x, (COUNTER_H - 0.05) / 2, L.desk.z, '#8a5f43'); b.box(0.92, 0.06, 2.52, L.desk.x, COUNTER_H - 0.02, L.desk.z, '#efe6cf'); for (let i = 0; i < 4; i++) b.box(0.03, 0.4, 0.46, L.desk.x - 0.41, 0.36, L.desk.z - 0.87 + i * 0.58, '#6a4531');
  b.box(0.34, 0.2, 0.3, L.desk.x + 0.1, COUNTER_H + 0.11, L.desk.z + 0.8, '#2d2f35'); b.box(0.02, 0.12, 0.22, L.desk.x - 0.08, COUNTER_H + 0.16, L.desk.z + 0.8, '#7fb8a4'); [0xc24a44, 0x3f6fae, 0xd9a83f].forEach((c, i) => b.box(0.34, 0.05, 0.42, L.desk.x, COUNTER_H + 0.035 + i * 0.05, L.desk.z - 0.7, '#' + c.toString(16))); b.add(new THREE.TorusGeometry(0.08, 0.02, 8, 18), '#f2c62f', L.desk.x - 0.1, COUNTER_H + 0.03, L.desk.z + 0.1, { rx: Math.PI / 2 });
  block(L.desk.x, L.desk.z, 0.95, 2.55);

  // ---- three dress forms in a lit window; the middle stand is empty
  const cloth = [];
  b.box(2.6, 0.3, 1, -3.4, 0.15, DOOR + 0.55, '#6a4a38'); b.box(2.6, 0.04, 1.02, -3.4, 0.31, DOOR + 0.55, '#efe6cf'); b.box(2.6, 0.12, 0.1, -3.4, 2.72, DOOR + 1, '#c9a25a'); for (const x of [-4.68, -2.12]) b.box(0.06, 2.5, 0.06, x, 1.55, DOOR + 1.02, '#c9a25a');
  [[-4.2, 'coat', 0x3f6fae], [-3.4, null], [-2.6, 'dress', 0xc24a44]].forEach(([x, cut, c]) => { const z = DOOR + 0.5; cyl(0.24, 0.04, x, 0.35, z, '#5a3a26'); cyl(0.02, 1.0, x, 0.85, z, '#8a5f43'); if (!cut) return; cyl(0.13, 0.5, x, 1.5, z, '#e4dac6', {}, 0.18); b.add(new THREE.SphereGeometry(0.18, 14, 8), '#e4dac6', x, 1.75, z, { sy: 0.45 }); cyl(0.05, 0.14, x, 1.88, z, '#e4dac6'); b.add(new THREE.SphereGeometry(0.045, 10, 8), '#8a5f43', x, 1.97, z); for (const s of [-1, 1]) cloth.push(garment(cut, c, 1.05).translate(x, 1.86, z + s * 0.17)); });
  block(-3.4, DOOR + 0.55, 2.6, 1);
  // ---- a rack of clothes along the west wall, more on the wall over the boxes
  cyl(0.025, 2.4, -4.75, 1.72, 0.6, '#b9bcc4', { rx: Math.PI / 2 }); for (const s of [-1, 1]) { cyl(0.025, 1.72, -4.75, 0.86, 0.6 + s * 1.15, '#b9bcc4'); b.box(0.6, 0.05, 0.05, -4.75, 0.05, 0.6 + s * 1.15, '#b9bcc4'); }
  for (let i = 0; i < 9; i++) cloth.push(garment(CUTS[(i * 5) % 6], DYES[(i * 3) % 10]).rotateY(Math.PI / 2 - 0.7 + (i % 3) * 0.1).translate(-4.75, 1.66, -0.36 + i * 0.24)); block(-4.75, 0.6, 0.6, 2.5);
  for (let i = 0; i < 4; i++) cloth.push(garment(CUTS[i], DYES[i * 2 + 1], 0.95).rotateY(-Math.PI / 2).translate(5.42, 2.6, -2.5 + i * 0.72));
  // ---- boxes for the night's deliveries, tied with tape
  [[4.7, 0.3, -2.3, 0.9], [4.75, 0.28, -1.35, 0.8], [4.7, 0.78, -2.2, 0.7]].forEach(([x, y, z, k]) => { b.box(k, 0.56 * (k > 0.85 ? 1.07 : 1), k * 0.85, x, y, z, '#c39a66'); b.box(k + 0.01, 0.57 * (k > 0.85 ? 1.07 : 1), 0.09, x, y, z, '#e0c89a'); }); block(4.7, -1.85, 1, 1.8);
  // ---- the record board, a notice, the clock that stopped
  b.box(0.06, 1.5, 2, -5.44, 1.85, 3.6, '#5a3a26'); b.box(0.05, 1.3, 1.8, -5.4, 1.85, 3.6, '#f3ead2'); for (let i = 0; i < 6; i++) b.box(0.03, 0.05, 1.3 - (i % 2) * 0.3, -5.37, 2.28 - i * 0.17, 3.6, i ? '#a89a80' : '#c9a25a');
  picture(0.62, 0.8, canvas(310, 400, (g, w, h) => { g.fillStyle = '#fff8e6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c33d31'; g.fillRect(0, 0, w, 74); g.textAlign = 'center'; g.fillStyle = '#fff8e6'; g.font = `900 46px ${FONT}`; g.fillText('야간 수칙', w / 2, 54, 280); g.fillStyle = '#2a2c31'; g.font = `800 30px ${FONT}`; ['1. 세어 보세요.', '2. 하나 많으면', '    뒤돌지 마세요.', '3. 눈을 떼지 마세요.'].forEach((x, i) => { g.textAlign = 'left'; g.fillText(x, 22, 130 + i * 46, 270); }); g.textAlign = 'center'; g.font = `700 20px ${FONT}`; g.fillText('COUNT THEM. KEEP LOOKING.', w / 2, 350, 280); }), 2, 1.75, DOOR + 0.05);
  cyl(0.3, 0.05, 5.44, 2.2, 4.8, '#2d2f35', { rz: Math.PI / 2 }); cyl(0.26, 0.06, 5.43, 2.2, 4.8, '#f4efe2', { rz: Math.PI / 2 }); b.box(0.07, 0.15, 0.022, 5.425, 2.155, 4.86, '#1d1f24', { rx: -2.27 }); b.box(0.07, 0.22, 0.016, 5.42, 2.15, 4.71, '#c8322a', { rx: 2.09 });
  // ---- the way out to the street, two plants, a bench of cushions
  b.add(new THREE.PlaneGeometry(2, 2.4), '#1f2a4a', EXIT.x, 1.2, S - 0.03, { ry: Math.PI, basic: true }); for (const s of [-1, 0, 1]) b.box(0.06, 2.4, 0.06, EXIT.x + s, 1.2, S - 0.05, '#c9a25a');
  for (const s of [-1, 1]) { const x = s * 1.7, z = S - 0.5; cyl(0.17, 0.4, x, 0.2, z, '#c97a45', {}, 0.23); for (let i = 0; i < 9; i++) b.add(new THREE.SphereGeometry(0.15, 8, 6), i % 2 ? '#4c7a4c' : '#5f9160', x + Math.cos(i * 2.4) * 0.16, 0.55 + i * 0.07, z + Math.sin(i * 2.4) * 0.16); block(x, z, 0.5, 0.5); }
  b.box(2, 0.3, 0.6, -4.2, 0.24, S - 0.5, '#2f5f5b'); b.box(2, 0.4, 0.14, -4.2, 0.55, S - 0.25, '#3f7a74'); for (const x of [-4.8, -3.6]) b.box(0.4, 0.3, 0.14, x, 0.5, S - 0.42, '#d9a83f', { rx: -0.3 }); block(-4.2, S - 0.5, 2.1, 0.7);
  b.flushOne(scene);
  scene.add(new THREE.Mesh(mergeGeometries(cloth), new THREE.MeshLambertMaterial({ vertexColors: true })));
  const l = new THREE.PointLight('#ffe2b0', 4, 12, 1.1); l.position.set(-2.6, 2.6, 0); scene.add(l);

  let behind = false;
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => Math.abs(x) > W - 0.25 || z > S - 0.25 || z < N + 0.25 || (behind ? z > DOOR - 0.25 : z < DOOR + 0.25),
    clerk: { x: L.desk.x + 1.0, z: L.desk.z, ry: -Math.PI / 2 }, stations: { visitors: [] },
    tick(dt, pos) { if (pos) behind = pos.z < DOOR; },
    escape: { layout: L, set() {} },
  };
}
