// The all-1/4 size (?scale=quarter): Nanji as it really lies (Yozi 2026-12-26:
// "난지 쪽도 새로 실제처럼 만들어도 돼"). quarter/nanji.json holds the real
// parks at 1/4 (tools/seoul-city/build_nanji.py): Nanji Han River Park, Noeul
// Park on its hill, the Peace Park and its pond, Nanjicheon Park, the Oil Tank
// Culture Park and the World Cup Stadium. This opens the land they lie on and
// puts their ground, water, houses and walls into the map, in place, before
// the city is built. Drawn by game/nanji-grounds.js when you come near.
// Loaded with game/quarter-map.js, only with the switch on.
import { openPlace } from './quarter-open.js';

const CAMP_TENTS = 14; // tents with two chairs you can sit in (game/nanji-park.js); the others are only tents

export function quarterNanji(map, data) {
  const d = 'nanji', sky = map.landmarks.find((l) => l.type === 'skypark'), camp = map.landmarks.find((l) => l.type === 'nanjicamp');
  if (!sky || !camp) return map;
  const N = { peace: { ko: '평화의공원', en: 'Pyeonghwa Park' }, stream: { ko: '난지천공원', en: 'Nanjicheon Park' }, tanks: { ko: '문화비축기지', en: 'Oil Tank Culture Park' } };

  // The houses, two of them made up before, on their real plots.
  map.buildings = map.buildings.filter((b) => b.d !== d);
  openPlace(map, d, data, N);
  const { hill, stadium } = data, at = ([x, z]) => [+(hill.x + x).toFixed(1), +(hill.z + z).toFixed(1)];
  const round = ([x, z, r]) => Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * Math.PI / 6) * r, z + Math.sin(i * Math.PI / 6) * r]);
  map.blockers.push(
    { p: hill.foot.map(at), low: true, hill: true, d },
    { p: stadium.p, d }, ...data.tanks.map((t) => ({ p: round(t), d })),
  );

  // The campground: the tents beside its real lanes, the fires where there is room.
  const every = data.camp.tents.length / CAMP_TENTS, sat = new Set(Array.from({ length: CAMP_TENTS }, (_, i) => Math.floor(i * every)));
  const by = ([x, z, ...rest]) => [x - camp.x, z - camp.z, ...rest];
  camp.pitches = data.camp.tents.filter((_, i) => sat.has(i)).map(by);
  camp.fires = data.camp.fires.map(by);
  const xs = data.ground.flat().map((q) => q[0]), zs = data.ground.flat().map((q) => q[1]);
  map.landmarks.push({
    type: 'nanjiparks', x: hill.x, z: hill.z, ...data, tents: data.camp.tents.filter((_, i) => !sat.has(i)),
    huts: data.houses.filter((h) => h.y).map((h) => h.p), box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)],
  });
  return map;
}
