// The all-1/4 size (?scale=quarter, core/world-scale.js): Seokchon Lake on its
// real shore, and Modu Land's island as small as the people on it (47%, Yozi
// 2026-12-26), standing where the real one does. The lake had been drawn larger
// to hold today's island. The new shore, walk, rails, trees and blockers are in
// public/regions/<region>/quarter/lake.json (tools/seoul-city/build_lake.py).
// Pure data, changed in place before the city is built; loaded with
// game/quarter-map.js, only with the switch on.
import { pointInPoly } from '../core/collision.js';

const CHERRY = 0.5; // the cherry trees' size against today's: about 10 m at 1/4
const NEAR = 160; // m: today's lake and what stands round it, from its middle

export function quarterLake(map, lake) {
  const { k, from, to, was, shore } = lake;
  const move = ([x, z]) => [to[0] + (x - from[0]) * k, to[1] + (z - from[1]) * k];
  const near = (x, z) => Math.hypot(x - shore.x, z - shore.z) < NEAR;
  const old = map.areas.filter((a) => a.sunk && a.k === 'water' && a.p.some(([x, z]) => near(x, z)));
  const touches = (p) => p.some(([x, z]) => near(x, z));

  // Out with today's lake, its park, its walk and its trees.
  map.areas = map.areas.filter((a) => !old.includes(a) && !(a.d === 'songpa' && a.k === 'park' && !a.src && touches(a.p)));
  map.blockers = map.blockers.filter((b) => b.d !== 'songpa' || !touches(b.p));
  map.landmarks = map.landmarks.filter((l) => l.type !== 'lakeshore' && !(l.type === 'blossoms' && touches(l.p)));
  // In with the real one.
  map.areas.push(...lake.parks.map((p) => ({ k: 'park', p, d: 'songpa' })), ...lake.water.map((p) => ({ k: 'water', sunk: true, p, d: 'songpa' })));
  map.blockers.push(...lake.blockers.map((p) => ({ p, low: true, d: 'songpa' })));
  map.landmarks.push(shore, ...lake.blossoms.map((p) => ({ type: 'blossoms', p, s: CHERRY, gap: 4 })));

  for (const r of map.roads) {
    const en = r.d === 'songpa' && r.n?.en;
    if (en === 'Seokchon Lake walk') Object.assign(r, lake.walk);
    else if (en === 'Modu Land Bridge') { r.w = lake.bridgeW; r.p = [r.p[0], to]; }
    else if (en === 'Path to Olympic Park') r.p = [lake.olympic, ...r.p];
  }
  for (const p of map.pois) if (p.d === 'songpa' && lake.pois[p.name?.en]) [p.x, p.z] = lake.pois[p.name.en];

  return {
    // The island's own room (stores.json "open") at its size and place, and the
    // doors on it (the stairs down to the underground park).
    park(stores) {
      for (const s of stores) {
        if (s.open?.lawn && pointInPoly(...s.at, was)) { s.open.at = move(s.open.at); s.open.k = k; }
        if (s.at && pointInPoly(...s.at, was)) s.at = move(s.at);
      }
    },
    stamps: (list) => list.map((s) => {
      const spot = s.place.at && lake.spots.find(([p]) => p[0] === s.place.at[0] && p[1] === s.place.at[1]);
      return spot ? { ...s, place: { ...s.place, at: spot[1] } } : s;
    }),
  };
}
