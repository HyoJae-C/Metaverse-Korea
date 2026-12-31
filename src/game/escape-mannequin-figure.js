// A mannequin: a game character (the player's own look) turned to plastic.
// Far away the face is blank; the nearer it is, the more of the face shows.
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';

const v = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion();
// What opens up on the face when it is right before me: hollow eyes with a pin of light. The mouth stays shut (Yozi).
const ink = new THREE.MeshBasicMaterial({ color: 0x020203 }), glint = new THREE.MeshBasicMaterial({ color: 0xfff4e0 }), disc = new THREE.SphereGeometry(1, 40, 24);
function addScare(root, head) {
  const c = head.getWorldPosition(new THREE.Vector3()), g = new THREE.Group(), ray = new THREE.Raycaster(), mesh = []; root.traverse((o) => { if (o.isSkinnedMesh && /head/i.test(o.name)) mesh.push(o); });
  c.y += 0.24; const f = new THREE.Vector3(Math.sin(root.rotation.y), 0, Math.cos(root.rotation.y)), r = new THREE.Vector3(f.z, 0, -f.x), at = (x, y) => { ray.set(c.clone().addScaledVector(r, x).add(new THREE.Vector3(0, y, 0)).addScaledVector(f, 1), f.clone().negate()); return ray.intersectObjects(mesh, false)[0]?.point || c.clone().addScaledVector(f, 0.25).addScaledVector(r, x).setY(c.y + y); };
  const put = (geo, m, x, y, sx, sy, sz, out = 0) => { const o = new THREE.Mesh(geo, m); o.position.copy(at(x, y)).addScaledVector(f, out); o.rotation.y = root.rotation.y; o.scale.set(sx, sy, sz); g.add(o); return o; };
  const eyes = [], pupils = [];
  for (const s of [-1, 1]) { eyes.push(put(disc, ink, 0.12 * s, -0.045, 0.062, 0.075, 0.02)); pupils.push(put(disc, glint, 0.12 * s, -0.045, 0.009, 0.009, 0.009, 0.02)); }
  root.parent.add(g); g.updateMatrixWorld(true); head.updateMatrixWorld(true); head.attach(g); g.visible = false;
  return { g, set(k) { g.visible = k > 0; eyes.forEach((e) => { e.scale.set(0.034 + 0.016 * k, 0.045 + 0.02 * k, 0.018); }); pupils.forEach((o) => o.scale.setScalar(0.009 - 0.004 * k)); } };
}
// The trousers and shoes of the characters are wound inside out: by day it hardly shows, by a torch they stayed black
// (Yozi 2027-01-01). In here every surface faces whoever sees it.
const OUT = '#include <normal_fragment_begin>\n if (dot(normal, vViewPosition) < 0.0) normal = -normal;';
const outward = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', OUT); };
// The same for a character left in its own colours (a friend in the mall): its materials are shared with the street, so it gets copies.
export function litOutward(who) {
  const made = new Map();
  const copy = (m) => {
    if (!m.isMeshLambertMaterial && !m.isMeshPhongMaterial && !m.isMeshStandardMaterial) return m;
    if (!made.has(m)) { const c = m.clone(); c.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); outward(sh); }; c.customProgramCacheKey = () => m.customProgramCacheKey() + '|out'; made.set(m, c); }
    return made.get(m);
  };
  who.ready.then(() => who.root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(copy) : copy(o.material); }));
  return who;
}
export function createMannequin(look) {
  const who = createCharacter(look), uFace = { value: 0 }, uBody = { value: 0.1 }, bones = {}, mats = new Map();
  const plastic = (m, face) => {
    const k = m.uuid + face;
    if (!mats.has(k)) {
      const c = new THREE.MeshPhongMaterial({ map: m.map || null, color: m.map ? 0xffffff : m.color, shininess: 70, specular: 0x5a5a5a, side: m.side, vertexColors: m.vertexColors });
      c.onBeforeCompile = (sh) => {
        outward(sh); sh.uniforms.uShow = face ? uFace : uBody;
        sh.fragmentShader = 'uniform float uShow;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          { float l = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 p = vec3(0.80, 0.77, 0.72);
            vec3 dead = mix(p * smoothstep(0.02, 0.42, l), diffuseColor.rgb, 0.25);
            diffuseColor.rgb = mix(p, dead, uShow); }`);
      };
      mats.set(k, c);
    }
    return mats.get(k);
  };
  let head = null;
  const ready = who.ready.then(() => {
    who.shadow.visible = false;
    who.root.traverse((o) => {
      if (o.isBone) bones[o.name] = o;
      if (o.isMesh && o.visible) { const f = /head|hair|face/i.test(o.name) || head === o.parent; o.material = Array.isArray(o.material) ? o.material.map((m) => plastic(m, f)) : plastic(o.material, f); o.castShadow = true; }
    });
    head = bones.head;
    head?.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map((m) => plastic(m, true)) : plastic(o.material, true); });
    for (let i = 0; i < 12; i++) who.animate(0.05, 0); // settle in the standing clip, then never move by itself
    for (const b of Object.values(bones)) b.userData.rest = b.quaternion.clone();
  });
  // Turn a bone so the line to its child points along dir (world).
  function aim(bone, child, dir) {
    if (!bone || !child) return;
    who.root.updateMatrixWorld(true);
    bone.getWorldPosition(v); child.getWorldPosition(v2); v2.sub(v).normalize();
    q.setFromUnitVectors(v2, dir); bone.getWorldQuaternion(q2); q2.premultiply(q);
    bone.parent.getWorldQuaternion(pq).invert(); bone.quaternion.copy(pq.multiply(q2));
  }
  const rest = () => { for (const b of Object.values(bones)) if (b.userData.rest) b.quaternion.copy(b.userData.rest); };
  // One long finger, for the arm that points.
  let finger = null;
  function point1(d) {
    if (!d && !finger) return; if (!finger) { finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.13, 4, 8).translate(0, 0.07, 0), new THREE.MeshPhongMaterial({ color: 0xd8d0c2, shininess: 70 })); finger.castShadow = true; who.root.add(finger); }
    finger.visible = !!d; if (!d) return;
    who.root.updateMatrixWorld(true); (bones.handslotr || bones.handr).getWorldPosition(v); finger.position.copy(who.root.worldToLocal(v)); who.root.getWorldQuaternion(pq).invert(); finger.quaternion.setFromUnitVectors(v2.set(0, 1, 0), d.clone().applyQuaternion(pq));
  }
  // The shop's own way to stand: arms down, one hand up, a hand on the hip, both hands out.
  const ARMS = [[[0.35, -1, 0.1], [0.35, -1, 0.1]], [[0.5, 0.75, 0.4], [0.4, -1, 0]], [[0.75, -0.6, -0.2], [0.35, -1, 0.15]], [[0.6, -0.25, 0.75], [0.6, -0.25, 0.75]], [[0.35, -1, 0.1], [0.5, 0.02, 0.87]]]; // (4: the right arm out, pointing)
  // turn: the head alone, that much further round than the body.
  function stand(x, z, ry, k, turn = 0) {
    who.root.position.set(x, 0, z); who.root.rotation.y = ry; rest(); uFace.value = 0;
    ARMS[k].forEach(([a, b, c], i) => { const s = i ? -1 : 1, n = i ? 'r' : 'l', d = new THREE.Vector3(a * s, b, c).applyAxisAngle(v.set(0, 1, 0), ry).normalize(); aim(bones['upperarm' + n], bones['lowerarm' + n], d); aim(bones['lowerarm' + n], bones['wrist' + n] || bones['hand' + n], d); if (i) point1(k === 4 ? d : null); });
    if (head && turn) { q.setFromAxisAngle(v.set(0, 1, 0), turn); head.quaternion.multiply(q); } else if (head && k) { q.setFromAxisAngle(v.set(0, 1, 0), [0, 0.4, -0.5, 0, 0][k]); head.quaternion.multiply(q); }
  }
  // The jointed one and the row in the window: [arm on the left as I see it, head, arm on the right], each 0 (down, or turned left) to 4.
  function joint(x, y, z, ry, [l, h, rr]) {
    who.root.position.set(x, y, z); who.root.rotation.y = ry; rest(); uFace.value = 0;
    for (const [n, s, k] of [['r', -1, l], ['l', 1, rr]]) { const a = 0.12 + k * 0.7, d = new THREE.Vector3(s * Math.sin(a), -Math.cos(a), 0.12).applyAxisAngle(v.set(0, 1, 0), ry).normalize(); aim(bones['upperarm' + n], bones['lowerarm' + n], d); aim(bones['lowerarm' + n], bones['wrist' + n] || bones['hand' + n], d); }
    if (head) { q.setFromAxisAngle(v.set(0, 1, 0), (h - 2) * 0.55); head.quaternion.multiply(q); }
  }
  let sc = null;
  const scare = (k) => { if (!sc && head && k > 0) { const h = head.quaternion.clone(); head.quaternion.copy(head.userData.rest); who.root.updateMatrixWorld(true); sc = addScare(who.root, head); head.quaternion.copy(h); } sc?.set(k); };
  return { stand, joint, scare, who, root: who.root, ready, uFace, bones, headAt: (o) => (head ? head.getWorldPosition(o) : o.copy(who.root.position).setY(0.9)) };
}
