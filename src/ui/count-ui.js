// The ten-second machine (초세기): a giant plushie sits on a trapdoor; stop the
// clock at 10.00 and the floor opens (rules: core/count-game.js).
// It shares its cabinet, plushies, prize show and shelf with ui/claw3d-ui.js.
import { ClawSim } from '../core/claw3d.js';
import { CLAW_KINDS, RARE } from '../core/claw-kinds.js';
import { LIMIT, BIG, judge, clockText } from '../core/count-game.js';
import { getLanguage, localName } from '../core/i18n.js';
import { waitText } from '../core/claw-stock.js';
import { PLUSHIES, giantOf } from '../core/plushies.js';
import { buildMachine } from './claw3d-machine.js';
import { Claw3dUI, CLAW_TEXT } from './claw3d-ui.js';

export const COUNT_TEXT = {
  stop: { en: "STOP!", ko: "멈춰!", ja: "ストップ！", zh: "停！", es: "¡PARA!", fr: "STOP !", pt: "PARE!", id: "STOP!", th: "หยุด!", vi: "DỪNG!", ar: "قف!" },
  hint: { en: "Stop the clock at exactly 10.00!", ko: "딱 10.00초에 멈춰요!", ja: "ぴったり10.00秒で止めて！", zh: "正好在10.00秒停下！", es: "¡Para el reloj justo en 10.00!", fr: "Arrête l’horloge pile à 10.00 !", pt: "Pare o relógio exatamente em 10.00!", id: "Hentikan jam tepat di 10.00!", th: "หยุดนาฬิกาที่ 10.00 พอดี!", vi: "Dừng đồng hồ đúng 10.00!", ar: "أوقف الساعة عند 10.00 تمامًا!" },
  early: { en: "{n}s too early!", ko: "{n}초 빨랐어요!", ja: "{n}秒早い！", zh: "早了{n}秒！", es: "¡{n} s antes!", fr: "{n} s trop tôt !", pt: "{n}s cedo demais!", id: "{n} dtk terlalu cepat!", th: "เร็วไป {n} วินาที!", vi: "Sớm {n} giây!", ar: "مبكر بـ {n} ث!" },
  late: { en: "{n}s too late!", ko: "{n}초 늦었어요!", ja: "{n}秒遅い！", zh: "晚了{n}秒！", es: "¡{n} s tarde!", fr: "{n} s trop tard !", pt: "{n}s tarde demais!", id: "{n} dtk terlambat!", th: "ช้าไป {n} วินาที!", vi: "Trễ {n} giây!", ar: "متأخر بـ {n} ث!" },
  before: { en: "Previous plushie", ko: "앞 인형", ja: "前のぬいぐるみ", zh: "上一个玩偶", es: "Peluche anterior", fr: "Peluche précédente", pt: "Pelúcia anterior", id: "Boneka sebelumnya", th: "ตัวก่อนหน้า", vi: "Con trước", ar: "الدمية السابقة" },
  next: { en: "Next plushie", ko: "다음 인형", ja: "次のぬいぐるみ", zh: "下一个玩偶", es: "Peluche siguiente", fr: "Peluche suivante", pt: "Próxima pelúcia", id: "Boneka berikutnya", th: "ตัวถัดไป", vi: "Con tiếp theo", ar: "الدمية التالية" },
};
const say = (table, k, n = '') => localName(table[k], getLanguage()).replace('{n}', n);
const KINDS = Object.keys(CLAW_KINDS).filter((k) => k !== RARE); // (the rare one is only for the claw)
const GIANTS = Object.fromEntries(KINDS.map((k) => [k, { ...CLAW_KINDS[k], balls: CLAW_KINDS[k].balls.map((b) => b.map((v) => v * BIG)), mass: 4 }]));

export class CountUI extends Claw3dUI {
  constructor(opts) { super({ cost: 3000, ...opts }); this.pick = 0; }

  _world() {
    this.machine = buildMachine(this.scene, this.lowSpec, { count: true });
    this.sim = new ClawSim({ kinds: GIANTS, rand: this.rand, chute: false });
    this.phase = 'idle'; // idle run open
    this.door = 0;
    this._put();
  }
  // One giant at a time, whichever kind you pick.
  _full() { return ['giant']; }
  _stocked() { return 'giant'; }
  _put() {
    this.slot = this.stock.slot();
    this.sim.bodies.length = 0; this.sim.trap = false;
    if (this._left()) this.sim.add(KINDS[this.pick], 0, 3.4, 0, [0, 0, 0, 1]);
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
  choose(d) { if (this.phase !== 'idle' || !this._left()) return; this.pick = (this.pick + d + KINDS.length) % KINDS.length; this._put(); this.sound.drop(); }
  // (closed while it falls: it is yours all the same)
  close() { if (this.gl && this.phase === 'open' && !this.won.length) { this.won.push(KINDS[this.pick]); this.stock.take('giant'); this.onWin?.(KINDS[this.pick]); } this.root.classList.remove('cw-count'); super.close(); }
  turn() {}
  shelf() { if (this.phase === 'idle') { const p = this.sim.phase; this.sim.phase = 'idle'; super.shelf(); this.sim.phase = p; } }

  _mode() {
    super._mode();
    const run = this.phase === 'run';
    this.big.textContent = run ? say(COUNT_TEXT, 'stop') : say(CLAW_TEXT, this.played ? 'again' : 'start', this.cost.toLocaleString('en-US'));
    this.big.classList.toggle('pay', !run);
    this.big.disabled = this.phase === 'open';
    if (this.phase === 'idle' && !this._left()) this._empty();
    this.mixBtn.hidden = this.sideBtn.hidden = this.time.hidden = true;
    this.arrows.style.visibility = this.phase === 'idle' && this._left() ? '' : 'hidden';
    this.swapBtn.hidden = this.phase !== 'idle' || !this.swap;
  }

  _idle() { return this.phase === 'idle'; }
  _empty() { super._empty(); this.machine.clock(waitText(this.stock.wait()), '#19e6ff'); }

  // at: when the finger landed (a hundredth counts here, and a busy phone hands the tap over later than that).
  push(at) {
    const late = performance.now(), now = late - at >= 0 && late - at < 250 ? at : late;
    if (!this.card.hidden) { this._shut(); return; }
    if (this.phase === 'idle') {
      if (now - (this.stopAt || -1e9) < 500 || !this._left() || !this.pay(this.cost)) return; // (a double tap on STOP must not start again)
      this.played = true; this.won = [];
      this.phase = 'run'; this.from = now;
      this.pressAt = now;
      this.sound.coin(); this.tell(say(COUNT_TEXT, 'hint'));
      this._mode();
    } else if (this.phase === 'run' && now - this.from > 300) this._stop((now - this.from) / 1000);
  }
  _stop(t) {
    const r = judge(t);
    this.stopAt = this.pressAt = performance.now();
    this.machine.clock(clockText(t), r.win ? '#36ff7c' : r.near ? '#ffe100' : '#ff4646');
    this.sound.shut();
    if (r.win) { this.phase = 'open'; this.sim.trap = true; this.tell(clockText(t) + '!', true); this.sound.lift(); } else {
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
      this.machine.clock(clockText(t), t > 9 ? '#ffe100' : '#19e6ff');
      // (no tick or wobble each second: following the beat made it easy, Yozi 2026-12-28)
      if (t >= LIMIT) this._stop(LIMIT);
    } else if (!this.played && this._left()) this.machine.clock('10.00', '#ffe100');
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
    if (this.phase === 'open') { this.phase = 'idle'; this._put(); this._mode(); }
  }
  _name(kind) { return PLUSHIES[giantOf(kind)].name; }
  _size() { return BIG; }
  _busy() { return false; }
}
