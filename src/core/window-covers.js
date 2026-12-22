// Blinds and curtains for the home's windows (Yozi 2026-12-06: the view
// shown or hidden; blinds at Euljiro, pretty curtains in Gangnam). A piece hangs over one of the
// home's two windows (the nearer one: hangOnWindow) and is walked up to to
// open or close, like a lamp. Open is its `off` flag, which rides along in
// the layout, so visitors see it the same. Closed, it covers the pane and
// the window's light on the floor goes (game/home-lights.js).
//
// Each is built with its lower edge at y = 0 and its back to -z, in the
// wall pieces' way (core/tv-pieces.js); its slats or folds are merged, so a
// cover is two or three meshes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The home's windows (core/interior.js draws them so): two, a quarter of the
// room's width either side of the middle of the back wall, their frames
// 2.6 × 1.6 m with the middle 1.9 m up.
export const WINDOW = { w: 2.6, h: 1.6, y: 1.9 };
export const windowsOf = (room) => [-room.w / 4, room.w / 4];
const W = 2.76, H = 1.78, D = 0.14; // a cover: a little wider and higher than the frame
const GAP = 0.13; // its back from the wall (clear of the pane and its middle bar)
export const COVER_Y = WINDOW.y - WINDOW.h / 2 - 0.06; // its lower edge above the floor

// Put a cover over the window nearest to where it is. Changes it.x, it.z,
// it.ry and it.y; → the window's number (0 left, 1 right).
export function hangOnWindow(it, room) {
  const xs = windowsOf(room), n = Math.abs(it.x - xs[0]) <= Math.abs(it.x - xs[1]) ? 0 : 1;
  it.x = xs[n]; it.z = -room.d / 2 + GAP + D / 2; it.ry = 0; it.y = COVER_Y;
  return n;
}
// The window a hung cover is over.
export const windowOf = (it, room) => (Math.abs(it.x - windowsOf(room)[0]) <= Math.abs(it.x - windowsOf(room)[1]) ? 0 : 1);

const mats = {};
const lam = (c, side = THREE.FrontSide) => (mats[c + side] ||= new THREE.MeshLambertMaterial({ color: c, side }));
const at = (geo, x, y, z, rx = 0) => { if (rx) geo.rotateX(rx); return geo.translate(x, y, z); };
const merged = (list) => mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)));
const add = (g, geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; };

// A blind: a head rail, slats all the way down (closed: they overlap, so
// nothing shows through) or gathered under the rail (open), a bottom rail
// and a pull cord.
function blind(g, open, slat, rail) {
  const n = 20, step = (H - 0.14) / n, list = [];
  if (open) list.push(at(new THREE.BoxGeometry(W - 0.08, 0.16, 0.05), 0, H - 0.15, 0)); // the slats in a stack
  else for (let i = 0; i < n; i++) list.push(at(new THREE.BoxGeometry(W - 0.08, step * 1.12, 0.008), 0, H - 0.09 - step * (i + 0.5), 0, 0.3));
  add(g, merged(list), lam(slat));
  const bottom = open ? H - 0.25 : 0.03;
  add(g, merged([at(new THREE.BoxGeometry(W, 0.07, 0.08), 0, H - 0.035, 0), at(new THREE.BoxGeometry(W - 0.06, 0.03, 0.05), 0, bottom, 0),
    at(new THREE.CylinderGeometry(0.004, 0.004, 0.9, 4), W / 2 - 0.1, H - 0.52, 0.045), at(new THREE.CylinderGeometry(0.014, 0.01, 0.05, 6), W / 2 - 0.1, H - 0.99, 0.045)]), lam(rail));
}
// A bamboo blind (bal): thin bamboo strips sewn with four threads, hung flat
// (closed) or rolled up under its rod and tied (open).
function bamboo(g, open, cane, thread) {
  const w = W - 0.1, parts = [], dark = [at(new THREE.CylinderGeometry(0.02, 0.02, W, 8).rotateZ(Math.PI / 2), 0, H - 0.03, 0)];
  if (open) {
    parts.push(at(new THREE.CylinderGeometry(0.08, 0.08, w, 12).rotateZ(Math.PI / 2), 0, H - 0.2, 0.02), at(new THREE.BoxGeometry(w, 0.12, 0.012), 0, H - 0.1, 0));
    for (const x of [-w / 4, w / 4]) dark.push(at(new THREE.TorusGeometry(0.09, 0.008, 4, 12).rotateY(Math.PI / 2), x, H - 0.2, 0.02)); // the ties
  } else {
    parts.push(at(new THREE.BoxGeometry(w, H - 0.08, 0.012), 0, (H - 0.08) / 2 + 0.02, 0));
    for (let i = 0; i < 4; i++) dark.push(at(new THREE.BoxGeometry(0.012, H - 0.08, 0.016), -w / 2 + (w * (i + 0.5)) / 4, (H - 0.08) / 2 + 0.02, 0)); // the threads
    for (let i = 1; i < 12; i++) dark.push(at(new THREE.BoxGeometry(w, 0.006, 0.014), 0, 0.02 + ((H - 0.08) * i) / 12, 0)); // the strips' shadow lines
    dark.push(at(new THREE.CylinderGeometry(0.018, 0.018, w + 0.04, 8).rotateZ(Math.PI / 2), 0, 0.02, 0)); // the weight at the bottom
  }
  add(g, merged(parts), lam(cane));
  add(g, merged(dark), lam(thread));
}
// A length of cloth in folds from x0 to x1, y0 to y1: a plane waved in z.
function cloth(x0, x1, folds, y0 = 0.02, y1 = H - 0.08, z = 0) {
  const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, folds * 6, 1), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(((p.getX(i) / (x1 - x0)) + 0.5) * folds * Math.PI * 2) * 0.035);
  geo.computeVertexNormals();
  return geo.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
}
// Curtains: a rod with two round ends, and two lengths of cloth, drawn
// across (closed) or gathered at the sides with a tie each (open). frill: a
// gathered strip of the same cloth across the top (it stays when open).
function curtain(g, open, cloth1, rod, tie, frill = null) {
  const half = W / 2;
  add(g, merged(open ? [cloth(-half, -half + 0.34, 3), cloth(half - 0.34, half, 3)] : [cloth(-half, -0.01, 7), cloth(0.01, half, 7)]), lam(cloth1, THREE.DoubleSide));
  if (frill) add(g, cloth(-half, half, 16, H - 0.36, H - 0.06, 0.05), lam(frill, THREE.DoubleSide));
  const brass = [at(new THREE.CylinderGeometry(0.016, 0.016, W + 0.16, 8).rotateZ(Math.PI / 2), 0, H - 0.04, 0)];
  for (const s of [-1, 1]) brass.push(at(new THREE.SphereGeometry(0.035, 8, 6), s * (half + 0.09), H - 0.04, 0));
  add(g, merged(brass), lam(rod));
  if (open) add(g, merged([-1, 1].map((s) => at(new THREE.BoxGeometry(0.38, 0.05, 0.1), s * (half - 0.17), 0.75, 0))), lam(tie));
}

const NAMES = {
  'f-blind-white': { en: 'White blind', ko: '화이트 블라인드', ja: '白いブラインド', zh: '白色百叶窗' },
  'f-blind-wood': { en: 'Wooden blind', ko: '우드 블라인드', ja: 'ウッドブラインド', zh: '木百叶窗' },
  'f-blind-bamboo': { en: 'Bamboo blind', ko: '대나무 발', ja: '竹のすだれ', zh: '竹帘' },
  'f-curtain-ivory': { en: 'Ivory linen curtains', ko: '아이보리 린넨 커튼', ja: 'アイボリーのリネンカーテン', zh: '象牙色亚麻窗帘' },
  'f-curtain-rose': { en: 'Rose frill curtains', ko: '로즈 프릴 커튼', ja: 'ローズのフリルカーテン', zh: '玫瑰色荷叶边窗帘' },
  'f-curtain-navy': { en: 'Navy blackout curtains', ko: '네이비 암막 커튼', ja: 'ネイビーの遮光カーテン', zh: '藏青色遮光窗帘' },
};
// [id, emoji, kind, build(g, open)]
const COVERS = [
  ['f-blind-white', '🪟', 'blind', (g, open) => blind(g, open, '#f4f1ea', '#e4dfd4')],
  ['f-blind-wood', '🪟', 'blind', (g, open) => blind(g, open, '#b98a5a', '#8c6440')],
  ['f-blind-bamboo', '🎋', 'blind', (g, open) => bamboo(g, open, '#d9c48c', '#8a6a3a')],
  ['f-curtain-ivory', '🪟', 'curtain', (g, open) => curtain(g, open, '#efe6d2', '#b8933a', '#cdbf9e')],
  ['f-curtain-rose', '🎀', 'curtain', (g, open) => curtain(g, open, '#e8b4bc', '#f4f1ea', '#f6e3e6', '#f3d3d8')],
  ['f-curtain-navy', '🪟', 'curtain', (g, open) => curtain(g, open, '#2f3f63', '#3a3a40', '#c9a24a')],
];
export const COVER_IDS = COVERS.map(([id, emoji]) => [id, emoji, NAMES[id]]);
// The kind of cover a piece is ('blind' or 'curtain'), or null.
export const coverKind = (id) => COVERS.find((c) => c[0] === id)?.[2] || null;
// As core/furniture.js's own pieces: { id, item, size, build(g, { off }) }.
// wall: it turns no way but its wall's; window: it hangs over a window.
export const windowCovers = () => COVERS.map(([id, emoji, kind, make]) => ({
  id, emoji, item: id, size: [W, D], name: NAMES[id], wall: true, window: kind,
  build(g, { off = false } = {}) { make(g, off); },
}));
