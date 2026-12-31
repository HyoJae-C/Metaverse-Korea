// The hotel escape room 「범인은 나」: rooms 1107 and 1109 of a made-up hotel.
// They are one plan mirrored about the wall between them (x = 0): 1107 is
// mine (west), 1109 is where someone practised being me (east). Places are
// given as u, metres from that wall, so one plan builds both.
// The way between them is behind 1107's wardrobe.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';

export const PLAN = {
  w: 7.6, north: -4, south: 4, hall: 6.6, h: 3.1,
  way: { z: 0.75, w: 1.05, h: 2.15 }, door: { u: 2.5, w: 1.1, h: 2.2 },
  bath: { u: 4.7, z: 1.5 }, bed: { u: 6.35, z: -1.2 }, tea: { u: 3.1, z: -2.7 },
};
// Where 1107's moved furniture stood last night, and where it stands now.
export const MOVED = {
  chair: { was: { u: 2.15, z: -2.75, ry: 1.25 }, now: { u: 4.3, z: 0.85, ry: 2.6 } },
  lamp: { was: { u: 1.2, z: -3.4 }, now: { u: 3.9, z: -3.45 } },
  wardrobe: { was: { u: 0.36, z: 2.75 }, now: { u: 0.36, z: 0.75 } },
};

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
export function newsTexture(photo) {
  return canvas(640, 360, (g, w, h) => {
    g.fillStyle = '#22314f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? '#273859' : '#1d2a45'; g.fillRect(i * 72, 0, 72, h); }
    if (photo) g.drawImage(photo, 170, 10, 300, 285);
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.strokeRect(170, 10, 300, 285);
    g.fillStyle = '#d42f2f'; g.fillRect(0, 285, w, 75); g.fillStyle = '#ffffff'; g.fillRect(0, 285, 120, 75);
    g.fillStyle = '#d42f2f'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('속보', 60, 323);
    g.fillStyle = '#ffffff'; g.font = 'bold 36px sans-serif'; g.fillText('황금 거북이 도둑 공개 수배', 380, 323);
  });
}

export function buildDoubleRooms({ photo = null, shots = [], wear = { shirt: '#ff9b85', pants: '#5b6c8f', hair: '#3a2a22' } } = {}) {
  const P = PLAN, scene = new THREE.Scene(), colliders = [], parts = {}, trash = [];
  scene.background = new THREE.Color('#141210');
  scene.add(new THREE.HemisphereLight(0xfff3df, 0x6a5a48, 1.35), new THREE.AmbientLight(0xffe9cc, 0.35));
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
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a2a' })); dot.position.set(X(W - 0.545), 0.665, bz + 1.46); scene.add(dot);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.08), new THREE.MeshBasicMaterial({ map: canvas(128, 54, (g, w, h) => { g.fillStyle = '#0c0f12'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ff0c8'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10:25', w / 2, h / 2 + 2); }) })); face.position.set(X(W - 0.542), 0.625, bz + 1.34); face.rotation.y = -s * Math.PI / 2; scene.add(face);
    // the desk and the TV on the wall between the rooms
    box(0.55, 0.06, 2.0, 0.42, 0.76, -2.1, C.oak); for (const z of [-3.02, -1.18]) box(0.5, 0.74, 0.06, 0.42, 0.37, z, C.oakDark);
    box(0.5, 0.62, 0.62, 0.42, 0.42, -1.55, C.black); box(0.02, 0.5, 0.5, 0.68, 0.42, -1.55, '#3b4347'); box(0.03, 0.3, 0.02, 0.7, 0.44, -1.76, C.steel); // (a minibar)
    box(0.07, 1.02, 1.74, 0.12, 1.68, -2.1, C.black);
    const news = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.92), new THREE.MeshBasicMaterial({ map: mine ? newsTexture(photo) : canvas(8, 8, (g) => { g.fillStyle = '#20262c'; g.fillRect(0, 0, 8, 8); }) }));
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
    box(dr.w, dr.h, 0.07, dr.u, dr.h / 2, S, C.oak); for (const y of [0.65, 1.55]) box(dr.w - 0.3, 0.7, 0.03, dr.u, y, S - 0.045, C.oakDark); box(0.05, 0.2, 0.06, dr.u + 0.42, 1.02, S - 0.07, C.brass); cyl(0.03, 0.03, dr.u, 1.5, S - 0.07, C.brass, 0.03, 12, { rx: Math.PI / 2 });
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
    b.flush(scene);
    const light = new THREE.PointLight('#ffd9a0', LIT[0], 8, 1.4); light.position.set(X(W - 1.5), 1.5, bz); scene.add(light);
    const top = new THREE.PointLight('#fff1da', LIT[1], 12, 1.1); top.position.set(X(3), 1.6, 0.9); scene.add(top);
    parts[key] = { drape: { open, shut: shut[0] }, dot, news, view, lights: [light, top] };
  };
  // 1109's board of photos of me, on the bathroom's outer wall; the rack with my clothes, three times over.
  const practice = () => {
    const b = new Batch(), z = P.bath.z - 0.06, x0 = 4.85;
    b.box(2.45, 1.35, 0.03, x0 + 1.2, 1.72, z, '#a5825a'); b.box(2.53, 0.05, 0.05, x0 + 1.2, 2.41, z, C.panelDark); b.box(2.53, 0.05, 0.05, x0 + 1.2, 1.03, z, C.panelDark);
    const at = [[0.32, 2.08, 0.06], [0.95, 1.95, -0.05], [1.62, 2.1, 0.03], [2.14, 1.92, -0.07], [0.5, 1.42, -0.04], [1.2, 1.36, 0.05], [1.88, 1.4, 0.04]];
    at.forEach(([dx, y, rz], i) => {
      b.box(0.46, 0.5, 0.012, x0 + dx, y, z - 0.024, '#fffdf6', { rz });
      const img = shots[i % Math.max(1, shots.length)];
      if (img) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.38), new THREE.MeshBasicMaterial({ map: canvas(200, 190, (g) => g.drawImage(img, 0, 0, 200, 190)) })); m.position.set(x0 + dx, y + 0.035, z - 0.034); m.rotation.set(0, Math.PI, -rz, 'YXZ'); scene.add(m); }
      b.add(new THREE.SphereGeometry(0.022, 8, 6), '#d42f2f', x0 + dx, y + 0.22, z - 0.05);
    });
    for (const [i, j] of [[0, 1], [1, 5], [5, 2], [2, 3], [4, 5], [5, 6]]) { const [ax, ay] = at[i], [bx, by] = at[j], dx = bx - ax, dy = by - ay; b.box(Math.hypot(dx, dy), 0.012, 0.012, x0 + (ax + bx) / 2, (ay + by) / 2 + 0.22, z - 0.055, '#d42f2f', { rz: Math.atan2(dy, dx) }); }
    const rx = 3.3, rz0 = 1.2;
    for (const dx of [-0.75, 0.75]) { b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.45, 8), C.steel, rx + dx, 0.75, rz0); b.box(0.04, 0.04, 0.5, rx + dx, 0.05, rz0, C.steel); }
    b.add(new THREE.CylinderGeometry(0.02, 0.02, 1.56, 8), C.steel, rx, 1.47, rz0, { rz: Math.PI / 2 });
    block(rx, rz0, 1.6, 0.5);
    for (let i = 0; i < 6; i++) { // three of my tops, three of my trousers
      const x = rx - 0.6 + i * 0.24, c = i % 2 ? wear.pants : wear.shirt;
      b.add(new THREE.TorusGeometry(0.035, 0.006, 6, 12), C.steel, x, 1.5, rz0, { ry: Math.PI / 2 });
      if (i % 2) for (const dz of [-0.075, 0.075]) b.box(0.07, 0.62, 0.13, x, 1.1, rz0 + dz, c);
      else { b.box(0.09, 0.46, 0.34, x, 1.2, rz0, c); for (const s of [-1, 1]) b.box(0.08, 0.26, 0.13, x, 1.3, rz0 + s * 0.22, c, { rx: s * -0.5 }); }
    }
    // on the desk: a foam head in a wig of my hair
    const hx = 0.42, hz = -2.5;
    b.add(new THREE.CylinderGeometry(0.07, 0.1, 0.12, 16), '#f4f4f0', hx, 0.85, hz); b.add(new THREE.SphereGeometry(0.15, 18, 14), '#f4f4f0', hx, 1.02, hz, { sy: 1.1 });
    b.add(new THREE.SphereGeometry(0.17, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), wear.hair, hx - 0.02, 1.05, hz, { rz: 0.45, sy: 1.05 });
    b.flush(scene);
  };
  practice();
  const state = { door: { mine: false, other: false }, way: false, dark: false, moved: { chair: 0, lamp: 0, wardrobe: 0 } };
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
  const pieces = {
    chair: { root: chair(), s: -1, turn: true }, lamp: { root: lamp(), s: -1 }, wardrobe: { root: wardrobe(), s: -1 },
  };
  const still = (root, u, z, ry = 0) => { root.position.set(u, 0, z); root.rotation.y = ry; };
  still(chair(), -P.tea.u - 0.95, P.tea.z, 1.4); // (1107's second armchair)
  still(chair(), MOVED.chair.was.u, MOVED.chair.was.z, -MOVED.chair.was.ry * -1 + 0.2); still(chair(), P.tea.u + 0.95, P.tea.z, -1.4);
  still(lamp(), MOVED.lamp.was.u, MOVED.lamp.was.z); still(wardrobe(), MOVED.wardrobe.was.u, MOVED.wardrobe.was.z);
  // the way between the rooms
  const way = thing((b) => { const { w, h } = P.way; b.box(0.08, h, w, 0, h / 2, 0, C.panel); for (const y of [0.6, 1.55]) for (const x of [-0.05, 0.05]) b.box(0.03, 0.72, w - 0.32, x, y, 0, C.panelDark); for (const x of [-0.08, 0.08]) b.add(new THREE.SphereGeometry(0.045, 12, 8), C.brass, x, 1.05, w / 2 - 0.12); });
  block(0, P.way.z, 0.2, P.way.w, () => state.way);

  const api = {
    scene, colliders, parts, state, pieces, way,
    // { dark, way, moved: { chair, lamp, wardrobe } (0 as found .. 1 as it stood last night) }
    set(next) {
      Object.assign(state, { ...next, moved: { ...state.moved, ...next.moved } });
      for (const [id, p] of Object.entries(pieces)) {
        const { was, now } = MOVED[id], k = state.moved[id], mix = (a, c) => c + (a - c) * k;
        p.root.position.set(p.s * mix(was.u, now.u), 0, mix(was.z, now.z));
        p.root.rotation.y = id === 'wardrobe' ? Math.PI : -(mix(was.ry ?? 0, now.ry ?? 0));
      }
      for (const q of Object.values(parts)) { for (const g of q.drape.open) g.visible = !state.dark; q.drape.shut.visible = state.dark; q.lights[1].intensity = state.dark ? 0.15 : LIT[1]; q.lights[0].intensity = state.dark ? 0.12 : LIT[0]; q.dot.scale.setScalar(state.dark ? 2.4 : 1); }
      for (const l of scene.children) if (l.isHemisphereLight) l.intensity = state.dark ? 0.12 : 1.35; else if (l.isAmbientLight) l.intensity = state.dark ? 0.06 : 0.35;
      way.position.set(0, 0, P.way.z); way.rotation.y = 0; if (state.way) { way.rotation.y = 1.5; way.position.set(0.5, 0, P.way.z - 0.5); }
    },
    dispose() { for (const t of trash) t.dispose(); scene.traverse((o) => o.geometry?.dispose()); },
  };
  api.set({});
  return api;
}
