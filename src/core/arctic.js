// Rovaniemi special (Yozi 2026-12-23; first a made-up North Pole, then "산타
// 공식 마을 로바니에미로", "핀란드 로바니에미라고 적으면 되겠네"): a
// Christmas trip. At Gimpo Airport's MODU AIR desk you buy a round-trip
// ticket, walk through the gate and fly to Santa Claus Village in
// Rovaniemi, Finland: ice fishing, a campfire, the Igloo Café (elves serve
// coffee and hot food), the elves' gift-wrapping job and Santa's house.
// Until the end of 31 December (KST).
//
// Ice fishing: five Finnish fish, one of each rarity (core/lapland-fish.js).
// Each catch fills in the Lapland book and goes in the Lapland bucket: sold
// only at the elf grandpa's stall here, at 1.25 times a Seoul fish, or put
// in a home fish tank. Bites come at the same shares as in Seoul (★1
// 75.85 % … ★5 0.05 %) and after the same wait, so an hour here earns about
// 1.25 times an hour at Seoul's lucky spot (none here; no fish slips off, no boots).
// The pure part (no three.js, no DOM), tested in tests/arctic.test.mjs.
import { LAPLAND_FISH, laplandFish, LaplandBucket, BUCKET_MAX } from './lapland-fish.js';
import { TIER_SHARE, biteWait } from './fishing.js';

const KST = 9 * 3600e3;
// The last moment: 31 December 2026, 24:00 KST.
export const ARCTIC_END = Date.UTC(2026, 11, 31, 24) - KST;
export const ARCTIC_UNTIL = '2027-01-01T00:00:00+09:00'; // (stores.json "until", the same moment)
export const arcticOpen = (now = Date.now()) => now < ARCTIC_END;
// Round trip, paid once at the desk; the flight back is in it. Yozi 12-23:
// ₩150,000 (first the subway fare twice; then "더 올려도 될 것 같은데 15만원").
export const TICKET = 150000;

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
// how: the line when it comes up; fact: one true line each (sources in the comments).
const MORE = {
  'fi-perch': {
    how: N('A perch! Finland\'s favourite.', '유럽농어를 낚았어요! 핀란드 사람들이 제일 좋아하는 물고기.', 'パーチが釣れた！フィンランドで一番人気。', '钓到了河鲈！芬兰人最爱的鱼。'),
    // Voted Finland's national fish in 2017 (ahven; the Finnish fisheries' national fish vote).
    fact: N('In 2017 Finns voted it their national fish. It is the fish most caught through the ice.', '2017년 투표로 핀란드의 "국민 물고기"가 됐어요. 얼음낚시에서 가장 많이 잡혀요.', '2017年の投票でフィンランドの「国の魚」に。氷上釣りで一番よく釣れます。', '2017年芬兰人投票选它为"国鱼"。冰钓中最常钓到的鱼。'),
  },
  'fi-whitefish': {
    how: N('A whitefish, silver all over!', '유럽흰송어를 낚았어요! 온몸이 은빛.', 'ホワイトフィッシュ！全身が銀色。', '钓到了白鲑！浑身银亮。'),
    // Siika: a staple of Finnish smoked fish (Natural Resources Institute Finland, Luke).
    fact: N('Siika in Finnish: smoked over a fire, it is a favourite Finnish dish.', '핀란드 말로 "시이카". 불에 훈제한 시이카는 핀란드 사람들이 즐겨 먹는 음식이에요.', 'フィンランド語で「シーカ」。燻製は定番のごちそう。', '芬兰语叫"siika"，熏制后是芬兰人爱吃的菜。'),
  },
  'fi-pike': {
    how: N('A pike! Long, green, spotted and full of teeth.', '강꼬치고기를 낚았어요! 길쭉한 초록 몸에 점박이, 이빨이 가득해요.', 'パイクが釣れた！細長い緑の体に斑点、歯がずらり。', '钓到了狗鱼！长长的绿身斑点，满嘴尖牙。'),
    // Ambush predator; backward-pointing teeth (Esox lucius).
    fact: N('It waits still among the weeds, then strikes in a flash. Its teeth point backwards, so a catch can\'t slip out.', '물풀 사이에 가만히 숨어 있다가 순식간에 덮쳐요. 이빨이 안쪽으로 휘어 있어서 문 먹이는 못 빠져나가요.', '水草の間でじっと待ち、一瞬で襲います。歯が内向きなので獲物は逃げられません。', '它静静躲在水草间，一瞬间扑出。牙齿向内弯，咬住的猎物逃不掉。'),
  },
  'fi-burbot': {
    how: N('A burbot from under the ice!', '얼음 밑에서 모캐가 올라왔어요!', '氷の下からカワメンタイ！', '冰下钓上了一条江鳕！'),
    // The only freshwater gadid; spawns in midwinter under the ice (Lota lota).
    fact: N('The only cod that lives in fresh water, and it lays its eggs in midwinter, right under the ice.', '대구 무리 가운데 유일하게 민물에 살고, 한겨울 얼음 바로 밑에서 알을 낳아요.', 'タラの仲間で唯一淡水にすみ、真冬に氷のすぐ下で産卵します。', '鳕鱼家族里唯一生活在淡水的，而且在隆冬的冰层下产卵。'),
  },
  'fi-char': {
    how: N('An Arctic char! Red belly, white-edged fins, rare as can be.', '북극곤들매기를 낚았어요! 빨간 배에 흰 테 지느러미, 아주 귀한 물고기.', 'ホッキョクイワナ！赤いお腹に白ふちのヒレ、とても珍しい。', '钓到了北极红点鲑！红肚皮白边鳍，非常稀有。'),
    // The northernmost freshwater fish (Salvelinus alpinus).
    fact: N('It lives farther north than any other freshwater fish in the world.', '세상의 민물고기 가운데 가장 북쪽까지 살아요.', '世界の淡水魚で一番北まですんでいます。', '它是世界上分布最靠北的淡水鱼。'),
  },
};
// The book's five, at Seoul's shares of each rarity (core/fishing.js TIER_SHARE).
export const ARCTIC_KINDS = LAPLAND_FISH.map((f) => ({ ...f, w: TIER_SHARE[f.rarity], ...MORE[f.id] }));
export const arcticKind = (id) => ARCTIC_KINDS.find((k) => k.id === id) || null;
const TOTAL_W = ARCTIC_KINDS.reduce((a, k) => a + k.w, 0);
// A bite's share (0..1), without bait.
export const chanceOf = (k) => k.w / TOTAL_W;
// Taps to pull it out once it bites (5 seconds for them), by its stars.
export const REEL_SECONDS = 5;
export const tapsFor = (k) => [0, 6, 9, 12, 15, 18][k.rarity];
export { biteWait }; // (Seoul's)
export const BITE_WINDOW = 1.4; // seconds to answer the bite

// The book: { id: { n, first (ms) } }, on this device and in the cloud save
// with every mk. key.
const BOOK_KEY = 'mk.arcticbook';
export class ArcticBook {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.c = {};
    try {
      const raw = JSON.parse(storage?.getItem(BOOK_KEY) || '{}');
      for (const k of ARCTIC_KINDS) {
        const e = raw?.[k.id];
        if (e && Number.isInteger(e.n) && e.n > 0) this.c[k.id] = { n: e.n, first: Number(e.first) || 0 };
      }
    } catch { /* broken: start empty */ }
  }
  has(id) { return !!this.c[id]; }
  count(id) { return this.c[id]?.n || 0; }
  // Catches without the ★5 yet (0 once it is in the book): what charPity goes by.
  get dry() { return this.has('fi-char') ? 0 : ARCTIC_KINDS.reduce((a, k) => a + this.count(k.id), 0); }
  get found() { return ARCTIC_KINDS.filter((k) => this.has(k.id)).length; }
  // Returns true the first time.
  add(id, now = Date.now()) {
    if (!arcticKind(id)) return false;
    const fresh = !this.c[id];
    this.c[id] = { n: this.count(id) + 1, first: this.c[id]?.first || now };
    try { this.storage?.setItem(BOOK_KEY, JSON.stringify(this.c)); } catch { /* storage blocked */ }
    return fresh;
  }
}

// 1.25 times a Seoul fish of the same stars (the prices in core/lapland-fish.js).
export const ARCTIC_BONUS = 1.25;
export const sellPrice = (f) => f.price;
// One bite. bait: rarer kinds (★3 and up) bite twice as often while it lasts.
export const BAIT_BOOST = 2;
// The first Arctic char only: the special is open for a few days, and at 0.05 %
// a bite it takes some 7 hours. After PITY_START catches without one its chance
// creeps up, and the PITY_CAP-th (about 2 hours of fishing) is sure to be it.
// Later ones bite at the plain share. (Seoul's legends do the same over weeks.)
export const PITY_START = 300, PITY_CAP = 600;
export const charPity = (dry) => (dry < PITY_START ? 0 : dry >= PITY_CAP - 1 ? 1 : ((dry - PITY_START) / (PITY_CAP - 1 - PITY_START)) ** 4);
export function rollBite(rand = Math.random, bait = false, dry = 0) {
  const pity = charPity(dry);
  if (pity && rand() < pity) return arcticKind('fi-char');
  const wOf = (k) => k.w * (bait && k.rarity >= 3 ? BAIT_BOOST : 1);
  let r = rand() * ARCTIC_KINDS.reduce((a, k) => a + wOf(k), 0);
  for (const k of ARCTIC_KINDS) { r -= wOf(k); if (r < 0) return k; }
  return ARCTIC_KINDS[0];
}
export { LAPLAND_FISH, laplandFish, BUCKET_MAX };
export { LaplandBucket as ArcticBucket };
// The elf grandpa's bait: a pack of five bites, two packs a day (KST).
export const ARCTIC_BAIT = { price: 1500, bites: 5, daily: 2 };

// Santa's house: empty while he is out in Seoul (game/santa-hunt.js, until
// 27 December), home from the 28th.
export { SANTA_END } from './santa-hunt.js';

// The elves' gift wrapping (엘프의 선물 포장): a part-time shift at the elves'
// table. Each order is a card: a box, its paper and its ribbon; pick the
// three that match and wrap it. The server pays it like any shift (job
// 'wrap': job_finish, supabase/212_arctic_wrap.sql), by the time worked and
// how well it went, times 1.25 (core/career.js PAY_MULT).
export const WRAP_ORDERS = 6;
export const WRAP_SECONDS = 75; // the shift's clock
export const WRAP_BOXES = [
  { id: 'cube', emoji: '📦', name: N('Square box', '네모 상자', '四角い箱', '方盒') },
  { id: 'long', emoji: '🎿', name: N('Long box', '긴 상자', '長い箱', '长盒') },
  { id: 'round', emoji: '🥁', name: N('Round box', '둥근 상자', '丸い箱', '圆盒') },
];
export const WRAP_PAPERS = [
  { id: 'red', css: '#d7262e', name: N('Red', '빨강', '赤', '红色') },
  { id: 'green', css: '#1f8a4a', name: N('Green', '초록', '緑', '绿色') },
  { id: 'gold', css: '#e2b13c', name: N('Gold', '금색', '金', '金色') },
  { id: 'blue', css: '#2f6fd6', name: N('Blue', '파랑', '青', '蓝色') },
  { id: 'stripe', css: 'repeating-linear-gradient(45deg,#fff 0 7px,#d7262e 7px 14px)', name: N('Candy stripes', '사탕 줄무늬', 'キャンディ柄', '糖果条纹') },
];
export const WRAP_RIBBONS = [
  { id: 'gold', css: '#f2c230', name: N('Gold ribbon', '금색 리본', '金のリボン', '金丝带') },
  { id: 'silver', css: '#c9d1dc', name: N('Silver ribbon', '은색 리본', '銀のリボン', '银丝带') },
  { id: 'red', css: '#c8102e', name: N('Red ribbon', '빨간 리본', '赤いリボン', '红丝带') },
  { id: 'white', css: '#ffffff', name: N('White ribbon', '하얀 리본', '白いリボン', '白丝带') },
];
// The orders of one shift: [box, paper, ribbon] indexes, no two the same in a row.
export function wrapOrders(rand = Math.random, n = WRAP_ORDERS) {
  const out = [];
  while (out.length < n) {
    const o = [Math.floor(rand() * WRAP_BOXES.length), Math.floor(rand() * WRAP_PAPERS.length), Math.floor(rand() * WRAP_RIBBONS.length)];
    const last = out[out.length - 1];
    if (!last || o.some((v, i) => v !== last[i])) out.push(o);
  }
  return out;
}
// 0..1: the share wrapped right.
export const wrapScore = (right, n = WRAP_ORDERS) => Math.max(0, Math.min(1, right / n));
