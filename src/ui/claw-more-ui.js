// The other prize machines, in the claw machine's cabinet with its plushies,
// prize show and shelf (ui/claw3d-ui.js): bars (core/bars-sim.js), stack
// (core/stack-sim.js), push (core/push-sim.js) and cut (core/cut-sim.js).
import { CLAW_KINDS, fill } from '../core/claw-kinds.js';
import { BarsSim, MID, midKinds } from '../core/bars-sim.js';
import { StackSim, STACK_FULL } from '../core/stack-sim.js';
import { PushSim, PUSH_FULL, BALLS } from '../core/push-sim.js';
import { CutSim, HANGERS } from '../core/cut-sim.js';
import { getLanguage, localName } from '../core/i18n.js';
import { buildMachine } from './claw3d-machine.js';
import { BEDS } from './claw-beds.js';
import { Claw3dUI } from './claw3d-ui.js';

export const MORE_TEXT = {
  bars: { en: "Shift the plushie until it slips between the bars.", ko: "인형을 조금씩 움직여 봉 사이로 떨어뜨려요.", ja: "少しずつ動かして、棒の間に落とそう。", zh: "一点点挪动玩偶，让它从两根杆之间掉下去。", es: "Mueve el peluche hasta que caiga entre las barras.", fr: "Décale la peluche jusqu’à ce qu’elle tombe entre les barres.", pt: "Mova a pelúcia até cair entre as barras.", id: "Geser boneka sampai jatuh di antara batang.", th: "ขยับตุ๊กตาทีละนิดให้ตกระหว่างราว", vi: "Nhích thú bông đến khi rơi giữa hai thanh.", ar: "حرّك الدمية حتى تسقط بين القضيبين." },
  moved: { en: "It stays where you left it. Go on!", ko: "인형은 움직인 자리에 그대로 있어요. 이어서 해 봐요!", ja: "動かした所にそのまま残るよ。続けよう！", zh: "玩偶会留在原处，接着来！", es: "Se queda donde lo dejaste. ¡Sigue!", fr: "Elle reste où tu l’as laissée. Continue !", pt: "Ela fica onde você deixou. Continue!", id: "Boneka tetap di tempatnya. Lanjut!", th: "ตุ๊กตาอยู่ที่เดิม ลองต่อเลย!", vi: "Nó vẫn nằm nguyên đó. Tiếp tục nào!", ar: "تبقى حيث تركتها. تابع!" },
  stack: { en: "The claw drops them by the edge. Pile them up until they topple over!", ko: "집게가 턱 앞에 놓아 줘요. 쌓다가 무너뜨려 떨어뜨려요!", ja: "アームが縁に落とすよ。積み上げて崩そう！", zh: "爪子会放在边缘前。堆高了让它们倒下去！", es: "La garra los suelta junto al borde. ¡Apílalos hasta que caigan!", fr: "La pince les lâche près du bord. Empile jusqu’à ce que ça bascule !", pt: "A garra solta na beirada. Empilhe até tombar!", id: "Capit menjatuhkannya di tepi. Tumpuk sampai roboh!", th: "ที่คีบจะวางไว้ริมขอบ กองให้สูงจนล้มลงไป!", vi: "Tay gắp thả ngay mép. Chất cao cho đổ xuống!", ar: "تتركها الكماشة عند الحافة. كوّمها حتى تنهار!" },
  push: { en: "Move left and right, and drop your {n} balls.", ko: "좌우로 움직여 공 {n}개를 떨어뜨려요.", ja: "左右に動かして、ボール{n}個を落とそう。", zh: "左右移动，投下{n}个球。", es: "Muévete a los lados y suelta tus {n} bolas.", fr: "Va à gauche ou à droite et lâche tes {n} balles.", pt: "Mova para os lados e solte suas {n} bolas.", id: "Geser kiri kanan, jatuhkan {n} bola.", th: "เลื่อนซ้ายขวาแล้วปล่อยลูกบอล {n} ลูก", vi: "Di chuyển trái phải và thả {n} quả bóng.", ar: "تحرّك يمينًا ويسارًا وأسقط {n} كرات." },
  ball: { en: "DROP\n{n} left", ko: "떨어뜨리기\n{n}개", ja: "落とす\nあと{n}", zh: "投球\n剩{n}个", es: "SOLTAR\n{n}", fr: "LÂCHER\n{n}", pt: "SOLTAR\n{n}", id: "JATUHKAN\n{n}", th: "ปล่อย\n{n} ลูก", vi: "THẢ\ncòn {n}", ar: "أسقط\n{n}" },
  cut: { en: "Stop the scissors right on a ribbon!", ko: "가위를 끈에 딱 맞춰 멈춰요!", ja: "はさみをリボンにぴったり止めて！", zh: "让剪刀正好停在丝带上！", es: "¡Para las tijeras justo en una cinta!", fr: "Arrête les ciseaux pile sur un ruban !", pt: "Pare a tesoura bem na fita!", id: "Hentikan gunting tepat di pita!", th: "หยุดกรรไกรให้ตรงริบบิ้น!", vi: "Dừng kéo đúng ngay dải ruy băng!", ar: "أوقف المقص على الشريط تمامًا!" },
  snip: { en: "CUT!", ko: "자르기!", ja: "切る！", zh: "剪！", es: "¡CORTA!", fr: "COUPE !", pt: "CORTE!", id: "POTONG!", th: "ตัด!", vi: "CẮT!", ar: "اقطع!" },
  nick: { en: "Partly cut! One more…", ko: "조금 잘렸다! 한 번 더!", ja: "少し切れた！もう一回！", zh: "剪开了一点！再来！", es: "¡Cortada en parte! ¡Otra!", fr: "Un peu coupé ! Encore !", pt: "Cortou um pouco! Mais uma!", id: "Terpotong sedikit! Lagi!", th: "ขาดไปนิดแล้ว! อีกที!", vi: "Đứt một chút rồi! Nữa nào!", ar: "انقطع قليلًا! مرة أخرى!" },
};
const say = (k, n = '') => localName(MORE_TEXT[k], getLanguage()).replace('{n}', n);
const COMMON = Object.keys(CLAW_KINDS).filter((k) => !CLAW_KINDS[k].rare);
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
      const i = left.indexOf(kind);
      if (kind !== 'ball') { if (i < 0) continue; left.splice(i, 1); }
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
    if (was === 'idle' && this.sim.phase === 'aim') this.tell(say(this.about.bed, BALLS));
  }
  frame(now) { super.frame(now); if (this.gl) this.bed(this.sim); }
}

export class BarsUI extends MoreUI {
  constructor(opts) { super({ cost: 2000, ...opts }); }
  about = { bed: 'bars', sign: '두 봉 뽑기' };
  _sim() { return new BarsSim({ kinds: midKinds(CLAW_KINDS), rand: this.rand }); }
  _full() { return this._some(4); }
  _some(n) { const l = [...COMMON]; return Array.from({ length: n }, () => l.splice(Math.floor(this.rand() * l.length), 1)[0]); }
  // Two at a time, side by side.
  _fresh(left) {
    const { bodies } = this.sim;
    while (bodies.length < 2 && left.length) this.sim.lay(left.shift(), bodies.length ? (bodies[0].c[0] > 0 ? -1.4 : 1.4) : -1.4);
  }
  _shut() {
    super._shut();
    if (this.sim.phase !== 'idle') return;
    const left = [...this.stock.list()];
    for (const b of this.sim.bodies) { const i = left.indexOf(b.kind); if (i >= 0) left.splice(i, 1); }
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
  _mode() { super._mode(); if (this.sim.phase === 'aim') this.big.textContent = say('ball', this.sim.balls); }
  _event(e) { if (e.type === 'ball') { this.sound.drop(); this._mode(); } super._event(e); }
  _busy() { return false; }
}

export class CutUI extends MoreUI {
  constructor(opts) { super({ cost: 2000, ...opts }); }
  about = { bed: 'cut', arm: false, sign: '가위 뽑기' };
  _sim() { return new CutSim({ kinds: midKinds(CLAW_KINDS), rand: this.rand }); }
  _full() { return BarsUI.prototype._some.call(this, HANGERS.length); }
  _put() {
    this.slot = this.stock.slot();
    this.sim.bodies.length = 0; this.sim.ribbons.length = 0;
    const left = [...this.stock.list()], old = this.stock.noted();
    if (old) { for (const { kind, at, parts } of old) if (left.includes(kind)) this.sim.hang(kind, at, parts); } else left.forEach((kind, i) => this.sim.hang(kind, HANGERS[i]));
  }
  _note() { this.stock.note(this.sim.ribbons.filter((r) => r.body).map(({ kind, at, parts }) => ({ kind, at, parts }))); }
  _page() { super._page(); this.root.classList.add('cw-one'); this.pad.hidden = this.sideBtn.hidden = true; this.tip?.remove(); this.tip = null; }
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
