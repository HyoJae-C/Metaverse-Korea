// Part-time jobs (알바): some shops hire. A store opts in with "job" in its
// stores.json entry:
//   "job": "delivery"  ride orders to nearby shops (core/delivery.js)
//   "job": "mart"      stock the convenience store's shelves (core/stock.js)
//   "job": "serving"   a food match-3 round in the hall (core/match3.js)
// Shifts are limited per day (all jobs together) so coins don't pile up too
// fast. Empty billboards advertise the jobs ("알바급구!", core/hiring-ads.js).
// No DOM here, so it can be unit-tested.

export const JOB_KINDS = ['delivery', 'mart', 'serving'];
export const SHIFTS_PER_DAY = 5;
export const MAX_PAY = 5000; // won a shift (a delivery pays ₩3,500)

// Shifts today: { day: 'YYYY-MM-DD', n }.
export function shiftsLeft(saved, day) {
  return saved?.day === day ? Math.max(0, SHIFTS_PER_DAY - (saved.n || 0)) : SHIFTS_PER_DAY;
}
export function takeShift(saved, day) {
  const n = saved?.day === day ? (saved.n || 0) : 0;
  return n >= SHIFTS_PER_DAY ? null : { day, n: n + 1 };
}

export const jobOf = (store) => (JOB_KINDS.includes(store?.job) ? store.job : null);

// ── Text ────────────────────────────────────────────────────────────────
// Short lines for posters in every UI language; game text in en/ko/ja/zh
// (others fall back to English, as in the other minigames).
export const JOB_TEXT = {
  flavor: '알바급구!',
  help: { en: 'HELP WANTED', ko: '알바 구해요', ja: 'アルバイト急募', zh: '急招兼职', es: 'SE BUSCA PERSONAL', id: 'DICARI PEKERJA', vi: 'CẦN TUYỂN GẤP', fr: 'ON RECRUTE', pt: "PRECISA-SE", th: 'รับสมัครงาน', ar: 'مطلوب موظفون' },
  role: {
    delivery: { en: 'Delivery rider', ko: '배달 라이더', ja: '配達ライダー', zh: '外卖骑手', es: 'Repartidor/a', id: 'Kurir antar', vi: 'Shipper giao hàng', fr: 'Livreur', pt: "Entregador", th: 'ไรเดอร์ส่งของ', ar: 'عامل توصيل' },
    mart: { en: 'Convenience store clerk', ko: '편의점 점원', ja: 'コンビニ店員', zh: '便利店店员', es: 'Dependiente/a de tienda 24 h', id: 'Pegawai minimarket', vi: 'Nhân viên cửa hàng tiện lợi', fr: 'Employé de supérette', pt: "Atendente de loja de conveniência", th: 'พนักงานร้านสะดวกซื้อ', ar: 'موظف متجر صغير' },
    serving: { en: 'Restaurant staff', ko: '식당 직원', ja: '飲食店スタッフ', zh: '餐厅员工', es: 'Personal de restaurante', id: 'Pegawai restoran', vi: 'Nhân viên nhà hàng', fr: 'Employé de restaurant', pt: "Funcionário de restaurante", th: 'พนักงานร้านอาหาร', ar: 'موظف مطعم' },
  },
  pay: { en: 'Pay: up to 🪙 {n} a shift', ko: '시급: 한 번에 최대 🪙 {n}', ja: '給料：1回最大 🪙 {n}', zh: '报酬：每班最多 🪙 {n}', es: 'Paga: hasta 🪙 {n} por turno', id: 'Upah: maks 🪙 {n} per sif', vi: 'Lương: tối đa 🪙 {n} mỗi ca', fr: 'Salaire : jusqu\'à 🪙 {n} par service', pt: "Pagamento: até 🪙 {n} por turno", th: 'ค่าจ้าง: สูงสุด 🪙 {n} ต่อกะ', ar: 'الأجر: حتى 🪙 {n} للوردية' },
  away: { en: '{m} m from here', ko: '여기서 {m}m', ja: 'ここから{m}m', zh: '距此{m}米', es: 'a {m} m de aquí', id: '{m} m dari sini', vi: 'cách đây {m} m', fr: 'À {m} m d\'ici', pt: "A {m} m daqui", th: 'ห่างจากที่นี่ {m} ม.', ar: 'على بعد {m} م' },
  walkIn: { en: 'Walk in and talk to the staff!', ko: '가게에 들어와서 직원에게 말 걸어 주세요!', ja: 'お店に入ってスタッフに声をかけてね！', zh: '进店和店员说一声吧！', es: '¡Entra y habla con el personal!', id: 'Masuk dan sapa stafnya!', vi: 'Vào quán và nói chuyện với nhân viên nhé!', fr: 'Entre et parle au personnel !', pt: "Entre e fale com a equipe!", th: 'เดินเข้าไปคุยกับพนักงานเลย!', ar: 'ادخل وتحدّث إلى الموظفين!' },
  sticker: { en: 'Part-timer wanted', ko: '아르바이트 구함', ja: 'アルバイト募集', zh: '招兼职', es: 'Se busca', id: 'Lowongan', vi: 'Tuyển nhân viên', fr: 'Recherche employé à temps partiel', pt: "Procura-se ajudante", th: 'รับสมัครพาร์ตไทม์', ar: 'مطلوب' },
  // Game text.
  work: { en: 'Part-time job: {role}', ko: '알바하기: {role}', ja: 'アルバイト：{role}', zh: '打工：{role}' },
  shiftsLeft: { en: 'Shifts left today: {n}/{all}', ko: '오늘 남은 알바: {n}/{all}', ja: '今日の残りシフト：{n}/{all}', zh: '今天剩余班次：{n}/{all}' },
  noShifts: { en: "You've worked {all} shifts today. Rest up and come back tomorrow!", ko: '오늘은 알바를 {all}번 다 했어요. 푹 쉬고 내일 또 와요!', ja: '今日はもう{all}回働きました。ゆっくり休んで、また明日！', zh: '今天已经打了{all}次工，好好休息，明天再来！' },
  ledger: { en: 'Part-time pay', ko: '알바비', ja: 'バイト代', zh: '打工工资' },
  paid: { en: 'Shift done! Pay 🪙 +{n}', ko: '알바 끝! 알바비 🪙 +{n}', ja: 'シフト終了！バイト代 🪙 +{n}', zh: '下班啦！工资 🪙 +{n}' },
  start: { en: 'Start the shift', ko: '알바 시작', ja: 'シフト開始', zh: '开始上班' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭' },
  again: { en: 'One more shift', ko: '한 번 더 하기', ja: 'もう一回働く', zh: '再上一班' },
  // Convenience store.
  martTitle: { en: 'Convenience store shift', ko: '편의점 알바', ja: 'コンビニのバイト', zh: '便利店打工' },
  // Serving (the round itself: core/match3.js, its text in i18n match3.*).
  serveTitle: { en: 'Serving shift', ko: '서빙 알바', ja: 'ホールのバイト', zh: '服务员打工' },
};

export const DISTRICT_NAMES = {
  seongsu: { en: 'Seongsu', ko: '성수', ja: '聖水', zh: '圣水', es: 'Seongsu', id: 'Seongsu', vi: 'Seongsu', fr: 'Seongsu', pt: "Seongsu", th: 'ซองซู', ar: 'سونغسو' },
  hongdae: { en: 'Hongdae', ko: '홍대', ja: '弘大', zh: '弘大', es: 'Hongdae', id: 'Hongdae', vi: 'Hongdae', fr: 'Hongdae', pt: "Hongdae", th: 'ฮงแด', ar: 'هونغدي' },
  itaewon: { en: 'Itaewon', ko: '이태원', ja: '梨泰院', zh: '梨泰院', es: 'Itaewon', id: 'Itaewon', vi: 'Itaewon', fr: 'Itaewon', pt: "Itaewon", th: 'อิแทวอน', ar: 'إيتايوون' },
};

const pickL = (o, lang) => (o ? o[lang] || o.en : '');
const fill = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

// What a hiring poster says, in `lang` (signs show English until the
// player turns on sign translation). shopNames: the shop's { en, ko, … }
// names; meters: distance from the poster (left out when far).
export function hiringLines(job, lang, { shopNames, district, meters } = {}) {
  const where = [pickL(DISTRICT_NAMES[district], lang), meters != null && meters < 1000 ? fill(pickL(JOB_TEXT.away, lang), { m: Math.round(meters / 10) * 10 }) : ''].filter(Boolean).join(' · ');
  return {
    flavor: JOB_TEXT.flavor,
    head: pickL(JOB_TEXT.help, lang),
    shop: shopNames ? shopNames[lang] || shopNames.en || shopNames.ko : '',
    role: pickL(JOB_TEXT.role[job], lang),
    where: where ? '📍 ' + where : '',
    pay: fill(pickL(JOB_TEXT.pay, lang), { n: MAX_PAY }),
    cta: pickL(JOB_TEXT.walkIn, lang),
  };
}

// Pay for a counter or serving shift: 2 for showing up, the rest by answers.
export const MIN_PAY = 5000; // won for showing up (the same as MAX_PAY: every shift pays alike)
export const shiftPay = (ok, all) => (all ? MIN_PAY + Math.round(((MAX_PAY - MIN_PAY) * Math.max(0, Math.min(ok, all))) / all / 1000) * 1000 : 0);

// The convenience store: a shelf-stocking round, core/stock.js.
// Serving: a food match-3 round, core/match3.js.
