// January 2027 home pieces you do something with (Yozi 2027-01-03): a little
// jjimjilbang kiln, a Han River ramen corner, a massage chair, an upright
// piano, a trampoline and a foosball table. Packed like core/furniture-winter.js
// (core/piece-kit.js); names, sizes and seats are in core/furniture-list.js,
// what you do on them in game/home-fun.js.
import * as THREE from 'three';
import { glowMat as glow, pad, packed, pic, pipe } from './piece-kit.js';
import { COOKERS, drawCorner } from './ramen-corner.js';
import { MEN, RODS, manZ } from './foos.js';

const CREAM = '#f3ece0', OAK = '#c89a63', WALNUT = '#7a5136', IRON = '#2b2a2d', STEEL = '#b9bec4', RED = '#d8432f', NAVY = '#2f4a72';
const D2 = (c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n);
const ball = (r) => new THREE.SphereGeometry(r, 16, 12);

export const FUN_PIECES = {
  'f-kiln': (g, part, box) => {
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
  },
  'f-massage': (g, part) => {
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
  },
  'f-piano': (g, part, box) => {
    const B = '#8a4f2c', B2 = '#6d3c20';
    for (const s of [-1, 1]) { box(0.07, 1.16, 0.42, s * 0.71, 0.58, -0.36, B2); box(0.07, 0.14, 0.3, s * 0.71, 0.66, -0.02, B2); part(cyl(0.035, 0.025, 0.56, 12), B2, s * 0.71, 0.3, 0.07); }
    box(1.36, 1.1, 0.34, 0, 0.56, -0.38, B); part(pad(1.56, 0.05, 0.5, 0.03), B2, 0, 1.185, -0.36);
    box(1.36, 0.06, 0.34, 0, 0.6, -0.05, B2);
    box(1.34, 0.03, 0.02, 0, 0.665, -0.18, RED);
    part(pad(0.62, 0.34, 0.02, 0.02), B2, 0, 0.9, -0.2);
    for (let i = 0; i < 28; i++) box(0.0455, 0.03, 0.2, -0.642 + i * 0.0475, 0.647, -0.02, '#fbf8f0');
    for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) box(0.026, 0.03, 0.12, -0.618 + i * 0.0475, 0.672, -0.06, '#1d1b20');
    part(new THREE.PlaneGeometry(0.5, 0.33), new THREE.MeshLambertMaterial({ map: pic('piano-notes', 300, 198, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 300, 198); c.strokeStyle = '#555'; for (const y of [30, 90, 150]) for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(14, y + i * 7); c.lineTo(142, y + i * 7); c.moveTo(158, y + i * 7); c.lineTo(286, y + i * 7); c.stroke(); } c.fillStyle = '#222'; for (let i = 0; i < 30; i++) { const x = (i % 10) * 27 + 24 + (i % 10 > 4 ? 6 : 0), y = 30 + Math.floor(i / 10) * 60 + ((i * 5) % 7) * 4; c.beginPath(); c.ellipse(x, y, 5, 4, -0.3, 0, 7); c.fill(); c.fillRect(x + 4, y - 20, 1.6, 20); } c.fillStyle = '#ddd2bd'; c.fillRect(149, 0, 2, 198); }) }), 0, 0.93, -0.165).rotation.x = -0.1;
    box(0.55, 0.02, 0.06, 0, 0.765, -0.175, B2);
    for (const x of [-0.08, 0, 0.08]) part(pad(0.045, 0.02, 0.14, 0.02), '#d9ad4a', x, 0.07, -0.14);
    for (const x of [-0.55, 0.55]) { part(cyl(0.07, 0.08, 0.02), '#d9ad4a', x, 1.22, -0.36); part(cyl(0.028, 0.028, 0.14), CREAM, x, 1.3, -0.36); part(ball(0.022).scale(1, 1.7, 1), glow('#ffcf55'), x, 1.4, -0.36); }
    part(pad(0.3, 0.05, 0.18, 0.02), NAVY, 0.1, 1.235, -0.36); part(pad(0.27, 0.04, 0.17, 0.02), '#e0a93f', 0.11, 1.28, -0.36);
    part(pad(0.72, 0.09, 0.34, 0.06), '#b23a32', 0, 0.335, 0.3); part(pad(0.7, 0.04, 0.32, 0.03), B2, 0, 0.275, 0.3); for (const x of [-0.3, 0.3]) for (const z of [0.18, 0.42]) part(cyl(0.025, 0.018, 0.26, 10), B2, x, 0.13, z);
  },
  'f-trampoline': (g, part) => {
    const R = 0.86;
    part(new THREE.TorusGeometry(R, 0.035, 10, 48).rotateX(Math.PI / 2), STEEL, 0, 0.34, 0);
    const ring = new THREE.RingGeometry(0.66, R + 0.03, 48, 1, 0, Math.PI * 2).rotateX(-Math.PI / 2); part(ring, D2('#2aa7c9'), 0, 0.388, 0); part(new THREE.CylinderGeometry(R + 0.035, R + 0.035, 0.08, 48, 1, true), D2('#2391b0'), 0, 0.35, 0);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; part(new THREE.RingGeometry(0.665, R + 0.032, 10, 1, a, 0.52).rotateX(-Math.PI / 2), D2('#ffcb3d'), 0, 0.392, 0); part(cyl(0.028, 0.028, 0.34, 10), STEEL, Math.cos(a + 0.26) * R, 0.17, Math.sin(a + 0.26) * R); part(cyl(0.045, 0.05, 0.03, 12), IRON, Math.cos(a + 0.26) * R, 0.015, Math.sin(a + 0.26) * R); }
    // The mat gives under you (game/home-fun.js scales it down): kept apart.
    const cloth = new THREE.Group(); cloth.name = 'mat'; cloth.position.y = 0.34; g.add(cloth);
    const on = (ge, c, y) => { const o = new THREE.Mesh(ge.rotateX(-Math.PI / 2), D2(c)); o.position.y = y; cloth.add(o); };
    on(new THREE.CircleGeometry(0.67, 40), '#2c2f3a', 0.035);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? 0.15 : 0.34; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } on(new THREE.ShapeGeometry(st), '#ff6f61', 0.041);
    part(pipe([[-0.5, 0.3, -0.72], [-0.46, 0.8, -0.78], [-0.38, 1.1, -0.8], [0, 1.15, -0.82], [0.38, 1.1, -0.8], [0.46, 0.8, -0.78], [0.5, 0.3, -0.72]], 0.028, 60), STEEL); part(pipe([[-0.27, 1.143, -0.814], [0, 1.15, -0.82], [0.27, 1.143, -0.814]], 0.042), '#ff6f61');
  },
  'f-foosball': (g, part, box) => {
    const L = 1.3, W = 0.72;
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const l = box(0.1, 0.56, 0.1, x * 0.55, 0.28, z * 0.28, WALNUT); l.rotation.z = x * 0.1; }
    box(L, 0.16, W, 0, 0.6 - 0.05, 0, '#8a3324');
    box(L - 0.08, 0.01, W - 0.08, 0, 0.636, 0, '#3f9a4f');
    for (const s of [-1, 1]) { box(L, 0.15, 0.05, 0, 0.7, s * (W / 2 - 0.02), OAK); box(0.05, 0.15, W - 0.01, s * (L / 2 - 0.022), 0.7, 0, OAK); box(0.01, 0.07, 0.2, s * (L / 2 - 0.05), 0.67, 0, IRON); box(0.01, 0.004, W - 0.1, s * 0.0, 0.643, 0, '#eaf5e6'); }
    part(new THREE.TorusGeometry(0.1, 0.006, 5, 30).rotateX(Math.PI / 2).scale(1, 0.5, 1), '#eaf5e6', 0, 0.643, 0);
    for (const [x, n, t] of RODS) {
      const s = t ? -1 : 1, c = t ? '#2f65c3' : '#e0392b', to = ((x * 77) % 5) / 9, off = to * MEN[n].slide;
      part(cyl(0.011, 0.011, W + 0.36, 8).rotateX(Math.PI / 2), STEEL, x, 0.765, off); part(cyl(0.024, 0.024, 0.12, 12).rotateX(Math.PI / 2), IRON, x, 0.765, off + s * (W / 2 + 0.22));
      for (let i = 0; i < n; i++) { const z = manZ(n, i, to); box(0.032, 0.085, 0.05, x, 0.745, z, c); part(ball(0.022), '#f0c79c', x, 0.805, z); box(0.045, 0.025, 0.045, x + (t ? -0.008 : 0.008), 0.69, z, IRON); }
    }
    part(ball(0.02), '#fff', 0.02, 0.662, 0.07);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) part(cyl(0.018, 0.018, 0.03, 10).rotateZ(Math.PI / 2), i < 3 ? (s > 0 ? '#2f65c3' : '#e0392b') : CREAM, s * 0.66, 0.8, -0.08 + i * 0.04);
  },
  'f-ramen': (g, part, box) => {
    drawCorner(part, box);
    for (const x of COOKERS) { part(cyl(0.17, 0.17, 0.05), '#f2b632', x, 0.355, 0.44); part(cyl(0.13, 0.16, 0.33), '#e0a21f', x, 0.165, 0.44); } // the stools
  },
};
export const FUN_BUILDS = packed(FUN_PIECES);
