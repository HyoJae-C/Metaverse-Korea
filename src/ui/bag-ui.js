// The bag panel: a grid of slots (filled and empty), and for the picked slot
// what it is with "Hold" (take it into your hand) and "Throw away".

import { L, fmt } from './pocha-ui.js';
import { CLOSET_KINDS, CLOSET_SORTS, sortCloset } from '../core/closet.js';
import { t } from '../core/i18n.js';
import { isDish, dishSlot, slotOf, DISH_CAP } from '../core/bag.js';
import { dishIcon, dishIconId } from './dish-icon.js';
import { medalFor, medalIcon } from '../core/grill-game.js';
const TIER_IDS = ['plain', 'jeongseong', 'dalin', 'myeongin', 'myeongjang', 'sura', 'cheonha']; // (core/dish-tier.js TIERS, every 5 levels)
import { kimchiScore } from '../core/kimchi-market.js';
import './bag-look.css'; // (the bag's storybook look)

// A piece's icon in the wardrobe: one colour emoji per kind (all tops 👕,
// all bottoms 👖, skirts too), with a dot of the piece's own colour to tell
// them apart. Sets (one piece for top and bottom) have no emoji, so they get
// a small picture (public/assets/closet/set.webp, 3.5 KB), fetched only when
// shown.
const SET_ICON = '/assets/closet/set.webp';
const KIND_EMOJI = { top: '👕', bottom: '👖', shoes: '👟', hat: '🧢', acc: '👓', bag: '👜' };
function closetIcon(d, el, pic = null) {
  const icon = el('span', 'closet-icon' + (pic ? ' closet-pic' : ''));
  if (pic) { // 🪞 Style: the piece's own picture (game/style-preview.js)
    const img = el('img', 'closet-img');
    img.src = pic;
    img.alt = '';
    icon.append(img);
    return icon;
  }
  if (d.kind === 'dress') {
    const img = el('img', 'closet-img');
    img.src = SET_ICON;
    img.alt = '';
    icon.append(img);
  } else icon.textContent = KIND_EMOJI[d.kind] || d.emoji;
  if (d.color) {
    const dot = el('i', 'closet-dot');
    dot.style.background = d.color;
    icon.append(dot);
  }
  return icon;
}

// The bag's slots in order of kind (things to eat and drink first, then
// things, then gifts and photos; Yozi 2026-12-09), each kind in the order it
// went in, and the chips over them that show one group.
const KIND_ORDER = ['coffee', 'glass', 'food', 'gift', 'bait', 'ginkgo', 'duckmold', 'umbrella', 'book', 'letter', 'wrap', 'photo'];
const CAT_OF = { coffee: 'eat', glass: 'eat', food: 'eat', letter: 'gifts', wrap: 'gifts', photo: 'gifts' }; // (anything else: things)
export const BAG_CATS = ['eat', 'things', 'gifts'];
export const bagCat = (e) => CAT_OF[e?.kind] || 'things';
const kindRank = (e) => { const r = KIND_ORDER.indexOf(e?.kind); return r < 0 ? KIND_ORDER.length : r; };
// A thing's name under its picture (one line; the whole name is in the card below).
const nameTag = (el, name) => el('span', 'bag-name', name || '');

export const BAG_TEXT = {
  title: { en: 'Bag', ko: '가방', ja: 'バッグ', zh: '背包' },
  count: { en: '{n}/{cap} slots', ko: '{n}/{cap}칸', ja: '{n}/{cap}枠', zh: '{n}/{cap}格' },
  empty: { en: 'Your bag is empty. While holding a drink or a book, tap 📥 Put away.', ko: '가방이 비어 있어요. 음료나 책을 들고 있을 때 📥 넣기를 누르세요.', ja: 'バッグは空です。飲み物や本を持っているときに 📥 しまう を押してください。', zh: '背包是空的。拿着饮料或书时点 📥 放入。' },
  pick: { en: 'Tap an item to use it.', ko: '물건을 누르면 꺼내거나 버릴 수 있어요.', ja: 'アイテムを押すと取り出したり捨てたりできます。', zh: '点物品可以拿出或丢掉。' },
  hold: { en: 'Hold', ko: '손에 들기', ja: '手に持つ', zh: '拿在手上' },
  swap: { en: 'Swap with hand', ko: '손에 든 것과 바꾸기', ja: '手の物と交換', zh: '和手上的交换' },
  drop: { en: 'Throw away', ko: '버리기', ja: '捨てる', zh: '丢掉' },
  dropAsk: { en: 'Throw away {name}?', ko: '{name}을(를) 버릴까요?', ja: '{name}を捨てますか？', zh: '要丢掉{name}吗？' },
  put: { en: 'Put away', ko: '넣기', ja: 'しまう', zh: '放入' },
  stored: { en: 'Put in your bag ({n}/{cap}).', ko: '가방에 넣었어요 ({n}/{cap}).', ja: 'バッグにしまいました（{n}/{cap}）。', zh: '已放入背包（{n}/{cap}）。' },
  full: { en: 'Your bag is full ({cap} slots). Throw something away first.', ko: '가방이 가득 찼어요 ({cap}칸). 먼저 하나를 버려 주세요.', ja: 'バッグがいっぱいです（{cap}枠）。先に何か捨ててください。', zh: '背包满了（{cap}格）。请先丢掉一样东西。' },
  more: { en: 'Bigger bags are coming later.', ko: '가방 칸 늘리기는 나중에 열려요.', ja: 'バッグの拡張は今後追加予定です。', zh: '扩充背包以后开放。' },
  fullSwap: { en: 'Your bag is full ({cap} slots), so {name} in your hand will be thrown away. Take this one anyway?', ko: '가방이 가득 차서 ({cap}칸) 손에 든 {name}은(는) 버려져요. 그래도 바꿀까요?', ja: 'バッグがいっぱい（{cap}枠）なので、手に持っている{name}は捨てられます。それでも交換しますか？', zh: '背包满了（{cap}格），手上的{name}会被丢掉。还要换吗？', es: 'Tu bolsa está llena ({cap} huecos), así que {name} que llevas en la mano se tirará. ¿Lo cambias igualmente?', ar: 'حقيبتك ممتلئة ({cap} خانة)، لذا سيُرمى {name} الذي في يدك. هل تبدّله على أي حال؟', vi: 'Túi đã đầy ({cap} ô) nên {name} trên tay sẽ bị bỏ đi. Vẫn đổi chứ?', fr: 'Ton sac est plein ({cap} places), donc {name} dans ta main sera jeté. Prendre celui-ci quand même ?', pt: "Sua bolsa está cheia ({cap} espaços), então {name} na sua mão vai ser jogado fora. Pegar este mesmo assim?", th: 'กระเป๋าเต็มแล้ว ({cap} ช่อง) {name} ที่ถืออยู่จะถูกทิ้ง รับอันนี้อยู่ดีไหม?', id: 'Tasmu penuh ({cap} slot), jadi {name} di tanganmu akan dibuang. Tetap tukar?' },
  autoStow: { en: '🎒 {name} went into your bag ({n}/{cap}).', ko: '🎒 들고 있던 {name}은(는) 가방에 넣었어요 ({n}/{cap}).', ja: '🎒 持っていた{name}はバッグにしまいました（{n}/{cap}）。', zh: '🎒 手上的{name}已放进背包（{n}/{cap}）。', es: '🎒 {name} fue a tu bolsa ({n}/{cap}).', ar: '🎒 وُضع {name} في حقيبتك ({n}/{cap}).', vi: '🎒 Đã cất {name} vào túi ({n}/{cap}).', fr: '🎒 {name} est dans ton sac ({n}/{cap}).', pt: "🎒 {name} foi para a sua bolsa ({n}/{cap}).", th: '🎒 ใส่ {name} ในกระเป๋าแล้ว ({n}/{cap})', id: '🎒 {name} dimasukkan ke tasmu ({n}/{cap}).' },
  tabBag: { en: 'Bag', ko: '가방', ja: 'バッグ', zh: '背包', es: 'Bolsa', ar: 'الحقيبة', vi: 'Túi', fr: 'Sac', pt: "Bolsa", th: 'กระเป๋า', id: 'Tas' },
  tabItems: { en: 'Items', ko: '소지품', ja: '持ち物', zh: '随身物品', es: 'Objetos', ar: 'الأغراض', vi: 'Đồ dùng', fr: 'Affaires', pt: "Itens", th: 'ของใช้', id: 'Barang' },
  closetPick: { en: 'Tap clothes to put them on or take them off.', ko: '옷을 누르면 입거나 벗을 수 있어요.', ja: '服を押すと着たり脱いだりできます。', zh: '点衣服可以穿上或脱下。', es: 'Toca una prenda para ponértela o quitártela.', ar: 'اضغط على قطعة لترتديها أو تخلعها.', vi: 'Chạm vào quần áo để mặc hoặc cởi.', fr: 'Touche un vêtement pour le mettre ou l\'enlever.', pt: "Toque nas roupas para vestir ou tirar.", th: 'แตะเสื้อผ้าเพื่อใส่หรือถอด', id: 'Ketuk pakaian untuk memakai atau melepasnya.' },
  wearing: { en: 'Wearing', ko: '착용 중', ja: '着用中', zh: '穿着中', es: 'Puesto', ar: 'ترتديه', vi: 'Đang mặc', fr: 'Porté', pt: "Vestindo", th: 'กำลังใส่', id: 'Dipakai' },
  kindAll: { en: 'All', ko: '전체', ja: 'すべて', zh: '全部', es: 'Todo', ar: 'الكل', vi: 'Tất cả', fr: 'Tout', pt: "Tudo", th: 'ทั้งหมด', id: 'Semua' },
  kind: {
    top: { en: 'Tops', ko: '상의', ja: 'トップス', zh: '上衣', es: 'Partes de arriba', ar: 'قطع علوية', vi: 'Áo', fr: 'Hauts', pt: "Blusas", th: 'เสื้อ', id: 'Atasan' },
    bottom: { en: 'Bottoms', ko: '하의', ja: 'ボトムス', zh: '下装', es: 'Partes de abajo', ar: 'قطع سفلية', vi: 'Quần · váy', fr: 'Bas', pt: "Calças e saias", th: 'กางเกง · กระโปรง', id: 'Bawahan' },
    dress: { en: 'Dresses', ko: '원피스', ja: 'ワンピース', zh: '连衣裙', es: 'Vestidos', ar: 'فساتين', vi: 'Đầm', fr: 'Robes', pt: "Vestidos", th: 'เดรส', id: 'Gaun' },
    shoes: { en: 'Shoes', ko: '신발', ja: '靴', zh: '鞋', es: 'Zapatos', ar: 'أحذية', vi: 'Giày', fr: 'Chaussures', pt: "Sapatos", th: 'รองเท้า', id: 'Sepatu' },
    hat: { en: 'Hats', ko: '모자', ja: '帽子', zh: '帽子', es: 'Gorros', ar: 'قبعات', vi: 'Mũ', fr: 'Chapeaux', pt: "Chapéus", th: 'หมวก', id: 'Topi' },
    acc: { en: 'Accessories', ko: '액세서리', ja: 'アクセサリー', zh: '配饰', es: 'Accesorios', ar: 'إكسسوارات', vi: 'Phụ kiện', fr: 'Accessoires', pt: "Acessórios", th: 'เครื่องประดับ', id: 'Aksesori' },
    bag: { en: 'Bags', ko: '가방', ja: 'バッグ', zh: '包', es: 'Bolsos', ar: 'حقائب', vi: 'Túi', fr: 'Sacs', pt: "Bolsas", th: 'กระเป๋า', id: 'Tas' },
  },
  sort: {
    new: { en: 'Newest', ko: '최근 산 순', ja: '新しい順', zh: '最新购买', es: 'Más recientes', ar: 'الأحدث', vi: 'Mới mua', fr: 'Plus récents', pt: "Mais novos", th: 'ซื้อล่าสุด', id: 'Terbaru' },
    name: { en: 'Name', ko: '이름 순', ja: '名前順', zh: '按名称', es: 'Nombre', ar: 'الاسم', vi: 'Tên', fr: 'Nom', pt: "Nome", th: 'ชื่อ', id: 'Nama' },
    price: { en: 'Price', ko: '비싼 순', ja: '高い順', zh: '价格从高到低', es: 'Precio', ar: 'السعر', vi: 'Giá cao', fr: 'Prix', pt: "Preço", th: 'ราคาสูง', id: 'Harga' },
  },
  tabCloset: { en: 'Wardrobe', ko: '옷장', ja: 'クローゼット', zh: '衣橱', es: 'Armario', ar: 'خزانة الملابس', vi: 'Tủ đồ', fr: 'Garde-robe', pt: "Guarda-roupa", th: 'ตู้เสื้อผ้า', id: 'Lemari' },
  closetEmpty: { en: 'No clothes yet. Buy some in a fashion shop and they will hang here.', ko: '아직 옷이 없어요. 옷 가게에서 사면 여기에 걸려요.', ja: 'まだ服がありません。服屋で買うとここに掛かります。', zh: '还没有衣服。在服装店买了就会挂在这里。', es: 'Aún no tienes ropa. Cómprala en una tienda de moda y aparecerá aquí.', ar: 'لا ملابس بعد. اشترِ من متجر أزياء وستظهر هنا.', vi: 'Chưa có quần áo. Mua ở cửa hàng thời trang thì sẽ treo ở đây.', fr: 'Pas encore de vêtements. Achètes-en dans une boutique de mode et ils seront suspendus ici.', pt: "Nenhuma roupa ainda. Compre em uma loja de moda e ela vai ficar pendurada aqui.", th: 'ยังไม่มีเสื้อผ้า ซื้อที่ร้านแฟชั่นแล้วจะแขวนไว้ที่นี่', id: 'Belum ada pakaian. Beli di toko fesyen dan akan tergantung di sini.' },
  closetNote: { en: 'Clothes, perfume and makeup don\'t use bag slots.', ko: '옷·향수·화장품은 가방 칸을 차지하지 않아요.', ja: '服・香水・コスメはバッグの枠を使いません。', zh: '衣服、香水和化妆品不占背包格子。', es: 'La ropa, el perfume y el maquillaje no ocupan huecos de la bolsa.', ar: 'الملابس والعطور ومستحضرات التجميل لا تشغل خانات الحقيبة.', vi: 'Quần áo, nước hoa và mỹ phẩm không chiếm ô trong túi.', fr: 'Vêtements, parfums et maquillage n\'occupent pas de place dans le sac.', pt: "Roupas, perfume e maquiagem não ocupam espaço na bolsa.", th: 'เสื้อผ้า น้ำหอม และเครื่องสำอางไม่กินช่องกระเป๋า', id: 'Pakaian, parfum, dan riasan tidak memakai slot tas.' },
  beautyTab: { en: 'Beauty', ko: '뷰티', ja: 'コスメ', zh: '美妆', es: 'Belleza', ar: 'تجميل', vi: 'Làm đẹp', fr: 'Beauté', pt: 'Beleza', th: 'บิวตี้', id: 'Kecantikan' },
  beauty: { en: 'Perfume & makeup', ko: '향수·화장품', ja: '香水・コスメ', zh: '香水·化妆品', es: 'Perfume y maquillaje', ar: 'العطور ومستحضرات التجميل', vi: 'Nước hoa & mỹ phẩm', fr: 'Parfums et maquillage', pt: "Perfume e maquiagem", th: 'น้ำหอม·เครื่องสำอาง', id: 'Parfum & riasan' },
  beautyPick: { en: 'Tap one to use it straight from here.', ko: '누르면 여기서 바로 쓸 수 있어요.', ja: '押すとここからすぐ使えます。', zh: '点一下就能直接在这里用。', es: 'Toca uno para usarlo desde aquí.', ar: 'اضغط على واحد لتستخدمه من هنا مباشرة.', vi: 'Chạm để dùng ngay tại đây.', fr: 'Touche-en un pour l\'utiliser d\'ici.', pt: "Toque em um para usar direto daqui.", th: 'แตะเพื่อใช้ได้เลยจากตรงนี้', id: 'Ketuk untuk langsung memakainya dari sini.' },
  toCloset: { en: '👗 {name} went into your wardrobe.', ko: '👗 {name}은(는) 옷장에 넣었어요.', ja: '👗 {name}はクローゼットにしまいました。', zh: '👗 {name}已放进衣橱。', es: '👗 {name} fue a tu armario.', ar: '👗 وُضع {name} في خزانة ملابسك.', vi: '👗 Đã cất {name} vào tủ đồ.', fr: '👗 {name} est dans ta garde-robe.', pt: "👗 {name} foi para o seu guarda-roupa.", th: '👗 ใส่ {name} ในตู้เสื้อผ้าแล้ว', id: '👗 {name} dimasukkan ke lemari.' },
  tabRides: { en: 'Rides', ko: '탈것', ja: '乗り物', zh: '车', es: 'Vehículos', ar: 'المركبات', vi: 'Xe', fr: 'Véhicules', pt: "Veículos", th: 'ยานพาหนะ', id: 'Kendaraan' },
  ridesNote: { en: 'Switch between rides you own here. Buy, repair and upgrade them at a ride shop.', ko: '산 탈것은 여기서 바로 바꿔 탈 수 있어요. 구매·수리·업그레이드는 탈것 가게에서 해요.', ja: '持っている乗り物はここで切り替えられます。購入・修理・アップグレードは乗り物店で。', zh: '已拥有的车可以在这里切换。购买、修理和升级请去车店。', es: 'Cambia aquí entre los vehículos que tienes. Cómpralos, repáralos y mejóralos en una tienda de vehículos.', ar: 'بدّل هنا بين المركبات التي تملكها. الشراء والإصلاح والترقية في متجر المركبات.', vi: 'Đổi qua lại các xe bạn có ở đây. Mua, sửa và nâng cấp ở cửa hàng xe.', fr: 'Change de véhicule parmi ceux que tu possèdes. Achète-les, répare-les et améliore-les dans un magasin.', pt: "Troque aqui entre os veículos que você tem. Compre, conserte e melhore numa loja de veículos.", th: 'สลับยานพาหนะที่คุณมีได้ที่นี่ ซื้อ ซ่อม และอัปเกรดได้ที่ร้าน', id: 'Ganti kendaraan milikmu di sini. Beli, perbaiki, dan tingkatkan di toko kendaraan.' },
  owned: { en: 'Collection (no slots used)', ko: '소장품 (칸 차지 안 함)', ja: 'コレクション（枠を使いません）', zh: '收藏（不占格子）' },
};

export class BagUI {
  // describe(entry) → { emoji, name, desc, canHold, img? (a picture: a ride photo) }
  // extra() → nodes shown under the bag slots (the collection);
  // closet() → { ids (in the order bought), describe(id) → { emoji, name,
  // desc, worn, kind, price },
  // toggle(id) (a tap: on or off), actions(id, redraw) → buttons } for the
  // Wardrobe (clothes you own),
  // shown as a grid like the bag's slots;
  // rides() → { nodes, count } for the Rides tab (bikes, boards, scooters you
  // own), or null to leave the tab out (only the basic bike).
  // vanity: the wardrobe's perfume and lipsticks (bag.vanityList()):
  // { useLabel(entry), onUse(i), onHold(i), onDrop(i) }.
  // more(entry, done, redraw) → extra buttons for a slot (a wrapped gift's);
  // describe(e).keep: no throw-away button (it was paid for, game/wrap-gifts.js).
  // style: this is the 🪞 Style window (Yozi 2026-12-09: clothes left the bag
  // for a window of their own, laid out like the start screen's character
  // maker): your character turning in a box at the top (preview: { start(canvas),
  // stop(), refresh() }, game/style-preview.js), then the wardrobe (perfume,
  // makeup, clothes), no tabs.
  constructor({ root, bag, describe, holding, onHold, onDrop, extra, closet, rides, vanity, seasoning, more, style = false, preview = null }) {
    Object.assign(this, { root, bag, describe, holding, onHold, onDrop, extra, closet, rides, vanity, seasoning, more, style, preview });
    this.vanSel = -1;
    this.sel = -1;
    this.tab = 'bag';
    this.closetSel = null;
    this.closetKind = 'all';
    this.closetSort = 'new';
    this.cat = 'all'; // the bag's group chips (bagCat)
    bag.onChange(() => { if (!root.hidden) this.render(); });
    // The bag fills the screen (Yozi 2026-12-09): on a computer the game is
    // dimmed behind it, still (game/screen-covered.js); a tap there closes it.
    this.dim = globalThis.document && root.before ? document.createElement('div') : null;
    if (this.dim) { this.dim.className = 'bag-backdrop'; this.dim.onclick = () => this.hide(); root.before(this.dim); }
  }

  // The bag's tabs: your things, 🪞 Style (Yozi 2026-12-09: "Style inside the
  // bag is better, fewer buttons outside"; it opens the Style window, which
  // shows this same row), the rides you own and the food bag. Each: its icon,
  // its name and (when there is something) how many.
  tabsRow(el, active) {
    const { bag } = this;
    const closet = this.closet ? this.closet() : null, rides = this.rides ? this.rides() : null;
    const tabs = el('div', 'bag-tabs');
    tabs.setAttribute('role', 'tablist');
    const wardrobe = (closet?.ids.length || 0) + this.vanityCount();
    for (const [key, icon, label, n] of [['bag', '🎒', L(BAG_TEXT.tabItems), 0], ['style', '🪞', t('style.title'), 0], ['closet', '👗', L(BAG_TEXT.tabCloset), wardrobe], ['rides', '🛹', L(BAG_TEXT.tabRides), rides?.count], ['food', '🍱', t('bag.tabFood'), bag.dishes ? bag.dishCounts().size : 0]]) {
      if (key === 'closet' && !closet) continue;
      if (key === 'style' && !this.styleWin) continue;
      if (key === 'rides' && !rides) continue;
      const b = el('button', 'chip' + (active === key ? ' on' : ''));
      b.append(el('span', 'bag-tab-icon', icon), el('span', 'bag-tab-name', label));
      if (n) b.append(el('b', 'bag-tab-n', String(n)));
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(active === key));
      b.onclick = () => {
        if (active === key) return;
        if (key === 'style') { this.hide(); this.styleWin.show(); return; }
        this.styleWin?.hide();
        this.sel = -1; this.closetSel = null;
        if (this.root.hidden) this.show(key); else { this.tab = key; this.render(); }
      };
      tabs.append(b);
    }
    return tabs;
  }

  show(tab = 'bag') {
    this.sel = -1; this.vanSel = -1; this.closetSel = null; this.tab = this.style ? 'closet' : tab;
    if (this.style) this.before = this.closet?.().snapshot?.() ?? null; // (↩ puts this back)
    this.root.hidden = false; this.render();
    if (this.style && this.stage) {
      this.preview?.start(this.stage.firstChild);
      if (this.preview && !this.preview.loaded) this.preview.ready?.().then((p) => { p.onThumbs = () => { if (!this.root.hidden) this.render(); }; this.render(); }, () => {});
    }
  }
  // 🪞 Style on its 💄 page with the newest lipstick or blush like `e` picked (game/lipstick-how.js).
  showBeauty(e) {
    this.styleTab = 'beauty';
    this.show();
    this.vanSel = this.bag.vanityList().map((v) => v.kind + v.c).lastIndexOf(e.kind + e.c);
    this.render();
  }
  hide() { this.root.hidden = true; if (this.style && this.preview?.loaded) this.preview.stop(); } // (the backdrop goes with it: bag-look.css)
  get open() { return !this.root.hidden; }

  render() {
    const { bag, root } = this;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => this.hide();
    const head = el('div', 'bag-head');
    const food = this.tab === 'food'; // the food bag: dishes from the cooking classes (bag.js isDish)
    head.append(el('strong', 'wallet-title', '🎒 ' + L(BAG_TEXT.title)), el('span', 'bag-count', fmt(L(BAG_TEXT.count), food ? { n: bag.dishCounts().size, cap: DISH_CAP } : { n: bag.size, cap: bag.cap })));
    // Tabs: your things (the bag's slots), the wardrobe (clothes you own) and the rides
    // you own (to switch without going back to a ride shop).
    const closet = this.closet ? this.closet() : null;
    const rides = this.rides ? this.rides() : null;
    if (this.tab === 'rides' && !rides) this.tab = 'bag';
    const tabs = this.style ? this.bagWin?.tabsRow(el, 'style') : this.tabsRow(el, this.tab);
    if (this.style) { // the Style window: you, then the wardrobe
      head.replaceChildren(el('strong', 'wallet-title', '🪞 ' + t('style.title')));
      if (!this.stage) { this.stage = el('div', 'style-stage'); const c = el('canvas'); c.setAttribute('aria-label', t('style.title')); this.stage.append(c, el('small', 'style-drag', '↔ ' + t('closet.drag') + ' · ' + t('style.zoom'))); }
      const top = this.root.querySelector('.style-body')?.scrollTop || 0;
      const { tabs: kinds, body, bar } = this.styleBody(closet, el);
      root.replaceChildren(x, head, ...(tabs ? [tabs] : []), this.stage, kinds, body, bar);
      body.scrollTop = top;
      if (!root.hidden) this.preview?.refresh(); // (dressed as you look now)
      return;
    }
    if (this.tab === 'closet' && closet) {
      root.replaceChildren(x, head, tabs, ...this.vanityBody(el), ...this.closetBody(closet, el), el('p', 'fine bag-more', L(BAG_TEXT.closetNote)));
      return;
    }
    if (this.tab === 'rides' && rides) {
      root.replaceChildren(x, head, tabs, ...rides.nodes, el('p', 'fine bag-more', L(BAG_TEXT.ridesNote)));
      return;
    }
    const grid = el('div', 'bag-grid bag-named');
    const items = bag.list();
    if (this.sel >= items.length || (this.sel >= 0 && isDish(items[this.sel]) !== food)) this.sel = -1;
    // This tab's things with their place in the bag (a slot index means the same everywhere).
    const here = items.map((e, i) => i).filter((i) => isDish(items[i]) === food);
    // Things that are the same share a slot (core/bag.js stackKey; the food
    // bag: a kind of dish at one upgrade level): its entries, the one used
    // first at the front.
    const keyOf = (i) => (food ? dishSlot(items[i]) : slotOf(items, i));
    const stacks = new Map();
    for (const i of here) { const k = keyOf(i); stacks.set(k, [...(stacks.get(k) || []), i]); }
    for (const list of stacks.values()) {
      if (food) list.sort((a, b) => ((items[b].lv | 0) - (items[a].lv | 0)) || (kimchiScore(items[b]) - kimchiScore(items[a]))); // (the highest level, then the best made)
      else list.sort((a, b) => (items[a].sips | 0) - (items[b].sips | 0)); // (a drink already started is used up first)
    }
    let slots = [...stacks.values()];
    if (!food) slots.sort((a, b) => kindRank(items[a[0]]) - kindRank(items[b[0]]));
    // The groups' chips (only when there is more than one group).
    const cats = food ? [] : BAG_CATS.filter((c) => slots.some((l) => bagCat(items[l[0]]) === c));
    if (!cats.includes(this.cat)) this.cat = 'all';
    const catBar = el('div', 'closet-kinds bag-cats');
    if (cats.length > 1) {
      for (const c of ['all', ...cats]) {
        const n = c === 'all' ? slots.length : slots.filter((l) => bagCat(items[l[0]]) === c).length;
        const b = el('button', 'chip' + (this.cat === c ? ' on' : ''), `${t('bag.cat' + c[0].toUpperCase() + c.slice(1))} ${n}`);
        b.setAttribute('aria-pressed', String(this.cat === c));
        b.onclick = () => { if (this.cat !== c) { this.cat = c; this.sel = -1; this.render(); } };
        catBar.append(b);
      }
    }
    if (this.cat !== 'all') slots = slots.filter((l) => bagCat(items[l[0]]) === this.cat);
    const selKey = this.sel >= 0 ? keyOf(this.sel) : null;
    if (selKey != null) this.sel = stacks.get(selKey)?.[0] ?? -1; // (the picked slot: its first one)
    // Every slot of the bag; one group: just its things, padded to a full row.
    const cells = food ? DISH_CAP : this.cat === 'all' ? bag.cap : Math.max(5, Math.ceil(slots.length / 5) * 5);
    for (let k = 0; k < cells; k++) {
      const i = slots[k]?.[0] ?? -1, e = items[i];
      const b = el('button', 'bag-slot' + (e ? '' : ' empty') + (e && keyOf(i) === selKey ? ' on' : ''));
      if (e) {
        const d = this.describe(e);
        b.textContent = d.emoji;
        if (d.img) { const im = el('img', 'bag-thumb'); im.src = d.img; im.alt = ''; b.replaceChildren(im); } // (a ride photo: the picture itself)
        if (food && dishIconId(e)) b.replaceChildren(dishIcon(dishIconId(e))); // (a picture of the dish, not an emoji)
        if (food) { // (its best medal)
          const m = medalFor(kimchiScore(e));
          if (m) b.append(el('span', 'bag-medal', medalIcon(m)));
          if (e.lv > 0) b.append(el('span', 'bag-lv', '+' + e.lv)); // (upgraded: game/dish-upgrade.js)
        }
        if (slots[k].length > 1) b.append(el('b', 'bag-n', '×' + slots[k].length)); // (how many)
        b.append(nameTag(el, d.name));
        b.title = d.name;
        b.setAttribute('aria-label', slots[k].length > 1 ? `${d.name} ×${slots[k].length}` : d.name);
        if (e.kind === 'coffee' || e.kind === 'glass') b.append(el('small', '', String(e.sips)));
        b.onclick = () => { this.sel = keyOf(i) === selKey ? -1 : i; this.render(); };
      } else b.disabled = true;
      grid.append(b);
    }
    const info = el('div', 'bag-info');
    if (this.sel >= 0) {
      const e = items[this.sel], d = this.describe(e);
      const many = food ? 0 : stacks.get(selKey)?.length || 0;
      const title = el('strong', '', `${food && dishIconId(e) ? '' : d.emoji + ' '}${d.name}${food && e.lv > 0 ? ' +' + e.lv : ''}${many > 1 ? ' ×' + many : ''}`);
      if (food && dishIconId(e)) title.prepend(dishIcon(dishIconId(e)), ' ');
      info.append(title, el('small', 'fine', d.desc));
      if (d.img) { const im = el('img', 'bag-photo'); im.src = d.img; im.alt = d.name; info.append(im); } // (a ride photo, as a print)
      if (food && (e.lv > 0 || e.by)) info.append(el('small', 'fine', [e.lv > 0 ? t('upgrade.tier.' + TIER_IDS[Math.floor(Math.min(30, e.lv) / 5)]) : '', e.by ? t('upgrade.made', { name: e.by }) : ''].filter(Boolean).join(' · ')));
      if (food) { // (how many of each medal; holding or throwing away takes the best one)
        const list = stacks.get(selKey) || [], by = new Map();
        for (const i of list) { const m = medalFor(kimchiScore(items[i])) || ''; by.set(m, (by.get(m) || 0) + 1); }
        info.append(el('small', 'fine', `×${list.length} · ` + ['gold', 'silver', 'bronze', ''].filter((m) => by.has(m)).map((m) => (m ? medalIcon(m) : '🍽️') + by.get(m)).join(' ')));
      }
      const row = el('div', 'bag-actions');
      if (d.canHold) {
        const h = el('button', 'chip', '✋ ' + L(this.holding() ? BAG_TEXT.swap : BAG_TEXT.hold));
        h.onclick = () => { const i = this.sel; this.sel = -1; this.onHold(i); };
        row.append(h);
      }
      if (this.more) row.append(...this.more(e, () => { this.sel = -1; this.hide(); }, () => { this.sel = -1; this.render(); }));
      const drop = el('button', 'chip', '🗑️ ' + L(BAG_TEXT.drop)); // (not "t": that's the translator)
      drop.onclick = () => {
        if (!confirm(fmt(L(BAG_TEXT.dropAsk), { name: d.name }))) return;
        const i = this.sel; this.sel = -1; this.onDrop(i);
      };
      if (!d.keep) row.append(drop);
      info.append(row);
    } else info.append(el('small', 'fine', food ? t(here.length ? 'bag.foodPick' : 'bag.foodEmpty') : L(here.length ? BAG_TEXT.pick : BAG_TEXT.empty)));
    if (food && this.seasoning) { // 🧂 정성 양념: what upgrading a dish uses (game/dish-upgrade.js)
      const n = this.seasoning();
      const row = el('div', 'bag-seasoning');
      row.append(el('b', '', `🧂 ${t('bag.seasoning')} ${n ?? '…'}`), el('small', 'fine', t('bag.seasoningNote')));
      info.prepend(row);
    }
    const more = this.extra ? this.extra() : []; // before replaceChildren detaches them
    root.replaceChildren(x, head, tabs, ...(catBar.childElementCount ? [catBar] : []), grid, info, el('p', 'fine bag-more', L(BAG_TEXT.more)), ...more);
  }

  // 🪞 Style's wardrobe (Yozi 2026-12-09): one row of picture tabs (all,
  // each kind of clothes you own, 💄 perfume and makeup), the cells (a tap
  // puts a piece on or takes it off; worn ones yellow with a ✓), and along
  // the bottom 🎲 a random outfit, ↩ back to how you looked when you opened
  // it, and ✔ done.
  styleBody(closet, el) {
    const all = closet?.ids || [];
    const info = new Map(all.map((id) => [id, closet.describe(id)]));
    const kinds = CLOSET_KINDS.filter((k) => all.some((id) => info.get(id).kind === k));
    const tabsList = ['all', ...kinds, ...(this.vanityCount() ? ['beauty'] : [])];
    if (!tabsList.includes(this.styleTab)) this.styleTab = 'all';
    const tabs = el('div', 'style-tabs');
    tabs.setAttribute('role', 'tablist');
    for (const k of tabsList) {
      const icon = k === 'all' ? '✨' : k === 'beauty' ? '💄' : k === 'dress' ? '👗' : KIND_EMOJI[k];
      const name = k === 'all' ? L(BAG_TEXT.kindAll) : k === 'beauty' ? L(BAG_TEXT.beautyTab) : L(BAG_TEXT.kind[k]);
      const b = el('button', 'style-tab' + (this.styleTab === k ? ' on' : ''));
      b.append(el('span', 'style-tab-icon', icon), el('small', '', name));
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(this.styleTab === k));
      b.setAttribute('aria-label', name);
      b.onclick = () => { if (this.styleTab !== k) { this.styleTab = k; this.vanSel = -1; const sb = this.root.querySelector('.style-body'); if (sb) sb.scrollTop = 0; this.render(); } };
      tabs.append(b);
    }
    const body = el('div', 'style-body'); // (scrolls under the preview, which stays in view)
    if (this.styleTab === 'beauty') body.append(...this.vanityBody(el).slice(1)); // (its grid and card, without the title: the tab says it)
    else if (!all.length) body.append(el('p', 'fine bag-closet-empty', L(BAG_TEXT.closetEmpty)));
    else {
      const shown = sortCloset(all.filter((id) => this.styleTab === 'all' || info.get(id).kind === this.styleTab), 'new', { nameOf: (id) => info.get(id).name, priceOf: (id) => info.get(id).price });
      const grid = el('div', 'bag-grid bag-named bag-closet-grid');
      for (let i = 0; i < Math.max(5, Math.ceil(shown.length / 5) * 5); i++) {
        const id = shown[i];
        const b = el('button', 'bag-slot' + (id ? '' : ' empty'));
        if (id) {
          const d = info.get(id);
          const pic = this.preview?.loaded ? this.preview.thumb(id, { wear: d.wear, tee: d.tee, kind: d.kind }) : null;
          b.append(closetIcon(d, el, pic), nameTag(el, d.name));
          b.title = d.desc ? `${d.name}\n${d.desc}` : d.name;
          b.setAttribute('aria-label', d.name);
          b.setAttribute('aria-pressed', String(!!d.worn));
          if (d.worn) b.classList.add('worn');
          b.onclick = () => { closet.toggle?.(id); this.render(); };
        } else b.disabled = true;
        grid.append(b);
      }
      const hood = closet.hood?.(); // a hoodie on: its hood up or down
      if (hood) {
        const b = el('button', 'style-hood', '🧥 ' + t(hood === 'up' ? 'style.hoodDown' : 'style.hoodUp'));
        b.onclick = () => { closet.toggleHood(); this.render(); };
        body.append(b);
      }
      body.append(grid);
    }
    const bar = el('div', 'style-bar');
    const btn = (cls, label, onclick) => { const b = el('button', 'style-act ' + cls, label); b.onclick = onclick; return b; };
    bar.append(
      btn('', '🎲 ' + t('style.random'), () => { closet?.random?.(); this.render(); }),
      btn('', '↩ ' + t('style.undo'), () => { if (this.before) closet?.restore?.(this.before); this.render(); }),
      btn('main', '✔ ' + t('style.done'), () => this.hide()),
    );
    if (!closet?.random) bar.firstChild.hidden = true;
    return { tabs, body, bar };
  }

  vanityCount() { return this.vanity && this.bag.vanityList ? this.bag.vanityList().length : 0; }

  // The wardrobe's perfume and lipsticks, above the clothes: a cell each
  // (uses left in the corner); the picked one can be used right here, held,
  // or thrown away.
  vanityBody(el) {
    const list = this.vanityCount() ? this.bag.vanityList() : [];
    if (!list.length) return [];
    if (this.vanSel >= list.length) this.vanSel = -1;
    const grid = el('div', 'bag-grid bag-named bag-vanity-grid');
    const cells = Math.max(5, Math.ceil(list.length / 5) * 5);
    for (let i = 0; i < cells; i++) {
      const e = list[i];
      const b = el('button', 'bag-slot' + (e ? '' : ' empty') + (e && i === this.vanSel ? ' on' : ''));
      if (e) {
        const d = this.describe(e);
        b.textContent = d.emoji;
        if (d.dot) { const dot = el('i', 'closet-dot'); dot.style.background = d.dot; b.append(dot); }
        b.append(el('small', '', String(e.sips)), nameTag(el, d.name));
        b.title = d.name;
        b.setAttribute('aria-label', d.name);
        b.onclick = () => { this.vanSel = i === this.vanSel ? -1 : i; this.render(); };
      } else b.disabled = true;
      grid.append(b);
    }
    const box = el('div', 'bag-info');
    if (this.vanSel >= 0) {
      const i = this.vanSel, e = list[i], d = this.describe(e);
      box.append(el('strong', '', `${d.emoji} ${d.name}`), el('small', 'fine', d.desc));
      const row = el('div', 'bag-actions');
      const use = el('button', 'chip on', this.vanity.useLabel(e));
      use.onclick = () => { this.vanity.onUse(i); this.render(); };
      const hold = el('button', 'chip', '✋ ' + L(this.holding() ? BAG_TEXT.swap : BAG_TEXT.hold));
      hold.onclick = () => { this.vanSel = -1; this.vanity.onHold(i); this.render(); };
      const drop = el('button', 'chip', '🗑️ ' + L(BAG_TEXT.drop));
      drop.onclick = () => {
        if (!confirm(fmt(L(BAG_TEXT.dropAsk), { name: d.name }))) return;
        this.vanSel = -1; this.vanity.onDrop(i); this.render();
      };
      row.append(use, hold, drop);
      box.append(row);
    } else box.append(el('small', 'fine', L(BAG_TEXT.beautyPick)));
    return [el('strong', 'bag-vanity-title', '💄 ' + L(BAG_TEXT.beauty)), grid, box];
  }

  // The wardrobe as a grid like the bag: chips to show one kind (tops,
  // bottoms, hats, ...; only kinds you own), a sort chip, then one cell per
  // piece (worn ones ticked) padded to a full row; the picked one shows what
  // it is with Wear / Take off.
  closetBody(closet, el) {
    const all = closet.ids;
    if (!all.length) return [el('p', 'fine bag-closet-empty', L(BAG_TEXT.closetEmpty))];
    const info = new Map(all.map((id) => [id, closet.describe(id)]));
    const kinds = CLOSET_KINDS.filter((k) => all.some((id) => info.get(id).kind === k));
    if (!kinds.includes(this.closetKind)) this.closetKind = 'all';
    const bar = el('div', 'closet-bar');
    const chip = (label, on, onclick) => {
      const b = el('button', 'chip' + (on ? ' on' : ''), label);
      b.setAttribute('aria-pressed', String(on));
      b.onclick = onclick;
      return b;
    };
    const filters = el('div', 'closet-kinds');
    for (const k of ['all', ...kinds]) {
      const n = k === 'all' ? all.length : all.filter((id) => info.get(id).kind === k).length;
      filters.append(chip(`${L(k === 'all' ? BAG_TEXT.kindAll : BAG_TEXT.kind[k])} ${n}`, this.closetKind === k, () => { this.closetKind = k; this.render(); }));
    }
    const next = CLOSET_SORTS[(CLOSET_SORTS.indexOf(this.closetSort) + 1) % CLOSET_SORTS.length];
    const sortBtn = chip('↕ ' + L(BAG_TEXT.sort[this.closetSort]), false, () => { this.closetSort = next; this.render(); });
    sortBtn.className = 'chip closet-sort';
    bar.append(filters, sortBtn);
    const shown = sortCloset(all.filter((id) => this.closetKind === 'all' || info.get(id).kind === this.closetKind), this.closetSort,
      { nameOf: (id) => info.get(id).name, priceOf: (id) => info.get(id).price });
    if (!shown.includes(this.closetSel)) this.closetSel = null;
    const grid = el('div', 'bag-grid bag-named bag-closet-grid');
    const cells = Math.max(5, Math.ceil(shown.length / 5) * 5);
    for (let i = 0; i < cells; i++) {
      const id = shown[i];
      const b = el('button', 'bag-slot' + (id ? '' : ' empty') + (id && id === this.closetSel ? ' on' : ''));
      if (id) {
        const d = info.get(id);
        b.append(closetIcon(d, el), nameTag(el, d.name));
        b.title = d.name;
        b.setAttribute('aria-label', d.name);
        if (d.worn) { b.classList.add('worn'); b.append(el('small', '', '✓')); }
        b.onclick = () => { // put it on (or take it off) at once: you see it on your character above the panel
          this.closetSel = id;
          if (closet.toggle) closet.toggle(id);
          this.render();
        };
      } else b.disabled = true;
      grid.append(b);
    }
    const box = el('div', 'bag-info');
    if (this.closetSel) {
      const d = info.get(this.closetSel);
      const row = el('div', 'bag-actions');
      row.append(...closet.actions(this.closetSel, () => this.render()));
      const title = el('strong', 'closet-title');
      title.append(closetIcon(d, el), ' ' + d.name);
      if (d.retired) title.append(' ', el('span', 'closet-retired', t('closet.retired')));
      box.append(title, el('small', 'fine', d.desc), row);
    } else box.append(el('small', 'fine', L(BAG_TEXT.closetPick)));
    return [bar, grid, box];
  }
}
