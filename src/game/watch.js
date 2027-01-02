// The operators' 👁 view (admin.html → Live map → 👁): this page follows one
// player like a CCTV camera (Yozi 2027-01-01, for reports and bad manners).
// It only runs in admin.html's frame (core/phone-preview.js WATCH).
//
// Who may: the admin page hands over the operator's sign-in token and the
// account to follow, and the server (ops_watch, supabase/290_ops_watch.sql)
// says where that account is, to operators only. Without its answer this page
// joins nothing and shows nobody.
//
// The one watched can't tell: this page is in no room's presence and sends
// nothing (net/area.js ghost), has no account (so no spot, no count, no
// session: core/cloud-save.js), and its own character is never drawn.
//
// Homes and religious places are never shown: the server says only that they
// are in one, and the view stops.
//
// What moves the picture: the player's own movement messages when someone is
// near them (players send none while alone: net/area.js), otherwise the spot
// their game reports to the server every few seconds (net/where.js).
import { inWorship, WORSHIP_ROOMS } from '../data/worship.js';

export const POLL_MS = 2000;
const HOLD_MS = 8000; // seen walking into a religious place: closed until their report (every 3 s) has surely said so
const QUIET_MS = 4000, FAR = 8; // not heard for this long and this many metres from the reported spot: go by the reports
const LIVE_MS = 12000; // (someone standing still says so every 10 s: config.netIdleInterval)
const GLIDE_S = 2.5; // a reported spot is reached in about this long

const CSS = `body.watching > :not(#scene):not(#labels):not(.kpop-layer), body.watching .nametag.me { display: none !important; }
body.watching .nametag.watched { outline: 3px solid #ffb020; }`;

// A team's escape game has a room of its own, named after the run as the
// game names it (game/escape-room.js).
export const runKey = (run) => String(run || '').replace(/[^\w]/g, '').slice(0, 16);

// Where the picture should stand now. heard: when they last moved by message
// (ms, 0: never), at: where they stand here, spot: where they last reported.
export function byReport(heard, at, spot, now) {
  if (!spot) return false;
  if (!heard || !at) return true;
  return now - heard > QUIET_MS && Math.hypot(at.x - spot.x, at.z - spot.z) > FAR;
}

export function createWatch(game) {
  const { cfg } = game;
  let asked = null; // { uid, token } from the admin page
  let spot = null; // the server's last answer, while it is a place we can show
  let here = null; // 'street' or the room's id we are in
  let key = ''; // their escape team's room, if any
  let busy = false, tries = 0; // on the way into a room; how often this one was tried
  let heard = 0, heardId = null, moving = false, lastSent = '';
  let held = 0; // the street stays closed until then (HOLD_MS)
  const glide = { x: 0, z: 0, ry: 0, t: 0, on: false };

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  document.body.classList.add('watching');

  function tell(state, more = {}) {
    const msg = { type: 'mk-watching', uid: asked?.uid, state, ...more }, s = JSON.stringify(msg);
    if (s === lastSent) return;
    lastSent = s;
    parent.postMessage(msg, location.origin);
  }
  addEventListener('message', (e) => {
    if (e.source !== parent || e.origin !== location.origin || e.data?.type !== 'mk-watch') return;
    const { uid, token } = e.data;
    if (typeof uid !== 'string' || typeof token !== 'string') return;
    const other = asked?.uid !== uid;
    asked = { uid, token };
    if (other) { stop(); held = 0; lastSent = ''; poll(); }
  });

  // Out of every room: nothing of anyone is heard or shown any more.
  function stop() {
    spot = null; here = null; key = ''; heard = 0; heardId = null; glide.on = false;
    if (game.mode === 'store') game.leaveStore();
    game.goSolo();
  }

  let timer = 0, turn = 0;
  async function poll() {
    clearTimeout(timer);
    const my = ++turn, uid = asked?.uid;
    if (!uid) return;
    let r = null, status = 0;
    try {
      const res = await fetch(`${cfg.url}/rest/v1/rpc/ops_watch`, { method: 'POST', headers: { apikey: cfg.key, Authorization: `Bearer ${asked.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ target: uid }) });
      status = res.status;
      r = await res.json();
    } catch { /* offline for a moment: asked again below */ }
    if (my !== turn) return;
    if (status === 200 && r) await answer(r).catch((e) => { console.warn('watch', e); });
    else if (status === 404 || status === 401 || status === 403) { if (here) stop(); tell(status === 404 ? 'setup' : 'denied'); }
    if (my === turn) timer = setTimeout(poll, POLL_MS);
  }

  async function answer(r) {
    const street = r.state === 'here' && game.isStreet(r.place);
    const state = r.state === 'here' && (WORSHIP_ROOMS.includes(r.place) || (street && (performance.now() < held || inWorship(r.x, r.z)))) ? 'worship' : r.state;
    if (state !== 'here') {
      if (here) stop();
      tell(state === 'home' || state === 'worship' ? state : 'gone', { name: r.name, age: r.age ?? null });
      return;
    }
    spot = r;
    const room = game.isStreet(r.place) ? 'street' : r.place;
    const k = room === 'street' || !game.isEscape(room) ? '' : runKey(r.run);
    if (room !== here || k !== key) { tries = 0; await go(room, k); } else if (!shown() && ++tries < 4) { here = null; await go(room, k); } // (its code was still coming)
  }

  // Into the room they are in. One at a time (answers wait for it).
  async function go(room, k) {
    busy = true;
    try { await enter(room, k); } finally { busy = false; }
  }
  async function enter(room, k) {
    const sameRoom = room === here;
    here = room; key = k; heard = 0; heardId = null; glide.on = false;
    if (sameRoom) { game.rejoin(); return; }
    if (game.mode === 'store' && !game.openPark) game.leaveStore();
    place(spot.x, spot.z);
    if (room === 'street') { game.joinStreet(spot.x, spot.z); return; }
    const front = await game.frontOf(room, spot.x, spot.z);
    if (front) await game.enterStore(front);
    if (game.roomHere !== room) game.goSolo(); // (a room we can't walk into from here: a moving train)
  }
  const shown = () => here === 'street' || (!!here && game.roomHere === here);

  function place(x, z, y = 0) {
    const p = game.me.root.position, [lx, lz] = game.toHere(x, z);
    p.set(lx, y, lz);
  }
  const targetId = () => spot?.nets?.find((id) => game.others.players.has(id)) ?? null;

  // Every frame, before the camera looks at "me": stand, unseen, where they are.
  let tagged = null;
  function update(dt) {
    game.me.root.visible = false;
    if (!spot || busy || !shown()) { if (spot && here && !busy) tell('room', { name: spot.name, place: here }); return; }
    const id = targetId(), p = id && game.others.players.get(id);
    if (id !== heardId) { heardId = id; heard = 0; }
    if (p && p.tag !== tagged) { tagged?.classList.remove('watched'); tagged = p.tag; tagged.classList.add('watched'); }
    const now = performance.now();
    const at = p?.target ? p.ch.root.position : null;
    if (here === 'street' && at && inWorship(at.x, at.z)) { // (walked in since their last report)
      const { name, age } = spot;
      held = now + HOLD_MS;
      stop();
      tell('worship', { name, age });
      return;
    }
    moving = here === 'street' && byReport(heard, at, spot, now);
    if (moving) {
      // Between two reports: walk them there at an even pace.
      if (!glide.on) { glide.on = true; glide.x = at && heard ? at.x : spot.x; glide.z = at && heard ? at.z : spot.z; }
      const dx = spot.x - glide.x, dz = spot.z - glide.z, d = Math.hypot(dx, dz);
      if (d > 60) { glide.x = spot.x; glide.z = spot.z; } // (a taxi, the map: there at once)
      else if (d > 0.3) { const k = Math.min(1, dt / GLIDE_S * 1.5); glide.x += dx * k; glide.z += dz * k; glide.ry = Math.atan2(dx, dz); }
      const y = game.groundY(glide.x, glide.z) || 0;
      if (p && (glide.t -= dt) <= 0) { glide.t = 0.2; game.others.state(id, { x: glide.x, z: glide.z, ry: glide.ry, s: d > 1 ? 0.5 : 0, ...(y > 0.05 && { y }) }); }
      place(glide.x, glide.z, y);
    } else {
      glide.on = false;
      if (at) { if (here === 'street') place(at.x, at.z, at.y); else game.me.root.position.copy(at); }
    }
    tell(heard && now - heard < LIVE_MS ? 'live' : here === 'street' ? 'map' : 'alone', { name: spot.name, place: here });
  }

  parent.postMessage({ type: 'mk-watching', state: 'ready' }, location.origin);
  return {
    update,
    heard(id) { if (id === heardId) heard = performance.now(); }, // their own movement came in
    ids: () => spot?.nets || [],
    room: (room) => (key && room === `${game.roomId}-${here}` ? `${room}-${key}` : room),
    get on() { return !!here; }, // may this page listen to anyone at all
    debug: () => ({ here, key, heard: !!heard, moving, state: lastSent }),
  };
}
