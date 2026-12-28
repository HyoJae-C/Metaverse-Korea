// Leaves, flowers and trees for the rooms of Seoul Botanic Park (its
// greenhouse, core/greenhouse-room.js, and its theme garden,
// core/theme-garden.js). Everything is instanced: one mesh a kind of leaf,
// however many plants share it. A leaf is a bent card with a drawn leaf on it
// (white to grey, coloured per leaf), so a palm or a fern costs a few dozen
// triangles and still has its leaflets. Comes with the rooms, not in the
// first download.
import * as THREE from 'three';
import { canvasTex } from './three-kit.js';
import { addSnowCover } from './snow-cover.js';

export const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

// --- The drawn leaves: the stalk at the bottom middle, the tip at the top ------
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const petal = (g, x, y, a, len, wid, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(wid, -len * 0.55, 0, -len); g.quadraticCurveTo(-wid, -len * 0.55, 0, 0); g.fill(); g.restore(); };
const bloom = (g, x, y, r, n, c, eye) => { for (let i = 0; i < n; i++) petal(g, x, y, (i / n) * Math.PI * 2, r, r * 0.62, c); g.fillStyle = eye; g.beginPath(); g.arc(x, y, r * 0.24, 0, 7); g.fill(); };
const DRAW = {
  frond(g, w, h) { // a palm's: leaflets all the way up a rib
    for (let i = 0; i < 30; i++) { const t = i / 29, y = h * (0.97 - t * 0.9), len = w * 0.5 * Math.sin(Math.PI * (0.16 + t * 0.8)); for (const s of [-1, 1]) petal(g, w / 2, y, s * (1.12 - t * 0.5), len * 1.12, w * 0.055, i % 2 ? '#ffffff' : '#d4d4d4'); }
    line(g, w / 2, h, w / 2, h * 0.06, w * 0.03, '#e9e6c4');
  },
  fern(g, w, h) { // a feathery triangle
    for (let i = 0; i < 26; i++) { const t = i / 25, y = h * (0.98 - t * 0.94), len = w * 0.49 * (1 - t) ** 0.75 * Math.min(1, 0.45 + t * 4); for (const s of [-1, 1]) petal(g, w / 2, y, s * 1.3, len, w * 0.05, i % 2 ? '#ffffff' : '#c9c9c9'); }
    line(g, w / 2, h, w / 2, h * 0.05, w * 0.02, '#a8a890');
  },
  banana(g, w, h) { // a broad blade, torn at the edges
    petal(g, w / 2, h, 0, h * 0.99, w * 0.98, '#ffffff');
    for (let i = 0; i < 16; i++) { const y = h * (0.9 - i * 0.052); for (const s of [-1, 1]) line(g, w / 2, y, w / 2 + s * w * 0.46, y - h * 0.05, 1.5, '#d2d2d2'); }
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 9; i++) { const y = h * (0.82 - i * 0.075), s = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(w / 2 + s * w * 0.14, y); g.lineTo(w / 2 + s * w * 0.6, y - h * 0.055); g.lineTo(w / 2 + s * w * 0.6, y - h * 0.03); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    line(g, w / 2, h, w / 2, h * 0.04, w * 0.045, '#f3f0c8');
  },
  monstera(g, w, h) { // a heart with deep cuts and holes
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w / 2, h * 0.76); g.bezierCurveTo(w * 0.1, h * 1.02, -w * 0.1, h * 0.38, w / 2, h * 0.03); g.bezierCurveTo(w * 1.1, h * 0.38, w * 0.9, h * 1.02, w / 2, h * 0.76); g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = h * (0.7 - i * 0.14); g.beginPath(); g.moveTo(w / 2 + s * w * 0.15, y); g.quadraticCurveTo(w / 2 + s * w * 0.4, y - h * 0.01, w / 2 + s * w * 0.6, y - h * 0.08); g.lineTo(w / 2 + s * w * 0.6, y - h * 0.03); g.quadraticCurveTo(w / 2 + s * w * 0.4, y + h * 0.045, w / 2 + s * w * 0.15, y); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    line(g, w / 2, h, w / 2, h * 0.08, w * 0.03, '#d8e2c0');
  },
  strap(g, w, h) { petal(g, w / 2, h, 0, h, w * 0.5, '#ffffff'); petal(g, w / 2, h, 0, h * 0.96, w * 0.2, '#d6d6d6'); },
  clump(g, w, h) { // a handful of small leaves: what tree crowns and bushes are made of
    for (let i = 0; i < 74; i++) { const a = rnd(i, 1) * 6.28, r = Math.sqrt(rnd(i, 2)) * w * 0.36, v = 175 + Math.floor(rnd(i, 3) * 80); petal(g, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, a + 1.57 + (rnd(i, 4) - 0.5), w * 0.17, w * 0.085, `rgb(${v},${v},${v})`); }
  },
  feather(g, w, h) { // sprigs of fine needles: a metasequoia's
    for (let i = 0; i < 15; i++) {
      const a = rnd(i, 1) * 6.28, q = Math.sqrt(rnd(i, 2)) * w * 0.24, v = 170 + Math.floor(rnd(i, 3) * 85), l = w * 0.27;
      g.save(); g.translate(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q); g.rotate(a + 1.57 + (rnd(i, 4) - 0.5));
      for (let k = 0; k < 11; k++) for (const s of [-1, 1]) petal(g, 0, -l * k / 11, s * 1.05, w * 0.085 * (1 - k / 14), w * 0.018, `rgb(${v},${v},${v})`);
      line(g, 0, 0, 0, -l, w * 0.008, '#b9b0a0'); g.restore();
    }
  },
  blossoms(g, w, h) { // the same, all small flowers (bougainvillea, roses, hydrangea)
    for (let i = 0; i < 34; i++) { const a = rnd(i, 1) * 6.28, r = Math.sqrt(rnd(i, 2)) * w * 0.39, v = 195 + Math.floor(rnd(i, 3) * 60); bloom(g, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, w * 0.095, 5, `rgb(${v},${v},${v})`, '#fff3b8'); }
  },
  daisies(g, w, h) { // a tuft: stems with an open flower on each
    for (let i = 0; i < 13; i++) { const x = w * (0.12 + 0.76 * rnd(i, 5)), y = h * (0.12 + 0.42 * rnd(i, 6)); line(g, w / 2 + (x - w / 2) * 0.45, h, x, y, 3, '#5f8f45'); }
    for (let i = 0; i < 9; i++) petal(g, w * (0.2 + 0.075 * i), h, (rnd(i, 7) - 0.5) * 0.9, h * 0.42, w * 0.06, '#5f9a48');
    for (let i = 0; i < 13; i++) bloom(g, w * (0.12 + 0.76 * rnd(i, 5)), h * (0.12 + 0.42 * rnd(i, 6)), w * 0.11, 8, i % 3 ? '#ffffff' : '#e2e2e2', '#ffd84a');
  },
  tulips(g, w, h) {
    for (let i = 0; i < 9; i++) { const x = w * (0.1 + 0.1 * i), y = h * (0.2 + 0.2 * rnd(i, 6)); line(g, x, h, x, y, 4, '#5f9a48'); petal(g, x, h, (rnd(i, 7) - 0.5) * 0.7, h * 0.5, w * 0.07, '#6aa850'); for (const s of [-0.32, 0.32, 0]) petal(g, x, y + h * 0.05, s, h * 0.19, w * 0.085, s ? '#dcdcdc' : '#ffffff'); }
  },
  spikes(g, w, h) { // lavender, salvia
    for (let i = 0; i < 15; i++) { const x = w * (0.06 + 0.063 * i), y = h * (0.05 + 0.22 * rnd(i, 6)), bx = w / 2 + (x - w / 2) * 0.55; line(g, bx, h, x, y + 6, 2.5, '#7f9f70'); for (let k = 0; k < 11; k++) { const t = k / 24; petal(g, x + (bx - x) * t, y + (h - y) * t + 4, k % 2 ? 0.8 : -0.8, h * 0.055, w * 0.03, k % 3 ? '#ffffff' : '#cccccc'); } }
  },
  plumes(g, w, h) { // silver grass
    for (let i = 0; i < 22; i++) petal(g, w / 2 + (i - 11) * w * 0.012, h, (i - 11) * 0.055, h * (0.6 + 0.2 * rnd(i, 2)), w * 0.022, i % 2 ? '#b9b98a' : '#a0a874');
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.1, x = w / 2 + Math.sin(a) * h * 0.62, y = h - Math.cos(a) * h * 0.62; line(g, w / 2, h, x, y, 2, '#c8bd8a'); for (let k = 0; k < 12; k++) petal(g, x, y - k * h * 0.012, a + (k % 2 ? 0.35 : -0.35), h * 0.14, w * 0.025, k % 3 ? '#ffffff' : '#e2d8c0'); }
  },
  wisteria(g, w, h) { // long clusters, drawn the right way up: they hang from the top
    for (let i = 0; i < 6; i++) { const x = w * (0.1 + 0.16 * i), top = h * 0.02, len = h * (0.6 + 0.36 * rnd(i, 6)); for (let k = 0; k < 34; k++) { const t = k / 34, q = w * 0.085 * (1 - t) ** 0.7, v = 190 + Math.floor(rnd(k, i) * 65); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(x + (rnd(k, i + 3) - 0.5) * 2 * q, top + t * len, w * 0.034, w * 0.028, 0, 0, 7); g.fill(); } }
  },
  pad(g, w, h) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(w / 2, h / 2); g.arc(w / 2, h / 2, w * 0.48, 0.18, Math.PI * 2 - 0.18); g.fill(); for (let i = 1; i < 14; i++) line(g, w / 2, h / 2, w / 2 + Math.cos(i * 0.45) * w * 0.44, h / 2 + Math.sin(i * 0.45) * w * 0.44, 2, '#d5e0d0'); },
};
const SIZE = { frond: [128, 256], fern: [128, 256], banana: [128, 256], monstera: [160, 192], strap: [32, 128], clump: [128, 128], feather: [192, 192], blossoms: [160, 160], daisies: [160, 160], tulips: [160, 160], spikes: [160, 160], plumes: [160, 200], wisteria: [128, 256], pad: [96, 96] };

// A card along +z from the origin, 1 long and 1 wide, rising then drooping
// (droop: how far the tip falls), folded a little along its rib.
function leafGeo(segs, rise, droop, fold) {
  const pos = [], uv = [], nor = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, y = rise * t - droop * t * t, z = t * (1 - 0.18 * droop * t);
    for (const u of [-0.5, 0, 0.5]) { pos.push(u, y + (u ? fold : 0), z); uv.push(u + 0.5, t); nor.push(u * 0.5, 0.95, 0.1 * t); }
    if (i) for (const k of [0, 1]) { const a = (i - 1) * 3 + k, b = i * 3 + k; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
// Upright cards crossing each other, standing on the ground: a tuft of flowers.
function tuftGeo(n = 2) {
  const pos = [], uv = [], nor = [], idx = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI, c = Math.cos(a) / 2, s = Math.sin(a) / 2, o = i * 4;
    pos.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let k = 0; k < 4; k++) nor.push(0, 1, 0);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
const quad = () => new THREE.PlaneGeometry(1, 1);
const SHAPE = {
  frond: () => leafGeo(4, 0.55, 0.95, 0.05), fern: () => leafGeo(3, 0.75, 0.85, 0.03), banana: () => leafGeo(4, 0.9, 0.8, 0.06), monstera: () => leafGeo(2, 0.35, 0.4, 0.04), strap: () => leafGeo(2, 0.2, 0.12, 0.1),
  clump: quad, feather: quad, blossoms: quad, daisies: () => tuftGeo(2), tulips: () => tuftGeo(2), spikes: () => tuftGeo(2), plumes: () => tuftGeo(3), wisteria: () => tuftGeo(2).translate(0, -1, 0), pad: () => quad().rotateX(-Math.PI / 2),
  // solids
  trunk: () => new THREE.CylinderGeometry(0.72, 1, 1, 7, 1, true).translate(0, 0.5, 0), stem: () => new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, 0.5, 0),
  ball: () => new THREE.IcosahedronGeometry(1, 1), rock: () => new THREE.DodecahedronGeometry(1, 0), box: () => new THREE.BoxGeometry(1, 1, 1), disc: () => new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0), cone: () => new THREE.ConeGeometry(1, 1, 7).translate(0, 0.5, 0),
};

// Leaves are lit the same from both sides, and a leaf's own colour is put only
// on the pale parts of the drawing: a red tulip keeps its green stem.
const oneSided = THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0');
function leafMaterial(map, snow) {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.4, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', oneSided).replace('#include <color_fragment>', `
      float hi = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), lo = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
      diffuseColor.rgb *= mix(vec3(1.0), 1.0 / max(vColor.rgb, vec3(0.02)), smoothstep(0.25, 0.5, (hi - lo) / max(hi, 0.001)));
      #include <color_fragment>`); // (undoes the colour the next line puts on; snow-cover.js hooks on it)
  };
  m.customProgramCacheKey = () => 'garden-leaf';
  return addSnowCover(m, snow); // (a flower still shows its colour through the snow)
}

export function createPlanting() {
  const lists = new Map(), V = THREE.Vector3, Q = new THREE.Quaternion(), E = new THREE.Euler(), UP = new V(0, 1, 0), F = new V(0, 0, 1), n = new V();
  const col = new THREE.Color();
  // One leaf, stone or flower: at (x, y, z), sized, turned ('YXZ'), its colour shaded a little (dark to light by `shade`, 0..1).
  const add = (kind, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, shade = 0.5) => {
    if (!lists.has(kind)) lists.set(kind, []);
    lists.get(kind).push([new THREE.Matrix4().compose(new V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), new V(sx, sy, sz)), col.set(color).multiplyScalar(0.72 + shade * 0.5).getHex()]);
  };
  let seed = 1;
  const r = () => rnd(seed++, 9);
  // A bar from a to b.
  const bar = (color, a, b, w, kind = 'box') => {
    const A = new V(...a), B = new V(...b), d = B.clone().sub(A), len = d.length();
    if (!lists.has(kind)) lists.set(kind, []);
    lists.get(kind).push([new THREE.Matrix4().compose(kind === 'box' ? A.clone().lerp(B, 0.5) : A, new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()), new V(w, len, w)), col.set(color).getHex()]);
  };
  const ring = (kind, colors, x, y, z, count, len, wid, tilt, turn = 0) => { for (let i = 0; i < count; i++) { const l = len * (0.85 + r() * 0.3); add(kind, colors[i % colors.length], x, y, z, wid, l, l, tilt + (r() - 0.5) * 0.35, turn + (i / count) * 6.283 + (r() - 0.5) * 0.3, 0, r()); } };
  // Cards all over an egg, each facing out: a tree's crown, a bush, a bank of flowers.
  const crown = (kind, colors, x, y, z, rx, ry, rz, count, size, from = -0.5) => {
    if (!lists.has(kind)) lists.set(kind, []);
    for (let i = 0; i < count; i++) {
      const u = from + (1 - from) * ((i + 0.5) / count), a = i * 2.39996 + r(), q = Math.sqrt(Math.max(0, 1 - u * u)), k = 0.86 + r() * 0.2;
      n.set(Math.cos(a) * q, u, Math.sin(a) * q);
      const s = size * (0.8 + r() * 0.45);
      lists.get(kind).push([new THREE.Matrix4().compose(new V(x + n.x * rx * k, y + n.y * ry * k, z + n.z * rz * k), new THREE.Quaternion().setFromUnitVectors(F, n.clone().multiplyScalar(1).add(new V((r() - 0.5) * 0.7, 0.25, (r() - 0.5) * 0.7)).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(F, r() * 6.28)), new V(s, s, s)), col.set(colors[i % colors.length]).multiplyScalar(0.7 + 0.3 * (u + 1) / 2 + r() * 0.16).getHex()]);
    }
  };
  const G = { palm: ['#5aa84a', '#6fbb52', '#4a9648'], jungle: ['#3f8f4a', '#57a84e', '#2f7d45'], fern: ['#6fbf4f', '#86cc5a', '#57a84a'], olive: ['#9db58c', '#8aa67c', '#b3c69c'], dark: ['#3a7d46', '#4b9150', '#2f6d40'], agave: ['#7fb3a4', '#92c2ae', '#6aa395'] };
  const P = {
    palm(x, z, h, s = 1) {
      const t = r() * 6.28, lean = 0.12 + r() * 0.12; let p = [x, 0, z];
      for (let i = 1; i <= 3; i++) { const q = [x + Math.sin(t) * h * lean * (i / 3) ** 2, h * i / 3, z + Math.cos(t) * h * lean * (i / 3) ** 2]; bar(i % 2 ? '#a08560' : '#927752', p, [q[0], q[1] + 0.05, q[2]], 0.24 * s - i * 0.025, 'stem'); p = q; }
      ring('frond', G.palm, p[0], p[1], p[2], 9, 3.1 * s, 1.15 * s, 0.1, t); ring('frond', G.palm, p[0], p[1] + 0.05, p[2], 6, 2.5 * s, 1 * s, -0.55, t + 0.3);
    },
    banana(x, z, s = 1) { const t = r() * 6.28; bar('#8fb35a', [x, 0, z], [x, 1.5 * s, z], 0.17 * s, 'trunk'); ring('banana', ['#7cc24f', '#92d05e', '#66b04a'], x, 1.35 * s, z, 7, 2.3 * s, 0.85 * s, -0.35, t); },
    treefern(x, z, s = 1) { bar('#5e4a36', [x, 0, z], [x, 2 * s, z], 0.17 * s, 'trunk'); ring('fern', G.fern, x, 2 * s, z, 12, 2.1 * s, 0.95 * s, 0.12); },
    fern(x, z, s = 1) { ring('fern', G.fern, x, 0.1, z, 8, 0.95 * s, 0.42 * s, -0.25); },
    monstera(x, z, s = 1) { for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), q = 0.25 + 0.1 * i * 0.6, h = (0.45 + 0.13 * (9 - i)) * s; add('monstera', G.jungle[i % 3], x + Math.sin(a) * q * 0.5 * s, h, z + Math.cos(a) * q * 0.5 * s, 0.85 * s, 0.95 * s, 0.95 * s, 0.25, a, 0, r()); bar('#4b8a48', [x, 0, z], [x + Math.sin(a) * q * 0.5 * s, h, z + Math.cos(a) * q * 0.5 * s], 0.025, 'stem'); } },
    paradise(x, z, s = 1) { ring('banana', G.dark, x, 0.1, z, 8, 1.5 * s, 0.36 * s, -0.85); for (let i = 0; i < 3; i++) { const a = r() * 6.28, q = [x + Math.sin(a) * 0.45 * s, 1.5 * s, z + Math.cos(a) * 0.45 * s]; bar('#5a9a50', [x, 0.2, z], q, 0.025, 'stem'); for (const [c, d] of [['#ff8f1f', -1.1], ['#ffa52e', -0.7], ['#3f63d8', -0.4]]) add('strap', c, q[0], q[1], q[2], 0.16, 0.5, 0.5, d, a, 0, 0.8); } },
    tree(x, z, h, s, colors = G.jungle, kind = 'clump', trunk = '#7d6248') { const y = h; bar(trunk, [x, 0, z], [x + (r() - 0.5) * 0.5, y, z + (r() - 0.5) * 0.5], 0.17 * s + 0.05, 'trunk'); add('ball', colors[2] || colors[0], x, y + 0.6 * s, z, 1.15 * s, 0.85 * s, 1.15 * s, 0, 0, 0, 0.1); crown(kind, colors, x, y + 0.6 * s, z, 1.6 * s, 1.2 * s, 1.6 * s, 54, 1.25 * s, -0.6); },
    citrus(x, z, s = 1) { P.tree(x, z, 1.3 * s, 0.75 * s, G.dark); for (let i = 0; i < 10; i++) { const a = i * 2.4, u = -0.4 + i * 0.11, q = Math.sqrt(1 - u * u); add('ball', i % 3 ? '#ff9a1f' : '#ffb53a', x + Math.cos(a) * q * 1.25 * s, 1.75 * s + u * 0.95 * s, z + Math.sin(a) * q * 1.25 * s, 0.11, 0.11, 0.11, 0, 0, 0, 0.7); } },
    cypress(x, z, h) { add('cone', '#3a6e44', x, 0.2, z, 0.42, h, 0.42, 0, 0, 0, 0.3); for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, q = 0.5 * (1 - t) + 0.05; add('clump', G.dark[i % 3], x + Math.cos(a) * q, 0.4 + t * h * 0.94, z + Math.sin(a) * q, 0.75 * (1.1 - t), 0.95 * (1.1 - t) + 0.2, 1, 0, Math.PI / 2 - a, 0, 0.2 + r() * 0.5); } },
    bush(x, z, s, colors = G.jungle, kind = 'clump', y = 0) { add('ball', kind === 'clump' ? colors[0] : '#4b8f48', x, y + 0.32 * s, z, 0.6 * s, 0.45 * s, 0.6 * s, 0, 0, 0, 0.1); crown(kind, colors, x, y + 0.35 * s, z, 0.78 * s, 0.6 * s, 0.78 * s, 17, 0.8 * s, -0.15); },
    cactus(x, z, h) { const c = '#5aa866', t = r() * 6.28, w = 0.2 + h * 0.035; bar(c, [x, 0, z], [x, h, z], w, 'stem'); add('ball', c, x, h, z, w, w, w); for (const s of [1, -1]) { const ax = x + Math.cos(t) * s * w * 2.7, az = z + Math.sin(t) * s * w * 2.7, y = h * (s > 0 ? 0.42 : 0.56), top = y + h * (s > 0 ? 0.36 : 0.25); bar(c, [x, y, z], [ax, y, az], w * 0.62, 'stem'); add('ball', c, ax, y, az, w * 0.62, w * 0.62, w * 0.62); bar(c, [ax, y, az], [ax, top, az], w * 0.62, 'stem'); add('ball', c, ax, top, az, w * 0.62, w * 0.62, w * 0.62); } add('blossoms', '#ff7fb0', x, h + w, z, w * 2, w * 2, 1, -1.57, 0, 0, 0.9); },
    barrel(x, z, s) { add('ball', '#4f9a56', x, 0.32 * s, z, 0.42 * s, 0.4 * s, 0.42 * s); for (let i = 0; i < 9; i++) { const a = i * 0.698; add('ball', '#68b06a', x + Math.sin(a) * 0.34 * s, 0.32 * s, z + Math.cos(a) * 0.34 * s, 0.07 * s, 0.38 * s, 0.1 * s, 0, a); } add('blossoms', '#ffd23a', x, 0.76 * s, z, 0.42 * s, 0.42 * s, 1, -1.57, 0, 0, 0.9); },
    agave(x, z, s = 1) { for (let i = 0; i < 16; i++) add('strap', G.agave[i % 3], x, 0.05, z, 0.24 * s, 0.95 * s, 0.95 * s, -0.25 - (i / 16) * 0.95, i * 2.4, 0, r()); },
    tuft(kind, color, x, z, s, y = 0) { add(kind, color, x, y, z, s, s * (0.85 + r() * 0.3), s, 0, r() * 3.14, 0, 0.45 + r() * 0.35); },
  };
  return {
    add, bar, crown, ring, r, G, ...P,
    // Everything put so far, one InstancedMesh a kind. cell: a big garden's
    // side of a square in metres, one mesh a kind and square, so that what is
    // behind you or far off isn't drawn.
    build(scene, { cell = 0 } = {}) {
      const c = new THREE.Color(); let tris = 0;
      for (const [kind, all] of lists) {
        const geo = SHAPE[kind](), drawn = DRAW[kind];
        const mat = drawn
          ? leafMaterial(canvasTex(...SIZE[kind], (g, w, h) => drawn(g, w, h), { anisotropy: 4 }), SHAPE[kind] === quad ? 0.85 : 0.6)
          : new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: kind === 'rock', ...(kind === 'box' ? { emissive: '#ffffff', emissiveIntensity: 0.12 } : {}) });
        const parts = new Map();
        for (const it of all) { const e = it[0].elements, k = cell ? `${Math.floor(e[12] / cell)},${Math.floor(e[14] / cell)}` : ''; if (!parts.has(k)) parts.set(k, []); parts.get(k).push(it); }
        for (const list of parts.values()) {
          const m = new THREE.InstancedMesh(geo, mat, list.length);
          list.forEach(([mm, hex], i) => { m.setMatrixAt(i, mm); m.setColorAt(i, c.setHex(hex)); });
          m.name = 'plants:' + kind; m.matrixAutoUpdate = false; m.computeBoundingSphere();
          scene.add(m);
        }
        tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * all.length;
      }
      return { kinds: lists.size, tris: Math.round(tris) };
    },
  };
}

// A sky all round, light at the foot, with a soft line of far trees.
export function skyDome(scene, { top = '#6fb7ee', low = '#eaf6fb', trees = '#a9cdb0', radius = 120 } = {}) {
  const tex = canvasTex(1024, 256, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, top); s.addColorStop(0.62, '#bfe2f7'); s.addColorStop(0.86, low); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse((i * 117 + k * 15) % w, 92 + (i * 37) % 70 - Math.sin(k) * 5, 18, 7 + (k % 3) * 2, 0, 0, 7); g.fill(); }
    g.fillStyle = trees; for (let i = 0; i < 110; i++) { g.beginPath(); g.arc(i * 9.5, h * 0.985, 7 + rnd(i, 3) * 9, 0, 7); g.fill(); }
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, radius * 0.9, 32, 1, true).translate(0, radius * 0.4, 0), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -2; m.matrixAutoUpdate = false;
  scene.add(m);
  scene.background = new THREE.Color(top);
  return m;
}

// Butterflies going round and round over the beds.
export function butterflies(scene, count, reach, y = 1.6) {
  const wing = new THREE.InstancedMesh(new THREE.CircleGeometry(0.075, 5).rotateX(-Math.PI / 2).translate(0.075, 0, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), count * 2);
  const C = ['#ffb42e', '#7fb8ff', '#ff8fc0', '#fff2a8'], c = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < count; i++) for (const k of [0, 1]) wing.setColorAt(i * 2 + k, c.set(C[i % 4]));
  wing.frustumCulled = false;
  scene.add(wing);
  let t = 0;
  const tick = (dt) => {
    t += dt;
    for (let i = 0; i < count; i++) {
      const a = t * (0.16 + rnd(i, 1) * 0.12) * (i % 2 ? 1 : -1) + i * 1.9, r = reach[0] + (reach[1] - reach[0]) * (0.5 + 0.5 * Math.sin(t * 0.21 + i * 2.3));
      p.set(Math.cos(a) * r, y + Math.sin(t * 1.3 + i) * 0.35 + rnd(i, 2) * 0.9, Math.sin(a) * r);
      const flap = 0.2 + Math.abs(Math.sin(t * 11 + i)) * 1.1;
      for (const k of [0, 1]) wing.setMatrixAt(i * 2 + k, m.compose(p, q.setFromEuler(e.set(0, -a + (i % 2 ? 0 : Math.PI), k ? flap : -flap, 'YXZ')), s.set(k ? 1 : -1, 1, 1)));
    }
    wing.instanceMatrix.needsUpdate = true;
  };
  tick(0);
  return tick;
}

// Pale stone paving, or grass: a texture repeated every few metres.
export const paving = (a = '#e9dcc3', b = '#d8c8aa') => canvasTex(256, 256, (g) => { g.fillStyle = b; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 4; y++) for (let x = -1; x < 3; x++) { const v = rnd(x + 5, y); g.fillStyle = a; g.globalAlpha = 0.72 + v * 0.28; g.beginPath(); g.roundRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58, 7); g.fill(); } g.globalAlpha = 1; }, { anisotropy: 4 });
export const grass = (a = '#7cc25a') => canvasTex(256, 256, (g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const x = rnd(i, 1) * 256, y = rnd(i, 2) * 256; line(g, x, y, x + (rnd(i, 3) - 0.5) * 5, y - 8, 1.6, i % 3 ? 'rgba(60,130,50,0.35)' : 'rgba(190,235,120,0.5)'); } }, { anisotropy: 4 });
