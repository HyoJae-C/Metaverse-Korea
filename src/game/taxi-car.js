// The taxi you call (game/taxi.js): an orange Seoul taxi drives up the
// nearest car road (core/taxi.js nearestCarRoad), stops by you, you get in,
// and it pulls away before the back-seat scene. Only on your screen, and only
// on the street; downloaded with the taxi code, never with the game.
import * as THREE from 'three';

const ARRIVE_S = 2.4, BOARD_S = 0.5, LEAVE_S = 1.6; // seconds: drive up, get in, pull away
const FROM_M = 26, AWAY_M = 18; // metres it drives in from, and away

let model = null;
function buildTaxi() {
  const g = new THREE.Group();
  const m = (c) => new THREE.MeshLambertMaterial({ color: c });
  const box = (sx, sy, sz, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); o.position.set(x, y, z); g.add(o); return o; };
  const body = m('#ee8a3c'), glass = m('#33404f'), dark = m('#1f2026');
  // Along +z (the front). About a real car's size: the street's people and
  // shops are game size, not 1/4.
  box(1.8, 0.62, 4.4, body, 0, 0.62, 0);
  box(1.62, 0.5, 2.2, glass, 0, 1.17, -0.2);
  box(1.66, 0.08, 2.0, body, 0, 1.46, -0.25);
  box(1.84, 0.12, 4.44, dark, 0, 0.32, 0); // bumpers and skirts
  box(0.5, 0.2, 0.28, m('#fff3b0'), 0, 1.6, -0.25); // roof lamp
  for (const s of [-1, 1]) {
    box(0.32, 0.14, 0.04, m('#fffbe8'), s * 0.62, 0.72, 2.21); // headlights
    box(0.3, 0.12, 0.04, m('#ff4b3a'), s * 0.64, 0.74, -2.21); // tail lights
    for (const z of [-1.35, 1.35]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 16).rotateZ(Math.PI / 2), dark);
      w.position.set(s * 0.82, 0.33, z);
      g.add(w);
    }
  }
  return g;
}

const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t ** 2;

// Drive up to you, take you, pull away; then done(). road: nearestCarRoad's
// answer for where you stand. Returns cancel().
export function playTaxiPickup({ scene, me, tag, road, keysClear, done }) {
  model ||= buildTaxi();
  const car = model;
  const p = me.root.position;
  // Your side of the road, a little in from its edge; it comes along the
  // road from the side behind you and drives on the other way.
  let nx = p.x - road.x, nz = p.z - road.z;
  const nl = Math.hypot(nx, nz);
  if (nl > 0.01) { nx /= nl; nz /= nl; } else { nx = -road.uz; nz = road.ux; }
  const kerb = Math.max(0, Math.min(nl, road.w / 2 - 1.3));
  const sx = road.x + nx * kerb, sz = road.z + nz * kerb;
  // It comes from the way you are looking, so you see it come.
  let ux = road.ux, uz = road.uz;
  const fx = Math.sin(me.root.rotation.y), fz = Math.cos(me.root.rotation.y);
  if (ux * fx + uz * fz > 0) { ux = -ux; uz = -uz; }
  const y = p.y;
  car.rotation.y = Math.atan2(ux, uz);
  car.position.set(sx - ux * FROM_M, y, sz - uz * FROM_M);
  scene.add(car);
  const wasVisible = me.root.visible;
  const hide = () => { me.root.visible = false; if (tag) tag.style.visibility = 'hidden'; }; // (and your name over your head)
  const show = () => { me.root.visible = wasVisible; if (tag) tag.style.visibility = ''; };
  let t0 = performance.now(), raf = 0, over = false;
  const stop = () => { if (over) return false; over = true; cancelAnimationFrame(raf); scene.remove(car); return true; };
  const finish = () => { if (stop()) done?.(); };
  const step = () => {
    if (over) return;
    keysClear?.();
    const s = (performance.now() - t0) / 1000;
    if (s < ARRIVE_S) {
      const k = easeOut(s / ARRIVE_S);
      car.position.set(sx - ux * FROM_M * (1 - k), y, sz - uz * FROM_M * (1 - k));
      me.root.rotation.y = Math.atan2(sx - p.x, sz - p.z); // (watching it come)
    } else if (s < ARRIVE_S + BOARD_S) {
      car.position.set(sx, y, sz);
      if (s > ARRIVE_S + BOARD_S * 0.5) hide(); // in you get
    } else if (s < ARRIVE_S + BOARD_S + LEAVE_S) {
      hide();
      const k = easeIn((s - ARRIVE_S - BOARD_S) / LEAVE_S);
      car.position.set(sx + ux * AWAY_M * k, y, sz + uz * AWAY_M * k);
    } else { finish(); return; }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return { cancel: () => { stop(); show(); }, restore: show };
}
