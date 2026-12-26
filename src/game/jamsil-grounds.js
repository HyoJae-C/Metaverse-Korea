// Jamsil Sports Complex (잠실종합운동장) and Asia Park at the all-1/4 size
// (?scale=quarter): what you see there (its land and houses are put into the map
// by game/quarter-places-east.js; tools/seoul-city/build_jamsil.py made the
// numbers). Paths, courts, car parks, halls and trees (game/park-grounds.js), and
// the Olympic Stadium: walk in through one of its four gates, under the stands,
// onto the track. Its look outside is plain until there are pictures.
import * as THREE from 'three';
import { buildParkGrounds } from './park-grounds.js';
import { painter } from './place-hills.js';

const WALL = 7.4, SEAT = [0.9, 6.3], GATE = 1.7; // m: the outer wall, the stands' first and last row, a gate's height
const SEATS = ['#4f7fb5', '#4f7fb5', '#5b8f6a', '#d9a441', '#c9563c'];

function stadium({ x, z, out, in: inn, gates, track, infield }) {
  const up = painter(), n = out.length;
  const at = (i, r, y) => { const a = (i - 0.5) / n * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; };
  // (a slice i runs from edge i to edge i + 1; an edge is half way between two measured rays)
  const mid = (l, i) => (l[(i + n - 1) % n] + l[i % n]) / 2, R = (i, t) => mid(inn, i) + (mid(out, i) - mid(inn, i)) * t, H = (t) => SEAT[0] + (SEAT[1] - SEAT[0]) * t;
  const face = (hex, ...quads) => {
    const p = quads.flatMap(([a, b, c, d]) => [...a, ...b, ...c, ...a, ...c, ...d]);
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); up.add(g, hex);
  };
  const low = (GATE + 0.15 - SEAT[0]) / (SEAT[1] - SEAT[0]); // (over a gate the stand starts higher up)
  for (let i = 0; i < n; i++) {
    const gate = gates.includes(i), j = i + 1, t0 = gate ? low : 0;
    const strip = (hex, ta, ya, tb, yb) => face(hex, [at(i, R(i, ta), ya), at(j, R(j, ta), ya), at(j, R(j, tb), yb), at(i, R(i, tb), yb)]);
    strip(i % 6 === 3 ? '#b5b0a5' : SEATS[Math.floor(i / 6) % SEATS.length], t0, H(t0), 0.46, H(0.46)); // the lower stand, an aisle now and then
    strip('#a8a398', 0.46, H(0.46), 0.52, H(0.46) + 0.5);
    strip(i % 6 === 3 ? '#b5b0a5' : SEATS[Math.floor(i / 6 + 2) % SEATS.length], 0.52, H(0.46) + 0.5, 0.97, SEAT[1]);
    strip('#a8a398', t0, gate ? GATE : 0, t0, H(t0));
    strip('#bdb8ac', 1, gate ? GATE : 0, 1, WALL);
    strip('#d9d6ce', 1.015, WALL + 0.15, 0.4, WALL + 1.1); // the roof over the stands
    strip('#a9a499', 1.015, WALL - 0.15, 1.015, WALL + 0.15); strip('#a9a499', 0.4, WALL + 0.95, 0.4, WALL + 1.1);
    if (gate) {
      strip('#8f8a7f', t0, GATE, 1, GATE);
      for (const e of [i, j]) face('#9a958a', [at(e, R(e, 0), 0), at(e, R(e, 1), 0), at(e, R(e, 1), H(1) - 0.1), at(e, R(e, 0), H(0) - 0.1)]);
    }
  }
  const shape = (p) => new THREE.Shape(p.map(([a, b]) => new THREE.Vector2(a, -b))), oval = shape(track);
  oval.holes.push(new THREE.Path(infield.map(([a, b]) => new THREE.Vector2(a, -b))));
  for (const [s, hex, y] of [[oval, '#b9583f', 0.034], [shape(infield), '#6fae5c', 0.035]]) up.add(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(0, y, 0), hex);
  // The lines between the lanes.
  const grow = (k) => track.map(([a, b]) => [a + (x - a) * k, b + (z - b) * k]);
  for (const k of [0.03, 0.065, 0.1]) { const l = grow(k); l.forEach(([a, b], i) => { const [c, d] = l[(i + 1) % l.length], w = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / w * 0.03, nz = (c - a) / w * 0.03; face('#f4efe6', [[a - nx, 0.045, b - nz], [a + nx, 0.045, b + nz], [c + nx, 0.045, d + nz], [c - nx, 0.045, d - nz]]); }); }
  return up.mesh('olympic-stadium', new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
}

export function build({ scene, data, lowSpec = false }) {
  const group = new THREE.Group();
  group.name = 'jamsil';
  const bowl = stadium(data.stadium_);
  bowl.castShadow = !lowSpec;
  group.add(bowl);
  const park = buildParkGrounds({ scene: group, real: data, y: () => 0, lowSpec });
  scene.add(group);
  const [x0, z0, x1, z1] = data.box;
  return {
    group,
    update(p, dt) {
      group.visible = Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) < 520;
      if (group.visible) park.update(p, dt);
    },
  };
}
