import * as THREE from 'three';
import { buildScene, makeCabin, CAB, createCharacter } from './scene.js';
import { DEFAULT_LOOK } from '../../src/data/appearance.js';
const q = new URLSearchParams(location.search), look = q.get('look') || 'sunset';
const data = await (await fetch('./view.json')).json();
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(+(q.get('dpr') || 1)); r.setSize(innerWidth, innerHeight); document.body.append(r.domElement);
r.toneMapping = THREE.NoToneMapping;
const V = buildScene(data, look, { snow: +(q.get('snow') || 0) });
const cam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.06, 6000);
const mine = makeCabin('#e8443a', { lit: V.lit }), other = makeCabin('#f2b134', { lit: V.lit });
for (const c of [mine, other]) { c.scale.setScalar(CAB); c.rotation.y = V.head; V.S.add(c); }
const P = (o, x, z, ry, play) => { const c = createCharacter({ ...DEFAULT_LOOK, ...o }); c.root.scale.setScalar(1); c.root.position.set(x, 0, z); c.root.rotation.y = ry; c.pose = play; return c; };
const people = [P({ hairStyle: 'long', hair: 'espresso', skin: 'fair', shirt: 'butter', pants: 'navy' }, 0.25, -1.6, Math.PI, 'me'), P({ hairStyle: 'comma', dye: 'black', skin: 'warm', shirt: 'mint', pants: 'charcoal' }, 1.25, -1.1, Math.PI + 0.25), P({ hairStyle: 'bob', dye: 'ash', skin: 'light', shirt: 'lilac', pants: 'sand' }, -1.15, -1.5, Math.PI + 0.5)];
for (const p of people) mine.add(p.root);
const wait = (ms) => new Promise((f) => setTimeout(f, ms));
// t 0..1 along the ride; view: in (from behind me, back at the city), out (beside the cabin), tower (uphill)
window.shot = (k, view = 'in', { yaw = 0, pitch = 0, dist = 1, t = k * 40 } = {}) => {
  V.U.t.value = t;
  const sway = Math.sin(t * 1.3) * 0.008;
  mine.position.copy(V.at(k, -1)); other.position.copy(V.at(1 - k, 1)); mine.rotation.z = sway; other.rotation.z = -sway;
  people.forEach((p, i) => { p.animate?.(window.dt ?? 1 / 24, 0); });
  const L = (x, y, z) => mine.localToWorld(new THREE.Vector3(x, y, z)); mine.updateMatrixWorld(true);
  if (view === 'in') { cam.fov = 62; cam.position.copy(L(0.5 * dist, 1.86, 1.95 * dist)); const a = Math.PI + yaw; cam.lookAt(L(0.5 + Math.sin(a) * 20, 1.86 - 20 * (0.17 + pitch), 1.95 + Math.cos(a) * 20)); }
  if (view === 'out') { cam.fov = 48; cam.position.copy(L(9 * dist, 5.5 * dist, 17 * dist)); cam.lookAt(L(-4 + yaw, -2.5, -16)); }
  if (view === 'tower') { cam.fov = 60; cam.position.copy(L(0, 1.45, -1.9)); cam.lookAt(L(0 + yaw, 1.45 + 20 * (0.18 + pitch), 18)); }
  if (view === 'top') { cam.fov = 52; cam.position.copy(L(-5 * dist, 0.2, -11 * dist)); cam.lookAt(L(3 + yaw, 5.5 + pitch * 20, 10)); }
  cam.updateProjectionMatrix(); r.render(V.S, cam);
  return { calls: r.info.render.calls, tris: r.info.render.triangles };
};
// The whole ride, t seconds of LEN: outside as it leaves, in at the window, out again for the tower.
window.LEN = 40;
const ease = (u) => { const a = 0.12; return u < a ? u * u / (2 * a * (1 - a)) : u > 1 - a ? 1 - (1 - u) ** 2 / (2 * a * (1 - a)) : (u - a / 2) / (1 - a); };
window.ride = (t) => { const k = ease(t / window.LEN), s = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  return t < 7 ? window.shot(k, 'out', { t, dist: 1.25 - 0.3 * s(0, 7) }) : t < 31 ? window.shot(k, 'in', { t, yaw: -0.28 + 0.5 * s(7, 31), pitch: -0.05 }) : window.shot(k, 'top', { t, dist: 1.05 + 0.2 * s(31, 40) }); };
await wait(1500); window.shot(0.4); await wait(1500); window.ready = true;
