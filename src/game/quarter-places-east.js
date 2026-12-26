// The places east of x = -1300 (Namsan and Hannam): see game/quarter-places.js.

// A place with hills you walk up (`hills`: game/nanji-walk.js 'placehill'),
// bridges over its water (`decks`) and the real roads that lead there from the
// base map's last one (`roads`).
function withHills(map, data, d) {
  const huts = data.houses.filter((h) => h.y).map((h) => h.p);
  data.hills.forEach((h, i) => {
    map.landmarks.push({ ...h, huts: i ? [] : huts });
    map.blockers.push({ p: h.foot.map(([x, z]) => [+(h.x + x).toFixed(1), +(h.z + z).toFixed(1)]), low: true, hill: true, d });
  });
  map.decks.push(...data.decks);
  map.roads.push(...data.roads.map((r) => ({ ...r, d: 'base', base: true })));
}

export const EAST = [
  {
    id: 'dreamforest',
    names: { park: { ko: '북서울꿈의숲', en: 'Dream Forest' }, square: { ko: '꿈의숲 광장', en: 'Dream Forest Square' }, lawn: { ko: '청운답원', en: 'Cheongun Lawn' }, pond: { ko: '월영지', en: 'Wolyeongji Pond' }, falls: { ko: '칠폭지', en: 'Chilpokji Pond' } },
    apply(map, data) {
      withHills(map, data, 'dreamforest');
      map.blockers.push({ p: data.spots.deer, low: true, d: 'dreamforest' });
    },
    draw: () => import('./dreamforest-grounds.js'),
  },
  {
    id: 'eungbong',
    names: { park: { ko: '응봉산', en: 'Eungbongsan' } },
    apply: (map, data) => withHills(map, data, 'eungbong'),
    draw: () => import('./eungbong-grounds.js'),
  },
  {
    id: 'gwangnaru',
    names: { park: { ko: '광나루한강공원', en: 'Gwangnaru Hangang Park' }, amsa: { ko: '암사생태공원', en: 'Amsa Ecological Park' }, han: { ko: '한강', en: 'Han River' } },
    apply: (map, data) => map.blockers.push(...data.shut.map((p) => ({ p, low: true, d: 'gwangnaru' }))), // (piers, and bridge ends too low to walk under)
    draw: () => import('./gwangnaru-grounds.js'),
  },
];
