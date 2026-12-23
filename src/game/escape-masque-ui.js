// 「자정의 가면무도회」's screens: what looking into each thing shows and lets
// you do, the bag and the hand, the masks worn, the waltz walked on the
// floor's tiles, and the ending. The frame (game/escape-room.js) gives api
// (see roomApi there); the rules: core/escape-masque-rules.js; the close-ups:
// escape-masque-models.js; the room: core/escape-masque.js. Loaded on walking in.
//
// A picked thing is never used by itself: it is taken from the bag into the
// hand and used on a thing (Yozi 2026-12-12); a mask is put on from the bag.
// A thing that is shut says only what is seen; the 💡 button gives the way.
import { masqueModels } from './escape-masque-models.js';
import { Group } from 'three';
import { DANCE, MASK_HEX, FEATHER_HEX, makeMask } from '../core/escape-masque.js';
import { STEPS, N, TIERS, SLICES, TEETH, GUESTS, SWAP_AT, START_MIN, SIGNS, looksAt, tradesBy } from '../core/escape-masque-rules.js';

const CSS = `
.mq-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 8px 0; align-items: center; }
.mq-btn { min-width: 48px; min-height: 48px; border-radius: 12px; border: 2px solid rgba(0,0,0,.15); background: #fff; color: #4e1222; font: inherit; font-weight: 800; font-size: 16px; padding: 6px 10px; cursor: pointer; touch-action: manipulation; }
.mq-btn.on { border-color: #d4af37; background: #fff3c9; }
.mq-big { font-size: 28px; text-align: center; font-weight: 800; line-height: 1.3; }
.mq-step { display: flex; align-items: center; gap: 8px; justify-content: center; margin: 4px 0; }
.mq-step b { min-width: 30px; text-align: center; font-size: 22px; }
.mq-card { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; margin: 8px 0; }
.mq-card div { background: #f6eedb; border: 1px solid #b89b6a; border-radius: 6px; padding: 4px 2px; text-align: center; font-size: 15px; line-height: 1.35; color: #2a2420; }
.mq-card b { display: block; font-size: 13px; }
.mq-sign { display: flex; gap: 6px; align-items: center; justify-content: center; font-size: 18px; margin: 2px 0; }
.mq-sign i { width: 16px; height: 16px; border-radius: 50%; display: inline-block; border: 1px solid rgba(0,0,0,.3); }
.mq-hand { position: fixed; left: 50%; bottom: max(172px, calc(env(safe-area-inset-bottom) + 162px)); transform: translateX(-50%); z-index: 6; background: #4e1222; color: #fff; border-radius: 22px; padding: 6px 6px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.4); border: 1px solid #d4af37; }
@media (pointer: coarse) { .mq-hand { bottom: max(258px, calc(env(safe-area-inset-bottom) + 248px)); } } /* (above the action button, never on it) */
body:has(.esc-panel:not([hidden])) .mq-hand { display: none; } /* (an open panel has its own "use" button) */
.mq-hand button { border: 0; border-radius: 50%; width: 44px; height: 44px; background: #fff; color: #4e1222; font-size: 16px; cursor: pointer; }
`;

const ICON = { invite: '💌', silver: '🎭', gold: '🎭', card: '📇', tray: '🍽️', knife: '🔪', key: '🗝️', g0: '⚙️', g1: '⚙️', g2: '⚙️' };
const HOLDABLE = ['card', 'tray', 'knife', 'key', 'g0', 'g1', 'g2'];
const DOT = { red: '🔴', blue: '🔵', green: '🟢', purple: '🟣', white: '⚪' };
const MASK_DOT = { silver: '🥈', gold: '🥇' };
const SIGN_ICON = { glass: { champagne: '🥂', water: '💧' }, glove: { white: '🤍', black: '🖤' }, shoe: { heel: '👠', flat: '👞' }, brooch: { star: '★', moon: '☾' } };
const look = (l) => (l ? MASK_DOT[l.mask] + DOT[l.feather] : '');
const signIcon = (a, v) => (a === 'feather' ? DOT[v] : SIGN_ICON[a][v]);
// The things on the balcony are looked into from up there only, and the floor's from below.
const UP = new Set(['glasses', 'fans', 'glitter', 'planter', 'vipsofa']);
const TABLE_IDS = ['table1', 'table2', 'table3'];
const RACKS = { coats: 0, coats2: 1, coats3: 2 };

export function createUi(api) {
  const { el, button, hint, has } = api;
  const T = (k, o) => api.t('escape.masque.' + k, o);
  if (!document.getElementById('mq-css')) { const s = el('style'); s.id = 'mq-css'; s.textContent = CSS; document.head.append(s); }
  const div = (cls, ...kids) => { const d = el('div', cls); d.append(...kids.filter((x) => x != null)); return d; };
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const items = () => clue().items || [];
  const sfx = (name) => api.game.sfx?.[name]?.();
  const btn = (text, fn, on = false) => button('mq-btn' + (on ? ' on' : ''), text, fn);
  const say = (k, o) => hint(T(k, o));
  function sendButton(text, ok, fn) { const b = button('primary', text, async () => { if (b.disabled) return; b.disabled = true; await fn(); b.disabled = false; }); b.disabled = !ok; return div('mq-row', b); }
  async function move(what, arg, { ok, bad } = {}) {
    const d = await api.act(what, arg);
    if (d.error === 'wait') api.toast('⏳ ' + T('ui.wait'));
    else if (d.error === 'stage' || d.status === 'stage') { /* (done already, or not open yet: the next look shows it) */ }
    else if (d.right === false || d.wrong) { sfx('bump'); api.toast(typeof bad === 'function' ? bad(d) : bad || T('ui.nothing')); }
    else if (ok) ok(d);
    return d;
  }
  // The game's own minute (0 at 23:15), by the time left: a penalty moves it on.
  const minute = (r = api.run()) => (r ? Math.max(0, 45 - (r.ends_at - api.now()) / 60000) : 0);

  // What I have set on each thing but not sent yet: this game's, kept while I walk about.
  let draft = null;
  function D() {
    const id = api.run()?.id || null;
    if (!draft || draft.id !== id) draft = { id, n: 0, tier: null, slice: null, wraps: 0 };
    return draft;
  }
  let redraw = null;
  const part = (draw) => { const box = el('div'); const again = () => box.replaceChildren(...draw().filter((x) => x != null)); redraw = again; again(); return box; };

  // --- the hand ---------------------------------------------------------------------
  let hand = null, chip = null;
  function showHand() {
    if (hand && (!items().includes(hand) || !api.playing())) hand = null;
    if (!hand) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = div('mq-hand'); document.body.append(chip); }
    if (chip.dataset.k === hand) return;
    chip.dataset.k = hand;
    const x = button('', '✕', () => { hand = null; showHand(); api.redraw(); });
    x.setAttribute('aria-label', T('ui.putBack'));
    chip.replaceChildren(div(null, '✋ ' + ICON[hand]), x);
  }
  const take = (k) => () => { hand = k; sfx('tap'); showHand(); api.close(); };
  const gearBack = () => { hand = null; showHand(); };
  function useHere(id) {
    const k = hand;
    if (k === 'key' && id === 'kdoor') return move('unlock', { hand: k }, { ok: () => { sfx('door'); gearBack(); } });
    if (k === 'tray' && id === 'tower' && api.ready(2)) { api.redraw(); return null; }
    if (k === 'knife' && id === 'cake' && api.ready(3)) { api.redraw(); return null; }
    if (/^g\d$/.test(k) && id === 'gears' && api.ready(5)) { api.redraw(); return null; }
    if (k === 'card' && id === 'guard' && api.ready(11)) { api.redraw(); return null; }
    sfx('bump'); api.toast((ICON[k] || '✋') + ' ' + T('ui.noUse'));
    return null;
  }
  const holding = (k) => hand === k;

  // --- the views ------------------------------------------------------------------------
  function coatsView(rack) {
    if (has(done(), 0)) return [say('ui.coatsDone')];
    return [say('ui.coats'), div('mq-row', ...[0, 1, 2].map((j) => { const b = btn(T('ui.pocket.' + j), async () => { sfx('cloth'); await move('pocket', { i: rack * 3 + j }, { ok: () => { sfx('reveal'); api.toast('🎭 ' + T('ui.gotMask')); }, bad: T('ui.pocketEmpty') }); }); b.dataset.pocket = String(rack * 3 + j); return b; }))];
  }
  function floorView() {
    const c = clue();
    if (has(done(), 1)) return [say('ui.floorDone')];
    if (c.mask !== 'silver') return [say('ui.floor')];
    return [say('ui.floorHow', { n: c.st || 0, of: STEPS })];
  }
  function doormanView() {
    const c = clue();
    return [say(c.mask ? 'ui.doormanBy' : 'ui.doorman')];
  }
  function guardView() {
    const c = clue();
    if (c.mask !== 'gold') return [say('ui.guard')];
    if (!api.ready(11) || !holding('card')) return [say('ui.guardBy')];
    const now = looksAt(c.looks || [], c.swaps || [], minute());
    return [say('ui.accuse'), div('mq-row', ...now.map((l, d) => { const b = btn(look(l), async () => { sfx('tap'); await move('accuse', { hand: 'card', d }, { bad: T('ui.accuseBad') }); }); b.dataset.dancer = String(d); return b; }))];
  }
  function trayView() {
    const c = clue(), it = items();
    if (c.staff) return [say('ui.trayDone')];
    if (it.includes('tray')) return [say('ui.trayHave')];
    return [say('ui.tray'), sendButton('🍽️ ' + T('ui.takeTray'), !!c.mask, () => move('take', { what: 'tray' }, { ok: () => { sfx('tap'); api.toast('🍽️ ' + T('ui.gotTray')); } }))];
  }
  function towerView() {
    if (clue().staff) return [say('ui.towerDone')];
    if (!holding('tray') || !api.ready(2)) return [say('ui.tower')];
    return [say('ui.towerHow'), part(() => {
      const d = D();
      return [div('mq-step', btn('−', () => { d.n = Math.max(0, d.n - 1); sfx('tap'); redraw?.(); }), el('b', null, '🥂 ' + d.n), btn('+', () => { d.n = Math.min(6, d.n + 1); sfx('tap'); redraw?.(); })),
        sendButton('🍽️ ' + T('ui.serve'), d.n > 0, () => move('serve', { hand: 'tray', n: d.n }, { ok: () => { sfx('reveal'); gearBack(); }, bad: T('ui.serveBad') }))];
    })];
  }
  function glassesView() {
    const c = clue();
    if (!c.fans) return [say('ui.glasses')];
    const kids = [say('ui.glassesLady', { a: T('pose.' + c.fans[0]), b: T('pose.' + c.fans[1]) })];
    const m = minute(), n = tradesBy(m);
    if (!n) kids.push(say(m < SWAP_AT[0] ? 'ui.glassesCalm' : 'ui.nothing'));
    else {
      kids.push(say('ui.glassesTrades'));
      for (let i = 0; i < n; i++) {
        const before = looksAt(c.looks || [], c.swaps || [], SWAP_AT[i] - 0.01), [a, b] = c.swaps[i];
        kids.push(div('mq-sign', el('b', null, '♪' + (i + 1)), look(before[a]) + ' ↔ ' + look(before[b])));
      }
    }
    return kids;
  }
  function glitterView() {
    if (has(done(), 7)) return [say('ui.glitterDone', { n: (clue().table ?? 0) + 1 })];
    // (up here a mask can still be changed: the glitter answers to the gold one only, and says so)
    if (clue().mask !== 'gold') return [say('ui.glitter'), say('ui.glitterMask')];
    return [say('ui.glitter'), sendButton('✨ ' + T('ui.trace'), api.ready(7), () => move('trace', {}, { ok: () => sfx('reveal') }))];
  }
  function tableView(i) {
    if (has(done(), 8)) return [say('ui.tableDone')];
    if (!api.ready(8)) return [say('ui.table')];
    return [say('ui.table'), sendButton('🔍 ' + T('ui.search'), true, () => move('search', { i }, { ok: () => sfx('reveal'), bad: T('ui.searchBad') }))];
  }
  const pick = (what, key, can) => {
    const c = clue();
    if (items().includes(what) || (c.placed || []).includes(what) || has(done(), 5)) return [say(key + 'Empty')];
    return [say(key), sendButton('✋ ' + T('ui.pick'), can, () => move('take', { what }, { ok: () => { sfx('tap'); api.toast(ICON[what] + ' ' + T('ui.gotGear')); } }))];
  };
  function cakeView() {
    const c = clue(), it = items();
    if (has(done(), 3)) return [say('ui.cakeDone')];
    const kids = [];
    if (!it.includes('knife') && c.staff) kids.push(sendButton('🔪 ' + T('ui.takeKnife'), true, () => move('take', { what: 'knife' }, { ok: () => sfx('tap') })));
    if (!holding('knife') || !api.ready(3)) return [say('ui.cake'), ...kids];
    return [say('ui.cakeHow'), part(() => {
      const d = D();
      return [div('mq-row', el('b', null, T('ui.tier')), ...Array.from({ length: TIERS }, (_, i) => { const b = btn(String(i + 1), () => { d.tier = i; sfx('tap'); redraw?.(); }, d.tier === i); b.dataset.tier = String(i); return b; })),
        div('mq-row', el('b', null, T('ui.slice')), ...Array.from({ length: SLICES }, (_, i) => { const b = btn(String(i + 1), () => { d.slice = i; sfx('tap'); redraw?.(); }, d.slice === i); b.dataset.slice = String(i); return b; })),
        sendButton('🔪 ' + T('ui.cut'), d.tier != null && d.slice != null, () => move('cut', { hand: 'knife', tier: d.tier, slice: d.slice }, { ok: () => { sfx('reveal'); gearBack(); api.toast('🗝️ ' + T('ui.gotKey')); }, bad: T('ui.cutBad') }))];
    })];
  }
  function gearsView() {
    const c = clue();
    if (has(done(), 5)) return [say('ui.gearsDone')];
    if (!api.ready(5)) return [say('ui.gears')];
    const kids = [say('ui.gearsHow')];
    if (/^g\d$/.test(hand || '')) kids.push(div('mq-row', ...[0, 1, 2].map((at) => { const b = btn(T('ui.axle', { n: at + 1 }), () => move('place', { hand, at }, { ok: () => { sfx('tock'); gearBack(); api.redraw(); } })); b.dataset.axle = String(at); return b; })));
    kids.push(sendButton('🔄 ' + T('ui.crank'), (c.placed || []).filter(Boolean).length === 3, () => move('crank', {}, { ok: () => sfx('reveal'), bad: T('ui.crankBad') })));
    return kids;
  }
  function cleatView() {
    if (has(done(), 6)) return [say('ui.cleatDone')];
    if (!api.ready(6)) return [say('ui.cleat')];
    return [say('ui.cleatHow'), part(() => {
      const d = D();
      return [div('mq-step', btn('−', () => { d.wraps = Math.max(0, d.wraps - 1); sfx('cloth'); redraw?.(); api.redraw(); }), el('b', null, '🪢 ' + d.wraps), btn('+', () => { d.wraps = Math.min(8, d.wraps + 1); sfx('cloth'); redraw?.(); api.redraw(); })),
        sendButton('🪢 ' + T('ui.tieOff'), d.wraps > 0, () => move('wind', { n: d.wraps }, { ok: () => sfx('reveal'), bad: T('ui.windBad') }))];
    })];
  }
  const HOLDS = {
    coats: () => coatsView(0), coats2: () => coatsView(1), coats3: () => coatsView(2), floor: floorView, doorman: doormanView, guard: guardView,
    tray: trayView, tower: towerView, glasses: glassesView, glitter: glitterView, cake: cakeView, gears: gearsView, cleat: cleatView,
    table1: () => tableView(0), table2: () => tableView(1), table3: () => tableView(2),
    planter: () => pick('g1', 'ui.planter', clue().mask === 'gold'), stand: () => pick('g2', 'ui.stand', !!clue().mask), drawer: () => pick('g0', 'ui.drawer', !!clue().staff),
    cook: () => [say(clue().staff ? 'ui.cookBy' : 'ui.cook')],
    kdoor: () => [say(has(done(), 4) ? 'ui.kdoorOpen' : 'ui.kdoor')],
    knots: () => [say(clue().wraps ? 'ui.knots' : 'ui.knotsDark', { n: clue().wraps || 0 })],
    clock: () => [say('ui.clock')],
  };

  // --- the models: close-up ids are the props' -----------------------------------------
  const M = masqueModels({ clue, t: T });
  const models = { coats: M.coats, coats2: M.coats, coats3: M.coats, waltz: M.waltz, glasses: M.glasses, fans: M.fans, tower: M.tower, tray: M.spike, spike: M.spike, cake: M.cake, kdoor: M.kdoor, gears: M.gears, cleat: M.cleat, chandelier: M.chandelier, clock: M.clock };

  // --- the waltz: the tiles I step on, in the silver mask ------------------------------------
  let lastCell = -1, stepping = Promise.resolve();
  function waltz(r) {
    const c = r.clue || {};
    if (!api.ready(1) || c.mask !== 'silver') { lastCell = -1; return; }
    const p = api.atMe();
    if (p.y > 0.5) return;
    const x0 = DANCE.x - (N / 2) * DANCE.tile, z0 = DANCE.z - (N / 2) * DANCE.tile;
    const col = Math.floor((p.x - x0) / DANCE.tile), row = Math.floor((p.z - z0) / DANCE.tile);
    const cell = col >= 0 && col < N && row >= 0 && row < N ? row * N + col : -1;
    if (cell === lastCell) return;
    lastCell = cell;
    if (cell < 0 || !(c.waltz || []).includes(cell)) return;
    // (stepping back onto the first tile starts over: that tile counts as the first step again, not as a miss that leaves me standing on it)
    const go = () => api.act('step', { cell }), first = cell === c.waltz[0];
    stepping = stepping.then(go).then((d) => (d.missed && first ? go() : d)).then((d) => {
      if (d.missed) { sfx('bump'); api.toast('👣 ' + T('ui.missed')); }
      else if (d.extra?.st && !d.right) { sfx('tap'); api.toast('👣 ' + d.extra.st + ' / ' + STEPS); }
    }, () => {});
  }

  // --- the mask on my own face ---------------------------------------------------------------
  let worn = null, holder = null;
  function wearMine(kind) {
    const me = api.game.me;
    if (!me?.addProp) return;
    if (!holder) { holder = new Group(); me.addProp('head', holder); }
    if (worn === kind) return;
    worn = kind;
    holder.clear();
    if (kind) holder.add(makeMask(MASK_HEX[kind], kind === 'gold' ? FEATHER_HEX.white : FEATHER_HEX.purple));
  }

  let lookKey = '', lookArr = null;
  const tune = {
    id: 'escape-masque', bpm: 84, swing: 1,
    chords: [[50, 57, 62, 66], [55, 59, 62, 67], [52, 55, 59, 64], [57, 61, 64, 69]], pad: true,
    bass: [38, 43, 40, 45], bassHits: [[0, 0, 3]], kick: [0], snare: [], rim: [4], hat: null,
    scale: [62, 64, 66, 67, 69, 71, 73, 74], melodyFrom: 4, melody: 0.3, lead: 'pluck',
  };
  const rush = { ...tune, id: 'escape-masque-rush', bpm: 126, kick: [0, 4], rim: [2, 6], melody: 0.4, melodyFrom: 0 };

  return {
    models, tune, rush,
    closeup(id, r, on) {
      const n = r?.state === 'clear' ? 4095 : on ? r?.done || 0 : 0, c = on ? r?.clue || {} : {};
      const out = { open: id === 'kdoor' ? has(n, 4) : false };
      if (id in RACKS) out.data = { tags: (c.tags || []).slice(RACKS[id] * 3, RACKS[id] * 3 + 3) };
      if (id === 'gears') out.data = { placed: c.placed || [], plates: c.axles ? c.axles.map((g) => TEETH[g]) : null };
      if (id === 'cleat') out.data = { wraps: has(n, 6) ? c.wraps : D().wraps };
      if (id === 'clock') out.data = { min: START_MIN + Math.floor(minute(r)) };
      return out;
    },
    holds(id) {
      redraw = null;
      showHand();
      const own = HOLDS[id] ? HOLDS[id]() : [];
      if (!hand) return own;
      const use = button('primary', `✋ ${ICON[hand]} ${T('ui.use')}`, () => useHere(id));
      use.dataset.use = hand;
      return [div('mq-row', use), ...own];
    },
    bag(r, item) {
      const c = r.clue || {}, it = c.items || [];
      for (const k of it) {
        const kids = [hint(T('item.' + k + '.text', { teeth: TEETH[Number(k[1])] }))];
        if (k === 'invite') kids.push(div('mq-big', '🔴 ' + T('seal.' + c.seal)));
        if (k === 'silver' || k === 'gold') { const b = btn((c.mask === k ? '✓ ' : '🎭 ') + T(c.mask === k ? 'ui.wearing' : 'ui.wear'), () => move('wear', { kind: k }, { ok: () => { sfx('cloth'); api.toast('🎭 ' + T('ui.wore.' + k)); api.redraw(); } }), c.mask === k); b.dataset.wear = k; kids.push(div('mq-row', b)); }
        if (k === 'card' && c.guests) {
          kids.push(div('mq-card', ...c.guests.map((g, i) => div(null, el('b', null, String(i + 1)), look(g), el('br'), signIcon('glass', g.glass) + signIcon('glove', g.glove), el('br'), signIcon('shoe', g.shoe) + signIcon('brooch', g.brooch)))));
          for (const s of c.found || []) { const w = el('i'); w.style.background = s.wax === 'red' ? '#9c1c2c' : '#1e1d22'; kids.push(div('mq-sign', w, T('sign.' + s.attr), signIcon(s.attr, s.val))); }
          if (api.ready(9)) kids.push(say('ui.fakeHow'), div('mq-row', ...SIGNS.map(([a]) => { const b = btn(T('sign.' + a), () => move('fake', { attr: a }, { ok: () => sfx('reveal'), bad: T('ui.fakeBad') })); b.dataset.fake = a; return b; })));
          if (api.ready(10)) kids.push(say('ui.nameHow'), div('mq-row', ...Array.from({ length: GUESTS }, (_, i) => { const b = btn(String(i + 1), () => move('name', { i }, { ok: () => sfx('reveal'), bad: T('ui.nameBad') })); b.dataset.guest = String(i); return b; })));
        }
        if (HOLDABLE.includes(k)) { const b = button('primary', '✋ ' + T('ui.hold'), take(k)); b.dataset.hand = k; kids.push(b); }
        item(ICON[k], k, ...kids);
      }
      if (c.staff) item('🤵', 'staff', hint(T('item.staff.text')));
      return it.length > 0;
    },
    // Where I stand: the nearest thing of my own floor (the balcony's from up there).
    action(p) {
      const up = api.atMe().y > 1;
      return api.inspect(p, (q) => UP.has(q.id) === up);
    },
    dress(b0, r, { playing }) {
      const b = b0.escape || b0, c = r?.clue || {};
      showHand();
      if (r?.state === 'clear') return; // (the finale sets the stage)
      if (!playing) {
        hand = null; wearMine(null); lastCell = -1;
        b.set({ pass: { ball: false, vip: false, staff: false }, guests: null, open: [false, false, false, false], fixed: false, out: false, min: START_MIN });
        return;
      }
      const n = r.done, m = minute(r);
      const now = looksAt(c.looks || [], c.swaps || [], m), key = now.map(look).join('');
      if (key !== lookKey) { lookKey = key; lookArr = now; }
      wearMine(c.mask);
      waltz(r);
      b.set({
        pass: { ball: !!c.mask, vip: c.mask === 'gold', staff: !!c.staff }, guests: lookArr,
        open: [false, false, false, has(n, 4)], fixed: has(n, 6), out: false, min: START_MIN + Math.floor(m),
      });
    },
    // Midnight: the guard takes them by the arm, the bells ring, the masks come off.
    finale(finish) {
      const L = api.layout(), bb = api.built(), b = bb?.escape || bb;
      api.close();
      b?.set?.({ out: true, fixed: true, min: 60 });
      sfx('reveal');
      api.toast('🔔 ' + T('ui.midnight'));
      setTimeout(() => api.toast('🎭 ' + T('ui.unmask')), 2600);
      setTimeout(() => { hand = null; showHand(); wearMine(null); if (L) api.game.warp?.(L.out.x, L.out.z, 0); finish(); }, 5600);
    },
    solved(k) {
      sfx('reveal');
      if (k === 11) return true;
      api.toast('✓ ' + T('next.' + k));
      if ([0, 1, 3, 5, 7, 8].includes(k)) setTimeout(() => api.toast('🎒 ' + T('ui.bagCheck')), 2400);
      return true;
    },
    // The balcony lets nobody up without the gold mask, and the waltz gives it: until then the glitter's hint starts there.
    hintProps: (k, level, r) => (k === 7 && !has(r?.done || 0, 1) ? ['waltz', 'floor'] : [['coats', 'coats2', 'coats3'], ['waltz', 'floor'], ['tray', 'tower'], ['glasses', 'fans', 'cake'], ['kdoor'], ['gears', 'drawer', 'planter', 'stand'], ['knots', 'cleat'], ['glitter'], TABLE_IDS, [], [], ['guard', 'glasses']][k] || []),
    hintWhere: (k, r) => (k === 7 && r?.clue?.mask !== 'gold' ? T(has(r?.done || 0, 1) ? 'ui.whereGoldOn' : 'ui.whereGold') : ''),
    reveal(k, a) {
      if (k === 0) return div('mq-big', T('ui.pocketN', { rack: Math.floor(a / 3) + 1, n: (a % 3) + 1 }));
      if (k === 1) return div('mq-big', a.map((cell) => `${Math.floor(cell / N) + 1}-${(cell % N) + 1}`).join(' → '));
      if (k === 2) return div('mq-big', '🥂 × ' + a);
      if (k === 3) return div('mq-big', T('ui.tier') + ' ' + (a[0] + 1) + ' · ' + T('ui.slice') + ' ' + (a[1] + 1));
      if (k === 5) return div('mq-big', a.map((g, i) => `${i + 1}: ${TEETH[g]}`).join(' · '));
      if (k === 6) return div('mq-big', '🪢 × ' + a);
      if (k === 8) return div('mq-big', T('ui.tableN', { n: a + 1 }));
      if (k === 9) return div('mq-big', T('sign.' + a));
      if (k === 10) return div('mq-big', '📇 ' + (a + 1));
      if (k === 11) { const now = looksAt(clue().looks || [], clue().swaps || [], minute()); return div('mq-big', look(now[a])); }
      return el('div', 'esc-read', T('ui.do.' + k)); // (4, 7: nothing to know, only what goes where)
    },
  };
}
