// Christmas accessories from Pop-up B (Seongsu): a Santa hat, Rudolph
// antlers on a headband (look.head), a Santa beard and a Rudolph nose
// (look.face). Sized for the chibi head group (radius about 0.33, the face
// looking down +z), like the hats in core/character.js.
import * as THREE from 'three';

const mats = {};
const mat = (c, glow = 0) => (mats[c + ':' + glow] ||= new THREE.MeshLambertMaterial({ color: c, emissive: glow ? c : 0x000000, emissiveIntensity: glow }));
const geos = {};
const geo = (k, make) => (geos[k] ||= make());
const FUR = 0xfbfaf6;

// Santa hat: a red cone over the crown, its tip flopping over to one side
// and back, a thick white fur band round the brow and a white pom-pom.
export function makeSantaHat(a) {
  const g = new THREE.Group();
  const red = mat(a.color);
  const fur = mat(FUR);
  const band = new THREE.Mesh(geo('santaBand', () => new THREE.TorusGeometry(0.32, 0.065, 10, 28).rotateX(Math.PI / 2)), fur);
  band.position.set(0, 0.17, -0.01);
  band.scale.set(1, 1.15, 1.02);
  const crown = new THREE.Mesh(geo('santaCrown', () => new THREE.SphereGeometry(0.33, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)), red);
  crown.position.set(0, 0.11, -0.01);
  // The cone: one smooth tapered tube up from the crown that curves over
  // to the side and droops, its tip ending in the pom-pom (a bend, not a
  // break).
  const path = new THREE.CatmullRomCurve3([[0, 0.14, -0.02], [0, 0.3, -0.04], [0.04, 0.44, -0.07], [0.14, 0.52, -0.1], [0.26, 0.5, -0.12], [0.33, 0.4, -0.12]].map((q) => new THREE.Vector3(...q)));
  const low = new THREE.Mesh(geo('santaCone', () => taperedTube(path, 40, 16, (t) => 0.3 * (1 - t) ** 1.15 + 0.035)), red);
  const pom = new THREE.Mesh(geo('santaPom', () => new THREE.SphereGeometry(0.075, 12, 10)), fur);
  pom.position.copy(path.getPoint(1));
  low.add(pom);
  g.add(band, crown, low);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// A tube along a curve whose radius changes along it: radius(t), t 0..1.
function taperedTube(path, segs, radial, radius) {
  const tube = new THREE.TubeGeometry(path, segs, 1, radial, false);
  const pos = tube.attributes.position, c = new THREE.Vector3(), p = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    path.getPointAt(i / segs, c);
    const r = radius(i / segs);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      p.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, p.x, p.y, p.z);
    }
  }
  tube.computeVertexNormals();
  return tube;
}

// Rudolph antlers: a thin brown headband over the crown with a branched
// antler standing up out of each side, a small fuzzy ear in front of each.
export function makeAntlers(a) {
  const g = new THREE.Group();
  const horn = mat(a.color), ear = mat(a.ear ?? 0xa8774c);
  if (a.hood) g.position.y = 0.03; // sewn on a onesie's hood: no band, on the hood's thickness
  else {
    const arch = new THREE.Mesh(geo('antlerBand', () => new THREE.TorusGeometry(0.345, 0.018, 6, 24, Math.PI)), mat(a.band ?? 0x5a3a22));
    arch.position.set(0, -0.02, 0.03);
    arch.rotation.x = -0.15;
    g.add(arch);
  }
  const stick = geo('antlerStick', () => new THREE.CylinderGeometry(0.022, 0.03, 1, 7).translate(0, 0.5, 0));
  const knob = geo('antlerKnob', () => new THREE.SphereGeometry(0.024, 8, 6));
  const branch = (parent, len, x, y, rz, rx = 0) => {
    const b = new THREE.Mesh(stick, horn);
    b.scale.set(1, len, 1);
    b.position.set(x, y, 0);
    b.rotation.set(rx, 0, rz);
    const end = new THREE.Mesh(knob, horn);
    end.position.y = 1;
    end.scale.set(1, 1 / len, 1);
    b.add(end);
    parent.add(b);
    return b;
  };
  for (const s of [-1, 1]) {
    const side = new THREE.Group();
    side.position.set(0.21 * s, 0.25, 0.02);
    side.scale.x = s; // (built for the right side, mirrored for the left)
    g.add(side);
    const beam = new THREE.Group();
    beam.rotation.z = -0.35;
    side.add(beam);
    branch(beam, 0.3, 0, 0, 0); // the main beam
    branch(beam, 0.13, 0, 0.12, -0.9, 0.15); // tines out of its side
    branch(beam, 0.11, 0, 0.21, 0.75, -0.1);
    branch(beam, 0.09, 0, 0.27, -0.7);
    const e = new THREE.Mesh(geo('antlerEar', () => new THREE.SphereGeometry(0.06, 10, 8).scale(0.6, 1, 0.35)), ear);
    e.position.set(0.1, -0.02, 0.02);
    e.rotation.z = -0.9;
    side.add(e);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Where the middle of the face is (head-local): glasses sit at y -0.02,
// z 0.27 (core/character.js GLASS_Z).
const FACE_Y = -0.1, FACE_Z = 0.27;

// Santa beard: a big soft white beard round the jaw and over the chin, a
// curled moustache under the nose.
export function makeBeard(a) {
  const g = new THREE.Group();
  const m = mat(a.color);
  const puff = geo('beardPuff', () => new THREE.SphereGeometry(1, 14, 10));
  const blob = (r, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const b = new THREE.Mesh(puff, m);
    b.scale.set(r * sx, r * sy, r * sz);
    b.position.set(x, y, z);
    g.add(b);
  };
  // the beard: a chin puff hanging low, cheek puffs up the jaw to the ears
  blob(0.17, 0, FACE_Y - 0.17, FACE_Z - 0.06, 1.05, 1.15, 0.6);
  blob(0.1, 0, FACE_Y - 0.31, FACE_Z - 0.06, 1, 1, 0.6);
  for (const s of [-1, 1]) {
    blob(0.12, 0.14 * s, FACE_Y - 0.09, FACE_Z - 0.09, 0.9, 1.1, 0.6);
    blob(0.1, 0.23 * s, FACE_Y - 0.01, FACE_Z - 0.17, 0.6, 1.1, 0.8);
    // the moustache: two curled lobes under the nose
    blob(0.06, 0.055 * s, FACE_Y - 0.03, FACE_Z + 0.03, 1.4, 0.7, 0.7);
    blob(0.035, 0.12 * s, FACE_Y - 0.01, FACE_Z + 0.0, 1, 1, 0.8);
  }
  return g;
}

// Rudolph nose: a round shiny red nose that glows a little at night.
export function makeNose(a) {
  const g = new THREE.Group();
  const n = new THREE.Mesh(geo('rudolphNose', () => new THREE.SphereGeometry(0.06, 16, 12)), mat(a.color, 0.45));
  n.position.set(0, FACE_Y + 0.065, FACE_Z + 0.01);
  const shine = new THREE.Mesh(geo('rudolphShine', () => new THREE.SphereGeometry(0.016, 8, 6)), mat(0xffffff, 0.6));
  shine.position.set(-0.02, FACE_Y + 0.09, FACE_Z + 0.06);
  g.add(n, shine);
  return g;
}

// Christmas mittens on the hand bone (core/character.js addGloves, like the
// paw gloves: +y to the fingers, the palm at +z): Santa's white gloves with
// a fluffy cuff, or Rudolph's brown mitts with a dark split hoof at the tip.
export function makeMitten(a) {
  const g = new THREE.Group();
  g.scale.setScalar(1.35);
  const m = mat(a.color);
  g.add(new THREE.Mesh(geo('mittHand', () => new THREE.SphereGeometry(0.06, 14, 10).scale(1, 1.15, 0.85)), m));
  const thumb = new THREE.Mesh(geo('mittThumb', () => new THREE.SphereGeometry(0.024, 10, 8).scale(1, 1.5, 1)), m);
  thumb.position.set(0.05, 0.0, 0.02);
  thumb.rotation.z = -0.6;
  g.add(thumb);
  const cuff = new THREE.Mesh(geo('mittCuff', () => new THREE.TorusGeometry(0.052, 0.022, 8, 18).rotateX(Math.PI / 2)), mat(a.cuff ?? a.color));
  cuff.position.y = -0.06;
  g.add(cuff);
  if (a.hoof != null) for (const s of [-1, 1]) {
    const h = new THREE.Mesh(geo('mittHoof', () => new THREE.SphereGeometry(0.026, 10, 8).scale(1, 0.8, 0.9)), mat(a.hoof));
    h.position.set(0.017 * s, 0.058, 0);
    g.add(h);
  }
  return g;
}

// A pet's Rudolph costume (core/companion.js, pulling the sleigh): small
// antlers on top of its head and a shiny red nose on the tip of its snout,
// found from the head's own parts, so it fits a cat, a dog, a hamster, a
// raccoon, a monkey or a parrot alike. Added to the pet's head group.
export function makePetRudolph(head) {
  const g = new THREE.Group();
  let top = 0, tip = null;
  for (const o of head.children) {
    if (!o.isMesh || !o.geometry) continue;
    o.geometry.computeBoundingSphere?.();
    const r = o.geometry.boundingSphere?.radius || 0;
    top = Math.max(top, o.position.y + r * o.scale.y);
    const z = o.position.z + r * o.scale.z;
    if (Math.abs(o.position.x) < 0.02 && (!tip || z > tip.z)) tip = { y: o.position.y, z };
  }
  const size = Math.max(0.1, top) / 0.17; // (a cat's head is 0.17 tall)
  const antlers = makeAntlers({ color: 0x6b4428, ear: 0x9a6a44, hood: true });
  antlers.scale.setScalar(0.6 * size);
  antlers.position.y = top - 0.25 * 0.6 * size;
  g.add(antlers);
  if (tip) {
    const n = new THREE.Mesh(geo('petNose', () => new THREE.SphereGeometry(0.032, 12, 10)), mat(0xe0202a, 0.45));
    n.scale.setScalar(size);
    n.position.set(0, tip.y, tip.z + 0.012 * size);
    g.add(n);
  }
  g.name = 'petRudolph';
  return g;
}

// Reins from a pet pulling the sleigh back to the sleigh's rail (a pet's
// root space, the pet facing +z): two thin red straps, `back` metres long.
export function makeReins(back, rail = 0.86, from = 0.3) {
  const g = new THREE.Group();
  const len = Math.hypot(back, rail - from);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 5), mat(0xc8102e));
    r.position.set(0.07 * s, (rail + from) / 2, -back / 2);
    r.rotation.x = Math.atan2(back, rail - from); // (tipped from upright to run back and up)
    g.add(r);
  }
  const collar = new THREE.Mesh(geo('petCollar', () => new THREE.TorusGeometry(0.11, 0.018, 6, 16)), mat(0xc8102e));
  collar.position.set(0, from, 0.05);
  const bell = new THREE.Mesh(geo('petBell', () => new THREE.SphereGeometry(0.028, 8, 6)), mat(0xe2b33c));
  bell.position.set(0, from - 0.09, 0.14);
  g.add(collar, bell);
  g.name = 'reins';
  return g;
}

// Any of them by its shape (data/appearance.js shapeOf), or null.
export function makeXmas(shape, a) {
  return shape === 'santa' ? makeSantaHat(a) : shape === 'antlers' ? makeAntlers(a)
    : shape === 'beard' ? makeBeard(a) : shape === 'nose' ? makeNose(a) : shape === 'mitten' ? makeMitten(a) : null;
}
export const XMAS_SHAPES = ['santa', 'antlers', 'beard', 'nose', 'mitten'];
