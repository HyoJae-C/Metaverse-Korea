// North Pole special (북극 특집, Yozi 2026-12-23): a Christmas trip. At
// Gimpo Airport's MODU AIR desk you buy a round-trip ticket (twice the
// subway fare, Yozi: "지하철 가격이랑 같게" → "3000원 조금 넘겠네"), walk
// through the gate and fly to the North Pole: an ice field under the
// aurora with fishing holes, a campfire, the Igloo Café (elves serve
// coffee and hot food), the elves' gift-wrapping job and Santa's house.
// Until the end of 31 December (KST).
//
// Ice fishing: five kinds, one of each rarity (Yozi). Only the cod is a
// fish you'd keep in a bucket; the seal, the walrus and the polar bear come
// up through the hole to see what you've got, and the Greenland shark is
// the rare one on the line. Everything goes in the Arctic Book only (Yozi
// "도감만 채울 수 있게", "집에 못 집어넣는다고 명시"): nothing to sell, nothing
// in the bag, nothing for a home tank, so a made-up catch gains nothing.
// The pure part (no three.js, no DOM), tested in tests/arctic.test.mjs.
import { FARE } from './subway.js';

const KST = 9 * 3600e3;
// The last moment: 31 December 2026, 24:00 KST.
export const ARCTIC_END = Date.UTC(2026, 11, 31, 24) - KST;
export const ARCTIC_UNTIL = '2027-01-01T00:00:00+09:00'; // (stores.json "until", the same moment)
export const arcticOpen = (now = Date.now()) => now < ARCTIC_END;
// Round trip: the fare both ways, paid once at the desk; the flight back is in it.
export const TICKET = FARE * 2;

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
// The book, one of each rarity. w: the share of bites (out of 100).
// fact: one true line each (sources in the comments).
export const ARCTIC_KINDS = [
  {
    id: 'arctic-cod', emoji: '🐟', rarity: 1, w: 70, ko: '북극대구',
    name: N('Arctic cod', '북극대구', 'ホッキョクダラ', '北极鳕'),
    how: N('You pulled up an Arctic cod!', '북극대구를 낚았어요!', 'ホッキョクダラを釣り上げた！', '钓到了一条北极鳕！'),
    // Antifreeze glycoproteins in its blood (Boreogadus saida; e.g. Osuga & Feeney 1978).
    fact: N('Its blood carries a natural antifreeze, so it can swim in water colder than 0 °C.', '피 속에 천연 부동액이 있어서 0 °C보다 차가운 바닷물에서도 헤엄쳐요.', '血の中に天然の不凍液があり、0 °Cより冷たい海でも泳げます。', '血液里有天然防冻成分，能在低于0 °C的海水里游泳。'),
  },
  {
    id: 'ringed-seal', emoji: '🦭', rarity: 2, w: 22, ko: '물범',
    name: N('Ringed seal', '고리무늬물범', 'ワモンアザラシ', '环斑海豹'),
    how: N('A seal popped its head up through your hole!', '물범이 구멍으로 고개를 쏙 내밀었어요!', 'アザラシが穴からひょっこり顔を出した！', '一只海豹从冰洞里探出了头！'),
    // Ringed seals keep breathing holes open with the claws of their front flippers (NOAA Fisheries).
    fact: N('It keeps its own breathing holes open all winter by scratching the ice with its claws.', '겨울 내내 앞발톱으로 얼음을 긁어서 숨 쉴 구멍을 직접 지켜요.', '冬の間ずっと、前足の爪で氷をかいて息つぎの穴を守ります。', '整个冬天它都用前爪刮冰，自己守住呼吸孔。'),
  },
  {
    id: 'walrus', emoji: '🦣', rarity: 3, w: 6, ko: '바다코끼리',
    name: N('Walrus', '바다코끼리', 'セイウチ', '海象'),
    how: N('A walrus heaved itself up onto the ice!', '바다코끼리가 얼음 위로 쿵 올라왔어요!', 'セイウチが氷の上にどすんと上がってきた！', '一头海象“咚”地爬上了冰面！'),
    // Odobenus = "tooth-walker": tusks hook onto ice to haul out (NOAA Fisheries; Smithsonian).
    fact: N('It hooks its long tusks into the ice to pull itself out of the water.', '긴 엄니를 얼음에 걸고 몸을 끌어 올려요. 학명도 "이빨로 걷는 자"라는 뜻이에요.', '長い牙を氷に引っかけて体を引き上げます。', '它把长长的獠牙扎进冰里，把自己拖出水面。'),
  },
  {
    id: 'polar-bear', emoji: '🐻‍❄️', rarity: 4, w: 1.7, ko: '북극곰',
    name: N('Polar bear', '북극곰', 'ホッキョクグマ', '北极熊'),
    how: N('A polar bear swam up to the hole to see what you caught!', '북극곰이 뭘 낚았나 보러 구멍까지 헤엄쳐 왔어요!', 'ホッキョクグマが何を釣ったか見に泳いできた！', '一只北极熊游到冰洞边，来看你钓到了什么！'),
    // Black skin under clear, hollow guard hairs (Polar Bears International).
    fact: N('Its fur is not really white: each hair is clear and hollow, and the skin under it is black.', '털은 사실 하얗지 않아요. 털 한 올 한 올이 투명하고 속이 비었고, 그 아래 피부는 까매요.', '毛は本当は白くありません。一本一本が透明で中が空洞、その下の皮膚は黒いのです。', '它的毛其实不是白色的：每根毛都透明中空，下面的皮肤是黑色的。'),
  },
  {
    id: 'greenland-shark', emoji: '🦈', rarity: 5, w: 0.5, ko: '그린란드상어',
    name: N('Greenland shark', '그린란드상어', 'ニシオンデンザメ', '格陵兰睡鲨'),
    how: N('You hooked a Greenland shark! A slow giant from the deep.', '그린란드상어가 걸렸어요! 깊은 바다의 느린 거인이에요.', 'ニシオンデンザメがかかった！深海のゆっくりした巨人だ。', '钓到了格陵兰睡鲨！来自深海的慢吞吞的巨人。'),
    // Eye-lens radiocarbon dating: at least 272 years, best estimate 392 ± 120 (Nielsen et al., Science 353:702, 2016).
    fact: N('The longest-living animal with a backbone we know of: at least 272 years, maybe close to 400.', '등뼈가 있는 동물 중 가장 오래 산다고 알려졌어요. 적어도 272년, 400년 가까이 살기도 해요.', '背骨のある動物で最も長生きとされ、少なくとも272年、400年近く生きることも。', '已知寿命最长的脊椎动物：至少272年，可能接近400年。'),
  },
];
export const arcticKind = (id) => ARCTIC_KINDS.find((k) => k.id === id) || null;
const TOTAL_W = ARCTIC_KINDS.reduce((a, k) => a + k.w, 0);
// A bite's share (0..1).
export const chanceOf = (k) => k.w / TOTAL_W;
export function rollArctic(rand = Math.random) {
  let r = rand() * TOTAL_W;
  for (const k of ARCTIC_KINDS) { r -= k.w; if (r < 0) return k; }
  return ARCTIC_KINDS[0];
}
// Taps to pull it out once it bites (5 seconds for them), by its stars.
export const REEL_SECONDS = 5;
export const tapsFor = (k) => [0, 4, 7, 10, 13, 16][k.rarity];
export const biteWait = (rand = Math.random) => 2.5 + rand() * 5;
export const BITE_WINDOW = 1.4; // seconds to answer the bite

// The book: { id: { n, first (ms) } }, on this device and in the cloud save
// with every mk. key. Nothing else holds Arctic catches.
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

// The fish to sell (Yozi 2026-12-23: "물고기 파는 곳도 있고", "북극 물건은
// 북극에서만 팔 수 있어"): they bite at the holes along with the book's
// five, go in the Arctic bucket (not the bag) and sell only at the Arctic
// fish stall, at 1.25 times a Seoul fish of the same stars ("1.25배 더").
// What is left in the bucket is bought by the stall when you fly back, so
// none is stranded. w: the share of bites, out of the same 100 as the book.
export const ARCTIC_BONUS = 1.25;
export const SELL_FISH = [
  { id: 'capelin', emoji: '🐟', rarity: 1, w: 120, base: 100, name: N('Capelin', '열빙어', 'カラフトシシャモ', '毛鳞鱼') },
  { id: 'arctic-char', emoji: '🐟', rarity: 1, w: 80, base: 200, name: N('Arctic char', '북극곤들매기', 'ホッキョクイワナ', '北极红点鲑') },
  { id: 'greenland-halibut', emoji: '🐟', rarity: 2, w: 30, base: 500, name: N('Greenland halibut', '그린란드넙치', 'カラスガレイ', '格陵兰庸鲽') },
];
export const sellFish = (id) => SELL_FISH.find((f) => f.id === id) || null;
export const sellPrice = (f) => Math.round(f.base * ARCTIC_BONUS);
// One bite: a book kind or a fish to sell. bait: rarer book kinds (★3 and
// up) bite twice as often while it lasts.
export const BAIT_BOOST = 2;
export function rollBite(rand = Math.random, bait = false) {
  const all = [...ARCTIC_KINDS, ...SELL_FISH];
  const wOf = (k) => k.w * (bait && k.fact && k.rarity >= 3 ? BAIT_BOOST : 1);
  let r = rand() * all.reduce((a, k) => a + wOf(k), 0);
  for (const k of all) { r -= wOf(k); if (r < 0) return k; }
  return all[0];
}
export const isBookKind = (k) => !!k?.fact;
// The Arctic bucket: [fish id, …], on this device. Sold only at the stall.
export const BUCKET_MAX = 30;
const BUCKET_KEY = 'mk.arcticbucket';
export class ArcticBucket {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    let raw = [];
    try { raw = JSON.parse(storage?.getItem(BUCKET_KEY) || '[]'); } catch { /* broken */ }
    this.items = (Array.isArray(raw) ? raw : []).filter((id) => sellFish(id)).slice(0, BUCKET_MAX);
  }
  get full() { return this.items.length >= BUCKET_MAX; }
  get value() { return this.items.reduce((a, id) => a + sellPrice(sellFish(id)), 0); }
  add(id) { if (!sellFish(id) || this.full) return false; this.items.push(id); this._save(); return true; }
  // Empties it: { n, won }.
  takeAll() { const n = this.items.length, won = this.value; this.items = []; this._save(); return { n, won }; }
  _save() { try { this.storage?.setItem(BUCKET_KEY, JSON.stringify(this.items)); } catch { /* storage blocked */ } }
}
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
