// What the places east of Namsan share at the all-1/4 size (?scale=quarter): the
// hills you walk up (`hills` of quarter/places/<id>.json: 'placehill',
// game/nanji-walk.js) a painter for small built things, and bushes and reeds. Loaded with a
// place's own drawing (game/dreamforest-, eungbong-, gwangnaru-grounds.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inPoly, skyparkHeight } from '../core/skypark-ground.js';
import { leafHash } from '../core/season.js';
import { addSnowCover } from '../core/snow-cover.js';
import { woodPatch } from '../core/wood-colors.js';
import { hillGround, hillWays } from './hill-ground.js';

export const pairs = (l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]); return p; };

// The ground's height on a place's hills (0 off them).
export const heightOn = (hills) => (x, z) => { for (const h of hills) { const v = skyparkHeight(h, x - h.x, z - h.z); if (v) return v; } return 0; };

// Trees ([x, z, x, z, ...]) but for those on the hills: a hill's wood is the
// ground's colour (core/wood-colors.js), not trees strewn on it.
export const offHills = (trees, y) => pairs(trees).filter(([x, z]) => y(x, z) < 0.6).flat();

// One merged mesh of painted solids.
export function painter() {
  const list = [], up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion();
  const add = (geo, hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo, c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    g.deleteAttribute('uv');
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    list.push(g);
  };
  return {
    list, add,
    box: (w, h, d, x, y, z, ry, hex) => add(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z), hex),
    slab: (p, y, h, hex) => add(new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), hex),
    rod: (a, b, r, hex) => { // a bar from a to b ([x, y, z])
      dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = dir.length();
      add(new THREE.CylinderGeometry(r, r, l, 5, 1).applyQuaternion(q.setFromUnitVectors(up, dir.divideScalar(l))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
    },
    mesh(name, mat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; },
  };
}

const GRASS = new THREE.Color('#7fae62');
// The hills' ground and ways, as meshes. cell: the grid (m). rocks: outlines of bare rock.
export function hillMeshes(hills, y, { cell = 3, rocks = [] } = {}) {
  const two = (a, b) => [new THREE.Color(a), new THREE.Color(b)], lawn = two('#8dbd6c', '#84b465'), wood = new THREE.Color(), rock = two('#a89f92', '#988f83');
  return hills.flatMap((h) => {
    const W = ([x, z, ...r]) => [h.x + x, h.z + z, ...r], top = h.top.map(W);
    const shade = (x, z) => {
      const two = rocks.some((p) => inPoly(x, z, p)) ? rock : inPoly(x, z, top) ? lawn : null;
      return two ? two[leafHash(Math.round(x / 2), Math.round(z / 2)) > 0.5 ? 1 : 0] : woodPatch(x, z, wood).multiplyScalar(0.85).lerp(GRASS, 0.45); // (no treetops' shade on it here)
    };
    return [hillGround(h, y, cell, shade), ...hillWays({ trails: h.trails.map((t) => ({ ...t, w: t.w * 0.7, p: t.p.map(W) })), topH: h.topH })];
  });
}

// A tuft: six long twigs (or leaves) that arch out and hang. w: a twig's width,
// wide: how far they reach, high: the tuft's height.
function tuft({ w = 0.055, wide = 1, high = 0.5 }) {
  const p = [], n = 6;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (i % 3) * 0.25, r = (0.42 + (i % 4) * 0.09) * wide, h = high * (0.72 + (i % 3) * 0.18), c = Math.cos(a), s = Math.sin(a);
    const at = (d, y, side) => [c * d - s * side, y, s * d + c * side];
    const l = at(0.05, 0, -w / 2), k = at(0.05, 0, w / 2), L = at(r * 0.55, h, -w / 2), K = at(r * 0.55, h, w / 2), tip = at(r, h * (wide < 0.6 ? 1.25 : 0.55), 0);
    p.push(...l, ...k, ...L, ...k, ...K, ...L, ...L, ...K, ...tip);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  // lit from above like the ground: thin blades would else flicker dark and light
  return g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
}

// Bushes or reeds at spots ([x, z, x, z, ...]) as one instanced mesh. tint(h): the colour of one, h: 0-1.
export function tufts(spots, y, { tint, ...shape }) {
  const at = pairs(spots), m = new THREE.InstancedMesh(tuft(shape), addSnowCover(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), at.length), o = new THREE.Object3D();
  at.forEach(([x, z], i) => {
    o.position.set(x, y(x, z) - 0.05, z); o.rotation.y = leafHash(x, z) * 6.28; o.scale.setScalar(0.75 + leafHash(z, x) * 0.6); o.updateMatrix();
    m.setMatrixAt(i, o.matrix); m.setColorAt(i, tint(leafHash(x, z)));
  });
  m.matrixAutoUpdate = false;
  return m;
}
