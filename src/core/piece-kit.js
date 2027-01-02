// What the furniture drawn in code shares (core/furniture-winter.js,
// core/furniture-fun.js, core/ramen-corner.js): rounded cushions, pipes, little
// pictures, and baking a piece into a few meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A softly rounded cushion, lying flat: w (x), h (y), d (z).
export function pad(w, h, d, r = 0.06) {
  const b = Math.min(0.03, h / 3), x = w / 2 - b, z = d / 2 - b, s = new THREE.Shape();
  s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r);
  s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r);
  s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
  return new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, -(h - 2 * b) / 2).rotateX(Math.PI / 2);
}
// A pipe or rope through points.
export const pipe = (pts, r, seg = 24, sides = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, sides);
// A straight bar from a to b.
export function bar(part, a, b, r, col) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = A.clone().add(B).multiplyScalar(0.5);
  const o = part(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), col, m.x, m.y, m.z);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return o;
}
// A little canvas picture, drawn once.
const pics = {};
export function pic(id, w, h, draw) {
  if (!pics[id]) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    pics[id] = new THREE.CanvasTexture(c); pics[id].colorSpace = THREE.SRGBColorSpace; pics[id].anisotropy = 4;
  }
  return pics[id];
}

const LAMBERT = new THREE.MeshLambertMaterial({ vertexColors: true });
const LAMBERT2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
// Bake a group's meshes into one per kind of material; its named groups (what swings, what flickers) stay apart, baked the same way.
export function pack(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), kinds = new Map(), out = [], keep = [];
  const visit = (o) => {
    if (o !== root && o.name) { keep.push(o); return; }
    if (o.isMesh) {
      const m = o.material, geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      if (m.map && !m.transparent) kinds.set(m, [...(kinds.get(m) || []), geo]); // (parts cut from one picture: one mesh)
      else if (m.map || m.transparent) out.push(Object.assign(new THREE.Mesh(geo, m), { renderOrder: o.renderOrder }));
      else {
        for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
        const n = geo.attributes.position.count, c = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) m.color.toArray(c, i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
        if (!geo.index) geo.setIndex([...Array(n).keys()]);
        const kind = m.isMeshBasicMaterial ? GLOW : m.side === THREE.DoubleSide ? LAMBERT2 : LAMBERT;
        kinds.set(kind, [...(kinds.get(kind) || []), geo]);
      }
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
  for (const k of keep) pack(k);
  root.clear();
  for (const [m, list] of kinds) root.add(new THREE.Mesh(mergeGeometries(list), m));
  if (out.length) root.add(...out);
  if (keep.length) root.add(...keep);
}

const lambert = (m) => (typeof m === 'string' ? new THREE.MeshLambertMaterial({ color: m }) : m);
const glows = {};
export const glowMat = (c) => (glows[c] ||= new THREE.MeshBasicMaterial({ color: c }));
// A group with the three ways to add a part: make(g, part, box, glow).
export function assemble(make, glow = glowMat) {
  const p = new THREE.Group();
  const put = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, lambert(m)); o.position.set(x, y, z); p.add(o); return o; };
  make(p, put, (w, h, d, x, y, z, m) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z), glow);
  return p;
}
// Builds for core/furniture.js addBuilds: each piece drawn and baked once,
// every one placed is a copy sharing that geometry. after(g, id): what moves.
export function packed(pieces, after = null) {
  const made = new Map();
  return Object.fromEntries(Object.entries(pieces).map(([id, make]) => [id, (g, part, box, glow) => {
    if (globalThis.__noPack) { make(g, part, box, glow); return; } // (tests/furniture-zfight.test.mjs reads the parts)
    if (!made.has(id)) { const p = assemble(make, glow); pack(p); made.set(id, p); }
    g.add(...made.get(id).clone(true).children);
    const sw = g.getObjectByName('swing');
    if (sw) g.userData.swing = sw;
    after?.(g, id);
  }]));
}
