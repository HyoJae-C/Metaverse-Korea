// The all-1/4 size (?scale=quarter): the Han River parks. The bank they lie on
// is 1/4 already, so its length stays; what people use there (kiosk, stalls,
// pier, railing, boats, benches) goes by the people. A park is drawn k times as
// big round its landmark (game/han-parks.js), so its map is written over in
// metres of k: a thing on its own keeps its place on the bank, and what
// belongs together (the tables round the kiosk) stays as close as its size.
// Pure data, changed in place before the city is built; the switch on only.
import { PEOPLE_K } from '../core/world-scale.js';

const BANK = 2; // (m) nearer the water than this, a thing belongs to the railing
const PIER_NEAR = 12; // what stands this near the pier along the bank goes with it

export function quarterPark(l, k = PEOPLE_K) {
  if (l.k || k === 1) return l;
  const far = (v) => +(v / k).toFixed(3), L = l.layout || {}, out = { ...L };
  const inland = (z) => (z < BANK ? z : far(z));
  const alone = ([x, z, ...rest]) => [far(x), inland(z), ...rest];
  const by = ([ax, az]) => ([x, z, ...rest]) => [+(far(ax) + x - ax).toFixed(3), +(far(az) + z - az).toFixed(3), ...rest];
  const pier = L.pier?.x ?? Infinity;
  const bank = (q) => (Math.abs(q[0] - pier) < PIER_NEAR ? [+(far(pier) + q[0] - pier).toFixed(3), inland(q[1]), ...q.slice(2)] : alone(q));
  for (const n of ['lamps', 'benches', 'trees', 'bushes']) if (L[n]) out[n] = L[n].map(alone);
  for (const n of ['fishBuy', 'bait']) if (L[n]) out[n] = bank(L[n]);
  if (L.fishing) out.fishing = L.fishing.map(bank);
  if (L.beds) out.beds = L.beds.map(([x, z, len]) => [far(x), inland(z), len]);
  if (L.paving) out.paving = L.paving.map(([x0, z0, x1, z1, c]) => [far(x0), z0 < BANK ? z0 : far(z0), far(x1), far(z1), c]);
  if (L.rail) out.rail = L.rail.map(far);
  if (L.railGaps) out.railGaps = L.railGaps.map((g) => g.map(far));
  if (L.pier) out.pier = { ...L.pier, x: far(pier) };
  if (L.dock != null) out.dock = far(L.dock);
  if (L.duckWater) out.duckWater = Object.fromEntries(Object.entries(L.duckWater).map(([n, v]) => [n, far(v)]));
  if (L.steps) out.steps = L.steps.map((s) => ({ ...s, x: far(s.x), z: inland(s.z), w: far(s.w) }));
  if (L.kiosk) { out.kiosk = alone(L.kiosk); if (L.tables) out.tables = L.tables.map(by(L.kiosk)); }
  if (L.market) {
    // (rows of stalls: what is more than a stall's gap away is another row, on its own spot)
    const M = L.market, rows = [];
    for (const q of M.spots) { const r = rows.find((o) => o.some((p) => Math.abs(p[0] - q[0]) < 5)); if (r) r.push(q); else rows.push([q]); }
    const mids = rows.map((r) => [r.reduce((s, q) => s + q[0], 0) / r.length, r[0][1]]);
    const to = (q) => by(mids.reduce((a, b) => (Math.abs(b[0] - q[0]) < Math.abs(a[0] - q[0]) ? b : a)))(q);
    out.market = { ...M, spots: M.spots.map(to), ...(M.tables && { tables: M.tables.map(to) }), ...(M.board && { board: to(M.board) }) };
  }
  if (L.drones) out.drones = { ...L.drones, x: far(L.drones.x), ...(L.drones.sign && { sign: [+(far(L.drones.x) + L.drones.sign[0] - L.drones.x).toFixed(3), ...L.drones.sign.slice(1)] }) };
  if (L.ships) out.ships = L.ships.map(([x, z, len]) => [far(x), far(z), len]); // (a 100 m ship: 23 m now)
  delete out.skyline; // (made up: the real far bank stands there now)
  return Object.assign(l, { k, layout: out, bounds: l.bounds && l.bounds.map(far) });
}

export function quarterParks(map, k = PEOPLE_K) {
  for (const l of map.landmarks) if (l.type === 'hanpark') quarterPark(l, k);
  return map;
}

// The camera looks over water you can't walk into, as over a railing: with your
// back to the river, or out in a duck boat, it used to come in to your hair.
export function seeOverWater(map) {
  const wet = new Set(map.areas.filter((a) => a.k === 'water').flatMap((a) => a.p.map(String)));
  for (const b of map.blockers) if (b.d === 'link' || b.p.filter((q) => wet.has(String(q))).length >= b.p.length / 2) b.low = true;
  return map;
}
