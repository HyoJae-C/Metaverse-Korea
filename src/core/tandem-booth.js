// Seoul Forest's tandem bike rental, the kiosk and its parked bikes (in its
// room: core/seoul-forest-room.js; renting: game/tandem-rental.js).
import * as THREE from 'three';
import { makeTandem } from './bikes.js';
import { mergeStatic } from './merge-static.js';

const COLORS = ['#e0604d', '#3f8fd2', '#f2b632'];

function signTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = '#2f7d4f'; x.fillRect(0, 0, 512, 160);
  x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 144);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 60px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
  x.fillText('🚲 2인 자전거 대여', 256, 64, 470);
  x.font = '600 28px system-ui, sans-serif';
  x.fillText('Tandem Bike Rental', 256, 124);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The booth: a small green kiosk with a counter at its front (+z) and the
// bikes parked in a row beside it. In its own metres, front towards +z.
export function makeBooth() {
  const g = new THREE.Group();
  const mats = {};
  const m = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const box = (sx, sy, sz, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m(c)); b.position.set(x, y, z); g.add(b); return b; };
  box(2.4, 2.1, 1.8, 0, 1.05, 0, '#f4f1e8'); // walls
  box(2.8, 0.18, 2.3, 0, 2.2, 0.1, '#2f7d4f'); // roof
  box(2.4, 0.12, 0.45, 0, 0.95, 1.1, '#8a6446'); // counter
  box(1.8, 0.8, 0.04, 0, 1.55, 0.91, '#bfe3ff'); // window
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshBasicMaterial({ map: signTexture() }));
  sign.position.set(0, 2.75, 0.95);
  g.add(sign);
  for (const px of [-1.15, 1.15]) box(0.08, 0.5, 0.08, px, 2.5, 0.93, '#2f7d4f'); // the sign's posts
  COLORS.forEach((c, i) => {
    const b = makeTandem(c, true);
    b.position.set(2.2 + i * 0.9, 0, 0.2);
    g.add(b);
  });
  mergeStatic(g, [sign]);
  return g;
}
