// Christmas on the shopping streets (Yozi 2026-12-22): where the light
// strings over the street hang and what each shop door wears. The pure part
// of game/xmas-streets.js (no three.js, tested).
//
// Each alley hangs its own thing on them (place.hang; Yozi: "it would be good
// if each street had a character of its own"): Seongsu's big filament bulbs
// like its cafes', Hongdae's neon music notes, Itaewon's gold stars. World
// Food Street also has the flags of the world between its strings, all year
// (flagLines, game/world-flags.js).
//
// Strings hang over one alley in each place and nowhere else, evenly spaced
// and straight across (Yozi 2026-12-22: over every street they looked strung
// about at random, "not even a particular alley"): the shop stretch of
// Yeonmujang-gil, Hongdae's Perfume Alley, Itaewon's World Food Street. A
// string is tied to a real wall at both ends; it never floats. Each place has colours of its own:
// Seongsu warm white and gold, Hongdae every colour, Itaewon red, green
// and gold.

import { hash } from './xmas-trees.js';

export const PLACES = [
  { id: 'seongsu', x: -30, z: 40, r: 260, alley: 'Yeonmujang-gil', hang: 'filament', within: [18, 60, 117, 110], bulbs: ['#ffe6a0', '#ffd27a', '#fff3cf'] },
  { id: 'hongdae', x: -2946, z: -210, r: 240, alley: 'Perfume Alley', hang: 'notes', step: 6, bulbs: ['#ff5a5a', '#5aff8a', '#ffd84a', '#6aa8ff', '#ff8ae0'] },
  { id: 'itaewon', x: -1400, z: 265, r: 170, alley: 'World Food Street', hang: 'star', within: [-1470, 203, -1448, 275], bulbs: ['#ff5a4a', '#ffd84a', '#5ae07a'] },
];

const STEP = 9; // m along the alley between strings
const REACH = 12; // m from the middle of the alley to a wall
export const TOP = 5.6, LOW = 4.4; // how high a string is tied (m)
export const GAP = 0.8; // m between bulbs
const CLEAR = 7; // m kept from an arch or a roofed arcade

export const placeAt = (x, z) => PLACES.find((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) || null;

// The nearest wall from (x, z) going (dx, dz): { d, b } or null.
function wallFrom(buildings, x, z, dx, dz) {
  let best = null;
  for (const b of buildings) {
    for (let i = 0; i < b.p.length; i++) {
      const [ax, az] = b.p[i], [bx, bz] = b.p[(i + 1) % b.p.length];
      const ex = bx - ax, ez = bz - az, det = ex * dz - ez * dx;
      if (Math.abs(det) < 1e-9) continue;
      const d = (ex * (az - z) - ez * (ax - x)) / det, u = (dx * (az - z) - dz * (ax - x)) / det;
      if (d < 0 || d > REACH || u < 0 || u > 1 || (best && best.d <= d)) continue;
      best = { d, b };
    }
  }
  return best;
}

// Every string: [{ a: [x, y, z], b: [x, y, z], sag, place }]. map: the
// region's map in game metres; flat(x, z): false up a hill (no strings there).
export const streetStrings = (map, flat = () => true) => PLACES.flatMap((p) => alleyLines(map, p, (p.step || STEP) / 3, flat));
// The cords the flags of the world hang on, halfway between two strings.
export const flagLines = (map) => { const p = PLACES.find((q) => q.id === 'itaewon'); return alleyLines(map, p, STEP / 3 + STEP / 2); };

// Cords across a place's alley, the first one `first` metres in.
function alleyLines(map, place, first, flat = () => true) {
  const out = [], step = place.step || STEP;
  {
    const near = (x, z, more = 0) => (x - place.x) ** 2 + (z - place.z) ** 2 < (place.r + more) ** 2;
    // (raised buildings, "m", are decks over the street)
    const buildings = map.buildings.filter((b) => !b.m && near(b.p[0][0], b.p[0][1], 40));
    const tall = buildings.filter((b) => b.h >= LOW + 0.4);
    const keep = (map.landmarks || []).filter((l) => (l.type === 'arch' || l.type === 'arcade') && near(l.x, l.z, 40));
    for (const road of map.roads) {
      if (road.n?.en !== place.alley) continue;
      let left = first; // to the next string
      const inside = (x, z, [x0, z0, x1, z1] = [-Infinity, -Infinity, Infinity, Infinity]) => x > x0 && x < x1 && z > z0 && z < z1; // (place.within: the alley's lively part)
      for (let i = 1; i < road.p.length; i++) {
        const [x0, z0] = road.p[i - 1], [x1, z1] = road.p[i], len = Math.hypot(x1 - x0, z1 - z0);
        const ux = (x1 - x0) / len, uz = (z1 - z0) / len;
        for (; left < len; left += step) {
          const x = x0 + ux * left, z = z0 + uz * left;
          if (!near(x, z) || !inside(x, z, place.within) || !flat(x, z) || keep.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 < CLEAR * CLEAR)) continue;
          const dx = -uz, dz = ux, p = wallFrom(buildings, x, z, dx, dz), q = wallFrom(buildings, x, z, -dx, -dz);
          if (!p || !q || !tall.includes(p.b) || !tall.includes(q.b)) continue;
          const y = Math.min(TOP, p.b.h - 0.3, q.b.h - 0.3), w = p.d + q.d;
          // (tied just off the wall, so the end bulbs show)
          const a = [x + dx * (p.d - 0.08), y, z + dz * (p.d - 0.08)], b = [x - dx * (q.d - 0.08), y, z - dz * (q.d - 0.08)];
          out.push({ a, b, sag: Math.min(1, w * 0.06), place });
        }
        left -= len;
      }
    }
  }
  return out;
}

// The point k (0-1) along a string: it hangs lowest in the middle.
export const onString = ({ a, b, sag }, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
export const bulbCount = ({ a, b }) => Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / GAP));

// Which of the twelve door dressings (game/xmas-doors.js STYLES) each shop
// wears, or -1 for none (Yozi 2026-12-22: twelve kinds, some shops may go
// without). doors: [[x, z]]. About one in six has none, among them a shop
// right up against another; near neighbours never
// wear the same, and all twelve are used about equally in each place. The
// same on every computer.
export const STYLE_COUNT = 12;
const NONE = 0.13, NEIGHBOURS = 5, ROOM = 5.5; // (m between two doors: any closer and their things would stand in each other)
export function pickStyles(doors) {
  const out = doors.map(() => null), used = {};
  doors.forEach(([x, z], i) => {
    const id = placeAt(x, z)?.id, count = (used[id] ||= Array(STYLE_COUNT).fill(0));
    const near = doors.map(([a, b], j) => [Math.hypot(a - x, b - z), out[j], j]).filter(([, s, j]) => j !== i && s !== null).sort((p, q) => p[0] - q[0]).slice(0, NEIGHBOURS).map((e) => e[1]);
    const tight = doors.some(([a, b], j) => out[j] >= 0 && out[j] !== null && Math.hypot(a - x, b - z) < ROOM);
    if (tight || (hash(x * 1.7, z) < NONE && !near.slice(0, 2).includes(-1))) { out[i] = -1; return; }
    let best = 0, score = Infinity;
    for (let s = 0; s < STYLE_COUNT; s++) {
      const v = count[s] + (near.includes(s) ? 100 : 0) + hash(x + s * 3.7, z) * 0.9;
      if (v < score) { score = v; best = s; }
    }
    out[i] = best;
    count[best]++;
  });
  return out;
}
