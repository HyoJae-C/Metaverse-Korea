// Haneul Park (하늘공원) and the Nanji Campground (난지캠핑장), west of
// Mangwon (scripts/build-nanji.mjs). The hill is a blocker in the map; its
// level top and its ways up (하늘길, the stairs) are decks through it
// (core/collision.js addDeck), and on them you stand at the hill's height
// (core/skypark-ground.js). The grass fields, the hill's ground, the wind
// turbines and the campground (tents, fire pits and their camp chairs) are
// game/nanji-park.js, loaded with import() when you come near.
// Small on purpose: this is in the first download (it is how you walk).
//
// With ?scale=quarter there is a second hill, Noeul Park, and the real parks
// round both (game/quarter-nanji.js, drawn by game/park-grounds.js). Any other
// place with a hill to climb adds a landmark { type: 'placehill', x, z, topH,
// top, foot, grid, trails, huts? } (as build_nanji.py noeul() makes it) and its
// foot as a blocker; its drawing module draws it (game/hill-ground.js).
//
//   const nanji = createNanjiWalk({ landmarks, collision, scene, seats });
//   nanji.y(x, z)      ground height on the hill (0 off it)
//   nanji.update(p, dt) every frame on the street
//   nanji.tops, .ways  their level tops and ways up, for the walking routes (core/nav-grid.js hills)
//   nanji.group        what loaded (main.js FarCull), or null
import { skyparkHeight, skyparkBox } from '../core/skypark-ground.js';

export const NANJI_NEAR = 480; // m: past the fog (it ends at 420 m), so it is there before you see it

export function createNanjiWalk({ landmarks = [], collision = null, scene = null, seats = null, lowSpec = false }) {
  const l = landmarks.find((q) => q.type === 'skypark');
  const camp = landmarks.find((q) => q.type === 'nanjicamp');
  const real = landmarks.find((q) => q.type === 'nanjiparks');
  if (!l) return { y: () => 0, update() {}, group: null, landmark: null, tops: [], ways: [] };
  const more = landmarks.filter((q) => q.type === 'placehill'); // (the hills of game/quarter-places.js, kept like Noeul Park's)
  const hills = [l, real?.hill, ...more].filter(Boolean).map((h) => { const [bx0, bz0, bx1, bz1] = skyparkBox(h); return { h, x0: h.x + bx0, z0: h.z + bz0, x1: h.x + bx1, z1: h.z + bz1 }; });
  const y = (x, z) => { for (const { h, x0, z0, x1, z1 } of hills) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) { const v = skyparkHeight(h, x - h.x, z - h.z); if (v) return v; } return 0; };
  // The top and the ways up: decks through the hill's blocker.
  const tops = [], ways = [];
  for (const { h } of hills) {
    const W = ([x, z]) => [h.x + x, h.z + z];
    tops.push(h.top.map(W));
    collision?.addDeck(tops.at(-1));
    for (const t of h.trails) {
      ways.push(t.p.map(W));
      for (let i = 1; i < t.p.length; i++) {
        const a = W(t.p[i - 1]), b = W(t.p[i]), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (len < 0.01) continue;
        const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len, w = t.w / 2, nx = -dz * w, nz = dx * w, e = w; // (a little past both ends, so the bends join up)
        collision?.addDeck([[a[0] - dx * e + nx, a[1] - dz * e + nz], [b[0] + dx * e + nx, b[1] + dz * e + nz], [b[0] + dx * e - nx, b[1] + dz * e - nz], [a[0] - dx * e - nx, a[1] - dz * e - nz]]);
      }
    }
  }
  for (const o of [real, ...more]) if (o?.huts) collision?.add(o.huts.map((p) => ({ p }))); // (houses on a top: after its deck, or you'd walk through)
  // (the nearest the hill or the campground is to you)
  const near = (p) => {
    const off = ({ x0, z0, x1, z1 }) => Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)), dHill = off(hills[0]);
    return camp ? Math.min(dHill, Math.hypot(p.x - camp.x, p.z - camp.z) - 40) : dHill;
  };
  let park = null, loading = false, grounds = null, coming = false;
  return {
    y, tops, ways,
    landmark: l,
    update(p, dt) {
      if (grounds) grounds.update(p, dt);
      else if (real && !coming && scene && Math.hypot(Math.max(real.box[0] - p.x, 0, p.x - real.box[2]), Math.max(real.box[1] - p.z, 0, p.z - real.box[3])) < NANJI_NEAR) {
        coming = true;
        import('./park-grounds.js').then((m) => { grounds = m.buildParkGrounds({ scene, real, y, lowSpec }); }).catch((e) => { coming = false; console.warn('nanji parks', e); });
      }
      if (park) { park.update(p, dt); return; }
      if (loading || !scene || near(p) > NANJI_NEAR) return;
      loading = true;
      import('./nanji-park.js')
        .then(({ buildNanjiPark }) => {
          park = buildNanjiPark({ scene, l, camp, y, lowSpec });
          if (seats) seats.push(...park.seats); // the camp chairs round the fires (main.js streetSeats)
        })
        .catch((e) => { loading = false; console.warn('nanji', e); });
    },
    get group() { return park?.group || null; },
  };
}
