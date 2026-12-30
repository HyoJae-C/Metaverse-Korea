// The app icon: 해도리 (Haedori), our haechi mascot, as a shiny toy: blue, with
// red pomade hair and one gold horn (Yozi 2026-12-30). build.mjs renders this
// page and writes the icon files; nothing here ships with the game.
// ?zoom=0.8 draws the head smaller (Android cuts its icon to a circle).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const S = 1024;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(S, S);
r.shadowMap.enabled = true;
document.body.appendChild(r.domElement);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.5;
const sun = new THREE.DirectionalLight(0xfff4e0, 1.9);
sun.position.set(-3, 6, 7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5;
sun.shadow.normalBias = 0.03;
sun.shadow.bias = -0.0004;
scene.add(sun, new THREE.HemisphereLight(0xffffff, 0xffd9c8, 0.45));

// Yellow, with soft rays from the middle.
{
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 0, S);
  bg.addColorStop(0, '#ffb300');
  bg.addColorStop(1, '#ffd95a');
  x.fillStyle = bg;
  x.fillRect(0, 0, S, S);
  x.fillStyle = 'rgba(255,255,255,.2)';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, b = a + Math.PI / 12;
    x.beginPath();
    x.moveTo(S / 2, S * 0.52);
    x.lineTo(S / 2 + Math.cos(a) * S, S * 0.52 + Math.sin(a) * S);
    x.lineTo(S / 2 + Math.cos(b) * S, S * 0.52 + Math.sin(b) * S);
    x.fill();
  }
  scene.background = new THREE.CanvasTexture(c);
  scene.background.colorSpace = THREE.SRGBColorSpace;
}

const g = new THREE.Group();
scene.add(g);
const WET = { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 };
const ball = (rad) => new THREE.SphereGeometry(rad, 48, 32);
const caps = (rad, l) => new THREE.CapsuleGeometry(rad, l, 16, 32);
function add(geo, color, at, scale = [1, 1, 1], rot = [0, 0, 0], look = {}) {
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.38, clearcoat: 0.45, clearcoatRoughness: 0.3, ...look }));
  m.position.set(...at);
  m.scale.set(...scale);
  m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
}

const BLUE = 0x35aef0, NAVY = 0x1f46b0, RED = 0xe0141c, RED2 = 0xff3a2e, CREAM = 0xfff0d8, DARK = 0x2b1a22, GOLD = 0xffc21a;

// The face.
add(ball(1.5), BLUE, [0, 0, 0], [1.08, 0.95, 0.9]);
for (const s of [-1, 1]) {
  add(ball(0.38), BLUE, [s * 1.14, 1.08, 0], [1, 1.1, 0.7]); // ears
  add(ball(0.21), 0xffa3ab, [s * 1.14, 1.08, 0.2], [1, 1.1, 0.5]);
  add(caps(0.1, 0.24), NAVY, [s * 0.62, 0.72, 1.2], [1, 1, 1], [0, 0, s * (Math.PI / 2 - 0.12)]); // brows
  add(ball(0.42), CREAM, [s * 0.29, -0.4, 1.2], [1, 0.8, 0.75]); // muzzle
  add(ball(0.27), DARK, [s * 0.64, 0.24, 1.2], [0.86, 1.18, 0.45], [0, 0, 0], { roughness: 0.15 }); // eyes
  add(ball(0.092), 0xffffff, [s * 0.64 + 0.07, 0.37, 1.313], [1, 1, 0.5], [0, 0, 0], { emissive: 0xffffff });
  add(ball(0.256), 0xff8f9c, [s * 1.058, -0.124, 1.168], [1.15, 0.72, 0.25], [0, 0, 0], { roughness: 0.8, clearcoat: 0 }); // cheeks
}
add(ball(0.34), 0xa81f30, [0, -0.66, 1.1], [1.05, 0.95, 0.7]); // the laughing mouth
add(ball(0.2), 0xff7f8d, [0, -0.8, 1.27], [1, 0.6, 0.6]);
add(ball(0.21), 0x1c2c62, [0, -0.13, 1.54], [1.35, 0.9, 0.8]);

// The hair: a shiny cap, sideburns, and thick locks rolled up and combed back.
add(new THREE.SphereGeometry(1.56, 64, 40, 0, Math.PI * 2, 0, Math.PI / 2), RED, [0, 0.14, -0.2], [1.07, 0.98, 0.94], [-0.62, 0, 0], WET);
add(ball(1.5), RED, [0, 0, -0.28], [1.12, 0.96, 0.85], [0, 0, 0], WET);
for (const s of [-1, 1]) add(caps(0.17, 0.55), RED, [s * 1.36, 0.36, 0.55], [1.1, 1, 0.9], [0, 0, s * 0.2], WET);
for (let i = 0; i < 8; i++) {
  const t = i / 7, x = -0.92 + t * 1.84, y = 1.16 - 0.26 * x * x;
  const h = 0.52 + 0.5 * Math.sin(Math.PI * (0.18 + t * 0.7)), f = 0.42 * Math.sin(Math.PI * (0.1 + t * 0.8));
  const pts = [[x * 0.94, y, 0.72 - 0.18 * x * x], [x, y + h * 0.55, 1 + f], [x * 1.02 + 0.06, y + h, 0.72 + f * 0.6], [x * 0.98 + 0.06, y + h * 0.92, 0], [x * 0.85, y + 0.1, -0.9]];
  const color = i === 1 || i === 6 ? RED2 : RED;
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 60, 0.235, 20), color, [0, 0, 0], [1, 1, 1], [0, 0, 0], WET);
  for (const end of [pts[0], pts[4]]) add(ball(0.235), color, end, [1, 1, 1], [0, 0, 0], WET);
}

// One smooth horn, bent a little, standing out in front of the hair.
{
  const H = 0.94, R = 0.27, pts = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    pts.push(new THREE.Vector2(Math.max(1e-4, R * (1 - 0.52 * t) * Math.sqrt(1 - t ** 5)), t * H));
  }
  const horn = new THREE.LatheGeometry(pts, 48), p = horn.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.2 * (p.getY(i) / H) ** 2);
  horn.computeVertexNormals();
  add(horn, GOLD, [-0.04, 0.88, 1.12], [1, 1, 1], [0.62, 0, 0], { roughness: 0.25 });
}

g.rotation.set(-0.02, -0.2, 0);
const zoom = +(new URLSearchParams(location.search).get('zoom') || 1);
const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
cam.position.set(0, 0.5, 11.7);
cam.lookAt(0, 0.4, 0);
g.scale.setScalar(zoom);
g.position.y = 0.4 * (1 - zoom);
r.render(scene, cam);
document.title = 'ready';
