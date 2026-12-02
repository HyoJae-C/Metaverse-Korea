// Seoul Bank's teller window (rules in core/bank.js, the money moves in
// supabase/028_bank.sql, 077_bank_rules.sql; savings in 078_savings.sql, the weekly account and term deposits in 082_bank_deposits.sql). Players who can't send yet see "coming soon";
// operators get the transfer form.
import { localName, getLanguage } from '../core/i18n.js';
import { won } from '../core/money.js';
import { MEMOS, QUICK } from '../core/bank.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

export const L = (o) => localName(o, getLanguage());
export const fmt = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

export const BANK_TEXT = {
  soon: { en: '🚧 Coming soon', ko: '🚧 준비중입니다', ja: '🚧 準備中です', zh: '🚧 准备中', es: '🚧 Próximamente', ar: '🚧 قريبًا', vi: '🚧 Sắp ra mắt', fr: '🚧 Bientôt disponible', pt: "🚧 Em breve", th: '🚧 เร็วๆ นี้', id: '🚧 Segera hadir' },
  soonBody: { en: 'Sending money to other players is being prepared. Please come back soon!', ko: '다른 플레이어에게 돈을 보내는 송금 서비스를 준비하고 있어요. 조금만 기다려 주세요!', ja: '他のプレイヤーにお金を送る送金サービスを準備中です。もう少しお待ちください！', zh: '给其他玩家转账的服务正在准备中，请稍候再来！', es: 'Estamos preparando el envío de dinero a otros jugadores. ¡Vuelve pronto!', ar: 'نجهّز خدمة إرسال المال إلى اللاعبين الآخرين. عُد قريبًا!', vi: 'Dịch vụ gửi tiền cho người chơi khác đang được chuẩn bị. Hãy quay lại sau nhé!', fr: 'L\'envoi d\'argent aux autres joueurs est en préparation. Reviens bientôt !', pt: "O envio de dinheiro para outros jogadores está sendo preparado. Volte em breve!", th: 'บริการโอนเงินให้ผู้เล่นคนอื่นกำลังเตรียมอยู่ แล้วกลับมาใหม่นะ!', id: 'Layanan kirim uang ke pemain lain sedang disiapkan. Datang lagi nanti ya!' },
  asking: { en: 'One moment…', ko: '잠시만요…', ja: '少々お待ちください…', zh: '请稍等…', es: 'Un momento…', ar: 'لحظة…', vi: 'Chờ một chút…', fr: 'Un instant…', pt: "Um momento…", th: 'รอสักครู่…', id: 'Sebentar…' },
  send: { en: 'Send money', ko: '송금하기', ja: '送金する', zh: '转账', es: 'Enviar dinero', ar: 'أرسل مالًا', vi: 'Gửi tiền', fr: 'Envoyer de l\'argent', pt: "Enviar dinheiro", th: 'โอนเงิน', id: 'Kirim uang' },
  opOnly: { en: 'Testing: only operators can send for now.', ko: '테스트 중: 지금은 운영자만 보낼 수 있어요.', ja: 'テスト中：今は運営者だけが送れます。', zh: '测试中：目前只有运营者可以转账。', es: 'En pruebas: por ahora solo los operadores pueden enviar.', ar: 'تجربة: الإرسال للمشرفين فقط حاليًا.', vi: 'Đang thử nghiệm: hiện chỉ quản trị viên gửi được.', fr: 'En test : pour l\'instant seuls les opérateurs peuvent envoyer.', pt: "Em teste: por enquanto só operadores podem enviar.", th: 'กำลังทดสอบ: ตอนนี้เฉพาะผู้ดูแลเท่านั้นที่โอนได้', id: 'Uji coba: saat ini hanya operator yang bisa mengirim.' },
  notYet: { en: '⏳ Not yet', ko: '⏳ 아직 송금할 수 없어요', ja: '⏳ まだ送金できません', zh: '⏳ 暂时还不能转账', es: '⏳ Todavía no', ar: '⏳ ليس بعد', vi: '⏳ Chưa gửi được', fr: '⏳ Pas encore', pt: "⏳ Ainda não", th: '⏳ ยังโอนไม่ได้', id: '⏳ Belum bisa' },
  rules: { en: 'Left to send today: {left} · keep at least {keep} after sending', ko: '오늘 더 보낼 수 있는 돈: {left} · 보낸 뒤 {keep}은 남겨야 해요', ja: '今日あと送れる額：{left}・送金後も{keep}は残す', zh: '今天还能转：{left} · 转账后至少留{keep}', es: 'Puedes enviar hoy: {left} · conserva al menos {keep}', ar: 'المتبقي للإرسال اليوم: {left} · أبقِ {keep} على الأقل', vi: 'Hôm nay còn gửi được: {left} · phải còn ít nhất {keep}', fr: 'Encore envoyable aujourd\'hui : {left} · garde au moins {keep}', pt: "Ainda pode enviar hoje: {left} · fique com pelo menos {keep}", th: 'วันนี้โอนได้อีก: {left} · หลังโอนต้องเหลือ {keep}', id: 'Sisa kirim hari ini: {left} · sisakan minimal {keep}' },
  friendsOnly: { en: 'Only friends can be sent money.', ko: '친구에게만 보낼 수 있어요.', ja: '友だちにだけ送れます。', zh: '只能转给好友。', es: 'Solo se puede enviar a amigos.', ar: 'الإرسال للأصدقاء فقط.', vi: 'Chỉ gửi được cho bạn bè.', fr: 'Envoi possible seulement à des amis.', pt: "Só é possível enviar para amigos.", th: 'โอนได้เฉพาะเพื่อน', id: 'Hanya bisa dikirim ke teman.' },
  // Savings (078_savings.sql).
  save: { en: '🐷 Savings account', ko: '🐷 입출금 통장', ja: '🐷 普通預金', zh: '🐷 活期储蓄', es: '🐷 Cuenta de ahorro', ar: '🐷 حساب التوفير', vi: '🐷 Tài khoản tiết kiệm', fr: '🐷 Compte épargne', pt: "🐷 Conta poupança", th: '🐷 บัญชีออมทรัพย์', id: '🐷 Rekening tabungan' },
  saved: { en: 'In savings: {n}', ko: '저축한 돈: {n}', ja: '貯金：{n}', zh: '储蓄：{n}', es: 'En ahorros: {n}', ar: 'في المدخرات: {n}', vi: 'Tiền tiết kiệm: {n}', fr: 'Épargne : {n}', pt: "Na poupança: {n}", th: 'เงินออม: {n}', id: 'Tabungan: {n}' },
  rate: { en: 'Every Monday: {rate}% a year on the least you had in it the week before. Next Monday: +{n}', ko: '매주 월요일, 지난주 가장 적었던 금액에 연 {rate}% 이자. 다음 월요일: +{n}', ja: '毎週月曜日、先週いちばん少なかった額に年{rate}%の利息。次の月曜日：+{n}', zh: '每周一按上周最低余额付年{rate}%利息。下周一：+{n}', es: 'Cada lunes: {rate}% anual sobre lo mínimo que tuviste la semana anterior. Próximo lunes: +{n}', ar: 'كل يوم اثنين: {rate}% سنويًا على أقل مبلغ كان فيه الأسبوع الماضي. الاثنين القادم: +{n}', vi: 'Mỗi thứ Hai: lãi {rate}%/năm trên số dư thấp nhất của tuần trước. Thứ Hai tới: +{n}', fr: 'Chaque lundi : {rate} % par an sur le plus bas solde de la semaine passée. Lundi prochain : +{n}', pt: "Toda segunda: {rate}% ao ano sobre o menor saldo da semana anterior. Próxima segunda: +{n}", th: 'ทุกวันจันทร์: ดอกเบี้ย {rate}% ต่อปีจากยอดต่ำสุดของสัปดาห์ก่อน จันทร์หน้า: +{n}', id: 'Setiap Senin: bunga {rate}% setahun dari saldo terendah minggu lalu. Senin depan: +{n}' },
  earned: { en: 'Interest so far: {n}', ko: '지금까지 받은 이자: {n}', ja: 'これまでの利息：{n}', zh: '累计利息：{n}', es: 'Intereses hasta ahora: {n}', ar: 'الفائدة حتى الآن: {n}', vi: 'Tiền lãi đến nay: {n}', fr: 'Intérêts jusqu\'ici : {n}', pt: "Juros até agora: {n}", th: 'ดอกเบี้ยที่ได้แล้ว: {n}', id: 'Bunga sejauh ini: {n}' },
  // Term deposits (082_bank_deposits.sql).
  deposit: { en: '📅 Term deposits', ko: '📅 정기예금', ja: '📅 定期預金', zh: '📅 定期存款', es: '📅 Depósitos a plazo', ar: '📅 ودائع لأجل', vi: '📅 Tiền gửi có kỳ hạn', fr: '📅 Dépôts à terme', pt: "📅 Depósitos a prazo", th: '📅 เงินฝากประจำ', id: '📅 Deposito berjangka' },
  locked: { en: 'In term deposits: {n}', ko: '정기예금: {n}', ja: '定期預金：{n}', zh: '定期存款：{n}', es: 'En depósitos a plazo: {n}', ar: 'في الودائع لأجل: {n}', vi: 'Tiền gửi có kỳ hạn: {n}', fr: 'En dépôts à terme : {n}', pt: "Em depósitos a prazo: {n}", th: 'เงินฝากประจำ: {n}', id: 'Di deposito berjangka: {n}' },
  depIntro: { en: 'Lock money from your savings account. When the term ends it comes back there with interest. Taken out early, only the money comes back.', ko: '입출금 통장의 돈을 묶어 둬요. 기간이 끝나면 이자와 함께 통장으로 돌아와요. 중간에 빼면 원금만 돌아와요.', ja: '普通預金のお金を預けます。期間が終わると利息と一緒に普通預金に戻ります。途中で出すと元金だけ戻ります。', zh: '把活期储蓄里的钱存定期。到期后连本带息回到活期；提前取出只退本金。', es: 'Bloquea dinero de tu cuenta de ahorro. Al terminar el plazo vuelve allí con intereses. Si lo sacas antes, solo vuelve el dinero.', ar: 'اربط مالًا من حساب التوفير. عند انتهاء المدة يعود إليه مع الفائدة. إن سحبته مبكرًا يعود المال فقط.', vi: 'Khóa tiền từ tài khoản tiết kiệm. Hết kỳ hạn, tiền về lại kèm lãi. Rút sớm thì chỉ nhận lại tiền gốc.', fr: 'Bloque de l\'argent de ton compte épargne. À la fin du terme, il y revient avec les intérêts. Retiré plus tôt, seul l\'argent revient.', pt: "Prenda dinheiro da sua conta poupança. No fim do prazo ele volta com juros. Se sacar antes, volta só o dinheiro.", th: 'ล็อกเงินจากบัญชีออมทรัพย์ ครบกำหนดจะกลับมาพร้อมดอกเบี้ย ถอนก่อนได้คืนแค่เงินต้น', id: 'Kunci uang dari rekening tabungan. Saat jangka waktu selesai, uang kembali ke sana dengan bunga. Diambil lebih awal, hanya uangnya yang kembali.' },
  weeks: { en: '{w} weeks', ko: '{w}주', ja: '{w}週間', zh: '{w}周', es: '{w} semanas', ar: '{w} أسابيع', vi: '{w} tuần', fr: '{w} semaines', pt: "{w} semanas", th: '{w} สัปดาห์', id: '{w} minggu' },
  year: { en: '1 year', ko: '1년', ja: '1年', zh: '1年', es: '1 año', ar: 'سنة', vi: '1 năm', fr: '1 an', pt: "1 ano", th: '1 ปี', id: '1 tahun' },
  term: { en: '{term} · {rate}% a year', ko: '{term} · 연 {rate}%', ja: '{term}・年{rate}%', zh: '{term} · 年{rate}%', es: '{term} · {rate}% anual', ar: '{term} · {rate}% سنويًا', vi: '{term} · {rate}%/năm', fr: '{term} · {rate} % par an', pt: "{term} · {rate}% ao ano", th: '{term} · {rate}% ต่อปี', id: '{term} · {rate}% setahun' },
  depGo: { en: 'Lock {n} for {term} (+{i})', ko: '{n}을 {term} 맡기기 (+{i})', ja: '{n}を{term}預ける（+{i}）', zh: '存{n}，{term}（+{i}）', es: 'Bloquear {n} por {term} (+{i})', ar: 'اربط {n} لمدة {term} (+{i})', vi: 'Gửi {n} trong {term} (+{i})', fr: 'Bloquer {n} pour {term} (+{i})', pt: "Prender {n} por {term} (+{i})", th: 'ฝาก {n} {term} (+{i})', id: 'Kunci {n} selama {term} (+{i})' },
  depItem: { en: '{n} · {term} · ends {date} · +{i}', ko: '{n} · {term} · {date} 만기 · +{i}', ja: '{n}・{term}・{date}満期・+{i}', zh: '{n} · {term} · {date}到期 · +{i}', es: '{n} · {term} · vence {date} · +{i}', ar: '{n} · {term} · ينتهي {date} · +{i}', vi: '{n} · {term} · đáo hạn {date} · +{i}', fr: '{n} · {term} · fin le {date} · +{i}', pt: "{n} · {term} · vence {date} · +{i}", th: '{n} · {term} · ครบ {date} · +{i}', id: '{n} · {term} · jatuh tempo {date} · +{i}' },
  depBreak: { en: 'Take out early', ko: '중도 해지', ja: '途中解約', zh: '提前取出', es: 'Sacar antes', ar: 'سحب مبكر', vi: 'Rút trước hạn', fr: 'Retirer plus tôt', pt: "Sacar antes", th: 'ถอนก่อนกำหนด', id: 'Ambil lebih awal' },
  depBreakSure: { en: 'Tap again: {n} back, no interest', ko: '한 번 더 누르면 원금 {n}만 돌려받아요', ja: 'もう一度押すと元金{n}だけ戻ります', zh: '再点一次：只退本金{n}', es: 'Toca otra vez: vuelven {n}, sin intereses', ar: 'اضغط مرة أخرى: يعود {n} بلا فائدة', vi: 'Bấm lần nữa: nhận lại {n}, không lãi', fr: 'Touche encore : {n} rendu, sans intérêts', pt: "Toque de novo: volta {n}, sem juros", th: 'แตะอีกครั้ง: ได้คืน {n} ไม่มีดอกเบี้ย', id: 'Ketuk lagi: {n} kembali, tanpa bunga' },
  depOk: { en: '📅 {n} locked for {term}. It comes back with +{i}.', ko: '📅 {n}을 {term} 맡겼어요. 만기에 +{i}과 함께 돌아와요.', ja: '📅 {n}を{term}預けました。満期に+{i}と一緒に戻ります。', zh: '📅 已存{n}，{term}。到期连同+{i}返还。', es: '📅 {n} bloqueados por {term}. Volverán con +{i}.', ar: '📅 تم ربط {n} لمدة {term}. سيعود مع +{i}.', vi: '📅 Đã gửi {n} trong {term}. Đáo hạn nhận thêm +{i}.', fr: '📅 {n} bloqués pour {term}. Ils reviendront avec +{i}.', pt: "📅 {n} preso por {term}. Volta com +{i}.", th: '📅 ฝาก {n} {term} แล้ว ครบกำหนดได้ +{i}', id: '📅 {n} dikunci selama {term}. Kembali dengan +{i}.' },
  depBack: { en: '📅 {n} is back in your savings account.', ko: '📅 {n}이 입출금 통장으로 돌아왔어요.', ja: '📅 {n}が普通預金に戻りました。', zh: '📅 {n}已回到活期储蓄。', es: '📅 {n} volvió a tu cuenta de ahorro.', ar: '📅 عاد {n} إلى حساب التوفير.', vi: '📅 {n} đã về tài khoản tiết kiệm.', fr: '📅 {n} est revenu sur ton compte épargne.', pt: "📅 {n} voltou para a sua conta poupança.", th: '📅 {n} กลับเข้าบัญชีออมทรัพย์แล้ว', id: '📅 {n} kembali ke rekening tabungan.' },
  putIn: { en: 'Put in', ko: '넣기', ja: '入れる', zh: '存入', es: 'Ingresar', ar: 'إيداع', vi: 'Gửi vào', fr: 'Déposer', pt: "Depositar", th: 'ฝาก', id: 'Setor' },
  takeOut: { en: 'Take out', ko: '꺼내기', ja: '出す', zh: '取出', es: 'Retirar', ar: 'سحب', vi: 'Rút ra', fr: 'Retirer', pt: "Sacar", th: 'ถอน', id: 'Tarik' },
  all: { en: 'All', ko: '전부', ja: '全部', zh: '全部', es: 'Todo', ar: 'الكل', vi: 'Tất cả', fr: 'Tout', pt: "Tudo", th: 'ทั้งหมด', id: 'Semua' },
  back: { en: 'Back', ko: '뒤로', ja: '戻る', zh: '返回', es: 'Volver', ar: 'رجوع', vi: 'Quay lại', fr: 'Retour', pt: "Voltar", th: 'กลับ', id: 'Kembali' },
  savedOk: { en: '🐷 In savings now: {n}', ko: '🐷 이제 저축한 돈: {n}', ja: '🐷 現在の貯金：{n}', zh: '🐷 现在储蓄：{n}', es: '🐷 Ahora en ahorros: {n}', ar: '🐷 في المدخرات الآن: {n}', vi: '🐷 Tiết kiệm hiện tại: {n}', fr: '🐷 Épargne maintenant : {n}', pt: "🐷 Agora na poupança: {n}", th: '🐷 เงินออมตอนนี้: {n}', id: '🐷 Tabungan sekarang: {n}' },
  interest: { en: '🐷 Your savings grew by {n}!', ko: '🐷 저축 이자 {n}이 붙었어요!', ja: '🐷 貯金に利息{n}がつきました！', zh: '🐷 储蓄增加了{n}利息！', es: '🐷 ¡Tus ahorros crecieron {n}!', ar: '🐷 زادت مدخراتك بمقدار {n}!', vi: '🐷 Tiền tiết kiệm tăng thêm {n}!', fr: '🐷 Ton épargne a rapporté {n} !', pt: "🐷 Sua poupança rendeu {n}!", th: '🐷 เงินออมได้ดอกเบี้ย {n}!', id: '🐷 Tabunganmu bertambah {n}!' },
  balance: { en: 'Your money: {n}', ko: '내 돈: {n}', ja: '所持金：{n}', zh: '我的钱：{n}', es: 'Tu dinero: {n}', ar: 'مالك: {n}', vi: 'Tiền của bạn: {n}', fr: 'Ton argent : {n}', pt: "Seu dinheiro: {n}", th: 'เงินของคุณ: {n}', id: 'Uangmu: {n}' },
  to: { en: 'To (player name)', ko: '받는 사람 (플레이어 이름)', ja: '送り先（プレイヤー名）', zh: '收款人（玩家名）', es: 'Para (nombre del jugador)', ar: 'إلى (اسم اللاعب)', vi: 'Gửi đến (tên người chơi)', fr: 'À (nom du joueur)', pt: "Para (nome do jogador)", th: 'ถึง (ชื่อผู้เล่น)', id: 'Kepada (nama pemain)' },
  amount: { en: 'Amount ({min}–{max})', ko: '금액 ({min}~{max})', ja: '金額（{min}〜{max}）', zh: '金额（{min}–{max}）', es: 'Cantidad ({min}–{max})', ar: 'المبلغ ({min}–{max})', vi: 'Số tiền ({min}–{max})', fr: 'Montant ({min}–{max})', pt: "Valor ({min}–{max})", th: 'จำนวน ({min}–{max})', id: 'Jumlah ({min}–{max})' },
  memo: { en: 'Note', ko: '메모', ja: 'メモ', zh: '备注', es: 'Nota', ar: 'ملاحظة', vi: 'Ghi chú', fr: 'Note', pt: "Recado", th: 'บันทึก', id: 'Catatan' },
  memos: {
    thanks: { en: 'Thank you', ko: '고마워요', ja: 'ありがとう', zh: '谢谢', es: 'Gracias', ar: 'شكرًا', vi: 'Cảm ơn', fr: 'Merci', pt: "Obrigado", th: 'ขอบคุณ', id: 'Terima kasih' },
    food: { en: 'For the meal', ko: '밥값', ja: 'ご飯代', zh: '饭钱', es: 'Por la comida', ar: 'ثمن الوجبة', vi: 'Tiền ăn', fr: 'Pour le repas', pt: "Pela refeição", th: 'ค่าอาหาร', id: 'Uang makan' },
    coffee: { en: 'Coffee\'s on me', ko: '커피 한잔', ja: 'コーヒーおごり', zh: '请你喝咖啡', es: 'Te invito un café', ar: 'القهوة عليّ', vi: 'Mời cà phê', fr: 'Le café, c\'est moi', pt: "O café é por minha conta", th: 'เลี้ยงกาแฟ', id: 'Traktir kopi' },
    birthday: { en: 'Happy birthday', ko: '생일 축하해요', ja: '誕生日おめでとう', zh: '生日快乐', es: 'Feliz cumpleaños', ar: 'عيد ميلاد سعيد', vi: 'Chúc mừng sinh nhật', fr: 'Joyeux anniversaire', pt: "Feliz aniversário", th: 'สุขสันต์วันเกิด', id: 'Selamat ulang tahun' },
    payback: { en: 'Paying you back', ko: '빌린 돈 갚아요', ja: '借りたお金を返すね', zh: '还你钱', es: 'Te devuelvo', ar: 'أردّ لك دينك', vi: 'Trả lại tiền', fr: 'Je te rembourse', pt: "Devolvendo o que devo", th: 'คืนเงินที่ยืม', id: 'Bayar utang' },
    trip: { en: 'Travel money', ko: '여행 경비', ja: '旅行費', zh: '旅费', es: 'Para el viaje', ar: 'مصروف السفر', vi: 'Tiền du lịch', fr: 'Pour le voyage', pt: "Dinheiro da viagem", th: 'ค่าเที่ยว', id: 'Uang jalan-jalan' },
  },
  go: { en: 'Send {n}', ko: '{n} 보내기', ja: '{n} を送る', zh: '转 {n}', es: 'Enviar {n}', ar: 'أرسل {n}', vi: 'Gửi {n}', fr: 'Envoyer {n}', pt: "Enviar {n}", th: 'โอน {n}', id: 'Kirim {n}' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭', es: 'Cerrar', ar: 'إغلاق', vi: 'Đóng', fr: 'Fermer', pt: "Fechar", th: 'ปิด', id: 'Tutup' },
  sent: { en: '🏦 Sent {n} to {name}.', ko: '🏦 {name} 님에게 {n}을 보냈어요.', ja: '🏦 {name}さんに{n}を送りました。', zh: '🏦 已向{name}转账{n}。', es: '🏦 Enviaste {n} a {name}.', ar: '🏦 أرسلت {n} إلى {name}.', vi: '🏦 Đã gửi {n} cho {name}.', fr: '🏦 {n} envoyés à {name}.', pt: "🏦 {n} enviados para {name}.", th: '🏦 โอน {n} ให้ {name} แล้ว', id: '🏦 {n} terkirim ke {name}.' },
  got: { en: '🏦 {name} sent you {n}! "{memo}"', ko: '🏦 {name} 님이 {n}을 보냈어요! "{memo}"', ja: '🏦 {name}さんから{n}が届きました！「{memo}」', zh: '🏦 {name}给你转了{n}！“{memo}”', es: '🏦 ¡{name} te envió {n}! "{memo}"', ar: '🏦 أرسل لك {name} {n}! "{memo}"', vi: '🏦 {name} đã gửi bạn {n}! "{memo}"', fr: '🏦 {name} t\'a envoyé {n} ! « {memo} »', pt: "🏦 {name} enviou {n} para você! \"{memo}\"", th: '🏦 {name} โอนให้คุณ {n}! "{memo}"', id: '🏦 {name} mengirimimu {n}! "{memo}"' },
  // Why it didn't go (core/bank.js checkSend, or the server's answer).
  why: {
    name: { en: 'Type the player\'s name.', ko: '받는 사람 이름을 적어 주세요.', ja: '相手のプレイヤー名を入力してね。', zh: '请输入玩家名。', es: 'Escribe el nombre del jugador.', ar: 'اكتب اسم اللاعب.', vi: 'Hãy nhập tên người chơi.', fr: 'Écris le nom du joueur.', pt: "Digite o nome do jogador.", th: 'พิมพ์ชื่อผู้เล่น', id: 'Ketik nama pemain.' },
    self: { en: 'You can\'t send money to yourself.', ko: '나에게는 보낼 수 없어요.', ja: '自分には送れません。', zh: '不能转给自己。', es: 'No puedes enviarte dinero a ti mismo.', ar: 'لا يمكنك إرسال المال لنفسك.', vi: 'Bạn không thể gửi tiền cho chính mình.', fr: 'Tu ne peux pas t\'envoyer de l\'argent.', pt: "Você não pode enviar dinheiro para si mesmo.", th: 'โอนให้ตัวเองไม่ได้', id: 'Kamu tidak bisa mengirim ke diri sendiri.' },
    amount: { en: 'Send between {min} and {max}.', ko: '{min}에서 {max} 사이로 보낼 수 있어요.', ja: '{min}〜{max}の間で送れます。', zh: '每次可转{min}到{max}。', es: 'Envía entre {min} y {max}.', ar: 'أرسل بين {min} و{max}.', vi: 'Gửi từ {min} đến {max}.', fr: 'Envoie entre {min} et {max}.', pt: "Envie entre {min} e {max}.", th: 'โอนได้ระหว่าง {min} ถึง {max}', id: 'Kirim antara {min} dan {max}.' },
    poor: { en: 'You don\'t have enough money.', ko: '돈이 부족해요.', ja: 'お金が足りません。', zh: '钱不够。', es: 'No tienes suficiente dinero.', ar: 'ليس لديك مال كافٍ.', vi: 'Bạn không đủ tiền.', fr: 'Tu n\'as pas assez d\'argent.', pt: "Você não tem dinheiro suficiente.", th: 'เงินไม่พอ', id: 'Uangmu tidak cukup.' },
    nobody: { en: 'There\'s no player with that name.', ko: '그 이름의 플레이어가 없어요.', ja: 'その名前のプレイヤーはいません。', zh: '没有叫这个名字的玩家。', es: 'No hay ningún jugador con ese nombre.', ar: 'لا يوجد لاعب بهذا الاسم.', vi: 'Không có người chơi nào tên như vậy.', fr: 'Aucun joueur ne porte ce nom.', pt: "Não há nenhum jogador com esse nome.", th: 'ไม่มีผู้เล่นชื่อนี้', id: 'Tidak ada pemain dengan nama itu.' },
    nowallet: { en: 'That player can\'t receive money yet.', ko: '그 플레이어는 아직 돈을 받을 수 없어요.', ja: 'そのプレイヤーはまだ受け取れません。', zh: '该玩家暂时无法收款。', es: 'Ese jugador aún no puede recibir dinero.', ar: 'لا يمكن لهذا اللاعب استلام المال بعد.', vi: 'Người chơi đó chưa thể nhận tiền.', fr: 'Ce joueur ne peut pas encore recevoir d\'argent.', pt: "Esse jogador ainda não pode receber dinheiro.", th: 'ผู้เล่นคนนั้นยังรับเงินไม่ได้', id: 'Pemain itu belum bisa menerima uang.' },
    young: { en: 'You can send money once your account is {minDays} days old and you have done {minMissions} daily missions. You now: {days} days, {missions} missions.', ko: '가입 {minDays}일이 지나고 일일 미션을 {minMissions}개 하면 송금할 수 있어요. 지금: {days}일, 미션 {missions}개.', ja: '登録から{minDays}日たち、デイリーミッションを{minMissions}個こなすと送金できます。今：{days}日、ミッション{missions}個。', zh: '注册满{minDays}天并完成{minMissions}个每日任务后才能转账。现在：{days}天，任务{missions}个。', es: 'Podrás enviar dinero cuando tu cuenta tenga {minDays} días y hayas hecho {minMissions} misiones diarias. Ahora: {days} días, {missions} misiones.', ar: 'يمكنك إرسال المال بعد مرور {minDays} أيام على حسابك وإكمال {minMissions} مهمة يومية. الآن: {days} يوم، {missions} مهمة.', vi: 'Bạn gửi tiền được khi tài khoản đủ {minDays} ngày và đã làm {minMissions} nhiệm vụ hằng ngày. Hiện tại: {days} ngày, {missions} nhiệm vụ.', fr: 'Tu pourras envoyer de l\'argent quand ton compte aura {minDays} jours et que tu auras fait {minMissions} missions du jour. Pour l\'instant : {days} jours, {missions} missions.', pt: "Você poderá enviar dinheiro quando sua conta tiver {minDays} dias e você tiver feito {minMissions} missões diárias. Agora: {days} dias, {missions} missões.", th: 'โอนเงินได้เมื่อบัญชีครบ {minDays} วันและทำภารกิจประจำวันครบ {minMissions} ภารกิจ ตอนนี้: {days} วัน, {missions} ภารกิจ', id: 'Kamu bisa kirim uang setelah akunmu berumur {minDays} hari dan sudah menyelesaikan {minMissions} misi harian. Sekarang: {days} hari, {missions} misi.' },
    keep: { en: 'You need to keep at least {keep} after sending. You can send up to {cap}.', ko: '보낸 뒤에도 {keep}은 남아 있어야 해요. 지금은 {cap}까지 보낼 수 있어요.', ja: '送金後も{keep}は残しておく必要があります。今は{cap}まで送れます。', zh: '转账后至少要留{keep}。现在最多可转{cap}。', es: 'Debes conservar al menos {keep} después de enviar. Puedes enviar hasta {cap}.', ar: 'يجب أن يبقى معك {keep} على الأقل بعد الإرسال. يمكنك إرسال حتى {cap}.', vi: 'Sau khi gửi bạn phải còn ít nhất {keep}. Bạn có thể gửi tối đa {cap}.', fr: 'Il doit te rester au moins {keep} après l\'envoi. Tu peux envoyer jusqu\'à {cap}.', pt: "Você precisa ficar com pelo menos {keep} depois de enviar. Pode enviar até {cap}.", th: 'หลังโอนต้องเหลือเงินอย่างน้อย {keep} ตอนนี้โอนได้สูงสุด {cap}', id: 'Setelah mengirim, uangmu harus tersisa minimal {keep}. Kamu bisa kirim sampai {cap}.' },
    daylimit: { en: 'You can send up to {dayMax} a day. Left today: {left}.', ko: '하루에 {dayMax}까지 보낼 수 있어요. 오늘 남은 금액: {left}.', ja: '1日{dayMax}まで送れます。今日の残り：{left}。', zh: '每天最多转{dayMax}。今天还剩：{left}。', es: 'Puedes enviar hasta {dayMax} al día. Te queda hoy: {left}.', ar: 'يمكنك إرسال حتى {dayMax} يوميًا. المتبقي اليوم: {left}.', vi: 'Mỗi ngày gửi tối đa {dayMax}. Hôm nay còn: {left}.', fr: 'Tu peux envoyer jusqu\'à {dayMax} par jour. Reste aujourd\'hui : {left}.', pt: "Você pode enviar até {dayMax} por dia. Resta hoje: {left}.", th: 'โอนได้วันละไม่เกิน {dayMax} วันนี้เหลือ: {left}', id: 'Kamu bisa kirim sampai {dayMax} per hari. Sisa hari ini: {left}.' },
    notfriend: { en: 'You can only send money to friends.', ko: '송금은 친구에게만 할 수 있어요.', ja: '送金は友だちにだけできます。', zh: '只能给好友转账。', es: 'Solo puedes enviar dinero a amigos.', ar: 'يمكنك إرسال المال إلى الأصدقاء فقط.', vi: 'Bạn chỉ gửi tiền được cho bạn bè.', fr: 'Tu ne peux envoyer de l\'argent qu\'à tes amis.', pt: "Você só pode enviar dinheiro para amigos.", th: 'โอนเงินได้เฉพาะเพื่อนเท่านั้น', id: 'Kamu hanya bisa mengirim uang ke teman.' },
    typeAmount: { en: 'Type an amount.', ko: '금액을 적어 주세요.', ja: '金額を入力してね。', zh: '请输入金额。', es: 'Escribe una cantidad.', ar: 'اكتب المبلغ.', vi: 'Hãy nhập số tiền.', fr: 'Écris un montant.', pt: "Digite um valor.", th: 'พิมพ์จำนวนเงิน', id: 'Ketik jumlahnya.' },
    full: { en: 'Savings can hold up to {cap}.', ko: '저축은 {cap}까지 넣을 수 있어요.', ja: '貯金は{cap}まで入れられます。', zh: '储蓄最多可存{cap}。', es: 'Los ahorros admiten hasta {cap}.', ar: 'يمكن أن تحوي المدخرات حتى {cap}.', vi: 'Tiết kiệm tối đa {cap}.', fr: 'L\'épargne peut contenir jusqu\'à {cap}.', pt: "A poupança aceita até {cap}.", th: 'ออมได้สูงสุด {cap}', id: 'Tabungan bisa menampung hingga {cap}.' },
    depMin: { en: 'A term deposit starts at {min}.', ko: '정기예금은 {min}부터 넣을 수 있어요.', ja: '定期預金は{min}から預けられます。', zh: '定期存款最低{min}。', es: 'Un depósito a plazo empieza en {min}.', ar: 'تبدأ الوديعة لأجل من {min}.', vi: 'Tiền gửi có kỳ hạn tối thiểu {min}.', fr: 'Un dépôt à terme commence à {min}.', pt: "Um depósito a prazo começa em {min}.", th: 'เงินฝากประจำขั้นต่ำ {min}', id: 'Deposito berjangka mulai dari {min}.' },
    gone: { en: 'That deposit is already over.', ko: '이미 끝난 예금이에요.', ja: 'その預金はもう終わっています。', zh: '这笔存款已经结束了。', es: 'Ese depósito ya terminó.', ar: 'انتهت هذه الوديعة بالفعل.', vi: 'Khoản gửi này đã kết thúc.', fr: 'Ce dépôt est déjà terminé.', pt: "Esse depósito já terminou.", th: 'เงินฝากนี้สิ้นสุดแล้ว', id: 'Deposito itu sudah selesai.' },
    short: { en: 'You don\'t have that much in savings.', ko: '저축한 돈이 그만큼 없어요.', ja: '貯金がそんなにありません。', zh: '储蓄里没有那么多钱。', es: 'No tienes tanto en ahorros.', ar: 'ليس لديك هذا المبلغ في المدخرات.', vi: 'Tiền tiết kiệm không đủ.', fr: 'Tu n\'as pas autant d\'épargne.', pt: "Você não tem tudo isso na poupança.", th: 'เงินออมไม่พอ', id: 'Tabunganmu tidak sebanyak itu.' },
    offline: { en: 'Couldn\'t reach the bank. Try again in a moment.', ko: '은행에 연결하지 못했어요. 잠시 후 다시 해 주세요.', ja: '銀行につながりませんでした。少し後でもう一度。', zh: '无法连接银行，请稍后再试。', es: 'No se pudo contactar con el banco. Inténtalo en un momento.', ar: 'تعذّر الوصول إلى البنك. حاول بعد قليل.', vi: 'Không kết nối được ngân hàng. Thử lại sau nhé.', fr: 'Impossible de joindre la banque. Réessaie dans un instant.', pt: "Não foi possível acessar o banco. Tente de novo daqui a pouco.", th: 'เชื่อมต่อธนาคารไม่ได้ ลองใหม่อีกครั้ง', id: 'Tidak bisa terhubung ke bank. Coba lagi sebentar.' },
  },
};
// Server answers that share a message.
const WHY_OF = { closed: 'offline', open: 'offline', bad: 'offline', signin: 'offline', weeks: 'offline' };
// st: bank status (cloud-save bankStatus) and, for 'keep', balance.
export function whyText(reason, { min = 0, max = 0, keep = 0, left = null, dayMax = 0, cap = 0, days = 0, missions = 0, minDays = 0, minMissions = 0 } = {}) {
  const k = BANK_TEXT.why[reason] ? reason : WHY_OF[reason] || 'offline';
  return fmt(L(BANK_TEXT.why[k]), {
    min: won(min), max: won(max), keep: won(keep), left: won(left ?? 0), dayMax: won(dayMax), cap: won(cap),
    days, missions, minDays, minMissions,
  });
}
// A year's rate as a percent (0.026 → "2.6"), a term's name, what a term
// deposit earns (as the server works it out: 082), and the day it ends.
export const pctYear = (r) => String(Math.round(r * 1000) / 10);
export const termText = (w) => (w === 52 ? L(BANK_TEXT.year) : fmt(L(BANK_TEXT.weeks), { w }));
export const depositInterest = (n, r, weeks) => Math.floor(n * r * weeks / 52);
const endDate = (d) => { const t = new Date(d.ends); return Number.isNaN(+t) ? '' : t.toLocaleDateString(getLanguage(), { month: 'short', day: 'numeric' }); };
export const memoText = (m) => L(BANK_TEXT.memos[m] || BANK_TEXT.memos.thanks);

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export class BankUI {
  constructor() {
    this.panel = el('div', 'sheet bank-panel');
    this.panel.id = 'bank-panel';
    this.panel.hidden = true;
    (document.getElementById('hud') || document.body).append(this.panel);
  }
  get open() { return !this.panel.hidden; }
  close() { this.panel.hidden = true; this.onClose?.(); }

  _frame(bank, ...body) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', L(BANK_TEXT.close));
    x.onclick = () => this.close();
    this.panel.replaceChildren(x, el('h3', null, '🏦 ' + bank), ...body);
    this.panel.hidden = false;
  }

  // While asking the server whether I can send.
  asking(bank) { this._frame(bank, el('p', 'order-hint', L(BANK_TEXT.asking))); }

  // Not open to me (yet): the teller says it's coming soon.
  soon(bank) {
    const ok = el('button', 'primary', L(BANK_TEXT.close));
    ok.onclick = () => this.close();
    this._frame(bank, el('p', 'bank-soon', L(BANK_TEXT.soon)), el('p', 'order-hint', L(BANK_TEXT.soonBody)), ok);
  }

  // Open, but this account can't send yet (077: 7 days and 35 missions).
  notYet(bank, st) {
    const ok = el('button', 'primary', L(BANK_TEXT.close));
    ok.onclick = () => this.close();
    this._frame(bank, el('p', 'bank-soon', L(BANK_TEXT.notYet)), el('p', 'order-hint', whyText('young', st)), ok);
  }

  // Two windows when savings are offered: send money, or savings.
  // (onDeposit: term deposits, when the server offers them: 082.)
  menu(bank, { coins, saved, locked = 0, onSend, onSave, onDeposit = null }) {
    const send = el('button', 'primary bank-menu-send', '💸 ' + L(BANK_TEXT.send));
    send.onclick = onSend;
    const save = el('button', 'primary bank-menu-save', L(BANK_TEXT.save));
    save.onclick = onSave;
    const dep = onDeposit ? el('button', 'primary bank-menu-deposit', L(BANK_TEXT.deposit)) : null;
    if (dep) dep.onclick = onDeposit;
    this._frame(bank,
      el('p', 'bank-bal', fmt(L(BANK_TEXT.balance), { n: won(coins) })),
      el('p', 'bank-bal', fmt(L(BANK_TEXT.saved), { n: won(saved) })),
      ...(locked ? [el('p', 'bank-bal', fmt(L(BANK_TEXT.locked), { n: won(locked) }))] : []),
      send, save, ...(dep ? [dep] : []));
  }

  // Term deposits (082): pick a term, an amount from the savings account,
  // and see the ones running. onOpen(weeks, amountText) and onBreak(id)
  // resolve to an error text or '' (done).
  deposits(bank, { sv, onOpen, onBreak, onBack }) {
    const err = el('p', 'bank-err');
    let weeks = sv.rates[0]?.[0] || 0;
    const terms = el('div', 'bank-chips bank-terms');
    const amt = el('input', 'bank-amount bank-dep-amount');
    Object.assign(amt, { type: 'text', inputMode: 'numeric', maxLength: 11, placeholder: fmt(L(BANK_TEXT.why.depMin), { min: won(sv.min) }) });
    const go = el('button', 'primary bank-dep-go');
    const paint = () => {
      const n = Number(amt.value.replace(/[^\d]/g, '')) || 0;
      const r = sv.rates.find(([w]) => w === weeks)?.[1] || 0;
      go.textContent = fmt(L(BANK_TEXT.depGo), { n: won(n), term: termText(weeks), i: won(depositInterest(n, r, weeks)) });
    };
    const btns = sv.rates.map(([w, r]) => {
      const b = el('button', 'chip', fmt(L(BANK_TEXT.term), { term: termText(w), rate: pctYear(r) }));
      b.onclick = () => { weeks = w; btns.forEach((o) => o.classList.toggle('on', o === b)); paint(); };
      terms.append(b);
      return b;
    });
    btns[0]?.classList.add('on');
    const quick = el('div', 'bank-chips');
    for (const q of [100000, 1000000]) {
      const b = el('button', 'chip', '+' + won(q));
      b.onclick = () => { amt.value = String((Number(amt.value.replace(/[^\d]/g, '')) || 0) + q); paint(); };
      quick.append(b);
    }
    const all = el('button', 'chip', L(BANK_TEXT.all));
    all.onclick = () => { amt.value = String(sv.amount); paint(); };
    quick.append(all);
    amt.oninput = paint;
    paint();
    go.onclick = async () => {
      go.disabled = true;
      err.textContent = '';
      const why = await onOpen(weeks, amt.value);
      go.disabled = false;
      if (why) err.textContent = why;
    };
    const list = sv.deposits.map((d) => {
      const row = el('div', 'bank-dep');
      row.append(el('p', 'fine', fmt(L(BANK_TEXT.depItem), { n: won(d.n), term: termText(d.weeks), date: endDate(d), i: won(d.interest) })));
      const brk = el('button', 'chip bank-dep-break', L(BANK_TEXT.depBreak));
      let sure = false; // (two taps: no browser confirm box)
      brk.onclick = async () => {
        if (!sure) { sure = true; brk.textContent = fmt(L(BANK_TEXT.depBreakSure), { n: won(d.n) }); return; }
        brk.disabled = true;
        const why = await onBreak(d.id);
        if (why) { err.textContent = why; brk.disabled = false; }
      };
      row.append(brk);
      return row;
    });
    const back = el('button', 'bank-back', L(BANK_TEXT.back));
    back.onclick = onBack;
    this._frame(bank,
      el('p', 'bank-bal bank-saved', fmt(L(BANK_TEXT.saved), { n: won(sv.amount) })),
      el('p', 'order-hint', L(BANK_TEXT.depIntro)),
      terms, amt, quick, go, err, ...list, back);
  }

  // Savings: put won in or take it out. sv: cloud-save savingsStatus().
  // onMove(n) (n < 0: take out) resolves to an error text or '' (done).
  savings(bank, { coins, sv, onMove, onBack }) {
    const err = el('p', 'bank-err');
    const amt = el('input', 'bank-amount bank-save-amount');
    Object.assign(amt, { type: 'text', inputMode: 'numeric', maxLength: 11, placeholder: L(BANK_TEXT.amount).replace(/\s*\(.*\)\s*$/, '') });
    const quick = el('div', 'bank-chips');
    for (const q of [10000, 100000, 500000]) {
      const b = el('button', 'chip', '+' + won(q));
      b.onclick = () => { amt.value = String((Number(amt.value.replace(/[^\d]/g, '')) || 0) + q); };
      quick.append(b);
    }
    const all = el('button', 'chip', L(BANK_TEXT.all));
    all.onclick = () => { amt.value = String(sv.amount); };
    quick.append(all);
    const put = el('button', 'primary bank-put', L(BANK_TEXT.putIn));
    const take = el('button', 'primary bank-take', L(BANK_TEXT.takeOut));
    const go = (sign) => async () => {
      put.disabled = take.disabled = true;
      err.textContent = '';
      const why = await onMove(sign, amt.value);
      put.disabled = take.disabled = false;
      if (why) err.textContent = why;
    };
    put.onclick = go(1);
    take.onclick = go(-1);
    const back = el('button', 'bank-back', L(BANK_TEXT.back));
    back.onclick = onBack;
    this._frame(bank,
      el('p', 'bank-bal', fmt(L(BANK_TEXT.balance), { n: won(coins) })),
      el('p', 'bank-bal bank-saved', fmt(L(BANK_TEXT.saved), { n: won(sv.amount) })),
      el('p', 'order-hint', fmt(L(BANK_TEXT.rate), { rate: pctYear(sv.weekly ? sv.rate * 52 : sv.rate * 365), n: won(sv.weekly ? sv.week : sv.today) })),
      ...(sv.total ? [el('p', 'fine', fmt(L(BANK_TEXT.earned), { n: won(sv.total) }))] : []),
      amt, quick, err,
      put, take, back);
  }

  // The transfer form. people: [{ name }] here (tap to fill the name).
  // onSend({ to, amountText, memo }) resolves to an error text or '' (sent).
  form({ bank, coins, min, max, people, onSend, keep = 0, left = null, friendsOnly = false, op = false }) {
    const err = el('p', 'bank-err');
    const name = el('input', 'bank-name');
    Object.assign(name, { type: 'text', maxLength: 16, autocomplete: 'off', placeholder: L(BANK_TEXT.to) });
    const chips = el('div', 'bank-chips');
    for (const p of people) {
      const b = el('button', 'chip', p.name);
      b.onclick = () => { name.value = p.name; };
      chips.append(b);
    }
    const amt = el('input', 'bank-amount');
    Object.assign(amt, { type: 'text', inputMode: 'numeric', maxLength: 11, placeholder: fmt(L(BANK_TEXT.amount), { min: won(min), max: won(max) }) });
    const quick = el('div', 'bank-chips');
    for (const q of QUICK.filter((v) => v >= min && v <= max)) {
      const b = el('button', 'chip', '+' + won(q));
      b.onclick = () => { const cur = Number(amt.value.replace(/[^\d]/g, '')) || 0; amt.value = String(Math.min(max, cur + q)); paint(); };
      quick.append(b);
    }
    let memo = MEMOS[0];
    const memos = el('div', 'bank-chips');
    const memoBtns = MEMOS.map((m) => {
      const b = el('button', 'chip', memoText(m));
      b.onclick = () => { memo = m; memoBtns.forEach((o) => o.classList.toggle('on', o === b)); };
      memos.append(b);
      return b;
    });
    memoBtns[0].classList.add('on');
    const go = el('button', 'primary bank-go');
    const paint = () => { const n = Number(amt.value.replace(/[^\d]/g, '')) || 0; go.textContent = fmt(L(BANK_TEXT.go), { n: won(n) }); };
    amt.oninput = paint;
    paint();
    go.onclick = async () => {
      go.disabled = true;
      err.textContent = '';
      const why = await onSend({ to: name.value, amountText: amt.value, memo });
      go.disabled = false;
      if (why) err.textContent = why; else this.close();
    };
    const label = (t) => el('label', 'bank-label', t);
    this._frame(bank,
      el('p', 'bank-bal', fmt(L(BANK_TEXT.balance), { n: won(coins) })),
      label(L(BANK_TEXT.to)), name, chips,
      label(fmt(L(BANK_TEXT.amount), { min: won(min), max: won(max) })), amt, quick,
      label(L(BANK_TEXT.memo)), memos,
      err, go,
      ...(left != null || keep > 0 ? [el('p', 'fine', fmt(L(BANK_TEXT.rules), { left: left == null ? '-' : won(left), keep: won(keep) }))] : []),
      ...(friendsOnly ? [el('p', 'fine', L(BANK_TEXT.friendsOnly))] : []),
      ...(op ? [el('p', 'fine', L(BANK_TEXT.opOnly))] : []));
  }
}
