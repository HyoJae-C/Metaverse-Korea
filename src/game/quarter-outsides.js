// The all-1/4 size (?scale=quarter), the look-round after the places were
// moved: outsides that still stood taller or wider than 1/4 of the real ones.
// Changed in place before the city is built, by game/quarter-landmarks.js.

import { PEOPLE_Q } from '../core/world-scale.js';

// How tall what stands on its real outline is now, against today's (its
// footprint was 1/4 already). `flat`: its signs stay in shape.
// The heights of KONEXT, Haneul's stores and the pool are guesses from their
// storeys; no measured height was at hand.
export const LOWER = {
  konext: 0.42, // four floors
  aquarium: 0.47,
  haneulstore: 0.5,
  poolhall: 0.47,
  artscenter: 0.5, // the hat's tip 11 m
  arcade: PEOPLE_Q, // the market roofs, over the people under them
  zooentrance: 0.47,
};
// Seogang Bridge's arch spans 150 m of the river: ours was three times that.
const SEOGANG = { span: 37.5, rise: 7, rib: 0.35 };

// The long shrine halls and gates of Jongmyo and Dongmyo: laid out at a real
// size and drawn at a fraction, so posts, steps and eaves all go down with it.
// w, d: how wide and deep it is now (m; none: as before).
const HALLS = [
  { at: [-1361, -843], k: 0.25, d: 4 }, // Jeongjeon
  { at: [-1389, -871.5], k: 0.25, d: 3.6 }, // Yeongnyeongjeon
  { at: [-826.1, -795], k: 0.25 }, { at: [-827.3, -786.5], k: 0.25 }, { at: [-818.9, -790.3], k: 0.25 }, // Dongmyo
];
const GATES = [
  { at: [-1361, -749], k: 0.33, w: 3 }, { at: [-1361, -816], k: 0.33, w: 2 }, { at: [-1389, -856], k: 0.33, w: 2 }, // Jongmyo
  { at: [-818.6, -778.4], k: 0.33 }, { at: [-821.7, -785.2], k: 0.33 }, // Dongmyo
  { at: [-1377.2, -425], k: PEOPLE_Q, w: 2.8, was: 6 }, // Namsangol's village gate
];

const near = (o, [x, z]) => Math.hypot(o.x - x, o.z - z) < 1;
const centre = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];

// A hall steps back from its front line, where its terrace starts.
function hall(map, l, { k, d = l.d }) {
  const c = Math.cos(l.ry || 0), s = Math.sin(l.ry || 0), back = l.d / 2 - d / 2;
  const deep = ([x, z]) => (x - l.x) * s + (z - l.z) * c; // (towards its front)
  for (const b of map.blockers) if (Math.hypot(centre(b.p)[0] - l.x, centre(b.p)[1] - l.z) < 0.5) {
    b.p = b.p.map((q) => { const t = deep(q), by = (l.d / 2 - t) * (1 - d / l.d); return [q[0] + s * by, q[1] + c * by]; });
  }
  Object.assign(l, { x: l.x + s * back, z: l.z + c * back, w: l.w / k, d: d / k, sc: [k, k] });
}

// A gate and the wall each side of it, on to the narrower gate.
function gate(map, l, { k, w, was = l.w }) {
  if (w) {
    const c = Math.cos(l.ry || 0), s = Math.sin(l.ry || 0), along = ([x, z]) => (x - l.x) * c - (z - l.z) * s, spot = (u, v = 0) => [l.x + c * u + s * v, l.z - s * u + c * v];
    for (const o of map.landmarks) if (o.type === 'wall') o.p = o.p.map((q, i) => ((i === 0 || i === o.p.length - 1) && Math.hypot(q[0] - l.x, q[1] - l.z) < was / 2 + 0.5 ? spot(Math.sign(along(q)) * (w / 2)) : q));
    // (its posts' blockers: the wall stands there now)
    map.blockers = map.blockers.filter((b) => !(b.p.every((q) => Math.hypot(q[0] - l.x, q[1] - l.z) < was / 2 + 2.2)));
    for (const side of [-1, 1]) map.blockers.push({ p: [spot(side * (w / 2), -0.5), spot(side * (was / 2 + 0.4), -0.5), spot(side * (was / 2 + 0.4), 0.5), spot(side * (w / 2), 0.5)], wall: 1 });
  }
  if (l.w) l.w = (w || l.w) / k;
  l.sc = [k, k];
}

// Where you play on the street: laid out for today's person, so it goes down
// with the people. The skate park's fence and ramps, and the court's pole, are
// blockers of the map; how far they reach from the middle (m).
const PLAY = { skatepark: [45, 31, 34], basketball: [6, 9, 9] }; // x, z, and how far its sign stands
function playground(map, l, [hx, hz, sign], k = PEOPLE_Q) {
  const at = ([x, z]) => [l.x + (x - l.x) * k, l.z + (z - l.z) * k];
  map.blockers = map.blockers.map((b) => (b.p.every(([x, z]) => Math.abs(x - l.x) <= hx && Math.abs(z - l.z) <= hz) ? { ...b, p: b.p.map(at) } : b));
  if (l.type === 'skatepark') Object.assign(l, { sc: [k, k], y: 0.016 }); // (its pad as high over the plaza; the court is drawn by game/basketball.js)
  for (const o of map.landmarks) if (o.type === 'sign' && Math.abs(o.x - l.x) <= hx && Math.abs(o.z - l.z) <= sign) [o.x, o.z] = at([o.x, o.z]);
}

export function lowerOutsides(map) {
  for (const l of map.landmarks) {
    if (LOWER[l.type]) { l.sc = [1, LOWER[l.type]]; l.flat = LOWER[l.type]; }
    if (l.type === 'seogang') Object.assign(l, SEOGANG);
    // Jongmyo's stone path, with its gates; the ritual band's instruments, with the people who play them
    if (l.type === 'samdo') { l.w *= 0.45; l.mid *= 0.45; }
    if (l.type === 'jeryeband') { l.w /= PEOPLE_Q; l.sc = [PEOPLE_Q, PEOPLE_Q]; }
  }
  for (const l of map.landmarks) if (PLAY[l.type]) playground(map, l, PLAY[l.type]);
  for (const h of HALLS) for (const l of map.landmarks) if (l.type === 'shrinehall' && !l.sc && near(l, h.at)) hall(map, l, h);
  for (const g of GATES) for (const l of map.landmarks) if ((l.type === 'jongmyogate' || l.type === 'hanokgate') && !l.sc && near(l, g.at)) gate(map, l, g);
}
