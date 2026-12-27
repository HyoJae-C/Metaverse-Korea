// Landmarks in the map's search ("Sungnyemun", "보신각", "King Sejong"):
// the gates, statues and towers that are neither a shop, a meeting zone nor a
// district, so the search found nothing for them before.
//
// Places come from the map's own landmarks (districts/*.json, already moved
// to world metres by core/districts.js), so a landmark that moves keeps its
// search result. To add one: an entry keyed by its landmark `type` (and
// `kind` when one type has several, like the two statues), its names, other
// names people type (`also`), and `go`: where guidance ends, in metres from
// the landmark, on open ground in front of it (tests/landmark-search.test.mjs
// checks it is not inside a building or blocker).
export const LANDMARK_SEARCH = [
  { type: 'sungnyemun', icon: '🏯', go: [0, 20], // the lawn south of the gate, by its stamp
    name: { en: 'Sungnyemun (Namdaemun)', ko: '숭례문 (남대문)', ja: '崇礼門（南大門）', zh: '崇礼门（南大门）' },
    also: ['Namdaemun Gate', 'Great South Gate', '남대문', '南大門', '南大门'] },
  { type: 'oldstation', icon: '🚉', go: [11, 0], // the plaza in front of it
    name: { en: 'Old Seoul Station (Culture Station Seoul 284)', ko: '구 서울역사 (문화역서울284)', ja: '旧ソウル駅舎（文化駅ソウル284）', zh: '旧首尔站（文化站首尔284）' },
    also: ['Seoul Station', 'Culture Station Seoul 284', '서울역', '문화역서울284', 'ソウル駅', '首尔站'] },
  { type: 'heunginjimun', icon: '🏯', go: [8, 0],
    name: { en: 'Heunginjimun (Dongdaemun Gate)', ko: '흥인지문 (동대문)', ja: '興仁之門（東大門）', zh: '兴仁之门（东大门）' },
    also: ['Dongdaemun Gate', 'Great East Gate', '동대문', '東大門', '东大门'] },
  { type: 'bosingak', icon: '🔔', go: [0, 10], // where you stand to ring the bell
    name: { en: 'Bosingak Bell Pavilion', ko: '보신각', ja: '普信閣', zh: '普信阁' },
    also: ['Bosingak', 'Bell', '종각', '鐘閣', '钟阁'] },
  { type: 'statue', kind: 'king', icon: '🗿', go: [0, 12],
    name: { en: 'Statue of King Sejong', ko: '세종대왕 동상', ja: '世宗大王像', zh: '世宗大王铜像' },
    also: ['Sejong', '세종대왕', '세종'] },
  { type: 'statue', kind: 'admiral', icon: '🗿', go: [0, -12],
    name: { en: 'Statue of Admiral Yi Sun-sin', ko: '이순신 장군 동상', ja: '李舜臣将軍像', zh: '李舜臣将军铜像' },
    also: ['Yi Sun-sin', 'Yi Sunsin', '이순신'] },
  { type: 'ddp', icon: '🏛️', go: [8, 42], // its front plaza, by the stamp
    name: { en: 'Dongdaemun Design Plaza (DDP)', ko: '동대문디자인플라자 (DDP)', ja: '東大門デザインプラザ（DDP）', zh: '东大门设计广场（DDP）' } },
  { type: 'hanokgate', icon: '🏘️', go: [0, 8],
    name: { en: 'Namsangol Hanok Village', ko: '남산골 한옥마을', ja: '南山コル韓屋村', zh: '南山谷韩屋村' },
    also: ['Hanok Village', '한옥마을'] },
  { type: 'cablecar', icon: '🚡', go: [0, 8],
    name: { en: 'Namsan Cable Car (N Seoul Tower)', ko: '남산 케이블카 (N서울타워)', ja: '南山ケーブルカー（Nソウルタワー）', zh: '南山缆车（N首尔塔）' },
    also: ['Namsan', 'N Tower', 'Seoul Tower', '남산', '남산타워', '서울타워'] },
  { type: 'haneultower', icon: '🗼', go: [0, 20],
    name: { en: 'Modu Tower', ko: '모두타워', ja: 'モドゥタワー', zh: 'Modu塔' } },
  { type: 'tower63', icon: '🏢', go: [14.2, 19.1], // beside the ring of its revolving door (east end)
    name: { en: '63 Building', ko: '63빌딩', ja: '63ビル', zh: '63大厦' } },
  { type: 'naksanpin', icon: '⛰️', go: [0, 0], // Naksan Park, on the hill inside the city wall
    name: { en: 'Naksan Park (Seoul City Wall)', ko: '낙산공원 (한양도성)', ja: '駱山公園（漢陽都城）', zh: '骆山公园（汉阳都城）' },
    also: ['Naksan', 'City Wall', 'Seoul City Wall', 'Hanyangdoseong', '낙산', '성곽길', '한양도성', '駱山', '骆山'] },
  // The temples: at the way in, between the first gate and the next (not in
  // the yard or at a hall's door: you walk in through the gates; the same
  // spot as their hall's "go" in stores.json).
  { type: 'bongeunsa', icon: '🪷', go: [17.7, 46.8], // inside Iljumun, in front of Jinyeomun
    name: { en: 'Bongeunsa Temple', ko: '봉은사', ja: '奉恩寺（ボンウンサ）', zh: '奉恩寺' },
    also: ['Bongeunsa', 'Temple', '절', '사찰', 'お寺', '寺庙'] },
  { type: 'jogyesa', icon: '🪷', go: [23.6, 2.5], // just inside Iljumun, off Ujeongguk-ro
    name: { en: 'Jogyesa Temple', ko: '조계사', ja: '曹渓寺（チョゲサ）', zh: '曹溪寺' },
    also: ['Jogyesa', 'Temple', '절', '사찰', 'お寺', '寺庙'] },
  { type: 'peacegate', icon: '⛩️', go: [0, 12],
    name: { en: 'World Peace Gate', ko: '평화의 문', ja: '平和の門', zh: '和平之门' },
    also: ['Peace Gate', '평화의문'] },
  // The weekend farm and its seed shop: where you stand at the stall.
  { type: 'farm', icon: '🌱', go: [5.8, 8.5], // by the farm stand, outside the glasshouse's door
    name: { en: 'Weekend Farm (Yongsan Family Park)', ko: '주말농장 (용산가족공원 텃밭)', ja: '週末農園（龍山家族公園）', zh: '周末农场（龙山家族公园）' },
    also: ['Farm', 'Eco Farm', 'Allotment', '텃밭', '농장', '친환경 텃밭', '農園', '农场'] },
  { type: 'seedshop', icon: '🌰', go: [2.1, 0], // in front of its counter
    name: { en: 'Dongdaemun Seed Shop', ko: '동대문 종묘상', ja: '東大門 種苗店', zh: '东大门种苗店' },
    also: ['Seed Shop', 'Seeds', '종묘상', '씨앗', '씨앗 가게', '種', '种子'] },
  // Modu Archery Field in Ttukseom Han River Park: just behind its shooting line.
  { type: 'recurve', icon: '🎯', go: [-2.5, -0.4],
    name: { en: 'Modu Archery Field (Ttukseom)', ko: '모두 양궁장 (뚝섬)', ja: 'モドゥアーチェリー場（トゥクソム）', zh: '模度射箭场（纛岛）' },
    also: ['Archery', 'Olympic archery', 'Recurve', '양궁', '양궁장', '활쏘기', 'アーチェリー', '射箭'] },
  // Places made on real ground (game/quarter-places-east.js).
  { type: 'placehill', id: 'eungbong', icon: '⛰️', go: [17, -56], // the foot of its way up
    name: { en: 'Eungbongsan', ko: '응봉산', ja: '鷹峰山', zh: '鹰峰山' },
    also: ['Eungbong Mountain', '응봉산 팔각정', '팔각정', '응봉'] },
  { type: 'olympicstadium', icon: '🏟️', go: [-38, 4], // by its west gate
    name: { en: 'Olympic Stadium (Jamsil Sports Complex)', ko: '올림픽주경기장 (잠실종합운동장)', ja: 'オリンピック主競技場（蚕室総合運動場）', zh: '奥林匹克主竞技场（蚕室综合运动场）' },
    also: ['Jamsil Stadium', '주경기장', '잠실 주경기장', '종합운동장'] },
];

const norm = (v) => String(v ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[\s\-_'·.()（）]+/g, '');

// The searchable landmarks found on this map: { key, icon, name, also, x, z }
// with (x, z) where guidance ends.
export function landmarkPlaces(landmarks = []) {
  const out = [];
  for (const e of LANDMARK_SEARCH) {
    const l = landmarks.find((m) => m.type === e.type && (!e.kind || m.kind === e.kind) && (!e.id || m.id === e.id) && Number.isFinite(m.x));
    if (!l) continue; // that landmark isn't on this map
    out.push({ key: e.kind || e.id ? `${e.type}:${e.kind || e.id}` : e.type, icon: e.icon, name: e.name, also: e.also || [], x: l.x + (l.go?.[0] ?? e.go[0] * (l.shrunk || 1)), z: l.z + (l.go?.[1] ?? e.go[1] * (l.shrunk || 1)) }); // (l.go: its own spot, quarter/ddp.json)
  }
  return out;
}

// The Han River Boat Taxi's piers (map.boatTaxi from scripts/build-boat-taxi.mjs,
// Yozi 2026-12-20 "지도에 보트선착장도 표시"): drawn on the map as ⛴️ and found
// by the search like a landmark. (x, z) is where the gangway meets the bank,
// so guidance ends on the path, not out on the water; (px, pz) is the pier.
// Names: the pier's own ("Mangwon") plus "… Pier" in the map's languages
// (the same wording as boat.pier in src/i18n), and words for any pier.
const PIER_WORDS = ['Pier', 'Boat', 'Boat Taxi', 'Ferry', 'Han River Boat Taxi', 'Water Taxi', '선착장', '보트', '보트택시', '한강보트택시', '한강버스', '수상택시', '船着場', '水上タクシー', '码头', '碼頭', '游船', 'Muelle', 'Embarcadère', 'Píer', 'Dermaga', 'ท่าเรือ', 'Bến', 'رصيف'];
export function pierPlaces(boatTaxi) {
  return (boatTaxi?.piers || []).filter((p) => p.name && Array.isArray(p.land) && Array.isArray(p.at)).map((p) => ({
    key: `pier:${p.id}`, icon: '⛴️', pier: p.name,
    name: { en: `${p.name.en} Pier`, ko: `${p.name.ko} 선착장`, ja: `${p.name.ja}船着場`, zh: `${p.name.zh}码头` },
    also: [...Object.values(p.name), ...PIER_WORDS],
    x: p.land[0], z: p.land[1], px: p.at[0], pz: p.at[1],
  }));
}

// Does a landmark match the search text? Its names in any language, or one of
// its other names, ignoring case, spaces and brackets.
export function landmarkMatches(place, query) {
  const q = norm(query);
  if (!q) return false; // landmarks show only when searched for, not in the full list
  return [...Object.values(place.name), ...place.also].some((x) => norm(x).includes(q));
}
