// Part-time job panel (rules in core/jobs.js): the convenience store (a
// crate-packing round, ui/merge-ui.js) and the restaurant hall (a food
// match-3 round, ui/match3-ui.js). Shifts have no daily limit; the server
// times each one and pays by its points, more when it is your job
// (game/career.js, core/career.js).
import { JOB_TEXT } from '../core/jobs.js';
import { SERVING_FOODS, scoreOf, FULL_PTS } from '../core/match3.js';
import { scoreOf as stockScore, FULL_PTS as STOCK_FULL } from '../core/merge.js';
import { DAY_MAX, passPts, stageBonus, stars } from '../core/career.js';
import { Match3Round, loadMatch3Words, loadMatch3Pics } from './match3-ui.js';
import { Merge3dRound } from './merge3d-ui.js';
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
    this.stage = 1; this.left = null; // (stages: core/career.js; left: shifts left today, once known)
    this._frame();
    if (kind !== 'mart') loadMatch3Pics('serving');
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
    if (c && c.open === false) return ''; // (job skill is closed for now)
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
      el('p', 'order-hint', t(this.kind === 'mart' ? 'match3.howMerge' : 'match3.how', { s: 60 })),
      ...(msg || this._status() ? [el('p', 'grill-best', msg || this._status())] : []),
      ...(this._best() ? [el('p', 'order-hint', '🏆 ' + t('match3.best', { n: this._best().toLocaleString('en-US') }))] : []),
      actions,
    );
  }

  async start(mode = 'new') {
    if (this._starting) return;
    this._starting = true;
    // (the server opens the shift: on a slow line show that the tap was taken)
    for (const b of this.root.querySelectorAll('button:not(.sheet-x)')) b.disabled = true;
    this.root.append(el('p', 'order-hint', '⏳'));
    const r = await this.career.begin(this.kind, this.store?.name?.en || this.store?.id, mode);
    this._starting = false;
    if (this.root.hidden) return;
    if (r.error) { this.stage = 1; this.renderStart(r.error === 'limit' ? t('match3.limit', { all: DAY_MAX }) : t(r.error === 'busy' ? 'career.busy' : 'career.offline')); return; }
    this.run = r.run;
    this.stage = r.stage || 1;
    if (r.left != null) this.left = r.left;
    this.playRound();
  }

  // One round, the points are the pay: the hall's food match-3, or the
  // store's table of goods that merge (in 3D, ui/merge3d-ui.js).
  playRound() {
    this._frame();
    const st = { stage: this.stage, goal: passPts(this.stage), bonus: Math.round((stageBonus(this.stage) - 1) * 100) };
    const onEnd = (play) => { if (this.m3 === round) { this.m3 = null; this.round = { play }; this.finish(); } };
    const round = this.kind === 'mart'
      ? new Merge3dRound({ root: this.root, rand: this.rand, sfx: this.sfx, ...st, onEnd })
      : new Match3Round({ root: this.root, foods: SERVING_FOODS, pics: true, rand: this.rand, sfx: this.sfx, ...st, onEnd });
    this.m3 = round;
    round.start();
  }

  _bestKey() { return this.kind === 'mart' ? 'mk.mergeBest' : 'mk.match3Best'; }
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
    // Stars, then stop or go on (the server says the stage and whether its
    // goal was made). Made: the next stage, free. Missed: a heart tries this
    // stage again. All stages done, or no heart left: the go is over.
    const stage = got.stage || 1, n = got.error ? 0 : stars(stage, play.pts, this.kind === 'mart' ? STOCK_FULL : FULL_PTS);
    const starRow = el('div', 'm3-stars');
    for (let i = 0; i < 3; i++) starRow.append(el('i', i < n ? 'on' : null, '⭐'));
    const staged = !got.error && !got.plain;
    if (staged) res.append(starRow, el('p', 'grill-best', got.pass ? '🎉 ' + t(got.more ? 'match3.passed' : 'match3.clear', { n: stage }) : t('match3.failed', { n: passPts(stage).toLocaleString('en-US') })));
    if (play.pts > best0 && best0) res.append(el('p', 'grill-best', '🏆 ' + t('match3.newBest')));
    if (got.up) res.append(el('p', 'grill-best', t('career.levelUp', { job: L(JOB_TEXT.role[this.kind]), lv: got.lv })));
    if (got.left != null) this.left = got.left;
    const actions = el('div', 'order-actions');
    const go = (label, mode) => { const b = el('button', 'primary', label); b.onclick = () => this.start(mode); return b; };
    const stop = el('button', 'chip', t('match3.stop'));
    stop.onclick = () => this.close();
    const hearts = this.left == null || this.left > 0;
    if (staged && got.more) actions.append(go('▶ ' + t('match3.next', { n: stage + 1, p: Math.round((stageBonus(stage + 1) - 1) * 100) }), 'next'), stop);
    else if (!hearts) res.append(el('p', 'order-hint', t('match3.limit', { all: DAY_MAX })));
    else if (staged && !got.pass && stage > 1) actions.append(go(t('match3.retry', { n: stage }), 'again'), stop);
    else actions.append(go('💼 ' + t('match3.newGo'), 'new'), stop);
    const hints = this._status() ? [el('p', 'order-hint', this._status())] : [];
    if (this.left != null) hints.push(el('p', 'order-hint', '❤️ ' + t('match3.left', { n: this.left, all: DAY_MAX })));
    this.root.append(res, ...hints, actions);
    this.onPaid?.(coins, got);
  }
}
