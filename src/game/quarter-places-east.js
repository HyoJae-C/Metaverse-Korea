// The places east of x = -1300 (Namsan and Hannam): see game/quarter-places.js.
import { pointInPoly } from '../core/collision.js';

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
    names: { park: { ko: '응봉산', en: 'Eungbongsan' }, climb: { ko: '응봉암벽등반공원', en: 'Eungbong Climbing Park' } },
    apply(map, data) {
      withHills(map, data, 'eungbong');
      map.landmarks.find((l) => l.type === 'placehill' && l.id === 'eungbong').label = { ko: '응봉산', en: 'Eungbongsan', ja: '鷹峰山', zh: '鹰峰山' }; // (its name on the map)
      map.blockers.push(...data.walls.map((w) => ({ p: w.p, d: 'eungbong' })));
    },
    draw: () => import('./eungbong-grounds.js'),
  },
  {
    id: 'gwangnaru',
    names: { park: { ko: '광나루한강공원', en: 'Gwangnaru Hangang Park' }, amsa: { ko: '암사생태공원', en: 'Amsa Ecological Park' }, han: { ko: '한강', en: 'Han River' } },
    apply: (map, data) => map.blockers.push(...data.shut.map((p) => ({ p, low: true, d: 'gwangnaru' }))), // (piers, and bridge ends too low to walk under)
    draw: () => import('./gwangnaru-grounds.js'),
  },
  {
    id: 'jamsil',
    names: { complex: { ko: '잠실종합운동장', en: 'Jamsil Sports Complex' }, asia: { ko: '아시아공원', en: 'Asia Park' }, stadium: { ko: '올림픽주경기장', en: 'Olympic Stadium' } },
    apply(map, data) {
      map.landmarks.push({ type: 'olympicstadium', x: data.stadium_.x, z: data.stadium_.z, label: { ko: '올림픽주경기장', en: 'Olympic Stadium', ja: 'オリンピック主競技場', zh: '奥林匹克主竞技场' } }); // (its name on the map and in the search)
      const [whole] = data.areas, inside = (p) => p.every(([x, z]) => pointInPoly(x, z, whole.p));
      map.areas = map.areas.filter((a) => !(a.d === 'songpa' && a.k === 'plaza' && inside(a.p))); // (the empty square that stood in for the pools)
      map.blockers.push(...[...data.stands, ...data.halls.map((h) => h.p)].map((p) => ({ p, d: 'jamsil' })));
    },
    draw: () => import('./jamsil-grounds.js'),
  },
  {
    id: 'peacehall',
    names: { campus: { ko: '경희대학교', en: 'Kyung Hee University' }, hill: { ko: '천장산', en: 'Cheonjangsan' }, pond: { ko: '선동호', en: 'Seondongho Pond' } },
    apply(map, data) {
      withHills(map, data, 'peacehall');
      map.blockers.push(...data.landmarks.map((l) => ({ p: l.p, d: 'peacehall' })));
    },
    draw: () => import('./peacehall-grounds.js'),
  },
];
