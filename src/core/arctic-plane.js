// The MODU AIR plane standing in Rovaniemi, seen from a few steps away. Gimpo's
// (game/gimpo-site.js) is made for the far apron: open at the tail, one dark
// strip for windows, so here it looked full of holes (Yozi 12-24). This one is
// closed all round: nose to tail in one skin, its own windows, doors, engines.
// Same size and stance (22.3 m, 17.9 m across, axis 1.9 m up), nose to -x.
import * as THREE from 'three';

const WHITE = '#f7f8fa', BLUE = '#1f7fe0', DARK = '#273038', GREY = '#c3cad3', LIT = '#ffe2a0';
const AXIS = 1.9, R = 1.0, HALF = 11.15;
// Along the plane (x from the nose): radius, and how far its middle lifts.
const SKIN = [[-11.15, 0.02, -0.18], [-11.05, 0.2, -0.17], [-10.75, 0.42, -0.14], [-10.2, 0.66, -0.09], [-9.4, 0.87, -0.03], [-8.4, 0.98, 0], [-7.6, R, 0], [6.9, R, 0], [8.2, 0.88, 0.12], [9.4, 0.64, 0.33], [10.4, 0.38, 0.52], [11.0, 0.2, 0.62], [11.15, 0.02, 0.63]];
const at = (x) => { let i = 1; while (i < SKIN.length - 1 && SKIN[i][0] < x) i++; const [a, b] = [SKIN[i - 1], SKIN[i]], k = (x - a[0]) / (b[0] - a[0]); return { r: a[1] + (b[1] - a[1]) * k, y: a[2] + (b[2] - a[2]) * k }; };
// A sleeve of the skin between two angles (0 = up, going to +z), a little out from it.
function skin(from, to, a0, a1, out = 0, n = 20) {
  const xs = [from, ...SKIN.map((q) => q[0]).filter((x) => x > from && x < to), to], pos = [], idx = [];
  for (const x of xs) { const { r, y } = at(x); for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n; pos.push(x, y + Math.cos(a) * (r + out), Math.sin(a) * (r + out)); } }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < n; j++) { const p = i * (n + 1) + j, q = p + n + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
// A flat plate from its outline (x, z), `h` thick; or standing (x, y) for the fin.
const plate = (pts, h) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map((p) => new THREE.Vector2(...p))), { depth: h, bevelEnabled: false }); g.translate(0, 0, -h / 2); return g; };

// b: the village's Batch; o: where it stands; door: the x (from its middle) of the open door on the village's side (-z).
export function buildPlane(b, o, door, title) {
  const put = (g, c, x = 0, y = 0, z = 0, k) => b.add(g, c, o.x + x, AXIS + y, o.z + z, k);
  put(skin(-HALF, HALF, 0, Math.PI * 2, 0, 28), WHITE);
  put(skin(-8.6, 9.6, Math.PI * 0.72, Math.PI * 1.28, 0.012, 12), BLUE); // the belly's colour
  for (const s of [-1, 1]) {
    put(s > 0 ? skin(-9.6, 9.9, Math.PI * 0.55, Math.PI * 0.6, 0.014, 2) : skin(-9.6, 9.9, Math.PI * 1.4, Math.PI * 1.45, 0.014, 2), BLUE); // a line below the windows
    // Windows one by one, some lit, in a pale frame; none across the doors.
    for (let i = 0; i < 27; i++) {
      const x = -7.3 + i * 0.52;
      if (Math.abs(x + 7.9) < 0.75 || s < 0 && Math.abs(x - door) < 0.8) continue;
      put(new THREE.CapsuleGeometry(0.105, 0.1, 3, 8).scale(1, 1, 0.25), GREY, x, 0.32, s * 0.945, { rx: s * -0.32 }); put(new THREE.CapsuleGeometry(0.075, 0.09, 3, 8).scale(1, 1, 0.3), (i * 7 + (s > 0 ? 3 : 0)) % 5 < 3 ? LIT : DARK, x, 0.322, s * 0.955, { rx: s * -0.32, basic: true });
    }
    // The front door, shut: its outline and handle.
    for (const dx of [-0.36, 0.36]) b.box(0.03, 1.1, 0.03, o.x - 8.1 + dx, AXIS + 0.1, o.z + s * 0.985, GREY);
    b.box(0.72, 0.03, 0.03, o.x - 8.1, AXIS + 0.66, o.z + s * 0.79, GREY); b.box(0.12, 0.05, 0.05, o.x - 7.92, AXIS + 0.1, o.z + s * 1.0, DARK);
    // Wing: swept, thinner outwards, a tip turned up, a lamp on it.
    put(plate([[2.3, 0.5], [-1.5, 0.5], [1.7, 8.6], [2.9, 8.6]].map(([x, z]) => [x, z * s]), 0.2).rotateX(Math.PI / 2), WHITE, 0, -0.5, 0, { rx: -s * 0.045 });
    put(plate([[0, 0], [1.2, 0], [1.5, 0.95], [0.95, 0.95]], 0.08), BLUE, 1.7, -0.13, s * 8.58, { rx: s * 0.2 });
    put(new THREE.SphereGeometry(0.09, 8, 6), s > 0 ? '#ff4a4a' : '#3ccf6e', 1.75, -0.1, s * 8.62, { basic: true });
    // Engine: a round cowl, a dark mouth with its fan and a white swirl, a cone behind.
    const ez = s * 3.1, ey = -1.02, side = { rz: Math.PI / 2 };
    put(new THREE.CylinderGeometry(0.42, 0.56, 1.9, 20), WHITE, -1.3, ey, ez, { rz: -Math.PI / 2 }); put(new THREE.TorusGeometry(0.5, 0.09, 8, 22).rotateY(Math.PI / 2), BLUE, -2.27, ey, ez);
    put(new THREE.CircleGeometry(0.48, 22).rotateY(-Math.PI / 2), '#1b2128', -2.262, ey, ez);
    for (let i = 0; i < 12; i++) put(new THREE.BoxGeometry(0.02, 0.38, 0.045).translate(0, 0.25, 0), '#7d8894', -2.28, ey, ez, { rx: i * Math.PI / 6 });
    put(new THREE.ConeGeometry(0.13, 0.22, 12), WHITE, -2.36, ey, ez, side); put(new THREE.ConeGeometry(0.3, 0.7, 14), GREY, 0.0, ey, ez, { rz: -Math.PI / 2 }); put(new THREE.CircleGeometry(0.42, 18).rotateY(Math.PI / 2), DARK, -0.345, ey, ez);
    b.box(1.3, 0.5, 0.14, o.x - 0.7, AXIS - 0.62, o.z + ez, WHITE);
    // Tailplane, wheels under the wing.
    put(plate([[8.4, 0.2], [10.2, 0.2], [10.9, 3.5], [10.0, 3.5]].map(([x, z]) => [x, z * s]), 0.12).rotateX(Math.PI / 2), WHITE, 0, 0.5, 0, { rx: -s * 0.03 });
    b.box(0.1, 1.2, 0.1, o.x + 0.6, 0.8, o.z + s * 1.2, GREY); for (const dx of [-0.32, 0.32]) put(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 16).rotateX(Math.PI / 2), DARK, 0.6 + dx, 0.3 - AXIS, s * 1.2);
    // The cockpit's panes, wrapped round the nose.
    for (const [a, c] of [[0.09, 0.4], [0.45, 0.78]]) put(s > 0 ? skin(-10.45, -9.75, Math.PI * a * 0.62 + 0.12, Math.PI * c * 0.62 + 0.12, 0.015, 4) : skin(-10.45, -9.75, Math.PI * 2 - Math.PI * c * 0.62 - 0.12, Math.PI * 2 - Math.PI * a * 0.62 - 0.12, 0.015, 4), DARK);
  }
  b.box(0.09, 1.0, 0.09, o.x - 7.9, 0.75, o.z, GREY); for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 16).rotateX(Math.PI / 2), DARK, -7.9, 0.24 - AXIS, s * 0.14);
  // The fin, blue, with a snowflake's white dot, and the tail's end light.
  put(plate([[7.2, 0.7], [10.7, 0.75], [11.4, 3.95], [10.2, 3.95]], 0.18), BLUE);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put(new THREE.BoxGeometry(0.09, 0.95, 0.02), WHITE, 10.15, 2.55, s * 0.1, { rz: i * Math.PI / 3 });
  // The open door: the lit cabin in its frame.
  b.box(1.02, 1.62, 0.1, o.x + door, AXIS + 0.12, o.z - 0.96, GREY); b.box(0.84, 1.46, 0.1, o.x + door, AXIS + 0.12, o.z - 0.985, LIT, { basic: true });
  title?.(o.x - 3.6, AXIS + 0.74, 0.86);
}
