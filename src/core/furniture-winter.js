// Winter 2026 home pieces (Yozi 2026-12-26 "가구 신상"). Same format as
// core/furniture-shop.js:
// [id, emoji, footprint [w, d], seat, name, build(g, part, box, glow)]
// Packed and copied: each piece is built once, its parts baked into a few
// meshes with their colours on the vertices (a home may hold 60 pieces), and
// every one placed is a copy sharing that geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CREAM = '#f3ece0', STONE = '#e9e1d3', OAK = '#c89a63', WALNUT = '#7a5136', IRON = '#2b2a2d', LEATHER = '#a8622f', NAVY = '#2f4a72', RED = '#d8432f';

// A softly rounded cushion, lying flat: w (x), h (y), d (z).
function pad(w, h, d, r = 0.06) {
  const b = Math.min(0.03, h / 3), x = w / 2 - b, z = d / 2 - b, s = new THREE.Shape();
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r);
  s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, -(h - 2 * b) / 2).rotateX(Math.PI / 2);
}
// A pipe or rope through points.
const pipe = (pts, r, seg = 24, sides = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides);
// A straight bar from a to b.
function bar(part, a, b, r, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = A.clone().add(B).multiplyScalar(0.5);
  const o = part(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), col, m.x, m.y, m.z);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return o;
}
// A little canvas picture, drawn once.
const pics = {};
function pic(id, w, h, draw) {
  if (!pics[id]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    pics[id] = new THREE.CanvasTexture(c); pics[id].colorSpace = THREE.SRGBColorSpace; pics[id].anisotropy = 4;
  }
  return pics[id];
}
// A flame: a teardrop leaning a little.
function flame(h) {
  const pts = [[0, 0], [0.32, 0.1], [0.42, 0.28], [0.3, 0.55], [0.12, 0.82], [0, 1]].map(([x, y]) => new THREE.Vector2(x * h * 0.55, y * h));
  return new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(12).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 10);
}
const quilt = () => pic('quilt', 512, 512, (g, w) => { // navy patchwork: plain squares, fine checks and white stitches
  const n = 8, s = w / n, cols = ['#2f4a72', '#3b5a87', '#263d61', '#e9e1d0'];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = (i * 3 + j * 5 + ((i * j) % 3)) % 7;
    g.fillStyle = cols[k === 6 ? 3 : k % 3]; g.fillRect(i * s, j * s, s, s);
    if (k === 2 || k === 6) { g.fillStyle = k === 6 ? 'rgba(47,74,114,.35)' : 'rgba(255,255,255,.16)'; for (let q = 0; q < 4; q++) { g.fillRect(i * s + q * s / 4, j * s, s / 10, s); g.fillRect(i * s, j * s + q * s / 4, s, s / 10); } }
  }
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.setLineDash([7, 6]); g.lineWidth = 2;
  for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s + 4, 0); g.lineTo(i * s + 4, w); g.moveTo(0, i * s + 4); g.lineTo(w, i * s + 4); g.stroke(); }
});

// Limited-time ones (Yozi 2026-12-26): gone 7 days after buying; buying one
// again adds 7 days, once. The server drops them too (supabase/260).
export const WINTER_TIMED = ['f-fireplace', 'f-quilt-table', 'f-tent'];
export const WINTER_SECS = 7 * 24 * 3600;
// Pieces with a light or a fire of their own, switched like a lamp (core/furniture.js isLamp).
export const WINTER_LIT = ['f-fireplace', 'f-pocha', 'f-loft-bed', 'f-tent'];
// How high the hanging chair's hook is: what it swings about (core/furniture.js SWINGS).
export const EGG_HOOK = 1.78;
// Where people sit and lie, in the piece's own x (right) and z (front); y:
// the height of what they lie or sit on, when it isn't a chair. also: the
// other place offered with this one.
const LOFT_TOP = { x: 0, z: -0.17, y: 1.51, lie: true, bed: true, mat: true, reach: 0.5, stand: [1.05, 0.5] };
export const WINTER_SEATS = {
  quilt: { seat: 4, floor: true, spots: [[0, -0.72, 0], [0, 0.72, Math.PI], [-0.8, 0, Math.PI / 2], [0.8, 0, -Math.PI / 2]].map(([x, z, ry]) => ({ x, z, ry, mat: true, cushion: true, y: 0.02, stand: [x * 1.65, z * 1.75] })) },
  pocha: { seat: 2, spots: [-0.45, 0.45].map((x) => ({ x, z: 0.44, ry: Math.PI, stand: [x, 1.15] })) },
  loft: { seat: 2, floor: true, spots: [{ x: 0.08, z: 0.3, ry: Math.PI / 2, y: 0.11, mat: true, cushion: true, reach: 1, stand: [1.05, 0.3], also: LOFT_TOP }, LOFT_TOP] },
  tent: { seat: 2, floor: true, spots: [-0.33, 0.33].map((x) => ({ x, z: -0.15, y: 0.1, lie: true, bed: true, mat: true, reach: 0.9, stand: [x, 1.45] })) },
  egg: { seat: true, spots: [{ x: 0, z: 0.05, recline: true, stand: [0, 1.1] }] }, // (the legs out over the rim)
  recliner: { seat: true, spots: [{ x: 0, z: 0.05, recline: true, stand: [0, 1.15] }] },
};
export const FIRE_TEXT = {
  on: { en: 'Light the fire', ko: '불 피우기', ja: '火をつける', zh: '生火', es: 'Encender el fuego', fr: 'Allumer le feu', pt: 'Acender o fogo', id: 'Nyalakan api', th: 'จุดไฟ', vi: 'Nhóm lửa', ar: 'أشعل النار' },
  off: { en: 'Put out the fire', ko: '불 끄기', ja: '火を消す', zh: '熄火', es: 'Apagar el fuego', fr: 'Éteindre le feu', pt: 'Apagar o fogo', id: 'Padamkan api', th: 'ดับไฟ', vi: 'Dập lửa', ar: 'أطفئ النار' },
};

const PIECES = [
  ['f-fireplace', '🔥', [1.5, 0.5], false, { en: 'Stone fireplace', ko: '벽난로', ja: '暖炉', zh: '壁炉' }, (g, part, box, glow) => {
    box(1.5, 0.07, 0.5, 0, 0.035, 0, '#8d857a'); // the hearth stone
    // Stone sides and top: blocks, a hair apart, of three close shades.
    const shades = [CREAM, STONE, '#ded4c3'];
    for (const s of [-1, 1]) for (let r = 0; r < 5; r++) box(0.31, 0.152, 0.4, s * 0.54, 0.15 + r * 0.16, -0.05, shades[(r + (s > 0 ? 1 : 0)) % 3]);
    for (let i = 0; i < 5; i++) box(0.272, 0.17, 0.4, -0.558 + i * 0.279, 0.96, -0.05, shades[(i * 2) % 3]);
    box(1.36, 0.96, 0.01, 0, 0.55, -0.24, '#cfc4b1'); // mortar, behind
    box(1.5, 0.07, 0.48, 0, 1.085, -0.01, WALNUT); // the mantel
    box(0.76, 0.79, 0.01, 0, 0.475, -0.222, '#3a2a24'); // the firebox's back
    for (const s of [-1, 1]) box(0.02, 0.78, 0.33, s * 0.372, 0.478, -0.055, '#33262a');
    box(0.77, 0.02, 0.36, 0, 0.08, -0.05, '#2a2024');
    // Logs on an iron grate, crossed, their cut ends pale.
    for (const x of [-0.22, 0.22]) box(0.02, 0.09, 0.22, x, 0.13, -0.03, IRON);
    const log = (x, y, z, len, ry, rz) => { const l = new THREE.Group(); l.position.set(x, y, z); l.rotation.set(0, ry, rz); g.add(l); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, len, 10).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#6b4630' })); l.add(b); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.006, 10).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d9b487' })); e.position.x = s * (len / 2 + 0.002); l.add(e); } };
    log(0, 0.21, 0.02, 0.52, 0.12, 0); log(0, 0.21, -0.09, 0.5, -0.1, 0); log(0.02, 0.29, -0.03, 0.44, 0.45, 0.1);
    
    const fires = [0, 1].map((i) => { const f = new THREE.Group(); f.name = 'fire' + i; f.position.y = 0.26; g.add(f); return f; }); // two layers that flicker apart
    for (const [x, z, h, c] of [[0, -0.05, 0.46, '#ff7a1c'], [-0.13, -0.03, 0.33, '#ff8a24'], [0.14, -0.05, 0.36, '#ff7a1c'], [0.02, 0.0, 0.3, '#ffc23a'], [-0.11, 0.01, 0.2, '#ffcf55'], [0.12, 0.0, 0.22, '#ffc23a'], [0.03, 0.03, 0.17, '#fff0b0']]) {
      const f = new THREE.Mesh(flame(h), glow(c)); f.position.set(x, 0, z); f.rotation.z = x * 0.5; fires[h < 0.32 ? 1 : 0].add(f);
    }
    // On the mantel: two candles, a little framed winter hill and pine twigs in a jar.
    for (const [x, h] of [[-0.6, 0.17], [-0.5, 0.11]]) { part(new THREE.CylinderGeometry(0.032, 0.032, h, 12), CREAM, x, 1.12 + h / 2, 0); part(flame(0.05), glow('#ffcf55'), x, 1.125 + h, 0); }
    box(0.4, 0.28, 0.025, 0.02, 1.265, -0.12, WALNUT).rotation.x = -0.1;
    const p = part(new THREE.PlaneGeometry(0.35, 0.23), new THREE.MeshLambertMaterial({ map: pic('hill', 128, 84, (c) => { c.fillStyle = '#a9c0cf'; c.fillRect(0, 0, 128, 84); c.fillStyle = '#7d97a8'; c.beginPath(); c.moveTo(0, 60); c.lineTo(34, 26); c.lineTo(62, 50); c.lineTo(92, 18); c.lineTo(128, 54); c.lineTo(128, 84); c.lineTo(0, 84); c.fill(); c.fillStyle = '#f6f8f8'; c.beginPath(); c.moveTo(0, 66); c.quadraticCurveTo(60, 48, 128, 68); c.lineTo(128, 84); c.lineTo(0, 84); c.fill(); }) }), 0.02, 1.266, -0.105); p.rotation.x = -0.1;
    part(new THREE.CylinderGeometry(0.045, 0.055, 0.13, 14), '#5b7a80', 0.56, 1.185, 0);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; const t = part(new THREE.ConeGeometry(0.028, 0.26, 6), i % 2 ? '#3f6a4a' : '#527d58', 0.56 + Math.cos(a) * 0.05, 1.35, Math.sin(a) * 0.05); t.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
  }],
  ['f-egg-chair', '🥚', [1.05, 1.05], 'egg', { en: 'Hanging rattan chair', ko: '라탄 행잉 체어', ja: 'ラタンのハンギングチェア', zh: '藤编吊椅' }, (g, part) => {
    const RAT = '#c99e66', RAT2 = '#b5874f';
    part(new THREE.TorusGeometry(0.46, 0.025, 8, 36).rotateX(Math.PI / 2), IRON, 0, 0.03, 0);
    part(pipe([[0, 0.03, -0.46], [0, 0.7, -0.52], [0, 1.45, -0.47], [0, 1.83, -0.2], [0, 1.85, 0], [0, 1.78, 0.03]], 0.026, 36), IRON);
    const sw = new THREE.Group(); sw.name = 'swing'; sw.position.set(0, EGG_HOOK, 0.03); g.add(sw); // hangs from the hook
    const add = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y - EGG_HOOK, z - 0.03); sw.add(m); return m; };
    for (let i = 0; i < 4; i++) add(new THREE.TorusGeometry(0.022, 0.006, 5, 10), '#8a8f96', 0, 1.755 - i * 0.032, 0.03).rotation.y = i % 2 * Math.PI / 2; // the chain
    // The egg: woven ribs left open at the front.
    const cy = 0.94, ry = 0.7, rx = 0.45, rz = 0.42, open = 0.62; // open: half the doorway's angle at the middle
    const at = (v, u) => { const y = -Math.cos(v), k = Math.sin(v) ** (y < 0 ? 0.5 : 0.8) * (1 - 0.12 * y); return [Math.sin(u) * rx * k, cy + y * ry, Math.cos(u) * rz * k]; };
    const gap = (v) => (v < 0.55 || v > 2.75 ? 0 : open * 1.55 * Math.sin(((v - 0.55) / 2.2) * Math.PI) ** 0.55);
    for (let i = 1; i < 20; i++) { // hoops
      const v = 0.18 + (i / 20) * 2.8, a = gap(v), pts = [];
      for (let k = 0; k <= 26; k++) pts.push(at(v, a + (k / 26) * (Math.PI * 2 - 2 * a)));
      add(pipe(pts, 0.0085, 40, 5), i % 2 ? RAT : RAT2);
    }
    for (let k = 0; k < 22; k++) { // uprights
      const u = (k / 22) * Math.PI * 2 + 0.07; let run = [];
      const put = () => { if (run.length > 2) add(pipe(run, 0.007, 24, 5), RAT); run = []; };
      for (let i = 0; i <= 28; i++) { const v = 0.08 + (i / 28) * 2.98, d = Math.min(u, Math.PI * 2 - u); if (d > gap(v)) run.push(at(v, u)); else put(); }
      put();
    }
    for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 20; i++) { const v = 0.55 + (i / 20) * 2.2; pts.push(at(v, s * gap(v))); } add(pipe(pts, 0.017, 40, 7), RAT2); } // the rim
    add(new THREE.SphereGeometry(0.33, 22, 12).scale(1, 0.28, 0.95), CREAM, 0, 0.29, 0.02); // the seat cushion (its top 0.38 m)
    add(new THREE.SphereGeometry(0.31, 20, 14).scale(1, 1.05, 0.34), CREAM, 0, 0.66, -0.24).rotation.x = -0.15; // the back one
    add(pad(0.26, 0.09, 0.26, 0.05).rotateX(Math.PI / 2), '#6f8f72', 0.2, 0.52, -0.08).rotation.set(-0.3, -0.4, 0.2); // a sage pillow
  }],
  ['f-quilt-table', '🍊', [1.7, 1.5], 'quilt', { en: 'Warm quilt table', ko: '이불 난로 탁자', ja: 'こたつ', zh: '暖被桌' }, (g, part) => {
    // The quilt: a square dome, flat under the top, spreading over the floor in soft folds.
    const N = 48, pos = [], uv = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, m = Math.max(Math.abs(u), Math.abs(v)), a = Math.atan2(v, u);
      const t = Math.max(0, (m - 0.52) / 0.48), y = 0.305 * (1 - t) ** 2.1 + 0.02 + 0.018 * Math.sin(a * 14) * t * (1.2 - t);
      const corner = 1 - 0.13 * (Math.min(Math.abs(u), Math.abs(v)) / Math.max(m, 0.001)) ** 3 * m;
      pos.push(u * 0.78 * corner, y, v * 0.74 * corner); uv.push((u + 1) / 2, (v + 1) / 2);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals();
    part(q, new THREE.MeshLambertMaterial({ map: quilt(), side: THREE.DoubleSide }), 0, 0, 0);
    part(pad(0.86, 0.045, 0.8, 0.07), WALNUT, 0, 0.35, 0); // the top
    // Tangerines in a basket, one peeled, and two mugs.
    part(new THREE.CylinderGeometry(0.15, 0.11, 0.07, 18, 1, true), new THREE.MeshLambertMaterial({ color: '#d0a569', side: THREE.DoubleSide }), 0.05, 0.408, -0.05);
    part(new THREE.TorusGeometry(0.15, 0.012, 6, 22).rotateX(Math.PI / 2), '#b5874f', 0.05, 0.443, -0.05);
    for (const [x, y, z] of [[-0.02, 0.43, -0.1], [0.11, 0.43, -0.09], [0.05, 0.43, 0.02], [-0.03, 0.432, -0.01], [0.13, 0.43, 0], [0.05, 0.495, -0.05]]) { part(new THREE.SphereGeometry(0.047, 14, 10).scale(1, 0.86, 1), '#f2912a', x, y, z); part(new THREE.SphereGeometry(0.009, 6, 4), '#5a8a3f', x, y + 0.041, z); }
    for (let i = 0; i < 5; i++) { const a = i * 1.257; const p = part(new THREE.SphereGeometry(0.035, 8, 6).scale(1, 0.18, 0.55), '#f2912a', 0.27 + Math.cos(a) * 0.04, 0.38, 0.2 + Math.sin(a) * 0.04); p.rotation.y = -a; }
    part(new THREE.SphereGeometry(0.03, 10, 8).scale(1, 0.8, 1), '#ffb457', 0.27, 0.4, 0.2);
    for (const [x, z, c] of [[-0.25, 0.16, CREAM], [-0.24, -0.2, '#6f8f72']]) { part(new THREE.CylinderGeometry(0.036, 0.032, 0.075, 14), c, x, 0.41, z); part(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 12), '#9a6a3c', x, 0.447, z); part(new THREE.TorusGeometry(0.021, 0.006, 5, 12), c, x - 0.04, 0.41, z); }
  }],
  ['f-pocha', '🍢', [1.8, 1.3], 'pocha', { en: 'Home pojangmacha', ko: '홈 포장마차', ja: 'おうちポジャンマチャ', zh: '居家布帐马车' }, (g, part, box, glow) => {
    // Seats at the front, facing the counter (you look at the food).
    const steel = '#b9bec4';
    for (const x of [-0.84, 0.84]) for (const z of [-0.56, 0.1]) box(0.035, 1.72, 0.035, x, 0.86, z, steel); // the frame
    // The canopy: red canvas, a pitched roof with a scalloped valance.
    const red = new THREE.MeshLambertMaterial({ color: RED, side: THREE.DoubleSide }), red2 = new THREE.MeshLambertMaterial({ color: '#f1e7d6', side: THREE.DoubleSide });
    for (let i = 0; i < 9; i++) { const x = -0.8 + i * 0.2, m = i % 2 ? red2 : red;
      for (const s of [-1, 1]) { const r = part(new THREE.BoxGeometry(0.2, 0.014, 0.5), m, x, 1.83, -0.23 + s * 0.225); r.rotation.x = s * 0.42; }
      for (const z of [0.222, -0.682]) { box(0.2, 0.1, 0.012, x, 1.675, z, m); part(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 14, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2), m, x, 1.625, z); }
    }
    part(new THREE.PlaneGeometry(1.68, 0.95), red, 0, 1.17, -0.575); // the back sheet
    for (let i = 0; i < 2; i++) { const p = part(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ color: '#f7dfae', transparent: true, opacity: 0.75 }), -0.4 + i * 0.8, 1.28, -0.568); p.renderOrder = 1; } // its clear windows
    // The counter: a steel top on a red board with the menu.
    box(1.66, 0.045, 0.62, 0, 0.7, -0.2, steel);
    box(1.6, 0.66, 0.5, 0, 0.35, -0.24, '#b9372a');
    part(new THREE.PlaneGeometry(1.5, 0.3), new THREE.MeshLambertMaterial({ map: pic('pocha', 640, 128, (c) => { c.fillStyle = '#fff6e3'; c.fillRect(0, 0, 640, 128); c.fillStyle = '#c9321f'; c.font = '900 72px "Noto Sans KR","Noto Sans CJK KR",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('어묵  떡볶이  우동', 320, 68); }) }), 0, 0.46, 0.013);
    // The oden pot, divided, skewers standing in the broth.
    box(0.62, 0.11, 0.38, -0.42, 0.765, -0.24, '#9aa0a7'); box(0.56, 0.01, 0.32, -0.42, 0.822, -0.24, '#d8a55c'); box(0.012, 0.03, 0.32, -0.42, 0.82, -0.24, '#9aa0a7');
    for (let i = 0; i < 7; i++) { const x = -0.65 + i * 0.077, z = -0.3 + (i % 3) * 0.06; bar(part, [x, 0.8, z], [x + 0.03, 1.02, z - 0.03], 0.005, '#d9b487'); part(pad(0.045, 0.09, 0.03, 0.012), '#efcf98', x + 0.005, 0.85, z); }
    // Tteokbokki in a wide pan.
    part(new THREE.CylinderGeometry(0.21, 0.17, 0.07, 22), IRON, 0.16, 0.755, -0.24); part(new THREE.CylinderGeometry(0.19, 0.19, 0.01, 22), '#d43a1e', 0.16, 0.79, -0.24);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.04 + (i % 4) * 0.04; part(new THREE.CapsuleGeometry(0.016, 0.055, 3, 7).rotateZ(Math.PI / 2), i % 5 === 4 ? '#f3d9a2' : '#ee6a3c', 0.16 + Math.cos(a) * r, 0.803, -0.24 + Math.sin(a) * r).rotation.y = a * 1.7; }
    // Paper cups, cider bottles and chopsticks.
    for (let i = 0; i < 4; i++) part(new THREE.CylinderGeometry(0.035, 0.028, 0.08, 12), '#fbf7ee', 0.5, 0.765 + i * 0.022, -0.34);
    for (const x of [0.62, 0.71]) { part(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 12), '#3f9a5c', x, 0.79, -0.3); part(new THREE.CylinderGeometry(0.012, 0.03, 0.06, 12), '#3f9a5c', x, 0.89, -0.3); part(new THREE.CylinderGeometry(0.031, 0.031, 0.06, 12), '#fbf7ee', x, 0.785, -0.3); }
    for (const x of [-0.4, 0.45]) { part(new THREE.CylinderGeometry(0.075, 0.05, 0.05, 16), '#7fb6a5', x, 0.748, 0.03); part(new THREE.CylinderGeometry(0.066, 0.066, 0.006, 16), '#d8a55c', x, 0.77, 0.03); }
    for (const x of [-0.5, 0, 0.5]) { bar(part, [x, 1.76, -0.1], [x, 1.52, -0.1], 0.005, IRON); part(new THREE.SphereGeometry(0.055, 14, 10), glow('#ffe2a0'), x, 1.48, -0.1); } // bare bulbs
    for (const x of [-0.45, 0.45]) { part(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 20), '#3673b8', x, 0.355, 0.44); part(new THREE.CylinderGeometry(0.13, 0.17, 0.33, 14, 1, true), new THREE.MeshLambertMaterial({ color: '#2f65a3', side: THREE.DoubleSide }), x, 0.165, 0.44); } // blue plastic stools
  }],
  ['f-loft-bed', '🪜', [1.25, 1.75], 'loft', { en: 'Loft bed with a den', ko: '아지트 벙커 침대', ja: 'ロフトベッド', zh: '阁楼床' }, (g, part, box, glow) => {
    const H = 1.42, W = 1.1, L = 1.75; // H: the mattress board
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.075, H + 0.42, 0.075, x * (W / 2 - 0.04), (H + 0.42) / 2, z * (L / 2 - 0.04), OAK);
    box(W - 0.03, 0.08, L - 0.03, 0, H, 0, OAK); // the board
    for (const x of [-1, 1]) for (const y of [0.24, 0.36]) box(0.03, 0.05, x > 0 ? L - 0.62 : L - 0.1, x * (W / 2 - 0.04), H + y, x > 0 ? -0.26 : 0, OAK); // rails, left open by the ladder
    for (const z of [-1, 1]) for (const y of [0.24, 0.36]) box(W - 0.1, 0.05, 0.03, 0, H + y, z * (L / 2 - 0.04), OAK);
    part(pad(W - 0.16, 0.13, L - 0.12, 0.05), CREAM, 0, H + 0.105, 0); // mattress
    part(pad(W - 0.13, 0.09, 1.16, 0.06), NAVY, 0, H + 0.165, 0.22); part(pad(W - 0.125, 0.03, 0.2, 0.03), CREAM, 0, H + 0.2, -0.29); // the duvet, turned down
    part(pad(0.6, 0.11, 0.32, 0.07), '#fbf7ee', 0, H + 0.21, -0.62);
    for (const z of [0.36, 0.72]) box(0.05, H + 0.42, 0.05, W / 2 + 0.05, (H + 0.42) / 2, z, OAK); // the ladder on the right
    for (let i = 0; i < 5; i++) box(0.05, 0.035, 0.36, W / 2 + 0.05, 0.25 + i * 0.27, 0.54, WALNUT);
    // The den under it: a rug, floor cushion, low shelf of comics and a string of bulbs.
    part(pad(W - 0.22, 0.1, 1.0, 0.08), '#6f8f72', 0, 0.06, 0.26); // a floor mattress
    part(pad(0.42, 0.13, 0.36, 0.07).rotateX(-1.1), CREAM, -0.2, 0.25, -0.16); part(pad(0.36, 0.12, 0.32, 0.07).rotateX(-1.1), '#e0a93f', 0.2, 0.23, -0.14);
    box(W - 0.2, 0.62, 0.3, 0, 0.33, -0.66, WALNUT); for (const y of [0.2, 0.48]) box(W - 0.26, 0.23, 0.02, 0, y, -0.505, '#4a3022');
    const cols = [RED, '#e0a93f', NAVY, '#fbf7ee', '#6f8f72', '#c98f5a'];
    for (const y of [0.1, 0.38]) for (let i = 0; i < 13; i++) { const h = 0.15 + ((i * 7) % 4) * 0.012; box(0.05, h, 0.16, -0.36 + i * 0.058, y + h / 2, -0.5, cols[(i * 5 + (y > 0.2 ? 2 : 0)) % 6]); }
    for (let i = 0; i < 9; i++) { const t = i / 8, z = -0.8 + t * 1.6, y = H - 0.09 - 0.07 * Math.sin(t * Math.PI * 4) ** 2; part(new THREE.SphereGeometry(0.024, 8, 6), glow('#ffe2a0'), W / 2 - 0.03, y, z); }
    part(pipe(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return [W / 2 - 0.03, H - 0.07 - 0.07 * Math.sin(t * Math.PI * 4) ** 2, -0.8 + t * 1.6]; }), 0.004, 48, 4), IRON);
  }],
  ['f-tent', '⛺', [1.9, 1.8], 'tent', { en: 'Indoor camping tent', ko: '실내 캠핑 텐트', ja: '室内キャンプテント', zh: '室内露营帐篷' }, (g, part, box, glow) => {
    const W = 1.8, H = 1.5, L = 1.7, cloth = new THREE.MeshLambertMaterial({ color: CREAM, side: THREE.DoubleSide }), in2 = new THREE.MeshLambertMaterial({ color: '#d9b98a', side: THREE.DoubleSide });
    part(pad(W - 0.02, 0.1, L, 0.05), '#5d7b66', 0, 0.055, 0); // the mat
    for (const z of [-L / 2, L / 2]) for (const s of [-1, 1]) bar(part, [s * (W / 2 + 0.02), 0, z], [-s * 0.09, H + 0.17, z], 0.02, OAK); // crossed poles
    bar(part, [0, H, -L / 2 - 0.05], [0, H, L / 2 + 0.05], 0.018, OAK);
    const sheet = (pts, m) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); q.setIndex(pts.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); q.computeVertexNormals(); return part(q, m, 0, 0, 0); };
    for (const s of [-1, 1]) {
      const n = 10; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, sag = (t) => 0.05 * Math.sin(t * Math.PI), P = (t, z) => [s * (W / 2 * t - sag(t)), H * (1 - t) + 0.02, z]; sheet([P(a, -L / 2), P(b, -L / 2), P(b, L / 2), P(a, L / 2)], cloth); }
      // The door flaps, tied back to the poles.
      sheet([[0, H, L / 2 - 0.01], [s * W / 2, 0.03, L / 2 - 0.01], [s * W * 0.33, 0.52, L / 2 + 0.03]], in2);
      part(new THREE.TorusGeometry(0.03, 0.01, 6, 12), RED, s * W * 0.335, 0.52, L / 2 + 0.03);
    }
    sheet([[0, H, -L / 2 + 0.01], [-W / 2, 0.03, -L / 2 + 0.01], [W / 2, 0.03, -L / 2 + 0.01]], in2);
    part(pad(W - 0.32, 0.09, 0.95, 0.07), '#c9593f', 0, 0.14, 0.27); part(pad(W - 0.31, 0.03, 0.2, 0.03), CREAM, 0, 0.18, -0.17); // the blanket
    for (const x of [-0.33, 0.33]) part(pad(0.46, 0.12, 0.28, 0.07), '#fbf7ee', x, 0.16, -0.58);
    for (let i = 0; i < 10; i++) { const t = i / 9; part(new THREE.SphereGeometry(0.024, 8, 6), glow('#ffe2a0'), (t < 0.5 ? -1 : 1) * W / 2 * Math.abs(1 - 2 * Math.min(t, 1 - t)) * 0.96, H * (1 - Math.abs(1 - 2 * t)) * 0.97 + 0.06, L / 2 + 0.035); } // bulbs along the doorway
    // A lantern outside the door.
    const lx = 0.72;
    part(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 14), IRON, -lx, 0.13, 0.72); part(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 14), glow('#ffd98a'), -lx + 0.02, 0.2, 0.72); part(new THREE.CylinderGeometry(0.03, 0.06, 0.04, 14), IRON, -lx + 0.02, 0.28, 0.72);
  }],
  ['f-recliner', '💺', [0.95, 1.25], 'recliner', { en: 'Leather recliner', ko: '가죽 리클라이너', ja: 'レザーリクライナー', zh: '真皮躺椅' }, (g, part) => {
    const L2 = '#8f4f24';
    part(new THREE.CylinderGeometry(0.27, 0.29, 0.04, 26), WALNUT, 0, 0.02, -0.14); part(new THREE.CylinderGeometry(0.05, 0.07, 0.14, 12), IRON, 0, 0.11, -0.14);
    part(pad(0.62, 0.13, 0.52, 0.08), L2, 0, 0.225, -0.14); part(pad(0.56, 0.14, 0.52, 0.1), LEATHER, 0, 0.312, -0.13); // seat (top 0.38 m)
    const back = new THREE.Group(); back.position.set(0, 0.36, -0.23); back.rotation.x = -0.38; g.add(back);
    const put = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); m.position.set(x, y, z); back.add(m); };
    put(pad(0.62, 0.12, 0.86, 0.1).rotateX(Math.PI / 2), L2, 0, 0.36, -0.05);
    for (const [y, h] of [[0.14, 0.25], [0.4, 0.25]]) put(pad(0.54, 0.12, h, 0.09).rotateX(Math.PI / 2), LEATHER, 0, y, 0.03);
    put(pad(0.46, 0.13, 0.22, 0.09).rotateX(Math.PI / 2), LEATHER, 0, 0.67, 0.05); // the head cushion
    for (const s of [-1, 1]) { part(pad(0.13, 0.1, 0.6, 0.05), LEATHER, s * 0.385, 0.53, -0.1); part(pad(0.07, 0.27, 0.5, 0.05), L2, s * 0.375, 0.36, -0.1); } // arms
    // The leg rest, raised from under the seat: the feet lie on it.
    part(pad(0.52, 0.07, 0.36, 0.07), L2, 0, 0.285, 0.32).rotation.x = 0.06; part(pad(0.46, 0.06, 0.32, 0.07), LEATHER, 0, 0.332, 0.32).rotation.x = 0.06;
    for (const x of [-0.18, 0.18]) bar(part, [x, 0.17, 0.12], [x, 0.26, 0.3], 0.014, IRON);
    part(pad(0.05, 0.02, 0.17, 0.015), IRON, 0.385, 0.59, 0.0); // the TV remote on the arm
  }],
];

const LAMBERT = new THREE.MeshLambertMaterial({ vertexColors: true });
const LAMBERT2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// Bake a group's meshes into one per kind of material; its named groups (what swings, what flickers) stay apart, baked the same way.
function pack(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), kinds = new Map(), out = [], keep = [];
  const visit = (o) => {
    if (o !== root && o.name) { keep.push(o); return; }
    if (o.isMesh) {
      const m = o.material, geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (m.map || m.transparent) out.push(Object.assign(new THREE.Mesh(geo, m), { renderOrder: o.renderOrder }));
      else {
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
        const n = geo.attributes.position.count, c = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) m.color.toArray(c, i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
        if (!geo.index) geo.setIndex([...Array(n).keys()]);
        const kind = m.isMeshBasicMaterial ? GLOW : m.side === THREE.DoubleSide ? LAMBERT2 : LAMBERT;
        kinds.set(kind, [...(kinds.get(kind) || []), geo]);
      }
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
  for (const k of keep) pack(k);
  root.clear();
  for (const [m, list] of kinds) root.add(new THREE.Mesh(mergeGeometries(list), m));
  if (out.length) root.add(...out);
  if (keep.length) root.add(...keep);
}

// The fire: each layer stretches and leans on its own beat.
function flicker(g) {
  for (const i of [0, 1]) {
    const f = g.getObjectByName('fire' + i);
    f.children[0].onBeforeRender = () => {
      const t = performance.now() / 1000 * (i ? 1.35 : 1);
      f.scale.y = 1 + 0.09 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 12.1 + 1);
      f.rotation.z = 0.05 * Math.sin(t * 3.7 + i * 2);
      f.updateMatrixWorld(true);
    };
  }
}

const made = new Map();
export const WINTER_FURNITURE = PIECES.map(([id, emoji, size, seat, name, make]) => [id, emoji, size, seat, name, (g, part, box, glow) => {
  if (globalThis.__noPack) { make(g, part, box, glow); return; } // (tests/furniture-zfight.test.mjs reads the parts)
  if (!made.has(id)) {
    const p = new THREE.Group();
    const put = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? new THREE.MeshLambertMaterial({ color: m }) : m); o.position.set(x, y, z); p.add(o); return o; };
    make(p, put, (w, h, d, x, y, z, m) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z), glow);
    pack(p);
    made.set(id, p);
  }
  g.add(...made.get(id).clone(true).children);
  const sw = g.getObjectByName('swing');
  if (sw) g.userData.swing = sw;
  if (id === 'f-fireplace') flicker(g);
}]);
