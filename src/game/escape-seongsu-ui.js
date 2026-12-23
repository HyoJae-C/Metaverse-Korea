// The Seongsu escape room's screens (성수 방탈출 「팝업 오픈 전야」): what
// looking into each thing shows and lets you do with your hands, the bag,
// the buttons where you stand, and what the room shows. The frame
// (game/escape-room.js) gives api (see roomApi there); the rules and the
// story: core/escape-seongsu-rules.js. Loaded on walking in.
//
// Hands (Yozi 2026-12-11: "pulling and pushing in detail"): plushies,
// goods, coins, plugs and the figure are dragged to where they go; price
// tags flip; tape and box tape are drawn across with a finger; the gacha's
// handle is turned round; the shutter button is held. A tap works too
// where dragging is hard (a tap picks up, a second tap puts down).
import { makeModels } from './escape-seongsu-models.js';
import {
  COLORS, COLOR_HEX, PRODUCT_ICON, TABLES, SHAPES, SHAPE_ICON, COIN_PROPS, TAPE_HEX, MARK_ICON, LETTERS, PLUGS, PLUG_HEX, TOP_ROW, MS,
} from '../core/escape-seongsu-rules.js';

const CSS = `
.ss-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 8px 0; }
.ss-slot { width: 52px; height: 52px; border-radius: 12px; border: 2px dashed #c9b8c0; display: grid; place-items: center; font-size: 22px; background: #fff8fb; position: relative; }
.ss-slot.full { border-style: solid; }
.ss-coin { display: inline-block; width: 1.1em; height: 1.1em; border-radius: 50%; vertical-align: -0.18em; position: relative; background: radial-gradient(circle at 35% 30%, #fff6c2 0 12%, #ffd54a 32%, #e0a514 72%, #b87d0a 100%); box-shadow: inset 0 0 0 0.09em #c68b0c, inset 0 0 0 0.16em #ffe27a, 0 0.05em 0.1em rgba(0,0,0,.35); }
.ss-coin::after { content: 'B'; position: absolute; inset: 0; display: grid; place-items: center; font: 900 0.6em/1 system-ui, sans-serif; color: #a0700a; text-shadow: 0 1px 0 #ffe9a0; }
.ss-slot .ss-coin { font-size: 34px; }
.ss-slot.hot { border-color: #ff5fa2; background: #ffe4f0; }
.ss-slot small { position: absolute; top: -8px; left: -6px; font-size: 11px; background: #2b2430; color: #fff; border-radius: 8px; padding: 0 5px; }
.ss-chip { width: 48px; height: 48px; border-radius: 50%; display: grid; place-items: center; font-size: 24px; cursor: grab; touch-action: none; user-select: none; box-shadow: 0 2px 0 rgba(0,0,0,.18); border: 2px solid rgba(0,0,0,.08); background: #fff; }
.ss-chip.used { opacity: .25; pointer-events: none; }
.ss-chip.picked { outline: 3px solid #ff5fa2; }
.ss-float { position: fixed; z-index: 9999; pointer-events: none; transform: translate(-50%, -50%) scale(1.15); }
.ss-dot { width: 26px; height: 26px; border-radius: 50%; display: inline-block; border: 2px solid rgba(0,0,0,.1); }
.ss-card { background: #fffdf7; border-radius: 10px; padding: 8px 10px; box-shadow: 0 1px 4px rgba(0,0,0,.15); text-align: center; }
.ss-tag { width: 88px; height: 92px; perspective: 400px; cursor: pointer; }
.ss-tag > div { position: relative; width: 100%; height: 100%; transition: transform .5s; transform-style: preserve-3d; }
.ss-tag.flip > div { transform: rotateY(180deg); }
.ss-tag b, .ss-tag i { position: absolute; inset: 0; backface-visibility: hidden; border-radius: 8px; display: grid; place-items: center; background: #fff; border: 2px solid #f1c4d6; font-style: normal; }
.ss-tag b { font-size: 30px; }
.ss-tag i { transform: rotateY(180deg); font-size: 16px; font-weight: 800; color: #2b2430; align-content: center; gap: 4px; }
.ss-tag i small { font-size: 22px; }
.ss-tag .price { white-space: nowrap; }
.ss-tag u { text-decoration: none; display: inline-block; border: 2px solid #e8505b; border-radius: 50%; padding: 0 3px; margin: 0 1px; }
.ss-box { width: 64px; height: 58px; border-radius: 6px; background: #c99a63; position: relative; display: grid; place-items: center; font-size: 13px; color: #3b2a1b; cursor: pointer; touch-action: none; }
.ss-box .tape { position: absolute; left: 0; right: 0; top: 18px; height: 8px; }
.ss-box .mk { position: absolute; bottom: 3px; left: 4px; font-size: 18px; }
.ss-box .dots { position: absolute; bottom: 1px; right: 4px; font-size: 20px; line-height: 1; letter-spacing: 0; font-weight: 900; color: #2b2430; }
.ss-box.tried { opacity: .35; }
.ss-box.taped .tape { background: #d8a24a !important; height: 12px; top: 0; }
.ss-pack { width: 70px; height: 70px; font-size: 26px; }
.ss-swipe { height: 46px; border-radius: 23px; background: #f1e4d6; position: relative; touch-action: none; margin: 8px auto; max-width: 300px; overflow: hidden; }
.ss-swipe span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 13px; color: #7a6656; pointer-events: none; }
.ss-swipe em { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: #d8a24a; }
.ss-knob { width: 150px; height: 150px; border-radius: 50%; margin: 6px auto; background: radial-gradient(circle, #ff8b93 0 30%, #e8505b 31% 100%); position: relative; touch-action: none; cursor: grab; }
.ss-knob i { position: absolute; width: 30px; height: 30px; border-radius: 50%; background: #fff; left: 60px; top: 6px; box-shadow: 0 2px 0 rgba(0,0,0,.2); }
.ss-ring { width: 120px; height: 120px; border-radius: 50%; margin: 8px auto; display: grid; place-items: center; font-size: 34px; background: conic-gradient(#ff5fa2 var(--p, 0%), #eee 0); touch-action: none; user-select: none; cursor: pointer; }
.ss-ring > span { width: 92px; height: 92px; border-radius: 50%; background: #fff; display: grid; place-items: center; }
.ss-flash { position: fixed; inset: 0; background: #fff; z-index: 9998; pointer-events: none; animation: ss-flash .6s ease-out forwards; }
@keyframes ss-flash { from { opacity: 1; } to { opacity: 0; } }
.ss-count { font-size: 64px; font-weight: 900; text-align: center; color: #ff5fa2; }
.ss-strip { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; background: #fff; padding: 6px; border-radius: 6px; max-width: 220px; margin: 6px auto; box-shadow: 0 2px 6px rgba(0,0,0,.2); }
.ss-strip div { aspect-ratio: 1; background: #3a2e45; border-radius: 4px; display: grid; place-items: center; color: #fff; font-size: 13px; text-align: center; }
.ss-strip .glow { color: #7dff9a; font-size: 34px; font-weight: 900; text-shadow: 0 0 10px #7dff9a; }
.ss-brief { position: fixed; inset: 0; z-index: 70; display: grid; place-items: center; background: rgba(20,14,24,.55); animation: ss-in .25s ease-out; }
.ss-brief > div { width: min(340px, 88vw); background: #fff; border-radius: 22px; padding: 14px 14px 12px; box-shadow: 0 10px 30px rgba(0,0,0,.4); font-size: 15px; line-height: 1.45; color: #2b2430; }
.ss-brief .clock { text-align: center; font: 800 44px/1 system-ui, sans-serif; color: #ff5fa2; letter-spacing: 2px; margin: 4px 0 2px; }
.ss-brief .clock small { display: block; font-size: 12px; letter-spacing: 0; color: #8b7d86; font-weight: 600; margin-top: 4px; }
.ss-brief .from { font-size: 12px; color: #8b7d86; margin: 10px 0 4px; }
.ss-brief p { margin: 6px 0; padding: 8px 12px; background: #fff0f6; border-radius: 4px 14px 14px 14px; }
.ss-brief button { display: block; margin: 10px auto 0; border: 0; border-radius: 14px; padding: 9px 26px; font-weight: 700; background: #ff5fa2; color: #fff; font-size: 15px; }
@keyframes ss-in { from { opacity: 0; transform: scale(.96); } }
.ss-hand { position: fixed; left: 50%; bottom: max(172px, calc(env(safe-area-inset-bottom) + 162px)); transform: translateX(-50%); z-index: 60; background: #2b2430; color: #fff; border-radius: 22px; padding: 6px 8px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.3); }
@media (pointer: coarse) { .ss-hand { bottom: max(258px, calc(env(safe-area-inset-bottom) + 248px)); } } /* (above the action button, never on it) */
.ss-hand button { border: 0; border-radius: 50%; width: 30px; height: 30px; background: #fff; color: #2b2430; font-size: 14px; cursor: pointer; }
.ss-big { font-size: 40px; text-align: center; font-weight: 900; }
.ss-shake { animation: ss-shake .35s; }
@keyframes ss-shake { 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
`;

export function createUi(api) {
  const { el, button, hint, has } = api;
  const T = (k) => api.t('escape.seongsu.' + k);
  if (!document.getElementById('ss-css')) { const s = el('style'); s.id = 'ss-css'; s.textContent = CSS; document.head.append(s); }
  const div = (cls, ...kids) => { const d = el('div', cls); d.append(...kids.filter(Boolean)); return d; };
  const coin = () => el('span', 'ss-coin');
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const n = () => Math.max(1, api.run()?.n || 1);
  const dot = (c) => { const d = el('span', 'ss-dot'); d.style.background = c ? COLOR_HEX[c] : '#eee'; if (!c) d.textContent = '?'; return d; };
  const flash = () => { const f = el('div', 'ss-flash'); document.body.append(f); setTimeout(() => f.remove(), 700); };
  const shake = (node) => { node.classList.remove('ss-shake'); void node.offsetWidth; node.classList.add('ss-shake'); };
  const sfx = (name) => api.game.sfx?.[name]?.();
  // Only my piece of a clue; a teammate's shows as "?".
  const theirs = () => hint(n() > 1 ? T('ui.teamHas') : '');

  // Drag a chip onto a slot (or tap one, then the other). drop(chip, slot) → false to refuse.
  function draggable(chip, slots, drop) {
    let float = null, over = null;
    const at = (e) => {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      return slots.find((s) => s === hit || s.contains(hit)) || null;
    };
    chip.onpointerdown = (e) => {
      e.preventDefault();
      api.typing(true);
      chip.setPointerCapture?.(e.pointerId);
      float = chip.cloneNode(true);
      float.classList.add('ss-float');
      document.body.append(float);
      const move = (ev) => {
        float.style.left = ev.clientX + 'px'; float.style.top = ev.clientY + 'px';
        const s = at(ev);
        if (s !== over) { over?.classList.remove('hot'); over = s; over?.classList.add('hot'); }
      };
      move(e);
      chip.onpointermove = move;
      chip.onpointerup = chip.onpointercancel = (ev) => {
        chip.onpointermove = chip.onpointerup = chip.onpointercancel = null;
        float.remove(); float = null;
        over?.classList.remove('hot'); over = null;
        api.typing(false);
        const s = at(ev);
        if (s) drop(chip, s);
        else if (Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < 8) { // (a tap: pick it up)
          for (const c of chip.parentNode?.children || []) c.classList.remove('picked');
          chip.classList.add('picked');
          for (const sl of slots) sl.onclick = () => { if (chip.classList.contains('picked')) { chip.classList.remove('picked'); drop(chip, sl); } };
        }
      };
    };
  }
  // Draw a finger along a strip (tape, a cutter) to the end.
  function swipe(label, done) {
    const s = div('ss-swipe', el('em'), el('span', null, label));
    const bar = s.firstChild;
    s.onpointerdown = (e) => {
      api.typing(true);
      s.setPointerCapture?.(e.pointerId);
      const r = s.getBoundingClientRect();
      let best = 0;
      s.onpointermove = (ev) => {
        const f = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
        best = Math.max(best, f);
        bar.style.width = (best * 100) + '%';
      };
      s.onpointerup = s.onpointercancel = () => {
        s.onpointermove = s.onpointerup = s.onpointercancel = null;
        api.typing(false);
        if (best > 0.85) { sfx('tap'); done(); } else bar.style.width = '0';
      };
    };
    return s;
  }
  // Hold for ms (a ring fills); done() when full.
  function hold(icon, ms, done) {
    const ring = div('ss-ring', div(null, el('span', null, icon)));
    let t0 = 0, raf = 0;
    const stop = () => { cancelAnimationFrame(raf); t0 = 0; ring.style.setProperty('--p', '0%'); api.typing(false); };
    ring.onpointerdown = (e) => {
      e.preventDefault();
      api.typing(true);
      t0 = performance.now();
      const step = () => {
        const f = (performance.now() - t0) / ms;
        ring.style.setProperty('--p', Math.min(100, f * 100) + '%');
        if (f >= 1) { stop(); done(); return; }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    ring.onpointerup = ring.onpointerleave = ring.onpointercancel = () => { if (t0) stop(); };
    return ring;
  }
  async function move(what, arg, { ok, bad } = {}) {
    const d = await api.act(what, arg);
    if (d.error === 'wait') api.toast('⏳ ' + T('ui.wait'));
    else if (d.status === 'stage' || d.error === 'stage') { if (bad) bad(d); }
    else if (d.right === false || d.wrong) { sfx('bump'); if (bad) bad(d); }
    else if (ok) ok(d);
    api.redraw();
    return d;
  }

  // --- 0 the shelf ----------------------------------------------------------
  function shelfView() {
    const c = clue();
    if (has(done(), 0)) return [hint(T('ui.shelfDone')), div('ss-row', ...c.shelf.map(dot))];
    const plan = div('ss-card', el('b', null, '📋'), div('ss-row', ...c.shelf.map((x, i) => { const d = dot(x); d.title = String(i + 1); return d; })));
    const slots = [0, 1, 2, 3].map((i) => { const s = div('ss-slot', el('small', null, String(i + 1))); s.dataset.i = i; return s; });
    const put = Array(4).fill(null);
    const chips = COLORS.map((col) => { const ch = div('ss-chip', null); ch.textContent = '🐶'; ch.style.background = COLOR_HEX[col]; ch.dataset.c = col; return ch; });
    const board = div('ss-row', ...slots);
    const tray = div('ss-row', ...chips);
    const draw = () => slots.forEach((s, i) => {
      s.classList.toggle('full', !!put[i]);
      s.style.background = put[i] ? COLOR_HEX[put[i]] : '';
      s.lastChild.nodeType === 3 && s.lastChild.remove();
      if (put[i]) s.append('🐶');
      chips.forEach((ch) => ch.classList.toggle('used', put.includes(ch.dataset.c)));
    });
    const reset = () => { put.fill(null); slots.forEach((s) => { s.textContent = ''; s.append(el('small', null, String(+s.dataset.i + 1))); }); draw(); };
    slots.forEach((s) => { s.ondblclick = () => { put[+s.dataset.i] = null; reset(); }; });
    for (const ch of chips) draggable(ch, slots, (chip, s) => {
      put[+s.dataset.i] = chip.dataset.c;
      sfx('tap');
      slots.forEach((sl, i) => { sl.textContent = ''; sl.append(el('small', null, String(i + 1))); });
      draw();
      if (put.every(Boolean)) move('shelf', { order: [...put] }, { bad: () => { shake(board); setTimeout(reset, 400); } });
    });
    return [hint(T('ui.shelf')), plan, n() > 1 && c.shelf.includes(null) ? theirs() : null, board, tray, button('', '↩ ' + T('ui.again'), reset)].filter(Boolean);
  }

  // --- 1 the register, the tags, the door to B --------------------------------
  function registerView() {
    const c = clue(), D = done();
    if (!has(D, 0)) return [hint('🔒 ' + T('ui.registerLocked'))];
    if (!c.register) return [hint('🔒 ' + T('ui.registerLocked'))];
    return [div('ss-card', el('b', null, '🧾 BORI POP-UP'), ...receiptRows(c)), c.receipt.includes(null) ? theirs() : null, hint('🏷️ ' + T('ui.receiptHow'))].filter(Boolean);
  }
  const receiptRows = (c) => c.receipt.map((p, i) => div('ss-row', el('span', null, `${i + 1}.`), el('span', 'ss-big', p ? PRODUCT_ICON[p] : '❔'), el('span', null, '₩ ?,???')));
  function tagsView(table) {
    const c = clue();
    return [hint(T('ui.tags')), div('ss-row', ...TABLES[table].map((p) => {
      const g = c.tags?.[p];
      const tag = div('ss-tag', div(null, el('b', null, PRODUCT_ICON[p]), el('i')));
      if (g) {
        const lead = String(g.price / 1000), back = tag.querySelector('i');
        const line = el('span', 'price'); // (one line: the back is a grid and would stack loose pieces)
        line.append('₩');
        [...lead].forEach((d, i) => { if (i === g.at) line.append(Object.assign(el('u'), { textContent: d })); else line.append(d); });
        line.append(',000');
        back.append(el('small', null, PRODUCT_ICON[p]), line);
      }
      tag.onclick = () => { tag.classList.toggle('flip'); sfx('tap'); };
      return tag;
    }))];
  }
  function doorView(k, prev) {
    const D = done();
    if (has(D, k)) return [hint('🔓 ' + T('ui.open'))];
    if (!api.ready(k)) return [hint('🔒 ' + T(k === 1 ? 'ui.door1' : 'ui.door2'))];
    const c = clue();
    const extra = k === 5 ? div('ss-row', ...[['🔴', c.red], ['🟢', c.green], ['🔵', c.blue]].map(([e, v]) => el('span', 'ss-big', `${e}${v ?? '?'}`))) : null;
    return [hint(T(k === 1 ? 'ui.door1' : 'ui.door2')), extra, ...api.lock({ k, min: 3, max: 3 })].filter(Boolean);
  }

  // --- 2 packing --------------------------------------------------------------
  // Which box each item goes in is read off tonight's orders on the staff board
  // (Yozi 2026-12-11: "see it on something like an order sheet"), not told at the table.
  function ordersView() {
    const c = clue();
    if (!has(done(), 1) || !c.pack) return [];
    const slips = c.pack.map((p, i) => div('ss-card', el('small', null, `ORDER #${1021 + i * 7}`), el('div', 'ss-big', `${PRODUCT_ICON[p]} ▸ ${c.order[i] ? SHAPE_ICON[c.order[i]] : '❔'}`)));
    slips.forEach((x, i) => { x.style.cssText = `transform:rotate(${[-3, 2, -1, 3][i]}deg);min-width:96px`; x.lastChild.style.fontSize = '26px'; });
    return [div('ss-row', ...slips), c.order.includes(null) ? theirs() : null].filter(Boolean);
  }
  function packView() {
    const c = clue();
    if (has(done(), 2)) return [hint(T('ui.packDone'))];
    const boxes = SHAPES.map((s) => { const b = div('ss-box ss-pack'); b.dataset.s = s; b.append(el('span', null, SHAPE_ICON[s])); return b; });
    const into = {}; // shape → product
    const chips = c.pack.map((p) => { const ch = div('ss-chip'); ch.textContent = PRODUCT_ICON[p]; ch.dataset.p = p; return ch; });
    const tapes = div(null);
    const draw = () => {
      boxes.forEach((b) => { b.lastChild.textContent = SHAPE_ICON[b.dataset.s] + (into[b.dataset.s] ? ' ' + PRODUCT_ICON[into[b.dataset.s]] : ''); });
      chips.forEach((ch) => ch.classList.toggle('used', Object.values(into).includes(ch.dataset.p)));
      tapes.replaceChildren();
      if (Object.keys(into).length === 4) {
        tapes.append(swipe('📦 ' + T('ui.tape'), () => {
          boxes.forEach((b) => b.classList.add('taped'));
          move('pack', { shapes: c.pack.map((p) => Object.keys(into).find((s) => into[s] === p)) }, {
            bad: () => { shake(row); for (const s of Object.keys(into)) delete into[s]; boxes.forEach((b) => b.classList.remove('taped')); draw(); },
          });
        }));
      }
    };
    for (const ch of chips) draggable(ch, boxes, (chip, b) => {
      for (const s of Object.keys(into)) if (into[s] === chip.dataset.p) delete into[s];
      into[b.dataset.s] = chip.dataset.p;
      sfx('tap');
      draw();
    });
    const row = div('ss-row', ...boxes);
    draw();
    return [hint(T('ui.pack')), row, div('ss-row', ...chips), tapes,
      button('', '↩ ' + T('ui.again'), () => { for (const s of Object.keys(into)) delete into[s]; draw(); })].filter(Boolean);
  }
  const digitView = (icon, v) => div('ss-card', el('div', 'ss-big', `${icon} ${v ?? '?'}`), v == null ? theirs() : null);

  // --- 3 the photo booth -------------------------------------------------------
  let counting = false;
  function stripView(r) {
    const c = r.clue || {};
    const names = (r.names || []).slice(0, 4);
    const inside = 1 + api.peers().filter((p) => Math.abs(p.x + 4.7) < 1 && Math.abs(p.z - 2.4) < 1).length;
    const team = n() > 1 && inside >= n(); // (everyone squeezed in: the team's own four frames)
    const frames = [0, 1, 2].map((i) => div(null, el('span', null, team ? `${['😆', '✌️', '🫶'][i]}\n${names.join(' · ')}` : ['😊', '😮', '😆'][i])));
    const last = div(c.green != null ? 'glow' : null, el('span', null, c.green != null ? String(c.green) : '❔'));
    return div('ss-strip', ...frames, last);
  }
  function boothView() {
    const r = api.run(), D = done();
    if (!has(D, 1)) return [hint('💤 ' + T('ui.off'))];
    if (has(D, 3)) return [hint(T('ui.photoDone')), stripView(r), clue().green == null ? theirs() : null].filter(Boolean);
    const box = div(null);
    const go = () => {
      if (counting) return;
      counting = true;
      api.typing(true);
      let k = 3;
      const tick = () => {
        box.replaceChildren(el('div', 'ss-count', String(k)));
        sfx('tap');
        if (k-- > 0) { setTimeout(tick, 700); return; }
        flash(); sfx('reveal');
        counting = false;
        api.typing(false);
        move('photo', {}, { ok: () => api.toast('📸 ' + T('ui.photo')) });
      };
      tick();
    };
    box.append(button('primary', '📸 ' + T('ui.shoot'), go));
    return [hint(n() > 1 ? T('ui.boothTeam') : T('ui.booth')), box];
  }

  // --- 4 the gacha ------------------------------------------------------------
  let coinsIn = 0, capsule = 0;
  function gachaView() {
    const c = clue(), D = done();
    if (!has(D, 1)) return [hint('💤 ' + T('ui.off'))];
    if (has(D, 4)) {
      if (capsule < 2) {
        const cap = div('ss-big', el('span', null, capsule ? '🟣' : '🔵'));
        cap.style.cursor = 'pointer';
        cap.onclick = () => { capsule++; sfx('tap'); api.redraw(); };
        return [hint(T('ui.twist')), cap];
      }
      return [hint(T('ui.capsule')), digitView('🔵', c.blue)];
    }
    const slots = [0, 1, 2].map((i) => { const s = div('ss-slot' + (i < coinsIn ? ' full' : '')); if (i < coinsIn) s.append(coin()); return s; });
    const out = [div('ss-row', ...slots)];
    if (coinsIn >= 3) {
      const knob = div('ss-knob', el('i'));
      let turned = 0, last = null;
      knob.onpointerdown = (e) => {
        api.typing(true);
        knob.setPointerCapture?.(e.pointerId);
        const r = knob.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        last = Math.atan2(e.clientY - cy, e.clientX - cx);
        knob.onpointermove = (ev) => {
          const a = Math.atan2(ev.clientY - cy, ev.clientX - cx);
          let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
          last = a;
          if (d > 0) turned += d; // (clockwise only, like the real thing)
          knob.style.transform = `rotate(${turned}rad)`;
          if (turned > Math.PI * 1.8) {
            knob.onpointermove = null;
            sfx('reveal');
            move('gacha', {}, { ok: () => { capsule = 0; api.toast('🔵 ' + T('ui.capsuleOut')); } });
          }
        };
        knob.onpointerup = knob.onpointercancel = () => { knob.onpointermove = knob.onpointerup = null; api.typing(false); };
      };
      out.push(hint('↻ ' + T('ui.turn')), knob);
    }
    return out;
  }

  // --- 6 the stock room ---------------------------------------------------------
  let opening = null; // the box being opened
  function slipCard(c) {
    const [tape, mark, dots] = c.slip || [];
    const sw = (col) => { const s = el('span', 'ss-dot'); s.style.background = col ? TAPE_HEX[col] : '#eee'; s.style.borderRadius = '3px'; if (!col) s.textContent = '?'; return s; };
    return div('ss-card', el('b', null, '📝 BORI ★ LIMITED'), div('ss-row', sw(tape), el('span', 'ss-big', mark ? MARK_ICON[mark] : '❔'), el('span', 'ss-big', dots ? '•'.repeat(dots) : '❔')));
  }
  function stockView() {
    const c = clue(), D = done();
    if (!has(D, 5)) return [];
    if (has(D, 6)) return [hint(T('ui.boxDone'))];
    if (lowering != null) {
      const i = lowering;
      return [swipe('🛒 ' + T('ui.lower'), () => { lowering = null; down = i; sfx('tock'); api.redraw(); setTimeout(() => { if (down === i) { opening = i; api.redraw(); } }, 1400); }), button('', '↩', () => { lowering = null; api.redraw(); })];
    }
    if (opening != null) {
      const i = opening;
      return [hint(T('ui.cut')), swipe('🔪 ' + T('ui.cutLine'), () => {
        opening = null;
        move('box', { i }, { ok: () => { sfx('cheer'); api.toast('🏆 ' + T('ui.found')); }, bad: (d) => { if (d.wrong) api.toast('📦 ' + T('ui.empty')); } });
      }), button('', '↩', () => { opening = null; api.redraw(); })];
    }
    const grid = div(null);
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(4,64px);gap:8px;justify-content:center;margin:8px 0';
    c.boxes.forEach(([tape, mark, dots], i) => {
      const b = div('ss-box' + (c.tried.includes(i) ? ' tried' : ''));
      const tp = el('div', 'tape'); tp.style.background = TAPE_HEX[tape];
      b.append(tp, Object.assign(el('span', 'mk'), { textContent: MARK_ICON[mark] }), Object.assign(el('span', 'dots'), { textContent: '•'.repeat(dots) }));
      if (i < TOP_ROW) b.append(Object.assign(el('span'), { textContent: '⬆' }));
      b.onclick = () => {
        if (c.tried.includes(i)) return;
        if (i < TOP_ROW && !truckUsed && !c.lifted.includes(i)) { lifting = i; api.redraw(); return; }
        if (i < TOP_ROW && truckUsed && down !== i && !c.lifted.includes(i)) { lowering = i; api.redraw(); return; }
        opening = i; api.redraw();
      };
      grid.append(b);
    });
    const out = [slipCard(c), (c.slip || []).includes(null) ? theirs() : null, hint(T('ui.stock')), grid];
    if (lifting != null) out.push(...liftView(lifting));
    return out.filter(Boolean);
  }
  let lifting = null, truckUsed = false, lowering = null, down = -1;
  // Nothing has to be done together, in a team too (Yozi 2026-12-12): the top boxes come down by the hand truck.
  const liftView = () => [hint('🏋️ ' + T('ui.heavySolo'))];

  // --- 7 the neon -------------------------------------------------------------
  function panelView() {
    const c = clue(), D = done();
    if (!has(D, 6)) return [hint('💤 ' + T('ui.dead'))];
    if (has(D, 7)) return [hint('💡 ' + T('ui.neonOn'))];
    const card = div('ss-card', el('b', null, '🔌'), div('ss-row', ...LETTERS.map((l, i) => div(null, el('b', null, l), dotOf(c.wiring[i])))));
    if (c.wired) return [card, hint('🕹️ ' + T('ui.lever'))];
    const sockets = LETTERS.map((l, i) => { const s = div('ss-slot', el('small', null, l)); s.dataset.i = i; return s; });
    const put = Array(4).fill(null);
    const plugs = PLUGS.map((p) => { const ch = div('ss-chip'); ch.style.background = PLUG_HEX[p]; ch.textContent = '🔌'; ch.dataset.p = p; return ch; });
    const draw = () => {
      sockets.forEach((s, i) => { s.style.background = put[i] ? PLUG_HEX[put[i]] : ''; s.classList.toggle('full', !!put[i]); });
      plugs.forEach((ch) => ch.classList.toggle('used', put.includes(ch.dataset.p)));
    };
    const row = div('ss-row', ...sockets);
    for (const ch of plugs) draggable(ch, sockets, (chip, s) => {
      const i = +s.dataset.i;
      for (let j = 0; j < 4; j++) if (put[j] === chip.dataset.p) put[j] = null;
      put[i] = chip.dataset.p;
      sfx('tap');
      draw();
      if (put.every(Boolean)) move('wire', { plugs: [...put] }, { ok: () => api.toast('🔌 ' + T('ui.wired')), bad: () => { shake(row); put.fill(null); setTimeout(draw, 400); } });
    });
    return [card, c.wiring.includes(null) ? theirs() : null, hint(T('ui.plugs')), row, div('ss-row', ...plugs)].filter(Boolean);
  }
  const dotOf = (p) => { const d = el('span', 'ss-dot'); d.style.background = p ? PLUG_HEX[p] : '#eee'; if (!p) d.textContent = '?'; return d; };

  // --- 8 the case, the shutter ---------------------------------------------------
  function caseView() {
    const c = clue(), D = done();
    if (!has(D, 6)) return [hint(T('ui.caseEmpty'))];
    if (c.placed) return [hint('✨ ' + T('ui.placed'))];
    const slot = div('ss-slot'); slot.style.cssText = 'width:110px;height:110px;font-size:40px';
    slot.textContent = '🔲';
    return [div('ss-row', slot)];
  }
  function shutterView() {
    const c = clue();
    if (!api.ready(8) || !c.placed) return [hint(T(api.ready(8) ? 'ui.shutterFirst' : 'ui.shutterLocked'))];
    return [hint(T('ui.shutter')), hold('⏫', 3000, () => move('shutter', {}))];
  }

  // --- the hand (Yozi 2026-12-11: "use the coins with 'use'", "BORI held in my
  // hand from the bag", "and don't tell me"): a thing found goes in the bag;
  // taken in hand from there, it is used on whatever I look into. Nothing says
  // where it goes: the wrong place does nothing (and costs nothing); hints still tell.
  // The coins are drawn as a gold coin (Yozi 2026-12-12: "a coin picture, not ₩"):
  // the game turns every 🪙 in text into ₩, so they are never written as 🪙 here.
  const HAND = { key: '🔑', truck: '🛒', bori: '🏆' };
  const icon = (k) => (k === 'coins' ? coin() : HAND[k]);
  let hand = null, chip = null;
  const handOk = (k) => {
    const c = clue(), D = done();
    if (k === 'key') return has(D, 0) && !c.register;
    if (k === 'coins') return (c.found?.length || 0) > coinsIn && !has(D, 4);
    if (k === 'truck') return !!c.truck && !truckUsed && !has(D, 6);
    if (k === 'bori') return has(D, 6) && !c.placed;
    return false;
  };
  function showHand() {
    if (hand && (!handOk(hand) || !api.playing())) hand = null;
    if (!hand) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = div('ss-hand'); document.body.append(chip); }
    if (chip.dataset.k === hand) return;
    chip.dataset.k = hand;
    chip.replaceChildren(div(null, '✋ ', icon(hand)), button('', '✕', () => { hand = null; showHand(); api.redraw(); }));
  }
  // The story when the game starts (Yozi 2026-12-12: "show the background well:
  // it's 9:40! Find the missing BORI before 10, put it out and open the shop").
  // The manager's messages, after the title; a tap or 14 s closes it. Once a run.
  let briefed = null;
  function brief(r) {
    if (!r?.id || briefed === r.id) return;
    briefed = r.id;
    const key = 'ss-brief-' + r.id;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* (private mode) */ }
    let waited = 0;
    const wait = setInterval(() => { // (shown once the title and "ESCAPE!" are gone)
      waited += 300;
      if (document.querySelector('.esc-splash') && waited < 9000) return;
      clearInterval(wait);
      if (!api.playing()) return;
      const box = div(null, div('clock', '09:40', el('small', null, T('brief.when'))), el('div', 'from', '📱 ' + T('brief.from')),
        ...[1, 2, 3].map((i) => el('p', null, T('brief.' + i))));
      const ok = el('button', null, T('brief.go'));
      box.append(ok);
      const s = div('ss-brief', box);
      const shut = () => { s.remove(); };
      s.onclick = shut;
      document.body.append(s);
      sfx('tap');
      setTimeout(shut, 14000);
    }, 300);
  }
  const take = (k) => () => { hand = k; sfx('tap'); showHand(); api.close(); };
  function useHere(id) {
    const k = hand;
    const nothing = () => { sfx('bump'); api.toast((HAND[k] || '✋') + ' ' + T('ui.nothing')); };
    hand = null; showHand();
    if (k === 'key' && id === 'register') return move('register', {}, { ok: () => { sfx('reveal'); api.toast('🧾 ' + T('ui.gotReceipt')); } });
    if (k === 'coins' && id === 'gacha' && has(done(), 1)) { coinsIn = Math.min(3, clue().found?.length || 0); sfx('tap'); api.redraw(); return; }
    if (k === 'truck' && id === 'stock' && has(done(), 5)) { truckUsed = true; sfx('tap'); api.redraw(); return; }
    if (k === 'bori' && id === 'case') return move('place', {}, { ok: () => { sfx('cheer'); api.toast('✨ ' + T('ui.placed')); } });
    nothing();
    api.redraw();
  }

  // --- what each thing holds ------------------------------------------------------
  const HOLDS = {
    shelf: shelfView, register: registerView, table1: () => tagsView('table1'), table2: () => tagsView('table2'),
    door1: () => doorView(1), door2: () => doorView(5), staffboard: ordersView, packing: () => (has(done(), 1) ? packView() : []),
    printer: () => (has(done(), 2) ? [hint(T('ui.label')), digitView('🔴', clue().red)] : [hint('💤 ' + T('ui.idle'))]),
    booth: boothView, gacha: gachaView,
    mdesk: () => (has(done(), 5) ? [slipCard(clue()), (clue().slip || []).includes(null) ? theirs() : null].filter(Boolean) : [hint('💻 ' + T('ui.laptop'))]),
    stock: stockView,
    truck: () => (has(done(), 5) && !has(done(), 6) && !clue().truck ? [button('primary', '🛒 ' + T('ui.takeTruck'), () => move('truck', {}, { ok: () => api.toast('🎒 ' + T('ui.bagCheck')) }))] : []),
    panel: panelView, case: caseView, shutter: shutterView,
    neon: () => [hint(has(done(), 7) ? '💡 ' + T('ui.neonOn') : '💤 ' + T('ui.neonOff'))],
  };

  // The close-ups (game/escape-seongsu-models.js): what each shows open, the doors' wheels, the shutter by hand.
  const models = makeModels(() => ({ c: clue(), d: done(), n: n() }));
  const DIAL = { door1: 1, door2: 5 };
  function closeup(id, r, playing) {
    const D = r?.state === 'clear' ? 511 : r?.done || 0;
    const open = id === 'door1' ? has(D, 1) : id === 'door2' ? has(D, 5) : id === 'shutter' ? has(D, 8) : false;
    const c = clue();
    const canLift = playing && api.ready(8) && c.placed;
    return {
      open, dial: DIAL[id],
      doing: id === 'shutter' && canLift ? { label: '⬆ ' + T('ui.pushUp'), done: () => move('shutter', {}) } : null,
    };
  }

  // The room's own music (core/music.js recipes, no file): a bright little shop
  // tune before the opening, and the same key hurried in the last five minutes.
  const tune = {
    id: 'escape-seongsu', bpm: 104, swing: 1.08,
    chords: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]], pad: true,
    bass: [48, 45, 41, 43], bassHits: [[0, 0, 1.4], [4, 0, 1.2]],
    kick: [0, 4], snare: [], rim: [2, 6], hat: null,
    scale: [72, 74, 76, 79, 81, 84], melodyFrom: 0, melody: 0.5, lead: 'pluck',
  };
  const rush = {
    id: 'escape-seongsu-rush', bpm: 138, swing: 1,
    chords: [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]],
    bass: [48, 43, 45, 41], octaveBass: true,
    kick: [0, 2, 4, 6], snare: [4], rim: [3, 7], hat: 'all',
    scale: [72, 74, 76, 79, 81], melodyFrom: 8, melody: 0.36, lead: 'pluck',
  };

  return {
    models, closeup, tune, rush,
    holds: (id) => {
      const useBtn = (at) => { const b = button('primary', '', () => useHere(at)); b.append('✋ ', icon(hand), ' ' + T('ui.use')); return b; };
      showHand();
      const own = HOLDS[id] ? HOLDS[id]() : [];
      return hand ? [div('ss-row', useBtn(id)), ...own] : own;
    },
    // Looking into a place a coin might be: the server says if one is there.
    async look(id) {
      if (!COIN_PROPS.includes(id) || has(done(), 4)) return null;
      const d = await api.act('find', { prop: id });
      if (d.status && d.status !== 'ok') return null;
      if (d.got) { if (!d.again) sfx('reveal'); return div(null, coin(), ` ${T('ui.coin')} (${clue().found?.length || 0} / 3)`); }
      return d.again ? null : T('ui.noCoin');
    },
    bag(r, item) {
      const c = r.clue || {}, D = r.done;
      let any = false;
      const add = (...a) => { any = true; item(...a); };
      const holdIt = (k) => { if (!handOk(k)) return null; const b = button('primary', '✋ ' + T('ui.hold'), take(k)); b.dataset.hand = k; return b; };
      if (has(D, 0) && !c.register) add('🔑', 'key', holdIt('key'));
      if (c.receipt && !has(D, 1)) add('🧾', 'receipt', ...receiptRows(c), hint('🏷️ ' + T('ui.receiptHow')));
      if ((has(D, 1) || c.found?.length) && !has(D, 4)) { const left = Math.max(0, (c.found?.length || 0) - coinsIn); add(coin(), 'coins', div('ss-big', ...(left ? Array.from({ length: left }, coin) : ['·'])), holdIt('coins')); }
      if (has(D, 2) && !has(D, 5)) add('🔴', 'label', digitView('🔴', c.red));
      if (has(D, 3)) add('📸', 'photo', stripView(r));
      if (has(D, 4) && !has(D, 5)) add('🔵', 'capsule', digitView('🔵', c.blue));
      if (has(D, 5) && !has(D, 6)) add('📝', 'slip', slipCard(c));
      if (has(D, 5) && c.truck && !truckUsed && !has(D, 6)) add('🛒', 'truck', holdIt('truck'));
      if (has(D, 6) && !c.placed) add('🏆', 'bori', holdIt('bori'));
      if (has(D, 6) && !has(D, 7)) add('🔌', 'wiring', div('ss-row', ...LETTERS.map((l, i) => div(null, el('b', null, l), dotOf(c.wiring?.[i])))));
      return any;
    },
    // Where I stand: the levers (one is enough, in a team too).
    action(p, r, L) {
      const c = r.clue || {};
      const near = (q, d) => Math.hypot(p.x - q.x, p.z - q.z) < d;
      if (api.ready(7) && c.wired) for (const i of [0, 1]) if (near(L.levers[i], 1.8)) {
        return { key: 'ss-lever' + i, label: '🕹️ ' + T('ui.pull'), run: () => { pulled[i] = Date.now(); sfx('tap'); move('lever', { i }, { ok: () => api.toast('💡 ' + T('ui.neonOn')) }); } };
      }
      return null;
    },
    dress(built, r, { playing, now }) {
      const b = built.escape || built, c = r?.clue || {}; // (the frame passes the room's escape part)
      showHand();
      if (r?.state === 'clear') { b.set({ open: [true, true, true], shelf: ['pink', 'mint', 'yellow', 'sky'], cart: false, figure: true, neon: true, power: true, levers: [true, true], shutter: true, box: -1, truck: 'home', down: -1 }); return; }
      if (!playing) { truckUsed = false; down = -1; lowering = null; b.set({ open: [false, false, false], shelf: null, cart: true, figure: false, neon: false, power: false, levers: [false, false], shutter: false, box: -1, truck: 'home', down: -1 }); return; }
      brief(r);
      const D = r.done;
      b.set({
        open: [api.atMe().z > b.layout.walls[0] - 0.9, has(D, 1), has(D, 5)],
        shelf: has(D, 0) ? c.shelf : null, cart: !has(D, 0), figure: !!c.placed,
        neon: has(D, 7), power: !!c.wired || has(D, 7),
        levers: has(D, 7) ? [true, true] : [0, 1].map((i) => now - (pulled[i] || 0) < MS.leverSolo),
        shutter: false, box: has(D, 6) ? c.box ?? -1 : -1,
        truck: truckUsed || down >= 0 ? 'shelf' : 'home', down: has(D, 6) && c.box !== down ? -1 : down,
      });
    },
    // Out: the shutter rolls up on the morning street (the dress of a clear game), a beat to see it, then back to the lobby for the result.
    finale(finish) {
      const b = api.built();
      if (b) (b.escape || b).set({ shutter: true, neon: true, figure: true, power: true, levers: [true, true] });
      const sh = api.layout()?.props.find((q) => q.id === 'shutter');
      if (sh) api.game.warp?.(sh.x + 3.4, sh.z, -Math.PI / 2); // (facing the shutter as it goes up)
      sfx('cheer');
      api.toast('☀️ ' + T('ui.morning'));
      setTimeout(() => {
        const L = api.layout();
        if (L) api.game.warp?.(L.out.x, L.out.z, 0);
        finish();
      }, 3200);
    },
    solved(k) {
      sfx('reveal');
      api.toast('✓ ' + T('next.' + k));
      if (k === 0) api.toast('🎒 ' + T('ui.bagCheck'));
      return true;
    },
    hintProps(k, level) {
      const at = [['shelf'], ['register', 'table1', 'table2', 'door1'], ['staffboard', 'packing'], ['booth'], level >= 2 ? ['gacha', ...COIN_PROPS] : ['gacha'],
        ['door2'], ['mdesk', 'stock', ...(clue().truck ? [] : ['truck'])], ['panel'], ['case', 'shutter']];
      return at[k] || [];
    },
    reveal(k, a) {
      if (k === 3) return el('div', 'esc-read', `📸 ${T('ui.booth')} → 🟢`);
      if (k === 8) return el('div', 'esc-read', `🏆 ${T('item.bori')} · ${T('ui.hold')} → 🗄️ ${T('ui.use')} → ⬆️ ${T('ui.shutter')}`);
      if (k === 0 || k === 7) return div('ss-row', ...(Array.isArray(a) ? a : []).map((x) => (k === 0 ? dot(x) : div(null, el('b', null, String(x).split(':')[0]), dotOf(String(x).split(':')[1])))));
      if (k === 2) return div('ss-row', ...(a || []).map((x) => { const [p, s] = String(x).split(':'); return el('span', 'ss-big', PRODUCT_ICON[p] + SHAPE_ICON[s]); }));
      if (k === 4) return div('ss-row', ...(a || []).map((x) => div(null, coin(), ' ' + api.t('escape.seongsu.prop.' + x).split(/[.。]/)[0])));
      if (k === 6) return el('div', 'ss-big', `⬆${Math.floor(a / 4) + 1} ↔${(a % 4) + 1}`);
      return el('div', 'esc-read', Array.isArray(a) ? a.join(' ') : String(a ?? ''));
    },
  };
}
const pulled = [0, 0];
