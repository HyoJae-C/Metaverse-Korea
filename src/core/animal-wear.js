// Nyang Meong To Pan's animal wear (data/appearance.js ANIMAL_LOOKS): an
// ear headband on the head and a paw glove on each hand. Built from a few
// primitives, shared geometry and one material per colour.
import * as THREE from 'three';

const geoCache = {};
const geo = (key, make) => (geoCache[key] ||= make());
const matCache = {};
const mat = (hex) => (matCache[hex] ||= new THREE.MeshLambertMaterial({ color: hex }));

// The headband and ears, in the chibi head's units (head ~0.65 m wide,
// centre at 0, crown at y ≈ 0.33, face towards +z). a: the accessory.
const W = 0.93; // the band's width against its height (1: round)
const R = 0.37; // the band's radius
// How much narrower the band is at height y: W at the top, and the ends
// pulled in a further 7.5% at the bottom, hugging the sides of the head.
const narrow = (y) => W * (1 - 0.075 * (1 - Math.min(1, Math.max(0, y) / R)));
// a.hood: the ears of an animal onesie's hood (core/model-pack.js), sewn
// on, with no band; they stand a little higher, on the hood's thickness.
export function makeEars(a) {
  const g = new THREE.Group();
  g.position.y = a.hood ? 0.02 : -0.015; // sits a little down the crown, not perched on top
  const m = mat(a.color), inner = mat(a.inner);
  if (!a.hood) {
    // The band: a thin arch over the crown from ear to ear, narrower than
    // it is tall, most of all at the ends, which tuck in at the sides of the head.
    const arch = new THREE.Mesh(geo('earBand', () => bandGeometry()), mat(a.band));
    arch.position.set(0, -0.01, 0.04);
    arch.rotation.x = -0.18;
    g.add(arch);
  }
  if (a.animal === 'dino') { // a row of soft spikes from the brow over the crown to the back
    const spike = geo('dinoSpike', () => new THREE.ConeGeometry(0.075, 0.16, 4).rotateY(Math.PI / 4).scale(0.45, 1, 1));
    for (const [z, y, k] of [[0.16, 0.3, 0.7], [0.02, 0.37, 1], [-0.14, 0.33, 0.95], [-0.28, 0.2, 0.8]]) {
      const sp = new THREE.Mesh(spike, inner);
      sp.position.set(0, y, z);
      sp.rotation.x = -Math.atan2(z, 0.35); // (standing out from the round of the hood)
      sp.scale.setScalar(k);
      g.add(sp);
    }
    return g;
  }
  for (const sgn of [-1, 1]) {
    const e = new THREE.Group();
    if (a.animal === 'cat') {
      // Pointed triangles, tipped out a little.
      e.position.set(0.2 * narrow(0.38) * sgn, 0.38, 0.02);
      e.rotation.z = -0.35 * sgn;
      const outer = new THREE.Mesh(geo('catEar', () => new THREE.ConeGeometry(0.13, 0.22, 4).rotateY(Math.PI / 4).scale(1, 1, 0.45)), m);
      const pink = new THREE.Mesh(geo('catEarIn', () => new THREE.ConeGeometry(0.08, 0.14, 4).rotateY(Math.PI / 4).scale(1, 1, 0.3)), inner);
      pink.position.set(0, -0.02, 0.03);
      e.add(outer, pink);
    } else if (a.animal === 'bunny') {
      // Long upright ears, leaning apart.
      e.position.set(0.13 * narrow(0.5) * sgn, 0.5, 0);
      e.rotation.z = -0.22 * sgn;
      const outer = new THREE.Mesh(geo('bunnyEar', () => new THREE.CapsuleGeometry(0.055, 0.24, 4, 10).scale(1, 1, 0.5)), m);
      const pink = new THREE.Mesh(geo('bunnyEarIn', () => new THREE.CapsuleGeometry(0.03, 0.18, 4, 8).scale(1, 1, 0.3)), inner);
      pink.position.set(0, 0, 0.02);
      e.add(outer, pink);
    } else if (a.animal === 'dog') {
      // Floppy ears hanging down beside the head.
      e.position.set(0.37 * narrow(0.2) * sgn, 0.2, 0.02);
      e.rotation.z = 0.25 * sgn;
      const outer = new THREE.Mesh(geo('dogEar', () => new THREE.SphereGeometry(0.12, 12, 10).scale(0.6, 1.35, 0.45)), m);
      outer.position.y = -0.04;
      e.add(outer);
      // A darker patch inside, facing the head.
      const patch = new THREE.Mesh(geo('dogEarIn', () => new THREE.SphereGeometry(0.07, 10, 8).scale(0.5, 1.2, 0.3)), inner);
      patch.position.set(-0.012 * sgn, -0.05, 0);
      e.add(patch);
    } else if (a.animal === 'tiger') {
      // Round ears, cream inside, two black stripes over the back edge.
      e.position.set(0.25 * narrow(0.33) * sgn, 0.33, 0.0);
      const outer = new THREE.Mesh(geo('bearEar', () => new THREE.SphereGeometry(0.105, 14, 10).scale(1, 0.95, 0.55)), m);
      const mid = new THREE.Mesh(geo('bearEarIn', () => new THREE.SphereGeometry(0.06, 12, 8).scale(1, 0.95, 0.3)), inner);
      mid.position.set(0, -0.005, 0.052);
      e.add(outer, mid);
      for (const t of [-0.6, 0, 0.6]) {
        const st = new THREE.Mesh(geo('tigerStripe', () => new THREE.BoxGeometry(0.018, 0.034, 0.122)), mat(a.stripe));
        st.position.set(Math.sin(t) * 0.09, Math.cos(t) * 0.082, 0);
        st.rotation.z = -t;
        e.add(st);
      }
    } else if (a.animal === 'magpie') {
      // A wing on each side, swept up and back: black, a white patch, a blue tip.
      e.position.set(0.3 * narrow(0.3) * sgn, 0.3, -0.02);
      e.rotation.z = -0.6 * sgn;
      e.rotation.y = 0.25 * sgn;
      const wing = new THREE.Mesh(geo('magpieWing', () => new THREE.ConeGeometry(0.13, 0.32, 4).rotateY(Math.PI / 4).scale(1, 1, 0.25).translate(0, 0.1, 0)), m);
      const white = new THREE.Mesh(geo('magpieWhite', () => new THREE.ConeGeometry(0.095, 0.17, 4).rotateY(Math.PI / 4).scale(1, 1, 0.25).translate(0, 0.035, 0)), inner);
      white.position.z = 0.016;
      const tip = new THREE.Mesh(geo('magpieTip', () => new THREE.ConeGeometry(0.05, 0.13, 4).rotateY(Math.PI / 4).scale(1, 1, 0.25).translate(0, 0.195, 0)), mat(a.stripe));
      tip.position.z = 0.01;
      e.add(wing, white, tip);
      if (sgn === 1) { // the bird itself between the wings: white belly, beak forward, a long blue tail up behind
        const body = new THREE.Mesh(geo('magpieBody', () => new THREE.SphereGeometry(0.075, 12, 10).scale(0.9, 0.95, 1.15)), m);
        body.position.set(0, 0.415, 0.05);
        const belly = new THREE.Mesh(geo('magpieBelly', () => new THREE.SphereGeometry(0.055, 10, 8)), inner);
        belly.position.set(0, 0.39, 0.085);
        const beak = new THREE.Mesh(geo('magpieBeak', () => new THREE.ConeGeometry(0.02, 0.06, 6).rotateX(Math.PI / 2)), mat(0x4a4a52));
        beak.position.set(0, 0.435, 0.16);
        const tail = new THREE.Mesh(geo('magpieTail', () => new THREE.BoxGeometry(0.035, 0.012, 0.2).translate(0, 0, -0.1)), mat(a.stripe));
        tail.position.set(0, 0.43, 0);
        tail.rotation.x = -0.55;
        g.add(body, belly, beak, tail);
      }
    } else if (a.animal === 'bear') {
      // Round ears with a lighter middle, set wide on the crown.
      e.position.set(0.25 * narrow(0.32) * sgn, 0.32, 0.0);
      const outer = new THREE.Mesh(geo('bearEar', () => new THREE.SphereGeometry(0.105, 14, 10).scale(1, 0.95, 0.55)), m);
      const mid = new THREE.Mesh(geo('bearEarIn', () => new THREE.SphereGeometry(0.06, 12, 8).scale(1, 0.95, 0.3)), inner);
      mid.position.set(0, -0.005, 0.052);
      e.add(outer, mid);
    } else { // panda: round ears
      e.position.set(0.24 * narrow(0.34) * sgn, 0.34, 0.01);
      const outer = new THREE.Mesh(geo('pandaEar', () => new THREE.SphereGeometry(0.1, 14, 10).scale(1, 1, 0.55)), m);
      e.add(outer);
    }
    g.add(e);
  }
  return g;
}

function bandGeometry() {
  const g = new THREE.TorusGeometry(R, 0.02, 6, 24, Math.PI);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * narrow(p.getY(i)));
  g.computeVertexNormals();
  return g;
}

// One paw glove, in metres, for a hand bone: a round mitten in the animal's
// colour with a pad and three toe beans on the palm side.
export function makePaw(a) {
  const g = new THREE.Group();
  g.scale.setScalar(1.35);
  const mitt = new THREE.Mesh(geo('pawMitt', () => new THREE.SphereGeometry(0.06, 14, 10).scale(1, 1.1, 0.85)), mat(a.color));
  g.add(mitt);
  const pad = mat(a.pad);
  const big = new THREE.Mesh(geo('pawPad', () => new THREE.SphereGeometry(0.024, 10, 8).scale(1.2, 1, 0.45)), pad);
  big.position.set(0, -0.008, 0.05);
  g.add(big);
  const bean = geo('pawBean', () => new THREE.SphereGeometry(0.012, 8, 6).scale(1, 1, 0.5));
  for (const [x, y] of [[-0.024, 0.03], [0, 0.038], [0.024, 0.03]]) {
    const b = new THREE.Mesh(bean, pad);
    b.position.set(x, y, 0.046);
    g.add(b);
  }
  return g;
}
