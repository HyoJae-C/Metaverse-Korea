// Part-time job panel (rules in core/jobs.js): the convenience store (a
// shelf-stocking round, ui/stock-ui.js) and the restaurant hall (a food
// match-3 round, ui/match3-ui.js). Shifts have no daily limit; the server
// times each one and pays by its points, more when it is your job
// (game/career.js, core/career.js).
import { JOB_TEXT } from '../core/jobs.js';
import { SERVING_FOODS, scoreOf } from '../core/match3.js';
import { scoreOf as stockScore } from '../core/stock.js';
import { Match3Round, loadMatch3Words } from './match3-ui.js';
import { StockRound } from './stock-ui.js';
import { L, fmt } from './pocha-ui.js';
import { t } from '../core/i18n.js';
import { bonusPct } from '../core/career.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

const tt = (k, v) => fmt(L(JOB_TEXT[k]), v);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export class JobUI {
  // career: game/career.js (begin/end a shift, my job and skill); onSay(line);
  // onPaid(coins, result).
  // sfx: the game's sound effects (core/music.js Sfx), for the serving round.
  constructor({ root, career, onSay, onPaid, rand = Math.random, sfx = null }) {
    Object.assign(this, { root, career, onSay, onPaid, rand, sfx });
    this.timer = 0;
  }

  get open() { return !this.root.hidden; }
  // kind: 'mart' | 'serving'; store: the stores.json entry.
  show(kind, store) {
    this.kind = kind; this.store = store; this.root.hidden = false;
    this._frame();
    loadMatch3Words().then(() => { if (this.open && this.kind === kind && !this.m3 && !this.run) this.renderStart(); });
  }
  close() { clearInterval(this.timer); this.m3?.stop(); this.m3 = null; this.round = null; this.run = null; this.root.hidden = true; }

  _title() { return this.kind === 'mart' ? '🏪 ' + tt('martTitle') : '🍽️ ' + tt('serveTitle'); }
  _frame() {
    clearInterval(this.timer);
    this.m3?.stop(); this.m3 = null;
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', tt('close'));
    x.onclick = () => this.close();
    this.root.replaceChildren(x, el('h3', null, this._title()));
  }

  // My job and skill for this kind of shift, or the base pay.
  _status() {
    const c = this.career;
    if (!c?.mine(this.kind)) return t('career.base');
    const sk = c.skill(this.kind);
    return t('career.status', { lv: sk.lv, p: bonusPct(sk.mult) });
  }

  renderStart(msg) {
    this._frame();
    const go = el('button', 'primary', '💼 ' + tt('start'));
    go.onclick = () => this.start();
    const actions = el('div', 'order-actions');
    actions.append(go);
    this.root.append(
      el('p', 'order-hint', t(this.kind === 'mart' ? 'match3.howStock' : 'match3.how', { s: 60 })),
      el('p', 'grill-best', msg || this._status()),
      ...(this._best() ? [el('p', 'order-hint', '🏆 ' + t('match3.best', { n: this._best().toLocaleString('en-US') }))] : []),
      actions,
    );
  }

  async start() {
    if (this._starting) return;
    this._starting = true;
    const r = await this.career.begin(this.kind, this.store?.name?.en || this.store?.id);
    this._starting = false;
    if (this.root.hidden) return;
    if (r.error) { this.renderStart(t(r.error === 'busy' ? 'career.busy' : 'career.offline')); return; }
    this.run = r.run;
    this.playRound();
  }

  // One round, the points are the pay: the hall's food match-3, or the
  // store's shelves.
  playRound() {
    this._frame();
    const onEnd = (play) => { if (this.m3 === round) { this.m3 = null; this.round = { play }; this.finish(); } };
    const round = this.kind === 'mart'
      ? new StockRound({ root: this.root, rand: this.rand, sfx: this.sfx, onEnd })
      : new Match3Round({ root: this.root, foods: SERVING_FOODS, rand: this.rand, sfx: this.sfx, onEnd });
    this.m3 = round;
    round.start();
  }

  _bestKey() { return this.kind === 'mart' ? 'mk.stockBest' : 'mk.match3Best'; }
  _best() { try { return Number(localStorage.getItem(this._bestKey())) || 0; } catch { return 0; } }
  _setBest(n) { try { if (n > this._best()) localStorage.setItem(this._bestKey(), String(n)); } catch { /* storage blocked */ } }

  async finish() {
    const r = this.round, run = this.run;
    this.round = null; this.run = null;
    this._frame();
    this.root.append(el('p', 'order-hint', '…'));
    const play = r.play;
    const best0 = this._best();
    this._setBest(play.pts);
    const got = await this.career.end(run, (this.kind === 'mart' ? stockScore : scoreOf)(play.pts), { name: JOB_TEXT.ledger, at: this.store?.name }, play);
    if (this.root.hidden) { this.onPaid?.(got.paid || 0, got); return; }
    this._frame();
    const coins = got.paid || 0;
    const res = el('div', 'grill-result');
    res.append(
      el('span', 'grill-medal', this.kind === 'mart' ? '🏪' : '🍽️'),
      el('strong', null, got.error ? t(got.error === 'fast' ? 'career.fast' : 'career.offline') : tt('paid', { n: coins })),
      el('p', null, t('match3.result', { n: play.pts.toLocaleString('en-US') })),
    );
    if (play.pts > best0 && best0) res.append(el('p', 'grill-best', '🏆 ' + t('match3.newBest')));
    if (got.up) res.append(el('p', 'grill-best', t('career.levelUp', { job: L(JOB_TEXT.role[this.kind]), lv: got.lv })));
    const again = el('button', 'primary', tt('again'));
    again.onclick = () => this.start();
    const actions = el('div', 'order-actions');
    actions.append(again);
    this.root.append(res, el('p', 'order-hint', this._status()), actions);
    this.onPaid?.(coins, got);
  }
}
