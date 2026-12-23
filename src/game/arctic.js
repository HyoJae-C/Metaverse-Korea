// The Rovaniemi special (Yozi 2026-12-23; first a made-up North Pole, then
// Santa Claus Village in Rovaniemi, Finland), until 31 December.
// The rules and the book are core/arctic.js; the rooms core/arctic-site.js.
//   Gimpo Airport, MODU AIR's desk: buy a round-trip ticket (₩150,000),
//     get the boarding pass (a real-looking one: showPass), walk to gate N1
//     and board. The flight (take-off, a window seat over the snow, the
//     landing; tap to skip) covers the village being built.
//   The village: fish through the ice (five Finnish fish, core/lapland-fish.js:
//     the Lapland book and bucket; sold only at the elf grandpa's stall, or
//     kept in a home fish tank), rest by the campfire (ten seats, the camera
//     turns to the aurora, the logs crackle), the Igloo Café, the elves'
//     gift wrapping (a part-time shift), Santa's house (his note while he
//     is out in Seoul until the 27th; from the 28th he is home).
//   Back: by the plane's stairs; the flight back is in the ticket, and the
//     bucket comes home with you. The map says you are not in Seoul.
// Downloaded at the MODU AIR desk or the first time the Lapland Book is opened.
import { L, fmt } from '../ui/pocha-ui.js';
import { getLanguage } from '../core/i18n.js';
import { localName } from '../core/i18n.js';
import { say } from '../core/npcs.js';
import { laplandFishIcon } from '../core/lapland-fish-art.js';
import {
  TICKET, ARCTIC_KINDS, LAPLAND_FISH, ArcticBook, ArcticBucket, BUCKET_MAX, rollBite, sellPrice, tapsFor, biteWait,
  BITE_WINDOW, REEL_SECONDS, ARCTIC_BAIT, SANTA_END, arcticOpen,
  WRAP_ORDERS, WRAP_SECONDS, WRAP_BOXES, WRAP_PAPERS, WRAP_RIBBONS, wrapOrders, wrapScore,
} from '../core/arctic.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const ARCTIC_TEXT = {
  buy: N('Buy a round-trip ticket to Rovaniemi', '로바니에미 왕복 항공권 사기', 'ロヴァニエミ往復航空券を買う', '购买罗瓦涅米往返机票'),
  ticketNote: N('MODU AIR Rovaniemi round trip', '모두에어 로바니에미 왕복 항공권', 'MODU AIR ロヴァニエミ往復', 'MODU AIR 罗瓦涅米往返'),
  have: N('🎫 You have your boarding pass. Gate N1 is on the right.', '🎫 탑승권이 있어요. 오른쪽 N1 탑승구로 가세요.', '🎫 搭乗券を持っています。右のN1ゲートへ。', '🎫 你有登机牌了。请去右边的N1登机口。'),
  pass: N('Gate N1 is on the right. The flight back is included.', 'N1 탑승구는 오른쪽이에요. 돌아오는 편도 포함이에요.', 'N1ゲートは右です。帰りの便も込み。', 'N1登机口在右边。含返程。'),
  passWord: N('Boarding pass', '탑승권', '搭乗券', '登机牌'),
  fromCity: N('Seoul Gimpo', '서울 김포', 'ソウル金浦', '首尔金浦'),
  toCity: N('Rovaniemi, Finland', '핀란드 로바니에미', 'フィンランド・ロヴァニエミ', '芬兰罗瓦涅米'),
  seePass: N('My boarding pass', '내 탑승권 보기', '搭乗券を見る', '查看登机牌'),
  noTicket: N('🎫 Buy your ticket at the counter first.', '🎫 먼저 카운터에서 항공권을 사세요.', '🎫 まずカウンターで航空券を。', '🎫 请先在柜台买票。'),
  board: N('Board: Rovaniemi', '탑승하기: 로바니에미행', '搭乗：ロヴァニエミ行き', '登机：飞往罗瓦涅米'),
  closed: N('The Rovaniemi special has ended. See you next Christmas!', '로바니에미 특별편은 끝났어요. 내년 크리스마스에 만나요!', 'ロヴァニエミ特別便は終了しました。また来年のクリスマスに！', '罗瓦涅米特别航班已结束。明年圣诞节见！'),
  flyOut: N('MODU AIR MA 1225 · to Rovaniemi, Finland', '모두에어 MA 1225 · 핀란드 로바니에미행', 'MODU AIR MA 1225・フィンランド・ロヴァニエミ行き', 'MODU AIR MA 1225・飞往芬兰罗瓦涅米'),
  flyBack: N('MODU AIR MA 1226 · back to Gimpo', '모두에어 MA 1226 · 김포행', 'MODU AIR MA 1226・金浦行き', 'MODU AIR MA 1226・飞回金浦'),
  skip: N('Tap to skip', '눌러서 넘기기', 'タップでスキップ', '点击跳过'),
  welcome: N('❄️ Welcome to Santa Claus Village, Rovaniemi, Finland! Fish through the ice, rest by the campfire under the aurora, warm up in the Igloo Café and visit Santa\'s house. Open until 31 December.', '❄️ 핀란드 로바니에미 산타 마을에 온 걸 환영해요! 얼음낚시도 하고, 오로라 아래 모닥불에서 쉬고, 이글루 카페에서 몸을 녹이고, 산타의 집에도 가 보세요. 12월 31일까지 열려요.', '❄️ フィンランド・ロヴァニエミのサンタクロース村へようこそ！氷上釣り、オーロラの下の焚き火でひと休み、イグルーカフェ、サンタの家へも。12月31日まで。', '❄️ 欢迎来到芬兰罗瓦涅米圣诞老人村！冰钓、在极光下的篝火边休息、到冰屋咖啡馆暖身，再去圣诞老人的家看看。开放至12月31日。'),
  back: N('Fly back to Gimpo', '김포로 돌아가기', '金浦へ帰る', '飞回金浦'),
  backKept: N('🪣 Your Lapland bucket comes home with you ({n}): put them in a fish tank, or sell them next time in Rovaniemi.', '🪣 라플란드 양동이({n}마리)는 그대로 가져가요. 집 어항에 넣거나 다음에 로바니에미에서 팔아요.', '🪣 ラップランドのバケツ（{n}匹）は持ち帰ります。水槽に入れるか、次にロヴァニエミで売ってね。', '🪣 拉普兰桶（{n}条）随你回家：放进鱼缸，或下次在罗瓦涅米卖掉。'),
  rest: N('🔥 Resting by the fire. The logs crackle, and the aurora dances over the trees.', '🔥 모닥불 앞에서 쉬는 중. 장작이 타닥타닥, 숲 위로 오로라가 춤춰요.', '🔥 焚き火の前でひと休み。薪がパチパチ、森の上でオーロラが踊る。', '🔥 在篝火边休息。木柴噼啪作响，极光在树林上空舞动。'),
  fish: N('Ice fishing', '얼음낚시', '氷上釣り', '冰钓'),
  wait: N('🎣 Line in the water… wait for the bite. (Walk away to stop.)', '🎣 낚싯줄을 내렸어요… 입질을 기다려요. (걸어가면 그만)', '🎣 糸を垂らした…アタリを待とう。（歩くとやめる）', '🎣 鱼线放下去了……等鱼咬钩。（走开就停止）'),
  bite: N('❗ Bite! Pull!', '❗ 입질! 당겨요!', '❗ アタリ！引いて！', '❗ 咬钩了！拉！'),
  reel: N('Tap fast! {n} more', '빨리 눌러요! {n}번 더', '連打！あと{n}回', '快点！还要{n}下'),
  missBite: N('Too slow… it let go.', '너무 늦었어요… 놓쳤어요.', '遅かった…逃げられた。', '太慢了……跑掉了。'),
  slipped: N('It slipped back under the ice.', '얼음 밑으로 도로 들어가 버렸어요.', '氷の下に戻ってしまった。', '它又滑回冰下去了。'),
  bookOnly: N('🪣 Into your Lapland bucket. Sell it only at the elf grandpa\'s stall here, or put it in a fish tank at home.', '🪣 라플란드 양동이에 담았어요. 여기 엘프 할아버지 가게에서만 팔 수 있고, 집 어항에도 넣을 수 있어요.', '🪣 ラップランドのバケツへ。ここのエルフのおじいさんの店でだけ売れて、家の水槽にも入れられます。', '🪣 放进了拉普兰桶。只能在这里精灵爷爷的鱼摊卖，也可以放进家里的鱼缸。'),
  bucketed: N('🪣 Lapland bucket {n}/{max} · worth 🪙 {won}', '🪣 라플란드 양동이 {n}/{max} · 모두 🪙 {won}', '🪣 ラップランドのバケツ {n}/{max}・合計 🪙 {won}', '🪣 拉普兰桶 {n}/{max}・共 🪙 {won}'),
  bucketFull: N('🪣 Your Lapland bucket is full: it went back into the water. Sell at the elf grandpa\'s stall, or put some in a fish tank at home.', '🪣 라플란드 양동이가 꽉 차서 놓아줬어요. 엘프 할아버지 가게에서 팔거나 집 어항에 넣어요.', '🪣 バケツがいっぱいなので逃がしました。エルフのおじいさんの店で売るか、家の水槽へ。', '🪣 桶满了，只好放回水里。去精灵爷爷的鱼摊卖掉，或放进家里的鱼缸。'),
  fresh: N('NEW!', '새로 등록!', '新登録！', '新收录！'),
  again: N('Fish again', '다시 낚시', 'もう一度', '再钓一次'),
  book: N('Lapland Book', '라플란드 도감', 'ラップランド図鑑', '拉普兰图鉴'),
  bookNote: N('Five Finnish ice-fishing fish, one of each rarity, in Rovaniemi until 31 December. Sell them only at the elf grandpa\'s stall here (1.25× a Seoul fish), or keep them in a fish tank at home.', '로바니에미에서 12월 31일까지 만나는 핀란드 얼음낚시 물고기 다섯 종, 등급마다 하나씩. 여기 엘프 할아버지 가게에서만 팔리고(서울 물고기의 1.25배), 집 어항에도 넣을 수 있어요.', 'ロヴァニエミで12月31日まで会えるフィンランドの氷上釣りの魚5種、各レア度に1種。ここのエルフのおじいさんの店でだけ売れ（ソウルの魚の1.25倍）、家の水槽にも入れられます。', '在罗瓦涅米到12月31日为止能钓到的五种芬兰冰钓鱼，每个稀有度各一种。只能在这里精灵爷爷的鱼摊卖（首尔鱼的1.25倍），也能放进家里的鱼缸。'),
  caught: N('×{n} · first {d}', '×{n} · 처음 {d}', '×{n}・初 {d}', '×{n}・首次 {d}'),
  unknown: N('Not met yet', '아직 못 만났어요', 'まだ出会っていない', '还没遇到'),
  close: N('Close', '닫기', '閉じる', '关闭'),
  stall: N("Elf grandpa's fish shop", '엘프 할아버지 생선 가게', 'エルフのおじいさんの魚屋', '精灵爷爷的鱼摊'),
  grandpa: N('Elf grandpa', '엘프 낚시 할아버지', 'エルフの釣りじいさん', '精灵钓鱼爷爷'),
  elf: N('Elf', '엘프', 'エルフ', '精灵'),
  santa: N('Santa', '산타', 'サンタ', '圣诞老人'),
  sellAll: N('Sell my bucket ({n}) · 🪙 {won}', '양동이 팔기 ({n}마리) · 🪙 {won}', 'バケツを売る（{n}匹）・🪙 {won}', '卖掉桶里的鱼（{n}条）・🪙 {won}'),
  sellNone: N('Your Lapland bucket is empty.', '라플란드 양동이가 비었어요.', 'ラップランドのバケツは空です。', '拉普兰桶是空的。'),
  sold: N('🐟 Sold {n} fish: 🪙 +{won}', '🐟 {n}마리 팔았어요: 🪙 +{won}', '🐟 {n}匹売った：🪙 +{won}', '🐟 卖了{n}条：🪙 +{won}'),
  ledgerFish: N('Lapland fish sold', '라플란드 물고기 판매', 'ラップランドの魚の売却', '出售拉普兰鱼'),
  price: N('{name} 🪙 {won} (1.25× a Seoul fish)', '{name} 🪙 {won} (서울 물고기의 1.25배)', '{name} 🪙 {won}（ソウルの魚の1.25倍）', '{name} 🪙 {won}（首尔鱼的1.25倍）'),
  onlyHere: N('Lapland fish sell only here, not in Seoul. Take any you want to keep home for your fish tank.', '라플란드 물고기는 서울에선 못 팔고 여기서만 팔려요. 집 어항에 넣을 건 그대로 가져가요.', 'ラップランドの魚はソウルでは売れず、ここだけ。水槽用はそのまま持ち帰ってね。', '拉普兰鱼在首尔卖不了，只能在这里卖。想放鱼缸的就带回家吧。'),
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
  ledgerWrap: N('Part-time pay · Rovaniemi gift wrapping', '알바비 · 로바니에미 선물 포장', 'バイト代・ロヴァニエミのギフト包装', '打工工资·罗瓦涅米礼物包装'),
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
  N('Caught an Arctic char yet? Red belly, white-edged fins. I\'ve seen only a few in all my years.', '북극곤들매기 낚아 봤어요? 빨간 배에 흰 테 지느러미. 나도 평생 몇 번밖에 못 봤어요.', 'ホッキョクイワナ釣れたかい？赤いお腹に白ふちのヒレ。わしも生涯で数回しか見とらん。', '钓到北极红点鲑了吗？红肚皮、白边鳍。我这辈子也只见过几次。'),
];
const WRAP_LINES = [
  N('Wrapping help wanted! The sleigh leaves on the 24th.', '포장 도와줄 사람! 썰매는 24일에 떠나요.', '包装の手伝い募集！そりは24日に出発。', '招人帮忙包装！雪橇24号出发。'),
  N('Square box, candy stripes, gold ribbon… or was it silver?', '네모 상자, 사탕 줄무늬, 금색 리본… 은색이었나?', '四角い箱、キャンディ柄、金のリボン…銀だっけ？', '方盒、糖果条纹、金丝带……还是银的？'),
];
const GRANDPA_LINES = [
  N('Sit by a hole, be patient. The ice tells you when.', '구멍 옆에서 기다리는 거야. 때는 얼음이 알려 줘.', '穴のそばで辛抱だ。時は氷が教えてくれる。', '守在冰洞边，耐心点。时机冰会告诉你。'),
  N('A reindeer once ate the bait right out of my tin. Keep yours close.', '순록이 내 미끼통을 통째로 먹은 적이 있지. 잘 챙겨.', 'トナカイにエサ缶ごと食われたことがある。気をつけな。', '有一次驯鹿把我整罐鱼饵都吃了。看好你的。'),
];
// The elves' look: a green elf hat with pointed ears, green and red clothes.
export const ELF_LOOK = { model: 'basic', shirt: 'leaf', pants: 'cocoa', head: 'elf-hat', hatPatch: null, face: null, ear: null, neck: null, back: null, skirt: null, tee: null, skin: 'fair', shoes: 'black', hair: 'caramel' };
const GRANDPA_LOOK = { ...ELF_LOOK, shirt: 'cream', face: 'santa-beard', hair: 'ash', dye: 'silver' };
const SANTA_LOOK = { model: 'santa-suit', skirt: null, head: 'santa-hat', hatPatch: null, face: 'santa-beard', hand: 'santa-gloves', dye: 'silver', skin: 'fair', shoes: 'black', back: null, tee: null };

const COLORS = { sign: '#2f8fe0', awning: '#dfeefa', accent: '#f4f8fc' };
// The North Pole itself, a room behind MODU AIR's gate (its "parkFront").
export const ARCTIC_STORE = {
  id: 'arctic-north-pole', category: 'play', workshop: 'arctic', size: 'arctic', colors: COLORS, products: [],
  name: N('Santa Claus Village, Rovaniemi', '로바니에미 산타 마을', 'ロヴァニエミのサンタクロース村', '罗瓦涅米圣诞老人村'),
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
.arc-big { text-align: center; line-height: 0; padding: 8px; border-radius: 16px; background: radial-gradient(#ffffff, #d9ecfa); }
.arc-big.r4 { background: radial-gradient(#fffbe8, #f3dfa0); box-shadow: inset 0 0 0 3px #e2a400; }
.arc-big.r5 { position: relative; overflow: hidden; background: radial-gradient(#fff6d0, #f0c860); box-shadow: inset 0 0 0 4px #c98a00, 0 0 18px #ffd84a; }
.arc-big.r5::after { content: ''; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.75) 50%, transparent 65%); animation: arc-shine 1.8s infinite; }
@keyframes arc-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
.arc-only { white-space: pre-line; }
.arc-stars { color: #e2a400; font-size: 20px; text-align: center; letter-spacing: .1em; }
.arc-new { display: inline-block; margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #c8102e; color: #fff; font-size: 13px; }
.arc-only { font-size: 13px; padding: 8px 10px; border-radius: 12px; background: #fff; border: 2px dashed #2f6fb6; }
.arc-grid { display: grid; gap: 8px; }
.arc-card { display: grid; grid-template-columns: 68px 1fr; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 14px; background: #fff; border: 2px solid #b9d6ee; }
.arc-card .e { text-align: center; line-height: 0; }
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
.arc-pass { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-1.5deg); z-index: 3600; width: min(94vw, 560px); display: grid; grid-template-columns: 1fr 30%; color: #14263a; font-family: system-ui, sans-serif; filter: drop-shadow(0 10px 18px rgba(0,0,0,.35)); animation: arc-pass-in .45s cubic-bezier(.2,1.4,.4,1); }
@keyframes arc-pass-in { from { transform: translate(-50%, -30%) rotate(-8deg) scale(.8); opacity: 0; } }
.arc-pass > div { background: #fffdf8; padding: 0 0 12px; position: relative; overflow: hidden; }
.arc-pass .main { border-radius: 14px 0 0 14px; border-right: 2px dashed #b9c4cf; }
.arc-pass .stub { border-radius: 0 14px 14px 0; }
.arc-pass .stub::before, .arc-pass .stub::after { content: ''; position: absolute; left: -9px; width: 16px; height: 16px; border-radius: 50%; background: rgba(10,19,48,.85); }
.arc-pass .stub::before { top: -8px; } .arc-pass .stub::after { bottom: -8px; }
.arc-pass .top { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #2f8fe0; color: #fff; font-weight: 900; letter-spacing: .04em; }
.arc-pass .top i { font-style: italic; font-size: 17px; }
.arc-pass .top small { font-size: 11px; opacity: .9; }
.arc-pass .route { display: flex; align-items: center; justify-content: space-between; padding: 8px 12px 2px; }
.arc-pass .route b { display: block; font-size: clamp(26px, 8vw, 40px); line-height: 1; font-weight: 900; letter-spacing: .02em; }
.arc-pass .route span { display: block; font-size: 11px; font-weight: 700; opacity: .75; }
.arc-pass .route .pl { font-size: 22px; color: #2f8fe0; }
.arc-pass .f { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px 8px; padding: 6px 12px; }
.arc-pass .f div { font-size: 15px; font-weight: 900; }
.arc-pass .f small, .arc-pass .stub small { display: block; font-size: 9px; font-weight: 800; opacity: .6; letter-spacing: .06em; }
.arc-pass .bars { height: 34px; margin: 6px 12px 0; background: repeating-linear-gradient(90deg, #14263a 0 2px, transparent 2px 4px, #14263a 4px 7px, transparent 7px 8px, #14263a 8px 9px, transparent 9px 12px); }
.arc-pass .stub .in { padding: 6px 10px; display: grid; gap: 4px; font-size: 14px; font-weight: 900; }
.arc-pass .stub .bars { height: 26px; margin: 4px 10px 0; }
.arc-pass .note { grid-column: 1 / -1; margin-top: 8px; padding: 8px 12px; border-radius: 12px; background: #eef6fc; color: #12304f; font-size: 13px; font-weight: 800; text-align: center; }
.arc-pass .note button { margin-left: 8px; font: inherit; font-weight: 900; padding: 4px 14px; border: 2px solid #12304f; border-radius: 999px; background: #ffd84a; cursor: pointer; }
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
      const pic = el('div', 'e'); pic.append(laplandFishIcon(k.id, 64, 34)); c.append(pic, txt);
      grid.append(c);
    }
    panel(`🧊 ${L(ARCTIC_TEXT.book)}  ${book.found} / ${ARCTIC_KINDS.length}`, el('p', 'arc-only', L(ARCTIC_TEXT.bookNote)), grid);
  }

  // ---- the flight ----
  // A 2D cut: the plane climbs out over the clouds, the sky darkens, the
  // aurora comes up (or the other way back to Gimpo's dusk). mid() runs at
  // once (the room builds under the cover); done() after the last frame.
  // The flight (2D, ~7 s, tap to skip): take off outside, then a seat by the
  // window (clouds, then Siberia and Lapland under snow, the aurora coming up), then land
  // outside. Out: Gimpo's runway and city lights → the North Pole's snow;
  // back: the other way round.
  function fly(back, mid, done) {
    if (S.flying) return;
    S.flying = true;
    const wrap = el('div', 'arc-fly');
    const cv = el('canvas');
    wrap.append(cv, el('div', 'arc-cap', L(back ? ARCTIC_TEXT.flyBack : ARCTIC_TEXT.flyOut)), el('div', 'arc-skip', L(ARCTIC_TEXT.skip)));
    document.body.append(wrap);
    const DUR = 7000, t0 = performance.now();
    const g = cv.getContext('2d');
    const R = Math.random;
    const clouds = Array.from({ length: 16 }, (_, i) => ({ x: R(), y: R(), r: 0.05 + R() * 0.08, s: 0.5 + (i % 3) * 0.3 }));
    const starsXY = Array.from({ length: 110 }, () => [R(), R() * 0.6]);
    const city = Array.from({ length: 160 }, () => [R(), R(), ['#ffd27a', '#ffefc2', '#ff9f5a', '#bfe2ff'][(R() * 4) | 0]]);
    const floes = Array.from({ length: 26 }, () => [R(), R(), 0.3 + R()]);
    const bergs = Array.from({ length: 7 }, () => [R(), 0.5 + R() * 0.8]);
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      wrap.classList.add('out');
      setTimeout(() => { wrap.remove(); S.flying = false; done?.(); }, 450);
    };
    wrap.addEventListener('pointerdown', end);
    try { mid?.(); } catch (e) { console.warn('arctic', e); }
    const mix = (a, b, k) => Math.round(a + (b - a) * k);
    const sky = (x, y, w, h, night) => {
      const s = g.createLinearGradient(0, y, 0, y + h);
      s.addColorStop(0, `rgb(${mix(70, 8, night)},${mix(110, 18, night)},${mix(180, 52, night)})`);
      s.addColorStop(1, `rgb(${mix(250, 30, night)},${mix(170, 40, night)},${mix(140, 80, night)})`);
      g.fillStyle = s; g.fillRect(x, y, w, h);
      g.fillStyle = `rgba(255,255,255,${night})`;
      for (const [sx, sy] of starsXY) g.fillRect(x + sx * w, y + sy * h, 2, 2);
    };
    const aurora = (x, y, w, h, a, now) => { // soft green curtains, a little violet at the top
      if (a <= 0) return;
      a = Math.min(1, a);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let b = 0; b < 2; b++) {
        for (let i = 0; i <= 60; i++) {
          const px = x + (i / 60) * w, py = y + h * (0.14 + b * 0.12) + Math.sin(i * 0.22 + now * 0.0009 + b * 2) * h * 0.06;
          const len = h * (0.12 + 0.08 * Math.sin(i * 0.5 + now * 0.002 + b));
          const gr = g.createLinearGradient(0, py - len, 0, py + len * 0.3);
          gr.addColorStop(0, 'rgba(150,90,255,0)'); gr.addColorStop(0.35, `rgba(140,110,255,${0.12 * a})`);
          gr.addColorStop(0.8, `rgba(80,255,170,${0.32 * a})`); gr.addColorStop(1, 'rgba(80,255,170,0)');
          g.fillStyle = gr; g.fillRect(px, py - len, w / 60 + 1, len * 1.3);
        }
      }
      g.restore();
    };
    const cloudLayer = (x, y, w, h, k, night, alpha) => {
      if (alpha <= 0) return;
      g.fillStyle = `rgba(${255 - night * 120},${255 - night * 110},${255 - night * 70},${0.9 * alpha})`;
      for (const c of clouds) {
        const cx = x + (((c.x - k * c.s * 1.6) % 1 + 1) % 1) * w * 1.3 - w * 0.15;
        g.beginPath(); g.ellipse(cx, y + (0.5 + c.y * 0.5) * h, c.r * w * 1.4, c.r * h * 0.8, 0, 0, Math.PI * 2); g.fill();
      }
    };
    // The ground under a horizon at hy: Gimpo (a runway, the city's lights) or Rovaniemi (snow, spruce, the village's lights).
    const ground = (W, H, hy, arctic, night, slide) => {
      const gg = g.createLinearGradient(0, hy, 0, H);
      if (arctic) { gg.addColorStop(0, '#9fb6d2'); gg.addColorStop(1, '#e8f0f8'); } else { gg.addColorStop(0, '#2a3346'); gg.addColorStop(1, '#3c4656'); }
      g.fillStyle = gg; g.fillRect(0, hy, W, H - hy);
      const gh = H - hy;
      if (arctic) {
        g.fillStyle = '#1d3328'; // the spruce forest round the village
        for (let i = 0; i < 40; i++) { const x = ((i / 40 + bergs[i % 7][0] * 0.03 - slide * 0.3) % 1 + 1) % 1 * W, th = 14 + bergs[i % 7][1] * 16; g.beginPath(); g.moveTo(x - th * 0.3, hy + 2); g.lineTo(x, hy - th); g.lineTo(x + th * 0.3, hy + 2); g.fill(); }
        const vx = W * (0.62 - slide * 0.5); // the village: an igloo, Santa's house with a lit window, a tree of lights
        g.fillStyle = '#f4f8fc'; g.beginPath(); g.ellipse(vx, hy + gh * 0.18, gh * 0.09, gh * 0.07, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#7a4e32'; g.fillRect(vx + gh * 0.16, hy + gh * 0.08, gh * 0.16, gh * 0.1);
        g.fillStyle = '#f6f9fc'; g.beginPath(); g.moveTo(vx + gh * 0.14, hy + gh * 0.08); g.lineTo(vx + gh * 0.24, hy + gh * 0.01); g.lineTo(vx + gh * 0.34, hy + gh * 0.08); g.fill();
        g.fillStyle = '#ffd27a'; g.fillRect(vx + gh * 0.2, hy + gh * 0.11, gh * 0.03, gh * 0.03);
        g.fillStyle = '#1f6b3a'; g.beginPath(); g.moveTo(vx - gh * 0.2, hy + gh * 0.17); g.lineTo(vx - gh * 0.15, hy + gh * 0.02); g.lineTo(vx - gh * 0.1, hy + gh * 0.17); g.fill();
        for (let i = 0; i < 6; i++) { g.fillStyle = ['#ff5a5a', '#ffe066', '#7ad7ff'][i % 3]; g.fillRect(vx - gh * 0.18 + (i % 3) * gh * 0.025, hy + gh * (0.07 + Math.floor(i / 3) * 0.05), 3, 3); }
      } else {
        for (const [x, y, c] of city) { g.fillStyle = c; g.globalAlpha = 0.5 + night * 0.5; g.fillRect(((x - slide * 0.4) % 1 + 1) % 1 * W, hy + y * y * gh * 0.4, 2.5, 2); }
        g.globalAlpha = 1;
      }
      // The runway, in perspective, with its edge lights.
      const rx = W * (0.5 - slide * 0.2);
      g.fillStyle = arctic ? '#b9c7d6' : '#1c222c';
      g.beginPath(); g.moveTo(rx - W * 0.03, hy + gh * 0.25); g.lineTo(rx + W * 0.03, hy + gh * 0.25); g.lineTo(rx + W * 0.4, H); g.lineTo(rx - W * 0.4, H); g.fill();
      for (let i = 0; i < 9; i++) {
        const f = i / 8, y = hy + gh * (0.25 + 0.75 * f * f), half = W * (0.03 + 0.37 * f * f);
        g.fillStyle = arctic ? '#5aa8ff' : '#ffd27a';
        g.fillRect(rx - half - 2, y, 4, 3); g.fillRect(rx + half - 2, y, 4, 3);
        g.fillStyle = '#f2f4f6'; g.fillRect(rx - 1 - f * 3, y, 2 + f * 6, 2 + f * 6);
      }
    };
    const planeAt = (px, py, s, tilt) => {
      g.save(); g.translate(px, py); g.rotate(tilt);
      g.fillStyle = '#f7f8fa'; g.beginPath(); g.ellipse(0, 0, s, s * 0.16, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2f8fe0';
      g.beginPath(); g.moveTo(-s * 0.85, -s * 0.05); g.lineTo(-s * 1.05, -s * 0.5); g.lineTo(-s * 0.7, -s * 0.5); g.lineTo(-s * 0.45, -s * 0.05); g.fill(); // the fin
      g.beginPath(); g.moveTo(-s * 0.1, 0); g.lineTo(-s * 0.45, s * 0.42); g.lineTo(-s * 0.25, s * 0.42); g.lineTo(s * 0.25, 0); g.fill(); // the wing
      g.fillStyle = '#273038'; for (let i = 0; i < 9; i++) g.fillRect(-s * 0.55 + i * s * 0.13, -s * 0.06, s * 0.06, s * 0.05);
      g.fillStyle = '#ffeb8a'; g.fillRect(s * 0.92, -s * 0.03, s * 0.06, s * 0.05); // the nose light
      g.fillStyle = '#1f3c5a'; g.font = `italic 900 ${Math.round(s * 0.13)}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('MODU AIR', s * 0.15, s * 0.11);
      g.restore();
    };
    // Outside: taking off (q 0→1, climbing away from the ground) or landing (coming down onto it).
    const outside = (W, H, q, landing, arctic, night, now) => {
      sky(0, 0, W, H, night);
      aurora(0, 0, W, H, arctic ? night - 0.3 : 0, now);
      const up = landing ? 1 - q : q; // 0 on the ground, 1 high
      const hy = H * (0.58 + up * 0.5);
      if (hy < H) ground(W, H, hy, arctic, night, q);
      cloudLayer(0, -H * 0.2, W, H * 0.9, q, night, Math.min(1, up * 1.5) * 0.8);
      const s = Math.min(W, H) * 0.13;
      const px = W * (landing ? 0.1 + q * 0.55 : 0.3 + q * 0.6), py = landing ? H * (0.2 + q * 0.52) : H * (0.72 - q * 0.5);
      planeAt(px, py, s, landing ? (q > 0.85 ? 0 : 0.12) : (q < 0.08 ? 0 : -0.2));
    };
    // In the cabin: two windows; p 0 → 1 from Gimpo's clouds to the Arctic's sea ice and aurora.
    const view = (x, y, w, h, p, night, now, k) => {
      sky(x, y, w, h, night);
      aurora(x, y, w, h * 0.9, (p - 0.35) * 1.6, now);
      const hy = y + h * 0.58;
      if (p > 0.3) { // Siberia and Lapland under snow: dark spruce, a frozen river winding through
        const gd = g.createLinearGradient(0, hy, 0, y + h);
        gd.addColorStop(0, `rgb(${mix(200, 90, night)},${mix(214, 110, night)},${mix(230, 150, night)})`); gd.addColorStop(1, `rgb(${mix(238, 150, night)},${mix(244, 170, night)},${mix(250, 205, night)})`);
        g.fillStyle = gd; g.fillRect(x, hy, w, y + h - hy);
        g.strokeStyle = `rgba(${mix(170, 110, night)},${mix(205, 150, night)},${mix(235, 200, night)},0.9)`; g.lineWidth = h * 0.03;
        g.beginPath();
        for (let i = 0; i <= 20; i++) { const f = i / 20, py = hy + f * f * (y + h - hy); const px = x + w * (0.5 + Math.sin(f * 5 + k * 9) * 0.25 * (0.3 + f)); i ? g.lineTo(px, py) : g.moveTo(px, py); }
        g.stroke();
        g.fillStyle = `rgb(${mix(40, 18, night)},${mix(70, 40, night)},${mix(58, 45, night)})`;
        for (const [fx, fy, fs] of floes) {
          const fx2 = x + (((fx - k * 2.2 * (0.4 + fy)) % 1 + 1) % 1) * w * 1.2 - w * 0.1, fy2 = hy + fy * fy * (y + h - hy), th = fs * h * (0.02 + fy * 0.07);
          for (let j = 0; j < 3; j++) { const tx = fx2 + j * th * 0.7; g.beginPath(); g.moveTo(tx - th * 0.3, fy2); g.lineTo(tx, fy2 - th); g.lineTo(tx + th * 0.3, fy2); g.fill(); }
        }
      }
      cloudLayer(x, y + h * 0.25, w, h * 0.9, k * 1.8, night, Math.max(0, Math.min(1, (0.55 - p) * 2.2)));
    };
    const cabin = (W, H, p, night, now, k) => {
      const wall = g.createLinearGradient(0, 0, 0, H);
      wall.addColorStop(0, '#cfc9bf'); wall.addColorStop(0.5, '#e8e3da'); wall.addColorStop(1, '#bdb6ab');
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      const ww = Math.min(W * 0.3, H * 0.42), wh = ww * 1.35, wy = H * 0.42 - wh / 2;
      for (const cx of W < H ? [W * 0.5] : [W * 0.3, W * 0.7]) {
        const wx = cx - ww / 2;
        g.save(); g.beginPath(); g.roundRect(wx, wy, ww, wh, ww * 0.42); g.clip();
        view(wx, wy, ww, wh, p, night, now, k);
        g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(wx, wy, ww * 0.25, wh); // glare
        g.restore();
        g.lineWidth = ww * 0.08; g.strokeStyle = '#f4f1ea'; g.beginPath(); g.roundRect(wx, wy, ww, wh, ww * 0.42); g.stroke();
        g.lineWidth = 2; g.strokeStyle = '#a49c8f'; g.beginPath(); g.roundRect(wx - ww * 0.06, wy - ww * 0.06, ww * 1.12, wh + ww * 0.12, ww * 0.46); g.stroke();
        g.fillStyle = '#d8d2c8'; g.fillRect(wx + ww * 0.1, wy - ww * 0.12, ww * 0.8, ww * 0.07); // the blind, pulled up
      }
      for (const sx of [0.12, 0.5, 0.88]) { // seat backs, a MODU AIR headrest cover each
        const x = W * sx, sw = Math.min(W * 0.3, H * 0.5);
        g.fillStyle = '#2f5f9e'; g.beginPath(); g.roundRect(x - sw / 2, H * 0.78, sw, H * 0.4, sw * 0.18); g.fill();
        g.fillStyle = '#f7f8fa'; g.beginPath(); g.roundRect(x - sw * 0.3, H * 0.81, sw * 0.6, H * 0.07, 8); g.fill();
        g.fillStyle = '#2f8fe0'; g.font = `900 ${Math.round(H * 0.03)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MODU AIR', x, H * 0.845);
      }
      g.textBaseline = 'alphabetic';
    };
    const draw = (now) => {
      if (ended) return;
      const k = Math.min(1, (now - t0) / DUR), W = (cv.width = cv.clientWidth), H = (cv.height = cv.clientHeight);
      const go = back ? 1 - k : k; // how far north we are: 0 Gimpo, 1 the North Pole
      const night = 0.25 + go * 0.75;
      const A = 0.27, B = 0.73;
      if (k < A) outside(W, H, k / A, false, back, night, now);
      else if (k < B) cabin(W, H, back ? 1 - (k - A) / (B - A) : (k - A) / (B - A), night, now, k);
      else outside(W, H, (k - B) / (1 - B), true, !back, night, now);
      const edge = Math.min(Math.abs(k - A), Math.abs(k - B)); // a quick dip to black between the scenes
      if (edge < 0.04) { g.fillStyle = `rgba(0,0,0,${1 - edge / 0.04})`; g.fillRect(0, 0, W, H); }
      if (k >= 1) { end(); return; }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  // A log in the fire popping: a few milliseconds of noise through a band-pass.
  function crackle(loud) {
    const sfx = game.sfx, c = sfx?.on !== false && sfx?._ctx?.();
    if (!c || loud <= 0.02) return;
    const n = Math.floor(c.sampleRate * 0.03), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
    const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 2600; bp.Q.value = 0.9;
    g.gain.value = 0.22 * loud;
    src.connect(bp).connect(g).connect(c.destination);
    src.start();
  }

  // ---- the desk ----
  // The boarding pass (Yozi 12-23: "티켓 이미지도 진짜 비행기 티켓처럼"): shown when
  // you buy it and again at the counter. Seat from your name, so it stays the same.
  function showPass() {
    closePanel();
    const name = (game.myName?.() || 'GUEST').toUpperCase().slice(0, 18);
    let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    const seat = `${10 + (h % 24)}${'AF'[(h >> 5) % 2]}`; // (always a window: A or F)
    const d = new Date(Date.now() + 9 * 3600e3), date = `${String(d.getUTCDate()).padStart(2, '0')} ${['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getUTCMonth()]}`;
    const box = el('div', 'arc-pass');
    const field = (k, v) => { const f = el('div'); f.append(el('small', null, k), document.createTextNode(v)); return f; };
    const main = el('div', 'main'), stub = el('div', 'stub');
    const top = el('div', 'top'); top.append(el('i', null, '✈ MODU AIR'), el('small', null, 'BOARDING PASS · ' + L(ARCTIC_TEXT.passWord)));
    const route = el('div', 'route');
    const end = (code, city) => { const e = el('div'); e.append(el('b', null, code), el('span', null, city)); return e; };
    route.append(end('GMP', L(ARCTIC_TEXT.fromCity)), el('div', 'pl', '✈'), end('RVN', L(ARCTIC_TEXT.toCity)));
    const f = el('div', 'f');
    f.append(field('PASSENGER', name), field('FLIGHT', 'MA 1225'), field('DATE', date), field('GATE', 'N1'), field('SEAT', seat), field('CLASS', 'SANTA'));
    f.firstChild.style.gridColumn = '1 / -1';
    main.append(top, route, f, el('div', 'bars'));
    const st = el('div', 'top'); st.append(el('i', null, 'MODU AIR'));
    const si = el('div', 'in');
    si.append(field('FROM', 'GMP'), field('TO', 'RVN'), field('SEAT', seat), field('RETURN', 'MA 1226'));
    stub.append(st, si, el('div', 'bars'));
    const note = el('div', 'note', L(ARCTIC_TEXT.pass));
    const ok = el('button', null, 'OK'); ok.onclick = closePanel; note.append(ok);
    box.append(main, stub, note);
    box.addEventListener('pointerdown', (e) => { if (e.target === box) closePanel(); });
    document.body.append(box);
    S.panel = box;
  }
  function buyTicket() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    if (hasTicket()) { toast(L(ARCTIC_TEXT.have)); return; }
    if (!game.wallet.spend(TICKET, { name: ARCTIC_TEXT.ticketNote })) return; // (asks first: game/spend-ask.js)
    setTicket(true);
    game.sfx?.pop?.();
    game.refresh?.();
    showPass();
  }
  function board() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    if (!hasTicket()) { toast(L(ARCTIC_TEXT.noTicket)); return; }
    closePanel();
    setTicket(false); // (the flight back is in it)
    fly(false, () => game.enterInner(ARCTIC_STORE), () => { if (!S.welcomed) { S.welcomed = true; toast(L(ARCTIC_TEXT.welcome), 9000); } });
  }
  function flyBack() {
    const kept = bucket.size;
    fly(true, () => { stopFishing(true); game.backToPark(); },
      () => { if (kept) toast(fmt(L(ARCTIC_TEXT.backKept), { n: kept }), 7000); });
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
    const big = el('div', 'arc-big' + (k.rarity >= 4 ? ' r' + k.rarity : '')); big.append(laplandFishIcon(k.id, 220, 110));
    const kids = [big, el('div', 'arc-stars', stars(k.rarity))];
    const fresh = book.add(k.id);
    const h = el('p', null, L(k.how)); if (fresh) h.append(el('span', 'arc-new', L(ARCTIC_TEXT.fresh)));
    kids.push(h, el('p', null, L(k.fact)));
    if (bucket.add(k.id)) {
      kids.push(el('p', null, fmt(L(ARCTIC_TEXT.price), { name: localName(k.name, getLanguage()), won: won(sellPrice(k)) })),
        el('p', 'arc-only', L(ARCTIC_TEXT.bookOnly) + '\n' + fmt(L(ARCTIC_TEXT.bucketed), { n: bucket.size, max: BUCKET_MAX, won: won(bucket.value) })));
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
    for (const f of LAPLAND_FISH) {
      const n = bucket.count(f.id), c = el('div', 'arc-card' + (n ? '' : ' no'));
      const txt = el('div');
      txt.append(el('b', null, `${localName(f.name, getLanguage())}  ${stars(f.rarity)}  ×${n}`), el('small', null, `🪙 ${won(sellPrice(f))}`));
      const pic = el('div', 'e'); pic.append(laplandFishIcon(f.id, 64, 34)); c.append(pic, txt);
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
    const r = await game.career.begin('wrap', 'Rovaniemi');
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
        ? { key: 'arctic-pass', label: '🎫 ' + L(ARCTIC_TEXT.seePass), run: showPass }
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
      // The campfire: it crackles as you come near; sit down and rest under the aurora.
      const F = room.arctic.fire, df = Math.hypot(p.x - F.x, p.z - F.z);
      if (df < 10 && (S.crackle = (S.crackle ?? 0) - dt) <= 0) { S.crackle = 0.06 + Math.random() * Math.random() * 0.7; crackle((1 - df / 10) * (0.4 + Math.random() * 0.6)); }
      const rest = !!game.seated?.campfire;
      if (rest && !S.resting) toast(L(ARCTIC_TEXT.rest), 6000);
      S.resting = rest;
    },
    // Out of the North Pole (a taxi, the map): the people's labels go.
    hideLabels() { for (const o of S.npcs || []) { o.n.tag.style.display = 'none'; if (o.n.bubble) o.n.bubble.style.display = 'none'; } stopFishing(true); closePanel(); },
    // For tests: skip the waiting.
    _test: { kind: (id) => ARCTIC_KINDS.find((k) => k.id === id), buyTicket, board, flyBack, pull, startFishing, state: S, hasTicket, landed, startWrap, wrapOne, finishWrap },
  };
}
