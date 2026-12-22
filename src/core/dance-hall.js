// Modu Dance Academy (모두 댄스 아카데미) in Hongdae: a K-pop dance practice
// room. A wall of mirrors at the front with the teacher before it, a sprung
// wooden floor, speakers in the corners and a class already dancing in rows
// either side of the middle, which stays clear from the door to the
// teacher. Lessons and moves: game/dance-academy.js.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';

export const ROOM_DANCE = { w: 16, d: 13, h: 4.6 };

export const DANCE_LAYOUT = {
  teacher: { x: 0, z: -4.3 }, // before the mirrors, facing the class
  spot: { x: -1.3, z: -1.9 }, // where you stand in a lesson, facing the mirrors (to one side, so the camera sees the teacher)
  // The class, facing the mirrors: girls' and boys' moves (model-pack.js KPOP / KPOP_B).
  class: [
    { x: -3.4, z: -2.4, act: 'kpop' }, { x: -5.6, z: -2.4, act: 'kpop' },
    { x: 3.4, z: -2.4, act: 'kpopb' }, { x: 5.6, z: -2.4, act: 'kpopb' },
    { x: -4.5, z: 0.2, act: 'kpopb' }, { x: 4.5, z: 0.2, act: 'kpop' },
  ],
};

const C = {
  floor: '#d8b98e', plank: '#c7a679', wall: '#f3f1f6', ceiling: '#2b2733', mirror: '#cfe3ee', frame: '#3b3845',
  strip: '#ff7ab8', strip2: '#8f7bff', speaker: '#1d1c22', cone: '#45434d', bench: '#4b4a55', seat: '#ff7ab8', bottle: '#7fd4ff',
};

export function buildDanceHall(store, ROOM, EXIT) {
  const { w, d, h } = ROOM;
  const Lo = DANCE_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9e6f0');
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c8b0, 1.6), new THREE.AmbientLight(0xfff4f8, 0.5));
  const lamp = new THREE.PointLight(0xfff0f6, 18, 24);
  lamp.position.set(0, h - 0.5, -1);
  scene.add(lamp);
  const colliders = [];
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  const b = new Batch();

  // The floor: long oak planks; the walls face in; a dark ceiling.
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), C.floor, 0, 0, 0);
  for (let x = -w / 2 + 0.6; x < w / 2; x += 0.6) b.box(0.02, 0.004, d, x, 0.002, 0, C.plank);
  b.add(new THREE.PlaneGeometry(w, h), C.wall, 0, h / 2, -d / 2);
  b.add(new THREE.PlaneGeometry(d, h), C.wall, -w / 2, h / 2, 0, { ry: Math.PI / 2 });
  b.add(new THREE.PlaneGeometry(d, h), C.wall, w / 2, h / 2, 0, { ry: -Math.PI / 2 });
  b.add(new THREE.PlaneGeometry(w, h), C.wall, 0, h / 2, d / 2, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), C.ceiling, 0, h, 0);
  // Light strips across the ceiling, pink and violet.
  for (let z = -d / 2 + 1.4, i = 0; z < d / 2; z += 2.2, i++) b.box(w - 1.4, 0.05, 0.16, 0, h - 0.04, z, i % 2 ? C.strip2 : C.strip, { basic: true });

  // The mirror wall: tall panes in thin dark frames, a skirting below.
  b.add(new THREE.PlaneGeometry(w - 0.6, 2.7), C.mirror, 0, 1.65, -d / 2 + 0.03, { basic: true });
  for (let x = -w / 2 + 0.3; x <= w / 2 - 0.29; x += (w - 0.6) / 6) b.box(0.06, 2.7, 0.04, x, 1.65, -d / 2 + 0.05, C.frame);
  b.box(w, 0.3, 0.06, 0, 0.15, -d / 2 + 0.05, C.frame);
  // A practice bar along the left wall.
  b.box(0.06, 0.06, d - 4, -w / 2 + 0.35, 1.05, 0.5, '#c9c4d2');
  for (const z of [-3.5, 0.5, 4.5]) b.box(0.06, 0.06, 0.3, -w / 2 + 0.2, 1.05, z, '#c9c4d2');

  // Speakers in the front corners, on stands.
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.8), z = -d / 2 + 0.8;
    b.box(0.08, 1.2, 0.08, x, 0.6, z, C.frame);
    b.box(0.7, 1.05, 0.6, x, 1.75, z, C.speaker);
    b.add(new THREE.CircleGeometry(0.2, 18), C.cone, x, 1.55, z + 0.31);
    b.add(new THREE.CircleGeometry(0.09, 14), C.cone, x, 2.05, z + 0.31);
    block(x, z, 0.8, 0.7);
  }
  // A bench by the right wall with water bottles, a towel rail by the door.
  b.box(0.5, 0.42, 3.2, w / 2 - 0.45, 0.21, 2.6, C.bench);
  b.box(0.5, 0.06, 3.2, w / 2 - 0.45, 0.45, 2.6, C.seat);
  for (const z of [1.5, 1.9, 3.4]) b.add(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), C.bottle, w / 2 - 0.4, 0.59, z);
  block(w / 2 - 0.45, 2.6, 0.6, 3.3);
  b.box(1.2, 0.05, 0.05, -w / 2 + 1.4, 1.4, d / 2 - 0.12, '#c9c4d2');
  for (const [x, c] of [[-w / 2 + 1.1, '#ffd166'], [-w / 2 + 1.6, '#7fe3ff']]) b.box(0.35, 0.6, 0.02, x, 1.12, d / 2 - 0.13, c);
  // The door you came in by.
  b.add(new THREE.PlaneGeometry(2, 2.4), '#d9e8ef', EXIT.x, 1.2, d / 2 - 0.03, { ry: Math.PI });
  b.flush(scene);

  // The academy's sign over the mirrors.
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#2b2733'; g.fillRect(0, 0, 1024, 160);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ff7ab8'; g.font = '900 64px system-ui, sans-serif'; g.fillText('MODU DANCE ACADEMY', 512, 62, 980);
  g.fillStyle = '#ffffff'; g.font = '700 38px system-ui, sans-serif'; g.fillText('모두 댄스 아카데미 · K-POP CLASS', 512, 124, 980);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.875), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(0, 3.55, -d / 2 + 0.04);
  scene.add(sign);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  const visitors = Lo.class.map((s) => ({ ...s, ry: Math.PI }));
  for (const v of visitors) block(v.x, v.z, 0.6, 0.6);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    clerk: { x: Lo.teacher.x, z: Lo.teacher.z, ry: 0 }, // the teacher
    stations: { visitors, danceSpot: Lo.spot },
  };
}
