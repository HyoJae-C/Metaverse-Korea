// The Rovaniemi special (Yozi 2026-12-23; first a made-up North Pole, then
// Santa Claus Village in Rovaniemi, Finland), until 31 December, 20:00 KST.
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
// Downloaded at the MODU AIR desk or the first time the Rovaniemi Book is opened.
import * as THREE from 'three';
import { L, fmt } from '../ui/pocha-ui.js';
import { planeGeometry } from './gimpo-site.js';
import { auroraTexture, SLEIGH_SPEED } from '../core/arctic-site.js';
import { createBorder } from './arctic-border.js';
import { createFlight } from './arctic-flight.js';
import { getLanguage, localName, t } from '../core/i18n.js';
import { TANKS, blockedBy } from '../core/fish-tank.js';
import { ARCTIC_LAYOUT } from '../core/arctic-site.js';
import { showBubble } from '../core/players.js';
import { laplandFishIcon } from '../core/lapland-fish-art.js';
import { IceFishingUI, iceFish } from './arctic-fishing.js';
import { neighbours, tickNeighbours } from './elf-neighbours.js';
import { createHusky, MUSHER_LINES } from './arctic-husky.js';
import { createBath, BATH_TEXT, MASTER_LINES, GUARD_LINES } from './arctic-bath.js';
import { santaAt, santaSpot, HO, FLIGHT } from '../core/arctic-santa.js';
import { auroraAt, CALL } from '../core/aurora.js';
import { createElk, ELK_TEXT, NURSE_LINES, DOCTOR_LINES } from './arctic-elk.js';
import { entryTalk } from './arctic-entry.js';
import { villageMap, MAP_TITLE } from './arctic-map.js';
import {
  TICKET, ARCTIC_KINDS, LAPLAND_FISH, ArcticBook, ArcticBucket, sellPrice, ARCTIC_BAIT, SANTA_END, arcticOpen,
} from '../core/arctic.js';
import { WRAP_FACES, ROUND_SEC, scoreOf } from '../core/match3.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
export const ARCTIC_TEXT = {
  returning: N('Back to Rovaniemi…', '로바니에미로 돌아가는 중…', 'ロヴァニエミに戻っています…', '正在回到罗瓦涅米……'),
  buy: N('Buy a round-trip ticket to Rovaniemi', '로바니에미 왕복 항공권 사기', 'ロヴァニエミ往復航空券を買う', '购买罗瓦涅米往返机票'),
  ticketNote: N('MODU AIR Rovaniemi round trip', '모두에어 로바니에미 왕복 항공권', 'MODU AIR ロヴァニエミ往復', 'MODU AIR 罗瓦涅米往返'),
  have: N('🎫 You have your boarding pass. Follow the blue line: security, passport control, gate N1.', '🎫 탑승권이 있어요. 파란 선을 따라 보안검색 → 출국심사 → N1 탑승구로 가세요.', '🎫 搭乗券を持っています。青い線に沿って保安検査→出国審査→N1ゲートへ。', '🎫 你有登机牌了。沿蓝线走：安检→出境审查→N1登机口。'),
  pass: N('Next: ② security, ③ passport control, ④ gate N1, along the blue line. The flight back is included.', '다음은 파란 선을 따라 ② 보안검색 ③ 출국심사 ④ N1 탑승구예요. 돌아오는 편도 포함이에요.', '次は青い線に沿って②保安検査③出国審査④N1ゲート。帰りの便も込み。', '接下来沿蓝线：②安检③出境审查④N1登机口。含返程。'),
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
  welcome: N('❄️ Welcome to Santa Claus Village, Rovaniemi, Finland! Race a husky sled in the east, sit in the sauna and jump into the ice hole in the west, fish, and visit Santa\'s house. Look up when the northern lights are called! Open until 31 December, 20:00 Korea time.', '❄️ 핀란드 로바니에미 산타 마을에 온 걸 환영해요! 동쪽에선 허스키 썰매 경주, 서쪽에선 사우나에서 데우고 얼음 구멍에 풍덩! 얼음낚시도 하고 산타의 집에도 가 보세요. 오로라가 온다고 하면 하늘을 봐요! 12월 31일 저녁 8시(한국 시간)까지 열려요.', '❄️ フィンランド・ロヴァニエミのサンタクロース村へようこそ！東はハスキーぞりレース、西はサウナで温まって氷の穴へドボン！氷上釣りやサンタの家も。オーロラの知らせが来たら空を見て！12月31日20時（韓国時間）まで。', '❄️ 欢迎来到芬兰罗瓦涅米圣诞老人村！东边有哈士奇雪橇比赛，西边可以蒸桑拿再跳进冰洞！还能冰钓、去圣诞老人的家看看。听到极光来了就抬头看天！开放到12月31日20:00（韩国时间）。'),
  finStamp: N('Get your Finnish stamp', '핀란드 입국 도장 받기', 'フィンランドの入国スタンプをもらう', '盖芬兰入境章'),
  finFirst: N('🛂 First, passport control: the elf at the desk stamps you into Finland.', '🛂 먼저 입국심사! 데스크의 엘프에게 도장을 받으면 문이 열려요.', '🛂 まずは入国審査！カウンターのエルフにスタンプをもらうとゲートが開きます。', '🛂 先办入境！找柜台的精灵盖章，门就会打开。'),
  finCheck: N('Passport control', '입국심사 받기', '入国審査を受ける', '接受入境审查'),
  finSecond: N('🛂 First, passport control. Your Finnish stamp from last time is still good.', '🛂 먼저 입국심사! 도장은 지난번에 받은 걸로 충분해요.', '🛂 まずは入国審査！スタンプは前回のもので大丈夫です。', '🛂 先办入境！上次盖的章仍然有效。'),
  finHello: N('Tervetuloa! Here for Santa? Good answer.', '떼르베뚤로아! 산타 보러 왔죠? 좋은 대답이에요.', 'テルヴェトゥロア！サンタに会いに？いい答えです。', 'Tervetuloa！来看圣诞老人的吧？答得好。'),
  finGo: N('Welcome to Finland! The village is through the front door.', '핀란드에 온 걸 환영해요! 앞문으로 나가면 산타 마을이에요.', 'フィンランドへようこそ！正面のドアを出るとサンタ村です。', '欢迎来到芬兰！走出正门就是圣诞老人村。'),
  borderElf: N('Border elf', '입국 심사 엘프', '入国審査のエルフ', '边检精灵'),
  back: N('Fly back to Gimpo', '김포로 돌아가기', '金浦へ帰る', '飞回金浦'),
  backKept: N('🪣 Your Rovaniemi bucket comes home with you ({n}): put them in a fish tank, or sell them next time in Rovaniemi.', '🪣 로바니에미 양동이({n}마리)는 그대로 가져가요. 집 어항에 넣거나 다음에 로바니에미에서 팔아요.', '🪣 ロヴァニエミのバケツ（{n}匹）は持ち帰ります。水槽に入れるか、次にロヴァニエミで売ってね。', '🪣 罗瓦涅米桶（{n}条）随你回家：放进鱼缸，或下次在罗瓦涅米卖掉。'),
  rest: N('🔥 Resting by the fire. The logs crackle under a sky full of stars. The best seat when the aurora comes.', '🔥 모닥불 앞에서 쉬는 중. 장작이 타닥타닥, 하늘엔 별이 가득. 오로라가 뜨면 여기가 명당이에요.', '🔥 たき火でひと休み。満天の星の下、薪がパチパチ。オーロラが出たらここが特等席。', '🔥 在篝火旁休息。木柴噼啪作响，满天繁星。极光出现时这里是最佳座位。'),
  auroraCall: N('🌌 Revontulet! The northern lights are coming. Look up!', '🌌 "레본툴레트!" 오로라가 와요. 하늘을 봐요!', '🌌「レヴォントゥレット！」オーロラが来るよ。空を見て！', '🌌 "Revontulet！"极光要来了，快抬头看！'),
  santaSay: N('🎅 Ho ho ho! Merry Christmas!', '🎅 호호호호! 메리 크리스마스!', '🎅 ホッホッホー！メリークリスマス！', '🎅 吼吼吼！圣诞快乐！'),
  santaLook: N('Look, Santa! He came all the way from Seoul to say hello.', '저기 봐요, 산타 할아버지! 서울에 계시다가 인사하러 오셨어요.', '見て、サンタさん！ソウルからあいさつに来てくれたんだ。', '快看，圣诞老人！他从首尔赶来打招呼了。'),
  auroraSay: N('Revontulet! In Finnish: fox fires!', '레본툴레트! 핀란드 말로 "여우 불"이에요!', 'レヴォントゥレット！フィンランド語で「狐火」！', 'Revontulet！芬兰语是"狐火"！'),
  souvenirs: N('Souvenir shop', '기념품 가게', 'おみやげ屋', '纪念品店'),
  souvenirHow: N('Only sold here in Rovaniemi, and yours for good. An elf hat like the staff wear, and Lapland knits for the cold.', '여기 로바니에미에서만 팔아요. 한 번 사면 계속 내 것. 직원 엘프들이 쓰는 모자와 추위에 딱인 라플란드 뜨개 소품.', 'ロヴァニエミだけで販売、ずっと使えます。スタッフのエルフと同じ帽子と、寒さにぴったりのラップランドのニット。', '只在罗瓦涅米出售，买了永久拥有。和精灵店员一样的帽子，还有御寒的拉普兰针织品。'),
  buyIt: N('Buy and wear', '사서 쓰기', '買って着ける', '购买并佩戴'),
  tryIt: N('🪞 Try on', '🪞 입어보기', '🪞 試着', '🪞 试穿'),
  tryMore: N('See the others', '다른 것 보기', 'ほかを見る', '看看别的'),
  tryHow: N('How do you look? It goes back on the shelf if you walk out without buying it.', '어때요, 잘 어울려요? 안 사고 나가면 원래 옷으로 돌아가요.', 'どう？買わずに出ると元の服に戻ります。', '怎么样？不买就离开的话会换回原来的衣服。'),
  wearIt: N('Wear', '쓰기', '着ける', '佩戴'),
  takeOff: N('Take off', '벗기', '外す', '摘下'),
  owned: N('Yours', '가지고 있음', '所持', '已拥有'),
  wearing: N('Wearing', '착용 중', '着用中', '佩戴中'),
  titleGot: N('❄️ New title for good: “Crossed the Arctic Circle”. Tap your name tag to wear it.', '❄️ 칭호 「북극권을 넘은 사람」을 받았어요 (영구). 내 이름표를 눌러 달 수 있어요.', '❄️ 称号「北極圏を越えた人」（ずっと）。名札をタップして付けられます。', '❄️ 获得永久称号「越过北极圈的人」。点自己的名牌即可佩戴。'),
  backAsk: N('Your ticket ends when you fly home. To come again you need a new one.', '김포로 돌아가면 이 항공권은 끝나요. 다시 오려면 새로 사야 해요.', '帰ると航空券は終わりです。また来るには新しく買ってね。', '飞回去后机票就用完了，再来需要重新购买。'),
  stay: N('Stay a while', '더 놀기', 'もう少しいる', '再玩一会儿'),
  sleigh: N('Reindeer sleigh ride (free)', '순록 썰매 타기 (무료)', 'トナカイのそり（無料）', '乘驯鹿雪橇（免费）'),
  sleighWait: N('🛷 The sleigh is on its way round. Wait here!', '🛷 썰매가 한 바퀴 돌아오는 중이에요. 여기서 기다려요!', '🛷 そりが回ってきます。ここで待ってね！', '🛷 雪橇正绕回来，在这里等一下！'),
  sleighOn: N('🛷 Off you go! Once round the track. (Stand up to get off.)', '🛷 출발! 트랙을 한 바퀴 돌아요. (일어나면 내려요)', '🛷 出発！トラックを一周。（立つと降ります）', '🛷 出发！绕跑道一圈。（站起来就下车）'),
  sleighOff: N('🦌 Thank you for riding! The reindeer get a lichen snack.', '🦌 타 줘서 고마워요! 순록은 이끼 간식을 받아요.', '🦌 乗ってくれてありがとう！トナカイにはコケのおやつ。', '🦌 谢谢乘坐！驯鹿得到了地衣点心。'),
  cert: N('My Arctic Circle certificate', '북극권 인증서 보기', '北極圏証明書を見る', '查看北极圈证书'),
  certTitle: N('Arctic Circle crossing certificate', '북극권 통과 인증서', '北極圏通過証明書', '北极圈穿越证书'),
  certText: N('This is to certify that {name} has crossed the Arctic Circle at Santa Claus Village, Rovaniemi, Finland.', '{name} 님이 핀란드 로바니에미 산타 마을에서 북극권을 넘었음을 인증합니다.', '{name} さんがフィンランド・ロヴァニエミのサンタクロース村で北極圏を越えたことを証明します。', '兹证明 {name} 在芬兰罗瓦涅米圣诞老人村越过了北极圈。'),
  crossAgain: N('↔ Over the Arctic Circle again!', '↔ 북극권을 또 넘었어요!', '↔ また北極圏を越えた！', '↔ 又越过北极圈了！'),
  postTitle: N('Send a postcard', '엽서 보내기', 'はがきを送る', '寄明信片'),
  postHow: N('Santa Claus Main Post Office stamps every card with its own Arctic Circle postmark. Pick a picture, write a line, and the card is yours to keep or share.', '산타 중앙우체국은 엽서마다 북극권 특별 소인을 찍어 줘요. 그림을 고르고 한 줄 쓰면 엽서가 내 것이 돼요. 저장해서 친구에게 보내요.', 'サンタクロース中央郵便局は、はがきに北極圏の特別消印を押してくれます。絵を選んで一言書けば、保存してシェアできます。', '圣诞老人总邮局会给每张明信片盖上北极圈特别邮戳。选一张图、写一句话，就能保存分享。'),
  cardHint: N('Write something (up to 80 letters)', '한 줄 쓰기 (80자까지)', 'ひとこと（80字まで）', '写一句话（最多80字）'),
  cardSend: N('Stamp it and save', '소인 찍고 저장', '消印を押して保存', '盖邮戳并保存'),
  cardSent: N('📮 Stamped! Your postcard was saved as a picture.', '📮 소인 쾅! 엽서를 그림으로 저장했어요.', '📮 消印ポン！はがきを画像で保存しました。', '📮 盖好邮戳！明信片已存为图片。'),
  fish: N('Ice fishing', '얼음낚시', '氷上釣り', '冰钓'),
  book: N('Rovaniemi Book', '로바니에미 도감', 'ロヴァニエミ図鑑', '罗瓦涅米图鉴'),
  close: N('Close', '닫기', '閉じる', '关闭'),
  stall: N("Elf grandpa's fish shop", '엘프 할아버지 생선 가게', 'エルフのおじいさんの魚屋', '精灵爷爷的鱼摊'),
  grandpa: N('Elf grandpa', '엘프 낚시 할아버지', 'エルフの釣りじいさん', '精灵钓鱼爷爷'),
  mapAir: N('Still in the air! The village map opens after landing.', '아직 하늘 위예요! 착륙하면 마을 지도를 볼 수 있어요.', 'まだ空の上！着陸したら村の地図が見られます。', '还在空中！降落后就能看村庄地图。'),
  office: N("Into Santa's office", '산타 사무실 들어가기', 'サンタのオフィスに入る', '进入圣诞老人办公室'),
  gift: N('Into the souvenir shop', '기념품 가게 들어가기', 'おみやげ屋に入る', '进入纪念品店'),
  post: N('Into the main post office', '중앙우체국 들어가기', '中央郵便局に入る', '进入中央邮局'),
  bookOpen: N('Look in the great book', '커다란 명단 책 보기', '大きな名簿を見る', '翻看大名册'),
  bookSays: N('{name}: good this year ✓ (Goes to bed a little late, though.)', '{name}: 올해 착하게 지냄 ✓ (조금 늦게 자는 편.)', '{name}：今年いい子でした ✓（ちょっと夜ふかし。）', '{name}：今年很乖 ✓（就是睡得有点晚。）'),
  letters: N('Read a letter to Santa', '산타에게 온 편지 읽기', 'サンタへの手紙を読む', '读一封写给圣诞老人的信'),
  nextLetter: N('Next letter', '다음 편지', '次の手紙', '下一封'),
  elf: N('Elf', '엘프', 'エルフ', '精灵'),
  santa: N('Santa', '산타', 'サンタ', '圣诞老人'),
  sellAll: N('Sell my bucket ({n}) · 🪙 {won}', '양동이 팔기 ({n}마리) · 🪙 {won}', 'バケツを売る（{n}匹）・🪙 {won}', '卖掉桶里的鱼（{n}条）・🪙 {won}'),
  sellNone: N('Your Rovaniemi bucket is empty.', '로바니에미 양동이가 비었어요.', 'ロヴァニエミのバケツは空です。', '罗瓦涅米桶是空的。'),
  sold: N('🐟 Sold {n} fish: 🪙 +{won}', '🐟 {n}마리 팔았어요: 🪙 +{won}', '🐟 {n}匹売った：🪙 +{won}', '🐟 卖了{n}条：🪙 +{won}'),
  ledgerFish: N('Rovaniemi fish sold', '로바니에미 물고기 판매', 'ロヴァニエミの魚の売却', '出售罗瓦涅米鱼'),
  tankFrom: N('Lives in: {t} or bigger', '집 어항: {t}부터', '家の水槽：{t}以上', '家里鱼缸：{t}及以上'),
  backFish: N("🪣 {n} fish in your bucket (🪙 {won}). They don't sell in Seoul: sell them first at the elf grandpa's shop by the lake, or take them home for your fish tank.", '🪣 양동이에 물고기 {n}마리가 있어요 (🪙 {won}). 서울에서는 못 팔아요. 팔 물고기는 호수 옆 엘프 할아버지 가게에서 먼저 팔고, 집 어항에 넣을 물고기는 그대로 가져가요.', '🪣 バケツに魚が{n}匹います（🪙 {won}）。ソウルでは売れません。売る魚は湖のそばのエルフのおじいさんの店で先に売り、水槽に入れる魚はそのまま持ち帰ってね。', '🪣 桶里有{n}条鱼（🪙 {won}）。在首尔卖不了。要卖的先到湖边精灵爷爷的鱼摊卖掉，想放进家里鱼缸的就直接带回去。'),
  onlyHere: N('Rovaniemi fish sell only here, not in Seoul. Take any you want to keep home for your fish tank.', '로바니에미 물고기는 서울에선 못 팔고 여기서만 팔려요. 집 어항에 넣을 건 그대로 가져가요.', 'ロヴァニエミの魚はソウルでは売れず、ここだけ。水槽用はそのまま持ち帰ってね。', '罗瓦涅米鱼在首尔卖不了，只能在这里卖。想放鱼缸的就带回家吧。'),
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
const GIFT_LINES = [
  N('Welcome! Hats, scarves, all knitted while the snow fell.', '어서 와요! 모자도 목도리도 눈 내리는 동안 뜬 거예요.', 'いらっしゃい！帽子もマフラーも雪の間に編みました。', '欢迎！帽子和围巾都是下雪时织的。'),
  N('The elf hat suits everyone. I checked with a mirror.', '엘프 모자는 누구에게나 어울려요. 거울로 확인했어요.', 'エルフの帽子は誰にでも似合うよ。鏡で確かめた。', '精灵帽人人都合适，我照镜子确认过。'),
  N('These are sold only here. Seoul has no such hat!', '여기서만 팔아요. 서울엔 이런 모자 없어요!', 'ここだけの品。ソウルにはないよ！', '只在这里卖，首尔可没有！'),
];
const POST_LINES = [
  N('Every card leaves with the Arctic Circle postmark. Thump!', '모든 엽서에 북극권 소인을 찍어요. 쾅!', 'はがきには全部、北極圏の消印。ドン！', '每张明信片都盖北极圈邮戳。咚！'),
  N('Yellow box: sent today. Red box: we keep it until next Christmas.', '노란 통은 오늘 보내고, 빨간 통은 다음 크리스마스까지 맡아 둬요.', '黄色い箱は今日発送。赤い箱は次のクリスマスまで預かるよ。', '黄箱今天寄，红箱替你留到下个圣诞节。'),
  N('Read a few letters on the wall. Bring a handkerchief.', '벽에 붙은 편지도 읽어 봐요. 손수건 챙기고요.', '壁の手紙も読んでみて。ハンカチを忘れずに。', '看看墙上的信吧，记得带手帕。'),
];
const SORT_LINES = [
  N('Korea, Japan, Brazil… oh, this one just says "To Santa, Snow".', '한국, 일본, 브라질… 어, 이건 그냥 "눈나라 산타에게"라고만 썼네.', '韓国、日本、ブラジル…あれ、これは「雪の国のサンタへ」だけだ。', '韩国、日本、巴西……咦，这封只写了“寄给雪国的圣诞老人”。'),
  N('Every letter gets here in the end. Even without a stamp.', '편지는 결국 다 여기로 와요. 우표가 없어도요.', '手紙は最後には全部ここに着くよ。切手がなくても。', '信最后都会到这里，没贴邮票也一样。'),
];
// Children's letters on the post office's wall (made up for the game).
const LETTERS = [
  N('Dear Santa, my brother broke my crayon, but please give him a present too. — Mina, 6', '산타 할아버지, 동생이 제 크레파스를 부러뜨렸지만 동생한테도 선물 주세요. — 미나, 6살', 'サンタさん、弟がクレヨンを折ったけど、弟にもプレゼントをあげてね。— ミナ、6さい', '圣诞爷爷，弟弟折断了我的蜡笔，不过也请给他礼物。— 米娜，6岁'),
  N('Dear Santa, how do you get in? We live on the 19th floor and have no chimney. — Leo, 7', '산타 할아버지, 어떻게 들어와요? 우리 집은 19층이고 굴뚝이 없어요. — 레오, 7살', 'サンタさん、どうやって入るの？うちは19階で煙突がないよ。— レオ、7さい', '圣诞爷爷，您怎么进来？我家在19楼，没有烟囱。— 里奥，7岁'),
  N('Dear Santa, I do not need a toy. Can Grandma\'s knee stop hurting? — Aino, 8', '산타 할아버지, 장난감은 괜찮아요. 할머니 무릎이 안 아프게 해 주세요. — 아이노, 8살', 'サンタさん、おもちゃはいりません。おばあちゃんのひざが治りますように。— アイノ、8さい', '圣诞爷爷，我不要玩具。能让奶奶的膝盖不疼吗？— 艾诺，8岁'),
  N('Dear Santa, I left carrots for the reindeer. Please do not eat them yourself. — Tom, 5', '산타 할아버지, 당근은 순록 거예요. 할아버지가 드시면 안 돼요. — 톰, 5살', 'サンタさん、にんじんはトナカイのだよ。自分で食べないでね。— トム、5さい', '圣诞爷爷，胡萝卜是给驯鹿的，您别自己吃了。— 汤姆，5岁'),
  N('Dear Santa, I was good about half the time. Half a present is fine. — Jiho, 9', '산타 할아버지, 저는 절반쯤 착했어요. 선물도 절반이면 돼요. — 지호, 9살', 'サンタさん、ぼくは半分くらいいい子でした。プレゼントも半分でいいです。— ジホ、9さい', '圣诞爷爷，我大概有一半时间很乖，礼物给一半就行。— 志浩，9岁'),
  N('Dear Santa, thank you for last year. This year I only wanted to say hello. — Sofia, 10', '산타 할아버지, 작년에 고마웠어요. 올해는 그냥 인사하고 싶었어요. — 소피아, 10살', 'サンタさん、去年はありがとう。今年はあいさつだけ。— ソフィア、10さい', '圣诞爷爷，谢谢您去年的礼物。今年只想跟您问声好。— 索菲亚，10岁'),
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
// The rooms behind the village's other doors (core/arctic-rooms.js).
const roomStore = (door, size, name) => ({ id: 'arctic-' + size, category: 'play', workshop: 'santaroom', size, arcticDoor: door, colors: COLORS, products: [], name, back: N('Back to the village', '마을로 나가기', '村へ出る', '回到村里') });
export const VILLAGE_ROOMS = {
  office: roomStore('office', 'santaoffice', N("Santa's office", '산타 사무실', 'サンタのオフィス', '圣诞老人办公室')),
  gift: roomStore('gift', 'souvenir', ARCTIC_TEXT.souvenirs),
  clinic: roomStore('clinic', 'elfclinic', ELK_TEXT.hospital), // (whoever the giant elk runs down: game/arctic-elk.js)
  sauna: roomStore('sauna', 'elfsauna', BATH_TEXT.sauna),
  post: roomStore('post', 'santapost', N("Santa's main post office", '산타 중앙우체국', 'サンタ中央郵便局', '圣诞老人中央邮局')),
};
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
.arc-panel.map { width: min(96vw, 900px); max-height: 94vh; padding: 14px; }
.arc-map { display: block; margin: 0 auto; max-width: 100%; max-height: calc(94vh - 80px); border-radius: 12px; border: 3px solid #12304f; }
.arc-map-list { display: grid; align-content: start; grid-template-columns: 1fr 1fr; gap: 5px; margin-top: 8px; }
@media (max-height: 559px) and (orientation: landscape) { .arc-map-wrap { display: flex; gap: 10px; align-items: flex-start; } .arc-map-wrap .arc-map { max-width: 56%; margin: 0; } .arc-map-list { flex: 1; margin: 0; max-height: calc(94vh - 80px); overflow-y: auto; } }
.arc-map-list button { display: flex; align-items: center; gap: 7px; min-height: 34px; padding: 3px 8px; border: 2px solid #c3d3ea; border-radius: 10px; background: #fff; color: #12304f; font: inherit; font-size: 13px; font-weight: 800; text-align: left; cursor: pointer; }
.arc-map-list button.on { border-color: #c8102e; background: #ffecee; }
.arc-map-list b { flex: 0 0 22px; height: 22px; border-radius: 50%; background: #c8102e; color: #fff; font-size: 12px; line-height: 22px; text-align: center; }
.arc-return { position: fixed; inset: 0; z-index: 4000; display: grid; place-items: center; background: linear-gradient(#0d1a3c, #5d82b8); color: #fff; font-size: 20px; font-weight: 900; transition: opacity .6s; }
.arc-return.off { opacity: 0; }
.arc-fly { position: fixed; inset: 0; z-index: 4000; cursor: pointer; background: #0a1330; }
.arc-fly canvas { width: 100%; height: 100%; display: block; }
.arc-fly::after { content: ''; position: absolute; inset: 0; background: #000; opacity: var(--dip, 0); pointer-events: none; }
.arc-fly .arc-cap { position: absolute; left: 0; right: 0; top: max(24px, env(safe-area-inset-top)); text-align: center; color: #fff; font-weight: 900; font-size: clamp(18px, 4.4vmin, 30px); text-shadow: 0 2px 6px rgba(0,0,0,.6); }
.arc-fly .arc-skip { position: absolute; right: 16px; bottom: max(16px, env(safe-area-inset-bottom)); color: #fff; opacity: .75; font-weight: 800; font-size: 14px; }
.arc-fly.out { opacity: 0; transition: opacity .45s; }
.arc-panel { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3500; width: min(94vw, 520px); max-height: min(86vh, 720px); overflow-y: auto; padding: 16px; border-radius: 18px; border: 3px solid #12304f; background: linear-gradient(#d9ecfa, #eef6fc); color: #12304f; box-shadow: 0 8px 0 rgba(0,0,0,.3); }
.arc-panel h3 { margin: 0 0 6px; font-size: 20px; }
.arc-panel p { margin: 6px 0; line-height: 1.45; }
.arc-panel .x { position: absolute; right: 10px; top: 8px; border: 0; background: none; font-size: 22px; font-weight: 900; cursor: pointer; color: #12304f; }
.arc-panel .row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.arc-panel .row button { flex: 1 1 auto; font: inherit; font-weight: 900; padding: 10px 14px; border: 3px solid #12304f; border-radius: 999px; background: #ffd84a; color: #12304f; cursor: pointer; box-shadow: 0 3px 0 #12304f; }
.arc-panel .row button.ghost { background: #fff; }
.arc-panel .row.one { margin-top: 6px; gap: 6px; }
.arc-panel .row.one button { flex: 0 1 auto; padding: 6px 12px; min-height: 36px; font-size: 13px; border-width: 2px; box-shadow: 0 2px 0 #12304f; }
.arc-big { text-align: center; line-height: 0; padding: 8px; border-radius: 16px; background: radial-gradient(#ffffff, #d9ecfa); }
.arc-big.r4 { background: radial-gradient(#fffbe8, #f3dfa0); box-shadow: inset 0 0 0 3px #e2a400; }
.arc-big.r5 { position: relative; overflow: hidden; background: radial-gradient(#fff6d0, #f0c860); box-shadow: inset 0 0 0 4px #c98a00, 0 0 18px #ffd84a; }
.arc-big.r5::after { content: ''; position: absolute; inset: 0; background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.75) 50%, transparent 65%); animation: arc-shine 1.8s infinite; }
@keyframes arc-shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
.arc-only { white-space: pre-line; }
.arc-cert { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 3600; width: min(92vw, 520px); padding: 22px 22px 16px; text-align: center; color: #3a2a1a; background: linear-gradient(#fffaf0, #f3e6c8); border: 6px double #b8862e; border-radius: 10px; box-shadow: 0 10px 24px rgba(0,0,0,.4); font-family: Georgia, serif; animation: arc-pass-in .45s cubic-bezier(.2,1.4,.4,1); }
.arc-cert small { letter-spacing: .12em; font-size: 11px; color: #8a6a3a; }
.arc-cert h2 { margin: 6px 0 2px; font-size: clamp(22px, 6vw, 30px); color: #12304f; }
.arc-cert .ko { font-weight: 800; color: #8a1a2a; }
.arc-cert p { line-height: 1.5; margin: 12px 0; }
.arc-cert .lat { font: 800 18px ui-monospace, Menlo, monospace; color: #12304f; letter-spacing: .06em; }
.arc-cert .foot { margin-top: 12px; font-style: italic; }
.arc-cert button { margin-top: 12px; font: 900 15px system-ui, sans-serif; padding: 6px 22px; border: 2px solid #12304f; border-radius: 999px; background: #ffd84a; cursor: pointer; }
.arc-card-img { margin-top: 12px; width: 100%; height: auto; border-radius: 8px; box-shadow: 0 3px 8px rgba(0,0,0,.25); }
.arc-panel textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 8px; border-radius: 10px; border: 2px solid #9cb6cc; resize: none; }

.arc-stars { color: #e2a400; font-size: 20px; text-align: center; letter-spacing: .1em; }
.arc-new { display: inline-block; margin-left: 6px; padding: 2px 8px; border-radius: 999px; background: #c8102e; color: #fff; font-size: 13px; }
.arc-only { font-size: 13px; padding: 8px 10px; border-radius: 12px; background: #fff; border: 2px dashed #2f6fb6; }
.arc-grid { display: grid; gap: 8px; }
.arc-card { display: grid; grid-template-columns: 68px 1fr; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 14px; background: #fff; border: 2px solid #b9d6ee; }
.arc-card .e { text-align: center; line-height: 0; }
.arc-card.buy { grid-template-columns: 52px 1fr auto; }
.arc-card.buy .e { font-size: 38px; line-height: 1; }
.arc-card.buy .row { margin: 0; }
.arc-card.no .e { filter: grayscale(1) brightness(.2); opacity: .5; }
.arc-card b { display: block; }
.arc-order { text-align: center; margin: 10px 0; }
.arc-order small { display: block; margin-top: 6px; font-weight: 800; }
.arc-gift { position: relative; display: inline-grid; place-items: center; width: 96px; height: 96px; border-radius: 16px; border: 3px solid #12304f; font-size: 44px; overflow: hidden; }
.arc-gift i { position: absolute; left: 0; right: 0; top: 42%; height: 14%; border-top: 2px solid rgba(0,0,0,.25); border-bottom: 2px solid rgba(0,0,0,.25); }
.arc-pick { display: flex; gap: 8px; justify-content: center; margin: 8px 0; }
.arc-pick button[aria-label] { width: 84px; height: 60px; }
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
const kstDay = (ms = Date.now()) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10);

// game: { interior (getter), shop, wallet, sfx, $, makeNpc(name, look), labels,
// placeLabels, enterInner(store), backToPark(), refresh(), career (game/career.js) }.
export function createArctic(game) {
  const book = new ArcticBook();
  const bucket = new ArcticBucket();
  const S = { fishing: null, npcs: null, panel: null, hud: null, flying: false, scene: null, welcomed: false };
  const TICKET_KEY = 'mk.arcticticket';
  // '1': bought, not flown yet. 'A<ms>': over there since then. Flying home uses
  // it up; if the page closed (or a friend's visit took you away) meanwhile, the
  // same ticket boards again for a day, so no one pays twice for one trip.
  const TRIP = 24 * 3600e3;
  const ticket = () => { try { return localStorage.getItem(TICKET_KEY) || ''; } catch { return ''; } };
  const flownAt = () => (ticket()[0] === 'A' ? Number(ticket().slice(1)) || 0 : 0);
  const hasTicket = () => ticket() === '1' || Date.now() - flownAt() < TRIP;
  const setTicket = (v) => { try { if (v) localStorage.setItem(TICKET_KEY, v); else localStorage.removeItem(TICKET_KEY); } catch { /* storage blocked */ } };
  // Where I am in the village, for a reload within half an hour (Yozi 12-24: it
  // put you back at Gimpo): { t, x, z, ry, fin (the entry stamp still to come) }.
  const HERE_KEY = 'mkarctic.here', // not "mk.": stays out of the cloud save (another device doesn't start there)
    HERE_FOR = 30 * 60e3;
  let hereAt = 0, wasHere = false;
  const setHere = (v) => { try { if (v) localStorage.setItem(HERE_KEY, JSON.stringify(v)); else localStorage.removeItem(HERE_KEY); } catch { /* storage blocked */ } };
  function keepHere(p, A) { // A: the village itself; else a room behind one of its doors (back in front of it)
    const now = Date.now();
    wasHere = true;
    if (now - hereAt < 1500) return;
    hereAt = now;
    const s = A && !elk.down ? { x: +p.x.toFixed(2), z: +p.z.toFixed(2), ry: +game.me.root.rotation.y.toFixed(2) } : S.lastHere || {};
    if (A) S.lastHere = s;
    setHere({ ...s, t: now, fin: S.finDue ? 1 : 0 });
  }
  // enterDesk(): through MODU AIR's door, unseen under the snow-white cover.
  async function resume(enterDesk) {
    let h = null;
    try { h = JSON.parse(localStorage.getItem(HERE_KEY)); } catch { /* broken */ }
    setHere(null);
    if (!h || !(Date.now() - h.t < HERE_FOR) || !arcticOpen() || !flownAt() || !hasTicket()) return;
    const cover = el('div', 'arc-return', '❄️ ' + L(ARCTIC_TEXT.returning));
    document.body.append(cover);
    const till = async (ok) => { for (let i = 0; i < 300; i++) { if (ok()) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
    try {
      enterDesk();
      if (!(await till(() => game.interior?.airDesk))) return;
      game.enterInner(ARCTIC_STORE);
      if (!(await till(() => game.interior?.arctic))) return;
      S.finDue = !!h.fin;
      S.welcomed = true;
      if (Number.isFinite(h.x) && Number.isFinite(h.z)) { game.me.root.position.set(h.x, 0, h.z); game.me.root.rotation.y = h.ry || 0; if (game.camera) game.camera.yaw = (h.ry || 0) + Math.PI; }
    } finally { cover.classList.add('off'); setTimeout(() => cover.remove(), 700); }
  }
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

  const showBook = (fresh = null) => game.showFishBook(true, fresh); // an appendix of the fish book (game/arctic-book.js)

  // ---- the flight ----
  // In 3D (Yozi 12-23 "비행기 날아가는 거 3D 안 되나"), tap to skip, its own
  // small renderer, thrown away after: take-off from Gimpo's runway at dusk
  // (the city's lights), above the clouds with the camera going round the
  // plane while the night and the aurora come up, the landing on
  // Rovaniemi's snowy runway between the spruce (the village's lights). Back:
  // the other way round. Shown in two parts with the cabin (game/arctic-flight.js)
  // between them: `from`..`to` of the whole, in `ms`. mid() runs at once (the room builds under the
  // cover); done() after the last frame.
  function fly(back, mid, done, { from = 0, to = 1, ms = 8000 } = {}) {
    if (S.flying) return;
    S.flying = true;
    const wrap = el('div', 'arc-fly');
    const cv = el('canvas');
    wrap.append(cv, el('div', 'arc-cap', L(back ? ARCTIC_TEXT.flyBack : ARCTIC_TEXT.flyOut)), el('div', 'arc-skip', L(ARCTIC_TEXT.skip)));
    document.body.append(wrap);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch { renderer = null; }
    const DUR = renderer ? ms : 600, t0 = performance.now();
    const R = Math.random, disposers = [];
    const track = (o) => { o.traverse?.((m) => { if (m.geometry) disposers.push(m.geometry); if (m.material) disposers.push(m.material); }); return o; };
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 1, 6000);
    const hemi = new THREE.HemisphereLight(0xdfe8ff, 0x404858, 1.6), sun = new THREE.DirectionalLight(0xffe2c0, 1.2);
    sun.position.set(-300, 400, 200);
    scene.add(hemi, sun);
    scene.fog = new THREE.Fog(0x000000, 900, 4000);
    // The plane: Gimpo's MODU AIR plane (game/gimpo-site.js), nose to +z.
    const pg = planeGeometry({ len: 22.3, span: 17.9, h: 5.9 });
    const plane = new THREE.Group();
    for (const [g, c] of [[pg.white, '#f7f8fa'], [pg.color, '#2f8fe0'], [pg.dark, '#273038']]) plane.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c })));
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4a4a' })), navG = navR.clone();
    navG.material = new THREE.MeshBasicMaterial({ color: '#4aff7a' });
    navR.position.set(-8.9, 1.5, -2.6); navG.position.set(8.9, 1.5, -2.6);
    plane.add(navR, navG);
    scene.add(track(plane));
    const lights = (pts, color, size) => { // a cloud of glowing points
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      return new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, fog: false }));
    };
    // A runway: the strip, its centre marks and its edge lights.
    const runway = (arctic) => {
      const g = new THREE.Group();
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: arctic ? '#dfe8f2' : '#3a4250' }));
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(45, 2400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: arctic ? '#a8b6c6' : '#22262e' }));
      strip.position.y = 0.05;
      g.add(ground, strip);
      const marks = [], edge = [];
      for (let z = -1150; z <= 1150; z += 40) { marks.push(z); edge.push(-23, 0.6, z, 23, 0.6, z); }
      const mk = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2f4f6' }), marks.length), m4 = new THREE.Matrix4();
      marks.forEach((z, i) => mk.setMatrixAt(i, m4.makeTranslation(0, 0.08, z)));
      g.add(mk, lights(edge, arctic ? '#6ab8ff' : '#ffd27a', 3));
      const far = [];
      if (arctic) { // spruce all round, the village's warm lights off to one side
        const n = 700, cone = new THREE.ConeGeometry(4, 14, 6); cone.translate(0, 7, 0);
        const im = new THREE.InstancedMesh(cone, new THREE.MeshLambertMaterial({ color: '#1d3a2e' }), n);
        let k = 0;
        while (k < n) { const x = (R() - 0.5) * 2400, z = (R() - 0.5) * 3000; if (Math.abs(x) < 70) continue; const s = 0.7 + R() * 0.8; im.setMatrixAt(k++, m4.makeScale(s, s, s).setPosition(x, 0, z)); }
        g.add(im);
        for (let i = 0; i < 160; i++) far.push(-160 - R() * 160, 1 + R() * 4, 300 + R() * 300);
        g.add(lights(far, '#ffcf80', 3));
      } else { // the city: thousands of warm and white lights
        for (let i = 0; i < 4000; i++) { const x = (R() - 0.5) * 4000, z = (R() - 0.5) * 4000; if (Math.abs(x) < 120 && Math.abs(z) < 1300) continue; far.push(x, 1, z); }
        g.add(lights(far, '#ffd9a0', 2));
      }
      return track(g);
    };
    const start = runway(back), end = runway(!back);
    scene.add(start, end);
    // Above the clouds: a field of soft puffs, the stars, the aurora.
    const sky = new THREE.Group();
    const puff = new THREE.SphereGeometry(1, 16, 10), pm = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#4a5468' });
    const clouds = new THREE.InstancedMesh(puff, pm, 520), m4 = new THREE.Matrix4();
    for (let c = 0; c < 104; c++) { // a cloud: five round puffs together, flat underneath
      const cx = (R() - 0.5) * 1800, cz = (R() - 0.15) * 3400, s0 = 24 + R() * 30;
      for (let j = 0; j < 5; j++) { const s = s0 * (0.6 + R() * 0.5); clouds.setMatrixAt(c * 5 + j, m4.makeScale(s * 1.3, s * 0.55, s).setPosition(cx + (j - 2) * s0 * 0.7, -30 + R() * 8, cz + (R() - 0.5) * s0)); }
    }
    sky.add(clouds);
    const starPts = [];
    for (let i = 0; i < 800; i++) { const a = R() * Math.PI * 2, e = 0.05 + R() * 1.4, r = 3000; starPts.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const stars = lights(starPts, '#ffffff', 1.6); stars.material.transparent = true;
    const auroraMat = new THREE.MeshBasicMaterial({ map: auroraTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const bands = [[-400, 520, 1800, 0.3], [300, 600, 2000, -0.2], [0, 480, 1500, 0.1]].map(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1600, 420), auroraMat); m.position.set(x, y, z); m.rotation.y = r; return m; });
    const aurora = new THREE.Group(); aurora.add(...bands);
    scene.add(track(sky), track(stars), track(aurora));
    const dusk = new THREE.Color('#f2a27a'), twilight = new THREE.Color('#4a3f78'), night = new THREE.Color('#0a1330'), bg = new THREE.Color();
    let ended = false;
    const end_ = () => {
      if (ended) return;
      ended = true;
      wrap.classList.add('out');
      setTimeout(() => {
        wrap.remove(); S.flying = false;
        for (const d of disposers) d.dispose?.();
        renderer?.dispose(); renderer?.forceContextLoss?.();
        done?.();
      }, 450);
    };
    wrap.addEventListener('pointerdown', end_);
    try { mid?.(); } catch (e) { console.warn('arctic', e); }
    const ease = (x) => x * x * (3 - 2 * x);
    const draw = (now) => {
      if (ended) return;
      const u = Math.min(1, (now - t0) / DUR), k = from + (to - from) * u;
      if (!renderer) { if (u >= 1) end_(); else requestAnimationFrame(draw); return; }
      const W = cv.clientWidth, H = cv.clientHeight;
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.setSize(W, H, false);
      camera.aspect = W / H; camera.updateProjectionMatrix();
      const go = back ? 1 - k : k; // 0 Gimpo, 1 Rovaniemi
      const n = Math.min(1, Math.max(0, 0.1 + go * 1.3));
      if (n < 0.5) bg.copy(dusk).lerp(twilight, n * 2); else bg.copy(twilight).lerp(night, n * 2 - 1);
      scene.background = bg; scene.fog.color.copy(bg);
      hemi.intensity = 1.6 - n * 0.9; sun.intensity = 1.2 * (1 - n);
      stars.material.opacity = n; auroraMat.opacity = Math.min(0.6, Math.max(0, n - 0.3) * 1.5);
      const A = 0.28, B = 0.72;
      start.visible = k < A; end.visible = k >= B; sky.visible = k >= A && k < B;
      if (k < A) { // take-off: roll, lift off, climb away
        const q = k / A, z = -300 + ease(q) * 700, y = q < 0.45 ? 0 : Math.pow((q - 0.45) / 0.55, 2) * 120;
        plane.position.set(0, y, z); plane.rotation.set(-(q < 0.45 ? 0 : 0.22), 0, 0);
        aurora.position.set(0, -300, z - 800);
        camera.position.set(20, y + 6, z - 34); camera.lookAt(0, y + 3, z + 6);
      } else if (k < B) { // above the clouds: the camera goes round
        const q = (k - A) / (B - A), z = q * 1200;
        plane.position.set(0, 60 + Math.sin(q * 6) * 2, z); plane.rotation.set(0, 0, Math.sin(q * 4) * 0.08);
        aurora.position.set(0, 0, 0);
        const a = -0.9 + q * 2.6, r = 46;
        camera.position.set(Math.sin(a) * r, 64 + Math.sin(q * 3) * 6, z + Math.cos(a) * r - 6); camera.lookAt(0, 61, z + 4);
      } else { // landing: come down onto the runway, touch down
        const q = (k - B) / (1 - B), z = -700 + ease(Math.min(1, q * 1.1)) * 760, y = Math.max(0, 110 * Math.pow(1 - Math.min(1, q * 1.25), 1.6));
        plane.position.set(0, y, z); plane.rotation.set(y > 0.5 ? 0.06 : 0, 0, 0);
        camera.position.set(-24, y * 0.7 + 5, z + 44); camera.lookAt(0, y + 2, z);
        aurora.position.set(0, 60, z - 2700);
      }
      navR.visible = navG.visible = Math.floor(now / 500) % 2 === 0;
      renderer.render(scene, camera);
      const edge = Math.min(Math.abs(k - A), Math.abs(k - B)); // a quick dip to black between the scenes
      wrap.style.setProperty('--dip', edge < 0.03 ? String(1 - edge / 0.03) : '0');
      if (u >= 1) { end_(); return; }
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
  // Security, passport control and the stamps (game/arctic-border.js). A trip
  // already begun is through both (the same ticket boards again).
  const border = createBorder({ el, toast, sfx: game.sfx, labels: game.labels, makeNpc: game.makeNpc, placeLabels: game.placeLabels, renderer: game.renderer, look: game.look, myName: game.myName, bagIcons: game.bagIcons, refresh: game.refresh,
    hasTicket, begun: () => ticket() !== '1' && hasTicket(), show: (node) => { closePanel(); document.body.append(node); S.panel = node; }, close: closePanel });
  function buyTicket() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    if (hasTicket()) { toast(L(ARCTIC_TEXT.have)); return; }
    if (!game.wallet.spend(TICKET, { name: ARCTIC_TEXT.ticketNote })) return; // (asks first: game/spend-ask.js)
    setTicket('1');
    border.reset();
    game.sfx?.pop?.();
    game.refresh?.();
    showPass();
  }
  function board() {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    if (!hasTicket()) { toast(L(ARCTIC_TEXT.noTicket)); return; }
    if (!border.cleared()) { border.next(); return; }
    closePanel();
    const again = !!flownAt() && ticket() !== '1';
    if (!flownAt() || ticket() === '1') setTicket('A' + Date.now()); // (the flight back is in it)
    S.again = again;
    flight.board(false);
  }
  // The room's own Exit button: from the café onto the ice, from the village by plane (asked first).
  function exit() {
    const room = game.interior;
    if (S.flying) return true;
    if (room?.airCabin) { flight.exit(); return true; }
    if (elk.held() || husky.exit() || bath.exit()) return true;
    if (room?.store?.arcticDoor) { game.backToPark(); return true; }
    if (!room?.arctic) return false;
    askBack();
    return true;
  }
  // Fish left in the bucket are told about first: they sell only here.
  function askBack() {
    panel('✈️ ' + L(ARCTIC_TEXT.back), el('p', null, L(ARCTIC_TEXT.backAsk)), ...(bucket.size ? [el('p', null, fmt(L(ARCTIC_TEXT.backFish), { n: bucket.size, won: won(bucket.value) }))] : []),
      row(btn('✈️ ' + L(ARCTIC_TEXT.back), () => { closePanel(); flyBack(); }), btn(L(ARCTIC_TEXT.stay), closePanel, true)));
  }
  const leave = () => (bucket.size ? askBack() : flyBack());
  function flyBack() {
    if (S.flying) return;
    if (S.finDue) { S.finDue = false; border.stamp('fin'); }
    stopFishing();
    flight.board(true);
  }
  // The cabin between the two (game/arctic-flight.js): friends aboard fly together.
  const flight = createFlight({ el, toast, sfx: game.sfx, labels: game.labels, makeNpc: game.makeNpc, placeLabels: game.placeLabels, fly, flying: () => S.flying, peopleHere: game.peopleHere, myId: game.myId, cam: game.camera, serve: game.serve, colors: COLORS,
    room: () => game.interior, seated: () => game.seated, sitDown: game.sitDown, enter: game.enterInner, swap: game.swapInner, offPlane: game.backToPark, village: ARCTIC_STORE,
    arrived(back) {
      if (back) { setTicket(false); border.arrive(); if (bucket.size) toast(fmt(L(ARCTIC_TEXT.backKept), { n: bucket.size }), 7000); return; }
      if (game.camera) Object.assign(game.camera, { yaw: 0.35, pitch: 0.24, dist: 6.5 }); // the border desk ahead, the village through the door
      S.finDue = !S.again; // (the Finnish stamp at the border desk: the doors stay shut until then)
      if (S.finDue) toast(L(border.stamped('fin') ? ARCTIC_TEXT.finSecond : ARCTIC_TEXT.finFirst), 8000); else welcome();
    } });


  // ---- fishing ----
  const nearHole = (p) => (game.interior?.arctic?.holes || []).find((h) => Math.hypot(p.x - h.x, p.z - h.z) < 1.5) || null;
  // The Han River's own fishing panel, with this village's fish (game/arctic-fishing.js).
  const ice = new IceFishingUI({
    bucket, book, rod: game.rod, show: game.fishShow, openBook: showBook,
    bait: { left: () => baitState().left, use: () => { const bs = baitState(); if (bs.left > 0) { bs.left -= 1; saveBait(bs); } } },
    onCatch: (f) => { game.showCatch(f); game.fishLanded(f, ice.state === 'auto'); game.refresh?.(); }, // (XP and the week's fishing titles, as at the Han River)
    onClose: () => game.refresh?.(),
  });
  function startFishing(hole, p) {
    closePanel();
    // At the hole's edge, facing it: the line goes straight down.
    const dx = p.x - hole.x, dz = p.z - hole.z, d = Math.hypot(dx, dz) || 1, m = game.me.root;
    m.position.x = hole.x + (d < 0.1 ? 0 : dx / d) * 1.4; m.position.z = hole.z + (d < 0.1 ? 1 : dz / d) * 1.4;
    m.rotation.y = Math.atan2(hole.x - m.position.x, hole.z - m.position.z);
    S.hole = hole;
    ice.show();
  }
  function stopFishing() { if (ice.open) ice.close(); }
  function tickFishing(p) { if (ice.open && Math.hypot(p.x - S.hole.x, p.z - S.hole.z) > 2.1) ice.close(); } // walked away from the hole

  // ---- the stall ----
  function showStall() {
    const bs = baitState(), today = kstDay(), packs = bs.day === today ? bs.packs : 0;
    const list = el('div', 'arc-grid');
    for (const f of LAPLAND_FISH) {
      const n = bucket.count(f.id), c = el('div', 'arc-card' + (n ? '' : ' no'));
      const txt = el('div');
      txt.append(el('b', null, `${localName(f.name, getLanguage())}  ${stars(f.rarity)}  ×${n}`), el('small', null, `🪙 ${won(sellPrice(f))}`));
      const home = TANKS.find((k) => !blockedBy(k, [], f.id)); // the smallest tank it fits in
      if (home) txt.append(el('small', null, '🏠 ' + fmt(L(ARCTIC_TEXT.tankFrom), { t: localName(home.name, getLanguage()) })));
      if (n) {
        const some = row(btn(t('fish.sellOne', { coins: f.price }), () => sell(f.id, 1)), ...(n > 1 ? [btn(t('fish.sellKind', { n, coins: f.price * n }), () => sell(f.id, n), true)] : []));
        some.classList.add('one'); txt.append(some);
      }
      const pic = el('div', 'e'); pic.append(laplandFishIcon(f.id, 64, 34)); c.append(pic, txt);
      list.append(c);
    }
    // One, a kind, or (no id) the whole bucket.
    const sell = (id = null, k = 1) => {
      if (!bucket.items.length) { toast(L(ARCTIC_TEXT.sellNone)); return; }
      const n = id ? Math.min(k, bucket.count(id)) : bucket.items.length, w = id ? bucket.sell(id, n) : bucket.takeAll().won;
      if (!n) return;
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
      row(btn(fmt(L(ARCTIC_TEXT.sellAll), { n: bucket.items.length, won: won(bucket.value) }), () => sell())),
      el('p', null, L(ARCTIC_TEXT.baitHow).replace('{n}', ARCTIC_BAIT.daily) + (bs.left > 0 ? ' ' + fmt(L(ARCTIC_TEXT.baitOn), { n: bs.left }) : '')),
      row(btn(fmt(L(ARCTIC_TEXT.bait), { n: won(ARCTIC_BAIT.price) }) + ` (${ARCTIC_BAIT.daily - packs}/${ARCTIC_BAIT.daily})`, buyBait)));
  }

  // ---- the elves' gift wrapping (a part-time shift, paid by the server) ----
  // A match-3 round with Christmas faces (core/match3.js, ui/match3-ui.js,
  // loaded the first time), paid by its points times 1.25.
  const SG = game.career.stages; // (stage goals and hearts: core/career.js)
  const wrapKit = () => (S.wrapKit ??= import('../ui/match3-ui.js').then(async (m) => { await m.loadMatch3Words(); m.loadMatch3Pics('wrap'); return m; }).catch((e) => { S.wrapKit = null; throw e; }));
  // next: { stage, pass, line, left } after a round (stages and hearts:
  // core/career.js): the same card offers the next stage, or, the goal
  // missed, this stage again for a heart; or to stop.
  async function showWrapIntro(next = null) {
    if (!arcticOpen()) { toast(L(ARCTIC_TEXT.closed)); return; }
    let m;
    try { m = await wrapKit(); } catch { toast(L(ARCTIC_TEXT.wrapSoon)); return; }
    let best = 0;
    try { best = Number(localStorage.getItem('mk.match3BestWrap')) || 0; } catch { /* storage blocked */ }
    if (next) {
      const p = SG.bonusPct(next.stage + 1);
      panel('🎁 ' + L(ARCTIC_TEXT.wrapTitle), el('p', null, next.line),
        el('p', null, next.pass ? '🎉 ' + m.t('match3.passed', { n: next.stage }) : m.t('match3.failed', { n: SG.passPts(next.stage).toLocaleString('en-US') })),
        ...(next.left != null ? [el('p', null, '❤️ ' + m.t('match3.left', { n: next.left, all: SG.DAY_MAX }))] : []),
        row(next.pass ? btn('▶ ' + m.t('match3.next', { n: next.stage + 1, p }), () => startWrap('next')) : btn(m.t('match3.retry', { n: next.stage }), () => startWrap('again')), btn(m.t('match3.stop'), closePanel)));
      return;
    }
    panel('🎁 ' + L(ARCTIC_TEXT.wrapTitle), el('p', null, m.t('match3.howWrap', { s: ROUND_SEC })),
      ...(best ? [el('p', null, '🏆 ' + m.t('match3.best', { n: best.toLocaleString('en-US') }))] : []),
      row(btn('🎁 ' + L(ARCTIC_TEXT.wrapStart), () => startWrap('new'))));
  }
  async function startWrap(mode = 'new') {
    if (S.wrap) return;
    S.wrap = { starting: true };
    // (the server opens the shift: on a slow line show that the tap was taken)
    const pn = document.querySelector('.arc-panel');
    pn?.querySelectorAll('button:not(.x)').forEach((b) => { b.disabled = true; });
    pn?.append(Object.assign(document.createElement('p'), { textContent: '⏳' }));
    let m;
    try { m = await wrapKit(); } catch { S.wrap = null; toast(L(ARCTIC_TEXT.wrapSoon)); return; }
    const r = await game.career.begin('wrap', 'Rovaniemi', mode);
    if (r?.error || !r?.run) {
      S.wrap = null;
      toast(r?.error === 'limit' ? m.t('match3.limit', { all: SG.DAY_MAX }) : L(r?.error === 'busy' ? ARCTIC_TEXT.wrapBusy : ARCTIC_TEXT.wrapSoon));
      closePanel();
      return;
    }
    const stage = r.stage || 1;
    const box = el('div', 'arc-m3');
    panel('🎁 ' + L(ARCTIC_TEXT.wrapTitle), box);
    const round = new m.Match3Round({ root: box, foods: WRAP_FACES, kind: 'wrap', pics: true, stage, goal: SG.passPts(stage), bonus: SG.bonusPct(stage), sfx: game.sfx, onEnd: (play) => finishWrap(play) });
    S.wrap = { run: r.run, round };
    S.panel.querySelector('.x').onclick = () => { round.stop(); finishWrap({ pts: round.pts, moves: round.moves, stage }); };
    round.start();
  }
  async function finishWrap(play) {
    const W = S.wrap;
    if (!W?.run || W.done) return;
    W.done = true;
    W.round?.stop();
    closePanel();
    try { if (play.pts > (Number(localStorage.getItem('mk.match3BestWrap')) || 0)) localStorage.setItem('mk.match3BestWrap', String(play.pts)); } catch { /* storage blocked */ }
    const r = await game.career.end(W.run, scoreOf(play.pts), { name: ARCTIC_TEXT.ledgerWrap }, play);
    S.wrap = null;
    game.refresh?.();
    const m = await wrapKit().catch(() => null);
    const pts = m ? m.t('match3.result', { n: play.pts.toLocaleString('en-US') }) : String(play.pts);
    if (r?.paid) { game.sfx?.pop?.(); toast(`🎁 ${pts} · 🪙 +${won(r.paid)}`, 7000); }
    else toast(`🎁 ${pts} · ${r?.error === 'fast' ? L(ARCTIC_TEXT.wrapNoPay).replace(/^.*\(/, '(').replace('{why}', '0') : '🪙 0'}`, 7000);
    // Its goal made: the next stage, free. Missed after stage 1: a heart tries
    // this stage again. Or stop.
    if (!m || !r || r.error || r.plain || !arcticOpen()) return;
    const st = r.stage || 1;
    if (r.more || (!r.pass && st > 1 && r.left !== 0)) showWrapIntro({ stage: st, pass: !!r.pass, left: r.left, line: `🎁 ${pts} · 🪙 +${won(r.paid || 0)}` });
    else toast(r.pass ? '🎉 ' + m.t('match3.clear', { n: st }) : m.t('match3.failed', { n: SG.passPts(st).toLocaleString('en-US') }), 5000);
  }


  // ---- the map: this village's own, not Seoul's (game/arctic-map.js) ----
  function showMap() {
    const room = game.interior, door = room?.store?.arcticDoor;
    if (!room?.arctic && !door) { toast(L(ARCTIC_TEXT.mapAir)); return; } // (aboard)
    const at = { office: ARCTIC_LAYOUT.cabin, gift: ARCTIC_LAYOUT.shops[0], post: ARCTIC_LAYOUT.post, igloo: ARCTIC_LAYOUT.igloo }[door];
    panel('🗺️ ' + L(MAP_TITLE), villageMap({
      here: () => { const m = game.me.root; return at ? { x: at.x, z: at.z, ry: 0 } : { x: m.position.x, z: m.position.z, ry: m.rotation.y }; },
      others: () => (at ? [] : game.peopleHere?.() || []),
    })).classList.add('map');
  }

  // ---- people: the grandpa at his stall, the elves outside and behind the doors, Santa when he's home ----
  function people(scene, room) {
    if (S.scene === scene) return;
    for (const o of S.npcs || []) { o.n.tag.remove(); o.n.bubble?.remove(); } // (the last room's)
    S.scene = scene;
    const add = (label, look, at, lines) => {
      const n = game.makeNpc(label, look), y = at.y || 0;
      n.ch.root.position.set(at.x, y, at.z); n.ch.root.rotation.y = at.ry; n.labelY = 1.75 + y;
      scene.add(n.ch.root);
      return { n, lines, i: 0 };
    };
    const elf = (at, lines, look = {}) => add('🧝 ' + L(ARCTIC_TEXT.elf), { ...ELF_LOOK, ...look }, at, lines);
    const A = room.arctic, V = room.villageRoom;
    if (V) {
      S.npcs = V.kind === 'office' ? [Date.now() >= SANTA_END ? add('🎅 ' + L(ARCTIC_TEXT.santa), SANTA_LOOK, V.santa, SANTA_LINES) : elf(V.host, ELF_LINES)]
        : V.kind === 'clinic' ? [
          add('🧝 ' + L(ELK_TEXT.nurse), { ...ELF_LOOK, shirt: 'cream', pants: 'cream', hair: 'chestnut' }, V.host, NURSE_LINES),
          add('🧝 ' + L(ELK_TEXT.doctor), { ...ELF_LOOK, shirt: 'cream', pants: 'cream', hair: 'espresso' }, V.doctor, DOCTOR_LINES)]
        : V.kind === 'sauna' ? [add('🧝 ' + L(BATH_TEXT.master), { ...ELF_LOOK, shirt: 'cream', pants: 'cocoa', hair: 'ash' }, V.host, MASTER_LINES)]
        : V.kind === 'gift' ? [elf(V.host, GIFT_LINES, { shirt: 'coral', hair: 'chestnut' })]
          : [elf(V.host, POST_LINES, { shirt: 'navy' }), elf(V.sorter, SORT_LINES, { hair: 'espresso' }), elf(V.helper, SORT_LINES, { shirt: 'coral', hair: 'chestnut' })];
      return;
    }
    S.npcs = [
      add('🧝 ' + L(ARCTIC_TEXT.grandpa), GRANDPA_LOOK, A.grandpa, GRANDPA_LINES),
      elf({ x: A.fire.x + 3.2, z: A.fire.z - 1.4, ry: -1.6 }, ELF_LINES, { shirt: 'coral', hair: 'chestnut' }),
      { ...add('🧝 ' + L(ARCTIC_TEXT.borderElf), { ...ELF_LOOK, shirt: 'navy', hair: 'espresso' }, A.airport.officer, [ARCTIC_TEXT.finHello, ARCTIC_TEXT.finGo]), border: true },
      elf(A.wrapElf, WRAP_LINES, { pants: 'olive', hair: 'espresso' }),
      elf(A.husky.musher, MUSHER_LINES, { shirt: 'navy', hair: 'chestnut' }),
      elf(A.avanto.guard, GUARD_LINES, { shirt: 'sky', hair: 'ash' }),
      ...neighbours(A).map((q) => ({ ...add('🧝 ' + q.name, { ...ELF_LOOK, ...q.look }, q.at, q.lines), path: q.path })),
    ];
  }
  const nearNpc = (p, r = 1.8) => (S.npcs || []).find((o) => Math.hypot(p.x - o.n.ch.root.position.x, p.z - o.n.ch.root.position.z) < r) || null;
  const talkTo = (o) => { showBubble(o.n, game.labels, L(o.lines[o.i++ % o.lines.length]), 5000, 'chat npc-say'); };

  const talkAct = (o) => ({ key: 'arctic-talk:' + o.n.name, label: '💬 ' + fmt(L(ARCTIC_TEXT.talk), { name: o.n.name.replace(/^\S+ /, '') }), run: () => talkTo(o) });

  // ---- the reindeer sleigh: get in, once round the track, off where you got on ----
  const seatOf = (d, side = 0) => { const ry = d.rotation.y, lz = -2.7; return { x: d.position.x + Math.sin(ry) * lz + Math.cos(ry) * side, z: d.position.z + Math.cos(ry) * lz - Math.sin(ry) * side, ry }; }; // the sleigh's seat, behind the reindeer (side: its left or right half)
  const RIDE_Y = 0.5, HALF = 0.38;
  // Friends riding it: their own place comes over the network a little late, so
  // they are drawn on the sleigh itself, beside me, not in the air near it.
  const riders = (A) => (game.peopleHere?.() || []).filter((o) => {
    const T = A.track, k = Math.hypot((o.x - T.x) / T.rx, (o.z - T.z) / T.rz);
    return o.root && o.root.position.y > 0.4 && k > 0.55 && k < 1.6;
  }).sort((a, b) => (a.id < b.id ? -1 : 1));
  const mySide = (A) => { const all = riders(A).map((o) => o.id); if (!all.length) return 0; return (all.filter((id) => id < game.myId).length % 2 ? 1 : -1) * HALF; };
  function seatRiders(A) {
    const list = riders(A), mine = !!game.seated?.sleigh, ids = [...list.map((o) => o.id), ...(mine ? [game.myId] : [])].sort();
    for (const o of list) { const s = seatOf(A.deer, ids.length > 1 ? (ids.indexOf(o.id) % 2 ? 1 : -1) * HALF : 0); o.root.position.set(s.x, RIDE_Y, s.z); o.root.rotation.y = s.ry; }
  }
  // Anywhere round the track will do (Yozi 12-25; it was one spot by its sign): how far you are from where the sleigh runs.
  const BOARD = 5.5;
  const offTrack = (T, p) => { let m = Infinity; for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; m = Math.min(m, Math.hypot(T.x + Math.cos(a) * T.rx - p.x, T.z + Math.sin(a) * T.rz - p.z)); } return m; };
  function rideSleigh(p) {
    const A = game.interior?.arctic;
    if (!A || game.seated) return;
    stopFishing();
    S.waitSleigh = { x: p.x, z: p.z }; // it comes round to the stop (a lap is about 35 s)
    toast(L(ARCTIC_TEXT.sleighWait), 4000);
  }
  function boardSleigh(A) {
    const w = S.waitSleigh, s = seatOf(A.deer);
    S.waitSleigh = null;
    S.ride = { left: (Math.PI * 2) / SLEIGH_SPEED, from: [w.x, w.z] };
    game.sitDown({ x: s.x, z: s.z, y: RIDE_Y, ry: s.ry, stand: [w.x, w.z], sleigh: true });
    toast(L(ARCTIC_TEXT.sleighOn), 5000);
  }
  function tickRide(dt, p, A) {
    const w = S.waitSleigh;
    if (w) {
      if (game.seated || offTrack(A.track, p) > BOARD + 1.5) S.waitSleigh = null; // walked off: no ride
      else { const s = seatOf(A.deer); w.x = p.x; w.z = p.z; if (Math.hypot(s.x - w.x, s.z - w.z) < offTrack(A.track, p) + 1.2) boardSleigh(A); }
    }
    seatRiders(A);
    const seat = game.seated;
    if (!seat?.sleigh) { S.ride = null; return; }
    const s = seatOf(A.deer, mySide(A));
    game.me.root.position.set(s.x, RIDE_Y, s.z); game.me.root.rotation.y = s.ry;
    seat.x = s.x; seat.z = s.z; seat.ry = s.ry;
    if (S.ride && (S.ride.left -= dt) <= 0) { S.ride = null; game.standUp(); toast(L(ARCTIC_TEXT.sleighOff)); }
  }

  // ---- the Arctic Circle: step over the line, get the certificate (as in the real village) ----
  const CIRCLE_KEY = 'mk.arcticcircle';
  const crossedOn = () => { try { return Number(localStorage.getItem(CIRCLE_KEY)) || 0; } catch { return 0; } };
  function showCertificate() {
    closePanel();
    const at = crossedOn() || Date.now(), d = new Date(at + 9 * 3600e3);
    const box = el('div', 'arc-cert');
    box.append(el('small', null, 'SANTA CLAUS VILLAGE · ROVANIEMI · FINLAND'), el('h2', null, 'Arctic Circle Certificate'), el('div', 'ko', L(ARCTIC_TEXT.certTitle)),
      el('p', null, fmt(L(ARCTIC_TEXT.certText), { name: game.myName?.() || 'Guest' })),
      el('div', 'lat', '66°33′07″N  25°50′51″E'),
      el('div', 'foot', `${d.getUTCFullYear()}.${d.getUTCMonth() + 1}.${d.getUTCDate()}   ·   🎅 Santa Claus`));
    const ok = el('button', null, 'OK'); ok.onclick = closePanel; box.append(ok);
    document.body.append(box);
    S.panel = box;
  }
  // The title 「북극권을 넘은 사람」, for good: the server checks the ticket (supabase/213).
  async function askTitle() {
    try { if (S.asking || !game.rpc || localStorage.getItem('mk.arctictitle')) return; } catch { return; }
    S.asking = true;
    const { data } = await Promise.race([game.rpc('arctic_cross'), new Promise((r) => setTimeout(() => r({}), 8000))]).catch(() => ({}));
    S.asking = false;
    if (data === 'ok' || data === 'again') { try { localStorage.setItem('mk.arctictitle', '1'); } catch { /* storage blocked */ } game.titleFresh?.(); setTimeout(() => toast(L(ARCTIC_TEXT.titleGot), 7000), 1500); }
  }
  function tickCircle(p, A) {
    const side = Math.sign(p.z - A.circleZ);
    if (S.side && side && side !== S.side && Math.abs(p.x) < 44 && !game.seated) {
      if (!crossedOn()) { try { localStorage.setItem(CIRCLE_KEY, String(Date.now())); } catch { /* storage blocked */ } game.sfx?.pop?.(); showCertificate(); }
      else toast(L(ARCTIC_TEXT.crossAgain), 2500);
      askTitle(); // (each crossing until the server has said yes: offline, or the ticket not in its ledger yet)
    }
    if (side) S.side = side;
  }

  // ---- the post office: a postcard with Santa's postmark, to keep or share ----
  // Yozi's three paintings (public/assets/rovaniemi), at a postcard's shape;
  // fetched when the post office is first opened.
  const CARD_ART = ['village', 'aurora', 'sleigh'];
  const cardUrl = (a) => `${import.meta.env.BASE_URL}assets/rovaniemi/${a}.webp`;
  const CARD_W = 1000, FRONT_H = 714, BACK_H = 430;
  const cardPics = {}; // art → its image, once asked for
  const cardPic = (a) => { if (!cardPics[a]) { cardPics[a] = new Image(); cardPics[a].src = cardUrl(a); } return cardPics[a]; };
  // One picture: the card's front (the painting) over its back (the words, the stamp, the postmark).
  function drawCard(g, art, text, name) {
    const W = CARD_W, H = BACK_H, img = cardPic(art);
    g.fillStyle = '#16305a'; g.fillRect(0, 0, W, FRONT_H);
    if (img.complete && img.naturalWidth) g.drawImage(img, 0, 0, W, FRONT_H);
    g.textAlign = 'left'; g.font = 'italic 700 44px Georgia, serif';
    g.save(); g.shadowColor = 'rgba(8,16,40,.75)'; g.shadowBlur = 10; g.fillStyle = '#fff8e6'; g.fillText('Greetings from Rovaniemi', 36, FRONT_H - 34); g.restore();
    g.save(); g.translate(0, FRONT_H);
    g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#c9bfae'; g.fillRect(690, 36, 2, H - 72); // the line down the middle, and the address lines
    for (let i = 0; i < 3; i++) g.fillRect(724, 250 + i * 56, 236, 2);
    g.fillStyle = '#2a2f3a'; g.font = '600 38px system-ui, sans-serif';
    const wide = 610, lines = []; let cur = ''; // wrap at spaces; a word (or a Japanese/Chinese run) too long for a line breaks by letter
    for (const tok of String(text || '').slice(0, 80).split(/(\s+)/)) {
      if (g.measureText(cur + tok).width <= wide) { cur += tok; continue; }
      if (cur.trim()) lines.push(cur.trim());
      cur = '';
      for (const ch of tok.trimStart()) { if (g.measureText(cur + ch).width > wide) { lines.push(cur); cur = ''; } cur += ch; }
    }
    if (cur.trim()) lines.push(cur.trim());
    lines.slice(0, 5).forEach((l, i) => g.fillText(l, 44, 84 + i * 56));
    g.fillStyle = '#7a6a58'; g.font = '700 30px system-ui, sans-serif'; g.fillText('— ' + (name || ''), 44, H - 40);
    g.fillStyle = '#c8102e'; g.fillRect(W - 134, 34, 98, 118); g.fillStyle = '#fff'; g.fillRect(W - 126, 42, 82, 102);
    g.font = '60px serif'; g.textAlign = 'center'; g.fillText('🎅', W - 85, 114);
    g.translate(W - 190, 150); g.rotate(-0.25); g.strokeStyle = 'rgba(40,60,140,.75)'; g.lineWidth = 4;
    for (const r of [68, 56]) { g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }
    g.fillStyle = 'rgba(40,60,140,.85)'; g.font = '800 13px system-ui, sans-serif'; g.fillText('NAPAPIIRI', 0, -14); g.fillText('ARCTIC CIRCLE', 0, 5); g.fillText('ROVANIEMI', 0, 24);
    g.restore();
  }
  function showPostcard() {
    let art = CARD_ART[0];
    const cv = el('canvas', 'arc-card-img'); cv.width = CARD_W; cv.height = FRONT_H + BACK_H;
    const input = el('textarea'); input.maxLength = 80; input.rows = 2; input.placeholder = L(ARCTIC_TEXT.cardHint);
    const redraw = () => drawCard(cv.getContext('2d'), art, input.value, game.myName?.() || '');
    input.addEventListener('input', redraw);
    const pick = el('div', 'arc-pick');
    for (const a of CARD_ART) {
      const b = el('button', a === art ? 'on' : ''), pic = cardPic(a);
      b.style.background = `url(${cardUrl(a)}) center / cover`;
      b.setAttribute('aria-label', a);
      b.onclick = () => { art = a; for (const q of pick.children) q.classList.toggle('on', q === b); redraw(); };
      if (!pic.complete) pic.addEventListener('load', () => { if (cv.isConnected) redraw(); }, { once: true });
      pick.append(b);
    }
    const send = () => {
      const a = el('a'); a.href = cv.toDataURL('image/jpeg', 0.92); a.download = 'rovaniemi-postcard.jpg'; a.click();
      game.sfx?.pop?.(); toast(L(ARCTIC_TEXT.cardSent), 5000);
    };
    panel('📮 ' + L(ARCTIC_TEXT.postTitle), el('p', null, L(ARCTIC_TEXT.postHow)), pick, input, row(btn('📮 ' + L(ARCTIC_TEXT.cardSend), send)), cv);
    redraw();
  }

  // ---- the souvenir shop: Rovaniemi-only things to wear, for good (data/wearables.js only: 'rovaniemi') ----
  const SOUVENIRS = ['acc-elf-hat', 'acc-beanie-lapland', 'acc-scarf-lapland'];
  // Trying one on, as in Seoul's clothes shops (Yozi 12-25): on you only, seen from the front, until you
  // buy it, put it back or leave the room. The revert button is the shops' own.
  const revert = () => document.getElementById('revert-look');
  function tryOff() { if (!S.tried) return; S.tried = null; game.setLook(game.look()); const q = revert(); if (q) q.hidden = true; }
  function tryOn(id) {
    const it = game.items[id], r = game.me.root;
    r.rotation.y = 0; // turned from the counter into the room, where the camera has space
    S.tried = id; game.setLook({ ...game.look(), ...it.wear }); game.sfx?.pop?.();
    const q = revert(); if (q) q.hidden = false;
    if (game.camera) Object.assign(game.camera, { yaw: 0.3, pitch: 0.12, dist: 3 });
    const p = panel(`${it.emoji} ${localName(it.name, getLanguage())}`, el('p', null, L(ARCTIC_TEXT.tryHow)), row(
      btn(`${L(ARCTIC_TEXT.buyIt)} · 🪙 ${won(it.price)}`, () => { tryOff(); game.outfit?.(id); showSouvenirs(); }), btn(L(ARCTIC_TEXT.tryMore), showSouvenirs, true), btn(L(ARCTIC_TEXT.takeOff), () => { tryOff(); showSouvenirs(); }, true)));
    Object.assign(p.style, { top: 'auto', bottom: 'max(12px, 4vh)', transform: 'translateX(-50%)' }); // low, so that you see yourself
  }
  function showSouvenirs() {
    const list = el('div', 'arc-grid');
    for (const id of SOUVENIRS) {
      const it = game.items?.[id];
      if (!it) continue;
      const own = game.owns?.(id), on = own && game.wearing?.(id);
      const c = el('div', 'arc-card buy'), txt = el('div');
      txt.append(el('b', null, localName(it.name, getLanguage())), el('small', null, own ? (on ? '✓ ' + L(ARCTIC_TEXT.wearing) : L(ARCTIC_TEXT.owned)) : `🪙 ${won(it.price)}`));
      c.append(el('div', 'e', it.emoji), txt, row(btn(own ? (on ? L(ARCTIC_TEXT.takeOff) : L(ARCTIC_TEXT.wearIt)) : L(ARCTIC_TEXT.buyIt), () => { tryOff(); game.outfit?.(id); showSouvenirs(); }, own), ...(own ? [] : [btn(L(ARCTIC_TEXT.tryIt), () => tryOn(id), true)])));
      list.append(c);
    }
    panel('🎁 ' + L(ARCTIC_TEXT.souvenirs), el('p', null, L(ARCTIC_TEXT.souvenirHow)), list);
  }

  // The Finnish entry stamp, by the elf at the airport's border desk.
  function finStamp() {
    // A few words with the elf first (game/arctic-entry.js), then the stamp.
    entryTalk({ el, panel, btn, row, name: game.myName?.() || '', sfx: game.sfx }, finDone);
  }
  function finDone() {
    closePanel();
    S.finDue = false;
    const fresh = !border.stamped('fin');
    border.stamp('fin');
    const o = (S.npcs || []).find((q) => q.border);
    if (o) showBubble(o.n, game.labels, L(ARCTIC_TEXT.finHello), 5000, 'chat npc-say');
    border.showPassport(fresh, L(ARCTIC_TEXT.finGo));
    game.sfx?.doorOpen?.();
    welcome();
    game.refresh?.();
  }

  const welcome = () => { if (!S.welcomed) { S.welcomed = true; toast(L(ARCTIC_TEXT.welcome), 9000); } };

  function readLetter() {
    const i = S.letter = ((S.letter ?? Math.floor(Math.random() * LETTERS.length)) + 1) % LETTERS.length;
    const e = el('p', null, L(LETTERS[i])); e.style.fontSize = '1.1em';
    panel('💌', e, row(btn(L(ARCTIC_TEXT.nextLetter), readLetter)));
  }

  // The wild giant elk. It minds only people walking about the village (Yozi 12-24:
  // not while fishing or on a shift; a few seconds after, it may).
  const elk = createElk(game, {
    toast, look: ELF_LOOK, toClinic: () => { closePanel(); game.enterInner(VILLAGE_ROOMS.clinic); },
    busy: () => {
      const P = game.interior?.arctic?.airport, p = game.me.root.position, a = document.activeElement;
      return !!(game.seated || bath.out || ice.open || S.wrap || S.panel || S.flying || S.finDue || /^(INPUT|TEXTAREA)$/.test(a?.tagName || '')
        || (P && p.x > P.x0 && p.x < P.x1 && p.z > P.z0 && p.z < P.z1));
    },
  });

  // The northern lights (core/aurora.js), by the shared clock: a chime and a word when
  // they begin, wherever you are in Rovaniemi; whoever stands outside says their name.
  S.skyNow = () => Date.now();
  // Santa across the sky as they fade (core/arctic-santa.js): bells louder as he nears
  // and fainter as he goes, his greeting once. Heard, more faintly, indoors too.
  let bells = null;
  const clip = (name) => (S.clips ??= {})[name] ??= (async () => (await ctxOn()).decodeAudioData(await (await fetch(`${import.meta.env.BASE_URL}audio/sfx/${name}.mp3`)).arrayBuffer()))().catch(() => null);
  const ctxOn = () => (game.sfx?.on !== false && game.sfx?._ctx?.()) || null;
  function play(name, loud, loop = 0) {
    const c = ctxOn(); if (!c) return null;
    const g = c.createGain(), h = { g, src: null, off: false }; g.gain.value = loud; g.connect(c.destination);
    clip(name).then((b) => { if (!b || h.off) return; const q = h.src = c.createBufferSource(); q.buffer = b; if (loop) { q.loop = true; q.loopStart = 0.05; q.loopEnd = 0.05 + loop; } q.connect(g); q.start(0, 0.05); });
    return h;
  }
  function stopBells() { if (bells) { bells.off = true; try { bells.src?.stop(); } catch { /* not begun */ } bells.g.disconnect(); bells = null; } }
  function tickSanta(A, now) {
    const t = A ? A.santa.tick(now) : santaAt(now);
    if (t == null) { stopBells(); return; }
    const on = ctxOn(), at = santaSpot(t), p = A ? game.me.root.position : { x: 0, z: 0 }, near = Math.min(1, 60 / Math.hypot(at.x - p.x, at.y, at.z - p.z)) ** 1.6 * (A ? 1 : 0.3);
    if (!on) stopBells(); else { bells ??= play('sleigh-bells', 0, 16 / 3); clip('santa-hohoho'); bells.g.gain.value = 0.4 * near * Math.min(1, t / 3) * Math.min(1, (FLIGHT - t) / 4); }
    const k = Math.floor(now / 9e5);
    if (t < HO || t > HO + 4 || S.santaSaid === k) return;
    S.santaSaid = k;
    play('santa-hohoho', 0.95 * Math.max(0.35, near));
    toast(L(ARCTIC_TEXT.santaSay), 5000);
    if (A) { const o = (S.npcs || []).filter((q) => q.n.ch.root.parent).sort((a, b) => a.n.ch.root.position.distanceTo(game.me.root.position) - b.n.ch.root.position.distanceTo(game.me.root.position))[0]; if (o) setTimeout(() => { if ((S.npcs || []).includes(o)) showBubble(o.n, game.labels, L(ARCTIC_TEXT.santaLook), 6000, 'chat npc-say'); }, 3500); }
  }
  function tickSky(A) {
    tickSanta(A, S.skyNow());
    const now = S.skyNow(), a = A ? A.aurora.tick(now) : auroraAt(now);
    if (!a || a.t > CALL + 25 || S.auroraSaid === a.k) return;
    S.auroraSaid = a.k;
    toast(L(ARCTIC_TEXT.auroraCall), 7000);
    if (A) for (const o of S.npcs || []) showBubble(o.n, game.labels, L(ARCTIC_TEXT.auroraSay), 6000, 'chat npc-say');
    const c = game.sfx?.on !== false && game.sfx?._ctx?.();
    if (c) [659, 784, 988, 1175, 1319, 1568, 1976].forEach((hz, i) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.16;
      o.type = 'sine'; o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.07, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.9);
    });
  }
  const bath = createBath(game, { toast });
  const husky = createHusky(game, { toast, panel, closePanel, row, btn });

  // ---- the buttons ----
  // Behind a village door: Santa's office, the souvenir shop, the post office.
  function roomList(p, V) {
    const out = [], near = (q, r) => q && Math.hypot(p.x - q.x, p.z - q.z) < r;
    const talk = () => { const o = nearNpc(p, V.kind === 'office' ? 1.8 : 2.4); if (o) out.push(talkAct(o)); };
    if (V.kind === 'office') {
      if (Date.now() < SANTA_END && near(V.note, 1.5)) out.push({ key: 'arctic-note', label: '📝 ' + L(ARCTIC_TEXT.readNote), run: () => panel('📝', el('p', null, L(ARCTIC_TEXT.note))) });
      if (near(V.book, 1.5)) out.push({ key: 'arctic-list', label: '📖 ' + L(ARCTIC_TEXT.bookOpen), run: () => panel('📖', el('p', null, fmt(L(ARCTIC_TEXT.bookSays), { name: game.myName?.() || 'Guest' }))) });
    } else if (V.kind === 'gift') {
      if (near(V.counter, 2.4) || near(V.table, 1.6)) out.push({ key: 'arctic-souvenir', label: '🎁 ' + L(ARCTIC_TEXT.souvenirs), run: showSouvenirs });
    } else if (V.kind === 'post') {
      if (near(V.desk, 1.8) || V.boxes.some((q) => near(q, 1.1))) out.push({ key: 'arctic-post', label: '📮 ' + L(ARCTIC_TEXT.postTitle), run: showPostcard });
      if (Math.abs(p.z - V.letters.z) < 2.3 && Math.abs(p.x - V.letters.x) < 1.2) out.push({ key: 'arctic-letters', label: '💌 ' + L(ARCTIC_TEXT.letters), run: readLetter });
    }
    out.push(...bath.acts(p));
    talk();
    return out;
  }
  const atDoor = (p, d) => Math.abs(p.x - d.x) < 1.5 && p.z < d.z + 0.6 && p.z > d.z - 3.2; // (from the porch's step to the door itself)
  function list(p) {
    const room = game.interior;
    if (!room) return [];
    const out = [];
    if (room.airDesk) {
      const a = room.airDesk;
      if (Math.hypot(p.x - a.counter.x, p.z - a.counter.z) < 2.2) out.push(hasTicket()
        ? { key: 'arctic-pass', label: '🎫 ' + L(ARCTIC_TEXT.seePass), run: showPass }
        : { key: 'arctic-buy', label: `🎫 ${L(ARCTIC_TEXT.buy)} · 🪙 ${won(TICKET)}`, run: buyTicket });
      out.push(...border.acts(p, a));
      if (Math.hypot(p.x - a.gate.x, p.z - a.gate.z) < 2) out.push({ key: 'arctic-board:' + flight.wait(), label: `✈️ ${L(ARCTIC_TEXT.board)} · ${flight.wait()}s`, run: board });
      return out;
    }
    if (room.villageRoom) return roomList(p, room.villageRoom);
    const A = room.arctic;
    if (!A) return out;
    if (ice.open) return out;
    const port = A.airport;
    if (S.finDue && Math.hypot(p.x - port.desk.x, p.z - port.desk.z) < 2) out.push({ key: 'arctic-finstamp', label: '🛂 ' + L(border.stamped('fin') ? ARCTIC_TEXT.finCheck : ARCTIC_TEXT.finStamp), run: finStamp });
    if (!S.finDue && [room.exit, port.gate].some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 2)) out.push({ key: 'arctic-back', label: '✈️ ' + L(ARCTIC_TEXT.back), run: leave });
    out.push(...husky.acts(p), ...bath.acts(p));
    const h = nearHole(p);
    if (h) out.push({ key: 'arctic-fish', label: '🎣 ' + L(ARCTIC_TEXT.fish), run: () => startFishing(h, p) });
    if (Math.hypot(p.x - A.wrapSpot.x, p.z - A.wrapSpot.z) < 2.2) out.push({ key: 'arctic-wrap', label: `🎁 ${L(ARCTIC_TEXT.wrap)}`, run: showWrapIntro });
    if (Math.hypot(p.x - A.stallSpot.x, p.z - A.stallSpot.z) < 2) out.push({ key: 'arctic-stall', label: '🐟 ' + L(ARCTIC_TEXT.stall), run: showStall });
    if (Math.hypot(p.x - A.iglooDoor.x, p.z - A.iglooDoor.z) < 2) out.push({ key: 'arctic-cafe', label: '☕ ' + L(ARCTIC_TEXT.cafe), run: () => { stopFishing(); game.enterInner(IGLOO_STORE); } });
    for (const [k, icon] of [['office', '🎅'], ['gift', '🎁'], ['post', '📮'], ['clinic', '🏥'], ['sauna', '🧖']]) if (atDoor(p, A[k + 'Door'])) out.push({ key: 'arctic-in-' + k, label: `${icon} ${L(k === 'clinic' ? ELK_TEXT.hospital : k === 'sauna' ? BATH_TEXT.into : ARCTIC_TEXT[k])}`, run: () => { stopFishing(); game.enterInner(VILLAGE_ROOMS[k]); } });
    const o = nearNpc(p);
    if (o) out.push(talkAct(o));
    if (!game.seated && !S.waitSleigh && offTrack(A.track, p) < BOARD) out.push({ key: 'arctic-sleigh', label: '🛷 ' + L(ARCTIC_TEXT.sleigh), run: () => rideSleigh(p) });
    if (Math.abs(p.z - A.circleZ) < 2.2 && Math.abs(p.x) < 3.5 && crossedOn()) out.push({ key: 'arctic-cert', label: '📜 ' + L(ARCTIC_TEXT.cert), run: showCertificate });
    const po = A.post;
    if (Math.hypot(p.x - (po.x + 3.4), p.z - (po.z + po.d / 2 + 1.8)) < 2.2) out.push({ key: 'arctic-post', label: '📮 ' + L(ARCTIC_TEXT.postTitle), run: showPostcard });
    if (Math.hypot(p.x - A.lake.x, p.z - (A.lake.z + A.lake.r + 1.4)) < 2.4) out.push({ key: 'arctic-book', label: '🧊 ' + L(ARCTIC_TEXT.book), run: () => showBook() });
    return out;
  }

  return {
    get fishing() { return ice.open ? ice.state : null; }, // (the angler's pose: main.js)
    get pose() { return elk.fallen ? 'trip' : husky.pose || bath.pose; }, // (run down by the elk: the tumble; driving the huskies: main.js)
    // What friends' screens need of me: the elk charging at me, my dog team.
    state(st) { if (elk.charge) st.ek = elk.charge; elk.state(st); husky.state(st); bath.state(st); },
    fishById: iceFish, showMap,
    ARCTIC_STORE, IGLOO_STORE, VILLAGE_ROOMS,
    action: (p) => list(p)[0] || null,
    acts: (p) => list(p).slice(1),
    resume, showBook, showPassport: () => border.showPassport(), exit,
    book, bucket,
    // Each frame while in the desk, the North Pole or the café.
    tick(dt, p, camera, w, h) {
      const room = game.interior;
      border.tick(dt, p, room, camera, w, h);
      flight.tick(dt, p, room, camera, w, h);
      bath.tick(dt, p, room, h);
      if (S.tried && (room?.villageRoom?.kind !== 'gift' || revert()?.hidden)) tryOff(); // (out of the shop, or put back by its button)
      if (room?.villageRoom) {
        stopFishing();
        S.shown = true;
        keepHere(p, null);
        tickSky(null);
        people(room.scene, room);
        for (const o of S.npcs) { o.n.ch.animate(dt, 0); game.placeLabels(o.n, camera, w, h); }
        husky.leave();
        elk.room(room, room.villageRoom.kind === 'clinic' ? S.npcs : null);
        return;
      }
      if (room?.store?.igloo) { keepHere(p, null); tickSky(null); }
      else if (!room?.arctic && wasHere && !S.flying) { wasHere = false; S.lastHere = null; setHere(null); } // flown home, or gone another way
      if (!room?.arctic) { if (!room?.store?.igloo) stopBells(); elk.leave(); husky.leave(); stopFishing(); if (S.npcs && S.shown) { S.shown = false; for (const o of S.npcs) { o.n.tag.style.display = 'none'; if (o.n.bubble) o.n.bubble.style.display = 'none'; } } return; }
      S.shown = true;
      people(room.scene, room);
      tickFishing(p);
      tickRide(dt, p, room.arctic);
      tickCircle(p, room.arctic);
      elk.tick(dt, p, room, camera, w, h);
      tickSky(room.arctic);
      husky.tick(dt, p, room);
      if (!husky.racing && !bath.wet) keepHere(p, room.arctic);
      const P = room.arctic.airport;
      P.tickDoors(dt, !S.finDue);
      if (S.finDue && !S.flying && (S.doorSaid || 0) < performance.now() && P.doors.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.3)) { S.doorSaid = performance.now() + 7000; toast(L(border.stamped('fin') ? ARCTIC_TEXT.finSecond : ARCTIC_TEXT.finFirst), 5000); }
      // Up the plane's stairs: aboard, on foot (off again with "Get off" until it leaves).
      const up = Math.hypot(p.x - P.stairs.x, p.z - P.stairs.z);
      if (up > 1.6) S.backAsked = false;
      if (!S.flying && !game.seated && up < 0.7 && !S.backAsked) { S.backAsked = true; leave(); return; }
      const indoors = P.inside(p); P.setInside(indoors);
      P.roof.visible = !indoors || camera.position.y < P.height - 0.35;
      // Closing time: told once, with the flight home (it still leaves), when nothing else is going on.
      if (!S.endSaid && !arcticOpen() && !S.flying && !S.finDue && !S.panel && !game.seated && !ice.open && !husky.racing && !bath.wet && !elk.held()) { S.endSaid = true; toast(L(ARCTIC_TEXT.closed), 8000); askBack(); }
      tickNeighbours(S.npcs || [], dt, p, (n) => game.placeLabels(n, camera, w, h));
      // The campfire: it crackles as you come near; sit down and rest under the aurora.
      const F = room.arctic.fire, df = Math.hypot(p.x - F.x, p.z - F.z);
      if (df < 10 && (S.crackle = (S.crackle ?? 0) - dt) <= 0) { S.crackle = 0.06 + Math.random() * Math.random() * 0.7; crackle((1 - df / 10) * (0.4 + Math.random() * 0.6)); }
      const rest = !!game.seated?.campfire;
      if (rest && !S.resting) toast(L(ARCTIC_TEXT.rest), 6000);
      S.resting = rest;
    },
    // Out of the North Pole (a taxi, the map): the people's labels go.
    hideLabels() { for (const o of S.npcs || []) { o.n.tag.style.display = 'none'; if (o.n.bubble) o.n.bubble.style.display = 'none'; } border.hideLabels(); elk.leave(); husky.leave(); bath.leave(); stopBells(); flight.leave(); stopFishing(); closePanel(); },
    // For tests: skip the waiting.
    _test: { husky, bath, elk: elk._S, rescue: elk._rescue, game, layout: () => game.interior?.arctic, room: () => game.interior?.villageRoom, get seated() { return game.seated; }, kind: (id) => ARCTIC_KINDS.find((k) => k.id === id), buyTicket, board, flyBack, ice, startFishing, boardSleigh, riders, seatOf, state: S, border, flight, hasTicket, startWrap, finishWrap },
  };
}
