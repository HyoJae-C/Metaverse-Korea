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
const SPOTS = [-0.4, -0.2, 0, 0.2, 0.4].flatMap((i) => [-0.4, -0.2, 0, 0.2, 0.4].map((j) => [i, j])).sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); // (the nearest to the middle first)
const STEP = 0.2; // m between the points of a line that free is asked of
const ROAD_COST = 1, OPEN_COST = 1.7;

export class NavGrid {
  // polys: wall footprints ([[x, z], ...]); r: a person's radius. roads:
  // map roads ({ p, w }). bounds: { minX, minZ, maxX, maxZ }.
  // decks: bridge decks ([[x, z], ...]) that are open ground over whatever
  // wall (a river) lies under them.
  // free(x, z): is there room for a person just there? The cells are wider
  // than people are since the city went to 1/4, so a thin wall can stand
  // between the middles of two open ones, and a corner can poke into the line
  // from one to the other: by a wall every step and line is asked of it.
  constructor(polys, roads, bounds, { cell = 1, r = 0.45, decks = [], free = null } = {}) {
    this.cell = cell;
    this.x0 = Math.floor(bounds.minX) - 2;
    this.z0 = Math.floor(bounds.minZ) - 2;
    this.w = Math.ceil((bounds.maxX - this.x0) / cell) + 3;
    this.h = Math.ceil((bounds.maxZ - this.z0) / cell) + 3;
    const N = this.w * this.h;
    this.cost = new Float32Array(N).fill(OPEN_COST); // 0 = blocked
    this.r = r;
    this.free = free;
    this.narrow = false; // true: searching the narrow gaps too
    this.tight = new Uint8Array(N); // 1: a wall is near enough to matter; 2: shut, and there is no spot in it either; 3: open by a spot off its middle (_squeeze)
    this.steps = new Uint8Array(N); // what free said of the steps to four of the neighbours: two bits each (1 yes, 2 no)
    this.at = new Map(); // (cells of a hill's ways: where the way itself is)
    this.walls(polys);
    this.decks(decks);
    this.roads(roads);
    this.g = new Float32Array(N);
    this.from = new Int32Array(N);
    this.stamp = new Uint32Array(N); // the search that came to a cell, twice its number; one more once done with it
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
    this.steps.fill(0);
    for (const id of this.at.keys()) if (this.tight[id] === 3) { this.at.delete(id); this.cost[id] = 0; }
    if (this.free) for (let id = 0; id < this.tight.length; id++) if (this.tight[id] > 1) this.tight[id] = 1;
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
              this.tight[id] = 1;
              if (this.cost[id] && distSqToSeg(this.x0 + (i + 0.5) * cell, this.z0 + (j + 0.5) * cell, A, B) < r2) this.cost[id] = 0;
            }
          }
        }
      }
    }
  }

  // Opens the cells of bridge decks; more can come later too.
  decks(decks) {
    const { cell, r } = this, xs = [], gz1 = this.z0 + this.h * cell, gx1 = this.x0 + this.w * cell;
    for (const p of decks) {
      let minZ = Infinity, maxZ = -Infinity, minX = Infinity, maxX = -Infinity;
      for (const [x, z] of p) { minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
      if (maxZ < this.z0 || minZ > gz1 || maxX < this.x0 || minX > gx1) continue;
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
          // (but not what stands on it: a kiosk, its railing)
          for (let i = i0; i <= i1; i++) if (!this.free || this.free(this.x0 + (i + 0.5) * cell, z)) this.cost[j * this.w + i] = OPEN_COST;
        }
      }
      // A trail up a hill is a narrow deck through the hill's wall: along its
      // edges the cells are by a wall (_squeeze, _step).
      if (this.free) for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
        const A = p[b], B = p[a], n = Math.max(1, Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1]) / cell));
        for (let s = 0; s <= n; s++) {
          const ci = this._i(A[0] + ((B[0] - A[0]) * s) / n), cj = this._j(A[1] + ((B[1] - A[1]) * s) / n);
          for (let j = Math.max(0, cj - 1); j <= Math.min(this.h - 1, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(this.w - 1, ci + 1); i++) if (!this.tight[j * this.w + i]) this.tight[j * this.w + i] = 1;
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
  hills(tops, ways, free = this.free) {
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
          const ci = this._i(x), cj = this._j(z), rad = Math.ceil(half / cell), far = (half / cell) ** 2;
          for (let dj = -rad; dj <= rad; dj++) for (let di = -rad; di <= rad; di++) {
            const i = ci + di, j = cj + dj;
            if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue;
            const id = j * this.w + i;
            if (this.cost[id] && di * di + dj * dj <= far) this.cost[id] = ROAD_COST;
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

  // The open cell to start from, or to end at: the nearest one you can walk
  // straight to (the very nearest may be behind the wall you stand against).
  _foot(x, z, max = 12) {
    const near = this.nearestOpen(x, z, max);
    if (near < 0 || !this.free) return near;
    const ci = this._i(x), cj = this._j(z), R = Math.ceil(4 / this.cell);
    let best = -1, bd = Infinity;
    for (let j = Math.max(0, cj - R); j <= Math.min(this.h - 1, cj + R); j++) for (let i = Math.max(0, ci - R); i <= Math.min(this.w - 1, ci + R); i++) {
      const id = j * this.w + i;
      if (!this.cost[id]) continue;
      const dx = this._x(id) - x, dz = this._z(id) - z, d = dx * dx + dz * dz;
      if (d >= bd) continue;
      const n = Math.ceil(Math.sqrt(d) / STEP);
      let ok = true;
      for (let k = Math.min(n, 1 + Math.ceil(0.5 / STEP)); ok && k <= n; k++) ok = this.free(x + (dx * k) / n, z + (dz * k) / n); // (not the first half metre: a door is in its wall, and you may be hard against one)
      if (ok) { bd = d; best = id; }
    }
    return best < 0 ? near : best;
  }

  // Polyline [[x, z], ...] from a to b around every wall, or null when b
  // can't be reached (or the search gives up after `limit` cells).
  route(ax, az, bx, bz, limit) {
    if (this.miss && this.miss.until > performance.now() && this.miss.k < 0 && this.miss.e === this._foot(bx, bz)) return null; // (toward: shut off a moment ago)
    const got = this.toward(ax, az, [[bx, bz]], limit);
    return got?.k === 0 ? got.poly : null;
  }

  // The same to the first of several places that can be reached, in one
  // search: { poly, k: which }; when none can, k is -1 and the poly leads to
  // the nearest you can get to the first. null: not even a step.
  toward(ax, az, goals, limit = 600000 * Math.max(1, (1.5 / this.cell) ** 2)) {
    const s = this._foot(ax, az), ends = goals.map(([x, z]) => this._foot(x, z));
    const first = ends.findIndex((e) => e >= 0);
    if (s < 0 || first < 0) return null;
    const e = ends[first];
    // What a search found shut off is not searched for again for 10 s: the
    // guide re-plans every half second while you walk off its line, and
    // a search that runs to the limit (about 0.4 s on a laptop) each time
    // stalled phones and made them hot.
    const now = performance.now();
    let k = first, end = e, ids = null;
    if (this.miss?.e === e && this.miss.until > now) {
      const c = this.miss.k < 0 ? -1 : ends.indexOf(this.miss.end);
      if (c >= 0 || this.miss.k < 0) { k = c; end = this.miss.end; }
    }
    // First by the cells that are open as they are; only with nowhere to go
    // that way, through the narrow gaps too (_squeeze: it takes longer).
    const came = (c) => c >= 0 && this.stamp[c] === this.run * 2 + 1;
    ids = this._search(s, end, limit, ends);
    if (!ids && this.free && !ends.some(came)) { this.narrow = true; ids = this._search(s, end, limit, ends); this.narrow = false; }
    if (!ids) {
      // (every cell the search came to has its way back to the start)
      k = ends.findIndex(came);
      end = k >= 0 ? ends[k] : this._nearestSeen(e);
      if (end < 0) return null;
      this.miss = { e, k, end, until: now + 10000 };
      ids = this._back(s, end);
    }
    const cells = this._pull(ids), pts = cells.map((id) => [this._x(id), this._z(id)]);
    const way = cells.map((id) => this._way(id));
    // (hard against a wall, the first step is off it, to the cell)
    if (this.free && !this.free(ax, az)) { pts.unshift([ax, az]); way.unshift(true); } else pts[0] = [ax, az];
    const poly = this._simplify(pts, way);
    if (k < 0) return { poly, k };
    // End at the real destination when it's a step away (a door in a wall).
    const [bx, bz] = goals[k], last = poly[poly.length - 1];
    if (Math.hypot(bx - last[0], bz - last[1]) < 3) poly.push([bx, bz]);
    return { poly, k };
  }

  // Of the cells the last search came to, the nearest to cell e.
  _nearestSeen(e) {
    const { w, stamp } = this, done = this.run * 2 + 1, ex = e % w, ez = Math.floor(e / w);
    let best = -1, bd = Infinity;
    for (let id = 0; id < stamp.length; id++) if (stamp[id] === done) { const d = ((id % w) - ex) ** 2 + (Math.floor(id / w) - ez) ** 2; if (d < bd) { bd = d; best = id; } }
    return best;
  }

  _back(s, e) {
    const path = [e];
    while (path[path.length - 1] !== s) path.push(this.from[path[path.length - 1]]);
    return path.reverse();
  }

  // others: places that will do if e is shut off. With one of them found, the
  // search for e goes on for as long again and no more.
  _search(s, e, limit, others = []) {
    const also = others.length > 1 ? new Set(others) : null;
    const { w, cost, g, from, stamp, at, tight } = this;
    const run = ++this.run * 2, done = run + 1;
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
      if (stamp[cur] === done) continue;
      if (cur === e) break;
      stamp[cur] = done;
      if (++seen > limit) return null;
      if (also?.has(cur)) limit = Math.min(limit, seen * 2 + 20000);
      const ci = cur % w, cj = Math.floor(cur / w);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= w || j >= this.h) continue;
        const nb = j * w + i;
        if (stamp[nb] === done || (!cost[nb] && !(this.narrow && this._squeeze(nb)))) continue;
        // No cutting a corner between two walls.
        const corner = di && dj && (!cost[cj * w + i] || !cost[j * w + ci]);
        if (corner && !this.free) continue;
        if ((corner || (tight[cur] && tight[nb]) || (at.size && (at.has(cur) || at.has(nb)))) && this.free && !this._step(cur, nb)) continue;
        const ng = g[cur] + (di && dj ? SQ2 : 1) * (cost[cur] + cost[nb]) / 2;
        if (stamp[nb] !== run || ng < g[nb]) {
          stamp[nb] = run; g[nb] = ng; from[nb] = cur;
          heap.push(ng + h(nb), nb);
        }
      }
    }
    if (stamp[e] < run) return null;
    return this._back(s, e);
  }

  // A shut cell by a wall may still have room for a person, off its middle: an
  // alley half a metre wide. Looked for when a search comes to it, and then it
  // is open by that spot (this.at), a little dearer than open ground.
  _squeeze(id) {
    if (!this.free || this.tight[id] !== 1) return false;
    this.tight[id] = 2;
    const { cell } = this, x = this.x0 + ((id % this.w) + 0.5) * cell, z = this.z0 + (Math.floor(id / this.w) + 0.5) * cell;
    for (const [i, j] of SPOTS) {
      const on = [x + i * cell, z + j * cell];
      if (!this.free(on[0], on[1])) continue;
      this.at.set(id, on); this.tight[id] = 3; this.cost[id] = OPEN_COST * 1.5;
      return true;
    }
    return false;
  }

  // Is the cell a hill's way, to be followed as it is?
  _way(id) { return this.tight[id] !== 3 && this.at.has(id); }

  // Can you step from one cell to the next where one is a hill's way? (Two
  // turns of a way can lie in cells side by side, with the slope between.)
  _joined(a, b) {
    const x = this._x(a), z = this._z(a), dx = this._x(b) - x, dz = this._z(b) - z, n = Math.ceil(Math.hypot(dx, dz) / STEP);
    for (let k = 1; k < n; k++) if (!this.free(x + (dx * k) / n, z + (dz * k) / n)) return false;
    return true;
  }

  // The same between any two cells by a wall, remembered: asked again and
  // again, by every search.
  _step(a, b) {
    if (a > b) [a, b] = [b, a];
    const d = b - a, k = d === 1 ? 0 : (d - this.w + 2) * 2, said = (this.steps[a] >> k) & 3; // (right, or the three below)
    if (said) return said === 1;
    const ok = this._joined(a, b);
    this.steps[a] |= (ok ? 1 : 2) << k;
    return ok;
  }

  // Is there room at (x, z), a point of a line?
  _room(x, z) {
    const i = this._i(x), j = this._j(z);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return false;
    const id = j * this.w + i;
    return this.cost[id] > 0 && (!this.free || !this.tight[id] || this.free(x, z));
  }

  // True when the straight line a-b crosses only open cells.
  clear(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (this.free ? STEP : this.cell * 0.4));
    for (let k = 0; k <= n; k++) {
      if (!this._room(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return false;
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
        if (b > a + 1 && this._way(ids[b - 1])) break; // (a hill's way is followed, not cut short)
        top = Math.max(top, this.cost[ids[b]]);
        if (!this._lineUnder(ids[a], ids[b], top)) break;
        best = b;
      }
      // (asked of the walls only now, and of a few lines: it is the dear part)
      while (this.free && best > a + 1 && !this.clear(this._x(ids[a]), this._z(ids[a]), this._x(ids[best]), this._z(ids[best]))) best = a + Math.max(1, Math.floor((best - a) * 0.7));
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

// Where to head for on the route from (x, z), walking by yourself: the point
// `ahead` metres on, or nearer while a wall's corner is in the way of that.
export function aimAlong(poly, x, z, free, ahead = 2.5) {
  for (let d = ahead; ; d *= 0.6) {
    const p = pointAhead(poly, x, z, d);
    if (d < 0.4) return p;
    const dx = p[0] - x, dz = p[1] - z, n = Math.ceil(Math.hypot(dx, dz) / STEP);
    let ok = true;
    for (let k = 1; ok && k <= n; k++) ok = free(x + (dx * k) / n, z + (dz * k) / n);
    if (ok) return p;
  }
}
