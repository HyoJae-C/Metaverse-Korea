#!/usr/bin/env node
// Where the ways up meet Namsan's summit plaza, after it grew to 37.5%
// (Yozi 2026-12-04: "the ground is bumpy and doesn't line up" at the city
// wall and where you arrive):
//
//   - the trail from Sowol-ro came up the east side and then ran on round
//     the plaza's south rim, half on it, for ~25 m (the old, smaller plaza
//     left room for it there). It now ends where it first comes to the
//     plaza, carried straight in to 1 m inside its edge;
//   - a stretch of the city wall that starts on the plaza (the east one,
//     1.3 m in) or ends on it now stops `wallOff` m outside its edge.
//
// Run after build-namsan-plaza.mjs, then build-namsan-terrain.mjs (the
// ways up) and build-namsan-cable.mjs:
//   node scripts/build-namsan-joins.mjs
// (Running it again changes nothing.)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { namsanFlat } from '../src/core/namsan-shape.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAP = path.join(root, 'public', 'regions', 'another-seoul', 'districts', 'itaewon.json');
const itaewon = JSON.parse(readFileSync(MAP, 'utf8'));
const hill = itaewon.landmarks.find((l) => l.type === 'namsan');
const r1 = (v) => Math.round(v * 10) / 10;

export const NAMSAN_JOINS = {
  touch: 0.5, // m: a trail has come to the plaza once its edge is this close to the plaza's edge
  inside: 1, // m: and then goes on straight at the tower to this far inside it
  wallOff: 0.5, // m: the wall stops this far outside the plaza's edge
};
const C = NAMSAN_JOINS;
const rOf = ([x, z]) => Math.hypot(x - hill.px, z - hill.pz);
const flatOf = ([x, z]) => namsanFlat(hill, Math.atan2(z - hill.pz, x - hill.px));
const past = (p) => rOf(p) - flatOf(p); // m outside the plaza's edge (< 0: on it)
const why = [];

// The trail from Sowol-ro: the first point (every 0.5 m) where its edge
// comes to the plaza; from there straight at the tower to `inside` in.
{
  const run = hill.trail, half = (hill.trailW || 3) / 2;
  let cut = null;
  for (let k = 1; k < run.length && !cut; k++) {
    const a = run[k - 1], b = run[k], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
    for (let q = 1; q <= n; q++) {
      const p = [a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n];
      if (past(p) < half + C.touch) { cut = { k, p }; break; }
    }
  }
  if (cut) {
    const was = run.length, p = cut.p.map(r1), a = Math.atan2(p[1] - hill.pz, p[0] - hill.px), d = rOf(p), to = flatOf(p) - C.inside;
    const tail = [];
    for (let q = 1, n = Math.max(1, Math.ceil((d - to) / 2)); q <= n; q++) { const r = d - ((d - to) * q) / n; tail.push([r1(hill.px + Math.cos(a) * r), r1(hill.pz + Math.sin(a) * r)]); }
    const end = run.at(-1);
    run.splice(cut.k, run.length - cut.k, p, ...tail);
    // (and its line on the map, the same points on the district's grid)
    const road = itaewon.roads.find((r) => r.nw);
    if (road) road.p = run.map(([x, z]) => [r1(x + hill.x), r1(z + hill.z)]);
    if (run.length !== was || run.at(-1)[0] !== end[0] || run.at(-1)[1] !== end[1]) why.push(`the summit trail: ends where it first comes to the plaza (${r1(d)} m from the tower), carried ${r1(d - to)} m straight in; it used to run on round its south rim`);
  }
}

// The city wall: off the plaza at both ends.
(hill.wall?.runs || []).forEach((run, i) => {
  if (run.length < 2) return;
  const trimEnd = (pts) => { // the end at pts[0]
    let k = 0;
    while (k < pts.length - 1 && past(pts[k + 1]) < C.wallOff) k++;
    if (past(pts[k]) >= C.wallOff) return null;
    const a = pts[k], b = pts[k + 1];
    let lo = 0, hi = 1; // (a on the plaza, b off it: where it crosses wallOff)
    for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (past([a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m]) < C.wallOff) lo = m; else hi = m; }
    const p = [r1(a[0] + (b[0] - a[0]) * hi), r1(a[1] + (b[1] - a[1]) * hi)];
    return [p, ...pts.slice(k + 1)];
  };
  let pts = run, changed = false;
  const s = trimEnd(pts);
  if (s) { pts = s; changed = true; }
  const e = trimEnd([...pts].reverse());
  if (e) { pts = e.reverse(); changed = true; }
  if (changed && pts.length >= 2 && JSON.stringify(pts) !== JSON.stringify(run)) { run.splice(0, run.length, ...pts); why.push(`the city wall run ${i}: stops ${C.wallOff} m off the plaza's edge`); }
});

if (why.length) hill.trailWhy = [...(hill.trailWhy || []).filter((t) => !why.includes(t)), ...why];
writeFileSync(MAP, JSON.stringify(itaewon));
console.log(why.length ? why.join('\n') : 'Namsan joins: nothing to change');
