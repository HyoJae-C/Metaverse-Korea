// Seoul Forest's room: the park you go into from its six gates on the street
// (core/seoul-forest-lid.js), laid out as the real one: the main gate and its
// plaza, the Mirror Pond between its metasequoias, the Family Lawn, the lake,
// the ginkgo wood, the deer, the learning park and the wetland, joined into
// one where big roads really cut it. Walks and waters are the real ones at
// 1/4 (data/seoul-forest-plan.js, OpenStreetMap); where things stand follows
// the park's own guide map and an aerial photo. Made up: every single tree
// and flower, the lamps and benches and the gate's sign. The room is in the city's own metres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvasTex } from './three-kit.js';
import { createPlanting, skyDome, paving, grass, rnd } from './garden-kit.js';
import { buildLandmarks } from './landmarks.js';
import { hillY } from './park-art.js';
import { NavGrid } from './nav-grid.js';
import { MIRROR_MAX, createPondMirror } from './pond-mirror.js';
import { makeBooth } from './tandem-booth.js';
import { RACERS, STRIP, makeRacers } from './seoul-forest-racers.js';
import { WALKS as REAL, LAND, LAKE, WETLAND, ECO_POND } from '../data/seoul-forest-plan.js';
import { GATES, inPoly as inside, segDist as segD, edgeDist as edgeD } from './seoul-forest-lid.js';
import { BOOTH, CLEAR, DECKS, GALLERIES, HILL, ITEMS, STAMP, buildForestPlaces, deckRails } from './seoul-forest-places.js';

// The plaza's axis: from the Mirror Pond's middle (t = 0) out to the main gate
// (t = 36); v is across it, to the south.
const A = 0.318, CA = Math.cos(A), SA = Math.sin(A), MID = [-323.5, 9.6];
export const at = (t, v) => [MID[0] + t * CA - v * SA, MID[1] + t * SA + v * CA];
const local = (x, z) => [(x - MID[0]) * CA + (z - MID[1]) * SA, -(x - MID[0]) * SA + (z - MID[1]) * CA];
const PARK = LAND[0], WOODS = LAND.slice(1), PONDS = [LAKE, WETLAND, ECO_POND];
const inPark = (x, z) => inside(x, z, PARK) && !WOODS.some((p) => inside(x, z, p));
const toEdge = (x, z) => Math.min(...LAND.map((p) => edgeD(x, z, p)));
const LAWN = [[-362, -23], [-348, -27], [-338, -26], [-344, -7], [-349, 4.5], [-363, 8], [-365.5, 4], [-370, -4], [-372, -12], [-374, -20], [-370, -25]];
const STAGE = [-368.5, -17];
const LOOK = {
  autumn: { lawn: '#a9bf62', trees: [['#d6502f', '#e2683a', '#b9402b'], ['#f0a23a', '#e88a2c', '#d47822'], ['#f2c838', '#f7da62', '#dfae22'], ['#d29a55', '#e2b06a', '#bb8444'], ['#6c9a4a', '#7fae58', '#5a863f']], meta: ['#dd7a3c', '#ee9850', '#c8672f', '#f3b06a'], ginkgo: ['#f6cb2e', '#ffde5e', '#e8b41e'] },
  green: { lawn: '#83c762', trees: [['#6fb552', '#86c763', '#5aa348'], ['#8cc860', '#a4d873', '#74b652'], ['#5da850', '#79bd5f', '#4a9443'], ['#7cbf58', '#98d06c', '#66ab4a'], ['#4f9a4c', '#66ae58', '#3f863f']], meta: ['#5fa84e', '#79bd5c', '#4b9444', '#8cca68'], ginkgo: ['#94cc58', '#aada70', '#7cb84a'] },
};

// The walks we draw: the real ones, narrow among the flower gardens; the one along the Mirror Pond stands 2.6 m further off, for its width.
const inBeds = (x, z) => { const [t, v] = local(x, z); return t > 6 && t < 36 && v > -19 && v < 20; };
const WALKS = REAL.flatMap(([w, ...c]) => {
  const out = []; let cur = [], beds = 0;
  const end = () => { if (cur.length > 1) out.push([w < 3 && beds === cur.length ? 1.15 : Math.min(w, 3.2), ...cur.flat()]); cur = []; beds = 0; };
  for (let i = 0; i < c.length; i += 2) { let x = c[i], z = c[i + 1];  const [t, v] = local(x, z); if (Math.abs(t) < 12 && v < 1 && v > -3) [x, z] = at(t, -4); if (inBeds(x, z)) beds++; cur.push([x, z]); }
  end();
  return out;
});
// The walks' pieces by 8 m squares, to ask "how far from a walk" quickly (up to 8 m).
const near = new Map();
for (const [w, ...c] of WALKS) for (let i = 2; i < c.length; i += 2) { const s = [w, c[i - 2], c[i - 1], c[i], c[i + 1]], q = (v) => Math.floor(v / 8); for (let X = q(Math.min(s[1], s[3])) - 1; X <= q(Math.max(s[1], s[3])) + 1; X++) for (let Z = q(Math.min(s[2], s[4])) - 1; Z <= q(Math.max(s[2], s[4])) + 1; Z++) { const k = X + ',' + Z; if (!near.has(k)) near.set(k, []); near.get(k).push(s); } }
export const offWalk = (x, z) => { let d = 8; for (const [w, ...s] of near.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []) d = Math.min(d, segD(x, z, ...s) - w / 2); return d; };
const round = (x, z, q, n = 14) => Array.from({ length: n }, (_, k) => [x + Math.cos((k / n) * 6.283) * q, z + Math.sin((k / n) * 6.283) * q]);
const rect = (x, z, w, d, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); };
const clear = (x, z, more) => CLEAR.some(([a, b, q]) => Math.hypot(x - a, z - b) < q + more);
const BRIDGE = [[-388, -1.6], [-371.5, -7.2]]; // over the lake's waist
const offDeck = (x, z) => { let d = segD(x, z, ...BRIDGE[0], ...BRIDGE[1]) - 1.2; for (const p of DECKS) for (let i = 1; i < p.length; i++) d = Math.min(d, segD(x, z, ...p[i - 1], ...p[i]) - 1.4); return d; };
const FAR = 85; // m: trees further than this aren't drawn (the haze is thick there)
const PLAZA = [[8.2, -5.4], [44, -5.4], [44, 5.4], [8.2, 5.4]].map(([t, v]) => at(t, v));

export function buildSeoulForest(store = null, ROOM = null, { season = 'autumn' } = {}) {
  const S = LOOK[season], scene = new THREE.Scene();
  const dome = skyDome(scene, { radius: 170, trees: season === 'autumn' ? '#c9b48e' : '#a9cdb0' }); 
  scene.fog = new THREE.Fog('#e4eff2', 45, FAR + 30); scene.background = new THREE.Color('#bfe3ff');
  const hemi = new THREE.HemisphereLight('#f6fcff', season === 'autumn' ? '#b09a62' : '#8fae6a', 1.8), ambient = new THREE.AmbientLight('#ffffff', 0.2), sun = new THREE.DirectionalLight('#ffe6b8', 1.8);
  sun.position.set(-22, 24, 18); scene.add(hemi, ambient, sun);
  const mesh = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; scene.add(m); return m; };
  const lam = (o) => new THREE.MeshLambertMaterial(o);
  const P = createPlanting(), { add, bar, r } = P;

  // --- Ground, with the Mirror Pond cut out of it -----------------------------------
  const flat = (p, y, hole) => { const s = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))); if (hole) s.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z)))); const g = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0), q = g.attributes.position; for (let i = 0; i < q.count; i++) g.attributes.uv.setXY(i, q.getX(i) / 3, q.getZ(i) / 3); return g; };
  const lawn = grass(S.lawn); lawn.wrapS = lawn.wrapT = THREE.RepeatWrapping;
  const POND = [[-7.6, -2.1], [7.6, -2.1], [7.6, 1.6], [-7.6, 1.6]].map(([t, v]) => at(t, v)); // (OSM: about 13 x 1.9 m; a little wider here, to see the trees in it)
  mesh(flat([[-760, -390], [-60, -390], [-60, 360], [-760, 360]], 0, POND), lam({ map: lawn }));
  const bright = grass(season === 'autumn' ? '#b9c768' : '#98d66e'); bright.wrapS = bright.wrapT = THREE.RepeatWrapping;
  mesh(flat(LAWN, 0.02), lam({ map: bright }));
  const strips = WALKS.map(([w, ...c], n) => { const p = []; for (let i = 0; i < c.length; i += 2) p.push([c[i], c[i + 1]]); const pos = [], uv = [], idx = []; p.forEach(([x, z], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2; const y = 0.03 + (n % 9) * 0.0025; pos.push(x + nx, y, z + nz, x - nx, y, z - nz); uv.push((x + nx) / 3, (z + nz) / 3, (x - nx) / 3, (z - nz) / 3); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; });
  const joints = WALKS.flatMap(([w, ...c]) => { const o = []; for (let i = 0; i < c.length; i += 2) { const g = new THREE.CircleGeometry(w / 2, 10).rotateX(-Math.PI / 2).translate(c[i], 0.029, c[i + 1]), q = g.attributes.position; for (let k = 0; k < q.count; k++) g.attributes.uv.setXY(k, q.getX(k) / 3, q.getZ(k) / 3); o.push(g); } return o; });
  const pave = paving('#efe3cc', '#dccfb4'); pave.wrapS = pave.wrapT = THREE.RepeatWrapping;
  mesh(mergeGeometries([...strips, ...joints]), lam({ map: pave, side: THREE.DoubleSide }));
  const stone = paving('#e2ded6', '#cfcac0'); stone.wrapS = stone.wrapT = THREE.RepeatWrapping;
  mesh(flat(PLAZA, 0.058), lam({ map: stone }));

  // --- The Mirror Pond: the trees beside it, upside down under the water --------------
  const water = mesh(flat(POND, -0.06), new THREE.MeshLambertMaterial({ color: '#5f98ac', transparent: true, opacity: 0.3, depthWrite: false })); water.name = 'water'; water.renderOrder = 3;
  for (const s of [-1, 1]) { const [x, z] = at(0, s * 1.95 - 0.25); add('box', '#d8d3c8', x, 0.05, z, 15.8, 0.16, 0.3, 0, -A); const [ex, ez] = at(s * 7.75, -0.25); add('box', '#d8d3c8', ex, 0.05, ez, 0.3, 0.16, 4.2, 0, -A); }
  const under = dome.clone(); under.scale.y = -1; scene.add(under); // (the sky in the water: hidden by the ground everywhere else)
  const phone = matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4, [mx, mz] = at(0, -0.25);
  const mirror = createPondMirror(scene, { x: mx, z: mz, l: 7.6, w: 1.85, ax: CA, az: SA }, { y: -0.06, max: phone ? MIRROR_MAX.phone : MIRROR_MAX.big }); // (whoever stands by it)
  // A metasequoia: a tall narrow cone of feathery sprays. up = -1: its mirror image.
  const meta = (x, z, h, seed, up = 1) => {
    const R = (k) => rnd(seed, k);
    bar('#7a5240', [x, 0, z], [x, up * h * 0.9, z], 0.17, 'trunk');
    for (let i = 0; i < 66; i++) { const t = i / 66, a = i * 2.4 + R(1) * 6, q = (0.7 + rnd(seed, i + 60) * 0.75) * (1 - t) ** 0.8 + 0.1, s = 1.6 * (1 - t * 0.6); add('feather', S.meta[i % 4], x + Math.cos(a) * q, up * (h * 0.19 + t * h * 0.8), z + Math.sin(a) * q, s, s * 0.85, s, 0, Math.PI / 2 - a, 0, 0.25 + rnd(seed, i) * 0.6); }
  };
  const colliders = [], seats = [], trunks = [];
  let n = 0;
  for (let t = -9; t <= 9.1; t += 2.6) for (const v of [-6.6, 6.4]) {
    const [x, z] = at(t, v); if (offWalk(x, z) < 0.25) continue;
    const h = 8.4 + rnd(n, 2) * 2; meta(x, z, h, n); if (Math.abs(t) < 9) meta(x, z, h, n, -1); trunks.push([x, z, 0.35]); n++;
  }
  // Metasequoia Avenue, along the walk north of the Family Lawn.
  for (let i = 0; i < 21; i++) { const x = -372 + i * 2.6, z = -44.2 + i * 0.76; for (const o of [-3.1, 3.1]) { const X = x - o * 0.28, Z = z + o * 0.96; if (offWalk(X, Z) > 0.25) { meta(X, Z, 9 + rnd(i, o) * 1.8, 100 + n++); trunks.push([X, Z, 0.35]); } } }

  // --- The plaza: fountain, horses, the gate ------------------------------------------
  const jets = []; for (let i = 0; i < 15; i++) jets.push(at(10.8 + (i % 5) * 1.7, -1.9 + Math.floor(i / 5) * 1.9));
  { const [x, z] = at(14.2, 0); add('box', '#bcd3da', x, 0.03, z, 9.2, 0.09, 6, 0, -A); }
  const jet = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.13, 1, 6, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: '#e9f8ff', transparent: true, opacity: 0.72, depthWrite: false }), jets.length), m4 = new THREE.Matrix4(); jet.frustumCulled = false; scene.add(jet);
  let T = 0; const animate = (dt) => { T += dt; jets.forEach(([x, z], i) => { const h = 0.35 + 1.5 * Math.max(0, Math.sin(T * 1.6 + (i % 5) * 0.7 + Math.floor(i / 5) * 1.3)); jet.setMatrixAt(i, m4.makeScale(1, h, 1).setPosition(x, 0.07, z)); }); jet.instanceMatrix.needsUpdate = true; }; animate(0);
  // The racehorses (core/seoul-forest-racers.js) on their strip of grass: tall grasses along its edge, a low rope, lights in the grass.
  const RUN = 24.6, spot = (u, w) => at(RUN + u, w), hl = STRIP.l / 2, hw = STRIP.w / 2;
  mesh(flat([[-hl, -hw], [hl, -hw], [hl, hw], [-hl, hw]].map(([u, w]) => spot(u, w)), 0.066), lam({ map: lawn }));
  { const m = makeRacers(), [x, z] = spot(0, 0); m.position.set(x, 0.07, z); m.rotation.y = -A; scene.add(m); }
  { const posts = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) posts.push([-hl + 0.1 + i * (STRIP.l - 0.2) / 5, s * (hw - 0.1)]);
    const top = ([u, w], y) => { const [x, z] = spot(u, w); return [x, y, z]; }, rope = (a, b) => { const mid = top([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0.36); bar('#e8e2d2', top(a, 0.46), mid, 0.018, 'stem'); bar('#e8e2d2', mid, top(b, 0.46), 0.018, 'stem'); };
    posts.forEach((q, i) => { bar('#7a5f48', top(q, 0), top(q, 0.52), 0.05, 'stem'); if (i > 1) rope(posts[i - 2], q); }); rope(posts[0], posts[1]); rope(posts[10], posts[11]);
    for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, [x, z] = spot(-hl + 0.4 + rnd(i, 81) * (STRIP.l - 0.8), s * (hw - 0.3 - rnd(i, 82) * 0.25)); P.tuft(i % 3 ? 'plumes' : 'daisies', i % 3 ? '#dcc592' : '#ffffff', x, z, i % 3 ? 0.75 : 0.5); }
    for (const [u, w] of [[4.7, -0.7], [1.9, 1.3], [-1.2, -1.5]]) { const [x, z] = spot(u, w); add('box', '#8d9094', x, 0.2, z, 0.34, 0.3, 0.26, 0, -A); } }
  // The gate: a low stone with the park's name either side of the way in.
  const sign = canvasTex(512, 128, (g) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#2f6b3c'; g.textAlign = 'center'; g.font = '700 58px Pretendard, sans-serif'; g.fillText('서울숲', 256, 66); g.font = '600 26px Pretendard, sans-serif'; g.fillText('SEOUL FOREST', 256, 105); });
  for (const s of [-1, 1]) { const [x, z] = at(33.4, s * 7.2), g = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 0.5), [lam({ color: '#cfcabd' }), lam({ color: '#cfcabd' }), lam({ color: '#dcd8cc' }), lam({ color: '#cfcabd' }), lam({ map: sign }), lam({ map: sign })]); g.position.set(x, 0.55, z); g.rotation.y = -A - Math.PI / 2; scene.add(g); colliders.push({ p: rect(x, z, 4.3, 0.6, -A - Math.PI / 2) }); P.bush(...at(33.4, s * 10.2), 1.3, ['#ffb3cd', '#ffd6e4', '#ff94b8'], 'blossoms'); }
  colliders.push({ p: rect(...at(RUN, 0), STRIP.l, STRIP.w, -A), low: true }, { p: rect(...at(0, -0.25), 15.6, 4, -A) });

  // A round-headed tree, no two quite alike. up = -1: its image in the Mirror Pond.
  const leafy = (x, z, h, s, C, k, up = 1) => {
    const R = (j) => rnd(k, j), tall = 0.95 + R(3) * 0.75, lx = (R(4) - 0.5) * 0.5, lz = (R(6) - 0.5) * 0.5, y = h + tall * s * 0.55;
    bar('#6f5a48', [x, 0, z], [x + lx, up * (h + 0.5 * s), z + lz], 0.09 * s + 0.05, 'trunk');
    for (const j of [0, 1]) bar('#6f5a48', [x + lx * 0.6, up * h * 0.72, z + lz * 0.6], [x + Math.cos(R(7) * 6 + j * 3) * s * 0.8, up * (h + 0.6 * s), z + Math.sin(R(7) * 6 + j * 3) * s * 0.8], 0.05 * s, 'trunk');
    add('ball', C[2], x + lx, up * y, z + lz, 1.05 * s, tall * 0.85 * s, 1.05 * s, 0, 0, 0, 0.12);
    if (up > 0) {
      P.crown('clump', C, x + lx, y, z + lz, 1.3 * s, tall * 1.2 * s, 1.3 * s, 34, 1.15 * s, -0.75);
      for (const j of [0, 1]) { const a = R(7) * 6 + j * (2.3 + R(8)), q = (0.75 + R(9 + j) * 0.35) * s; P.crown('clump', C, x + lx + Math.cos(a) * q, y - (0.15 + R(12 + j) * 0.5) * s, z + lz + Math.sin(a) * q, 0.95 * s, 0.75 * s, 0.95 * s, 13, 1.05 * s, -0.6); }
    }
    else for (let i = 0; i < 26; i++) { const a = i * 2.4, u = i / 13 - 1, q = Math.sqrt(1 - u * u) * 1.4 * s; add('clump', C[i % 3], x + lx + Math.cos(a) * q, -y + u * tall * 1.15 * s, z + lz + Math.sin(a) * q, 1.4 * s, 1.4 * s, 1, 0, Math.PI / 2 - a, 0, 0.5); }
  };

  // --- Four flower gardens, north and south of the plaza -------------------------------
  const BEDS = [[[11, -17.5, 21.6, -6.4], 'tulips', ['#ff5a76', '#ffd04a', '#ffffff', '#ff9a56']], [[22.2, -17.5, 33, -6.4], 'daisies', ['#ffc21f', '#ffb000', '#ffd84a']], [[8, 6.4, 18.6, 18.5], 'spikes', ['#8f74e6', '#a98cf0', '#7a63d8']], [[19.4, 6.4, 28.5, 18.5], 'blossoms', ['#7ba2ee', '#9fb8f7', '#b494ec', '#f3a6cf']]];
  BEDS.forEach(([[t0, v0, t1, v1], kind, C], b) => { let i = b * 5000; const step = kind === 'blossoms' ? 1.5 : 0.62; for (let t = t0; t < t1; t += step) for (let v = v0; v < v1; v += step) { i++; const [x, z] = at(t + (rnd(i, 1) - 0.5) * 0.25, v + (rnd(i, 2) - 0.5) * 0.25), d = offWalk(x, z); if (d < (kind === 'blossoms' ? 0.75 : 0.3) || !inPark(x, z)) continue; const c = C[Math.floor((v - v0) / 1.3) % C.length]; if (kind === 'blossoms') P.bush(x, z, 0.95, [c, C[(i + 1) % 4]], 'blossoms'); else P.tuft(kind, c, x, z, kind === 'daisies' ? 1.05 : 0.8); } });

  // --- The lake, a bridge over its waist, the ginkgo wood ------------------------------
  const tex = canvasTex(256, 256, (g) => { g.fillStyle = '#7dc3d6'; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,0.3)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(rnd(i, 2) * 256, rnd(i, 3) * 256, 6 + rnd(i, 4) * 12, 1.2, 0, 0, 7); g.stroke(); } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(0.25, 0.25);
  mesh(flat(LAKE, 0.05), lam({ map: tex })).name = 'water';
  for (const p of PONDS.slice(1)) mesh(flat(p, 0.05), lam({ map: tex })).name = 'water';
  PONDS.forEach((pond, w) => pond.forEach((a, k) => { const b = pond[(k + 1) % pond.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let q = 0; q < l; q += w ? 1.3 : 0.9) { const x = a[0] + (b[0] - a[0]) * q / l, z = a[1] + (b[1] - a[1]) * q / l; if (offDeck(x, z) < 0.4) continue; if (w !== 1 || n % 3 === 0) add('rock', ['#a9a598', '#c0bbad', '#8f8c80'][n % 3], x, 0.05, z, 0.4 + r() * 0.25, 0.2 + r() * 0.12, 0.36, 0, r() * 6, 0, r()); if (n++ % (w === 1 ? 1 : 4) === 0 && offWalk(x, z) > 0.5) P.tuft('plumes', w === 1 && n % 2 ? '#c8b06e' : '#e4d7ae', x, z, w === 1 ? 1.7 : 1.4); } }));
  for (let i = 0; i < 70; i++) { const x = -360 + rnd(i, 71) * 34, z = -152 + rnd(i, 72) * 36; if (inside(x, z, WETLAND) && offDeck(x, z) > 0.5) { if (i % 2) P.tuft('plumes', '#cdb877', x, z, 1.5); else add('pad', '#5f9a48', x, 0.08, z, 1.1, 1, 1.1, 0, r() * 6, 0, 0.6); } }
  { const [a, b] = BRIDGE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = -Math.atan2(b[1] - a[1], b[0] - a[0]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (let q = 0; q < l; q += 0.42) add('box', q % 0.84 < 0.42 ? '#c99b69' : '#b58857', a[0] + ux * q, 0.2, a[1] + uz * q, 0.36, 0.1, 2.4, 0, ry, 0, r()); for (const s of [-1, 1]) { const cx = (a[0] + b[0]) / 2 - uz * s * 1.15, cz = (a[1] + b[1]) / 2 + ux * s * 1.15; add('box', '#8f6a44', cx, 0.98, cz, l, 0.08, 0.09, 0, ry); for (let q = 0; q <= l; q += 1.6) add('box', '#8f6a44', a[0] + ux * q - uz * s * 1.15, 0.58, a[1] + uz * q + ux * s * 1.15, 0.09, 0.8, 0.09, 0, ry); } }
  for (let x = -420; x < -402; x += 3.1) for (let z = -38; z < 14; z += 3.1) { n++; const X = x + (rnd(n, 1) - 0.5) * 1.3, Z = z + (rnd(n, 2) - 0.5) * 1.3; if (offWalk(X, Z) < 0.7 || !inPark(X, Z) || toEdge(X, Z) < 0.8 || clear(X, Z, 0)) continue; const h = 4.6 + rnd(n, 3) * 1.6; bar('#8a7766', [X, 0, Z], [X, h, Z], 0.2, 'trunk'); P.crown('clump', S.ginkgo, X, h, Z, 1.25, 2.1, 1.25, 38, 1.2, -0.8); trunks.push([X, Z, 0.35]); if (season === 'autumn') for (let k = 0; k < 7; k++) add('pad', S.ginkgo[k % 3], X + (r() - 0.5) * 4, 0.085, Z + (r() - 0.5) * 4, 0.24, 1, 0.2, 0, r() * 6, 0, 0.8); }

  // --- The wood round the lawn, and a hedge of trees along the park's edge ---------------
  const wet = (x, z) => PONDS.some((p) => inside(x, z, p) || edgeD(x, z, p) < 1.6);
  const busy = (x, z) => { const [t, v] = local(x, z); return (t > -10 && t < 8 && Math.abs(v) < 8.5) || (t >= 6 && t < 36 && v > -19 && v < 20) || (inside(x, z, LAWN)) || edgeD(x, z, LAWN) < 1.2 || wet(x, z) || clear(x, z, 0) || offDeck(x, z) < 1 || (x < -401 && x > -421 && z > -40 && z < 15) || Math.hypot(x - STAGE[0], z - STAGE[1]) < 6; };
  const woods = [], edge = [];
  const plant = (x, z, gap, big) => { if (woods.some(([a, b]) => Math.hypot(x - a, z - b) < gap) || trunks.some(([a, b]) => Math.hypot(x - a, z - b) < gap * 0.8)) return; const k = woods.length, kind = S.trees[Math.floor(rnd(k, 5) * 5)]; woods.push([x, z]); trunks.push([x, z, 0.35]); const h = (3 + rnd(k, 1) * 1.3) * big, s = (1.25 + rnd(k, 2) * 0.65) * big, [t, v] = local(x, z); leafy(x, z, h, s, kind, k); if (t < -8 && t > -50 && Math.abs(v) < 14) leafy(x, z, h, s, kind, k, -1); if (season === 'autumn' && k % 2) for (let i = 0; i < 9; i++) add('pad', kind[i % 3], x + (r() - 0.5) * 5, 0.085, z + (r() - 0.5) * 5, 0.22, 1, 0.17, 0, r() * 6, 0, 0.7); };
  for (let i = 0; i < 9000; i++) { const x = -549 + rnd(i, 11) * 277, z = -181 + rnd(i, 12) * 331; if (!inPark(x, z) || offWalk(x, z) < 1.7 || busy(x, z)) continue; plant(x, z, x < -425 || z < -105 || z > 62 ? 5.2 : 4.3, 1); }
  // Past the edge: two rows of rounder, simpler trees, all round (and into the woods with no way in).
  LAND.forEach((ring, h) => ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = inPark((a[0] + b[0]) / 2 + nx * 0.6, (a[1] + b[1]) / 2 + nz * 0.6) ? -1 : 1; for (let q = 0; q < l; q += 3.4) for (const out of [2, 5.6]) { const x = a[0] + (b[0] - a[0]) * q / l + nx * out * s, z = a[1] + (b[1] - a[1]) * q / l + nz * out * s; if (GATES.some((g) => Math.hypot(x - g.x + Math.sin(g.ry) * 4, z - g.z + Math.cos(g.ry) * 4) < (g.id === 'main' ? 11 : 6.5)) || inPark(x, z) || edge.some(([c, d]) => Math.hypot(x - c, z - d) < 2.6)) continue; edge.push([x, z]); const i = edge.length, C = S.trees[Math.floor(rnd(i, 5) * 5)], H = 2.4 + rnd(i, 1) * 1.6 + (out > 3 ? 0.8 : 0), w = 1.7 + rnd(i, 2) * 0.6; bar('#6f5a48', [x, 0, z], [x, H, z], 0.17, 'trunk'); add('ball', C[2], x, H + 0.7, z, w * 0.8, w * 0.85, w * 0.8, 0, i, 0, 0.2); P.crown('clump', C, x, H + 0.7, z, w * 0.92, w, w * 0.92, out > 3 ? 14 : 24, 1.5 * w * 0.75, -0.8); } }));
  for (const [x, z] of [[-352, -12], [-358.5, -2.5]]) leafy(x, z, 3.4, 2, S.trees[1], 900 + x), trunks.push([x, z, 0.4]);
  for (let i = 0; i < 2600; i++) { const x = -549 + rnd(i, 21) * 277, z = -181 + rnd(i, 22) * 331, d = offWalk(x, z); if (d < 0.35 || d > 1.3 || busy(x, z) || !inPark(x, z)) continue; P.tuft(['daisies', 'plumes', 'spikes'][i % 3], ['#ffffff', '#e9dcb8', '#a98cf0'][i % 3], x, z, i % 3 === 1 ? 1.2 : 0.7); }

  // --- The Family Lawn's stage (a white canopy), mats, benches, lamps ----------------------
  { const g = new THREE.SphereGeometry(4.6, 18, 6, 0, Math.PI, 0, Math.PI / 2).scale(1, 0.82, 0.9), c = mesh(g, lam({ color: '#fbfbf7', side: THREE.DoubleSide })); c.position.set(STAGE[0], 0.4, STAGE[1]); c.rotation.y = 1.9 + Math.PI; c.updateMatrix(); add('disc', '#d9cbb0', STAGE[0], 0, STAGE[1], 4.8, 0.42, 4.8); colliders.push({ p: round(...STAGE, 4.9) }); }
  const benches = [], lamps = [];
  { let i = 0; for (const [w, ...c] of WALKS) if (w > 2) for (let k = 2; k < c.length; k += 2) { const l = Math.hypot(c[k] - c[k - 2], c[k + 1] - c[k - 1]), nx = -(c[k + 1] - c[k - 1]) / l, nz = (c[k] - c[k - 2]) / l; for (let q = 1; q < l; q += 3) { i++; const s = i % 2 ? 1 : -1, o = w / 2 + 0.55, x = c[k - 2] + (c[k] - c[k - 2]) * q / l + nx * o * s, z = c[k - 1] + (c[k + 1] - c[k - 1]) * q / l + nz * o * s; if (offWalk(x, z) < 0.3 || inBeds(x, z) || !inPark(x, z) || toEdge(x, z) < 1 || clear(x, z, -1.5) || offDeck(x, z) < 0.6 || wet(x, z) || trunks.some(([a, b]) => Math.hypot(a - x, b - z) < 1.3)) continue; if (i % 9 === 0 && !lamps.some(([a, b]) => Math.hypot(a - x, b - z) < 9)) lamps.push([x, z]); else if (i % 11 === 0 && !benches.some(([a, b]) => Math.hypot(a - x, b - z) < 11)) benches.push([x, z, Math.atan2(-nx * s, -nz * s)]); } } }
  for (const [x, z, ry] of benches) { const c = Math.cos(ry), s = Math.sin(ry); add('box', '#c48d57', x, 0.42, z, 1.7, 0.09, 0.5, 0, ry, 0, 0.6); add('box', '#c48d57', x - s * 0.24, 0.74, z - c * 0.24, 1.7, 0.34, 0.07, 0, ry, 0, 0.6); for (const u of [-0.7, 0.7]) add('box', '#5a6a60', x + c * u, 0.21, z - s * u, 0.09, 0.42, 0.44, 0, ry); }
  for (const [x, z, ry] of benches) { colliders.push({ p: rect(x, z, 1.7, 0.5, ry), low: true }); const c = Math.cos(ry), w = Math.sin(ry); for (const u of [-0.42, 0.42]) seats.push({ x: x + c * u, z: z - w * u, ry, stand: [x + c * u + w * 0.8, z - w * u + c * 0.8] }); }
  // Lamps, lit after dark.
  const glow = new THREE.MeshLambertMaterial({ color: '#fff3d6', emissive: '#ffc873', emissiveIntensity: 0 }), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 8, 6), glow, lamps.length), lm = new THREE.Matrix4();
  const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(3.4, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g) => { const c = g.createRadialGradient(64, 64, 0, 64, 64, 64); c.addColorStop(0, 'rgba(255,205,120,0.55)'); c.addColorStop(1, 'rgba(255,205,120,0)'); g.fillStyle = c; g.fillRect(0, 0, 128, 128); }), transparent: true, opacity: 0, depthWrite: false }), lamps.length);
  lamps.forEach(([x, z], k) => { bar('#4c5a52', [x, 0, z], [x, 2.7, z], 0.08); bulbs.setMatrixAt(k, lm.makeTranslation(x, 2.8, z)); pool.setMatrixAt(k, lm.makeTranslation(x, 0.09, z)); });
  bulbs.computeBoundingSphere(); pool.computeBoundingSphere(); pool.visible = false; scene.add(bulbs, pool);
  // The gates from inside: two posts and a beam with the gate's name.
  for (const g of GATES) if (g.id !== 'main') { const c = Math.cos(g.ry), w = Math.sin(g.ry), p = (u) => [g.x - w * 1.2 + c * u, g.z - c * 1.2 - w * u]; for (const u of [-1.7, 1.7]) { bar('#8a6446', [p(u)[0], 0, p(u)[1]], [p(u)[0], 2.9, p(u)[1]], 0.24); P.bush(...p(u * 1.7), 1.1, ['#ff9fc6', '#ffd3e4', '#ffffff'], 'blossoms'); } bar('#8a6446', [p(-2)[0], 2.95, p(-2)[1]], [p(2)[0], 2.95, p(2)[1]], 0.26); const t = canvasTex(512, 96, (q) => { q.fillStyle = '#2f6b3c'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#fff'; q.textAlign = 'center'; q.font = '700 44px Pretendard, "Noto Sans KR", sans-serif'; q.fillText(g.name.ko, 256, 46); q.font = '600 26px sans-serif'; q.fillText(g.name.en, 256, 82); }), b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: t })); b.position.set(p(0)[0] + w * 0.16, 2.55, p(0)[1] + c * 0.16); b.rotation.y = g.ry; scene.add(b); }

  // The home towers behind the main gate and Seongsu's roofs, far off.
  const wall = canvasTex(64, 128, (g) => { g.fillStyle = '#e8edf0'; g.fillRect(0, 0, 64, 128); for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) { g.fillStyle = (x + y) % 5 ? '#9dbccd' : '#c5dae4'; g.fillRect(x * 10.6 + 2, y * 8 + 2, 7.6, 4.6); } }); wall.wrapS = wall.wrapT = THREE.RepeatWrapping;
  const towers = [[-262, -11, 9, 50], [-268, 13, 9, 50], [-232, 62, 14, 18], [-244, 34, 14, 24], [-240, -40, 16, 20], [-262, -66, 18, 13], [-300, -84, 20, 12], [-338, -96, 18, 11]].map(([x, z, w, h]) => { const g = new THREE.BoxGeometry(w, h, w).rotateY(-A).translate(x, h / 2, z); for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * w / 9, g.attributes.uv.getY(i) * h / 22); return g; });
  mesh(mergeGeometries(towers), lam({ map: wall }));

  // Soft shade on the ground under every tree.
  const shadeTex = canvasTex(64, 64, (g) => { const c = g.createRadialGradient(32, 32, 4, 32, 32, 32); c.addColorStop(0, 'rgba(28,52,30,0.42)'); c.addColorStop(0.6, 'rgba(28,52,30,0.26)'); c.addColorStop(1, 'rgba(28,52,30,0)'); g.fillStyle = c; g.fillRect(0, 0, 64, 64); });
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false }), trunks.length + edge.length + RACERS.length), sm = new THREE.Matrix4();
  [...trunks, ...edge, ...RACERS.map(([u, w]) => { const [x, z] = spot(u, w); return [x - 0.4, z - 0.3]; })].forEach(([x, z], i) => { const d = 4.2 + rnd(i, 31) * 1.2; shade.setMatrixAt(i, sm.makeScale(d, 1, d).setPosition(x + 0.4, 0.075, z + 0.3)); });
  shade.renderOrder = 1; scene.add(shade);

  { const b = makeBooth(), s = Math.sin(BOOTH.ry), c = Math.cos(BOOTH.ry), box = (u, w, d, low) => colliders.push({ p: rect(BOOTH.x + u * c, BOOTH.z - u * s, w, d, BOOTH.ry), low }); b.position.set(BOOTH.x, 0, BOOTH.z); b.rotation.y = BOOTH.ry; scene.add(b); box(0, 2.4, 1.8); box(3.1, 2.6, 2.6, true); }
  buildForestPlaces({ scene, P, colliders, ponds: PONDS });
  const stats = P.build(scene, { cell: 32 });
  const art = buildLandmarks(ITEMS, scene);
  // Flowers, rocks and small things aren't drawn from afar, nor anything past the haze.
  const SMALL = /^plants:(tulips|daisies|spikes|plumes|rock|pad|blossoms)/, plants = scene.children.filter((o) => /^plants:/.test(o.name)).map((m) => [m, SMALL.test(m.name) ? 40 : FAR]);
  const cull = (x, z) => { for (const [m, far] of plants) { const s = m.boundingSphere; m.visible = Math.hypot(s.center.x - x, s.center.z - z) < s.radius + far; } art.children.forEach((g, i) => { g.visible = Math.hypot(g.position.x - x, g.position.z - z) < (ITEMS[i]?.type === 'icecream' ? 38 : 75); }); dome.position.set(x, 0, z); under.position.copy(dome.position); dome.updateMatrix(); under.updateMatrix(); };
  cull(GATES[0].x, GATES[0].z);

  // --- What you can't walk through ------------------------------------------------------
  for (const p of LAND) p.forEach((a, k) => { const b = p[(k + 1) % p.length]; colliders.push({ p: rect((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.5, 0.7, -Math.atan2(b[1] - a[1], b[0] - a[0])) }); });
  // (the ponds: along their banks, but where a boardwalk goes over)
  const bank = (p) => p.forEach((a, k) => { const b = p[(k + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 1.2); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (offDeck(x, z) > 0.2) colliders.push({ p: rect(x, z, l / n + 0.1, 0.3, -Math.atan2(b[1] - a[1], b[0] - a[0])), low: true }); } });
  PONDS.forEach(bank);
  // (a boardwalk's rails, where it is over the water)
  for (const [x, z, ry] of deckRails(PONDS)) colliders.push({ p: rect(x, z, 1, 0.12, ry), low: true });
  { const [a, b] = BRIDGE, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; for (const s of [-1, 1]) colliders.push({ p: rect((a[0] + b[0]) / 2 - uz * s * 1.2, (a[1] + b[1]) / 2 + ux * s * 1.2, l, 0.12, -Math.atan2(uz, ux)), low: true }); }
  for (const [x, z, w] of trunks) colliders.push({ p: rect(x, z, w, w, 0), low: true });

  const night = (k) => { glow.emissiveIntensity = k * 1.6; pool.visible = k > 0.05; pool.material.opacity = k; };
  const people = [[17, -3.6, 0.4], [9.4, 3, -1.2], [-9.6, 1.8, 1.9]].map(([t, v, ry]) => { const [x, z] = at(t, v); return { x, z, ry }; }).concat([[-356, 2, 2.6], [-340, -14, -1.5], [-389.6, 9.4, 0.6], [-471, 41.6, -2.4], [-333.6, 33, 1.1], [-371, 73, 2.9], [-360.4, -47.4, 1.3]].map(([x, z, ry]) => ({ x, z, ry })));
  // The way from one place to another in here, along the walks where it can (the guide's line, main.js).
  let grid = null;
  const route = (ax, az, bx, bz) => (grid ||= new NavGrid(colliders.map((q) => q.p), WALKS.map(([w, ...c]) => ({ w, p: c.flatMap((v, i) => (i % 2 ? [] : [[v, c[i + 1]]])) })), { minX: -552, minZ: -184, maxX: -258, maxZ: 182 }, { r: 0.5 })).route(ax, az, bx, bz) || [[ax, az], [bx, bz]];
  return {
    scene, products: [], colliders, seats, clerk: null, trainer: null, barkeep: null, turntable: null, tv: null, room: ROOM, exit: { ...GATES[0] }, noExit: false,
    gates: GATES, stations: { visitors: people }, forest: { items: ITEMS, galleries: GALLERIES, booth: BOOTH, stamp: { id: 'seoul-forest', x: STAMP.at[0], z: STAMP.at[1] }, route, mirror }, tandem: true,
    lawns: [{ x0: -369, x1: -346.5, z0: -20, z1: 3 }], floorAt: (x, z) => hillY([HILL], x, z),
    openSky: { hemi, sun, ambient, dome, night, near: 45, far: FAR + 30, at: (p) => cull(p.x, p.z) },
    animate: (dt) => { animate(dt); art.userData.tick(T); }, plantStats: { ...stats, woods: woods.length, edge: edge.length, metas: trunks.length - woods.length },
  };
}
