// The people of the link preview picture (public/og.png): our own characters
// posed for the camera, on a clear background. build.mjs lays them over game
// pictures. ?cast=name,name (default: the whole crowd)
import * as THREE from 'three';
import { createCharacter } from '../../src/core/character.js';
import { Companion } from '../../src/core/companion.js';
import { ITEMS } from '../../src/core/inventory.js';
import { HANBOK } from '../../src/data/hanbok.js';
import { species, SWIM_TIME } from '../../src/core/sea-life.js';
import { drawingOf } from '../../src/core/tank-species.js';
const q = new URLSearchParams(location.search), W = 1200, H = 630;
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
r.setPixelRatio(2); r.setSize(W, H); r.setClearColor(0, 0);
document.body.appendChild(r.domElement);
const s = new THREE.Scene();
s.add(new THREE.HemisphereLight(0xffffff, 0xffd9c0, 1.9));
const d = new THREE.DirectionalLight(0xfff2dd, 2); d.position.set(-2, 4, 5); s.add(d);
const wear = (id) => ITEMS[id].wear;
const M = (geo, color) => new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
// arms: -x forward and up, y out to the side; fore: -x bends the elbow
export const CAST = {
  fish: { at: [0, -0.05, 1.05], ry: 0, look: { hairStyle: 'curly', dye: 'black', skin: 'warm', ...wear('outfit-nordic-red') }, mouth: 1.25, fish: true,
    pose: { armL: [-1.5, -0.35, 0], armR: [-1.5, 0.35, 0], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0], head: [-0.12, 0, 0.1], spine: [0.1, 0, 0] } },
  hanbok: { at: [-0.95, 0.1, 0.45], ry: 0.3, rz: 0.1, look: { hairStyle: 'long', dye: 'brown', skin: 'fair', ...HANBOK['yellow-red'].wear }, mouth: 1, wink: 1,
    pose: { armL: [-2.5, -0.5, 0], armR: [-0.9, 0.7, 0], foreL: [-0.3, 0, 0], foreR: [-1.2, 0, 0], head: [0, 0, -0.18] } },
  bat: { at: [1, 0.12, 0.4], ry: -0.35, rz: -0.1, held: 'bat', look: { hairStyle: 'comma', dye: 'black', skin: 'fair', ...wear('outfit-shell-teal') }, mouth: 1.1,
    pose: { armR: [-2.6, 0.4, 0], armL: [-2.2, -0.7, 0], foreR: [-0.3, 0, 0], foreL: [-0.5, 0, 0], head: [-0.1, 0, 0.15], spine: [0, 0, -0.1] } },
  bob: { at: [-1.9, 0.2, -0.2], ry: 0.5, rz: 0.12, held: 'lightstick', look: { hairStyle: 'bob', dye: 'ash', skin: 'light', ...wear('outfit-shacket-camel') }, mouth: 1,
    pose: { armR: [-2.7, 0.3, 0], armL: [-2.6, -0.4, 0], head: [-0.1, 0, 0.1] } },
  olive: { at: [2, 0.2, -0.2], ry: -0.5, rz: -0.12, look: { hairStyle: 'long', dye: 'black', skin: 'deep', ...wear('outfit-liner-olive') }, mouth: 1.1,
    pose: { armR: [-2.5, 0.6, 0], armL: [-2.5, -0.6, 0], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0], head: [0, 0, -0.12] } },
};
const names = (q.get('cast') || Object.keys(CAST).join()).split(',');
const over = JSON.parse(q.get('over') || '{}');
const all = [];
for (const n of names) {
  const o = { ...CAST[n], ...over[n] }, c = createCharacter({ pants: 'denim', ...o.look });
  c.root.position.set(...o.at); c.root.rotation.set(0, o.ry || 0, o.rz || 0);
  c.shadow.visible = false;
  if (o.held) c.setHeld(o.held);
  c.setMoves(() => o.pose);
  s.add(c.root); all.push([c, o]);
}
const f = JSON.parse(q.get('cam') || '{"fov":50,"at":[0,0.95,3.6],"to":[0,0.72,0]}');
const cam = new THREE.PerspectiveCamera(f.fov, W / H, 0.05, 60); cam.position.set(...f.at); cam.lookAt(...f.to);
await Promise.all(all.map(([c]) => c.ready));
for (const [c, o] of all) {
  const h = new THREE.Group();
  if (o.mouth) { // wide open, laughing
    const F = JSON.parse(q.get('face') || '[-0.13,0.27]');
    const m = M(new THREE.SphereGeometry(0.075, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0x8e1f33); m.scale.set(1.25 * o.mouth, 1.35 * o.mouth, 0.45); m.material.side = 2; m.position.set(0, F[0], F[1]); h.add(m);
    const t = M(new THREE.SphereGeometry(0.045, 20, 12), 0xff7f8d); t.scale.set(1.1 * o.mouth, 0.55 * o.mouth, 0.4); t.position.set(0, F[0] - 0.062 * o.mouth, F[1] + 0.012); h.add(t);
  }
  c.addProp('head', h);
  for (let i = 0; i < 90; i++) c.animate(1 / 30, 0, false);
  c.shadow.visible = false;
  if (o.fish) {
    SWIM_TIME.value = 0.35;
    const sp = species(drawingOf('carp')), m = new THREE.InstancedMesh(sp.geo, sp.mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.frustumCulled = false;
    const g = new THREE.Group(); g.add(m); const k = o.fishAt || [0, 0.42, 0.62, 1.1, 1.35]; g.position.set(k[0], k[1], k[2]); g.scale.setScalar(k[3]); g.rotation.set(0.15, k[4], 0.12, 'YXZ'); c.root.add(g);
  }
}
if (q.has('pet')) {
  const p = new Companion('pet-shiba', ITEMS['pet-shiba'].pet), a = JSON.parse(q.get('pet')); s.add(p.root);
  for (let i = 0; i < 40; i++) p.update(1 / 30, { x: a[0], z: a[2], y: a[1], ry: a[3] }, 'walk');
  for (const k of [-1, 1]) { // a shiba's pointed ears (the game's hang behind the head and can't be seen from the front)
    const ear = new THREE.Group(); ear.position.set(0.115 * k, 0.165, 0.01); ear.rotation.set(-0.1, 0.25 * k, -0.32 * k); p.head.add(ear);
    const out = M(new THREE.ConeGeometry(0.07, 0.15, 24), 0xe39a4f), inn = M(new THREE.ConeGeometry(0.045, 0.1, 24), 0xfff3e3);
    out.scale.z = 0.55; inn.scale.z = 0.4; inn.position.set(0, -0.012, 0.024); ear.add(out, inn);
  }
  p.root.position.set(a[0], a[1], a[2]); p.root.rotation.y = a[3]; p.root.scale.setScalar(a[4]); p.root.visible = true;
}
r.render(s, cam); r.render(s, cam);
globalThis.S = { s, cam, r, all };
document.title = 'ready';
