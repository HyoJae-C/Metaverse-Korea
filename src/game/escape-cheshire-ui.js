// 「웃음이 남은 자리」's play: the chair that is carried, the little door held
// by hand, growing small and large, the bowls carried to the tray, the cord,
// the cat's two visits and the ending. The frame (game/escape-room.js) gives
// api (see roomApi there); the rules: core/escape-cheshire-rules.js; the
// rooms and how they move: core/escape-cheshire.js. Loaded on walking in.
//
// Nothing here opens by itself, and a thing that is shut says only what is
// seen of it; the 💡 button gives the way. What is in the hand is set down
// wherever the player says: no button names the right place (Yozi 2026-12-19:
// "holding it and wondering where it goes is the good part").
import { cheshireModels } from './escape-cheshire-models.js';
import { gardenPlay } from './escape-cheshire-garden-ui.js';
import { courtPlay } from './escape-cheshire-court-ui.js';
import { BOWLS } from '../core/escape-cheshire-rules.js';

const BOWL_IDS = Object.keys(BOWLS);
// Everyone wears the tea house's hanbok and apron and the same bob; its
// colour says who is who, in the order they came into the team (Yozi 2026-12-19).
export const TEAM_LOOKS = ['team-yellow', 'team-green', 'team-pink', 'team-blue'].map((dye) => ({
  model: 'dress-teahouse', hairStyle: 'bob', dye, shoes: null,
  skirt: null, tee: null, head: null, neck: null, back: null, hand: null, toy: null, hatPatch: null,
}));
// The change of size: the dark closes in a ring on me and opens again on a
// place of another size. (A ring of shadow round a round hole.)
const CSS = `
.ch-cap.high { bottom: 204px; }
body:has(.esc-panel:not([hidden])) .ch-cap { bottom: auto; top: 124px; z-index: 60; }
.ch-iris { position: fixed; inset: 0; z-index: 3990; overflow: hidden; pointer-events: none; }
.ch-iris i { position: absolute; left: 50%; top: 54%; width: 10px; height: 10px; margin: -5px; border-radius: 50%; box-shadow: 0 0 0 200vmax #0b0705, inset 0 0 0 1px #ffd98a; transition: width .62s cubic-bezier(.6, 0, .8, .4), height .62s cubic-bezier(.6, 0, .8, .4), margin .62s cubic-bezier(.6, 0, .8, .4); }
.ch-iris.wide i { width: 260vmax; height: 260vmax; margin: -130vmax; }
.ch-iris.open i { transition-duration: .95s; transition-timing-function: cubic-bezier(.1, .6, .3, 1); }
.ch-iris.shut i { width: 0; height: 0; margin: 0; }
.ch-cap { position: fixed; left: 50%; bottom: 132px; transform: translateX(-50%); z-index: 6; width: max-content; max-width: min(88vw, 560px); box-sizing: border-box; padding: 10px 18px; border-radius: 12px; background: rgba(20, 13, 9, .82); color: #ffeccb; font-weight: 700; font-size: 16px; line-height: 1.45; text-align: center; pointer-events: none; }
.ch-card { min-width: 46px; min-height: 58px; }
.ch-strokes { display: inline-flex; flex-direction: column-reverse; gap: 3px; align-items: center; }
.ch-strokes i { width: 20px; height: 3px; border-radius: 2px; background: currentColor; transform: rotate(-9deg); }
@media (prefers-reduced-motion: reduce) { .ch-iris i { transition: none; } }
`;

export function createUi(api) {
  const { el, button, hint, has } = api;
  const T = (k, o) => api.t('escape.cheshire.' + k, o);
  const clue = () => api.run()?.clue || {};
  const done = () => api.run()?.done || 0;
  const B = () => { const b = api.built(); return b?.escape || b || null; };
  const sfx = (name, ...a) => api.game.sfx?.[name]?.(...a);
  const me = () => api.game.me.root;
  const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  const say = (k, o) => api.toast(T(k, o));
  if (!document.getElementById('ch-css')) { const s = el('style'); s.id = 'ch-css'; s.textContent = CSS; document.head.append(s); }
  // What the cat does is told low on the screen, as a film's caption: a toast would lie over the cat.
  let cap = null, capOff = 0;
  function caption(k, ms = 4200, high = false) { // (high: over the action button, when there is one)
    cap?.remove(); clearTimeout(capOff);
    cap = el('div', 'ch-cap' + (high ? ' high' : ''), T(k));
    document.body.append(cap);
    capOff = setTimeout(() => { cap?.remove(); cap = null; }, ms);
  }
  const row = (...kids) => { const r = el('div', 'esc-btns'); r.append(...kids.filter(Boolean)); return r; };

  // This game's own: what size I am, and what I have seen.
  let draft = null;
  function D() {
    const id = api.run()?.id || null;
    if (!draft || draft.id !== id) draft = { id, small: false, smile1: false, smile2: false, demo: false, rabbit: false, talk: 0, sleep: 0, told: false, crossing: 0, tidied: false, climbing: false, through: false, bowl: 'cracked', pulls: 0, full: false };
    return draft;
  }
  let sceneRun = null, turning = false, held = null;
  const live = {};

  const look = (x, z) => { const c = api.game.cam, p = me().position; if (c) c.yaw = Math.atan2(p.x - x, p.z - z); };
  // Small, or large again: I shrink (or grow), the dark closes and opens, and the same place is another size.
  // (pass: through a door. Where my size stays as it was, nothing of me swells or dwindles)
  function turn(small, x, z, ry, { before, then, pass } = {}) {
    if (turning) return;
    const b = api.built(), root = me(), from = root.scale.x, cam = api.game.cam, yaw = cam?.yaw || 0, far = cam?.dist, t0 = performance.now();
    // (shrinking: I dwindle as the view swings round me; growing: I swell. Then, in the other place, the view draws back from close by)
    const to = small ? from * 0.1 : from * 2.1;
    const same = pass || !!D().small === small;
    turning = true;
    api.close();
    sfx(pass ? 'door' : 'ghostly');
    const timer = setInterval(() => { if (same) return; const u = Math.min(1, (performance.now() - t0) / 620); root.scale.setScalar(from + (to - from) * (small ? 1 - (1 - u) ** 2 : u * u)); if (cam) cam.yaw = yaw + (small ? 1 : -1) * u * u * 0.9; }, 16);
    const iris = el('div', 'ch-iris wide');
    iris.append(el('i'));
    document.body.append(iris);
    setTimeout(() => iris.classList.remove('wide'), 180);
    setTimeout(() => iris.classList.add('shut'), 820);
    setTimeout(() => {
      clearInterval(timer);
      root.scale.setScalar(from);
      turning = false;
      if (api.built() === b && api.playing()) {
        D().small = small;
        cap?.remove(); // (words of the last place)
        before?.();
        api.game.warp(x, z, ry);
        if (cam) {
          cam.yaw = ry - Math.PI;
          cam.pitch = small ? 0.17 : 0.34; // (small: looking up at everything)
          const t1 = performance.now(), near = small ? 4 : 8.5, want = small ? 6.5 : Math.min(7, Math.max(5, far || 6));
          const back = setInterval(() => { const u = Math.min(1, (performance.now() - t1) / 1500), e = 1 - (1 - u) ** 3; cam.dist = near + (want - near) * e; if (u >= 1) clearInterval(back); }, 16);
        }
        then?.();
      } else if (cam) cam.yaw = yaw;
      setTimeout(() => { if (!pass) sfx(small || same ? 'reveal' : 'pop'); iris.className = 'ch-iris open'; void iris.offsetWidth; iris.classList.add('wide'); }, 140);
      setTimeout(() => iris.remove(), 1250);
    }, 1000);
  }
  const view = (dist, pitch) => { const c = api.game.cam; if (!c) return; c.dist = dist; c.pitch = pitch; };
  const eat = () => { // (a dasik: large again, beside wherever this is)
    const L = api.layout(), b = B();
    sfx('pop');
    if (b.zone === 'shelf') turn(false, L.chair.x, L.chair.z, Math.PI, { before: () => { b.S.climbed = true; } });
    else turn(false, L.partyIn.x, L.partyIn.z, Math.PI);
  };
  const drink = () => {
    const L = api.layout(), b = B();
    b.carry(null); b.S.door = 'ajar'; held = inHand = null;
    sfx('splash');
    if (b.zone === 'tea') turn(true, L.shelfIn.x, L.shelfIn.z, Math.PI, { then: () => say('ui.small') });
    else turn(true, L.tableIn.x, L.tableIn.z, Math.PI);
  };
  const tools = { api, T, B, D, has, done, clue, sfx, say, caption, look, turn, view, dist, button, row, hint, el, live, turning: () => turning, put: (...a) => put(...a), byTable: (...a) => byTable(...a) };
  const court = courtPlay(tools), garden = gardenPlay({ ...tools, eat: court.eat, next: court.enter.field });
  const toWay = () => { const L = api.layout(); turn(true, L.wayIn.x, L.wayIn.z, Math.PI, { pass: true, then: () => caption('ui.passage', 4600, true) }); };
  const toTable = () => { const L = api.layout(); turn(true, L.cameOut.x, L.cameOut.z, Math.PI, { pass: true, then: () => caption('next.1', 6000, true) }); };

  // --- the chair ----------------------------------------------------------------------
  const byTable = (q, [x1, x2, z1, z2]) => Math.hypot(Math.max(x1 - q.x, 0, q.x - x2), Math.max(z1 - q.z, 0, q.z - z2)) < 1.3; // (any side of it will do)
  const atMarks = (b, L) => Math.hypot(b.S.chairX - L.chair.x, b.S.chairZ - L.chair.z) < 0.06;
  const put = (b, q, ry) => { b.drop(); Object.assign(b.S, { chairX: q.x, chairZ: q.z, chairRy: ry }); sfx('tock', true); };
  async function tidy() {
    const b = B(), L = api.layout();
    D().tidied = true;
    put(b, L.slotIn, -Math.PI / 2);
    b.S.tucked = true;
    const d = await api.act('tidy');
    if (d.error) { D().tidied = false; return; }
    api.toast('🧓 ' + T('ui.thanks'));
    setTimeout(() => { if (B() === b && api.playing()) firstVisit(b, L); }, 2600);
  }
  function firstVisit(b, L) {
    if (D().smile1 || b.catOn) return;
    b.catTea({ tell: (ev) => {
      if (ev === 'seen') { sfx('ghostly'); look(5.5, 47.4); view(5.2, 0.26); caption('ui.cat1'); }
      if (ev === 'stops') { look(L.chair.x, L.chair.z - 0.6); caption('ui.cat2'); }
      if (ev === 'bites') { D().smile1 = true; sfx('reveal'); caption('ui.cat3'); }
    } });
  }
  async function climb() {
    const b = B(), L = api.layout();
    b.S.climbed = D().climbing = true;
    api.game.warp(L.chair.x, L.chair.z, Math.PI);
    if (api.game.cam) api.game.cam.yaw = 0;
    view(4.6, 0.3);
    sfx('tock', true);
    if (!has(done(), 0)) await api.act('climb');
  }
  function teaAction(p, b, L) {
    const S = b.S, c = clue(), chair = { x: S.chairX, z: S.chairZ };
    if (court.isNight()) return court.nightAction(p, b, L);
    if (S.held) {
      if (!c.tidy && byTable(chair, L.tableAt)) return { key: 'ch-in', label: '🪑 ' + T('ui.pushIn'), run: tidy };
      if (c.tidy && dist(chair, L.chair) < 0.9) return { key: 'ch-back', label: '🪑 ' + T('ui.drop'), run: () => { put(b, L.chair, Math.PI); say('ui.fits'); } };
      return { key: 'ch-drop', label: '🪑 ' + T('ui.drop'), run: () => { b.drop(); sfx('tock'); } };
    }
    if (S.climbed) return { key: 'ch-shelf', label: '🔍 ' + T('ui.shelf'), run: () => { news = inHand = null; api.show({ id: 'shelf', x: L.chair.x + 0.4, z: 43.1 }); } };
    if (dist(p, chair) < 1.2 && !b.catOn) {
      if (c.tidy && atMarks(b, L) && D().smile1) return { key: 'ch-up', label: '🪑 ' + T('ui.climb'), run: climb };
      if (!(c.tidy && atMarks(b, L))) return { key: 'ch-grab', label: '🪑 ' + T('ui.grab'), run: () => { b.follow(me()); b.grab(); sfx('tock', true); } };
    }
    return api.inspect(p, (q) => (q.id === 'smile1' ? D().smile1 && !c.prop && !b.catOn : q.id !== 'snack' && q.id !== 'smile2' && q.id !== 'watch' && (q.id !== 'marks' || !atMarks(b, L))));
  }

  // --- the shelf: seen from the chair (its close-up), and stood on -----------------------------
  // What just happened at the shelf is told in its own panel, not over it.
  let news = null, inHand = null; // (inHand: the cup or the saucer, picked up off the shelf)
  const tell = (k) => { news = k; api.redraw(); };
  const io = {
    live, BOWL_IDS,
    wall: () => court.wall(), wallSet: () => court.isNight(), pulled: () => court.order(), pull: (id) => court.pull(id), watch: () => clue().watch ?? 0,
    shelf: () => ({ door: B()?.S.door || 'ajar', prop: !!clue().prop, smile: D().smile1 && !clue().prop, hand: inHand }),
    say: (k) => tell('ui.' + k),
    door() {
      const S = B()?.S;
      if (!S) return;
      if (clue().prop) { sfx('bump'); tell('ui.shoulders'); return; }
      S.door = S.door === 'wide' ? 'ajar' : 'wide';
      sfx(S.door === 'wide' ? 'door' : 'bump');
      news = S.door === 'ajar' ? 'ui.springs' : null;
      live.shelf?.(); api.redraw();
    },
    lift(thing) {
      if (clue().prop || held) { sfx('tock'); return; }
      inHand = inHand === thing ? null : thing;
      sfx(inHand ? 'pop' : 'tock'); news = null;
      live.shelf?.(); api.redraw();
    },
    // What is in the hand, tried on something else of the shelf.
    tryOn(what) { if (!inHand) return false; sfx('tock'); tell('ui.on.' + what); return true; },
    async put() {
      const S = B()?.S, thing = inHand;
      if (!S || !thing || clue().prop || held) { sfx('tock'); return; }
      if (S.door !== 'wide') { sfx('bump'); tell('ui.noGap'); return; }
      held = thing;
      const d = await api.act('prop', { thing });
      held = inHand = null;
      S.door = 'ajar';
      if (d.right) { sfx('reveal'); news = 'ui.cupHolds'; } else if (!d.error) { sfx('bump'); news = 'ui.saucer'; }
      live.shelf?.(); api.redraw();
    },
    drink,
    onRack: (id) => { const b = B(); return !!b && b.S.bowl !== id && b.carrying !== id; },
    take(id) {
      const b = B();
      b.carry(id);
      sfx('pop');
      api.close();
      api.toast('✋ ' + T('bowl.' + id));
    },
  };
  const shelfView = () => {
    const d = io.shelf(), wide = d.door === 'wide';
    if (d.prop) return [hint(T(news || 'ui.shelfHeld')), row(button('primary', '🍵 ' + T('ui.drink'), drink))];
    return [hint(T(news || (wide ? 'ui.shelfWide' : 'ui.shelfAjar'))),
      row(button('chip', (wide ? '✋ ' : '🚪 ') + T(wide ? 'ui.letGo' : 'ui.push'), io.door), ...(inHand ? [] : [button('chip', '☕ ' + T('ui.liftCup'), () => io.lift('cup')), button('chip', '🍽️ ' + T('ui.liftSaucer'), () => io.lift('saucer')), button('chip', '🍵 ' + T('ui.drink'), drink)])),
      ...(inHand ? [hint('✋ ' + T(inHand === 'cup' ? 'ui.handCup' : 'ui.handSaucer')), row(button('chip', T('ui.at.plate'), () => io.tryOn('plate')), button('chip', T('ui.at.tea'), () => io.tryOn('tea')), button('chip', T('ui.at.sill'), () => io.put()), button('chip', T('ui.at.tin'), () => io.tryOn('tin')), button('chip', T('ui.putBack'), () => io.lift(inHand)))] : [])];
  };
  function shelfAction(p, b, L) {
    if (dist(p, L.shelfTea) < 2.3) return { key: 'ch-eat', label: '🍘 ' + T('ui.eat'), run: eat };
    if (dist(p, L.door) < 2.1) {
      if (!clue().prop) return { key: 'ch-push', label: '🚪 ' + T('ui.push'), run: () => { sfx('bump'); say('ui.tooHeavy'); } };
      return { key: 'ch-through', label: '🚪 ' + T('ui.through'), run: () => { D().through = true; if (has(done(), 1)) toWay(); else api.act('through', { small: true }); } }; // (a teammate may have gone before me)
    }
    return api.inspect(p, (q) => q.id === 'tin2');
  }

  // --- the tray --------------------------------------------------------------------------------
  async function pull(b) {
    const d = D();
    b.pour(); sfx('splash');
    d.pulls += 1;
    if ((await api.act('pull')).error) d.pulls -= 1;
  }
  // Teammates play the same game at the same time: what one of them did to
  // the chair, the bowl and the cord is seen here too.
  const alone = () => (api.run()?.names?.length || 1) < 2;
  function mates(b, c, d) {
    if (c.tidy && !d.tidied) {
      d.tidied = true;
      put(b, api.layout().slotIn, -Math.PI / 2);
      b.S.tucked = true;
      if (b.zone === 'tea') { caption('ui.mateTidy', 2400); setTimeout(() => { if (B() === b && b.zone === 'tea' && api.playing()) firstVisit(b, api.layout()); }, 2600); } else d.smile1 = true;
    }
    if (c.bowl !== d.bowl) {
      d.bowl = c.bowl;
      if (b.S.bowl !== c.bowl) { Object.assign(b.S, { bowl: c.bowl, w: 0, open: 0 }); sfx('tock', true); if (b.zone === 'table' || b.zone === 'party') say('ui.mateBowl'); }
    }
    if (c.pulls > d.pulls) { d.pulls = c.pulls; b.pour(); if (b.zone === 'table' || b.zone === 'party') sfx('splash'); }
    if (d.full && !c.full && b.S.w > 0.9) Object.assign(b.S, { w: 0, open: 0 }); // (poured away)
    d.full = !!c.full;
  }
  async function setBowl(b) {
    const id = b.carrying;
    b.carry(null);
    Object.assign(b.S, { bowl: id, w: 0, open: 0 });
    sfx('tock', true);
    const d = await api.act('bowl', { id });
    if (!d.error) D().bowl = id;
    if (!d.error) api.toast('🥣 ' + T('bowl.' + id));
  }
  function partyAction(p, b, L) {
    const S = b.S, reach = 1.5, spots = [];
    if (dist(p, L.realTea) < reach) spots.push([dist(p, L.realTea), { key: 'ch-drink', label: '🍵 ' + T('ui.drink'), run: drink }]);
    if (dist(p, L.bowl) < reach) {
      const what = b.carrying ? { key: 'ch-set', label: '🥣 ' + T('ui.setBowl'), run: () => setBowl(b) }
        : S.w > 0.05 ? { key: 'ch-empty', label: '🥣 ' + T('ui.empty'), run: () => { Object.assign(S, { w: 0, open: 0 }); sfx('splash'); api.act('empty'); } } : null;
      if (what) spots.push([dist(p, L.bowl) - (b.carrying ? 0.6 : 0), what]);
    }
    if (dist(p, L.realCord) < reach && !b.carrying) spots.push([dist(p, L.realCord), { key: 'ch-cord', label: '🪢 ' + T('ui.pull'), run: () => pull(b) }]);
    spots.sort((x, y) => x[0] - y[0]);
    const other = spots[0]?.[1] || api.inspect(p, (q) => ['rack', 'screen', 'curtain'].includes(q.id)) || (Math.min(dist(p, L.hatter), dist(p, L.hare)) < 2.6 ? { key: 'ch-hat', label: '🎩 ' + T('ui.talk'), run: () => hatSays(b) } : null);
    return other || (b.carrying ? { key: 'ch-noset', label: '🥣 ' + T('ui.setBowl'), run: () => { sfx('tock'); say('ui.noPlace'); } } : null); // (the same button everywhere: it does not say where)
  }
  // The talk at the tea: the hatter and the hare by turns, round and round, as their tea is.
  const TALK = ['hat1', 'hare1', 'hat2', 'hare2', 'hat3', 'hare3', 'hat4', 'hat5'];
  function hatSays(b) { const k = TALK[D().talk++ % TALK.length]; if (k.startsWith('hare')) b.bob(); else b.nod(); sfx('pop'); caption('ui.' + k, 5200, true); }
  function mouseSays(b) { b.wake(); sfx('pop'); caption('ui.mouse' + (D().sleep++ % 3 + 1), 5200, true); }
  // On a ladder I am seen from the side; at its end the view comes round behind me again.
  function swing(yaw, pitch, ms = 700) {
    const c = api.game.cam, b = B(); if (!c) return;
    const y0 = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)), p0 = c.pitch, t0 = performance.now();
    const go = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / ms), e = u * u * (3 - 2 * u); if (B() !== b || b.zone !== 'table') { clearInterval(go); return; } c.yaw = y0 + (yaw - y0) * e; c.pitch = p0 + (pitch - p0) * e; if (u >= 1) clearInterval(go); }, 16);
  }
  function climbDown(b) { b.follow(me()); sfx('tock'); swing(2.5, 0.2); b.ladder('down', { step: () => sfx('tock'), done: () => { swing(0, 0.04, 900); caption('ui.floor', 4600, true); } }); }
  function climbUp(b) { b.follow(me()); sfx('tock'); swing(0.62, 0.1); b.ladder('up', { step: () => sfx('tock'), done: () => swing(0, 0.17) }); }
  const onTop = () => api.atMe().z < api.layout().cord.z + 20.6; // (on the table; not on the cabinet's shelf, nor on the floor between)
  function tableAction(p, b, L) {
    if (b.busy || b.S.rung) return null;
    if (dist(p, L.ladders.down) < 1.7) return { key: 'ch-ladder1', label: '🪜 ' + T('ui.ladderDown'), run: () => climbDown(b) };
    if (dist(p, L.ladders.up) < 1.7) return { key: 'ch-ladder2', label: '🪜 ' + T('ui.ladderUp'), run: () => climbUp(b) };
    if (dist(p, L.tableTea) < 2.6) return { key: 'ch-eat', label: '🍘 ' + T('ui.eat'), run: eat };
    if (b.S.onTray) return Math.abs(p.z - L.cord.z) < 1.6 ? { key: 'ch-cord', label: '🪢 ' + T('ui.pull'), run: () => pull(b) } : null;
    if (has(done(), 2) && D().arrived && dist(p, L.into) < 2.6) return { key: 'ch-into', label: '🖼️ ' + T('ui.into'), run: garden.toYard };
    if (dist(p, L.mouse) < 2.5) return { key: 'ch-mouse', label: '🐭 ' + T('ui.wake'), run: () => mouseSays(b) };
    return api.inspect(p, (q) => q.id === 'smile2' && D().smile2 && b.S.bowl === 'cracked' && b.S.w < 0.05);
  }
  function secondVisit(b, again = false) {
    b.catTable({ ghost: again, tell: (ev) => {
      if (ev === 'light') caption('ui.cat4');
      if (ev === 'bat') { D().smile2 = true; sfx('splash'); caption('ui.cat5'); }
      if (ev === 'leaps') caption('ui.cat6');
    } });
  }
  async function crossed(b) {
    const d = D();
    if (d.crossing > Date.now()) return;
    d.crossing = Date.now() + 1500;
    b.smileAt('table', false);
    if (!has(done(), 2)) await api.act('cross', { small: true });
    if (has(done(), 2)) arrive(b);
  }
  // Over the tray: the smile goes out, what was lent comes back to its owner,
  // and the rabbit is off into the picture on the little screen.
  function arrive(b) {
    const d = D(), L = api.layout(), built = api.built();
    if (d.arrived) return;
    d.arrived = true;
    sfx('reveal');
    look(0, L.cord.z - 17);
    b.catEnd({ tell: (ev) => { if (ev === 'says') { sfx('ghostly'); caption('ui.cat7', 5000, true); } } });
    setTimeout(() => { if (api.built() === built && b.zone === 'table' && api.playing()) b.rabbitEnd({ tell: (ev) => { if (ev === 'late') { sfx('tock'); caption('ui.rabbit2', 3600, true); } } }); }, 8400);
  }

  const HOLDS = {
    shelf: shelfView,
    rack: () => { const b = B(); return [hint(T(b.carrying ? 'ui.rackFull' : 'ui.rack')), row(...BOWL_IDS.filter(io.onRack).map((id) => { const x = button('chip', '🥣 ' + T('bowl.' + id), () => io.take(id)); x.dataset.bowl = id; return x; })), b.carrying ? row(button('primary', T('ui.putBack'), () => { b.carry(null); sfx('tock'); api.redraw(); })) : null].filter(Boolean); },
    kitchen: () => [hint(T(clue().tidy ? 'ui.kitchenDark' : 'ui.kitchenAsk'))],
    clock: () => court.clockHolds() || [hint(T(clue().tidy ? 'ui.clockStopped' : 'ui.clockRuns'))],
    smile1: () => [row(button('primary', '🐾 ' + T('ui.again'), () => { api.close(); B().catTea({ ghost: true, tell: (ev) => { if (ev === 'stops') look(-2.2, 43.7); } }); look(0, 45.5); }))],
    ...garden.holds, ...court.holds,
    smile2: () => [row(button('primary', '🐾 ' + T('ui.again'), () => { api.close(); secondVisit(B(), true); look(0, api.layout().cord.z); }))],
  };

  const tune = {
    id: 'escape-cheshire', bpm: 84, swing: 1.15,
    chords: [[50, 57, 62, 64], [48, 55, 60, 64], [45, 52, 57, 62], [43, 50, 57, 59]], pad: true,
    bass: [38, 36, 33, 31], bassHits: [[0, 0, 2.6]], kick: [], snare: [], rim: [3, 6], hat: null,
    scale: [62, 64, 67, 69, 71, 74, 76], melodyFrom: 4, melody: 0.36, lead: 'bell',
  };

  return {
    dressed: (r) => r?.state === 'clear' && sceneRun === r.id, // (till the cat has said its word: finale)
    wear: (r) => TEAM_LOOKS[(r?.me || 0) % TEAM_LOOKS.length],
    models: cheshireModels(io), tune, rush: { ...tune, id: 'escape-cheshire-rush', bpm: 120, melody: 0.46 },
    ownInspect: true,
    closeup(id) {
      const c = clue(), b = B();
      if (id === 'clock') return { data: { out: !!c.tidy && !has(done(), 12), night: court.isNight(), goes: has(done(), 12) } };
      if (id === 'chest') return { data: { open: has(done(), 13) } };
      if (id === 'rack') return { data: { on: b?.S.bowl, hand: b?.carrying } };
      if (id === 'shelf') return { data: { run: api.run()?.id || 0 } };
      return {};
    },
    holds: (id) => (HOLDS[id] ? HOLDS[id]() : []),
    bag(r, item) {
      const b = B();
      const pieces = [garden.bag(item), court.bag(item)].some(Boolean);
      if (!b?.carrying) return pieces;
      item('🥣', 'bowl', el('div', 'esc-big', T('bowl.' + b.carrying)), hint(T('item.bowl.text')));
      return true;
    },
    action(p, r, L) {
      const b = B();
      if (!b || turning) return null;
      return { tea: teaAction, shelf: shelfAction, party: partyAction, table: tableAction, ...garden.actions, ...court.actions }[b.zone]?.(p, b, L) || null;
    },
    dress(built, r, { playing }) {
      const b = built.escape || built;
      if (!playing) {
        if (r?.state !== 'clear') { cap?.remove(); cap = null; }
        if (r?.state !== 'clear' && sceneRun) { sceneRun = null; draft = null; b.reset(); }
        return;
      }
      if (sceneRun !== r.id || b.sceneOf !== r.id) { sceneRun = b.sceneOf = r.id; b.reset(); }
      b.follow(me()); // (every time: the team's hanbok is put on after the first look, and that makes me a new body; the old one stays at the door)
      const c = r.clue || {}, d = D(), S = b.S;
      Object.assign(S, { out: !!c.tidy, prop: !!c.prop });
      if (!alone()) mates(b, c, d);
      // The rabbit runs by once the first words have been read.
      if (!d.rabbit && b.zone === 'tea' && !api.viewing() && !document.querySelector('.esc-splash, .esc-brief')) {
        d.rabbit = true;
        if (!c.tidy) setTimeout(() => { if (B() !== b || b.zone !== 'tea' || !api.playing()) return; if (innerWidth < innerHeight) look(-0.25, 50.4); else look(0.9, 47); b.rabbitTea({ tell: (ev) => { if (ev === 'watch') { sfx('tock'); caption('ui.rabbit1', 3600); } } }); }, 500);
      }
      if (!b.catOn) b.smileAt('tea', d.smile1 && !c.prop && !court.isNight());
      if (b.zone !== 'tea' || api.viewing() !== 'shelf') { if (S.door === 'wide' && !held) S.door = 'ajar'; } // (walked away: the hand is off the door)
      if (b.zone === 'way' && !turning && dist(api.atMe(), api.layout().wayOut) < 1.1) toTable(); // (walked out at the far end)
    if (b.zone === 'table' && !turning) {
        if (!d.demo && onTop() && !S.rung) { // (once I stand on the table)
          d.demo = true; b.nod(); caption('ui.hatSmall', 3600); setTimeout(() => { if (B() === b && b.zone === 'table' && api.playing()) secondVisit(b); }, 900); }
        if (!b.busy && !d.arrived && !S.onTray && api.atMe().z < api.layout().cord.z - 7.6) crossed(b);
      }
      garden.dress(b, c, d);
      court.dress(b, c, d);
    },
    solved(k) {
      const b = B(), L = api.layout();
      if (!b || !L) return true;
      sfx(k === 1 ? 'door' : 'reveal');
      if (k === 2) { // (by the operators' key: set down on the far side)
        if (b.zone === 'table' && api.atMe().z > L.cord.z - 7 && !(D().crossing > Date.now())) { if (alone()) api.game.warp(0.6, L.cord.z - 9, Math.PI); else caption('ui.mateCross', 4200, true); }
        return true;
      }
      if (k > 4) { court.solved(k, !alone()); return true; }
      if (k > 2) { garden.solved(k, !alone()); return true; }
      const mate = !alone() && !(k === 0 ? D().climbing : D().through); // (a teammate did it: I stay where I am, and may follow)
      if (k === 0 && !b.S.climbed) { // (by the operators' key: as if it had been done)
        D().smile1 = true; put(b, L.chair, Math.PI);
        if (!mate) climb();
      }
      if (k === 1) { D().smile1 = true; if (!mate) { if (D().through) toWay(); else turn(true, L.tableIn.x, L.tableIn.z, Math.PI); } } // (by the operators' key: straight to the table)
      if (mate) { if (b.zone === 'tea' || b.zone === 'shelf') caption(k ? 'ui.mateThrough' : 'ui.mateUp', 4200, true); } else if (!k) setTimeout(() => say('next.0'), 0);
      return true;
    },
    // Over: the cat comes in and sits down; then back to the front of the house.
    finale(finish) {
      const b = B(), L = api.layout(), built = api.built();
      api.close();
      if (!b || !L) { finish(); return; }
      court.finale(b, (ms) => {
        setTimeout(() => { if (api.built() !== built) return; sceneRun = null; draft = null; b.reset(); b.follow(null); api.game.warp(L.out.x, L.out.z, 0); finish(); }, ms);
      });
    },
    hintProps: (k) => {
      const z = B()?.zone;
      if (k === 0) return clue().tidy ? ['marks'] : ['kitchen'];
      if (k === 1) return z === 'tea' ? ['marks'] : [];
      if (k > 5) return court.hintProps(k);
      if (k > 2) return garden.hintProps(k);
      return z === 'party' ? ['rack'] : z === 'table' ? ['snack'] : [];
    },
    hintWhere: (k) => T(`where.${k}${k === 0 && !clue().tidy ? 'a' : ''}`),
    reveal: (k) => el('p', 'esc-story', T('reveal.' + k)),
    get draft() { return draft; }, get scene() { return B(); }, // (tests)
  };
}
