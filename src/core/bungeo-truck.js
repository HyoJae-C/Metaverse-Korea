// The bungeoppang truck (붕어빵 트럭): a little blue truck with a griddle on
// its bed, selling fish-shaped pastries from a white paper bag. Rare on
// purpose (Yozi 2026-11-30): it is out only some of the time, in winter or
// in the snow (truckOut below), in front of one subway station that changes
// every day. It drives up and parks, and drives off when its time is over.
// Everyone sees the same truck: all of it is worked out from the clock and
// the shared weather. No three.js here (game/bungeo-truck.js puts it on the
// street, core/bungeo-truck-model.js draws it).
import { WEATHER_SLOT_MS, seasonAt } from './weather-roll.js';
import { PEOPLE_K } from './world-scale.js';

// Where it parks, by station (region.json "subway"): the middle of the
// truck, its long side along x in its own frame, the counter facing +z (as
// three.js turns by ry). Each is on the pavement beside a stair exit, clear
// of buildings, the exit and shop doors (tests/bungeo-truck.test.mjs).
// The stations are where players actually are (Yozi 2026-11-30: not
// Myeongdong, few go there): counted from everyone's last known place on
// the street, the busiest parts of town are Seongsu, Bukchon (Anguk), Seoul
// Forest, Gyeongbokgung, Hongdae and Sinchon. Gangnam, Jamsil and Myeongdong
// had almost nobody. Count again when the game has more players. (Seoul
// Forest station's exits stand among the park's trees: the trees are kept
// off the truck's place there, truckClear below, Yozi 2026-12-01.)
export const TRUCK_SPOTS = [
  { station: 'seongsu-station', x: 8.6, z: 15.9, ry: -0.358 },
  { station: 'anguk-station', x: -1533.5, z: -902.1, ry: 4.712 },
  { station: 'seoul-forest-station', x: -259.6, z: 51.5, ry: 1.571 }, // (in front of exit 2's mouth, to one side: not behind the exit, Yozi 2026-12-01)
  { station: 'gyeongbokgung-station', x: -1867, z: -868, ry: -0.785 },
  { station: 'hongik-univ-station', x: -2922.9, z: -311, ry: 0.755 },
  { station: 'sinchon-station', x: -2622.3, z: -305.1, ry: 2.728 },
];

// The truck in its own metres: the bed (the stall) from x = -2 to 1, the cab
// in front of it to 2.2; 1.7 m wide. The seller stands on the bed.
export const TRUCK = { x0: -2, x1: 2.2, bedX1: 1, hz: 0.85, bedY: 0.78 };
export const SELLER = { x: -0.6, z: 0.05 };
// Where you stand to buy (one spot for each kind), and where the people
// already waiting stand (a place is never empty: Yozi).
export const BUY_Z = 1.55;
export const WAITING = [{ x: 0.75, z: 1.75 }, { x: 1.5, z: 2.15 }];

const local = (s, x, z) => { const c = Math.cos(s.ry) * PEOPLE_K, n = Math.sin(s.ry) * PEOPLE_K; return [s.x + x * c + z * n, s.z - x * n + z * c]; };
export const truckPoint = (spot, x, z) => { const [wx, wz] = local(spot, x, z); return { x: wx, z: wz }; };
// What you can't walk through.
export const truckFootprint = (spot) => [[TRUCK.x0, -TRUCK.hz], [TRUCK.x1, -TRUCK.hz], [TRUCK.x1, TRUCK.hz + 0.08], [TRUCK.x0, TRUCK.hz + 0.08]].map(([x, z]) => local(spot, x, z));

// No street or park tree grows where it parks and where people stand to buy
// (core/world.js keeps this circle [x, z, r] clear, as for a landmark).
export const truckClear = (spot) => { const [x, z] = local(spot, 0.1, 1.1); return [x, z, 4.6 * PEOPLE_K]; };

// The day in Seoul (the truck moves at midnight there).
export const seoulDay = (ms) => Math.floor((ms + 9 * 3600e3) / 86400e3);
export const truckSpot = (ms = Date.now()) => TRUCK_SPOTS[((seoulDay(ms) % TRUCK_SPOTS.length) + TRUCK_SPOTS.length) % TRUCK_SPOTS.length];

// When it is out, the same for everyone: rolled for each half hour of
// weather (core/weather-roll.js). Never in the rain. In winter (Yozi
// 2026-12-01: it need not snow; in winter it may come more, as an event) it
// is out whenever it snows and for a third of the other dry half hours:
// about half of a winter's day. In the other seasons only in the snow, half
// of the time.
export const TRUCK_CHANCE = 0.5; // in the snow, outside winter
export const WINTER_CHANCE = 1 / 3; // a winter half hour with no snow
export function truckRoll(ms = Date.now()) {
  let h = (Math.floor(ms / WEATHER_SLOT_MS) ^ 0x6b756e67) >>> 0; // (its own salt: not the weather's roll)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
// Winter: Seoul's calendar (December to February), unless an operator has
// set another season for the weather (admin.html → Weather).
export const truckWinter = (ms, season) => (season === 'winter' ? true : !season || season === 'auto' || season === 'default' ? seasonAt(ms) === 'winter' : false);
// kind: the weather now ('clear', 'snow', 'rain'…); season: the operators' setting.
export function truckOut(ms, kind, season = 'auto') {
  if (kind === 'rain' || kind === 'storm') return false;
  const winter = truckWinter(ms, season);
  if (kind === 'snow') return winter || truckRoll(ms) < TRUCK_CHANCE;
  return winter && truckRoll(ms) < WINTER_CHANCE;
}

// What it sells: a bag of three, red bean or custard. Eaten from the hand
// (held 'food:bungeoppang', core/held.js), one fish a bite.
export const BUNGEO_BITES = 3;
export const BUNGEO_STORE = {
  id: 'bungeo-truck', category: 'market', carts: true,
  name: { en: 'Golden Bungeoppang', ko: '황금붕어빵', ja: '黄金プンオパン', zh: '黄金鲫鱼饼' },
  products: [
    { id: 'bungeo-pat', stall: 'bungeo', model: 'bungeoppang', snack: 'bungeoppang', bites: BUNGEO_BITES, noGift: true, color: '#b5553c', price: 2000, at: -1.0,
      name: { en: 'Red Bean Bungeoppang (3)', ko: '팥 붕어빵 (3개)', ja: 'あんこプンオパン（3個）', zh: '红豆鲫鱼饼（3个）' },
      desc: { en: 'Fish-shaped pastries hot off the iron, filled with sweet red bean. Korea\'s winter street snack: three in a white paper bag.', ko: '틀에서 갓 구운 붕어 모양 빵에 달콤한 팥이 가득. 겨울 길거리 간식의 대표예요. 하얀 봉투에 세 마리.', ja: '焼きたての魚の形のおやつ、中は甘いあんこ。韓国の冬の屋台の定番です。白い紙袋に3個。', zh: '刚出炉的鱼形小点心，里面是甜红豆。韩国冬天的街头小吃，白纸袋装三个。' } },
    { id: 'bungeo-cream', stall: 'bungeo', model: 'bungeoppang', snack: 'bungeoppang', bites: BUNGEO_BITES, noGift: true, color: '#e8c35a', price: 2000, at: -0.2,
      name: { en: 'Custard Bungeoppang (3)', ko: '슈크림 붕어빵 (3개)', ja: 'カスタードプンオパン（3個）', zh: '奶油鲫鱼饼（3个）' },
      desc: { en: 'Fish-shaped pastries hot off the iron, filled with soft custard cream. Three in a white paper bag.', ko: '틀에서 갓 구운 붕어 모양 빵에 부드러운 슈크림이 가득. 하얀 봉투에 세 마리.', ja: '焼きたての魚の形のおやつ、中はとろりとしたカスタード。白い紙袋に3個。', zh: '刚出炉的鱼形小点心，里面是柔滑的奶油。白纸袋装三个。' } },
  ],
};
// The board over the counter, and the seller's name.
// (the truck's name is 황금붕어빵, "Golden Bungeoppang": Yozi 2026-11-30)
export const BUNGEO_SIGN = { en: 'Golden Bungeoppang', ko: '황금붕어빵', ja: '黄金プンオパン', zh: '黄金鲫鱼饼' };
export const BUNGEO_SELLER = { en: 'Bungeoppang uncle', ko: '붕어빵 아저씨', ja: 'プンオパンのおじさん', zh: '鲫鱼饼大叔' };

// A bungeoppang drawn flat: the body, the tail, an eye, a few scales.
// (dir: 1 nose to the left, -1 to the right.) On the truck's board and on
// the paper bag in your hand (core/held.js).
export function drawFish(g, cx, cy, r, dir = 1) {
  g.save();
  g.translate(cx, cy);
  g.scale(dir, 1);
  g.fillStyle = '#f4c069'; g.strokeStyle = '#8a4b14'; g.lineWidth = Math.max(1.5, r * 0.09);
  g.beginPath();
  g.ellipse(-r * 0.2, 0, r * 0.82, r * 0.5, 0, 0, Math.PI * 2);
  g.fill(); g.stroke();
  g.beginPath();
  g.moveTo(r * 0.5, 0); g.lineTo(r * 1.1, -r * 0.48); g.lineTo(r * 0.95, 0); g.lineTo(r * 1.1, r * 0.48); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = '#8a4b14';
  g.beginPath(); g.arc(-r * 0.66, -r * 0.12, r * 0.07, 0, Math.PI * 2); g.fill();
  for (const x of [-0.25, 0.05, 0.33]) { g.beginPath(); g.arc(x * r, 0, r * 0.26, -1, 1); g.stroke(); }
  g.restore();
}
