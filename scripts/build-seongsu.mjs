#!/usr/bin/env node
// Builds Seongsu's game map (public/regions/another-seoul/map.json) from the
// hand-made layout below. It is not a copy of a real map: only the big lines
// of the neighbourhood are kept (Achasan-ro under Line 2, Seongsui-ro,
// Yeonmujang-gil, Seoul Forest to the west, the Han River to the south), and
// the blocks are drawn so that the streets are lined with shops.
//
// Every block side that faces a shopping street gets small shop buildings
// ("lots"); the other sides get a few plain buildings. Shops in stores.json
// stand in front of a lot ("at": [x, z]); `--place` assigns free lots to the
// shops listed in PLACE below and writes those spots into stores.json.
//
//   node scripts/build-seongsu.mjs           # map.json only
//   node scripts/build-seongsu.mjs --place   # also re-place the shops
//
// Coordinates are metres: x east, z south, (0, 0) near Seongsu Station.

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { apgujeongBank } from './bike-bank.mjs';
import { toGame } from '../src/core/seoul-grid.js';
import { PARK_SPOT as RECURVE_SPOT, FIELD as RECURVE_FIELD } from '../src/core/recurve-site.js';
import { FORET_H, FORET_OUTLINE, FORET_TOWERS, FORET_DOOR, FORET_SITE, FORET_OFFICE, FORET_HALL, FORET_WALK, FORET_EXIT_WALKS, FORET_GATES, foretAt, foretHedges } from '../src/core/modu-foret-shape.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'public/regions/another-seoul');

// Deterministic "random" so the map only changes when the layout does.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261104);
const pick = (lo, hi) => lo + rand() * (hi - lo);
const r1 = (v) => Math.round(v * 10) / 10;
// One storey of a street building (core/world.js STOREY), and a height of lo–hi whole storeys.
const STOREY = 3.2;
const storeys = (lo, hi) => r1(STOREY * Math.min(hi, Math.floor(pick(lo, hi + 1))));

// Seongsu at 1/4 of the real size, like the rest of the map (docs/WORLD.md),
// its streets where they really are (OpenStreetMap, © OpenStreetMap
// contributors, ODbL; scripts/build-seongsu.mjs takes only the street lines,
// the blocks and buildings are made up). Seongsu Station (the Achasan-ro /
// Seongsui-ro crossing) is at (0, 0), its real place on the Seoul grid.
//
// Seongsu's streets are a grid turned about 20° from east-west: Achasan-ro
// (under Line 2) runs east-south-east, and so do Yeonmujang-gil and
// Ttukseom-ro; Seongsuil-ro, Seongsui-ro and Dongil-ro cross them. The grid
// is drawn in its own frame (u along Achasan-ro, v across it, towards the
// river; metres from the station) and turned onto the map by THETA.
// Wangsimni-ro (north-south) is Seoul Forest's east edge; the forest lies west
// of it, the Han River south.
export const WEST = -465;
// Seoul Forest reaches further: west to x -549 (the river and its path still
// start at WEST; west of it the region's water carries on) and north to its
// piece across Seoulsup-gil (z -181).
export const PARK_WEST = -549;
export const BOUNDS = [-600, -205, 430, 560]; // (the park's west and north edges: FOREST_W_X, FOREST_N)
const name = (ko, en, ja, zh) => ({ ko, en, ...(ja ? { ja } : {}), ...(zh ? { zh } : {}) });
export const THETA = (20.5 * Math.PI) / 180;
const COS = Math.cos(THETA), SIN = Math.sin(THETA);
// Grid frame -> map (x east, z south), and back.
export const toMap = ([u, v]) => [u * COS - v * SIN, u * SIN + v * COS];
export const toGrid = ([x, z]) => [x * COS + z * SIN, -x * SIN + z * COS];
// Wangsimni-ro (north-south, on the map): its real line (OpenStreetMap,
// /mnt/project-files/osm/seoul-forest.json, both carriageways averaged, at
// 1/4), from the forest's north edge down to Gangbyeonbuk-ro by the river.
// It bends: east to x -238 by Seoul Forest Station, west to -265 at the river.
const WANGSIMNI = [[-258.3, -200], [-257.4, -188], [-253.8, -150], [-248, -100], [-243.3, -55], [-238.9, -15], [-238, -4], [-239.3, 12], [-243, 30], [-248.5, 55], [-252.7, 76], [-258.8, 100], [-262, 125], [-262.7, 140], [-265, 173], [-265.8, 200]];
// Wangsimni-ro's middle at z (straight on past its two ends).
export const wangX = (z) => {
  const W = WANGSIMNI;
  let i = 1;
  while (i < W.length - 1 && z > W[i][1]) i++;
  const [x0, z0] = W[i - 1], [x1, z1] = W[i];
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
};
// Where Wangsimni-ro crosses grid line v (u along it).
const wangU = (v) => {
  let u = (-250 + v * SIN) / COS;
  for (let k = 0; k < 20; k++) u = (wangX(u * SIN + v * COS) + v * SIN) / COS;
  return u;
};
const EAST_U = 260 / COS; // Achasan-ro's east end, on the map's east edge

// ── Streets (grid frame) ──────────────────────────────────────────────────
// h: runs along the grid (u) at v; v: runs across it (v) at u. Measured from
// OpenStreetMap: Yeonmujang-gil 56 m from Achasan-ro, Ttukseom-ro 155 m,
// Seongdeokjeong-gil 198 m, Dulle-gil about 245 m; Seongsuil-ro 127 m west of
// the station, Seongsui-ro 30 m east, Yeonmujang 13-gil 77 m, 17-gil 145 m,
// Dongil-ro 195 m. The smaller lanes are left out (at 1/4 they would leave no
// room for a shop).
const STREETS = [
  { id: 'north', h: -62, from: -120, to: (260 - 62 * SIN) / COS, k: 'residential', w: 7 },
  { id: 'achasan', h: 0, from: wangU(0), to: EAST_U, k: 'secondary', w: 16, n: name('아차산로', 'Achasan-ro', '峨嵯山路', '峨嵯山路') },
  { id: 'yeonmujang', h: 56, from: -127, to: 195, k: 'residential', w: 9, n: name('연무장길', 'Yeonmujang-gil', 'ヨンムジャンギル', '练武场路') },
  { id: 'lane', h: 103, from: wangU(103), to: 195, k: 'residential', w: 7 },
  { id: 'ttukseom', h: 155, from: wangU(155), to: (260 + 155 * SIN) / COS, k: 'tertiary', w: 12, n: name('뚝섬로', 'Ttukseom-ro', 'トゥクソム路', '纛岛路') },
  { id: 'seongdeokjeong', h: 198, from: wangU(198), to: 195, k: 'residential', w: 7, n: name('성덕정길', 'Seongdeokjeong-gil', 'ソンドクチョンギル', '圣德亭路') },
  { id: 'dulle', h: 245, from: -127, to: 195, k: 'residential', w: 7, n: name('둘레길', 'Dulle-gil', 'トゥルレギル', '环路') },
  { id: 'seongsuil', v: -127, from: -62, to: 198, k: 'tertiary', w: 10, n: name('성수일로', 'Seongsuil-ro', '聖水一路', '圣水一路') },
  { id: 'brick', v: -60, from: 0, to: 155, k: 'walk', w: 5, n: name('붉은 벽돌 골목', 'Red Brick Lane', '赤レンガ路地', '红砖小巷') },
  { id: 'seongsui', v: 30, from: -110, to: 263, k: 'secondary', w: 14, n: name('성수이로', 'Seongsui-ro', '聖水二路', '圣水二路') },
  { id: 'east1', v: 77, from: 0, to: 155, k: 'residential', w: 7, n: name('연무장13길', 'Yeonmujang 13-gil', 'ヨンムジャン13ギル', '练武场13路') },
  { id: 'east2', v: 145, from: 0, to: 155, k: 'residential', w: 7, n: name('연무장17길', 'Yeonmujang 17-gil', 'ヨンムジャン17ギル', '练武场17路') },
  { id: 'dongil', v: 195, from: -110, to: 290, k: 'primary', w: 18, n: name('동일로', 'Dongil-ro', '東一路', '东一路') },
];
const S = Object.fromEntries(STREETS.map((s) => [s.id, s]));
const SIDEWALK = 2.5;
const CENTER = [0, 50]; // the middle of the shop streets, between the station and Yeonmujang-gil (grid frame)

// ── Seoul Forest ─────────────────────────────────────────────────────────
// The park's outline, its ponds and the roads through and round it are the
// real ones at 1/4 (OpenStreetMap, scripts/data/seoul-forest-osm.json):
// Ttukseom-ro cuts across it (in the Rainbow Tunnel under the middle of the
// park, so only its two open ends are drawn), Gosanja-ro runs down its west
// side to Ttukseom-ro (south of there it climbs onto Seongsu Bridge over the
// park, not drawn), Gwangnaru-ro and Seoulsup-gil along the north, and a
// piece of the park lies across Seoulsup-gil. The towers by Seoul Forest
// Station stand in the corner by Wangsimni-ro that is not park.
// What is in the park is drawn below in its own old frame (old = world +
// 130, 154) and moved as one piece by FOREST_SHIFT.
export const FOREST_SHIFT = [-130, -154];
const OLD_WEST = -335;
const shift = ([x, z]) => [r1(x + FOREST_SHIFT[0]), r1(z + FOREST_SHIFT[1])];
const oldF = ([x, z]) => [r1(x - FOREST_SHIFT[0]), r1(z - FOREST_SHIFT[1])]; // world -> old frame
const forestE = (z) => r1(wangX(z) - 5); // the forest's east edge at z, Wangsimni-ro's west side
// The forest's east edge from z0 to z1, one point at each bend of the road.
const forestEdge = (z0, z1) => {
  const zs = [z0, ...WANGSIMNI.map(([, z]) => z).filter((z) => z > Math.min(z0, z1) && z < Math.max(z0, z1)), z1];
  if (z0 > z1) zs.sort((a, b) => b - a); else zs.sort((a, b) => a - b);
  return zs.map((z) => [forestE(z), z]);
};
// The forest's south edge (Gangbyeonbuk-ro runs between it and the river), west to east.
const FOREST_EDGE = [[WEST, 94], [-440, 103], [-400, 121], [-360, 143], [-320, 160], [-280, 178], [forestE(185), 185]];
const SF = JSON.parse(await readFile(path.join(root, 'scripts/data/seoul-forest-osm.json'), 'utf8'));
// The roads (both carriageways averaged), west to east / north to south.
const TTUKSEOM_N = name('뚝섬로', 'Ttukseom-ro', 'トゥクソム路', '纛岛路');
const FOREST_ROADS = [
  { k: 'tertiary', w: 12, n: TTUKSEOM_N, p: [[r1(wangX(72)), 72], [-265, 73], [-299, 62], [-312, 61]] }, // to the Rainbow Tunnel's east end
  { k: 'tertiary', w: 12, n: TTUKSEOM_N, p: [[-381, 37], [-405, 28], [-430, 17], [-450, 9.5], [-476, -4.5], [-495, -12.5], [PARK_WEST, -35]] }, // from its west end on to Yongbi Bridge
  { k: 'primary', w: 16, n: name('고산자로', 'Gosanja-ro', '高山子路', '高山子路'), p: [[-447, -185], [-440, -159], [-430, -117], [-424, -78], [-421, -60], [-423.5, -36], [-427, -6], [-430, 17]] },
  { k: 'secondary', w: 12, n: name('광나루로', 'Gwangnaru-ro', 'クァンナル路', '广渡路'), p: [[-397, -114], [-407, -103], [-418, -85], [-424, -78], [-436, -61], [-448, -44], [-462, -31], [-480, -17], [-495, -12.5]] },
];
// Yozi's choice (2026-11-10): the park is a little bigger than the real one
// on three sides, not toward the river. East, it fills the corner by Seoul
// Forest Station (really towers) from Seoulsup-gil down to Ttukseom-ro; north,
// the land round its north piece up to z -200 (FOREST_N); west, the land past
// Gosanja-ro's end between Itaewon-ro and the riverside grass (FOREST_W, to x
// -600). The real outline had been cut into thin strips by the real roads, so
// the park felt small and bare.
const FOREST_FILL_N = [[-385, -102], [-362, -93], [-348, -88], [-336, -86], [-318, -87], [-289, -88], [-262, -90], ...forestEdge(-87, 64), [-265, 65], [-299, 54]]; // along Seoulsup-gil's south side, down Wangsimni-ro and along Ttukseom-ro's north side
export const FOREST_W_X = -600;
const FOREST_N = [[-390.8, -118.7], [-424, -125], [-432, -159], [-438, -185], [-440, -200], ...forestEdge(-200, -101), [-262, -104], [-289, -102], [-318, -101], [-336, -100], [-349, -102], [-363, -101], [-392, -107], [-389.7, -112.2], [-363.5, -102.9], [-357.9, -109.4], [-352.3, -108.1], [-295, -117.4], [-296.6, -136.2], [-304.2, -181.5], [-306.7, -181.5], [-348.9, -159.1], [-385.2, -126.3]]; // round the north piece (not inside it), down to Seoulsup-gil
const FOREST_W = [[-504, -6], [PARK_WEST, -27], [-614, -26], [FOREST_W_X, -14], [FOREST_W_X, 48], [-560, 52], [PARK_WEST, 47], [PARK_WEST, 37]];
// The park: the real outline, its south edge the riverside grass's (FOREST_EDGE),
// round Ttukseom-ro's open ends and along Gosanja-ro; and the piece north of Seoulsup-gil.
const FOREST_PARK = [[-323, 60], [-263, 79], ...forestEdge(79, 185).slice(0, -1), ...FOREST_EDGE.slice().reverse(), [-538, 58], [PARK_WEST, 47], [PARK_WEST, 37], [-504, -10], [-445, 19], [-436, 24], [-429, 24], [-380, 42], [-379, 33], [-418, 18], [-423, 12], [-412, -67], [-404, -102], [-399, -111], [-389, -107], ...FOREST_FILL_N, [-314, 53], [-322, 54]];
const FOREST_NORTH = SF.park[1];
// The towers by Seoul Forest Station: the corner is park (Yozi 2026-11-10),
// but for Modumodu Foret, the two home towers on their real spots (Yozi
// 2026-11-29; core/modu-foret-shape.js). The park stays all round them.

// Ttukseom Han River Park (game/han-parks.js; core/han-park.js builds what
// the map can't draw) lies at its real place, east of Cheongdam Bridge, on a
// straight bank: its own frame has the bank's edge at Z = 0 (the river Z < 0,
// the land Z > 0) and X growing west along the bank, which there runs east a
// little south of east (PARK_TILT). parkAt(X, Z) is where a point of the park is on the map.
export const PARK_X = 300, PARK_BANK = 432;
export const PARK_TILT = (9.2 * Math.PI) / 180;
export const PARK_RY = Math.PI - PARK_TILT;
const PC = Math.cos(PARK_RY), PS = Math.sin(PARK_RY);
export const parkAt = (X, Z) => [r1(PARK_X + X * PC + Z * PS), r1(PARK_BANK - X * PS + Z * PC)];
const parkX = (x, Z) => (PARK_X + Z * PS - x) / -PC; // the park's X where its line Z crosses map x
// Jamsil Bridge (Songpa's Songpa-daero, x 430..446): the riverside ends there.
export const BRIDGE_X = 430;

// The Han River's north bank: the real one (OpenStreetMap) from Seoul Forest
// to Ttukseom Han River Park, then the park's straight bank (within about
// 10 m of the real one) to Jamsil Bridge.
const REAL_BANK = [[-240, 212], [-200, 226], [-160, 239], [-120, 253], [-80, 268], [-40, 282], [0, 297], [40, 319], [80, 346], [120, 372], [160, 396], [260, 442]];
const PARK_BANK_LINE = [parkAt(123, 0), parkAt(parkX(BRIDGE_X, 0), 0)];
const RIVER_EDGE = [[WEST, 126], [-440, 135], [-400, 151], [-360, 168], [-320, 186], [-280, 201], ...REAL_BANK.slice(0, -1), ...PARK_BANK_LINE];
const bankZ = (x) => {
  for (let i = 1; i < RIVER_EDGE.length; i++) {
    const [x0, z0] = RIVER_EDGE[i - 1], [x1, z1] = RIVER_EDGE[i];
    if (x <= x1) return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
  }
  return RIVER_EDGE.at(-1)[1];
};
// Where buildings stop on the river side: 20 m before the real bank, and
// never past z 352 (the blocks south of Ttukseom-ro end there). Between there
// and the bank: riverside grass and the Han River path.
const realBankZ = (x) => {
  for (let i = 1; i < REAL_BANK.length; i++) {
    const [x0, z0] = REAL_BANK[i - 1], [x1, z1] = REAL_BANK[i];
    if (x <= x1) return z0 + ((z1 - z0) * (x - x0)) / (x1 - x0);
  }
  return REAL_BANK.at(-1)[1];
};
const landZ = (x) => Math.min(352, (x < -240 ? bankZ(x) : realBankZ(x)) - 20);
// How far south the game's water reaches (east to west): the real south bank
// (Songpa's, OpenStreetMap) from the map's east edge to x 0, then about the
// real Han's width from the bank; region.json water carries on east of the
// map (past Jamsil Bridge) and west of Seoul Forest.
// West of x 0 (Apgujeong) the bank is drawn from the real bike path beside
// it (scripts/bike-bank.mjs); it meets the region's water at [WEST, 300].
const RIVER_SOUTH = [[BRIDGE_X, 705], [400, 699], [350, 690], [300, 681], [250, 672], [200, 650], [150, 611], [100, 578], [50, 546], ...apgujeongBank(WEST + 1, 0).reverse(), [WEST, 300]];
// The Han River path: 7 m up from the bank, then along the park (Z 14) to Jamsil Bridge.
const RIVER_PATH = [...RIVER_EDGE.slice(0, -2).map(([x, z]) => [x, r1(z - 7)]), parkAt(123, 14), parkAt(parkX(BRIDGE_X, 14), 14)];

// Paths through Seoul Forest (old frame; moved with the forest below).
const WALKS = [
  // From Seongsuil-ro (now Seoulsup-gil) by the forest's corner, round the greenhouse and the rose garden, to the south end.
  { w: 4, p: [[-185, 65], [-188, 129], [-178, 169], [-196, 216], [-190, 264], [-136, 322]], n: name('서울숲 산책길', 'Seoul Forest Trail', 'ソウルの森散策路', '首尔林步道') },
  { w: 3, p: [[-206, 194], [-187.6, 194]] }, // Metasequoia Avenue to the trail
];

// ── Blocks ────────────────────────────────────────────────────────────────
// Each block lies between four streets (or an edge) of the grid frame and
// says what each side holds: 'shop' (small shop buildings), 'plain' (a few
// long buildings) or 'open' (nothing). `area` paints the ground (plaza,
// park, grass). `depth` is the depth of its shop rows (12 m unless the block
// is shallow). Once turned onto the map, the blocks are cut back to
// Wangsimni-ro, the map's edges and the riverside (see "Onto the map").
const E = (v) => ({ edge: v }); // no street
const WEST_U = E(-290), EAST_U_EDGE = E(290);
const B = [
  // North of Achasan-ro: offices along the Line 2 viaduct, and right across
  // from Seongsu Station a 60 m screen tower (region.json "screens").
  { x: [WEST_U, 'seongsuil'], z: [E(-200), 'achasan'], sides: { s: 'plain' }, tall: true, real: true }, // (real: see "The real big buildings")
  { x: ['seongsuil', -35], z: ['north', 'achasan'], sides: { s: 'plain' }, tall: true },
  { x: [-35, 'seongsui'], z: ['north', 'achasan'], sides: { s: 'plain' }, h: 60, wide: { s: 2 } }, // (room for Seongsu Station's exits 1 and 2)
  { x: ['seongsui', 'dongil'], z: ['north', 'achasan'], sides: { s: 'plain' }, tall: true },
  { x: ['dongil', EAST_U_EDGE], z: ['north', 'achasan'], sides: { s: 'plain' } },
  { x: ['seongsuil', 'seongsui'], z: [E(-200), 'north'], sides: { s: 'plain' } },
  { x: ['seongsui', 'dongil'], z: [E(-200), 'north'], sides: { s: 'plain' } },
  { x: ['dongil', EAST_U_EDGE], z: [E(-200), 'north'], sides: { s: 'plain' } },
  // Achasan-ro to Yeonmujang-gil. The shops crowd into the blocks between
  // Seongsuil-ro and Yeonmujang 17-gil, Seongsu's busiest shopping alleys
  // (round Yeonmujang-gil); west of Seongsuil-ro (on to Wangsimni-ro by
  // Ttukseom Station) and east of 17-gil are offices.
  { x: [WEST_U, 'seongsuil'], z: ['achasan', 'lane'], sides: { n: 'plain' }, real: true },
  { x: ['seongsuil', 'brick'], z: ['achasan', 'yeonmujang'], sides: { n: 'shop', e: 'shop', s: 'shop', w: 'plain' } },
  // Seongsu Square, by the station: shops along Achasan-ro, the square behind them, open to Yeonmujang-gil.
  // Its sidewalk on Achasan-ro is 2 m wider, for Seongsu Station's exits 3 and 4.
  { x: ['brick', 'seongsui'], z: ['achasan', 'yeonmujang'], sides: { n: 'shop' }, depth: 8, area: 'plaza', square: true, cut: { ne: 16 }, wide: { n: 2 } },
  { x: ['seongsui', 'east1'], z: ['achasan', 'yeonmujang'], sides: { n: 'shop', w: 'shop', s: 'shop' }, cut: { nw: 16 } },
  { x: ['east1', 'east2'], z: ['achasan', 'yeonmujang'], sides: { n: 'shop', s: 'shop', e: 'plain' } },
  { x: ['east2', 'dongil'], z: ['achasan', 'yeonmujang'], sides: { n: 'plain' } },
  { x: ['dongil', EAST_U_EDGE], z: ['achasan', 'yeonmujang'], sides: {}, area: 'park' },
  // Yeonmujang-gil to the lane (two rows, back to back), with the pop-up square.
  { x: ['seongsuil', 'brick'], z: ['yeonmujang', 'lane'], sides: { n: 'shop', s: 'shop' } },
  { x: ['brick', 'seongsui'], z: ['yeonmujang', 'lane'], sides: { n: 'shop', s: 'shop' } },
  { x: ['seongsui', 'east1'], z: ['yeonmujang', 'lane'], sides: { n: 'shop', w: 'shop', s: 'shop' }, area: 'plaza', popup: true },
  { x: ['east1', 'east2'], z: ['yeonmujang', 'lane'], sides: { n: 'shop', s: 'shop' } },
  { x: ['east2', 'dongil'], z: ['yeonmujang', 'lane'], sides: { n: 'plain' } },
  { x: ['dongil', EAST_U_EDGE], z: ['yeonmujang', 'ttukseom'], sides: { w: 'plain', n: 'plain' }, tall: true },
  // The lane to Ttukseom-ro.
  { x: [WEST_U, 'seongsuil'], z: ['lane', 'ttukseom'], sides: { n: 'plain', s: 'plain' }, real: true },
  { x: ['seongsuil', 'brick'], z: ['lane', 'ttukseom'], sides: { n: 'shop', s: 'shop' } },
  { x: ['brick', 'seongsui'], z: ['lane', 'ttukseom'], sides: { n: 'shop', s: 'shop' } },
  { x: ['seongsui', 'east1'], z: ['lane', 'ttukseom'], sides: { n: 'shop', s: 'shop' } },
  { x: ['east1', 'east2'], z: ['lane', 'ttukseom'], sides: { n: 'shop', s: 'shop' } },
  { x: ['east2', 'dongil'], z: ['lane', 'ttukseom'], sides: { n: 'plain' } },
  // South of Ttukseom-ro, down to the river: quieter streets.
  { x: [WEST_U, 'seongsuil'], z: ['ttukseom', 'seongdeokjeong'], sides: { n: 'plain' } },
  { x: ['seongsuil', 'seongsui'], z: ['ttukseom', 'seongdeokjeong'], sides: { n: 'plain' } },
  { x: ['seongsui', 'dongil'], z: ['ttukseom', 'seongdeokjeong'], sides: { n: 'plain' } },
  { x: ['dongil', EAST_U_EDGE], z: ['ttukseom', 'dulle'], sides: { w: 'plain', n: 'plain' } },
  { x: [WEST_U, 'seongsuil'], z: ['seongdeokjeong', E(300)], sides: { n: 'plain' } },
  { x: ['seongsuil', 'seongsui'], z: ['seongdeokjeong', 'dulle'], sides: { n: 'plain', s: 'plain' }, area: 'grass' },
  { x: ['seongsui', 'dongil'], z: ['seongdeokjeong', 'dulle'], sides: { n: 'plain', s: 'plain' } },
  { x: ['seongsuil', 'seongsui'], z: ['dulle', E(300)], sides: { n: 'plain' } },
  { x: ['seongsui', 'dongil'], z: ['dulle', E(300)], sides: { n: 'plain' } },
  { x: ['dongil', EAST_U_EDGE], z: ['dulle', E(300)], sides: { w: 'plain', n: 'plain' } },
];

// The land's edge (landZ) from Wangsimni-ro to the map's east edge (x 258).
const LAND_W = forestE(185);
const LAND_EDGE = [LAND_W, ...REAL_BANK.map(([x]) => x).filter((x) => x > LAND_W && x < 258), 258].map((x) => [x, r1(landZ(x))]);
{ // (and where it meets z 352)
  const i = LAND_EDGE.findIndex(([, z]) => z >= 352);
  if (i > 0 && LAND_EDGE[i - 1][1] < 352) {
    const [x0] = LAND_EDGE[i - 1], [x1] = LAND_EDGE[i];
    let a = x0, b = x1;
    for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (landZ(m) < 352) a = m; else b = m; }
    LAND_EDGE.splice(i, 0, [r1(b), 352]);
  }
}
// Parks and the river (not blocks: no buildings).
const AREAS = [
  // Seoul Forest (wooded), from Seoulsup-gil down to the riverside grass, west of Wangsimni-ro.
  { k: 'park', trees: true, p: FOREST_PARK },
  { k: 'park', trees: true, p: FOREST_NORTH },
  { k: 'park', trees: true, p: FOREST_N },
  { k: 'park', trees: true, p: FOREST_W },
  // West of WEST: grass from the park down to the river (the region's water).
  { k: 'grass', p: [[PARK_WEST, 52], [-538, 58], [WEST, 94], [WEST, 126], [-491.4, 115], [-537.8, 101.1], [PARK_WEST, 99]] },
  // Its ponds (water, with blockers below): Seoul Forest Lake, the Mirror Pond, the wetland north of Seoulsup-gil and the small ones.
  ...SF.ponds.map((w) => ({ k: 'water', p: w.p })),
  // Riverside grass (Han River park): under the forest, then along the river.
  { k: 'grass', p: [...FOREST_EDGE, ...LAND_EDGE, parkAt(parkX(258, 40), 40), parkAt(parkX(BRIDGE_X, 40), 40), ...RIVER_EDGE.slice().reverse()] },
  { k: 'water', p: [...RIVER_EDGE, ...RIVER_SOUTH] }, // Han River
];
// Ttukseom Han River Park, laid on the street in its own frame (parkAt,
// above) between the river and the Han River path (Z 14), with the riverside
// walk above it (Z 34). Facing the river, west is to the right (X grows west):
//  - the fishing pier and the fish buyer;
//  - where the west walk down from the riverside walk (X 75) meets the river path: the
//    DAILY MART kiosk with its ramen machine and parasol tables, then the
//    Riverside Market's six stalls;
//  - the open lawn for the drone light show (core/drone-show.js), with the
//    launch barge out on the water in front of it and the show's board by
//    the railing (picnic mats and frisbees go here too);
//  - the duck boat dock by the other walk down (X -65), and a quiet end
//    with benches under trees.
const DRONES_X = -4; // the barge and the drones' sky (X 139)
export const PARK = {
  bounds: [-123, -52, 123, 17], // bank to the path, and out on its water to the barge
  layout: {
    paving: [[26, 0.4, 112, 9.2, '#d9c7a6']],
    rail: [-122, 122],
    pier: { x: 100, len: 9 },
    fishBuy: [92, 4.2, 0],
    bait: [95.2, 4.2, 0],
    fishing: [[114, 0.75], [106, 0.75], [100, -8.2], [84, 0.75]],
    kiosk: [68, 6.6, Math.PI], // DAILY MART, facing the river
    tables: [[59.6, 3.4], [76.4, 3.4]],
    market: {
      spots: [[32, 7.6, Math.PI], [34.8, 7.6, Math.PI], [37.6, 7.6, Math.PI], [40.4, 7.6, Math.PI], [43.2, 7.6, Math.PI], [46, 7.6, Math.PI]],
      tables: [[36.4, 3.6], [44.2, 4.6]],
      board: [50.8, 8.2, Math.PI],
    },
    drones: {
      x: DRONES_X,
      sign: [DRONES_X - 4.6, 0.75, 0],
      // (in the show's own metres: 4 m towards the river from the park's)
      mats: [{ x: -8.6, z: 4.6, color: '#3f7fd0' }, { x: 9.4, z: 3.6, color: '#e8708f' }],
      rail: [[-14.5, -2.5], [14.8, -2.4]],
    },
    skyline: { z: -150, x0: DRONES_X - 95 }, // Cheongdam across the water (lit at night)
    dock: -78,
    duckWater: { minX: -100, maxX: -56, minZ: -38 },
    lamps: [[110, 2.6], [80, 2.6], [54, 2.6], [24, 2.6], [-36, 2.6], [-60, 2.6], [-96, 2.6]],
    benches: [[-46, 3.4], [-100, 3.4], [-112, 3.4]],
    beds: [[20, 6.4, 3], [-32, 6.4, 3], [-62, 6.4, 2.6]],
    trees: [[118, 7.2], [-92, 7.4], [-106, 7], [-118, 7.4]],
    bushes: [[24, 9.2], [-34, 9.4], [-88, 8.2]],
  },
};
const PARK_LAWN = [-30, 22]; // the drone show's lawn (x): picnic mats and frisbees
// (the lawn in the street's metres: no trees, the picnic lawn)
const lawnArea = { k: 'grass', lawn: true, p: [parkAt(-PARK_LAWN[1], 11.4), parkAt(-PARK_LAWN[0], 11.4), parkAt(-PARK_LAWN[0], 1.2), parkAt(-PARK_LAWN[1], 1.2)] };
AREAS.push(lawnArea);
// A building placed by hand: the Seoul Forest Culture Center (old frame).
const EXTRA = [
  { h: 6, p: [[-232, 120], [-216, 120], [-216, 132], [-232, 132]], tag: 'forest' }, // Seoul Forest Culture Center (stores.json seoul-forest-culture; door on the north side)
];
const BLOCKERS = [];

// ── Seoul Forest decor ──────────────────────────────────────────────────
// A round rose garden off the trail, benches along the paths, and ice cream
// sculptures (art by Yozi, public/models/icecream): one of each flavour, all
// the same size, each at its own spot in the park.
// Landmarks are drawn by core/landmarks.js + core/park-art.js; "clear" keeps
// the park's trees away; the sculptures and benches also get blockers.
const FOREST_TRAIL = WALKS[0].p;
const LANDMARKS = [];
const r2 = (v) => Math.round(v * 100) / 100;
const faceTo = (x, z, tx, tz) => r2(Math.atan2(tx - x, tz - z));
// A w × d box turned by ry (the same turn as a three.js group's rotation.y).
function rotBox(x, z, w, d, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]
    .map(([lx, lz]) => [r2(x + lx * c + lz * s), r2(z - lx * s + lz * c)]);
}
function bench(x, z, ry) {
  LANDMARKS.push({ type: 'bench', x: r2(x), z: r2(z), ry: r2(ry), clear: 2.2 });
  BLOCKERS.push({ p: rotBox(x, z, 2.3, 0.6, ry) }); // (core/park-art.js: a 2.2 m bench, three seats)
}
const ICE_S = 1.6; // every sculpture this many times the 2.8 m model
function sculpture(model, x, z, ry, s = ICE_S) {
  LANDMARKS.push({ type: 'icecream', model, x: r2(x), z: r2(z), ry: r2(ry), s, clear: 2 + s });
  BLOCKERS.push({ p: rotBox(x, z, 1.25 * s, 1.25 * s, ry) });
}
// A point on the trail (segment i, t along it) and its sideways normal.
function onTrail(i, t, side) {
  const [x1, z1] = FOREST_TRAIL[i], [x2, z2] = FOREST_TRAIL[i + 1];
  const len = Math.hypot(x2 - x1, z2 - z1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
  const px = x1 + (x2 - x1) * t, pz = z1 + (z2 - z1) * t;
  return { px, pz, x: px - uz * side, z: pz + ux * side };
}
// Rose garden: beds in two rings, cross paths, arches, a sculpture in the middle.
const GARDEN = { x: -148, z: 280, r: 14 };
LANDMARKS.push({ type: 'rosegarden', x: GARDEN.x, z: GARDEN.z, r: GARDEN.r, clear: GARDEN.r + 3, label: name('장미정원', 'Rose Garden', 'バラ園', '玫瑰园') });
WALKS.push({ w: 3, p: [[-175.1, GARDEN.z], [GARDEN.x - GARDEN.r - 0.5, GARDEN.z]] }); // from the trail to the garden's west arch
sculpture('strawberry', GARDEN.x, GARDEN.z, faceTo(GARDEN.x, GARDEN.z, GARDEN.x - 20, GARDEN.z)); // the garden's middle, facing its path in
for (let k = 0; k < 4; k++) { // benches in the ring path, on the diagonals, facing the middle
  const a = Math.PI / 4 + (k * Math.PI) / 2, x = GARDEN.x + Math.cos(a) * 9.1, z = GARDEN.z + Math.sin(a) * 9.1;
  bench(x, z, faceTo(x, z, GARDEN.x, GARDEN.z));
}
// Benches along the trail, facing it, alternating sides.
[[0, 0.35, 1], [0, 0.75, -1], [1, 0.3, 1], [1, 0.7, -1], [2, 0.25, -1], [2, 0.6, 1], [3, 0.4, 1], [3, 0.8, -1]].forEach(([i, t, side]) => {
  const p = onTrail(i, t, side * 3.4);
  bench(p.x, p.z, faceTo(p.x, p.z, p.px, p.pz));
});
// The chocolate one greets you at the north end of Metasequoia Avenue (below):
// at the very front on the right as you walk in from Seoulsup-gil, across the
// path from the avenue's sign (mirrored), facing the street.
const AV = { x: -208, z0: 94, z1: 254 }; // Metasequoia Avenue (below)
sculpture('chocolate', AV.x - 3.4, AV.z0 + 1.6, Math.PI);
// A grassy hill with wooden stairs up to a look-out deck, south of the
// culture center (walkable: core/park-art.js hillY). The stairs face
// Metasequoia Avenue, with a path across to it.
// A wide flat top with a big round deck, and the soft serve sculpture on it.
const HILL = { x: -260, z: 242, r: 18, h: 4.5, top: 8.5, deck: 7 };
LANDMARKS.push({ type: 'hill', x: HILL.x, z: HILL.z, r: HILL.r, h: HILL.h, top: HILL.top, deck: HILL.deck, ry: faceTo(HILL.x, HILL.z, AV.x, HILL.z), clear: HILL.r + 2 });
LANDMARKS.push({ type: 'icecream', model: 'soft-serve', x: HILL.x, z: HILL.z, y: HILL.h + 0.12, ry: faceTo(HILL.x, HILL.z, AV.x, HILL.z), s: ICE_S, clear: 2 + ICE_S });
BLOCKERS.push({ p: rotBox(HILL.x, HILL.z, 1.25 * ICE_S, 1.25 * ICE_S, 0) });
WALKS.push({ w: 3, p: [[AV.x - 2, HILL.z], [HILL.x + HILL.r + 0.5, HILL.z]] }); // from the avenue to the foot of the stairs
// 소프트콘언덕 (Soft Cone Hill): named after the soft serve on top; a sign by the stairs.
const HILL_NAME = name('소프트콘언덕', 'Soft Cone Hill', 'ソフトクリームの丘', '甜筒山丘');
LANDMARKS.find((l) => l.type === 'hill').label = HILL_NAME;
LANDMARKS.push({ type: 'sign', x: HILL.x + HILL.r + 1.5, z: HILL.z + 3.2, ry: Math.PI / 2, clear: 1.5, title: HILL_NAME,
  text: name('나무 계단을 올라가면 넓은 전망 데크와 하얀 소프트콘 조각이 있어요. 서울숲이 한눈에 보여요!',
    'Climb the wooden stairs to a wide look-out deck and the white soft serve sculpture. You can see all of Seoul Forest!',
    '木の階段を上ると、広い展望デッキと白いソフトクリームの彫刻があります。ソウルの森が一望できます！',
    '登上木台阶，就是宽敞的观景台和白色甜筒雕塑，可以一览首尔林！') });
// Metasequoia Avenue: a long straight path north to south through the wood,
// lined both sides with tall trees in autumn orange (core/park-art.js
// avenue). Its walk keeps the other trees back ("clear"); the avenue's own
// trees skip the spots where something else stands (benches, the trail).
{
  const AX = AV.x, Z0 = AV.z0, Z1 = AV.z1, OFF = 4.5, GAP = 6;
  WALKS.push({ w: 4, p: [[AX, Z0 - 32], [AX, Z0]] }); // in from Seoulsup-gil
  WALKS.push({ w: 4, clear: 5, p: [[AX, Z0], [AX, Z1]], n: name('메타세쿼이아길', 'Metasequoia Avenue', 'メタセコイア並木', '水杉大道') });
  LANDMARKS.push({ type: 'sign', x: AX + 3.4, z: Z0 + 1.6, ry: Math.PI, clear: 1.5, // at the north end, facing people coming in
    title: name('메타세쿼이아길', 'Metasequoia Avenue', 'メタセコイア並木', '水杉大道'),
    text: name('키 큰 메타세쿼이아가 양옆으로 늘어선 숲길이에요. 가을에는 주황빛 나무 터널이 돼요. 길 끝에서 서울숲 스탬프를 찍어 보세요!',
      'A forest walk lined with tall metasequoia trees, an orange tree tunnel in autumn. Get the Seoul Forest stamp at the far end!',
      '背の高いメタセコイアが両側に並ぶ森の道。秋にはオレンジ色の木のトンネルに。道の先でソウルの森のスタンプを押してね！',
      '两旁种满高大水杉的林间小路，秋天会变成橙色的树木隧道。到路尽头盖个首尔林印章吧！') });
  const avoid = [...LANDMARKS.filter((l) => l.clear && Number.isFinite(l.x)).map((l) => [l.x, l.z, l.clear]), [-194, 184, 3], [-204.6, 246, 1.6]]; // (+ the meeting sign (zones.json A-7), the stamp stand (data/stamps.js))
  const nearWalk = (x, z) => WALKS.some((w) => w.p.some((q, i) => {
    const r = w.p[i + 1];
    if (!r || (w.p[0][0] === AX && w.p.length === 2)) return false;
    const dx = r[0] - q[0], dz = r[1] - q[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (z - q[1]) * dz) / l2));
    return Math.hypot(q[0] + t * dx - x, q[1] + t * dz - z) < w.w / 2 + 1.5;
  }));
  const trees = [];
  for (let z = Z0 + 3; z < Z1 - 1; z += GAP) {
    for (const side of [-1, 1]) {
      const x = AX + side * OFF;
      if (avoid.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr) || nearWalk(x, z)) continue;
      trees.push([r2(x), r2(z)]);
    }
  }
  LANDMARKS.push({ type: 'avenue', trees });
}
// A butterfly greenhouse on the lawn east of the trail (glass walls, plants,
// butterflies, the mint chocolate sculpture in the middle), its door on the
// north side where the path comes in; outside it to the south, a round pond
// with a fountain and benches to sit by it.
const GH = { x: -170, z: 239, w: 14, d: 10, door: 2.6 };
LANDMARKS.push({ type: 'greenhouse', x: GH.x, z: GH.z, w: GH.w, d: GH.d, door: GH.door, clear: 10, label: name('나비 온실', 'Butterfly Greenhouse', '蝶の温室', '蝴蝶温室') });
WALKS.push({ w: 3, p: [[-193.8, GH.z - GH.d / 2 - 0.5], [GH.x, GH.z - GH.d / 2 - 0.5]] }); // from the trail to the door
{ // glass walls (the north one with the door gap)
  const { x, z, w, d, door } = GH, t = 0.3;
  const wall = (cx, cz, sx, sz) => BLOCKERS.push({ p: rotBox(cx, cz, sx, sz, 0) });
  wall(x, z + d / 2, w, t); wall(x - w / 2, z, t, d); wall(x + w / 2, z, t, d);
  const side = (w - door) / 2;
  wall(x - w / 2 + side / 2, z - d / 2, side, t); wall(x + w / 2 - side / 2, z - d / 2, side, t);
}
const POND = { x: GH.x, z: GH.z + GH.d / 2 + 9, r: 5.5 };
LANDMARKS.push({ type: 'pond', x: POND.x, z: POND.z, r: POND.r, statue: true, clear: POND.r + 3 });
// The mint chocolate sculpture stands on top of the fountain, turned a quarter to the right (clockwise seen from above).
LANDMARKS.push({ type: 'icecream', model: 'mint-chocolate', x: POND.x, z: POND.z, y: 1.3, ry: -Math.PI / 2, s: ICE_S, reach: POND.r + 1.5, clear: 2 + ICE_S });
// Signs (core/park-signs.js): Korean, or the player's language with signs translated.
LANDMARKS.push({ type: 'sign', x: GH.x + 3.6, z: GH.z - GH.d / 2 - 2.2, ry: Math.PI, clear: 1.5,
  title: name('나비 온실', 'Butterfly Greenhouse', '蝶の温室', '蝴蝶温室'),
  text: name('따뜻한 유리 온실 안에서 나비들이 꽃 사이를 날아다녀요. 천천히 걸으며 구경해 보세요. 밖에는 분수 연못이 있어요.',
    'Butterflies flutter among the flowers in this warm glass house. Walk in slowly and enjoy them. The fountain pond is just outside.',
    '暖かいガラスの温室で、蝶が花のあいだを飛んでいます。ゆっくり歩いて眺めてね。外には噴水の池があります。',
    '在温暖的玻璃温室里，蝴蝶在花丛间飞舞。慢慢走，好好欣赏吧。外面还有喷泉池。') });
BLOCKERS.push({ p: Array.from({ length: 12 }, (_, k) => [r2(POND.x + Math.cos((k * Math.PI) / 6) * (POND.r + 0.3)), r2(POND.z + Math.sin((k * Math.PI) / 6) * (POND.r + 0.3))]) });
for (const a of [Math.PI * 0.15, Math.PI * 0.5, Math.PI * 0.85]) { // benches round the pond, facing the fountain
  const bx = POND.x + Math.cos(a) * (POND.r + 2.2), bz = POND.z + Math.sin(a) * (POND.r + 2.2);
  bench(bx, bz, faceTo(bx, bz, POND.x, POND.z));
}

// ── The west wood (x WEST…-260) and round the culture center ────────────
// The river cuts the forest's south-west corner off, so what stood there
// (the galleries, the hill, two flower gardens) is round the culture center
// now. A trail from Metasequoia Avenue past the center into the west wood
// and up to Seoulsup-gil, three small forest galleries (stores.json
// forest-gallery-1…3, interiors from core/culture.js) and four themed flower
// gardens (core/park-art.js flowergarden), each with a sign.
// (from the avenue past the small ponds and under Seongsu Bridge into the
// wood west of Gosanja-ro, and up to Ttukseom-ro)
const WEST_TRAIL = [[-206, 226], [-242, 216], [-270, 210], [-295, 206], [-318, 216], [-318, 163.5]];
WALKS.push({ w: 3, p: WEST_TRAIL, n: name('서쪽 숲길', 'West Wood Trail', '西の森の小道', '西林小径') });
WALKS.push({ w: 3, p: [[-238, 54], [-238, 145], [-206, 145]] }); // Seoulsup-gil to the avenue, between gallery 3 and the culture center, past the lake
// Galleries: a 12 × 9 m pavilion each, door on the side facing the trail.
const GALLERIES = [
  { id: 'forest-gallery-1', x0: -336, z0: 180, face: 'e', to: [-318, 184.5] },
  { id: 'forest-gallery-2', x0: -336, z0: 200, face: 'e', to: [-318, 204.5] },
  { id: 'forest-gallery-3', x0: -262, z0: 96, face: 'e', to: [-238, 100.5], clear: 3 }, // (clear: no tree right of the door hides the sign, Yozi 2026-11-16)
];
for (const gl of GALLERIES) {
  const [w, d] = [12, 9];
  EXTRA.push({ h: 5.5, p: [[gl.x0, gl.z0], [gl.x0 + w, gl.z0], [gl.x0 + w, gl.z0 + d], [gl.x0, gl.z0 + d]], tag: gl.id });
  const doorX = gl.face === 'e' ? gl.x0 + w : gl.x0, doorZ = gl.z0 + d / 2;
  WALKS.push({ w: 2.5, ...(gl.clear ? { clear: gl.clear } : {}), p: [[doorX + (gl.face === 'e' ? 0.5 : -0.5), doorZ], gl.to] }); // door to the trail
}
// Flower gardens: round beds of one kind of flower, a path across, a sign.
const xz = (x, z) => { const [ox, oz] = oldF([x, z]); return { x: ox, z: oz }; }; // (from world metres)
const FLOWER_GARDENS = [
  { kind: 'tulip', ...xz(-290, -62), r: 9, ry: -Math.PI / 2, // by Seoul Forest Station (world -290, -62)
    n: name('튤립 정원', 'Tulip Garden', 'チューリップガーデン', '郁金香花园'),
    t: name('빨강, 노랑, 분홍 튤립이 줄지어 피어 있어요. 봄 사진 찍기 좋은 곳이에요.', 'Rows of red, yellow and pink tulips. A lovely spot for spring photos.', '赤、黄、ピンクのチューリップが並んで咲いています。春の写真にぴったり。', '红、黄、粉色的郁金香排排开放，很适合拍春天的照片。') },
  { kind: 'sunflower', ...xz(-289, -22), r: 8, ry: -Math.PI / 2, // (world -289, -22)
    n: name('해바라기 정원', 'Sunflower Garden', 'ひまわりガーデン', '向日葵花园'),
    t: name('키 큰 해바라기 사이를 걸어 보세요. 모두 해를 보고 있어요.', 'Walk among the tall sunflowers, all turned to the sun.', '背の高いひまわりの間を歩いてみて。みんな太陽を向いています。', '在高高的向日葵间走走吧，它们都朝着太阳。') },
  { kind: 'hydrangea', x: -235, z: 282, r: 8, ry: 0.8,
    n: name('수국 정원', 'Hydrangea Garden', 'アジサイガーデン', '绣球花园'),
    t: name('파랑, 보라, 분홍 수국이 동그랗게 피어 있어요. 초여름의 서울숲이에요.', 'Round blue, purple and pink hydrangeas: Seoul Forest in early summer.', '青、紫、ピンクのアジサイがまあるく咲いています。初夏のソウルの森。', '蓝、紫、粉色的绣球圆圆地开着，是初夏的首尔林。') },
  { kind: 'lavender', x: -145, z: 245, r: 8, ry: -0.2, // south-east of the rose garden, off Wangsimni-ro
    n: name('라벤더 정원', 'Lavender Garden', 'ラベンダーガーデン', '薰衣草花园'),
    t: name('보랏빛 라벤더 줄 사이로 은은한 향기가 나요. 벤치에 앉아 쉬어 가세요.', 'A soft scent between the purple lavender rows. Sit on the bench and rest a while.', '紫のラベンダーの列からやさしい香り。ベンチでひと休みしてね。', '紫色薰衣草间飘着淡淡的香气，坐在长椅上歇一会儿吧。') },
];
for (const fg of FLOWER_GARDENS) {
  LANDMARKS.push({ type: 'flowergarden', kind: fg.kind, x: fg.x, z: fg.z, r: fg.r, ry: fg.ry, clear: fg.r + 2, label: fg.n });
  const sx = fg.x + Math.sin(fg.ry) * (fg.r + 1.6), sz = fg.z + Math.cos(fg.ry) * (fg.r + 1.6); // on the garden's path, outside
  LANDMARKS.push({ type: 'sign', x: r2(sx + Math.cos(fg.ry) * 2.2), z: r2(sz - Math.sin(fg.ry) * 2.2), ry: fg.ry, clear: 1.5, title: fg.n, text: fg.t });
  const bx = fg.x - Math.sin(fg.ry) * (fg.r + 1.8), bz = fg.z - Math.cos(fg.ry) * (fg.r + 1.8); // a bench at the far end
  bench(bx, bz, faceTo(bx, bz, fg.x, fg.z));
}

// The tulip and sunflower gardens stand in the corner by Seoul Forest
// Station, off the trail; a path in from the station's exits.
WALKS.push({ w: 3, p: [oldF([-316.5, -62]), oldF([-300.5, -62])] });
WALKS.push({ w: 3, p: [oldF([-317.4, -22]), oldF([-298.5, -22])] });
WALKS.push({ w: 3, p: [oldF([-257, 30]), oldF([-270, 33]), oldF([-282, 30]), oldF([-308.5, 15])], n: name('서울숲역 길', 'Station Path', 'ソウルの森駅の道', '首尔林站小路') });
// The tandem bike rental (game/tandem-rental.js): a kiosk on the Station
// Path's south side, its counter facing the path, the bikes parked to its
// east. `clear` keeps the park's trees off it.
{
  const [x, z] = oldF([-276, 24]);
  LANDMARKS.push({ type: 'tandemrental', x, z, ry: 0, clear: 6.5, why: 'by the Station Path, first thing in from Seoul Forest Station' });
}

// ── The deer meadow and the wildflower patches ─────────────────────────
// (Given in world metres here; `oldF` turns them into the old frame above.)
// 꽃사슴 방사장: Seoul Forest's sika deer live in the Eco Forest, the wood
// west of Gosanja-ro. A wooden fence round a grassy paddock south of the two
// galleries, a path along its north side to watch from, a bench and a sign.
// The deer themselves come from core/forest-deer.js (loaded on first sight).
const DEER_PEN = [[-490, 62], [-456, 62], [-456, 86], [-490, 74]].map(oldF);
{
  const [cx, cz] = oldF([-473, 71]);
  LANDMARKS.push({ type: 'deerpen', x: cx, z: cz, p: DEER_PEN, deer: 5, clear: 16,
    label: name('꽃사슴 방사장', 'Deer Meadow', 'シカの放牧場', '梅花鹿园') });
  for (let i = 0; i < DEER_PEN.length; i++) { // the fence (a thin wall each side)
    const [x1, z1] = DEER_PEN[i], [x2, z2] = DEER_PEN[(i + 1) % DEER_PEN.length];
    const len = Math.hypot(x2 - x1, z2 - z1);
    BLOCKERS.push({ p: rotBox((x1 + x2) / 2, (z1 + z2) / 2, len + 0.3, 0.3, Math.atan2(-(z2 - z1), x2 - x1)) });
  }
  WALKS.push({ w: 3, p: [oldF([-447.5, 58.8]), oldF([-492, 58.8])], n: name('꽃사슴길', 'Deer Walk', 'シカの小道', '梅花鹿小路') }); // from the West Wood Trail along the fence
  const [sx, sz] = oldF([-452.5, 61.4]);
  LANDMARKS.push({ type: 'sign', x: sx, z: sz, ry: Math.PI, clear: 1.5,
    title: name('꽃사슴 방사장', 'Deer Meadow', 'シカの放牧場', '梅花鹿园'),
    text: name('서울숲 생태숲에 사는 꽃사슴들이에요. 하얀 점무늬가 예쁘죠? 울타리 밖에서 조용히 지켜봐 주세요.',
      'The sika deer of Seoul Forest\'s Eco Forest. See their white spots? Please watch quietly from outside the fence.',
      'ソウルの森の生態林に住むニホンジカです。白い斑点がかわいいでしょう？柵の外から静かに見守ってね。',
      '住在首尔林生态林里的梅花鹿，白色斑点很可爱吧？请在围栏外安静地观看。') });
  const [bx, bz] = oldF([-463, 56]);
  bench(bx, bz, 0); // facing the meadow (east of the pond)
}
// Wildflower patches in the open spots between the gardens (core/park-art.js meadow).
for (const [x, z, r] of [[-422, 80, 6], [-340, 136, 6.5], [-325, -160, 5], [-434, 97, 4.5], [-398, -36, 6], [-404, 4, 5.5], [-275, -125, 7], [-272, -40, 4.5]]) {
  const [ox, oz] = oldF([x, z]);
  LANDMARKS.push({ type: 'meadow', x: ox, z: oz, r, clear: r + 1 });
}

// 가족마당, the Family Lawn, in the park's new west end (FOREST_W): an open
// round lawn for picnics, wildflowers and benches round it, and a path to it
// from the end of the West Wood Trail's Ttukseom-ro side.
{
  const LAWN = { x: -566, z: 14, r: 17 };
  const [lx, lz] = oldF([LAWN.x, LAWN.z]);
  LANDMARKS.push({ type: 'lawn', x: lx, z: lz, clear: LAWN.r + 1 }); // (keeps the trees off; nothing drawn)
  AREAS.push({ k: 'grass', lawn: true, p: Array.from({ length: 20 }, (_, k) => [r1(LAWN.x + Math.cos((k * Math.PI) / 10) * LAWN.r), r1(LAWN.z + Math.sin((k * Math.PI) / 10) * LAWN.r)]) });
  WALKS.push({ w: 3, p: [oldF([-492, 58.8]), oldF([-524, 61]), oldF([-545, 44]), oldF([LAWN.x + LAWN.r * 0.7, LAWN.z + LAWN.r * 0.7])], n: name('가족마당길', 'Family Lawn Walk', 'ファミリー広場の道', '家庭草坪小路') }); // on from the Deer Walk
  const [sx, sz] = oldF([LAWN.x + LAWN.r * 0.7 + 2.5, LAWN.z + LAWN.r * 0.7 + 1]);
  LANDMARKS.push({ type: 'sign', x: sx, z: sz, ry: 0, clear: 1.5,
    title: name('가족마당', 'Family Lawn', 'ファミリー広場', '家庭草坪'),
    text: name('넓은 잔디밭이에요. 돗자리를 펴고 쉬거나 반려동물과 원반 놀이를 해 보세요.',
      'A wide open lawn. Spread a picnic mat and relax, or play frisbee with your pet.',
      '広い芝生です。レジャーシートを広げて休んだり、ペットとフリスビーで遊んだりしてね。',
      '宽阔的草坪。铺开野餐垫休息，或者和宠物玩飞盘吧。') });
  for (const a of [3.0, 3.8, 4.6, 5.4, 1.6, 2.3]) { // wildflowers round the lawn
    const [mx, mz] = oldF([LAWN.x + Math.cos(a) * (LAWN.r + 5), LAWN.z + Math.sin(a) * (LAWN.r + 5)]);
    LANDMARKS.push({ type: 'meadow', x: mx, z: mz, r: 3.2, clear: 4.2 });
  }
  for (const a of [0.2, 2.8, 4.3]) { // benches on the lawn's edge, facing in
    const [bx, bz] = oldF([LAWN.x + Math.cos(a) * (LAWN.r + 1.5), LAWN.z + Math.sin(a) * (LAWN.r + 1.5)]);
    bench(bx, bz, faceTo(bx, bz, lx, lz));
  }
}

// ── Move the forest onto its place ──────────────────────────────────────
// Everything above was drawn in the forest's old frame: move it as one piece.
for (const w of WALKS) w.p = w.p.map(shift);
for (const x of EXTRA) x.p = x.p.map(shift);
for (const bl of BLOCKERS) bl.p = bl.p.map(shift);
for (const l of LANDMARKS) {
  if (Number.isFinite(l.x)) [l.x, l.z] = shift([l.x, l.z]);
  if (l.trees) l.trees = l.trees.map(shift);
  if (l.p) l.p = l.p.map(shift);
}
for (const t of FORET_TOWERS) EXTRA.push({ h: FORET_H, custom: true, p: FORET_OUTLINE.map(([x, z]) => foretAt(t, x, z)) }); // (drawn by the landmark: core/modu-foret-model.js)
// The complex's grounds (Yozi 2026-11-30: tidy, like an apartment complex,
// with the office tower): the real site at 1/4 with the office tower and the
// low hall on their real outlines, a hedge round it (the gates left open).
// "site" keeps the park's own trees off it (core/world.js).
for (const b of [FORET_OFFICE, FORET_HALL]) EXTRA.push({ h: b.h, custom: true, p: b.p });
for (const [a, b] of foretHedges()) BLOCKERS.push({ p: rotBox((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]), 0.6, -Math.atan2(b[1] - a[1], b[0] - a[0])) });
LANDMARKS.push({ type: 'moduforet', x: FORET_TOWERS[0].x, z: FORET_TOWERS[0].z, clear: 9, towers: FORET_TOWERS, site: FORET_SITE, keepClear: FORET_GATES.map(([x, z, r]) => [x, z, Math.min(r, 3) + 5]), real: [37.54498, 127.04371] });
// The home's door (homes.json "at"): 2 m out from tower A's east wall, on the entrance's stone mat (Yozi 2026-11-30).
export const FORET_HOME_AT = foretAt(FORET_TOWERS[0], FORET_DOOR[0], FORET_DOOR[1] + 2);
// Where the home's door was until 2026-11-29 (the block east of Wangsimni-ro,
// its north wall): a sign that the home moved (Yozi 2026-11-29).
export const OLD_HOME_SIGN = { x: -219.1, z: 34.2, ry: 2.785 };
LANDMARKS.push({ type: 'sign', ...OLD_HOME_SIGN, clear: 1.5, fs: 36,
  title: name('🏠 집이 이사했어요', '🏠 Homes have moved', '🏠 お家は引っ越しました', '🏠 家已搬迁'),
  text: name('우리 집은 길 건너 서울숲역 옆 쌍둥이 타워 "모두모두 포레"로 이사했어요. 꾸민 가구는 그대로 옮겨졌어요.',
    'Your home moved to Modumodu Foret, the twin towers across the road by Seoul Forest Station. Your furniture came with you.',
    'お家は、道の向こうのソウルの森駅そばのツインタワー「Modumodu Foret」に引っ越しました。家具もそのまま運んであります。',
    '你的家已搬到马路对面、首尔林站旁的双子塔 Modumodu Foret。你布置的家具也一起搬过去了。') });
// A path from Wangsimni-ro's pavement to the door, and on to tower B and the Station Path (made up: approx).
WALKS.push({ w: 3, approx: true, why: 'made up: the way in from Wangsimni-ro to the home door', p: [[r1(wangX(FORET_HOME_AT[1]) - 4), FORET_HOME_AT[1]], ...FORET_WALK] });
for (const p of FORET_EXIT_WALKS) WALKS.push({ w: 2.4, approx: true, why: 'made up: from Seoul Forest Station exit 1 round the office to the home walk', p });
for (const w of SF.ponds) BLOCKERS.push({ p: w.p });
// The park itself (game/han-parks.js): at the bank's edge, in its own frame (not part of the forest).
LANDMARKS.push({ type: 'hanpark', store: 'ttukseom-hangang', x: PARK_X, z: PARK_BANK, ry: +PARK_RY.toFixed(4), bounds: PARK.bounds, layout: PARK.layout });
BLOCKERS.unshift({ p: [...RIVER_EDGE.map(([x, z]) => [x, z + 2]), ...RIVER_SOUTH] }); // the river
// Ttukseom's outdoor climbing wall (game/climb-wall-near.js; real: 15 m high,
// 40 m wide, hangang.seoul.go.kr). The whole place at 50% (Yozi 2026-11-27:
// 7.5 m x 20 m), its back to the block that stands where Gangbyeonbuk-ro
// runs, facing the river like the real one. x, z: the middle of the wall's
// back; ry turns its front to the river side of that block's edge.
export const CLIMB_WALL = { lat: 37.5322000488, lon: 127.0623844126, x: 147.4, z: 344.9, ry: -0.2127 };
LANDMARKS.push({ type: 'climbwall', x: CLIMB_WALL.x, z: CLIMB_WALL.z, ry: CLIMB_WALL.ry, clear: 19, real: [CLIMB_WALL.lat, CLIMB_WALL.lon],
  label: name('뚝섬 인공암벽장', 'Ttukseom Climbing Wall', 'トゥクソム人工岩壁', '纛岛人工攀岩墙'),
  why: 'the wall and its plaza are 50% of real (the land round them 1/4), so the plaza reaches further towards the river than the real one' });
// Modu Archery Field (모두 양궁장, game/recurve-near.js; core/recurve-site.js):
// a made-up Olympic-style archery field on the park's grass between the Han
// River path and the riverside walk, where the walk down from Seongsu comes
// in (Yozi 2026-12-18 chose Ttukseom; no real field stands there). The line
// at RECURVE_SPOT, shooting east along the park (its -X): ry turns the
// field's -z that way. The length is the real 70 m at 1/4.
{
  const [rx, rz] = parkAt(RECURVE_SPOT.X, RECURVE_SPOT.Z);
  const ry = Math.atan2(PC, -PS);
  const mid = (RECURVE_FIELD.z0 + RECURVE_FIELD.z1) / 2; // (the field's middle, along it)
  const at = (x, z) => [r1(rx + x * Math.cos(ry) + z * Math.sin(ry)), r1(rz - x * Math.sin(ry) + z * Math.cos(ry))];
  LANDMARKS.push({ type: 'recurve', x: r1(rx), z: r1(rz), ry: +ry.toFixed(4), keepClear: [[...at(0, mid), 15]],
    label: name('모두 양궁장', 'Modu Archery Field', 'モドゥアーチェリー場', '模度射箭场'),
    why: 'made up: an Olympic-style archery field of our own in Ttukseom Han River Park (Yozi 2026-12-18); 70 m at 1/4, the targets, tent and benches people-sized' });
}
// The Han River path, and the riverside walk above Ttukseom Han River Park
// (from the path at the park's west end to Jamsil Bridge) with its two ways
// down and a way up to the road to Jamsil Bridge (region.json).
WALKS.unshift(
  { w: 4, p: RIVER_PATH, n: name('한강 산책로', 'Han River Path', '漢江遊歩道', '汉江步道') },
  { w: 4, p: [parkAt(75, 34), parkAt(75, 14)] }, // (Ttukseom Han River Park's two ways down, from the riverside walk)
  { w: 4, p: [parkAt(-65, 34), parkAt(-65, 14)] },
  { w: 4, p: [parkAt(133, 14), parkAt(123, 34), parkAt(parkX(BRIDGE_X, 34), 34)] }, // the riverside walk above the park
  { w: 4, p: [[315, 355.2], parkAt(parkX(315, 34), 34)] }, // up to the road to Jamsil Bridge
);

// ── Geometry helpers ─────────────────────────────────────────────────────
function line(ref, axis) {
  if (ref && typeof ref === 'object') return { at: ref.edge, inset: 1 };
  if (typeof ref === 'number') return { at: ref, inset: GAP / 2 }; // a split inside one strip
  const s = S[ref];
  if (!s) throw new Error('no street ' + ref);
  const at = axis === 'x' ? s.v : s.h;
  if (at === undefined) throw new Error(`${ref} is not a ${axis === 'x' ? 'north-south' : 'east-west'} street`);
  return { at, inset: s.w / 2 + SIDEWALK };
}
const rect = (x0, z0, x1, z1) => [[r1(x0), r1(z0)], [r1(x1), r1(z0)], [r1(x1), r1(z1)], [r1(x0), r1(z1)]];

const DEPTH_SHOP = 12, GAP = 0.8;
const buildings = [], lots = [];

function shopRow(a0, a1, along, place) {
  // Split [a0, a1] into shop lots 9.5–12 m wide, separated by a small gap
  // (narrow fronts: the shops crowd into the Yeonmujang-gil blocks, as in Seongsu).
  let a = a0;
  const out = [];
  while (a1 - a >= 9) {
    let w = pick(9.5, 12);
    if (a1 - a - w < 9.5) w = a1 - a; // last lot takes the rest
    out.push([a, a + w]);
    a += w + GAP;
  }
  for (const [s, e] of out) place(s, e);
}
function plainRow(a0, a1, place) {
  const n = Math.max(1, Math.round((a1 - a0) / 40));
  const w = (a1 - a0 - GAP * (n - 1)) / n;
  for (let i = 0; i < n; i++) place(a0 + i * (w + GAP), a0 + i * (w + GAP) + w);
}

function fillBlock(b) {
  const L = line(b.x[0], 'x'), R = line(b.x[1], 'x'), T = line(b.z[0], 'z'), Bo = line(b.z[1], 'z');
  const wide = b.wide || {}; // a wider sidewalk on these sides (m), e.g. round Seongsu Station's exits
  const x0 = L.at + L.inset + (wide.w || 0), x1 = R.at - R.inset - (wide.e || 0), z0 = T.at + T.inset + (wide.n || 0), z1 = Bo.at - Bo.inset - (wide.s || 0);
  const sides = b.sides || {};
  const DEPTH = b.depth || DEPTH_SHOP;
  const cut = b.cut || {};
  // Taller towards the middle of the neighbourhood (CENTER): a skyline that
  // rises to the square and Seongsu-ro and falls off to the edges. One pick
  // per building, so the lot layout stays the same.
  const ring = (poly) => {
    const xs = poly.map((q) => q[0]), zs = poly.map((q) => q[1]);
    const d = Math.hypot((Math.min(...xs) + Math.max(...xs)) / 2 - CENTER[0], (Math.min(...zs) + Math.max(...zs)) / 2 - CENTER[1]);
    return d < 110 ? 0 : d < 190 ? 1 : 2;
  };
  // Heights are whole storeys (STOREY: the walls' rows of windows end at the
  // roof, core/world.js). The shop rows are low, as Seongsu's brick streets
  // are: 3–6 storeys by the square, 2–4 at the edges (they were 4–7 and 2–4:
  // Yozi 2026-12-21, "건물 높낮이도 조금 조정"); the big buildings behind
  // them keep their heights, to the nearest storey.
  const SHOP_H = [[3, 6], [2, 5], [2, 4]], PLAIN_H = [[10, 16], [6, 9], [3, 5]];
  const hShop = (r) => storeys(...SHOP_H[r]);
  const hPlain = (r) => b.h || storeys(...(b.tall ? [9, 15] : PLAIN_H[r]));
  const add = (kind, poly, face) => {
    const r = ring(poly);
    const h = kind === 'shop' ? hShop(r) : hPlain(r);
    const bld = { h, p: poly };
    // Shop lots keep the direction their front faces (f: [nx, nz]), so the
    // game can find the ones no shop took and hang ad posters there.
    if (kind === 'shop') bld.f = [face.nx, face.nz];
    else if (b.real) bld.real = true;
    buildings.push(bld);
    if (kind === 'shop') lots.push({ b: bld, face });
  };
  // Shop sides get a row of small lots; everything else in the block is one
  // big plain building (or nothing, for squares and parks).
  const on = (k) => sides[k] === 'shop';
  const nOn = on('n'), sOn = on('s');
  const zIn0 = nOn ? z0 + DEPTH + GAP : z0, zIn1 = sOn ? z1 - DEPTH - GAP : z1;
  if (nOn) shopRow(x0 + (cut.nw || 0), x1 - (cut.ne || 0), null, (s, e) => add('shop', rect(s, z0, e, z0 + DEPTH), { x: (s + e) / 2, z: z0, nx: 0, nz: -1 }));
  if (sOn) shopRow(x0, x1, null, (s, e) => add('shop', rect(s, z1 - DEPTH, e, z1), { x: (s + e) / 2, z: z1, nx: 0, nz: 1 }));
  if (on('w')) shopRow(nOn && cut.nw ? z0 + DEPTH + GAP : zIn0, zIn1, null, (s, e) => add('shop', rect(x0, s, x0 + DEPTH, e), { x: x0, z: (s + e) / 2, nx: -1, nz: 0 }));
  if (on('e')) shopRow(zIn0, zIn1, null, (s, e) => add('shop', rect(x1 - DEPTH, s, x1, e), { x: x1, z: (s + e) / 2, nx: 1, nz: 0 }));
  // A tall wall behind the north row, closing the square.
  if (b.back) buildings.push({ h: 24, p: rect(x0, zIn0, x1, zIn0 + b.back) });
  const plain = ['n', 's', 'e', 'w'].some((k) => sides[k] === 'plain');
  if (plain) {
    const bx0 = on('w') ? x0 + DEPTH + GAP : x0, bx1 = on('e') ? x1 - DEPTH - GAP : x1;
    // Long blocks get two buildings with a passage between them.
    if (bx1 - bx0 > 90) { const m = (bx0 + bx1) / 2; add('plain', rect(bx0, zIn0, m - 2, zIn1)); add('plain', rect(m + 2, zIn0, bx1, zIn1)); }
    else if (zIn1 - zIn0 > 110) { const m = (zIn0 + zIn1) / 2; add('plain', rect(bx0, zIn0, bx1, m - 2)); add('plain', rect(bx0, m + 2, bx1, zIn1)); }
    else if (bx1 - bx0 > 6 && zIn1 - zIn0 > 6) add('plain', rect(bx0, zIn0, bx1, zIn1));
  }
  if (b.area) b.areaPoly = rect(x0, z0, x1, z1);
  b.box = [x0, z0, x1, z1];
  b.pave = rect(L.at, T.at, R.at, Bo.at); // (out to the middle of its streets: the sidewalks' paving)
}

// ── Build ────────────────────────────────────────────────────────────────
for (const b of B) fillBlock(b);

// ── Seongsu Square ───────────────────────────────────────────────────────
// Behind the Café Street row, a row of shops facing south onto the square,
// so arriving there it is already lined with shop fronts; the square opens
// onto Yeonmujang-gil. These lots come after the block lots and use their
// own random numbers.
const SQUARE_LOT = 10.2; // narrow lots: more shop fronts round the square
export const SQUARE_EXIT4 = [-26, -6]; // (grid x: the part of the square block left open, below)
const sqRand = rng(20261105);
const extraLots = [];
function addLot(poly, face, h) {
  const bld = { h, p: poly, f: [face.nx, face.nz] };
  buildings.push(bld);
  const lot = { b: bld, face };
  lots.push(lot);
  extraLots.push(lot);
}
// Lots of about SQUARE_LOT along [a0, a1].
function evenRow(a0, a1, place) {
  const n = Math.max(1, Math.round((a1 + GAP - a0) / (SQUARE_LOT + GAP)));
  const w = (a1 - a0 - GAP * (n - 1)) / n;
  for (let i = 0; i < n; i++) place(a0 + i * (w + GAP), a0 + i * (w + GAP) + w);
}
const sqH = () => r1(STOREY * (4 + Math.floor(sqRand() * 3))); // 4–6 storeys (was 14–22 m)
{
  const sq = B.find((b) => b.square);
  const [x0, z0, x1] = sq.box, D = sq.depth || DEPTH_SHOP;
  const nz0 = z0 + D + GAP, nz1 = nz0 + 9;
  evenRow(x0, x1, (s, e) => addLot(rect(s, nz0, e, nz1), { x: (s + e) / 2, z: nz1, nx: 0, nz: 1 }, sqH()));
  // The real block just south-west of Seongsu Station's exit 4 (round Olive
  // Young N Seongsu, Achasan-ro to Seongsuil-ro 6-gil) is part of the square
  // (Yozi 2026-12-25: from her Naver and Google captures; about 80 m across
  // for real, 20 m here): no shops on it, so the square opens onto Achasan-ro
  // right at the exit, and players coming up from the station are on it.
  // (Taken out after the lots are made, so every other lot keeps its size.)
  const [bx0, bx1] = SQUARE_EXIT4;
  const mid = (p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length];
  const onIt = (b) => { const [cx, cz] = mid(b.p); return cx > bx0 && cx < bx1 && cz > z0 - 1 && cz < nz1 + 1; };
  for (let i = buildings.length - 1; i >= 0; i--) if (onIt(buildings[i])) buildings.splice(i, 1);
  for (const list of [lots, extraLots]) for (let i = list.length - 1; i >= 0; i--) if (!buildings.includes(list[i].b)) list.splice(i, 1);
}

// ── Onto the map ─────────────────────────────────────────────────────────
// Everything above in the grid frame is turned onto the map, then cut back:
// nothing west of Wangsimni-ro's sidewalk (Seoul Forest is there), past the
// map's east and north edges, or on the riverside (landZ). A shop lot that
// would be cut goes (its front would face the wrong way); a plain building
// is cut, or goes if too little is left; the ground of a plaza or a park is cut.
const turn = (p) => p.map((q) => toMap(q).map(r1));
const area2 = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0)) / 2;
// The half-planes a*x + b*z + c >= 0 that a polygon must stay in.
function limits(p, pad = 0) { // (pad: this much nearer Wangsimni-ro, for the sidewalk's paving)
  const xs = p.map((q) => q[0]);
  const xa = Math.min(...xs), xb = Math.max(...xs), za = landZ(xa), zb = landZ(xb);
  const k = xb > xa ? (zb - za) / (xb - xa) : 0;
  // Wangsimni-ro bends: the line from its middle at the polygon's north end
  // to its middle at the south end, moved east past any bend in between.
  const zs = p.map((q) => q[1]), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const w0 = wangX(z0), kw = z1 > z0 ? (wangX(z1) - w0) / (z1 - z0) : 0;
  let d = 0;
  for (const [x, z] of WANGSIMNI) if (z > z0 && z < z1) d = Math.max(d, x - (w0 + kw * (z - z0)));
  return [
    [1, -kw, -(w0 - kw * z0 + d + 5 + SIDEWALK - pad)], // east of Wangsimni-ro's east sidewalk
    [-1, 0, 258], [0, 1, 98], // x <= 258, z >= -98
    [k, -1, za - k * xa], // z <= the land's edge (between xa and xb)
  ];
}
const inside = (q, [a, b, c]) => a * q[0] + b * q[1] + c >= -1e-6;
function clip(p, lim) {
  let out = p;
  for (const [a, b, c] of lim) {
    const src = out; out = [];
    for (let i = 0; i < src.length; i++) {
      const P = src[i], Q = src[(i + 1) % src.length];
      const fp = a * P[0] + b * P[1] + c, fq = a * Q[0] + b * Q[1] + c;
      if (fp >= 0) out.push(P);
      if ((fp >= 0) !== (fq >= 0)) { const t = fp / (fp - fq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
    }
    if (out.length < 3) return null;
  }
  return out.map((q) => q.map(r1));
}
for (let i = buildings.length - 1; i >= 0; i--) {
  const q = buildings[i];
  q.p = turn(q.p);
  if (q.f) q.f = toMap(q.f).map((v) => Math.round(v * 1000) / 1000);
  const lim = limits(q.p);
  if (q.p.every((v) => lim.every((l) => inside(v, l)))) continue;
  const cut = q.f ? null : clip(q.p, lim);
  if (cut && area2(cut) >= 80) { q.p = cut; continue; }
  buildings.splice(i, 1);
  const li = lots.findIndex((l) => l.b === q);
  if (li >= 0) { const [l] = lots.splice(li, 1); const ei = extraLots.indexOf(l); if (ei >= 0) extraLots.splice(ei, 1); }
}
// ── The real big buildings, between Wangsimni-ro and Seongsuil-ro ────────
// Across Wangsimni-ro from the home's towers (Modumodu Foret) a block used to
// be one building as wide as the block and up to 42 m high: next to towers at
// 1/4 of their real size it stood far too high and too big (Yozi 2026-12-01).
// A `real` block holds instead the big buildings that really stand on it
// (OpenStreetMap, scripts/data/seongsu-west-osm.json: 400 m² or more on the
// ground or 8 floors or more), their own outline and height at 1/4, on their
// own spot. The game's streets are wider than 1/4 of the real ones, so one
// that would reach over a sidewalk is moved back into its block (`moved`,
// metres; none more than REAL_MOVE) or left out. The small low houses
// between them are not real: a made-up row of low buildings along the block's
// sides (rule 9: one row along the streets, the middle left open).
const REAL_MOVE = 12, ROW_DEPTH = 8, ROW_H = [4.5, 7.5];
export const WEST_REAL = JSON.parse(readFileSync(new URL('./data/seongsu-west-osm.json', import.meta.url))).buildings;
const realRand = rng(20261201);
const inPoly = (p, [x, z]) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i], [u, v] = p[j];
    if ((b > z) !== (v > z) && x < ((u - a) * (z - b)) / (v - b) + a) c = !c;
  }
  return c;
};
const segsCross = (a, b, c, d) => {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
};
const polysTouch = (p, q) => p.some((v) => inPoly(q, v)) || q.some((v) => inPoly(p, v)) || p.some((a, i) => q.some((c, j) => segsCross(a, p[(i + 1) % p.length], c, q[(j + 1) % q.length])));
const grow = (p, d) => { // (a polygon pushed out from its middle by about d: for a gap between buildings)
  const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cz = p.reduce((s, q) => s + q[1], 0) / p.length;
  return p.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1; return [x + ((x - cx) / l) * d, z + ((z - cz) / l) * d]; });
};
// Drop the points that bend an outline by less than 0.3 m (at 1/4 they do not show).
function simpler(p) {
  let out = p;
  for (let again = true; again && out.length > 4;) {
    again = false;
    for (let i = 0; i < out.length && out.length > 4; i++) {
      const a = out[(i + out.length - 1) % out.length], b = out[i], c = out[(i + 1) % out.length];
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      if (Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < 0.3) { out = out.filter((_, k) => k !== i); again = true; }
    }
  }
  return out;
}
export const westReal = []; // what was put on the map: { id, moved, h }
{
  const slabs = buildings.filter((q) => q.real);
  const fresh = [];
  for (const slab of slabs) {
    const S0 = slab.p, ccw = S0.reduce((a, q, i) => { const r = S0[(i + 1) % S0.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) > 0;
    // The slab's sides as half-planes (it is convex): a*x + b*z + c >= 0 inside.
    const sides = S0.map((P, i) => {
      const Q = S0[(i + 1) % S0.length], l = Math.hypot(Q[0] - P[0], Q[1] - P[1]) || 1;
      const a = (ccw ? -1 : 1) * ((Q[1] - P[1]) / l), b = (ccw ? 1 : -1) * ((Q[0] - P[0]) / l);
      return { P, Q, l, a, b, c: -(a * P[0] + b * P[1]) };
    });
    const mine = [];
    for (const r of WEST_REAL) {
      let p = r.p.map(([la, lo]) => toGame(la, lo));
      const mid = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
      if (!inPoly(S0, mid)) continue;
      // Back into the block, if it reaches over a side.
      let dx = 0, dz = 0;
      for (let k = 0; k < 8; k++) for (const s of sides) {
        const worst = Math.min(...p.map(([x, z]) => s.a * (x + dx) + s.b * (z + dz) + s.c));
        if (worst < 0) { dx -= s.a * worst; dz -= s.b * worst; }
      }
      const moved = Math.hypot(dx, dz);
      if (moved > REAL_MOVE) continue;
      p = simpler(p.map(([x, z]) => [x + dx, z + dz]));
      if (p.some(([x, z]) => sides.some((s) => s.a * x + s.b * z + s.c < -0.05))) continue; // (wider than the block here)
      const h = r1(Math.max(3.5, (r.height || (r.levels || 5) * 3.3) / 4));
      mine.push({ id: r.id, moved: r1(moved), area: r.area, b: { h, p: p.map((q) => q.map(r1)) } });
    }
    // Two that ran into each other once moved: the bigger one stays.
    mine.sort((a, b) => b.area - a.area);
    const kept = [];
    for (const m of mine) if (!kept.some((k) => polysTouch(grow(k.b.p, 0.8), m.b.p))) kept.push(m);
    for (const k of kept) westReal.push({ id: k.id, moved: k.moved, h: k.b.h });
    // The made-up row of low buildings along the sides, where no real one stands.
    const row = [];
    for (const s of sides) {
      const ux = (s.Q[0] - s.P[0]) / s.l, uz = (s.Q[1] - s.P[1]) / s.l;
      for (let t = ROW_DEPTH + GAP; t + 9 <= s.l - ROW_DEPTH - GAP;) {
        const w = Math.min(9.5 + realRand() * 2.5, s.l - ROW_DEPTH - GAP - t), h = r1(ROW_H[0] + realRand() * (ROW_H[1] - ROW_H[0]));
        const at = (along, deep) => [r1(s.P[0] + ux * along + s.a * deep), r1(s.P[1] + uz * along + s.b * deep)];
        const lot = [at(t, 0), at(t + w, 0), at(t + w, ROW_DEPTH), at(t, ROW_DEPTH)];
        t += w + GAP;
        if (lot.some((v) => sides.some((o) => o.a * v[0] + o.b * v[1] + o.c < -0.05))) continue;
        if (kept.some((k) => polysTouch(grow(k.b.p, 1.2), lot)) || row.some((o) => polysTouch(grow(o.p, 0.5), lot))) continue;
        row.push({ h, p: lot });
      }
    }
    const all = [...kept.map((k) => k.b), ...row];
    // (the first takes the slab's place in the list, so the buildings before and after keep their colours)
    const i = buildings.indexOf(slab);
    if (all.length) { buildings[i] = all[0]; fresh.push(...all.slice(1)); } else buildings.splice(i, 1);
  }
  buildings.push(...fresh);
}

for (const l of lots) {
  const [x, z] = toMap([l.face.x, l.face.z]), [nx, nz] = toMap([l.face.nx, l.face.nz]);
  l.face = { x, z, nx, nz };
}
for (const b of B) if (b.area) b.areaPoly = clip(turn(b.areaPoly), limits(turn(b.areaPoly)));

const roads = STREETS.map((s) => ({
  k: s.k, w: s.w,
  p: turn(s.h !== undefined ? [[s.from, s.h], [s.to, s.h]] : [[s.v, s.from], [s.v, s.to]]),
  ...(s.n ? { n: s.n } : {}),
}));
const ACHASAN_W = toMap([wangU(0), 0]).map(r1); // where Achasan-ro meets Wangsimni-ro
roads.push(
  // Wangsimni-ro: north-south past Seoul Forest Station on its real line, from the forest's north edge down to the river.
  // The real Wangsimni-ro ends at z 173 (OSM seoul-forest.json), under
  // Gangbyeonbuk-ro; the game's road goes on down to the river path without
  // the name (a way down to the riverside, not Wangsimni-ro).
  ...(() => {
    const zEnd = r1(bankZ(wangX(190)) - 12), REAL_END = 173;
    const p = [...WANGSIMNI.filter(([, z]) => z < zEnd), [r1(wangX(zEnd)), zEnd]];
    const named = p.filter(([, z]) => z <= REAL_END), rest = p.filter(([, z]) => z > REAL_END);
    return [
      { k: 'primary', w: 10, p: named, n: name('왕십리로', 'Wangsimni-ro', '往十里路', '往十里路') },
      ...(rest.length ? [{ k: 'primary', w: 10, p: [named.at(-1), ...rest] }] : []),
    ];
  })(),
  // Seoulsup-gil: along the forest's north side, from Gwangnaru-ro (its real line).
  { k: 'tertiary', w: 10, p: [[-397, -114], [-389, -110], [-363, -100], [-349, -95], [-336, -93], [-318, -94], [-289, -95], [-262, -97], ACHASAN_W], n: name('서울숲길', 'Seoulsup-gil', 'ソウルの森通り', '首尔林路') },
  // Ttukseom-ro, Gosanja-ro and Gwangnaru-ro round Seoul Forest (the links to Itaewon and Wangsimni start at their west and north ends).
  ...FOREST_ROADS,
);
for (const w of WALKS) roads.push({ k: 'walk', w: w.w, p: w.p, ...(w.n ? { n: w.n } : {}), ...(w.clear ? { clear: w.clear } : {}), ...(w.approx ? { approx: true, why: w.why } : {}) });

const areas = [...AREAS];
// Paving blocks (보도블럭) under every block, out to its streets: the sidewalks
// by the big roads and the open ground between the buildings (the yards of
// the apartments by Wangsimni-ro) are paved, not bare ground (Yozi
// 2026-12-01). A block's plaza, park or grass lies over it.
for (const b of B) { const p = turn(b.pave), cut = clip(p, limits(p, SIDEWALK)); if (cut) areas.push({ k: 'paving', p: cut }); }
for (const b of B) if (b.area && b.areaPoly) areas.push({ k: b.area, ...(b.trees ? { trees: true } : {}), p: b.areaPoly });
for (const x of EXTRA) buildings.push({ h: x.h, ...(x.custom && { custom: true }), p: x.p });

// Line 2's viaduct west of Seongsu Station on its real line (OpenStreetMap,
// /mnt/project-files/osm/line2-wangsimni.json, both tracks averaged, at 1/4):
// over Achasan-ro past Ttukseom Station, then it turns north beside
// Wangsimni-ro towards Hanyang Univ. (east of Wangsimni-ro's middle by 4-6 m)
// and leaves the map at its north edge. East of the station it stays on
// Achasan-ro's grid line, within 3 m of the real one.
const LINE2_WEST = [[-252.4, -205], [-247.3, -131.5], [-241.6, -115.5], [-230.7, -99], [-217.8, -89], [-155.9, -61.6]];
const map = {
  meta: {
    region: 'seongsu',
    source: 'hand-made game map (scripts/build-seongsu.mjs): Seongsu-dong at 1/4 of the real size, its main streets where they really are (after OpenStreetMap, © OpenStreetMap contributors, ODbL); the blocks and buildings are made up',
    center: { lat: 37.5446, lon: 127.0557 },
  },
  roads,
  buildings,
  rail: [{ e: 1, p: [...LINE2_WEST, [0, 0], toMap([EAST_U, 0]).map(r1)] }], // Line 2 viaduct over Achasan-ro
  areas,
  blockers: BLOCKERS,
  landmarks: LANDMARKS,
  pois: [],
};

await writeFile(path.join(dir, 'map.json'), JSON.stringify(map) + '\n');
console.log(`map.json: ${roads.length} roads, ${buildings.length} buildings (${lots.length} shop lots), ${areas.length} areas`);

// ── Shops ────────────────────────────────────────────────────────────────
// Where each shop should go: a target spot; it takes the nearest free lot.
// The order matters: earlier shops pick first.
export const SPOTS = {
  station: [60, -75], cafe: [-30, -6], square: [17, 30], ymj: [20, 170], ymjW: [-70, 170], ymjE: [140, 170],
  brick: [-25, 200], brickN: [-25, 110], clinic: [-150, -20], west: [-220, 20], forest: [-110, 120],
  popup: [95, 215], east: [165, 40], fish: [130, 300], achasan: [-20, -95], seoulsup: [-60, 79], sup2: [100, 79],
  perfAlley: [-25, 240], perfYmj: [90, 170], perfYmjE: [182, 170], perfSquare: [42, -10],
  craftCafe: [-77, -2], craftBrick: [-22, 137], craftSup: [67, 137], craftSouth: [188, 266],
  perfPopup: [67, 250], funnyStation: [114, -78], funnyMid: [67, 22],
};
export const PLACE = [
  // station & Achasan-ro
  ['info-center', 'station'], ['haru-mart', 'station'], ['star-noraebang', 'achasan'], ['lucky-claw', 'achasan'],
  ['nemo-photo', 'achasan'], ['chueok-photo', 'achasan'],
  // café street
  ['ongi-cafe', 'cafe'], ['meta-coffee', 'cafe'], ['play-kpop-cafe', 'cafe'], ['haneul-drip', 'cafe'], ['stationery-den', 'cafe'],
  // Seongsu Square
  ['petal-lip', 'square'], ['gawison-hair', 'square'], ['name-studio', 'square'],
  // Seoulsup-gil and the brick lane
  ['sorimaru-lp', 'brickN'], ['nyang-cat-cafe', 'brickN'], ['onsaem-jjimjil', 'seoulsup'], ['muscle-gym', 'seoulsup'],
  ['neoguri-raccoon-cafe', 'sup2'], ['haemjji-hamster-cafe', 'sup2'],
  // Yeonmujang-gil
  ['monoroom', 'ymj'], ['denim-lab', 'ymj'], ['cloud-steps', 'ymj'], ['moonlight-beauty', 'ymj'], ['lens-village', 'ymj'],
  ['hat-atelier', 'ymjW'], ['memories-photo', 'ymjW'], ['ddeok-bunsik', 'ymjW'], ['dwaejimaru-bbq', 'ymjW'],
  ['big-paws-dog-cafe', 'ymjE'], ['mungnyang-petshop', 'ymjE'],
  ['scent-factory', 'brick'], ['sandgrain-bakery', 'brick'],
  // pop-up square
  ['popup-station', 'popup'], ['costume-atelier', 'popup'],
  // west: clinics, bikes by the forest
  ['bitna-clinic', 'clinic'], ['saebom-clinic', 'clinic'], ['pedal-lab', 'forest'],
  // south
  ['seongsu-fishmarket', 'fish'], ['sinjeon-pocha', 'fish'],
];
// Shops added with the hand-made map, and the two homes (homes.json).
// (Some of these later moved next to Seongsu Square: see TO_SQUARE / --square.)
export const PLACE_NEW = [
  ['sudo-shoes', 'ymjW'], ['soga-leather', 'ymjW'], ['gaeul-vintage', 'ymj'], ['wide-pants', 'ymj'], ['tteugae-knit', 'ymjE'],
  ['cap-yard', 'ymjE'], ['canvas-room', 'ymj'], ['ohu-perfume', 'brick'], ['heuk-ceramics', 'brick'], ['chorok-plants', 'brick'],
  ['sonkkeut-nail', 'square'], ['mulbangul-skin', 'square'], ['butterfold', 'cafe'], ['matcha-garden', 'cafe'],
  ['honey-croffle', 'station'], ['k-goods', 'station'], ['sagye-gelato', 'brickN'], ['pan-records', 'brickN'],
  ['slow-brunch', 'sup2'], ['hotteok-stand', 'achasan'], ['warehouse-roasters', 'achasan'], ['snowflake-bingsu', 'ymjE'],
  ['kkot-flowers', 'seoulsup'], ['bal-socks', 'seoulsup'], ['mallang-popup', 'popup'], ['pixel-popup', 'popup'],
  ['son-kalguksu', 'fish'], ['golmok-chicken', 'fish'], ['dal-tteok', 'fish'], ['seongsu-mandu', 'sup2'],
  ['forest-lane-apt', 'fish'], ['sunny-villa', 'fish'],
  // Perfume shops (3 perfumes each): a perfume alley at the south end of the
  // brick lane next to Ohu Perfume Lab, a row on Yeonmujang-gil, and one by
  // Seongsu Square for people coming from the station.
  ['monggeul-parfum', 'perfAlley'], ['maison-seoulsup', 'perfAlley'], ['plain-note', 'perfAlley'],
  ['heart-ppyong', 'perfYmj'], ['atelier-noir', 'perfYmj'], ['laundry-parfum', 'perfYmj'],
  ['basic-mood', 'perfYmjE'],
  ['clear-lab', 'perfSquare'],
  // The funny perfumes on their own, away from the perfume streets: one by the
  // station on Achasan-ro, one on Seongsu-ro between the square and Seoul Forest Park.
  ['kkeung-sanghoe', 'funnyStation'], ['oops-parfum', 'funnyMid'],
  // Handmade perfume workshops, spread over the neighbourhood.
  ['aran-distillery', 'craftCafe'], ['punggyeong-scent', 'craftBrick'], ['hut-hedgehog', 'craftSup'], ['moai-scent-lab', 'craftSouth'],
  // The perfume pop-up (limited editions) by the pop-up square.
  ['scent-popup', 'perfPopup'],
];

// Shops that later moved away, which --place and --square leave where they
// are now: perfume shops to Hongdae's perfume alley, and skincare and
// lip-tint shops to Myeongdong (scripts/build-myeongdong.mjs SHOPS).
export const MOVED_AWAY = new Set(['kkeung-sanghoe', 'oops-parfum', 'heart-ppyong', 'moai-scent-lab', 'punggyeong-scent',
  'mulbangul-skin', 'moonlight-beauty', 'lip-red', 'lip-pink', 'son-kalguksu', // (to Myeongdong: scripts/build-myeongdong.mjs SHOPS)
  'bitna-clinic', 'saebom-clinic', 'wide-pants', 'tteugae-knit', 'cap-yard', // (to Gangnam Station: scripts/build-gangnam.mjs GROUPS)
  'forest-lane-apt', // (the home: Modumodu Foret's tower A, homes.json "at" = FORET_HOME_AT)
  'golmok-chicken', 'chorok-plants']); // (their lots by exit 4 became part of the square, SQUARE_EXIT4: to empty lots west of it)

// Writes "at" into a hand-formatted JSON file without reformatting it: the
// store's "anchor" or "at" line is replaced in place.
function setAt(text, id, at) {
  const start = text.indexOf(`      "id": "${id}",`);
  if (start < 0) throw new Error('no store ' + id);
  const next = text.indexOf('\n      "id": ', start + 10);
  const end = next < 0 ? text.length : next;
  const block = text.slice(start, end);
  const re = /^      "(anchor": \{[^}]*\}|at": \[[^\]]*\]),$/m;
  if (!re.test(block)) throw new Error('no anchor/at line for ' + id);
  return text.slice(0, start) + block.replace(re, `      "at": [${at[0]}, ${at[1]}],`) + text.slice(end);
}

if (process.argv.includes('--place')) {
  const files = { stores: path.join(dir, 'stores.json'), homes: path.join(dir, 'homes.json') };
  const text = { stores: await readFile(files.stores, 'utf8'), homes: await readFile(files.homes, 'utf8') };
  const used = new Set();
  const placeOne = (id, spot) => {
    const [tx, tz] = SPOTS[spot];
    let best = -1, bd = Infinity;
    lots.forEach((l, i) => {
      if (used.has(i)) return;
      const d = Math.hypot(l.face.x - tx, l.face.z - tz);
      if (d < bd) { bd = d; best = i; }
    });
    used.add(best);
    const f = lots[best].face;
    const at = [r1(f.x + f.nx * 2), r1(f.z + f.nz * 2)];
    const key = text.homes.includes(`"id": "${id}"`) ? 'homes' : 'stores';
    text[key] = setAt(text[key], id, at);
  };
  for (const [id, spot] of [...PLACE, ...PLACE_NEW]) if (!MOVED_AWAY.has(id)) placeOne(id, spot);
  text.stores = setAt(text.stores, 'ttukseom-hangang', [60, 372]); // where the walk down from the riverside walk meets the river path (where a taxi or the map drops you)
  await writeFile(files.stores, text.stores);
  await writeFile(files.homes, text.homes);
  console.log(`placed ${used.size} shops; ${lots.length - used.size} shop lots left empty`);
}
// --square: move the shops listed in TO_SQUARE from the outskirts (the south
// end of the Red Brick Lane, the east end of Yeonmujang-gil and the south
// lane) onto the free lots around Seongsu Square (extraLots above). Each
// takes the free lot nearest its target spot. Other shops keep their place.
export const SQUARE_SPOTS = {
  sqN: [15, 25], sqW: [-1, 45], sqE: [31, 45], lane: [-22, 45], road: [52, 45],
  supW: [10, 84], supE: [100, 84],
};
export const TO_SQUARE = [
  // food and the market, looking onto the square
  ['sinjeon-pocha', 'sqN'], ['golmok-chicken', 'sqN'], ['son-kalguksu', 'sqN'], ['dal-tteok', 'sqN'], ['sandgrain-bakery', 'sqN'],
  ['seongsu-fishmarket', 'supW'],
  // the perfume alley moves to the square's east side
  ['ohu-perfume', 'sqE'], ['maison-seoulsup', 'sqE'], ['monggeul-parfum', 'sqE'], ['plain-note', 'sqE'],
  ['heart-ppyong', 'road'], ['basic-mood', 'road'], ['scent-factory', 'road'], ['moai-scent-lab', 'road'],
  // knits, caps, pets and things for home on the west side
  ['tteugae-knit', 'sqW'], ['cap-yard', 'sqW'], ['mungnyang-petshop', 'sqW'], ['heuk-ceramics', 'sqW'],
  ['chorok-plants', 'lane'],
  // the two homes, just across Seoulsup-gil
  ['forest-lane-apt', 'supE'], ['sunny-villa', 'supE'],
];
if (process.argv.includes('--square')) {
  const files = { stores: path.join(dir, 'stores.json'), homes: path.join(dir, 'homes.json') };
  const text = { stores: await readFile(files.stores, 'utf8'), homes: await readFile(files.homes, 'utf8') };
  const all = [...JSON.parse(text.stores).stores, ...JSON.parse(text.homes).homes];
  const moving = new Set(TO_SQUARE.map(([id]) => id).filter((id) => !MOVED_AWAY.has(id)));
  const pts = all.filter((s) => Array.isArray(s.at) && !moving.has(s.id)).map((s) => s.at);
  // A lot is taken when a shop stands in front of it (same rule as the ad posters).
  const taken = (l) => pts.some(([x, z]) => {
    const dx = x - l.face.x, dz = z - l.face.z;
    const ahead = dx * l.face.nx + dz * l.face.nz, along = Math.abs(dx * l.face.nz - dz * l.face.nx);
    return ahead > -1 && ahead < 7 && along <= 6.5;
  });
  // Two shops on the same line across x (same z) need 7 m between them.
  const clash = ([x, z]) => pts.some(([px, pz]) => Math.abs(pz - z) <= 0.5 && Math.abs(px - x) < 7);
  for (const [id, spot] of TO_SQUARE.filter(([id]) => !MOVED_AWAY.has(id))) {
    const [tx, tz] = SQUARE_SPOTS[spot];
    let best = null, bd = Infinity;
    for (const l of extraLots) {
      const at = [r1(l.face.x + l.face.nx * 2), r1(l.face.z + l.face.nz * 2)];
      if (taken(l) || clash(at)) continue;
      const d = Math.hypot(l.face.x - tx, l.face.z - tz);
      if (d < bd) { bd = d; best = at; }
    }
    if (!best) throw new Error('no free lot by the square for ' + id);
    pts.push(best);
    const key = text.homes.includes(`"id": "${id}"`) ? 'homes' : 'stores';
    text[key] = setAt(text[key], id, best);
  }
  await writeFile(files.stores, text.stores);
  await writeFile(files.homes, text.homes);
  console.log(`moved ${TO_SQUARE.length} shops to the square; ${extraLots.filter((l) => !pts.some(([x, z]) => Math.hypot(x - l.face.x - l.face.nx * 2, z - l.face.z - l.face.nz * 2) < 0.2)).length} square lots left for ads`);
}
export { lots, buildings };
// --stats: shop lots per block.
if (process.argv.includes('--stats')) {
  const c = {};
  B.forEach((b, i) => { const [x0, z0, x1, z1] = b.box; c[i + ':' + JSON.stringify(b.x) + JSON.stringify(b.z)] = lots.filter((l) => l.face.x >= x0 - 1 && l.face.x <= x1 + 1 && l.face.z >= z0 - 1 && l.face.z <= z1 + 1).length; });
  console.log(c);
}
