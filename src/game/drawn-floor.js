// Feet on what is drawn. The hills, their trails, the Han bridges and a few
// forecourts are drawn from coarser grids, or on slabs, up to half a metre
// off the height they are walked at (their own y(x, z)). Nobody saw that with
// 1.2 m people; the 1/4 people sank to the waist in it (Yozi 2026-12-27:
// "땅에파묻혀"). So near you, what is drawn there is looked up: the highest
// surface facing the sky by the walked height.
//
//   const floor = createDrawnFloor(scene);
//   floor.update(p)        every frame on the street: learns what is near, a little a frame
//   floor.y(x, z, base)    base, or the drawn surface by it
const PLACES = new Set(['north-wall', 'boat-taxi', 'seoul-dal', 'naksan', 'bukhansan-park', 'hyeonchungwon-park', 'bukchon-hill', 'gimpo', 'han-bridges', 'dreamforest', 'eungbong', 'peacehall', 'oksu-park', 'nanji-park', 'park-grounds', 'jamsil', 'namsan-wall', 'namsan-summit', 'seonyudo', 'landmarks']);
const CELL = 6; // m
const NEAR = 60; // m from its box: learnt
const UP = 0.5, DOWN = 0.3; // m: how far off the walked height a surface still is the floor
const SMALL = 0.5, SMALL_UP = 0.2; // m²: a smaller piece (a shrub's top, a bench) is a step only when it is low
const ON_HILL = 0.5; // m: below this the street's own paving is there too, so feet only ever go up
const MAX = 60000; // triangles: a mesh past this is a model, not a floor
const A_FRAME = 4000; // triangles learnt a frame (about 5 ms)
const key = (i, j) => i * 65536 + j;

export function createDrawnFloor(scene) {
  const cells = new Map(); // key -> [ax, ay, az, bx, by, bz, cx, cy, cz, how far up it counts, …] of the triangles over it
  const known = new WeakSet();
  const queue = [];
  let look = 0, at = 0;

  function find(p) {
    for (const g of scene.children) {
      if (!PLACES.has(g.name)) continue;
      g.traverse((o) => {
        const q = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !known.has(o) && o.geometry?.attributes?.position;
        if (!q?.array) return;
        o.updateWorldMatrix(true, false); // (hidden things are not re-placed: core/visible-matrices.js)
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const s = o.geometry.boundingSphere, m = o.matrixWorld, k = m.getMaxScaleOnAxis(), c = s.center.clone().applyMatrix4(m);
        if (Math.hypot(c.x - p.x, c.z - p.z) > s.radius * k + NEAR) return;
        known.add(o);
        if ((o.geometry.index ? o.geometry.index.count : q.count) / 3 <= MAX) queue.push(o);
      });
    }
  }

  // From triangle vertex `from` on; where to go on next frame, or 0 when done.
  function learn(o, from) {
    const pos = o.geometry.attributes.position, ix = o.geometry.index;
    if (!pos.array || (ix && !ix.array)) return 0;
    const all = ix ? ix.count : pos.count, n = Math.min(all, from + A_FRAME * 3);
    const e = o.matrixWorld.elements, v = new Float64Array(10);
    for (let t = from; t + 2 < n; t += 3) {
      for (let k = 0; k < 3; k++) {
        const i = ix ? ix.getX(t + k) : t + k, x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        for (let a = 0; a < 3; a++) v[k * 3 + a] = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a];
      }
      const ux = v[3] - v[0], uy = v[4] - v[1], uz = v[5] - v[2], wx = v[6] - v[0], wy = v[7] - v[1], wz = v[8] - v[2];
      const ny = uz * wx - ux * wz; // (twice its area seen from above; > 0: faces up)
      if (ny < 1e-6 || ny < 0.6 * Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx)) continue;
      v[9] = ny / 2 < SMALL ? SMALL_UP : UP;
      const i0 = Math.floor(Math.min(v[0], v[3], v[6]) / CELL), i1 = Math.floor(Math.max(v[0], v[3], v[6]) / CELL);
      const j0 = Math.floor(Math.min(v[2], v[5], v[8]) / CELL), j1 = Math.floor(Math.max(v[2], v[5], v[8]) / CELL);
      if ((i1 - i0 + 1) * (j1 - j0 + 1) > 8000) continue;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const k = key(i, j);
        let list = cells.get(k);
        if (!list) cells.set(k, (list = []));
        list.push(...v);
      }
    }
    return n < all ? n : 0;
  }

  return {
    update(p) {
      // (small ones share a frame)
      for (let left = A_FRAME; queue.length && left > 0;) {
        const g = queue[0].geometry;
        left -= (g.index ? g.index.count : g.attributes.position.count) / 3 - at / 3;
        at = learn(queue[0], at);
        if (!at) queue.shift();
      }
      if (!queue.length && ++look % 30 === 1) find(p);
    },
    y(x, z, base) {
      const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
      if (!list) return base;
      let top = -Infinity;
      for (let t = 0; t < list.length; t += 10) {
        const ax = list[t], az = list[t + 2], ux = list[t + 3] - ax, uz = list[t + 5] - az, wx = list[t + 6] - ax, wz = list[t + 8] - az;
        const d = ux * wz - uz * wx, dx = x - ax, dz = z - az;
        const u = (dx * wz - dz * wx) / d, w = (ux * dz - uz * dx) / d;
        if (u < 0 || w < 0 || u + w > 1) continue;
        const y = list[t + 1] + u * (list[t + 4] - list[t + 1]) + w * (list[t + 7] - list[t + 1]);
        if (y > top && y <= base + list[t + 9]) top = y;
      }
      return top > base || (base > ON_HILL && !queue.length && top > base - DOWN) ? top : base;
    },
  };
}
