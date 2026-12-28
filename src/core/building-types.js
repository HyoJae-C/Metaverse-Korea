// The types of building a Seoul street is made of (Yozi 2026-12-28: like
// ones stood in a row; think the buildings up again). A type is a wall, a
// ground floor, a height it comes in and what sticks out of it; each
// neighbourhood has its own share of them (core/building-moods.js), and a
// building seldom takes the type of the one beside it.
import { BRICK, CONCRETE, GLASS, TILE, RIBBON, METAL, STONE, ZINC, STUCCO, MIRROR } from './wall-kinds.js';
import { MODERN, FINS, GRID, BLANK, ARCH, DENSE, FLATS as FLATS_WALL } from './type-layers.js';
import { LOBBY, SHOPFRONT, SHUTTER, HOUSE as HOUSE_DOOR, BASEMENT } from './ground-floors.js';
import { DISTRICTS, moodOf } from './building-moods.js';
import { STOREY_M as ST, BAY_M } from './world-scale.js';

export const SHOPS = 'shops', VILLA = 'villa', HOUSE = 'house', OLDSHOP = 'oldshop', WORKS = 'works', NEW = 'new', OFFICE = 'office', FLATS = 'flats';
export const CORNER = 'corner', BATH = 'bath', CHURCH = 'church', CAFE = 'cafe', CENTER = 'center', PARKING = 'parking', ACADEMY = 'academy', CLINIC = 'clinic', ROOMS = 'rooms', MARKET = 'market', ROWS = 'rows', PENT = 'pent';
// walls: [kind, weight]; layer: its own wall instead of the kind's; from, to:
// storeys; fits({ gs, f, area, front, slab, corner, quad }): the plots it
// stands on (front in bays); most: no more than this many in a neighbourhood.
export const TYPES = {
  [SHOPS]: { walls: [[RIBBON, 32], [TILE, 24], [CONCRETE, 22], [STONE, 22]], from: 3, to: 8, ground: () => SHOPFRONT }, // 근생: a shop on every floor
  [VILLA]: { walls: [[STUCCO, 40], [TILE, 32], [STONE, 28]], from: 3, to: 6, ground: () => HOUSE_DOOR, fits: (q) => !q.f && !q.gs && q.area < 90 }, // 필로티 빌라
  [HOUSE]: { walls: [[BRICK, 82], [TILE, 18]], from: 2, to: 3, ground: () => BASEMENT, fits: (q) => !q.f && q.area < 60 }, // 붉은벽돌 다가구
  [OLDSHOP]: { walls: [[TILE, 45], [CONCRETE, 35], [METAL, 20]], from: 1, to: 2, ground: (r) => (r < 0.7 ? SHOPFRONT : SHUTTER) }, // 낮은 옛 상가
  [WORKS]: { walls: [[BRICK, 62], [METAL, 38]], from: 1, to: 3, ground: (r) => (r < 0.6 ? SHUTTER : SHOPFRONT) }, // 공장·창고
  [NEW]: { walls: [[CONCRETE, 46], [ZINC, 30], [STUCCO, 24]], layer: () => MODERN, from: 2, to: 6, ground: () => SHOPFRONT }, // 새 꼬마빌딩
  [OFFICE]: { walls: [[GLASS, 34], [MIRROR, 22], [STONE, 44]], layer: (kind) => (kind === STONE ? FINS : 0), from: 7, to: 99, ground: () => LOBBY },
  [FLATS]: { walls: [[STUCCO, 100]], layer: () => FLATS_WALL, from: 9, to: 99, ground: () => HOUSE_DOOR, fits: (q) => !q.gs && q.slab }, // 아파트
  [CORNER]: { walls: [[TILE, 30], [CONCRETE, 26], [RIBBON, 24], [BRICK, 20]], from: 2, to: 7, ground: () => SHOPFRONT, fits: (q) => q.corner && !q.gs }, // 사거리 모서리 건물
  [BATH]: { walls: [[TILE, 70], [BRICK, 30]], from: 2, to: 4, ground: () => LOBBY, fits: (q) => q.quad && !q.gs && q.area > 14, most: 3 }, // 굴뚝 목욕탕
  [CHURCH]: { walls: [[BRICK, 100]], layer: () => ARCH, from: 2, to: 4, ground: () => LOBBY, fits: (q) => q.quad && !q.gs && !q.f && q.area > 18 && q.area < 90, most: 2 }, // 벽돌 교회
  [CAFE]: { walls: [[STUCCO, 60], [BRICK, 40]], layer: () => MODERN, from: 1, to: 2, ground: () => SHOPFRONT, fits: (q) => q.quad && q.area < 24 }, // 고친 단층집 카페
  [CENTER]: { walls: [[STONE, 55], [CONCRETE, 45]], layer: () => GRID, from: 6, to: 99, ground: () => LOBBY, fits: (q) => !q.slab && q.area > 40 }, // 지식산업센터
  [PARKING]: { walls: [[ZINC, 60], [STONE, 40]], layer: () => BLANK, from: 4, to: 12, ground: () => SHUTTER, fits: (q) => q.quad && !q.gs && q.front < 6 && q.area < 30, most: 12 }, // 주차타워
  [ACADEMY]: { walls: [[RIBBON, 60], [CONCRETE, 40]], from: 3, to: 6, ground: () => SHOPFRONT, fits: (q) => q.front >= 3 }, // 학원 건물
  [CLINIC]: { walls: [[TILE, 60], [STONE, 40]], layer: (kind) => (kind === STONE ? FINS : 0), from: 4, to: 9, ground: () => SHOPFRONT, fits: (q) => q.front >= 3 }, // 병원 건물
  [ROOMS]: { walls: [[TILE, 45], [STUCCO, 55]], layer: () => DENSE, from: 3, to: 7, ground: () => SHOPFRONT, fits: (q) => q.front >= 3 && q.area < 80 }, // 고시원
  [MARKET]: { walls: [[CONCRETE, 50], [METAL, 30], [TILE, 20]], from: 1, to: 2, ground: () => SHOPFRONT, fits: (q) => q.front >= 5 }, // 시장 상가
  [ROWS]: { walls: [[STUCCO, 55], [BRICK, 45]], from: 2, to: 3, ground: () => HOUSE_DOOR, fits: (q) => q.quad && !q.f && !q.gs && q.front >= 5 }, // 연립주택
  [PENT]: { walls: [[BRICK, 55], [TILE, 45]], from: 2, to: 4, ground: () => BASEMENT, fits: (q) => q.quad && !q.f && q.area > 7 && q.area < 60 }, // 옥탑방 집
};

const hash = (n) => { let a = (n + 0x9e3779b9) | 0; a = Math.imul(a ^ (a >>> 16), 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };
export const typeSeed = (b) => Math.round(b.p[0][0] * 10) * 40503 ^ Math.round(b.p[0][1] * 10) * 92821 ^ Math.round((b.h0 ?? b.h) * 10) * 68917;
export function pickBy(weights, r) {
  let t = r * weights.reduce((s, w) => s + w[1], 0);
  for (const [k, w] of weights) { if (t < w) return k; t -= w; }
  return weights[weights.length - 1][0];
}
// Its kind of wall: b.tv is moved on where the building beside it has the same.
export const wallOfType = (b) => pickBy(TYPES[b.ty].walls.map(([k, w]) => [k, w * (moodOf(b)?.likes?.[k] || 1)]), hash(typeSeed(b) + 101 + (b.tv || 0) * 17));

const CELL = 8, at2 = (a, c) => a * 65536 + c, key = (x, z) => at2(Math.floor(x / CELL), Math.floor(z / CELL));
function gridOf(points) {
  const g = new Map();
  for (const q of points) { const k = key(q[0], q[1]); if (!g.has(k)) g.set(k, []); g.get(k).push(q); }
  return (x, z, reach, f) => { for (let a = Math.floor((x - reach) / CELL); a <= Math.floor((x + reach) / CELL); a++) for (let c = Math.floor((z - reach) / CELL); c <= Math.floor((z + reach) / CELL); c++) for (const q of g.get(at2(a, c)) || []) f(q); };
}

// Gives each building its type (b.ty), the middle of its street side (b.fm)
// and whether a shop of the game is in it (b.gs). roads: the map's; shops: [x, z]....
export function castTypes(buildings, { roads = [], shops = [], near = false } = {}) {
  for (const b of buildings) if (moodOf(b) && b.h0 >= 3 && b.h0 < 4 && !b.custom && !b.wall) b.h0 = 4; // (a real one-storey house has a made wall too)
  const list = buildings.filter((b) => moodOf(b) && !b.ty && b.p.length >= 3 && !(b.hanok || b.roof || b.wall || b.custom || b.y != null || b.m) && (b.h0 ?? b.h) >= 4);
  if (!list.length) return 0;
  const steps = [];
  for (const r of roads) {
    if ((r.base && !near) || (r.d && !DISTRICTS[r.d])) continue;
    for (let i = 0; i + 1 < r.p.length; i++) {
      const [x, z] = r.p[i], dx = r.p[i + 1][0] - x, dz = r.p[i + 1][1] - z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 1.5));
      for (let k = 0; k < n; k++) steps.push([x + (dx * (k + 0.5)) / n, z + (dz * (k + 0.5)) / n, (r.w || 2) / 2]);
    }
  }
  const nearRoad = gridOf(steps), nearShop = gridOf(shops), done = new Map(), placed = [];
  for (const b of list) {
    const p = b.p, n = p.length, seed = typeSeed(b), storeys = Math.max(1, Math.round(b.h / ST));
    let area = 0, cx = 0, cz = 0, long = 0, best = Infinity, at = 0, front = 0;
    const sides = [];
    for (let i = 0; i < n; i++) {
      const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n], l = Math.hypot(x2 - x1, z2 - z1);
      area += (x1 * z2 - x2 * z1) / 2; cx += x1 / n; cz += z1 / n; long = Math.max(long, l);
    }
    area = Math.abs(area);
    for (let i = 0; i < n; i++) { // the street side: the wall with a road nearest, long ones first
      const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n], l = Math.hypot(x2 - x1, z2 - z1);
      if (l < long * 0.35) continue;
      const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      let d = 12;
      nearRoad(mx, mz, 6, ([x, z, w]) => { d = Math.min(d, Math.max(0, Math.hypot(x - mx, z - mz) - w)); });
      d -= (l / long) * 0.8;
      sides.push([d, i]);
      if (d < best) { best = d; b.fm = [mx, mz]; at = i; front = l; }
    }
    // At a crossing: a road by the next side too. b.co: the corner between them.
    b.co = null;
    for (const [d, i] of sides) if (d < 1.6 && best < 1.6 && (i === (at + 1) % n || at === (i + 1) % n)) b.co = p[i === (at + 1) % n ? i : at];
    const reach = Math.sqrt(area) / 2;
    b.gs = false;
    nearShop(cx, cz, long + 3, ([x, z]) => {
      for (let i = 0; i < n && !b.gs; i++) {
        const [x1, z1] = p[i], dx = p[(i + 1) % n][0] - x1, dz = p[(i + 1) % n][1] - z1, t = Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x1 + dx * t - x, z1 + dz * t - z) < 3) b.gs = true;
      }
    });
    const plot = { gs: b.gs, f: b.f, area, front: front / BAY_M, slab: area / (long * long) < 0.55, corner: !!b.co, quad: n === 4 }, may = Object.entries(moodOf(b).mix).filter(([t]) => {
      const T = TYPES[t];
      if (storeys < T.from || storeys > T.to) return false;
      return !T.fits || T.fits(plot);
    });
    if (!may.some(([t]) => !TYPES[t].most)) continue;
    const k = key(cx, cz), me = { b, cx, cz, reach, may, seed };
    if (!done.has(k)) done.set(k, []);
    done.get(k).push(me); placed.push(me);
  }
  for (const me of placed) {
    const a0 = Math.floor((me.cx - 14) / CELL), a1 = Math.floor((me.cx + 14) / CELL), c0 = Math.floor((me.cz - 14) / CELL), c1 = Math.floor((me.cz + 14) / CELL), near = [];
    for (let a = a0; a <= a1; a++) for (let c = c0; c <= c1; c++) for (const o of done.get(at2(a, c)) || []) {
      const d = Math.hypot(o.cx - me.cx, o.cz - me.cz) - o.reach - me.reach;
      if (o !== me && d < 1.6) near.push([d, o.b]);
    }
    me.beside = near.sort((o, q) => o[0] - q[0]).slice(0, 6).map((o) => o[1]);
  }
  // Each picks by its neighbourhood's shares, away from the ones beside it that
  // have picked; the second round puts right those the first could not see.
  const rare = {};
  for (let round = 0; round < 2; round++) for (const { b, beside, may, seed } of placed) {
    if (round && !beside.slice(0, 3).some((o) => o.ty === b.ty)) continue;
    const last = b.ty, room = (t) => { const T = TYPES[t].most, list = rare[b.d + t] || []; return !T || t === last || (list.length < T && !list.some((o) => Math.hypot(o[0] - b.fm[0], o[1] - b.fm[1]) < 40)); };
    b.ty = pickBy(may.filter(([t]) => room(t)).map(([t, w]) => [t, beside.reduce((s, o, i) => (o.ty !== t ? s : s * (i < 3 ? 0.004 : 0.3)), w)]), hash(seed + 100 + round));
    if (b.ty !== last && TYPES[last]?.most) rare[b.d + last] = rare[b.d + last].filter((o) => o !== b.fm);
    if (b.ty !== last && TYPES[b.ty].most) (rare[b.d + b.ty] ??= []).push(b.fm);
  }
  for (const { b, beside } of placed) for (b.tv = 0; b.tv < 4; b.tv++) { const w = wallOfType(b); if (!beside.some((o) => o.tv != null && wallOfType(o) === w)) break; }
  return list.length;
}
