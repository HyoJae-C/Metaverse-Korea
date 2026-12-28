// The batting cage (야구 연습장), full screen and in 3D: pick a pitch speed,
// watch the ball come and tap it as it crosses the plate. Your own character
// bats. 10 pitches a round; it's free and you only chase your own best (home
// runs, then hits) at each speed. Rules: core/batting3d.js; the hall and the
// batter: game/batting-hall.js. Loaded on first use (game/arcade.js).
import * as THREE from 'three';
import { PITCH_SPEEDS, PITCHES, battingTally, loadRecords, saveRecord } from '../core/arcade.js';
import { FEEL, makePitch, ballAt, strike, fly, call, distance } from '../core/batting3d.js';
import { DEFAULT_LOOK } from '../data/appearance.js';
import { makeHall, makeBatter, makeBall, BOOTH, STEP } from '../game/batting-hall.js';
import { xpPlay } from '../core/xp-play.js';
import { battingSound } from './batting-sound.js';
import { L, fmt } from './pocha-ui.js';
import './batting3d.css';

const T = {
  title: { en: 'Batting cage', ko: '야구 연습장', ja: 'バッティングセンター', zh: '棒球击球场', es: 'Jaula de bateo', id: 'Tempat latihan memukul', vi: 'Lồng tập đánh bóng chày', fr: 'Cage de batting', pt: "Gaiola de rebatidas", th: 'ตู้ตีเบสบอล', ar: 'قفص الضرب' },
  speed: { en: '{n} km/h', ko: '{n}km/h', ja: '{n}km/h', zh: '{n}公里/时' },
  best: { en: 'Best: {hr} HR · {hits} hits', ko: '최고: 홈런 {hr} · 안타 {hits}', ja: 'ベスト：HR {hr}・ヒット {hits}', zh: '最佳：全垒打 {hr} · 安打 {hits}', es: 'Récord: {hr} HR · {hits} hits', id: 'Terbaik: {hr} HR · {hits} pukulan', vi: 'Tốt nhất: {hr} HR · {hits} cú đánh', fr: 'Record : {hr} HR · {hits} coups sûrs', pt: "Recorde: {hr} HR · {hits} rebatidas", th: 'ดีที่สุด: {hr} โฮมรัน · ตีโดน {hits}', ar: 'الأفضل: {hr} HR · {hits} ضربات' },
  noBest: { en: 'No record yet', ko: '아직 기록 없음', ja: '記録なし', zh: '还没有记录', es: 'Sin récord', id: 'Belum ada rekor', vi: 'Chưa có kỷ lục', fr: 'Pas encore de record', pt: "Nenhum recorde ainda", th: 'ยังไม่มีสถิติ', ar: 'لا رقم بعد' },
  start: { en: 'Start · {n} pitches', ko: '시작 · 공 {n}개', ja: 'スタート・{n}球', zh: '开始 · {n}球', es: 'Empezar · {n} lanzamientos', id: 'Mulai · {n} lemparan', vi: 'Bắt đầu · {n} quả', fr: 'Commencer · {n} lancers', pt: "Começar · {n} arremessos", th: 'เริ่ม · {n} ลูก', ar: 'ابدأ · {n} رميات' },
  record: { en: '🏆 New best at {s}!', ko: '🏆 {s} 신기록!', ja: '🏆 {s} 自己ベスト更新！', zh: '🏆 {s} 新纪录！', es: '🏆 ¡Nuevo récord a {s}!', id: '🏆 Rekor baru di {s}!', vi: '🏆 Kỷ lục mới ở {s}!', fr: '🏆 Nouveau record à {s} !', pt: "🏆 Novo recorde em {s}!", th: '🏆 สถิติใหม่ที่ {s}!', ar: '🏆 رقم جديد عند {s}!' },
  again: { en: 'Again', ko: '한 번 더', ja: 'もう一回', zh: '再来一次', es: 'Otra vez', id: 'Lagi', vi: 'Lần nữa', fr: 'Rejouer', pt: "De novo", th: 'อีกครั้ง', ar: 'مرة أخرى' },
  change: { en: 'Change speed', ko: '속도 바꾸기', ja: '球速を変える', zh: '换球速', es: 'Cambiar velocidad', id: 'Ganti kecepatan', vi: 'Đổi tốc độ', fr: 'Changer de vitesse', pt: "Mudar velocidade", th: 'เปลี่ยนความเร็ว', ar: 'غيّر السرعة' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭', es: 'Cerrar', id: 'Tutup', vi: 'Đóng', fr: 'Fermer', pt: "Fechar", th: 'ปิด', ar: 'إغلاق' },
  howTo: { en: 'Tap the ball as it crosses the plate (click on a computer). Hit the red board in the middle for a home run. It’s free: beat your own best.', ko: '날아오는 공이 눈앞에 왔을 때 공을 누르세요(폰은 톡, PC는 클릭). 가운데 빨간 판을 맞히면 홈런! 무료이고, 내 최고 기록에 도전해요.', ja: '飛んでくるボールが目の前に来たらボールをタップ（PCはクリック）。真ん中の赤い板に当たればホームラン！無料で、自己ベストに挑戦。', zh: '球飞到眼前时点一下球（电脑用鼠标点击）。打中中间的红牌就是全垒打！免费，挑战自己的最好成绩。', es: 'Toca la bola cuando llegue al plato (en computadora, haz clic). Si das en el tablero rojo del centro, ¡jonrón! Gratis: supera tu récord.', id: 'Ketuk bola saat sampai di home plate (di komputer, klik). Kena papan merah di tengah = home run! Gratis: kalahkan rekormu sendiri.', vi: 'Chạm vào bóng khi bóng tới chốt nhà (trên máy tính thì nhấp chuột). Trúng bảng đỏ ở giữa là home run! Miễn phí: phá kỷ lục của bạn.', fr: 'Touche la balle quand elle arrive au marbre (clic sur ordinateur). Vise le panneau rouge du milieu pour un home run ! Gratuit : bats ton record.', pt: 'Toque na bola quando ela chegar ao home plate (no computador, clique). Acerte o painel vermelho do meio e é home run! Grátis: bata seu recorde.', th: 'แตะลูกตอนที่ลูกมาถึงโฮมเพลต (คอมพิวเตอร์ใช้คลิก) ตีโดนป้ายแดงตรงกลางได้โฮมรัน! เล่นฟรี ทำลายสถิติตัวเองให้ได้', ar: 'المس الكرة لحظة وصولها إلى القاعدة (أو انقر على الحاسوب). أصب اللوحة الحمراء في الوسط لتحقق ضربة كاملة! مجاني: حطّم رقمك.' },
  loading: { en: 'Loading…', ko: '불러오는 중…', ja: '読み込み中…', zh: '加载中…', es: 'Cargando…', id: 'Memuat…', vi: 'Đang tải…', fr: 'Chargement…', pt: 'Carregando…', th: 'กำลังโหลด…', ar: 'جارٍ التحميل…' },
  mix: { en: 'Mixed pitches', ko: '변화구 섞기', ja: '変化球あり', zh: '混合变化球', es: 'Lanzamientos variados', id: 'Lemparan campuran', vi: 'Bóng xoáy lẫn lộn', fr: 'Lancers variés', pt: 'Arremessos variados', th: 'ผสมลูกโค้ง', ar: 'رميات منوّعة' },
  ring: { en: 'Timing ring', ko: '도움 고리', ja: 'タイミングの輪', zh: '时机提示圈', es: 'Aro de ayuda', id: 'Lingkaran bantuan', vi: 'Vòng canh nhịp', fr: 'Anneau d’aide', pt: 'Anel de ajuda', th: 'วงช่วยจับจังหวะ', ar: 'حلقة التوقيت' },
  nth: { en: 'Pitch {i}', ko: '{i}구', ja: '{i}球目', zh: '第{i}球', es: 'Bola {i}', id: 'Bola {i}', vi: 'Quả {i}', fr: 'Balle {i}', pt: 'Bola {i}', th: 'ลูกที่ {i}', ar: 'الرمية {i}' },
  cue: { en: 'The ball comes when the light turns green. Tap the ball!', ko: '초록불이 켜지면 공이 와요. 공을 누르세요!', ja: 'ランプが緑になるとボールが来ます。ボールをタップ！', zh: '绿灯亮起，球就来了。点球！', es: 'La bola sale con la luz verde. ¡Toca la bola!', id: 'Bola datang saat lampu hijau. Ketuk bolanya!', vi: 'Đèn xanh sáng là bóng tới. Chạm vào bóng!', fr: 'La balle part au feu vert. Touche la balle !', pt: 'A bola vem na luz verde. Toque na bola!', th: 'ไฟเขียวแล้วลูกจะมา แตะลูกเลย!', ar: 'تأتي الكرة مع الضوء الأخضر. المس الكرة!' },
  homerun: { en: 'HOME RUN!', ko: '홈런!', ja: 'ホームラン！', zh: '全垒打！', es: '¡JONRÓN!', id: 'HOME RUN!', vi: 'HOME RUN!', fr: 'HOME RUN !', pt: 'HOME RUN!', th: 'โฮมรัน!', ar: 'ضربة كاملة!' },
  hit: { en: 'Hit!', ko: '안타!', ja: 'ヒット！', zh: '安打！', es: '¡Hit!', id: 'Kena!', vi: 'Trúng!', fr: 'Touché !', pt: 'Rebatida!', th: 'ตีโดน!', ar: 'إصابة!' },
  foul: { en: 'Foul', ko: '파울', ja: 'ファウル', zh: '界外球', es: 'Foul', id: 'Foul', vi: 'Bóng hỏng', fr: 'Fausse balle', pt: 'Falta', th: 'ฟาวล์', ar: 'كرة خاطئة' },
  ground: { en: 'Grounder', ko: '땅볼', ja: 'ゴロ', zh: '滚地球', es: 'Rodada', id: 'Bola tanah', vi: 'Bóng sệt', fr: 'Balle au sol', pt: 'Rasteira', th: 'ลูกเลียดพื้น', ar: 'كرة أرضية' },
  pop: { en: 'Pop-up', ko: '뜬공', ja: 'フライ', zh: '高飞球', es: 'Elevado', id: 'Bola melambung', vi: 'Bóng bổng', fr: 'Chandelle', pt: 'Bola alta', th: 'ลูกโด่ง', ar: 'كرة عالية' },
  miss: { en: 'Swing and a miss', ko: '헛스윙', ja: '空振り', zh: '挥空', es: 'Abanicada', id: 'Ayunan meleset', vi: 'Vung trượt', fr: 'Dans le vide', pt: 'Errou a bola', th: 'สวิงวืด', ar: 'ضربة في الهواء' },
  strike: { en: 'Strike!', ko: '스트라이크!', ja: 'ストライク！', zh: '好球！', es: '¡Strike!', id: 'Strike!', vi: 'Strike!', fr: 'Prise !', pt: 'Strike!', th: 'สไตรก์!', ar: 'سترايك!' },
  watched: { en: 'The ball went by. Tap it when it is right in front of you.', ko: '공이 지나갔어요. 눈앞에 왔을 때 공을 누르세요.', ja: 'ボールが通り過ぎました。目の前に来たらタップ。', zh: '球过去了。球到眼前时点它。', es: 'La bola pasó. Tócala cuando la tengas delante.', id: 'Bolanya lewat. Ketuk saat tepat di depanmu.', vi: 'Bóng qua mất rồi. Chạm khi bóng ở ngay trước mặt.', fr: 'La balle est passée. Touche-la quand elle est devant toi.', pt: 'A bola passou. Toque quando ela estiver na sua frente.', th: 'ลูกผ่านไปแล้ว แตะตอนที่ลูกอยู่ตรงหน้า', ar: 'مرّت الكرة. المسها عندما تكون أمامك.' },
  perfect: { en: 'Perfect timing!', ko: '타이밍 딱!', ja: 'タイミングばっちり！', zh: '时机正好！', es: '¡Tiempo perfecto!', id: 'Waktunya pas!', vi: 'Chuẩn nhịp!', fr: 'Timing parfait !', pt: 'Tempo perfeito!', th: 'จังหวะเป๊ะ!', ar: 'توقيت مثالي!' },
  early: { en: '{ms} ms early', ko: '{ms}ms 빨랐어요', ja: '{ms}ms早い', zh: '早了{ms}毫秒', es: '{ms} ms pronto', id: '{ms} md terlalu cepat', vi: 'Sớm {ms} ms', fr: '{ms} ms trop tôt', pt: '{ms} ms cedo', th: 'เร็วไป {ms} มิลลิวินาที', ar: 'أبكر بـ {ms} مللي ثانية' },
  late: { en: '{ms} ms late', ko: '{ms}ms 늦었어요', ja: '{ms}ms遅い', zh: '晚了{ms}毫秒', es: '{ms} ms tarde', id: '{ms} md terlambat', vi: 'Muộn {ms} ms', fr: '{ms} ms trop tard', pt: '{ms} ms tarde', th: 'ช้าไป {ms} มิลลิวินาที', ar: 'متأخر بـ {ms} مللي ثانية' },
  wide: { en: 'you tapped away from the ball', ko: '공에서 벗어난 곳을 쳤어요', ja: 'ボールから離れた所でした', zh: '点的位置离球太远', es: 'tocaste lejos de la bola', id: 'ketukanmu jauh dari bola', vi: 'chạm lệch khỏi bóng', fr: 'tu as touché à côté', pt: 'você tocou longe da bola', th: 'แตะห่างจากลูกไป', ar: 'لمست بعيدًا عن الكرة' },
  over: { en: 'top of the ball, so it stayed low', ko: '공 윗부분을 쳐서 낮게 갔어요', ja: 'ボールの上を打って低い打球に', zh: '打到球的上部，所以飞得低', es: 'le diste arriba y salió baja', id: 'kena bagian atas, jadi rendah', vi: 'trúng phần trên nên bóng đi thấp', fr: 'haut de la balle, elle part bas', pt: 'pegou em cima, saiu baixa', th: 'โดนส่วนบน ลูกเลยต่ำ', ar: 'أصبت أعلى الكرة فذهبت منخفضة' },
  under: { en: 'bottom of the ball, so it went high', ko: '공 아랫부분을 쳐서 높이 떴어요', ja: 'ボールの下を打って高く上がった', zh: '打到球的下部，所以飞得高', es: 'le diste abajo y se elevó', id: 'kena bagian bawah, jadi melambung', vi: 'trúng phần dưới nên bóng bay cao', fr: 'bas de la balle, elle monte', pt: 'pegou embaixo, subiu demais', th: 'โดนส่วนล่าง ลูกเลยโด่ง', ar: 'أصبت أسفل الكرة فارتفعت' },
  middle: { en: 'right on the ball', ko: '맞힌 위치가 좋아요', ja: '芯でとらえた', zh: '打点很好', es: 'justo en la bola', id: 'tepat di tengah bola', vi: 'trúng ngay giữa bóng', fr: 'en plein centre', pt: 'bem no centro', th: 'โดนกลางลูกพอดี', ar: 'في منتصف الكرة تمامًا' },
  soon: { en: 'Early', ko: '빠름', ja: '早い', zh: '早', es: 'Pronto', id: 'Cepat', vi: 'Sớm', fr: 'Tôt', pt: 'Cedo', th: 'เร็ว', ar: 'مبكر' },
  slow: { en: 'Late', ko: '늦음', ja: '遅い', zh: '晚', es: 'Tarde', id: 'Lambat', vi: 'Muộn', fr: 'Tard', pt: 'Tarde', th: 'ช้า', ar: 'متأخر' },
  runs: { en: 'Home runs', ko: '홈런', ja: 'ホームラン', zh: '全垒打', es: 'Jonrones', id: 'Home run', vi: 'Home run', fr: 'Home runs', pt: 'Home runs', th: 'โฮมรัน', ar: 'ضربات كاملة' },
  hits: { en: 'All hits', ko: '안타·홈런', ja: 'ヒット計', zh: '安打合计', es: 'Hits en total', id: 'Total pukulan', vi: 'Tổng cú trúng', fr: 'Total touchés', pt: 'Total de rebatidas', th: 'ตีโดนทั้งหมด', ar: 'كل الإصابات' },
  far: { en: 'Longest', ko: '최장 거리', ja: '最長飛距離', zh: '最远距离', es: 'La más larga', id: 'Terjauh', vi: 'Xa nhất', fr: 'La plus longue', pt: 'Mais longa', th: 'ไกลสุด', ar: 'الأبعد' },
  metres: { en: '{m} m', ko: '{m}m', ja: '{m}m', zh: '{m}米', es: '{m} m', id: '{m} m', vi: '{m} m', fr: '{m} m', pt: '{m} m', th: '{m} ม.', ar: '{m} م' },
  king: { en: 'Home run hero!', ko: '홈런왕!', ja: 'ホームラン王！', zh: '全垒打王！', es: '¡Rey del jonrón!', id: 'Raja home run!', vi: 'Vua home run!', fr: 'Roi du home run !', pt: 'Rei do home run!', th: 'ราชาโฮมรัน!', ar: 'ملك الضربات!' },
  nice: { en: 'Nice batting', ko: '잘 쳤어요', ja: 'ナイスバッティング', zh: '打得不错', es: '¡Buen bateo!', id: 'Pukulan bagus', vi: 'Đánh hay lắm', fr: 'Bien frappé', pt: 'Boas rebatidas', th: 'ตีได้ดี', ar: 'ضرب جيد' },
  warm: { en: 'Warm-up done', ko: '몸 풀기 끝', ja: 'ウォーミングアップ完了', zh: '热身结束', es: 'Calentamiento listo', id: 'Pemanasan selesai', vi: 'Khởi động xong', fr: 'Échauffement terminé', pt: 'Aquecimento feito', th: 'วอร์มเสร็จแล้ว', ar: 'انتهى الإحماء' },
  avgOk: { en: 'On average your timing is almost exact.', ko: '평균 타이밍이 거의 정확해요.', ja: '平均タイミングはほぼ正確です。', zh: '平均时机几乎完全准确。', es: 'De media, tu tiempo es casi exacto.', id: 'Rata-rata waktumu hampir tepat.', vi: 'Trung bình bạn canh nhịp gần như chuẩn.', fr: 'En moyenne, ton timing est presque exact.', pt: 'Na média, seu tempo é quase exato.', th: 'จังหวะเฉลี่ยเกือบเป๊ะ', ar: 'توقيتك في المتوسط شبه دقيق.' },
  avgEarly: { en: '{ms} ms early on average. Wait a little longer.', ko: '평균 {ms}ms 빨랐어요. 조금만 더 기다려 보세요.', ja: '平均{ms}ms早いです。もう少し待ってみて。', zh: '平均早了{ms}毫秒。再等一下下。', es: 'De media, {ms} ms pronto. Espera un poco más.', id: 'Rata-rata {ms} md terlalu cepat. Tunggu sedikit lagi.', vi: 'Trung bình sớm {ms} ms. Hãy chờ thêm chút nữa.', fr: '{ms} ms trop tôt en moyenne. Attends un peu plus.', pt: 'Em média, {ms} ms cedo. Espere um pouco mais.', th: 'เฉลี่ยเร็วไป {ms} มิลลิวินาที รออีกนิด', ar: 'أبكر بـ {ms} مللي ثانية في المتوسط. انتظر قليلًا.' },
  avgLate: { en: '{ms} ms late on average. Tap a little sooner.', ko: '평균 {ms}ms 늦었어요. 조금만 더 일찍 눌러 보세요.', ja: '平均{ms}ms遅いです。もう少し早くタップ。', zh: '平均晚了{ms}毫秒。早一点点。', es: 'De media, {ms} ms tarde. Toca un poco antes.', id: 'Rata-rata {ms} md terlambat. Ketuk sedikit lebih cepat.', vi: 'Trung bình muộn {ms} ms. Hãy chạm sớm hơn chút.', fr: '{ms} ms trop tard en moyenne. Touche un peu plus tôt.', pt: 'Em média, {ms} ms tarde. Toque um pouco antes.', th: 'เฉลี่ยช้าไป {ms} มิลลิวินาที แตะเร็วขึ้นนิด', ar: 'متأخر بـ {ms} مللي ثانية في المتوسط. المس أبكر قليلًا.' },
  landed: { en: 'Where the balls landed', ko: '공이 맞은 곳', ja: 'ボールが当たった所', zh: '球的落点', es: 'Dónde dieron las bolas', id: 'Tempat bola mendarat', vi: 'Nơi bóng trúng', fr: 'Où les balles ont touché', pt: 'Onde as bolas bateram', th: 'จุดที่ลูกโดน', ar: 'أين أصابت الكرات' },
};
const tt = (k, v) => fmt(L(T[k]), v);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
const TRAIL = 26, BITS = 150, LIFT = 0.045; // LIFT: seconds from your tap to the bat meeting the ball
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(1, 1, 1), tmp = V(0, 0, 0), aimAt = V(0, 0, 0);
const plate = new THREE.Plane(V(0, 0, 1), 0), ray = new THREE.Raycaster();
const PARTY = ['#ffd21f', '#f0333f', '#1f8fff', '#3ddc6a', '#ffffff'];

export class BattingUI {
  // look(): the player's own look; store: localStorage (records);
  // onResult(kind) after each pitch; rand for tests.
  constructor({ root, store, look = () => DEFAULT_LOOK, sfx, onResult, lowSpec = false, rand = Math.random }) {
    Object.assign(this, { root, store, look, onResult, lowSpec, rand });
    root.classList.add('bat3d');
    root.hidden = true;
    this.speed = PITCH_SPEEDS[1];
    this.mix = false; this.ring = true;
    this.sound = battingSound(sfx);
  }
  get open() { return !!this.gl; }

  show() {
    if (this.gl) return;
    this.calm = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this._page();
    this.gl = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true });
    this.gl.setPixelRatio(Math.min(this.lowSpec ? 1.25 : 2, window.devicePixelRatio || 1));
    this._scene();
    this.g = null; this.mouse = null; this.ready = false;
    this.last = performance.now() / 1000;
    this._size();
    this.watch = new ResizeObserver(() => this._size());
    this.watch.observe(this.root);
    window.addEventListener('keydown', this._key, true);
    this.menu();
    const gl = this.gl, go = () => { if (this.gl === gl && !this.ready) { this.ready = true; if (!this.g) this.menu(); } };
    this.me.ch.ready.then(go); this.wait = setTimeout(go, 15000);
    const loop = () => { this.raf = requestAnimationFrame(loop); this.frame(performance.now() / 1000); this.gl.render(this.scene, this.cam); };
    this.raf = requestAnimationFrame(loop);
  }

  close() {
    if (!this.gl) return;
    cancelAnimationFrame(this.raf); clearTimeout(this.wait);
    this.watch.disconnect();
    window.removeEventListener('keydown', this._key, true);
    this.sound.stop();
    // (the characters share their models with the street: those stay)
    this.set.traverse((o) => { if (!o.geometry) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
    this.gl.dispose(); this.gl.forceContextLoss(); // (a browser keeps only so many 3D pictures alive)
    this.gl = this.scene = this.set = this.hall = this.me = this.others = this.g = this.party = null;
    this.root.replaceChildren(); this.root.hidden = true;
  }

  // ---- the page over the picture ----
  _page() {
    const r = this.root;
    r.hidden = false;
    this.cv = el('canvas', 'bat3d-view');
    this.pips = el('div', 'bat3d-pips'); this.pips.hidden = true;
    const x = el('button', 'bat3d-x', '✕');
    x.setAttribute('aria-label', tt('close')); x.onclick = () => this.close();
    this.call = el('div', 'bat3d-call'); this.call.setAttribute('aria-live', 'polite');
    this.far = el('div', 'bat3d-far');
    this.why = el('div', 'bat3d-why'); this.why.hidden = true;
    this.card = el('section', 'bat3d-card');
    r.replaceChildren(this.cv, this.call, this.far, this.why, this.card, this.pips, x);
    this.cv.onpointerdown = (e) => { e.preventDefault(); this.swing(e.timeStamp / 1000, this.onPlate(e.clientX, e.clientY)); };
    this.cv.onpointermove = (e) => { if (e.pointerType === 'mouse') this.mouse = [e.clientX, e.clientY]; };
    this.cv.onpointerleave = () => { this.mouse = null; };
    this.cv.oncontextmenu = (e) => e.preventDefault();
  }
  // (caught before the game's own keys: your character stays where it is)
  _key = (e) => {
    if (e.code === 'Tab') return;
    e.stopImmediatePropagation();
    if (e.code === 'Escape') { e.preventDefault(); this.close(); return; }
    if ((e.code !== 'Space' && e.code !== 'Enter') || this.root.contains(e.target)) return;
    e.preventDefault();
    if (!e.repeat) this.swing(e.timeStamp / 1000, this.mouse && this.onPlate(...this.mouse));
  };

  _toggle(key) {
    const b = el('button', 'bat3d-pick', tt(key));
    b.setAttribute('aria-pressed', String(this[key]));
    b.onclick = () => { this[key] = !this[key]; b.setAttribute('aria-pressed', String(this[key])); };
    return b;
  }
  menu() {
    const rec = loadRecords(this.store).batting || {}, best = el('p', 'bat3d-best'), row = el('div', 'bat3d-speeds');
    const tell = () => { const r = rec[this.speed]; best.textContent = r ? '🏆 ' + tt('best', r) : tt('noBest'); };
    for (const s of PITCH_SPEEDS) {
      const b = el('button', 'bat3d-pick', tt('speed', { n: s }));
      b.setAttribute('aria-pressed', String(s === this.speed));
      b.onclick = () => { this.speed = s; for (const o of row.children) o.setAttribute('aria-pressed', String(o === b)); tell(); };
      row.append(b);
    }
    tell();
    const two = el('div', 'bat3d-two'), go = el('button', 'bat3d-go', this.ready ? tt('start', { n: PITCHES }) : tt('loading'));
    two.append(this._toggle('mix'), this._toggle('ring'));
    go.disabled = !this.ready; go.onclick = () => this.play();
    this.card.replaceChildren(el('h3', null, '⚾ ' + tt('title')), el('p', null, tt('howTo')), row, best, two, go);
    this.card.hidden = false;
    this.hall.screen(tt('title'), '');
  }

  // ---- the scene ----
  _scene() {
    const scene = this.scene = new THREE.Scene(), set = this.set = new THREE.Group();
    scene.add(set);
    this.cam = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display') || 'sans-serif';
    this.hall = makeHall(scene, { name: tt('title'), homerun: tt('homerun').replace(/[!！¡\s]+$|^¡/g, ''), hit: tt('hit').replace(/[!！¡\s]+$|^¡/g, '') }, font);
    set.add(this.hall.group);
    document.fonts?.load?.(`40px ${font}`, tt('title') + tt('homerun') + tt('hit')).then(() => this.hall?.repaint()).catch(() => {});
    this.me = makeBatter(scene, this.look());
    // the booths next door are busy too
    this.others = [{ shirt: 'navy', hair: 'black', pants: 'black' }, { shirt: 'mint', hair: 'brown', skin: 'warm' }].map((o, i) => { const x = i ? BOOTH : -BOOTH; return { x, i, b: makeBatter(scene, { ...DEFAULT_LOOK, ...o }, x - 0.72, ['#e3262f', '#2b2b2e'][i], STEP) }; });
    this.ball = makeBall(); this.ball.visible = false;
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(1, 20), flat('#06220f', 0.4)); this.shade.rotation.x = -Math.PI / 2;
    this.spot = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.09, 40), flat('#ffd21f', 0.95));
    this.closing = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), flat('#ffd21f', 0.9));
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.062, 32), flat('#ffffff', 0.85));
    this.zone = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([V(-0.27, 0.36, 0), V(0.27, 0.36, 0), V(0.27, 0.92, 0), V(-0.27, 0.92, 0)]), new THREE.LineBasicMaterial({ color: '#fff', transparent: true, opacity: 0.6 }));
    this.trail = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), flat('#ffffff', 0.5), TRAIL);
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), BITS); // confetti
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, new THREE.Color(PARTY[i % 5]));
    this.trail.frustumCulled = this.bits.frustumCulled = this.bits.visible = false;
    this.shade.visible = this.spot.visible = this.closing.visible = this.aim.visible = false;
    set.add(this.ball, this.shade, this.spot, this.closing, this.aim, this.zone, this.trail, this.bits);
    this.tail = []; this.party = null; this.shake = 0;
    this.eye = V(0, 1.3, 2.75); this.see = V(0, 0.7, -7); this.camPos = V(0, 0, 0); this.camLook = V(0, 0, 0);
  }
  _home() { this.camPos.copy(this.eye); this.camLook.copy(this.see); this.fov = this.wide; }
  _size() {
    const w = this.root.clientWidth || 1, h = this.root.clientHeight || 1, tall = w < h;
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.wide = tall ? 56 : 46;
    this.eye.set(tall ? -0.16 : 0.02, tall ? 1.42 : 1.3, tall ? 3.1 : 2.75); this.see.set(tall ? -0.12 : 0, tall ? 0.55 : 0.7, -7);
    if (this.g?.phase !== 'flight') this._home();
    this.cam.fov = this.fov; this.cam.updateProjectionMatrix();
  }
  // Where a point of the screen lies on the upright plane over the plate.
  onPlate(x, y) {
    const r = this.cv.getBoundingClientRect();
    this.cam.updateMatrixWorld();
    ray.setFromCamera({ x: ((x - r.left) / r.width) * 2 - 1, y: 1 - ((y - r.top) / r.height) * 2 }, this.cam);
    return ray.ray.intersectPlane(plate, V(0, 0, 0));
  }

  // ---- a round ----
  play() {
    this.card.hidden = true; this.pips.hidden = false;
    this.pips.replaceChildren(...Array.from({ length: PITCHES }, () => el('i')));
    document.activeElement?.blur?.(); // (Space swings now)
    this.g = { res: [], log: [] };
    this.nextPitch();
  }
  nextPitch() {
    const g = this.g, n = g.res.length;
    if (n >= PITCHES) { this.finish(); return; }
    // The machine winds up for a slightly different time each pitch.
    const p = makePitch(this.speed, this.mix, this.rand), release = performance.now() / 1000 + 1.35 + this.rand() * 0.8;
    Object.assign(g, { phase: 'pitch', p, release, arrive: release + p.T, swing: null, from: null, told: false, flight: null, end: 0, party: false });
    this.tail = []; this.party = null; this.ball.visible = this.bits.visible = false; this.zone.visible = true;
    this._home(); // cut back to the box
    this.root.classList.remove('hr');
    this.call.className = 'bat3d-call'; this.call.textContent = this.far.textContent = '';
    this.why.hidden = n > 0;
    if (!n) this.why.textContent = tt('cue');
    [...this.pips.children].forEach((e, i) => e.classList.toggle('now', i === n));
    const { hr, hits } = battingTally(g.res);
    this.hall.screen(tt('nth', { i: n + 1 }), `HR ${hr} · H ${hits}`);
    this.me.calm();
  }
  // t: when (seconds, on the clock of performance.now()); a: where on the
  // plate's plane, or null (a key with no mouse about: near the ball).
  swing(t, a) {
    const g = this.g;
    if (!g) return;
    if (g.phase === 'flight' && t > g.skip) { this.nextPitch(); return; }
    if (g.phase !== 'pitch' || g.swing || t < g.release) return;
    const u = (t - g.release) / g.p.T, b = V(...ballAt(g.p, Math.min(u, 1))), seen = b.clone(), to = V(...g.p.to);
    // Judge against where the ball looks to be now or where it crosses the
    // plate, whichever is nearer to the tap: both feel like "I hit the ball".
    if (b.z < 0) { const d = b.sub(this.cam.position); seen.copy(this.cam.position).addScaledVector(d, -this.cam.position.z / d.z); }
    a ||= to.clone().add(V((this.rand() - 0.5) * 0.2, (this.rand() - 0.5) * 0.16, 0));
    const line = to.sub(seen), k = Math.min(1, Math.max(0, a.clone().sub(seen).dot(line) / (line.lengthSq() || 1))), near = seen.addScaledVector(line, k);
    g.swing = { at: t, hitAt: t + LIFT, s: strike(t - g.arrive, a.x - near.x, a.y - near.y, this.rand), dy: a.y - near.y, a };
    this.sound.whoosh();
  }
  contact(now) {
    const g = this.g, s = g.swing.s;
    g.swing.done = true;
    if (s.miss) return;
    const from = ballAt(g.p, Math.min((g.swing.hitAt - g.release) / g.p.T, 1.007)), flight = fly(s, [from[0], Math.max(0.3, from[1]), from[2]]), kind = call(flight);
    this.why.hidden = true;
    Object.assign(g, { phase: 'flight', from, flight, kind, far: distance(kind, s, this.rand), start: now + (this.calm ? 0 : 0.05 + s.q * 0.09), clock: 0, skip: now + 1.3 });
    this.shake = this.calm ? 0 : 0.02 + s.q * 0.05; this.tail = []; this.zone.visible = false;
    if (kind === 'foul') this.sound.tick(); else this.sound.crack(s.q);
    if (kind === 'homerun' || s.q > 0.75) this.sound.roar(0.1, 4);
    navigator.vibrate?.(kind === 'homerun' ? [35, 30, 70] : kind === 'foul' ? 12 : 35);
  }
  tell(kind, far) {
    const g = this.g, s = g.swing?.s, ms = s ? Math.round(s.e * 1000) : null, n = Math.abs(ms), w = this.why;
    this.pips.children[g.res.length].className = kind;
    g.res.push(kind); g.log.push({ kind, far, ms, spot: g.flight?.spot });
    const word = kind === 'strike' ? (s ? 'miss' : 'strike') : kind === 'weak' ? (s.launch > 12 ? 'pop' : 'ground') : kind;
    this.root.classList.toggle('hr', kind === 'homerun');
    this.call.textContent = tt(word); this.call.className = 'bat3d-call go ' + kind;
    this.far.textContent = far ? tt('metres', { m: far }) : '';
    w.hidden = false;
    this.onResult?.(kind === 'weak' ? 'out' : kind);
    if (!s) { w.textContent = tt('watched'); return; }
    const time = n <= 25 ? tt('perfect') : tt(ms < 0 ? 'early' : 'late', { ms: n }), place = tt(s.miss === 'place' ? 'wide' : g.swing.dy > 0.06 ? 'over' : g.swing.dy < -0.07 ? 'under' : 'middle');
    const bar = el('div', 'bat3d-gauge'), at = el('b'), ends = el('div', 'bat3d-ends');
    at.style.left = Math.max(0, Math.min(100, 50 + (ms / 140) * 50)) + '%'; bar.append(at);
    ends.append(el('span', null, tt('soon')), el('span', null, tt('slow')));
    w.replaceChildren(el('div', null, s.miss && s.miss !== 'place' ? time : `${time} · ${place}`), bar, ends);
  }
  finish() {
    const g = this.g, tally = battingTally(g.res), { hr, hits } = tally;
    this.g = null;
    this.ball.visible = this.bits.visible = false; this.party = null; this.pips.hidden = this.why.hidden = true;
    this.root.classList.remove('hr'); this.call.className = 'bat3d-call'; this.call.textContent = this.far.textContent = '';
    this.me.calm(); this._home();
    xpPlay('batting');
    const rec = saveRecord(this.store, 'batting', tally, this.speed) && hits > 0, far = Math.max(0, ...g.log.map((l) => l.far || 0));
    this.hall.screen(`HR ${hr} · H ${hits}`, far ? tt('metres', { m: far }) : '');
    const ms = g.log.filter((l) => l.ms != null && Math.abs(l.ms) < 200).map((l) => l.ms), av = ms.length ? Math.round(ms.reduce((a, c) => a + c, 0) / ms.length) : null;
    const sum = el('div', 'bat3d-sum');
    for (const [n, k] of [[hr, 'runs'], [hits, 'hits'], [tt('metres', { m: far }), 'far']]) { const d = el('div', null); d.append(el('strong', null, n), tt(k)); sum.append(d); }
    const end = el('div', 'bat3d-end'); end.append(this._map(g.log), el('p', null, av == null ? tt('watched') : Math.abs(av) < 12 ? tt('avgOk') : tt(av < 0 ? 'avgEarly' : 'avgLate', { ms: Math.abs(av) })));
    const two = el('div', 'bat3d-two'), change = el('button', 'bat3d-pick', tt('change')), again = el('button', 'bat3d-go', tt('again'));
    change.onclick = () => this.menu(); again.onclick = () => this.play();
    two.append(change, again);
    this.card.replaceChildren(el('h3', null, rec ? tt('record', { s: tt('speed', { n: this.speed }) }) : tt(hr >= 5 ? 'king' : hits >= 5 ? 'nice' : 'warm')), sum, end, two);
    this.card.hidden = false;
  }
  // Where the round's balls landed on the back net.
  _map(log) {
    const cv = el('canvas', 'bat3d-map'), c = cv.getContext('2d'), X = (x) => 128 + x * 15.5, Y = (y) => 206 - y * 23;
    cv.width = 256; cv.height = 224; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', tt('landed'));
    c.fillStyle = '#dfe8f2'; c.fillRect(8, 16, 240, 190);
    c.fillStyle = '#e3262f'; c.fillRect(X(-2.7), Y(6.1), 84, 62);
    c.fillStyle = '#ffd21f'; c.font = '900 34px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('HR', 128, Y(4.25));
    c.strokeStyle = '#14213d'; c.lineWidth = 3;
    for (const { kind, spot } of log) {
      if (!spot) continue;
      c.fillStyle = { homerun: '#ffd21f', hit: '#3ddc6a' }[kind] || '#8193b3';
      c.beginPath(); c.arc(Math.max(14, Math.min(242, X(spot[0]))), Math.max(22, Math.min(200, Y(spot[1]))), 8, 0, 7); c.fill(); c.stroke();
    }
    return cv;
  }

  // ---- every frame ----
  frame(now) {
    const gap = now - this.last, dt = Math.min(0.05, Math.max(0, gap));
    this.last = now;
    if (gap > 0.4 && this.g?.phase === 'pitch' && now > this.g.release - 0.3 && !this.g.end) this.nextPitch(); // the page slept: throw it again
    this.spot.visible = this.closing.visible = this.shade.visible = this.aim.visible = false;
    if (this.g?.phase === 'pitch') this._pitch(now, dt);
    if (this.g?.phase === 'flight') this._flight(now, dt);
    if (this.g?.end && now > this.g.end) this.nextPitch();
    const g = this.g, since = g ? now - g.release : -3; // seconds since the machine let go
    this._batters(now, dt, since);
    this._streak();
    if (this.party) this._confetti(dt);
    this.shake *= Math.exp(-dt * 11);
    this.cam.position.copy(this.camPos);
    if (this.shake > 0.001) this.cam.position.add(tmp.set((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake, 0));
    this.cam.lookAt(this.camLook);
    if (Math.abs(this.cam.fov - this.fov) > 0.01) { this.cam.fov = this.fov; this.cam.updateProjectionMatrix(); }
    if (this.mouse && g?.phase === 'pitch' && !g.swing) { const q = this.onPlate(...this.mouse); if (q) { this.aim.position.copy(q); this.aim.visible = true; } }
    this.hall.tick(now, dt, g ? since : 3);
  }
  _pitch(now, dt) {
    const g = this.g, { ball, spot, closing } = this;
    if (g.swing && !g.swing.done && now >= g.swing.hitAt) this.contact(now);
    if (g.phase === 'flight' || now < g.release) return;
    const u = (now - g.release) / g.p.T;
    ball.visible = u < 1.3;
    ball.position.fromArray(ballAt(g.p, u)); ball.rotation.x -= dt * 30;
    ball.scale.setScalar(1.25 + 0.9 * Math.max(0, 1 - u));
    if (this.ring && u < 1.02 && !g.swing) { // the ring closes on the spot; green = now
      spot.visible = closing.visible = true;
      spot.position.fromArray(g.p.to); closing.position.copy(spot.position);
      closing.scale.setScalar(0.09 + 0.42 * Math.max(0, 1 - u));
      const ok = Math.abs(now - g.arrive + FEEL.lead) < 0.05;
      for (const r of [spot, closing]) r.material.color.set(ok ? '#4dff7c' : '#ffd21f');
    }
    if (!g.end && now >= g.arrive + 0.2) { this.sound.mitt(); g.end = now + 1.5; this.tell('strike'); } // (a late tap can reach us a frame or two after it was made)
  }
  _flight(now, dt) {
    const g = this.g, f = g.flight, { ball, eye, camPos, camLook } = this, hr = g.kind === 'homerun';
    if (now > g.start) g.clock += dt * (hr && !this.calm ? (now - g.start < 0.25 ? 0.45 : 0.7) : 0.85);
    const i = Math.min(f.pts.length - 1, g.clock * 120), a = f.pts[i | 0], b = f.pts[Math.min(f.pts.length - 1, (i | 0) + 1)];
    ball.visible = true;
    ball.position.fromArray(a).lerp(tmp.fromArray(b), i % 1); ball.rotation.x += dt * 25;
    ball.scale.setScalar(Math.max(1.25, ball.position.distanceTo(this.cam.position) * 0.16)); // (never too small to follow)
    if (!g.told && g.clock >= f.at) this._land(now);
    // the camera walks a few steps after the ball; after a home run it turns
    // round to your character, cheering
    const past = Math.max(0, now - g.start);
    if (hr && g.told && now > g.end - 2.5) { if (!g.party) this._cheer(now); return; }
    const go = hr ? 1 : g.kind === 'hit' ? 0.55 : 0;
    tmp.set(eye.x * (1 - go) + f.spot[0] * 0.25 * go, eye.y + 1.1 * go, eye.z - 7.5 * go);
    camPos.lerp(tmp, 1 - Math.exp(-dt * 2.6 * ease(past / 0.5)));
    camLook.lerp(g.told ? aimAt.fromArray(f.spot) : ball.position, 1 - Math.exp(-dt * 7 * ease(past / 0.35)));
  }
  _land(now) {
    const g = this.g, f = g.flight, r = () => Math.random() - 0.5;
    g.told = true; g.skip = now + 0.5; g.end = now + { homerun: 3.9, hit: 1.9, weak: 1.6, foul: 1.4 }[g.kind];
    this.tell(g.kind, g.far);
    if (f.first === 'back') this.hall.bulge();
    if (g.kind === 'homerun') {
      this.sound.homerun(); this.sound.roar(0.2, 4);
      this.hall.hr(); this.hall.screen(tt('homerun'), tt('metres', { m: g.far }));
      this.party = Array.from({ length: BITS }, () => ({ p: V(f.spot[0] + r() * 5, f.spot[1] + r() * 2, f.spot[2] + 0.5), v: V(r() * 7, 1 + Math.random() * 5, 2 + Math.random() * 7), r: Math.random() * 6 }));
      this.bits.visible = true;
    } else if (g.kind === 'hit') { this.sound.thud(); this.hall.hit(); } else if (f.first !== 'floor') this.sound.thud();
  }
  _cheer(now) {
    const g = this.g, { x } = this.me.root.position, r = () => Math.random() - 0.5;
    g.party = true; this.why.hidden = true;
    this.party = Array.from({ length: BITS }, () => ({ p: V(x + r() * 3.4, 1.6 + Math.random() * 2.6, r() * 2.4), v: V(0, -0.4, 0), r: Math.random() * 6, slow: true }));
    this.me.update(now, 0, null, 0, true); this.me.ch.play('cheer');
    this.fov = this.wide - 6; this.camPos.set(x + 0.85, 1.05, -2.5); this.camLook.set(x + 0.05, 0.78, 0);
  }
  _batters(now, dt, since) {
    const g = this.g, w = g?.swing;
    let sw = null;
    if (w) {
      const t = g.phase !== 'flight' ? now - w.at : now < g.start ? LIFT : now - g.start + LIFT; // (held a moment as bat meets ball)
      sw = { t, to: w.s.miss ? w.a.clone().clamp(V(-0.35, 0.2, 0), V(0.4, 1.1, 0)) : V(...(g.from || ballAt(g.p, 1))) };
    }
    this.me.update(now, dt, sw, g?.phase === 'pitch' ? Math.min(1, Math.max(0, (since + 0.5) / 0.45)) : 0, !!g?.party);
    for (const o of this.others) {
      const t = ((now * 0.9 + (o.i ? 3.8 : 0)) % 4.4) - 1.4; // (in step with their machines: batting-hall.js tick)
      o.b.update(now, dt, t > 0.55 ? { t: (t - 0.55) / 0.9, to: tmp.set(o.x, 0.62, STEP) } : null, t > -0.4 ? 0.8 : 0);
    }
  }
  _streak() { // the ball's shadow, and the streak behind it
    const { ball, tail, trail, g } = this, flying = g?.phase === 'flight', s = ball.scale.x, p = ball.position;
    if (ball.visible) {
      this.shade.visible = p.y < 6; this.shade.position.set(p.x, 0.02, p.z); this.shade.scale.setScalar(0.06 * s + p.y * 0.012);
      if (!tail[0] || tail[0].distanceTo(p) > (flying ? 0.42 : 0.3)) { tail.unshift(p.clone()); if (tail.length > TRAIL) tail.pop(); }
    }
    for (let i = 0; i < TRAIL; i++) {
      const q = tail[i], k = ball.visible && q && !(g?.end && !flying) ? 0.045 * s * (1 - i / TRAIL) * (flying ? 0.85 : i < 7 ? 0.6 : 0) : 0;
      M.makeScale(k, k, k);
      if (q) M.setPosition(q);
      trail.setMatrixAt(i, M);
    }
    trail.material.color.set(flying && g.kind === 'homerun' ? '#ffd21f' : '#ffffff');
    trail.instanceMatrix.needsUpdate = true;
  }
  _confetti(dt) {
    this.party.forEach((b, i) => {
      if (!b.slow) { b.v.y -= 9 * dt; b.v.multiplyScalar(1 - dt * 1.1); }
      b.p.addScaledVector(b.v, dt); b.r += dt * 6;
      M.compose(b.p, Q.setFromEuler(E.set(b.r, b.r * 0.7, 0)), S.setScalar(b.slow ? 0.075 : 0.2));
      this.bits.setMatrixAt(i, M);
    });
    this.bits.instanceMatrix.needsUpdate = true;
  }
}
