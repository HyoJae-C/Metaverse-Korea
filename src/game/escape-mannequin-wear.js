// The five outfits (simple shapes, in a character's own units: feet 0, head about 0.86) and the shadows of who they were.
import * as THREE from 'three';
const M = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const vest = (c) => { const o = mesh(new THREE.CylinderGeometry(0.17, 0.26, 0.36, 20, 1, true), M(c), 0, 0.44, 0); o.scale.z = 0.9; return o; };
export const ICON = { guard: '🧢', porter: '🪜', sew: '✂️', chef: '👨‍🍳', sport: '🧥' };
export function outfit(kind) {
  const head = new THREE.Group(), body = new THREE.Group();
  if (kind === 'guard') { head.add(mesh(cyl(0.37, 0.32, 0.12), M(0x22335c), 0, 0.3), mesh(cyl(0.33, 0.33, 0.06), M(0x11141c), 0, 0.23), mesh(box(0.4, 0.02, 0.18), M(0x11141c), 0, 0.2, 0.36), mesh(new THREE.SphereGeometry(0.045, 10, 8), M(0xe0b84a), 0, 0.3, 0.35)); body.add(vest(0x22335c), mesh(box(0.05, 0.2, 0.02), M(0x0c0d12), 0, 0.46, 0.215), mesh(new THREE.SphereGeometry(0.03, 8, 6), M(0xe0b84a), 0.1, 0.52, 0.19)); }
  if (kind === 'porter') { head.add(mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.08, 20, 1, true), M(0xf1ead9), 0, 0.16)); body.add(vest(0x8a6a42)); const w = M(0x7a5230); for (const s of [-1, 1]) { const o = mesh(cyl(0.025, 0.025, 1.15, 8), w, 0.15 * s, 0.62, -0.3); o.rotation.z = 0.2 * s; body.add(o); const a = mesh(cyl(0.02, 0.02, 0.36, 8), w, 0.14 * s, 0.48, -0.45); a.rotation.x = 1.2; body.add(a); } body.add(mesh(cyl(0.02, 0.02, 0.34, 8).rotateZ(Math.PI / 2), w, 0, 0.75, -0.3), mesh(box(0.52, 0.42, 0.3), M(0xb89a63), 0, 0.72, -0.48)); }
  if (kind === 'sew') { body.add(mesh(new THREE.PlaneGeometry(0.34, 0.42), M(0xe9ddc7), 0, 0.38, 0.235)); const t = mesh(new THREE.TorusGeometry(0.17, 0.02, 6, 20), M(0xf2c62f), 0, 0.58, 0.03); t.rotation.x = 1.3; body.add(t); const st = M(0xc9ced3); for (const s of [-1, 1]) { const o = mesh(box(0.03, 0.24, 0.015), st, 0.02 * s + 0.08, 0.36, 0.26); o.rotation.z = 0.22 * s; body.add(o); body.add(mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 12), M(0xb5372e), 0.08 + 0.06 * s, 0.5, 0.26)); } head.add(mesh(cyl(0.06, 0.06, 0.04, 14), M(0xb5372e), 0.2, 0.26, 0.12)); }
  if (kind === 'chef') { head.add(mesh(cyl(0.36, 0.3, 0.3), M(0xf6f4ee), 0, 0.42), mesh(cyl(0.31, 0.31, 0.12), M(0xe4e1d8), 0, 0.24)); body.add(vest(0xf6f4ee)); for (let i = 0; i < 6; i++) body.add(mesh(new THREE.SphereGeometry(0.018, 8, 6), M(0x333333), i % 2 ? 0.05 : -0.05, 0.36 + 0.08 * Math.floor(i / 2), 0.235)); }
  if (kind === 'sport') { head.add(mesh(new THREE.SphereGeometry(0.35, 20, 10, 0, 7, 0, 1.4), M(0xc33428), 0, 0.1), mesh(box(0.3, 0.02, 0.2), M(0xc33428), 0, 0.17, 0.4)); body.add(vest(0xc33428)); for (const s of [-1, 1]) body.add(mesh(box(0.035, 0.34, 0.02), M(0xf6f4ee), 0.12 * s, 0.44, 0.2)); }
  return { kind, head, body };
}
// All of it on a hanger, or gone from one.
export function hung(kind) { const o = outfit(kind), g = new THREE.Group(); o.head.position.y = 0.86; g.add(o.head, o.body); return g; }

// The person, as a shadow. c: a 2D context, x/y the feet, k the height in pixels.
export function shade(c, kind, x, y, k) {
  const e = (cx, cy, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x + cx * k, y - cy * k, rx * k, ry * k, a, 0, 7); c.fill(); }, r = (cx, cy, w, h, a = 0) => { c.save(); c.translate(x + cx * k, y - cy * k); c.rotate(a); c.fillRect(-w * k / 2, -h * k / 2, w * k, h * k); c.restore(); };
  r(-0.07, 0.14, 0.09, 0.3); r(0.07, 0.14, 0.09, 0.3); r(0, 0.42, 0.28, 0.34); e(0, 0.58, 0.16, 0.07); e(0, 0.76, 0.125, 0.14);
  if (kind === 'guard') { r(-0.17, 0.43, 0.07, 0.34, 0.12); r(0.2, 0.42, 0.07, 0.34, -0.3); r(0, 0.87, 0.34, 0.09); r(0.04, 0.82, 0.36, 0.03); r(0.27, 0.25, 0.035, 0.32, -0.15); }
  if (kind === 'porter') { r(-0.17, 0.46, 0.07, 0.3, 0.5); r(0.17, 0.46, 0.07, 0.3, -0.5); r(-0.17, 0.58, 0.035, 0.95, 0.16); r(0.17, 0.58, 0.035, 0.95, -0.16); r(0, 1.02, 0.5, 0.16); r(0, 1.14, 0.38, 0.12); }
  if (kind === 'sew') { r(-0.17, 0.44, 0.07, 0.32, 0.35); r(0.24, 0.52, 0.07, 0.3, -1); e(0, 0.93, 0.075, 0.07); r(0, 0.28, 0.4, 0.24); r(0.4, 0.66, 0.025, 0.26, -0.5); r(0.42, 0.68, 0.025, 0.26, 0.1); e(0.34, 0.54, 0.035, 0.035); e(0.42, 0.53, 0.035, 0.035); }
}
