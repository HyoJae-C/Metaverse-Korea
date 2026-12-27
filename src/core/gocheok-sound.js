// The sound of the concert in Gocheok Sky Dome. In the show Yozi's songs are
// streamed from their files (core/gocheok-show.js SONGS); a rehearsal, or a
// song that won't load, gets a plain beat of the same tempo made live with the
// clubs' instruments. Both run on the clock, so everyone inside hears the same
// moment, and the light sticks can keep its beat.
import { ClubMusic, songPatterns, scaleNote } from './club-music.js';
import { SONGS, partsOf } from './gocheok-show.js';

const SECTION = { intro: 'intro', verse: 'verse', pre: 'build', chorus: 'drop', bridge: 'break', outro: 'outro' }; // (the clubs' names for them)
const LOUD = 0.42, SONG_LOUD = 0.6;

export class GocheokSound extends ClubMusic {
  constructor(now) {
    super();
    this.now = now; // () → core/gocheok-show.js showAt(), `ahead` seconds from now
    this.el = null; // the <audio> the songs stream through (decoded whole, a song is 70 MB)
    this.key = '';
  }

  async start() {
    this.key = ''; this.level = 1;
    if (!this.ctx && !this._init()) return false;
    if (!this.el) {
      this.el = new Audio(); this.el.preload = 'auto';
      this.song$ = this.ctx.createGain();
      this.ctx.createMediaElementSource(this.el).connect(this.song$).connect(this.ctx.destination);
      this.el.addEventListener('error', () => { if (this.on && this.el.dataset.song) { console.warn('song', this.el.dataset.song); this.bad = this.el.dataset.song; this.key = ''; } });
    }
    this.bad = '';
    this.song$.gain.value = this.muted ? 0 : SONG_LOUD;
    // Phones may refuse to play outside a tap: the next tap (the light stick's) starts it.
    this.unlock ||= () => { if (this.waiting) this._play$(); };
    addEventListener('pointerdown', this.unlock); addEventListener('keydown', this.unlock);
    return super.start('kpop');
  }
  stop() {
    super.stop(); this._cut();
    if (this.el) { delete this.el.dataset.song; this.el.removeAttribute('src'); }
    removeEventListener('pointerdown', this.unlock); removeEventListener('keydown', this.unlock);
  }

  _syncAt() { /* (the show's clock leads, in _schedule) */ }

  // The file for a moment of the show, or null for the plain beat.
  // (With the music off nothing is downloaded.)
  _file(st) { const f = !this.muted && st.live && st.song >= 0 && SONGS[st.song].file; return f && f !== this.bad ? f : null; }
  _load(file) { if (this.el.dataset.song === file) return; this.el.dataset.song = file; this.el.src = file; this.el.load(); }
  // (for tests) where the file is, and where the clock wants it.
  where() { const st = this.now(0); return this.playing && !this.el.paused ? { file: this.el.dataset.song, at: this.el.currentTime, want: st.pt, song: st.song } : null; }
  _play$() { this.waiting = false; this.el.play().catch(() => { this.waiting = this.playing; }); }
  _cut() { this.playing = this.waiting = false; this.el?.pause(); }

  // Keep the file on the clock: a small drift is played off, a big one jumped.
  _follow(st) {
    const el = this.el, want = st.pt - 0.1 + (this.ctx.outputLatency || this.ctx.baseLatency || 0);
    if (el.paused || el.seeking || el.readyState < 3) { if (el.paused && !this.waiting && !el.ended && want < st.len - 1) this._play$(); return; }
    const d = el.currentTime - want;
    if (Math.abs(d) > 0.3) { if (this.ctx.currentTime - (this.jumped || -9) > 2) { this.jumped = this.ctx.currentTime; el.currentTime = Math.max(0, want + 0.05); } return; }
    el.playbackRate = Math.abs(d) < 0.03 ? 1 : 1 - Math.max(-0.04, Math.min(0.04, d * 0.4));
  }

  _schedule() {
    if (!this.on) return;
    const t = this.ctx.currentTime, st = this.now(0.1), at = t + 0.1;
    this._level(st.live ? 1 : 0.3); // (a rehearsal: quieter)
    const soon = this.now(20); if (this._file(soon) && !this.playing) this._load(this._file(soon));
    const key = st.song < 0 ? st.part : st.k + ':' + st.part + st.song + ':' + Math.round(st.t - st.pt);
    if (key !== this.key) { this.key = key; this._cut(); this._begin(st, at); }
    if (st.part === 'call') { this._chant(st, at); return; }
    if (this._file(st)) { this._follow(st); return; }
    if (st.song < 0) return;
    if (this.nextTime < t - 0.3) this._begin(st, at); // (after a hidden tab: back to the clock)
    while (this.nextTime < t + 0.2 && this.step < this.total) { this._step(this.step++, this.nextTime); this.nextTime += this.stepDur; }
  }

  _begin(st, at) {
    this.beatN = -1;
    if (st.song < 0) return;
    const song = SONGS[st.song];
    if (this._file(st)) {
      this._load(song.file);
      this.el.currentTime = Math.max(0, st.pt - 0.05); this.el.playbackRate = 1;
      this.playing = true; this._play$();
      return;
    }
    this.parts = partsOf(song);
    this.pat = songPatterns('kpop', { seed: st.song * 5 + 3 });
    this.track = { ...song };
    this.stepDur = 60 / song.bpm / 4;
    this.total = Math.floor(st.len / this.stepDur);
    this.step = Math.max(0, Math.ceil(st.pt / this.stepDur - 1e-6));
    this.nextTime = at - st.pt + this.step * this.stepDur;
  }

  _step(s, t) {
    const song = this.track, at = s * this.stepDur + 1e-3, part = this.parts.findLast((p) => at >= p.from), name = SECTION[part.name];
    const bar = Math.floor(s / 16), e = s % 16, first = Math.round(part.from / this.stepDur / 16), bars = Math.max(1, Math.round(part.len / this.stepDur / 16));
    const sec = { name, bar: bar - first, bars }, p = (sec.bar * 16 + e) / (bars * 16);
    const note = (step, oct = 0) => scaleNote(song.key, song.prog[bar % 4] + step, !!song.major) + 12 * oct, chord = (oct) => [0, 2, 4].map((k) => note(k, oct));
    if (e === 0 && sec.bar === 0 && name === 'drop') this._crash(t);
    this._kpop(sec, p, sec.bar === bars - 1, e, t, note, chord, name === 'outro' ? 1 - p * 0.7 : 1, bar);
  }

  // "En-core!": the crowd claps and shouts, twice as fast at the end.
  _chant(st, at) {
    const beat = Math.floor(st.pt / 0.5);
    if (beat === this.beatN || st.pt < 1.5) return;
    this.beatN = beat;
    if (beat % 4 !== 3) this._clap(at, 0.5); if (beat % 4 === 0) this._hey(at);
  }

  _level(k) {
    if (this.level === k || this.muted) { this.level = k; return; }
    this.level = k;
    this.master.gain.setTargetAtTime(LOUD * k, this.ctx.currentTime, 0.5);
  }
  setMuted(m) { if (m !== this.muted) this.key = ''; super.setMuted(m); if (this.song$) this.song$.gain.setTargetAtTime(m ? 0 : SONG_LOUD, this.ctx.currentTime, 0.1); if (!m && this.level !== 1) { const k = this.level; this.level = 1; setTimeout(() => this.on && !this.muted && this._level(k), 350); } }
}
