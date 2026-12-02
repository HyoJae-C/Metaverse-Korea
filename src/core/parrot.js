// An African grey parrot (회색앵무, Yozi 2026-12-01): grey scalloped body,
// a white face, a black hooked beak and the short red tail. It stands
// upright, as on a perch; front is +z. Same parts as the other animals
// (core/pets.js makeAnimal) plus `wings`, so it can flap.
import * as THREE from 'three';

const mats = {};
const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
const sphere = (r, w = 12, h = 10) => new THREE.SphereGeometry(r, w, h);
function part(g, geo, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  g.add(m);
  return m;
}
export const GREY = '#9a9fa8', GREY_DARK = '#7b808a', GREY_PALE = '#c3c7cd', FACE = '#f1f2f0', BEAK = '#2a2a2e', TAIL = '#c9322b', EYE = '#f3e7a6';

export function makeParrot(scale = 1) {
  const root = new THREE.Group();
  root.userData.noSnow = true;
  const body = new THREE.Group();
  body.scale.setScalar(scale);
  root.add(body);
  const torso = part(body, sphere(0.1), GREY, 0, 0.19, 0, 1, 1.4, 1.05);
  torso.rotation.x = 0.18; // (leaning a little forward over its feet)
  part(body, sphere(0.085), GREY_PALE, 0, 0.2, 0.035, 0.92, 1.25, 0.8); // the paler scalloped chest
  const head = new THREE.Group();
  head.position.set(0, 0.36, 0.035);
  body.add(head);
  part(head, sphere(0.082), GREY_PALE, 0, 0, 0, 1, 0.98, 1.02);
  part(head, sphere(0.07), GREY, 0, 0.03, -0.025, 1.05, 0.9, 1); // a darker crown and nape
  for (const s of [-1, 1]) {
    part(head, sphere(0.05, 10, 8), FACE, 0.054 * s, -0.002, 0.042, 0.5, 0.72, 0.72); // the bare white face round the eye
    part(head, sphere(0.017, 8, 6), EYE, 0.07 * s, 0.008, 0.056, 0.5, 1, 1); // a pale yellow eye
    part(head, sphere(0.008, 6, 6), '#111114', 0.076 * s, 0.008, 0.06);
  }
  const beak = part(head, new THREE.ConeGeometry(0.026, 0.07, 8), BEAK, 0, -0.022, 0.082, 0.8, 1, 1.25); // the hooked upper beak, curving down
  beak.rotation.x = Math.PI * 0.72;
  part(head, sphere(0.024, 8, 6), BEAK, 0, -0.004, 0.07, 0.8, 0.8, 1); // (its rounded top)
  part(head, sphere(0.014, 8, 6), BEAK, 0, -0.05, 0.058, 1, 0.7, 1.2); // the lower beak
  const wings = [];
  for (const s of [-1, 1]) { // each hangs from its shoulder, so it can lift
    const w = new THREE.Group();
    w.position.set(0.085 * s, 0.27, -0.005);
    part(w, sphere(0.075), GREY_DARK, 0.008 * s, -0.095, -0.01, 0.32, 1.45, 0.95);
    part(w, sphere(0.05, 8, 6), '#5d626b', 0.012 * s, -0.17, -0.03, 0.25, 1.2, 0.8); // dark flight feathers at the tip
    body.add(w);
    wings.push(w);
  }
  const tail = new THREE.Group();
  tail.position.set(0, 0.1, -0.07);
  body.add(tail);
  const t = part(tail, new THREE.BoxGeometry(0.075, 0.13, 0.022), TAIL, 0, -0.045, -0.015); // the red tail
  t.rotation.x = 0.5;
  const legs = [];
  for (const s of [-1, 1]) {
    legs.push(part(body, new THREE.CylinderGeometry(0.014, 0.014, 0.06, 6), '#55555c', 0.04 * s, 0.045, 0.01));
    part(body, sphere(0.022, 8, 6), '#55555c', 0.04 * s, 0.014, 0.022, 1, 0.6, 1.5); // toes round the perch
  }
  return { root, body, head, tail, legs, wings, ears: [] };
}

// What a parrot says, as a little speech bubble that floats over it and
// always faces the camera, readable from anywhere in the room. `text` is drawn as text only. dispose() when done.
export function speechBubble(text) {
  const c = document.createElement('canvas'), h = 96, pad = 28;
  let g = c.getContext('2d');
  const font = '800 44px system-ui, sans-serif';
  g.font = font;
  const w = Math.min(640, Math.ceil(g.measureText(text).width) + pad * 2);
  c.width = w; c.height = h;
  g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.strokeStyle = '#2a2f3a'; g.lineWidth = 4;
  g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); g.stroke();
  g.fillStyle = '#20242c'; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h / 2 + 2, w - pad);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, sizeAttenuation: false })); // (the same size on screen from across the room)
  s.scale.set(0.07 * w / h, 0.07, 1); s.renderOrder = 20; s.name = 'pet-says';
  s.userData.dispose = () => { s.removeFromParent(); tex.dispose(); s.material.dispose(); };
  return s;
}
