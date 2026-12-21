// Hairstyles from the hair salon and lip colours from Petal Lip, built on top
// of a pack model's head. Made in the head mesh's own units (the head is about
// ±1 across, the eyes at height `ey`, the face toward +z) and sharing the
// model's material: every vertex samples one cell of the colour atlas, so the
// hair takes the model's own hair colour or the salon's dye for free.
import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';


// Which faces of the model's own head are hair on the scalp (hidden when you
// pick a style), and which stay: eyebrows, moustaches and beards are on the
// front of the face, below the forehead.
export function isScalpHair(cx, cy, cz, ey) {
  if (cz > 0.5 && cy < ey + 0.3 && Math.abs(cx) < 0.7) return false; // brows, beard
  return true;
}

// Point every vertex at one atlas cell, shading top to bottom like the
// atlas's own gradient (light at the top of a cell, darker lower down).
// range: [bottom, top] heights to shade over instead of the piece's own
// (pieces that meet, like a cap and a curtain, then match where they join).
export function paintCell(geo, [cx, cy], atlas, light = 0.15, dark = 0.8, range = null) {
  const pos = geo.attributes.position;
  geo.computeBoundingBox();
  const [y0, y1] = range || [geo.boundingBox.min.y, geo.boundingBox.max.y];
  const h = Math.max(1e-6, y1 - y0);
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - y0) / h)); // 0 bottom .. 1 top
    uv[i * 2] = (cx + 0.5) / atlas.cols;
    uv[i * 2 + 1] = (cy + light + (1 - t) * (dark - light)) / atlas.rows;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// Two indexed geometries (position, normal, uv) as one.
function joinGeos(a, b) {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const x = a.attributes[k], y = b.attributes[k];
    const arr = new Float32Array(x.array.length + y.array.length);
    arr.set(x.array); arr.set(y.array, x.array.length);
    out.setAttribute(k, new THREE.BufferAttribute(arr, x.itemSize));
  }
  const n = a.attributes.position.count;
  out.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + n)]);
  return out;
}
// One plain colour for the few hair ornaments that are not hair (ribbons,
// pins, a headband), made from the head's material so it lights the same.
const solids = new Map();
function solid(material, hex) {
  const k = (material?.uuid || '') + hex;
  if (!solids.has(k)) {
    const m = material ? material.clone() : new THREE.MeshLambertMaterial();
    m.map = null; m.color = new THREE.Color(hex); m.needsUpdate = true;
    solids.set(k, m);
  }
  return solids.get(k);
}
const sphere = (r, ws = 22, hs = 16, t0 = 0, tl = Math.PI) => new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, t0, tl);

// The hair for one style, as a group in head units. ey: eye height.
export function buildHair(style, material, atlas, ey) {
  const g = new THREE.Group();
  g.name = 'hairStyle';
  let hairCell = atlas.hair; // (a shaved head is painted with the skin's cell)
  let shade = [0.15, 0.8]; // atlas light .. dark (a darker pair reads as shaved)
  let range = null; // (see paintCell)
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(paintCell(geo, hairCell, atlas, ...shade, range), material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  // Every style starts from a cap over the skull, leaving the face clear.
  // The cap is tilted back, so it would leave the lower back of the head
  // bare (seen when the head bends forward, on a bike); a band of hair goes
  // round the back down to the nape.
  // (One mesh: the band is merged into the cap.)
  const cap = (r = 0.97, cover = 0.52, tilt = -0.42, y = 0.04, withBand = true) => {
    const top = sphere(r, 24, 14, 0, Math.PI * cover).scale(1.02, 1, 1).rotateX(tilt).translate(0, y, -0.04);
    if (!withBand) return add(top, 0, 0, 0); // (a curtain covers the back)
    const band = new THREE.SphereGeometry(r, 20, 8, Math.PI * 1.02, Math.PI * 0.96, Math.PI * 0.3, Math.PI * 0.45).scale(1.05, 1, 1.06).translate(0, y, -0.06);
    return add(joinGeos(top, band), 0, 0, 0);
  };
  // A piece standing on the head at (x, y, z), its own +y pointing along dir
  // (spikes, strands, locks).
  const Y = new THREE.Vector3(0, 1, 0);
  const point = (geo, x, y, z, dir, sx = 1, sy = 1, sz = 1) => {
    const m = add(geo, x, y, z, sx, sy, sz);
    m.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...dir).normalize());
    return m;
  };
  // A rope hanging down from (x, y, z): n beads, each a little lower and
  // further out (dx, dz per bead). Braids, dreads and waves.
  const rope = (x, y, z, n, r, step, dx = 0, dz = 0, wave = 0) => {
    for (let i = 0; i < n; i++) add(sphere(r * (1 - i * 0.04), 10, 8), x + dx * i + (i % 2 ? wave : -wave), y - step * i, z + dz * i, 1, 1.25, 1);
  };
  // A piece of shell over the head between two angles round it (phi: 0 at
  // the side, PI/2 at the face) and two angles down from the top (theta),
  // like the bangs: fringes, curtains and side locks follow the head's
  // shape this way. rz tilts it about the face axis.
  const shell = (p0, p1, t0, t1, r = 1.0, rz = 0, sx = 1.03) => add(new THREE.SphereGeometry(r, Math.max(3, Math.round((p1 - p0) * 8)), 6, p0, p1 - p0, t0, t1 - t0), 0, 0.02, -0.02, sx, 1, 1, 0, 0, rz);
  // A fringe of n locks across the forehead, centred at phi c, w wide: each
  // lock reaches down to theta end(i) and leans by rz(i).
  const fringe = (c, w, n, end, r = 1.03, rz = () => 0, t0 = Math.PI * 0.16, gap = 0.04) => {
    const lw = w / n;
    for (let i = 0; i < n; i++) shell(c - w / 2 + i * lw + gap / 2, c - w / 2 + (i + 1) * lw - gap / 2, t0, end(i), r + (i % 2) * 0.012, rz(i));
  };
  // A smooth strand through the given points (curtains, waves, curls).
  const tube = (pts, r, seg = 24) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 8, false), 0, 0, 0);
  // A wavy lock hanging from (x, y, z) down to y1: it swings `amp` side to
  // side (along the head's outline) in `n` half waves.
  const waveLock = (x, y, z, y1, amp, n, r) => {
    const pts = [];
    const nx = x / Math.hypot(x, z || 1e-6), nz = z / Math.hypot(x, z || 1e-6);
    for (let i = 0; i <= n * 4; i++) {
      const t = i / (n * 4), w = Math.sin(t * n * Math.PI) * amp;
      pts.push([x - nz * w + nx * t * 0.15, y + (y1 - y) * t, z + nx * w + nz * t * 0.15]);
    }
    tube(pts, r, n * 10);
  };
  // A curtain of hair round the head: a thick shell turned about the head's
  // vertical axis, open at the face. outer: [radius, y] from the top down
  // (the inner side is `thick` in from it, and the bottom is rounded off);
  // phi0/len: where it starts and how far round it goes (0 is the face).
  const curtain = (outer, { thick = 0.12, phi0 = Math.PI * 0.3, len = Math.PI * 1.4, x = 0, y = 0, z = -0.06, sx = 1, sz = 1, rx = 0 } = {}) => {
    const [rb, yb] = outer[outer.length - 1];
    const prof = [...outer];
    for (let k = 1; k < 4; k++) { // the rounded bottom, outer side round to inner
      const a = (k / 4) * Math.PI;
      prof.push([rb - thick / 2 + Math.cos(a) * thick / 2, yb - Math.sin(a) * thick * 0.45]);
    }
    for (let k = outer.length - 1; k >= 0; k--) prof.push([outer[k][0] - thick, outer[k][1]]);
    prof.push([...outer[0]]);
    const pts = prof.map(([r, h]) => new THREE.Vector2(Math.max(0.01, r), h));
    let geo = new THREE.LatheGeometry(pts, Math.max(6, Math.round(len * 5)), phi0, len);
    // Close its two ends (seen at the sides of the face).
    const end = (phi, flip) => {
      const c = new THREE.ShapeGeometry(new THREE.Shape(pts));
      if (flip) {
        const ix = c.index.array;
        for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
      }
      c.rotateY(phi - Math.PI / 2);
      c.computeVertexNormals();
      return c;
    };
    geo = joinGeos(joinGeos(geo, end(phi0, false)), end(phi0 + len, true));
    return add(geo, x, y, z, sx, 1, sz, rx);
  };
  // A tail of hair (a ponytail, a pigtail): a teardrop turned round its own
  // axis, fullest a third of the way down, with a tie at the top.
  const tail = (x, y, z, len, r, rx = 0, rz = 0) => {
    const prof = [[0.001, 0.05], [r * 0.55, 0.02], [r * 0.85, -len * 0.15], [r, -len * 0.38], [r * 0.82, -len * 0.7], [r * 0.4, -len * 0.93], [0.001, -len]];
    add(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 14), x, y, z, 1, 1, 0.85, rx, 0, rz);
    const keep = shade;
    shade = [0.7, 0.95]; // the tie, darker
    add(new THREE.TorusGeometry(r * 0.5, r * 0.16, 6, 14), x, y + 0.01, z, 1, 1, 1, Math.PI / 2 + rx, 0, rz);
    shade = keep;
  };
  // A lock of hair lying on the head: a flat, tapering ribbon that runs over
  // the scalp from (a0, t0) to (a1, t1), a the angle round the head (0 at
  // the face, + toward +x) and t the angle down from the top. It lifts off
  // the head by `lift` in the middle (volume) and by `flick` at its tip
  // (ends turning out); w and h are its width and thickness at the root.
  // bend: how late it turns from a0 to a1 (>1 keeps it straight, then sweeps
  // round at the end, like a fringe parted and falling to the side).
  // drop: then hang straight down that far (long hair), swinging `wave` to
  // the side in `waves` half waves and spreading out by `spread`; tip: the
  // last share of its length that tapers to the point.
  const lock = (a0, t0, a1, t1, { w = 0.34, h = 0.12, lift = 0.1, flick = 0, bend = 1, r0 = 0.98, n = 14, drop = 0, wave = 0, waves = 2, spread = 0, tip = 1 } = {}) => {
    const P = [], N = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = a0 + (a1 - a0) * Math.pow(u, bend), t = t0 + (t1 - t0) * u;
      // (a long lock leaves the head at its widest, still a little lifted, so it falls on without a crease)
      const r = r0 + lift * (drop > 0 ? Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) * (1 - 0.6 * u) : Math.sin(Math.PI * Math.min(1, u * 1.15))) + flick * u * u * u;
      const o = new THREE.Vector3(Math.sin(a) * Math.sin(t) * 1.03, Math.cos(t), Math.cos(a) * Math.sin(t));
      P.push(o.clone().multiplyScalar(r).add(new THREE.Vector3(0, 0.02, -0.04)));
      N.push(o.normalize());
    }
    if (drop > 0) { // hanging down from where it leaves the head
      const end = P[n].clone(), out = new THREE.Vector3(Math.sin(a1), 0, Math.cos(a1)), side = new THREE.Vector3(Math.cos(a1), 0, -Math.sin(a1));
      const m = Math.max(6, Math.round(drop * 10));
      for (let i = 1; i <= m; i++) {
        const u = i / m;
        P.push(end.clone().add(new THREE.Vector3(0, -drop * u, 0)).addScaledVector(out, spread * u * u).addScaledVector(side, Math.sin(u * waves * Math.PI) * wave));
        N.push(out.clone());
      }
    }
    const L = P.length - 1;
    const pos = [], idx = [], K = 6;
    for (let i = 0; i <= L; i++) {
      const T = P[Math.min(L, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
      const B = new THREE.Vector3().crossVectors(T, N[i]).normalize();
      const u = i / L, k = Math.pow(Math.min(1, (1 - u) / tip), 0.5) * Math.min(1, 0.8 + (i / n) * 2); // tapering to a point, a little narrower at the root
      for (let j = 0; j < K; j++) {
        const q = (j / K) * Math.PI * 2;
        const v = P[i].clone().addScaledVector(B, Math.cos(q) * w * 0.5 * k + 1e-4).addScaledVector(N[i], Math.sin(q) * h * 0.5 * k);
        pos.push(v.x, v.y, v.z);
      }
    }
    for (let i = 0; i < L; i++) for (let j = 0; j < K; j++) {
      const a = i * K + j, b = i * K + ((j + 1) % K), c = a + K, d = b + K;
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return add(geo, 0, 0, 0);
  };
  switch (style) {
    case 'short': // 짧은 커트
      cap();
      break;
    case 'crop': // 투블럭: short sides, a little volume on top
      cap(0.93, 0.5, -0.38, 0.02);
      add(sphere(0.8, 18, 10, 0, Math.PI * 0.42), 0, 0.2, 0.0, 1.05, 0.9, 1.08, -0.2);
      break;
    case 'bangs': // 앞머리: a straight fringe over the forehead
      cap(0.97, 0.56, -0.25);
      add(new THREE.SphereGeometry(1.0, 20, 6, Math.PI / 2 - 0.8, 1.6, Math.PI * 0.18, Math.PI * 0.27), 0, 0.02, -0.02, 1.03, 1, 1);
      break;
    case 'bob': // 단발: chin-length all round, open at the face, the ends turned in
      range = [-0.9, 1.05];
      cap(0.99, 0.55, -0.3, 0.04, false);
      curtain([[0.86, 0.52], [1.03, 0.18], [1.08, -0.2], [1.06, -0.5], [0.96, -0.74]], { thick: 0.16 });
      break;
    case 'long': // 긴 생머리: down the back, past the shoulders
      range = [-1.9, 1.05];
      cap(0.99, 0.55, -0.3, 0.04, false);
      curtain([[0.86, 0.52], [1.03, 0.18], [1.07, -0.3], [1.04, -0.75], [0.98, -0.9]], { thick: 0.13, phi0: Math.PI * 0.32, len: Math.PI * 1.36 });
      curtain([[0.85, -0.5], [0.96, -0.8], [1.0, -1.05], [0.94, -1.4], [0.84, -1.8]], { thick: 0.3, phi0: Math.PI * 0.64, len: Math.PI * 0.72, z: 0.0, sx: 1.12 }); // down the back
      break;
    case 'pony': // 포니테일
      cap(0.97, 0.55, -0.3);
      tail(0, 0.5, -1.12, 1.35, 0.3, 0.0);
      break;
    case 'twin': // 양갈래
      cap(0.97, 0.55, -0.3);
      for (const s of [-1, 1]) {
        tail(0.98 * s, 0.1, -0.28, 1.05, 0.26, 0.12, 0.14 * s);
      }
      break;
    case 'bun': // 똥머리
      cap(0.97, 0.55, -0.3);
      add(sphere(0.42, 16, 12), 0, 0.98, -0.25, 1, 0.9, 1);
      break;
    case 'curly': { // 뽀글 파마: a cloud of curls
      cap(0.98, 0.52, -0.35);
      const curl = sphere(0.3, 10, 8);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const ring = i % 2 ? 0.55 : 0.9;
        const x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95 - 0.08;
        if (z > 0.55 && Math.abs(x) < 0.6) continue; // keep the face clear
        add(curl, x, 0.2 + ring * 0.35, z);
      }
      for (const [x, y, z] of [[0, 0.95, -0.1], [-0.45, 0.85, 0.15], [0.45, 0.85, 0.15], [-0.4, 0.85, -0.5], [0.4, 0.85, -0.5], [0, 0.8, 0.45]]) add(curl, x, y, z, 1.1, 1.1, 1.1);
      break;
    }
    case 'pomp': // 포마드: short sides, the top combed up off the forehead into one high, smooth front
      cap(0.95, 0.5, -0.5, 0.0);
      add(sphere(1, 24, 16), 0.02, 0.7, 0.12, 0.78, 0.58, 0.9, -0.45, 0, -0.05); // highest at the front, sloping down to the crown
      tube([[-0.55, 0.82, 0.55], [-0.15, 1.02, 0.66], [0.3, 1.0, 0.6], [0.62, 0.82, 0.42]], 0.035); // the comb line along its front
      break;
    case 'slick': // 슬릭백: combed straight back from a high hairline, close and sleek
      cap(0.98, 0.46, -0.72, 0.03);
      add(sphere(0.92, 22, 12, 0, Math.PI * 0.45), 0, 0.2, -0.18, 1.05, 0.9, 1.1, -0.65);
      add(sphere(1, 16, 10), 0, -0.12, -0.82, 0.62, 0.32, 0.3, -0.3); // tucked in at the nape
      break;
    case 'shaved': // 삭발: monks (NPCs only, not in HAIR_STYLES). The model's skull IS its hair, so
      // without it the head is open on top: a smooth cap in the skin's own colour closes it.
      hairCell = atlas.skin;
      shade = [0.2, 0.6]; // (the cell's lower band is the mouth's darker tone)
      cap(0.95, 0.56, -0.42, 0.03);
      break;
    case 'buzz': // 버즈컷: clipped all over, close to the head
      shade = [0.55, 0.95];
      cap(0.955, 0.48, -0.5, 0.03);
      break;
    case 'comma': // 콤마머리: a side fringe that curls in over one brow like a comma
      cap(0.98, 0.52, -0.38);
      add(sphere(0.86, 20, 10, 0, Math.PI * 0.42), 0.04, 0.24, 0.02, 1.08, 0.95, 1.12, -0.12); // soft volume on top
      fringe(Math.PI / 2 - 0.05, 1.5, 6, (i) => Math.PI * (0.45 - i * 0.012), 1.03, () => -0.16); // swept to one side
      tube([[-0.05, 0.62, 0.85], [-0.25, 0.42, 0.95], [-0.32, 0.26, 0.97], [-0.2, 0.2, 1.0], [-0.14, 0.3, 1.0]], 0.075, 20); // the comma's curl over one brow
      break;
    case 'dandy': // 댄디컷: a soft, even fringe of separate locks down to the brows
      cap(0.98, 0.52, -0.38);
      add(sphere(0.86, 20, 10, 0, Math.PI * 0.42), 0, 0.26, 0, 1.1, 0.92, 1.14, -0.1);
      fringe(Math.PI / 2, 1.9, 8, (i) => Math.PI * (i % 2 ? 0.43 : 0.45));
      break;
    case 'asperm': { // 애즈펌: a loose wave parted in the middle, both sides curling out
      cap(0.98, 0.52, -0.38);
      for (const [x, y, z] of [[-0.42, 0.78, 0.2], [0.42, 0.78, 0.2], [0, 0.92, -0.15], [-0.55, 0.62, -0.4], [0.55, 0.62, -0.4]]) add(sphere(0.38, 14, 10), x, y, z, 1, 0.7, 1);
      for (const s2 of [-1, 1]) {
        fringe(Math.PI / 2 + 0.45 * s2, 0.8, 3, (i) => Math.PI * (0.47 - i * 0.02), 1.03, () => 0.22 * s2); // each half sweeps out
        add(new THREE.TorusGeometry(0.12, 0.06, 8, 14, Math.PI * 1.4), 0.6 * s2, 0.28, 0.78, s2, 1, 1, 0, 0.6 * s2, -0.6); // and curls at the temple
      }
      break;
    }
    case 'side': // 가르마 (2:8): a side parting, the long side swept over
      cap(0.97, 0.52, -0.38);
      add(sphere(0.86, 20, 12, 0, Math.PI * 0.45), 0.12, 0.3, 0.02, 1.08, 0.85, 1.14, -0.15, 0, -0.12); // the swept side
      fringe(Math.PI / 2 + 0.25, 1.4, 5, (i) => Math.PI * (0.36 + i * 0.02), 1.04, () => 0.3); // swept across from the parting
      add(sphere(1, 14, 10), 0.3, 0.86, 0.5, 0.42, 0.18, 0.3, 0.5, 0, -0.3); // a little lift at the front
      break;
    case 'center': { // 5:5 가르마: parted in the middle, curtains framing the face
      cap(0.98, 0.5, -0.45);
      for (const s2 of [-1, 1]) {
        add(sphere(0.62, 16, 10, 0, Math.PI * 0.5), 0.36 * s2, 0.52, 0.2, 1, 0.75, 1.1, -0.3, 0, -0.3 * s2);
        const p = Math.PI / 2 + s2 * 0.08;
        shell(Math.min(p, p + s2 * 0.95), Math.max(p, p + s2 * 0.95), Math.PI * 0.14, Math.PI * 0.46, 1.04, 0.3 * s2); // the curtain, sloping down to the side
      }
      break;
    }
    case 'hippie': { // 히피펌: a shaggy mop of small curls down to the shoulders
      cap(0.99, 0.55, -0.32);
      const curl = sphere(0.24, 10, 8);
      for (let ring = 0; ring < 4; ring++) {
        const y = 0.75 - ring * 0.42, R = 0.95 + ring * 0.06;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + ring * 0.2;
          const x = Math.cos(a) * R, z = Math.sin(a) * R - 0.1;
          if (ring > 0 && z > (ring > 1 ? 0.05 : 0.35) && Math.abs(x) < (ring > 1 ? 0.95 : 0.75)) continue; // the face
          if (z > 0.55 && Math.abs(x) < 0.45) continue;
          add(curl, x, y, z);
        }
      }
      for (const [x, y, z] of [[0, 1.0, 0], [-0.45, 0.9, 0.2], [0.45, 0.9, 0.2], [0, 0.9, -0.5], [-0.25, 0.75, 0.62], [0.25, 0.75, 0.62]]) add(curl, x, y, z, 1.2, 1.2, 1.2);
      break;
    }
    case 'wave': { // 물결 웨이브: long hair in big S waves down the back
      range = [-1.8, 1.05];
      cap(0.99, 0.55, -0.3, 0.04, false);
      curtain([[0.86, 0.52], [1.03, 0.18], [1.06, -0.3], [1.03, -0.55]], { thick: 0.12, phi0: Math.PI * 0.32, len: Math.PI * 1.36 });
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.12 + (i / 8) * 0.76); // round the back
        waveLock(Math.cos(a) * 0.92, -0.3, -Math.sin(a) * 0.82 - 0.06, -1.75, 0.13, 3, 0.2);
      }
      for (const s2 of [-1, 1]) waveLock(0.9 * s2, -0.2, 0.3, -1.3, 0.1, 2, 0.17); // in front of the shoulders
      break;
    }
    case 'hime': // 히메컷: blunt bangs, cheek-length side locks and long straight hair
      range = [-1.9, 1.05];
      cap(0.97, 0.56, -0.25, 0.04, false);
      add(new THREE.SphereGeometry(1.0, 20, 6, Math.PI / 2 - 0.8, 1.6, Math.PI * 0.18, Math.PI * 0.27), 0, 0.02, -0.02, 1.03, 1, 1);
      curtain([[0.86, 0.52], [1.03, 0.18], [1.07, -0.3], [1.04, -0.75], [0.98, -0.9]], { thick: 0.13, phi0: Math.PI * 0.32, len: Math.PI * 1.36 });
      curtain([[0.85, -0.5], [0.96, -0.8], [1.0, -1.05], [0.94, -1.4], [0.84, -1.8]], { thick: 0.3, phi0: Math.PI * 0.64, len: Math.PI * 0.72, z: 0.0, sx: 1.12 }); // down the back
      for (const s2 of [-1, 1]) { // the side locks, cut straight at the cheek
        const p = Math.PI / 2 + s2 * 0.62;
        shell(Math.min(p, p + s2 * 0.4), Math.max(p, p + s2 * 0.4), Math.PI * 0.3, Math.PI * 0.68, 1.07);
      }
      break;
    case 'hush': { // 허쉬컷: light layers to the shoulders, ends flicked out, wispy bangs
      range = [-0.9, 1.05];
      cap(0.99, 0.55, -0.3, 0.04, false);
      curtain([[0.86, 0.52], [1.03, 0.18], [1.07, -0.25], [1.12, -0.6], [1.14, -0.72]], { thick: 0.11 });
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.32 + (i / 8) * 1.36); // round the back, not the face
        add(new THREE.ConeGeometry(0.2, 0.55, 8), Math.sin(a) * 1.08, -0.85, Math.cos(a) * 1.0 - 0.06, 1, 1, 0.6, Math.cos(a) * -0.5, 0, Math.sin(a) * 0.5 + Math.PI); // the flicked ends
      }
      fringe(Math.PI / 2, 1.3, 6, (i) => Math.PI * (i % 2 ? 0.45 : 0.48), 1.03, () => 0, Math.PI * 0.16, 0.1); // see-through bangs
      break;
    }
    case 'mohawk': { // 모히칸: shaved sides and a tall crest from the forehead to the nape
      shade = [0.55, 0.95];
      cap(0.955, 0.48, -0.45, 0.02);
      shade = [0.15, 0.8];
      add(sphere(1, 20, 14), 0, 0.55, -0.15, 0.16, 0.55, 1.0, -0.15); // one smooth crest, highest at the front
      for (let i = 0; i < 5; i++) { // a few points along its top
        const a = -0.6 + i * 0.38;
        point(new THREE.ConeGeometry(0.16, 0.45, 6), 0, 0.55 + Math.cos(a) * 0.5, -0.15 - Math.sin(a) * 0.95, [0, Math.cos(a), -Math.sin(a) * 1.4], 0.7, 1, 1);
      }
      break;
    }
    case 'spiky': { // 스파이키: short, gelled up into spikes all over
      cap(0.97, 0.52, -0.38);
      for (let i = 0; i < 13; i++) {
        const a = (i / 13) * Math.PI * 2, r = i % 2 ? 0.45 : 0.75;
        const x = Math.cos(a) * r, z = Math.sin(a) * r - 0.05;
        const y = Math.sqrt(Math.max(0.05, 1 - x * x - z * z)) * 0.95;
        point(new THREE.ConeGeometry(0.2, 0.62, 6), x, y, z, [x * 0.9, 1, z * 0.9 + 0.15]);
      }
      point(new THREE.ConeGeometry(0.19, 0.55, 6), 0, 1.0, 0, [0, 1, 0.2]);
      break;
    }
    case 'mullet': // 멀릿: short at the front and sides, long at the back
      cap(0.98, 0.53, -0.34);
      add(sphere(0.84, 20, 10, 0, Math.PI * 0.42), 0, 0.26, 0, 1.08, 0.88, 1.1, -0.1);
      add(new THREE.CylinderGeometry(0.9, 0.82, 1.0, 20, 2, true, Math.PI * 0.62, Math.PI * 0.76), 0, -0.55, -0.02, 1, 1, 0.95); // down the neck
      for (const x of [-0.4, 0, 0.4]) add(new THREE.ConeGeometry(0.2, 0.4, 6), x, -1.1, -0.75, 1, 1, 0.6, -0.2, 0, Math.PI);
      break;
    case 'wolf': { // 울프컷: choppy layers, a shaggy crown and long wispy ends at the back
      cap(0.99, 0.55, -0.32);
      for (let i = 0; i < 12; i++) {
        const a = Math.PI * (0.3 + (i / 11) * 1.4); // round the back
        const lower = i > 2 && i < 9; // longer at the back
        add(new THREE.ConeGeometry(0.22, lower ? 0.85 : 0.55, 6), Math.sin(a) * 0.98, lower ? -0.35 : -0.05, Math.cos(a) * 0.95 - 0.05, 1, 1, 0.6, Math.cos(a) * -0.35, 0, Math.sin(a) * 0.35 + Math.PI);
      }
      for (const [x, z] of [[-0.35, 0.3], [0.35, 0.3], [0, -0.2], [-0.5, -0.4], [0.5, -0.4]]) point(new THREE.ConeGeometry(0.2, 0.45, 6), x, 0.85, z, [x, 1, z]); // shaggy crown
      fringe(Math.PI / 2, 1.6, 6, (i) => Math.PI * [0.45, 0.41, 0.46, 0.42, 0.45, 0.4][i]); // choppy fringe
      break;
    }
    case 'manbun': // 맨번: combed back into a small bun at the back of the head
      cap(0.98, 0.5, -0.5, 0.03);
      add(sphere(0.9, 22, 12, 0, Math.PI * 0.45), 0, 0.2, -0.12, 1.06, 0.95, 1.08, -0.5);
      add(sphere(0.3, 14, 10), 0, 0.72, -0.82, 1, 0.85, 1);
      break;
    case 'layered': // 장발: men's long layers to the shoulders, parted in the middle
      range = [-1.1, 1.05];
      cap(0.99, 0.52, -0.42, 0.04, false);
      curtain([[0.86, 0.5], [1.03, 0.15], [1.07, -0.35], [1.08, -0.8], [1.0, -0.95]], { thick: 0.13, phi0: Math.PI * 0.32, len: Math.PI * 1.36 });
      for (const s2 of [-1, 1]) {
        add(sphere(0.62, 16, 10, 0, Math.PI * 0.5), 0.36 * s2, 0.52, 0.2, 1, 0.75, 1.1, -0.3, 0, -0.3 * s2);
        const p = Math.PI / 2 + s2 * 0.55;
        shell(Math.min(p, p + s2 * 0.6), Math.max(p, p + s2 * 0.6), Math.PI * 0.14, Math.PI * 0.58, 1.05, 0.15 * s2); // long curtains down past the cheeks
      }
      break;
    case 'afro': // 아프로: one big round cloud
      add(sphere(1.12, 26, 18), 0, 0.6, -0.4, 1.08, 0.92, 1); // set back so the face shows
      break;
    case 'braids': // 땋은 머리: two long braids down the back
      cap(0.98, 0.55, -0.3);
      for (const s2 of [-1, 1]) rope(0.55 * s2, -0.05, -0.75, 9, 0.17, 0.2, 0.03 * s2, -0.01, 0.025);
      break;
    case 'dreads': { // 드레드: thick ropes all round, tied loosely
      cap(0.99, 0.55, -0.3);
      for (let i = 0; i < 13; i++) {
        const a = Math.PI * (0.32 + (i / 12) * 1.36); // round the back
        const x = Math.sin(a) * 1.0, z = Math.cos(a) * 0.95 - 0.08;
        add(new THREE.CapsuleGeometry(0.11, 1.0, 4, 8), x, -0.35, z, 1, 1, 1, Math.cos(a) * -0.18, 0, Math.sin(a) * 0.18);
      }
      break;
    }
    case 'bowl': // 바가지 머리: one round helmet of hair, cut straight all round at the brows
      shade = [0.55, 0.95];
      cap(0.955, 0.48, -0.5, 0.03); // clipped short under the line at the back
      shade = [0.15, 0.8];
      add(sphere(1.04, 28, 14, 0, Math.PI * 0.46), 0, 0.04, -0.03, 1.0, 1.0, 1.02);
      break;
    case 'drill': { // 드릴 웨이브: blunt bangs and a tight corkscrew curl down each side
      cap(0.97, 0.56, -0.25);
      add(new THREE.SphereGeometry(1.0, 20, 6, Math.PI / 2 - 0.8, 1.6, Math.PI * 0.18, Math.PI * 0.27), 0, 0.02, -0.02, 1.03, 1, 1);
      for (const s2 of [-1, 1]) {
        add(sphere(0.26, 12, 10), 0.92 * s2, 0.1, -0.12); // gathered at the side
        for (const off of [0, Math.PI]) { // two strands twisted round each other
          const pts = [];
          for (let i = 0; i <= 48; i++) {
            const t = i / 48, a = t * Math.PI * 10 + off, R = 0.2 * (1 - 0.45 * t);
            pts.push([1.02 * s2 + Math.cos(a) * R, -0.05 - 1.35 * t, -0.1 + Math.sin(a) * R]);
          }
          tube(pts, 0.085, 96);
        }
      }
      break;
    }
    case 'fountain': { // 분수머리: tied up on top and spraying out like a fountain
      cap(0.96, 0.52, -0.38);
      add(sphere(0.17, 12, 10), 0, 0.98, 0.0); // the tie
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
        tube([[0, 0.98, 0], [c * 0.08, 1.28, sn * 0.08], [c * 0.3, 1.42, sn * 0.3], [c * 0.52, 1.28, sn * 0.52], [c * 0.64, 1.0, sn * 0.64]], 0.075, 20);
      }
      break;
    }
    case 'leaf': { // 리프컷: a full, textured top, the fringe parted near the middle and falling in two curves out to the sides, layered over the ears
      shade = [0.6, 1.0]; // under the locks: set back off the forehead and dark, so it reads as the shadow between them
      cap(0.95, 0.5, -0.95);
      shade = [0.15, 0.8];
      const PI = Math.PI;
      for (const s2 of [-1, 1]) {
        for (let k = 0; k < 4; k++) { // the fringe: from the crown forward, then sweeping out like a leaf
          lock(s2 * (0.08 + k * 0.05), 0.04 * PI, s2 * (0.22 + k * 0.24), (0.43 + k * 0.03) * PI, { w: 0.42, h: 0.14, lift: 0.16 - k * 0.02, flick: 0.04, bend: 2.2 });
        }
        for (let k = 0; k < 4; k++) { // the sides: over the temple and the top of the ear, the ends turning out
          lock(s2 * (0.5 + k * 0.32), 0.12 * PI, s2 * (1.05 + k * 0.3), (0.5 + k * 0.025) * PI, { w: 0.5, h: 0.14, lift: 0.14, flick: 0.1, bend: 1.4 });
        }
        for (let k = 0; k < 3; k++) { // the back, down to the nape
          lock(s2 * (2.0 + k * 0.4), 0.1 * PI, s2 * (2.1 + k * 0.4), 0.66 * PI, { w: 0.55, h: 0.14, lift: 0.12, flick: 0.05 });
        }
      }
      for (const [a, t] of [[0.7, 0.06], [-0.6, 0.08], [2.4, 0.1], [-2.6, 0.06], [PI, 0.12]]) lock(a, 0.03 * PI, a * 1.1, (t + 0.22) * PI, { w: 0.45, h: 0.13, lift: 0.08 }); // filling the crown
      break;
    }
    case 'pinwave': { // 실핀 롱웨이브: long soft waves from a side parting, the front swept over and pinned with bright hairpins
      range = [-1.8, 1.05];
      // (no cap underneath: the locks alone make the hair, so nothing smooth shows between them;
      // only a small flat crown where they all start)
      add(sphere(0.5, 16, 8, 0, Math.PI * 0.5), 0, 0.86, -0.08, 1.05, 0.5, 1.05, -0.12);
      const PI = Math.PI, part = -0.3; // the parting, off to one side
      for (let k = 0; k < 13; k++) { // all round the back from the parting, then hanging in waves (the face left clear)
        const a1 = 0.8 + k * ((PI * 2 - 1.6) / 12), a0 = part + 0.1 + (a1 - 0.8) * 0.9;
        lock(a0, 0.06 * PI, a1, 0.5 * PI, { w: 0.55, h: 0.15, lift: 0.1, bend: 1.2, drop: 1.15 + 0.3 * Math.abs(Math.sin(a1 / 2)), wave: 0.13, waves: 2.5, spread: 0.12, tip: 0.3 });
      }
      // The front, kept clean: a few wide, smooth locks from the parting, each ending at the temple
      // (so the forehead shows one soft diagonal edge, no row of points).
      for (let k = 0; k < 2; k++) { // the short side, down to the near temple
        lock(part - 0.03, (0.04 + k * 0.05) * PI, part - (0.62 + k * 0.3), (0.44 + k * 0.03) * PI, { w: 0.62, h: 0.1, lift: 0.04, bend: 1.3, r0: 1.04, tip: 0.18 });
      }
      for (let k = 0; k < 3; k++) { // the long side, swept across the forehead to the far temple
        lock(part + 0.03, (0.03 + k * 0.05) * PI, part + 1.0 + k * 0.25, (0.42 + k * 0.03) * PI, { w: 0.66, h: 0.11, lift: 0.05, bend: 1.4, r0: 1.04, tip: 0.18 });
      }
      // Bright hairpins lying flat on the hair: two over one temple, one over the other.
      for (const [hex, x, y, tilt] of [[0xff5fa2, 0.62, 0.5, 0.6], [0xffd23c, 0.68, 0.34, 0.6], [0xff5fa2, -0.6, 0.52, -0.8]]) {
        const n = new THREE.Vector3(x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))).normalize();
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.04), solid(material, hex));
        b.position.copy(n).multiplyScalar(1.1).add(new THREE.Vector3(0, 0.02, -0.02));
        b.lookAt(n.clone().multiplyScalar(3));
        b.rotateZ(tilt);
        g.add(b);
      }
      break;
    }
    case 'wet': { // 젖은 가르마: parted just off the middle, sleek and dark, three uneven wet strands falling over the forehead, the sides combed back neatly
      shade = [0.0, 0.12]; // clipped short underneath, round the back and over the ears (lighter: the scalp shows through)
      add(new THREE.SphereGeometry(0.94, 20, 8, Math.PI * 1.02, Math.PI * 0.96, Math.PI * 0.3, Math.PI * 0.45).scale(1.05, 1, 1.06).translate(0, 0.04, -0.06), 0, 0, 0);
      shade = [0.35, 0.95];
      add(sphere(0.9, 20, 8, 0, Math.PI * 0.3), 0, 0.06, -0.1, 1.04, 1, 1.06, -0.2); // under the locks on top, kept low and hidden (no cap edge on the forehead)
      const PI = Math.PI;
      for (const s2 of [-1, 1]) {
        for (let k = 0; k < 3; k++) { // the fringe's base, from the parting to the hairline
          lock(0.1 + s2 * (0.04 + k * 0.08), 0.08 * PI, 0.1 + s2 * (0.18 + k * 0.22), 0.36 * PI, { w: 0.46, h: 0.08, lift: 0.06, bend: 1.4 });
        }
        for (let k = 0; k < 5; k++) { // the sides, combed back flat and ending neatly above the ear
          lock(s2 * (0.55 + k * 0.1), (0.2 + k * 0.03) * PI, s2 * (1.35 + k * 0.2), (0.4 + k * 0.025) * PI, { w: 0.46, h: 0.07, lift: 0.015, r0: 0.97 });
        }
        for (let k = 0; k < 5; k++) { // the back, close to the head and tapering into the nape
          lock(s2 * (1.75 + k * 0.33), 0.1 * PI, s2 * (1.8 + k * 0.33), (0.6 - k * 0.006) * PI, { w: 0.5, h: 0.07, lift: 0.02, r0: 0.97 });
        }
        lock(s2 * 0.25, 0.06 * PI, s2 * 0.9, 0.3 * PI, { w: 0.5, h: 0.1, lift: 0.04 }); // the top, from the parting
      }
      // Three wet strands over the forehead, not even: a long one past one eye, two shorter on the other side.
      lock(0.04, 0.1 * PI, -0.26, 0.56 * PI, { w: 0.3, h: 0.08, lift: 0.07, flick: -0.02, bend: 1.6, n: 16 });
      lock(0.24, 0.1 * PI, 0.2, 0.5 * PI, { w: 0.26, h: 0.08, lift: 0.07, flick: -0.02, bend: 1.6, n: 16 });
      lock(0.36, 0.1 * PI, 0.58, 0.45 * PI, { w: 0.26, h: 0.08, lift: 0.06, flick: -0.02, bend: 1.6, n: 16 });
      break;
    }
    case 'hug': { // 허그컷: long and straight from a middle parting, with layers framing the face from the chin down
      range = [-1.9, 1.05];
      // (no cap underneath: the locks alone make the hair, so nothing smooth shows between them;
      // only a small flat crown where they all start)
      add(sphere(0.5, 16, 8, 0, Math.PI * 0.5), 0, 0.86, -0.08, 1.05, 0.5, 1.05, -0.12);
      const PI = Math.PI;
      for (const s2 of [-1, 1]) {
        for (let k = 0; k < 4; k++) { // from the parting down over the top of the forehead, an even arch (no scalp between)
          lock(s2 * 0.03, (0.03 + k * 0.03) * PI, s2 * (0.1 + k * 0.17), (0.3 + k * 0.025) * PI, { w: 0.42, h: 0.1, lift: 0.05, bend: 1.6 });
        }
        for (let k = 0; k < 3; k++) { // face-framing layers, stepping longer away from the face
          lock(s2 * (0.05 + k * 0.08), 0.06 * PI, s2 * (0.8 + k * 0.2), 0.5 * PI, { w: 0.48, h: 0.12, lift: 0.06, bend: 0.8, drop: 0.55 + k * 0.35, spread: 0.06, tip: 0.35 });
        }
        lock(s2 * 0.7, 0.08 * PI, s2 * 1.2, 0.5 * PI, { w: 0.55, h: 0.15, lift: 0.08, drop: 1.3, spread: 0.04, tip: 0.25 }); // over the ear, closing the side
        for (let k = 0; k < 6; k++) { // the rest, long and straight, longest in the middle of the back
          const a1 = s2 * (1.45 + k * 0.3);
          lock(s2 * (0.35 + k * 0.45), 0.06 * PI, a1, 0.5 * PI, { w: 0.72, h: 0.15, lift: 0.08, drop: 1.4 + k * 0.08, spread: 0.04, tip: 0.25 });
        }
      }
      break;
    }
    default:
      return null;
  }
  return g;
}

// Eye shapes from the clinics: scale (sx, sy) and tilt (radians, outer
// corner up) of each eye round its centre, and how far it comes forward.
export const EYE_TRANSFORM = {
  big: { sx: 1.4, sy: 1.4, tilt: 0, dz: 0.025 },
  round: { sx: 1.1, sy: 1.4, tilt: 0, dz: 0.02 },
  cat: { sx: 1.35, sy: 1.0, tilt: 0.16, dz: 0.015 },
  puppy: { sx: 1.2, sy: 1.3, tilt: -0.22, dz: 0.015 },
};

// Blush: coloured straight onto the face. Each cheek gets a decal (the
// head's own surface there, copied) painted with a soft round gradient, so
// the colour lies on the skin and fades out at the edges instead of a patch
// sitting on top. Head-mesh units; geo is the head as it is drawn.
let blushTex = null;
function blushGradient() {
  if (blushTex) return blushTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.9)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  blushTex = new THREE.CanvasTexture(c);
  blushTex.colorSpace = THREE.SRGBColorSpace;
  return blushTex;
}
const blushMats = new Map();
const _id = new THREE.Matrix4();
const blushGeos = new WeakMap(); // head geometry -> its two cheek decals
export function buildBlush(color, cheeks, geo) {
  const g = new THREE.Group();
  g.name = 'blush';
  if (!blushMats.has(color)) {
    blushMats.set(color, new THREE.MeshLambertMaterial({
      color, map: blushGradient(), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }));
  }
  if (!blushGeos.has(geo)) { // (one pair per head shape, shared by every character with it)
    const head = { geometry: geo, matrixWorld: _id };
    blushGeos.set(geo, cheeks.map((at) => new DecalGeometry(head, at, new THREE.Euler(0, Math.sign(at.x) * 0.45, 0), new THREE.Vector3(0.3, 0.22, 0.4))));
  }
  for (const d of blushGeos.get(geo)) if (d.attributes.position.count) g.add(new THREE.Mesh(d, blushMats.get(color)));
  return g;
}

// 물광 (core/glow.js): dewy skin. Soft white highlights where light catches
// a shiny face (the forehead, the cheekbones above the blush, down the
// nose), laid on the skin like the blush and added onto it, so the face
// looks lit. They shimmer slowly (one shared material for everyone).
// at: { ey, mouth, cheeks, cx } of the head (core/model-pack.js headFacts).
let glowMat = null;
const glowGeos = new WeakMap(); // head geometry -> its highlight decals
function surfaceZ(geo, x, y, r = 0.08) {
  const pos = geo.attributes.position;
  let z = -Infinity;
  for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getX(i) - x) < r && Math.abs(pos.getY(i) - y) < r) z = Math.max(z, pos.getZ(i));
  return Number.isFinite(z) ? z : null;
}
export function buildGlow(at, geo) {
  const g = new THREE.Group();
  g.name = 'glow';
  glowMat ||= new THREE.MeshBasicMaterial({
    color: 0xffffff, map: blushGradient(), transparent: true, opacity: 0.4, depthWrite: false,
    blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,
  });
  if (!glowGeos.has(geo)) {
    const head = { geometry: geo, matrixWorld: _id };
    const { ey, mouth, cheeks, cx } = at;
    // [x, y, size x, size y, turn]: forehead, the two cheekbones, the nose's bridge and tip.
    const spots = [
      [cx, ey + 0.24, 0.42, 0.14, 0],
      ...cheeks.map((c) => [c.x * 1.02, c.y + 0.03, 0.26, 0.17, Math.sign(c.x) * 0.45]),
      [cx, (ey + mouth.y) / 2 + 0.06, 0.08, 0.16, 0],
    ];
    const decals = [];
    for (const [x, y, sx, sy, ry] of spots) {
      const z = surfaceZ(geo, x, y);
      if (z == null) continue;
      decals.push(new DecalGeometry(head, new THREE.Vector3(x, y, z), new THREE.Euler(0, ry, 0), new THREE.Vector3(sx, sy, 0.4)));
    }
    glowGeos.set(geo, decals);
  }
  const shimmer = () => { glowMat.opacity = 0.5 + 0.18 * Math.sin(performance.now() / 1300); };
  for (const d of glowGeos.get(geo)) {
    if (!d.attributes.position.count) continue;
    const m = new THREE.Mesh(d, glowMat);
    m.onBeforeRender = shimmer;
    g.add(m);
  }
  // Little stars that twinkle by the face in turn (slowly: Yozi 2026-11-27
  // asked for a 2-3x longer cycle; 2x), so the shine reads from
  // across the street too.
  starMat ||= new THREE.SpriteMaterial({ map: starTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const { ey, cheeks } = at;
  [[cheeks[1].x * 1.35, ey - 0.02, 0], [cheeks[0].x * 1.2, ey + 0.32, 2.1], [cheeks[0].x * 1.45, cheeks[0].y - 0.1, 4.2]].forEach(([x, y, ph]) => {
    const star = new THREE.Sprite(starMat);
    star.position.set(x, y, cheeks[0].z + 0.08);
    star.onBeforeRender = () => {
      const k = Math.max(0, Math.sin(performance.now() / 840 + ph)) ** 3;
      star.scale.setScalar(0.02 + 0.16 * k);
    };
    g.add(star);
  });
  return g;
}
let starMat = null;
function starTexture() { // a soft four-pointed sparkle
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,240,250,0.8)');
  grad.addColorStop(1, 'rgba(255,240,250,0)');
  x.fillStyle = grad;
  x.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, r = i % 2 ? 6 : 32;
    x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r);
  }
  x.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Petal Lip tints: a soft upper and lower lip, a little wider than the
// model's own small mouth so the colour reads from the street.
export function buildLips(color, at) {
  const g = new THREE.Group();
  g.name = 'lips';
  const m = new THREE.MeshLambertMaterial({ color });
  const upper = new THREE.Mesh(sphere(1, 18, 10), m);
  upper.scale.set(0.17, 0.045, 0.06);
  upper.position.set(0, 0.035, 0);
  const lower = new THREE.Mesh(sphere(1, 18, 10), m);
  lower.scale.set(0.15, 0.055, 0.065);
  lower.position.set(0, -0.035, 0);
  g.add(upper, lower);
  g.position.copy(at);
  return g;
}

// Cosmetic clinic jaw lines: how the lower face is pulled in or out (head
// units; t is 0 at the cheeks .. 1 at the chin). Only the jaw moves, so the
// head keeps its size and hats still fit.
// cheek: 0 .. 1 on the cheekbones (a V-line slims them too).
export function jawMove(shape, x, y, z, t, cheek = 0) {
  if (shape === 'vline') return [x * (1 - 0.27 * t) * (1 - 0.08 * cheek), y - 0.05 * t * Math.max(0, 1 - Math.abs(x) * 2), z + 0.02 * t];
  if (shape === 'square') { // full cheeks kept wide down to the jaw's corners, a flatter chin
    const flat = Math.max(0, 1 - Math.abs(x) * 1.8);
    return [x * (1 + 0.14 * Math.min(1, t * 1.5) + 0.08 * t * t), y + 0.07 * t * flat, z + 0.02 * t];
  }
  return [x, y, z];
}

// Cosmetic clinic noses: the model's own nose reshaped about its middle
// (sx/sy: narrower, longer; up/top: the upper half's length and width, a
// bridge up between the eyes; sz: how far it stands out; lift: the tip up).
export const NOSE_TRANSFORM = {
  high: { sx: 0.78, sy: 1.05, up: 2.3, top: 0.7, sz: 1.45, lift: 0.15 },
  big: { sx: 1.3, sy: 1.25, sz: 1.25, lift: 0 },
  small: { sx: 0.62, sy: 0.62, sz: 0.55, lift: 0.1 },
};
