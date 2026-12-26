// The light switch by a home's door (Yozi 2026-11-28) and the home's own
// ceiling light (Yozi 2026-12-06: every home comes with a plain one). The
// switch turns the room's lights off and on; lamps and chandeliers keep
// glowing in the dark, so a switched-off room shows them. The ceiling light
// is a round flush light in the middle of the ceiling: it glows while the
// room's lights are on and goes grey when they're off. It casts no light of
// its own (a new light would make every material rebuild on a phone): the
// room's lights are what it switches. A chandelier hung near the middle
// takes its place. The switch is the owner's (kept in mk.homeLight); a
// visitor sees the room as the owner has it (Yozi 2026-12-06: 'hv:lt' in
// game/home-visits.js) and can't switch it.
// Lamps light what's round them (Yozi 2026-12-06): with the room's lights
// off, each lamp that is on lights its own reach (REACH), so a stand lamp by
// the sofa is enough to see by. Four real lights at most, made once when the
// home opens and kept at zero while the room's lights are on (the count
// never changes, so nothing is rebuilt when one comes on).
import * as THREE from 'three';
import { hangs, isLamp } from '../core/furniture.js';
import { coverKind, windowOf } from '../core/window-covers.js';
import { t } from '../core/i18n.js';

const KEY = 'mk.homeLight';
const DARK = 0.05; // how much of the room's light is left
// How far a lamp's light reaches, in metres, and how high its light is.
const TALL = new Set(['lamp', 'lamp-hanji', 'lamp-corong', 'lamp-arc', 'lamp-string', 'f-pocha']);
const SIGN = new Set(['lamp-neon-heart', 'lamp-neon-hi', 'lamp-star', 'lamp-candle', 'lamp-xneon-merry', 'lamp-xneon-tree', 'lamp-xneon-snow']);
export const lampReach = (id) => (!isLamp(id) ? 0 : hangs(id) ? 5.5 : TALL.has(id) ? 4 : SIGN.has(id) ? 2 : 2.8);
const lampHeight = (it, h) => (hangs(it.id) ? h - 0.8 : (it.y || 0) + (TALL.has(it.id) ? 1.4 : 0.6));
const POOL = 4, LAMP_POWER = 1.6;
// A home's lights at their day strength (core/interior.js, core/home-view.js), and how much of it the ceiling light gives at night.
const FULL = { HemisphereLight: { v: 1.7, c: '#fff6e8' }, AmbientLight: { v: 0.6, c: '#fff0e0' }, PointLight: { v: 25 } };
const LIT = 0.92;
const NIGHT = new THREE.Color('#14161f');
const ON = new THREE.Color('#fff8e8'), OFF = new THREE.Color('#9a9890');

export function createHomeLights() {
  let room = null; // { scene, lights: [{ l, i, c }], dims, plate, ceiling, glass }
  let dark = false;
  try { dark = localStorage.getItem(KEY) === 'off'; } catch { /* storage blocked */ }

  // Where the switch is: on the wall beside the door, at hand height.
  const switchAt = () => room && { x: room.exit.x + 2.1, z: room.dims.d / 2 - 0.03 }; // (far enough from the door that its Exit button doesn't come first)

  function open(built, guest) {
    close();
    const lights = built.scene.children.filter((o) => o.isLight).map((l) => ({ l, i: l.intensity, w: l.intensity, c: l.color.clone() })); // (i, c: what the room gives it, w: what I last set)
    const bg = built.scene.background?.isColor ? built.scene.background.clone() : null, fog = built.scene.fog?.color?.clone() || null; // (no ceiling: the sky over the walls is the background)
    room = { bg, fog, scene: built.scene, lights, dims: built.room, exit: built.exit || { x: 0 }, guest, hostDark: false };
    // The switch: a cream plate with a rocker button, a dark frame round it
    // so it shows on a pale wall, and a little amber light over it. Unlit
    // materials: it is found in the dark too (Yozi 2026-12-06: it was hard to see).
    const plate = new THREE.Group();
    const unlit = (c) => new THREE.MeshBasicMaterial({ color: c });
    const piece = (w, h, d, c, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), unlit(c)); m.position.set(0, y, z); plate.add(m); return m; };
    piece(0.3, 0.36, 0.015, '#6a5a48'); // the frame
    piece(0.26, 0.32, 0.02, '#fbf6ea', 0, 0.004); // the plate
    piece(0.12, 0.18, 0.02, '#e2d8c4', -0.03, 0.016); // the rocker
    room.lamp = piece(0.05, 0.05, 0.02, '#ffb347', 0.115, 0.016); // its light: amber when the room is lit, bright when it is dark
    const s = switchAt();
    plate.position.set(s.x, 1.2, s.z);
    plate.rotation.y = Math.PI; // (facing into the room)
    built.scene.add(plate);
    room.plate = plate;
    // The ceiling light: a white rim and a frosted dome, flush with the ceiling.
    const h = built.room?.h || 3.6, ceiling = new THREE.Group();
    ceiling.name = 'ceiling-light';
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 24), new THREE.MeshLambertMaterial({ color: '#f4f2ee' }));
    rim.position.y = -0.015;
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 0.32, 1), new THREE.MeshBasicMaterial({ color: ON.clone() }));
    glass.position.y = -0.03;
    ceiling.add(rim, glass);
    ceiling.position.set(0, h, 0);
    built.scene.add(ceiling);
    room.ceiling = ceiling; room.glass = glass;
    room.pool = Array.from({ length: POOL }, () => { const l = new THREE.PointLight(0xffd9a8, 0, 1); built.scene.add(l); return l; });
    room.lit = [];
    apply();
  }
  function close() {
    if (!room) return;
    if (room.plate) { room.plate.removeFromParent(); room.plate.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
    for (const n of [0, 1]) { const patch = room.scene.getObjectByName('window-light-' + n); if (patch) patch.visible = true; }
    for (const l of room.pool) { l.removeFromParent(); l.dispose(); }
    if (room.ceiling) { room.ceiling.removeFromParent(); room.ceiling.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); }
    for (const o of room.lights) { o.l.intensity = o.i; o.l.color.copy(o.c); }
    if (room.bg) room.scene.background.copy(room.bg);
    if (room.fog) room.scene.fog.color.copy(room.fog);
    room = null;
  }
  // After the furniture is (re)built: a chandelier near the middle hides the ceiling light.
  function refresh(items) {
    if (!room?.ceiling) return;
    room.ceiling.visible = !items.some((it) => hangs(it.id) && Math.hypot(it.x, it.z) < 0.9);
    // A closed blind or curtain takes its window's light off the floor.
    for (const n of [0, 1]) { const patch = room.scene.getObjectByName('window-light-' + n); if (patch) patch.visible = !items.some((it) => coverKind(it.id) && !it.off && windowOf(it, room.dims) === n); }
    // The lamps that are on, the farthest-reaching first (the pool holds four).
    room.lit = items.filter((it) => isLamp(it.id) && !it.off).sort((a, b) => lampReach(b.id) - lampReach(a.id)).slice(0, POOL);
    apply();
  }
  const isDark = () => (room?.guest ? room.hostDark : dark);
  // In someone else's home: how its owner has the lights.
  function show(d) { if (room?.guest && room.hostDark !== !!d) { room.hostDark = !!d; apply(); } }
  function apply() {
    if (!room) return;
    const k = isDark() ? DARK : 1;
    // Lights on: the room is as bright at night as by day (Yozi 2026-12-06:
    // "dark at night even with the light on"). The room's own night look
    // (core/home-view.js: dim and blue, from the city) is what is left when
    // they are off. Each light is brought up to FULL of its day strength, warm.
    for (const o of room.lights) {
      const full = FULL[o.l.type], lit = k === 1 && full && o.i < full.v * LIT;
      o.l.intensity = o.w = lit ? full.v * LIT : o.i * k;
      if (lit && full.c) o.l.color.set(full.c); else o.l.color.copy(o.c);
    }
    room.lamp?.material.color.set(k < 1 ? '#ffd9a0' : '#ffb347');
    if (room.bg) room.scene.background.copy(room.bg).lerp(NIGHT, k < 1 ? 0.88 : 0);
    if (room.fog) room.scene.fog.color.copy(room.fog).lerp(NIGHT, k < 1 ? 0.88 : 0);
    room.glass?.material.color.copy(k < 1 ? OFF : ON);
    const h = room.dims?.h || 3.6;
    room.pool.forEach((l, i) => {
      const it = room.lit[i];
      if (!it || k === 1) { l.intensity = 0; return; }
      const r = lampReach(it.id);
      l.distance = r; l.intensity = r * LAMP_POWER;
      l.position.set(it.x, lampHeight(it, h), it.z);
    });
  }
  // The room changes its own lights with the hour (core/home-view.js: day
  // through the windows, dimmer at night): what it sets is the new full
  // brightness, and the switch's share of it is put back. And a lamp being
  // carried takes its light along.
  function tick() {
    if (!room) return;
    let moved = false;
    for (const o of room.lights) if (o.l.intensity !== o.w) { o.i = o.l.intensity; o.c.copy(o.l.color); moved = true; }
    if (moved) apply();
    if (!isDark()) return;
    const h = room.dims?.h || 3.6;
    room.pool.forEach((l, i) => { const it = room.lit[i]; if (it) l.position.set(it.x, lampHeight(it, h), it.z); });
  }
  // The switch's choice, standing by it in my own home (not in someone else's).
  function acts(p, run) {
    const s = switchAt();
    if (!room || room.guest || Math.hypot(p.x - s.x, p.z - (s.z - 0.6)) > 1.4) return [];
    return [{ key: 'room-light:' + dark, label: (dark ? '💡 ' + t('home.roomLightOn') : '🌙 ' + t('home.roomLightOff')),
      run: () => { dark = !dark; try { localStorage.setItem(KEY, dark ? 'off' : 'on'); } catch { /* storage blocked */ } apply(); run(); } }];
  }
  return { open, close, refresh, tick, acts, show, get dark() { return isDark(); }, get lampLights() { return room ? room.pool.filter((l) => l.intensity > 0).map((l) => ({ x: l.position.x, y: l.position.y, z: l.position.z, reach: l.distance })) : []; }, get ceilingShown() { return !!room?.ceiling?.visible; } };
}
