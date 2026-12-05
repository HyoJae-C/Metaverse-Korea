// The operators' tunnel: "/땅굴 경복궁" (/tunnel …) in the chat. The operator
// digs down where they stand, goes under the city in one go (as a taxi ride
// does, a few seconds behind a screen of passing earth) and digs up out of
// the ground at the place that was typed. Operator accounts only
// (am_operator, supabase/009_admin.sql); for anyone else the code reads like
// any unknown command. Downloaded at an operator's first dig, or when one
// digs near us. Names, timing and the message are core/tunnel.js.
//
//   the place   anything the map's search finds: a district, a landmark, a
//               station, a meeting zone or a shop (or "x z" in metres)
//   the dig     a ring of earth round a dark hole and clods flying out of it
//               (3 draw calls an end), the operator spinning down into it;
//               the same at the other end, coming up. Both mounds sink away
//               a few seconds later
//   others      see the operator go down and come up (their height is in
//               their state) and, from a short message, the earth at that end.
//               Only a name the server says is an operator's is believed
import * as THREE from 'three';
import { matCache } from '../core/three-kit.js';
import { localName } from '../core/i18n.js';
import { showBubble } from '../core/players.js';
import { L, fmt } from '../ui/pocha-ui.js';
import { stationList, nearestExit } from '../ui/map-view.js';
import { TUNNEL, tunnelCode, findPlace, travelSecs, sinkAt, riseAt, tunnelMsg, parseTunnelMsg } from '../core/tunnel.js';

const TEXT = {
  usage: { en: '⛏️ /땅굴 <place>: a district, landmark, station or shop (e.g. /땅굴 경복궁).', ko: '⛏️ /땅굴 위치 로 써 줘. 동네·명소·역·가게 이름 (예: /땅굴 경복궁).' },
  none: { en: '⛏️ No place called "{q}" on the map.', ko: '⛏️ 지도에 "{q}" 이(가) 없어.' },
  street: { en: '⛏️ Dig outside, on the street, on your own feet.', ko: '⛏️ 밖(거리)에서, 아무것도 안 타고 있을 때 파 줘.' },
  busy: { en: '⛏️ Already digging.', ko: '⛏️ 이미 파는 중이야.' },
  go: { en: '⛏️ Tunnel to {label}', ko: '⛏️ {label} 땅굴 파는 중' },
};
const CLODS = 22; // flying bits of earth an end
const SEEN = 160; // m: an end further away than this isn't drawn

export function createTunnel(game) {
  const mat = matCache();
  const toast = (o, vars) => game.shop.toast(fmt(L(o), vars || {}));
  const groundAt = (x, z) => game.groundY?.(x, z) || 0;
  let opOk = false, trustAll = !!import.meta.env?.DEV; // (the dev server has no server to ask about names)
  async function isOperator() {
    if (opOk) return true;
    if (import.meta.env?.DEV) return (opOk = true); // the local dev server (npm run dev)
    const client = game.cloud?.client;
    if (!client) return false;
    try {
      const { data, error } = await client.rpc('am_operator');
      opOk = !error && data === true;
    } catch { opOk = false; }
    return opOk;
  }

  // ---- An end of the tunnel: the mound, the hole and the flying earth.
  let ringGeo = null, holeGeo = null, clodGeo = null;
  const ends = [];
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3();
  function addEnd(x, z, digFor) {
    ringGeo ||= new THREE.TorusGeometry(0.72, 0.3, 6, 14).rotateX(Math.PI / 2).scale(1, 0.75, 1);
    holeGeo ||= new THREE.CircleGeometry(0.62, 14).rotateX(-Math.PI / 2);
    clodGeo ||= new THREE.DodecahedronGeometry(0.11, 0);
    const g = new THREE.Group();
    g.position.set(x, groundAt(x, z), z);
    g.add(new THREE.Mesh(ringGeo, mat('#7a5433')));
    const hole = new THREE.Mesh(holeGeo, mat('#2a1c12'));
    hole.position.y = 0.05;
    g.add(hole);
    const clods = new THREE.InstancedMesh(clodGeo, mat('#8b6238'), CLODS);
    clods.frustumCulled = false;
    g.add(clods);
    const throwOf = Array.from({ length: CLODS }, (_, i) => {
      const a = (i / CLODS) * Math.PI * 2 + Math.random(), out = 0.9 + Math.random() * 1.6;
      return { vx: Math.cos(a) * out, vz: Math.sin(a) * out, vy: 3.2 + Math.random() * 2.4, at: Math.random(), size: 0.6 + Math.random() * 0.9 };
    });
    g.userData.person = false;
    game.scene.add(g);
    ends.push({ g, clods, throwOf, t: 0, digFor });
  }
  function tickEnds(dt) {
    for (let i = ends.length - 1; i >= 0; i--) {
      const e = ends[i];
      e.t += dt;
      const left = e.digFor + TUNNEL.keep - e.t;
      if (left <= 0) { game.scene.remove(e.g); e.clods.dispose(); ends.splice(i, 1); continue; }
      const k = Math.min(1, e.t / 0.4, left / 0.8); // heaps up, and sinks away at the end
      e.g.scale.set(1, Math.max(0.001, k), 1);
      const digging = e.t < e.digFor;
      e.clods.visible = digging || e.t < e.digFor + 1;
      if (!e.clods.visible) continue;
      e.throwOf.forEach((c, n) => {
        // Each clod is thrown again and again while the digging goes on.
        const PERIOD = 0.75, since = e.t - c.at * PERIOD, tt = ((since % PERIOD) + PERIOD) % PERIOD;
        const live = since >= 0 && since - tt < e.digFor; // (its last throw started before the digging stopped)
        const y = c.vy * tt - 4.9 * tt * tt;
        s3.setScalar(live && y > -0.05 ? c.size : 0.0001);
        m4.compose(v3.set(c.vx * tt, 0.2 + y, c.vz * tt), q4, s3);
        e.clods.setMatrixAt(n, m4);
      });
      e.clods.instanceMatrix.needsUpdate = true;
    }
  }

  // ---- Under the ground: a screen of passing earth, as the taxi has its back seat.
  let veil = null;
  function showVeil(label) {
    if (!veil) {
      const css = document.createElement('style');
      css.textContent = `.tunnel-veil{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#f5e6cf;font-weight:700;text-align:center;opacity:0;transition:opacity .3s;pointer-events:none;
background:radial-gradient(circle at 20% 30%,#5b3d22 0 5%,transparent 6%),radial-gradient(circle at 70% 60%,#3d2817 0 7%,transparent 8%),radial-gradient(circle at 45% 85%,#6b4a2b 0 4%,transparent 5%),repeating-linear-gradient(100deg,#4a3320 0 60px,#3f2b1a 60px 130px,#553a23 130px 180px);background-size:340px 260px,420px 300px,300px 280px,360px 100%;animation:tunnel-run .9s linear infinite}
.tunnel-veil.on{opacity:1;pointer-events:auto}.tunnel-veil b{font-size:64px;animation:tunnel-dig .35s ease-in-out infinite alternate}.tunnel-veil span{font-size:20px;padding:0 20px;text-shadow:0 2px 6px #000}
@keyframes tunnel-run{to{background-position:-340px 0,-420px 0,-300px 0,-360px 0}}@keyframes tunnel-dig{to{transform:rotate(-28deg) translateY(-6px)}}`;
      document.head.append(css);
      veil = document.createElement('div');
      veil.className = 'tunnel-veil';
      veil.append(document.createElement('b'), document.createElement('span'));
      veil.firstChild.textContent = '⛏️';
      document.body.append(veil);
      void veil.offsetWidth; // (so the first fade-in runs)
    }
    veil.lastChild.textContent = label;
    veil.classList.add('on');
  }
  const hideVeil = () => veil?.classList.remove('on');

  // ---- The trip.
  let trip = null; // { phase: 'dig' | 'under' | 'rise', t, from, to, ry, under, label }
  function update(dt) {
    if (ends.length) tickEnds(dt);
    if (!trip) return;
    const p = game.me.root.position;
    trip.t += dt;
    if (trip.phase === 'dig') {
      game.me.root.rotation.y += dt * 13;
      p.set(trip.from.x, trip.from.y - sinkAt(trip.t), trip.from.z);
      if (trip.t < TUNNEL.dig) return;
      // Down: under the place already, behind the passing earth, so its
      // streets and signs get ready on the way (as in the taxi).
      trip.phase = 'under'; trip.t = 0;
      showVeil(fmt(L(TEXT.go), { label: trip.label }));
      game.moveMeTo(game.scene, trip.to.x, trip.to.z, trip.ry);
      trip.to.y = groundAt(trip.to.x, trip.to.z);
      game.me.root.position.y = trip.to.y - TUNNEL.depth;
    } else if (trip.phase === 'under') {
      p.set(trip.to.x, trip.to.y - TUNNEL.depth, trip.to.z);
      if (trip.t < trip.under) return;
      trip.phase = 'rise'; trip.t = 0;
      hideVeil();
      addEnd(trip.to.x, trip.to.z, TUNNEL.rise);
      game.net?.sendEmote?.(tunnelMsg('out', trip.to.x, trip.to.z));
    } else {
      const left = Math.max(0, TUNNEL.rise - trip.t);
      game.me.root.rotation.y = trip.ry + left * left * 5; // the spin runs down as they come out
      p.set(trip.to.x, trip.to.y - riseAt(trip.t), trip.to.z);
      if (left > 0) return;
      p.y = trip.to.y;
      game.me.root.rotation.y = trip.ry;
      trip = null;
      if (game.myLabel) showBubble(game.myLabel, game.$('labels'), '⛏️');
    }
  }

  // Everything the map's search knows (ui/map-view.js), as core/tunnel.js
  // findPlace takes it. A station: its exit nearest to where we are.
  async function places() {
    const mv = await game.mapView(), p = game.me.root.position;
    return {
      districts: mv.districts,
      landmarks: mv.landmarkPlaces,
      stations: stationList(mv.marks).map((st) => { const ex = nearestExit(st.exits, p.x, p.z), g = ex.go || ex; return { name: st.name, x: g.x, z: g.z }; }),
      zones: mv.zones.map((z) => ({ id: z.zone.id, name: z.zone.name, x: z.x, z: z.z })),
      stores: mv.stores.map((s) => ({ name: s.store.name, x: (s.go || s.door).x, z: (s.go || s.door).z })),
    };
  }

  // The chat code: true when it was ours (and we are an operator).
  async function command(code) {
    const k = tunnelCode(code);
    if (!k || !(await isOperator())) return false;
    if (trip) { toast(TEXT.busy); return true; }
    if (!k.query) { toast(TEXT.usage); return true; }
    let place = null;
    try { place = findPlace(k.query, await places()); } catch { /* the map didn't load */ }
    if (!place) { toast(TEXT.none, { q: k.query }); return true; }
    if (trip) return true; // (typed twice while the map was loading)
    if (game.mode === 'store') game.leaveStore(); // from inside a shop: out of its door first
    if (game.mode !== 'street' || game.occupied) { toast(TEXT.street); return true; }
    const p = game.me.root.position;
    const [fx, fz] = game.findFreeSpot(place.x, place.z);
    const dist = Math.hypot(fx - p.x, fz - p.z);
    game.input.keys.clear();
    trip = {
      phase: 'dig', t: 0, under: travelSecs(dist), label: localName(place.name),
      from: { x: p.x, y: groundAt(p.x, p.z), z: p.z }, to: { x: fx, y: 0, z: fz },
      ry: dist > 1 ? Math.atan2(fx - p.x, fz - p.z) : game.me.root.rotation.y, // come up facing the way they went
    };
    addEnd(p.x, p.z, TUNNEL.dig);
    game.net?.sendEmote?.(tunnelMsg('in', p.x, p.z));
    return true;
  }

  // Someone else's dig, from their message: only an operator's name is believed.
  function onMsg(id, e) {
    const m = parseTunnelMsg(e);
    if (!m) return false;
    const p = game.me.root.position;
    if (game.mode !== 'street' || Math.hypot(m.x - p.x, m.z - p.z) > SEEN || game.isBlocked?.(id)) return true;
    Promise.resolve(trustAll || game.isOperatorName?.(game.others?.nameOf?.(id))).then((yes) => {
      if (yes === true && ends.length < 6) addEnd(m.x, m.z, m.verb === 'in' ? TUNNEL.dig : TUNNEL.rise);
    }, () => {});
    return true;
  }

  return {
    command, onMsg, update, isOperator,
    get busy() { return !!trip; },
    get phase() { return trip?.phase || null; }, // (tests/e2e)
    get ends() { return ends.length; },
  };
}
