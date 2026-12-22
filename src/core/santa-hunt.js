// Find Santa (산타를 찾아라, Yozi 2026-12-22): a Christmas special. Santa
// walks the lit Christmas alleys (core/xmas-streets.js) at one steady pace,
// back and forth along the alley, and every STAY_MS moves on to the next
// one: Seongsu's Yeonmujang-gil, then Hongdae's Walking Street, then
// Itaewon's World Food Street, round and round. Where he is comes from the
// clock alone, so every player sees him in the same place at the same time
// ("he's in Hongdae now!"). Talk to him once, the first time only, and he
// gives his present (SANTA_GIFT). Until the end of 27 December (KST).
// The pure part of game/santa-hunt.js (no three.js, tested).

const KST = 9 * 3600e3;
// Last moment: 27 December 2026, 24:00 KST (Yozi: "12월 27일까지").
export const SANTA_END = Date.UTC(2026, 11, 27, 24) - KST;
export const STAY_MS = 20 * 60e3; // in each alley
export const SPEED = 1.1; // m a second: an old man's stroll with a sack, slower than you walk
// Each alley: the road he walks (its English name in the map), and the name
// of the place the hint says.
export const SANTA_PLACES = [
  { id: 'seongsu', road: 'Yeonmujang-gil', name: { ko: '성수 연무장길', en: 'Yeonmujang-gil, Seongsu', ja: '聖水 練武場キル', zh: '圣水 练武场街' } },
  { id: 'hongdae', road: 'Hongdae Walking Street', name: { ko: '홍대 걷고싶은거리', en: 'Hongdae Walking Street', ja: '弘大 歩きたい通り', zh: '弘大 想走的街' } },
  { id: 'itaewon', road: 'World Food Street', name: { ko: '이태원 세계음식거리', en: 'World Food Street, Itaewon', ja: '梨泰院 世界グルメ通り', zh: '梨泰院 世界美食街' } },
  // (Yozi 2026-12-22 "광화문도 가고"): up and down the Christmas market's
  // lane on Gwanghwamun Square (core/xmas-market.js), between the two
  // statues' pedestals, which stand on the square's middle line.
  { id: 'gwanghwamun', road: 'Gwanghwamun Square', within: [-1760, -794, -1720, -765], name: { ko: '광화문 크리스마스 마켓', en: 'Gwanghwamun Christmas Market', ja: '光化門クリスマスマーケット', zh: '光化门圣诞市集' } },
];
// What he gives, once per account: coins (paid under the reward 'santa',
// supabase/211_santa_hunt.sql), a Rudolph to walk for 7 days, and the
// Christmas umbrella (when the game has it: data/umbrellas.js).
export const SANTA_PAY = 54321;
export const SANTA_PET = 'pet-rudolph';
export const SANTA_UMBRELLA = 'xmas';
export const SANTA_ONCE = 'santa:2026'; // (its fixed op id: onceId(SANTA_ONCE), on the server's list)

// Now and then he pops into a shop by his way (Yozi 2026-12-23 "가게도
// 들어갔다가"): every CYCLE_MS he walks WALK_MS, then spends the rest in the
// nearest shop to where he stopped (core: santaWhen; which shop: the game,
// from the doors it has), then comes out there and walks on.
export const WALK_MS = 4 * 60e3, CYCLE_MS = 6 * 60e3;
export const SHOP_NEAR = 18; // m from where he stops to a shop's door
// The time he has walked in this place (the clock stops while he is in a
// shop), and whether he is in one now: { walked, inShop, visit (its number) }.
export function santaWhen(now, from) {
  const e = Math.max(0, now - from), k = Math.floor(e / CYCLE_MS), r = e - k * CYCLE_MS;
  return { walked: k * WALK_MS + Math.min(r, WALK_MS), inShop: r >= WALK_MS, visit: k };
}
// The shop door nearest (x, z) of the doors given ([{ id, x, z }]), within
// SHOP_NEAR, or null. Ties go to the lower id, so every player picks the same.
export function nearestDoor(doors, x, z) {
  let best = null;
  for (const d of doors) {
    const k = Math.hypot(d.x - x, d.z - z);
    if (k <= SHOP_NEAR && (!best || k < best.k - 1e-9 || (Math.abs(k - best.k) < 1e-9 && d.id < best.d.id))) best = { d, k };
  }
  return best?.d || null;
}

export const santaOn = (now = Date.now(), force = false) => force || now < SANTA_END;
// Which alley he is in now, and since when / until when.
export function santaPlace(now = Date.now()) {
  const k = Math.floor(now / STAY_MS);
  return { place: SANTA_PLACES[((k % SANTA_PLACES.length) + SANTA_PLACES.length) % SANTA_PLACES.length], from: k * STAY_MS, until: (k + 1) * STAY_MS };
}

// The way he walks in one alley: every piece of the road with that name
// joined end to end ([[x, z], ...] in game metres), or null.
// within: [x0, z0, x1, z1], only the longest part of each road in that box.
export function santaPath(roads, name, within = null) {
  const parts = roads.filter((r) => r.n?.en === name && r.p?.length > 1).map((r) => (within ? clip(r.p, within) : r.p.map(([x, z]) => [x, z]))).filter((p) => p && p.length > 1);
  if (!parts.length) return null;
  const line = parts.shift();
  while (parts.length) { // (the next piece that touches either end; else the nearest)
    const [hx, hz] = line[0], [tx, tz] = line[line.length - 1];
    let best = null;
    parts.forEach((p, i) => {
      for (const [flip, end, at] of [[false, 'tail', p[0]], [true, 'tail', p[p.length - 1]], [true, 'head', p[0]], [false, 'head', p[p.length - 1]]]) {
        const d = end === 'tail' ? Math.hypot(at[0] - tx, at[1] - tz) : Math.hypot(at[0] - hx, at[1] - hz);
        if (!best || d < best.d) best = { i, flip, end, d };
      }
    });
    const [p] = parts.splice(best.i, 1);
    const q = best.flip ? p.reverse() : p;
    if (best.end === 'tail') line.push(...q); else line.unshift(...q);
  }
  return line;
}
// The longest run of a line inside a box (cut every metre at most).
function clip(p, [x0, z0, x1, z1]) {
  const inside = ([x, z]) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
  let best = null, run = null;
  const end = () => { if (run && run.length > 1 && (!best || pathLength(run) > pathLength(best))) best = run; run = null; };
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const q = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      if (inside(q)) (run ||= []).push(q); else end();
    }
  }
  end();
  return best && best.filter((q, i) => i === 0 || i === best.length - 1 || !collinear(best[i - 1], q, best[i + 1]));
}
const collinear = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-6;
export const pathLength = (line) => line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);

// Where he is on the way at a time: { x, z, ry (facing where he walks) }.
// Back and forth at SPEED, the clock counted from when he came to this alley.
export function santaAt(line, now, from = 0) {
  const L = pathLength(line);
  if (!(L > 0)) return { x: line[0][0], z: line[0][1], ry: 0 };
  let s = (((now - from) / 1000) * SPEED) % (2 * L);
  const back = s > L;
  if (back) s = 2 * L - s;
  for (let i = 1; i < line.length; i++) {
    const [x0, z0] = line[i - 1], [x1, z1] = line[i], d = Math.hypot(x1 - x0, z1 - z0);
    if (s <= d || i === line.length - 1) {
      const u = d > 0 ? Math.min(1, s / d) : 0, dx = (x1 - x0) * (back ? -1 : 1), dz = (z1 - z0) * (back ? -1 : 1);
      return { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, ry: Math.atan2(dx, dz) };
    }
    s -= d;
  }
  return { x: line[0][0], z: line[0][1], ry: 0 };
}

// Found him already on this account (saved with the other mk.* keys).
export const FOUND_KEY = 'mk.santa';
export function loadFound(storage = globalThis.localStorage) {
  try { return storage?.getItem(FOUND_KEY) === '2026'; } catch { return false; }
}
export function saveFound(storage = globalThis.localStorage) {
  try { storage?.setItem(FOUND_KEY, '2026'); } catch { /* storage blocked */ }
}
