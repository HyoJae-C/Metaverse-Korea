// The Myeongdong escape room (명동 방탈출) 「범인은 나」: rooms 1107 and 1109 of
// a made-up hotel (no real one's name, mark or plan), the corridor before
// them, and the hotel's lobby, which is also the shop's own front.
// The two rooms are one plan mirrored about the wall between them (x = 0):
// 1107 is mine (west), 1109 is where someone practised being me (east).
// Places in a room are given as u, metres from that wall, so one plan builds
// both. The way between them is behind 1107's wardrobe. The lift moves me
// between the lobby and the eleventh floor (game/escape-double-ui.js).
// The rules: core/escape-double-rules.js. Loaded with the room builder
// (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';
import { SIGHT } from './escape-double-rules.js';

export const ROOM_ESCAPE_DOUBLE = { w: 18, d: 46, h: 3.4 };
export const PLAN = {
  w: 7.6, north: -4, south: 4, hall: 6.6, h: 3.1,
  way: { z: 0.75, w: 1.05, h: 2.15 }, door: { u: 2.5, w: 1.1, h: 2.2 },
  bath: { u: 4.7, z: 1.5 }, bed: { u: 6.35, z: -1.2 }, tea: { u: 3.1, z: -2.7 },
};
// 1107's furniture that can be pushed, and the places each can stand in
// (0: as it stands this morning; the others: where it may have stood last night).
export const PLACES = {
  chair: [{ u: 4.3, z: 0.85, ry: -2.6 }, { u: 2.15, z: -2.75, ry: -1.25 }, { u: 1.55, z: -0.45, ry: -1.4 }, { u: 3.2, z: -1.3, ry: 1.5 }],
  lamp: [{ u: 3.9, z: -3.45, ry: 0 }, { u: 1.2, z: -3.4, ry: 0 }, { u: 5.4, z: -3.4, ry: 0 }, { u: 3.5, z: 3.55, ry: 0 }],
  wardrobe: [{ u: 0.36, z: 0.75, ry: Math.PI }, { u: 0.36, z: 2.75, ry: Math.PI }, { u: 6.15, z: 1.13, ry: Math.PI / 2 }],
};
// Where the photo on the thief's board may have been taken from, in 1107: [x, z]; from this high, towards the window.
export const VIEWS = [[-3.0, 3.0], [-1.4, 1.75], [-4.15, 2.0], [-4.6, 0.3], [-2.6, 0.7]];
export const VIEW_EYE = 2.15, VIEW_AT = [-3.3, 0.9, -3.6];
// The eight guests in the lobby: [x, z].
export const GUEST_AT = [[-6.4, 14.1], [-3.5, 14.1], [3.5, 14.1], [6.4, 14.1], [-6.4, 17.3], [-3.4, 17.3], [1.5, 17.1], [-6, 20.5]];
const guestRy = ([x, z]) => Math.atan2(0 - x, 15.6 - z);
export const GUEST_RY = GUEST_AT.map(guestRy);
export const ZONES = { lobby: [-8, 8, 12, 23], r1107: [-7.6, 0, -4, 4], r1109: [0, 7.6, -4, 4], hall: [-7.6, 7.6, 4, 6.6] };

export const DOUBLE_LAYOUT = {
  zones: ZONES, walls: [12],
  desk: { x: 5.6, z: 19.6 }, out: { x: 0, z: 18.6 }, in: { x: -4.3, z: -0.4 },
  lift: { x: 6.9, z: 5.3 }, lobby: { x: 0, z: 13.4, ry: 0 },
  props: [
    // the lobby
    { id: 'board', x: -7.7, z: 19 }, { id: 'stand', x: 0, z: 15.4 }, { id: 'tv0', x: 7.7, z: 16.4 },
    ...GUEST_AT.map(([x, z], i) => ({ id: 'g' + i, x, z })),
    // 1107
    { id: 'note', x: -5.6, z: -1.2 }, { id: 'curtain', x: -5.0, z: -3.6 }, { id: 'switch', x: -3.35, z: 3.85 },
    { id: 'clock', x: -7.2, z: 0.2 }, { id: 'plant', x: -7.1, z: -3.5 }, { id: 'minibar', x: -0.6, z: -1.5 }, { id: 'tv', x: -0.4, z: -2.6 }, { id: 'tea', x: -3.1, z: -2.7 },
    { id: 'chair', x: -4.3, z: 0.85 }, { id: 'lamp', x: -3.9, z: -3.45 }, { id: 'wardrobe', x: -0.36, z: 0.75 }, { id: 'waydoor', x: -0.15, z: 0.75 },
    { id: 'towels', x: -5.8, z: 1.7 }, { id: 'mydoor', x: -2.5, z: 3.9 }, { id: 'case', x: -1.35, z: 3.5 },
    // 1109
    { id: 'waydoor2', x: 0.15, z: 0.75 }, { id: 'photos', x: 6.05, z: 1.4 }, { id: 'rack', x: 0.6, z: 2.75 }, { id: 'wig', x: 0.42, z: -2.6 },
    { id: 'bar2', x: 0.6, z: -1.5 }, { id: 'bed2', x: 5.5, z: -1.2 }, { id: 'plant2', x: 7.1, z: -3.5 }, { id: 'bath2', x: 5.6, z: 3.5 }, { id: 'door2', x: 2.5, z: 3.9 },
  ],
};
// The four places the thief could leave the bag's load (the rules' hide: 0 to 3), and where one stands at each.
export const HIDE_PROPS = ['bed2', 'bar2', 'plant2', 'bath2'];
export const HIDE_AT = [{ x: 4.85, z: -1.2, ry: Math.PI / 2 }, { x: 1.25, z: -1.5, ry: -Math.PI / 2 }, { x: 6.5, z: -3.2, ry: 1.9 }, { x: 5.6, z: 2.85, ry: 0 }];
const DOT_AT = { clock: [-7.055, 0.665, 0.26], plant: [-6.95, 0.82, -3.36], minibar: [-0.71, 0.62, -1.72] };

const C = {
  wall: '#e9dfcd', panel: '#7b5236', panelDark: '#5a3a26', trim: '#c9a25a', ceil: '#f4eee2', oak: '#9a6b43', oakDark: '#6f4a2e',
  linen: '#fbf8f1', linenShade: '#e6dfd1', throw: '#2f5d62', cushion: '#c7793f', head: '#3f6b6f', headDark: '#33585c',
  velvet: '#c26b4a', velvetDark: '#a3553a', brass: '#c9a25a', shade: '#fff0cf', black: '#1d1f23', marble: '#efece6', marbleDark: '#cfc9bf',
  tile: '#dfe6e4', steel: '#b9c0c4', curtain: '#b78a5c', curtainDark: '#9c7349', sheer: '#f6f1e6', towel: '#ffffff', leaf: '#4c7a4c', case: '#d9583b', caseDark: '#b3432b',
};

const LIT = [3.2, 5]; // the bedside lamps, the ceiling light

const canvas = (w, h, paint) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
};
// Carpet: a woven ground with thin gold diamonds.
const carpet = () => {
  const t = canvas(256, 256, (g, w, h) => {
    g.fillStyle = '#3d5257'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = (y / 4) % 2 * 2; x < w; x += 4) { g.fillStyle = (x * 7 + y * 13) % 5 < 2 ? '#445b60' : '#384c51'; g.fillRect(x, y, 2, 2); }
    g.strokeStyle = '#b79a5e'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.lineTo(0, h / 2); g.closePath(); g.stroke();
    g.fillStyle = '#b79a5e'; g.beginPath(); g.arc(w / 2, h / 2, 7, 0, 7); g.arc(0, 0, 7, 0, 7); g.fill();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};
// Seoul out of the window (made-up skyline, the tower on its hill).
const skyline = () => canvas(512, 256, (g, w, h) => {
  const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#8fbfe8'); s.addColorStop(1, '#fbe6c8'); g.fillStyle = s; g.fillRect(0, 0, w, h);
  g.fillStyle = '#7fa08a'; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.42, h * 0.2, w, h); g.fill();
  g.fillStyle = '#eef0ee'; g.fillRect(w * 0.43 - 3, h * 0.2, 6, h * 0.36); g.fillRect(w * 0.43 - 12, h * 0.33, 24, 12);
  for (let i = 0; i < 26; i++) { const bw = 14 + (i * 37) % 22, bh = 40 + (i * 53) % 74, x = i * 21 - 8; g.fillStyle = ['#d8d3c8', '#c3cbd0', '#e4d6c2', '#b9c3bd'][i % 4]; g.fillRect(x, h - bh, bw, bh); g.fillStyle = '#7f95a5'; for (let y = h - bh + 6; y < h - 6; y += 9) for (let k = 3; k < bw - 4; k += 6) g.fillRect(x + k, y, 3, 4); }
});

// The news on the TV: whose face it is comes from the player (photo: a texture's image, or none).
export function newsTexture(photo, { tag = '속보', line = '황금 거북이 도둑 공개 수배', hero = false } = {}) {
  return canvas(640, 360, (g, w, h) => {
    g.fillStyle = hero ? '#8a5a12' : '#22314f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.fillStyle = hero ? (i % 2 ? '#b57a1c' : '#d79a2c') : i % 2 ? '#273859' : '#1d2a45'; g.fillRect(i * 72, 0, 72, h); }
    if (photo) g.drawImage(photo, 170, 10, 300, 285);
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(170, 10, 300, 285);
    const c = hero ? '#1f7a4d' : '#d42f2f';
    g.fillStyle = c; g.fillRect(0, 285, w, 75); g.fillStyle = '#ffffff'; g.fillRect(0, 285, 120, 75);
    g.fillStyle = c; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, 60, 323, 108);
    g.fillStyle = '#ffffff'; g.font = 'bold 36px sans-serif'; g.fillText(line, 380, 323, 500);
  });
}

// The two rooms, into `scene`; `colliders` gets what stops me. → the parts the game moves.
function buildRooms(scene, colliders) {
  const P = PLAN, parts = {}, trash = [], basics = { mine: [], other: [] };
  const lambert = (o) => { const m = new THREE.MeshLambertMaterial(o); trash.push(m); if (o.map) trash.push(o.map); return m; };
  const rug = carpet(), sky = skyline();
  const block = (x, z, sx, sz, off) => { colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) }); };

  // One guest room. s: -1 for 1107 (west), 1 for 1109 (east).
  const guest = (s, key) => {
    const X = (u) => s * u, b = new Batch(), mine = s < 0;
    const box = (w, h, d, u, y, z, c, o = {}) => b.box(w, h, d, X(u), y, z, c, { ...o, ry: (o.ry || 0) * s, rz: (o.rz || 0) * s });
    const cyl = (r, h, u, y, z, c, r2 = r, seg = 18, o) => b.add(new THREE.CylinderGeometry(r2, r, h, seg), c, X(u), y, z, o);
    const { w: W, h: H, north: N, south: S } = P, mid = (N + S) / 2, D = S - N;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), lambert({ map: rug }));
    { const uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W / 0.95, uv.getY(i) * D / 0.95); }
    floor.position.set(X(W / 2), 0, mid); scene.add(floor);
    // walls: plaster over a panelled dado, a brass line between
    const wallN = (z, ry, holes) => { let at = 0; for (const [u0, u1, y0, y1] of [...holes, [W, W, 0, 0]]) { if (u0 > at) b.add(new THREE.PlaneGeometry(u0 - at, H), C.wall, X((at + u0) / 2), H / 2, z, { ry }); if (u1 > u0) { if (y0 > 0) b.add(new THREE.PlaneGeometry(u1 - u0, y0), C.wall, X((u0 + u1) / 2), y0 / 2, z, { ry }); if (y1 < H) b.add(new THREE.PlaneGeometry(u1 - u0, H - y1), C.wall, X((u0 + u1) / 2), (H + y1) / 2, z, { ry }); } at = u1; } };
    const dr = P.door, d0 = dr.u - dr.w / 2, d1 = dr.u + dr.w / 2;
    wallN(N, 0, [[1.4, 5.6, 0.35, 2.75]]); wallN(S, Math.PI, [[d0, d1, 0, dr.h]]);
    b.add(new THREE.PlaneGeometry(D, H), C.wall, X(W), H / 2, mid, { ry: -s * Math.PI / 2 });
    const y0 = P.way.z - P.way.w / 2, y1 = P.way.z + P.way.w / 2; // the wall between, with the way through
    for (const [z0, z1, lo] of [[N, y0, 0], [y1, S, 0], [y0, y1, P.way.h]]) b.add(new THREE.PlaneGeometry(z1 - z0, H - lo), C.wall, X(0.06), (H + lo) / 2, (z0 + z1) / 2, { ry: s * Math.PI / 2 });
    b.add(new THREE.PlaneGeometry(W, D).rotateX(Math.PI / 2), '#d9cfbd', X(W / 2), H, mid, { basic: true });
    const dado = (u, z, len, along) => { // (along x: true)
      const w = along ? len : 0.04, d = along ? 0.04 : len;
      box(w, 0.9, d, u, 0.45, z, C.panel); box(along ? len : 0.06, 0.05, along ? 0.06 : len, u, 0.92, z, C.trim); box(along ? len : 0.06, 0.12, along ? 0.06 : len, u, 0.06, z, C.panelDark);
      const n = Math.max(1, Math.round(len / 0.75));
      for (let i = 0; i < n; i++) { const p = (i + 0.5) / n * len - len / 2; box(along ? len / n - 0.18 : 0.05, 0.56, along ? 0.05 : len / n - 0.18, along ? u + p : u, 0.5, along ? z : z + p, C.oakDark); }
    };
    dado(0.1, (N + y0) / 2, y0 - N - 0.02, false); dado(0.1, (y1 + S) / 2, S - y1 - 0.02, false);
    dado(W - 0.03, (N + P.bath.z) / 2, P.bath.z - N, false);
    dado(d0 / 2, S - 0.03, d0 - 0.1, true); dado((d1 + P.bath.u) / 2, S - 0.03, P.bath.u - d1 - 0.1, true);
    for (const [z, len, u] of [[N + 0.05, W, W / 2], [S - 0.05, W, W / 2]]) box(len, 0.1, 0.1, u, H - 0.05, z, C.trim);
    // the window: the city, a sheer, heavy folded curtains (closed: the room goes dark)
    const view = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: sky })); view.position.set(X(3.5), 1.6, N - 0.6); scene.add(view); trash.push(view.material);
    for (const u of [1.4, 2.8, 4.2, 5.6]) box(0.06, 2.4, 0.08, u, 1.55, N + 0.02, C.oakDark);
    for (const y of [0.35, 2.75]) box(4.3, 0.07, 0.14, 3.5, y, N + 0.04, C.oakDark);
    cyl(0.028, 5.4, 3.5, 2.88, N + 0.24, C.brass, 0.028, 10, { rz: Math.PI / 2 });
    const drape = new THREE.Group(); scene.add(drape);
    const fold = (u0, u1, n) => { const d = new Batch(); for (let i = 0; i < n; i++) { const u = u0 + (u1 - u0) * (i + 0.5) / n; d.add(new THREE.CylinderGeometry((u1 - u0) / n * 0.62, (u1 - u0) / n * 0.72, 2.7, 10), i % 2 ? C.curtain : C.curtainDark, X(u), 1.5, N + 0.26 + (i % 2) * 0.05); } const g = new THREE.Group(); d.flush(g); drape.add(g); return g; };
    const open = [fold(0.85, 1.5, 6), fold(5.5, 6.15, 6)], shut = [fold(0.85, 6.15, 30)];
    shut[0].visible = false;
    // the bed: a tufted headboard on the outer wall, layers of linen
    const bu = P.bed.u, bz = P.bed.z;
    box(0.16, 1.35, 2.7, W - 0.12, 0.85, bz, C.head);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) box(0.08, 0.56, 0.48, W - 0.22, 0.78 + j * 0.6, bz - 1.06 + i * 0.53, (i + j) % 2 ? C.head : C.headDark);
    box(2.3, 0.3, 2.1, bu, 0.2, bz, C.oakDark); box(2.26, 0.26, 2.06, bu, 0.46, bz, C.linenShade);
    box(1.62, 0.12, 2.16, bu - 0.34, 0.62, bz, C.linen); box(0.62, 0.13, 2.19, bu - 0.72, 0.625, bz, C.throw); box(0.12, 0.14, 2.17, bu + 0.42, 0.63, bz, C.linenShade);
    for (const dz of [-0.52, 0.52]) { b.add(new THREE.SphereGeometry(0.36, 16, 10), C.linen, X(bu + 0.82), 0.74, bz + dz, { sx: 0.72, sy: 0.4, sz: 1.2, rz: s * 0.18 }); }
    b.add(new THREE.SphereGeometry(0.22, 14, 10), C.cushion, X(bu + 0.52), 0.8, bz, { sx: 0.5, sy: 0.85, sz: 1.2, rz: s * 0.4 });
    block(X(bu), bz, 2.4, 2.2);
    // bedside: a drawer unit, a lamp; the clock (its red dot is the recorder)
    for (const dz of [-1.5, 1.5]) {
      box(0.5, 0.5, 0.5, W - 0.32, 0.27, bz + dz, C.oak); box(0.54, 0.04, 0.54, W - 0.32, 0.54, bz + dz, C.marble); box(0.02, 0.18, 0.42, W - 0.58, 0.36, bz + dz, C.oakDark); b.add(new THREE.SphereGeometry(0.022, 8, 6), C.brass, X(W - 0.6), 0.36, bz + dz);
      cyl(0.09, 0.03, W - 0.28, 0.575, bz + dz, C.brass); cyl(0.018, 0.3, W - 0.28, 0.72, bz + dz, C.brass); b.add(new THREE.CylinderGeometry(0.11, 0.18, 0.24, 20, 1, true), C.shade, X(W - 0.28), 0.96, bz + dz, { basic: true });
      block(X(W - 0.32), bz + dz, 0.5, 0.5);
    }
    box(0.12, 0.13, 0.26, W - 0.48, 0.63, bz + 1.36, C.black);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.08), new THREE.MeshBasicMaterial({ map: canvas(128, 54, (g, w, h) => { g.fillStyle = '#0c0f12'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ff0c8'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10:25', w / 2, h / 2 + 2); }) })); face.position.set(X(W - 0.542), 0.625, bz + 1.34); face.rotation.y = -s * Math.PI / 2; scene.add(face);
    // the desk and the TV on the wall between the rooms
    box(0.55, 0.06, 2.0, 0.42, 0.76, -2.1, C.oak); for (const z of [-3.02, -1.18]) box(0.5, 0.74, 0.06, 0.42, 0.37, z, C.oakDark);
    box(0.5, 0.62, 0.62, 0.42, 0.42, -1.55, C.black); box(0.02, 0.5, 0.5, 0.68, 0.42, -1.55, '#3b4347'); box(0.03, 0.3, 0.02, 0.7, 0.44, -1.76, C.steel); // (a minibar)
    box(0.07, 1.02, 1.74, 0.12, 1.68, -2.1, C.black);
    const news = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.92), new THREE.MeshBasicMaterial({ map: mine ? newsTexture(null) : canvas(8, 8, (g) => { g.fillStyle = '#20262c'; g.fillRect(0, 0, 8, 8); }) }));
    news.position.set(X(0.165), 1.68, -2.1); news.rotation.y = s * Math.PI / 2; scene.add(news);
    box(0.3, 0.02, 0.22, 0.45, 0.8, -2.5, '#f3ead2'); cyl(0.04, 0.1, 0.4, 0.84, -2.85, C.black); cyl(0.05, 0.16, 0.38, 0.87, -2.05, '#9fc3cf', 0.045);
    block(X(0.42), -2.1, 0.6, 2.05);
    // tea by the window: a marble table, a pot and two cups
    const tu = P.tea.u, tz = P.tea.z;
    cyl(0.42, 0.04, tu, 0.6, tz, C.marble, 0.42, 28); cyl(0.43, 0.02, tu, 0.575, tz, C.brass, 0.43, 28); cyl(0.03, 0.55, tu, 0.3, tz, C.brass); cyl(0.24, 0.03, tu, 0.02, tz, C.brass, 0.22, 24);
    b.add(new THREE.SphereGeometry(0.09, 14, 10), '#e7efe9', X(tu + 0.02), 0.7, tz - 0.1, { sy: 0.85 }); cyl(0.03, 0.03, tu + 0.02, 0.785, tz - 0.1, C.brass);
    for (const [du, dz] of [[-0.2, 0.1], [0.2, 0.14]]) { cyl(0.075, 0.012, tu + du, 0.627, tz + dz, C.marble, 0.08); cyl(0.032, 0.055, tu + du, 0.66, tz + dz, '#e7efe9', 0.045); }
    block(X(tu), tz, 0.8, 0.8);
    // the other armchair keeps its place; the first is one of the moved things (below)
    // the bathroom: tiled, a glass front, a basin and lit mirror, three towels
    const bu0 = P.bath.u, bz0 = P.bath.z, bw = W - bu0, bd = S - bz0;
    b.add(new THREE.PlaneGeometry(bw, bd).rotateX(-Math.PI / 2), C.tile, X(bu0 + bw / 2), 0.012, bz0 + bd / 2);
    for (let i = 1; i < 6; i++) box(0.012, 0.004, bd, bu0 + bw * i / 6, 0.014, bz0 + bd / 2, C.marbleDark);
    for (let i = 1; i < 5; i++) box(bw, 0.004, 0.012, bu0 + bw / 2, 0.014, bz0 + bd * i / 5, C.marbleDark);
    box(0.08, H, 0.9, bu0, H / 2, S - 0.45, C.wall); box(bw, H, 0.08, bu0 + bw / 2, H / 2, bz0, C.wall); block(X(bu0 + bw / 2), bz0, bw, 0.12); block(X(bu0), S - 0.45, 0.12, 0.9);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 2.2), lambert({ color: '#cfe6ea', transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); glass.position.set(X(bu0), 1.1, bz0 + 0.4); glass.rotation.y = Math.PI / 2; scene.add(glass); block(X(bu0), bz0 + 0.4, 0.1, 0.75);
    for (const z of [bz0 + 0.04, bz0 + 0.78]) box(0.04, 2.2, 0.04, bu0, 1.1, z, C.brass);
    box(0.5, 0.12, 1.3, W - 0.28, 0.82, 2.6, C.marble); box(0.46, 0.5, 1.2, W - 0.26, 0.5, 2.6, C.oak); cyl(0.2, 0.05, W - 0.3, 0.9, 2.6, '#ffffff', 0.24, 24); cyl(0.018, 0.22, W - 0.1, 1.0, 2.6, C.brass); box(0.16, 0.025, 0.03, W - 0.17, 1.1, 2.6, C.brass);
    box(0.03, 1.0, 1.2, W - 0.03, 1.65, 2.6, C.shade, { basic: true }); box(0.03, 0.9, 1.1, W - 0.05, 1.65, 2.6, '#a9c4cc');
    block(X(W - 0.28), 2.6, 0.5, 1.3);
    box(0.4, 0.4, 0.56, bu0 + 0.9, 0.22, S - 0.34, '#ffffff'); box(0.42, 0.5, 0.2, bu0 + 0.9, 0.62, S - 0.14, '#ffffff'); block(X(bu0 + 0.9), S - 0.34, 0.45, 0.6);
    for (let i = 0; i < 3; i++) { box(0.34, 0.6, 0.05, bu0 + 0.62 + i * 0.46, 1.28, bz0 + 0.1, C.towel); box(0.35, 0.05, 0.055, bu0 + 0.62 + i * 0.46, 1.1, bz0 + 0.1, C.throw); }
    cyl(0.016, 1.5, bu0 + 1.08, 1.6, bz0 + 0.1, C.brass, 0.016, 8, { rz: Math.PI / 2 });
    // the front door, a shoe mat, a case
    const leaf = new THREE.Group(), lb = new Batch(); // (hinged on the bathroom's side, opening into the room)
    lb.box(dr.w, dr.h, 0.07, -s * dr.w / 2, dr.h / 2, 0, C.oak);
    for (const z of [-0.045, 0.045]) { for (const y of [0.65, 1.55]) lb.box(dr.w - 0.3, 0.7, 0.03, -s * dr.w / 2, y, z, C.oakDark); lb.box(0.05, 0.2, 0.06, -s * (dr.w - 0.13), 1.02, z * 1.5, C.brass); }
    lb.flush(leaf); leaf.position.set(X(d1), 0, S); scene.add(leaf);
    for (const u of [d0 - 0.05, d1 + 0.05]) box(0.1, dr.h + 0.1, 0.12, u, dr.h / 2 + 0.05, S - 0.02, C.panelDark); box(dr.w + 0.2, 0.1, 0.12, dr.u, dr.h + 0.05, S - 0.02, C.panelDark);
    box(1.0, 0.02, 0.6, dr.u, 0.015, S - 0.45, '#5a4636');
    if (mine) {
      for (const k of [-0.09, 0.09]) { box(0.12, 0.07, 0.26, dr.u - 0.25 + k, 0.06, S - 0.45, '#f4f1ea'); box(0.12, 0.06, 0.13, dr.u - 0.25 + k, 0.12, S - 0.39, '#f4f1ea'); }
      box(0.3, 0.72, 0.5, 1.35, 0.42, S - 0.5, C.case); for (const k of [-0.14, 0, 0.14]) box(0.31, 0.66, 0.025, 1.35, 0.42, S - 0.5 + k, C.caseDark); box(0.04, 0.3, 0.26, 1.35, 0.92, S - 0.5, C.black); block(X(1.35), S - 0.5, 0.35, 0.55);
    }
    // a plant in the window corner
    cyl(0.17, 0.34, W - 0.4, 0.18, N + 0.45, C.marbleDark, 0.21); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.12 + (i % 3) * 0.08; b.add(new THREE.SphereGeometry(0.16, 8, 6), i % 2 ? C.leaf : '#5f9160', X(W - 0.4 + Math.cos(a) * r), 0.6 + i * 0.075, N + 0.45 + Math.sin(a) * r, { sx: 0.45, sy: 1.2, sz: 0.8, rz: Math.cos(a) * 0.7, ry: a }); }
    // outer walls stop me
    block(X(W), mid, 0.2, D); block(X(W / 2), N, W, 0.2);
    for (const [u0, u1] of [[0, d0], [d1, W]]) block(X((u0 + u1) / 2), S, u1 - u0, 0.2);
    block(X(dr.u), S, dr.w, 0.2, () => state.door[key]);
    const g = new THREE.Group(); b.flush(g); scene.add(g);
    for (const m of g.children) if (m.material.isMeshBasicMaterial) basics[key].push([m.material, m.material.color.clone()]);
    const light = new THREE.PointLight('#ffd9a0', LIT[0], 8, 1.4); light.position.set(X(W - 1.5), 1.5, bz);
    const top = new THREE.PointLight('#fff1da', LIT[1], 12, 1.1); top.position.set(X(3), 1.6, 0.9);
    parts[key] = { drape: { open, shut: shut[0] }, news, view, leaf, s, lights: [light, top] };
  };
  // 1109's board of photos of me, on the bathroom's outer wall; the rack with my clothes, three times over.
  const shots = [], wearing = {};
  const practice = () => {
    const b = new Batch(), z = P.bath.z - 0.06, x0 = 4.85;
    b.box(2.45, 1.35, 0.03, x0 + 1.2, 1.72, z, '#a5825a'); b.box(2.53, 0.05, 0.05, x0 + 1.2, 2.41, z, C.panelDark); b.box(2.53, 0.05, 0.05, x0 + 1.2, 1.03, z, C.panelDark);
    const at = [[0.32, 2.08, 0.06], [0.95, 1.95, -0.05], [1.62, 2.1, 0.03], [2.14, 1.92, -0.07], [0.5, 1.42, -0.04], [1.2, 1.36, 0.05], [1.88, 1.4, 0.04]];
    at.forEach(([dx, y, rz], i) => {
      b.box(0.46, 0.5, 0.012, x0 + dx, y, z - 0.024, '#fffdf6', { rz });
      { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.38), new THREE.MeshBasicMaterial({ color: '#9aa7ad' })); shots.push(m); m.position.set(x0 + dx, y + 0.035, z - 0.034); m.rotation.set(0, Math.PI, -rz, 'YXZ'); scene.add(m); }
      b.add(new THREE.SphereGeometry(0.022, 8, 6), '#d42f2f', x0 + dx, y + 0.22, z - 0.05);
    });
    for (const [i, j] of [[0, 1], [1, 5], [5, 2], [2, 3], [4, 5], [5, 6]]) { const [ax, ay] = at[i], [bx, by] = at[j], dx = bx - ax, dy = by - ay; b.box(Math.hypot(dx, dy), 0.012, 0.012, x0 + (ax + bx) / 2, (ay + by) / 2 + 0.22, z - 0.055, '#d42f2f', { rz: Math.atan2(dy, dx) }); }
    const rx = 0.42, rz0 = 2.75; // (along the wall between the rooms: out of the way of what the recorder shows)
    for (const dz of [-0.75, 0.75]) { b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 8), C.steel, rx, 0.75, rz0 + dz); b.box(0.5, 0.04, 0.04, rx, 0.05, rz0 + dz, C.steel); }
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.56, 8), C.steel, rx, 1.47, rz0, { rx: Math.PI / 2 });
    block(rx, rz0, 0.5, 1.6);
    const cloth = {}; for (const k of ['shirt', 'pants', 'hair']) { cloth[k] = new Batch(); }
    for (let i = 0; i < 6; i++) { // three of my tops, three of my trousers
      const z = rz0 - 0.6 + i * 0.24, c = '#ffffff', q = i % 2 ? cloth.pants : cloth.shirt;
      b.add(new THREE.TorusGeometry(0.035, 0.006, 6, 12), C.steel, rx, 1.5, z);
      if (i % 2) for (const dx of [-0.075, 0.075]) q.box(0.13, 0.62, 0.07, rx + dx, 1.1, z, c);
      else { q.box(0.34, 0.46, 0.09, rx, 1.2, z, c); for (const s of [-1, 1]) q.box(0.13, 0.26, 0.08, rx + s * 0.22, 1.3, z, c, { rz: s * 0.5 }); }
    }
    // on the desk: a foam head in a wig of my hair
    const hx = 0.42, hz = -2.5;
    b.add(new THREE.CylinderGeometry(0.07, 0.1, 0.12, 16), '#f4f4f0', hx, 0.85, hz); b.add(new THREE.SphereGeometry(0.15, 18, 14), '#f4f4f0', hx, 1.02, hz, { sy: 1.1 });
    cloth.hair.add(new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), '#ffffff', hx - 0.02, 1.05, hz, { rz: 0.45, sy: 1.05 });
    b.flush(scene);
    for (const k in cloth) { const g = new THREE.Group(); cloth[k].flush(g); scene.add(g); wearing[k] = g.children[0].material; }
    wearing.shirt.color.set('#ff9b85'); wearing.pants.color.set('#5b6c8f'); wearing.hair.color.set('#3a2a22');
  };
  practice();
  const state = { door: { mine: false, other: false }, ajar: false, way: false, curtain: false, light: true, spot: null, at: { chair: 0, lamp: 0, wardrobe: 0 } };
  guest(-1, 'mine'); guest(1, 'other');
  for (const [z0, z1] of [[P.north, P.way.z - P.way.w / 2], [P.way.z + P.way.w / 2, P.south]]) block(0, (z0 + z1) / 2, 0.2, z1 - z0);

  // Things that can be pushed, each its own group.
  const thing = (paint) => { const g = new THREE.Group(), b = new Batch(); paint(b); b.flush(g); scene.add(g); return g; };
  const chair = () => thing((b0) => {
    const k = 0.84, b = { box: (w, h, d, x, y, z, c, o) => b0.box(w * k, h * k, d * k, x * k, y * k, z * k, c, o), add: (g, c, x, y, z) => b0.add(g.scale(k, k, k), c, x * k, y * k, z * k) };
    b.box(0.8, 0.2, 0.72, 0, 0.36, 0, C.velvet); b.box(0.62, 0.1, 0.6, 0, 0.5, 0.04, C.velvetDark); b.box(0.8, 0.66, 0.16, 0, 0.74, -0.34, C.velvet, { rx: -0.12 });
    for (let i = 0; i < 4; i++) b.box(0.15, 0.56, 0.05, -0.27 + i * 0.18, 0.78, -0.25, C.velvetDark, { rx: -0.12 });
    for (const x of [-0.42, 0.42]) b.box(0.14, 0.4, 0.7, x, 0.52, 0, C.velvet); for (const x of [-0.32, 0.32]) for (const z of [-0.28, 0.28]) b.add(new THREE.CylinderGeometry(0.03, 0.018, 0.26, 8), C.brass, x, 0.13, z);
  });
  const lamp = () => thing((b) => { b.add(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 20), C.brass, 0, 0.02, 0); b.add(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), C.brass, 0, 0.78, 0); b.add(new THREE.CylinderGeometry(0.17, 0.27, 0.34, 22, 1, true), C.shade, 0, 1.62, 0, { basic: true }); });
  const wardrobe = () => thing((b) => {
    b.box(0.62, 2.25, 1.5, 0, 1.17, 0, C.oak); b.box(0.68, 0.08, 1.58, 0, 2.33, 0, C.panelDark); b.box(0.66, 0.1, 1.54, 0, 0.05, 0, C.panelDark);
    for (const z of [-0.37, 0.37]) { b.box(0.03, 2.0, 0.7, 0.315, 1.2, z, C.oakDark); for (const y of [0.72, 1.7]) b.box(0.03, 0.8, 0.52, 0.332, y, z, C.oak); }
    for (const z of [-0.06, 0.06]) b.box(0.05, 0.26, 0.03, 0.35, 1.2, z, C.brass);
  });
  const pieces = { chair: chair(), lamp: lamp(), wardrobe: wardrobe() };
  const still = (root, u, z, ry = 0) => { root.position.set(u, 0, z); root.rotation.y = ry; };
  still(chair(), -P.tea.u - 0.95, P.tea.z, 1.4); // (1107's second armchair)
  { const { chair: c, lamp: l, wardrobe: w } = PLACES; still(chair(), c[1].u, c[1].z, -c[1].ry); still(chair(), P.tea.u + 0.95, P.tea.z, -1.4); still(lamp(), l[1].u, l[1].z); still(wardrobe(), w[1].u, w[1].z); }
  for (const x of [-P.tea.u - 0.95, P.tea.u + 0.95, PLACES.chair[1].u]) block(x, P.tea.z, 0.6, 0.6);
  block(PLACES.wardrobe[1].u, PLACES.wardrobe[1].z, 0.65, 1.5);
  // what each piece blocks, in the place it stands
  const SIZE = { chair: [0.6, 0.6], lamp: [0.3, 0.3], wardrobe: [0.65, 1.5] };
  for (const [k, list] of Object.entries(PLACES)) list.forEach((q, i) => { const [w, d] = SIZE[k], turn = k === 'wardrobe' && i === 2; block(-q.u, q.z, turn ? d : w, turn ? w : d, () => state.at[k] !== i); });
  // the recorder's red dot, seen only in the dark
  const dot = new THREE.Group(), dotMat = (o) => { const m = new THREE.MeshBasicMaterial({ color: '#ff2a2a', ...o }); trash.push(m); return m; };
  dot.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), dotMat({})), new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), dotMat({ transparent: true, opacity: 0.28, depthWrite: false })));
  dot.visible = false; scene.add(dot);
  // the guard's torch through the door left ajar: what he sees of 1107
  const wedge = new THREE.Shape(), far = SIGHT.z - SIGHT.far;
  wedge.moveTo(-0.2, 0); wedge.lineTo(0.2, 0); wedge.lineTo(SIGHT.slope * far, far); wedge.lineTo(-SIGHT.slope * far, far);
  const beam = new THREE.Mesh(new THREE.ShapeGeometry(wedge).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0.3, depthWrite: false }));
  beam.position.set(SIGHT.x, 0.03, SIGHT.z); beam.visible = false; scene.add(beam); trash.push(beam.material);
  // the way between the rooms
  const way = thing((b) => { const { w, h } = P.way; b.box(0.08, h, w, 0, h / 2, 0, C.panel); for (const y of [0.6, 1.55]) for (const x of [-0.05, 0.05]) b.box(0.03, 0.72, w - 0.32, x, y, 0, C.panelDark); for (const x of [-0.08, 0.08]) b.add(new THREE.SphereGeometry(0.045, 12, 8), C.brass, x, 1.05, w / 2 - 0.12); });
  block(0, P.way.z, 0.2, P.way.w, () => state.way);

  way.position.set(0, 0, P.way.z);
  let wayA = 0;
  // How bright 1107 is: both, one, or neither of the curtain and the light.
  const level = () => (state.curtain && !state.light ? 0.1 : state.curtain || !state.light ? 0.6 : 1);
  function lightUp() {
    const q = parts.mine, k = level();
    for (const g of q.drape.open) g.visible = !state.curtain;
    q.drape.shut.visible = state.curtain;
    q.lights[0].intensity = state.light ? LIT[0] : 0.1; q.lights[1].intensity = state.light ? LIT[1] : 0.12;
    for (const [m, c] of basics.mine) m.color.copy(c).multiplyScalar(k < 0.2 ? 0.14 : k < 1 ? 0.72 : 1);
    dot.visible = k < 0.2 && !!state.spot;
    if (state.spot) dot.position.set(...DOT_AT[state.spot]);
  }
  function swapMap(m, map) { m.material.map?.dispose(); m.material.map = map; m.material.color.set('#ffffff'); m.material.needsUpdate = true; }
  const goal = (k) => PLACES[k][state.at[k]];
  for (const k in pieces) { const g = goal(k); pieces[k].position.set(-g.u, 0, g.z); pieces[k].rotation.y = g.ry; }
  lightUp();
  return {
    parts, state, pieces, level, trash,
    set(next) {
      for (const k in next) if (next[k] !== undefined) state[k] = k === 'door' ? { ...state.door, ...next.door } : next[k];
      lightUp();
      beam.visible = !!state.ajar;
    },
    // The furniture slides to its place, the doors turn on their hinges.
    tick(dt) {
      const k = Math.min(1, dt * 3.5);
      for (const id in pieces) {
        const g = goal(id), p = pieces[id];
        p.position.x += (-g.u - p.position.x) * k; p.position.z += (g.z - p.position.z) * k; p.rotation.y += (g.ry - p.rotation.y) * k;
      }
      wayA += ((state.way ? 1.45 : 0) - wayA) * k;
      way.rotation.y = wayA; way.position.set(Math.sin(wayA) * P.way.w / 2, 0, P.way.z - (1 - Math.cos(wayA)) * P.way.w / 2);
      for (const key of ['mine', 'other']) { const q = parts[key], to = key === 'mine' ? (state.ajar ? 0.5 : state.door.mine ? 1.35 : 0) : state.door.other ? 1.45 : 0; q.leaf.rotation.y += (-q.s * to - q.leaf.rotation.y) * k; }
      if (dot.visible) dot.children[1].scale.setScalar(1 + Math.sin(performance.now() / 260) * 0.25);
    },
    // My face on the news, on the thief's board; my colours on the rack and the wig.
    photos({ news, pictures = [], wear = {} }) {
      if (news) swapMap(parts.mine.news, news);
      shots.forEach((m, i) => { const img = pictures[i % Math.max(1, pictures.length)]; if (img) swapMap(m, canvas(200, 190, (g) => g.drawImage(img, 0, 0, 200, 190))); });
      for (const k in wear) if (wear[k] && wearing[k]) wearing[k].color.set(wear[k]);
    },
    shots,
  };
}

const plate = (text, bg = '#2c2118', ink = '#e8cf95', w = 128, h = 64) => canvas(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.font = `bold ${Math.round(h * 0.55)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });

export function buildEscapeDouble(store, ROOM, EXIT) {
  const L = { ...DOUBLE_LAYOUT, props: DOUBLE_LAYOUT.props.map((q) => ({ ...q })) }; // (its own copy: the chair's point moves with the chair)
  const scene = new THREE.Scene(), colliders = [];
  scene.background = new THREE.Color('#141210');
  const hemi = new THREE.HemisphereLight(0xfff3df, 0x6a5a48, 1.35), amb = new THREE.AmbientLight(0xffe9cc, 0.35);
  scene.add(hemi, amb);
  const block = (x, z, sx, sz, off) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]], ...(off ? { off } : {}) });
  const upstairs = new THREE.Group(), down = new THREE.Group();
  scene.add(upstairs, down);
  const rooms = buildRooms(upstairs, colliders);
  for (const q of Object.values(rooms.parts)) scene.add(...q.lights); // (not in the group that is hidden: the number of lights must not change)
  const picture = (parent, w, h, map, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };

  // --- the corridor ----------------------------------------------------------------
  {
    const b = new Batch(), [x1, x2, z1, z2] = ZONES.hall, w = x2 - x1, d = z2 - z1, H = PLAN.h, dr = PLAN.door;
    b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#6b2f38', 0, 0, (z1 + z2) / 2);
    for (const z of [z1 + 0.18, z2 - 0.18]) b.box(w, 0.006, 0.05, 0, 0.005, z, C.trim);
    b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), C.ceil, 0, H, (z1 + z2) / 2);
    let at = x1;
    for (const x of [-dr.u, dr.u, null]) { const to = x == null ? x2 : x - dr.w / 2; b.add(new THREE.PlaneGeometry(to - at, H), C.wall, (at + to) / 2, H / 2, z1 + 0.01); b.box(to - at, 0.9, 0.04, (at + to) / 2, 0.45, z1 + 0.03, C.panel); b.box(to - at, 0.05, 0.06, (at + to) / 2, 0.92, z1 + 0.03, C.trim); if (x != null) { b.add(new THREE.PlaneGeometry(dr.w, H - dr.h), C.wall, x, (H + dr.h) / 2, z1 + 0.01); at = x + dr.w / 2; } }
    b.add(new THREE.PlaneGeometry(w, H), C.wall, 0, H / 2, z2, { ry: Math.PI }); b.box(w, 0.9, 0.04, 0, 0.45, z2 - 0.02, C.panel); b.box(w, 0.05, 0.06, 0, 0.92, z2 - 0.03, C.trim);
    b.add(new THREE.PlaneGeometry(d, H), C.wall, x1, H / 2, (z1 + z2) / 2, { ry: Math.PI / 2 }); b.add(new THREE.PlaneGeometry(d, H), C.wall, x2, H / 2, (z1 + z2) / 2, { ry: -Math.PI / 2 });
    for (const x of [-5.4, 0, 5.4]) { b.box(0.1, 0.2, 0.08, x, 1.75, z1 + 0.06, C.brass); b.add(new THREE.CylinderGeometry(0.07, 0.11, 0.2, 14, 1, true), C.shade, x, 1.92, z1 + 0.12, { basic: true }); }
    for (const x of [-dr.u, dr.u]) for (const k of [-1, 1]) b.box(0.1, dr.h + 0.1, 0.1, x + k * (dr.w / 2 + 0.05), dr.h / 2 + 0.05, z1 + 0.03, C.panelDark);
    for (const k of [-1, 1]) b.box(0.05, 2.1, 0.62, x2 - 0.03, 1.05, 5.3 + k * 0.315, k < 0 ? '#c9b27a' : '#bda56c'); // the lift
    b.box(0.08, 2.25, 0.08, x2 - 0.04, 1.12, 5.95, C.brass); b.box(0.08, 2.25, 0.08, x2 - 0.04, 1.12, 4.65, C.brass); b.box(0.08, 0.1, 1.4, x2 - 0.04, 2.25, 5.3, C.brass);
    b.flush(upstairs);
    for (const [x, n] of [[-dr.u, '1107'], [dr.u, '1109']]) picture(upstairs, 0.34, 0.17, plate(n), x - 0.85, 1.6, z1 + 0.06, 0);
    block(0, z2, w, 0.2); block(x1, (z1 + z2) / 2, 0.2, d); block(x2, (z1 + z2) / 2, 0.2, d);
    const l = new THREE.PointLight('#ffe2b0', 5, 12, 1.1); l.position.set(0, 2.2, 5.4); scene.add(l);
  }

  // --- the lobby -------------------------------------------------------------------
  const news0 = { m: null };
  {
    const b = new Batch(), [x1, x2, z1, z2] = ZONES.lobby, w = x2 - x1, d = z2 - z1, H = 3.4, cz = (z1 + z2) / 2;
    // (a floor of cream and brown marble squares, a dark border with a brass line)
    b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#5b463a', 0, 0, cz);
    b.box(w - 0.9, 0.004, d - 0.9, 0, 0.002, cz, C.brass); b.box(w - 1, 0.006, d - 1, 0, 0.003, cz, '#d8c9ae');
    for (let i = 0; i < 15; i++) for (let j = i % 2; j < 10; j += 2) b.add(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), '#a98f72', -7 + i, 0.008, z1 + 1 + j);
    b.add(new THREE.CylinderGeometry(1.75, 1.75, 0.012, 48), '#6b2f38', 0, 0.012, 15.4); b.add(new THREE.CylinderGeometry(1.5, 1.5, 0.014, 48), '#7d3a44', 0, 0.013, 15.4);
    // pilasters along the walls, a wall lamp on each other one; a round brass light over the stand
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { if (s > 0 && (i === 2 || i === 3)) continue; /* (the television, the keys) */ const z = z1 + 0.35 + i * 2.57; b.box(0.12, H - 0.14, 0.36, s * 7.94, H / 2 - 0.07, z, '#efe0c4'); b.box(0.18, 0.16, 0.46, s * 7.92, 0.08, z, C.panelDark); b.box(0.18, 0.12, 0.46, s * 7.92, H - 0.2, z, C.trim); }
    for (const s of [-1, 1]) for (const x of [2.1, 5.2]) { b.box(0.36, H - 0.14, 0.12, s * x, H / 2 - 0.07, z1 + 0.06, '#efe0c4'); b.box(0.46, 0.16, 0.18, s * x, 0.08, z1 + 0.09, C.panelDark); b.box(0.46, 0.12, 0.18, s * x, H - 0.2, z1 + 0.09, C.trim); b.box(0.06, 0.24, 0.08, s * x, 1.72, z1 + 0.16, C.brass); b.add(new THREE.CylinderGeometry(0.08, 0.13, 0.24, 14, 1, true), C.shade, s * x, 1.94, z1 + 0.2, { basic: true }); }
    for (const s of [-1, 1]) { b.box(1.5, 1.05, 0.05, s * 3.65, 1.95, z1 + 0.04, C.brass); b.box(1.38, 0.93, 0.06, s * 3.65, 1.95, z1 + 0.05, s < 0 ? '#2f5d62' : '#39506e'); for (let i = 0; i < 4; i++) b.box(0.3 - i * 0.03, 0.16 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * 0.13, 0.02, s * 3.65 - 0.48 + i * 0.32, 1.52 + (0.16 + ((i * 7 + (s > 0 ? 3 : 0)) % 4) * 0.13) / 2, z1 + 0.09, ['#d8b26a', '#c26b4a', '#e8dcc4', '#8fae8b'][i]); }
    b.add(new THREE.CylinderGeometry(1.0, 0.9, 0.06, 40), C.brass, 0, H - 0.03, 15.4); b.add(new THREE.CylinderGeometry(0.82, 0.7, 0.08, 40), '#fff4d8', 0, H - 0.07, 15.4, { basic: true }); // (flat to the ceiling: the camera goes under it)
    b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), C.ceil, 0, H, cz);
    b.add(new THREE.PlaneGeometry(w, H), C.wall, 0, H / 2, z1); b.add(new THREE.PlaneGeometry(w, H), C.wall, 0, H / 2, z2, { ry: Math.PI });
    for (const s of [-1, 1]) b.add(new THREE.PlaneGeometry(d, H), C.wall, s * 8, H / 2, cz, { ry: -s * Math.PI / 2 });
    for (const s of [-1, 1]) { b.box(w / 2 - 1.05, 1.0, 0.05, s * (w / 4 + 0.52), 0.5, z1 + 0.03, C.panel); b.box(w / 2 - 1.05, 0.06, 0.08, s * (w / 4 + 0.52), 1.02, z1 + 0.04, C.trim); b.box(0.05, 1.0, d, s * 7.97, 0.5, cz, C.panel); b.box(0.08, 0.06, d, s * 7.96, 1.02, cz, C.trim); }
    b.box(w, 0.14, 0.12, 0, H - 0.07, z1 + 0.06, C.trim); for (const s of [-1, 1]) b.box(0.12, 0.14, d, s * 7.94, H - 0.07, cz, C.trim);
    // the lift (the way into the game), its brass frame and dial
    for (const s of [-1, 1]) { b.box(0.72, 2.25, 0.05, s * 0.365, 1.125, z1 + 0.05, s < 0 ? '#c9b27a' : '#bda56c'); b.box(0.12, 2.45, 0.12, s * 0.82, 1.22, z1 + 0.06, C.brass); }
    b.box(1.76, 0.14, 0.12, 0, 2.42, z1 + 0.06, C.brass); b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 28, 1, false, 0, Math.PI), C.brass, 0, 2.55, z1 + 0.06, { rx: Math.PI / 2, ry: 0, rz: Math.PI / 2 });
    // the way out to the street
    b.add(new THREE.PlaneGeometry(2, 2.4), '#d9e8ef', EXIT.x, 1.2, z2 - 0.03, { ry: Math.PI, basic: true }); for (const s of [-1, 0, 1]) b.box(0.06, 2.4, 0.06, EXIT.x + s, 1.2, z2 - 0.05, C.brass);
    // the front desk, the key pigeonholes behind it
    b.box(0.6, COUNTER_H - 0.04, 2.6, L.desk.x, (COUNTER_H - 0.04) / 2, L.desk.z, C.panel); b.box(0.74, 0.05, 2.74, L.desk.x, COUNTER_H - 0.02, L.desk.z, C.marble); for (let i = 0; i < 4; i++) b.box(0.03, 0.34, 0.5, L.desk.x - 0.31, 0.28, L.desk.z - 0.96 + i * 0.64, C.oakDark);
    b.add(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), C.brass, L.desk.x - 0.1, COUNTER_H, L.desk.z + 0.9);
    b.box(0.1, 1.3, 2.4, 7.9, 1.65, L.desk.z, C.oakDark); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { b.box(0.04, 0.24, 0.24, 7.84, 1.18 + j * 0.31, L.desk.z - 1.02 + i * 0.29, '#3b2a1c'); if ((i * 3 + j) % 4) b.box(0.03, 0.09, 0.04, 7.8, 1.17 + j * 0.31, L.desk.z - 1.02 + i * 0.29, C.brass); }
    block(L.desk.x, L.desk.z, 0.7, 2.7);
    // the empty stand: a velvet cushion with a dent, a broken glass case, a rope on brass posts
    b.box(0.62, 0.75, 0.62, 0, 0.375, 15.4, C.panelDark); b.box(0.7, 0.05, 0.7, 0, 0.77, 15.4, C.trim); b.box(0.5, 0.09, 0.5, 0, 0.83, 15.4, '#8c1f35'); b.add(new THREE.SphereGeometry(0.17, 16, 8), '#6d1629', 0, 0.86, 15.4, { sy: 0.2 });
    for (const [x, z] of [[-0.8, 14.6], [0.8, 14.6], [0.8, 16.2], [-0.8, 16.2]]) { b.add(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8), C.brass, x, 0.4, z); b.add(new THREE.CylinderGeometry(0.12, 0.14, 0.03, 16), C.brass, x, 0.015, z); b.add(new THREE.SphereGeometry(0.045, 10, 8), C.brass, x, 0.83, z); }
    for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.8, 0.02, 6, 20, Math.PI), '#8c1f35', s * 0.8, 0.78, 15.4, { ry: Math.PI / 2, rz: Math.PI, sy: 0.35 });
    block(0, 15.4, 1.5, 1.5);
    // the record board, plants, two sofas by the street windows
    b.box(0.06, 1.4, 1.8, -7.94, 1.75, 19, C.panelDark); b.box(0.04, 1.2, 1.6, -7.9, 1.75, 19, '#f3ead2'); for (let i = 0; i < 5; i++) b.box(0.03, 0.05, 1.2 - (i % 2) * 0.3, -7.87, 2.15 - i * 0.18, 19, i ? '#a89a80' : C.brass);
    for (const [x, z] of [[-7.4, 12.6], [7.4, 12.6], [-2, 22.4], [2, 22.4]]) { b.add(new THREE.CylinderGeometry(0.26, 0.2, 0.42, 18), C.marbleDark, x, 0.21, z); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.12 + (i % 3) * 0.09; b.add(new THREE.SphereGeometry(0.18, 8, 6), i % 2 ? C.leaf : '#5f9160', x + Math.cos(a) * r, 0.62 + i * 0.075, z + Math.sin(a) * r, { sx: 0.45, sy: 1.2, sz: 0.8, rz: Math.cos(a) * 0.7, ry: a }); } block(x, z, 0.5, 0.5); }
    for (const x of [-4.2, 4.2]) { b.box(2.2, 0.26, 0.8, x, 0.28, 22.3, C.head); b.box(2.2, 0.5, 0.2, x, 0.55, 22.65, C.headDark); for (const s of [-1, 1]) b.box(0.2, 0.42, 0.8, x + s * 1.1, 0.36, 22.3, C.headDark); block(x, 22.4, 2.4, 0.9); }
    // the television: the same news as upstairs
    b.box(0.08, 1.3, 2.2, 7.92, 1.95, 16.4, C.black);
    b.flush(down);
    news0.m = picture(down, 2.08, 1.17, newsTexture(null), 7.87, 1.95, 16.4, -Math.PI / 2);
    for (const s of [-1, 1]) block(s * 8, cz, 0.2, d);
    block(0, z1, w, 0.2); block(0, z2, w, 0.2);
    for (const [x, z] of [[-3.5, 16.5], [3.5, 18]]) { const l = new THREE.PointLight('#ffe6c0', 3.6, 14, 1.0); l.position.set(x, 2.6, z); scene.add(l); }
  }
  // The guests' little tables stand there only in the game's last step.
  const tables = new THREE.Group(), cups = [];
  {
    const b = new Batch();
    GUEST_AT.forEach(([x, z], i) => {
      const ry = GUEST_RY[i], tx = x + Math.sin(ry) * 0.62, tz = z + Math.cos(ry) * 0.62;
      b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 22), C.marble, tx, 0.5, tz); b.add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 8), C.brass, tx, 0.25, tz); b.add(new THREE.CylinderGeometry(0.16, 0.18, 0.02, 18), C.brass, tx, 0.01, tz);
      block(tx, tz, 0.4, 0.4, () => !tables.visible); block(x, z, 0.4, 0.4, () => !tables.visible);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.13, 14), new THREE.MeshLambertMaterial({ color: '#ffffff' })); cup.position.set(tx, 0.58, tz); tables.add(cup); cups.push({ m: cup, x: tx, z: tz });
    });
    b.flush(tables); tables.visible = false; down.add(tables);
  }

  let zone = 'lobby';
  const zoneAt = (x, z) => { for (const [k, [a, c, e, f]] of Object.entries(ZONES)) if (x >= a && x <= c && z >= e && z <= f) return k; return 'lobby'; };
  const inZone = (x, z) => { const [x1, x2, z1, z2] = ZONES[zone]; return x > x1 + 0.25 && x < x2 - 0.25 && z > z1 + 0.25 && z < z2 - 0.25; };
  const show = () => { upstairs.visible = zone !== 'lobby'; down.visible = zone === 'lobby'; const k = zone === 'r1107' ? rooms.level() : 1; hemi.intensity = 1.35 * k; amb.intensity = 0.35 * k; };
  show();
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    camBlocked: (x, z) => !inZone(x, z),
    clerk: { x: L.desk.x + 1.0, z: L.desk.z, ry: -Math.PI / 2 },
    stations: { visitors: [] },
    tick(dt, pos) { if (pos) zone = zoneAt(pos.x, pos.z); show(); if (zone !== 'lobby') rooms.tick(dt); },
    escape: {
      layout: L, zoneAt, scene, upstairs, down, rooms, cups, news0,
      get zone() { return zone; },
      // { curtain, light, at, spot, way, ajar, door: { mine, other }, guests }
      set(next) {
        rooms.set(next);
        for (const k of ['chair', 'lamp', 'wardrobe']) { const q = L.props.find((x) => x.id === k), g = PLACES[k][rooms.state.at[k]]; q.x = -g.u; q.z = g.z; }
        if (next.guests !== undefined) tables.visible = !!next.guests;
      },
      news(map) { news0.m.material.map?.dispose(); news0.m.material.map = map; news0.m.material.needsUpdate = true; },
      // A picture of 1107 from (x, z), as bright as by day, with what is in `hide` left out: into rt.
      snap(renderer, rt, x, z, hide = []) {
        const cam = new THREE.PerspectiveCamera(66, rt.width / rt.height, 0.1, 30), was = { ...rooms.state }, on = hide.map((o) => o?.visible);
        cam.position.set(x, VIEW_EYE, z); cam.lookAt(...VIEW_AT);
        for (const o of hide) if (o) o.visible = false;
        rooms.set({ curtain: false, light: true }); hemi.intensity = 1.35; amb.intensity = 0.35; upstairs.visible = true;
        const back = renderer.getRenderTarget();
        try { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); } finally {
          renderer.setRenderTarget(back); rooms.set({ curtain: was.curtain, light: was.light }); show();
          hide.forEach((o, i) => { if (o) o.visible = on[i]; });
        }
      },
    },
  };
}
