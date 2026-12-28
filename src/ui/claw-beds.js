// What is inside the other prize machines (ui/claw-more-ui.js), in the cabinet
// of ui/claw3d-machine.js: two bars, a shelf with a lip, a pushing plate, or
// threads and a cutter. Each returns draw(sim).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIT } from '../core/claw3d.js';
import { BARS, BOX, isBox } from '../core/bars-sim.js';
import { MINI, PUSH, isMini, miniLook } from '../core/push-sim.js';
import { STACK } from '../core/stack-sim.js';
import { homePlush } from './claw3d-models.js';
import { THREAD, BLADE, RUN } from '../core/thread-sim.js';

const W = PIT.w, D = PIT.d;
const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, ...more });
const glow = (c, k = 1.1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const boxAt = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const adder = (scene) => (geo, m, shadow = false) => { const o = new THREE.Mesh(Array.isArray(geo) ? mergeGeometries(geo) : geo, m); o.receiveShadow = true; o.castShadow = shadow; scene.add(o); return o; };
const stripes = (a, b) => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = a; x.fillRect(0, 0, 256, 256);
  x.fillStyle = b;
  for (let i = -4; i < 8; i += 2) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64 + 64, 0); x.lineTo(i * 64 + 320, 256); x.lineTo(i * 64 + 256, 256); x.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

// A wrapped present: paper with ribbon crossing on every side, and a bow.
const PAPERS = [['#ff1f3d', '#ffe100'], ['#0a7cff', '#ffffff'], ['#ffc800', '#ff1f7a'], ['#18c25a', '#ffffff']];
export const paperOf = (id) => id % PAPERS.length;
const sideMat = ([paper, band]) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = paper; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(255,255,255,.28)';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(i * 28 + 8, j * 28 + 8, 5, 0, 7); x.fill(); }
  x.fillStyle = band; x.fillRect(50, 0, 28, 128); x.fillRect(0, 50, 128, 28);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return std('#ffffff', { map: t, roughness: 0.4 });
};
const presentPaper = (p) => [sideMat(p), std(p[1], { roughness: 0.35 })];
const bow = (y) => mergeGeometries([-1, 1].map((s) => new THREE.TorusGeometry(0.13, 0.05, 8, 16).scale(1, 0.75, 1).rotateZ(s * 0.35).translate(s * 0.15, y + 0.1, 0)).concat(new THREE.SphereGeometry(0.075, 10, 8).translate(0, y + 0.06, 0)));
const presentShape = () => mergeGeometries([new THREE.BoxGeometry(...BOX), bow(BOX[1] / 2)], true);
// One to open: { group, open(k) }, k from 0 (shut) to 1 (its lid off and away).
export function openingPresent(paper, size = 1.9) {
  const mats = presentPaper(PAPERS[paper]), group = new THREE.Group(), lid = new THREE.Group();
  const dark = std('#4a0a2a', { side: THREE.BackSide });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1, 0.8, 1).translate(0, -0.1, 0), [mats[0], mats[0], dark, mats[0], mats[0], mats[0]]);
  lid.add(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.1).translate(0, 0.4, 0), mats[0]), new THREE.Mesh(bow(0.52), mats[1]));
  group.add(body, lid); group.scale.setScalar(size);
  return { group, open(k) { lid.position.set(k * 1.6, k * 2.2 - k * k * 0.8, 0); lid.rotation.z = -k * 2.4; body.position.y = -k * k * 2.6; } };
}

function bars(scene) {
  const add = adder(scene), rod = (r, len, x, z) => new THREE.CylinderGeometry(r, r, len, 18).rotateZ(Math.PI / 2).translate(x, BARS.y, z);
  add(BARS.z.map((z) => rod(BARS.r, W, 0, z)), std('#ffc800', { roughness: 0.5 }), true);
  add(BARS.z.flatMap((z) => Array.from({ length: 7 }, (_, i) => rod(BARS.r + 0.006, 0.42, -3 + i, z))), std('#ff1f3d', { roughness: 0.5 }), true);
  add(BARS.z.flatMap((z) => [-1, 1].map((s) => boxAt(BARS.stop, 1.3, 0.6, s * (W / 2 - BARS.stop / 2), BARS.y + 0.2, z))), std('#19e6ff'));
  const packs = PAPERS.map((p) => { const m = new THREE.InstancedMesh(presentShape(), presentPaper(p), 4); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  const M = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  return (sim) => {
    packs.forEach((m) => { m.count = 0; });
    for (const b of sim.bodies) if (isBox(b.kind)) { const m = packs[paperOf(b.id)]; if (m.count < 4) m.setMatrixAt(m.count++, M.compose(at.fromArray(b.c), turn.fromArray(b.q), one)); }
    packs.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
}

function stack(scene) {
  const add = adder(scene), top = stripes('#00b7ff', '#19d3ff');
  top.repeat.set(2, 1.2);
  add(boxAt(W, 0.24, D / 2 + STACK.z, 0, -0.12, (STACK.z - D / 2) / 2), std('#ffffff', { map: top, roughness: 0.6 }));
  add(boxAt(W, 0.24, 0.05, 0, -0.12, STACK.z + 0.03), glow('#ffe100'));
  const lip = add(boxAt(W, STACK.lip, 0.08, 0, STACK.lip / 2, STACK.z), std('#c9f4ff', { transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }));
  lip.renderOrder = 2;
  add(boxAt(W, 0.1, 0.16, 0, STACK.lip, STACK.z), glow('#ff2f8e'));
  return () => { /* nothing moves */ };
}

function push(scene) {
  const add = adder(scene), top = stripes('#00b7ff', '#19d3ff'), plate = stripes('#ff7a00', '#ffb000');
  top.repeat.set(2, 1.2); plate.repeat.set(3, 1);
  add(boxAt(W, 0.24, D / 2 + PUSH.edge, 0, -0.12, (PUSH.edge - D / 2) / 2), std('#ffffff', { map: top, roughness: 0.5 }));
  add(boxAt(W, 0.24, 0.05, 0, -0.12, PUSH.edge + 0.03), glow('#ffe100'));
  // (its back end stays in the wall: only its depth changes)
  const slab = add(new THREE.BoxGeometry(W - 0.04, PUSH.top - 0.02, 1).translate(0, PUSH.top / 2, 0.5), std('#ffffff', { map: plate }), true);
  slab.position.z = -D / 2;
  const edge = add(boxAt(W - 0.04, 0.1, 0.06, 0, PUSH.top - 0.05, 0), glow('#ffffff', 1));
  const nose = new THREE.Group(), bore = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.8, 20), std('#ffc800'));
  bore.castShadow = true;
  nose.add(bore); nose.position.set(0, PUSH.drop + 0.55, -D / 2 + 0.55);
  scene.add(nose);
  // The tiny plushies: one light mesh a kind, and the next to fall under the dropper.
  const tiny = {}, M = new THREE.Matrix4(), at = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), off = new THREE.Vector3();
  const meshOf = (kind) => tiny[kind] ||= (() => { const h = homePlush(miniLook(kind)), m = new THREE.InstancedMesh(h.geometry.clone(), h.material.clone(), 60); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; })();
  return (sim) => {
    slab.scale.z = sim.plate + D / 2; edge.position.z = sim.plate + 0.01;
    nose.position.x += (sim.x - nose.position.x) * 0.4;
    for (const k in tiny) tiny[k].count = 0;
    size.setScalar(MINI);
    const put = (kind) => { const m = meshOf(kind); if (m.count < 60) m.setMatrixAt(m.count++, M.compose(at, turn, size)); };
    for (const b of sim.bodies) if (isMini(b.kind)) { turn.fromArray(b.q); at.fromArray(b.c).sub(off.fromArray(b.middle).applyQuaternion(turn)); put(b.kind); }
    if (sim.phase !== 'open') { turn.identity(); at.set(nose.position.x, PUSH.drop - 0.55, nose.position.z); put(sim.next); }
    for (const k in tiny) tiny[k].instanceMatrix.needsUpdate = true;
  };
}

function cut(scene) {
  const add = adder(scene), white = glow('#ffffff', 1), chrome = std('#f4f7ff', { metalness: 1, roughness: 0.16 }), yellow = std('#ffc800');
  add([boxAt(W, 0.18, 0.18, 0, THREAD.y + 0.09, 0)], yellow, true); // what they hang from
  add([boxAt(W, 0.12, 0.12, 0, THREAD.cut - 1.05, 1.35)], chrome, true); // the cutter's rail
  const line = new THREE.CylinderGeometry(THREAD.w / 2, THREAD.w / 2, 1, 8), strand = () => { const m = new THREE.Mesh(line, white); scene.add(m); return m; };
  const drawn = new Map(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // A cutter standing up, its thin blade edge-on to you. The blade is short from
  // front to back and right by the threads, so where you see it is where it cuts.
  const knife = new THREE.Group(), shape = new THREE.Shape([[0, -0.5], [0.3, -0.5], [0.3, 0.2], [0, 0.5]].map(([z, y]) => new THREE.Vector2(z, y)));
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: BLADE, bevelEnabled: false }).translate(0, 0, -BLADE / 2).rotateY(-Math.PI / 2), glow('#e8f6ff', 1));
  const grip = add([boxAt(0.2, 0.95, 0.42, 0, -0.92, 0.18), boxAt(0.12, 0.2, 0.34, 0, -0.42, 0.16)], std('#ff7a00', { roughness: 0.3 }), true), slide = add(boxAt(0.12, 0.26, 0.08, 0, -0.75, 0.42), std('#2a2140')), arm = add(boxAt(0.3, 0.24, 1.1, 0, -1.05, 0.75), yellow, true);
  knife.add(blade, grip, slide, arm);
  scene.add(knife);
  return (sim) => {
    for (const r of sim.threads) {
      let d = drawn.get(r);
      if (!d) { d = { top: strand(), low: strand(), body: r.body }; drawn.set(r, d); }
      const y = THREAD.cut;
      d.top.position.set(r.at, (THREAD.y + y) / 2, 0); d.top.scale.y = THREAD.y - y;
      // the rest hangs down to its head, or falls with it
      const b = d.body, I = r.ball * 3, hx = b.p[I], hy = b.p[I + 1] + b.r[r.ball], hz = b.p[I + 2];
      d.low.visible = hy > -3;
      if (r.body) dir.set(r.at - hx, y - hy, -hz); else dir.set(0.25, 0.75, 0);
      const l = dir.length();
      d.low.scale.y = l; d.low.quaternion.setFromUnitVectors(up, dir.normalize()); d.low.position.set(hx, hy, hz).addScaledVector(dir, l / 2);
    }
    for (const [r, d] of drawn) if (!sim.threads.includes(r)) { scene.remove(d.top, d.low); drawn.delete(r); }
    knife.position.set(Math.max(-RUN.reach, Math.min(RUN.reach, sim.x)), THREAD.cut, 0.08 - 0.3 * sim.stab);
  };
}

export const BEDS = { bars, stack, push, cut };
