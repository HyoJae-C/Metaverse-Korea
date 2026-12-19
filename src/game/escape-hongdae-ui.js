// The Hongdae escape room's screens (홍대 방탈출 「마지막 공연」): what each
// thing in CLUB dB shows when looked into, the bag, the doors, the sounds.
// The rules and what each puzzle is: core/escape-hongdae-rules.js; the
// room: core/escape-hongdae.js; the frame around it: game/escape-room.js.
// Its heart is sound, made here with WebAudio (no sound files): a melody on
// the walkman, a drum pattern in the in-ear, a howling monitor, the crowd.
// Every sound is also shown (bars, lights), so a phone on silent, or a
// player who cannot hear, can still get out.
//
// Downloaded when you walk into the club.
import { ICONS, KNOBS, PASS, PARTS, DRUMS, INSTRUMENTS, LIGHTS, MONITORS } from '../core/escape-hongdae-rules.js';
import { MIX } from '../core/escape-hongdae.js';
import { hongdaeModels } from './escape-hongdae-models.js';

const ICON = { moon: '🌙', bolt: '⚡', raccoon: '🦝', rain: '🌧️', train: '🚇', fire: '🔥', wave: '🌊', star: '⭐' };
const COLOR = { red: '#e5484d', blue: '#3b6cff', yellow: '#ffd23f', green: '#3fd07a' };
const INST = { vocal: '🎤', keys: '🎹', kick: '🦶', snare: '🥁', guitar: '🎸', bass: '🎻' };
const DRUM = { kick: '🦶', snare: '🥁', hat: '🎩', tom: '🪘', crash: '💥' };
const PASS_ICON = { amp: '🔊', mixer: '🎚️', light: '💡', drum: '🥁' };
const PART = { keys: '🎹', drums: '🥁', guitar: '🎸', mic: '🎤' };
const PART_COLOR = ['#ffd23f', '#e5484d', '#3b6cff', '#c04bff'];
const MEMBER = ['🎤', '🎸', '🥁', '🎹']; // (the band: singer, guitarist, drummer, keyboard player)
const KEY_COLOR = ['#e5484d', '#ff8a3c', '#ffd23f', '#3fd07a', '#2fd6e0', '#3b6cff', '#9b5de5', '#ff6fb5'];
const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5]; // C5..C6: keys 1..8
const BORDER_CSS = {
  stripes: 'repeating-linear-gradient(45deg, #111 0 6px, #fff 6px 12px)',
  dots: 'radial-gradient(circle, #111 2.5px, #fff 3px) 0 0 / 10px 10px',
  zigzag: 'linear-gradient(135deg, #fff 25%, transparent 25%) -6px 0 / 12px 12px, linear-gradient(225deg, #fff 25%, transparent 25%) -6px 0 / 12px 12px, #111',
};

const STYLE = `
.hd-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin: 10px 0; }
.hd-poster { width: 86px; height: 112px; border-radius: 6px; padding: 7px; box-sizing: border-box; display: grid; grid-template-rows: 1fr auto; place-items: center; }
.hd-poster > div { width: 100%; height: 100%; display: grid; place-items: center; border-radius: 4px; font-size: 34px; }
.hd-poster b { font-size: 15px; letter-spacing: .04em; color: #111; background: #fff; border-radius: 4px; padding: 1px 6px; }
.hd-corner { width: 74px; height: 74px; border-radius: 6px; border: 4px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.25); background: #eee; display: grid; place-items: center; font-size: 34px; overflow: hidden; transform: rotate(-3deg); }
.hd-corner.no { background: #d8d4cc; color: #888; font-size: 26px; }
.hd-keys { display: flex; justify-content: center; gap: 4px; margin: 10px 0; }
.hd-keys button { width: 36px; height: 110px; border-radius: 0 0 8px 8px; border: 2px solid #222; background: #fffdf6; font: inherit; font-weight: 900; font-size: 16px; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; padding-bottom: 6px; position: relative; }
.hd-keys button i { position: absolute; top: 6px; width: 14px; height: 14px; border-radius: 50%; }
.hd-keys button.on, .hd-pad.on { transform: translateY(3px); filter: brightness(.85); }
.hd-keys button .star { position: absolute; top: 24px; font-size: 14px; }
.hd-typed { text-align: center; font-size: 22px; font-weight: 900; letter-spacing: .3em; min-height: 30px; }
.hd-bars { display: flex; align-items: flex-end; justify-content: center; gap: 6px; height: 64px; margin: 6px 0; }
.hd-bars i { width: 22px; border-radius: 4px 4px 0 0; background: #ffd23f; opacity: .25; transition: opacity .1s; }
.hd-bars i.lit { opacity: 1; }
.hd-tape { display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 4px; color: #111; font-size: 24px; font-weight: 900; transform: rotate(-2deg); box-shadow: 0 2px 4px rgba(0,0,0,.2); }
.hd-knobs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 12px 0; }
.hd-knob { display: grid; justify-items: center; gap: 6px; }
.hd-knob .cap { width: 58px; height: 58px; border-radius: 50%; border: 4px solid #222; position: relative; box-shadow: 0 3px 0 #000; }
.hd-knob .cap::after { content: ''; position: absolute; left: 50%; top: 4px; width: 4px; height: 20px; margin-left: -2px; background: #111; border-radius: 2px; transform-origin: 2px 21px; transform: rotate(var(--a)); }
.hd-knob b { font-size: 20px; font-variant-numeric: tabular-nums; }
.hd-knob div { display: flex; gap: 4px; }
.hd-knob button { width: 34px; height: 34px; border-radius: 50%; font: inherit; font-weight: 900; font-size: 18px; }
.hd-faders { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; margin: 10px 0; }
.hd-fader { display: grid; justify-items: center; gap: 4px; }
.hd-fader button { width: 38px; height: 120px; border-radius: 8px; background: #2a2a30; border: 2px solid #111; position: relative; }
.hd-fader button::before { content: ''; position: absolute; left: 50%; top: 10px; bottom: 10px; width: 4px; margin-left: -2px; background: #555; }
.hd-fader button i { position: absolute; left: 4px; right: 4px; height: 20px; border-radius: 4px; background: #ddd; bottom: 10px; transition: bottom .15s; }
.hd-fader button.up i { bottom: 86px; background: #3fd07a; }
.hd-icons { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 8px 0; }
.hd-icons button, .hd-pad { width: 58px; height: 58px; border-radius: 12px; font-size: 30px; border: 3px solid #222; background: #fff; box-shadow: 0 3px 0 #222; }
.hd-icons button.used { opacity: .3; }
.hd-sleeve { width: 84px; padding: 8px 4px; border-radius: 6px; text-align: center; background: #222; color: #fff; }
.hd-sleeve div { font-size: 32px; }
.hd-sleeve b { font-size: 17px; font-variant-numeric: tabular-nums; }
.hd-sleeve.no { background: #888; }
.hd-plot { position: relative; margin: 8px auto; width: min(320px, 100%); border-radius: 10px; background: #2b2523; color: #fff; padding: 10px 8px 6px; }
.hd-plot .spots { display: grid; grid-template-columns: repeat(4, 1fr); text-align: center; font-size: 30px; margin: 4px 0 10px; }
.hd-plot .crowd { text-align: center; font-size: 18px; letter-spacing: .2em; border-top: 3px dashed #ffd23f; padding-top: 6px; }
.hd-lamps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px 0; }
.hd-lamp { display: grid; justify-items: center; gap: 4px; }
.hd-lamp .glass { width: 46px; height: 46px; border-radius: 50%; border: 4px solid #222; }
.hd-lamp button { width: 40px; height: 30px; border-radius: 8px; font: inherit; font-weight: 900; color: #fff; opacity: .35; border: 2px solid #111; }
.hd-lamp button.on { opacity: 1; box-shadow: 0 0 10px currentColor; }
.hd-band { display: flex; justify-content: center; gap: 10px; margin: 8px 0; }
.hd-band div { width: 58px; height: 74px; border-radius: 8px; display: grid; place-items: center; font-size: 28px; border: 3px solid #fff; box-shadow: 0 2px 6px rgba(0,0,0,.3); }
.hd-score { display: grid; gap: 4px; margin: 8px 0; }
.hd-score div { display: flex; align-items: center; gap: 4px; }
.hd-score span { width: 30px; text-align: center; font-size: 20px; }
.hd-score i { flex: 1; height: 22px; border-radius: 6px; background: #eee; }
.hd-score i.now { outline: 3px solid #111; }
.hd-score i.past { opacity: .35; }
.hd-arrow { font-size: 56px; text-align: center; font-weight: 900; }
.hd-big { font-size: 40px; text-align: center; font-weight: 900; letter-spacing: .1em; }
`;

export function createUi(api) {
  const { el, button, hint, t, has } = api;
  const T = (k, v) => t('escape.hongdae.' + k, v);
  if (!document.getElementById('hd-style')) {
    const s = document.createElement('style');
    s.id = 'hd-style';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const clue = () => api.run()?.clue || {};
  const row = (cls, kids) => { const d = el('div', cls); d.append(...kids); return d; };

  // --- Sound ----------------------------------------------------------------
  let ac = null;
  const ctx = () => {
    try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  };
  function tone(f, at, dur, type = 'triangle', vol = 0.18) {
    const a = ctx();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, a.currentTime + at);
    g.gain.linearRampToValueAtTime(vol, a.currentTime + at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime + at + dur);
    o.connect(g).connect(a.destination);
    o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + 0.05);
  }
  function noise(at, dur, vol, filter, freq) {
    const a = ctx();
    if (!a) return;
    const n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = buf; f.type = filter; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(a.destination);
    s.start(a.currentTime + at);
  }
  function sweep(f1, f2, at, dur, vol) {
    const a = ctx();
    if (!a) return;
    const o = a.createOscillator(), g = a.createGain(), t0 = a.currentTime + at;
    o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(a.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const note = (n, at = 0) => tone(SCALE[n - 1], at, 0.5);
  const drum = (i, at = 0) => {
    const k = DRUMS[i];
    if (k === 'kick') sweep(150, 45, at, 0.35, 0.6);
    else if (k === 'snare') { noise(at, 0.18, 0.35, 'bandpass', 1800); tone(190, at, 0.1, 'triangle', 0.2); }
    else if (k === 'hat') noise(at, 0.06, 0.25, 'highpass', 7000);
    else if (k === 'tom') sweep(220, 110, at, 0.3, 0.45);
    else noise(at, 0.9, 0.25, 'highpass', 4000);
  };
  const cheer = () => { for (let i = 0; i < 6; i++) noise(i * 0.25, 1.4, 0.12, 'bandpass', 900 + i * 120); };
  // Play a sequence with lights: bars[i] lights while step i sounds.
  function playSeq(seq, sound, lights, gap = 0.55) {
    seq.forEach((v, i) => {
      sound(v, i * gap);
      setTimeout(() => { lights.forEach((l, j) => l.classList.toggle('lit', j === i)); }, i * gap * 1000);
    });
    setTimeout(() => lights.forEach((l) => l.classList.remove('lit')), seq.length * gap * 1000 + 200);
  }

  // The howl: louder the nearer you are to the monitor that rings (all hear it).
  let howlOsc = null, howlGain = null, howlTimer = 0;
  function howl(on) {
    if (!on) {
      if (howlOsc) { try { howlOsc.stop(); } catch { /* stopped */ } howlOsc = howlGain = null; }
      return;
    }
    const a = ac; // (started only once the player has tapped something: browsers want a gesture)
    if (!a || howlOsc) return;
    howlOsc = a.createOscillator(); howlGain = a.createGain();
    const lfo = a.createOscillator(), lg = a.createGain();
    howlOsc.frequency.value = 2350; lfo.frequency.value = 7; lg.gain.value = 40;
    lfo.connect(lg).connect(howlOsc.frequency);
    howlGain.gain.value = 0;
    howlOsc.connect(howlGain).connect(a.destination);
    howlOsc.start(); lfo.start();
  }
  function howlTick() {
    const L = api.layout();
    const live = api.playing() && api.ready(8) && clue().howl != null && L;
    if (!live) { howl(false); return; }
    const p = api.atMe(), m = L.monitors[clue().howl];
    if (p.z > L.walls[2]) { howl(false); return; }
    howl(true);
    if (howlGain) howlGain.gain.value = 0.06 / (1 + Math.hypot(p.x - m.x, p.z - m.z) * 0.9);
  }

  // --- Pieces of the screens ------------------------------------------------
  function poster(q) {
    const d = el('div', 'hd-poster');
    d.style.background = BORDER_CSS[q.border];
    const face = el('div', null, ICON[q.icon]);
    face.style.background = COLOR[q.color];
    d.append(face, el('b', null, q.date.slice(0, 2) + '.' + q.date.slice(2)));
    return d;
  }
  function corners() {
    const c = clue().corners || [];
    return row('hd-row', c.map((v, i) => {
      const d = el('div', 'hd-corner' + (v == null ? ' no' : ''));
      if (v == null) d.textContent = '?';
      else if (i === 0) d.style.background = COLOR[v];
      else if (i === 1) d.textContent = ICON[v];
      else d.style.background = BORDER_CSS[v];
      return d;
    }));
  }
  function bars(seq, max = 8) {
    const b = el('div', 'hd-bars');
    const list = seq.map((v) => { const i = el('i'); i.style.height = 10 + (v / max) * 52 + 'px'; return i; });
    b.append(...list);
    return { node: b, list };
  }
  const listenBtn = (label, seq, sound, max) => {
    const b = bars(seq, max);
    return [b.node, button('primary', '▶ ' + label, () => playSeq(seq, sound, b.list))];
  };
  // The walkman / the in-ear: listen (everyone in a team hears it: Yozi 2026-12-12).
  function earpiece(item, seq, sound, max) {
    return seq ? listenBtn(T('listen'), seq, sound, max) : [];
  }
  // A wrong answer jams the thing for a few seconds: say how many, and say so
  // again if it is tried while still jammed (no limit the player cannot see).
  const secs = (d) => Math.max(1, Math.ceil((d?.wait_ms || d?.lock_ms || 1000) / 1000));
  const wrongToast = (d) => {
    if (d?.wrong) api.toast('✖ ' + t('escape.wrong', { n: secs(d) }));
    else if (d?.error === 'wait') api.toast('⏳ ' + t('escape.wait', { n: secs(d) }));
  };

  // Draft answers, kept while the panel is redrawn.
  const draft = { notes: [], knobs: [5, 5, 5, 5], faders: [false, false, false, false, false, false], cues: [], hits: [], rgb: [0, 0, 0, 0] };
  let lit = null; // the lights as last switched on right (shown to everyone in the room)
  let padHit = null; // (the run whose drum pad I have hit: it keeps its number on)
  // The close-ups (game/escape-hongdae-models.js): struck by hand there, held by the panel here.
  const live = {};
  const canListen = () => true;
  const io = {
    live, note: (n) => note(n), drum: (i) => drum(i), keyColor: KEY_COLOR, mix: MIX, knobColors: KNOBS.map((k) => COLOR[k]),
    first: () => clue().first,
    key: (n) => { if (api.ready(1)) live.typeKey?.(n); },
    knobs: draft.knobs, knob: (i, v) => { if (live.knobSet?.[i] && api.ready(2)) live.knobSet[i](v); else live.knobs3d?.[i]?.(draft.knobs[i]); },
    faders: draft.faders, fader: (i) => { if (api.ready(3)) live.faderFlip?.[i]?.(); },
    icons: () => (clue().icons || []).map((ic) => ICON[ic]), used: () => draft.cues.map((ic) => (clue().icons || []).indexOf(ic)),
    cue: (j) => { if (!api.ready(4)) return; const ic = clue().icons?.[j]; if (ic == null || draft.cues.includes(ic) || draft.cues.length >= 6) return; [...document.querySelectorAll('.esc-panel .hd-icons button')][j]?.click(); },
    hit: (i) => { if (api.ready(6)) live.typeHit?.(i); },
    lights: draft.rgb, light: (i, bit) => { if (api.ready(7)) live.lightFlip?.[i]?.[bit]?.(); },
    canListen, listen: (item) => { const seq = item === 'walkman' ? clue().melody : clue().beat; if (!seq) return; seq.forEach((v, i) => (item === 'walkman' ? note(v, i * 0.55) : drum(v, i * 0.55))); },
  };
  const models = hongdaeModels(io);
  // Which close-up is open, and the number lock on its own wheels.
  function closeup(id, r) {
    const D = r?.done || 0;
    if (id === 'lockers') return { open: has(D, 0), dial: 0 };
    if (id === 'stagedoor') return { open: has(D, 5), dial: 5 };
    if (id === 'amp') return { open: has(D, 2) };
    if (id === 'mixer') return { open: has(D, 3) };
    if (id === 'console') return { open: has(D, 4) };
    if (id === 'drums') return { open: has(D, 6) };
    if (id === 'lightboard') return { open: has(D, 7) };
    return { open: false };
  }

  function keyboard(onKey, first) {
    return row('hd-keys', SCALE.map((_, i) => {
      const b = el('button');
      const dot = el('i'); dot.style.background = KEY_COLOR[i];
      b.append(dot, el('span', null, String(i + 1)));
      if (first === i + 1) b.append(el('span', 'star', '♪'));
      b.onpointerdown = () => { note(i + 1); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 140); onKey?.(i + 1); };
      return b;
    }));
  }

  // --- What each thing shows -------------------------------------------------
  const holds = {
    posters: () => [row('hd-row', (clue().posters || []).map(poster))],
    mirror: () => [hint('📸 ' + T('polaroids')), corners(), ...(clue().colors !== undefined && api.run()?.done & 32 ? [bandPhoto()] : [])],
    lockers: () => (api.ready(0) ? [hint('🔒 ' + T('lockerLock')), ...api.lock({ k: 0, min: 4, max: 4 })] : has(api.run().done, 0) ? [hint('🔓 ' + T('open'))] : []),
    walkman: () => (api.ready(1) ? earpiece('walkman', clue().melody, note, 8) : []),
    xylo: () => [hint('🎶 ' + T('xylo')), keyboard(null)],
    warmkeys() {
      if (!api.ready(1)) return [];
      const typed = el('div', 'hd-typed', draft.notes.join(' ') || '·');
      live.typeKey = (n) => { if (draft.notes.length < 5) draft.notes.push(n); typed.textContent = draft.notes.join(' '); };
      const out = [hint('🎹 ' + T('fiveNotes')), keyboard((n) => live.typeKey(n), clue().first), typed];
      if (clue().melody) out.push(...listenBtn(T('listen'), clue().melody, note, 8));
      out.push(row('esc-btns', [
        button('', '↺', () => { draft.notes = []; typed.textContent = '·'; }),
        button('primary', '✔ ' + T('play'), async () => {
          if (draft.notes.length !== 5) { api.toast(T('fiveNotes')); return; }
          const d = await api.act('keys', { notes: draft.notes });
          wrongToast(d);
          draft.notes = [];
          api.redraw();
        }),
      ]));
      return out;
    },
    amp() {
      if (!api.ready(2)) return has(api.run().done, 2) ? [hint('🔊 ' + T('ampOn'))] : [];
      const knobs = row('hd-knobs', KNOBS.map((k, i) => {
        const cap = el('div', 'cap'); cap.style.background = COLOR[k];
        const val = el('b', null, String(draft.knobs[i]));
        const set = (v) => { draft.knobs[i] = Math.max(0, Math.min(10, v)); val.textContent = String(draft.knobs[i]); cap.style.setProperty('--a', (-135 + draft.knobs[i] * 27) + 'deg'); live.knobs3d?.[i]?.(draft.knobs[i]); };
        (live.knobSet ||= [])[i] = set;
        set(draft.knobs[i]);
        return row('hd-knob', [cap, val, row('', [button('', '−', () => set(draft.knobs[i] - 1)), button('', '+', () => set(draft.knobs[i] + 1))])]);
      }));
      return [knobs, button('primary', '🔌 ' + T('ampTry'), async () => { const d = await api.act('amp', { v: draft.knobs }); wrongToast(d); if (d.right) { tone(110, 0, 1.2, 'sawtooth', 0.08); } api.redraw(); })];
    },
    patch() {
      if (!has(api.run().done, 1)) return [];
      const p = clue().patch;
      return p ? [patchDrawing(p)] : [];
    },
    cueboard() {
      if (!has(api.run().done, 1)) return [];
      const w = clue().want;
      return w ? [hint('📝 ' + T('want')), row('hd-icons', w.map((i) => el('div', 'hd-pad', INST[INSTRUMENTS[i]])))] : [];
    },
    mixer() {
      if (!api.ready(3)) return has(api.run().done, 3) ? [el('div', 'hd-big', '🎚️ ' + (clue().digits?.[1] ?? '?'))] : [];
      const f = row('hd-faders', draft.faders.map((up, i) => {
        const b = el('button', up ? 'up' : ''); b.append(el('i'));
        const flip = () => { draft.faders[i] = !draft.faders[i]; b.classList.toggle('up', draft.faders[i]); live.faders3d?.[i]?.(draft.faders[i]); };
        b.onclick = flip;
        (live.faderFlip ||= [])[i] = flip;
        return row('hd-fader', [b, el('b', null, String(i + 1))]);
      }));
      return [f, button('primary', '✔ ' + T('mixTry'), async () => {
        const d = await api.act('faders', { up: draft.faders.map((u, i) => (u ? i : -1)).filter((i) => i >= 0) });
        wrongToast(d);
        api.redraw();
      })];
    },
    records() {
      if (!has(api.run().done, 1)) return [];
      return [row('hd-row', (clue().songs || []).map((s) => {
        if (!s) return el('div', 'hd-sleeve no', '?');
        const d = el('div', 'hd-sleeve');
        d.append(el('div', null, ICON[s.icon]), el('span', null, '⏱'), el('b', null, String(s.bpm)));
        return d;
      }))];
    },
    console() {
      if (!api.ready(4)) return has(api.run().done, 4) ? [el('div', 'hd-big', '💡 ' + (clue().digits?.[2] ?? '?'))] : [];
      const picked = el('div', 'hd-typed', draft.cues.map((i) => ICON[i]).join(' ') || '·');
      const icons = clue().icons || [];
      const grid = row('hd-icons', icons.map((ic) => {
        const b = el('button', draft.cues.includes(ic) ? 'used' : '', ICON[ic]);
        b.onclick = () => { if (draft.cues.includes(ic) || draft.cues.length >= 6) return; draft.cues.push(ic); b.classList.add('used'); picked.textContent = draft.cues.map((i) => ICON[i]).join(' '); live.cues3d?.[icons.indexOf(ic)]?.(true); };
        return b;
      }));
      return [hint('🎛️ ' + T('cues')), grid, picked, row('esc-btns', [
        button('', '↺', () => { draft.cues = []; live.cues3d?.forEach((f) => f(false)); api.redraw(); }),
        button('primary', '✔ ' + T('cueTry'), async () => {
          if (draft.cues.length !== 6) return;
          const d = await api.act('cues', { order: draft.cues });
          wrongToast(d);
          draft.cues = [];
          api.redraw();
        }),
      ])];
    },
    drumpad() {
      if (!has(api.run().done, 1)) return [];
      const shown = el('div', 'hd-big', padHit === api.run().id ? '🥁 ' + clue().digits?.[3] : '🥁 ·');
      const hit = () => { drum(1); padHit = api.run().id; shown.textContent = '🥁 ' + clue().digits?.[3]; };
      // (bare hands do nothing here: the sticks from the bag, held, wake it; Yozi 2026-12-19)
      if (!api.hand.used('sticks')) return api.hand.is('sticks') ? [api.hand.useButton(() => { api.hand.markUsed('sticks'); api.hand.drop(); api.redraw(); hit(); })] : [];
      return [hint('🥢 ' + T('pad')), button('primary', '🥢 ' + T('tap'), hit), shown];
    },
    stagedoor: () => (api.ready(5) ? [hint('🔒 ' + T('doorLock')), ...api.lock({ k: 5, min: 4, max: 4 })] : []),
    tape0: () => tapeOf(0), tape1: () => tapeOf(1), tape2: () => tapeOf(2), tape3: () => tapeOf(3),
    iem: () => (api.ready(6) ? earpiece('iem', clue().beat, (v, at) => drum(v, at), 4) : []),
    stickbag() {
      if (!has(api.run().done, 5)) return [];
      const b = clue().back;
      if (b == null) return [];
      return [hint('🥢 ' + T('stick')), el('div', 'hd-arrow', b ? '◀' : '▶')];
    },
    drums() {
      if (api.ready(6)) {
        const typed = el('div', 'hd-typed', draft.hits.map((i) => DRUM[DRUMS[i]]).join(' ') || '·');
        live.typeHit = (i) => { if (draft.hits.length < 6) draft.hits.push(i); typed.textContent = draft.hits.map((x) => DRUM[DRUMS[x]]).join(' '); };
        const pads = row('hd-icons', DRUMS.map((k, i) => {
          const b = el('button', 'hd-pad', DRUM[k]);
          b.onpointerdown = () => { drum(i); b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 120); live.typeHit(i); };
          return b;
        }));
        const out = [hint('🥁 ' + T('sixHits')), pads, typed];
        if (clue().beat) out.push(...listenBtn(T('listen'), clue().beat, (v, at) => drum(v, at), 4));
        out.push(row('esc-btns', [
          button('', '↺', () => { draft.hits = []; typed.textContent = '·'; }),
          button('primary', '✔ ' + T('play'), async () => {
            if (draft.hits.length !== 6) { api.toast(T('sixHits')); return; }
            const d = await api.act('drums', { hits: draft.hits });
            wrongToast(d);
            draft.hits = [];
            api.redraw();
          }),
        ]));
        return out;
      }
      return encore(1);
    },
    plot() {
      if (!has(api.run().done, 5)) return [];
      const p = clue().plot;
      if (!p) return [];
      const d = el('div', 'hd-plot');
      d.append(hint('🗺️ ' + T('plotFrom')), row('spots', p.map((m) => el('div', null, MEMBER[m]))), el('div', 'crowd', '👥👥👥👥👥'));
      return [d];
    },
    lightboard() {
      if (!api.ready(7)) return has(api.run().done, 7) ? [hint('💡 ' + T('lit'))] : [];
      const preview = () => api.built()?.set({ lights: [...draft.rgb] });
      const lamps = row('hd-lamps', draft.rgb.map((m, i) => {
        const glass = el('div', 'glass'); glass.style.background = MIX[m];
        const sw = Object.entries(LIGHTS).map(([name, bit]) => {
          const b = el('button', draft.rgb[i] & bit ? 'on' : '', name);
          b.style.background = { R: '#e5484d', G: '#3fd07a', B: '#3b6cff' }[name];
          b.onclick = () => { draft.rgb[i] ^= bit; b.classList.toggle('on', !!(draft.rgb[i] & bit)); glass.style.background = MIX[draft.rgb[i]]; preview(); live.lamps3d?.[i]?.(draft.rgb[i]); };
          ((live.lightFlip ||= {})[i] ||= {})[bit] = b.onclick;
          return b;
        });
        return row('hd-lamp', [glass, ...sw]);
      }));
      return [hint('👀 ' + T('lampsFrom')), lamps, button('primary', '💡 ' + T('lightTry'), async () => {
        const d = await api.act('lights', { rgb: draft.rgb });
        wrongToast(d);
        if (d.right) lit = [...draft.rgb];
        api.redraw();
      })];
    },
    keys: () => encore(0), guitar: () => encore(2), mic: () => encore(3),
    ...Object.fromEntries(Array.from({ length: MONITORS }, (_, i) => ['mon' + i, () => (api.ready(8) ? [button('primary', '🔉 ' + T('mute'), async () => {
      const d = await api.act('mute', { i });
      if (d.wrong) api.toast('🔇 ' + T('notThis') + ' ⏳ ' + secs(d) + 's'); else wrongToast(d);
      api.redraw();
    })] : [])])),
  };
  function tapeOf(i) {
    if (!has(api.run().done, 1)) return [];
    const v = clue().tapes?.[i];
    if (v == null) return [];
    const tp = el('div', 'hd-tape');
    tp.style.background = COLOR[KNOBS[i]];
    const five = Math.floor(v / 5), rest = v % 5;
    tp.textContent = '⚄'.repeat(five) + (rest ? ['', '⚀', '⚁', '⚂', '⚃'][rest] : '');
    return [hint('🩹 ' + T('tape')), row('hd-row', [tp])];
  }
  function patchDrawing(p) {
    const W = 300, H = 210, c = document.createElement('canvas');
    c.width = W * 2; c.height = H * 2; c.style.width = '100%'; c.style.maxWidth = W + 'px';
    const g = c.getContext('2d');
    g.scale(2, 2);
    g.fillStyle = '#1c1c22'; g.fillRect(0, 0, W, H);
    const xs = (i) => 28 + i * 48.8;
    const cols = ['#e5484d', '#e5484d', '#3b6cff', '#3b6cff', '#ffd23f', '#ffd23f'];
    g.font = '22px system-ui'; g.textAlign = 'center';
    INSTRUMENTS.forEach((k, i) => g.fillText(INST[k], xs(i), 26));
    p.forEach((ch, i) => {
      g.strokeStyle = cols[(i * 5) % 6]; g.lineWidth = 4;
      g.beginPath(); g.moveTo(xs(i), 36);
      g.bezierCurveTo(xs(i), 110 + (i % 3) * 14, xs(ch), 90 - (ch % 2) * 16, xs(ch), 172);
      g.stroke();
    });
    g.fillStyle = '#fff'; g.font = '900 18px system-ui';
    for (let i = 0; i < 6; i++) { g.fillStyle = '#444'; g.fillRect(xs(i) - 15, 174, 30, 28); g.fillStyle = '#fff'; g.fillText(String(i + 1), xs(i), 195); }
    return c;
  }
  function bandPhoto() {
    const cs = clue().colors;
    return row('hd-band', MEMBER.map((m, i) => { const d = el('div', null, m); d.style.background = cs ? MIX[cs[i]] : '#999'; if (!cs) d.textContent = '?'; return d; }));
  }
  function scoreView() {
    const s = clue().encore || [], at = clue().enc || 0;
    return row('hd-score', PARTS.map((k, j) => row('', [el('span', null, PART[k]), ...s.map((x, i) => {
      const cell = el('i', i === at ? 'now' : i < at ? 'past' : '');
      if (x === j) cell.style.background = PART_COLOR[j];
      return cell;
    })])));
  }
  const struck = new Set(); // (the chord's places this player has struck)
  // The encore at one of its four places: the score one hit at a time, then the last chord.
  function encore(part) {
    if (!api.ready(9)) return [];
    const c = clue(), done = (c.enc || 0) >= (c.encore?.length || 99);
    const out = [scoreView()];
    if (!done) out.push(button('primary', PART[PARTS[part]] + ' ' + T('hit'), async () => {
      playPart(part);
      const d = await api.act('hit', { part });
      if (d.miss) api.toast('↺ ' + T('again'));
      api.redraw();
    }));
    else {
      // Which places are struck (the chord is done when all four are, in any order).
      const n = Math.min(PARTS.length, c.chord || 0);
      out.push(hint('💥 ' + T('chordSolo')), row('hd-icons', PARTS.map((k, j) => {
        const d = el('div', 'hd-pad' + (struck.has(j) ? '' : ' used'), PART[k]);
        if (struck.has(j)) d.style.background = PART_COLOR[j];
        return d;
      })), el('div', 'hd-big', n + ' / ' + PARTS.length), button('primary', '💥 ' + T('chord'), async () => {
        playPart(part);
        const d = await api.act('chord', { part });
        if (d && d.status !== 'stage' && d.status !== 'bad' && !d.error) struck.add(part);
        if (d?.open) cheer();
        api.redraw();
      }));
    }
    return out;
  }
  function playPart(part) {
    if (part === 0) [1, 3, 5].forEach((n) => note(n));
    else if (part === 1) { drum(0); drum(4, 0.05); }
    else if (part === 2) [130.8, 196, 261.6].forEach((f) => tone(f, 0, 0.8, 'sawtooth', 0.06));
    else tone(440, 0, 0.6, 'sine', 0.15);
  }

  // --- The bag ----------------------------------------------------------------
  function bag(r, item) {
    const c = r.clue || {}, D = r.done;
    item('📸', 'polaroids', corners());
    if (has(D, 0)) item('🥢', 'sticks', ...(c.back != null && has(D, 5) ? [el('div', 'hd-arrow', c.back ? '◀' : '▶')] : []), ...(api.hand.used('sticks') ? [] : [api.hand.holdButton('sticks', '🥢', T('item.sticks'))]));
    if (has(D, 0) && !has(D, 1)) item('📼', 'walkman');
    if (has(D, 1)) item('🎫', 'pass', row('hd-icons', (c.pass || []).map((i) => {
      const d = el('div', 'hd-pad'); d.style.fontSize = '22px';
      d.append(el('div', null, PASS_ICON[PASS[i]]), el('b', null, i !== 3 && c.digits?.[i] != null ? String(c.digits[i]) : '·'));
      return d;
    })), ...(api.hand.used('pass') ? [] : [api.hand.holdButton('pass', '🎫', T('item.pass'))]));
    if (has(D, 1) && !has(D, 4)) item('📃', 'setlist', row('hd-icons', (c.icons || []).map((ic) => el('div', 'hd-pad', ICON[ic]))), ...(c.slowFirst != null ? [el('div', 'hd-big', c.slowFirst ? '🐢 ➜ 🐇' : '🐇 ➜ 🐢')] : []));
    if (has(D, 5)) item('🖼️', 'band', bandPhoto());
    if (has(D, 8)) item('🎼', 'score', scoreView());
    return true;
  }

  // --- The doors and the room's look ------------------------------------------
  const passed = (r) => has(r?.done || 0, 1) && api.hand.used('pass');
  function action(p, r, L) {
    if (!r || r.state !== 'playing') return null;
    // The backstage door: the pass opens it only from my hand (the server keeps only that it was found).
    if (!passed(r) && p.z < L.walls[0] && Math.abs(p.z - L.walls[1]) < 1.6 && Math.abs(p.x) < 1.6) {
      if (has(r.done, 1) && api.hand.is('pass')) return { key: 'hd-door1-use', label: '✋ 🎫 ' + t('escape.use'), run: () => { api.hand.markUsed('pass'); api.hand.drop(); api.game.sfx?.door?.(); api.toast('🟢 ' + T('passIn')); dress(api.built(), api.run(), { playing: true }); } };
      return { key: 'hd-door1', label: '🔒 ' + t('escape.locked'), run: () => api.toast('🔴 ' + T('needPass')) };
    }
    return null;
  }
  function dress(b, r, { playing }) {
    const c = r?.clue || {}, D = r?.done || 0, L = b.layout, p = api.atMe();
    clearInterval(howlTimer);
    howlTimer = playing ? setInterval(howlTick, 200) : 0;
    if (!playing) howl(false);
    if (r?.state === 'clear') { b.set({ open: [true, true, true], amp: true, mixer: true, console: true, lights: lit || [7, 7, 7, 7], howl: -1, curtain: true, out: true }); return; }
    if (!playing) { b.set({ open: [false, false, false], posters: null, posterArt: null, amp: false, mixer: false, console: false, lights: [0, 0, 0, 0], howl: -1, curtain: false, out: false }); return; }
    b.set({
      open: [p.z > L.walls[0] - 0.9, passed(r), has(D, 5)],
      posters: c.posters || null,
      posterArt: posterArt(c.posters),
      amp: has(D, 2), mixer: has(D, 3), console: has(D, 4),
      ...(has(D, 7) ? { lights: lit || [7, 7, 7, 7] } : api.viewing() === 'lightboard' ? {} : { lights: [0, 0, 0, 0] }),
      howl: api.ready(8) && c.howl != null ? c.howl : -1,
      curtain: false, out: false,
    });
  }
  // The posters on the wall, drawn as on the panel (the same object while they stay the same).
  let artKey = '', art = null;
  function posterArt(list) {
    const key = JSON.stringify(list || null);
    if (key !== artKey) { artKey = key; art = list ? list.map((q) => ({ bg: COLOR[q.color], icon: ICON[q.icon], border: q.border, date: q.date.slice(0, 2) + '.' + q.date.slice(2) })) : null; }
    return art;
  }
  // What was found, and where to go next (Yozi: say what you got and where it goes).
  // Free-order groups: after one is done, say what is still left in that room,
  // so nobody wonders which prop to read next.
  const GROUPS = [[2, 3, 4], [6, 7, 8]];
  function solved(k) {
    api.game.sfx?.reveal?.();
    const D = api.run()?.done || 0;
    const g = GROUPS.find((x) => x.includes(k));
    const left = g ? g.filter((j) => !has(D, j) && j !== k) : [];
    api.toast('✓ ' + T('got.' + k) + (left.length ? ' ' + T('left', { list: left.map((j) => T('puz.' + j)).join(', ') }) : ''));
    return true;
  }
  const HINT_PROPS = [['mirror', 'posters'], ['walkman', 'warmkeys'], ['amp', 'tape0', 'tape1', 'tape2', 'tape3'], ['patch', 'cueboard', 'mixer'], ['records', 'console'],
    ['stagedoor', 'drumpad'], ['iem', 'drums', 'stickbag'], ['plot', 'lightboard'], Array.from({ length: MONITORS }, (_, i) => 'mon' + i), ['keys', 'drums', 'guitar', 'mic']];
  function reveal(k, a) {
    const show = (s) => el('div', 'hd-big', s);
    if (k === 0 || k === 5) return show(String(a));
    if (k === 1 || k === 2 || k === 3) return show(String(a));
    if (k === 4) return show(a.map((i) => ICON[i]).join(' '));
    if (k === 6) return show(a.map((i) => DRUM[DRUMS[i]]).join(' '));
    if (k === 7) return row('hd-lamps', a.map((m) => { const d = el('div', 'glass'); d.style.cssText = `width:40px;height:40px;border-radius:50%;margin:auto;background:${MIX[m]}`; return d; }));
    if (k === 8) return show('🔊 ' + (a + 1));
    return show(a.map((i) => PART[PARTS[i]]).join(' '));
  }
  // The way out is the show (Yozi: each room ends its own way): on the
  // stage, facing the crowd, the curtain goes up, the band cheers you from
  // the floor; then the result.
  function finale(done) {
    const L = api.layout();
    if (L) api.game.warp(0, L.marks[0].z + 2, Math.PI);
    howl(false);
    cheer();
    setTimeout(cheer, 1800);
    setTimeout(done, 6500);
  }
  // The music: a low, warm club groove; faster in the last five minutes.
  const tune = {
    id: 'escape-hongdae', bpm: 96, swing: 1,
    chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 55]], pad: true,
    bass: [33, 29, 31, 28], bassHits: [[0, 0, 1.5], [0, 2.5, 1]],
    kick: [0, 4], snare: [4], rim: [], hat: 'off',
    scale: [57, 60, 62, 64, 67, 69, 72], melodyFrom: 8, melody: 0.3, lead: 'pluck',
  };
  const rush = {
    id: 'escape-hongdae-rush', bpm: 138, swing: 1,
    chords: [[45, 52, 57, 60], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    bass: [33, 33, 29, 31], octaveBass: true,
    kick: [0, 2, 4, 6], snare: [2, 6], rim: [], hat: 'all',
    scale: [57, 60, 62, 64, 67, 69], melodyFrom: 4, melody: 0.35, lead: 'pluck',
  };
  return {
    holds: (id) => holds[id]?.() || [],
    bag, action, dress, solved, reveal, tune, rush, finale, models, closeup,
    hintProps: (k) => HINT_PROPS[k] || [],
    // The first hint's line while a thing found waits in the bag for my hand (the door, the pad).
    hintWhere(k, r) {
      const D = r?.done || 0;
      if (has(D, 1) && !api.hand.used('pass')) return T('where.pass');
      if (k === 5 && has(D, 1) && !api.hand.used('sticks')) return T('where.sticks');
      return null;
    },
    look: async () => { ctx(); return null; }, // (a tap: the sounds may start)
  };
}

export { ICONS }; // (tests)
