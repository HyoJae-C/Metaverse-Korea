// Part-time job panel (rules in core/jobs.js): the convenience store counter
// and the restaurant hall (a food match-3 round, ui/match3-ui.js). Shifts have no daily limit; the server times each
// one and pays by the time and how many answers were right, more when it is
// your job (game/career.js, core/career.js).
import {
  JOB_TEXT, won,
  MART_CUSTOMERS, MART_PATIENCE, MART_ASKS, MART_LINES, makeMartCustomer,
} from '../core/jobs.js';
import { SERVING_FOODS, scoreOf } from '../core/match3.js';
import { Match3Round, loadMatch3Words } from './match3-ui.js';
import { L, fmt } from './pocha-ui.js';
import { t } from '../core/i18n.js';
import { bonusPct } from '../core/career.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

const tt = (k, v) => fmt(L(JOB_TEXT[k]), v);
// A Korean answer button with a short meaning under it.
const answerBtn = (x) => {
  const b = el('button', 'chip job-answer', `${x.emoji} ${x.btn}`);
  b.append(el('small', null, L(x.short)));
  return b;
};
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const FACES = ['🧑', '👩', '👨‍🦱', '👧', '🧓', '👩‍🦰', '🧔', '👱'];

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
    if (kind !== 'serving') { this.renderStart(); return; }
    this._frame();
    loadMatch3Words().then(() => { if (this.open && this.kind === 'serving' && !this.m3 && !this.run) this.renderStart(); });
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
      el('p', 'order-hint', this.kind === 'mart' ? tt('martHow') : t('match3.how', { s: 60 })),
      el('p', 'grill-best', msg || this._status()),
      ...(this.kind === 'serving' && this._best() ? [el('p', 'order-hint', '🏆 ' + t('match3.best', { n: this._best().toLocaleString('en-US') }))] : []),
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
    if (this.kind === 'serving') { this.serveRound(); return; }
    this.round = { i: 0, ok: 0, all: MART_CUSTOMERS * 2 };
    if (this.kind === 'mart') this.onSay?.([MART_LINES.hello[0], MART_LINES.hello[1], L(MART_LINES.hello[2])]);
    this.next();
  }

  next() {
    const r = this.round;
    if (!r) return;
    if (r.i >= MART_CUSTOMERS) { this.finish(); return; }
    this.martCustomer();
  }

  // A line said in Korean, with romanization and a meaning on request.
  _say(ko, rom, mean, aloud = true) {
    const say = el('div', 'pocha-say');
    const m = el('small', 'pocha-mean', '');
    const b = el('button', 'chip pocha-mean-btn', '❓ ' + tt('meaning'));
    b.onclick = () => { m.textContent = mean; b.hidden = true; };
    say.append(el('strong', null, '“' + ko + '”'), el('small', 'order-rom', rom), m, b);
    if (aloud) this.onSay?.([ko, rom, mean]);
    return say;
  }

  _patience(seconds, onOut) {
    const bar = el('div', 'fish-meter');
    const fill = el('i');
    bar.append(fill);
    let left = seconds;
    fill.style.width = '100%';
    this.timer = setInterval(() => {
      left -= 0.1;
      fill.style.width = Math.max(0, (left / seconds) * 100) + '%';
      if (left <= 0) { clearInterval(this.timer); onOut(); }
    }, 100);
    return bar;
  }

  _after(text, ok) {
    const r = this.round;
    this.root.append(el('p', 'order-hint pocha-result ' + (ok ? 'ok' : 'bad'), text));
    for (const b of this.root.querySelectorAll('.job-step button')) b.disabled = true;
    setTimeout(() => { if (this.open && this.round === r) { r.i++; this.next(); } }, 1300);
  }

  martCustomer() {
    this._frame();
    const r = this.round;
    const c = makeMartCustomer(this.rand);
    const who = el('div', 'pocha-customer');
    who.append(el('span', 'pocha-face', FACES[Math.floor(this.rand() * FACES.length)]), el('small', null, tt('customer', { n: r.i + 1, all: MART_CUSTOMERS })));
    const step = el('div', 'job-step');
    const timeOut = () => this._after(tt('timeUp'), false);
    const bar = this._patience(MART_PATIENCE, timeOut);
    this.root.append(who, bar, step);

    // 1. Scan every item.
    const scanned = new Set();
    const totalEl = el('p', 'pocha-bowl', `${tt('total')}: ${won(0)}`);
    const items = el('div', 'pocha-row');
    for (const it of c.items) {
      const b = el('button', 'chip', `${it.emoji} ${it.ko} · ${won(it.price)}`);
      b.title = L(it.name);
      b.onclick = () => {
        if (scanned.has(it.id)) return;
        scanned.add(it.id);
        b.setAttribute('aria-pressed', 'true');
        b.textContent = '✅ ' + b.textContent;
        totalEl.textContent = `${tt('total')}: ${won(c.items.filter((x) => scanned.has(x.id)).reduce((s, x) => s + x.price, 0))}`;
        if (scanned.size === c.items.length) ask();
      };
      items.append(b);
    }
    step.append(el('strong', 'pocha-label', '📟 ' + tt('scan')), items, totalEl);

    // 2. The customer's request.
    const ask = () => {
      const a = MART_ASKS.find((x) => x.id === c.ask);
      const row = el('div', 'pocha-row');
      for (const x of MART_ASKS) {
        const b = answerBtn(x);
        b.onclick = () => {
          const ok = x.id === c.ask;
          if (ok) r.ok++;
          for (const q of row.querySelectorAll('button')) q.disabled = true;
          b.setAttribute('aria-pressed', 'true');
          row.after(el('p', 'order-hint pocha-result ' + (ok ? 'ok' : 'bad'), ok ? tt('right') : tt('wrongWas', { a: `${a.emoji} ${a.btn}` })));
          pay();
        };
        row.append(b);
      }
      step.append(this._say(a.ko, a.rom, L(a.name), false), el('strong', 'pocha-label', tt('whatAsk')), row);
    };

    // 3. Change.
    const pay = () => {
      const row = el('div', 'pocha-row');
      for (const v of c.options) {
        const b = el('button', 'chip', won(v));
        b.onclick = () => {
          clearInterval(this.timer);
          const ok = v === c.change;
          if (ok) r.ok++;
          b.setAttribute('aria-pressed', 'true');
          if (ok) this.onSay?.([MART_LINES.thanks[0], MART_LINES.thanks[1], L(MART_LINES.thanks[2])]);
          this._after(ok ? tt('right') : tt('wrongWas', { a: won(c.change) }), ok);
        };
        row.append(b);
      }
      step.append(el('strong', 'pocha-label', `💵 ${tt('paysWith', { paid: won(c.paid) })}`), row);
      step.lastChild.scrollIntoView?.({ block: 'nearest' });
    };
  }

  // The hall: one food match-3 round; the points are the pay.
  serveRound() {
    this._frame();
    const round = new Match3Round({
      root: this.root, foods: SERVING_FOODS, rand: this.rand, sfx: this.sfx,
      onEnd: (play) => { if (this.m3 === round) { this.m3 = null; this.round = { play }; this.finish(); } },
    });
    this.m3 = round;
    round.start();
  }

  _best() { try { return Number(localStorage.getItem('mk.match3Best')) || 0; } catch { return 0; } }
  _setBest(n) { try { if (n > this._best()) localStorage.setItem('mk.match3Best', String(n)); } catch { /* storage blocked */ } }

  async finish() {
    const r = this.round, run = this.run;
    this.round = null; this.run = null;
    this._frame();
    this.root.append(el('p', 'order-hint', '…'));
    const play = r.play;
    const best0 = this._best();
    if (play) this._setBest(play.pts);
    const got = await this.career.end(run, play ? scoreOf(play.pts) : r.all ? r.ok / r.all : 0, { name: JOB_TEXT.ledger, at: this.store?.name }, play);
    if (this.root.hidden) { this.onPaid?.(got.paid || 0, got); return; }
    this._frame();
    const coins = got.paid || 0;
    const res = el('div', 'grill-result');
    res.append(
      el('span', 'grill-medal', this.kind === 'mart' ? '🏪' : '🍽️'),
      el('strong', null, got.error ? t(got.error === 'fast' ? 'career.fast' : 'career.offline') : tt('paid', { n: coins })),
      el('p', null, play ? t('match3.result', { n: play.pts.toLocaleString('en-US') }) : tt('result', { ok: r.ok, all: r.all })),
    );
    if (play && play.pts > best0 && best0) res.append(el('p', 'grill-best', '🏆 ' + t('match3.newBest')));
    if (got.up) res.append(el('p', 'grill-best', t('career.levelUp', { job: L(JOB_TEXT.role[this.kind]), lv: got.lv })));
    const again = el('button', 'primary', tt('again'));
    again.onclick = () => this.start();
    const actions = el('div', 'order-actions');
    actions.append(again);
    this.root.append(res, el('p', 'order-hint', this._status()), actions);
    this.onPaid?.(coins, got);
  }
}
