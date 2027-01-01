// Walking up Namsan (남산 산책로) and its summit plaza, out in the open:
// the trail from Sowol-ro, above Gyeongnidan-gil, up the hill to the plaza
// round the look-out tower, with the love locks, the Namsan stamp and the
// cable car's upper station at its north-west edge. The hill itself stays a
// blocker; the trail, the plaza and the way to the station are decks
// through it (core/collision.js addDeck), and on them you stand at the
// hill's height (core/namsan-shape.js). The trail's line is the namsan
// landmark's `trail` (scripts/build-namsan-real.mjs); core/landmarks.js
// draws it, game/namsan-summit.js the plaza (loaded when you come near).
// Small on purpose: this is in the first download (it is how you walk).
//
//   const walk = createNamsanWalk({ landmarks, collision, scene });
//   walk.y(x, z)            ground height on the hill (0 off it)
//   walk.update(p)          every frame on the street: loads the plaza nearby
//   walk.nearHeart(p)       at the love-lock heart?
//   walk.station            the cable car's upper station door [x, z] (game/namsan-cable.js)
//   walk.stationOut         where you step out of the cable car at the top
//
// The city wall's trail over the hill (l.wtrail, scripts/build-namsan-wall.mjs)
// is decks too; the wall itself (game/namsan-wall.js) loads when you come near.
import { namsanGround, onNamsan, namsanReach, namsanFlat } from '../core/namsan-shape.js';
import { NAMSAN_SUMMIT as S } from '../core/namsan-tower.js';
import { QUARTER, PEOPLE_K, FEET } from '../core/world-scale.js';

// Places on the summit, m from the tower at a quarter, moved out with the
// summit to 37.5% (core/namsan-tower.js NAMSAN_SUMMIT, Yozi 2026-12-02).
const out = ([x, z]) => [Math.round(x * S * 100) / 100, Math.round(z * S * 100) / 100];

export const NAMSAN_WALK = {
  w: 3, // m: the trail's width (the landmark's trailW wins)
  plazaR: 26 * S, // m round the tower: the summit plaza, where the hill has no real outline for it (l.flatRad: core/namsan-shape.js namsanFlat)
  rail: 0.6, // m inside the level top's edge: the plaza's railing
  towerR: 10.4 * S, // m: about how far the tower's plaza building reaches (core/namsan-tower.js NAMSAN_TOWER.block), for what stands round it
  // The love-lock heart: on the look-out at the end of the wooden deck east of
  // the tower (OSM way 1214950314, its tip ~19.5 m out at 1/4; Yozi's photo
  // 2026-11-29), facing back along the deck at you, the view behind it.
  heart: out([18.2, -0.5]), // [27.3, -0.75]; the sculpture, its key box and sign stay game size round it
  heartRy: -Math.PI / 2,
  heartSpot: [18.2 * S - 2.8 * PEOPLE_K, -0.5 * S + 0.1], // where you stand to hang a lock (2.8 m in front of the heart, game size)
  // The sculpture after Yozi's photo (2026-11-29): three heart frames on a
  // low plinth, a big red one behind, a navy one leaning left, a little green
  // one in front. Each: [colour, size (its curve's scale: ~29x tall), x
  // across, z out towards you, lean]. Never two at one depth (they overlap:
  // they would flicker), and locks stand on the plinth's top, apart.
  hearts: [['#d0323a', 0.052, 0.22, -0.16, -0.12], ['#23306a', 0.043, -0.3, 0, 0.2], ['#2fae86', 0.03, 0.02, 0.16, 0]],
  heartPlinth: [1.5, 0.32, 0.8], // across, high, deep
  // The love-lock key box beside it (Yozi's photo): a little stone lighthouse
  // with a slot for the keys, and the "heart lock zone" sign post.
  keyBox: [18.2 * S - 0.6 * PEOPLE_K, -0.5 * S + 2.4 * PEOPLE_K], // (beside the heart, as before the summit grew)
  // The wooden deck (OSM way 1214950314), m from the tower at 1/4 (× S).
  woodDeck: [[-1.7, 5.6], [7.7, 2.9], [7.6, 1.8], [8.8, 1.5], [14.1, 0.2], [14, 0], [19.3, -1.5], [19.7, 0.3], [13.7, 2.1], [13.6, 2.9], [3.7, 5.5], [4.1, 7], [0.8, 7.9], [0.6, 6.5], [-0.7, 6.9], [-1.4, 7.1]].map(out),
  lockSign: [18.2 * S - 0.8 * PEOPLE_K, -0.5 * S - 2.4 * PEOPLE_K],
  stationHalf: 4.4, // m either side of the way from the plaza to the cable car's upper station (core/cablecar.js CABLE_STATION.across 8.4, and a little)
  near: 480, // m: the plaza's models load this close (past the fog's 420 m)
  // Namsan Palgakjeong, the octagonal pavilion north-west of the tower (OSM
  // way 1555991263, scripts/data/namsan-osm.json palgakjeong): m from the
  // tower. The whole place at 50% (Yozi 2026-11-19): the pavilion ~3 m across
  // (real ~6 m), its stepped stone base ~9 m (real ~18 m, Naver map).
  palgak: out([-12.6, -13.7]), // (the pavilion keeps its 50%; its spot moves out with the summit)
  // Looking up at the tower (game/tower-look.js): within `range` m of it,
  // dragging the view up tilts up to its deck and antenna (Yozi 2026-11-19).
  lookUp: { range: 220, gain: 8 }, // (220 m: the tower is 37.5% of the real one, 89 m: Yozi 2026-12-02)
};
// The pavilion's base: three steps (outer radius of each octagon, its top),
// the columns' radius and height, the roof's eaves.
export const PALGAK = { steps: [[4.6, 0.15], [4.2, 0.3], [3.8, 0.45]], colR: 1.6, colH: 1.55, eave: 2.6 };
export const PALGAK_K = QUARTER ? 0.5 : 1; // (drawn whole at this: 50% of real, 1/4 with ?scale=quarter)
// How high the base is at (dx, dz) m from the pavilion's centre (0 off it):
// the octagons have flat faces at angles π/8 + kπ/4 (three.js cylinders).
export function palgakStep(dx, dz) {
  dx /= PALGAK_K; dz /= PALGAK_K;
  let ap = 0;
  for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + (k * Math.PI) / 4; ap = Math.max(ap, dx * Math.sin(a) + dz * Math.cos(a)); }
  let y = 0;
  for (const [r, top] of PALGAK.steps) if (ap < r * Math.cos(Math.PI / 8)) y = top;
  return y * PALGAK_K;
}

// The plaza's edge (the hill's level top) along angle a, m from the tower.
export const plazaEdge = (l, a) => (l.flatRad ? namsanFlat(l, a) : NAMSAN_WALK.plazaR);

export function createNamsanWalk({ landmarks = [], collision, scene = null, roads = [], buildings = [], seats = null }) {
  const l = landmarks.find((q) => q.type === 'namsan' && q.rad);
  const none = { y: () => 0, update() {}, nearHeart: () => false, station: null, stationOut: null, tower: null };
  if (!l) return none;
  const W = NAMSAN_WALK;
  const tower = [l.x + l.px, l.z + l.pz];
  const y = (x, z) => namsanGround(l, x - l.x, z - l.z);
  const deck = (a, b, w) => { // a stretch, a little past both ends so the bends join up
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.01) return;
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, nx = -dz * w / 2, nz = dx * w / 2, e = w / 2;
    collision?.addDeck([
      [a[0] - dx * e + nx, a[1] - dz * e + nz], [b[0] + dx * e + nx, b[1] + dz * e + nz],
      [b[0] + dx * e - nx, b[1] + dz * e - nz], [a[0] - dx * e - nx, a[1] - dz * e - nz],
    ]);
  };
  // The trail.
  const line = (l.trail || []).map(([x, z]) => [l.x + x, l.z + z]);
  for (let i = 1; i < line.length; i++) deck(line[i - 1], line[i], l.trailW || W.w);
  // The city wall's trail.
  for (const run of l.wtrail || []) for (let i = 1; i < run.length; i++) deck([l.x + run[i - 1][0], l.z + run[i - 1][1]], [l.x + run[i][0], l.z + run[i][1]], l.wtrailW || W.w);
  // The plaza, and a path from its edge to the upper station.
  const edge = (a) => plazaEdge(l, a);
  collision?.addDeck(Array.from({ length: 96 }, (_, i) => { const a = (i / 96) * Math.PI * 2, r = edge(a) + 0.5; return [tower[0] + Math.cos(a) * r, tower[1] + Math.sin(a) * r]; }));
  const cable = landmarks.find((q) => q.type === 'cablecar');
  let station = null, stationOut = null;
  if (cable?.path?.length) {
    const e = cable.path.at(-1);
    station = [cable.x + e[0], cable.z + e[1]];
    const d = Math.hypot(station[0] - tower[0], station[1] - tower[1]) || 1;
    const ux = (station[0] - tower[0]) / d, uz = (station[1] - tower[1]) / d;
    // its door, at the station's end towards the tower (scripts/build-namsan-cable.mjs)
    const door = cable.door ? [cable.x + cable.door[0], cable.z + cable.door[1]] : [station[0] - ux * 7.5, station[1] - uz * 7.5];
    const e0 = edge(Math.atan2(uz, ux)) - 2;
    deck([tower[0] + ux * e0, tower[1] + uz * e0], door, 2 * W.stationHalf); // (as wide as the station: game/namsan-summit.js)
    station = door;
    stationOut = { x: door[0] - ux * 2.6, z: door[1] - uz * 2.6, ry: Math.atan2(-ux, -uz) }; // facing the tower, on the plaza (at 1.5 m its edge, a 60 cm step, hid you to the waist)
  }
  const at = ([dx, dz]) => [tower[0] + dx, tower[1] + dz];
  const heartSpot = at(W.heartSpot);
  const reach = namsanReach(l), x0 = l.x - reach, x1 = l.x + reach, z0 = l.z - reach, z1 = l.z + reach;
  const palgak = at(W.palgak);
  const walkY = (x, z) => (x < x0 || x > x1 || z < z0 || z > z1 || !onNamsan(l, x - l.x, z - l.z) ? 0 : y(x, z) + palgakStep(x - palgak[0], z - palgak[1]));
  // The feet: on the trails' earth and steps and the plaza's paving, which are
  // drawn FLOOR above the hill (it hid the 1/4 people to the shins: Yozi 2026-12-27).
  const FLOOR = 0.1 - FEET, feetY = (x, z) => { const h = walkY(x, z); return h > 0 ? h + Math.min(FLOOR, h) : 0; };
  let summit = null, loading = false;
  // The wall: its box, and when it has loaded.
  const wallPts = (l.wall?.runs || []).flat().map(([x, z]) => [l.x + x, l.z + z]);
  const wb = wallPts.length && [Math.min(...wallPts.map((q) => q[0])), Math.min(...wallPts.map((q) => q[1])), Math.max(...wallPts.map((q) => q[0])), Math.max(...wallPts.map((q) => q[1]))];
  let wall = null, wallLoading = false;
  return {
    line, tower, station, stationOut,
    lookUp: [{ x: tower[0], z: tower[1], ...W.lookUp }],
    y: feetY,
    // Every frame on the street: the plaza's models when you come near.
    update(p) {
      wall?.update(p);
      if (wb && !wall && !wallLoading && scene && Math.hypot(Math.max(wb[0] - p.x, 0, p.x - wb[2]), Math.max(wb[1] - p.z, 0, p.z - wb[3])) < W.near) {
        wallLoading = true;
        import('./namsan-wall.js')
          .then(({ buildNamsanWall }) => { wall = buildNamsanWall({ scene, l, y: walkY, roads, buildings }); })
          .catch((e) => { wallLoading = false; console.warn('namsan wall', e); });
      }
      if (summit || loading || !scene || Math.hypot(p.x - tower[0], p.z - tower[1]) > W.near) return;
      loading = true;
      import('./namsan-summit.js')
        .then(({ buildNamsanSummit }) => {
          summit = buildNamsanSummit({ scene, collision, l, edge, tower, station, trails: [line, ...(l.wtrail || []).map((r) => r.map(([x, z]) => [l.x + x, l.z + z]))], y: y(...tower), groundY: y });
          if (seats) seats.push(...summit.seats); // (Palgakjeong's floor edge: main.js streetSeats)
        })
        .catch((e) => { loading = false; console.warn('namsan summit', e); });
    },
    get wallGroup() { return wall?.group || null; }, // (main.js FarCull)
    get summitGroup() { return summit?.group || null; }, // (main.js FarCull: the plaza was drawn even from Magok, 3.5 km off)
    nearHeart: (p) => Math.hypot(p.x - heartSpot[0], p.z - heartSpot[1]) < 2.2,
    awayFromHeart: (p) => Math.hypot(p.x - heartSpot[0], p.z - heartSpot[1]) > 4.5,
  };
}
