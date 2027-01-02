// The home piano's keys (game/home-fun.js): play what you like, or follow an
// old song by its glowing keys. Touch (several fingers), mouse or keyboard.
import { CODES, KEYS, SONGS } from '../core/piano.js';
import './home-fun.css';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const LETTER = Object.fromEntries(Object.entries(CODES).map(([c, n]) => [n, c === 'Semicolon' ? ';' : c.slice(3)]));

export class PianoUI {
  constructor({ root, tx, onNote, onDone }) {
    Object.assign(this, { root, tx, onNote, onDone, song: null, at: 0 });
    root.className = 'piano-sheet';
  }
  get open() { return !this.root.hidden; }
  show() {
    const { root, tx } = this;
    root.hidden = false;
    const x = el('button', 'hf-x', '✕'); x.setAttribute('aria-label', tx('close')); x.onclick = () => this.close();
    this.songs = el('div', 'piano-songs');
    for (const k of ['free', ...Object.keys(SONGS)]) {
      const b = el('button', null, tx(k)); b.dataset.k = k;
      b.onclick = () => this.pick(k === 'free' ? null : k);
      this.songs.append(b);
    }
    this.note = el('p', 'piano-note'); this.note.setAttribute('aria-live', 'polite');
    this.bar = el('div', 'piano-bar'); this.bar.append(el('i'));
    this.keys = el('div', 'piano-keys');
    const whites = KEYS.filter((k) => !k.black).length;
    let w = 0;
    for (const k of KEYS) {
      const b = el('button', k.black ? 'black' : 'white');
      b.dataset.n = k.midi; b.tabIndex = -1;
      b.setAttribute('aria-label', 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[k.midi % 12] + Math.floor(k.midi / 12 - 1));
      b.append(el('span', null, LETTER[k.midi]));
      if (k.black) b.style.left = (w / whites) * 100 + '%'; else w++;
      this.keys.append(b);
    }
    // (a finger slid along the keys plays each one it comes to)
    const fingers = new Map(), under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.piano-keys button');
    this.keys.onpointerdown = (e) => { const b = under(e); e.preventDefault(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); if (b) { fingers.set(e.pointerId, b); this.play(+b.dataset.n); } };
    this.keys.onpointermove = (e) => { if (!fingers.has(e.pointerId)) return; const b = under(e); if (b && b !== fingers.get(e.pointerId)) { fingers.set(e.pointerId, b); this.play(+b.dataset.n); } };
    this.keys.onpointerup = this.keys.onpointercancel = this.keys.onpointerleave = (e) => { if (e.type !== 'pointerleave' || e.pointerType === 'mouse') fingers.delete(e.pointerId); };
    this.keys.oncontextmenu = (e) => e.preventDefault();
    root.replaceChildren(x, this.songs, this.note, this.bar, this.keys);
    window.addEventListener('keydown', this._key, true);
    this.pick(this.song);
  }
  close() {
    window.removeEventListener('keydown', this._key, true);
    this.root.hidden = true; this.root.replaceChildren();
  }
  // (caught before the game's own keys: you stay on the stool)
  _key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); this.close(); return; }
    const n = CODES[e.code];
    if (n == null) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat) this.play(n);
  };
  pick(k) {
    this.song = k; this.at = 0;
    for (const b of this.songs.children) b.setAttribute('aria-pressed', String(b.dataset.k === (k || 'free')));
    this.note.textContent = this.tx(k ? 'follow' : 'heard');
    this.paint();
  }
  paint() {
    const list = SONGS[this.song], next = list?.[this.at];
    for (const b of this.keys.children) b.classList.toggle('next', +b.dataset.n === next);
    this.bar.hidden = !list;
    this.bar.firstChild.style.width = (list ? (this.at / list.length) * 100 : 0) + '%';
  }
  play(n) {
    this.onNote(n);
    const b = this.keys.querySelector(`[data-n="${n}"]`);
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
    const list = SONGS[this.song];
    if (!list || this.at >= list.length || list[this.at] !== n) return;
    this.at++;
    if (this.at === list.length) { this.note.textContent = '👏 ' + this.tx('bravo'); this.onDone?.(); setTimeout(() => { if (this.open && this.at === list.length) { this.at = 0; this.paint(); } }, 1800); }
    this.paint();
  }
}
