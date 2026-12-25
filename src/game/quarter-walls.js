// The all-1/4 size (?scale=quarter, core/world-scale.js): the Seoul City Wall
// and its small gates. The wall goes from 50% of the real height to 1/4 (its
// Namsan stretch already is), Hyehwamun, Gwanghuimun, Changuimun and
// Sukjeongmun from 43.75% to 1/4, each round its own middle. A smaller gate
// leaves a gap beside it, so the wall goes on up to it.
// Pure data, changed in place before anything stands on the hills; loaded
// with game/quarter-map.js, only with the switch on.
import { PEOPLE_K } from '../core/world-scale.js';

const HEIGHT = 0.5; // the wall's height against today's
const GATE = 4 / 7; // a small gate's size against today's (43.75% → 25%)
const REACH = 4; // m from a gate's middle: a stretch that ends nearer than this goes on to the gate

// A gate g standing at (gx, gz), and the wall's stretches (world points):
// shrinks it and its blockers. Returns the pieces of wall that close the gap,
// each [at the gate, at the wall], world points.
function shrinkGate(map, g, [gx, gz], runs, thick) {
  const c = Math.cos(g.ry), s = Math.sin(g.ry), W = g.W / 2, D = g.D / 2;
  const local = ([x, z]) => [(x - gx) * c - (z - gz) * s, (x - gx) * s + (z - gz) * c];
  const world = ([u, v]) => [gx + u * c + v * s, gz - u * s + v * c];
  const own = (b) => b.p.every((p) => { const [u, v] = local(p); return Math.abs(u) < W + 0.2 && Math.abs(v) < D + 0.2; });
  map.blockers = map.blockers.map((b) => (own(b) ? { ...b, p: b.p.map((p) => world(local(p).map((n) => n * GATE))) } : b));
  const ends = runs.flatMap((r) => [r[0], r.at(-1)]);
  const wings = [-1, 1].map((side) => {
    const near = ends.filter((p) => local(p)[0] * side > W * GATE && Math.hypot(...local(p)) < REACH).sort((a, b) => Math.hypot(...local(a)) - Math.hypot(...local(b)));
    return [world([side * (W * GATE - 0.1), 0]), near[0] || world([side * W, 0])];
  });
  for (const [a, b] of wings) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / len) * thick / 2, nz = ((b[0] - a[0]) / len) * thick / 2;
    map.blockers.push({ p: [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], wall: 1 });
  }
  Object.assign(g, { k: GATE, W: g.W * GATE, D: g.D * GATE, H: g.H * GATE, A: g.A * GATE, S: g.S * GATE });
  return wings;
}

export function quarterWalls(map) {
  // Naksan: the parapet stays chest high for the smaller people; the ground
  // at the wall's outer foot drops half as far.
  const d = map.meta?.districts?.find((o) => o.ridge), r = d?.ridge;
  if (r && !r.gate.k) {
    const [ox, oz] = d.offset || [0, 0];
    r.parapet *= PEOPLE_K;
    r.line = r.line.map(([x, z, h, step]) => [x, z, h, step * HEIGHT]);
    const runs = r.walls.map(([a, b]) => r.line.slice(a, b + 1).map(([x, z]) => [x + ox, z + oz]));
    r.wings = shrinkGate(map, r.gate, [r.gate.x + ox, r.gate.z + oz], runs, r.thick);
  }
  const world = (l) => (run) => run.map(([x, z]) => [x + l.x, z + l.z]);
  const back = (l) => (run) => run.map(([x, z]) => [x - l.x, z - l.z]);
  const north = map.landmarks.find((l) => l.type === 'northwall');
  if (north && !north.gates[0].k) {
    north.H *= HEIGHT;
    for (const g of north.gates) north.runs.push(...shrinkGate(map, g, [north.x + g.x, north.z + g.z], north.runs.map(world(north)), north.thick).map(back(north)));
  }
  const hill = map.landmarks.find((l) => l.type === 'namsan' && l.wall);
  if (hill && !hill.wall.gate.k) {
    const w = hill.wall;
    w.runs.push(...shrinkGate(map, w.gate, [hill.x + w.gate.x, hill.z + w.gate.z], w.runs.map(world(hill)), w.thick).map(back(hill)));
  }
}
