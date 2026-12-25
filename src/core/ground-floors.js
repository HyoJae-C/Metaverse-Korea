// The bottom storey of the made walls at the all-1/4 size (core/facades.js):
// at that size you stand right at a wall, and the same window and balcony on
// every storey, down to the pavement, had no ground floor (Yozi 2026-12-26:
// "the proportions look wrong"). Each kind is one more layer of the wall
// textures, read for the first storey only, so it costs no triangles.
// 64 units = a bay (0.75 m) across, a storey (0.825 m) up; a person is ~44.
export const LOBBY = 1, SHOPFRONT = 2, SHUTTER = 3, HOUSE = 4, SIDE = 5, WINDOWS = 6;
export const GROUNDS = 6;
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
    doorGlass(R, 69, y + 15, 26); glass(R, 98, y + 15, 24, 40);
  },
  [SHUTTER](R, y) {
    R('#8d9399', 4, y + 8, 56, 6, 0); R('#b9bec2', 5, y + 14, 54, 49, 0);
    for (let k = 0; k < 12; k++) R('#9ba1a6', 5, y + 17 + k * 4, 54, 1, 0);
    R('#4c555b', 80, y + 13, 24, 51, 0); R('#66727a', 82, y + 15, 20, 48, 0); R('#d5d8da', 98, y + 38, 2, 5, 0);
  },
  [HOUSE](R, y) {
    glass(R, 16, y + 17, 32, 26, '#f1efe9'); for (let k = 0; k < 7; k++) R('#6b7076', 18 + k * 4.6, y + 18, 0.8, 24, 0); // a window behind its grille
    R('#d8d4cc', 14, y + 43, 36, 2.6, 0);
    R('#e9e5dc', 82, y + 11, 28, 53, 0); R('#6f4c35', 84.5, y + 13.5, 23, 48, 0); R('#59402f', 87, y + 17, 18, 16, 0); R('#59402f', 87, y + 37, 18, 20, 0); R('#e0c070', 103.5, y + 35, 2, 4, 0);
    R('#4b5056', 78, y + 7, 36, 3.6, 0); R('#a9a59d', 78, y + 61, 36, 3, 0); // its little roof, its step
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
  [SHOPFRONT]: [[7, 17, 24, 36], [33, 17, 24, 36], [71, 17, 10, 44], [83, 17, 10, 44], [100, 17, 20, 36]],
  [SHUTTER]: [[88, 8, 8, 3]],
  [HOUSE]: [[18, 19, 28, 22], [92, 10.6, 8, 2.4]],
  [SIDE]: [[24, 18, 16, 10]],
  [WINDOWS]: [[7, 17, 24, 36], [33, 17, 24, 36], [71, 17, 24, 36], [97, 17, 24, 36]],
};
