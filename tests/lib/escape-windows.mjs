// Every button of an escape room, pressed: the room's own windows
// (createUi of game/escape-<room>-ui.js) on a page that is only names and
// lists, over the room's own rules. No browser, no pictures.
//
// Why: a player spent a whole game on three pages that would not turn, and
// nothing said why (the Secret Study's light table, 2026-12-22). The rules
// refused; the window drew the pages all the same. No playthrough finds
// that, because a playthrough does things in the right order.
import { readyIn } from '../../src/core/escape-rules.js';

const element = (tag) => {
  const e = {
    tag, kids: [], dataset: {}, disabled: false, className: '', onclick: null, textContent: '', value: '', attrs: {}, on: {},
    style: { setProperty() {}, removeProperty() {} },
    append(...k) { e.kids.push(...k); }, prepend(...k) { e.kids.unshift(...k); }, appendChild(k) { e.kids.push(k); return k; }, before() {}, after() {}, replaceWith() {},
    replaceChildren(...k) { e.kids = k; }, remove() {}, setAttribute(k, v) { e.attrs[k] = v; }, getAttribute: (k) => e.attrs[k] ?? null, removeAttribute() {},
    addEventListener(k, f) { (e.on[k] ||= []).push(f); }, removeEventListener() {}, setPointerCapture() {}, focus() {}, blur() {}, scrollIntoView() {},
    querySelector: () => element('i'), querySelectorAll: () => [], contains: () => false, closest: () => null, matches: () => false,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100 }),
    getContext: () => pen, animate: () => ({ finished: Promise.resolve(), cancel() {} }), isConnected: true, width: 100, height: 100,
    classList: { add() {}, remove() {}, toggle() {}, contains: (c) => e.className.split(' ').includes(c) },
  };
  for (const [k, at] of [['firstChild', 0], ['lastChild', -1], ['firstElementChild', 0], ['lastElementChild', -1]]) Object.defineProperty(e, k, { get: () => e.kids.at(at) });
  Object.defineProperty(e, 'children', { get: () => e.kids.filter((x) => x && typeof x === 'object') });
  Object.defineProperty(e, 'childNodes', { get: () => e.kids });
  return e;
};
const pen = new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'measureText' ? () => ({ width: 10 }) : /^create/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } });

// Anything not named answers nothing.
const quiet = (own) => new Proxy(own, { get: (o, k) => (k in o ? o[k] : typeof k === 'symbol' || k === 'then' ? undefined : () => undefined) });

// room: { rules, createUi, props, way(p, ex, done) → [[step, move, prop, arg]…], shut?(id, done, ex) (behind a door still shut), extra? }
// → { silent, astray, stuck, states, pressed }
export async function pressEverything({ rules, createUi, props, way, shut = () => false, open = () => ({}), games = 12, rnd, level = 1, scene = null, layout = null }) {
  globalThis.document = { createElement: element, createElementNS: (_, t) => element(t), createTextNode: (s) => s, getElementById: () => element('style'), body: element('body'), head: element('head'), addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [], hidden: false };
  globalThis.window ||= globalThis;
  globalThis.Node ||= class { static [Symbol.hasInstance](e) { return !!e?.kids; } };
  const silent = new Map(), astray = new Map(), stuck = new Set();
  let states = 0, pressed = 0;
  const later = [], realTimeout = globalThis.setTimeout, realInterval = globalThis.setInterval;
  const all = (1 << rules.puzzles) - 1;
  try {
    globalThis.setTimeout = (f, ms, ...a) => (ms > 0 ? (later.push(f), 0) : realTimeout(f, ms, ...a));
    globalThis.setInterval = () => 0;
    globalThis.requestAnimationFrame ||= () => 0;
    globalThis.cancelAnimationFrame ||= () => {};
    for (let n = 0; n < games; n++) {
      const p = rules.makePuzzle(rnd), g = { done: 0, extra: {}, me: 0, n: 1, now: 1e6, away: [], ...open(p) };
      const el = (tag, cls, text) => { const e = element(tag); if (cls) e.className = cls; if (text != null && text !== '') { e.kids.push(text); e.textContent = String(text); } return e; };
      const run = () => ({ id: 'r' + n, room: rules.id, done: g.done, state: 'playing', paid: true, me: 0, n: 1, names: ['me'], ends_at: g.now + 20 * 60000, tries: 0, hints: 0, hint_max: 8, hint_lv: Array(rules.puzzles).fill(0), lens: Array(rules.puzzles).fill(4), wait_ms: 0,
        clue: rules.cluesFor(p, g.done, 0, 1, { away: [], extra: g.extra, now: g.now }) });
      const seen = { moves: [], said: 0 };
      const button = (cls, text, fn) => { const b = el('button', cls, text); b.onclick = fn; return b; };
      const ui = createUi(quiet({
        el, button, hint: (t) => el('p', 'hint', t), has: (d, k) => (d & (1 << k)) !== 0, ready: (k) => readyIn(rules.need, g.done, k), playing: () => true, t: (k) => k, isOp: () => false,
        run, now: () => g.now, act: async (what, arg = {}) => { const d = rules.act(p, g, what, arg) || { error: 'bad' }; seen.moves.push({ what, arg, d }); return d; },
        toast: () => { seen.said += 1; }, lock: () => [], atMe: () => ({ x: 0, y: 0, z: 0 }), built: () => scene, layout: () => layout, peers: () => [], game: quiet({}), viewing: () => null, countdown: () => {},
      }));
      const buttons = (list) => [list].flat(9).flatMap((e) => (e && typeof e === 'object' ? [...(e.onclick && !e.disabled ? [e] : []), ...buttons(e.kids || [])] : []));
      const bag = () => { const out = []; ui.bag?.(run(), (icon, key, ...kids) => out.push(...kids)); return buttons(out); };
      const say = (map, k) => { if (!map.has(k)) map.set(k, g.done); };
      const press = async (where, list, i) => {
        const keep = { done: g.done, extra: structuredClone(g.extra) };
        seen.moves.length = 0; seen.said = 0;
        const b = list()[i];
        if (!b) return;
        await b.onclick({ stopPropagation() {}, preventDefault() {}, target: b, currentTarget: b });
        pressed += 1;
        for (const { what, arg, d } of seen.moves) if ((d.status === 'stage' || d.error === 'stage') && !seen.said) say(silent, `${where}: ${what} ${JSON.stringify(arg)}`.slice(0, 90));
        Object.assign(g, keep);
      };
      const then = (when) => (when ? when(g.now) : g.now + 15000);
      for (let turn = 0; g.done !== all; turn++) {
        if (turn > 400) { stuck.add('no end: ' + g.done); break; }
        states += 1;
        const moves = way(p, g.extra, g.done), next = [];
        for (let k = 0; k < rules.puzzles; k++) {
          if (!readyIn(rules.need, g.done, k)) continue;
          const on = moves.find(([s, what, , arg, when]) => {
            if (s !== k) return false;
            if (what === 'lock') return true;
            const d = rules.act(p, { ...g, now: then(when), extra: structuredClone(g.extra) }, what, arg);
            return d && !d.status && !d.wrong && ((d.set_done || 0) & ~g.done || (d.extra && JSON.stringify(d.extra) !== JSON.stringify(g.extra)));
          });
          if (!on) { stuck.add(`step ${k} is open but nothing moves it on (done ${g.done})`); continue; }
          next.push(on);
          const at = [on[2]].flat(), glow = ui.hintProps?.(k, level, run()) || [];
          if (!at.includes('bag') && !at.some((id) => glow.includes(id))) say(astray, `step ${k}: next is ${on[1]} at ${at}, the hint shows ${glow.join(' ') || 'nothing'}${ui.hintWhere?.(k, run()) ? ' (in words: ' + ui.hintWhere(k, run()) + ')' : ''}`);
        }
        const near = props.filter((id) => !shut(id, g.done, g.extra));
        for (const id of near) for (let i = 0, m = buttons(ui.holds(id, run()) || []).length; i < m; i++) await press(id, () => buttons(ui.holds(id, run()) || []), i);
        // The bag, and each thing in it taken in hand and tried on everything.
        for (let i = 0, m = bag().length; i < m; i++) {
          const b = bag()[i], held = b?.dataset.hand;
          if (!held) { await press('bag', bag, i); continue; }
          for (const id of near) {
            bag().find((x) => x.dataset.hand === held)?.onclick();
            const list = () => buttons(ui.holds(id, run()) || []);
            const m2 = list().length;
            for (let j = 0; j < m2; j++) {
              bag().find((x) => x.dataset.hand === held)?.onclick();
              await press(`${id} with ${held}`, list, j);
              // (some things open their controls once the hand has touched them)
              if (j === 0) for (let q = 1; q < list().length; q++) await press(`${id} with ${held}`, list, q);
            }
          }
        }
        if (!next.length) break;
        const [k, what, , arg, when] = next[Math.floor(rnd() * next.length)];
        g.now = then(when);
        const d = what === 'lock' ? { ...rules.check?.(p, k, p.ans[k], { extra: g.extra }), set_done: 1 << k } : rules.act(p, g, what, arg);
        g.done |= d.set_done || 0; if (d.extra) g.extra = d.extra;
        later.length = 0;
      }
    }
  } finally { globalThis.setTimeout = realTimeout; globalThis.setInterval = realInterval; }
  const list = (m) => [...m].map(([k, d]) => `${k} [done ${d}]`);
  return { silent: list(silent), astray: list(astray), stuck: [...stuck], states, pressed };
}
