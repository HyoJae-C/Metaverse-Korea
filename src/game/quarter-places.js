// Real places of Seoul brought to life at the all-1/4 size (?scale=quarter),
// each made like Nanji (tools/seoul-city/build_nanji.py): its own build script,
// data file, drawing module and test. They are listed by side of the city, so
// two people can add places at once: game/quarter-places-west.js (x < -1300)
// and game/quarter-places-east.js. Parks the game had already, laid out for
// play, are in game/quarter-places-remade.js. A place is
//
//   { id, names: { n: { ko, en } }, apply?(map, data), draw: () => import('./<id>-grounds.js') }
//
// with public/regions/<region>/quarter/places/<id>.json:
//   { box: [x0, z0, x1, z1] (round all of ground), ground: [outlines], open, areas, houses, ... }
// (metres of the game; `ground`: the filled-in
// buildings, game/quarter-fill.js, keep off it: no need to build the tiles again), and a
// drawing module whose build({ scene, data, groundY, lowSpec }) returns { update(p, dt) }.
import { openPlace } from './quarter-open.js';
import { WEST } from './quarter-places-west.js';
import { EAST } from './quarter-places-east.js';
import { REMADE } from './quarter-places-remade.js';

export const PLACES = [...REMADE, ...WEST, ...EAST];
const NEAR = 480; // m: past the fog (it ends at 420 m)

// Into the map, before the city is built (game/quarter-map.js).
export async function addPlaces(map, fetchJson, places = PLACES) {
  const data = await Promise.all(places.map((s) => fetchJson(`quarter/places/${s.id}.json`)));
  map.quarterPlaces = places.map((s, i) => {
    openPlace(map, s.id, data[i], s.names);
    s.apply?.(map, data[i]);
    return { ...s, data: data[i] };
  });
}

// Drawn when you come near (game/quarter-fill.js calls update).
export function createPlaces({ scene, places = [], groundY, lowSpec = false }) {
  const list = places.map((s) => ({ ...s, made: null, asked: false }));
  return {
    list,
    update(p, dt = 0) {
      for (const s of list) {
        if (s.made) { s.made.update(p, dt); continue; }
        const [x0, z0, x1, z1] = s.data.box;
        if (s.asked || Math.hypot(Math.max(x0 - p.x, 0, p.x - x1), Math.max(z0 - p.z, 0, p.z - z1)) > NEAR) continue;
        s.asked = true;
        s.draw().then((m) => { s.made = m.build({ scene, data: s.data, groundY, lowSpec }); }).catch((e) => { s.asked = false; console.warn('place', s.id, e); });
      }
    },
  };
}
