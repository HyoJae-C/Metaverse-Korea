// The taxi you call (game/taxi.js): an orange Seoul taxi drives up the
// nearest car road (core/taxi.js nearestCarRoad), stops by you, you get in,
// and it pulls away before the back-seat scene; at the other end it pulls
// in, you step out, and it drives off. On the street only; the people
// near see it too (the 'cab' code below); downloaded with the taxi code, never with the game.
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';
import { PEOPLE_K, TAXI_K } from '../core/world-scale.js';

const ARRIVE_S = 2.4, BOARD_S = 0.5, LEAVE_S = 1.6; // seconds: drive up, get in (or out), pull away
const IN_S = 1.4; // seconds to pull in at the drop-off
const FROM_M = 26, IN_M = 14, AWAY_M = 18; // metres it drives in from (pick-up, drop-off), and away

// A side profile [z, y] extruded across the car's width; arches cut over the
// wheels ([z, radius]). Along +z (the front).
function profile(pts, arches, width, mat) {
  const sh = new THREE.Shape();
  sh.moveTo(pts[0][0], pts[0][1]);
  for (const [z, y] of pts.slice(1)) sh.lineTo(z, y);
  for (const [z, r] of [...arches].sort((a, b) => b[0] - a[0])) {
    sh.lineTo(z + r, pts[0][1]);
    sh.absarc(z, pts[0][1] + 0.04, r, 0, Math.PI, false);
    sh.lineTo(z - r, pts[0][1]);
  }
  sh.lineTo(pts[0][0], pts[0][1]);
  const bevel = 0.06;
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.05, bevelSegments: 3, curveSegments: 12 });
  geo.translate(0, 0, -(width - bevel * 2) / 2);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}
// Words on a small canvas (the roof sign, the doors): one line, or two
// (a big one over a small one).
function label(lines, w, h, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = Math.round(256 * h / w);
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = fg;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  const [big, small] = [].concat(lines);
  const font = (px) => `800 ${px}px system-ui, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif`;
  x.font = font(Math.round(c.height * (small ? 0.46 : 0.62)));
  x.fillText(big, c.width / 2, c.height * (small ? 0.36 : 0.54));
  if (small) { x.font = font(Math.round(c.height * 0.24)); x.fillText(small, c.width / 2, c.height * 0.8); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !bg }));
}
// The driver at the wheel, seen through the windows (navy cap, like the
// back-seat scene's driver in public/assets/taxi/driver.svg).
const DRIVER_LOOK = { shirt: 'sky', pants: 'navy', hair: 'espresso', head: 'cap-black' };
// At Christmas (Seoul days 1 to 30 December) a Santa hat instead of the cap.
export function santaDriver(ms = Date.now()) {
  const d = new Date(ms + 9 * 3600e3);
  return d.getUTCMonth() === 11 && d.getUTCDate() <= 30;
}
// The Santa hat, in the chibi's head units (core/character.js addProp): a
// white fur band, a red cone flopping back (it has to fit under the roof)
// and a white pompom.
function santaHat() {
  const g = new THREE.Group();
  const red = new THREE.MeshLambertMaterial({ color: '#d8352f' }), white = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#6a6460' });
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.355, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.47), red);
  crown.position.set(0, 0.08, -0.01); // (over the beanie and its pompom)
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.045, 8, 22), white);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 0.1, -0.01);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 14, 1, true), red);
  cone.geometry.translate(0, 0.18, 0);
  cone.position.set(0, 0.34, -0.1);
  cone.rotation.x = -2.1; // (flopped back)
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), white);
  pom.position.set(0, 0.34 + 0.36 * Math.cos(2.1), -0.1 - 0.36 * Math.sin(2.1));
  g.add(crown, cone, band, pom);
  return g;
}
// Where the driver sits: the left front seat (Korea drives on the right).
// Smaller than a person on the street so the big chibi head fits under the roof.
export const DRIVER_SEAT = { x: 0.4, y: 0.37, z: 0.1, scale: 0.8 };

// An orange Seoul taxi (a plain four-door saloon): rounded body, tinted
// see-through windows with the driver inside, silver wheel covers, yellow number plates, a TAXI sign on the
// roof and 모두택시 / MODU TAXI on the front doors. About a real car's size: the
// street's people and shops are game size, not 1/4.
function buildTaxi(santa = false) {
  const g = new THREE.Group();
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const phong = (c) => new THREE.MeshPhongMaterial({ color: c, shininess: 70, specular: 0x555555 });
  const add = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; };
  const box = (sx, sy, sz, m, x, y, z) => add(new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m), x, y, z);
  const body = phong('#ee8a3c'), glass = new THREE.MeshPhongMaterial({ color: '#3a4f63', shininess: 90, specular: 0x777777, transparent: true, opacity: 0.38, depthWrite: false }), dark = lam('#24252b'), chrome = phong('#d9dde3');
  const W = 1.8;
  add(profile([[-2.2, 0.3], [-2.27, 0.56], [-2.18, 0.86], [-1.5, 0.95], [1.05, 0.95], [1.85, 0.83], [2.22, 0.64], [2.2, 0.3]], [[-1.35, 0.4], [1.35, 0.4]], W, body), 0, 0, 0);
  add(profile([[-1.5, 0.93], [-0.95, 1.56], [0.42, 1.58], [1.1, 0.93]], [], W - 0.22, glass), 0, 0, 0); // the windows
  box(W - 0.2, 0.06, 1.38, body, 0, 1.59, -0.22); // roof (high: the big chibi heads inside fit under it)
  for (const s of [-1, 1]) {
    box(0.03, 0.6, 0.12, body, s * (W / 2 - 0.105), 1.26, -0.2); // the pillar between the doors
    box(0.02, 0.58, 0.02, dark, s * (W / 2 + 0.002), 0.64, -0.2); // door seams
    box(0.02, 0.58, 0.02, dark, s * (W / 2 + 0.002), 0.64, 0.95);
    box(0.02, 0.58, 0.02, dark, s * (W / 2 + 0.002), 0.64, -1.35 + 0.42);
    box(0.06, 0.03, 0.14, chrome, s * (W / 2 + 0.01), 0.82, 0.55); // handles
    box(0.06, 0.03, 0.14, chrome, s * (W / 2 + 0.01), 0.82, -0.55);
    box(0.2, 0.1, 0.08, body, s * (W / 2 + 0.06), 1.02, 0.98); // mirrors
    box(0.36, 0.12, 0.05, phong('#fffbe6'), s * 0.6, 0.72, 2.2); // headlights
    box(0.42, 0.11, 0.05, phong('#e8392c'), s * 0.56, 0.76, -2.25); // tail lights
    const name = label(['모두택시', 'MODU TAXI'], 0.9, 0.34, null, '#ffffff');
    name.position.set(s * (W / 2 + 0.012), 0.64, 0.4);
    name.rotation.y = s * Math.PI / 2;
    g.add(name);
    for (const z of [-1.35, 1.35]) {
      const tyre = add(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18).rotateZ(Math.PI / 2), dark), s * 0.8, 0.34, z);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.02, 16).rotateZ(Math.PI / 2), chrome), s * (0.8 + 0.12), 0.34, z);
      tyre.userData.wheel = true;
    }
  }
  box(0.9, 0.16, 0.04, dark, 0, 0.52, 2.22); // grille
  box(1.86, 0.14, 0.12, dark, 0, 0.36, 2.2); // bumpers
  box(1.86, 0.14, 0.12, dark, 0, 0.36, -2.24);
  box(0.46, 0.13, 0.02, lam('#f2cf3a'), 0, 0.46, 2.27); // yellow plates (a taxi's)
  box(0.46, 0.13, 0.02, lam('#f2cf3a'), 0, 0.58, -2.29);
  // The roof sign.
  box(0.62, 0.2, 0.26, lam('#fff4c2'), 0, 1.72, -0.2);
  for (const s of [-1, 1]) {
    const sign = label(s > 0 ? '모두택시' : 'TAXI', 0.56, 0.16, '#fff4c2', '#e2621b'); // (모두택시 ahead, TAXI behind)
    sign.position.set(0, 1.72, -0.2 + s * 0.132);
    if (s < 0) sign.rotation.y = Math.PI;
    g.add(sign);
  }
  // Inside: the seats' headrests and the steering wheel, then the driver.
  const seat = lam('#3b3a40');
  box(W - 0.34, 0.02, 2.5, lam('#2e2d33'), 0, 1.015, -0.25); // the dark cabin floor and dashboard
  for (const x of [-0.4, 0.4]) box(0.34, 0.3, 0.12, seat, x, 1.2, -0.16); // front seats
  box(1.3, 0.26, 0.12, seat, 0, 1.12, -1.2); // the back seat
  const wheel = add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 6, 16), dark), DRIVER_SEAT.x, 1.0, 0.62);
  wheel.rotation.x = -0.5;
  const driver = createCharacter(santa ? { ...DRIVER_LOOK, head: 'beanie', hatColor: 'berry' } : DRIVER_LOOK);
  if (santa) driver.addProp('head', santaHat()); // (over a beanie, which tucks the hair in: core/model-pack.js HAT_CROWNS)
  g.userData.santa = santa;
  driver.root.userData.person = false; // (a part of the taxi, not a person culled when far)
  driver.root.position.set(DRIVER_SEAT.x, DRIVER_SEAT.y, DRIVER_SEAT.z);
  driver.root.scale.setScalar(DRIVER_SEAT.scale / PEOPLE_K); // (the street's own size is taken off again: the driver goes by the car)
  g.add(driver.root);
  g.userData.driver = driver;
  // A soft shadow under it.
  const sh = add(new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })), 0, 0.02, 0);
  sh.rotation.x = -Math.PI / 2;
  g.scale.setScalar(TAXI_K);
  return g;
}

const easeOut = (t) => 1 - (1 - t) ** 3;
const easeIn = (t) => t ** 2;

// Cars not driving now (one each for you and anyone near calling one).
const spare = [];
function takeCar() {
  const santa = santaDriver();
  const car = spare.pop();
  return car && car.userData.santa === santa ? car : buildTaxi(santa); // (a car from before Christmas ended is dropped)
}

// Where it stops (your side of the road, a little in from its edge, never on
// top of you) and which way along the road it drives (toward you: it comes
// from the way you look; else from behind you).
export function stopPoint(road, p, ry, towardYou) {
  let nx = p.x - road.x, nz = p.z - road.z;
  const nl = Math.hypot(nx, nz);
  if (nl > 0.01) { nx /= nl; nz /= nl; } else { nx = -road.uz; nz = road.ux; }
  const kerb = Math.min(road.w / 2 - 1.3 * PEOPLE_K, nl - 1.7 * PEOPLE_K); // (1.7 m to your side)
  let ux = road.ux, uz = road.uz;
  const lookAlong = ux * Math.sin(ry) + uz * Math.cos(ry) > 0;
  if (lookAlong === towardYou) { ux = -ux; uz = -uz; }
  return { sx: road.x + nx * kerb, sz: road.z + nz * kerb, ux, uz };
}

// Shared with the people near (the "cab" field of your sent state, read in
// game/taxi.js): '1:<sx>:<sz>:<ux>:<uz>' it is coming for you, '2' you are
// in it, '3:…' it is dropping you off. Places in decimetres, the way in
// hundredths.
export const cabCode = (kind, at) => (at ? [kind, Math.round(at.sx * 10), Math.round(at.sz * 10), Math.round(at.ux * 100), Math.round(at.uz * 100)].join(':') : String(kind));
export function parseCab(code) {
  const m = /^([123])(?::(-?\d{1,7}):(-?\d{1,7}):(-?\d{1,3}):(-?\d{1,3}))?$/.exec(String(code ?? ''));
  if (!m) return null;
  const kind = Number(m[1]);
  if (!m[2]) return kind === 2 ? { kind } : null;
  const ux = Number(m[4]) / 100, uz = Number(m[5]) / 100, l = Math.hypot(ux, uz) || 1;
  return { kind, at: { sx: Number(m[2]) / 10, sz: Number(m[3]) / 10, ux: ux / l, uz: uz / l } };
}

// One drive. at: { sx, sz, ux, uz } where it stops and which way it goes.
// Pick-up (dropOff false): it drives up, stops, hide() (someone gets in), it
// pulls away, done(). Drop-off: it pulls in, stops, show() (someone gets
// out), it drives off, done(). watch(): the person turns to see it come.
// Returns stop().
export function driveTaxi({ scene, at, y = 0, dropOff = false, hide, show, keysClear, watch, done }) {
  const car = takeCar();
  const { sx, sz, ux, uz } = at;
  const inM = dropOff ? IN_M : FROM_M, inS = dropOff ? IN_S : ARRIVE_S;
  car.rotation.y = Math.atan2(ux, uz);
  car.position.set(sx - ux * inM, y, sz - uz * inM);
  scene.add(car);
  const t0 = performance.now();
  let raf = 0, over = false, swapped = false, last = t0;
  const stop = () => { if (over) return false; over = true; cancelAnimationFrame(raf); scene.remove(car); spare.push(car); return true; };
  const step = () => {
    if (over) return;
    const now = performance.now(), s = (now - t0) / 1000;
    try { car.userData.driver.animate(Math.min(0.1, (now - last) / 1000), 0, true); } catch { /* (the driver is only a look: never stop the drive) */ } // seated at the wheel
    last = now;
    if (s < inS) {
      keysClear?.();
      const k = easeOut(s / inS);
      car.position.set(sx - ux * inM * (1 - k), y, sz - uz * inM * (1 - k));
      if (!dropOff) watch?.(sx, sz);
    } else if (s < inS + BOARD_S) {
      car.position.set(sx, y, sz);
      if (s > inS + BOARD_S * 0.5 && !swapped) { swapped = true; (dropOff ? show : hide)?.(); } // out you get / in you get
      if (!swapped) keysClear?.();
    } else if (s < inS + BOARD_S + LEAVE_S) {
      if (!swapped) { swapped = true; (dropOff ? show : hide)?.(); }
      if (!dropOff) keysClear?.();
      const k = easeIn((s - inS - BOARD_S) / LEAVE_S);
      car.position.set(sx + ux * AWAY_M * k, y, sz + uz * AWAY_M * k);
    } else {
      // (A long frame, as the drop-off loads or the tab was hidden, can jump
      // past getting in or out: do it now, or the person stays hidden.)
      if (!swapped) { swapped = true; (dropOff ? show : hide)?.(); }
      if (stop()) done?.();
      return;
    }
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return stop;
}

// Your own taxi: where it stops by you, and you hiding and showing (your
// name over your head too). Returns { at, stop(), restore() }.
export function playTaxi({ scene, me, tag, road, keysClear, dropOff = false, done }) {
  const p = me.root.position;
  const at = stopPoint(road, p, me.root.rotation.y, !dropOff);
  const wasVisible = dropOff ? true : me.root.visible;
  const hide = () => { me.root.visible = false; if (tag) tag.style.visibility = 'hidden'; };
  const show = () => { me.root.visible = wasVisible; if (tag) tag.style.visibility = ''; };
  if (dropOff) hide();
  const stop = driveTaxi({ scene, at, y: p.y, dropOff, hide, show, keysClear, done,
    watch: (sx, sz) => { me.root.rotation.y = Math.atan2(sx - p.x, sz - p.z); } });
  return { at, stop: () => { stop(); show(); }, restore: show };
}
