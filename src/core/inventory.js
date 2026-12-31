// Items the player owns (saved on this device for now, like the wallet).
// Later items will come from the shop or an account service; for testing,
// the developer master code (typed in chat) adds every item.

import { PLUSHIES } from './plushies.js';
import { WEARABLES } from '../data/wearables.js';
import { LAMP_IDS, SHOP_FURNITURE_IDS, TANK_IDS, PLANT_IDS, BOARD_SET_IDS } from './furniture.js';
import { FINISHES } from './home-finish.js';
import { APPLIANCE_KIND } from './appliances.js';
import { TV_IDS } from './tv-pieces.js';
import { CAROL_RECORDS, RECORD_PRICE, RECORD_SECS } from '../data/carol-records.js';
import { WINTER_TIMED, WINTER_SECS } from './furniture-list.js';
import { XMAS_ITEMS, XMAS_SECS } from './xmas-decor.js';
import { REWARD_PIECES } from './level-rewards.js';

const PET_DESC = {
  en: 'Tap Walk to take your pet along. Pets sometimes poop: clean it up quickly or you get a fine.',
  ko: '"산책"을 누르면 함께 다녀요. 가끔 똥을 싸니 바로 치워 주세요. 안 치우면 과태료가 나와요.',
  ja: '「散歩」で一緒にお出かけ。たまにフンをするので、すぐ片付けないと罰金です。',
  zh: '点“散步”带宠物一起走。宠物偶尔会便便，要马上清理，否则会被罚款。',
};
function pets(defs) {
  const out = {};
  for (const [id, [price, emoji, pet, name]] of Object.entries(defs)) out[id] = { emoji, name, desc: PET_DESC, pet, price: price ? price * 1000 : null }; // listed in ₩1,000s
  return out;
}
export const isPet = (id) => !!ITEMS[id]?.pet;
const OUTFIT_DESC = {
  en: 'Clothes from the Daily Closet. Tap Wear to put them on, Take off to go back to your T-shirt.',
  ko: '데일리 클로젯에서 산 옷이에요. "입기"로 입고, "벗기"로 티셔츠로 돌아가요.',
  ja: 'デイリークローゼットの服。「着る」で着替え、「脱ぐ」でTシャツに戻ります。',
  zh: '日常衣橱买的衣服。点“穿上”换上，点“脱下”换回T恤。',
  es: 'Ropa de Armario Diario. Toca Poner para vestirla y Quitar para volver a tu camiseta.', ar: 'ملابس من خزانة يومية. اضغط ارتدِ لتلبسها، واخلع لتعود إلى قميصك.', vi: 'Quần áo từ Daily Closet. Chạm Mặc để mặc vào, Cởi ra để trở lại áo phông.', fr: 'Vêtements du Daily Closet. Touche Porter pour les mettre, Enlever pour revenir à ton t-shirt.', pt: "Roupas do Daily Closet. Toque em Vestir para usar e em Tirar para voltar à sua camiseta.", th: 'เสื้อผ้าจาก Daily Closet แตะ สวมใส่ เพื่อใส่ หรือ ถอด เพื่อกลับไปใส่เสื้อยืด', id: 'Baju dari Daily Closet. Ketuk Pakai untuk memakainya, Lepas untuk kembali ke kaosmu.',
};
// outfit: the character model it puts on; price: won at the clothes shop (listed in ₩1,000s).
// wear / off: the look it puts on and what taking it off changes back.
function outfits(defs) {
  const out = {};
  for (const [id, [price, emoji, name]] of Object.entries(defs)) out[id] = { emoji, name, desc: OUTFIT_DESC, outfit: id.slice(7), price: price * 1000, wear: { model: id.slice(7) }, off: { model: 'basic' } };
  return out;
}
// Is this item on (every part of its wear matches the look)? A null part
// doesn't count, except a skirt: trousers are only on when no skirt is.
// Bags, hats, glasses and the like worn but not in the closet (no button to
// take them off there): ids whose wear the look has, but which aren't
// owned. Only items whose `off` empties accessory slots (a look's free hats,
// e.g. the sauna towel, aren't items and are never matched).
const ACC_SLOTS = new Set(['head', 'neck', 'face', 'ear', 'back', 'hand']);
export const unownedWorn = (look, items, has) => Object.entries(items).filter(([id, it]) => it.wear && it.off
  && Object.keys(it.wear).length && Object.keys(it.wear).every((k) => ACC_SLOTS.has(k))
  && Object.values(it.off).every((v) => v == null) && !has(id) && isWorn(it, look)).map(([id]) => id);
export const isWorn = (it, look) => !!it?.wear && Object.entries(it.wear).every(([k, v]) => (v == null ? k !== 'skirt' || !look?.skirt : look?.[k] === v));
const PLUSH_DESC = {
  en: 'A prize from the claw machine. Put it in your home: Decorate at home, then pick it.',
  ko: '인형뽑기 경품이에요. 내 집에서 "꾸미기"를 누르고 골라서 놓을 수 있어요.',
  ja: 'クレーンゲームの景品。家の「模様替え」で置けます。',
  zh: '抓娃娃机的奖品。在家里点“装饰”就能摆放。',
  es: 'Un premio de la máquina de gancho. Ponlo en tu casa: Decorar y elígelo.',
  fr: 'Un prix de la machine à pince. Place-le chez toi avec Décorer.',
  pt: 'Um prêmio da máquina de garra. Coloque em casa: Decorar e escolha.',
  id: 'Hadiah dari mesin capit. Pajang di rumah: Dekorasi, lalu pilih.',
  th: 'รางวัลจากตู้คีบตุ๊กตา นำไปวางที่บ้านได้ด้วยการตกแต่ง',
  vi: 'Quà từ máy gắp thú. Đặt ở nhà: Trang trí rồi chọn nó.',
  ar: 'جائزة من آلة المخلب. ضعها في منزلك: التزيين ثم اخترها.',
};
const LAMP_DESC = {
  en: 'A lamp from the lighting shops on Cheonggyecheon-ro. Put it in your home: Decorate at home, then pick it.',
  ko: '청계천로 조명 가게에서 산 조명이에요. 내 집에서 "꾸미기"를 누르고 골라서 놓을 수 있어요.',
  ja: '清渓川路の照明店で買ったランプ。家の「模様替え」で置けます。',
  zh: '在清溪川路灯具店买的灯。在家里点“装饰”就能摆放。',
};
const FURNITURE_DESC = {
  en: 'Furniture from the furniture street on Euljiro. Put it in your home: Decorate at home, then pick it.',
  ko: '을지로 가구거리에서 산 가구예요. 내 집에서 "꾸미기"를 누르고 골라서 놓을 수 있어요.',
  ja: '乙支路の家具通りで買った家具。家の「模様替え」で置けます。',
  zh: '在乙支路家具街买的家具。在家里点“装饰”就能摆放。',
};
// Winter's limited-time pieces (core/furniture-winter.js).
const TIMED_DESC = {
  en: 'Limited-time furniture. Put it in your home: Decorate at home, then pick it. Gone 7 days after you buy it.',
  ko: '기간제 가구예요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요. 산 뒤 7일이 지나면 사라져요.',
  ja: '期間限定の家具。家の「模様替え」で置けます。買ってから7日で消えます。',
  zh: '限时家具。在家里点“装饰”就能摆放。购买7天后消失。',
};
const homeFurniture = () => Object.fromEntries(SHOP_FURNITURE_IDS.map(([id, emoji, name]) => [id, { emoji, name, desc: FURNITURE_DESC, furniture: true, ...(WINTER_TIMED.includes(id) ? { desc: TIMED_DESC, secs: WINTER_SECS } : {}) }]));
const TANK_DESC = {
  en: 'A fish tank from the KONEXT Aquarium shop. Put it in your home with Decorate, then walk up to it to put in fish from your fish bag.',
  ko: '코넥스트 아쿠아리움 가게에서 산 어항이에요. 내 집에서 "꾸미기"로 놓고, 다가가서 물고기 가방의 물고기를 넣어 보세요.',
  ja: 'コネクスト アクアリウムの店で買った水槽。家の「模様替え」で置いて、近づくと魚袋の魚を入れられます。',
  zh: '在KONEXT水族馆商店买的鱼缸。在家里点“装饰”摆好，走近就能放入鱼袋里的鱼。',
};
const FINISH_DESC = {
  en: 'Wallpaper, flooring or a door from the wallpaper shops on the Euljiro furniture street. At home, tap Decorate and pick it; Basic puts the room back.',
  ko: '을지로 가구거리 벽지 가게에서 산 벽지·바닥재·문이에요. 내 집에서 "꾸미기"를 누르고 고르면 바뀌고, "기본"을 누르면 원래대로 돌아가요.',
  ja: '乙支路の家具通りの壁紙店で買った壁紙・床材。家の「模様替え」で選ぶと変わり、「ベーシック」で元に戻ります。',
  zh: '在乙支路家具街壁纸店买的壁纸或地板。在家里点“装饰”选择即可更换，点“基本”恢复原样。',
};
const finishes = () => Object.fromEntries(FINISHES.map((f) => [f.id, { emoji: f.emoji, name: f.name, desc: FINISH_DESC, finish: f.kind }]));
const PLANT_DESC = {
  en: 'A pot plant from Seoul Botanic Park. Put it in your home: Decorate at home, then pick it.',
  ko: '서울식물원에서 산 화분이에요. 내 집에서 "꾸미기"를 누르고 골라서 놓을 수 있어요.',
  ja: 'ソウル植物園で買った鉢植え。家の「模様替え」で置けます。',
  zh: '在首尔植物园买的盆栽。在家里点“装饰”就能摆放。',
};
const plants = () => Object.fromEntries(PLANT_IDS.map(([id, emoji, name]) => [id, { emoji, name, desc: PLANT_DESC, furniture: true }]));
const BOARD_SET_DESC = {
  en: 'A board game set from the board game café. Put it in your home with Decorate, then ask your visitors to a game at it.',
  ko: '보드게임 카페에서 산 세트예요. 내 집에서 "꾸미기"로 놓으면, 놀러 온 사람에게 같이 하자고 할 수 있어요.',
  ja: 'ボードゲームカフェで買ったセット。家の「模様替え」で置くと、遊びに来た人を誘えます。',
  zh: '在桌游咖啡馆买的套装。在家里用“装饰”摆好，就能邀请来访的人一起玩。',
};
const boardSets = () => Object.fromEntries(BOARD_SET_IDS.map(([id, emoji, name]) => [id, { emoji, name, desc: BOARD_SET_DESC, furniture: true }]));
const tanks = () => Object.fromEntries(TANK_IDS.map(([id, emoji, name]) => [id, { emoji, name, desc: TANK_DESC, furniture: true }]));
const lamps = () => Object.fromEntries(LAMP_IDS.map(([id, emoji, name]) => [id, { emoji, name, desc: LAMP_DESC, lamp: true }]));
// Christmas carol records from Pan Records in Seongsu (data/carol-records.js):
// limited-time, played on a record player at home (game/carol-music.js).
const RECORD_DESC = {
  en: 'A Christmas carol record. Put a record player cabinet or a jukebox in your home, walk up to it and tap Play a record. Limited time: gone 7 days after you buy it.',
  ko: '크리스마스 캐롤 LP예요. 집에 전축 장식장이나 주크박스를 놓고 앞에서 "판 틀기"를 눌러요. 기간제: 산 뒤 7일이 지나면 사라져요.',
  ja: 'クリスマスキャロルのレコード。家にレコードプレーヤーかジュークボックスを置き、近くで「レコードをかける」を押してください。期間限定：買ってから7日で消えます。',
  zh: '圣诞颂歌黑胶唱片。在家里放唱机柜或点唱机，走到旁边点“放唱片”。限时：购买7天后消失。',
};
const records = () => Object.fromEntries(CAROL_RECORDS.map(([id, song, name]) => [id, { emoji: '💿', name, desc: RECORD_DESC, price: RECORD_PRICE, secs: RECORD_SECS, record: song }]));
// Seongsu's Christmas home pop-up (core/xmas-decor.js): limited-time, 7 days
// from buying; buying one again adds 7 more days, once.
const XMAS_DESC = {
  piece: {
    en: 'Christmas decoration from Pop-up C in Seongsu. Put it in your home: Decorate at home, then pick it. Limited time: gone 7 days after you buy it.',
    ko: '성수 팝업 C에서 산 크리스마스 장식이에요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요. 기간제: 산 뒤 7일이 지나면 사라져요.',
    ja: '聖水ポップアップCのクリスマス飾り。家の「模様替え」で置けます。期間限定：買ってから7日で消えます。',
    zh: '在圣水快闪店C买的圣诞装饰。在家里点“装饰”就能摆放。限时：购买7天后消失。',
  },
  deco: {
    en: 'For your mini Christmas tree: walk up to the tree at home and tap Decorate the tree. Limited time: gone 7 days after you buy it.',
    ko: '미니 크리스마스 트리에 거는 장식이에요. 집에서 트리 앞으로 가서 "트리 꾸미기"를 눌러요. 기간제: 산 뒤 7일이 지나면 사라져요.',
    ja: 'ミニクリスマスツリーの飾り。家でツリーに近づいて「ツリーを飾る」を押してください。期間限定：買ってから7日で消えます。',
    zh: '挂在迷你圣诞树上的装饰。在家走到树前点“装饰圣诞树”。限时：购买7天后消失。',
  },
};
const xmasDecor = () => Object.fromEntries(XMAS_ITEMS.map(([id, emoji, name, piece]) => [id, { emoji, name, desc: XMAS_DESC[piece ? 'piece' : 'deco'], secs: XMAS_SECS, xmas: true, ...(piece ? { furniture: true } : { treeDeco: true }) }]));
const plushies = () => Object.fromEntries(Object.entries(PLUSHIES).map(([id, p]) => [id, { emoji: p.emoji, name: p.name, desc: PLUSH_DESC, plush: true }]));

const LEVEL_HOME_DESC = {
  en: 'A level reward: only levelling up gives it. Put it in your home: Decorate, then pick it. It can\'t be sold or given.',
  ko: '레벨 보상이에요. 레벨을 올려야만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요. 팔거나 선물할 수 없어요.',
  ja: 'レベル報酬です。レベルを上げた人だけがもらえます。家の「模様替え」で置けます。売ったり贈ったりできません。',
  zh: '等级奖励，只有升级才能得到。在家里点“装饰”就能摆放。不能出售或赠送。',
  es: 'Un premio de nivel: solo se consigue subiendo de nivel. Ponlo en tu casa: Decorar y elígelo. No se puede vender ni regalar.',
  fr: 'Une récompense de niveau : on ne l\'obtient qu\'en montant de niveau. Place-la chez toi avec Décorer. Impossible de la vendre ou de l\'offrir.',
  pt: 'Um prêmio de nível: só se ganha subindo de nível. Coloque em casa: toque em Decorar e escolha. Não pode ser vendido nem dado.',
  id: 'Hadiah level: hanya didapat dengan naik level. Taruh di rumahmu lewat Hias. Tidak bisa dijual atau dihadiahkan.',
  th: 'รางวัลเลเวล ได้จากการเพิ่มเลเวลเท่านั้น วางในบ้านได้โดยกดตกแต่ง ขายหรือให้เป็นของขวัญไม่ได้',
  vi: 'Phần thưởng cấp độ: chỉ có khi lên cấp. Đặt trong nhà bằng nút Trang trí. Không thể bán hay tặng.',
  ar: 'مكافأة مستوى: لا تُنال إلا برفع المستوى. ضعها في بيتك من زر التزيين. لا يمكن بيعها أو إهداؤها.',
};
export const ITEMS = {
  // The Euljiro basement escape room's keepsake (game/escape-room.js): given
  // by the server's record of getting out (supabase/116_escape.sql), never sold.
  'escape-press-proof': {
    emoji: '📜', furniture: true,
    name: { en: 'Euljiro Basement proof sheet', ko: '을지로 지하실 교정쇄 액자', ja: '乙支路地下室の校正刷り額', zh: '乙支路地下室校样画框' },
    desc: {
      en: 'The last sheet off the old press, framed. Only for those who got out of the Euljiro Basement escape room. Put it in your home: Decorate, then pick it.',
      ko: '오래된 인쇄기에서 찍은 마지막 한 장을 액자에 넣었어요. 을지로 지하실 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: '古い印刷機で刷った最後の一枚の額。乙支路地下室の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '老印刷机印出的最后一张，装在画框里。只有逃出乙支路地下室密室的人才能得到。在家里点“装饰”就能摆放。',
    },
  },
  // Night at the Shrine's keepsake (game/escape-shaman-ui.js): given by the
  // server's record of getting out, never sold.
  'escape-shaman-charm': {
    emoji: '🧧', furniture: true,
    name: { en: 'Night at the Shrine charm frame', ko: '신당의 밤 부적 액자', ja: '神堂の夜 お札の額', zh: '神堂之夜 符纸画框' },
    desc: {
      en: 'A yellow charm in red ink, framed: the one burnt for the child is gone, this is its twin. Only for those who got out of Night at the Shrine. Put it in your home: Decorate, then pick it.',
      ko: '노란 종이에 붉은 글씨 부적을 액자에 넣었어요. 아이를 배웅하며 태운 부적의 짝이에요. 신당의 밤 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: '黄色い紙に赤い字のお札の額。子どもを見送って燃やしたお札の片割れです。神堂の夜の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '黄纸红字的符，装在画框里，是送别孩子时烧掉的那张符的另一半。只有逃出神堂之夜密室的人才能得到。在家里点“装饰”就能摆放。',
    },
  },
  // The Hongdae escape room's keepsake (game/escape-hongdae-ui.js): given by
  // the server's record of getting out (supabase/120_escape_rooms.sql), never sold.
  'escape-hongdae-setlist': {
    emoji: '🎸', furniture: true,
    name: { en: 'Signed setlist, The Last Show', ko: '「마지막 공연」 사인 세트리스트 액자', ja: '「ラストショー」サイン入りセットリスト額', zh: '「最后一场演出」签名歌单画框' },
    desc: {
      en: 'The Neon Raccoons\' last setlist, signed by all four, framed. Only for those who got out of the Hongdae escape room. Put it in your home: Decorate, then pick it.',
      ko: '네온 라쿤 네 명이 모두 사인한 마지막 세트리스트를 액자에 넣었어요. 홍대 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'ネオン・ラクーンズの4人全員がサインした最後のセットリストの額。弘大の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '霓虹浣熊四人全部签名的最后一张歌单，装在画框里。只有逃出弘大密室的人才能得到。在家里点“装饰”就能摆放。',
    },
  },
  // The Seongsu pop-up escape room's keepsake (game/escape-seongsu-ui.js):
  // given by the server's record of getting out (supabase/121), never sold.
  'escape-golden-bori': {
    emoji: '🏆', furniture: true,
    name: { en: 'Golden BORI figure', ko: '황금 보리 피규어', ja: '黄金のボリ フィギュア', zh: '黄金波利公仔' },
    desc: {
      en: 'The limited golden BORI from the pop-up that opened on time. Only for those who got out of the Pop-up Eve escape room. Put it in your home: Decorate, then pick it.',
      ko: '제시간에 문을 연 팝업스토어의 한정판 황금 보리예요. 팝업 오픈 전야 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: '時間どおりにオープンしたポップアップの限定版、黄金のボリ。ポップアップ前夜の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '准时开业的快闪店的限定版黄金波利。只有逃出“快闪店开业前夜”密室的人才能得到。在家里点“装饰”就能摆放。',
    },
  },
  // The second hall's keepsake (core/escape-jewel-rules.js). Never sold.
  // The secret study's keepsake (game/escape-study-ui.js): the doctor's own
  // bookcase, given by the server's record of getting out (supabase/138), never sold.
  'escape-study-bookcase': {
    emoji: '📚', furniture: true,
    name: { en: 'Secret bookcase', ko: '비밀 책장', ja: '秘密の本棚', zh: '秘密书柜' },
    desc: {
      en: 'Dr. Geum\'s bookcase, with one book tied in gold thread. Only for those who got out of the Secret Study escape room. Put it in your home: Decorate, then pick it.',
      ko: '금비밀 박사의 책장이에요. 책 한 권에 금색 실이 묶여 있어요. 비밀서재 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'クム博士の本棚。一冊だけ金の糸が結ばれています。秘密の書斎の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '琴博士的书柜，其中一本书系着金线。只有逃出“秘密书房”密室的人才能得到。在家里点“装饰”就能摆放。',
    } },
  // Steel Prison's keepsake: the spoon from cell 304, ground flat, in a frame
  // (core/escape-prison-rules.js). Never sold, never traded.
  'escape-prison-spoon': {
    emoji: '🥄', furniture: true,
    name: { en: 'The spoon from cell 304', ko: '304호 숟가락 액자', ja: '304号室のスプーン', zh: '304号牢房的勺子' },
    desc: {
      en: 'A prison spoon, its tip ground flat on a concrete bed, in a small frame. Only for those who got out of the Steel Prison escape room. Put it in your home: Decorate, then pick it.',
      ko: '콘크리트 침대 모서리에 갈아 끝이 납작해진 교도소 숟가락을 작은 액자에 넣었어요. 강철교도소 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'コンクリートのベッドの角で先を平らに削った刑務所のスプーンを、小さな額に入れました。鋼鉄刑務所の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '在水泥床角磨平了头的监狱勺子，装在小相框里。只有逃出“钢铁监狱”密室的人才能得到。在家里点“装饰”就能摆放。',
    } },
  // The Midnight Masquerade's keepsake: the silver mask on a little stand
  // (core/escape-masque-rules.js). Never sold, never traded.
  'escape-masque-mask': {
    emoji: '🎭', furniture: true,
    name: { en: 'The silver mask of midnight', ko: '자정의 은빛 가면', ja: '真夜中の銀の仮面', zh: '午夜的银色面具' },
    desc: {
      en: 'The silver half mask from the Modu Grand\'s masked ball, a purple plume at its side, on a little gold stand. Only for those who found the guest not on the list. Put it in your home: Decorate, then pick it.',
      ko: '모두 그랜드호텔 가면무도회의 은빛 반가면. 옆에 보라색 깃털을 꽂아 작은 금색 받침에 올렸어요. 명단에 없는 손님을 찾아낸 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'モドゥ・グランドの仮面舞踏会の銀のハーフマスク。紫の羽根を添えて小さな金の台に飾りました。リストにない客を見つけた人だけがもらえます。家の「模様替え」で置けます。',
      zh: 'Modu大酒店假面舞会的银色半脸面具，侧边插着紫色羽毛，放在小金色支架上。只有找出名单外客人的人才能得到。在家里点“装饰”就能摆放。',
    } },
  // I Am the Culprit's keepsake: a small golden turtle on its cushion
  // (core/escape-double-rules.js). Never sold, never traded.
  'escape-double-turtle': {
    emoji: '🐢', furniture: true,
    name: { en: 'The little golden turtle', ko: '작은 황금 거북이', ja: '小さな黄金の亀', zh: '小金龟' },
    desc: {
      en: 'A small copy of the hotel\'s golden turtle, on a red velvet cushion. Only for those who cleared their own name in room 1107. Put it in your home: Decorate, then pick it.',
      ko: '호텔 로비의 황금 거북이를 작게 만들어 붉은 벨벳 방석에 올렸어요. 1107호에서 누명을 벗은 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'ホテルのロビーの黄金の亀を小さくかたどり、赤いベルベットのクッションにのせました。1107号室で濡れ衣を晴らした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '酒店大堂金龟的小型复制品，放在红丝绒垫上。只有在1107号房洗清冤屈的人才能得到。在家里点“装饰”就能摆放。',
    } },
  // Don't Look Away's keepsake: a small jointed wooden mannequin
  // (core/escape-mannequin-rules.js). Never sold, never traded.
  'escape-mannequin-doll': {
    emoji: '🪆', furniture: true,
    name: { en: 'The little wooden mannequin', ko: '작은 나무 마네킹', ja: '小さな木のマネキン', zh: '小木头人偶' },
    desc: {
      en: 'A jointed wooden mannequin with a red scarf, one arm raised. Only for those who walked out of the clothes mall in the morning. It does not move. Put it in your home: Decorate, then pick it.',
      ko: '빨간 목도리를 두르고 한 팔을 든 관절 나무 마네킹이에요. 새벽 의류 상가를 걸어서 빠져나온 사람만 받아요. 움직이지 않아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: '赤いマフラーを巻き、片腕を上げた関節つきの木のマネキン。夜明けに衣料ビルから歩いて出た人だけがもらえます。動きません。家の「模様替え」で置けます。',
      zh: '围着红围巾、举起一只手臂的关节木偶。只有在清晨走出服装商场的人才能得到。它不会动。在家里点“装饰”就能摆放。',
    } },
  // Seoul Station's escape room's keepsake: the departure board at 00:17
  // (core/escape-train-rules.js). Never sold.
  'escape-train-board': {
    emoji: '🚉', furniture: true,
    name: { en: 'The 00:17 departure board', ko: '00:17 전광판', ja: '00:17の発車標', zh: '00:17发车牌' },
    desc: {
      en: 'A small departure board, lit at 00:17. Only for those who got out of the Seoul Station escape room. Put it in your home: Decorate, then pick it.',
      ko: '00:17이 켜진 작은 전광판이에요. 서울역 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: '「00:17」と光る小さな発車標。ソウル駅の脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '亮着“00:17”的小发车牌。只有逃出首尔站密室的人才能得到。在家里点“装饰”就能摆放。',
    } },
  'escape-jewel-case': {
    emoji: '💎', furniture: true,
    name: { en: 'The Moon of Seoul, in its case', ko: '「서울의 달」 유리 진열장', ja: '「ソウルの月」ガラスケース', zh: '《首尔之月》玻璃展柜' },
    desc: {
      en: 'A glass copy of the stone, in a small show case with the magpie-and-tiger scroll behind it. Only for teams that got out of the Gangnam gallery\'s second hall. Put it in your home: Decorate, then pick it.',
      ko: '그날 밤의 보석을 유리로 본뜬 것과 까치호랑이 족자를 작은 진열장에 넣었어요. 강남 갤러리 2관 방탈출을 탈출한 팀만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'あの夜の宝石のガラスの写しと、カササギと虎の掛け軸を小さなケースに入れました。江南ギャラリー2館の脱出ゲームをクリアしたチームだけがもらえます。家の「模様替え」で置けます。',
      zh: '把那晚的宝石做成玻璃仿品，和喜鹊老虎挂轴一起放进小展柜。只有逃出江南画廊二馆密室的队伍才能得到。在家里点“装饰”就能摆放。',
    },
  },
  // The Gangnam gallery escape room's keepsake: a framed copy of the
  // painting saved from the auction (core/escape-gangnam-rules.js). Never sold.
  'escape-gangnam-frame': {
    emoji: '🖼️', furniture: true,
    name: { en: 'Birds in Moonlight, gold frame', ko: '「달밤의 새」 금박 액자', ja: '「月夜の鳥」金箔の額', zh: '《月夜之鸟》金箔画框' },
    desc: {
      en: 'A copy of the painting you saved the night before the auction, in a gold frame. Only for those who got out of the Gangnam gallery escape room. Put it in your home: Decorate, then pick it.',
      ko: '경매 전날 밤 지켜 낸 그림의 복제화를 금박 액자에 넣었어요. 강남 갤러리 방탈출을 탈출한 사람만 받아요. 내 집에서 "꾸미기"를 누르고 골라서 놓아요.',
      ja: 'オークション前夜に守った絵の複製を金箔の額に入れました。江南ギャラリーの脱出ゲームをクリアした人だけがもらえます。家の「模様替え」で置けます。',
      zh: '把拍卖前夜守住的那幅画的复制品装进金箔画框。只有逃出江南画廊密室的人才能得到。在家里点“装饰”就能摆放。',
    },
  },
  tandem: {
    emoji: '🚲',
    name: { en: 'Tandem bike', ko: '2인 자전거', ja: '2人乗り自転車', zh: '双人自行车' },
    desc: {
      en: 'Two seats: you steer, a friend rides on the back. Ride it, walk up to someone and invite them.',
      ko: '두 명이 타는 자전거예요. 내가 운전하고 친구는 뒤에 타요. 타고 가서 옆 사람을 초대하세요.',
      ja: '2人乗り。あなたが運転して、友だちは後ろに乗ります。乗って近くの人を招待しましょう。',
      zh: '两个座位：你来骑，朋友坐后面。骑上车，走到别人旁边邀请他们。',
    },
  },
  car: {
    emoji: '🏎️',
    name: { en: 'Red open sports car', ko: '빨간 오픈 스포츠카', ja: '赤いオープンスポーツカー', zh: '红色敞篷跑车', es: 'Deportivo descapotable rojo', ar: 'سيارة رياضية حمراء مكشوفة', vi: 'Xe thể thao mui trần màu đỏ', fr: 'Voiture de sport rouge décapotable', pt: "Carro esportivo conversível vermelho", th: 'รถสปอร์ตเปิดประทุนสีแดง', id: 'Mobil sport merah atap terbuka' },
    desc: {
      en: 'A low two-seater with the top down. Drive anywhere, alleys too, and invite one friend to the passenger seat.',
      ko: '지붕이 열린 낮은 2인승 스포츠카예요. 골목까지 어디든 달릴 수 있고, 옆자리에 친구 한 명을 태울 수 있어요.',
      ja: '屋根の開いた低い2人乗りスポーツカー。路地までどこでも走れて、助手席に友だちを1人乗せられます。',
      zh: '敞篷低趴双座跑车。哪里都能开，小巷也行，副驾驶可以邀请一位朋友。',
      es: 'Un biplaza bajo y descapotable. Conduce por todas partes, callejones incluidos, e invita a un amigo al asiento del copiloto.', ar: 'سيارة منخفضة بمقعدين وسقف مفتوح. قُدها إلى أي مكان، حتى الأزقة، وادعُ صديقًا إلى مقعد الراكب.', vi: 'Xe thể thao hai chỗ gầm thấp, mui trần. Lái đi đâu cũng được, kể cả hẻm, và mời một người bạn ngồi ghế phụ.', fr: 'Une biplace basse, capote baissée. Roule partout, ruelles comprises, et invite un ami sur le siège passager.', pt: "Um dois-lugares baixo e sem capota. Dirija por todo lado, até em vielas, e convide um amigo para o banco do passageiro.", th: 'รถสองที่นั่งเตี้ยๆ เปิดประทุน ขับได้ทุกที่รวมถึงในซอย และชวนเพื่อนหนึ่งคนนั่งข้างคนขับได้', id: 'Mobil dua kursi yang rendah dengan atap terbuka. Bisa ke mana saja, gang juga, dan ajak satu teman di kursi penumpang.',
    },
  },
  limo: {
    emoji: '🚘',
    name: { en: 'Grand limousine', ko: '럭셔리 리무진', ja: '高級リムジン', zh: '豪华轿车', es: 'Limusina de lujo', ar: 'ليموزين فاخرة', vi: 'Limousine sang trọng', fr: 'Grande limousine', pt: "Limusine de luxo", th: 'ลีมูซีนหรู', id: 'Limusin mewah' },
    desc: {
      en: 'A pearl-white four-seater with a tall chrome grille and a silver winged crest. Drive anywhere and invite three friends.',
      ko: '높은 크롬 그릴과 은색 날개 엠블럼의 진주색 4인승 리무진이에요. 어디든 달릴 수 있고 친구 세 명을 태울 수 있어요.',
      ja: '背の高いクロームグリルと銀の翼のエンブレムのパールホワイト4人乗り。どこでも走れて、友だち3人を乗せられます。',
      zh: '珍珠白四座豪华轿车，高耸的镀铬格栅和银色飞翼徽标。哪里都能开，可以载三位朋友。',
      es: 'Una limusina blanco perla de cuatro plazas con parrilla cromada y emblema alado plateado. Conduce por todas partes e invita a tres amigos.', ar: 'ليموزين بأربعة مقاعد بلون اللؤلؤ مع شبكة كروم عالية وشعار مجنّح فضي. قُدها إلى أي مكان وادعُ ثلاثة أصدقاء.', vi: 'Limousine bốn chỗ màu trắng ngọc trai với lưới tản nhiệt mạ crôm cao và biểu tượng đôi cánh bạc. Lái đi đâu cũng được và mời ba người bạn.', fr: 'Une quatre places blanc nacré avec une haute calandre chromée et un emblème ailé argenté. Roule partout et invite trois amis.', pt: "Uma limusine branco-pérola de quatro lugares, com grade cromada alta e um emblema prateado com asas. Dirija por todo lado e convide três amigos.", th: 'รถสี่ที่นั่งสีขาวมุก กระจังหน้าโครเมียมสูงและตราปีกสีเงิน ขับได้ทุกที่และชวนเพื่อนได้สามคน', id: 'Limusin empat kursi putih mutiara dengan gril krom tinggi dan lambang sayap perak. Bisa ke mana saja dan ajak tiga teman.',
    },
  },
  moto: {
    emoji: '🏍️',
    name: { en: 'Red sports motorbike + helmet', ko: '빨간 스포츠 오토바이 + 헬멧', ja: '赤いスポーツバイク＋ヘルメット', zh: '红色运动摩托车＋头盔' },
    desc: {
      en: 'Fast and loud red. Ride it from the Vehicle button; the matching helmet goes on automatically.',
      ko: '빠르고 멋진 빨간 오토바이예요. "탈것" 버튼에서 타면 같은 색 헬멧을 자동으로 써요.',
      ja: '速くてかっこいい赤いバイク。「乗り物」ボタンから乗るとおそろいのヘルメットを自動でかぶります。',
      zh: '又快又酷的红色摩托车。点“交通工具”骑上，会自动戴上同色头盔。',
    },
  },
  // Printed T-shirts: worn from the bag (prints in core/tee-prints.js).
  'tee-simurugi': {
    emoji: '👕',
    tee: 'simurugi',
    name: { en: 'Simurugi tee', ko: '시무룩이 티셔츠', ja: 'シムルギTシャツ', zh: '闷闷鬼T恤' },
    desc: {
      en: 'A fluffy critter with a very sulky face. Tap Wear to put it on.',
      ko: '잔뜩 시무룩한 얼굴의 복슬복슬한 친구예요. "입기"를 누르면 입어요.',
      ja: 'すごくふてくされた顔のふわふわの子。「着る」で着られます。',
      zh: '一只一脸闷闷不乐的毛茸茸小家伙。点“穿上”即可穿上。',
    },
  },
  // Everyday clothes from the clothes shop (Daily Closet): wear them instead
  // of your T-shirt. The ids are the old costume ids, so bought items carry over.
  ...outfits({
    'outfit-rogue': [60, '🧥', { en: 'Denim jacket', ko: '청재킷', ja: 'デニムジャケット', zh: '牛仔夹克', es: 'Chaqueta vaquera', ar: 'سترة جينز', vi: 'Áo khoác jean', fr: 'Veste en jean', pt: "Jaqueta jeans", th: 'แจ็กเก็ตยีนส์', id: 'Jaket denim' }],
    'outfit-ranger': [60, '👔', { en: 'Linen shirt & bandana', ko: '린넨 셔츠와 반다나', ja: 'リネンシャツとバンダナ', zh: '亚麻衬衫和方巾', es: 'Camisa de lino y pañuelo', ar: 'قميص كتان ومنديل', vi: 'Áo sơ mi linen và khăn bandana', fr: 'Chemise en lin et bandana', pt: "Camisa de linho e bandana", th: 'เสื้อเชิ้ตลินินและผ้าโพกหัว', id: 'Kemeja linen & bandana' }],
    'outfit-barbarian': [80, '🎽', { en: 'Sleeveless top & shorts', ko: '민소매와 반바지', ja: 'タンクトップと短パン', zh: '背心和短裤', es: 'Camiseta sin mangas y shorts', ar: 'قميص بلا أكمام وشورت', vi: 'Áo ba lỗ và quần short', fr: 'Débardeur et short', pt: "Regata e shorts", th: 'เสื้อกล้ามและกางเกงขาสั้น', id: 'Kaos tanpa lengan & celana pendek' }],
    'outfit-hooded': [100, '🩶', { en: 'Grey hoodie', ko: '회색 후드티', ja: 'グレーのパーカー', zh: '灰色连帽卫衣', es: 'Sudadera gris con capucha', ar: 'هودي رمادي', vi: 'Áo hoodie xám', fr: 'Sweat à capuche gris', pt: "Moletom cinza", th: 'ฮู้ดดี้สีเทา', id: 'Hoodie abu-abu' }],
    'outfit-knight': [120, '🤍', { en: 'Puffer jacket', ko: '숏패딩', ja: 'ショートダウン', zh: '短款羽绒服', es: 'Chaqueta acolchada', ar: 'سترة منفوخة', vi: 'Áo phao ngắn', fr: 'Doudoune', pt: "Jaqueta puffer", th: 'เสื้อขนเป็ด', id: 'Jaket puffer' }],
    'outfit-mage': [150, '🖤', { en: 'Long padded coat', ko: '롱패딩', ja: 'ロングダウンコート', zh: '长款羽绒服', es: 'Abrigo acolchado largo', ar: 'معطف منفوخ طويل', vi: 'Áo phao dài', fr: 'Long manteau matelassé', pt: "Casaco acolchoado longo", th: 'เสื้อโค้ตบุนวมตัวยาว', id: 'Mantel puffer panjang' }],
  }),
  // The other clothes shops: clothes, trousers, shoes and accessories.
  ...WEARABLES,
  // Level rewards for your home (core/level-rewards.js): given by the server's
  // record of the pick (supabase/167), never sold.
  ...Object.fromEntries(REWARD_PIECES.map((p) => [p.id, { emoji: p.emoji, furniture: true, reward: true, name: p.name, desc: LEVEL_HOME_DESC }])),
  // Claw and ten-second machine prizes (core/plushies.js).
  ...plushies(),
  // The balloon booth's gold medal prize (core/arcade.js GALLERY_GOLD_PRIZE).
  'plush-bear-small': {
    emoji: '🧸', plush: true,
    name: { en: 'Small teddy bear', ko: '작은 곰인형', ja: '小さなくまのぬいぐるみ', zh: '小泰迪熊', es: 'Osito de peluche', id: 'Boneka beruang kecil', vi: 'Gấu bông nhỏ', fr: 'Petit ours en peluche', pt: "Ursinho de pelúcia pequeno", th: 'ตุ๊กตาหมีตัวเล็ก', ar: 'دب محشو صغير' },
    desc: {
      en: 'A gold medal prize from the balloon shooting gallery in Modu Land. Put it in your home: Decorate at home, then pick it.',
      ko: '모두랜드 풍선 사격 금메달 선물이에요. 내 집에서 "꾸미기"를 누르고 골라서 놓을 수 있어요.',
      ja: 'モドゥランドの風船射的、金メダルの景品。家の「模様替え」で置けます。',
      zh: 'Modu乐园气球射击的金牌奖品。在家里点“装饰”就能摆放。',
    },
  },
  // Lamps for your home, from the lighting shops on Cheonggyecheon-ro (furniture.js).
  ...lamps(),
  // Furniture from the furniture shops on Euljiro (furniture-shop.js).
  ...homeFurniture(),
  // Wallpaper and flooring from the wallpaper shops on Euljiro (home-finish.js).
  ...finishes(),
  // Christmas home decorations from Seongsu's Pop-up C (xmas-decor.js).
  ...xmasDecor(),
  ...tanks(),
  // Pot plants from the greenhouse shop in Seoul Botanic Park (house-plants.js).
  ...plants(),
  // Board game sets from the board game café (board-game-sets.js).
  ...boardSets(),
  // Christmas carol records (data/carol-records.js): limited-time.
  ...records(),
  // Pets: adopted for money (price), or by code only (no price).
  // Adopted at animal cafés (stores.json "adopt"): the Maltese and the poodle
  // at the retriever café, the two cats at the cat café, and the price is the
  // adoption fee. The shiba, chinchilla and guinea pig stay here so pets players
  // already own keep working (and the chinchilla / guinea pig codes still give them).
  // Prices follow Korean pet-shop prices, listed in ₩1,000s (a toy poodle is
  // about ₩400,000), so a pet costs far more than a perfume or a jacket.
  ...pets({
    'pet-maltese': [400, '🐶', { kind: 'dog', name: '몽이', rom: 'Mongi', color: '#fbf8f2', accent: '#efe6da', scale: 0.85 }, { en: 'Maltese · Mongi', ko: '말티즈 · 몽이', ja: 'マルチーズ · モンイ', zh: '马尔济斯 · 萌萌' }],
    'pet-poodle': [400, '🐩', { kind: 'dog', name: '보리', rom: 'Bori', color: '#d9a066', accent: '#f3d9b8', scale: 0.85 }, { en: 'Toy poodle · Bori', ko: '토이푸들 · 보리', ja: 'トイプードル · ボリ', zh: '玩具贵宾 · 大麦' }],
    'pet-shiba': [800, '🐕', { kind: 'dog', name: '콩떡', rom: 'Kongtteok', color: '#e39a4f', accent: '#fff3e3', scale: 0.95 }, { en: 'Shiba · Kongtteok', ko: '시바견 · 콩떡', ja: '柴犬 · コントク', zh: '柴犬 · 豆糕' }],
    'pet-cheesecat': [250, '🐱', { kind: 'cat', name: '레오', rom: 'Leo', color: '#ffc864', accent: '#fff4e6', scale: 0.9 }, { en: 'Cheese tabby · Leo', ko: '치즈 고양이 · 레오', ja: '茶トラ · レオ', zh: '橘猫 · 雷欧' }],
    'pet-bluecat': [500, '🐈', { kind: 'cat', name: '아톰', rom: 'Atom', color: '#8e98a6', accent: '#d9dee5', scale: 0.9 }, { en: 'Russian Blue · Atom', ko: '러시안블루 · 아톰', ja: 'ロシアンブルー · アトム', zh: '俄罗斯蓝猫 · 阿童木' }],
    'pet-blackcat': [350, '🐈‍⬛', { kind: 'cat', name: '까망이', rom: 'Kkamang', color: '#3b3436', accent: '#fff4e6', scale: 0.9 }, { en: 'Black cat · Kkamang', ko: '검은 고양이 · 까망이', ja: '黒猫 · カマンイ', zh: '黑猫 · 小黑' }], // (the cat café's own black cat, until Yozi 2026-12-01 let it be adopted)
    'pet-greyparrot': [1800, '🦜', { kind: 'bird', name: '코코', rom: 'Koko', color: '#9a9fa8', accent: '#c9322b', scale: 1 }, { en: 'African grey parrot · Koko', ko: '회색앵무 · 코코', ja: 'ヨウム · ココ', zh: '非洲灰鹦鹉 · 可可' }],
    'pet-chinchilla': [400, '🐭', { kind: 'chinchilla', name: '솜이', rom: 'Somi', color: '#b9b6b8', accent: '#f1eeee', scale: 0.8 }, { en: 'Chinchilla · Somi', ko: '친칠라 · 솜이', ja: 'チンチラ · ソミ', zh: '龙猫 · 棉棉' }],
    'pet-guineapig': [60, '🐹', { kind: 'guineapig', name: '꿀떡', rom: 'Kkultteok', color: '#b4733f', accent: '#fff4e6', scale: 0.8 }, { en: 'Guinea pig · Kkultteok', ko: '기니피그 · 꿀떡', ja: 'モルモット · クルトク', zh: '豚鼠 · 蜜糕' }],
    'pet-golden': [0, '🦮', { kind: 'dog', name: '누룽지', rom: 'Nurungji', color: '#e2a85a', accent: '#c98a3e', scale: 1.25, earStyle: 'golden' }, { en: 'Golden retriever · Nurungji', ko: '골든리트리버 · 누룽지', ja: 'ゴールデンレトリバー · ヌルンジ', zh: '金毛寻回犬 · 锅巴', es: 'Golden retriever · Nurungji', fr: 'Golden retriever · Nurungji', pt: "Golden retriever · Nurungji", vi: 'Golden retriever · Nurungji', id: 'Golden retriever · Nurungji', th: 'โกลเดนรีทรีฟเวอร์ · นูรุงจี', ar: 'غولدن ريتريفر · نورونغجي' }],
    'pet-monkey': [0, '🐵', { kind: 'monkey', name: '바나', rom: 'Bana', color: '#8a5a3a', accent: '#f0d2b0', scale: 0.9 }, { en: 'Little monkey · Bana', ko: '아기 원숭이 · 바나', ja: '子ザル · バナ', zh: '小猴子 · 巴纳' }],
  }),
  // Santa's present (game/santa-hunt.js, Christmas 2026): a little reindeer
  // with antlers and a red nose, to walk for 7 days. A dog underneath (it
  // walks, fetches and pulls the sleigh like one); `rudolph` dresses it.
  'pet-rudolph': {
    emoji: '🦌', price: null, secs: 7 * 24 * 3600,
    pet: { kind: 'dog', rudolph: true, name: '루돌프', rom: 'Rudolph', color: '#9b6a45', accent: '#f1e2cb', scale: 1 },
    name: { en: 'Reindeer · Rudolph', ko: '아기 순록 · 루돌프', ja: 'トナカイ · ルドルフ', zh: '驯鹿 · 鲁道夫', es: 'Reno · Rudolph', fr: 'Renne · Rudolph', pt: 'Rena · Rudolph', vi: 'Tuần lộc · Rudolph', id: 'Rusa kutub · Rudolph', th: 'กวางเรนเดียร์ · รูดอล์ฟ', ar: 'رنة · رودولف' },
    desc: {
      en: "Santa's present: walk it for 7 days, then it goes home to Rovaniemi. Pets sometimes poop: clean it up quickly or you get a fine.",
      ko: '산타의 선물이에요. 7일 동안 함께 다니고, 그다음엔 로바니에미로 돌아가요. 가끔 똥을 싸니 바로 치워 주세요.',
      ja: 'サンタからのプレゼント。7日間一緒に歩けて、そのあとロヴァニエミへ帰ります。たまにフンをするので、すぐ片付けてね。',
      zh: '圣诞老人的礼物：可以一起散步7天，之后它会回罗瓦涅米。偶尔会便便，要马上清理。',
    },
  },
};

const KEY = 'mk.items';
const COPIES = 'mk.itemN'; // { id: extra copies } for home pieces owned more than once

// Home pieces you can own more than one of (Yozi 2026-11-24: a second chair,
// a second plant). Not fish tanks (their fish are kept per tank kind), not the
// fridge, washer or microwave (one store and one wash per home: game/appliances.js),
// not the big TVs (one of each size: how it's mounted is kept per size,
// core/tv-pieces.js), and not wallpaper or floors (one of each covers the room).
const ONE_ONLY = new Set([...REWARD_PIECES.map((p) => p.id), 'escape-press-proof', 'escape-shaman-charm', 'escape-hongdae-setlist', 'escape-golden-bori', 'escape-gangnam-frame', 'escape-jewel-case', 'escape-study-bookcase', 'escape-train-board', 'escape-prison-spoon', 'escape-masque-mask', 'escape-double-turtle', 'escape-mannequin-doll', ...TANK_IDS.map(([id]) => id), ...Object.keys(APPLIANCE_KIND), ...TV_IDS, ...XMAS_ITEMS.map(([id]) => id), ...WINTER_TIMED]); // (and the limited-time Christmas and winter pieces: buying one again adds days instead)
export const canHaveMany = (id) => !!(ITEMS[id]?.furniture || ITEMS[id]?.lamp || PLUSHIES[id]) && !ONE_ONLY.has(id);
const MAX_COPIES = 20; // of one piece (a home holds 60 pieces in all)

export class Inventory {
  constructor() {
    try { this.ids = new Set(JSON.parse(localStorage.getItem(KEY) || '[]').filter((id) => ITEMS[id])); } catch { this.ids = new Set(); }
    this.extra = {};
    try {
      for (const [id, n] of Object.entries(JSON.parse(localStorage.getItem(COPIES) || '{}') || {})) {
        if (this.ids.has(id) && canHaveMany(id) && n >= 1) this.extra[id] = Math.min(MAX_COPIES - 1, Math.floor(n));
      }
    } catch { /* broken save */ }
  }
  has(id) { return this.ids.has(id); }
  list() { return [...this.ids]; }
  // How many of this I own (0, 1, or more for home pieces).
  count(id) { return this.ids.has(id) ? 1 + (this.extra[id] || 0) : 0; }
  // Returns the ids that were new.
  add(...ids) {
    const added = ids.filter((id) => ITEMS[id] && !this.ids.has(id));
    added.forEach((id) => this.ids.add(id));
    this._save();
    return added;
  }
  // One more of a home piece (bought or given again). False if it can't be
  // had twice, or there are already MAX_COPIES.
  addCopy(id) {
    if (!this.ids.has(id)) return this.add(id).length > 0;
    if (!canHaveMany(id) || this.count(id) >= MAX_COPIES) return false;
    this.extra[id] = (this.extra[id] || 0) + 1;
    this._save();
    return true;
  }
  // May I get one more of this? (Not had yet, or a home piece below the cap.)
  canAdd(id) { return !!ITEMS[id] && (!this.ids.has(id) || (canHaveMany(id) && this.count(id) < MAX_COPIES)); }
  // Take one out (sold at a second-hand shop). Returns true if it was there.
  remove(id) {
    if (this.extra[id]) { if (!--this.extra[id]) delete this.extra[id]; this._save(); return true; }
    if (!this.ids.delete(id)) return false;
    this._save();
    return true;
  }
  _save() {
    try {
      localStorage.setItem(KEY, JSON.stringify([...this.ids]));
      if (Object.keys(this.extra).length) localStorage.setItem(COPIES, JSON.stringify(this.extra)); else localStorage.removeItem(COPIES);
    } catch { /* storage blocked */ }
  }
}

// Developer codes, typed in chat as "/<code>" (no keyword, and a wrong
// code looks like any unknown command, so nothing hints they exist). Only their SHA-256
// is in the code. This keeps them out of plain sight but is NOT security:
// anyone can change their own browser. Real paid items must be checked on
// a server.
const CODES = {
  f368f463b616dadfcdc26126130b67a47f6faad781488925bb175e2240a26e10: Object.keys(ITEMS), // master: every item
  '378fc355ed89c5e4b9ba305012dea3f4c739e2fbcd5accdbf6a19bfb53f3ac52': ['car'],
  '9db9efa6cfeea17db7046ae247534ec49bf53b49f8e953416db0037e44145c44': ['car', 'limo'], // open sports car + limousine
  '6a4ae2320b9c19a6c29ba13e9daeb1a1aad96880fa89d9b9dd813c0785b2446b': ['moto'], // the red sports motorbike and helmet
  '1ce34a27523c7405edbff33ab0e1ca61f755f21714248edd4895e63d98c2f001': ['tee-simurugi'],
  // Pet codes. Only two dogs and two cats can be adopted, so the
  // chinchilla and guinea pig come from these codes (the monkey is code only,
  // since monkeys are not sold as pets in Korean pet shops).
  '5f91cb75c870dad21a6e9625a81fe0a7077a7fbe6a5e97f26c4e8bda3452e23c': ['pet-chinchilla'],
  bb28a6154fa42b99d0562f75e5167c61e49b69697ab09c65fc6deef34c5dcd48: ['pet-guineapig'],
  '8580d0842fc4424e83d6dc7f6672a93e519a96ca7dd549afdb31fffbabb245da': ['pet-monkey'],
  '90398d4f6612bb38379cd693e3573dc5cffa193ad323ad6dd4dae5c7292a3d05': ['pet-golden'], // a golden retriever, code only (the café's retrievers are not for adoption)
};

// Developer coin codes: "/<word><number>" adds that many coins, every time
// it is used. Only a hash of the word is kept here (upper/lower case is
// ignored, so a phone capitalising the first letter still works).
const COIN_WORDS = new Set([
  '5777947ba432a8c77c12a0884efb8ca8cc05f800c5d99c9fb8de86da2fd5d7b3',
  '810dbb5420f3d556859e5c8f068457205b57fa8b6ea5ee647c8a86cd994e4106', // Yozi 2026-12-02
]);
export const COIN_CODE_MAX = 100000000000; // operators only (the server pays no one else); 086
// The coins a code gives with the given word hashes (0 when it is not one).
// Typed loosely too: "word 100,000", "word100000원", full-width digits.
export async function coinsFor(code, words = COIN_WORDS) {
  const s = String(code).normalize('NFKC').trim().replace(/\s*(원|won|₩)$/i, '');
  const m = /^(\D+?)\s*(\d[\d,. ]*)$/.exec(s);
  if (!m || !globalThis.crypto?.subtle) return 0;
  const n = Math.min(Number(m[2].replace(/[,. ]/g, '')), COIN_CODE_MAX);
  if (!(n > 0)) return 0;
  return words.has(await sha256(m[1].toLowerCase())) ? n : 0;
}
export async function coinCode(code) {
  return coinsFor(code);
}

// Event codes for players: "./EVENTSTART1" (any letter case) gives coins,
// once per device. A separate, simple format from the developer codes.
const EVENT_CODES = {
  '47535964edcf32113829b020570df4d48917a2ae0e6d4f3cd2777e72ab5ef786': { id: 'eventstart1', coins: 100000 }, // early players
};
export const isEventCode = (text) => /^\.\/[A-Za-z0-9_-]{2,40}$/.test(String(text).trim());
export async function eventCode(text) {
  if (!isEventCode(text) || !globalThis.crypto?.subtle) return null;
  return EVENT_CODES[await sha256(String(text).trim().slice(2).toUpperCase())] || null;
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text).trim()));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// The item ids a code unlocks, or null.
export async function redeemCode(code) {
  if (!globalThis.crypto?.subtle) return null;
  // A phone may capitalise the first letter, so lower case is tried too.
  return CODES[await sha256(code)] || CODES[await sha256(String(code).toLowerCase())] || null;
}

export async function isMasterCode(code) {
  return (await redeemCode(code))?.length === Object.keys(ITEMS).length;
}

// Ride messages (tandem bike and car) travel on the emote channel as
// 'tandem:<verb>:<target id>[:<seat>]'.
export function parseTandem(e) {
  const m = /^tandem:(invite|join|leave|end):([\w-]{1,64})(?::(\d))?$/.exec(String(e));
  return m ? { verb: m[1], target: m[2], seat: m[3] ? Number(m[3]) : 0 } : null;
}
export const tandemMsg = (verb, target, seat) => `tandem:${verb}:${target}${seat ? ':' + seat : ''}`;
