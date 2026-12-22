// Information Centers: the words the street needs (the area names shown
// when you walk into a neighbourhood, the first-time hint that points new
// players to a center, the guides' name tags). The guides' panel itself
// (ui/info-ui.js) downloads the first time a guide is asked.
import { L } from './pocha-ui.js';

const T = {
  title: { en: 'Information Center', ko: '안내센터', ja: 'インフォメーションセンター', zh: '信息中心' },
  intro: {
    en: 'Welcome! Here is everything you can do around town. Tap "Go" and the guide line takes you there.',
    ko: '어서 오세요! 이 동네에서 할 수 있는 것들을 모았어요. "가기"를 누르면 길 안내 선이 데려다줘요.',
    ja: 'ようこそ！この街でできることをまとめました。「行く」を押すと道案内が表示されます。',
    zh: '欢迎！这里汇总了城里能做的事。点“前往”就会显示路线。',
  },
  go: { en: 'Go', ko: '가기', ja: '行く', zh: '前往', es: 'Ir', id: 'Pergi', vi: 'Đi', fr: 'Y aller', pt: "Ir", th: 'ไป', ar: 'اذهب' },
  gameGuide: { en: 'Game Guide', ko: '게임 안내', ja: 'ゲーム案内', zh: '游戏向导', es: 'Guía del juego', id: 'Pemandu Game', vi: 'Hướng dẫn trò chơi', fr: 'Guide du jeu', pt: "Guia do jogo", th: 'คู่มือเกม', ar: 'مرشد اللعبة' },
  areaGuide: { en: 'Area Guide', ko: '지역 안내', ja: 'エリア案内', zh: '地区向导', es: 'Guía de la zona', id: 'Pemandu Area', vi: 'Hướng dẫn khu vực', fr: 'Guide du quartier', pt: "Guia da região", th: 'คู่มือพื้นที่', ar: 'مرشد المنطقة' },
  askGame: { en: 'Ask about the game', ko: '게임 안내 듣기', ja: 'ゲームについて聞く', zh: '询问游戏玩法', es: 'Preguntar por el juego', id: 'Tanya soal game', vi: 'Hỏi về trò chơi', fr: 'Questions sur le jeu', pt: "Perguntar sobre o jogo", th: 'ถามเรื่องเกม', ar: 'اسأل عن اللعبة' },
  askArea: { en: 'Ask about {name}', ko: '{name} 안내 듣기', ja: '{name}について聞く', zh: '询问{name}', es: 'Preguntar por {name}', id: 'Tanya soal {name}', vi: 'Hỏi về {name}', fr: 'Questions sur {name}', pt: "Perguntar sobre {name}", th: 'ถามเรื่อง {name}', ar: 'اسأل عن {name}' },
  gameTitle: { en: 'Game guide', ko: '게임 안내', ja: 'ゲーム案内', zh: '游戏指南', es: 'Guía del juego', id: 'Panduan game', vi: 'Hướng dẫn trò chơi', fr: 'Guide du jeu', pt: "Guia do jogo", th: 'คู่มือเกม', ar: 'دليل اللعبة' },
  gameIntro: {
    en: 'Here is how things work in Modu Seoul. Ask my colleague next to me about places in this neighbourhood.',
    ko: '모두서울에서 할 수 있는 것들을 알려 드릴게요. 이 동네 장소는 옆 동료에게 물어보세요.',
    ja: 'モドゥ・ソウルの遊び方をご案内します。この辺りの場所は隣の同僚に聞いてください。',
    zh: '这里介绍Modu Seoul的玩法。这一带有哪些地方，请问我旁边的同事。',
    es: 'Así funciona Modu Seoul. Pregunta a mi compañero de al lado por los lugares de este barrio.',
    id: 'Begini cara main di Modu Seoul. Tanyakan tempat-tempat di sekitar sini ke rekan di sebelahku.',
    vi: 'Đây là cách chơi Modu Seoul. Hỏi đồng nghiệp bên cạnh tôi về các địa điểm trong khu này nhé.',
    fr: 'Voici comment ça marche dans Modu Seoul. Demande à mon collègue à côté pour les lieux de ce quartier.', pt: "É assim que as coisas funcionam em Modu Seoul. Pergunte ao meu colega aqui do lado sobre os lugares deste bairro.",
    th: 'นี่คือวิธีเล่นใน Modu Seoul ถ้าอยากรู้เรื่องสถานที่ในย่านนี้ ถามเพื่อนร่วมงานข้างๆ ฉันได้เลย',
    ar: 'إليك كيف تسير الأمور في Modu Seoul. اسأل زميلي بجانبي عن أماكن هذا الحي.',
  },
  areaTitle: { en: '{name} guide', ko: '{name} 안내', ja: '{name}案内', zh: '{name}指南', es: 'Guía de {name}', id: 'Panduan {name}', vi: 'Hướng dẫn {name}', fr: 'Guide de {name}', pt: "Guia de {name}", th: 'คู่มือ {name}', ar: 'دليل {name}' },
  morePlaces: { en: 'More places here', ko: '이 동네의 다른 곳', ja: 'この辺りのほかの場所', zh: '这一带的其他地方', es: 'Más lugares aquí', id: 'Tempat lain di sini', vi: 'Thêm địa điểm ở đây', fr: 'Plus de lieux ici', pt: "Mais lugares aqui", th: 'สถานที่อื่นๆ ที่นี่', ar: 'أماكن أخرى هنا' },
  otherAreas: { en: 'Other neighbourhoods', ko: '다른 동네', ja: 'ほかのエリア', zh: '其他街区', es: 'Otros barrios', id: 'Lingkungan lain', vi: 'Khu khác', fr: 'Autres quartiers', pt: "Outros bairros", th: 'ย่านอื่นๆ', ar: 'أحياء أخرى' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭' },
  hint: {
    en: 'New here? Visit the Information Center by the square to see everything you can do.',
    ko: '처음 오셨나요? 광장 앞 안내센터에서 할 수 있는 것들을 알려드려요.',
    ja: '初めてですか？広場前のインフォメーションセンターで、できることを紹介しています。',
    zh: '第一次来？去广场前的信息中心看看能做些什么吧。',
  },
  hintGo: { en: 'Show me the way', ko: '길 안내', ja: '道案内', zh: '带我去' },
  later: { en: 'Later', ko: '나중에', ja: 'あとで', zh: '以后再说' },
  never: { en: "Don't show again", ko: '다시 보지 않기', ja: '今後表示しない', zh: '不再显示' },
};

// Each neighbourhood: its name and where "Go" leads from another
// neighbourhood's guide. What the area guide says is in area-intros.js.
export const AREA = {
  seongsu: { icon: '🛍️', to: { zone: 'A-1' },
    name: { en: 'Seongsu', ko: '성수', ja: '聖水', zh: '圣水', es: 'Seongsu', id: 'Seongsu', vi: 'Seongsu', fr: 'Seongsu', pt: "Seongsu", th: 'ซองซู', ar: 'سونغسو' } },
  gyeongbokgung: { icon: '🏯', to: { zone: 'B-1' },
    name: { en: 'Gyeongbokgung', ko: '경복궁', ja: '景福宮', zh: '景福宫', es: 'Gyeongbokgung', id: 'Gyeongbokgung', vi: 'Gyeongbokgung', fr: 'Gyeongbokgung', pt: "Gyeongbokgung", th: 'เคียงบกกุง', ar: 'غيونغبوكغونغ' } },
  bukchon: { icon: '🏘️', to: { zone: 'B-3' },
    name: { en: 'Bukchon', ko: '북촌', ja: '北村', zh: '北村', es: 'Bukchon', id: 'Bukchon', vi: 'Bukchon', fr: 'Bukchon', pt: "Bukchon", th: 'บุกชอน', ar: 'بوكتشون' } },
  jongmyo: { icon: '🏛️', to: { zone: 'B-4' },
    name: { en: 'Jongmyo Shrine', ko: '종묘', ja: '宗廟', zh: '宗庙', es: 'Santuario Jongmyo', id: 'Kuil Jongmyo', vi: 'Đền Jongmyo', fr: 'Sanctuaire de Jongmyo', pt: "Santuário Jongmyo", th: 'ศาลเจ้าชงมโย', ar: 'ضريح جونغميو' } },
  changdeokgung: { icon: '🌿', to: { store: 'info-changdeokgung' },
    name: { en: 'Changdeokgung', ko: '창덕궁', ja: '昌徳宮', zh: '昌德宫', es: 'Changdeokgung', id: 'Changdeokgung', vi: 'Changdeokgung', fr: 'Changdeokgung', pt: "Changdeokgung", th: 'ชางด็อกกุง', ar: 'تشانغدوكغونغ' } },
  dongmyo: { icon: '🥔', to: { zone: 'B-5' },
    name: { en: 'Dongmyo', ko: '동묘', ja: '東廟', zh: '东庙', es: 'Dongmyo', id: 'Dongmyo', vi: 'Dongmyo', fr: 'Dongmyo', pt: "Dongmyo", th: 'ทงมโย', ar: 'دونغميو' } },
  myeongdong: { icon: '⛪', to: { store: 'mulbangul-skin' },
    name: { en: 'Myeongdong', ko: '명동', ja: '明洞', zh: '明洞', es: 'Myeongdong', id: 'Myeongdong', vi: 'Myeongdong', fr: 'Myeongdong', pt: "Myeongdong", th: 'มย็องดง', ar: 'ميونغدونغ' } },
  'seoul-station': { icon: '🚉', to: { zone: 'G-3' },
    name: { en: 'Seoul Station', ko: '서울역', ja: 'ソウル駅', zh: '首尔站', es: 'Estación de Seúl', id: 'Stasiun Seoul', vi: 'Ga Seoul', fr: 'Gare de Séoul', pt: "Estação de Seul", th: 'สถานีโซล', ar: 'محطة سيول' } },
  itaewon: { icon: '🌍', to: { zone: 'C-1' },
    name: { en: 'Itaewon', ko: '이태원', ja: '梨泰院', zh: '梨泰院', es: 'Itaewon', id: 'Itaewon', vi: 'Itaewon', fr: 'Itaewon', pt: "Itaewon", th: 'อิแทวอน', ar: 'إيتايوون' } },
  songpa: { icon: '🎡', to: { store: 'another-land' },
    name: { en: 'Songpa', ko: '송파', ja: '松坡', zh: '松坡', es: 'Songpa', id: 'Songpa', vi: 'Songpa', fr: 'Songpa', pt: "Songpa", th: 'ซงพา', ar: 'سونغبا' } },
  'olympic-park': { icon: '🛹', to: { zone: 'F-1' },
    name: { en: 'Olympic Park', ko: '올림픽공원', ja: 'オリンピック公園', zh: '奥林匹克公园', es: 'Parque Olímpico', id: 'Taman Olimpiade', vi: 'Công viên Olympic', fr: 'Parc olympique', pt: "Parque Olímpico", th: 'สวนโอลิมปิก', ar: 'الحديقة الأولمبية' } },
  'grand-park': { icon: '🦁', to: { zone: 'H-1' },
    name: { en: "Grown-ups' Grand Park", ko: '어른도대공원', ja: '大人も大公園', zh: '大人也大公园', es: 'Gran Parque para Adultos También', id: 'Taman Raya Dewasa Juga', vi: 'Công viên Cả Người lớn', fr: 'Grand Parc des grands aussi', pt: "Grande Parque dos Adultos", th: 'สวนผู้ใหญ่ก็เล่นได้', ar: 'حديقة الكبار أيضًا' } },
  seodaemun: { icon: '📚', to: { zone: 'D-1' },
    name: { en: 'Sinchon', ko: '신촌', ja: '新村', zh: '新村', es: 'Sinchon', id: 'Sinchon', vi: 'Sinchon', fr: 'Sinchon', pt: "Sinchon", th: 'ชินชน', ar: 'سينتشون' } },
  hongdae: { icon: '🎸', to: { zone: 'E-1' },
    name: { en: 'Hongdae', ko: '홍대', ja: '弘大', zh: '弘大', es: 'Hongdae', id: 'Hongdae', vi: 'Hongdae', fr: 'Hongdae', pt: "Hongdae", th: 'ฮงแด', ar: 'هونغداي' } },
  yeonnam: { icon: '🌳', to: { zone: 'E-2' },
    name: { en: 'Yeonnam-dong', ko: '연남동', ja: '延南洞', zh: '延南洞', es: 'Yeonnam-dong', id: 'Yeonnam-dong', vi: 'Yeonnam-dong', fr: 'Yeonnam-dong', pt: "Yeonnam-dong", th: 'ยอนนัม-ดง', ar: 'يونّام دونغ' } },
  mangwon: { icon: '🐟', to: { zone: 'E-3' },
    name: { en: 'Mangwon-dong', ko: '망원동', ja: '望遠洞', zh: '望远洞', es: 'Mangwon-dong', id: 'Mangwon-dong', vi: 'Mangwon-dong', fr: 'Mangwon-dong', pt: "Mangwon-dong", th: 'มังวอน-ดง', ar: 'مانغوون دونغ' } },
  'arts-center': { icon: '🎻', to: { store: 'arts-opera-theater' },
    name: { en: 'Seoul Arts Center', ko: '예술의전당', ja: '芸術の殿堂', zh: '艺术殿堂', es: 'Centro de Artes de Seúl', id: 'Pusat Seni Seoul', vi: 'Trung tâm Nghệ thuật Seoul', fr: 'Centre des arts de Séoul', pt: "Centro de Artes de Seul", th: 'ศูนย์ศิลปะโซล', ar: 'مركز سيول للفنون' } },
  oksu: { icon: '🌕', to: { store: 'info-oksu' },
    name: { en: 'Dalmaji Park (Oksu)', ko: '달맞이공원(옥수)', ja: '月見公園（玉水）', zh: '望月公园（玉水）', es: 'Parque Dalmaji (Oksu)', id: 'Taman Dalmaji (Oksu)', vi: 'Công viên Dalmaji (Oksu)', fr: 'Parc Dalmaji (Oksu)', pt: "Parque Dalmaji (Oksu)", th: 'สวนดัลมาจี (อกซู)', ar: 'حديقة دالماجي (أوكسو)' } },
  bukhansan: { icon: '🏔️', to: { store: 'info-bukhansan' },
    name: { en: 'Bukhansan (Baegundae)', ko: '북한산(백운대)', ja: '北漢山（白雲台）', zh: '北汉山（白云台）', es: 'Bukhansan (Baegundae)', id: 'Bukhansan (Baegundae)', vi: 'Bukhansan (Baegundae)', fr: 'Bukhansan (Baegundae)', pt: "Bukhansan (Baegundae)", th: 'พุกฮันซาน (แพกอุนแด)', ar: 'بوكهانسان (بيغونداي)' } },
  hyeonchungwon: { icon: '🕊️', to: { store: 'info-hyeonchungwon' },
    name: { en: "Seoul National Cemetery", ko: "국립서울현충원", ja: "国立ソウル顕忠院", zh: "国立首尔显忠院", es: "Cementerio Nacional de Seúl", id: "Taman Makam Nasional Seoul", vi: "Nghĩa trang Quốc gia Seoul", fr: "Cimetière national de Séoul", pt: "Cemitério Nacional de Seul", th: "สุสานแห่งชาติโซล", ar: "مقبرة سيول الوطنية" } },
  nanji: { icon: '🏕️', to: { store: 'info-nanji' },
    name: { en: 'Haneul Park & Nanji', ko: '하늘공원·난지', ja: '空公園・蘭芝', zh: '天空公园·兰芝', es: 'Parque Haneul y Nanji', id: 'Taman Haneul & Nanji', vi: 'Công viên Haneul & Nanji', fr: 'Parc Haneul et Nanji', pt: "Parque Haneul e Nanji", th: 'สวนฮานึลและนันจี', ar: 'حديقة هانول ونانجي' } },
  gimpo: { icon: '✈️', to: { store: 'info-gimpo' },
    name: { en: 'Gimpo Airport', ko: '김포공항', ja: '金浦空港', zh: '金浦机场', es: 'Aeropuerto de Gimpo', id: 'Bandara Gimpo', vi: 'Sân bay Gimpo', fr: 'Aéroport de Gimpo', pt: "Aeroporto de Gimpo", th: 'สนามบินกิมโป', ar: 'مطار غيمبو' } },
  mokdong: { icon: '⛸️', to: { store: 'mokdong-ice-rink' },
    name: { en: 'Mokdong', ko: '목동', ja: '木洞', zh: '木洞', es: 'Mokdong', id: 'Mokdong', vi: 'Mokdong', fr: 'Mokdong', pt: "Mokdong", th: 'มกดง', ar: 'موكدونغ' } },
  magok: { icon: '🌿', to: { store: 'seoul-botanic-greenhouse' },
    name: { en: 'Magok', ko: '마곡', ja: '麻谷', zh: '麻谷', es: 'Magok', id: 'Magok', vi: 'Magok', fr: 'Magok', pt: "Magok", th: 'มาก๊ก', ar: 'ماغوك' } },
  gangnam: { icon: '🌃', to: { store: 'info-gangnam' },
    name: { en: 'Gangnam Station', ko: '강남역', ja: '江南駅', zh: '江南站', es: 'Estación de Gangnam', id: 'Stasiun Gangnam', vi: 'Ga Gangnam', fr: 'Gare de Gangnam', pt: "Estação Gangnam", th: 'สถานีคังนัม', ar: 'محطة غانغنام' } },
  samseong: { icon: '🐠', to: { zone: 'J-1' },
    name: { en: 'Samseong-dong', ko: '삼성동', ja: '三成洞', zh: '三成洞', es: 'Samseong-dong', id: 'Samseong-dong', vi: 'Samseong-dong', fr: 'Samseong-dong', pt: "Samseong-dong", th: 'ซัมซอง-ดง', ar: 'سامسونغ دونغ' } },
  seonjeongneung: { icon: '👑', to: { store: 'info-seonjeongneung' },
    name: { en: 'Seonjeongneung Royal Tombs', ko: '선릉과 정릉', ja: '宣陵と靖陵', zh: '宣陵和靖陵', es: 'Tumbas reales de Seonjeongneung', id: 'Makam Kerajaan Seonjeongneung', vi: 'Lăng mộ hoàng gia Seonjeongneung', fr: 'Tombes royales de Seonjeongneung', pt: "Túmulos reais de Seonjeongneung", th: 'สุสานหลวงซอนจองนึง', ar: 'مقابر سونجونغنيونغ الملكية' } },
  yeouido: { icon: '🌸', to: { store: 'yeouido-hangang' },
    name: { en: 'Yeouido Han River Park', ko: '여의도 한강공원', ja: '汝矣島漢江公園', zh: '汝矣岛汉江公园', es: 'Parque Yeouido del río Han', id: 'Taman Sungai Han Yeouido', vi: 'Công viên sông Hàn Yeouido', fr: 'Parc Yeouido du fleuve Han', pt: "Parque Yeouido do rio Han", th: 'สวนริมแม่น้ำฮันยออีโด', ar: 'حديقة نهر هان يويدو' } },
  'banpo-jamwon': { icon: '🌈', to: { store: 'banpo-hangang' },
    name: { en: 'Banpo & Jamwon Han River Parks', ko: '반포·잠원 한강공원', ja: '盤浦・蚕院漢江公園', zh: '盘浦·蚕院汉江公园', es: 'Parque Banpo-Jamwon del río Han', id: 'Taman Sungai Han Banpo-Jamwon', vi: 'Công viên sông Hàn Banpo-Jamwon', fr: 'Parc Banpo-Jamwon du fleuve Han', pt: "Parques Banpo e Jamwon do rio Han", th: 'สวนริมแม่น้ำฮันบันโพ-จัมวอน', ar: 'حديقة نهر هان بانبو-جاموون' } },
  euljiro: { icon: '👠', to: { zone: 'G-1' },
    name: { en: 'Euljiro & Dongdaemun', ko: '을지로·동대문', ja: '乙支路・東大門', zh: '乙支路·东大门', es: 'Euljiro y Dongdaemun', id: 'Euljiro & Dongdaemun', vi: 'Euljiro & Dongdaemun', fr: 'Euljiro et Dongdaemun', pt: "Euljiro e Dongdaemun", th: 'อึลจีโรและทงแดมุน', ar: 'أولجيرو ودونغدايمون' } },
};

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// The first-time hint card. storage key mk.infoHintOff = "don't show again".
const OFF = 'mk.infoHintOff';
export function showInfoHint(root, { onGo }) {
  try { if (localStorage.getItem(OFF)) return false; } catch { /* storage blocked: show it */ }
  const go = el('button', 'primary', '📍 ' + L(T.hintGo));
  const later = el('button', 'chip', L(T.later));
  const never = el('button', 'chip', L(T.never));
  const done = () => { root.hidden = true; };
  go.onclick = () => { done(); onGo(); };
  later.onclick = done;
  never.onclick = () => { try { localStorage.setItem(OFF, '1'); } catch { /* ignore */ } done(); };
  const actions = el('div', 'order-actions');
  actions.append(go, later, never);
  root.replaceChildren(el('p', null, 'ℹ️ ' + L(T.hint)), actions);
  root.hidden = false;
  return true;
}
export { T as INFO_TEXT, el };
