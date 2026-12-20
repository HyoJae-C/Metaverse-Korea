import * as THREE from 'three';
import { createCharacter } from '../../src/core/character.js';
import { parseRide } from '../../src/core/bike-garage.js';
import { Companion } from '../../src/core/companion.js';
import { ITEMS } from '../../src/core/inventory.js';
const q = new URLSearchParams(location.search);
const ids = (q.get('m') || 'basic,rogue,hooded,knight,suit-navy,coat-camel,varsity-navy,cardigan-brown').split(',');
const yaw = +(q.get('yaw') || 0.45);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color(0xe9e4da);
s.add(new THREE.HemisphereLight(0xffffff, 0xb8ad98, 1.6));
const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, 3); s.add(d);
const n = ids.length, sp = +(q.get('sp') || 1.25);
// fy/fh: a close-up band (bottom y and height, metres), e.g. fy=0&fh=0.5 for shoes.
const fy = +(q.get('fy') ?? -0.05), fh = +(q.get('fh') ?? 1.5), P = +(q.get('px') || 300);
const W = n * P, H = Math.round(fh * P / sp); // square pixels: P per character
r.setSize(W, H);
let cam = new THREE.OrthographicCamera(-n * sp / 2, n * sp / 2, fy + fh, fy, 0.1, 50);
cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0);
// persp=x,y,z: a perspective view from there (e.g. from above, for lying poses).
const pv = q.get('persp');
if (pv) { const [x, y, z] = pv.split(',').map(Number); const pc = new THREE.PerspectiveCamera(40, W / H, 0.05, 50); pc.position.set(x, y, z); pc.lookAt(0, 0.3, 0); cam = pc; }
const chars = ids.map((id, i) => {
  const [model, shirt = 'cream', pants = 'denim', shoes = null, hairStyle = null, hair = 'espresso', back = null, head = null, face = null] = id.split(':');
  const hand = id.split(":")[9] || null;
  const dye = id.split(':')[10] || null; // a hair salon dye (data/appearance.js PALETTES.dye)
  const c = createCharacter({ model, shirt, pants, shoes: shoes || null, hairStyle: hairStyle || null, hair, skin: 'fair', back: back || null, head: head || null, face: face || null, hand, dye });
  // bike=sleigh (or a rideCode, e.g. bike.0.-.-.sleigh): everyone on that ride.
  const bk = q.get('bike');
  if (bk) c.setBike(1, bk.includes('.') ? parseRide(bk) : { type: 'bike', tier: 0, color: '#c8102e', pattern: null, body: bk === 'plain' ? null : bk });
  c.root.position.x = (i - (n - 1) / 2) * sp; c.root.rotation.y = yaw;
  // pets=pet-shiba,pet-monkey: each one pulls its character's sleigh.
  const pid = (q.get('pets') || '').split(',')[i];
  if (pid && ITEMS[pid]?.pet) { c.pet = new Companion(pid, ITEMS[pid].pet); s.add(c.pet.root); }
  s.add(c.root); return c;
});
// act=hug (and sit=1): every character in that pose, e.g. lying on a bed.
const act = q.get('act'), sit = !!q.get('sit');
if (q.get('hp')) globalThis.__hugPose = JSON.parse(q.get('hp')); // (tuning the hug: core/model-pack.js HUG_POSE)
if (q.get('ha')) globalThis.__hugAt = JSON.parse(q.get('ha'));
if (act) for (const c of chars) c.activity?.(act);
let t = 0; const clock = new THREE.Clock();
function loop() { const dt = Math.min(clock.getDelta(), 0.05); t += dt; for (const c of chars) { c.animate?.(dt, 0, sit); c.pet?.update(dt, { x: c.root.position.x, z: c.root.position.z, y: 0, ry: c.root.rotation.y }, 'sleigh', false); } r.render(s, cam); requestAnimationFrame(loop); }
loop();
window.__ready = () => true;
