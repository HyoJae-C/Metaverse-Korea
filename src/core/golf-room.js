// A screen golf room (스크린골프): four bays along the front wall, each a
// big screen showing the course with a hitting mat before it and a sofa
// behind, the way Korean screen golf rooms are. Two bays are already taken
// by regulars, so the room is never empty; the front desk is by the door.
// The game itself: game/screen-golf.js.
//
// Loaded with the room builder (core/interior.js), not in the first download.
import * as THREE from 'three';
import { Batch } from './cathedral-hall.js';
import { COUNTER_H } from './counter-face.js';

export const ROOM_GOLF = { w: 18, d: 12, h: 4 };

const BAY_W = 4.2;
export const GOLF_LAYOUT = {
  // Where you stand to play, facing the screen (-z). Bays 0 and 3 are the regulars'.
  bays: [-1.5, -0.5, 0.5, 1.5].map((k, i) => ({ x: k * BAY_W, z: -2.6, taken: i === 0 || i === 3 })),
  desk: { x: 6.4, z: 4.2 },
};

const C = {
  floor: '#3a3f4a', carpet: '#2f343d', wall: '#23262d', ceiling: '#17191e', mat: '#3f9a52', matEdge: '#2c7a3e', tee: '#f4f4f4',
  net: '#11131a', frame: '#0c0d11', sofa: '#56607a', sofaSeat: '#6f7b99', table: '#c9a86a', desk: '#c9a86a', deskTop: '#f2ead8', strip: '#7fe3a0', bag: '#b8434a', club: '#d9dde4',
};

// What every bay's screen shows: a fairway running to a green and a flag
// under a wide sky (one picture, shared by the four screens).
function screenTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 288;
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 130);
  sky.addColorStop(0, '#6db7f2'); sky.addColorStop(1, '#d6efff');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 130);
  g.fillStyle = '#5d9b57';
  g.beginPath(); g.moveTo(0, 130); g.quadraticCurveTo(130, 96, 260, 122); g.quadraticCurveTo(400, 100, 512, 128); g.lineTo(512, 288); g.lineTo(0, 288); g.fill();
  g.fillStyle = '#3f8a46'; g.fillRect(0, 128, 512, 160);
  g.fillStyle = '#6fc46b';
  g.beginPath(); g.moveTo(236, 132); g.lineTo(276, 132); g.lineTo(430, 288); g.lineTo(82, 288); g.fill();
  g.fillStyle = '#8fe08a'; g.beginPath(); g.ellipse(256, 136, 34, 6, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#e8d9a0'; g.beginPath(); g.ellipse(318, 142, 16, 4, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; g.fillRect(255, 108, 2, 28);
  g.fillStyle = '#ff4d5e'; g.beginPath(); g.moveTo(257, 108); g.lineTo(272, 113); g.lineTo(257, 118); g.fill();
  for (const [x, y, s] of [[60, 126, 16], [120, 122, 20], [400, 124, 18], [460, 128, 14], [180, 127, 10], [350, 128, 10]]) {
    g.fillStyle = '#2f6e3a'; g.beginPath(); g.moveTo(x, y - s * 1.6); g.lineTo(x + s * 0.7, y); g.lineTo(x - s * 0.7, y); g.fill();
  }
  g.fillStyle = 'rgba(10, 16, 24, 0.7)'; g.fillRect(12, 12, 150, 44);
  g.fillStyle = '#ffffff'; g.font = '800 20px system-ui, sans-serif'; g.fillText('HOLE 1 · PAR 4', 22, 41);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildGolfRoom(store, ROOM, EXIT) {
  const { w, d, h } = ROOM;
  const Lo = GOLF_LAYOUT;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#17191e');
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f9c, 1.25), new THREE.AmbientLight(0xdfe8ff, 0.45));
  const lamp = new THREE.PointLight(0xfff4e0, 14, 22);
  lamp.position.set(2, h - 0.4, 2.5);
  scene.add(lamp);
  const colliders = [];
  const block = (x, z, sx, sz) => colliders.push({ p: [[x - sx / 2, z - sz / 2], [x + sx / 2, z - sz / 2], [x + sx / 2, z + sz / 2], [x - sx / 2, z + sz / 2]] });
  const b = new Batch();

  // A dark room so the screens glow: carpet, charcoal walls, a black ceiling.
  b.add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), C.floor, 0, 0, 0);
  b.box(w - 0.6, 0.006, 3.4, 0, 0.003, 3.6, C.carpet);
  b.add(new THREE.PlaneGeometry(w, h), C.wall, 0, h / 2, -d / 2);
  b.add(new THREE.PlaneGeometry(d, h), C.wall, -w / 2, h / 2, 0, { ry: Math.PI / 2 });
  b.add(new THREE.PlaneGeometry(d, h), C.wall, w / 2, h / 2, 0, { ry: -Math.PI / 2 });
  b.add(new THREE.PlaneGeometry(w, h), C.wall, 0, h / 2, d / 2, { ry: Math.PI });
  b.add(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), C.ceiling, 0, h, 0);
  b.box(w - 1, 0.04, 0.1, 0, h - 0.03, 1.6, C.strip, { basic: true });

  // The bays: screen frame, mat with a tee, a net wall either side, a sofa
  // and a low table behind, a golf bag by the wall.
  const tex = screenTexture();
  const screenMat = new THREE.MeshBasicMaterial({ map: tex });
  const SW = BAY_W - 0.5, SH = SW * (288 / 512);
  Lo.bays.forEach((bay, i) => {
    const x = bay.x;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), screenMat);
    scr.position.set(x, 0.35 + SH / 2, -d / 2 + 0.05);
    scene.add(scr);
    b.box(SW + 0.2, 0.1, 0.08, x, 0.3, -d / 2 + 0.06, C.frame);
    b.box(SW + 0.2, 0.1, 0.08, x, 0.4 + SH, -d / 2 + 0.06, C.frame);
    // The mat: turf on a low deck, a white tee peg and ball.
    b.box(2.2, 0.08, 2.2, x, 0.04, bay.z, C.matEdge);
    b.box(1.9, 0.02, 1.9, x, 0.09, bay.z, C.mat);
    b.add(new THREE.SphereGeometry(0.045, 10, 8), C.tee, x + 0.45, 0.15, bay.z - 0.2);
    b.add(new THREE.CylinderGeometry(0.012, 0.012, 0.06, 6), C.tee, x + 0.45, 0.12, bay.z - 0.2);
    // Sofa and table.
    const sz = 1.1;
    b.box(2.4, 0.42, 0.8, x, 0.21, sz, C.sofa);
    b.box(2.4, 0.5, 0.2, x, 0.62, sz + 0.4, C.sofa);
    b.box(2.3, 0.08, 0.7, x, 0.46, sz - 0.03, C.sofaSeat);
    block(x, sz + 0.1, 2.5, 1.1);
    b.box(1, 0.36, 0.5, x, 0.18, sz - 1, C.table);
    block(x, sz - 1, 1.1, 0.6);
    // A golf bag with club heads sticking out.
    const bx = x - BAY_W / 2 + 0.45, bz = -1;
    b.add(new THREE.CylinderGeometry(0.16, 0.14, 0.9, 12), i % 2 ? '#2f5aa8' : C.bag, bx, 0.45, bz);
    for (const [dx, dz] of [[-0.06, 0], [0.06, 0.04], [0, -0.06]]) b.box(0.03, 0.3, 0.03, bx + dx, 1.02, bz + dz, C.club);
    block(bx, bz, 0.4, 0.4);
  });
  // Net walls between the bays, from the screen wall back past the mats.
  for (let k = -2; k <= 2; k++) {
    const x = Math.max(-w / 2 + 0.06, Math.min(w / 2 - 0.06, k * BAY_W));
    b.box(0.06, h - 0.4, 5.2, x, (h - 0.4) / 2, -d / 2 + 2.6, C.net);
    if (Math.abs(k) < 2) block(x, -d / 2 + 2.6, 0.2, 5.2);
  }

  // The front desk by the door, and the door.
  b.box(2.6, COUNTER_H - 0.05, 0.7, Lo.desk.x, (COUNTER_H - 0.05) / 2, Lo.desk.z, C.desk);
  b.box(2.7, 0.05, 0.8, Lo.desk.x, COUNTER_H - 0.025, Lo.desk.z, C.deskTop);
  block(Lo.desk.x, Lo.desk.z, 2.7, 0.8);
  b.add(new THREE.PlaneGeometry(2, 2.4), '#cfd8e3', EXIT.x, 1.2, d / 2 - 0.03, { ry: Math.PI });
  b.flush(scene);

  // The sign on the back wall.
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#17191e'; g.fillRect(0, 0, 1024, 160);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#7fe3a0'; g.font = '900 64px system-ui, sans-serif'; g.fillText('MODU SCREEN GOLF', 512, 62, 980);
  g.fillStyle = '#ffffff'; g.font = '700 38px system-ui, sans-serif'; g.fillText('모두 스크린골프 · 9 HOLES', 512, 124, 980);
  const signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.875), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.position.set(-3, 3.1, d / 2 - 0.04);
  sign.rotation.y = Math.PI;
  scene.add(sign);
  scene.traverse((o) => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });

  // The regulars: one at each taken mat, a friend watching from each sofa.
  const visitors = [];
  for (const bay of Lo.bays.filter((q) => q.taken)) {
    visitors.push({ x: bay.x, z: bay.z, ry: Math.PI });
    visitors.push({ x: bay.x + 0.9, z: 0.2, ry: Math.PI });
  }
  for (const v of visitors) block(v.x, v.z, 0.6, 0.6);
  return {
    scene, products: [], colliders, turntable: null, room: ROOM, exit: EXIT, seats: [],
    clerk: { x: Lo.desk.x, z: Lo.desk.z - 0.9, ry: 0 }, // behind the desk, facing the door
    stations: { visitors, golfBays: Lo.bays.filter((q) => !q.taken) },
    dispose() { tex.dispose(); signTex.dispose(); },
  };
}
