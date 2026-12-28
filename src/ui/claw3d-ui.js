// The claw machine in 3D: a real little world of soft plushies (core/claw3d.js)
// that you look into from the front or, for the depth, from the side. Move the
// claw, press the button; press again on the way down to shut it early.
// Nobody rolls dice: what the fingers hold is what you get.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ClawSim, PIT } from '../core/claw3d.js';
import { CLAW_KINDS, RARE, FULL, fill } from '../core/claw-kinds.js';
import { createStock, waitText } from '../core/claw-stock.js';
import { PLUSHIES } from '../core/plushies.js';
import { buildMachine } from './claw3d-machine.js';
import { makePlushies } from './claw3d-models.js';
import { clawSound } from './claw3d-sound.js';
import { getLanguage, localName } from '../core/i18n.js';
import './claw3d.css';

export const CLAW_TEXT = {
  start: { en: "Play\n₩{n}", ko: "한 판\n₩{n}", ja: "1回\n₩{n}", zh: "玩一次\n₩{n}", es: "Jugar\n₩{n}", fr: "Jouer\n₩{n}", pt: "Jogar\n₩{n}", id: "Main\n₩{n}", th: "เล่น\n₩{n}", vi: "Chơi\n₩{n}", ar: "العب\n₩{n}" },
  again: { en: "One more\n₩{n}", ko: "한 판 더\n₩{n}", ja: "もう1回\n₩{n}", zh: "再来一次\n₩{n}", es: "Otra vez\n₩{n}", fr: "Encore\n₩{n}", pt: "De novo\n₩{n}", id: "Lagi\n₩{n}", th: "อีกครั้ง\n₩{n}", vi: "Lần nữa\n₩{n}", ar: "مرة أخرى\n₩{n}" },
  drop: { en: "DROP", ko: "내리기", ja: "落とす", zh: "放下", es: "BAJAR", fr: "LÂCHER", pt: "DESCER", id: "TURUN", th: "ปล่อยลง", vi: "THẢ", ar: "أنزل" },
  grab: { en: "GRAB!", ko: "잡기!", ja: "つかむ！", zh: "抓！", es: "¡AGARRA!", fr: "ATTRAPE !", pt: "PEGA!", id: "AMBIL!", th: "คีบ!", vi: "GẮP!", ar: "أمسك!" },
  side: { en: "Side view", ko: "옆에서 보기", ja: "横から見る", zh: "从侧面看", es: "De lado", fr: "De côté", pt: "De lado", id: "Dari samping", th: "ดูด้านข้าง", vi: "Nhìn bên", ar: "من الجانب" },
  drag: { en: "Drag to look around", ko: "화면을 끌면 돌려 볼 수 있어요", ja: "ドラッグで見回せます", zh: "拖动画面可以转着看", es: "Arrastra para mirar", fr: "Glisse pour regarder", pt: "Arraste para olhar", id: "Geser untuk melihat", th: "ลากเพื่อหมุนดู", vi: "Kéo để nhìn quanh", ar: "اسحب لتنظر حولك" },
  front: { en: "Front view", ko: "앞에서 보기", ja: "正面から見る", zh: "从正面看", es: "De frente", fr: "De face", pt: "De frente", id: "Dari depan", th: "ดูด้านหน้า", vi: "Nhìn trước", ar: "من الأمام" },
  shelf: { en: "My plushies", ko: "뽑은 인형", ja: "取ったぬいぐるみ", zh: "抓到的玩偶", es: "Mis peluches", fr: "Mes peluches", pt: "Minhas pelúcias", id: "Boneka saya", th: "ตุ๊กตาของฉัน", vi: "Thú bông của tôi", ar: "دُماي" },
  mix: { en: "Mix up", ko: "섞기", ja: "まぜる", zh: "打乱", es: "Mezclar", fr: "Mélanger", pt: "Misturar", id: "Aduk", th: "คละใหม่", vi: "Xáo trộn", ar: "اخلط" },
  empty: { en: "New ones\nin {n}", ko: "{n} 뒤에\n채워요", ja: "{n}後に\n補充", zh: "{n}后\n补货", es: "Más en\n{n}", fr: "Retour\ndans {n}", pt: "Mais em\n{n}", id: "Isi lagi\n{n}", th: "เติมใน\n{n}", vi: "Thêm sau\n{n}", ar: "بعد\n{n}" },
  gone: { en: "All gone! New plushies come every hour.", ko: "다 뽑았어요! 1시간마다 새 인형이 와요.", ja: "全部取った！1時間ごとに補充されます。", zh: "全抓完啦！每小时补货一次。", es: "¡No queda nada! Llegan más cada hora.", fr: "Tout est parti ! De nouvelles arrivent chaque heure.", pt: "Acabou! Chegam novas a cada hora.", id: "Habis! Boneka baru datang tiap jam.", th: "หมดแล้ว! ตุ๊กตาใหม่มาทุกชั่วโมง", vi: "Hết rồi! Mỗi giờ có thú bông mới.", ar: "نفدت! تصل دمى جديدة كل ساعة." },
  hint: { en: "Move with the stick, then press DROP.", ko: "스틱으로 맞추고 내리기를 눌러요.", ja: "スティックで合わせて「落とす」を押してください。", zh: "用摇杆对准，再按“放下”。", es: "Mueve la palanca y pulsa BAJAR.", fr: "Vise avec le stick, puis appuie sur LÂCHER.", pt: "Mire com o controle e toque em DESCER.", id: "Arahkan dengan stik, lalu tekan TURUN.", th: "เล็งด้วยจอยแล้วกดปล่อยลง", vi: "Canh bằng cần rồi bấm THẢ.", ar: "حرّك العصا ثم اضغط أنزل." },
  early: { en: "Press again to grab right there!", ko: "한 번 더 누르면 그 높이에서 바로 잡아요!", ja: "もう一度押すとその高さでつかみます！", zh: "再按一次就在那里抓！", es: "¡Pulsa otra vez para agarrar ahí!", fr: "Appuie encore pour attraper là !", pt: "Toque de novo para pegar ali!", id: "Tekan lagi untuk mengambil di situ!", th: "กดอีกครั้งเพื่อคีบตรงนั้น!", vi: "Bấm lần nữa để gắp ngay đó!", ar: "اضغط مجددًا للإمساك هناك!" },
  held: { en: "Got it… hold on!", ko: "잡았다… 제발!", ja: "つかんだ…お願い！", zh: "抓住了…拜托！", es: "Lo tengo… ¡aguanta!", fr: "Je l’ai… tiens bon !", pt: "Peguei… segura!", id: "Dapat… tahan!", th: "ได้แล้ว… อย่าหลุดนะ!", vi: "Được rồi… giữ chắc!", ar: "أمسكته… اثبت!" },
  lost: { en: "Aah, so close!", ko: "아악, 아깝다!", ja: "ああ、惜しい！", zh: "啊，太可惜了！", es: "¡Uy, casi!", fr: "Oh, presque !", pt: "Ah, quase!", id: "Aah, hampir!", th: "โอ๊ย เกือบแล้ว!", vi: "Ôi, suýt nữa!", ar: "آه، كدت!" },
  miss: { en: "Nothing this time!", ko: "빈손이다! 다시!", ja: "空っぽ！もう一度！", zh: "空的！再来！", es: "¡Nada esta vez!", fr: "Rien cette fois !", pt: "Nada desta vez!", id: "Kosong kali ini!", th: "รอบนี้ไม่ได้อะไร!", vi: "Lần này trượt rồi!", ar: "لا شيء هذه المرة!" },
  won: { en: "You got it!", ko: "뽑았다!", ja: "ゲット！", zh: "抓到了！", es: "¡Lo lograste!", fr: "Gagné !", pt: "Conseguiu!", id: "Dapat!", th: "ได้แล้ว!", vi: "Trúng rồi!", ar: "ربحت!" },
  rare: { en: "RARE!", ko: "희귀 인형!", ja: "レア！", zh: "稀有！", es: "¡RARO!", fr: "RARE !", pt: "RARO!", id: "LANGKA!", th: "หายาก!", vi: "HIẾM!", ar: "نادر!" },
  none: { en: "Nothing yet. Go get one!", ko: "아직 없어요. 하나 뽑아 봐요!", ja: "まだありません。取ってみて！", zh: "还没有。去抓一个吧！", es: "Aún nada. ¡Consigue uno!", fr: "Rien encore. À toi !", pt: "Nada ainda. Pegue uma!", id: "Belum ada. Ayo ambil satu!", th: "ยังไม่มีเลย ไปคีบกัน!", vi: "Chưa có gì. Gắp một con đi!", ar: "لا شيء بعد. اربح واحدة!" },
  keep: { en: "Take it!", ko: "챙기기!", ja: "もらう！", zh: "收下！", es: "¡Quedármelo!", fr: "Je prends !", pt: "Pegar!", id: "Ambil!", th: "เก็บไว้!", vi: "Nhận!", ar: "خذها!" },
  home: { en: "It is in your bag. Put it in your home with Decorate.", ko: "가방에 넣었어요. 집에서 꾸미기로 놓을 수 있어요.", ja: "バッグに入れました。家の「模様替え」で置けます。", zh: "已放进背包。在家里点“装饰”就能摆放。", es: "Está en tu bolsa. Ponlo en casa con Decorar.", fr: "C’est dans ton sac. Place-le chez toi avec Décorer.", pt: "Está na sua bolsa. Coloque em casa com Decorar.", id: "Ada di tasmu. Pajang di rumah lewat Dekorasi.", th: "อยู่ในกระเป๋าแล้ว นำไปวางที่บ้านด้วยการตกแต่ง", vi: "Đã vào túi. Đặt ở nhà bằng Trang trí.", ar: "إنها في حقيبتك. ضعها في منزلك عبر التزيين." },
  poor: { en: "You need ₩{n}.", ko: "₩{n}이 필요해요.", ja: "₩{n}が必要です。", zh: "需要₩{n}。", es: "Necesitas ₩{n}.", fr: "Il te faut ₩{n}.", pt: "Você precisa de ₩{n}.", id: "Kamu butuh ₩{n}.", th: "ต้องใช้ ₩{n}", vi: "Bạn cần ₩{n}.", ar: "تحتاج إلى ₩{n}." },
  close: { en: "Close", ko: "닫기", ja: "閉じる", zh: "关闭", es: "Cerrar", fr: "Fermer", pt: "Fechar", id: "Tutup", th: "ปิด", vi: "Đóng", ar: "إغلاق" },
};
const L = (o) => localName(o, getLanguage());
const tt = (k, { n = '' } = {}) => L(CLAW_TEXT[k]).replace('{n}', n);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };

export class Claw3dUI {
  // pay(cost): true if a round may start; onWin(kind); have(): { kind: count }.
  // swap: { label, run() }: a button to the other machine. rare: this machine has the rare one.
  // stock: { key, storage, every }: where what is left in it is kept (core/claw-stock.js).
  constructor({ root, cost = 1000, pay = () => true, onWin, have, onClose, swap, sfx, rare = true, stock = {}, lowSpec = false, rand = Math.random }) {
    Object.assign(this, { root, cost, pay, onWin, have, onClose, swap, rare, lowSpec, rand });
    this.stock = createStock({ key: 'claw', ...stock, full: () => this._full() });
    this.pocket = false; // (the game: say where the prize went)
    this.sound = clawSound(sfx);
    this.keys = new Set();
  }
  get open() { return !!this.gl; }

  show() {
    if (this.gl) return;
    this._page();
    const gl = this.gl = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true });
    this.ratio = Math.min(this.lowSpec ? 1.25 : 2, window.devicePixelRatio || 1);
    gl.setPixelRatio(this.ratio);
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.enabled = !this.lowSpec;
    gl.autoClear = false;
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#1b0647');
    s.fog = new THREE.Fog('#1b0647', 34, 75);
    const pm = new THREE.PMREMGenerator(gl), room = new RoomEnvironment();
    s.environment = this.env = pm.fromScene(room, 0.03).texture;
    s.environmentIntensity = 0.38;
    room.dispose(); pm.dispose();
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
    this.toys = makePlushies(this.lowSpec);
    this.meshes = new Map();
    this._world();
    this._stage();
    this.yaw = this.wantYaw = 0; this.pitch = this.wantPitch = 0.2; this.zoom = 1; this.look = new THREE.Vector3(0, 2.6, 0);
    this.stick = { x: 0, y: 0 };
    this.slow = 0; this.frames = 0;
    this.last = performance.now();
    addEventListener('keydown', this._key, true); addEventListener('keyup', this._key, true); addEventListener('blur', this._blur);
    this._mode();
    const loop = (now) => { this.raf = requestAnimationFrame(loop); this.frame(now); };
    this.raf = requestAnimationFrame(loop);
  }

  _world() {
    this.machine = buildMachine(this.scene, this.lowSpec);
    this.sim = new ClawSim({ kinds: CLAW_KINDS, rand: this.rand });
    this._put();
  }
  _full() { return this.rare ? [...fill(FULL - 1, this.rand), RARE] : fill(FULL, this.rand); }
  // What is left, dropped in afresh.
  _put() { this.slot = this.stock.slot(); this.sim.bodies.length = 0; this.sim.pour(this.stock.list(), 2.5); }

  close() {
    if (!this.gl) return;
    cancelAnimationFrame(this.raf);
    removeEventListener('keydown', this._key, true); removeEventListener('keyup', this._key, true); removeEventListener('blur', this._blur);
    this.sound.stop();
    const drop = (o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } o.skeleton?.dispose(); };
    this.scene.traverse(drop); this.party.traverse(drop); this.back.traverse(drop);
    this.toys.dispose(); this.env.dispose(); this.machine.lamp.shadow.map?.dispose();
    this.gl.dispose(); this.gl.forceContextLoss(); // (a browser keeps only so many 3D pictures alive)
    this.gl = null; this.keys.clear();
    this.root.replaceChildren(); this.root.hidden = true;
    this.onClose?.();
  }

  // ---- the page over the picture ----
  _page() {
    const r = this.root;
    r.hidden = false; r.classList.add('cw');
    this.cv = el('canvas', 'cw-view');
    this.time = el('div', 'cw-time'); this.time.hidden = true;
    this.say = el('div', 'cw-say');
    const x = el('button', 'cw-x', '✕'); x.setAttribute('aria-label', tt('close')); x.onclick = () => this.close();
    x.hidden = !this.onClose;
    this.sideBtn = el('button', 'cw-chip cw-side'); this.sideBtn.onclick = () => this.turn();
    this.shelfBtn = el('button', 'cw-chip'); this.shelfBtn.onclick = () => this.shelf();
    const mix = this.mixBtn = el('button', 'cw-chip', tt('mix')); mix.onclick = () => this._put();
    const swap = this.swapBtn = el('button', 'cw-chip cw-swap', this.swap?.label); swap.hidden = !this.swap; swap.onclick = () => this.swap.run();
    const top = el('div', 'cw-top'); top.append(this.shelfBtn, swap, mix, x);
    this.pad = el('div', 'cw-pad'); this.knob = el('i'); this.pad.append(this.knob);
    this.big = el('button', 'cw-big');
    // Timing presses count the moment the finger lands. Paying waits for the
    // click: the game asks "spend it?" first and then plays that click again.
    let done = false;
    this.big.onpointerdown = (e) => { e.preventDefault(); done = !this._paying(); if (done) this.push(e.timeStamp); };
    this.big.onclick = (e) => { if (e.isTrusted && e.detail && done) { done = false; return; } this.push(); };
    const bar = el('div', 'cw-bar'); bar.append(this.pad, this.sideBtn, this.big);
    this.card = el('div', 'cw-card'); this.card.hidden = true;
    r.replaceChildren(this.cv, top, this.time, this.say, bar, this.card);
    // Once, until they do it: a finger showing that the picture can be dragged.
    let known = false;
    try { known = !!localStorage.getItem('mk.clawDrag'); } catch { /* private window */ }
    this.tip = null;
    if (!known) { this.tip = el('div', 'cw-drag'); this.tip.append(el('i', null, '👆'), el('span', null, tt('drag'))); this.cv.after(this.tip); }
    // the stick: anywhere on the pad, as far as the pad's edge
    const move = (e) => {
      const b = this.pad.getBoundingClientRect(), R = b.width / 2;
      let sx = (e.clientX - b.left - R) / (R * 0.7), sy = (e.clientY - b.top - R) / (R * 0.7);
      const l = Math.hypot(sx, sy);
      if (l > 1) { sx /= l; sy /= l; }
      this.pull = l < 0.15 ? { x: 0, y: 0 } : { x: sx, y: sy };
      this.knob.style.transform = `translate(${sx * R * 0.55}px, ${sy * R * 0.55}px)`;
    };
    const free = () => { this.pull = null; this.knob.style.transform = ''; };
    this.pad.onpointerdown = (e) => { this.pad.setPointerCapture(e.pointerId); move(e); };
    this.pad.onpointermove = (e) => { if (this.pull) move(e); };
    this.pad.onpointerup = this.pad.onpointercancel = this.pad.onlostpointercapture = free;
    // dragging the picture looks round the machine
    let from = null;
    this.cv.onpointerdown = (e) => { from = { x: e.clientX, y: e.clientY, yaw: this.wantYaw, pitch: this.wantPitch }; this.cv.setPointerCapture(e.pointerId); };
    this.cv.onpointermove = (e) => { if (!from) return; this.wantYaw = Math.max(-1.45, Math.min(1.45, from.yaw - (e.clientX - from.x) * 0.007)); this.wantPitch = Math.max(0.02, Math.min(0.45, from.pitch + (e.clientY - from.y) * 0.004)); this._sideText(); if (this.tip && Math.abs(e.clientX - from.x) + Math.abs(e.clientY - from.y) > 40) this._learned(); };
    this.cv.onpointerup = this.cv.onpointercancel = () => { from = null; };
  }
  // (caught before the game's own keys: your character stays where it is)
  _key = (e) => {
    if (e.target instanceof HTMLButtonElement && !this.root.contains(e.target)) return; // (the "spend it?" window's buttons)
    const down = e.type === 'keydown';
    if (KEYS[e.code]) { if (down) this.keys.add(e.code); else this.keys.delete(e.code); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.code !== 'Tab') e.stopImmediatePropagation();
    if (!down || e.repeat) return;
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); this.push(e.timeStamp); }
    if (e.code === 'KeyV') this.turn();
    if (e.code === 'Escape') { if (!this.card.hidden) this._shut(); else if (this.onClose) this.close(); }
  };
  _blur = () => { this.keys.clear(); this.pull = null; this.knob.style.transform = ''; };
  _learned() { this.tip.remove(); this.tip = null; try { localStorage.setItem('mk.clawDrag', '1'); } catch { /* shows again next time */ } }
  // (never from above: a real machine has a roof, Yozi 2026-12-28)
  turn() { [this.wantYaw, this.wantPitch] = Math.abs(this.wantYaw) > 0.6 ? [0, 0.2] : [1.35, 0.12]; this._sideText(); }
  _sideText() { this.sideBtn.textContent = tt(Math.abs(this.wantYaw) > 0.6 ? 'front' : 'side'); }
  tell(text, big = false) { this.say.textContent = text; this.say.classList.toggle('big', big); this.say.classList.remove('pop'); void this.say.offsetWidth; if (text) this.say.classList.add('pop'); }

  _mode() {
    const p = this.sim.phase, n = this.cost.toLocaleString('en-US');
    this.big.textContent = p === 'idle' ? tt(this.played ? 'again' : 'start', { n }) : p === 'down' ? tt('grab') : tt('drop');
    this.big.classList.toggle('pay', p === 'idle');
    this.big.disabled = !['idle', 'aim', 'down'].includes(p);
    this.time.hidden = p !== 'aim';
    if (this._idle() && !this._left()) this._empty();
    this.mixBtn.hidden = p !== 'idle'; this.swapBtn.hidden = p !== 'idle' || !this.swap;
    this.shelfBtn.textContent = tt('shelf') + ' ' + Object.values(this.have?.() || {}).reduce((a, b) => a + b, 0);
    this._sideText();
  }

  _idle() { return this.sim.phase === 'idle'; }
  _paying() { return this.card.hidden && this._idle(); }

  push() {
    if (!this.card.hidden) { this._shut(); return; }
    const s = this.sim;
    if (s.phase === 'idle') {
      if (!this._left() || !this.pay(this.cost)) return;
      s.start(); this.played = true; this.won = [];
      this.sound.coin(); this.tell(tt('hint'));
    } else {
      const d = s.press();
      if (d === 'down') { this.sound.drop(); this.tell(tt('early')); }
      if (d) this.pressAt = performance.now();
    }
    this._mode();
  }

  _left() { return this.stock.list().length; }
  // Between rounds: filled again when the hour strikes, and the wait shown while it is empty.
  _restock() {
    if (!this.card.hidden) return;
    if (this.slot !== this.stock.slot()) { this._put(); this.tell(''); this._mode(); } else if (!this._left()) this._empty();
  }
  _empty() {
    this.big.textContent = tt('empty', { n: waitText(this.stock.wait()) });
    this.big.disabled = true;
    if (!this.say.textContent) this.tell(tt('gone'));
  }

  // ---- each picture ----
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!dt || !this.gl) return;
    const s = this.sim, c = s.claw;
    let x = this.pull?.x || 0, y = this.pull?.y || 0;
    for (const k of this.keys) { x += KEYS[k][0]; y += KEYS[k][1]; }
    this.stick.x += (Math.max(-1, Math.min(1, x)) - this.stick.x) * Math.min(1, dt * 18);
    this.stick.y += (Math.max(-1, Math.min(1, y)) - this.stick.y) * Math.min(1, dt * 18);
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), was = s.phase, sec = Math.ceil(s.secondsLeft);
    if (this.card.hidden || s.phase !== 'aim') s.step(dt, { x: this.stick.x * cs + this.stick.y * sn, z: this.stick.y * cs - this.stick.x * sn });
    for (const e of s.events.splice(0)) this._event(e);
    if (s.phase !== was) this._mode();
    if (now - (this.checked || 0) > 500 && this._idle()) { this.checked = now; this._restock(); }
    if (s.phase === 'aim') { const n = Math.ceil(s.secondsLeft); this.time.textContent = n; this.time.classList.toggle('hurry', n <= 5); if (n !== sec && n <= 5) this.sound.tick(); }
    const v = Math.hypot(c.vx, c.vz) / 2.7;
    this.sound.motor(s.phase === 'down' || s.phase === 'up' ? 0.9 : v > 0.06 ? 0.35 + v * 0.4 : 0, s.phase === 'down' ? 0.85 : s.phase === 'up' ? 1.25 : 1);
    this._draw(now, dt);
    // slow phone: fewer dots first, then no shadows
    this.slow += (dt - this.slow) * 0.03;
    if (++this.frames > 90 && this.slow > 0.026 && !this.steady) {
      this.frames = 0;
      if (this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.5); this.gl.setPixelRatio(this.ratio); this.wide = 0; } else { this.machine.lamp.castShadow = false; this.steady = true; }
    }
  }

  _event(e) {
    if (e.type === 'shut') { this.sound.shut(); this.tell(''); }
    if (e.type === 'lift') { this.sound.lift(); this.tell(tt('held')); }
    if (e.type === 'lost') { this.lostAt = this.sim.t; }
    if (e.type === 'win') { this.won.push(e.kind); this.stock.take(this._stocked(e.kind)); this.onWin?.(e.kind); this.sound.win(); this.tell(''); this._prize(e.kind); }
    if (e.type === 'done') {
      if (!e.caught) { this.sound.lost(); this.tell(tt(e.lifted ? 'lost' : 'miss'), true); }
      this._mode();
    }
  }

  _draw(now, dt) {
    const s = this.sim, c = s.claw, cam = this.cam;
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (!w || !h) return;
    if (this.wide !== w || this.tall !== h) { this.wide = w; this.tall = h; this.gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const seen = new Set();
    for (const b of s.bodies) {
      let m = this.meshes.get(b.id);
      if (!m) { m = this.toys.mesh(b.kind); this.meshes.set(b.id, m); this.scene.add(m); }
      this.toys.pose(m, b, this._size()); seen.add(b.id);
    }
    for (const [id, m] of this.meshes) if (!seen.has(id)) { this.scene.remove(m); m.skeleton.dispose(); this.meshes.delete(id); }
    this.machine.draw(c, now, { stick: this.stick, down: now - (this.pressAt || -1e9) < 160, party: this.showing, yaw: this.yaw });
    // the camera: the whole box while aiming, close on the claw while it works
    const busy = this._busy(), k = 1 - Math.exp(-dt * 5), k2 = 1 - Math.exp(-dt * 2.6);
    this.yaw += (this.wantYaw - this.yaw) * k; this.pitch += (this.wantPitch - this.pitch) * k;
    this.zoom += ((busy ? 0.72 : 1) - this.zoom) * k2;
    const tall = cam.aspect < 0.85;
    this.look.x += ((busy ? c.x * 0.55 : 0) - this.look.x) * k2;
    this.look.y += ((busy ? Math.max(1.6, c.y - 1.7) : tall ? 2.5 : 3.55) - this.look.y) * k2;
    this.look.z += ((busy ? c.z * 0.55 : 0) - this.look.z) * k2;
    const half = Math.tan((cam.fov * Math.PI) / 360), far = Math.max((PIT.w / 2 + 0.75) / (half * cam.aspect), 5.35 / half) * this.zoom + PIT.d / 2;
    cam.position.set(this.look.x + Math.sin(this.yaw) * Math.cos(this.pitch) * far, this.look.y + Math.sin(this.pitch) * far, this.look.z + Math.cos(this.yaw) * Math.cos(this.pitch) * far);
    cam.lookAt(this.look);
    this.gl.clear();
    this.gl.render(this.scene, cam);
    if (this.showing) this._showOff(now, dt);
  }

  _name(kind) { return PLUSHIES[kind].name; }
  _stocked(kind) { return kind; }
  _size() { return 1; }
  _busy() { return ['down', 'shut', 'up', 'carry', 'open'].includes(this.sim.phase); }

  // ---- the prize, held up ----
  _stage() {
    const p = this.party = new THREE.Scene(), back = this.back = new THREE.Scene(); // (what is behind the prize goes on first)
    p.environment = this.env; p.environmentIntensity = 0.6;
    const l = new THREE.DirectionalLight('#ffffff', 1.5);
    l.position.set(-2, 4, 6);
    this.partyCam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    this.partyCam.position.set(0, 0.25, 9);
    this.veil = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: '#2a0070', transparent: true, opacity: 0.72, depthTest: false }));
    this.veil.position.z = -6; this.veil.renderOrder = -2;
    const n = 14, pos = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 0.5) / n) * Math.PI * 2; pos.push(0, 0, 0, Math.cos(a) * 16, Math.sin(a) * 16, 0, Math.cos(b) * 16, Math.sin(b) * 16, 0); }
    this.rays = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)), new THREE.MeshBasicMaterial({ color: '#ff2f8e', transparent: true, opacity: 0.55, depthTest: false }));
    this.rays.position.z = -4; this.rays.renderOrder = -1;
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 90);
    this.bits.frustumCulled = false;
    const col = new THREE.Color();
    for (let i = 0; i < 90; i++) this.bits.setColorAt(i, col.set(['#ffe100', '#ff2f8e', '#19e6ff', '#ffffff', '#36e06b'][i % 5]));
    p.add(l, this.bits);
    back.add(this.veil, this.rays);
  }
  _prize(kind) {
    if (this.showing) this.party.remove(this.showing.m);
    const m = this.toys.still(kind);
    this.party.add(m);
    this.showing = { m, kind, t: 0, seeds: Array.from({ length: 90 }, () => [Math.random() * 6.3, 2 + Math.random() * 4, 2 + Math.random() * 5, Math.random() * 9]) };
    const rare = CLAW_KINDS[kind].rare;
    const ok = el('button', 'cw-ok', tt('keep')); ok.onclick = () => this._shut();
    this.card.className = 'cw-card win' + (rare ? ' rare' : '');
    this.card.replaceChildren(el('b', null, tt(rare ? 'rare' : 'won')), el('span', null, L(this._name(kind))), ...(this.pocket ? [el('small', null, tt('home'))] : []), ok);
    this.card.hidden = false;
    this.root.classList.add('cw-hold');
  }
  _shut() {
    this.card.hidden = true;
    this.root.classList.remove('cw-hold');
    if (this.showing) { this.party.remove(this.showing.m); this.showing = null; }
    this._mode();
  }
  _showOff(now, dt) {
    const o = this.showing, cam = this.partyCam;
    o.t += dt;
    if (cam.aspect !== this.cam.aspect) { cam.aspect = this.cam.aspect; cam.position.z = cam.aspect < 0.8 ? 11.5 : 9; cam.updateProjectionMatrix(); }
    const k = Math.min(1, o.t / 0.5), back = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
    o.m.scale.setScalar(Math.max(0.01, back) * 1.15 * (o.big || 1));
    o.m.rotation.set(0, Math.sin(o.t * 1.5) * 0.55 + (1 - k) * 7, 0);
    o.m.position.set(0, -1.15 * (o.big || 1) + Math.abs(Math.sin(o.t * 3.4)) * 0.14, 0);
    this.rays.rotation.z = o.t * 0.25;
    const M = new THREE.Matrix4(), E = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    o.seeds.forEach(([a, sp, up, spin], i) => { const t = o.t % 3.4; v.set(Math.cos(a) * sp * t * 0.55, -1.5 + up * t * 1.25 - 2.6 * t * t, Math.sin(a) * 1.5); M.compose(v, q.setFromEuler(E.set(spin + t * 6, spin * 2 + t * 4, 0)), one); this.bits.setMatrixAt(i, M); });
    this.bits.instanceMatrix.needsUpdate = true;
    this.gl.clearDepth();
    this.gl.render(this.back, cam);
    this.gl.clearDepth();
    this.gl.render(this.party, cam);
  }

  // ---- what you have: a picture of each kind, dark until caught ----
  shelf() {
    if (this.sim.phase !== 'idle' && this.sim.phase !== 'aim') return;
    this.pics ||= this._pictures();
    const have = this.have?.() || {}, grid = el('div', 'cw-grid');
    for (const k of Object.keys(CLAW_KINDS)) {
      const n = have[k] || 0, f = el('figure', n ? '' : 'no'), im = el('img');
      im.src = this.pics[k]; im.alt = '';
      f.append(im, el('figcaption', null, n ? L(PLUSHIES[k].name) : '???'));
      if (n > 1) f.append(el('em', null, '×' + n));
      if (CLAW_KINDS[k].rare) f.classList.add('rare');
      grid.append(f);
    }
    const ok = el('button', 'cw-ok', tt('close')); ok.onclick = () => this._shut();
    this.card.className = 'cw-card shelf';
    this.card.replaceChildren(el('b', null, tt('shelf')), ...(Object.keys(have).length ? [] : [el('span', null, tt('none'))]), grid, ok);
    this.card.hidden = false;
    this.root.classList.add('cw-hold');
  }
  _pictures() {
    const N = 200, rt = new THREE.WebGLRenderTarget(N, N, { colorSpace: THREE.SRGBColorSpace, samples: 4 }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30), out = {}, buf = new Uint8Array(N * N * 4);
    s.environment = this.env; s.environmentIntensity = 0.7;
    const l = new THREE.DirectionalLight('#fff', 2.4); l.position.set(-2, 4, 6); s.add(l);
    cam.position.set(0, 1.3, 5.6); cam.lookAt(0, 0.98, 0);
    const c = el('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N);
    for (const k of Object.keys(CLAW_KINDS)) {
      const m = this.toys.still(k); m.rotation.y = -0.3; s.add(m);
      this.gl.setRenderTarget(rt); this.gl.setClearColor(0, 0); this.gl.clear(); this.gl.render(s, cam);
      this.gl.readRenderTargetPixels(rt, 0, 0, N, N, buf);
      // (upside down, and in plain light: a target is not made ready for the screen)
      for (let j = 0; j < N; j++) for (let i = 0; i < N * 4; i++) { const v = buf[(N - 1 - j) * N * 4 + i]; im.data[j * N * 4 + i] = v; }
      x.putImageData(im, 0, 0); out[k] = c.toDataURL(); s.remove(m);
    }
    this.gl.setRenderTarget(null); rt.dispose();
    return out;
  }
}
