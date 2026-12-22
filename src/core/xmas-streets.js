// Christmas on the shopping streets (Yozi 2026-12-22): where the light
// strings over the street hang and what each shop door wears. The pure part
// of game/xmas-streets.js (no three.js, tested).
//
// A string hangs only where there is a real wall on both sides of the
// street to tie it to; it never floats. Each place has colours of its own:
// Seongsu warm white and gold, Hongdae every colour, Itaewon red, green
// and gold.

export const PLACES = [
  { id: 'seongsu', x: -30, z: 40, r: 260, streets: ['Yeonmujang-gil', 'Red Brick Lane', 'Yeonmujang 13-gil', 'Yeonmujang 17-gil', 'Seongdeokjeong-gil'], bulbs: ['#ffe6a0', '#ffd27a', '#fff3cf'] },
  { id: 'hongdae', x: -2946, z: -210, r: 240, streets: ['Hongdae Walking Street', 'Hongdae lane', 'Perfume Alley', 'Hongik-ro'], bulbs: ['#ff5a5a', '#5aff8a', '#ffd84a', '#6aa8ff', '#ff8ae0'] },
  { id: 'itaewon', x: -1400, z: 265, r: 170, streets: ['Itaewon-ro', 'World Food Street', 'Itaewon-ro 27ga-gil', 'Itaewon-ro 27-gil'], bulbs: ['#ff5a4a', '#ffd84a', '#5ae07a'] },
];

const STEP = 11; // m along the street between strings
const REACH = 27; // m from the middle of the street to a wall (Seongsu Square opens 26 m on one side)
const SLANT_MAX = 22; // m: only a short string may run slanted
const TURNS = [0, 0.25, -0.25, 0.5, -0.5]; // straight across first, then a little slanted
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
// region's map in game metres; flat(x, z): false up a hill (no strings there);
// avoid: [[x, z, r]] tall things a string must pass clear of.
export function streetStrings(map, flat = () => true, avoid = []) {
  const out = [];
  for (const place of PLACES) {
    const near = (x, z, more = 0) => (x - place.x) ** 2 + (z - place.z) ** 2 < (place.r + more) ** 2;
    // (raised buildings, "m", are decks over the street)
    const buildings = map.buildings.filter((b) => !b.m && near(b.p[0][0], b.p[0][1], 40));
    const tall = buildings.filter((b) => b.h >= LOW + 0.4);
    const keep = (map.landmarks || []).filter((l) => (l.type === 'arch' || l.type === 'arcade') && near(l.x, l.z, 40));
    for (const road of map.roads) {
      if (!place.streets.includes(road.n?.en)) continue;
      let left = STEP / 2; // to the next string
      for (let i = 1; i < road.p.length; i++) {
        const [x0, z0] = road.p[i - 1], [x1, z1] = road.p[i], len = Math.hypot(x1 - x0, z1 - z0);
        const ux = (x1 - x0) / len, uz = (z1 - z0) / len;
        for (; left < len; left += STEP) {
          const x = x0 + ux * left, z = z0 + uz * left;
          if (!near(x, z) || !flat(x, z) || keep.some((l) => (l.x - x) ** 2 + (l.z - z) ** 2 < CLEAR * CLEAR)) continue;
          for (const t of TURNS) {
            const c = Math.cos(t), s = Math.sin(t), dx = -uz * c - ux * s, dz = ux * c - uz * s;
            const p = wallFrom(buildings, x, z, dx, dz), q = wallFrom(buildings, x, z, -dx, -dz);
            if (!p || !q || !tall.includes(p.b) || !tall.includes(q.b) || p.d + q.d < 4 || (t && p.d + q.d > SLANT_MAX)) continue;
            const y = Math.min(TOP, p.b.h - 0.3, q.b.h - 0.3), w = p.d + q.d;
            // (tied just off the wall, so the end bulbs show)
            const a = [x + dx * (p.d - 0.08), y, z + dz * (p.d - 0.08)], b = [x - dx * (q.d - 0.08), y, z - dz * (q.d - 0.08)];
            if (out.some((o) => crosses(o, a, b))) break; // (two streets meeting)
            if (avoid.some(([ox, oz, r]) => offLine(a, b, ox, oz) < r)) break;
            out.push({ a, b, sag: Math.min(1, w * 0.06), place });
            break;
          }
        }
        left -= len;
      }
    }
  }
  return out;
}

// How far (ox, oz) is from the line a-b on the ground.
function offLine(a, b, ox, oz) {
  const dx = b[0] - a[0], dz = b[2] - a[2];
  const k = Math.max(0, Math.min(1, ((ox - a[0]) * dx + (oz - a[2]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(a[0] + dx * k - ox, a[2] + dz * k - oz);
}

function crosses(o, a, b) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[0] - p[0]);
  return side(o.a, o.b, a) * side(o.a, o.b, b) < 0 && side(a, b, o.a) * side(a, b, o.b) < 0;
}

// The point k (0-1) along a string: it hangs lowest in the middle.
export const onString = ({ a, b, sag }, k) => [a[0] + (b[0] - a[0]) * k, a[1] - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
export const bulbCount = ({ a, b }) => Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / GAP));
