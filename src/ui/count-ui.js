// The ten-second machine (초세기): a giant plushie sits on a trapdoor; stop the
// hidden clock at 10.00 and the floor opens (rules: core/count-game.js).
// It shares its cabinet, plushies, prize show and shelf with ui/claw3d-ui.js.
import { ClawSim } from '../core/claw3d.js';
import { CLAW_KINDS, RARE } from '../core/claw-kinds.js';
import { SHOWN, LIMIT, BIG, judge, clockText } from '../core/count-game.js';
import { getLanguage, localName } from '../core/i18n.js';
import { PLUSHIES, giantOf } from '../core/plushies.js';
import { buildMachine } from './claw3d-machine.js';
import { Claw3dUI, CLAW_TEXT } from './claw3d-ui.js';

export const COUNT_TEXT = {
  stop: { en: "STOP!", ko: "멈춰!", ja: "ストップ！", zh: "停！", es: "¡PARA!", fr: "STOP !", pt: "PARE!", id: "STOP!", th: "หยุด!", vi: "DỪNG!", ar: "قف!" },
  hint: { en: "Stop it at 10.00. The clock hides after 3 seconds!", ko: "10.00초에 멈춰요. 3초부터는 시계가 숨어요!", ja: "10.00秒で止めて。3秒から時計が隠れます！", zh: "在10.00秒停下。3秒后时钟会消失！", es: "Páralo en 10.00. ¡El reloj se oculta a los 3 segundos!", fr: "Arrête à 10.00. L’horloge se cache après 3 secondes !", pt: "Pare em 10.00. O relógio some após 3 segundos!", id: "Hentikan di 10.00. Jam hilang setelah 3 detik!", th: "หยุดที่ 10.00 นาฬิกาจะซ่อนหลัง 3 วินาที!", vi: "Dừng ở 10.00. Đồng hồ ẩn sau 3 giây!", ar: "أوقفه عند 10.00. تختفي الساعة بعد 3 ثوانٍ!" },
  count: { en: "Count in your head…", ko: "속으로 세는 중…", ja: "心の中で数えて…", zh: "在心里数…", es: "Cuenta en tu cabeza…", fr: "Compte dans ta tête…", pt: "Conte na cabeça…", id: "Hitung dalam hati…", th: "นับในใจ…", vi: "Đếm thầm trong đầu…", ar: "عُدّ في سرّك…" },
  early: { en: "{n}s too early!", ko: "{n}초 빨랐어요!", ja: "{n}秒早い！", zh: "早了{n}秒！", es: "¡{n} s antes!", fr: "{n} s trop tôt !", pt: "{n}s cedo demais!", id: "{n} dtk terlalu cepat!", th: "เร็วไป {n} วินาที!", vi: "Sớm {n} giây!", ar: "مبكر بـ {n} ث!" },
  late: { en: "{n}s too late!", ko: "{n}초 늦었어요!", ja: "{n}秒遅い！", zh: "晚了{n}秒！", es: "¡{n} s tarde!", fr: "{n} s trop tard !", pt: "{n}s tarde demais!", id: "{n} dtk terlambat!", th: "ช้าไป {n} วินาที!", vi: "Trễ {n} giây!", ar: "متأخر بـ {n} ث!" },
  before: { en: "Previous plushie", ko: "앞 인형", ja: "前のぬいぐるみ", zh: "上一个玩偶", es: "Peluche anterior", fr: "Peluche précédente", pt: "Pelúcia anterior", id: "Boneka sebelumnya", th: "ตัวก่อนหน้า", vi: "Con trước", ar: "الدمية السابقة" },
  next: { en: "Next plushie", ko: "다음 인형", ja: "次のぬいぐるみ", zh: "下一个玩偶", es: "Peluche siguiente", fr: "Peluche suivante", pt: "Próxima pelúcia", id: "Boneka berikutnya", th: "ตัวถัดไป", vi: "Con tiếp theo", ar: "الدمية التالية" },
  sold: { en: "See you\ntomorrow", ko: "내일\n또 와요", ja: "また\n明日", zh: "明天\n再来", es: "Hasta\nmañana", fr: "À\ndemain", pt: "Até\namanhã", id: "Sampai\nbesok", th: "พรุ่งนี้\nมาใหม่", vi: "Hẹn\nngày mai", ar: "أراك\nغدًا" },
  one: { en: "One giant plushie a day! Come back tomorrow.", ko: "왕인형은 하루에 하나예요. 내일 또 와요!", ja: "でかぬいぐるみは1日1個。また明日！", zh: "巨型玩偶每天一个。明天再来！", es: "¡Un peluche gigante al día! Vuelve mañana.", fr: "Une peluche géante par jour ! Reviens demain.", pt: "Uma pelúcia gigante por dia! Volte amanhã.", id: "Satu boneka raksasa per hari! Kembali besok.", th: "ตุ๊กตายักษ์วันละตัว พรุ่งนี้มาใหม่นะ!", vi: "Mỗi ngày một thú bông khổng lồ! Mai quay lại nhé.", ar: "دمية عملاقة واحدة يوميًا! عد غدًا." },
};
const say = (table, k, n = '') => localName(table[k], getLanguage()).replace('{n}', n);
const KINDS = Object.keys(CLAW_KINDS).filter((k) => k !== RARE); // (the rare one is only for the claw)
const GIANTS = Object.fromEntries(KINDS.map((k) => [k, { ...CLAW_KINDS[k], balls: CLAW_KINDS[k].balls.map((b) => b.map((v) => v * BIG)), mass: 4 }]));

export class CountUI extends Claw3dUI {
  // sold(): today's giant is won already.
  constructor(opts) { super({ cost: 3000, ...opts }); this.pick = 0; this.sold = opts.sold; }

  _world() {
    this.machine = buildMachine(this.scene, this.lowSpec, { count: true });
    this.sim = new ClawSim({ kinds: GIANTS, rand: this.rand, chute: false });
    this.phase = 'idle'; // idle run open
    this.door = 0;
    this._put();
  }
  _put() {
    this.sim.bodies.length = 0; this.sim.trap = false;
    this.sim.add(KINDS[this.pick], 0, 3.4, 0, [0, 0, 0, 1]);
  }
  _page() {
    super._page();
    this.root.classList.add('cw-count');
    this.pad.hidden = this.sideBtn.hidden = true;
    this.tip?.remove(); this.tip = null; // (nothing to line up here)
    const arrows = this.arrows = document.createElement('div');
    arrows.className = 'cw-pick';
    for (const [d, t, k] of [[-1, '◀', 'before'], [1, '▶', 'next']]) {
      const b = document.createElement('button');
      b.textContent = t; b.setAttribute('aria-label', say(COUNT_TEXT, k));
      b.onclick = () => this.choose(d);
      arrows.append(b);
    }
    this.pad.before(arrows);
  }
  choose(d) { if (this.phase !== 'idle') return; this.pick = (this.pick + d + KINDS.length) % KINDS.length; this._put(); this.sound.drop(); }
  // (closed while it falls: it is yours all the same)
  close() { if (this.gl && this.phase === 'open' && !this.won.length) { this.won.push(KINDS[this.pick]); this.onWin?.(KINDS[this.pick]); } this.root.classList.remove('cw-count'); super.close(); }
  turn() {}
  refill() {}
  shelf() { if (this.phase === 'idle') { const p = this.sim.phase; this.sim.phase = 'idle'; super.shelf(); this.sim.phase = p; } }

  _mode() {
    super._mode();
    const run = this.phase === 'run';
    this.big.textContent = run ? say(COUNT_TEXT, 'stop') : say(CLAW_TEXT, this.played ? 'again' : 'start', this.cost.toLocaleString('en-US'));
    this.big.classList.toggle('pay', !run);
    const sold = !run && !!this.sold?.();
    if (sold) this.big.textContent = say(COUNT_TEXT, 'sold');
    this.big.disabled = this.phase === 'open' || sold;
    this.mixBtn.hidden = this.sideBtn.hidden = this.time.hidden = true;
    this.arrows.style.visibility = this.phase === 'idle' ? '' : 'hidden';
    this.swapBtn.hidden = this.phase !== 'idle' || !this.swap;
  }

  _paying() { return this.card.hidden && this.phase === 'idle'; }

  push() {
    const now = performance.now();
    if (!this.card.hidden) { this._shut(); return; }
    if (this.phase === 'idle') {
      if (this.sold?.()) return;
      if (now - (this.stopAt || -1e9) < 500 || !this.pay(this.cost)) return; // (a double tap on STOP must not start again)
      this.played = true; this.won = [];
      this.phase = 'run'; this.from = now; this.beat = 0;
      this.pressAt = now;
      this.sound.coin(); this.tell(say(COUNT_TEXT, 'hint'));
      this._mode();
    } else if (this.phase === 'run' && now - this.from > 300) this._stop((now - this.from) / 1000);
  }
  _stop(t) {
    const r = judge(t);
    this.stopAt = this.pressAt = performance.now();
    this.machine.clock(t.toFixed(2), r.win ? '#36ff7c' : r.near ? '#ffe100' : '#ff4646');
    this.sound.shut();
    if (r.win) { this.phase = 'open'; this.sim.trap = true; this.tell(t.toFixed(2) + '!', true); this.sound.lift(); } else {
      this.phase = 'idle';
      this.tell(say(COUNT_TEXT, r.side, r.gap.toFixed(2)), true);
      this.sound.lost(); this._bump(3.2);
    }
    this._mode();
  }
  // A thump under it, so it wobbles.
  _bump(v) { for (const b of this.sim.bodies) for (let i = 0; i < b.v.length; i += 3) { b.v[i + 1] += v; b.v[i] += v * 0.12 * (b.rest[i + 1] > 0 ? 1 : 0); } }

  frame(now) {
    if (this.phase === 'run') {
      const t = (performance.now() - this.from) / 1000;
      this.machine.clock(clockText(t), t > SHOWN ? '#ff2f8e' : '#19e6ff');
      // (it beats only while the clock shows: later it would count for you)
      if (t <= SHOWN + 0.01 && Math.floor(t) > this.beat) { this.beat = Math.floor(t); this.sound.tick(); this._bump(2.4); if (this.beat === SHOWN) this.tell(say(COUNT_TEXT, 'count')); }
      if (t >= LIMIT) this._stop(LIMIT);
    } else if (!this.played) this.machine.clock('10.00', '#ffe100');
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.door += ((this.phase === 'open' ? 1 : 0) - this.door) * Math.min(1, dt * 14);
    this.machine.drop(this.door);
    super.frame(now);
  }
  _event(e) {
    if (e.type === 'win') { super._event(e); this.showing.big = 1.3; }
  }
  _shut() {
    super._shut();
    if (this.phase === 'open') { this.phase = 'idle'; this._put(); this._mode(); if (this.sold?.()) this.tell(say(COUNT_TEXT, 'one')); }
  }
  _name(kind) { return PLUSHIES[giantOf(kind)].name; }
  _size() { return BIG; }
  _busy() { return false; }
}
