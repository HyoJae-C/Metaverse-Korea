// The sound of the concert in Gocheok Sky Dome. In the show Yozi's songs are
// played from their files (core/gocheok-show.js SONGS), each downloaded whole
// before it starts, so the network can't stop it; a rehearsal, or a song that
// won't load, gets a plain beat of the same tempo made live with the
// clubs' instruments. Both run on the clock, so everyone inside hears the same
// moment, and the light sticks can keep its beat.
import { ClubMusic, songPatterns, scaleNote } from './club-music.js';
import { SONGS, partsOf } from './gocheok-show.js';

const SECTION = { intro: 'intro', verse: 'verse', pre: 'build', chorus: 'drop', bridge: 'break', outro: 'outro' }; // (the clubs' names for them)
const LOUD = 0.42, SONG_LOUD = 0.6;
const EARLY = 90; // (s) a song is fetched this long before it is due


export class GocheokSound extends ClubMusic {
  constructor(now) {
    super();
    this.now = now; // () → core/gocheok-show.js showAt(), `ahead` seconds from now
    this.el = null; // the <audio> the songs play through (decoded whole, a song is 70 MB)
    this.key = '';
    this.off = this.jumped = this.settle = 0; // (_follow)
    this.urls = new Map(); // file → its blob's address ('' while it downloads)
  }

  // A bigger sound buffer than a game's usual one: the hall is heavy to draw,
  // and nothing here has to answer a tap at once (_follow makes up for it).
  _init(ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    return super._init(ctx || (AC && new AC({ latencyHint: 'playback' })));
  }

  async start() {
    this.key = ''; this.level = 1;
    if (!this.ctx && !this._init()) return false;
    if (!this.el) {
      this.el = new Audio(); this.el.preload = 'auto';
      this.song$ = this.ctx.createGain();
      this.ctx.createMediaElementSource(this.el).connect(this.song$).connect(this.ctx.destination);
      this.el.addEventListener('error', () => { if (this.on && this.el.dataset.song) { this._fail(this.el.dataset.song); } });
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
    for (const u of this.urls.values()) if (u) URL.revokeObjectURL(u);
    this.urls = new Map();
    removeEventListener('pointerdown', this.unlock); removeEventListener('keydown', this.unlock);
  }

  _syncAt() { /* (the show's clock leads, in _schedule) */ }

  // The file for a moment of the show, or null for the plain beat.
  // (With the music off nothing is downloaded.)
  _file(st) { const f = !this.muted && st.live && st.song >= 0 && SONGS[st.song].file; return f && f !== this.bad ? f : null; }
  _fail(file) { console.warn('song', file); this.bad = file; this.key = ''; }
  // Is the song here? (The first ask starts its download.)
  _have(file) {
    const urls = this.urls;
    if (!urls.has(file)) {
      urls.set(file, '');
      fetch(file).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { if (urls === this.urls) urls.set(file, URL.createObjectURL(b)); })
        .catch(() => { if (urls === this.urls) { urls.delete(file); this._fail(file); } }); // (left the hall meanwhile: nothing to do)
    }
    return urls.get(file);
  }
  _load(file) { if (this.el.dataset.song === file) return; this.el.dataset.song = file; this.el.src = this.urls.get(file); this.el.load(); }
  // (for tests) where the file is, and where the clock wants it.
  where() { const st = this.now(0); return this.playing && !this.el.paused ? { file: this.el.dataset.song, at: this.el.currentTime, want: st.pt, song: st.song } : null; }
  _play$() { this.waiting = false; this.el.play().catch(() => { this.waiting = this.playing; }); }
  _cut() { this.playing = this.waiting = false; this.el?.pause(); }

  // Keep the file on the clock. Every jump is a hole of about 0.1 s in the
  // song, and every change of speed can be heard a little, so both are rare:
  // the drift is measured smoothly (a browser's latency figure hops about),
  // a small one is left alone, a bigger one is played off at a steady speed,
  // and only one of over a second (a computer that slept) is jumped.
  _follow(st) {
    const el = this.el, t = this.ctx.currentTime, raw = this.ctx.outputLatency || this.ctx.baseLatency || 0;
    this.late = this.late === undefined ? raw : this.late + (raw - this.late) * 0.02;
    const want = st.pt - 0.1 + this.late;
    if (el.paused || el.seeking || el.readyState < 3) { if (el.paused && !this.waiting && !el.ended && want < st.len - 1) this._play$(); return; }
    if (this.settle > 0) { // just started, maybe late (a busy page): put right at once, twice at most
      const d = el.currentTime - want;
      if (Math.abs(d) < 0.15) this.settle = 0; else { this.settle--; this.jumped = t; el.currentTime = Math.max(0, want + 0.05); return; }
    }
    this.off += (el.currentTime - want - this.off) * 0.1;
    const off = Math.abs(this.off);
    if (off > 1) { if (t - this.jumped > 5) { this.jumped = t; this.off = 0; el.playbackRate = 1; el.currentTime = Math.max(0, want + 0.05); } return; }
    const fix = off < 0.015 ? 0 : off > 0.25 ? 0.02 : off > 0.07 || el.playbackRate !== 1 ? 0.01 : 0;
    const rate = 1 - Math.sign(this.off) * fix;
    if (el.playbackRate !== rate) el.playbackRate = rate;
  }

  _schedule() {
    if (!this.on) return;
    const t = this.ctx.currentTime, st = this.now(0.1), at = t + 0.1;
    this._level(st.live ? 1 : 0.3); // (a rehearsal: quieter)
    const soon = this._file(this.now(EARLY)); if (soon && this._have(soon) && !this.playing) this._load(soon);
    const key = st.song < 0 ? st.part : st.k + ':' + st.part + st.song + ':' + Math.round(st.t - st.pt);
    if (key !== this.key) { this.key = key; this._cut(); this._begin(st, at); }
    if (st.part === 'call') { this._chant(st, at); return; }
    if (this._file(st)) { if (this.playing) this._follow(st); else this._sing(st); return; }
    if (st.song < 0) return;
    if (this.nextTime < t - 0.3) this._begin(st, at); // (after a hidden tab: back to the clock)
    while (this.nextTime < t + 0.2 && this.step < this.total) { this._step(this.step++, this.nextTime); this.nextTime += this.stepDur; }
  }

  _begin(st, at) {
    this.beatN = -1;
    if (st.song < 0) return;
    const song = SONGS[st.song];
    if (this._file(st)) { this._sing(st); return; }
    this.parts = partsOf(song);
    this.pat = songPatterns('kpop', { seed: st.song * 5 + 3 });
    this.track = { ...song };
    this.stepDur = 60 / song.bpm / 4;
    this.total = Math.floor(st.len / this.stepDur);
    this.step = Math.max(0, Math.ceil(st.pt / this.stepDur - 1e-6));
    this.nextTime = at - st.pt + this.step * this.stepDur;
  }

  // Start the song's file where the clock is, once it is here.
  _sing(st) {
    const file = SONGS[st.song].file;
    if (!this._have(file)) return;
    this._load(file);
    this.el.preservesPitch = false; // (stretching the sound instead is what one hears)
    this.el.currentTime = Math.max(0, st.pt - 0.05); this.el.playbackRate = 1;
    this.off = 0; this.jumped = this.ctx.currentTime; this.settle = 2;
    this.playing = true; this._play$();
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
