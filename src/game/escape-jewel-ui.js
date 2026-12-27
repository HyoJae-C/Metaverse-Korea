// "The Moon of Seoul" (강남 갤러리 2관): the screens of both sides. The tiger
// (inside) looks into things, holds what is in the bag and uses it by hand;
// the magpies (in the van) read the code book, watch the plan and the
// screens, type at the terminal, work the winch and the scope. What one
// side must tell the other goes over the signal pad: arrows, shapes, marks,
// digits, drawn large on the others' screens, so no chat or microphone is
// needed. The frame (game/escape-room.js) calls createUi(api); the rules
// and the answers are core/escape-jewel-rules.js (signed in:
// supabase/129_escape_jewel.sql).
//
// Downloaded when you walk into the gallery's second hall, with the rules.
import { START, GOAL, ALARM_MS, CRANKS, CRANK_STAGES, DIRS, GRID, TOP, WEIGHTS, WAVE_MS, SWAP_MS, LURE_MS, JEWEL, WIRES, crossed, guardX, has, ready, waveNow } from '../core/escape-jewel-rules.js';
import { cellAt, inShade, drawScroll } from '../core/escape-jewel.js';
import { createJewelStreet } from './escape-jewel-street.js';
import { playBusted } from './escape-jewel-busted.js';
import { playAlarmCut } from './escape-jewel-cut.js';
import { MODELS } from './escape-jewel-closeup.js';

const STYLE = `
.jw-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; align-items: center; margin: 10px 0; }
.jw-card { min-width: 52px; min-height: 52px; padding: 6px 8px; border-radius: 12px; background: #fff; border: 2px solid #e2dccf; display: grid; place-items: center; font-weight: 900; font-size: 24px; color: #1c2540; }
.jw-card small { display: block; font-size: 12px; color: #6a6560; }
button.jw-card { font-family: inherit; cursor: pointer; touch-action: manipulation; }
button.jw-card.on { background: #1c2540; color: #ffe27a; border-color: #1c2540; }
.jw-tab { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 10px auto; max-width: 320px; }
.jw-tab > div { display: flex; align-items: center; justify-content: center; gap: 6px; padding: 6px; border-radius: 10px; background: #f3ead6; font-weight: 900; font-size: 20px; color: #1c2540; }
.jw-cv { display: block; margin: 8px auto; border-radius: 12px; max-width: 100%; touch-action: none; }
.jw-sigpad { margin: 12px 0 4px; padding: 8px 10px 10px; border-radius: 14px; background: #1c2540; color: #cfd8ee; position: sticky; bottom: 0; z-index: 2; box-shadow: 0 -6px 14px rgba(0,0,0,.18); }
.jw-sigpad > b { display: block; font-size: 12px; letter-spacing: .08em; margin-bottom: 6px; color: #ffe27a; }
.jw-sigpad .jw-row { margin: 0; gap: 6px; }
.jw-sigpad button { min-width: 44px; min-height: 44px; border-radius: 10px; border: 0; background: #2d3a63; color: #fff; font: inherit; font-size: 20px; font-weight: 900; cursor: pointer; touch-action: manipulation; display: grid; place-items: center; padding: 2px 6px; }
.jw-sigpad button:active { background: #ffe27a; color: #1c2540; }
.jw-sig { position: fixed; left: 50%; top: 24%; transform: translateX(-50%); z-index: 3000; display: flex; align-items: center; gap: 14px; padding: 10px 22px; border-radius: 22px; border: 3px solid #000; background: #ffe27a; color: #1c2540; font-weight: 900; font-size: clamp(34px, 9vmin, 64px); box-shadow: 0 6px 0 #000; pointer-events: none; animation: jw-pop .25s ease-out; }
.jw-sig small { font-size: 16px; }
@keyframes jw-pop { from { transform: translateX(-50%) scale(.5); opacity: 0; } }
.jw-term { background: #06120b; border-radius: 12px; padding: 10px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; color: #54e08a; box-shadow: inset 0 0 0 2px #123a22; }
.jw-term pre { margin: 0; height: 190px; overflow-y: auto; white-space: pre-wrap; word-break: break-all; font: inherit; font-size: 13px; line-height: 1.45; }
.jw-term .in { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
.jw-term input { flex: 1; min-width: 0; background: #0b1f13; border: 1px solid #1d5a35; border-radius: 8px; color: #b6ffcf; font: inherit; font-size: 16px; padding: 8px; outline: none; }
.jw-term .chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.jw-term button { background: #123a22; color: #b6ffcf; border: 0; border-radius: 8px; font: inherit; font-size: 14px; min-height: 36px; padding: 4px 10px; cursor: pointer; touch-action: manipulation; }
.jw-term .bad { color: #ff7b6b; } .jw-term .ok { color: #ffe27a; }
.jw-lamp { display: inline-block; width: 22px; height: 22px; border-radius: 50%; background: #c0392b; box-shadow: 0 0 0 3px #000, 0 0 14px #c0392b; vertical-align: middle; }
.jw-lamp.on { background: #3fd07a; box-shadow: 0 0 0 3px #000, 0 0 14px #3fd07a; }
.jw-pad { display: grid; grid-template-columns: repeat(3, 56px); gap: 6px; justify-content: center; margin: 8px 0; }
.jw-pad button { height: 52px; border-radius: 12px; border: 0; background: #1c2540; color: #fff; font: inherit; font-size: 24px; font-weight: 900; cursor: pointer; touch-action: manipulation; }
.jw-pad button.down { background: #c0392b; } .jw-pad button.up { background: #56617f; }
.jw-bar { height: 16px; border-radius: 999px; background: #e2dccf; overflow: hidden; margin: 8px 0; }
.jw-bar i { display: block; height: 100%; background: #c0392b; width: 100%; }
.jw-left { text-align: center; font-weight: 900; font-size: 22px; color: #c0392b; font-variant-numeric: tabular-nums; }
.jw-chips { position: fixed; left: 50%; top: 112px; transform: translateX(-50%); z-index: 30; display: flex; gap: 8px; pointer-events: none; }
.jw-chips span { background: rgba(10, 12, 20, .82); color: #fff; border: 2px solid #f5c518; border-radius: 999px; padding: 4px 12px; font-weight: 900; font-size: 16px; font-variant-numeric: tabular-nums; }
.jw-chips.jw-hide { top: 152px; }
.jw-go { position: fixed; left: 50%; top: 122px; transform: translateX(-50%); z-index: 30; max-width: min(92vw, 460px); background: #f5c518; color: #1b1b1f; border-radius: 14px; padding: 10px 16px; font-weight: 900; font-size: 17px; text-align: center; box-shadow: 0 6px 18px rgba(0,0,0,.3); pointer-events: none; animation: jw-go 1.2s ease-in-out infinite alternate; }
@keyframes jw-go { from { transform: translateX(-50%) scale(1); } to { transform: translateX(-50%) scale(1.04); } }
.jw-chips.jw-hide span { border-color: #7fd6a0; }
.jw-ride { position: fixed; inset: 0; z-index: 60; background: #05060a; display: grid; place-items: center; font-size: 64px; transition: opacity .5s; }
.jw-ride.out { opacity: 0; }
.jw-alarm { position: fixed; inset: 0; z-index: 25; pointer-events: none; box-shadow: inset 0 0 90px 30px rgba(255, 30, 30, .55); animation: jw-alarm 1.2s ease-in-out infinite; }
.jw-near { position: fixed; inset: 0; z-index: 24; pointer-events: none; box-shadow: inset 0 0 70px 14px rgba(255, 59, 59, .5); animation: jw-near .8s ease-in-out infinite; }
@keyframes jw-near { 0%, 30% { box-shadow: inset 0 0 90px 26px rgba(255, 59, 59, .6); } 60%, 100% { box-shadow: inset 0 0 40px 4px rgba(255, 59, 59, .12); } }
@keyframes jw-alarm { 50% { box-shadow: inset 0 0 60px 10px rgba(255, 30, 30, .15); } }
.jw-chips span.low { border-color: #ff5a4a; color: #ffd0ca; }
.jw-news { position: fixed; inset: 0; z-index: 4100; background: #0b1020; color: #fff; display: grid; grid-template-rows: auto 1fr auto; font-family: inherit; animation: jw-fade .5s ease-out; }
@keyframes jw-fade { from { opacity: 0; } }
.jw-news header { display: flex; align-items: center; gap: 10px; padding: 10px 16px; background: #14204a; font-weight: 900; letter-spacing: .06em; }
.jw-news header b { background: #d92b2b; padding: 3px 10px; border-radius: 4px; animation: jw-blink 1s steps(2) infinite; }
@keyframes jw-blink { 50% { opacity: .55; } }
.jw-news main { display: grid; place-items: center; padding: 10px; overflow: hidden; }
.jw-news main > div { display: flex; flex-wrap: wrap; gap: 18px; align-items: center; justify-content: center; max-width: 900px; }
.jw-news canvas { width: min(46vw, 300px); border: 6px solid #fff; border-radius: 4px; background: #1c2540; }
.jw-news h1 { margin: 0 0 8px; font-size: clamp(24px, 6vmin, 46px); line-height: 1.15; font-weight: 900; }
.jw-news p { margin: 4px 0; font-size: clamp(14px, 2.8vmin, 20px); opacity: .92; max-width: 22em; }
.jw-news footer { background: #d92b2b; overflow: hidden; white-space: nowrap; font-weight: 900; padding: 8px 0; font-size: clamp(14px, 3vmin, 20px); }
.jw-news footer span { display: inline-block; padding-left: 100%; animation: jw-tick 14s linear infinite; }
@keyframes jw-tick { to { transform: translateX(-100%); } }
`;
let styled = false;

const SHAPE = ['●', '▲', '■', '◆'], ARROW = { u: '⬆', r: '➡', d: '⬇', l: '⬅' }, LETTER = 'ABCDEF';
const WIRE_COLOR = { red: '#d8452f', blue: '#2f6fd6', green: '#2f8f4b', yellow: '#e3b341', white: '#f4f2ee' };
const ITEM_ICON = { card: '💳', spray: '🧴', rope: '🪢', pouch: '👝', gem: '💎', scroll: '📜' };

// One of the roster's eight marks (made-up signs: strokes, not letters), drawn.
function glyph(i, size = 40, color = '#1c2540') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  c.style.width = c.style.height = size + 'px';
  const g = c.getContext('2d');
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
  const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.stroke(); };
  const O = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); fill ? g.fill() : g.stroke(); };
  [() => { O(32, 32, 20); O(32, 32, 5, true); }, () => L(10, 46, 22, 18, 34, 46, 46, 18, 56, 46), () => { L(12, 12, 52, 52); L(52, 12, 12, 52); O(32, 32, 26); },
    () => { L(12, 16, 52, 16); L(12, 32, 40, 32); L(12, 48, 52, 48); }, () => { g.beginPath(); g.arc(32, 32, 22, 0.4, 5.2); g.stroke(); L(32, 32, 50, 14); },
    () => { L(32, 8, 54, 50, 10, 50, 32, 8); L(32, 26, 32, 40); }, () => { O(22, 24, 12); O(42, 40, 12); }, () => { L(18, 8, 18, 44); g.beginPath(); g.arc(32, 44, 14, Math.PI, 0, true); g.stroke(); O(46, 26, 4, true); }][i]();
  return c;
}

export function createUi(api) {
  const { el, button, hint, game } = api;
  if (!styled) { styled = true; const s = el('style'); s.textContent = STYLE; document.head.append(s); }
  const T = (k, o) => api.t('escape.jewel.' + k, o);
  const row = (...kids) => { const r = el('div', 'jw-row'); r.append(...kids.flat().filter(Boolean)); return r; };
  const card = (text, small) => { const d = el('div', 'jw-card'); d.append(text instanceof Node ? text : document.createTextNode(text)); if (small) d.append(el('small', null, small)); return d; };
  const story = (k, o) => el('p', 'esc-story', T(k, o));
  const tig = (c) => c.role === 'tiger' || c.role === 'both', mag = (c) => c.role === 'magpie' || c.role === 'both';
  let level = 1, hand = null, lastW = '', lastSig = 0, sigEl = null, sigTimer = 0, litSince = 0, catching = false, lastRun = null, suit = false, chipsEl = null, chipsT = 0, lureEnd = 0, wasLured = false, lockUntil = 0, lastRole = null;
  let picks = { wires: [], weights: [], sw: [] }, termLog = [], termHist = [], grabUntil = 0;
  const reset = () => { level = 1; lastRole = null; boarded = false; hand = null; lastW = ''; lastSig = 0; picks = { wires: [], weights: [], sw: [] }; termLog = []; termHist = []; grabUntil = 0; lureEnd = 0; wasLured = false; lockUntil = 0; boarding = false; inVan = false; lastAlarm = 0; turns = 0; hung = false; suit = false; try { suit = sessionStorage.getItem('mk.jw.suit') === String(lastRun); } catch { /* storage blocked */ } };
  // A widget that draws itself every frame for as long as it is on the page.
  const live = (node, draw) => { const loop = () => { if (!node.isConnected) return; draw(); requestAnimationFrame(loop); }; requestAnimationFrame(() => requestAnimationFrame(loop)); draw(); return node; };
  const canvas = (w, h, shown = w) => { const c = el('canvas', 'jw-cv'); c.width = w; c.height = h; c.style.width = shown + 'px'; return c; };

  // --- The signal pad -----------------------------------------------------------
  // What a signal looks like ('a:u' an arrow, 'd:7' a digit, 's:2' a shape, 'g:5' a mark, 'c:11' a floor tile, 'l:r2' a line, 'k:red' a wire, 'x:B' a letter).
  function sigNode(v, big = false) {
    const [kind, x] = String(v).split(':');
    if (kind === 'a') return document.createTextNode({ u: '⬆', r: '➡', d: '⬇', l: '⬅', dn: '⤓', st: '✋', go: '🟢', no: '🔴', re: '↩️ ' + T('ui.fromStart') }[x] || '?');
    if (kind === 's') return document.createTextNode(SHAPE[+x] || '?');
    if (kind === 'g') return glyph(+x, big ? 72 : 30, big ? '#1c2540' : '#fff');
    if (kind === 'k') { const d = el('span'); d.style.cssText = `display:inline-block;width:${big ? 64 : 28}px;height:${big ? 64 : 28}px;border-radius:50%;background:${WIRE_COLOR[x] || '#888'};box-shadow:0 0 0 3px #000`; return d; }
    if (kind === 'c' || kind === 'l') {
      const n = kind === 'c' ? 4 : GRID, s = big ? 16 : 7, c = canvas(n * s + 2, n * s + 2, n * s + 2);
      c.className = '';
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.strokeStyle = '#8791ad';
      for (let i = 0; i <= n; i++) { g.strokeRect(1 + i * s, 1, 0, n * s); g.strokeRect(1, 1 + i * s, n * s, 0); }
      g.fillStyle = '#d92b2b';
      if (kind === 'c') g.fillRect(1 + (+x % 4) * s, 1 + Math.floor(+x / 4) * s, s, s);
      else if (x[0] === 'r') g.fillRect(1, 1 + +x[1] * s + s / 3, n * s, s / 3);
      else g.fillRect(1 + +x[1] * s + s / 3, 1, s / 3, n * s);
      return c;
    }
    return document.createTextNode(x ?? '?');
  }
  const send = (v) => { game.sfx?.tock?.(); api.act('sig', { v }); };
  const SIG = {
    arrows: ['a:l', 'a:u', 'a:d', 'a:r'], hang: ['a:l', 'a:u', 'a:d', 'a:r', 'a:dn', 'a:st'], go: ['a:go', 'a:no'], shapes: [0, 1, 2, 3].map((i) => 's:' + i), glyphs: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => 'g:' + i),
    digits: [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((i) => 'd:' + i), wires: WIRES.map((w) => 'k:' + w), letters: [...LETTER].map((x) => 'x:' + x),
    cells: [...Array(16).keys()].map((i) => 'c:' + i), lines: [0, 1, 2, 3, 4].flatMap((i) => ['l:r' + i, 'l:c' + i]),
  };
  function sigPad(...kinds) {
    const box = el('div', 'jw-sigpad');
    box.append(el('b', null, '📡 ' + T('ui.signal')));
    for (const kind of kinds) {
      const r = el('div', 'jw-row');
      r.style.marginTop = '6px';
      for (const v of SIG[kind]) { const b = button(null, '', () => send(v)); b.append(sigNode(v)); b.dataset.sig = v; r.append(b); }
      box.append(r);
    }
    // (Yozi 2026-12-13: after a wrong signal, one that says "from the start again")
    // (in the last row, so the pad stays short: on a phone it sticks to the bottom of the window and must not cover what it is about)
    const b = button(null, '', () => send('a:re'));
    b.append(sigNode('a:re')); b.dataset.sig = 'a:re';
    let last = box.querySelector('.jw-row:last-of-type');
    if (!last) { last = el('div', 'jw-row'); last.style.marginTop = '6px'; box.append(last); }
    last.append(b);
    return box;
  }
  // A signal that came in: large over the room for a few seconds, with a beep.
  function showSig(sig, names) {
    sigEl?.remove();
    clearTimeout(sigTimer);
    sigEl = el('div', 'jw-sig');
    sigEl.append(sigNode(sig.v, true), el('small', null, '📡 ' + (names?.[sig.by] || '')));
    document.body.append(sigEl);
    game.sfx?.pop?.();
    sigTimer = setTimeout(() => { sigEl?.remove(); sigEl = null; }, 5000);
  }

  // --- The terminal --------------------------------------------------------------
  const OUT = {
    granted: ['ok', 'ACCESS GRANTED · CAM LOOP ON'], denied: ['bad', 'ACCESS DENIED · locked 10s'], trace: ['bad', '!! TRACE DETECTED !!  -00:30'], link: ['bad', 'ERROR: NO LINK TO CAMERA (loop cable?)'],
    offline: ['bad', 'ERROR: device not reachable yet'], done: ['', 'already done'], lift1: ['ok', 'LIFT > 1F · doors open'], lift2: ['ok', 'LIFT > 2F · going up'], empty: ['bad', 'ERROR: lift is empty (no card on the pad)'],
    dark: ['ok', 'CORRIDOR LIGHTS OFF · 8s'], none: ['bad', 'ERROR: breaker cooling down (no more)'], ring: ['ok', 'RINGING… guard is on his way to the phone · 20s'], busy: ['bad', 'LINE BUSY · try again soon'], shutter: ['ok', 'SHUTTER LOCK RELEASED · crank it up by hand'], unknown: ['bad', 'unknown command · type help'], locked: ['bad', 'KEYBOARD LOCKED · wait'],
  };
  function terminal(r) {
    const c = r.clue, box = el('div', 'jw-term'), pre = el('pre'), inp = el('input'), line = el('div', 'in'), chips = el('div', 'chips');
    inp.setAttribute('aria-label', 'terminal'); inp.autocapitalize = 'off'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.maxLength = 40;
    const draw = () => { pre.replaceChildren(...termLog.map(([cls, text]) => { const s = el('span', cls || null, text + '\n'); return s; })); pre.scrollTop = pre.scrollHeight; };
    const say = (cls, text) => { termLog.push([cls, text]); if (termLog.length > 60) termLog.shift(); draw(); };
    if (!termLog.length) { termLog.push(['', 'MAGPIE-OS 2.1  ::  gallery-net (guest)'], ['', T('term.hello')]); }
    async function runCmd(raw) {
      const cmd = raw.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!cmd) return;
      termHist.push(cmd);
      say('', '> ' + cmd);
      const D = api.run()?.done ?? 0, cl = api.run()?.clue || c;
      if (cmd === 'help') { for (const k of ['scan', 'hack', 'lift', 'light', 'call', 'shutter', 'clear']) say('', '  ' + T('term.help.' + k)); return; }
      if (cmd === 'clear') { termLog = []; draw(); return; }
      if (cmd === 'scan') {
        say('', `  CAM-1 CAM-2 CAM-3 CAM-4   ${has(D, 2) ? 'LOOP' : cl.wired ? 'LINK OK' : 'NO LINK'}`);
        say('', `  LIFT   ${has(D, 3) ? '2F' : cl.lift === 1 ? '1F open' : 'B1 parked'}${cl.board ? ' · card on pad' : ''}`);
        say('', `  LIGHT  corridor · cuts left ${cl.darks}`);
        say('', `  PHONE  ${cl.phone ? 'ext. online' : 'no line'}`);
        if (cl.alarm) say(cl.unlocked || has(D, 10) ? '' : 'bad', `  SHUTTER  ${has(D, 10) ? 'open' : cl.unlocked ? 'lock released · crank by hand' : 'EMERGENCY LOCK'}`);
        return;
      }
      game.sfx?.tock?.();
      const d = await api.act('term', { cmd });
      if (d.error === 'wait') { say('bad', 'LOCKED · wait'); return; }
      if (d.error) { say('bad', d.error === 'role' ? 'ERROR: this console is not yours' : 'ERROR: ' + d.error); return; }
      const [cls, text] = OUT[d.out] || OUT.unknown;
      if (d.out === 'denied' || d.out === 'trace') lockUntil = api.now() + LOCK_MS;
      say(cls, '  ' + text);
      game.sfx?.[cls === 'ok' ? 'reveal' : cls === 'bad' ? 'bump' : 'pop']?.();
    }
    inp.onkeydown = (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { const v = inp.value; inp.value = ''; runCmd(v); }
      else if (e.key === 'ArrowUp' && termHist.length) inp.value = termHist[termHist.length - 1];
    };
    for (const ev of ['keyup', 'keypress']) inp.addEventListener(ev, (e) => e.stopPropagation());
    const go = button(null, '⏎', () => { const v = inp.value; inp.value = ''; runCmd(v); });
    line.append(el('span', null, '>'), inp, go);
    // Pieces to tap together (a phone's keyboard is slow): words, then digits.
    for (const w of ['help', 'scan', 'hack', 'cam1', 'cam2', 'cam3', 'cam4', 'lift', 'call', 'go', 'light', 'off', 'shutter', 'open', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '␣', '⌫']) {
      chips.append(button(null, w, () => {
        if (w === '⌫') inp.value = inp.value.slice(0, -1);
        else if (w === '␣') inp.value += ' ';
        else inp.value += /^\d$/.test(w) ? w : (inp.value && !inp.value.endsWith(' ') ? ' ' : '') + w + ' ';
      }));
    }
    box.append(pre, line, chips);
    draw();
    api.typing(true); // (the panel is not redrawn under the keyboard)
    return box;
  }

  // --- What each side sees ---------------------------------------------------------
  // The hall from above, as a drawing: the tiles (P4), the beams (P6), the rope (P7).
  function topView(r, { cells = null, lines = null, letters = false, arrows = null, rope = null } = {}) {
    const S = 220, cv = canvas(S, S, 220), g = cv.getContext('2d');
    return live(cv, () => {
      const c = api.run()?.clue || r.clue;
      g.fillStyle = '#d9d4cc'; g.fillRect(0, 0, S, S);
      const n = arrows || cells ? 4 : GRID, s = (S - 20) / n;
      g.strokeStyle = '#a9a294'; g.lineWidth = 1;
      for (let i = 0; i <= n; i++) { g.strokeRect(10 + i * s, 10, 0, S - 20); g.strokeRect(10, 10 + i * s, S - 20, 0); }
      g.fillStyle = '#1c2540'; g.fillRect(S / 2 - 9, S / 2 - 9, 18, 18); // the case
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (arrows) { g.font = '900 26px system-ui'; arrows.forEach((d, i) => g.fillText(ARROW[d], 10 + (i % 4 + 0.5) * s, 10 + (Math.floor(i / 4) + 0.5) * s)); }
      if (cells) cells.forEach((cell, i) => {
        const x = 10 + (cell % 4 + 0.5) * s, y = 10 + (Math.floor(cell / 4) + 0.5) * s;
        g.fillStyle = '#d8b25a'; g.beginPath(); g.arc(x, y, s * 0.36, 0, 7); g.fill();
        g.fillStyle = '#141a2e'; for (let k = 0; k <= i; k++) { g.beginPath(); g.arc(x + (k - i / 2) * 9, y, 3.6, 0, 7); g.fill(); }
      });
      for (const b of lines ? (typeof lines === 'function' ? lines(c) : lines) : []) {
        const k = +b.line[1], at = 10 + (k + 0.5) * s;
        g.strokeStyle = '#e03131'; g.lineWidth = 4;
        g.beginPath(); if (b.line[0] === 'r') { g.moveTo(10, at); g.lineTo(S - 10, at); } else { g.moveTo(at, 10); g.lineTo(at, S - 10); } g.stroke();
        if (rope) { // (a beam the tiger's torch has found: its height, 1 the lowest; one not found yet: a question mark)
          const lx = b.line[0] === 'r' ? S - 22 : at, ly = b.line[0] === 'r' ? at : S - 22;
          g.fillStyle = b.h != null ? '#fff' : '#f3c9c9'; g.beginPath(); g.arc(lx, ly, 10, 0, 7); g.fill();
          g.fillStyle = '#e03131'; g.font = '900 14px system-ui'; g.fillText(b.h != null ? String(b.h + 1) : '?', lx, ly + 1);
        }
        if (letters) { const lx = b.line[0] === 'r' ? 10 + s : at, ly = b.line[0] === 'r' ? at : 10 + s; g.fillStyle = '#fff'; g.beginPath(); g.arc(lx, ly, 11, 0, 7); g.fill(); g.fillStyle = '#e03131'; g.font = '900 15px system-ui'; g.fillText(LETTER[b.sw], lx, ly + 1); } // (a row's letter and a column's never share a spot)
      }
      const w = rope && c?.w;
      if (w) { g.fillStyle = '#e0962f'; g.beginPath(); g.arc(10 + (w.x + 0.5) * s, 10 + (w.z + 0.5) * s, s * 0.3, 0, 7); g.fill(); g.fillStyle = '#1b1b1f'; g.font = '900 16px system-ui'; g.fillText('🐯', 10 + (w.x + 0.5) * s, 10 + (w.z + 0.5) * s + 1);
        g.fillStyle = '#1c2540'; g.beginPath(); g.arc(10 + (w.x + 0.5) * s + s * 0.34, 10 + (w.z + 0.5) * s - s * 0.3, 9, 0, 7); g.fill(); g.fillStyle = '#ffe27a'; g.font = '900 13px system-ui'; g.fillText(String(w.h + 1), 10 + (w.x + 0.5) * s + s * 0.34, 10 + (w.z + 0.5) * s - s * 0.3 + 1); } // (the tiger's own height, on the same scale)
    });
  }
  // The magpies' floor plan: the rooms, the guard's torch, where the tiger is.
  function planView(r) {
    const cv = canvas(300, 250, 300), g = cv.getContext('2d'), L = api.layout();
    const X = (x) => 150 + x * 13, Z = (z) => 70 + (z + 2) * 10.5;
    return live(cv, () => {
      const run = api.run(), c = run?.clue || r.clue, D = run?.done ?? 0, now = api.now();
      g.fillStyle = '#efe7d2'; g.fillRect(0, 0, 300, 250);
      g.strokeStyle = '#5b6b8a'; g.lineWidth = 2; g.font = '700 10px system-ui'; g.textAlign = 'center'; g.fillStyle = '#5b6b8a';
      for (const [name, [x1, x2, z1, z2]] of Object.entries(L.zones)) {
        if (name === 'front' || name === 'curator' || name === 'alley') continue;
        g.strokeRect(X(x1), Z(z1), (x2 - x1) * 13, (z2 - z1) * 10.5);
        g.fillText({ locker: 'STAFF', van: 'VAN', corridor: 'CORRIDOR', security: 'SEC', liftlobby: 'LIFT', dock: 'DOCK', hall: 'HALL' }[name], X((x1 + x2) / 2), Z(z1) + 12);
      }
      if (ready(D, 1)) {
        const gx = guardX(now), dark = c.dark > now;
        g.fillStyle = dark ? 'rgba(90,90,90,.35)' : 'rgba(255,196,0,.55)'; g.fillRect(X(gx - 1.6), Z(3), 3.2 * 13, 6 * 10.5);
        g.fillStyle = '#27324a'; g.beginPath(); g.arc(X(gx), Z(3.8), 5, 0, 7); g.fill();
      }
      const tiger = c.role === 'magpie' ? api.peers().find((p) => p.name === run.names?.[c.tiger]) || api.peers()[0] : api.atMe();
      if (tiger) { g.font = '16px system-ui'; g.fillText('🐯', X(tiger.x), Z(tiger.z) + 5); }
    });
  }
  // What the hanging tiger sees of the beams around: here and the four cells next to it, each a column of heights.
  function gauge(r) {
    const cv = canvas(300, 170, 300), g = cv.getContext('2d');
    return live(cv, () => {
      const c = api.run()?.clue || r.clue, w = c.w;
      g.fillStyle = '#141a2e'; g.fillRect(0, 0, 300, 170);
      if (!w) return;
      const cols = [['⬅', -1, 0], ['⬆', 0, -1], ['🐯', 0, 0], ['⬇', 0, 1], ['➡', 1, 0]];
      g.textAlign = 'center'; g.textBaseline = 'middle';
      cols.forEach(([icon, dx, dz], i) => {
        const x = 30 + i * 60, cx = w.x + dx, cz = w.z + dz, out = cx < 0 || cx >= GRID || cz < 0 || cz >= GRID;
        g.font = '18px system-ui'; g.fillStyle = '#fff'; g.fillText(icon, x, 16);
        for (let h = TOP; h >= 0; h--) {
          const y = 34 + (TOP - h) * 26;
          g.fillStyle = out ? '#2a2f45' : '#26305a'; g.fillRect(x - 22, y, 44, 22);
          if (!out && crossed(c.beams || [], cx, cz, h)) { g.fillStyle = '#ff3b3b'; g.fillRect(x - 22, y + 8, 44, 6); }
          if (!dx && !dz && h === w.h) { g.strokeStyle = '#ffe27a'; g.lineWidth = 3; g.strokeRect(x - 21, y + 1, 42, 20); }
        }
      });
    });
  }
  // The scope: the sensor's wave (grey), mine against it (green), and what is left of the two (flat = calm).
  function scope(r) {
    const cv = canvas(300, 150, 300), g = cv.getContext('2d');
    const mine = [...(r.clue.wave?.set || [0, 0])].map((x) => x || 1);
    const node = el('div');
    const dial = (i, label) => {
      const val = card(String(mine[i]), label);
      const step = (d) => async () => { mine[i] = Math.max(1, Math.min(5, mine[i] + d)); val.firstChild.textContent = String(mine[i]); game.sfx?.tock?.(); await api.act('wave', { a: mine[0], b: mine[1] }); };
      return row(button('jw-card', '−', step(-1)), val, button('jw-card', '+', step(1)));
    };
    live(cv, () => {
      const run = api.run(), wv = run?.clue?.wave;
      g.fillStyle = '#0f2a1a'; g.fillRect(0, 0, 300, 150);
      if (!wv) return;
      const [a, b] = waveNow({ wave: wv.list }, { t7: wv.t7 }, api.now()), tt = performance.now() / 300;
      const left = WAVE_MS - ((api.now() - wv.t7) % WAVE_MS);
      const f = (amp, fr, x) => amp * 9 * Math.sin((x / 300) * fr * Math.PI * 2 + tt);
      const plot = (color, fn, wd) => { g.strokeStyle = color; g.lineWidth = wd; g.beginPath(); for (let x = 0; x <= 300; x += 3) { const y = 75 - fn(x); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
      plot('#6f8f7c', (x) => f(a, b, x), 2);
      plot('#ffe27a', (x) => f(a, b, x) - f(mine[0], mine[1], x), 4);
      g.fillStyle = '#b6ffcf'; g.font = '700 12px ui-monospace, monospace'; g.fillText(`next wave ${Math.ceil(left / 1000)}s`, 8, 16);
    });
    node.append(cv, dial(0, '↕'), dial(1, '↔'));
    return node;
  }
  const lamp = (get) => { const i = el('span', 'jw-lamp'); return live(i, () => i.classList.toggle('on', !!get(api.run()?.clue || {}))); };

  // The code book's page for what the team is on now.
  function bookPages(r) {
    const c = r.clue, D = r.done, out = [];
    if (c.book) {
      const tab = el('div', 'jw-tab');
      c.book.forEach((s, i) => { const d = el('div'); d.append(glyph(i, 30), document.createTextNode('→ ' + SHAPE[s])); tab.append(d); });
      out.push(story('ui.book0'), tab, sigPad('shapes'));
    }
    if (c.wires) {
      const wr = row(c.wires.map((w, i) => { const d = card(String(i + 1)); d.style.background = WIRE_COLOR[WIRES[w]]; d.style.color = WIRES[w] === 'white' || WIRES[w] === 'yellow' ? '#1c2540' : '#fff'; return d; }));
      out.push(story('ui.book2'), wr, el('div', 'esc-read', c.masked), hint(T('ui.masked')), sigPad('wires'));
    }
    if (c.cat) {
      const tab = el('div', 'jw-tab');
      c.cat.forEach((wgt, i) => tab.append(el('div', null, `No.${i + 1} · ${wgt}`)));
      out.push(story('ui.book5'), tab, sigPad('digits'));
    }
    if (c.phone) out.push(story('ui.book9'), el('div', 'esc-read', '☎ ' + c.phone));
    if (c.gcode) { // (the shutter: each mark's digit; the four on the panel, in order, go after `shutter open`)
      const tab = el('div', 'jw-tab');
      c.gcode.forEach((dgt, i) => { const d = el('div'); d.append(glyph(i, 30), document.createTextNode('→ ' + dgt)); tab.append(d); });
      out.push(story(c.unlocked ? 'ui.book10done' : 'ui.book10'), tab, ...(c.unlocked ? [] : [el('div', 'esc-read', 'shutter open ＿＿＿＿'), sigPad()]));
    }
    if (!out.length && D != null) out.push(hint(T('ui.idle')));
    return out;
  }
  // The four camera screens: one of them is the hall (its number is what to hack).
  function camScreens(c) {
    return row([1, 2, 3, 4].map((i) => {
      const cv = canvas(120, 80, 120), g = cv.getContext('2d');
      g.fillStyle = '#16212b'; g.fillRect(0, 0, 120, 80);
      g.fillStyle = '#b6ffcf'; g.font = '700 11px ui-monospace, monospace'; g.fillText('CAM-' + i, 6, 14);
      g.strokeStyle = '#3a5568'; g.lineWidth = 2;
      if (i === c.cam) { g.strokeRect(20, 30, 80, 40); g.fillStyle = '#bfe9ff'; g.beginPath(); g.moveTo(60, 36); g.lineTo(68, 48); g.lineTo(60, 60); g.lineTo(52, 48); g.fill(); g.strokeRect(48, 32, 24, 32); }
      else { const k = (i + c.cam) % 3; if (k === 0) { g.strokeRect(10, 40, 100, 20); g.strokeRect(50, 26, 20, 34); } else if (k === 1) { for (let x = 16; x < 110; x += 24) g.strokeRect(x, 28, 14, 40); } else { g.strokeRect(14, 26, 40, 44); g.strokeRect(66, 44, 40, 26); } }
      return cv;
    }));
  }

  // --- Looking into a thing ----------------------------------------------------------
  function holds(id, r) {
    const c = r.clue, D = r.done, out = [];
    if (!c) return out;
    const on = (k) => ready(D, k), T_ = tig(c), M_ = mag(c);
    const need = (it) => (hand === it ? null : hint('✋ ' + T('ui.holdIt', { item: ITEM_ICON[it] + ' ' + T('item.' + it) })));
    // Wrong clothes for this: what is seen, and the change right here (Yozi 2026-12-12: "I can't tell when to change").
    const change = (text) => { const d = el('div'); d.append(hint(text), button('primary', '🧥 ' + (suit ? T('ui.toTights') : T('ui.putOn')), () => { setSuit(!suit); game.sfx?.pop?.(); api.redraw(); })); return d; };
    const actBtn = (label, what, arg, after) => button('primary', label, async () => { const d = await api.act(what, typeof arg === 'function' ? arg() : arg); after?.(d); api.redraw(); });
    switch (id) {
      // the van
      case 'mask':
        if (c.role === 'none') out.push(story(c.gone ? 'ui.maskGone' : 'ui.maskFree'), actBtn('🐯 ' + T('ui.maskTake'), 'role', {}, (d) => { if (!d.error) { game.sfx?.reveal?.(); api.toast('🐯 ' + T('ui.youTiger')); api.close(); } }));
        else out.push(hint(c.role === 'both' ? T('ui.alone') : c.role === 'tiger' ? '🐯 ' + T('ui.youTiger') : '🐦 ' + T('ui.youMagpie', { name: r.names?.[c.tiger] || '🐯' })));
        break;
      case 'terminal': out.push(M_ ? terminal(r) : hint(T('ui.notYours'))); break;
      case 'book': out.push(...(M_ ? bookPages(r) : [hint(T('ui.notYours'))])); break;
      case 'monitors':
        if (!M_) { out.push(hint(T('ui.notYours'))); break; }
        if (c.cam) out.push(story('ui.cams'), camScreens(c));
        else if (c.lured != null) out.push(row(lamp((x) => x.lured), el('b', null, ' ' + T('ui.guardLamp'))), story('ui.lure'));
        else out.push(hint(T('ui.idle')));
        break;
      case 'plan':
        if (!M_) { out.push(hint(T('ui.notYours'))); break; }
        if (c.arrows) out.push(story('ui.plan4'), topView(r, { arrows: c.arrows }), sigPad('arrows'));
        else if (c.map && !has(D, 6)) out.push(story('ui.plan6'), topView(r, { lines: c.map, letters: true }), sigPad('letters'));
        else out.push(planView(r), ...(on(1) ? [story('ui.plan1'), sigPad('go')] : []));
        break;
      case 'winch':
        if (!M_) { out.push(hint(T('ui.notYours'))); break; }
        if (on(7) && c.w) out.push(story('ui.winch'), topView(r, { lines: (x) => x.map || [], rope: true }), winchPad(), sigPad());
        else out.push(hint(T('ui.idle')));
        break;
      case 'scope':
        if (!M_) { out.push(hint(T('ui.notYours'))); break; }
        if (c.wave && r.n > 1) out.push(story('ui.scope'), row(lamp((x) => x.calm), el('b', null, ' ' + T('ui.caseLamp'))), scope(r));
        else out.push(hint(T('ui.idle')));
        break;
      // the tiger's side
      case 'roster': if (T_ && c.roster) out.push(row(c.roster.map((g) => card(glyph(g, 44)))), story('ui.roster'), sigPad('glyphs')); break;
      case 'locker':
        if (T_ && on(0)) out.push(story('ui.locker'), ...api.lock({ k: 0, min: 4, max: 4, keys: SHAPE.map((s, i) => [String(i), s]) }));
        else if (has(D, 0)) out.push(hint('💳 ' + T('ui.lockerOpen')));
        break;
      case 'cart': if (T_ && has(D, 0) && !c.items.includes('spray')) out.push(actBtn('🧴 ' + T('ui.take'), 'find', { what: 'spray' }, (d) => { if (d.found) api.toast('🧴 ' + T('item.spray') + ' · ' + api.t('escape.checkBag')); })); break;
      case 'closet': if (T_ && has(D, 3) && !c.items.includes('rope')) out.push(actBtn('🪢 ' + T('ui.take'), 'find', { what: 'rope' }, (d) => { if (d.found) api.toast('🪢 ' + T('item.rope') + ' · ' + api.t('escape.checkBag')); })); break;
      case 'rack': if (T_ && c.sticker) out.push(row(c.sticker.map((d) => card(String(d)))), story('ui.sticker'), sigPad('digits')); break;
      case 'wirebox':
        if (T_ && on(2) && !c.wired) {
          const slots = row([0, 1, 2].map((i) => { const d = card(picks.wires[i] != null ? '' : String(i + 1)); if (picks.wires[i] != null) d.style.background = WIRE_COLOR[WIRES[picks.wires[i]]]; return d; }));
          const wr = row(WIRES.map((w, i) => { const b = button('jw-card', '', () => { if (picks.wires.includes(i) || picks.wires.length >= 3) return; picks.wires.push(i); game.sfx?.tock?.(); api.redraw(); }); b.style.background = WIRE_COLOR[w]; b.disabled = picks.wires.includes(i); b.dataset.wire = i; return b; }));
          const btns = el('div', 'esc-btns');
          btns.append(button(null, '⌫', () => { picks.wires.pop(); api.redraw(); }), button('primary', '🔌 ' + T('ui.plug'), async () => {
            if (picks.wires.length < 3) return;
            const d = await api.act('wire', { order: picks.wires });
            picks.wires = [];
            if (d.right) { game.sfx?.reveal?.(); api.toast('🔌 ' + T('ui.wired')); } else if (!d.error) { game.sfx?.bump?.(); api.toast(T('ui.wrong')); }
            api.redraw();
          }));
          out.push(story('ui.wirebox'), slots, wr, btns);
        } else if (c.wired && !has(D, 2)) out.push(hint('🔌 ' + T('ui.wired')));
        break;
      case 'lift': case 'lift2':
        if (T_ && on(3)) {
          out.push(row(el('span', 'jw-lamp' + (c.lift === 1 ? ' on' : '')), el('b', null, ' ' + T(c.lift === 1 ? 'ui.liftHere' : 'ui.liftAway'))));
          if (c.board) out.push(hint('💳 ' + T('ui.boarded')));
          else out.push(need('card') || (!suit && change('🥷 ' + T('ui.plainSeen'))) || actBtn('💳 ' + T('ui.tapCard'), 'card', {}, (d) => { if (d.right) game.sfx?.pop?.(); else if (d.why === 'red') { game.sfx?.bump?.(); api.toast(T('ui.padRed')); } }));
        }
        break;
      case 'rail':
        if (!T_) break;
        if (c.cells) out.push(story('ui.rail4'), topView(r, { cells: c.cells }), sigPad('cells'));
        else if (has(D, 4) && !has(D, 7)) {
          if (!c.smoke) out.push(story('ui.railDark'), need('spray') || actBtn('🧴 ' + T('ui.spray'), 'smoke', {}, (d) => { if (d.right) { game.sfx?.reveal?.(); api.toast(T('ui.smoked')); } }));
          else if (!has(D, 6)) out.push(story('ui.rail6'), topView(r, { lines: (c.beams || []).filter((b) => b.h === TOP) }), sigPad('lines'));
        }
        break;
      case 'breakers':
        if (T_ && on(6)) {
          const sw = row([0, 1, 2, 3, 4, 5].map((i) => { const b = button('jw-card' + (picks.sw.includes(i) ? ' on' : ''), LETTER[i], () => { picks.sw = picks.sw.includes(i) ? picks.sw.filter((x) => x !== i) : [...picks.sw, i]; game.sfx?.tock?.(); api.redraw(); }); b.dataset.sw = i; b.append(el('small', null, picks.sw.includes(i) ? 'OFF' : 'ON')); return b; }));
          out.push(story(c.smoke ? 'ui.breakers' : 'ui.breakersBlind'), sw);
          if (c.smoke) out.push(actBtn('⚡ ' + T('ui.throw'), 'laser', () => ({ set: picks.sw }), (d) => { if (d.right) game.sfx?.reveal?.(); else if (!d.error) { game.sfx?.bump?.(); api.toast('🚨 ' + T('ui.alarm')); picks.sw = []; } }));
        }
        break;
      case 'hook':
        if (T_ && on(7) && !c.w) out.push(story('ui.hook'), need('rope') || (suit && change('🧥 ' + T('ui.tooBulky'))) || actBtn('🪢 ' + T('ui.hookOn'), 'hook', {}, (d) => { if (d.right) { game.sfx?.pop?.(); api.close(); } }));
        break;
      case 'curdoor': if (T_ && on(4)) out.push(story('ui.curdoor'), ...api.lock({ k: 4, min: 4, max: 4, keys: DIRS.map((d) => [d, ARROW[d]]) })); break;
      case 'poster': if (T_ && c.no) out.push(el('div', 'esc-read', 'No. ' + c.no), story('ui.poster'), sigPad('digits')); break;
      case 'scale':
        if (T_ && on(5)) {
          const sum = picks.weights.reduce((a, b) => a + b, 0);
          const ws = row(WEIGHTS.map((w) => { const b = button('jw-card' + (picks.weights.includes(w) ? ' on' : ''), String(w), () => { picks.weights = picks.weights.includes(w) ? picks.weights.filter((x) => x !== w) : [...picks.weights, w]; game.sfx?.tock?.(); api.redraw(); }); b.dataset.w = w; return b; }));
          out.push(story('ui.scale'), ws, el('div', 'esc-read', '⚖️ ' + sum), actBtn('👝 ' + T('ui.tie'), 'weigh', () => ({ set: picks.weights }), (d) => { if (d.right) { game.sfx?.reveal?.(); api.toast('👝 ' + T('item.pouch') + ' · ' + api.t('escape.checkBag')); } else if (!d.error) { game.sfx?.bump?.(); api.toast(T('ui.wrong')); } }));
        }
        break;
      case 'shutter':
        if (T_ && on(10) && !c.unlocked && c.marks) {
          turns = 0; latch = false;
          out.push(row(c.marks.map((g) => card(glyph(g, 44)))), story('ui.shutter'), sigPad('glyphs'));
          if (c.role === 'both') { // (alone, the van's terminal is a long way off: the same command, typed here)
            const inp = el('input'); inp.inputMode = 'numeric'; inp.maxLength = 4; inp.dataset.shut = '1'; inp.setAttribute('aria-label', 'shutter open');
            out.push(inp, actBtn('⌨️ shutter open', 'term', () => ({ cmd: 'shutter open ' + inp.value.trim() }), (d) => { if (d.out === 'shutter') { game.sfx?.reveal?.(); api.redraw(); } else if (!d.error) { game.sfx?.bump?.(); api.toast(T('ui.wrong')); } }));
          }
        }
        else if (T_ && on(10) && c.unlocked) out.push(story('ui.crankHow'), crank());
        break;
      // on the rope
      case 'hang':
        if (c.w) out.push(gauge(r), story('ui.gauge'),
          actBtn('🔦 ' + T('ui.shine'), 'shine', {}, (d) => { if (d.right) { game.sfx?.reveal?.(); api.toast('🔦 ' + T('ui.shone')); } }),
          sigPad('hang'), ...(c.role === 'both' ? [winchPad()] : []));
        break;
      case 'case':
        if (!T_) break;
        if (on(8)) out.push(row(lamp((x) => x.calm), el('b', null, ' ' + T('ui.caseLamp'))), story('ui.cut'), cutter());
        else if (on(9)) out.push(row(lamp((x) => x.lured), el('b', null, ' ' + T('ui.guardLamp'))), ...swap(c));
        break;
      default:
    }
    return out.filter(Boolean);
  }
  // The winch's stick: one cell a press (the rail north-south and east-west, the rope down and up).
  function winchPad() {
    const pad = el('div', 'jw-pad');
    const go = (d) => async () => {
      const r = await api.act('winch', { d });
      if (r.why === 'beam') { game.sfx?.bump?.(); api.toast('🚨 ' + T('ui.beamHit')); } else if (r.why === 'edge') game.sfx?.bump?.(); else if (r.right) game.sfx?.tock?.();
    };
    const b = (label, d, cls) => { const x = button(cls || null, label, go(d)); x.dataset.winch = d; return x; };
    pad.append(b('⤒', 'up', 'up'), b('⬆', 'u'), el('span'), b('⬅', 'l'), b('⤓', 'down', 'down'), b('➡', 'r'), el('span'), b('⬇', 'd'), el('span'));
    return pad;
  }
  // The glass: a circle drawn with a finger round the suction cup; how round it is, is the cut.
  function cutter() {
    const cv = canvas(240, 240, 240), g = cv.getContext('2d');
    let pts = [], down = false;
    const draw = () => {
      g.fillStyle = '#cfe6ee'; g.fillRect(0, 0, 240, 240);
      g.fillStyle = '#bfe9ff'; g.beginPath(); g.moveTo(120, 96); g.lineTo(136, 120); g.lineTo(120, 148); g.lineTo(104, 120); g.fill();
      g.strokeStyle = 'rgba(28,37,64,.25)'; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); g.arc(120, 120, 80, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#3a3d42'; g.beginPath(); g.arc(120, 120, 14, 0, 7); g.fill();
      if (pts.length > 1) { g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    };
    const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * 240 / b.width, (e.clientY - b.top) * 240 / b.height]; };
    cv.onpointerdown = (e) => { e.preventDefault(); down = true; pts = [at(e)]; cv.setPointerCapture?.(e.pointerId); draw(); };
    cv.onpointermove = (e) => { if (down) { pts.push(at(e)); draw(); } };
    cv.onpointerup = async () => {
      if (!down) return;
      down = false;
      const score = roundness(pts);
      const d = await api.act('cut', { score });
      if (d.right) game.sfx?.reveal?.();
      else if (d.why === 'shake') { game.sfx?.bump?.(); api.toast('🚨 ' + T('ui.shake')); }
      else if (d.why === 'rough') { game.sfx?.bump?.(); api.toast(T('ui.rough')); }
      pts = []; draw();
    };
    cv.dataset.cut = '1';
    draw();
    return cv;
  }
  // The shutter's crank: wound by hand, a turn a press, the bar filling; the last turn tells the server.
  let turns = 0, lastTurn = 0, latch = false; // (latch: a lift is wound to its end and waits for the latch)
  let sealed = false, sealedSeen = false;
  function crank() {
    // (Yozi 2026-12-13: "too fast", "in a few stages": three lifts of CRANKS turns; the shutter is heavy and slips back a turn
    //  whenever the arm rests, down to the last latch; a full lift must be latched before the next)
    const box = el('div'), bar = el('div', 'jw-bar'), fill = el('i'), left = el('div', 'jw-left');
    bar.append(fill);
    const total = CRANKS * CRANK_STAGES, floor = () => Math.floor((turns - (latch ? 1 : 0)) / CRANKS) * CRANKS;
    const b = button('primary', '', async () => {
      if (turns >= total && !latch) return;
      lastTurn = Date.now();
      if (latch) {
        latch = false;
        game.sfx?.reveal?.();
        api.built()?.set({ crank: turns / total });
        if (turns >= total) { draw(); const d = await api.act('crank', {}); if (!d.right) { turns = 0; api.built()?.set({ crank: 0 }); draw(); } else api.close(); return; }
      } else {
        turns += 1;
        game.sfx?.tock?.(1, 300 + (turns % CRANKS) * 60);
        if (turns % CRANKS === 0) latch = true;
      }
      draw();
    });
    const draw = () => {
      fill.style.width = (turns / total) * 100 + '%';
      left.textContent = `⚙️ ${Math.min(CRANK_STAGES, Math.floor(turns / CRANKS) + (latch ? 0 : 1))} / ${CRANK_STAGES} · ${latch ? CRANKS : turns % CRANKS} / ${CRANKS}`;
      b.textContent = latch ? '🔩 ' + T('ui.latch') : '⚙️ ' + T('ui.crank');
      b.dataset.crank = latch ? 'latch' : 'turn';
    };
    draw();
    const slip = setInterval(() => {
      if (!box.isConnected) { clearInterval(slip); return; }
      if (turns >= total && !latch) return;
      if (Date.now() - lastTurn > 900 && turns > floor()) { turns -= 1; latch = false; game.sfx?.bump?.(); draw(); }
    }, 450);
    box.append(left, bar, b);
    return box;
  }
  // The swap: lift the stone, and the pouch must be on the stand before the bar runs out; then the scroll.
  function swap(c) {
    // (the scroll is hung here, on my screen; the way back up tells the server, and that is where it goes wrong)
    if (c.swapped && hung) return [story('ui.reelHow'), button('primary', '⬆ ' + T('ui.reelUp'), async () => { const d = await api.act('scroll', {}); if (d.right) api.close(); })];
    if (c.swapped) return [story('ui.scrollHow'), hand === 'scroll' ? button('primary', '📜 ' + T('ui.hang'), () => { hung = true; game.sfx?.reveal?.(); api.built()?.set({ scroll: true }); api.redraw(); }) : hint('✋ ' + T('ui.holdIt', { item: '📜 ' + T('item.scroll') }))];
    if (Date.now() < grabUntil) {
      const bar = el('div', 'jw-bar'), fill = el('i');
      bar.append(fill);
      const left = el('div', 'jw-left');
      live(bar, () => { const ms = Math.max(0, grabUntil - Date.now()); fill.style.width = (ms / SWAP_MS) * 100 + '%'; left.textContent = '⏱ ' + (ms / 1000).toFixed(1); });
      return [left, bar, button('primary', '👝 ' + T('ui.putPouch'), async () => {
        grabUntil = 0;
        const d = await api.act('pouch', {});
        if (d.right) { game.sfx?.reveal?.(); api.toast('💎 ' + T('ui.gotGem')); } else if (!d.error) { game.sfx?.bump?.(); api.toast('🚨 ' + T(d.why === 'late' ? 'ui.late' : 'ui.seen')); }
        api.redraw();
      })];
    }
    // (Yozi 2026-12-13: "not possible at all before the guard is called away": the button is dead while the lamp is red)
    const grab = button('primary', '💎 ' + T('ui.grab'), async () => {
      if (!api.run()?.clue?.lured) return;
      const d = await api.act('grab', {});
      if (d.right) { grabUntil = Date.now() + SWAP_MS - 300; game.sfx?.pop?.(); setTimeout(() => { if (grabUntil && Date.now() >= grabUntil) api.redraw(); }, SWAP_MS); }
      api.redraw();
    });
    grab.dataset.grab = '1';
    live(grab, () => { const off = !api.run()?.clue?.lured; grab.disabled = off; grab.style.opacity = off ? 0.4 : 1; });
    return [story('ui.swap'), grab];
  }

  const setSuit = (v) => { suit = !!v; try { if (suit) sessionStorage.setItem('mk.jw.suit', String(lastRun)); else sessionStorage.removeItem('mk.jw.suit'); } catch { /* storage blocked */ } };
  // --- The bag: what the tiger carries, and holds in the hand -----------------------------
  function bag(r, item) {
    const c = r.clue;
    if (!c) return false;
    const list = tig(c) ? [...c.items, ...(has(r.done, 9) ? [] : ['scroll'])] : [];
    for (const it of list) item(ITEM_ICON[it], it, button(hand === it ? 'chip' : 'primary', hand === it ? '✋ ' + T('ui.inHand') : T('ui.hold'), () => { hand = hand === it ? null : it; game.sfx?.pop?.(); api.redraw(); }));
    // The locker's uniform: over the tights to pass as staff, off again before the rope.
    if (tig(c) && has(r.done, 0)) item('🧥', 'uniform', button('primary', suit ? T('ui.toTights') : T('ui.putOn'), () => { setSuit(!suit); game.sfx?.pop?.(); api.redraw(); }));
    if (c.role === 'both') item('📕', 'book', ...bookPages(r), ...(c.arrows ? [topView(r, { arrows: c.arrows })] : []), ...(c.map && !has(r.done, 6) ? [topView(r, { lines: c.map, letters: true })] : []), ...(c.cam ? [camScreens(c)] : []));
    return list.length > 0 || c.role === 'both' || (tig(c) && has(r.done, 0));
  }

  // --- Where I stand -------------------------------------------------------------------------
  const near = (p, q, d) => Math.hypot(p.x - q.x, p.z - q.z) < d;
  function ride(to) {
    level = to;
    const L = api.layout();
    game.sfx?.door?.();
    game.warp(L.lift[to - 1].x, L.lift[to - 1].z, to === 2 ? Math.PI : 0);
    api.built()?.set({ level });
    api.toast('🛗 ' + (to === 2 ? '2F' : '1F'));
  }
  // In a pillar's shadow: said on the screen (Yozi 2026-12-12: "is there nowhere to hide from this light?").
  let hideEl = null;
  function hiding(on) {
    if (!on) { if (hideEl) { hideEl.remove(); hideEl = null; } return; }
    if (!hideEl?.isConnected) { hideEl = el('div', 'jw-chips jw-hide'); hideEl.append(el('span', null, '🫥 ' + T('ui.hidden'))); document.body.append(hideEl); }
  }
  // Into the van parked in the alley (and back out): a dark second, then I am there.
  let riding = false;
  function rideVan(inside) {
    if (riding) return;
    riding = true;
    const L = api.layout(), at = inside ? L.vanIn : L.alleyAt;
    const veil = el('div', 'jw-ride', '🚐');
    document.body.append(veil);
    game.sfx?.door?.();
    setTimeout(() => { if (inside) boarded = true; game.warp(at.x, at.z, inside ? -Math.PI / 2 : Math.PI); if (inside) api.toast('🚐 ' + T('ui.vanIn')); veil.classList.add('out'); }, 700);
    setTimeout(() => { veil.remove(); riding = false; }, 1300);
  }
  // Out on the street (the frame's X.street): until I have been in the van once this game, the street
  // door just opens, and the van comes for me out there.
  let boarded = false, landing = null;
  let goEl = null;
  const street = createJewelStreet(game, T, (m) => api.toast(m), (lift) => { boarded = true; landing = lift; });
  const streetHooks = { out: (r) => !boarded && !!r?.clue && (r.clue.role === 'none' || r.clue.role === 'both') && !r.clue.gone, begin: street.begin, end: street.end, update: street.update, action: street.action };
  function action(p, r, L) {
    const c = r.clue;
    if (!c) return null;
    const D = r.done, T_ = tig(c), now = api.now();
    hiding(T_ && ready(D, 1) && level === 1 && p.z > 3.2 && p.z < 8.9 && inShade(p.x, p.z));
    // The torch in the corridor: caught after most of a second in its light.
    if (T_ && ready(D, 1) && level === 1 && p.z > 3.2 && p.z < 8.9 && !catching) {
      const lit = Math.abs(p.x - guardX(now)) < 1.6 && !inShade(p.x, p.z) && !(c.dark > now);
      if (!lit) litSince = 0;
      else if (!litSince) litSince = now;
      else if (now - litSince > 900) {
        catching = true; litSince = 0;
        game.sfx?.bump?.();
        api.toast('🔦 ' + T('ui.caught'));
        game.warp(L.start.x, L.start.z, Math.PI);
        api.act('caught', {}).finally(() => { catching = false; });
      }
    }
    if (c.w && T_) { // on the rope: only the gauge, and the case once over it
      const over = has(D, 7);
      return over ? { key: 'jw-case', label: (ready(D, 8) ? '🔪 ' : '💎 ') + T('ui.caseDo'), run: () => api.show({ id: 'case', x: p.x, z: p.z }) }
        : { key: 'jw-hang', label: '📡 ' + T('ui.gaugeOpen'), run: () => api.show({ id: 'hang', x: p.x, z: p.z }) };
    }
    if (level === 1) {
      if (T_ && ready(D, 11) && near(p, L.getaway, 1.15)) board(); // (the yellow mark in the back lane: the van takes me in)
      // The alley: once somebody wears the mask the van waits here, and takes in whoever is not in it.
      if (p.x < -10 && c.role !== 'none' && near(p, L.vanOut, 1.8)) return { key: 'jw-ride', label: '🚐 ' + T('ui.vanRide'), run: () => rideVan(true) };
      // From inside, the van's door: it lets the tiger off at the gallery; a magpie's seat is here.
      if (p.x > 3.5 && p.z > 9 && near(p, L.doors.van, 1.6)) return T_ ? { key: 'jw-off', label: '🐯 ' + T('ui.getOff'), run: () => rideVan(false) } : { key: 'jw-van', label: '🔒 ' + api.t('escape.locked'), run: () => api.toast(T(c.role === 'none' ? 'ui.needTiger' : 'ui.vanDoor')) };
      if (T_ && !has(D, 0) && p.z > 9 && near(p, L.doors.staff, 1.5)) return { key: 'jw-staff', label: '🔒 ' + api.t('escape.locked'), run: () => api.toast(T('ui.staffDoor')) };
      if (T_ && ready(D, 1) && p.z > 3 && near(p, L.doors.security, 1.7)) return { key: 'jw-sneak', label: '🚪 ' + T('ui.slipIn'), run: async () => { const d = await api.act('sneak', {}); if (d.right) game.sfx?.door?.(); } };
      if (T_ && !has(D, 1) && p.z > 3 && (near(p, L.doors.lobby, 1.5) || near(p, L.doors.dock, 1.5))) return { key: 'jw-shut', label: '🔒 ' + api.t('escape.locked'), run: () => api.toast(T('ui.shutDoor')) };
      if (T_ && has(D, 1) && !has(D, 9) && p.z > 3 && near(p, L.doors.dock, 1.5)) return { key: 'jw-dock', label: '🔒 ' + api.t('escape.locked'), run: () => api.toast(T('ui.dockDoor')) };
      if (T_ && has(D, 3) && near(p, L.lift[0], 1.5)) return { key: 'jw-up', label: '🛗 2F', run: () => ride(2) };
    } else {
      if (near(p, L.lift[1], 1.5)) return { key: 'jw-down', label: '🛗 1F', run: () => ride(1) };
      if (T_ && !has(D, 4) && near(p, L.doors.cur, 1.2)) return { key: 'jw-cur', label: '🔒 ' + api.t('escape.locked'), run: () => api.toast(T('ui.curLocked')) };
    }
    const zone = (q) => (level === 2) === !!q.up && (p.x > 3.5 && p.z > 9 && p.z < 15) === (q.x > 3.5 && q.z > 9 && q.z < 15);
    return api.inspect(p, zone);
  }

  const LOCK_MS = JEWEL.lockMs;
  // Every limit that is running, counted down on the screen (Yozi 2026-12-12:
  // a limit nobody shows is the worst kind): the dark corridor, the guard
  // away at the phone, the stone off its stand, the locked keyboard.
  // (The guard's return is counted from when his lamp went green here: the
  // server tells only away or not, so it starts a second short to be safe.)
  function chips(c) {
    const now = c ? api.now() : 0, list = [];
    if (c) {
      if (c.lured && !wasLured) lureEnd = c.role === 'both' ? now + 10000 - (now % 10000) : now + LURE_MS - 1000;
      wasLured = !!c.lured;
      if (c.lure > now) lureEnd = c.lure; // (the magpies' console knows the very moment)
      if (c.dark > now) list.push(['🌑', c.dark - now]);
      if (c.lured && lureEnd > now) list.push(['📞', lureEnd - now]);
      if (grabUntil > Date.now()) list.push(['💎', grabUntil - Date.now()]);
      if (mag(c) && lockUntil > now) list.push(['⌨️🔒', lockUntil - now]);
      if (c.alarm && c.alarm + ALARM_MS > now) list.push(['🚨', c.alarm + ALARM_MS - now]); // (the police, as the clock says too)
    }
    if (!list.length) { chipsEl?.remove(); chipsEl = null; return; }
    if (!chipsEl?.isConnected) { chipsEl = el('div', 'jw-chips'); document.body.append(chipsEl); }
    clearTimeout(chipsT);
    chipsT = setTimeout(() => { chipsEl?.remove(); chipsEl = null; }, 1500); // (gone with the room, if nothing draws it again)
    chipsEl.replaceChildren(...list.map(([icon, ms]) => el('span', ms < 3000 ? 'low' : null, `${icon} ${Math.ceil(ms / 1000)}s`)));
  }
  // What the room shows.
  function dress(b, r, { playing, now }) {
    if (!b?.set) return;
    if (r?.id !== lastRun) { lastRun = r?.id; reset(); }
    const c = playing && r?.clue;
    chips(c || null);
    if (!c) { hiding(false); alarmFx(false); nearFx(false); }
    else {
      if (c.alarm && c.alarm !== lastAlarm) { lastAlarm = c.alarm; if (api.now() - c.alarm < 10000) { cutting = true; cuts += 1; playAlarmCut(T('ui.tripped'), () => { cutting = false; game.sfx?.bump?.(); api.toast('🚨 ' + T('ui.siren')); }); } }
      alarmFx(!!c.alarm && !cutting);
    }
    if (c && landing) { const lift = landing, L = api.layout(); landing = null; game.warp(L.vanIn.x, L.vanIn.z, -Math.PI / 2); api.toast('🚐 ' + T('ui.vanIn')); setTimeout(lift, 300); } // (in from the street's van)
    // (Yozi 2026-12-13: "say properly: go outside! Once the words pass, nobody knows": it stays up until I am in the van)
    if (playing && streetHooks.out(r) && !goEl?.isConnected) {
      goEl = el('div', 'jw-go', '🚪 ' + T('ui.goOut'));
      document.body.append(goEl);
      const mine = goEl, t = setInterval(() => { const q = api.run(); if (!mine.isConnected || q?.state !== 'playing' || !streetHooks.out(q)) { clearInterval(t); mine.remove(); } }, 500);
    }
    if (c && c.role !== lastRole) { if (c.role === 'none' && lastRole == null && !c.gone) setTimeout(() => api.toast('🚪 ' + T('ui.goOut')), 2600); lastRole = c.role; }
    if (!c) { level = 1; b.set({ open: r?.state === 'clear' ? { staff: true, security: true, lobby: true, hall: true, dock: true } : {}, tiger: false, level: 1, hang: null, rope: null, guard: null, beams: [], cells: null, smoke: false, lift: 0, cut: r?.state === 'clear', gem: r?.state !== 'clear', pouch: r?.state === 'clear', scroll: r?.state === 'clear', shutter: r?.state === 'clear', switches: [], calm: null, lured: null, masked: false }); return; }
    const D = r.done, T_ = tig(c), t = api.now();
    const hang = T_ && c.w ? c.w : null, key = hang ? `${hang.x},${hang.z},${hang.h}` : '';
    if (key !== lastW) {
      if (hang) { level = 2; const at = cellAt(hang.x, hang.z); b.set({ level: 2, hang }); game.warp(at.x, at.z, 0); }
      else if (lastW) { level = 2; b.set({ level: 2, hang: null }); game.warp(0, -3.4, 0); } // (reeled back up to the balcony)
      lastW = key;
    }
    nearFx(!!hang && !has(D, 7) && !!c.beams && [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1], [0, 0, 1]].some(([dx, dz, dh]) => crossed(c.beams.filter((x) => x.h !== TOP), hang.x + dx, hang.z + dz, hang.h + dh)));
    if (c.sig && c.sig.n !== lastSig) { const first = !lastSig && t - c.sig.at > 6000; lastSig = c.sig.n; if (c.sig.by !== r.me && !first) showSig(c.sig, r.names); }
    // (Yozi 2026-12-13: once the alarm is on, the building locks down: the staff door, the security room and the hall are shut,
    //  and the dock is the one way out. Not for someone who came back in at the front after a reload: they must still get through.)
    if (!c.alarm) sealed = false; else if (!sealed && !sealedSeen) { sealed = !(game.me?.root?.position.z > 9); }
    sealedSeen = !!c.alarm;
    b.set({
      crank: c.unlocked && !has(D, 10) ? (turns - (latch ? CRANKS : turns % CRANKS)) / (CRANKS * CRANK_STAGES) : 0, vanCome: c.role !== 'none', open: { entry: true, alley: true, staff: has(D, 0) && !sealed, security: has(D, 1) && !sealed, lobby: has(D, 1), hall: has(D, 1) && !sealed, dock: has(D, 9), cur: has(D, 4) },
      tiger: T_, level, hang, rope: c.w, guard: ready(D, 1) ? guardX(t) : null, dark: c.dark > t,
      beams: c.beams || [], cells: c.cells || null, smoke: c.smoke && !has(D, 7), lift: has(D, 3) ? level : c.lift,
      cut: has(D, 8), gem: !c.swapped, pouch: c.swapped, scroll: has(D, 9) || hung, shutter: has(D, 10),
      switches: [0, 1, 2, 3, 4, 5].map((i) => (has(D, 6) ? (c.beams || []).some((x) => x.sw === i) : !picks.sw.includes(i))),
      calm: c.calm, lured: c.lured, masked: c.tiger != null && !c.gone, vanGo: false,
    });
  }
  // A puzzle done: its own word, and what moves with it.
  function solved(k) {
    const r = api.run(), c = r?.clue;
    game.sfx?.[k === 1 || k === 4 ? 'door' : 'reveal']?.();
    api.toast('✓ ' + T('puz.' + k));
    if (k === 3 && c && tig(c) && level === 1) setTimeout(() => ride(2), 600); // (the lift goes up with whoever stands in it)
    if (k === 10) { game.sfx?.door?.(); setTimeout(() => api.toast(c && tig(c) ? '🏃 ' + T('ui.runOut') : '🚐 ' + T('ui.runMag')), 1200); }
    if (k === 0) { hand = null; if (c && tig(c)) setTimeout(() => api.toast('🧥 ' + T('item.uniform') + ' · ' + api.t('escape.checkBag')), 1600); }
    return true;
  }
  // The end: the shutter goes up, the van pulls away, and the late news comes on.
  // (Yozi 2026-12-13: taking the stone is not the end, getting out with it is. Hanging the scroll
  // sets the alarm off: red light, a siren, five minutes on the clock. The shutter's code lifts the
  // lockdown, the tiger runs out to the yellow mark in the back lane, and the van takes it in: that
  // (the server's 'board') is the clear. Out of time before that: the police.)
  let hung = false, boarding = false, inVan = false, lastAlarm = 0, cutting = false, cuts = 0, alarmEl = null, alarmT = 0;
  function wail() {
    const ctx = game.sfx?.on === false ? null : game.sfx?._ctx?.();
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t0 = ctx.currentTime;
    o.type = 'square';
    o.frequency.setValueAtTime(520, t0); o.frequency.linearRampToValueAtTime(900, t0 + 0.45); o.frequency.linearRampToValueAtTime(520, t0 + 0.9);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.028, t0 + 0.08); g.gain.linearRampToValueAtTime(0, t0 + 0.9);
    o.connect(g).connect(ctx.destination);
    o.start(t0); o.stop(t0 + 0.95);
  }
  // On the rope with a beam one step away (Yozi 2026-12-13: "the lasers should be more of a thrill"):
  // a red edge and a heartbeat, faster than the alarm's, for the tiger only.
  let nearEl = null, nearT = 0;
  function nearFx(on) {
    if (!on) { if (nearEl) { nearEl.remove(); nearEl = null; clearInterval(nearT); } return; }
    if (nearEl?.isConnected) return;
    nearEl = el('div', 'jw-near');
    document.body.append(nearEl);
    const beat = () => { game.sfx?.tock?.(1, 90); setTimeout(() => game.sfx?.tock?.(1, 70), 170); };
    clearInterval(nearT);
    beat();
    nearT = setInterval(() => { if (!nearEl?.isConnected || !api.built()) nearFx(false); else beat(); }, 800);
  }
  function alarmFx(on) {
    if (!on) { if (alarmEl) { alarmEl.remove(); alarmEl = null; clearInterval(alarmT); } return; }
    if (alarmEl?.isConnected) return;
    alarmEl = el('div', 'jw-alarm');
    document.body.append(alarmEl);
    clearInterval(alarmT);
    wail();
    alarmT = setInterval(() => { if (!alarmEl?.isConnected || !api.built()) alarmFx(false); else wail(); }, 2400);
  }
  function board() {
    if (boarding) return;
    boarding = true;
    const veil = el('div', 'jw-ride', '🚐');
    document.body.append(veil);
    game.sfx?.door?.();
    setTimeout(() => { veil.classList.add('out'); setTimeout(() => veil.remove(), 600); }, 900);
    api.act('board', {}).then((d) => { if (has(d?.done || 0, 11)) inVan = true; else boarding = false; }, () => { boarding = false; });
  }
  function finale(done) {
    const b = api.built(), me = game.me;
    alarmFx(false);
    b?.set({ shutter: true, open: { staff: true, security: true, lobby: true, hall: true, dock: true } });
    api.toast('🚐 ' + T('ui.away'));
    if (inVan && b && me?.root) { // (I am in it: the van leaves with me)
      me.root.visible = false;
      b.set({ vanGo: true });
      setTimeout(() => { me.root.visible = true; news(done); }, 2400);
    } else { b?.set({ vanGo: true }); setTimeout(() => news(done), 2600); }
  }
  function news(done) {
    const r = api.run(), res = r?.result || {};
    {
      const box = el('div', 'jw-news'), head = el('header'), main = el('main'), wrap = el('div'), text = el('div'), foot = el('footer');
      head.append(el('b', null, T('news.flash')), el('span', null, 'MODU NEWS'));
      const cv = el('canvas');
      cv.width = 300; cv.height = 360;
      const g = cv.getContext('2d');
      g.fillStyle = '#1c2540'; g.fillRect(0, 0, 300, 360);
      g.fillStyle = '#141a2e'; g.fillRect(60, 250, 180, 110); g.fillStyle = '#d8b25a'; g.fillRect(52, 240, 196, 12);
      g.strokeStyle = 'rgba(207,230,238,.8)'; g.lineWidth = 3; g.strokeRect(70, 40, 160, 200);
      g.save(); g.translate(96, 54); drawScroll(g, 108, 176); g.restore();
      text.append(el('h1', null, T('news.head')), el('p', null, T('news.line1')), el('p', null, T('news.line2')));
      wrap.append(cv, text);
      main.append(wrap);
      const mins = Math.floor((res.ms || 0) / 60000), secs = Math.floor(((res.ms || 0) % 60000) / 1000);
      const tick = el('span', null, `${T('news.tick', { names: (r?.names || []).filter(Boolean).join(' · ') || '🐯🐦', time: `${mins}:${String(secs).padStart(2, '0')}` })}   ●   ${T('news.head')}   ●   `);
      foot.append(tick);
      box.append(head, main, foot);
      document.body.append(box);
      game.sfx?.reveal?.(true);
      let over = false;
      const end = () => { if (over) return; over = true; box.remove(); done(); };
      box.onclick = end;
      setTimeout(end, 9000);
    }
  }
  // Time over: the police (game/escape-jewel-busted.js). Who I was is what dress() last saw.
  let bustedShow = null;
  function busted(done) {
    const r = api.run();
    bustedShow = playBusted(game, T, (m) => api.toast(m), { who: (lastRole === 'tiger' || lastRole === 'both') && !lastW ? 'tiger' : 'magpie', names: r?.names }, done);
  }
  // A hint's last step, drawn the way the thing itself shows it.
  function reveal(k, a) {
    const s = String(a ?? '');
    if (k === 0) return el('div', 'esc-read', [...s].map((x) => SHAPE[+x]).join(' '));
    if (k === 4) return el('div', 'esc-read', [...s].map((x) => ARROW[x]).join(' '));
    if (k === 2) return row(s.split(' ').map((w) => { const d = card(''); d.style.background = WIRE_COLOR[WIRES[+w]]; return d; }));
    if (k === 6) return el('div', 'esc-read', s.split(' ').map((x) => LETTER[+x]).join(' '));
    if (k === 10) return el('div', 'esc-read', s);
    if (k === 5) return el('div', 'esc-read', '⚖️ ' + s);
    const c = api.run()?.clue || {};
    if (k === 1) return el('div', 'esc-read', '⌨️ light off → 🐯 ➡ 🚪');
    if (k === 3) return el('div', 'esc-read', '🐯 👔 · ⌨️ lift call 1 → 🐯 💳 → ⌨️ lift go 2');
    if (k === 7) {
      const way = winchWay(c);
      return way ? el('div', 'esc-read', '🪝 ' + way) : el('p', 'esc-story', '🔦 ' + T('ui.winch'));
    }
    if (k === 8 && c.wave) { // (the dials for this wave and the next)
      const at = (ms) => waveNow({ wave: c.wave.list }, { t7: c.wave.t7 }, api.now() + ms);
      const show = ([x, y]) => `↕ ${x} · ↔ ${y}`;
      return el('div', 'esc-read', `${show(at(0))} → ${show(at(WAVE_MS))}`);
    }
    if (k === 9) return el('div', 'esc-read', `⌨️ call ${c.phone || '☎️'} → 🟢 → 💎 ${T('ui.grab')} → 👝 → 📜 ${T('ui.hang')}`);
    if (k === 11) return el('p', 'esc-story', '🟡 ' + T('ui.runOut'));
    return el('p', 'esc-story', T('hint.how.' + k));
  }
  // The shortest way for the rope from where it hangs to the case, past the low beams; null while a beam's height is not known to this side.
  function winchWay(c) {
    const beams = c.beams || c.map;
    if (!beams || beams.some((b) => b.h == null)) return null;
    const STEPS = [['⬅', -1, 0, 0], ['➡', 1, 0, 0], ['⬆', 0, -1, 0], ['⬇', 0, 1, 0], ['⤓', 0, 0, -1], ['⤒', 0, 0, 1]];
    const from = c.w || START, seen = new Set([[from.x, from.z, from.h].join()]), todo = [{ ...from, way: [] }];
    for (const p of todo) {
      if (p.x === GOAL.x && p.z === GOAL.z && p.h === GOAL.h) return p.way.join(' ');
      for (const [icon, dx, dz, dh] of STEPS) {
        const x = p.x + dx, z = p.z + dz, h = p.h + dh, key = [x, z, h].join();
        if (x < 0 || x >= GRID || z < 0 || z >= GRID || h < 0 || h > TOP || seen.has(key) || crossed(beams, x, z, h)) continue;
        seen.add(key); todo.push({ x, z, h, way: [...p.way, icon] });
      }
    }
    return null;
  }
  const HINT_PROPS = [['roster', 'book', 'locker'], ['pillar', 'plan'], ['wirebox', 'rack', 'terminal'], ['lift', 'terminal'], ['rail', 'plan', 'curdoor'], ['poster', 'book', 'scale'], ['rail', 'plan', 'breakers'], ['hook', 'closet', 'winch'], ['scope', 'case'], ['monitors', 'terminal', 'case'], ['shutter', 'book'], ['shutter']];
  // The heist's own music (Yozi 2026-12-12: like a spy film): five beats in
  // a bar, long-long-short-short, a low bass riff with stabs on the one and
  // clicks on the short beats; our own notes. The last five minutes: the same, faster, with a snare.
  const tune = {
    id: 'escape-jewel', bpm: 108, swing: 1, barLen: 10, steps: 80,
    chords: [[52, 55, 59, 62], [48, 55, 60, 64], [45, 52, 57, 60], [47, 54, 57, 63]], pad: false, chordVol: 0.05,
    bass: [28, 24, 33, 35], bassHits: [[0, 0, 1.3], [3, 0, 1.3], [6, 7, 0.8], [8, 10, 0.8]],
    kick: [0, 3], snare: [], rim: [6, 8, 9], hat: 'all',
    scale: [64, 66, 67, 70, 71, 74, 76], melodyFrom: 20, melody: 0.28, lead: 'pluck',
  };
  const rush = { ...tune, id: 'escape-jewel-rush', bpm: 138, kick: [0, 3, 5], snare: [6, 8], rim: [9], melody: 0.4 };
  // Dressed for the job (Yozi 2026-12-12; the frame puts these on for the
  // game only): everyone in black tights with a moon on the chest, the tiger's face
  // on it (and on the headband) or the magpie.
  const TIGHTS = { model: 'tights-black', toy: null, pants: 'black', shoes: 'black', skirt: null, tee: null, neck: null, ear: null, face: null, back: null, hand: null, hatPatch: null };
  const TIGER = { ...TIGHTS, head: 'ears-tiger', tee: 'crew-tiger' };
  const STAFF = { ...TIGHTS, model: 'shirt-denim', pants: 'navy', shoes: 'white', head: 'cap-sky' }; // the locker's uniform, over the tights
  const MAGPIE = { ...TIGHTS, head: 'ears-magpie', tee: 'crew-magpie' };
  const wear = (r) => { const c = r?.clue?.role; return c === 'tiger' || c === 'both' ? (suit ? STAFF : TIGER) : c === 'magpie' ? MAGPIE : null; };
  return {
    street: streetHooks, ownInspect: true, holds, bag, action, dress, wear, solved, finale, busted, reveal, models: MODELS, tune, rush,
    closeup: (id, r, playing) => ({ open: !!(playing && r && ({ locker: has(r.done, 0), mask: r.clue?.tiger != null, wirebox: !!r.clue?.wired, scale: has(r.done, 5), case: has(r.done, 8), shutter: has(r.done, 10) })[id]) }),
    // (the lasers need the smoke first, and the can may still be in the cleaner's cart)
    hintProps: (k, level, r) => [...(HINT_PROPS[k] || []), ...(k === 6 && !r?.clue?.smoke && !(r?.clue?.items || []).includes('spray') ? ['cart'] : [])],
    pollMs: (r) => (r && (r.done & 0b1110000000) !== 0b1110000000 && (r.done & 0b1000000) ? 800 : 1300),
    // (tests) which floor I am on, what I hold
    get level() { return level; }, get hand() { return hand; }, setHand(it) { hand = it; }, get streetMark() { return street.mark; }, get bustedState() { return bustedShow && { officers: bustedShow.officers, cuffed: bustedShow.cuffed }; }, get boarded() { return boarded; }, get inVan() { return inVan; }, get alarm() { return !!alarmEl; }, get cuts() { return cuts; }, get nearBeam() { return !!nearEl; }, get suit() { return suit; }, setSuit, ride,
  };
}

// How round a drawn loop is, 0-100: it must go all the way round the middle, at an even distance.
export function roundness(pts) {
  if (pts.length < 12) return 0;
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  const rs = pts.map(([x, y]) => Math.hypot(x - cx, y - cy)), mean = rs.reduce((a, b) => a + b, 0) / rs.length;
  if (mean < 30) return 0;
  const dev = Math.sqrt(rs.reduce((a, r) => a + (r - mean) ** 2, 0) / rs.length) / mean;
  let turn = 0;
  for (let i = 1; i < pts.length; i++) {
    let d = Math.atan2(pts[i][1] - cy, pts[i][0] - cx) - Math.atan2(pts[i - 1][1] - cy, pts[i - 1][0] - cx);
    if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    turn += d;
  }
  const whole = Math.min(1, Math.abs(turn) / (Math.PI * 1.9));
  return Math.round(Math.max(0, 1 - dev * 3) * whole * 100);
}
