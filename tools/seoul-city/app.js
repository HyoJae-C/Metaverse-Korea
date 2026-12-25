// The Seoul-wide test ride: the whole city from src/game/seoul-city.js, a
// rider on the game's own bike and character, and numbers for deciding.
import * as THREE from 'three';
import { createSeoulCity, PHONE_CITY } from '../../src/game/seoul-city.js';
import { createCharacter } from '../../src/core/character.js';
import { toGame } from '../../src/core/seoul-grid.js';
import { BIKE_MS } from '../../src/core/trip-times.js';

const PLACES = [
  ['성수역', 37.5438, 127.0572], ['서울숲', 37.5444, 127.0374], ['광화문', 37.5759, 126.9769], ['서울역', 37.5547, 126.9707],
  ['남산', 37.5512, 126.9882], ['홍대입구', 37.5572, 126.9245], ['여의도', 37.5216, 126.9243], ['강남역', 37.4979, 127.0276],
  ['잠실', 37.5126, 127.1025], ['반포대교', 37.5148, 126.9963], ['북한산 우이', 37.6585, 127.0118], ['구로', 37.4954, 126.8875],
];
const SIZES = [[1, '지금 (100%)'], [0.8, '80%'], [0.65, '65%'], [0.5, '50%'], [0.47, '47% (실물 33%)'], [0.36, '36% (실물 1/4)'], [0.33, '33%']];

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
const phone = matchMedia('(pointer:coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3ff);
scene.fog = new THREE.Fog(0xbfe3ff, 250, 800);
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2600);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b1a2, 1.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(-0.5, 1, 0.35);
scene.add(sun);

const params = new URLSearchParams(location.search);
// Light mode: what a phone would get in the game (?lite=1 or 0 to force it).
const lite = params.has('lite') ? params.get('lite') !== '0' : phone;
const city = createSeoulCity({ scene, base: './city/', lowSpec: phone, ...(lite ? PHONE_CITY : {}) });
if (lite) scene.fog = new THREE.Fog(0xbfe3ff, 150, 430);
document.getElementById('lite').checked = lite;
document.getElementById('lite').addEventListener('change', (e) => {
  const q = new URLSearchParams(location.search);
  q.set('lite', e.target.checked ? 1 : 0); q.set('at', `${me.x.toFixed(0)},${me.z.toFixed(0)}`); q.set('size', size);
  if (document.getElementById('quarter').checked) q.set('quarter', 1); else q.set('quarter', 0);
  location.search = q;
});

// The rider.
const rider = createCharacter({});
rider.setBike(true, { type: 'bike', tier: 0, color: '#3fb59a', pattern: null });
scene.add(rider.root);
let size = +(params.get('size') || 0.47), camFollow = true;
const me = { x: 0, z: 0, y: 5, h: Math.PI * 0.75, v: 0 };
const keys = new Set();
let yawOff = 0, pitch = +(params.get('pitch') || 0.32), zoom = +(params.get('zoom') || 1), dragging = null, turbo = false;

addEventListener('keydown', (e) => { keys.add(e.code); if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') turbo = true; });
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') turbo = false; });
canvas.addEventListener('pointerdown', (e) => { dragging = [e.clientX, e.clientY, yawOff, pitch]; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  yawOff = dragging[2] - (e.clientX - dragging[0]) * 0.006;
  pitch = Math.min(1.3, Math.max(0.05, dragging[3] + (e.clientY - dragging[1]) * 0.004));
});
canvas.addEventListener('pointerup', () => { dragging = null; });
const hold = (id, code) => {
  const b = document.getElementById(id);
  // (iPhone: holding a button must not open the copy menu)
  for (const ev of ['touchstart', 'contextmenu', 'selectstart']) b.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); if (code === 'T') turbo = !turbo; else keys.add(code); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => keys.delete(code));
};
hold('bl', 'ArrowLeft'); hold('br', 'ArrowRight'); hold('bgo', 'ArrowUp'); hold('bt', 'T');

function goTo(x, z) { me.x = x; me.z = z; me.v = 0; me.y = null; me.place = true; city.update(x, z); }
const placesEl = document.getElementById('places');
for (const [name, lat, lon] of PLACES) {
  const b = document.createElement('button');
  b.textContent = name;
  b.addEventListener('click', () => { const [x, z] = toGame(lat, lon); goTo(x, z); });
  placesEl.append(b);
}
const sizesEl = document.getElementById('sizes');
for (const [s, label] of SIZES) {
  const b = document.createElement('button');
  b.textContent = label;
  b.className = s === size ? 'on' : '';
  b.addEventListener('click', () => { size = s; for (const x of sizesEl.querySelectorAll('button')) x.className = x === b ? 'on' : ''; });
  sizesEl.append(b);
}
document.getElementById('fold').addEventListener('click', (e) => { const m = document.getElementById('more'); const hide = m.style.display !== 'none'; m.style.display = hide ? 'none' : ''; e.target.textContent = hide ? '펴기' : '접기'; });
if (phone) document.getElementById('fold').click();
document.getElementById('quarter').addEventListener('change', (e) => { city.setQuarter(e.target.checked); me.y = null; });
if (params.get('quarter') !== '0') { document.getElementById('quarter').checked = true; city.setQuarter(true); }
document.getElementById('camfollow').addEventListener('change', (e) => { camFollow = e.target.checked; });

// Minimap: the Seoul tiles, darker where there are more buildings.
const map = document.getElementById('map'), mg = map.getContext('2d');
let mapView = null;
function drawMap() {
  const ix = city.index;
  if (!ix) return;
  const T = ix.tile;
  if (!mapView) {
    const xs = ix.tiles.map((t) => t[0]), zs = ix.tiles.map((t) => t[1]);
    const x0 = Math.min(...xs) * T, z0 = Math.min(...zs) * T, x1 = (Math.max(...xs) + 1) * T, z1 = (Math.max(...zs) + 1) * T;
    const k = Math.min(map.width / (x1 - x0), map.height / (z1 - z0));
    mapView = { x0, z0, k };
  }
  const { x0, z0, k } = mapView;
  mg.clearRect(0, 0, map.width, map.height);
  for (const [tx, tz, nb] of ix.tiles) {
    const a = Math.min(1, nb / 15000);
    mg.fillStyle = `rgb(${230 - a * 120},${226 - a * 120},${214 - a * 100})`;
    mg.fillRect((tx * T - x0) * k, (tz * T - z0) * k, T * k - 1, T * k - 1);
  }
  for (const t of city.tiles.values()) {
    mg.strokeStyle = t.state === 'ready' ? '#1d4ed8' : '#f59e0b'; mg.lineWidth = 2;
    mg.strokeRect((t.x0 - x0) * k + 1, (t.z0 - z0) * k + 1, T * k - 3, T * k - 3);
  }
  mg.fillStyle = '#e11d48';
  mg.beginPath(); mg.arc((me.x - x0) * k, (me.z - z0) * k, 6, 0, 7); mg.fill();
}
map.addEventListener('click', (e) => {
  if (!mapView) return;
  const r = map.getBoundingClientRect();
  goTo((e.clientX - r.left) / r.width * map.width / mapView.k + mapView.x0, (e.clientY - r.top) / r.height * map.height / mapView.k + mapView.z0);
});

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// The phone test: is it this page that is slow, or does the phone hold every
// page to 30? Frames with nothing drawn give the phone's own limit; then the
// scene once, twice and three times over in each frame. If the picture drawn
// twice still reaches the limit, half the phone is free. Two places in turn.
const test = (() => {
  const STEPS = [[0, '아무것도 안 그림'], [1, '보통'], [2, '2배'], [3, '3배']], WHERE = ['성수역', '홍대입구'], SECS = 3;
  const btn = document.getElementById('test'), out = document.getElementById('testout');
  let on = null;
  btn.addEventListener('click', () => { if (on) return; on = { where: -1, lines: [] }; out.hidden = false; next(); });
  function next() {
    if (++on.where >= WHERE.length) { out.textContent = `측정 끝 (화면 ${canvas.width}×${canvas.height})\n${on.lines.join('\n')}\n이 화면을 캡처해서 보내 줘`; on = null; return; }
    on.step = -1; on.t0 = null; on.row = [];
    const p = PLACES.find((q) => q[0] === WHERE[on.where]);
    goTo(...toGame(p[1], p[2]));
  }
  return {
    get on() { return !!on; },
    draw(now, render) {
      if (!on) return render();
      if (on.step < 0) { // wait for the tiles, then two seconds more
        render();
        out.textContent = `${WHERE[on.where]} 재는 중… 화면을 그대로 두면 돼 (모두 30초쯤)`;
        if (city.pending()) on.t0 = null; else if (on.t0 == null) on.t0 = now; else if (now - on.t0 > 2000) { on.step = 0; on.t0 = now; on.n = 0; }
        return;
      }
      for (let i = 0; i < STEPS[on.step][0]; i++) render();
      // (the first half second of each step is left out)
      if (now - on.t0 < 500) { on.from = now; on.n = 0; return; }
      on.n++;
      if (now - on.from < SECS * 1000) return;
      on.row.push(`${STEPS[on.step][1]} ${(on.n * 1000 / (now - on.from)).toFixed(0)}`);
      on.t0 = now;
      if (++on.step >= STEPS.length) { on.lines.push(`${WHERE[on.where]}: ${on.row.join(' · ')}`); next(); }
    },
  };
})();

// Numbers.
const nums = document.getElementById('nums');
const frames = [];
let last = performance.now(), worst = 0, hudT = 0;
window.__city = { camera, setView: (p, z, y) => { pitch = p; zoom = z; if (y != null) yawOff = y; }, keys, city, me, renderer, frames, goTo, setQuarter: (on) => city.setQuarter(on), setSize: (s) => { size = s; for (const b of sizesEl.querySelectorAll('button')) b.className = b.textContent.startsWith(Math.round(s * 100) + '%') || (s === 1 && b.textContent.includes('100')) ? 'on' : ''; } };

city.ready.then((ix) => {
  document.getElementById('creditfull').textContent = 'Map data ' + ix.credit;
  document.getElementById('credit').open = innerWidth > 520;
  const [x, z] = params.has('at') ? params.get('at').split(',').map(Number) : toGame(37.5438, 127.0572);
  goTo(x, z);
  document.getElementById('load').style.opacity = 0;
});

let camReach = 1, camPitch = pitch;
function tick(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  frames.push(dt * 1000); if (frames.length > 600) frames.shift();
  // ride
  const up = keys.has('KeyW') || keys.has('ArrowUp'), down = keys.has('KeyS') || keys.has('ArrowDown');
  const left = keys.has('KeyA') || keys.has('ArrowLeft'), right = keys.has('KeyD') || keys.has('ArrowRight');
  const top = BIKE_MS * (turbo ? 4 : 1);
  if (up) me.v = Math.min(top, me.v + top * 0.9 * dt); else if (down) me.v = Math.max(0, me.v - BIKE_MS * 2.5 * dt); else me.v = Math.max(0, me.v - BIKE_MS * 0.35 * dt);
  if (me.v > top) me.v = Math.max(top, me.v - BIKE_MS * 2 * dt);
  const turn = (left ? 1 : 0) - (right ? 1 : 0);
  me.h += turn * dt * 1.9;
  if (turn && !dragging) yawOff *= 0.9;
  // buildings stop the bike (slide along the wall); a rider already inside one rides out
  const nx = me.x + Math.sin(me.h) * me.v * dt, nz = me.z + Math.cos(me.h) * me.v * dt;
  const solid = (x, z) => city.roofAt(x, z) > (me.y ?? 0) + 0.6;
  if (solid(me.x, me.z) || !solid(nx, nz)) { me.x = nx; me.z = nz; if (me.v > 4) me.side = 0; }
  else { // along the wall: only the speed that goes that way, and the bike turns to it
    const wx = me.x, wz = me.z;
    if (!solid(nx, me.z)) me.x = nx; else if (!solid(me.x, nz)) me.z = nz;
    const dx = me.x - wx, dz = me.z - wz;
    me.v = dt ? Math.hypot(dx, dz) / dt : 0;
    if (me.v < 1 && up) { // head on: turn to the side with more room
      const run = (h) => { let d = 0; while (d < 15 && !solid(me.x + Math.sin(h) * (d + 0.5), me.z + Math.cos(h) * (d + 0.5))) d += 0.5; return d; };
      if (!me.side) me.side = run(me.h + 0.9) + run(me.h + 1.6) >= run(me.h - 0.9) + run(me.h - 1.6) ? 1 : -1;
      me.h += me.side * dt * 2.5;
    } else if (me.v > 0.5) { const to = Math.atan2(dx, dz) - me.h; me.h += Math.atan2(Math.sin(to), Math.cos(to)) * Math.min(1, dt * 6); }
  }
  city.update(me.x, me.z);
  // (after a jump: the nearest spot with room round it, looking down the longest open way)
  if (me.place && city.heightAt(me.x, me.z) != null && !city.pending()) {
    me.place = false;
    const open = (x, z) => { const gh = city.heightAt(x, z); return gh != null && city.roofAt(x, z) <= gh + 0.6; };
    const room = (x, z, m) => { for (let d = m; d > 0; d -= 3) for (let a = 0; a < 12; a++) if (!open(x + Math.cos(a * 0.524) * d, z + Math.sin(a * 0.524) * d)) return false; return open(x, z); };
    found: for (const [m, R] of [[8, 45], [6, 80], [3, 160]]) for (let r = 0; r < R; r += 3) for (let a = 0; a < (r ? 24 : 1); a++) {
      const x = me.x + Math.cos(a / 24 * 6.283) * r, z = me.z + Math.sin(a / 24 * 6.283) * r;
      if (room(x, z, m)) { me.x = x; me.z = z; me.y = null; break found; }
    }
    let far = 0;
    for (let a = 0; a < 24; a++) {
      const h = a / 24 * 6.283; let d = 0;
      while (d < 120 && open(me.x + Math.sin(h) * d, me.z + Math.cos(h) * d)) d += 3;
      let back = 0;
      while (back < 9 && open(me.x - Math.sin(h) * back, me.z - Math.cos(h) * back)) back += 3;
      if (back >= 9 && d > far) { far = d; me.h = h; }
    }
    yawOff = 0;
  }
  const g = city.heightAt(me.x, me.z);
  if (g != null) me.y = me.y == null ? g : me.y + (g - me.y) * Math.min(1, dt * 14);
  const y = me.y ?? 0;
  rider.root.position.set(me.x, y, me.z);
  rider.root.rotation.y = me.h;
  rider.root.scale.setScalar(size);
  rider.animate(dt, me.v / BIKE_MS, false);
  // camera: behind and above; pulled in with the rider's size so the rider fills the screen the same
  const k = camFollow ? size : 1;
  const dist = 7.5 * k * zoom * (turbo && me.v > BIKE_MS ? 1.6 : 1);
  const yaw = me.h + Math.PI + yawOff, eyeY = y + 1.1 * k;
  // How far back (0..1 of dist) the camera can go at pitch p before a wall or a slope.
  const clear = (p) => {
    const cx = Math.sin(yaw) * Math.cos(p) * dist, cz = Math.cos(yaw) * Math.cos(p) * dist, cy = Math.sin(p) * dist;
    const n = Math.max(8, Math.ceil(dist / 0.25));
    for (let i = 1; i <= n; i++) {
      const f = i / n, px = me.x + cx * f, pz = me.z + cz * f, py = eyeY + cy * f;
      if (city.roofAt(px, pz) > py - 0.15 || (city.heightAt(px, pz) ?? -1e9) > py - 0.15) return (i - 1) / n;
    }
    return 1;
  };
  // A wall or a hillside close behind: look down from higher up instead of from inside the rider's hair.
  let p = pitch, reach = clear(p);
  for (let q = pitch + 0.1; reach < 0.75 && q <= 1.25; q += 0.1) { const r = clear(q); if (r > reach + 0.05) { reach = r; p = q; } }
  camPitch += (p - camPitch) * Math.min(1, dt * (dragging ? 20 : 5));
  reach = Math.max(0.35, Math.min(reach, Math.max(0.35, clear(camPitch))));
  camReach = reach < camReach ? camReach + (reach - camReach) * Math.min(1, dt * 15) : camReach + (reach - camReach) * Math.min(1, dt * 2.5);
  const d = dist * camReach;
  camera.position.set(me.x + Math.sin(yaw) * Math.cos(camPitch) * d, eyeY + Math.sin(camPitch) * d, me.z + Math.cos(yaw) * Math.cos(camPitch) * d);
  camera.lookAt(me.x, y + 1.1 * k, me.z);
  test.draw(now, () => renderer.render(scene, camera));
  if (now - hudT > 500) {
    hudT = now;
    const recent = frames.slice(-120), avg = recent.reduce((a, b) => a + b, 0) / recent.length;
    worst = Math.max(...recent);
    const info = renderer.info.render, mem = renderer.info.memory, s = city.stats;
    nums.textContent =
      `FPS ${(1000 / avg).toFixed(0)} · 가장 긴 프레임 ${worst.toFixed(0)} ms\n` +
      `그리기 ${info.calls} · 삼각형 ${(info.triangles / 1000).toFixed(0)}k\n` +
      `타일 ${s.loaded}장 (대기 ${city.pending()}) · 받은 양 ${(s.bytes / 1048576).toFixed(1)} MB\n` +
      `건물 ${s.buildings.toLocaleString()}채 · 도로 ${s.roads.toLocaleString()}줄\n` +
      `속도 ${(me.v * 3.6).toFixed(0)} km/h (게임) · 위치 ${me.x.toFixed(0)}, ${me.z.toFixed(0)}`;
    drawMap();
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
