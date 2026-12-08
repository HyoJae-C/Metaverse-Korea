// Metal detecting (금속탐지 보물찾기, Yozi 2026-12-09): on top of Haneul
// Park, the old Nanji landfill, a detector beeps faster the nearer you are
// to something buried; dig there and it is yours. It is for the collection
// (28 finds, three in the rare ones are for the home or to wear), not for
// money: the junk sells for small change at the detector stall.
//
// The server (supabase/115_dig.sql, with the same numbers) rolls what a dig
// gives and keeps what I found; this file is what the game shows before it
// asks, and the rules for play without the server.

// kind: junk (sells at the stall) | decor (for the home) | wear.
// box: it comes out of a rusty tin box (the detector found the tin).
// w: chances in 10,000.
export const DIG_ITEMS = [
  { id: 'cap', emoji: '🍾', star: 1, kind: 'junk', w: 1700, price: 50 },
  { id: 'nail', emoji: '🔩', star: 1, kind: 'junk', w: 1600, price: 80 },
  { id: 'coin10', emoji: '🪙', star: 1, kind: 'junk', w: 1500, price: 100 },
  { id: 'battery', emoji: '🔋', star: 1, kind: 'junk', w: 1200, price: 100 },
  { id: 'key', emoji: '🗝️', star: 2, kind: 'junk', w: 800, price: 300 },
  { id: 'spoon', emoji: '🥄', star: 2, kind: 'junk', w: 700, price: 500 },
  { id: 'token', emoji: '🚌', star: 2, kind: 'junk', w: 600, price: 700 },
  { id: 'dogtag', emoji: '🏷️', star: 2, kind: 'junk', w: 400, price: 1000 },
  { id: 'kettle', emoji: '🫖', star: 3, kind: 'decor', w: 200 },
  { id: 'padlock', emoji: '🔒', star: 3, kind: 'decor', w: 200 },
  { id: 'alarm', emoji: '⏰', star: 3, kind: 'decor', w: 150 },
  { id: 'oillamp', emoji: '🪔', star: 3, kind: 'decor', w: 150 },
  { id: 'copperring', emoji: '💍', star: 3, kind: 'wear', w: 150 },
  { id: 'bangle', emoji: '📿', star: 3, kind: 'wear', w: 100 },
  { id: 'fan', emoji: '🪭', star: 3, kind: 'decor', w: 100, box: true },
  { id: 'pouch', emoji: '👝', star: 3, kind: 'wear', w: 50, box: true },
  { id: 'camera', emoji: '📷', star: 4, kind: 'decor', w: 60 },
  { id: 'bell', emoji: '🔔', star: 4, kind: 'decor', w: 60 },
  { id: 'phone', emoji: '☎️', star: 4, kind: 'decor', w: 50 },
  { id: 'sewing', emoji: '🧵', star: 4, kind: 'decor', w: 40 },
  { id: 'pocketwatch', emoji: '🕰️', star: 4, kind: 'wear', w: 50 },
  { id: 'shades', emoji: '🕶️', star: 4, kind: 'wear', w: 40 },
  { id: 'taegukfan', emoji: '🪭', star: 4, kind: 'decor', w: 30, box: true },
  { id: 'norigae', emoji: '🎀', star: 4, kind: 'wear', w: 20, box: true },
  { id: 'toad', emoji: '🐸', star: 5, kind: 'decor', w: 10 },
  { id: 'medal88', emoji: '🏅', star: 5, kind: 'decor', w: 15 },
  { id: 'goldring', emoji: '💍', star: 5, kind: 'wear', w: 15 },
  { id: 'goldchain', emoji: '📿', star: 5, kind: 'wear', w: 10 },
];
export const DIG = {
  price: 100000, // ₩ the detector, once
  live: 5, // things buried for me at a time
  gapMs: 10000, // between two digs
  range: 36, // m: the detector hears this far
  reach: 1.7, // m: dig from this near
};
export const digById = (id) => DIG_ITEMS.find((i) => i.id === id) || null;
export const DIG_TOTAL = DIG_ITEMS.reduce((n, i) => n + i.w, 0);

// What a roll of 0-1 digs up.
export function rollDig(r, items = DIG_ITEMS) {
  const total = items.reduce((n, i) => n + i.w, 0);
  let at = Math.min(total - 1, Math.floor(r * total));
  for (const i of items) { at -= i.w; if (at < 0) return i; }
  return items[items.length - 1];
}
// A new buried thing: a whole number the server makes; the game turns it
// into a place (spotOfSeed), so the server needs to know nothing of the map.
export const newSeed = (random = Math.random) => Math.floor(random() * 1e9);
export const spotOfSeed = (seed, spots) => (spots.length ? spots[((seed % spots.length) + spots.length) % spots.length] : null);

// What I hold that the stall buys: { n, paid }.
export function junkWorth(finds, prices = null) {
  let n = 0, paid = 0;
  for (const i of DIG_ITEMS) {
    if (i.kind !== 'junk') continue;
    const k = finds?.[i.id]?.n || 0;
    n += k; paid += k * (prices?.[i.id] ?? i.price);
  }
  return { n, paid };
}
export const dexCount = (finds) => DIG_ITEMS.filter((i) => (finds?.[i.id]?.found || 0) > 0).length;

// How strong the signal is at d metres: 0 (nothing) to 1 (on top of it).
export const signal = (d, range = DIG.range) => (d >= range ? 0 : 1 - d / range);
// Seconds between two beeps at that strength.
export const beepEvery = (s) => 1.5 - 1.36 * Math.min(1, Math.max(0, s));

// ---------- Where things can be buried ----------
const inPoly = (x, z, p) => {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) r = !r;
  }
  return r;
};
const segDist = (x, z, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az;
  let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};
const CELL = 5, EDGE = 4, PATH = 2.2;
// The stall, in the sky park's own metres: on the top, where 하늘길 comes
// up from the north. (Made up: the real park has no such stall.)
export const DIG_STALL = { x: 13, z: -43, ry: -1.4 };

// A grid over a polygon, each point nudged a little (the same every time),
// kept when it is `edge` m inside and ok(x, z).
function gridSpots(poly, cell, edge, ok) {
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  const out = [];
  for (let iz = Math.ceil(Math.min(...zs) / cell); iz * cell <= Math.max(...zs); iz++) {
    for (let ix = Math.ceil(Math.min(...xs) / cell); ix * cell <= Math.max(...xs); ix++) {
      const h = ((ix * 73856093 + iz * 19349663) % 1000003 + 1000003) % 1000003;
      const x = ix * cell + ((h % 31) / 30 - 0.5) * 3, z = iz * cell + ((Math.floor(h / 31) % 31) / 30 - 0.5) * 3;
      if (![[0, 0], [edge, 0], [-edge, 0], [0, edge], [0, -edge]].every(([ox, oz]) => inPoly(x + ox, z + oz, poly))) continue;
      if (!ok(x, z)) continue;
      out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 });
    }
  }
  return out;
}

// The spots on the sky park's level top: a 5 m grid, each nudged a little,
// off the paths, out of the pink muhly field and clear of the turbines, the
// bowl and the stall. l: the map's `skypark` landmark. In its own metres
// ([{ x, z }], add l.x, l.z for the map's).
export function digSpots(l) {
  if (!l?.top) return [];
  return gridSpots(l.top, CELL, EDGE, (x, z) => !(l.muhly && inPoly(x, z, l.muhly))
    && !(l.paths || []).some((p) => p.some((q, i) => i && segDist(x, z, p[i - 1][0], p[i - 1][1], q[0], q[1]) < PATH))
    && !(l.turbines || []).some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 4)
    && !(l.bowl && Math.hypot(x - l.bowl[0], z - l.bowl[1]) < 10)
    && Math.hypot(x - DIG_STALL.x, z - DIG_STALL.z) >= 6);
}
export const onTop = (l, x, z) => !!l?.top && inPoly(x - l.x, z - l.z, l.top);

// ---------- The other grounds (Yozi 2026-12-09: "in other places too") ----------
// Any park or lawn of the map in these neighbourhoods is ground to detect
// on: what is buried for me (the same five numbers) lies somewhere in
// whichever one I stand in. Not the palaces, the royal shrine and tombs, the
// National Cemetery or Bukhansan (heritage and a national park: nobody digs
// there), and not woods.
export const DIG_DISTRICTS = ['seongsu', 'yeouido', 'olympic-park', 'grand-park', 'mangwon', 'banpo-jamwon', 'songpa', 'yeonnam', 'oksu', 'mokdong', 'nanji'];
export const DIG_ZONE_MIN = 10; // spots: a smaller patch is not worth a detector
export const isDigGround = (a) => (a?.k === 'park' || a?.k === 'grass') && !a.wood && !a.noMat && Array.isArray(a.p) && a.p.length >= 3;
// The spots in one such park or lawn (map metres): a 6 m grid, 2 m inside
// its edge, where ok(x, z) (the game: nothing in the way, not a path).
export const areaSpots = (a, ok = () => true) => gridSpots(a.p, 6, 2, ok);
export const inArea = (a, x, z) => inPoly(x, z, a.p);
