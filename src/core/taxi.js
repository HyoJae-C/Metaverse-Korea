// Taxi fares: real Seoul's mid-size taxi meter (Yozi 2026-12-17: "the same
// as real Seoul"), read off the city's fare table (news.seoul.go.kr/traffic/
// archives/1659, fares since 2023-02-01): 4,800 won for the first 1.6 km,
// then 100 won for every 131 m. The map is real Seoul at 1/4, so a game metre
// is 4 real metres; the streets the taxi drives are the straight line × 1.3.
// No time fare (game taxis never sit in traffic). At the game's night (60
// minutes of every 4 hours) a flat 10% more, not Seoul's 20–40%: everyone
// meets day and night, and it stays gentle (Yozi 2026-12-17).

export const MAP_SCALE = 4; // real metres per game metre (map rule: 1/4)
export const ROUTE_K = 1.3; // streets ≈ 1.3 × the straight line
export const TAXI_BASE = 4800; // won, covers the first…
export const TAXI_BASE_M = 1600; // …1.6 real km
export const TAXI_STEP = 100; // won per…
export const TAXI_STEP_M = 131; // …131 real m after that

// Real kilometres the meter runs for a trip between two map points.
export const taxiKm = (ax, az, bx, bz) => (Math.hypot(bx - ax, bz - az) * ROUTE_K * MAP_SCALE) / 1000;

export const NIGHT_PCT = 10;

// night: the game's night (core/show-clock.js isGameNight). The meter's last
// step, as in Seoul: rounded to the nearest 10 won.
export function taxiFare(ax, az, bx, bz, night = false) {
  const m = taxiKm(ax, az, bx, bz) * 1000;
  // (the meter adds 100 won as each full 131 m is done, like a real one)
  const day = TAXI_BASE + Math.floor(Math.max(0, m - TAXI_BASE_M) / TAXI_STEP_M + 1e-9) * TAXI_STEP;
  return night ? Math.round((day * (100 + NIGHT_PCT)) / 1000) * 10 : day;
}

// No-taxi areas: a place that is closed off (a hoarding landmark with
// `closes`, like the zoo before it opens) plus a small margin round it, so a
// taxi can neither take you there nor drop you just over the fence. Boxes
// [x0, z0, x1, z1] in map coordinates; they go away when the hoarding does.
export const NO_TAXI_MARGIN = 4; // m: just over the fence
export function noTaxiZones(landmarks = [], margin = NO_TAXI_MARGIN) {
  const zones = [];
  for (const l of landmarks) {
    if (l.type !== 'hoarding' || !l.closes || !l.p?.length) continue;
    const xs = l.p.map((q) => q[0]), zs = l.p.map((q) => q[1]);
    zones.push({ closes: l.closes, box: [Math.min(...xs) - margin, Math.min(...zs) - margin, Math.max(...xs) + margin, Math.max(...zs) + margin] });
  }
  return zones;
}
export const noTaxiAt = (zones, x, z) => zones.find(({ box: [x0, z0, x1, z1] }) => x >= x0 && x <= x1 && z >= z0 && z <= z1) || null;

// A taxi comes to you on a road a car can use: not footways, paths or the
// narrow lanes ('walk', Bukchon's alleys). Within PICKUP_MAX metres of one it
// stops at the nearest point; further (the Namsan summit, inside a palace or
// a big park) no taxi can come, and you walk to a road first.
export const CAR_FREE = new Set(['footway', 'path', 'pedestrian', 'steps', 'cycleway', 'track', 'corridor', 'walk']);
export const PICKUP_MAX = 40;
// The nearest point on a car road: { x, z, ux, uz (along the road), w, d (from its edge) } or null.
export function nearestCarRoad(roads = [], x, z) {
  let best = null;
  for (const r of roads) {
    if (CAR_FREE.has(r.k)) continue;
    for (let i = 1; i < r.p.length; i++) {
      const [ax, az] = r.p[i - 1], [bx, bz] = r.p[i];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      if (!l2) continue;
      const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const px = ax + u * dx, pz = az + u * dz;
      const d = Math.max(0, Math.hypot(px - x, pz - z) - (r.w || 0) / 2);
      if (!best || d < best.d) { const l = Math.sqrt(l2); best = { x: px, z: pz, ux: dx / l, uz: dz / l, w: r.w || 6, d }; }
    }
  }
  return best;
}
// The map's streets, with the lanes of the filled-in city round (x, z) (map.lanesNear: game/quarter-fill.js).
export const roadsNear = (map, x, z) => (map.lanesNear ? map.roads.concat(map.lanesNear(x, z, PICKUP_MAX)) : map.roads);
export const canCallTaxi = (roads, x, z) => (nearestCarRoad(roads, x, z)?.d ?? Infinity) <= PICKUP_MAX;
// Why no taxi can come for you, as a text key, or null: taxis stop on the
// street (not inside a shop), not up Bukhansan, and on a car road nearby.
export function whyNoTaxi({ outdoors, mountain, roads, x, z }) {
  if (!outdoors) return 'taxi.outside';
  if (mountain) return 'bukhan.noTaxi';
  return canCallTaxi(roads, x, z) ? null : 'taxi.noRoad';
}
