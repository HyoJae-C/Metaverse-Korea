// Christmas home decorations (Yozi 2026-12-07), sold at Seongsu's Pop-up C
// until 30 December: a wreath and three neon signs for the wall, a mini tree
// for the floor, and things to hang on the tree (five ornaments, three light
// strings). All are limited-time like the Christmas clothes: gone 7 days
// after buying, and buying the same one again adds 7 more days, once (never
// more than 14 days ahead: core/timed-wear.js extendTimed).
//
// The ornaments and lights are not pieces of their own: tap Decorate the tree
// standing at home (game/home-xmas-tree.js) and pick what hangs on it. What a
// tree wears is its `dr` (dressing): 'ball,star|warm' = ornaments, then a
// light. Visitors get it with the layout.
//
// Light for phones: each kind of ornament on a tree is one merged mesh, each
// colour of bulbs one merged mesh; the bulbs blink by changing their shared
// material's colour, not by adding lights.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { matCache } from './three-kit.js';

export const XMAS_UNTIL = '2026-12-31T00:00:00+09:00'; // Pop-up C closes at the end of 30 December, Korea time
export const XMAS_SECS = 7 * 24 * 3600;

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
// Ornaments and light strings: [id, emoji, name].
export const ORNAMENTS = [
  ['xo-ball', '🔴', N('Red and gold baubles', '빨강·금 볼 장식', '赤と金のボール飾り', '红金圆球挂饰')],
  ['xo-star', '⭐', N('Tree-top star', '꼭대기 별', 'ツリートップの星', '树顶星星')],
  ['xo-cane', '🍭', N('Candy canes', '지팡이 사탕', 'キャンディケイン', '拐杖糖')],
  ['xo-ginger', '🍪', N('Gingerbread men', '진저브레드맨', 'ジンジャーブレッドマン', '姜饼人')],
  ['xo-snow', '❄️', N('Snowflakes', '눈송이 장식', '雪の結晶の飾り', '雪花挂饰')],
];
export const TREE_LIGHTS = [
  ['xl-warm', '💡', N('Warm white bulbs', '따뜻한 전구', '暖かい電球', '暖白灯串')],
  ['xl-color', '🌈', N('Coloured blinking bulbs', '컬러 깜빡이 전구', 'カラー点滅電球', '彩色闪烁灯串')],
  ['xl-twinkle', '✨', N('White twinkle lights', '하얀 반짝이 전구', '白いきらきらライト', '白色闪烁灯')],
];
export const MAX_ORNAMENTS = 3; // kinds on one tree at once (the star counts)
const O_IDS = ORNAMENTS.map((o) => o[0]), L_IDS = TREE_LIGHTS.map((l) => l[0]);
export const isTreeDeco = (id) => O_IDS.includes(id) || L_IDS.includes(id);
export const TREE_ID = 'xmas-tree';

// A dressing string → { orn: [ids], light: id | null }, only known ids, no
// more than MAX_ORNAMENTS, each once. owns(id): only the ones I have.
export function readDress(s, owns = () => true) {
  const [o = '', l = ''] = typeof s === 'string' ? s.slice(0, 80).split('|') : [];
  const orn = [...new Set(o.split(','))].filter((id) => O_IDS.includes(id) && owns(id)).slice(0, MAX_ORNAMENTS);
  return { orn, light: L_IDS.includes(l) && owns(l) ? l : null };
}
export const writeDress = ({ orn = [], light = null } = {}) => (orn.length || light ? orn.join(',') + '|' + (light || '') : '');

const mat = matCache();
const glows = {};
const glow = (c) => (glows[c] ||= new THREE.MeshBasicMaterial({ color: c }));
const at = (geo, x, y, z, rx = 0, ry = 0, rz = 0) => {
  if (rx || ry || rz) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  return geo.translate(x, y, z);
};
const merged = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
// A mesh into the group at x, y, z (g.add returns the group, not the mesh).
const put = (g, mesh, x = 0, y = 0, z = 0) => { mesh.position.set(x, y, z); g.add(mesh); return mesh; };
const add = (g, list, m) => { if (list.length) { const o = new THREE.Mesh(merged(list), typeof m === 'string' ? mat(m) : m); g.add(o); return o; } return null; };

// The tree: three tiers of cone, 1.15 m to the tip, in a red pot.
const TIERS = [[0.4, 0.42, 0.42], [0.32, 0.36, 0.7], [0.22, 0.34, 0.96]]; // [radius, height, bottom y]
const TIP = 1.3;
// The cone's radius at height y (the outermost tier there).
function radiusAt(y) {
  let r = 0;
  for (const [R, h, b] of TIERS) if (y >= b && y <= b + h) r = Math.max(r, R * (1 - (y - b) / h));
  return r;
}
// A point just off the tree's skin: angle a round the trunk, height y, out metres out.
const skin = (a, y, out) => { const r = radiusAt(y) + out; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
// Spots for ornaments: [angle, height], spread round and up (each hangs just
// below its spot, clear of the branches below it).
const SPOTS = Array.from({ length: 15 }, (_, i) => [i * 2.4, 0.52 + (i / 15) * 0.7]);
// Spots for bulbs: a spiral from the bottom to near the top.
const BULBS = Array.from({ length: 30 }, (_, i) => { const k = i / 30; return skin(k * Math.PI * 9, 0.46 + k * 0.78, 0.012); });
// A flat thing facing out from the tree at angle a (built facing +z).
const facing = (geo, a, [x, y, z]) => geo.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2 - a)).translate(x, y, z);

const ORN = {
  'xo-ball': (g, spots) => {
    const red = [], gold = [];
    spots.forEach(([a, y], i) => (i % 2 ? gold : red).push(at(new THREE.SphereGeometry(0.045, 10, 8), ...skin(a, y - 0.04, 0.035))));
    add(g, red, '#d0202e');
    add(g, gold, '#e2b13c');
  },
  'xo-cane': (g, spots) => {
    const white = [], red = [];
    for (const [a, y] of spots) {
      const p = skin(a, y - 0.12, 0.02); // (as far out as its foot needs)
      const cane = [new THREE.CylinderGeometry(0.013, 0.013, 0.12, 6).translate(0, -0.06, 0), new THREE.TorusGeometry(0.028, 0.013, 5, 8, Math.PI).translate(0.028, 0, 0)];
      const bands = [-0.1, -0.065, -0.03].map((dy) => new THREE.CylinderGeometry(0.015, 0.015, 0.016, 6).translate(0, dy, 0));
      for (const c of cane) white.push(facing(c, a, [p[0], y, p[2]]));
      for (const c of bands) red.push(facing(c, a, [p[0], y, p[2]]));
    }
    add(g, white, '#fbfaf6');
    add(g, red, '#d0202e');
  },
  'xo-ginger': (g, spots) => {
    const body = [], icing = [];
    for (const [a, y] of spots) {
      const p = skin(a, y - 0.09, 0.012);
      p[1] = y - 0.04;
      const man = [
        new THREE.CylinderGeometry(0.022, 0.022, 0.012, 10).rotateX(Math.PI / 2).translate(0, 0.035, 0), // head
        new THREE.BoxGeometry(0.036, 0.04, 0.012), // body
        new THREE.BoxGeometry(0.07, 0.013, 0.012).translate(0, 0.008, 0), // arms
        new THREE.BoxGeometry(0.013, 0.035, 0.012).translate(-0.012, -0.03, 0), // legs
        new THREE.BoxGeometry(0.013, 0.035, 0.012).translate(0.012, -0.03, 0),
      ];
      for (const m of man) body.push(facing(m, a, p));
      for (const dy of [0.004, -0.012]) icing.push(facing(new THREE.SphereGeometry(0.005, 4, 3).translate(0, dy, 0.008), a, p));
    }
    add(g, body, '#a8662e');
    add(g, icing, '#ffffff');
  },
  'xo-snow': (g, spots) => {
    const arms = [];
    for (const [a, y] of spots) {
      const p = skin(a, y - 0.08, 0.012);
      p[1] = y - 0.04;
      for (let k = 0; k < 3; k++) arms.push(facing(new THREE.BoxGeometry(0.08, 0.011, 0.008).rotateZ((k * Math.PI) / 3), a, p));
    }
    add(g, arms, glow('#dff1ff'));
  },
};
function star(g) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.045 : 0.11;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false }).translate(0, TIP + 0.06, -0.015);
  g.add(new THREE.Mesh(geo, glow('#ffd84a')));
}

// Bulb colours of each light string, and how they blink.
const LIGHT_COLS = { 'xl-warm': ['#ffd98a'], 'xl-color': ['#ff4a4a', '#4ad16a', '#4a8aff', '#ffd84a'], 'xl-twinkle': ['#ffffff', '#e8f4ff'] };
function lights(g, id) {
  const cols = LIGHT_COLS[id], groups = cols.map(() => []);
  BULBS.forEach(([x, y, z], i) => groups[i % cols.length].push(at(new THREE.SphereGeometry(0.018, 6, 4), x, y, z)));
  const mats = cols.map((c) => new THREE.MeshBasicMaterial({ color: c })), base = cols.map((c) => new THREE.Color(c));
  const meshes = groups.map((list, i) => add(g, list, mats[i]));
  if (id === 'xl-warm') return;
  // Blink: coloured bulbs take turns; white ones shimmer. Once a frame,
  // when the first group is drawn (nothing to tick by hand).
  meshes[0].onBeforeRender = () => {
    const t = performance.now() / 1000;
    mats.forEach((m, i) => {
      const k = id === 'xl-color' ? (Math.floor(t * 1.5) % cols.length === i ? 0.25 : 1) : 0.55 + 0.45 * Math.abs(Math.sin(t * 3.1 + i * 1.7));
      m.color.copy(base[i]).multiplyScalar(k);
    });
  };
}

export function buildTree(g, dress = '') {
  // The pot: red with a gold band.
  put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 14), mat('#b8182a')), 0, 0.15, 0);
  put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.04, 14), mat('#d9a93a')), 0, 0.26, 0);
  put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), mat('#6a4a2a')), 0, 0.36, 0);
  add(g, TIERS.map(([r, h, b]) => at(new THREE.ConeGeometry(r, h, 12), 0, b + h / 2, 0)), '#1f6b3a');
  const { orn, light } = readDress(dress);
  const hung = orn.filter((id) => id !== 'xo-star');
  hung.forEach((id, k) => ORN[id](g, SPOTS.filter((_, i) => i % hung.length === k)));
  if (orn.includes('xo-star')) star(g);
  if (light) lights(g, light);
}

// The wreath: on the wall, its middle 0.55 m above a wall piece's base
// (core/tv-pieces.js WALL_Y), so about 1.35 m up.
function buildWreath(g) {
  const Y = 0.55, Z = -0.04, green = [], berries = [], gold = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    green.push(at(new THREE.IcosahedronGeometry(0.075, 0), Math.cos(a) * 0.22, Y + Math.sin(a) * 0.22, Z, a, a * 2, 0));
    if (i % 3 === 0) berries.push(at(new THREE.SphereGeometry(0.022, 6, 4), Math.cos(a + 0.2) * 0.25, Y + Math.sin(a + 0.2) * 0.25, Z + 0.06));
    if (i % 3 === 1) gold.push(at(new THREE.SphereGeometry(0.026, 8, 6), Math.cos(a) * 0.19, Y + Math.sin(a) * 0.19, Z + 0.06));
  }
  add(g, green, '#2a7a40');
  add(g, berries, '#d0202e');
  add(g, gold, '#e2b13c');
  // The red bow at the bottom: two loops, a knot and two tails.
  add(g, [
    at(new THREE.ConeGeometry(0.06, 0.12, 6), -0.06, Y - 0.22, Z + 0.08, 0, 0, Math.PI / 2),
    at(new THREE.ConeGeometry(0.06, 0.12, 6), 0.06, Y - 0.22, Z + 0.08, 0, 0, -Math.PI / 2),
    at(new THREE.BoxGeometry(0.045, 0.045, 0.04), 0, Y - 0.22, Z + 0.09),
    at(new THREE.BoxGeometry(0.035, 0.14, 0.01), -0.03, Y - 0.3, Z + 0.08, 0, 0, -0.25),
    at(new THREE.BoxGeometry(0.035, 0.14, 0.01), 0.03, Y - 0.3, Z + 0.08, 0, 0, 0.25),
  ], '#c8102e');
}

// Neon signs: glowing tubes on a clear panel, on the wall.
const tube = (pts, r = 0.014, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed), Math.max(16, pts.length * 6), r, 5, closed);
function panel(g, w, h, Y) {
  put(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.015), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.22 })), 0, Y, -0.06);
}
function neonWords(g, Y, off) {
  const c = typeof document !== 'undefined' && document.createElement('canvas');
  if (!c) return;
  c.width = 512; c.height = 160;
  const x = c.getContext('2d');
  if (!x) return;
  x.font = 'italic bold 80px "Brush Script MT", "Segoe Script", cursive'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const k = Math.min(1, 470 / x.measureText('Merry Christmas').width); // (fonts differ: always inside the panel)
  x.setTransform(k, 0, 0, 1, 256 * (1 - k), 0);
  x.shadowColor = '#ff2a3a'; x.shadowBlur = off ? 0 : 22; x.fillStyle = off ? '#7a2a30' : '#fff2f2';
  x.fillText('Merry Christmas', 256, 84); if (!off) x.fillText('Merry Christmas', 256, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  put(g, new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.3), new THREE.MeshBasicMaterial({ map: t, transparent: true })), 0, Y, -0.045);
}
const NEONS = {
  'lamp-xneon-merry': (g, off) => { panel(g, 1.0, 0.36, 0.5); neonWords(g, 0.5, off); put(g, new THREE.Mesh(tube([[-0.46, 0.34], [0.46, 0.34]], 0.008), glow('#ff4a5a')), 0, 0, -0.045); },
  'lamp-xneon-tree': (g) => {
    panel(g, 0.56, 0.72, 0.5);
    const z = -0.04;
    put(g, new THREE.Mesh(tube([[0, 0.8], [-0.12, 0.62], [-0.05, 0.62], [-0.18, 0.44], [-0.08, 0.44], [-0.22, 0.24], [0.22, 0.24], [0.08, 0.44], [0.18, 0.44], [0.05, 0.62], [0.12, 0.62]], 0.014, true), glow('#3aff7a')), 0, 0, z);
    put(g, new THREE.Mesh(tube([[-0.03, 0.24], [-0.03, 0.17], [0.03, 0.17], [0.03, 0.24]]), glow('#ffb347')), 0, 0, z);
    for (const [x, y, c] of [[-0.06, 0.38, '#ff4a5a'], [0.08, 0.52, '#4ab0ff'], [0.1, 0.32, '#ffd84a'], [-0.04, 0.6, '#ff8ad8']]) put(g, new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), glow(c)), x, y, z);
  },
  'lamp-xneon-snow': (g) => {
    panel(g, 0.6, 0.6, 0.5);
    const arms = [];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a);
      arms.push(tube([[0, 0], [c * 0.24, s * 0.24]]));
      for (const [d, l] of [[0.12, 0.06], [0.19, 0.04]]) for (const sd of [-1, 1]) {
        const b = a + sd * 0.7;
        arms.push(tube([[c * d, s * d], [c * d + Math.cos(b) * l, s * d + Math.sin(b) * l]], 0.011));
      }
    }
    put(g, new THREE.Mesh(merged(arms), glow('#8ad8ff')), 0, 0.5, -0.04);
  },
};

// As core/furniture.js's own pieces: { id, item, size, build(g, { off, dress }) }.
// wall: hangs on the wall the way a wall TV does (core/tv-pieces.js hangOnWall).
export const XMAS_PIECES = [
  { id: 'xmas-wreath', emoji: '🎄', size: [0.66, 0.2], wall: true, name: N('Christmas wreath', '크리스마스 리스', 'クリスマスリース', '圣诞花环'), build: (g) => buildWreath(g) },
  { id: TREE_ID, emoji: '🎄', size: [0.8, 0.8], name: N('Mini Christmas tree', '미니 크리스마스 트리', 'ミニクリスマスツリー', '迷你圣诞树'), build: (g, o = {}) => buildTree(g, o.dress) },
  { id: 'lamp-xneon-merry', emoji: '💬', size: [1.0, 0.2], wall: true, name: N('“Merry Christmas” neon sign', '“Merry Christmas” 네온사인', '「Merry Christmas」ネオンサイン', '“Merry Christmas”霓虹灯牌'), build: (g, o = {}) => NEONS['lamp-xneon-merry'](g, o.off) },
  { id: 'lamp-xneon-tree', emoji: '🌲', size: [0.56, 0.2], wall: true, name: N('Christmas tree neon sign', '트리 네온사인', 'ツリーのネオンサイン', '圣诞树霓虹灯牌'), build: (g) => NEONS['lamp-xneon-tree'](g) },
  { id: 'lamp-xneon-snow', emoji: '❄️', size: [0.6, 0.2], wall: true, name: N('Snowflake neon sign', '눈송이 네온사인', '雪の結晶のネオンサイン', '雪花霓虹灯牌'), build: (g) => NEONS['lamp-xneon-snow'](g) },
].map((p) => ({ ...p, item: p.id, xmas: true }));
// Every item of the pop-up: [id, emoji, name, piece (placed with Decorate) or not].
export const XMAS_ITEMS = [...XMAS_PIECES.map((p) => [p.id, p.emoji, p.name, true]), ...[...ORNAMENTS, ...TREE_LIGHTS].map(([id, emoji, name]) => [id, emoji, name, false])];
