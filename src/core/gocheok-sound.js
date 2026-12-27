// The sound of the concert in Gocheok Sky Dome. A song with a file (Yozi's:
// core/gocheok-show.js SONGS) plays it; until then a plain beat of the same
// tempo stands in, made live with the clubs' instruments. Both run on the
// clock, so everyone inside hears the same moment, and the light sticks can
// keep its beat.
import { ClubMusic, songPatterns, scaleNote } from './club-music.js';
import { SONGS, partsOf } from './gocheok-show.js';

const SECTION = { intro: 'intro', verse: 'verse', pre: 'build', chorus: 'drop', bridge: 'break', outro: 'outro' }; // (the clubs' names for them)
const LOUD = 0.42;

export class GocheokSound extends ClubMusic {
  constructor(now) {
    super();
    this.now = now; // () → core/gocheok-show.js showAt(), `ahead` seconds from now
    this.files = new Map(); // song → its decoded file (a promise)
    this.key = '';
  }

  async start() { this.key = ''; this.level = 1; return super.start('kpop'); }
  stop() { super.stop(); this._cut(); this.files.clear(); }

  _syncAt() { /* (the show's clock leads, in _schedule) */ }

  // A song's file, fetched as its turn comes near.
  _file(i) {
    if (!SONGS[i].file) return null;
    if (!this.files.has(i)) this.files.set(i, fetch(SONGS[i].file).then((r) => r.arrayBuffer()).then((b) => this.ctx.decodeAudioData(b)).catch((e) => { console.warn('song', e); this.files.delete(i); return null; }));
    return this.files.get(i);
  }
  _cut() { try { this.src?.stop(); } catch { /* not started */ } this.src = null; }

  _schedule() {
    if (!this.on) return;
    const t = this.ctx.currentTime, st = this.now(0.1), at = t + 0.1;
    this._level(st.live ? 1 : 0.3); // (a rehearsal: quieter)
    const soon = this.now(20); if (soon.song >= 0) this._file(soon.song);
    const key = st.song < 0 ? st.part : st.k + ':' + st.part + st.song + ':' + Math.round(st.t - st.pt);
    if (key !== this.key) { this.key = key; this._cut(); this._begin(st, at); }
    if (st.part === 'call') { this._chant(st, at); return; }
    if (st.song < 0 || SONGS[st.song].file) return;
    if (this.nextTime < t - 0.3) this._begin(st, at); // (after a hidden tab: back to the clock)
    while (this.nextTime < t + 0.2 && this.step < this.total) { this._step(this.step++, this.nextTime); this.nextTime += this.stepDur; }
  }

  _begin(st, at) {
    this.beatN = -1;
    if (st.song < 0) return;
    const song = SONGS[st.song];
    if (song.file) {
      const key = this.key;
      this._file(st.song)?.then((buf) => {
        if (!buf || !this.on || this.key !== key) return;
        const from = this.now(0.05).pt, src = this.ctx.createBufferSource();
        src.buffer = buf; src.connect(this.master);
        src.start(this.ctx.currentTime + 0.05, Math.max(0, from));
        this.src = src;
      });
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
  setMuted(m) { super.setMuted(m); if (!m && this.level !== 1) { const k = this.level; this.level = 1; setTimeout(() => this.on && !this.muted && this._level(k), 350); } }
}
