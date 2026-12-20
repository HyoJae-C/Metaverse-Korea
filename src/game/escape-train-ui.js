// 「00:17, 없는 막차」's screens: what looking into each thing shows and lets
// you do, the bag and the hand, what the rooms show, and the ending. The
// frame (game/escape-room.js) gives api (see roomApi there); the rules:
// core/escape-train-rules.js; the close-ups: escape-train-models.js.
// Loaded on walking in.
//
// A picked thing is never used by itself: it is taken from the bag into the
// hand and used on a thing (Yozi 2026-12-12). A thing that is shut says only
// what is seen; the 💡 button gives the way.
import { trainModels, TAPE_HEX, CAR_HEX, CAR_ICON, LOST_ICON } from './escape-train-models.js';
import { TAPES, CARS, LINES, PURPOSES, POWER_MAX, GRID } from '../core/escape-train-rules.js';

const CSS = `
.tr-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 8px 0; align-items: center; }
.tr-paper { background: #fbf6e6; color: #26292e; border-radius: 6px; padding: 10px 14px; margin: 8px auto; box-shadow: 0 1px 5px rgba(0,0,0,.25); width: max-content; max-width: 100%; box-sizing: border-box; font-weight: 700; font-variant-numeric: tabular-nums; }
.tr-paper div { display: flex; gap: 16px; justify-content: space-between; padding: 4px 2px; border-bottom: 1px dashed #cdbf9c; font-size: 16px; }
.tr-paper div:last-child { border: 0; }
.tr-paper .out { text-decoration: line-through; text-decoration-color: #c0392b; text-decoration-thickness: 3px; }
.tr-btn { min-width: 48px; min-height: 48px; border-radius: 12px; border: 2px solid rgba(0,0,0,.15); background: #fff; color: #26292e; font: inherit; font-weight: 800; font-size: 16px; padding: 6px 10px; cursor: pointer; touch-action: manipulation; }
.tr-btn.on { border-color: #1f7a4a; background: #d8f5e4; }
.tr-slots { display: flex; gap: 8px; justify-content: center; margin: 8px 0; }
.tr-slots span { width: 52px; height: 44px; border-radius: 8px; border: 2px dashed #9aa0a6; display: grid; place-items: center; font-weight: 800; font-size: 20px; }
.tr-tape { background: #26292e; color: #f1e8d2; border-radius: 12px; padding: 10px 12px; margin: 8px 0; line-height: 1.5; }
.tr-tape i { display: inline-block; width: 22px; height: 14px; border-radius: 3px; margin-right: 8px; vertical-align: -1px; }
.tr-grid { display: grid; grid-template-columns: repeat(4, 48px); gap: 8px; justify-content: center; margin: 8px auto; padding: 10px; background: #12181c; border-radius: 12px; width: max-content; }
.tr-grid button { width: 48px; height: 48px; border-radius: 50%; border: 3px solid #3b4a55; background: #24506a; color: #fff; font: inherit; font-weight: 800; font-size: 15px; padding: 0; cursor: pointer; touch-action: manipulation; }
.tr-grid button.on { background: #3fd07a; color: #0c1a14; }
.tr-ends { display: flex; justify-content: space-between; width: 232px; margin: 0 auto; font-weight: 800; font-size: 13px; }
.tr-draw { display: block; margin: 6px auto; background: #dfe9f3; border-radius: 6px; box-shadow: 0 1px 5px rgba(0,0,0,.3); }
.tr-step { display: flex; align-items: center; gap: 10px; justify-content: center; margin: 6px 0; }
.tr-step b { min-width: 34px; text-align: center; font-size: 24px; }
.tr-step span { min-width: 92px; text-align: right; font-weight: 700; }
.tr-table { position: relative; width: 168px; height: 168px; margin: 8px auto; background: #fffbe0; box-shadow: 0 0 20px #ffe9a0; border-radius: 6px; }
.tr-table > div { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(3, 1fr); transition: transform .25s; border: 3px solid transparent; }
.tr-table u { display: grid; place-items: center; text-decoration: none; font-size: 24px; font-weight: 900; color: #26292e; }
.tr-table u b { border-radius: 50%; border: 4px solid; box-sizing: border-box; }
.tr-table em { position: absolute; top: -6px; left: 50%; width: 22px; height: 12px; transform: translateX(-50%); }
.tr-table > s { position: absolute; left: 50%; top: -22px; transform: translateX(-50%); text-decoration: none; font-size: 16px; color: #26292e; }
.tr-big { font-size: 34px; text-align: center; font-weight: 800; line-height: 1.3; }
.tr-hand { position: fixed; left: 50%; bottom: max(172px, calc(env(safe-area-inset-bottom) + 162px)); transform: translateX(-50%); z-index: 6; background: #1f3350; color: #fff; border-radius: 22px; padding: 6px 6px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.4); border: 1px solid #f5c518; }
@media (pointer: coarse) { .tr-hand { bottom: max(258px, calc(env(safe-area-inset-bottom) + 248px)); } } /* (above the action button, never on it) */
body:has(.esc-panel:not([hidden])) .tr-hand { display: none; } /* (an open panel has its own "use" button: the chip must not lie over it) */
.tr-hand button { border: 0; border-radius: 50%; width: 44px; height: 44px; background: #fff; color: #1f3350; font-size: 16px; cursor: pointer; }
`;

const HAND = { key: '🔑', card: '💳' };
const LINE_ICON = { north: '⬆️', east: '➡️', west: '⬅️' };
const LOG_ICON = { in: '➡️', out: '⬅️', again: '🔁', cart: '📦' };

export function createUi(api) {
  const { el, button, hint, has } = api;
  const T = (k, o) => api.t('escape.train.' + k, o);
  if (!document.getElementById('tr-css')) { const s = el('style'); s.id = 'tr-css'; s.textContent = CSS; document.head.append(s); }
  const div = (cls, ...kids) => { const d = el('div', cls); d.append(...kids.filter((x) => x != null)); return d; };
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const sfx = (name) => api.game.sfx?.[name]?.();
  const btn = (text, fn, on = false) => button('tr-btn' + (on ? ' on' : ''), text, fn);
  async function move(what, arg, { ok, bad } = {}) {
    const d = await api.act(what, arg);
    if (d.error === 'wait') api.toast('⏳ ' + T('ui.wait'));
    else if (d.error === 'stage' || d.status === 'stage') { /* (done already, or not open yet: the next look shows it) */ }
    else if (d.right === false || d.wrong) { sfx('bump'); api.toast(bad || T('ui.nothing')); }
    else if (ok) ok(d);
    return d;
  }

  // What I have set on each thing but not sent yet: this game's, kept while I walk about.
  let draft = null;
  function D() {
    const id = api.run()?.id || null;
    if (!draft || draft.id !== id) draft = { id, tapes: [], path: [], power: [0, 0, 0], films: null, cars: [], people: [], line: null, no: '', car: null, train: '', count: 0, purpose: null };
    return draft;
  }
  const live = {}; // (what a close-up shows, moved from here: live.<thing>())
  let redraw = null; // (the open thing's own controls, drawn again in place: the panel does not jump)
  const changed = (id) => { live[id]?.(); redraw?.(); };
  // Controls that are drawn again in place.
  const part = (draw) => { const box = el('div'); const again = () => box.replaceChildren(...draw().filter((x) => x != null)); redraw = again; again(); return box; };

  const io = {
    live, TAPES, CARS, clue,
    tapes: () => D().tapes,
    tape(c) { if (!api.ready(2)) return; const a = D().tapes; D().tapes = a.includes(c) ? a.filter((x) => x !== c) : [...a, c]; D().heard = c; changed('recorder'); },
    path: () => (has(done(), 3) && clue().drawing ? clue().drawing.map((x) => Math.floor(x / GRID) * GRID + (GRID - 1 - (x % GRID))) : D().path),
    cell(i) {
      if (!api.ready(3)) return;
      const p = D().path, last = p[p.length - 1], at = p.indexOf(i);
      const next = last == null || (Math.abs((last % GRID) - (i % GRID)) + Math.abs(Math.floor(last / GRID) - Math.floor(i / GRID)) === 1);
      if (at >= 0) D().path = p.slice(0, at === p.length - 1 ? at : at + 1); // (the last one: out; an earlier one: back to it)
      else if (next && p.length < GRID * GRID) D().path = [...p, i];
      else { sfx('bump'); return; }
      changed('relay');
    },
    powers: () => (has(done(), 4) ? D().powerDone || D().power : D().power),
    turnPower(i, by) { if (!api.ready(4)) return; const v = [...D().power]; v[i] = (v[i] + by + POWER_MAX + 1) % (POWER_MAX + 1); D().power = v; changed('power'); },
    films: () => (D().films ||= [...(clue().turns || [0, 0])]),
    turnFilm(f) { const v = [...io.films()]; v[f] = (v[f] + 1) % 4; D().films = v; changed('lighttable'); },
    cars: () => (Array.isArray(clue().cars) ? clue().cars : D().cars),
    car(id) { if (!api.ready(6)) return; const a = D().cars; D().cars = a.includes(id) ? a.filter((x) => x !== id) : [...a, id]; changed('coupler'); },
    people: () => D().people,
    person(no) { if (!api.ready(7)) return; const a = D().people; D().people = a.includes(no) ? a.filter((x) => x !== no) : [...a, no]; changed('roster'); },
  };

  // --- the hand ---------------------------------------------------------------------
  let hand = null, chip = null;
  const owns = (k) => ({ key: has(done(), 1) && !clue().d1, card: has(done(), 5) && !clue().d2 }[k]);
  function showHand() {
    if (hand && (!owns(hand) || !api.playing())) hand = null;
    if (!hand) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = div('tr-hand'); document.body.append(chip); }
    if (chip.dataset.k === hand) return;
    chip.dataset.k = hand;
    const x = button('', '✕', () => { hand = null; showHand(); api.redraw(); });
    x.setAttribute('aria-label', T('ui.putBack'));
    chip.replaceChildren(div(null, '✋ ' + HAND[hand]), x);
  }
  const take = (k) => () => { hand = k; sfx('tap'); showHand(); api.close(); };
  async function useHere(id) {
    const k = hand;
    if (k === 'key' && id === 'door1') { await move('door1', {}, { ok: () => { hand = null; sfx('door'); api.toast('🔑 ' + T('ui.door1Open')); } }); api.close(); return; }
    if (k === 'card' && id === 'door2') {
      const D2 = done();
      if (!has(D2, 4)) { sfx('bump'); api.toast('💳 ' + T('ui.padDark')); return; }
      if (!has(D2, 3)) { sfx('bump'); api.toast('💳 ' + T('ui.padRed')); return; }
      await move('door2', {}, { ok: () => { hand = null; sfx('door'); api.toast('💳 ' + T('ui.door2Open')); } });
      api.close();
      return;
    }
    sfx('bump'); api.toast(HAND[k] + ' ' + T('ui.noUse'));
  }

  // --- what is read ------------------------------------------------------------------
  const table = (rows) => div('tr-paper', ...rows.map((r) => { const d = div(r.cls || null, ...r.map((x) => el('span', null, String(x)))); return d; }));
  const ledgerView = () => [hint(T('ui.ledger')), table((clue().ledger || []).map((x) => [x.t, T('ui.kind.' + x.kind)]))];
  const sensorView = () => [hint(T('ui.sensor')), table((clue().sensor || []).map((x) => [x.t, 'No. ' + x.rec]))];
  const slipView = () => (!clue().slip ? [hint(T('ui.slipEarly'))] : [hint(T('ui.slip')), table(clue().slip.map((x, i) => Object.assign([`${i + 1}. ${LOST_ICON[x.item]} ${T('lost.' + x.item)}`], { cls: x.out ? 'out' : '' })))]);
  const shelfView = () => (!clue().tags ? [hint(T('ui.shelfEarly'))] : [hint(T('ui.shelf')), div('tr-row', ...Object.entries(clue().tags).map(([id, n]) => div('tr-paper', el('b', null, `${LOST_ICON[id]} ${T('lost.' + id)} · ${n}`))))]);
  const manualView = () => { const m = clue().manual; return m ? table([[T('ui.manual.total', { n: m.total })], [T('ui.manual.double')], [T('ui.manual.more', { n: m.more })]]) : null; };
  // The drawing as it lies in the bag: seen from its back (its words are the wrong way round).
  function drawingView() {
    const p = clue().drawing;
    if (!p) return null;
    const c = el('canvas', 'tr-draw'); c.width = 440; c.height = 480; c.style.width = '220px'; c.style.height = '240px';
    const g = c.getContext('2d'), X = (i) => 70 + (i % GRID) * 100, Y = (i) => 110 + Math.floor(i / GRID) * 90;
    const mirrored = (text, x, y, size) => { g.save(); g.translate(x, y); g.scale(-1, 1); g.font = `800 ${size}px system-ui, sans-serif`; g.fillText(text, 0, 0); g.restore(); };
    g.fillStyle = '#dfe9f3'; g.fillRect(0, 0, 440, 480); g.strokeStyle = '#9fb6cc'; g.lineWidth = 2;
    for (let i = 0; i < GRID; i++) { g.beginPath(); g.moveTo(70, 110 + i * 90); g.lineTo(370, 110 + i * 90); g.moveTo(70 + i * 100, 110); g.lineTo(70 + i * 100, 380); g.stroke(); }
    g.fillStyle = '#9fb6cc'; for (let i = 0; i < GRID * GRID; i++) { g.beginPath(); g.arc(X(i), Y(i), 10, 0, 7); g.fill(); }
    g.strokeStyle = '#1f3350'; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); p.forEach((i, n) => (n ? g.lineTo(X(i), Y(i)) : g.moveTo(X(i), Y(i)))); g.stroke();
    g.fillStyle = '#1f3350'; g.textAlign = 'center'; g.textBaseline = 'middle';
    mirrored('SIGNAL RELAY', 220, 42, 34); mirrored('IN', X(p[0]), Y(p[0]) + 46, 30); mirrored('OUT', X(p[p.length - 1]), Y(p[p.length - 1]) - 42, 28);
    return c;
  }

  // --- 2 the tapes --------------------------------------------------------------------
  function recorderView() {
    const c = clue();
    if (!c.tapes) return [hint(T('ui.recorderEarly'))];
    const said = (k) => { const b = div('tr-tape'), i = el('i'); i.style.background = TAPE_HEX[k]; b.append(i, T('tape.' + c.tapes[k])); return b; };
    if (has(done(), 2)) return [hint(T('ui.recorderDone')), ...(clue().tapes ? Object.keys(c.tapes) : []).sort((a, b) => ORDER[c.tapes[a]] - ORDER[c.tapes[b]]).map(said)];
    return [hint(T('ui.recorder')), part(() => {
      const o = D().tapes, heard = D().heard;
      const color = (k) => { const b = btn(o.includes(k) ? String(o.indexOf(k) + 1) : '▶', () => { sfx('tock'); io.tape(k); }, o.includes(k)); b.style.background = TAPE_HEX[k]; b.style.color = k === 'yellow' ? '#26292e' : '#fff'; b.dataset.tape = k; b.setAttribute('aria-label', T('tapeName.' + k)); return b; };
      return [div('tr-row', ...TAPES.map(color)), heard ? said(heard) : null,
        sendButton('📼 ' + T('ui.tapesPlay'), o.length === 4, async () => { await move('tapes', { order: D().tapes }, { bad: T('ui.tapesBad') }); })];
    })];
  }
  const ORDER = { call: 0, signal: 1, platform: 2, seal: 3 };
  function sendButton(text, ok, fn) { const b = button('primary', text, async () => { if (b.disabled) return; b.disabled = true; await fn(); b.disabled = false; }); b.disabled = !ok; return div('tr-row', b); }

  // --- 3 the relay board -----------------------------------------------------------------
  function relayView() {
    if (has(done(), 3)) return [hint(T('ui.relayDone')), div('tr-big', `${LINE_ICON[LINES[clue().line]]} ${T('line.' + LINES[clue().line])}`)];
    return [hint(T('ui.relay')), part(() => {
      const p = io.path(), g = div('tr-grid', ...Array.from({ length: GRID * GRID }, (_, i) => { const b = button(p.includes(i) ? 'on' : '', p.includes(i) ? String(p.indexOf(i) + 1) : '', () => { sfx('tock'); io.cell(i); }); b.setAttribute('aria-label', String(i + 1)); return b; }));
      const ends = (a, b) => div('tr-ends', el('span', null, a), el('span', null, b));
      return [ends('', 'OUT ▲'), g, ends('▲ IN', ''), div('tr-row', btn('↺ ' + T('ui.clear'), () => { D().path = []; changed('relay'); })),
        sendButton('⚡ ' + T('ui.send'), p.length > 1, async () => { await move('tracks', { path: D().path }, { bad: T('ui.relayBad') }); })];
    })];
  }

  // --- 4 the auxiliary power ----------------------------------------------------------------
  function powerView() {
    if (has(done(), 4)) return [hint(T('ui.powerDone'))];
    if (!api.ready(4)) return [];
    return [hint(T('ui.power')), part(() => [...['💡', '📢', '🎛️'].map((icon, i) => div('tr-step', el('span', null, `${icon} ${T('out.' + i)}`), btn('−', () => { sfx('tock'); io.turnPower(i, -1); }), el('b', null, String(D().power[i])), btn('+', () => { sfx('tock'); io.turnPower(i, 1); }))),
      sendButton('⚡ ' + T('ui.powerOn'), true, async () => { const v = [...D().power]; await move('power', { v }, { ok: () => { D().powerDone = v; }, bad: T('ui.powerBad') }); })])];
  }

  // --- 5 the light table ------------------------------------------------------------------------
  function film(cells, hex, n, size) {
    const d = div(null, ...Array.from({ length: 9 }, (_, i) => { const u = el('u'); if (cells.includes(i)) { const r = el('b'); r.style.cssText = `width:${size}px;height:${size}px;border-color:${hex}`; u.append(r); } return u; }));
    const notch = el('em'); notch.style.background = hex; d.append(notch); d.style.borderColor = hex; d.style.transform = `rotate(${n * 90}deg)`;
    return d;
  }
  const tableNow = (f) => { const c = clue(); return div('tr-table', el('s', null, '▼'), div(null, ...c.nums.map((n) => el('u', null, String(n)))), film(c.red, '#e0503f', f[0], 46), film(c.blue, '#3c74d8', f[1], 36)); };
  function lightView() {
    if (!clue().nums) return [hint(T('ui.lightEarly'))];
    return [hint(T('ui.light')), part(() => [tableNow(io.films()), div('tr-row', ...['red', 'blue'].map((k, f) => { const b = btn('↻ ' + T('ui.film.' + k), () => { sfx('tock'); io.turnFilm(f); }); b.style.borderColor = f ? '#3c74d8' : '#e0503f'; return b; }))])];
  }

  // --- 6, 7 the cars and the name tags ------------------------------------------------------------------
  const carName = (id) => `${CAR_ICON[id]} ${T('car.' + id)}`;
  function repairView() {
    const c = clue().cars;
    if (!c || Array.isArray(c)) return [hint(T('ui.repairDone'))];
    return [hint(T('ui.repair')), table([[T('ui.repair.first', { a: carName(c.first) })], [T('ui.repair.before', { a: carName(c.before[0]), b: carName(c.before[1]) })], [T('ui.repair.behind', { a: carName(c.behind[0]), b: carName(c.behind[1]) })]])];
  }
  function couplerView() {
    if (has(done(), 6)) return [hint(T('ui.couplerDone')), div('tr-big', '◀ ' + clue().cars.map((x) => CAR_ICON[x]).join(' '))];
    return [hint(T('ui.coupler')), part(() => {
      const o = D().cars;
      return [div('tr-row', ...CARS.map((id) => { const b = btn((o.includes(id) ? `${o.indexOf(id) + 1} · ` : '') + carName(id), () => { sfx('tock'); io.car(id); }, o.includes(id)); b.dataset.car = id; return b; })),
        sendButton('🔗 ' + T('ui.couple'), o.length === 4, async () => { await move('cars', { order: D().cars }, { bad: T('ui.couplerBad') }); })];
    })];
  }
  const logView = () => [hint(T('ui.gatelog')), table((clue().log || []).map((x) => [`${LOG_ICON[x.kind]} ${T('log.' + x.kind)}`, x.no]))];
  function rosterView() {
    if (has(done(), 7)) return [hint(T('ui.rosterDone')), div('tr-big', '👤 × ' + clue().people)];
    return [hint(T('ui.roster')), part(() => [div('tr-row', ...(clue().names || []).map((no) => { const b = btn(String(no), () => { sfx('tock'); io.person(no); }, D().people.includes(no)); b.dataset.no = no; return b; })),
      sendButton(`👤 ${D().people.length} · ${T('ui.confirm')}`, D().people.length > 0, async () => { await move('roster', { in: D().people }, { bad: T('ui.rosterBad') }); })])];
  }

  // --- 8 the dispatch desk, 9 the broadcast ------------------------------------------------------------------
  const digits = (key, n = 3) => { // (a number written with keys, kept in the draft)
    const d = D();
    return div(null, div('esc-read', d[key].padEnd(n, '＿').split('').join(' ')), div('tr-row', ...'1234567890'.split('').map((x) => btn(x, () => { if (D()[key].length < n) { D()[key] += x; sfx('tock'); redraw?.(); } })), btn('⌫', () => { D()[key] = D()[key].slice(0, -1); redraw?.(); })));
  };
  const pickRow = (key, list, label) => div('tr-row', ...list.map((v) => { const b = btn(label(v), () => { D()[key] = v; sfx('tock'); redraw?.(); }, D()[key] === v); b.dataset.pick = key + ':' + v; return b; }));
  const sendDispatch = () => move('dispatch', { line: D().line, no: D().no, car: D().car }, { bad: T('ui.dispatchBad') });
  function dispatchView() {
    if (has(done(), 8)) return [hint(T('ui.dispatchDone'))];
    if (!api.ready(8)) return [hint(T('ui.dispatchEarly'))];
    return [hint(T('ui.dispatch')), part(() => [el('b', null, T('ui.f.line')), pickRow('line', [0, 1, 2], (v) => `${LINE_ICON[LINES[v]]} ${T('line.' + LINES[v])}`), el('b', null, T('ui.f.no')), digits('no'), el('b', null, T('ui.f.car')), pickRow('car', CARS, carName),
      sendButton('🕹️ ' + T('ui.approve'), D().line != null && D().no.length === 3 && !!D().car, sendDispatch)])];
  }
  function micView() {
    if (!api.ready(9)) return [hint(T('ui.micEarly'))];
    return [hint(T('ui.mic')), part(() => {
      const d = D();
      return [div('tr-tape', `“${T('ui.script', { train: d.train.padEnd(3, '＿'), n: d.count || '＿', what: d.purpose ? T('purpose.' + d.purpose) : '＿＿＿' })}”`),
        el('b', null, T('ui.f.train')), digits('train'), el('b', null, T('ui.f.people')),
        div('tr-step', btn('−', () => { d.count = Math.max(0, d.count - 1); sfx('tock'); redraw?.(); }), el('b', null, String(d.count)), btn('+', () => { d.count = Math.min(9, d.count + 1); sfx('tock'); redraw?.(); })),
        el('b', null, T('ui.f.purpose')), pickRow('purpose', PURPOSES, (v) => T('purpose.' + v)),
        sendButton('🎙️ ' + T('ui.air'), d.train.length === 3 && d.count > 0 && !!d.purpose, async () => { await move('send', { train: d.train, people: d.count, purpose: d.purpose }, { bad: T('ui.micBad') }); })];
    })];
  }

  const HOLDS = {
    ledger: ledgerView, sensor: sensorView, slip: slipView, shelf: shelfView, recorder: recorderView, relay: relayView, power: powerView, lighttable: lightView,
    repairlog: repairView, coupler: couplerView, gatelog: logView, roster: rosterView, dispatch: dispatchView, mic: micView,
    terminal: () => (has(done(), 0) ? [hint(T('ui.terminalDone'))] : [hint(T('ui.terminal')), ...api.lock({ k: 0, min: 3, max: 3 })]),
    steelbox: () => (has(done(), 1) ? [hint(T('ui.steelboxDone')), div('tr-big', 'No. ' + clue().train)] : api.ready(1) ? [hint(T('ui.steelbox')), ...api.lock({ k: 1, min: 3, max: 3 })] : [hint(T('ui.steelbox'))]),
    filmsafe: () => (has(done(), 5) ? [hint(T('ui.filmsafeDone')), div('tr-big', 'No. ' + clue().code)] : api.ready(5) ? [hint(T('ui.filmsafe')), ...api.lock({ k: 5, min: 3, max: 3 })] : [hint(T('ui.filmsafe'))]),
    door1: () => [hint(T('ui.door1'))],
    door2: () => [hint(T(has(done(), 4) ? (has(done(), 3) ? 'ui.door2Ready' : 'ui.door2Red') : 'ui.door2Dark'))],
    intercom: () => [hint(T(has(done(), 4) ? 'ui.intercomOn' : 'ui.intercomOff'))],
    screendoor: () => [hint(T(has(done(), 8) ? 'ui.trainHere' : 'ui.torch'))],
  };

  const tune = {
    id: 'escape-train', bpm: 70, swing: 1,
    chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 58], [40, 47, 52, 56]], pad: true,
    bass: [33, 29, 31, 28], bassHits: [[0, 0, 3]], kick: [], snare: [], rim: [0, 1, 4, 5], hat: null,
    scale: [64, 67, 69, 71, 72, 76], melodyFrom: 8, melody: 0.24, lead: 'bell',
  };
  const rush = { ...tune, id: 'escape-train-rush', bpm: 118, kick: [0, 4], rim: [2, 3, 6, 7], melody: 0.34, melodyFrom: 0 };

  return {
    models: trainModels(io), tune, rush,
    closeup(id, r, on) {
      const n = r?.state === 'clear' ? 1023 : on ? r?.done || 0 : 0, d = D();
      const out = { open: { terminal: has(n, 0), steelbox: has(n, 1), power: has(n, 4), filmsafe: has(n, 5), dispatch: has(n, 8), mic: has(n, 9) }[id] || false };
      const dial = { terminal: 0, steelbox: 1, filmsafe: 5 }[id];
      if (dial != null) out.dial = dial;
      if (id === 'intercom') out.data = { power: has(n, 4) };
      if (id === 'door2') out.data = { power: has(n, 4), lamps: has(n, 3) ? 3 : 0 };
      if (id === 'screendoor') out.data = { train: has(n, 8) };
      if (id === 'dispatch') out.data = { line: d.line != null ? LINE_ICON[LINES[d.line]] : '', no: d.no, car: d.car ? CAR_ICON[d.car] : '' };
      // (what is written on a thing comes with the game: draw it again when it does)
      if (['sensor', 'ledger', 'shelf', 'slip', 'lighttable', 'repairlog', 'gatelog', 'roster', 'coupler'].includes(id)) out.data = { on: !!on, k: n & 103, run: r?.id || 0 };
      return out;
    },
    holds(id) {
      redraw = null;
      showHand();
      const own = HOLDS[id] ? HOLDS[id]() : [];
      return hand ? [div('tr-row', button('primary', `✋ ${HAND[hand]} ${T('ui.use')}`, () => useHere(id))), ...own] : own;
    },
    bag(r, item) {
      const c = r.clue || {}, n = r.done;
      let any = false;
      const add = (...a) => { any = true; item(...a); };
      for (const k of ['key', 'card']) if (owns(k)) { const b = button('primary', '✋ ' + T('ui.hold'), take(k)); b.dataset.hand = k; add(HAND[k], k, b); }
      if (has(n, 0)) add('🧾', 'record', hint(T('item.record.text')));
      if (has(n, 1)) add('🚇', 'trainNo', div('tr-big', 'No. ' + c.train));
      if (c.manual && !has(n, 4)) add('📖', 'manual', manualView());
      if (c.drawing && !has(n, 3)) add('📐', 'drawing', drawingView(), hint(T('item.drawing.text')));
      if (has(n, 5)) add('📄', 'trainee', hint(T('item.trainee.text', { n: c.trainee })), div('tr-big', 'No. ' + c.code));
      return any;
    },
    dress(built, r, { playing }) {
      const b = built.escape || built, c = r?.clue || {};
      showHand();
      if (r?.state === 'clear') return; // (the finale sets the stage)
      if (!playing) { hand = null; b.set({ open: [false, false, false], path: null, power: false, aboard: 0, train: false, out: false }); return; }
      const n = r.done, at = (id, x) => { const q = b.layout.props.find((o) => o.id === id); if (q) q.x = x; };
      at('door1', c.d1 ? -99 : 0); at('door2', c.d2 ? -99 : 0); // (an open door is walked through, not looked into)
      const z = api.atMe().z;
      b.set({ open: [z > b.layout.walls[0] - 0.9, !!c.d1, !!c.d2], path: has(n, 3) ? io.path() : null, power: has(n, 4), aboard: has(n, 9) ? c.people : 0, train: has(n, 8), out: false });
    },
    // Out: the board counts them, the doors open, they walk out; then the hall, and the result.
    finale(finish) {
      const b = api.built(), L = api.layout(), n = D().count || 4;
      api.close();
      if (!b || !L) { finish(); return; }
      (b.escape || b).set({ open: [false, true, true], power: true, train: true, aboard: n, out: true });
      api.game.warp?.(L.arrive.x, L.arrive.z, -Math.PI / 2);
      if (api.game.cam) api.game.cam.yaw = Math.PI / 2;
      sfx('reveal');
      api.toast('📢 ' + T('ui.onAir'));
      setTimeout(() => api.toast('🧑‍🔧 ' + T('ui.thanks')), 3200);
      setTimeout(() => { if (api.built() !== b) return; api.game.warp?.(L.out.x, L.out.z, 0); (b.escape || b).set({ open: [false, false, false], train: false, out: false }); finish(); }, 7200);
    },
    solved(k) {
      sfx(k === 8 ? 'door' : 'reveal');
      if (k === 9) return true;
      api.toast('✓ ' + T('next.' + k));
      if ([1, 2, 5].includes(k)) setTimeout(() => api.toast('🎒 ' + T('ui.bagCheck')), 2400);
      return true;
    },
    hintProps: (k) => [['ledger', 'sensor', 'terminal'], ['slip', 'shelf', 'steelbox'], ['recorder'], clue().d1 ? ['relay'] : ['door1'], clue().d1 ? ['power'] : ['door1'], clue().d1 ? ['lighttable', 'filmsafe'] : ['door1'],
      clue().d2 ? ['repairlog', 'coupler'] : ['door2'], clue().d2 ? ['gatelog', 'roster'] : ['door2'], ['dispatch'], ['mic']][k] || [],
    reveal(k, a) {
      if (k === 2) return div('tr-row', ...(a || []).map((c, i) => { const b = btn(String(i + 1), () => {}); b.style.background = TAPE_HEX[c]; b.style.color = c === 'yellow' ? '#26292e' : '#fff'; return b; }));
      if (k === 3) return div('tr-grid', ...Array.from({ length: GRID * GRID }, (_, i) => el('button', a.includes(i) ? 'on' : '', a.includes(i) ? String(a.indexOf(i) + 1) : '')));
      if (k === 4) return div('tr-big', `💡 ${a[0]}  📢 ${a[1]}  🎛️ ${a[2]}`);
      if (k === 6) return div('tr-big', '◀ ' + a.map((x) => CAR_ICON[x]).join(' '));
      if (k === 7) return div('tr-big', a.join(' · '));
      if (k === 8) return div('tr-big', `${LINE_ICON[LINES[a.line]]} · ${a.no} · ${CAR_ICON[a.car]}`);
      if (k === 9) return div('tr-big', `${a.train} · ${a.people} · ${T('purpose.' + a.purpose)}`);
      return el('div', 'esc-read', String(a ?? ''));
    },
  };
}
export { CAR_HEX };
