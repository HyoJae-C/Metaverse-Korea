// Gocheok Sky Dome inside, set up for a concert (draft, not wired to the
// game yet). The bowl keeps the real dome's oval (37 x 54 at 1/4, so 0.69)
// at the size rooms use; the stage stands at the outfield end, a runway goes
// out to a small second stage, and you come in at the other end, on the
// concourse between the lower and the upper stands. What the real inside
// looks like is only roughly known: colours, rows and trusses are made up.
//
// The crowd is one InstancedMesh (a flat person each, 2 triangles) and their
// light sticks another; the sticks' colours, waves and words are all done in
// the shader, so thousands of them cost nothing on the CPU.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCharacter } from './character.js';
import { canvasTex } from './three-kit.js';

const FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", system-ui, sans-serif';
export const FLOOR_Y = -5.2;
export const STAGE = { z: -31, w: 40, d: 13, h: 1.7 }; // its front edge is at z + d / 2
export const RUNWAY = { w: 3.2, to: 1 };
export const B_STAGE = { z: 4, r: 4.6 };
const A = 27, B = 41; // the floor's half width and half length
const LOW = { rows: 10, d0: 1, depth: 1.15, y0: -4.7, rise: 0.47 };
const CONC = { d0: 12.5, d1: 17.5 };
const UP = { rows: 17, d0: 16.2, depth: 1.1, y0: 4.4, rise: 0.72 };
export const ROOM_GOCHEOK = { w: 2 * (A + 37), d: 2 * (B + 37), h: 36 };
const BACK = 0.78; // |angle| from the stage's middle with no seats (behind the stage)

// The point `d` metres out from the floor's edge, a = 0 towards the door.
export const oval = (d, a) => [(A + d) * Math.sin(a), (B + d) * Math.cos(a)];
const offStage = (a) => Math.PI - Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

function ring(d0, y0, d1, y1, from = 0, to = Math.PI * 2, n = 96) {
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

// ---- The crowd ----------------------------------------------------------------
const SWAY = `
  vec3 up = vec3(0., 1., 0.);
  vec4 at = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.);
  vec3 side = normalize(cross(up, cameraPosition - at.xyz));
  float hop = abs(sin(uTime * 3.14159 * 2. + aSeat.x * .7)) * uHop * (.5 + .5 * fract(aSeat.x * 7.3));`;
// Room round you, and a clear line from the camera to you.
const CLEAR = `
  vec3 cm = uMe - cameraPosition; float cu = clamp(dot(at.xyz - cameraPosition, cm) / dot(cm, cm), 0., 1.);
  if (distance(at.xz, uMe.xz) < 1.15 || distance(at.xz, (cameraPosition + cm * cu).xz) < .75 && distance(at.xyz, uMe) < 9.) { gl_Position = vec4(2., 2., 2., 1.); return; }`;
function people(seats, u) {
  const tex = canvasTex(64, 96, (g) => {
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(30, 24, 14, 0, 7); g.fill();
    g.beginPath(); g.moveTo(10, 96); g.quadraticCurveTo(8, 42, 30, 41); g.quadraticCurveTo(52, 42, 50, 96); g.fill();
    g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(46, 54); g.lineTo(57, 14); g.stroke(); // the arm that holds the stick
  });
  const m = new THREE.ShaderMaterial({
    uniforms: { ...u, map: { value: tex } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aSeat; uniform float uTime, uHop; uniform vec3 uMe; varying vec2 vUv; varying vec3 vC; uniform vec3 uA;
      void main() { ${SWAY} ${CLEAR} vUv = uv;
        float lit = exp(-distance(at.xyz, vec3(0., -2., -24.)) / 26.);
        vC = instanceColor * (.025 + .30 * lit) + uA * (.018 + .09 * lit);
        gl_Position = projectionMatrix * viewMatrix * vec4(at.xyz + side * position.x + up * (position.y + hop * .16), 1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vC;
      void main() { if (texture2D(map, vUv).a < .5) discard; gl_FragColor = vec4(vC * (.55 + .6 * vUv.y), 1.); 
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.92, 1.38).translate(0, 0.69, 0), m, seats.length);
  const C = ['#5a6377', '#8a5f66', '#d8d3ca', '#3f4654', '#7f8f6a', '#a99a83', '#4c5f8a', '#c79a9a'].map((c) => new THREE.Color(c)), o = new THREE.Matrix4();
  seats.forEach((s, i) => { mesh.setMatrixAt(i, o.makeTranslation(s.x, s.y, s.z)); mesh.setColorAt(i, C[(i * 7 + (i >> 3)) % C.length]); });
  mesh.frustumCulled = false; mesh.name = 'gocheok-crowd';
  return mesh;
}
function sticks(seats, u) {
  const tex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(255,255,255,.95)'); r.addColorStop(0.34, 'rgba(255,255,255,.32)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });
  const m = new THREE.ShaderMaterial({
    uniforms: { ...u, map: { value: tex } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 aSeat; uniform float uTime, uHop, uWave, uWords; uniform vec3 uA, uB, uMe; varying vec2 vUv; varying vec3 vC;
      void main() { ${SWAY} ${CLEAR} vUv = uv;
        float swing = sin(uTime * 3.14159 + aSeat.x * .35) * .2;
        float w = .5 + .5 * sin(aSeat.y * 3. + aSeat.z * .16 - uTime * 2.4);
        vec3 c = mix(uA, uB, smoothstep(.25, .75, w) * uWave);
        c *= .75 + .5 * fract(aSeat.x * 3.7);
        if (aSeat.w > -.5) c = mix(c, mix(uA * .16, vec3(1.25, 1.05, .7), aSeat.w), uWords);
        vC = c;
        vec4 mv = viewMatrix * vec4(at.xyz + side * (.36 + swing) + up * (1.36 + hop * .16 - abs(swing) * .3), 1.);
        float s = 1. + clamp(-mv.z / 60., 0., 1.) * .9 + max(aSeat.w, 0.) * uWords * .7; // (far ones stay big enough to see)
        gl_Position = projectionMatrix * (mv + vec4(position.xy * s, 0., 0.)); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vC;
      void main() { float a = texture2D(map, vUv).a; gl_FragColor = vec4((vC + vec3(.55) * smoothstep(.85, 1., a)) * a, a); }`,
  });
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.8, 0.8), m, seats.length), o = new THREE.Matrix4();
  seats.forEach((s, i) => mesh.setMatrixAt(i, o.makeTranslation(s.x, s.y, s.z)));
  mesh.frustumCulled = false; mesh.name = 'gocheok-sticks'; mesh.renderOrder = 5;
  return mesh;
}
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
  const put = (x, y, z, a, word = -1) => { n++; if (word < 0 && hash(n) < 0.07) return; seats.push({ x, y, z, seat: [hash(n + 9) * 20, a, z, word] }); };
  const stand = (S, words) => {
    for (let r = 0; r < S.rows; r++) {
      const d = S.d0 + (r + 0.5) * S.depth, y = S.y0 + r * S.rise, cols = Math.round((A + B + 2 * d) * Math.PI / 0.95);
      for (let c = 0; c < cols; c++) {
        const a = c / cols * Math.PI * 2 - Math.PI, sec = (a + Math.PI) / (Math.PI * 2) * 40;
        if (offStage(a) < BACK || Math.abs(sec - Math.round(sec)) < (words && Math.abs(oval(d, a)[0]) < 31 && Math.cos(a) > 0 ? 0 : 0.055)) continue; // behind the stage; the stairs
        const [x, z] = oval(d, a);
        if (!words && Math.abs(x) < 2.4 && z > 0) continue; // the way down from the door
        let w = -1;
        if (words && Math.abs(x) < 31 && z > 0) w = words(S.rows - 1 - r, Math.min(71, Math.max(0, Math.round(35.5 - x / 31 * 35))));
        put(x, y, z, a, w);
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
      put(jx, FLOOR_Y, jz, Math.atan2(jx, jz));
    }
  }
  return seats;
}

// ---- The hall --------------------------------------------------------------------
export function buildGocheokHall() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090b16');
  scene.fog = new THREE.Fog('#141433', 60, 190);
  scene.add(new THREE.HemisphereLight(0x8d9bd8, 0x2a2440, 1.15));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.1); key.position.set(6, 22, 26); scene.add(key); // (on the people near you and on stage)
  const u = { uTime: { value: 0 }, uHop: { value: 1 }, uWave: { value: 1 }, uWords: { value: 0 }, uMe: { value: new THREE.Vector3(0, -99, 0) }, uA: { value: new THREE.Color('#ff4fa3') }, uB: { value: new THREE.Color('#4f8dff') } };

  // Still parts, one mesh: floor, stands, concourse, roof trusses, stage.
  const still = [], add = (g, c) => still.push(tint(g, c));
  add(ring(-A + 0.01, FLOOR_Y, 0, FLOOR_Y), '#2b2e3c');
  add(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2).scale(A, 1, B).translate(0, FLOOR_Y + 0.01, 0), '#2b2e3c');
  const steps = (S) => { for (let r = 0; r < S.rows; r++) { const d = S.d0 + r * S.depth, y = S.y0 + r * S.rise; add(ring(d, y, d + S.depth, y), r % 2 ? '#3a4160' : '#343a57'); add(ring(d, y - S.rise, d, y), '#23273c'); } };
  steps(LOW); steps(UP);
  add(ring(0, FLOOR_Y, 0, -4.3), '#6b2036');
  add(ring(CONC.d0, 0, CONC.d1 + 2, 0), '#5b6072');
  add(ring(UP.d0 - 0.1, 3.2, UP.d0, 4.9), '#6b2036'); // the upper stand's front
  add(ring(CONC.d1 + 2, 0, CONC.d1 + 2, 5.6), '#3b3f52');
  const wallD = UP.d0 + UP.rows * UP.depth;
  add(ring(wallD, UP.y0 + UP.rows * UP.rise - 1, wallD, 21.5), '#454b63');
  for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * Math.PI * 2, p = oval(CONC.d1 + 1.4, a); add(box(0.7, 5, 0.7, p[0], 2.4, p[1], a), '#4a4f63'); }
  // The white roof, with its trusses: ribs from the wall to a ring, and three rings.
  const R = (k, a, drop = 0) => { const p = oval(wallD, a); return [p[0] * k, roofY(k) - drop, p[1] * k]; };
  const truss = [];
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2;
    for (let k = 0; k < 5; k++) { const s = 1 - k * 0.17, e = 1 - (k + 1) * 0.17; truss.push(rod(R(s, a, 2.2), R(e, a, 2.2)), rod(R(s, a, 0.3), R(e, a, 2.2), 0.09)); }
    for (const k of [0.83, 0.49, 0.15]) truss.push(rod(R(k, a, 2.2), R(k, a + Math.PI / 12, 2.2), 0.12));
  }
  scene.add(new THREE.Mesh(mergeGeometries(truss), new THREE.MeshBasicMaterial({ color: '#7d84b8', fog: false })));
  // The stage, runway, second stage and the towers that hold the screens.
  const sy = FLOOR_Y + STAGE.h, front = STAGE.z + STAGE.d / 2;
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
  for (let k = 0; k < 6; k++) { const s = 1 - k / 6, e = 1 - (k + 1) / 6, g = ring(0, 0, 0, 0, 0, Math.PI * 2, 48), p = g.attributes.position; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; p.setXYZ(i * 2, ...R(s, a)); p.setXYZ(i * 2 + 1, ...R(Math.max(e, 0.001), a)); } roofG.push(g); }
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

  // The big screen: the show's picture in the middle, the camera on each side.
  const art = canvasTex(1024, 512, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#2a0f63'); s.addColorStop(0.5, '#d42c86'); s.addColorStop(1, '#ff9a4d'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.95)'; g.beginPath(); g.arc(w / 2, 235, 175, 0, 7); g.fill();
    g.fillStyle = '#3a1168'; for (let i = 0; i < 26; i++) { const bw = 40, bh = 60 + 90 * Math.abs(Math.sin(i * 2.3)) + (i === 13 ? 90 : 0); g.fillRect(i * bw, h - bh, bw - 3, bh); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d42c86'; g.font = `900 150px ${FONT}`; g.fillText('한빛', w / 2, 215); g.font = `800 40px ${FONT}`; g.fillText('H A N B I T', w / 2, 320);
  });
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
  const seats = seating(), attr = new THREE.InstancedBufferAttribute(new Float32Array(seats.flatMap((s) => s.seat)), 4);
  const crowd = people(seats, u), light = sticks(seats, u);
  crowd.geometry.setAttribute('aSeat', attr); light.geometry.setAttribute('aSeat', attr);
  scene.add(crowd, light);

  // The five on stage (made up for the game, like their name).
  const looks = [{ model: 'suit-navy', pants: 'black', dye: 'silver', hairStyle: 'comma' }, { model: 'varsity-black', pants: 'black', dye: 'pink', hairStyle: 'layered' }, { model: 'jacket-black', pants: 'cream', dye: 'blonde', hairStyle: 'wolf' }, { model: 'shirt-white', pants: 'black', dye: 'black', hairStyle: 'center' }, { model: 'suit-charcoal', pants: 'black', dye: 'blue', hairStyle: 'side' }];
  const five = looks.map((l) => { const c = createCharacter({ model: 'basic', skin: 'fair', ...l }); scene.add(c.root); return c; });
  const place = (where = 'main') => five.forEach((c, i) => {
    const o = i - 2;
    if (where === 'b') c.root.position.set(o * 1.5, sy, B_STAGE.z + 1.6 - Math.abs(o) * 0.9); else c.root.position.set(o * 2.4, sy, front - 2.6 - Math.abs(o) * 0.9);
  });
  place();

  // Confetti.
  const N = 700, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.24), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }), N), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const CC = ['#ffd65a', '#ff7ac0', '#ffffff', '#7ab8ff'].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) conf.setColorAt(i, CC[i % 4]);
  conf.frustumCulled = false; scene.add(conf);

  const stageCam = new THREE.PerspectiveCamera(24, 0.8, 0.5, 60);
  let t = 0;
  return {
    scene, u, five, place, conf, seats: seats.length,
    animate(dt) {
      t += dt; u.uTime.value = t;
      five.forEach((c) => c.animate(dt, 0));
      for (const { m, i, up } of beams) { const s = Math.sin(t * 0.8 + i * 0.7); m.rotation.set(up ? -1.15 - 0.22 * Math.sin(t * 0.5 + i) : -0.12, 0, up ? (i - 4.5) * 0.13 + s * 0.16 : s * 0.3); }
      for (let i = 0; i < N; i++) { const f = (i * 0.618 + t * 0.05) % 1; V.set(Math.sin(i * 12.9) * 21 + Math.sin(t + i) * 0.5, FLOOR_Y + 17 - f * 17, -26 + (i * 7.31 % 34)); M.compose(V, Q.setFromEuler(E.set(t * 2 + i, i, t + i * 2)), ONE); conf.setMatrixAt(i, M); }
      conf.instanceMatrix.needsUpdate = true;
    },
    // The camera on the singer, for the side screens (a few times a second).
    film(renderer, who = 2) {
      const p = five[who].root.position, hide = [crowd, light, ...sides];
      hide.forEach((m) => { m.visible = false; });
      stageCam.position.set(p.x + 0.6, p.y + 1.3, p.z + 5.6); stageCam.lookAt(p.x, p.y + 0.85, p.z);
      renderer.setRenderTarget(rt); renderer.render(scene, stageCam); renderer.setRenderTarget(null);
      hide.forEach((m) => { m.visible = true; });
    },
  };
}
