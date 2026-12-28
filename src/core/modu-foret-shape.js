// Modumodu Foret (모두모두 포레): the two home towers by Seoul Forest Station,
// where two real 200 m apartment towers stand (the name and the design are
// our own). Real place, 1/4 of the real size: each tower's outline follows
// OpenStreetMap's (scripts/data/modu-foret-osm.json, within 1 m:
// tests/modu-foret.test.mjs) and it is 50 m high.
//
// A tower is three wings in a T, in its own frame (metres, the middle of the
// outline at 0, 0): two side by side in a bar and a third, shorter one behind
// their joint. Shared by the map (scripts/build-seongsu.mjs: the walls and
// the home's door) and the model (core/modu-foret-model.js).
export const FORET_H = 50;
// [x0, z0, x1, z1, height, where its dark band is (0..1 of its height)]
export const FORET_WINGS = [
  [-6.24, 0.4, 0.03, 3.8, 1, 0.56],
  [0.03, 0.4, 6.3, 3.8, 1, 0.56],
  [-2.03, -4.6, 1.96, 0.4, 0.82, 0.5],
];
// The T's outline (the three wings as one wall).
export const FORET_OUTLINE = [[1.96, -4.6], [-2.03, -4.6], [-2.03, 0.4], [-6.24, 0.4], [-6.24, 3.8], [6.3, 3.8], [6.3, 0.4], [1.96, 0.4]];
// Where each stands (world metres) and how it is turned.
export const FORET_TOWERS = [
  { x: -263.96, z: -10.68, ry: 2.145 }, // A: the home's door is in its east wall, facing Wangsimni-ro and the station
  { x: -271.17, z: 12.64, ry: 2.154 }, // B
];
// A point of a tower's own frame on the map (the same turn as three.js rotation.y).
export function foretAt(t, x, z) {
  const c = Math.cos(t.ry), s = Math.sin(t.ry);
  return [Math.round((t.x + x * c + z * s) * 10) / 10, Math.round((t.z - x * s + z * c) * 10) / 10];
}
// The home's door: the middle of tower A's wing nearer the station, on the bar's outer wall.
export const FORET_DOOR = [-3.1, 3.8];

// ── The grounds ─────────────────────────────────────────────────────────
// The complex's own ground (world metres): the real site's outline at 1/4
// (OpenStreetMap way 671194791), its east side kept 7.5 m back from
// Wangsimni-ro's middle (the game's road is wider than a quarter of the real one).
export const FORET_SITE = [[-280.2, 18.2], [-250.4, 29.3], [-246.8, 11.8], [-246.7, 10.9], [-246.4, 6.9], [-246.2, 5.1], [-246.9, 2.6], [-248.5, 0.1], [-249.6, -2.8], [-250.5, -5.6], [-251, -8.8], [-251, -11.8], [-250.5, -14.7], [-266, -20], [-267.7, -19.5]];
// The office tower east of tower B (real: 33 floors, 157 m; way 871884982) and
// the low white hall south of it (way 871884983), on their real outlines at 1/4.
export const FORET_OFFICE = { h: 39, p: [[-256.8, 14.7], [-250, 15.3], [-249, 1.6], [-255.7, 1.1]] };
export const FORET_HALL = { h: 5, p: [[-257.6, 24], [-250.8, 24.5], [-250.3, 17], [-257.1, 16.6]] };
// The walk through the grounds (made up): in from Wangsimni-ro to the home's
// door, on past tower B and out to the Station Path.
export const FORET_WALK = [[-251, -11.5], [-257.4, -11.2], [-254.5, -5], [-265.3, 8.8], [-270, 33]];
// Gaps in the hedge [x, z, half its width]: where the walk comes in and goes
// out, and the whole street side at the office's foot, where Seoul Forest
// Station's exit 1 comes up (region.json: -247.4, 12.7, its mouth to the north).
export const FORET_GATES = [[-251, -11.5, 2.2], [-268, 22.7, 2.2], [-247.2, 7, 12], [-273.5, -1.9, 2.2]]; // (the last: across to Seoul Forest's flower garden gate)
// From the station's exit 1 (made up, Yozi 2026-11-30: the exit came up
// against the hedge with no way on): from in front of its mouth round the
// office's corner to the walk and the home's door. (Nothing drawn south along
// the street: the exit fills the pavement there, tests/subway.test.mjs.)
export const FORET_EXIT_WALKS = [
  [[-247.4, 4.9], [-247.2, 1.2], [-251, -3.6], [-254.5, -5]],
];
// The hedge round the grounds: the site's edge in straight pieces, the gates left open.
export function foretHedges() {
  const out = [];
  FORET_SITE.forEach((a, i) => {
    const b = FORET_SITE[(i + 1) % FORET_SITE.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 1)), at = (k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
    const open = (p) => FORET_GATES.some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < g[2]);
    let from = null;
    for (let k = 0; k <= n; k++) {
      const p = at(k), o = open(p);
      if (!o && from === null) from = k;
      if ((o || k === n) && from !== null) { const to = o ? k - 1 : k; if (to > from) out.push([at(from), at(to)]); from = null; }
    }
  });
  return out;
}
export function inPoly([x, z], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}
// How far a point is from a line of points (closed: back to the first).
export function distToLine([x, z], line, closed = false) {
  let best = Infinity;
  for (let i = 0; i < line.length - (closed ? 0 : 1); i++) {
    const [ax, az] = line[i], [bx, bz] = line[(i + 1) % line.length];
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
// The planted beds: squares of lawn (CELL m) wherever the ground is free: off
// the buildings, the walk, the gates and the hedge. [x, z] of each one's middle.
// Each tower has the home's door, in the same wall (Yozi 2026-12-01: in by either tower). Where its glowing ring is: 2 m out.
export const FORET_DOORS_AT = FORET_TOWERS.map((t) => foretAt(t, FORET_DOOR[0], FORET_DOOR[1] + 2));
const DOOR_MATS = FORET_TOWERS.map((t) => [foretAt(t, FORET_DOOR[0], FORET_DOOR[1]), foretAt(t, FORET_DOOR[0], FORET_DOOR[1] + 3.5)]); // a mat's middle line, out from the wall
export const FORET_CELL = 2;
// How high the paving and the lawn beds are drawn, m: flat enough for the 1/4
// people (at 0.12 a bed hid them to the knees: Yozi 2026-12-27).
export const FORET_FLOOR = 0.04, FORET_BED = 0.055;
export function foretBeds() {
  const walls = [...FORET_TOWERS.map((t) => FORET_OUTLINE.map(([x, z]) => foretAt(t, x, z))), FORET_OFFICE.p, FORET_HALL.p];
  const out = [];
  for (let x = -282; x < -244; x += FORET_CELL) for (let z = -22; z < 31; z += FORET_CELL) {
    const p = [x + FORET_CELL / 2, z + FORET_CELL / 2];
    if (!inPoly(p, FORET_SITE) || distToLine(p, FORET_SITE, true) < 1.7) continue;
    if (walls.some((w) => inPoly(p, w) || distToLine(p, w, true) < 2)) continue;
    if ([FORET_WALK, ...FORET_EXIT_WALKS].some((w) => distToLine(p, w) < 2.6) || FORET_GATES.some((g) => Math.hypot(g[0] - p[0], g[1] - p[1]) < Math.min(g[2], 4.5) + 2.3)) continue;
    if (DOOR_MATS.some((m) => distToLine(p, m) < 3.4)) continue; // (the stone mat out from the home's door: 4.4 m wide)
    out.push(p);
  }
  return out;
}
