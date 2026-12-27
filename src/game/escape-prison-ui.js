// 「강철교도소: 새벽 5시 점호」's screens: what looking into each thing shows
// and lets you do, the bag and the hand, the ways between the places, the
// crawl, the roll calls, and the ending. The frame (game/escape-room.js) gives
// api (see roomApi there); the rules: core/escape-prison-rules.js; the
// close-ups: escape-prison-models.js; the room: core/escape-prison.js.
// Loaded on walking in.
//
// A picked thing is never used by itself: it is taken from the bag into the
// hand and used on a thing (Yozi 2026-12-12). A thing that is shut says only
// what is seen; the 💡 button gives the way.
import { PRISON_MODELS } from './escape-prison-models.js';
import { CRAWL } from '../core/escape-prison.js';
import { DUMMY, DAYS, CUTS, DEPTH, ROLL_CALLS, TILE_N, STRETCHES, DIGS, inHall, hallClock } from '../core/escape-prison-rules.js';

const CSS = `
.pr-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin: 8px 0; align-items: center; }
.pr-btn { min-width: 48px; min-height: 48px; border-radius: 12px; border: 2px solid rgba(0,0,0,.15); background: #fff; color: #20324a; font: inherit; font-weight: 800; font-size: 16px; padding: 6px 10px; cursor: pointer; touch-action: manipulation; }
.pr-btn.on { border-color: #c9a23f; background: #fff3c9; }
.pr-big { font-size: 30px; text-align: center; font-weight: 800; line-height: 1.3; }
.pr-step { display: flex; align-items: center; gap: 8px; justify-content: center; margin: 4px 0; }
.pr-step b { min-width: 30px; text-align: center; font-size: 22px; }
.pr-step span { min-width: 64px; text-align: right; font-weight: 700; }
.pr-tiles { display: flex; gap: 6px; justify-content: center; align-items: center; margin: 8px 0; }
.pr-tiles button { width: 48px; height: 48px; border-radius: 4px; border: 2px dashed #6b6457; background: #c9c3b2; font: inherit; font-weight: 800; cursor: pointer; touch-action: manipulation; }
.pr-tiles i { font-style: normal; font-size: 28px; }
.pr-hand { position: fixed; left: 50%; bottom: max(172px, calc(env(safe-area-inset-bottom) + 162px)); transform: translateX(-50%); z-index: 6; background: #20324a; color: #fff; border-radius: 22px; padding: 6px 6px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.4); border: 1px solid #c9a23f; }
@media (pointer: coarse) { .pr-hand { bottom: max(258px, calc(env(safe-area-inset-bottom) + 248px)); } } /* (above the action button, never on it) */
body:has(.esc-panel:not([hidden])) .pr-hand { display: none; } /* (an open panel has its own "use" button) */
.pr-hand button { border: 0; border-radius: 50%; width: 44px; height: 44px; background: #fff; color: #20324a; font-size: 16px; cursor: pointer; }
.pr-key { display: flex; gap: 4px; justify-content: center; align-items: flex-start; margin: 8px auto; padding: 8px; background: #e9d8a6; border-radius: 6px; width: max-content; }
.pr-key span { width: 18px; background: #b88a4a; border-radius: 0 0 3px 3px; }
`;

const ICON = { spoon: '🥄', flat: '🥄', sheet: '🛏️', grapple: '🪝', rope: '🪢', wkey: '🗝️', tape: '📼' };
const HOLDABLE = ['spoon', 'flat', 'rope', 'wkey'];
// The ways between the places (the layout's ways; where each button stands).
const BY = 1.1;

export function createUi(api) {
  const { el, button, hint, has } = api;
  const T = (k, o) => api.t('escape.prison.' + k, o);
  if (!document.getElementById('pr-css')) { const s = el('style'); s.id = 'pr-css'; s.textContent = CSS; document.head.append(s); }
  const div = (cls, ...kids) => { const d = el('div', cls); d.append(...kids.filter((x) => x != null)); return d; };
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const items = () => clue().items || [];
  const sfx = (name) => api.game.sfx?.[name]?.();
  const btn = (text, fn, on = false) => button('pr-btn' + (on ? ' on' : ''), text, fn);
  const built = () => { const b = api.built(); return b?.escape || b; };
  const zone = () => { const p = api.atMe(); return built()?.zoneAt?.(p.x, p.z) || 'lobby'; };
  const warp = (k) => { const w = api.layout()?.ways[k]; if (w) { api.close(); sfx('step'); api.game.warp?.(w.x, w.z, w.ry); } };
  function sendButton(text, ok, fn) { const b = button('primary', text, async () => { if (b.disabled) return; b.disabled = true; await fn(); b.disabled = false; }); b.disabled = !ok; return div('pr-row', b); }
  async function move(what, arg, { ok, bad } = {}) {
    const d = await api.act(what, arg);
    if (d.error === 'wait') api.toast('⏳ ' + T('ui.wait'));
    else if (d.error === 'stage' || d.status === 'stage') { /* (done already, or not open yet: the next look shows it) */ }
    else if (d.seen) { sfx('bump'); api.toast('🚨 ' + T('seen.' + d.seen)); }
    else if (d.right === false || d.wrong) { sfx('bump'); api.toast(typeof bad === 'function' ? bad(d) : bad || T('ui.nothing')); }
    else if (ok) ok(d);
    return d;
  }

  // What I have set on each thing but not sent yet: this game's, kept while I walk about.
  let draft = null;
  function D() {
    const id = api.run()?.id || null;
    if (!draft || draft.id !== id) draft = { id, dummy: {}, cuts: Array(CUTS).fill(0), pry: false, aim: false, called: [], warned: [] };
    return draft;
  }
  let redraw = null;
  const part = (draw) => { const box = el('div'); const again = () => box.replaceChildren(...draw().filter((x) => x != null)); redraw = again; again(); return box; };

  // --- the hand ---------------------------------------------------------------------
  let hand = null, chip = null;
  function showHand() {
    if (hand && (!items().includes(hand) || !api.playing())) hand = null;
    if (!hand) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = div('pr-hand'); document.body.append(chip); }
    if (chip.dataset.k === hand) return;
    chip.dataset.k = hand;
    const x = button('', '✕', () => { hand = null; showHand(); api.redraw(); });
    x.setAttribute('aria-label', T('ui.putBack'));
    chip.replaceChildren(div(null, '✋ ' + ICON[hand]), x);
  }
  const take = (k) => () => { hand = k; sfx('tap'); showHand(); api.close(); };
  async function useHere(id) {
    const k = hand;
    if (k === 'spoon' && id === 'grind') return move('grind', { hand: k }, { ok: () => { sfx('reveal'); hand = 'flat'; showHand(); } });
    if (k === 'flat' && id === 'tile' && api.ready(1)) { D().pry = true; api.redraw(); return null; }
    if (k === 'flat' && id === 'dig' && api.ready(3)) return move('dig', { hand: k }, { ok: (d) => { sfx('dig'); if (!d.right) api.toast('⛏️ ' + T('ui.dug', { n: clue().dug || 0, of: DIGS })); } });
    if (k === 'wkey' && id === 'shopdoor') return move('door', { hand: k }, { ok: () => { sfx('door'); hand = null; showHand(); api.toast('🗝️ ' + T('ui.doorOpen')); api.redraw(); } });
    if (k === 'rope' && id === 'wall' && api.ready(11)) { D().aim = true; api.redraw(); return null; }
    sfx('bump'); api.toast((ICON[k] || '✋') + ' ' + T('ui.noUse'));
    return null;
  }

  // --- the views ------------------------------------------------------------------------
  const say = (k, o) => hint(T(k, o));
  function tileView() {
    if (has(done(), 1)) return [say('ui.tileDone'), div('pr-row', button('primary', '⬇️ ' + T('ui.down'), () => warp('tunnel')))];
    if (!D().pry || hand !== 'flat') return [say('ui.tile')];
    return [say('ui.tilePry'), part(() => [div('pr-tiles', ...Array.from({ length: TILE_N }, (_, c) => { const b = button('', String(TILE_N - c), async () => { sfx('tap'); await move('tile', { hand: 'flat', at: 2 * TILE_N + c }, { bad: T('ui.tileBad') }); }); b.dataset.tile = String(c); return b; }), el('i', null, '🚽'))])];
  }
  function bunkView() {
    if (has(done(), 2)) return [say('ui.bunkDone')];
    return [say('ui.bunk'), part(() => {
      const d = D().dummy;
      const row = (k) => div('pr-row', el('b', null, T('dummy.' + k)), ...DUMMY[k].map((v) => { const b = btn(T('dummy.' + k + '.' + v), () => { d[k] = v; sfx('cloth'); redraw?.(); }, d[k] === v); b.dataset.pick = k + ':' + v; return b; }));
      return [...Object.keys(DUMMY).map(row), sendButton('🛏️ ' + T('ui.makeUp'), Object.keys(DUMMY).every((k) => d[k]), () => move('dummy', { ...d }, { bad: T('ui.dummyBad') }))];
    })];
  }
  function digView() {
    if (has(done(), 3)) return [say('ui.digDone')];
    return [say('ui.dig', { n: clue().dug || 0, of: DIGS })];
  }
  function pipesView() {
    if (has(done(), 4)) return [say('ui.pipesDone'), div('pr-row', button('primary', '➡️ ' + T('ui.goWay'), () => warp('laundry')))];
    if (!api.ready(4)) return [say('ui.pipesEarly')];
    return [say('ui.pipes'), div('pr-row', ...[0, 1, 2].map((i) => { const b = btn(T('ui.way.' + i), async () => { sfx('step'); await move('way', { i }, { ok: () => warp('laundry'), bad: T('ui.wayBad') }); }); b.dataset.way = String(i); return b; }))];
  }
  function uniformsView() {
    if (has(done(), 5)) return [say('ui.wearing')];
    const names = clue().rail?.names || [];
    return [say('ui.uniforms'), div('pr-row', ...names.map((nm, i) => { const b = btn('👔 ' + nm, async () => { sfx('cloth'); await move('wear', { i }, { ok: () => api.toast('👔 ' + T('ui.wore')), bad: T('ui.wearBad') }); }); b.dataset.shirt = String(i); return b; }))];
  }
  const washerView = () => (has(done(), 6) ? [say('ui.washerDone')] : [say('ui.washer'), sendButton('🔧 ' + T('ui.cap'), api.ready(6), () => move('cap', {}, { ok: () => { sfx('reveal'); api.toast('🛏️ ' + T('ui.gotSheet')); } }))]);
  function viseView() {
    if (has(done(), 7)) return [say('ui.viseDone')];
    if (!api.ready(7)) return [say('ui.vise')];
    return [say('ui.viseHow'), part(() => {
      const c = D().cuts;
      return [div('pr-key', ...c.map((v) => { const s = el('span'); s.style.height = (44 - v * 10) + 'px'; return s; })),
        ...c.map((v, i) => div('pr-step', el('span', null, T('ui.cut', { n: i + 1 })), btn('−', () => { c[i] = (v + DEPTH - 1) % DEPTH; sfx('scrape'); redraw?.(); }), el('b', null, String(v)), btn('+', () => { c[i] = (v + 1) % DEPTH; sfx('scrape'); redraw?.(); }))),
        sendButton('🪚 ' + T('ui.carve'), true, () => move('carve', { cuts: [...c] }, { ok: () => { sfx('reveal'); api.toast('🗝️ ' + T('ui.carved')); }, bad: T('ui.carveBad') }))];
    })];
  }
  function hooksView() {
    const it = items();
    if (it.includes('grapple') || it.includes('rope')) return [say('ui.hooksEmpty')];
    return [say('ui.hooks'), sendButton('🪝 ' + T('ui.takeGrapple'), has(done(), 4), () => move('grapple', {}, { ok: () => { sfx('tap'); api.toast('🪝 ' + T('ui.gotGrapple')); } }))];
  }
  function shopdoorView() {
    if (clue().door) return [say('ui.shopdoorOpen'), div('pr-row', button('primary', '🚪 ' + T('ui.toCorridor'), () => warp('corridor')))];
    return [say('ui.shopdoor')];
  }
  function guarddoorView() {
    if (has(done(), 8)) return [say('ui.guarddoorOpen')];
    return [say('ui.guarddoor'), sendButton('🤫 ' + T('ui.sneak'), api.ready(8), () => move('sneak', {}, { ok: () => { sfx('door'); const L = api.layout(); api.close(); api.game.warp?.(29, 1.6, Math.PI); void L; api.toast('🤫 ' + T('ui.inGuard')); } }))];
  }
  function keysView() {
    if (has(done(), 9)) return [say('ui.keysDone')];
    if (!api.ready(9)) return [say('ui.keys')];
    return [say('ui.keysHow'), div('pr-row', ...Array.from({ length: DAYS }, (_, i) => { const b = btn(T('day.' + i), async () => { sfx('jingle'); await move('hookkey', { i }, { ok: () => { sfx('reveal'); api.toast('📼 ' + T('ui.gotTape')); }, bad: T('ui.keyBad') }); }); b.dataset.day = String(i); return b; }))];
  }
  function manholeView() {
    if (has(done(), 9)) return [say('ui.manholeOpen'), div('pr-row', button('primary', '⬇️ ' + T('ui.down'), () => warp('sewer')))];
    return [say('ui.manhole')];
  }
  function sewerView() {
    if (has(done(), 10)) return [say('ui.sewerDone')];
    if (!api.ready(10)) return [say('ui.sewer')];
    return [say('ui.sewerHow'), div('pr-row', ...[0, 1].map((i) => { const b = btn(i ? '➡️ ' + T('ui.right') : '⬅️ ' + T('ui.left'), async () => { sfx('water'); await move('channel', { i }, { ok: () => api.toast('🌊 ' + T('ui.grateUp')), bad: T('ui.channelBad') }); }); b.dataset.channel = String(i); return b; }))];
  }
  const LACKS = { door: ['shopdoor'], shirt: ['roster', 'uniforms'], sheet: ['washer'], hook: ['hooks'], tie: ['wall'] };
  function lacks(k, r) {
    const c = r?.clue || {}, it = c.items || [];
    if (k === 8) return !c.door ? 'door' : !c.dressed ? 'shirt' : null;
    if (k === 11 && !it.includes('rope')) return !it.includes('sheet') ? 'sheet' : !it.includes('grapple') ? 'hook' : 'tie';
    return null;
  }
  function wallView() {
    if (!api.ready(11)) return [say('ui.wallEarly')];
    if (!D().aim || hand !== 'rope') return [say('ui.wall')];
    return [say('ui.wallAim'), div('pr-row', ...Array.from({ length: STRETCHES }, (_, i) => { const b = btn(T('ui.stretch.' + i), async () => { sfx('cloth'); await move('climb', { hand: 'rope', i }, { bad: T('ui.climbBad') }); }); b.dataset.stretch = String(i); return b; }))];
  }
  const HOLDS = {
    tile: tileView, bunk: bunkView, dig: digView, pipes: pipesView, uniforms: uniformsView, washer: washerView, vise: viseView, hooks: hooksView,
    shopdoor: shopdoorView, guarddoor: guarddoorView, keys: keysView, manhole: manholeView, sewer: sewerView, wall: wallView,
    grind: () => [say(has(done(), 0) ? 'ui.grindDone' : 'ui.grind')],
    tally: () => [say('ui.tally')], rules: () => [say('ui.rules')], roster: () => [say(clue().roster ? 'ui.roster' : 'ui.nothing')],
    patrol: () => [say('ui.patrol')], clock: () => [say(inHall(api.now()) ? 'ui.clockHall' : 'ui.clockStairs')],
  };

  // --- the models: close-up ids are the props' -----------------------------------------
  const models = Object.fromEntries(Object.entries(PRISON_MODELS).map(([k, f]) => [k.replace(/^prison-/, ''), f]));
  models.clock = models.patrol;

  // --- the roll calls ----------------------------------------------------------------------
  const inCell = (x, z) => built()?.zoneAt?.(x, z) === 'cell';
  function rollCalls(r) {
    const left = r.ends_at - api.now(), d = D(), calls = r.clue?.calls || [];
    ROLL_CALLS.forEach((mins, i) => {
      const n = i + 1;
      if (calls.includes(n) || d.called.includes(n)) return;
      if (left <= mins * 60000 + 60000 && left > mins * 60000 && !d.warned.includes(n)) { d.warned.push(n); sfx('bump'); api.toast('📢 ' + T('roll.soon', { t: n === 1 ? '04:25' : '04:45' })); }
      if (left > mins * 60000) return;
      d.called.push(n);
      const me = api.atMe(), mine = inCell(me.x, me.z), bed = mine || api.peers().some((q) => inCell(q.x, q.z));
      // (every screen of the team reports, and the first report counts: a screen whose
      // player is out of the cell waits a moment, so a teammate in the bed is heard first
      // even when where they stand reaches this screen late)
      const report = () => api.act('rollcall', { n, bed: bed || (!mine && api.peers().some((q) => inCell(q.x, q.z))) });
      (mine ? report() : new Promise((go) => setTimeout(go, 3000)).then(report)).then((j) => { if (j.rollcall) { sfx(j.rollcall === 'ok' ? 'tap' : 'bump'); api.toast((j.rollcall === 'ok' ? '👮 ' : '🚨 ') + T('roll.' + j.rollcall)); } });
    });
  }

  // --- the crawl ----------------------------------------------------------------------------
  // On hands and knees: the body tipped forward, arms down to the floor, thighs down, shins back.
  const CRAWL_POSE = { armL: [-1.15, 0, 0.05], armR: [-1.15, 0, -0.05], foreL: [-0.1, 0, 0], foreR: [-0.1, 0, 0], spine: [-0.15, 0, 0], head: [-0.6, 0, 0], legL: [-1.05, 0, 0], legR: [-1.05, 0, 0], kneeL: [1.45, 0, 0], kneeR: [1.45, 0, 0] };
  let crawling = null;
  function crawl(on) {
    const me = api.game.me;
    if (!me) return;
    if (on && crawling === me) return;
    if (!on && !crawling) return;
    if (on) { me.setRock?.(1.25, 0.32, -0.42); me.setMoves?.(() => CRAWL_POSE); crawling = me; } else { crawling?.setRock?.(0, 0, 0); crawling?.setMoves?.(null); if (me !== crawling) { me.setRock?.(0, 0, 0); me.setMoves?.(null); } crawling = null; }
  }

  const INMATE = { model: 'prison-stripe', toy: null, pants: 'cream', shoes: 'white', skirt: null, tee: null, neck: null, ear: null, face: null, back: null, hand: null, hatPatch: null, head: null };
  const GUARD = { ...INMATE, model: 'guard-blue', pants: 'navy', shoes: 'black', head: 'cap-black' };

  const tune = {
    id: 'escape-prison', bpm: 66, swing: 1,
    chords: [[40, 47, 52, 55], [43, 50, 55, 58], [38, 45, 50, 53], [40, 47, 52, 55]], pad: true,
    bass: [28, 31, 26, 28], bassHits: [[0, 0, 3]], kick: [0], snare: [], rim: [2, 6], hat: null,
    scale: [64, 67, 69, 71, 74, 76], melodyFrom: 8, melody: 0.2, lead: 'pluck',
  };
  const rush = { ...tune, id: 'escape-prison-rush', bpm: 120, kick: [0, 4], rim: [2, 3, 6, 7], melody: 0.32, melodyFrom: 0 };

  return {
    models, tune, rush,
    wear: (r) => (r?.clue?.dressed ? GUARD : INMATE),
    closeup(id, r, on) {
      const n = r?.state === 'clear' ? 4095 : on ? r?.done || 0 : 0, c = on ? r?.clue || {} : {};
      const opened = { grind: 0, tile: 1, bunk: 2, dig: 3, washer: 6, vise: 7, desk: 9 }[id];
      const out = { open: opened != null && has(n, opened) };
      if (id === 'tally') out.data = { steps: c.steps || 1 };
      if (id === 'tile') out.data = { at: has(n, 1) ? 2 * TILE_N + (TILE_N - 1 - (c.steps || 1)) : 12 };
      if (id === 'rules' && c.rules) out.data = c.rules;
      if (id === 'pipes' && c.pipes) out.data = { order: c.pipes };
      if (id === 'roster' && c.roster) out.data = c.roster;
      if (id === 'uniforms' && c.rail) out.data = c.rail;
      if (id === 'vise' && c.cuts) out.data = { cuts: c.cuts };
      if (id === 'patrol' || id === 'clock') out.data = { time: hallClock(api.now()) };
      if (id === 'keys') out.data = { days: Array.from({ length: DAYS }, (_, i) => T('day.' + i)), empty: has(n, 9) && c.roster ? c.roster.rest[c.roster.chief] : -1 };
      if (id === 'sewer' && c.out != null) out.data = { out: c.out };
      if (id === 'wall' && c.dark != null) out.data = { dark: c.dark };
      return out;
    },
    holds(id) {
      redraw = null;
      showHand();
      const own = HOLDS[id] ? HOLDS[id]() : [];
      if (!hand) return own;
      const use = button('primary', `✋ ${ICON[hand]} ${T('ui.use')}`, () => useHere(id));
      use.dataset.use = hand;
      return [div('pr-row', use), ...own];
    },
    bag(r, item) {
      const it = r.clue?.items || [];
      let any = false;
      const add = (...a) => { any = true; item(...a); };
      for (const k of it) {
        const kids = [hint(T('item.' + k + '.text'))];
        if (HOLDABLE.includes(k)) { const b = button('primary', '✋ ' + T('ui.hold'), take(k)); b.dataset.hand = k; kids.push(b); }
        add(ICON[k], k, ...kids);
      }
      if (it.includes('sheet') && it.includes('grapple')) add('🪢', 'tie', button('primary', '🪢 ' + T('ui.tie'), async () => { await move('tie', {}, { ok: () => { sfx('cloth'); api.toast('🪢 ' + T('ui.tied')); api.redraw(); } }); }));
      if (r.clue?.dressed) add('👔', 'shirt', hint(T('item.shirt.text')));
      return any;
    },
    // Where I stand: the ways between the places.
    action(p, r) {
      const L = api.layout(), z = zone(), n = r.done, c = r.clue || {};
      if (!L) return null;
      const at = (x, zz, d = BY) => Math.hypot(p.x - x, p.z - zz) < d;
      const go = (key, label, way) => ({ key: 'pr-' + key, label, run: () => warp(way) });
      if (z === 'cell' && has(n, 1) && at(0.6, 12.2)) return go('down', '⬇️ ' + T('ui.down'), 'tunnel');
      if (z === 'tunnel' && p.z < -5.4) return go('up', '⬆️ ' + T('ui.upCell'), 'cellBack');
      if (z === 'tunnel' && p.z > 5.2 && has(n, 4)) return go('way', '➡️ ' + T('ui.goWay'), 'laundry');
      if (z === 'laundry' && at(-52.6, 5.2)) return go('drain', '⬇️ ' + T('ui.toTunnel'), 'tunnelBack');
      if (z === 'workshop' && c.door && at(-46.4, -5.6)) return go('corr', '🚪 ' + T('ui.toCorridor'), 'corridor');
      if (z === 'corridor' && p.x < 23.8) return go('shop', '🚪 ' + T('ui.toWorkshop'), 'workshopBack');
      if (z === 'corridor' && has(n, 8) && at(29, 0)) return { key: 'pr-in', label: '🚪 ' + T('ui.toGuard'), run: () => { api.close(); api.game.warp?.(29, 1.6, Math.PI); } };
      if (z === 'guard' && p.z < 1.3 && Math.abs(p.x - 29) < 0.9) return { key: 'pr-out', label: '🚪 ' + T('ui.toCorridor'), run: () => { api.close(); api.game.warp?.(29, -0.7, 0); } };
      if (z === 'guard' && has(n, 9) && at(30.6, 1.8, 0.8)) return go('sewer', '⬇️ ' + T('ui.toSewer'), 'sewer');
      if (z === 'sewer' && p.z > 5.6) return go('ladder', '⬆️ ' + T('ui.toGuard'), 'guardBack');
      if (z === 'pipe' && p.z < -12.8) return go('yard', '⬆️ ' + T('ui.toYard'), 'yard');
      if (z === 'yard' && p.z > 4.6) return go('back', '⬇️ ' + T('ui.toSewer'), 'pipeBack');
      return null;
    },
    dress(b0, r, { playing, now }) {
      const b = b0.escape || b0, c = r?.clue || {};
      showHand();
      if (r?.state === 'clear') { crawl(false); return; } // (the finale sets the stage)
      if (!playing) {
        hand = null; crawl(false);
        const me = api.atMe();
        if (Math.abs(me.x) > 12 || me.z < 15) { const L = b.layout; api.game.warp?.(L.out.x, L.out.z, 0); } // (a game that ended while I was away from the lobby)
        b.set({ open: false, tile: false, dummy: false, dug: 0, washer: false, guard: false, drawer: false, manhole: false, out: false, hook: false, patrol: 0.75 });
        return;
      }
      const n = r.done, it = c.items || [];
      crawl(CRAWL.has(zone()));
      rollCalls(r);
      const t = api.now() || now;
      b.set({
        open: false, tile: has(n, 1), dummy: has(n, 2), dug: has(n, 3) ? 1 : (c.dug || 0) / DIGS, washer: has(n, 6), guard: has(n, 8),
        drawer: has(n, 9), manhole: has(n, 9), out: has(n, 10), hook: it.includes('grapple') || it.includes('rope'),
        patrol: ((t / 60000) % 4) / 4, dark: c.dark ?? null,
      });
    },
    // Out: over the wall, the morning siren far behind; then the lobby for the result.
    finale(finish) {
      const L = api.layout();
      api.close();
      crawl(false);
      sfx('reveal');
      api.toast('🌅 ' + T('ui.over'));
      setTimeout(() => api.toast('📼 ' + T('ui.free')), 2600);
      setTimeout(() => { if (L) api.game.warp?.(L.out.x, L.out.z, 0); finish(); }, 5200);
    },
    solved(k) {
      sfx(k === 8 ? 'door' : 'reveal');
      if (k === 11) return true;
      api.toast('✓ ' + T('next.' + k));
      if ([0, 6, 7, 9].includes(k)) setTimeout(() => api.toast('🎒 ' + T('ui.bagCheck')), 2400);
      return true;
    },
    // What a step still lacks comes first: the way into the corridor and a guard's shirt (8), the rope (11).
    hintProps: (k, level, r) => LACKS[lacks(k, r)] || [['grind'], ['tally', 'tile'], ['rules', 'bunk'], ['dig'], ['pipes'], ['roster', 'uniforms'], ['washer'], ['vise'], ['patrol', 'clock', 'guarddoor'], ['roster', 'keys'], ['sewer'], ['wall']][k] || [],
    hintWhere: (k, r) => (lacks(k, r) ? T('ui.where.' + lacks(k, r)) : ''),
    reveal(k, a) {
      if (k === 1) return div('pr-big', `🚽 ← ${TILE_N - (a % TILE_N)}`);
      if (k === 2) return div('pr-big', Object.keys(DUMMY).map((x) => T('dummy.' + x + '.' + a[x])).join(' · '));
      if (k === 4) return div('pr-big', T('ui.way.' + a));
      if (k === 5) return div('pr-big', '👔 ' + (clue().rail?.names?.[a] || ''));
      if (k === 7) return div('pr-big', a.join(' '));
      if (k === 8) return div('pr-big', T('ui.stairsNow'));
      if (k === 9) return div('pr-big', T('day.' + a));
      if (k === 10) return div('pr-big', a ? '➡️ ' + T('ui.right') : '⬅️ ' + T('ui.left'));
      if (k === 11) return div('pr-big', T('ui.stretch.' + a));
      return el('div', 'esc-read', T('ui.do.' + k)); // (0, 3, 6: nothing to know, only what goes where)
    },
  };
}
