// The other prize machines, in the claw machine's cabinet with its plushies,
// prize show and shelf (ui/claw3d-ui.js): bars (core/bars-sim.js), stack
// (core/stack-sim.js), push (core/push-sim.js) and cut (core/thread-sim.js).
import { CLAW_KINDS, fill } from '../core/claw-kinds.js';
import { BarsSim, MID, midKinds, boxKinds, inBox, isBox } from '../core/bars-sim.js';
import { StackSim, STACK_FULL } from '../core/stack-sim.js';
import { PushSim, PUSH_FULL, DROPS, isMini } from '../core/push-sim.js';
import { ThreadSim, HANGERS } from '../core/thread-sim.js';
import { getLanguage, localName } from '../core/i18n.js';
import { buildMachine } from './claw3d-machine.js';
import { BEDS, openingPresent, paperOf } from './claw-beds.js';
import { Claw3dUI } from './claw3d-ui.js';

export const MORE_TEXT = {
  bars: { en: "Shift the present until it drops between the bars!", ko: "상자를 조금씩 움직여 봉 사이로 떨어뜨려요!", ja: "箱を少しずつ動かして、棒の間に落とそう！", zh: "一点点挪动礼物盒，让它从两根杆之间掉下去！", es: "¡Mueve el regalo hasta que caiga entre las barras!", fr: "Décale le cadeau jusqu’à ce qu’il tombe entre les barres !", pt: "Mova o presente até cair entre as barras!", id: "Geser kado sampai jatuh di antara batang!", th: "ขยับกล่องของขวัญทีละนิดให้ตกระหว่างราว!", vi: "Nhích hộp quà đến khi rơi giữa hai thanh!", ar: "حرّك الهدية حتى تسقط بين القضيبين!" },
  moved: { en: "It stays where you left it. Go on!", ko: "인형은 움직인 자리에 그대로 있어요. 이어서 해 봐요!", ja: "動かした所にそのまま残るよ。続けよう！", zh: "玩偶会留在原处，接着来！", es: "Se queda donde lo dejaste. ¡Sigue!", fr: "Elle reste où tu l’as laissée. Continue !", pt: "Ela fica onde você deixou. Continue!", id: "Boneka tetap di tempatnya. Lanjut!", th: "ตุ๊กตาอยู่ที่เดิม ลองต่อเลย!", vi: "Nó vẫn nằm nguyên đó. Tiếp tục nào!", ar: "تبقى حيث تركتها. تابع!" },
  stack: { en: "The claw drops them by the edge. Pile them up until they topple over!", ko: "집게가 턱 앞에 놓아 줘요. 쌓다가 무너뜨려 떨어뜨려요!", ja: "アームが縁に落とすよ。積み上げて崩そう！", zh: "爪子会放在边缘前。堆高了让它们倒下去！", es: "La garra los suelta junto al borde. ¡Apílalos hasta que caigan!", fr: "La pince les lâche près du bord. Empile jusqu’à ce que ça bascule !", pt: "A garra solta na beirada. Empilhe até tombar!", id: "Capit menjatuhkannya di tepi. Tumpuk sampai roboh!", th: "ที่คีบจะวางไว้ริมขอบ กองให้สูงจนล้มลงไป!", vi: "Tay gắp thả ngay mép. Chất cao cho đổ xuống!", ar: "تتركها الكماشة عند الحافة. كوّمها حتى تنهار!" },
  push: { en: "Drop {n} tiny plushies. Push the big ones over and they’re yours!", ko: "꼬마 인형 {n}개를 떨어뜨려요. 밀려 떨어진 큰 인형이 내 거예요!", ja: "ちびぬいぐるみを{n}個落とそう。押し出した大きい子がもらえるよ！", zh: "投下{n}个迷你玩偶，把大玩偶挤下去就归你！", es: "Suelta {n} minipeluches. ¡Los grandes que caigan son tuyos!", fr: "Lâche {n} mini-peluches. Les grandes qui tombent sont à toi !", pt: "Solte {n} minipelúcias. As grandes que caírem são suas!", id: "Jatuhkan {n} boneka mini. Yang besar jatuh jadi milikmu!", th: "ปล่อยตุ๊กตาจิ๋ว {n} ตัว ดันตัวใหญ่ให้ตกแล้วรับไปเลย!", vi: "Thả {n} thú bông tí hon. Con lớn rơi xuống là của bạn!", ar: "أسقط {n} دمى صغيرة. الكبيرة التي تقع هي لك!" },
  let: { en: "DROP\n{n} left", ko: "떨어뜨리기\n{n}개", ja: "落とす\nあと{n}", zh: "投球\n剩{n}个", es: "SOLTAR\n{n}", fr: "LÂCHER\n{n}", pt: "SOLTAR\n{n}", id: "JATUHKAN\n{n}", th: "ปล่อย\n{n} ลูก", vi: "THẢ\ncòn {n}", ar: "أسقط\n{n}" },
  cut: { en: "Stop the blade right on a thread!", ko: "칼날을 실에 딱 맞춰 멈춰요!", ja: "刃を糸にぴったり止めて！", zh: "让刀片正好停在线上！", es: "¡Para la cuchilla justo en un hilo!", fr: "Arrête la lame pile sur un fil !", pt: "Pare a lâmina bem na linha!", id: "Hentikan pisau tepat di benang!", th: "หยุดใบมีดให้ตรงเส้นด้าย!", vi: "Dừng lưỡi dao đúng ngay sợi chỉ!", ar: "أوقف الشفرة على الخيط تمامًا!" },
  snip: { en: "CUT!", ko: "자르기!", ja: "切る！", zh: "剪！", es: "¡CORTA!", fr: "COUPE !", pt: "CORTE!", id: "POTONG!", th: "ตัด!", vi: "CẮT!", ar: "اقطع!" },
  nick: { en: "So close! Just a hair off.", ko: "아깝다! 실을 살짝 스쳤어요.", ja: "惜しい！糸をかすめた。", zh: "太可惜了！只差一点点。", es: "¡Casi! Por un pelo.", fr: "Presque ! À un cheveu près.", pt: "Quase! Por um fio.", id: "Hampir! Meleset sedikit.", th: "เกือบแล้ว! เฉียดไปนิดเดียว", vi: "Suýt nữa! Lệch một chút thôi.", ar: "كدت! بفارق شعرة." },
};
const say = (k, n = '') => localName(MORE_TEXT[k], getLanguage()).replace('{n}', n);
const COMMON = Object.keys(CLAW_KINDS).filter((k) => !CLAW_KINDS[k].rare);
const OPENING = 1.1; // seconds a present shakes before it opens
const r3 = (a) => Array.from(a, (v) => Math.round(v * 1000) / 1000);

class MoreUI extends Claw3dUI {
  constructor(opts) { super({ rare: false, ...opts }); }
  _world() {
    const { bed, arm = true, sign } = this.about;
    this.machine = buildMachine(this.scene, this.lowSpec, { bed, arm, name: sign });
    this.bed = BEDS[bed](this.scene);
    this.won = [];
    this.sim = this._sim();
    this._put();
  }
  // As they lay after the last round; what has no place yet comes in fresh.
  _put() {
    this.slot = this.stock.slot();
    this.sim.bodies.length = 0; this.sim.gate = true;
    const left = [...this.stock.list()];
    for (const { kind, c, q } of this.stock.noted() || []) {
      const i = left.indexOf(isBox(kind) ? inBox(kind) : kind);
      if (!isMini(kind)) { if (i < 0) continue; left.splice(i, 1); }
      this.sim.add(kind, ...c, q);
    }
    this._fresh(left);
  }
  _note() { this.stock.note(this.sim.bodies.map((b) => ({ kind: b.kind, c: r3(b.c), q: r3(b.q) }))); }
  _event(e) {
    super._event(e);
    if (e.type === 'win' && this.won.length > 1) this.card.querySelector('span').textContent = this.won.map((k) => localName(this._name(k), getLanguage())).join(' + ');
    if (e.type === 'done') { this._note(); this._after(e); }
  }
  _after() { /* the machine's own word on how it went */ }
  push() {
    const was = this.sim.phase;
    super.push();
    if (was === 'idle' && this.sim.phase === 'aim') this.tell(say(this.about.bed, DROPS));
  }
  frame(now) { super.frame(now); if (this.gl) this.bed(this.sim); }
}

export class BarsUI extends MoreUI {
  constructor(opts) { super({ cost: 2000, ...opts }); }
  about = { bed: 'bars', sign: '두 봉 뽑기' };
  wins = []; // presents still to be opened
  _event(e) {
    if (e.type !== 'win') { super._event(e); return; }
    // a present: yours at once, opened one after another
    const kind = inBox(e.kind);
    this.won.push(kind); this.stock.take(kind); this.onWin?.(kind); this.tell('');
    this.wins.push({ kind, paper: paperOf(e.id) });
    if (!this.showing) this._next();
  }
  _next() {
    const w = this.wins.shift();
    if (!w) return;
    this._prize(w.kind);
    const p = openingPresent(w.paper);
    this.party.add(p.group);
    this.bits.visible = false; // (no confetti until it opens)
    Object.assign(this.showing, { box: p, wait: OPENING });
    this.card.classList.add('cw-shut');
    this.sound.lift();
  }
  _shut() {
    if (this.showing?.wait > 0) return; // (let it open first)
    this._unbox();
    super._shut();
    this._next();
    if (!this.showing && this.sim.phase === 'idle') this._refill();
  }
  _unbox() { const b = this.showing?.box; if (!b) return; this.party.remove(b.group); b.group.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); } }); this.showing.box = null; }
  // It shakes, the lid flies off, and out it comes.
  _showOff(now, dt) {
    const o = this.showing, b = o.box;
    if (!b) { super._showOff(now, dt); return; }
    if (o.wait > 0) {
      o.wait -= dt;
      const t = OPENING - o.wait;
      b.group.position.set(0, -0.2 + Math.abs(Math.sin(t * 9)) * 0.22 * t, 0);
      b.group.rotation.set(0.25, 0.5 + Math.sin(t * 34) * 0.09 * t, Math.sin(t * 40) * 0.07 * t);
      super._showOff(now, 0);
      if (o.wait <= 0) { this.card.classList.remove('cw-shut'); this.bits.visible = true; this.sound.win(); }
      return;
    }
    super._showOff(now, dt);
    const k = o.t / 0.7;
    b.open(Math.min(1, k)); b.group.scale.setScalar(1.9 * Math.max(0.01, 1 - Math.max(0, k - 0.6) * 2.5));
    if (k >= 1) this._unbox();
  }
  _sim() { return new BarsSim({ kinds: boxKinds(CLAW_KINDS), rand: this.rand }); }
  _full() { return this._some(4); }
  _some(n) { const l = [...COMMON]; return Array.from({ length: n }, () => l.splice(Math.floor(this.rand() * l.length), 1)[0]); }
  // Two at a time, side by side.
  _fresh(left) {
    const { bodies } = this.sim;
    while (bodies.length < 2 && left.length) this.sim.lay(left.shift(), bodies.length ? (bodies[0].c[0] > 0 ? -1.4 : 1.4) : -1.4);
  }
  // Room for the next present once one is gone.
  _refill() {
    const left = [...this.stock.list()];
    for (const b of this.sim.bodies) { const i = left.indexOf(inBox(b.kind)); if (i >= 0) left.splice(i, 1); }
    this._fresh(left);
  }
  _after(e) { if (!e.caught) this.tell(say('moved')); }
  _size() { return MID; }
}

export class StackUI extends MoreUI {
  about = { bed: 'stack', sign: '탑쌓기' };
  _sim() { return new StackSim({ kinds: CLAW_KINDS, rand: this.rand }); }
  _full() { return fill(STACK_FULL, this.rand).map((k) => (CLAW_KINDS[k].rare ? 'plush-bear' : k)); }
  _fresh(left) { if (left.length) this.sim.heap(left); }
  _after(e) { if (!e.caught) this.tell(say('moved')); }
}

export class PushUI extends MoreUI {
  about = { bed: 'push', arm: false, sign: '밀어내기' };
  _sim() { return new PushSim({ kinds: CLAW_KINDS, rand: this.rand }); }
  _full() { return fill(PUSH_FULL, this.rand); }
  _fresh(left) { if (left.length) this.sim.heap(left); }
  _mode() { super._mode(); if (this.sim.phase === 'aim') this.big.textContent = say('let', this.sim.drops); }
  _event(e) {
    if (e.type === 'drop') { this.sound.drop(); this._mode(); }
    super._event(e);
  }
  _busy() { return false; }
}

export class CutUI extends MoreUI {
  constructor(opts) { super({ cost: 2000, ...opts }); }
  about = { bed: 'cut', arm: false, sign: '실 자르기' };
  _sim() { return new ThreadSim({ kinds: midKinds(CLAW_KINDS), rand: this.rand }); }
  _full() { return BarsUI.prototype._some.call(this, HANGERS.length); }
  _put() {
    this.slot = this.stock.slot();
    this.sim.bodies.length = 0; this.sim.threads.length = 0;
    const left = [...this.stock.list()], old = this.stock.noted();
    if (old) { for (const { kind, at } of old) if (left.includes(kind)) this.sim.hang(kind, at); } else left.forEach((kind, i) => this.sim.hang(kind, HANGERS[i]));
  }
  _note() { this.stock.note(this.sim.threads.filter((r) => r.body).map(({ kind, at }) => ({ kind, at }))); }
  _page() { super._page(); this.root.classList.add('cw-one'); this.pad.hidden = this.sideBtn.hidden = true; this.tip?.remove(); this.tip = null; }
  // (a frame is several threads wide at this speed: go by when the finger landed)
  push(at) { this._since = at ? Math.max(-0.05, Math.min(0.05, (at - this.last) / 1000)) : 0; super.push(); }
  turn() { /* nothing to see from the side */ }
  _near() { return this.cam.aspect < 0.85 ? { zoom: 0.86, y: 2.9 } : { zoom: 0.8, y: 3.4 }; }
  close() { this.root.classList.remove('cw-one'); super.close(); }
  _mode() { super._mode(); if (this.sim.phase === 'aim') this.big.textContent = say('snip'); this.time.hidden = true; }
  _event(e) { if (e.type === 'cut') this.sound.shut(); super._event(e); }
  _after(e) { if (!e.caught && e.near) this.tell(say('nick'), true); }
  _busy() { return false; }
  _size() { return MID; }
}
export const MORE = { bars: BarsUI, stack: StackUI, push: PushUI, cut: CutUI };
