import * as THREE from 'three';
import { createCharacter } from '../../src/core/character.js';
import { buildInterior } from '../../src/core/interior.js';
import { WINTER_FURNITURE } from '../../src/core/furniture-winter.js';
import { skyAt } from '../../src/core/sky-deck.js';
const real = Date.now.bind(Date);
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
R.outputColorSpace = THREE.SRGBColorSpace; document.body.append(R.domElement);
const mats = {}, mat = (c) => (typeof c === 'string' ? (mats[c] ||= new THREE.MeshLambertMaterial({ color: c })) : c), gl = {};
window.shot = async ({ id, cam, at, fov = 38, w = 960, h = 720, off = 0, people = [], dim = 0, warm, ry = 0, x = 0, z = -1.6, accent = '#eadcc6', awning = '#b9c9b0' }) => {
  let t = real(); const want = off > 0.8 ? 'night' : 'day'; while (skyAt(t).phase !== want || skyAt(t + 9e5).phase !== want) t += 3e5; Date.now = () => t;
  const r = buildInterior({ id: 'home', category: 'home', size: 'medium', roomDims: { w: 9, d: 8, h: 3.4 }, name: { en: 'Home' }, colors: { accent, awning, sign: '#446' }, products: [] });
  r.animate?.(5);
  const s = r.scene;
  if (dim) s.traverse((o) => { if (o.isHemisphereLight || o.isAmbientLight || (o.isPointLight)) o.intensity *= dim; });
  const def = WINTER_FURNITURE.find((f) => f[0] === id), g = new THREE.Group();
  const part = (geo, m, px = 0, py = 0, pz = 0) => { const o = new THREE.Mesh(geo, mat(m)); o.position.set(px, py, pz); g.add(o); return o; };
  def[5](g, part, (a, b, c, px, py, pz, m) => part(new THREE.BoxGeometry(a, b, c), m, px, py, pz), (c) => (gl[c] ||= new THREE.MeshBasicMaterial({ color: c })));
  g.position.set(x, 0, z); g.rotation.y = ry; s.add(g);
  if (warm) { const l = new THREE.PointLight(0xff9a4a, warm[3], warm[4] || 5); l.position.set(...warm.slice(0, 3)); g.add(l); }
  const cs = people.map((p) => { const c = createCharacter({ skin: 'fair', ...p.look }); if (p.act) c.activity?.(p.act); const v = new THREE.Vector3(p.x, p.y || 0, p.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry); c.root.position.set(x + v.x, v.y, z + v.z); c.root.rotation.y = ry + (p.ry || 0); s.add(c.root); return [c, p]; });
  const C = new THREE.PerspectiveCamera(fov, w / h, 0.05, 60); C.position.set(...cam); C.lookAt(...at);
  R.setSize(w, h);
  for (let i = 0; i < 40; i++) { for (const [c, p] of cs) c.animate(0.05, 0, !!p.sit); await new Promise((q) => setTimeout(q, 50)); }
  R.render(s, C); window.last = { r, cs };
  return [r.room, new THREE.Box3().setFromObject(g)];
};
window.ready = true;
