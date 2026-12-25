// Plain maths helpers (no three.js, safe to use in node tests).

// Is (x, z) inside the polygon p = [[x, z], ...]? (even-odd rule)
export function inPoly(x, z, p) {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) r = !r;
  }
  return r;
}

// A repeatable random number generator from a string seed: () => [0, 1).
export function seededRandom(seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// How far (x, z) is from the box round polygon p, at least: tells most
// buildings are too far without a look at their walls. The box is kept.
const boxes = new WeakMap();
export function boxAway(x, z, p) {
  let b = boxes.get(p);
  if (!b) {
    b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [px, pz] of p) { b[0] = Math.min(b[0], px); b[1] = Math.min(b[1], pz); b[2] = Math.max(b[2], px); b[3] = Math.max(b[3], pz); }
    boxes.set(p, b);
  }
  return Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3]));
}
