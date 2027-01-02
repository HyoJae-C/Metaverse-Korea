// Background music made live in the browser with Web Audio. The songs are
// short recipes in data/tracks.js (lo-fi by default; the music café's record
// player switches songs). No audio files, so nothing to license and nothing
// to download. Starts only after a tap.

import { trackById } from '../data/tracks.js';

// Notes are booked this far ahead (s): a page that stops for up to about a
// second (a neighbourhood loading) leaves no hole in the song.
const AHEAD = 1.2;
// The sound buffer (s) of music nobody plays along to. A browser's usual one
// is 0.01 s: when a busy computer is later than that, the sound breaks up
// (Yozi 2027-01-03, on a desktop: "두두둑 끊겨서 들려").
export const MUSIC_BUFFER = 0.1;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// A track's tune ([note, eighths] one after another) as [step, note, eighths].
// (tune2: a second written line, the street songs' counter-melody.)
const tunes = new WeakMap();
function tuneSteps(tr, key = 'tune') {
  const line = tr[key];
  if (!line) return [];
  if (!tunes.has(line)) { let at = 0; tunes.set(line, line.map(([m, len]) => { const n = [at, m, len]; at += len; return n; })); }
  return tunes.get(line);
}
// Voices that only the written street songs use (data/street-songs.js).
const VOICES = new Set(['marimba', 'musicbox', 'flute', 'whistle', 'epiano']);

// iPhones mute Web Audio when the ring/silent switch is on, unless the page
// says it plays media. Newer Safari has navigator.audioSession; older ones
// switch over once an <audio> element is playing, so a silent one loops.
// (Coming back to Safari from another app pauses that element: play it again.)
let unlocked = false, silentLoop = null;
export function playThroughSilentSwitch() {
  if (unlocked) { if (silentLoop?.paused) silentLoop.play().catch(() => {}); return; }
  unlocked = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* not supported */ }
  if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  try {
    // 0.1 s of silence (8 kHz, 8-bit mono WAV).
    const n = 800, b = new Uint8Array(44 + n);
    const v = new DataView(b.buffer);
    const str = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); });
    str(0, 'RIFF'); v.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
    v.setUint16(32, 1, true); v.setUint16(34, 8, true); str(36, 'data'); v.setUint32(40, n, true);
    b.fill(128, 44);
    const a = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    a.loop = true;
    a.setAttribute('playsinline', '');
    silentLoop = a;
    a.play().catch(() => { unlocked = false; silentLoop = null; });
  } catch { unlocked = false; }
}

export class Music {
  // buffer: MUSIC_BUFFER, or nothing for a game played to the beat (karaoke,
  // the runway), which needs the sound at once.
  constructor(buffer) {
    this.buffer = buffer;
    this.ctx = null;
    this.on = false;
    this.step = 0; // eighth notes
    this.nextTime = 0;
    this.timer = null;
    this.seed = 7;
    this.track = trackById('lofi');
    this.season = null; // songs that take the street music's place for a while (the Christmas carols: game/carol-season.js)
    this.seasonAt = 0;
    this.street = null; // gives the street's next everyday song (game/street-music.js)
    this.voice = null; // plays a note on the street songs' own voices (game/street-music.js brings it)
    this.loops = 0;
  }

  // Is the street's music playing (not a room's, a show's or a record's)?
  onStreet() {
    const tr = this.track;
    return tr.id === 'lofi' || !!tr.mood || !!this.season?.includes(tr);
  }

  // The street's everyday songs: next() picks one (by the hour, the weather
  // and the place; in a season, the seasonal songs too); each plays twice
  // (a seasonal song once), then next() picks again. They play wherever the
  // lo-fi would.
  useStreet(next) {
    const street = this.onStreet() && !this.season?.includes(this.track); // (a carol already playing finishes first)
    this.street = next;
    if (street) this.setTrack('lofi');
  }

  // Seasonal songs (a list of recipes) play in turn wherever the everyday
  // lo-fi would; null puts the lo-fi back.
  useSeason(list) {
    const street = this.onStreet();
    this.season = list?.length ? list : null;
    this.seasonAt = 0;
    if (street) this.setTrack('lofi');
  }

  // Switch songs (see data/tracks.js); starts the new one from its first bar.
  // (A recipe of the caller's own, an object, is played as it is: the board
  // games bring theirs, ui/board-games-music.js.) 'lofi', or a street song's
  // id put back after a show, means the street's music.
  setTrack(id) {
    const season = this.season;
    const streetId = id === 'lofi' || (typeof id === 'string' && id.startsWith('st-'));
    const next = typeof id === 'object' && id ? id
      : this.street && streetId ? (this.track.mood && this.track.id === id ? this.track : this.street() || trackById('lofi'))
        : season && id === 'lofi' ? season[this.seasonAt % season.length] // (the street's song this season, before the street songs load)
          : season?.find((tr) => tr.id === id) || trackById(id);
    if (next === this.track) return;
    this.track = next;
    this.step = 0;
    this.loops = 0;
    this._cut();
  }

  // Where the notes go, on the way to the master.
  _newOut() {
    this.out = this.ctx.createGain();
    this.out.connect(this.master);
  }

  // Drop the notes booked ahead (another song, or the music went off): fade
  // them out at once, their echo too, and go on from now.
  _cut() {
    if (!this.out) return;
    const now = this.ctx.currentTime, old = this.out;
    old.gain.setValueAtTime(1, now);
    old.gain.linearRampToValueAtTime(0, now + 0.06);
    setTimeout(() => old.disconnect(), 200);
    this.hall = this.room = null;
    this.lp.frequency.cancelScheduledValues(now);
    this._newOut();
    this.nextTime = now + 0.06;
  }

  _rand() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    const ctx = (this.ctx = new AC(this.buffer ? { latencyHint: this.buffer } : undefined));
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    this.master.connect(lp).connect(ctx.destination);
    this.lp = lp;
    this._newOut();
    // short noise buffer for drums and vinyl crackle
    const len = ctx.sampleRate;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // A phone stops the sound when you switch apps or lock the screen
    // (iPhones leave it "interrupted") and nothing starts it again by itself:
    // wake it when you come back, and on the next tap or key, since Safari
    // only lets sound start from one.
    const wake = () => this.wake();
    for (const ev of ['pointerdown', 'touchend', 'keydown', 'pageshow', 'focus']) addEventListener(ev, wake, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
    return true;
  }

  // Music is on but the sound is not running: start it again.
  wake() {
    if (!this.on || !this.ctx || this.ctx.state === 'running') return;
    playThroughSilentSwitch();
    this.ctx.resume().catch(() => {}); // (refused outside a tap: the next tap tries again)
  }

  async setOn(on) {
    if (on && !this.ctx && !this._init()) return false;
    if (!this.ctx) return false;
    this.on = on;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(this.master.gain.value, t);
    if (on) {
      playThroughSilentSwitch();
      await Promise.race([this.ctx.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]); // refused on iOS at times, or never answered outside a tap: silent, not an error (wake() tries again)
      this.master.gain.linearRampToValueAtTime(0.32, t + 1.5);
      if (!this.timer) {
        this.nextTime = this.ctx.currentTime + 0.1;
        this.timer = setInterval(() => this._schedule(), 50);
      }
    } else {
      this.master.gain.linearRampToValueAtTime(0, t + 0.6);
      setTimeout(() => {
        if (this.on) return;
        clearInterval(this.timer);
        this.timer = null;
        this._cut();
        this.ctx.suspend();
      }, 700);
    }
    return true;
  }

  _schedule() {
    const now = this.ctx.currentTime;
    // Late (the tab was in the background, where timers run once a second or
    // even once a minute, or the page was busy loading): skip the notes that
    // were missed. Played late they would all sound at once, a jumble over
    // the song (Yozi 2026-12-08: "겹쳐서 다른 게 들릴 때가 있어").
    if (this.nextTime < now - 0.1) for (let n = 0; this.nextTime < now && n < 100000; n++) this._advance();
    while (this.nextTime < now + AHEAD) {
      this._playStep(this.step, this.nextTime);
      this._advance();
    }
  }

  // On to the next eighth note.
  _advance() {
    // swing: long on-beats, short off-beats
    const beat = 60 / this.track.bpm, sw = this.track.swing;
    this.nextTime += (beat / 2) * (this.step % 2 ? 2 - sw : sw);
    this.step = (this.step + 1) % (this.track.steps || 64);
    // A seasonal song played to its end: the next one (a copy, as a home
    // record player plays it, goes round on its own).
    // A street song played twice (a seasonal one once): the next one.
    const seasonal = !!this.season?.includes(this.track);
    if (this.step === 0 && this.street && (this.track.mood || seasonal)) {
      if (++this.loops >= (seasonal ? 1 : 2)) { this.loops = 0; this.track = this.street() || this.track; }
    } else if (this.step === 0 && seasonal) {
      this.seasonAt = (this.season.indexOf(this.track) + 1) % this.season.length;
      this.track = this.season[this.seasonAt];
    }
  }

  _playStep(s, t) {
    const tr = this.track, BEAT = 60 / tr.bpm;
    if (tr.silent) return; // (the Opera Theater: core/concert-player.js plays instead)
    const bl = tr.barLen || 8; // eighths in a bar (6: a waltz or 6/8)
    const bar = Math.floor(s / bl) % tr.chords.length;
    const e = s % bl;
    const chord = tr.chords[bar], root = tr.bass[bar];
    if (tr.organ) { this._organStep(tr, s, e, chord, root, t, BEAT); return; }
    const tone = tr.tone || 2400; // (brighter songs open the soft filter a little)
    if (this.lp.frequency.value !== tone) this.lp.frequency.setValueAtTime(tone, t);
    if (e === 0) {
      if (tr.pad) chord.forEach((m) => this._pad(hz(m), t, BEAT * (bl - 0.4), 0.035));
      else chord.forEach((m, i) => this._key(hz(m), t + i * 0.025, BEAT * (bl / 2 - 0.2), tr.chordVol ?? 0.07));
      if (tr.waves) this._noise(t, 0.035, BEAT * 6, 'lowpass', 380);
    }
    if (tr.walk) { // walking bass: a chord tone on every beat
      if (e % 2 === 0) this._bass(hz(e === 0 ? root : chord[e / 2] - 12), t, BEAT * 0.9);
    } else if (tr.octaveBass) {
      this._bass(hz(root + (e % 2 ? 12 : 0)), t, BEAT * 0.45);
    } else {
      for (const [at, iv, len] of tr.bassHits) if (e === at) this._bass(hz(root + iv), t, BEAT * len, tr.bassVol);
    }
    if (tr.arp) for (const [at, i, up] of tr.arp) { // broken chords on a small voice
      if (e === at) this.voice?.(this, tr.arpVoice || 'musicbox', hz(chord[i % chord.length] + (up ?? 12)), t, BEAT * (tr.arpLen ?? 1), tr.arpVol ?? 0.025, tr.verb);
    }
    if (tr.tune2) for (const [at, m, len] of tuneSteps(tr, 'tune2')) if (at === s && m) this.voice?.(this, tr.tune2Voice || 'marimba', hz(m), t, (BEAT * len) / 2, tr.tune2Vol ?? 0.035, tr.verb);
    if (tr.tune) {
      for (const [at, m, len] of tuneSteps(tr)) {
        if (at !== s || !m) continue; // (0: a rest)
        if (VOICES.has(tr.tuneVoice)) this.voice?.(this, tr.tuneVoice, hz(m), t, (BEAT * len) / 2, tr.tuneVol ?? 0.06, tr.verb);
        else if (tr.tuneVoice === 'bell') this._key(hz(m + (tr.tuneShift || 0)), t, (BEAT * len) / 2 + 0.25, tr.tuneVol ?? 0.075, true); // (a carol's tune on bells, up front)
        else this._pad(hz(m), t, (BEAT * len) / 2, 0.06); // (a written tune on a soft voice: the cemetery's)
      }
    }
    if (tr.jingle) this._noise(t, e % 2 ? 0.014 : 0.028, 0.08, 'highpass', 8500); // sleigh bells on every eighth
    if (tr.kick.includes(e)) this._kick(t);
    if (tr.snare.includes(e)) tr.brush ? this._noise(t, 0.03, 0.22, 'bandpass', 3200) : this._snare(t);
    if (tr.rim?.includes(e)) this._noise(t, 0.06, 0.04, 'bandpass', 4200);
    if (tr.hat === 'odd' && e % 2 === 1) this._hat(t, 0.025);
    if (tr.hat === 'all') this._hat(t, e % 2 ? 0.03 : 0.018);
    if (tr.hat === 'shaker' && e % 2 === 1) this._noise(t, 0.018, 0.07, 'bandpass', 4500);
    if (tr.hat === 'ride' && e !== 1 && e !== 5) this._noise(t, 0.02, 0.25, 'highpass', 5500);
    // a sparse melody
    if (s >= tr.melodyFrom && e % 2 === 0 && this._rand() < tr.melody) {
      const m = tr.scale[Math.floor(this._rand() * tr.scale.length)];
      if (tr.lead === 'pluck') this._pluck(hz(m), t, BEAT * 0.7, 0.05);
      else if (tr.lead === 'gayageum') this._pluck(hz(m), t, BEAT * 1.4, 0.07, this._rand() < 0.35);
      else this._key(hz(m), t, BEAT * 0.9, 0.05, true);
    }
  }

  // The cathedral organ (track 'organ'): each bar's chord held on soft
  // stops, the pedal an octave down, and the tune on top, all into a long
  // church echo.
  _organStep(tr, s, e, chord, root, t, BEAT) {
    if (e === 0) {
      chord.forEach((m) => this._organ(hz(m), t, BEAT * 4 - 0.04, 0.026));
      this._organ(hz(root - 12), t, BEAT * 4 - 0.04, 0.05, true);
    }
    for (const [at, m, len] of tuneSteps(tr)) if (at === s) this._organ(hz(m), t, BEAT * len / 2 - 0.06, 0.034);
  }

  // An echo of `sec` seconds: noise dying away in both ears (made once each).
  echo(sec, fall) {
    const c = this.ctx, made = (this.echoes ||= {});
    if (!made[sec]) {
      const len = c.sampleRate * sec, ir = (made[sec] = c.createBuffer(2, len, c.sampleRate));
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** fall; }
    }
    const node = c.createConvolver();
    node.buffer = made[sec];
    return node;
  }

  _organ(f, t, dur, vol, pedal = false) {
    const c = this.ctx;
    if (!this.hall) {
      this.hall = this.echo(3, 3);
      const wet = c.createGain();
      wet.gain.value = 0.55;
      this.hall.connect(wet).connect(this.out);
    }
    const g = c.createGain();
    g.connect(this.out);
    g.connect(this.hall);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.09);
    g.gain.setValueAtTime(vol, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    // Stops: 8' (the note), 4', 2 2/3' and 2' (the pedal: 16' and 8' only).
    for (const [mul, v] of pedal ? [[1, 1], [2, 0.35]] : [[1, 1], [2, 0.5], [3, 0.14], [4, 0.2]]) {
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * mul;
      const og = c.createGain();
      og.gain.value = v;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + dur + 0.4);
    }
  }

  // Long soft chord tone with a slow swell.
  _pad(f, t, dur, vol) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.value = f;
    o.detune.value = (this._rand() - 0.5) * 8;
    o.connect(g).connect(this.out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // Plucked string; bend: slide up into the note, like a gayageum's 농현.
  _pluck(f, t, dur, vol, bend = false) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    if (bend) {
      o.frequency.setValueAtTime(f * 0.94, t);
      o.frequency.exponentialRampToValueAtTime(f, t + 0.18);
    } else o.frequency.value = f;
    o.connect(g).connect(this.out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _env(g, t, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  _key(f, t, dur, vol, bell = false) {
    const c = this.ctx;
    const o = c.createOscillator();
    const o2 = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o2.type = bell ? 'sine' : 'triangle';
    o.frequency.value = f;
    o2.frequency.value = bell ? f * 2 : f * 1.003;
    const g2 = c.createGain();
    g2.gain.value = bell ? 0.25 : 0.4;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.out);
    this._env(g, t, vol, dur);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  _bass(f, t, dur, vol = 0.16) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(g).connect(this.out);
    this._env(g, t, vol, dur);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  _kick(t) {
    const c = this.ctx;
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.18);
    o.connect(g).connect(this.out);
    this._env(g, t, 0.28, 0.3);
    o.start(t);
    o.stop(t + 0.35);
  }

  _noise(t, vol, dur, type, freq) {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = dur > 0.5; // long swells (waves) outlast the 1 s buffer
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = c.createGain();
    src.connect(f).connect(g).connect(this.out);
    this._env(g, t, vol, dur);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  _snare(t) { this._noise(t, 0.07, 0.18, 'bandpass', 1800); }
  _hat(t, vol) { this._noise(t, vol, 0.05, 'highpass', 7000); }
}

// Short sound effects, sharing the music's audio setup.
export class Sfx {
  constructor() { this.ctx = null; this.on = true; }
  _ctx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') { playThroughSilentSwitch(); this.ctx.resume().catch(() => {}); } // iOS can refuse ("Failed to start the audio device"); the next sound tries again
    return this.ctx;
  }
  // A short wooden "tock": a bat meeting the ball, a dart in the board, a
  // cork popping a balloon. loud 0..1, pitch in Hz.
  tock(loud = 1, pitch = 900) {
    if (!this.on) return;
    const c = this._ctx();
    if (!c) return;
    const t = c.currentTime + 0.01;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(pitch, t);
    o.frequency.exponentialRampToValueAtTime(pitch * 0.45, t + 0.08);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25 * loud, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 0.15);
  }
  // A firework bursting far away: a deep thud, a rush of air and, for the
  // big ones, a crackle after it. loud 0..1 (quieter far away).
  boom(loud = 1, crackle = false) {
    if (!this.on || !this._ctx() || loud < 0.03) return;
    this._tone(78, 0, 0.7, 0.3 * loud, 'sine', 32);
    this._hiss(0, 0.55, 0.16 * loud, 1100, 140);
    if (crackle) for (let i = 0; i < 6; i++) this._hiss(0.35 + i * 0.09 + Math.random() * 0.05, 0.04, 0.05 * loud, 6000, 3000);
  }
  // Friend messages (ui/friends-ui.js), like a phone: a quick rising
  // "whoosh" when mine goes out, a soft two-note "ding" when one comes in.
  msgSend() {
    if (!this.on || !this._ctx()) return;
    this._hiss(0, 0.16, 0.07, 900, 4200);
    this._tone(520, 0, 0.14, 0.09, 'sine', 1250);
  }
  msgGet() {
    if (!this.on || !this._ctx()) return;
    this._tone(1175, 0, 0.18, 0.12, 'sine');
    this._tone(1568, 0.11, 0.32, 0.11, 'sine');
  }
  // ---- Fishing (Han River). All synthesised here. ----
  // The cast: the rod whipping through the air, then the line running out.
  castWhoosh() {
    if (!this.on || !this._ctx()) return;
    this._hiss(0, 0.28, 0.16, 700, 3800); // swish
    this._hiss(0.16, 0.7, 0.035, 5200, 2600); // line zipping off the spool
    this._tone(1500, 0.16, 0.6, 0.012, 'sawtooth', 700);
  }
  // The bobber (or a fish) hitting the water. big 0..1.
  splash(big = 0.5) {
    if (!this.on || !this._ctx()) return;
    this._hiss(0, 0.18 + big * 0.3, 0.09 + big * 0.16, 2600, 350);
    this._tone(420 + big * 80, 0, 0.14, 0.07 + big * 0.05, 'sine', 140); // plop
    if (big > 0.6) this._hiss(0.12, 0.5, 0.05, 1800, 500); // water falling back
  }
  // Two duck boats (or bumper cars) bumping: a rubbery "boing" and a slosh.
  // hard 0..1, loud 0..1 (quieter far away).
  bump(hard = 0.5, loud = 1) {
    if (!this.on || !this._ctx() || loud < 0.05) return;
    this._tone(210 + hard * 60, 0, 0.22, (0.08 + hard * 0.08) * loud, 'sine', 120); // boing
    this.tock((0.35 + hard * 0.4) * loud, 320);
    this._hiss(0.03, 0.25 + hard * 0.2, (0.04 + hard * 0.06) * loud, 2200, 400); // water slosh
  }
  // A fish nibbling: a tiny "plip" from the bobber.
  plip() {
    if (!this.on || !this._ctx()) return;
    this._tone(980, 0, 0.07, 0.035, 'sine', 520);
  }
  // A bite: the bobber is pulled under (two bloops) and the line goes taut.
  bite() {
    if (!this.on || !this._ctx()) return;
    this._tone(360, 0, 0.12, 0.12, 'sine', 120);
    this._tone(300, 0.13, 0.14, 0.12, 'sine', 100);
    this._hiss(0, 0.2, 0.08, 2000, 500);
    this._tone(520, 0.05, 0.28, 0.035, 'triangle', 1350); // the line singing
  }
  // One turn of the reel: a quick ratchet "tik-tik-tik".
  reelClick(n = 3) {
    if (!this.on || !this._ctx()) return;
    const c = this.ctx;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + 0.01 + i * 0.032;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(2300 + Math.random() * 300, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.022, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.018);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.03);
    }
  }
  // Winding an empty line back in (missed or got away).
  reelIn(len = 0.6) {
    if (!this.on || !this._ctx()) return;
    for (let t = 0; t < len; t += 0.11) setTimeout(() => this.reelClick(3), t * 1000);
  }
  // The line snapping as a fish escapes.
  snap() {
    if (!this.on || !this._ctx()) return;
    this._tone(1300, 0, 0.22, 0.06, 'sawtooth', 180);
    this.tock(0.6, 1400);
  }
  // Pulling the catch out of the water: a big splash and a rising swoosh.
  landed() {
    if (!this.on || !this._ctx()) return;
    this.splash(0.9);
    this._hiss(0.05, 0.35, 0.08, 600, 3200);
  }
  // ---- Skate park (Hongdae). ----
  // Popping off the ground: the tail snapping on concrete.
  skatePop() {
    if (!this.on || !this._ctx()) return;
    this.tock(0.7, 520);
    this._hiss(0, 0.09, 0.05, 3000, 900);
  }
  // Landing: wheels hitting the ground. clean false: a bail (a bigger thud).
  skateLand(clean = true) {
    if (!this.on || !this._ctx()) return;
    this.tock(clean ? 0.6 : 0.9, clean ? 260 : 170);
    this._hiss(0, clean ? 0.12 : 0.3, clean ? 0.05 : 0.09, 1400, 300);
  }
  // Sliding along a rail: a short metal scrape.
  grind() {
    if (!this.on || !this._ctx()) return;
    this._hiss(0, 0.45, 0.04, 5200, 3600);
    this._tone(2400, 0, 0.3, 0.012, 'sawtooth', 1900);
  }
  // A soft, wobbly "wooo" for the haunted house's ghost: a sine that
  // slides down with a slow vibrato. Quiet; nothing sudden.
  ghostly() {
    if (!this.on) return;
    const c = this._ctx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    const o = c.createOscillator(), lfo = c.createOscillator(), depth = c.createGain(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(620, t);
    o.frequency.exponentialRampToValueAtTime(300, t + 1.3);
    lfo.frequency.value = 6;
    depth.gain.value = 18;
    lfo.connect(depth).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(g).connect(c.destination);
    o.start(t); lfo.start(t);
    o.stop(t + 1.45); lfo.stop(t + 1.45);
  }
  // Automatic sliding door: a soft motor hum and the glass panels gliding
  // open ("shhh"), ending in a gentle stop. Quiet and smooth, no chime.
  // (Kept the name doorbell: every door uses it.)
  // ---- Modu Ballpark (core/dome.js) ----
  // The crowd roaring for a hit (loud 0..1; a home run is 1).
  crowd(loud = 0.6) {
    if (!this.on || !this._ctx()) return;
    this._hiss(0, 1.2 + loud * 1.4, 0.05 + loud * 0.08, 1400, 700);
    this._hiss(0.15, 0.9 + loud, 0.03 + loud * 0.05, 3200, 1800);
  }
  // A cheer chant's beat: drum, drum, then "짝짝 짝짝짝" (claps).
  chant() {
    if (!this.on || !this._ctx()) return;
    for (const at of [0, 0.36]) this._tone(95, at, 0.2, 0.22, 'sine', 55); // the big drum
    for (const at of [0.8, 1.0, 1.45, 1.65, 1.85]) this._hiss(at, 0.06, 0.12, 2600, 1500); // claps
  }
  doorbell() {
    if (!this.on) return;
    const c = this._ctx();
    if (!c) return;
    const t = c.currentTime + 0.02;
    const len = 0.75;
    // Glide: filtered noise that swells and fades, its tone rising a little
    if (!this._noise) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = b.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) { last = last * 0.96 + (Math.random() * 2 - 1) * 0.04; d[i] = last * 6; } // soft, brownish
      this._noise = b;
    }
    const src = c.createBufferSource();
    src.buffer = this._noise;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(500, t);
    f.frequency.linearRampToValueAtTime(900, t + len * 0.6);
    f.frequency.linearRampToValueAtTime(650, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.18);
    g.gain.setValueAtTime(0.09, t + len * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + len + 0.05);
    // Motor hum underneath
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(110, t);
    o.frequency.linearRampToValueAtTime(135, t + len * 0.5);
    o.frequency.linearRampToValueAtTime(100, t + len);
    const og = c.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.025, t + 0.12);
    og.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(og).connect(c.destination);
    o.start(t);
    o.stop(t + len + 0.05);
    // Soft stop of the panels
    const k = c.createOscillator();
    k.frequency.setValueAtTime(180, t + len - 0.08);
    k.frequency.exponentialRampToValueAtTime(70, t + len);
    const kg = c.createGain();
    kg.gain.setValueAtTime(0.0001, t + len - 0.08);
    kg.gain.exponentialRampToValueAtTime(0.03, t + len - 0.07);
    kg.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.02);
    k.connect(kg).connect(c.destination);
    k.start(t + len - 0.08);
    k.stop(t + len + 0.05);
  }

  // Heartbeat for the tarot reveal: n low "lub-dub" thumps, speeding up.
  heartbeat(n = 3) {
    if (!this.on) return;
    const c = this._ctx();
    if (!c) return;
    let t = c.currentTime + 0.03;
    for (let i = 0; i < n; i++) {
      for (const [dt, vol] of [[0, 0.32], [0.16, 0.22]]) {
        const o = c.createOscillator(), g = c.createGain(), at = t + dt;
        o.type = 'sine';
        o.frequency.setValueAtTime(70, at);
        o.frequency.exponentialRampToValueAtTime(38, at + 0.14);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(vol, at + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        o.connect(g).connect(c.destination);
        o.start(at); o.stop(at + 0.2);
      }
      t += Math.max(0.42, 0.7 - i * 0.1);
    }
  }
  // The card turns over: a soft shimmer rising into a bell.
  reveal(big = false) {
    if (!this.on) return;
    const c = this._ctx();
    if (!c) return;
    const t0 = c.currentTime + 0.02;
    const notes = big ? [72, 76, 79, 84, 88] : [76, 83, 88];
    notes.forEach((m, i) => {
      const f = 440 * 2 ** ((m - 69) / 12), t = t0 + i * 0.07, len = big ? 1.6 : 1.0;
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'triangle';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + len + 0.05);
    });
  }

  // Train arrival chime: our own short bell-like phrase (not a recording of
  // any real metro jingle). Four soft notes rising, then a settling fifth.
  arrivalChime() {
    if (!this.on) return;
    const c = this._ctx();
    if (!c) return;
    const t0 = c.currentTime + 0.03;
    const notes = [[76, 0], [79, 0.22], [84, 0.44], [83, 0.66], [79, 0.98]]; // E5 G5 C6 B5 G5
    for (const [m, at] of notes) {
      const f = 440 * 2 ** ((m - 69) / 12), t = t0 + at, len = 1.1;
      for (const [mult, vol] of [[1, 0.07], [2.76, 0.012], [5.4, 0.005]]) { // bell partials
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * mult;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len / mult);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + len + 0.05);
      }
    }
  }

  // A great bronze temple bell struck with a log (Bosingak): a thud, then a
  // long low hum. Each partial is two tones a little apart, so the hum swells
  // and fades in slow waves (맥놀이), the sound Korean bells are known for.
  // loud 0..1 (quieter from further away).
  bigBell(loud = 1) {
    if (!this.on || loud <= 0.01) return;
    const c = this._ctx();
    if (!c) return;
    const t = c.currentTime + 0.03, base = 64;
    for (const [mult, vol, len] of [[1, 0.2, 7], [2.0, 0.08, 5.5], [2.76, 0.05, 4], [4.1, 0.025, 2.6], [5.4, 0.012, 1.6]]) {
      for (const beat of [0, mult === 1 ? 0.33 : 0.6]) {
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = base * mult + beat;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol * loud * 0.5, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g).connect(c.destination);
        o.start(t);
        o.stop(t + len + 0.05);
      }
    }
    this._hiss(0, 0.18, 0.06 * loud, 500, 160); // the log's thud
  }

  // ---- Subway sounds (all made here; no real metro recordings) ----
  _tone(f, at, len, vol, type = 'sine', f2 = null) {
    const c = this.ctx, t = c.currentTime + 0.02 + at;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4));
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    o.connect(lp).connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + len + 0.05);
  }
  _hiss(at, len, vol, from = 3000, to = 1200) {
    const c = this.ctx, t = c.currentTime + 0.02 + at;
    if (!this._white) {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this._white = b;
    }
    const src = c.createBufferSource();
    src.buffer = this._white;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.7;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
    src.stop(t + len + 0.05);
  }
  // Doors opening: an air hiss and a soft two-note "ding-dong".
  doorOpen() {
    if (!this.on || !this._ctx()) return;
    this._hiss(0, 0.7, 0.05);
    this._tone(1047, 0.05, 0.6, 0.05); // C6
    this._tone(880, 0.3, 0.8, 0.05); // A5
  }
  // Doors closing: three quick warning beeps, then the doors meet.
  doorClose() {
    if (!this.on || !this._ctx()) return;
    for (let i = 0; i < 3; i++) this._tone(1319, i * 0.28, 0.14, 0.04, 'triangle'); // E6
    this._hiss(0.85, 0.45, 0.04, 1800, 700);
    this._tone(120, 1.25, 0.18, 0.08, 'sine', 60); // thud
  }
  // Departure signal: a short two-note horn, then the motor winding up.
  depart() {
    if (!this.on || !this._ctx()) return;
    this._tone(587, 0, 0.32, 0.035, 'square'); // D5
    this._tone(784, 0.34, 0.5, 0.035, 'square'); // G5
    this._tone(140, 0.5, 1.8, 0.03, 'sawtooth', 420); // motor whine rising
  }
}
