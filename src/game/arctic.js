// The North Pole special (북극 특집, Yozi 2026-12-23), until 31 December.
// The rules and the book are core/arctic.js; the rooms core/arctic-site.js.
//   Gimpo Airport, MODU AIR's desk: buy a round-trip ticket from the clerk
//     (twice the subway fare), get the boarding pass, walk to gate N1 and
//     board. A short flight (over the clouds, into the aurora; tap to skip)
//     covers the North Pole being built.
//   The North Pole: fish through the holes in the lake (the book's five
//     kinds, and fish to sell that go in the Arctic bucket); the elf
//     grandpa's stall buys those fish (only here, 1.25x) and sells bait;
//     the Igloo Café (an elf serves coffee and hot food); Santa's house
//     (an elf minds it and Santa's note waits on the table while he is out
//     in Seoul until the 27th; from the 28th he is home, in his armchair).
//   Back: by the plane's stairs. The flight back is in the ticket, and the
//     stall buys whatever is left in your bucket as you go.
// Downloaded at the MODU AIR desk or the first time the Arctic Book is opened.
import { L, fmt } from '../ui/pocha-ui.js';
import { getLanguage } from '../core/i18n.js';
import { localName } from '../core/i18n.js';
import { say } from '../core/npcs.js';
import {
  TICKET, ARCTIC_KINDS, SELL_FISH, ArcticBook, ArcticBucket, rollBite, isBookKind, sellPrice, tapsFor, biteWait,
  BITE_WINDOW, REEL_SECONDS, ARCTIC_BAIT, SANTA_END, arcticOpen,
  WRAP_ORDERS, WRAP_SECONDS, WRAP_BOXES, WRAP_PAPERS, WRAP_RIBBONS, wrapOrders, wrapScore,
} from '../core/arctic.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const ARCTIC_TEXT = {
  buy: N('Buy a round-trip ticket to the North Pole', '북극 왕복 항공권 사기', '北極往復航空券を買う', '购买北极往返机票'),
  ticketNote: N('MODU AIR North Pole round trip', '모두에어 북극 왕복 항공권', 'MODU AIR 北極往復', 'MODU AIR 北极往返'),
  have: N('🎫 You have your boarding pass. Gate N1 is on the right.', '🎫 탑승권이 있어요. 오른쪽 N1 탑승구로 가세요.', '🎫 搭乗券を持っています。右のN1ゲートへ。', '🎫 你有登机牌了。请去右边的N1登机口。'),
  pass: N('🎫 Boarding pass: MA 1225, Gimpo → North Pole, gate N1. The flight back is included.', '🎫 탑승권: MA 1225 김포 → 북극, N1 탑승구. 돌아오는 편도 포함이에요.', '🎫 搭乗券：MA 1225 金浦 → 北極、N1ゲート。帰りの便も込み。', '🎫 登机牌：MA 1225 金浦 → 北极，N1登机口。含返程。'),
  noTicket: N('🎫 Buy your ticket at the counter first.', '🎫 먼저 카운터에서 항공권을 사세요.', '🎫 まずカウンターで航空券を。', '🎫 请先在柜台买票。'),
  board: N('Board: North Pole', '탑승하기: 북극행', '搭乗：北極行き', '登机：飞往北极'),
  closed: N('The North Pole special has ended. See you next Christmas!', '북극 특별편은 끝났어요. 내년 크리스마스에 만나요!', '北極特別便は終了しました。また来年のクリスマスに！', '北极特别航班已结束。明年圣诞节见！'),
  flyOut: N('MODU AIR MA 1225 · to the North Pole', '모두에어 MA 1225 · 북극행', 'MODU AIR MA 1225・北極行き', 'MODU AIR MA 1225・飞往北极'),
  flyBack: N('MODU AIR MA 1226 · back to Gimpo', '모두에어 MA 1226 · 김포행', 'MODU AIR MA 1226・金浦行き', 'MODU AIR MA 1226・飞回金浦'),
  skip: N('Tap to skip', '눌러서 넘기기', 'タップでスキップ', '点击跳过'),
  welcome: N('❄️ Welcome to the North Pole! Fish through the holes in the lake, warm up in the Igloo Café, and visit Santa\'s house. Open until 31 December.', '❄️ 북극에 온 걸 환영해요! 호수 구멍에서 낚시하고, 이글루 카페에서 몸을 녹이고, 산타의 집에도 가 보세요. 12월 31일까지 열려요.', '❄️ 北極へようこそ！湖の穴で釣り、イグルーカフェで温まって、サンタの家へも。12月31日まで。', '❄️ 欢迎来到北极！在湖上的冰洞钓鱼，到冰屋咖啡馆暖暖身子，再去圣诞老人的家看看。开放至12月31日。'),
  back: N('Fly back to Gimpo', '김포로 돌아가기', '金浦へ帰る', '飞回金浦'),
  backSold: N('🐟 The elf grandpa bought the {n} fish left in your bucket: 🪙 +{won}', '🐟 엘프 할아버지가 양동이에 남은 물고기 {n}마리를 사 갔어요: 🪙 +{won}', '🐟 エルフのおじいさんがバケツの魚{n}匹を買い取りました：🪙 +{won}', '🐟 精灵爷爷收走了桶里剩下的{n}条鱼：🪙 +{won}'),
  fish: N('Ice fishing', '얼음낚시', '氷上釣り', '冰钓'),
  wait: N('🎣 Line in the water… wait for the bite. (Walk away to stop.)', '🎣 낚싯줄을 내렸어요… 입질을 기다려요. (걸어가면 그만)', '🎣 糸を垂らした…アタリを待とう。（歩くとやめる）', '🎣 鱼线放下去了……等鱼咬钩。（走开就停止）'),
  bite: N('❗ Bite! Pull!', '❗ 입질! 당겨요!', '❗ アタリ！引いて！', '❗ 咬钩了！拉！'),
  reel: N('Tap fast! {n} more', '빨리 눌러요! {n}번 더', '連打！あと{n}回', '快点！还要{n}下'),
  missBite: N('Too slow… it let go.', '너무 늦었어요… 놓쳤어요.', '遅かった…逃げられた。', '太慢了……跑掉了。'),
  slipped: N('It slipped back under the ice.', '얼음 밑으로 도로 들어가 버렸어요.', '氷の下に戻ってしまった。', '它又滑回冰下去了。'),
  bookOnly: N('🧊 Arctic Book only: it can\'t be sold, kept in your bag or put in a home tank.', '🧊 북극 도감에만 남아요. 팔 수 없고, 가방에도 집 어항에도 넣을 수 없어요.', '🧊 北極図鑑にだけ残ります。売れず、バッグにも家の水槽にも入れられません。', '🧊 只记入北极图鉴：不能出售，不能放进包里，也不能放进家里的鱼缸。'),
  bucketed: N('🪣 Into your Arctic bucket ({n}/{max}). Sells only at the elf grandpa\'s stall here: 🪙 {won}', '🪣 북극 양동이에 담았어요 ({n}/{max}). 여기 엘프 할아버지 가게에서만 팔려요: 🪙 {won}', '🪣 北極バケツへ（{n}/{max}）。ここのエルフのおじいさんの店でだけ売れます：🪙 {won}', '🪣 放进北极桶（{n}/{max}）。只能在这里精灵爷爷的摊位出售：🪙 {won}'),
  bucketFull: N('🪣 Your bucket is full. Sell at the elf grandpa\'s stall.', '🪣 양동이가 꽉 찼어요. 엘프 할아버지 가게에서 파세요.', '🪣 バケツがいっぱい。エルフのおじいさんの店で売ろう。', '🪣 桶满了。去精灵爷爷的摊位卖吧。'),
  fresh: N('NEW!', '새로 등록!', '新登録！', '新收录！'),
  again: N('Fish again', '다시 낚시', 'もう一度', '再钓一次'),
  book: N('Arctic Book', '북극 도감', '北極図鑑', '北极图鉴'),
  bookNote: N('Five kinds, one of each rarity, only at the North Pole until 31 December. They stay in this book: nothing to sell, nothing for your bag or a home tank.', '북극에서 12월 31일까지만 만나는 다섯 종, 등급마다 하나씩. 이 도감에만 남고, 팔거나 가방·집 어항에 넣을 수 없어요.', '北極で12月31日までだけ会える5種、各レア度に1種。この図鑑にだけ残り、売ることもバッグや水槽に入れることもできません。', '只在北极、到12月31日为止能遇到的五种，每个稀有度各一种。只留在这本图鉴里，不能出售，也不能放进包或鱼缸。'),
  caught: N('×{n} · first {d}', '×{n} · 처음 {d}', '×{n}・初 {d}', '×{n}・首次 {d}'),
  unknown: N('Not met yet', '아직 못 만났어요', 'まだ出会っていない', '还没遇到'),
  close: N('Close', '닫기', '閉じる', '关闭'),
  stall: N("Elf grandpa's fish shop", '엘프 할아버지 생선 가게', 'エルフのおじいさんの魚屋', '精灵爷爷的鱼摊'),
  grandpa: N('Elf grandpa', '엘프 낚시 할아버지', 'エルフの釣りじいさん', '精灵钓鱼爷爷'),
  elf: N('Elf', '엘프', 'エルフ', '精灵'),
  santa: N('Santa', '산타', 'サンタ', '圣诞老人'),
  sellAll: N('Sell my bucket ({n}) · 🪙 {won}', '양동이 팔기 ({n}마리) · 🪙 {won}', 'バケツを売る（{n}匹）・🪙 {won}', '卖掉桶里的鱼（{n}条）・🪙 {won}'),
  sellNone: N('Your Arctic bucket is empty.', '북극 양동이가 비었어요.', '北極バケツは空です。', '北极桶是空的。'),
  sold: N('🐟 Sold {n} fish: 🪙 +{won}', '🐟 {n}마리 팔았어요: 🪙 +{won}', '🐟 {n}匹売った：🪙 +{won}', '🐟 卖了{n}条：🪙 +{won}'),
  ledgerFish: N('Arctic fish sold', '북극 물고기 판매', '北極の魚の売却', '出售北极鱼'),
  price: N('{name} 🪙 {won} (1.25× a Seoul fish)', '{name} 🪙 {won} (서울 물고기의 1.25배)', '{name} 🪙 {won}（ソウルの魚の1.25倍）', '{name} 🪙 {won}（首尔鱼的1.25倍）'),
  onlyHere: N('Arctic fish sell only here, not in Seoul. Whatever is left in your bucket I buy when you fly home.', '북극 물고기는 서울에선 못 팔고 여기서만 팔려요. 남은 건 집에 갈 때 내가 사 줄게요.', '北極の魚はソウルでは売れず、ここだけ。残りは帰る時に買い取るよ。', '北极鱼在首尔卖不了，只能在这儿卖。剩下的你回去时我收。'),
  bait: N('Elf bait (5 bites) · 🪙 {n}', '엘프 미끼 (5번) · 🪙 {n}', 'エルフのエサ（5回）・🪙 {n}', '精灵鱼饵（5次）・🪙 {n}'),
  baitHow: N('The rarer ones (★3 and up) bite twice as often while it lasts. {n} packs a day.', '쓰는 동안 ★3 이상이 두 배로 잘 물어요. 하루 {n}팩.', '使っている間、★3以上が2倍かかりやすい。1日{n}パック。', '使用期间★3以上的上钩率翻倍。每天{n}包。'),
  baitNote: N('Elf bait', '엘프 미끼', 'エルフのエサ', '精灵鱼饵'),
  baitOn: N('🪱 Elf bait on: {n} bites left', '🪱 엘프 미끼: {n}번 남음', '🪱 エルフのエサ：残り{n}回', '🪱 精灵鱼饵：剩{n}次'),
  baitDone: N('No more bait packs today. Come back tomorrow!', '오늘 미끼는 다 샀어요. 내일 또 와요!', '今日のエサは売り切れ。また明日！', '今天的鱼饵卖完了，明天再来！'),
  cafe: N('Into the Igloo Café', '이글루 카페 들어가기', 'イグルーカフェに入る', '进入冰屋咖啡馆'),
  readNote: N("Read the note on Santa's table", '산타 탁자 위 쪽지 읽기', 'サンタの机のメモを読む', '读圣诞老人桌上的字条'),
  note: N('"Gone to Seoul to find good children, back on the 28th! Help yourself to cookies. — S." (Santa is out walking Seoul\'s Christmas streets until the 27th.)', '"착한 아이들 찾으러 서울 갔어요. 28일에 돌아와요! 쿠키는 마음껏 드세요. — 산타" (산타는 27일까지 서울 크리스마스 거리를 걷고 있어요.)', '「いい子を探しにソウルへ。28日に帰るよ！クッキーはご自由に。— サンタ」（サンタは27日までソウルのクリスマス通りを歩いています。）', '“去首尔找好孩子啦，28号回来！饼干请随便吃。——圣诞老人”（圣诞老人到27号前都在首尔的圣诞街上散步。）'),
  wrap: N('Gift wrapping (part-time, 1.25×)', '선물 포장 알바 (1.25배)', 'ギフト包装バイト（1.25倍）', '礼物包装打工（1.25倍）'),
  wrapTitle: N("The elves' gift wrapping", '엘프의 선물 포장', 'エルフのギフト包装', '精灵的礼物包装'),
  wrapHow: N('An elf shows each order: the box, the paper and the ribbon. Pick the three that match, then Wrap! {n} orders, {s} seconds. Pay is 1.25× a Seoul shift.', '엘프가 주문서를 보여 줘요: 상자, 포장지, 리본. 맞는 셋을 골라 "포장!"을 눌러요. 주문 {n}개, {s}초. 알바비는 서울의 1.25배.', 'エルフが注文を見せます：箱・紙・リボン。合う3つを選んで「包む！」。{n}件、{s}秒。バイト代はソウルの1.25倍。', '精灵会出示每张订单：盒子、包装纸和丝带。选对三样再点“包装！”。共{n}单，{s}秒。工资是首尔的1.25倍。'),
  order: N('Order {i}/{n}', '주문 {i}/{n}', '注文 {i}/{n}', '订单 {i}/{n}'),
  wrapIt: N('Wrap!', '포장!', '包む！', '包装！'),
  wrapRight: N('🎁 Perfect!', '🎁 완벽해요!', '🎁 完璧！', '🎁 完美！'),
  wrapWrong: N('😅 Not what was ordered…', '😅 주문이랑 달라요…', '😅 注文と違う…', '😅 和订单不一样……'),
  wrapStart: N('Start the shift', '알바 시작', 'シフト開始', '开始打工'),
  wrapDone: N('{ok} of {n} wrapped right. Pay 🪙 +{won}', '{n}개 중 {ok}개 완벽. 알바비 🪙 +{won}', '{n}件中{ok}件完璧。バイト代 🪙 +{won}', '{n}单中{ok}单完美。工资 🪙 +{won}'),
  wrapNoPay: N('{ok} of {n} wrapped right. (No pay: {why})', '{n}개 중 {ok}개 완벽. (알바비 없음: {why})', '{n}件中{ok}件完璧。（バイト代なし：{why}）', '{n}单中{ok}单完美。（无工资：{why}）'),
  wrapSoon: N('The elves are still setting up the wrapping table. Come back a little later!', '엘프들이 아직 포장대를 준비 중이에요. 조금 뒤에 다시 와요!', 'エルフたちはまだ包装台を準備中。少し後でまた来てね！', '精灵们还在布置包装台，过一会儿再来吧！'),
  wrapBusy: N('That is a lot of shifts this hour. Have a rest first!', '이번 시간엔 알바를 많이 했어요. 조금 쉬고 와요!', 'この1時間でたくさん働いたね。少し休もう！', '这一小时打了很多工，先休息一下吧！'),
  ledgerWrap: N('Part-time pay · North Pole gift wrapping', '알바비 · 북극 선물 포장', 'バイト代・北極のギフト包装', '打工工资·北极礼物包装'),
  talk: N('Talk to {name}', '{name}에게 말 걸기', '{name}に話しかける', '和{name}说话'),
};
const ELF_LINES = [
  N("Santa's out in Seoul. I'm minding the house till he's back!", '산타 할아버지는 서울에 가셨어요. 돌아오실 때까지 제가 집을 지켜요!', 'サンタは今ソウル。帰るまで家を守ってます！', '圣诞老人去首尔了，他回来前我看家！'),
  N('Shh, the presents under the tree are counted. All 1,225 of them.', '쉿, 트리 밑 선물은 다 세어 놨어요. 1,225개예요.', 'しーっ、ツリーの下のプレゼントは数えてあるよ。1,225個。', '嘘，树下的礼物都数过了，一共1225个。'),
  N('Have you tried the hot chocolate in the igloo? I made the marshmallows.', '이글루 핫초코 마셔 봤어요? 마시멜로는 제가 만들었어요.', 'イグルーのホットチョコ飲んだ？マシュマロは私が作ったの。', '喝过冰屋的热可可吗？棉花糖是我做的。'),
];
const SANTA_LINES = [
  N('Ho ho ho! Back from Seoul. What a lot of good children there are!', '호호호! 서울에서 돌아왔어요. 착한 아이들이 정말 많더군요!', 'ホッホッホ！ソウルから帰ったよ。いい子がたくさんいたね！', '吼吼吼！从首尔回来啦，那儿的好孩子真多！'),
  N('Warm your hands by the fire. The sleigh needs a rest after Christmas Eve.', '불가에서 손 녹이고 가요. 썰매도 이브 뒤라 좀 쉬어야 해요.', '暖炉で手を温めて。そりもイブの後で一休み。', '在炉边暖暖手吧。平安夜过后雪橇也要歇一歇。'),
  N('Caught a Greenland shark yet? I\'ve only seen two in 400 years.', '그린란드상어 낚아 봤어요? 나도 400년 동안 두 번밖에 못 봤어요.', 'ニシオンデンザメ釣れた？わしも400年で2回しか見とらん。', '钓到格陵兰睡鲨了吗？我400年里也只见过两次。'),
];
const WRAP_LINES = [
  N('Wrapping help wanted! The sleigh leaves on the 24th.', '포장 도와줄 사람! 썰매는 24일에 떠나요.', '包装の手伝い募集！そりは24日に出発。', '招人帮忙包装！雪橇24号出发。'),
  N('Square box, candy stripes, gold ribbon… or was it silver?', '네모 상자, 사탕 줄무늬, 금색 리본… 은색이었나?', '四角い箱、キャンディ柄、金のリボン…銀だっけ？', '方盒、糖果条纹、金丝带……还是银的？'),
];
const GRANDPA_LINES = [
  N('Sit by a hole, be patient. The ice tells you when.', '구멍 옆에서 기다리는 거야. 때는 얼음이 알려 줘.', '穴のそばで辛抱だ。時は氷が教えてくれる。', '守在冰洞边，耐心点。时机冰会告诉你。'),
  N('A polar bear once ate my whole bucket. Keep yours close.', '북극곰이 내 양동이를 통째로 먹은 적이 있지. 잘 챙겨.', 'ホッキョクグマにバケツごと食われたことがある。気をつけな。', '北极熊有一次把我整桶鱼都吃了。看好你的。'),
];
// The elves' look: a green elf hat with pointed ears, green and red clothes.
export const ELF_LOOK = { model: 'basic', shirt: 'leaf', pants: 'cocoa', head: 'elf-hat', hatPatch: null, face: null, ear: null, neck: null, back: null, skirt: null, tee: null, skin: 'fair', shoes: 'black', hair: 'caramel' };
const GRANDPA_LOOK = { ...ELF_LOOK, shirt: 'cream', face: 'santa-beard', hair: 'ash', dye: 'silver' };
const SANTA_LOOK = { model: 'santa-suit', skirt: null, head: 'santa-hat', hatPatch: null, face: 'santa-beard', hand: 'santa-gloves', dye: 'silver', skin: 'fair', shoes: 'black', back: null, tee: null };

const COLORS = { sign: '#2f8fe0', awning: '#dfeefa', accent: '#f4f8fc' };
// The North Pole itself, a room behind MODU AIR's gate (its "parkFront").
export const ARCTIC_STORE = {
  id: 'arctic-north-pole', category: 'play', workshop: 'arctic', size: 'arctic', colors: COLORS, products: [],
  name: N('North Pole', '북극', '北極', '北极'),
  back: ARCTIC_TEXT.back,
};
const C = (id, model, color, price, en, ko, ja, zh, desc) => ({ id, model, color, price, name: N(en, ko, ja, zh), desc });
export const IGLOO_STORE = {
  id: 'arctic-igloo-cafe', category: 'cafe', size: 'medium', igloo: true, arcticDoor: 'igloo', social: true,
  colors: { sign: '#7a4a2e', awning: '#a9d4ee', accent: '#f4f8fc' },
  clerkLook: ELF_LOOK,
  name: N('Igloo Café', '이글루 카페', 'イグルーカフェ', '冰屋咖啡馆'),
  back: N('Back out onto the ice', '얼음 위로 나가기', '氷の上へ出る', '回到冰面上'),
  products: [
    C('igloo-cocoa', 'cup', '#7a4a2e', 4500, 'Hot chocolate with marshmallows', '마시멜로 핫초코', 'マシュマロのホットチョコ', '棉花糖热可可', N('Thick and sweet, the elves\' own marshmallows on top.', '진하고 달콤해요. 위에 엘프가 만든 마시멜로.', '濃くて甘い。エルフ手作りのマシュマロのせ。', '浓郁香甜，上面是精灵自制的棉花糖。')),
    C('igloo-americano', 'cup', '#3a2418', 4000, 'Americano', '아메리카노', 'アメリカーノ', '美式咖啡', N('Hot and strong, for a long night on the ice.', '뜨겁고 진해요. 얼음 위 긴 밤에 딱.', '熱くて濃い。氷の上の長い夜に。', '又烫又浓，适合冰上的长夜。')),
    C('igloo-gingerlatte', 'cup', '#c98b4f', 5500, 'Gingerbread latte', '진저브레드 라떼', 'ジンジャーブレッドラテ', '姜饼拿铁', N('Milk coffee with ginger and cinnamon.', '생강과 시나몬 향 우유 커피.', 'ショウガとシナモンのミルクコーヒー。', '带姜和肉桂香的牛奶咖啡。')),
    C('igloo-chowder', 'bowl', '#f1e3c4', 9000, 'Fish chowder', '생선 크림 수프', 'フィッシュチャウダー', '鱼肉浓汤', N('A creamy soup of fish and potatoes, served steaming.', '생선과 감자를 넣은 크림 수프, 김이 모락모락.', '魚とジャガイモのクリームスープ、湯気たっぷり。', '鱼和土豆的奶油浓汤，热气腾腾。')),
    C('igloo-stew', 'bowl', '#9a4a2a', 11000, 'Hot beef stew', '뜨끈한 소고기 스튜', '熱々ビーフシチュー', '热炖牛肉', N('Slow-cooked beef and vegetables, with bread.', '오래 끓인 소고기와 채소, 빵과 함께.', 'じっくり煮込んだ牛肉と野菜、パン付き。', '慢炖牛肉和蔬菜，配面包。')),
    C('igloo-pancakes', 'plate', '#e2b13c', 7000, 'Cloudberry pancakes', '클라우드베리 팬케이크', 'クラウドベリーのパンケーキ', '云莓松饼', N('Little pancakes with golden Arctic cloudberry jam.', '북극의 노란 클라우드베리 잼을 올린 작은 팬케이크.', '北極の黄金色クラウドベリージャムのパンケーキ。', '小松饼配北极金黄色云莓果酱。')),
  ],
};

const STYLE = `
.arc-fly { position: fixed; inset: 0; z-index: 4000; cursor: pointer; background: #0a1330; }
.arc-fly canvas { width: 100%; height: 100%; display: block; }
.arc-fly .arc-cap { position: absolute; left: 0; right: 0; top: max(24px, env(safe-area-inset-top)); text-align: center; color: #fff; font-weight: 900; font-size: clamp(18px, 4.4vmin, 30px); text-shadow: 0 2px 6px rgba(0,0,0,.6); }
.arc-fly .arc-skip { position: absolute; right: 16px; bottom: max(16px, env(safe-area-inset-bottom)); color: #fff; opacity: .75; font-weight: 800; font-size: 14px; }
.arc-fly.out { opacity: 0; transition: opacity .45s; }
.arc-hud { position: fixed; left: 50%; bottom: calc(150px + env(safe-area-inset-bottom)); transform: translateX(-50%); z-index: 6; width: min(92vw, 380px); padding: 10px 14px; border-radius: 16px; border: 3px solid #12304f; background: #eef6fc; color: #12304f; font-weight: 800; text-align: center; box-shadow: 0 5px 0 rgba(0,0,0,.3); }
.arc-hud .bar { height: 14px; margin-top: 8px; border: 2px solid #12304f; border-radius: 999px; background: #fff; overflow: hidden; }
.arc-hud .bar i { display: block; height: 100%; background: #2f74c0; transition: width .1s; }
.arc-hud button { margin-top: 8px; font: inherit; font-size: 20px; font-weight: 900; padding: 10px 26px; border: 3px solid #12304f; border-radius: 999px; background: #ffd84a; color: #12304f; cursor: pointer; box-shadow: 0 4px 0 #12304f; touch-action: manipulation; }
.arc-hud.bite { background: #fff3c4; animation: arc-shake .25s infinite; }
@keyframes arc-shake { 50% { transform: translateX(-50%) rotate(-2deg); } }
.arc-panel { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3500; width: min(94vw, 520px); max-height: min(86vh, 720px); overflow-y: auto; padding: 16px; border-radius: 18px; border: 3px solid #12304f; background: linear-gradient(#d9ecfa, #eef6fc); color: #12304f; box-shadow: 0 8px 0 rgba(0,0,0,.3); }
.arc-panel h3 { margin: 0 0 6px; font-size: 20px; }
.arc-panel p { margin: 6px 0; line-height: 1.45; }
.arc-panel .x { position: absolute; right: 10px; top: 8px; border: 0; background: none; font-size: 22px; font-weight: 900; cursor: pointer; color: #12304f; }
.arc-panel .row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.arc-panel .row button { flex: 1 1 auto; font: inherit; font-weight: 900; padding: 10px 14px; border: 3px solid #12304f; border-radius: 999px; background: #ffd84a; color: #12304f; cursor: pointer; box-shadow: 0 3px 0 #12304f; }
.arc-panel .row button.ghost { background: #fff; }
.arc-big { font-size: 64px; text-align: center; line-height: 1.1; }
.arc-stars { color: #e2a400; font-size: 20px; text-align: center; letter-spacing: .1em; }
.arc-new { display: inline-block; margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #c8102e; color: #fff; font-size: 13px; }
.arc-only { font-size: 13px; padding: 8px 10px; border-radius: 12px; background: #fff; border: 2px dashed #2f6fb6; }
.arc-grid { display: grid; gap: 8px; }
.arc-card { display: grid; grid-template-columns: 52px 1fr; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 14px; background: #fff; border: 2px solid #b9d6ee; }
.arc-card .e { font-size: 38px; text-align: center; }
.arc-card.no .e { filter: grayscale(1) brightness(.2); opacity: .5; }
.arc-card b { display: block; }
.arc-order { text-align: center; margin: 10px 0; }
.arc-order small { display: block; margin-top: 6px; font-weight: 800; }
.arc-gift { position: relative; display: inline-grid; place-items: center; width: 96px; height: 96px; border-radius: 16px; border: 3px solid #12304f; font-size: 44px; overflow: hidden; }
.arc-gift i { position: absolute; left: 0; right: 0; top: 42%; height: 14%; border-top: 2px solid rgba(0,0,0,.25); border-bottom: 2px solid rgba(0,0,0,.25); }
.arc-pick { display: flex; gap: 8px; justify-content: center; margin: 8px 0; }
.arc-pick button { width: 52px; height: 44px; border-radius: 12px; border: 3px solid #9cb6cc; background: #fff; font-size: 26px; cursor: pointer; }
.arc-pick button.on { border-color: #12304f; box-shadow: 0 0 0 3px #ffd84a; }
.arc-panel .bar { height: 10px; border: 2px solid #12304f; border-radius: 999px; background: #fff; overflow: hidden; }
.arc-panel .bar i { display: block; height: 100%; width: 100%; background: #1f8a4a; }
.arc-card small { display: block; opacity: .8; line-height: 1.35; }
`;

// A little card for a fish or an animal: emoji, name, stars.
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const dayOf = (ms) => { const d = new Date(ms + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };
const kstDay = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

// game: { interior (getter), shop, wallet, sfx, $, makeNpc(name, look), labels,
// placeLabels, enterInner(store), backToPark(), refresh(), career (game/career.js) }.
export function createArctic(game) {
  const book = new ArcticBook();
  const bucket = new ArcticBucket();
  const S = { fishing: null, npcs: null, panel: null, hud: null, flying: false, scene: null, welcomed: false };
  const TICKET_KEY = 'mk.arcticticket';
  const hasTicket = () => { try { return localStorage.getItem(TICKET_KEY) === '1'; } catch { return false; } };
  const setTicket = (v) => { try { if (v) localStorage.setItem(TICKET_KEY, '1'); else localStorage.removeItem(TICKET_KEY); } catch { /* storage blocked */ } };
  const BAIT_KEY = 'mk.arcticbait';
  const baitState = () => { let s = null; try { s = JSON.parse(localStorage.getItem(BAIT_KEY) || 'null'); } catch { /* broken */ } return { day: s?.day || '', packs: s?.packs | 0, left: s?.left | 0 }; };
  const saveBait = (s) => { try { localStorage.setItem(BAIT_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } };
  const toast = (m, ms = 5000) => game.shop.toast(m, ms);
  const won = (n) => n.toLocaleString();
  if (!document.getElementById('arctic-style')) { const st = el('style'); st.id = 'arctic-style'; st.textContent = STYLE; document.head.append(st); }

  // ---- panels ----
  function closePanel() { S.panel?.remove(); S.panel = null; }
  function panel(title, ...kids) {
    closePanel();
    const p = el('div', 'arc-panel');
    const x = el('button', 'x', '✕'); x.onclick = closePanel; x.setAttribute('aria-label', L(ARCTIC_TEXT.close));
    p.append(x, el('h3', null, title), ...kids);
    document.body.append(p);
    S.panel = p;
    return p;
  }
  const row = (...btns) => { const r = el('div', 'row'); r.append(...btns); return r; };
  const btn = (text, run, ghost = false) => { const b = el('button', ghost ? 'ghost' : null, text); b.onclick = run; return b; };

  function showBook() {
    const grid = el('div', 'arc-grid');
    for (const k of ARCTIC_KINDS) {
      const has = book.has(k.id), c = el('div', 'arc-card' + (has ? '' : ' no'));
      const txt = el('div');
      txt.append(el('b', null, `${has ? localName(k.name, getLanguage()) : '???'}  ${stars(k.rarity)}`));
      txt.append(el('small', null, has ? fmt(L(ARCTIC_TEXT.caught), { n: book.count(k.id), d: dayOf(book.c[k.id].first) }) + ' · ' + L(k.fact) : L(ARCTIC_TEXT.unknown)));
      c.append(el('div', 'e', k.emoji), txt);
      grid.append(c);
    }
    panel(`🧊 ${L(ARCTIC_TEXT.book)}  ${book.found} / ${ARCTIC_KINDS.length}`, el('p', 'arc-only', L(ARCTIC_TEXT.bookNote)), grid);
  }

  // ---- the flight ----
  // A 2D cut: the plane climbs out over the clouds, the sky darkens, the
  // aurora comes up (or the other way back to Gimpo's dusk). mid() runs at
  // once (the room builds under the cover); done() after the last frame.
  function fly(back, mid, done) {
    if (S.flying) return;
    S.flying = true;
    const wrap = el('div', 'arc-fly');
    const cv = el('canvas');
    wrap.append(cv, el('div', 'arc-cap', L(back ? ARCTIC_TEXT.flyBack : ARCTIC_TEXT.flyOut)), el('div', 'arc-skip', L(ARCTIC_TEXT.skip)));
    document.body.append(wrap);
    const DUR = 4200, t0 = performance.now();
    const g = cv.getContext('2d');
    const clouds = Array.from({ length: 14 }, (_, i) => ({ x: Math.random(), y: 0.55 + Math.random() * 0.4, r: 0.06 + Math.random() * 0.08, s: 0.5 + (i % 3) * 0.25 }));
    const starsXY = Array.from({ length: 90 }, () => [Math.random(), Math.random() * 0.6]);
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); S.flying = false; done?.(); }, 450);
    };
    wrap.addEventListener('pointerdown', end);
    try { mid?.(); } catch (e) { console.warn('arctic', e); }
    const draw = (now) => {
      if (ended) return;
      const k = Math.min(1, (now - t0) / DUR), W = (cv.width = cv.clientWidth), H = (cv.height = cv.clientHeight);
      const night = back ? 1 - k : k; // 0: Gimpo dusk, 1: Arctic night
      const sky = g.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, `rgb(${Math.round(70 - 60 * night)},${Math.round(110 - 90 * night)},${Math.round(180 - 130 * night)})`);
      sky.addColorStop(1, `rgb(${Math.round(250 - 220 * night)},${Math.round(170 - 140 * night)},${Math.round(140 - 80 * night)})`);
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      g.fillStyle = `rgba(255,255,255,${night})`;
      for (const [x, y] of starsXY) g.fillRect(x * W, y * H, 2, 2);
      if (night > 0.35) { // the aurora
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let b = 0; b < 3; b++) {
          g.beginPath();
          for (let i = 0; i <= 40; i++) { const x = (i / 40) * W, y = H * (0.18 + b * 0.08) + Math.sin(i * 0.4 + now * 0.0015 + b) * H * 0.04; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.strokeStyle = `rgba(${b === 1 ? '150,90,255' : '80,255,170'},${(night - 0.35) * 0.7})`; g.lineWidth = H * 0.05; g.stroke();
        }
        g.restore();
      }
      for (const c of clouds) { // clouds sliding by below
        const x = ((c.x - k * c.s * 1.4) % 1 + 1) % 1 * W * 1.3 - W * 0.15;
        g.fillStyle = `rgba(${255 - night * 120},${255 - night * 110},${255 - night * 70},0.9)`;
        g.beginPath(); g.ellipse(x, c.y * H, c.r * W * 1.4, c.r * H, 0, 0, Math.PI * 2); g.fill();
      }
      // The plane: climbs in from the left, cruises, starts down at the end.
      const px = W * (0.08 + k * 0.84), py = H * (0.62 - Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * 0.22 + Math.max(0, k - 0.8) * 0.6), s = Math.min(W, H) * 0.12;
      g.save(); g.translate(px, py); g.rotate(k < 0.35 ? -0.18 : k > 0.82 ? 0.1 : 0);
      g.fillStyle = '#f7f8fa'; g.beginPath(); g.ellipse(0, 0, s, s * 0.16, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2f8fe0';
      g.beginPath(); g.moveTo(-s * 0.85, -s * 0.05); g.lineTo(-s * 1.05, -s * 0.5); g.lineTo(-s * 0.7, -s * 0.5); g.lineTo(-s * 0.45, -s * 0.05); g.fill(); // the fin
      g.beginPath(); g.moveTo(-s * 0.1, 0); g.lineTo(-s * 0.45, s * 0.42); g.lineTo(-s * 0.25, s * 0.42); g.lineTo(s * 0.25, 0); g.fill(); // the wing
      g.fillStyle = '#273038'; for (let i = 0; i < 9; i++) g.fillRect(-s * 0.55 + i * s * 0.13, -s * 0.06, s * 0.06, s * 0.05);
      g.fillStyle = '#1f3c5a'; g.font = `italic 900 ${Math.round(s * 0.13)}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('MODU AIR', s * 0.15, s * 0.11);
      g.restore();
      if (k >= 1) { end(); return; }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  // ---- the desk ----
  function buyTicket() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    if (hasTicket()) { toast(L(ARCTIC_TEXT.have)); return; }
    if (!game.wallet.spend(TICKET, { name: ARCTIC_TEXT.ticketNote })) return; // (asks first: game/spend-ask.js)
    setTicket(true);
    game.sfx?.pop?.();
    game.refresh?.();
    toast(L(ARCTIC_TEXT.pass), 7000);
  }
  function board() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    if (!hasTicket()) { toast(L(ARCTIC_TEXT.noTicket)); return; }
    setTicket(false); // (the flight back is in it)
    fly(false, () => game.enterInner(ARCTIC_STORE), () => { if (!S.welcomed) { S.welcomed = true; toast(L(ARCTIC_TEXT.welcome), 9000); } });
  }
  function flyBack() {
    const left = bucket.items.length ? bucket.takeAll() : null;
    fly(true, () => {
      stopFishing(true);
      game.backToPark();
      if (left?.won) { game.wallet.add(left.won, { name: ARCTIC_TEXT.ledgerFish }, { r: 'fish' }); game.refresh?.(); }
    }, () => { if (left?.won) toast(fmt(L(ARCTIC_TEXT.backSold), { n: left.n, won: won(left.won) }), 7000); });
  }

  // ---- fishing ----
  const nearHole = (p) => (game.interior?.arctic?.holes || []).find((h) => Math.hypot(p.x - h.x, p.z - h.z) < 1.5) || null;
  function hud(text, { bite = false, bar = null, button = null } = {}) {
    if (!S.hud) { S.hud = el('div', 'arc-hud'); document.body.append(S.hud); }
    S.hud.className = 'arc-hud' + (bite ? ' bite' : '');
    S.hud.replaceChildren(el('div', null, text));
    if (bar != null) { const b = el('div', 'bar'), i = el('i'); i.style.width = Math.round(bar * 100) + '%'; b.append(i); S.hud.append(b); }
    if (button) { const b = el('button', null, button.text); b.addEventListener('pointerdown', (e) => { e.preventDefault(); button.run(); }); S.hud.append(b); }
  }
  const hideHud = () => { S.hud?.remove(); S.hud = null; };
  function startFishing(hole, p) {
    closePanel();
    const bs = baitState();
    S.fishing = { hole, at: { x: p.x, z: p.z }, phase: 'wait', t: biteWait(), taps: 0, need: 0, kind: null, bait: bs.left > 0 };
    hud(L(ARCTIC_TEXT.wait) + (bs.left > 0 ? '\n' + fmt(L(ARCTIC_TEXT.baitOn), { n: bs.left }) : ''));
    game.sfx?.tock?.(0.2, 420);
  }
  function stopFishing(quiet = false) {
    if (!S.fishing) return;
    S.fishing = null;
    hideHud();
    if (!quiet) game.refresh?.();
  }
  function pull() {
    const f = S.fishing;
    if (!f) return;
    if (f.phase === 'bite') {
      f.phase = 'reel'; f.t = REEL_SECONDS; f.taps = 0; f.need = tapsFor(f.kind);
      if (f.bait) { const bs = baitState(); if (bs.left > 0) { bs.left -= 1; saveBait(bs); } }
    }
    if (f.phase !== 'reel') return;
    f.taps += 1;
    game.sfx?.tock?.(0.15, 300 + f.taps * 20);
    if (f.taps >= f.need) { landed(f.kind); return; }
    hud(fmt(L(ARCTIC_TEXT.reel), { n: f.need - f.taps }), { bar: f.taps / f.need, button: { text: '🎣 ' + L(ARCTIC_TEXT.bite).replace(/^❗ /, ''), run: pull } });
  }
  function landed(k) {
    const hole = S.fishing?.hole;
    stopFishing(true);
    game.sfx?.pop?.();
    const kids = [el('div', 'arc-big', k.emoji), el('div', 'arc-stars', stars(k.rarity))];
    if (isBookKind(k)) {
      const fresh = book.add(k.id);
      const h = el('p', null, L(k.how)); if (fresh) h.append(el('span', 'arc-new', L(ARCTIC_TEXT.fresh)));
      kids.push(h, el('p', null, L(k.fact)), el('p', 'arc-only', L(ARCTIC_TEXT.bookOnly)));
    } else if (bucket.add(k.id)) {
      kids.push(el('p', null, fmt(L(ARCTIC_TEXT.price), { name: localName(k.name, getLanguage()), won: won(sellPrice(k)) })),
        el('p', 'arc-only', fmt(L(ARCTIC_TEXT.bucketed), { n: bucket.items.length, max: 30, won: won(bucket.value) })));
    } else kids.push(el('p', 'arc-only', L(ARCTIC_TEXT.bucketFull)));
    kids.push(row(btn('🎣 ' + L(ARCTIC_TEXT.again), () => { closePanel(); const p = game.me?.root?.position; if (p && hole) startFishing(hole, p); }), btn('🧊 ' + L(ARCTIC_TEXT.book), showBook, true)));
    panel(localName(k.name, getLanguage()), ...kids);
    game.refresh?.();
  }
  function tickFishing(dt, p) {
    const f = S.fishing;
    if (!f) return;
    if (Math.hypot(p.x - f.at.x, p.z - f.at.z) > 0.8 || game.interior?.store?.workshop !== 'arctic') { stopFishing(); return; }
    f.t -= dt;
    if (f.phase === 'wait' && f.t <= 0) {
      f.phase = 'bite'; f.t = BITE_WINDOW; f.kind = rollBite(Math.random, f.bait);
      hud(L(ARCTIC_TEXT.bite), { bite: true, button: { text: '🎣 ' + L(ARCTIC_TEXT.bite).replace(/^❗ /, ''), run: pull } });
      game.sfx?.tock?.(0.35, 640);
      game.refresh?.();
    } else if (f.phase === 'bite' && f.t <= 0) {
      toast(L(ARCTIC_TEXT.missBite)); f.phase = 'wait'; f.t = biteWait(); hud(L(ARCTIC_TEXT.wait)); game.refresh?.();
    } else if (f.phase === 'reel' && f.t <= 0) {
      toast(L(ARCTIC_TEXT.slipped)); f.phase = 'wait'; f.t = biteWait(); hud(L(ARCTIC_TEXT.wait)); game.refresh?.();
    }
  }

  // ---- the stall ----
  function showStall() {
    const bs = baitState(), today = kstDay(), packs = bs.day === today ? bs.packs : 0;
    const list = el('div', 'arc-grid');
    for (const f of SELL_FISH) {
      const n = bucket.items.filter((id) => id === f.id).length, c = el('div', 'arc-card' + (n ? '' : ' no'));
      const txt = el('div');
      txt.append(el('b', null, `${localName(f.name, getLanguage())}  ${stars(f.rarity)}  ×${n}`), el('small', null, `🪙 ${won(sellPrice(f))}`));
      c.append(el('div', 'e', f.emoji), txt);
      list.append(c);
    }
    const sell = () => {
      if (!bucket.items.length) { toast(L(ARCTIC_TEXT.sellNone)); return; }
      const { n, won: w } = bucket.takeAll();
      game.wallet.add(w, { name: ARCTIC_TEXT.ledgerFish }, { r: 'fish' });
      game.sfx?.pop?.(); game.refresh?.();
      toast(fmt(L(ARCTIC_TEXT.sold), { n, won: won(w) }));
      showStall();
    };
    const buyBait = () => {
      const s = baitState(), d = kstDay();
      if (s.day !== d) { s.day = d; s.packs = 0; }
      if (s.packs >= ARCTIC_BAIT.daily) { toast(L(ARCTIC_TEXT.baitDone)); return; }
      if (!game.wallet.spend(ARCTIC_BAIT.price, { name: ARCTIC_TEXT.baitNote })) return;
      s.packs += 1; s.left += ARCTIC_BAIT.bites; saveBait(s);
      game.refresh?.();
      toast(fmt(L(ARCTIC_TEXT.baitOn), { n: s.left }));
      showStall();
    };
    panel('🐟 ' + L(ARCTIC_TEXT.stall), el('p', null, L(ARCTIC_TEXT.onlyHere)), list,
      row(btn(fmt(L(ARCTIC_TEXT.sellAll), { n: bucket.items.length, won: won(bucket.value) }), sell)),
      el('p', null, L(ARCTIC_TEXT.baitHow).replace('{n}', ARCTIC_BAIT.daily) + (bs.left > 0 ? ' ' + fmt(L(ARCTIC_TEXT.baitOn), { n: bs.left }) : '')),
      row(btn(fmt(L(ARCTIC_TEXT.bait), { n: won(ARCTIC_BAIT.price) }) + ` (${ARCTIC_BAIT.daily - packs}/${ARCTIC_BAIT.daily})`, buyBait)));
  }

  // ---- the elves' gift wrapping (a part-time shift, paid by the server) ----
  function showWrapIntro() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    panel('🎁 ' + L(ARCTIC_TEXT.wrapTitle), el('p', null, fmt(L(ARCTIC_TEXT.wrapHow), { n: WRAP_ORDERS, s: WRAP_SECONDS })), row(btn('🎁 ' + L(ARCTIC_TEXT.wrapStart), startWrap)));
  }
  async function startWrap() {
    if (S.wrap) return;
    S.wrap = { starting: true };
    const r = await game.career.begin('wrap', 'North Pole');
    if (r?.error || !r?.run) {
      S.wrap = null;
      toast(L(r?.error === 'busy' ? ARCTIC_TEXT.wrapBusy : ARCTIC_TEXT.wrapSoon));
      closePanel();
      return;
    }
    S.wrap = { run: r.run, orders: wrapOrders(), i: 0, ok: 0, pick: [null, null, null], end: performance.now() + WRAP_SECONDS * 1000 };
    drawWrap();
    S.wrapTimer = setInterval(() => { if (!S.wrap?.run) return; if (performance.now() >= S.wrap.end) finishWrap(); else drawWrapClock(); }, 250);
  }
  function drawWrapClock() {
    const bar = S.panel?.querySelector('.bar i');
    if (bar && S.wrap?.end) bar.style.width = Math.max(0, (S.wrap.end - performance.now()) / (WRAP_SECONDS * 1000) * 100) + '%';
  }
  function drawWrap() {
    const W = S.wrap, [bi, pi, ri] = W.orders[W.i];
    const card = el('div', 'arc-order');
    const gift = el('div', 'arc-gift', WRAP_BOXES[bi].emoji);
    gift.style.background = WRAP_PAPERS[pi].css;
    const rib = el('i'); rib.style.background = WRAP_RIBBONS[ri].css; gift.append(rib);
    card.append(gift, el('small', null, `${L(WRAP_BOXES[bi].name)} · ${L(WRAP_PAPERS[pi].name)} · ${L(WRAP_RIBBONS[ri].name)}`));
    const choose = (list, k, look) => {
      const r = el('div', 'arc-pick');
      list.forEach((it, i) => {
        const b = el('button', W.pick[k] === i ? 'on' : null, look(it));
        b.title = L(it.name); b.setAttribute('aria-label', L(it.name));
        if (it.css) { b.style.background = it.css; b.textContent = ''; }
        b.onclick = () => { W.pick[k] = i; drawWrap(); };
        r.append(b);
      });
      return r;
    };
    const bar = el('div', 'bar'); bar.append(el('i'));
    panel(`🎁 ${fmt(L(ARCTIC_TEXT.order), { i: W.i + 1, n: W.orders.length })} · ✅ ${W.ok}`, bar, card,
      choose(WRAP_BOXES, 0, (it) => it.emoji), choose(WRAP_PAPERS, 1, () => ''), choose(WRAP_RIBBONS, 2, () => ''),
      row(btn('🎀 ' + L(ARCTIC_TEXT.wrapIt), wrapOne)));
    S.panel.querySelector('.x').onclick = () => finishWrap();
    drawWrapClock();
  }
  function wrapOne() {
    const W = S.wrap;
    if (!W?.run || W.pick.some((v) => v == null)) return;
    const right = W.pick.every((v, k) => v === W.orders[W.i][k]);
    if (right) W.ok += 1;
    toast(L(right ? ARCTIC_TEXT.wrapRight : ARCTIC_TEXT.wrapWrong), 1500);
    game.sfx?.tock?.(0.25, right ? 720 : 220);
    W.i += 1; W.pick = [null, null, null];
    if (W.i >= W.orders.length) finishWrap(); else drawWrap();
  }
  async function finishWrap() {
    const W = S.wrap;
    if (!W?.run || W.done) return;
    W.done = true;
    clearInterval(S.wrapTimer);
    closePanel();
    const n = W.orders.length, r = await game.career.end(W.run, wrapScore(W.ok, n), { name: ARCTIC_TEXT.ledgerWrap });
    S.wrap = null;
    game.refresh?.();
    if (r?.paid) { game.sfx?.pop?.(); toast(fmt(L(ARCTIC_TEXT.wrapDone), { ok: W.ok, n, won: won(r.paid) }), 7000); }
    else toast(fmt(L(ARCTIC_TEXT.wrapNoPay), { ok: W.ok, n, why: r?.error || '0' }), 7000);
  }

  // ---- people: the grandpa at his stall, an elf (or Santa) at the house ----
  function people(scene, A) {
    if (S.scene === scene) return;
    S.scene = scene;
    const home = Date.now() >= SANTA_END;
    const add = (label, look, x, z, ry, lines) => {
      const n = game.makeNpc(label, look);
      n.ch.root.position.set(x, 0, z); n.ch.root.rotation.y = ry; n.labelY = 1.75;
      scene.add(n.ch.root);
      return { n, lines, i: 0 };
    };
    const C = A.cabin;
    S.npcs = [
      add('🧝 ' + L(ARCTIC_TEXT.grandpa), GRANDPA_LOOK, A.grandpa.x, A.grandpa.z, A.grandpa.ry, GRANDPA_LINES),
      home ? add('🎅 ' + L(ARCTIC_TEXT.santa), SANTA_LOOK, A.santaSeat.x - 1.1, A.santaSeat.z, Math.PI * 0.9, SANTA_LINES)
        : add('🧝 ' + L(ARCTIC_TEXT.elf), ELF_LOOK, C.x0 + 3.4, C.z1 - 1.6, 0.4, ELF_LINES),
      add('🧝 ' + L(ARCTIC_TEXT.elf), { ...ELF_LOOK, shirt: 'coral', hair: 'chestnut' }, A.fire.x + 3.2, A.fire.z - 1.4, -1.6, ELF_LINES),
      add('🧝 ' + L(ARCTIC_TEXT.elf), { ...ELF_LOOK, pants: 'olive', hair: 'espresso' }, A.wrapElf.x, A.wrapElf.z, A.wrapElf.ry, WRAP_LINES),
    ];
  }
  const nearNpc = (p) => (S.npcs || []).find((o) => Math.hypot(p.x - o.n.ch.root.position.x, p.z - o.n.ch.root.position.z) < 1.8) || null;
  const talkTo = (o) => { say(o.n, game.labels, o.lines[o.i++ % o.lines.length]); };

  // ---- the buttons ----
  function list(p) {
    const room = game.interior;
    if (!room) return [];
    const out = [];
    if (room.airDesk) {
      const a = room.airDesk;
      if (Math.hypot(p.x - a.counter.x, p.z - a.counter.z) < 2.2) out.push(hasTicket()
        ? { key: 'arctic-pass', label: '🎫 ' + L(ARCTIC_TEXT.board), run: () => toast(L(ARCTIC_TEXT.have)) }
        : { key: 'arctic-buy', label: `🎫 ${L(ARCTIC_TEXT.buy)} · 🪙 ${won(TICKET)}`, run: buyTicket });
      if (Math.hypot(p.x - a.gate.x, p.z - a.gate.z) < 2) out.push({ key: 'arctic-board', label: '✈️ ' + L(ARCTIC_TEXT.board), run: board });
      return out;
    }
    const A = room.arctic;
    if (!A) return out;
    const f = S.fishing;
    if (f && (f.phase === 'bite' || f.phase === 'reel')) return [{ key: 'arctic-pull:' + f.phase, label: '🎣 ' + L(ARCTIC_TEXT.bite).replace(/^❗ /, ''), run: pull }];
    if (Math.hypot(p.x - room.exit.x, p.z - room.exit.z) < 2.2) out.push({ key: 'arctic-back', label: '✈️ ' + L(ARCTIC_TEXT.back), run: flyBack });
    const h = !f && nearHole(p);
    if (h) out.push({ key: 'arctic-fish', label: '🎣 ' + L(ARCTIC_TEXT.fish), run: () => startFishing(h, p) });
    if (Math.hypot(p.x - A.wrapSpot.x, p.z - A.wrapSpot.z) < 2.2) out.push({ key: 'arctic-wrap', label: `🎁 ${L(ARCTIC_TEXT.wrap)}`, run: showWrapIntro });
    if (Math.hypot(p.x - A.stallSpot.x, p.z - A.stallSpot.z) < 2) out.push({ key: 'arctic-stall', label: '🐟 ' + L(ARCTIC_TEXT.stall), run: showStall });
    if (Math.hypot(p.x - A.iglooDoor.x, p.z - A.iglooDoor.z) < 2) out.push({ key: 'arctic-cafe', label: '☕ ' + L(ARCTIC_TEXT.cafe), run: () => { stopFishing(true); game.enterInner(IGLOO_STORE); } });
    if (Date.now() < SANTA_END && Math.hypot(p.x - A.note.x, p.z - A.note.z) < 1.6) out.push({ key: 'arctic-note', label: '📝 ' + L(ARCTIC_TEXT.readNote), run: () => panel('📝', el('p', null, L(ARCTIC_TEXT.note))) });
    const o = nearNpc(p);
    if (o) out.push({ key: 'arctic-talk:' + o.n.name, label: '💬 ' + fmt(L(ARCTIC_TEXT.talk), { name: o.n.name.replace(/^\S+ /, '') }), run: () => talkTo(o) });
    if (Math.hypot(p.x - A.lake.x, p.z - (A.lake.z + A.lake.r + 1.4)) < 2.4) out.push({ key: 'arctic-book', label: '🧊 ' + L(ARCTIC_TEXT.book), run: showBook });
    return out;
  }

  return {
    get fishing() { return !!S.fishing; },
    ARCTIC_STORE, IGLOO_STORE,
    action: (p) => list(p)[0] || null,
    acts: (p) => list(p).slice(1),
    showBook,
    book, bucket,
    // Each frame while in the desk, the North Pole or the café.
    tick(dt, p, camera, w, h) {
      const room = game.interior;
      if (!room?.arctic) { if (S.fishing) stopFishing(true); if (S.npcs && S.shown) { S.shown = false; for (const o of S.npcs) { o.n.tag.style.display = 'none'; if (o.n.bubble) o.n.bubble.style.display = 'none'; } } return; }
      S.shown = true;
      people(room.scene, room.arctic);
      tickFishing(dt, p);
      const C = room.arctic.cabin, inside = p.x > C.x0 && p.x < C.x1 && p.z > C.z0 && p.z < C.z1;
      C.roof.visible = !inside; // (inside Santa's house: no roof between you and the camera)
      for (const o of S.npcs || []) { o.n.ch.animate(dt, 0); game.placeLabels(o.n, camera, w, h); }
    },
    // Out of the North Pole (a taxi, the map): the people's labels go.
    hideLabels() { for (const o of S.npcs || []) { o.n.tag.style.display = 'none'; if (o.n.bubble) o.n.bubble.style.display = 'none'; } stopFishing(true); closePanel(); },
    // For tests: skip the waiting.
    _test: { buyTicket, board, flyBack, pull, startFishing, state: S, hasTicket, landed, startWrap, wrapOne, finishWrap },
  };
}
