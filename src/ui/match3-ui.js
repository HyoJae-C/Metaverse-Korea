// One round of the food match-3 (rules in core/match3.js), drawn in a job
// panel. Swipe a dish onto its neighbour, or tap one and then the other.
// Loaded with the job panel (ui/job-ui.js), not with the start screen.
import { W, H, ROUND_SEC, findMove, neighbours, newBoard, newOrders, ticketShare, play } from '../core/match3.js';
import { addStrings, getLanguage, t } from '../core/i18n.js';
import { match3Sound } from './match3-sound.js';
import './match3.css'; // (its styles: they load with it, not with the start screen)

// What the guests say when a move goes well (said in Korean, as in the other
// shifts; the meaning under it): by the chain, or a long line.
export const PRAISE = {
  serving: [
    { ko: '맛있어요~', rom: 'masisseoyo~', key: 'match3.yum' },
    { ko: '대박!', rom: 'daebak!', key: 'match3.wow' },
    { ko: '최고예요!', rom: 'choegoyeyo!', key: 'match3.top' },
  ],
  wrap: [ // (Yozi 2026-12-24: "거기선 메리크리스마스~")
    { ko: '메리 크리스마스~', rom: 'meri keuriseumaseu~', key: 'match3.merry' },
    { ko: '호호호!', rom: 'ho ho ho!', key: 'match3.ho' },
    { ko: '최고예요!', rom: 'choegoyeyo!', key: 'match3.top' },
  ],
};
// The order ticket's words, by game.
// The round's six pictures, asked for when its panel opens: on a slow line
// they would otherwise start coming only once the clock is running.
export function loadMatch3Pics(kind = 'serving') {
  const name = kind === 'wrap' ? 'wrap' : 'serve';
  for (let i = 0; i < 6; i++) { const im = new Image(); im.decoding = 'async'; im.src = `/assets/match3/${name}-${i}.webp`; }
}

const ORDER_KEYS = { serving: ['match3.order', 'match3.served'], wrap: ['match3.wrapOrder', 'match3.wrapServed'] };

// Its words come with it: English and the language in use (zht reads zh).
const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'pt', 'id', 'vi', 'th', 'ar'];
export { t }; // (for a caller that loads this file only when it is used)
const loaded = new Set();
export function loadMatch3Words() {
  const now = getLanguage(), l = now === 'zht' ? 'zh' : now;
  if (loaded.has(l)) return Promise.resolve();
  const get = (x) => import(`../i18n/match3/${x}.js`).then((m) => m.default);
  return Promise.all([get('en'), l !== 'en' && LANGS.includes(l) ? get(l).catch(() => null) : null])
    .then(([en, mine]) => { addStrings(mine ? { en, [l]: mine } : { en }); loaded.add(l); })
    .catch(() => {}); // (offline: the keys show until next time)
}

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
// The stage on top of a round, with what it adds to the pay.
// The banner's place under the game's name (Yozi 2026-12-24: an ad goes on
// top, away from anything tapped; until ads are on it says what I'm doing).
// kind: serving | wrap | mart.
export function adSpot(kind) {
  const ad = el('div', 'm3-ad', t('match3.busy.' + kind));
  ad.dataset.spot = 'round-top'; // (320×50)
  return ad;
}
// bonus: the stage's extra pay in percent (core/career.js stageBonus).
export function stageChip(stage, b = 0) {
  return el('strong', 'm3-stage', t('match3.stage', { n: stage }) + (b ? ` +${b}%` : ''));
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const HINT_MS = 6000; // a quiet board shows a move

export class Match3Round {
  // root: where to draw; foods: the dishes (emoji); onEnd({ pts, moves, filled }).
  // sfx: the game's Sfx (sounds follow its switch); kind: 'serving' (dishes
  // and tables) or 'wrap' (the North Pole's faces and gift lists).
  // pics: the kinds are drawn pictures (ui/match3.css .m3-pics, by data-k)
  // instead of the emoji in foods.
  constructor({ root, foods, onEnd, rand = Math.random, sec = ROUND_SEC, sfx = null, kind = 'serving', pics = false, stage = 1, goal = 2000, bonus = 0 }) {
    // stage, goal (points to go on), bonus (% more pay): the caller's, from core/career.js
    Object.assign(this, { root, foods, onEnd, rand, sec, sfx, kind, pics, stage, goal, bonus });
    this.praise = PRAISE[kind] || PRAISE.serving;
    this.keys = ORDER_KEYS[kind] || ORDER_KEYS.serving;
    this.snd = match3Sound(sfx);
    this.kinds = foods.length;
  }

  start() {
    this.board = newBoard(this.kinds, this.rand);
    this.orders = newOrders(this.kinds, this.rand, this.stage);
    this.pts = 0; this.shownPts = 0; this.moves = 0; this.filled = 0;
    this.busy = false; this.sel = -1; this.over = false;
    this.endAt = performance.now() + this.sec * 1000;
    this.idleAt = performance.now();

    const top = el('div', 'm3-top');
    this.timeEl = el('strong', 'm3-time');
    this.ptsEl = el('strong', 'm3-pts');
    top.append(this.timeEl, stageChip(this.stage, this.bonus), this.ptsEl);
    this.bar = el('div', 'fish-meter m3-bar');
    this.barFill = el('i');
    this.bar.append(this.barFill);
    this.orderEl = el('div', 'm3-order');
    this.boardEl = el('div', 'm3-board');
    this.boardEl.style.setProperty('--m3-w', W);
    this.tiles = [];
    for (let i = 0; i < W * H; i++) {
      const c = el('div', 'm3-cell');
      const s = el('span', 'm3-tile');
      c.append(s);
      c.dataset.i = i;
      this.boardEl.append(c);
      this.tiles.push(s);
    }
    this.toastEl = el('div', 'm3-toast');
    this.boardEl.append(this.toastEl);
    this._input();
    this.wrapEl = el('div', 'm3-game' + (this.kind === 'wrap' ? ' m3-arctic' : '') + (this.pics ? ' m3-pics' : ''));
    // The game's name on top of the round's own screen (Yozi 2026-12-24:
    // "moduseoul 이렇게 위쪽에 써놔서"), each letter its own colour.
    const brand = el('div', 'm3-brand');
    brand.setAttribute('aria-hidden', 'true');
    const side = this.kind === 'wrap' ? ['🎄', '🎁'] : ['🍝', '🍦'];
    brand.append(el('i', null, side[0]));
    const word = el('b');
    for (const ch of 'MODU SEOUL') word.append(el('span', null, ch));
    brand.append(word, el('i', null, side[1]));
    this.wrapEl.append(brand, adSpot(this.kind), top, this.bar, this.orderEl, this.boardEl);
    this.root.append(this.wrapEl);
    // The round is a screen of its own, like the taxi ride (Yozi 2026-12-24:
    // "위에 남는 공간이 없으면 좋겠어"): ui/match3.css .m3-full.
    this.host = this.root.closest('.sheet, .arc-panel') || this.root;
    this.host.classList.add('m3-full');
    // The 3D world behind is hidden, so it is drawn only 4 times a second
    // meanwhile (game/taxi.js skipFrame reads this class): a cooler phone.
    document.documentElement.classList.add('game-covered');
    this._draw();
    this._drawOrder();
    this._tick();
    this.timer = setInterval(() => this._tick(), 100);
    // The dishes drop in to start.
    this._draw(Array.from({ length: W * H }, (_, i) => H - ((i / W) | 0) + 2));
  }

  // How much taller than wide a cell is (the board stretches down on a tall
  // phone); the tiles stay square, so their vertical moves are scaled by it.
  _ry() { const c = this.boardEl.firstElementChild; return (c && c.clientWidth && c.clientHeight / c.clientWidth) || 1; }
  _uncover() { this.host?.classList.remove('m3-full'); document.documentElement.classList.remove('game-covered'); }
  stop() { clearInterval(this.timer); this.over = true; this._uncover(); }

  _tick() {
    if (!this.wrapEl.isConnected || this.host.hidden) { this.stop(); return; } // (the panel went away some other way: never leave the world slowed)
    const now = performance.now();
    const left = Math.max(0, (this.endAt - now) / 1000);
    this.timeEl.textContent = '⏱️ ' + Math.ceil(left);
    this.barFill.style.width = (left / this.sec) * 100 + '%';
    this.bar.classList.toggle('drain', left < 10);
    // The points roll up to the real total.
    if (this.shownPts < this.pts) this.shownPts = Math.min(this.pts, this.shownPts + Math.max(10, Math.ceil((this.pts - this.shownPts) / 3)));
    this.ptsEl.textContent = `⭐ ${this.shownPts.toLocaleString('en-US')}/${this.goal.toLocaleString('en-US')}`;
    this.ptsEl.classList.toggle('m3-passed', this.shownPts >= this.goal);
    this.timeEl.classList.toggle('m3-hurry', left > 0 && left < 10);
    const sec = Math.ceil(left);
    if (sec !== this.lastSec) { this.lastSec = sec; if (sec > 0 && sec <= 5 && !this.over) this.snd.tick(); }
    if (!this.busy && this.sel < 0 && now - this.idleAt > HINT_MS && !this.boardEl.querySelector('.m3-hint')) {
      const m = findMove(this.board);
      if (m) for (const i of m) this.tiles[i].classList.add('m3-hint');
    }
    if (left <= 0 && !this.over) {
      this.over = true;
      clearInterval(this.timer);
      const end = () => (this.busy ? setTimeout(end, 100) : this._end());
      end();
    }
  }

  _end() {
    this.snd.end();
    this._toast(t('match3.timeUp'));
    setTimeout(() => { this._uncover(); this.onEnd?.({ pts: this.pts, moves: this.moves, filled: this.filled, stage: this.stage }); }, 900);
  }

  _draw(fall) {
    for (let i = 0; i < W * H; i++) {
      const s = this.tiles[i];
      s.textContent = this.pics ? '' : this.foods[this.board[i]];
      s.parentNode.dataset.k = this.board[i]; // (the plate's colour, .m3-arctic)
      s.className = 'm3-tile';
      s.style.transition = 'none';
      s.style.transform = fall?.[i] ? `translateY(${-fall[i] * 100 * this._ry()}%)` : '';
    }
    if (fall) {
      void this.boardEl.offsetWidth; // (start from above, then fall)
      for (let i = 0; i < W * H; i++) {
        const s = this.tiles[i];
        const ms = 120 + fall[i] * 45;
        s.style.transition = fall[i] ? `transform ${ms}ms cubic-bezier(.5,0,.8,1.2)` : '';
        s.style.transform = '';
        if (fall[i]) setTimeout(() => s.classList.add('m3-land'), ms); // (a little squash where it lands)
      }
    }
  }

  // The tickets, all at once (from stage 3; before that any line scores and
  // the strip says so). bump: a class for the strip's little jump.
  _drawOrder(bump) {
    const o = this.orders;
    if (bump) { this.orderEl.classList.remove(bump); void this.orderEl.offsetWidth; this.orderEl.classList.add(bump); }
    this.orderEl.classList.toggle('m3-free', !o.tickets.length);
    if (!o.tickets.length) { this.orderEl.replaceChildren(el('span', 'm3-order-t', '✨ ' + t('match3.free'))); return; }
    const row = el('span', 'm3-order-want');
    for (const tk of o.tickets) {
      const face = el('em', null, this.pics ? '' : this.foods[tk.kind]);
      face.dataset.k = tk.kind;
      const bar = el('b', 'm3-ticket-bar');
      const fill = el('i');
      fill.style.width = ticketShare(tk) * 100 + '%';
      bar.append(fill);
      const one = el('span', 'm3-ticket');
      one.append(face, el('strong', null, `${Math.min(tk.got, tk.need)}/${tk.need}`), bar);
      row.append(one);
    }
    this.orderEl.replaceChildren(el('span', 'm3-order-t', '🧾'), row);
  }

  _toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.remove('show');
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');
  }

  // A guest's word, big over the board, said aloud in Korean.
  _praise(level) {
    const p = this.praise[Math.min(level, this.praise.length - 1)];
    const b = el('div', 'm3-praise');
    const mean = t(p.key);
    b.append(el('strong', null, p.ko));
    if (mean !== p.ko) b.append(el('small', null, mean)); // (the meaning, in another language)
    this.boardEl.append(b);
    setTimeout(() => b.remove(), 1200);
    if (this.sfx?.on === false) return;
    try {
      const u = new SpeechSynthesisUtterance(p.ko);
      u.lang = 'ko-KR'; u.rate = 1.1; u.pitch = 1.35; u.volume = 0.9;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { /* no voice here */ }
  }

  // Sparks and a "+n" where dishes were served.
  _burst(cells, pts, chain) {
    const size = 100 / W;
    let cx = 0, cy = 0;
    for (const c of cells) {
      const x = (c % W + 0.5) * size, y = (((c / W) | 0) + 0.5) * size;
      cx += x; cy += y;
      for (let k = 0; k < 3; k++) {
        const sp = el('i', 'm3-spark', k || this.pics ? '' : this.foods[this.board[c]]);
        if (!k && this.pics) { sp.dataset.k = this.board[c]; sp.classList.add('m3-face'); }
        if (k) sp.classList.add('m3-dot');
        const a = this.rand() * Math.PI * 2, d = 30 + this.rand() * 40;
        sp.style.left = x + '%'; sp.style.top = y + '%';
        sp.style.setProperty('--dx', Math.cos(a) * d + 'px');
        sp.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px');
        this.boardEl.append(sp);
        setTimeout(() => sp.remove(), 650);
      }
    }
    const f = el('b', 'm3-float' + (chain >= 2 ? ' m3-big' : ''), '+' + pts);
    f.style.left = cx / cells.length + '%'; f.style.top = cy / cells.length + '%';
    this.boardEl.append(f);
    setTimeout(() => f.remove(), 950);
    if (chain >= 2) { this.boardEl.classList.remove('m3-shake'); void this.boardEl.offsetWidth; this.boardEl.classList.add('m3-shake'); }
  }

  _select(i) {
    if (this.sel >= 0) this.tiles[this.sel].classList.remove('m3-sel');
    this.sel = i;
    if (i >= 0) this.tiles[i].classList.add('m3-sel');
  }

  // Swipe one dish onto its neighbour, or tap two neighbours.
  _input() {
    let down = null;
    const cellOf = (e) => {
      const c = e.target.closest?.('.m3-cell');
      return c ? Number(c.dataset.i) : -1;
    };
    this.boardEl.addEventListener('pointerdown', (e) => {
      const i = cellOf(e);
      if (i < 0 || this.busy || this.over) return;
      down = { i, x: e.clientX, y: e.clientY };
      this.boardEl.setPointerCapture?.(e.pointerId);
      e.preventDefault();
    });
    this.boardEl.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      const size = this.boardEl.clientWidth / W;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < size * 0.4) return;
      const x = down.i % W, y = (down.i / W) | 0;
      const [tx, ty] = Math.abs(dx) > Math.abs(dy) ? [x + Math.sign(dx), y] : [x, y + Math.sign(dy)];
      const from = down.i;
      down = null;
      if (tx < 0 || ty < 0 || tx >= W || ty >= H) return;
      this._select(-1);
      this._try(from, ty * W + tx);
    });
    const up = (e) => {
      if (!down) return;
      const i = down.i;
      down = null;
      if (e.type === 'pointercancel') return;
      if (this.sel < 0) this._select(i);
      else if (this.sel === i) this._select(-1);
      else if (neighbours(this.sel, i)) { const a = this.sel; this._select(-1); this._try(a, i); }
      else this._select(i);
    };
    this.boardEl.addEventListener('pointerup', up);
    this.boardEl.addEventListener('pointercancel', up);
  }

  // Slide two tiles toward each other's places (half way and back on a no).
  async _slide(a, b, back) {
    const ax = a % W, ay = (a / W) | 0, bx = b % W, by = (b / W) | 0;
    const k = back ? 0.45 : 1;
    const ta = this.tiles[a], tb = this.tiles[b];
    for (const [s, dx, dy] of [[ta, bx - ax, by - ay], [tb, ax - bx, ay - by]]) {
      s.style.transition = 'transform 120ms ease-out';
      s.style.transform = `translate(${dx * 100 * k}%, ${dy * 100 * k * this._ry()}%)`;
    }
    await wait(125);
    if (back) {
      for (const s of [ta, tb]) s.style.transform = '';
      await wait(125);
    }
  }

  async _try(a, b) {
    if (this.busy || this.over) return;
    this.idleAt = performance.now();
    for (const s of this.boardEl.querySelectorAll('.m3-hint')) s.classList.remove('m3-hint');
    const r = play(this.board, a, b, this.kinds, this.orders, this.rand);
    this.busy = true;
    if (!r) {
      this.snd.bad();
      await this._slide(a, b, true);
      for (const i of [a, b]) { this.tiles[i].classList.remove('m3-no'); void this.tiles[i].offsetWidth; this.tiles[i].classList.add('m3-no'); }
      this.busy = false;
      return;
    }
    this.moves++;
    this.snd.swap();
    await this._slide(a, b, false);
    const before = this.orders.tickets.reduce((n, tk) => n + tk.got, 0);
    let shown = this.board.slice();
    [shown[a], shown[b]] = [shown[b], shown[a]];
    this.board = shown;
    this._draw();
    for (const st of r.steps) {
      if (st.shuffled) this._toast(t('match3.shuffle'));
      else {
        for (const c of st.cleared) this.tiles[c].classList.add('m3-pop');
        this._burst(st.cleared, st.cleared.length * 10 * st.chain, st.chain);
        this.snd.boom(st.chain, st.cleared.length);
        if (st.chain >= 2) this._toast(t('match3.combo', { n: st.chain }));
        if (st.chain >= 2 || st.cleared.length >= 5) this._praise(Math.max(st.chain - 2, st.cleared.length >= 6 ? 1 : 0));
        await wait(220);
      }
      this.board = st.board;
      this._draw(st.fall);
      await wait(st.shuffled ? 450 : 230);
    }
    this.board = r.board;
    this.pts += r.pts;
    this.filled += r.filled;
    this.orders = r.orders;
    if (r.filled) { this.snd.served(); this._toast(t(this.keys[1], { n: r.served[0] })); }
    this._drawOrder(r.filled ? 'm3-done' : r.orders.tickets.reduce((n, tk) => n + tk.got, 0) > before ? 'm3-bump' : null);
    this.busy = false;
    this.idleAt = performance.now();
  }
}
