// What the plain street buildings' walls are made of (core/world.js
// makeBuildings): red brick, bare concrete, a glass curtain wall, white tile,
// a painted wall with ribbon windows, ribbed metal sheet, granite panels,
// dark zinc, stucco with balconies, dark mirror glass; or PLAIN, the one
// pastel wall with a window in each bay that every building used to have.
//
// Nothing is downloaded: each kind is painted here on a canvas at start-up,
// read back, and kept as one layer of an array texture, so all the buildings
// still share one material and one draw call, each layer repeats by itself
// and has its own mipmaps (far walls are drawn from the small ones). The
// canvases are let go once read (iPhone's canvas memory: core/dye.js).
//
// One layer is 2 bays × 2 storeys (a bay 3 m wide, a storey 3.2 m). Its
// alpha says where the building's own colour tints it (the wall) and where
// it doesn't (glass, frames, mortar), so one brick layer gives red, brown,
// charcoal and cream brick. The lit windows at night are a second array:
// 4 bays × 4 storeys a layer, about two in three lit at most: they go out one
// by one as the night goes on (core/night-lights.js).
import * as THREE from 'three';
import { BAY_M, STOREY_M, QUARTER } from './world-scale.js';
import { GROUNDS, GROUND_LIT, GROUND_SHIFT, SIDE, groundOf, paintGround } from './ground-floors.js';

import { PLAIN, BRICK, CONCRETE, GLASS, TILE, RIBBON, METAL, STONE, ZINC, STUCCO, MIRROR, KINDS, WALLS } from './wall-kinds.js';
import { moodOf, moodName } from './building-moods.js';
import { TYPE_LAYERS, MODERN, SIGNS, paintTypeLayer, typeLit } from './type-layers.js';
import { LIGHT_GLSL, nightShare } from './night-lights.js';
import { TYPES, wallOfType } from './building-types.js';
import { CUTE, CUTE_WIN, cuteLit, cuteTint, paintCute } from './cute.js';
export { PLAIN, BRICK, CONCRETE, GLASS, TILE, RIBBON, METAL, STONE, ZINC, STUCCO, MIRROR };

// A second window for the kinds that have one a bay (Yozi 2026-12-24: more
// sizes and styles of window): its own layer of the textures, after the
// kinds'. A building's layer is its kind's or this one.
const SECOND = { [BRICK]: 11, [CONCRETE]: 12, [TILE]: 13, [METAL]: 14, [STONE]: 15, [ZINC]: 16, [STUCCO]: 17 };
const LAYERS = WALLS + (QUARTER ? TYPE_LAYERS : 0), ALL = LAYERS + (QUARTER ? GROUNDS : 0); // (then the ground floors, with the size switch: core/ground-floors.js)

// The colours a building of each kind can be (its wall; PLAIN keeps world.js's
// pastels). The first three of each are quiet, for the streets by the
// palaces; the rest are stronger (Yozi 2026-12-21: not pastel, more colour).
const CALM = 3;
const LOUD = new Set([TILE, RIBBON, METAL, STUCCO]); // (the kinds whose strong colours are one flat paint)
export const FACADE_TINTS = {
  [BRICK]: [0xb5553c, 0x9a4a38, 0xd9c2a3, 0xc4502f, 0xcf6a3c, 0x5a5350, 0xa85a40],
  [CONCRETE]: [0xdedbd5, 0xcfccc6, 0xe6e1d8, 0xc4c9d0, 0xe8dcc0],
  [GLASS]: [0xffffff, 0xe3f0f6, 0xdff0e8, 0xd6dce8, 0xf3e8d8],
  [TILE]: [0xffffff, 0xf7efdf, 0xe6efe4, 0x8fcfc0, 0xf5d48a, 0xf0b0a2, 0xa9cdee, 0xe3ebf2],
  [RIBBON]: [0xf3ede3, 0xe9e2d2, 0xd9d6cf, 0xedc75a, 0x7fb6d0, 0xf0a878, 0x9fd0a8],
  [METAL]: [0xcdd6dc, 0xb9c7c2, 0xd9cdb8, 0x6fb2d6, 0x62b79c, 0xd9703f, 0xe3b955],
  [STONE]: [0xe9e4da, 0xdcd8d0, 0xcfd0d0, 0xecd9b4, 0xe6ccb0],
  [ZINC]: [0x4b5056, 0x3c4146, 0x5c5650, 0x33373c, 0x7a5a46],
  [STUCCO]: [0xfaf6ee, 0xf6e7d6, 0xe6eedd, 0xecbb36, 0x3fa499, 0xe2756a, 0x4470ab, 0xf2955a, 0x9cc46a],
  [MIRROR]: [0xffffff, 0xd9e6f2, 0xdcefe6, 0xf0d9b8],
};
// Flat roofs: bare grey, or (about one in three of the low ones) the green
// waterproof paint of a Seoul rooftop.
export const FACADE_ROOFS = {
  [BRICK]: [0x86a58c, 0xbdbab3, 0xb5b0a6, 0xc4beb2],
  [CONCRETE]: [0xbdbab3, 0xaeb0b0, 0xc2c0ba],
  [GLASS]: [0xb4b8bc, 0xa6abb0],
  [TILE]: [0x86a58c, 0xbdbab3, 0xc6c1b6],
  [RIBBON]: [0xbdbab3, 0xb0aca2, 0x8aa88f],
  [METAL]: [0x9eabb5, 0xa9b0a4, 0xb59a88],
  [STONE]: [0xbdbab3, 0xc2c0ba, 0xaeb0b0],
  [ZINC]: [0x8d9399, 0xa6abb0, 0x7d8388],
  [STUCCO]: [0x86a58c, 0xc6c1b6, 0xbdbab3, 0xd9b9a3],
  [MIRROR]: [0xa6abb0, 0x9aa0a6],
};

// At the all-1/4 size there are ten times the buildings, and with mostly cream
// walls and grey roofs the city read as grey (Yozi 2026-12-26). More colours
// there: warm and cool stone, bronze and blue glass, and the roofs Seoul's low
// houses really have from above (green waterproofing, red tile, blue sheet).
// Still a little deeper than pastel and mixed, never a row of one strong colour.
const MORE = QUARTER ? {
  [CONCRETE]: [0xd9b48f, 0xa9bcae, 0xb9c6d8, 0xd8a48c],
  [GLASS]: [0xf0c79a, 0xa9d8c4, 0xb4c4f0, 0xf2b8a4],
  [TILE]: [0xe58f78, 0x7fb4e0, 0xb9d47c],
  [RIBBON]: [0xd8795f, 0x5f98c4, 0xe8b45e],
  [STONE]: [0xd9a98a, 0xc4a27c, 0xb4bfa4, 0xd8bcb0],
  [ZINC]: [0x4a6076, 0x5f7060, 0x8a5a48],
  [STUCCO]: [0xf0a48c, 0xf5cf7c, 0x9cc8e0, 0xc8d890],
  [MIRROR]: [0xf0b078, 0xa4c0ff, 0xd8b0a0],
} : {};
for (const k in MORE) FACADE_TINTS[k].push(...MORE[k]);
const LOW_ROOFS = [0x5f9e78, 0x7aae8a, 0x86b394, 0x5a9276, 0x6fa684, 0xb0664f, 0xa85a46, 0x6389ab, 0x82a5c0, 0xa9a49a, 0xbcb3a4, 0xd3c8b4, 0x94705e, 0xb9b6ae];
const TALL_ROOFS = [0x86ab92, 0xc0b8aa, 0xa4b0ba, 0xb08f7c, 0xcdc2ac, 0x8f9aa4];
// The colour of a building's flat roof.
export function roofOf(b, { kind, pick }) {
  if (!QUARTER || SORT[b.d] === 'calm') return FACADE_ROOFS[kind][(pick >> 3) % FACADE_ROOFS[kind].length];
  const l = (b.h0 ?? b.h) < 16 ? LOW_ROOFS : TALL_ROOFS;
  return l[pick % l.length];
}
const STRONG = QUARTER ? 0.34 : 0.2; // how many painted, tiled or sheet-metal buildings have a strong colour
const APART = QUARTER ? 12 : 30; // m between two of them (the same few houses away)

// [kind, weight] by what the building is (a shop lot on a shopping street,
// a tower, a mid-rise, a low block) and the sort of neighbourhood it is in.
const MIX = {
  // Seongsu: old brick and workshops below, glass knowledge-industry towers above.
  seongsu: {
    // (no STUCCO: a villa's balconies over a shop shutter look like someone's home)
    shop: [[BRICK, 30], [STONE, 13], [CONCRETE, 12], [TILE, 11], [ZINC, 10], [RIBBON, 9], [METAL, 9], [STONE, 6]],
    tower: [[GLASS, 34], [MIRROR, 24], [STONE, 16], [CONCRETE, 14], [RIBBON, 12]],
    mid: [[CONCRETE, 18], [BRICK, 18], [STONE, 16], [RIBBON, 14], [GLASS, 12], [MIRROR, 8], [ZINC, 8], [STUCCO, 6]],
    low: [[BRICK, 30], [TILE, 18], [STUCCO, 18], [METAL, 16], [RIBBON, 10], [ZINC, 8]],
  },
  // Offices and big shops: Gangnam, Samseong, Yeouido, Jamsil, Myeongdong.
  office: {
    tower: [[GLASS, 36], [MIRROR, 26], [STONE, 18], [CONCRETE, 12], [RIBBON, 8]],
    mid: [[STONE, 22], [GLASS, 20], [CONCRETE, 18], [RIBBON, 14], [MIRROR, 10], [ZINC, 8], [BRICK, 8]],
    low: [[STUCCO, 22], [TILE, 18], [BRICK, 18], [CONCRETE, 16], [ZINC, 14], [RIBBON, 12]],
  },
  // Old working streets: Euljiro, Dongmyo, Seodaemun.
  old: {
    tower: [[CONCRETE, 30], [RIBBON, 25], [STONE, 25], [GLASS, 20]],
    mid: [[CONCRETE, 28], [TILE, 22], [RIBBON, 22], [STONE, 14], [BRICK, 14]],
    low: [[TILE, 26], [CONCRETE, 20], [RIBBON, 16], [BRICK, 16], [METAL, 14], [STUCCO, 8]],
  },
  // Cafés and small shops in made-over houses: Hongdae, Yeonnam, Mangwon, Itaewon.
  young: {
    tower: [[GLASS, 34], [CONCRETE, 26], [STONE, 20], [MIRROR, 20]],
    mid: [[BRICK, 24], [STUCCO, 20], [CONCRETE, 18], [ZINC, 14], [RIBBON, 12], [GLASS, 12]],
    low: [[STUCCO, 30], [BRICK, 26], [TILE, 14], [ZINC, 12], [CONCRETE, 10], [RIBBON, 8]],
  },
  // By the palaces and the hanok: stone and quiet colours only.
  calm: {
    tower: [[STONE, 40], [GLASS, 35], [CONCRETE, 25]],
    mid: [[STONE, 40], [CONCRETE, 30], [RIBBON, 15], [GLASS, 15]],
    low: [[BRICK, 30], [STUCCO, 30], [STONE, 25], [TILE, 15]],
  },
  // Anywhere else.
  mixed: {
    tower: [[GLASS, 34], [MIRROR, 20], [STONE, 18], [CONCRETE, 16], [RIBBON, 12]],
    mid: [[CONCRETE, 20], [STONE, 16], [BRICK, 16], [RIBBON, 16], [GLASS, 14], [STUCCO, 10], [ZINC, 8]],
    low: [[BRICK, 22], [STUCCO, 22], [TILE, 18], [CONCRETE, 14], [RIBBON, 12], [ZINC, 12]],
  },
};
const SORT = {
  seongsu: 'seongsu',
  gangnam: 'office', samseong: 'office', yeouido: 'office', songpa: 'office', myeongdong: 'office', 'seoul-station': 'office', magok: 'office',
  euljiro: 'old', dongmyo: 'old', seodaemun: 'old',
  hongdae: 'young', yeonnam: 'young', mangwon: 'young', itaewon: 'young',
  gyeongbokgung: 'calm', bukchon: 'calm', jongmyo: 'calm', changdeokgung: 'calm',
};

// A shop door set into each kind of wall (core/storefronts.js): the colour of
// the kind's own window frames and glass, and of the stone over its windows
// (brick's lintel, tile's sill) if it has one, so the door reads as one more
// opening in that wall and not as something pasted on it. `win`: how wide
// the kind's window is, in 64ths of a bay (0: glass all along, or the old
// wall whose bays run round the corner): the door takes a whole window's place.
export const FACADE_DOOR = [
  { frame: '#f1ece4', glass: '#b5d8e8', shine: '#d9eef6', lintel: '#efe6d8', win: 0 }, // PLAIN
  { frame: '#34383d', glass: '#8fb6ca', shine: '#bcd9e6', lintel: '#dcd6cb', win: 40 }, // BRICK
  { frame: '#2e3237', glass: '#86adc2', shine: '#b3d2e0', win: 38 }, // CONCRETE
  { frame: '#e9eef1', glass: '#86b6cf', shine: '#a8d0e4', win: 0 }, // GLASS
  { frame: '#b7bcc2', glass: '#9cc0d2', shine: '#c3dbe6', lintel: '#cfd3d6', win: 44 }, // TILE
  { frame: '#4d535a', glass: '#88afc4', shine: '#b5d3e1', win: 0 }, // RIBBON
  { frame: '#454b52', glass: '#a3c0cd', shine: '#c2d8e2', win: 26 }, // METAL
  { frame: '#4b4338', glass: '#86aabd', shine: '#b4d0dd', win: 28 }, // STONE
  { frame: '#1e2226', glass: '#7fa6ba', shine: '#aecbd9', win: 44 }, // ZINC
  { frame: '#fbfaf7', glass: '#93b9cc', shine: '#bfdae6', lintel: '#d8d4cc', win: 40 }, // STUCCO
  { frame: '#2c3a40', glass: '#48808c', shine: '#6096a0', win: 0 }, // MIRROR
];

// How a made wall `len` metres long is cut into bays, and a building into
// storeys (world.js draws them so; the door and sign go by the same grid).
// How wide each layer's window is with its frame and sill, in 64ths of a bay
// (0: glass all along, or the old wall): the wall between two windows is the rest.
export const FACADE_WIN = CUTE ? CUTE_WIN : [...FACADE_DOOR.map((d) => d.win), 40, 48, 30, 42, 46, 38, 44];
export const BAY = BAY_M, STOREY = STOREY_M; // (3 m and 3.2 m; a quarter of real behind the size switch)
export const baysOf = (len) => (len < BAY * 0.6 ? 0 : Math.max(1, Math.round(len / BAY)));
// (cute) Of a wall l m long whose round corners take cut of it: as many as the sharp wall had, while they are wide enough.
export const fitBays = (l, cut) => { const n = baysOf(l - Math.min(cut, 0.5)); return n && (l - cut) / n >= 0.5 ? n : baysOf(l - cut); };
export const storeysOf = (h) => Math.max(1, Math.round(h / STOREY));

const hash = (n) => { let a = (n + 0x9e3779b9) | 0; a = Math.imul(a ^ (a >>> 16), 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); return ((a ^ (a >>> 16)) >>> 0) / 4294967296; };

// The kind of wall a building has, and which of the kind's colours: the same
// every time for the same building (its first corner and its height).
const PAINTED = new Set([STUCCO, TILE, CONCRETE, RIBBON, METAL]);
export function facadeOf(b) {
  // (no district: a map on its own, a test. Under 4 m: a park's kiosk or
  // toilets, left as it was. A landmark in its own stone keeps it.)
  const H = b.h0 ?? b.h; // (its height before the size switch: core/world-scale.js)
  if (!b.d || b.wall || b.custom || !(H >= 4)) return { kind: PLAIN, layer: PLAIN, pick: 0 };
  const seed = Math.round(b.p[0][0] * 10) * 73856093 ^ Math.round(b.p[0][1] * 10) * 19349663 ^ Math.round(H * 10) * 83492791;
  const sort = SORT[b.d] || 'mixed', by = MIX[sort];
  const mix = (b.f && by.shop) || by[H >= 28 ? 'tower' : H >= 12 ? 'mid' : 'low'];
  let r = hash(seed) * mix.reduce((s, m) => s + m[1], 0), kind = mix[0][0];
  for (const [k, w] of mix) { if (r < w) { kind = k; break; } r -= w; }
  if (kind === METAL && H > 10) kind = ZINC; // (sheet metal is a low workshop's wall)
  if (b.ty) kind = wallOfType(b); // (one of its type's: core/building-types.js)
  // A strong plain colour (mustard, teal, coral…) is for one painted, tiled
  // or sheet-metal building in five (STRONG), and never by the palaces.
  const tints = FACADE_TINTS[kind], few = Math.min(CALM, tints.length);
  const loud = LOUD.has(kind) && sort !== 'calm' && hash(seed + 3) < STRONG;
  const at = loud ? CALM + Math.floor(hash(seed + 2) * (tints.length - CALM)) : Math.floor(hash(seed + 2) * (LOUD.has(kind) || sort === 'calm' ? few : tints.length));
  const layer = (b.ty && TYPES[b.ty].layer?.(kind)) || (SECOND[kind] && hash(seed + 5) < 0.45 ? SECOND[kind] : kind);
  const paint = b.ty && PAINTED.has(kind) && !loud && hash(seed + 8) < 0.72 && moodOf(b)?.paint;
  return { kind, layer, ...(b.ty && { ground: TYPES[b.ty].ground(hash(seed + 6)) }), pick: Math.floor(hash(seed + 1) * 64), tint: paint ? paint[Math.floor(hash(seed + 9) * paint.length)] : tints[at], loud, quiet: tints[Math.floor(hash(seed + 2) * few)] };
}

// Every building's wall, in the list's order. Two strongly coloured ones
// never stand within 30 m (APART) of each other (Yozi 2026-12-21: a row of yellow
// and teal houses reads as a theme village): the later one is painted quiet.
// (the wall's number for the shader: core/ground-floors.js)
export function wallLayer(b, f, bays) {
  if (!QUARTER || f.kind === PLAIN || b.m) return f.layer;
  if (f.ground) return f.layer + (bays < 1 ? 0 : bays < 2 ? SIDE : f.ground) * GROUND_SHIFT;
  const H = b.h0 ?? b.h, sort = SORT[b.d];
  const g = groundOf({ bays, tall: H >= 28 || f.kind === GLASS || f.kind === MIRROR || (sort === 'office' && H >= 12), shop: !!b.f, calm: sort === 'calm', r: ((f.pick * 37) % 64) / 64 });
  return f.layer + g * GROUND_SHIFT;
}

export function facadesFor(buildings) {
  const list = facadeList(buildings);
  return CUTE ? list.map((f, i) => (f.kind === PLAIN ? f : { ...f, tint: cuteTint(f.tint, f.pick, moodName(buildings[i])) })) : list;
}
function facadeList(buildings) {
  const loud = [];
  return buildings.map((b) => {
    const f = facadeOf(b);
    if (!f.loud) return f;
    const [x, z] = b.p[0];
    if (b.quiet || (b.quiet = loud.some(([lx, lz]) => (lx - x) ** 2 + (lz - z) ** 2 < APART * APART))) return { ...f, tint: f.quiet, loud: false };
    loud.push([x, z]);
    return f;
  });
}

// ── Painting ─────────────────────────────────────────────────────────────
// Each painter draws 128 × 128 units (a bay is 64 × 64, as the old window
// texture was) through R(colour, x, y, w, h, tinted). `alt`: the kind's
// second window (SECOND) on the same wall.
const each = (f) => { for (let i = 0; i < 4; i++) f((i % 2) * 64, (i >> 1) * 64, i); };
const PAINT = [
  (R) => { // PLAIN: world.js's old window, the whole of it tinted
    R('#ffffff', 0, 0, 128, 128, 1);
    each((x, y) => { R('#f1ece4', x + 17, y + 17, 30, 28, 1); R('#b5d8e8', x + 20, y + 20, 24, 22, 1); R('#d9eef6', x + 20, y + 20, 24, 6, 1); R('#efe6d8', x + 15, y + 45, 34, 3, 1); });
  },
  (R, rnd, alt) => { // BRICK: courses 0.19 m high, half a brick over each row; stone lintel and sill, dark frames
    R('#d3cdc4', 0, 0, 128, 128, 0);
    for (let r = 0; r < 32; r++) for (let c = 0; c < 16; c++) {
      const v = Math.round(214 + rnd() * 41);
      R(`rgb(${v},${v},${v})`, c * 8 + (r % 2) * 4 + 0.4, r * 4 + 0.4, 7.2, 3.2, 1);
      if (c === 15 && r % 2) R(`rgb(${v},${v},${v})`, 0, r * 4 + 0.4, 3.6, 3.2, 1);
    }
    each((x, y, i) => {
      if (alt) { // two tall narrow windows, a lintel and a sill each
        for (const dx of [12, 36]) {
          R('#dcd6cb', x + dx - 1, y + 14, 18, 4, 0); R('#34383d', x + dx, y + 18, 16, 30, 0);
          R('#8fb6ca', x + dx + 1.6, y + 19.6, 12.8, 26.8, 0); R('#bcd9e6', x + dx + 1.6, y + 19.6, 12.8, 5, 0); R('#34383d', x + dx + 1.6, y + 32, 12.8, 1.2, 0);
          R('#dcd6cb', x + dx - 1.5, y + 48, 19, 3, 0);
        }
        return;
      }
      R('#dcd6cb', x + 13, y + 14, 38, 5, 0); R('#34383d', x + 16, y + 19, 32, 28, 0);
      R('#8fb6ca', x + 18, y + 21, 28, 24, 0); R('#bcd9e6', x + 18, y + 21, 28, 5, 0); R('#34383d', x + 31.4, y + 21, 1.2, 24, 0);
      R('#dcd6cb', x + 12, y + 47, 40, 3.5, 0);
      if (i === 2) { R('#e4e4df', x + 2, y + 50, 11, 8, 0); R('#9aa0a3', x + 4.5, y + 51.5, 5, 5, 0); } // (an air conditioner's outdoor unit)
    });
  },
  (R, rnd, alt) => { // CONCRETE: cast panels with their joints and tie holes, big square windows
    R('#f4f2ee', 0, 0, 128, 128, 1);
    for (let i = 0; i < 28; i++) { const v = Math.round(236 + rnd() * 16); R(`rgb(${v},${v},${v})`, Math.floor(rnd() * 8) * 16, Math.floor(rnd() * 8) * 16, 16 + Math.floor(rnd() * 2) * 16, 16, 1); }
    for (let k = 0; k < 2; k++) { R('#d9d6d0', 0, k * 64 + 62.6, 128, 1.4, 1); R('#dedbd5', k * 64 - 0.6, 0, 1.2, 128, 1); R('#dedbd5', 127.4, 0, 0.6, 128, 1); }
    each((x, y) => {
      for (const [dx, dy] of [[7, 8], [57, 8], [7, 54], [57, 54]]) R('#cfccc5', x + dx - 0.9, y + dy - 0.9, 1.8, 1.8, 1);
      if (alt) { // a long low window, three panes
        R('#2e3237', x + 8, y + 22, 48, 22, 0); R('#86adc2', x + 9.6, y + 23.6, 44.8, 18.8, 0); R('#b3d2e0', x + 9.6, y + 23.6, 44.8, 4.5, 0);
        R('#2e3237', x + 23.6, y + 23.6, 1.2, 18.8, 0); R('#2e3237', x + 39.2, y + 23.6, 1.2, 18.8, 0);
        return;
      }
      R('#2e3237', x + 13, y + 15, 38, 32, 0); R('#86adc2', x + 14.6, y + 16.6, 34.8, 28.8, 0); R('#b3d2e0', x + 14.6, y + 16.6, 34.8, 6, 0);
    });
  },
  (R, rnd) => { // GLASS: a curtain wall, two panes a bay, a darker band at each floor
    for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) {
      const y = k * 64, x = c * 32, s = Math.round(rnd() * 18);
      R(`rgb(${118 + s},${172 + s},${200 + s})`, x, y, 32, 48, 1);
      R(`rgb(${150 + s},${198 + s},${222 + s})`, x, y, 32, 12, 1);
      R('#5e8da7', x, y + 48, 32, 16, 1);
      R('#e9eef1', x - 0.7, y, 1.4, 64, 1); if (!c) R('#e9eef1', 127.3, y, 0.7, 64, 1);
      R('#e9eef1', x, y + 47.3, 32, 1.4, 1); R('#e9eef1', x, y + 63.3, 32, 0.7, 1); R('#e9eef1', x, y, 32, 0.7, 1);
    }
  },
  (R, rnd, alt) => { // TILE: square tiles 0.38 m across, an aluminium sliding window (a 1980s walk-up)
    R('#ffffff', 0, 0, 128, 128, 1);
    for (let i = 0; i < 16; i++) { R('#e6e1d8', i * 8 - 0.5, 0, 1, 128, 1); R('#e6e1d8', 0, i * 8 - 0.5, 128, 1, 1); }
    each((x, y, i) => {
      if (alt) { // one small square window
        R('#b7bcc2', x + 19, y + 20, 26, 25, 0); R('#9cc0d2', x + 21, y + 22, 22, 21, 0); R('#c3dbe6', x + 21, y + 22, 22, 4.5, 0);
        R('#b7bcc2', x + 31.4, y + 22, 1.2, 21, 0); R('#cfd3d6', x + 17, y + 45, 30, 2.6, 0);
        if (i === 1) { R('#e4e4df', x + 51, y + 49, 11, 8, 0); R('#9aa0a3', x + 53.5, y + 50.5, 5, 5, 0); }
        return;
      }
      R('#b7bcc2', x + 12, y + 18, 40, 27, 0); R('#9cc0d2', x + 14, y + 20, 17.2, 23, 0); R('#9cc0d2', x + 32.8, y + 20, 17.2, 23, 0);
      R('#c3dbe6', x + 14, y + 20, 17.2, 5, 0); R('#c3dbe6', x + 32.8, y + 20, 17.2, 5, 0); R('#cfd3d6', x + 10, y + 45, 44, 2.6, 0);
      if (i === 1) { R('#e4e4df', x + 51, y + 49, 11, 8, 0); R('#9aa0a3', x + 53.5, y + 50.5, 5, 5, 0); }
    });
  },
  (R) => { // RIBBON: a painted wall, one long band of windows a storey, a darker stripe at the floor
    R('#ffffff', 0, 0, 128, 128, 1);
    for (let k = 0; k < 2; k++) {
      const y = k * 64;
      R('#e2ddd4', 0, y + 56, 128, 6, 1); R('#4d535a', 0, y + 17, 128, 28, 0);
      for (let c = 0; c < 8; c++) { R('#88afc4', c * 16 + 0.8, y + 19, 14.4, 24, 0); R('#b5d3e1', c * 16 + 0.8, y + 19, 14.4, 5, 0); }
      R('#d9d5cc', 0, y + 45, 128, 2.4, 0);
    }
  },
  (R, rnd, alt) => { // METAL: ribbed sheet (an old Seongsu workshop), small windows high up
    R('#ffffff', 0, 0, 128, 128, 1);
    for (let i = 0; i < 32; i++) { R('#dfe3e6', i * 4, 0, 1.3, 128, 1); R('#f2f4f5', i * 4 + 1.3, 0, 0.9, 128, 1); }
    for (let k = 0; k < 2; k++) R('#cfd4d8', 0, k * 64 + 62.4, 128, 1.6, 1);
    if (alt) each((x, y) => { // a factory's big window, many small panes
      R('#454b52', x + 11, y + 14, 42, 32, 0); R('#a3c0cd', x + 12.6, y + 15.6, 38.8, 28.8, 0); R('#c2d8e2', x + 12.6, y + 15.6, 38.8, 5, 0);
      for (let c = 1; c < 4; c++) R('#454b52', x + 12 + c * 9.7, y + 15.6, 1.2, 28.8, 0);
      for (let r = 1; r < 3; r++) R('#454b52', x + 12.6, y + 15 + r * 9.6, 38.8, 1.2, 0);
    });
    else each((x, y) => { R('#454b52', x + 19, y + 13, 26, 16, 0); R('#a3c0cd', x + 20.6, y + 14.6, 22.8, 12.8, 0); R('#454b52', x + 31.4, y + 14.6, 1.2, 12.8, 0); });
  },
  (R, rnd, alt) => { // STONE: granite panels 1.5 m × 0.75 m, tall bronze-framed windows (an office block)
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const v = Math.round(238 + rnd() * 17); R(`rgb(${v},${v},${v})`, c * 32, r * 16, 32, 16, 1); }
    for (let i = 0; i < 8; i++) R('#d2cec6', 0, i * 16 - 0.4, 128, 0.8, 1);
    for (let i = 0; i < 4; i++) R('#d2cec6', i * 32 - 0.4, 0, 0.8, 128, 1);
    if (alt) each((x, y) => { // a wide window, three panes
      R('#4b4338', x + 9, y + 18, 46, 30, 0); R('#86aabd', x + 10.5, y + 19.5, 43, 27, 0); R('#b4d0dd', x + 10.5, y + 19.5, 43, 5.5, 0);
      R('#4b4338', x + 24.2, y + 19.5, 1.2, 27, 0); R('#4b4338', x + 38.6, y + 19.5, 1.2, 27, 0);
    });
    else each((x, y) => { R('#4b4338', x + 18, y + 14, 28, 36, 0); R('#86aabd', x + 19.5, y + 15.5, 25, 33, 0); R('#b4d0dd', x + 19.5, y + 15.5, 25, 6, 0); R('#4b4338', x + 31.4, y + 15.5, 1.2, 33, 0); });
  },
  (R, rnd, alt) => { // ZINC: dark standing-seam panels, one big frameless window a bay (a made-over Seongsu block)
    R('#ffffff', 0, 0, 128, 128, 1);
    for (let i = 0; i < 16; i++) { R('#c9c9c9', i * 8, 0, 0.9, 128, 1); R('#ececec', i * 8 + 0.9, 0, 0.7, 128, 1); }
    for (let k = 0; k < 2; k++) R('#cfcfcf', 0, k * 64 + 62.8, 128, 1.2, 1);
    if (alt) each((x, y) => { // two tall slits
      for (const dx of [13, 37]) { R('#1e2226', x + dx, y + 13, 14, 37, 0); R('#7fa6ba', x + dx + 1.4, y + 14.4, 11.2, 34.2, 0); R('#aecbd9', x + dx + 1.4, y + 14.4, 11.2, 6, 0); }
    });
    else each((x, y) => { R('#1e2226', x + 10, y + 12, 44, 38, 0); R('#7fa6ba', x + 11.5, y + 13.5, 41, 35, 0); R('#aecbd9', x + 11.5, y + 13.5, 41, 7, 0); R('#1e2226', x + 37, y + 13.5, 1.2, 35, 0); });
  },
  (R, rnd, alt) => { // STUCCO: a smooth painted wall, a small window over a balcony rail (a villa)
    R('#ffffff', 0, 0, 128, 128, 1);
    for (let k = 0; k < 2; k++) R('#f1efea', 0, k * 64 + 60, 128, 4, 1);
    each((x, y) => {
      if (alt) { // a wide sliding window over a sill, no balcony
        R('#fbfaf7', x + 11, y + 19, 42, 27, 0); R('#93b9cc', x + 13, y + 21, 38, 23, 0); R('#bfdae6', x + 13, y + 21, 38, 5, 0);
        R('#fbfaf7', x + 31.4, y + 21, 1.2, 23, 0); R('#d8d4cc', x + 10, y + 46, 44, 2.6, 0);
        return;
      }
      R('#fbfaf7', x + 19, y + 15, 26, 28, 0); R('#93b9cc', x + 21, y + 17, 22, 24, 0); R('#bfdae6', x + 21, y + 17, 22, 5, 0); R('#fbfaf7', x + 31.4, y + 17, 1.2, 24, 0);
      R('#d8d4cc', x + 12, y + 53, 40, 2.6, 0); R('#555b62', x + 13, y + 43, 38, 1.2, 0);
      for (let i = 0; i < 10; i++) R('#555b62', x + 13 + i * 4.1, y + 43, 0.9, 10, 0);
    });
  },
  (R, rnd) => { // MIRROR: dark reflecting glass, floor to floor, thin dark joints
    for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) {
      const y = k * 64, x = c * 32, s = Math.round(rnd() * 22);
      R(`rgb(${52 + s},${104 + s},${116 + s})`, x, y, 32, 64, 1);
      R(`rgb(${96 + s},${150 + s},${160 + s})`, x, y, 32, 14, 1);
      R(`rgb(${72 + s},${126 + s},${138 + s})`, x, y + 14, 32, 10, 1);
      R('#2c3a40', x - 0.5, y, 1, 64, 1); if (!c) R('#2c3a40', 127.5, y, 0.5, 64, 1);
      R('#2c3a40', x, y + 63.4, 32, 0.6, 1); R('#2c3a40', x, y, 32, 0.6, 1);
    }
  },
];
// The glass of one bay of each kind (x, y, w, h in the bay's 64 units): what lights up at night.
// (A layer with two windows a bay: both rects, eight numbers.)
const LIT_GLASS = [[20, 20, 24, 22], [18, 21, 28, 24], [14.6, 16.6, 34.8, 28.8], [1, 1, 62, 46], [14, 20, 36, 23], [0, 19, 64, 24], [20.6, 14.6, 22.8, 12.8], [19.5, 15.5, 25, 33], [11.5, 13.5, 41, 35], [21, 17, 22, 24], [1, 1, 62, 62],
  [13.6, 19.6, 12.8, 26.8, 37.6, 19.6, 12.8, 26.8], [9.6, 23.6, 44.8, 18.8], [21, 22, 22, 21], [12.6, 15.6, 38.8, 28.8], [10.5, 19.5, 43, 27], [14.4, 14.4, 11.2, 34.2, 38.4, 14.4, 11.2, 34.2], [13, 21, 38, 23]];
const LIT = [1, 1, 0, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 0];

function lcg(seed) { let a = seed; return () => (a = (Math.imul(a, 1664525) + 1013904223) >>> 0) / 4294967296; }

// A canvas's pixels, bottom row first (a data texture's v runs up), into `out` at `at`.
function readInto(g, size, out, at, alphaFrom) {
  const px = g.getImageData(0, 0, size, size).data, a = alphaFrom?.getImageData(0, 0, size, size).data;
  for (let y = 0; y < size; y++) {
    const src = (size - 1 - y) * size * 4, dst = at + y * size * 4;
    out.set(px.subarray(src, src + size * 4), dst);
    if (a) for (let x = 0; x < size; x++) out[dst + x * 4 + 3] = a[src + x * 4];
  }
}

function arrayTexture(data, size) {
  const tex = new THREE.DataArrayTexture(data, size, size, ALL);
  tex.format = THREE.RGBAFormat;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// The two array textures: { walls, glow }. size: a layer's side in pixels.
export function makeFacadeTextures(size = 256) {
  const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = size; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const [c1, g] = canvas(), [c2, m] = canvas();
  const walls = new Uint8Array(size * size * 4 * ALL);
  g.scale(size / 128, size / 128); m.scale(size / 128, size / 128);
  const R = (colour, x, y, w, h, tinted) => { g.fillStyle = colour; g.fillRect(x, y, w, h); m.fillStyle = tinted ? '#fff' : '#000'; m.fillRect(x, y, w, h); };
  const second = Object.fromEntries(Object.entries(SECOND).map(([kind, layer]) => [layer, +kind]));
  for (let l = WALLS; l < LAYERS; l++) { paintTypeLayer(l, R, g); readInto(g, size, walls, l * size * size * 4, m); }
  for (let l = 0; l < WALLS; l++) { const k = second[l] ?? l; PAINT[k](R, lcg(k * 977 + 5), l >= KINDS); readInto(g, size, walls, l * size * size * 4, m); }
  for (let l = LAYERS; l < ALL; l++) { paintGround(R, l - LAYERS + 1); readInto(g, size, walls, l * size * size * 4, m); }
  if (CUTE) { // (core/cute.js paints all but the signs over)
    const signs = new Set(Array.from({ length: LAYERS - SIGNS }, (_, i) => SIGNS + i));
    for (let l = 0; l < ALL; l++) { if (signs.has(l)) continue; paintCute({ g, m }, l < LAYERS ? l : 0, l < LAYERS ? 0 : l - LAYERS + 1); readInto(g, size, walls, l * size * size * 4, m); }
  }
  // Lit windows: 4 bays × 4 storeys a layer.
  const half = size, glow = new Uint8Array(half * half * 4 * ALL);
  g.setTransform(half / 256, 0, 0, half / 256, 0, 0);
  const keepGlow = (k) => {
    const px = g.getImageData(0, 0, half, half).data;
    for (let r = 0; r < half; r++) glow.set(px.subarray((half - 1 - r) * half * 4, (half - r) * half * 4), k * half * half * 4 + r * half * 4);
  };
  LIT_GLASS.forEach((rects, k) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) if (LIT[(i + k * 5) % 16]) { g.fillStyle = i % 3 ? '#ffd98a' : '#fff1cc'; for (let r = 0; r < rects.length; r += 4) g.fillRect((i % 4) * 64 + rects[r], (i >> 2) * 64 + rects[r + 1], rects[r + 2], rects[r + 3]); }
    keepGlow(k);
  });
  for (let l = WALLS; l < LAYERS; l++) { // (a layer is 2 × 2 bays, its lights 4 × 4: four times over; a sign is lit all over)
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) {
      g.save(); g.translate((i % 2) * 128, (i >> 1) * 128);
      const lit = typeLit(l);
      if (!lit) { paintTypeLayer(l, (colour, x, y, w, h) => { g.fillStyle = colour; g.fillRect(x, y, w, h); }, g); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, 128, 128); }
      else lit.forEach(([x, y, w, h], n) => { if ((n + i * 3) % 4 === 1) return; g.fillStyle = n % 3 ? '#ffd98a' : '#fff1cc'; g.fillRect(x, y, w, h); });
      g.restore();
    }
    keepGlow(l);
  }
  for (let l = LAYERS; l < ALL; l++) { // (a ground floor: the same on each of the four rows, now and then a bay dark)
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 8; i++) GROUND_LIT[l - LAYERS + 1].forEach(([x, y, w, h], n) => {
      if ((i % 2) * 5 + n === 6) return;
      g.fillStyle = n % 3 ? '#ffd98a' : '#fff1cc';
      g.fillRect((i % 2) * 128 + x, (i >> 1) * 64 + y, w, h);
    });
    keepGlow(l);
  }
  if (CUTE) for (let l = 0; l < ALL; l++) {
    if (l >= SIGNS && l < LAYERS) continue;
    const ground = l < LAYERS ? 0 : l - LAYERS + 1;
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2; i++) for (let k = 0; k < (ground ? 4 : 2); k++) cuteLit(ground ? 0 : l, ground).forEach(([x, y, w, h], n) => {
      if ((n * 3 + i * 5 + k * 7) % 4 === 1) return;
      g.fillStyle = n % 3 ? '#ffd98a' : '#fff1cc'; g.beginPath(); g.roundRect(i * 128 + x, k * (ground ? 64 : 128) + y, w, h, 5); g.fill();
    });
    keepGlow(l);
  }
  c1.width = c1.height = c2.width = c2.height = 0; // (give the canvases' memory back)
  return { walls: arrayTexture(walls, size), glow: arrayTexture(glow, half) };
}

// Which layer a spot of a wall reads: its own, or on the first storey its ground floor's.
const LAYER_GLSL = QUARTER ? `float facadeLayer(float storey) {
  float n = floor(vFacade + 0.5), g = floor(n / ${GROUND_SHIFT}.0 + 0.001);
  return g > 0.5 && storey < 1.0 ? ${LAYERS - 1}.0 + g : n - g * ${GROUND_SHIFT}.0;
}` : 'float facadeLayer(float storey) { return floor(vFacade + 0.5); }';

// What is lit now of one spot of a wall: a window (a bay of a storey) goes out
// by itself, a shop's ground floor two bays at a time, a sign whole.
const LIT_GLSL = `vec3 facadeLight(vec2 uv) {
  float layer = facadeLayer(uv.y), seed = floor(vLight + 0.5);
  bool ground = layer > ${LAYERS}.0 - 0.5, board = !ground && layer > ${QUARTER ? SIGNS : 99}.0 - 0.5;
  vec2 cell = board ? vec2(0.0) : floor(vec2(ground || layer == ${MODERN}.0 ? uv.x * 0.5 : uv.x, uv.y));
  float blur = board ? 0.0 : max(fwidth(uv.x), fwidth(uv.y));
  return texture(uFacadeGlow, vec3(uv * 0.25, layer)).rgb * lightOn(cell, seed, ground || board ? uNightShare.y : uNightShare.x, blur);
}`;

// A far wall runs on past its first and last window, to corners that are round
// near you (core/world.js; `bays`: how many windows it has, 0 for the other
// walls): bare wall there, the strip at the edge of a window's bay.
const WALL_UV = 'vec2 wallUv(vec2 uv) { return vBays > 0.5 ? vec2(clamp(uv.x, 0.0, vBays), uv.y) : uv; }';

// A window frame's u is this plus the way its wall looks. Below zero, where no
// wall's u goes: a long wall counts its bays far up (Seoul Square's west front
// was past 50, taken for a frame, and gone when you looked at it from the side).
export const FRAME_U = -200;

// Make a wall material (vertex colours, uv in bays × storeys, a `facade`
// attribute: the layer) read its colour and its lit windows from the arrays.
export function useFacades(material, textures) {
  const one = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  one.needsUpdate = true;
  material.map = material.emissiveMap = one; // (only so three.js hands the uv on: the arrays are read instead)
  const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    shader.uniforms.uFacade = { value: textures.walls };
    shader.uniforms.uFacadeGlow = { value: textures.glow };
    shader.uniforms.uNightShare = nightShare;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float facade;\nattribute float light;\nattribute float bays;\nvarying float vFacade;\nvarying float vLight;\nvarying float vBays;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvFacade = facade;\nvLight = light;\nvBays = bays;');
    // A window's frame stands off its wall: from behind (the camera inside that building) it hung in the air.
    if (CUTE) shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      if (uv.x < ${FRAME_U / 2}.0) {
        vMapUv = vec2(0.02, 1.98);
        float turn = uv.x - ${FRAME_U}.0 - PI;
        if (dot(vec2(cos(turn), sin(turn)), cameraPosition.xz - (modelMatrix * vec4(position, 1.0)).xz) < 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uFacade;\nuniform mediump sampler2DArray uFacadeGlow;\nvarying float vFacade;\nvarying float vLight;\nvarying float vBays;\n' + WALL_UV + '\n' + LAYER_GLSL + '\n' + LIGHT_GLSL + '\n' + LIT_GLSL)
      .replace('#include <map_fragment>', `
        vec4 facadeColor = texture(uFacade, vec3(wallUv(vMapUv) * 0.5, facadeLayer(vMapUv.y)));
        // (the vertex colour comes after this: taken off again where the layer isn't tinted)
        diffuseColor.rgb *= facadeColor.rgb * mix(1.0 / max(vColor.rgb, vec3(0.04)), vec3(1.0), facadeColor.a);`)
      .replace('#include <emissivemap_fragment>', 'if (emissive.r > 0.0) totalEmissiveRadiance *= facadeLight(wallUv(vMapUv)); // (by day nothing to work out)');
  };
  material.customProgramCacheKey = () => `${prevKey ? prevKey() : ''}|facades`;
  material.needsUpdate = true;
  return material;
}
