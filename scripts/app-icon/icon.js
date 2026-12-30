// The app icon, rendered as a small toy scene. ?d=mo|friends|haechi|tower
// (shot.mjs saves it). Built apart from the game: nothing here ships.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createCharacter } from '../../src/core/character.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const q = new URLSearchParams(location.search);
const S = 1024;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(S, S); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(r.domElement);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const sun = new THREE.DirectionalLight(0xfff4e0, 1.9);
sun.position.set(-3, 6, 7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.blurSamples = 25;
Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xffd9c8, 0.45));
const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, ...o });
function add(g, geo, color, p, s = [1, 1, 1], rot = [0, 0, 0], o) {
  const m = new THREE.Mesh(geo, color.isMaterial ? color : mat(color, o));
  m.position.set(...p); m.scale.set(...s); m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; g.add(m); return m;
}
const ball = (rad) => new THREE.SphereGeometry(rad, 48, 32);
const caps = (rad, l) => new THREE.CapsuleGeometry(rad, l, 16, 32);
const box = (w, h, d, rad) => new RoundedBoxGeometry(w, h, d, 10, rad);

// Vertical gradient behind everything.
function sky(top, bottom, rays) {
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, top); g.addColorStop(1, bottom); x.fillStyle = g; x.fillRect(0, 0, S, S);
  if (rays) { x.fillStyle = rays; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(S / 2, S * 0.52); x.lineTo(S / 2 + Math.cos(a) * S, S * 0.52 + Math.sin(a) * S); x.lineTo(S / 2 + Math.cos(a + Math.PI / 12) * S, S * 0.52 + Math.sin(a + Math.PI / 12) * S); x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; scene.background = t;
}
function eyes(g, dx, y, z, R, cheek) {
  for (const s of [-1, 1]) {
    add(g, ball(R), 0x2b1a22, [s * dx, y, z], [0.86, 1.18, 0.45], [0, 0, 0], { roughness: 0.15 });
    add(g, ball(R * 0.34), new THREE.MeshBasicMaterial({ color: 0xffffff }), [s * dx + R * 0.26, y + R * 0.48, z + R * 0.42], [1, 1, 0.5]);
    if (cheek) add(g, ball(R * 0.95), cheek, [s * (dx + R * 1.55), y - R * 1.35, z - R * 0.12], [1.15, 0.72, 0.25], [0, 0, 0], { roughness: 0.8, clearcoat: 0 });
  }
}
// An open, laughing mouth.
function smile(g, x, y, z, R) {
  const h = new THREE.Shape(); h.absarc(0, 0, R, Math.PI, Math.PI * 2); h.closePath();
  add(g, new THREE.ExtrudeGeometry(h, { depth: 0.02, bevelSize: R * 0.18, bevelThickness: 0.03, bevelSegments: 6, curveSegments: 32 }), 0x8f1730, [x, y, z - 0.02], [1, 1, 1], [0, 0, 0], { roughness: 0.6, clearcoat: 0 });
  add(g, ball(R * 0.55), 0xff7381, [x, y - R * 0.72, z + 0.03], [1, 0.5, 0.12], [0, 0, 0], { roughness: 0.6, clearcoat: 0 });
}

const D = {
  // The syllable 모 of 모두: the ㅁ is a waving face, the ㅗ its feet.
  mo() {
    sky('#1fa2ff', '#7ad8ff', 'rgba(255,255,255,.13)');
    const g = new THREE.Group(); scene.add(g);
    const red = 0xff3346;
    add(g, box(3.2, 2.75, 1.3, 0.62), red, [0, 0.98, 0]);
    add(g, box(2.12, 1.68, 0.5, 0.25), 0xffefd2, [0, 0.98, 0.52]);
    add(g, caps(0.5, 0.5), red, [0, -0.55, 0]);
    add(g, caps(0.5, 3.5), red, [0, -1.3, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    for (const s of [-1, 1]) { // little arms, one up and waving
      const up = s > 0;
      add(g, caps(0.2, 0.62), red, [s * 1.86, up ? 1.42 : 0.5, 0.1], [1, 1, 1], [0, 0, up ? -0.75 : -0.7]);
      add(g, ball(0.32), 0xffefd2, [s * 2.2, up ? 1.8 : 0.16, 0.12]);
    }
    eyes(g, 0.5, 1.12, 0.78, 0.25, 0xff8f9a);
    smile(g, 0, 0.86, 0.79, 0.25);
    g.rotation.set(-0.06, -0.24, 0.03);
    cam.position.set(0, 0.5, 12.3); cam.lookAt(0, 0.12, 0);
  },
  // Two friends, cheek to cheek and waving, as round toys.
  friends() {
    sky('#12c2a4', '#7deBc0', 'rgba(255,255,255,.16)');
    const kid = (x, z, tilt, o) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set(0.02, -x * 0.12, tilt); scene.add(g);
      const skin = o.skin, h = o.hair;
      add(g, ball(1.2), skin, [0, 0, 0], [1.06, 0.95, 0.95], [0, 0, 0], { roughness: 0.6, clearcoat: 0.1 });
      for (const s of [-1, 1]) add(g, ball(0.24), skin, [s * 1.24, -0.12, 0], [0.7, 1, 0.7], [0, 0, 0], { roughness: 0.6, clearcoat: 0.1 });
      const cap = new THREE.SphereGeometry(1.34, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.5);
      add(g, cap, h, [0, 0.12, -0.12], [1.03, 1, 1], [-0.32, 0, 0]);
      add(g, ball(1.27), h, [0, -0.02, -0.34], [1.05, 1, 0.9]);
      for (const [fx, fy, fr, fk] of o.fringe) add(g, ball(0.42), h, [fx, fy, 0.98 - Math.abs(fx) * 0.42], [1.15 * fk, 0.72 * fk, 0.55], [-0.25, 0, fr]);
      if (o.bob) for (const s of [-1, 1]) add(g, caps(0.36, 0.95), h, [s * 1.2, -0.5, 0.05], [0.85, 1, 1], [0, 0, s * 0.08]);
      if (o.beret) { add(g, ball(1.18), o.beret, [0.12, 1.2, -0.12], [1.12, 0.4, 1.05], [0, 0, -0.16]); add(g, caps(0.07, 0.16), o.beret, [0.2, 1.72, -0.12]); }
      if (o.cap) { add(g, new THREE.SphereGeometry(1.42, 64, 32, 0, Math.PI * 2, 0, Math.PI * 0.5), o.cap, [0, 0.24, -0.1], [1.04, 1, 1.02], [-0.2, 0, 0]); add(g, ball(0.95), o.cap, [0, 0.72, 1.0], [1.02, 0.12, 0.75], [0.12, 0, 0]); add(g, ball(0.13), 0xffffff, [0, 1.64, -0.28]); }
      eyes(g, 0.47, -0.12, 1.06, 0.2, 0xff8a94);
      smile(g, 0, -0.4, 1.09, 0.2);
      add(g, caps(1.05, 1.6), o.shirt, [0, -2.35, -0.1], [1, 1, 0.8]);
      const s = o.arm;
      add(g, caps(0.24, 0.75), o.shirt, [s * 1.02, -1.5, 0.75], [1, 1, 1], [0, 0, -s * 0.35]);
      add(g, ball(0.34), skin, [s * 1.24, -0.86, 0.9], [1, 1.1, 0.8], [0, 0, 0], { roughness: 0.6, clearcoat: 0.1 });
    };
    kid(-1.08, 0.15, -0.1, { skin: 0xffd3b0, hair: 0x4a2618, bob: true, beret: 0xff2f4a, shirt: 0xff2f4a, arm: -1, fringe: [[-0.62, 0.5, 0.25, 1], [0, 0.6, 0, 1.05], [0.62, 0.5, -0.25, 1]] });
    kid(1.12, -0.15, 0.1, { skin: 0xf2b98c, hair: 0x241815, cap: 0x1f8bff, shirt: 0x1f8bff, arm: 1, fringe: [[-0.7, 0.36, 0.5, 0.8], [0.7, 0.36, -0.5, 0.8]] });
    cam.position.set(0, 0.2, 12.6); cam.lookAt(0, -0.02, 0);
  },
  // Our own haechi (blue, one horn, red and navy curls), as a round toy.
  haechi(hair) {
    sky('#ffb300', '#ffd95a', 'rgba(255,255,255,.2)');
    const g = new THREE.Group(); scene.add(g);
    const body = 0x35aef0, navy = 0x1f46b0, red = 0xff3d33;
    if (hair) hair(g, navy, red);
    else {
      for (let i = 0; i < 11; i++) { const a = -0.62 + i * (Math.PI + 1.24) / 10; add(g, ball(0.56), navy, [Math.cos(a) * 1.8, 0.1 + Math.sin(a) * 1.62, -0.75]); }
      for (let i = 0; i < 10; i++) { const a = -0.5 + i * (Math.PI + 1.0) / 9; add(g, ball(0.44), red, [Math.cos(a) * 1.48, 0.08 + Math.sin(a) * 1.36, -0.3]); }
    }
    add(g, ball(1.5), body, [0, 0, 0], [1.08, 0.95, 0.9]);
    for (const s of [-1, 1]) {
      add(g, ball(0.38), body, [s * 1.14, 1.08, 0], [1, 1.1, 0.7]); add(g, ball(0.21), 0xffa3ab, [s * 1.14, 1.08, 0.2], [1, 1.1, 0.5]);
      add(g, caps(0.1, 0.24), navy, [s * 0.62, 0.72, 1.2], [1, 1, 1], [0, 0, s * (Math.PI / 2 - 0.12)]);
      add(g, ball(0.42), 0xfff0d8, [s * 0.29, -0.4, 1.2], [1, 0.8, 0.75]);
    }
    add(g, ball(0.34), 0xa81f30, [0, -0.66, 1.1], [1.05, 0.95, 0.7]); // open, laughing mouth
    add(g, ball(0.2), 0xff7f8d, [0, -0.8, 1.27], [1, 0.6, 0.6]);
    add(g, ball(0.21), 0x1c2c62, [0, -0.13, 1.54], [1.35, 0.9, 0.8]);
    for (let i = 0; i < 4; i++) add(g, ball(0.3 - i * 0.055), 0xffc21a, [0, 1.42 + i * 0.22, 0.42 - i * 0.02], [1, 0.8, 1]); // the horn, in rings
    eyes(g, 0.64, 0.24, 1.2, 0.27, 0xff8f9c);
    g.rotation.set(-0.02, -0.2, 0); cam.position.set(0, 0.5, 11.9); cam.lookAt(0, 0.17, 0);
  },
  // Namsan tower as a smiling toy on its hill.
  tower() {
    sky('#ff3d73', '#ffa24d', 'rgba(255,255,255,.12)');
    const g = new THREE.Group(); scene.add(g);
    add(g, ball(2.6), 0x2fb84c, [0, -4.05, 0], [1.4, 1, 1]);
    for (const [x, y, z, k, c] of [[-1.85, -1.55, 0.9, 0.58, 0x1f9a40], [-1.2, -1.72, 1.5, 0.42, 0x4fca5e], [1.8, -1.55, 0.9, 0.6, 0xff86b0], [1.18, -1.74, 1.5, 0.42, 0xffb0cb]]) add(g, ball(k), c, [x, y, z]);
    const w = 0xffeed6, blue = 0x1f55c8;
    add(g, new THREE.CylinderGeometry(0.6, 0.85, 2.2, 48), w, [0, -1.1, 0]);
    add(g, box(3.3, 1.95, 2.2, 0.88), w, [0, 0.72, 0]);
    add(g, ball(1.35), blue, [0, -0.2, 0], [1, 0.32, 0.9]);
    add(g, ball(1.2), blue, [0, 1.6, 0], [1, 0.36, 0.8]);
    add(g, caps(0.2, 0.4), w, [0, 2.1, 0]); add(g, caps(0.15, 0.4), 0xff2f46, [0, 2.45, 0]); add(g, ball(0.25), 0xff2f46, [0, 2.78, 0]);
    eyes(g, 0.62, 0.86, 1.12, 0.27, 0xff8f9a);
    smile(g, 0, 0.58, 1.13, 0.26);
    g.rotation.y = -0.2; cam.position.set(0, 0.6, 13.2); cam.lookAt(0, 0.42, 0);
  },
};
// The game's own people (Yozi 12-30: "use our characters"), lit as in the game
// and waving. The smile and the sparkle in the eyes are the icon's only extras.
const WAVE = { armR: [-2.75, 0, -0.55], foreR: [0, 0, 0] };
const WAVE_L = { armL: [-2.75, 0, 0.55], foreL: [0, 0, 0] };
async function people(list, { bg, dist, y, fov = 24 }) {
  scene.environment = null; sky(...bg);
  sun.intensity = 1.9; sun.position.set(-2, 4, 6);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xffe2cc, 1.7));
  const fill = new THREE.DirectionalLight(0xffffff, 1.3); fill.position.set(6, 1, 3); scene.add(fill);
  for (const { look, x = 0, z = 0, py = 0, turn = 0, tilt = 0, moves = WAVE } of list) {
    const c = createCharacter({ model: 'basic', eyeShape: 'big', lip: 'coral', ...look });
    c.root.position.set(x, py, z); c.root.rotation.set(0, turn, tilt); scene.add(c.root);
    await c.ready; c.shadow.visible = false; c.setMoves(() => moves);
    for (let k = 0; k < 60; k++) c.animate(1 / 30, 0);
    c.root.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = false; });
    const lips = c.root.getObjectByName('lips');
    if (!lips) { console.log('no lips'); continue; }
    const at = lips.position.clone(), h = lips.parent; h.remove(lips);
    const g = new THREE.Group(); g.position.copy(at); h.add(g);
    smile(g, 0, 0.05, 0.06, 0.15);
    for (const e of [-1, 1]) add(g, ball(0.045), new THREE.MeshBasicMaterial({ color: 0xffffff }), [e * +(q.get('ex') || 0.3) + 0.05, +(q.get('ey') || 0.41), +(q.get('ez') || 0.13)], [1, 1, 0.5]).castShadow = false;
  }
  cam.fov = fov; cam.position.set(0, y + 0.1, dist); cam.lookAt(0, y, 0);
}
const GIRL = { shirt: 'coral', hairStyle: 'bob', dye: 'brown', head: 'beret', blush: 'pink' };
const P = {
  solo: () => people([{ look: GIRL, turn: -0.12, tilt: 0.05 }], { bg: ['#ffb300', '#ffd95a', 'rgba(255,255,255,.2)'], dist: 2.45, y: 0.93 }),
  duo: () => people([
    { look: GIRL, x: -0.31, z: 0.05, turn: 0.15, tilt: -0.05 },
    { look: { shirt: 'sky', hairStyle: 'bangs', dye: 'black', head: 'beanie-mustard' }, x: 0.33, turn: -0.15, tilt: 0.05, moves: WAVE_L },
  ], { bg: ['#1fa2ff', '#7ad8ff', 'rgba(255,255,255,.13)'], dist: 3.0, y: 0.9 }),
  hanbok: () => people([
    { look: { model: 'hanbok-pink', skirt: 'chima-navy', hairStyle: 'braids', dye: 'brown', blush: 'pink' }, x: -0.31, z: 0.05, turn: 0.15, tilt: -0.05 },
    { look: { model: 'hanbok-baji-jade', hairStyle: 'bangs', dye: 'black' }, x: 0.33, turn: -0.15, tilt: 0.05, moves: WAVE_L },
  ], { bg: ['#12c2a4', '#7debc0', 'rgba(255,255,255,.16)'], dist: 3.0, y: 0.9 }),
  four: () => people([
    { look: { shirt: 'butter', hairStyle: 'twin', dye: 'black', blush: 'pink' }, x: -0.42, z: -0.45, py: 0.42, turn: 0.1 },
    { look: { shirt: 'mint', hairStyle: 'curly', dye: 'brown', face: 'glasses-black' }, x: 0.42, z: -0.45, py: 0.42, turn: -0.1, moves: WAVE_L },
    { look: GIRL, x: -0.34, z: 0.1, py: -0.2, turn: 0.1, moves: {} },
    { look: { shirt: 'sky', hairStyle: 'bangs', dye: 'black', head: 'beanie-mustard' }, x: 0.34, z: 0.1, py: -0.2, turn: -0.1, moves: {} },
  ], { bg: ['#ff3d73', '#ffa24d', 'rgba(255,255,255,.12)'], dist: 3.35, y: 0.95 }),
};
// Haechi, second round (Yozi 12-30: "the design can be different"): a round
// baby one. `o` picks its colours, its mane (swirls, tufts or flames) and horn.
function swirl(g, color, [x, y, z], R, dir) { // a curl like the ones carved on stone haechi
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = dir * t * Math.PI * 3.1, k = R * (1 - t * 0.86); pts.push(new THREE.Vector3(Math.cos(a) * k, Math.sin(a) * k, t * R * 0.5)); }
  const c = new THREE.CatmullRomCurve3(pts);
  add(g, ball(R * 1.12), color, [x, y, z - R * 0.25], [1, 1, 0.5]);
  add(g, new THREE.TubeGeometry(c, 60, R * 0.24, 12), color, [x, y, z + R * 0.12]);
  for (const e of [pts[0], pts[40]]) add(g, ball(R * 0.24), color, [x + e.x, y + e.y, z + R * 0.12 + e.z]);
}
function babyHaechi(o) {
  const g = new THREE.Group();
  const { body, mane, belly = 0xfff0d8, horn = 0xffc21a, nose = 0x3a2230, inner = 0xffa3ab } = o;
  if (o.style === 'swirl') {
    for (let i = 0; i < 9; i++) { const a = -0.5 + i * (Math.PI + 1) / 8; swirl(g, mane[i % mane.length], [Math.cos(a) * 1.68, 0.1 + Math.sin(a) * 1.5, -0.55], 0.56, Math.cos(a) > 0 ? 1 : -1); }
  } else if (o.style === 'cloud') {
    for (const [n, R, rr, z, k] of [[9, 1.62, 0.62, -0.6, 0], [8, 1.3, 0.46, -0.1, 1]]) for (let i = 0; i < n; i++) { const a = -0.55 + i * (Math.PI + 1.1) / (n - 1); add(g, ball(rr), mane[k % mane.length], [Math.cos(a) * R * 1.08, 0.12 + Math.sin(a) * R * 0.98, z]); }
  }
  const A = 1.62, B = 1.47, C = 1.4;
  add(g, ball(1), body, [0, 0, 0], [A, B, C]);
  // Something laid on the face at (x, y), turned to follow its curve.
  const on = (geo, color, x, y, scale, { lift = 0, rz = 0, ...m } = {}) => {
    const z = C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2)), nrm = new THREE.Vector3(x / A ** 2, y / B ** 2, z / C ** 2).normalize();
    const e = add(g, geo, color, [x + nrm.x * lift, y + nrm.y * lift, z + nrm.z * lift], scale, [0, 0, 0], m);
    e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rz)); return e;
  };
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const s of [-1, 1]) {
    add(g, ball(0.42), body, [s * 1.12, 1.08, 0.2], [1, 1.05, 0.62], [0, 0, -s * 0.5]); add(g, ball(0.25), inner, [s * 1.13, 1.1, 0.37], [1, 1.05, 0.5], [0, 0, -s * 0.5]);
    on(ball(0.15), o.brow ?? mane[0], s * 0.64, 0.6, [1.2, 0.72, 0.5], { rz: s * 0.18 });
    on(ball(0.35), 0x2b1620, s * 0.72, 0.02, [0.92, 1.1, 0.32], { roughness: 0.12 });
    on(ball(0.125), shine, s * 0.72 + 0.1, 0.16, [1, 1, 0.3], { lift: 0.1 }).castShadow = false;
    on(ball(0.06), shine, s * 0.72 - 0.11, -0.12, [1, 1, 0.3], { lift: 0.1 }).castShadow = false;
    on(ball(0.25), 0xff8296, s * 1.08, -0.42, [1.1, 0.72, 0.22], { roughness: 0.8, clearcoat: 0 });
    add(g, ball(0.27), belly, [s * 0.17, -0.42, 1.3], [1, 0.8, 0.7]);
    add(g, ball(0.42), body, [s * 0.72, -1.38, 0.95], [1, 0.82, 0.85]); // paws
    for (const t of [-1, 0, 1]) add(g, ball(0.1), belly, [s * 0.72 + t * 0.17, -1.42 + (t ? 0 : -0.03), 1.27], [0.9, 1.1, 0.6]);
  }
  add(g, ball(0.19), 0xb3203a, [0, -0.6, 1.27], [1, 0.95, 0.6]); add(g, ball(0.12), 0xff7f8d, [0, -0.67, 1.35], [1, 0.65, 0.5]);
  add(g, ball(0.13), nose, [0, -0.24, 1.5], [1.4, 0.95, 0.75]);
  add(g, ball(0.28), horn, [0, 1.46, 0.45], [1, 1.25, 1], [0.15, 0, 0]); // one small round horn
  for (const [x, y] of [[-0.17, 1.0], [0.17, 1.0], [0, 0.8]]) on(ball(0.09), o.spot ?? mane[0], x, y, [1, 1, 0.4]); // scales on the brow
  return g;
}
const BABY = {
  jade: { style: 'swirl', body: 0x2fc7a6, mane: [0xff7a2e], belly: 0xfff0d8 },
  gold: { style: 'cloud', body: 0xffc02e, mane: [0xe8322f, 0xff7a3a], horn: 0x2fb8a0, brow: 0xe8322f },
  blue: { style: 'swirl', body: 0x3fb0f5, mane: [0x2450c8, 0xff4438], spot: 0xffd23f, brow: 0x2450c8 },
  white: { style: 'swirl', body: 0xfff1dc, mane: [0xff4a5e, 0xffb52e], belly: 0xffffff, brow: 0xff4a5e, spot: 0xff4a5e, horn: 0x35b8f5 },
};
const BG = { jade: ['#ffc21a', '#ffe07a', 'rgba(255,255,255,.2)'], gold: ['#1fa2ff', '#7ad8ff', 'rgba(255,255,255,.13)'], blue: ['#ffb300', '#ffd95a', 'rgba(255,255,255,.2)'], white: ['#12c2a4', '#7debc0', 'rgba(255,255,255,.16)'] };
for (const k of Object.keys(BABY)) P['h-' + k] = () => {
  sky(...BG[k]); const g = babyHaechi(BABY[k]); g.rotation.set(-0.02, -0.16, 0.03); scene.add(g);
  cam.position.set(0, 0.4, 11.4); cam.lookAt(0, 0.08, 0);
};
// One of our people with a haechi beside them, cheek to cheek.
for (const k of Object.keys(BABY)) P['with-' + k] = async () => {
  await people([{ look: GIRL, x: -0.25, z: -0.1, turn: 0.12, tilt: -0.05 }], { bg: BG[k], dist: 2.75, y: 0.9 });
  const g = babyHaechi(BABY[k]); g.scale.setScalar(0.138); g.position.set(0.21, 0.63, 0.35); g.rotation.set(-0.02, -0.18, 0.07); scene.add(g);
};
// Third round (Yozi 12-30: the round baby one was "worse than before"): the
// first haechi, kept, with only small touches. v: 1 eyes, 2 + curls on the
// brow and a fuller mane, 3 laughing eyes.
function haedori(v) {
  sky('#ffb300', '#ffd95a', 'rgba(255,255,255,.2)');
  const g = new THREE.Group(); scene.add(g);
  const body = 0x35aef0, navy = 0x1f46b0, red = 0xff3d33, cream = 0xfff0d8, dark = 0x2b1a22;
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 11; i++) { const a = -0.62 + i * (Math.PI + 1.24) / 10; add(g, ball(0.58), navy, [Math.cos(a) * 1.8, 0.1 + Math.sin(a) * 1.62, -0.75]); }
  for (let i = 0; i < 10; i++) { const a = -0.5 + i * (Math.PI + 1.0) / 9; add(g, ball(0.46), red, [Math.cos(a) * 1.5, 0.08 + Math.sin(a) * 1.38, -0.3]); }
  add(g, ball(1.5), body, [0, 0, 0], [1.08, 0.96, 0.9]);
  for (const s of [-1, 1]) {
    add(g, ball(0.38), body, [s * 1.14, 1.08, 0.05], [1, 1.1, 0.7]); add(g, ball(0.21), 0xffa3ab, [s * 1.14, 1.08, 0.25], [1, 1.1, 0.5]);
    add(g, caps(0.09, 0.17), navy, [s * 0.6, 0.67, 1.2], [1, 1, 1], [0, 0, s * (Math.PI / 2 - 0.16)]);
    add(g, ball(0.4), cream, [s * 0.27, -0.43, 1.2], [1, 0.78, 0.75]);
    add(g, ball(0.27), 0xff8494, [s * 1.02, -0.2, 1.0], [1.05, 0.72, 0.3], [0, s * 0.62, 0], { roughness: 0.8, clearcoat: 0 });
    if (v === 3) { add(g, new THREE.TorusGeometry(0.24, 0.075, 16, 40, Math.PI), dark, [s * 0.6, 0.1, 1.29], [1, 1.05, 0.6], [0, s * 0.35, 0]); for (const e of [-1, 1]) add(g, ball(0.075), dark, [s * 0.6 + e * 0.24 * Math.cos(0.35), 0.1, 1.29 - s * e * 0.24 * Math.sin(0.35)], [1, 1, 0.7]); }
    else {
      add(g, ball(0.32), dark, [s * 0.6, 0.18, 1.18], [0.86, 1.12, 0.45], [0, s * 0.35, 0], { roughness: 0.12 });
      add(g, ball(0.115), shine, [s * 0.6 + 0.08, 0.33, 1.32], [1, 1, 0.5]).castShadow = false;
      add(g, ball(0.055), shine, [s * 0.6 - 0.09, 0.03, 1.33], [1, 1, 0.5]).castShadow = false;
    }
  }
  add(g, ball(0.33), 0xa81f30, [0, -0.68, 1.1], [1.05, 0.95, 0.7]); add(g, ball(0.2), 0xff7f8d, [0, -0.82, 1.27], [1, 0.6, 0.6]);
  add(g, ball(0.2), 0x1c2c62, [0, -0.17, 1.52], [1.35, 0.9, 0.8]); add(g, ball(0.05), shine, [0.06, -0.1, 1.68], [1.5, 0.8, 0.4]).castShadow = false;
  if (v > 1) for (const [x, y, z, k] of [[-0.42, 1.24, 0.62, 0.3], [0.42, 1.24, 0.62, 0.3], [0, 1.16, 0.86, 0.34]]) add(g, ball(k), red, [x, y, z]);
  for (let i = 0; i < 3; i++) add(g, ball(0.29 - i * 0.065), 0xffc21a, [0, (v > 1 ? 1.62 : 1.45) + i * 0.24, 0.5 - i * 0.02], [1, 0.82, 1]);
  g.rotation.set(-0.02, -0.18, 0.02); cam.position.set(0, 0.5, 11.9); cam.lookAt(0, 0.2, 0);
}
for (const v of [1, 2, 3]) P['dori' + v] = () => haedori(v);
// Fourth round (Yozi 12-30: "keep the original haechi, just change the hair a
// little"): the first face untouched, four manes.
const ring = (n, from, rx, ry, f) => { for (let i = 0; i < n; i++) { const a = from + i * (Math.PI - 2 * from) / (n - 1); f(Math.cos(a) * rx, 0.1 + Math.sin(a) * ry, i, a); } };
const HAIR = {
  // The same mane, with red curls falling on the forehead.
  bangs(g, navy, red) {
    ring(11, -0.62, 1.8, 1.62, (x, y) => add(g, ball(0.56), navy, [x, y, -0.75]));
    ring(10, -0.5, 1.48, 1.36, (x, y) => add(g, ball(0.44), red, [x, y, -0.3]));
    for (const [x, y, z, k] of [[-0.48, 1.22, 0.55, 0.28], [0.48, 1.22, 0.55, 0.28], [-0.2, 1.14, 0.78, 0.27], [0.22, 1.14, 0.78, 0.27]]) add(g, ball(k), red, [x, y, z]);
  },
  // Carved swirls, as on stone haechi: navy behind, red in front.
  swirl(g, navy, red) {
    ring(9, -0.55, 1.74, 1.6, (x, y, i, a) => swirl(g, navy, [x, y, -0.8], 0.53, Math.cos(a) > 0 ? 1 : -1));
    ring(8, -0.45, 1.5, 1.36, (x, y, i, a) => swirl(g, red, [x, y, -0.3], 0.42, Math.cos(a) > 0 ? 1 : -1));
  },
  // Many small curls, like a perm.
  perm(g, navy, red) {
    ring(19, -0.66, 1.98, 1.78, (x, y) => add(g, ball(0.35), navy, [x, y, -0.8]));
    ring(17, -0.6, 1.72, 1.54, (x, y) => add(g, ball(0.34), navy, [x, y, -0.5]));
    ring(15, -0.52, 1.46, 1.34, (x, y) => add(g, ball(0.31), red, [x, y, -0.2]));
    for (let i = -2; i <= 2; i++) add(g, ball(0.25), red, [i * 0.29, 1.26 - Math.abs(i) * 0.05, 0.62 - Math.abs(i) * 0.08]);
  },
  // Soft locks that sweep up to a point, like a flame.
  flame(g, navy, red) {
    const lock = (c, k) => (x, y, i, a) => {
      const lean = Math.cos(a) > 0.05 ? 0.5 : Math.cos(a) < -0.05 ? -0.5 : 0, pts = [[0, 0], [0.34, 0.12], [0.42, 0.42], [0.3, 0.8], [0.14, 1.1], [0.05, 1.24], [0, 1.27]].map(([u, w]) => new THREE.Vector2(u * k, w * k));
      add(g, new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(40), 40), c, [x, y, k > 0.7 ? -0.7 : -0.25], [1, 1, 0.75], [0, 0, a - Math.PI / 2 + lean * 0.7]);
    };
    ring(11, -0.55, 1.4, 1.22, lock(navy, 0.86)); ring(10, -0.45, 1.22, 1.08, lock(red, 0.64));
  },
};
// Pomade (Yozi 12-30: "make it funny, pomade hair"): thick, wet-looking locks
// combed back over a shiny cap. The horn is taken out and put back by `horn`.
const WET = { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 };
const lockOf = (g, color, pts, R) => {
  const c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
  add(g, new THREE.TubeGeometry(c, 60, R, 20), color, [0, 0, 0], [1, 1, 1], [0, 0, 0], WET);
  for (const e of [pts[0], pts[pts.length - 1]]) add(g, ball(R), color, e, [1, 1, 1], [0, 0, 0], WET);
};
function slickSides(g, navy) {
  add(g, new THREE.SphereGeometry(1.56, 64, 40, 0, Math.PI * 2, 0, Math.PI * 0.5), navy, [0, 0.14, -0.2], [1.07, 0.98, 0.94], [-0.62, 0, 0], WET);
  for (let i = 0; i < 4; i++) add(g, ball(0.25 - i * 0.05), 0xffc21a, [0, 1.06 + i * 0.2, 1.3 + i * 0.09], [1, 0.82, 1]); // the horn, in front of the hair
  add(g, ball(1.5), navy, [0, 0, -0.28], [1.12, 0.96, 0.85], [0, 0, 0], WET);
  for (const s of [-1, 1]) { // sideburns, in front of the ears
    add(g, caps(0.17, 0.55), navy, [s * 1.36, 0.36, 0.55], [1.1, 1, 0.9], [0, 0, s * 0.2], WET);
  }
}
// The big rolled front.
HAIR.quiff = (g, navy, red, big = 1) => {
  slickSides(g, navy);
  for (let i = 0; i < 8; i++) {
    const t = i / 7, x = -0.92 + t * 1.84, h = big * (0.52 + 0.5 * Math.sin(Math.PI * (0.18 + t * 0.7))), f = big * 0.42 * Math.sin(Math.PI * (0.1 + t * 0.8)), y0 = 1.16 - 0.26 * x * x;
    lockOf(g, i === 1 || i === 6 ? red : navy, [[x * 0.94, y0, 0.72 - 0.18 * x * x], [x * 1.0, y0 + h * 0.55, 1.0 + f], [x * 1.02 + 0.06, y0 + h, 0.72 + f * 0.6], [x * 0.98 + 0.06, y0 + h * 0.92, 0.0], [x * 0.85, y0 + 0.1, -0.9]], 0.235);
  }
};
// The same, far too much of it.
HAIR.giant = (g, navy, red) => HAIR.quiff(g, navy, red, 1.75);
HAIR.shades = (g, navy, red) => {
  HAIR.quiff(g, navy, red);
  const black = 0x14121c;
  for (const s of [-1, 1]) add(g, box(1.0, 0.74, 0.16, 0.08), black, [s * 0.6, 0.24, 1.42], [1, 1, 1], [0, s * 0.3, -s * 0.05], WET);
  add(g, caps(0.05, 0.3), black, [0, 0.42, 1.54], [1, 1, 1], [0, 0, Math.PI / 2], WET);
  for (const s of [-1, 1]) add(g, caps(0.045, 0.42), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }), [s * 0.58 - 0.2, 0.24, 1.56], [1, 1, 0.2], [0, s * 0.3, -0.6]).castShadow = false;
};
// All red (Yozi 12-30: "just red hair, it feels Korean too"): with the blue face, the taegeuk's two colours.
HAIR.mane = (g, navy, red) => {
  ring(11, -0.62, 1.8, 1.62, (x, y) => add(g, ball(0.56), navy, [x, y, -0.75]));
  ring(10, -0.5, 1.48, 1.36, (x, y) => add(g, ball(0.44), red, [x, y, -0.3]));
};
const RED = 0xe0141c, RED2 = 0xff3a2e;
for (const k of ['quiff', 'giant', 'shades', 'mane', 'bangs']) HAIR['red-' + k] = (g) => HAIR[k](g, k === 'mane' || k === 'bangs' ? 0xc4121c : RED, RED2);
for (const k of Object.keys(HAIR)) P['hair-' + k] = () => { D.haechi(HAIR[k]); if (/quiff|giant|shades/.test(k)) { const far = k.endsWith('giant'); cam.position.z = far ? 14.6 : 12.4; cam.lookAt(0, far ? 0.78 : 0.42, 0); } };
const d = q.get('d') || 'solo';
await (P[d] || D[d])();
cam.updateProjectionMatrix();
r.render(scene, cam);
document.title = 'ready';
