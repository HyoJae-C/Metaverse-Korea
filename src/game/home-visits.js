// Home visits: walk into someone else's home at Modumodu Foret.
// Loaded with import() the first time you go into a home.
//
// Each player picks who may visit (decor.js, mk.homeVisit): everyone,
// friends (the default) or nobody. While you're home with visits open, the
// server lists your home (supabase/047_home_visits.sql) and your home is a
// small multiplayer room; otherwise you're alone in it, as before.
// At the door, "Visit a home" lists the homes you may walk into right now.
// The host's game sends its furniture to the visitors over the room, checks
// each visitor with the server, and keeps the room to its home level's size
// (core/home-stages.js homePeople). Only the
// host can move furniture. When the host goes out, visitors go out too.
import { isPhotoId, okSrc, photoOfFrame } from '../core/ride-photos.js';
import { setPhotoSrc } from '../core/furniture.js';
import { cleanName } from '../core/identity.js';
import { parrotSays } from '../core/pet-bond.js';
import { homePeople, readHomeLevel, OLD_HOME_LEVEL } from '../core/home-stages.js';

const BEAT_MS = 60000; // the server forgets a home after 2 minutes without a beat
const HOST_WAIT_MS = 6000; // a visitor who finds nobody home goes back out

// Room messages, sent as emotes: the layout from the host, or "out you go".
export const layoutMsg = (items) => 'hv:lay:' + JSON.stringify(items.map(([id, x, z, ry, y = 0, off = 0, fish = null, grown = 0, on = 0]) => {
  const a = [id, +x.toFixed(2), +z.toFixed(2), +ry.toFixed(2)];
  if (y || off || fish || grown || on) a.push(+(+y).toFixed(3), off ? 1 : 0); // (only when it's on a table or a lamp is off: messages stay short)
  if (fish || grown || on) a.push(fish || 0); // the fish in a tank (core/fish-tank.js)
  if (grown || on) a.push(grown || 0); // how far a pot plant has grown (core/plant-growth.js)
  if (on) a.push(on === 2 ? 2 : 1); // a TV that is on, and its channel (game/tv.js): the channel was dropped here, so visitors stayed on channel 1 (Yozi 2026-12-02)
  return a;
}));
// The host's wallpaper, floor and door (game/home-finish.js): [wall, floor, door] ids or null.
export const finishMsg = (sel) => 'hv:fin:' + JSON.stringify([sel?.wall || null, sel?.floor || null, sel?.door || null]);
export const kickMsg = (id) => 'hv:kick:' + id;
// The host's pets at home (game/home-pets.js): [[item id, own name or 0], …].
export const petsMsg = (list) => 'hv:pet:' + JSON.stringify(list.slice(0, 20));
// The TV installer's visit (game/tv.js): where they walk to and which way they face, [x, z, ry].
export const tvVisitMsg = (at) => 'hv:tvi:' + JSON.stringify(at.slice(0, 3).map((v) => +(+v).toFixed(2)));
// A ride photo in a frame (core/ride-photos.js): its picture, sent once to
// the people in the room (the layout only names it).
// A visitor at the host's TV: "switch this one" ([piece id, x, z], Yozi 2026-12-01: friends may too).
// A visitor eats from the host's table ([piece id, x, z, which thing, its name]): the host's game takes it off (game/table-food.js).
export const tableEatMsg = (it, i, name) => 'hv:eat:' + JSON.stringify([String(it.id), +(+it.x).toFixed(2), +(+it.z).toFixed(2), i | 0, String(name).slice(0, 40)]);
// Where the host's pets are and what they are doing, once a second while someone is visiting (game/home-pets.js snapshot).
export const petStateMsg = (list) => 'hv:ps:' + JSON.stringify(list);
export const tvFlipMsg = (it) => 'hv:tv:' + JSON.stringify([String(it.id), +(+it.x).toFixed(2), +(+it.z).toFixed(2)]);
// The host's pet does a trick ([pet item id, trick, who]): visitors see it too (game/pet-bond.js).
// who: the player in the room whose name a parrot calls ('' = its owner's). Never words: each game writes the name it knows.
export const trickMsg = (id, trick, who = '') => 'hv:trk:' + JSON.stringify([String(id), String(trick), String(who)]);
// The host's parrot drops one on a visitor's head ([pet item id, the visitor]): core/pet-bond.js poopPlan.
export const poopMsg = (pet, who) => 'hv:poo:' + JSON.stringify([String(pet), String(who)]);
export const photoMsg = (id, src) => 'hv:ph:' + id + ':' + src;
export function parseVisitMsg(e) {
  if (typeof e !== 'string' || !e.startsWith('hv:')) return null;
  if (e.startsWith('hv:kick:')) return { kick: e.slice(8) };
  if (e.startsWith('hv:ph:')) { const id = e.slice(6, 42), src = e.slice(43); return isPhotoId(id) && e[42] === ':' && okSrc(src) ? { ph: { id, src } } : null; }
  if (e.startsWith('hv:tv:')) { try { const a = JSON.parse(e.slice(6)); return Array.isArray(a) && a.length === 3 && typeof a[0] === 'string' && a[0].length < 40 && Number.isFinite(a[1]) && Number.isFinite(a[2]) ? { tv: a } : null; } catch { return null; } }
  if (e.startsWith('hv:eat:')) { try { const a = JSON.parse(e.slice(7)); return Array.isArray(a) && a.length === 5 && typeof a[0] === 'string' && a[0].length < 40 && [a[1], a[2]].every(Number.isFinite) && Number.isInteger(a[3]) && a[3] >= 0 && a[3] < 4 && typeof a[4] === 'string' && a[4].length <= 40 ? { eat: a } : null; } catch { return null; } }
  if (e.startsWith('hv:ps:')) { try { const a = JSON.parse(e.slice(6)); return Array.isArray(a) ? { ps: a.slice(0, 20) } : null; } catch { return null; } }
  if (e.startsWith('hv:poo:')) { try { const a = JSON.parse(e.slice(7)); return Array.isArray(a) && a.length === 2 && a.every((v) => typeof v === 'string' && v.length < 40) ? { poo: a } : null; } catch { return null; } }
  if (e.startsWith('hv:trk:')) { try { const a = JSON.parse(e.slice(7)); return Array.isArray(a) && (a.length === 2 || a.length === 3) && a.every((v) => typeof v === 'string' && v.length < 40) ? { trk: a } : null; } catch { return null; } }
  if (e.startsWith('hv:tvi:')) { try { const a = JSON.parse(e.slice(7)); return Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) ? { tvi: a } : null; } catch { return null; } }
  if (e.startsWith('hv:pet:')) { try { const a = JSON.parse(e.slice(7)); return Array.isArray(a) ? { pets: a.slice(0, 20) } : null; } catch { return null; } }
  if (e.startsWith('hv:fin:')) { try { const [wall, floor, door] = JSON.parse(e.slice(7)); return { fin: { wall, floor, door } }; } catch { return null; } }
  if (e.startsWith('hv:lay:')) { try { const a = JSON.parse(e.slice(7)); return Array.isArray(a) ? { lay: a.slice(0, 80) } : null; } catch { return null; } }
  return null;
}
export const homeRoom = (base, hostId) => `${base}-home-${hostId}`;

const PET_BEAT_MS = 1000;

export function createHomeVisits(game) {
  const { $, t, shop, cloud, decor } = game;
  let lastFlip = 0;
  const lastEat = new Map(); // visitor → when they last ate from my table
  let hosting = null; // { built, token } while I'm in my own home with visits open
  let guest = null; // { host: { net, name }, timer } while I'm in someone else's home
  let beat = 0, petBeat = 0, token = 0, sheet = null;

  // --- In my own home ---
  async function openMine(built) {
    const my = ++token;
    if (decor.visit() === 'none') { cloud.call('home_close'); return; }
    await game.claimChatId?.();
    const r = await cloud.call('home_open_set', { p_net: game.myId, p_visit: decor.visit() });
    if (my !== token || r.data !== 'ok') return; // left already, or the server isn't set up: stay alone
    hosting = { built };
    game.joinRoom(homeRoom(game.roomId, game.myId), built.scene);
    clearInterval(beat);
    beat = setInterval(() => cloud.call('home_open_set', { p_net: game.myId, p_visit: decor.visit() }), BEAT_MS);
    clearInterval(petBeat);
    petBeat = setInterval(() => { // my pets, as they are now, for whoever is visiting
      const list = hosting && game.others.players.size ? decor.petSnapshot?.() : null;
      if (list?.length) game.net.sendEmote(petStateMsg(list));
    }, PET_BEAT_MS);
  }
  function closeMine() {
    clearInterval(beat);
    beat = 0;
    clearInterval(petBeat);
    petBeat = 0;
    if (hosting) cloud.call('home_close');
    hosting = null;
    for (const tm of poopTimers.values()) clearTimeout(tm);
    poopTimers.clear();
  }
  const people = () => game.others.players.size + 1;
  async function guestCame(id) {
    if (people() > homePeople(readHomeLevel())) { game.net.sendEmote(kickMsg(id)); return; }
    const r = await cloud.call('home_guest_ok', { p_guest_net: id });
    if (!hosting) return;
    if (r.data === false) { game.net.sendEmote(kickMsg(id)); return; }
    sentPhotos.clear(); // (a newcomer needs the pictures too)
    sendLayout();
    planPoop(id);
  }
  // My parrot's prank on this visitor, if the roll says so (only my game rolls; once for each visit).
  const poopTimers = new Map();
  async function planPoop(id) {
    if (poopTimers.has(id)) return;
    poopTimers.set(id, 0);
    const plan = await game.parrotPrank?.();
    if (!plan || !hosting || !game.others.players.has(id)) return;
    poopTimers.set(id, setTimeout(() => {
      if (!hosting || !game.others.players.has(id)) return;
      game.net.sendEmote(poopMsg(plan[0], id));
      showPoop([plan[0], id]);
    }, plan[1] * 1000));
  }
  // Everyone in the home sees it: the parrot says its line, and the dropping lands.
  function showPoop([pet, who]) {
    if (!decor.petSay?.(pet, t('parrot.blame'))) return false; // (no such parrot here)
    if (who === game.myId) game.onParrotPoop?.(guest?.host.name || '');
    else game.others.chat(who, '💩', 3000);
    return true;
  }
  let layoutTimer = 0;
  const sentPhotos = new Set();
  function sendLayout() {
    clearTimeout(layoutTimer);
    layoutTimer = setTimeout(() => {
      const items = decor.layout();
      if (!hosting || !items || !game.others.players.size) return;
      game.net.sendEmote(layoutMsg(items));
      game.net.sendEmote(finishMsg(decor.finish?.current()));
      game.net.sendEmote(petsMsg(decor.petList?.() || []));
      for (const [id] of items) { // the pictures in the frames, once each
        const p = game.photos?.get(photoOfFrame(id));
        if (p && !sentPhotos.has(p.id)) { sentPhotos.add(p.id); game.net.sendEmote(photoMsg(p.id, p.src)); }
      }
    }, 300);
  }
  // The visit setting changed while I'm home.
  function visitChanged(v) {
    if (!decor.decor || decor.decor.guest) return;
    if (v === 'none') {
      if (hosting) { game.net.sendEmote(kickMsg('*')); game.goSolo(hosting.built.scene); }
      closeMine();
      token++;
      cloud.call('home_close');
      shop.toast(t('home.closed'));
    } else if (hosting) cloud.call('home_open_set', { p_net: game.myId, p_visit: v });
    else { openMine(decor.decor.built); shop.toast(t('home.opened')); }
  }

  // --- Visiting ---
  function visit(host, front) {
    closeList();
    const name = cleanName(host.name) || '?';
    const label = t('home.ofName', { name });
    guest = { host: { net: host.net_id, name, level: host.level } }; // (level: the host's home size, 053_home_levels.sql)
    game.enterStore({ ...front, store: { ...front.store, visitHost: guest.host, name: { en: label, ko: label } } });
  }
  function openGuest(store, built) {
    const my = ++token;
    decor.openGuest(store, built);
    game.joinRoom(homeRoom(game.roomId, store.visitHost.net), built.scene);
    guest = { host: store.visitHost };
    guest.timer = setTimeout(() => {
      if (my !== token || !guest) return;
      if (game.others.nameOf(guest.host.net) == null) { shop.toast(t('home.notHome', { name: guest.host.name })); game.leaveStore(); }
      else if (people() > homePeople(guest.host.level || OLD_HOME_LEVEL)) { shop.toast(t('home.visitFull', { name: guest.host.name, n: homePeople(guest.host.level || OLD_HOME_LEVEL) })); game.leaveStore(); }
    }, HOST_WAIT_MS);
  }

  // --- The list at the door ---
  function closeList() { if (sheet) sheet.hidden = true; }
  async function openList(front) {
    if (!sheet) {
      sheet = document.createElement('div');
      sheet.className = 'sheet';
      sheet.id = 'visit-panel';
      sheet.innerHTML = '<button class="sheet-x" aria-label="Close">✕</button><strong></strong><p class="fine"></p><div class="visit-list"></div>';
      sheet.querySelector('.sheet-x').onclick = closeList;
      $('hud').append(sheet);
    }
    sheet.hidden = false;
    sheet.querySelector('strong').textContent = '🏘️ ' + t('home.visitTitle');
    const note = sheet.querySelector('p'), list = sheet.querySelector('.visit-list');
    note.textContent = '…';
    list.replaceChildren();
    const r = await cloud.call('open_homes');
    if (sheet.hidden) return;
    if (r.error) { note.textContent = t('home.visitSoon'); return; }
    const homes = (r.data || []).filter((h) => h.net_id !== game.myId);
    note.textContent = homes.length ? t('home.visitPick') : t('home.visitEmpty');
    list.append(...homes.map((h) => {
      const b = document.createElement('button');
      const n = document.createElement('span');
      n.textContent = '🏠 ' + t('home.ofName', { name: cleanName(h.name) || '?' });
      const tag = document.createElement('small');
      tag.textContent = h.friend ? '👫 ' + t('home.friend') : '';
      b.append(n, tag);
      b.onclick = () => visit(h, front);
      return b;
    }));
  }

  return {
    // Walked into a home (main.js enterStore, after it went solo).
    entered(store, built) {
      if (store.visitHost) openGuest(store, built);
      else openMine(built);
    },
    // Walked out of a home.
    left() {
      token++;
      clearTimeout(guest?.timer);
      clearTimeout(layoutTimer);
      sentPhotos.clear();
      guest = null;
      closeMine();
    },
    onJoin(id) { if (hosting) guestCame(id); },
    onLeave(id) {
      clearTimeout(poopTimers.get(id)); poopTimers.delete(id); // (they may come again: a new visit, a new roll)
      if (guest && id === guest.host.net) { shop.toast(t('home.hostLeft', { name: guest.host.name })); game.leaveStore(); }
    },
    // A room message ('hv:…'): true if it was one.
    onMsg(id, e) {
      const m = parseVisitMsg(e);
      if (!m) return false;
      if (m.eat) { // a visitor eats from my table (no more than a bite a second each)
        if (hosting && game.others.players.has(id) && performance.now() - (lastEat.get(id) || 0) > 1000) { lastEat.set(id, performance.now()); decor.tableEat?.(m.eat, cleanName(game.others.nameOf(id)) || '?'); }
        return true;
      }
      if (m.tv) { // a visitor switched my TV (anyone in my home may; no more than once a second)
        if (hosting && game.others.players.has(id) && performance.now() - lastFlip > 1000) { lastFlip = performance.now(); decor.tvFlip?.(m.tv); }
        return true;
      }
      if (!guest || id !== guest.host.net) return true; // only the host's game speaks for the home
      if (m.lay) decor.showLayout(m.lay);
      if (m.fin) decor.finish?.show(m.fin);
      if (m.tvi) decor.tvVisit?.(m.tvi);
      if (m.pets) decor.showPets?.(m.pets);
      if (m.ps) decor.petStates?.(m.ps);
      if (m.trk) decor.showTrick?.(m.trk, parrotSays(t, m.trk[1], m.trk[2] === game.myId ? game.myName?.() : (m.trk[2] && game.others.players.get(m.trk[2])?.name) || guest.host.name), () => { const r = game.others.players.get(id)?.root; return r ? { x: r.position.x, y: r.position.y, z: r.position.z, ry: r.rotation.y } : null; });
      if (m.poo) { // the host's parrot's prank: on me no more than once a visit
        if (m.poo[1] !== game.myId) { if (game.others.players.has(m.poo[1])) showPoop(m.poo); } else if (!guest.pooed && showPoop(m.poo)) guest.pooed = true;
      }
      if (m.ph && setPhotoSrc(m.ph.id, m.ph.src)) decor.rebuildDecor();
      if (m.kick === game.myId || m.kick === '*') { shop.toast(t('home.kicked', { name: guest.host.name })); game.leaveStore(); }
      return true;
    },
    layoutChanged: sendLayout,
    trick(id, name, who = '') { if (hosting && game.others.players.size) game.net.sendEmote(trickMsg(id, name, who)); },
    eat(it, i, name) { if (guest) game.net.sendEmote(tableEatMsg(it, i, name)); },
    tvFlip(it) { if (guest) game.net.sendEmote(tvFlipMsg(it)); },
    tvVisit(at) { if (hosting && game.others.players.size) game.net.sendEmote(tvVisitMsg(at)); },
    poopNow(pet, id) { if (!hosting || !game.others.players.has(id)) return false; game.net.sendEmote(poopMsg(pet, id)); return showPoop([pet, id]); }, // (e2e: the prank without the wait or the roll)
    visitChanged,
    openList,
    get state() { return { hosting: !!hosting, guest: guest?.host.net || null }; },
  };
}
