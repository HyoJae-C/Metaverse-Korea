// Walking routes that never go through walls: a 1 m grid of the open ground
// (buildings, rivers and walls ruled out, with room for a person's width),
// searched with A*. Cells on or next to a street cost less, so the route
// still follows the streets the way people walk, and only leaves them for
// the last few metres to a door or across a square.
//
// The grid is built once from the collision map. A route is planned once per
// destination and re-planned only when the player wanders off it.

import { distSqToSeg, pointInPoly } from './collision.js';

const SQ2 = Math.SQRT2;
const ROAD_COST = 1, OPEN_COST = 1.7;

export class NavGrid {
  // polys: wall footprints ([[x, z], ...]); r: a person's radius. roads:
  // map roads ({ p, w }). bounds: { minX, minZ, maxX, maxZ }.
  // decks: bridge decks ([[x, z], ...]) that are open ground over whatever
  // wall (a river) lies under them.
  constructor(polys, roads, bounds, { cell = 1, r = 0.45, decks = [] } = {}) {
    this.cell = cell;
    this.x0 = Math.floor(bounds.minX) - 2;
    this.z0 = Math.floor(bounds.minZ) - 2;
    this.w = Math.ceil((bounds.maxX - this.x0) / cell) + 3;
    this.h = Math.ceil((bounds.maxZ - this.z0) / cell) + 3;
    const N = this.w * this.h;
    this.cost = new Float32Array(N).fill(OPEN_COST); // 0 = blocked
    this.r = r;
    this.at = new Map(); // (cells of a hill's ways: where the way itself is)
    this.walls(polys);
    const xs = [], gz1 = this.z0 + this.h * cell;
    for (const p of decks) {
      let minZ = Infinity, maxZ = -Infinity;
      for (const [, z] of p) { minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
      if (maxZ < this.z0 || minZ > gz1) continue;
      for (let j = Math.max(0, this._j(minZ)); j <= Math.min(this.h - 1, this._j(maxZ)); j++) {
        const z = this.z0 + (j + 0.5) * cell;
        xs.length = 0;
        for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
          const [xi, zi] = p[a], [xj, zj] = p[b];
          if (zi > z !== zj > z) xs.push(((xj - xi) * (z - zi)) / (zj - zi) + xi);
        }
        xs.sort((u, v) => u - v);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          // (a person's width in from each edge, so the route keeps off the rail)
          const i0 = Math.max(0, Math.ceil((xs[k] + r - this.x0) / cell - 0.5)), i1 = Math.min(this.w - 1, Math.ceil((xs[k + 1] - r - this.x0) / cell - 0.5) - 1);
          for (let i = i0; i <= i1; i++) this.cost[j * this.w + i] = OPEN_COST;
        }
      }
    }
    this.roads(roads);
    this.g = new Float32Array(N);
    this.from = new Int32Array(N);
    this.stamp = new Uint32Array(N);
    this.closed = new Uint32Array(N);
    this.run = 0;
  }

  // Rules out the cells in or near walls; more can come later (core/nav-window.js).
  walls(polys) {
    // Each wall: fill the cells whose centre is inside it row by row (the
    // same even-odd rule as pointInPoly), then the cells within a person's
    // radius of each edge. Checking every cell of a wall's bounding box
    // against every edge took over a minute on phones for the long river
    // outlines (hundreds of corners, a kilometre across).
    const { cell, r } = this, r2 = r * r, xs = [];
    // (The grid may be a window on a much bigger map, core/nav-window.js:
    // walls and roads wholly outside it are skipped.)
    const gx1 = this.x0 + this.w * cell, gz1 = this.z0 + this.h * cell;
    for (const p of polys) {
      let minZ = Infinity, maxZ = -Infinity, minX = Infinity, maxX = -Infinity;
      for (const [x, z] of p) { minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
      if (maxX < this.x0 - 2 || minX > gx1 + 2 || maxZ < this.z0 - 2 || minZ > gz1 + 2) continue;
      const j0 = Math.max(0, this._j(minZ)), j1 = Math.min(this.h - 1, this._j(maxZ));
      for (let j = j0; j <= j1; j++) {
        const z = this.z0 + (j + 0.5) * cell;
        xs.length = 0;
        for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
          const [xi, zi] = p[a], [xj, zj] = p[b];
          if (zi > z !== zj > z) xs.push(((xj - xi) * (z - zi)) / (zj - zi) + xi);
        }
        xs.sort((u, v) => u - v);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          // centres x with xs[k] <= x < xs[k + 1]
          const i0 = Math.max(0, Math.ceil((xs[k] - this.x0) / cell - 0.5));
          const i1 = Math.min(this.w - 1, Math.ceil((xs[k + 1] - this.x0) / cell - 0.5) - 1);
          for (let i = i0; i <= i1; i++) this.cost[j * this.w + i] = 0;
        }
      }
      // Walk along each edge and rule out the cells near it.
      const R = Math.floor(1 + r / cell); // (a centre within r of the edge is no more cells than this from one of its steps)
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
        const A = p[b], B = p[a];
        if (Math.max(A[0], B[0]) < this.x0 - 2 || Math.min(A[0], B[0]) > gx1 + 2 || Math.max(A[1], B[1]) < this.z0 - 2 || Math.min(A[1], B[1]) > gz1 + 2) continue;
        const n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / cell));
        for (let s = 0; s <= n; s++) {
          const ci = this._i(A[0] + ((B[0] - A[0]) * s) / n), cj = this._j(A[1] + ((B[1] - A[1]) * s) / n);
          for (let j = Math.max(0, cj - R); j <= Math.min(this.h - 1, cj + R); j++) {
            for (let i = Math.max(0, ci - R); i <= Math.min(this.w - 1, ci + R); i++) {
              const id = j * this.w + i;
              if (this.cost[id] && distSqToSeg(this.x0 + (i + 0.5) * cell, this.z0 + (j + 0.5) * cell, A, B) < r2) this.cost[id] = 0;
            }
          }
        }
      }
    }
  }

  // Hills you walk up (game/nanji-walk.js): their level tops and their ways up
  // are open though the hill is a wall. The ways are narrower than a cell, so
  // the cells their middle line runs through are opened, side by side with no
  // corner step (a corner step needs both its neighbours open), and a route
  // goes by the line itself there, not by the cells' middles (this.at: the
  // middle may be off the way, in the slope). free(x, z):
  // nobody's wall there (a house on a top, the slope between two turns of a way).
  hills(tops, ways, free) {
    this.free = free;
    const { cell } = this, gx1 = this.x0 + this.w * cell, gz1 = this.z0 + this.h * cell;
    const open = (i, j, on) => {
      const id = j * this.w + i;
      if (i < 0 || j < 0 || i >= this.w || j >= this.h || this.cost[id]) return;
      this.cost[id] = OPEN_COST;
      if (on) this.at.set(id, on);
    };
    for (const p of tops) {
      const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
      for (let j = Math.max(0, this._j(Math.min(...zs))); j <= Math.min(this.h - 1, this._j(Math.max(...zs))); j++) {
        for (let i = Math.max(0, this._i(Math.min(...xs))); i <= Math.min(this.w - 1, this._i(Math.max(...xs))); i++) {
          const x = this.x0 + (i + 0.5) * cell, z = this.z0 + (j + 0.5) * cell;
          if (pointInPoly(x, z, p) && free(x, z)) open(i, j);
        }
      }
    }
    for (const p of ways) for (let k = 1; k < p.length; k++) {
      const [x1, z1] = p[k - 1], [x2, z2] = p[k];
      if (Math.max(x1, x2) < this.x0 || Math.min(x1, x2) > gx1 || Math.max(z1, z2) < this.z0 || Math.min(z1, z2) > gz1) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.1));
      let li = null, lj = null;
      for (let s = 0; s <= n; s++) {
        const x = x1 + ((x2 - x1) * s) / n, z = z1 + ((z2 - z1) * s) / n, i = this._i(x), j = this._j(z);
        if ((i === li && j === lj) || !free(x, z)) continue;
        if (li != null && i !== li && j !== lj) open(li, j, [x, z]);
        open(i, j, [x, z]); li = i; lj = j;
      }
    }
  }

  // Cells on a street cost less.
  roads(roads) {
    const { cell } = this, gx1 = this.x0 + this.w * cell, gz1 = this.z0 + this.h * cell;
    for (const r of roads || []) {
      const half = Math.max(1.5, (r.w || 6) / 2);
      for (let k = 1; k < r.p.length; k++) {
        const [x1, z1] = r.p[k - 1], [x2, z2] = r.p[k];
        if (Math.max(x1, x2) < this.x0 - half || Math.min(x1, x2) > gx1 + half || Math.max(z1, z2) < this.z0 - half || Math.min(z1, z2) > gz1 + half) continue;
        const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / (cell * 0.5));
        for (let s = 0; s <= n; s++) {
          const x = x1 + ((x2 - x1) * s) / n, z = z1 + ((z2 - z1) * s) / n;
          const ci = this._i(x), cj = this._j(z), rad = Math.ceil(half / cell);
          for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
            const i = ci + di, j = cj + dj;
            if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue;
            const id = j * this.w + i;
            if (this.cost[id] && Math.hypot(di, dj) * cell <= half) this.cost[id] = ROAD_COST;
          }
        }
      }
    }
  }

  _i(x) { return Math.floor((x - this.x0) / this.cell); }
  _j(z) { return Math.floor((z - this.z0) / this.cell); }
  _x(id) { return this.at.get(id)?.[0] ?? this.x0 + ((id % this.w) + 0.5) * this.cell; }
  _z(id) { return this.at.get(id)?.[1] ?? this.z0 + (Math.floor(id / this.w) + 0.5) * this.cell; }
  // Is (x, z) on the grid at all? (A window grid, core/nav-window.js, covers
  // only part of the map.)
  inside(x, z) {
    const i = this._i(x), j = this._j(z);
    return i >= 0 && j >= 0 && i < this.w && j < this.h;
  }
  open(x, z) {
    const i = this._i(x), j = this._j(z);
    return i >= 0 && j >= 0 && i < this.w && j < this.h && this.cost[j * this.w + i] > 0;
  }

  // The nearest open cell to (x, z), searching outwards up to `max` metres.
  nearestOpen(x, z, max = 12) {
    const ci = this._i(x), cj = this._j(z);
    const R = Math.ceil(max / this.cell);
    for (let r = 0; r <= R; r++) {
      let best = -1, bd = Infinity;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= this.w || j >= this.h || !this.cost[j * this.w + i]) continue;
        const d = di * di + dj * dj;
        if (d < bd) { bd = d; best = j * this.w + i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }

  // Polyline [[x, z], ...] from a to b around every wall, or null when b
  // can't be reached (or the search gives up after `limit` cells).
  route(ax, az, bx, bz, limit = 600000) {
    const s = this.nearestOpen(ax, az), e = this.nearestOpen(bx, bz);
    if (s < 0 || e < 0) return null;
    // A far place the search gave up on is not searched again for 10 s: the
    // guide re-plans every half second while you walk off its line, and
    // a search that runs to the limit (about 0.4 s on a laptop) each time
    // stalled phones and made them hot.
    const now = performance.now();
    if (this.miss && this.miss.e === e && this.miss.until > now) return null;
    const ids = this._search(s, e, limit);
    if (!ids) { this.miss = { e, until: now + 10000 }; return null; }
    const cells = this._pull(ids), pts = cells.map((id) => [this._x(id), this._z(id)]);
    pts[0] = [ax, az];
    const out = this._simplify(pts, cells.map((id) => this.at.has(id)));
    // End at the real destination when it's a step away (a door in a wall).
    const last = out[out.length - 1];
    if (Math.hypot(bx - last[0], bz - last[1]) < 3) out.push([bx, bz]);
    return out;
  }

  _search(s, e, limit) {
    const { w, cost, g, from, stamp, closed, at } = this;
    const run = ++this.run;
    const ex = e % w, ez = Math.floor(e / w);
    const h = (id) => {
      const dx = Math.abs((id % w) - ex), dz = Math.abs(Math.floor(id / w) - ez);
      return (Math.max(dx, dz) + (SQ2 - 1) * Math.min(dx, dz)) * ROAD_COST;
    };
    const heap = new MinHeap();
    stamp[s] = run; g[s] = 0; from[s] = -1;
    heap.push(h(s), s);
    let seen = 0;
    while (heap.size) {
      const cur = heap.pop();
      if (closed[cur] === run) continue;
      if (cur === e) break;
      closed[cur] = run;
      if (++seen > limit) return null;
      const ci = cur % w, cj = Math.floor(cur / w);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= w || j >= this.h) continue;
        const nb = j * w + i;
        if (!cost[nb]) continue;
        // No cutting a corner between two walls.
        if (di && dj && (!cost[cj * w + i] || !cost[j * w + ci])) continue;
        if ((at.has(cur) || at.has(nb)) && !this._joined(cur, nb)) continue;
        const ng = g[cur] + (di && dj ? SQ2 : 1) * (cost[cur] + cost[nb]) / 2;
        if (stamp[nb] !== run || ng < g[nb]) {
          stamp[nb] = run; g[nb] = ng; from[nb] = cur;
          heap.push(ng + h(nb), nb);
        }
      }
    }
    if (stamp[e] !== run) return null;
    const path = [e];
    while (path[path.length - 1] !== s) path.push(from[path[path.length - 1]]);
    return path.reverse();
  }

  // Can you step from one cell to the next where one is a hill's way? (Two
  // turns of a way can lie in cells side by side, with the slope between.)
  _joined(a, b) {
    const x = this._x(a), z = this._z(a), dx = this._x(b) - x, dz = this._z(b) - z, n = Math.ceil(Math.hypot(dx, dz) / 0.25);
    for (let k = 1; k < n; k++) if (!this.free(x + (dx * k) / n, z + (dz * k) / n)) return false;
    return true;
  }

  // True when the straight line a-b crosses only open cells.
  clear(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (this.cell * 0.4));
    for (let k = 0; k <= n; k++) {
      if (!this.open(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
    }
    return true;
  }

  // Straighten the cell-by-cell path: from each kept cell, jump to the
  // farthest later cell that a straight line reaches over open ground no
  // dearer than the path itself took (so a street stretch stays on the
  // street). A* on a grid has many equally short paths across a wide street,
  // and on a street that isn't square to the grid it picked one that
  // stair-stepped from side to side: the guide arrows zigzagged.
  _pull(ids, reach = 160) {
    const out = [ids[0]];
    let a = 0;
    while (a < ids.length - 1) {
      let best = a + 1, top = this.cost[ids[a]];
      for (let b = a + 1; b < ids.length && b - a <= reach; b++) {
        if (b > a + 1 && this.at.has(ids[b - 1])) break; // (a hill's way is followed, not cut short)
        top = Math.max(top, this.cost[ids[b]]);
        if (!this._lineUnder(ids[a], ids[b], top)) break;
        best = b;
      }
      out.push(ids[best]);
      a = best;
    }
    return out;
  }

  // True when the straight line between two cells crosses only open cells
  // that cost at most `top`.
  _lineUnder(a, b, top) {
    const { w, cost } = this;
    const ai = a % w, aj = Math.floor(a / w), bi = b % w, bj = Math.floor(b / w);
    const n = Math.ceil(Math.hypot(bi - ai, bj - aj) / 0.4);
    for (let k = 1; k < n; k++) {
      const i = Math.floor(ai + 0.5 + ((bi - ai) * k) / n), j = Math.floor(aj + 0.5 + ((bj - aj) * k) / n);
      const c = cost[j * w + i];
      if (!c || c > top) return false;
    }
    return true;
  }

  // Fewer points, same walk: drop points that lie close to a straight,
  // clear line between their neighbours (Douglas-Peucker, 0.8 m; `narrow`
  // points, on a hill's way: 0.2 m).
  _simplify(pts, narrow = []) {
    const keep = new Uint8Array(pts.length);
    keep[0] = keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [a, b] = stack.pop();
      if (b - a < 2) continue;
      const [x1, z1] = pts[a], [x2, z2] = pts[b];
      const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz) || 1;
      let worst = -1, wd = 0;
      for (let k = a + 1; k < b; k++) {
        const d = Math.abs((pts[k][0] - x1) * dz - (pts[k][1] - z1) * dx) / L;
        if (narrow[k] ? d * 4 > wd : d > wd) { wd = narrow[k] ? d * 4 : d; worst = k; }
      }
      if (wd > 0.8 || !this.clear(x1, z1, x2, z2)) {
        // (Points dead in line, yet the line not clear, a start a hair inside
        // a wall's margin: split in the middle, there is no farthest point.)
        if (worst < 0) worst = (a + b) >> 1;
        keep[worst] = 1;
        stack.push([a, worst], [worst, b]);
      }
    }
    return pts.filter((_, k) => keep[k]);
  }
}

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) {
    const { k, v } = this;
    let i = k.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p]; v[i] = v[p];
      i = p;
    }
    k[i] = key; v[i] = val;
  }
  pop() {
    const { k, v } = this;
    const top = v[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= k.length) break;
        if (c + 1 < k.length && k[c + 1] < k[c]) c++;
        if (k[c] >= lk) break;
        k[i] = k[c]; v[i] = v[c];
        i = c;
      }
      k[i] = lk; v[i] = lv;
    }
    return top;
  }
}

// Where (x, z) is nearest to a polyline: distance, segment index, and how
// far along that segment (0-1).
export function nearestOnPoly(poly, x, z) {
  let best = { d: Infinity, seg: 0, t: 0 };
  for (let i = 1; i < poly.length; i++) {
    const [x1, z1] = poly[i - 1], [x2, z2] = poly[i];
    const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
    const t = l2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)) : 0;
    const d = Math.hypot(x1 + dx * t - x, z1 + dz * t - z);
    if (d < best.d) best = { d, seg: i - 1, t };
  }
  return best;
}

// The rest of the route from where (x, z) is now: starts at (x, z) and
// skips the part already walked.
export function trimPoly(poly, x, z) {
  if (poly.length < 2) return poly;
  const { seg } = nearestOnPoly(poly, x, z);
  return [[x, z], ...poly.slice(seg + 1)];
}

// The point `ahead` metres further along the route than (x, z).
export function pointAhead(poly, x, z, ahead) {
  const { seg, t } = nearestOnPoly(poly, x, z);
  let [px, pz] = [poly[seg][0] + (poly[seg + 1][0] - poly[seg][0]) * t, poly[seg][1] + (poly[seg + 1][1] - poly[seg][1]) * t];
  let left = ahead;
  for (let i = seg + 1; i < poly.length; i++) {
    const [qx, qz] = poly[i];
    const L = Math.hypot(qx - px, qz - pz);
    if (L >= left) return [px + ((qx - px) * left) / L, pz + ((qz - pz) * left) / L];
    left -= L;
    [px, pz] = [qx, qz];
  }
  return poly[poly.length - 1];
}
