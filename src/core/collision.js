// 2D collision against building footprints using a uniform grid.

const CELL = 25;
const key = (cx, cz) => cx * 65536 + cz;

export class CollisionMap {
  constructor(buildings) {
    this.cells = new Map();
    this.polys = [];
    this.onAdd = null; // onAdd(outlines): told of every later add (the walking grid: core/nav-window.js)
    this.onDeck = null; // onDeck(outline): and of every deck
    this.asked = 0; // (one more each question: a footprint in several squares is looked at once)
    this.decks = []; // walkable over what was there before (a pier over the river): addDeck
    this.deckCells = new Map(); // the decks over each square (there are 3,000: going through them all was most of a question's time)
    this.add(buildings);
  }

  // More footprints after the map is built (a Han River park's kiosk, stalls
  // and railings, built when you first come near: game/han-parks.js).
  // `off()`: true while it isn't there (the night food carts in the day:
  // game/night-carts.js).
  add(buildings) {
    const came = this.onAdd && [];
    for (const b of buildings) {
      if (b.m && b.m > 2) continue; // overhangs you can walk under
      const p = b.p;
      let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
      for (const [x, z] of p) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
      }
      came?.push(p);
      const id = this.polys.push({ p, minX, minZ, maxX, maxZ, low: !!b.low, off: b.off || null, asked: 0 }) - 1;
      for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
        for (let cz = Math.floor(minZ / CELL); cz <= Math.floor(maxZ / CELL); cz++) {
          const k = key(cx, cz);
          if (!this.cells.has(k)) this.cells.set(k, []);
          this.cells.get(k).push(id);
        }
      }
    }
    if (came?.length) this.onAdd(came);
  }

  // A deck over footprints already here (a fishing pier over the river's
  // blocker): standing on it, those are ignored; footprints added later
  // (its railings) still count.
  addDeck(p) {
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    const box = { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    const skip = new Set();
    for (let cx = Math.floor(box.minX / CELL); cx <= Math.floor(box.maxX / CELL); cx++) for (let cz = Math.floor(box.minZ / CELL); cz <= Math.floor(box.maxZ / CELL); cz++) {
      for (const id of this.cells.get(key(cx, cz)) || []) { const q = this.polys[id]; if (q.minX <= box.maxX && q.maxX >= box.minX && q.minZ <= box.maxZ && q.maxZ >= box.minZ) skip.add(id); }
    }
    const deck = { p, ...box, skip };
    this.decks.push(deck);
    for (let cx = Math.floor(box.minX / CELL); cx <= Math.floor(box.maxX / CELL); cx++) for (let cz = Math.floor(box.minZ / CELL); cz <= Math.floor(box.maxZ / CELL); cz++) {
      const k = key(cx, cz);
      if (!this.deckCells.has(k)) this.deckCells.set(k, []);
      this.deckCells.get(k).push(deck);
    }
    this.onDeck?.(p);
  }

  // True if a circle at (x, z) with radius r overlaps any footprint (tall:
  // only the ones that would hide a camera, not low ones like a bench or a
  // railing, `low` when added).
  blocked(x, z, r, tall = false) { return this._hit(x, z, r, tall, null); }

  // The first footprint (its id) a circle at (x, z) overlaps, or -1; `skip`:
  // ids that don't count. (blocked: any at all.)
  _hit(x, z, r, tall, skip) {
    const now = ++this.asked;
    let on = null; // the decks underfoot
    for (const d of this.deckCells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) || []) if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ && pointInPoly(x, z, d.p)) (on ||= []).push(d);
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++) {
      for (let cz = Math.floor((z - r) / CELL); cz <= Math.floor((z + r) / CELL); cz++) {
        const ids = this.cells.get(key(cx, cz));
        if (!ids) continue;
        for (const id of ids) {
          const q = this.polys[id];
          if (q.asked === now) continue;
          q.asked = now;
          if (tall && q.low) continue;
          if (q.off?.()) continue;
          if (x + r < q.minX || x - r > q.maxX || z + r < q.minZ || z - r > q.maxZ) continue;
          if (skip?.includes(id) || on?.some((d) => d.skip.has(id))) continue;
          if (circleHitsPoly(x, z, r, q.p)) return skip ? id : true;
        }
      }
    }
    return skip ? -1 : false;
  }

  // Every footprint a circle at (x, z) overlaps, by id.
  _hits(x, z, r) {
    const ids = [];
    for (let id = this._hit(x, z, r, false, ids); id >= 0; id = this._hit(x, z, r, false, ids)) ids.push(id);
    return ids;
  }

  // Move from (x, z) by (dx, dz), sliding along walls. Returns [x, z].
  // Already inside something that came while you stood there (the
  // bungeoppang truck parking on you, a night food cart setting up: Yozi
  // 2026-12-19, stuck by a station): you may walk out of it, but not into
  // anything else.
  move(x, z, dx, dz, r) {
    if (!this.blocked(x + dx, z + dz, r)) return [x + dx, z + dz];
    if (this.blocked(x, z, r)) {
      const inside = this._hits(x, z, r);
      if (this._hit(x + dx, z + dz, r, false, inside) < 0) return [x + dx, z + dz];
    }
    if (!this.blocked(x + dx, z, r)) return [x + dx, z];
    if (!this.blocked(x, z + dz, r)) return [x, z + dz];
    return [x, z];
  }
}

export function pointInPoly(x, z, p) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i];
    const [xj, zj] = p[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Inside it, or within r of an edge: both in one pass, and only the edges
// level with the circle and not wholly to its left are looked at (a river's
// outline has hundreds).
function circleHitsPoly(x, z, r, p) {
  const r2 = r * r, x0 = x - r, x1 = x + r, z0 = z - r, z1 = z + r;
  let inside = false, a = p[p.length - 1];
  for (let i = 0; i < p.length; i++) {
    const b = a;
    a = p[i];
    const az = a[1], bz = b[1];
    if ((az > z1 && bz > z1) || (az < z0 && bz < z0)) continue;
    const ax = a[0], bx = b[0];
    if (ax < x0 && bx < x0) continue;
    if (!(ax > x1 && bx > x1) && distSqToSeg(x, z, b, a) < r2) return true;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

export function distSqToSeg(x, z, p1, p2) { // (not taken apart in the brackets, and no Math.hypot nearby: both leave rubbish behind, thousands of times a frame)
  const x1 = p1[0], z1 = p1[1], x2 = p2[0], z2 = p2[1];
  const dx = x2 - x1, dz = z2 - z1;
  const l2 = dx * dx + dz * dz;
  let t = l2 ? ((x - x1) * dx + (z - z1) * dz) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const px = x1 + t * dx - x, pz = z1 + t * dz - z;
  return px * px + pz * pz;
}

// Whether segment a–b properly crosses segment c–d (x/z pairs).
export function segmentsCross(ax, az, bx, bz, cx, cz, dx, dz) {
  const o = (px, pz, qx, qz, rx, rz) => (qx - px) * (rz - pz) - (qz - pz) * (rx - px);
  const d1 = o(cx, cz, dx, dz, ax, az), d2 = o(cx, cz, dx, dz, bx, bz);
  const d3 = o(ax, az, bx, bz, cx, cz), d4 = o(ax, az, bx, bz, dx, dz);
  return d1 * d2 < 0 && d3 * d4 < 0;
}
