// Christmas on the street trees (Yozi 2026-12-03). Which trees, when, and
// how much: the pure part of game/xmas-trees.js (no three.js, tested).
//
//   Phase 1 (1 to 7 December, Korean time): now and then a big tree, or a
//   tree by the shops, in Seongsu or Hongdae has one or two baubles or a
//   short string of lights on it, for a few minutes, then they are gone
//   again. Rare things feel special: at any moment only two or three trees
//   in each place wear something.
//   Phase 2 (8 to 31 December): Christmas proper. More trees, all of them
//   dressed all the time, with many baubles, a long string of lights in
//   colours, and a star on the biggest.
// Out of December there is nothing.

const KST = 9 * 3600 * 1000;
export const SLOT_MS = 20 * 60 * 1000; // phase 1: who wears something changes every 20 minutes
export const SHOW_MS = 7 * 60 * 1000; // and wears it this long in its slot
export const ODDS = 0.3; // phase 1: share of the trees that dress up in a slot

// The places: centre (game metres, Seongsu station is 0, 0) and reach.
// Seongsu: the station, Yeonmujang-gil and the cafe streets; Hongdae: the
// walking street and the busking plaza; Itaewon: Itaewon-ro and World Food
// Street (Yozi 2026-12-22).
export const AREAS = [
  { id: 'seongsu', x: -30, z: 40, r: 420, n: [16, 48] },
  { id: 'hongdae', x: -2946, z: -270, r: 260, n: [8, 24] },
  { id: 'itaewon', x: -1400, z: 265, r: 170, n: [8, 24] },
];
const SHOP_NEAR = 15; // a tree this close to a shop's door counts as "by the shops"

// 0 (none), 1 or 2 for a time (ms). ?xmas=1 or 2 in the address forces one.
export function xmasPhase(ms, force = null) {
  if (force === 1 || force === 2) return force;
  const d = new Date(ms + KST);
  if (d.getUTCMonth() !== 11) return 0;
  return d.getUTCDate() <= 7 ? 1 : 2;
}

// A steady 0-1 number.
export function hash(a, b = 0) {
  const h = Math.sin(a * 12.9898 + b * 78.233 + 0.31) * 43758.5453;
  return h - Math.floor(h);
}

// The trees that can dress up: crowns [[x, z, w, s, turn, kind, park]]
// (world.js), shops [[x, z]]. Street trees by the shops first, then the
// biggest; a park's trees (Seoul Forest's are drawn at half their real
// height, so all big) a quarter of the list, more where there are few
// street trees. The same list on
// every computer. flat(x, z): false up a hill, where no tree is picked.
// Returns [{ i (index into crowns), area, rank }].
export function pickTrees(crowns, shops, phase, flat = () => true) {
  if (!phase) return [];
  const out = [];
  for (const a of AREAS) {
    const near = shops.filter(([x, z]) => (x - a.x) ** 2 + (z - a.z) ** 2 < (a.r + SHOP_NEAR) ** 2);
    const street = [], park = [];
    crowns.forEach(([x, z, , s, , , inPark], i) => {
      if ((x - a.x) ** 2 + (z - a.z) ** 2 > a.r * a.r || !flat(x, z)) return;
      const shop = near.some(([sx, sz]) => (sx - x) ** 2 + (sz - z) ** 2 < SHOP_NEAR * SHOP_NEAR);
      (inPark ? park : street).push({ i, area: a.id, score: s + (shop ? 3 : 0) + hash(x, z) * 0.3 });
    });
    const order = (p, q) => q.score - p.score || p.i - q.i;
    const n = a.n[phase - 1], nPark = Math.min(park.length, Math.max(Math.floor(n / 4), n - street.length)); // (phones draw few street trees: the park makes up the rest)
    const list = [...street.sort(order).slice(0, n - nPark), ...park.sort(order).slice(0, nPark)].sort(order);
    list.forEach((t, rank) => out.push({ i: t.i, area: t.area, rank }));
  }
  return out;
}

// Is picked tree k dressed at ms? Phase 2: always. Phase 1: in about three
// slots in ten, for SHOW_MS at a place in the slot of its own.
export function dressedAt(k, ms, phase) {
  if (phase === 2) return true;
  if (phase !== 1) return false;
  const slot = Math.floor(ms / SLOT_MS);
  if (hash(k * 1.37 + 0.5, slot) >= ODDS) return false;
  const from = hash(k + 7.1, slot * 0.77) * (SLOT_MS - SHOW_MS);
  const t = ms - slot * SLOT_MS;
  return t >= from && t < from + SHOW_MS;
}

// What tree k wears: { baubles (count), lights (count), star, colours }.
// Phase 1: one or two baubles, or a short warm-white string. Phase 2: lots.
export function dressFor(k, phase, rank) {
  if (phase === 1) {
    const h = hash(k, 3.3);
    return h < 0.55 ? { baubles: h < 0.25 ? 1 : 2, lights: 0, star: false, many: false } : { baubles: 0, lights: 9, star: false, many: false };
  }
  return { baubles: 5 + Math.floor(hash(k, 5.5) * 3), lights: 22, star: rank < 6, many: true };
}
