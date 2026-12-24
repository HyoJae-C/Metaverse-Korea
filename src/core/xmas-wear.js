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

// The elves' hat (game/arctic.js): the Santa hat in green with a red band,
// and two pointed ears sticking out under it.
export function makeElfHat(a) {
  const g = makeSantaHat(a);
  g.children[0].material = mat(0xc8102e);
  const ear = mat(0xf6d3b8);
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(geo('elfEar', () => new THREE.ConeGeometry(0.06, 0.26, 8)), ear);
    e.position.set(s * 0.36, -0.02, -0.02);
    e.rotation.z = -s * 1.05;
    e.scale.set(1, 1, 0.5);
    g.add(e);
  }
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

// A snowman onesie's hood: a little black top hat sewn on top, tipped a
// touch to one side, a band round it in the scarf's colour (a.band).
export function makeHoodTopHat(a) {
  const g = new THREE.Group();
  const black = mat(0x1e1e22);
  const brim = new THREE.Mesh(geo('tophatBrim', () => new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24)), black);
  const crown = new THREE.Mesh(geo('tophatCrown', () => new THREE.CylinderGeometry(0.125, 0.13, 0.2, 22)), black);
  crown.position.y = 0.11;
  const band = new THREE.Mesh(geo('tophatBand', () => new THREE.CylinderGeometry(0.133, 0.133, 0.045, 22)), mat(a.band ?? 0xd7262e));
  band.position.y = 0.04;
  const hat = new THREE.Group();
  hat.add(brim, crown, band);
  hat.position.set(0.04, 0.33, -0.02);
  hat.rotation.set(-0.12, 0, -0.18);
  g.add(hat);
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
  blob(0.17, 0, FACE_Y - 0.13, FACE_Z - 0.06, 1.05, 1.15, 0.6);
  blob(0.1, 0, FACE_Y - 0.27, FACE_Z - 0.06, 1, 1, 0.6);
  for (const s of [-1, 1]) {
    blob(0.12, 0.14 * s, FACE_Y - 0.05, FACE_Z - 0.09, 0.9, 1.1, 0.6);
    blob(0.1, 0.23 * s, FACE_Y + 0.03, FACE_Z - 0.17, 0.6, 1.1, 0.8);
    // the moustache: two curled lobes right under the nose, above the mouth (Yozi 2026-12-06)
    blob(0.06, 0.055 * s, FACE_Y + 0.005, FACE_Z + 0.03, 1.4, 0.7, 0.7);
    blob(0.035, 0.12 * s, FACE_Y + 0.025, FACE_Z + 0.0, 1, 1, 0.8);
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
  // The skull is the biggest ball of the head; the antlers stand on it (not on
  // a cat's pointed ears, which made them too big and too far apart) and the
  // red nose goes over the animal's own nose, the front-most thing on the
  // middle line (Yozi 2026-12-06).
  let skull = null, tip = null;
  for (const o of head.children) {
    if (!o.isMesh || !o.geometry) continue;
    o.geometry.computeBoundingSphere?.();
    const r = o.geometry.boundingSphere?.radius || 0;
    if (!skull || r * o.scale.y > skull.r) skull = { r: r * o.scale.y, y: o.position.y, z: o.position.z };
    const z = o.position.z + r * o.scale.z;
    if (Math.abs(o.position.x) < 0.02 && (!tip || z > tip.z)) tip = { y: o.position.y, z, r: r * o.scale.y };
  }
  const R = Math.max(0.08, skull?.r || 0.17), size = R / 0.17; // (a cat's head is 0.17)
  const k = 0.5 * size;
  const antlers = makeAntlers({ color: 0x6b4428, ear: 0x9a6a44, hood: true });
  antlers.scale.setScalar(k);
  antlers.position.set(0, (skull?.y || 0) + R * 0.93 - 0.28 * k, (skull?.z || 0) - 0.03 * size); // (their feet just into the top of the skull)
  g.add(antlers);
  if (tip) {
    const n = new THREE.Mesh(geo('petNose', () => new THREE.SphereGeometry(0.03, 12, 10)), mat(0xe0202a, 0.45));
    n.scale.setScalar(size);
    n.position.set(0, tip.y + 0.005 * size, tip.z - Math.min(tip.r, 0.02) + 0.01 * size);
    g.add(n);
  }
  g.name = 'petRudolph';
  return g;
}

// Where the reins meet a pet (its root space, facing +z; Yozi 2026-12-06):
// a strap round the chest of a four-legged one, the reins tied to its sides;
// a monkey walks upright, so it holds two shafts like a rickshaw puller.
export function petHarness(body, kind) {
  const k = body.scale.x;
  if (kind === 'bird') return { x: 0.05, y: 0.1, z: 0, collar: 0.07 };
  if (kind === 'monkey') return { x: 0.2 * k, y: 0.19 * k, z: 0.06 * k, shafts: true }; // (its hands)
  const m = body.children.find((o) => o.isMesh && o.geometry);
  m.geometry.computeBoundingSphere?.();
  const r = m.geometry.boundingSphere?.radius || 0.2;
  const f = 0.45, w = Math.sqrt(1 - f * f); // (how far forward along the body the strap sits; the body's width there)
  return { x: r * m.scale.x * w * k, y: m.position.y * k, z: (m.position.z + r * m.scale.z * f) * k, ring: [r * m.scale.x * w * k, r * m.scale.y * w * k] };
}

// Reins from a pet pulling the sleigh back to the sleigh's front, `back`
// metres behind and `rail` high (the pet's root space, the pet facing +z):
// two thin red straps from its harness `at` (petHarness), or two shafts.
export function makeReins(back, rail, at) {
  const g = new THREE.Group();
  const run = back + at.z, len = Math.hypot(run, rail - at.y);
  const red = mat(0xc8102e), gold = mat(0xe2b33c);
  const thick = at.shafts ? 0.02 : 0.012;
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, len, 5), at.shafts ? gold : red);
    r.position.set(at.x * s, (rail + at.y) / 2, at.z - run / 2);
    r.rotation.x = -Math.atan2(run, rail - at.y); // (tipped from upright to run back and up to the sleigh, not forward)
    g.add(r);
  }
  if (at.shafts) { // the bar across the front that it pushes against
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(thick, thick, at.x * 2 + 0.06, 5).rotateZ(Math.PI / 2), gold);
    bar.position.set(0, at.y, at.z);
    g.add(bar);
  } else if (at.ring) { // the chest strap, with a bell under the chest
    const strap = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 18), red);
    strap.scale.set(at.ring[0] + 0.012, at.ring[1] + 0.012, at.ring[0] * 1.2);
    strap.position.set(0, at.y, at.z);
    const bell = new THREE.Mesh(geo('petBell', () => new THREE.SphereGeometry(0.028, 8, 6)), gold);
    bell.position.set(0, at.y - at.ring[1] - 0.03, at.z);
    g.add(strap, bell);
  } else {
    const collar = new THREE.Mesh(geo('petCollar', () => new THREE.TorusGeometry(0.11, 0.018, 6, 16)), red);
    collar.position.set(0, at.y, 0.05);
    collar.scale.setScalar((at.collar || 0.11) / 0.11);
    const bell = new THREE.Mesh(geo('petBell', () => new THREE.SphereGeometry(0.028, 8, 6)), gold);
    bell.position.set(0, at.y - 0.09, 0.14);
    g.add(collar, bell);
  }
  g.name = 'reins';
  return g;
}

// Any of them by its shape (data/appearance.js shapeOf), or null.
export function makeXmas(shape, a) {
  return shape === 'santa' ? makeSantaHat(a) : shape === 'elf' ? makeElfHat(a) : shape === 'antlers' ? makeAntlers(a)
    : shape === 'beard' ? makeBeard(a) : shape === 'nose' ? makeNose(a) : shape === 'mitten' ? makeMitten(a) : null;
}
