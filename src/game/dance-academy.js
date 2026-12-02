// Modu Dance Academy (모두 댄스 아카데미) in Hongdae: pay for a lesson, watch
// the teacher dance a move for two bars, then dance it yourself, tapping on
// each beat of the class music (the K-POP club playlist, the game's own
// songs: core/club-music.js). Six of eight on the beat and the move is
// yours; a missed lesson is tried again for free. A learned move can take a
// basic emote's place on the emote wheel (core/dance-slots.js).
// Rules and keepers: core/dance-lesson.js; the room: core/dance-hall.js;
// the server: supabase/095_dance.sql.
//
// Downloaded when you walk into the academy (or tap 💃 on the wheel).
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { newOpId } from '../core/wallet.js';
import { DANCE_IDS, DANCE_MOVES, DANCE_EMOJI, DANCE_BPM } from '../core/dance-moves.js';
import { danceSlots, setDanceSlot, learnedDances } from '../core/dance-slots.js';
import { DANCE_LEVEL, LESSON, LocalDance, SupabaseDance, judgeTap, beatState, lessonScore } from '../core/dance-lesson.js';

const STYLE = `
.dance-panel { z-index: 7; max-height: min(78vh, 640px); overflow-y: auto; overscroll-behavior: contain; }
.dance-panel h3 { margin: 0 36px 8px 0; }
.dance-level { margin: 10px 0 4px; font-size: 13px; font-weight: 800; color: #b0457c; }
.dance-row { display: grid; grid-template-columns: 40px 1fr auto; align-items: center; gap: 10px; width: 100%; padding: 9px 10px; margin: 4px 0; border-radius: 14px; background: #fff; border: 2px solid rgba(0, 0, 0, 0.06); text-align: left; font: inherit; }
.dance-row .em { font-size: 26px; text-align: center; }
.dance-row b { display: block; font-size: 15px; }
.dance-row small { color: var(--ink-soft); font-size: 12px; }
.dance-row .tag { font-size: 13px; font-weight: 800; color: #b0457c; white-space: nowrap; }
.dance-row.done { border-color: #2f8f6b; background: #e9f6ef; }
.dance-row.done .tag { color: #2f8f6b; }
.in-dance-lesson #action-btn, .in-dance-lesson #action-menu { visibility: hidden; }
.dance-lesson { position: absolute; left: 50%; transform: translateX(-50%); bottom: max(18px, calc(env(safe-area-inset-bottom) + 14px)); z-index: 8; display: grid; justify-items: center; gap: 8px; width: min(380px, calc(100vw - 32px)); padding: 14px 16px; border-radius: 22px; background: rgba(43, 39, 51, 0.94); color: #fff; text-align: center; }
.dance-lesson .msg { font-size: 16px; font-weight: 800; }
.dance-lesson .dots { display: flex; gap: 8px; }
.dance-lesson .dot { width: 18px; height: 18px; border-radius: 50%; background: rgba(255, 255, 255, 0.22); transition: transform 0.08s; }
.dance-lesson .dot.now { transform: scale(1.35); background: #fff07a; }
.dance-lesson .dot.hit { background: #6fe3a0; }
.dance-lesson .dot.miss { background: #ff6b81; }
.dance-lesson .tap { width: 96px; height: 96px; border-radius: 50%; font-size: 30px; font-weight: 900; background: #ff7ab8; color: #fff; box-shadow: 0 5px 0 #b0457c; touch-action: manipulation; }
.dance-lesson .tap.beat { transform: scale(1.08); }
.dance-lesson .tap:disabled { opacity: 0.45; }
.dance-lesson .row { display: flex; gap: 8px; }
.dance-slots { display: grid; grid-template-columns: repeat(auto-fill, minmax(52px, 1fr)); gap: 6px; margin: 6px 0 10px; }
.dance-slots button { height: 52px; border-radius: 14px; font-size: 24px; background: #fff; border: 2px solid rgba(0, 0, 0, 0.08); position: relative; }
.dance-slots button.on { border-color: #ff7ab8; background: #fff0f7; }
.dance-slots button small { position: absolute; right: 3px; bottom: 1px; font-size: 13px; }
`;

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const moveName = (m) => t('dance.move.' + m);

// game: { $, cloud, wallet, refreshWallet, toast, sfx, me, clerk (the
// teacher, inside), interior, pulse() (the music's { beat, phase } or null),
// emoteBasics (the wheel's basic emotes), stopMe() }.
export function createDanceAcademy(game) {
  if (!document.getElementById('dance-css')) {
    const s = el('style');
    s.id = 'dance-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const panel = el('div', 'sheet dance-panel');
  panel.hidden = true;
  const bar = el('div', 'dance-lesson');
  bar.hidden = true;
  const hud = document.getElementById('hud') || document.body;
  hud.append(panel, bar);

  let keeper = null, state = null, busy = false, lesson = null;
  const store = () => {
    const live = game.cloud?.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(keeper instanceof SupabaseDance)) keeper = new SupabaseDance(game.cloud, game.wallet);
    if (!live && !keeper) keeper = new LocalDance(game.wallet);
    return keeper;
  };
  const inside = () => game.interior?.store?.workshop === 'dance';
  const errText = (e) => t('dance.err.' + (['poor', 'owned', 'closed', 'signin', 'nosave', 'missing', 'unpaid'].includes(e) ? e : 'network'));

  async function load() {
    const r = await store().mine();
    if (!r.error) state = r;
    return r;
  }

  function frame(title, back) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('dance.close'));
    x.onclick = close;
    const kids = [x];
    if (back) { const b = el('button', 'chip', t('dance.back')); b.onclick = back; kids.push(b); }
    kids.push(el('h3', null, title));
    panel.replaceChildren(...kids);
    panel.hidden = false;
    panel.scrollTop = 0;
  }
  function close() { panel.hidden = true; }

  // The class list: three levels, each move with its price or ✓.
  async function open() {
    frame('💃 ' + t('dance.title'));
    panel.append(el('p', 'order-hint', t('dance.asking')));
    const r = await load();
    if (panel.hidden) return;
    frame('💃 ' + t('dance.title'));
    if (r.error) { panel.append(el('p', 'order-hint', errText(r.error))); return; }
    panel.append(el('p', 'order-hint', t('dance.intro')));
    if (!state.open) panel.append(el('p', 'order-hint', errText('closed')));
    for (const lv of [1, 2, 3]) {
      panel.append(el('div', 'dance-level', t('dance.level.' + lv)));
      for (const m of DANCE_IDS.filter((x) => DANCE_LEVEL[x] === lv)) {
        const mine = state.moves[m];
        const row = el('button', 'dance-row' + (mine?.passed ? ' done' : ''));
        const mid = el('span');
        mid.append(el('b', null, moveName(m)), el('small', null, t('dance.desc.' + m)));
        row.append(el('span', 'em', DANCE_EMOJI[m]), mid,
          el('span', 'tag', mine?.passed ? '✓ ' + t('dance.learned') : mine?.paid ? t('dance.again') : won(state.prices[m])));
        row.onclick = () => (mine?.passed ? slotPicker(m, open) : mine?.paid ? startLesson(m) : buy(m, row));
        panel.append(row);
      }
    }
    if (learnedDances().length) {
      const s = el('button', 'primary', '💃 ' + t('dance.wheel'));
      s.style.marginTop = '10px';
      s.onclick = () => slotsHome(open);
      panel.append(s);
    }
  }

  async function buy(m, row) {
    if (busy || !state?.open) return;
    const price = state.prices[m];
    const note = { k: 'ledger.dance', v: { move: moveName(m) } };
    if (price > game.wallet.coins) { game.toast(errText('poor')); return; }
    const k = store();
    // Asked like any payment: the server takes it (so not wallet.spend()).
    if (k.shared && game.wallet.askSpend && !game.wallet.askSpend(price, note)) return;
    busy = true;
    row?.classList.add('busy');
    const r = await k.buy(m, note, newOpId());
    busy = false;
    if (r.error) { if (r.error !== 'declined') game.toast(errText(r.error)); return; }
    game.refreshWallet?.();
    game.sfx?.pop?.();
    state.moves[m] = { paid: true, passed: false };
    startLesson(m);
  }

  // ---- The lesson ----
  const clock = () => game.pulse?.() || (() => { const s = performance.now() / 1000 * DANCE_BPM / 60; return { beat: Math.floor(s), phase: s % 1 }; })();
  const posNow = () => { const p = clock(); return p.beat + p.phase; };
  const moveAt = (m, from) => () => { const p = clock(); return DANCE_MOVES[m](p.phase, Math.max(0, p.beat - from)); };

  function startLesson(m) {
    if (!inside()) return;
    close();
    stopLesson();
    const spot = game.interior?.stations?.danceSpot;
    if (spot) {
      game.stopMe?.();
      game.me.root.position.set(spot.x, 0, spot.z);
      game.me.root.rotation.y = Math.PI; // facing the mirrors and the teacher
    }
    const start = Math.ceil(posNow()) + 1; // the next whole beat, and one to get ready
    const turn = start + LESSON.WATCH;
    const end = turn + LESSON.TURN;
    lesson = { m, start, turn, end, hits: new Set(), off: 0, raf: 0, dots: [] };
    const teacher = game.clerk;
    teacher?.ch.playMoves(moveAt(m, start), 60);
    bar.replaceChildren();
    const msg = el('div', 'msg', t('dance.watch', { move: moveName(m) }));
    const dots = el('div', 'dots');
    for (let i = 0; i < LESSON.TURN; i++) { const d = el('span', 'dot'); dots.append(d); lesson.dots.push(d); }
    const tap = el('button', 'tap', DANCE_EMOJI[m]);
    tap.disabled = true;
    const quit = el('button', 'chip', t('dance.stop'));
    quit.onclick = () => { stopLesson(); open(); };
    const tapNow = (e) => {
      e?.preventDefault?.();
      if (!lesson) return;
      const pos = posNow();
      const i = judgeTap(pos, lesson.turn);
      if (i >= 0 && !lesson.hits.has(i)) { lesson.hits.add(i); game.sfx?.pop?.(); }
      else if (pos >= lesson.turn - LESSON.WINDOW && pos <= lesson.end) lesson.off++; // off the beat (or twice on one): tapping non-stop doesn't pass
    };
    tap.addEventListener('pointerdown', tapNow);
    // Space taps too (and doesn't reach the game's own Space: talk to the teacher).
    lesson.key = (e) => { if (e.code === 'Space' || e.key === ' ') { e.stopImmediatePropagation(); if (!e.repeat) tapNow(e); } };
    addEventListener('keydown', lesson.key, true);
    document.body.classList.add('in-dance-lesson');
    bar.append(msg, dots, tap, quit);
    bar.hidden = false;
    Object.assign(lesson, { msg, tap });
    const step = () => {
      if (!lesson) return;
      if (!inside()) { stopLesson(); return; }
      const pos = posNow();
      const L = lesson;
      if (pos >= L.turn - 1 && !L.mine) { // one beat early: your turn is coming
        L.mine = true;
        game.me.playMoves(moveAt(m, L.turn), (LESSON.TURN + 2) * 60 / DANCE_BPM + 4);
        L.msg.textContent = t('dance.yours');
        L.tap.disabled = false;
      }
      const b = Math.round(pos) - L.turn;
      L.tap.classList.toggle('beat', pos >= L.turn - 0.5 && (pos % 1 < 0.15 || pos % 1 > 0.9));
      L.dots.forEach((d, i) => {
        const s = pos >= L.turn - 0.5 ? beatState(i, L.hits, pos, L.turn) : null;
        d.className = 'dot' + (s ? ' ' + s : i === b && pos >= L.turn - 0.5 ? ' now' : '');
      });
      if (pos >= L.end + LESSON.WINDOW) { finish(); return; }
      L.raf = requestAnimationFrame(step);
    };
    lesson.raf = requestAnimationFrame(step);
  }

  async function finish() {
    const L = lesson;
    if (!L) return;
    cancelAnimationFrame(L.raf);
    removeEventListener('keydown', L.key, true);
    L.tap.disabled = true;
    const n = lessonScore(L.hits.size, L.off);
    if (n < LESSON.PASS) {
      L.msg.textContent = t('dance.fail', { n, total: LESSON.TURN, need: LESSON.PASS });
      const again = el('button', 'primary', t('dance.again'));
      again.onclick = () => startLesson(L.m);
      L.tap.replaceWith(again);
      game.me.play?.('shrug');
      return;
    }
    L.msg.textContent = t('dance.passing');
    const r = await store().pass(L.m);
    if (lesson !== L) return;
    if (r.error) {
      L.msg.textContent = errText(r.error);
      const again = el('button', 'primary', t('dance.retrySave'));
      again.onclick = () => { lesson = L; finish(); };
      L.tap.replaceWith(again);
      return;
    }
    if (state) state.moves[L.m] = { paid: true, passed: true };
    game.me.play?.('cheer');
    game.sfx?.pop?.();
    game.toast(t('dance.pass', { move: moveName(L.m) }));
    stopLesson();
    slotPicker(L.m, open);
  }

  function stopLesson() {
    if (!lesson) return;
    cancelAnimationFrame(lesson.raf);
    removeEventListener('keydown', lesson.key, true);
    document.body.classList.remove('in-dance-lesson');
    game.clerk?.ch.playMoves(null);
    game.me.playMoves(null);
    lesson = null;
    bar.hidden = true;
  }

  // ---- The emote wheel's slots ----
  // Where move m goes on the wheel: tap a basic emote to swap it for m (or
  // tap the one it is on to give that emote back).
  function slotPicker(m, back) {
    frame(DANCE_EMOJI[m] + ' ' + moveName(m), back);
    panel.append(el('p', 'order-hint', t('dance.slotIntro', { move: moveName(m) })));
    const slots = danceSlots();
    const grid = el('div', 'dance-slots');
    for (const em of game.emoteBasics || []) {
      const cur = slots[em.id];
      const b = el('button', cur === m ? 'on' : '');
      b.textContent = cur ? DANCE_EMOJI[cur] : em.emoji;
      if (cur) b.append(el('small', null, em.emoji));
      b.setAttribute('aria-label', em.id);
      b.onclick = () => { setDanceSlot(em.id, cur === m ? null : m); game.sfx?.pop?.(); slotPicker(m, back); };
      grid.append(b);
    }
    panel.append(grid);
    const where = Object.keys(slots).find((k) => slots[k] === m);
    const basic = (game.emoteBasics || []).find((e) => e.id === where);
    panel.append(el('p', 'order-hint', basic ? t('dance.slotOn', { emoji: basic.emoji }) : t('dance.slotOff')));
    const tryIt = el('button', 'primary', '▶ ' + t('dance.try'));
    tryIt.onclick = () => { close(); game.me.dance(m); game.net?.sendEmote?.('dn-' + m); };
    panel.append(tryIt);
  }
  // Every learned move and where it is (the 💃 petal on the wheel).
  function slotsHome(back) {
    frame('💃 ' + t('dance.wheel'), back);
    const mine = learnedDances();
    if (!mine.length) { panel.append(el('p', 'order-hint', t('dance.none'))); return; }
    panel.append(el('p', 'order-hint', t('dance.wheelIntro')));
    const slots = danceSlots();
    for (const m of DANCE_IDS.filter((x) => mine.includes(x))) {
      const where = Object.keys(slots).find((k) => slots[k] === m);
      const basic = (game.emoteBasics || []).find((e) => e.id === where);
      const row = el('button', 'dance-row done');
      row.append(el('span', 'em', DANCE_EMOJI[m]), el('b', null, moveName(m)), el('span', 'tag', basic ? '⇄ ' + basic.emoji : '—'));
      row.onclick = () => slotPicker(m, () => slotsHome(back));
      panel.append(row);
    }
  }

  return {
    get open() { return !panel.hidden || !!lesson; },
    close() { close(); stopLesson(); },
    // Walking in: the class is dancing, the teacher too; my moves from the server.
    enter() { game.clerk?.ch.activity('kpop'); load().catch(() => {}); },
    leave() { close(); stopLesson(); },
    openDesk: open,
    openSlots: () => slotsHome(null),
    // (tests) where the music is, in beats, and the lesson's turn
    beatPos: posNow,
    get lesson() { return lesson && { turn: lesson.turn, end: lesson.end, hits: lesson.hits.size, off: lesson.off }; },
  };
}
