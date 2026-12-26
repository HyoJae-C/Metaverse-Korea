// Hyochang Park at the all-1/4 size (?scale=quarter,
// game/quarter-places-west.js): its paths, woods, courts and stadium are drawn
// as in every park (game/park-grounds.js); here are the stadium's football
// pitch inside the stands, and the benches. The graves, the shrine and the
// statues are not drawn: nothing of them is guessed (tools/seoul-city/build_hyochang.py).
// Loaded with import() when you come near.
import { build as buildPark, frameOf } from './park-grounds.js';
import { benches, loop, meshes, painted, sheet } from './place-paint.js';

export function build({ scene, data, groundY, lowSpec = false }) {
  const park = buildPark({ scene, data, groundY, lowSpec }), f = frameOf(data.field), flat = [painted(sheet(data.field, 0.085), 0x57a35a)];
  const rect = (u, v, du = 0) => [[-u + du, -v], [u + du, -v], [u + du, v], [-u + du, v]].map((q) => f.at(...q)), WHITE = 0xf6f6f2;
  flat.push(...loop(rect(f.u * 0.92, f.v * 0.9), 0.1, 0.1, WHITE), ...loop(rect(0.02, f.v * 0.9), 0.08, 0.1, WHITE), ...loop(Array.from({ length: 16 }, (_, i) => f.at(Math.cos(i / 8 * Math.PI) * f.v * 0.27, Math.sin(i / 8 * Math.PI) * f.v * 0.27)), 0.1, 0.1, WHITE));
  for (const s of [-1, 1]) flat.push(...loop(rect(f.u * 0.13, f.v * 0.5, s * f.u * 0.79), 0.08, 0.1, WHITE));
  park.group.add(meshes('hyochang', flat, benches(data.benches), lowSpec));
  return park;
}
