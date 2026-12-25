// Bukchon landmarks (map "landmarks" in districts/bukchon.json): the Open
// House (a ㄷ-shaped hanok round a courtyard, with a persimmon tree and a
// magpie) and the stone planters; and the hill itself (buildBukchonHill).
// Visual only: collision comes from the map's blockers.
import * as THREE from 'three';
import { PEOPLE_K, QUARTER } from './world-scale.js';
import { matCache, addBox } from './three-kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hipRoofGeometry } from './landmarks.js';
import { HANOK } from './hanok.js';
import { BUKCHON, ground } from '../data/bukchon.js';
import { SEASON } from './season.js';

// Many small boxes cost a draw call each: merge a landmark's plain meshes
// into one per material (the ones with a texture or several materials stay,
// but for a texture laid in metres, material.userData.metres: palace-model.js).
export function mergeStatic(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const byMat = new Map(), drop = [];
  g.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || (o.material.map && !o.material.userData.metres)) return;
    const keep = o.material.map ? ['position', 'normal', 'color', 'uv'] : ['position', 'normal', 'color'];
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (const a of Object.keys(geo.attributes)) if (!keep.includes(a)) geo.deleteAttribute(a);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push({ geo, noShadow: o.userData.noShadow });
    drop.push(o);
  });
  for (const o of drop) o.parent.remove(o);
  for (const [m, list] of byMat) {
    const ok = list.filter((x) => !!x.geo.attributes.color === !!list[0].geo.attributes.color && !!x.geo.attributes.uv === !!list[0].geo.attributes.uv);
    const merged = mergeGeometries(ok.map((x) => x.geo));
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, m);
    mesh.userData.noShadow = ok.every((x) => x.noShadow);
    g.add(mesh);
  }
}

const mat = matCache({ flatShading: true });
const box = (g, sx, sy, sz, x, y, z, c) => addBox(g, mat, sx, sy, sz, x, y, z, c);
const C = { base: '#b9ae98', wall: '#f1e7d2', wood: '#6b4630', lattice: '#8a6446', roof: '#4a5059', ridge: '#30353c', stone: '#cfc6b4', dark: '#9c927f' };

function roof(g, w, d, h, y, x = 0, z = 0, ry = 0) {
  const r = new THREE.Mesh(hipRoofGeometry(w, d, h), new THREE.MeshLambertMaterial({ color: C.roof, flatShading: true, side: THREE.DoubleSide }));
  r.position.set(x, y, z);
  r.rotation.y = ry;
  g.add(r);
  const ridge = Math.max(1, w - d * 0.9);
  const b = box(g, ridge + 0.6, h * 0.16, h * 0.16, x, y + h * 1.04, z, C.ridge);
  b.rotation.y = ry;
}

// One wing: base, walls, frame, lattice doors on the courtyard side (+z
// before turning), a roof. Centre (x, z), size w × d, turned ry.
function wing(g, x, z, w, d, ry, { maru = false } = {}) {
  const k = new THREE.Group();
  k.position.set(x, 0, z);
  k.rotation.y = ry;
  const B = HANOK.base, Wh = HANOK.wall + 0.3;
  box(k, w + 0.8, B, d + 0.8, 0, B / 2, 0, C.base);
  if (maru) {
    // The middle bays are the open wooden hall: a floor and posts, no wall in front.
    box(k, w, Wh, d * 0.45, 0, B + Wh / 2, -d * 0.275, C.wall); // back wall half
    box(k, w * 0.3, Wh, d * 0.55, -w * 0.35, B + Wh / 2, d * 0.225, C.wall);
    box(k, w * 0.3, Wh, d * 0.55, w * 0.35, B + Wh / 2, d * 0.225, C.wall);
    box(k, w * 0.4, 0.2, d * 0.55, 0, B + 0.1, d * 0.225, '#b07a4a'); // the maru floor
    for (const sx of [-0.2, 0.2]) box(k, 0.32, Wh, 0.32, sx * w, B + Wh / 2, d / 2, C.wood);
  } else box(k, w, Wh, d, 0, B + Wh / 2, 0, C.wall);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(k, 0.34, Wh, 0.34, sx * w / 2, B + Wh / 2, sz * d / 2, C.wood);
  box(k, w + 0.3, 0.34, d + 0.3, 0, B + Wh - 0.17, 0, C.wood);
  const bays = Math.max(2, Math.round(w / 3));
  for (let i = 0; i < bays; i++) {
    const bx = -w / 2 + ((i + 0.5) * w) / bays;
    if (maru && Math.abs(bx) < w * 0.2) continue;
    box(k, Math.min(1.8, (w / bays) * 0.7), 1.9, 0.06, bx, B + 1.2, d / 2 + 0.04, C.lattice); // paper doors
  }
  roof(k, w + 2.2, d + 2.4, HANOK.roof + 0.3, B + Wh);
  g.add(k);
}

const BUILD = {
  // The Open House: l.w × l.d compound centred on (x, z). North: the main
  // hall with the maru; west and east wings; a south wall with a gate.
  openhouse(g, l) {
    const w = l.w, d = l.d, hw = w / 2, hd = d / 2;
    wing(g, 0, -hd + 6, w, 11, 0, { maru: true }); // main hall (faces the courtyard, south)
    const side = d - 16, sz = -hd + 12 + side / 2; // the side wings, from the hall to near the gate wall
    wing(g, -hw + 4.5, sz, side, 8, Math.PI / 2); // west wing, doors facing east
    wing(g, hw - 4.5, sz, side, 8, -Math.PI / 2); // east wing, doors facing west
    // South wall with a tiled cap, and the gate (대문)
    for (const sx of [-1, 1]) {
      const len = hw - 2.5;
      box(g, len, 2.2, 0.6, sx * (2.5 + len / 2), 1.1, hd - 0.5, C.stone);
      box(g, len + 0.4, 0.3, 1.2, sx * (2.5 + len / 2), 2.35, hd - 0.5, C.roof);
    }
    for (const sx of [-1, 1]) box(g, 0.4, 3.2, 0.4, sx * 2.3, 1.6, hd - 0.5, C.wood);
    box(g, 5.2, 0.4, 0.6, 0, 3.1, hd - 0.5, C.wood);
    roof(g, 6.4, 3, 1.2, 3.3, 0, hd - 0.5);
    // Persimmon tree (감나무) with fruit, a magpie on top, near the west wing.
    const tx = -hw + 12, tz = hd - 8;
    box(g, 0.5, 3.4, 0.5, tx, 1.7, tz, '#6b4a33');
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), mat(SEASON === 'winter' ? '#8f7d6b' : SEASON === 'autumn' ? '#d8742e' : '#7d9a4a')); // (autumn, core/season.js: persimmon leaves go orange)
    crown.position.set(tx, 4.6, tz);
    crown.scale.set(1, 0.8, 1);
    g.add(crown);
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, r = 1.6 + (i % 3) * 0.5;
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), mat('#f07a1a'));
      fruit.position.set(tx + Math.cos(a) * r, 3.8 + (i % 4) * 0.6, tz + Math.sin(a) * r);
      g.add(fruit);
    }
    const bird = new THREE.Group(); // a magpie (까치): black and white, long tail
    box(bird, 0.5, 0.32, 0.28, 0, 0, 0, '#1f2328');
    box(bird, 0.3, 0.22, 0.3, 0.05, -0.04, 0, '#f3f3f3');
    box(bird, 0.22, 0.22, 0.22, 0.32, 0.12, 0, '#1f2328');
    box(bird, 0.6, 0.08, 0.14, -0.52, 0.06, 0, '#24314a');
    bird.position.set(tx, 6.7, tz);
    g.add(bird);
    // Jangdokdae: a stone platform with onggi jars in the south-east corner.
    const jx = hw - 14, jz = hd - 8;
    box(g, 5, 0.5, 3.2, jx, 0.25, jz, C.stone);
    for (let i = 0; i < 6; i++) {
      const s = i < 3 ? 1 : 0.75;
      const jar = new THREE.Mesh(new THREE.SphereGeometry(0.55 * s, 10, 8), mat('#5a3422'));
      jar.scale.set(1, 1.15, 1);
      jar.position.set(jx - 1.7 + (i % 3) * 1.7, 0.5 + 0.6 * s, jz + (i < 3 ? -0.6 : 0.8));
      g.add(jar);
      box(g, 0.7 * s, 0.12, 0.7 * s, jar.position.x, 0.5 + 1.25 * s, jar.position.z, '#3d2418'); // lid
    }
  },
  planter(g, l) {
    box(g, 1.6, 0.5, 1.6, 0, 0.25, 0, C.stone);
    box(g, 1.4, 0.06, 1.4, 0, 0.5, 0, '#6b5a44');
    const pickL = (list) => list[Math.abs(Math.round(l.x * 7 + l.z)) % 3];
    const leaf = l.kind !== 'bush' && SEASON === 'winter' ? pickL(['#8f7d6b', '#83725f', '#998770']) : l.kind !== 'bush' && SEASON === 'autumn' ? pickL(['#d9773a', '#c8452e', '#e3a93a']) : pickL(['#7fae5a', '#d9773a', '#9cc06a']); // (the small trees turn in autumn, core/season.js; clipped shrubs stay)
    if (l.kind === 'bush') {
      for (const [x, z, s] of [[-0.35, -0.3, 0.42], [0.35, 0.1, 0.38], [-0.1, 0.4, 0.34]]) {
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), mat(leaf));
        b.position.set(x, 0.55 + s * 0.7, z);
        g.add(b);
      }
    } else {
      box(g, 0.18, 1.5, 0.18, 0, 1.25, 0, '#5e4330');
      const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 0), mat(leaf));
      crown.position.set(0, 2.4, 0); crown.scale.set(1, 0.8, 1);
      g.add(crown);
    }
  },
  // The alleys' walls (담장), all as one landmark (l.segs: [ax, az, bx, bz, y],
  // from the landmark's spot; y: the ground at the piece's lower end): a
  // granite footing, a plaster wall and a tiled cap, a little under the
  // ground so a piece on the slope has no gap below it.
  lanewalls(g, l) {
    for (const [ax, az, bx, bz, y] of l.segs) {
      const L = Math.hypot(bx - ax, bz - az), p = new THREE.Group();
      p.position.set((ax + bx) / 2, y, (az + bz) / 2);
      p.rotation.y = Math.atan2(-(bz - az), bx - ax);
      const len = L + 0.12; // (pieces overlap a little at the joins)
      box(p, len, 0.9, 0.44, 0, 0.05, 0, '#a59d8f'); // granite footing (-0.4 .. 0.5)
      box(p, len, 0.85, 0.34, 0, 0.925, 0, '#ece2cd'); // plaster (chest high: the roofs show over it)
      box(p, len + 0.1, 0.1, 0.58, 0, 1.4, 0, '#3f444b'); // tile eaves
      box(p, len + 0.1, 0.14, 0.26, 0, 1.5, 0, '#2f3338'); // ridge
      g.add(p);
    }
  },
  // All the planters as one landmark (l.items: { x, z, y, kind }, district
  // metres), so they are a few draw calls, not three or four each.
  planters(g, l) {
    for (const p of l.items) {
      const s = new THREE.Group();
      s.position.set(p.x - l.x, p.y - (l.y || 0), p.z - l.z);
      BUILD.planter(s, p);
      g.add(s);
    }
  },
};

// Each builder's boxes merged into a few meshes (fewer draw calls).
export const BUKCHON_BUILD = Object.fromEntries(Object.entries(BUILD).map(([k, f]) => [k, (g, l) => { const t = f(g, l); mergeStatic(g); return t; }]));

// Bukchon's hill (data/bukchon.js ground()): a sloped ground
// and the alleys paved in granite on it. roads: the district's roads (world
// metres), [ox, oz]: its offset. Built with the village, on the first visit.
// Paving, drawn once. 'alley' (Bukchon-ro): across the street (u 0..1),
// asphalt down the middle with a narrow edging of grey setts, 2 m along.
// 'setts' (the lanes): small granite setts with a drain stone each side.
// 'yard': worn granite slabs between the houses, 2.4 m a texture.
const paveCache = {};
function pavingTexture(kind) {
  if (kind in paveCache) return paveCache[kind];
  if (typeof document === 'undefined') return (paveCache[kind] = null);
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const x = c.getContext('2d');
  if (kind === 'alley') {
    x.fillStyle = '#5b5d60'; x.fillRect(0, 0, 128, 128); // asphalt
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 900; k++) { // its grain
      const v = rnd();
      x.fillStyle = v < 0.5 ? 'rgba(40,42,45,0.35)' : 'rgba(150,150,148,0.25)';
      x.fillRect(Math.floor(rnd() * 128), Math.floor(rnd() * 128), 1, 1);
    }
    const E = 12; // the edging: about a tenth of the width on each side
    for (const x0 of [0, 128 - E]) {
      x.fillStyle = '#5f5e5a'; x.fillRect(x0, 0, E, 128); // joints
      const tones = ['#77756f', '#7d7b75', '#73716c', '#7a7872'];
      for (let r = 0; r < 8; r++) { x.fillStyle = tones[(r + (x0 ? 1 : 0)) % 4]; x.fillRect(x0 + 1, r * 16 + 1, E - 2, 14); }
    }
  } else if (kind === 'setts') { // the lanes: small granite setts in courses, a drain stone each side
    x.fillStyle = '#7f7a71'; x.fillRect(0, 0, 128, 128); // joints
    let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const tones = ['#b3ab9d', '#a9a194', '#bdb5a7', '#a39b8e', '#b8b0a2'];
    for (let r = 0; r < 8; r++) {
      const sh = r % 2 ? 9 : 0;
      for (let cx = -sh; cx < 128; cx += 18) {
        x.fillStyle = tones[Math.floor(rnd() * tones.length)];
        x.fillRect(Math.max(10, cx + 1), r * 16 + 1, Math.min(cx + 17, 118) - Math.max(10, cx + 1), 14);
      }
    }
    for (const x0 of [0, 118]) { x.fillStyle = '#8d877c'; x.fillRect(x0, 0, 10, 128); x.fillStyle = '#9a9488'; for (let r = 0; r < 4; r++) x.fillRect(x0 + 1, r * 32 + 1, 8, 30); }
  } else { // between the houses: worn granite slabs, quieter than the lanes
    x.fillStyle = '#9d968a'; x.fillRect(0, 0, 128, 128);
    const tones = ['#b9b1a3', '#b2aa9c', '#bfb7a9', '#aea698'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) {
      x.fillStyle = tones[(r + i) % 4];
      x.fillRect(i * 43 + 1 + (r % 2 ? 20 : 0), r * 32 + 1, 41, 30);
      if (r % 2 && i === 2) x.fillRect(1, r * 32 + 1, 19, 30);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return (paveCache[kind] = t);
}

const LAYER = 0.012; // between two alleys' ribbons where they cross
// The gap between two segments on the map (0 when they cross).
function segGap(a, b, c, d) {
  const pt = (p, q, r) => { const dx = r[0] - q[0], dz = r[1] - q[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / l)) : 0; return Math.hypot(p[0] - q[0] - dx * t, p[1] - q[1] - dz * t); };
  const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  if (side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b)) return 0;
  return Math.min(pt(a, c, d), pt(b, c, d), pt(c, a, b), pt(d, a, b));
}
// Takes the grid cells under each hole out of the hill (geo: its PlaneGeometry,
// nx by nz cells over area) and returns, for each, a patch the size of those
// cells with the hole cut in it, on the hill's ground (points every cell
// along its edge, so it meets the grid without cracks). Exported for tests.
export function cutHoles(geo, holes, [x0, z0, x1, z1], [nx, nz], [ox, oz]) {
  const sx = (x1 - x0) / nx, sz = (z0 - z1) / nz;
  const drop = new Set(), patches = [];
  for (const h of holes) {
    const xs = h.map((p) => p[0] - ox), zs = h.map((p) => p[1] - oz);
    const ia = Math.max(0, Math.floor((Math.min(...xs) - x0) / sx)), ib = Math.min(nx, Math.ceil((Math.max(...xs) - x0) / sx));
    const ja = Math.max(0, Math.floor((Math.min(...zs) - z1) / sz)), jb = Math.min(nz, Math.ceil((Math.max(...zs) - z1) / sz));
    if (ia >= ib || ja >= jb) continue; // (not on the hill)
    for (let j = ja; j < jb; j++) for (let i = ia; i < ib; i++) drop.add(j * nx + i);
    const ring = []; // the cells' outline, a point at every grid line (x, -z: shape space)
    for (let i = ia; i < ib; i++) ring.push([x0 + i * sx, z1 + ja * sz]);
    for (let j = ja; j < jb; j++) ring.push([x0 + ib * sx, z1 + j * sz]);
    for (let i = ib; i > ia; i--) ring.push([x0 + i * sx, z1 + jb * sz]);
    for (let j = jb; j > ja; j--) ring.push([x0 + ia * sx, z1 + j * sz]);
    const shape = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
    shape.holes.push(new THREE.Path(xs.map((x, k) => new THREE.Vector2(x, -zs[k]))));
    const pg = new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2);
    const pos = pg.attributes.position, uv = pg.attributes.uv;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k), z = pos.getZ(k);
      pos.setXYZ(k, x + ox, ground(x, z) + 0.02, z + oz);
      uv.setXY(k, (x + ox) / 2.4, (z + oz) / 2.4);
    }
    pg.computeVertexNormals();
    patches.push(pg);
  }
  if (drop.size) { // (PlaneGeometry: six indices per cell, row by row from the north edge)
    const idx = geo.index.array, keep = [];
    for (let c = 0; c < nx * nz; c++) if (!drop.has(c)) for (let k = 0; k < 6; k++) keep.push(idx[c * 6 + k]);
    geo.setIndex(keep);
  }
  return patches;
}
const WIDE = QUARTER ? 2.5 : 7; // Bukchon-ro, against the lanes
export const LANE_UP = 0.12; // the alleys' paving over the hill's ground (main.js stands you on it)
// holes: subway stairwells (world polygons, core/subway.js holeOf) cut out of
// the hill's paving, as world.js cuts them out of the plain ground; without
// this the paving lies over Anguk Station's exit 2 and hides its steps.
export function buildBukchonHill(roads, [ox, oz], holes = []) {
  const g = new THREE.Group();
  g.name = 'bukchon-hill';
  const [x0, z0, x1, z1] = BUKCHON.area; // (z0: the south edge)
  // One vertex every 3 m (the ground grid is 6 m): close enough to ground()
  // that you stand on what you see.
  const nx = Math.ceil((x1 - x0) / 3), nz = Math.ceil((z0 - z1) / 3);
  const geo = new THREE.PlaneGeometry(x1 - x0, z0 - z1, nx, nz).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (x0 + x1) / 2, z = pos.getZ(i) + (z0 + z1) / 2;
    pos.setXYZ(i, x + ox, ground(x, z) + 0.02, z + oz);
  }
  geo.computeVertexNormals();
  { // the hillside between the houses is paved too (granite slabs, see pavingTexture)
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 2.4 / PEOPLE_K, pos.getZ(i) / 2.4 / PEOPLE_K);
  }
  const earthMat = new THREE.MeshLambertMaterial(pavingTexture('yard') ? { map: pavingTexture('yard') } : { color: '#d8d0c0' });
  for (const patch of cutHoles(geo, holes, [x0, z0, x1, z1], [nx, nz], [ox, oz])) g.add(new THREE.Mesh(patch, earthMat));
  const earth = new THREE.Mesh(geo, earthMat);
  earth.receiveShadow = true;
  g.add(earth);
  // Alleys: ribbons along each footpath, on the slope. Bukchon-ro (the one
  // wide street, with cars in the real one) is asphalt; the lanes are setts.
  // Where two alleys meet, their ribbons overlap, and two sheets at the same
  // height flicker (z-fighting). Each alley gets its own layer, a few mm from
  // any alley it touches (the wider one on top), and a ribbon's pieces
  // alternate by half a layer so they don't flicker at a bend either.
  const lanes = roads.filter((r) => r.k === 'walk').sort((a, b) => a.w - b.w);
  const layer = new Map();
  const touch = (a, b) => {
    const reach = (a.w + b.w) / 2;
    for (let i = 1; i < a.p.length; i++) for (let j = 1; j < b.p.length; j++) if (segGap(a.p[i - 1], a.p[i], b.p[j - 1], b.p[j]) < reach) return true;
    return false;
  };
  for (const r of lanes) {
    const used = new Set(lanes.filter((o) => layer.has(o) && touch(r, o)).map((o) => layer.get(o)));
    let n = 0;
    while (used.has(n)) n++;
    layer.set(r, n);
  }
  for (const [kind, pick] of [['alley', (r) => r.w >= WIDE], ['setts', (r) => r.w < WIDE]]) {
    const pts = [], uvs = [], STEP = 1.5;
    for (const r of roads) {
      if (r.k !== 'walk' || !pick(r)) continue;
      for (let i = 1; i < r.p.length; i++) {
        const up = LANE_UP + layer.get(r) * LAYER + (i % 2) * LAYER / 2;
        const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(len / STEP));
        const px = -(bz - az) / len * r.w / 2, pz = (bx - ax) / len * r.w / 2;
        const along = kind === 'setts' ? r.w / 1.6 : 2 * PEOPLE_K; // (setts: about 30 cm stones whatever the width)
        for (let k = 0; k < n; k++) {
          const quad = [k / n, (k + 1) / n].map((t) => {
            const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
            // (each edge at its own height, so a lane across a slope lies on it; LANE_UP is well above the plain footpath world.js draws at 0.06 on the flat)
            return [[x - px, ground(x - px - ox, z - pz - oz) + up, z - pz], [x + px, ground(x + px - ox, z + pz - oz) + up, z + pz]];
          });
          const [[a, b], [c, d]] = quad;
          pts.push(...a, ...b, ...d, ...a, ...d, ...c);
          const v0 = (k * len) / n / along, v1 = ((k + 1) * len) / n / along;
          uvs.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
        }
      }
    }
    if (!pts.length) continue;
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    rg.computeVertexNormals();
    const tex = pavingTexture(kind);
    const alleys = new THREE.Mesh(rg, new THREE.MeshLambertMaterial(tex ? { map: tex, side: THREE.DoubleSide } : { color: '#8f8c88', side: THREE.DoubleSide }));
    alleys.receiveShadow = true;
    g.add(alleys);
  }
  return g;
}
