// Draft pieces shown to Yozi before any goes in the game (2027-01-01).
import * as THREE from 'three';
import { FURNITURE } from '../../src/core/furniture.js';
const CREAM = '#f3ece0', OAK = '#c89a63', WALNUT = '#7a5136', IRON = '#2b2a2d', STEEL = '#b9bec4', RED = '#d8432f', NAVY = '#2f4a72';
const D2 = (c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
function pad(w, h, d, r = 0.06) {
  const b = Math.min(0.03, h / 3), x = w / 2 - b, z = d / 2 - b, s = new THREE.Shape(); r = Math.min(r, x, z);
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 }).translate(0, 0, -(h - 2 * b) / 2).rotateX(Math.PI / 2);
}
const pipe = (pts, r, seg = 32, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed), seg, r, 8, closed);
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r) => new THREE.SphereGeometry(r, 16, 12);
function pic(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const text = (c, s, x, y, px, col) => { c.fillStyle = col; c.font = `900 ${px}px "KR",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); };
const glow = (c) => new THREE.MeshBasicMaterial({ color: c });

const P = {
  'd-kiln': [[2, 1.9], 2, [-0.3, 0.3].map((x) => ({ x, z: 0.12, ry: 0, y: 0.09, mat: true, cushion: true, stand: [x, 1.5] })), (g, part, box) => {
    const R = 0.95, H = 1.78, hw = 0.72, ah = 1.38, n = 96, m = 20;
    part(cyl(R + 0.05, R + 0.09, 0.09, 40), '#a9805a', 0, 0.045, 0);
    const shell = (k, col) => {
      const pos = [], idx = [];
      for (let i = 0; i <= n; i++) { const u = -Math.PI + (i / n) * 2 * Math.PI, x = Math.abs(Math.sin(u)) * R, o = Math.cos(u) > 0 && x < hw ? ah * (1 - (x / hw) ** 2.6) ** 0.5 : 0, v0 = Math.asin(Math.min(1, o / H));
        for (let j = 0; j <= m; j++) { const v = v0 + (j / m) * (Math.PI / 2 - v0), r = R * k * Math.cos(v) ** 0.62; pos.push(Math.sin(u) * r, 0.06 + Math.sin(v) * H * k, Math.cos(u) * r); } }
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); part(q, D2(col));
    };
    shell(1, '#c98a52'); shell(0.93, '#b06f3d');
    for (let i = -7; i <= 7; i++) { // the stones round the doorway
      const t = (i / 7) * Math.PI / 2, x = Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.77 * hw, y = 0.1 + ah * Math.abs(Math.cos(t)) ** 1, v = Math.asin(Math.min(1, (y - 0.1) / H)), r = R * Math.cos(v) ** 0.62, z = Math.sqrt(Math.max(0, r * r - x * x));
      const s = part(pad(0.17, 0.13, 0.17, 0.04), ['#8d8076', '#a3968a', '#7d7168'][(i + 9) % 3], x * 1.04, y + 0.01, z - 0.04); s.rotation.set(-0.3, x * 0.7, -t * 0.9);
    }
    for (let i = 0; i < 26; i++) { const u = 0.95 + (i * 2.399) % 4.4, v = 0.12 + ((i * 0.377) % 1) * 0.95, r = R * Math.cos(v) ** 0.62; const s = part(pad(0.17, 0.05, 0.11, 0.05).rotateX(Math.PI / 2), i % 2 ? '#dba36a' : '#b3743f', Math.sin(u) * r, 0.06 + Math.sin(v) * H, Math.cos(u) * r); s.rotation.y = u; }
    part(pad(1.35, 0.05, 0.95, 0.1), '#e3cf9c', 0, 0.115, 0.15);
    for (let i = 0; i < 15; i++) part(ball(0.085), i % 3 ? '#6b4a3c' : glow('#ff8a2e'), -0.5 + (i % 8) * 0.143, 0.16 + (i > 7 ? 0.11 : 0), -0.53 + (i % 2) * 0.08);
    part(pad(0.42, 0.03, 0.26, 0.03), WALNUT, 0.66, 0.11, 1.0); // (the tray)
    for (const [x, z] of [[0.54, 0.96], [0.6, 1.05], [0.63, 0.95]]) part(ball(0.045).scale(0.9, 1.15, 0.9), '#a5683d', x, 0.17, z);
    part(cyl(0.06, 0.045, 0.09), '#d9b25a', 0.78, 0.17, 1.0); part(cyl(0.052, 0.052, 0.01), '#f4e6bd', 0.78, 0.213, 1.0);
  }],
  'd-ramen': [[1.8, 1.3], 2, [-0.45, 0.45].map((x) => ({ x, z: 0.44, ry: Math.PI, stand: [x, 1.15] })), (g, part, box) => {
    box(1.76, 1.95, 0.05, 0, 0.975, -0.6, '#2f6fb0');
    for (const s of [-1, 1]) box(0.05, 1.95, 0.3, s * 0.88, 0.975, -0.47, '#f4f1ea');
    part(new THREE.PlaneGeometry(1.7, 0.34), new THREE.MeshBasicMaterial({ map: pic(1024, 205, (c) => { c.fillStyle = '#ffd23f'; c.fillRect(0, 0, 1024, 205); text(c, '모두 한강라면', 512, 108, 128, '#c9321f'); }) }), 0, 1.78, -0.315); box(1.72, 0.36, 0.25, 0, 1.78, -0.445, '#c9321f');
    const packs = [['#d8321f', '매운맛'], ['#f08a1d', '순한맛'], ['#23242a', '짜장'], ['#2f8f5a', '해물'], ['#f2c12e', '치즈'], ['#8a3fa0', '김치']].map(([a, n]) => new THREE.MeshLambertMaterial({ map: pic(128, 160, (c) => { c.fillStyle = a; c.fillRect(0, 0, 128, 160); c.fillStyle = '#fff3d8'; c.beginPath(); c.ellipse(64, 112, 46, 30, 0, 0, 7); c.fill(); c.strokeStyle = '#e8a13a'; c.lineWidth = 6; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(64, 112, 7 + i * 7, 0, 5); c.stroke(); } text(c, n, 64, 44, 34, '#fff'); }) }));
    for (const [j, y] of [1.07, 1.36].entries()) { box(1.7, 0.03, 0.26, 0, y - 0.015, -0.45, '#f4f1ea'); for (let i = 0; i < 9; i++) for (const z of [-0.4, -0.5]) { const o = part(new THREE.BoxGeometry(0.15, 0.2, 0.04), packs[(i + j * 2) % 6], -0.72 + i * 0.18, y + 0.105, z); o.rotation.x = -0.12; } }
    box(1.7, 0.045, 0.66, 0, 0.7, -0.24, '#f4f1ea'); box(1.64, 0.67, 0.5, 0, 0.34, -0.3, '#2f6fb0'); box(1.645, 0.06, 0.505, 0, 0.56, -0.3, '#ffd23f');
    for (const x of [-0.45, 0.45]) { // the cookers
      box(0.5, 0.07, 0.4, x, 0.757, -0.18, STEEL); part(cyl(0.16, 0.16, 0.012, 28), IRON, x, 0.797, -0.14);
      box(0.5, 0.2, 0.06, x, 0.885, -0.4, '#8f969d'); part(new THREE.PlaneGeometry(0.3, 0.12), new THREE.MeshBasicMaterial({ map: pic(200, 80, (c) => { c.fillStyle = '#16211c'; c.fillRect(0, 0, 200, 80); text(c, '03:20', 100, 43, 60, '#ff5a3a'); }) }), x, 0.9, -0.365);
      part(pipe([[x + 0.2, 0.97, -0.4], [x + 0.2, 1.02, -0.36], [x + 0.12, 1.02, -0.24], [x + 0.1, 0.97, -0.22]], 0.014), STEEL);
      part(new THREE.CylinderGeometry(0.17, 0.13, 0.09, 24, 1, true), D2('#dfe3e6'), x, 0.85, -0.14); part(new THREE.TorusGeometry(0.172, 0.012, 6, 28).rotateX(Math.PI / 2), '#eef0f2', x, 0.895, -0.14); part(cyl(0.16, 0.15, 0.012, 24), '#d2542a', x, 0.872, -0.14);
      for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.04 + (i % 3) * 0.03; part(new THREE.TorusGeometry(0.045, 0.009, 5, 14).rotateX(Math.PI / 2 + 0.25 * Math.sin(i)), '#f4cf6a', x + Math.cos(a) * r, 0.885, -0.14 + Math.sin(a) * r); }
      part(ball(0.045).scale(1, 0.45, 1), '#fff8ea', x + 0.03, 0.9, -0.1); part(ball(0.022), '#f7a21b', x + 0.03, 0.915, -0.1);
      for (let i = 0; i < 5; i++) part(new THREE.TorusGeometry(0.011, 0.005, 5, 8).rotateX(Math.PI / 2), '#4f9a47', x - 0.09 + (i % 3) * 0.03, 0.9, -0.18 + i * 0.022);
      for (const k of [0, 0.022]) { const s = part(cyl(0.006, 0.004, 0.24, 6), '#d9b487', x + 0.26 + k, 0.735, -0.02); s.rotation.x = Math.PI / 2; }
      part(cyl(0.17, 0.17, 0.05), '#f2b632', x, 0.355, 0.44); part(cyl(0.13, 0.16, 0.33), '#e0a21f', x, 0.165, 0.44);
    }
    for (let i = 0; i < 2; i++) { part(cyl(0.035, 0.035, 0.13, 14), i ? '#f2912a' : '#3f9a5c', -0.05 + i * 0.1, 0.79, -0.32); }
  }],
  'd-massage': [[0.95, 1.5], true, [{ x: 0, z: 0.05, recline: true, stand: [0, 1.25] }], (g, part) => {
    const W = '#ece7de', K = '#3a3540', TAN = '#b9794a';
    part(pad(0.62, 0.1, 0.95, 0.15), K, 0, 0.06, -0.08);
    for (const s of [-1, 1]) { // the big side shells
      const sh = new THREE.Shape(); sh.moveTo(-0.45, 0.06); sh.bezierCurveTo(-0.68, 0.45, -0.72, 1.0, -0.6, 1.28); sh.bezierCurveTo(-0.5, 1.4, -0.32, 1.32, -0.27, 1.12); sh.bezierCurveTo(-0.2, 0.75, -0.02, 0.66, 0.2, 0.64); sh.bezierCurveTo(0.42, 0.6, 0.45, 0.2, 0.3, 0.06);
      const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 14 }).translate(0, 0, -0.025).rotateY(-Math.PI / 2);
      part(ge, W, s * 0.405, 0, 0);
      part(pipe([[s * 0.48, 0.2, 0.28], [s * 0.487, 0.52, 0.2], [s * 0.487, 0.62, -0.15], [s * 0.487, 1.0, -0.42], [s * 0.48, 1.2, -0.47]], 0.012), glow('#5ad0ff'));
      part(pad(0.1, 0.1, 0.5, 0.05), K, s * 0.345, 0.5, 0.0);
    }
    part(pad(0.58, 0.16, 0.56, 0.1), TAN, 0, 0.302, -0.08);
    const b = new THREE.Group(); b.position.set(0, 0.36, -0.25); b.rotation.x = -0.36; g.add(b); const put = (q, c, x, y, z) => { const o = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ color: c })); o.position.set(x, y, z); b.add(o); };
    put(pad(0.64, 0.14, 1.02, 0.14).rotateX(Math.PI / 2), K, 0, 0.44, -0.06); for (let i = 0; i < 3; i++) put(pad(0.54, 0.13, 0.25, 0.08).rotateX(Math.PI / 2), TAN, 0, 0.12 + i * 0.25, 0.03); put(pad(0.44, 0.14, 0.2, 0.09).rotateX(Math.PI / 2), W, 0, 0.84, 0.05);
    for (const s of [-1, 1]) put(new THREE.TorusGeometry(0.07, 0.02, 8, 20), K, s * 0.25, 0.84, 0.1);
    // calf and foot wells
    part(pad(0.58, 0.1, 0.5, 0.08), K, 0, 0.25, 0.43); for (const x of [-0.27, 0, 0.27]) part(pad(x ? 0.07 : 0.05, 0.2, 0.5, 0.04), x ? W : TAN, x, 0.33, 0.43); part(pad(0.6, 0.3, 0.08, 0.04), W, 0, 0.3, 0.71); for (const x of [-0.135, 0.135]) part(pad(0.19, 0.06, 0.44, 0.05), TAN, x, 0.305, 0.44);
    part(pad(0.13, 0.02, 0.2, 0.02), IRON, 0.35, 0.57, 0.08).rotation.x = 0.3; part(new THREE.PlaneGeometry(0.1, 0.15).rotateX(-Math.PI / 2 + 0.3), glow('#7fe0ff'), 0.35, 0.584, 0.083);
  }],
  'd-piano': [[1.5, 1.15], true, [{ x: 0, z: 0.28, ry: Math.PI, stand: [0.75, 0.6] }], (g, part, box) => {
    const B = '#8a4f2c', B2 = '#6d3c20';
    for (const s of [-1, 1]) { box(0.07, 1.16, 0.42, s * 0.71, 0.58, -0.36, B2); box(0.07, 0.14, 0.3, s * 0.71, 0.66, -0.02, B2); part(cyl(0.035, 0.025, 0.56, 12), B2, s * 0.71, 0.3, 0.07); }
    box(1.36, 1.1, 0.34, 0, 0.56, -0.38, B); part(pad(1.56, 0.05, 0.5, 0.03), B2, 0, 1.185, -0.36);
    box(1.36, 0.06, 0.34, 0, 0.6, -0.05, B2);
    box(1.34, 0.03, 0.02, 0, 0.665, -0.18, RED);
    part(pad(0.62, 0.34, 0.02, 0.02), B2, 0, 0.9, -0.2);
    for (let i = 0; i < 28; i++) box(0.0455, 0.03, 0.2, -0.642 + i * 0.0475, 0.647, -0.02, '#fbf8f0');
    for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) box(0.026, 0.03, 0.12, -0.618 + i * 0.0475, 0.672, -0.06, '#1d1b20');
    part(new THREE.PlaneGeometry(0.5, 0.33), new THREE.MeshLambertMaterial({ map: pic(300, 198, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 300, 198); c.strokeStyle = '#555'; for (const y of [30, 90, 150]) for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(14, y + i * 7); c.lineTo(142, y + i * 7); c.moveTo(158, y + i * 7); c.lineTo(286, y + i * 7); c.stroke(); } c.fillStyle = '#222'; for (let i = 0; i < 30; i++) { const x = (i % 10) * 27 + 24 + (i % 10 > 4 ? 6 : 0), y = 30 + Math.floor(i / 10) * 60 + ((i * 5) % 7) * 4; c.beginPath(); c.ellipse(x, y, 5, 4, -0.3, 0, 7); c.fill(); c.fillRect(x + 4, y - 20, 1.6, 20); } c.fillStyle = '#ddd2bd'; c.fillRect(149, 0, 2, 198); }) }), 0, 0.93, -0.165).rotation.x = -0.1;
    box(0.55, 0.02, 0.06, 0, 0.765, -0.175, B2);
    for (const x of [-0.08, 0, 0.08]) part(pad(0.045, 0.02, 0.14, 0.02), '#d9ad4a', x, 0.07, -0.14);
    for (const x of [-0.55, 0.55]) { part(cyl(0.07, 0.08, 0.02), '#d9ad4a', x, 1.22, -0.36); part(cyl(0.028, 0.028, 0.14), CREAM, x, 1.3, -0.36); part(ball(0.022).scale(1, 1.7, 1), glow('#ffcf55'), x, 1.4, -0.36); }
    part(pad(0.3, 0.05, 0.18, 0.02), NAVY, 0.1, 1.235, -0.36); part(pad(0.27, 0.04, 0.17, 0.02), '#e0a93f', 0.11, 1.28, -0.36);
    part(pad(0.72, 0.09, 0.34, 0.06), '#b23a32', 0, 0.335, 0.3); part(pad(0.7, 0.04, 0.32, 0.03), B2, 0, 0.275, 0.3); for (const x of [-0.3, 0.3]) for (const z of [0.18, 0.42]) part(cyl(0.025, 0.018, 0.26, 10), B2, x, 0.13, z);
  }],
  'd-tramp': [[1.8, 1.8], false, null, (g, part) => {
    const R = 0.86;
    part(new THREE.TorusGeometry(R, 0.035, 10, 48).rotateX(Math.PI / 2), STEEL, 0, 0.34, 0);
    const ring = new THREE.RingGeometry(0.66, R + 0.03, 48, 1, 0, Math.PI * 2).rotateX(-Math.PI / 2); part(ring, D2('#2aa7c9'), 0, 0.388, 0); part(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.08, 48, 1, true), D2('#2391b0'), 0, 0.35, 0);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; part(new THREE.RingGeometry(0.665, R + 0.032, 10, 1, a, 0.52).rotateX(-Math.PI / 2), D2('#ffcb3d'), 0, 0.392, 0); part(cyl(0.028, 0.028, 0.34, 10), STEEL, Math.cos(a + 0.26) * R, 0.17, Math.sin(a + 0.26) * R); part(cyl(0.045, 0.05, 0.03, 12), IRON, Math.cos(a + 0.26) * R, 0.015, Math.sin(a + 0.26) * R); }
    part(new THREE.CircleGeometry(0.67, 40).rotateX(-Math.PI / 2), '#2c2f3a', 0, 0.375, 0);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.15 : 0.34; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } part(new THREE.ShapeGeometry(st).rotateX(-Math.PI / 2), '#ff6f61', 0, 0.381, 0);
    part(pipe([[-0.5, 0.3, -0.72], [-0.46, 0.8, -0.78], [-0.38, 1.1, -0.8], [0, 1.15, -0.82], [0.38, 1.1, -0.8], [0.46, 0.8, -0.78], [0.5, 0.3, -0.72]], 0.028, 60), STEEL); part(pipe([[-0.27, 1.143, -0.814], [0, 1.15, -0.82], [0.27, 1.143, -0.814]], 0.042), '#ff6f61');
  }],
  'd-bath': [[1.7, 1.1], true, [{ x: -0.3, z: 0, ry: Math.PI / 2, y: 0.16, mat: true, cushion: true, stand: [0, 1.0] }], (g, part, box) => {
    const A = 0.75, B = 0.48, n = 34, H = 0.62, E = (a, k = 1) => [Math.cos(a) * A * k, Math.sin(a) * B * k];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, [x, z] = E(a), t = Math.atan2(Math.cos(a) * A, -Math.sin(a) * B), s = part(new THREE.BoxGeometry(0.128, H, 0.05), ['#dcb07a', '#d3a46c', '#e3ba86'][i % 3], x, H / 2 + 0.02, z); s.rotation.y = Math.atan2(Math.cos(a) / A, Math.sin(a) / B); }
    for (const y of [0.14, 0.5]) part(pipe(Array.from({ length: 40 }, (_, i) => { const [x, z] = E((i / 40) * Math.PI * 2); const k = 1.04; return [x * k, y, z * (k + 0.022)]; }), 0.014, 90, true), '#b98b3e');
    part(pipe(Array.from({ length: 40 }, (_, i) => { const [x, z] = E((i / 40) * Math.PI * 2); return [x, H + 0.03, z]; }), 0.034, 90, true), '#c8955c');
    part(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(A * 0.97, 1, B * 0.97), '#a87a48', 0, 0.05, 0);
    part(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2).scale(A * 0.975, 1, B * 0.965), new THREE.MeshLambertMaterial({ color: '#8fd6d6', transparent: true, opacity: 0.72 }), 0, 0.5, 0);
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.3 + ((i * 7) % 5) * 0.12; part(ball(0.05 + (i % 3) * 0.018).scale(1, 0.55, 1), '#fbfdfd', Math.cos(a) * A * r, 0.505, Math.sin(a) * B * r * 1.02); }
    part(ball(0.07).scale(1.15, 0.8, 1), '#ffd02e', 0.42, 0.54, 0.16); part(ball(0.047), '#ffd02e', 0.47, 0.62, 0.17); part(new THREE.ConeGeometry(0.02, 0.05, 8).rotateZ(-Math.PI / 2), '#f2782a', 0.53, 0.615, 0.17); for (const z of [0.145, 0.205]) part(ball(0.008), IRON, 0.505, 0.635, z);
    for (let i = 0; i < 6; i++) { const s = part(ball(0.09 + (i % 3) * 0.035), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.16, depthWrite: false }), 0.12 + (i % 3) * 0.2, 0.75 + i * 0.12, -0.15 + (i % 2) * 0.2); s.renderOrder = 2; }
    box(0.9, 0.16, 0.24, -0.1, 0.08, 0.68, '#c8955c'); // the step
    part(cyl(0.11, 0.09, 0.13, 20), '#dcb07a', 0.2, 0.235, 0.68); part(pad(0.26, 0.05, 0.18, 0.03), '#fbf7ee', -0.32, 0.187, 0.68); part(pad(0.25, 0.05, 0.17, 0.03), '#9cc5bd', -0.32, 0.238, 0.68);
  }],
  'd-foos': [[1.5, 1.3], false, null, (g, part, box) => {
    const L = 1.3, W = 0.72, T = 0.72;
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = box(0.1, 0.56, 0.1, x * 0.55, 0.28, z * 0.28, WALNUT); l.rotation.z = x * 0.1; }
    box(L, 0.16, W, 0, 0.6 - 0.05, 0, '#8a3324');
    box(L - 0.08, 0.01, W - 0.08, 0, 0.636, 0, '#3f9a4f');
    for (const s of [-1, 1]) { box(L, 0.15, 0.05, 0, 0.7, s * (W / 2 - 0.02), OAK); box(0.05, 0.15, W - 0.01, s * (L / 2 - 0.022), 0.7, 0, OAK); box(0.01, 0.07, 0.2, s * (L / 2 - 0.05), 0.67, 0, IRON); box(0.01, 0.004, W - 0.1, s * 0.0, 0.643, 0, '#eaf5e6'); }
    part(new THREE.TorusGeometry(0.1, 0.006, 5, 30).rotateX(Math.PI / 2).scale(1, 0.5, 1), '#eaf5e6', 0, 0.643, 0);
    const rods = [[-0.52, 1, 0], [-0.37, 2, 0], [-0.22, 3, 1], [-0.075, 4, 0], [0.075, 4, 1], [0.22, 3, 0], [0.37, 2, 1], [0.52, 1, 1]];
    for (const [x, n, t] of rods) { const s = t ? -1 : 1, c = t ? '#2f65c3' : '#e0392b', off = ((x * 77) % 5) * 0.015;
      const r = part(cyl(0.011, 0.011, W + 0.36, 8).rotateX(Math.PI / 2), STEEL, x, 0.765, off); part(cyl(0.024, 0.024, 0.12, 12).rotateX(Math.PI / 2), IRON, x, 0.765, off + s * (W / 2 + 0.22));
      for (let i = 0; i < n; i++) { const z = (i - (n - 1) / 2) * 0.155 + off; part(pad(0.032, 0.085, 0.05, 0.012), c, x, 0.745, z); part(ball(0.022), '#f0c79c', x, 0.805, z); part(pad(0.045, 0.025, 0.045, 0.01), IRON, x + (t ? -0.008 : 0.008), 0.69, z); } }
    part(ball(0.02), '#fff', 0.02, 0.662, 0.07);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) part(cyl(0.018, 0.018, 0.03, 10).rotateZ(Math.PI / 2), i < 3 ? (s > 0 ? '#2f65c3' : '#e0392b') : CREAM, s * 0.66, 0.8, -0.08 + i * 0.04);
  }],
  'd-karaoke': [[1.9, 1.5], false, null, (g, part, box) => {
    part(pad(1.86, 0.1, 1.44, 0.14), '#37245e', 0, 0.05, 0); part(pad(1.9, 0.03, 1.48, 0.15), glow('#ff5fb0'), 0, 0.045, 0);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) part(new THREE.PlaneGeometry(0.27, 0.27).rotateX(-Math.PI / 2), glow(['#ff6fb5', '#6fd3ff', '#ffe066', '#a07bff'][(i * 3 + j * 2) % 4]), -0.6 + i * 0.3, 0.103, 0.0 + j * 0.24 - 0.05);
    box(0.95, 1.2, 0.3, 0, 0.7, -0.5, '#2a2140'); part(new THREE.PlaneGeometry(0.86, 0.56), new THREE.MeshBasicMaterial({ map: pic(688, 448, (c) => { const q = c.createLinearGradient(0, 0, 0, 448); q.addColorStop(0, '#2b1a6b'); q.addColorStop(0.6, '#d24a9a'); q.addColorStop(1, '#ffb36b'); c.fillStyle = q; c.fillRect(0, 0, 688, 448); c.fillStyle = '#231548'; for (let i = 0; i < 16; i++) { const h = 50 + ((i * 53) % 90); c.fillRect(i * 44, 300 - h, 40, h); } c.fillRect(0, 300, 688, 148); text(c, '♪ 아리랑 아리랑', 344, 346, 56, '#ffe066'); text(c, '아라리요', 344, 412, 56, '#fff'); text(c, '모두 노래방', 344, 60, 40, '#fff'); }) }), 0, 1.0, -0.345);
    box(0.86, 0.14, 0.02, 0, 0.6, -0.34, '#4a3a78'); for (let i = 0; i < 10; i++) part(cyl(0.022, 0.022, 0.02, 12).rotateX(Math.PI / 2), glow(['#ff6fb5', '#6fd3ff', '#ffe066'][i % 3]), -0.32 + i * 0.071, 0.6, -0.325);
    part(new THREE.PlaneGeometry(0.7, 0.3), D2('#1b1530'), 0, 0.34, -0.343);
    for (const s of [-1, 1]) { box(0.34, 1.0, 0.32, s * 0.68, 0.6, -0.5, '#1f1b2b'); for (const [y, r] of [[0.42, 0.13], [0.76, 0.1], [0.98, 0.05]]) { part(new THREE.TorusGeometry(r, 0.014, 8, 26), glow(s > 0 ? '#6fd3ff' : '#ff6fb5'), s * 0.68, y, -0.335); part(cyl(r * 0.92, r * 0.92, 0.01, 24).rotateX(Math.PI / 2), '#3b3550', s * 0.68, y, -0.335); part(ball(r * 0.35), '#6a6285', s * 0.68, y, -0.335); } }
    part(cyl(0.01, 0.01, 0.12, 8), IRON, 0, 1.36, -0.5); const mb = part(new THREE.IcosahedronGeometry(0.15, 2), new THREE.MeshLambertMaterial({ color: '#dfe8f5', emissive: '#7f8fc0', flatShading: true }), 0, 1.5, -0.5);
    part(cyl(0.12, 0.14, 0.025, 22), IRON, -0.22, 0.115, 0.3); part(cyl(0.013, 0.013, 0.66, 8), STEEL, -0.22, 0.44, 0.3); const mic = part(cyl(0.022, 0.016, 0.15, 12), '#d9ad4a', -0.25, 0.82, 0.3); mic.rotation.z = 0.7; part(ball(0.036), '#c9ced6', -0.31, 0.875, 0.3);
  }],
};
for (const [id, [size, seat, spots]] of Object.entries(P)) FURNITURE.push({ id, size, seat, spots: spots || undefined, name: { en: id }, build: (g) => {
  const part = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof m === 'string' ? new THREE.MeshLambertMaterial({ color: m }) : m); o.position.set(x, y, z); g.add(o); return o; };
  P[id][3](g, part, (w, h, d, x, y, z, m) => part(new THREE.BoxGeometry(w, h, d), m, x, y, z));
} });
