// Gocheok Sky Dome inside, set up for a concert (game/gocheok-concert.js runs
// it, on core/gocheok-show.js's clock). The bowl keeps the real dome's oval (37 x 54 at 1/4, so 0.69)
// at the size rooms use; the stage stands at the outfield end, a runway goes
// out to a small second stage, and you come in at the other end, on the
// concourse between the lower and the upper stands. What the real inside
// looks like is only roughly known: colours, rows and trusses are made up.
//
// The crowd (core/gocheok-fans.js) is flat pictures of our own characters, one
// InstancedMesh, and their light sticks another; the sticks' colours, waves
// and words are all done in the shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCharacter } from './character.js';
import { canvasTex } from './three-kit.js';
import { fanMeshes, FAN_LOOKS } from './gocheok-fans.js';
import { HALF, FLOOR_Y, STAGE, RUNWAY, B_STAGE, LOW, CONC, UP, BACK, AISLE, STAGE_Y, FRONT, ROOM_GOCHEOK, MEMBERS, groundAt, outBy } from './gocheok-show.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", system-ui, sans-serif';
const A = HALF.a, B = HALF.b, TAU = Math.PI * 2, WALL = CONC.d1 + 0.9; // WALL: the concourse's back wall

// The point `d` metres out from the floor's edge, a = 0 towards the door.
export const oval = (d, a) => [(A + d) * Math.sin(a), (B + d) * Math.cos(a)];
const offStage = (a) => Math.PI - Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

function ring(d0, y0, d1, y1, from = 0, to = TAU, n = 96) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const a = from + (to - from) * i / n, p = oval(d0, a), q = oval(d1, a);
    pos.push(p[0], y0, p[1], q[0], y1, q[1]); uv.push(i / n, 0, i / n, 1);
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function tint(g, c) {
  const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
}
const box = (sx, sy, sz, x, y, z, ry = 0) => new THREE.BoxGeometry(sx, sy, sz).rotateY(ry).translate(x, y, z);
function rod(a, b, r = 0.14) {
  const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), g = new THREE.CylinderGeometry(r, r, d.length(), 5, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(...p.add(q).multiplyScalar(0.5).toArray());
}
const roofY = (k) => 21 + 13 * Math.sqrt(Math.max(0, 1 - k * k)); // k: 0 the middle, 1 the wall

// ---- The crowd (core/gocheok-fans.js) -----------------------------------------
// Which seats of the upper stand facing the stage light up to write `text`.
function wordSeats(text, rows, cols) {
  const c = document.createElement('canvas'); c.width = cols; c.height = rows;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = `600 ${rows}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.translate(cols / 2, rows / 2 + 1); g.scale(1.3, 1); g.fillText(text, 0, 0); // (a row is deeper than a seat is wide)
  const px = g.getImageData(0, 0, cols, rows).data;
  return (row, col) => (px[(row * cols + col) * 4 + 3] > 110 ? 1 : 0);
}
function seating() {
  const seats = [], hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  let n = 0;
  const put = (x, y, z, a, sit, word = -1) => { n++; if (word < 0 && hash(n) < 0.07) return; seats.push({ x, y, z, seat: [hash(n + 9) * 20, a, z, word], kind: [Math.floor(hash(n + 5) * FAN_LOOKS.length), sit, hash(n + 3)] }); };
  const stand = (S, words) => {
    for (let r = 0; r < S.rows; r++) {
      const d = S.d0 + (r + 0.5) * S.depth, y = S.y0 + r * S.rise, cols = Math.round((A + B + 2 * d) * Math.PI / 0.95);
      for (let c = 0; c < cols; c++) {
        const a = c / cols * TAU - Math.PI, sec = (a + Math.PI) / (TAU) * 40;
        if (offStage(a) < BACK || Math.abs(sec - Math.round(sec)) < (words && Math.abs(oval(d, a)[0]) < 31 && Math.cos(a) > 0 ? 0 : 0.055)) continue; // behind the stage; the stairs
        const [x, z] = oval(d, a);
        if (!words && Math.abs(x) < 2.4 && z > 0) continue; // the way down from the door
        let w = -1;
        if (words && Math.abs(x) < 31 && z > 0) w = words(S.rows - 1 - r, Math.min(71, Math.max(0, Math.round(35.5 - x / 31 * 35))));
        put(x, y, z, a, 1, w);
      }
    }
  };
  stand(LOW, null);
  stand(UP, wordSeats('서울 ♥', UP.rows, 72));
  for (let z = STAGE.z + STAGE.d / 2 + 2.2; z < B - 3; z += 0.95) { // standing on the floor
    for (let x = -A + 2; x <= A - 2; x += 0.86) {
      const jx = x + (hash(z * 31 + x) - 0.5) * 0.34, jz = z + (hash(z * 17 + x * 3) - 0.5) * 0.3;
      if ((jx / (A - 1.5)) ** 2 + (jz / (B - 1.5)) ** 2 > 1) continue;
      if (Math.abs(jx) < 3.4 && jz > B_STAGE.z) continue; // the way in from the door
      if (Math.abs(jx) < RUNWAY.w / 2 + 1.1 && jz < B_STAGE.z) continue;
      if (Math.hypot(jx, jz - B_STAGE.z) < B_STAGE.r + 1.2) continue;
      if (Math.abs(Math.abs(jx) - 13) < 0.9 || Math.abs(jz - 13.5) < 0.9 || Math.abs(jz + 9) < 0.8) continue; // aisles between the pens
      put(jx, FLOOR_Y, jz, Math.atan2(jx, jz), 0);
    }
  }
  return seats;
}

// ---- The hall --------------------------------------------------------------------
export function buildGocheokHall(store) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090b16');
  scene.fog = new THREE.Fog('#141433', 60, 190);
  const hemi = new THREE.HemisphereLight(0x8d9bd8, 0x2a2440, 1.15); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff2e0, 2.1); key.position.set(6, 22, 26); scene.add(key); // (on the people near you and on stage)
  const u = { uTime: { value: 0 }, uBeat: { value: 0 }, uFill: { value: 1 }, uHouse: { value: 0 }, uOn: { value: 1 }, uFlash: { value: 0 }, uRip: { value: new THREE.Vector4(0, 0, 0, 0) }, uRipC: { value: new THREE.Color('#ffe27a') }, uHop: { value: 1 }, uWave: { value: 1 }, uWords: { value: 0 }, uMe: { value: new THREE.Vector3(0, -99, 0) }, uOthers: { value: Array.from({ length: 6 }, () => new THREE.Vector2(999, 999)) }, uA: { value: new THREE.Color('#ff4fa3') }, uB: { value: new THREE.Color('#4f8dff') } };

  // Still parts, one mesh: floor, stands, concourse, roof trusses, stage.
  const still = [], add = (g, c) => still.push(tint(g, c));
  add(ring(-A + 0.01, FLOOR_Y, 0, FLOOR_Y), '#2b2e3c');
  add(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(A, 1, B).translate(0, FLOOR_Y + 0.01, 0), '#2b2e3c');
  const steps = (S) => { for (let r = 0; r < S.rows; r++) { const d = S.d0 + r * S.depth, y = S.y0 + r * S.rise; add(ring(d, y, d + S.depth, y), r % 2 ? '#3a4160' : '#343a57'); add(ring(d, y - S.rise, d, y), '#23273c'); } };
  steps(LOW); steps(UP);
  const gap = Math.asin((AISLE + 0.1) / A);
  add(ring(0, FLOOR_Y, 0, -4.3, gap, TAU - gap), '#6b2036'); // the wall round the floor, open at the way down
  const ramp = [[B - 0.4, FLOOR_Y], [B + CONC.d0 + 0.2, 0.02]], slope = Math.atan2(ramp[1][1] - ramp[0][1], ramp[1][0] - ramp[0][0]), rampL = Math.hypot(ramp[1][1] - ramp[0][1], ramp[1][0] - ramp[0][0]);
  add(new THREE.BoxGeometry(AISLE * 2, 0.1, rampL).rotateX(-slope).translate(0, (ramp[0][1] + ramp[1][1]) / 2 + 0.05, (ramp[0][0] + ramp[1][0]) / 2), '#4a5070');
  for (let k = 1; k < 24; k++) { const f = k / 24; add(box(AISLE * 2, 0.03, 0.1, 0, FLOOR_Y + f * -FLOOR_Y + 0.115, ramp[0][0] + f * (ramp[1][0] - ramp[0][0])), '#6a7196'); }
  for (const x of [-1, 1]) add(new THREE.BoxGeometry(0.12, 0.75, rampL).rotateX(-slope).translate(x * (AISLE + 0.06), (ramp[0][1] + ramp[1][1]) / 2 + 0.35, (ramp[0][0] + ramp[1][0]) / 2), '#6b2036');
  add(ring(CONC.d0, 0, WALL, 0), '#5b6072');
  add(ring(UP.d0 - 0.1, 3.2, UP.d0, 4.9), '#6b2036'); // the upper stand's front
  add(ring(WALL, 0, WALL, 5.1), '#3b3f52');
  const wallD = UP.d0 + UP.rows * UP.depth;
  add(ring(wallD, UP.y0 + UP.rows * UP.rise - 1, wallD, 21.5), '#454b63');
  for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * TAU, p = oval(WALL - 0.2, a); add(box(0.7, 5, 0.5, p[0], 2.4, p[1], a), '#4a4f63'); }
  // The white roof, with its trusses: ribs from the wall to a ring, and three rings.
  const R = (k, a, drop = 0) => { const p = oval(wallD, a); return [p[0] * k, roofY(k) - drop, p[1] * k]; };
  const truss = [];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU;
    for (let k = 0; k < 5; k++) { const s = 1 - k * 0.17, e = 1 - (k + 1) * 0.17; truss.push(rod(R(s, a, 2.2), R(e, a, 2.2)), rod(R(s, a, 0.3), R(e, a, 2.2), 0.09)); }
    for (const k of [0.83, 0.49, 0.15]) truss.push(rod(R(k, a, 2.2), R(k, a + Math.PI / 12, 2.2), 0.12));
  }
  scene.add(new THREE.Mesh(mergeGeometries(truss), new THREE.MeshBasicMaterial({ color: '#7d84b8', fog: false })));
  // The stage, runway, second stage and the towers that hold the screens.
  const sy = STAGE_Y, front = FRONT;
  add(box(STAGE.w, STAGE.h, STAGE.d, 0, FLOOR_Y + STAGE.h / 2, STAGE.z), '#12131f');
  add(box(RUNWAY.w, STAGE.h, RUNWAY.to - front + 0.4, 0, FLOOR_Y + STAGE.h / 2, (RUNWAY.to + front) / 2), '#12131f');
  add(new THREE.CylinderGeometry(B_STAGE.r, B_STAGE.r, STAGE.h, 40).translate(0, FLOOR_Y + STAGE.h / 2, B_STAGE.z), '#12131f');
  add(box(14, 0.9, 4.5, 0, sy + 0.45, STAGE.z - 3), '#1d2034'); // a riser at the back
  for (const s of [-1, 1]) for (const x of [10.4, 21.6]) add(box(0.7, 22, 0.7, s * x, FLOOR_Y + 11, STAGE.z - 6.4), '#30344a');
  add(box(46, 1.1, 1.1, 0, FLOOR_Y + 21.4, STAGE.z - 6.4), '#30344a');
  add(box(46, 0.8, 0.8, 0, FLOOR_Y + 18.6, front + 2), '#30344a');
  add(box(62, 27, 0.4, 0, FLOOR_Y + 12, STAGE.z - 10.5), '#0c0d18'); // the black drape behind it
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) add(box(1.7, 0.95, 1, s * 24, FLOOR_Y + 17.5 - k, front - 1 + Math.abs(k - 1) * -0.12, 0), '#0a0b12'); // speakers
  scene.add(new THREE.Mesh(mergeGeometries(still), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const roofG = []; // the membrane, dimly lit by the show
  for (let k = 0; k < 6; k++) { const s = 1 - k / 6, e = 1 - (k + 1) / 6, g = ring(0, 0, 0, 0, 0, TAU, 48), p = g.attributes.position; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU; p.setXYZ(i * 2, ...R(s, a)); p.setXYZ(i * 2 + 1, ...R(Math.max(e, 0.001), a)); } roofG.push(g); }
  const roofM = new THREE.MeshBasicMaterial({ color: '#262a55', side: THREE.DoubleSide, fog: false });
  scene.add(new THREE.Mesh(mergeGeometries(roofG), roofM));

  // Glowing edges of the stage and runway.
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
  const edge = glow('#ff7ac0'), strip = [];
  strip.push(box(STAGE.w, 0.14, 0.1, 0, sy, front + 0.03));
  for (const s of [-1, 1]) strip.push(box(0.1, 0.14, RUNWAY.to - front, s * (RUNWAY.w / 2 + 0.03), sy, (RUNWAY.to + front) / 2), box(0.1, 0.14, STAGE.d, s * STAGE.w / 2, sy, STAGE.z));
  strip.push(new THREE.TorusGeometry(B_STAGE.r, 0.09, 5, 60).rotateX(Math.PI / 2).translate(0, sy, B_STAGE.z), box(14, 0.1, 0.08, 0, sy + 0.9, STAGE.z - 0.73));
  for (const k of [0.62, 0.32]) strip.push(new THREE.TorusGeometry(B_STAGE.r * k, 0.05, 4, 50).rotateX(Math.PI / 2).translate(0, sy + 0.03, B_STAGE.z));
  scene.add(new THREE.Mesh(mergeGeometries(strip.map((g) => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; })), edge));
  scene.add(new THREE.Mesh(ring(UP.d0 - 0.16, 3.35, UP.d0 - 0.14, 3.85), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvasTex(4096, 32, (g, w) => { // the LED band round the upper stand
    const s = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) s.addColorStop(i / 12, i % 2 ? '#3f7dff' : '#ff4fa3'); g.fillStyle = s; g.fillRect(0, 0, w, 32);
    g.fillStyle = '#fff'; g.font = `800 23px ${FONT}`; g.textBaseline = 'middle'; for (let x = 40; x < w; x += 512) { g.save(); g.translate(x + 200, 0); g.scale(-1, 1); g.fillText('HANBIT  ★  한빛', 0, 17); g.restore(); }
  }) })));

  // The way out, behind you as you come in.
  const doorZ = B + WALL - 0.06, doors = canvasTex(512, 384, (g, w, h) => {
    g.fillStyle = '#20243a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2fbf71'; g.fillRect(0, 0, w, 84); g.fillStyle = '#fff'; g.font = `800 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('나가는 곳  EXIT', w / 2, 44);
    for (const x of [14, w / 2 + 4]) { g.fillStyle = '#9fb6d6'; g.fillRect(x, 100, w / 2 - 18, h - 110); g.fillStyle = '#c9d8ec'; g.fillRect(x + 12, 112, w / 2 - 42, h - 180); }
  });
  const doorM = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.3).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: doors })); doorM.position.set(0, 1.65, doorZ); scene.add(doorM);

  // The big screen: the show's picture in the middle, the camera on each side.
  // draw(kind, …): what is on it now; drawn again only when it changes.
  const canvas = document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
  const art = new THREE.CanvasTexture(canvas); art.colorSpace = THREE.SRGBColorSpace;
  let drawn = '';
  const draw = (kind, a = '', b = '', c1 = '#d42c86', c2 = '#ff9a4d', fill = 0) => {
    const key = [kind, a, b, c1, fill].join('|');
    if (key === drawn) return;
    drawn = key;
    const g = canvas.getContext('2d'), w = 1024, h = 512, s = g.createLinearGradient(0, 0, w, h);
    s.addColorStop(0, '#1d0b4a'); s.addColorStop(0.55, c1); s.addColorStop(1, c2); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(20,6,50,.55)'; for (let i = 0; i < 26; i++) { const bh = 40 + 70 * Math.abs(Math.sin(i * 2.3)) + (i === 13 ? 70 : 0); g.fillRect(i * 40, h - bh, 37, bh); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (kind === 'logo') {
      g.fillStyle = 'rgba(255,240,200,.95)'; g.beginPath(); g.arc(w / 2, 235, 175, 0, 7); g.fill();
      g.fillStyle = c1; g.font = `900 150px ${FONT}`; g.fillText('한빛', w / 2, 215); g.font = `800 40px ${FONT}`; g.fillText('H A N B I T', w / 2, 320);
    } else {
      g.fillStyle = '#fff'; g.font = `900 ${kind === 'time' ? 190 : 140}px ${FONT}`; g.fillText(a, w / 2, 215, 960);
      g.font = `800 62px ${FONT}`; g.fillStyle = 'rgba(255,245,215,.95)'; g.fillText(b, w / 2, 350, 940);
    }
    if (kind === 'call') { g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(112, 420, 800, 44); g.fillStyle = '#ffe27a'; g.fillRect(116, 424, 792 * fill, 36); }
    art.needsUpdate = true;
  };
  draw('logo');
  const screen = (w, h, x, y, z, ry, map) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, fog: false })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m; };
  screen(20, 10, 0, sy + 7.4, STAGE.z - 6, 0, art);
  const rt = new THREE.WebGLRenderTarget(320, 400); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const sides = [-1, 1].map((s) => screen(10.4, 13, s * 16, sy + 8.2, STAGE.z - 5.9, 0, rt.texture));

  // Beams from the trusses, and the spots on the runway.
  const beamTex = canvasTex(4, 128, (g) => { const s = g.createLinearGradient(0, 0, 0, 128); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 4, 128); });
  const beams = [];
  const beam = (x, y, z, len, r, c, o) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.12, r, len, 14, 1, true).translate(0, -len / 2, 0), new THREE.MeshBasicMaterial({ map: beamTex, color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
    m.position.set(x, y, z); m.renderOrder = 4; scene.add(m); return m;
  };
  for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 4.6; beams.push({ m: beam(x, FLOOR_Y + 21, STAGE.z - 5.5, 60, 2.2, i % 2 ? '#7aa0ff' : '#ff7ac8', 0.34), i, up: true }); }
  for (let i = 0; i < 8; i++) beams.push({ m: beam((i - 3.5) * 5.2, FLOOR_Y + 18.3, front + 2, 20, 1.5, i % 2 ? '#ffd9a0' : '#c8a2ff', 0.4), i });

  // Seats, crowd and sticks.
  const seats = seating(), { people: crowd, lights: sticks, ready } = fanMeshes(seats, u);
  scene.add(crowd, sticks);

  // The seven on stage, a boy group made up for the game, like their name. The middle one leads.
  const looks = [{ model: 'jacket-black', pants: 'black', dye: 'brown', hairStyle: 'side' }, { model: 'suit-navy', pants: 'black', dye: 'silver', hairStyle: 'comma' }, { model: 'varsity-black', pants: 'black', dye: 'pink', hairStyle: 'layered' }, { model: 'jacket-black', pants: 'cream', dye: 'blonde', hairStyle: 'wolf' }, { model: 'shirt-white', pants: 'black', dye: 'black', hairStyle: 'center' }, { model: 'suit-charcoal', pants: 'black', dye: 'blue', hairStyle: 'side' }, { model: 'shirt-white', pants: 'black', dye: 'red', hairStyle: 'layered' }];
  const members = looks.slice(0, MEMBERS).map((l) => { const c = createCharacter({ model: 'basic', skin: 'fair', ...l }); c.pose = null; c.setMoves(() => c.pose); scene.add(c.root); return c; });
  // group: core/gocheok-show.js groupAt(), or null while nobody is on stage.
  const show = (group, dt) => members.forEach((c, i) => {
    const m = group?.[i];
    c.root.visible = !!m;
    if (!m) return;
    c.root.position.set(m.x, sy, m.z);
    const turn = Math.atan2(Math.sin(m.ry - c.root.rotation.y), Math.cos(m.ry - c.root.rotation.y));
    c.root.rotation.y += turn * Math.min(1, dt * 9);
    c.pose = m.pose;
    c.animate(dt, m.walk);
  });

  // Confetti.
  const N = 700, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), N), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const CC = ['#ffd65a', '#ff7ac0', '#ffffff', '#7ab8ff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) conf.setColorAt(i, CC[i % 4]);
  conf.frustumCulled = false; conf.visible = false; scene.add(conf);

  const stageCam = new THREE.PerspectiveCamera(24, 0.8, 0.5, 60);
  let t = 0;
  // house 0-1: the hall's own lights (a rehearsal); beamK 0-1: the show's.
  const light = (house, beamK, edgeC) => {
    u.uHouse.value = house;
    hemi.intensity = 0.55 + 0.6 * beamK + 1.1 * house; key.intensity = 0.25 + 1.85 * Math.max(beamK, house * 0.7);
    roofM.color.set('#14162c').lerp(_c.set('#262a55'), beamK).lerp(_c.set('#6f7aa6'), house);
    edge.color.set('#2a2036').lerp(_c.set(edgeC), Math.max(0.12, beamK));
    for (const b of beams) { b.m.visible = beamK > 0.05; b.m.material.opacity = (b.up ? 0.34 : 0.4) * beamK; }
  };
  const _c = new THREE.Color();

  // Where you can't walk: the stages, the wall round the floor (but for the
  // way down), the seats behind the stage, the wall between the concourse and
  // the upper stand, and past its last row.
  const colliders = [], slab = (x0, x1, z0, z1) => colliders.push({ p: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });
  slab(-STAGE.w / 2, STAGE.w / 2, STAGE.z - STAGE.d / 2 - 1, FRONT); slab(-RUNWAY.w / 2, RUNWAY.w / 2, FRONT, RUNWAY.to);
  colliders.push({ p: Array.from({ length: 24 }, (_, i) => [Math.sin(i / 24 * TAU) * B_STAGE.r, B_STAGE.z + Math.cos(i / 24 * TAU) * B_STAGE.r]) });
  const arc = (d0, d1, from, to, low, n = Math.ceil((to - from) / TAU * 80)) => { for (let i = 0; i < n; i++) { const p = from + (to - from) * i / n, q = from + (to - from) * (i + 1) / n; colliders.push({ p: [oval(d0, p), oval(d0, q), oval(d1, q), oval(d1, p)], low }); } };
  arc(-0.1, 0.1, gap, TAU - gap, true);
  for (const s of [-1, 1]) slab(s * AISLE + (s < 0 ? -0.15 : 0), s * AISLE + (s < 0 ? 0 : 0.15), B - 0.2, B + CONC.d0 - 0.3);
  arc(CONC.d1, CONC.d1 + 0.5, 0, TAU); arc(wallD - 0.6, wallD + 1, 0, TAU);
  for (const s of [-1, 1]) { const a = Math.PI + s * (BACK - 0.02); colliders.push({ p: [oval(0, a), oval(wallD, a), oval(wallD, a + s * -0.02), oval(0, a + s * -0.02)] }); }
  const camBlocked = (x, z) => outBy(x, z) > (groundAt(u.uMe.value.x, u.uMe.value.z) > 3 ? wallD - 0.6 : WALL - 0.4);

  return {
    scene, products: [], colliders, seats: [], clerk: null, trainer: null, barkeep: null, turntable: null, tv: null, room: ROOM_GOCHEOK, noExit: false, stations: {},
    exit: { x: 0, z: B + CONC.d1 - 0.9 }, entry: { x: 0, z: B + CONC.d0 - 0.2, ry: Math.PI }, // (you come in at the top of the way down, clear of the door)
    floorAt: groundAt, camBlocked, store,
    // Everything the show (game/gocheok-concert.js) moves.
    gocheok: { u, ready, members, conf, light, draw, show, fans: seats.length, film },
    animate(dt) {
      t += dt; u.uTime.value = t;
      if (beams[0].m.visible) for (const { m, i, up } of beams) { const s = Math.sin(t * 0.8 + i * 0.7); m.rotation.set(up ? -1.15 - 0.22 * Math.sin(t * 0.5 + i) : -0.12, 0, up ? (i - 4.5) * 0.13 + s * 0.16 : s * 0.3); }
      if (!conf.visible) return;
      for (let i = 0; i < N; i++) { const f = (i * 0.618 + t * 0.05) % 1; V.set(Math.sin(i * 12.9) * 21 + Math.sin(t + i) * 0.5, FLOOR_Y + 17 - f * 17, -26 + (i * 7.31 % 34)); M.compose(V, Q.setFromEuler(E.set(t * 2 + i, i, t + i * 2)), ONE); conf.setMatrixAt(i, M); }
      conf.instanceMatrix.needsUpdate = true;
    },
  };
  // The camera on the singer, for the side screens (a few times a second).
  function film(renderer, who = 3) {
    const p = members[who].root.position, r = members[who].root.rotation.y, hide = [crowd, sticks, ...sides], was = renderer.getRenderTarget();
    hide.forEach((m) => { m.visible = false; });
    stageCam.position.set(p.x + 0.6 + Math.sin(r) * 5.6, p.y + 1.3, p.z + Math.cos(r) * 5.6); stageCam.lookAt(p.x, p.y + 0.85, p.z);
    renderer.setRenderTarget(rt); renderer.render(scene, stageCam); renderer.setRenderTarget(was);
    hide.forEach((m) => { m.visible = true; });
  }
}
