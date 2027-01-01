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
import { BRICK, CONCRETE, TILE, STONE, STUCCO, GLASS, MIRROR, PLAIN, storeysOf, baysOf } from './facades.js';
import { STOREY_M as ST, BAY_M } from './world-scale.js';
import { groundOf, HOUSE, SHOPFRONT, SHUTTER, GROUND_SHIFT } from './ground-floors.js';
import { SHOPS, VILLA, HOUSE as BRICK_HOUSE, OLDSHOP, WORKS, NEW, OFFICE, FLATS, CORNER, BATH, CHURCH, CAFE, CENTER, PARKING, ACADEMY, CLINIC, ROOMS, MARKET, ROWS, PENT, typeSeed } from './building-types.js';
import { flatTop, moodOf } from './building-moods.js';
import { CUTE, SWEET, chubby, cornerCuts, letterShapes, roundRing } from './cute.js';
import { lightSeed } from './night-lights.js';
import { TRADES, STAIR, SHOP_TRADES, TRADES_OF, tradesNamed, signAt, bladeAt } from './type-layers.js';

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
const lenOf = (a, c) => Math.hypot(c[0] - a[0], c[1] - a[1]);
// The outline turned so that its first side is the one on the street (b.fm: that side's middle).
export function facing(p, fm) {
  let k = 0, best = Infinity;
  if (fm) for (let i = 0; i < p.length; i++) { const c = p[(i + 1) % p.length], d = Math.hypot((p[i][0] + c[0]) / 2 - fm[0], (p[i][1] + c[1]) / 2 - fm[1]); if (d < best) { best = d; k = i; } }
  return [...p.slice(k), ...p.slice(0, k)];
}
// A neighbourhood's own trades between the ones found anywhere.
const mixed = new Map();
function localTrades(mood) {
  if (!mixed.has(mood)) { const own = mood?.trades ? tradesNamed(mood.trades) : []; mixed.set(mood, own.length ? SHOP_TRADES.filter((i) => !own.includes(i)).slice(0, 13).flatMap((i, k) => (k % 2 ? [i] : [own[(k / 2) % own.length], i])) : SHOP_TRADES); }
  return mixed.get(mood);
}
// The same for a building with a type (core/building-types.js); p: facing().
function typeShape(b, p, f, storeys) {
  const seed = typeSeed(b), r = (k) => hash(seed + 200 + k), quad = p.length === 4, T = b.ty, s = {};
  const front = lenOf(p[0], p[1]), deep = quad ? Math.min(lenOf(p[1], p[2]), lenOf(p[3], p[0])) : 0, short = quad ? Math.min(front, deep, lenOf(p[2], p[3])) : 0;
  const bays = baysOf(front), sign = f.ground === SHOPFRONT || f.ground === SHUTTER;
  const own = { [BATH]: 'bath', [CHURCH]: 'church', [CAFE]: 'cafe', [PARKING]: 'parking', [ACADEMY]: 'academy', [CLINIC]: 'clinic' }[T];
  if (T === CORNER && b.co) { // the corner on the crossing cut off, a face of its own there
    const k = p.findIndex((c) => c === b.co || lenOf(c, b.co) < 0.01), n = p.length, d = Math.min(1.1 * BAY_M, 0.36 * Math.min(lenOf(p[k], p[(k + 1) % n]), lenOf(p[k], p[(k + n - 1) % n])));
    if (k === 0 || k === 1) {
      const to = (q) => mix(p[k], q, d / lenOf(p[k], q)), ring = [...p.slice(0, k), to(p[(k + n - 1) % n]), to(p[(k + 1) % n]), ...p.slice(k + 1)];
      s.ring = k ? ring : [...ring.slice(1), ring[0]];
    }
  }
  if (sign && bays >= 2) s.signs = { ground: !b.gs, up: T === SHOPS ? 0.8 : T === ACADEMY || T === CLINIC ? 1 : T === CORNER ? (moodOf(b)?.quiet ? 0 : 0.45) : 0, from: b.gs ? 2 : 1, blade: T === CLINIC && !b.gs ? 1 : (T === SHOPS || T === CORNER) && !b.gs && storeys >= 3 && r(1) < 0.65 ? Math.floor(r(2) * 4) : -1, n: T === MARKET ? 9 : T === NEW || T === WORKS || own ? 1 : 3, trades: TRADES_OF[T === WORKS ? 'works' : own] || localTrades(moodOf(b)), top: T === ROOMS ? TRADES_OF.rooms[0] : -1, seed };
  if (own && !s.signs && !b.gs) s.signs = { ground: true, up: 0, from: 1, blade: -1, n: 1, trades: TRADES_OF[own], top: -1, seed };
  if (T === PARKING && s.signs) s.signs.top = TRADES_OF.parking[0];
  const flat = flatTop(b);
  if (quad && !flat && (T === OLDSHOP || T === WORKS) && short > 1.6 * ST && short < 16 * ST) {
    const works = T === WORKS;
    s.gable = { rise: Math.min((works ? 1.15 : 0.8) * ST, short * (works ? 0.36 : 0.28)), colour: works ? [0x5b6066, 0x7a8288, 0x8f4636, 0x4f6f86][Math.floor(r(3) * 4)] : GABLES[Math.floor(r(3) * GABLES.length)] };
    return s;
  }
  if (quad && T === CHURCH) { s.gable = { rise: Math.min(1.7 * ST, front * 0.55), colour: 0x4d545c, end: true }; s.spire = true; return s; }
  if (quad && !flat && T === CAFE) { s.gable = { rise: Math.min(0.75 * ST, short * 0.3), colour: [0x474d55, 0x6b4a3a, 0x3f5560][Math.floor(r(3) * 3)] }; return s; }
  if (quad && T === ROWS) {
    if (short < 9 * ST && !flat) s.gable = { rise: Math.min(0.7 * ST, short * 0.24), colour: [0xb5523a, 0x8f4636, 0x3f7078][Math.floor(r(3) * 3)] };
    s.balcony = { deep: 0.22 * ST, from: 1, to: storeys, side: 0, a: 0.1, w: 0.32, twin: 0.58 };
    return s;
  }
  s.parapet = (T === OFFICE || T === CENTER ? 0.14 : T === NEW ? 0.12 : 0.2 + 0.14 * r(4)) * ST;
  if (!quad) return s;
  const hut = () => { if (short > 2.8 * ST) s.hut = { u: r(5) < 0.5 ? 0 : 1, v: 1 }; };
  if (T === CORNER && !s.ring) hut();
  if (T === MARKET || T === ACADEMY || T === ROOMS || T === CLINIC) hut();
  if (T === BATH) s.chimney = { u: r(5) < 0.5 ? 0.14 : 0.86, v: 0.5, h: (3 + r(6)) * ST };
  if (T === PARKING || T === CENTER) { const q = inset(p, 0.9 * ST); if (q && T === CENTER) s.crown = { q, h: 0.7 * ST }; }
  if (T === PENT) { s.green = r(5) < 0.7; s.room = { u: r(6) < 0.5 ? 0.3 : 0.7, w: 0.5 * front, d: 0.5 * deep }; if (r(9) < 0.6) s.tank = { colour: TANKS[Math.floor(r(10) * TANKS.length)], u: s.room.u < 0.5 ? 0.82 : 0.18, v: 0.7 }; }
  if (T === SHOPS) { hut(); if (!b.gs && bays >= 3) s.stairBay = r(6) < 0.5 ? 1 : 2; }
  if (T === VILLA) {
    if (storeys >= 4 && short > 3 * ST) { const q = inset(p, 0.55 * ST); if (q) s.step = { up: 1, q }; }
    if (deep > 2.4 * ST && front > 2.6 * ST) {
      const back = [at(p, 0.02, 0.62), at(p, 0.98, 0.62), at(p, 0.98, 0.98), at(p, 0.02, 0.98)], n = Math.max(1, Math.round(front / (3.2 * BAY_M)));
      s.piloti = { core: back, posts: Array.from({ length: n + 1 }, (_, i) => at(p, 0.03 + (0.94 * i) / n, 0.05)), cars: Array.from({ length: n }, (_, i) => (r(20 + i) < 0.75 ? [0.03 + (0.94 * (i + 0.5)) / n, Math.floor(r(30 + i) * 5)] : null)).filter(Boolean) };
    }
    if (front > 3 * BAY_M && r(7) < 0.75) s.balcony = { deep: 0.24 * ST, from: s.piloti ? 1 : 1, to: storeys - (s.step ? 1 : 0), side: 0, a: r(8) < 0.5 ? 0.08 : 0.56, w: 0.36 };
  }
  if (T === BRICK_HOUSE) {
    hut();
    if (r(9) < 0.65) s.tank = { colour: TANKS[Math.floor(r(10) * TANKS.length)], u: 0.7, v: 0.6 };
    if (!b.gs && bays >= 4 && r(11) < 0.8) s.stairs = r(12) < 0.5 ? 1 : -1;
  }
  if (T === NEW && storeys >= 3 && front > 2.4 * BAY_M) s.terrace = { cut: 0.38, left: r(13) < 0.5 };
  if (T === OFFICE) { const q = inset(p, 1.2 * ST); if (q) s.crown = { q, h: (0.8 + 0.5 * r(14)) * ST }; }
  if (T === FLATS) { s.flats = { n: Math.floor(r(15) * 3), colour: [0xc7826a, 0x6f93ad, 0x8aa27a, 0xcaa24e][Math.floor(r(16) * 4)] }; hut(); }
  return s;
}

export function shapeOf(b, p, f, storeys, free = false) {
  if (b.ty) return typeShape(b, p, f, storeys);
  if (f.kind === PLAIN || b.roof || b.wall || b.custom || b.y != null) return null; // (a kiosk, a landmark, a hillside house: as drawn)
  const seed = Math.round(b.p[0][0] * 10) * 40503 ^ Math.round(b.p[0][1] * 10) * 92821 ^ Math.round((b.h0 ?? b.h) * 10) * 68917;
  const r = (k) => hash(seed + k);
  const quad = p.length === 4, glass = f.kind === GLASS || f.kind === MIRROR;
  let short = Infinity;
  for (let i = 0; i < p.length; i++) short = Math.min(short, Math.hypot(p[(i + 1) % p.length][0] - p[i][0], p[(i + 1) % p.length][1] - p[i][1]));
  const s = {};
  if (quad && storeys <= 3 && !flatTop(b) && !b.f && !glass && short > 2.2 * ST && short < 14 * ST && r(1) < (storeys < 3 ? 0.65 : 0.3)) {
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

// (E.fine: what follows is small, and is made only near you: game/fine-detail.js)
// (cute: a trade's letters as shapes, once each)
const letters = new Map();
function lettersOf(n) {
  if (!letters.has(n)) letters.set(n, letterShapes(256, 42, (g) => { // (a sixth of a layer: core/type-layers.js)
    g.scale(2, 2); chubby(g); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
    let s = 17; do { g.font = `800 ${s}px "Pretendard", "Noto Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif`; s -= 0.5; } while (s > 4 && g.measureText(TRADES[n][0]).width > 112);
    g.fillText(TRADES[n][0], 64, 11.2);
  }));
  return letters.get(n);
}
// The signs along the front: over the ground floor's shops, on each floor
// above, and one hung out from the wall at the corner. Quads of the wall mesh.
// line(f): where floor f starts. rows: how many floors.
function drawSigns(E, s, { on, fl, base, sh, storeys, rows, line }) {
  const g = s.signs, r = (k) => hash(g.seed + 400 + k), m = fl / Math.max(1, baysOf(fl));
  const from = s.stairBay === 1 ? m : 0, to = s.stairBay === 2 ? fl - m : fl, wide = to - from;
  const trades = g.trades;
  const step = [1, 3, 5, 7][Math.floor(r(1) * 4)]; // (as many trades as there are: no name twice until all are up)
  let k = Math.floor(r(0) * trades.length);
  const board = (a, w, y, h, one = -1) => {
    const no = one >= 0 ? one : trades[k % trades.length], [layer, u0, v0, u1, v1] = signAt(no); let o = CUTE ? 0.1 : 0.045; k += trades.length % step ? step : 1;
    if (CUTE && E.small()) { // a fat board with soft edges, its letters thick
      if (one >= 0) { o += 0.015; y -= 0.01; h += 0.02; } // (over its flat one, not in the same place)
      const lit = lightSeed(E.at[0], E.at[1], no * 7 + Math.round(y * 50)); // (all of one sign on or off together)
      const e = 0.035, hex = parseInt(TRADES[no % TRADES.length][1].slice(1), 16), P = (x, y2, o2) => on(a + x * w, o2, y + y2 * h), I = (x) => (x ? 1 - e / w : e / w), J = (x) => (x ? 1 - e / h : e / h);
      const C = [[0, 0], [1, 0], [1, 1], [0, 1]];
      C.forEach(([x, q], i) => { const [x2, q2] = C[(i + 1) % 4]; E.face([P(x, q, 0), P(x2, q2, 0), P(x2, q2, o - e), P(x, q, o - e)], hex); E.face([P(x, q, o - e), P(x2, q2, o - e), P(I(x2), J(q2), o), P(I(x), J(q), o)], hex); });
      const U = (x) => u0 + (u1 - u0) * x, V = (q) => v0 + (v1 - v0) * q;
      E.quad(C.map(([x, q]) => P(I(x), J(q), o)), C.flatMap(([x, q]) => [U(I(x)), V(J(q))]), layer, lit);
      const { faces, sides } = lettersOf(no % TRADES.length), up = o + 0.05;
      for (const t of faces) E.quad([...t, t[2]].map(([x, q]) => P(x, q, up)), [...t, t[2]].flatMap(([x, q]) => [U(x), V(q)]), layer, lit);
      for (const [p1, p2] of sides) E.quad([P(p1[0], p1[1], o), P(p2[0], p2[1], o), P(p2[0], p2[1], up), P(p1[0], p1[1], up)], [p1, p2, p2, p1].flatMap(([x, q]) => [U(x), V(q)]), layer, lit);
      return;
    }
    E.quad([on(a, o, y), on(a + w, o, y), on(a + w, o, y + h), on(a, o, y + h)], [u0, v0, u1, v0, u1, v1, u0, v1], layer);
    E.face([on(a, 0, y + h), on(a, o, y + h), on(a + w, o, y + h), on(a + w, 0, y + h)], 0x6d7278);
    E.face([on(a, 0, y), on(a, o, y), on(a + w, o, y), on(a + w, 0, y)], 0x4a4f55);
  };
  E.fine?.(true);
  const row = (n, y, h, share, salt) => {
    n = Math.max(1, n); const cell = wide / n, w = Math.min(cell * 0.9, h * (4.6 + 2.4 * r(salt + 7)));
    for (let i = 0; i < n; i++) if (r(salt + i) < share) board(from + cell * i + (cell - w) / 2, w, y, h);
  };
  if (g.ground) row(Math.min(g.n, Math.round(wide / (2.2 * BAY_M))), base + sh * 0.795, 0.2 * ST, 1, 10);
  if (g.up) for (let f = g.from; f < Math.min(rows, g.from + 6); f++) row(Math.min(3, Math.round(wide / (3 * BAY_M))), line(f) + (f === 1 ? 0.07 : -0.1) * ST, 0.21 * ST, g.up, 30 + f * 5);
  E.fine?.(false);
  if (g.top >= 0 && storeys >= 3) { const h = 0.34 * ST, w = Math.min(wide * 0.8, h * 5.5); const put = () => board(from + (wide - w) / 2, w, base + sh * (storeys - 0.18) - h / 2, h, g.top); put(); if (CUTE) { E.fine(true); put(); E.fine(false); } } // (cute: flat from afar, thick near you)
  if (g.blade >= 0) {
    const [layer, u0, v0, u1, v1] = bladeAt(g.blade), a = s.stairBay === 1 ? 0.05 : fl - 0.05, y = base + sh * 1.15, h = 1.3 * ST, o0 = 0.05, o1 = o0 + h / 4, t = 0.03;
    const uv = [u0, v0, u1, v0, u1, v1, u0, v1];
    E.quad([on(a + t, o1, y), on(a + t, o0, y), on(a + t, o0, y + h), on(a + t, o1, y + h)], uv, layer);
    E.quad([on(a - t, o0, y), on(a - t, o1, y), on(a - t, o1, y + h), on(a - t, o0, y + h)], uv, layer);
    E.face([on(a - t, o1, y), on(a + t, o1, y), on(a + t, o1, y + h), on(a - t, o1, y + h)], 0xdfe2e4);
  }
}

// (cute) The fat soft edge round a flat roof, the roof inside it.
export function cap(E, ring, y, wallHex, roofHex) {
  if (SWEET) { // a fat edge in a sweet colour, not the wall's (cream alone looked like snow); icing running down it
    const edge = icing(wallHex, ring);
    E.band(ring, [[0, y - 0.26, -0.7], [0.14, y - 0.13, 0], [0.13, y + 0.06, 0.7], [-0.05, y + 0.14, 3]], edge, roofHex);
    if (SWEET > 1) E.drips?.(ring, y - 0.14, edge);
    return;
  }
  E.band(ring, [[0, y - 0.17, -0.5], [0.085, y - 0.09, 0], [0.075, y + 0.03, 0.8], [-0.02, y + 0.07, 3]], lighter(wallHex), roofHex);
}
const ICING = [0xf28c9b, 0xfff1d6, 0x8a5a48, 0x7cc7ae, 0xf7c65c, 0xe8705f, 0x6fb3dc];
function icing(wall, ring) {
  const far = (a) => [16, 8, 0].reduce((d, n) => d + Math.abs(((a >> n) & 255) - ((wall >> n) & 255)), 0), list = ICING.filter((c) => far(c) > 130);
  return list[Math.abs(Math.round(ring[0][0] * 13 + ring[0][1] * 29)) % list.length];
}
const lighter = (hex) => { const k = (n) => { const v = (hex >> n) & 255; return Math.round(v + (255 - v) * 0.5) << n; }; return k(16) | k(8) | k(0); };
// (cute) A gable's tiles as two thick slabs that hang over the walls, their edges round.
function puffyGable(E, q, m0, m1, top, y, hex, shade) {
  const T0 = 0.13, OVER = 0.13, l = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]) || 1, ax = [(m1[0] - m0[0]) / l, (m1[1] - m0[1]) / l];
  for (const [e0, e1, k] of [[q[1], q[2], 1], [q[0], q[3], 0.9]]) {
    const out = (e, m, s) => { const dx = e[0] - m[0], dz = e[1] - m[1], d = Math.hypot(dx, dz) || 1, f = (d + OVER) / d; return [m[0] + dx * f + ax[0] * s * OVER, y + (top - y) * f, m[1] + dz * f + ax[1] * s * OVER]; };
    const r = (m, s) => [m[0] + ax[0] * s * OVER, y, m[1] + ax[1] * s * OVER], a = out(e0, m0, -1), b = out(e1, m1, 1), c = r(m1, 1), d = r(m0, -1), up = (v, h) => [v[0], v[1] + h, v[2]];
    const side = [a[0] - d[0], a[2] - d[2]], sl = Math.hypot(...side) || 1, n = [side[0] / sl, side[1] / sl], rise = (y - top) / sl, slope = [n[0] * rise, 1, n[1] * rise].map((v) => v / Math.hypot(rise, 1));
    const soft = (pts, ns, c2) => { const s = E.count(); E.face(pts, c2); if (E.count() > s) ns.forEach((v, i) => E.bend.set(s + i, v)); };
    const lip = [n[0] * 0.94, 0.34, n[1] * 0.94], back = [ax[0] * -0.94, 0.34, ax[1] * -0.94], fore = [ax[0] * 0.94, 0.34, ax[1] * 0.94];
    const t = E.plain ? 0 : T0; // (from afar the tiles alone, thin)
    soft([up(a, t), up(b, t), up(c, t), up(d, t)], [slope, slope, slope, slope], shade(hex, k));
    if (E.plain) continue;
    soft([a, b, up(b, T0), up(a, T0)], [lip, lip, slope, slope], shade(hex, k));
    soft([a, d, up(d, T0), up(a, T0)], [back, back, back, back], shade(hex, k * 1.12));
    soft([b, c, up(c, T0), up(b, T0)], [fore, fore, fore, fore], shade(hex, k * 1.12));
  }
}

// Draws the building. E: { wall(ring, y0, y1, v0, v1), flat(ring, y, colour),
// face(points [[x, y, z]…], colour) } from makeBuildings. wallHex / roofHex:
// the building's wall paint and roof colour. Returns false for a plain box
// (makeBuildings draws that itself).
export function drawShape(E, b, p, f, base, top, wallHex, roofHex, free) {
  if (b.ty) p = facing(p, b.fm);
  const storeys = storeysOf(top - base), s = shapeOf(b, p, f, storeys, free), sh = (top - base) / storeys;
  if (!s) return false;
  if (s.ring) p = s.ring;
  const shade = (hex, k) => ((Math.min(255, ((hex >> 16) & 255) * k) | 0) << 16) | ((Math.min(255, ((hex >> 8) & 255) * k) | 0) << 8) | (Math.min(255, (hex & 255) * k) | 0);
  const rim = (ring, y, h, hex = shade(wallHex, 0.93)) => { E.fine?.(true); for (let i = 0; i < ring.length; i++) { const a = ring[i], c = ring[(i + 1) % ring.length]; E.face([[a[0], y, a[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [a[0], y + h, a[1]]], hex); } E.fine?.(false); };
  const box = (c, ax, w, d, y, h, side, lid) => { // (ax: unit vector along w)
    const px = [-ax[1], ax[0]], k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [c[0] + (ax[0] * i * w) / 2 + (px[0] * j * d) / 2, c[1] + (ax[1] * i * w) / 2 + (px[1] * j * d) / 2]);
    for (let i = 0; i < 4; i++) { const a = k[i], e = k[(i + 1) % 4]; E.face([[a[0], y, a[1]], [e[0], y, e[1]], [e[0], y + h, e[1]], [a[0], y + h, a[1]]], shade(side, i % 2 ? 0.86 : 1)); }
    if (lid) E.face(k.map(([x, z]) => [x, y + h, z]), lid);
    return k;
  };

  // The front's own line: along it (0…1), out from the wall.
  const F0 = p[0], F1 = p[1], fl = lenOf(F0, F1), fx = [(F1[0] - F0[0]) / fl, (F1[1] - F0[1]) / fl], fo = [-fx[1], fx[0]];
  const on = (m, o, y) => [F0[0] + fx[0] * m + fo[0] * o, y, F0[1] + fx[1] * m + fo[1] * o]; // (m: metres along)
  const fine = (on) => E.fine?.(on);
  if (s.signs) drawSigns(E, s, { on, fl, base, sh, storeys, rows: b.fl || storeys, line: b.fl > 1 ? (f) => base + sh + ((f - 1) * (top - base - sh)) / (b.fl - 1) : (f) => base + f * sh });
  fine(true);
  if (s.stairs) { // up the front to the first floor's own door
    const run = 1.5 * ST, wide = 0.3 * ST, n = 6, m0 = s.stairs > 0 ? 0.06 * ST : fl - 0.06 * ST, dir = s.stairs, end = m0 + dir * run;
    const L = (m, o, y) => on(m, o, y);
    for (let i = 0; i < n; i++) {
      const a = m0 + (dir * run * i) / n, c = m0 + (dir * run * (i + 1)) / n, y0 = base + (sh * i) / n, y1 = base + (sh * (i + 1)) / n;
      E.face([L(a, 0, y0), L(a, wide, y0), L(a, wide, y1), L(a, 0, y1)], 0xa8a49b);
      E.face([L(a, 0, y1), L(a, wide, y1), L(c, wide, y1), L(c, 0, y1)], 0xc9c5bb);
    }
    E.face([L(m0, wide, base), L(end, wide, base), L(end, wide, base + sh), L(m0, wide, base + 0.02)], shade(wallHex, 0.82));
    const e2 = end + dir * 0.5 * ST; // the landing, a rail round it
    E.face([L(end, 0, base + sh), L(end, wide, base + sh), L(e2, wide, base + sh), L(e2, 0, base + sh)], 0xc9c5bb);
    E.face([L(end, wide, base + sh - 0.08 * ST), L(e2, wide, base + sh - 0.08 * ST), L(e2, wide, base + sh + 0.3 * ST), L(end, wide, base + sh + 0.3 * ST)], shade(wallHex, 0.9));
    E.face([L(e2, 0, base + sh - 0.08 * ST), L(e2, wide, base + sh - 0.08 * ST), L(e2, wide, base + sh + 0.3 * ST), L(e2, 0, base + sh + 0.3 * ST)], shade(wallHex, 0.8));
    E.face([L(m0, wide, base + 0.3 * ST), L(end, wide, base + sh + 0.3 * ST), L(end, wide, base + sh + 0.25 * ST), L(m0, wide, base + 0.25 * ST)], 0x4a4f55);
    const d0 = end + dir * 0.08 * ST, d1 = end + dir * 0.42 * ST;
    E.face([L(d0, 0.012, base + sh), L(d1, 0.012, base + sh), L(d1, 0.012, base + sh * 1.72), L(d0, 0.012, base + sh * 1.72)], 0x59402f);
  }

  fine(false);

  let roof = p, mid = top, foot = base, v0 = 0;
  if (s.piloti) { // the ground floor open for parking: a dark core, a post at each corner
    foot = base + sh; v0 = 1;
    E.flat(p, foot, 0x9a9da1);
    rim(s.piloti.core, base, sh, 0x6d7278);
    for (const c of s.piloti.posts) box(c, [1, 0], 0.17 * ST, 0.17 * ST, base, sh, shade(wallHex, 0.9), 0);
    fine(true);
    for (const [u, k] of s.piloti.cars || []) { // nose in, side by side
      const c = at(p, u, 0.33), l = Math.min(1.05, lenOf(p[1], p[2]) * 0.5), hex = [0xf2f3f4, 0x2c3035, 0x9aa1a8, 0x2f5f9e, 0xb23a35][k];
      box(c, fo, l, 0.44, base + 0.04, 0.19, hex, shade(hex, 1.05)); box(c, fo, l * 0.52, 0.38, base + 0.23, 0.13, 0x3d4a55, shade(hex, 0.96));
    }
  }
  fine(!!s.balcony);
  if (s.balcony) { // along the middle of its longest wall, one a storey
    let k = 0, best = 0;
    if (s.balcony.side == null) for (let i = 0; i < 4; i++) { const l = Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1]); if (l > best) { best = l; k = i; } }
    for (const from of [s.balcony.a ?? 0.24, s.balcony.twin]) {
      if (from == null) continue;
      const a = mix(p[k], p[(k + 1) % 4], from), c = mix(p[k], p[(k + 1) % 4], from + (s.balcony.w ?? 0.52)), dx = (c[0] - a[0]), dz = (c[1] - a[1]), l = Math.hypot(dx, dz) || 1;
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
  }
  fine(false);
  if (s.gable) {
    E.wall(p, base, top, 0, storeys);
    // The ridge runs the long way: between the middles of the two short sides.
    const l0 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), l1 = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]);
    const q = l0 < l1 || s.gable.end ? p : [p[1], p[2], p[3], p[0]]; // (q0-q1 and q2-q3: the short sides)
    const m0 = mix(q[0], q[1], 0.5), m1 = mix(q[2], q[3], 0.5), y = top + s.gable.rise, P = (c, h) => [c[0], h, c[1]];
    if (CUTE) puffyGable(E, q, m0, m1, top, y, s.gable.colour, shade);
    else E.face([P(q[1], top), P(q[2], top), P(m1, y), P(m0, y)], s.gable.colour);
    if (!CUTE) E.face([P(q[3], top), P(q[0], top), P(m0, y), P(m1, y)], shade(s.gable.colour, 0.88));
    E.face([P(q[0], top), P(q[1], top), P(m0, y)], shade(wallHex, 0.95));
    E.face([P(q[2], top), P(q[3], top), P(m1, y)], shade(wallHex, 0.95));
    if (s.spire) { // a bell tower on the front of the ridge, a cross on it
      const c = at(p, 0.5, 0.14), w = Math.min(0.9 * ST, fl * 0.3), y0 = top + s.gable.rise * 0.45, h = 1.2 * ST, y1 = y0 + h, k = box(c, fx, w, w, y0, h, shade(wallHex, 0.98), 0), tip = [c[0], y1 + 1.1 * ST, c[1]];
      for (let i = 0; i < 4; i++) E.face([P(k[i], y1), P(k[(i + 1) % 4], y1), tip], shade(0x4d545c, i % 2 ? 0.88 : 1));
      box(c, fx, 0.07 * ST, 0.07 * ST, tip[1] - 0.05, 0.62 * ST, 0xf4f1ea, 0xf4f1ea); box(c, fx, 0.36 * ST, 0.07 * ST, tip[1] + 0.3 * ST, 0.08 * ST, 0xf4f1ea, 0xf4f1ea);
    }
    return true;
  }

  fine(false);
  if (s.step) {
    mid = top - s.step.up * sh; // (whole storeys of the wall's own height)
    E.wall(p, foot, mid, v0, storeys - s.step.up);
    if (CUTE) cap(E, p, mid, wallHex, roofHex); else E.flat(p, mid, roofHex);
    if (s.parapet && !b.ty) rim(p, mid, s.parapet * 0.8);
    roof = s.step.q;
    E.wall(roof, mid, top, storeys - s.step.up, storeys);
  } else if (s.terrace) { // the top floor stops short: the rest of that roof is a terrace
    const { cut, left } = s.terrace, a = left ? cut : 0, c = left ? 1 : 1 - cut;
    mid = top - sh;
    E.wall(p, foot, mid, v0, storeys - 1); E.flat(CUTE ? roundRing(p).map((q) => [q.x, q.z]) : p, mid, 0xb9a88c);
    roof = [at(p, a, 0), at(p, c, 0), at(p, c, 1), at(p, a, 1)];
    E.wall(roof, mid, top, storeys - 1, storeys);
    // (its rail round the open part alone: along the top floor's own walls the two flickered, Yozi 2026-12-30)
    const [k, l] = left ? [3, 0] : [1, 2], cuts = CUTE ? cornerCuts(p) : [0, 0, 0, 0], to = (i, j) => mix(p[i], p[j], cuts[i] / lenOf(p[i], p[j]));
    const open = left ? [at(p, cut, 1), to(k, 2), to(k, l), to(l, k), to(l, 1), at(p, cut, 0)] : [at(p, 1 - cut, 0), to(k, 0), to(k, l), to(l, k), to(l, 3), at(p, 1 - cut, 1)];
    fine(true);
    for (let i = 0; i < 5; i++) { const a = open[i], c = open[i + 1]; if (lenOf(a, c) > 0.01) E.face([[a[0], mid, a[1]], [c[0], mid, c[1]], [c[0], mid + 0.26 * ST, c[1]], [a[0], mid + 0.26 * ST, a[1]]], 0x8fa9b5); }
    fine(false);
    for (const v of [0.2, 0.5, 0.8]) box(at(p, left ? cut * 0.35 : 1 - cut * 0.35, v), fx, 0.3 * ST, 0.3 * ST, mid, 0.42 * ST, 0x6d9a58, 0x86b36c); // planters
  } else if (s.stairBay) { // one end of the front is the stairs' own bay, its door at the foot
    const m = fl / baysOf(fl), last = s.stairBay === 2, q = on(last ? fl - m : m, 0, 0), ring = [p[0], [q[0], q[2]], ...p.slice(1)];
    E.wall(ring, foot, top, v0, storeys, { [last ? 1 : 0]: { layer: STAIR + HOUSE * GROUND_SHIFT, u0: 1, u1: 2 } });
  } else if (s.flats) { // the two ends are blind: a stripe of colour and the block's number
    const l1 = lenOf(p[1], p[2]), ends = fl > l1 ? [1, 3] : [0, 2], blind = { layer: f.kind, u0: 0, u1: 0.06 };
    E.wall(p, foot, top, v0, storeys, { [ends[0]]: blind, [ends[1]]: blind });
    for (const e of ends) {
      const a = p[e], c = p[(e + 1) % 4], l = lenOf(a, c), dx = (c[0] - a[0]) / l, dz = (c[1] - a[1]) / l, P = (t, y) => [a[0] + dx * l * t - dz * 0.02, y, a[1] + dz * l * t + dx * 0.02];
      E.face([P(0, base), P(0.24, base), P(0.24, top), P(0, top)], s.flats.colour);
    }
  } else E.wall(p, foot, top, v0, storeys);
  if (CUTE) cap(E, roof, top, wallHex, s.green ? 0x5f9a6c : roofHex); else E.flat(roof, top, s.green ? 0x5f9a6c : roofHex);
  if (s.parapet && !b.ty) rim(roof, top, s.parapet); // (a type's own has none: from the street it cannot be seen, and it was half of the small things' triangles)

  const ax = (() => { const dx = roof[1][0] - roof[0][0], dz = roof[1][1] - roof[0][1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; })();
  if (s.chimney) { // the bathhouse's own: up from the ground at the back, a white band near its top
    const c = at(roof, s.chimney.u, 0.84), w = 0.46 * ST;
    box(c, ax, w, w, top, s.chimney.h, 0xa9583f, 0x3a3230);
    box(c, ax, w * 1.06, w * 1.06, top + s.chimney.h * 0.74, s.chimney.h * 0.1, 0xf0ece2, 0);
  }
  if (s.room) { // one room on the roof, let on its own
    const c = at(roof, s.room.u, 0.6), h = 0.85 * ST, k = box(c, ax, s.room.w, s.room.d, top, h, 0xe9e1d0, 0x7d6a58), a = k[2], e = k[3];
    for (const [t0, t1, y0, y1, hex] of [[0.14, 0.4, 0, 0.7, 0x59402f], [0.54, 0.88, 0.32, 0.72, 0x7fa6ba]]) for (const [q0, q1, sg] of [[a, e, 1], [k[1], k[0], -1]]) {
      const P = (t, y) => { const m = mix(q0, q1, t); return [m[0] - ax[1] * 0.012 * sg, top + h * y, m[1] + ax[0] * 0.012 * sg]; };
      E.face([P(t0, y0), P(t1, y0), P(t1, y1), P(t0, y1)], hex);
    }
  }
  if (s.crown) box(at(s.crown.q, 0.5, 0.5), ax, Math.hypot(s.crown.q[1][0] - s.crown.q[0][0], s.crown.q[1][1] - s.crown.q[0][1]), Math.hypot(s.crown.q[2][0] - s.crown.q[1][0], s.crown.q[2][1] - s.crown.q[1][1]), top, s.crown.h, 0xb4b8bc, 0x9aa0a6);
  let tankAt = s.tank && at(roof, s.tank.u, s.tank.v), tankY = top;
  fine(true);
  if (s.hut) {
    const w = 1.3 * ST, d = 1.05 * ST, h = 0.95 * ST;
    const l0 = Math.hypot(roof[1][0] - roof[0][0], roof[1][1] - roof[0][1]), l1 = Math.hypot(roof[3][0] - roof[0][0], roof[3][1] - roof[0][1]);
    const fu = (w / 2 + 0.01) / l0, fv = (d / 2 + 0.01) / l1, c = at(roof, s.hut.u ? 1 - fu : fu, s.hut.v ? 1 - fv : fv);
    box(c, ax, w, d, top, h, shade(wallHex, 1.04), shade(roofHex, 0.9));
    // Its door, on the side that looks over the roof.
    const side = s.hut.v < 0.5 ? -1 : 1, px = [-ax[1] * side, ax[0] * side], dc = [c[0] + px[0] * (d / 2 + 0.012), c[1] + px[1] * (d / 2 + 0.012)], hw = 0.2 * ST;
    E.face([[dc[0] - ax[0] * hw, top, dc[1] - ax[1] * hw], [dc[0] + ax[0] * hw, top, dc[1] + ax[1] * hw], [dc[0] + ax[0] * hw, top + 0.66 * ST, dc[1] + ax[1] * hw], [dc[0] - ax[0] * hw, top + 0.66 * ST, dc[1] - ax[1] * hw]], 0x4a5058);
    if (s.tank) { tankAt = [c[0] - ax[0] * w * 0.14, c[1] - ax[1] * w * 0.14]; tankY = top + h; } // (the tank stands on the stair tower)
  }
  fine(true);
  if (s.tank) {
    const r = 0.3 * ST, h = 0.5 * ST, y = tankY + 0.07 * ST, ring = [];
    for (let i = 0; i < 6; i++) ring.push([tankAt[0] + Math.cos((i * Math.PI) / 3) * r, tankAt[1] + Math.sin((i * Math.PI) / 3) * r]);
    for (let i = 0; i < 6; i++) { const a = ring[i], c = ring[(i + 1) % 6]; E.face([[a[0], y, a[1]], [c[0], y, c[1]], [c[0], y + h, c[1]], [a[0], y + h, a[1]]], shade(s.tank.colour, 0.82 + 0.18 * Math.abs(Math.cos((i * Math.PI) / 3 + 0.5)))); }
    E.face(ring.map(([x, z]) => [x, y + h, z]), shade(s.tank.colour, 1.06));
  }
  fine(false);
  return true;
}
