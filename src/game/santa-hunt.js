// Find Santa (산타를 찾아라, Yozi 2026-12-22), Christmas 2026 until the end
// of 27 December KST. Where he walks and when: core/santa-hunt.js. Every
// player sees him in the same place, walking at one steady pace. Talk to
// him the first time and he gives his present, once per account: the
// server says yes first (santa_find, supabase/211_santa_hunt.sql) and pays
// the coins once (reward 'santa'); the reindeer leaves 7 days later on the
// server too. The 📅 window says which street he is in now, with no way-finding to him.
// Downloaded with import() once the game is up, only while it is on.
//
// game: { scene, labels, makeNpc(name, look), randomLook(), placeLabels(o,
// camera, w, h), groundY(x, z), roads, fronts() (the shop doors), wallet, inventory, timedWear, bag,
// setPet(id), titleFresh(), rpc(name) → Promise<{ data, error }>, toast(msg), sfx,
// panel (the 📅 window), refresh() }
import { t, getLanguage, localName } from '../core/i18n.js';
import { say } from '../core/npcs.js';
import { UMBRELLAS } from '../data/umbrellas.js';
import {
  santaOn, santaPlace, santaPath, santaAt, santaWhen, nearestDoor, SANTA_PLACES, SANTA_END, SPEED,
  SANTA_PAY, SANTA_PET, SANTA_UMBRELLA, SANTA_ONCE, loadFound, saveFound, FOUND_KEY,
} from '../core/santa-hunt.js';
import '../ui/santa-hunt.css';

const SHOW_NEAR = 160; // drawn within this many metres
const TALK_NEAR = 2.6;
const UMB_OWED = 'mk.santaUm'; // the umbrella he still has for you (your bag was full)
// What he says from the second time on (Yozi 2026-12-23: no present, greetings in turn).
const AGAIN = [
  () => ['호호호! 메리 크리스마스!', 'hohoho! meri keuriseumaseu!', t('santa.again')],
  () => ['선물은 잘 쓰고 있니?', 'seonmureun jal sseugo itni?', t('santa.again2')],
  () => ['루돌프랑 산책은 했니?', 'rudolpeurang sanchaegeun haenni?', t('santa.again3')],
  () => ['착한 일 많이 하면 내년에도 올게!', 'chakan il mani hamyeon naenyeonedo olge!', t('santa.again4')],
];
const LOOK = { model: 'santa-suit', skirt: null, head: 'santa-hat', hatPatch: null, face: 'santa-beard', hand: 'santa-gloves', dye: 'silver', skin: 'fair', shoes: 'black', back: null, tee: null };

export function createSantaHunt(game) {
  // ?santa=1: on whatever the date (for looking at it; the server still decides).
  const force = new URLSearchParams(globalThis.location?.search || '').get('santa') === '1';
  const S = { npc: null, place: null, line: null, shown: false, busy: false, found: loadFound(), again: 0, panel: null, toldAt: null };
  const paths = new Map(); // place id → its way (or null: not on this map)
  const pathOf = (pl) => { if (!paths.has(pl.id)) paths.set(pl.id, santaPath(game.roads, pl.road, pl.within)); return paths.get(pl.id); };
  const placeName = (pl) => localName(pl.name, getLanguage());
  const owedUmbrella = () => { try { return localStorage.getItem(UMB_OWED) === '1'; } catch { return false; } };
  const setOwed = (v) => { try { if (v) localStorage.setItem(UMB_OWED, '1'); else localStorage.removeItem(UMB_OWED); } catch { /* storage blocked */ } };

  // The shop doors near each place's way, once: [{ id, x, z }].
  const doors = new Map();
  const doorsOf = (pl) => {
    if (!doors.has(pl.id)) {
      const line = pathOf(pl), near = (x, z) => line.some(([a, b]) => Math.hypot(a - x, b - z) < 260);
      doors.set(pl.id, (game.fronts?.() || []).filter((i) => !i.outdoor && !i.alt && !i.bare && i.store?.category !== 'home' && !i.store?.workshop?.startsWith?.('escape') && near(i.door.x, i.door.z))
        .map((i) => ({ id: i.store.id, x: i.door.x, z: i.door.z })));
    }
    return doors.get(pl.id);
  };
  // Where he is right now: { place, until, x, z, ry, shop (the store id he
  // is inside, or null) } (null while off).
  function now(ms = Date.now()) {
    if (!santaOn(ms, force)) return null;
    const { place, from, until } = santaPlace(ms);
    const line = pathOf(place);
    if (!line) return null;
    const w = santaWhen(ms, from), at = santaAt(line, from + w.walked, from);
    const shop = w.inShop ? nearestDoor(doorsOf(place), at.x, at.z)?.id || null : null;
    return { place, until, line, ...at, shop, stopped: w.inShop };
  }

  function build() {
    const n = game.makeNpc('🎅 ' + t('santa.name'), { ...game.randomLook(), ...LOOK });
    n.ch.root.visible = false;
    n.tag.style.display = 'none';
    n.labelY = 1.75;
    game.scene.add(n.ch.root);
    S.npc = n;
  }

  // Each frame on the street.
  function update(dt, p, camera, w, h) {
    const at = now();
    if (!at) { hide(); return; }
    if (at.place !== S.place) { S.place = at.place; render(); announce(at.place); }
    const d = Math.hypot(p.x - at.x, p.z - at.z);
    if (d > SHOW_NEAR || at.shop) { hide(); return; } // (in a shop: drawn only in there, inside())
    if (!S.npc) build();
    const r = S.npc.ch.root;
    if (r.parent !== game.scene) game.scene.add(r);
    S.room = null;
    r.position.set(at.x, game.groundY(at.x, at.z) || 0, at.z);
    r.rotation.y = at.ry;
    r.visible = S.shown = true;
    S.npc.ch.animate(dt, at.stopped ? 0 : SPEED / 12 * 3); // (stopped with no shop near: looking round)
    game.placeLabels(S.npc, camera, w, h);
  }
  // Inside a shop: he is there when it is his shop now, a few steps in from
  // the door, looking round. room: the shop's scene; exit: its way out.
  function inside(storeId, p, dt, camera, w, h, room, exit) {
    const at = now();
    if (at && at.place !== S.place) { S.place = at.place; render(); }
    if (!at || at.shop !== storeId || !room) { hide(); S.room = null; return; }
    if (!S.npc) build();
    const r = S.npc.ch.root;
    if (S.room !== room) { // (just came in, or I just came in: by the door, a step towards the room)
      S.room = room;
      room.add(r);
      const ex = exit || { x: p.x, z: p.z }, dx = p.x - ex.x, dz = p.z - ex.z, k = Math.hypot(dx, dz) || 1;
      const x = ex.x + (dx / k) * 1.6 + (-dz / k) * 1.2, z = ex.z + (dz / k) * 1.6 + (dx / k) * 1.2;
      r.position.set(x, 0, z);
      r.rotation.y = Math.atan2(p.x - x, p.z - z);
    }
    r.visible = S.shown = true;
    S.npc.ch.animate(dt, 0);
    game.placeLabels(S.npc, camera, w, h);
  }
  function hide() {
    if (!S.shown) return;
    S.shown = false;
    if (S.npc) { S.npc.ch.root.visible = false; S.npc.tag.style.display = 'none'; if (S.npc.bubble) S.npc.bubble.style.display = 'none'; }
  }
  // The street toast when he moves on to a new alley (not the first time
  // this visit unless he is still to be found).
  function announce(place) {
    if (S.found && !owedUmbrella()) return;
    if (S.toldAt == null) { S.toldAt = Date.now(); setTimeout(() => game.toast(t('santa.appear', { place: placeName(place) })), 20000); return; }
    game.toast(t('santa.appear', { place: placeName(place) }));
  }

  // The button when you are beside him.
  function act(p) {
    if (!S.shown || S.busy) return null;
    const r = S.npc.ch.root.position;
    if (Math.hypot(p.x - r.x, p.z - r.z) > TALK_NEAR) return null;
    return { key: 'santa', label: '🎅 ' + t('santa.talk'), run: talk };
  }

  async function talk() {
    const n = S.npc;
    if (S.found && !owedUmbrella()) { say(n, game.labels, AGAIN[S.again++ % AGAIN.length]()); return; } // (no present again: a greeting, a different one each time)
    if (S.found) { // only the umbrella is left (the bag was full)
      if (giveUmbrella()) { game.sfx?.pop?.(); game.toast('☂️ ' + localName(UMBRELLAS[SANTA_UMBRELLA].name, getLanguage())); }
      return;
    }
    say(n, game.labels, ['호호호! 나를 찾았구나!', 'hohoho! nareul chajatguna!', t('santa.hello')]);
    S.busy = true;
    let res = null;
    try {
      const { data, error } = await Promise.race([game.rpc('santa_find'), new Promise((r) => setTimeout(() => r({ error: { message: 'timeout' } }), 8000))]);
      res = error ? null : data;
    } catch { res = null; }
    S.busy = false;
    if (res === 'over' || (!res && !santaOn(Date.now(), false) && !force)) { game.toast(t('santa.over')); return; }
    // 'again': this account had it already. Given here too when this
    // device never saw it (the answer may have been lost on the way); the
    // server pays the coins once and drops the reindeer on its own day.
    if (res === 'ok' || res === 'again') { give(); return; }
    game.toast(t('santa.wait'));
  }

  function give() {
    S.found = true;
    saveFound();
    game.wallet.add(SANTA_PAY, { name: t('santa.giftTitle') }, { r: 'santa', once: SANTA_ONCE });
    const pet = !game.inventory.has(SANTA_PET);
    if (pet) { game.inventory.add(SANTA_PET); game.timedWear.bought(SANTA_PET); }
    const um = !!UMBRELLAS[SANTA_UMBRELLA];
    if (um) setOwed(true);
    const umOk = um && giveUmbrella();
    game.refresh();
    render();
    setTimeout(() => game.titleFresh?.(), 3000); // (the server lists him now: 🎅 「산타를 믿는 사람」)
    present({ pet, um, umOk });
  }
  // Into the bag, unless it is full (then he keeps it for you) or already there.
  function giveUmbrella() {
    if (!UMBRELLAS[SANTA_UMBRELLA]) { setOwed(false); return false; }
    if (game.bag.items.some((e) => e.kind === 'umbrella' && e.u === SANTA_UMBRELLA)) { setOwed(false); return true; }
    if (game.bag.full || game.bag.add({ kind: 'umbrella', u: SANTA_UMBRELLA }) === false) { game.toast(t('santa.bagFull')); return false; }
    setOwed(false);
    game.refresh();
    return true;
  }

  // The present: a box that opens to show what is inside.
  function present({ pet, um, umOk }) {
    const box = document.createElement('div');
    box.className = 'santa-gift';
    const card = document.createElement('div');
    card.className = 'santa-card';
    const title = document.createElement('strong');
    title.textContent = '🎁 ' + t('santa.giftTitle');
    const lid = document.createElement('div');
    lid.className = 'santa-box';
    lid.textContent = '🎁';
    const list = document.createElement('ul');
    list.hidden = true;
    const row = (txt) => { const li = document.createElement('li'); li.textContent = txt; list.append(li); };
    row('💰 ' + t('santa.coins', { n: SANTA_PAY.toLocaleString() }));
    if (pet) row('🦌 ' + t('santa.pet'));
    if (um) row('☂️ ' + localName(UMBRELLAS[SANTA_UMBRELLA].name, getLanguage()) + (umOk ? '' : ' · ' + t('santa.bagFull')));
    row('🎅 ' + t('santa.titleRow', { title: t('title.santa') }));
    const open = document.createElement('button');
    open.className = 'primary';
    open.type = 'button';
    open.textContent = t('santa.giftOpen');
    const walk = document.createElement('button');
    walk.className = 'primary';
    walk.type = 'button';
    walk.hidden = true;
    walk.textContent = '🦌 ' + t('santa.walk');
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.hidden = true;
    ok.textContent = t('santa.thanks');
    open.onclick = () => {
      lid.classList.add('open');
      game.sfx?.pop?.();
      setTimeout(() => { lid.textContent = '✨'; list.hidden = false; open.hidden = true; walk.hidden = !game.inventory.has(SANTA_PET); ok.hidden = false; }, 650);
    };
    walk.onclick = () => { game.setPet(SANTA_PET); box.remove(); };
    ok.onclick = () => box.remove();
    card.append(title, lid, list, open, walk, ok);
    box.append(card);
    document.body.append(box);
  }

  // The 📅 window's line: which street he is in now. No 🧭 way there
  // (Yozi 2026-12-23: finding him is the game, so no guide to Santa).
  function render() {
    const host = game.panel;
    if (!host) return;
    const at = now();
    if (!at && !S.panel) return;
    if (!S.panel) {
      S.panel = document.createElement('div');
      S.panel.className = 'daily-errand santa-line';
      S.panel.append(document.createElement('p'), document.createElement('p'));
      const first = host.querySelector('.daily-sub');
      host.insertBefore(S.panel, first || null);
    }
    const [head, where] = S.panel.children;
    S.panel.hidden = !at;
    if (!at) return;
    const done = S.found && !owedUmbrella();
    head.textContent = done ? t('santa.found') : t('santa.hunt');
    const mins = Math.max(1, Math.ceil((at.until - Date.now()) / 60e3));
    where.className = 'fine';
    where.textContent = t('santa.now', { place: placeName(at.place), m: mins }) + (at.shop ? ' ' + t('santa.inShop') : '');
  }
  setInterval(render, 30e3);
  render();

  // (for the tests and ?debug)
  const state = () => { const a = now(); return a && { place: a.place.id, shop: a.shop, x: +a.x.toFixed(1), z: +a.z.toFixed(1), shown: S.shown, found: S.found, owed: owedUmbrella() }; };
  return { update, inside, hide, act, state, render, preview: present, nearest: () => (S.shown ? S.npc : null), places: SANTA_PLACES, end: SANTA_END, foundKey: FOUND_KEY };
}
