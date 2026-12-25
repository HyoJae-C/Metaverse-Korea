// As the northern lights fade, Santa crosses the sky over Rovaniemi (Yozi
// 2026-12-24): sleigh bells from far off, the reindeer galloping over the woods
// in front of the last of the light, "Ho ho ho! Merry Christmas!", and away he
// goes, smaller and smaller. By the shared clock, so everyone looks up at once.
import * as THREE from 'three';
import { canvasTex } from './three-kit.js';
import { Batch } from './cathedral-hall.js';
import { AURORA_SLOT, CALL, SHOW, auroraStart } from './aurora.js';
import { reindeerGeo, sleighGeo, walkingLegs } from './arctic-figures.js';

export const FLIGHT = 27; // seconds
const FROM = CALL + SHOW - 23; // seconds into the aurora's slot: the last of its light behind him
export const HO = 11.5; // seconds into the flight: nearest, his greeting

// Now: seconds into the flight, or null.
export function santaAt(now) {
  const t = (now - auroraStart(Math.floor(now / AURORA_SLOT))) / 1000 - FROM;
  return t >= 0 && t < FLIGHT ? t : null;
}

// In from the south-west, low over the woods in the north, up and away to the east.
const WAY = new THREE.CatmullRomCurve3([[-175, 26, 10], [-105, 22, -42], [-42, 20, -56], [14, 22, -58], [60, 29, -72], [112, 42, -108], [190, 76, -176], [310, 118, -285]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
const along = (t) => { const k = Math.min(1, Math.max(0, t / FLIGHT)); return 0.06 * k + 0.94 * k ** 1.18; }; // (lingers a little as he passes)
export const santaSpot = (t, out = new THREE.Vector3()) => WAY.getPointAt(along(t), out);

const RED = '#d8142a', WHITE = '#ffffff';
function santaGeo(b) { // sat in the sleigh, one hand on the reins, the sack behind him
  const add = (g, c, x, y, z, o) => b.add(g, c, x, y, z, o), S = (r) => new THREE.SphereGeometry(r, 14, 10), z = -2.75;
  add(S(0.5), RED, 0, 1.3, z, { sy: 1.15 }); add(new THREE.TorusGeometry(0.47, 0.07, 6, 20).rotateX(Math.PI / 2), '#2a1a14', 0, 1.2, z); add(new THREE.BoxGeometry(0.18, 0.15, 0.06), '#f2c230', 0, 1.2, z + 0.52);
  add(S(0.3), '#f2c4a0', 0, 2.02, z + 0.03); add(S(0.3), WHITE, 0, 1.84, z + 0.13, { sy: 1.05 }); add(S(0.06), '#e88a78', 0, 2.03, z + 0.34);
  add(new THREE.TorusGeometry(0.27, 0.08, 7, 18).rotateX(Math.PI / 2), WHITE, 0, 2.2, z); add(new THREE.ConeGeometry(0.27, 0.55, 14).rotateX(-0.5), RED, 0, 2.45, z - 0.1); add(S(0.09), WHITE, 0, 2.62, z - 0.34);
  add(new THREE.CapsuleGeometry(0.12, 0.45, 4, 9).rotateX(1.25), RED, -0.42, 1.4, z + 0.35); add(S(0.14), WHITE, -0.42, 1.3, z + 0.66);
  add(S(0.62), '#8a5a34', 0, 1.35, -3.75, { sy: 1.15 }); add(new THREE.CylinderGeometry(0.2, 0.34, 0.35, 12), '#8a5a34', 0, 2.08, -3.75); add(new THREE.TorusGeometry(0.22, 0.05, 6, 14).rotateX(Math.PI / 2), '#f2c230', 0, 2.0, -3.75);
  for (const [i, c] of ['#2f7fd6', '#2f9a4a', '#f2c230'].entries()) add(new THREE.BoxGeometry(0.34, 0.34, 0.34), c, -0.45 + i * 0.45, 1.95 + (i % 2) * 0.12, -3.5, { ry: i });
}

// light: a plain phone (four reindeer and Rudolph instead of eight).
function team(light) {
  const root = new THREE.Group(), own = [], pairs = light ? 2 : 4, spots = [];
  for (let i = 0; i < pairs; i++) for (const s of [-0.62, 0.62]) spots.push([s, i * 2.5]);
  spots.push([0, pairs * 2.5]); // Rudolph
  const bright = (o) => { const m = o.material.clone(); m.fog = false; if (m.emissive) { m.emissive.set('#ffffff').multiplyScalar(0.16); if (m.color && !m.vertexColors) m.emissive.copy(m.color).multiplyScalar(0.42); } o.material = m; o.frustumCulled = false; own.push(m, o.geometry); };
  const sb = new Batch(), sg = new THREE.Group(); sleighGeo(sb, 0, -2.7); santaGeo(sb); sb.flush(sg);
  for (const m of [...sg.children]) { bright(m); root.add(m); }
  const wave = new THREE.Group(), wb = new Batch(); // the arm he waves with
  wb.add(new THREE.CapsuleGeometry(0.12, 0.5, 4, 9), RED, 0, 0.34, 0); wb.add(new THREE.SphereGeometry(0.15, 10, 8), WHITE, 0, 0.72, 0); wb.flush(wave);
  for (const m of wave.children) bright(m);
  wave.position.set(0.42, 1.6, -2.7); root.add(wave);
  const rb = new Batch(), rg = new THREE.Group(), m4 = new THREE.Matrix4(); reindeerGeo(rb, 0, 0, 0, false, { legs: false, harness: true }); rb.flush(rg);
  for (const m of rg.children) { bright(m); const im = new THREE.InstancedMesh(m.geometry, m.material, spots.length); spots.forEach(([x, z], i) => im.setMatrixAt(i, m4.makeTranslation(x, 0, z))); im.frustumCulled = false; root.add(im); own.push(im); }
  const legs = walkingLegs(spots); legs.material.fog = false; legs.material.emissive.set('#3a3028'); root.add(legs); own.push(legs.geometry, legs.material, legs);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: '#ff2a2a', fog: false })); nose.position.set(0, 1.72, pairs * 2.5 + 1.42); root.add(nose); own.push(nose.geometry, nose.material);
  return { root, legs, wave, own };
}

// at / spot / flight / scale: another sky's schedule and path (game/seoul-santa.js).
export function createSantaFlight(scene, { light = false, at = santaAt, spot = santaSpot, flight = FLIGHT, scale = 2.1 } = {}) {
  let T = null;
  const N = light ? 90 : 200, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  function build() {
    T = team(light); T.root.scale.setScalar(scale); T.root.rotation.order = 'YXZ';
    // Gold dust behind the runners.
    const geo = new THREE.BufferGeometry(), seed = new Float32Array(N * 3); T.pos = new Float32Array(N * 3); T.col = new Float32Array(N * 3);
    for (let i = 0; i < N * 3; i++) seed[i] = Math.random();
    T.seed = seed; geo.setAttribute('position', new THREE.BufferAttribute(T.pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(T.col, 3));
    T.spark = canvasTex(32, 32, (g) => { const f = g.createRadialGradient(16, 16, 0, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(0.25, 'rgba(255,255,255,.75)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); }); T.own.push(T.spark);
    T.dust = new THREE.Points(geo, new THREE.PointsMaterial({ map: T.spark, size: 2.1, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    T.dust.frustumCulled = false; T.own.push(geo, T.dust.material);
    scene.add(T.root, T.dust);
  }
  return {
    // now: ms of the shared clock. Returns the seconds into the flight, or null.
    tick(now) {
      const t = at(now);
      if (t == null) { if (T) { T.root.removeFromParent(); T.dust.removeFromParent(); for (const o of T.own) o.dispose(); T = null; } return null; }
      if (!T) build();
      spot(t, a); spot(Math.min(flight, t + 0.25), b); c.subVectors(b, a).normalize();
      T.root.position.copy(a); T.root.position.y += Math.sin(t * 2.4) * 0.5;
      T.root.rotation.set(-Math.asin(c.y) + Math.sin(t * 2.4 + 1) * 0.03, Math.atan2(c.x, c.z), 0);
      T.legs.step(t * 13); T.wave.rotation.z = -0.55 + Math.sin(t * 7) * 0.4;
      for (let i = 0; i < N; i++) {
        const age = ((T.seed[i * 3] * 4 + t) % 4), was = t - age, k = was < 0 ? 0 : (1 - age / 4) * (0.55 + 0.45 * Math.sin(now / 90 + i * 1.7));
        spot(Math.max(0, was), b); const w = 0.8 + age * 1.1;
        T.pos.set([b.x + (T.seed[i * 3 + 1] - 0.5) * 2 * w, b.y + 0.6 - age * 1.3 + (T.seed[i * 3 + 2] - 0.5) * w, b.z + (T.seed[(i * 3 + 5) % (N * 3)] - 0.5) * 2 * w], i * 3);
        T.col.set([k, k * 0.78, k * 0.36], i * 3);
      }
      T.dust.geometry.attributes.position.needsUpdate = true; T.dust.geometry.attributes.color.needsUpdate = true;
      return t;
    },
  };
}
