// Builds the 3D street scene from a region's map.json.
import { TRUCK_SPOTS, truckClear } from './bungeo-truck.js';
import { cartClear } from './dalgona-cart.js';
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowAtNight, dimAtNight } from './weather.js';
import { lightSeed } from './night-lights.js';
import { cap, drawShape } from './building-shapes.js';
import { castTypes } from './building-types.js';
import { CUTE, HOME_M, FLAT_ONLY, STEPS, SWEET, cornerCuts, doorsOn, frameRing, roundRing, windowsOf } from './cute.js';
import { GROUND_SHIFT, WINDOWS } from './ground-floors.js';
import { PLAIN, BAY, STOREY, baysOf, storeysOf, roofOf, facadesFor, wallLayer, makeFacadeTextures, useFacades, FRAME_U } from './facades.js';
import { BY_40, QUARTER, TRUNK_K } from './world-scale.js';
import { SEASON, BARE, MIX, leafColor, leafHash, ginkgoColor, barkColor } from './season.js';
import { bareTree, redPine, PIT } from './bare-tree.js';

const GINKGO_STREET = 0.55, GINKGO_PARK = 0.12; // shares of the street and park round trees that are ginkgos
const EVERGREEN_STREET = 0.3, EVERGREEN_PARK = 0.4; // winter: shares of the round trees that are evergreens (pines)
const GINKGO_TRUNK = [1.6, 1.45]; // a ginkgo's trunk against a round tree's: thicker, taller
// Tree heights (Yozi 2026-11-26, map rule 13): a tree is its real height / 4,
// like the buildings (a street tree of 7 to 14 m stands 1.75 to 3.5 m), with
// only the odd big old tree near 4 m. Big parks where the trees are the
// point and few buildings stand near (Seoul Forest, the Han River parks, the Gyeongui Line Forest Park,
// Olympic Park, Yeouido Park, the Grand Park) take real / 2 instead.
// Every tree is sized by its top in metres: TREE_TOP is a round tree's top
// at scale 1 (trunk 1.6 m, crown 1.25 m round at 2.5 m); a pine's top at
// scale 1 is PINE_TOP and a ginkgo's GINKGO_TOP (a ginkgo stands 15% over a
// round tree of the same size, as the tallest street tree in Seoul).
const TREE_TOP = 3.75, PINE_TOP = 4.9 * 1.1, GINKGO_TOP = 5.45, GINKGO_OVER = 1.15;
const roundS = (top) => top / TREE_TOP, pineS = (top) => top / PINE_TOP;
// Small trees keep a fuller crown than a straight shrink would give (a
// young street tree is wide for its height): sideways a tree is s ** 0.6.
const treeWidth = (s) => (s < 1 ? s ** 0.6 : s);
const HALF_TREE_DISTRICTS = new Set(['seongsu', 'olympic-park', 'mangwon', 'banpo-jamwon', 'yeouido', 'grand-park', 'yeonnam']); // (yeonnam: the Gyeongui Line Forest Park, its trees are the point, Yozi 2026-11-26)
const HALF_TREE_MIN_AREA = 2000; // m2: a park this big in those districts is a "big park"
// Districts still on the old tree sizes (none now: the palace grounds draw
// their own trees at real / 4, PR #946, and these follow the same rule).
const OLD_TREE_DISTRICTS = new Set();
const TEMPLE_SCALE = QUARTER ? 0.25 : 0.375; // temples are drawn whole at 37.5% (map rule 10)
// A ginkgo's crown (Yozi 2026-11-20, from a photo of an old ginkgo): a wide,
// lumpy crown of four clumps spreading out over a thick trunk. Four plain
// icosahedra: 80 triangles, the same as a round tree's crown.
function ginkgoCrown() {
  return mergeGeometries([
    [0, 3.0, 0, 1.45, 1.15, 1.0], // the big middle clump
    [1.3, 2.55, 0.4, 1.05, 1.05, 0.9], // spreading out to one side, lower
    [-1.25, 2.65, -0.4, 1.1, 1.05, 0.9], // and the other
    [0.1, 4.3, 0.1, 1.15, 1.0, 0.95], // the top
  ].map(([x, y, z, r, w, h]) => {
    const g = new THREE.IcosahedronGeometry(r, 0);
    g.deleteAttribute('uv');
    g.deleteAttribute('normal');
    const soft = mergeVertices(g); // (shared corners: soft shading like the round trees, not facets)
    soft.computeVertexNormals();
    return soft.scale(w, h, w).rotateY(x * 2).translate(x, y, z);
  }));
}

const ROAD_Y = { walk: 0.06, default: 0.04 };
const RAIL_K = QUARTER ? 0.29 : 1; // (with the size switch: the real viaduct's 10 m at 1/4)
const RAIL_DECK_Y = 9 * RAIL_K; // Line 2 runs on a viaduct through Seongsu

// Low-poly cartoon palette.
export const COLORS = {
  sky: 0xbfe3ff,
  ground: 0xe9e2d0,
  road: 0x8d8a8f,
  roadMajor: 0x7f7c84,
  walk: 0xd8cfc0,
  bike: 0xc0503f, // the Han River bike paths' red asphalt (region.json links with bike: true)
  park: 0x9fd486,
  grass: 0xb4dc93,
  water: 0x7cc4e8,
  plaza: 0xd9d2c4, // stone paving (Gwanghwamun Square)
  sand: 0xe6d6b2, // palace courtyards
  closed: 0xa8a297, // land not built yet, that you can't walk into (region.json "closed"; grey like "coming soon" on the map)
  paving: 0xd6d0c6, // sidewalk paving blocks (보도블럭), drawn with pavingTexture
  stone: 0xdcd6ca, // flagstone paving (박석): Gyeongbokgung's courtyards (drawn with stoneTexture)
  roof: 0xf4efe6,
  rail: 0xb8bcc4,
  railTrack: 0x8a8f99,
};

// At full night the street walls and roofs keep this much of their colour
// (weather.js dimAtNight), so the lit windows stand out.
export const WALL_NIGHT = 0.3;

// Warm, soft pastels for walls, with a matching roof colour for each.
const WALL_TINTS = [
  0xfbe3d3, 0xfff1d0, 0xe3f0f7, 0xefe4f7, 0xe2f2dc, 0xffd9c7,
  0xdfe8f1, 0xfaf3e6, 0xf6dcd2, 0xe9d8c6, 0xd6e4ea, 0xf3e5c8,
];
const ROOF_TINTS = [
  0xe08f78, 0xb7c7a0, 0x8fb0c4, 0xc9a3c9, 0x9cc28a, 0xe8a07f,
  0xa7b5c9, 0xd9c5a3, 0xd49a8a, 0xb8a089, 0x93b3bd, 0xd8b98a,
];

const AREA_Y = [['paving', 0.008], ['plaza', 0.012], ['sand', 0.012], ['stone', 0.012], ['park', 0.02], ['grass', 0.022], ['water', 0.026]];

// The base map's flat colours (water; and parks and woods, which arrive after
// the start: game/base-green.js), one mesh a kind and a 1 km tile.
export function makeBaseAreas(areas, lowSpec = false) {
  const out = [];
  for (const [kind, y] of AREA_Y) {
    for (const list of tiles(areas.filter((a) => a.k === kind), (a) => a.p[0])) {
      const mesh = makeFlatPolys(list.map((a) => a.p), COLORS[kind], y);
      if (!mesh) continue;
      mesh.name = kind;
      mesh.receiveShadow = !lowSpec;
      out.push(mesh);
    }
  }
  return out;
}

export function buildWorld(map, scene, opts = {}) {
  const lowSpec = !!opts.lowSpec;
  const group = new THREE.Group();
  group.name = 'world';

  const bounds = computeBounds(map);
  let obstacles = [], treeSpots = [], ginkgoSpots = [], treeCrowns = [];
  group.add(makeGround(bounds, opts.holes));
  // Land not built yet: one flat grey mesh just over the ground, under
  // everything else (core/districts.js closed).
  // (In tiles: the whole city's grey land in one mesh would be drawn every frame.)
  for (const list of tiles(map.closed || [], (p) => p[0])) {
    const closed = makeFlatPolys(list, COLORS.closed, 0.006);
    if (closed) { closed.name = 'closed'; closed.userData.noSnow = true; group.add(closed); }
  }

  // The base map's rivers (core/districts.js base) cover the whole city: drawn in tiles.
  group.add(...makeBaseAreas(map.areas.filter((a) => a.d === 'base')));

  // Paving first, then lawns and water a hair above so they don't flicker.
  for (const [kind, y] of AREA_Y) {
    const mine = map.areas.filter((a) => a.k === kind && !a.sunk); // sunk: below the street (a stream's water, drawn by core/stream.js)
    const polys = mine.filter((a) => a.d !== 'base').map((a) => a.p);
    const own = map.areas.filter((a) => a.k === kind && !a.sunk && a.holes).flatMap((a) => a.holes); // (an island in a river: holes inside an area)
    const mesh = makeFlatPolys(polys, COLORS[kind], y, own.length ? (opts.holes || []).concat(own) : opts.holes, opts.stairHoles); // (a stairwell in a park cuts the lawn too)
    if (mesh && (kind === 'stone' || kind === 'paving')) {
      const map = kind === 'stone' ? stoneTexture() : pavingTexture();
      if (map) { mesh.material.map = map; mesh.material.color.set(0xffffff); }
    }
    if (mesh) { mesh.name = mesh.name || kind; group.add(mesh); }
  }

  const majors = new Set(['motorway', 'trunk', 'primary', 'secondary']);
  const drawn = map.roads.filter((r) => !r.bridge); // (a Han bridge's stretch over the river is its deck: game/han-bridges.js)
  const roadSets = {
    walk: drawn.filter((r) => r.k === 'walk' && !r.bike),
    bike: drawn.filter((r) => r.bike),
    minor: drawn.filter((r) => r.k !== 'walk' && !majors.has(r.k)),
    major: drawn.filter((r) => majors.has(r.k) && !r.base),
  };
  const roadMesh = (list, color, y) => {
    const m = makeRibbons(list, color, y);
    if (m) {
      m.name = 'roads';
      m.receiveShadow = true;
      group.add(m);
    }
  };
  roadMesh(roadSets.walk, COLORS.walk, ROAD_Y.walk);
  roadMesh(roadSets.bike, COLORS.bike, ROAD_Y.walk + 0.004); // (over the paths that join it)
  roadMesh(roadSets.minor, COLORS.road, ROAD_Y.default);
  roadMesh(roadSets.major, COLORS.roadMajor, ROAD_Y.default + 0.005);
  // The base map's big roads, all over the city: in tiles, with plain joints.
  for (const list of tiles(drawn.filter((r) => majors.has(r.k) && r.base), (r) => r.p[r.p.length >> 1])) roadMesh(list, COLORS.roadMajor, ROAD_Y.default + 0.005);

  castTypes(map.buildings, { roads: map.roads, shops: opts.shops }); // (which type of building each is, before anything asks for its wall)
  const { walls, roofs } = makeBuildings(map.buildings.filter((b) => !b.hanok), lowSpec, {}, QUARTER ? 'big' : 'all'); // (the rest: game/fine-detail.js)
  if (walls) group.add(walls);
  if (roofs) group.add(roofs);
  // (Bukchon's hanok are built when you first walk in: core/enclosure.js, main.js)

  const rail = makeRail(map.rail);
  if (rail) group.add(rail);

  if (opts.collision) {
    // Landmarks with a "clear" radius (a rose garden, benches, sculptures) keep the trees off.
    const clear = (map.landmarks || []).filter((l) => l.clear && Number.isFinite(l.x)).map((l) => [l.x, l.z, l.clear]);
    // A landmark with its own grounds ("site": an outline, e.g. Modumodu Foret's complex) plants its own.
    for (const l of map.landmarks || []) for (const c of l.keepClear || []) clear.push(c); // (and its ways in: [x, z, r] kept open)
    for (const spot of TRUCK_SPOTS) clear.push(truckClear(spot)); // (where the bungeoppang truck parks in the snow: core/bungeo-truck.js)
    clear.push(cartClear()); // (the dalgona handcart by Seongsu Square)
    for (const site of (map.landmarks || []).flatMap((l) => (l.type === 'forestlid' ? l.sites : l.site ? [l.site] : []))) clear.push((x, z, r) => pointInPolygon(x, z, site) || site.some(([sx, sz]) => (x - sx) ** 2 + (z - sz) ** 2 < (r + 2) ** 2));
    // Namsan and the streets up to it (Yozi 2026-11-17: as few trees as can
    // be on the way to its trail): none within 40 m of the hill's foot.
    for (const l of map.landmarks || []) {
      if (l.type !== 'namsan' || !l.rad?.length || !Number.isFinite(l.x)) continue;
      const tx = l.x + (l.px || 0), tz = l.z + (l.pz || 0), n = l.rad.length;
      clear.push((x, z, r) => {
        const a = ((Math.atan2(z - tz, x - tx) / (Math.PI * 2)) % 1 + 1) % 1 * n, i = Math.floor(a), f = a - i;
        const foot = l.rad[i % n] * (1 - f) + l.rad[(i + 1) % n] * f;
        return Math.hypot(x - tx, z - tz) < foot + 40 + r;
      });
    }
    // (None under Banpo Bridge's ramp: at the real 1/4 they came up through its deck.)
    if (QUARTER) for (const l of map.landmarks || []) if (l.type === 'banpobridge' && l.pts) clear.push((x, z, r) => l.pts.some((b, i) => i && edgeDist(x - l.x, z - l.z, [l.pts[i - 1], b]) < l.w / 2 + r));
    // (None along Gyeongnidan-gil, map "gy": the trees stand at y 0 and it is on a slope.)
    const trees = makeStreetTrees(map.roads.filter((r) => !r.gy && !r.hill && !r.base && !r.bridge), opts.collision, lowSpec ? 900 : 2500, map.areas, clear);
    if (trees) { group.add(...trees); obstacles = trees.obstacles; treeSpots = trees.spots; ginkgoSpots = trees.ginkgos; treeCrowns = trees.crowns; }
  }

  // Snow settles on whatever faces the sky (core/snow-cover.js); not on
  // water, and not on tree trunks (only the leafy tops).
  group.traverse((o) => {
    if (o.name === 'trees' && o.material.color?.getHex() !== 0xffffff) o.userData.noSnow = true;
  });

  if (!lowSpec) {
    group.traverse((o) => {
      if (o.isMesh && o.name !== 'ground') o.castShadow = ['walls', 'rail', 'trees'].includes(o.name);
      if (o.isMesh) o.receiveShadow = true;
    });
  }

  scene.add(group);
  return { group, bounds, obstacles, treeSpots, ginkgoSpots, treeCrowns };
}

export function computeBounds(map) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  const eat = (p) => {
    for (const [x, z] of p) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  };
  map.roads.forEach((r) => eat(r.p));
  map.buildings.forEach((b) => eat(b.p));
  if (!Number.isFinite(minX)) return { minX: -300, minZ: -300, maxX: 300, maxZ: 300 };
  return { minX, minZ, maxX, maxZ };
}

// holes: polygons cut out of the ground (subway stairwells you walk down).
function makeGround(b, holes = []) {
  const pad = 400;
  const x0 = b.minX - pad, x1 = b.maxX + pad, z0 = b.minZ - pad, z1 = b.maxZ + pad;
  const shape = toShape([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
  const flat = new THREE.ShapeGeometry(shape);
  flat.rotateX(-Math.PI / 2);
  const geo = splitLongEdges(flat, GROUND_EDGE);
  flat.dispose();
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: COLORS.ground }));
  mesh.name = 'ground';
  mesh.receiveShadow = true;
  return mesh;
}

// The ground is one rectangle over the whole city with holes in it, and the
// triangles joining a hole to a far corner are kilometres long. Across such a
// triangle the depth the GPU works out is off by more than the 2 cm a lawn or
// a pond lies above the ground, so from some spots they vanished under it
// (Hyangwonji from its east bank). So every edge longer than `max` is halved
// until none is left. An edge is split at the same point for both triangles
// on it, so no gaps open.
export const GROUND_EDGE = 800;
export function splitLongEdges(geo, max) {
  const pos = Array.from(geo.attributes.position.array);
  let idx = Array.from(geo.index.array);
  const long = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 2] - pos[b * 3 + 2]) > max;
  for (let pass = 0; pass < 16; pass++) {
    const mids = new Map();
    const mid = (a, b) => {
      if (!long(a, b)) return -1;
      const k = a < b ? a * 1e7 + b : b * 1e7 + a;
      if (!mids.has(k)) {
        mids.set(k, pos.length / 3);
        pos.push((pos[a * 3] + pos[b * 3]) / 2, (pos[a * 3 + 1] + pos[b * 3 + 1]) / 2, (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2);
      }
      return mids.get(k);
    };
    const next = [];
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      const n = (ab >= 0) + (bc >= 0) + (ca >= 0);
      if (!n) next.push(a, b, c);
      else if (n === 3) next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else if (n === 1) {
        if (ab >= 0) next.push(a, ab, c, ab, b, c);
        else if (bc >= 0) next.push(a, b, bc, a, bc, c);
        else next.push(a, b, ca, ca, b, c);
      } else if (ab < 0) next.push(c, ca, bc, a, b, bc, a, bc, ca);
      else if (bc < 0) next.push(a, ab, ca, ab, b, c, ab, c, ca);
      else next.push(b, bc, ab, a, ab, bc, a, bc, c);
    }
    idx = next;
    if (!mids.size) break;
  }
  const out = new THREE.BufferGeometry();
  const count = pos.length / 3, normal = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { normal[i * 3 + 1] = 1; uv[i * 2] = pos[i * 3]; uv[i * 2 + 1] = -pos[i * 3 + 2]; }
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

// Polygon in [x,z] → THREE.Shape in (x, -z) so that rotating the shape
// geometry by -90° about X puts it back on the ground plane at +z.
function toShape(p) {
  return new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
}

// Things spread over the whole city, grouped by the TILE-metre square they
// start in: one mesh a square, so the camera only draws the squares in view.
const TILE = 1000;
function tiles(items, at) {
  const by = new Map();
  for (const it of items) {
    const [x, z] = at(it);
    const k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(it);
  }
  return [...by.values()];
}

export function makeFlatPolys(polys, color, y, holes = [], across = []) {
  if (!polys.length) return null;
  const geos = [];
  for (const p0 of polys) {
    if (p0.length < 3) continue;
    // A hole wholly inside is cut as a hole. A stairwell across the edge
    // (half on a plaza) would be skipped and the paving would cover its
    // steps, so the polygon is cut round it instead (`across`: convex holes).
    let pieces = [p0];
    for (const h of across || []) {
      if (!isConvex(h) || !boxesMeet(h, p0)) continue;
      pieces = pieces.flatMap((p) => {
        const n = h.filter(([x, z]) => pointInPolygon(x, z, p)).length;
        if (n === h.length) return [p];
        if (!n && !p.some(([x, z]) => pointInPolygon(x, z, h))) return [p];
        return minusConvex(p, h);
      });
    }
    for (const p of pieces) {
      const shape = toShape(p);
      for (const h of holes || []) if (h.every(([x, z]) => pointInPolygon(x, z, p))) shape.holes.push(new THREE.Path(h.map(([x, z]) => new THREE.Vector2(x, -z))));
      const g = new THREE.ShapeGeometry(shape);
      g.rotateX(-Math.PI / 2);
      g.translate(0, y, 0);
      geos.push(g);
    }
  }
  if (!geos.length) return null;
  const geo = mergeGeometries(geos);
  geos.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
  mesh.receiveShadow = true;
  return mesh;
}

// Flagstone paving (박석) like a palace courtyard: big pale granite slabs of
// uneven, roughly oblong shapes with darker joints between them. Drawn once
// on a canvas as a tile that repeats every STONE_TILE metres (the shapes'
// UVs are their x/z in metres).
export const STONE_TILE = QUARTER ? 2.6 : 8;
let stoneTex;
export function stoneCells(cols = 6, rows = 9, seed = 7) {
  let r = seed;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const cells = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    cells.push({ x: (i + 0.2 + rand() * 0.6) / cols, y: (j + 0.2 + rand() * 0.6) / rows, tone: rand(), i, j });
  }
  return { cols, rows, cells };
}
function stoneTexture() {
  if (stoneTex !== undefined) return stoneTex;
  if (typeof document === 'undefined') return (stoneTex = null);
  const N = 512, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(N, N), d = img.data;
  const { cols, rows, cells } = stoneCells();
  const at = (i, j) => cells[((j + rows) % rows) * cols + ((i + cols) % cols)];
  let seed = 3;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let py = 0; py < N; py++) {
    const v = py / N, cj = Math.floor(v * rows);
    for (let px = 0; px < N; px++) {
      const u = px / N, ci = Math.floor(u * cols);
      let d1 = Infinity, d2 = Infinity, best = null;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const c = at(ci + di, cj + dj);
        // the cell's point, moved across the tile's edge when it wraps
        const cx = c.x + Math.floor((ci + di) / cols), cy = c.y + Math.floor((cj + dj) / rows);
        const dx = (u - cx) * cols, dy = (v - cy) * rows * 0.75; // slabs a little longer than wide
        const dd = Math.hypot(dx, dy);
        if (dd < d1) { d2 = d1; d1 = dd; best = c; } else if (dd < d2) d2 = dd;
      }
      const edge = d2 - d1; // 0 on a joint
      const base = 206 + best.tone * 26 + (noise() - 0.5) * 14; // pale granite, each slab its own shade
      const k = edge < 0.028 ? 0.66 : edge < 0.06 ? 0.66 + (edge - 0.028) / 0.032 * 0.34 : 1;
      const o = (py * N + px) * 4;
      d[o] = base * k + 4; d[o + 1] = base * k; d[o + 2] = base * k - 8; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  stoneTex = new THREE.CanvasTexture(cv);
  stoneTex.wrapS = stoneTex.wrapT = THREE.RepeatWrapping;
  stoneTex.repeat.set(1 / STONE_TILE, 1 / STONE_TILE);
  stoneTex.colorSpace = THREE.SRGBColorSpace;
  stoneTex.anisotropy = 4;
  return stoneTex;
}

// Sidewalk paving blocks (보도블럭): oblong concrete blocks in courses, half a
// block along from the course before, each its own shade of warm grey with a
// few reddish ones, and a darker joint. A tile that repeats every PAVING_TILE
// metres; a block is 1 x 0.5 m (far bigger than a real one: at 0.5 x 0.25 m
// the joints were too close together from the game's camera, Yozi 2026-12-01).
export const PAVING_TILE = QUARTER ? 1.1 * BY_40 : 4; // (1/4 size: a block 0.28 × 0.14 m, a person's two feet; at 0.47 × 0.24 it was as wide as the body, Yozi 2026-12-26)
let pavingTex;
function pavingTexture() {
  if (pavingTex !== undefined) return pavingTex;
  if (typeof document === 'undefined') return (pavingTex = null);
  const N = 256, COLS = 4, ROWS = 8, cv = document.createElement('canvas');
  cv.width = cv.height = N;
  const g = cv.getContext('2d');
  g.fillStyle = '#b3aca1'; // the joints
  g.fillRect(0, 0, N, N);
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const w = N / COLS, h = N / ROWS;
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const t = rand(), red = rand() < 0.12, v = 206 + t * 18;
    g.fillStyle = red ? `rgb(${v + 6},${v - 12},${v - 22})` : `rgb(${v + 4},${v},${v - 8})`;
    const x = (i + (j % 2) / 2) * w;
    g.fillRect(x + 1.5, j * h + 1.5, w - 3, h - 3);
    if (x + w > N) g.fillRect(x - N + 1.5, j * h + 1.5, w - 3, h - 3); // (the half block that wraps round)
  }
  pavingTex = new THREE.CanvasTexture(cv);
  pavingTex.wrapS = pavingTex.wrapT = THREE.RepeatWrapping;
  pavingTex.repeat.set(1 / PAVING_TILE, 1 / PAVING_TILE);
  pavingTex.colorSpace = THREE.SRGBColorSpace;
  pavingTex.anisotropy = 4;
  return pavingTex;
}

// Road polylines → flat ribbons with round joints.
export function makeRibbons(roads, color, y) {
  if (!roads.length) return null;
  const pos = [];
  const idx = [];
  const JOINT_SEGS = 8;
  const pushV = (x, z) => {
    pos.push(x, y, z);
    return pos.length / 3 - 1;
  };
  // Push a triangle wound counter-clockwise seen from above (front face up).
  const upTri = (a, b, c) => {
    const ax = pos[a * 3], az = pos[a * 3 + 2];
    const cross = (pos[b * 3 + 2] - az) * (pos[c * 3] - ax) - (pos[b * 3] - ax) * (pos[c * 3 + 2] - az);
    if (cross > 0) idx.push(a, b, c); else if (cross < 0) idx.push(a, c, b);
  };
  for (const r of roads) {
    const hw = r.w / 2;
    const p = r.p;
    for (let i = 0; i < p.length - 1; i++) {
      const [x1, z1] = p[i];
      const [x2, z2] = p[i + 1];
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.01) continue;
      const nx = (-dz / len) * hw, nz = (dx / len) * hw;
      const a = pushV(x1 + nx, z1 + nz);
      const b = pushV(x1 - nx, z1 - nz);
      const c = pushV(x2 - nx, z2 - nz);
      const d = pushV(x2 + nx, z2 + nz);
      idx.push(a, d, b, b, d, c);
    }
    // Round caps at each vertex fill the gaps at bends and junctions.
    // (A base road, core/districts.js: round at its two ends only, and one
    // triangle each side at a bend. It has thousands of gentle bends.)
    // squareEnds: no cap at its two ends, so a walk stops square at the road
    // it meets (Cheonggyecheon's bridge walks poked half across
    // Cheonggyecheon-ro: Yozi 2026-12-04).
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i];
      if (r.squareEnds && (i === 0 || i === p.length - 1)) continue;
      if (r.base && i > 0 && i < p.length - 1) {
        const side = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1; return [(-dz / len) * hw, (dx / len) * hw]; };
        const [ax, az] = side(p[i - 1], p[i]), [bx, bz] = side(p[i], p[i + 1]);
        const c = pushV(x, z);
        const l1 = pushV(x + ax, z + az), l2 = pushV(x + bx, z + bz), r1 = pushV(x - ax, z - az), r2 = pushV(x - bx, z - bz);
        // Only the upward-facing winding of each wedge: drawing both (one up,
        // one down) on the same vertices summed their normals to zero, and the
        // bend showed as black streaks that shimmered with the camera.
        upTri(c, l2, l1); upTri(c, r2, r1);
        continue;
      }
      const c = pushV(x, z);
      const first = pos.length / 3;
      for (let s = 0; s < JOINT_SEGS; s++) {
        const ang = (s / JOINT_SEGS) * Math.PI * 2;
        pushV(x + Math.cos(ang) * hw, z + Math.sin(ang) * hw);
      }
      for (let s = 0; s < JOINT_SEGS; s++) {
        idx.push(c, first + ((s + 1) % JOINT_SEGS), first + s);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  // Roads are flat: every normal points straight up.
  const up = new Float32Array(pos.length);
  for (let i = 1; i < up.length; i += 3) up[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(up, 3));
  return new THREE.Mesh(
    geo,
    new THREE.MeshLambertMaterial({ color, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
}

// mats: { walls, roofs } to wear (another call's; game/quarter-fill.js), else its own.
// shops: true if shops' doors may stand on these buildings. part: 'big' (walls
// and roofs) or 'fine' (the small things on them, made only near you:
// game/fine-detail.js), else all. Cute (core/cute.js), 'near' is the big part
// again with its corners round (game/soft-near.js). Every building keeps the
// look it was first given, for its later parts.
const fitBays = (l, cut) => { const n = baysOf(l - Math.min(cut, 0.5)); return n && (l - cut) / n >= 0.5 ? n : baysOf(l - cut); };
export function makeBuildings(buildings, lowSpec = false, mats = {}, part = 'all') {
  const wPos = [], wUv = [], wCol = [], wIdx = [], wKind = [], wLight = [];
  const rPos = [], rIdx = [], rCol = [];
  const wHome = [], rHome = [], homes = new Map(); // (cute: which HOME_M square a corner's building is of: game/split-mesh.js)
  const wBend = new Map(), rBend = new Map(); // (cute: corner -> its own normal, not its face's)
  let small = false;
  const skip = () => (small ? part === 'big' || part === 'near' : part === 'fine');
  const roofCol = new THREE.Color(), faceCol = new THREE.Color();
  const col = new THREE.Color();

  const facades = part === 'near' ? buildings.map((b) => b.look) : facadesFor(buildings), home = CUTE && part === 'big';
  buildings.forEach((b, bi) => {
    if (home) {
      b.look = facades[bi]; b.no = bi;
      const k = Math.floor(b.p[0][0] / HOME_M) + ',' + Math.floor(b.p[0][1] / HOME_M);
      if (!homes.has(k)) homes.set(k, homes.size);
      raise(b, bi);
      while (wHome.length < wPos.length / 3) wHome.push(homes.get(k));
      while (rHome.length < rPos.length / 3) rHome.push(homes.get(k));
    } else raise(b, bi);
  });
  function raise(b, bi) {
    let p = b.p;
    if (part === 'near') b.brims = [];
    if (p.length < 3) return;
    if (b.custom) return; // drawn by its landmark (e.g. Olympic Park Pool); still a wall and a shop front
    // Ensure counter-clockwise (in x,-z) so wall normals face outward.
    if (signedArea(p) < 0) p = [...p].reverse();
    // On a hillside street (b.y: the floor at its door, Gyeongnidan-gil) the
    // walls start lower, at the lowest ground under it (b.y0).
    const base = b.y0 ?? (b.m || 0);
    const top = b.h + (b.y || 0);
    const tint = ((part === 'near' ? b.no : bi) * 7 + p.length) % WALL_TINTS.length;
    col.setHex(WALL_TINTS[tint]);
    roofCol.setHex(ROOF_TINTS[tint]);
    if (b.wall) col.set(b.wall); // (a landmark building in its own stone, e.g. the War Memorial)
    // What its walls are made of (core/facades.js): brick, concrete, glass…
    // in that kind's colours, or the plain pastel wall.
    const { kind, tint: paint } = facades[bi];
    if (kind !== PLAIN) {
      col.setHex(paint);
      roofCol.setHex(roofOf(b, facades[bi]));
    }
    if (b.roof) roofCol.set(b.roof);
    // Whole storeys up a made wall, so no row of windows is cut by the roof.
    const storeys = storeysOf(top - base);
    // b.fl: a building whose real floors are known shows that many rows of
    // windows. The ground floor keeps its height (the doors and signs go by
    // it); the floors above share out the rest.
    const rows = b.fl > 1 && storeys > 1 ? (v) => (v <= 1 ? v : 1 + Math.round(((v - 1) * (b.fl - 1)) / (storeys - 1))) : null;

    // The cute look (core/cute.js): round corners between the walls, lighter
    // towards the roof; and near you the frames of its windows.
    const paintAt = (y) => 0.86 + 0.2 * Math.min(1, (y - base) / Math.max(1, top - base));
    const cuteWall = (ring, y0, y1, v0, v1, own, round = [y1, v1]) => { // (round: how high its corners go; null: they are drawn already)
      const yTop = y1, vTop = v1;
      const put = (x1, z1, x2, z2, u0, u1, layer, light, n1, n2, [y1, v1] = [yTop, vTop]) => {
        const s = wPos.length / 3, lo = paintAt(y0), hi = paintAt(y1);
        wPos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y1, z1); wUv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        for (const k of [lo, lo, hi, hi]) { wCol.push(col.r * k, col.g * k, col.b * k); wKind.push(layer); wLight.push(light); }
        if (n1) { wBend.set(s, n1); wBend.set(s + 1, n2); wBend.set(s + 2, n2); wBend.set(s + 3, n1); }
        wIdx.push(s, s + 1, s + 2, s, s + 2, s + 3);
      };
      const pts = part === 'big' ? [] : roundRing(ring);
      const cuts = SWEET ? cornerCuts(ring) : null, shared = (i, l) => (cuts && l > 0.01 ? fitBays(l, cuts[i] + cuts[(i + 1) % ring.length]) : baysOf(l)); // (l: corner to corner. As many windows far as near)
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], c = pts[(i + 1) % pts.length], len = Math.hypot(c.x - a.x, c.z - a.z);
        if (len < 0.004) continue;
        const o = own?.[a.side], bays = cuts && a.side >= 0 ? shared(a.side, len + cuts[a.side] + cuts[(a.side + 1) % ring.length]) : baysOf(len), layer = o?.layer ?? wallLayer(b, facades[bi], bays);
        if (a.side < 0) { if (round) put(a.x, a.z, c.x, c.z, 0, 0.03, wallLayer(b, facades[bi], 2), 0, [a.nx, 0, a.nz], [c.nx, 0, c.nz], round); continue; }
        put(a.x, a.z, c.x, c.z, o?.u0 ?? 0, o?.u1 ?? (bays || 0.03), layer, lightSeed(b.p[0][0], b.p[0][1], a.side));
      }
      if (part === 'big') for (let i = 0; i < ring.length; i++) { // from afar: the walls alone, corner to corner
        const [x1, z1] = ring[i], [x2, z2] = ring[(i + 1) % ring.length], len = Math.hypot(x2 - x1, z2 - z1), o = own?.[i], bays = shared(i, len);
        if (len > 0.01) put(x1, z1, x2, z2, o?.u0 ?? 0, o?.u1 ?? (bays || 0.03), o?.layer ?? wallLayer(b, facades[bi], bays), lightSeed(b.p[0][0], b.p[0][1], i));
      }
    };
    const frames = (ring, y0, y1, v0, v1, own) => {
      const cut = cornerCuts(ring), high = (y1 - y0) / (v1 - v0);
      for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i], [cx, cz] = ring[(i + 1) % ring.length], l0 = Math.hypot(cx - ax, cz - az);
        if (l0 < 0.5 || (own?.[i]?.u1 < 1)) continue;
        const dx = (cx - ax) / l0, dz = (cz - az) / l0, r0 = cut[i], len = l0 - r0 - cut[(i + 1) % ring.length], u0 = own?.[i]?.u0 ?? 0, n = own?.[i]?.u1 ? own[i].u1 - u0 : SWEET ? fitBays(l0, l0 - len) : baysOf(len);
        if (!n) continue;
        // (a wall up against the next building shows no window, and in a gap too narrow to walk a frame only got before the camera)
        if ([0.4, 1.1].some((o) => { const mx = (ax + cx) / 2 - dz * o, mz = (az + cz) / 2 + dx * o; return buildings.some((q) => q !== b && Math.abs(q.p[0][0] - mx) < 30 && pointInPolygon(mx, mz, q.p)); })) continue;
        const turn = Math.atan2(dx, -dz) + Math.PI, bay = len / n, x0 = ax + dx * r0, z0 = az + dz * r0, ox = -dz, oz = dx, shops = doorsOn(ax, az, cx, cz).map(([t, tall]) => [t - r0, tall]);
        const number = own?.[i]?.layer ?? wallLayer(b, facades[bi], n), layer = number % GROUND_SHIFT, ground = shops.length && number >= GROUND_SHIFT ? WINDOWS : Math.floor(number / GROUND_SHIFT);
        for (let v = Math.ceil(v0 - 0.01); v < Math.min(v1 - 0.01, 4); v++) {
          const onGround = v === 0 && ground > 0;
          if (!onGround && FLAT_ONLY.has(layer)) continue;
          for (const q of windowsOf(layer, onGround ? ground : 0)) {
            if (!onGround && (q.y < 64) === (v % 2 === 0)) continue;
            for (let k = -u0; k < n; k += 2) {
              if (q.x + q.w > (n - k) * 64 || q.x + k * 64 < 0) continue;
              const m0 = ((q.x + k * 64) / 64) * bay, m1 = m0 + (q.w / 64) * bay, y = y0 + (v - v0) * high + ((64 - (q.y % 64) - q.h) / 64) * high;
              if (shops.some(([t, tall]) => (tall || v === 0) && m1 > t - bay / 2 && m0 < t + bay / 2)) continue;
              faceCol.set(q.f);
              for (const [P, N] of frameRing(q, bay, high)) {
                const s = wPos.length / 3; // (on the walls' own mesh, a white spot of it. Its u says which way the wall looks: core/facades.js hides it from behind)
                P.forEach(([mx, my, o], e) => {
                  wPos.push(x0 + dx * (m0 + mx) + ox * o, y + my, z0 + dz * (m0 + mx) + oz * o); wCol.push(faceCol.r, faceCol.g, faceCol.b); wUv.push(FRAME_U + turn, 1.98); wKind.push(PLAIN); wLight.push(0);
                  const w = N[e], l = Math.hypot(...w); wBend.set(s + e, [(dx * w[0] + ox * w[2]) / l, w[1] / l, (dz * w[0] + oz * w[2]) / l]);
                });
                wIdx.push(s, s + 1, s + 2, s, s + 2, s + 3);
              }
            }
          }
        }
      }
    };
    // Strips round a ring, each edge moved out by o and up to y: a soft band. lid: the top closed.
    // Near you its corners are round ('fine'), a little further sharp ('near'): one of the two is
    // drawn at a time (b.brims: which triangles; game/soft-near.js), or the sharp corners stick out.
    const band = (ring, steps, hex, lid) => {
      const up = ((Math.imul(Math.round(b.p[0][0] * 50), 73856093) ^ Math.imul(Math.round(b.p[0][1] * 50), 19349663)) >>> 7) % 16 * 0.004; // (two roofs of one height that touch: never the same plane, or they flicker)
      steps = steps.map(([o, y, k]) => [o, y + up, k]);
      if (part === 'big') { if (lid != null) flat(ring, steps[1][1], lid); return; }
      const near = part === 'near', from = rIdx.length;
      if (part !== 'all') steps = [...steps.slice(near ? 1 : 0, 2), [steps[2][0] - 0.03, steps[2][1], 0.8]]; // (near you closed from below too)
      const pts = roundRing(ring, near ? 0 : STEPS).filter((q, i, all) => q.side < 0 || all.at(i - 1).side < 0 || Math.hypot(q.nx, q.nz) > 1.002), n = pts.length; // (no point on a straight wall)
      if (n < 3) return;
      faceCol.setHex(hex);
      const s = rPos.length / 3;
      for (const [o, y, up] of steps) for (const q of pts) {
        const l = Math.hypot(q.nx, q.nz) || 1, k = Math.hypot(1, up);
        rBend.set(rPos.length / 3, [q.nx / l / k, up / k, q.nz / l / k]); rPos.push(q.x + q.nx * o, y, q.z + q.nz * o); rCol.push(faceCol.r, faceCol.g, faceCol.b);
      }
      for (let e = 0; e + 1 < steps.length; e++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = s + e * n; rIdx.push(a + i, a + j, a + n + j, a + i, a + n + j, a + n + i); }
      if (lid != null) { const [o, y] = steps[steps.length - 1]; lidOf(pts.map((q) => [q.x + q.nx * o, q.z + q.nz * o]), y, lid); }
      if (near) b.brims.push([from, rIdx.length]);
    };
    // (a draft, ?sweet=2) Icing: round drops hanging from a roof's edge, near you only.
    const drips = (ring, y, hex) => {
      if (part !== 'fine' && part !== 'all') return;
      const cut = cornerCuts(ring); faceCol.setHex(hex);
      for (let i = 0; i < ring.length; i++) {
        const [ax, az] = ring[i], [cx, cz] = ring[(i + 1) % ring.length], l = Math.hypot(cx - ax, cz - az), long = l - cut[i] - cut[(i + 1) % ring.length], n = Math.round(long / 0.3);
        if (n < 1 || l < 0.5) continue;
        const dx = (cx - ax) / l, dz = (cz - az) / l, ox = -dz, oz = dx, wide = long / n;
        for (let k = 0; k < n; k++) {
          const m = cut[i] + (k + 0.5) * wide, deep = 0.1 + 0.06 * (((k * 7 + i * 3) % 5) / 4), s = rPos.length / 3, h = wide * 0.47;
          for (const [u, v, o] of [[0, -deep * 0.35, 0.15], [-h, 0, 0.1], [-h * 0.95, -deep * 0.55, 0.05], [-h * 0.5, -deep * 0.95, 0.04], [h * 0.5, -deep * 0.95, 0.04], [h * 0.95, -deep * 0.55, 0.05], [h, 0, 0.1]]) {
            const a = (u / h) * 0.7, c = v < -0.09 ? -0.5 : 0, w = Math.hypot(a, 1, c);
            rBend.set(rPos.length / 3, [(dx * a + ox) / w, c / w, (dz * a + oz) / w]); rPos.push(ax + dx * (m + u) + ox * o, y + v, az + dz * (m + u) + oz * o); rCol.push(faceCol.r, faceCol.g, faceCol.b);
          }
          for (let e = 1; e < 6; e++) rIdx.push(s, s + e, s + e + 1);
          rIdx.push(s, s + 6, s + 1);
        }
      }
    };
    const lidOf = (ring, y, hex) => { const was = small; small = part === 'fine'; flat(ring, y, hex); small = was; };
    // A ring of walls from y0 to y1 (v0…v1: the storeys it shows).
    // own: { side: { layer, u0, u1 } }, the sides that are not the building's usual wall.
    const wall = (ring, y0, y1, sv0, sv1, own, round) => {
      if (CUTE && kind !== PLAIN && part !== 'big' && part !== 'near' && !(rows && sv0 < 1 && sv1 > 1)) frames(ring, y0, y1, rows ? rows(sv0) : sv0, rows ? rows(sv1) : sv1, own);
      if (skip() && !(CUTE && rows && sv0 < 1 && sv1 > 1)) return;
      if (rows && sv0 < 1 && sv1 > 1) { // (the ground floor by itself)
        const y = y0 + ((y1 - y0) * (1 - sv0)) / (sv1 - sv0);
        wall(ring, y0, y, sv0, 1, own, [y1, rows(sv1)]); wall(ring, y, y1, 1, sv1, own, null);
        return;
      }
      if (CUTE && kind !== PLAIN) { cuteWall(ring, y0, y1, rows ? rows(sv0) : sv0, rows ? rows(sv1) : sv1, own, round); return; }
      let u = 0;
      for (let i = 0; i < ring.length; i++) {
        const [x1, z1] = ring[i];
        const [x2, z2] = ring[(i + 1) % ring.length];
        const len = Math.hypot(x2 - x1, z2 - z1);
        if (len < 0.01) continue;
        let v0 = y0 / STOREY, v1 = y1 / STOREY;
        let u0 = u / BAY, u1 = (u + len) / BAY;
        if (kind !== PLAIN) {
          // Whole bays along each wall too (windows centred, none cut at a
          // corner); a wall too short for a window is bare.
          v0 = rows ? rows(sv0) : sv0; v1 = rows ? rows(sv1) : sv1;
          u0 = own?.[i]?.u0 ?? 0; u1 = own?.[i]?.u1 ?? (baysOf(len) || 0.06);
        }
        const s = wPos.length / 3;
        wPos.push(x1, y0, z1, x2, y0, z2, x2, y1, z2, x1, y1, z1);
        wUv.push(u0, v0, u1, v0, u1, v1, u0, v1);
        const layer = own?.[i]?.layer ?? wallLayer(b, facades[bi], baysOf(len));
        const light = lightSeed(b.p[0][0], b.p[0][1], i); // (which of its windows go dark when)
        for (let k = 0; k < 4; k++) { wCol.push(col.r, col.g, col.b); wKind.push(layer); wLight.push(light); }
        wIdx.push(s, s + 1, s + 2, s, s + 2, s + 3);
        u += len;
      }
    };
    // A piece of a wall layer anywhere (a sign: core/type-layers.js): four corners, their uv.
    const quad = (pts, uv, layer, seed) => {
      if (skip()) return;
      const s = wPos.length / 3;
      for (const q of pts) wPos.push(...q);
      wUv.push(...uv);
      const light = seed ?? lightSeed(b.p[0][0], b.p[0][1], 100 + layer * 40 + Math.round(uv[0] * 7 + uv[1] * 12) + Math.round(Math.min(...pts.map((q) => q[1])) * 50) * 1300); // (each sign its own, both faces of one the same)
      for (let k = 0; k < 4; k++) { wCol.push(1, 1, 1); wKind.push(layer); wLight.push(light); }
      wIdx.push(s, s + 1, s + 2, s, s + 2, s + 3);
    };
    // A flat roof or terrace, and any other plain-coloured face (a fan from its first corner).
    const flat = (ring, y, hex) => {
      if (skip()) return;
      const tris = THREE.ShapeUtils.triangulateShape(ring.map(([x, z]) => new THREE.Vector2(x, -z)), []);
      const s = rPos.length / 3;
      faceCol.setHex(hex);
      for (const [x, z] of ring) { rPos.push(x, y, z); rCol.push(faceCol.r, faceCol.g, faceCol.b); }
      for (const [a, bb, c] of tris) rIdx.push(s + a, s + c, s + bb);
    };
    const face = (pts, hex) => {
      if (skip()) return;
      const s = rPos.length / 3;
      faceCol.setHex(hex);
      for (const [x, y, z] of pts) { rPos.push(x, y, z); rCol.push(faceCol.r, faceCol.g, faceCol.b); }
      // (wound so that a lid or a slope faces the sky: the snow settles by the normal)
      const [a, b2, c] = pts, up = (b2[2] - a[2]) * (c[0] - a[0]) - (b2[0] - a[0]) * (c[2] - a[2]) >= 0;
      for (let i = 2; i < pts.length; i++) rIdx.push(s, up ? s + i - 1 : s + i, up ? s + i : s + i - 1);
    };
    // Its roof line, stair tower, water tank… (core/building-shapes.js), or the plain box.
    if (kind !== PLAIN && drawShape({ plain: part === 'big', wall, flat, face, quad, band, drips, bend: rBend, count: () => rPos.length / 3, small: () => small && !skip(), at: b.p[0], fine: (on) => { small = on; } }, b, p, facades[bi], base, top, col.getHex(), roofCol.getHex(), !!mats.walls && !mats.shops)) return; // (mats: the buildings between the districts, where no shop stands)
    wall(p, base, top, 0, storeys);
    if (CUTE && kind !== PLAIN) cap({ band, drips }, p, top, col.getHex(), roofCol.getHex()); else flat(p, top, roofCol.getHex());
  }
  const bend = (g, by) => { // (and each such face wound the way its normals look)
    if (!by.size) return;
    const n = g.attributes.normal, ix = g.index;
    for (let t = 0; t < ix.count; t += 3) {
      const i = ix.getX(t), v = by.get(i);
      if (v && n.getX(i) * v[0] + n.getY(i) * v[1] + n.getZ(i) * v[2] < 0) { const k = ix.getX(t + 1); ix.setX(t + 1, ix.getX(t + 2)); ix.setX(t + 2, k); }
    }
    for (const [i, v] of by) n.setXYZ(i, ...v);
  };

  let walls = null, roofs = null;
  if (wPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(wPos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(wUv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(wCol, 3));
    g.setAttribute('facade', new THREE.Uint8BufferAttribute(wKind, 1));
    g.setAttribute('light', new THREE.Uint8BufferAttribute(wLight, 1));
    g.setIndex(wIdx);
    g.computeVertexNormals();
    bend(g, wBend);
    if (home) { g.setAttribute('home', new THREE.BufferAttribute(new Uint16Array(wHome), 1)); g.userData.homes = [...homes.keys()]; }
    const wallMat = mats.walls || useFacades(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff }), makeFacadeTextures(lowSpec ? 128 : 256));
    if (!mats.walls) { glowAtNight(wallMat, 0.85); dimAtNight(wallMat, WALL_NIGHT); }
    walls = new THREE.Mesh(g, wallMat);
    walls.name = 'walls';
  }
  if (rPos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(rCol, 3));
    g.setIndex(rIdx);
    g.computeVertexNormals();
    bend(g, rBend);
    if (home) { g.setAttribute('home', new THREE.BufferAttribute(new Uint16Array(rHome), 1)); g.userData.homes = [...homes.keys()]; }
    const roofMat = mats.roofs || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    if (!mats.roofs) dimAtNight(roofMat, WALL_NIGHT);
    roofs = new THREE.Mesh(g, roofMat);
    roofs.name = 'roofs';
  }
  return { walls, roofs };
}

// Signed area in (x, -z) space; positive = counter-clockwise.
export function signedArea(p) {
  let a = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, z1] = p[i];
    const [x2, z2] = p[(i + 1) % p.length];
    a += x1 * -z2 - x2 * -z1;
  }
  return a / 2;
}

// Elevated rail: a deck on pillars. Ground-level rail: just the track bed.
const PILLAR_GAP = 30 * RAIL_K;
function makeRail(rails) {
  if (!rails.length) return null;
  const geos = [];
  const deckW = 9 * RAIL_K;
  for (const r of rails) {
    const y = r.e ? RAIL_DECK_Y : 0.08;
    let sinceLastPillar = Infinity;
    for (let i = 0; i < r.p.length - 1; i++) {
      const [x1, z1] = r.p[i];
      const [x2, z2] = r.p[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.01) continue;
      const deck = new THREE.BoxGeometry(len + 0.5, r.e ? 1.2 * RAIL_K : 0.15, r.e ? deckW : 4);
      deck.rotateY(-Math.atan2(z2 - z1, x2 - x1));
      deck.translate((x1 + x2) / 2, y, (z1 + z2) / 2);
      geos.push(deck);
      if (r.e) {
        // Pillars roughly every 30 m (closer with the size switch).
        let d = PILLAR_GAP - Math.min(sinceLastPillar, PILLAR_GAP);
        while (d <= len) {
          const t = d / len;
          const px = x1 + (x2 - x1) * t, pz = z1 + (z2 - z1) * t;
          const pillar = new THREE.CylinderGeometry(0.9 * RAIL_K, 1.1 * RAIL_K, RAIL_DECK_Y, 8);
          pillar.translate(px, RAIL_DECK_Y / 2 - 0.6 * RAIL_K, pz);
          geos.push(pillar);
          d += PILLAR_GAP;
        }
        sinceLastPillar = len - (d - PILLAR_GAP);
      }
    }
  }
  if (!geos.length) return null;
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const geo = mergeGeometries(nonIndexed.map((g) => {
    g.deleteAttribute('uv');
    return g;
  }));
  geos.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: COLORS.rail }));
  mesh.name = 'rail';
  return mesh;
}

// A pointed evergreen's three tiers.
export function pineCrown() {
  return mergeGeometries([
    new THREE.ConeGeometry(1.35, 2.2, 7).translate(0, 2.1, 0),
    new THREE.ConeGeometry(1.0, 1.9, 7).translate(0, 3.2, 0),
    new THREE.ConeGeometry(0.62, 1.4, 7).translate(0, 4.2, 0),
  ].map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
}

// Decorative round street trees along the edges of vehicle roads, and a
// loose grove in parks marked "trees" (e.g. Seoul Forest): round trees big
// and small, tall pointed ones, and bushes in between. These are scenery,
// not map data: placed where nothing else is in the way (clear: [x, z, r] or (x, z, r) => inside,
// circles kept free, e.g. a rose garden).
function makeStreetTrees(roads, collision, max, areas = [], clear = []) {
  const onRoad = QUARTER ? roadFinder(roads) : (x, z, pad) => onAnyRoad(roads, x, z, pad); // (the real streets are many)
  const spots = []; // [x, z, scale, colour, ginkgo, old] round trees
  const pines = []; // [x, z, scale, null, false, old] pointed trees (parks)
  const bushes = []; // [x, z, scale] (parks)
  const hash = (x, z) => { const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h); };
  const isClear = (x, z, r) => clear.every((c) => (typeof c === 'function' ? !c(x, z, r) : (x - c[0]) ** 2 + (z - c[1]) ** 2 > (c[2] + r) ** 2)); // (a function: inside an outline, e.g. Namsan's foot)
  // Wooded parks: a jittered grid, ~12 m apart, off the paths.
  const PARK = 12;
  // Round crowns in the parks: mostly green, some ginkgo yellow.
  const parkGreens = [0x8fcf7a, 0x7cc46e, 0xa3d98a, 0x95c97d, 0x6fb85f].map((h) => new THREE.Color(h));
  const yellows = [0xf2c94c, 0xe8b730, 0xf5d76e].map((h) => new THREE.Color(h));
  // (In autumn, core/season.js: the parks are the most colourful. h is
  // hashed again, as callers pass the same h that picked pine or not.)
  const crownColor = (h) => (SEASON === 'autumn' ? leafColor(parkGreens[Math.floor(h * 1000) % parkGreens.length], leafHash(h * 7.13), MIX.park)
    : h < 0.22 ? yellows[Math.floor(h * 100) % yellows.length] : parkGreens[Math.floor(h * 1000) % parkGreens.length]);
  for (const a of areas) {
    if (!a.trees) continue;
    const xs = a.p.map((q) => q[0]), zs = a.p.map((q) => q[1]);
    // div: real metres to game metres for this park's trees (rule 13 above);
    // old: a district still on the old sizes.
    const old = OLD_TREE_DISTRICTS.has(a.d);
    // (A temple wood, its low beds and clumps (Bongeunsa) take the temple's
    // own scale, 37.5%, so they keep their size against its halls: rule 11.)
    const div = a.dense || a.trees === 'low' || a.trees === 'clump' ? 1 / TEMPLE_SCALE
      : a.trees === true && HALF_TREE_DISTRICTS.has(a.d) && polyArea(a.p) >= HALF_TREE_MIN_AREA ? 2 : 4;
    const pushRound = (x, z, oldS, real, c) => spots.push([x, z, old ? oldS : roundS(real / div), c, false, old]);
    const pushPine = (x, z, oldS, real) => pines.push([x, z, old ? oldS : pineS(real / div), null, false, old]);
    if (a.trees === 'clump') {
      // A clump of trees in a temple yard (Bongeunsa): one big tree, smaller
      // ones round it, bushes at the edge. The clump is its own blocker.
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, r = (Math.max(...xs) - Math.min(...xs)) / 2, h = hash(cx, cz);
      pushRound(cx, cz, 2.2 + h * 0.7, 14 + h * 3, crownColor(h)); // (the big one: real 14 to 17 m)
      const n = 3 + Math.floor(h * 2);
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2 + h * 6, k = hash(cx + i, cz - i);
        const x = cx + Math.cos(t) * r * 0.62, z = cz + Math.sin(t) * r * 0.62;
        if (k < 0.3) pushPine(x, z, 1.2 + k, 8 + k * 12); else pushRound(x, z, 1.1 + k * 0.6, 7 + k * 5, crownColor(k));
        bushes.push([cx + Math.cos(t + 0.5) * r * 0.85, cz + Math.sin(t + 0.5) * r * 0.85, 0.7 + k * 0.4]);
      }
      continue;
    }
    if (a.trees === 'low') {
      // A low planting (Bongeunsa inside its wall): bushes packed close and
      // a few small round trees, nothing much over 3 m, so the city shows
      // over it. The bed is a blocker of its own, so no collision check.
      const G = 1.7;
      for (let x = Math.min(...xs) + G / 2; x < Math.max(...xs); x += G) {
        for (let z = Math.min(...zs) + G / 2; z < Math.max(...zs); z += G) {
          const h = hash(x, z), h2 = hash(z, x), px = x + (h - 0.5) * G * 0.6, pz = z + (h2 - 0.5) * G * 0.6;
          if (!pointInPolygon(px, pz, a.p) || onRoad(px, pz)) continue;
          if (h2 < 0.2 && edgeDist(px, pz, a.p) > 1 && isClear(px, pz, 1)) pushRound(px, pz, 0.62 + h * 0.2, 5 + h * 3.5, crownColor(h)); // (real 5 to 8.5 m)
          else if (isClear(px, pz, 0.7)) bushes.push([px, pz, 0.85 + h * 0.5]);
        }
      }
      continue;
    }
    // The edge of the wood: two rows of big trees just inside its outline.
    for (const [inset, gap] of [[3.5, 6.5], [9, 8]]) {
      for (let i = 0; i < a.p.length; i++) {
        const [x1, z1] = a.p[i], [x2, z2] = a.p[(i + 1) % a.p.length];
        const len = Math.hypot(x2 - x1, z2 - z1);
        if (len < 1) continue;
        const ux = (x2 - x1) / len, uz = (z2 - z1) / len;
        for (let d = gap / 2; d < len; d += gap) {
          for (const side of [1, -1]) { // (inside is whichever side is in the polygon)
            const h = hash(x1 + d, z1 + inset), h2 = hash(z1 + d * 1.3, x1 + inset);
            const px = x1 + ux * d - uz * inset * side + (h - 0.5) * 2, pz = z1 + uz * d + ux * inset * side + (h2 - 0.5) * 2;
            if (!pointInPolygon(px, pz, a.p) || edgeDist(px, pz, a.p) < inset - 2.5) continue;
            // (real: big parks' edge trees 14 to 20 m, smaller parks' 11 to 16 m)
            const pine = h2 < 0.3, real = div === 2 ? 14 + h * 6 : 11 + h * 5;
            const s = old ? (pine ? 2.2 + h * 1.0 : 2.3 + h * 1.1) : pine ? pineS(real / div) : roundS(real / div);
            if (isClear(px, pz, 0.9 * s) && !collision.blocked(px, pz, 1.2) && !onRoad(px, pz, 2)) (pine ? pines : spots).push([px, pz, s, pine ? null : crownColor(h2), false, old]);
          }
        }
      }
    }
    const step = a.dense ? 5 : PARK; // (dense: a small temple wood, filled close, Yozi 2026-11-15)
    for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) {
      for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) {
        if (spots.length + pines.length >= max * 0.7) break; // (Seoul Forest alone takes ~1,700 on a computer)
        const h = hash(x, z), h2 = hash(z, x);
        if (edgeDist(x, z, a.p) < (a.dense ? 2.5 : 12)) continue; // (the edge rows are there)
        const jx = (h - 0.5) * step * 0.7, jz = (((h * 7) % 1 + 1) % 1 - 0.5) * step * 0.7;
        const px = x + jx, pz = z + jz;
        // Sizes from a young tree to a big old one, most of them small; about
        // one in four pointed. (Real: big parks' round 8 to 20 m, pines 10 to
        // 19 m; smaller parks' round 6 to 15 m, pines 7 to 14 m.)
        const pine = h2 < 0.26, u = pine ? (h2 * 13) % 1 : ((h2 * 17) % 1) ** 1.3;
        const real = div === 2 ? (pine ? 10 + u * 9 : 8 + u * 12) : pine ? 7 + u * 7 : 6 + u * 9;
        const s = old ? (pine ? 1.3 + u * 1.2 : 1.1 + u * 1.8) : pine ? pineS(real / div) : roundS(real / div);
        const r = 0.9 * Math.max(s, treeWidth(s));
        if (pointInPolygon(px, pz, a.p) && isClear(px, pz, r) && !collision.blocked(px, pz, r) && !onRoad(px, pz, r - 0.6)) {
          (pine ? pines : spots).push([px, pz, s, pine ? null : crownColor(hash(px, pz)), false, old]);
        }
        // A bush or two between the trees.
        for (let k = 0; k < 2; k++) {
          const bx = x + ((h * (31 + k * 17)) % 1 - 0.5) * step, bz = z + ((h2 * (23 + k * 11)) % 1 - 0.5) * step;
          const bs = 0.5 + ((h * (5 + k)) % 1) * 0.6;
          if (pointInPolygon(bx, bz, a.p) && isClear(bx, bz, bs) && !collision.blocked(bx, bz, bs) && !onRoad(bx, bz)) bushes.push([bx, bz, bs]);
        }
      }
    }
  }
  const parkRound = spots.length; // (street trees come after the park's)
  // (With the size switch the streets are real ones at 1/4, a big one about
  // 3 m wide: trees along those, half as far apart, close to the kerb.)
  const SPACING = QUARTER && max > 1000 ? 7 : 14, WIDE = QUARTER ? 2.5 : 6, KERB = QUARTER ? 0.35 : 1.2, ROOM = QUARTER ? 0.45 : 1.4;
  if (QUARTER) max = 9000; // (drawn by 80 m tiles, the near ones only)
  // Where two streets meet or run side by side, their rows don't grow into
  // each other: a street tree keeps this far from the ones already there.
  const APART = QUARTER ? 2 : 5, near = new Map(), cellOf = (v) => Math.floor(v / APART);
  const crowded = (x, z) => {
    const cx = cellOf(x), cz = cellOf(z);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (near.get(`${cx + i},${cz + j}`)?.some((t) => Math.hypot(t[0] - x, t[1] - z) < APART)) return true;
    const key = `${cx},${cz}`;
    if (!near.has(key)) near.set(key, []);
    near.get(key).push([x, z]);
    return false;
  };
  for (const r of roads) {
    if (r.k === 'walk' || r.k === 'service' || r.w < WIDE || r.slope) continue;
    const off = r.w / 2 + KERB;
    let carry = SPACING / 2;
    for (let i = 0; i < r.p.length - 1 && spots.length < max; i++) {
      const [x1, z1] = r.p[i];
      const [x2, z2] = r.p[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.01) continue;
      const ux = (x2 - x1) / len, uz = (z2 - z1) / len;
      let d = carry;
      for (; d < len; d += SPACING) {
        for (const side of [1, -1]) {
          const x = x1 + ux * d - uz * off * side;
          const z = z1 + uz * d + ux * off * side;
          if (!collision.blocked(x, z, ROOM) && !onRoad(x, z) && isClear(x, z, ROOM) && !crowded(x, z)) {
            // (rule 13: real 7 to 14 m, most near 9; the old trees were 3.2 to 4.5 m)
            const old = OLD_TREE_DISTRICTS.has(r.d);
            spots.push([x, z, old ? 0.85 + ((spots.length * 37) % 10) / 25 : roundS((7 + hash(z, x) ** 1.4 * 7) / 4), null, false, old]);
          }
        }
      }
      carry = d - len;
    }
  }
  if (!spots.length && !pines.length) return null;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const greens = [0x8fcf7a, 0x7cc46e, 0xa3d98a, 0x95c97d].map((h) => new THREE.Color(h));
  const bushGreens = [0x7fbf68, 0x6db35c, 0x93c97a].map((h) => new THREE.Color(h));
  // The season's colours (core/season.js): street trees and bushes take
  // theirs here; the parks' round trees picked theirs above.
  // Ginkgos (은행나무), the most common street tree in Seoul: a taller,
  // slimmer crown of their own, bright yellow in autumn. About half the
  // street trees, and a few in the parks.
  spots.forEach((t, i) => {
    t[4] = leafHash(t[0] * 1.7, t[1] * 0.3) < (i < parkRound ? GINKGO_PARK : GINKGO_STREET);
    if (t[4] && !t[5]) t[2] *= (TREE_TOP * GINKGO_OVER) / GINKGO_TOP; // (a ginkgo the size its height says)
    if (t[4]) t[3] = ginkgoColor(greens[i % greens.length], leafHash(t[0], t[1]));
    else if (!t[3]) t[3] = leafColor(greens[i % greens.length], leafHash(t[0], t[1]), MIX.street);
    if (BARE) t[3] = barkColor(leafHash(t[1], t[0])); // (winter: bare branches, core/bare-tree.js)
  });
  bushes.forEach((b, i) => { b[3] = leafColor(bushGreens[i % bushGreens.length], leafHash(b[0], b[1]), MIX.bush); });
  const out = [];
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0xa47a55 });
  const tint = new THREE.MeshLambertMaterial({ color: 0xffffff });
  // instanced(list, geometry, material, colours?)
  const instanced = (list, geo, material, colors, yScale = 1, trunkFat = false) => {
    const mesh = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach(([x, z, s], i) => {
      q.setFromAxisAngle(up, i * 1.7);
      const k = trunkFat && list[i][4] ? GINKGO_TRUNK : null; // (a ginkgo's trunk: the same mesh, thicker and taller)
      const w = list[i][5] === false ? treeWidth(s) : s; // (rule-13 trees: fuller when small)
      m.compose(pos.set(x, BARE && inPark.has(list[i]) ? -PIT * s : 0, z), q, k ? sc.set(w * k[0], s * k[1], w * k[0]) : sc.set(w, s * yScale, w));
      mesh.setMatrixAt(i, m);
      if (colors) mesh.setColorAt(i, list[i][3] || colors[i % colors.length]);
    });
    mesh.name = 'trees';
    mesh.castShadow = true;
    out.push(mesh);
  };
  // Winter (Yozi 2026-12-04: the bare city looked too bleak): some of the
  // round trees are evergreens instead, drawn as pines the same height, more
  // in the parks. Ginkgos all stand bare.
  const inPark = new Set(spots.slice(0, parkRound));
  const evergreen = new Set(BARE ? spots.filter((t, i) => !t[4] && leafHash(t[1] * 0.61, t[0] * 1.3) < (i < parkRound ? EVERGREEN_PARK : EVERGREEN_STREET)) : []);
  for (const t of evergreen) pines.push([t[0], t[1], (t[2] * TREE_TOP) / PINE_TOP, null, false, t[5], !inPark.has(t)]); // (last: a red pine, on the streets)
  const leafy = evergreen.size ? spots.filter((t) => !evergreen.has(t)) : spots;
  const round = leafy.filter((t) => !t[4]), ginkgos = leafy.filter((t) => t[4]);
  // One trunk mesh for every leafy tree (ginkgos' scaled up per instance),
  // so the ginkgos add only their crowns' draw calls.
  // (In winter a tree is one mesh, trunk and all: core/bare-tree.js.)
  if (BARE) {
    const wood = new THREE.MeshLambertMaterial({ vertexColors: true });
    if (round.length) instanced(round, bareTree('round'), wood, greens);
    if (ginkgos.length) instanced(ginkgos, bareTree('ginkgo'), wood, greens);
    const red = pines.filter((t) => t[6]);
    if (red.length) instanced(red, redPine(), wood, null);
  } else {
    if (leafy.length) instanced(leafy, new THREE.CylinderGeometry(0.16 * TRUNK_K, 0.22 * TRUNK_K, 1.6, 6).translate(0, 0.8, 0), trunkMat, null, 1, true);
    if (round.length) instanced(round, new THREE.IcosahedronGeometry(1.25, 1).translate(0, 2.5, 0), tint, greens);
    if (ginkgos.length) instanced(ginkgos, ginkgoCrown(), tint, greens);
  }
  const pointed = pines.filter((t) => !t[6]);
  if (pointed.length) {
    instanced(pointed, new THREE.CylinderGeometry(0.14 * TRUNK_K, 0.2 * TRUNK_K, 1.2, 6).translate(0, 0.6, 0), trunkMat);
    instanced(pointed, pineCrown(), tint, [0x5f9e5a, 0x6fae62, 0x4f8f4f].map((h) => new THREE.Color(h)), 1.1);
  }
  if (bushes.length) instanced(bushes, new THREE.IcosahedronGeometry(0.8, 1).translate(0, 0.5, 0), tint, bushGreens, 0.8);
  // What stands on the park lawns, for things put down on the grass (picnic
  // mats): [x, z, r] trunks and bushes.
  out.spots = spots.map(([x, z]) => [x, z]); // every leafy tree, for posters
  // Every leafy tree's crown as drawn, for hanging things on (game/xmas-trees.js):
  // [x, z, width, height scale, turn, 'round' | 'ginkgo', in a park].
  const crownOf = (kind) => (t, i) => [t[0], t[1], t[5] === false ? treeWidth(t[2]) : t[2], t[2], i * 1.7, kind, inPark.has(t)];
  out.crowns = [...round.map(crownOf('round')), ...ginkgos.map(crownOf('ginkgo'))];
  out.ginkgos = ginkgos.map(([x, z, sz]) => [x, z, sz]); // for shaking and their fallen nuts (game/ginkgo.js)
  out.obstacles = [...spots.slice(0, parkRound).map(([x, z, s]) => [x, z, 0.35 * s]), ...pines.map(([x, z, s]) => [x, z, 0.5 * s]), ...bushes.map(([x, z, s]) => [x, z, 0.75 * s])];
  return out;
}

// Distance from (x, z) to the nearest side of polygon p.
function edgeDist(x, z, p) {
  let best = Infinity;
  for (let i = 0; i < p.length; i++) {
    const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % p.length];
    const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
    best = Math.min(best, Math.hypot(x1 + t * dx - x, z1 + t * dz - z));
  }
  return best;
}

function boxesMeet(a, b) {
  const box = (p) => p.reduce((m, [x, z]) => [Math.min(m[0], x), Math.min(m[1], z), Math.max(m[2], x), Math.max(m[3], z)], [Infinity, Infinity, -Infinity, -Infinity]);
  const [a0, a1, a2, a3] = box(a), [b0, b1, b2, b3] = box(b);
  return a0 <= b2 && b0 <= a2 && a1 <= b3 && b1 <= a3;
}
// Is a polygon convex (a stairwell's rectangle)?
function isConvex(p) {
  let sign = 0;
  for (let i = 0; i < p.length; i++) {
    const [a, b, c] = [p[i], p[(i + 1) % p.length], p[(i + 2) % p.length]];
    const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cr) < 1e-9) continue;
    if (sign && Math.sign(cr) !== sign) return false;
    sign = Math.sign(cr);
  }
  return sign !== 0;
}
// Keep the part of polygon p on one side of the line a→b (keep > 0: left).
function clipHalf(p, a, b, keep) {
  const side = ([x, z]) => keep * ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]));
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const P = p[i], Q = p[(i + 1) % p.length], sp = side(P), sq = side(Q);
    if (sp >= 0) out.push(P);
    if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
  }
  return out;
}
const polyArea = (p) => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
// Polygon p minus convex polygon h, as pieces that don't overlap: the part
// outside h's first edge, then (inside it) outside the second, and so on.
export function minusConvex(p, h) {
  let o = 0;
  for (let i = 0; i < h.length; i++) { const q = h[i], r = h[(i + 1) % h.length]; o += q[0] * r[1] - r[0] * q[1]; }
  const inSide = o > 0 ? 1 : -1; // h's inside is left of its edges when counter-clockwise (x, z)
  const pieces = [];
  let rest = p;
  for (let i = 0; i < h.length && rest.length >= 3; i++) {
    const a = h[i], b = h[(i + 1) % h.length];
    const out = clipHalf(rest, a, b, -inSide);
    if (out.length >= 3 && polyArea(out) > 1e-4) pieces.push(out);
    rest = clipHalf(rest, a, b, inSide);
  }
  return pieces;
}

function pointInPolygon(x, z, p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// The same question asked thousands of times (street trees, lamps) of the
// thousands of streets there are with the size switch: only the streets in
// the square around (x, z) are looked at. pad: at most 3 m.
export function roadFinder(roads, cell = 40) {
  const cells = new Map();
  for (const r of roads) {
    const hw = r.w / 2 + Math.max(3, r.clear || 0);
    for (let i = 0; i < r.p.length - 1; i++) {
      const [x1, z1] = r.p[i], [x2, z2] = r.p[i + 1], one = { ...r, p: [r.p[i], r.p[i + 1]] };
      const at = (v) => Math.floor(v / cell);
      for (let a = at(Math.min(x1, x2) - hw); a <= at(Math.max(x1, x2) + hw); a++) for (let c = at(Math.min(z1, z2) - hw); c <= at(Math.max(z1, z2) + hw); c++) {
        const k = a + ',' + c;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(one);
      }
    }
  }
  return (x, z, pad) => onAnyRoad(cells.get(Math.floor(x / cell) + ',' + Math.floor(z / cell)) || [], x, z, pad);
}
export function onAnyRoad(roads, x, z, pad = 0.3) {
  for (const r of roads) {
    const hw = r.w / 2 + Math.max(0.3, pad, r.clear || 0); // clear: an avenue's own trees line it, keep the others back
    for (let i = 0; i < r.p.length - 1; i++) {
      const [x1, z1] = r.p[i];
      const [x2, z2] = r.p[i + 1];
      if (Math.min(x1, x2) - hw > x || Math.max(x1, x2) + hw < x) continue;
      if (Math.min(z1, z2) - hw > z || Math.max(z1, z2) + hw < z) continue;
      const dx = x2 - x1, dz = z2 - z1;
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2));
      if ((x1 + t * dx - x) ** 2 + (z1 + t * dz - z) ** 2 < hw * hw) return true;
    }
  }
  return false;
}
