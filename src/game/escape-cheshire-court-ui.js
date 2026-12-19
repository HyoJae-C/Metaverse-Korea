// 「웃음이 남은 자리」, the play of chapters 3 and 4: the hedgehog, the cat's
// shadow, the turtle's dance, the yakgwa, the forty-two, the stair of cards;
// then the tea room at night (rules: core/escape-cheshire-court.js; places:
// core/escape-cheshire-court-scene.js). Part of escape-cheshire-ui.js, which gives
// its own tools (x). What is in the hand is put down by one button everywhere:
// it does not say where it belongs.
import { THINGS, ACCUSED, RULERS, CARDS, SLOTS, STEPS, FALLEN, TICKS, DRAWERS, SMILES, tooHigh } from '../core/escape-cheshire-court.js';

const WHERE = { 6: 'field', 7: 'shade', 8: 'pond', 9: 'court', 10: 'court', 11: 'stair' }; // (the rest: the tea room)

export function courtPlay(x) {
  const { api, T, B, D, has, done, clue, sfx, say, caption, look, turn, dist, byTable, button, row, hint, el, put } = x;
  const L = () => api.layout();
  const N = Math.PI;
  const did = (k) => { (D().did ||= {})[k] = true; };
  const now = (k) => has(done(), k - 1) && !has(done(), k); // (step k is the one to do)
  let note = null, busy = false; // (note: what just happened, told in the panel that is open)
  const later = (fn, ms) => { const b = B(); setTimeout(() => { if (B() === b && api.playing()) fn(b); }, ms); };
  const walkIn = (q, cap, ms = 4600) => { api.close(); api.game.warp(q.x, q.z, N); look(q.x, q.z - 5); if (x.view) x.view(6.6, 0.4); sfx('reveal'); if (cap) caption(cap, ms); };

  // --- from place to place ---------------------------------------------------------------------
  const enter = {
    field: () => { const q = L().fieldIn; D().left = D().right = true; turn(false, q.x, q.z, N, { before: () => { B().S2.onWall = false; B().ballTo(clue().ball, { now: true }); D().ball = JSON.stringify(clue().ball); }, then: () => caption('ui.field1', 5600) }); },
    shade: () => walkIn(L().shadeIn, has(done(), 7) ? null : 'ui.shade1', 5600),
    pond: () => walkIn(L().pondIn, has(done(), 8) ? null : 'ui.pond1', 5600),
    court: () => walkIn(L().courtIn, has(done(), 9) ? null : 'ui.court1', 6000),
    stair: () => { const q = L().stairIn; turn(false, q.x, q.z, N, { before: () => B().stair([]), then: () => caption('ui.stair1', 5600) }); },
    tea: () => { const q = L().in; turn(false, q.x, q.z, N, { before: () => night(B()), then: () => { look(1.7, 48); caption('ui.night1', 6000); } }); },
  };
  const enterFor = (k) => enter[WHERE[k] || 'tea']();
  // The tea room as it is when I wake: the chair pushed in again.
  function night(b) {
    const d = D();
    if (d.night) return;
    d.night = true;
    b.S.climbed = b.S.held = false;
    put(b, L().slotIn, -N / 2);
    b.T4.on = true;
  }

  // --- 6: the hedgehog ------------------------------------------------------------------------------
  async function strike(b) {
    const dir = b.aim();
    if (!dir || busy) return;
    busy = true;
    const was = JSON.stringify(clue().ball), to = b.strikeAt(dir);
    did(6); sfx('tock', true);
    const r = await api.act('strike', { dir });
    busy = false;
    if (r.error) return;
    D().ball = JSON.stringify(to || clue().ball);
    if (r.right || !to) { b.ballTo(null); return; }
    b.ballTo(to);
    if (JSON.stringify(to) === was) { sfx('bump'); say('ui.stuck'); }
  }
  function fieldAction(p, b, l) {
    if (has(done(), 6) && dist(p, l.fieldOut) < 2.6) return { key: 'ch-to-shade', label: '⛩️ ' + T('ui.gateGo'), run: enter.shade };
    const S = b.S3;
    if (S.hold === 'crane') {
      if (b.aim() && now(6)) return { key: 'ch-strike', label: '🦩 ' + T('ui.hit'), run: () => strike(b) };
      return { key: 'ch-crane0', label: '🦩 ' + T('ui.put'), run: () => { S.hold = null; sfx('tock'); } };
    }
    if (!has(done(), 6)) {
      if (dist(p, l.crane) < 1.7) return { key: 'ch-crane', label: '🦩 ' + T('ui.crane'), run: () => { S.hold = 'crane'; sfx('pop'); caption('ui.craneUp', 4200, true); } };
      if (dist(p, l.call) < 1.5) return { key: 'ch-call', label: '🎶 ' + T('ui.call'), run: async () => { if (busy || b.rolling) return; sfx('pop'); const r = await api.act('call'); if (!r.error) { b.ballTo(clue().ball); D().ball = JSON.stringify(clue().ball); say('ui.called'); } } };
    }
    if (dist(p, l.queen) < 2.9) return { key: 'ch-queen', label: '👑 ' + T('ui.talkQueen'), run: () => { sfx('pop'); caption('ui.queen' + ((D().qt = (D().qt || 0) + 1) % 3 + 1), 5200, true); } };
    return api.inspect(p, (q) => q.id === 'stones');
  }

  // --- 7: the cat's shadow --------------------------------------------------------------------------------
  async function setThing(b, spot, thing) {
    if (busy) return;
    busy = true;
    b.S3.hold = null; did(7);
    const r = await api.act('shade', { spot, thing });
    busy = false;
    if (r.error) { b.S3.hold = thing; return; }
    sfx('tock', true);
    if (!r.right) caption('ui.sh.' + thing, 4200, true);
  }
  function shadeAction(p, b, l) {
    if (has(done(), 7) && !b.shadowOn && dist(p, l.shadeOut) < 2.8) return { key: 'ch-to-pond', label: '⛩️ ' + T('ui.gateGo'), run: enter.pond };
    const S = b.S3, s = clue().shade || {};
    if (now(7)) {
      let spot = null, sd = 1.5;
      for (const k in l.spots) { const e = dist(p, l.spots[k]); if (e < sd) { sd = e; spot = k; } }
      if (S.hold) return { key: 'ch-th0' + (spot || ''), label: '✋ ' + T('ui.put'), run: () => { if (spot) setThing(b, spot, S.hold); else { S.hold = null; sfx('tock'); say('ui.backShelf'); } } };
      if (spot && s[spot]) return { key: 'ch-thx' + spot, label: '✋ ' + T('ui.take', { what: T('th.' + s[spot]) }), run: async () => { const id = s[spot]; if (busy) return; busy = true; const r = await api.act('shade', { spot, thing: null }); busy = false; if (!r.error) { S.hold = id; sfx('pop'); } } };
      let id = null, bd = 1.3;
      for (const k of THINGS) if (!Object.values(s).includes(k)) { const e = dist(p, l.shelfOf[k]); if (e < bd) { bd = e; id = k; } }
      if (id) return { key: 'ch-th' + id, label: '✋ ' + T('ui.take', { what: T('th.' + id) }), run: () => { S.hold = id; sfx('pop'); } };
    }
    return api.inspect(p, (q) => q.id === 'paper' || (q.id === 'keeper' && !has(done(), 7)));
  }

  // --- 8: the dance ---------------------------------------------------------------------------------------------
  let steps = null, pace = 0;
  const endDance = () => { clearInterval(pace); pace = 0; steps = null; };
  function watch(b) {
    if (b.dancing || steps) return;
    const s = clue().dance;
    if (!s) return;
    caption('ui.dance1', 4200, true); look(0, -244); x.view(8.4, 0.5);
    const show = { beat: () => sfx('tock', true), done: () => { if (B() === b) caption('ui.dance2', 4200, true); } };
    b.showDance(s, show.done); b.D3.show.beat = show.beat;
  }
  function begin(b) {
    if (b.dancing || steps) return;
    steps = [];
    const t0 = Date.now(); let on = null;
    sfx('pop'); caption('ui.dance3', 2600, true);
    pace = setInterval(async () => {
      if (B() !== b || b.zone !== 'pond' || !api.playing() || Date.now() - t0 > 45000) { endDance(); return; }
      const p = api.atMe(), l = L(), at = Object.keys(l.pads).find((d) => dist(p, l.pads[d]) < 0.62) || null;
      if (!at || at === on) return;
      on = at; steps.push(at); b.padGlow(at); sfx('tock', true);
      if (steps.length < STEPS) return;
      const mine = steps;
      endDance(); did(8);
      const r = await api.act('dance', { steps: mine });
      if (r.error || r.right) return;
      b.weep(); sfx('bump'); caption('ui.danceNo', 5000, true);
    }, 50);
  }
  function pondAction(p, b, l) {
    if (has(done(), 8)) { if (dist(p, l.pondOut) < 2.8) return { key: 'ch-to-court', label: '⛩️ ' + T('ui.gateGo'), run: enter.court }; } else {
      if (steps || b.dancing) return null;
      if (dist(p, l.haetae) < 2.7) return { key: 'ch-watch', label: '🥁 ' + T('ui.watch'), run: () => watch(b) };
      if (dist(p, l.floor) < 0.8) return { key: 'ch-dance', label: '💃 ' + T('ui.dance'), run: () => begin(b) };
    }
    return p.z < -239.5 || dist(p, l.haetae) < 3.4 ? { key: 'ch-turtle', label: '🐢 ' + T('ui.talkTurtle'), run: () => { sfx('pop'); caption('ui.turtle' + ((D().tt = (D().tt || 0) + 1) % 3 + 1), 5600, true); } } : null;
  }

  // --- 9 and 10: the court ---------------------------------------------------------------------------------------
  const proof = () => (clue().found || []).length;
  async function verdict(who) {
    did(9);
    const r = await api.act('verdict', { who });
    if (r.error || r.right) return;
    sfx('bump'); note = who === 'nobody' ? 'ui.noProof' : 'ui.notHim'; api.redraw();
  }
  async function measure(by) {
    did(10);
    const r = await api.act('measure', { by });
    if (r.error || r.right) return;
    sfx('tock'); note = 'ui.m.' + by; api.redraw();
  }
  const throne = () => {
    if (now(9)) return [hint(T(note || 'ui.who')), row(...ACCUSED.map((w) => { const q = button('chip', T('who.' + w), () => verdict(w)); q.dataset.who = w; return q; }))];
    if (now(10)) return [hint(T(note || 'ui.rule42')), row(...Object.keys(RULERS).filter((k) => k !== 'bean' || D().bean).map((k) => { const q = button('chip', T('by.' + k), () => measure(k)); q.dataset.by = k; return q; }))];
    return [];
  };
  function courtAction(p, b, l) {
    if (has(done(), 10)) return { key: 'ch-to-stair', label: '🃏 ' + T('ui.cardsUp'), run: enter.stair };
    if (dist(p, l.throne) < 1.9) return { key: 'ch-king' + (has(done(), 9) ? 2 : 1), label: '👑 ' + T('ui.talkKing'), run: () => { note = null; api.show({ id: 'throne', ...l.throne }); } };
    const seen = api.inspect(p, (q) => q.id === 'dish' || q.id === 'jack');
    if (seen) return seen;
    return p.x < -2.8 && p.z < -262.5 ? { key: 'ch-wit', label: '🎩 ' + T('ui.talk'), run: () => { sfx('pop'); caption('ui.wit' + ((D().wt = (D().wt || 0) + 1) % 4 + 1), 5600, true); } } : null;
  }
  function underAction(p, b, l) {
    const got = clue().found || [];
    let i = -1, bd = 2.3;
    l.crumbs.forEach((q, k) => { const e = dist(p, q); if (!got.includes(k) && e < bd) { bd = e; i = k; } });
    if (i >= 0 && !has(done(), 9)) return { key: 'ch-crumb' + i, label: '🍪 ' + T('ui.roll'), run: async () => { did(9); const r = await api.act('find', { i, small: true }); if (r.error) return; b.found(clue().found); D().found = JSON.stringify(clue().found); sfx('tock', true); caption(proof() < FALLEN ? 'ui.rolled' : 'ui.rolledAll', 4200, true); } };
    if (!D().bean && dist(p, l.bean) < 2.2) return { key: 'ch-bean', label: '🫘 ' + T('ui.beanTake'), run: () => { D().bean = true; b.bean(false); sfx('pop'); api.toast('🫘 ' + T('item.bean')); } };
    return api.inspect(p, (q) => q.id === 'shortleg');
  }
  // The mushroom, where these places are: small only at the cloth's edge.
  function eat(side) {
    const b = B(), d = D(), l = L();
    if (b.zone !== 'court' && b.zone !== 'under') return false;
    if ((side === 'left') === !!d.small) { sfx('pop'); say(d.small ? 'ui.smallEnough' : 'ui.largeEnough'); return true; }
    if (side === 'right') turn(false, l.cloth.x, l.cloth.z + 2.2, N);
    else if (dist(api.atMe(), l.cloth) < 2.6) turn(true, l.underIn.x, l.underIn.z, N, { then: () => say('ui.under') });
    else { say('ui.keepIt'); return true; }
    sfx('pop');
    return true;
  }

  // --- 11: the stair of cards --------------------------------------------------------------------------------------------
  let cards = [];
  const strokes = (n) => { const s = el('span', 'ch-strokes'); for (let i = 0; i < n; i++) s.append(el('i')); return s; };
  const lay = () => { B()?.stair(cards); api.redraw(); };
  const stairs = () => {
    if (!now(11)) return [];
    const chip = (n, fn) => { const q = button('chip ch-card', '', fn); q.replaceChildren(strokes(n)); q.setAttribute('aria-label', T('card', { n })); return q; };
    return [hint(T(note || 'ui.stairHow')), row(...[...Array(SLOTS).keys()].map((i) => { const q = cards[i] ? chip(cards[i], () => { cards = cards.filter((_, k) => k !== i); note = null; sfx('tock'); lay(); }) : button('chip ch-card', '·', () => {}); q.dataset.slot = i; return q; })),
      row(...CARDS.filter((n) => !cards.includes(n)).map((n) => { const q = chip(n, () => { if (cards.length >= SLOTS) return; cards = [...cards, n]; note = null; sfx('tock', true); lay(); }); q.dataset.card = n; return q; })),
      cards.length === SLOTS ? row(button('primary', '🪜 ' + T('ui.climbUp'), climb)) : null].filter(Boolean);
  };
  async function climb() {
    did(11);
    const r = await api.act('stair', { cards });
    if (r.error || r.right) return;
    const at = tooHigh(cards);
    sfx('bump'); note = at >= SLOTS ? 'ui.ledgeHigh' : at === 0 ? 'ui.firstHigh' : 'ui.stepHigh'; api.redraw();
  }
  function stairAction(p, b, l) {
    if (has(done(), 11)) return { key: 'ch-to-tea', label: '🪟 ' + T('ui.wakeUp'), run: enter.tea };
    return p.z < -311.5 ? { key: 'ch-stair', label: '🃏 ' + T('ui.stair'), run: () => { note = null; cards = cards.filter((n) => CARDS.includes(n)); api.show({ id: 'cards', x: p.x, z: -318 }); x.view(8.5, 0.42); lay(); } } : null;
  }

  // --- 12 to 15: the tea room at night ------------------------------------------------------------------------------------------
  const isNight = () => has(done(), 11);
  const time = (t) => `${Math.floor(t / 12) || 12}:${String((t % 12) * 5).padStart(2, '0')}`;
  const wall = () => (D().clock ??= 120); // (it stopped at ten)
  const wind = (by) => { D().clock = (wall() + by + TICKS) % TICKS; note = null; sfx('tock'); x.live.clock?.(); api.redraw(); };
  async function letGo() {
    did(12);
    const r = await api.act('clock', { t: wall() });
    if (r.error) return;
    sfx(r.right ? 'bigBell' : 'tock', 0.4); note = r.right ? null : 'ui.clockNo'; api.redraw();
  }
  const clockHolds = () => (!isNight() ? null : has(done(), 12) ? [hint(T('ui.clockGoes'))]
    : [hint(T(note || 'ui.clockSet')), el('div', 'esc-big', time(wall())), row(button('chip', T('ui.h0'), () => wind(-12)), button('chip', T('ui.h1'), () => wind(12)), button('chip', T('ui.m0'), () => wind(-1)), button('chip', T('ui.m1'), () => wind(1))), row(button('primary', '🕰️ ' + T('ui.clockGo'), letGo))]);
  async function pull(id) {
    if (!now(13) || busy) { sfx('bump'); if (isNight()) { note = has(done(), 13) ? null : 'ui.drawShut'; api.redraw(); } return; }
    const d = D(); d.order ||= [];
    if (d.order.includes(id)) return;
    d.order.push(id); note = null; sfx('tock', true); x.live.chest?.(); api.redraw();
    if (d.order.length < SMILES.length) return;
    busy = true; did(13);
    const r = await api.act('drawers', { order: d.order });
    busy = false;
    if (r.right || r.error) return;
    setTimeout(() => { d.order = []; sfx('bump'); note = 'ui.drawNo'; x.live.chest?.(); api.redraw(); }, 500);
  }
  const chestHolds = () => {
    if (!isNight()) return [];
    if (has(done(), 13)) return [hint(T('ui.drawDone'))];
    if (!has(done(), 12)) return [hint(T('ui.drawShut'))];
    const o = D().order || [];
    return [hint(T(note || 'ui.draw')), row(...DRAWERS.map((id) => { const q = button('chip', (o.includes(id) ? `${o.indexOf(id) + 1} · ` : '') + T('pic.' + id), () => pull(id)); q.dataset.pic = id; return q; }))];
  };
  async function sash(b, thing) {
    if (busy) return;
    busy = true;
    const S = b.T4;
    S.hold = null; S.under = thing; S.want = 0.62; sfx('door'); did(14);
    await new Promise((ok) => setTimeout(ok, 900));
    const r = await api.act('sash', { thing });
    S.want = thing === 'tin' && r.right ? 0.3 : thing === 'cushion' ? 0.04 : 0;
    if (!r.right && !r.error) { setTimeout(() => sfx('bump'), 700); caption('ui.sash.' + thing, 4200, true); setTimeout(() => { if (!has(done(), 14)) { S.under = null; S.want = 0; } busy = false; }, 2000); } else { if (r.error) { S.under = null; S.want = 0; } busy = false; }
  }
  function raise(b) {
    if (busy) return;
    busy = true;
    b.T4.want = 0.62; sfx('door');
    setTimeout(() => { b.T4.want = 0; caption('ui.sashFalls', 4200, true); setTimeout(() => { sfx('bump'); busy = false; }, 1100); }, 1100);
  }
  function nightAction(p, b, l) {
    const S = b.S, N4 = b.T4, c = clue(), chair = { x: S.chairX, z: S.chairZ };
    if (S.held) return { key: 'ch-chair0', label: '🪑 ' + T('ui.drop'), run: async () => {
      if (!now(15) || !byTable(chair, l.tableAt)) { b.drop(); sfx('tock'); return; }
      put(b, l.seat, N / 2); did(15);
      const r = await api.act('pullout'); if (!r.error && !r.right) caption('ui.chairOut', 4600, true);
    } };
    if (N4.hold) return { key: 'ch-n0', label: '✋ ' + T('ui.put'), run: async () => {
      const id = N4.hold;
      if (now(14) && dist(p, l.sash) < 1.6) { sash(b, id); return; }
      if (id === 'cup' && now(15) && !c.served && dist(p, { x: 1.5, z: 49.2 }) < 1.7) {
        N4.hold = null; N4.served = true; did(15); sfx('tock', true);
        const r = await api.act('serve'); if (r.error) N4.served = false; else if (!r.right) caption('ui.cupSet', 4600, true);
        return;
      }
      N4.hold = null; sfx('tock');
    } };
    const spots = [];
    if (!has(done(), 14)) { const e = dist(p, l.sash); if (e < 1.3) spots.push([e - 0.1, now(14) ? { key: 'ch-sash', label: '🪟 ' + T('ui.raise'), run: () => raise(b) } : { key: 'ch-sash0', label: '🔍 ' + T('ui.windowLook'), run: () => { sfx('bump'); say('ui.noKnob'); } }]); }
    for (const id in l.from) { const e = dist(p, l.from[id]); if (e < 1.25 && N4.under !== id && !(id === 'cup' && (N4.served || c.served))) spots.push([e, { key: 'ch-n' + id, label: '✋ ' + T('ui.take', { what: T('th.' + id) }), run: () => { N4.hold = id; sfx('pop'); } }]); }
    if (now(15) && !c.chair && dist(p, chair) < 1.3) spots.push([dist(p, chair) - 0.2, { key: 'ch-grab4', label: '🪑 ' + T('ui.grab'), run: () => { b.follow(api.game.me.root); b.grab(); sfx('tock', true); } }]);
    spots.sort((q, r) => q[0] - r[0]);
    return spots[0]?.[1] || api.inspect(p, (q) => ['clock', 'watch', 'chest', 'kitchen', 'marks'].includes(q.id));
  }

  const syncShade = (b, c, d) => { const key = JSON.stringify(c.shade); if (d.shade !== key) { d.shade = key; b.setShadow(c.shade, b.shadowOn ? undefined : d.shadowRan || (has(done(), 7) && b.zone !== 'shade')); } };
  return {
    enter, enterFor, eat, isNight, nightAction,
    actions: { field: fieldAction, shade: shadeAction, pond: pondAction, court: courtAction, under: underAction, stair: stairAction },
    holds: { throne, cards: stairs, chest: chestHolds },
    clockHolds, wall, pull, order: () => (has(done(), 13) ? SMILES : D().order || []),
    bag(item) {
      const d = D();
      if (d.bean && !has(done(), 10)) item('🫘', 'bean', hint(T('item.bean.text')));
      if (has(done(), 13)) item('🪟', 'knob', hint(T('item.knob.text')));
      return !!((d.bean && !has(done(), 10)) || has(done(), 13));
    },
    dress(b, c, d) {
      if (!has(done(), 5)) return;
      if (c.ball && d.ball !== JSON.stringify(c.ball) && !busy && !b.rolling) { const first = d.ball == null; d.ball = JSON.stringify(c.ball); if (!has(done(), 6)) b.ballTo(c.ball, { now: first }); }
      if (c.shade) syncShade(b, c, d);
      b.gates.field(has(done(), 6)); b.gates.shade(has(done(), 7)); b.gates.pond(has(done(), 8));
      const f = JSON.stringify(c.found || []);
      if (d.found !== f) { d.found = f; b.found(c.found || []); }
      if (isNight() && b.zone === 'tea') {
        night(b);
        if (c.served) b.T4.served = true;
        if (c.chair && !d.chairOut) { d.chairOut = true; put(b, L().seat, N / 2); }
        if (has(done(), 14) && !d.sill && !busy) { d.sill = true; b.T4.under = 'tin'; b.T4.want = 0.3; b.catSill({ tell: () => { look(5.5, 49.3); sfx('ghostly'); caption('ui.sill1', 5600, true); } }); }
      }
    },
    solved(k, mate) {
      const b = B(), d = D();
      const mine = !mate || d.did?.[k], here = k < 12 ? WHERE[k] === b.zone || (k === 9 && b.zone === 'under') : b.zone === 'tea';
      note = null;
      if (k === 5) {
        b.smile(4, false);
        if (!mine) { caption('ui.mateGate', 4200, true); return; }
        if (b.zone !== 'wall') { later(() => enter.field(), 400); return; }
        look(0, -168); b.catLast({ tell: (ev) => { if (ev === 'says') { sfx('ghostly'); caption('ui.cat8', 5000); } } });
        later(() => { b.rabbitLast({ tell: (ev) => { if (ev === 'late') { sfx('tock'); caption('ui.rabbit3', 3200); } } }); }, 7600);
        later((q) => { if (q.zone === 'wall') enter.field(); }, 12200);
        return;
      }
      if (k === 7) { d.shadowRan = true; b.setShadow(clue().shade || {}); if (b.zone === 'shade') { look(1.5, -221); x.view(7.6, 0.42); b.runShadow(); } else b.setShadow(clue().shade || {}, true); }
      if (k === 6) { b.ballTo(null); b.S3.hold = null; }
      if (k === 9 || k === 10) api.close();
      if (k === 9) b.kingNods();
      if (k === 8) endDance();
      if (!here) { // (the operators' key, or somebody ahead of me)
        if (mine) later(() => enterFor(k + 1), 500); else caption('ui.mateAhead', 4200, true);
        return;
      }
      caption('next.' + k, 6000, true);
      if (k === 10 && mine) later((q) => { if (q.zone === 'court' || q.zone === 'under') enter.stair(); }, 5200);
      if (k === 11) { api.close(); later((q) => { if (q.zone === 'stair') enter.tea(); }, 3200); }
      if (k === 12 || k === 13) { x.live.clock?.(); x.live.chest?.(); api.redraw(); }
    },
    // Over: the cat comes in, for the first time, and sits down.
    finale(b, go) {
      const l = L();
      const start = () => {
        night(b); put(b, l.seat, N / 2); Object.assign(b.T4, { on: true, served: true, hold: null, under: 'tin', want: 0.3, sash: 0.3, cat: [5.55, 1.1, 49.35], catRy: -N / 2 });
        api.game.warp(2.7, 51.5, N); look(2.1, 49.2); x.view(3.3, 0.36); sfx('reveal', true); caption('ui.end1', 5200);
        b.catHome(l.seat, { tell: (ev) => { if (ev === 'sits') { sfx('ghostly'); caption('ui.end2', 4200); } if (ev === 'drinks') { sfx('reveal'); caption('ui.end3', 6000); } } });
        go(15500);
      };
      if (b.zone === 'tea') setTimeout(start, 700); else turn(false, l.in.x, l.in.z, N, { then: start });
      if (!api.playing() && b.zone !== 'tea') { api.game.warp(l.in.x, l.in.z, N); setTimeout(start, 500); }
    },
    hintProps(k) {
      const z = B()?.zone, at = { 6: ['field', 'stones'], 7: ['shade', 'paper'], 9: ['court', 'dish'], 10: ['court', 'throne'], 11: ['stair', 'cards'], 12: ['tea', 'watch'], 13: ['tea', 'chest'], 14: ['tea', 'window'], 15: ['tea', 'marks'] }[k];
      return at && at[0] === z ? [at[1]] : [];
    },
  };
}
