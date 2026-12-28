// What covers the screen on the way in and out of a big room (the Botanic
// Park, the Sky Dome, the zoo …): a card with a 3D picture and a line. First
// what to do there, then how something in the game works, then a clothes ad
// (Yozi 2026-12-28). A card stays CARD_S; how many you see is only how long
// the loading really takes, and the cover goes the moment the room is ready.
// The cards change by CSS animation: that goes on while building the room
// holds the page. Downloaded at the door, never with the game's first download.
import './loading-cards.css';
import { getLanguage, localName, t } from '../core/i18n.js';
import { L } from '../ui/pocha-ui.js';
import { CAMPAIGNS, SLIDE, createShopAd } from './shop-ads.js';

export const CARD_S = 2, LATER = 0.45; // s
// Rooms with pictures of their own, and how many: public/loading/<store id>.webp,
// then <store id>-2.webp … (scripts/loading-cards/shot.mjs), a different one
// each time. Without one the card has its words only.
export const PICTURES = {
  'seoul-forest-park': 3, 'seoul-botanic-garden': 1, 'seoul-botanic-greenhouse': 1, 'gocheok-sky-dome': 1, 'seoul-another-dome': 1, 'cgp-zoo': 1, 'another-land': 1,
  'national-museum': 1, 'war-memorial': 1, 'konext-aquarium': 1, 'arts-opera-theater': 1, 'arts-concert-hall': 1, 'mokdong-ice-rink': 1, 'ddp-hall': 1,
};
export const pictureOf = (id, n) => (PICTURES[id] ? id + (n % PICTURES[id] ? `-${(n % PICTURES[id]) + 1}` : '') : null);
// Rooms whose card says something else than their tagline (which tells what the
// place is like; this says what to do, as in the picture).
export const SAY = {
  'ddp-hall': { en: "Through the door at the back is the Curve Runway: walk the show and strike a pose for the cameras.", ko: "안쪽 문으로 들어가면 패션쇼 무대! 런웨이를 걷고 카메라 앞에서 포즈를 잡아 봐요.", ja: "奥の扉の先はファッションショー。ランウェイを歩いて、カメラの前でポーズを決めよう。", zh: "穿过里面的门就是时装秀：走上T台，在镜头前摆个姿势吧。", es: "Tras la puerta del fondo está el desfile: camina por la pasarela y posa para las cámaras.", fr: "Derrière la porte du fond, c'est le défilé : marchez sur le podium et posez devant les photographes.", pt: "Pela porta dos fundos fica o desfile: ande na passarela e faça uma pose para as câmeras.", id: "Di balik pintu belakang ada peragaan busana: berjalanlah di runway dan berpose di depan kamera.", th: "ประตูด้านในคือแฟชั่นโชว์ เดินรันเวย์แล้วโพสท่าให้กล้องกันเลย", vi: "Qua cánh cửa phía trong là sàn diễn thời trang: hãy sải bước và tạo dáng trước ống kính.", ar: "خلف الباب الداخلي عرض أزياء: امشِ على المنصة وخذ وضعية أمام الكاميرات." },
};
// How the game works, each with its picture public/loading/<pic>.webp: a tip
// (i18n tip.<n>) or a line of its own.
export const HOW = [
  { pic: 'how-bike', tip: 2 }, { pic: 'how-fishing', tip: 5 }, { pic: 'how-map', tip: 1 }, { pic: 'how-book', tip: 6 },
  { pic: 'how-karaoke', say: { en: "Pick a song at a coin noraebang and sing along.", ko: "코인노래방에서 노래를 골라 따라 불러 봐요.", ja: "コインノレバンで曲を選んで歌ってみよう。", zh: "在投币练歌房选一首歌唱起来。", es: "Elige una canción en un noraebang y canta.", fr: "Choisissez une chanson au noraebang et chantez.", pt: "Escolha uma música no noraebang e cante.", id: "Pilih lagu di noraebang koin lalu bernyanyi.", th: "เลือกเพลงที่โนแรบังหยอดเหรียญแล้วร้องเลย", vi: "Chọn một bài ở noraebang xu và hát theo.", ar: "اختر أغنية في النوريبانغ وغنِّ." } },
  { pic: 'how-escape', say: { en: "In an escape room, look closely, pick things up and use them yourself.", ko: "방탈출에서는 자세히 살펴보고, 주운 물건을 직접 써 봐요.", ja: "脱出ゲームでは、よく調べて、拾った物を自分で使おう。", zh: "在密室里仔细观察，捡到的东西要自己拿出来用。", es: "En la sala de escape, mira bien y usa tú mismo lo que encuentres.", fr: "Dans l'escape room, observez bien et utilisez ce que vous trouvez.", pt: "Na sala de fuga, observe bem e use o que encontrar.", id: "Di escape room, amati baik-baik dan pakai sendiri barang yang ditemukan.", th: "ในห้องปริศนา สังเกตให้ดีแล้วหยิบของที่เจอมาใช้เอง", vi: "Trong phòng thoát hiểm, hãy nhìn kỹ và tự dùng đồ nhặt được.", ar: "في غرفة الهروب، دقّق النظر واستخدم ما تجده بنفسك." } },
  { pic: 'how-bowling', say: { en: "Take a lane at the bowling alley and go for a strike.", ko: "볼링장에서 레인을 잡고 스트라이크에 도전해요.", ja: "ボウリング場でストライクをねらおう。", zh: "去保龄球馆挑战全中。", es: "Ve a la bolera e intenta un pleno.", fr: "Allez au bowling et tentez un strike.", pt: "Vá ao boliche e tente um strike.", id: "Ke arena boling dan coba buat strike.", th: "ไปโบว์ลิ่งแล้วลองทำสไตรค์", vi: "Đến sân bowling và thử ghi strike.", ar: "اذهب إلى صالة البولينغ وحاول إسقاط كل القوارير." } },
  { pic: 'how-claw', say: { en: "Try the claw machines and take a doll home.", ko: "인형뽑기에 도전해서 인형을 집에 데려가요.", ja: "クレーンゲームでぬいぐるみをゲットしよう。", zh: "玩玩抓娃娃机，把娃娃带回家。", es: "Prueba las máquinas de gancho y llévate un peluche.", fr: "Tentez la machine à pinces et gagnez une peluche.", pt: "Tente a máquina de garra e leve uma pelúcia.", id: "Coba mesin capit dan bawa pulang boneka.", th: "ลองตู้คีบตุ๊กตาแล้วพากลับบ้าน", vi: "Thử máy gắp thú và mang thú bông về nhà.", ar: "جرّب آلة المخلب وخذ دمية إلى البيت." } },
  { pic: 'how-boardgame', say: { en: "Sit down at the board game café and play with friends.", ko: "보드게임 카페에 앉아서 친구들과 한 판 해요.", ja: "ボードゲームカフェで友達と遊ぼう。", zh: "在桌游咖啡馆坐下，和朋友玩一局。", es: "Siéntate en el café de juegos y juega con amigos.", fr: "Installez-vous au café de jeux et jouez entre amis.", pt: "Sente-se no café de jogos e jogue com amigos.", id: "Duduk di kafe board game dan main bersama teman.", th: "นั่งเล่นบอร์ดเกมกับเพื่อนที่คาเฟ่", vi: "Ngồi ở quán board game và chơi cùng bạn bè.", ar: "اجلس في مقهى الألعاب والعب مع أصدقائك." } },
  { pic: 'how-shopping', say: { en: "Try clothes on in the shops before you buy them.", ko: "옷 가게에서는 사기 전에 입어 볼 수 있어요.", ja: "服は買う前に試着できるよ。", zh: "在服装店可以先试穿再买。", es: "En las tiendas puedes probarte la ropa antes de comprarla.", fr: "En boutique, essayez les vêtements avant de les acheter.", pt: "Nas lojas, você pode provar a roupa antes de comprar.", id: "Di toko, kamu bisa mencoba baju sebelum membeli.", th: "ลองเสื้อผ้าในร้านก่อนซื้อได้", vi: "Bạn có thể thử quần áo trước khi mua.", ar: "يمكنك تجربة الملابس في المتاجر قبل شرائها." } },
  { pic: 'how-hanbok', say: { en: "Rent a hanbok and stroll through a palace in it.", ko: "한복을 빌려 입고 궁궐을 거닐어 봐요.", ja: "韓服を借りて王宮を散歩しよう。", zh: "租一套韩服，去宫殿里走走。", es: "Alquila un hanbok y pasea por un palacio.", fr: "Louez un hanbok et promenez-vous dans un palais.", pt: "Alugue um hanbok e passeie por um palácio.", id: "Sewa hanbok dan berjalan-jalan di istana.", th: "เช่าฮันบกแล้วเดินเล่นในพระราชวัง", vi: "Thuê hanbok và dạo quanh cung điện.", ar: "استأجر الهانبوك وتجوّل به في القصر." } },
  { pic: 'how-pet', say: { en: "Bring a pet home and it walks around Seoul with you.", ko: "반려동물을 데려오면 서울을 함께 걸어 다녀요.", ja: "ペットを迎えると、一緒にソウルを歩けるよ。", zh: "带一只宠物回家，它会陪你逛首尔。", es: "Lleva una mascota a casa y paseará contigo por Seúl.", fr: "Adoptez un animal : il se promène avec vous dans Séoul.", pt: "Leve um pet para casa e ele passeia com você por Seul.", id: "Bawa pulang hewan peliharaan, ia akan jalan-jalan bersamamu.", th: "รับสัตว์เลี้ยงมา แล้วเดินเที่ยวโซลด้วยกัน", vi: "Đón thú cưng về và cùng dạo Seoul.", ar: "خذ حيوانًا أليفًا إلى البيت وسيتجول معك في سيول." } },
  { pic: 'how-cat', say: { en: "Cats wander round the cat café. Go and say hello.", ko: "고양이 카페에는 고양이들이 돌아다녀요. 인사하러 가 봐요.", ja: "猫カフェでは猫たちが歩き回ってるよ。会いに行こう。", zh: "猫咪咖啡馆里猫咪走来走去，去打个招呼吧。", es: "En el café de gatos hay gatos paseando. Ve a saludarlos.", fr: "Au café à chats, les chats se promènent. Allez leur dire bonjour.", pt: "No café de gatos, eles passeiam por ali. Vá dizer oi.", id: "Di kafe kucing, kucing berkeliaran. Ayo sapa mereka.", th: "คาเฟ่แมวมีแมวเดินไปมา แวะไปทักทายกัน", vi: "Quán cà phê mèo có mèo đi dạo. Hãy đến chào chúng.", ar: "القطط تتجول في مقهى القطط. اذهب وألقِ التحية." } },
  { pic: 'how-bbq', say: { en: "Grill samgyeopsal yourself, right at your table.", ko: "삼겹살집에서는 식탁에서 직접 고기를 구워요.", ja: "サムギョプサルは自分のテーブルで焼こう。", zh: "在餐桌上亲手烤五花肉。", es: "Asa tú mismo el samgyeopsal en la mesa.", fr: "Faites griller le samgyeopsal vous-même à table.", pt: "Grelhe você mesmo o samgyeopsal na mesa.", id: "Panggang sendiri samgyeopsal di mejamu.", th: "ย่างซัมกยอบซัลเองที่โต๊ะ", vi: "Tự nướng samgyeopsal ngay tại bàn.", ar: "اشوِ لحم السامغيوبسال بنفسك على الطاولة." } },
];
export const CARD_TEXT = {
  here: { en: 'What to do here', ko: '여기서 할 일', ja: 'ここでできること', zh: '在这里可以做', es: 'Qué hacer aquí', fr: 'Que faire ici', pt: 'O que fazer aqui', id: 'Yang bisa dilakukan', th: 'ทำอะไรได้ที่นี่', vi: 'Làm gì ở đây', ar: 'ماذا تفعل هنا' },
  how: { en: 'How to play', ko: '게임 방법', ja: '遊び方', zh: '玩法', es: 'Cómo jugar', fr: 'Comment jouer', pt: 'Como jogar', id: 'Cara bermain', th: 'วิธีเล่น', vi: 'Cách chơi', ar: 'طريقة اللعب' },
};

// The n-th how card shown: 5 apart in the list, so neighbours aren't alike.
export const howAt = (n, len = HOW.length) => (n * 5) % len;

export function createLoadingCards({ box, shops = () => [] }) {
  const base = import.meta.env?.BASE_URL || '/';
  const pics = new Map(); // name -> <img>, kept: decoded before it is wanted
  // The how cards in a shuffled order, all of them before any comes again (the
  // order is kept from one visit to the next: localStorage mk.loadcards).
  const KEY = 'mk.loadcards';
  let seen = 0;
  try { seen = +localStorage.getItem(KEY) || 0; } catch { /* storage blocked */ }
  const step = () => { seen += 1; try { localStorage.setItem(KEY, seen); } catch { /* storage blocked */ } };
  const nowHow = () => HOW[howAt(seen)];
  let slide = Math.floor(Math.random() * CAMPAIGNS.fashion.slides.length), ad = null;
  const pic = (name) => {
    if (!pics.has(name)) { const im = new Image(); im.alt = ''; im.src = `${base}loading/${name}.webp`; im.decode?.().catch(() => {}); pics.set(name, im); }
    return pics.get(name);
  };
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  function card(kind, head, title, text, picture) {
    const c = el('div', 'load-card ' + kind), words = el('div', 'load-words');
    words.append(el('small', '', head));
    if (title) words.append(el('strong', '', title));
    if (text) words.append(el('p', '', text));
    if (picture) { const f = el('div', 'load-pic'); f.append(pic(picture)); c.append(f); }
    c.append(words);
    return c;
  }
  // The game's own line and the ad, each a CARD_S after the one before.
  const nextHow = () => { const h = nowHow(); step(); return card('how', '💡 ' + L(CARD_TEXT.how), '', h.say ? L(h.say) : t('tip.' + h.tip), h.pic); };
  function put(cards, first = 0) {
    cards.forEach((c, i) => { c.style.animationDelay = `${i ? first + i * CARD_S : first}s`; });
    box.classList.add('cards');
    box.append(...cards, el('i', 'load-bar'));
  }
  const here = (store) => { const lang = getLanguage(); return card('here', '📍 ' + L(CARD_TEXT.here), localName(store.name, lang), SAY[store.id] ? L(SAY[store.id]) : localName(store.tagline, lang), pictureOf(store.id, seen)); };
  function adCard() {
    const c = el('canvas', 'load-card ad'), k = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(innerWidth * k); c.height = Math.round(innerHeight * k);
    ad(c.getContext('2d'), slide * SLIDE + 2); // (one still picture: nothing moves while the page is held)
    slide = (slide + 1) % CAMPAIGNS.fashion.slides.length;
    return c;
  }
  return {
    // At the door: what the next cover shows is on its way.
    warm(store) {
      if (PICTURES[store.id]) pic(pictureOf(store.id, seen));
      pic(nowHow().pic);
      if (!ad) {
        ad = createShopAd(CAMPAIGNS.fashion, { base, lang: getLanguage, shops: shops() });
        const c = document.createElement('canvas'); c.width = c.height = 8;
        ad(c.getContext('2d'), 0); // (its first drawing fetches the clothes' picture and letters)
      }
    },
    // Into `store`: the cards, one after another. later: only if it takes a
    // moment (a room still kept opens at once: just its colour and name).
    show(store, { later = false } = {}) {
      this.warm(store);
      if (later) box.append(el('strong', 'load-name', '📍 ' + localName(store.name, getLanguage())));
      put([here(store), nextHow(), adCard()], later ? LATER : 0);
    },
    // From a room out to the street (to: null) or into the next one: normally
    // over in a blink, so the card comes only if it takes a moment.
    pass(from, to) {
      if (to) { this.show(to, { later: true }); return; }
      this.warm(from);
      box.append(el('strong', 'load-name', '🚪 ' + t('shop.leave')));
      put([nextHow(), adCard()], LATER);
    },
    hide() { box.classList.remove('cards'); box.querySelectorAll('.load-card, .load-bar, .load-name').forEach((e) => e.remove()); },
  };
}
