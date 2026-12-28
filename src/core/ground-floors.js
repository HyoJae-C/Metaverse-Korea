// The bottom storey of the made walls at the all-1/4 size (core/facades.js):
// at that size you stand right at a wall, and the same window and balcony on
// every storey, down to the pavement, had no ground floor (Yozi 2026-12-26:
// "the proportions look wrong"). Each kind is one more layer of the wall
// textures, read for the first storey only, so it costs no triangles.
// 64 units = a bay (0.75 m) across, a storey (0.825 m) up; a person is ~44.
export const LOBBY = 1, SHOPFRONT = 2, SHUTTER = 3, HOUSE = 4, SIDE = 5, WINDOWS = 6, BASEMENT = 7;
export const GROUNDS = 7;
// A wall's facade number: its layer, and its ground floor in the bits above.
export const GROUND_SHIFT = 32;
export const layerOf = (n) => n % GROUND_SHIFT;

// Which one a wall has. len: how many bays; tall: an office or a tower;
// shop: a shop of the game is in it (its own door is drawn on the wall:
// core/storefronts.js); r: 0..1, the building's own number.
export function groundOf({ bays, tall, shop, calm, r }) {
  if (bays < 1) return 0;
  if (shop) return WINDOWS;
  if (bays < 2) return SIDE; // (a narrow side wall)
  if (tall) return LOBBY;
  if (calm) return r < 0.3 ? SHOPFRONT : HOUSE;
  return r < 0.45 ? SHOPFRONT : r < 0.62 ? SHUTTER : HOUSE;
}

// Two bays, drawn twice (the layer is two storeys high; only one is seen).
const wall = (R, y) => {
  R('#f4f2ee', 0, y, 128, 64, 1);
  R('#bdb8af', 0, y + 57, 128, 7, 1); // the plinth
  R('#cfcac1', 0, y, 128, 1.6, 1);
};
const FRAME = '#2f343a', GLASS = '#7fa9bd', SHINE = '#b5d3e0';
const glass = (R, x, y, w, h, frame = FRAME) => { R(frame, x, y, w, h, 0); R(GLASS, x + 1.6, y + 1.6, w - 3.2, h - 3.2, 0); R(SHINE, x + 1.6, y + 1.6, w - 3.2, 5, 0); };
const doorGlass = (R, x, y, w) => { glass(R, x, y, w, 64 - (y % 64)); R(FRAME, x + w / 2 - 0.6, y + 2, 1.2, 60 - (y % 64), 0); R('#e8e6e0', x + w / 2 - 3.4, y + 22, 1.2, 9, 0); R('#e8e6e0', x + w / 2 + 2.2, y + 22, 1.2, 9, 0); };
// A shop's own door: one tall glass leaf under a transom, a push bar across it.
const shopDoor = (R, x, y) => { glass(R, x, y, 20, 64 - (y % 64)); R(FRAME, x + 1.6, y + 9, 16.8, 1.2, 0); R('#e8e6e0', x + 4, y + 30, 12, 1.4, 0); };
const fascia = (R, y) => { R('#454a50', 0, y + 2, 128, 10, 0); R('#6a7077', 0, y + 11, 128, 1.4, 0); };
const PAINT = {
  [LOBBY](R, y) {
    glass(R, 2, y + 11, 60, 48); for (const x of [21, 41]) R(FRAME, x, y + 12, 1.2, 46, 0);
    doorGlass(R, 78, y + 11, 36);
    R('#3a3f45', 68, y + 6, 56, 4.5, 0); R('#8d939a', 68, y + 10.2, 56, 1, 0); // the canopy over the doors
  },
  [SHOPFRONT](R, y) {
    fascia(R, y);
    glass(R, 5, y + 15, 54, 40); R(FRAME, 31.4, y + 16, 1.2, 38, 0);
    shopDoor(R, 70, y + 15); glass(R, 93, y + 15, 30, 40);
  },
  [SHUTTER](R, y) {
    R('#8d9399', 4, y + 8, 56, 6, 0); R('#b9bec2', 5, y + 14, 54, 49, 0);
    for (let k = 0; k < 12; k++) R('#9ba1a6', 5, y + 17 + k * 4, 54, 1, 0);
    // The steel door beside it: a narrow leaf, a wired-glass pane high up, a lamp over it.
    R('#3f474d', 83, y + 12, 20, 52, 0); R('#6b777f', 84.6, y + 13.6, 16.8, 50.4, 0); R('#59646b', 84.6, y + 37, 16.8, 1, 0);
    R('#9fb9c4', 88, y + 18, 10, 12, 0); R('#59646b', 92.6, y + 18, 0.8, 12, 0); R('#d5d8da', 98, y + 39, 1.6, 4.4, 0);
    R('#e8e2c8', 90.5, y + 7.4, 5, 2.6, 0);
  },
  [HOUSE](R, y) {
    glass(R, 16, y + 17, 32, 26, '#f1efe9'); for (let k = 0; k < 7; k++) R('#6b7076', 18 + k * 4.6, y + 18, 0.8, 24, 0); // a window behind its grille
    R('#d8d4cc', 14, y + 43, 36, 2.6, 0);
    // A walk-up's way in (Yozi 2026-12-28: the doors were the old ones at a new size; drawn again
    // for the small people): a narrow glass door in a steel frame under a tiled surround, the
    // house number over it, letter boxes and an entry phone beside it.
    R('#8a8f95', 80, y + 8, 30, 56, 0); R('#dcd9d2', 81.4, y + 9.4, 27.2, 54.6, 0); // the surround
    R('#3b4046', 85, y + 17, 20, 47, 0); R('#7fa9bd', 86.6, y + 18.6, 16.8, 45.4, 0); R('#b5d3e0', 86.6, y + 18.6, 16.8, 4, 0);
    R('#3b4046', 86.6, y + 30, 16.8, 1, 0); R('#3b4046', 86.6, y + 56, 16.8, 1.2, 0); R('#d9dcde', 100.6, y + 36, 1.2, 9, 0); // rails, the long handle
    R('#2f5d8c', 89, y + 10.6, 12, 4.6, 0); R('#f2f0ea', 91, y + 12, 8, 1.6, 0); // the number plate
    for (let k = 0; k < 3; k++) R('#aeb3b8', 66, y + 26 + k * 5.4, 10, 4.2, 0); for (let k = 0; k < 3; k++) R('#5b6168', 67.4, y + 27.4 + k * 5.4, 7.2, 0.8, 0); // letter boxes
    R('#4a4f55', 112.5, y + 32, 4.2, 6.4, 0); R('#9fd0a0', 113.4, y + 33, 2.4, 1.6, 0); // the entry phone
    R('#a9a59d', 79, y + 61.4, 32, 2.6, 0); // the step
  },
  [BASEMENT](R, y) { // a brick walk-up of the 1980s: half a floor of windows at the ground (반지하), the door up a step
    R('#b0a99d', 0, y + 45, 128, 19, 1); R('#8f897f', 0, y + 44, 128, 1.4, 1);
    glass(R, 14, y + 11, 36, 25, '#f1efe9'); R(FRAME, 31.4, y + 12, 1.2, 23, 0); R('#d8d4cc', 12, y + 36, 40, 2.4, 0);
    for (const x of [10, 36]) { glass(R, x, y + 49, 18, 10, '#d9d5cc'); for (let k = 0; k < 4; k++) R('#5d6268', x + 3 + k * 3.8, y + 50, 0.8, 8, 0); }
    R('#e4dfd4', 83, y + 8, 26, 50, 0); R('#5a4334', 86, y + 11, 20, 47, 0); R('#7fa9bd', 89, y + 15, 14, 15, 0); R('#4a372b', 89, y + 34, 14, 19, 0); R('#e0c070', 102, y + 32, 1.8, 4, 0);
    R('#a9a59d', 80, y + 57, 32, 3.4, 0); R('#97938b', 77, y + 60.4, 38, 3.6, 0);
    R('#c9c6bd', 116, y + 28, 7, 9, 0); R('#9da0a0', 118.6, y + 37, 1.6, 20, 0);
  },
  [SIDE](R, y) {
    for (const x of [22, 86]) { glass(R, x, y + 16, 20, 14); R('#d8d4cc', x - 2, y + 30, 24, 2, 0); }
    R('#c9c6bd', 52, y + 34, 7, 9, 0); R('#9da0a0', 54.5, y + 43, 1.6, 14, 0); // a gas meter and its pipe
  },
  [WINDOWS](R, y) {
    fascia(R, y);
    for (const x of [5, 69]) { glass(R, x, y + 15, 54, 40); R(FRAME, x + 26.4, y + 16, 1.2, 38, 0); }
  },
};
export function paintGround(R, kind) { for (const y of [0, 64]) { wall(R, y); PAINT[kind](R, y); } }

// What lights up at night over the two bays: [x, y, w, h]...
export const GROUND_LIT = {
  [LOBBY]: [[4, 13, 17, 44], [22, 13, 19, 44], [42, 13, 18, 44], [80, 13, 15, 48], [97, 13, 15, 48]],
  [SHOPFRONT]: [[7, 17, 24, 36], [33, 17, 24, 36], [72, 17, 16, 44], [95, 17, 26, 36]],
  [SHUTTER]: [[90.5, 7.4, 5, 2.6]],
  [HOUSE]: [[18, 19, 28, 22], [87, 19, 16, 44]],
  [SIDE]: [[24, 18, 16, 10]],
  [BASEMENT]: [[16, 13, 15, 21], [38, 51, 14, 6], [89, 15, 14, 15]],
  [WINDOWS]: [[7, 17, 24, 36], [33, 17, 24, 36], [71, 17, 24, 36], [97, 17, 24, 36]],
};
