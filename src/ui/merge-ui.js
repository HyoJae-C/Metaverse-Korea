// One round of packing the convenience store's crate (rules and physics in
// core/merge.js), drawn in the job panel as a screen of its own like the
// match-3 round (ui/match3-ui.js, whose words, sounds and screen it shares).
// Slide the thing in hand left and right over the crate and let go (arrow
// keys and space too). Loaded with the job panel, not with the start screen.
import { ROUND_SEC, BOX_W, GOODS, DROP_MS, FULL_MS, lineY, newRound, drop, step, clampX } from '../core/merge.js';
import { t } from '../core/i18n.js';
import { match3Sound } from './match3-sound.js';
import { stageChip, adSpot } from './match3-ui.js';
import './match3.css';
import './merge.css';

// Each kind's colour: strong ones (Yozi 2026-12-24: "이런 게임은 채도가 강해야
// 재밌다"), small to big.
export const COLORS = ['#ff3d6e', '#ff8a1f', '#ffd21f', '#3ddc4e', '#19c8ff', '#4c6bff', '#b04cff', '#ff4cc8'];
// What the manager says after a big merge (said in Korean).
const PRAISE = [
  { ko: '좋아요!', key: 'match3.good', kind: 4 },
  { ko: '대박!', key: 'match3.wow', kind: 5 },
  { ko: '최고예요!', key: 'match3.top', kind: 6 },
];

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

export class MergeRound {
  // root: where to draw; onEnd({ pts, moves, stage }); sfx: the game's Sfx;
  // stage, goal (points to go on), bonus (% more pay): the caller's.
  constructor({ root, onEnd, rand = Math.random, sec = ROUND_SEC, sfx = null, stage = 1, goal = 800, bonus = 0 }) {
    Object.assign(this, { root, onEnd, rand, sec, sfx, stage, goal, bonus });
    this.snd = match3Sound(sfx);
  }
  get pts() { return this.st?.pts || 0; }
  get moves() { return this.st?.moves || 0; }

  start() {
    this.st = newRound(this.rand, this.stage, this.push);
    this.shownPts = 0; this.over = false; this.holdUntil = 0; this.handX = BOX_W / 2; this.fx = [];
    this.endAt = performance.now() + this.sec * 1000;

    const brand = el('div', 'm3-brand');
    brand.setAttribute('aria-hidden', 'true');
    const word = el('b');
    for (const ch of 'MODU SEOUL') word.append(el('span', null, ch));
    brand.append(el('i', null, '🏪'), word, el('i', null, '📦'));
    const top = el('div', 'm3-top');
    this.timeEl = el('strong', 'm3-time');
    this.ptsEl = el('strong', 'm3-pts');
    top.append(this.timeEl, stageChip(this.stage, this.bonus), this.ptsEl);
    this.bar = el('div', 'fish-meter m3-bar');
    this.barFill = el('i');
    this.bar.append(this.barFill);

    this.nextEl = el('div', 'mg-next');
    this.boxEl = el('div', 'mg-box');
    this.cv = el('canvas', 'mg-canvas');
    this.toastEl = el('div', 'm3-toast');
    this.boxEl.append(this.cv, this.toastEl);

    const at = (e) => this._at(e);
    this.cv.addEventListener('pointerdown', (e) => { e.preventDefault(); this.cv.setPointerCapture?.(e.pointerId); this.aiming = true; this.handX = at(e); });
    this.cv.addEventListener('pointermove', (e) => { if (this.aiming || e.pointerType === 'mouse') this.handX = at(e); });
    this.cv.addEventListener('pointerup', (e) => { if (!this.aiming) return; this.aiming = false; this.handX = at(e); this._drop(); });
    this.cv.addEventListener('pointercancel', () => { this.aiming = false; });
    this.onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); this.handX += e.key === 'ArrowLeft' ? -0.35 : 0.35; }
      else if ((e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this._drop(); }
    };
    window.addEventListener('keydown', this.onKey);

    this.wrapEl = el('div', 'm3-game mg-game');
    this.wrapEl.append(brand, adSpot('mart'), top, this.bar, this.nextEl, this.boxEl);
    this.root.append(this.wrapEl);
    this.host = this.root.closest('.sheet, .arc-panel') || this.root;
    this.host.classList.add('m3-full', 'mg-screen');
    document.documentElement.classList.add('game-covered'); // (the 3D world behind draws 4 times a second: game/taxi.js)
    this._drawNext();
    this.last = performance.now();
    this._hud();
    this.timer = setInterval(() => this._hud(), 100);
    const loop = (now) => {
      if (this.stopped) return;
      this._frame(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  // Where over the crate a touch points, in the crate's units.
  _at(e) { const r = this.cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * BOX_W; }

  _uncover() {
    this.host?.classList.remove('m3-full', 'mg-screen');
    document.documentElement.classList.remove('game-covered');
    window.removeEventListener('keydown', this.onKey);
  }
  stop() { clearInterval(this.timer); cancelAnimationFrame(this.raf); this.stopped = true; this.over = true; this._uncover(); }

  _hud() {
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
    setTimeout(() => { const play = { pts: this.st.pts, moves: this.st.moves, stage: this.stage }; this.stop(); this.onEnd?.(play); }, 900);
  }

  _drawNext() {
    this.nextEl.replaceChildren(el('small', null, t('match3.next1')), el('span', null, GOODS[this.st.next].emoji));
    this.nextEl.style.setProperty('--c', COLORS[this.st.next]);
  }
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
    this.boxEl.append(b);
    setTimeout(() => b.remove(), 1200);
    if (this.sfx?.on === false) return;
    try {
      const u = new SpeechSynthesisUtterance(p.ko);
      u.lang = 'ko-KR'; u.rate = 1.1; u.pitch = 1.35; u.volume = 0.9;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    } catch { /* no voice here */ }
  }

  _drop() {
    const now = performance.now();
    if (this.over || now < this.holdUntil) return;
    this.holdUntil = now + DROP_MS;
    if (!drop(this.st, this.handX, this.rand)) return;
    this.snd.swap();
    this._drawNext();
  }

  _frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.over) step(this.st, dt);
    for (const ev of this.st.events) {
      if (ev.type === 'full') { this.snd.bad(); this._toast('📦 ' + t('match3.crateFull')); this.boxEl.classList.remove('mg-shake'); void this.boxEl.offsetWidth; this.boxEl.classList.add('mg-shake'); continue; }
      this.fx.push({ x: ev.x, y: ev.y, pts: ev.pts, at: now, c: COLORS[ev.kind ?? COLORS.length - 1] });
      this.snd.boom(Math.min(6, (ev.kind ?? 7) - 0), 3);
      const p = [...PRAISE].reverse().find((q) => (ev.kind ?? 7) >= q.kind);
      if (ev.type === 'sold') { this.snd.served(); this._toast('🎂 ' + t('match3.sold', { n: ev.pts })); }
      if (p && (ev.kind === p.kind || ev.type === 'sold')) this._praise(p);
    }
    this.st.events.length = 0;
    this._paint(now);
  }

  _paint(now) {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext('2d'), u = cv.width / BOX_W;
    g.clearRect(0, 0, cv.width, cv.height);
    // the line a full crate crosses
    const warn = this.st.over / FULL_MS;
    g.setLineDash([u * 0.18, u * 0.14]);
    g.lineWidth = Math.max(2, u * 0.05);
    g.strokeStyle = warn > 0 ? `rgba(255, 70, 70, ${0.5 + 0.5 * Math.sin(now / 70)})` : 'rgba(255, 255, 255, 0.28)';
    const ly = lineY(this.stage) * u;
    g.beginPath(); g.moveTo(0, ly); g.lineTo(cv.width, ly); g.stroke();
    g.setLineDash([]);
    const thing = (kind, x, y, scale = 1, alpha = 1) => {
      const r = GOODS[kind].r * u * scale;
      g.globalAlpha = alpha;
      g.fillStyle = COLORS[kind];
      g.beginPath(); g.arc(x * u, y * u, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255, 255, 255, 0.28)';
      g.beginPath(); g.arc(x * u - r * 0.3, y * u - r * 0.34, r * 0.34, 0, Math.PI * 2); g.fill();
      g.lineWidth = Math.max(1.5, r * 0.09); g.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      g.beginPath(); g.arc(x * u, y * u, r - g.lineWidth / 2, 0, Math.PI * 2); g.stroke();
      g.font = `${Math.round(r * 1.15)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#000';
      g.fillText(GOODS[kind].emoji, x * u, y * u + r * 0.06);
      g.globalAlpha = 1;
    };
    // the thing in hand, and where it will fall
    if (!this.over) {
      const kind = this.st.hand, ready = now >= this.holdUntil && this.st.t >= (this.st.wait || 0);
      this.handX = clampX(this.handX, kind);
      g.strokeStyle = 'rgba(255, 255, 255, 0.22)'; g.lineWidth = Math.max(1, u * 0.03);
      g.beginPath(); g.moveTo(this.handX * u, GOODS[kind].r * u); g.lineTo(this.handX * u, cv.height); g.stroke();
      thing(kind, this.handX, GOODS[kind].r * 0.6 + 0.05, 1, ready ? 1 : 0.35);
    }
    for (const it of this.st.items) {
      const age = (this.st.t - it.born) * 1000;
      thing(it.kind, it.x, it.y, age < 140 ? 0.75 + 0.25 * (age / 140) : 1);
    }
    // points floating up from a merge
    this.fx = this.fx.filter((f) => now - f.at < 800);
    for (const f of this.fx) {
      const k = (now - f.at) / 800;
      g.globalAlpha = 1 - k;
      g.strokeStyle = f.c; g.lineWidth = u * 0.08 * (1 - k);
      g.beginPath(); g.arc(f.x * u, f.y * u, u * (0.5 + 1.4 * k), 0, Math.PI * 2); g.stroke();
      g.font = `900 ${Math.round(u * 0.5)}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = u * 0.09; g.strokeStyle = 'rgba(0, 0, 0, 0.8)'; g.fillStyle = '#ffe94a';
      g.strokeText('+' + f.pts, f.x * u, (f.y - 0.4 - k) * u);
      g.fillText('+' + f.pts, f.x * u, (f.y - 0.4 - k) * u);
      g.globalAlpha = 1;
    }
  }
}
