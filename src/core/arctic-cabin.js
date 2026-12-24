// MODU AIR's cabin (Yozi 12-23 "비행기 안에서 대기하는 것도 있어?", "친구들이랑
// 같이 탈 수도 있잖아, 같이 보이게 하면 더 좋고"): a room between gate N1 and
// Rovaniemi, so friends who board see each other, sit side by side and chat.
// Nose to +z, two seats either side of the aisle, round-cornered windows with
// the world outside: the apron or the snowy field at the gate, then clouds,
// stars and the aurora sliding by. The play is game/arctic-flight.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch } from './cathedral-hall.js';
import { canvasTex } from './three-kit.js';

export const ROOM_CABIN = { w: 6.2, d: 17, h: 3.1 };
export const PITCH = 1.55, ROWS = 8, AISLE = 1.25, WINDOW = 2.2; // rows, and the seats' x
const rowZ = (i) => -5.6 + i * PITCH;
const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';

// The seats, front row first: { x, z, row, side, window }.
export const CABIN_SEATS = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i).flatMap((row) => [-1, 1].flatMap((side) => [WINDOW, AISLE].map((x) => ({ x: side * x, z: rowZ(row), row, side, window: x === WINDOW }))));
// The other passengers' seats (nobody else sits there).
export const FILLED = [3, 8, 18, 29].map((i) => CABIN_SEATS[i]);
// Which seat is yours: next to someone already aboard if there is room
// (`people`: [{x, z}] on board), else a window seat nobody has.
export function pickSeat(people, rnd = Math.random) {
  const has = (s) => people.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 0.55);
  const free = CABIN_SEATS.filter((s) => !has(s) && !FILLED.includes(s));
  const beside = free.find((s) => people.some((q) => Math.sign(q.x) === s.side && Math.abs(q.z - s.z) < 0.6 && Math.abs(q.x) > 0.8));
  if (beside) return beside;
  const w = free.filter((s) => s.window);
  return (w.length ? w : free)[Math.floor(rnd() * (w.length || free.length))] || null;
}

function windowWall(d, h, holes) {
  const s = new THREE.Shape();
  s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(d / 2, h); s.lineTo(-d / 2, h); s.closePath();
  for (const [z, y, w2, h2, r] of holes) {
    const p = new THREE.Path(), a = z - w2, b = z + w2, c = y - h2, e = y + h2;
    p.moveTo(a + r, c); p.lineTo(b - r, c); p.quadraticCurveTo(b, c, b, c + r); p.lineTo(b, e - r); p.quadraticCurveTo(b, e, b - r, e);
    p.lineTo(a + r, e); p.quadraticCurveTo(a, e, a, e - r); p.lineTo(a, c + r); p.quadraticCurveTo(a, c, a + r, c);
    s.holes.push(p);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 3 });
}

export function buildCabin(store, aurora, ROOM = ROOM_CABIN) {
  const { w, d, h } = ROOM, homeward = !!store.homeward;
  const scene = new THREE.Scene(), colliders = [];
  const box4 = (x, z, sx, sz) => ({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  scene.background = new THREE.Color('#e59a7c');
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9dfe8, 2.1);
  scene.add(hemi);

  // --- the shell ---
  const b = new Batch();
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), '#5a6f8c');
  b.add(new THREE.PlaneGeometry(1.3, d).rotateX(-Math.PI / 2), '#31557f', 0, 0.01, 0); // the aisle carpet
  for (const s of [-1, 1]) b.box(0.03, 0.02, d - 0.6, s * 0.66, 0.015, 0, '#ffe7a8', { basic: true }); // floor lights
  b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), '#f4f6f9', 0, h, 0);
  const holes = Array.from({ length: ROWS }, (_, i) => [rowZ(i) + 0.12, 1.38, 0.42, 0.5, 0.22]);
  const wall = windowWall(d, h, holes).rotateY(-Math.PI / 2); // (its length along z)
  for (const s of [-1, 1]) b.add(wall.clone(), '#eef1f5', s * w / 2 + (s > 0 ? 0.14 : 0), 0, 0);
  for (const s of [-1, 1]) b.box(0.05, 0.1, d, s * (w / 2 - 0.02), 0.62, 0, '#2f8fe0');
  b.add(new THREE.PlaneGeometry(w, h), '#e7ebf0', 0, h / 2, -d / 2);
  b.add(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), '#e7ebf0', 0, h / 2, d / 2);
  b.box(1.1, 2.1, 0.06, 0, 1.05, d / 2 - 0.04, '#c9d3de'); // the cockpit door
  for (const s of [-1, 1]) { b.box(1.5, 1.05, 0.7, s * 2.2, 0.52, -d / 2 + 0.4, '#c9d3de'); b.box(1.5, 0.05, 0.74, s * 2.2, 1.07, -d / 2 + 0.4, '#8b98a8'); colliders.push(box4(s * 2.2, -d / 2 + 0.4, 1.5, 0.8)); } // the galley
  b.flush(scene);
  // The lockers over the seats (hidden from a camera above them).
  const lockers = new THREE.Group(), lb = new Batch();
  for (const s of [-1, 1]) {
    lb.box(1.1, 0.42, d - 1.4, s * (w / 2 - 0.56), 2.6, 0, '#f7f9fb');
    for (let i = 0; i < ROWS; i++) lb.box(0.02, 0.05, 0.3, s * (w / 2 - 1.12), 2.5, rowZ(i), '#9aa7b5');
    lb.box(0.06, 0.05, d - 1.4, s * (w / 2 - 1.14), 2.38, 0, '#fff0c8', { basic: true });
  }
  lb.flush(lockers);
  scene.add(lockers);

  // --- seats ---
  const parts = [[mergeGeometries([new THREE.BoxGeometry(0.82, 0.16, 0.62).translate(0, 0.36, 0.02), new THREE.BoxGeometry(0.8, 0.95, 0.15).rotateX(-0.1).translate(0, 0.86, -0.36)]), '#2f74c0'],
    [mergeGeometries([new THREE.BoxGeometry(0.6, 0.26, 0.17).rotateX(-0.1).translate(0, 1.2, -0.39), new THREE.BoxGeometry(0.56, 0.04, 0.03).translate(0, 0.72, -0.5)]), '#f7f8fa'],
    [mergeGeometries([new THREE.BoxGeometry(0.07, 0.07, 0.5).translate(-0.44, 0.62, -0.05), new THREE.BoxGeometry(0.07, 0.07, 0.5).translate(0.44, 0.62, -0.05), new THREE.BoxGeometry(0.6, 0.28, 0.3).translate(0, 0.14, -0.05)]), '#6b7685']];
  const m4 = new THREE.Matrix4();
  for (const [g, color] of parts) {
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color }), CABIN_SEATS.length);
    CABIN_SEATS.forEach((s, i) => im.setMatrixAt(i, m4.makeTranslation(s.x, 0, s.z)));
    scene.add(im);
  }
  const seats = CABIN_SEATS.filter((s) => !FILLED.includes(s)).map((s) => ({ x: s.x, z: s.z, y: 0, ry: 0, stand: [s.side * 0.2, s.z + 0.3], cabin: s }));
  for (let i = 0; i < ROWS; i++) for (const s of [-1, 1]) colliders.push(box4(s * (WINDOW + AISLE) / 2, rowZ(i) - 0.38, 1.85, 0.26)); // (the backs only: walk in between the rows, Yozi 12-23)
  for (const s of FILLED) colliders.push(box4(s.x, s.z, 0.6, 0.5));
  for (const s of [-1, 1]) colliders.push(box4(s * (w / 2 + 0.2), 0, 0.4, d));
  for (const s of [-1, 1]) colliders.push(box4(0, s * (d / 2 + 0.2), w, 0.6));

  // The screen on the front wall: where the flight is, and the countdown.
  let shown = '';
  const tex = canvasTex(1024, 256, () => {});
  const drawScreen = (k, line) => {
    const key = Math.round(k * 60) + line;
    if (key === shown) return;
    shown = key;
    const g = tex.image.getContext('2d');
    g.fillStyle = '#0d1a30'; g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#3f6ea8'; g.lineWidth = 6; g.setLineDash([4, 18]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(170, 150); g.quadraticCurveTo(512, 20, 854, 150); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#ffffff'; g.font = `900 54px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(homeward ? 'RVN' : 'GMP', 90, 150); g.fillText(homeward ? 'GMP' : 'RVN', 934, 150);
    const x = 170 + 684 * k, y = 150 * (1 - k) ** 2 + 40 * k * (1 - k) + 150 * k * k;
    g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
    g.fillStyle = '#bfe0ff'; g.font = `800 40px ${FONT}`; g.fillText(line, 512, 214, 980);
    tex.needsUpdate = true;
  };
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, 2.55, d / 2 - 0.06); screen.rotation.y = Math.PI;
  scene.add(screen);

  // --- outside ---
  const R = Math.random;
  const points = (pts, color, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true })); };
  // The wings, white with a blue tip, and their lights.
  const wing = new Batch(), blink = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, -1.6); sh.lineTo(13, 3.4); sh.lineTo(13, 4.5); sh.lineTo(0, 2.2); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: false }).rotateX(-Math.PI / 2);
    wing.add(s > 0 ? g : g.clone().rotateZ(Math.PI), '#dfe6ee', s * (w / 2 + 0.2), -0.35, 1.2);
    wing.box(0.14, 1.1, 0.9, s * (w / 2 + 13.2), 0.2, -2.8, '#2f8fe0', { rx: -0.25 });
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), new THREE.MeshBasicMaterial({ color: s > 0 ? '#ff4a4a' : '#4aff7a' }));
    l.position.set(s * (w / 2 + 13.2), 0.8, -2.8); blink.push(l); scene.add(l);
  }
  wing.flush(scene);
  // At the gate: the ground, the runway lights, the terminal or the spruces.
  const field = new THREE.Group(), fb = new Batch(), snow = homeward;
  fb.add(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), snow ? '#dfe8f2' : '#5b6470', 0, -3, 0);
  if (snow) for (let i = 0; i < 150; i++) { const s = 0.8 + R() * 0.9, side = i % 2 ? 1 : -1; fb.add(new THREE.ConeGeometry(2.1 * s, 7 * s, 6), i % 3 ? '#1d3a2e' : '#e8f0f6', side * (30 + R() * 90), -3 + 3.5 * s, (R() - 0.5) * 200); }
  else for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const t = 5 + ((i * 7) % 11); fb.box(7, t, 6, s * (75 + (i % 4) * 9), -3 + t / 2, -130 + i * 10, i % 2 ? '#3c4a62' : '#4a5872'); }
  fb.flush(field);
  const lit = [];
  for (let i = 0; i < 260; i++) lit.push((i % 2 ? 1 : -1) * (snow ? 60 + R() * 70 : 74 + R() * 34), -2 + R() * (snow ? 2 : 9), (R() - 0.5) * 240);
  for (let z = -120; z <= 120; z += 8) lit.push(-22, -2.7, z, 22, -2.7, z);
  field.add(points(lit, '#ffd99a', 3));
  scene.add(field);
  // Above the clouds: puffs sliding by, stars, and the aurora on both sides.
  const sky = new THREE.Group(), N = 150, puffs = [];
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 7), new THREE.MeshLambertMaterial({ color: '#cfd9ee', emissive: '#2a3550' }), N);
  for (let i = 0; i < N; i++) puffs.push({ x: (i % 2 ? 1 : -1) * (14 + R() * 130), y: -24 - R() * 9, z: (R() - 0.5) * 260, s: 5 + R() * 9 });
  clouds.frustumCulled = false;
  const st = [];
  for (let i = 0; i < 500; i++) { const a = R() * Math.PI * 2, e = 0.02 + R() * 1.3; st.push(Math.cos(a) * Math.cos(e) * 600, Math.sin(e) * 600, Math.sin(a) * Math.cos(e) * 600); }
  const stars = points(st, '#ffffff', 1.8), am = new THREE.MeshBasicMaterial({ map: aurora(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const bands = [[-190, 40, 30, 1.45], [-240, 70, -60, 1.7], [190, 40, -20, 1.7], [240, 70, 50, 1.45]].map(([x, y, z, ry]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(420, 95), am); m.position.set(x, y, z); m.rotation.y = ry; return m; });
  sky.add(clouds, stars, ...bands);
  scene.add(sky);
  const dusk = new THREE.Color('#e59a7c'), night = new THREE.Color('#0a1330'), arcticDusk = new THREE.Color('#33416e');

  // Each frame. flying: above the clouds; k 0..1 the way there; glow 0..1 the
  // aurora (the cabin lights go down for it); line: the screen's words.
  function update({ dt, t, flying, k, glow, line, camera }) {
    field.visible = !flying; sky.visible = flying;
    if (flying) scene.background.copy(night); else scene.background.copy(snow ? arcticDusk : dusk);
    if (flying) {
      puffs.forEach((p, i) => { p.z -= dt * 26; if (p.z < -130) p.z += 260; clouds.setMatrixAt(i, m4.makeScale(p.s * 1.5, p.s * 0.55, p.s).setPosition(p.x, p.y, p.z)); });
      clouds.instanceMatrix.needsUpdate = true;
      am.opacity = glow * (0.7 + Math.sin(t * 0.9) * 0.18);
      bands.forEach((m, i) => { m.position.y = (i % 2 ? 70 : 40) + Math.sin(t * 0.4 + i) * 6; });
    }
    hemi.intensity = 2.1 - glow * 0.95;
    for (const l of blink) l.visible = t % 1.2 < 0.6;
    lockers.visible = camera.position.y < 2.2;
    drawScreen(k, line);
  }
  return {
    scene, products: [], colliders, seats, clerk: null, trainer: null, barkeep: null, turntable: null, tv: null,
    room: ROOM, exit: { x: 0, z: -d / 2 + 1.2 }, entry: { x: 0, z: -d / 2 + 2, ry: 0 }, noExit: true, stations: {}, animate: () => {},
    camBlocked: (x, z) => Math.abs(x) > w / 2 - 0.25 || Math.abs(z) > d / 2 - 0.3,
    airCabin: { update, homeward },
  };
}
