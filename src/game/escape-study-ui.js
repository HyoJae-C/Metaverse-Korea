// 「금비밀 박사의 비밀서재」's screens: what looking into each thing shows
// and lets you do, the bag and the hand, the books that take you in, the
// buttons where you stand (a page's edge, a crease of the atlas), what the
// house shows, and the story scenes when it answers (escape-study-cut.js).
// The frame (game/escape-room.js) gives api (see roomApi there); the rules:
// core/escape-study-rules.js. Loaded on walking in.
//
// A picked thing is never used by itself: it is taken from the bag into the
// hand and used on a thing (Yozi 2026-12-12). A thing that is shut says only
// what is seen; the 💡 button gives the way.
import { STUDY_MODELS } from './escape-study-models.js';
import { playCut } from './escape-study-cut.js';
import {
  ROWS, COLS, PIN_HEX, GLOBE_STEPS, SPINES, SPINE_HEX, KEYS, KEY_ICON, MARK_ICON, PAGES, SHELVES, SHELF_STEPS,
  LEVELS, SPOTS, MINIS, CRATE, SHEETS,
} from '../core/escape-study-rules.js';

const CSS = `
.sd-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 8px 0; align-items: center; }
.sd-card { background: #f6ecd2; color: #3b2a1b; border-radius: 8px; padding: 10px 12px; box-shadow: 0 1px 5px rgba(0,0,0,.25); text-align: center; font-family: Georgia, 'Noto Serif KR', serif; }
.sd-photo { background: #d9d4c8; filter: grayscale(1); border: 6px solid #fff; border-radius: 2px; }
.sd-grid { display: grid; gap: 3px; justify-content: center; margin: 8px auto; padding: 8px; background: #4a2e1a; border-radius: 6px; width: max-content; max-width: 100%; }
.sd-spine { width: 30px; height: 44px; border-radius: 3px; border: 0; display: grid; place-items: center; font-size: 15px; color: #f6ecd2; cursor: pointer; box-shadow: inset -3px 0 0 rgba(0,0,0,.2), inset 0 6px 0 rgba(255,255,255,.12); padding: 0; }
.sd-spine.gone { background: #2a1a0e !important; box-shadow: none; }
.sd-spine.big { width: 40px; height: 70px; }
.sd-spine.on { outline: 3px solid #ffd98a; transform: translateY(-6px); }
.sd-dot { width: 30px; height: 30px; border-radius: 50%; display: inline-grid; place-items: center; border: 2px solid rgba(0,0,0,.25); font-size: 15px; }
.sd-big { font-size: 38px; text-align: center; font-weight: 800; line-height: 1.2; }
.sd-globe { display: flex; align-items: flex-end; justify-content: center; gap: 0; height: 74px; overflow: hidden; background: radial-gradient(ellipse at 50% 120%, #6fa3b8 0 60%, transparent 61%); border-radius: 12px; position: relative; }
.sd-globe i { width: 40px; height: 44px; display: grid; place-items: center; font-style: normal; }
.sd-globe i b { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgba(0,0,0,.35); display: block; }
.sd-globe::before { content: '▼'; position: absolute; top: 0; left: 50%; transform: translateX(-50%); color: #c9a23f; font-size: 20px; }
.sd-step { display: flex; align-items: center; gap: 8px; justify-content: center; margin: 4px 0; }
.sd-step button { width: 38px; height: 38px; border-radius: 50%; border: 0; font-size: 18px; background: #5a3a22; color: #f6ecd2; }
.sd-step span { min-width: 70px; text-align: center; font-weight: 800; font-size: 20px; }
.sd-bar { display: inline-block; width: 120px; height: 12px; border-radius: 3px; background: #7d5532; }
.sd-shelf { position: relative; width: 150px; height: 190px; margin: 6px auto; background: #2a1a0e; border: 6px solid #4a2e1a; border-radius: 4px; }
.sd-shelf.shade { background: #ffd27a; border-color: #2a1a0e; }
.sd-shelf u { position: absolute; left: 0; right: 0; height: 7px; background: #c79a5a; transition: bottom .25s; }
.sd-shelf.shade u { background: #1c1208; }
.sd-tank { width: 180px; height: 110px; margin: 6px auto; border: 4px solid #c9a23f; border-radius: 4px; position: relative; background: #e8f4f6; overflow: hidden; }
.sd-tank em { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(60, 130, 170, .65); transition: height .4s; }
.sd-tank s { position: absolute; bottom: 4px; font-size: 26px; text-decoration: none; transition: left .4s; transform: translateX(-50%); }
.sd-tank small { position: absolute; left: 3px; font-size: 10px; color: #3b2a1b; }
.sd-sheet { width: 84px; height: 84px; background: rgba(255, 252, 240, .9); border: 1px solid #b9a67a; border-radius: 3px; position: relative; padding: 0; }
button.sd-sheet, .sd-table { cursor: pointer; }
.sd-sheet.none { background: none; border: 2px dashed #b9a67a; }
.sd-sheet svg, .sd-ties svg, .sd-door svg { position: absolute; inset: 0; }
@keyframes sd-turn { from { transform: rotate(var(--from)); } }
.sd-table.lit { background: #fffbe6; box-shadow: 0 0 40px 8px #ffd76a; }
.sd-ties { position: absolute; inset: 0; pointer-events: none; }
.sd-ties circle { fill: #ffcf3a; stroke: #a87400; stroke-width: 1.2; }
.sd-door { cursor: default; box-shadow: 0 0 40px 8px #ffd76a; }
.sd-door .light { fill: #ffe27a; animation: sd-light 1.6s ease-out both; }
@keyframes sd-light { from { fill-opacity: 0; } }
.sd-table { position: relative; width: 210px; height: 210px; margin: 8px auto; background: #fff8d8; box-shadow: 0 0 22px #ffe9a0; border-radius: 4px; }
.sd-table .sd-sheet { position: absolute; inset: 0; width: auto; height: auto; background: transparent; border: 0; pointer-events: none; }
.sd-bk { border: 0; background: #5a3a22; display: inline-block; border-radius: 3px; box-shadow: inset -4px 0 0 rgba(0,0,0,.25); cursor: pointer; vertical-align: bottom; }
.sd-book { display: flex; align-items: center; gap: 10px; width: 100%; border: 0; border-radius: 8px; padding: 10px 12px; margin: 6px 0; color: #fff8e2; font: 700 15px/1.3 Georgia, 'Noto Serif KR', serif; text-align: left; box-shadow: inset -8px 0 0 rgba(0,0,0,.2), inset 6px 0 0 rgba(255,255,255,.12); }
.sd-book:disabled { opacity: .55; }
.sd-book i { font-style: normal; font-size: 24px; }
.sd-knot { display: inline-block; width: 12px; height: 12px; border-radius: 50%; border: 3px solid #c9a23f; vertical-align: -1px; margin: 0 3px; }
.sd-hand { position: fixed; left: 50%; bottom: max(172px, calc(env(safe-area-inset-bottom) + 162px)); transform: translateX(-50%); z-index: 60; background: #2a1a0e; color: #fff8e2; border-radius: 22px; padding: 6px 8px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.4); border: 1px solid #c9a23f; }
@media (pointer: coarse) { .sd-hand { bottom: max(258px, calc(env(safe-area-inset-bottom) + 248px)); } } /* (above the action button, never on it) */
.sd-hand button { border: 0; border-radius: 50%; width: 30px; height: 30px; background: #fff8e2; color: #2a1a0e; font-size: 14px; cursor: pointer; }
`;

const BOOK = { album: ['📷', '#55524c'], atlas: ['🗺️', '#2f6a4a'], sea: ['🌊', '#2f4f9a'], tale: ['🎨', '#c9742a'] };
const PAGE_ICON = { dawn: '🌅', noon: '☀️', dusk: '🌇', night: '🌙' };
const CRATE_SIZE = { tall: [16, 64], short: [16, 34], thick: [34, 50], thin: [8, 50], wide: [22, 50] }; // (a spine's width and height)
const HAND = { bookmark: '🔖', clockKey: '🗝️', smallKey: '🔑', box: '📦', branch: '🪵', postKey: '🔑', pen: '🖋️' };
const MODELS = {
  bookcase: STUDY_MODELS['study-bookcase'], desk: STUDY_MODELS['study-desk'], globe: STUDY_MODELS['study-globe'], clock: STUDY_MODELS['study-clock'],
  fireplace: STUDY_MODELS['study-fireplace'], typewriter: STUDY_MODELS['study-typewriter'], tank: STUDY_MODELS['study-fishtank'], lectern: STUDY_MODELS['study-lectern'],
};
// The doctor's door, cut into three pages (on a 0..100 square). No page shows
// a door alone: every line stops short and runs on in another page, so the
// pages are matched line to line, then the whole is stood on its steps.
const SHEETS_OF = [
  { ink: '#2c5f8a', d: 'M30 40 Q30 16 50 16 M70 60 V84 M46 84 H78 M50 46 H61 V60 H50 M50 66 H39 V78 H50' }, // from the sea
  { ink: '#8a4a2c', d: 'M50 16 Q70 16 70 40 M30 62 V84 M22 84 H46 M58 92 H86 M50 66 H61 V78 H50 M24 50 H16 V54 M12 54 H20 L18 64 H14 Z' }, // from the album
  { ink: '#3f6b3a', d: 'M30 40 V62 M70 40 V60 M14 92 H58 M50 46 H39 V60 H50 M64 66 a2.4 2.4 0 1 0 0.1 0' }, // from the atlas
];
const JOINS = [ // (where two pages' lines meet: [page, page, x, y])
  [0, 1, 50, 16], [0, 1, 46, 84], [0, 1, 50, 66], [0, 1, 50, 78], [0, 2, 30, 40], [0, 2, 70, 60], [0, 2, 50, 46], [0, 2, 50, 60], [1, 2, 70, 40], [1, 2, 30, 62], [1, 2, 58, 92],
];
const DOOR = 'M30 84 V40 Q30 16 50 16 Q70 16 70 40 V84 Z';

const TURN_MS = 320;

export function createUi(api) {
  // The typewriter's twelve picture keys, four to a row: a finger's width each on a phone.
  const typeKeys = () => {
    const out = api.lock({ k: 8, min: 4, max: 4, keys: KEYS.map((k, i) => [i.toString(16), KEY_ICON[k]]) });
    for (const e of out) if (e.classList?.contains('esc-keys')) e.style.gridTemplateColumns = 'repeat(4, 1fr)';
    return out;
  };
  const { el, button, hint, has } = api;
  const T = (k) => api.t('escape.study.' + k);
  if (!document.getElementById('sd-css')) { const s = el('style'); s.id = 'sd-css'; s.textContent = CSS; document.head.append(s); }
  const div = (cls, ...kids) => { const d = el('div', cls); d.append(...kids.filter(Boolean)); return d; };
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const sfx = (name) => api.game.sfx?.[name]?.();
  const knot = () => el('span', 'sd-knot');
  const dot = (hex, txt = '') => { const d = el('span', 'sd-dot', txt); d.style.background = hex; return d; };
  const stepper = (label, less, more) => div('sd-step', button('', '◀', less), el('span', null, label), button('', '▶', more));
  async function move(what, arg, { ok, bad } = {}) {
    const d = await api.act(what, arg);
    if (d.error === 'wait') api.toast('⏳ ' + T('ui.wait'));
    else if (d.status === 'stage' || d.error === 'stage') { if (bad) bad(d); }
    else if (d.right === false || d.wrong) { sfx('bump'); if (bad) bad(d); else api.toast('… ' + T('ui.nothingHappens')); }
    else if (ok) ok(d);
    api.redraw();
    return d;
  }

  // --- the hand ---------------------------------------------------------------------
  let hand = null, chip = null;
  const owns = (k, c = clue(), D = done()) => ({
    bookmark: has(D, 1) && !c.unlocked, clockKey: has(D, 2) && !c.wound, smallKey: has(D, 3) && !has(D, 5), box: !!c.dug && !has(D, 5),
    branch: !!c.branch && !has(D, 6), postKey: has(D, 10) && !c.page2, pen: has(D, 8) && !has(D, 14),
  }[k]);
  function showHand() {
    if (hand && (!owns(hand) || !api.playing())) hand = null;
    if (!hand) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = div('sd-hand'); document.body.append(chip); }
    if (chip.dataset.k === hand) return;
    chip.dataset.k = hand;
    chip.replaceChildren(div(null, '✋ ' + HAND[hand]), button('', '✕', () => { hand = null; showHand(); api.redraw(); }));
  }
  const take = (k) => () => { hand = k; sfx('tap'); showHand(); api.close(); };
  // What my hand does here; null: nothing.
  function useHere(id) {
    const k = hand, c = clue(), D = done();
    hand = null; showHand();
    if (k === 'bookmark' && id === 'lectern') return move('bookmark', {}, { ok: () => { sfx('reveal'); api.toast('📚 ' + T('ui.booksOpen')); } });
    if (k === 'clockKey' && id === 'clock') return move('wind', {}, { ok: () => { sfx('reveal'); api.toast('🕰️ ' + T('ui.wound')); } });
    if ((k === 'smallKey' || k === 'box') && id === 'desk' && c.dug && has(D, 3)) return move('box', {});
    if (k === 'branch' && id === 'stream') return move('bridge', {}, { bad: () => api.toast('🌊 ' + T('ui.noFarBank')) });
    if (k === 'postKey' && id === 'postbox') return move('postbox', {}, { ok: () => { sfx('reveal'); api.toast('📄 ' + T('ui.gotPage')); } });
    if (k === 'pen' && id === 'manuscript' && api.ready(14)) return move('draw', {});
    sfx('bump'); api.toast((HAND[k] || '✋') + ' ' + T('ui.nothing'));
    api.redraw();
    return null;
  }

  // --- the books: in and out -----------------------------------------------------------
  const zone = () => { const p = api.atMe(), b = api.built(); return (b?.escape || b)?.zoneAt?.(p.x, p.z) || 'study'; };
  const warpTo = (k) => { const w = api.layout()?.worlds[k]; if (w) api.game.warp?.(w.x, w.z, w.ry); };
  function enter(k) {
    api.close();
    sfx('reveal');
    playCut('into', T('book.' + k), () => warpTo(k), k === 'album' ? '#c8c8c2' : k === 'sea' ? '#bfe0ee' : k === 'tale' ? '#ffe3b0' : '#e9efd2');
  }
  const leave = () => { sfx('tap'); playCut('into', '', () => warpTo('study'), '#f6ecd2'); };

  // --- 0 the bookcase and the old photograph -------------------------------------------
  const spineCol = (r, c) => Object.values(SPINE_HEX)[(r * 5 + c * 2 + (r * c) % 3) % 6];
  function grid(pick, hole) {
    const g = div('sd-grid');
    g.style.gridTemplateColumns = `repeat(${COLS}, 30px)`;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const gone = hole && hole[0] === r && hole[1] === c;
      const b = el('button', 'sd-spine' + (gone ? ' gone' : ''), gone ? '' : '❦');
      b.style.background = spineCol(r, c);
      if (pick) b.onclick = () => pick(r, c, b); else b.disabled = true;
      g.append(b);
    }
    return g;
  }
  const bookcaseView = () => (has(done(), 0) ? [hint(T('ui.bookcaseOpen'))]
    : [hint(T('ui.bookcase')), grid((r, c) => { sfx('tap'); move('pull', { row: r, col: c }, { bad: () => api.toast('📕 ' + T('ui.slidesBack')) }); })]);
  const photoView = () => { const g = grid(null, clue().odd); g.classList.add('sd-photo'); return [hint(T('ui.photo')), g]; };

  // --- 1 the notebook's colour and the globe ---------------------------------------------
  function globeView() {
    const c = clue(), D = done();
    if (!has(D, 0)) return [];
    if (has(D, 1)) return [hint(T('ui.globeDone'))];
    const at = c.globe ?? 1;
    const strip = div('sd-globe', ...[-2, -1, 0, 1, 2].map((o) => {
      const s = (at + o + GLOBE_STEPS) % GLOBE_STEPS, cell = el('i');
      if (s % 2 === 0) { const p = el('b'); p.style.background = PIN_HEX[c.pins[s / 2]]; cell.append(p); }
      return cell;
    }));
    const turn = (d) => () => { sfx('tap'); move('globe', { at: (at + d + GLOBE_STEPS) % GLOBE_STEPS }); };
    return [hint(T('ui.globe')), strip, stepper('🌍', turn(-1), turn(1)),
      button('primary', '👇 ' + T('ui.pressPointer'), () => move('globe', { at, press: true }, { bad: () => api.toast('… ' + T('ui.nothingHappens')) }))];
  }

  // --- the reading stand: the notebook, then the four books -------------------------------
  let swap = -1;
  function lecternView() {
    const c = clue(), D = done();
    if (!has(D, 1)) { const page = div('sd-card', el('div', 'sd-big', '▼'), el('div', null, '🌍')); page.style.background = PIN_HEX[c.pin] || '#f6ecd2'; page.style.color = c.pin === 'black' || c.pin === 'blue' || c.pin === 'violet' ? '#fff' : '#3b2a1b'; return [hint(T('ui.notebook')), page]; }
    if (!c.unlocked) return [hint(T('ui.strap'))];
    const out = [div(null, knot(), el('span', null, T('ui.rule')))];
    for (const k of ['album', 'atlas', 'sea', 'tale']) {
      const b = el('button', 'sd-book'); b.style.background = BOOK[k][1];
      b.append(el('i', null, BOOK[k][0]), el('span', null, T('book.' + k)));
      if (k === 'tale' && !has(D, 5)) { b.disabled = true; b.lastChild.textContent = T('ui.taleTorn'); } else b.onclick = () => enter(k);
      out.push(b);
    }
    if (has(D, 5) && !has(D, 6)) { // the picture book's pages come loose: any two change places
      const order = c.pages || PAGES;
      out.push(hint(T('ui.pagesLoose')), div('sd-row', ...order.map((id, i) => {
        const b = el('button', 'sd-spine big' + (swap === i ? ' on' : ''), PAGE_ICON[id]); b.style.background = '#f6ecd2'; b.style.fontSize = '22px';
        b.onclick = () => {
          if (swap < 0 || swap === i) { swap = swap === i ? -1 : i; sfx('tap'); api.redraw(); return; }
          const next = [...order]; [next[swap], next[i]] = [next[i], next[swap]]; swap = -1; sfx('tap'); move('pages', { order: next });
        };
        return b;
      })));
    }
    return out;
  }

  // --- 2 the plain bookcase with six coloured spines ---------------------------------------
  let pulled = [];
  function spinesView() {
    const c = clue(), D = done();
    if (!has(D, 1)) return [];
    if (has(D, 2)) return [hint(T('ui.spinesDone'))];
    const row = div('sd-row', ...SPINES.map((s) => {
      const b = el('button', 'sd-spine big' + (pulled.includes(s) ? ' on' : ''), pulled.includes(s) ? String(pulled.indexOf(s) + 1) : '');
      b.style.background = SPINE_HEX[s];
      if (!c.unlocked) { b.disabled = true; return b; } // (stiff: they do not come out yet)
      b.onclick = () => {
        if (pulled.includes(s)) pulled = pulled.filter((x) => x !== s); else pulled.push(s);
        sfx('tap');
        if (pulled.length === 3) { const order = pulled; pulled = []; move('spines', { order }, { bad: () => api.toast('📕 ' + T('ui.slidesBack')) }); } else api.redraw();
      };
      return b;
    }));
    return [hint(T(c.unlocked ? 'ui.spines' : 'ui.spinesStiff')), row];
  }

  // --- 3 the clock ---------------------------------------------------------------------------
  function clockView() {
    const c = clue(), D = done();
    if (!has(D, 2)) return [hint(T('ui.clockStopped'))];
    if (!c.wound) return [hint(T('ui.clockHole'))];
    const h = c.clock || 12, set = (d) => () => { sfx('tap'); move('clock', { h: ((h - 1 + d + 12) % 12) + 1 }); };
    return [div(null, knot(), el('span', null, T('ui.clockKnot'))), stepper('🕰️ ' + h + ':00', set(-1), set(1))];
  }

  // --- 4, 11 the atlas: the note in the map cabinet, the creases under my feet ----------------
  const pair = (a, b) => el('span', 'sd-big', `${MARK_ICON[a]} ⟷ ${MARK_ICON[b]}`);
  function cabinetView() {
    const c = clue(), D = done();
    if (!has(D, 1)) return [];
    const out = [hint(T('ui.foldNote')), div('sd-card', pair(...c.join))];
    if (has(D, 4)) out.push(hint(T('ui.foldNote2')), div('sd-card', pair(c.join2[0], c.join2[1]), el('div', null, '＋'), pair(c.join2[2], c.join2[3])));
    return out;
  }
  const foldsNow = (c = clue(), D = done()) => (has(D, 4) ? (c.folds?.length ? c.folds : has(D, 11) ? [] : (c.fold ?? -1) >= 0 ? [c.fold] : []) : (c.fold ?? -1) >= 0 ? [c.fold] : []);
  function foldAt(i) {
    const D = done(), f = foldsNow();
    sfx('tap');
    if (!has(D, 4)) return move('fold', { i: f.includes(i) ? -1 : i }, { bad: () => api.toast('🗺️ ' + T('ui.foldWrong')) });
    if (has(D, 11)) return move('fold', { i: f.includes(i) ? -1 : i });
    const next = f.includes(i) ? f.filter((x) => x !== i) : [...f, i].slice(-2);
    return move('fold2', { folds: next }, { ok: (d) => { if (d.right) { sfx('reveal'); api.toast('🕳️ ' + T('ui.stairsShow')); } }, bad: () => api.toast('🗺️ ' + T('ui.foldWrong')) });
  }

  // --- 7 the shelves and the hut's window -------------------------------------------------------
  const shelfPic = (h, shade) => { const s = div('sd-shelf' + (shade ? ' shade' : '')); h.forEach((v, i) => { const u = el('u'); u.style.bottom = (12 + i * 34 + v * 7) + 'px'; s.append(u); }); return s; };
  function shelvesView() {
    const c = clue(), D = done();
    if (!has(D, 6)) return [hint(T('ui.shelvesPegs'))];
    if (has(D, 7)) return [hint(T('ui.shelvesDone')), shelfPic(c.shelves, false)];
    const h = c.shelves || Array(SHELVES).fill(0);
    const rows = h.map((v, i) => { const set = (d) => () => { const n = [...h]; n[i] = Math.max(0, Math.min(SHELF_STEPS - 1, v + d)); if (n[i] !== v) { sfx('tap'); move('shelves', { h: n }); } }; const r = div('sd-step', button('', '▼', set(-1)), el('span', null, String(i + 1)), button('', '▲', set(1))); return r; }).reverse();
    return [hint(T('ui.shelves')), shelfPic(h, false), ...rows, button('primary', '👋 ' + T('ui.letGo'), () => move('shelves', { h, set: true }, { bad: () => api.toast('… ' + T('ui.nothingHappens')) }))];
  }

  // --- 8 the typewriter ---------------------------------------------------------------------------
  const typewriterView = () => (has(done(), 8) ? [hint(T('ui.typed'))]
    : api.ready(8) ? [hint(T('ui.typewriter')), ...typeKeys()] : [hint(T('ui.typewriter'))]);
  const photoBack = (c) => div('sd-card', el('div', 'sd-big', (c.order || []).map((k) => KEY_ICON[k]).join(' → ')));

  // --- 9 the fish tank and the sea -------------------------------------------------------------------
  function tankView() {
    const c = clue(), D = done();
    if (!has(D, 1) || !c.unlocked) return [hint(T('ui.tank'))];
    const lv = c.tank ?? LEVELS - 1, sp = c.wreck ?? 0;
    const pic = div('sd-tank', el('em'), el('s', null, '🚢'));
    pic.firstChild.style.height = (8 + lv * 21) + '%'; pic.lastChild.style.left = (22 + sp * 28) + '%';
    for (let i = 1; i < LEVELS; i++) { const m = el('small', null, '–'); m.style.bottom = (4 + i * 21) + '%'; pic.append(m); }
    const set = (l, s) => () => { if (l < 0 || l >= LEVELS || s < 0 || s >= SPOTS) return; sfx('tap'); move('tank', { level: l, spot: s }); };
    return [div(null, knot(), el('span', null, T('ui.tankKnot'))), pic, stepper('🚰 ' + lv, set(lv - 1, sp), set(lv + 1, sp)), stepper('🚢', set(lv, sp - 1), set(lv, sp + 1))];
  }

  // --- 10 the little study in the hut ------------------------------------------------------------------
  function miniView() {
    const D = done();
    if (has(D, 10)) return [hint(T('ui.miniDone'))];
    if (!api.ready(10)) return [hint(T('ui.mini'))];
    return [hint(T('ui.mini')), div('sd-row', ...Array.from({ length: MINIS }, (_, i) => { const b = el('button', 'sd-spine big', '📚'); b.style.background = '#5a3a22'; b.onclick = () => { sfx('tap'); move('mini', { i }, { bad: () => api.toast('… ' + T('ui.nothingHappens')) }); }; return b; }))];
  }

  // --- 12 the crate and the gap ----------------------------------------------------------------------------
  const bookShape = (k, on) => { const [w, h] = CRATE_SIZE[k]; const b = el('button', 'sd-bk'); b.style.width = w + 'px'; b.style.height = h + 'px'; if (on) b.onclick = on; else { b.disabled = true; b.style.background = '#120c08'; b.style.boxShadow = 'none'; } return b; };
  function crateView() {
    const c = clue(), D = done();
    if (!c.gap) return [];
    if (has(D, 12)) return [hint(T('ui.crateDone'))];
    return [hint(T('ui.crate')), div('sd-row', ...CRATE.map((k) => bookShape(k, () => { sfx('tap'); move('crate', { book: k }, { bad: () => api.toast('📕 ' + T('ui.noFit')) }); })))];
  }
  const gapView = () => { const c = clue(); return c.gap && !has(done(), 12) ? [hint(T('ui.gap')), div('sd-row', bookShape('tall', () => {}), bookShape(c.gap, null), bookShape('thick', () => {}))] : []; };

  // --- 13 the light table --------------------------------------------------------------------------------------
  const svg = (inner) => `<svg viewBox="0 0 100 100" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const lines = (i, ink = SHEETS_OF[i].ink) => `<path d="${SHEETS_OF[i].d}" stroke="${ink}"/>`;
  // A page turns the short way on from where it lay; the window may be redrawn halfway through.
  const spin = [];
  function spun(i, turn) {
    const q = spin[i], now = performance.now();
    if (!q) return (spin[i] = { from: turn * 90, to: turn * 90, at: 0 });
    const more = (((turn * 90 - q.to) % 360) + 360) % 360;
    if (more) spin[i] = { from: q.to, to: q.to + more, at: now };
    return spin[i];
  }
  const sheet = (i, turn, on) => {
    const s = el(on ? 'button' : 'div', 'sd-sheet');
    s.innerHTML = svg(lines(i));
    const q = on || turn ? spun(i, turn) : { from: 0, to: 0, at: 0 };
    s.style.transform = `rotate(${q.to}deg)`;
    s.style.setProperty('--from', q.from + 'deg');
    const gone = performance.now() - q.at;
    if (q.at && gone < TURN_MS) s.style.animation = `sd-turn ${TURN_MS}ms ease-out ${-Math.round(gone)}ms`;
    if (on) s.onclick = on;
    return s;
  };
  const door = () => { const s = div('sd-table sd-door'); s.innerHTML = svg(`<path class="light" d="${DOOR}"/>` + [0, 1, 2].map((i) => lines(i, '#8a5a00')).join('')); return s; };
  // (the pages I hold, in their clips; a clip with none is drawn empty)
  const clips = (c) => div('sd-row', ...[c.page1, c.page2, c.page3].map((got, i) => { const s = el('div', 'sd-sheet' + (got ? '' : ' none')); if (got) s.innerHTML = svg(lines(i)); return s; }));
  let lamp = ''; // (the turns the lamp was lit on: turning a page puts it out)
  function tableView() {
    const c = clue(), D = done();
    if (!has(D, 12)) return [];
    if (has(D, 13)) return [hint(T('ui.tableDone')), door()];
    const have = [c.page1, c.page2, c.page3].filter(Boolean).length;
    if (!c.turns || have < SHEETS) return [hint(T(have ? 'ui.tableSome' : 'ui.table')), clips(c)];
    const t = c.turns, lit = lamp === t.join('');
    const turn = (which) => () => { lamp = ''; sfx('tap'); move('sheets', { turns: t.map((x, i) => (which.includes(i) ? (x + 1) % 4 : x)) }); };
    const glass = div('sd-table' + (lit ? ' lit' : ''), ...[0, 1, 2].map((i) => sheet(i, t[i])));
    glass.onclick = turn([0, 1, 2]);
    // The lamp answers in the house's own way: gold where two pages' lines run on into each other.
    const met = JOINS.filter(([a, b]) => t[a] === t[b]);
    if (lit && met.length) { const k = el('div', 'sd-ties'); k.innerHTML = svg(met.map(([a, , x, y]) => `<circle cx="${x}" cy="${y}" r="3.4" transform="rotate(${t[a] * 90} 50 50)"/>`).join('')); glass.append(k); }
    const say = met.length === JOINS.length ? 'ui.linesStand' : met.length ? 'ui.linesSome' : 'ui.linesCross';
    return [hint(T('ui.sheets')), glass, div('sd-row', ...[0, 1, 2].map((i) => sheet(i, t[i], turn([i])))),
      button('primary', '💡 ' + T('ui.lampOn'), () => { lamp = t.join(''); move('sheets', { turns: t, set: true }, { bad: () => api.toast((met.length ? '✨ ' : '… ') + T(say)) }); })];
  }

  // --- what each thing holds ----------------------------------------------------------------------------------------
  const act1 = (label, what, o) => button('primary', label, () => move(what, {}, o));
  const HOLDS = {
    bookcase: bookcaseView, photo: photoView, globe: globeView, lectern: lecternView, case0: spinesView, clock: clockView, cabinet: cabinetView,
    shelves: shelvesView, typewriter: typewriterView, tank: tankView, mini: miniView, crate: crateView, case2: gapView, lighttable: tableView,
    desk: () => (clue().dug && !has(done(), 5) ? [hint(T('ui.deskBox'))] : []),
    fireplace: () => [hint(T(has(done(), 7) ? 'ui.hearthOpen' : 'ui.hearth'))],
    safe: () => (has(done(), 8) ? [hint(T('ui.safeOpen'))] : [hint(T('ui.safe'))]),
    manuscript: () => (has(done(), 14) ? [] : [hint(T(has(done(), 13) ? 'ui.manuscriptReady' : 'ui.manuscript'))]),
    studiodoor: () => { const c = clue(); return has(done(), 3) ? [] : [hint(T('ui.studioDoor')), el('div', 'sd-big', '🕐 ' + (c.door || '?') + ':00'), act1('✊ ' + T('ui.knock'), 'studio', { bad: () => api.toast('🚪 ' + T('ui.studioShut')) })]; },
    showcase: () => (has(done(), 3) ? [hint(T('ui.showcase')), photoBack(clue())] : []),
    cross: () => (has(done(), 4) && !clue().dug ? [act1('⛏️ ' + T('ui.dig'), 'dig', { ok: () => { sfx('reveal'); api.toast('📦 ' + T('ui.gotBox')); } })] : []),
    stairs: () => (clue().under ? [button('primary', '⬇️ ' + T('ui.goDown'), () => { api.close(); warpTo('under'); })] : []),
    stand: () => (!has(done(), 11) && clue().under ? [act1('📄 ' + T('ui.takePage'), 'tunnel', { ok: () => { sfx('reveal'); api.toast('📄 ' + T('ui.gotPage')); } })] : []),
    tree: () => (has(done(), 5) && !clue().branch ? [act1('🪵 ' + T('ui.snap'), 'branch', { ok: () => { sfx('tap'); api.toast('🎒 ' + T('ui.bagCheck')); } })] : []),
    stream: () => (has(done(), 6) ? [] : [hint(T('ui.stream'))]),
    // (the hut: what is seen of it, and once its lamp is lit a way in; its front showed no door and two players stood before a wall, Yozi 2026-12-20)
    hutdoor: () => (has(done(), 6) ? [hint(T('ui.hutLit')), button('primary', '🚪 ' + T('ui.goIn'), () => { api.close(); warpTo('hut'); })] : [hint(T('ui.hutDark'))]),
    hutshelf: () => (clue().window ? [hint(T('ui.hutWindow')), shelfPic(clue().window, true)] : []),
    rock: () => { const c = clue(); return c.stain == null ? [] : [hint(T('ui.rock')), el('div', 'sd-big', Array.from({ length: LEVELS }, (_, i) => (LEVELS - 1 - i === c.stain ? '▬' : '─')).join('\n'))]; },
    boat: () => (has(done(), 9) || !clue().unlocked ? [] : [act1('🚣 ' + T('ui.row'), 'wreck', { ok: () => { sfx('reveal'); api.toast('📄 ' + T('ui.gotPage')); }, bad: () => api.toast('🚣 ' + T('ui.cantRow')) })]),
    postbox: () => (has(done(), 10) && !clue().page2 ? [hint(T('ui.postboxLock'))] : []),
  };
  HOLDS.rock = ((f) => () => { const out = f(); if (out[1]) out[1].style.whiteSpace = 'pre'; return out; })(HOLDS.rock);

  const strapped = (k) => (k === 4 || k === 9) && !clue().unlocked; // (the atlas and the sea are books: shut until the strap is off)

  // The scenes: when a step is done (for everyone), and when the crate comes.
  const CUT = { 0: 'bookcase', 3: 'studio', 5: 'piece', 7: 'hearth' };
  let crateSeen = null;

  const tune = {
    id: 'escape-study', bpm: 76, swing: 1.1,
    chords: [[57, 60, 64, 69], [53, 57, 60, 65], [50, 53, 57, 62], [52, 56, 59, 64]], pad: true,
    bass: [45, 41, 38, 40], bassHits: [[0, 0, 1.6]],
    kick: [], snare: [], rim: [4], hat: null,
    scale: [69, 71, 72, 76, 77, 81], melodyFrom: 4, melody: 0.34, lead: 'pluck',
  };
  const rush = { ...tune, id: 'escape-study-rush', bpm: 112, kick: [0, 4], rim: [2, 6], melody: 0.4, melodyFrom: 0 };

  return {
    models: MODELS, tune, rush,
    closeup(id, r) {
      const D = r?.state === 'clear' ? 32767 : r?.done || 0;
      return { open: id === 'bookcase' ? has(D, 0) : id === 'fireplace' ? has(D, 7) : id === 'lectern' ? !!r?.clue?.unlocked : id === 'typewriter' ? has(D, 8) : false };
    },
    holds: (id) => {
      showHand();
      const own = HOLDS[id] ? HOLDS[id]() : [];
      if (!hand) return own;
      const b = button('primary', `✋ ${HAND[hand]} ${T('ui.use')}`, () => useHere(id));
      return [div('sd-row', b), ...own];
    },
    bag(r, item) {
      const c = r.clue || {}, D = r.done;
      let any = false;
      const add = (...a) => { any = true; item(...a); };
      const holdIt = (k) => { const b = button('primary', '✋ ' + T('ui.hold'), take(k)); b.dataset.hand = k; return b; };
      for (const k of ['bookmark', 'clockKey', 'smallKey', 'box', 'branch', 'postKey', 'pen']) if (owns(k, c, D)) add(HAND[k], k, holdIt(k));
      if (has(D, 3)) add('🖼️', 'oldPhoto', photoBack(c));
      const pages = [c.page1, c.page2, c.page3].filter(Boolean).length;
      if (pages && !has(D, 13)) add('📄', 'pages', el('div', 'sd-big', '📄'.repeat(pages)));
      if (has(D, 13) && !has(D, 14)) add('🚪', 'drawing', door());
      return any;
    },
    // Where I stand: a page's edge takes me home; a crease of the atlas folds.
    action(p, r, L) {
      const z = zone(), near = (q, d) => q && Math.hypot(p.x - q.x, p.z - q.z) < d;
      if (BOOK[z] && near(L.worlds[z], 1.1)) return { key: 'sd-home-' + z, label: '📖 ' + T('ui.backHome'), run: leave };
      if (z === 'under' && near(L.worlds.under, 1.1)) return { key: 'sd-up', label: '⬆️ ' + T('ui.goUp'), run: () => warpTo('atlas') };
      if (z === 'atlas' && r.clue?.unlocked && Math.abs(p.z) < 2.6) {
        const b = api.built(), at = (b?.escape || b)?.creaseAt?.(p.x);
        if (at != null) return { key: 'sd-fold-' + at.i + (at.folded ? 'u' : 'f'), label: '🗺️ ' + T(at.folded ? 'ui.unfold' : 'ui.fold'), run: () => foldAt(at.i) };
      }
      return null;
    },
    dress(built, r, { playing }) {
      const b = built.escape || built, c = r?.clue || {};
      showHand();
      const me = api.atMe();
      if (r?.state === 'clear') { b.set({ open: false, bookcase: true, plate: true, safe: true, back: true, doctor: true, unlocked: true, crate: false, slid: true, drawing: true }); return; }
      if (!playing) {
        hand = null; lamp = ''; spin.length = 0; pulled = []; swap = -1; crateSeen = null;
        if (Math.abs(me.x) > 12) { const L = b.layout; api.game.warp?.(L.out.x, L.out.z, 0); } // (a game that ended while I was in a book)
        b.set({ open: false, bookcase: false, plate: false, safe: false, back: false, doctor: false, unlocked: false, kept: [], studio: false, folds: [], cross: -1, dug: false, under: false, pages: PAGES, branch: false, bridge: false, lit: false, window: null, worn: -1, crate: false, slid: false, drawing: false, hour: 0, clock: 6, tank: LEVELS - 1, wreck: 0 });
        return;
      }
      const D = r.done, f = foldsNow(c, D);
      // (what is not in the room yet cannot be looked into: the crate, the light table behind its bookcase)
      const at = (id, x) => { const q = b.layout.props.find((o) => o.id === id); if (q) q.x = x; };
      at('crate', c.gap && !has(D, 12) ? 2.2 : -99); at('lighttable', has(D, 12) ? 3.5 : -99); at('case1', has(D, 12) ? 5.2 : 3.5);
      if (c.gap && !has(D, 12) && crateSeen !== r.id) { // the auctioneer's man: once a game
        crateSeen = r.id;
        let seen = false; try { seen = !!sessionStorage.getItem('sd-crate-' + r.id); sessionStorage.setItem('sd-crate-' + r.id, '1'); } catch { /* (private mode) */ }
        if (!seen) { sfx('bump'); playCut('crate', T('cut.crate')); }
      }
      b.set({
        open: me.z > b.layout.walls[0] - 0.9 && Math.abs(me.x) < 8, bookcase: has(D, 0), plate: has(D, 7), safe: has(D, 8), back: false, doctor: false,
        unlocked: !!c.unlocked, kept: has(D, 1) ? c.kept || [] : [], hour: c.door || 0, clock: c.clock ?? 6, studio: has(D, 3),
        marks: c.marks || undefined, folds: f, arrive: 0, cross: has(D, 4) && c.marks ? crossLand(c, f) : -1, dug: !!c.dug, under: !!c.under,
        pages: c.pages || PAGES, branch: !!c.branch, bridge: has(D, 6), lit: has(D, 6), window: c.window || null, shelves: c.shelves || Array(SHELVES).fill(0), worn: has(D, 10) ? -1 : c.worn ?? -1,
        tank: c.tank ?? LEVELS - 1, wreck: c.wreck ?? 0, stain: c.stain ?? 2, cairn: c.cairn ?? 0,
        crate: !!c.gap && !has(D, 12), slid: has(D, 12), drawing: has(D, 13), post: !!c.page2,
      });
    },
    // Out: the doctor steps from his manuscript, the back door opens on the morning, then the desk for the result.
    finale(finish) {
      const b = api.built(), L = api.layout();
      api.close();
      playCut('doctor', T('cut.doctor'), () => {
        if (b) (b.escape || b).set({ doctor: true, back: true, drawing: true });
        if (L) api.game.warp?.(L.doors.back.x - 1.2, L.doors.back.z + 2.6, Math.PI);
        sfx('cheer');
        api.toast('☀️ ' + T('ui.morning'));
        setTimeout(() => { if (L) api.game.warp?.(L.out.x, L.out.z, 0); finish(); }, 3600);
      });
    },
    solved(k) {
      sfx('reveal');
      const say = () => { api.toast('✓ ' + T('next.' + k)); if ([1, 2, 3, 8, 10].includes(k)) api.toast('🎒 ' + T('ui.bagCheck')); };
      if (CUT[k]) { api.close(); playCut(CUT[k], T('cut.' + CUT[k]), say); } else if (k !== 14) say();
      return true;
    },
    // (what stands in the way of a step that its own hint does not speak of)
    hintWhere: (k) => (k === 13 && !clue().page2 ? T('ui.wherePage') : strapped(k) ? T('ui.whereStrap') : null),
    hintProps(k) {
      const at = [['photo', 'bookcase'], ['lectern', 'globe'], ['lectern', 'case0'], ['clock', 'studiodoor'], ['cabinet'], ['cross', 'desk'], ['lectern', 'tree', 'stream'], ['hutshelf', 'shelves'], ['showcase', 'typewriter'],
        ['rock', 'cairn', 'tank', 'boat'], ['mini'], ['cabinet', 'stairs', 'stand'], ['case2', 'crate'], ['lighttable'], ['safe', 'manuscript']];
      if (k === 13 && !clue().page2) return ['postbox', 'lighttable']; // (a page still waits in the album's postbox)
      if (strapped(k)) return ['lectern', ...at[k]];
      return at[k] || [];
    },
    reveal(k, a) {
      if (k === 0) return el('div', 'sd-big', `↓${a[0] + 1}  →${a[1] + 1}`);
      if (k === 1) return div('sd-row', dot(PIN_HEX[a]));
      if (k === 2) return div('sd-row', ...(a || []).map((x, i) => dot(SPINE_HEX[x], String(i + 1))));
      if (k === 3) return el('div', 'sd-big', '🕰️ ' + a + ':00');
      if (k === 4) { const c = clue(); return c.join ? pair(...c.join) : el('div', 'sd-big', String(a + 1)); }
      if (k === 6) return el('div', 'sd-big', PAGES.map((x) => PAGE_ICON[x]).join(' '));
      if (k === 7) return shelfPic(a || [], false);
      if (k === 9) return el('div', 'sd-big', `🚰 ${a[0]}  🚢 ${a[1] + 1}`);
      if (k === 10) return el('div', 'sd-big', '📚'.repeat(a + 1));
      if (k === 11) { const c = clue(); return c.join2 ? div(null, pair(c.join2[0], c.join2[1]), pair(c.join2[2], c.join2[3])) : el('div', 'sd-big', a.map((x) => x + 1).join(' + ')); }
      if (k === 12) return div('sd-row', bookShape(a, () => {}));
      if (k === 13) return div(null, div('sd-row', ...[0, 1, 2].map((i) => sheet(i, 0))), door());
      if (k === 8) return el('div', 'sd-big', [...String(a)].map((x) => KEY_ICON[KEYS[parseInt(x, 16)]]).join(' → '));
      if (k === 5) return el('div', 'esc-read', `❌ ${T('ui.dig')} → 📦 ${T('item.box')} → 🗝️ ${T('item.smallKey')} · ${T('ui.hold')} → ${T('ui.use')}`);
      if (k === 14) return el('div', 'esc-read', `🖋️ ${T('item.pen')} · ${T('ui.hold')} → 📖 ${T('ui.use')}`);
      return el('div', 'esc-read', T('hint.how.' + k));
    },
  };
}
// The X is drawn half on each land beside the right crease: whole (and seen) only when that crease is folded.
function crossLand(c, folds) {
  const i = c.marks.indexOf(c.join[0]);
  return folds.includes(i) ? i : -1;
}
