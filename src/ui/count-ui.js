// The ten-second machine (초세기): a giant plushie sits on a trapdoor; stop the
// hidden clock at 10.00 and the floor opens (rules: core/count-game.js).
// It shares its cabinet, plushies, prize show and shelf with ui/claw3d-ui.js.
import { ClawSim } from '../core/claw3d.js';
import { CLAW_KINDS, RARE } from '../core/claw-kinds.js';
import { SHOWN, LIMIT, BIG, judge, clockText } from '../core/count-game.js';
import { getLanguage, localName } from '../core/i18n.js';
import { buildMachine } from './claw3d-machine.js';
import { Claw3dUI, CLAW_TEXT, PLUSH_NAMES } from './claw3d-ui.js';

export const COUNT_TEXT = {
  stop: { en: 'STOP!', ko: '멈춰!', ja: 'ストップ！', zh: '停！' },
  hint: { en: 'Stop it at 10.00. The clock hides after 3 seconds!', ko: '10.00초에 멈춰. 3초부터는 시계가 숨어!', ja: '10.00秒で止めて。3秒から時計が隠れる！', zh: '在10.00秒停下。3秒后时钟会消失！' },
  count: { en: 'Count in your head…', ko: '속으로 세는 중…', ja: '心の中で数えて…', zh: '在心里数…' },
  early: { en: '{n}s too early!', ko: '{n}초 빨랐다!', ja: '{n}秒早い！', zh: '早了{n}秒！' },
  late: { en: '{n}s too late!', ko: '{n}초 늦었다!', ja: '{n}秒遅い！', zh: '晚了{n}秒！' },
  giant: { en: 'Giant {n}', ko: '왕 {n}', ja: 'でか{n}', zh: '巨型{n}' },
  before: { en: 'Previous plushie', ko: '앞 인형', ja: '前のぬいぐるみ', zh: '上一个玩偶' },
  next: { en: 'Next plushie', ko: '다음 인형', ja: '次のぬいぐるみ', zh: '下一个玩偶' },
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
  close() { this.root.classList.remove('cw-count'); super.close(); }
  _view() { return [0, 0.2]; }
  turn() {}
  refill() {}
  shelf() { if (this.phase === 'idle') { const p = this.sim.phase; this.sim.phase = 'idle'; super.shelf(); this.sim.phase = p; } }

  _mode() {
    super._mode();
    const run = this.phase === 'run';
    this.big.textContent = run ? say(COUNT_TEXT, 'stop') : say(CLAW_TEXT, this.played ? 'again' : 'start', this.cost.toLocaleString('en-US'));
    this.big.classList.toggle('pay', !run);
    this.big.disabled = this.phase === 'open';
    this.mixBtn.hidden = this.sideBtn.hidden = this.time.hidden = true;
    this.arrows.style.visibility = this.phase === 'idle' ? '' : 'hidden';
    this.swapBtn.hidden = this.phase !== 'idle' || !this.swap;
  }

  push() {
    const now = performance.now();
    if (!this.card.hidden) { this._shut(); return; }
    if (this.phase === 'idle') {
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
    if (e.type === 'win') { super._event(e); this.card.querySelector('span').textContent = say(COUNT_TEXT, 'giant', localName(PLUSH_NAMES[e.kind], getLanguage())); this.showing.big = 1.3; }
  }
  _shut() {
    super._shut();
    if (this.phase === 'open') { this.phase = 'idle'; this._put(); this._mode(); }
  }
  _size() { return BIG; }
  _busy() { return false; }
}
