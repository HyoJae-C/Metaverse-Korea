// The all-1/4 size (?scale=quarter): the whole of Seoul is open ground. The
// real buildings, lanes and woods are there in every gu (game/quarter-fill.js),
// so the grey land "not built yet" (region.json "closed") goes; what is grey
// and closed now is the land past the city's edge, which has nothing on it.
// Pure data, changed in place, before the city is built (game/quarter-map.js).
const CELL = 10; // m, a row of squares, as in region.json "closed"
const SEAM = 40; // m: a gap this narrow between two gu's outlines is not the edge
const PAST = 450; // m of closed land past the farthest gu: more than the fog shows

// The land outside every outline of `gu`, as rows [[x0, z0], [x1, z0], [x1, z1],
// [x0, z1]] over the box round them all, without what is within `keep` m of `open` points.
export function outsideCity(gu, open = [], keep = 30) {
  const all = gu.flatMap((d) => d.p), xs = all.map((q) => q[0]), zs = all.map((q) => q[1]);
  const snap = (v, f) => Math[f](v / CELL) * CELL;
  const X0 = snap(Math.min(...xs) - PAST, 'floor'), X1 = snap(Math.max(...xs) + PAST, 'ceil');
  const Z0 = snap(Math.min(...zs) - PAST, 'floor'), Z1 = snap(Math.max(...zs) + PAST, 'ceil');
  const near = new Map(); // row -> the open points' runs on it
  const row = (z) => Math.floor((z - Z0) / CELL);
  for (const [x, z] of open) for (let j = row(z - keep); j <= row(z + keep); j++) { if (!near.has(j)) near.set(j, []); near.get(j).push([x - keep, x + keep]); }
  const out = [];
  for (let j = 0, z = Z0; z < Z1; j++, z += CELL) {
    const mid = z + CELL / 2, runs = [...(near.get(j) || [])];
    for (const { p } of gu) {
      const cuts = [];
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > mid !== p[b][1] > mid) cuts.push(((p[b][0] - p[a][0]) * (mid - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]);
      cuts.sort((m, n) => m - n);
      for (let k = 0; k + 1 < cuts.length; k += 2) runs.push([cuts[k], cuts[k + 1]]);
    }
    runs.sort((m, n) => m[0] - n[0]);
    let from = X0;
    for (const [a, b] of runs.concat([[X1, X1]])) {
      const x1 = snap(a, 'floor');
      if (x1 - from > (from === X0 || a === X1 ? 0 : SEAM)) out.push([[from, z], [x1, z], [x1, z + CELL], [from, z + CELL]]);
      from = Math.max(from, snap(b, 'ceil'));
    }
  }
  return out;
}

export function openCity(map, seoul) {
  // (a road or a square that leaves the city stays open to its end)
  const built = [];
  for (const r of map.roads) for (let i = 1; i < r.p.length; i++) {
    const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 20);
    for (let k = 0; k <= n; k++) built.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  const all = seoul.gu.flatMap((d) => d.p), xs = all.map((q) => q[0]), zs = all.map((q) => q[1]);
  map.box = [[Math.min(...xs), Math.min(...zs)], [Math.max(...xs), Math.max(...zs)]]; // (core/world.js computeBounds)
  map.closed = outsideCity(seoul.gu, built);
  map.blockers = map.blockers.filter((b) => b.d !== 'closed').concat(map.closed.map((p) => ({ p, low: true, d: 'closed' })));
}
