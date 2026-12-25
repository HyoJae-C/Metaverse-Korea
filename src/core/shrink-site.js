// A place of many parts (a market, a stage) drawn in the scene's own metres,
// made smaller as a whole round its middle for the people-sized street of the
// size switch (core/world-scale.js). At 1 nothing changes.
import { PEOPLE_K } from './world-scale.js';

// [cx, cz]: the middle, which stays put. point(x, z): where a spot of it goes;
// group(g): the same for what is drawn; poly(p): for an outline.
export function shrinkSite([cx, cz], k = PEOPLE_K) {
  const point = (x, z) => (k === 1 ? [x, z] : [cx + (x - cx) * k, cz + (z - cz) * k]);
  return {
    k,
    point,
    poly: (p) => p.map(([x, z]) => point(x, z)),
    group(g) { if (k !== 1) { g.scale.setScalar(k); g.position.set(cx * (1 - k), 0, cz * (1 - k)); } return g; },
  };
}
