// Riding the Namsan cable car outdoors: get in at the lower station's door
// by Sopa-ro (its store front), ride the real line up the hill in one of the
// two cabins (core/cablecar.js: the shared clock, the line), and step out
// by the upper station onto the summit plaza (game/namsan-walk.js). The way
// down starts at the upper station's door and is on the same ticket.
//
// Once the doors close you see the ride in a scene of its own
// (game/cable-view.js, Yozi 2027-01-01): 25 seconds (CABLE.view) with the
// city out of the window, whoever got into the same cabin beside you. The
// street's cabins keep their own quick clock, so nobody waits longer: the
// others see you go up with the cabin and stand by the station's door until
// your ride is over. Without the scene (not downloaded in time) you ride
// outdoors, as before.
//
//   const cable = createNamsanCable(game, { landmarks, low, top, topOut, storeId });
//   cable.act(p)    the button at a station door, or while riding
//   cable.update()  every frame: carries me in the cabin
//   cable.busy      riding (no walking)
//   cable.view      the scene to draw instead of the street, or null
//   cable.state(st) my ride, for the people in the same cabin
//   cable.stop()    off at once (a teleport)
import { CABLE, cabinAt, doorsOpen, arrivesIn, cableClock, cableLine } from '../core/cablecar.js';
import { CABLE_TEXT } from '../i18n/game-text.js';

const NEAR = 3; // m from a station's door: the cabin bay
const LOAD = 45, DROP = 400; // m from a station: the view is fetched, and let go of
const LATE = 2; // s after the doors closed: a view that comes later than this is for the next ride

// The same for everyone who leaves in one cabin: which half cycle it leaves
// in, and from which end.
export const rideCode = (departs, from) => (Math.floor(departs / CABLE.half + 0.01) % 100000) * 2 + (from === 'low' ? 1 : 2);

// game: me, mode, wallet, shop, t, L, fmt, missionEvent, resend, clearAction;
// for the view: cam, camera, look, others, weather, snow, loadView() (a promise
// of a createCableView).
// low: the lower station's door {x, z}; top: the upper station's door [x, z];
// topOut: where you step out at the top {x, z, ry}; storeId: the lower
// station's store (its door is where you board), so getting in counts as
// visiting it for a mission or a quest (there is no room to walk into).
export function createNamsanCable(game, { landmarks = [], low = null, top = null, topOut = null, storeId = 'namsan-sky-cable' }) {
  const l = landmarks.find((q) => q.type === 'cablecar' && q.path?.length > 1);
  if (!l || !low || !top || !topOut) return { act: () => null, update() {}, state() {}, debug: () => null, stop() {}, busy: false, view: null };
  const line = cableLine(l);
  // Out at the bottom: in front of the door, away from the station.
  const [bx, bz] = line.path[0];
  const d = Math.hypot(low.x - bx, low.z - bz) || 1, ux = (low.x - bx) / d, uz = (low.z - bz) / d;
  const out = { low: { x: low.x + ux * 1.5, z: low.z + uz * 1.5, ry: Math.atan2(ux, uz) }, top: topOut };
  let ride = null; // { cabin, from: 'low' | 'top', dx, paid, departs (s), code, show (in the view), yaw0, pitch0 }
  let view = null, asked = 0, looked = 0; // the view's scene once it is here; when it was asked for; the last look round
  const ends = { low: [low.x, low.z], top };
  const arrives = () => ride.departs + (ride.show ? CABLE.view : CABLE.trip);
  // Fetch the view on the way to a station, let it go far from both.
  function keepView(now) {
    if (!game.loadView || now - looked < 1) return;
    looked = now;
    const p = game.me.root.position, d = game.mode === 'street' ? Math.min(...Object.values(ends).map(([x, z]) => Math.hypot(p.x - x, p.z - z))) : Infinity;
    if (d < LOAD && !view && now - asked > 15) { asked = now; game.loadView().then((v) => { view = v; }).catch(() => {}); }
    else if (view && d > DROP) { view.dispose(); view = null; asked = 0; }
  }
  let veil = null; // a soft cut between the street and the view
  function cut() {
    if (typeof document === 'undefined') return;
    if (!veil) { veil = document.createElement('div'); veil.style.cssText = 'position:fixed;inset:0;background:#141c33;pointer-events:none;z-index:1;opacity:0'; document.body.prepend(veil); }
    veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' });
  }
  const mates = () => [...(game.others?.players || [])].filter(([, q]) => !q.hidden && q.target?.cv === ride.code);
  function open(now) {
    const list = mates();
    ride.show = true;
    ride.seen = new Set(list.map(([id]) => id));
    ride.yaw0 = game.cam.yaw; ride.pitch0 = game.cam.pitch;
    ride.last = now;
    view.start({ up: ride.from === 'low', cabin: ride.cabin, look: game.look, riders: list.map(([, q]) => q.look), kind: game.weather.kind, snow: game.snow });
    cut();
  }
  const stationAt = (p) => (Math.hypot(p.x - low.x, p.z - low.z) < NEAR ? 'low' : Math.hypot(p.x - top[0], p.z - top[1]) < NEAR ? 'top' : null);
  const T = (k, n) => game.fmt(game.L(CABLE_TEXT[k]), { n });

  function stepOut(at) {
    const o = out[at], me = game.me;
    me.root.position.set(o.x, 0, o.z); // (the street puts you on the ground, the hill's height up top)
    me.root.rotation.y = o.ry;
    if (ride?.show) { game.cam.yaw = o.ry + Math.PI; game.cam.pitch = Math.max(ride.pitch0, 0.5); cut(); } // (looking the way you step out, from high enough to see over the bay's floor)
    ride = null;
    game.resend();
    game.clearAction();
  }
  function board(i, st) {
    const c = cabinAt(i, cableClock());
    if (c.at !== st || !doorsOpen(c)) return;
    if (st === 'low' && !game.wallet.spend(CABLE.fare, { k: 'ledger.cable' })) { game.shop.toast(game.t('ride.noCoins', { n: CABLE.fare })); return; }
    const departs = cableClock() + c.leaves;
    ride = { departs, code: rideCode(departs, st), cabin: i, from: st, dx: (Math.random() - 0.5) * 1.2, paid: st === 'low' ? game.wallet.lastOp : null };
    if (st === 'low') game.missionEvent('ride');
    game.missionEvent('visit', storeId); // ('남산 하늘 케이블카 방문하기': boarding is the visit, up or down)
    game.resend();
    game.clearAction();
  }
  function getOff() { // before the doors close: back out where you got in, ticket refunded
    if (!ride) return;
    if (ride.from === 'low') game.wallet.refund(CABLE.fare, ride.paid, { k: 'ledger.cable' });
    stepOut(ride.from);
  }
  return {
    get busy() { return !!ride; },
    get view() { return ride?.show ? view : null; },
    debug: () => ({ top: [out.top.x, out.top.z], ready: !!view, busy: !!ride, view: !!ride?.show, code: ride?.code, people: view?.people, mates: ride?.seen?.size }),
    state(st) { if (ride) st.cv = ride.code; },
    stop() { ride = null; }, // (a teleport or a taxi while riding)
    act(p) {
      const now = cableClock();
      if (ride) {
        const c = cabinAt(ride.cabin, now);
        // (the countdown is in the key so the button text updates every second)
        if (now < ride.departs && c.at === ride.from && doorsOpen(c)) { const n = Math.ceil(c.leaves); return { key: 'cable-off:' + n, label: '🚪 ' + T('leaves', n), run: getOff }; }
        const n = Math.max(1, Math.ceil(arrives() - now));
        return { key: 'cable-ride:' + n, label: '🚡 ' + T(ride.from === 'low' ? 'toTop' : 'toLow', n), run: () => {} };
      }
      if (game.mode !== 'street') return null;
      const st = stationAt(p);
      if (!st) return null;
      // Whichever cabin pulls in here first (one comes every half cycle).
      const bay = [0, 1].map((i) => ({ i, wait: arrivesIn(i, st, now) })).sort((a, b) => a.wait - b.wait)[0];
      if (bay.wait > 0) { const n = Math.ceil(bay.wait); return { key: 'cable-wait:' + n, label: '🚡 ' + T('wait', n), run: () => {} }; }
      return { key: 'cable-board:' + st + bay.i, label: '🚡 ' + (st === 'low' ? T('board', CABLE.fare) : game.L(CABLE_TEXT.down)), run: () => board(bay.i, st) };
    },
    update(dt = 0) {
      const now = cableClock();
      keepView(now);
      if (!ride) return;
      if (game.mode !== 'street') { ride = null; return; }
      if (!ride.show && view && now >= ride.departs && now < ride.departs + LATE) open(now);
      const c = cabinAt(ride.cabin, now), to = ride.from === 'low' ? 'top' : 'low';
      if (now >= arrives()) {
        stepOut(to);
        game.shop.toast(game.L(CABLE_TEXT[to]));
        if (to === 'top') game.me.play('cheer');
        return;
      }
      const me = game.me;
      if (now >= ride.departs + CABLE.trip) { // the street's cabin is there already: by its door till the view is over
        const o = out[to];
        me.root.position.set(o.x, to === 'top' ? line.path.at(-1)[3] : 0, o.z);
        me.root.rotation.y = o.ry;
      } else {
        const s = line.cabin(ride.cabin, c.k);
        const ax = Math.cos(line.heading), az = -Math.sin(line.heading); // (across the cabin)
        me.root.position.set(s.x + ax * ride.dx, s.y + 0.02, s.z + az * ride.dx);
        me.root.rotation.y = ride.from === 'low' ? line.heading : line.heading + Math.PI; // face the way it goes
      }
      if (!ride.show) return;
      if (now - ride.last > 0.5) { // someone in the same cabin whose word came late
        ride.last = now;
        for (const [id, q] of mates()) if (!ride.seen.has(id)) { ride.seen.add(id); view.join(q.look); }
      }
      view.update((now - ride.departs) / CABLE.view, now - ride.departs, dt, { yaw: game.cam.yaw - ride.yaw0, pitch: game.cam.pitch - ride.pitch0 }, game.camera.aspect);
    },
  };
}
