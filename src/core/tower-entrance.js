// Modu Sky's entrance at the foot of Modu Tower (core/haneul.js): a tall
// stone portal on the tower's east face, the way the real tower's grand
// doors look (Yozi 2026-12-06 sent a photo: a two-step marble frame, a tall
// gridded glass front with glass double doors, the name in dark letters on
// the stone, a potted fir each side). Our own name and design. In the
// Christmas weeks the firs wear baubles and a wreath hangs on the glass.
// The pieces are boxes in one mesh (a colour each) and the name board.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { farFree } from './far-textures.js';

// The tower's east face is at x = FACE (its half width at the foot); the
// door ring stands RING m out from it (stores.json "modu-sky", front 'landmark').
export const ENTRANCE = { face: 15.6, w: 7.4, h: 9.6, ring: 2.2 };
const XMAS = (ms) => { const d = new Date(ms + 9 * 3600e3), m = d.getUTCMonth() + 1, day = d.getUTCDate(); return m === 12 || (m === 1 && day <= 6); };
export const entranceDressed = (ms = Date.now()) => XMAS(ms);

function nameTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#e7e3dc'; x.fillRect(0, 0, 512, 64);
  x.fillStyle = '#23262d';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '600 40px Georgia, "Times New Roman", serif';
  x.fillText('M O D U   S K Y', 256, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return farFree(tex);
}

// g: the tower's group (its foot at y 0, the east face along +x).
export function addTowerEntrance(g, ms = Date.now()) {
  const E = ENTRANCE, X = E.face, hw = E.w / 2;
  const lists = {};
  const box = (c, sx, sy, sz, x, y, z) => (lists[c] ||= []).push(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z));
  const add = (c, geo) => (lists[c] ||= []).push(geo);
  // The outer frame: light marble pillars and a deep lintel, out from the glass.
  for (const s of [1, -1]) box('stone', 1.3, E.h, 0.9, X + 0.45, E.h / 2, s * (hw - 0.45));
  box('stone', 1.3, 1.2, E.w, X + 0.45, E.h - 0.6, 0);
  // The inner step: a greyer marble band round the glass.
  for (const s of [1, -1]) box('vein', 0.9, E.h - 1.2, 0.45, X + 0.35, (E.h - 1.2) / 2, s * (hw - 1.12));
  box('vein', 0.9, 0.4, E.w - 1.8, X + 0.35, E.h - 1.4, 0);
  // The glass front, set back in the frame, its gridded bars and the doors.
  const gw = E.w - 2.7, gh = E.h - 1.6, gx = X + 0.4; // (in front of the tower's belt at 6 m, 0.3 m out)
  box('glass', 0.06, gh, gw, gx, gh / 2, 0);
  for (const z of [-gw / 4, 0, gw / 4]) box('metal', 0.1, gh, 0.07, gx + 0.05, gh / 2, z);
  for (const y of [2.55, 2.75, 4.3, 5.85]) box('metal', 0.1, y === 2.75 ? 0.06 : 0.1, gw, gx + 0.05, y, 0);
  for (const s of [1, -1]) { // the double doors: a frame, a long pull handle each
    box('metal', 0.12, 2.5, 0.08, gx + 0.07, 1.25, s * gw / 4 - s * 0.04);
    box('gold', 0.08, 1.0, 0.05, gx + 0.14, 1.25, s * 0.18);
  }
  box('metal', 0.12, 0.08, gw / 2, gx + 0.07, 0.04, 0);
  // The step and the stone floor before the doors.
  box('stone', 2.4, 0.12, E.w + 0.8, X + 1.2, 0.06, 0);
  box('vein', 0.06, 0.13, E.w + 0.8, X + 2.4, 0.065, 0);
  // A potted fir each side of the portal.
  const tree = [];
  for (const s of [1, -1]) {
    const z = s * (hw + 1.0), x = X + 0.9;
    add('pot', new THREE.CylinderGeometry(0.55, 0.45, 0.8, 12).translate(x, 0.4, z));
    tree.push(new THREE.ConeGeometry(0.95, 1.9, 9).translate(x, 1.75, z), new THREE.ConeGeometry(0.7, 1.5, 9).translate(x, 2.75, z), new THREE.ConeGeometry(0.42, 1.0, 9).translate(x, 3.55, z));
  }
  lists.fir = tree;
  if (entranceDressed(ms)) {
    // Baubles round the firs, gold and red, and a wreath on the glass with a red bow.
    for (const s of [1, -1]) for (let i = 0; i < 14; i++) {
      const t = i / 14, y = 1.1 + t * 2.6, r = 0.95 - t * 0.68 + 0.05, a = i * 2.4 + s;
      box(i % 2 ? 'gold' : 'red', 0.16, 0.16, 0.16, X + 0.9 + Math.cos(a) * r, y, s * (hw + 1.0) + Math.sin(a) * r);
    }
    add('fir', new THREE.TorusGeometry(0.85, 0.22, 6, 18).rotateY(Math.PI / 2).translate(gx + 0.2, 5.0, 0));
    box('red', 0.1, 0.3, 0.5, gx + 0.4, 4.2, 0);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; box(i % 2 ? 'gold' : 'red', 0.12, 0.12, 0.12, gx + 0.42, 5.0 + Math.sin(a) * 0.85, Math.cos(a) * 0.85); }
  }
  const COLORS = { stone: '#e4e1dc', vein: '#a9adb3', glass: '#d6e6ee', metal: '#5b6068', gold: '#d8b25a', red: '#c8323a', pot: '#6c6a66', fir: '#2f6b3f' };
  const door = new THREE.Group();
  door.name = 'modu-sky-entrance';
  // One mesh, a vertex colour per piece (the tower is seen from far off:
  // the entrance adds two draw calls, this and the name).
  const all = [];
  for (const c in lists) for (const q of lists[c]) {
    const geo = q.index ? q.toNonIndexed() : q;
    if (geo !== q) q.dispose();
    geo.deleteAttribute('uv');
    const col = new THREE.Color(COLORS[c]), n = geo.getAttribute('position').count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [col.r, col.g, col.b]).flat(), 3));
    all.push(geo);
  }
  const merged = mergeGeometries(all);
  for (const q of all) q.dispose();
  door.add(new THREE.Mesh(merged, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  // The name on the lintel, facing out.
  const name = new THREE.Mesh(new THREE.PlaneGeometry(E.w - 1.4, 0.8), new THREE.MeshBasicMaterial({ map: globalThis.document ? nameTexture() : null, color: '#ffffff' }));
  name.rotation.y = Math.PI / 2;
  name.position.set(X + 1.11, E.h - 0.6, 0);
  door.add(name);
  g.add(door);
  return door;
}
