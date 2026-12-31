// Escape rooms (방탈출): the Euljiro basement, a closed print shop. Make a
// team at the front desk (one to four; friends walk in and join), go down
// and finish the shop's last order in 25 minutes: ten puzzles in three
// rooms (core/escape-rules.js lists them). Everything is done by looking
// into the things in the room ("조사하기"): a thing tells its line of the
// story, and may hold a clue, a lock or a step. A team's clues are dealt out
// between its members: each sees only their own pieces, so they tell each
// other in chat.
// Rules and where a game is kept: core/escape-rules.js (signed in, the
// server makes the answers and judges every try: supabase/116_escape.sql);
// the room: core/escape-press.js.
//
// Downloaded when you walk into the escape café.
import { Group, Mesh, MeshBasicMaterial, OctahedronGeometry } from 'three';
import { t, addStrings, getLanguage } from '../core/i18n.js';
import { won } from '../core/money.js';
import { newOpId } from '../core/wallet.js';
import { ESCAPE, ESCAPE_ROOMS, INKS, INK_COLOR, KEY_PROPS, PIECE_PROPS, PUZZLES, LocalEscape, LocalRoomEscape, SupabaseEscape, clockText, has, ready, readyIn } from '../core/escape-rules.js';

const POLL_MS = 2500;

const STYLE = `
.esc-splash { position: fixed; inset: 0; z-index: 4000; display: grid; place-items: center; overflow: hidden; background: #17140f; color: #fff; text-align: center; font-family: inherit; animation: esc-in .35s ease-out; }
.esc-splash::before { content: ''; position: absolute; left: 50%; top: 50%; width: 220vmax; height: 220vmax; margin: -110vmax 0 0 -110vmax; background: repeating-conic-gradient(#2b2418 0 10deg, #3a2f1a 10deg 20deg); animation: esc-spin 40s linear infinite; }
.esc-splash::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 50% 45%, transparent 0 30%, rgba(0, 0, 0, .78) 85%); }
.esc-splash > div { position: relative; z-index: 1; padding: 20px; max-width: 640px; }
.esc-splash .key { font-size: clamp(54px, 13vmin, 96px); display: block; animation: esc-bob 1.4s ease-in-out infinite; }
.esc-splash small { display: block; letter-spacing: .34em; font-weight: 800; color: #f5c518; font-size: clamp(12px, 2.6vmin, 18px); }
.esc-splash h1 { margin: 6px 0 2px; font-size: clamp(38px, 11vmin, 86px); line-height: 1.05; font-weight: 900; color: #f5c518; text-shadow: 0 4px 0 #8a5a00, 0 5px 0 #000, 3px 0 0 #000, -3px 0 0 #000, 0 -3px 0 #000, 0 10px 18px rgba(0, 0, 0, .6); animation: esc-pop .6s cubic-bezier(.2, 1.6, .4, 1) both; }
.esc-splash h2 { margin: 0 0 12px; font-size: clamp(20px, 5vmin, 36px); font-weight: 900; text-shadow: 0 3px 0 #000; }
.esc-splash p { margin: 0 auto 14px; max-width: 30em; font-size: clamp(14px, 2.8vmin, 18px); opacity: .92; }
.esc-splash .facts { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; margin-bottom: 20px; }
.esc-splash .facts span { background: rgba(0, 0, 0, .5); border: 2px solid #f5c518; border-radius: 999px; padding: 4px 12px; font-weight: 800; }
.esc-splash .bar { width: min(320px, 70vw); height: 18px; margin: 0 auto 8px; border: 3px solid #000; border-radius: 999px; background: #3a2f1a; overflow: hidden; box-shadow: 0 4px 0 #000; }
.esc-splash .bar i { display: block; height: 100%; width: 100%; background: repeating-linear-gradient(45deg, #ffe066 0 10px, #f5a623 10px 20px); transform-origin: left; animation: esc-load 2.4s ease-in-out both; }
.esc-splash.art::before, .esc-splash.art::after { display: none; }
.esc-splash > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.esc-splash.art { place-items: start center; }
.esc-splash.art > div { padding-top: 6vh; text-shadow: 0 2px 6px rgba(0, 0, 0, .75); }
.esc-splash.art .key { display: none; }
.esc-splash.art h2 { color: #ffe9b4; }
.esc-splash.art.end { place-items: stretch start; }
.esc-splash.art.end > img { object-position: 72% 50%; }
.esc-splash.art.end > div { width: min(50vw, 600px); box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 20px 7vw 20px 24px; background: linear-gradient(90deg, rgba(20, 10, 4, .9) 62%, transparent); }
.esc-splash.art.end h1 { font-size: clamp(30px, 5.4vw, 64px); }
.esc-splash.art.end .esc-stars { font-size: clamp(38px, 6vw, 68px); }
@media (max-aspect-ratio: 1/1) {
  .esc-splash.art > img { object-position: 12% 50%; }
  .esc-splash.art.end > img { object-position: 62% 50%; }
  .esc-splash.art, .esc-splash.art.end { place-items: end center; }
  .esc-splash.art > div, .esc-splash.art.end > div { width: 100%; box-sizing: border-box; padding: 70px 20px 34px; background: linear-gradient(transparent, rgba(20, 10, 4, .88) 34%); }
}
.esc-splash.go { background: transparent; pointer-events: none; animation: esc-go 1.7s ease-out forwards; }
.esc-splash.go::before { opacity: .55; }
.esc-splash.out { opacity: 0; transition: opacity .3s; }
.esc-dark { position: fixed; inset: 0; z-index: 3990; background: #000; animation: esc-in .4s ease-out; }
.esc-dark.out { opacity: 0; transition: opacity .45s; }
.esc-brief { position: absolute; left: 50%; top: max(118px, calc(env(safe-area-inset-top) + 112px)); transform: translateX(-50%); z-index: 7; width: min(92vw, 460px); padding: 12px 16px 10px; border-radius: 16px; border: 3px solid #000; background: #fbf6e6; color: #221a05; box-shadow: 0 6px 0 rgba(0, 0, 0, .35); cursor: pointer; animation: esc-pop .25s ease-out; }
.esc-brief b { display: block; font-size: 15px; margin-bottom: 4px; }
.esc-brief p { margin: 0; font-size: 15px; line-height: 1.5; }
.esc-brief small { position: absolute; right: 12px; top: 8px; font-weight: 900; opacity: .6; }
.esc-count { position: fixed; left: 50%; top: 22%; transform: translateX(-50%); z-index: 3000; padding: 6px 22px; border-radius: 999px; border: 3px solid #000; background: #f5c518; color: #221a05; font-weight: 900; font-size: clamp(28px, 8vmin, 54px); box-shadow: 0 5px 0 #000; pointer-events: none; }
.esc-splash.end .esc-stars { font-size: clamp(44px, 12vmin, 84px); letter-spacing: .12em; margin: 4px 0 12px; }
.esc-splash.end .esc-stars span { display: inline-block; color: #f5c518; text-shadow: 0 4px 0 #8a5a00, 0 5px 0 #000; animation: esc-pop .5s cubic-bezier(.2, 1.6, .4, 1) both; }
.esc-splash.end .esc-stars span.off { color: #5a5140; text-shadow: 0 4px 0 #000; }
.esc-splash.end button { font: inherit; font-size: clamp(16px, 3.4vmin, 22px); font-weight: 900; padding: 12px 26px; border: 3px solid #000; border-radius: 999px; background: #f5c518; color: #221a05; box-shadow: 0 5px 0 #000; cursor: pointer; }
.esc-splash.end .note { font-weight: 800; color: #ffe066; }
.esc-splash.fail::before { background: repeating-conic-gradient(#1c1f24 0 10deg, #262a31 10deg 20deg); }
.esc-splash.fail small, .esc-splash.fail h1 { color: #c9d1dc; }
.esc-splash.fail h1 { text-shadow: 0 4px 0 #3a4250, 0 5px 0 #000, 3px 0 0 #000, -3px 0 0 #000, 0 -3px 0 #000; }
.esc-splash.fail button { background: #c9d1dc; }
.esc-memo textarea { width: 100%; min-height: 170px; box-sizing: border-box; border: 2px solid #d8c9a8; border-radius: 12px; padding: 10px 12px; font: inherit; font-size: 16px; line-height: 1.5; background: repeating-linear-gradient(#fffdf4 0 23px, #e9e0c8 23px 24px); resize: vertical; }
@keyframes esc-in { from { opacity: 0; transform: scale(1.15); } }
@keyframes esc-spin { to { transform: rotate(360deg); } }
@keyframes esc-bob { 50% { transform: translateY(-10px) rotate(-8deg); } }
@keyframes esc-pop { from { transform: scale(.2) rotate(-8deg); opacity: 0; } }
@keyframes esc-load { from { transform: scaleX(0); } }
@keyframes esc-go { 0% { opacity: 0; transform: scale(.6); } 15% { opacity: 1; transform: scale(1.05); } 75% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(1.5); } }
@media (prefers-reduced-motion: reduce) { .esc-splash, .esc-splash * , .esc-splash::before { animation: none !important; } .esc-splash.go { animation: esc-go 1.7s linear forwards !important; } }
.esc-panel { z-index: 7; max-height: min(80vh, 660px); overflow-y: auto; overscroll-behavior: contain; }
.esc-panel h3 { margin: 0 80px 8px 0; }
.esc-memo-btn { position: absolute; top: 10px; right: 50px; width: 32px; height: 32px; border-radius: 50%; border: 0; background: #fff3c4; font-size: 16px; padding: 0; cursor: pointer; }
.esc-pad { position: fixed; z-index: 9; left: 50%; transform: translateX(-50%); top: max(108px, calc(env(safe-area-inset-top) + 100px)); width: min(92vw, 380px); box-sizing: border-box; padding: 12px 14px 14px; border-radius: 16px; background: #fffaf0; box-shadow: 0 8px 28px rgba(0, 0, 0, .35); }
.esc-pad.thin { background: rgba(255, 250, 240, .45); box-shadow: none; }
.esc-pad.thin textarea { background: rgba(255, 253, 244, .35); text-shadow: 0 0 3px #fff, 0 0 3px #fff; }
.esc-pad h3 { margin: 0 36px 8px 0; font-size: 15px; }
.esc-pad .esc-memo textarea { min-height: 96px; height: 96px; }
.esc-rank { margin: 8px 0; padding: 10px 12px; border-radius: 10px; background: #24402f; color: #f4f1e4; border: 4px solid #6b4a2b; }
.esc-rank h3 { margin: 0 0 6px; font-size: 14px; letter-spacing: .08em; color: #ffe27a; }
.esc-rank .row { display: flex; gap: 8px; align-items: baseline; padding: 3px 0; border-bottom: 1px dashed rgba(255, 255, 255, .18); }
.esc-rank .row.me { color: #ffe27a; font-weight: 800; }
.esc-rank .row b { min-width: 58px; }
.esc-rank .row span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.esc-rank .row small { opacity: .8; white-space: nowrap; }
.esc-rank p { margin: 6px 0 0; font-size: 13px; }
.esc-facts { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 10px; }
.esc-facts span { padding: 4px 10px; border-radius: 999px; background: #f3ead6; font-size: 13px; font-weight: 700; color: #5b4330; }
.esc-team { display: grid; gap: 4px; margin: 8px 0; }
.esc-team div, .esc-lobby { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 12px; background: #fff; border: 2px solid rgba(0, 0, 0, 0.06); font-weight: 700; }
.esc-lobby { width: 100%; font: inherit; font-weight: 700; text-align: left; margin: 4px 0; }
.esc-lobby small { margin-left: auto; color: var(--ink-soft); }
.esc-btns { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.esc-btns .primary { flex: 1; }
.esc-hud { position: absolute; left: 50%; transform: translateX(-50%); top: max(64px, calc(env(safe-area-inset-top) + 58px)); z-index: 6; display: flex; align-items: center; gap: 10px; padding: 6px 8px 6px 14px; border-radius: 999px; background: rgba(35, 38, 43, 0.92); color: #fff; font-weight: 800; white-space: nowrap; }
.esc-hud .clock { font-size: 18px; font-variant-numeric: tabular-nums; min-width: 52px; }
.esc-hud .clock.low { color: #ff8a80; }
.esc-hud .dots { display: flex; gap: 3px; }
@media (max-width: 1100px) { .esc-hud { gap: 6px; padding-left: 10px; } .esc-hud button { padding: 6px 7px; } }
@media (max-width: 520px) { .esc-hud { gap: 3px; padding-left: 8px; } .esc-hud .clock { flex: none; } .esc-hud button { flex: none; } .esc-hud:has(i:nth-child(9)) { width: max-content; } .esc-hud:has(i:nth-child(9)) button { padding: 6px 5px; } .esc-hud .dots:has(i:nth-child(9)) { flex: 0 0 57px; flex-wrap: wrap; } } /* (a long game: rows of six, so the time and the operators' key fit too) */
.esc-hud .dots i { width: 7px; height: 7px; border-radius: 50%; background: rgba(255, 255, 255, 0.25); }
.esc-hud .dots i.done { background: #3fd07a; }
.esc-hud .dots i.now { background: #f5c518; }
.esc-hud .esc-master { background: #f5c518; }
.esc-hud button { padding: 6px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); color: #fff; font: inherit; font-size: 14px; }
.esc-clue { display: flex; justify-content: center; gap: 10px; margin: 12px 0; flex-wrap: wrap; }
.esc-type { position: relative; width: 62px; height: 78px; border-radius: 8px; background: linear-gradient(160deg, #c3c8ce, #868c94); box-shadow: inset 0 0 0 3px #6d737b, 0 3px 0 #4b5057; display: grid; place-items: center; font-size: 44px; font-weight: 900; color: #2a2d31; }
.esc-type b { display: block; transform: scaleX(-1); }
.esc-type i { position: absolute; top: 6px; right: 6px; width: 14px; height: 14px; border-radius: 50%; box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.25); }
.esc-dark { background: #3a3d42 !important; color: #8d939b !important; box-shadow: inset 0 0 0 3px #2a2d31 !important; font-size: 26px !important; }
.esc-ink { width: 40px; height: 40px; border-radius: 50%; box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.18); }
.esc-arrow { align-self: center; color: var(--ink-soft); font-weight: 900; }
.esc-type.sm { width: 46px; height: 58px; font-size: 30px; }
.esc-flip { transform: scaleX(-1); }
.esc-table { display: grid; gap: 4px; margin: 10px auto; width: min(300px, 100%); }
.esc-table > div { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; align-items: center; text-align: center; padding: 7px 8px; border-radius: 8px; background: #efe7d2; color: #4a3520; font-weight: 800; font-variant-numeric: tabular-nums; }
.esc-table > div.esc-dark { text-align: center; }
.esc-table b { color: #b9473a; }
.esc-tin { width: 54px; padding: 8px 0 6px; border-radius: 10px 10px 6px 6px; color: #fff; font-weight: 900; text-align: center; font-size: 15px; box-shadow: inset 0 -5px 0 rgba(0, 0, 0, 0.22); border: 0; font-family: inherit; }
.esc-tin small { display: block; font-size: 22px; }
.esc-item { margin: 8px 0; padding: 10px 12px; border-radius: 12px; background: #fff; border: 2px solid rgba(0, 0, 0, 0.06); }
.esc-item > b { display: block; margin-bottom: 4px; }
.esc-board { display: grid; grid-template-columns: repeat(3, 84px); gap: 3px; width: max-content; margin: 10px auto 6px; padding: 6px; border-radius: 10px; background: #23262b; }
.esc-slot { width: 84px; height: 84px; border-radius: 4px; background: rgba(255, 255, 255, 0.08); box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.12); }
.esc-tray { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; min-height: 96px; margin: 6px 0; padding: 6px; border-radius: 10px; background: rgba(0, 0, 0, 0.06); }
.esc-piece { position: relative; width: 84px; height: 84px; border-radius: 3px; background-size: 252px 168px; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.35); touch-action: none; cursor: grab; user-select: none; -webkit-user-select: none; }
.esc-tray .esc-piece:nth-child(odd) { rotate: -4deg; }
.esc-tray .esc-piece:nth-child(even) { rotate: 5deg; }
.esc-piece.drag { z-index: 9; cursor: grabbing; rotate: 0deg !important; box-shadow: 0 8px 14px rgba(0, 0, 0, 0.45); }
.esc-big { font-size: 30px; text-align: center; letter-spacing: 3px; }
.esc-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; width: 108px; padding: 6px; border-radius: 10px; background: #fdf6e0; box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.12); }
.esc-grid i { aspect-ratio: 1; border-radius: 4px; background: rgba(0, 0, 0, 0.05); }
.esc-grid.big { width: 210px; gap: 8px; padding: 12px; background: #23262b; }
.esc-grid.big button { aspect-ratio: 1; border-radius: 10px; background: #4a4f57; box-shadow: 0 3px 0 #16181b; }
.esc-grid.big button.on { background: #f5c518; }
.esc-stack { position: relative; width: 108px; height: 108px; }
.esc-stack .esc-grid { position: absolute; inset: 0; background: none; box-shadow: none; mix-blend-mode: multiply; }
.esc-stack .esc-grid:first-child { background: #fdf6e0; box-shadow: inset 0 0 0 2px rgba(0, 0, 0, 0.12); }
.esc-sheet { width: 64px; height: 88px; border-radius: 4px; background: #efe7d2; box-shadow: 0 2px 0 rgba(0, 0, 0, 0.2); display: grid; grid-template-rows: 1fr auto; place-items: center; padding: 6px 0; font-size: 34px; }
.esc-sheet small { font-size: 15px; font-weight: 900; color: #5b4330; }
.esc-read { min-height: 48px; display: flex; justify-content: center; align-items: center; gap: 8px; padding: 8px; border-radius: 12px; background: #23262b; color: #f5c518; font-size: 30px; font-weight: 900; letter-spacing: 6px; font-variant-numeric: tabular-nums; }
.esc-read.bad { animation: esc-shake 0.3s; color: #ff8a80; }
@keyframes esc-shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
.esc-keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px auto; width: min(240px, 100%); }
.esc-keys button { padding: 12px 0; border-radius: 12px; background: #fff; border: 2px solid rgba(0, 0, 0, 0.08); font: inherit; font-size: 22px; font-weight: 800; touch-action: manipulation; }
.esc-keys.dirs { grid-template-columns: repeat(4, 1fr); width: min(280px, 100%); }
.esc-stars { font-size: 34px; text-align: center; letter-spacing: 4px; }
.esc-story { padding: 12px 14px; border-radius: 12px; background: #f3ead6; color: #4a3520; line-height: 1.5; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};

// game: { interior, wallet, sfx, me, clerk, cloud, refreshWallet, toast,
// isOp(), give(itemId) → true when new, has(itemId), warp(x, z, ry) }.
export function createEscapeRoom(game) {
  if (!document.getElementById('esc-css')) {
    const s = el('style');
    s.id = 'esc-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const panel = el('div', 'sheet esc-panel');
  panel.hidden = true;
  const hud = el('div', 'esc-hud');
  hud.hidden = true;
  const clock = el('span', 'clock'), dots = el('span', 'dots'), hintBtn = el('button', null, '💡'), memoBtn = el('button', null, '📝'), briefBtn = el('button', 'esc-again', '📜'), quitBtn = el('button', null, '🏳️');
  // Operators' master key (Yozi 2026-12-12): opens the next puzzle without its answer, to walk through a room. The server decides who may; such a game leaves no record.
  const masterBtn = el('button', 'esc-master', '🗝️');
  masterBtn.hidden = true;
  hud.append(clock, dots, briefBtn, hintBtn, memoBtn, quitBtn, masterBtn);
  const root = document.getElementById('hud') || document.body;
  root.append(panel, hud);

  // Which room this is. The first (press, the Euljiro basement) is written
  // in this file; any other brings its own part (ESCAPE_ROOMS[id].load() →
  // { rules, createUi }): RULES its rules, X its screens (see roomApi below).
  let roomId = 'press', RULES = null, X = null;
  const P = () => (RULES ? RULES.puzzles : PUZZLES);
  const open = (done, k) => (RULES ? readyIn(RULES.need, done, k) : ready(done, k)); // (a puzzle the team can work on now)
  const tk = (key) => (roomId === 'press' ? 'escape.' + key : `escape.${roomId}.${key}`); // (a room's own words)
  const setDots = () => { dots.replaceChildren(); for (let i = 0; i < P(); i++) dots.append(el('i')); };
  setDots();
  let keeper = null, st = null, runId = null, offset = 0, busy = false;
  let pollTimer = 0, pollEvery = POLL_MS, clockTimer = 0, view = null, deskSig = '', lastDone = -1, lastState = null, lastOpen = null, netKey = null;
  const pulled = [0, 0]; // (my own pulls, shown at once)
  const seen = new Set(); // (things looked at closely this visit)
  let pending = false; // (another room's part is still on its way)
  let testCloud = null; // (tests: a pretend server)
  let unserved = false; // (rules.local: the server does not know this room yet, so it is played alone on this device)
  const soloKey = 'solo' + Math.random().toString(36).slice(2, 12); // (a trial's game is nobody else's: its own place on the net)
  const store = () => {
    const cloud = testCloud || game.cloud, live = !unserved && cloud?.status === 'cloud' && cloud.client && cloud.user;
    if (live && !(keeper instanceof SupabaseEscape)) keeper = new SupabaseEscape(cloud, game.wallet);
    if (!live && !keeper) keeper = RULES ? new LocalRoomEscape(game.wallet, RULES) : new LocalEscape(game.wallet);
    return keeper;
  };
  const inside = () => game.interior?.store?.workshop === 'escape';
  const room = () => (inside() ? game.interior.escape : null);
  const run = () => st?.run || null;
  const playing = () => run()?.state === 'playing' && run().paid && !run().quit;
  const errText = (e) => t('escape.err.' + (['poor', 'closed', 'signin', 'nosave', 'missing', 'busy', 'full', 'gone', 'leader', 'none'].includes(e) ? e : 'network'));
  const oops = (e) => { if (e !== 'skip' && e !== 'stage') game.toast(errText(e)); }; // ('stage': done already, e.g. a second tap on Open: the next look shows it)
  // The workshop door: open once the key has been used on it. (A server from before the key was something to use opens it with the find.)
  const unlocked = (r) => has(r.done, 2) && r.unlocked !== false;
  const leftMs = () => (run() ? run().ends_at - (Date.now() + offset) : 0);
  const note = { k: 'ledger.escape' };
  const sizes = () => (unserved ? '1' : `${RULES?.minTeam || 1}–${most()}`); // (how many may play)
  const most = () => RULES?.maxTeam || ESCAPE.max; // (rules.maxTeam; the server keeps to it: supabase/271)
  const localText = () => t(unserved ? tk('local') : 'escape.local');

  function frame(title) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('escape.close'));
    x.onclick = close;
    panel.replaceChildren(x, el('h3', null, title));
    if (playing()) { const m = el('button', 'esc-memo-btn', '📝'); m.title = t('escape.memo'); m.onclick = toggleMemo; panel.append(m); }
    panel.hidden = false; hideBrief();
    panel.scrollTop = 0;
  }
  function close() { panel.hidden = true; view = null; zoomOut(); }
  const hint = (text) => el('p', 'order-hint', text);
  function button(cls, text, fn) {
    const b = el('button', cls, text);
    b.onclick = fn;
    return b;
  }

  // What the room shows: doors [down, workshop, store room], levers, safe.
  function dress() {
    const r = run(), b = room();
    if (!b) return;
    const now = Date.now();
    if (X) { X.dress?.(b, r, { playing: playing(), now }); return; }
    if (r?.state === 'clear') b.set({ open: [true, true, true], levers: [true, true], power: true, safe: true, out: true });
    else if (playing()) b.set({ open: [game.me.root.position.z > b.layout.walls[0] - 0.9, unlocked(r), has(r.done, 6)], levers: has(r.done, 7) ? [true, true] : [0, 1].map((i) => !!r.levers?.[i] || now - pulled[i] < 3000), power: r.step >= 3 || has(r.done, 7), safe: has(r.done, 8), out: false });
    else b.set({ open: [false, false, false], levers: [false, false], power: false, safe: false, out: false });
  }
  // The title screen (Yozi 2026-12-10: "ta-da! the whole screen changes, as
  // if a game has started, like a Flash game"): over everything the moment
  // you walk in, for as long as a loading bar takes to fill; and a flash of "start!" when the
  // game itself begins. Only a picture: the desk and the clock are as before.
  let splashEl = null;
  let splashThen = null;
  function endSplash(quiet = false) {
    const s = splashEl, then = splashThen;
    if (!s) return;
    splashEl = splashThen = null;
    s.classList.add('out');
    setTimeout(() => s.remove(), 320);
    if (!quiet) then?.();
  }
  // Where we are and what is to be done, told as the game starts (Yozi
  // 2026-12-12: "give enough of the background: 'It is 9:40! Find the doll
  // before 10 and open the shop': then one can reason"). A card over the
  // room, shut by a tap or after a while; it can be read again from 📜 in the bar (and 💡). A
  // room has one if it has the words (escape.<id>.brief).
  let briefEl = null;
  const briefText = () => { const k = tk('brief'), s = t(k); return s === k ? '' : s; };
  function hideBrief() { briefEl?.remove(); briefEl = null; }
  function showBrief(again = false) {
    const text = briefText();
    hideBrief();
    if (!text) return false;
    const b = (briefEl = el('div', 'esc-brief'));
    b.append(el('b', null, '📜 ' + t('escape.brief.title')), el('p', null, text), el('small', null, '✕'));
    b.onclick = hideBrief;
    root.append(b);
    if (!again) setTimeout(() => { if (briefEl === b) hideBrief(); }, 20000);
    return true;
  }
  // (Yozi 2026-12-20: the opening words were gone for good once they were shut)
  briefBtn.title = t('escape.brief.title');
  briefBtn.setAttribute('aria-label', t('escape.brief.title'));
  briefBtn.onclick = () => { if (briefEl) { hideBrief(); return; } close(); showBrief(true); };
  // A room may have a painted title and ending (rules.art: names in public/assets/escape).
  function splashArt(s, name) {
    if (!name) return;
    const pic = el('img');
    pic.alt = '';
    pic.onload = () => s.classList.add('art'); // (no picture: the plain rays stay)
    pic.onerror = () => pic.remove();
    pic.src = (import.meta.env?.BASE_URL || '/') + 'assets/escape/' + name + '.webp';
    s.prepend(pic);
  }
  function splash(go = false, then = null) {
    endSplash(true);
    splashThen = then;
    const s = (splashEl = el('div', 'esc-splash' + (go ? ' go' : '')));
    const box = el('div');
    if (go) box.append(el('h1', null, t('escape.intro.go')), el('h2', null, '⏱ ' + clockText(Math.max(0, leftMs()))));
    else {
      const facts = el('div', 'facts');
      facts.append(el('span', null, `⏱ ${st?.mins || RULES?.mins || ESCAPE.mins}:00`), el('span', null, `🧩 ${P()}`), el('span', null, `👥 ${sizes()}`));
      if (RULES?.fire) facts.append(el('span', null, '🔥'.repeat(RULES.fire)));
      // (No button to wait on: a friend may be waiting. It loads, then goes; a tap skips.)
      const bar = el('div', 'bar');
      bar.append(el('i'));
      s.onclick = () => endSplash();
      box.append(el('span', 'key', '🗝️'), el('small', null, 'ESCAPE ROOM'), el('h1', null, t(tk('title'))), el('h2', null, t(tk('intro.name'))), el('p', null, t(tk('intro.line'))), facts, bar, el('small', null, 'LOADING…'));
    }
    s.append(box);
    if (!go) splashArt(s, RULES?.art?.title);
    document.body.append(s);
    if (!go) game.sfx?.door?.();
    else game.sfx?.reveal?.(true);
    setTimeout(() => { if (splashEl === s) endSplash(); }, go ? 1700 : 2600);
  }
  // The ending, as big as the title (Yozi 2026-12-11: "and the screen when
  // it ends?"): the result the server gave, over everything, until the
  // player presses the button. `res` null = the time ran out.
  function endScreen(res, lines, leaveNow) {
    endSplash();
    hideMemo();
    const s = (splashEl = el('div', 'esc-splash end' + (res ? '' : ' fail')));
    const box = el('div');
    box.append(el('small', null, res ? 'ESCAPED!' : 'TIME OVER'), el('h1', null, (res ? '🎉 ' : '⌛ ') + t(res ? 'escape.out' : 'escape.fail')));
    if (res) {
      const n = res.stars || 1, stars = el('div', 'esc-stars'), facts = el('div', 'facts');
      for (let i = 0; i < 3; i++) {
        const star = el('span', i < n ? null : 'off', i < n ? '★' : '☆');
        star.style.animationDelay = 0.5 + i * 0.35 + 's';
        stars.append(star);
      }
      facts.append(el('span', null, '⏱ ' + clockText(res.ms ?? 0)), el('span', null, '👥 ' + (res.team || 1)), el('span', null, '💡 ' + (res.hints || 0)), el('span', null, '❌ ' + (res.tries || 0)));
      box.append(stars, facts);
    }
    for (const [cls, text] of lines) box.append(el('p', cls, text));
    const b = el('button', null, '🚪 ' + t('escape.toDesk'));
    b.onclick = () => { endSplash(); leaveNow(); };
    box.append(b);
    s.append(box);
    if (res) splashArt(s, RULES?.art?.end);
    document.body.append(s);
  }
  // My own notes for this game (Yozi 2026-12-10: "a memo pad"): kept in
  // this browser while the game lasts, seen by nobody else.
  const memoKey = () => 'esc-memo-' + (run()?.id || '');
  // It is its own small pad over whatever is open (Yozi 2026-12-11: "to open
  // the memo I have to close the screen first: far too hard"): a thing being
  // looked into stays open under it, and every panel has the 📝 at its top.
  let padThin = false;
  const pad = el('div', 'esc-pad');
  pad.hidden = true;
  root.append(pad);
  function hideMemo() { pad.hidden = true; pad.replaceChildren(); }
  function showMemo() {
    if (!playing()) return;
    const x = el('button', 'sheet-x', '✕'), area = el('textarea');
    x.setAttribute('aria-label', t('escape.close'));
    x.onclick = hideMemo;
    area.maxLength = 600;
    area.placeholder = t('escape.memo.hint');
    try { area.value = sessionStorage.getItem(memoKey()) || ''; } catch { /* no storage: the memo lasts while it is open */ }
    area.oninput = () => { try { sessionStorage.setItem(memoKey(), area.value); } catch { /* ignore */ } };
    for (const ev of ['keydown', 'keyup', 'keypress']) area.addEventListener(ev, (e) => e.stopPropagation()); // (typing is not walking)
    const box = el('div', 'esc-memo');
    box.append(area);
    // See-through (Yozi: "and transparency?"): one button, so the clue under the pad can be read while writing.
    const thin = el('button', 'esc-memo-btn', '👁️');
    thin.title = t('escape.memo.thin');
    thin.setAttribute('aria-label', t('escape.memo.thin'));
    thin.onclick = () => { padThin = !padThin; pad.classList.toggle('thin', padThin); };
    pad.classList.toggle('thin', padThin);
    pad.replaceChildren(x, thin, el('h3', null, '📝 ' + t('escape.memo')), box);
    pad.hidden = false;
  }
  const toggleMemo = () => (pad.hidden ? showMemo() : hideMemo());
  memoBtn.onclick = toggleMemo;
  memoBtn.title = t('escape.memo');
  // The game's own music (Yozi 2026-12-10), played by the game's music
  // player from a recipe (core/music.js: no audio file): slow and curious, a
  // music box over a low pad and a clock's tick; in the last five minutes
  // the same key, hurried. Only if the player has music on, and the song
  // that was playing comes back when the game ends or you leave.
  const TUNE = {
    id: 'escape-press', bpm: 76, swing: 1,
    chords: [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 58, 62], [45, 52, 57, 61]], pad: true,
    bass: [38, 34, 31, 33], bassHits: [[0, 0, 3.2]],
    kick: [], snare: [], rim: [2, 6], hat: null,
    scale: [62, 64, 65, 69, 70, 74, 77], melodyFrom: 0, melody: 0.42, lead: 'bell',
  };
  const RUSH = {
    id: 'escape-press-rush', bpm: 126, swing: 1,
    chords: [[50, 53, 57, 62], [50, 53, 58, 62], [49, 52, 57, 61], [48, 52, 55, 60]],
    bass: [38, 34, 33, 36], octaveBass: true,
    kick: [0, 3, 6], snare: [4], rim: [7], hat: 'all',
    scale: [62, 64, 65, 69, 70, 74], melodyFrom: 16, melody: 0.3, lead: 'pluck',
  };
  let tuneBack = null; // the song to go back to
  function tune(on = playing()) {
    const m = game.music;
    if (!m) return;
    const calm = X?.tune || TUNE, rush = X?.rush || RUSH;
    const ours = m.track === calm || m.track === rush;
    if (on && m.on) {
      const want = leftMs() < 300000 ? rush : calm;
      if (!ours) tuneBack = m.track;
      if (m.track !== want) m.setTrack(want);
    } else if (ours) { m.setTrack(tuneBack || 'lofi'); tuneBack = null; }
  }
  // A room can dress its players for the game (X.wear(run) → a look patch,
  // or null): shown and sent like a try-on, never saved, and your own
  // clothes come back when the game ends or you leave (Yozi 2026-12-12).
  let wornPatch = null, wornLook = null;
  function costume(on = playing()) {
    if (!game.setLook) return;
    const patch = (on && X?.wear?.(run())) || null;
    if (patch) {
      if (patch === wornPatch && game.currentLook === wornLook) return;
      wornPatch = patch;
      wornLook = { ...game.myLook, ...patch };
      game.setLook(wornLook);
    } else if (wornLook) {
      if (game.currentLook === wornLook) game.setLook(game.myLook);
      wornPatch = wornLook = null;
    }
  }
  function drawHud() {
    const on = playing();
    tune(on);
    costume(on || !!X?.dressed?.(run())); // (dressed: still worn in the ending's scene)
    hud.hidden = !on;
    briefBtn.hidden = !briefText();
    masterBtn.hidden = !on || !game.isOp?.();
    if (!on) return;
    const ms = leftMs(), r = run();
    clock.textContent = '⏱ ' + clockText(ms);
    clock.classList.toggle('low', ms < 120000);
    [...dots.children].forEach((d, i) => { d.className = has(r.done, i) ? 'done' : open(r.done, i) ? 'now' : ''; });
    hintBtn.textContent = `💡 ${r.hint_max - r.hints}`;
  }

  // The newest word from the keeper: the room, the clock, what just changed.
  function apply(next) {
    if (next.error) return;
    st = next;
    if (next.now) offset = next.now - Date.now();
    const r = run();
    if (r) runId = r.id;
    const item = ESCAPE_ROOMS[roomId].item;
    if (st.cleared && item && !game.has(item) && game.give(item)) game.toast('📜 ' + t('escape.keepsake'));
    dress();
    drawHud();
    const state = r?.state || null;
    if (!X && r && playing() && lastState === 'playing' && lastOpen === false && unlocked(r)) { game.sfx?.door?.(); game.toast(t('escape.stage.1')); }
    lastOpen = r && playing() ? unlocked(r) : null;
    if (r && playing() && lastDone >= 0 && r.done !== lastDone && lastState === 'playing') {
      for (let k = 0; k < P(); k++) if (has(r.done, k) && !has(lastDone, k)) solved(k);
      if (view?.kind === 'prop' && !view.typing) drawProp(); // (what this thing holds may have changed)
      else if (view?.kind === 'bag') showBag();
    }
    if (state !== lastState) {
      if (state === 'clear' && lastState === 'playing') finale();
      else if (state === 'fail' && lastState === 'playing') showFail();
      else if (state === 'void') { runId = null; if (view?.kind === 'desk') openDesk(); }
      else if (state === 'playing' && lastState === 'lobby' && !r.paid) game.toast(t('escape.started'));
    }
    // Two teams at once (Yozi 2026-12-11): each has its own answers and
    // clock on the server, and from the start to the end of its game sees
    // only its own people, or the others would walk through my locked doors
    // and show where the clues are.
    const key = r && state === 'playing' && (!st.local || unserved) ? String(st.local ? soloKey : r.id).replace(/[^\w]/g, '').slice(0, 16) : null;
    if (key !== netKey) { netKey = key; game.netRoom?.(key); }
    const sig = JSON.stringify([st.open, st.fee, st.lobbies, st.cleared, r && [r.state, r.names, r.paid, r.leader, r.quit]]);
    if (view?.kind === 'desk' && sig !== deskSig) drawDesk();
    deskSig = sig;
    lastDone = r ? r.done : -1;
    lastState = state;
    schedule();
  }
  async function refresh() {
    if (!inside() || pending) return;
    let next = await store().state(roomId, runId);
    if (RULES?.local && store().shared && (next.error === 'missing' || (!next.error && next.mins == null))) { // (no such room on the server)
      unserved = true; keeper = null;
      next = await store().state(roomId, runId);
    }
    apply(next);
    // The desk could not be asked (the server's part is not there yet, or
    // the network): say so instead of waiting for ever.
    if (next.error && view?.kind === 'desk' && !st) { frame('🗝️ ' + t(tk('title'))); panel.append(hint(errText(next.error))); }
  }
  function schedule() {
    const want = inside() && (run()?.state === 'lobby' || run()?.state === 'playing' || view?.kind === 'desk');
    // (a room may ask to be told sooner while two people work on one thing: X.pollMs)
    const every = (playing() && X?.pollMs?.(run())) || POLL_MS;
    if (pollTimer && every !== pollEvery) { clearInterval(pollTimer); pollTimer = 0; }
    pollEvery = every;
    if (want && !pollTimer) pollTimer = setInterval(() => { if (!busy) refresh(); }, every);
    if (!want && pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
    if (playing() && !clockTimer) clockTimer = setInterval(() => { drawHud(); dress(); if (leftMs() < -1500 && !busy) refresh(); }, 250);
    if (!playing() && clockTimer) { clearInterval(clockTimer); clockTimer = 0; }
  }
  async function call(fn) {
    for (let i = 0; busy && i < 100; i++) await new Promise((res) => setTimeout(res, 40)); // (one move at a time)
    if (busy) return { error: 'skip' };
    busy = true;
    const r = await fn(store());
    busy = false;
    return r;
  }

  // --- The front desk ------------------------------------------------------
  function openDesk() {
    view = { kind: 'desk' };
    frame('🗝️ ' + t(tk('title')));
    panel.append(hint(t('escape.asking')));
    schedule();
    deskSig = '';
    refresh().then(() => { if (view?.kind === 'desk') drawDesk(); });
  }
  function drawDesk() {
    if (!st) return;
    frame('🗝️ ' + t(tk('title')));
    const r = run();
    if (!st.open && !game.isOp?.()) { panel.append(hint(t('escape.soon'))); return; }
    const facts = el('div', 'esc-facts');
    facts.append(el('span', null, `👥 ${sizes()}`), el('span', null, '⏱ ' + t('escape.mins', { n: st.mins })), el('span', null, '💰 ' + won(st.fee)));
    if (st.best_ms != null) facts.append(el('span', null, '🏁 ' + clockText(st.best_ms)));
    if (st.cleared) facts.append(el('span', null, '📜 ✓'));
    if (!r || r.state === 'clear' || r.state === 'fail' || r.state === 'void') {
      panel.append(hint(t(X ? tk('intro.line') : 'escape.intro')), facts);
      if (st.local) panel.append(hint(localText()));
      for (const l of st.lobbies || []) {
        const row = button('esc-lobby', '👥 ' + t('escape.teamOf', { name: l.leader }), async () => {
          const d = await call((k) => k.join(l.id));
          if (d.error) oops(d.error);
          else { runId = d.run; game.sfx?.pop?.(); }
          refresh();
        });
        row.append(el('small', null, `${l.n}/${most()} · ${t('escape.join')}`));
        panel.append(row);
      }
      const btns = el('div', 'esc-btns');
      btns.append(button('primary', '➕ ' + t('escape.make'), async () => {
        const d = await call((k) => k.open(roomId));
        if (d.error) oops(d.error);
        else { runId = d.run; game.sfx?.pop?.(); }
        refresh();
      }));
      panel.append(btns);
      return;
    }
    const team = el('div', 'esc-team');
    r.names.forEach((n, i) => team.append(el('div', null, (i === 0 ? '👑 ' : '🙂 ') + (n || t('escape.me')))));
    const btns = el('div', 'esc-btns');
    if (r.state === 'lobby') {
      panel.append(hint(t('escape.waiting')), facts, team);
      panel.append(hint('🚪 ' + t(r.leader ? 'escape.toDoor' : 'escape.waitLeader', { price: won(st.fee) })));
      btns.append(button('chip', t('escape.leave'), async () => { await call((k) => k.leave(r.id)); runId = null; refresh(); }));
    } else if (r.state === 'playing' && !r.paid && !r.quit) {
      panel.append(hint(t('escape.started')), facts, team);
    } else {
      panel.append(hint(t('escape.playing')), team);
    }
    panel.append(btns);
  }
  // The price: asked like any payment, taken by the server (so not wallet.spend()).
  async function pay(how) {
    const r = run();
    if (!r || busy) return;
    // A room for a team only (rules.minTeam; the server says the same: status 'team'). Operators may walk one through alone on this device.
    if (how === 'begin' && (RULES?.minTeam || 1) > (r.names?.length || 1) && !game.isOp?.()) { game.toast(t(tk('team'))); return; }
    if (st.fee > game.wallet.coins) { game.toast(errText('poor')); return; }
    const k = store();
    if (k.shared && game.wallet.askSpend && !game.wallet.askSpend(st.fee, note)) return;
    const d = await call((kk) => kk[how](newOpId(), r.id, note));
    if (d.error) { game.toast(d.error === 'team' ? t(tk('team')) : d.error === 'poor' && d.who ? t('escape.err.poorWho', { name: d.who }) : errText(d.error)); refresh(); return; }
    game.refreshWallet?.();
    game.sfx?.door?.();
    close();
    seen.clear();
    lastState = 'playing'; lastDone = 0; // (the first look at the game is no news)
    await refresh();
    // Paid at the door, the door opens and I am in (Yozi 2026-12-11: "pay,
    // open the door yourself, and that is when the title shows"): the title
    // over everything while I am set down inside, then the flash of "start!".
    const L = room()?.layout;
    splash(false, () => {
      if (!playing()) return;
      splash(true);
      setTimeout(() => { if (playing() && !showBrief()) game.toast(t('escape.go')); }, 1800); // (after the flash)
    });
    if (L && playing()) { const at = L.in || { x: 0, z: L.walls[0] - 1.4 }; game.warp(at.x, at.z, Math.PI); dress(); }
  }

  // --- What a clue looks like ----------------------------------------------
  const dark = (cls) => el('div', cls + ' esc-dark', '🔦');
  const say = (key, o) => hint(t('escape.say.' + key, o));
  const row = (...kids) => { const r = el('div', 'esc-clue'); r.append(...kids); return r; };
  const STAMPS = [['in', '📥'], ['set', '🔠'], ['proof', '✏️'], ['print', '🖨️']];
  const STEP_ICON = { power: '⚡', paper: '📄', forme: '🔠' };
  const MEMO_ICON = { calendar: '📅', apron: '🥼', radio: '📻', phone: '☎️', trash: '🗑️' };
  const LINE_ICON = ['📦', '📄', '📅', '🎨', '📖', '⚖️'];
  // The plate's digits: as they are cut (the whole plate mirrored), or in the mirror.
  function plateRow(c, flipped) {
    const r = row();
    if (flipped) r.classList.add('esc-flip');
    for (const d of c.plate) r.append(d == null ? dark('esc-type') : el('div', 'esc-type', String(d)));
    return r;
  }
  function table(rows, cells) {
    const tb = el('div', 'esc-table');
    rows.forEach((x, i) => {
      if (x == null) { tb.append(el('div', 'esc-dark', '🔦')); return; }
      const line = el('div');
      for (const c of cells(x, i)) line.append(c instanceof Node ? c : el('span', null, String(c)));
      tb.append(line);
    });
    return tb;
  }
  const pagesTable = (c) => table(c.pages.rows, (x) => x.map((v) => (v ? String(v) : el('b', null, '?'))));
  const sheet = (lines) => (lines ? table(lines, (v, i) => [`${i + 1}`, LINE_ICON[i], v]) : row(dark('esc-type')));
  function tinsRow(c) {
    const r = row();
    for (const x of c.tins) {
      if (!x) { r.append(dark('esc-type sm')); continue; }
      const d = el('div', 'esc-tin', x.ink);
      d.style.background = INK_COLOR[x.ink];
      d.append(el('small', null, String(x.num)));
      r.append(d);
    }
    return r;
  }
  // The torn order. Its pieces are put together by dragging them onto the
  // board (how they lie is this player's own: the number on it is still
  // judged by the keeper); until then the number cannot be read.
  let jig = { run: null, slots: Array(6).fill(null) };
  const jigOf = () => { const id = run()?.id; if (jig.run !== id) jig = { run: id, slots: Array(6).fill(null) }; return jig; };
  const jigDone = () => jigOf().slots.every((pc, i) => pc === i);
  function slipImage(c) {
    const cv = document.createElement('canvas');
    cv.width = 504; cv.height = 336;
    const g = cv.getContext('2d');
    g.fillStyle = '#efe7d2'; g.fillRect(0, 0, 504, 336);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 6; g.strokeRect(10, 10, 484, 316);
    g.lineWidth = 2; g.beginPath(); g.moveTo(24, 176); g.lineTo(480, 176); g.stroke();
    g.fillStyle = '#4a3520'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 30px system-ui, sans-serif'; g.fillText('No.', 50, 40);
    g.font = '900 96px system-ui, sans-serif';
    c.slip.no.forEach((d, i) => { if (d != null) g.fillText(d, 84 + i * 168, 104); });
    g.font = '900 44px system-ui, sans-serif';
    if (c.slip.qty != null) g.fillText('📦 ' + c.slip.qty, 84, 256);
    if (c.slip.size != null) g.fillText('📄 ' + c.slip.size, 252, 256);
    g.font = '80px system-ui, sans-serif'; g.fillText('🐯', 420, 256);
    return cv.toDataURL();
  }
  function jigsaw(c, onDone) {
    const J = jigOf();
    const have = [0, 1, 2].filter((i) => c.slip.no[i] != null);
    if (c.slip.qty != null) have.push(3);
    if (c.slip.size != null) have.push(4);
    if (c.found.length > have.length) have.push(5);
    J.slots = J.slots.map((pc) => (have.includes(pc) ? pc : null));
    const url = slipImage(c);
    const board = el('div', 'esc-board'), tray = el('div', 'esc-tray');
    function piece(j) {
      const d = el('div', 'esc-piece');
      d.dataset.piece = j;
      d.style.backgroundImage = `url(${url})`;
      d.style.backgroundPosition = `${-(j % 3) * 84}px ${-Math.floor(j / 3) * 84}px`;
      let from = null;
      d.onpointerdown = (e) => { e.preventDefault(); from = [e.clientX, e.clientY]; d.setPointerCapture?.(e.pointerId); d.classList.add('drag'); };
      d.onpointermove = (e) => { if (from) d.style.translate = `${e.clientX - from[0]}px ${e.clientY - from[1]}px`; };
      d.onpointerup = d.onpointercancel = (e) => {
        if (!from) return;
        from = null;
        d.style.pointerEvents = 'none'; // (what lies under the piece)
        const to = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.esc-slot, .esc-tray');
        const was = J.slots.indexOf(j);
        if (to?.classList.contains('esc-slot')) {
          const at = Number(to.dataset.slot), other = J.slots[at];
          if (was >= 0) J.slots[was] = other; // (two pieces change places)
          J.slots[at] = j;
          game.sfx?.tock?.();
        } else if (to && was >= 0) J.slots[was] = null;
        draw();
        if (jigDone()) { game.sfx?.reveal?.(); onDone?.(); }
      };
      return d;
    }
    function draw() {
      board.replaceChildren();
      for (let i = 0; i < 6; i++) {
        const slot = el('div', 'esc-slot');
        slot.dataset.slot = i;
        if (J.slots[i] != null) slot.append(piece(J.slots[i]));
        board.append(slot);
      }
      tray.replaceChildren(...have.filter((j) => !J.slots.includes(j)).sort((x, y) => ((x * 5 + 2) % 7) - ((y * 5 + 2) % 7)).map(piece));
    }
    draw();
    return [board, tray, hint('🧩 ' + t('escape.pieces', { n: have.length }))];
  }
  function slipView(c) {
    const s = c.slip, ok = jigDone();
    const box = el('div');
    box.append(el('div', 'esc-read', 'No. ' + (ok ? s.no.join('') : '???')),
      table([[`📦 ${(ok && s.qty) || '?'}`, `📄 ${(ok && s.size) || '?'}`]], (x) => x), hint('🧩 ' + t('escape.pieces', { n: c.found.length })));
    return box;
  }
  const ledgerTable = (c) => table(c.ledger, (x) => ['No. ' + x.no, '📦 ' + x.qty, '📄 ' + x.size, el('b', null, '▶ ' + x.store)]);
  function stampsRow(c) {
    const r = row();
    STAMPS.forEach(([id, icon], i) => {
      if (i) r.append(el('span', 'esc-arrow', '▶'));
      const d = el('div', 'esc-type sm', c.stamps[id] != null ? String(c.stamps[id]) : '?');
      d.append(el('i', null, icon));
      d.lastChild.style.cssText = 'position:absolute;top:-10px;right:-8px;width:auto;height:auto;box-shadow:none;font-style:normal;font-size:16px';
      r.append(d);
    });
    return r;
  }
  const manualRow = (steps) => el('div', 'esc-big', [...steps.map((s) => STEP_ICON[s]), '🕹️🕹️'].join(' ▶ '));
  const lamp = () => []; // (2026-12-12: every member sees every piece of a clue: no lamp to explain)

  // --- Locks -----------------------------------------------------------------
  // A lock, drawn into the panel: keys (digits, or the given ones), what is
  // typed, and Open. { k, min, max, keys?: [[value, label, color?]] }
  function lock({ k, min, max, keys }) {
    const len = !keys && run()?.lens?.[k]; // (how many digits this lock takes, once the server says)
    if (len) min = max = len;
    const read = el('div', 'esc-read');
    const ok = el('button', 'primary', t('escape.ok'));
    // On a thing with a close-up the lock is its own wheels (Yozi
    // 2026-12-11): they hold the digits, this only reads them out.
    const dial = !keys && closeup && view?.dial?.k === k ? view.dial : null;
    let typed = dial ? dial.digits : [];
    const label = (v) => (keys ? keys.find((x) => x[0] === v)[1] : v);
    const draw = () => { read.textContent = keys ? typed.map(label).join('').padEnd(1, '·') : Array.from({ length: Math.max(min, typed.length) }, (_, i) => typed[i] ?? '＿').join(' '); ok.disabled = typed.length < min; if (view) view.typing = typed.length > 0; };
    if (dial) {
      const show = () => { read.textContent = typed.join(' '); };
      dial.draw = show;
      show();
      ok.onclick = async () => {
        const r = run();
        if (!r || ok.disabled) return;
        ok.disabled = true; // (one try a tap)
        const d = await call((kk) => kk.tryLock(r.id, k, typed.join('')));
        ok.disabled = false;
        if (d.error === 'wait') { game.toast(t('escape.wait', { n: Math.ceil((d.wait_ms || 1000) / 1000) })); return; }
        if (d.error) { oops(d.error); await refresh(); if (view?.kind === 'prop') drawProp(); return; }
        if (d.right) { game.sfx?.reveal?.(); if (view) view.dial = null; if (!X && k === 3) game.toast(t('escape.got.' + k) + ' ' + t('escape.checkBag')); refresh(); return; }
        game.sfx?.bump?.();
        read.classList.remove('bad');
        void read.offsetWidth;
        read.classList.add('bad');
        game.toast(t('escape.wrong', { n: Math.ceil((d.wait_ms || 1000) / 1000) }) + (d.penalty_ms ? ' ⏱ −' + clockText(d.penalty_ms) : ''));
      };
      const row = el('div', 'esc-btns');
      row.append(ok);
      return [hint('🔒 ' + t('escape.lock', { n: typed.length }) + ' · ' + t('escape.dial')), read, row];
    }
    const pad = el('div', 'esc-keys' + (keys ? ' dirs' : ''));
    const press = (v) => { if (typed.length < max) { typed.push(v); game.sfx?.tock?.(); draw(); } };
    const back = button(null, '⌫', () => { typed.pop(); draw(); });
    if (keys) {
      if (keys.length > 4) pad.style.gridTemplateColumns = `repeat(${keys.length}, 1fr)`;
      for (const [v, text, color] of keys) {
        const b = button(null, text, () => press(v));
        if (color) { b.style.background = color; b.style.color = '#fff'; }
        pad.append(b);
      }
    } else {
      for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9]) pad.append(button(null, String(v), () => press(String(v))));
      pad.append(back, button(null, '0', () => press('0')));
    }
    ok.onclick = async () => {
      const r = run();
      if (!r || ok.disabled) return;
      ok.disabled = true; // (one try a tap)
      const d = await call((kk) => kk.tryLock(r.id, k, typed.join('')));
      ok.disabled = typed.length < min;
      if (d.error === 'wait') { game.toast(t('escape.wait', { n: Math.ceil((d.wait_ms || 1000) / 1000) })); return; }
      if (d.error) { oops(d.error); await refresh(); if (view?.kind === 'prop') { view.typing = false; drawProp(); } return; }
      if (d.right) { game.sfx?.reveal?.(); if (view) view.typing = false; if (!X && k === 9) close(); if (!X && (k === 3 || k === 4)) game.toast(t('escape.got.' + k) + ' ' + t('escape.checkBag')); refresh(); return; }
      game.sfx?.bump?.();
      read.classList.remove('bad');
      void read.offsetWidth;
      read.classList.add('bad');
      typed = [];
      draw();
      game.toast(t('escape.wrong', { n: Math.ceil((d.wait_ms || 1000) / 1000) }) + (d.penalty_ms ? ' ⏱ −' + clockText(d.penalty_ms) : ''));
    };
    const btns = el('div', 'esc-btns');
    if (keys) btns.append(back);
    btns.append(ok);
    draw();
    return [...(!keys && min === max ? [hint('🔒 ' + t('escape.lock', { n: min }))] : []), read, pad, btns];
  }
  async function pull(i) {
    const r = run();
    if (!r) return;
    pulled[i] = Date.now();
    game.sfx?.tock?.();
    dress();
    const d = await call((k) => k.lever(r.id, i));
    if (d.error) { if (d.error !== 'stage') oops(d.error); refresh(); return; }
    if (d.open) { endCount(); refresh(); return true; }
    game.toast(t('escape.leverSolo', { n: Math.round((d.ms || 3000) / 1000) }));
    countdown(d.ms || 3000);
    return true;
  }
  // A step of running the press: done by hand on the thing's close-up
  // (drag the switch up, push the paper, slide the forme in), or by the
  // button under it.
  async function doStep(what) {
    const r = run();
    if (!r || busy) return;
    const d = await call((k) => k.step(r.id, what));
    if (d.error) { if (d.error !== 'stage') oops(d.error); refresh(); return; }
    game.sfx?.[d.right ? 'pop' : 'bump']?.();
    game.toast(t(d.right ? (d.step >= 3 ? 'escape.stage.2' : 'escape.step.ok') : 'escape.step.bad', { n: d.step }));
    await refresh();
    if (view?.kind === 'prop') drawProp();
  }
  const stepButton = (what) => button('primary', `${STEP_ICON[what]} ${t('escape.step.' + what)}`, () => doStep(what));
  const STEP_AT = { fuse: 'power', cart: 'paper', machine: 'forme' }; // (the thing each step is done on)
  // A lever, looked at closely: dragged down by hand. Alone, the panel
  // closes at once (there is the other lever to run to) and a count runs.
  function showLever(i) {
    view = { kind: 'lever', i };
    frame('🕹️ ' + t('escape.lever'));
    const r = run(), down = !!r && (has(r.done, 7) || !!r.levers?.[i] || Date.now() - pulled[i] < 3000);
    const go = async () => { const alone = await pull(i); if (view?.kind === 'lever') { if (alone) close(); else showLever(i); } };
    if (closeup) { panel.append(closeup.el); closeup.show('lever', down, null, down ? null : { label: '⬇ ' + t('escape.drag'), done: go }); }
    else loadCloseup();
    const btns = el('div', 'esc-btns');
    if (!down) btns.append(button('primary', '🕹️ ' + t('escape.lever'), go));
    panel.append(hint(t('escape.leverHow1', { n: Math.round(ESCAPE.soloLeverMs / 1000) })), btns);
  }
  // The seconds left to pull the other lever, large over the room.
  let countEl = null, countTimer = 0;
  function countdown(ms) {
    endCount();
    const until = Date.now() + ms;
    countEl = el('div', 'esc-count');
    document.body.append(countEl);
    const tick = () => {
      const left = until - Date.now(), r = run();
      if (left <= 0 || !playing() || has(r.done, 7)) { endCount(); return; }
      countEl.textContent = '🕹️ ' + Math.ceil(left / 1000);
    };
    tick();
    countTimer = setInterval(tick, 200);
  }
  function endCount() { clearInterval(countTimer); countEl?.remove(); countEl = null; }
  // A puzzle is solved: what the team hears.
  async function useKey() {
    const r = run();
    if (!r) return;
    const d = await call((k) => k.use(r.id, 'key'));
    if (d.error) oops(d.error);
    if (view?.kind === 'bag') close();
    refresh();
  }
  const atDoor = () => { const L = room()?.layout, p = game.me.root.position; return !!L && near(p, { x: 0, z: L.walls[1] }, 2.4); };
  function solved(k) {
    if (X) { if (!X.solved?.(k)) { game.sfx?.reveal?.(); game.toast('✓ ' + t(tk('puz.' + k))); } return; }
    game.sfx?.[k === 6 ? 'door' : 'reveal']?.();
    if (k === 2) { if (run()?.unlocked === false) game.toast('🗝️ ' + t('escape.item.key') + ' · ' + t('escape.checkBag')); return; } // (the door says the rest)
    game.toast(k === 6 ? t('escape.stage.3') : '✓ ' + t('escape.puz.' + k));
  }

  // --- Things to look into ---------------------------------------------------
  // What a thing holds in the game now: appended under its line of the story.
  function holds(id, r) {
    const c = r.clue, D = r.done, out = [];
    if (!c) return out;
    const wait = (k) => { if (!has(D, k) && !ready(D, k)) out.push(hint('🔒 ' + t('escape.notYet'))); };
    if (id === 'plate') {
      if (!has(D, 0)) out.push(plateRow(c, true), say('plate'), ...lamp(c.plate.some((x) => x != null)));
    } else if (id === 'typecase') {
      wait(5);
      if (ready(D, 5)) {
        out.push(c.word ? el('div', 'esc-read', c.word) : row(dark('esc-type')), say('forme'), ...lamp(!!c.word));
        out.push(...formeLock(c));
      }
    } else if (id === 'mirror') {
      if (!has(D, 0)) out.push(plateRow(c, false), say('mirror'), ...lamp(c.plate.some((x) => x != null)));
    } else if (id === 'desk') {
      if (ready(D, 0)) out.push(...lock({ k: 0, min: c.plate.length, max: c.plate.length }));
    } else if (id === 'cabinet') {
      wait(1);
      if (ready(D, 1)) out.push(pagesTable(c), say('pages'), ...lamp(c.pages.rows.some(Boolean)), ...lock({ k: 1, min: 2, max: 4 }));
    } else if (id === 'lighttable') {
      wait(3);
      if (ready(D, 3)) out.push(sheet(c.order), say('order'), ...lamp(!!c.order));
    } else if (id === 'cart') {
      if (ready(D, 3)) out.push(sheet(c.proof), say('proof'), ...lamp(!!c.proof));
      if (ready(D, 7) && r.step < 3) out.push(stepButton('paper'));
    } else if (id === 'toolbox') {
      wait(3);
      if (ready(D, 3)) out.push(hint('🔒 ' + t('escape.say.toolbox')), ...lock({ k: 3, min: 2, max: 3 }));
    } else if (id === 'inks') {
      if (ready(D, 4)) out.push(tinsRow(c), say('tins'), ...lamp(c.tins.some(Boolean)));
    } else if (id === 'machine') {
      wait(4);
      if (ready(D, 4)) {
        out.push(c.seq ? el('div', 'esc-read', c.seq.join(' ▶ ')) : row(dark('esc-type')), say('seq'), ...lamp(!!c.seq),
          ...lock({ k: 4, min: 4, max: 4, keys: INKS.map((ink) => [ink, ink, INK_COLOR[ink]]) }));
      }
      if (has(D, 2) && !has(D, 7)) {
        out.push(el('div', 'esc-big', `🧰${has(D, 3) ? '✅' : '⬜'} 🎨${has(D, 4) ? '✅' : '⬜'} 🔠${has(D, 5) ? '✅' : '⬜'}`));
        if (ready(D, 7)) out.push(el('div', 'esc-big', '⚙️ ' + [0, 1, 2].map((i) => (i < r.step ? '🟢' : '⚪')).join(' ') + ' ▶ 🕹️🕹️'), r.step < 3 ? stepButton('forme') : hint('🕹️ ' + t('escape.stage.2')));
        else out.push(hint(t('escape.pressNeeds')));
      }
    } else if (id === 'fuse') {
      if (ready(D, 7) && r.step < 3) out.push(stepButton('power'));
    } else if (id === 'gate') {
      if (ready(D, 6)) {
        out.push(...jigsaw(c, () => { if (view?.kind === 'prop') drawProp(); }), say(jigDone() ? 'slip' : 'jigsaw'));
        if (jigDone()) out.push(el('div', 'esc-read', 'No. ' + c.slip.no.join('')), ...lock({ k: 6, min: 3, max: 3 }));
      }
    } else if (id === 'ledger') {
      wait(8);
      if (ready(D, 8)) out.push(ledgerTable(c), say('ledger'), ...lamp(c.ledger.some(Boolean)));
    } else if (id === 'safe') {
      wait(8);
      if (ready(D, 8)) out.push(...lock({ k: 8, min: 3, max: 3 }));
      if (has(D, 8)) out.push(say('final'), stampsRow(c));
    } else if (id === 'backdoor') {
      wait(9);
      if (ready(D, 9)) out.push(stampsRow(c), say('stamps'), ...lock({ k: 9, min: 4, max: 4 }));
    }
    return out;
  }
  // The type, set by tapping the tiles in order: each tile once.
  function formeLock(c) {
    const read = el('div', 'esc-read');
    const ok = el('button', 'primary', t('escape.ok'));
    let used = [];
    const pad = el('div', 'esc-keys dirs');
    pad.style.gridTemplateColumns = `repeat(${c.tiles.length}, 1fr)`;
    const tiles = c.tiles.map((ch, i) => {
      const b = button(null, ch, () => { if (!used.includes(i)) { used.push(i); game.sfx?.tock?.(); draw(); } });
      b.style.transform = 'scaleX(-1)'; // (type is cut mirrored)
      pad.append(b);
      return b;
    });
    const draw = () => {
      read.textContent = used.map((i) => c.tiles[i]).join('').padEnd(c.tiles.length, '·');
      tiles.forEach((b, i) => { b.disabled = used.includes(i); });
      ok.disabled = used.length !== c.tiles.length;
      if (view) view.typing = used.length > 0;
    };
    ok.onclick = async () => {
      const r = run();
      if (!r || ok.disabled) return;
      ok.disabled = true;
      const d = await call((kk) => kk.tryLock(r.id, 5, used.map((i) => c.tiles[i]).join('')));
      ok.disabled = false;
      if (d.error === 'wait') { game.toast(t('escape.wait', { n: Math.ceil((d.wait_ms || 1000) / 1000) })); return; }
      if (d.error) { oops(d.error); await refresh(); if (view?.kind === 'prop') { view.typing = false; drawProp(); } return; }
      if (d.right) { game.sfx?.reveal?.(); if (view) view.typing = false; game.toast(t('escape.got.5') + ' ' + t('escape.checkBag')); refresh(); return; }
      game.sfx?.bump?.();
      used = [];
      draw();
      game.toast(t('escape.wrong', { n: Math.ceil((d.wait_ms || 1000) / 1000) }) + (d.penalty_ms ? ' ⏱ −' + clockText(d.penalty_ms) : ''));
    };
    const btns = el('div', 'esc-btns');
    btns.append(button(null, '⌫', () => { used.pop(); draw(); }), ok);
    draw();
    return [read, pad, btns];
  }
  // Is there something of the game to find in this thing now?
  function searchable(id, r) {
    if (!r?.clue) return false;
    if (ready(r.done, 2) && KEY_PROPS.includes(id)) return true;
    return has(r.done, 2) && !has(r.done, 6) && PIECE_PROPS.includes(id) && r.clue.found.length < 6 && !r.clue.found.includes(id);
  }
  const oldServer = () => run()?.unlocked === undefined;
  async function showProp(q) {
    view = { kind: 'prop', q, found: null };
    zoomIn(q);
    if (playing()) seen.add(q.id); // (looking round before the game starts is not counted: Yozi 2026-12-11)
    game.sfx?.pop?.();
    const v = view;
    if (X) { const note = playing() ? await X.look?.(q.id, run()) : null; if (note) v.found = note; }
    else if (playing() && searchable(q.id, run())) {
      const d = await call((k) => k.search(run().id, q.id));
      if (d.key) v.found = '🗝️ ' + t('escape.found.key') + (oldServer() ? '' : ' ' + t('escape.checkBag'));
      else if (d.piece) v.found = '🧩 ' + t('escape.found.piece', { n: d.found });
      if (d.key || d.piece) { game.sfx?.reveal?.(); await refresh(); }
    }
    if (view === v) drawProp();
    // The record board (Yozi 2026-12-11: "the 1st to 3rd records on the
    // lobby board, and one's own rank"): any room's prop called 'board'.
    if (q.id === 'board' && !playing()) {
      const d = await call((k) => k.board(roomId));
      if (view === v && !d.error) { v.board = d; drawProp(); }
    }
  }
  function rankBoard(d) {
    const box = el('div', 'esc-rank');
    box.append(el('h3', null, '🏁 ' + t('escape.board.title')));
    const medal = ['🥇', '🥈', '🥉'];
    for (const x of d.top) {
      const row = el('div', 'row' + (x.mine ? ' me' : ''));
      row.append(el('b', null, (medal[x.rank - 1] || x.rank + '.') + ' ' + clockText(x.ms)), el('span', null, x.names.join(', ') || '···'), el('small', null, `👥${x.team} 💡${x.hints}`));
      box.append(row);
    }
    if (!d.top.length) box.append(el('p', null, d.local ? localText() : t('escape.board.none')));
    if (d.mine) box.append(el('p', null, '🙋 ' + t('escape.board.mine', { rank: d.mine.rank, n: d.teams, time: clockText(d.mine.ms) })));
    else if (d.ops) box.append(el('p', null, t('escape.board.ops')));
    else if (!d.local) box.append(el('p', null, t('escape.board.notYet')));
    return box;
  }
  // The close-up: the thing drawn alone and large at the top of its panel
  // (game/escape-closeup.js, downloaded the first time one is looked into).
  const CLOSEUPS = ['desk', 'cabinet', 'toolbox', 'typecase', 'machine', 'safe', 'fuse', 'cart', 'plate', 'mirror', 'inks', 'ledger', 'calendar', 'apron', 'radio', 'phone', 'trash'];
  // What is written on a thing, drawn on its close-up too (what this player may see of it).
  const shownOn = (id) => {
    const r = run(), c = playing() && r.clue;
    if (!c) return null;
    if (id === 'plate' || id === 'mirror') return has(r.done, 0) ? null : c.plate;
    if (id === 'inks') return ready(r.done, 4) ? c.tins.map((x) => x && { ink: x.ink, num: x.num, color: INK_COLOR[x.ink] }) : null;
    return null;
  };
  const DIALS = { desk: 0, cabinet: 1, toolbox: 3, safe: 8 }; // (the number lock on each, set on its wheels)
  const OPENED_BY = { desk: 0, cabinet: 1, toolbox: 3, typecase: 5, machine: 7, safe: 8 }; // (the puzzle that opens each)
  let closeup = null, closeupLoad = null;
  function loadCloseup() {
    closeupLoad ||= import('./escape-closeup.js').then((m) => {
      closeup = m.createCloseup({ sfx: () => game.sfx, models: X?.models });
      if (view?.kind === 'prop' && !view.typing) drawProp();
      else if (view?.kind === 'lever') showLever(view.i);
    }, () => { closeupLoad = null; });
  }
  const openNow = (id) => { const r = run(); return !!r && (r.state === 'clear' || (playing() && ((OPENED_BY[id] != null && has(r.done, OPENED_BY[id])) || (id === 'machine' && r.step >= 3)))); };
  // Looking into a thing, the camera comes closer and round behind me, the
  // thing ahead; it goes back when the panel closes.
  let camBack = null;
  function zoomIn(q) {
    const cam = game.cam, p = game.me.root.position;
    if (!cam) return;
    camBack ??= cam.dist;
    if (Math.hypot(p.x - q.x, p.z - q.z) > 0.3) cam.yaw = Math.atan2(p.x - q.x, p.z - q.z);
    cam.dist = Math.min(camBack, 3.4);
  }
  function zoomOut() {
    if (camBack != null && game.cam) game.cam.dist = camBack;
    camBack = null;
  }
  function drawProp() {
    const { q, found } = view, L = room()?.layout;
    if (!q || !L) return;
    frame('🔍 ' + t('escape.inspect'));
    // The thing's close-up, if it has one: of the first room by the tables
    // above; of another room by what its part says ({ open, dial: k, doing:
    // { label, done } }).
    const cu = X ? (X.models?.[q.id] ? X.closeup?.(q.id, run(), playing()) || {} : null)
      : CLOSEUPS.includes(q.id) ? { open: openNow(q.id), dial: DIALS[q.id], step: STEP_AT[q.id], data: shownOn(q.id) } : null;
    if (cu) {
      // A number lock that can be tried now is set on the thing's own wheels.
      const r = run(), k = cu.dial, n = playing() && k != null && open(r.done, k) ? r.lens?.[k] : 0;
      if (!n || !closeup) view.dial = null;
      else if (view.dial?.k !== k || view.dial.digits.length !== n) view.dial = { k, digits: Array(n).fill(0) };
      const v = view;
      const what = cu.step, doing = cu.doing || (what && playing() && ready(r.done, 7) && r.step < 3 ? { label: '👆 ' + t('escape.drag'), done: () => doStep(what) } : null);
      if (closeup) { panel.append(closeup.el); closeup.show(q.id, !!cu.open, v.dial && { n, digits: v.dial.digits, change: () => v.dial?.draw?.() }, doing, cu.data); }
      else loadCloseup();
    }
    panel.append(el('p', 'esc-story', t(tk('prop.' + q.id))));
    if (found) { const p = el('p', 'esc-story'); p.append(found); panel.append(p); } // (a room may give a node: a drawn coin)
    if (view.board) panel.append(rankBoard(view.board));
    if (playing()) panel.append(...((X ? X.holds?.(q.id, run()) : holds(q.id, run())) || []));
    if (playing()) {
      const facts = el('div', 'esc-facts');
      facts.append(el('span', null, `🔍 ${seen.size}/${L.props.length}`));
      panel.append(facts);
    }
  }

  // --- The bag: what the team has found --------------------------------------
  function showBag() {
    const r = run(), c = r?.clue;
    if (!c) return;
    view = { kind: 'bag' };
    frame('🎒 ' + t('escape.bag'));
    const D = r.done;
    const item = (icon, key, ...kids) => { const d = el('div', 'esc-item'), b = el('b'); b.append(icon, ' ' + t(tk('item.' + key))); d.append(b, ...kids); panel.append(d); }; // (icon: text, or a node)
    if (X) { if (!X.bag?.(r, item)) panel.append(hint(t('escape.bag.empty'))); return; }
    if (!has(D, 0)) panel.append(hint(t('escape.bag.empty')));
    if (has(D, 0)) item('📓', 'journal', stampsRow(c), say('journal'));
    if (has(D, 0) && !has(D, 1)) item('📐', 'pages', pagesTable(c));
    if (has(D, 1) && !has(D, 2)) item('📝', 'memo', el('div', 'esc-big', '🗝️ ▶ ' + MEMO_ICON[c.memo]), say('memo'));
    if (has(D, 2)) item('🗝️', 'key', ...(unlocked(r) ? [] : [hint(t('escape.keyFor')), button('primary', t('escape.use'), () => (atDoor() ? useKey() : game.toast(t('escape.useFar'))))]));
    if (has(D, 2) && !has(D, 6)) item('🧩', 'slip', slipView(c));
    if (has(D, 6)) item('🧾', 'slip', el('div', 'esc-read', 'No. ' + c.slip.no.join('')), table([[`📦 ${c.order?.[0] ?? c.slip.qty ?? '?'}`, `📄 ${c.order?.[1] ?? c.slip.size ?? '?'}`]], (x) => x));
    if (has(D, 3) && !has(D, 7)) item('📖', 'manual', manualRow(c.manual));
    if (has(D, 4) && !has(D, 7)) item('🎨', 'inks');
    if (has(D, 5) && !has(D, 7)) item('🔠', 'type');
    if (has(D, 7)) item('📜', 'page', say('page'));
    if (has(D, 8)) item('✉️', 'note', say('final'));
  }

  // --- Hints, giving up, the end -------------------------------------------
  const HINT_PROPS = [['plate', 'mirror', 'desk'], ['cabinet'], KEY_PROPS, ['lighttable', 'cart', 'toolbox'], ['inks', 'machine'], ['typecase'], ['gate', ...PIECE_PROPS], ['fuse', 'cart', 'machine'], ['ledger', 'safe'], ['backdoor']];
  const glow = new Set(); // (things a hint points at)
  function drawHint(k) {
    const r = run();
    if (!r) return;
    const lv = r.hint_lv?.[k] || 0;
    view = { kind: 'hint', k };
    frame('💡 ' + t(tk('puz.' + k)));
    if (lv >= 1) panel.append(hint('✨ ' + (X?.hintWhere?.(k, r) || t('escape.hint.glow')))); // (a room may say where in its own words)
    if (lv >= 2) panel.append(el('p', 'esc-story', t(tk('hint.how.' + k))));
    if (lv >= 3) {
      const a = r.reveal?.[k];
      if (X) panel.append(X.reveal?.(k, a) || el('div', 'esc-read', Array.isArray(a) ? a.join(' ') : String(a ?? '')));
      else if (k === 2) panel.append(el('div', 'esc-big', '🗝️ ▶ ' + (MEMO_ICON[a] || '✨')));
      else if (k === 7) panel.append(manualRow(a || []));
      else panel.append(el('div', 'esc-read', String(a ?? '')));
    }
    const btns = el('div', 'esc-btns');
    if (lv < 3) btns.append(button('primary', `💡 ${t('escape.hint.more')} (${lv + 1}/3)`, async () => {
      if (r.hints >= r.hint_max) { game.toast(errText('none')); return; }
      const d = await call((kk) => kk.hint(r.id, k));
      if (d.error) { oops(d.error); refresh(); return; }
      await refresh();
      if (view?.kind === 'hint') drawHint(k);
    }));
    panel.append(btns, hint(t('escape.hintCost')));
  }
  // What a hint points at is marked in the room itself (Yozi 2026-12-11:
  // "a hint that only lights the next thing is no hint at all": the ✨ was
  // on the button alone, seen only when already standing at the thing): a
  // yellow marker floats over each, seen from across the room and through
  // the furniture.
  let marks = null, marked = '';
  const markGeo = new OctahedronGeometry(0.17), markMat = new MeshBasicMaterial({ color: '#ffd43b', depthTest: false, transparent: true, opacity: 0.95 });
  function markGlow() {
    const scene = inside() ? game.interior.scene : null, L = room()?.layout;
    const ids = scene && L ? [...glow].sort() : [], key = ids.join(',') + (scene ? '' : '-');
    if (marks && (marks.parent !== scene || key !== marked)) { marks.parent?.remove(marks); marks = null; }
    marked = key;
    if (!ids.length) return;
    if (!marks) {
      marks = new Group();
      for (const id of ids) {
        const q = L.props.find((x) => x.id === id);
        if (!q) continue;
        const m = new Mesh(markGeo, markMat);
        m.renderOrder = 999;
        m.scale.y = 1.5;
        m.userData.y = (game.interior.floorAt?.(q.x, q.z) || 0) + 2.05;
        m.position.set(q.x, m.userData.y, q.z);
        marks.add(m);
      }
      scene.add(marks);
    }
    const tt = Date.now() / 1000; // (they bob and turn: the prompt asks many times a second)
    marks.children.forEach((m, i) => { m.rotation.y = tt * 2 + i; m.position.y = m.userData.y + Math.sin(tt * 3 + i) * 0.08; });
  }
  function hintGlow() {
    glow.clear();
    const r = run();
    if (!playing()) { markGlow(); return; }
    r.hint_lv?.forEach((lv, k) => {
      if (!lv || has(r.done, k)) return;
      for (const id of X ? X.hintProps?.(k, lv, r) || [] : k === 2 && lv >= 3 && r.reveal?.[2] ? [r.reveal[2]] : HINT_PROPS[k]) glow.add(id);
    });    markGlow();
  }
  hintBtn.onclick = () => {
    const r = run();
    if (!r) return;
    view = { kind: 'hints' };
    frame('💡 ' + t('escape.hint'));
    if (briefText()) { const b = el('p', 'esc-story', '📜 ' + briefText()); panel.append(b); }
    panel.append(hint(t('escape.hint.pick')));
    for (let k = 0; k < P(); k++) {
      if (!open(r.done, k)) continue;
      const b = button('esc-lobby', t(tk('puz.' + k)), () => drawHint(k));
      b.append(el('small', null, `💡 ${r.hint_lv?.[k] || 0}/3`));
      panel.append(b);
    }
    panel.append(hint(t('escape.hintCost')));
  };
  // Giving up: asked first (the flag, or the door back up).
  function askQuit() {
    if (!playing()) return;
    view = { kind: 'quit' };
    frame('🏳️ ' + t('escape.quit.title'));
    panel.append(hint(t('escape.quit.text')));
    const btns = el('div', 'esc-btns');
    btns.append(button('primary', t('escape.quit.no'), close), button('chip', '🏳️ ' + t('escape.quit.yes'), async () => {
      const r = run();
      if (!r) return;
      await call((k) => k.leave(r.id));
      lastState = null;
      close();
      await refresh();
      toDesk();
    }));
    panel.append(btns);
  }
  quitBtn.onclick = askQuit;
  masterBtn.onclick = async () => {
    const r = run();
    if (!r || !playing() || masterBtn.disabled) return;
    masterBtn.disabled = true;
    const d = await store().master(r.id);
    masterBtn.disabled = false;
    if (d.error) { game.toast(d.error === 'denied' || d.error === 'missing' ? '🗝️ ✕' : errText(d.error)); return; }
    game.sfx?.reveal?.();
    game.toast(`🗝️ ${d.k + 1}/${P()}`);
    if (view && view.kind !== 'end') close();
    refresh();
  };
  function toDesk() {
    const L = room()?.layout;
    if (L && game.me.root.position.z < L.walls[0] + 0.5) game.warp(L.out.x, L.out.z, 0);
  }
  // Out (Yozi 2026-12-11: "escaping could bring you back to the shop's lobby;
  // a shutter going up or a concert, each room to its own idea"): how a game
  // ends is the room's own. A room's part gives `finale(done)` and calls
  // done() when its scene is over; with none the result shows at once. The
  // press: the back door stands open, and walking through it brings you up
  // the back stair into the lobby, where the result waits. Nobody is left
  // downstairs: after half a minute the game walks you out.
  let leaving = null;
  let bustedFor = null;
  // A room whose game goes out to the street for a while (X.street; only the Moon of Seoul's van
  // pick-up, Yozi 2026-12-12): the game I walked out with. Every other room: leaving is giving up.
  let away = null; // { id, run }
  const endAway = (quit) => {
    const a = away;
    if (!a) return;
    away = null;
    X?.street?.end?.();
    if (quit) { store().leave(a.run).catch(() => {}); if (st) st = { ...st, run: null }; runId = null; game.toast('🏳️ ' + t('escape.quit.left')); }
  };
  function finale() {
    close();
    if (X) { if (X.finale) X.finale(() => { costume(false); if (inside() && run()?.state === 'clear') showResult(); }); else showResult(); return; }
    game.sfx?.door?.();
    game.toast('🚪 ' + t('escape.wayOut'));
    leaving = setTimeout(walkOut, 30000);
  }
  function walkOut() {
    if (!leaving) return;
    clearTimeout(leaving);
    leaving = null;
    const L = room()?.layout;
    if (!L || !inside()) return;
    close();
    const dark = el('div', 'esc-dark');
    document.body.append(dark);
    setTimeout(() => {
      if (inside()) { game.warp(L.back.x, L.back.z, 0); dress(); showResult(); }
      dark.classList.add('out');
      setTimeout(() => dark.remove(), 500);
    }, 450);
  }
  function showResult() {
    const res = run()?.result;
    view = { kind: 'end' };
    game.sfx?.cheer?.();
    game.me.play?.('cheer');
    frame('🎉 ' + t('escape.out'));
    const lines = [[null, t(tk('story'))]];
    if (st.local) lines.push(['note', localText()]);
    else if (res?.first) lines.push(['note', '📜 ' + t('escape.keepsake')]);
    endScreen(res || {}, lines, () => { close(); toDesk(); });
  }
  function showFail() {
    // A room's own way of losing first (X.busted(done): the Moon of Seoul's police), then the screen.
    if (X?.busted && !bustedFor) { bustedFor = run()?.id || 1; X.busted(() => { if (inside()) showFail(); bustedFor = null; }); return; }
    view = { kind: 'end' };
    game.sfx?.bump?.();
    frame('⌛ ' + t('escape.fail'));
    const own = t(tk('failText')); // (a room's own words for losing, where it has them)
    endScreen(null, [[null, own && own !== tk('failText') ? own : t('escape.failText')]], close);
    toDesk();
  }

  // What the button does where I stand ({ key, label, run }), or null.
  const near = (p, q, d = 2.1) => Math.hypot(p.x - q.x, p.z - q.z) < d;
  function action(p) {
    const b = room();
    if (!b || pending) return null;
    hintGlow(); // (the markers of a hint, kept and moved: this is asked every frame)
    const L = b.layout, r = run();
    if (near(p, L.desk, 3.4)) return { key: 'esc-desk', label: '🗝️ ' + t('escape.open'), run: () => { game.clerk?.ch.wave(); openDesk(); } };
    if (leaving && near(p, L.props.find((q) => q.id === 'backdoor'), 2.6)) return { key: 'esc-out', label: '🚪 ' + t('escape.wayOutGo'), run: walkOut };
    if (!X && r?.state === 'clear' && near(p, L.safe, 2.4)) return { key: 'esc-book', label: '📖 ' + t('escape.read'), run: showResult };
    if (!playing()) {
      if (near(p, { x: 0, z: L.walls[0] }, 2.2)) {
        // The door: the leader opens it (and the game starts), the others follow through it; each pays there.
        const mine = r && !r.quit && ((r.state === 'lobby' && r.leader) || (r.state === 'playing' && !r.paid));
        if (mine) return { key: 'esc-door-in', label: '🚪 ' + t('escape.doorOpen', { price: won(st.fee) }), run: () => pay(r.state === 'lobby' ? 'begin' : 'enter') };
        return { key: 'esc-door', label: '🔒 ' + t('escape.locked'), run: () => game.toast(t(r?.state === 'lobby' ? 'escape.waitLeader' : 'escape.lockedText')) };
      }
      return inspect(p, L);
    }
    if (p.z < L.walls[0] && near(p, { x: 0, z: L.walls[0] }, 1.5)) return { key: 'esc-exit', label: '🚪 ' + t('escape.exit'), run: askQuit }; // (the door shut behind me)
    if (X) return X.action?.(p, r, L) || (X.ownInspect ? null : inspect(p, L)); // (ownInspect: a room on two floors picks its own things)
    if (!unlocked(r) && p.z > L.walls[1] && near(p, { x: 0, z: L.walls[1] }, 2.2)) {
      return has(r.done, 2) ? { key: 'esc-unlock', label: '🗝️ ' + t('escape.useKey'), run: useKey }
        : { key: 'esc-door1', label: '🔒 ' + t('escape.locked'), run: () => game.toast(t('escape.needKey')) };
    }
    if (ready(r.done, 7) && r.step >= 3) for (const i of [0, 1]) if (near(p, L.levers[i], 1.9)) return { key: 'esc-lever' + i, label: '🕹️ ' + t('escape.lever'), run: () => showLever(i) };
    return inspect(p, L);
  }
  // Something to look at closely: the nearest one in reach.
  // A big thing (the press, a desk, a bookcase) is reached from anywhere
  // along its edge, not only near the point in its middle (Yozi 2026-12-10:
  // "the press can only be looked into from a little to the side"). Each
  // thing's footprint is the piece of furniture it stands in: the room's
  // collider at its point (walls and doors aside; a point may stand a step
  // in front of a cabinet), given to the one thing nearest that collider's
  // middle, so a box on a bench stays its own.
  let feetOf = null, feet = null;
  function footprints(L) {
    const list = game.interior?.colliders;
    if (feetOf === list) return feet;
    feetOf = list;
    feet = new Map();
    for (const c of list || []) {
      if (c.off || c.p?.length !== 4) continue;
      const xs = c.p.map((v) => v[0]), zs = c.p.map((v) => v[1]);
      const r = { x1: Math.min(...xs), x2: Math.max(...xs), z1: Math.min(...zs), z2: Math.max(...zs) };
      if (r.x2 - r.x1 > 3.7 || r.z2 - r.z1 > 3.7) continue; // (a wall)
      const big = Math.max(r.x2 - r.x1, r.z2 - r.z1) >= 1; // (a small thing is a prop's own only if the prop is on it)
      const off = (q) => Math.hypot(Math.max(r.x1 - q.x, 0, q.x - r.x2), Math.max(r.z1 - q.z, 0, q.z - r.z2));
      let best = null, bd = Infinity;
      for (const q of L.props) {
        if (off(q) > (big ? 0.9 : 0.35)) continue;
        const d = Math.hypot(q.x - (r.x1 + r.x2) / 2, q.z - (r.z1 + r.z2) / 2);
        if (d < bd) { bd = d; best = q; }
      }
      if (best && !(feet.get(best.id)?.off <= off(best))) feet.set(best.id, { ...r, off: off(best) }); // (of two, the one it stands nearer)
    }
    return feet;
  }
  const REACH = 1.7, EDGE = 1.1; // from a thing's point; from a big thing's edge
  // The room a spot is in: one of the layout's zones, else the stretch between
  // its walls across. Only what is in the room I stand in answers (Yozi
  // 2026-12-14: "the next room's things keep getting caught", through the wall).
  const roomAt = (L, x, z) => {
    if (!L.zones) return (L.walls || []).filter((w) => z < w).length;
    for (const k in L.zones) { const [x1, x2, z1, z2] = L.zones[k]; if (x >= x1 && x <= x2 && z >= Math.min(z1, z2) && z <= Math.max(z1, z2)) return k; }
    return null;
  };
  let roomsOf = null, roomOf = null;
  function inspect(p, L) {
    const f = footprints(L);
    if (roomsOf !== L) { roomsOf = L; roomOf = new Map(L.props.map((q) => [q, roomAt(L, q.x, q.z)])); }
    const mine = roomAt(L, p.x, p.z);
    let best = null, bd = REACH;
    for (const q of L.props) {
      const its = roomOf.get(q);
      if (mine != null && its != null && its !== mine) continue;
      let d = Math.hypot(p.x - q.x, p.z - q.z);
      const r = f.get(q.id);
      if (r) d = Math.min(d, Math.hypot(Math.max(r.x1 - p.x, 0, p.x - r.x2), Math.max(r.z1 - p.z, 0, p.z - r.z2)) + REACH - EDGE);
      if (d < bd) { bd = d; best = q; }
    }
    if (!best) return null;
    hintGlow();
    return { key: 'esc-prop-' + best.id + (glow.has(best.id) ? '-g' : ''), label: (glow.has(best.id) ? '✨ ' : '🔍 ') + t('escape.inspect'), run: () => showProp(best) };
  }

  // What another room's own part is given (createUi(api)), and what it gives
  // back, all optional but holds:
  //   holds(propId, run) → [nodes]      what looking into a thing shows (locks: api.lock)
  //   look(propId, run) → text | null   on looking in (async; e.g. api.act('find', ...)): a line to show
  //   bag(run, item) → true             draws the bag with item(icon, key, ...nodes); false: empty
  //   action(p, run, layout) → { key, label, run } | null   the button where I stand (doors, buttons)
  //   dress(built, run, { playing, now })   sets what the room shows (built.escape.set...)
  //   solved(k) → true                  its own word when puzzle k is done (else "✓ puz.k")
  //   models { propId: (root, s, fx) => ({ fit, y }) }, closeup(propId, run, playing) → { open, dial: k, doing: { label, done } }
  //   hintProps(k, level, run) → [propIds] that glow, reveal(k, answer) → node
  //   hintWhere(k, run) → the first step's line in the room's own words (optional)
  //   tune, rush                        music recipes (core/music.js)
  // Its words are escape.<room>.*: intro.name, intro.line, story, puz.<k>, hint.how.<k>, prop.<id>, item.<key>.
  // A tap in an open window that the rules refuse, and the room says nothing
  // of: the player is told, and the operator's error list gets it once a
  // visit. (Three pages on a light table would not turn, and nothing said
  // why: a player spent the whole game on them, 2026-12-22.)
  let said = 0;
  const unheardOf = new Set();
  function unheard(what, was) {
    const before = said, id = roomId;
    setTimeout(() => {
      if (said !== before || !playing() || view?.kind !== 'prop' || run().done !== was) return; // (a teammate's step came first: the next look shows it)
      game.toast('… ' + t('escape.notYet'));
      const k = id + ' ' + what;
      if (!unheardOf.has(k)) { unheardOf.add(k); game.problem?.(`escape: ${k} at ${view.q?.id} refused without a word, done ${was}`); }
    }, 80);
  }
  const roomApi = {
    el, button, hint, t, game, has,
    run, playing, state: () => st, layout: () => room()?.layout || null, built: room,
    ready: (k) => !!run() && open(run().done, k),
    lock, // ({ k, min, max, keys? }) → nodes: a number pad (or keys [[value, label, color]]) judged by the server
    // Any other move, judged by the room's own function on the server (escape_act_<room>) or rules.act offline.
    async act(what, arg = {}) {
      const r = run();
      if (!r) return { error: 'gone' };
      const d = await call((k) => k.act(r.id, what, arg));
      if (d.error && d.error !== 'stage' && d.error !== 'wait') oops(d.error);
      if (d.penalty_ms) game.toast('⏱ −' + clockText(d.penalty_ms));
      await refresh();
      if (d.status === 'stage' || d.error === 'stage') unheard(what, r.done);
      return d;
    },
    refresh, close, toast: (m) => { said += 1; game.toast(m); },
    now: () => Date.now() + offset, // (the server's clock)
    inspect: (p, ok) => { const L = room()?.layout; return L ? inspect(p, { ...L, props: L.props.filter(ok) }) : null; }, // (the nearest thing of those that pass)
    show: (q) => showProp(q), // (look into a thing that is not on the floor plan: { id, x, z })
    isOp: () => !!game.isOp?.(),
    redraw() { if (view?.kind === 'prop') drawProp(); else if (view?.kind === 'bag') showBag(); },
    typing(on) { if (view) view.typing = !!on; }, // (true: the panel is not redrawn under the player's hands)
    viewing: () => view?.q?.id || view?.kind || null,
    countdown, endCount, near, atMe: () => game.me.root.position,
    peers: () => game.peers?.() || [], // (my team, in the room: [{ name, x, z }])
  };
  return {
    get open() { return !panel.hidden; },
    get roomId() { return roomId; },
    get ready() { return !pending; },
    // (tests) play another room's part ({ rules, createUi }) in the room I stand in
    set testCloud(c) { testCloud = c; keeper = st = runId = null; unserved = false; },
    useRoom(id, mod) { roomId = id; addStrings(mod.strings); RULES = mod.rules; X = mod.createUi(roomApi); keeper = st = runId = null; unserved = false; closeup = closeupLoad = null; ESCAPE_ROOMS[id] ||= { store: '-', item: ESCAPE_ROOMS.press.item }; setDots(); return refresh(); },
    close,
    action,
    // Walking in: a game I left is still running (or its keepsake is due).
    enter() {
      lastState = null; lastDone = -1; netKey = null;
      clearTimeout(leaving); leaving = null;
      const sid = game.interior?.store?.id, id = Object.keys(ESCAPE_ROOMS).find((k) => ESCAPE_ROOMS[k].store === sid) || 'press';
      endAway(away && away.id !== id); // (back in from the street: the game goes on; into another room: that was giving up)
      if (id !== roomId) { roomId = id; RULES = X = keeper = st = runId = null; unserved = false; closeup = closeupLoad = null; }
      const go = () => { if (!inside() || roomId !== id) return; setDots(); dress(); refresh(); };
      const load = ESCAPE_ROOMS[id].load;
      // Until the room's own part (and its text) is here, nothing can be done in it:
      // a team made in that moment would be kept by the first room's rules.
      pending = !!load && !X;
      if (!pending) go();
      else load().then(async (m) => {
        const strings = typeof m.strings === 'function' ? await m.strings(getLanguage()) : m.strings;
        if (roomId !== id) return;
        addStrings(strings); RULES = m.rules; X = m.createUi(roomApi); keeper = null; pending = false;
        go();
      }).catch(() => { if (roomId === id) game.toast(errText('network')); });
    },
    // The shop's own Exit in a game: the same "give up?" as the door (true: asked).
    askQuit() { if (!playing() || X?.street?.out?.(run())) return false; askQuit(); return true; }, // (false: the door just opens)
    leave() {
      // Out of the shop some other way with a game on (a taxi, a friend's call): that is giving up.
      // The game does not follow me to the street or into another room (Yozi 2026-12-11: "I left
      // Hongdae mid-game, went to Seongsu, and the clock was still running and I was let in").
      if (playing() && X?.street?.out?.(run())) { away = { id: roomId, run: run().id }; X.street.begin(); } // (the room's own way out: the game comes along)
      else if (playing()) { const id = run().id; store().leave(id).catch(() => {}); st = { ...st, run: null }; runId = null; game.toast('🏳️ ' + t('escape.quit.left')); }
      close();
      hideBrief(); // (the card does not follow me out to the street)
      hideMemo();
      endSplash();
      endCount();
      closeup?.dispose();
      X?.leave?.(); // (what a room has put over the screen goes with me)
      tune(false);
      costume(false);
      hud.hidden = true;
      clearInterval(pollTimer); clearInterval(clockTimer);
      pollTimer = clockTimer = 0;
    },
    // Out on the street with a game (X.street): its own things to press, and its frame. Wandering off is giving up.
    get away() { return !!away; },
    streetAction(p) { return (away && X?.street?.action?.(p)) || null; },
    streetUpdate(dt, p) { if (away && X?.street?.update?.(dt, p) === 'far') endAway(true); },
    openDesk,
    // (tests)
    get closeup() { return closeup?.shown || null; },
    poke: () => !!closeup?.poke(),
    get marks() { return marks?.children.length || 0; },
    haul: () => !!closeup?.haul(), get count() { return countEl?.textContent || null; },
    turn: (i, dir) => !!closeup?.turn(i, dir), get dial() { return view?.dial ? view.dial.digits.join('') : null; }, get dialNear() { return !!closeup?.near; },
    get mq() { return (playing() && X?.mq) || null; }, // (what my team needs to know of me, in a room with its own picture)
    get net() { return netKey; }, setNet(k) { netKey = k; game.netRoom?.(k); }, // (tests: the team's own room)
    get splash() { return splashEl ? (splashEl.classList.contains('go') ? 'go' : splashEl.classList.contains('end') ? 'end' : 'title') : null; },
    get tune() { return game.music?.track?.id; },
    get worn() { return wornPatch; },
    get y() { return game.me.root.position.y; },
    blocked: (x, z) => !!game.interior?.collision?.blocked(x, z, 0.3), // (tests: the room's walls and shut doors)
    get feet() { const L = room()?.layout; return L ? Object.fromEntries([...footprints(L)].map(([id, r]) => [id, [r.x1, r.x2, r.z1, r.z2].map((v) => Math.round(v * 10) / 10)])) : null; },
    get state() { return st; },
    get layout() { return room()?.layout || null; },
    get viewing() { return view?.q?.id || view?.kind || null; },
    get ui() { return X; }, // (tests: the room's own part)
    refresh,
    showProp, pull,
    // The game's bag button: in a game it opens what the team has found
    // (true), not my own bag.
    bag() { if (!playing()) return false; if (view?.kind === 'bag') close(); else showBag(); return true; },
  };
}
