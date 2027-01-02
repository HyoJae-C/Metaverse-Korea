// The Han River ramen corner: a wall of ramyeon packs, a counter and two
// machines that boil a foil pot by themselves. The home piece
// (core/furniture-fun.js 'f-ramen') and the one beside the DAILY MART of
// every Han River park (core/park.js, core/han-park.js) are the same thing
// (Yozi 2027-01-03), and the cooking panel shows its machine (ui/ramen-pot.js).
import * as THREE from 'three';
import { assemble, pack, pic, pipe } from './piece-kit.js';

const STEEL = '#b9bec4', IRON = '#2b2a2d', BLUE = '#2f6fb0', CREAM = '#f4f1ea', YELLOW = '#ffd23f';
export const CORNER = { w: 1.8, d: 0.72 }; // the counter and its wall (the home piece's stools stand in front)
export const COOKERS = [-0.45, 0.45]; // where the two machines are, along the counter

// Every label of the corner on one picture: the sign, six packs, a timer.
const PACKS = [['#d8321f', '매운맛'], ['#f08a1d', '순한맛'], ['#23242a', '짜장'], ['#2f8f5a', '해물'], ['#e0a91e', '치즈'], ['#8a3fa0', '김치']];
const labels = () => pic('ramen-corner', 512, 256, (c) => {
  const font = (px) => { c.font = `900 ${px}px "Black Han Sans","Noto Sans KR","Noto Sans CJK KR",sans-serif`; };
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = YELLOW; c.fillRect(0, 0, 512, 102);
  c.fillStyle = '#c9321f'; font(66); c.fillText('모두 한강라면', 256, 54);
  PACKS.forEach(([col, name], i) => {
    const x = i * 80;
    c.fillStyle = col; c.fillRect(x, 104, 80, 104);
    c.fillStyle = '#fff'; font(22); c.fillText(name, x + 40, 130);
    c.fillStyle = '#fff3d8'; c.beginPath(); c.ellipse(x + 40, 176, 30, 20, 0, 0, 7); c.fill();
    c.strokeStyle = '#e8a13a'; c.lineWidth = 4;
    for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(x + 40, 176, 5 + k * 5, 0, 5); c.stroke(); }
  });
  c.fillStyle = '#16211c'; c.fillRect(0, 210, 120, 46);
  c.fillStyle = '#ff5a3a'; font(36); c.fillText('03:20', 60, 235);
});
function cut(w, h, x, y, pw, ph) { // a card showing that part of the picture
  const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i) * pw) / 512, 1 - (y + (1 - uv.getY(i)) * ph) / 256);
  return g;
}

// One machine standing at (x, y, z): the hot plate, its panel and the tap.
export function cooker(part, box, x, y, z, timer = null) {
  box(0.5, 0.07, 0.4, x, y + 0.035, z, STEEL);
  part(new THREE.CylinderGeometry(0.16, 0.16, 0.012, 28), IRON, x, y + 0.075, z + 0.04);
  box(0.5, 0.2, 0.06, x, y + 0.163, z - 0.22, '#8f969d');
  if (timer) part(cut(0.27, 0.1, 0, 210, 120, 46), timer, x - 0.03, y + 0.178, z - 0.185);
  part(pipe([[x + 0.2, y + 0.25, z - 0.22], [x + 0.2, y + 0.3, z - 0.18], [x + 0.12, y + 0.3, z - 0.06], [x + 0.1, y + 0.25, z - 0.04]], 0.014, 16), STEEL);
}
// The foil pot, its bottom at y.
export function foilPot(part, x, y, z) {
  part(new THREE.CylinderGeometry(0.17, 0.13, 0.09, 24, 1, true), new THREE.MeshLambertMaterial({ color: '#dfe3e6', side: THREE.DoubleSide }), x, y + 0.045, z);
  part(new THREE.TorusGeometry(0.172, 0.012, 6, 28).rotateX(Math.PI / 2), '#eef0f2', x, y + 0.09, z);
}
// Cooked noodles, an egg and spring onion, lying on soup at height y.
export function noodles(part, x, y, z, { egg = true } = {}) {
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7, r = 0.04 + (i % 3) * 0.03;
    part(new THREE.TorusGeometry(0.045, 0.009, 5, 14).rotateX(Math.PI / 2 + 0.25 * Math.sin(i)), '#f4cf6a', x + Math.cos(a) * r, y + 0.01, z + Math.sin(a) * r);
  }
  if (egg) { part(new THREE.SphereGeometry(0.045, 14, 10).scale(1, 0.45, 1), '#fff8ea', x + 0.03, y + 0.025, z + 0.04); part(new THREE.SphereGeometry(0.022, 12, 8), '#f7a21b', x + 0.03, y + 0.04, z + 0.04); }
  for (let i = 0; i < 5; i++) part(new THREE.TorusGeometry(0.011, 0.005, 5, 8).rotateX(Math.PI / 2), '#4f9a47', x - 0.09 + (i % 3) * 0.03, y + 0.026, z - 0.04 + i * 0.022);
}

// The whole corner, its back at z -0.62 and its counter's front at +0.09.
// sign: its own Korean sign (the parks hang their own, translated).
export function drawCorner(part, box, { sign = true } = {}) {
  const sheet = new THREE.MeshLambertMaterial({ map: labels() }), lit = new THREE.MeshBasicMaterial({ map: labels() });
  box(1.72, 1.95, 0.05, 0, 0.975, -0.59, BLUE);
  for (const s of [-1, 1]) box(0.05, 1.96, 0.32, s * 0.88, 0.98, -0.46, CREAM);
  box(1.708, 0.36, 0.25, 0, 1.77, -0.44, '#c9321f');
  if (sign) part(cut(1.66, 0.33, 0, 0, 512, 102), lit, 0, 1.77, -0.31);
  for (const [j, y] of [1.07, 1.36].entries()) {
    box(1.709, 0.03, 0.26, 0, y - 0.015, -0.45, CREAM);
    for (let i = 0; i < 9; i++) for (const z of [-0.4, -0.5]) {
      const x = -0.72 + i * 0.18, k = (i + j * 2) % 6;
      const b = part(new THREE.BoxGeometry(0.15, 0.2, 0.04), PACKS[k][0], x, y + 0.105, z); b.rotation.x = -0.12;
      if (z > -0.45) { const f = part(cut(0.15, 0.2, k * 80, 104, 80, 104), sheet, x, y + 0.105 + 0.0027, z + 0.0222); f.rotation.x = -0.12; }
    }
  }
  box(1.71, 0.045, 0.66, 0, 0.7, -0.24, CREAM); // the counter
  box(1.64, 0.67, 0.5, 0, 0.336, -0.3, BLUE);
  box(1.65, 0.06, 0.51, 0, 0.56, -0.3, YELLOW);
  for (const x of COOKERS) {
    cooker(part, box, x, 0.7225, -0.18, lit);
    foilPot(part, x, 0.805, -0.14);
    part(new THREE.CylinderGeometry(0.16, 0.15, 0.012, 24), '#d2542a', x, 0.872, -0.14);
    noodles(part, x, 0.876, -0.14);
    for (const k of [0, 0.022]) part(new THREE.CylinderGeometry(0.006, 0.004, 0.24, 6), '#d9b487', x + 0.29 + k, 0.73, 0.0).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 2; i++) part(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 14), i ? '#f2912a' : '#3f9a5c', -0.05 + i * 0.1, 0.788, -0.32);
}
// For a park: the corner in a few meshes, without stools or its own sign.
export function parkCorner() {
  const g = assemble((_, part, box) => drawCorner(part, box, { sign: false }));
  pack(g);
  return g;
}
