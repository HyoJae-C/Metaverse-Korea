// Scrap collecting (고물 줍기, Yozi 2026-12-09): the second steady way to
// earn after fishing. Junk is put out beside buildings in the busy
// neighbourhoods; pick it up, and sell the load at the scrap yard by Dongmyo.
// Bare hands carry a few; the yard's handcart (리어카) carries a lot.
//
// The rules here are the same numbers as supabase/114_scrap.sql, which is
// the one that decides: which piles are out, what a pile gives (its roll),
// how many you carry and what the yard pays. This file shows them before the
// server answers, and plays alone without one (core/scrap-till.js).

// What a pile can give: price in won, w its share of the roll (out of 1000).
export const SCRAP_ITEMS = [
  { id: 'bottle', emoji: '🍾', price: 100, w: 240 },
  { id: 'cans', emoji: '🥫', price: 150, w: 220 },
  { id: 'paper', emoji: '📦', price: 200, w: 220 },
  { id: 'clothes', emoji: '👕', price: 300, w: 100 },
  { id: 'iron', emoji: '🔩', price: 500, w: 100 },
  { id: 'pot', emoji: '🍳', price: 800, w: 60 },
  { id: 'wire', emoji: '🧵', price: 2000, w: 35 },
  { id: 'radio', emoji: '📻', price: 4000, w: 18 },
  { id: 'fan', emoji: '🌀', price: 7000, w: 7 },
];
export const scrapById = (id) => SCRAP_ITEMS.find((i) => i.id === id) || null;

export const SCRAP = {
  hand: 6, // pieces without a cart
  cart: 40, // pieces with the handcart
  cartPrice: 120000, // won, once
  windowMin: 30, // the piles change every half hour
  share: 30, // % of the spots with a pile in a window
  gapMs: 3000, // between two picks (the server's floor on how fast anyone collects)
  reach: 2.2, // m: the pick button
  show: 70, // m: piles drawn
};

// Neighbourhoods with shops and back streets. Not palaces, shrines, tombs,
// temples, the cemetery, the mountain or the parks.
export const SCRAP_DISTRICTS = ['seongsu', 'itaewon', 'seodaemun', 'hongdae', 'yeonnam', 'mangwon', 'euljiro', 'dongmyo', 'myeongdong', 'samseong', 'gangnam', 'yeouido', 'songpa'];

export const scrapCap = (cart, cfg = SCRAP) => (cart ? cfg.cart : cfg.hand);
export const bagCount = (bag) => Object.values(bag || {}).reduce((s, n) => s + (n > 0 ? n : 0), 0);
export const bagWorth = (bag, prices = null) => Object.entries(bag || {}).reduce((s, [id, n]) => s + (n > 0 ? (prices?.[id] ?? scrapById(id)?.price ?? 0) * n : 0), 0);

// The roll: r in [0, 1) → an item (the server's own roll is what counts).
export function rollScrap(r, items = SCRAP_ITEMS) {
  const total = items.reduce((s, i) => s + i.w, 0);
  let at = r * total;
  for (const i of items) { if ((at -= i.w) < 0) return i; }
  return items[items.length - 1];
}
// What one pick is worth on average.
export const scrapAverage = (items = SCRAP_ITEMS) => items.reduce((s, i) => s + i.price * i.w, 0) / items.reduce((s, i) => s + i.w, 0);

// ---------- Which spots have a pile now ----------
// A spot is named by its place in half metres: "ix_iz".
export const spotId = (x, z) => `${Math.round(x * 2)}_${Math.round(z * 2)}`;
export const spotOf = (id) => { const m = /^(-?\d{1,6})_(-?\d{1,6})$/.exec(id || ''); return m ? [Number(m[1]), Number(m[2])] : null; };
export const windowNo = (ms, cfg = SCRAP) => Math.floor(ms / (cfg.windowMin * 60e3));
// The same sum the server does (114_scrap.sql scrap_out): whole numbers
// well under 2^53, so both get the same answer.
const P = 1000003;
const mod = (v, m) => ((v % m) + m) % m;
export function spotOut(id, win, cfg = SCRAP) {
  const s = spotOf(id);
  if (!s) return false;
  const h = mod(s[0] * 73856093 + s[1] * 19349663 + win * 83492791, P);
  return mod(h * h, P) % 100 < cfg.share;
}

// ---------- Where the spots are ----------
// One spot beside each building: on a wall a quarter of the way along, a
// step out from it. buildings: [{ p: [[x, z]…], m? }] in world metres.
// ok(x, z): may a pile lie there (not inside something, not on a door).
const inPoly = (x, z, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
export function scrapSpots(buildings, ok = () => true, { out = 0.8, minEdge = 6, apart = 14 } = {}) {
  const spots = [];
  for (const b of buildings) {
    if (b.m || !b.p || b.p.length < 3) continue;
    const p = b.p, n = p.length;
    // Start from an edge the building's own place picks, so neighbours differ.
    const start = Math.abs(Math.round(p[0][0] * 7 + p[0][1] * 13)) % n;
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n;
      const [x1, z1] = p[i], [x2, z2] = p[(i + 1) % n];
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
      if (len < minEdge) continue;
      const mx = x1 + dx * 0.25, mz = z1 + dz * 0.25;
      let nx = -dz / len, nz = dx / len;
      if (inPoly(mx + nx * 0.5, mz + nz * 0.5, p)) { nx = -nx; nz = -nz; }
      const x = mx + nx * out, z = mz + nz * out;
      if (!ok(x, z, nx, nz)) continue;
      if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < apart)) break; // (a neighbour's pile is right here)
      spots.push({ id: spotId(x, z), x: Math.round(x * 2) / 2, z: Math.round(z * 2) / 2, ry: Math.atan2(nx, nz) });
      break;
    }
  }
  return spots;
}
