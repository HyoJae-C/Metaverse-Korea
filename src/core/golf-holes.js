// The nine holes of the screen golf room's virtual course ("MODU Virtual
// CC"), and how a short description becomes a hole the physics can play
// (core/golf-physics.js). A made-up course: no real one is copied.
//
// Game metres, at the map's 1/4: a 70 m hole here is a real 280 m par 4.
// Each hole starts at its own (0, 0) and plays towards +z.
//
//   par, line: the middle of the fairway from the tee to the green ([x, z]…,
//   the last point is the pin), width: the fairway's, green: its radius,
//   sand / water: [[x, z, r]…] round bunkers and ponds, slope: the green's
//   downhill pull [x, z] in m/s², island: the green sits in a pond, hills:
//   [[x, z, height, radius]…] round mounds (a tee on one plays downhill).
import { inPoly } from './golf-physics.js';

export const SCREEN_HOLES = [
  { par: 4, line: [[0, 0], [0, 70]], width: 12, green: 6, sand: [[-8, 66, 2.2]], hills: [[0, 0, 1.2, 9], [-9, 32, 1.4, 10], [8, 48, 1, 9], [14, 74, 2, 12]] },
  { par: 3, line: [[0, 0], [0, 28]], width: 8, green: 5.5, water: [[0, 14, 5]], sand: [[7, 30, 2]], hills: [[0, -2, 2.1, 8], [-12, 30, 1.8, 9], [3, 38, 1.6, 9]] },
  { par: 4, line: [[0, 0], [0, 50], [22, 82]], width: 12, green: 6, sand: [[9, 52, 2.6], [15, 86, 2]], slope: [0.25, 0], hills: [[0, 26, 1.6, 13], [-10, 56, 2.2, 11], [24, 62, 1.4, 10], [30, 90, 2, 11]] },
  { par: 5, line: [[0, 0], [-4, 60], [0, 128]], width: 13, green: 6.5, water: [[11, 92, 6]], sand: [[-9, 124, 2.4]], hills: [[0, 0, 1.5, 10], [6, 34, 1.5, 12], [-12, 70, 2, 13], [-6, 104, 1.2, 10], [8, 136, 2.2, 12]] },
  { par: 3, line: [[0, 0], [0, 36]], width: 9, green: 5.5, sand: [[-6.5, 34, 2], [6.5, 34, 2], [0, 43, 2]], slope: [0, -0.3], hills: [[0, 38, 1.8, 14], [-10, 14, 1.2, 8]] },
  { par: 4, line: [[0, 0], [0, 46], [-20, 76]], width: 11, green: 6, water: [[-13, 44, 7]], sand: [[-26, 72, 2]], hills: [[0, 0, 1.6, 9], [8, 30, 1.6, 11], [4, 62, 2, 11], [-30, 84, 2, 11]] },
  { par: 5, line: [[0, 0], [3, 56], [0, 116]], width: 9, green: 5.5, sand: [[8, 62, 2.2], [-6, 36, 2.2], [6, 118, 2]], slope: [-0.3, 0.1], hills: [[-8, 20, 1.6, 10], [10, 44, 1.8, 11], [-8, 78, 1.6, 12], [8, 96, 1.4, 10], [-8, 122, 1.8, 10]] },
  { par: 3, line: [[0, 0], [0, 23]], width: 0, green: 5, island: 10, hills: [[0, -1, 2.4, 9], [-22, 28, 1.6, 8]] },
  { par: 5, line: [[0, 0], [0, 55], [18, 100], [18, 126]], width: 12, green: 6.5, water: [[4, 86, 6]], sand: [[25, 122, 2.4], [9, 58, 2.4]], slope: [0.2, 0.2], hills: [[0, 0, 1.4, 9], [-8, 30, 1.8, 12], [-8, 66, 2, 12], [26, 92, 1.8, 11], [8, 118, 1.4, 9], [26, 134, 2, 11]] },
];

const circle = (cx, cz, r, n = 20) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cz + Math.sin((i / n) * Math.PI * 2) * r]);

// The fairway: the line widened to both sides, stopping short of the tee.
function strip(line, width) {
  const left = [], right = [];
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = (b[1] - a[1]) / len, nz = -(b[0] - a[0]) / len;
    let [x, z] = line[i];
    if (i === 0) { x += ((b[0] - a[0]) / len) * 4; z += ((b[1] - a[1]) / len) * 4; }
    left.push([x + (nx * width) / 2, z + (nz * width) / 2]);
    right.push([x - (nx * width) / 2, z - (nz * width) / 2]);
  }
  return [...left, ...right.reverse()];
}

// A hole the physics can play, plus what the view draws: { no, par, tee, pin,
// bounds, shapes, line, length, trees: [[x, z, h]…] }.
export function makeHole(def, no = 1) {
  const line = def.line, pin = line[line.length - 1];
  const xs = line.map((p) => p[0]), zs = line.map((p) => p[1]);
  const pad = 20;
  const box = [Math.min(...xs) - pad, Math.min(...zs) - 8, Math.max(...xs) + pad, Math.max(...zs) + 16];
  const bounds = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
  const shapes = [];
  if (def.width) shapes.push({ k: 'fairway', p: strip(line, def.width) });
  if (def.island) shapes.push({ k: 'water', p: circle(pin[0], pin[1], def.island, 28) });
  for (const [x, z, r] of def.water || []) shapes.push({ k: 'water', p: circle(x, z, r) });
  shapes.push({ k: 'green', c: [pin[0], pin[1]], r: def.green, ...(def.slope ? { slope: def.slope } : {}) });
  for (const [x, z, r] of def.sand || []) shapes.push({ k: 'bunker', c: [x, z], r });
  shapes.push({ k: 'tee', p: [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]] });
  let length = 0;
  for (let i = 1; i < line.length; i++) length += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  // Trees in the rough, the same every time (no randomness): a grid, kept
  // off the fairway, the green, the tee and the water.
  const trees = [];
  const clearOf = (x, z, d) => [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].every(([dx, dz]) => inPoly(x + dx, z + dz, bounds) && !shapes.some((s) => (s.r != null ? Math.hypot(x + dx - s.c[0], z + dz - s.c[1]) <= s.r : inPoly(x + dx, z + dz, s.p))));
  for (let z = box[1] + 3, row = 0; z < box[3]; z += 6, row++) {
    for (let x = box[0] + 2 + (row % 2) * 3.5, col = 0; x < box[2]; x += 7, col++) {
      const h = 1.8 + ((row * 7 + col * 13 + no * 5) % 10) * 0.22;
      if (clearOf(x, z, 2.5)) trees.push([x, z, +h.toFixed(2)]);
    }
  }
  return { no, par: def.par, tee: [0, 0], pin: [pin[0], pin[1]], bounds, shapes, hills: def.hills || [], line, length: Math.round(length), trees };
}

export const screenCourse = () => SCREEN_HOLES.map((d, i) => makeHole(d, i + 1));
export const coursePar = (holes) => holes.reduce((n, h) => n + h.par, 0);

// The wind on each hole of a round: the same for the same seed (a round's
// number), so a round can be played again shot for shot. m/s², up to 1.2.
export function windFor(seed, no) {
  let s = (Math.imul(seed | 0, 2654435761) ^ Math.imul(no + 1, 40503)) >>> 0;
  const next = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  const a = next() * Math.PI * 2, m = next() * 1.2;
  return { x: +(Math.sin(a) * m).toFixed(3), z: +(Math.cos(a) * m).toFixed(3) };
}
