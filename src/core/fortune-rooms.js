// The fortune shops' rooms (what happens in them: game/fortune.js).
//  - 운수대통 토정비결 (Bukchon): a scholar's room in a hanok. Papered walls
//    between dark posts, a folding screen with the eight trigrams, a low desk
//    with the open book and the counting sticks, a wall of old books and
//    drawers, and people waiting on the bench.
//  - Star Match (Seongsu): a dark round-the-sky room. The twelve star signs in
//    their real shapes (core/star-match.js figureOf) shine on the wall; the two
//    being matched light up and a line of light joins them (starSky.show).
//  - The saju shops (Hongdae and Seongsu, one room): a green tea room. Four
//    pillars carry two lanterns each, and light up with your eight letters
//    (sajuPillars.show); a round almanac on the wall, silk in five colours.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { BRANCHES, STEMS, branchElement, branchOf, stemElement, stemOf } from './saju.js';
import { SIGN_ICON, figureOf } from './star-match.js';

export const ROOM_TOJEONG = { w: 9.6, d: 8.4, h: 3.2 };
export const ROOM_SAJU = { w: 10, d: 8.8, h: 3.7 };
export const ROOM_STARMATCH = { w: 11, d: 10, h: 5 };

const canvasTex = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
function shell(ROOM) {
  const scene = new THREE.Scene(), colliders = [], b = new Batch();
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  const plane = (tex, w, h, x, y, z, ry = 0, basic = true) => {
    const M = basic ? THREE.MeshBasicMaterial : THREE.MeshLambertMaterial;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new M({ map: tex }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m);
    return m;
  };
  const walls = (color, trim) => { // facing in, so the camera sees over them
    const { w, d, h } = ROOM;
    for (const [len, x, z, ry] of [[w, 0, -d / 2, 0], [d, -w / 2, 0, Math.PI / 2], [d, w / 2, 0, -Math.PI / 2], [w, 0, d / 2, Math.PI]]) {
      b.add(new THREE.PlaneGeometry(len, h), color, x, h / 2, z, { ry });
      const nx = Math.sin(ry) * 0.02, nz = Math.cos(ry) * 0.02;
      b.add(new THREE.PlaneGeometry(len, 0.24), trim, x + nx, 0.12, z + nz, { ry });
    }
  };
  const done = () => { b.flush(scene); scene.traverse((o) => { if (o.isMesh || o.isPoints || o.isLineSegments) { o.matrixAutoUpdate = false; o.updateMatrix(); } }); };
  return { scene, colliders, b, block, plane, walls, done };
}

const TRIGRAMS = [[1, 1, 1], [1, 1, 0], [1, 0, 1], [1, 0, 0], [0, 1, 1], [0, 1, 0], [0, 0, 1], [0, 0, 0]]; // 건태리진손감간곤, from the bottom line up
export function buildTojeongRoom(store, ROOM, EXIT) {
  const { w, d, h } = ROOM, { scene, colliders, b, block, plane, walls, done } = shell(ROOM);
  scene.background = new THREE.Color('#e9d9b8');
  scene.add(new THREE.HemisphereLight(0xfff4de, 0xc9a477, 1.5), new THREE.AmbientLight(0xffe9c8, 0.45));
  const lamp = new THREE.PointLight(0xffd59a, 14, 14);
  lamp.position.set(0, h - 0.7, -1);
  scene.add(lamp);
  const WOOD = '#5a3a26', DARK = '#3f281a', PAPER = '#f3e7cb', FLOOR = '#d8b36c';

  // Oiled paper floor (장판) in sheets, papered walls, posts and beams.
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), FLOOR);
  for (let x = -w / 2 + 1.2; x < w / 2; x += 1.2) b.box(0.015, 0.003, d, x, 0.002, 0, '#c49c55');
  for (let z = -d / 2 + 1.4; z < d / 2; z += 1.4) b.box(w, 0.003, 0.015, 0, 0.002, z, '#c49c55');
  walls(PAPER, WOOD);
  for (const x of [-w / 2 + 0.1, -w / 6, w / 6, w / 2 - 0.1]) b.box(0.2, h, 0.16, x, h / 2, -d / 2 + 0.08, WOOD);
  for (const s of [-1, 1]) for (const z of [-d / 6, d / 6]) b.box(0.16, h, 0.2, s * (w / 2 - 0.08), h / 2, z, WOOD);
  b.box(w, 0.24, 0.2, 0, h - 0.12, -d / 2 + 0.12, DARK);
  for (const s of [-1, 1]) b.box(0.2, 0.24, d, s * (w / 2 - 0.12), h - 0.12, 0, DARK);

  // The folding screen (병풍): eight panels, a trigram and its picture's name each.
  const names = ['天', '澤', '火', '雷', '風', '水', '山', '地'];
  const screen = canvasTex(1024, 384, (g) => {
    names.forEach((ch, i) => {
      const x = i * 128;
      g.fillStyle = i % 2 ? '#efe2c0' : '#f6ecd2'; g.fillRect(x, 0, 128, 384);
      g.strokeStyle = '#7b3024'; g.lineWidth = 8; g.strokeRect(x + 4, 4, 120, 376);
      g.fillStyle = '#2f2620';
      TRIGRAMS[i].forEach((on, k) => { const y = 124 - k * 32; if (on) g.fillRect(x + 32, y, 64, 14); else { g.fillRect(x + 32, y, 26, 14); g.fillRect(x + 70, y, 26, 14); } });
      g.font = '700 74px "Noto Serif KR", "Nanum Myeongjo", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#7b3024'; g.fillText(ch, x + 64, 262);
    });
  });
  const screenMat = new THREE.MeshLambertMaterial({ map: screen, side: THREE.DoubleSide });
  // (panels at a slant, like a screen that stands by itself)
  for (let i = 0; i < 8; i++) {
    const g = new THREE.PlaneGeometry(0.6, 1.75), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 8);
    const m = new THREE.Mesh(g, screenMat);
    m.position.set((i - 3.5) * 0.575, 0.93, -d / 2 + 0.62); m.rotation.y = (i % 2 ? -1 : 1) * 0.28;
    scene.add(m);
  }
  block(0, -d / 2 + 0.6, 4.8, 0.4);

  // The low desk (서안): the open book, brush and ink stone, the counting sticks in their jar.
  const dz = -d / 2 + 2.5, top = 0.46;
  b.box(1.9, 0.07, 0.72, 0, top, dz, WOOD);
  for (const s of [-1, 1]) { b.box(0.07, top, 0.62, s * 0.82, top / 2, dz, DARK); b.box(0.1, 0.1, 0.72, s * 0.97, top + 0.05, dz, DARK); }
  const page = canvasTex(256, 160, (g) => {
    g.fillStyle = '#f4e9cc'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#b9a67a'; g.fillRect(126, 0, 4, 160);
    g.fillStyle = '#3a3028'; g.font = '700 15px "Noto Serif KR", serif'; g.textAlign = 'center';
    const words = ['土亭秘訣', '上卦八', '中卦六', '下卦三', '百四十四', '新年運數', '正月二月', '萬事如意'];
    for (let c = 0; c < 8; c++) [...words[c]].forEach((ch, k) => g.fillText(ch, 238 - c * 28 - (c > 3 ? 14 : 0), 30 + k * 30));
  });
  const book = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.39).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: page }));
  book.position.set(0, top + 0.075, dz + 0.08); scene.add(book);
  b.box(0.66, 0.035, 0.42, 0, top + 0.052, dz + 0.08, '#2f4a6b');
  b.add(new THREE.CylinderGeometry(0.075, 0.065, 0.2, 14), '#7b3024', 0.62, top + 0.135, dz - 0.06);
  for (let i = 0; i < 9; i++) b.box(0.012, 0.3, 0.012, 0.62 + Math.cos(i * 0.7) * 0.045, top + 0.27, dz - 0.06 + Math.sin(i * 0.7) * 0.045, i % 3 ? '#e2c48d' : '#c23f2f', { rz: Math.cos(i * 0.7) * -0.18, rx: Math.sin(i * 0.7) * 0.18 });
  b.box(0.2, 0.04, 0.28, -0.6, top + 0.055, dz, '#2b2a2c'); // ink stone
  b.box(0.015, 0.015, 0.3, -0.42, top + 0.045, dz, '#8a5a33');
  block(0, dz, 2.0, 0.8);
  b.box(0.8, 0.09, 0.7, 0, 0.045, dz - 0.95, '#7b3024'); // the master's cushion

  // Two low stools for you and a friend, silk cushions on them.
  const seats = [];
  for (const s of [-1, 1]) {
    const x = s * 0.55, z = dz + 1.25;
    b.box(0.5, 0.32, 0.46, x, 0.16, z, WOOD);
    b.box(0.52, 0.07, 0.48, x, 0.355, z, s < 0 ? '#2f6f62' : '#b8392f');
    seats.push({ x, z, ry: Math.PI, stand: [x, z + 0.85], fortune: true });
  }
  // Right wall: a chest of little drawers (약장) and shelves of old books.
  const cx = w / 2 - 0.36;
  b.box(0.5, 1.15, 2.3, cx, 0.575, -1.5, WOOD);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) { b.box(0.02, 0.22, 0.27, cx - 0.26, 0.17 + r * 0.27, -2.46 + k * 0.32, '#7d5536'); b.box(0.03, 0.03, 0.05, cx - 0.28, 0.17 + r * 0.27, -2.46 + k * 0.32, '#d9b45a'); }
  for (let r = 0; r < 2; r++) {
    b.box(0.4, 0.05, 2.3, cx + 0.05, 1.5 + r * 0.55, -1.5, DARK);
    for (let k = 0; k < 9; k++) b.box(0.26, 0.05 + (k % 3) * 0.045, 0.2, cx + 0.05, 1.55 + r * 0.55 + (k % 3) * 0.022, -2.5 + k * 0.25, ['#2f4a6b', '#8a6a3a', '#6b2f24'][(k + r) % 3]);
  }
  block(cx, -1.5, 0.6, 2.4);
  // A moon jar on a stand by the screen; the bench where people wait, left.
  b.box(0.5, 0.6, 0.5, -w / 2 + 0.8, 0.3, -d / 2 + 0.8, WOOD);
  b.add(new THREE.SphereGeometry(0.27, 20, 14), '#f7f4ec', -w / 2 + 0.8, 0.86, -d / 2 + 0.8);
  block(-w / 2 + 0.8, -d / 2 + 0.8, 0.6, 0.6);
  const bx = -w / 2 + 0.5;
  b.box(0.5, 0.38, 2.9, bx, 0.19, 0.3, WOOD);
  b.box(0.5, 0.05, 2.8, bx, 0.4, 0.3, '#b98a4a');
  block(bx, 0.3, 0.6, 3);
  const patrons = [{ x: bx, z: -0.6, ry: Math.PI / 2, sit: true, look: { model: 'hanbok-mint', skirt: 'chima-pink', tee: null } }, { x: bx, z: 0.3, ry: Math.PI / 2, sit: true, look: { model: 'hanbok-durumagi-gray', skirt: null, tee: null, hair: 'ash', hairStyle: 'short' } }];
  seats.push({ x: bx, z: 1.2, ry: Math.PI / 2, stand: [bx + 0.9, 1.2] });
  // Paper lanterns, the lattice door, the shop's words over the screen.
  for (const x of [-2.6, 2.6]) { b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 12), '#ffe3a8', x, h - 0.75, -0.9, { basic: true }); for (const y of [h - 0.52, h - 0.98]) b.add(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12), WOOD, x, y, -0.9); b.box(0.02, 0.5, 0.02, x, h - 0.27, -0.9, DARK); }
  // (flat and facing in: the camera looks through it from outside)
  const door = new THREE.Mesh(new THREE.PlaneGeometry(2, 2.4).rotateY(Math.PI), new THREE.MeshLambertMaterial({ map: canvasTex(200, 240, (g) => {
    g.fillStyle = '#f7eed6'; g.fillRect(0, 0, 200, 240); g.fillStyle = '#6b4a2f';
    for (let x = 0; x <= 196; x += 24.5) g.fillRect(x, 0, 4, 240);
    for (const y of [0, 48, 118, 188, 235]) g.fillRect(0, y, 200, 5);
  }) }));
  door.position.set(EXIT.x, 1.2, d / 2 - 0.03); scene.add(door);
  plane(canvasTex(1024, 192, (g) => {
    g.fillStyle = '#2f1f16'; g.fillRect(0, 0, 1024, 192); g.strokeStyle = '#c9a25a'; g.lineWidth = 10; g.strokeRect(10, 10, 1004, 172);
    g.fillStyle = '#f3dfae'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 100px "Noto Serif KR", "Nanum Myeongjo", serif'; g.fillText('運數大通', 330, 100, 560);
    g.font = '700 52px "Noto Serif KR", "Nanum Myeongjo", serif'; g.fillText('토정비결', 810, 74, 340); g.font = '600 30px system-ui, sans-serif'; g.fillText('TOJEONG BIGYEOL', 810, 134, 360);
  }), 3.2, 0.6, 0, 2.38, -d / 2 + 0.24);
  done();
  return { scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats, clerk: { x: 0, z: dz - 0.85, ry: 0 }, stations: { patrons } };
}

const dot = () => canvasTex(64, 64, (g) => {
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
});
export function buildStarMatchRoom(store, ROOM, EXIT) {
  const { w, d, h } = ROOM, { scene, colliders, b, block, plane, walls, done } = shell(ROOM);
  scene.background = new THREE.Color('#0a0e24');
  scene.add(new THREE.HemisphereLight(0xd6dcff, 0x5a5496, 1.9), new THREE.AmbientLight(0xeef0ff, 1.1));
  const lamp = new THREE.PointLight(0xffdca0, 16, 11);
  lamp.position.set(0, 2.6, 0.4);
  scene.add(lamp);
  const NIGHT = '#141a3c', GOLD = '#d9b45a';
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#2a3270');
  walls(NIGHT, '#2b3370');
  // A round rug: the zodiac's circle, its twelve parts and signs.
  const wheel = canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#1b2048'; g.fillRect(0, 0, 1024, 1024); g.translate(512, 512);
    const ring = (r, c, lw) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); };
    g.beginPath(); g.arc(0, 0, 505, 0, 7); g.fillStyle = '#26306e'; g.fill(); g.beginPath(); g.arc(0, 0, 330, 0, 7); g.fillStyle = '#1a2152'; g.fill();
    ring(500, GOLD, 8); ring(330, GOLD, 5);
    g.font = '88px "Segoe UI Symbol", "Noto Sans Symbols2", "Noto Sans Symbols", "Apple Symbols", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2, m = a + Math.PI / 12;
      g.beginPath(); g.moveTo(Math.cos(a) * 330, Math.sin(a) * 330); g.lineTo(Math.cos(a) * 500, Math.sin(a) * 500); g.lineWidth = 4; g.strokeStyle = GOLD; g.stroke();
      g.save(); g.translate(Math.cos(m) * 415, Math.sin(m) * 415); g.rotate(m + Math.PI / 2); g.fillStyle = '#ffe9b0'; g.fillText(SIGN_ICON[i] + '\uFE0E', 0, 0); g.restore();
    }
  });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.5, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: wheel }));
  rug.position.set(0, 0.012, 0.7); scene.add(rug);

  // The sky: small stars over the walls and the ceiling, then the twelve figures
  // on the back wall, two rows of six in a gentle arch.
  const star = dot();
  const pts = [];
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 520; i++) { const f = i % 4; if (f === 0) pts.push((rnd() - 0.5) * w, 0.4 + rnd() * (h - 0.5), -d / 2 + 0.03); else if (f === 1) pts.push((rnd() - 0.5) * w, h - 0.02, (rnd() - 0.5) * d); else pts.push((f === 2 ? -1 : 1) * (w / 2 - 0.03), 0.4 + rnd() * (h - 0.5), (rnd() - 0.5) * d); }
  const field = new THREE.BufferGeometry(); field.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(field, new THREE.PointsMaterial({ map: star, color: '#cfd8ff', size: 0.07, transparent: true, opacity: 0.75, depthWrite: false })));
  const signs = Array.from({ length: 12 }, (_, i) => {
    const col = i % 6, row = i < 6 ? 0 : 1, cx = (col - 2.5) * 1.72, cy = (row ? 2.45 : 4.0) - Math.abs(col - 2.5) * 0.08, z = -d / 2 + 0.07;
    const { stars, lines } = figureOf(i), at = ([x, y]) => [cx + x * 1.15, cy - y * 1.15, z];
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(stars.flatMap(at), 3));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines.flatMap(([p, q]) => [...at(stars[p]), ...at(stars[q])]), 3));
    const pm = new THREE.PointsMaterial({ map: star, color: '#ffffff', size: 0.17, transparent: true, depthWrite: false }), lm = new THREE.LineBasicMaterial({ color: '#8fa4ff', transparent: true, opacity: 0.55 });
    scene.add(new THREE.LineSegments(lg, lm), new THREE.Points(pg, pm));
    return { cx, cy, z, pm, lm };
  });
  // The line of light between the two (points along a curve, laid when shown).
  const N = 40, arc = new THREE.BufferGeometry(); arc.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
  const trail = new THREE.Points(arc, new THREE.PointsMaterial({ map: star, color: '#ffd98a', size: 0.12, transparent: true, depthWrite: false }));
  trail.visible = false; trail.frustumCulled = false; scene.add(trail);
  const starSky = {
    show(a, c) {
      signs.forEach((g, i) => { const on = i === a || i === c; g.pm.color.set(on ? '#ffe9a8' : '#8b97cf'); g.pm.size = on ? 0.3 : 0.12; g.lm.color.set(on ? '#ffd98a' : '#5b6bb8'); g.lm.opacity = on ? 1 : 0.25; });
      trail.visible = a !== c;
      const p = signs[a], q = signs[c], v = arc.attributes.position, up = 0.35;
      for (let i = 0; i < N; i++) { const t = i / (N - 1); v.setXYZ(i, p.cx + (q.cx - p.cx) * t, p.cy + (q.cy - p.cy) * t + Math.sin(t * Math.PI) * up, p.z + 0.03); }
      v.needsUpdate = true;
    },
    clear() { trail.visible = false; for (const g of signs) { g.pm.color.set('#ffffff'); g.pm.size = 0.17; g.lm.color.set('#8fa4ff'); g.lm.opacity = 0.55; } },
  };

  // Two seats side by side under the sky: a moon-shaped sofa.
  const seats = [], sz = 1.25;
  b.box(2.3, 0.34, 0.75, 0, 0.17, sz, '#3a4390');
  b.box(2.2, 0.08, 0.7, 0, 0.38, sz, '#ffd98a');
  b.box(2.3, 0.55, 0.16, 0, 0.6, sz + 0.42, '#3a4390');
  for (const x of [-0.55, 0.55]) seats.push({ x, z: sz - 0.05, ry: Math.PI, stand: [x, sz - 0.95], fortune: true });
  block(0, sz + 0.1, 2.4, 1);
  // The host's round table with a glowing star globe, left before the wall.
  const tx = -2.9, tz = -1.9;
  b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 28), GOLD, tx, 0.525, tz);
  b.add(new THREE.CylinderGeometry(0.6, 0.7, 0.5, 28), '#2b3370', tx, 0.25, tz);
  b.add(new THREE.SphereGeometry(0.13, 20, 14), '#ffeec2', tx + 0.42, 0.68, tz, { basic: true });
  block(tx, tz, 1.4, 1.4);
  // A brass telescope, a crescent lamp, cushions to sit on by the wall.
  const px = 3.7, pz = -2.4;
  for (const a of [0, 2.1, 4.2]) b.box(0.05, 1.25, 0.05, px + Math.sin(a) * 0.24, 0.6, pz + Math.cos(a) * 0.24, '#6b4a2f', { rx: Math.cos(a) * -0.35, rz: Math.sin(a) * 0.35 });
  b.add(new THREE.CylinderGeometry(0.11, 0.08, 1.3, 16), GOLD, px, 1.42, pz, { rx: -0.9 });
  b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 16), '#8a6a2f', px, 1.82, pz - 0.51, { rx: -0.9 });
  block(px, pz, 0.9, 0.9);
  const moon = new THREE.Shape(); moon.absarc(0, 0, 0.55, 0.9, Math.PI * 2 - 0.9, false); moon.quadraticCurveTo(-0.28, 0, Math.cos(0.9) * 0.55, Math.sin(0.9) * 0.55);
  b.add(new THREE.ExtrudeGeometry(moon, { depth: 0.12, bevelEnabled: false, curveSegments: 20 }), '#ffe6a3', w / 2 - 0.12, 3.1, 1.6, { basic: true, ry: -Math.PI / 2 });
  for (const [z, c] of [[1.2, '#8f7bff'], [2.1, '#ff9fc4'], [3.0, '#7fd4ff']]) { b.add(new THREE.CylinderGeometry(0.34, 0.36, 0.36, 20), c, w / 2 - 0.75, 0.18, z); seats.push({ x: w / 2 - 0.75, z, ry: -Math.PI / 2, stand: [w / 2 - 1.6, z] }); block(w / 2 - 0.75, z, 0.6, 0.6); }
  b.add(new THREE.PlaneGeometry(2, 2.4), '#2b3370', EXIT.x, 1.2, d / 2 - 0.03, { ry: Math.PI });
  plane(canvasTex(1024, 160, (g) => {
    g.fillStyle = '#141a3c'; g.fillRect(0, 0, 1024, 160); g.fillStyle = '#ffd98a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 76px system-ui, sans-serif'; g.fillText('★ STAR MATCH ★', 512, 58, 980); g.font = '700 42px system-ui, sans-serif'; g.fillStyle = '#dfe4ff'; g.fillText('별자리 궁합소', 512, 128, 980);
  }), 2.5, 0.39, 0, 4.79, -d / 2 + 0.06);
  done();
  const visitors = [{ x: 1.5, z: -3.1, ry: Math.PI }, { x: 2.15, z: -3.0, ry: Math.PI + 0.35 }]; // two looking up at the signs
  for (const v of visitors) block(v.x, v.z, 0.5, 0.5);
  return { scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats, clerk: { x: tx, z: tz - 0.95, ry: 0 }, stations: { visitors }, starSky };
}

export function buildSajuRoom(store, ROOM, EXIT) {
  const { w, d, h } = ROOM, { scene, colliders, b, block, plane, walls, done } = shell(ROOM);
  scene.background = new THREE.Color('#dfe5d4');
  scene.add(new THREE.HemisphereLight(0xfffaec, 0xa8b59a, 1.5), new THREE.AmbientLight(0xfff2dc, 0.5));
  const lamp = new THREE.PointLight(0xffd59a, 12, 13);
  lamp.position.set(0, h - 0.8, -0.4);
  scene.add(lamp);
  const WOOD = '#7a4f33', DARK = '#4a2f20', GREEN = '#4f7d70', GOLD = '#d9b45a';
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#b98a5c');
  for (let x = -w / 2 + 0.5; x < w / 2; x += 0.5) b.box(0.012, 0.003, d, x, 0.002, 0, '#a0744a'); // boards
  walls(GREEN, WOOD);
  b.box(w, 0.22, 0.16, 0, h - 0.11, -d / 2 + 0.08, DARK);

  // The almanac (만세력) on the wall: the twelve animals' letters round the ten stems.
  plane(canvasTex(768, 768, (g) => {
    g.clearRect(0, 0, 768, 768); g.translate(384, 384);
    const disc = (r, c) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = c; g.fill(); };
    disc(380, DARK); disc(362, '#f3e7cb'); disc(236, GOLD); disc(228, '#faf3e0'); disc(110, GOLD); disc(102, '#27433f');
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const ring = (str, r, size, tint) => [...str].forEach((ch, i) => { const a = (i / str.length) * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -r); g.font = `700 ${size}px "Noto Serif KR", "Nanum Myeongjo", serif`; g.fillStyle = tint(i); g.fillText(ch, 0, 0); g.restore(); });
    ring(BRANCHES, 298, 92, (i) => FIVE[branchElement(i)]); ring(STEMS, 168, 62, (i) => FIVE[stemElement(i)]);
    g.fillStyle = '#f3dfae'; g.font = '700 84px "Noto Serif KR", "Nanum Myeongjo", serif'; g.fillText('命', 0, 4);
  }), 2.1, 2.1, 0, 2.15, -d / 2 + 0.04).material.transparent = true;

  // Four pillars, a pair on each side of the master; each with two lanterns.
  // As they are written, from the right: year, month, day, hour.
  const pz = -d / 2 + 0.75, faces = [];
  [3.55, 2.05, -2.05, -3.55].forEach((x) => {
    b.box(0.5, 0.16, 0.5, x, 0.08, pz, '#9a9a90');
    b.add(new THREE.CylinderGeometry(0.17, 0.19, h - 0.36, 18), WOOD, x, (h - 0.36) / 2 + 0.16, pz);
    b.box(0.56, 0.2, 0.56, x, h - 0.28, pz, GREEN);
    faces.push([2.45, 1.5].map((y) => {
      b.box(0.72, 0.8, 0.1, x, y, pz + 0.26, DARK);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.7), new THREE.MeshBasicMaterial({ map: blank() }));
      m.position.set(x, y, pz + 0.325); scene.add(m);
      return m;
    }));
    block(x, pz, 0.6, 0.6);
  });
  const paint = (m, ch, e) => { m.material.map?.dispose(); m.material.map = ch ? letter(ch, FIVE[e]) : blank(); m.material.needsUpdate = true; };
  const sajuPillars = {
    show(list) { list.forEach((c, i) => { paint(faces[i][0], c == null ? '' : STEMS[stemOf(c)], stemElement(stemOf(c || 0))); paint(faces[i][1], c == null ? '' : BRANCHES[branchOf(c)], branchElement(branchOf(c || 0))); }); },
    clear() { this.show([null, null, null, null]); },
  };

  // The master's round table: a tea set and the almanac book. Two seats before it.
  const tz = -1.75;
  b.add(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 32), WOOD, 0, 0.5, tz);
  b.add(new THREE.CylinderGeometry(0.3, 0.45, 0.48, 20), DARK, 0, 0.24, tz);
  b.box(0.5, 0.04, 0.34, -0.1, 0.55, tz + 0.2, '#27433f'); b.box(0.46, 0.02, 0.3, -0.1, 0.575, tz + 0.2, '#f7f0dc');
  b.add(new THREE.SphereGeometry(0.1, 16, 12), '#8fb3a0', 0.48, 0.61, tz + 0.05); b.add(new THREE.CylinderGeometry(0.02, 0.03, 0.12, 8), '#8fb3a0', 0.58, 0.63, tz + 0.05, { rz: -0.9 });
  for (const [x, z] of [[-0.5, 0.35], [0.4, 0.42]]) b.add(new THREE.CylinderGeometry(0.05, 0.035, 0.06, 12), '#f7f4ec', x, 0.56, tz + z);
  block(0, tz, 1.7, 1.5);
  const seats = [];
  for (const [s, c] of [[-1, '#c2402f'], [1, '#2b4a86']]) {
    const x = s * 0.6, z = tz + 1.35;
    b.add(new THREE.CylinderGeometry(0.28, 0.25, 0.32, 20), WOOD, x, 0.16, z); b.add(new THREE.CylinderGeometry(0.29, 0.29, 0.07, 20), c, x, 0.355, z);
    seats.push({ x, z, ry: Math.PI, stand: [x, z + 0.85], fortune: true });
  }
  // Silk in the five colours, hung down the side walls by the door.
  for (const sd of [-1, 1]) FIVE.forEach((c, i) => {
    b.box(0.03, 1.7 + (i % 2) * 0.3, 0.2, sd * (w / 2 - 0.06), h - 1.05 - (i % 2) * 0.15, 2.5 + i * 0.32, c);
    if (!i) b.box(0.05, 0.05, 1.7, sd * (w / 2 - 0.07), h - 0.2, 3.14, DARK);
  });
  // Right: the tea shelf. Left: a window bench where two people wait with tea.
  const sx = w / 2 - 0.3;
  b.box(0.5, 0.9, 2.6, sx, 0.45, 0.2, WOOD); b.box(0.56, 0.05, 2.7, sx, 0.92, 0.2, DARK);
  for (const y of [1.5, 2.1]) b.box(0.36, 0.05, 2.6, sx + 0.06, y, 0.2, DARK);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const y = [0.945, 1.525, 2.125][r], z = -0.85 + i * 0.42, c = ['#8fb3a0', '#f7f4ec', '#a5673f', '#d9b45a'][(i + r) % 4]; if ((i + r) % 2) b.add(new THREE.SphereGeometry(0.11, 14, 10), c, sx, y + 0.11, z); else b.add(new THREE.CylinderGeometry(0.1, 0.09, 0.26, 14), c, sx, y + 0.13, z); }
  block(sx, 0.2, 0.7, 2.8);
  const bx = -w / 2 + 0.45;
  b.box(0.55, 0.36, 3, bx, 0.18, 0.4, WOOD); b.box(0.55, 0.06, 2.9, bx, 0.39, 0.4, '#dcd3b4');
  block(bx, 0.4, 0.65, 3.1);
  plane(canvasTex(512, 320, (g) => { // a paper window, light behind it
    g.fillStyle = '#fff4d6'; g.fillRect(0, 0, 512, 320); g.fillStyle = WOOD;
    for (let x = 0; x <= 504; x += 63) g.fillRect(x, 0, 8, 320);
    for (const y of [0, 100, 212, 312]) g.fillRect(0, y, 512, 8);
  }), 2.6, 1.5, -w / 2 + 0.03, 1.8, 0.4, Math.PI / 2);
  const patrons = [{ x: bx, z: -0.4, ry: Math.PI / 2, sit: true }, { x: bx, z: 0.5, ry: Math.PI / 2, sit: true, look: { model: 'hanbok-mint', skirt: 'chima-pink', tee: null } }];
  seats.push({ x: bx, z: 1.4, ry: Math.PI / 2, stand: [bx + 0.9, 1.4] });
  b.add(new THREE.PlaneGeometry(2, 2.4), '#e9dcc0', EXIT.x, 1.2, d / 2 - 0.03, { ry: Math.PI });
  done();
  return { scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats, clerk: { x: 0, z: tz - 1.1, ry: 0 }, stations: { patrons }, sajuPillars };
}
const FIVE = ['#2f8a55', '#d2402f', '#c7922a', '#7d8794', '#2b4a86']; // wood, fire, earth, metal, water
const blank = () => canvasTex(16, 16, (g) => { g.fillStyle = '#e6dcc2'; g.fillRect(0, 0, 16, 16); });
const letter = (ch, color) => canvasTex(248, 280, (g) => {
  g.fillStyle = '#fffbe9'; g.fillRect(0, 0, 248, 280); g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(9, 9, 230, 262);
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 190px "Noto Serif KR", "Nanum Myeongjo", serif'; g.fillText(ch, 124, 146);
});
