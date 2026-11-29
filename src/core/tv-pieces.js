// Big flat TVs for the home (Yozi 2026-11-29: three bigger sizes; stand or
// wall-mounted, picked when you buy one; ₩50,000 later for an installer to
// change it). Sold at Teheran TV Gallery, by the appliance mart in Gangnam.
//
// One thing to own per size ('f-tv-55'); how it is mounted is kept apart, in
// mk.tvMount (an mk.* key: it rides in the account save). Each size is two
// pieces in the Decorate catalogue, the stand one and the wall one, and only
// the one that matches the mount shows. A wall TV hangs on the back or a
// side wall (hangOnWall), above the floor, so a low cabinet can stand under it.
// Every TV's picture is a mesh marked userData.screen: game/tv.js puts the
// news on it when the TV is switched on.
import * as THREE from 'three';

// [inventory id, inches, picture width, picture height (m)]: real 16:9
// screens, measured on the diagonal (home furniture is real size, not 1/4).
// Yozi 2026-11-30: 55, 70 and 98 inches (first 55, 65, 85). The ids stay as
// first sold, so a TV already bought keeps its receipt and becomes the new size.
export const TV_SIZES = [['f-tv-55', 55, 1.22, 0.69], ['f-tv-65', 70, 1.55, 0.87], ['f-tv-85', 98, 2.17, 1.22]];
const BIGGEST = TV_SIZES.at(-1)[1];
export const TV_IDS = TV_SIZES.map(([id]) => id);
export const TV_SWAP_FEE = 50000; // the installer's visit (₩)
export const WALL_Y = 0.8; // a wall TV's lower edge above the floor (the people here are 1.2 m tall; a low cabinet still fits under it)
const WALL_D = 0.2, WALL_GAP = 0.03; // a wall piece's depth, and how far its back is from the wall (clear of the windows)
export const wallId = (id) => id + '-wall';

const NAMES = {
  stand: { en: '{n}-inch TV on a stand', ko: '{n}인치 TV (스탠드형)', ja: '{n}インチテレビ（スタンド）', zh: '{n}英寸电视（座式）' },
  wall: { en: '{n}-inch TV on the wall', ko: '{n}인치 TV (벽걸이형)', ja: '{n}インチテレビ（壁掛け）', zh: '{n}英寸电视（壁挂）' },
};
const nameOf = (kind, n) => Object.fromEntries(Object.entries(NAMES[kind]).map(([k, v]) => [k, v.replace('{n}', n)]));

const dark = new THREE.MeshBasicMaterial({ color: '#0d0f14' }); // a screen that is off
// The panel: a thin black body with the picture 3 mm in front of it.
function panel(part, box, w, h, y, z) {
  box(w + 0.03, h + 0.03, 0.04, 0, y + h / 2 + 0.015, z, '#1b1c21');
  part(new THREE.PlaneGeometry(w, h), dark, 0, y + h / 2 + 0.015, z + 0.023).userData.screen = true;
}
// The cabinet under a stand TV: [top, body, legs].
const CABINET = { 55: ['#e9dcc4', '#f6f1e8', '#b89468'], 70: ['#7a5236', '#8c6244', '#3a2a20'], 98: ['#2a2c33', '#383b44', '#9aa0a8'] };

// The stand ones, in core/furniture-shop.js's format:
// [id, emoji, footprint [w, d], seat, name, build(g, part, box, glow)].
export const TVS = TV_SIZES.map(([id, n, w, h]) => [id, '📺', [w + 0.3, 0.42], false, nameOf('stand', n), (g, part, box, glow) => {
  const [top, body, legs] = CABINET[n], cw = w + 0.3;
  box(cw, 0.3, 0.4, 0, 0.27, 0, body); // a low cabinet
  box(cw + 0.02, 0.025, 0.42, 0, 0.432, 0, top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.04, 0.12, 0.04, sx * (cw / 2 - 0.08), 0.06, sz * 0.15, legs);
  for (const sx of [-1, 1]) box(cw / 2 - 0.04, 0.24, 0.006, sx * cw / 4, 0.27, 0.203, top); // two doors
  for (const sx of [-1, 1]) box(0.3, 0.02, 0.18, sx * w * 0.3, 0.455, -0.04, '#1b1c21'); // the TV's feet
  for (const sx of [-1, 1]) box(0.03, 0.06, 0.03, sx * w * 0.3, 0.49, -0.06, '#1b1c21');
  panel(part, box, w, h, 0.5, -0.06);
  box(0.02, 0.008, 0.004, w / 2 - 0.05, 0.512, -0.037, glow('#ff5a4a')); // the standby light
  if (n === BIGGEST) box(w * 0.55, 0.06, 0.08, 0, 0.475, 0.1, '#1b1c21'); // a soundbar
}]);

// The wall ones, as furniture.js's own pieces ({ id, item, size, build }):
// the same thing to own, hung up. Built with its lower edge at y = 0 and its
// back to -z; hangOnWall lifts it and puts it against a wall.
export const wallTvs = (part, box, glow) => TV_SIZES.map(([id, n, w, h]) => ({
  id: wallId(id), emoji: '📺', item: id, size: [w + 0.04, WALL_D], name: nameOf('wall', n), tv: true, mount: 'wall', wall: true,
  build(g) {
    const b = (...a) => box(g, ...a);
    b(0.4, 0.3, 0.05, 0, h / 2, -WALL_D / 2 + 0.025, '#2a2c33'); // the bracket
    panel((geo, m, x, y, z) => part(g, geo, m, x, y, z), b, w, h, 0, -WALL_D / 2 + 0.07);
    b(0.02, 0.008, 0.004, w / 2 - 0.05, 0.012, -WALL_D / 2 + 0.093, glow('#ff5a4a'));
    if (n === BIGGEST) b(w * 0.55, 0.06, 0.07, 0, -0.1, -WALL_D / 2 + 0.035, '#1b1c21'); // a soundbar under it
  },
}));

// How each TV I own is mounted: { 'f-tv-55': 'wall' } (not there: stand).
const KEY = 'mk.tvMount';
const read = (storage) => { try { const v = JSON.parse(storage.getItem(KEY) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
export const tvMount = (id, storage = globalThis.localStorage) => (read(storage)[id] === 'wall' ? 'wall' : 'stand');
export function setTvMount(id, mount, storage = globalThis.localStorage) {
  if (!TV_IDS.includes(id)) return;
  const all = read(storage);
  if (mount === 'wall') all[id] = 'wall'; else delete all[id];
  try { storage.setItem(KEY, JSON.stringify(all)); } catch { /* storage blocked */ }
}
// The piece that stands for this TV now: 'f-tv-55' or 'f-tv-55-wall'.
export const tvPieceId = (id, storage) => (tvMount(id, storage) === 'wall' ? wallId(id) : id);

// Put a wall piece on the nearest of the back and side walls of a w × d room
// (the door wall, +z, stays free), facing in, kept clear of the corners.
// size: its footprint [w, d]. Changes it.x, it.z, it.ry and it.y.
export function hangOnWall(it, size, room) {
  const [pw, pd] = size, hw = room.w / 2, hd = room.d / 2, off = pd / 2 + WALL_GAP;
  const fit = (v, half) => Math.max(-(half - pw / 2 - 0.05), Math.min(half - pw / 2 - 0.05, v));
  const back = it.z + hd, left = it.x + hw, right = hw - it.x;
  if (back <= left && back <= right) { it.x = fit(it.x, hw); it.z = -hd + off; it.ry = 0; }
  else if (left <= right) { it.x = -hw + off; it.z = fit(it.z, hd); it.ry = Math.PI / 2; }
  else { it.x = hw - off; it.z = fit(it.z, hd); it.ry = -Math.PI / 2; }
  it.y = WALL_Y;
  return it;
}
