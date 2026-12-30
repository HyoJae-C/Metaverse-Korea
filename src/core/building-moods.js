// How the streets of one neighbourhood differ from another's (Yozi
// 2026-12-28): its mix of building types (core/building-types.js), the walls
// it leans to, and the trades on its signs. A district has its own (DISTRICTS);
// the streets between them take theirs from where they are (game/street-moods.js).
import { BRICK, CONCRETE, TILE, STONE, STUCCO, METAL, ZINC, RIBBON } from './wall-kinds.js';

// mix: type -> weight. likes: wall -> how many times as often. trades: names
// (core/type-layers.js) put up half of the time. quiet: no signs above the ground floor.
// paint: the colours most painted walls have (soft ones: a street of strong ones
// reads as a theme village). lane: the paving between the districts.
export const MOODS = {
  factory: { mix: { works: 30, center: 60, cafe: 14, new: 20, house: 14, oldshop: 8, shops: 14, corner: 16, office: 40, flats: 40, villa: 6, pent: 8, rows: 6, market: 8, academy: 3, clinic: 5, rooms: 4, parking: 2, bath: 0.4, church: 0.5 }, likes: { [BRICK]: 1.6, [METAL]: 1.6 }, trades: ['공업사', '철물점', '커피', '사진관'], paint: [0xc4c9d0, 0xb9a99a, 0xa8b0b4, 0xd8cfc0, 0x9fb0a8], lane: 0x8f9091 },
  digital: { mix: { center: 90, office: 60, new: 24, shops: 26, corner: 20, clinic: 14, works: 16, rooms: 12, academy: 6, flats: 30, villa: 8, house: 6, parking: 6, market: 6, oldshop: 6 }, likes: { [CONCRETE]: 1.6, [RIBBON]: 1.6 }, trades: ['국밥', '커피', '부동산', '분식'], paint: [0xe3ebf2, 0xcfd6dc, 0xf4f4f1, 0xbfc9d2, 0xdfe3e0], lane: 0xa3a7a9 },
  office: { mix: { office: 90, clinic: 20, shops: 22, corner: 26, new: 26, center: 10, flats: 24, parking: 8, academy: 10, rooms: 6, oldshop: 5, villa: 6, house: 4, market: 4 }, likes: { [STONE]: 2, [ZINC]: 1.5 }, trades: ['커피', '치과', '한의원', '국밥'], paint: [0xe9e4da, 0xd9d6cf, 0xcfd3d6, 0xf0ede6, 0xd8c9b0], lane: 0x9f9c97 },
  clinic: { mix: { clinic: 46, new: 40, corner: 26, cafe: 16, shops: 14, office: 50, flats: 30, parking: 6, villa: 14, house: 6, academy: 6, market: 4 }, likes: { [ZINC]: 2, [TILE]: 1.6 }, trades: ['내과의원', '치과', '미용실', '커피'], paint: [0xffffff, 0xf3f0ea, 0xe8eceb, 0x5a5f64, 0xd9cfc4], lane: 0xa8a299 },
  exam: { mix: { academy: 60, rooms: 26, shops: 22, clinic: 16, corner: 18, flats: 70, villa: 18, house: 8, oldshop: 10, office: 30, new: 8, rows: 6, market: 6, church: 0.6 }, likes: { [RIBBON]: 2 }, trades: ['영어학원', '수학학원', '분식', '태권도'], paint: [0xf0dfbd, 0xe9d2a6, 0xf6ecd8, 0xd9c7a2, 0xe3dccb], lane: 0xa19c95 },
  student: { mix: { rooms: 34, shops: 38, corner: 26, new: 16, cafe: 16, oldshop: 16, house: 14, pent: 16, villa: 12, academy: 10, clinic: 5, office: 40, flats: 24, market: 8, parking: 2, bath: 0.4, church: 0.5 }, likes: { [CONCRETE]: 1.6, [TILE]: 1.3 }, trades: ['노래방', '호프', '분식', '빈티지'], paint: [0xf5d48a, 0x8fcfc0, 0xf0b0a2, 0xa9cdee, 0xf6efe2], lane: 0x968279 },
  cafe: { mix: { cafe: 40, house: 34, pent: 16, new: 22, villa: 18, corner: 18, oldshop: 9, shops: 10, rows: 8, rooms: 5, office: 30, flats: 40, clinic: 3, market: 5, church: 0.5, bath: 0.4 }, likes: { [BRICK]: 1.8, [STUCCO]: 1.6 }, trades: ['커피', '꽃집', '사진관', '빈티지'], quiet: true, paint: [0xf3e2cb, 0xd99a7c, 0xb9c4a4, 0xfaf3e6, 0xcfae8f], lane: 0x97796c },
  villa: { mix: { villa: 60, rows: 26, pent: 20, house: 16, corner: 12, shops: 10, oldshop: 10, rooms: 8, market: 8, new: 5, flats: 60, academy: 5, clinic: 4, office: 20, church: 1, bath: 0.6 }, likes: { [STONE]: 2.2, [STUCCO]: 1.5 }, trades: ['세탁소', '부동산', '미용실', '반찬가게'], paint: [0xf6efe0, 0xecd9cc, 0xd9dcc4, 0xe6e1d8, 0xdcc9ae], lane: 0x9d9a96 },
  brick: { mix: { house: 56, pent: 34, rows: 20, villa: 14, oldshop: 14, corner: 8, cafe: 8, shops: 5, market: 6, flats: 50, church: 1.4, bath: 1, new: 3, office: 14, rooms: 3 }, likes: { [BRICK]: 4 }, trades: ['세탁소', '철물점', '미용실', '떡집'], quiet: true, paint: [0xd9c2a3, 0xe8dcc8, 0xcbb79c, 0xf0e6d6], lane: 0xa79f92 },
  flats: { mix: { flats: 99, clinic: 24, academy: 22, shops: 26, rows: 24, villa: 14, corner: 10, market: 12, office: 14, house: 6, new: 6, church: 1 }, likes: { [STUCCO]: 2, [TILE]: 1.5 }, trades: ['태권도', '세탁소', '내과의원', '영어학원'], paint: [0xffffff, 0xf4ead9, 0xdfe9ef, 0xe9e0ea, 0xe4eedf], lane: 0xa9a6a0 },
  market: { mix: { market: 60, oldshop: 44, shops: 24, corner: 18, pent: 14, house: 12, works: 6, villa: 10, rows: 6, rooms: 5, flats: 30, office: 24, clinic: 5, parking: 2, bath: 1, church: 0.5 }, likes: { [TILE]: 1.8, [METAL]: 1.5 }, trades: ['반찬가게', '떡집', '국밥', '분식'], paint: [0xbcd8c8, 0xf1e2ae, 0xb9d3e2, 0xe9e2d2, 0xd7b9a0], lane: 0x9b9d94 },
  oldtown: { mix: { oldshop: 46, works: 26, shops: 34, corner: 20, market: 10, office: 50, pent: 6, house: 6, rooms: 5, parking: 6, clinic: 5, new: 5, flats: 10, cafe: 4, bath: 0.6 }, likes: { [CONCRETE]: 2, [TILE]: 1.6 }, trades: ['조명', '인쇄소', '공업사', '국밥'], paint: [0xc9c2b4, 0xb5ada0, 0xd3c6a8, 0xa9b1b2, 0xcbb59a], lane: 0x86878a },
  tourist: { mix: { shops: 44, corner: 40, new: 24, clinic: 14, office: 60, oldshop: 14, cafe: 14, house: 10, rooms: 6, pent: 6, market: 10, villa: 6, parking: 4, flats: 14 }, likes: { [STONE]: 2.4 }, trades: ['미용실', '약국', '커피', '호프'], paint: [0xfbf6ec, 0xf0d9c2, 0xe5e8ea, 0xf2c9b8, 0xdfe9dd], lane: 0xa89a8c },
  calm: { mix: { cafe: 34, oldshop: 34, house: 34, new: 18, corner: 12, rows: 6, pent: 6, villa: 5, shops: 4, office: 20, flats: 10, market: 3 }, likes: { [BRICK]: 2, [STONE]: 1.6 }, trades: ['사진관', '커피', '떡집', '꽃집'], quiet: true, paint: [0xefe3cb, 0xd9c9ac, 0xc7b79b, 0xf4ecdd], lane: 0xa89e8b },
};

// (a district not here keeps the plain boxes: a palace, a park, a hillside)
export const DISTRICTS = {
  seongsu: 'factory', yeonnam: 'cafe', hongdae: 'student', mangwon: 'market', itaewon: 'tourist', gangnam: 'office', samseong: 'clinic', seonjeongneung: 'clinic',
  yeouido: 'office', songpa: 'villa', myeongdong: 'tourist', 'seoul-station': 'office', euljiro: 'oldtown', dongmyo: 'market', seodaemun: 'brick', magok: 'digital',
  gyeongbokgung: 'calm', jongmyo: 'calm',
};
export const moodName = (b) => b.mood || DISTRICTS[b.d];
export const moodOf = (b) => MOODS[moodName(b)];

// A tiled gable only in the housing streets between the districts, by the palaces and up the
// hills: where there is something to do or buy the roofs are flat (Yozi 2026-12-30; a church keeps its own).
const TILED = new Set(['villa', 'brick', 'flats']);
export const flatTop = (b) => { const m = moodName(b); return !!m && m !== 'calm' && (!!DISTRICTS[b.d] || !TILED.has(m)); };
