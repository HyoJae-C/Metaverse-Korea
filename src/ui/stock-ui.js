// One round of stocking the convenience store's shelves (rules in
// core/stock.js), drawn in the job panel as a screen of its own like the
// match-3 round (ui/match3-ui.js, whose words, sounds and screen styles it
// shares). Tap the shelf the thing in hand belongs to (keys 1–4 too).
// Loaded with the job panel, not with the start screen.
import { ROUND_SEC, SHELF, SHELVES, newRound, place } from '../core/stock.js';
import { t } from '../core/i18n.js';
import { match3Sound } from './match3-sound.js';
import { stageChip, adSpot } from './match3-ui.js';
import './match3.css';
import './stock.css';

// What the manager says after a long run of right ones (said in Korean).
const PRAISE = [
  { ko: '좋아요!', key: 'match3.good', at: 10 },
  { ko: '대박!', key: 'match3.wow', at: 20 },
  { ko: '최고예요!', key: 'match3.top', at: 30 },
];
const WRONG_MS = 450; // a slip holds the hands this long

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export class StockRound {
  // root: where to draw; onEnd({ pts, moves, filled }); sfx: the game's Sfx.
  constructor({ root, onEnd, rand = Math.random, sec = ROUND_SEC, sfx = null, stage = 1, goal = 2000, bonus = 0 }) {
    Object.assign(this, { root, onEnd, rand, sec, sfx, stage, goal, bonus });
    this.snd = match3Sound(sfx);
  }

  start() {
    this.st = newRound(this.rand, this.stage);
    this.shownPts = 0; this.over = false; this.holdUntil = 0;
    this.endAt = performance.now() + this.sec * 1000;

    const brand = el('div', 'm3-brand');
    brand.setAttribute('aria-hidden', 'true');
    const word = el('b');
    for (const ch of 'MODU SEOUL') word.append(el('span', null, ch));
    brand.append(el('i', null, '🏪'), word, el('i', null, '🛒'));
    const top = el('div', 'm3-top');
    this.timeEl = el('strong', 'm3-time');
    this.ptsEl = el('strong', 'm3-pts');
    top.append(this.timeEl, stageChip(this.stage, this.bonus), this.ptsEl);
    this.bar = el('div', 'fish-meter m3-bar');
    this.barFill = el('i');
    this.bar.append(this.barFill);

    // The box: the thing in hand, big, and the one after it.
    this.handEl = el('div', 'st-hand');
    this.itemEl = el('span', 'st-item');
    this.nextEl = el('span', 'st-next');
    this.comboEl = el('span', 'st-combo');
    this.handEl.append(this.comboEl, this.itemEl, this.nextEl);

    this.shelvesEl = el('div', 'st-shelves');
    this.shelfEls = SHELVES.map((s, i) => {
      const b = el('button', 'st-shelf');
      b.type = 'button';
      b.dataset.s = i;
      const label = el('span', 'st-label');
      const mean = t('match3.' + s.id);
      label.append(el('em', null, s.icon), el('strong', null, s.ko));
      if (mean !== s.ko) label.append(el('small', null, mean));
      const row = el('span', 'st-row');
      for (let k = 0; k < SHELF; k++) row.append(el('i'));
      b.append(label, row);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this._put(i); });
      this.shelvesEl.append(b);
      return b;
    });
    this.toastEl = el('div', 'm3-toast');
    this.shelvesEl.append(this.toastEl);
    this.onKey = (e) => {
      const p = '1234'.indexOf(e.key);
      if (p >= 0 && !e.repeat) { e.preventDefault(); this._put(this.st.spot[p]); }
    };
    window.addEventListener('keydown', this.onKey);

    this.wrapEl = el('div', 'm3-game st-game');
    this.wrapEl.append(brand, adSpot('mart'), top, this.bar, this.handEl, this.shelvesEl);
    this.root.append(this.wrapEl);
    this.host = this.root.closest('.sheet, .arc-panel') || this.root;
    this.host.classList.add('m3-full');
    document.documentElement.classList.add('game-covered'); // (the 3D world behind draws 4 times a second: game/taxi.js)
    this._drawSpots();
    this._drawHand();
    this._tick();
    this.timer = setInterval(() => this._tick(), 100);
  }

  _uncover() {
    this.host?.classList.remove('m3-full');
    document.documentElement.classList.remove('game-covered');
    window.removeEventListener('keydown', this.onKey);
  }
  stop() { clearInterval(this.timer); this.over = true; this._uncover(); }

  _tick() {
    if (!this.wrapEl.isConnected || this.host.hidden) { this.stop(); return; }
    const left = Math.max(0, (this.endAt - performance.now()) / 1000);
    this.timeEl.textContent = '⏱️ ' + Math.ceil(left);
    this.barFill.style.width = (left / this.sec) * 100 + '%';
    this.bar.classList.toggle('drain', left < 10);
    if (this.shownPts < this.st.pts) this.shownPts = Math.min(this.st.pts, this.shownPts + Math.max(10, Math.ceil((this.st.pts - this.shownPts) / 3)));
    this.ptsEl.textContent = `⭐ ${this.shownPts.toLocaleString('en-US')}/${this.goal.toLocaleString('en-US')}`;
    this.ptsEl.classList.toggle('m3-passed', this.shownPts >= this.goal);
    this.timeEl.classList.toggle('m3-hurry', left > 0 && left < 10);
    const sec = Math.ceil(left);
    if (sec !== this.lastSec) { this.lastSec = sec; if (sec > 0 && sec <= 5 && !this.over) this.snd.tick(); }
    if (left <= 0 && !this.over) { this.over = true; clearInterval(this.timer); this._end(); }
  }

  _end() {
    this.snd.end();
    this._toast('⏰ ' + t('match3.timeUp'));
    this.wrapEl.classList.add('m3-done');
    setTimeout(() => { this._uncover(); this.onEnd?.({ pts: this.st.pts, moves: this.st.moves, filled: this.st.shelves, stage: this.stage }); }, 900);
  }

  // Each shelf stands at its place (0–3: left to right, top to bottom).
  _drawSpots() { this.st.spot.forEach((s, p) => { this.shelfEls[s].style.order = p; }); }
  _drawHand() {
    this.itemEl.textContent = this.st.item.emoji;
    this.itemEl.classList.remove('st-in');
    void this.itemEl.offsetWidth;
    this.itemEl.classList.add('st-in');
    this.nextEl.textContent = this.st.next.emoji;
    const c = this.st.combo;
    this.comboEl.textContent = c >= 3 ? '🔥 ' + t('match3.combo', { n: c }) : '';
  }
  _drawShelf(s) {
    const cells = this.shelfEls[s].querySelectorAll('.st-row i'), got = this.st.fill[s];
    cells.forEach((c, k) => { c.textContent = got[k] || ''; c.classList.toggle('on', k === got.length - 1); });
  }
  _flash(node, cls, ms = 400) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); setTimeout(() => node.classList.remove(cls), ms); }

  _toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('show');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');
  }
  _praise(p) {
    const b = el('div', 'm3-praise');
    const mean = t(p.key);
    b.append(el('strong', null, p.ko));
    if (mean !== p.ko) b.append(el('small', null, mean));
    this.shelvesEl.append(b);
    setTimeout(() => b.remove(), 1200);
    if (this.sfx?.on === false) return;
    try {
      const u = new SpeechSynthesisUtterance(p.ko);
      u.lang = 'ko-KR'; u.rate = 1.1; u.pitch = 1.35; u.volume = 0.9;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { /* no voice here */ }
  }

  _put(s) {
    const now = performance.now();
    if (this.over || now < this.holdUntil) return;
    const shelf = this.shelfEls[s], emoji = this.st.item.emoji;
    const r = place(this.st, s, this.rand);
    if (!r.ok) {
      this.holdUntil = now + WRONG_MS;
      this.snd.bad();
      this._flash(shelf, 'st-no', WRONG_MS);
      this._flash(this.itemEl, 'st-no', WRONG_MS);
      this.comboEl.textContent = '';
      return;
    }
    const f = el('b', 'm3-float' + (r.full ? ' m3-big' : ''), '+' + r.pts);
    shelf.append(f);
    setTimeout(() => f.remove(), 800);
    if (r.full) {
      // The fifth one is seen on the shelf for a moment, then the shelf is cleared.
      const cells = shelf.querySelectorAll('.st-row i');
      cells[SHELF - 1].textContent = emoji;
      this._flash(shelf, 'st-full', 500);
      setTimeout(() => { if (!this.st.fill[s].length) this._drawShelf(s); }, 320);
      this.snd.served();
      this._toast('✨ ' + t('match3.shelfFull'));
      if (r.swap) {
        this._drawSpots();
        for (const p of r.swap) this._flash(this.shelfEls[this.st.spot[p]], 'st-moved', 700);
      }
    } else {
      this._drawShelf(s);
      if (r.swap) {
        this._drawSpots();
        for (const q of r.swap) this._flash(this.shelfEls[this.st.spot[q]], 'st-moved', 700);
      }
      this.snd.boom(Math.min(4, 1 + Math.floor(this.st.combo / 8)), 3);
    }
    const p = PRAISE.find((x) => x.at === this.st.combo) || (this.st.combo > 30 && this.st.combo % 20 === 10 ? PRAISE[2] : null);
    if (p) this._praise(p);
    this._drawHand();
  }
}
