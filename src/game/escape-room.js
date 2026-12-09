// Escape rooms (방탈출): the Euljiro basement, a closed print shop. Make a
// team at the front desk (one to four; friends walk in and join), go down
// and get out in 20 minutes: read the type case, lay the colour plates over
// each other, pull the two levers together, open the safe with the proof
// sheets' arrows. A team's clues are dealt out between its members: each
// sees only their own pieces, so they tell each other in chat.
// Rules and where a game is kept: core/escape-rules.js (signed in, the
// server makes the answers and judges every try: supabase/116_escape.sql);
// the room: core/escape-press.js.
//
// Downloaded when you walk into the escape café.
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { newOpId } from '../core/wallet.js';
import { ESCAPE_ROOMS, INK_COLOR, DIRS, PLATE_COLOR, LOCK_STAGES, LocalEscape, SupabaseEscape, clockText } from '../core/escape-rules.js';

const ROOM = 'press';
const POLL_MS = 2500;

const STYLE = `
.esc-panel { z-index: 7; max-height: min(80vh, 660px); overflow-y: auto; overscroll-behavior: contain; }
.esc-panel h3 { margin: 0 36px 8px 0; }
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
.esc-hud .dots { display: flex; gap: 5px; }
.esc-hud .dots i { width: 10px; height: 10px; border-radius: 50%; background: rgba(255, 255, 255, 0.25); }
.esc-hud .dots i.done { background: #3fd07a; }
.esc-hud .dots i.now { background: #f5c518; }
.esc-hud button { padding: 6px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.14); color: #fff; font: inherit; font-size: 14px; }
.esc-clue { display: flex; justify-content: center; gap: 10px; margin: 12px 0; flex-wrap: wrap; }
.esc-type { position: relative; width: 62px; height: 78px; border-radius: 8px; background: linear-gradient(160deg, #c3c8ce, #868c94); box-shadow: inset 0 0 0 3px #6d737b, 0 3px 0 #4b5057; display: grid; place-items: center; font-size: 44px; font-weight: 900; color: #2a2d31; }
.esc-type b { display: block; transform: scaleX(-1); }
.esc-type i { position: absolute; top: 6px; right: 6px; width: 14px; height: 14px; border-radius: 50%; box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.25); }
.esc-dark { background: #3a3d42 !important; color: #8d939b !important; box-shadow: inset 0 0 0 3px #2a2d31 !important; font-size: 26px !important; }
.esc-ink { width: 40px; height: 40px; border-radius: 50%; box-shadow: inset 0 -4px 0 rgba(0, 0, 0, 0.18); }
.esc-arrow { align-self: center; color: var(--ink-soft); font-weight: 900; }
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
  const clock = el('span', 'clock'), dots = el('span', 'dots'), hintBtn = el('button', null, '💡'), quitBtn = el('button', null, '🏳️');
  for (let i = 0; i < 4; i++) dots.append(el('i'));
  hud.append(clock, dots, hintBtn, quitBtn);
  const root = document.getElementById('hud') || document.body;
  root.append(panel, hud);

  let keeper = null, st = null, runId = null, offset = 0, busy = false;
  let pollTimer = 0, clockTimer = 0, view = null, deskSig = '', lastStage = -1, lastState = null, quitAsk = 0;
  const pulled = [0, 0]; // (my own pulls, shown at once)
  const seen = new Set(); // (things looked at closely this visit)
  const store = () => {
    const live = game.cloud?.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(keeper instanceof SupabaseEscape)) keeper = new SupabaseEscape(game.cloud, game.wallet);
    if (!live && !keeper) keeper = new LocalEscape(game.wallet);
    return keeper;
  };
  const inside = () => game.interior?.store?.workshop === 'escape';
  const room = () => (inside() ? game.interior.escape : null);
  const run = () => st?.run || null;
  const playing = () => run()?.state === 'playing' && run().paid && !run().quit;
  const errText = (e) => t('escape.err.' + (['poor', 'closed', 'signin', 'nosave', 'missing', 'busy', 'full', 'gone', 'leader', 'none'].includes(e) ? e : 'network'));
  const oops = (e) => { if (e !== 'skip') game.toast(errText(e)); };
  const leftMs = () => (run() ? run().ends_at - (Date.now() + offset) : 0);
  const note = { k: 'ledger.escape' };

  function frame(title) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('escape.close'));
    x.onclick = close;
    panel.replaceChildren(x, el('h3', null, title));
    panel.hidden = false;
    panel.scrollTop = 0;
  }
  function close() { panel.hidden = true; view = null; }
  const hint = (text) => el('p', 'order-hint', text);
  function button(cls, text, fn) {
    const b = el('button', cls, text);
    b.onclick = fn;
    return b;
  }

  // What the room shows: doors [down, press room, store room], levers, safe.
  function dress() {
    const r = run(), b = room();
    if (!b) return;
    const now = Date.now();
    if (r?.state === 'clear') b.set({ open: [true, true, true], levers: [true, true], power: true, safe: true });
    else if (playing()) b.set({ open: [true, r.stage >= 1, r.stage >= 3], levers: r.stage >= 3 ? [true, true] : [0, 1].map((i) => !!r.levers?.[i] || now - pulled[i] < 3000), power: r.stage >= 2, safe: false });
    else b.set({ open: [false, false, false], levers: [false, false], power: false, safe: false });
  }
  function drawHud() {
    const on = playing();
    hud.hidden = !on;
    if (!on) return;
    const ms = leftMs(), r = run();
    clock.textContent = '⏱ ' + clockText(ms);
    clock.classList.toggle('low', ms < 120000);
    [...dots.children].forEach((d, i) => { d.className = i < r.stage ? 'done' : i === r.stage ? 'now' : ''; });
    hintBtn.textContent = `💡 ${r.hint_max - r.hints}`;
  }

  // The newest word from the keeper: the room, the clock, what just changed.
  function apply(next) {
    if (next.error) return;
    st = next;
    if (next.now) offset = next.now - Date.now();
    const r = run();
    if (r) runId = r.id;
    const item = ESCAPE_ROOMS[ROOM].item;
    if (st.cleared && !game.has(item) && game.give(item)) game.toast('📜 ' + t('escape.keepsake'));
    dress();
    drawHud();
    const state = r?.state || null;
    if (r && playing() && lastStage >= 0 && r.stage > lastStage && lastState === 'playing') {
      game.sfx?.door?.();
      game.toast(t('escape.stage.' + r.stage));
      if (view?.stage != null && view.stage !== r.stage) close();
    }
    if (state !== lastState) {
      if (state === 'clear' && lastState === 'playing') showResult();
      else if (state === 'fail' && lastState === 'playing') showFail();
      else if (state === 'void') { runId = null; if (view?.kind === 'desk') openDesk(); }
      else if (state === 'playing' && lastState === 'lobby' && !r.paid) game.toast(t('escape.started'));
    }
    const sig = JSON.stringify([st.open, st.fee, st.lobbies, st.cleared, r && [r.state, r.names, r.paid, r.leader, r.quit]]);
    if (view?.kind === 'desk' && sig !== deskSig) drawDesk();
    deskSig = sig;
    lastStage = r ? r.stage : -1;
    lastState = state;
    schedule();
  }
  async function refresh() {
    if (!inside()) return;
    apply(await store().state(ROOM, runId));
  }
  function schedule() {
    const want = inside() && (run()?.state === 'lobby' || run()?.state === 'playing' || view?.kind === 'desk');
    if (want && !pollTimer) pollTimer = setInterval(() => { if (!busy) refresh(); }, POLL_MS);
    if (!want && pollTimer) { clearInterval(pollTimer); pollTimer = 0; }
    if (playing() && !clockTimer) clockTimer = setInterval(() => { drawHud(); dress(); if (leftMs() < -1500 && !busy) refresh(); }, 250);
    if (!playing() && clockTimer) { clearInterval(clockTimer); clockTimer = 0; }
  }
  async function call(fn) {
    if (busy) return { error: 'skip' };
    busy = true;
    const r = await fn(store());
    busy = false;
    return r;
  }

  // --- The front desk ------------------------------------------------------
  function openDesk() {
    view = { kind: 'desk' };
    frame('🗝️ ' + t('escape.title'));
    panel.append(hint(t('escape.asking')));
    schedule();
    deskSig = '';
    refresh().then(() => { if (view?.kind === 'desk') drawDesk(); });
  }
  function drawDesk() {
    if (!st) return;
    frame('🗝️ ' + t('escape.title'));
    const r = run();
    if (!st.open && !game.isOp?.()) { panel.append(hint(t('escape.soon'))); return; }
    const facts = el('div', 'esc-facts');
    facts.append(el('span', null, '👥 1–4'), el('span', null, '⏱ ' + t('escape.mins', { n: st.mins })), el('span', null, '💰 ' + won(st.fee)));
    if (st.best_ms != null) facts.append(el('span', null, '🏁 ' + clockText(st.best_ms)));
    if (st.cleared) facts.append(el('span', null, '📜 ✓'));
    if (!r || r.state === 'clear' || r.state === 'fail' || r.state === 'void') {
      panel.append(hint(t('escape.intro')), facts);
      if (st.local) panel.append(hint(t('escape.local')));
      for (const l of st.lobbies || []) {
        const row = button('esc-lobby', '👥 ' + t('escape.teamOf', { name: l.leader }), async () => {
          const d = await call((k) => k.join(l.id));
          if (d.error) oops(d.error);
          else { runId = d.run; game.sfx?.pop?.(); }
          refresh();
        });
        row.append(el('small', null, `${l.n}/4 · ${t('escape.join')}`));
        panel.append(row);
      }
      const btns = el('div', 'esc-btns');
      btns.append(button('primary', '➕ ' + t('escape.make'), async () => {
        const d = await call((k) => k.open(ROOM));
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
      if (r.leader) btns.append(button('primary', '▶ ' + t('escape.start', { price: won(st.fee) }), () => pay('begin')));
      else panel.append(hint(t('escape.waitLeader')));
      btns.append(button('chip', t('escape.leave'), async () => { await call((k) => k.leave(r.id)); runId = null; refresh(); }));
    } else if (r.state === 'playing' && !r.paid && !r.quit) {
      panel.append(hint(t('escape.started')), facts, team);
      btns.append(button('primary', '⬇ ' + t('escape.goDown', { price: won(st.fee) }), () => pay('enter')));
    } else {
      panel.append(hint(t('escape.playing')), team);
    }
    panel.append(btns);
  }
  // The price: asked like any payment, taken by the server (so not wallet.spend()).
  async function pay(how) {
    const r = run();
    if (!r || busy) return;
    if (st.fee > game.wallet.coins) { game.toast(errText('poor')); return; }
    const k = store();
    if (k.shared && game.wallet.askSpend && !game.wallet.askSpend(st.fee, note)) return;
    const d = await call((kk) => kk[how](newOpId(), r.id, note));
    if (d.error) { game.toast(d.error === 'poor' && d.who ? t('escape.err.poorWho', { name: d.who }) : errText(d.error)); refresh(); return; }
    game.refreshWallet?.();
    game.sfx?.door?.();
    close();
    lastState = 'playing'; lastStage = 0; // (the first look at the game is no "next room" news)
    await refresh();
    game.toast(t('escape.go'));
  }

  // --- Clues ---------------------------------------------------------------
  const dark = (cls) => el('div', cls + ' esc-dark', '🔦');
  function grid(mask, color, big) {
    const g = el('div', 'esc-grid' + (big ? ' big' : ''));
    for (let i = 0; i < 9; i++) { const c = el('i'); if ((mask >> i) & 1) c.style.background = color; g.append(c); }
    return g;
  }
  function showClue(kind) {
    const r = run(), c = r?.clue;
    if (!c) return;
    view = { kind, stage: r.stage };
    const row = el('div', 'esc-clue');
    let some = true;
    if (kind === 'types') {
      frame('🔍 ' + t('escape.look.types'));
      some = c.types.some(Boolean);
      for (const x of c.types) {
        if (!x) { row.append(dark('esc-type')); continue; }
        const d = el('div', 'esc-type');
        const ink = el('i');
        ink.style.background = INK_COLOR[x.ink];
        d.append(el('b', null, String(x.digit)), ink);
        row.append(d);
      }
      panel.append(row, hint(t('escape.say.types')));
    } else if (kind === 'order') {
      frame('🔍 ' + t('escape.look.order'));
      some = !!c.order;
      if (c.order) c.order.forEach((ink, i) => {
        if (i) row.append(el('span', 'esc-arrow', '▶'));
        const d = el('div', 'esc-ink');
        d.style.background = INK_COLOR[ink];
        row.append(d);
      });
      else row.append(dark('esc-type'));
      panel.append(row, hint(t('escape.say.order')));
    } else if (kind === 'plates') {
      frame('🔍 ' + t('escape.look.plates'));
      const mine = c.plates.map((m, i) => [m, i]).filter(([m]) => m != null);
      some = mine.length > 0;
      c.plates.forEach((m, i) => row.append(m == null ? dark('esc-type') : grid(m, PLATE_COLOR[i])));
      panel.append(row);
      if (mine.length > 1) { // the plates I can see, laid over each other
        const stack = el('div', 'esc-stack');
        for (const [m, i] of mine) stack.append(grid(m, PLATE_COLOR[i]));
        const r2 = el('div', 'esc-clue');
        r2.append(stack);
        panel.append(r2);
      }
      panel.append(hint(t('escape.say.plates')));
    } else if (kind === 'sheets') {
      frame('🔍 ' + t('escape.look.sheets'));
      some = c.sheets.some(Boolean);
      for (const x of c.sheets) {
        if (!x) { row.append(dark('esc-sheet')); continue; }
        const d = el('div', 'esc-sheet', DIRS[x.dir]);
        d.append(el('small', null, 'p.' + x.page));
        row.append(d);
      }
      panel.append(row, hint(t('escape.say.sheets')));
    }
    if (r.n > 1) panel.append(hint('🔦 ' + t(some ? 'escape.lampSome' : 'escape.lampNone')));
  }

  // --- Locks ---------------------------------------------------------------
  async function send(answer, read, reset) {
    const r = run();
    if (!r || busy) return;
    const d = await call((k) => k.tryLock(r.id, answer));
    if (d.error === 'wait') { game.toast(t('escape.wait', { n: Math.ceil((d.wait_ms || 1000) / 1000) })); return; }
    if (d.error) { oops(d.error); refresh(); return; }
    if (d.right) { game.sfx?.reveal?.(); close(); refresh(); return; }
    game.sfx?.bump?.();
    read.classList.remove('bad');
    void read.offsetWidth;
    read.classList.add('bad');
    reset();
    game.toast(t('escape.wrong', { n: Math.ceil((d.wait_ms || 1000) / 1000) }));
  }
  function showLock(stage) {
    view = { kind: 'lock', stage };
    const read = el('div', 'esc-read');
    const ok = el('button', 'primary', t('escape.ok'));
    if (stage === 0 || stage === 3) {
      const max = stage === 0 ? 4 : 5;
      let typed = [];
      frame('🔒 ' + t(stage === 0 ? 'escape.lock.code' : 'escape.lock.safe'));
      const draw = () => { read.textContent = stage === 0 ? typed.join('').padEnd(max, '·') : typed.map((d) => DIRS[d]).join('') || '·'; ok.disabled = typed.length !== max; };
      const keys = el('div', 'esc-keys' + (stage === 3 ? ' dirs' : ''));
      const press = (v) => { if (typed.length < max) { typed.push(v); game.sfx?.tock?.(); draw(); } };
      if (stage === 0) for (const v of [1, 2, 3, 4, 5, 6, 7, 8, 9]) keys.append(button(null, String(v), () => press(v)));
      else for (const v of [3, 0, 2, 1]) keys.append(button(null, DIRS[v], () => press(v)));
      const back = button(null, '⌫', () => { typed.pop(); draw(); });
      if (stage === 0) keys.append(back, button(null, '0', () => press(0)));
      ok.onclick = () => send(typed.join(''), read, () => { typed = []; draw(); });
      const btns = el('div', 'esc-btns');
      if (stage === 3) btns.append(back);
      btns.append(ok);
      panel.append(read, keys, btns);
      draw();
    } else {
      let mask = 0;
      frame('🔒 ' + t('escape.lock.pad'));
      const g = el('div', 'esc-grid big');
      for (let i = 0; i < 9; i++) {
        const b = el('button');
        b.onclick = () => { mask ^= 1 << i; b.classList.toggle('on'); game.sfx?.tock?.(); };
        g.append(b);
      }
      ok.onclick = () => send(String(mask), g, () => { mask = 0; for (const b of g.children) b.classList.remove('on'); });
      const row = el('div', 'esc-clue'), btns = el('div', 'esc-btns');
      row.append(g);
      btns.append(ok);
      panel.append(hint(t('escape.padHow')), row, btns);
    }
  }
  async function pull(i) {
    const r = run();
    if (!r || busy) return;
    pulled[i] = Date.now();
    game.sfx?.tock?.();
    dress();
    const d = await call((k) => k.lever(r.id, i));
    if (d.error) { if (d.error !== 'stage') oops(d.error); refresh(); return; }
    if (d.open) { refresh(); return; }
    game.toast(t(d.two ? 'escape.leverTeam' : 'escape.leverSolo', { n: Math.round((d.ms || 3000) / 1000) }));
  }

  // --- Hints, giving up, the end -------------------------------------------
  hintBtn.onclick = async () => {
    const r = run();
    if (!r || busy) return;
    if (!r.hinted?.includes(r.stage) && r.hints >= r.hint_max) { game.toast(errText('none')); return; }
    const d = await call((k) => k.hint(r.id));
    if (d.error) { oops(d.error); return; }
    view = { kind: 'hint', stage: d.stage };
    frame('💡 ' + t('escape.hint'));
    panel.append(hint(t('escape.hint.' + d.stage)), hint(t('escape.hintCost')));
    refresh();
  };
  quitBtn.onclick = async () => {
    const r = run();
    if (!r) return;
    if (Date.now() - quitAsk > 4000) { quitAsk = Date.now(); game.toast(t('escape.quitAsk')); return; }
    await call((k) => k.leave(r.id));
    lastState = null;
    close();
    await refresh();
    toDesk();
  };
  function toDesk() {
    const L = room()?.layout;
    if (L && game.me.root.position.z < L.walls[0] + 0.5) game.warp(L.out.x, L.out.z, 0);
  }
  function showResult() {
    const res = run()?.result;
    view = { kind: 'end' };
    game.sfx?.cheer?.();
    game.me.play?.('cheer');
    frame('🎉 ' + t('escape.out'));
    panel.append(el('div', 'esc-stars', '★'.repeat(res?.stars || 1) + '☆'.repeat(3 - (res?.stars || 1))));
    const facts = el('div', 'esc-facts');
    facts.append(el('span', null, '⏱ ' + clockText(res?.ms ?? 0)), el('span', null, '👥 ' + (res?.team || 1)), el('span', null, '💡 ' + (res?.hints || 0)));
    panel.append(facts, el('p', 'esc-story', t('escape.story')));
    if (st.local) panel.append(hint(t('escape.local')));
    else if (res?.first) panel.append(hint('📜 ' + t('escape.keepsake')));
    const btns = el('div', 'esc-btns');
    btns.append(button('primary', '🚪 ' + t('escape.toDesk'), () => { close(); toDesk(); }));
    panel.append(btns);
  }
  function showFail() {
    view = { kind: 'end' };
    game.sfx?.bump?.();
    frame('⌛ ' + t('escape.fail'));
    panel.append(hint(t('escape.failText')));
    const btns = el('div', 'esc-btns');
    btns.append(button('primary', '🚪 ' + t('escape.toDesk'), close));
    panel.append(btns);
    toDesk();
  }

  // What the button does where I stand ({ key, label, run }), or null.
  const near = (p, q, d = 2.1) => Math.hypot(p.x - q.x, p.z - q.z) < d;
  function action(p) {
    const b = room();
    if (!b) return null;
    const L = b.layout, r = run();
    if (near(p, L.desk, 3.4)) return { key: 'esc-desk', label: '🗝️ ' + t('escape.open'), run: () => { game.clerk?.ch.wave(); openDesk(); } };
    if (r?.state === 'clear' && near(p, L.safe, 2.4)) return { key: 'esc-book', label: '📖 ' + t('escape.read'), run: showResult };
    if (!playing()) {
      if (near(p, { x: 0, z: L.walls[0] }, 2.2)) return { key: 'esc-door', label: '🔒 ' + t('escape.locked'), run: () => game.toast(t('escape.lockedText')) };
      return inspect(p, L);
    }
    const look = (kind) => ({ key: 'esc-' + kind, label: '🔍 ' + t('escape.inspect'), run: () => showClue(kind) });
    const lock = (stage, name) => ({ key: 'esc-lock' + stage, label: '🔒 ' + t('escape.lock.' + name), run: () => showLock(stage) });
    if (r.stage === 0) {
      if (near(p, L.types)) return look('types');
      if (near(p, L.order)) return look('order');
      if (near(p, L.keypad)) return lock(0, 'code');
    } else if (r.stage === 1) {
      if (near(p, L.plates)) return look('plates');
      if (near(p, L.pad)) return lock(1, 'pad');
    } else if (r.stage === 2) {
      for (const i of [0, 1]) if (near(p, L.levers[i], 1.9)) return { key: 'esc-lever' + i, label: '🕹️ ' + t('escape.lever'), run: () => pull(i) };
    } else if (r.stage === 3) {
      if (near(p, L.safe, 2.4)) return lock(3, 'safe');
      if (near(p, L.sheets, 2.6)) return look('sheets');
    }
    return inspect(p, L);
  }
  // Something to look at closely: the nearest one in reach.
  function inspect(p, L) {
    let best = null, bd = 1.7;
    for (const q of L.props) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; best = q; } }
    return best && { key: 'esc-prop-' + best.id, label: '🔍 ' + t('escape.inspect'), run: () => showProp(best, L) };
  }
  function showProp(q, L) {
    view = { kind: 'prop' };
    seen.add(q.id);
    game.sfx?.pop?.();
    frame('🔍 ' + t('escape.inspect'));
    const facts = el('div', 'esc-facts');
    facts.append(el('span', null, `🔍 ${seen.size}/${L.props.length}`));
    panel.append(el('p', 'esc-story', t('escape.prop.' + q.id)), facts);
  }

  return {
    get open() { return !panel.hidden; },
    close,
    action,
    // Walking in: a game I left is still running (or its keepsake is due).
    enter() { lastState = null; lastStage = -1; dress(); refresh(); },
    leave() {
      close();
      hud.hidden = true;
      clearInterval(pollTimer); clearInterval(clockTimer);
      pollTimer = clockTimer = 0;
    },
    openDesk,
    // (tests)
    get state() { return st; },
    get layout() { return room()?.layout || null; },
    refresh,
    showClue, showLock, pull,
    LOCK_STAGES,
  };
}
