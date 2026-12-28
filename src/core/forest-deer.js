// Seoul Forest's sika deer (꽃사슴): a few chibi deer in their paddock
// (core/park-art.js deerpen). Brown with white spots, a white rump; they
// wander about, stop to graze and look up. Downloaded the first time the
// paddock's fence is on screen.
//
// Every deer shares three InstancedMeshes (bodies, necks with their heads,
// legs), so the whole herd is three draw calls however many deer there are.
// The neck and head are one piece hinged at the shoulder, so when a deer
// lowers its head to graze the neck bends down with it (they used to come
// apart: the neck was part of the body and stayed upright).
import * as THREE from 'three';
import { PEOPLE_K } from './world-scale.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BROWN = '#b8743f', CREAM = '#f1dcc0', WHITE = '#fffaf0', DARK = '#2a201c';

// One geometry from parts, each part keeping its colour as a vertex colour.
function baked(parts) {
  const c = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const geos = parts.map(([geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]]) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute('uv');
    g.applyMatrix4(m4.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    c.set(color);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
  return mergeGeometries(geos);
}
const ball = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);

// The body (with spots, rump and tail), from the ground; front is +z.
function bodyGeo() {
  const parts = [
    [ball(0.3, 12, 10), BROWN, [0, 0.78, 0], [0.8, 0.82, 1.45]],
    [ball(0.24, 10, 8), CREAM, [0, 0.7, 0.02], [0.82, 0.6, 1.3]], // the pale belly
    [ball(0.14), WHITE, [0, 0.8, -0.38], [1, 1.1, 0.7]], // the white rump
    [ball(0.06, 6, 5), DARK, [0, 0.9, -0.45], [0.8, 1.4, 0.8]], // the tail
  ];
  // white spots, two rows of four along each side of the back. Each sits on
  // the body's ellipsoid (it narrows toward the chest and rump, so a spot
  // must come in with it) and lies flat along the surface normal.
  const [A, B, C] = [0.3 * 0.8, 0.3 * 0.82, 0.3 * 1.45], CY = 0.78;
  const up = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) {
      const z0 = -0.24 + k * 0.15;
      for (const [a, off] of [[0.55, 0], [0.95, 0.07]]) {
        const z = z0 + off, r = Math.sqrt(1 - (z / C) ** 2);
        const x = s * Math.sin(a) * A * r, y = Math.cos(a) * B * r;
        nrm.set(x / (A * A), y / (B * B), z / (C * C)).normalize();
        e.setFromQuaternion(q.setFromUnitVectors(up, nrm));
        parts.push([ball(0.032, 6, 5), WHITE, [x - nrm.x * 0.004, CY + y - nrm.y * 0.004, z - nrm.z * 0.004], [1, 0.35, 1], [e.x, e.y, e.z]]);
      }
    }
  }
  return baked(parts);
}
// The neck and head, about the hinge at the shoulder (SHOULDER, inside the
// body); the neck runs up and forward to the head (at HEAD_AT), which looks
// along +z.
const SHOULDER = [0, 0.84, 0.22], HEAD_AT = [0, 0.31, 0.21];
function headGeo() {
  const [, hy, hz] = HEAD_AT, len = Math.hypot(hy, hz), tilt = Math.atan2(hz, hy);
  const along = (k) => [0, (hy / len) * k, (hz / len) * k];
  const at = ([x, y, z]) => [x, y + hy, z + hz];
  const parts = [
    // the neck, from a little inside the body up to under the head
    [new THREE.CylinderGeometry(0.08, 0.11, len + 0.04, 8), BROWN, along((len - 0.04) / 2), [1, 1, 1], [tilt, 0, 0]],
    [ball(0.12), BROWN, at([0, 0, 0.04]), [0.85, 0.9, 1.25]],
    [ball(0.07, 8, 6), CREAM, at([0, -0.04, 0.17]), [1, 0.85, 1]], // the muzzle
    [ball(0.026, 6, 5), DARK, at([0, -0.02, 0.235])], // the nose
  ];
  for (const s of [-1, 1]) {
    parts.push([ball(0.06, 8, 6), BROWN, at([0.12 * s, 0.07, -0.02]), [1.5, 0.55, 0.75], [0, 0, 0.45 * s]]); // ears
    parts.push([ball(0.04, 6, 5), '#f2b7a8', at([0.125 * s, 0.072, 0.0]), [1.3, 0.45, 0.3], [0, 0, 0.45 * s]]); // pink inside
    parts.push([ball(0.024, 8, 6), DARK, at([0.068 * s, 0.035, 0.12])]); // eyes
    parts.push([ball(0.009, 5, 4), WHITE, at([0.076 * s, 0.045, 0.138])]); // a glint
  }
  return baked(parts);
}
// A leg hanging down from its hip (y 0 at the hip), with a dark hoof.
function legGeo() {
  return baked([
    [new THREE.CylinderGeometry(0.038, 0.03, 0.66, 6), BROWN, [0, -0.33, 0]],
    [new THREE.CylinderGeometry(0.032, 0.036, 0.08, 6), DARK, [0, -0.66, 0]],
  ]);
}

const HIPS = [[-0.11, 0.24], [0.11, 0.24], [-0.11, -0.22], [0.11, -0.22]];
const HIP_Y = 0.72;

function inside(x, z, p) {
  let ok = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i], [xj, zj] = p[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ok = !ok;
  }
  return ok;
}
// Distance from (x, z) to the polygon's edge (to keep the deer off the fence).
function edgeDist(x, z, p) {
  let d = Infinity;
  for (let i = 0; i < p.length; i++) {
    const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length];
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(ax + t * dx - x, az + t * dz - z));
  }
  return d;
}

// Where the herd is and goes. All distances are a deer's own (times k, how big
// it is drawn): with the paddock at a quarter they were still a street's
// metres, no spot in it was far enough from the fence, and every deer stood
// on one spare spot outside it (Yozi 2026-12-29). pen: its corners (no hollow
// in it), the hay rack at 0, 0. Returns { herd, step(dt) }.
export const APART = 1.7, OFF_FENCE = 1.1, OFF_RACK = 2.1; // m between two deer, a deer and the fence, a deer and the rack
export function createHerd(pen, n, k = PEOPLE_K, start = 7) {
  const xs = pen.map((q) => q[0]), zs = pen.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  let seed = start;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const herd = [];
  // How near the way from a to b comes to (0, 0).
  const passes = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, -(a[0] * dx + a[1] * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t, a[1] + dz * t); };
  // A free spot for deer d (null: none found this time, it stays).
  const spot = (d) => {
    for (let i = 0; i < 60; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (!inside(x, z, pen) || edgeDist(x, z, pen) < OFF_FENCE * k || Math.hypot(x, z) < OFF_RACK * k) continue;
      if (d && passes([d.x, d.z], [x, z]) < OFF_RACK * 0.8 * k) continue;
      if (herd.every((o) => o === d || (Math.hypot(o.x - x, o.z - z) >= APART * k && (!o.to || Math.hypot(o.to[0] - x, o.to[1] - z) >= APART * k)))) return [x, z];
    }
    return null;
  };
  for (let i = 0; i < n; i++) {
    const at = spot(null);
    if (!at) break; // (a small paddock: fewer deer)
    herd.push({ x: at[0], z: at[1], ry: rnd() * Math.PI * 2, s: (i === n - 1 && n > 2 ? 0.68 : 0.95 + rnd() * 0.12) * k, // the last one a fawn
      to: null, wait: rnd() * 4, graze: 0, phase: rnd() * 10, look: 0, moving: false });
  }
  const rest = (d, s) => { d.to = null; d.wait = s; };
  const step = (dt) => {
    for (const d of herd) {
      d.moving = false;
      if (d.to) {
        const dx = d.to[0] - d.x, dz = d.to[1] - d.z, dist = Math.hypot(dx, dz);
        const turn = ((Math.atan2(dx, dz) - d.ry + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        d.ry += Math.max(-dt * 2.5, Math.min(dt * 2.5, turn));
        if (Math.abs(turn) < 0.05 || dist < 0.2 * k) {
          const go = Math.min(dist, dt * 0.7 * d.s), x = d.x + (dx / (dist || 1)) * go, z = d.z + (dz / (dist || 1)) * go;
          // (someone in the way: stop, and go elsewhere)
          if (herd.some((o) => { const now = Math.hypot(o.x - d.x, o.z - d.z), then = Math.hypot(o.x - x, o.z - z); return o !== d && then < APART * k && then < now; })) rest(d, 0.5 + rnd() * 1.5);
          else { d.x = x; d.z = z; d.moving = true; }
        }
        if (d.to && dist < 0.05 * k) { rest(d, 3 + rnd() * 6); d.graze = rnd() < 0.7 ? 1 : 0; }
      } else if ((d.wait -= dt) <= 0) {
        d.to = spot(d);
        if (d.to) d.graze = 0; else d.wait = 1 + rnd() * 2;
      }
    }
  };
  return { herd, step };
}

// Adds n deer to group g (the paddock's group; pen: its corners in g's
// space). Returns a tick(t) to call every frame.
export function addDeer(g, pen, want = 4) {
  const { herd, step } = createHerd(pen, want), n = herd.length;
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const bodies = new THREE.InstancedMesh(bodyGeo(), material, n);
  const heads = new THREE.InstancedMesh(headGeo(), material, n);
  const legs = new THREE.InstancedMesh(legGeo(), material, n * 4);
  for (const m of [bodies, heads, legs]) {
    m.castShadow = true;
    m.frustumCulled = false; // (they move: no stale bounding sphere)
    m.userData.noSplit = true;
    g.add(m);
  }
  const m4 = new THREE.Matrix4(), base = new THREE.Matrix4(), part = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3();
  const e = new THREE.Euler();
  let last = null;
  return (t) => {
    const dt = last == null ? 0 : Math.min(0.1, t - last);
    last = t;
    step(dt);
    herd.forEach((d, i) => {
      const { moving } = d;
      d.look += ((d.graze ? 1 : 0) - d.look) * Math.min(1, dt * 2); // eases the head down to graze and up again
      const ph = t * 7 * (moving ? 1 : 0) + d.phase;
      const bob = moving ? Math.abs(Math.sin(ph)) * 0.025 : 0;
      base.compose(v.set(d.x, bob * d.s, d.z), q.setFromEuler(e.set(0, d.ry, 0)), sc.set(d.s, d.s, d.s));
      bodies.setMatrixAt(i, base);
      // neck and head together, bending at the shoulder: down to the grass
      // while grazing, nibbling; otherwise looking about
      const pitch = d.look * 1.3 + Math.sin(t * 9 + d.phase) * 0.05 * d.look;
      const yaw = (1 - d.look) * Math.sin(t * 0.5 + d.phase) * 0.45;
      part.compose(v.set(...SHOULDER), q.setFromEuler(e.set(pitch, yaw, 0, 'YXZ')), one);
      heads.setMatrixAt(i, m4.multiplyMatrices(base, part));
      HIPS.forEach(([hx, hz], k) => {
        const swing = moving ? Math.sin(ph + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.45 : 0;
        part.compose(v.set(hx, HIP_Y, hz), q.setFromEuler(e.set(swing, 0, 0)), one);
        legs.setMatrixAt(i * 4 + k, m4.multiplyMatrices(base, part));
      });
    });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = legs.instanceMatrix.needsUpdate = true;
  };
}
