// Umbrella lineup (before/after checks of how the open umbrella sits over the head).
// ?heads=-,santa-hat&spd=0 — rows by hat (or ?u=blue,rainbow,dots,xmas: rows by umbrella), columns from behind-above (the game
// camera), back-left, the side and the front.
import * as THREE from 'three';
import { createCharacter } from '../../src/core/character.js';
const q = new URLSearchParams(location.search);
const styles = q.get('u') ? q.get('u').split(',') : null;
const heads = styles ? styles.map(() => q.get('heads') || '-') : (q.get('heads') || '-,santa-hat').split(',');
const spd = +(q.get('spd') || 0);
// arm={"arm":[..],"fore":[..]} / at={...}: tune core/model-pack.js UMB_ARM and core/character.js UMB_AT live.
if (q.get('arm')) globalThis.__umb = JSON.parse(q.get('arm'));
if (q.get('at')) globalThis.__umbAt = JSON.parse(q.get('at'));
const views = [['behind', Math.PI, 0.5], ['back-left', Math.PI * 1.25, 0.35], ['side', Math.PI / 2, 0.12], ['front', -0.35, 0.12]];
const P = 340, W = views.length * P, H = heads.length * P;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.setSize(W, H); r.setScissorTest(true);
document.body.appendChild(r.domElement);
const scenes = [];
for (const [row, head] of heads.entries()) for (const [col, [, yaw, pitch]] of views.entries()) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0xe9e4da);
  s.add(new THREE.HemisphereLight(0xffffff, 0xb8ad98, 1.6));
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, 3); s.add(d);
  const c = createCharacter({ model: 'basic', shirt: 'cream', pants: 'denim', hair: 'espresso', skin: 'fair', head: head === '-' ? null : head });
  c.setUmbrella(styles ? styles[row] : true); c.root.rotation.y = yaw; s.add(c.root);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
  cam.position.set(0, 1.0 + 3.6 * Math.sin(pitch), 3.6 * Math.cos(pitch)); cam.lookAt(0, 0.95, 0);
  scenes.push({ s, c, cam, x: col * P, y: (heads.length - 1 - row) * P });
}
const clock = new THREE.Clock();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  for (const v of scenes) { v.c.animate(dt, spd); r.setViewport(v.x, v.y, P, P); r.setScissor(v.x, v.y, P, P); r.render(v.s, v.cam); }
  requestAnimationFrame(loop);
}
loop();
