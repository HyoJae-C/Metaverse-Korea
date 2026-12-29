// The investing window (투자하기), at a securities desk: theme prices, one
// theme's chart and orders, and my investments. Rules in core/invest.js; the
// server makes prices and fills orders (supabase/079_invest.sql). Loaded on
// first use, with its words and styles.
import { localName, getLanguage } from '../core/i18n.js';
import { won } from '../core/money.js';
import { THEMES, THEME_ICON, INDEX, INVERSE, STOCKS, sectorOf, liveQuote, priceText, moodLevel, MOOD_ICON, pctText, unitsText, holdingWorth, sellUnits } from '../core/invest.js';
import { COMPANIES } from '../data/invest-companies.js';
import { rumorSet, kindSet } from '../data/invest-rumors.js';

export const L = (o) => localName(o, getLanguage());
export const fmt = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

export const THEME_NAME = {
  all: { en: 'Modu Composite', ko: '모두 종합지수', ja: 'モドゥ総合指数', zh: 'MODU综合指数', es: 'Índice Modu', ar: 'مؤشر مودو المركب', vi: 'Chỉ số tổng hợp Modu', fr: 'Indice Modu', pt: 'Índice Modu', th: 'ดัชนีรวมโมดู', id: 'Indeks Gabungan Modu' }, // the index (core/invest.js INDEX)
  inv: { en: 'Modu Inverse', ko: '모두 인버스', ja: 'モドゥ・インバース', zh: 'MODU反向', es: 'Modu Inverso', ar: 'مودو العكسي', vi: 'Modu Đảo chiều', fr: 'Modu Inverse', pt: 'Modu Inverso', th: 'โมดูอินเวิร์ส', id: 'Modu Inverse' }, // the index's inverse (core/invest.js INVERSE)
  semi: { en: 'Chips', ko: '반도체', ja: '半導体', zh: '半导体', es: 'Chips', ar: 'أشباه الموصلات', vi: 'Bán dẫn', fr: 'Puces', pt: 'Chips', th: 'เซมิคอนดักเตอร์', id: 'Semikonduktor' },
  ai: { en: 'AI', ko: 'AI', ja: 'AI', zh: 'AI', es: 'IA', ar: 'الذكاء الاصطناعي', vi: 'AI', fr: 'IA', pt: 'IA', th: 'AI', id: 'AI' },
  kpop: { en: 'K-pop & Media', ko: 'K팝·엔터', ja: 'K-POP・エンタメ', zh: 'K-pop·娱乐', es: 'K-pop y medios', ar: 'كي بوب والترفيه', vi: 'K-pop & Giải trí', fr: 'K-pop & médias', pt: 'K-pop e mídia', th: 'เคป็อปและบันเทิง', id: 'K-pop & Hiburan' },
  game: { en: 'Games', ko: '게임', ja: 'ゲーム', zh: '游戏', es: 'Videojuegos', ar: 'الألعاب', vi: 'Game', fr: 'Jeux vidéo', pt: 'Games', th: 'เกม', id: 'Game' },
  auto: { en: 'Cars', ko: '자동차', ja: '自動車', zh: '汽车', es: 'Autos', ar: 'السيارات', vi: 'Ô tô', fr: 'Automobile', pt: 'Carros', th: 'รถยนต์', id: 'Otomotif' },
  battery: { en: 'Batteries', ko: '배터리', ja: 'バッテリー', zh: '电池', es: 'Baterías', ar: 'البطاريات', vi: 'Pin', fr: 'Batteries', pt: 'Baterias', th: 'แบตเตอรี่', id: 'Baterai' },
  beauty: { en: 'Beauty', ko: '뷰티', ja: 'ビューティー', zh: '美妆', es: 'Belleza', ar: 'التجميل', vi: 'Làm đẹp', fr: 'Beauté', pt: 'Beleza', th: 'ความงาม', id: 'Kecantikan' },
  bio: { en: 'Bio & Health', ko: '바이오', ja: 'バイオ', zh: '生物医药', es: 'Biotecnología', ar: 'التقنية الحيوية', vi: 'Sinh học', fr: 'Biotech & santé', pt: 'Biotecnologia', th: 'ไบโอเทค', id: 'Bioteknologi' },
  bank: { en: 'Banks', ko: '은행', ja: '銀行', zh: '银行', es: 'Bancos', ar: 'البنوك', vi: 'Ngân hàng', fr: 'Banques', pt: 'Bancos', th: 'ธนาคาร', id: 'Perbankan' },
  build: { en: 'Construction', ko: '건설', ja: '建設', zh: '建筑', es: 'Construcción', ar: 'البناء', vi: 'Xây dựng', fr: 'Construction', pt: 'Construção', th: 'ก่อสร้าง', id: 'Konstruksi' },
  steel: { en: 'Steel', ko: '철강', ja: '鉄鋼', zh: '钢铁', es: 'Acero', ar: 'الصلب', vi: 'Thép', fr: 'Acier', pt: 'Aço', th: 'เหล็ก', id: 'Baja' },
  energy: { en: 'Energy & Chemicals', ko: '에너지·화학', ja: 'エネルギー・化学', zh: '能源·化工', es: 'Energía y química', ar: 'الطاقة والكيماويات', vi: 'Năng lượng & Hóa chất', fr: 'Énergie & chimie', pt: 'Energia e química', th: 'พลังงานและเคมี', id: 'Energi & Kimia' },
  ship: { en: 'Ships & Defense', ko: '조선·방산', ja: '造船・防衛', zh: '造船·国防', es: 'Naval y defensa', ar: 'السفن والدفاع', vi: 'Đóng tàu & Quốc phòng', fr: 'Navires & défense', pt: 'Naval e defesa', th: 'ต่อเรือและกลาโหม', id: 'Kapal & Pertahanan' },
};

export const INVEST_TEXT = {
  title: { en: 'Invest', ko: '투자하기', ja: '投資する', zh: '投资', es: 'Invertir', ar: 'استثمر', vi: 'Đầu tư', fr: 'Investir', pt: 'Investir', th: 'ลงทุน', id: 'Investasi' },
  asking: { en: 'One moment…', ko: '잠시만요…', ja: '少々お待ちください…', zh: '请稍等…', es: 'Un momento…', ar: 'لحظة…', vi: 'Chờ một chút…', fr: 'Un instant…', pt: 'Um momento…', th: 'รอสักครู่…', id: 'Sebentar…' },
  balance: { en: 'Your money: {n}', ko: '내 돈: {n}', ja: '所持金：{n}', zh: '我的钱：{n}', es: 'Tu dinero: {n}', ar: 'مالك: {n}', vi: 'Tiền của bạn: {n}', fr: 'Ton argent : {n}', pt: 'Seu dinheiro: {n}', th: 'เงินของคุณ: {n}', id: 'Uangmu: {n}' },
  how: { en: 'Each company\'s price changes one to eight times a weekday between 9:00 and 15:30 (Korea time), at moments nobody knows. An order goes through at once, at the price shown; with the market shut it is reserved for the next opening price. Prices go down too: you can lose money.', ko: '가격은 평일 9:00~15:30(한국시간) 사이에 종목마다 하루 1~8번, 아무도 모르는 순간에 바뀌어요. 주문은 지금 보이는 가격으로 바로 체결돼요. 장 마감 뒤 주문은 예약으로 걸려 다음 개장 가격에 체결돼요. 가격은 내리기도 해서 돈을 잃을 수 있어요.', ja: '価格は平日9:00〜15:30（韓国時間）の間に、銘柄ごとに1日1〜8回、誰にも分からないタイミングで変わります。注文は今の表示価格ですぐ約定します。取引時間外の注文は予約になり、次の寄り付き価格で約定します。価格は下がることもあり、損をすることがあります。', zh: '每只股票的价格在工作日9:00到15:30（韩国时间）之间每天变动1到8次，没人知道是什么时候。下单后按现在显示的价格立即成交。收盘后的订单为预约，按下一次开盘价成交。价格也会下跌，可能亏钱。', es: 'El precio de cada empresa cambia de una a ocho veces cada día laborable entre las 9:00 y las 15:30 (hora de Corea), en momentos que nadie conoce. La orden se ejecuta al instante, al precio que ves; con el mercado cerrado queda reservada para el próximo precio de apertura. Los precios también bajan: puedes perder dinero.', ar: 'يتغير سعر كل شركة من مرة إلى ثماني مرات في يوم العمل بين 9:00 و15:30 (بتوقيت كوريا)، في لحظات لا يعرفها أحد. يُنفَّذ الطلب فورًا بالسعر المعروض، وعند إغلاق السوق يُحجز لسعر الافتتاح القادم. الأسعار تنخفض أيضًا: قد تخسر مالًا.', vi: 'Giá mỗi công ty đổi từ một đến tám lần mỗi ngày thường, trong khoảng 9:00 đến 15:30 (giờ Hàn Quốc), vào lúc không ai biết trước. Lệnh khớp ngay theo giá đang hiện; khi thị trường đóng cửa, lệnh được đặt trước cho giá mở cửa kế tiếp. Giá cũng có thể giảm: bạn có thể mất tiền.', fr: 'Le prix de chaque société change une à huit fois par jour ouvré entre 9h00 et 15h30 (heure de Corée), à des moments que personne ne connaît. Un ordre s\'exécute tout de suite, au prix affiché ; marché fermé, il est réservé pour le prochain prix d\'ouverture. Les prix baissent aussi : vous pouvez perdre de l\'argent.', pt: 'O preço de cada empresa muda de uma a oito vezes por dia útil entre 9:00 e 15:30 (hora da Coreia), em momentos que ninguém conhece. A ordem é executada na hora, ao preço mostrado; com o mercado fechado, fica reservada para o próximo preço de abertura. Os preços também caem: você pode perder dinheiro.', th: 'ราคาของแต่ละบริษัทเปลี่ยนวันละ 1 ถึง 8 ครั้งในวันทำการ ระหว่าง 9:00 ถึง 15:30 (เวลาเกาหลี) ในจังหวะที่ไม่มีใครรู้ คำสั่งจะสำเร็จทันทีตามราคาที่แสดงอยู่ หากตลาดปิด คำสั่งจะถูกจองไว้ที่ราคาเปิดครั้งถัดไป ราคาลงได้เช่นกัน คุณอาจเสียเงินได้', id: 'Harga tiap perusahaan berubah satu sampai delapan kali tiap hari kerja antara 9.00 dan 15.30 (waktu Korea), pada saat yang tidak diketahui siapa pun. Order langsung terlaksana pada harga yang tampil; saat pasar tutup, order dipesan untuk harga pembukaan berikutnya. Harga juga bisa turun: kamu bisa rugi.' },
  // The board's time is when a price last changed, not the clock (Yozi 2026-12-03: at 23:19 "12/3 15:27" read as a wrong clock).
  lastMove: { en: 'Last change {day}', ko: '마지막 변동 {day}', ja: '最終変動 {day}', zh: '最近变动 {day}', es: 'Último cambio {day}', ar: 'آخر تغيّر {day}', vi: 'Thay đổi gần nhất {day}', fr: 'Dernier changement {day}', pt: 'Última mudança {day}', th: 'เปลี่ยนล่าสุด {day}', id: 'Perubahan terakhir {day}' },
  closed: { en: 'Market closed {day} 15:30', ko: '장 마감 {day} 15:30', ja: '取引終了 {day} 15:30', zh: '{day} 15:30 收盘', es: 'Mercado cerrado {day} 15:30', ar: 'أُغلق السوق {day} 15:30', vi: 'Đóng cửa {day} 15:30', fr: 'Marché fermé {day} 15h30', pt: 'Mercado fechado {day} 15:30', th: 'ตลาดปิด {day} 15:30', id: 'Pasar tutup {day} 15.30' },
  mine: { en: '📒 My investments', ko: '📒 내 투자', ja: '📒 私の投資', zh: '📒 我的投资', es: '📒 Mis inversiones', ar: '📒 استثماراتي', vi: '📒 Khoản đầu tư của tôi', fr: '📒 Mes investissements', pt: '📒 Meus investimentos', th: '📒 การลงทุนของฉัน', id: '📒 Investasiku' },
  total: { en: 'Worth now: {v} ({pct})', ko: '지금 평가액: {v} ({pct})', ja: '現在の評価額：{v}（{pct}）', zh: '当前市值：{v}（{pct}）', es: 'Valor actual: {v} ({pct})', ar: 'القيمة الآن: {v} ({pct})', vi: 'Giá trị hiện tại: {v} ({pct})', fr: 'Valeur actuelle : {v} ({pct})', pt: 'Valor agora: {v} ({pct})', th: 'มูลค่าตอนนี้: {v} ({pct})', id: 'Nilai sekarang: {v} ({pct})' },
  hold: { en: 'You hold {u} units, worth {v} ({pct})', ko: '{u}주 보유, 평가액 {v} ({pct})', ja: '{u}口保有、評価額{v}（{pct}）', zh: '持有{u}份，市值{v}（{pct}）', es: 'Tienes {u} unidades, valen {v} ({pct})', ar: 'لديك {u} وحدة بقيمة {v} ({pct})', vi: 'Bạn có {u} đơn vị, trị giá {v} ({pct})', fr: 'Tu as {u} parts, valeur {v} ({pct})', pt: 'Você tem {u} cotas, valem {v} ({pct})', th: 'ถือ {u} หน่วย มูลค่า {v} ({pct})', id: 'Kamu punya {u} unit, senilai {v} ({pct})' },
  none: { en: 'Nothing here yet.', ko: '아직 없어요.', ja: 'まだありません。', zh: '还没有。', es: 'Aún no hay nada.', ar: 'لا شيء بعد.', vi: 'Chưa có gì.', fr: 'Rien pour l\'instant.', pt: 'Nada ainda.', th: 'ยังไม่มี', id: 'Belum ada.' },
  amount: { en: 'Amount to invest', ko: '투자할 금액', ja: '投資する金額', zh: '投资金额', es: 'Cantidad a invertir', ar: 'المبلغ المراد استثماره', vi: 'Số tiền đầu tư', fr: 'Montant à investir', pt: 'Valor a investir', th: 'จำนวนเงินที่จะลงทุน', id: 'Jumlah investasi' },
  buy: { en: 'Buy {n}', ko: '{n} 사기', ja: '{n} 買う', zh: '买入 {n}', es: 'Comprar {n}', ar: 'اشترِ {n}', vi: 'Mua {n}', fr: 'Acheter {n}', pt: 'Comprar {n}', th: 'ซื้อ {n}', id: 'Beli {n}' },
  sell: { en: 'Sell {p}%', ko: '{p}% 팔기', ja: '{p}% 売る', zh: '卖出 {p}%', es: 'Vender {p}%', ar: 'بِع {p}%', vi: 'Bán {p}%', fr: 'Vendre {p} %', pt: 'Vender {p}%', th: 'ขาย {p}%', id: 'Jual {p}%' },
  pendingBuy: { en: 'Reserved: buy {n} at the {day} opening price', ko: '예약 매수 {n}: {day} 개장 가격에 체결', ja: '予約買い {n}：{day}の寄り付き価格で約定', zh: '预约买入{n}：按{day}开盘价成交', es: 'Reservada: comprar {n} al precio de apertura del {day}', ar: 'محجوز: شراء {n} بسعر افتتاح {day}', vi: 'Đặt trước: mua {n} theo giá mở cửa {day}', fr: 'Réservé : achat de {n} au prix d\'ouverture du {day}', pt: 'Reservada: comprar {n} ao preço de abertura de {day}', th: 'จองซื้อ {n}: ที่ราคาเปิด {day}', id: 'Dipesan: beli {n} pada harga pembukaan {day}' },
  pendingSell: { en: 'Reserved: sell {u} units at the {day} opening price', ko: '예약 매도 {u}주: {day} 개장 가격에 체결', ja: '予約売り {u}口：{day}の寄り付き価格で約定', zh: '预约卖出{u}份：按{day}开盘价成交', es: 'Reservada: vender {u} unidades al precio de apertura del {day}', ar: 'محجوز: بيع {u} وحدة بسعر افتتاح {day}', vi: 'Đặt trước: bán {u} đơn vị theo giá mở cửa {day}', fr: 'Réservé : vente de {u} parts au prix d\'ouverture du {day}', pt: 'Reservada: vender {u} cotas ao preço de abertura de {day}', th: 'จองขาย {u} หน่วย: ที่ราคาเปิด {day}', id: 'Dipesan: jual {u} unit pada harga pembukaan {day}' },
  filledBuy: { en: 'Bought {u} units at {p}', ko: '{p}에 {u}주 샀어요', ja: '{p}で{u}口買いました', zh: '以{p}买入{u}份', es: 'Compraste {u} unidades a {p}', ar: 'اشتريت {u} وحدة بسعر {p}', vi: 'Đã mua {u} đơn vị giá {p}', fr: '{u} parts achetées à {p}', pt: 'Comprou {u} cotas a {p}', th: 'ซื้อ {u} หน่วยที่ราคา {p}', id: 'Membeli {u} unit di {p}' },
  filledSell: { en: 'Sold for {n}', ko: '{n}에 팔았어요', ja: '{n}で売りました', zh: '卖得{n}', es: 'Vendido por {n}', ar: 'بيع بمبلغ {n}', vi: 'Đã bán được {n}', fr: 'Vendu pour {n}', pt: 'Vendido por {n}', th: 'ขายได้ {n}', id: 'Terjual {n}' },
  cancelled: { en: 'Cancelled', ko: '취소됨', ja: '取り消し済み', zh: '已取消', es: 'Cancelada', ar: 'أُلغي', vi: 'Đã hủy', fr: 'Annulé', pt: 'Cancelada', th: 'ยกเลิกแล้ว', id: 'Dibatalkan' },
  cancel: { en: 'Cancel', ko: '취소', ja: '取り消す', zh: '取消', es: 'Cancelar', ar: 'إلغاء', vi: 'Hủy', fr: 'Annuler', pt: 'Cancelar', th: 'ยกเลิก', id: 'Batalkan' },
  ordered: { en: '📈 Order reserved: it fills at the opening price on {day} (Korea time).', ko: '📈 예약 주문했어요: {day}(한국시간) 개장 가격에 체결돼요.', ja: '📈 予約注文しました：{day}（韓国時間）の寄り付き価格で約定します。', zh: '📈 已预约下单：按{day}（韩国时间）的开盘价成交。', es: '📈 Orden reservada: se ejecuta al precio de apertura del {day} (hora de Corea).', ar: '📈 تم حجز الطلب: يُنفَّذ بسعر الافتتاح يوم {day} (بتوقيت كوريا).', vi: '📈 Đã đặt lệnh trước: khớp theo giá mở cửa ngày {day} (giờ Hàn Quốc).', fr: '📈 Ordre réservé : exécuté au prix d\'ouverture du {day} (heure de Corée).', pt: '📈 Ordem reservada: executa no preço de abertura de {day} (horário da Coreia).', th: '📈 จองคำสั่งแล้ว: จับคู่ที่ราคาเปิดวันที่ {day} (เวลาเกาหลี)', id: '📈 Order dipesan: terisi pada harga pembukaan {day} (waktu Korea).' },
  reserve: { en: 'The market is shut. An order now is reserved and fills at the next opening price. You can cancel it until then.', ko: '지금은 장 마감이에요. 지금 주문하면 예약으로 걸리고 다음 개장 가격에 체결돼요. 그 전에는 취소할 수 있어요.', ja: 'いまは取引時間外です。いま注文すると予約になり、次の寄り付き価格で約定します。それまでは取り消せます。', zh: '现在已收盘。现在下单会成为预约，按下一次开盘价成交。在那之前可以取消。', es: 'El mercado está cerrado. Una orden ahora queda reservada y se ejecuta al próximo precio de apertura. Puedes cancelarla hasta entonces.', ar: 'السوق مغلق. الطلب الآن يُحجز ويُنفَّذ بسعر الافتتاح القادم. يمكنك إلغاؤه حتى ذلك الحين.', vi: 'Thị trường đã đóng cửa. Lệnh đặt lúc này là lệnh đặt trước và khớp theo giá mở cửa kế tiếp. Bạn có thể hủy trước lúc đó.', fr: 'Le marché est fermé. Un ordre passé maintenant est réservé et s\'exécute au prochain prix d\'ouverture. Vous pouvez l\'annuler d\'ici là.', pt: 'O mercado está fechado. Uma ordem agora fica reservada e executa no próximo preço de abertura. Você pode cancelá-la até lá.', th: 'ตลาดปิดแล้ว คำสั่งตอนนี้จะเป็นการจองและจับคู่ที่ราคาเปิดครั้งถัดไป ยกเลิกได้ก่อนถึงตอนนั้น', id: 'Pasar sedang tutup. Order sekarang menjadi pesanan dan terisi pada harga pembukaan berikutnya. Bisa dibatalkan sebelum itu.' },
  filledNews: { en: '📈 {n} investment orders went through. See them at a securities desk.', ko: '📈 투자 주문 {n}건이 체결됐어요. 증권 창구에서 확인해 보세요.', ja: '📈 投資注文{n}件が約定しました。証券窓口で確認してね。', zh: '📈 有{n}笔投资订单已成交，可到证券柜台查看。', es: '📈 Se ejecutaron {n} órdenes de inversión. Míralas en una mesa de valores.', ar: '📈 نُفِّذ {n} من أوامر الاستثمار. اطّلع عليها عند مكتب الأوراق المالية.', vi: '📈 {n} lệnh đầu tư đã khớp. Xem tại quầy chứng khoán.', fr: '📈 {n} ordres d\'investissement exécutés. Va voir au guichet de bourse.', pt: '📈 {n} ordens de investimento foram executadas. Veja no balcão da corretora.', th: '📈 คำสั่งลงทุน {n} รายการจับคู่แล้ว ดูได้ที่เคาน์เตอร์หลักทรัพย์', id: '📈 {n} order investasi sudah terisi. Lihat di meja sekuritas.' },
  mood: { en: 'Market mood: {m}', ko: '시장 분위기: {m}', ja: '市場の雰囲気：{m}', zh: '市场气氛：{m}', es: 'Ánimo del mercado: {m}', ar: 'مزاج السوق: {m}', vi: 'Tâm lý thị trường: {m}', fr: 'Humeur du marché : {m}', pt: 'Humor do mercado: {m}', th: 'บรรยากาศตลาด: {m}', id: 'Suasana pasar: {m}' },
  moods: {
    '-2': { en: 'gloomy', ko: '매우 흐림', ja: 'とても暗い', zh: '很低迷', es: 'muy sombrío', ar: 'قاتم جدًا', vi: 'rất ảm đạm', fr: 'très morose', pt: 'muito sombrio', th: 'ซบเซามาก', id: 'sangat muram' },
    '-1': { en: 'cloudy', ko: '흐림', ja: '暗め', zh: '偏低迷', es: 'nublado', ar: 'غائم', vi: 'ảm đạm', fr: 'morose', pt: 'nublado', th: 'ซบเซา', id: 'muram' },
    0: { en: 'calm', ko: '보통', ja: 'ふつう', zh: '平稳', es: 'tranquilo', ar: 'هادئ', vi: 'bình thường', fr: 'calme', pt: 'calmo', th: 'ปกติ', id: 'tenang' },
    1: { en: 'bright', ko: '맑음', ja: '明るめ', zh: '偏乐观', es: 'despejado', ar: 'مشرق', vi: 'tươi sáng', fr: 'bonne', pt: 'animado', th: 'สดใส', id: 'cerah' },
    2: { en: 'sunny', ko: '매우 맑음', ja: 'とても明るい', zh: '很乐观', es: 'radiante', ar: 'مشرق جدًا', vi: 'rất tươi sáng', fr: 'très bonne', pt: 'radiante', th: 'สดใสมาก', id: 'sangat cerah' },
  },
  moodSource: { en: 'Based on the Bank of Korea\'s News Sentiment Index ({day}), processed by the game. It leans every sector a little; it is not a forecast.', ko: '한국은행 뉴스심리지수({day})를 참고해 게임이 가공한 값이에요. 모든 업종을 조금씩 기울일 뿐, 예측은 아니에요.', ja: '韓国銀行のニュース心理指数（{day}）を参考にゲームが加工した値です。全業種を少し傾けるだけで、予測ではありません。', zh: '参考韩国银行新闻情绪指数（{day}）并由游戏加工而成。它只让各行业略有倾向，并非预测。', es: 'Basado en el Índice de Sentimiento de Noticias del Banco de Corea ({day}), procesado por el juego. Inclina un poco cada sector; no es un pronóstico.', ar: 'استنادًا إلى مؤشر معنويات الأخبار لبنك كوريا ({day}) بعد معالجته في اللعبة. يميل بكل القطاعات قليلًا وليس توقعًا.', vi: 'Dựa trên Chỉ số tâm lý tin tức của Ngân hàng Hàn Quốc ({day}), đã được trò chơi xử lý. Nó chỉ làm các ngành nghiêng nhẹ, không phải dự báo.', fr: 'D\'après l\'indice de sentiment des actualités de la Banque de Corée ({day}), retraité par le jeu. Il fait pencher un peu chaque secteur ; ce n\'est pas une prévision.', pt: 'Com base no Índice de Sentimento de Notícias do Banco da Coreia ({day}), processado pelo jogo. Inclina um pouco cada setor; não é uma previsão.', th: 'อ้างอิงดัชนีความเชื่อมั่นจากข่าวของธนาคารแห่งประเทศเกาหลี ({day}) ซึ่งเกมนำมาประมวลผล มีผลเอียงทุกกลุ่มเล็กน้อย ไม่ใช่การพยากรณ์', id: 'Berdasarkan Indeks Sentimen Berita Bank of Korea ({day}), diolah oleh game. Hanya sedikit mencondongkan tiap sektor; bukan ramalan.' },
  rumor: { en: 'News · {x}', ko: '소식 · {x}', ja: 'ニュース · {x}', zh: '消息 · {x}', es: 'Noticia · {x}', ar: 'خبر · {x}', vi: 'Tin · {x}', fr: 'Info · {x}', pt: 'Notícia · {x}', th: 'ข่าว · {x}', id: 'Kabar · {x}' },
  rumorTrue: { en: 'It happened: {x}', ko: '그대로 됐어요: {x}', ja: 'そのとおりに：{x}', zh: '如其所言：{x}', es: 'Se cumplió: {x}', ar: 'تحقق: {x}', vi: 'Đúng như vậy: {x}', fr: 'Confirmé : {x}', pt: 'Confirmado: {x}', th: 'เป็นไปตามนั้น: {x}', id: 'Terjadi: {x}' },
  rumorFalse: { en: 'It did not happen: {x}', ko: '그렇게 되지 않았어요: {x}', ja: 'そうはならず：{x}', zh: '未能如愿：{x}', es: 'No se cumplió: {x}', ar: 'لم يتحقق: {x}', vi: 'Không thành: {x}', fr: 'Raté : {x}', pt: 'Não se confirmou: {x}', th: 'ไม่เป็นไปตามนั้น: {x}', id: 'Tidak terjadi: {x}' },
  newsWall: { en: 'MARKET NEWS', ko: '증권가 뉴스', ja: 'マーケットニュース', zh: '市场快讯', es: 'NOTICIAS DEL MERCADO', ar: 'أخبار السوق', vi: 'TIN THỊ TRƯỜNG', fr: 'INFOS MARCHÉ', pt: 'NOTÍCIAS DO MERCADO', th: 'ข่าวตลาด', id: 'KABAR PASAR' },
  noNews: { en: 'No news yet.', ko: '아직 뉴스가 없어요.', ja: 'まだニュースはありません。', zh: '暂无消息。', es: 'Aún no hay noticias.', ar: 'لا أخبار بعد.', vi: 'Chưa có tin nào.', fr: 'Pas encore de nouvelles.', pt: 'Ainda não há notícias.', th: 'ยังไม่มีข่าว', id: 'Belum ada kabar.' },
  past: { en: 'last 7 days {a}', ko: '최근 7일 {a}', ja: '直近7日 {a}', zh: '近7天 {a}', es: 'últimos 7 días {a}', ar: 'آخر 7 أيام {a}', vi: '7 ngày qua {a}', fr: '7 derniers jours {a}', pt: 'últimos 7 dias {a}', th: '7 วันล่าสุด {a}', id: '7 hari terakhir {a}' },
  sinceNews: { en: '{p} since the news', ko: '소식 뒤 {p}', ja: 'ニュース後 {p}', zh: '消息后 {p}', es: '{p} desde la noticia', ar: '{p} منذ الخبر', vi: '{p} từ khi có tin', fr: '{p} depuis la nouvelle', pt: '{p} desde a notícia', th: 'หลังข่าว {p}', id: '{p} sejak berita' },
  odd: { en: '{t}: odd news about the boss…', ko: '{t}: 대표의 알 수 없는 소식…', ja: '{t}：社長の謎のニュース…', zh: '{t}：关于老板的奇怪消息…', es: '{t}: una noticia rara sobre el jefe…', ar: '{t}: خبر غريب عن المدير…', vi: '{t}: tin lạ về sếp…', fr: '{t} : une drôle de nouvelle sur le patron…', pt: '{t}: uma notícia estranha sobre o chefe…', th: '{t}: ข่าวแปลกๆ เกี่ยวกับผู้บริหาร…', id: '{t}: kabar aneh tentang bosnya…' },
  macro: { en: 'Market news: several sectors may move together', ko: '시장 뉴스: 여러 업종이 함께 움직일 수 있어요', ja: '市場ニュース：複数の業種がいっしょに動くかも', zh: '市场消息：多个行业可能一起波动', es: 'Noticia del mercado: varios sectores pueden moverse juntos', ar: 'خبر السوق: قد تتحرك عدة قطاعات معًا', vi: 'Tin thị trường: nhiều ngành có thể cùng biến động', fr: 'Info marché : plusieurs secteurs peuvent bouger ensemble', pt: 'Notícia do mercado: vários setores podem se mover juntos', th: 'ข่าวตลาด: หลายกลุ่มธุรกิจอาจขยับพร้อมกัน', id: 'Kabar pasar: beberapa sektor bisa bergerak bersama' },
  bigUp: { en: '{t}: something very big may be coming', ko: '{t}: 아주 큰 호재가 올 수도 있어요', ja: '{t}：とても大きな好材料が来るかも', zh: '{t}：可能有重大利好', es: '{t}: puede venir algo muy grande', ar: '{t}: قد يأتي خبر كبير جدًا', vi: '{t}: có thể sắp có tin rất lớn', fr: '{t} : quelque chose de très gros se prépare peut-être', pt: '{t}: pode vir algo muito grande', th: '{t}: อาจมีข่าวดีครั้งใหญ่', id: '{t}: mungkin ada kabar sangat besar' },
  bigDown: { en: '{t}: a very big risk is in the air', ko: '{t}: 아주 큰 악재가 올 수도 있어요', ja: '{t}：とても大きな悪材料が来るかも', zh: '{t}：可能有重大利空', es: '{t}: hay un riesgo muy grande en el aire', ar: '{t}: خطر كبير جدًا يلوح', vi: '{t}: có thể sắp có rủi ro rất lớn', fr: '{t} : un très gros risque plane', pt: '{t}: há um risco muito grande no ar', th: '{t}: อาจมีข่าวร้ายครั้งใหญ่', id: '{t}: ada risiko sangat besar' },
  rumorHow: { en: 'News comes out before the next price. A company whose news has gone the same way lately (▲▲) is likelier to do so again, but falls harder if it breaks.', ko: '다음 가격 전에 소식이 먼저 나와요. 최근 같은 방향으로 이어진 회사(▲▲)는 소식대로 될 때가 더 많지만, 어긋나면 더 크게 움직여요.', ja: '次の価格の前にニュースが出ます。最近同じ方向が続いた会社（▲▲）はそのとおりになりやすいですが、外れると大きく動きます。', zh: '下一个价格公布前会先有消息。近期同方向连续的公司（▲▲）更容易如其所言，但落空时波动更大。', es: 'Las noticias salen antes del próximo precio. Una empresa con noticias recientes en la misma dirección (▲▲) suele repetir, pero cae más si falla.', ar: 'تصدر الأخبار قبل السعر التالي. الشركة التي سارت أخبارها مؤخرًا في اتجاه واحد (▲▲) يرجح أن تكرره، لكنها تتحرك أكثر إن خاب.', vi: 'Tin ra trước giá tiếp theo. Công ty có tin gần đây cùng một hướng (▲▲) dễ lặp lại hơn, nhưng biến động mạnh hơn nếu trật.', fr: 'Les infos sortent avant le prochain prix. Une entreprise dont les infos récentes vont dans le même sens (▲▲) a plus de chances de continuer, mais bouge plus fort si ça casse.', pt: 'As notícias saem antes do próximo preço. Uma empresa com notícias recentes na mesma direção (▲▲) tende a repetir, mas se move mais se falhar.', th: 'ข่าวจะออกก่อนราคาถัดไป บริษัทที่ข่าวช่วงนี้ไปทางเดียวกัน (▲▲) มักเป็นไปตามข่าวมากขึ้น แต่ถ้าพลาดจะขยับแรงกว่า', id: 'Kabar keluar sebelum harga berikutnya. Perusahaan dengan kabar searah belakangan ini (▲▲) lebih mungkin mengulang, tetapi bergerak lebih besar jika meleset.' },
  sector: { en: 'Sector: {t}', ko: '업종: {t}', ja: '業種：{t}', zh: '行业：{t}', es: 'Sector: {t}', ar: 'القطاع: {t}', vi: 'Ngành: {t}', fr: 'Secteur : {t}', pt: 'Setor: {t}', th: 'กลุ่มธุรกิจ: {t}', id: 'Sektor: {t}' },
  moved: { en: 'Themes became company shares. A theme you held was split half and half into its sector\'s two companies; what it is worth and what you paid are unchanged.', ko: '테마 투자가 회사 주식으로 바뀌었어요. 가지고 있던 테마는 그 업종의 두 회사로 반반 나뉘었고, 평가액과 산 금액은 그대로예요.', ja: 'テーマ投資が会社の株に変わりました。持っていたテーマはその業種の2社に半分ずつ分けられ、評価額と購入額はそのままです。', zh: '主题投资已改为公司股票。你持有的主题已对半分到该行业的两家公司，市值和买入金额不变。', es: 'Los temas pasaron a ser acciones de empresas. El tema que tenías se dividió a medias entre las dos empresas de su sector; su valor y lo que pagaste no cambian.', ar: 'تحوّلت القطاعات إلى أسهم شركات. قُسِّم ما كنت تملكه مناصفةً بين شركتَي القطاع، والقيمة وما دفعته لم يتغيرا.', vi: 'Đầu tư theo chủ đề đã đổi thành cổ phiếu công ty. Chủ đề bạn giữ được chia đôi cho hai công ty cùng ngành; giá trị và số tiền đã trả không đổi.', fr: 'Les thèmes sont devenus des actions d\'entreprises. Le thème que tu détenais a été partagé à parts égales entre les deux entreprises de son secteur ; sa valeur et ce que tu as payé ne changent pas.', pt: 'Os temas viraram ações de empresas. O tema que você tinha foi dividido meio a meio entre as duas empresas do setor; o valor e o que você pagou não mudam.', th: 'การลงทุนแบบธีมเปลี่ยนเป็นหุ้นบริษัทแล้ว ธีมที่คุณถืออยู่ถูกแบ่งครึ่งให้สองบริษัทในกลุ่มธุรกิจนั้น มูลค่าและเงินที่จ่ายไปยังเท่าเดิม', id: 'Tema berubah menjadi saham perusahaan. Tema yang kamu pegang dibagi rata ke dua perusahaan di sektornya; nilai dan yang kamu bayar tidak berubah.' },
  indexAbout: { en: 'The whole market in one: it moves by the average of the 26 companies.', ko: '시장 전체를 한 번에: 26개 회사의 평균만큼 움직여요.', ja: '市場全体をまとめて：26社の平均と同じだけ動きます。', zh: '一次买下整个市场：按26家公司的平均涨跌变动。', es: 'Todo el mercado en uno: se mueve con el promedio de las 26 empresas.', ar: 'السوق كله في واحد: يتحرك بمتوسط الشركات الـ26.', vi: 'Cả thị trường trong một: biến động theo mức trung bình của 26 công ty.', fr: 'Tout le marché en un : il suit la moyenne des 26 entreprises.', pt: 'O mercado inteiro em um: move-se pela média das 26 empresas.', th: 'ทั้งตลาดในตัวเดียว: เคลื่อนไหวตามค่าเฉลี่ยของ 26 บริษัท', id: 'Seluruh pasar dalam satu: bergerak mengikuti rata-rata 26 perusahaan.' },
  inverseAbout: { en: 'The index upside down: when the Modu Composite falls 1%, this rises 1%, and the other way round. It follows each price change, so over a long time it is not an exact mirror.', ko: '종합지수의 반대로 움직여요. 모두 종합지수가 1% 내리면 1% 오르고, 오르면 그만큼 내려요. 가격이 바뀔 때마다 반대로 따라가서, 오래 두면 정확한 거울은 아니에요.', ja: '総合指数の逆に動きます。モドゥ総合指数が1%下がると1%上がり、上がるとその分下がります。価格が変わるたびに逆に動くので、長く持つと正確な鏡にはなりません。', zh: '与综合指数反向变动：MODU综合指数跌1%，它涨1%，反之亦然。它跟随每次价格变动，所以长期并非精确镜像。', es: 'El índice al revés: si el Índice Modu cae 1%, este sube 1%, y viceversa. Sigue cada cambio de precio, así que a largo plazo no es un espejo exacto.', ar: 'عكس المؤشر: إذا هبط مؤشر مودو 1% ارتفع هذا 1% والعكس. يتبع كل تغيّر في السعر، لذا ليس مرآة دقيقة على المدى الطويل.', vi: 'Ngược với chỉ số: khi Chỉ số tổng hợp Modu giảm 1% thì tăng 1%, và ngược lại. Nó theo từng lần đổi giá nên về lâu dài không phải tấm gương chính xác.', fr: 'L\'indice à l\'envers : quand l\'Indice Modu baisse de 1 %, il monte de 1 %, et inversement. Il suit chaque changement de prix : sur la durée, ce n\'est pas un miroir exact.', pt: 'O índice ao contrário: se o Índice Modu cai 1%, este sobe 1%, e vice-versa. Segue cada mudança de preço, então a longo prazo não é um espelho exato.', th: 'เคลื่อนไหวตรงข้ามดัชนี: ดัชนีรวมโมดูลง 1% ตัวนี้ขึ้น 1% และกลับกัน มันตามทุกครั้งที่ราคาเปลี่ยน ถือนาน ๆ จึงไม่ใช่กระจกเงาเป๊ะ', id: 'Kebalikan indeks: saat Indeks Gabungan Modu turun 1%, ini naik 1%, dan sebaliknya. Ia mengikuti tiap perubahan harga, jadi dalam jangka panjang bukan cermin persis.' },
  indexUp: { en: 'The whole market rose sharply today', ko: '오늘 시장 전체가 크게 올랐어요', ja: '今日は市場全体が大きく上がりました', zh: '今天整个市场大幅上涨', es: 'Hoy todo el mercado subió con fuerza', ar: 'ارتفع السوق كله بقوة اليوم', vi: 'Hôm nay cả thị trường tăng mạnh', fr: 'Tout le marché a fortement monté aujourd\'hui', pt: 'Hoje o mercado inteiro subiu forte', th: 'วันนี้ทั้งตลาดขึ้นแรง', id: 'Hari ini seluruh pasar naik tajam' },
  indexDown: { en: 'The whole market fell sharply today', ko: '오늘 시장 전체가 크게 내렸어요', ja: '今日は市場全体が大きく下がりました', zh: '今天整个市场大幅下跌', es: 'Hoy todo el mercado cayó con fuerza', ar: 'انخفض السوق كله بقوة اليوم', vi: 'Hôm nay cả thị trường giảm mạnh', fr: 'Tout le marché a fortement baissé aujourd\'hui', pt: 'Hoje o mercado inteiro caiu forte', th: 'วันนี้ทั้งตลาดลงแรง', id: 'Hari ini seluruh pasar turun tajam' },
  back: { en: 'Back', ko: '뒤로', ja: '戻る', zh: '返回', es: 'Volver', ar: 'رجوع', vi: 'Quay lại', fr: 'Retour', pt: 'Voltar', th: 'กลับ', id: 'Kembali' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭', es: 'Cerrar', ar: 'إغلاق', vi: 'Đóng', fr: 'Fermer', pt: 'Fechar', th: 'ปิด', id: 'Tutup' },
  soon: { en: '🚧 Trading opens soon. Prices are already moving: come and watch!', ko: '🚧 거래는 곧 열려요. 가격은 벌써 움직이고 있으니 구경해 보세요!', ja: '🚧 取引はもうすぐ始まります。価格はもう動いているので見てみてね！', zh: '🚧 交易即将开放。价格已经在变动，来看看吧！', es: '🚧 El comercio abre pronto. Los precios ya se mueven: ¡ven a verlos!', ar: '🚧 يبدأ التداول قريبًا. الأسعار تتحرك بالفعل، تعال وشاهد!', vi: '🚧 Giao dịch sắp mở. Giá đã bắt đầu biến động, hãy ghé xem!', fr: '🚧 Les échanges ouvrent bientôt. Les prix bougent déjà : viens voir !', pt: '🚧 As negociações abrem em breve. Os preços já estão mudando: venha ver!', th: '🚧 การซื้อขายจะเปิดเร็วๆ นี้ ราคาเริ่มขยับแล้ว มาดูกัน!', id: '🚧 Perdagangan segera dibuka. Harga sudah bergerak: ayo lihat!' },
  // The home computer (Yozi 2026-12-02): a fee for trading from home.
  feeHow: { en: '💻 Orders from here pay a {p} fee. Free at Modu Securities in the 63 tower.', ko: '💻 여기서 주문하면 수수료 {p}가 붙어요. 63빌딩 모두증권 창구에서는 무료예요.', ja: '💻 ここからの注文は手数料{p}がかかります。63ビルのモドゥ証券の窓口なら無料です。', zh: '💻 在这里下单要付{p}手续费。到63大厦的MODU证券柜台免费。', es: '💻 Las órdenes desde aquí pagan una comisión del {p}. Gratis en Modu Securities, en la torre 63.', ar: '💻 الطلبات من هنا عليها رسوم {p}. مجانًا في Modu Securities ببرج 63.', vi: '💻 Đặt lệnh từ đây mất phí {p}. Miễn phí tại quầy Modu Securities ở tòa 63.', fr: '💻 Les ordres passés d\'ici paient {p} de frais. Gratuit chez Modu Securities, dans la tour 63.', pt: '💻 Ordens daqui pagam taxa de {p}. Grátis na Modu Securities, na torre 63.', th: '💻 สั่งซื้อขายจากที่นี่มีค่าธรรมเนียม {p} ฟรีที่ Modu Securities ในตึก 63', id: '💻 Order dari sini kena biaya {p}. Gratis di Modu Securities di menara 63.' },
  feeBuy: { en: 'Fee {f} · invested {v}', ko: '수수료 {f} · 투자 금액 {v}', ja: '手数料{f}・投資額{v}', zh: '手续费{f}·投资金额{v}', es: 'Comisión {f} · se invierte {v}', ar: 'الرسوم {f} · المستثمر {v}', vi: 'Phí {f} · đầu tư {v}', fr: 'Frais {f} · investi {v}', pt: 'Taxa {f} · investido {v}', th: 'ค่าธรรมเนียม {f} · ลงทุน {v}', id: 'Biaya {f} · diinvestasikan {v}' },
  feeSell: { en: 'Selling here: a {p} fee comes out of what it brings.', ko: '여기서 팔면 받는 돈에서 수수료 {p}를 떼요.', ja: 'ここで売ると、受け取る額から手数料{p}を差し引きます。', zh: '在这里卖出，会从所得中扣{p}手续费。', es: 'Si vendes aquí, se descuenta una comisión del {p} de lo que recibas.', ar: 'البيع من هنا: تُخصم رسوم {p} مما تحصل عليه.', vi: 'Bán ở đây: trừ phí {p} từ số tiền nhận được.', fr: 'Vendre d\'ici : {p} de frais sont retirés de ce que tu reçois.', pt: 'Vendendo daqui: uma taxa de {p} sai do que você recebe.', th: 'ขายจากที่นี่: หักค่าธรรมเนียม {p} จากเงินที่ได้', id: 'Jual dari sini: biaya {p} dipotong dari hasilnya.' },
  // The computer's news list (Yozi 2026-12-02: standing still, the last 7 days).
  newsTab: { en: '📰 Recent news', ko: '📰 최근 뉴스', ja: '📰 最近のニュース', zh: '📰 最近新闻', es: '📰 Noticias recientes', ar: '📰 آخر الأخبار', vi: '📰 Tin gần đây', fr: '📰 Actus récentes', pt: '📰 Notícias recentes', th: '📰 ข่าวล่าสุด', id: '📰 Berita terbaru' },
  today: { en: 'Today', ko: '오늘', ja: '今日', zh: '今天', es: 'Hoy', ar: 'اليوم', vi: 'Hôm nay', fr: 'Aujourd\'hui', pt: 'Hoje', th: 'วันนี้', id: 'Hari ini' },
  newsDays: { en: 'The last 7 days. 📢 a rumour before a price, 📰 it came true, ❗ it didn\'t.', ko: '최근 7일 뉴스예요. 📢 가격 전 소문, 📰 사실로 확인, ❗ 빗나감.', ja: '最近7日間のニュース。📢 価格前のうわさ、📰 事実と確認、❗ 外れ。', zh: '最近7天的新闻。📢 价格公布前的传闻，📰 已证实，❗ 未成真。', es: 'Los últimos 7 días. 📢 rumor antes del precio, 📰 se cumplió, ❗ no se cumplió.', ar: 'آخر 7 أيام. 📢 شائعة قبل السعر، 📰 تحققت، ❗ لم تتحقق.', vi: '7 ngày gần đây. 📢 tin đồn trước giá, 📰 đã đúng, ❗ không đúng.', fr: 'Les 7 derniers jours. 📢 rumeur avant le prix, 📰 confirmée, ❗ démentie.', pt: 'Últimos 7 dias. 📢 boato antes do preço, 📰 confirmado, ❗ não se confirmou.', th: 'ข่าว 7 วันล่าสุด 📢 ข่าวลือก่อนราคา 📰 เป็นจริง ❗ ไม่จริง', id: '7 hari terakhir. 📢 rumor sebelum harga, 📰 terbukti, ❗ meleset.' },
  feeTaken: { en: ' (fee {f})', ko: ' (수수료 {f})', ja: '（手数料{f}）', zh: '（手续费{f}）', es: ' (comisión {f})', ar: ' (الرسوم {f})', vi: ' (phí {f})', fr: ' (frais {f})', pt: ' (taxa {f})', th: ' (ค่าธรรมเนียม {f})', id: ' (biaya {f})' },
  look: { en: '👀 A friend\'s computer: you can watch the prices. Trade on your own computer at home or at Modu Securities.', ko: '👀 친구 컴퓨터예요: 시세만 볼 수 있어요. 거래는 내 집 컴퓨터나 모두증권에서 해요.', ja: '👀 友だちのパソコンです：相場だけ見られます。取引は自分の家のパソコンかモドゥ証券で。', zh: '👀 这是朋友的电脑：只能看行情。交易请用自己家的电脑或到MODU证券。', es: '👀 El ordenador de un amigo: puedes ver los precios. Opera desde tu casa o en Modu Securities.', ar: '👀 حاسوب صديق: يمكنك مشاهدة الأسعار فقط. تداول من حاسوب منزلك أو في Modu Securities.', vi: '👀 Máy tính của bạn bè: chỉ xem giá. Giao dịch bằng máy ở nhà bạn hoặc tại Modu Securities.', fr: '👀 L\'ordinateur d\'un ami : tu peux regarder les prix. Pour investir, utilise le tien ou va chez Modu Securities.', pt: '👀 Computador de um amigo: só dá para ver os preços. Negocie no seu computador ou na Modu Securities.', th: '👀 คอมพิวเตอร์ของเพื่อน: ดูราคาได้อย่างเดียว ซื้อขายด้วยคอมที่บ้านคุณหรือที่ Modu Securities', id: '👀 Komputer teman: kamu hanya bisa melihat harga. Bertransaksi di komputer rumahmu atau di Modu Securities.' },
  news: {
    up1: { en: '{t}: big orders pour in', ko: '{t}: 대형 수주 소식', ja: '{t}：大型受注のニュース', zh: '{t}：传来大额订单', es: '{t}: llegan grandes pedidos', ar: '{t}: تدفق طلبات كبيرة', vi: '{t}: tin trúng đơn hàng lớn', fr: '{t} : grosses commandes', pt: '{t}: chegam grandes pedidos', th: '{t}: ข่าวได้ออเดอร์ใหญ่', id: '{t}: pesanan besar berdatangan' },
    up2: { en: '{t}: a new hit product', ko: '{t}: 신제품 대박 조짐', ja: '{t}：新製品がヒットの兆し', zh: '{t}：新品大卖迹象', es: '{t}: un nuevo producto triunfa', ar: '{t}: منتج جديد ناجح', vi: '{t}: sản phẩm mới gây sốt', fr: '{t} : un nouveau produit cartonne', pt: '{t}: novo produto faz sucesso', th: '{t}: สินค้าใหม่มาแรง', id: '{t}: produk baru laris' },
    up3: { en: '{t}: demand abroad jumps', ko: '{t}: 해외 수요 급증', ja: '{t}：海外需要が急増', zh: '{t}：海外需求激增', es: '{t}: se dispara la demanda exterior', ar: '{t}: قفزة في الطلب الخارجي', vi: '{t}: nhu cầu nước ngoài tăng vọt', fr: '{t} : la demande à l\'étranger bondit', pt: '{t}: demanda externa dispara', th: '{t}: ความต้องการต่างประเทศพุ่ง', id: '{t}: permintaan luar negeri melonjak' },
    down1: { en: '{t}: orders slow down', ko: '{t}: 주문 둔화 우려', ja: '{t}：受注鈍化の懸念', zh: '{t}：订单放缓担忧', es: '{t}: se frenan los pedidos', ar: '{t}: تباطؤ الطلبات', vi: '{t}: lo ngại đơn hàng chậm lại', fr: '{t} : les commandes ralentissent', pt: '{t}: pedidos desaceleram', th: '{t}: กังวลออเดอร์ชะลอ', id: '{t}: pesanan melambat' },
    down2: { en: '{t}: costs climb', ko: '{t}: 원가 상승 부담', ja: '{t}：コスト上昇の重荷', zh: '{t}：成本上升压力', es: '{t}: suben los costes', ar: '{t}: ارتفاع التكاليف', vi: '{t}: áp lực chi phí tăng', fr: '{t} : les coûts grimpent', pt: '{t}: custos sobem', th: '{t}: ต้นทุนพุ่ง', id: '{t}: biaya naik' },
    down3: { en: '{t}: investors take profits', ko: '{t}: 차익 실현 매물', ja: '{t}：利益確定売り', zh: '{t}：获利了结抛售', es: '{t}: recogida de beneficios', ar: '{t}: المستثمرون يجنون الأرباح', vi: '{t}: nhà đầu tư chốt lời', fr: '{t} : prises de bénéfices', pt: '{t}: investidores realizam lucros', th: '{t}: นักลงทุนขายทำกำไร', id: '{t}: investor ambil untung' },
  },
  why: {
    typeAmount: { en: 'Type an amount.', ko: '금액을 적어 주세요.', ja: '金額を入力してね。', zh: '请输入金额。', es: 'Escribe una cantidad.', ar: 'اكتب المبلغ.', vi: 'Hãy nhập số tiền.', fr: 'Écris un montant.', pt: 'Digite um valor.', th: 'พิมพ์จำนวนเงิน', id: 'Ketik jumlahnya.' },
    poor: { en: 'You don\'t have enough money.', ko: '돈이 부족해요.', ja: 'お金が足りません。', zh: '钱不够。', es: 'No tienes suficiente dinero.', ar: 'ليس لديك مال كافٍ.', vi: 'Bạn không đủ tiền.', fr: 'Tu n\'as pas assez d\'argent.', pt: 'Você não tem dinheiro suficiente.', th: 'เงินไม่พอ', id: 'Uangmu tidak cukup.' },
    short: { en: 'You don\'t hold that much.', ko: '그만큼 갖고 있지 않아요.', ja: 'そんなに持っていません。', zh: '没有持有那么多。', es: 'No tienes tanto.', ar: 'لا تملك هذا القدر.', vi: 'Bạn không có nhiều như vậy.', fr: 'Tu n\'en as pas autant.', pt: 'Você não tem tudo isso.', th: 'ถือไม่มากขนาดนั้น', id: 'Kamu tidak punya sebanyak itu.' },
    big: { en: 'One order can be up to ₩1,000,000,000. Place more orders for more.', ko: '주문 한 번은 10억 원까지예요. 더 하려면 여러 번 주문해 주세요.', ja: '1回の注文は10億ウォンまで。もっとなら何回かに分けてね。', zh: '每笔订单最多10亿韩元，更多请分几次下单。', es: 'Una orden puede ser de hasta ₩1,000,000,000. Haz más órdenes para más.', ar: 'الأمر الواحد حتى ₩1,000,000,000. ضع أوامر أكثر للمزيد.', vi: 'Mỗi lệnh tối đa ₩1,000,000,000. Muốn nhiều hơn hãy đặt thêm lệnh.', fr: 'Un ordre peut aller jusqu\'à 1 000 000 000 ₩. Passe plusieurs ordres pour plus.', pt: 'Uma ordem pode ser de até ₩1,000,000,000. Faça mais ordens para mais.', th: 'คำสั่งหนึ่งครั้งไม่เกิน ₩1,000,000,000 ถ้าต้องการมากกว่านี้ให้ส่งหลายครั้ง', id: 'Satu order maksimal ₩1,000,000,000. Buat beberapa order untuk lebih.' },
    late: { en: 'Too late to cancel: its price is already set.', ko: '취소하기엔 늦었어요. 이미 가격이 정해졌어요.', ja: '取り消すには遅すぎます。価格はもう決まりました。', zh: '来不及取消了，价格已确定。', es: 'Demasiado tarde para cancelar: el precio ya está fijado.', ar: 'فات وقت الإلغاء: حُدِّد السعر بالفعل.', vi: 'Quá muộn để hủy: giá đã được chốt.', fr: 'Trop tard pour annuler : le prix est déjà fixé.', pt: 'Tarde demais para cancelar: o preço já foi definido.', th: 'ยกเลิกไม่ทันแล้ว ราคาถูกกำหนดแล้ว', id: 'Terlambat untuk membatalkan: harganya sudah ditetapkan.' },
    closed: { en: 'Trading opens soon.', ko: '거래는 곧 열려요.', ja: '取引はもうすぐ始まります。', zh: '交易即将开放。', es: 'El comercio abre pronto.', ar: 'يبدأ التداول قريبًا.', vi: 'Giao dịch sắp mở.', fr: 'Les échanges ouvrent bientôt.', pt: 'As negociações abrem em breve.', th: 'การซื้อขายจะเปิดเร็วๆ นี้', id: 'Perdagangan segera dibuka.' },
    offline: { en: 'Couldn\'t reach the market. Try again in a moment.', ko: '시장에 연결하지 못했어요. 잠시 후 다시 해 주세요.', ja: '市場につながりませんでした。少し後でもう一度。', zh: '无法连接市场，请稍后再试。', es: 'No se pudo contactar con el mercado. Inténtalo en un momento.', ar: 'تعذّر الوصول إلى السوق. حاول بعد قليل.', vi: 'Không kết nối được thị trường. Thử lại sau nhé.', fr: 'Impossible de joindre le marché. Réessaie dans un instant.', pt: 'Não foi possível acessar o mercado. Tente de novo daqui a pouco.', th: 'เชื่อมต่อตลาดไม่ได้ ลองใหม่อีกครั้ง', id: 'Tidak bisa terhubung ke pasar. Coba lagi sebentar.' },
  },
};
const WHY_OF = { amount: 'typeAmount', theme: 'offline', open: 'offline', bad: 'offline', signin: 'offline', none: 'offline' };
export const whyText = (r) => L(INVEST_TEXT.why[r] || INVEST_TEXT.why[WHY_OF[r]] || INVEST_TEXT.why.offline);
// A fee rate as a percent ('1%', '0.5%'), and the won a buy of n pays
// (rounded up, like the server: supabase/084_invest_home_fee.sql).
export const feePct = (r) => `${Math.round(r * 10000) / 100}%`;
export const feeOf = (n, r) => (r > 0 && n > 0 ? Math.min(n, Math.ceil(Math.round(n * r * 1e6) / 1e6)) : 0); // (700 × 0.01 is 7.000…01 in floats)
// A company's entry in data/invest-companies.js ('semi2' → COMPANIES.semi[1]).
export const company = (id) => { const sec = sectorOf(id); return sec ? COMPANIES[sec]?.[Number(id.slice(-1)) - 1] || null : null; };
// What a thing to buy is called: the company's name, or the index's (a
// sector's own name for a sector: old orders, and the sector headings).
// "🌥️ Market mood: cloudy" for the market's mood, '' when there is none.
export function moodText(mk) {
  const lv = moodLevel(mk?.mood);
  if (lv == null || !mk?.mood_day) return '';
  return MOOD_ICON[lv] + ' ' + fmt(L(INVEST_TEXT.mood), { m: L(INVEST_TEXT.moods[lv]) });
}
// The rumours about the next price, as lines: [{ text, dir }] (what is said,
// never whether it is so: the server keeps that). Korean and English read the
// sector's own sentences (data/invest-rumors.js); the rest a general one.
// News of another kind (supabase/096_invest_stories.sql): 'macro' the whole
// market's, 'big' a huge day in the air, 'odd' a line nobody can read.
const NEWS_ICON = { co: '📢', macro: '🌐', big: '🚨', odd: '🤔' };
const kindOf = (r) => (NEWS_ICON[r?.kind] ? r.kind : 'co');
const rumorSay = (r, i, at) => {
  const lang = getLanguage(), kind = kindOf(r);
  if (kind !== 'co') {
    const name = kind === 'macro' ? '' : themeName(r.theme), own = kindSet(kind, r.dir, r.n, lang);
    // A coin flip: ❓ while it stands, ❓→▲/▼ once it came out, so the arrow
    // reads as how it went, not as what the news said (Yozi 2026-12-29).
    if (kind === 'odd') { const base = fmt(own || L(INVEST_TEXT.odd), { t: name }); return `${base} ${i === 0 ? '❓' : i === 1 ? '❓→▲' : '❓→▼'}`; }
    if (own) return fmt(own[i], { t: name });
    const base = kind === 'macro' ? L(INVEST_TEXT.macro) : fmt(L(INVEST_TEXT[r.dir > 0 ? 'bigUp' : 'bigDown']), { t: name });
    return i === 0 ? base : fmt(L(INVEST_TEXT[i === 1 ? 'rumorTrue' : 'rumorFalse']), { x: base });
  }
  const set = rumorSet(sectorOf(r.theme), r.dir, r.n, lang, r.key || r.at || at, r.theme);
  if (set) return fmt(set[i], { t: themeName(r.theme) });
  const base = fmt(L(INVEST_TEXT.news[(r.dir > 0 ? 'up' : 'down') + Math.min(3, Math.max(1, Number(r.n) || 1))]), { t: themeName(r.theme) });
  return i === 0 ? base : fmt(L(INVEST_TEXT[i === 1 ? 'rumorTrue' : 'rumorFalse']), { x: base });
};
const rumorOk = (r) => r && (r.dir === 1 || r.dir === -1 || (r.kind === 'odd' && r.dir === 0)) && (r.kind === 'macro' || sectorOf(r.theme));
// Which line says how it came out, and the way the price was pushed: odd news
// went the way the server now says; the rest as said if true, the other way if not.
const outLine = (r) => (kindOf(r) === 'odd' ? (r.dir > 0 ? 1 : 2) : r.truth ? 1 : 2);
const outDir = (r) => (kindOf(r) === 'odd' || r.truth ? r.dir : -r.dir);
// What happened to the company in the last 7 days, newest last, as arrows ('▲▲▼'); '' with nothing.
// How far its company has moved on a piece of news since it came out (SQL 100): '+1.2%'; '' while it has not (or for news nobody can read the way of).
export const movedText = (r) => (typeof r?.jump === 'number' && Number.isFinite(r.jump) ? (r.jump > 0 ? '+' : r.jump < 0 ? '−' : '') + (Math.abs(r.jump) * 100).toFixed(1) + '%' : '');
const pastText = (r) => (Array.isArray(r.past) ? r.past.slice(-5).map((v) => (v > 0 ? '▲' : v < 0 ? '▼' : '')).join('') : '');
export function rumorLines(mk) {
  return (mk?.rumors || []).filter(rumorOk).map((r) => ({ dir: r.dir, kind: kindOf(r), icon: NEWS_ICON[kindOf(r)], past: pastText(r), moved: movedText(r), text: fmt(L(INVEST_TEXT.rumor), { x: rumorSay(r, 0, mk.next) }) }));
}
// How the last price's rumours came out: [{ text, dir, truth }], `dir` the
// way the price was pushed (the other way from the rumour when it was false).
export function rumorResults(mk) {
  return (mk?.results || []).filter((r) => rumorOk(r) && typeof r.truth === 'boolean').map((r) => ({
    truth: r.truth, dir: outDir(r), text: rumorSay(r, outLine(r), mk.at),
  }));
}
// The month's news (cloud.investNews → supabase invest_news): a line for each
// rumour, as it stands now: still said (dir 0), or how it came out (`dir` the
// way the price was pushed). [{ at, kind: 'rumor' | 'true' | 'false', dir, icon, text }]
export function newsFeed(items) {
  return (Array.isArray(items) ? items : []).filter(rumorOk).map((r) => {
    const out = typeof r.truth === 'boolean';
    return {
      at: r.at, kind: !out ? 'rumor' : r.truth ? 'true' : 'false', dir: !out ? 0 : outDir(r),
      icon: !out || kindOf(r) === 'odd' ? NEWS_ICON[kindOf(r)] : r.truth ? '📰' : '❗', // (a coin flip is neither true nor false)
      text: !out ? fmt(L(INVEST_TEXT.rumor), { x: rumorSay(r, 0) }) : rumorSay(r, outLine(r)),
    };
  });
}
export const themeName = (id) => L(company(id)?.name || THEME_NAME[id] || { en: id });
// A big day's news line: one of the theme's (made-up) companies and why.
// `day` picks which company, so everyone reads the same line that day.
export function newsText(id, change, n, day = '') {
  if (!n) return '';
  if (id === INDEX) return L(change >= 0 ? INVEST_TEXT.indexUp : INVEST_TEXT.indexDown); // (the index has no companies)
  if (id === INVERSE) return L(change >= 0 ? INVEST_TEXT.indexDown : INVEST_TEXT.indexUp); // (its inverse rose: the market fell)
  const key = (change >= 0 ? 'up' : 'down') + Math.min(3, Math.max(1, n));
  if (company(id)) return fmt(L(INVEST_TEXT.news[key]), { t: themeName(id) }); // a company: its own name
  const cs = COMPANIES[id] || [];
  const who = cs.length ? L(cs[(Number(String(day).slice(-2)) + n) % cs.length].name) + ' · ' : '';
  return who + fmt(L(INVEST_TEXT.news[key]), { t: themeName(id) });
}
// '2026-12-03' → '12/3'.
// "12/3" for a day, "12/3 10:30" for one of its price times ('YYYY-MM-DD HH:MM').
// The market's hours: weekdays 09:00 to 15:30, Korean time.
export function marketOpen(at = new Date()) {
  const k = new Date(at.getTime() + 9 * 3600e3);
  const day = k.getUTCDay(), min = k.getUTCHours() * 60 + k.getUTCMinutes();
  return day >= 1 && day <= 5 && min >= 9 * 60 && min < 15 * 60 + 30;
}
// What the boards say of time: with the market open, when a price last
// changed ("마지막 변동 12/3 11:37"); shut, only that it is and since when
// ("장 마감 12/3 15:30": the last change says nothing more then, Yozi).
export function boardWhen(mk, at = new Date()) {
  const made = String(mk?.at || mk?.day || '');
  if (marketOpen(at)) return made ? fmt(L(INVEST_TEXT.lastMove), { day: dayText(made) }) : '';
  return fmt(L(INVEST_TEXT.closed), { day: dayText(made.slice(0, 10)) }).replace(/\s+/g, ' ').trim();
}
export const dayText = (d) => { const m = /^\d{4}-(\d\d)-(\d\d)(?:[ T](\d\d:\d\d))?/.exec(String(d || '')); return m ? `${+m[1]}/${+m[2]}${m[3] ? ' ' + m[3] : ''}` : ''; };

const CSS = `
.invest-panel { z-index: 7; overflow-y: auto; overscroll-behavior: contain; /* (a long board scrolls: it grew past a phone's top, the first rows cut off) */
  max-height: calc(100vh - 28px - env(safe-area-inset-top) - env(safe-area-inset-bottom));
  max-height: calc(100dvh - 28px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); box-sizing: border-box; }
.invest-panel h3 { margin: 0 36px 8px 0; }
.invest-bal { margin: 0 0 6px; font-weight: 700; }
.invest-rows { display: flex; flex-direction: column; gap: 4px; margin: 6px 0; }
.invest-row { display: grid; grid-template-columns: 1fr auto 64px; gap: 8px; align-items: center; text-align: left; padding: 8px 10px; border-radius: 10px; background: #fff; border: 1px solid #eee2d4; font: inherit; cursor: pointer; }
.invest-row b { font-variant-numeric: tabular-nums; }
.invest-up { color: #d63031; } .invest-down { color: #0a63c9; } .invest-flat { color: #7a6a5a; }
.invest-row .invest-chg { text-align: right; font-weight: 800; font-variant-numeric: tabular-nums; }
.invest-mood { margin: 4px 0 0; font-size: 14px; font-weight: 700; }
.invest-mood-src { margin: 0 0 6px; }
.invest-news { margin: 4px 0; font-size: 13px; font-weight: 700; }
.invest-chart { display: block; width: 100%; height: 90px; margin: 6px 0; background: #fff; border-radius: 10px; }
.invest-panel input { display: block; width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #e3d6c6; border-radius: 12px; font: inherit; font-size: 16px; background: #fff; }
.invest-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
.invest-chips .chip { background: #fff; padding: 6px 12px; }
.invest-err { min-height: 1.2em; margin: 8px 0 4px; color: #c0392b; font-size: 14px; }
.invest-wide { width: 100%; margin-top: 8px; }
.invest-back { width: 100%; margin-top: 8px; background: transparent; }
.invest-sector { background: #f7efe4; font-weight: 700; }
.invest-sector b { color: #7a6a5a; }
.invest-sector-rows { margin: 0 0 2px 14px; }
.invest-sector-rows[hidden] { display: none; }
.invest-cos { margin: 6px 0; padding: 6px 10px; background: #fff; border-radius: 10px; }
.invest-co { margin: 2px 0; font-size: 13px; }
.invest-panel.invest-wide-news { width: min(880px, calc(100vw - 24px)); }
#hud .invest-panel.invest-wide-news > .sheet-x:first-child { position: absolute; float: none; margin: 0; top: 10px; right: 10px; }
.invest-day-bar { display: flex; align-items: center; gap: 6px; margin: 6px 0; }
.invest-turn { flex: none; width: 36px; height: 36px; border-radius: 50%; background: #fff; font-size: 14px; }
.invest-turn:disabled { opacity: 0.35; }
.invest-days { flex: 1; display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; }
.invest-days::-webkit-scrollbar { display: none; }
.invest-days .chip { flex: none; background: #fff; padding: 6px 12px; white-space: nowrap; }
.invest-days .chip.on { background: #4a3f35; color: #fff; }
.invest-day-page .invest-news-row { margin: 0 0 6px; }
.invest-day-page { max-height: min(56vh, 520px); overflow-y: auto; touch-action: pan-y; padding: 4px 2px; }
@media (min-width: 760px) and (min-height: 520px) { .invest-day-page { columns: 2; column-gap: 24px; } .invest-day-page .invest-news-row { break-inside: avoid; } }
.invest-news-row { margin: 3px 0; font-size: 13px; line-height: 1.35; }
.invest-news-at { color: #7a6a5a; font-variant-numeric: tabular-nums; }
.invest-order { display: flex; justify-content: space-between; gap: 8px; align-items: center; margin: 4px 0; font-size: 13px; }
.invest-order button { padding: 4px 10px; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
// A price as shown: ₩72,100 for a theme, 2,512.37 for the index.
export const cost = (id, p) => (id === INDEX || id === INVERSE ? priceText(id, p) : won(Math.round(Number(p) || 0)));
const newsBtn = (f) => { const b = el('button', 'invest-wide invest-news-btn', L(INVEST_TEXT.newsTab)); b.onclick = f; return b; };
const tone = (c) => (c > 0.0005 ? 'invest-up' : c < -0.0005 ? 'invest-down' : 'invest-flat');

// A small line chart of the last prices (newest on the right), as SVG.
export function chartSvg(hist) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'invest-chart');
  svg.setAttribute('viewBox', '0 0 300 90');
  svg.setAttribute('preserveAspectRatio', 'none');
  const ps = hist.map((h) => Number(h.price) || 0);
  if (ps.length < 2) return svg;
  const lo = Math.min(...ps), hi = Math.max(...ps), span = hi - lo || 1;
  const pts = ps.map((p, i) => `${(i / (ps.length - 1) * 296 + 2).toFixed(1)},${(86 - (p - lo) / span * 80).toFixed(1)}`).join(' ');
  const line = document.createElementNS(ns, 'polyline');
  line.setAttribute('points', pts);
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', ps[ps.length - 1] >= ps[0] ? '#d63031' : '#0a63c9');
  line.setAttribute('stroke-width', '2.5');
  line.setAttribute('vector-effect', 'non-scaling-stroke');
  svg.append(line);
  return svg;
}

export class InvestUI {
  constructor() {
    if (!document.getElementById('invest-css')) {
      const st = document.createElement('style');
      st.id = 'invest-css';
      st.textContent = CSS;
      document.head.append(st);
    }
    this.panel = el('div', 'sheet invest-panel');
    this.panel.id = 'invest-panel';
    this.panel.hidden = true;
    (document.getElementById('hud') || document.body).append(this.panel);
  }
  get open() { return !this.panel.hidden; }
  close() { this.panel.hidden = true; this._newsOff?.(); }

  _frame(place, ...body) {
    if (!body.some((b) => b?.classList?.contains('invest-day-bar'))) this._newsOff?.();
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', L(INVEST_TEXT.close));
    x.onclick = () => this.close();
    this.panel.replaceChildren(x, el('h3', null, '📈 ' + place), ...body);
    this.panel.hidden = false;
    this.panel.scrollTop = 0; // (each page opens at its top)
  }

  asking(place) { this._frame(place, el('p', 'order-hint', L(INVEST_TEXT.asking))); }
  failed(place) { this._frame(place, el('p', 'invest-err', whyText('offline'))); }

  // Everything to buy. The two indexes on top, then the sectors, each a
  // heading that opens to its two companies (shut until tapped; the ones
  // opened stay open). mk: cloud investMarket(); onTheme(id), onMine().
  board(place, { mk, coins, onTheme, onMine, onNews, fee = 0 }) {
    const rows = el('div', 'invest-rows');
    const news = [];
    const live = [];
    this._openSectors ||= new Set();
    const row = (t, inSector) => {
      const b = el('button', 'invest-row invest-theme-' + t.id + (inSector ? ' invest-in' : ''));
      const price = el('b'), chg = el('span');
      b.append(el('span', null, (inSector ? '' : (THEME_ICON[t.id] || '📈') + ' ') + themeName(t.id)), price, chg);
      live.push({ t, price, chg, cls: 'invest-chg ' });
      b.onclick = () => onTheme(t.id);
      const n = newsText(t.id, Number(t.change), t.news, mk.day);
      if (n) news.push(el('p', 'invest-news ' + tone(t.change), '📰 ' + n));
      return b;
    };
    const bySector = new Map();
    for (const t of mk.themes || []) {
      const sec = t.sector || sectorOf(t.id);
      if (!sec) { rows.append(row(t, false)); continue; }
      if (!bySector.has(sec)) bySector.set(sec, []);
      bySector.get(sec).push(t);
    }
    for (const [sec, ts] of bySector) {
      // The heading: the sector, and how its companies are doing on average.
      const avg = ts.reduce((s, t) => s + (Number(t.change) || 0), 0) / ts.length;
      const head = el('button', 'invest-row invest-sector invest-sector-' + sec);
      const arrow = el('b', null, '');
      head.append(el('span', null, (THEME_ICON[sec] || '📈') + ' ' + themeName(sec)), arrow, el('span', 'invest-chg ' + tone(avg), pctText(avg)));
      const box = el('div', 'invest-rows invest-sector-rows');
      box.append(...ts.map((t) => row(t, true)));
      const show = () => { const on = this._openSectors.has(sec); box.hidden = !on; arrow.textContent = on ? '▴' : '▾'; head.setAttribute('aria-expanded', String(on)); };
      head.onclick = () => { if (!this._openSectors.delete(sec)) this._openSectors.add(sec); show(); };
      show();
      rows.append(head, box);
    }
    const mine = el('button', 'primary invest-wide invest-mine', L(INVEST_TEXT.mine));
    mine.onclick = onMine;
    const mood = moodText(mk);
    const rumors = rumorLines(mk);
    const results = rumorResults(mk);
    this._frame(place,
      el('p', 'invest-bal', fmt(L(INVEST_TEXT.balance), { n: won(coins) })),
      el('p', 'fine invest-when', boardWhen(mk)),
      ...(mood ? [el('p', 'invest-mood', mood), el('p', 'fine invest-mood-src', fmt(L(INVEST_TEXT.moodSource), { day: dayText(mk.mood_day) }))] : []),
      ...(rumors.length ? [...rumors.map((r) => el('p', 'invest-news invest-rumor ' + (r.dir > 0 ? 'invest-up' : r.dir < 0 ? 'invest-down' : ''), r.icon + ' ' + r.text + (r.past ? ' · ' + fmt(L(INVEST_TEXT.past), { a: r.past }) : '') + (r.moved ? ' · ' + fmt(L(INVEST_TEXT.sinceNews), { p: r.moved }) : ''))), el('p', 'fine invest-mood-src', L(INVEST_TEXT.rumorHow))] : []),
      ...results.map((r) => el('p', 'invest-news invest-result ' + (r.dir > 0 ? 'invest-up' : 'invest-down'), (r.truth ? '📰 ' : '❗ ') + r.text)),
      ...news.slice(0, 3), rows,
      ...(mk.open ? [mine] : [el('p', 'order-hint', L(mk.look ? INVEST_TEXT.look : INVEST_TEXT.soon))]),
      ...(onNews ? [newsBtn(onNews)] : []),
      ...(mk.open && fee > 0 ? [el('p', 'fine invest-fee', fmt(L(INVEST_TEXT.feeHow), { p: feePct(fee) }))] : []),
      el('p', 'fine', L(INVEST_TEXT.how)));
    this._live(live);
  }

  // Prices on show stir between price times (core/invest.js liveQuote):
  // these rows are repainted every few seconds while the window is open.
  _live(rows) {
    clearInterval(this._liveTimer);
    const paint = () => {
      for (const r of rows) {
        const q = liveQuote(r.t);
        r.price.textContent = cost(r.t.id, q.price);
        r.chg.className = r.cls + tone(q.change);
        r.chg.textContent = pctText(q.change);
      }
    };
    paint();
    if (!rows.length) return;
    this._liveTimer = setInterval(() => { if (this.panel.hidden || !rows[0].price.isConnected) clearInterval(this._liveTimer); else paint(); }, 2500);
  }

  // One theme: chart, my holding, buy and sell, its waiting orders.
  // onBuy(amountText) and onSell(units) resolve to an error text or ''.
  theme(place, { mk, id, hist, mine, coins, onBuy, onSell, onCancel, onBack, fee = 0 }) {
    const t = (mk.themes || []).find((x) => x.id === id) || { price: 0, change: 0 };
    const h = (mine?.holdings || []).find((x) => x.theme === id);
    const err = el('p', 'invest-err');
    const price = el('b'), chg = el('span');
    const body = [el('p', 'invest-bal'), chartSvg(hist || [])];
    body[0].append(price, '  ', chg);
    this._live([{ t: { id, price: t.price, change: t.change }, price, chg, cls: '' }]);
    const n = newsText(id, Number(t.change), t.news, mk.day);
    if (n) body.push(el('p', 'invest-news ' + tone(t.change), '📰 ' + n));
    // What it is: a company's line and its sector, or what an index does.
    const cos = el('div', 'invest-cos');
    const co = company(id);
    if (co) {
      cos.append(el('p', 'invest-co', L(co.about)), el('p', 'fine', fmt(L(INVEST_TEXT.sector), { t: (THEME_ICON[id] || '') + ' ' + themeName(sectorOf(id)) })));
    } else if (id === INDEX || id === INVERSE) {
      cos.append(el('p', 'fine', L(id === INDEX ? INVEST_TEXT.indexAbout : INVEST_TEXT.inverseAbout)));
    } else { // (a sector, from before companies were listed: its two companies)
      for (const c of COMPANIES[id] || []) { const row = el('p', 'invest-co'); row.append(el('b', null, L(c.name)), el('span', null, ' ' + L(c.about))); cos.append(row); }
    }
    body.push(cos);
    if (h) {
      const w = holdingWorth(h, t.price);
      body.push(el('p', 'invest-bal ' + tone(w.pct), fmt(L(INVEST_TEXT.hold), { u: unitsText(h.units), v: won(w.value), pct: pctText(w.pct) })));
    }
    if (mk.open) {
      if (!marketOpen()) body.push(el('p', 'order-hint invest-reserve', L(INVEST_TEXT.reserve))); // (099: it waits for the open)
      const amt = el('input', 'invest-amount');
      Object.assign(amt, { type: 'text', inputMode: 'numeric', maxLength: 13, placeholder: L(INVEST_TEXT.amount) });
      const buy = el('button', 'primary invest-wide invest-buy');
      const feeLine = el('p', 'fine invest-fee');
      const paint = () => {
        const n = Number(amt.value.replace(/[^\d]/g, '')) || 0;
        buy.textContent = fmt(L(INVEST_TEXT.buy), { n: won(n) });
        // (the server's sum: the fee rounds up, out of the money put in)
        const f = feeOf(n, fee);
        feeLine.textContent = fee > 0 ? fmt(L(INVEST_TEXT.feeHow), { p: feePct(fee) }) + (n > 0 ? ' ' + fmt(L(INVEST_TEXT.feeBuy), { f: won(f), v: won(Math.max(0, n - f)) }) : '') : '';
      };
      amt.oninput = paint;
      paint();
      const quick = el('div', 'invest-chips');
      for (const q of [10000, 100000, 1000000, 10000000]) {
        const b = el('button', 'chip', '+' + won(q));
        b.onclick = () => { amt.value = String((Number(amt.value.replace(/[^\d]/g, '')) || 0) + q); paint(); };
        quick.append(b);
      }
      const all = el('button', 'chip', '= ' + won(coins));
      all.onclick = () => { amt.value = String(coins); paint(); };
      quick.append(all);
      const busy = async (btn, f) => { btn.disabled = true; err.textContent = ''; const why = await f(); btn.disabled = false; if (why) err.textContent = why; };
      buy.onclick = () => busy(buy, () => onBuy(amt.value));
      body.push(amt, quick, buy);
      if (fee > 0) body.push(feeLine);
      if (h && h.units > 0) {
        const sells = el('div', 'invest-chips');
        for (const p of [25, 50, 100]) {
          const b = el('button', 'chip invest-sell-' + p, fmt(L(INVEST_TEXT.sell), { p }));
          b.onclick = () => busy(b, () => onSell(sellUnits(h.units, p / 100)));
          sells.append(b);
        }
        body.push(sells);
        if (fee > 0) body.push(el('p', 'fine invest-fee', fmt(L(INVEST_TEXT.feeSell), { p: feePct(fee) })));
      }
      body.push(err);
    } else body.push(el('p', 'order-hint', L(INVEST_TEXT.soon)));
    for (const o of (mine?.orders || []).filter((x) => x.theme === id && x.status === 'pending')) body.push(this._order(o, onCancel));
    const back = el('button', 'invest-back', L(INVEST_TEXT.back));
    back.onclick = onBack;
    body.push(back, el('p', 'fine', L(INVEST_TEXT.how)));
    this._frame(place + ' · ' + (THEME_ICON[id] || '') + ' ' + themeName(id), ...body);
  }

  // All my holdings and recent orders.
  mine(place, { mk, mine, onTheme, onCancel, onBack }) {
    const price = Object.fromEntries((mk.themes || []).map((t) => [t.id, t.price]));
    const hs = mine?.holdings || [];
    let value = 0, cost = 0;
    const rows = el('div', 'invest-rows');
    for (const h of hs) {
      const w = holdingWorth(h, price[h.theme]);
      value += w.value; cost += Number(h.cost) || 0;
      const b = el('button', 'invest-row');
      b.append(el('span', null, (THEME_ICON[h.theme] || '') + ' ' + themeName(h.theme)), el('b', null, won(w.value)), el('span', 'invest-chg ' + tone(w.pct), pctText(w.pct)));
      b.onclick = () => onTheme(h.theme);
      rows.append(b);
    }
    const back = el('button', 'invest-back', L(INVEST_TEXT.back));
    back.onclick = onBack;
    const pct = cost > 0 ? (value - cost) / cost : 0;
    this._frame(place + ' · ' + L(INVEST_TEXT.mine),
      ...(hs.length ? [el('p', 'invest-bal ' + tone(pct), fmt(L(INVEST_TEXT.total), { v: won(value), pct: pctText(pct) })), rows] : [el('p', 'order-hint', L(INVEST_TEXT.none))]),
      ...(mine?.moved ? [el('p', 'fine invest-moved', L(INVEST_TEXT.moved))] : []),
      ...(mine?.orders || []).slice(0, 12).map((o) => this._order(o, onCancel)),
      back);
  }

  // The last days' news, one day to a page (Yozi 2026-12-08: on a computer
  // the long single column was all pushed down): the days as tabs on top,
  // ◀ ▶ (or a swipe, or the arrow keys) to turn; a wide screen gets a wide
  // panel and the day in two columns. Today first. items: newsFeed().
  news(place, { items, today, onBack }) {
    const days = new Map();
    for (const x of items || []) { const d = String(x.at || '').slice(0, 10); if (!days.has(d)) days.set(d, []); days.get(d).push(x); }
    const keys = [...days.keys()].sort().reverse();
    const label = (d) => (d === today ? L(INVEST_TEXT.today) + ' ' + dayText(d) : dayText(d));
    const back = el('button', 'invest-back', L(INVEST_TEXT.back));
    back.onclick = () => { this._newsOff?.(); onBack(); };
    if (!keys.length) {
      this._frame(place + ' · ' + L(INVEST_TEXT.newsTab), el('p', 'fine', L(INVEST_TEXT.newsDays)), el('p', 'order-hint', L(INVEST_TEXT.noNews)), back);
      return;
    }
    const tabs = el('div', 'invest-days');
    const prev = el('button', 'invest-turn', '◀'), next = el('button', 'invest-turn', '▶');
    const page = el('div', 'invest-day-page');
    let at = 0;
    const show = (i) => {
      at = Math.max(0, Math.min(keys.length - 1, i));
      tabs.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === at));
      tabs.children[at]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      prev.disabled = at === 0; next.disabled = at === keys.length - 1; // ◀ newer, ▶ older
      page.replaceChildren(...days.get(keys[at]).map((x) => {
        const row = el('p', 'invest-news-row ' + tone(x.dir));
        row.append(el('span', 'invest-news-at', (String(x.at || '').slice(11, 16) || '') + ' '), document.createTextNode(`${x.icon} ${x.text}`));
        return row;
      }));
      page.scrollTop = 0;
    };
    keys.forEach((d, i) => { const b = el('button', 'chip', label(d) + ' · ' + days.get(d).length); b.onclick = () => show(i); tabs.append(b); });
    prev.onclick = () => show(at - 1); next.onclick = () => show(at + 1);
    // A sideways swipe turns the page (an up-down one still scrolls it).
    let sx = null, sy = 0;
    page.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; });
    page.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(at + (dx < 0 ? 1 : -1));
    });
    const key = (e) => {
      if (!this.open || !this.panel.classList.contains('invest-wide-news')) return;
      if (e.key === 'ArrowLeft') { show(at - 1); e.preventDefault(); } else if (e.key === 'ArrowRight') { show(at + 1); e.preventDefault(); }
    };
    this._newsOff?.();
    window.addEventListener('keydown', key, true);
    this._newsOff = () => { window.removeEventListener('keydown', key, true); this.panel.classList.remove('invest-wide-news'); this._newsOff = null; };
    const bar = el('div', 'invest-day-bar');
    bar.append(prev, tabs, next);
    this._frame(place + ' · ' + L(INVEST_TEXT.newsTab), el('p', 'fine', L(INVEST_TEXT.newsDays)), bar, page, back);
    this.panel.classList.add('invest-wide-news');
    show(0);
  }

  _order(o, onCancel) {
    const row = el('div', 'invest-order');
    const name = (THEME_ICON[o.theme] || '') + ' ' + themeName(o.theme) + ': ';
    const day = dayText(o.fill || o.day);
    let text;
    if (o.status === 'pending') text = o.side === 'buy' ? fmt(L(INVEST_TEXT.pendingBuy), { n: won(o.won), day }) : fmt(L(INVEST_TEXT.pendingSell), { u: unitsText(o.units), day });
    else if (o.status === 'filled') text = o.side === 'buy' ? fmt(L(INVEST_TEXT.filledBuy), { u: unitsText(o.units), p: cost(o.theme, o.price) }) : fmt(L(INVEST_TEXT.filledSell), { n: won((Number(o.won) || 0) - (Number(o.fee) || 0)) });
    else text = L(INVEST_TEXT.cancelled);
    if (o.status !== 'cancelled' && Number(o.fee) > 0) text += fmt(L(INVEST_TEXT.feeTaken), { f: won(o.fee) });
    row.append(el('span', null, name + text));
    if (o.status === 'pending' && onCancel) {
      const c = el('button', 'chip', L(INVEST_TEXT.cancel));
      c.onclick = async () => { c.disabled = true; const why = await onCancel(o); c.disabled = false; if (why) { c.textContent = why; } };
      row.append(c);
    }
    return row;
  }
}
export { THEMES, STOCKS, won, unitsText };
