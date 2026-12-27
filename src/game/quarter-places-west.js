// The places west of x = -1300 (Namsan and Hannam): see game/quarter-places.js.
export const WEST = [
  {
    // Seonyudo Park (tools/seoul-city/build_seonyudo.py): the old waterworks'
    // island in the Han and the park on the bank across from it. Until now both
    // were only to look at from Mangwon; you walk there over Yanghwa Bridge or
    // the arched footbridge, Seonyugyo.
    id: 'seonyudo',
    names: {
      park: { ko: '선유도공원', en: 'Seonyudo Park', ja: '仙遊島公園', zh: '仙游岛公园' },
      bank: { ko: '양화한강공원', en: 'Yanghwa Hangang Park', ja: '楊花漢江公園', zh: '杨花汉江公园' },
    },
    apply: openSeonyudo,
    draw: () => import('./seonyudo-grounds.js'),
  },
  {
    // Boramae Park (tools/seoul-city/build_boramae.py), and the streets from
    // Singil that take you there.
    id: 'boramae',
    names: { boramae: { ko: '보라매공원', en: 'Boramae Park', ja: 'ポラメ公園', zh: '波拉美公园' } },
    apply: openStreets,
    draw: () => import('./boramae-grounds.js'),
  },
  {
    // The Anyangcheon's riverside park from Mokdong down to Gocheok Bridge
    // (tools/seoul-city/build_anyangcheon.py), crossed by its low footbridges.
    id: 'anyangcheon',
    names: { anyangcheon: { ko: '안양천 체육공원', en: 'Anyangcheon Sports Park', ja: '安養川体育公園', zh: '安养川体育公园' } },
    apply(map, data) { openStreets(map, data); map.decks = [...(map.decks || []), ...data.decks]; },
    draw: () => import('./anyangcheon-grounds.js'),
  },
  {
    // Gocheok Sky Dome, the ballpark across the bridge (tools/seoul-city/build_gocheok.py).
    id: 'gocheok',
    names: { gocheok: { ko: '고척모두하늘돔', en: 'Gocheok Modu Sky Dome', ja: '高尺モドゥスカイドーム', zh: '高尺Modu天空巨蛋' } },
    apply: openStreets,
    draw: () => import('./gocheok-grounds.js'),
  },
  {
    // Seoul National University's main gate (tools/seoul-city/build_snu.py), down Gwanak-ro.
    id: 'snu',
    names: { snu: { ko: '서울대학교 정문', en: 'Seoul National University Gate', ja: 'ソウル大学校 正門', zh: '首尔大学正门' } },
    apply: openStreets,
    draw: () => import('./snu-grounds.js'),
  },
  {
    // Hyochang Park (tools/seoul-city/build_hyochang.py), without its graves and
    // shrine until there are photos: nothing of a heritage site is guessed.
    id: 'hyochang',
    names: { hyochang: { ko: '효창공원', en: 'Hyochang Park', ja: '孝昌公園', zh: '孝昌公园' } },
    apply: openStreets,
    draw: () => import('./hyochang-grounds.js'),
  },
];

// The streets to a place, and what stands solid in it (tools/seoul-city/build_west.py).
export function openStreets(map, data) {
  map.roads.push(...data.roads.map((r) => ({ ...r, base: true, d: 'base' })));
  map.blockers.push(...(data.solid || []).map((p) => ({ p, low: true, d: data.id })));
}

// What Mangwon's map had there gives way: the two groves, the one block over
// the whole river, and the bridge nobody could walk on.
export function openSeonyudo(map, data) {
  const d = 'seonyudo', [x0, z0, x1, z1] = data.box, [ix, iz] = [-3440, 30]; // (a spot on the island)
  const round = (p) => { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]; };
  map.areas = map.areas.filter((a) => {
    if (a.d !== 'mangwon' || a.k !== 'park') return true;
    const b = round(a.p);
    return !((b[0] + b[2]) / 2 > x0 && (b[0] + b[2]) / 2 < x1 && (b[1] + b[3]) / 2 > z0 && (b[1] + b[3]) / 2 < z1 && b[1] > z0 - 5);
  });
  map.blockers = map.blockers.filter((b) => { if (b.d !== 'mangwon') return true; const r = round(b.p); return !(r[0] < ix && r[2] > ix && r[1] < iz && r[3] > iz); });
  map.landmarks = map.landmarks.filter((l) => !(l.type === 'banpobridge' && l.which === 'yanghwa'));
  map.blockers.push(...[...data.river, ...data.walls, ...data.under, ...data.solid].map((p) => ({ p, low: true, d })));
  map.bridges = [...(map.bridges || []), ...data.bridges];
  map.decks = [...(map.decks || []), ...data.decks];
  map.roads.push(...data.roads.map((r) => ({ ...r, base: true, d: 'base' })));
}
