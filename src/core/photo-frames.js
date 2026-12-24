// Frames for the photos of my album (Yozi 2026-12-24): bought empty at
// Gangnam's meMODUry Camera (plain wood) or Sinchon's Snap Frame Photo
// (pretty borders), then a photo of the album is put in and the framed
// photo stands on a table or hangs on a wall at home. The photo can be
// changed or taken out again; the frame is kept.
//
// An empty frame is a home piece like any other bought one (its id is its
// item's). A framed photo is a piece of its own, made on demand:
//   'cf:<frame id>:<owner uuid>:<file uuid>'
// names the frame and where the picture is in the 'photos' storage bucket
// (core/camera-lab.js), so a visitor's game can draw it from the layout
// alone. Which photos I have framed is kept in mk.camFrames (in the save).
import * as THREE from 'three';

const NAMES = {
  desk: { en: 'Desk photo frame', ko: '탁상 액자', ja: '卓上フォトフレーム', zh: '桌面相框' },
  wall: { en: 'Wall photo frame', ko: '벽걸이 액자 (중)', ja: '壁掛けフォトフレーム（中）', zh: '挂墙相框（中）' },
  big: { en: 'Large wall photo frame', ko: '벽걸이 액자 (대)', ja: '壁掛けフォトフレーム（大）', zh: '挂墙相框（大）' },
};
const DECO = { en: ' (ribbon)', ko: ' · 리본 테두리', ja: '（リボン）', zh: '（蝴蝶结）' };
const nameOf = (size, deco) => Object.fromEntries(Object.entries(NAMES[size]).map(([l, v]) => [l, v + (deco ? DECO[l] : '')]));
// [size, picture width (m; 4:3), price]
const SIZES = [['desk', 0.3, 10000], ['wall', 0.56, 30000], ['big', 1.0, 80000]];
export const FRAMES = SIZES.flatMap(([size, w, price]) => [false, true].map((deco) => ({
  id: `fr-${size}${deco ? '-deco' : ''}`, size, deco, w, h: w * 0.75, price, wall: size !== 'desk', name: nameOf(size, deco),
})));
const BY_ID = new Map(FRAMES.map((f) => [f.id, f]));
export const FRAME_IDS = FRAMES.map((f) => [f.id, '🖼️', f.name]); // (core/inventory.js: things to own)

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const FRAMED_RE = new RegExp(`^cf:(fr-[a-z-]+):(${UUID}):(${UUID})$`);
export const framedId = (frame, owner, file) => `cf:${frame}:${owner}:${file}`;
// { frame, owner, file, key } of a framed photo's piece id, or null.
export function parseFramed(id) {
  const m = typeof id === 'string' && FRAMED_RE.exec(id);
  return m && BY_ID.has(m[1]) ? { frame: m[1], owner: m[2], file: m[3], key: m[2] + '/' + m[3] } : null;
}
// The frame a piece is (empty or with a photo), or null.
export const frameOf = (id) => (BY_ID.has(id) ? id : parseFramed(id)?.frame || null);
export const isDeskFrame = (id) => BY_ID.get(frameOf(id))?.size === 'desk';

// ---------- How they look ----------
const WOOD = '#7a4f2e', WOOD_DARK = '#6a4226', PAPER = '#fbf8f1', PINK = '#f4bfd0', PINK_DARK = '#e39ab4', PEARL = '#fffaf2', GOLD = '#e8c15a';
let bead = null;
// The frame's face, upright, centred on (0, 0), its back at z = 0.
// box(g, …), pic: the picture's material.
function face(g, f, box, mat, pic) {
  const b = Math.max(0.035, f.w * 0.09), W = f.w + b * 2, H = f.h + b * 2, D = f.wall ? 0.04 : 0.03;
  box(g, W, H, D, 0, 0, D / 2, f.deco ? PINK : WOOD);
  box(g, f.w + b * 0.7, f.h + b * 0.7, 0.004, 0, 0, D + 0.002, PAPER); // the white mat round the print
  const p = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), pic);
  p.position.set(0, 0, D + 0.006);
  g.add(p);
  if (!f.deco) { // a plain moulding: a darker inner lip
    for (const s of [-1, 1]) {
      box(g, W, b * 0.28, 0.008, 0, s * (H / 2 - b * 0.14), D + 0.004, WOOD_DARK);
      box(g, b * 0.28, H, 0.008, s * (W / 2 - b * 0.14), 0, D + 0.004, WOOD_DARK);
    }
    return [W, H, D];
  }
  // Pretty: a row of pearls round the frame, a ribbon bow on top, a gold heart at each lower corner.
  const r = b * 0.2, step = r * 2.6, nx = Math.max(3, Math.round((W - b) / step)), ny = Math.max(2, Math.round((H - b) / step));
  bead ||= new THREE.SphereGeometry(1, 8, 6);
  const pearls = new THREE.InstancedMesh(bead, mat(PEARL), (nx + ny) * 2);
  const m4 = new THREE.Matrix4();
  let k = 0;
  const put = (x, y) => { m4.makeScale(r, r, r * 0.7).setPosition(x, y, D + r * 0.5); pearls.setMatrixAt(k++, m4); };
  for (let i = 0; i < nx; i++) { const x = -W / 2 + b / 2 + ((W - b) * (i + 0.5)) / nx; put(x, H / 2 - b / 2); put(x, -H / 2 + b / 2); }
  for (let i = 0; i < ny; i++) { const y = -H / 2 + b / 2 + ((H - b) * (i + 0.5)) / ny; put(-W / 2 + b / 2, y); put(W / 2 - b / 2, y); }
  g.add(pearls);
  const bw = b * 1.5;
  for (const s of [-1, 1]) box(g, bw, bw * 0.6, 0.02, s * bw * 0.55, H / 2 + bw * 0.12, D, PINK_DARK).rotation.z = s * 0.35; // the bow's loops
  box(g, bw * 0.36, bw * 0.42, 0.028, 0, H / 2 + bw * 0.1, D, GOLD); // its knot
  for (const s of [-1, 1]) box(g, b * 0.5, b * 0.5, 0.012, s * (W / 2 - b / 2), -H / 2 + b / 2, D + 0.004, GOLD).rotation.z = Math.PI / 4;
  return [W, H, D];
}
// A piece's { size, build } for frame f holding the picture of material pic.
function shape(f, box, mat, pic) {
  const b = Math.max(0.035, f.w * 0.09), W = f.w + b * 2, H = f.h + b * 2;
  if (f.wall) {
    // Built with its lower edge at y = 0 and its back to -z (core/tv-pieces.js hangOnWall puts it on a wall).
    return { size: [W + 0.04, 0.1], build(g) { const a = new THREE.Group(); a.position.set(0, H / 2, -0.05); g.add(a); face(a, f, box, mat, pic()); } };
  }
  return { size: [W + 0.04, 0.24], build(g) { // on a little stand, leaning back
    const a = new THREE.Group();
    a.position.set(0, H / 2 + 0.03, 0.02);
    a.rotation.x = -0.14;
    g.add(a);
    face(a, f, box, mat, pic());
    box(g, 0.04, H * 0.95, 0.03, 0, H / 2, -0.07, f.deco ? PINK_DARK : WOOD).rotation.x = 0.35;
    box(g, W * 0.85, 0.02, 0.07, 0, 0.01, 0.03, f.deco ? PINK_DARK : WOOD_DARK);
  } };
}
// The empty frames, as core/furniture.js's own pieces.
export const framePieces = (box, mat) => FRAMES.map((f) => ({
  id: f.id, emoji: '🖼️', item: f.id, name: f.name, ...(f.wall && { wall: true }), ...shape(f, box, mat, () => mat('#e9e4d8')),
}));
// A framed photo's piece (id: 'cf:…'), or null. photoMat(key): the picture's material.
export function framedPiece(id, box, mat, photoMat) {
  const p = parseFramed(id);
  if (!p) return null;
  const f = BY_ID.get(p.frame);
  return { id, emoji: '🖼️', name: f.name, photo: p.key, frame: f.id, ...(f.wall && { wall: true }), ...shape(f, box, mat, () => photoMat(p.key)) };
}

// ---------- Which photos I have framed ----------
export const FRAMED_KEY = 'mk.camFrames';
const MAX_FRAMED = 40;
export class FramedStore {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    let raw = [];
    try { raw = JSON.parse(storage?.getItem(FRAMED_KEY) || '[]'); } catch { /* broken save */ }
    this.ids = [...new Set((Array.isArray(raw) ? raw : []).filter((id) => parseFramed(id)))].slice(0, MAX_FRAMED);
  }
  _save() { try { this.storage?.setItem(FRAMED_KEY, JSON.stringify(this.ids)); } catch { /* storage full */ } }
  all() { return this.ids.slice(); }
  has(id) { return this.ids.includes(id); }
  // How many of a frame hold a photo.
  used(frame) { return this.ids.filter((id) => parseFramed(id).frame === frame).length; }
  of(key) { return this.ids.filter((id) => parseFramed(id).key === key); } // the frames a picture is in
  // Put a photo in a frame I own `owned` of. → the piece's id, or null
  // (no free frame of that kind, or this photo is in one already).
  add(frame, owner, file, owned) {
    const id = framedId(frame, owner, file);
    if (!parseFramed(id) || this.has(id) || this.used(frame) >= owned || this.ids.length >= MAX_FRAMED) return null;
    this.ids.push(id);
    this._save();
    return id;
  }
  // Another photo into the frame that held `old`. → the new id, or null.
  swap(old, owner, file) {
    const p = parseFramed(old), id = p && framedId(p.frame, owner, file), i = this.ids.indexOf(old);
    if (i < 0 || !parseFramed(id) || this.has(id)) return null;
    this.ids[i] = id;
    this._save();
    return id;
  }
  remove(id) {
    const n = this.ids.length;
    this.ids = this.ids.filter((x) => x !== id);
    if (this.ids.length !== n) this._save();
    return this.ids.length !== n;
  }
  // Frames sold on or lost: no more photos in a kind than frames owned.
  trim(owned) {
    const seen = {};
    const keep = this.ids.filter((id) => { const f = parseFramed(id).frame; return (seen[f] = (seen[f] || 0) + 1) <= owned(f); });
    if (keep.length !== this.ids.length) { this.ids = keep; this._save(); }
  }
}
