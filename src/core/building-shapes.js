// What a street building is besides a box (Yozi 2026-12-27: the streets read
// as one simple block copied; could the buildings have a design?). Seoul's
// own: a low wall round a flat roof, the stair tower up to it (옥탑) with a
// yellow or blue water tank, a tiled gable on an old house, the top floors of
// a small office block stepped back from the street, the plant room on a tower.
//
// All of it goes into the two meshes the buildings already are (walls, roofs:
// core/world.js makeBuildings), a few triangles a building, picked by the
// building's own corner and height so it is the same every time. Sizes are in
// storeys (core/world-scale.js STOREY_M), so they follow the city's size.
import { BRICK, CONCRETE, TILE, STONE, STUCCO, GLASS, MIRROR, PLAIN, storeysOf } from './facades.js';
import { STOREY_M as ST, BAY_M } from './world-scale.js';
import { groundOf, HOUSE } from './ground-floors.js';

const hash = (n) => { let a = (n + 0x9e3779b9) | 0; a = Math.imul(a ^ (a >>> 16), 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
const OLD = new Set([BRICK, CONCRETE, TILE, STONE, STUCCO]); // (the walls of a house or a walk-up)
const GABLES = [0xb5523a, 0x8f4636, 0x3f7078, 0x4c5661, 0x35618c, 0x6d7c4e, 0xb5523a, 0x5d6068];
const TANKS = [0xe9bf3f, 0xe9bf3f, 0x4f8fc9, 0xcfd3d6];

// p moved in by d (p counter-clockwise in x, -z, as makeBuildings has it), or
// null where a corner is too sharp or a side would vanish.
export function inset(p, d) {
  const n = p.length, out = [];
  const norm = (i) => { const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n], l = Math.hypot(x2 - x1, z2 - z1) || 1; return [(z2 - z1) / l, -(x2 - x1) / l]; };
  for (let i = 0; i < n; i++) {
    const a = norm((i + n - 1) % n), b = norm(i), k = 1 + a[0] * b[0] + a[1] * b[1];
    if (k < 0.35) return null;
    out.push([p[i][0] + (d * (a[0] + b[0])) / k, p[i][1] + (d * (a[1] + b[1])) / k]);
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ox = p[j][0] - p[i][0], oz = p[j][1] - p[i][1], nx = out[j][0] - out[i][0], nz = out[j][1] - out[i][1];
    if (ox * nx + oz * nz < 0.25 * (ox * ox + oz * oz)) return null; // (a side turned round or all but gone)
  }
  return out;
}

// What the building has: { gable, step, parapet, hut, tank, crown } (each
// absent or its sizes). f: its wall (facadeOf). storeys: whole storeys up it.
// free: no shop door can stand on it (the buildings between the districts), so
// its ground floor may be open on pillars (필로티) and balconies may hang off it.
export function shapeOf(b, p, f, storeys, free = false) {
  if (f.kind === PLAIN || b.roof || b.wall || b.custom || b.y != null) return null; // (a kiosk, a landmark, a hillside house: as drawn)
  const seed = Math.round(b.p[0][0] * 10) * 40503 ^ Math.round(b.p[0][1] * 10) * 92821 ^ Math.round((b.h0 ?? b.h) * 10) * 68917;
  const r = (k) => hash(seed + k);
  const quad = p.length === 4, glass = f.kind === GLASS || f.kind === MIRROR;
  let short = Infinity;
  for (let i = 0; i < p.length; i++) short = Math.min(short, Math.hypot(p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1]));
  const s = {};
  if (quad && storeys <= 3 && !b.f && !glass && short > 2.2 * ST && short < 14 * ST && r(1) < (storeys < 3 ? 0.65 : 0.3)) {
    return { gable: { rise: Math.min(0.95 * ST, short * 0.32), colour: GABLES[Math.floor(r(2) * GABLES.length)] } };
  }
  if (quad && !b.f && !glass && storeys >= 4 && storeys <= 12 && short > 3.4 * BAY_M && r(3) < 0.3) {
    const up = storeys >= 7 ? 2 : 1, q = inset(p, 0.75 * ST);
    if (q) s.step = { up, q };
  }
  if (p.length <= 8 && r(4) < (glass ? 0.4 : 0.8)) s.parapet = (glass ? 0.14 : 0.2 + 0.16 * r(5)) * ST;
  const top = s.step ? s.step.q : p;
  if (quad && storeys > 12) { const q = inset(top, 1.4 * ST); if (q && r(6) < 0.7) s.crown = { q, h: (0.8 + 0.5 * r(7)) * ST }; }
  else if (quad && storeys >= 2 && short > (s.step ? 4.4 : 2.8) * ST && !glass) {
    if (r(8) < 0.6) s.hut = { u: r(9) < 0.5 ? 0 : 1, v: r(10) < 0.5 ? 0 : 1 }; // (which corner the stair tower stands in, flush with the walls)
    if (OLD.has(f.kind) && storeys <= 8 && r(11) < (s.hut ? 0.7 : 0.3)) s.tank = { colour: TANKS[Math.floor(r(12) * TANKS.length)], u: 0.7, v: 0.35 };
  }
  if (free && quad && !glass && storeys >= 2 && storeys <= 6 && short > 3 * ST && short < 16 * ST) {
    if (!s.step && storeys >= 3 && r(13) < 0.3) { const core = inset(p, 0.5 * ST), posts = inset(p, 0.1 * ST); if (core && posts) s.piloti = { core, posts }; }
    // Balconies are a home's (Yozi 2026-12-28: none needed off the housing streets): a brick, tile
    // or stucco walk-up whose ground floor is a house's door, not a shop or a shutter.
    const home = (f.kind === BRICK || f.kind === TILE || f.kind === STUCCO) && groundOf({ bays: 3, r: ((f.pick * 37) % 64) / 64 }) === HOUSE;
    if (home && r(14) < 0.6) { s.balcony = { deep: (0.2 + 0.1 * r(15)) * ST, from: s.piloti ? 2 : 1, to: storeys - (s.step ? s.step.up : 0) }; if (s.balcony.to <= s.balcony.from) delete s.balcony; }
  }
  return s.step || s.parapet || s.hut || s.tank || s.crown || s.piloti || s.balcony ? s : null;
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const at = (q, u, v) => mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v); // (a point inside a four-cornered roof)

// Draws the building. E: { wall(ring, y0, y1, v0, v1), flat(ring, y, colour),
// face(points [[x, y, z]…], colour) } from makeBuildings. wallHex / roofHex:
// the building's wall paint and roof colour. Returns false for a plain box
// (makeBuildings draws that itself).
export function drawShape(E, b, p, f, base, top, wallHex, roofHex, free) {
  const storeys = storeysOf(top - base), s = shapeOf(b, p, f, storeys, free), sh = (top - base) / storeys;
  if (!s) return false;
  const shade = (hex, k) => ((Math.min(255, ((hex >> 16) & 255) * k) | 0) << 16) | ((Math.min(255, ((hex >> 8) & 255) * k) | 0) << 8) | (Math.min(255, (hex & 255) * k) | 0);
  const rim = (ring, y, h, hex = shade(wallHex, 0.93)) => { for (let i = 0; i < ring.length; i++) { const a = ring[i], c = ring[(i + 1) % ring.length]; E.face([[a[0], y, a[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [a[0], y + h, a[1]]], hex); } };
  const box = (c, ax, w, d, y, h, side, lid) => { // (ax: unit vector along w)
    const px = [-ax[1], ax[0]], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + (ax[0] * i * w) / 2 + (px[0] * j * d) / 2, c[1] + (ax[1] * i * w) / 2 + (px[1] * j * d) / 2]);
    for (let i = 0; i < 4; i++) { const a = k[i], e = k[(i + 1) % 4]; E.face([[a[0], y, a[1]], [e[0], y, e[1]], [e[0], y + h, e[1]], [a[0], y + h, a[1]]], shade(side, i % 2 ? 0.86 : 1)); }
    if (lid) E.face(k.map(([x, z]) => [x, y + h, z]), lid);
    return k;
  };

  if (s.gable) {
    E.wall(p, base, top, 0, storeys);
    // The ridge runs the long way: between the middles of the two short sides.
    const l0 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l1 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    const q = l0 < l1 ? p : [p[1], p[2], p[3], p[0]]; // (q0-q1 and q2-q3: the short sides)
    const m0 = mix(q[0], q[1], 0.5), m1 = mix(q[2], q[3], 0.5), y = top + s.gable.rise, P = (c, h) => [c[0], h, c[1]];
    E.face([P(q[1], top), P(q[2], top), P(m1, y), P(m0, y)], s.gable.colour);
    E.face([P(q[3], top), P(q[0], top), P(m0, y), P(m1, y)], shade(s.gable.colour, 0.88));
    E.face([P(q[0], top), P(q[1], top), P(m0, y)], shade(wallHex, 0.95));
    E.face([P(q[2], top), P(q[3], top), P(m1, y)], shade(wallHex, 0.95));
    return true;
  }

  let roof = p, mid = top, foot = base, v0 = 0;
  if (s.piloti) { // the ground floor open for parking: a dark core, a post at each corner
    foot = base + sh; v0 = 1;
    E.flat(p, foot, 0x9a9da1);
    rim(s.piloti.core, base, sh, 0x6d7278);
    for (const c of s.piloti.posts) box(c, [1, 0], 0.17 * ST, 0.17 * ST, base, sh, shade(wallHex, 0.9), 0);
  }
  if (s.balcony) { // along the middle of its longest wall, one a storey
    let k = 0, best = 0;
    for (let i = 0; i < 4; i++) { const l = Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]); if (l > best) { best = l; k = i; } }
    const a = mix(p[k], p[(k + 1) % 4], 0.24), c = mix(p[k], p[(k + 1) % 4], 0.76), dx = (c[0] - a[0]), dz = (c[1] - a[1]), l = Math.hypot(dx, dz) || 1;
    const o = [(-dz / l) * s.balcony.deep, (dx / l) * s.balcony.deep], a2 = [a[0] + o[0], a[1] + o[1]], c2 = [c[0] + o[0], c[1] + o[1]];
    for (let n = s.balcony.from; n < Math.min(s.balcony.to, s.balcony.from + 6); n++) {
      const y = base + n * sh - 0.1 * ST, h = 0.3 * ST, P = (q, yy) => [q[0], yy, q[1]];
      E.face([P(a2, y), P(c2, y), P(c2, y + h), P(a2, y + h)], shade(wallHex, 0.98));
      E.face([P(a, y), P(a2, y), P(a2, y + h), P(a, y + h)], shade(wallHex, 0.9));
      E.face([P(c2, y), P(c, y), P(c, y + h), P(c2, y + h)], shade(wallHex, 0.9));
      E.face([P(a, y), P(c, y), P(c2, y), P(a2, y)], shade(wallHex, 0.72));
      E.face([P(a, y + h), P(a2, y + h), P(c2, y + h), P(c, y + h)], shade(wallHex, 0.97));
    }
  }
  if (s.step) {
    mid = top - s.step.up * sh; // (whole storeys of the wall's own height)
    E.wall(p, foot, mid, v0, storeys - s.step.up);
    E.flat(p, mid, roofHex);
    if (s.parapet) rim(p, mid, s.parapet * 0.8);
    roof = s.step.q;
    E.wall(roof, mid, top, storeys - s.step.up, storeys);
  } else E.wall(p, foot, top, v0, storeys);
  E.flat(roof, top, roofHex);
  if (s.parapet) rim(roof, top, s.parapet);

  const ax = (() => { const dx = roof[1][0] - roof[0][0], dz = roof[1][1] - roof[0][1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; })();
  if (s.crown) box(at(s.crown.q, 0.5, 0.5), ax, Math.hypot(s.crown.q[1][0] - s.crown.q[0][0], s.crown.q[1][1] - s.crown.q[0][1]), Math.hypot(s.crown.q[2][0] - s.crown.q[1][0], s.crown.q[2][1] - s.crown.q[1][1]), top, s.crown.h, 0xb4b8bc, 0x9aa0a6);
  let tankAt = s.tank && at(roof, s.tank.u, s.tank.v), tankY = top;
  if (s.hut) {
    const w = 1.3 * ST, d = 1.05 * ST, h = 0.95 * ST;
    const l0 = Math.hypot(roof[1][0] - roof[0][0], roof[1][1] - roof[0][1]), l1 = Math.hypot(roof[3][0] - roof[0][0], roof[3][1] - roof[0][1]);
    const fu = (w / 2 + 0.01) / l0, fv = (d / 2 + 0.01) / l1, c = at(roof, s.hut.u ? 1 - fu : fu, s.hut.v ? 1 - fv : fv);
    box(c, ax, w, d, top, h, shade(wallHex, 1.04), shade(roofHex, 0.9));
    // Its door, on the side that looks over the roof.
    const side = s.hut.v < 0.5 ? -1 : 1, px = [-ax[1] * side, ax[0] * side], dc = [c[0] + px[0] * (d / 2 + 0.004), c[1] + px[1] * (d / 2 + 0.004)], hw = 0.2 * ST;
    E.face([[dc[0] - ax[0] * hw, top, dc[1] - ax[1] * hw], [dc[0] + ax[0] * hw, top, dc[1] + ax[1] * hw], [dc[0] + ax[0] * hw, top + 0.66 * ST, dc[1] + ax[1] * hw], [dc[0] - ax[0] * hw, top + 0.66 * ST, dc[1] - ax[1] * hw]], 0x4a5058);
    if (s.tank) { tankAt = [c[0] - ax[0] * w * 0.14, c[1] - ax[1] * w * 0.14]; tankY = top + h; } // (the tank stands on the stair tower)
  }
  if (s.tank) {
    const r = 0.3 * ST, h = 0.5 * ST, y = tankY + 0.07 * ST, ring = [];
    for (let i = 0; i < 6; i++) ring.push([tankAt[0] + Math.cos((i * Math.PI) / 3) * r, tankAt[1] + Math.sin((i * Math.PI) / 3) * r]);
    for (let i = 0; i < 6; i++) { const a = ring[i], c = ring[(i + 1) % 6]; E.face([[a[0], y, a[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [a[0], y + h, a[1]]], shade(s.tank.colour, 0.82 + 0.18 * Math.abs(Math.cos((i * Math.PI) / 3 + 0.5)))); }
    E.face(ring.map(([x, z]) => [x, y + h, z]), shade(s.tank.colour, 1.06));
  }
  return true;
}
