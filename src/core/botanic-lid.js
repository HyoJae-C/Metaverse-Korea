// Seoul Botanic Park's garden is a room you go into (core/theme-garden.js),
// so the street has a lid on it (Yozi 2026-12-27): a low wood with flowering
// hills, the greenhouse's glass standing out of it (game/botanic-site.js),
// and a gate on each side. Here are the lid's outline and its gates, in the
// district's metres, made up inside the park's real outline; and what is
// under it, taken off the street's map. The Open Forest, the station's exits,
// the walk along the west side and the Cactus House stay on the street.
export const LID = [
  [-67.5, -82], [-74.5, -30], [-82, 31], [-84, 40], [-86, 43], [-98, 57.5], [-93, 61], [-82, 58.2], [-74, 56], [-67, 57], [-61, 64], [-60, 69.8], [-50, 72], [-42, 71], [-27.5, 63.5], [-19.5, 57],
  [-16.5, 53], [-10, 38], [-1, 21], [-4, 8], [6, -9], [20, -6], [26, -7], [43.5, -27], [55.5, -40], [57, -44], [57, -50.5], [41.5, -86], [41.6, -131], [38, -138], [36.5, -152], [33.5, -162], [31, -178],
  [39.5, -193], [18, -204], [-9, -214.5], [-12, -232], [-36.5, -163], [-41.5, -147], [-30, -136], [-39, -124], [-44, -121.5], [-46, -109], [-50, -105.5], [-51, -82],
];
// at: on the lid's edge; the way out is (nx, nz). In stores.json's order
// ("seoul-botanic-garden": at, then doors), as are the room's gates.
const gate = (id, x, z, nx, nz) => ({ id, at: [x, z], n: [nx, nz], ry: Math.atan2(nx, nz), ring: [x + nx * 1.7, z + nz * 1.7] });
export const GATES = [gate('theme', -55, 70.9, -0.215, 0.977), gate('station', -92, 50.25, -0.77, -0.638), gate('lake', -68.85, -72, -0.991, -0.134)];
export const GLASS_DOOR = { a: 0.712, ring: 13.4 }; // the greenhouse's own door, onto Magokdong-ro (ring: m from its middle)

export function inLid(x, z, p = LID) { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; }
export function edgeDist(x, z, p = LID) { let d = Infinity; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; }

// A path's pieces outside the lid.
export function outside(p, step = 1) {
  const out = []; let cur = [];
  const end = () => { if (cur.length > 1) out.push(cur); cur = []; };
  p.forEach((b, i) => {
    if (i) { const a = p[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step); for (let k = 1; k < n; k++) { const q = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]; if (inLid(...q)) end(); else if (!cur.length) cur.push(q); else if (inLid(a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n)) cur.push(q); } }
    if (inLid(...b)) end(); else cur.push(b);
  });
  end();
  return out;
}

// The street's map under it (changed in place, before the city is built).
// l: the greenhouse's landmark, at its real spot; what the park has is given from there.
export function putLid(map, l, [ox, oz]) {
  const under = (q) => inLid(l.x + q[0] - ox, l.z + q[1] - oz), mid = (p) => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
  for (const key of ['trees', 'beds', 'reeds', 'benches']) l[key] = (l[key] || []).filter((q) => !under(q));
  for (const key of ['fields', 'bridges']) l[key] = (l[key] || []).filter((p) => !under(mid(p)));
  l.deck = null;
  const far = (r) => r.p.map(([x, z]) => [x - ox, z - oz]);
  map.roads = map.roads.flatMap((r) => (r.d === 'magok' && r.k === 'walk' ? outside(far(r)).map((p) => ({ ...r, p: p.map(([x, z]) => [x + ox, z + oz]) })) : [r]));
  for (const g of GATES) map.roads.push({ k: 'walk', w: 2, d: 'magok', approx: 1, p: [[g.at[0] + ox, g.at[1] + oz], [g.at[0] + g.n[0] * 5 + ox, g.at[1] + g.n[1] * 5 + oz]] });
  const c = Math.cos(GLASS_DOOR.a), s = Math.sin(GLASS_DOOR.a);
  map.roads.push({ k: 'walk', w: 3, d: 'magok', approx: 1, p: [[l.x + c * l.r, l.z + s * l.r], [l.x + c * 20, l.z + s * 20]] });
  map.blockers.push({ d: 'magok', p: LID.map(([x, z]) => [x + ox, z + oz]) }, { d: 'magok', p: Array.from({ length: 24 }, (_, i) => [l.x + Math.cos(i * 0.2618) * l.r, l.z + Math.sin(i * 0.2618) * l.r]) });
  l.doors = [{ a: GLASS_DOOR.a, w: 4.4, main: true }];
  l.lid = [ox, oz];
}
