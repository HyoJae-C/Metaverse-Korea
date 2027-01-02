// The Moon of Seoul, out on the real street (Yozi 2026-12-12: "the moment it
// starts, tell them to go outside; at the yellow point the van picks them up
// and drives off somewhere; they change in the van"): a yellow mark in front
// of the gallery and a van that drives up to it for whoever comes near.
// Getting in is walking back into the gallery's room, set down in the van.
// Each player sees their own van (nothing is sent). The frame
// (game/escape-room.js, X.street) keeps the game on while I am out here and
// ends it when I wander off.
//
// Comes with the room's own part (game/escape-jewel-ui.js), never in the first download.
import * as THREE from 'three';
import { PEOPLE_K, TAXI_K } from '../core/world-scale.js';
import { vanStop } from '../core/van-stop.js';

const STORE = 'gangnam-gallery-jewel', CLEAR = 4.5 * PEOPLE_K, FAR = 55, DRIVE = 26 * TAXI_K; // (the van is the size of the street's taxis)

function vanModel() {
  const g = new THREE.Group();
  const mat = (c, basic) => (basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c }));
  const box = (w, h, d, x, y, z, c, basic) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c, basic)); m.position.set(x, y, z); g.add(m); };
  box(1.9, 1.5, 4.4, 0, 1.05, 0, '#2b2f36'); box(1.86, 0.5, 2.6, 0, 2.0, -0.5, '#1f2228'); // body, roof (its nose is +z)
  box(1.7, 0.5, 0.04, 0, 1.75, 2.21, '#1f2d3a', true); // windscreen
  for (const sx of [-1, 1]) { box(0.04, 0.42, 1.0, sx * 0.96, 1.6, 1.4, '#1f2d3a', true); box(0.05, 1.3, 1.2, sx * 0.99, 1.0, -0.2, '#1f2228'); box(0.02, 1.2, 0.5, sx * 0.97, 1.0, -1.05, '#9fd8ff', true); } // windows, the side doors ajar on screen light
  for (const dx of [-0.6, 0.6]) { box(0.3, 0.16, 0.04, dx, 0.75, 2.22, '#ffe9a8', true); box(0.3, 0.14, 0.04, dx, 0.8, -2.22, '#c0392b', true); }
  const tyre = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14).rotateZ(Math.PI / 2), black = mat('#16171a');
  for (const dz of [-1.4, 1.4]) for (const dx of [-0.9, 0.9]) { const w = new THREE.Mesh(tyre, black); w.position.set(dx, 0.34, dz); g.add(w); }
  return g;
}

// game: { streetScene, streetBlocked(x, z, r), storefront(id), enterStoreById(id), sfx }; text(key); toast(msg); onBoard(): called as I get in.
export function createJewelStreet(game, text, toast, onBoard) {
  let group = null, van = null, ring = null, at = null, tt = 0, called = 0, k = 0, busy = false;
  const spot = () => {
    const it = game.storefront(STORE);
    if (!it) return null;
    const ry = it.group.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
    const stop = vanStop({ door: it.door, fx, fz, blocked: game.streetBlocked, len: 4.5 * TAXI_K, wide: 2 * TAXI_K, gap: 2.3 * TAXI_K, drive: DRIVE, clear: CLEAR });
    return stop && { door: it.door, y: it.door.y || 0, ...stop };
  };
  function begin() {
    end();
    at = spot();
    if (!at) return;
    group = new THREE.Group();
    const yellow = new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, depthWrite: false });
    ring = new THREE.Mesh(new THREE.RingGeometry(0.5 * PEOPLE_K, 0.72 * PEOPLE_K, 32).rotateX(-Math.PI / 2), yellow);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.24 * PEOPLE_K, 20).rotateX(-Math.PI / 2), yellow);
    ring.position.set(at.mx, at.y + 0.04, at.mz); dot.position.copy(ring.position);
    van = vanModel();
    van.visible = false;
    van.scale.setScalar(TAXI_K);
    van.rotation.y = Math.atan2(-at.ux, -at.uz); // (its nose the way it drives, along the street)
    group.add(ring, dot, van);
    game.streetScene.add(group);
    tt = called = k = 0; busy = false;
  }
  function end() {
    if (!group) return;
    group.removeFromParent();
    group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    group = van = ring = at = null;
  }
  const dist = (p, x, z) => Math.hypot(p.x - x, p.z - z);
  function update(dt, p) {
    if (!group) return null;
    if (!tt && game.cam) game.cam.yaw = Math.atan2(p.x - at.mx, p.z - at.mz); // (out of the door: look at the mark)
    tt += dt;
    ring.material.opacity = 0.65 + 0.35 * Math.sin(tt * 4);
    if (!called && dist(p, at.mx, at.mz) < 7) { called = tt; van.visible = true; game.sfx?.door?.(); }
    if (called) {
      k = Math.min(1, k + dt / 2.6);
      const e = 1 - (1 - k) ** 3, far = (1 - e) * at.drive; // (eases in to a stop beside the mark)
      van.position.set(at.vx + at.ux * far, at.y, at.vz + at.uz * far);
    }
    return dist(p, at.door.x, at.door.z) > FAR ? 'far' : null;
  }
  function board() {
    if (busy) return;
    busy = true;
    const veil = document.createElement('div');
    veil.className = 'jw-ride';
    veil.textContent = '🚐';
    document.body.append(veil);
    game.sfx?.door?.();
    const lift = () => { veil.classList.add('out'); setTimeout(() => veil.remove(), 600); };
    setTimeout(() => { onBoard(lift); game.enterStoreById(STORE); }, 700);
    setTimeout(lift, 6000); // (whatever happens, the dark does not stay)
  }
  function action(p) {
    if (!group || dist(p, at.mx, at.mz) > 1.9 * PEOPLE_K) return null;
    return k < 0.98 ? { key: 'jw-wait', label: '🚐 …', run: () => toast('🚐 ' + text('ui.vanWait')) } : { key: 'jw-street-ride', label: '🚐 ' + text('ui.vanRide'), run: board };
  }
  return { begin, end, update, action, get shown() { return !!group; }, get mark() { return at ? [at.mx, at.mz] : null; }, get here() { return k >= 0.98; } };
}
