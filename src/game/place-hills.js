// What the places with hills share at the all-1/4 size (?scale=quarter): the
// hills you walk up (`hills` of quarter/places/<id>.json: 'placehill',
// game/nanji-walk.js) and a painter for small built things. Loaded with a
// place's own drawing (game/dreamforest-grounds.js, eungbong-grounds.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inPoly, skyparkHeight } from '../core/skypark-ground.js';
import { leafHash } from '../core/season.js';
import { hillGround, hillWays } from './hill-ground.js';

export const pairs = (l) => { const p = []; for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]); return p; };

// The ground's height on a place's hills (0 off them).
export const heightOn = (hills) => (x, z) => { for (const h of hills) { const v = skyparkHeight(h, x - h.x, z - h.z); if (v) return v; } return 0; };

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
    rod: (a, b, r, hex) => { // a bar from a to b ([x, y, z])
      dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = dir.length();
      add(new THREE.CylinderGeometry(r, r, l, 5, 1).applyQuaternion(q.setFromUnitVectors(up, dir.divideScalar(l))).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), hex);
    },
    mesh(name, mat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.name = name; m.matrixAutoUpdate = false; m.receiveShadow = true; return m; },
  };
}

// The hills' ground and ways, as meshes. cell: the grid (m). rocks: outlines of bare rock.
export function hillMeshes(hills, y, { cell = 3, rocks = [] } = {}) {
  const two = (a, b) => [new THREE.Color(a), new THREE.Color(b)], lawn = two('#8dbd6c', '#84b465'), slope = two('#7fae62', '#6d9a55'), rock = two('#a89f92', '#988f83');
  return hills.flatMap((h) => {
    const W = ([x, z, ...r]) => [h.x + x, h.z + z, ...r], top = h.top.map(W);
    const shade = (x, z) => (rocks.some((p) => inPoly(x, z, p)) ? rock : inPoly(x, z, top) ? lawn : slope)[leafHash(Math.round(x / 2), Math.round(z / 2)) > 0.5 ? 1 : 0];
    return [hillGround(h, y, cell, shade), ...hillWays({ trails: h.trails.map((t) => ({ ...t, w: t.w * 0.7, p: t.p.map(W) })), topH: h.topH })];
  });
}
