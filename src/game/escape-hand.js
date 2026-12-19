// The hand in an escape room (방탈출) whose own part has none: a thing from
// the bag is taken in hand, and only then used on whatever you look into or
// walk up to (Yozi 2026-12-19: "too often it says where to use the key; I'd
// rather hold it and think where it goes", in every room). Nothing says
// where a thing goes: a lock only says what is seen, a wrong place says
// there is no use for it here, and the hint button tells the rest.
//
// What it opens that the server does not keep (a door that opened by itself
// once the thing was found) is opened by my own hand: remembered for this
// game in this tab (sessionStorage), so a reload keeps the door open.
// The first room keeps its key on the server (escape_use); the Seongsu,
// study, train and jewel rooms have hands of their own.
const STYLE = `
.esc-hand { position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%); z-index: 60; background: #2a2118; color: #fff8e2; border-radius: 22px; padding: 6px 8px 6px 14px; font-size: 20px; display: flex; gap: 8px; align-items: center; box-shadow: 0 3px 10px rgba(0,0,0,.4); border: 1px solid #c9a23f; }
.esc-hand[hidden] { display: none; }
.esc-hand button { border: 0; border-radius: 50%; width: 30px; height: 30px; background: #fff8e2; color: #2a2118; font-size: 14px; cursor: pointer; }
`;

// { button, t, toast, sfx, runId: () => id, playing: () => bool, close, redraw, panelOpen: () => bool }
// (the chip hides while a panel is open, so it never covers the panel's buttons: call sync then)
export function createEscapeHand(api) {
  let held = null, chip = null; // held: { k, icon, label }
  if (!document.getElementById('esc-hand-css')) {
    const s = document.createElement('style');
    s.id = 'esc-hand-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const key = () => 'mk.esc.used.' + api.runId();
  const mem = new Set(); // (what is kept when storage is blocked: run id + thing)
  const usedSet = () => { let s; try { s = new Set(JSON.parse(sessionStorage.getItem(key()) || '[]')); } catch { s = new Set(); } for (const x of mem) if (x.startsWith(api.runId() + ':')) s.add(x.slice(x.indexOf(':') + 1)); return s; };
  function show() {
    if (held && !api.playing()) held = null;
    if (!held) { chip?.remove(); chip = null; return; }
    if (!chip) { chip = document.createElement('div'); chip.className = 'esc-hand'; document.body.append(chip); }
    chip.hidden = !!api.panelOpen?.();
    if (chip.dataset.k === held.k) return;
    chip.dataset.k = held.k;
    const what = document.createElement('div');
    what.textContent = '✋ ' + held.icon + ' ' + held.label;
    chip.replaceChildren(what, api.button('', '✕', () => { drop(); api.redraw(); }));
  }
  function drop() { held = null; show(); }
  const hand = {
    get k() { return held?.k || null; },
    is: (k) => held?.k === k,
    drop,
    sync: show, // (call when the game changes: an ended game empties the hand)
    // The bag's button for a thing: take it in hand (the bag closes, so you can walk with it).
    holdButton(k, icon, label) {
      if (held?.k === k) return api.button('chip', '✋ ' + api.t('escape.inHand'), () => { drop(); api.redraw(); });
      const b = api.button('primary', '✋ ' + api.t('escape.hold'), () => { held = { k, icon, label }; api.sfx?.('tap'); show(); api.close(); });
      b.dataset.hand = k;
      return b;
    },
    // Where the thing in my hand works: the button that uses it (marked, so the
    // frame does not add its own "no use here" one).
    useButton(onUse) {
      if (!held) return null;
      const h = held;
      const b = api.button('primary', '✋ ' + h.icon + ' ' + api.t('escape.use'), () => onUse(h.k));
      b.dataset.use = '1';
      return b;
    },
    // Anywhere else: the same button, and nothing happens.
    noUse() { return hand.useButton(() => api.toast(api.t('escape.useFar'))); },
    // What my hand opened that the server does not keep (this game, this tab).
    used: (k) => !!api.runId() && usedSet().has(k),
    markUsed(k) {
      if (!api.runId()) return;
      mem.add(api.runId() + ':' + k);
      const s = usedSet();
      s.add(k);
      try { sessionStorage.setItem(key(), JSON.stringify([...s])); } catch { /* storage blocked: kept until the tab closes */ }
    },
  };
  return hand;
}
