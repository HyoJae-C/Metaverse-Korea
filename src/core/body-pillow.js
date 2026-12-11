// Long body pillows (옆구리 베개, Kkuljam Pajamas, Yozi 2026-12-10): a long
// bolster (1 m) in cream or light grey, one shape (Yozi picked the plain one over
// a banana). Set down on a bed (core/furniture.js topUnder: a body pillow
// may stand on a bed) or on the floor; lie down on that bed and you hug it
// on your side (activity 'hug', core/model-pack.js; game/body-pillow.js).
import * as THREE from 'three';

export const PILLOW_LEN = 1.0; // (most of a 1.2 m person, as a real one is to an adult)
export const PILLOW_R = 0.11;
// id -> [cover, seam]; the activity a hug of it shows others (players.js).
export const BODY_PILLOWS = {
  'f-bodypillow-cream': { cover: '#f4efe6', seam: '#d9cfbf', hug: 'hug' },
  'f-bodypillow-grey': { cover: '#c9ccd1', seam: '#a6aab2', hug: 'hugg' },
};
export const HUGS = Object.fromEntries(Object.entries(BODY_PILLOWS).map(([id, p]) => [p.hug, { id, ...p }]));
export const isBodyPillow = (id) => Object.hasOwn(BODY_PILLOWS, id);
// How high a body pillow lies on each bed: its mattress or duvet top.
export const BED_TOPS = { bed: 0.525, 'f-fabric-bed': 0.585, 'f-flower-bed': 0.59, 'f-cloud-bed': 0.55, 'f-bear-bed': 0.57 };

const mats = {};
const mat = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
// The pillow lying along x, its underside at y = 0, a touch squashed where it rests.
export function pillowMesh(id) {
  const p = BODY_PILLOWS[id] || BODY_PILLOWS['f-bodypillow-cream'];
  const g = new THREE.Group();
  const body = new THREE.Group();
  body.scale.set(1, 0.85, 1);
  body.position.y = PILLOW_R * 0.85;
  g.add(body);
  const mid = PILLOW_LEN - PILLOW_R * 2;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(PILLOW_R, PILLOW_R, mid, 18).rotateZ(Math.PI / 2), mat(p.cover));
  body.add(tube);
  for (const s of [-1, 1]) {
    const end = new THREE.Mesh(new THREE.SphereGeometry(PILLOW_R, 18, 10), mat(p.cover));
    end.position.x = (s * mid) / 2;
    end.scale.x = 0.9;
    body.add(end);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(PILLOW_R * 1.005, 0.006, 4, 24).rotateY(Math.PI / 2), mat(p.seam));
    seam.position.x = s * (mid / 2 - 0.08);
    body.add(seam);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Shop furniture rows (core/furniture-shop.js): [id, emoji, footprint, seat, name, build].
export const PILLOW_FURNITURE = [
  ['f-bodypillow-cream', '🛌', [PILLOW_LEN, 0.3], false, { en: 'Cream body pillow', ko: '크림 롱 베개', ja: 'クリームの抱き枕', zh: '奶油色长抱枕' }, (g) => { g.add(pillowMesh('f-bodypillow-cream')); }],
  ['f-bodypillow-grey', '🛌', [PILLOW_LEN, 0.3], false, { en: 'Grey body pillow', ko: '연회색 롱 베개', ja: 'ライトグレーの抱き枕', zh: '浅灰色长抱枕' }, (g) => { g.add(pillowMesh('f-bodypillow-grey')); }],
];
