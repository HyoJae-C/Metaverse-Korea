// The all-1/4 size (?scale=quarter): what every place made on real ground does
// to the map before the city is built (Nanji: game/quarter-nanji.js; the others:
// game/quarter-places.js). Pure data, changed in place.
const CELL = 10; // m, region.json "closed"

// The closed rectangles [[x, z] * 4] without the squares in `runs` ([x0, z0, x1, z1]).
export function openLand(rects, runs) {
  const open = new Set(), all = runs.reduce((a, r) => [Math.min(a[0], r[0]), Math.min(a[1], r[1]), Math.max(a[2], r[2]), Math.max(a[3], r[3])], [Infinity, Infinity, -Infinity, -Infinity]);
  for (const [x0, z0, x1, z1] of runs) for (let z = z0; z < z1; z += CELL) for (let x = x0; x < x1; x += CELL) open.add(x + ',' + z);
  const out = [];
  for (const p of rects) {
    const [x0, z0] = p[0], [x1, z1] = p[2], keep = [];
    if (x1 <= all[0] || x0 >= all[2] || z1 <= all[1] || z0 >= all[3]) { out.push(p); continue; } // (nowhere near)
    let cut = false;
    for (let z = z0; z < z1; z += CELL) {
      let from = null;
      for (let x = x0; x <= x1; x += CELL) {
        const shut = x < x1 && !open.has(x + ',' + z);
        if (x < x1 && !shut) cut = true;
        if (shut) from ??= x;
        else if (from != null) { keep.push([[from, z], [x, z], [x, z + CELL], [from, z + CELL]]); from = null; }
      }
    }
    out.push(...(cut ? keep : [p]));
  }
  return out;
}

// Opens a place's land and lays its ground, water and houses on it.
// d: the district its things belong to; names: { n: { ko, en } } for its areas.
// data: { open: [[x0, z0, x1, z1]], areas: [{ k, p, n }], houses: [{ h, p, y? }] }
export function openPlace(map, d, data, names = {}) {
  map.closed = openLand(map.closed, data.open);
  map.blockers = map.blockers.filter((b) => b.d !== 'closed').concat(map.closed.map((p) => ({ p, low: true, d: 'closed' })));
  map.areas.push(...data.areas.map(({ k, p, n }) => ({ k, p, d, ...(names[n] && { n: names[n] }) })));
  map.buildings.push(...data.houses.map(({ h, p, y }) => ({ h, h0: Math.max(4, h * 4), p, d, ...(y && { y, y0: y }) })));
  map.blockers.push(...data.areas.filter((a) => a.k === 'water').map((a) => ({ p: a.p, low: true, d })));
}
