// The inside of the taxi for the ride's back-seat scene (index.html
// #taxi-ride), from the game's own parts: ?v=seats (the front seats, the
// driver from behind, the screen on the passenger's headrest) or ?v=mirror
// (the driver's eyes in the mirror). shot.mjs saves both, see-through.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createCharacter } from '../../src/core/character.js';

const mirror = new URLSearchParams(location.search).get('v') === 'mirror';
const [W, H] = mirror ? [396, 138] : [1200, 720];
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(1);
r.setSize(W, H);
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(r.domElement);
const s = new THREE.Scene();
s.add(new THREE.HemisphereLight(0xffffff, 0x8a7f90, 1.7));
const sun = new THREE.DirectionalLight(0xfff2dd, 1.7);
sun.position.set(-2.2, 3.5, mirror ? 3 : -2.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 });
s.add(sun);

const lam = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 });
const block = (w, h, d, rad, mat, x, y, z, rx = 0) => {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 6, rad), mat);
  m.position.set(x, y, z); m.rotation.x = rx;
  m.castShadow = m.receiveShadow = true;
  s.add(m);
  return m;
};
// The driver: the street taxi's (game/taxi-car.js DRIVER_LOOK).
const driver = createCharacter({ shirt: 'sky', pants: 'navy', hair: 'espresso', hairStyle: 'short', head: 'cap-black', hatColor: 'navy' });
s.add(driver.root);
driver.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });

let cam;
if (mirror) {
  cam = new THREE.PerspectiveCamera(10.5, W / H, 0.05, 20);
  cam.position.set(0, 0.93, 1.75);
  cam.lookAt(0, 0.93, 0);
} else {
  // Looking ahead (+z) from the back seat: the driver sits on the left, x > 0.
  cam = new THREE.PerspectiveCamera(34, W / H, 0.05, 20);
  cam.position.set(0, 0.72, -2.6); // (level: the ad's screen stays a rectangle)
  cam.lookAt(0, 0.72, 0);
  const leather = lam('#54495f'), panel = lam('#6d6079'), piping = lam('#f39a3d'), dark = lam('#26212d'), metal = lam('#b9b4c4');
  for (const x of [0.52, -0.52]) {
    block(0.86, 1.3, 0.2, 0.09, leather, x, 0.02, -0.42, -0.06); // the seat's back
    block(0.62, 0.9, 0.04, 0.02, panel, x, 0.06, -0.525, -0.06);
    block(0.66, 0.94, 0.02, 0.01, piping, x, 0.06, -0.516, -0.06);
  }
  // The passenger's headrest, and the driver's lower (his big head shows).
  for (const dx of [-0.1, 0.1]) block(0.025, 0.2, 0.025, 0.01, metal, -0.52 + dx, 0.72, -0.4);
  block(0.5, 0.3, 0.16, 0.07, leather, -0.52, 0.9, -0.4);
  // The screen hung on the back of the passenger's seat: the page lays the ad over it (3:4).
  block(0.66, 0.86, 0.05, 0.035, dark, -0.52, 0.66, -0.66);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshBasicMaterial({ color: '#111018' }));
  face.rotation.y = Math.PI;
  face.position.set(-0.52, 0.66, -0.69);
  s.add(face);
  // Between the seats: the armrest and the fare meter.
  block(0.2, 0.5, 0.5, 0.05, dark, 0, 0.0, -0.1);
  block(0.24, 0.16, 0.08, 0.02, dark, 0, 0.5, 0.25);
  const c = document.createElement('canvas');
  c.width = 192; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#1a0d10'; g.fillRect(0, 0, 192, 96);
  g.fillStyle = '#ff5a46'; g.font = '800 60px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('주행', 96, 52);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  lamp.rotation.y = Math.PI; lamp.position.set(0, 0.5, 0.2);
  s.add(lamp);
  driver.root.position.set(0.52, 0.12, -0.05);
  // Where the screen lands in the picture, in % (style.css .taxi-ad).
  cam.updateMatrixWorld();
  const at = [[-0.22, 1.06], [-0.82, 0.26]].map(([x, y]) => new THREE.Vector3(x, y, -0.69).project(cam)).map((v) => [(v.x + 1) * 50, (1 - v.y) * 50]);
  window.__ad = { left: at[0][0], top: at[0][1], width: at[1][0] - at[0][0], height: at[1][1] - at[0][1] };
}
const clock = new THREE.Clock();
let t = 0;
(function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  driver.animate?.(dt, 0, false);
  r.render(s, cam);
  window.__ready = t > 1.5;
  requestAnimationFrame(loop);
})();
