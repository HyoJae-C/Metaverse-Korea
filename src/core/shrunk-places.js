// Whole places that were enlarged on purpose and go down to 1/4 with the
// size switch (core/world-scale.js): each shrinks round its own fixed point.
// The map's part of it: game/quarter-landmarks.js. What is placed by code (a
// temple's monks, lanterns, stamp) asks placeNow for its spot. World metres.
import { QUARTER } from './world-scale.js';

// box: [x0, z0, x1, z1], what belongs to it. about: the point that stays.
// d: a district that is all its own (then its things go by that, not by the box).
export const PLACES = [
  // Jogyesa, round Iljumun's way in (data/jogyesa.js PIVOT), so the gate stays on its street
  { id: 'jogyesa', box: [-1659, -845, -1609.4, -790], about: [-1608, -814], k: 2 / 3 },
  // Bongeunsa, round the point it was grown about (scripts/bongeunsa-layout.mjs PIVOT)
  { id: 'bongeunsa', box: [-51, 749, 66, 860], about: [57, 846.5], k: 2 / 3 },
  // Seoul Arts Center (50%), round the crossing in front of its gate (scripts/build-arts-center.mjs ANCHOR)
  { id: 'artscenter', d: 'arts-center', box: [-1076, 1735, -797, 1965], about: [-943, 1783], k: 0.5 },
  // Seoul Plaza with both City Halls (37.5%), round the point that puts them back on their real spots
  // (scripts/build-city-hall.mjs CH.real and CH.game)
  { id: 'cityhall', box: [-1728, -634, -1655, -556], about: [-1738.5, -603], k: 2 / 3 },
];
export const inPlace = (p, [x, z]) => x >= p.box[0] && x <= p.box[2] && z >= p.box[1] && z <= p.box[3];
const move = ({ about: [cx, cz], k }, [x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k];

// Where a spot of today's street is now (unchanged off these places).
export function placeNow(at, on = QUARTER) {
  const p = on && PLACES.find((q) => inPlace(q, at));
  return p ? move(p, at) : at;
}
// A place by its name: { k, point([x, z]), back([x, z]) }.
export function placeOf(id, on = QUARTER) {
  const p = PLACES.find((q) => q.id === id);
  if (!on || !p) return { k: 1, point: (at) => at, back: (at) => at };
  return { k: p.k, point: (at) => move(p, at), back: (at) => move({ about: p.about, k: 1 / p.k }, at) };
}
