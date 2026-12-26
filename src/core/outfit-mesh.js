// Modern everyday clothes built in code on the adventurer rig: the model's
// own torso, legs and sleeves are hidden and replaced by simple skinned
// meshes (a T-shirt, trousers, sneakers, a hoodie, a puffer...). They share
// the model's skeleton, so every animation still works, and they paint
// with the model's atlas cells (the bottom row: see WEAR_CELLS in
// core/model-pack.js), so the T-shirt and trouser colours of a look still
// apply. The head (face, hair, beard, hood) stays the model's own.
//
// Everything is measured in the rig's rest pose (a T-pose, metres before
// PACK.scale): hips 0.41 m up, shoulders at y 1.11, arms along ±x, toes +z.
import * as THREE from 'three';

// A garment piece: rings swept along a path, capped at both ends.
// ring: { c: [x,y,z], u: [x,y,z], v: [x,y,z], ru, rv, role, w: [[bone, weight], ...] }
// Each strip between two rings takes the first ring's role, so colours
// change crisply (put two rings at the same spot to make a hem or cuff).
// open: leave a gap this many radians each side of the front (+v), for a
// collar that parts at an open zip (no caps then).
const SEG = 18;
function sweep(out, rings, { capStart = true, capEnd = true, power = 2.4, open = 0 } = {}) {
  const pt = (r, k) => {
    const a = (k / SEG) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // A superellipse: rounder than a box, boxier than an ellipse.
    const e = 2 / power;
    const cu = Math.sign(c) * Math.abs(c) ** e, sv = Math.sign(s) * Math.abs(s) ** e;
    const p = new THREE.Vector3(...r.c).addScaledVector(new THREE.Vector3(...r.u), cu * r.ru).addScaledVector(new THREE.Vector3(...r.v), sv * r.rv);
    const n = new THREE.Vector3(...r.u).multiplyScalar(c / r.ru).addScaledVector(new THREE.Vector3(...r.v), s / r.rv).normalize();
    return [p, n];
  };
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1], b = rings[i];
    for (let k = 0; k < SEG; k++) {
      if (open && Math.abs(((k + 0.5) / SEG) * Math.PI * 2 - Math.PI / 2) < open) continue;
      const [p00, n00] = pt(a, k), [p01, n01] = pt(a, k + 1), [p10, n10] = pt(b, k), [p11, n11] = pt(b, k + 1);
      out.tri([p00, p10, p11], [n00, n10, n11], [a.w, b.w, b.w], a.role);
      out.tri([p00, p11, p01], [n00, n11, n01], [a.w, b.w, a.w], a.role);
    }
  }
  const cap = (r, dir) => {
    const c = new THREE.Vector3(...r.c);
    const axis = new THREE.Vector3().crossVectors(new THREE.Vector3(...r.u), new THREE.Vector3(...r.v)).normalize().multiplyScalar(dir);
    for (let k = 0; k < SEG; k++) {
      const [p0] = pt(r, k), [p1] = pt(r, k + 1);
      const tri = dir > 0 ? [c, p0, p1] : [c, p1, p0];
      out.tri(tri, [axis, axis, axis], [r.w, r.w, r.w], r.role);
    }
  };
  if (capStart && !open) cap(rings[0], -1);
  if (capEnd && !open) cap(rings[rings.length - 1], 1);
}

// A flat panel (pocket, placket, open-jacket front): a thin box.
function box(out, c, size, role, w) {
  const g = new THREE.BoxGeometry(...size).toNonIndexed();
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const ps = [0, 1, 2].map((k) => new THREE.Vector3(p.getX(i + k) + c[0], p.getY(i + k) + c[1], p.getZ(i + k) + c[2]));
    const ns = [0, 1, 2].map((k) => new THREE.Vector3(n.getX(i + k), n.getY(i + k), n.getZ(i + k)));
    out.tri(ps, ns, [w, w, w], role);
  }
}

// A flat shape on the chest (a lapel, a pocket flap, a V of shirt): a 2D
// outline in x/y, pushed out `depth` from z, leaning back `lean` radians
// (top further back) so it lies on the chest's slope.
// bend(y), instead: how far (z) the chest's front has fallen back at that
// height, so a lapel or collar lies on the chest all the way up to the neck
// (seen from the side it hugs the slope; a straight lean stood out from it).
function plate(out, pts, { z, depth = 0.012, role, w, lean = 0, pivot = 1.0, bend = null }) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: false, curveSegments: 1 }).toNonIndexed();
  const m = bend ? new THREE.Matrix4().makeTranslation(0, 0, z) : new THREE.Matrix4().makeTranslation(0, pivot, z)
    .multiply(new THREE.Matrix4().makeRotationX(lean))
    .multiply(new THREE.Matrix4().makeTranslation(0, -pivot, 0));
  g.applyMatrix4(m);
  const p = g.attributes.position, n = g.attributes.normal;
  if (bend) for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + bend(p.getY(i)));
  for (let i = 0; i < p.count; i += 3) {
    const ps = [0, 1, 2].map((k) => new THREE.Vector3(p.getX(i + k), p.getY(i + k), p.getZ(i + k)));
    const ns = [0, 1, 2].map((k) => new THREE.Vector3(n.getX(i + k), n.getY(i + k), n.getZ(i + k)));
    out.tri(ps, ns, [w, w, w], role);
  }
}
const mirror = (pts) => pts.map(([x, y]) => [-x, y]).reverse();

// Bone weights blended by position along a chain: [[bone, at], ...] sorted
// by at; t is the position along the same axis.
function chain(stops, t) {
  if (t <= stops[0][1]) return [[stops[0][0], 1]];
  for (let i = 1; i < stops.length; i++) {
    const [b0, t0] = stops[i - 1], [b1, t1] = stops[i];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      return k < 0.02 ? [[b0, 1]] : k > 0.98 ? [[b1, 1]] : [[b0, 1 - k], [b1, k]];
    }
  }
  return [[stops[stops.length - 1][0], 1]];
}
// Torso: hips below the belt, then spine, then chest.
const TORSO = [['hips', 0.5], ['spine', 0.7], ['chest', 1.02]];
// Arms along +x for the left side (mirrored for the right).
const ARM = (s) => [['upperarm' + s, 0.36], ['lowerarm' + s, 0.56], ['wrist' + s, 0.74]];
// Legs down -y (t = -y so the chain runs from the hip down).
const LEG = (s) => [['upperleg' + s, -0.4], ['lowerleg' + s, -0.22], ['foot' + s, -0.13]];

// Padded coats: a stitched groove just before each ring of the top.
function quilted(rings, axis) {
  const i = axis === 'x' ? 0 : 1;
  const outRings = [];
  rings.forEach((r, k) => {
    const prev = rings[k - 1];
    if (prev && prev.role === 'top' && r.role === 'top' && k < rings.length - 1) {
      const c = [...r.c];
      c[i] -= Math.sign(r.c[i] - prev.c[i]) * 0.014;
      outRings.push({ ...r, c, role: 'top' }, { ...r, c: [...c], ru: r.ru - 0.008, rv: r.rv - 0.008, role: 'stitch' });
      outRings.push({ ...r, ru: r.ru - 0.008, rv: r.rv - 0.008, role: 'stitch' });
    }
    outRings.push(r);
  });
  return outRings;
}

// Boa fleece (뽀글이, a sheepskin-look fleece): the cloth in small soft
// ridges, rings every few centimetres puffed out and pulled in between the
// existing ones (only where both neighbours are the top's own cloth).
function boa(rings, axis) {
  const i = axis === 'x' ? 0 : 1;
  const out = [];
  rings.forEach((r, k) => {
    const prev = rings[k - 1];
    if (prev && prev.role === 'top' && r.role === 'top') {
      const len = Math.abs(r.c[i] - prev.c[i]), n = Math.max(1, Math.round(len / 0.03));
      for (let j = 1; j < n * 2; j++) {
        const t = j / (n * 2), c = prev.c.map((v, m) => v + (r.c[m] - v) * t);
        const puff = j % 2 ? 0.009 : 0;
        out.push({ ...r, c, ru: prev.ru + (r.ru - prev.ru) * t + puff, rv: prev.rv + (r.rv - prev.rv) * t + puff });
      }
    }
    out.push(r);
  });
  return out;
}

// Stripes (a Breton top, a rugby shirt): bands of another colour across the
// top, every `step` metres, `width` wide, from `from` up to `to` along the
// axis (y for the body, x for a sleeve). Extra rings go in between the
// existing ones, at radii blended from their neighbours.
function striped(rings, st, axis, from, to) {
  const i = axis === 'x' ? 0 : 1;
  const at = (r) => Math.abs(r.c[i]);
  const cuts = []; // [start, end, start, end, ...]
  for (let t = from + st.step * 0.5; t + st.width < to; t += st.step) cuts.push(t, t + st.width);
  const inBand = (x) => cuts.some((t, n) => n % 2 === 0 && x >= t - 1e-6 && x < cuts[n + 1] - 1e-6);
  // A segment takes its first ring's colour.
  const paint = (r) => (r.role === 'top' && inBand(at(r)) ? { ...r, role: st.role } : r);
  const out = [];
  for (let k = 0; k < rings.length; k++) {
    const a = rings[k], b = rings[k + 1];
    out.push(paint(a));
    if (!b || a.role !== 'top' || at(b) <= at(a)) continue;
    for (const t of cuts) {
      if (t <= at(a) || t >= at(b)) continue;
      const f = (t - at(a)) / (at(b) - at(a)), mix = (x, y) => x + (y - x) * f;
      out.push(paint({ ...a, c: a.c.map((v, j) => mix(v, b.c[j])), ru: mix(a.ru, b.ru), rv: mix(a.rv, b.rv) }));
    }
  }
  return out;
}

// Long raccoon fur along a path (a parka hood's trim, a mesh of its own:
// Outfit_Fur): fins of fine painted hair (core/fur-trim.js furMaterial, v 0
// the root, 1 the tips) fanned out round a soft roll. Solid tufts looked
// like studs or pebbles. at(t): the trim's middle for t 0..1 -> { p, out:
// outward, side: across it }; turns: repeats of the hair along it.
function furTrim(out, at, len, turns, w) {
  const N = 40, V = (a) => new THREE.Vector3(...a);
  const frame = (i) => { const a = at(i / N); return { p: V(a.p), o: V(a.out).normalize(), s: V(a.side).normalize() }; };
  const frames = Array.from({ length: N + 1 }, (_, i) => frame(i));
  const R = 0.055, quad = (A, B, C, D) => { for (const [x, y, z] of [[A, B, C], [A, C, D]]) out.tri([x[0], y[0], z[0]], [x[1], y[1], z[1]], [w, w, w], 'top', [x[2], y[2], z[2]]); };
  // a: radians round the trim from straight out; r: how far from its middle.
  // Both ends round off instead of stopping in a flat cut.
  const at2 = (i, a, r0, v, f) => { const { p, o, s } = frames[i], e = Math.min(1, Math.min(i, N - i) / 4), r = r0 * Math.sqrt(1 - (1 - e) ** 2 * 0.95), d = o.clone().multiplyScalar(Math.cos(a)).addScaledVector(s, Math.sin(a)); return [p.clone().addScaledVector(d, r), d, [(i / N) * turns + f * 0.37, v]]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { // the roll under the hair
    const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2, v = (q) => 0.38 + 0.12 * Math.cos(q);
    quad(at2(i, a, R, v(a), 0), at2(i + 1, a, R, v(a), 0), at2(i + 1, b, R, v(b), 0), at2(i, b, R, v(b), 0));
  }
  // Layers of hair combed from the roll's crest to both sides, each starting
  // under the one above, so their flat shows from every side.
  const LAYERS = [[1.5, 2.0, 2.4, 0.7], [0.95, 1.5, 1.95, 0.9], [0.45, 1.0, 1.45, 1], [-0.05, 0.5, 0.95, 1], [-0.4, 0.0, 0.35, 0.95]];
  LAYERS.forEach(([a, b, c, k], f) => { for (const sd of f === LAYERS.length - 1 ? [1] : [1, -1]) {
    const g = f + (sd > 0 ? 0 : 0.5), l = (i) => len * k * (1 + 0.14 * Math.sin((i % N) * (Math.PI * 2 / N) * 7 + g * 2.1));
    for (let i = 0; i < N; i++) {
      const mid = (n) => at2(n, sd * b, R + l(n) * 0.45, 0.6, g), tip = (n) => at2(n, sd * c, R + l(n), 1, g), root = (n) => at2(n, sd * a, R * 0.9, 0.2, g);
      quad(root(i), root(i + 1), mid(i + 1), mid(i));
      quad(mid(i), mid(i + 1), tip(i + 1), tip(i));
    }
  } });
}
// The front edge of a hood that is up, its right half from the top to under the
// chin (model-pack.js shapeHood leaves it open there; the left half mirrors it).
const HOOD_EDGE = [[0, 2.019, 0.558], [0.095, 1.997, 0.553], [0.18, 1.969, 0.53], [0.25, 1.862, 0.485], [0.285, 1.733, 0.469], [0.325, 1.64, 0.44], [0.335, 1.514, 0.425], [0.355, 1.4, 0.415], [0.385, 1.295, 0.41], [0.375, 1.225, 0.4], [0.31, 1.165, 0.4], [0.2, 1.12, 0.41]];

function fur(out, o) {
  const bulk = o.bulk || 0;
  if (o.hood) furTrim(out, (t) => { // the hood down: on the roll round the neck, open at the front
    const a = 0.27 + t * (Math.PI * 2 - 0.54), sx = Math.sin(a), cz = Math.cos(a), k = (1 - cz) / 2; // k: 0 at the front, 1 at the back
    return { p: [sx * (0.24 + bulk + 0.02 * k), 1.125 + 0.06 * k, 0.01 + cz * (0.205 + bulk + 0.03 * k)], out: [sx, 0.35, cz], side: [-sx * 0.3, 1, -cz * 0.3] };
  }, 0.085, 5, [['chest', 1]]);
  else furTrim(out, (t) => { // the hood up: round the face, parted under the chin
    const n = HOOD_EDGE.length - 1, u = Math.abs(t * 2 - 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, s = t < 0.5 ? -1 : 1;
    const p = HOOD_EDGE[i].map((v, k) => v + (HOOD_EDGE[i + 1][k] - v) * f), x = p[0] * s, y = p[1] - 1.56, l = Math.hypot(x, y) || 1;
    return { p: [x, p[1], p[2] - 0.01], out: [x / l, y / l, 0.8], side: [-x / l * 0.4, -y / l * 0.4, 1] };
  }, 0.09, 7, [['head', 1]]);
}

// ---- the garments ---------------------------------------------------------
// o: the outfit's shape options (see OUTFITS in data/characters/kaykit2.js).
// A onesie's tail and spikes: a mesh of their own (Outfit_Tail), so bags
// and scarves, sized from the Body mesh, don't count them.
function tails(out, o) {
  const bulk = o.bulk || 0;
  // A round pompom (a bear, a bunny) or a dinosaur's long tail on the
  // seat, and the dinosaur's spikes down its back.
  const back = (y) => -(y > 1.1 ? 0.2 : 0.215) - bulk + 0.01;
  if (o.tail === 'pom') {
    const r = (z, rr) => ({ c: [0, 0.5, z], u: [1, 0, 0], v: [0, 1, 0], ru: rr, rv: rr, role: 'top', w: [['hips', 1]] });
    sweep(out, [r(back(0.5) + 0.03, 0.05), r(back(0.5) - 0.02, 0.08), r(back(0.5) - 0.07, 0.085), r(back(0.5) - 0.12, 0.06), r(back(0.5) - 0.145, 0.02)], { power: 2 });
  } else if (o.tail === 'dino') {
    const r = (z, y, rr) => ({ c: [0, y, z], u: [1, 0, 0], v: [0, 1, 0], ru: rr, rv: rr * 0.9, role: 'top', w: [['hips', 1]] });
    sweep(out, [r(back(0.5) + 0.04, 0.5, 0.13), r(back(0.5) - 0.1, 0.46, 0.11), r(back(0.5) - 0.26, 0.38, 0.08), r(back(0.5) - 0.42, 0.27, 0.05), r(back(0.5) - 0.55, 0.17, 0.012)], { power: 2 });
  }
  if (o.spikes) for (const [y, k] of [[0.62, 0.8], [0.76, 1], [0.9, 1.05], [1.04, 1], [1.16, 0.75]]) {
    const r = (dz, ru, rv) => ({ c: [0, y, back(y) + dz], u: [1, 0, 0], v: [0, 1, 0], ru, rv, role: o.spikes, w: chain(TORSO, y) });
    sweep(out, [r(0.03, 0.016, 0.06 * k), r(-0.02, 0.014, 0.05 * k), r(-0.08 * k, 0.004, 0.008)], { power: 2 });
  }
}

// The trousers' seat, from the crotch up to the waistband: part of the
// trousers (each Outfit_Legs mesh), not of the top, so a pair of trousers is
// whole on its own (🪞 Style shoots each piece alone: game/style-preview.js).
// It ends just under the top's hem, which is a little wider.
const SEAT_N = new THREE.Vector3(0, -0.7, 0.7).normalize();
function hips(out, o) {
  const ring = (y, rx, rz) => ({ c: [0, y, 0.01], u: [1, 0, 0], v: [0, 0, 1], ru: rx, rv: rz, role: 'bottom', w: chain(TORSO, y) });
  const top = Math.max(o.hem ?? 0.6, 0.52);
  // A straight core between the two thighs, no wider than the legs (each
  // 0.125 round at x ±0.171, running up to here: leg()), so the trousers
  // read as two legs up to the waist: no flat edge over the thighs like a
  // skirt, no V at the crotch like briefs (Yozi 2026-12-10). It widens to
  // the waistband only under the top's hem.
  // Shaded as the inside of the nearer thigh (normals from that leg's
  // middle), so it is the same colour as the legs beside it, not a lighter
  // flat panel.
  const thigh = { tri: (ps, ns, ws, role) => out.tri(ps, ps.map(() => SEAT_N), ws, role) };
  sweep(thigh, [ring(0.4, 0.08, 0.07), ring(0.44, 0.1, 0.09), ring(top, 0.1, 0.09)], { capEnd: false, power: 2.5 });
  sweep(out, [ring(top, 0.1, 0.09), ring(top + 0.03, 0.286, 0.216)], { capStart: false, power: 2.5 });
}
function torso(out, o) {
  const rings = [];
  const add = (y, rx, rz, role, z = 0.01) => rings.push({ c: [0, y, z], u: [1, 0, 0], v: [0, 0, 1], ru: rx, rv: rz, role: o.wrap && y > o.wrap ? 'skin' : role, w: chain(TORSO, y) }); // (wrap: a towel, bare above it)
  const bulk = o.bulk || 0;
  // The top: a little wider at the hem so it reads as a shirt over trousers.
  const hemY = o.hem;
  if (o.coat) { // a long coat: from the knees up, legs walk underneath
    rings.length = 0;
    if (o.fur) { // a shearling coat: a band of fleece round the hem
      add(o.coat, 0.318 + bulk, 0.278 + bulk, o.fur, 0.0);
      add(o.coat + 0.045, 0.316 + bulk, 0.276 + bulk, o.fur, 0.0);
    }
    add(o.coat + (o.fur ? 0.046 : 0), 0.31 + bulk, 0.27 + bulk, 'top', 0.0);
    for (let y = o.coat + 0.09; y < 0.62; y += 0.09) add(y, 0.3 + bulk - (y - o.coat) * 0.05, 0.25 + bulk, 'top', 0.0);
  } else if (o.puffHem) { // a puffer drawn in at the hem: a narrow knitted band, the padding blousing over it
    add(hemY, 0.268 + bulk, 0.196 + bulk, o.puffHem);
    add(hemY + 0.028, 0.28 + bulk, 0.208 + bulk, 'stitch');
    add(hemY + 0.036, 0.28 + bulk, 0.208 + bulk, o.puffHem);
    add(hemY + 0.064, 0.27 + bulk, 0.198 + bulk, 'top');
    add(hemY + 0.082, 0.306 + bulk, 0.236 + bulk, 'top');
  } else if (o.rib) { // a ribbed band round the hem (knits, sweatshirts, hoodies)
    add(hemY, 0.296 + bulk, 0.224 + bulk, o.rib);
    add(hemY + 0.045, 0.3 + bulk, 0.228 + bulk, 'top');
  } else {
    add(hemY, 0.3 + bulk, 0.228 + bulk, 'top');
  }
  const bodyTop = [[0.66, 0.29, 0.22], [0.78, 0.285, 0.215], [0.9, 0.295, 0.222], [1.0, 0.3, 0.225], [1.08, 0.292, 0.218]];
  // (yoke: the chest and shoulders from 0.9 up in a second colour, a shell jacket)
  const up = o.yoke || 'top';
  for (const [y, rx, rz] of bodyTop) if (y > (o.coat ? 0.6 : hemY)) add(y, rx + bulk, rz + bulk, y >= 0.9 ? up : 'top');
  add(1.15, 0.25 + bulk * 0.8, 0.195 + bulk * 0.8, up);
  add(1.21, 0.17 + bulk * 0.5, 0.14 + bulk * 0.5, up);
  add(1.25, 0.12, 0.1, o.neck || 'top');
  sweep(out, o.quilt ? quilted(rings, 'y') : o.boa ? boa(rings, 'y') : o.stripes ? striped(rings, o.stripes, 'y', o.hem, 1.12) : rings, { power: 2.5 });
  // Neckline rim (crew neck) or collar.
  if (o.turtle) { // a turtleneck: a thick folded collar up under the chin
    sweep(out, [
      { c: [0, 1.14, 0.0], u: [1, 0, 0], v: [0, 0, 1], ru: 0.235, rv: 0.2, role: o.turtle, w: [['chest', 1]] },
      { c: [0, 1.2, 0.0], u: [1, 0, 0], v: [0, 0, 1], ru: 0.215, rv: 0.185, role: o.turtle, w: [['chest', 1]] },
      { c: [0, 1.27, -0.005], u: [1, 0, 0], v: [0, 0, 1], ru: 0.19, rv: 0.165, role: o.turtle, w: [['chest', 0.7], ['head', 0.3]] },
      { c: [0, 1.31, -0.01], u: [1, 0, 0], v: [0, 0, 1], ru: 0.15, rv: 0.13, role: o.turtle, w: [['chest', 0.6], ['head', 0.4]] },
    ], { power: 2.2 });
  } else if (o.fur) { // a shearling jacket: a thick fleece collar standing up high round the neck, open at the front (Yozi 2026-12-18)
    const ring = (y, rx, rz, z, w) => ({ c: [0, y, z], u: [1, 0, 0], v: [0, 0, 1], ru: rx, rv: rz, role: o.fur, w });
    sweep(out, [
      ring(1.1, 0.25 + bulk, 0.215 + bulk, 0.0, [['chest', 1]]),
      ring(1.17, 0.245 + bulk, 0.21 + bulk, -0.005, [['chest', 1]]),
      ring(1.26, 0.225 + bulk * 0.6, 0.21 + bulk * 0.6, 0.0, [['chest', 0.8], ['head', 0.2]]),
      ring(1.33, 0.205 + bulk * 0.4, 0.19 + bulk * 0.4, -0.004, [['chest', 0.6], ['head', 0.4]]),
      ring(1.36, 0.16, 0.145, -0.01, [['chest', 0.6], ['head', 0.4]]),
    ], { power: 2.2, open: 0.42 }); // parted at the front, like the jacket under it
  } else if (o.collar) {
    sweep(out, [
      { c: [0, 1.17, 0.0], u: [1, 0, 0], v: [0, 0, 1], ru: 0.2, rv: 0.17, role: o.collar, w: [['chest', 1]] },
      { c: [0, 1.26, -0.01], u: [1, 0, 0], v: [0, 0, 1], ru: 0.16, rv: 0.14, role: o.collar, w: [['chest', 1]] },
    ], { power: 2.2 });
  }
  const front = (z) => 0.24 + bulk + z;
  // The chest's front (z) at a height, from the rings above, and how far it
  // has fallen back since `from`: plates laid on the chest follow it.
  const FRONT = [[0.6, 0.228 + bulk], [1.0, 0.225 + bulk], [1.08, 0.218 + bulk], [1.15, 0.195 + bulk * 0.8], [1.21, 0.14 + bulk * 0.5], [1.25, 0.1]];
  const chestZ = (y) => {
    if (y <= FRONT[0][0]) return FRONT[0][1];
    for (let i = 1; i < FRONT.length; i++) if (y <= FRONT[i][0]) { const [y0, z0] = FRONT[i - 1], [y1, z1] = FRONT[i]; return z0 + (z1 - z0) * (y - y0) / (y1 - y0); }
    return FRONT[FRONT.length - 1][1];
  };
  const hug = (from) => (y) => (y > from ? chestZ(y) - chestZ(from) : 0);
  if (o.placket) box(out, [0, 0.86, front(0.0)], [0.05, 0.42, 0.02], o.placket, [['spine', 0.5], ['chest', 0.5]]);
  const chestW = [['spine', 0.4], ['chest', 0.6]];
  if (o.panel) { // an open front: the shirt under it shows in a V at the neck
    // (o.closed: buttoned up, the shirt shows only in the V at the top)
    const bottom = o.closed ? 0.9 : o.coat ? 0.6 : o.hem + 0.01, vy = o.closed ? 0.92 : o.lapel ? 0.88 : 0.98;
    plate(out, [[-0.05, bottom], [0.05, bottom], [0.05, vy], [0.11, 1.16], [-0.11, 1.16], [-0.05, vy]], { z: front(o.rider ? 0.002 : -0.012), depth: 0.02, role: o.panel, w: chestW, bend: hug(0.95) }); // (a rider's is zipped up close over the chest)
  }
  if (o.ties) { // a work apron's strings, tied in a bow behind with two long ends
    const z = -front(0.085), w = chain(TORSO, 0.8);
    for (const sx of [-1, 1]) {
      const loop = [[0, 0.8], [0.06, 0.865], [0.14, 0.87], [0.155, 0.8], [0.14, 0.735], [0.06, 0.74]], end = [[0.005, 0.79], [0.05, 0.79], [0.1, 0.44], [0.045, 0.43]];
      plate(out, sx > 0 ? loop : mirror(loop), { z, depth: 0.03, role: o.ties, w });
      plate(out, sx > 0 ? end : mirror(end), { z: z - 0.045, depth: 0.014, role: o.ties, w, lean: 0.16, pivot: 0.8 });
    }
    box(out, [0, 0.8, z - 0.015], [0.06, 0.07, 0.05], o.ties, w);
  }
  if (o.tie) { // a necktie down the shirt's V (a suit)
    plate(out, [[-0.022, 1.12], [0.022, 1.12], [0.016, 1.08], [0.032, 0.9], [0, 0.86], [-0.032, 0.9], [-0.016, 1.08]], { z: front(0.002), depth: 0.012, role: o.tie, w: chestW, bend: hug(0.95) });
  }
  if (o.lapel) for (const sx of [-1, 1]) { // a tailored jacket's notched lapels
    // (a rider jacket's: wide, pointed, lying out to the shoulders)
    const pts = o.rider ? [[0.07, 0.95], [0.215, 1.03], [0.19, 1.1], [0.225, 1.13], [0.16, 1.2], [0.1, 1.18]] : [[0.045, 0.88], [0.18, 1.04], [0.155, 1.09], [0.195, 1.11], [0.15, 1.19], [0.1, 1.17]];
    plate(out, sx > 0 ? pts : mirror(pts), { z: front(o.rider ? 0.008 : 0.0), depth: 0.014, role: o.lapel, w: chestW, bend: hug(0.95) });
  }
  if (o.fur) for (const sx of [-1, 1]) { // its wide fleece lapels, and the fleece facing down each side of the open front
    const pts = [[0.04, 0.84], [0.2, 1.0], [0.21, 1.08], [0.15, 1.14], [0.08, 1.12]];
    plate(out, sx > 0 ? pts : mirror(pts), { z: front(0.0), depth: 0.034, role: o.fur, w: chestW, bend: hug(0.95) });
    const lo = o.coat ? o.coat + 0.02 : o.hem + 0.01;
    const edge = [[0.045, lo], [0.1, lo], [0.1, 0.86], [0.045, 0.86]];
    plate(out, sx > 0 ? edge : mirror(edge), { z: front(-0.004), depth: 0.024, role: o.fur, w: o.coat ? [['spine', 1]] : chestW });
    // A long coat's slanted hand pocket each side, its opening edged in fleece.
    if (o.coat) {
      const welt = [[0.12, 0.4], [0.165, 0.4], [0.225, 0.53], [0.18, 0.53]];
      plate(out, sx > 0 ? welt : mirror(welt), { z: 0.25 + bulk, depth: 0.022, role: o.fur, w: [['hips', 1]] });
    }
  }
  // A tie belt's two ends hanging down the front (a shearling or a wrap
  // coat; the belt itself: o.belt).
  if (o.belt && o.ties) for (const [bx, len] of [[0.135, 0.16], [0.165, 0.12]]) {
    box(out, [bx, 0.6 - len / 2, (o.coat ? 0.27 : 0.24) + bulk + 0.02], [0.032, len, 0.014], o.belt, [['hips', 1]]);
  }
  if (o.shawl) for (const sx of [-1, 1]) { // a wrap coat's wide shawl collar, rolling from the neck down to the belt
    const pts = [[0.035, 0.66], [0.11, 0.7], [0.2, 0.98], [0.215, 1.1], [0.15, 1.18], [0.08, 1.16]];
    plate(out, sx > 0 ? pts : mirror(pts), { z: front(0.0), depth: 0.022, role: o.shawl, w: chestW, bend: hug(0.95) });
  }
  if (o.hood) { // a hood lying down on the back (a hoodie's, a duffle coat's), its rim in o.hood
    const w = [['chest', 1]], back = -(0.215 + bulk);
    // The cloth heaped behind the neck, hanging to a soft point.
    const ring = (y, rx, rz, dz, role) => ({ c: [0, y, back + dz], u: [1, 0, 0], v: [0, 0, 1], ru: rx, rv: rz, role, w });
    // (Its underside is the darker rim, so its edge shows against the same cloth.)
    sweep(out, [ring(0.85, 0.05, 0.02, -0.01, o.hood), ring(0.885, 0.14, 0.06, -0.035, o.hood), ring(0.9, 0.165, 0.075, -0.045, 'top'), ring(0.98, 0.225, 0.105, -0.06, 'top'), ring(1.08, 0.26, 0.12, -0.055, 'top'), ring(1.17, 0.26, 0.11, -0.03, 'top'), ring(1.2, 0.25, 0.1, -0.015, o.hood), ring(1.24, 0.2, 0.075, 0.01, o.hood)], { power: 2.2 });
    // Its opening, a thick roll round the neck from collarbone to collarbone.
    const roll = [];
    for (let i = 0; i <= 14; i++) {
      const a = 0.35 + (i / 14) * (Math.PI * 2 - 0.7), k = (1 - Math.cos(a)) / 2; // k: 0 at the front, 1 at the back
      const sx = Math.sin(a), cz = Math.cos(a), t = 0.03 + 0.02 * k;
      roll.push({ c: [sx * (0.21 + bulk), 1.12 + 0.06 * k, 0.01 + cz * (0.175 + bulk)], u: [sx, 0, cz], v: [0, 1, 0], ru: t, rv: t * 1.15, role: 'top', w });
    }
    sweep(out, roll, { power: 2 });
  }
  if (o.throat && !o.scarf) { // a raised hood parted at the front (core/model-pack.js shapeHood): bare skin in the V
    plate(out, [[-0.17, 1.24], [0.17, 1.24], [0.05, 1.09], [-0.05, 1.09]], { z: front(0.0), depth: 0.012, role: 'skin', w: [['chest', 1]], bend: (y) => (1.09 - y) * 0.35 });
  }
  if (o.toggles) for (let i = 0; i < 4; i++) { // a duffle coat's toggles: a wooden peg on a rope loop each, in rows down the front
    const y = 1.0 - i * 0.12;
    const w = y > 0.7 ? chestW : [['spine', 1]];
    box(out, [0.0, y, front(0.014)], [0.075, 0.022, 0.018], o.toggles, w);
    box(out, [0.06, y, front(0.006)], [0.06, 0.01, 0.01], 'stitch', w);
    box(out, [-0.06, y, front(0.006)], [0.06, 0.01, 0.01], 'stitch', w);
  }
  if (o.rider) { // a leather rider jacket (라이더 자켓, Hongdae): its metal (o.rider) bits
    const metal = o.rider, w = chestW;
    // A zip line (a thin strip) from point to point, lying on the chest.
    const zipLine = (a, b, wd, role, ww) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = (-dy / l) * wd / 2, ny = (dx / l) * wd / 2;
      plate(out, [[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], { z: front(0.004), depth: 0.016, role, w: ww, bend: hug(0.95) });
    };
    // The asymmetric front zip: straight up from the belt, then across
    // to the left collarbone under the lapel.
    zipLine([0.06, o.hem + 0.01], [0.06, 0.84], 0.016, metal, [['spine', 0.6], ['chest', 0.4]]);
    zipLine([0.06, 0.84], [0.165, 1.02], 0.016, metal, w);
    // A slanted zip pocket on the right of the chest, two lower down.
    zipLine([-0.09, 0.93], [-0.2, 1.0], 0.012, metal, w);
    for (const sx of [-1, 1]) zipLine([sx * 0.12, 0.68], [sx * 0.21, 0.78], 0.012, metal, [['spine', 1]]);
    // Snap studs on the lapels' points and a shoulder strap (epaulette) each side.
    for (const sx of [-1, 1]) {
      box(out, [sx * 0.19, 1.04, front(0.018)], [0.024, 0.024, 0.014], metal, w);
      box(out, [sx * 0.25, 1.218, 0.0], [0.13, 0.014, 0.06], 'accent3', [['chest', 0.5], ['upperarm' + (sx > 0 ? 'l' : 'r'), 0.5]]);
      box(out, [sx * 0.2, 1.228, 0.0], [0.022, 0.01, 0.022], metal, [['chest', 1]]);
    }
  }
  if (o.buttons) { // buttons down the front (a coat, a cardigan, a suit)
    // double: two rows (a double-breasted trench coat)
    const n = o.buttons.n ?? 2, x = o.buttons.x ?? 0.075;
    for (let i = 0; i < n; i++) {
      const y = (o.buttons.top ?? 0.84) - i * (o.buttons.gap ?? 0.09);
      if (y > (o.coat ? 0.3 : o.hem + 0.03)) for (const bx of o.buttons.double ? [x, -x] : [x]) box(out, [bx, y, front(0.012)], [o.buttons.size ?? 0.032, o.buttons.size ?? 0.032, 0.014], o.buttons.role, y > 0.7 ? chestW : [['spine', 1]]);
    }
  }
  if (o.flaps) for (const sx of [-1, 1]) { // a denim jacket's chest pockets with buttoned flaps
    plate(out, [[sx * 0.07, 1.0], [sx * 0.17, 1.0], [sx * 0.17, 0.96], [sx * 0.12, 0.94], [sx * 0.07, 0.96]].map(([x, y]) => [x, y]), { z: front(-0.004), depth: 0.016, role: o.flaps, w: [['chest', 1]], bend: hug(0.98) });
    box(out, [sx * 0.12, 0.955, front(0.012)], [0.018, 0.018, 0.012], 'stitch', [['chest', 1]]);
  }
  if (o.points) for (const sx of [-1, 1]) { // a shirt collar's two points
    const pts = [[0.012, 1.17], [0.15, 1.17], [0.05, 1.05]];
    plate(out, sx > 0 ? pts : mirror(pts), { z: front(-0.004), depth: 0.014, role: o.points, w: [['chest', 1]], bend: hug(1.05) });
  }
  if (o.strings) for (const sx of [-1, 1]) { // a hoodie's drawstrings
    const x = sx * (o.throat ? 0.085 : 0.055); // (out of the two edges of a raised hood)
    box(out, [x, 1.07, front(0.006)], [0.016, 0.16, 0.014], o.strings, [['chest', 1]]);
    box(out, [x, 0.985, front(0.01)], [0.026, 0.026, 0.02], o.strings, [['chest', 1]]);
  }
  // A onesie's tummy patch, a lighter oval on the front.
  if (o.belly) {
    const pts = [];
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; pts.push([Math.cos(a) * 0.14, 0.82 + Math.sin(a) * 0.17]); }
    plate(out, pts, { z: front(-0.02), depth: 0.016, role: o.belly, w: [['spine', 0.6], ['chest', 0.4]], bend: hug(0.8) });
  }
  // A belt round the waist (a dress: the skirt is tucked under it).
  if (o.belt) sweep(out, [
    { c: [0, 0.6, 0.01], u: [1, 0, 0], v: [0, 0, 1], ru: 0.306 + bulk, rv: 0.234 + bulk, role: o.belt, w: chain(TORSO, 0.6) },
    { c: [0, 0.66, 0.01], u: [1, 0, 0], v: [0, 0, 1], ru: 0.306 + bulk, rv: 0.234 + bulk, role: o.belt, w: chain(TORSO, 0.66) },
  ], { power: 2.5 });
  // A knit scarf (a snowman onesie): a thick roll round the neck over the
  // collar, one end hanging down the chest with a fringe of a darker stripe.
  if (o.scarf) {
    const ring = (y, rx, rz, z = 0) => ({ c: [0, y, z], u: [1, 0, 0], v: [0, 0, 1], ru: rx, rv: rz, role: o.scarf, w: [['chest', 1]] });
    sweep(out, [ring(1.08, 0.24, 0.2, 0.01), ring(1.11, 0.29, 0.255, 0.01), ring(1.2, 0.285, 0.25, 0.0), ring(1.24, 0.23, 0.2, -0.005)], { power: 2.2 });
    plate(out, [[0.05, 1.1], [0.17, 1.1], [0.18, 0.82], [0.07, 0.82]], { z: front(0.03), depth: 0.035, role: o.scarf, w: chestW, bend: hug(1.0) });
    plate(out, [[0.07, 0.87], [0.18, 0.87], [0.18, 0.83], [0.07, 0.83]], { z: front(0.05), depth: 0.02, role: 'accent2', w: chestW, bend: hug(1.0) });
  }
  if (o.belt && o.buckle) box(out, [0, 0.63, front(0.014)], [0.08, 0.075, 0.016], o.buckle, chain(TORSO, 0.63)); // a square buckle on the front
  if (o.pocket) plate(out, [[-0.15, 0.64], [0.15, 0.64], [0.15, 0.7], [0.1, 0.79], [-0.1, 0.79], [-0.15, 0.7]], { z: front(-0.012), depth: 0.024, role: o.pocket, w: [['spine', 1]] });
  if (o.patch) { // a boa fleece's chest pocket: a smooth nylon patch with a flap, on the left
    plate(out, [[0.07, 0.9], [0.2, 0.9], [0.2, 1.03], [0.07, 1.03]], { z: front(0.004), depth: 0.018, role: o.patch, w: chestW, bend: hug(0.95) });
    plate(out, [[0.065, 1.0], [0.205, 1.0], [0.205, 1.045], [0.065, 1.045]], { z: front(0.016), depth: 0.014, role: o.patch, w: chestW, bend: hug(0.95) });
  }
  if (o.slant) for (const sx of [-1, 1]) { // slanted hand pockets with a welt (a quilted jacket, a shell)
    const pts = [[0.115, 0.62], [0.145, 0.62], [0.215, 0.76], [0.185, 0.76]];
    plate(out, sx > 0 ? pts : mirror(pts), { z: front(-0.004), depth: 0.018, role: o.slant, w: [['spine', 1]] });
  }
  if (o.chestZip) box(out, [0.13, 0.98, front(0.0)], [0.022, 0.12, 0.02], o.chestZip, [['chest', 1]]);
  if (o.zipper) { // a chunky two-way zip: its tape, two rows of teeth, a slider with a long pull
    const w = chestW, lo = o.hem + 0.005, hi = 1.14, strip = (hw, z, role, a = lo, b = hi) => {
      for (let y = a; y < b - 1e-6; y += 0.06) { const t = Math.min(y + 0.06, b); plate(out, [[-hw, y], [hw, y], [hw, t], [-hw, t]], { z: front(z), depth: 0.012, role, w, bend: hug(0.95) }); }
    };
    strip(0.034, 0.0, o.zipper.tape); strip(0.013, 0.006, 'stitch');
    for (let y = lo + 0.01, i = 0; y < hi - 0.01; y += 0.024, i++) { const z = front(0.018) + hug(0.95)(y); box(out, [i % 2 ? 0.007 : -0.007, y, z], [0.018, 0.012, 0.01], o.zipper.metal, w); }
    const y = 1.0, z = front(0.026) + hug(0.95)(y);
    box(out, [0, y, z], [0.036, 0.042, 0.018], o.zipper.metal, w);
    box(out, [0, y - 0.05, z + 0.006], [0.02, 0.075, 0.01], o.zipper.pull, w);
  }
  if (o.badge) box(out, [0.1, 0.98, front(-0.012)], [0.09, 0.09, 0.02], o.badge, [['chest', 1]]); // a chest logo or number
  if (o.zip) box(out, [0, 0.82, front(0.012)], [0.018, 0.56, 0.02], o.zip, [['spine', 0.5], ['chest', 0.5]]);
  // A fishing vest's pockets: two on the chest, two bigger ones below, each
  // side of the zip.
  if (o.pockets) for (const sx of [-1, 1]) {
    box(out, [sx * 0.12, 0.97, front(0.008)], [0.1, 0.09, 0.025], o.pockets, [['chest', 1]]);
    box(out, [sx * 0.13, 0.75, front(0.006)], [0.13, 0.12, 0.03], o.pockets, [['spine', 1]]);
  }
  // Hanbok: the goreum, a ribbon tied on the right of the chest with two
  // long ends hanging down (one longer than the other).
  if (o.goreum) {
    const z = front(0.03), w = [['spine', 0.4], ['chest', 0.6]];
    box(out, [-0.07, 1.0, z], [0.07, 0.05, 0.03], o.goreum, w);
    box(out, [-0.09, 0.86, z], [0.045, 0.26, 0.015], o.goreum, w);
    box(out, [-0.04, 0.89, z + 0.004], [0.04, 0.2, 0.015], o.goreum, w);
  }
}

function arm(out, o, side) {
  const s = side > 0 ? 'l' : 'r';
  const rings = [];
  const bulk = o.vest ? 0 : (o.bulk || 0) * 0.7; // (a vest: the T-shirt's own sleeves)
  const add = (x, r, role) => rings.push({ c: [x * side, 1.107, 0], u: [0, 1, 0], v: [0, 0, 1], ru: r, rv: r, role, w: chain(ARM(s), x) });
  const sleeve = o.sleeve ?? 0.42; // where the sleeve ends (x)
  const arms = o.arms || 'top'; // sleeves in their own colour (a varsity jacket)
  if (sleeve > 0.2) {
    // A thick sleeve starts thin inside the body: its flat end showed as a
    // straight line across the shoulder (the boa fleece, Yozi 2026-12-19).
    if (bulk >= 0.02) add(0.1, 0.08, arms);
    add(0.16, 0.115 + bulk, arms);
    for (let x = 0.26; x < sleeve; x += 0.08) add(x, 0.105 + bulk + (o.puff || 0), arms); // (puff: gathered, full sleeves)
    add(sleeve, 0.1 + bulk, o.cuff || arms);
    if (o.puffHem) { add(sleeve - 0.012, 0.074 + bulk * 0.5, o.puffHem); add(sleeve + 0.035, 0.076, o.puffHem); add(sleeve + 0.035, 0.05, 'skin'); } // a knitted cuff inside the padded sleeve
    else if (o.cuff) add(sleeve + 0.03, 0.095 + bulk, arms);
    else add(sleeve, 0.068, 'skin');
  } else add(0.18, 0.08, 'skin'); // sleeveless: a bare shoulder from inside the top
  if (sleeve < 0.8) {
    add(Math.max(sleeve, 0.3) + 0.06, 0.074, 'skin');
    add(0.7, 0.07, 'skin');
    add(0.82, 0.068, 'skin');
  }
  sweep(out, o.quilt && !o.vest ? quilted(rings, 'x') : o.boa && !o.vest ? boa(rings, 'x') : o.stripes && arms === 'top' ? striped(rings, o.stripes, 'x', 0.16, sleeve) : rings, { capStart: true, capEnd: sleeve < 0.8, power: 2 });
  // A rounded fist and a thumb.
  const hw = [['hand' + s, 1]];
  const fist = (x, ry, rz) => ({ c: [x * side, 1.1, 0.005], u: [0, 1, 0], v: [0, 0, 1], ru: ry, rv: rz, role: 'skin', w: x < 0.8 ? [['wrist' + s, 1]] : hw });
  sweep(out, [fist(0.79, 0.062, 0.07), fist(0.84, 0.08, 0.088), fist(0.92, 0.082, 0.09), fist(0.98, 0.06, 0.07), fist(1.0, 0.03, 0.035)], { power: 2.6 });
  const thumb = (x, r) => ({ c: [x * side, 1.13, 0.085], u: [0, 1, 0], v: [0, 0, 1], ru: r, rv: r, role: 'skin', w: hw });
  sweep(out, [thumb(0.82, 0.02), thumb(0.85, 0.032), thumb(0.9, 0.03), thumb(0.93, 0.015)], { power: 2 });
}

// Trouser cuts (data/appearance.js PANTS_CUT picks one per trouser colour):
// jeans with a rolled hem, slim slacks, wide trousers over the shoes, and
// cargo trousers with a pocket on each thigh.
export const LEG_CUTS = ['jeans', 'slacks', 'wide', 'cargo'];
function leg(out, o, side, cut = 'jeans') {
  const s = side > 0 ? 'l' : 'r';
  const x = 0.171 * side;
  const rings = [];
  const add = (y, r, role) => rings.push({ c: [x, y, 0.005], u: [1, 0, 0], v: [0, 0, 1], ru: r, rv: r * 1.02, role, w: chain(LEG(s), -y) });
  const shorts = o.shorts; // where the shorts end (y), else trousers to the shoe
  add(Math.max(o.hem ?? 0.6, 0.52) + 0.02, 0.127, 'bottom'); // up under the top's hem: hips()
  add(0.56, 0.125, 'bottom');
  add(0.46, 0.122, 'bottom');
  if (shorts) {
    add(shorts, 0.12, 'bottom');
    add(shorts, 0.075, 'skin');
    add(0.2, 0.07, 'skin');
    add(0.12, 0.072, o.socks || 'skin');
  } else if (cut === 'wide') { // widening down to a hem that covers the shoe's top
    add(0.34, 0.128, 'bottom');
    add(0.22, 0.136, 'bottom');
    if (o.legCuff) { // a band of piping round the hem (pajamas)
      add(0.12, 0.141, 'bottom');
      add(0.12, 0.142, o.legCuff);
      add(0.075, 0.146, o.legCuff);
    } else {
      add(0.1, 0.143, 'bottom');
      add(0.075, 0.145, 'bottom');
    }
  } else if (cut === 'slacks') { // slim, tapered to the ankle
    add(0.34, 0.11, 'bottom');
    add(0.22, 0.1, 'bottom');
    add(0.13, 0.094, 'bottom');
  } else {
    add(0.34, 0.112, 'bottom');
    add(0.22, 0.104, 'bottom');
    if (cut === 'jeans') { // a rolled-up hem
      add(0.165, 0.101, 'bottom');
      add(0.165, 0.112, 'bottom');
      add(0.12, 0.113, 'bottom');
    } else add(0.12, 0.1, 'bottom');
  }
  sweep(out, rings, { power: 2 });
  if (cut === 'cargo' && !shorts) { // a pocket with a flap on the outer thigh
    const w = [['upperleg' + s, 0.6], ['lowerleg' + s, 0.4]];
    box(out, [x + side * 0.118, 0.33, 0.01], [0.03, 0.12, 0.12], 'bottom', w);
    box(out, [x + side * 0.124, 0.39, 0.01], [0.03, 0.03, 0.13], 'bottom', w);
  }
}

// Shoes: sneakers (laces, tongue, heel tab, a light rubber sole), leather
// loafers (lower and sleeker, a strap across, a dark sole), or sheepskin
// boots (어그 부츠: a round, soft toe, a wide shaft up the calf with a rim
// of fleece turned over at the top, the trousers tucked in).
export const SHOE_KINDS = ['sneaker', 'loafer', 'boot'];
function shoes(out, o, side, kind = 'sneaker') {
  const s = side > 0 ? 'l' : 'r';
  const x = 0.171 * side;
  const fw = (z) => (z > 0.06 ? [['toes' + s, 1]] : [['foot' + s, 1]]);
  if (o.barefoot) { // swimwear: a bare foot instead of a shoe
    const foot = [];
    const fAdd = (z, h, wd) => foot.push({ c: [x, h / 2, z], u: [1, 0, 0], v: [0, 1, 0], ru: wd, rv: h / 2, role: 'skin', w: fw(z) });
    fAdd(-0.08, 0.1, 0.07); fAdd(-0.04, 0.13, 0.08); fAdd(0.04, 0.1, 0.085); fAdd(0.12, 0.07, 0.08); fAdd(0.17, 0.05, 0.065);
    sweep(out, foot, { power: 2.4 });
    return;
  }
  if (o.hoof) { // a reindeer onesie: a round dark hoof split down the front
    const h = [];
    const hAdd = (z, ht, wd) => h.push({ c: [x, ht / 2, z], u: [1, 0, 0], v: [0, 1, 0], ru: wd, rv: ht / 2, role: 'shoes', w: fw(z) });
    hAdd(-0.1, 0.13, 0.085); hAdd(-0.06, 0.16, 0.1); hAdd(0.04, 0.15, 0.105); hAdd(0.12, 0.13, 0.1); hAdd(0.17, 0.1, 0.085); hAdd(0.19, 0.06, 0.06);
    sweep(out, h, { power: 2.6 });
    box(out, [x, 0.065, 0.165], [0.014, 0.13, 0.06], 'sole', fw(0.165)); // the cleft between the two toes
    return;
  }
  const shoe = [];
  const sAdd = (z, h, wd, role, y0 = 0) => shoe.push({ c: [x, y0 + h / 2, z], u: [1, 0, 0], v: [0, 1, 0], ru: wd, rv: h / 2, role, w: fw(z) });
  const sole = [];
  const lAdd = (z, wd, y, h, role) => sole.push({ c: [x, y, z], u: [1, 0, 0], v: [0, 1, 0], ru: wd, rv: h, role, w: fw(z) });
  if (kind === 'boot') {
    // The foot: rounder and taller than a sneaker, all suede.
    sAdd(-0.11, 0.16, 0.098, 'shoes', 0.018);
    sAdd(-0.07, 0.19, 0.112, 'shoes', 0.018);
    sAdd(0.02, 0.19, 0.114, 'shoes', 0.018);
    sAdd(0.11, 0.135, 0.108, 'shoes', 0.018);
    sAdd(0.17, 0.09, 0.096, 'shoes', 0.018);
    sAdd(0.205, 0.055, 0.075, 'shoes', 0.018);
    sweep(out, shoe, { power: 2.6 });
    lAdd(-0.122, 0.09, 0.012, 0.014, 'sole'); lAdd(-0.08, 0.116, 0.012, 0.014, 'sole'); lAdd(0.1, 0.118, 0.012, 0.014, 'sole'); lAdd(0.19, 0.094, 0.012, 0.014, 'sole'); lAdd(0.222, 0.056, 0.012, 0.014, 'sole');
    sweep(out, sole, { power: 3 });
    // The shaft round the calf, a little wider at the top, then the fleece rim.
    const shaft = [];
    const cAdd = (y, r, role, z = -0.01) => shaft.push({ c: [x, y, z], u: [1, 0, 0], v: [0, 0, 1], ru: r, rv: r * 1.04, role, w: y > 0.15 ? chain(LEG(s), -y) : fw(0) });
    cAdd(0.1, 0.114, 'shoes'); cAdd(0.18, 0.122, 'shoes'); cAdd(0.27, 0.127, 'shoes'); cAdd(0.315, 0.13, 'shoes');
    // (under a long coat the rim stays slimmer, inside the coat's hem)
    const rim = o.coat ? 0.92 : 1;
    cAdd(0.312, 0.136 * rim, 'sole'); cAdd(0.335, 0.142 * rim, 'sole'); cAdd(0.36, 0.14 * rim, 'sole'); cAdd(0.372, 0.12 * rim, 'sole');
    sweep(out, shaft, { power: 2.2 });
    // The raised seam down the back of the heel.
    box(out, [x, 0.2, -0.136], [0.022, 0.2, 0.012], 'shoes', chain(LEG(s), -0.2));
    return;
  }
  if (kind === 'loafer') {
    sAdd(-0.1, 0.1, 0.08, 'shoes', 0.012);
    sAdd(-0.07, 0.12, 0.092, 'shoes', 0.012);
    sAdd(0.02, 0.11, 0.096, 'shoes', 0.012);
    sAdd(0.12, 0.075, 0.09, 'shoes', 0.012);
    sAdd(0.19, 0.05, 0.075, 'shoes', 0.012);
    sAdd(0.225, 0.03, 0.05, 'shoes', 0.012);
    sweep(out, shoe, { power: 3 });
    lAdd(-0.112, 0.078, 0.012, 0.014, 'stitch'); lAdd(-0.08, 0.098, 0.012, 0.014, 'stitch'); lAdd(0.1, 0.1, 0.012, 0.014, 'stitch'); lAdd(0.2, 0.078, 0.012, 0.014, 'stitch'); lAdd(0.235, 0.045, 0.012, 0.014, 'stitch');
    sweep(out, sole, { power: 3 });
    box(out, [x, 0.098, 0.1], [0.1, 0.018, 0.03], 'stitch', fw(0.1)); // the strap across the instep
    return;
  }
  sAdd(-0.1, 0.12, 0.085, 'shoes', 0.02);
  sAdd(-0.07, 0.15, 0.1, 'shoes', 0.02);
  sAdd(0.02, 0.14, 0.105, 'shoes', 0.02);
  sAdd(0.11, 0.1, 0.1, 'shoes', 0.02);
  sAdd(0.17, 0.075, 0.09, 'shoes', 0.02);
  sAdd(0.19, 0.06, 0.08, 'sole', 0.02); // a rubber toe cap
  sAdd(0.2, 0.05, 0.07, 'sole', 0.02);
  sweep(out, shoe, { power: 3 });
  // A thick light midsole over a thin dark tread.
  lAdd(-0.118, 0.084, 0.03, 0.022, 'sole'); lAdd(-0.08, 0.11, 0.03, 0.022, 'sole'); lAdd(0.1, 0.112, 0.03, 0.022, 'sole'); lAdd(0.19, 0.088, 0.03, 0.022, 'sole'); lAdd(0.218, 0.052, 0.03, 0.022, 'sole');
  sweep(out, sole, { power: 3 });
  const tread = [];
  const tAdd = (z, wd) => tread.push({ c: [x, 0.008, z], u: [1, 0, 0], v: [0, 1, 0], ru: wd, rv: 0.009, role: 'stitch', w: fw(z) });
  tAdd(-0.12, 0.086); tAdd(-0.08, 0.112); tAdd(0.1, 0.114); tAdd(0.19, 0.09); tAdd(0.22, 0.054);
  sweep(out, tread, { power: 3 });
  // Three laces and a heel tab.
  const fw0 = fw(0);
  // (in front of the trouser hem, on the slope of the instep)
  for (const z of [0.075, 0.105, 0.135]) box(out, [x, 0.168 - (z - 0.02) * 0.5, z], [0.1, 0.014, 0.016], 'sole', fw(z));
  box(out, [x, 0.17, -0.105], [0.05, 0.07, 0.02], 'sole', fw0);
}

// Builds the outfit's mesh for one model (in place, on the loaded glTF).
// cellUv(role) -> [u, v] centre of the atlas cell painted for that role.
export function buildOutfit(gltf, o, cellUv) {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const bones = [];
  scene.traverse((b) => { if (b.isBone) bones.push(b); });
  const index = new Map(bones.map((b, i) => [b.name, i]));
  // keep: which roles go in this mesh; uvAt: real texture coordinates (a
  // printed top) instead of the role's atlas cell.
  const part = (draw, keep = () => true, uvAt = null) => {
    const pos = [], nor = [], uv = [], si = [], sw = [];
    draw({
      tri(ps, ns, ws, role, own) { // own: the piece's own texture coordinates (fur)
        if (!keep(role)) return;
        const cell = uvAt ? null : cellUv(role);
        const uvs = uvAt ? ps.map(uvAt) : null;
        if (uvs) { // a triangle across the wrap-round seam: its low side goes up by whole repeats
          const top = Math.max(...uvs.map((q) => q[0]));
          for (const q of uvs) if (top - q[0] > 0.5) q[0] += Math.round(top - q[0]);
        }
        for (let k = 0; k < 3; k++) {
          pos.push(ps[k].x, ps[k].y, ps[k].z);
          nor.push(ns[k].x, ns[k].y, ns[k].z);
          uv.push(...(own ? own[k] : cell || uvs[k]));
          const w = ws[k].slice(0, 4);
          for (let j = 0; j < 4; j++) { si.push(w[j] ? index.get(w[j][0]) ?? 0 : 0); sw.push(w[j] ? w[j][1] : 0); }
        }
      },
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    return geo;
  };
  // The torso is its own mesh ("Body": bags and scarves are sized from it).
  // A printed top (o.print, a floral dress): the top's cloth is a mesh of
  // its own with texture coordinates wrapped round the body and the arms,
  // painted with the print (core/model-pack.js); the rest stays on the atlas.
  // o.print true: the dress's skirt print, as big as on the skirt; a print
  // id (the fruit pajamas, data/skirts.js PAJAMA_PRINTS): smaller repeats,
  // about as tall as wide so the fruit keep their shape. o.printLegs: the
  // trousers printed too (Outfit_PrintLegs, in their own cut o.cut).
  const plain = o.print ? (r) => r !== 'top' : undefined;
  const small = typeof o.print === 'string';
  const drawArms = (out) => { arm(out, o, 1); arm(out, o, -1); };
  const geos = {
    Outfit_Body: part((out) => torso(out, o), plain),
    Outfit_Limbs: part(drawArms, plain),
  };
  if (o.tail || o.spikes) geos.Outfit_Tail = part((out) => tails(out, o));
  if (o.furTrim) geos.Outfit_Fur = part((out) => fur(out, o));
  if (o.print) {
    // Round the body and round each arm, a whole number of repeats (no
    // seam), about as big as on the dress's skirt (core/skirt-mesh.js).
    const round = (a, b, turns) => (Math.atan2(a, b) / (Math.PI * 2) + 0.5) * turns;
    const [body, sleeve, tall] = small ? [4, 2, 2.6] : [3, 1, 3];
    // o.wrapPrint: the body's picture goes round once, its bottom at the hem
    // (a Nordic jumper's snowflake yoke), 0.8 m tall.
    const once = o.wrapPrint;
    geos.Outfit_Print = part((out) => torso(out, o), (r) => r === 'top', (p) => (once ? [round(p.x, p.z - 0.01, 1), (p.y - 0.5) / 0.8] : [round(p.x, p.z - 0.01, body), p.y * tall]));
    geos.Outfit_Print_Sleeves = part(drawArms, (r) => r === 'top', (p) => (once ? [round(p.y - 1.107, p.z, 1), (1.3 - Math.abs(p.x)) / 0.8] : [round(p.y - 1.107, p.z, sleeve), Math.abs(p.x) * tall]));
  }
  if (o.printLegs) { // round each leg (its middle at x ±0.171), three repeats
    const cut = o.cut || 'wide';
    geos.Outfit_PrintLegs = part((out) => { hips(out, o); leg(out, o, 1, cut); leg(out, o, -1, cut); }, (r) => r === 'bottom',
      (p) => [(Math.atan2(p.x - Math.sign(p.x || 1) * 0.171, p.z - 0.005) / (Math.PI * 2) + 0.5) * 3, p.y * 2.6]);
  }
  // One mesh per trouser cut and per shoe kind: each character shows only
  // the ones its look picks (core/model-pack.js, attachModel).
  const legsPlain = o.printLegs ? (r) => r !== 'bottom' : undefined;
  for (const cut of o.shorts ? ['jeans'] : LEG_CUTS) geos['Outfit_Legs_' + cut] = part((out) => { hips(out, o); leg(out, o, 1, cut); leg(out, o, -1, cut); }, legsPlain);
  for (const kind of o.barefoot || o.hoof ? ['sneaker'] : SHOE_KINDS) geos['Outfit_Shoes_' + kind] = part((out) => { shoes(out, o, 1, kind); shoes(out, o, -1, kind); });
  // The model's own body, arms, legs (and the ninja's mask) are hidden.
  let parent = null, material = null;
  scene.traverse((m) => {
    if (!m.isSkinnedMesh) return;
    if (/body|leg|arm|mask/i.test(m.name)) { m.userData.wearHidden = true; parent ||= m.parent; material ||= m.material; }
  });
  parent ||= scene;
  const toLocal = parent.matrixWorld.clone().invert();
  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();
  for (const [name, geo] of Object.entries(geos)) {
    geo.applyMatrix4(toLocal);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new THREE.SkinnedMesh(geo, material);
    mesh.name = name;
    parent.add(mesh);
    mesh.updateMatrixWorld(true);
    mesh.bind(skeleton, mesh.matrixWorld.clone());
    mesh.frustumCulled = false;
  }
}
