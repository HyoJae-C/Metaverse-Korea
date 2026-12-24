// The convenience store's eight goods as low-poly models (ui/merge3d-ui.js).
// Each fits a ball of radius 1 standing on y = -1 (the round's goods are
// circles: core/merge.js), in strong colours (Yozi: "채도가 강해야 재밌다").
import * as THREE from 'three';

const mat = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, flatShading: true, ...more });
const put = (grp, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const mesh = new THREE.Mesh(geo, m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  grp.add(mesh);
  return mesh;
};
const cyl = (top, bottom, h, seg = 12) => new THREE.CylinderGeometry(top, bottom, h, seg);
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

const MAKERS = [
  // 0 candy: a ball in a twisted wrapper
  (g) => {
    const pink = mat('#ff3d6e'), light = mat('#ffd1dc');
    put(g, new THREE.IcosahedronGeometry(0.62, 1), pink, 0, -0.38);
    put(g, new THREE.TorusGeometry(0.62, 0.07, 6, 14), light, 0, -0.38, 0, 0, Math.PI / 2);
    put(g, new THREE.ConeGeometry(0.34, 0.42, 7), light, -0.8, -0.38, 0, 0, 0, -Math.PI / 2);
    put(g, new THREE.ConeGeometry(0.34, 0.42, 7), light, 0.8, -0.38, 0, 0, 0, Math.PI / 2);
  },
  // 1 chocolate: a bar half out of its wrapper
  (g) => {
    const brown = mat('#7a3b12'), wrap = mat('#ff8a1f'), foil = mat('#ffe066', { metalness: 0.4 });
    put(g, box(1.1, 0.26, 0.8), wrap, -0.12, -0.72, 0);
    put(g, box(0.16, 0.28, 0.82), foil, 0.46, -0.72, 0);
    for (const x of [0.66, 0.9]) for (const z of [-0.2, 0.2]) put(g, box(0.2, 0.3, 0.34), brown, x - 0.12, -0.7, z);
    g.rotation.y = 0.5;
    g.scale.setScalar(1.15);
  },
  // 2 triangle kimbap
  (g) => {
    const rice = mat('#ffffff'), nori = mat('#16261c');
    put(g, new THREE.CylinderGeometry(0.82, 0.82, 0.5, 3, 1, false, Math.PI), rice, 0, -0.55, 0, Math.PI / 2);
    put(g, box(0.62, 0.5, 0.56), nori, 0, -0.72, 0);
  },
  // 3 can of drink
  (g) => {
    const body = mat('#19d24a'), steel = mat('#dfe6ea', { metalness: 0.7, roughness: 0.25 }), band = mat('#ffd21f');
    put(g, cyl(0.52, 0.52, 1.3, 14), body, 0, -0.3);
    put(g, cyl(0.53, 0.53, 0.34, 14), band, 0, -0.3);
    put(g, cyl(0.44, 0.52, 0.1, 14), steel, 0, 0.4);
    put(g, cyl(0.52, 0.46, 0.08, 14), steel, 0, -0.98);
  },
  // 4 jar of banana milk
  (g) => {
    const milk = mat('#ffe14a'), lid = mat('#18b84f');
    put(g, cyl(0.62, 0.42, 0.6, 12), milk, 0, -0.68);
    put(g, cyl(0.42, 0.62, 0.6, 12), milk, 0, -0.08);
    put(g, cyl(0.45, 0.45, 0.1, 12), lid, 0, 0.27);
  },
  // 5 cup ramen
  (g) => {
    const cup = mat('#ff2f2f'), white = mat('#ffffff'), lid = mat('#ffd21f');
    put(g, cyl(0.74, 0.5, 1.2, 14), cup, 0, -0.4);
    put(g, cyl(0.7, 0.62, 0.3, 14), white, 0, -0.3);
    put(g, cyl(0.8, 0.8, 0.07, 14), lid, 0, 0.23);
    put(g, box(0.3, 0.05, 0.3), lid, 0.72, 0.3, 0, 0, 0, 0.5);
  },
  // 6 lunch box
  (g) => {
    const tray = mat('#2a2f8f'), rice = mat('#ffffff'), egg = mat('#ffd21f'), meat = mat('#c2461d'), green = mat('#27c24c'), red = mat('#ff3d6e');
    put(g, box(1.36, 0.36, 1.0), tray, 0, -0.82);
    put(g, box(0.56, 0.2, 0.84), rice, -0.34, -0.6);
    put(g, box(0.5, 0.22, 0.36), meat, 0.32, -0.6, -0.24);
    put(g, cyl(0.19, 0.19, 0.2, 8), egg, 0.2, -0.6, 0.24);
    put(g, box(0.2, 0.22, 0.3), green, 0.5, -0.6, 0.24);
    put(g, new THREE.IcosahedronGeometry(0.1, 0), red, -0.34, -0.47, 0);
    g.rotation.x = 0.35;
  },
  // 7 whole cake
  (g) => {
    const cream = mat('#fff4f8'), pink = mat('#ff4cc8'), berry = mat('#ff1f3d'), flame = mat('#ffd21f', { emissive: '#ff9a00', emissiveIntensity: 0.8 });
    put(g, cyl(0.88, 0.88, 0.14, 16), mat('#ffd21f'), 0, -0.93);
    put(g, cyl(0.78, 0.78, 0.74, 16), cream, 0, -0.5);
    put(g, cyl(0.8, 0.8, 0.16, 16), pink, 0, -0.56);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(g, new THREE.IcosahedronGeometry(0.13, 0), berry, Math.cos(a) * 0.56, -0.05, Math.sin(a) * 0.56); }
    put(g, cyl(0.04, 0.04, 0.4, 6), pink, 0, 0.06);
    put(g, new THREE.ConeGeometry(0.07, 0.16, 6), flame, 0, 0.34);
  },
];

// One model of each kind; clone() them (clones share shapes and materials).
export function makeGoods() {
  return MAKERS.map((make) => {
    const inner = new THREE.Group();
    make(inner);
    const g = new THREE.Group();
    g.add(inner);
    return g;
  });
}
export function disposeGoods(models) {
  const seen = new Set();
  for (const m of models) m.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); if (!seen.has(o.material)) { seen.add(o.material); o.material.dispose(); } });
}
